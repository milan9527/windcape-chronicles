"""Play a full campaign via input, test isolated trial, purchases and reload."""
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

with (temporary_player() if online else nullcontext()) as credentials, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 1376, 'height': 768})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text) if e.type == 'error' else None)
    # Advance the simulation at a fixed step so that software and hardware runs agree.
    page.add_init_script('window.requestAnimationFrame=()=>0')
    js = page.evaluate
    key = page.keyboard.press

    def ready():
        page.wait_for_function("!document.body.inert && typeof progress==='object'", polling=150)
        js("window.paint=present;present=()=>{}")
        assert not errors,errors

    def step(n=1,button=None):
        if button:page.keyboard.down(button)
        js("n=>{for(let i=0;i<n&&!mode;i++)update(.025);draw()}",n)
        if button:page.keyboard.up(button)
        assert not errors,errors

    def show():
        print(js("[stage,P.x.toFixed(1),P.z.toFixed(1),mode,typeof action==='object'?!!action:action,foes.map(f=>f.hp),hp,coins,progress.status]"))

    def snap(name):
        if os.getenv("SHOTS"):
            js("paint()")
            page.screenshot(path=out/(name+'.jpg'),quality=94)

    def story(n):
        show()
        for _ in range(n):key("f")
        step()
        assert not js('mode')

    def click(name):
        js("name=>document.querySelector('[data-do='+name+']').click()",name)

    open_game(page, url, credentials)
    ready()
    step()
    snap("arrival")
    page.mouse.move(560, 350)
    page.mouse.down()
    page.mouse.move(591, 350)
    page.mouse.up()
    step(25,'a')
    step(78,'w')
    story(4)
    assert js('stage===1')
    key('q')
    key('e')
    step(18)
    show()
    if js('stage===1'):
        key('2')
        key('q')
        step(18)
    assert js('stage===2')
    step(25,'d')
    step(69,'w')
    story(3)
    assert js('stage===3')
    step(185,'w')
    step(7,'d')
    step(100,'w')
    show()
    step(96,'w')
    show()
    snap("battle")
    for k in '321':
        key(k)
        key('q')
        step(16)
        key('e')
        step(16)
    step(150,'j')
    show()
    assert js('stage===4')
    step(62,'w')
    story(4)
    show()
    assert js("stage===5 && action==='潮音试炼'")
    key('f')
    click("start")
    step(119)
    show()
    snap("trial")
    key('Escape')
    assert js("mode==='challengePause'")
    click("retire")
    assert js("!trial&&mode==='result'&&!bestMs")
    click("start")
    for i in range(15):
        key(str(1+i%3))
        for skill in 'qej':
            key(skill)
            step(16)
            if js('!trial'):break
        if js('!trial'):break
    show()
    assert js("mode==='result'&&bestMs>0&&coins===910")
    click("close")
    step()
    assert js("goal()!==bell")
    for i in [1,2]:
        js('([x,z])=>teleport(x,z)',doors[i])
        step()
        key("f")
        step(19,"w")
        key("r")
        show()
        assert js("mode==='shop'"),js("[inside?.name,atCounter(),roomX]")
        click("buy")
        step(56,'s')
        key('f')
        step()
    assert js("coins===610&&purchases.join()==='0,1,1'&&fruit===8")
    js('async()=>await progress.save()')
    page.wait_for_timeout(1200)
    show()
    page.reload()
    ready()
    step()
    show()
    assert js("stage===5&&coins===610&&fruit===8&&bestMs>0&&purchases[1]===1")
    print('Campaign, trial, shops and reload OK')
    browser.close()
