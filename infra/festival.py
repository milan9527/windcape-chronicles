"""Play the web night quest and verify persistence."""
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
        page = browser.new_page(viewport={"width": 1040, "height": 590})
        page.set_default_timeout(120000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        # Advance one frame at a time so delayed GPU readback cannot change a pose.
        page.add_init_script("window.requestAnimationFrame = () => 1")
        page.on("console",lambda m: print(m.text[:1400],flush=True) if m.type=="error" else None)
        open_game(page, url, credentials)
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        js=page.evaluate
        def shot(name):
            page.screenshot(path=output/(name+'.jpg'),quality=95)
        js("""()=>{teleport(0,-46);stage=5;coins=910;foes.slice(0,3).forEach(f=>f.hp=0);
            update(.016);draw();menu('quest');document.querySelector('[data-do=festival]').click()}""")
        js("teleport(0,-16);pitch=-.08; yaw=.05;update(.016);draw()")
        shot('night')
        js('teleport(0,-46)')
        for i in range(1,4):
            print('station',i)
            assert js('festival')==i
            js("""()=>{
                const dest=station().point;
                yaw=Math.atan2(P.x-dest.x,P.z-dest.z);
                keys.w=true;
                for(let i=0;i<350&&dist(dest)>1.55;i++) update(.02);
                keys.w=false;
                draw();press('f')
            }""")
            assert js('mode')=='melody',js('[mode,action,P,station().point]')
            page.wait_for_function("!demonstrating",polling=150)
            if i==1:
                js("press('3')")
                assert js("played===0")
                js("document.querySelector('[data-do=reveal]').click()")
                shot('notes')
            js("station().notes.slice().forEach(note=>press(String(note+1)))")
        assert js('festival===4')
        js("for(let j=0;j<120;j++)update(.02);draw()")
        with page.expect_download() as saved:
            js("press('o');press('enter')")
        saved.value.save_as(output/'photo.png')
        js("document.querySelector('[data-photo=sky]').click()")
        assert js('night.value===0 && localStorage.getItem("fj-sky")==="night"')
        js("press('escape')")
        assert js("!mode && night.value===1")
        shot('finale')
        page.wait_for_timeout(1800)
        print(js("progress.status"))
        page.reload()
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        assert js('festival===4&&stage===5&&night.value===1'),js('[festival,stage,night.value]')
        js("update(.016);draw();menu('quest');document.querySelector('[data-do=festival]').click()")
        assert js('festival===4&&encore===1')
        assert not errors,errors
        print('Voyage, reward, reload and replay OK')
        browser.close()

if __name__=='__main__': check(sys.argv[1],Path(sys.argv[2]))
