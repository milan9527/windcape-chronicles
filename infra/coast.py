"""Check the optional coastal encounter, retries and glider course."""
import os
from contextlib import nullcontext
from test_player import temporary_player, open_game
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

def check(url, output):
    output.mkdir(exist_ok=True, parents=True)
    with (temporary_player() if url.startswith('https://') else nullcontext()) as credentials, sync_playwright() as driver:
        browser = driver.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or None,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        page = browser.new_page(has_touch=True, viewport={"width": 1040, "height": 590})
        page.set_default_timeout(120000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.add_init_script("window.requestAnimationFrame = () => 1")
        open_game(page, url, credentials)
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        js = page.evaluate

        def step(n):
            js("n=>{for(let i=0;i<n;i++)update(.025)}", n)

        def capture(name):
            js("draw()")
            page.screenshot(path=output / (name + ".jpg"), quality=95)

        js("stage=5;teleport(10,11);track(coast.destination())")
        balance = js("coins")
        step(5)
        capture('crystal')
        assert js("action==='唤醒东坡风晶' && !alive(foes.at(-1))")
        js("interact();teleport(21,12)")
        step(61)
        capture('ray')
        assert js("alive(foes.at(-1)) && dangerAt(foes.at(-1))")
        step(21)
        assert js("hp[0]===hpMax[0]-280")
        js("teleport(11,11)")
        step(1)
        js("teleport(21,12)")
        step(61)
        assert js("dangerAt(foes.at(-1))")
        js("teleport(25,12)")
        step(21)
        assert js("hp[0]===hpMax[0]-280")
        js("teleport(21,12)")
        for i in range(3):
            js("i=>{select(i);cast('q')}", i)
            step(20)
        capture('lift')
        assert js("action==='乘风飞向东岸' && !alive(foes.at(-1))")
        js("interact()")
        step(51)
        assert js("fly")
        js("P.x+=4")
        step(40)
        assert js("coast.guide().includes('0 / 3')")
        js("teleport(21,12)")
        step(5)
        js("draw()")
        assert js("action==='乘风飞向东岸'")
        js("interact()")
        step(46)
        assert js("fly && models[idx].wings.travel>0 && models[idx].wings.travel<1")
        assert js("Math.abs(models[idx].wings.sides.reduce((sum,s)=>sum+s.shoulder.rotation.y,0))<1e-5")
        step(7)
        capture('flight')
        assert js("fly && goal().z<P.z && models[idx].wings.travel===1")
        step(55)
        capture('crossing')
        step(101)
        capture('arrival')
        assert js("!fly && !models[idx].wings.visible && dist(at(32,-20))<3 && !mapPin && stamina===100")
        assert js("hp.every((h,i)=>h===hpMax[i]) && coins===%d" % balance)
        assert not errors, errors
        browser.close()
        print("Coastal encounter, missed gate, retry and landing passed")


if __name__ == "__main__":
    check(sys.argv[1], Path(sys.argv[2]))
