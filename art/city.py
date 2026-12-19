# Wind rose on the sailors' gate. Units are metres. Z points down the causeway.
stone,sand,shade,slate,azure,sky,lagoon,glass=0xffedcf,0xe5c4a5,0xa98676,0x243953,0x215484,0x4586bb,0x19a5a1,0x73efeb
def panel(ps,c):
 faces.append(tuple(vert(p,c) for p in ps))
def block(x,y,z,w,h,d,c):
 def corner(i,j,k):return (x+i*w*.5,y+j*h*.5,z+k*d*.5)
 for s in [-1,1]:
  for coords in [[(s,-1,-1),(s,1,-1),(s,1,1),(s,-1,1)],[(-1,s,-1),(-1,s,1),(1,s,1),(1,s,-1)],[(-1,-1,s),(1,-1,s),(1,1,s),(-1,1,s)]]:
   panel([corner(*p) for p in coords[::s]],c)
def band(x,y,z,r,w,c,n=36):
 tube([(x+r*sin(i*2*pi/n),y+r*cos(i*2*pi/n),z) for i in range(n+1)],w,c,6)
def rosewindow(x,y,z,s,side=1):
 for j,c,r in [(0,slate,1),(.04,azure,.85),(.06,lagoon,.68)]:
  panel([(x+s*r*sin(i*pi/12),y+s*r*cos(i*pi/12),z+side*s*j) for i in range(24)],c)
 for r,w,c in [(1,.076,gold),(.91,.037,brass),(.74,.018,gold),(.33,.021,glow)]:band(x,y,z+side*.09*s,r*s,w*s,c)
 for i in range(12):
  a=i*pi/6
  def pt(r,u=0):return (x+s*(r*sin(a)+u*cos(a)),y+s*(r*cos(a)-u*sin(a)),z+side*s*.12)
  panel([pt(.18),pt(.54,-.14),pt(.69),pt(.54,.14)],glass if i%2==0 else sky)
  tube([pt(.07),pt(.74 if i%3 else 1)],[.054*s,.009*s],gold,5)
  ball(pt(.825),(.043*s,)*3,glow,6,3)
 jewel(x,y,z+side*s*.165,.18*s,.31*s,gold)
 jewel(x,y,z+side*s*.23,.12*s,.21*s,glass)
def cupola(x,y,z,w):
 for j in range(7):
  q=j/7;r=(1-q)**1.32*w
  loft([(y+q*2*w,r,None,x,z,slate),(y+q*2*w+.07,r,None,x,z,sky),(y+(j+1)/7*2*w,(1-(j+1)/7)**1.32*w,None,x,z)],azure,8,pi/8)
 for i in range(8):
  a=i*pi/4+pi/8
  tube([(x+sin(a)*w*(1-j/7)**1.32,y+2*w*j/7,z+cos(a)*w*(1-j/7)**1.32) for j in range(8)],.027,gold,5)
 loft([(y+1.8*w,.055,None,x,z),(y+2.3*w,.045,None,x,z),(y+2.64*w,0,None,x,z)],gold,7)
 jewel(x,y+2.12*w,z,.133,.2,brass)
def pennant(x,y,z,side):
 tube([(x-.65,y,z),(x+.65,y,z)],.055,gold,8)
 rows=[]
 for h,c in [(0,brass),(.072,gold),(.1,slate),(.19,lagoon),(1.5,azure),(2.12,slate),(2.17,gold),(2.27,brass)]:
  rows.append([vert((x+.48*j/5,y-h+.38*abs(j/5)*(h/2.27)**2,z+side*.048*cos(1.4*j+h)),gold if abs(j)==5 else c) for j in range(-5,6)])
 grid(rows,False)
 for i in (-1,1):
  tube([(x,y-1.63,z+side*.094),(x+i*.31,y-1.01,z+side*.098),(x,y-.39,z+side*.094)],[.018,.045,.018],gold,5)
 jewel(x,y-1,z+side*.12,.119,.311,glass)
 jewel(x,y-2.31,z,.061,.13,gold)
for i in [-1,1]:
 x=i*3.47
 block(x,1.9,0,1.91,6.2,2.27,sand)
 for h,w,d,c in [(-.4,2.29,.77,shade),(.08,2.26,.24,stone),(.29,2.18,.14,slate),(.417,2.11,.13,gold),(3.51,2.05,.15,shade),(3.75,2.18,.34,stone),(3.98,2.28,.09,gold),(4.16,2.11,.26,slate),(4.34,2.15,.11,stone)]:
  block(x,h,0,w,d,w+.4,c)
 loft([(4.36,1.15,None,x,0),(6.9,1.06,None,x,0),(7.06,1.24,None,x,0,shade),(7.28,1.24,None,x,0,stone),(7.4,1.29,None,x,0,gold)],stone,8,pi/8)
 for j in range(8):
  a=pi*j/4
  px=x+sin(a)*1.044;pz=cos(a)*1.044
  tube([(px,4.74,pz),(px,6.38,pz),(px,6.78,pz)],[.197,.19,.001],slate,6)
 cupola(x,7.37,0,1.59)
 for side in [-1,1]:
  for t in (-1,1):
   px=x+t*.74
   loft([(0,.245,None,px,1.16*side),(.68,.23,None,px,1.16*side),(.75,.168,None,px,1.16*side,gold),(3.3,.17,None,px,1.16*side),(3.52,.246,None,px,1.16*side,brass)],stone,8)
  pennant(x,3.42,side*1.28,side)
  rosewindow(x,5.7,side*1.09,.555,side)
# voussoirs
for i in range(23):
 a=i*pi/23;b=(i+1)*pi/23
 def arch(t,r,z):return (cos(t)*r,3.52+sin(t)*r,z)
 panel([arch(a,2.515,-1),arch(a,2.515,1),arch(b,2.515,1),arch(b,2.515,-1)],sand)
 for s in (-1,1):
  panel([arch(a,2.515,s),arch(b,2.515,s),(cos(b)*2.515,7,s),(cos(a)*2.515,7,s)],stone)
  panel([arch(a+.004,2.5,s*1.033),arch(b-.004,2.5,s*1.033),arch(b-.004,3,s*1.033),arch(a+.004,3,s*1.033)],(sand,stone,sand)[i%3])
for s in (-1,1):
 for r,w,c in [(2.51,.06,stone),(2.64,.048,gold),(3,.083,slate),(3.12,.045,gold)]:
  tube([arch(i*pi/48,r,s*1.073) for i in range(49)],w,c)
 for i in (-1,1):
  panel([(0,6.81,s),(2.59*i,6.81,s),(0,9.17,s)],azure)
  tube([(0,9.2,1.14*s),(2.75*i,6.85,1.14*s)],.141,slate)
  tube([(0,9.24,1.24*s),(2.77*i,6.89,1.24*s)],.06,gold)
  panel([(0,9.2,1.22),(2.79*i,6.87,1.22),(2.79*i,6.87,-1.22),(0,9.2,-1.22)],sky)
 block(0,6.93,s*1.052,5.25,.144,.26,gold)
 rosewindow(0,7.43,1.233*s,1.07,s)
 jewel(0,6.19,1.204*s,.28,.47,gold)
 jewel(0,6.19,1.338*s,.15,.304,glass)
cupola(0,9.12,0,.39)
finish('Gate',(0,0,6))

# The flower market. Its timber frame continues round the corners.
beam,trim,tile,terracotta=0x563449,0x9d6048,0x156483,0xcc5340
block(0,2.4,0,4.62,6.4,4.04,stone)
for h,w,c in [(0,.61,shade),(.33,.17,sand),(.5,.1,trim),(2.95,.22,beam),(3.13,.12,trim),(3.25,.13,sand),(5.48,.22,beam)]:
 block(0,h,0,4.88,w,4.28,c)
for i in [-1,1]:
 for x in [-2.29,-.84,.84,2.29]:
  block(x,2.74,i*2.07,.16,5.5,.19,beam)
  for h in [.61,2.72,3.43,5.26]:
   block(x,h,i*2.07,.21,.09,.23,brass)
 for z in [-1.95,-.67,.67,1.95]:
  block(i*2.32,2.76,z,.16,5.52,.18,beam)
 for z in [-1.32,0,1.32]:
  for y in [1.68,4.37]:
   block(i*2.33,y,z,.14,1.53,.95,trim)
   block(i*2.41,y,z,.06,1.32,.78,slate)
   block(i*2.46,y,z,.06,1.32,.046,gold)
   block(i*2.46,y+.23,z,.06,.049,.84,gold)
   block(i*2.39,y-.8,z,.36,.104,1.08,sand)
 panel([(-2.43,5.51,2.06*i),(2.43,5.51,2.06*i),(0,8.37,2.06*i)],stone)
 for j in range(10):
  def shingle(q,z):return (i*(1-q)*2.77,5.24+3.28*q,z)
  panel([shingle(q,z) for q,z in [(j/10,-2.45),(j/10,2.45),((j+1)/10,2.45),((j+1)/10,-2.45)]],tile if j%2 else azure)
  tube([shingle(j/10,z) for z in [-2.45,2.45]],.045,sky,5)
 tube([shingle(0,2.46),shingle(1,2.46)],.113,beam)
 tube([shingle(0,2.55),shingle(1,2.55)],.048,gold)
 tube([(2.28*i,4.54,2.17),(1.42*i,5.46,2.17)],.083,beam,5)
 tube([(2.18*i,5.52,2.13),(.35*i,7.64,2.13)],.084,beam,5)
rosewindow(0,6.59,2.134,.82)
for h,w,c in [(6,.55,shade),(7.16,.7,stone),(7.31,.65,beam)]:block(1.58,h,-.88,w,2.3 if h==6 else .16,w,c)
def window(x,y,w):
 for z,a,b,c in [(2.06,w,1.56,beam),(2.12,w-.13,1.44,brass),(2.16,w-.21,1.34,slate)]:
  block(x,y,z,a,b,.07,c)
 for i in [-1,1]:
  for j in [-1,1]:
   block(x+i*(w-.21)*.25,y+.178+j*.327,2.205,(w-.32)*.5,.569 if j<0 else .23,.025,0xffc87b if j<0 else glow)
 for i in [-1,1]:
  tube([(x+i*(w-.21)*.49,y-.18,2.232),(x,y+.134,2.232),(x-i*(w-.21)*.49,y-.18,2.232),(x,y-.51,2.232)],.018,trim,5)
 block(x,y-.82,2.17,w+.24,.122,.44,stone)
def boxflowers(x,y,z):
 block(x,y,z,1.27,.24,.33,trim)
 for dy in [-.1,.11]:block(x,y+dy,z,1.33,.05,.36,brass)
 for j in range(14):
  a=x+(j-6.5)*.085;b=y+.13+.073*sin(j*2.51);d=z+.143*cos(j*3.56)
  ball((a,b,d),(.122,.119,.128),[0x437741,0x74a633,0x33895e][j%3],6,3)
  ball((a,b+.101,d+.064),(.073,)*3,[0xff7961,0xffb941,ivory,0xed3f66][j%4],6,4)
for x in [-1.56,0,1.56]:
 window(x,4.421,1.1 if x else 1.34)
 boxflowers(x,3.56,2.32)
 if x:
  window(x,1.55,1.1)
  boxflowers(x,.72,2.32)
block(0,1.27,2.11,1.42,2.55,.14,beam)
for i in range(7):block((i-3)*.17,1.24,2.21,.16,2.33,.08,trim)
rosewindow(0,1.75,2.26,.46)
ball((.39,1.06,2.32),(.094,)*3,gold)
for j in range(13):
 x=(j-6)*.35;c=terracotta if j%2==0 else ivory
 for l in range(5):
  panel([(x+u,2.978-.54*t**.69,2.12+1.01*t) for u,t in [(-.175,l/5),(.175,l/5),(.175,(l+1)/5),(-.175,(l+1)/5)]],c)
 panel([(x+.175*cos(i*pi/10),2.44-.22*sin(i*pi/10),3.13) for i in range(11)],c)
tube([(-2.34,2.44,3.11),(2.34,2.44,3.11)],.046,brass)
for s in [-1,1]:tube([(s*2.25,1.9,2.14),(s*2.25,2.44,3.11)],.047,beam)
finish('House',(-6,0,4))
