"""Exercise controls through the keyboard and inspect production simulation state."""
from pathlib import Path
import json,sys
from society_views import browser
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=768,height=432))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:300]) if e.type=='error' else None)
 p.goto('http://127.0.0.1:4221/#still')
 p.wait_for_function('window.G',timeout=120000)
 p.evaluate('G.player.ready.then(()=>true)')
 p.evaluate("""()=>{
 window.tick=n=>{while(n-->0)G.update(1/45)}
 window.tap=k=>{for(let type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{key:k}))}
 }""")
 results={}
 def test(name,action,condition):
  p.evaluate('()=>{'+action+'}')
  ok=p.evaluate('!!('+condition+')')
  print(name,ok,flush=True)
  results[name]=ok
  (out/'checks.json').write_text(json.dumps(results,indent=2))
  assert ok,(name,p.evaluate('[G.walker&&G.site.local(G.walker.x,G.walker.z),G.walker?.busy?.p?.label,G.shift.notice,G.state]'))
 test('Street dismount','tick(1);tap("f");tick(96)','G.walker?.grounded&&!G.walker.board')
 test('Return and resume','tap("f");tick(112);G.controls.w=true;tick(42)','!G.walker&&G.state.v>.4')
 test('Unsafe exit','tap("f");G.controls.w=false','!G.walker')
 test('Society dismount','G.enterSite(1120,690);tap("f");tick(100)','G.walker&&!G.walker.board')
 test('Crouch','G.controls.control=true;tick(24)','G.walker.crouch>.9')
 test('Jump','G.controls.control=false;tick(15);tap("v");tap(" ");tick(10)','G.walker.first&&!G.walker.grounded&&G.walker.vy>0')
 test('Land','G.controls.space=false;tick(50);tap("v")','G.walker.grounded&&!G.walker.first')
 test('Sprint','G.walkAt(850,630,Math.PI/2);G.controls.w=G.controls.shift=true;tick(56)','G.walker.speed>4.9')
 test('No remote return','G.controls.w=G.controls.shift=false;tick(20);tap("f");tick(160)','G.walker')
 test('Bench','G.walkAt(405,1452,Math.PI);tap("e");tick(65)','G.walker.busy?.rest&&G.walker.seat>.99')
 test('Stand','tap("e");tick(65)','!G.walker.busy&&G.walker.seat<.01')
 test('Shop','G.walkAt(422,1527);window.savings=G.shift.money.data.savings;tap("e");tick(48)','savings-G.shift.money.data.savings===15&&localStorage.getItem("gulmohar.pocket.1")==="1"')
 test('Bag','tap("i")','G.player.ui.page==="items"&&document.querySelector("#pocket").innerText.includes("1 / 9")')
 p.get_by_text('Drink lime soda').click()
 test('Drink','tap("p")','G.player.ui.page==="phone"&&localStorage.getItem("gulmohar.pocket.1")==="0"')
 p.get_by_text('Wallet & shift earnings').click()
 test('Wallet','','G.player.ui.page==="wallet"&&document.querySelector("#pocket").innerText.includes("485")')
 test('Temple','tap("Escape");G.walkAt(-64,344,0,14);tap("e");tick(10)','G.walker.busy?.p.label==="Ring temple bell"')
 test('Office','tick(40);G.walkAt(673,1109,0,17);tick(46)','G.site.door>.9')
 test('Gate','G.walkAt(304,1422);tap("e");tick(95)','G.site.gate>.9')
 test('Balcony','G.walkAt(722,343,0,5);tap("e");tick(47)','G.walker.balcony')
 test('Return downstairs','tap("e");tick(10)','!G.walker.balcony')
 test('Gada stairs','G.walkAt(1524,413);G.controls.w=true;tick(430)','G.walker.y>G.site.height+2.5')
 test('Stair descent','G.controls.w=false;G.controls.s=true;tick(430)','Math.abs(G.walker.y-G.site.height)<.1')
 test('Clubhouse stairs','G.controls.s=false;G.walkAt(1477,957,Math.PI);G.controls.w=true;tick(142)','G.walker.y>G.site.height+.1')
 test('Weather','G.controls.w=false;tap("9");tick(20)','G.shift.weather===9')
 test('Cinema','tap("l");tap("l")','G.state.cinema')
 test('Restore Play','tap("l")','!G.state.cinema')
 test('Phone waypoint','tap("p")','G.player.ui.page==="phone"')
 p.get_by_text('Find my auto').click()
 test('Parked auto marked','','G.gps.target?.parked')
 p.reload()
 p.wait_for_function('window.G',timeout=120000)
 test('Reload wallet','','G.shift.money.data.savings===485&&G.shift.money.data.expenses===15')
 print('Errors',errors)
 assert not errors
 b.close()
