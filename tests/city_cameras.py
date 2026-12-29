"""Exercise normal startup and waypoint selection, then capture the nine WebGL views."""
import argparse
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:3000/')
parser.add_argument('--output', type=Path, default=Path('test-output'))
args = parser.parse_args()
out = args.output / 'cameras'
out.mkdir(parents=True, exist_ok=True)
errors = []

def open_game(browser, url, width, height):
    t = browser.new_page(viewport={'width': width, 'height': height})
    t.set_default_timeout(120000)
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.on('console', lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    t.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    t.goto(url, wait_until='domcontentloaded')
    t.wait_for_selector('#load', state='hidden')
    assert not errors, errors
    return t

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
    t = open_game(browser, args.url, 1280, 800)
    assert t.evaluate('!window.G')
    t.keyboard.press('g')
    t.wait_for_selector('#navigation')
    buttons = t.locator('#navigation article button')
    assert buttons.count() == 12
    buttons.nth(1).click()
    tip = t.locator('#navtip').inner_text()
    print('Waypoint', tip, flush=True)
    assert 'Central Station' in tip
    t.screenshot(path=args.output / 'map-ui.png')
    t.keyboard.press('g')
    t.wait_for_selector('#navigation', state='hidden')
    t.keyboard.press('p')
    t.screenshot(path=args.output / 'driver-ui.png')
    t.close()
    t = open_game(browser, args.url+'#still', 960, 540)
    t.wait_for_function('!!window.G')
    t.evaluate('G.ready()')
    for weather in (7, 8, 9):
        for view in (1, 2, 3):
            data = t.evaluate(f'G.shot({view},{weather})')
            (out / f'{weather}{view}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
            print(weather, view, t.evaluate('G.stats'), flush=True)
    browser.close()
    assert not errors, errors
    print('No console or network errors recorded.')
