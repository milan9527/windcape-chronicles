"""Run with PYTHONPATH=infra. Test APK assets under Chromium touch simulation."""
import mimetypes
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit
import zipfile
from playwright.sync_api import sync_playwright
from test_player import temporary_player

file = Path(sys.argv[1])
origin = 'https://d1wsmot709w26w.cloudfront.net'
with temporary_player() as credentials, sync_playwright() as pw, zipfile.ZipFile(file) as apk:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=[
        '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=user-gesture-required'])
    page = browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1.5,
                            has_touch=True,is_mobile=True,locale='zh-CN')
    errors = []
    page.on('pageerror', lambda e: (print(e), errors.append(str(e))))
    def serve(route):
        path = urlsplit(route.request.url).path.lstrip('/')
        if path.startswith('api/'):
            return route.continue_()
        mime = mimetypes.guess_type(path)[0]
        if path.endswith(('.js','.html','.css')):
            mime += '; charset=utf-8'
        route.fulfill(body=apk.read('assets/'+path),content_type=mime)
    page.route(origin+'/**',serve)
    page.add_init_script("""
        window.requestAnimationFrame=()=>0;
        window.AndroidPhoto={save:uri=>{window.captured=uri;return true}};
        const connect=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(target,...args){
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
        window.peak=()=>{
            if(!window.meter)return 0;
            const a=new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(a);
            return Math.max(...a.map(Math.abs));
        };
    """)
    def xy(selector):
        return page.eval_on_selector(selector, '(e)=>{let r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}')
    def ready():
        page.wait_for_function("!document.body.classList.contains('locked') && !document.body.inert && typeof progress==='object'",polling=150,timeout=90000)
    cdp = page.context.new_cdp_session(page)
    def send(event,*points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=[
            dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
    page.goto(origin+'/index.html', timeout=90000)
    page.wait_for_function("!document.getElementById('loginForm').hidden",polling=150)
    assert not page.evaluate('fengBack()')
    page.locator('#playerName').fill(credentials['player'],force=True)
    page.locator('#playerPass').fill(credentials['password'],force=True)
    page.touchscreen.tap(*xy('#enter'))
    print('submitted')
    ready()
    print('ready')
    page.wait_for_timeout(1000)
    page.screenshot(path=str(file.with_name('Fengjia-Android.jpg')), quality=90)
    for w,h in [(640,360),(568,320),(720,320),(800,350),(960,432),(390,844),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        issues = page.evaluate("""()=>{
          const rects=Array.from(document.querySelectorAll('#q,#e,#jump,#attack,#run,#party button,nav button,#vitals,#objective,#stick,#radar'))
            .map(e=>[e.id||e.dataset.key,e.getBoundingClientRect()]).filter(([,r])=>r.width);
          return rects.flatMap(([name,a],i)=>[
            ...(a.x<0||a.y<0||a.right>innerWidth||a.bottom>innerHeight?[name+' out']:[]),
            ...rects.slice(i+1).filter(([,b])=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top).map(([n])=>name+' overlaps '+n)]);
        }""")
        print(w,issues)
        assert not issues
    x,y=xy('#stick')
    send('Start',(x,y))
    send('Move',(x,y-34))
    page.evaluate('()=>{for(let i=0;i<25;i++)update(.025)}')
    send('End')
    moved = page.evaluate('P.z')
    assert moved < 21 and page.evaluate('joyY === 0')
    page.touchscreen.tap(*xy('#attack'))
    page.wait_for_timeout(120)
    assert page.evaluate('hit > 0 && peak() > .001')
    send('Start',(400,190))
    send('Move',(455,190))
    send('End')
    assert page.evaluate('yaw < 0')
    send('Start',(300,200),(500,200))
    send('Move',(250,200),(560,200))
    send('End')
    assert page.evaluate('zoom < 4')
    assert page.evaluate('fengBack() && mode==="help"')
    def tap_menu(selector):
        page.eval_on_selector(selector, 'e=>e.scrollIntoView({block:"center"})')
        page.touchscreen.tap(*xy(selector))
    tap_menu('[data-do=sound]')
    assert page.evaluate("gameAudio.label==='关'")
    # The master gain fades exponentially and the analyser retains previous samples.
    page.wait_for_function('peak() < 1e-6', polling=100,timeout=5000)
    tap_menu('[data-do=sound]')
    assert page.evaluate("gameAudio.label==='开'")
    page.evaluate('fengBack()')
    assert page.evaluate('fengBack() && mode==="help"')
    tap_menu('[data-do=portrait]')
    assert page.evaluate('!!storedCamera')
    page.touchscreen.tap(*xy('[data-portrait=next]'))
    page.touchscreen.tap(*xy('[data-portrait=g]'))
    assert page.evaluate('idx===1 && poseIndex!==0')
    page.evaluate('()=>{update(.025);draw()}')
    page.touchscreen.tap(*xy('[data-portrait=o]'))
    assert page.evaluate('mode==="photo"')
    assert page.evaluate("""[...document.querySelectorAll('[data-photo]')].every(b=>{
      const r=b.getBoundingClientRect();
      return r.width>0 && r.height>=44 && r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
    })""")
    page.touchscreen.tap(*xy('[data-photo=save]'))
    page.wait_for_function("window.captured?.startsWith('data:image/png;base64,iVBORw0KGgo')", polling=200,timeout=60000)
    assert page.evaluate('fengBack() && !mode && !!storedCamera && fengBack() && !storedCamera')
    print('portrait, photo export and back passed')
    page.evaluate('fengPause()')
    page.wait_for_function("mode==='help' && progress.status.includes('进度已保存')",polling=200)
    print('controls, audio and pause passed')
    page.reload()
    ready()
    assert abs(page.evaluate('P.z') - moved)<.02
    print('cloud save restored')
    assert not errors,errors
    browser.close()
