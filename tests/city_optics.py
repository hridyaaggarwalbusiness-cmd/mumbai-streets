"""Check live planar passes, probe selection and GPU health in each preset."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, os, json, base64
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--url',default='http://127.0.0.1:4173/')
cli.add_argument('--output',type=Path,default=Path('test-output'))
args=cli.parse_args()
out=args.output/'optics'
out.mkdir(parents=True,exist_ok=True)
reports=[]
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    t=browser.new_page(viewport=dict(width=576,height=324))
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
    t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    t.goto(args.url+'#still',wait_until='domcontentloaded')
    t.wait_for_function('!!window.G || !!window.failed',timeout=120000)
    for label,q,edge,mode in [('inland',2,168,7),('link',0,15,7),('wet-coast',1,7,9),('cinema',3,168,9)]:
        result=t.evaluate('''async ([q,id,w])=>{
            G.setQuality(q);
            const e=G.plan.edges[id];
            if(id===168)G.place(G.plan.sample(id,178,1,-1.8));
            else G.place(G.plan.sample(id,e.length*(id===7?.48:.52),1,-1.9));
            if(id===7)G.look(1.11,.24);
            if(id===15)G.look(-1.2,.38);
            await G.ready();
            const before=G.weather.captures,seas=G.terrainView.stats.captures;
            const image=G.shot(1,w);
            const gl=G.renderer.getContext();
            return {image,quality:G.state.quality,edge:G.state.edge,weather:w,
              road:G.weather.captures-before,sea:G.terrainView.stats.captures-seas,
              district:G.plan.district(G.state.x,G.state.z).id,lighting:G.lighting.stats,
              healthy:!gl.isContextLost()&&gl.getError()===gl.NO_ERROR};
        }''',[q,edge,mode])
        (out/(label+'.jpg')).write_bytes(base64.b64decode(result.pop('image').split(',')[1]))
        print(label,result,flush=True)
        assert not errors,errors
        assert result['quality']==q and result['healthy'] and result['edge']==edge
        assert result['road']==int(mode==9) and result['sea']==int(edge in (7,15))
        light=result['lighting']
        assert light['probe']==result['district'] and light['bounce']
        expected={f'scan-{name}-{layer}' for name in ['asphalt','brick','lime','cement','hide'] for layer in 'cnr'}
        assert expected|{'trim-c','wear','scan-sky'}<=set(light['loaded'])
        reports.append(result)
    browser.close()
assert not errors,errors
(out/'checks.json').write_text(json.dumps(reports,indent=2)+'\n')
