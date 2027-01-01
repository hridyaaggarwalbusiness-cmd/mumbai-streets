"""Exercise the published user interface in a fresh browser without #still."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser

url,folder=sys.argv[1:]
out=Path(folder)
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    b=browser(w)
    p=b.new_page(viewport={'width':800,'height':450})
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:300]))
    p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(url,wait_until='domcontentloaded')
    p.locator('#load').wait_for(state='hidden')
    p.keyboard.press('g')
    p.locator('#visitSite').click()
    print('Map visit selected',flush=True)
    p.wait_for_function("document.querySelector('#borough').textContent==='Gokuldham Society'")
    p.wait_for_function("""performance.getEntriesByType('resource').filter(e=>e.name.includes('/society/')&&e.name.endsWith('.glb')).length>=6""")
    print('Arrived and downloaded',flush=True)
    p.keyboard.press('f')
    p.locator('#walkHint').filter(has_text='Enter auto').wait_for(state='visible')
    print('On foot',flush=True)
    p.keyboard.press('y')
    p.locator('#walkHint').filter(has_text='Return downstairs').wait_for(state='visible')
    p.screenshot(path=out/'balcony.jpg',type='jpeg',quality=93)
    p.keyboard.press('e')
    p.locator('#walkHint').filter(has_text='Enter auto').wait_for(state='visible')
    p.keyboard.press('f')
    p.wait_for_function("document.querySelector('#cam').textContent==='Chase'")
    p.keyboard.press('2')
    p.wait_for_function("document.querySelector('#cam').textContent==='Driver'")
    p.screenshot(path=out/'driver.jpg',type='jpeg',quality=93)
    p.keyboard.press('g')
    p.locator('#visitSite').wait_for(state='visible')
    p.screenshot(path=out/'map.jpg',type='jpeg',quality=93)
    result=dict(url=url,renderer=b.version,errors=errors,mode=p.locator('#mode').inner_text(),
                borough=p.locator('#borough').text_content(),camera=p.locator('#cam').inner_text(),
                stops=p.locator('#gokulStops button').count())
    print(result,flush=True)
    (out/'visit.json').write_text(json.dumps(result,indent=2)+'\n')
    b.close()
    assert result['stops']==10 and not errors
