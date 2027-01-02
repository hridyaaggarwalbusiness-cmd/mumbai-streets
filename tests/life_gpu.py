"""Measure a warmed frame loop on a physical GPU, refusing software fallback."""
import json
import re
import os
import platform
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

residents = "--residents" in sys.argv[4:]

def run(browser, port):
    page = browser.new_page(viewport={"width": 960, "height": 540})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"http://127.0.0.1:{port}/#still")
    page.wait_for_function("window.G||window.failed",timeout=120000)
    renderer = page.evaluate("""()=>{
      const gl=G.renderer.getContext()
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    }""")
    print(renderer, flush=True)
    if not renderer or re.search("swiftshader|software|llvmpipe|lavapipe|softpipe|basic render",renderer,re.I):
        raise RuntimeError("Hardware GPU unavailable")
    page.evaluate("""async compare=>{
      G.setQuality(0);G.enterSite(1120,690);await G.ready()
      if(compare) {
        let seed=7325
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      }
      await G.loadLife?.()
      if(compare)for(const n of G.life.sim.people)n.model=await G.life.models.load(n)
    }""",residents)
    result = {"renderer":renderer, "views":{}}
    presets = ["Low", "Medium", "High", "Cinema"] if residents else [""]
    for q, preset in enumerate(presets):
        if residents:
            page.evaluate("async q=>{G.setQuality(q);await G.ready();await G.life.ready()}",q)
        for name, pos in [("court",[1010,705,1.57]),("shop",[332,1510,1.57])]:
            key = f"{preset} {name}".strip()
            result["views"][key] = page.evaluate("""async pos=>{
          G.walkAt(...pos);G.update(1/45);G.draw();await G.ready();await G.life?.ready()
          const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
          let t=await frame()
          const ms=[]
          for(let i=-90;i<450;i++){
            const next=await frame()
            if(document.hidden||G.renderer.getContext().isContextLost())throw Error('invalid benchmark')
            if(i>=0)ms.push(next-t)
            let dt=Math.min(.16,(next-t)/1000)
            while(dt>0){G.update(Math.min(dt,1/45));dt-=1/45}
            G.draw()
            t=next
          }
          const mean=ms.reduce((a,b)=>a+b,0)/ms.length
          const {calls,triangles,heap,textures,geometries}=G.stats
          return {ms,mean,calls,triangles,heap,textures,geometries,fps:1000/mean,p95:[...ms].sort((a,b)=>a-b)[Math.ceil(ms.length*.95)-1],
                  residents:G.life?.sim.people.length||0}
        }""",pos)
    assert not errors, errors
    page.close()
    return result

with sync_playwright() as engine:
    headless = platform.system() == "Linux" and not (os.getenv("DISPLAY") or os.getenv("WAYLAND_DISPLAY"))
    browser = engine.chromium.launch(headless=headless, executable_path=shutil.which("chromium"), args=["--enable-gpu"])
    base = run(browser, sys.argv[1])
    full = run(browser, sys.argv[2])
    assert base["renderer"]==full["renderer"]
    Path(sys.argv[3]).write_text(json.dumps(dict(base=base,full=full),indent=2))
    for k,v in full["views"].items():
        original = base["views"][k]
        assert original["residents"]==(30 if residents else 0) and v["residents"]==30
        print(k, v["fps"], "FPS", (v["mean"]/original["mean"]-1)*100, "% frame interval change")
        assert v["fps"]>=30 and v["mean"]<original["mean"]*1.10
    browser.close()
