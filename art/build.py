"""Build the Wind Cape cast and architecture. Run in Blender 4.3 from repository root."""
import bpy, math, struct, base64, json, os, sys
from math import pi, sin, cos, sqrt
from mathutils import Vector as V
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.cycles.samples=48
scene.cycles.max_bounces=3
scene.view_settings.view_transform='Standard'
scene.world=bpy.data.worlds.new('Sea light')
scene.world.color=(.56,.73,1)
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
def b64(b):return base64.b64encode(b).decode()
def xyz(p):return (p[0],-p[2],p[1])
def srgb(c):return tuple((c>>k & 255)/255 for k in (16,8,0))
def linear(c):return [((a+.055)/1.055)**2.4 if a>.04045 else a/12.92 for a in srgb(c)]+[1]
def material(name,face=False):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 tree=m.node_tree
 nodes=tree.nodes
 nodes.clear()
 n=nodes.new('ShaderNodeTexImage' if face else 'ShaderNodeVertexColor')
 if face:
  n.image=bpy.data.images.load(os.path.abspath('art/face.png'))
  n.image.pack()
 else:n.layer_name='Paint'
 d=nodes.new('ShaderNodeBsdfDiffuse' if face else 'ShaderNodeBsdfPrincipled')
 if not face:
  props=nodes.new('ShaderNodeVertexColor')
  props.layer_name='Surface'
  split=nodes.new('ShaderNodeSeparateColor')
  props.location=(-755,510);split.location=(-500,510)
  tree.links.new(props.outputs[0],split.inputs[0])
  tree.links.new(split.outputs[0],d.inputs['Metallic'])
  tree.links.new(split.outputs[1],d.inputs['Roughness'])
 e=nodes.new('ShaderNodeEmission')
 mix=nodes.new('ShaderNodeMixShader')
 out=nodes.new('ShaderNodeOutputMaterial')
 for node,x,y in [(n,-500,100),(d,-180,250),(e,-180,0),(mix,60,100),(out,270,100)]:node.location=x,y
 mix.inputs[0].default_value=.71 if face else .31
 for node in [d,e]:tree.links.new(n.outputs[0],node.inputs[0])
 tree.links.new(d.outputs[0],mix.inputs[1])
 tree.links.new(e.outputs[0],mix.inputs[2])
 tree.links.new(mix.outputs[0],out.inputs[0])
 return m
paint,skinMap=material('Gouache'),material('Porcelain',True)
navy,ink,skin,rose,ivory,gold,brass,glow=0x222746,0x181631,0xffd9c1,0xd28376,0xfff8e6,0xffdb83,0xb57535,0xfffbd2
hair=[0x924835,0xbf6544,0xe69655,0xffc673,0xffdc96,0xffedb8,0xffffdd]
silk=[0x113653,0x095774,0x097c8b,0x16b3ad,0x60e5cd,0xbcffdf]
palette=hair+silk
points=[];colors=[];faces=[];data={};models={}
def vert(p,c):
 i=len(points);points.append(xyz(p));colors.append(c);return i
def grid(rows,wrap=True,rev=False):
 for a,b in zip(rows,rows[1:]):
  for j in range(0 if wrap else 1,len(a)):
   q=(a[j-1],b[j-1],b[j],a[j])
   faces.append(q[::-1] if rev else q)
def finish(name,offset=(0,0,0)):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(points,[],faces)
 mesh.update()
 mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
 obj=bpy.data.objects.new(name,mesh)
 models[name]=obj;scene.collection.objects.link(obj)
 obj.location=xyz(offset)
 attr=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
 for a,c in zip(attr.data,colors):a.color=linear(c)
 surface=mesh.color_attributes.new(name='Surface',type='FLOAT_COLOR',domain='POINT')
 packed=bytearray()
 for a,c in zip(surface.data,colors):
  metal,rough=(1,.24) if c in (brass,gold) else (0,.37) if c in silk else (0,.53) if c in hair else (0,.68)
  a.color=(metal,rough,0,1)
  packed.append(round(metal*3)*64+round(rough*63))
 obj.data.materials.append(skinMap if name=='Face' else paint)
 if name=='Face':
  uv=mesh.uv_layers.new()
  for l in mesh.loops:
   x,z,y=points[l.vertex_index]
   uv.data[l.index].uv=(.5+x/.44,.5+y/.44)
 mesh.calc_loop_triangles()
 buf=bytearray()
 unit=max(max(map(abs,p)) for p in points)/32766
 for v,c in zip(mesh.vertices,colors):
  x,z,y=v.co;a,d,b=v.normal
  buf.extend(struct.pack('<hhhbbbBBBB',*(round(j/unit) for j in (x,y,-z)),*(round(j*127) for j in (a,b,-d)),*(round(j*255) for j in srgb(c)),palette.index(c)+1 if c in palette else 0))
 for f in mesh.loop_triangles:buf.extend(struct.pack('<HHH',*f.vertices))
 data[name]=[len(points),unit,b64(buf)]
 if name not in ('House','Gate','Face'):data[name].append(b64(packed))
 print(name,len(points),len(mesh.loop_triangles))
 points.clear();colors.clear();faces.clear()
 return obj
def loft(rows,c,N=24,phase=0):
 rings=[]
 for row in rows:
  y,r,d,x,z,k=(*row,*[None]*(6-len(row)))
  if d==None:d=r
  ring=[]
  for j in range(N):
   a=2*pi*j/N+phase
   ring.append(vert(((x or 0)+r*sin(a),y,(z or 0)-d*cos(a)),k or c))
  rings.append(ring)
 grid(rings)
def ball(p,r,c,N=12,M=8):
 x,y,z=p;w,h,d=r
 loft([(y-h*cos(i*pi/M),w*sin(i*pi/M),d*sin(i*pi/M),x,z) for i in range(M+1)],c,N)
def tube(path,r,c,N=7):
 rows=[];side=None
 for j,p in enumerate(path):
  t=(V(path[min(len(path)-1,j+1)])-V(path[max(j-1,0)])).normalized()
  if side is None:side=t.orthogonal().normalized()
  perp=t.cross(side).normalized();side=perp.cross(t)
  w=r[j] if isinstance(r,list) else r
  rows.append([vert(V(p)+w*(side*cos(i*pi*2/N)+perp*sin(i*pi*2/N)),c) for i in range(N)])
 grid(rows,True,True)
def curve(p,n):
 a,b,c,d=map(V,p)
 return [a*(1-u)**3+3*b*(1-u)**2*u+3*c*(1-u)*u*u+d*u**3 for u in (i/n for i in range(n+1))]
def strand(path,w,depth=.45,n=14,axis=(1,0,0),lit=True):
 path=curve(path,n)
 rows=[]
 for j,p in enumerate(path):
  t=(path[min(n,j+1)]-path[max(j-1,0)]).normalized()
  v=t.cross(V(axis)).normalized();u=v.cross(t)
  a=j/n
  width=w*(.5+.57*sin(a*pi)**.6)*(1-a**3)+.0002
  k=4 if a<.68 else 3
  if a>.9:k=2
  if lit and j==int(.4*n):k=5
  ring=[]
  for i in range(10):
   theta=i*pi/5
   col=hair[max(0,k-[0,0,2,3,2,1,0,3,2,0][i])]
   ring.append(vert(p+u*width*sin(theta)+v*width*depth*cos(theta),col))
  rows.append(ring)
 grid(rows)
def jewel(x,y,z,w,h,c=gold):
 ball((x,y,z),(w,h,w*.57),c,4,2)
def flower(x,y,z,s):
 for i in range(6):
  a=i*pi/3
  p=V((x,y,z));u=V((cos(a),sin(a),0));v=V((-sin(a),cos(a),0))
  rows=[]
  for d,w,k in [(0,0,brass),(.58,.27,ivory),(.86,.22,glow),(1,0,gold)]:
   rows.append([vert(p+s*(d*u+j*w*v+V((0,0,.19*sin(d*pi)+.09*abs(j)))),k if j==0 else gold) for j in (-1,0,1)])
  grid(rows,False)
 ball((x,y,z-.01),(s*.29,s*.29,s*.29),brass,10,5)
 jewel(x,y,z-s*.18,s*.24,s*.32,silk[4])
# The front of the face is projected onto curved rings with an inset jaw and raised nose.
rings=[]
for y,r,d,z in [(-.172,.004,.003,-.096),(-.163,.044,.053,-.091),(-.146,.082,.092,-.066),(-.12,.116,.13,-.042),(-.091,.141,.15,-.024),(-.077,.15,.161,-.015),(-.066,.154,.165,-.012),(-.057,.158,.169,-.009),(-.045,.162,.177,-.004),(-.028,.166,.182,-.001),(0,.172,.184,0),(.037,.177,.183,0),(.079,.175,.177,0),(.133,.16,.149,0),(.18,.109,.112,0),(.206,.002,.002,0)]:
 ring=[]
 for j in range(72):
  a=j*pi/36;x=r*sin(a)
  nose=.017*math.exp(-((y+.063)/.018)**2-(x/.018)**2) if cos(a)>0 else 0
  ring.append(vert((x,y,z-d*cos(a)-nose),skin))
 rings.append(ring)
grid(rings)
pivot=(0,1.59,0)
finish('Face',pivot)
ball((0,.036,.057),(.187,.197,.16),hair[2],32,22)
# Hair cap, radial layers, small stray strands.
for j in range(-9,10):
 a=j*.177;l=abs(a)/1.6
 u=V((sin(a),0,cos(a)));v=V((cos(a),0,-sin(a)))
 strand([(0,.244,.006),(.23*u.x,.24,.24*u.z),(.235*u.x,-.067,.244*u.z),(.16*u.x+.026*sin(4*j),-.185-.112*l+.04*cos(3*j),.19*u.z+.022)],.055,.47,16,v,j%3!=1)
for i in [-1,1]:
 ball((.167*i,-.049,.003),(.028,.042,.024),skin)
 for j in range(3):
  strand([(.032*i,.197,-.051),(.193*i,.167,-.179),((.153+j*.021)*i,-.13,-.148+j*.034),((.221-.041*j)*i,-.235-.102*j,-.157+j*.025)],.035+.008*j,.63,16,(1,0,.6*i))
 strand([(.014*i,.235,.034),(.25*i,.202,-.024),(.195*i,-.123,.026),(.302*i,-.297,.095)],.032,.68)
 strand([(.09*i,.19,-.093),(.227*i,.157,-.201),(.108*i,-.07,-.159),(.161*i,-.143,-.162)],.011)
 tube([(.189*i,-.057,-.065),(.196*i,-.141,-.1)],.004,gold)
 jewel(.196*i,-.151,-.1,.017,.036,silk[4])
# Asymmetric fringe
for j,(x,y,z,w,b) in enumerate([(-.182,-.067,-.111,.053,-.133),(-.127,.046,-.158,.047,-.081),(.178,-.057,-.132,.057,.163),(.126,.032,-.166,.055,.114),(.078,.059,-.186,.047,.078),(-.08,.023,-.195,.054,-.057),(.009,-.015,-.204,.045,.029),(-.044,.009,-.206,.014,.002)]):
 strand([(-.047,.23,.006),(b,.246,-.173),(x*.49+b*.44,y+.074,-.236 if abs(x)<.11 else -.192),(x,y,z)],w,.59)
strand([(-.028,.212,-.018),(-.085,.321,.02),(.088,.336,.001),(.134,.259,-.02)],.013,.63,16,(0,0,1))
# Separate fine curls and edge strands catch the rim light.
for i in (-1,1):
 for j in range(4):
  strand([(-.032,.231,-.018),((.051+.051*j)*i,.23,-.225),((.143+.021*j)*i,.018,-.216),((.092+.03*j)*i,.041-.018*j,-.192+.011*j)],.004+j*.001,.58,20)
  strand([(.14*i,.14,-.089),((.228+.017*j)*i,.006,-.202),((.106+.032*j)*i,-.19,-.195),((.202+.023*j)*i,-.35+.035*j,-.13)],.006,.55,20)
 strand([(-.043,.212,.022),(.301*i,.257,.018),(.24*i,-.073,.095),(.183*i,-.18,.232)],.006,.52,20)
strand([(-.035,.23,-.056),(-.065,.182,-.256),(.013,.023,-.245),(-.023,-.023,-.201)],.007,.55,18)
finish('Hair',pivot)
for i in (-1,1):
 for j in range(2):
  tube(curve([(.196*i,.061,-.088),(.23*i,.075,.124),(.11*i,.019,.24),(0,.041+j*.04,.251)],18),.006+j*.002,gold)
  for a in range(7):
   ball((.208*i*cos(a*.26),.066+.025*cos(a*.84),.252*sin(a*.26)),(.015,)*3,ivory,8,4)
 flower(.202*i,.066,-.186,.06 if i==1 else .044)
 for j in range(3):
  tube([(.172*i,.06,-.118),((.258-.035*j)*i,.117+.029*j,-.085)],[.019,.001],gold)
 jewel(.12*i,.051,.222,.067,.076,brass)
 jewel(.12*i,.051,.244,.059,.07,silk[2])
jewel(0,.043,.269,.065,.083,gold)
jewel(0,.043,.289,.044,.058,silk[1])
jewel(0,.043,.308,.026,.045,silk[4])
# Pearl chains and suspended cut glass
for i in (-1,1):
 for j in range(2):
  x=(.211+.023*j)*i
  y=-.103-.052*j
  path=curve([(.2*i,.055,-.187),(.239*i,.013,-.178),(x,y+.077,-.181),(x,y,-.178)],16)
  tube(path,.002,gold)
  for point in path[3::4]:ball(point,(.006,)*3,ivory,8,5)
  jewel(x,y,-.178,.017,.04,gold)
  jewel(x,y,-.184,.012,.03,silk[3])
  jewel(x,y+.006,-.19,.005,.013,glow)
  chain=curve([(.198*i,.07,-.186),(.168*i,.139,-.185),(.147*i,.183+j*.03,-.131),(.11*i,.198+j*.022,-.078)],16)
  tube(chain,.003,gold)
  if not j:
   for point in chain[2::3]:ball(point,(.007,)*3,ivory,8,5)
 for j in range(4):
  tube([(.117*i,.044,.245),((.22+j*.012)*i,.103-.036*j,.187)],[.021,.001],gold if j%2 else ivory)
 chain=curve([(.202*i,.052,.09),(.193*i,-.096,.242),(.135*i,-.064,.249),(.025*i,.051,.273)],24)
 tube(chain,.003,gold)
 for point in chain[::3]:ball(point,(.009,)*3,ivory,8,5)
 flower(.119*i,.048,.266,.041)
 # Enamel rosettes and pearl combs
 x,y,z=.164*i,.103,-.212
 center=V((x,y,z))
 for j in range(7):
  a=j*2*pi/7
  u=V((cos(a),sin(a),0));v=V((-sin(a),cos(a),0))
  rows=[]
  for d,w,h in [(.004,.002,0),(.021,.011,.006),(.033,.009,.011),(.049,.0006,.007)]:
   rows.append([vert(center+d*u+w*k*v+V((0,0,-h+.005*abs(k))),gold if abs(k)==1 else silk[4 if k==0 else 2]) for k in (-1,-.68,0,.68,1)])
  grid(rows,False,True)
 ball((x,y,z-.012),(.013,)*3,ivory,12,7)
 jewel(x,y,z-.019,.009,.012,silk[3])
 comb=curve([(x,y,z),(.096*i,.138,-.238),(.061*i,.17,-.211),(.039*i,.21,-.159)],20)
 tube(comb,.0018,gold,6)
 for j in range(3,20,3):ball(comb[j],(.0075-.00021*j,)*3,ivory,8,5)
finish('Crown',pivot)
for j in range(-4,5):
 i=j/4
 strand([(0,0,0),(.165*i,.022,.13),(.125*i-.09,-.34,.048+.093*cos(i*2)),(.197*i-.105,-.62+.24*abs(i)+.055*sin(j*3.83),.11+.08*cos(i*3))],.049,.7,20)
for j in range(8):
 i=j/3.5-1
 strand([(0,0,.013),(.294*i,.004,.21),(.128*i-.127,-.372,.16),(.24*i-.081,-.632+.26*i*i,.184)],.008,.71,24)
# Folded satin hair ribbons. Gold piping follows both rims of each fold.
for side in (-1,1):
 for wing in (0,1):
  rows=[]
  for j in range(17):
   u=j/16; row=[]
   for k in range(-5,6):
    v=k/5
    width=(.015+.039*sin(pi*u*.7))*(1-.25*wing)
    x=side*(.017+(.195-.033*wing)*u-.019*v+(.01 if wing else -.018)*v*v*u)
    y=-.038+(.061-.191*wing)*u+width*v+.017*sin(pi*u)
    z=.154+.044*sin(pi*u)-.049*u+.02*cos(v*4)*sin(pi*u)+wing*.054
    color=gold if abs(k)==5 or j==16 else ivory if j==15 else silk[1+int(1.5+1.45*cos(v*4+u*2))]
    row.append(vert((x,y,z),color))
   rows.append(row)
  grid(rows,False,side<0)
 for j in range(2):
  path=curve([(0,-.064,.191),(.045*side,-.139-.027*j,.236),(.129*side,-.124-.038*j,.218),(.174*side,-.081,.158)],16)
  tube(path,.0026,gold,5)
  if not j:
   for p in path[2::3]:ball(p,(.006,)*3,ivory,6,4)
 jewel(.164*side,-.126,.185,.014,.034,gold)
 jewel(.164*side,-.126,.19,.009,.024,silk[4])
for z,w,c in [(.168,.055,brass),(.184,.051,gold),(.196,.038,navy),(.207,.029,silk[3]),(.213,.019,glow)]:
 jewel(0,-.037,z,w,1.33*w,c)
tube([(0,-.097,.201),(0,-.146,.238)],.003,gold)
jewel(0,-.164,.238,.018,.036,gold)
jewel(0,-.164,.246,.012,.027,silk[4])
finish('Pony',(0,1.628,.209))
# Brocade, fitted bodice, scalloped hem, split coat.
loft([(1.31,.105,.09),(1.37,.069,.064),(1.475,.06,.068)],skin)
loft([(1.337,.076,.075),(1.35,.079,.075),(1.4,.074,.074),(1.406,.078,.076,0,0,gold)],navy)
loft([(.79,.252,.174),(.878,.223,.165),(.989,.136,.103),(1.053,.121,.099),(1.17,.147,.115),(1.237,.175,.129,0,-.011),(1.314,.199,.099),(1.355,.171,.08),(1.371,.065,.069)],navy)
loft([(.968,.149,.115),(.984,.146,.113,0,0,gold),(.995,.144,.113,0,0,brass),(1.046,.133,.106,0,0,silk[2]),(1.051,.139,.109,0,0,gold),(1.061,.139,.109,0,0,glow)],silk[1])
for j in range(14):
 a=j*2*pi/14
 rows=[]
 for y,r,d,c in [(.724,.312,.231,brass),(.731,.312,.23,gold),(.75,.307,.225,ivory),(.765,.3,.222,navy),(.771,.3,.221,gold),(.778,.299,.219,silk[1]),(.84,.263,.197,silk[2]),(.957,.183,.136,navy),(.978,.146,.112,ink)]:
  row=[]
  for k in range(-3,4):
   l=a+k*.075;f=1-.046*abs(k)/3
   row.append(vert((r*f*sin(l),y+max(.97-y,0)*(.17*abs(k)/3-.32*sin(a/2)**2),-d*f*cos(l)),c if abs(k)<3 else brass))
  rows.append(row)
 grid(rows,False)
for i in [-1,1]:
 for j in (0,1):
  tube([(i*(.101+.022*j),1.344,-.075),(i*(.069+.024*j),1.242,-.147),(i*(.047+.024*j),1.163,-.122),(i*(.011+.02*j),1.057,-.109)],.006 if j else .013,gold if j else silk[2])
 tube([(.08*i,1.363,-.045),(.182*i,1.344,-.068),(.15*i,1.255,-.105),(.107*i,1.18,-.111),(.12*i,1.083,-.067)],[.057,.049,.036,.025,.002],ivory,10)
 for j in range(3):
  tube([(.044*i,1.29,-.145),((.163-j*.026)*i,1.305-j*.036,-.137)],[.032,.003],gold if j==1 else silk[3])
 for j in range(8):
  a=j*pi/14
  ball((.148*i*sin(a),.947+.05*(j/7)**2,-.139*cos(a)),(.009,)*3,gold,6,4)
 jewel(.15*i,.961,0,.037,.064,gold)
for y,w,z in [(1.29,.049,-.155),(1.012,.052,-.111),(.943,.022,-.143),(.852,.027,-.197)]:
 jewel(0,y,z,w,w*1.37,gold)
 jewel(0,y,z-w*.27,w*.76,w,silk[1])
 jewel(0,y,z-w*.54,w*.39,w*.7,silk[4])
for i in (-1,1):
 for j in range(2):
  chain=curve([(.128*i,1.35,-.109),(.096*i,1.319-j*.012,-.155),(.059*i,1.312-j*.022,-.162),(.006*i,1.338-j*.025,-.173)],20)
  tube(chain,.0024,gold)
  if not j:
   for point in chain[1::3]:ball(point,(.0054,)*3,ivory,8,5)
  tube(curve([(.047*i,1.292,-.177),(.091*i,1.29-.026*j,-.175),(.12*i,1.298-.025*j,-.157),(.152*i,1.317-.035*j,-.141)],12),.0025,gold)
 jewel(.156*i,1.318,-.14,.013,.022,gold)
 jewel(.156*i,1.318,-.147,.007,.016,silk[4])
jewel(0,1.376,-.094,.016,.025,gold)
jewel(0,1.376,-.1,.011,.018,silk[3])
for j in range(-4,4):
 path=[]
 for k in range(9):
  a=(j+k/8)*pi/8
  path.append((.079*sin(a),1.38-.012*sin(pi*k/8),-.079*cos(a)))
 tube(path,.0017,gold,5)
 ball(path[4],(.004,)*3,ivory,7,4)
finish('Tunic')
loft([(-.432,.056,.061),(-.393,.062,.063),(-.302,.068,.07),(-.167,.088,.093),(-.036,.098,.112),(.017,.09,.095)],navy)
for y in [-.243,-.203]:
 loft([(y,.084,.089),(y+.011,.085,.09)],gold)
jewel(0,-.23,-.088,.026,.057,gold)
finish('Thigh',(.102,.866,0))
loft([(-.346,.049,.059),(-.32,.049,.058),(-.27,.053,.053),(-.161,.072,.076),(-.077,.068,.073),(.01,.063,.064)],ink)
sole=[(-.425,.072,.124,0,-.046),(-.39,.073,.126,0,-.046,brass),(-.379,.075,.126,0,-.046,gold),(-.341,.071,.12,0,-.046,navy),(-.323,.066,.074),(-.303,.05,.055)]
loft([(y+.333,*rest) for y,*rest in sole],navy)
finish('Shoe',(.102,.113,0))
ball((0,-.333,0),(.064,.055,.068),navy)
loft([(-.337,.063,.072),(-.273,.062,.069),(-.25,.062,.068,0,0,gold),(-.244,.061,.069,0,0,silk[1]),(-.108,.078,.083,0,0,silk[2]),(-.082,.083,.086,0,0,gold),(-.073,.083,.086,0,0,ivory)],navy)
for k in [-1,1]:
 tube([(.06*k,-.096,-.065),(0,-.232,-.072),(.062*k,-.276,.014),(0,-.31,.083)],.006,gold)
jewel(0,-.105,-.083,.034,.079,gold)
jewel(0,-.105,-.095,.023,.052,silk[3])
jewel(0,-.132,.081,.028,.081,gold)
finish('Boot',(.102,.446,0))
loft([(-.28,.049,.052),(-.106,.068,.07),(.023,.071,.071)],skin)
loft([(-.15,.078,.078),(-.137,.081,.081,0,0,gold),(-.112,.094,.094,0,0,silk[2]),(-.103,.099,.099,0,0,gold),(-.094,.104,.105,0,0,ivory),(-.042,.107,.101,0,0,ivory),(.007,.097,.094,0,0,ivory),(.044,.051,.051),(.046,.001)],navy)
for j in range(3):
 tube([(-.05,.025,j*.046-.046),(.092,.019,j*.046-.046),(.133,-.024,j*.059-.059)],[.023,.022,.002],gold)
ball((0,-.269,0),(.051,.046,.052),skin)
finish('Sleeve',(.222,1.349,0))
loft([(-.51,.049,.052),(-.45,.045,.048),(-.426,.072,.075,0,0,gold),(-.412,.075,.076,0,0,silk[2]),(-.383,.067,.069),(-.323,.063,.063),(-.27,.058,.059,0,0,gold),(-.257,.058,.059)],navy)
jewel(.061,-.345,0,.017,.069,gold)
ball((0,-.525,0),(.038,.053,.047),ink)
for j in range(4):
 z=(j-1.5)*.021
 tube([(0,-.534,z),(-.004,-.58,z),(-.022,-.618+.013*abs(1-j),z)],[.014,.012,.007],ink)
tube([(-.017,-.501,-.026),(-.027,-.543,-.061),(-.039,-.567,-.052)],[.022,.016,.011],navy)
# Bake the elbow pivot into the bind pose.
points[:]=[(x,z,y+.268) for x,z,y in points]
finish('Glove',(.222,1.081,0))
rows=[]
for j in range(23):
 u=j/22; row=[]
 for k in range(-6,7):
  a=k/6;x=(.16-.035*cos(u*pi*2))*u+a*(.06+.059*sin(u*pi))
  y=-1.07*u+.143*abs(a)*u**6
  z=.16*u+.066*sin(u*3.6)+.027*cos(a*3+u*6)
  c=[silk[3],silk[2],silk[1],silk[0]][min(3,j//6)]
  if abs(k)==6 or j==22:c=gold
  elif abs(k)==5:c=ivory
  elif abs(k)==4 or j==21:c=navy
  elif abs(k)==3:c=gold
  elif abs(abs(k)+abs(j-16)*.7-2)<.5:c=gold
  elif k==0 and j in (15,16,17):c=silk[4]
  row.append(vert((x,y,z),c))
 rows.append(row)
grid(rows,False,True)
jewel(.126,-1.094,.159,.021,.057,gold)
finish('Mantle',(.073,1.33,.129))
exec(Path('art/glider.py').read_text())
# Symmetrical rig parts remain separate for animation in the client.
for part,angle in [('Mantle',.12),('Sleeve',.21),('Glove',.21),('Shoe',.061),('Thigh',.061),('Boot',.061)]:
 obj=models[part];obj.rotation_euler.y=-angle
 if part=='Glove':obj.location.x+=.268*sin(.21);obj.location.z+=.268*(1-cos(.21))
 if part=='Shoe':obj.location.x+=.359*sin(.061);obj.location.z+=.359*(1-cos(.061))
 if part=='Boot':obj.location.x+=.026
 mirror=obj.copy();scene.collection.objects.link(mirror)
 mirror.scale.x=-1;mirror.location.x*=-1;mirror.rotation_euler.y=angle
exec(Path('art/city.py').read_text())
exec(Path('art/export.py').read_text())
