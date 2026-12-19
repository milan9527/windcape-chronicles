"""Playwright regression test for the three walk-in shops and street saves."""
import os
from contextlib import nullcontext
from test_player import temporary_player, open_game
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1]
out = Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
online = url.startswith('https://')
doors = [(-3.3, -45.9), (2.9, -42.4), (2.48, -47.52)]

with (temporary_player() if url.startswith('https://') else nullcontext()) as credentials, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 1376, 'height': 768})
    errors = []
    downloads = []
    page.on('request', lambda req: downloads.append(req.url) if req.url.endswith('/market-data.js') else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text) if e.type == 'error' else None)
    # Advance the simulation at a fixed step so that software and hardware runs agree.
    page.add_init_script('window.requestAnimationFrame=()=>0')
    js = page.evaluate
    key = page.keyboard.press

    def ready():
        page.wait_for_function("!document.body.inert && typeof progress==='object'", polling=150)
        if online:
            page.wait_for_function('progress.status.includes("自动存档已开启")', polling=150)
        page.wait_for_timeout(400)

    def draw(name='', steps=1):
        error = js('''steps=>{
            for(let i=0;i<steps;i++)update(.025);
            draw();return render.getContext().getError()
        }''', steps)
        assert not error and not errors, (error, errors)
        if name:
            page.screenshot(path=out / (name + '.jpg'), quality=96)

    def walk(direction, steps):
        page.keyboard.down(direction)
        draw(steps=steps)
        page.keyboard.up(direction)

    open_game(page, url, credentials)
    ready()
    draw('overlook')
    assert not downloads and not js('marketStream.ready')
    for i, (x, z) in enumerate(doors):
        js('i=>select(i)', i)
        key('p')
        draw('portrait'+str(i), 9)
        assert js('getComputedStyle($("labels")).display==="none"')
        if i == 0:
            # Use actual hit testing even with the animation clock stopped.
            def click(selector):
                box = page.locator(selector).bounding_box()
                page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
            click('[data-portrait=g]')
            assert js('poseIndex===1')
            for expected in [1, 2, 0]:
                click('[data-portrait=next]')
                assert js('i=>idx===i && poseIndex===1 && !!storedCamera', expected)
            click('[data-portrait=o]')
            assert js('mode==="photo"')
            click('[data-photo=close]')
            click('[data-portrait=p]')
            assert js('!storedCamera && !poseIndex && !mode')
        else:
            key('p')
        js('([x,z])=>teleport(x,z)', [x, z])
        if i == 0:
            draw()
            page.wait_for_function('marketStream.ready', polling=100)
        draw('door'+str(i), 27)
        assert len(downloads) == 1
        assert js('scene.children.filter(m=>m.isLOD && m.levels.length===2 && m.levels[0].object.material===mats[8] && m.levels[0].object.visible).length===3')
        assert js('i=>action?.includes(boutiques[i].name)', i), js('action')
        key('f')
        draw('room'+str(i), 14)
        assert js('i=>inside===boutiques[i] && $("actions").hidden', i)
        walk('w', 19)
        assert js('action?.includes(inside.host)'), js('[action,P.z]')
        for n in range(2):
            key('f')
            assert js('n=>$("notice").textContent.includes(inside.lines[n])', n)
            draw('talk'+str(i) if not n else '')
        walk('s', 56)
        assert js('action==="返回商业街"'), js('[action,P.z]')
        key('f')
        draw()
        assert js('([x,z])=>!inside&&!$("actions").hidden&&Math.hypot(P.x-x,P.z-z)<.01', [x, z])
        print(js('i=>boutiques[i].name', i), 'OK', flush=True)
    if online:
        key('f')
        assert js('!!inside')
        js('async()=>{select(0);await progress.save()}')
        page.wait_for_function('progress.status.includes("已保存")', polling=150)
        page.reload()
        ready()
        draw()
        assert js('([x,z])=>idx===0&&!inside&&Math.hypot(P.x-x,P.z-z)<.01', doors[-1])
        print('Street save and restore OK')
    assert not errors, errors
    browser.close()
