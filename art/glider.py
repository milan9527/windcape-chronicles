"""Tidefeather glider. Model one side in the open pose around the back clasp."""
def glider():
 # A vaulted cross-section keeps the feathers readable along their edges.
 def plume(path,width,colors,arch=.045):
  spine=curve(path,12)
  rows=[]
  for j,p in enumerate(spine):
   t=j/12
   d=spine[min(j+1,12)]-spine[max(j-1,0)]
   side=V((-d.y,d.x,0)).normalized()
   swell=max(.005,sin(pi*t))**.76*(1.17-.45*t)
   row=[]
   for k,r in enumerate((-1,-.88,-.48,-.08,.12,.72,.92,1)):
    pos=p+side*(r*width*swell)+V((0,0,arch*swell*(1-abs(r))))
    row.append(vert(pos,gold if j==12 else colors[k]))
   rows.append(row)
  grid(rows,False)
 def rail(path,w,c):
  tube(curve(path,14),[w*(1-.96*(i/14)**3) for i in range(15)],c,6)
 deep=[navy,silk[0],silk[1],silk[3],silk[2],silk[1],brass,gold]
 white=[gold,silk[2],silk[4],ivory,glow,ivory,gold,brass]
 enamel=[brass,gold,navy,silk[1],silk[2],silk[0],gold,glow]
 # Sweep the long primary feathers around the wrist. Higher rows overlap
 # the previous row on the camera side, with ivory tips along the leading edge.
 for i,(x,y) in enumerate([(1.04,-.76),(1.32,-.57),(1.61,-.37),(1.81,-.14),
                            (1.98,.11),(2.09,.39),(2.17,.72),(2.14,1.03)]):
  z=i*.021-.09
  plume([(.55,.23,z),(.96,.23+i*.028,z+.08),(x-.33,y-.16,z+.11),(x,y,z)],
        .154 if i<6 else .174,white if i in (1,4,6) else deep)
 for i,(x,y) in enumerate([(1.21,-.31),(1.45,-.085),(1.62,.18),(1.78,.46),(1.97,.81)]):
  z=.127+i*.017
  plume([(.51,.215,z),(.92,.21+i*.034,z+.023),(x-.24,y-.105,z+.05),(x,y,z)],
        .136,enamel if i%2==0 else deep,.026)
 rail([(.71,.29,.258),(1.13,.64,.29),(1.74,.44,.23),(2.14,1.03,.079)],.032,gold)
 rail([(.79,.21,.25),(1.23,.49,.29),(1.46,.34,.25),(1.85,.59,.17)],.014,glow)
 for x,y,w in [(1.13,.278,.044),(1.32,.311,.029),(1.51,.351,.019)]:
  jewel(x,y,.285,w,w*1.7,glow)
 finish('Plumes',(0,1.39,.28))
 # The shoulder and compass move as one piece, hiding the folding joint.
 plume([(0,0,.01),(.23,.06,.18),(.62,.48,.32),(1.18,.41,.31)],.165,enamel)
 plume([(.09,.02,.07),(.52,.05,.22),(.63,-.21,.26),(.86,-.54,.19)],.14,white)
 plume([(.21,.084,.14),(.55,.13,.28),(.92,.11,.34),(1.16,-.14,.26)],.132,deep)
 plume([(.32,.09,.19),(.62,.12,.29),(.71,.65,.285),(1.29,.705,.19)],.092,white)
 rail([(0,0,.078),(.46,.04,.287),(.76,.5,.37),(1.39,.57,.285)],.029,gold)
 rail([(.22,.052,.18),(.64,-.16,.42),(.75,.052,.37),(1.13,.19,.32)],.021,gold)
 for r,w,c in [(.161,.017,brass),(.147,.014,gold),(.098,.009,glow)]:
  tube([(.727+r*cos(i*pi/14),.218+r*sin(i*pi/14),.366) for i in range(29)],w,c,6)
 ball((.727,.218,.339),(.15,.15,.052),navy,16,6)
 for i in range(4):
  a=pi*.5*i+.35
  u=V((cos(a),sin(a),0));v=V((-sin(a),cos(a),0))
  p=V((.727,.218,.395))
  grid([[vert(p+u*d+v*s*w,c) for s,c in [(-1,brass),(0,glow),(1,gold)]]
        for d,w in [(.044,.048),(.145,.028),(.239,.001)]],False)
 jewel(.727,.218,.405,.087,.109,gold)
 jewel(.727,.218,.435,.067,.089,silk[4])
 jewel(.716,.24,.468,.019,.031,glow)
 finish('Compass',(0,1.39,.28))
 for name in ('Compass','Plumes'):
  obj=models[name]
  obj.hide_render=True
  mirror=obj.copy();mirror.scale.x=-1;scene.collection.objects.link(mirror)
glider()
