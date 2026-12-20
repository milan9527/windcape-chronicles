'use strict';
const team=[
 {name:'澜音',element:'风',mark:'wind',hair:0xffe6ae,low:0xb47666,cloth:0x138f95,lil:0x75ffdf,color:'#62ffe1',skill:'回风引',burst:'千叶长歌'},
 {name:'赤翎',element:'火',mark:'fire',hair:0xe74932,low:0x7e2638,cloth:0xb82535,lil:0xff9437,color:'#ff8252',skill:'流焰',burst:'赤羽燎原'},
 {name:'星弥',element:'雷',mark:'bolt',hair:0x9472da,low:0x4d3771,cloth:0x593aab,lil:0xe8b0ff,color:'#dca1ff',skill:'引雷',burst:'星光震荡'}
];
const navy=0x192441,ink=0x11152b,skin=0xffd9c1,cream=0xfffaee,silk=0xffd781;
function gem(g,x,y,z,w,h,c,d=.026){
 g.ball(x,y,z,w,h,d,c,4,2)
}
// Paired hair pins share a single draw call per adventurer.
function pins(head,id,c,q){
 const g=new Geo();
 for(const side of [-1,1]){
  const x=side*.215,z=-.138;
  if(id===2){
   for(let i=0;i<18;i++){
    const p=j=>[x+side*(.04+.065*cos(j*.275-2.19)),.113+.078*sin(j*.275-2.19),z];
    g.rod(p(i),p(i+1),.002+.012*sin(i*pi/18),.002+.012*sin((i+1)*pi/18),silk,6)
   }
   gem(g,x+side*.047,.122,z,.014,.035,q,.012);
   gem(g,x+side*.047,.122,z,.032,.009,cream,.01)
  }else{
   const fire=id===1;
   for(let j=0;j<3;j++){
    let a=.4+j*.43,l=(fire?.195:.147)-j*.024;
    let point=(d,w,h)=>[x+side*(sin(a)*d+cos(a)*w),.048+cos(a)*d-sin(a)*w,z+h];
    let base=point(0,0,0),tip=point(l,0,.082),mid=point(l*.49,0,.009);
    for(let i of [-1,1]){
     let edge=point(l*.48,i*.023,.036);
     g.quad(base,edge,tip,mid,i===1?(fire?q:cream):j%2?q:c,[0,.4,-1]);
     g.rod(edge,tip,.003,.0007,silk,5)
    }
    g.rod(base,mid,.004,.002,silk,5)
   }
  }
  g.ball(x,.043,z,.039,.043,.026,silk);
  gem(g,x,.043,z-.026,.028,.034,c,.015);
  gem(g,x,.051,z-.039,.008,.012,cream,.004);
  for(let j=0;j<5;j++)g.ball(x+side*.021,.028-.017*j,z,.006,.009,.006,j%2?silk:cream,6,3);
  gem(g,x+side*.021,-.073,z,.015,.034,q,.012);
  gem(g,x+side*.021,-.11,z,.007,.012,silk,.006)
 }
 g.mesh(head,2)
}
// Each pair of pendants has independent inertia. The shoulder pieces follow the arm bones.
function regalia(head,arms,id,c,q,locks){
 for(const {i,arm} of arms){
  const shoulder=new Geo(),lock=group(head,i*.194,-.071,-.133),g=new Geo();
  locks.push({lock,i});
  shoulder.lathe(0,0,0,[[.006,.106,.107,0,0,silk],[.021,.109,.111,0,0,navy],
   [.049,.095,.101,0,0,c],[.081,.069,.078,0,0,silk],[.089,.047,.056],[.092,0]],c,18);
  for(let j=-2;j<=2;j++){
   const a=.56*j,x=i*cos(a),z=sin(a),d=.102+.016*(2-abs(j)),h=.074+.017*(2-abs(j));
   const A=[x*.078,.054,z*.078],B=[x*.114+z*.028,.007,z*.114-x*.028],
    C=[x*d,-h,z*d],D=[x*.114-z*.028,.007,z*.114+x*.028];
   shoulder.quad(A,B,C,D,j%2?navy:c,[x,.24,z]);
   for(const p of [B,D])shoulder.rod(p,C,.004,.0018,silk,5);
   gem(shoulder,x*.121,-.005,z*.121,.009,.018,j%2?silk:q,.01)
  }
  if(id===0)shoulder.mesh(arm,2);
  // Suspend a fine linked pendant from each pin. The baked sculpt supplies the hair.
  const length=[.217,.161,.245][id];
  let prev=[i*.031,.009,-.033];
  for(let j=1;j<=8;j++){
   const f=j/8,pt=[i*(.031-.019*sin(f*2.3)),-length*f,-.033-.026*sin(f*1.9)];
   g.rod(prev,pt,.0017,.0017,silk,5);
   if(j%2===0)g.ball(...pt,.005,.006,.005,j===8?gold:cream,7,4);
   prev=pt
  }
  const [u,v,d]=prev;
  gem(g,u,v-.027,d,.015,.029,gold,.009);
  gem(g,u,v-.027,d-.005,.011,.023,c,.008);
  gem(g,u,v-.027,d-.009,.006,.016,q,.006);
  gem(g,u,v-.063,d,.004,.012,silk,.005);
  g.mesh(lock,2)
 }
}
function actor(id){
 const {cloth:c,lil:q}=team[id]||team[0],root=group(),bones=[],body=joint(root),spine=joint(body,0,1,0),head=joint(spine,0,.59,0),arms=[],legs=[],tails=[];
 function joint(parent,x=0,y=0,z=0){
  const b=new T.Bone();bones.push(b);parent.add(b);b.position.set(x,y,z);return b
 }
 function chain(base,step){
  base.step=step;
  base.mid=joint(base,0,-step,0);base.tip=joint(base.mid,0,-step,0)
 }
 asset('Tunic',body,id);
 const mask=asset('Face',head,id);
 mask.material=complexion(id);
 const {focus:expression,voice,mood}=mask.material.uniforms;
 asset('Hair',head,id);
 if(id===0)asset('Crown',head,id);
 for(let i of [-1,1]){
  let leg=joint(body,.102*i,.866,0),shin=joint(leg,0,-.42,0),ankle=joint(shin,0,-.333,0);legs.push({i,leg,shin,ankle});
  let arm=joint(spine,.222*i,.349,0),elbow=joint(arm,0,-.268,0);arms.push({i,arm,elbow});
  let flap=joint(spine,.073*i,.33,.129);tails.push({i,flap});
  for(let [n,p] of [['Thigh',leg],['Boot',shin],['Shoe',ankle],['Sleeve',arm],['Glove',elbow]])asset(n,p,id).scale.x=i;
  const length=[1,.7,1.07,.89,.61,.73,.53][id];
  if(id!==1)asset('Mantle',flap,id).scale.set(i,length,1);
  chain(flap,.365*length)
 }
 let tail=joint(head,0,.038,.209);
 if(id===2){
  for(let i of [-1,1]){
   let braid=asset('Pony',tail,id);
   braid.position.set(i*.169,.04,-.058);
   braid.scale.set(.65,1.22,.74);
   braid.rotation.z=i*.21
  }
 }else if(id!==1)asset('Pony',tail,id).scale.y=[.77,.61,1,.39,.62,.85,.34][id];

 chain(tail,.204*[.77,.94,1.22,.39,.62,.85,.34][id]);
 if(!outfits.has(id))decorate(()=>wardrobe(id,head,spine,body,arms,legs,tails,tail));
 const skin=bindOutfit(id,root,bones,legs,spine);
 const wings=group(spine,0,.26,.245);
 wings.visible=false;
 wings.dye=id;
 const locks=[];if(id<3)decorate(()=>{pins(head,id,c,q);regalia(head,arms,id,c,q,locks)});
 return {id,locks,root,body,spine,skin,voice,expression,mood,arms,legs,head,tail,tails,wings}
}
// Fold at the shoulder first, then extend the primaries around the compass.
// Instantiate only for a flying character. Both sides share the dyed buffers.
function glidePose(wings,t,fly,bank,dt,reset){
 const travel=wings.travel=reset?Number(fly):clamp((wings.travel||0)+dt*(fly?3.9:-5.5));
 wings.visible=travel>0;
 if(!wings.visible)return 0;
 if(!wings.sides)wings.sides=[-1,1].map(side=>{
  const shoulder=group(wings);
  shoulder.scale.x=side;
  asset('Compass',shoulder,wings.dye);
  const wrist=group(shoulder,.727,.218,.18);
  asset('Plumes',wrist,wings.dye).position.copy(wrist.position).negate();
  return {side,shoulder,wrist}
 });
 const smooth=u=>u*u*(3-2*u);
 const open=smooth(travel),fan=smooth(clamp((travel-.16)/.84));
 wings.rotation.x=.49+.042*sin(t*2.8);
 wings.scale.setScalar(.19+.69*open);
 for(const {side,shoulder,wrist} of wings.sides){
  shoulder.rotation.y=-1.14*side*(1-open)+.078*side*bank;
  shoulder.rotation.z=side*(-.8*(1-open)+.046*sin(t*3.3))+.11*bank;
  wrist.rotation.z=-1.23*(1-fan)+.072*sin(t*3.3-.84)+.15*side*bank;
  wrist.rotation.y=-.46*(1-fan)+.073*cos(t*3.3-.53)
 }
 return open
}
// Only the active explorer and the gallery start gestures. Cutscenes own their poses.
const gestures=[
 {duration:3.1,focus:.08,hair:1.14,cloth:1.29},
 {duration:1.9,focus:.84,hair:.78,cloth:.87},
 {duration:2.6,focus:.23,hair:.95,cloth:1.06}
];
function gestureWeight(model,dt,resting,reset){
 const style=gestures[model.id];
 if(!style)return 0;
 if(reset)model.gesture=model.rest=0;
 model.rest=resting?(model.rest||0)+dt:0;
 const delay=model.preview?.32:4.2;
 const phase=Math.max(0,model.rest-delay)%(style.duration+(model.preview?2.7:7));
 const w=clamp(phase/style.duration);
 if(resting||reset)model.beat=w;
 // Smoothly release a gesture if movement interrupts it.
 model.gesture=resting?sin(pi*w)**2:(model.gesture||0)*Math.exp(-dt*17);
 return model.gesture
}
function pose(model,t,walk,jump,fly,hit,climb,speed=null){
 let {body,arms,legs,head,tail,tails,wings}=model;
 const elapsed=t-model.lastPose,reset=!(elapsed>=0&&elapsed<.22);
 const dt=reset?0:elapsed,blend=reset?1:1-Math.exp(-dt*17);
 // Use distance after collision resolution. Town residents pass a gait weight.
 const target=speed===null?walk:clamp(speed/5.36);
 model.gait=mix(model.gait||0,target,blend);
 walk=model.gait;
 // Bank from locomotion yaw only. An attack twists the torso independently.
 const facing=model.root.rotation.y,delta=facing-model.facing;
 const bank=dt&&speed!==null?clamp(atan2(sin(delta),cos(delta))/(dt*6),-1,1)*walk:0;
 model.facing=facing;
 model.bank=mix(model.bank||0,bank,blend);
 const glide=glidePose(wings,t,fly,model.bank,dt,reset);
 walk*=1-glide;
 const vertical=dt?(model.root.position.y-model.lastHeight)/dt:0;
 if(reset)model.impact=0;
 else if(model.airborne&&!jump)model.impact=clamp(-model.fall/9);
 else model.impact*=Math.exp(-dt*10);
 model.airborne=jump;model.fall=vertical;
 model.landing=mix(model.landing||0,model.impact,blend);
 model.airWeight=mix(model.airWeight||0,jump?1:0,blend);
 model.rise=mix(model.rise||0,clamp(vertical/7,-1,1),blend);
 // One half cycle per step. In stance, d(forward)/d(distance) = -1.
 const previous=model.phase||0;
 const length=.54+.76*walk+.22*clamp((speed-5.36)/3.44);
 const advance=dt*(speed===null?9:min(19.2,speed*pi/length));
 const phase=model.phase=(previous+advance)%tau;
 const contact=.64;
 model.touchdown=!jump&&Math.floor((previous+contact)/pi)!==Math.floor((previous+advance+contact)/pi);
 const stride=sin(phase)*walk,cast=sin(hit*pi);
 const style=gestures[model.id];
 const resting=(speed!==null||model.preview)&&!jump&&!fly&&!climb&&!hit&&walk<.02&&model.landing<.02;
 const motion=gestureWeight(model,dt,resting,reset)*(1-cast)*(1-glide);
 model.expression.value=mix(model.expression.value,clamp(.45*walk+.94*cast+motion*(style?.focus||0)),blend);
 let low=0;
 const p=model.root.position,sn=sin(facing),cs=cos(facing);
 for(const foot of legs){
  const u=phase-(foot.i>0?pi:0),angle=atan2(sin(u),cos(u)),q=abs(angle)-contact;
  // Match the stance tangent at toe-off and ease into the return arc.
  const arc=q<=0?abs(angle):q<.28?contact+q*(1-q/.56):
    (contact+.14)*cos((q-.28)*pi/(2*(pi-contact-.28)));
  const step=speed===null?.34*walk:length/pi*clamp(walk*4);
  foot.forward=-Math.sign(angle)*arc*step;
  foot.swing=sin(.5*pi*max(0,q)/(pi-contact))**2*walk;
  let rise=0,pitch=0;
  if(speed!==null&&!jump){
   const x=foot.i*.13,z=-foot.forward;
   const floor=offset=>solid.floorAt(p.x+x*cs+(z+offset)*sn,p.z-x*sn+(z+offset)*cs,p.y)-p.y;
   const toe=floor(-.16),heel=floor(.07);
   rise=clamp(mix(heel,toe,.07/.23),-.14,.14);
   pitch=clamp(atan2(toe-heel,.23),-.42,.42)
  }
  foot.pitch=mix(foot.pitch||0,pitch,blend);
  foot.rise=mix(foot.rise||0,rise,blend);low=min(low,foot.rise)
 }
 const hip=.835+.005*sin(t*2.6)+low-walk*(.075+.022*sin(phase)**2)-cast*.038-.17*model.landing;
 body.rotation.x=mix(climb?-.22:-walk*.16-.29*model.landing,-.64,glide);
 const backhand=model.combo===2,finish=model.combo===3;
 const attackYaw=cast*(backhand?1.07:finish?-.55:-1.16);
 body.rotation.y=.8*attackYaw;
 model.spine.rotation.set(.022*sin(t*2.8)+.05*walk,.106*stride+.2*attackYaw,.033*stride+.014*sin(t*1.4)+.19*model.bank);
 body.position.set(0,hip-.866*cos(body.rotation.x),-.866*sin(body.rotation.x));
 head.rotation.y=.093*sin(t*1.52)-.077*stride+.21*model.bank;
 head.rotation.x=-body.rotation.x*.57-.58*model.spine.rotation.x;
 head.rotation.z=-.52*model.spine.rotation.z;
 if(model.id===0){
  model.spine.rotation.z+=motion*.085;
  head.rotation.z+=motion*.13;
  head.rotation.y+=motion*.31*sin(tau*model.beat);
  head.rotation.x+=motion*.16
 }else if(model.id===1){
  model.spine.rotation.y-=motion*.27;
  head.rotation.y+=motion*.20;
  head.rotation.x+=motion*(.08+.24*sin(tau*model.beat))
 }else if(model.id===2){
  model.spine.rotation.z-=motion*.057;
  head.rotation.y+=motion*.31;
  head.rotation.x+=motion*.26;
  head.rotation.z-=motion*.12
 }
 // Angular springs, substepped for slow frames. Reset after off-screen time.
 const yawNow=model.root.rotation.y+body.rotation.y+.67*head.rotation.y;
 const turn=yawNow-model.lastYaw;
 const twist=dt?clamp(atan2(sin(turn),cos(turn))/dt,-9,9):0;
 model.lastPose=t;model.lastYaw=yawNow;
 function swing(part,x,z,k){
  if(reset){part.vx=part.vz=0;part.rotation.set(x,0,z);return}
  for(let left=dt;left>0;left-=1/90){
   const h=min(left,1/90),drag=1.22*k;
   part.vx+=h*((x-part.rotation.x)*k*k-drag*part.vx);
   part.vz+=h*((z-part.rotation.z)*k*k-drag*part.vz);
   part.rotation.x+=part.vx*h;part.rotation.z+=part.vz*h
  }
 }
 const height=model.root.position.y;
 const lift=dt?clamp((height-model.lastHeight)/dt*.034,-.26,.26):0;
 model.lastHeight=height;
 swing(tail,-lift-.14-walk*.53-(fly?.51:jump?.21:0)+.075*cos(t*3)+walk*.09*sin(t*18),
  .128*sin(t*2)+.19*walk*cos(t*9)-.061*twist,12);
 for(let {i,flap} of tails)swing(flap,-lift*.8-.12-walk*.61-.085*sin(t*3+i)-(fly?.55:jump?.25:0),
  i*(.097+.058*cos(t*3+i)+walk*.083)-.039*twist,15)
 // Progressively softer links carry changes of direction to the ends.
 function follow(base,phase,flex){
  const breeze=.069*sin(t*3.5+phase)+.085*walk*cos(t*10+phase);
  swing(base.mid,clamp(-base.vx*.031+breeze-.055*walk,-.32,.24)*flex,
   clamp(-base.vz*.047-.026*twist+breeze,-.28,.28)*flex,10);
  swing(base.tip,clamp(-base.mid.vx*.047+.13*cos(t*3+phase),-.25,.24)*flex,
   clamp(-base.mid.vz*.055+.75*breeze,-.26,.26)*flex,8)
 }
 for(const {lock,i} of model.locks){
  swing(lock,.09+lift*.48+walk*.08+.04*sin(t*3+i)+cast*.14,
   clamp(.047*i+.05*sin(t*2+i)+.024*twist,-.19,.19),17)
 }
 follow(tail,0,style?.hair??1);
 for(const {flap,i} of tails)follow(flap,i,style?.cloth??1.18);
 // Solve thigh and shin lengths in the sagittal plane, aligning each sole to the ground.
 for(let {i,leg,shin,ankle,rise,forward,swing,pitch} of legs){
  leg.rotation.z=i*.044;
  const down=hip-.092-rise-.178*swing;
  const a=.42,b=.333,d=clamp(hypot(down,forward),a-b+.001,a+b-.0001);
  shin.rotation.x=-Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
  leg.rotation.x=atan2(forward,down)+Math.acos(clamp((d*d+a*a-b*b)/(2*a*d),-1,1))-body.rotation.x;
  ankle.rotation.x=-body.rotation.x-leg.rotation.x-shin.rotation.x+pitch*(1-swing)-.24*swing;
  const lift=model.airWeight;
  leg.rotation.x=mix(leg.rotation.x,mix(.32+i*.39+.25*model.rise,.11+i*.18,glide),lift);
  shin.rotation.x=mix(shin.rotation.x,mix(-.71-.22*model.rise,-.46,glide),lift);
  ankle.rotation.x=mix(ankle.rotation.x,-.32,lift)
 }
 for(let {i,arm,elbow} of arms){
  elbow.rotation.x=mix(climb?.54:.16+.58*walk+.08*sin(t*2.6+i)+.38*cast,.08,glide);
  arm.rotation.x=climb?pi*.78+.45*sin(phase)*i:-i*.76*stride-.41*elbow.rotation.x+cast*(finish?2.5:i===(backhand?-1:1)?2.27:-.31);
  arm.rotation.z=i*(mix(.18+.82*model.airWeight+.26*model.landing,1.39+.12*i*model.bank,glide)+.043*sin(t*2.6)+cast*(finish?.83:.37));
  const idle=climb?0:(1-walk)*(1-model.airWeight)*(1-cast);
  if(model.id===0)arm.rotation.z+=i*idle*(.082+.043*sin(t*1.7));
  if(model.id===1&&i===1){
   arm.rotation.z+=idle*.33;arm.rotation.x-=idle*.39;elbow.rotation.x+=idle*1.07;
  }
  if(model.id===2&&i===-1){
   arm.rotation.z-=idle*.18;elbow.rotation.x+=idle*(.72+.11*sin(t*2));
  }
  if(model.id===0){
   arm.rotation.z+=i*motion*(.74+.25*i);
   arm.rotation.x+=motion*.26;
   elbow.rotation.x+=motion*.32
  }else if(model.id===1&&i===1){
   arm.rotation.x+=motion*.94;
   arm.rotation.z+=motion*.22;
   elbow.rotation.x+=motion*.76
  }else if(model.id===2&&i===-1){
   arm.rotation.x+=motion*1.17;
   arm.rotation.z-=motion*.18;
   elbow.rotation.x+=motion*1.21
  }
 }
}
