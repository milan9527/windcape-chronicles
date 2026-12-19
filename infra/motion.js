()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 for(const {skin,body,spine,head} of [...models,keeperActor,...residents.map(r=>r.model)]){
  const {skinIndex:j,skinWeight:w}=skin.geometry.attributes;
  const bones=skin.skeleton.bones;
  check(skin.isSkinnedMesh&&bones.length===22,'rig');
  check(bones.includes(spine)&&spine.parent===body&&head.parent===spine,'spine hierarchy');
  let mixed=0;
  for(let i=0;i<j.count;i++){
   check(j.getX(i)<bones.length&&j.getY(i)<bones.length&&abs(w.getX(i)+w.getY(i)-1)<1e-6,'weight');
   if(w.getX(i)*w.getY(i)>0)mixed++
  }
  check(mixed>0,'joint blend')
 }
 // Camera orbit must leave the companion in place. Turn only on request.
 buddy.follow(P,face,t,1,0,false);
 const initial=buddy.position.clone(),view=yaw;
 for(let i=0;i<12;i++){
  yaw+=tau/12;positionCamera();
  check(buddy.visible&&buddy.position.distanceToSquared(initial)<1e-8,'companion orbit')
 }
 yaw=view;portrait();buddy.follow(P,face,t,1,0,true);
 const front=buddy.rotation.y;
 press('h');buddy.follow(P,face,t,1,0,true);
 check(cos(buddy.rotation.y-front)<-.99,'companion turn');
 portrait();
 check(!buddy.turned,'companion reset');
 // World-space sole displacement on a level section of the bridge.
 const gait=[];
 for(const speed of [2.42,5.36,8.8]){
  const m=models[idx],last={};let drift=0,steps=0,frames=0;
  m.root.rotation.y=0;t+=.3;
  for(let j=0;j<80;j++){
   const z=-1-j*speed/60;
   m.root.position.set(0,bridgeLevel(z),z);
   pose(m,t+=1/60,1,false,false,0,false,speed);
   if(m.touchdown)steps++;
   m.root.updateMatrixWorld(true);
   for(const foot of m.legs){
    const sole=foot.ankle.localToWorld(V(0,-.092,0));
    if(foot.swing>1e-6){last[foot.i]=null;continue}
    if(last[foot.i]!=null){
     frames++;drift=max(drift,abs(sole.z-last[foot.i]))
    }
    last[foot.i]=sole.z
   }
  }
  check(frames>8&&drift<.002&&steps>=3,'plant '+[speed,frames,drift,steps]);
  gait.push({speed,frames,drift,steps})
 }
 stage=0;teleport(.48,-52.8);press('w');
 for(let i=0;i<90;i++){t+=1/60;move(1/60)}
 keys.w=false;
 const column=P.z,stopped=models[idx].gait;
 check(column> -54.10&&column<-53.5&&stopped<.02,'column '+column+' gait '+stopped);
 let slope=0;
 for(let x=-12;x<=12&&slope<.015;x+=2){
  teleport(x,20);t+=.35;move(.016);
  slope=max(...models[idx].legs.map(l=>abs(l.rise)))
 }
 check(slope>=.015&&slope<=.14,'slope '+slope);
 stage=1;
 const f=foes.find(alive);teleport(f.p.x+.9,f.p.z);
 f.timer=.81;updateEnemies(.06);
 check(f.warning.visible&&f.warning.children[0].scale.x<.1,'warning');
 f.timer=.15;ecd[idx]=3;
 const life=hp[idx];press('shift');t+=.16;updateEnemies(.16);
 check(ecd[idx]===0&&hp[idx]===life&&!f.warning.visible,'dodge');
 dash=0;f.timer=.01;t+=1;updateEnemies(.04);
 check(hp[idx]<life,'missed dodge');
 detail='low';scaleIndex=0;resetSamples();
 for(let i=0;i<120;i++)sampleFrame(50);
 check(recentP95===50&&scaleIndex===2,'slow');
 for(let i=0;i<1000;i++)sampleFrame(16);
 check(scaleIndex===0&&recentP95===16,'fast');
 return {gait,column,stopped,slope,damage:life-hp[idx],recentP95,scaleIndex}
}
