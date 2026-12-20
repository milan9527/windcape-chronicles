"""Exercise the live party view and its static fallback in the shipped game."""
import os
from playwright.sync_api import sync_playwright
from test_player import open_game

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    open_game(page, 'local', None)
    page.wait_for_function('!document.body.inert && typeof progress==="object"', polling=150)
    world = '[idx, scene.children.length, time.value, models.map(m=>m.head.rotation.toArray())]'
    before = page.evaluate(world)
    page.evaluate("""()=>{
        const make=actor;
        window.previews=[];
        actor=id=>previews[id]=make(id);
        window.tickPreview=()=>{for(let n=0;n<10;n++)showcase.frame(.125)};
        menu('gallery',0)
    }""")
    poses = []
    for hero in range(3):
        page.evaluate(f'document.querySelector("[data-do=hero-{hero}]").click();tickPreview()')
        assert page.locator('.heroArt.live canvas').count() == 1
        assert page.evaluate(f'previews[{hero}].gesture') > .4
        poses.append(page.evaluate(f'previews[{hero}].head.rotation.x'))
        assert page.evaluate(world) == before
    assert len(set(poses)) == 3, poses
    page.evaluate('document.querySelector(".heroZoom").click();tickPreview()')
    assert page.locator('.heroZoom').get_attribute('aria-pressed') == 'true'
    box = page.locator('.heroArt').bounding_box()
    x, y = box['x']+box['width']/2, box['y']+box['height']/2
    yaw = 'previews[2].root.rotation.y'
    page.touchscreen.tap(x, y)
    page.evaluate('tickPreview()')
    assert 1.56 < page.evaluate(yaw) < 1.58
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x-box['width']/4,y,steps=3)
    page.mouse.up()
    page.evaluate('tickPreview()')
    assert .33 < page.evaluate(yaw) < .38
    page.evaluate('document.querySelector(".heroArt").focus()')
    page.keyboard.press('ArrowLeft')
    page.evaluate('tickPreview()')
    assert -.06 < page.evaluate(yaw) < 0
    page.emulate_media(reduced_motion='reduce')
    page.evaluate("menu('gallery',0);tickPreview()")
    assert page.evaluate('previews[0].gesture') == 0
    page.evaluate("""document.querySelector('.heroArt canvas').dispatchEvent(
        new Event('webglcontextlost',{cancelable:true}));document.querySelector('.heroArt').click()""")
    assert page.locator('#turntable').get_attribute('data-view') == '1'
    assert not page.locator('.heroZoom').is_visible()
    page.evaluate('closeMenu()')
    assert page.evaluate(world) == before
    assert not errors, errors
    print('Party preview, gestures, isolation, controls, reduced motion and fallback passed')
    browser.close()
