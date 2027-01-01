"""Check Play Low draw budgets and state restoration at the court and garden.
Run against a local production server like tests/society_views.py.
"""
import sys
from playwright.sync_api import sync_playwright
from society_views import browser

with sync_playwright() as playwright:
    chromium=browser(playwright)
    page=chromium.new_page(viewport={'width':480,'height':270})
    page.goto((sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4221/')+'#still')
    page.wait_for_function('window.G || window.failed',timeout=120000)
    counts=page.evaluate("""async()=>{
      G.enterSite(1120,690,Math.PI/2)
      await G.ready()
      if(G.estate.stats.errors.length)throw Error(G.estate.stats.errors)
      const rows=[]
      for(const [x,z] of [[1120,690],[840,610],[134,670],[342,1499]]){
        const at=G.site.world(x,z)
        function sample(quality){
          G.estate.update(at,7,0,quality)
          let calls=0,triangles=0,casters=0
          const items=[]
          G.estate.root.traverseVisible(o=>{
            if(!o.isMesh)return
            const g=o.geometry,count=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)
            const n=count*(o.isInstancedMesh?o.count:1)/3
            if(!(n>0))throw Error('Invalid count '+o.parent.name)
            items.push([o.id,o.castShadow,n])
            calls++
            triangles+=n
            if(o.castShadow)casters+=n
          })
          return {calls,triangles,casters,signature:JSON.stringify(items)}
        }
        sample(1)
        const high=sample(3),low=sample(0),restored=sample(3)
        if(high.signature!==restored.signature)throw Error("Preset restoration failed "+[x,z,high.triangles,restored.triangles])
        delete low.signature
        delete high.signature
        rows.push({x,z,high,low})
      }
      return rows
    }""")
    chromium.close()
    for row in counts:
        print(row)
        for k in ['calls','triangles','casters']:
            assert 0<row['low'][k]<row['high'][k],row
        if row['x']>=800:
            assert row['low']['triangles']<350000,row
