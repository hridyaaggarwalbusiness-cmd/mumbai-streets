"""Check every exported skin, visibility transitions and renderer resource counts."""
from playwright.sync_api import sync_playwright
from society_views import browser
import json

with sync_playwright() as engine:
    b = browser(engine)
    p = b.new_page(viewport={"width": 480, "height": 270})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    p.goto("http://127.0.0.1:4221/#still")
    p.wait_for_function("window.G||window.failed", timeout=120000)
    report = p.evaluate("""async()=>{
        G.setQuality(0);G.enterSite(1020,630);await G.ready();await G.loadLife()
        const {sim,models}=G.life
        const ranges=[]
        for(const n of sim.people){
          const m=n.model=await models.load(n)
          const at=G.site.world(1020,630,1), look=G.site.world(1020,700,1)
          const mesh=m.root.getObjectByProperty('isSkinnedMesh',true)
          const g=mesh.geometry
          const full=g.drawRange.count
          const detailed=!!m.b.Hips
          const original=G.camera.position.clone()
          G.camera.position.copy(at);G.camera.position.z+=20
          m.draw(.2,1,at,look,20)
          const far=g.drawRange.count, start=g.drawRange.start
          G.camera.position.copy(at);G.camera.position.z+=.5
          m.draw(.2,1.2,at,look,.5)
          G.camera.position.copy(original)
          if((detailed?start<=full:start!==full) || g.index.array.subarray(full).some(i=>i>=g.attributes.position.count))throw Error(n.name+' invalid indices')
          if(!(far<full*.65 && far>full*(detailed?.02:.2) && g.drawRange.count===full)) throw Error(n.name+' distance detail')
          m.root.updateMatrixWorld(true)
          for(const bone of Object.values(m.b))
            if(!bone.matrixWorld.elements.every(Number.isFinite)) throw Error(n.name+' '+bone.name)
          ranges.push([n.name,full/3,far/3])
          m.root.visible=false
        }
        window.visit=async i=>{
          G.enterSite()
          G.walkAt(...[[1010,705,1.57],[332,1510,1.57],[1942,541,1.57]][i%3])
          for(let k=0;k<24;k++)G.update(1/45)
          G.draw();await G.ready();await G.life.ready()
          const gl=G.renderer.getContext()
          gl.finish()
          if(gl.isContextLost()||gl.getError())throw Error('WebGL')
          return {pool:models.pool.size,...G.renderer.info.memory}
        }
        return ranges
    }""")
    assert len(report) == 30
    print(json.dumps(report), flush=True)
    rows=[]
    for i in range(24):
        row = p.evaluate("i=>visit(i)",i)
        rows.append(row)
        print(i+1, json.dumps(row),flush=True)
    assert all(r["pool"]==30 for r in rows)
    for k in ("textures","geometries"):
        assert max(r[k] for r in rows[-6:]) <= max(r[k] for r in rows[9:15])+3, k
    b.close()
    assert not errors, errors
