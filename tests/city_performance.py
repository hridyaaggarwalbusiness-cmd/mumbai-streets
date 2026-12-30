"""Reproducible production WebGL draws and a separate accelerated streaming test.

After building, run "python -m http.server 4194 --bind 127.0.0.1 --directory dist"
then "python tests/city_performance.py --frames 3 --warmup 1" for a short probe.
Use "--frames 100 --warmup 10 --hardware" for longer measurements and check
the actual renderer in the report. "--mode stream --width 480" tests the
model fallback and 30 simulated minutes of driving using tests/pilot.js.
"""
import argparse
import json
import math
import os
from pathlib import Path
import statistics
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:4194/')
parser.add_argument('--output', type=Path, default=Path('test-output/performance'))
parser.add_argument('--width', type=int, default=640)
parser.add_argument('--frames', type=int, default=4)
parser.add_argument('--warmup', type=int, default=2)
parser.add_argument('--cells', type=int, choices=[128,256], nargs='+', default=[128,256])
parser.add_argument('--hardware', action='store_true', help='Use the default browser renderer')
parser.add_argument('--mode', choices=('compare','stream'), default='compare')
parser.add_argument('--minutes', type=int, default=30, help='simulated driving time in stream mode')
parser.add_argument('--pilot', type=Path, default=Path(__file__).with_name('pilot.js'))
args = parser.parse_args()
if args.frames < 1 or args.warmup < 0 or args.minutes < 1 or args.width < 2:
    parser.error('Frames, duration and viewport width must be positive, warmup nonnegative')
args.output.mkdir(exist_ok=True, parents=True)
viewport = dict(width=args.width, height=round(args.width*9/16))

SETUP = """()=>{
  const loadMs=performance.now(), gl=G.renderer.getContext(), pixel=new Uint8Array(4);
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  window.drawTimed=(advanceClock=true)=>{
    const start=performance.now();
    if(advanceClock)G.update(1/30);
    G.draw();
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const ms=performance.now()-start;
    if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
    return +ms.toFixed(2);
  };
  window.downloads=()=>{
    const entries=['navigation','resource'].flatMap(k=>performance.getEntriesByType(k))
      .filter(r=>r.name.startsWith(location.origin+'/'));
    return {completed:entries.length,
      bodyBytes:entries.reduce((a,r)=>a+r.encodedBodySize,0),
      transferBytes:entries.reduce((a,r)=>a+r.transferSize,0)};
  };
  return {loadMs, readyDownloads:downloads(), renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    version:gl.getParameter(gl.VERSION), bundle:document.querySelector('script[src]').src,
    width:gl.drawingBufferWidth,height:gl.drawingBufferHeight};
}"""

def save(data, name):
    (args.output / (name + '.json')).write_text(json.dumps(data, indent=2)+'\n')

def open_page(browser, cell, errors, delay=False):
    page = browser.new_page(viewport=viewport)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('console', lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
    page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
    if delay:
        # Hold only architecture fetches until after the first WebGL readback.
        # Resolve the original requests unchanged with the same response bodies.
        page.add_init_script('''{
          const send=window.fetch.bind(window);
          window.delayedModels=[];
          const gate=new Promise(resolve=>window.resumeModels=resolve);
          window.fetch=async (...args)=>{
            const url=new URL(args[0].url||args[0],location.href);
            if(url.pathname.includes('/models/architecture/') && url.pathname.endsWith('.glb')){
              delayedModels.push(url.href);
              await gate;
            }
            return send(...args);
          };
        }''')
    page.add_init_script('performance.setResourceTimingBufferSize(4000)')
    page.goto(f'{args.url}?cell={cell}#still', wait_until='domcontentloaded')
    page.wait_for_function('!!window.G || !!window.failed', timeout=120000)
    assert page.evaluate('!!window.G'), errors
    return page

def measure(browser, cell):
    errors = []
    t = open_page(browser, cell, errors)
    data = dict(cell=cell, chromium=browser.version, errors=errors, rows=[],
                method='Chase, clear, parked, 1/30 s updates. Synchronous 1px WebGL readback. '
                       '1% low = reciprocal mean of slowest ceil(n/100) samples. '
                       'Below 100 samples this is just the slowest frame. Heap in bytes. '
                       'Calls and triangles are for the main view, time includes all passes.',
                **t.evaluate(SETUP))
    print(cell, data['renderer'], round(data['loadMs']), flush=True)
    first = t.evaluate('()=>({ms:drawTimed(),elapsedMs:performance.now(),stats:G.stats,downloads:downloads()})')
    data['firstFrame'] = first
    save(data, f'cells-{cell}')
    print('first frame', first['elapsedMs'], flush=True)
    for stop, direction in [(3,1), (5,-1), (1,1)]:
        for quality in range(2):
            point = t.evaluate("""async ([id,dir,q])=>{
              const a=G.plan.stops[id], e=G.plan.edges[a.edge];
              const p=G.plan.sample(a.edge,a.s-dir*Math.min(40,e.length*.25),dir,-e.width*.23);
              const start=performance.now();
              G.setQuality(q);G.place(p);await G.ready();
              return {name:a.name, settleMs:performance.now()-start,
                downloads:downloads(), ...G.state};
            }""", [stop,direction,quality])
            samples = [t.evaluate('drawTimed()') for _ in range(args.frames+args.warmup)]
            times = samples[args.warmup:]
            worst = sorted(times,reverse=True)[:math.ceil(len(times)/100)]
            row = dict(point=point, warmupMs=samples[:args.warmup], framesMs=times,
                       meanMs=statistics.mean(times), medianMs=statistics.median(times),
                       fps=1000/statistics.mean(times), low1Fps=1000/statistics.mean(worst),
                       stats=t.evaluate('G.stats'))
            data['rows'].append(row)
            save(data, f'cells-{cell}')
            print(cell, point['name'], quality, times, row['stats']['calls'], flush=True)
    t.close()
    assert not errors, errors

def stream(browser, cell):
    """Delay architecture until after a frame, then drive with reduced draw frequency."""
    errors = []
    t = open_page(browser, cell, errors, delay=True)
    data = dict(cell=cell, chromium=browser.version, errors=errors, snapshots=[],
                method='Architecture GLBs held through first draw. Restored before driving. '
                       'Pilot 30 Hz, city updates every 0.5 simulation seconds, '
                       'no continuous GPU draws. Model expiry uses wall time. '
                       'Heap snapshots via CDP after collection every five simulated minutes.',
                **t.evaluate(SETUP))
    print('ready', data['loadMs'], t.evaluate('delayedModels.length'), flush=True)
    data['fallback'] = t.evaluate("""()=>{
      const ms=drawTimed();
      // Open courts are built locally. Count actual architecture shells,
      // since a court can legitimately be detailed while GLBs are held.
      window.loadedWalls=()=>{
        let count=0;
        G.scene.traverseVisible(o=>{if(o.isMesh&&o.material?.name==='Mineral wash')count++});
        return count;
      };
      let proxyCount=0;
      G.scene.traverseVisible(o=>{
        if(o.isInstancedMesh && o.geometry.attributes.facadeId)proxyCount+=o.count;
      });
      return {ms,proxyCount,walls:loadedWalls(),stats:G.stats,elapsedMs:performance.now()};
    }""")
    data['delayed'] = t.evaluate('delayedModels')
    save(data, 'stream')
    print('held', len(data['delayed']), data['fallback']['proxyCount'], flush=True)
    t.evaluate('resumeModels()')
    t.evaluate('G.ready()')
    data['restored'] = t.evaluate('()=>({ms:drawTimed(),walls:loadedWalls(),stats:G.stats,elapsedMs:performance.now()})')
    save(data, 'stream')
    assert data['delayed'] and data['fallback']['proxyCount']>0
    assert data['fallback']['walls']==0 and data['restored']['walls']>0
    assert data['restored']['stats']['pending']==0
    data['pilot'] = args.pilot.name
    t.evaluate(args.pilot.read_text())
    cdp = t.context.new_cdp_session(t)
    t.evaluate("""()=>{
      const h=testPilot, p=G.plan, destinations=[5,4,8,12,3,1,2];
      G.shift.action('end');
      let run, index=0, distance=0, steps=0, collisions=0;
      const edges=new Set(), recoveries=[];
      window.advance=async count=>{
        while(count>0){
          if(!run || run.i>=run.waypoints.length-4){
            const dest=p.stops[destinations[index++ % destinations.length]];
            run=h.trip(p.route(G.state,dest));
            run.free=true;
            run.lastProgress=steps;
          }
          // The pilot can circle a blocked turn and accumulate odometer distance
          // even when it has failed to reach another waypoint for 30 seconds.
          if(run.stuck || steps-run.lastProgress>=900){
            const j=Math.min(run.i+15,run.waypoints.length-1);
            recoveries.push({steps,edge:G.state.edge,to:run.waypoints[j].edge,
              reason:run.stuck?'pilot stuck':'no waypoint progress', skip:j-run.i});
            h.stage(run.waypoints[j]);
            Object.assign(run,{stuck:false,i:j,stall:0,lastProgress:steps});
            continue;
          }
          const before=run.frames, metres=run.distance, hits=run.collisions, waypoint=run.i;
          h.drive(run,Math.min(15,count),run.waypoints.length-4);
          const n=run.frames-before;
          if(!n && !run.stuck)throw Error('No simulation progress '+G.shift.phase);
          steps+=n;count-=n;distance+=run.distance-metres;collisions+=run.collisions-hits;
          if(run.i>waypoint)run.lastProgress=steps;
          const pos=G.state;
          edges.add(pos.edge);
          G.road.update(pos.x,pos.z,7,pos.time,1);
          G.lighting.update(pos,7);
          for(const part of [G.town,G.terrainView,G.rail,G.plazas])part.update(pos,7,pos.time,1);
          if(steps%900<n)await G.ready();
          else if(steps%300<n)await new Promise(resolve=>setTimeout(resolve,0));
        }
        await G.ready();
        return {steps, distance,collisions,recoveries,edges:[...edges],time:G.state.time,
          position:G.state,city:G.town.stats,roads:G.road.stats,heap:performance.memory.usedJSHeapSize,
          elapsedMs:performance.now()};
      };
    }""")
    for minute in [0,*range(5,args.minutes,5),args.minutes]:
        row=t.evaluate('n=>advance(n)',(minute-data.get('minutes',0))*1800)
        data['minutes']=minute
        row['frame']=t.evaluate('()=>({ms:drawTimed(false),stats:G.stats})')
        cdp.send('HeapProfiler.collectGarbage')
        row['afterGC']=cdp.send('Runtime.getHeapUsage')
        data['snapshots'].append(row)
        save(data,'stream')
        print(minute, round(row['distance']), row['afterGC']['usedSize'], flush=True)
    data['endFrame']=data['snapshots'][-1]['frame']
    save(data,'stream')
    t.close()
    assert not errors, errors


if __name__ == '__main__':
    flags = ['--disable-dev-shm-usage', '--enable-precise-memory-info']
    if not args.hardware:
        flags += ['--enable-unsafe-swiftshader','--use-angle=swiftshader']
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=flags)
        if args.mode=='stream':
            stream(browser, args.cells[0])
        else:
            for cell in args.cells:
                measure(browser, cell)
        browser.close()
