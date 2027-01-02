"""Alternate baseline and new build samples to reduce time-dependent CPU bias."""
import json
from pathlib import Path
from statistics import mean, median
import sys
from playwright.sync_api import sync_playwright
from society_views import browser

with sync_playwright() as engine:
    b = browser(engine)
    pages = []
    errors = []
    report = {"browser": b.version, "views": {}, "errors": errors}
    for index,port in enumerate(sys.argv[1:3]):
        p = b.new_page(viewport={"width":480,"height":270})
        pages.append(p)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
        p.goto(f"http://127.0.0.1:{port}/#still")
        p.wait_for_function("window.G||window.failed", timeout=120000)
        renderer = p.evaluate("""async()=>{
          G.setQuality(0);G.enterSite(1120,690);await G.ready();await G.loadLife?.()
          const gl=G.renderer.getContext(), pixel=new Uint8Array(4)
          window.measure=()=>{
            const start=performance.now()
            for(let i=0;i<4;i++)G.update(1/45)
            G.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
            if(gl.isContextLost()||gl.getError())throw Error("WebGL")
            const {calls,triangles,geometries,textures}=G.stats
            return {ms:performance.now()-start,calls,triangles,geometries,textures}
          }
          return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)
        }""")
        assert p.evaluate("G.life?.sim.people.length||0")==30*index
        assert report.setdefault("renderer",renderer)==renderer
    for name,pose in [("court",[1010,705,1.57]),("shop",[332,1510,1.57])]:
        for p in pages:
            p.evaluate("""async pos=>{
              G.walkAt(...pos);G.update(1/45);G.draw();await G.ready()
              G.update(1/45);await G.life?.ready()
            }""",pose)
        pages[0].wait_for_timeout(900)
        rows = [[],[]]
        for i in range(-4,24):
            for j in ([0,1] if i%2==0 else [1,0]):
                r = pages[j].evaluate("measure()")
                if i>=0:
                    rows[j].append(r)
        view=report["views"][name]={}
        for label,samples in zip(("base","cast"),rows):
            times=[r["ms"] for r in samples]
            view[label]=dict(mean=mean(times),median=median(times),fps=1000/mean(times),rows=samples)
        view["changePercent"]=100*(view["cast"]["mean"]/view["base"]["mean"]-1)
        print(name, view["base"]["mean"],view["cast"]["mean"],view["changePercent"],flush=True)
        Path(sys.argv[3]).write_text(json.dumps(report,indent=2))
    b.close()
    assert not errors, errors
