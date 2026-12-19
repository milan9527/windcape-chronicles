"""Exercise the weather cycle, photo previews, shops and low quality renderer."""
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
        # Advance one frame at a time for identical camera and weather samples.
        page.add_init_script("window.requestAnimationFrame = () => 1")
        page.on("console",lambda m: print(m.text[:1400],flush=True) if m.type=="error" else None)
        open_game(page, url, credentials)
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        js=page.evaluate
        def shot(name):
            page.screenshot(path=output/(name+'.jpg'),quality=95)
        js("""()=>{teleport(0,22);for(let n=0;n<40;n++)update(.033);draw()}""")
        def state():
            return js('[weather.name,rain.value,wet.value,clearing.value]')
        print('Clear',state(),js('[render.info.render.calls,render.info.render.triangles]'))
        assert state()==['自动',0,0,0]
        shot('clear')
        # Probe the same height lookup the drops use, at the gateway and open bridge.
        heights=js("""()=>{
            const target=new T.WebGLRenderTarget(2,1),pixels=new Uint8Array(8);
            const probe=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
                uniforms:{roof:uniforms.roof},
                vertexShader:'void main(){gl_Position=vec4(position,1.);}',
                fragmentShader:roofShader+`void main(){
                    float z=gl_FragCoord.x<1.?-36.:-18.;
                    gl_FragColor=vec4(shelter(vec2(0.,z))/30.,0.,0.,1.);
                }`
            }));
            probe.frustumCulled=false;
            render.setRenderTarget(target);render.render(probe,camera);
            render.readRenderTargetPixels(target,0,0,2,1,pixels);render.setRenderTarget(null);
            probe.material.dispose();probe.geometry.dispose();target.dispose();
            return [pixels[0],pixels[4]].map(v=>v*30/255)
        }""")
        print('Gateway and open bridge heights',heights)
        assert 9<heights[0]<16 and 2.5<heights[1]<3.5,heights
        page.keyboard.press('Escape')
        js("document.querySelector('[data-do=weather]').click()")
        print('Rain',state(),js('[render.info.render.calls,render.info.render.triangles]'))
        assert state()==['海雨',1,1,0]
        shot('rain')
        page.keyboard.press('o')
        assert js("mode==='photo'")
        js("photoBar.querySelector('[data-photo=weather]').click()")
        assert state()==['雨霁',0,1,1]
        assert js("localStorage.getItem('fj-weather')==='rain'")
        shot('after')
        page.set_viewport_size({"width":390,"height":844})
        assert js("""[...photoBar.children].every(button=>{
            const r=button.getBoundingClientRect();
            return r.left>=0&&r.right<=innerWidth&&r.height>=39&&r.bottom<=innerHeight
        })""")
        page.set_viewport_size({"width":1040,"height":590})
        page.keyboard.press('Escape')
        assert state()==['海雨',1,1,0]
        js("portrait();draw()")
        shot('portrait')
        js("portrait();teleport(0,-18);arm=Infinity;update(.033);draw()")
        shot('bridge')
        js("changeSky('night',false);draw()")
        shot('night')
        js("enterShop(boutiques[0]);update(.03);draw()")
        assert state()==['海雨',0,0,0]
        shot('indoors')
        js("leaveShop();update(.03);draw()")
        assert state()==['海雨',1,1,0]
        js("highQuality=false;resize();changeSky('day',false);weather.cycle();weather.cycle();draw()")
        assert state()==['晴朗',0,0,0]
        js("weather.cycle()")
        for clock,expected in [(90,(0,0,0)),(150,(1,1,0)),(210,(0,1,1)),(280,(0,0,0))]:
            js("clock=>{time.value=t=clock;draw()}",clock)
            assert state()==['自动',*expected],state()
            if clock==150: shot('low')
        print('Photo, weather, interiors and low quality OK')
        assert not errors,errors
        browser.close()
if __name__=='__main__': check(sys.argv[1],Path(sys.argv[2]))
