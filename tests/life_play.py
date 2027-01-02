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
    # Cross every internal threshold along the same floor with the movement controller.
    for direction,goal in [('a',1255),('d',1710),('a',1498)]:
        x=p.evaluate("""([key,goal])=>{
          G.controls[key]=true
          for(let i=0;i<580;i++){
            const x=G.site.local(G.walker.x,G.walker.z).x
            if(Math.abs(x-goal)<1)break
            tick(1)
          }
          G.controls[key]=false;tick(21)
          return G.site.local(G.walker.x,G.walker.z).x
        }""",[direction,goal])
        assert abs(x-goal)<6,(x,goal)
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
    p.evaluate("G.enterSite(1200,775);tick(5)")
    before=p.evaluate('G.life.sim.snapshot().reputation')
    p.keyboard.press("b")
    p.evaluate("tick(6)")
    assert p.evaluate("G.life.sim.snapshot().reputation")<before
    p.evaluate("""async()=>{
      const n=G.life.sim.people.find(n=>n.name==='Taarak')
      await go(n.p.x/.03-18,n.p.z/.03,Math.PI/2)
    }""")
    p.keyboard.press('j')
    print('ride prompt',p.evaluate('document.querySelector("#neighbours").innerText'),flush=True)
    p.keyboard.press('3')
    assert p.evaluate('G.shift.booking?.name==="Taarak"')
    p.evaluate('G.place(G.plan.sample(168,195,1,-1.65));tick(20);G.draw()')
    assert p.evaluate('G.shift.ride?.resident==="Taarak"&&G.shift.phase==="REQUESTED"')
    p.keyboard.press('e')
    p.evaluate('tick(280);G.draw()')
    print('passenger',p.evaluate('[G.shift.phase,G.shift.ride?.name]'),flush=True)
    assert p.evaluate('G.shift.phase==="ON_TRIP" && G.life.sim.people.find(n=>n.name==="Taarak").model.root.visible')
    assert not errors,errors
    b.close()
