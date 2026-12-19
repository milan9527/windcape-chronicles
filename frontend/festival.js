'use strict';

// Only the next station is part of the cloud save. Replays never replace a completed voyage.
let festival=0, encore=0, charmOn=true, finaleTime=-100;
try{charmOn=localStorage.getItem('fj-wisp')!=='off'}catch{}
const crossings=[
 {name:'离港',point:at(0,-37),notes:[0,1,2],story:'阿禾把三只风铃挂上了白石桥。船离岸时，铃声从低处升向桅顶。'},
 {name:'问潮',point:at(0,-18),notes:[2,1,0,1],story:'桥下涌起一道长浪，船上的孩子也吹响了海螺。为他答一声吧。'},
 {name:'归灯',point:at(0,-5.4),notes:[0,2,1,0,2],story:'岸上最后一盏灯还在等你。奏完这段小调，回头看一眼潮音城。'}
];
const station=()=>crossings[(encore||festival)-1];
const festivalActive=()=>stage===5&&!!station()&&!inside&&!trial;
const skyName=()=>night.value?'星夜':dusk.value?'晚霞':'白昼';
function changeSky(sky,persist=true){
 night.value=+(sky==='night');dusk.value=+(sky==='dusk');
 if(persist)try{localStorage.setItem('fj-sky',sky)}catch{}
 refreshLight()
}
function festivalJournal(button){
 const active=station();
 let text=active?'沿白石桥走向南岸，跟随金色路标回应三只风铃。':
  festival===4?'风铃已响，海上有了新的星星。':'阿禾来信了。今晚和我一起沿桥点灯，让家人看见归来的船吧。';
 let controls=button('festival',active?'继续追踪 · '+active.name:festival===4?'再游星夜':'开启星灯夜航');
 if(festival===4)controls+=button('wisp',charmOn?'收起星灯':'佩戴星灯');
 if(active)controls+=button('untrack','先去寻宝');
 return '<section class="voyage"><small>潮音城　✦　'+(active?((encore||festival)-1)+' / 3':festival?'已完成':'支线')+'</small><h2>星灯夜航</h2>'+text+'<br>'+controls+'</section>'
}
let pausedVoyage=false;
function beginVoyage(){
 if(!festival)festival=1;
 else if(festival===4&&!encore)encore=1;
 mapPin=null;pausedVoyage=false;closeMenu();
 if(!night.value)changeSky('night');
 if(P.z<-40&&station().point.z>P.z&&!storedCamera){yaw=pi;pitch=.09}
 draw();notify('星灯夜航　·　前往金色风铃');progress.save()
}
const pitches=[0,5,9],syllables=['汐','风','星'];
let played=0,demoTimer,demonstrating=false;
function stopDemo(){
 clearTimeout(demoTimer);demonstrating=false
}
const shopSongs=[
 {name:'星露滴答',story:'青芷把露珠落入药盏的声音，谱成了清晨的第一支曲子。',notes:[2,1,0,1]},
 {name:'蔷薇回旋',story:'梨安说，听见第二次回旋时，花园里就会起风。',notes:[0,1,2,1,0]},
 {name:'麦浪归港',story:'船上的人循着烤炉边的歌声，找到回家的路。',notes:[1,0,1,2,2,0]}
];
function currentSong(){return inside?shopSongs[boutiques.indexOf(inside)]:station()}
function melodyPanel(button){
 const song=currentSong();
 return {title:(inside?'八音盒　·　':'星灯夜航　·　')+song.name,body:'<p>'+song.story+'</p><div id="score">'+
 song.notes.map(()=>'<b>◇</b>').join('')+'</div><div id="bells">'+syllables.map((name,i)=>
 button('note'+i,name+'<small>'+(i+1)+'</small>')).join('')+
 '</div><p id="response" role="status"></p>'+button('listen','重听　R')+button('reveal','显示曲谱')+button('close','稍后再来')}
}
function ringNote(i){
 tone(pitches[i],1.3);tone(pitches[i]+12,.66,0,.031);
 const el=$('bells').children[i];
 el.classList.add('sounding');setTimeout(()=>el.classList.remove('sounding'),290)
}
function listen(){
 stopDemo();played=0;demonstrating=true;
 const sequence=currentSong().notes;
 for(const el of $('score').children){el.className='';el.textContent='◇'}
 $('response').textContent='听铃声，记住亮起的顺序';
 $('bells').classList.add('demo');
 function step(i){
  if(mode!=='melody')return;
  if(i===sequence.length){
   demonstrating=false;$('bells').classList.remove('demo');
   $('response').textContent='轮到你了　·　按顺序点按风铃';return
  }
  ringNote(sequence[i]);demoTimer=setTimeout(()=>step(i+1),595)
 }
 demoTimer=setTimeout(()=>step(0),350)
}
function playNote(i){
 if(demonstrating||mode!=='melody')return;
 const sequence=currentSong().notes;
 ringNote(i);
 if(sequence[played]!==i){
  played=0;
  for(const el of $('score').children)el.className='';
  $('response').textContent='这一声走调了，从第一音再试一次';return
 }
 $('score').children[played++].className='lit';
 $('response').textContent='合拍　·　'+played+' / '+sequence.length;
 if(played!==sequence.length)return;
 if(inside){
  inside.played=true;closeMenu();action=null;
  const n=boutiques.filter(s=>s.played).length;
  music(0,5,9,12);notify(n===3?'三店合奏　·　乐章齐鸣':'八音盒已点亮　·　'+n+' / 3');
  return
 }
 closeMenu();action=null;mapPin=null;pausedVoyage=false;
 if(encore)encore=(encore+1)%4;else festival++;
 if(!night.value)changeSky('night');
 pulse(P,gold,2.6);
 if(station()){
  music(5,9,12);notify('风铃已亮　·　下一站　'+station().name)
 }else{
  if(storedCamera)portrait();
  finaleTime=t;lastBurst=-1;yaw=0;pitch=-.115;zoom=5.4;
  music(0,5,9,12,17,21);notify('夜航圆满　·　星灯已收入手记')
 }
 progress.save();draw()
}
function revealNotes(){
 currentSong().notes.forEach((note,i)=>$('score').children[i].textContent=syllables[note])
}

// Batched paper lamps and point sprites. The animation never changes the collision world.
function buildNightArt(){
 const root=group(),bellArt=group(),charm=group(),floating=group(root);
 const lit=new T.ShaderMaterial({side:T.DoubleSide,
  vertexShader:'attribute vec3 col;varying vec3 c;void main(){c=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});
 function finish(g,parent){
  const m=g.mesh(parent);m.material=lit;m.layers.enable(2);return m
 }
 function stars(parent,attrs,vertex,uniforms={}){
  const geom=new T.BufferGeometry();
  for(const [name,[data,n]] of Object.entries(attrs))geom.setAttribute(name,new T.Float32BufferAttribute(data,n));
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'attribute vec3 tint;varying vec3 light;'+vertex,
   fragmentShader:'varying vec3 light;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);gl_FragColor=vec4(light,exp(-5.*r)*(1.-smoothstep(.65,1.,r)));}'});
  const points=new T.Points(geom,mat);points.layers.enable(2);parent.add(points);return points
 }
 const lamps=new Geo(),positions=[],sizes=[],colors=[];
 function paper(g,x,y,z,s,detail){
  const band=(h,r,c)=>[s*h,s*r,s*r,0,0,c];
  g.lathe(x,y,z,[band(-.35,0,0xffcc54),band(-.29,.16,0xb44235),
   band(-.24,.165,[1.6,.86,.28]),band(-.06,.228,[1.35,.51,.15]),band(.25,.242,0xef5234),
   band(.32,.185,0xa83738),band(.35,.17,0xffb635),band(.35,0)],0xffd783,detail?10:6);
  if(detail){
   for(let j=0;j<5;j++){
    let a=tau*j/5;
    const line=(r,h)=>[x+s*r*sin(a),y+s*h,z+s*r*cos(a)];
    g.rod(line(.167,-.24),line(.231,-.06),s*.009,s*.009,0xffb451,4)
     .rod(line(.231,-.06),line(.245,.25),s*.009,s*.009,0xffdc79,4)
   }
   g.lathe(x,y,z,[band(-.72,.042,0xff5836),band(-.5,.019,0xffdb73),band(-.46,.051,0xed623c),band(-.33,.014)],0xffa65b,6)
  }
 }
 for(let i=0;i<145;i++){
  const x=pick([-1,1])*rand(5,51),z=rand(-74,14),y=rand(z<-35?13:5.9,27),s=rand(.42,1.12);
  paper(lamps,x,y,z,s,i<38);
  positions.push(x,y,z);sizes.push(s*6);colors.push(.76,.28,.046)
 }
 finish(lamps,floating);
 stars(floating,{position:[positions,3],size:[sizes,1],tint:[colors,3]},
  'attribute float size;void main(){vec4 p=modelViewMatrix*vec4(position,1.);light=tint;gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*560./max(1.,-p.z),3.,200.);}');
 const crystals=new Geo();
 for(let z=0;z>-40;z-=8)for(const x of [-2.59,2.59]){
  const y=height(0,z)+1.48;
  crystals.lathe(x,y,z,[[-.52,0,0,0,0,[.19,.75,1.1]],[0,.24],[.52,0]],[.66,1.2,1.45],6);
  glow(root,x,y,z,2.35,0x43edff,.57)
 }
 finish(crystals,root);
 const chime=new Geo(),aqua=[.52,1.29,1.37],honey=[1.34,.89,.38];
 chime.ring(0,0,0,.47,.023,honey).ring(0,0,0,.416,.009,aqua);
 chime.lathe(0,0,0,[[-.46,0],[-.27,.069],[-.19,0],[.01,.18],[.14,.11],[.23,0]],aqua,6);
 chime.lathe(0,0,0,[[.06,.256],[.125,.163],[.26,.099],[.33,0]],honey,10);
 for(let j of [-1,1]){
  chime.rod([j*.22,.06,0],[j*.22,-.22,0],.009,.009,honey)
   .ball(j*.22,-.22,0,.033,.06,.033,honey)
 }
 finish(chime,bellArt);glow(bellArt,0,0,0,2.2,0x45fafa,.55);
 const token=new Geo();paper(token,0,0,0,.58,true);
 token.ring(0,0,0,.238,.012,honey,36,.37);
 finish(token,charm);glow(charm,0,0,0,1.45,0xff8b33,.75);
 const age={value:0},origin=[],speed=[],color=[],clock=[];
 for(let j=0;j<14;j++){
  const x=(j%2?1:-1)*rand(5,15),y=rand(10,15),z=rand(-34,-18);
  const tone=pick([[.37,.96,1],[1,.33,.53],[1,.72,.21],[.71,.49,1]]);
  for(let i=0;i<125;i++){
   const a=rand(0,tau),v=rand(-1,1),u=sqrt(1-v*v),k=rand(4,7);
   for(let trail=0;trail<4;trail++){
    origin.push(x,y,z);speed.push(k*u*sin(a),k*v,k*u*cos(a));
    clock.push(j*.73+.12,trail*.043);color.push(...tint(tone,2.1-.42*trail))
   }
  }
 }
 const fireworks=stars(root,{position:[origin,3],velocity:[speed,3],timing:[clock,2],tint:[color,3]},
  'uniform float age;attribute vec3 velocity;attribute vec2 timing;void main(){'+
  'float a=age-timing.x-timing.y;if(a<0.||a>2.1){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;light=vec3(0.);return;}'+
  'vec3 p=position+velocity*(1.-exp(-a*1.42));p.y-=1.09*a*a;vec4 q=modelViewMatrix*vec4(p,1.);'+
  'gl_Position=projectionMatrix*q;gl_PointSize=clamp(252./max(1.,-q.z),2.,20.);'+
  'light=tint*(1.-smoothstep(.61,2.1,a))*(.78+.22*sin(velocity.x*18.+a*24.));}',{age});
 fireworks.frustumCulled=false;
 return {root,bellArt,charm,floating,fireworks,age}
}
let nightArt, lastBurst=-1;
gameAudio.nightMusic(()=>night.value&&!inside&&!trial&&mode!=='melody'&&mode!=='story');
function festivalScene(){
 if(!nightArt&&!night.value&&!festival)return;
 if(!nightArt)nightArt=decorate(buildNightArt);
 const {root,bellArt,charm,floating,fireworks,age}=nightArt;
 root.visible=!!night.value&&!inside;
 floating.position.set(.55*sin(t*.33),.48*sin(t*.62),.36*cos(t*.3));
 age.value=t-finaleTime;fireworks.visible=age.value>=0&&age.value<12;
 if(fireworks.visible&&root.visible&&!mode){
  const burst=Math.floor((age.value-.18)/.73);
  if(burst>lastBurst&&burst<14){lastBurst=burst;gameAudio.firework()}
 }
 bellArt.visible=festivalActive();
 if(bellArt.visible){
  bellArt.position.copy(station().point);bellArt.position.y+=1.45+.09*sin(t*2.5);
  bellArt.quaternion.copy(camera.quaternion)
 }
 charm.visible=festival===4&&charmOn&&!inside&&!storedCamera;
 if(charm.visible){
  charm.position.set(P.x-.77*cos(yaw),P.y+1.46+.13*sin(t*2.8),P.z+.77*sin(yaw));
  charm.rotation.set(.11*sin(t*3),yaw+t*.8,.1*cos(t*2));
  charm.visible=solid.sweep(P.x,P.y+1.36,P.z,charm.position.x-P.x,charm.position.y-P.y-1.36,charm.position.z-P.z,.17)===1
 }
}

// Freeze simulation and keep temporary lighting independent of the player's saved sky.
const photoBar=$('photoBar'),photoSky=photoBar.querySelector('[data-photo=sky]');
let photoState=null,photoPose='',savingPhoto=false;
function enterPhoto(){
 closeMenu();
 mode='photo';
 photoState={yaw,pitch,zoom,sky:night.value?'night':dusk.value?'dusk':'day'};
 document.body.classList.add('photograph');
 photoBar.hidden=false;
 photoFrame(true)
}
function photoFrame(force=false){
 const pose=[yaw,pitch,zoom,view.width,view.height,skyName(),weather.name].join('/');
 if(!force&&pose===photoPose)return;
 photoPose=pose;
 photoSky.textContent='天色 · '+skyName();
 const weatherButton=photoBar.querySelector('[data-photo=weather]');
 weatherButton.hidden=!!inside;
 weatherButton.textContent='天气 · '+weather.name;
 // Camera recovery ordinarily uses simulation time, which is paused here.
 arm=Infinity;lakeFrame=0;
 positionCamera();festivalScene();present()
}
function leavePhoto(){
 weather.restore();
 ({yaw,pitch,zoom}=photoState);
 if(photoState.sky!==(night.value?'night':dusk.value?'dusk':'day'))changeSky(photoState.sky,false);
 photoState=null;photoBar.hidden=true;
 document.body.classList.remove('photograph');
 arm=Infinity;lakeFrame=0;
 closeMenu();draw()
}
function savePhoto(){
 if(savingPhoto)return;
 const button=photoBar.querySelector('[data-photo=save]');
 photoFrame(true);
 savingPhoto=true;button.textContent='保存中…';
 view.toBlob(blob=>{
  savingPhoto=false;button.textContent=blob?'保存照片':'点击重试';
  if(!blob)return;
  if(window.AndroidPhoto){
   const reader=new FileReader();
   savingPhoto=true;button.textContent='保存中…';
   reader.onloadend=()=>{
    savingPhoto=false;
    button.textContent=reader.result&&AndroidPhoto.save(reader.result)?'保存照片':'点击重试'
   };
   reader.readAsDataURL(blob);
   return
  }
  const a=document.createElement('a');
  a.download='风岬纪行-'+Date.now()+'.png';
  const url=a.href=URL.createObjectURL(blob);
  a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 },'image/png')
}
photoBar.onclick=e=>{
 const k=e.target.dataset.photo;
 if(k==='close')return leavePhoto();
 if(k==='save')return savePhoto();
 if(k==='weather')weather.cycle(true);
 if(k==='sky')changeSky(night.value?'day':dusk.value?'night':'dusk',false);
 if(k==='near'||k==='far')zoom=clamp(zoom*(k==='near'?.78:1.28),.67,9);
 photoFrame()
};
