"""Check trial timing, break damage, safe zones and return to the bell."""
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

        js("stage=5;teleport(0,-47.2);hp[0]-=75;window.entryPoint=P.clone();startTrial()")
        step(45)
        assert js("challenger.move===tideMoves.fall && dangerAt(challenger)")
        js("keys.d=true")
        step(30)
        js("keys.d=false")
        assert js("trial.hits===0 && trial.dodges===0 && !challenger.move")
        js("finishTrial(false);startTrial()")
        step(66)
        assert js("challenger.timer<.22 && dangerAt(challenger)")
        js("ecd[idx]=3;press('shift');keys.shift=false")
        step(10)
        assert js("trial.dodges===1 && !trial.hits && challenger.notes===1 && !ecd[idx]")
        js("cast('j')")
        step(16)
        js("select(1);cast('e')")
        step(16)
        js("select(2);cast('e')")
        assert js("trial.breaks===1 && challenger.stun===2.6 && !ecd[idx] && !challenger.move")
        step(16)
        assert js("()=>{const h=challenger.hp;cast('j');return h-challenger.hp}") == 219

        js("finishTrial(false);startTrial()")
        step(137)
        assert js("challenger.move===tideMoves.surge && trial.hits===1")
        capture("surge")
        js("challenger.hp=9900")
        step(98)
        assert js("challenger.move===tideMoves.ebb && trial.hits===2 && !dangerAt(challenger)")
        page.set_viewport_size({"width": 390, "height": 844})
        js("resize()")
        capture("inner")
        assert js("""()=>[3.49,3.51,10.49,10.51].map(r=>{
            P.z=challenger.p.z+r;return dangerAt(challenger)
        })""") == [False, True, True, False]
        js("P.z=challenger.p.z+3;challenger.timer=.01")
        step(1)
        assert js("trial.hits===2")
        js("P.z=challenger.p.z+6;challenger.beat=0;startTide(challenger,6);challenger.timer=.01")
        step(1)
        assert js("trial.hits===3")
        js("P.x=tideRadius+.1")
        step(1)
        assert js("!trial && !tideStage.visible && dist(window.entryPoint)<.01 && P.y<tideFloor && hp[0]===hpMax[0]-75")
        assert not errors, errors
        browser.close()
        print("Trial mechanics passed")


if __name__ == "__main__":
    check(sys.argv[1], Path(sys.argv[2]))
