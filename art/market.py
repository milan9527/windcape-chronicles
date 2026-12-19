"""Blender 4.3: wind cape street kit. Mesh coordinates use Y-up, +Z faces the street."""
import bpy, math, struct, base64, json, random
from math import sin, cos, pi, sqrt, tau
from pathlib import Path
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
wood=0x6e3830
oak=0xb86b43
dark=0x412136
ink=0x1a3054
gold=0xffc15b
cream=0xffecbe
gem=0x38f8ed
def xyz(p):return p[0],-p[2],p[1]
def face(pts,c,k=0,uv=None,smooth=False):
    pts=[V(p) for p in pts]
    n=(pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized()
    if not n.length:return
    if uv is None:
        ax=sorted(range(3),key=lambda j:abs(n[j]))[:2]
        a,b=sorted(ax,key=lambda j:max(p[j] for p in pts)-min(p[j] for p in pts))
        uv=[(p[a]*1.6,p[b]*.9) for p in pts]
    ids=[]
    for p in pts:
        key=tuple(p)
        if key not in table:table[key]=len(verts);verts.append(p)
        ids.append(table[key])
    if len(set(ids))==len(ids):
        faces.append(ids);info.append((c,k,uv,smooth))
def bridge(a,b,c,k,smooth=False):
    for i in range(len(a)):face([a[i-1],a[i],b[i],b[i-1]],c,k,smooth=smooth)
def box(x,y,z,w,h,d,c=wood,k=1,r=0):
    a,b=w/2,d/2
    r=min(a*.6,b*.6,h*.28,r)
    def ring(y,t):
        u,v=a-t,b-t
        q=r*.58
        pts=[(-u+q,v),(u-q,v),(u,v-q),(u,-v+q),(u-q,-v),(-u+q,-v),(-u,-v+q),(-u,v-q)] if r else [(-u,v),(u,v),(u,-v),(-u,-v)]
        return [(x+i,y,z+j) for i,j in pts]
    lo,hi=y-h/2,y+h/2
    rows=[ring(lo,r),ring(lo+r,0),ring(hi-r,0),ring(hi,r)] if r else [ring(lo,0),ring(hi,0)]
    face(rows[0][::-1],c,k);face(rows[-1],c,k)
    for p,q in zip(rows,rows[1:]):bridge(p,q,c,k)
def lathe(x,y,z,rows,c,k=0,n=10,stretch=1,smooth=True):
    prev=None
    for h,r in rows:
        pts=[(x+r*sin(tau*j/n),y+h,z+stretch*r*cos(tau*j/n)) for j in range(n)]
        if prev:bridge(prev,pts,c,k,smooth)
        else:face(pts[::-1],c,k)
        prev=pts
    face(pts,c,k)
def oval(x,y,z,a,b,d,c,k=0,n=8):
    lathe(x,y,z,[(b*sin(i*.71),a*cos(i*.71)) for i in range(-2,3)],c,k,n,d/a)
def tube(A,B,r,c=gold,k=3,n=6,end=None):
    a,b=V(A),V(B)
    w=(b-a).normalized()
    u=w.orthogonal().normalized()
    v=w.cross(u)
    ring=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
    p=[a+f*r for f in ring];q=[b+f*(end if end else r) for f in ring]
    bridge(p,q,c,k,True);face(p[::-1],c,k);face(q,c,k)
def arc(x,y,z,r,h,t=0,b=tau,count=20):
    p=None
    for j in range(count+1):
        q=(x+cos(t+b*j/count)*r,y+sin(t+b*j/count)*r,z)
        if p:tube(p,q,h,gold,3,5)
        p=q
def star(x,y,z,r,c=gold):
    p=[(x+cos(i*pi/4)*r*(1 if i%2==0 else .32),y+sin(i*pi/4)*r*(1.4 if i%2==0 else .39),z) for i in range(8)]
    for i in range(8):face([p[i-1],p[i],(x,y,z+.026)],c,3)
def canopy():
    # Curved panels, fluted hem, brass piping and embroidered diamonds
    for side in [-1,1]:
        for j in range(-4,5):
            clr=main if j%2==0 else cream
            def P(a,b,h=0):
                return ((j+a-.5)*.36,3.09-b*1.19+.39*b*b+.034*sin(a*pi)-h,side*(1.05*b+.033*h))
            def panel(a,b,c,k):
                face([a,b[0],b[1],b[2]][::-side],c,k)
            for v in range(6):
                l=v/6;m=l+1/6
                for u in range(3):
                    a=u/3;b=a+1/3
                    panel(P(a,l),[P(b,l),P(b,m),P(a,m)],clr,2)
            for i in range(8):
                a=i/8;b=a+.125
                def rim(u,d=0):
                    return P(u,1,.135+.137*sin(pi*u)-d)
                panel(P(a,1),[P(b,1),rim(b,.027),rim(a,.027)],clr,2)
                panel(rim(a,.027),[rim(b,.027),rim(b),rim(a)],gold,3)
            if j%2==0:star(j*.36,2.197,side*1.069,.056)
    tube((-1.72,3.12,0),(1.72,3.12,0),.048)
    for s in [-1,1]:
        x=s*1.374
        for z in [-.65,.65]:
            box(x,1.18,z,.124,2.36,.132,wood,1,.013)
            for y,w,h,c,k in [(.12,.209,.24,dark,1),(.255,.21,.044,gold,3),(.34,.154,.038,gold,3),(1.82,.18,.065,gold,3),(2.19,.21,.13,oak,1),(2.273,.21,.031,gold,3)]:
                box(x,y,z,w,h,w,c,k)
            tube((x,1.84,z),(x-s*.455,2.32,z),.052,wood,1,6)
        tube((x,2.26,-1),(x,2.26,1),.064,wood,1)
        tube((-1.48,2.312,.69*s),(1.48,2.312,.69*s),.056,wood,1)
        tube((1.45*s,2.31,.75),(1.45*s,3.069,0),.05,wood,1)
        oval(1.67*s,3.127,0,.087,.123,.087,gold,3)
        # Faceted pendant lamps with a gold cage
        X=x*.876
        tube((X,2.29,.87),(X,2.01,.87),.012)
        lathe(X,1.62,.87,[(0,.041),(.1,.138),(.259,.142),(.303,.058)],0xffdf88,5,8)
        for h,w in [(1.59,.06),(1.69,.148),(1.89,.153)]:
            lathe(X,h,.87,[(0,w),(.032,w),(.081,w*.46)],gold,3,8)
        for j in range(4):
            d=X+.14*cos(j*pi/2);b=.87+.14*sin(j*pi/2)
            tube((d,1.704,b),(d,1.91,b),.009)
        oval(X,1.548,.87,.034,.065,.034,main,4)
    box(0,2.573,.893,1.79,.509,.096,dark,1,.032)
    for y in [2.314,2.83]:box(0,y,.906,1.86,.042,.148,gold,3,.012)
    face([(-.86,2.325,.943),(.86,2.325,.943),(.86,2.82,.943),(-.86,2.82,.943)],0xffffff,6+kind,[(0,0),(1,0),(1,1),(0,1)])
    for s in [-1,1]:
        tube((s*.87,2.557,.94),(s*1.2,2.55,.94),.02)
        star(s*1.21,2.55,.94,.082)
        oval(s*.893,2.57,.969,.043,.109,.06,gold,3)
    arc(0,2.842,.92,.19,.017,0,pi,14)
    star(0,2.957,.95,.082)
def counter():
    box(0,.396,.27,2.65,.775,.87,dark)
    for j in range(-7,8):
        box(j*.174,.416,.723,.17,.656,.06,random.choice([oak,0x995233,0xaf643b]),1,.01)
    for y,w,h,c,k in [(.084,.939,.126,wood,1),(.16,.955,.019,gold,3),(.695,.97,.049,wood,1),(.768,1.011,.089,dark,1),(.824,1.03,.025,gold,3),(.86,1.067,.065,oak,1)]:
        box(0,y,.287,2.78,h,w,c,k,.012)
    for j in (-1,0,1):
        x=.86*j
        box(x,.427,.77,.754,.432,.051,wood,1,.03)
        box(x,.427,.799,.689,.373,.017,main,2)
        for s in [-1,1]:
            box(x+s*.35,.427,.819,.018,.389,.018,gold,3)
            box(x,.427+s*.184,.819,.69,.018,.018,gold,3)
            star(x+s*.246,.427,.82,.036)
        arc(x,.426,.82,.133,.009,count=14)
        star(x,.426,.825,.081)
    # Shadowed backboard and stepped merchandising shelves
    box(0,1.19,-.61,2.61,1.83,.075,dark)
    for j in range(-5,6):box(j*.228,1.49,-.556,.22,1.29,.069,wood if j%2 else 0x783f38)
    for y,z,w in [(.866,-.31,.634),(1.31,-.359,.43),(1.763,-.359,.43)]:
        box(0,y,z,2.64,.077,w,oak,1,.01)
        box(0,y,z+w/2,2.66,.027,.017,gold,3)
    for x in [-1.22,-.438,.438,1.22]:
        box(x,1.483,-.324,.067,1.217,.387,wood)
        box(x,1.53,-.122,.026,1.097,.016,gold,3)
def bottle(x,y,z,h,c):
    a=h*.32
    lathe(x,y,z,[(0,.73*a),(.06*h,a),(.42*h,a),(.64*h,.45*a),(.8*h,.45*a)],c,4,9)
    for v,w in [(.057,1),(.716,.56)]:
        lathe(x,y+h*v,z,[(0,a*w),(.077*h,a*w)],gold,3,9)
    lathe(x,y+h*.79,z,[(0,a*.37),(.17*h,a*.43)],oak,1,7)
    star(x,y+.33*h,z+a,h*.103,cream)
    oval(x-.45*a,y+h*.46,z+a*.83,.012,.024,.011,0xdfffff,5,5)
def loaf(x,y,z,r,c):
    oval(x,y+.57*r,z,r,.65*r,.85*r,c,0,10)
    for j in [-1,0,1]:
        u=x+j*.406*r;v=y+(1.187-.08*abs(j))*r
        tube((u-.104*r,v-.115*r,z+.461*r),(u+.116*r,v,z-.199*r),.066*r,cream,0,5)
def bouquet(x,y,z,h,col,amount):
    lathe(x,y,z,[(0,.087),(.12,.125),(.196,.081),(.22,.092)],main,4,9)
    lathe(x,y+.205,z,[(0,.098),(.026,.098)],gold,3,9)
    for j in range(amount):
        a=j*2.4;d=.165*sqrt(j/amount)
        X=x+cos(a)*d;Z=z+sin(a)*d;Y=y+h-d*.59
        tube((x,y+.211,z),(X,Y,Z),.009,0x588439,0,4)
        for s in [-1,1]:
            face([(X,Y-.13,Z),(X+s*.079,Y-.034,Z+.054),(X,Y-.069,Z+.015)],0x6caf45)
        for f in range(5):
            b=f*tau/5+a
            u=.048*cos(b);v=.048*sin(b)
            face([(X,Y,Z),(X+u-v*.64,Y+.032-v*.68,Z+v+u*.64),(X+u*1.32,Y+.023-v*.93,Z+v*1.32),(X+u+v*.64,Y+.032-v*.68,Z+v-u*.64)],col)
        oval(X,Y+.03,Z+.008,.022,.022,.026,gold,0,5)
def stock():
    glass=[0x04bdde,0xd83b83,0x8153f0,0x21d692,0xff7928]
    flowers=[0xff4c78,0xffb026,0xffe9d2,0xe09aff]
    breads=[0xf39c37,0xcf5b27,0xffc058]
    for i in range(-1,2):
        X=i*.823
        for row in range(3):
            y=.909+row*.45
            for j in [-1,0,1]:
                x=X+j*.206
                if kind==0:bottle(x,y,-.326,random.uniform(.22,.36),random.choice(glass))
                if kind==1:
                    # tall wrapped seed packets
                    box(x,y+.135,-.32,.174,.27,.186,flowers[(j+row)%4],2,.019)
                    box(x,y+.14,-.32,.035,.276,.197,gold,3)
                if kind==2:loaf(x,y,-.306,.106,random.choice(breads))
        if kind==1:
            for j in [-1,1]:
                bouquet(X+j*.184,.896,.34+random.random()*.17,random.uniform(.5,.703),flowers[(i+j)%4],10)
        else:
            box(X,.94,.374,.78,.085,.685,wood,1,.015)
            for j in [-1,1]:box(X,.986,.374+j*.33,.776,.08,.034,oak)
            for j in [-1,0,1]:
                for b in range(2):
                    x=X+j*.24
                    if kind==0:bottle(x,.987,.53-b*.293,.277+.076*b+.041*(j==0),glass[(i+b+1)%5])
                    else:loaf(x,.99,.53-b*.293,.122,breads[i+1])
        box(X,1.019,.742,.264,.145,.03,dark)
        box(X,1.019,.76,.228,.113,.016,cream,2)
        star(X,1.02,.77,.029,wood)

maps=['oak.jpg','linen.jpg','limestone.jpg']+[f'plaque{i}.png' for i in range(3)]
textures=[]
for name in maps:
    im=bpy.data.images.load(str(root/name));im.pack()
    if name.endswith('.jpg'):im.colorspace_settings.name='Non-Color'
    textures.append(im)
materials={}
def rgb(c):return [(c>>b)&255 for b in (16,8,0)]
def material(c,k):
    if (c,k) in materials:return materials[c,k]
    m=bpy.data.materials.new(f'{k}-{c:06x}')
    materials[c,k]=m
    m.diffuse_color=[(v/255)**2.2 for v in rgb(c)]+[1.]
    m.use_nodes=True
    nt=m.node_tree
    p=nt.nodes.get("Principled BSDF")
    p.inputs['Base Color'].default_value=m.diffuse_color
    if k==3:p.inputs['Metallic'].default_value=.63
    p.inputs['Roughness'].default_value={3:.28,4:.15,2:.8}.get(k,.53)
    if k==5:
        p.inputs['Emission Color'].default_value=m.diffuse_color
        p.inputs['Emission Strength'].default_value=2.7
    if k in [1,2] or k>=6:
        t=nt.nodes.new('ShaderNodeTexImage');t.location=(-1060,160)
        t.image=textures[k-1 if k<=2 else k-3]
        out=t.outputs[0]
        if k<=2:
            s=nt.nodes.new('ShaderNodeSeparateColor');s.location=(-740,160)
            nt.links.new(out,s.inputs[0])
            mult=nt.nodes.new('ShaderNodeVectorMath');mult.operation='SCALE';mult.location=(-505,160)
            mult.inputs[0].default_value=[v*2 for v in m.diffuse_color[:3]]
            nt.links.new(s.outputs[2],mult.inputs['Scale'])
            out=mult.outputs[0]
        nt.links.new(out,p.inputs['Base Color'])
    return m

def game(n):return V((n.x,n.z,-n.y))
def bake():
    mesh=bpy.data.meshes.new(['Starlight apothecary','Rose garden','Golden wheat'][kind])
    mesh.from_pydata(list(map(xyz,verts)),[],faces)
    mesh.update()
    obj=bpy.data.objects.new(mesh.name,mesh)
    sc.collection.objects.link(obj);obj.location.x=(kind-1)*3.8
    uv=mesh.uv_layers.new(name='Street')
    slots={}
    for poly,(c,k,coords,smooth) in zip(mesh.polygons,info):
        if (c,k) not in slots:
            slots[c,k]=len(mesh.materials);mesh.materials.append(material(c,k))
        poly.material_index=slots[c,k];poly.use_smooth=smooth
        for j,u in zip(poly.loop_indices,coords):uv.data[j].uv=u
    mesh.update()
    tree=BVHTree.FromPolygons(verts,faces)
    # Stratified cosine-weighted hemisphere, with a short falloff for contact shading.
    ao=[];samples=20
    for i,v in enumerate(mesh.vertices):
        n=game(v.normal)
        a=n.orthogonal().normalized();b=n.cross(a)
        start=verts[i]+n*.004
        obscured=0
        for j in range(samples):
            r=sqrt((j+.5)/samples);phi=2.39996*j
            d=n*sqrt(1-r*r)+a*(r*cos(phi))+b*(r*sin(phi))
            dist=tree.ray_cast(start,d,.48)[3]
            if dist is not None:obscured+=1-dist/.48
        ao.append(1-.55*obscured/samples)
    attr=mesh.color_attributes.new(name='AO',type='BYTE_COLOR',domain='POINT')
    for i,v in enumerate(ao):attr.data[i].color=(v,v,v,1.)
    mesh.calc_loop_triangles()
    records={};indices=[]
    normals=mesh.corner_normals
    for tri in mesh.loop_triangles:
        c,k,_,_=info[tri.polygon_index]
        for j in tri.loops:
            i=mesh.loops[j].vertex_index
            rec=struct.pack('<3h3b3BB2h',*[round(p*8000) for p in verts[i]],
                *[round(p*127) for p in game(normals[j].vector)],
                *[round(p*ao[i]) for p in rgb(c)],k,*[round(p*2048) for p in uv.data[j].uv])
            indices.append(records.setdefault(rec,len(records)))
    print(mesh.name,len(records),len(indices)//3,flush=True)
    assert len(records)<=65536
    buf=b''.join(records)+struct.pack(f'<{len(indices)}H',*indices)
    return dict(count=len(records),bytes=base64.b64encode(buf).decode())
random.seed(424)
data=[]
for kind,main in enumerate([0x087785,0xce3962,0xed5924]):
    verts=[];faces=[];info=[];table={}
    canopy();counter();stock()
    data.append(bake())
images=['data:image/'+('jpeg' if f.endswith('jpg') else 'png')+';base64,'+base64.b64encode((root/f).read_bytes()).decode() for f in maps]
(root.parent/'frontend/market-data.js').write_text('const shopData='+json.dumps(data)+',shopImages='+json.dumps(images)+';\n')
sc.world=bpy.data.worlds.new('Day');sc.world.color=(.55,.67,.91)
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True
bpy.ops.object.light_add(type='SUN',rotation=(.58,-.47,0))
bpy.context.object.data.energy=3.2;bpy.context.object.data.angle=.13
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.003))
bpy.context.object.data.materials.append(material(0xb59a85,0))
bpy.ops.object.camera_add(location=(1.4,-13,4.8))
cam=sc.camera=bpy.context.object
cam.rotation_euler=(V((0,0,1.55))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=41
sc.render.resolution_x=1800;sc.render.resolution_y=760
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Market.blend'),compress=True)
