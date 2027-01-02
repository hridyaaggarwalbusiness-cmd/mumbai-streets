"""Staged poses in the game's production #still courtyard. No renderer overrides."""

import sys, base64, os
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser

port, folder, *names = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
actions = os.getenv("GESTURES")
with sync_playwright() as w:
    b = browser(w)
    p = b.new_page(
        viewport=(
            {"width": 560, "height": 400} if actions else {"width": 900, "height": 650}
        )
    )
    p.on("pageerror", lambda e: print(e, flush=True))
    p.on(
        "console",
        lambda e: (
            print(e.text[:500], flush=True) if e.type in ["warning", "error"] else None
        ),
    )
    p.goto("http://127.0.0.1:" + port + "/#still")
    p.wait_for_function("window.G||window.failed", timeout=120000)
    p.evaluate("""async()=>{
      G.setQuality(1);G.enterSite(1120,690);await G.ready();await G.loadLife()
      G.update(1/45);G.draw();await G.ready()
      const at=G.site.world(1020,655,1), look=G.site.world(1020,800,1)
      window.frame=async ([name,d,angle,y,zoom,t,gesture])=>{
        const n=G.life.sim.people.find(v=>v.name===name)
        const m=await G.life.models.load(n)
        n.model=m
        Object.assign(n,{state:'waiting',greet:gesture?1:0,talk:!!gesture,speaking:gesture?1:0,velocity:{x:0,z:0}})
        G.lens=(c,player)=>{
          player.visible=false
          for(const other of G.life.sim.people)if(other.model)other.model.root.visible=false
          let a=G.site.yaw+angle
          c.position.set(at.x+Math.sin(a)*d,at.y+y,at.z+Math.cos(a)*d)
          c.lookAt(at.x,at.y+y,at.z); c.updateMatrixWorld()
          m.root.rotation.y=G.site.yaw
          m.draw(.15,t,at,look,d)
        }
        const url=G.survey({eye:[1020,54,720],yaw:0,pitch:0,zoom})
        return url.split(',')[1]
      }
    }""")
    for name in names or ["Jethalal", "Bhide"]:
        views = [
            ("face", 1, 0, 1.59, 4.2),
            ("side", 1, 1.55, 1.59, 4.2),
            ("body", 3, 0, 0.91, 2.84),
            ("wide", 8, 0.3, 1, 1.82),
        ]
        if actions:
            views = [
                (f"{tag}-{k}", d, a, y, z)
                for tag, d, a, y, z in views
                for k in range(3)
            ]
        for i, (tag, d, angle, y, zoom) in enumerate(views):
            shot = p.evaluate(
                "v=>frame(v)",
                [
                    name,
                    d,
                    angle,
                    y,
                    zoom,
                    2.18 + (i * 0.15 if actions else 0),
                    bool(actions),
                ],
            )
            (out / f"{name}-{tag}.jpg").write_bytes(base64.b64decode(shot))
            print(name, tag, flush=True)
    b.close()
