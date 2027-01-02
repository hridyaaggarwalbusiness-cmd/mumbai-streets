"""Run against the production build at 4221. No changes to a player's save."""
from playwright.sync_api import sync_playwright
from society_views import browser

with sync_playwright() as engine:
    b=browser(engine)
    p=b.new_page(viewport={'width':640,'height':360})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
    p.goto('http://127.0.0.1:4221/#still')
    p.wait_for_function('window.G||window.failed',timeout=120000)
    p.evaluate("""async()=>{
      G.setQuality(0);G.enterSite(1000,690);await G.ready();await G.loadLife()
      window.tick=n=>{for(let i=0;i<n;i++)G.update(1/45)}
      window.go=async(x,z,yaw,h=1)=>{
        G.walkAt(x,z,yaw,h);tick(6);await G.life.ready();tick(6)
      }
      await go(1942,541,Math.PI/2)
    }""")
    p.keyboard.press('j')
    print('conversation',p.evaluate('document.querySelector("#neighbours").innerText'),flush=True)
    assert p.evaluate('G.life.talking')
    p.keyboard.press('2')
    assert p.evaluate('G.life.sim.snapshot().errand.to==="Abdul"')
    p.evaluate('go(468,1531,Math.PI/2,8)')
    p.keyboard.press('j')
    assert p.evaluate('G.life.sim.snapshot().errand===null')
    print('message delivered',flush=True)
    p.evaluate('go(1498,224,0,106)')
    p.keyboard.press('e')
    p.evaluate('tick(48)')
    assert p.evaluate('!!G.walker.gada')
    p.evaluate('G.controls.w=true;tick(35);G.controls.w=false;tick(18)')
    print('home',p.evaluate('G.site.local(G.walker.x,G.walker.z)'),flush=True)
    assert p.evaluate('G.site.local(G.walker.x,G.walker.z).z<122')
    p.evaluate('G.controls.s=true;tick(45);G.controls.s=false;tick(14)')
    p.keyboard.press('e')
    assert p.evaluate('!G.walker.gada')
    for i in range(3):
        p.evaluate("""async()=>{
         G.enterSite();tick(10);await go(1942,541,Math.PI/2)
         G.controls.w=true;window.clearance=Infinity
         for(let k=0;k<55;k++){
          tick(1)
          const a=G.site.local(G.walker.x,G.walker.z),b=G.life.sim.people[0].p
          clearance=Math.min(clearance,Math.hypot(a.x*.03-b.x,a.z*.03-b.z))
         }
         G.controls.w=false;tick(10)
        }""")
        print('clearance',p.evaluate('clearance'),flush=True)
        assert p.evaluate('clearance>.52')
        print('visit',i+1,p.evaluate('G.life.models.pool.size'),flush=True)
    p.evaluate('G.life.save()')
    assert p.evaluate('JSON.parse(localStorage["gulmohar.society.v1"]).people.Bhide.trust>=2')
    assert not errors,errors
    b.close()
