"""Check the player, vehicle and lighting together in the production renderer."""
import base64
import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from society_views import browser

out = Path(sys.argv[1])
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    b = browser(pw)
    p = b.new_page(viewport=dict(width=640, height=360))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:350]) if m.type == 'error' or
         'Incompatible character LOD' in m.text else None)
    p.goto('http://127.0.0.1:4221/#still')
    p.wait_for_function('window.G || window.failed', timeout=120000)
    p.evaluate("""async()=>{
        G.setQuality(0)
        G.enterSite(1120,690,Math.PI/2)
        await G.ready()
        window.tick=n=>{while(n-->0)G.update(1/90)}
        window.tally=()=>{
          let tris=0
          G.player.root.traverse(o=>{if(o.isSkinnedMesh)tris+=o.geometry.index.count/3})
          return tris
        }
        window.grip=key=>{
          G.controls.a=key==='a';G.controls.d=key==='d'
          tick(75);G.draw()
          const bar=G.hero.getObjectByName('Handlebar')
          const errors=['L','R'].map((side,i)=>{
            const finger=G.player.root.getObjectByName('Bip01_'+side+'_Finger2')
            const v=bar.worldToLocal(finger.getWorldPosition(bar.position.clone()))
            return v.distanceTo(v.clone().set(i?.278:-.278,1.017,.11358))
          })
          return {errors,yaw:bar.rotation.y,triangles:tally()}
        }
    }""")
    def save(name):
        url = p.evaluate("G.renderer.domElement.toDataURL('image/jpeg',.95)")
        (out / (name+'.jpg')).write_bytes(base64.b64decode(url.split(',')[1]))

    log = {}
    for key in ['a', '', 'd']:
        r = p.evaluate('key=>grip(key)', key)
        print(key, r, flush=True)
        assert max(r['errors']) < .047
        assert r['triangles'] == 14448
        assert abs(r['yaw']-dict(a=.29,d=-.29).get(key,0)) < .002
        log[key or 'neutral'] = r
    p.evaluate("G.controls.d=false;G.look(1.35,.1,3.2);G.draw()")
    save('steering')
    log['shadows'] = p.evaluate("""()=>{
        G.enterSite(1120,690)
        G.walkAt(880,610)
        tick(2);G.draw()
        const first=G.renderer.shadowMap.autoUpdate
        tick(2);G.draw()
        const cached=!G.renderer.shadowMap.autoUpdate
        G.setQuality(1)
        tick(4);G.draw()
        return {first,cached,restored:G.renderer.shadowMap.autoUpdate,triangles:tally()}
    }""")
    print(log['shadows'], flush=True)
    assert all(log['shadows'].values())
    log['rain'] = p.evaluate("""()=>{
        G.setQuality(0)
        G.weather.set(9)
        let fabric
        G.player.root.traverse(o=>{if(o.material?.name==='Shirt')fabric=o.material})
        const initial=fabric.roughness
        tick(90);G.draw()
        const wet=fabric.roughness,covered=G.walker.sheltered
        G.walkAt(672,1156,Math.PI,20);tick(90);G.draw()
        return {initial,wet,drying:fabric.roughness,indoors:G.walker.sheltered,outdoors:!covered}
    }""")
    rain=log['rain']
    print(rain,flush=True)
    assert rain['indoors'] and rain['outdoors'] and rain['wet'] < rain['drying'] < rain['initial']
    assert not errors,errors
    (out/'integration.json').write_text(json.dumps(log, indent=2)+'\n')
    b.close()
