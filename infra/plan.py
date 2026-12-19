"""Draw a zoning and clearance study from infra/spatial.py output."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,sys
data=json.loads(Path(sys.argv[1]).read_text())
ink='#102936'
paper='#fff6df'
muted='#9cc7cd'
gold='#ffc760'
sea,block,land,walk='#285474','#162f43','#b8b9a0','#73c2ad'
im=Image.new('RGB',(1552,1304),ink)
d=ImageDraw.Draw(im)
def text(x,y,s,size=24,c=paper,b=False,anchor='lm'):
    f=ImageFont.truetype('/usr/share/fonts/google-noto-cjk/NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc',size,index=2)
    d.text((x,y),s,font=f,fill=c,anchor=anchor)
text(48,63,'风岬纪行    /    潮音群岛',43,paper,True)
text(1504,66,'01     空间规划    ·    实机通行采样     /     0.25 m',24,muted,False,'rm')
a=Image.new('RGB',(data['w'],data['h']))
a.putdata([tuple(bytes.fromhex([sea,block,land,walk][int(k)][1:])) for k in data['state']])
def tile(l,t,r,b,x,y,scale):
    crop=a.crop((4*(47+l),4*(76+t),4*(47+r),4*(76+b)))
    im.paste(crop.resize(((r-l)*scale,(b-t)*scale),Image.Resampling.NEAREST),(x,y))
    pt=lambda u,v:(x+round((u-l+.125)*scale),y+round((v-t+.125)*scale))
    pts=[pt(u,v) for u,v in data['route']+[[0,22]] if l<=u<r and t<=v<b]
    for color,w in ((ink,9),(gold,5)):d.line(pts,color,w)
    for u,v in data['targets'][3:]:
        if l<=u<r and t<=v<b:
            i,j=pt(u,v)
            d.polygon([(i-9,j),(i,j-9),(i+9,j),(i,j+9)],'#e27851',paper,2)
    return pt
def label(pt,u,v,x,y,s):
    i,j=pt(u,v)
    w=len(s)*22+24
    d.line((i,j,x,y),paper,2)
    d.ellipse((i-6,j-6,i+6,j+6),gold,ink,2)
    x-=w if i>x else 0
    d.rounded_rectangle((x,y-19,x+w,y+19),6,ink)
    text(x+12,y-1,s,22,paper,True)
p=tile(-47,-76,47,44,48,124,9)
text(75,169,'↑  北',22)
d.line((74,1168,164,1168),paper,4)
text(74,1145,'10 m',19)
for args in [(0,-46,581,354,'潮音城'),(1,-64,350,213,'北庭院'),(0,-33,360,488,'城门'),(13,-22,692,575,'码头'),(32,-20,719,672,'东岛'),(0,-16,367,667,'白石桥'),(-27.5,-9.5,172,633,'鸣风崖'),(1,1.3,566,792,'引潮铃'),(24,10.5,708,974,'晴川台'),(-4.4,11,325,905,'守钟人'),(0,22,533,1049,'落花坡')]:label(p,*args)
text(946,150,'城内放大图',30,paper,True)
text(1505,151,'市集与庭院',21,muted,False,'rm')
q=tile(-10,-68,10,-33,946,195,28)
for args in [(1,-64,1326,271,'庭院宝箱'),(-2.2,-58,1092,444,'西侧通路'),(0,-49,1110,658,'潮音钟'),(0,-36,1100,1054,'城门拱廊')]: label(q,*args)
for (name,x,z),(i,j) in zip(data['stops'][5:],[(1100,822),(1355,935),(1355,733)]):label(q,x,z,i,j,name)
for i,(color,s) in enumerate([(walk,'陆路连通'),(land,'其他陆地'),(block,'受阻'),(sea,'水域'),(gold,'起点至市集'),('#e27851','宝箱')]):
    x=[48,320,584,777,968,1320][i]
    d.rectangle((x,1227,x+25,1252),color,muted)
    text(x+40,1239,s,24)
im.save(sys.argv[2])
