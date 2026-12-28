"""Offline regression tests and an optional live, adaptive Play benchmark."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()


def verify(page):
    page.goto(URL + '#still')
    page.wait_for_function('window.G || window.failed', timeout=120000)
    assert page.evaluate('!!window.G')
    for view in (1, 2, 3):
        page.keyboard.press(str(view))
        # Compare settled frames with the same camera history and simulation clock.
        page.evaluate('G.draw()')
        def capture():
            return page.evaluate('v => G.shot(v,0,false)', view)
        sun = capture()
        for label in ('8 FOG', '9 RAIN', '7 SUN'):
            page.locator('#weather').click()
            assert page.locator('#weather').inner_text() == label
            frame = capture()
            assert (frame == sun) == (label == '7 SUN'), (view, label)
        print('Restored', view, flush=True)
    for key in '897':
        page.keyboard.press(key)
        assert page.locator('#weather').inner_text().startswith(key)
    page.keyboard.press('2')
    page.keyboard.press('9')
    page.evaluate('G.draw()')
    before = page.evaluate('G.shot(2,0,false)')
    page.evaluate('for (let i=0;i<28;i++) G.update(1/60)')
    assert before != page.evaluate('G.shot(2,0,false)')
    print('Button, shortcuts and rain animation passed.', flush=True)


def benchmark(page, count):
    # Measure consecutive animation frames while driving. Include GPU backpressure
    # but no screenshots or PNG encoding. Separate the transition from the sample.
    page.goto(URL)
    page.wait_for_function("document.querySelector('#load').style.display==='none'", timeout=120000)
    page.keyboard.down('w')
    for key in '7897':
        result = page.evaluate("""async ([key,count]) => {
          const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
          const canvas=document.querySelector('canvas');
          const start=await frame();
          dispatchEvent(new KeyboardEvent('keydown',{key}));
          dispatchEvent(new KeyboardEvent('keyup',{key}));
          const handler=performance.now()-start;
          const changed=await frame();
          await frame();
          const begin=await frame();
          let end=begin;
          for(let i=0;i<count;i++) end=await frame();
          return {mode:document.getElementById('weather').innerText, frames:count,
            fps:1000*count/(end-begin), handlerMs:handler, nextFrameMs:changed-start,
            buffer:[canvas.width,canvas.height],distance:document.getElementById('dist').innerText};
        }""", [key, count])
        print(result, flush=True)
    page.keyboard.up('w')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--chromium')
    cli.add_argument('--benchmark', type=int, metavar='FRAMES')
    cli.add_argument('--width', type=int, default=960)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
            args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        page = browser.new_page(offline=True, viewport=dict(width=args.width, height=round(args.width*9/16)))
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        if args.benchmark:
            benchmark(page, args.benchmark)
        else:
            verify(page)
        browser.close()
        assert not errors, errors
