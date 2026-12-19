"""Run from the repository root with Pillow, Playwright and Chromium.
CHROMIUM_PATH optionally selects a system Chromium binary.
"""
import io,os,base64,math
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as s:
 b=s.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page()
 p.on('pageerror',lambda e:print(e.message[:140]))
 p.on('console',lambda e:print(e.text[:300]) if e.type=='error' else None)
 p.set_content('<canvas id="view"></canvas>')
 for name in 'lib/three.min sky engine art models loader actors wardrobe'.split():
  path=Path('frontend/'+name+'.js')
  p.add_script_tag(path=path)
 marks=p.evaluate("""()=>{
 const gold=0xffc764;
 window.gold=gold;window.decorate=f=>f();
 const space=new T.Scene(),cam=new T.OrthographicCamera(-.69,.69,2.29,-.07,.05,12),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 r.setSize(690,1180);light.set(-.5,.81,-.69).normalize();
 const chars=team.map((a,i)=>actor(i));
 window.shot=(i,yaw)=>{
  const m=chars[i];space.clear();space.add(m.root);
  m.root.rotation.y=yaw;time.value=.43;pose(m,.43,0,false,false,0,false);
  cam.position.set(0,1.12,-5);cam.lookAt(0,1.12,0);cam.top=1.17;cam.bottom=-1.19;cam.updateProjectionMatrix();
  r.render(space,cam);return r.domElement.toDataURL()
 };
 return team.map(m=>m.mark)
}""")
 for i,mark in enumerate(marks):
  for j in range(4):
   uri=p.evaluate("args=>shot(...args)",[i,.16+j*math.pi/2])
   frame=Image.open(io.BytesIO(base64.b64decode(uri.split(",")[1])))
   if j==0:
    face=frame.crop((178,150,542,514)).resize((200,200),Image.Resampling.LANCZOS)
    face.save(f"frontend/{mark}-face.webp",quality=95)
   frame.resize((483,826),Image.Resampling.LANCZOS).save(f"frontend/{mark}-{j}.webp",quality=92)
