"""Check exploration tracking, lighting and adaptive resolution on the local game."""
import os
from test_player import open_game

from playwright.sync_api import sync_playwright


def check():
    with sync_playwright() as driver:
        browser = driver.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or None,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        page = browser.new_page(viewport={"width": 1120, "height": 625})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        # Advance one frame at a time so delayed GPU readback cannot change a pose.
        page.add_init_script("window.requestAnimationFrame = () => 1")
        open_game(page, "local", None)
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        page.evaluate("menu('map')")
        assert not page.locator('[data-do^="pin-"]').count()
        page.evaluate("closeMenu(); stage=5; menu('map')")
        atlas = page.locator('#atlas').bounding_box()
        page.mouse.click(atlas['x'] + atlas['width'] * .74, atlas['y'] + atlas['height'] * .455)
        assert page.evaluate("mapPin?.id==='c7' && goal()===chests[7].mesh.position")

        def select(option):
            page.locator(f'[data-do="{option}"]').evaluate('button => button.click()')

        page.evaluate("menu('map')")
        select('auto')
        assert page.evaluate('!mapPin')
        page.evaluate("menu('map')")
        select('pin-w1')
        assert page.evaluate("mapPin?.id==='w1'")
        page.evaluate("teleport(0,0); updateJourney()")
        assert page.evaluate('!mapPin')

        page.evaluate("menu('help')")
        select('sky')
        page.evaluate("update(.016); draw()")
        assert page.evaluate("dusk.value===1 && localStorage['fj-sky']==='dusk'")

        page.evaluate("menu('help')")
        select('quality')
        select('quality')
        page.evaluate("closeMenu(); for(let i=0;i<40;i++) sampleFrame(50)")
        assert page.evaluate("detail==='auto' && scaleIndex===1 && recentFps===20")
        page.evaluate("draw(); for(let i=0;i<500;i++) sampleFrame(16)")
        assert page.evaluate("scaleIndex===0")

        page.evaluate("menu('map')")
        select('pin-c0')
        page.evaluate("teleport(-8.6,19.5); update(.016); draw(); interact()")
        assert page.evaluate("!mapPin && chests[0].taken")
        assert not errors, errors
        print('Exploration, lighting and adaptive resolution passed')
        browser.close()


if __name__ == "__main__":
    check()
