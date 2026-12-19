"""Measure actual Web Audio output under Chromium's user gesture policy."""
import os
import sys
from contextlib import nullcontext
from playwright.sync_api import sync_playwright
from test_player import open_game, temporary_player

url = sys.argv[1]
with (temporary_player() if url.startswith('https://') else nullcontext()) as credentials, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=[
        '--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=user-gesture-required'])
    page = browser.new_page(viewport={'width':800,'height':450})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""
        window.requestAnimationFrame=()=>0;
        window.streams=[];
        const connect=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(target,...args){
            // Tap the rain bed after its volume control, before the master mix.
            if(this instanceof BiquadFilterNode && this.frequency.value===3750)
                window.rainEnvelope=target;
            if(this===window.rainEnvelope){
                window.rainMeter=this.context.createAnalyser();
                rainMeter.fftSize=8192;
                connect.call(target,rainMeter);
            }
            if(target instanceof StereoPannerNode){
                const meter=this.context.createAnalyser();
                meter.fftSize=8192;
                connect.call(this,meter);
                window.streams.push({meter,pan:target.pan});
            }
            if(target instanceof DelayNode){
                window.scoreMeter=this.context.createAnalyser();
                scoreMeter.fftSize=8192;
                connect.call(this,scoreMeter);
            }
            if(target===this.context.destination){
                if(!window.meter){
                    window.meter=this.context.createAnalyser();
                    meter.fftSize=8192;
                    connect.call(meter,target);
                }
                return connect.call(this,meter,...args);
            }
            return connect.call(this,target,...args);
        };
        window.peak=(meter=window.meter)=>{
            if(!meter)return 0;
            const a=new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(a);
            return Math.max(...a.map(Math.abs));
        };
    """)
    def ready():
        page.wait_for_function("!document.body.inert && typeof progress==='object'",polling=150,timeout=90000)
    def measure(name, delay=110):
        page.wait_for_timeout(delay)
        value=page.evaluate('peak()')
        print(name,round(value,5))
        return value
    if credentials:
        page.goto(url, timeout=90000)
        page.wait_for_function("!document.getElementById('loginForm').hidden",polling=150)
        page.locator('#playerName').fill(credentials['player'],force=True)
        page.locator('#playerPass').fill(credentials['password'],force=True)
        page.locator('#enter').click(force=True)
    else:
        open_game(page,url,None)
    ready()
    if credentials:
        assert measure('login') > .001
    else:
        page.keyboard.press('ArrowLeft')
    ambience = measure('ambience', 2200)
    assert .0001 < ambience < .1
    page.keyboard.down('w')
    page.evaluate('()=>{for(let i=0;i<25;i++)update(.025)}')
    page.keyboard.up('w')
    assert measure('walk') > ambience + .02
    page.wait_for_timeout(300)
    page.keyboard.press('Space')
    assert measure('jump') > .05
    def toggle():
        page.evaluate("document.querySelector('[data-do=sound]').click()")
    page.keyboard.press('Escape')
    toggle()
    assert measure('mute',400) < .00001
    page.reload(timeout=90000)
    ready()
    page.keyboard.press('Escape')
    assert measure('remember mute') == 0
    toggle()
    assert measure('unmute') > .001
    page.reload(timeout=90000)
    ready()
    page.keyboard.press('w')
    assert measure('returning player') > .001
    def score_peak(label):
        page.wait_for_timeout(950)
        value=page.evaluate('peak(window.scoreMeter)')
        print(label,round(value,6))
        return value
    page.evaluate("night.value=1")
    assert score_peak('night') > .001
    page.evaluate("mode='melody'")
    assert score_peak('during puzzle') < .00001
    page.evaluate("menu('help');document.querySelector('[data-do=score]').click()")
    assert score_peak('score off') < .00001
    assert measure('sound still on') > .001
    page.evaluate("document.querySelector('[data-do=score]').click()")
    assert score_peak('resume') > .001
    page.evaluate("night.value=0")
    assert score_peak('day') < .00001
    def water(label, yaw, distance):
        page.evaluate("""([angle,d])=>{
            const [x,y,z]=cascades[0];
            gameAudio.move(false,'air',{x:x+d,y,z},false,false,angle,cascades);
        }""",[yaw,distance])
        page.wait_for_timeout(1600)
        levels=page.evaluate("window.streams.map(s=>[peak(s.meter),s.pan.value])")
        print(label,levels)
        assert len(levels)==2
        return levels[0]
    level,left=water('west fall on left',0,3)
    assert level>.005 and left<-.95
    level,right=water('west fall on right',3.14159,3)
    assert level>.005 and right>.95
    assert water('out of range',0,-35)[0]<.001
    def rain_peak(label):
        page.evaluate("weather.update()")
        page.wait_for_timeout(2200)
        value=page.evaluate("peak(rainMeter)")
        print(label,round(value,6))
        return value
    page.evaluate("weather.cycle()")
    assert rain_peak('outdoor rain') > .01
    page.evaluate("enterShop(boutiques[0])")
    assert .0005 < rain_peak('indoor rain') < .025
    page.evaluate("leaveShop();weather.cycle()")
    assert rain_peak('after rain') < .001
    assert not errors, errors
    browser.close()
