"""Simulate ground routes, collision and camera movement using the shipped scene."""
import json
import os
from contextlib import nullcontext
from test_player import temporary_player, open_game
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'local'
with (temporary_player() if url.startswith('https://') else nullcontext()) as credentials, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    open_game(page, url, credentials)
    page.wait_for_function('!document.body.inert && typeof progress==="object"',polling=150)
    result=page.evaluate(Path(__file__).with_name('spatial.js').read_text())
    if len(sys.argv)>2:
        Path(sys.argv[2]).write_text(json.dumps(result,ensure_ascii=False))
    print(result['summary'],result['issues'][:20],errors)
    assert not errors and not result['issues']
