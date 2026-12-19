"""Create the seamless surface maps and enamel shop lettering before running market.py."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import sys
root = Path(__file__).resolve().parent
rng = np.random.default_rng(142)
N = 512
y,x = np.mgrid[:N,:N]/N
def noise(u,v):
    src = rng.normal(size=(v,u)).astype('f')
    return np.array(Image.fromarray(np.tile(src,(3,3))).resize((3*N,3*N),Image.Resampling.BICUBIC))[N:2*N,N:2*N]
def surface(name,h,tint,strength):
    dx,dy = [(np.roll(h,1,k)-np.roll(h,-1,k))*strength for k in (1,0)]
    length = (dx**2+dy**2+1)**.5
    a = np.stack([.5+.5*dx/length,.5+.5*dy/length,tint],axis=-1)
    Image.fromarray(np.clip(a*255,0,255).astype('uint8')).save(root/(name+'.jpg'),quality=91,subsampling=0)
# Curved growth rings with knots and broken, hairline pores
u = x + .022*noise(4,3)+.004*noise(16,5)
for cx,cy in [(.26,.36),(.76,.82)]:
    r = ((x-cx)**2+((y-cy)*.47)**2)**.5
    u += .085*np.exp(-180*r*r)*np.tanh((x-cx)*55)
g = np.sin(2*np.pi*(u*39+.26*noise(25,7)))
grain = .09*noise(21,3)+.059*noise(113,7)+.058*g-.12*np.maximum(0,-g)**5+.036*noise(220,19)
surface('oak',grain,.54+grain+.02*noise(500,300),.83)
loom = np.sin(2*np.pi*119*x)*np.cos(2*np.pi*123*y)
fabric = .053*loom+.035*noise(210,190)+.025*noise(31,32)
surface('linen',fabric,.5+fabric,.88)
stone = .05*noise(7,7)+.035*noise(17,17)+.027*noise(72,72)+.014*noise(230,230)
surface('limestone',stone,.5+stone-.17*np.maximum(0,noise(55,59)-1.5),2)
fontpath = sys.argv[1] if len(sys.argv)>1 else '/usr/share/fonts/google-noto-cjk/NotoSansCJK-Bold.ttc'
font = ImageFont.truetype(fontpath,155,index=2)
for i,(name,base) in enumerate(zip(('星露药坊','蔷薇花舍','金穗面包'),('#113857','#7a2244','#833122'))):
    im = Image.new('RGB',(1024,320),base)
    d = ImageDraw.Draw(im)
    for margin,width in [(12,8),(30,3)]:
        d.rounded_rectangle((margin,margin,1023-margin,319-margin),64,outline='#ffcd71',width=width)
    for j,c in enumerate(name):
        for k,col in [(7,'#291729'),(0,'#ffe8a0')]:
            d.text((242+180*j,147+k),c,font=font,anchor='mm',fill=col)
    for cx in [92,932]:
        for cy,w,h in [(160,39,68),(65,13,17),(255,13,17)]:
            d.polygon([(cx+np.cos(a*np.pi/4)*w*(.36 if a%2 else 1),cy+np.sin(a*np.pi/4)*h*(.36 if a%2 else 1)) for a in range(8)],fill='#ffd178')
        d.ellipse((cx-9,151,cx+9,169),fill='white')
    im.resize((640,200),Image.Resampling.LANCZOS).save(root/f'plaque{i}.png')
