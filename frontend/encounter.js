// Distances in world units. The same shape drives the floor, guide and hit test.
const tideMoves={
 fall:{name:'落音',inner:0,radius:2.65,windup:1.22},
 surge:{name:'震潮',inner:0,radius:5,windup:1.46},
 ebb:{name:'回潮',inner:3.5,radius:10.5,windup:1.62}
};
function tideMarker(){
 const material=new T.ShaderMaterial({
  uniforms:{fill:{value:0},inner:{value:0},radius:{value:1},impact:{value:0}},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 coord;
   void main(){
    coord=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 coord;
   uniform float fill,inner,radius,impact;
   float line(float d,float width){return 1.-smoothstep(width,width+.04,abs(d));}
   void main(){
    float d=length(coord)*radius;
    if(d>radius)discard;
    float angle=atan(coord.y,coord.x)/6.283185;
    float tooth=abs(fract(angle*24.)-.5);
    float edge=min(radius-d,inner>0.?abs(d-inner):radius);
    float trim=max(line(edge,.075),line(edge-.27,.012));
    float tip=1.-smoothstep(.38,.45,tooth*1.7+abs(edge-.27));
    float clock=line(d-mix(inner,radius,fill),.064);
    float halo=exp(-edge*2.8);
    vec3 hot=mix(vec3(1.,.095,.075),vec3(1.,.48,.22),halo);
    float alpha=.32+.23*halo+.11*fill;
    if(d<inner){
     hot=vec3(.08,.94,.87);
     alpha=.07+.42*halo;
     clock=0.;
    }
    float ink=max(trim,tip);
    hot=mix(hot,vec3(1.,.86,.55),max(clock,tip));
    hot=mix(hot,vec3(1.,1.,.93),clock);
    gl_FragColor=vec4(hot,max(alpha,max(ink*.95,clock))*(1.-impact));
   }`
 });
 const disk=new T.Mesh(new T.PlaneGeometry(2,2),material);
 disk.rotation.x=-pi/2;disk.renderOrder=2;scene.add(disk);disk.visible=false;
 return disk
}
function crown(f){
 // All twelve chimes and both rims turn on one pivot.
 const wheel=group(f.root,0,.08,-.4),g=new Geo();
 g.ring(0,0,0,1.09,.019,0xffce81,64);
 g.ring(0,0,0,1.02,.011,0xffecd0,64);
 for(let i=0;i<12;i++){
  const a=i*tau/12,l=i%3===0?.34:.17;
  const point=(r,x=0)=>[sin(a)*r+cos(a)*x,cos(a)*r-sin(a)*x,0];
  g.tri(point(.96),point(1.1,-.065),point(1.1+l),0xffdc95);
  g.tri(point(.96),point(1.1+l),point(1.1,.065),0xd46b72)
 }
 g.mesh(wheel,2);
 const fins=new Geo();
 for(const s of [-1,1])for(let j=0;j<3;j++){
  const base=[s*(.74+j*.05),.32-j*.21,-.13],tip=[s*(1.84-j*.13),1.09-j*.69,-.59];
  const top=[s*1.32,.9-j*.57,-.33],ridge=[s*1.31,.58-j*.51,.02],low=[s*1.27,.32-j*.48,-.32];
  fins.tri(base,ridge,top,0x915aca);fins.tri(top,ridge,tip,0xe1b1ff);
  fins.tri(base,low,ridge,0x452e82);fins.tri(ridge,low,tip,0x7853b1);
  fins.rod(top,tip,.029,.005,0xffdc88);
  gem(fins,ridge[0],ridge[1],.05,.06,.13,0xffcc81)
 }
 for(const s of [-1,1]){
  fins.rod([s*.105,-.03,.72],[s*.34,.078,.613],.029,.004,0xffedc7);
  const cheek=[s*.49,-.04,.485],chin=[0,-.49,.5],ridge=[s*.29,-.31,.581];
  fins.tri(cheek,chin,ridge,0x63338b);
  fins.tri(cheek,ridge,[s*.37,-.45,.38],0xab60b4);
  fins.rod(cheek,ridge,.014,.022,0xffcb87);
  fins.rod(ridge,chin,.022,.012,0xffe2a1)
 }
 gem(fins,0,-.45,.546,.08,.14,0xffb964,.052);
 fins.mesh(f.root,2);
 f.wheel=wheel;resetTide(f)
}
function resetTide(f){
 Object.assign(f,{move:null,timer:.68,beat:0,notes:0,stun:0,evadeUntil:0,afterglow:0,flinch:0});
 f.warning.visible=false
}
function dangerAt(f){
 if(f.ray)return f.warning.visible&&dist(f.warning.position)<2.8&&abs(P.y-f.warning.position.y)<2.2;
 if(!f.boss)return f.warning.visible&&dist(f.p)<2.8&&P.y<f.p.y+1.9;
 if(!f.move)return false;
 const d=dist(f.warning.position);
 return d>=f.move.inner&&d<f.move.radius&&P.y<f.warning.position.y+1.75
}
function resonance(f){
 if(f.stun>0)return;
 if(++f.notes<3){tone(7+f.notes*3,.24);return}
 f.notes=0;f.stun=2.6;f.move=null;f.afterglow=0;f.timer=.55;
 f.warning.visible=false;f.evadeUntil=0;ecd[idx]=0;
 if(f.trial)trial.breaks++;
 music(7,12,16,19);pulse(f.p,0xffd576,3.5);
 notify('破奏 · 元素技就绪')
}
function startTide(f,d){
 const late=f.hp<=f.maxhp*.5;
 // Start with a targeted strike. Never spend a turn hitting empty ground at range.
 const kind=late&&d<tideMoves.ebb.radius&&f.beat%2===0?'ebb':d>6||f.beat%2===0?'fall':'surge';
 f.beat++;
 const move=f.move=tideMoves[kind],disk=f.warning;
 f.timer=f.windup=move.windup+(f.trial?-.12:.16);
 f.evadeUntil=0;
 disk.position.copy(f.p);
 if(kind==='fall')disk.position.set(P.x,f.trial?tideFloor:height(P.x,P.z),P.z);
 disk.position.y+=.15;
 disk.scale.setScalar(move.radius);
 const u=disk.material.uniforms;
 u.radius.value=move.radius;u.inner.value=move.inner;u.impact.value=u.fill.value=0;
 tone(-5,.22)
}
function tideImpact(f){
 const g=new Geo(),{radius,inner}=f.move;
 for(const r of inner?[radius-.12,inner+.12]:[radius-.12]){
  const count=Math.ceil(r*6);
  for(let i=0;i<count;i++){
   const a=i*tau/count;
   gem(g,r*sin(a),.04,r*cos(a),.056,i%2?.18:.35,i%2?0xff815c:0xffec9c,.056)
  }
 }
 const mesh=g.mesh(scene,2);
 mesh.position.copy(f.warning.position);
 const y=mesh.position.y;
 effects.push({mesh,d:.32,start:t,move:k=>{
  mesh.position.y=y+.72*k;mesh.scale.setScalar(1-k)
 }})
}
function updateTide(f,dt,d){
 const disk=f.warning,u=disk.material.uniforms;
 if(f.stun>0){f.stun=max(0,f.stun-dt);return}
 if(f.afterglow>0){
  f.afterglow=max(0,f.afterglow-dt);
  u.impact.value=1-f.afterglow/.27;disk.visible=f.afterglow>0
 }
 if(!f.move){
  if(d>3.2&&dist(f.home)<14){
   const p=f.p,step=min(dt*2.3,d-3.2)/d;
   p.y=solid.moveBody(p,(P.x-p.x)*step,(P.z-p.z)*step,f.size*.56,f.size*1.68)
  }
  f.timer-=dt;
  if(f.timer>0)return;
  startTide(f,d)
 }
 else f.timer-=dt;
 disk.visible=true;
 u.fill.value=clamp(1-f.timer/f.windup);
 if(f.timer<=.45&&f.timer+dt>.45)tone(2,.13);
 if(f.timer<=.22&&f.timer+dt>.22)tone(7,.12);
 if(f.timer>0)return;
 const danger=dangerAt(f);tideImpact(f);
 f.move=null;f.afterglow=.27;f.timer=f.trial?.89:1.45;
 tone(-12,.31);resolveStrike(f,danger)
}
function poseTide(f,dt){
 f.flinch=max(0,f.flinch-dt*6);
 const charge=f.move?1-f.timer/f.windup:0;
 const fallen=clamp(min(f.stun,2.6-f.stun)*5);
 f.root.position.y+=.55*charge-.95*fallen;
 f.root.rotation.x=.42*fallen-.14*f.flinch;
 f.wheel.rotation.z+=dt*(.21+charge*2.5)*(1-fallen);
 f.wheel.scale.setScalar(1+charge*.16-fallen*.19)
}
function tideHint(f){
 const dodge=touchControls?'点疾跑':'按 Shift';
 if(f.stun>0)return '破奏 · 伤害提升 50%　'+f.stun.toFixed(1)+' 秒';
 if(f.move){
  if(!dangerAt(f))return f.move.name+(dist(f.p)>=13?' · 已安全，靠近首领':' · 已离开危险区，继续攻击');
  const direction=f.move.inner?'靠近首领或退出外圈':'移出红圈';
  return f.move.name+' · '+direction+'　或在命中前'+dodge
 }
 if(dist(f.p)>=13)return '靠近首领进入攻击范围';
 return '连携、三连击或完美闪避 · 集齐三音破奏'
}

// Keep the trial above the coastal route. The lip extends past the exit line
// so that even a sprint crossing it finishes on solid ground.
const tideFloor=19,tideRadius=17;
let tideStage=null;
function buildTideStage(center){
 const root=group(),g=new Geo(),gold=0xffd588,sea=0x22618a,jade=0x72e1df;
 root.position.copy(center);
 solid.round('stage',center.x,center.z,tideFloor-.6,tideFloor,tideRadius+.6).enabled=()=>root.visible;
 const p=(a,r,h=0)=>[sin(a)*r,h,cos(a)*r];
 const band=(r,width,color,y=.018)=>g.ring(0,y,0,r,width,color,144,pi/2);
 g.rod([0,-.55,0],[0,-.03,0],16.5,17.55,sea,144);
 for(let i=0;i<144;i++){
  const a=i*tau/144,b=(i+1)*tau/144;
  let last=0;
  for(const [r,c] of [[3,0x4c93ad],[8,0x659eb8],[12,0x619ab7],[15,0x5290ad],[16.8,sea],[17.5,0x155a77]]){
   g.quad(p(a,last),p(a,r),p(b,r),p(b,last),i%6<3?c:c+0x030404);
   last=r
  }
 }
 for(const r of [3,8,12,15,15.3,16.6,17.45])band(r,.053,r===15||r===16.6?gold:jade);
 band(tideRadius,.21,gold);band(17.14,.09,0xfff4c9);
 for(let i=0;i<48;i++){
  const a=i*tau/48;
  function petal(r,tip,w,light,dark){
   const k=(r+tip)/2;
   for(const s of [-1,1])g.tri(p(a,r,.01),p(a+s*w,k,.01),p(a,tip,.01),s===1?light:dark)
  }
  if(i%4===0)petal(.45,i%12?6.9:10,.18,0x83baca,0x70afc7);
  if(i%2===0)petal(15,11,.05,0x72b2c2,0x65a6be);
  petal(15.32,16.6,.039,i%4?jade:gold,0xf5eee2);
  for(const s of [-1,1])g.rod(p(a,15.94,.04),p(a+s*.065,15.37,.04),.026,.026,gold,4)
 }
 band(.78,.12,gold);band(2.7,.09,gold);
 for(let i=0;i<12;i++){
  const a=(i+.5)*tau/12,[x,,z]=p(a,27),h=i%3?4.7:7.5;
  g.rod([x,-6,z],[x,0,z],.02,.94,sea);
  g.rod([x,0,z],[x,h,z],.94,.04,0xe3f5e4);
  g.rod([x,h-1.5,z],[x,h+.24,z],.31,.01,gold);
  for(let j=0;j<3;j++)g.ring(x,1-j*.4,z,1.28-j*.12,.13,gold,16,pi/2);
  gem(g,x,h+1,z,.41,.84,jade,.41);
  glow(root,x,h+1,z,2.3,0x74ffff)
 }
 g.mesh(root,2);
 return root
}

function drawTideMap(ctx,w,s,f){
 ctx.save();
 ctx.fillStyle='#172b46';ctx.fillRect(-w,-w,2*w,2*w);
 ctx.beginPath();ctx.arc(0,0,tideRadius*s,0,tau);
 ctx.fillStyle='#236782';ctx.fill();ctx.strokeStyle='#ffdc83';ctx.lineWidth=5;ctx.stroke();ctx.clip();
 ctx.strokeStyle='#b5f6ff55';ctx.lineWidth=2;
 for(const r of [6,12]){
  ctx.beginPath();ctx.arc(0,0,r*s,0,tau);ctx.stroke()
 }
 if(f.move){
  const pos=f.warning.position,{radius,inner}=f.move;
  ctx.translate((pos.x-f.home.x)*s,(pos.z-f.home.z)*s);
  ctx.beginPath();ctx.arc(0,0,radius*s,0,tau);
  if(inner){ctx.moveTo(inner*s,0);ctx.arc(0,0,inner*s,0,tau,true)}
  ctx.fillStyle='#ec354cb0';ctx.fill('evenodd');ctx.strokeStyle='#ffba94';ctx.lineWidth=3;ctx.stroke()
 }
 ctx.restore()
}
