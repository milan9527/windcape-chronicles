"""Exercise cutscenes and replay without changing the campaign."""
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
        page = browser.new_page(viewport={"width": 1360, "height": 768})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        # Advance one frame at a time so delayed GPU readback cannot change a pose.
        page.add_init_script("window.requestAnimationFrame = () => 1")
        open_game(page, url, credentials)
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        levels=page.evaluate("""()=>{
            const house=townHouses[0],probe=new THREE.PerspectiveCamera();
            const indices=[10,31,29,65,57,50,15].map(distance=>{
                probe.position.copy(house.position);probe.position.z+=distance;
                probe.updateMatrixWorld();house.update(probe);
                return house.getCurrentLevel()
            });
            return [townHouses.length,house.levels.map(l=>l.object.geometry.index.count/3),indices]
        }""")
        print("Town LOD",levels)
        a,b,c=levels[1]
        assert levels[0]==4 and a>b>c>0 and levels[2]==[0,1,1,2,2,1,0]
        # Keep the periodic autosave valid while testing a completed campaign.
        page.evaluate("""()=>{
            teleport(-3,12);update(.016);
            window.originalHp=foes.map(f=>f.hp);
            stage=5;coins=910;foes.slice(0,3).forEach(f=>f.hp=0);menu('quest')
        }""")
        for size in [(1360,768),(812,375)]:
            page.set_viewport_size(dict(zip(['width','height'],size)))
            page.wait_for_function("camera.aspect===innerWidth/innerHeight",polling=100)
            for chapter, count in [(0,3),(2,2),(4,3)]:
                page.evaluate("""n=>{
                    menu('quest'); document.querySelector('[data-do=replay'+n+']').click()
                }""", chapter)
                for i in range(count):
                    state=page.evaluate("""()=>{
                        directStory(.52);
                        const gl=render.getContext(),panel=$('panel');
                        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
                        return [mode,stage,line,gl.getError(),panel.scrollHeight<=panel.clientHeight+1]
                    }""")
                    assert state==['story',5,i,0,True] and not errors,(state,errors)
                    page.screenshot(path=output / f'{size[0]}-{chapter}-{i}.jpg',quality=96)
                    page.evaluate("press('f')")
                assert page.evaluate("[stage,mode,shot,camera.fov,coins]")==[5,'',None,53,910]
        page.evaluate("""()=>{
            foes.forEach((f,i)=>f.hp=window.originalHp[i]);coins=0;
            stage=0;line=0;menu('story');directStory(.2);press('escape');update(.016);draw()
        }""")
        assert page.evaluate("[stage,mode,shot,camera.fov]")==[0,'',None,53] and not errors,errors
        page.set_viewport_size({"width":1360,"height":768})
        page.wait_for_function("camera.aspect===1360/768",polling=100)
        page.evaluate('teleport(0,-42);yaw=1.28;pitch=.03;zoom=3;dusk.value=1;refreshLight();update(.016);draw()')
        page.screenshot(path=output / 'evening.jpg',quality=96)
        assert not errors, errors
        print('Cutscenes, replay and cancellation passed')

if __name__=='__main__':
    check(sys.argv[1],Path(sys.argv[2]))
