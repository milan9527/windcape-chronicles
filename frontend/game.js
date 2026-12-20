'use strict';
world();
const at=(x,z,h=0)=>V(x,height(x,z)+h,z),P=at(0,22),dist=(q,p=P)=>hypot(q.x-p.x,q.z-p.z);
const keys={},models=team.map((a,i)=>actor(i)),buddy=decorate(createCompanion),shadow=blob(1.76),hpMax=[3410,3190,3270],ecd=[0,0,0],qcd=[0,0,0];
let hp=[...hpMax],yaw=.153,pitch=.102,zoom=5.05,face=.153,t=0,idx=0,hit=0,vy=0,air=false,fly=false,climb=false,swim=false,stamina=100,dash=0,stage=0,coins=0,fruit=3,mode='',line=0,action=null,joyX=0,joyY=0;
const keeper=at(-4.4,11),chime=at(1,1.3),bell=at(0,-49),chests=[],foes=[],effects=[];
function keeperModel(){
 let g=new Geo(),m=actor(3),r=m.root;
 pose(m,0,0,false,false,0,false);
 g.lathe(0,1.75,0,[[0,.49],[.029,.53,.53,0,0,blue],[.07,.31],[.09,.28,.28,0,0,gold],[.16,.26,.26,0,0,blue],[.38,.11,.11,.053,0,blue],[.42,0,0,.24,0]],gold);
 gem(g,0,1.87,-.27,.059,.096,teal);g.mesh(m.head,2).position.y=-1.59;r.position.copy(keeper);r.rotation.y=pi+.32;return m
}
const keeperActor=keeperModel();
addOutdoorActor(keeperActor);
solid.round('keeper',keeper.x,keeper.z,keeper.y,keeper.y+2,.32);
decorate(initResidents);
function shrine(p,k){
 solid.round('shrine',p.x,p.z,p.y-.3*k,p.y+2.2*k,.91*k);
 let g=new Geo(),r=group();r.position.copy(p);r.scale.setScalar(k);
 const brass=0xb76d30,enamel=0x184562;
 const trim=(geo,rows)=>geo.lathe(0,0,0,rows.map(([h,r,c])=>[h,r,r,0,0,c]),gold,32);
 trim(g,[[-.3,.91,blue],[.04,.91],[.08,.86,ivory],[.145,.86,brass],[.18,.76],[.2,.69,blue],[.265,.69],[.29,.715,ivory],[.325,.625],[.325,0]]);
 for(const i of [-1,1]){
  g.rod([.49*i,.27,0],[.7*i,.92,0],.102,.026,brass);
  g.rod([.49*i,.27,.052],[.7*i,.92,.026],.088,.02,gold);
  gem(g,.536*i,.42,.13,.057,.12,teal);
 }
 g.mesh(r,2);
 const a=new Geo();a.ring(0,0,0,.76,.04,gold);
 a.ring(0,0,.005,.714,.012,brass);
 trim(a,[[-.24,.264,enamel],[-.368,.356,brass],[-.368,.404],[-.326,.407,ivory],[-.308,.384,enamel],[-.246,.35],[-.226,.356,brass],[-.204,.321],[-.145,.289],[-.03,.25],[.12,.237,enamel],[.147,.25],[.169,.247,brass],[.186,.223],[.233,.205],[.287,.13,enamel],[.302,.093],[.33,.095],[.36,0]]);
 for(let j=0;j<12;j++){
  const pt=(h,r,d=0)=>[r*sin(j*pi/6+d),h,r*cos(j*pi/6+d)];
  for(let d of [-.184,.184])a.quad(pt(.096,.244),pt(-.024,.259,d),pt(-.143,.295),pt(-.024,.259),enamel);
  a.ball(...pt(-.026,.259),.023,.036,.023,j%2?ivory:teal,5,4);
  a.ball(...pt(-.277,.374),.013,.017,.013,gold,5,3)
 }
 gem(a,0,-.48,0,.106,.18,teal,.106);gem(a,0,.52,0,.08,.17,gold);
 let m=a.mesh(r,2);glow(m,0,0,0,2,0x44ffff,.56);return m
}
let bells=[shrine(chime,1),shrine(bell,1.85)];
for(let [x,z,name] of [
 [-8.6,18,'西坡'],[8,9,'东坡'],[-24,-9,'鸣风崖'],[24,9,'晴川台'],
 [-1.43,-25,'港口'],[-15,30,'南丘'],[1,-64,'钟楼后院'],[32,-20,'东岸']
]){
 let p=at(x,z),g=new Geo();
 g.box(0,.31,0,1.02,.51,.68,0x482231);
 for(let i=0;i<3;i++)g.box(0,.16+i*.13,0,1.027,.119,.694,[0x773d29,0x924933,0xa85935][i]);
 for(let i=0;i<8;i++){
  const v=(j,x,r=.35)=>[x,.518+r*.66*sin(j*pi/8),r*cos(j*pi/8)];
  g.quad(v(i,-.51),v(i,.51),v(i+1,.51),v(i+1,-.51),i%2?0xae5931:0x924933);
  for(let k of [-1,1]){
   g.tri(v(i,k*.51),v(i+1,k*.51),[k*.51,.518,0],wood);
   g.quad(v(i,k*.368,.364),v(i,k*.454,.364),v(i+1,k*.454,.364),v(i+1,k*.368,.364),gold)
  }
 }
 g.box(0,.52,0,1.06,.055,.73,gold);g.box(0,.069,0,1.08,.09,.73,blue);
 for(let i of [-1,1]){
  g.box(.41*i,.306,0,.087,.459,.723,gold);
  for(let h of [.13,.46])g.ball(.41*i,h,.362,.023,.023,.014,blue,6,3)
 }
 g.box(0,.46,.37,.21,.19,.046,blue);
 gem(g,0,.46,.398,.094,.116,gold);gem(g,0,.46,.443,.052,.071,teal);let mesh=g.mesh(scene,2);mesh.position.copy(p);glow(mesh,0,.74,0,1.6,0xffcd33,.85);
 const chest={x,z,name,mesh,taken:false};chests.push(chest);
 solid.box('chest',x,z,p.y,p.y+.8,1.08,.78).enabled=()=>!chest.taken
}
function enemy(x,z,boss,build=null){
 let root=group(),g=new Geo(),size=boss?1.83:.97;
 if(build)build(root);else{
 g.ball(0,0,0,.67,.72,.57,0x3d2667,9,6);
 g.ball(0,.02,.19,.62,.57,.46,0x171b40,9,6);
 for(let i of [-1,1]){
 g.rod([i*.49,.26,0],[i*.72,.96,0],.18,.01,0xc589ef);
 g.rod([i*.085,-.046,.646],[i*.38,.089,.562],.079,.036,0xff477e);
 gem(g,i*.79,0,.04,.154,.45,0x9752bb,.17);
 if(boss)g.rod([i*.69,.06,-.03],[i*1.21,.59,-.28],.179,.015,0xff9d54)
 }
 gem(g,0,.51,.5,.115,.24,0xffaa65);g.ring(0,0,0,.92,.042,0xda79fc,32,1.14);
 g.mesh(root,2);root.scale.setScalar(size);glow(root,0,0,.62,1.76,0xff2277,.57);
 }
 let p=at(x,z),bar=document.createElement('div');bar.className='enemy';$('labels').append(bar);
 bar.innerHTML=(boss?'寂潮之灵':'噬音灵')+'<i></i>';let maxhp=boss?6300:1380;
 let warning=boss?tideMarker():new Geo().ring(0,0,0,2.8,.12,0xff472b,56,pi/2).mesh();
 if(!boss)new Geo().ring(0,.018,0,2.8,.084,0xffcf57,56,pi/2).mesh(warning,2);
 const foe={p,home:p.clone(),root,bar,boss,hp:maxhp,maxhp,size,timer:2,warning,shadow:blob(2.8*size),aura:-1,until:0};
 if(boss)crown(foe);
 foes.push(foe);solid.follow("foe",p,size*.55,size*1.91,()=>alive(foe))
}
enemy(-2.5,2,false);enemy(3.5,3,false);enemy(0,-43,true);
let trial=null,buffered=null;
function alive(f){if(f.ray)return f.hp>0&&coast.alive();return f.hp>0&&(trial?!!f.trial:!f.trial&&stage===(f.boss?3:1))}
function nearest(range=Infinity){
 let found=null;
 for(let f of foes)if(alive(f)&&dist(f.p)<range){range=dist(f.p);found=f}
 return found
}
function goal(){
 if(trial)return challenger.p;
 if(stage===5)return treasureGoal();
 return [keeper,nearest()?.p,chime,foes[2].p,bell][stage]
}
const tasks=['与守钟人阿禾交谈','驱散桥头的噬音灵','唤醒桥头的引潮铃','穿过白石桥，驱散寂潮之灵','在城中敲响潮音钟','寻找散落在群岛的宝箱'];
function advance(){
 action=null;stage++;music(0,5,9,12);notify(stage===5?'旅程完成  ·  获得 500 枚潮币':tasks[stage]);if(stage===5)coins+=500;progress.save()
}
function select(i){
 clearCombo();models[i].combo=0;
 idx=i;let a=team[i];models.forEach((m,j)=>{m.root.visible=i===j;$('party').children[j].classList.toggle('active',i===j)});
 $('actions').style.setProperty('--c',a.color);
 for(let b of ['e','q']){
 $(b).innerHTML=icon(b==='q'?'burst':a.mark)+'<b></b><kbd>'+b.toUpperCase()+'</kbd>';
 $(b).title=(b==='q'?a.burst:a.skill)+' ('+b.toUpperCase()+')'
 }
}
function pulse(p,c,r,d=.58){
 let g=new Geo();g.ring(0,.22,0,1,.024,c,52,pi/2);g.ring(0,.24,0,.84,.01,c,52,pi/2);
 for(let k=0;k<18;k++){let a=k*tau/18;gem(g,.9*cos(a),rand(.05,.63),.9*sin(a),.02,rand(.05,.16),c,.02)}
 let mesh=g.mesh(scene,2);mesh.position.copy(p);effects.push({mesh,d,start:t,move:f=>mesh.scale.set(.05+r*f,1.2*(1-f),.05+r*f)})
}
let comboStep=0,comboUntil=0;
function clearCombo(){
 comboStep=comboUntil=0;buffered=null
}
function crescent(step,color){
 const g=new Geo(),finish=step===3,dir=step===2?-1:1;
 for(const side of finish?[1,-1]:[dir]){
  function edge(k,w){
   const a=(k-.5)*2.78*side,r=(finish?1.43:1.12)+w*sin(pi*k);
   return [sin(a)*r,.51*sin(a)*side-.12*cos(a),-cos(a)*r]
  }
  for(let j=0;j<24;j++){
   const u=j/24,v=(j+1)/24;
   for(const [lo,hi,c] of [[0,.13,color],[.13,.156,cream]]){
    g.quad(edge(u,lo),edge(v,lo),edge(v,hi),edge(u,hi),c,[0,1,0])
   }
   if(j%4===2)gem(g,...edge(u,.26),.023,.074,color)
  }
 }
 const mesh=g.mesh(scene,2);mesh.position.copy(P);mesh.position.y+=1.16;
 const startYaw=face;
 effects.push({mesh,d:.31,start:t,move:f=>{
  mesh.rotation.y=startYaw+dir*(.64-f*1.55);
  mesh.scale.setScalar(.69+.41*f);
  mesh.scale.y*=1-f*f;
  mesh.position.y=P.y+1+f*.42
 }})
}
function cast(type){
 if(inside)return;
 if(swim||climb)return;
 if(hit>0){if(type!=='j'||(hit<.17&&!buffered))buffered={type,until:t+.4};return}
 let a=team[idx],e=type==='e',q=type==='q',range=q?13:e?11:8,f=nearest(range);
 if((q&&qcd[idx]>0)||(e&&ecd[idx]>0))return;
 if(type==='j'){
  comboStep=t<comboUntil?comboStep%3+1:1;comboUntil=t+.86
 }else clearCombo();
 models[idx].combo=comboStep;
 if(q){qcd[idx]=14;music(0,7,12,16);notify(a.burst)}
 else if(e){ecd[idx]=4;music(3,10)}
 else {gameAudio.swoosh();tone(5+idx*3+[0,0,4,7][comboStep],.29)}
 hit=.36;
 if(f)face=atan2(P.x-f.p.x,P.z-f.p.z);
 if(comboStep)crescent(comboStep,a.lil);
 const pos=f?f.p:at(P.x-sin(face)*5,P.z-cos(face)*5),origin=P.clone().add(V(0,1.2,0)),end=pos.clone().add(V(0,1,0));
 let g=new Geo();g.ball(0,0,0,.15,.16,.15,a.lil);let mesh=g.mesh(scene,2);
 glow(mesh,0,0,0,q?4:2,a.lil);effects.push({mesh,d:.24,start:t,move:k=>{mesh.position.lerpVectors(origin,end,k);mesh.position.y+=sin(k*pi)*.7}});
 if(q||e)pulse(P,a.lil,q?10:3);
 if(q&&idx===0)hp=hp.map((h,i)=>min(hpMax[i],h+770));
 let who=idx;
 for(let m of foes){
 if(!alive(m)||(m.ray&&dist(m.home)>10)||!(q?dist(m.p)<range:e?dist(m.p,pos)<(idx===2?8:5):m===f))continue;
 let reaction=m.until>t&&m.aura!==who,bonus=reaction?450:0;
 let value=(q?1250:e?540:[0,146,168,228][comboStep])+(idx===1?62:0)+bonus;
 let text=reaction?['','焰旋 ','风雷 ','爆鸣 '][who+m.aura]:'';
 if(comboStep===3)text='终奏 '+text;
 if(m.boss){
  m.flinch=1;
  if(m.stun>0)value=Math.round(value*1.5);
  else if(value<m.hp&&(reaction||comboStep===3))resonance(m)
 }
 m.aura=who;m.until=t+5;m.hp-=value;
 gameAudio.hit();damage(m.root.position.clone().add(V(0,1,0)),text+value,a.color);pulse(m.p,a.lil,m.hp<=0?3:e?1.7:.94);
 if(m.hp<=0){if(m.ray){coast.win();continue}if(m.trial)return finishTrial(true);coins+=m.boss?290:60;fruit++;music(8,12)}
 }
 if((stage===1||stage===3)&&!nearest())advance()
}
function resolveStrike(f,danger){
 if(f.evadeUntil>0&&f.evadeUntil>=t){
  f.evadeUntil=0;ecd[idx]=0;music(7,12);notify('完美闪避 · 元素技就绪');pulse(P,team[idx].lil,2.1);
  if(f.boss){if(f.trial)trial.dodges++;resonance(f)}
 }else if(danger&&dash<=0){
 if(f.trial)trial.hits++;
 hp[idx]=max(0,hp[idx]-(f.boss?660:280));tone(-16,.37);$('flash').style.opacity=1;setTimeout(()=>$('flash').style.opacity=0,170);
 if(hp[idx]<=0){
 let j=hp.findIndex(h=>h>0);if(j>=0){select(j);notify('队友接替出战')}
 else if(trial)return finishTrial(false);
 else{hp=[...hpMax];teleport(0,22);notify('全队已在落花坡复苏')}
 }
 }
}
function updateEnemies(dt){
 for(let f of foes){
 let {root,bar,p,boss,size,warning}=f;
 root.visible=f.shadow.visible=alive(f);bar.hidden=true;warning.visible=false;
 if(!alive(f)){bar.hidden=true;continue}
 if(f.ray){coast.enemyTick(dt);continue}
 let d=dist(p),r=2.8;
 if(boss&&(d<14||f.trial||f.move)){
  updateTide(f,dt,d);
  if(!alive(f))return
 }else if(d<14){
 if(d>r*.68&&f.timer>.8&&dist(f.home)<15){
 let step=min(dt*1.72,d)/d;p.y=solid.moveBody(p,(P.x-p.x)*step,(P.z-p.z)*step,size*.56,size*1.68)
 }
 const previous=f.timer;
 if(d<r||f.timer<=.8)f.timer-=dt;
 if(previous>=.8&&f.timer<.8)tone(-5,.18);
 if(f.timer<.8){
 warning.visible=true;warning.position.copy(p);warning.position.y+=.19;
 warning.children[0].scale.setScalar(clamp(1-f.timer/.8,.05,1));
 if(f.timer<=0){
 warning.visible=false;
 f.timer=2.67;pulse(p,0xff4825,r);
 resolveStrike(f,d<r&&P.y<p.y+1.9);
 }
 }
 }else{if(boss)resetTide(f);else f.timer=1.9;let k=min(1,dt*2);p.y=solid.moveBody(p,(f.home.x-p.x)*k,(f.home.z-p.z)*k,size*.56,size*1.68)}
 root.position.copy(p);root.position.y+=size*(1.04+.17*sin(t*3+p.x));root.rotation.y=atan2(P.x-p.x,P.z-p.z);
 if(boss)poseTide(f,dt);
 f.shadow.position.copy(p);f.shadow.position.y+=.087;
 bar.style.setProperty('--hp',100*f.hp/f.maxhp+'%')
 }
}
let storedCamera=null,poseIndex=0;
const moods=['自然','欢笑','惊讶','眨眼'];
function changeMood(index=(poseIndex+1)%moods.length){
 poseIndex=index;
 for(const model of models)model.mood.value.set(+(index===1),+(index===2),+(index===3))
}
function portrait(){
 buddy.turned=false;
 if(storedCamera){[yaw,pitch,zoom]=storedCamera;storedCamera=null;changeMood(0)}
 else{storedCamera=[yaw,pitch,zoom];yaw=face+pi+.18;pitch=.072;zoom=.96*max(1,1.64/camera.aspect)}
 document.body.classList.toggle('portrait',!!storedCamera)
}
function teleport(x,z){
 draw.nextMap=0;
 clearCombo();hit=0;
 if(inside)leaveShop();
 if(storedCamera)portrait();
 P.copy(at(x,z));if(trial)P.y=tideFloor;solid.recover(P);air=fly=climb=swim=false;vy=0;stamina=100;yaw=face=0;pitch=.19;music(0,7,14);pulse(P,teal,2)
}
function move(dt){
 yaw+=((keys.arrowleft?1:0)-(keys.arrowright?1:0))*dt*1.8;
 pitch=clamp(pitch+((keys.arrowdown?1:0)-(keys.arrowup?1:0))*dt,-.38,1.09);
 let dx=(keys.d?1:0)-(keys.a?1:0)+joyX,dz=(keys.s?1:0)-(keys.w?1:0)+joyY,amount=min(1,hypot(dx,dz));
 if(storedCamera&&amount)portrait();
 let dir=yaw+atan2(-dx,-dz);
 hit=max(0,hit-dt);dash=max(0,dash-dt);
 for(let i=0;i<3;i++){ecd[i]=max(0,ecd[i]-dt);qcd[i]=max(0,qcd[i]-dt)}
 if(amount&&hit<.17)face+=atan2(sin(dir-face),cos(dir-face))*min(1,dt*18);
 let run=!inside&&keys.shift&&amount&&!air&&stamina>0&&!swim,speed=inside?2.42:dash>0?12:fly?7.9:swim?3.2:run?8.8:5.36;
 if(dash>0&&!amount||fly&&!amount){dir=face;amount=1}
 let wasAir=air,step=dt*speed*amount,x=P.x,z=P.z,h=solid.moveBody(P,-step*sin(dir),-step*cos(dir));
 climb=!air&&step>0&&h-P.y>step*.88;
 if(climb){let k=stamina>0?.44:0;P.x=x;P.z=z;h=solid.moveBody(P,-step*sin(dir)*k,-step*cos(dir)*k)}
 if(h>P.y+max(.68,step*2.7)&&air){P.x=x;P.z=z;h=solid.floorAt(x,z,P.y)}
 if(!air&&P.y-h>max(.33,step*1.25))air=true;
 if(air){
 vy=fly?-1.07:vy-17*dt;
 if(vy>0&&P.y+vy*dt>solid.ceiling(P)){P.y=solid.ceiling(P);vy=0}
 else P.y+=vy*dt;
 if(P.y<=h){P.y=h;air=fly=false;vy=0}
 }else P.y=h;
 swim=!air&&P.y<-.15;
 const deck=P.y>=2.11&&P.z<2&&P.z>-44&&abs(P.x)<2.72;
 const surface=inside?'wood':air?'air':swim?'water':deck||trial?'stone':'earth';
 stamina=clamp(stamina+dt*(fly?-10:climb?-12:run?-15:dash>0?0:19),0,100);
 if(stamina===0)fly=false;
 let m=models[idx];m.root.position.copy(P);m.root.position.y-=swim?.55:0;m.root.rotation.y=face;
 pose(m,t,amount,air,fly,hit/.36,climb,dt?hypot(P.x-x,P.z-z)/dt:0);
 gameAudio.move(m.touchdown,surface,P,fly,wasAir&&!air,yaw,cascades);
 shadow.position.copy(P);shadow.position.y=max(.047,h+.075);shadow.visible=!swim;shadow.material.opacity=highQuality?.36:.65;
 shadow.rotation.x=trial?-pi/2:-pi/2-atan2(height(P.x,P.z+.2)-height(P.x,P.z-.2),.4);
 buddy.follow(P,face,t,dt,m.gait,!!storedCamera)
}
let arm=Infinity,armTime=-1,armOrigin=V(0,0,0);
let battleView=0;
function positionCamera(){
 const blend=storedCamera||inside||mode==='photo'?0:battleView*clamp((zoom-1)/3);
 const distance=zoom+blend*1.6,angle=pitch+blend*.19*clamp((1.09-pitch)/.4);
 const nearBox=inside&&!storedCamera?clamp((2.5-hypot(P.x-roomX-boxX,P.z-boxZ))/1.1):0;
 const a=distance*cos(angle),shift=inside&&!storedCamera?min(.87+nearBox*.68,distance*(.44+.25*nearBox)):0;
 const dx=a*sin(yaw)+shift*cos(yaw),dy=distance*sin(angle),dz=a*cos(yaw)-shift*sin(yaw);
 const lift=inside?(storedCamera?.04:.22+.34*nearBox):mix(.04,.6,clamp((distance-1)/4));
 const eye=P.y+1.5,top=eye+max(0,lift*solid.sweep(P.x,eye,P.z,0,lift,0)-.002);
 const reach=y=>distance*solid.sweep(P.x,y,P.z,dx,dy,dz);
 if(armOrigin.distanceToSquared(P)>4)arm=Infinity;
 armOrigin.copy(P);
 const limit=min(reach(top),arm+max(0,t-armTime)*8);
 const y=mix(eye,top,clamp((limit-.65)/2));
 arm=y===top?limit:min(limit,reach(y));armTime=t;
 const k=arm/distance;
 camera.position.set(P.x+k*dx,y+k*dy,P.z+k*dz);
 // Share the portrait frame between the traveller and the companion.
 const aim=storedCamera?-.21*cos(yaw-face):nearBox*.16;
 camera.rotation.set(-angle,yaw+aim,0,'YXZ');camera.updateMatrixWorld();
 models[idx].root.visible=arm>.48;
 buddy.visible=camera.position.distanceToSquared(buddy.position)>.24&&solid.sweep(P.x,eye,P.z,buddy.position.x-P.x,buddy.position.y-eye,buddy.position.z-P.z,.1)===1;
 uniforms.focus.value.copy(P);uniforms.focus.value.y+=1.45
}
function hudText(el,value){
 if(el.textContent!==value)el.textContent=value
}
function draw(){
 marketStream.approach(inside?streetReturn:P);
 positionCamera();festivalScene();
 let distanceText='',o=inside?null:goal(),el=$('target');el.hidden=!o;
 if(o){
 let r=Math.ceil(dist(o)),point=o.clone();
 point.y+=stage===4?5:stage===3?3.96:2.75;
 project(el,point,true);
 if(draw.distance!==r){draw.distance=r;el.innerHTML=icon('quest')+(r>4?r+' m':'')}
 distanceText='◆  '+r+' m'+(stage===1?'  ·  '+foes.filter(alive).length+' 只':'')
 }else distanceText=chests.filter(c=>c.taken).length+' / '+chests.length;
 for(let f of foes)if(alive(f)&&!f.boss&&f.root.visible&&dist(f.p)<17)project(f.bar,f.root.position.clone().add(V(0,1.12*f.size,0)));
 let obj=chests.find(c=>!c.taken&&dist(c)<2.65&&abs(P.y-height(c.x,c.z))<3);
 action=o&&dist(o)<(stage===4?2.65:3.25)&&stage%2===0?['与阿禾交谈','','唤醒引潮铃','','敲响潮音钟'][stage]:obj;
 if(!action&&stage===5&&!inside&&dist(bell)<2.65)action='潮音试炼';
 if(festivalActive()&&dist(station().point)<2.55&&abs(P.y-station().point.y)<2)action='回应风铃';
 if(!action)action=coast.offer()||localOffer();
 if(trial)action=null;
 $('use').hidden=!action;
 if(action&&action!==draw.prev)$("use").innerHTML='<kbd>F</kbd>'+(obj===action?'开启宝箱':action);
 draw.prev=action;
 $('life').firstChild.style.width=(100*hp[idx]/hpMax[idx])+'%';hudText($('life').lastChild,hp[idx]+' / '+hpMax[idx]);
 for(let i=0;i<3;i++)$('party').children[i].style.setProperty('--hp',hp[i]/hpMax[i]*100+'%');
 $('stamina').hidden=stamina===100;$('stamina').style.setProperty('--s',stamina+'%');
 hudText($('e').children[1],ecd[idx]?ecd[idx].toFixed(1):'');
 hudText($('q').children[1],qcd[idx]?Math.ceil(qcd[idx]):'');
 const chain=t<comboUntil&&!inside?comboStep:0;
 if(draw.chain!==chain){
  draw.chain=chain;$('attack').dataset.chain=chain
 }
 updateGuide(distanceText);
 if(!draw.nextMap||t>=draw.nextMap||inside!==draw.room||stage!==draw.stage){
  mapDraw('mini');draw.nextMap=t+.08;draw.room=inside;draw.stage=stage
 }
 present()
}
function update(dt){
 time.value=t+=dt;move(dt);if(dist(keeper)<12)pose(keeperActor,t,0,false,false,0,false);updateQuarter(dt);coast.update();if(!inside)updateEnemies(dt);if(!mode)updateJourney();
 const opponent=!inside&&nearest(14);
 battleView+=((opponent?.boss||opponent?.ray?1:0)-battleView)*min(1,dt*4);
 for(let m of mills)m.rotation.z+=dt*.49;
 bells.forEach((b,i)=>{b.position.y=1.31+.09*sin(t*2);b.rotation.y+=dt*(stage>2+i*2?2:.36)});
 for(let i=effects.length-1;i>=0;i--){
 let {mesh,d,start,move}=effects[i],k=(t-start)/d;
 if(k>1){scene.remove(mesh);mesh.geometry.dispose();mesh.children.forEach(c=>c.material.dispose());effects.splice(i,1)}else move(k)
 }
}
// Keep the simulation clock and saved progress independent of the shot clock.
const chapters={0:'未响的钟',2:'海上的回声',4:'归航'},castMembers={};
let replay=null,shot=null;
function startShot(chapter){
 if(!shot)document.body.classList.add('cinema');
 if(shot?.actor){shot.actor.voice.value=0;shot.actor.root.visible=shot.actor===keeperActor}
 const visible=shot?.visible||[models[idx].root,buddy,shadow].map(o=>[o,o.visible]);
 for(const [o] of visible)o.visible=false;
 let speaker=null,point,offset,field=31;
 if(chapter===0&&line<2){
  speaker=keeperActor;point=keeper;offset=line?V(.52,.16,2.48):V(1.16,.22,2.65)
 }else if(chapter===2&&!line){
  point=chime;offset=V(-1.32,.35,3.35);music(0,7,12)
 }else if(chapter===4&&line===1){
  point=V(-9.6,3.53,-18.4);offset=V(7.4,2.1,8.9);field=47;music(7,12,16)
 }else if(chapter===4&&line===2){
  point=at(0,-56,2.7);offset=V(.1,5.4,16);field=49;music(0,5,9,12)
 }else{
  const id=chapter===2?2:0;
  speaker=castMembers[id]??=actor(id);
  point=chapter===0?at(-3.2,12.3):chapter===2?at(0,4):at(0,-45);
  speaker.root.position.copy(point);speaker.root.rotation.y=pi-.32;
  offset=V(-.37,.13,2.17)
 }
 if(speaker)speaker.root.visible=true;
 const target=point.clone();target.y+=speaker?(speaker===keeperActor?1.47:1.39):chapter===2?1.09:0;
 const start=shot?shot.start+shot.elapsed:t;
 shot={start,actor:speaker,visible,target,offset,field,elapsed:0,chapter};
}
function directStory(dt){
 const {actor:m,target,offset,field,chapter}=shot;
 const u=shot.elapsed+=dt,clock=time.value=shot.start+u,ease=1-Math.exp(-u*.56);
 if(m){
  pose(m,clock,0,false,false,0,false);
  const speaking=clamp(u*6)*clamp((conversations[chapter][line][1].length*.125+.28-u)*4);
  m.voice.value=speaking*(.5+.31*sin(u*16)+.19*sin(u*29));
  m.expression.value=(chapter===4?.17:line?.74:.38)*(.83+.17*cos(u*3));
  m.head.rotation.x+=.047*sin(u*4)*speaking;
  m.head.rotation.y+=.07*cos(u*1.7);
  m.arms[line%2].elbow.rotation.x+=.92*sin(pi*clamp(u*.49))
 }else if(chapter===2){
  bells[0].rotation.y+=dt*.68
 }
 camera.fov=field;camera.updateProjectionMatrix();
 camera.position.copy(target).addScaledVector(offset,1-.057*ease);
 camera.position.x+=ease*(m?.072:.84);
 camera.lookAt(target);camera.updateMatrixWorld();uniforms.focus.value.copy(target);present()
}
function endShot(){
 if(!shot)return;
 for(const [o,v] of shot.visible)o.visible=v;
 if(shot.actor){shot.actor.voice.value=0;shot.actor.root.visible=shot.actor===keeperActor}
 keeperActor.expression.value=0;
 pose(keeperActor,t,0,false,false,0,false);
 shot=null;replay=null;time.value=t;camera.fov=53;camera.updateProjectionMatrix();
 document.body.classList.remove('cinema')
}
let last=performance.now();
function frame(now){
 if(mode)resetSamples();else sampleFrame(now-last);
 let dt=clamp((now-last)*.001,0,.16);last=now;
 if(!mode){do{let k=min(dt,.025);update(k);dt-=k}while(dt>.0001&&!mode);draw()}
 else if(mode==='story')directStory(dt);
 else if(mode==='gallery')showcase.frame(dt);
 else if(mode==='photo')photoFrame();
 requestAnimationFrame(frame)
}
survey();select(0);

const conversations={
 0:[['守钟人 · 阿禾','你听，海浪还有声音，风车也在转。可城里的潮音钟，从昨夜起就没响过。'],['阿禾','我弟弟跟船出海了。他看不见岸，得靠钟声找回家的路。请帮我赶走桥头的噬音灵，让引潮铃再唱一次。'],['澜音','把你的旋律教给我吧。剩下的，交给风。']],
 2:[['引潮铃','叮——叮……一段旋律沿着桥面传向城门。海上传来了同样节奏的敲击声。'],['星弥','是有人在敲船舷！可城门下还有一只大家伙，在吞掉每一个音符。我们一起上。']],
 4:[['澜音','一声给海面，一声给风。最后一声，送给还在路上的人。'],['归航的水手','阿姐！我听见了！'],['尾声 · 潮音之城','一盏接一盏的船灯绕过海岬。阿禾把引潮铃送给了你。从此，每当风吹过衣角，都会有一片海应声。']]
};
const waypoints=[['落花坡',0,22,0],['白石桥',0,0,3],['潮音城',0,-46,5],['鸣风崖',-27.5,-9.5,5],['晴川台',24,10.5,5]];
function resetKeys(){
 buffered=null;
 for(let k in keys)keys[k]=false;
 joyX=joyY=0;$('stick').firstChild.style.transform='';drag=null;stickId=null
}
function closeMenu(){showcase.close();stopDemo();endShot();mode='';$('dim').hidden=true;resetKeys()}
function menu(id,hero=idx){
 showcase.close();
 if(trial)id='challengePause';
 mode=id;resetKeys();
 if(id==='cards')return starCards.open();
 let title='',body='',button=(a,b)=>'<button data-do="'+a+'">'+b+'</button>';
 if(id==='story'){
 const chapter=replay??stage,lines=conversations[chapter];
 if(line===lines.length){let live=replay===null;closeMenu();if(live)advance();return}
 startShot(chapter);
 let entry=lines[line];title=entry[0];body='<small>'+chapters[chapter]+'　'+(line+1)+' / '+lines.length+'</small><p>'+entry[1]+'</p>'+button('next',line===lines.length-1?'完成':'继续')
 }
 if(id==='help'){
 title='旅行设置';
 body=travelUI.settings(button)+
 '<details class="guide"><summary>'+icon('keys')+'操作指南</summary><p>WASD 移动，拖动画面或按方向键转动视角，滚轮调节远近。轻按 Shift 闪避，按住疾跑。金圈接近红圈时闪避，可立即刷新元素技。贴近陡坡自动攀爬，入水自动游泳。</p><p>空格跳跃，腾空后再按一次展开或收起滑翔翼。靠近金色指引后按 F 互动。主城商业街可与行人交谈，也能从摊位前进店，在八音盒旁按 F 演奏，在柜台按 R 选购，在门口按 F 返回。</p><p>室外按 P 进入或退出特写，特写中按 G 切换表情，按 H 让精灵转身。数字 1–3 切换伙伴。点击画面或按住 J 打出三连击，第三击「终奏」伤害更高，E 施放元素技，Q 施放爆发。五秒内交替使用不同元素会触发额外伤害。</p><p>M 地图　C 角色　B 背包　V 抽卡　L 手记　Esc 返回</p><p>触屏可用左侧摇杆移动，点按头像和技能图标，拖动空白处转向。</p></details>'+
 '<details class="perf"><summary>'+icon('scene')+'运行状态</summary><p id="performanceStats">'+(recentFps?'近期 '+recentFps+' FPS　P95 '+recentP95+' ms　':'')+(recentGPU?'GPU '+recentGPU.toFixed(1)+' ms　':'')+view.width+' × '+view.height+'　绘制 '+render.info.render.calls+' 次　'+(render.info.render.triangles/10000).toFixed(1)+' 万三角形'+(detail!=='high'?'　自动分辨率 '+Math.round(renderScales[scaleIndex]*100)+'%':'')+'</p></details><p id="saveStatus">'+progress.status+'</p>'+
 '<div class="menuActions">'+button('photo','拍照 O')+button('close','继续旅行')+(typeof fengExit==='function'?button('exit','退出游戏'):'')+(account.player?button('logout','退出登录'):'')+'</div>'
 }
 if(id==='shop'||id==='challenge'||id==='challengePause'||id==='result'){
 ({title,body}=journeyMenu(id,button))
 }
 if(id==='gallery'){title='同行旅伴';body=travelUI.gallery(button,hero)}
 if(id==='bag'){
 title='旅行背包';
 body=travelUI.pack(button)
 }
 if(id==='quest'){
 title='旅行手记 · '+$('questName').textContent;
 body='<p>'+['潮音城失去了钟声。去山坡下找守钟人，问问昨夜发生了什么。','守钟人的弟弟还在海上。用不同的元素连续攻击，驱散吞噬钟声的精灵。','走到小铃旁，让旋律传到海面上。','船上的水手还在回应。躲开红圈，切换伙伴施放爆发。澜音的爆发能治疗全队。','海风已经抵达广场。去敲响金色的潮音钟，为归船指路。','船队平安归来。地图上的传送点已全部开启，褐色标记指向未开启的宝箱。'][stage]+'</p>'+travelUI.journal()+button('map','查看地图')+button('close','继续旅行')
 }
 if(id==='quest'&&!inside&&stage===5)body=festivalJournal(button)+'<h3>逐风渡海</h3><p>从东坡前往晴川台，驱散岚翼鳐，穿过三道风环飞往东岸。完成可恢复全队生命和体力。刷新页面后从东坡重新开始。</p>'+button('coast',coast.guide()+' · 追踪')+body;
 if(id==='melody')({title,body}=melodyPanel(button));
 if(id==='quest'&&!inside)for(const n of [0,2,4])if(stage>n)body+=button('replay'+n,chapters[n]);
 if(id==='map'){
 title='风岬群岛';
 body='<div class="mapGrid"><canvas id="atlas" width="600" height="600" aria-label="风岬群岛地图"></canvas><div>';
 body+=travelUI.mapLegend()+'<p>'+(stage===5?'点地图标记开始追踪。':'完成主线后可自选目标。')+'</p>';
 if(stage===5&&mapPin)body+='<p>正在追踪 · '+mapPin.name+'</p>'+button('auto','恢复自动指引');
 body+='<h3>立即传送</h3>'+waypoints.map(([n,x,z,s],i)=>stage>=s?button('go'+i,n):'').join('');
 if(stage===5)body+='<h3>步行追踪</h3>'+destinations().map(o=>button('pin-'+o.id,o.name)).join('')
 body+='</div></div>'
 }
 $('dim').hidden=false;$('dim').className=['story','melody'].includes(id)?id:'';
 $('panel').innerHTML=(id==='story'?'':button('close','×').replace('<button','<button class="close"'))+'<h2>'+title+'</h2>'+body;
 travelUI.decorate(id);
 if(id==='gallery')showcase.open(hero);
 $('panel').scrollTop=0;if(id==='map')mapDraw('atlas')
}
function interact(){
 if(!action)return;
 if(action===coast.offer())return coast.use();
 if(action==='回应风铃'){menu('melody');listen();return}
 if(action==='潮音试炼')return menu('challenge');
 if(offer&&action===offer.label){offer.run();action=offer=null;return}
 if(typeof action==='string'){line=0;menu('story')}
 else if(!action.taken){
 if(mapPin?.chest===action)mapPin=null;
 action.taken=true;action.mesh.visible=false;pulse(action.mesh.position,gold,2.4);
 coins+=100;fruit++;progress.save();music(0,4,7,12,16);
 notify(chests.every(c=>c.taken)?'群岛宝藏已全部找到！':'潮币 +100　晴果 +1');action=null
 }
}
$('dim').onclick=e=>{
 let k=e.target.closest('button')?.dataset.do;
 if(mode==='story'){line++;menu('story');return}
 if(mode==='cards'&&k&&k!=='close')return starCards.action(k);
 if(e.target===$('dim')||k==='close')closeMenu();
 else if(k?.startsWith('replay')&&mode==='quest'&&!inside&&stage>Number(k.slice(6))){
  replay=Number(k.slice(6));line=0;menu('story')
 }
 else if(k==='festival')beginVoyage();
 else if(k==='coast')track(coast.destination());
 else if(k==='untrack'){pausedVoyage=true;mapPin=null;closeMenu();draw()}
 else if(k==='wisp'){
  charmOn=!charmOn;
  try{localStorage.setItem('fj-wisp',charmOn?'on':'off')}catch{}
  menu('quest')
 }
 else if(k==='listen')listen();
 else if(k==='reveal')revealNotes();
 else if(k?.startsWith('note'))playNote(+k.slice(4));
 else if(k==='exit')fengExit();
 else if(k==='logout')progress.logout();
 else if(k==='buy')buyItem();
 else if(k==='start')startTrial();
 else if(k==='retire')finishTrial(false);
 else if(mode==='map'&&stage===5&&e.target.id==='atlas'){
  const destination=pickDestination(e);
  if(destination)track(destination)
 }
 else if(mode==='map'&&stage===5&&k?.startsWith('pin-'))track(destinations().find(o=>o.id===k.slice(4)));
 else if(k==='auto')track(null);
 else if(k==='map')menu('map');
 else if(k==='photo')enterPhoto();
 else if(k==='portrait'){closeMenu();portrait()}
 else if(k==='mood'){closeMenu();changeMood()}
 else if(k==='sky'){
  changeSky(night.value?'day':dusk.value?'night':'dusk');
  closeMenu();draw();notify('天色 · '+skyName())
 }
 else if(k==='weather'){
  weather.cycle();closeMenu();draw();notify('天气 · '+weather.name)
 }
 else if(k==='quality'){
  nextQuality();draw();menu('help')
 }
 else if(k==='score'){gameAudio.toggleScore();menu('help')}
 else if(k==='sound'){gameAudio.toggle();menu('help');tone(7)}
 else if(k==='gallery'||k==='bag'||k==='cards')menu(k);
 else if(k?.startsWith('hero-'))menu('gallery',Number(k.slice(5)));
 else if(k==='rotate')showcase.turn();
 else if(k==='zoom')showcase.magnify();
 else if(k==='album'){showcase.close();mode='cards';starCards.open('album')}
 else if(k==='eat'){
 if(!fruit)return notify('没有晴果了，去寻找宝箱吧');
 if(hp.every((h,i)=>hpMax[i]===h))return notify('伙伴们的生命已满');
 fruit--;hp=hp.map((h,i)=>min(hpMax[i],h+1200));music(5,12);progress.save();menu('bag')
 }else if(k?.startsWith('go')){
 let [n,x,z]=waypoints[+k.slice(2)];closeMenu();teleport(x,z);notify(n)
 }
};
function press(k){
 if(mode==='photo'){
  if(k==='escape'||k==='o')leavePhoto();
  else if(k==='enter')savePhoto();
  return
 }
 if(mode==='melody'){
  if(k==='escape')closeMenu();
  else if(k==='r')listen();
  else if(['1','2','3'].includes(k))playNote(+k-1);
  return
 }
 if(mode==='story'){
 if(['f',' ','enter'].includes(k)){line++;menu('story')}
 else if(k==='escape')closeMenu();
 return
 }
 let page={c:'gallery',m:'map',b:'bag',v:'cards',l:'quest',escape:'help'}[k];
 if(mode){if(k==='escape'||mode===page)closeMenu();else if(page)menu(page);return}
 if(page)return menu(page);
 if(k==='o')return enterPhoto();
 if(k==='p')return portrait();
 if(k==='g'&&storedCamera)return changeMood();
 if(k==='h'&&storedCamera){buddy.turned=!buddy.turned;return}
 if(k==='next'&&storedCamera){
  for(let j=1;j<team.length;j++){
   const i=(idx+j)%team.length;
   if(hp[i]>0){select(i);tone(idx*4);break}
  }
  return
 }
 keys[k]=true;
 if(k==='f')interact();
 if(k==='r'&&atCounter())menu('shop');
 if(['j','q','e'].includes(k))cast(k);
 if(k==='shift'&&!inside&&!air&&!swim&&stamina>=12){
  stamina-=12;dash=.22;gameAudio.swoosh();
  // Snapshot the threat before the dash carries the player outside the ring.
  for(const f of foes)if(alive(f)&&f.timer<=dash&&dangerAt(f))
   f.evadeUntil=t+dash+.08
 }
 if(k===' '&&!inside){
 if(!air){vy=7.14;air=true;swim=false;tone(7,.25)}
 else if(stamina>0){fly=!fly;if(fly)music(9,14)}
 }
 if(['1','2','3'].includes(k)&&idx!==+k-1){
 if(hp[+k-1]<=0)return notify('请先在背包中使用晴果');
 select(+k-1);if(!storedCamera)pulse(P,team[idx].lil,1.75);tone(idx*4)
 }
}
let drag=null,stickId=null;
window.addEventListener('keydown',e=>{
 if(document.body.inert||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key===' '||e.key.startsWith('Arrow'))e.preventDefault();
 if(!e.repeat){gameAudio.wake();press(e.key.toLowerCase())}
});
window.onkeyup=e=>keys[e.key.toLowerCase()]=false;
window.onblur=()=>{
 resetKeys();
 if(!mode&&t>0&&(trial||nearest(14)))menu('help')
};
document.querySelectorAll('[data-portrait]').forEach(b=>b.onclick=()=>press(b.dataset.portrait));
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>menu(b.dataset.menu));
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
});
const view=$('view'),stick=$('stick');
view.oncontextmenu=e=>e.preventDefault();
view.onpointerdown=e=>{
 if(drag)return;
 view.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,d:0}
};
view.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 let x=e.clientX-drag.x,y=e.clientY-drag.y;
 drag.x=e.clientX;drag.y=e.clientY;drag.d+=hypot(x,y);
 yaw-=x*.005;pitch=clamp(pitch+y*.004,-.38,1.09)
};
view.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 if(!mode&&drag.d<6&&e.button===0)cast('j');drag=null
};
view.onlostpointercapture=()=>drag=null;
view.onwheel=e=>zoom=clamp(zoom+e.deltaY*.004,.67,9);
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e)};
stick.onpointermove=e=>{
 if(stickId!==e.pointerId)return;
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=r.width*.32;
 joyX=x/max(k,hypot(x,y));joyY=y/max(k,hypot(x,y));
 stick.firstChild.style.transform='translate('+joyX*k+'px,'+joyY*k+'px)'
};
stick.onlostpointercapture=()=>{stickId=null;joyX=joyY=0;stick.firstChild.style.transform=''};
