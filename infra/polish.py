"""Check the portraits, combo queue, pedestrian greeting and music boxes."""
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
        js("""()=>{teleport(0,22);for(let n=0;n<40;n++) update(.033);portrait();draw()}""")
        shot('portrait')
        for i, name in enumerate(['smile', 'surprise', 'wink'], 1):
            page.keyboard.press('g')
            assert js('poseIndex') == i
            js('draw()')
            shot(name)
        page.keyboard.press('g')
        assert js("!poseIndex && models.every(m=>m.mood.value.lengthSq()===0)")
        print('Portrait expressions OK')
        for i in [1,2]:
            js("i=>{select(i);update(.033);draw()}",i)
            shot('hero'+str(i))
        js("portrait();select(0);yaw=2.6;pitch=.08;zoom=3.5;arm=Infinity;cast('j')")
        for step in range(1,4):
            js("for(let n=0;n<4;n++)update(.033);draw()")
            assert js("comboStep") == step
            shot('combo'+str(step))
            js("update(.05);update(.05);cast('j')")
            assert js("buffered.type") == 'j'
            if step==3:
                js("cast('e');cast('j')")
                assert js("buffered.type")=='e'
            js("for(let n=0;n<4;n++)update(.033)")
        assert js('ecd[0]>0&&comboStep===0')
        print('Combat chain, skill priority OK')
        js("""()=>{teleport(0,-46);for(let n=0;n<45;n++)update(.033);
            const p=residents[0].model.root.position;P.copy(p);P.x-=1.28;
            for(let n=0;n<16;n++)update(.033);draw()}""")
        assert js("residents[0].watching")
        print('Street',js('[render.info.render.calls,render.info.render.triangles]'))
        print('Resident detail',js('outdoorActors.map(r=>[r.near.index.count/3,r.far.index.count/3,r.model.skin.geometry===r.far])'))
        assert js('outdoorActors.every(r=>r.far.index.count<r.near.index.count)')
        assert js("""()=>{
            const r=outdoorActors[0],at=d=>{const p=r.model.root.position.clone();p.x+=d;
              updateResidentsDetail({position:p});return r.model.skin.geometry};
            const ok=at(10)===r.far&&at(8.5)===r.far&&at(7)===r.near&&at(8.5)===r.near;
            updateResidentsDetail(camera);return ok
        }""")
        shot('street')
        before=js("[stage,festival,coins,encore]")
        for i in range(3):
            js("""i=>{enterShop(boutiques[i]);P.x=roomX+1.47;P.z=1.5;yaw=-Math.PI/2;
              pitch=.19;zoom=2.24;arm=Infinity;update(.02);draw()}""",i)
            print('Shop',i,js('[action,render.info.render.calls,render.info.render.triangles]'))
            shot('music'+str(i))
            js("press('f')")
            assert js("mode==='melody'&&demonstrating")
            js("stopDemo();revealNotes();playNote((currentSong().notes[0]+1)%3)")
            assert js("played===0")
            if i==0: shot('song')
            js("for(let i of currentSong().notes)playNote(i)")
            assert js("!mode&&inside.played")
            js("update(.03);draw()")
            assert js("inside.room.box.stars.visible")
            if i==1: shot('lit')
            assert js("[stage,festival,coins,encore]")==before
            js("yaw=0;keys.d=true;for(let n=0;n<28;n++)update(.04);keys.d=false")
            assert js('P.x<roomX+boxX-.65')
            js("leaveShop()")
        assert js("boutiques.every(s=>s.played)")
        print('Shop melodies and collision OK')
        assert not errors,errors
        browser.close()
if __name__=='__main__': check(sys.argv[1],Path(sys.argv[2]))
