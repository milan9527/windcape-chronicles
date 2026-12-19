'use strict';

// Repeatable excursion. The launch remains available after a missed flight.
const coast=(()=>{
 const spring=at(11,10),summit=at(21,11),shore=at(32,-20);
 let phase='spring',ascending=false,passed=0,engaged=false;
 const back=V();let previousDepth=0;
 const active=()=>stage===5&&!trial&&!inside;
 const route=group(),gates=[],fins=[];
 route.visible=false;
 function beacon(point){
  const g=new Geo();
  g.ring(0,.12,0,1.04,.04,teal,48,pi/2);
  gem(g,0,1.25,0,.23,.54,teal,.23);
  for(let i=0;i<6;i++){
   const a=i*pi/3,x=sin(a),z=cos(a);
   g.rod([.24*x,.52,.24*z],[.52*x,1.16,.52*z],.062,.016,gold);
   gem(g,.52*x,1.25,.52*z,.052,.12,ivory,.052)
  }
  const mesh=g.mesh(route,2);
  mesh.position.copy(point);glow(mesh,0,1.2,0,2.8,teal,.52);
  return mesh
 }
 const start=beacon(spring),lift=beacon(summit);
 for(let n=1;n<=3;n++){
  const g=new Geo();
  g.ring(0,0,0,2.25,.093,teal).ring(0,0,0,2.45,.04,gold);
  for(let i=0;i<8;i++){
   const a=i*pi/4;
   gem(g,2.35*sin(a),2.35*cos(a),0,.123,.26,ivory,.12)
  }
  gates.push(g.mesh(route,2))
 }
 function buildRay(root){
  const g=new Geo();
  g.ball(0,0,0,.59,.31,.86,0x204575,12,7);
  g.ball(0,-.105,.04,.51,.24,.79,0x91eceb,12,6);
  gem(g,0,.26,.31,.195,.18,gold,.37);
  gem(g,0,.33,.35,.115,.15,teal,.24);
  for(const i of [-1,1]){
   g.rod([i*.15,.06,.82],[i*.38,.085,.59],.052,.032,0xff8654);
   g.rod([i*.28,0,.51],[i*.5,.14,1.08],.108,.018,gold);
   const w=new Geo(),fin=group(root,i*.34,0,0);
   const ridge=[i*.62,.19,-.02],tip=[i*1.49,.18,-.58];
   const outline=[[0,0,.54],[i*.74,.08,.29],tip,[i*.83,0,-.53],[i*.57,0,-.84],[0,0,-.62]];
   for(let j=0;j<outline.length;j++)w.tri(ridge,outline[j],outline[(j+1)%outline.length],[0x328ba6,0x55cbd2,0x204575,teal,0x28769f,blue][j]);
   w.rod(outline[0],outline[1],.046,.032,gold);
   w.rod(outline[1],tip,.032,.01,gold);
   w.rod(ridge,tip,.036,.01,teal);
   w.mesh(fin,2);fins.push({fin,i})
  }
  g.mesh(root,2);glow(root,0,.3,.32,1.65,teal,.53)
 }
 enemy(19.25,10,false,buildRay);
 const f=foes.at(-1);
 f.ray=true;f.hp=f.maxhp=3800;f.bar.firstChild.nodeValue='岚翼鳐';
 f.root.visible=f.shadow.visible=f.warning.visible=false;
 function reset(){
  engaged=false;f.warning.visible=false;f.timer=2;f.hp=f.maxhp;f.evadeUntil=f.until=0;f.aura=-1
 }
 function lightning(point){
  const g=new Geo(),path=[[0,0,0],[.36,1.55,.08],[-.18,1.46,0],[.24,3.1,-.25],[0,5,0]];
  for(let i=1;i<path.length;i++)g.rod(path[i-1],path[i],.075,.044,ivory);
  const mesh=g.mesh(scene,2);mesh.position.copy(point);
  glow(mesh,0,1,0,4,teal,.81);
  effects.push({mesh,start:t,d:.23,move:k=>mesh.scale.set(1-k,1,1-k)})
 }
 // Both rings share the same horizontal radius as the hit test on sloping ground.
 const rings=[f.warning,f.warning.children[0]].map(mesh=>{
  const pos=mesh.geometry.attributes.position,base=pos.array.slice();
  return scale=>{
   const center=f.warning.position;
   mesh.scale.set(scale,1,scale);
   for(let i=0;i<pos.count;i++){
    const x=center.x+base[i*3]*scale,z=center.z+base[i*3+2]*scale;
    pos.setY(i,height(x,z)+.16-center.y+base[i*3+1])
   }
   pos.needsUpdate=true;mesh.frustumCulled=false
  }
 });
 function enemyTick(dt){
  const {p,home,root,warning}=f;
  const range=dist(summit);
  if(engaged&&range>=10)reset();
  if(!engaged&&(range<7||f.hp<f.maxhp))engaged=true;
  if(engaged){
   const previous=f.timer;
   f.timer-=dt;
   if(previous>.95&&f.timer<=.95){
    warning.position.copy(at(P.x,P.z,.15));rings[0](1);tone(-4,.26)
   }
   if(f.timer<=.95){
    warning.visible=true;
    rings[1](clamp(1-f.timer/.95,.04,1));
    if(f.timer<=0){
     const danger=dangerAt(f);
     lightning(warning.position);pulse(warning.position,0xff532d,2.8);resolveStrike(f,danger);
     warning.visible=false;f.timer=f.hp<f.maxhp/2?2.25:3.05
    }
   }
  }
  // Patrol a small orbit, bank into pursuit and hold still during the telegraph.
  const angle=t*.74,dx=engaged?P.x-p.x:home.x+1.7*sin(angle)-p.x;
  const dz=engaged?P.z-p.z:home.z+1.4*cos(angle)-p.z;
  const length=hypot(dx,dz);
  if(f.timer>.95&&length>(engaged?2.45:.05)){
   const k=min(1,dt*(engaged?2.15:1.48)/length);
   p.y=solid.moveBody(p,dx*k,dz*k,.56,1.68)
  }
  const turn=atan2(dx,dz)-root.rotation.y;
  root.rotation.y+=atan2(sin(turn),cos(turn))*min(1,dt*6);
  root.position.copy(p);root.position.y+=1.42+.21*sin(t*3)+(warning.visible?.45:0);
  for(const {fin,i} of fins)fin.rotation.z=i*(warning.visible?.61:.34*sin(t*4.7));
  f.shadow.position.copy(p);f.shadow.position.y+=.087;
  f.bar.style.setProperty('--hp',100*f.hp/f.maxhp+'%')
 }
 const target=()=>phase==='spring'?spring:phase==='hunt'?f.p:phase==='lift'?summit:ascending?shore:gates[passed]?.position||shore;
 const destination=()=>({id:'coast',coast:true,name:'逐风渡海',get point(){return target()}});
 function offer(){
  if(!active()||air)return;
  const point=phase==='spring'?spring:phase==='lift'?summit:null;
  if(point&&dist(point)<2.15&&abs(point.y-P.y)<1.6)return phase==='spring'?'唤醒东坡风晶':'乘风飞向东岸'
 }
 function use(){
  action=null;mapPin=destination();
  if(phase==='spring'){
   phase='hunt';reset();f.p.copy(f.home);music(5,9,12);pulse(spring,teal,2);
   notify('逐风渡海 · 前往晴川台寻找岚翼鳐');return
  }
  phase='flight';ascending=true;passed=0;
  face=yaw=atan2(P.x-shore.x,P.z-shore.z);pitch=.26;stamina=100;
  fly=swim=climb=false;air=true;vy=17;dash=0;
  notify('逐风渡海 · 依次穿过三道风环');music(5,9,12,17);pulse(P,teal,3)
 }
 function win(){
  phase='lift';engaged=false;music(8,12,16);notify('风场已开启 · 靠近晴川台风晶')
 }
 function update(){
  if(!active()){
   route.visible=false;
   if(phase==='hunt')reset();
   if(phase==='flight')phase='lift';
   return
  }
  if(phase==='flight'){
   if(!air){
    phase='lift';notify('返回晴川台风晶，可再次起飞')
   }else if(ascending&&(vy<=0||fly)){
    ascending=false;fly=true;music(9,14);
    const distance=dist(shore);
    back.set(P.x-shore.x,0,P.z-shore.z).normalize();
    previousDepth=distance/4;
    gates.forEach((gate,i)=>{
     const k=(i+1)/4;
     gate.position.lerpVectors(P,shore,k);
     gate.position.y=P.y+1-distance*k*1.07/7.9;
     gate.rotation.y=atan2(P.x-shore.x,P.z-shore.z)
    })
   }else if(!ascending){
    const gate=gates[passed];
    if(gate){
     const dx=P.x-gate.position.x,dz=P.z-gate.position.z;
     const depth=dx*back.x+dz*back.z;
     const crossed=previousDepth>0&&depth<=0;
     previousDepth=depth;
     if(crossed&&hypot(dx*back.z-dz*back.x,P.y+1-gate.position.y)<2.25){
      passed++;previousDepth=1;pulse(gate.position,teal,2.4);tone(7+passed*3,.29)
     }
    }
    if(dist(shore)<2.7&&passed===3){
     phase='spring';fly=false;hp=[...hpMax];stamina=100;music(5,9,12,17);
     if(mapPin?.coast)mapPin=null;
     notify('逐风渡海完成 · 全队生命与体力已恢复')
    }
   }
  }
  route.visible=true;
  start.visible=phase==='spring';lift.visible=phase==='lift';
  start.rotation.y=lift.rotation.y=t*1.3;
  gates.forEach((gate,i)=>gate.visible=phase==='flight'&&!ascending&&i>=passed)
 }
 function guide(){
  if(phase==='spring')return '靠近东坡风晶，唤醒风场';
  if(phase==='hunt')return '驱散晴川台的岚翼鳐';
  if(phase==='lift')return '靠近晴川台风晶，乘风起飞';
  return ascending?'升至顶点后自动展翼':passed===3?'飞抵东岸':'穿过风环　'+passed+' / 3'
 }
 return {destination,offer,use,win,update,guide,enemyTick,alive:()=>active()&&phase==='hunt'}
})();
