'use strict';

let purchases=[0,0,0],bestMs=0,resultTitle='';
const stock=[
 ['星露茶',60,'立即恢复全队生命，唤醒倒下的伙伴。'],
 ['蔷薇花环',200,'永久解锁随身飘落的蔷薇花瓣。'],
 ['晴果旅行包',100,'获得两枚晴果，可在背包中为全队恢复生命。']
];
const atCounter=()=>inside&&P.z<=.58&&abs(P.x-roomX)<2.48;
function unavailable(i){
 if(i===0&&hp.every((h,k)=>h===hpMax[k]))return '全队生命已满';
 if(i===1&&purchases[1])return '已佩戴';
 return coins<stock[i][1]?'潮币不足':''
}
function buyItem(){
 if(mode!=='shop'||!atCounter())return;
 const i=boutiques.indexOf(inside);
 if(unavailable(i))return;
 coins-=stock[i][1];purchases[i]++;
 if(i===0)hp=[...hpMax];
 if(i===2)fruit+=2;
 closeMenu();music(0,7,12);notify(['全队生命已恢复','已佩戴蔷薇花环','晴果 +2'][i]);progress.save()
}

let mapPin=null;
function destinations(){
 return [
  ...chests.map((chest,i)=>({id:'c'+i,name:chest.name+'宝箱',point:chest.mesh.position,chest})).filter(o=>!o.chest.taken),
  ...waypoints.map(([name,x,z],i)=>({id:'w'+i,name,point:at(x,z)})),
  {id:'bell',name:'潮音钟',point:bell},coast.destination()
 ]
}
function track(destination){
 mapPin=destination;closeMenu();
 notify(mapPin?'追踪 · '+mapPin.name:'已恢复自动指引')
}
function treasureGoal(){
 if(mapPin)return mapPin.point;
 if(festivalActive()&&!pausedVoyage)return station().point;
 let point=bell,range=Infinity;
 for(const c of chests){
  if(c.taken)continue;
  const d=dist(c,streetReturn||P);
  if(d<range){range=d;point=c.mesh.position}
 }
 return point
}

// A separate encounter keeps the campaign's defeated boss out of the save.
enemy(0,-8,true);
const challenger=foes[3];
challenger.trial=true;challenger.home.y=tideFloor;
challenger.bar.firstChild.nodeValue='寂潮回响';
const seconds=ms=>(ms/1000).toFixed(2)+' 秒';
let trialReport='';
function journeyMenu(id,button){
 if(id==='shop'){
  const i=boutiques.indexOf(inside),[name,price,description]=stock[i],reason=unavailable(i);
  return {title:inside.name+' · '+name,body:'<p>'+description+'</p><p>售价 '+price+' 潮币　　持有 '+coins+' 潮币</p>'+
   (reason?'<p>'+reason+'</p>':button('buy','购买'))+button('close','离开柜台')}
 }
 if(id==='challengePause')return {title:'试炼暂停',body:'<p>进度已暂停。退出后将恢复挑战前的队伍状态。</p>'+button('close','继续')+button('retire','结束挑战')};
 return {title:id==='result'?resultTitle:'潮音试炼 · 寂潮回响',
  body:(id==='result'?trialReport:'<p>在 90 秒内击败寂潮回响。红色区域会造成伤害，回潮时靠近首领或退到外圈。越过云上乐台的金色边界将结束挑战。</p><p>连携、第三段普攻和完美闪避都能积累音符。集满三音打断攻击，首领在 2.6 秒内受到额外 50% 伤害。</p>')+
  '<p>全队满血入场，技能全部就绪。结束时恢复原状，仅记录最佳用时。</p><p>个人最佳　'+(bestMs?seconds(bestMs):'尚未完成')+'</p>'+
  button('start',id==='result'?'再次挑战':'开始试炼')+button('close','返回广场')}
}
function startTrial(){
 if(stage!==5||trial||inside||dist(bell)>=2.65)return;
 closeMenu();progress.save();
 trial={breaks:0,hits:0,dodges:0,start:t,position:P.clone(),hp,idx,ecd:[...ecd],qcd:[...qcd],yaw,pitch,face,stamina};
 Object.assign(challenger,{hp:20000,maxhp:20000,aura:-1,until:0});
 if(!tideStage)tideStage=buildTideStage(challenger.home);
 tideStage.visible=true;resetTide(challenger);
 challenger.p.copy(challenger.home);
 action=null;hit=dash=0;hp=[...hpMax];ecd.fill(0);qcd.fill(0);
 teleport(challenger.home.x,challenger.home.z+8);updateEnemies(0)
}
function finishTrial(won){
 if(!trial)return;
 const elapsed=Math.min(90000,Math.round((t-trial.start)*1000)),record=won&&(!bestMs||elapsed<bestMs);
 trialReport='<p>破奏 '+trial.breaks+' 次　完美闪避 '+trial.dodges+' 次　受击 '+trial.hits+' 次</p>'+
  (record&&bestMs?'<p>比个人最佳快了 '+seconds(bestMs-elapsed)+'</p>':'');
 if(record)bestMs=elapsed;
 resultTitle=won?(record?'新纪录 · ':'挑战成功 · ')+seconds(elapsed):'试炼结束';
 const saved=trial;trial=null;challenger.hp=0;tideStage.visible=false;battleView=0;
 hp=saved.hp;select(saved.idx);hit=dash=0;
 for(let i=0;i<3;i++){ecd[i]=saved.ecd[i];qcd[i]=saved.qcd[i]}
 teleport(saved.position.x,saved.position.z);
 yaw=saved.yaw;pitch=saved.pitch;face=saved.face;stamina=saved.stamina;
 updateEnemies(0);menu('result');progress.save()
}

let petals;
function updateJourney(){
 if(mapPin&&!trial&&!inside&&!mapPin.chest&&!mapPin.coast&&dist(mapPin.point)<2.4){
  notify('已抵达 · '+mapPin.name);mapPin=null
 }
 if(trial&&(t-trial.start>=90||dist(challenger.home)>tideRadius))return finishTrial(false);
 if(!hit&&buffered){
  const pending=buffered;buffered=null;
  if(pending.until>=t)cast(pending.type)
 }
 if(!hit&&keys.j)cast('j');
 if(!purchases[1])return;
 if(!petals){
  const g=new Geo();
  for(let i=0;i<18;i++){
   let a=i*2.4,r=.51+.32*sin(i*4);
   g.ball(r*sin(a),.28+i*.08,r*cos(a),.054,.016,.036,i%2?0xff6698:0xffccd8)
  }
  petals=g.mesh(scene,2)
 }
 petals.visible=!inside&&arm>1;
 petals.position.copy(P);petals.position.y+=.12*sin(t*3);petals.rotation.y=t*1.8
}

const touchControls=matchMedia('(pointer:coarse)').matches;
function updateGuide(distanceText){
 let title=stage<3?'遗失的潮声':stage<5?'钟鸣之时':'风岬漫游',instruction=tasks[stage];
 const trade=$('trade'),combat=$('combat'),guide=$('guide'),f=nearest(15);
 trade.hidden=!atCounter();
 let hint='';
 combat.hidden=!trial&&!f?.boss;
 if(!combat.hidden){
  const enemy=trial?challenger:f;
  const phase=enemy.hp<=enemy.maxhp*.5?'涨潮':'初潮';
  hudText($('notes'),enemy.stun>0?'破奏':('◆'.repeat(enemy.notes)+'◇'.repeat(3-enemy.notes)));
  hudText($('bossTitle'),phase+'　'+(trial?'寂潮回响　'+Math.ceil(90-t+trial.start)+' 秒':'寂潮之灵')+'　'+Math.ceil(100*enemy.hp/enemy.maxhp)+'%');
  combat.style.setProperty('--remaining',100*enemy.hp/enemy.maxhp+'%')
 }
 let danger=foes.some(m=>alive(m)&&dangerAt(m));
 guide.classList.toggle('danger',danger);
 if(inside){
  title=inside.name;distanceText='店内';
  instruction='柜台交谈 · 右侧奏乐 · 门口离开';
  if(!action)hint=P.z<1.1?'向后走到门口返回街道':'向前走到柜台选购'
 }else if(trial){
  title='潮音试炼';
  instruction='击败寂潮回响，留在金线内';
  distanceText='最佳　'+(bestMs?seconds(bestMs):'未完成')
 }else if(stage===5){
  const count=chests.filter(c=>c.taken).length;
  instruction=mapPin?'追踪 · '+mapPin.name:count===chests.length?'返回潮音钟开启试炼':'寻找最近的宝箱　'+count+' / '+chests.length;
  if(festivalActive()&&!mapPin&&!pausedVoyage){
   title='星灯夜航　'+(encore||festival)+' / 3';
   instruction='回应风铃 · '+station().name;
   hint=action?'按顺序奏响风铃':'沿白石桥前往南岸'
  }else if(dist(bell)<8)hint=festival?'在钟下挑战试炼 · 街边店铺可用潮币购物':'打开旅行手记，开启星灯夜航'
 }else if(stage===0&&!action)hint=touchControls?'左手摇杆移动 · 右手拖动转向':'WASD 移动　·　拖动画面转向　·　靠近后按 F 交谈';
 if(f){
  const d=dist(f.p);
  if(d<10)$('target').hidden=true;
  if(danger)hint=touchControls?'金圈接近红圈时点按疾跑 · 刷新元素技':'金圈接近红圈时按 Shift 闪避 · 刷新元素技';
  else if(d>=13)hint='靠近目标进入攻击范围';
  else if(d>=8)hint=touchControls?'进入爆发范围 · 点按大招':'进入爆发范围 · Q 施放爆发';
  else if(f.aura===idx&&f.until>t)hint=touchControls?'切换伙伴并攻击，触发连携':'按 1 / 2 / 3 切换伙伴，攻击触发连携';
  else hint=touchControls?'按住攻击连击 · 切换伙伴触发连携':'按住 J 连击　·　E 元素技　·　Q 爆发'
 }
 if(trial||f?.boss){
  const enemy=trial?challenger:f;
  hint=trial&&dist(enemy.home)>13&&!enemy.move?'接近金线，请向乐台中央移动':tideHint(enemy)
 }
 if(mapPin?.coast&&!inside&&!trial){
  title='逐风渡海';instruction=coast.guide();
  if(!f)hint=fly?'松开方向可沿当前朝向滑翔':'跟随金色标记前进'
 }
 if(f?.ray&&danger)hint='离开红圈 · 金圈与红圈重合时落雷';
 hudText($('questName'),title);
 hudText($('instruction'),instruction);
 hudText($('distance'),distanceText);
 guide.hidden=!hint;
 if(guide.textContent!==hint)guide.textContent=hint
}
