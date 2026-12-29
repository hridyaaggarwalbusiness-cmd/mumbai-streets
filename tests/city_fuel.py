"""Test the dashboard in the production engine and check all six CNG stops."""
from pathlib import Path
import argparse
import os
from playwright.sync_api import sync_playwright
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--url',default='http://127.0.0.1:4179/')
cli.add_argument('--output',type=Path,default=Path('test-output'))
args=cli.parse_args()
args.output.mkdir(exist_ok=True,parents=True)
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=1056,height=660))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(args.url+'#still',wait_until='domcontentloaded')
    page.wait_for_function('!!window.G || !!window.failed',timeout=120000)
    page.evaluate('G.setQuality(0);G.ready()')
    page.keyboard.press('Tab')
    page.evaluate('G.draw()')
    page.screenshot(path=args.output/'fuel.png')
    page.locator('[data-act=pump]').click()
    result=page.evaluate('''()=>{
      const {plan,shift,gps}=G;
      if(shift.panel || gps.target!==shift.money.station().stop)throw Error('Routing failure');
      const fuel=plan.stops.filter(o=>o.category==='fuel');
      if(fuel.length!==6)throw Error('Fuel station count');
      const picked=gps.target.name;
      let checks=0;
      for(const p of plan.stops){
        G.place(plan.sample(p.edge,p.s,1,-.8));
        const result=shift.money.station();
        const distance=Math.min(...fuel.map(t=>plan.route(G.state,t).length));
        if(Math.abs(result.distance-distance)>.01)throw Error('Nearest pump '+p.name);
        if(p.category==='fuel' && (result.stop!==p || result.distance>5))throw Error('Access '+p.name);
        checks++;
      }
      return {picked,checks,pumps:fuel.length};
    }''')
    browser.close()
    print(result, errors)
    assert not errors, errors
