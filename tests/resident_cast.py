"""Inspect the whole cast on the same production courtyard renderer."""

import base64, sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
names = [
    "Jethalal",
    "Bhide",
    "Hathi",
    "Sodhi",
    "Daya",
    "Madhavi",
    "Anjali",
    "Komal",
    "Tapu",
    "Goli",
    "Sonu",
    "Gogi",
    "Taarak",
    "Babita",
    "Roshan",
    "Iyer",
    "Popatlal",
    "Abdul",
    "Champaklal",
    "Pinku",
]
with sync_playwright() as w:
    b = browser(w)
    p = b.new_page(viewport={"width": 1280, "height": 640})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda e: errors.append(e.text[:250]) if e.type == "error" else None
    )
    p.goto("http://127.0.0.1:4221/#still")
    p.wait_for_function("window.G||window.failed", timeout=120000)
    p.evaluate("""async()=>{
      G.setQuality(1);G.enterSite(1120,690);await G.ready();await G.loadLife()
      G.update(1/45);G.draw();await G.ready()
      const at=G.site.world(1020,655,1)
      window.row=async ([names,pose])=>{
        let cast=[]
        for(const name of names){
          const n=G.life.sim.people.find(v=>v.name===name)
          n.model=await G.life.models.load(n)
          cast.push(n)
        }
        G.lens=(c,player)=>{
          player.visible=false
          for(const n of G.life.sim.people)if(n.model)n.model.root.visible=false
          let a=G.site.yaw,d=3
          c.position.set(at.x+Math.sin(a)*d,at.y+.94,at.z+Math.cos(a)*d)
          c.lookAt(at.x,at.y+.94,at.z);c.updateMatrixWorld()
          for(const [i,n] of cast.entries()){
            const x=1020+(i-1.5)*32
            const loc=G.site.world(x,655,1)
            const look=G.site.world(x+(pose?58:0),745,1)
            Object.assign(n,{state:'waiting',greet:0,talk:pose===1,speaking:pose===1?1:0,velocity:{x:0,z:0}})
            n.model.root.rotation.y=a+(pose?.57:0)
            n.model.draw(.2,2.19+pose*.27,loc,look,d)
          }
        }
        return G.survey({eye:[1020,54,720],yaw:0,pitch:0,zoom:2.82}).split(',')[1]
      }
    }""")
    for pose in [0, 1]:
        for k in range(0, len(names), 4):
            shot = p.evaluate("v=>row(v)", [names[k : k + 4], pose])
            (out / f"cast-{pose}-{k//4}.jpg").write_bytes(base64.b64decode(shot))
            print(pose, names[k : k + 4], flush=True)
    b.close()
    assert not errors, errors
