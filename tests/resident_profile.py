"""Repeatable, synchronized on-foot frame samples with existing graphics presets."""

from society_views import browser
from playwright.sync_api import sync_playwright
from pathlib import Path
from statistics import mean, median
import json, sys

port, path, *args = sys.argv[1:]
out = Path(path)
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as engine:
    b = browser(engine)
    p = b.new_page(viewport={"width": 640, "height": 360})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console",
        lambda m: (
            errors.append(m.text[:400])
            if m.type == "error" or "Resident unavailable" in m.text
            else None
        ),
    )
    p.goto(f"http://127.0.0.1:{port}/#still")
    p.wait_for_function("window.G||window.failed", timeout=120000)
    report = {"browser": b.version, "errors": errors, "presets": {}}
    report["renderer"] = p.evaluate("""async()=>{
      G.enterSite(1120,690);await G.ready()
      // Same starting schedules, including activity selection and visit timing.
      let seed=7325
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      await G.loadLife()
      G.walkAt(1010,705,1.57)
      // The society controller skips its first 1/45 s update. Warm all identities
      // before sampling to keep network completion out of the frame timings.
      for(let i=0;i<6;i++)G.update(1/45)
      G.draw();await G.ready()
      const {sim,models}=G.life
      for(const n of sim.people)n.model=await models.load(n)
      if(sim.people.length!==30)throw Error('Expected all 30 rigs')

      const gl=G.renderer.getContext(), pixel=new Uint8Array(4)
      window.measure=()=>{
        const start=performance.now()
        for(let i=0;i<4;i++)G.update(1/45)
        G.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        if(gl.isContextLost()||gl.getError())throw Error('WebGL failure')
        const {calls,triangles,heap,textures,geometries}=G.stats
        return {ms:performance.now()-start,calls,triangles,heap,textures,geometries,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
          visible:G.life.sim.people.filter(n=>n.model?.root.visible).map(n=>n.name)}
      }
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }""")
    for q, name in enumerate(("Low", "Medium", "High", "Cinema")):
        p.evaluate("async q=>{G.setQuality(q);await G.ready();await G.life.ready()}", q)
        for _ in range(3):
            p.evaluate("measure()")
        rows = [p.evaluate("measure()") for _ in range(int(args[0]) if args else 6)]
        assert all(
            len(row["visible"]) >= 5 for row in rows
        ), "Incomplete resident warmup"
        ms = [r["ms"] for r in rows]
        report["presets"][name] = {
            "rows": rows,
            "meanMs": mean(ms),
            "medianMs": median(ms),
            "fps": 1000 / mean(ms),
        }
        print(
            name,
            round(mean(ms)),
            rows[-1]["calls"],
            rows[-1]["triangles"],
            errors,
            flush=True,
        )
        p.screenshot(path=str(out / (name + ".jpg")), quality=94)
        (out / "frames.json").write_text(json.dumps(report, indent=2))
    b.close()
    assert not errors, errors
