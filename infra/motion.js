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
 return {column,stopped,slope,damage:life-hp[idx],recentP95,scaleIndex}
}
