"""Open-world production regression via Chromium. Start HTTP server first.

python tests/city_rides.py --url http://127.0.0.1:4179/ --output test-output
Pass --movie to render a separate sparse time-lapse of the opening trip.
Use --coast for a full southbound drive via the Sea Link, or --coverage
for a separate traversal of every edge. Timelapses require ffmpeg.
No writes to a real user's browser profile.
"""

import argparse
import json
import subprocess
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
args = argparse.ArgumentParser(description=__doc__)
args.add_argument("--url", default="http://127.0.0.1:4179/")
args.add_argument("--output", type=Path, default=ROOT.parent / "test-output")
args.add_argument("--chromium", default="/usr/bin/chromium")
args.add_argument("--movie", action="store_true")
args.add_argument("--coast", action="store_true")
args.add_argument("--rides", type=int, default=20)
args.add_argument("--coverage", action="store_true")
opts = args.parse_args()
out = opts.output
out.mkdir(parents=True, exist_ok=True)
errors = []


def install(t):
    t.wait_for_function("window.G || window.failed", timeout=120000)
    assert t.evaluate("!!window.G"), errors
    t.evaluate((ROOT / "pilot.js").read_text())
    t.evaluate("window.h=testPilot;window.S=G.shift;window.p=G.plan;G.setQuality(0)")


def run(t):
    records = []
    for i in range(opts.rides):
        t.evaluate(
            """i=>{
          const used=window.used??=new Set();
          h.key(String(7+i%3));
          const choices=p.stops.filter(s=>s.index%3===0&&!used.has(s.index));
          const from=i?choices.find(s=>s.district===1+i%12)??choices[0]:p.stops[0];
          const dest=S.route.offer(from).to;
          const dir=p.route(from,dest).legs[0].dir;
          if(i)h.stop(from.index,dir);
          if(i)h.until("REQUESTED",65);
          else h.collect(true);
          h.check(S.ride.from.index===from.index,'wrong origin');
          used.add(from.index);used.add(S.ride.to.index);
          h.board(i%5===0);h.until('ON_TRIP');
          window.rideTest=h.trip();
          h.drive(rideTest,125);
          const locked=S.ride.weather, save=S.money.data.savings, start=G.state;
          h.key(String(7+(i+1)%3));
          h.check(S.ride.weather===locked&&S.money.data.savings===save&&G.state.x===start.x&&G.state.z===start.z,'weather rollback');
          h.tick();
          h.check(S.weather===7+(i+1)%3,'weather did not switch');
        }""",
            i,
        )
        entry = t.evaluate("""()=>{
          const t=rideTest;
          for(let tries=0;tries<5&&S.phase==='ON_TRIP';tries++){
            h.drive(t);
            if(!t.stuck)break;
            const at=Math.min(t.i+26,t.waypoints.length-1);
            t.recoveries.push({at:t.i,to:at,edge:G.state.edge});
            h.stage(t.waypoints[at]);t.i=at;t.stuck=false;t.stall=0;
          }
          const telemetry=h.summary(t);
          if(S.phase!=='ARRIVED'){
            t.recoveries.push({at:t.i,to:t.waypoints.length-1,edge:G.state.edge});
            h.stop(S.ride.to.index,t.nav.legs.at(-1).dir)
          }
          return {...h.pay(),recoveries:t.recoveries,telemetry};
        }""")
        records.append(entry)
        (out / "journeys.json").write_text(json.dumps(records, indent=2, ensure_ascii=False))
        print(
            i + 1,
            entry["from"],
            "→",
            entry["to"],
            "₹",
            entry["charge"],
            "drive",
            round(entry["recorded"]),
            round(entry["expected"]),
            "events",
            entry["telemetry"]["collisions"],
            "restages",
            len(entry["recoveries"]),
            flush=True,
        )
        if t.evaluate("S.money.data.fuel<.55"):
            t.evaluate("""()=>{
              h.stop(p.stops.find(t=>t.category==="fuel").index);
              const cost=S.money.price(), save=S.money.data.savings;
              h.check(S.money.station().distance<5,'pump');
              S.action('fuel');
              h.check(S.money.data.fuel===3&&S.money.data.savings===save-cost,'refuel failed')
            }""")
    totals = t.evaluate("S.money.data")
    assert totals["completed"] == opts.rides
    assert totals["cash"] + totals["upi"] == sum(r["charge"] + r["tip"] for r in records)
    assert totals["savings"] == 500 + totals["profit"]
    t.reload(wait_until="domcontentloaded")
    install(t)
    restored = t.evaluate("S.money.data")
    for k in [
        "completed",
        "rides",
        "fuel",
        "cash",
        "upi",
        "savings",
        "reputation",
        "stars",
        "bonuses",
        "expenses",
    ]:
        assert restored[k] == totals[k], (k, restored[k], totals[k])
    assert t.evaluate("S.phase==='AVAILABLE'&&!S.ride")
    checks = t.evaluate("""()=>{
       h.stage(p.sample(168,285,1,-1.5));
       const before=G.state.x;h.input(false,true);h.tick(95);h.input();
       h.check(G.state.x<before-8&&G.state.v<=0&&Math.floor(before/128)!==Math.floor(G.state.x/128),'reverse across 128m boundary');
       const after=G.state.x;
       h.key('p');const locked=G.state;h.tick(50);h.check(G.state.x===locked.x,'pause');h.key('p');
       h.key('g');h.tick(35);h.check(G.state.x===locked.x&&G.gps.open,'map pause');h.key('g');
       for(const k of ['2','3','1']){h.key(k);h.check(G.state.view===+k,'camera')}
       h.key('c');h.check(G.state.cinema,'Cinema');h.key('c');h.check(!G.state.cinema,'Play');
       const levels=[];
       for(const [id,s] of [[130,485],[40,245]]){
         h.stage(p.sample(id,s-28,1,-1.5));h.input(true);h.tick(176);h.input();
         const end=G.state;
         h.check(end.edge===id&&end.s>s,'crossing approach failed '+JSON.stringify(end));levels.push([id,end.s,end.y])
       }
       h.check(levels[0][2]-levels[1][2]>5,'layer collapse');
       h.stage(p.sample(182,25,1,.62));h.input(true,false,false,true);h.tick(70);h.input();
       const edge=G.state,projection=p.project(edge.x,edge.z,edge.y,edge.edge);
       h.check(edge.edge===182&&projection&&projection.d<=projection.width,'gully kerb');
       const alternatives=[];
       for(const edges of [[15],[2,3,4,5,6,7,8,9,10,11]]){
         h.key('r');
         h.stage(p.sample(edges[0],0,1,-2));
         const nav={legs:edges.map(edge=>({edge,s:0,t:p.edges[edge].length,dir:1}))};
         const test=h.trip(nav);test.free=true;
         h.drive(test,72000,test.waypoints.length-4);
         const end=p.nodes[12];
         const d=Math.hypot(G.state.x-end.x,G.state.z-end.z);
         alternatives.push({edges,driven:test.distance,endpointError:d});
         h.check(d<8,'alternative route '+JSON.stringify(alternatives));
       }
       return {before,after,levels,kerb:projection.d,cameras:true,map:true,pause:true,cinema:true,alternatives}
    }""")
    summary = {
        "totals": totals,
        "fully_driven": sum(not x["recoveries"] for x in records),
        "restaged": sum(bool(x["recoveries"]) for x in records),
        "passengers": sum(x["count"] for x in records),
        "driven_m": sum(x["recorded"] for x in records),
        "cross_district": sum(x["areas"][0] != x["areas"][1] for x in records),
        "collisions": sum(x["telemetry"]["collisions"] for x in records),
        "reload": True,
        "errors": errors,
        "checks": checks,
    }
    (out / "summary.json").write_text(json.dumps(summary, indent=2))
    print(summary, flush=True)
    assert not summary["restaged"], "At least one ride required recovery"


def movie(t):
    frames = out / ("sea-link" if opts.coast else "frames")
    frames.mkdir(exist_ok=True)
    meta = []

    def capture(view=1):
        at = time.monotonic()
        state = t.evaluate(
            """async view=>{
          await G.ready();
          h.key(String(view));
          G.draw();
          // Explicit readback fence before compositing HTML over the canvas.
          const gl=G.renderer.getContext();
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
          return {phase:S.phase,time:G.state.time,x:G.state.x,z:G.state.z,edge:G.state.edge};
        }""",
            view,
        )
        t.screenshot(path=frames / f"{len(meta):03d}.jpg", quality=93)
        meta.append(state)
        print(state, round(time.monotonic() - at, 2), flush=True)

    if opts.coast:
        length = t.evaluate("""()=>{
          S.action("end");
          h.stage(p.sample(0,0,1,-1.5));
          const legs=[0,1,15,12,13,14].map(edge=>({edge,s:0,t:p.edges[edge].length,dir:1}));
          window.rideTest=h.trip({legs});
          rideTest.free=true;
          return rideTest.waypoints.length;
        }""")
        capture()
        marks = [*range(240, length - 80, 240), length - 2]
    else:
        t.evaluate("h.tick(20)")
        capture()
        t.evaluate("h.collect(true)")
        capture()
        t.evaluate("h.board(true);h.tick(25)")
        capture(3)
        t.evaluate('h.until("ON_TRIP");window.rideTest=h.trip()')
        capture(2)
        marks = [85, 300, 450, 670, 955, 1280, 1450, 1900, 2240, 2380, 2520, 2760, 10000]
    for mark in marks:
        result = t.evaluate(
            """mark=>{
          h.drive(rideTest,32000,mark);
          return h.summary(rideTest)
        }""",
            mark,
        )
        if result["stuck"]:
            print("Blocked by traffic during time-lapse", result, flush=True)
            break
        capture(1)
    if opts.coast:
        print(result, flush=True)
        assert not result["stuck"] and result["state"]["z"] > 2495
    elif t.evaluate('S.phase==="ARRIVED"'):
        t.evaluate('h.until("PAYMENT");h.tick(32)')
        capture(3)
        t.evaluate('h.until("EXITING");h.tick(83)')
        capture(3)
        t.evaluate('h.until("AVAILABLE")')
        capture(1)
    else:
        raise RuntimeError("Trip ended before arrival")
    recording = "cross-city" if opts.coast else "journey"
    (out / (recording + ".json")).write_text(json.dumps(meta, indent=2))
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-framerate",
            "1.5",
            "-i",
            str(frames / "%03d.jpg"),
            "-frames:v",
            str(len(meta) * 16),
            "-pix_fmt",
            "yuv420p",
            "-vcodec",
            "libx264",
            "-threads",
            "1",
            "-crf",
            "18",
            "-r",
            "24",
            "-movflags",
            "+faststart",
            str(out / (recording + ".mp4")),
        ],
        check=True,
    )


def coverage(t):
    """Each centre line is a separate drive. Traffic is left active."""
    t.evaluate("S.action('end')")
    count = t.evaluate("p.edges.length")
    results = []
    for i in range(count):
        item = t.evaluate(
            """edge=>{
           const e=p.edges[edge],attempts=[];
           for(const dir of [1,-1,1]){
             const s=dir===1?0:e.length, t=dir===1?e.length:0;
             const end=p.sample(edge,t,dir);
             h.stage(p.sample(edge,s,dir,-.35));
             const pilot=h.trip({legs:[{edge,s,t,dir}]}); pilot.free=true;
             h.drive(pilot,42000,pilot.waypoints.length-2);
             const state=G.state,error=Math.hypot(end.x-state.x,end.z-state.z,end.y-state.y);
             const attempt={dir,error,driven:pilot.distance,events:pilot.collisions,
                 edgeAtEnd:state.edge,at:pilot.i,ok:error<4&&pilot.distance>e.length-12};
             attempts.push(attempt);if(attempt.ok)break;
           }
           return {edge,length:e.length,name:e.name,attempts,success:attempts.at(-1).ok};
        }""",
            i,
        )
        results.append(item)
        if not item["success"] or i % 20 == 0:
            print(i, item, flush=True)
        if i % 10 == 9 or i == count - 1:
            (out / "coverage.json").write_text(json.dumps(results, indent=2))
    passed = [x for x in results if x["success"]]
    summary = {
        "count": count,
        "passed": len(passed),
        "retries": sum(len(x["attempts"]) - 1 for x in results),
        "kmCenterline": sum(x["length"] for x in passed) / 1000,
        "kmSteered": sum(x["attempts"][-1]["driven"] for x in passed) / 1000,
        "failures": [x["edge"] for x in results if not x["success"]],
    }
    print(summary, flush=True)
    (out / "coverage_summary.json").write_text(json.dumps(summary, indent=2))

    assert not summary["failures"], summary


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(
            executable_path=opts.chromium,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--disable-dev-shm-usage"],
        )
        t = b.new_page(viewport={"width": 640, "height": 360})
        t.on("pageerror", lambda e: errors.append(str(e)))
        t.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        t.on("console", lambda m: errors.append(m.text[:500]) if m.type == "error" else None)
        t.goto(opts.url + "#still", wait_until="domcontentloaded")
        install(t)
        if opts.coverage:
            coverage(t)
        elif opts.movie or opts.coast:
            movie(t)
        else:
            run(t)
        b.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
