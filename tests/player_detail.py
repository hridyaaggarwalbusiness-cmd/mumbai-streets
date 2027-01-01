"""Inspect first-person body and all four sides of the character in-game."""
from pathlib import Path
from society_views import browser
from playwright.sync_api import sync_playwright
import sys,base64,json
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as w:
 b=browser(w)
 p=b.new_page(viewport=dict(width=960,height=540),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:400]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4221/#still')
 p.wait_for_function('window.G',timeout=120000)
 p.evaluate("""async()=>{
   G.setQuality(1)
   G.enterSite(1120,690);await G.ready()
   window.tick=n=>{while(n-->0)G.update(1/90)}
   window.shot=()=>{tick(9);G.draw();return G.renderer.domElement.toDataURL('image/jpeg',.96)}
 }""")
 def snap(label):
  result=p.evaluate('shot()')
  (out/(label+'.jpg')).write_bytes(base64.b64decode(result.split(',')[1]))
  print(label,flush=True)
 p.locator('#pad button').first.tap()
 p.evaluate('tick(220)')
 assert p.evaluate('G.walker&&!G.walker.board')
 snap('outside')
 p.get_by_text('View',exact=True).last.tap()
 assert p.evaluate('G.walker.first')
 p.evaluate('G.walker.tilt=-1.22;tick(29)')
 snap('first')
 p.locator('#pad button').filter(has_text='Jump').tap()
 p.evaluate('tick(21)')
 assert p.evaluate('!G.walker.grounded')
 p.evaluate('tick(70)')
 p.locator('#pad button').filter(has_text='Phone').tap()
 p.locator('#pocket').wait_for(state='visible')
 p.locator('#pocket header button').tap()
 stick=p.locator('#pad div').first.bounding_box()
 p.mouse.move(stick['x']+48,stick['y']+10)
 p.mouse.down()
 p.evaluate('tick(46)')
 assert p.evaluate('G.walker.speed>1')
 p.mouse.up()
 p.evaluate('tick(20)')
 p.evaluate("""()=>{
   G.walkAt(962,640);tick(10)
   G.lens=(cam,root)=>{
     let [angle,d,h,fov]=window.pose
     const p=root.position
     cam.position.set(Math.sin(angle)*d,h+.03,Math.cos(angle)*d).applyQuaternion(root.quaternion).add(p)
     cam.lookAt(p.x,p.y+h,p.z);cam.fov=fov;cam.far=35;cam.updateProjectionMatrix()
   }
 }""")
 for label,pose in [('front',[0,3.23,.92,36]),('right',[1.57,3.23,.92,36]),('back',[3.14,3.23,.92,36]),('left',[-1.57,3.23,.92,36]),('face',[.18,.81,1.587,34]),('profile',[-1.15,.84,1.587,35])]:
  p.evaluate('v=>{window.pose=v}',pose);snap(label)
 print('Errors',errors)
 assert not errors
 b.close()
