'use strict';
const T=THREE, $=s=>document.getElementById(s), V=(...a)=>new T.Vector3(...a), pi=Math.PI, tau=pi*2,
 {sin,cos,abs,min,max,hypot,sqrt,atan2,floor,pow}=Math,clamp=(a,l=0,h=1)=>min(h,max(l,a)),mix=(a,b,t)=>a+(b-a)*t;
let seed=51932;
function rand(a=0,b=1){seed=seed*16807%2147483647;return mix(a,b,seed/2147483647)}
const pick=a=>a[floor(rand(0,a.length))],rgb=c=>typeof c==='number'?[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]:c,
 tint=(c,k)=>rgb(c).map(x=>x*k),blend=(a,b,f)=>rgb(a).map((x,i)=>mix(x,rgb(b)[i],f));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.055,395),render=new T.WebGLRenderer({antialias:true,canvas:$('view'),alpha:false});
const qualityNames={high:'精细',low:'流畅',auto:'自动'};
let detail='high';
try{
 const stored=localStorage.getItem('fj-detail');
 if(Object.hasOwn(qualityNames,stored))detail=stored
}catch{}
let highQuality=detail!=='low';
const renderScales=[1,.85,.7,.56];
const intervals=[];
let scaleIndex=0,recentFps=0,recentP95=0,elapsedMs=0,fastWindows=0;
function resetSamples(){
 elapsedMs=0;intervals.length=0;fastWindows=0
}
// Use real frame intervals before simulation clamping. Discard pauses and long stalls.
function sampleFrame(ms){
 if(document.hidden||ms<=0||ms>500){resetSamples();return}
 elapsedMs+=ms;intervals.push(ms);
 if(elapsedMs<2000)return;
 const fps=intervals.length*1000/elapsedMs;
 intervals.sort((a,b)=>a-b);
 recentP95=Math.round(intervals[Math.ceil(intervals.length*.95)-1]);
 recentFps=Math.round(fps);
 elapsedMs=0;intervals.length=0;
 if(detail==='high')return;
 // Android starts in low mode. Keep its smaller buffer within two scale steps.
 const limit=detail==='low'?2:renderScales.length-1;
 fastWindows=fps>48&&recentP95<30?fastWindows+1:0;
 if((fps<28||recentP95>55)&&scaleIndex<limit)scaleIndex++;
 else if(fastWindows>=4&&scaleIndex>0)scaleIndex--;
 else return;
 resize()
}
function nextQuality(){
 detail=({high:'low',low:'auto',auto:'high'})[detail];
 highQuality=detail!=='low';scaleIndex=0;recentFps=recentP95=0;
 try{localStorage.setItem('fj-detail',detail)}catch{}
 resize()
}
const dusk={value:0},night={value:0};
const rain={value:0},wet={value:0},clearing={value:0};
// One overhead depth pass for the whole town. +V points north, toward -Z.
const roofMap=new T.WebGLRenderTarget(1024,1024,{depthTexture:new T.DepthTexture(1024,1024)});
const roofShader=`
 uniform sampler2D roof;
 float shelter(vec2 xz){
  vec2 at=vec2(xz.x,-xz.y-20.)/160.+.5;
  return max(0.,99.-140.*texture2D(roof,at).x);
 }`;
try{night.value=localStorage.getItem('fj-sky')==='night'?1:0;dusk.value=localStorage.getItem('fj-sky')==='dusk'?1:0}catch{}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?66:53;camera.updateProjectionMatrix();
 resetSamples();
 const ratio=highQuality?min(max(1.35,devicePixelRatio),2,2304/innerWidth,1440/innerHeight):min(devicePixelRatio,1.25,1280/innerWidth,880/innerHeight);
 render.setPixelRatio(ratio*renderScales[scaleIndex]);render.setSize(innerWidth,innerHeight);
}
onresize=resize;resize();
const time={value:0},light=V(-.63,.92,.38).normalize(),shadowCam=new T.OrthographicCamera(-55,55,55,-55,1,190),
 depth=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048)});

const uniforms={dusk,night,rain,wet,roof:{value:roofMap.depthTexture},focus:{value:V()},t:time,shadowTex:{value:depth.depthTexture},sunMatrix:{value:new T.Matrix4()},sun:{value:light}};
// Only the active character casts into this small sun-aligned map.
const footCam=new T.OrthographicCamera(-2.25,2.25,2.25,-2.25,.1,14),
 footDepth=new T.WebGLRenderTarget(512,512,{depthTexture:new T.DepthTexture(512,512)}),
 silhouette=new T.MeshBasicMaterial({side:T.DoubleSide}),
 lakeCam=new T.PerspectiveCamera(),lake=new T.WebGLRenderTarget(480,270),look=V();
footCam.layers.set(1);lakeCam.layers.set(2);
Object.assign(uniforms,{reflectReady:{value:0},actorMatrix:{value:new T.Matrix4()},actorMap:{value:footDepth.depthTexture},
 rich:{value:0},mirrorPass:{value:0},reflection:{value:lake.texture},reflected:{value:new T.Matrix4()}});
let lakeFrame=0;
function environmentPass(){
 let actor=models[idx].root;
 if(!actor.layers.isEnabled(1))actor.traverse(o=>o.layers.enable(1));
 footCam.position.copy(P).addScaledVector(light,6);footCam.position.y+=.84;
 footCam.lookAt(P.x,P.y+.84,P.z);footCam.updateMatrixWorld();
 uniforms.actorMatrix.value.multiplyMatrices(footCam.projectionMatrix,footCam.matrixWorldInverse);
 scene.overrideMaterial=silhouette;render.setRenderTarget(footDepth);render.render(scene,footCam);
 scene.overrideMaterial=null;render.setRenderTarget(null);
 if(inside){lakeFrame=0;return}
 // Layer 2 contains only scenery. Reproject cached reflections between updates.
 uniforms.reflectReady.value=zoom>=1.35&&camera.position.y>0?1:0;
 if(zoom<1.35||camera.position.y<=0){lakeFrame=0;return}
 camera.getWorldDirection(look);look.y*=-1;
 let gap=lakeCam.position.distanceToSquared(V(camera.position.x,-camera.position.y,camera.position.z));
 let align=lakeCam.getWorldDirection(V()).dot(look);
 let interval=gap<.00001&&align>.999999?60:3;
 if(lakeFrame++ && lakeCam.projectionMatrix.equals(camera.projectionMatrix) && gap<.25 && align>.991 && lakeFrame%interval!==0)return;
 lake.setSize(Math.round(320*camera.aspect),320);
 lakeCam.projectionMatrix.copy(camera.projectionMatrix);
 lakeCam.position.copy(camera.position);lakeCam.position.y*=-1;
 lakeCam.up.set(0,-1,0);lakeCam.lookAt(look.add(lakeCam.position));lakeCam.updateMatrixWorld();
 uniforms.reflected.value.multiplyMatrices(lakeCam.projectionMatrix,lakeCam.matrixWorldInverse);
 uniforms.mirrorPass.value=1;render.setRenderTarget(lake);render.render(scene,lakeCam);
 uniforms.mirrorPass.value=0;render.setRenderTarget(null);
}
function paint(style){
 return new T.ShaderMaterial({uniforms,defines:{STYLE:style},side:T.DoubleSide,
 vertexShader:`
 attribute vec3 col;attribute float sway;
 uniform float t;uniform mat4 sunMatrix;uniform vec3 sun;
 #if STYLE==8 || defined(HOUSE)
 varying vec3 localPoint;
 #endif
 varying float finish;varying vec2 coord;varying vec3 norm;varying vec3 color,pos;varying vec4 sh;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 coord=uv;finish=sway;
 #if STYLE==8 || defined(HOUSE)
 localPoint=position;
 #endif
 #if STYLE==1 || STYLE==4
 p.x+=max(0.,sway)*(.54*sin(p.z*1.9+t*2.45)+.42*sin(p.z*.55+p.x*1.44+t*3.1)+.55);
 #endif
 #if STYLE==3
 p.y+=.07*sin(p.x*5.+p.z*3.+t*4.)*(1.-smoothstep(.0,.67,p.y));
 #endif
 pos=p.xyz;sh=sunMatrix*p;
 vec3 n=normalize(mat3(modelMatrix)*normal);sh=sunMatrix*(p+vec4(n*.087,0.));
 norm=n;float nl=dot(n,sun);
 float v=.36+.52*nl+.15*n.y;
 #if STYLE==2
 v=.19+.62*smoothstep(-.23,.02,nl)+.10*n.y;
 // Palette swatches from world.js distinguish metal and luminous inlays.
 finish=distance(col,vec3(1.,.7804,.3922))<.005?1.:
        distance(col,vec3(.1333,1.,.9216))<.005?2.:0.;
 if(distance(col,vec3(1.,.851,.757))<.01)v=.68+.19*nl;
 #endif
 color=col*mix(vec3(.61,.68,.85),vec3(1.11,1.064,1.01),clamp(v,0.,1.));
 #if STYLE==6
 if(distance(col,vec3(1.,.784,.482))<.008)color=vec3(1.36,.83,.41);
 #endif
 if(sway<0.)color=col;
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:`
 #if STYLE==8 || defined(HOUSE)
 varying vec3 localPoint;
 #endif
 varying float finish;varying vec2 coord;varying vec3 norm;varying vec3 color,pos;varying vec4 sh;
 uniform sampler2D leafMap,grain,shadowTex;uniform float t;uniform vec3 focus;uniform mat4 actorMatrix;uniform sampler2D actorMap;uniform float rich,mirrorPass,dusk,night,rain,wet;
 ${roofShader}
 uniform vec3 sun;
 #if STYLE==5 || STYLE==8
 uniform sampler2D limestoneMap,oakMap,linenMap,plaqueA,plaqueB,plaqueC;
 // Recover a local frame even when adjacent planks use different UV axes.
 float relief(vec3 tex,vec2 uv,vec3 N){
  vec3 x=dFdx(pos),y=dFdy(pos);
  vec2 a=dFdx(uv),b=dFdy(uv);
  vec3 T=cross(y,N)*a.x+cross(N,x)*b.x;
  vec3 B=cross(y,N)*a.y+cross(N,x)*b.y;
  float scale=inversesqrt(max(1.e-16,max(dot(T,T),dot(B,B))));
  vec2 bump=tex.rg*2.-1.;
  vec3 lit=normalize(N+(T*bump.x+B*bump.y)*scale);
  return 1.+.72*(tex.b-.5)+.6*dot(lit-N,sun);
 }
 #endif
 float sha(vec3 q,vec2 off){return step(q.z-.00085,texture2D(shadowTex,q.xy+off/2048.).x);}
 void main(){
 float d=length(cameraPosition-pos);
 #if STYLE!=2 && STYLE!=3
 if(mirrorPass>.5 && pos.y<0.)discard;
 #endif
 vec3 c=color;
 #if STYLE==4
 vec4 leaf=texture2D(leafMap,coord);
 if(leaf.a<.45) discard;
 // Feather foliage crossing the play camera, preserving the reflection pass.
 if(mirrorPass<.5 && d<12.){
  vec3 axis=focus-cameraPosition,ray=pos-cameraPosition;
  float along=dot(axis,ray)/max(.01,dot(axis,axis));
  if(along>=0. && along<1.){
   float width=length(ray-along*axis);
   float radius=mix(.66,1.28,along);
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   if(smoothstep(radius,radius+.42,width)<noise)discard;
  }
 }
 c*=.54+.72*leaf.r;
 #elif STYLE==1
 float sheen=pow(max(.0,dot(normalize(cameraPosition-pos),vec3(.53,-.77,-.32))),3.);
 c+=vec3(.19,.19,.06)*sheen;
 #elif STYLE==8
 vec3 N=normalize(norm);
 vec3 view=normalize(cameraPosition-pos);
 float edge=pow(1.-clamp(dot(N,view),0.,1.),3.);
 float spec=max(0.,dot(N,normalize(view+sun)));
 if(finish>5.5){
  if(finish<6.5)c=texture2D(plaqueA,coord).rgb;
  else if(finish<7.5)c=texture2D(plaqueB,coord).rgb;
  else c=texture2D(plaqueC,coord).rgb;
  c*=1.12;
 }else if(finish>4.5)c=vec3(1.54,1.14,.54);
 else if(finish>3.5){
  c+=vec3(.52,.88,1.)*(.43*edge+.27*smoothstep(.32,.59,N.y))+.91*pow(spec,48.);
 }else if(finish>2.5){
  c+=vec3(.98,.69,.31)*(.32*edge+.63*pow(spec,23.));
 }else if(finish>1.5){
  c*=relief(texture2D(linenMap,coord).rgb,coord,N);
  c+=vec3(.094,.066,.044)*edge;
 }else if(finish>.5)c*=relief(texture2D(oakMap,coord).rgb,coord,N);
 #elif STYLE>=5
 vec2 uvw=pos.xz+vec2(.31,.72)*pos.y;
 #if STYLE==5
 if(abs(norm.y)<.86)uvw=vec2(pos.x*.74-pos.z*.49,pos.y*.8+pos.x*.18);
 #endif
 vec3 n=texture2D(grain,uvw*.15).rgb-.5;
 vec3 low=texture2D(grain,uvw*.039).rgb-.5;
 #if STYLE==5
 c*=1.+dot(n,vec3(.19,.19,.11))+low.r*.22;
 c+=vec3(.08,.035,-.054)*smoothstep(.07,.28,n.r+low.r);
 c*=mix(vec3(.49,.71,.76),vec3(1.),smoothstep(-.2,1.1,pos.y+n.b));
 float slope=1.-abs(norm.y);
 vec3 strata=texture2D(grain,(pos.xz*.21+pos.y*vec2(.04,.16))*.57).rgb-.5;
 float ledge=smoothstep(-.21,.12,strata.b+.4*strata.g+low.b*.56+.23*n.r);
 c*=1.+slope*(.23*ledge-.13+.29*strata.g+.15*strata.r);
 c=mix(c,vec3(.44,.68,.264)*(.93+strata.r),.47*smoothstep(.13,.37,slope)*smoothstep(.54,.81,norm.y+.33*low.r+.24*strata.b));
 if(length(pos.xz-vec2(0.,-54.))<15.5 && slope<.12){
  vec2 stoneUV=pos.xz*.63;
  c*=mix(1.,relief(texture2D(limestoneMap,stoneUV).rgb,stoneUV,normalize(norm)),1.-smoothstep(7.,23.,d));
  vec2 uv=pos.xz*vec2(2.42,3.83)+.052*n.rg;
  uv.x+=.5*mod(floor(uv.y),2.);
  vec2 xy=abs(fract(uv)-.5);
  float seam=smoothstep(.38,.49,max(xy.x,xy.y)+.047*length(xy));
  float tone=texture2D(grain,floor(uv)*.29).r;
  c=mix(c,c*(.84+.32*tone-.29*seam+.09*step(.81,fract(uv.y))),1.-smoothstep(6.,24.,d));
 }
 #elif STYLE==6
 float horiz=smoothstep(.8,.95,abs(norm.y));
 vec2 uvw2=mix(vec2(pos.x*abs(norm.z)+pos.z*abs(norm.x),pos.y),pos.xz,horiz);
 vec2 tile=uvw2*mix(vec2(1.3,2.55),vec2(1.05,1.35),horiz);
 tile.x+=.5*mod(floor(tile.y),2.);
 vec2 edges=abs(fract(tile)-.5),aa=fwidth(tile);
 vec2 seams=smoothstep(.471-aa,.5+aa,edges);
 float grout=max(seams.x,seams.y)*(1.-smoothstep(.09,.48,max(aa.x,aa.y)));
 float stone=smoothstep(.33,.62,c.b)*smoothstep(.41,.72,c.r);
 float relief=(smoothstep(.411,.461,edges.y)*sign(fract(tile.y)-.5)+smoothstep(.427,.47,edges.x)*sign(.5-fract(tile.x)))*(1.-smoothstep(.024,.15,aa.y));
 float polish=texture2D(grain,uvw2*.82).b-.5;
 c*=.99+.137*n.g+.12*n.r+.12*polish+stone*(.21*(texture2D(grain,floor(tile)*.153).g-.5)-.26*grout+.092*relief);
 if(c.b>1.27*c.r && abs(norm.y)>.11 && abs(norm.y)<.88){
  vec2 row=uvw2*vec2(2.9,2.6);
  row.x+=.5*mod(floor(row.y),2.);
  float arc=fract(row.y)-.38*pow(abs(fract(row.x)-.5),2.);
  c*=1.+(.14*step(.92,arc)-.22*(1.-smoothstep(.0,.13,arc))-.12*step(.93,fract(row.x)))*(1.-smoothstep(12.,45.,d));
 }
 if(c.r>1.25)c*=.82+.29*fract(pos.y*1.53);
 if(c.r>1.32*c.b && c.g>.45 && c.b<.54)c+=vec3(.32,.25,.11)*pow(max(.0,dot(norm,normalize(sun+normalize(cameraPosition-pos)))),14.);

 #else
 vec3 rock=texture2D(grain,vec2(pos.x*.097+pos.z*.053,pos.y*.021+pos.z*.015)+.04*low.br).rgb-.5;
 float crag=rock.r*.56+low.b*.73+n.b*.24+rock.b*.32;
 float green=smoothstep(.52,.69,abs(norm.y)+crag*.54-.014*max(0.,pos.y-17.));
 c=mix(c*vec3(.93,.89,1.12),vec3(.27,.675,.416),green*.77);
 c*=.96+crag*.39+rock.g*.18+low.r*.36+.128*smoothstep(.03,.075,crag);
 c=mix(c,vec3(.662,.857,.973),.59*(1.-smoothstep(-1.,15.,pos.y+3.*low.r)));
 c=mix(c,vec3(.91,.966,1.)*(.83+.17*norm.y),smoothstep(37.,39.,pos.y+low.r*14.+low.b*7.+norm.y*6.));
 #endif
 #elif STYLE==2
 vec3 eye=normalize(cameraPosition-pos),N=normalize(norm);
 float edge=1.-abs(dot(eye,N));
 float spec=max(0.,dot(normalize(eye+sun),N));
 vec3 rim=mix(vec3(.33,.24,.12)+dusk*vec3(.18,.02,.0),vec3(.21,.38,.68),night);
 c+=rim*smoothstep(.59,.97,edge)*max(.0,.52+N.y-.6*N.x);
 if(finish>.5&&finish<1.5){
  float sky=reflect(-eye,N).y;
  c*=.76+.29*smoothstep(-.21,.04,sky);
  c+=vec3(.61,.50,.26)*(smoothstep(.92,.996,spec)+.34*smoothstep(.45,.58,sky));
 }else if(finish<.5)c+=vec3(.10,.14,.19)*wet*smoothstep(.87,1.,spec)*max(0.,N.y);
 #endif
 #if STYLE!=3
 float sunlit=smoothstep(-.15,.72,dot(norm,sun));
 c*=mix(vec3(1.),mix(vec3(.80,.70,.94),vec3(1.21,.91,.67),sunlit),dusk);
 #endif
 #if STYLE!=2 && STYLE!=3
 vec3 q=sh.xyz*.5+.5;
 float a=smoothstep(.0,.06,.5-max(abs(q.x-.5),abs(q.y-.5)));
 if(a>0. && d<105.){
 vec2 fuv=fract(q.xy*2048.-.5);
 q.xy-=fuv/2048.;
 float f=mix(mix(sha(q,vec2(0)),sha(q,vec2(1,0)),fuv.x),mix(sha(q,vec2(0,1)),sha(q,vec2(1,1)),fuv.x),fuv.y);
 f+=sha(q,vec2(-.6,.3))+sha(q,vec2(.7,1.6))+sha(q,vec2(1.45,-.6));
 c*=mix(vec3(1.),mix(vec3(.59,.69,.86),vec3(.57,.55,.86),dusk),a*(1.-f*.25)*(1.-rain*.48));
 }
 if(rich>.5 && mirrorPass<.5 && distance(pos,focus)<4.){
  vec3 s=(actorMatrix*vec4(pos,1.)).xyz*.5+.5;
  if(max(abs(s.x-.5),abs(s.y-.5))<.496){
   float shade=0.;
   for(int i=0;i<4;i++){
    vec2 delta=vec2(mod(float(i),2.),floor(float(i)/2.))-.5;
    shade+=step(texture2D(actorMap,s.xy+delta/334.).x+.001,s.z);
   }
   c*=mix(vec3(1.),vec3(.50,.59,.75),shade*.25);
  }
 }
 #ifdef HOUSE
 // Warm spill on the plaster around five recessed window bays.
 if(localPoint.z>1.86){
  vec2 pane=vec2(abs(localPoint.x),localPoint.y);
  vec2 upper=vec2(min(pane.x,abs(pane.x-1.56)),pane.y-4.421);
  vec2 lower=pane-vec2(1.56,1.55);
  float falloff=min(dot(upper,upper),dot(lower,lower));
  float spill=exp(-1.52*falloff)*smoothstep(1.86,2.1,localPoint.z);
  c*=1.-.21*smoothstep(4.83,5.64,pane.y)*(1.-smoothstep(5.64,6.1,pane.y));
  c+=vec3(1.,.52,.16)*spill*(.064+.63*dusk);
  if(color.r>1.25)c=max(c,vec3(1.55,1.04,.48)*dusk);
 }
 #endif
 #if STYLE==8
 // Both lamps are symmetric in the shop's local coordinates.
 vec3 offset=vec3(abs(localPoint.x)-1.204,localPoint.y-1.79,localPoint.z-.87);
 float lightPool=1./(1.+3.5*dot(offset,offset));
 float underRoof=smoothstep(.6,.95,localPoint.y)*(1.-smoothstep(1.99,2.31,localPoint.y));
 c+=(c+vec3(.14,.10,.04))*vec3(1.,.73,.43)*(.24*underRoof+.74*lightPool)*(1.+dusk*.8);
 if(finish>4.5&&finish<5.5)c=max(c,vec3(1.37,1.07,.59));
 #endif
 #elif STYLE==3
 // Across-stream coordinates stay attached to both bends of the cliff.
 vec2 flow=vec2(finish*.247,(pos.y+t*4.6)*.053);
 float drift=texture2D(grain,flow*.53).r-.5;
 vec3 froth=texture2D(grain,flow+vec2(drift*.081,.089*t)).rgb;
 float streak=smoothstep(.47,.74,.66*froth.r+.34*froth.b+drift*.21);
 c=mix(c,vec3(.82,1.05,1.11),streak*.86);
 c+=.17*(froth.g-.5);
 c*=mix(vec3(1.),vec3(.41,.63,.86),night);
 #endif
 #if STYLE!=3 && STYLE!=7
 if(rich>.5){
  vec2 cloudUV=(pos.xz+(92.-pos.y)*sun.xz/sun.y)*(.117/92.)+vec2(.0023,.0008)*t;
  float shade=smoothstep(.57,.8,texture2D(grain,cloudUV).r);
  vec3 ambient=mix(vec3(1.,.62,.34),vec3(.39,.70,1.),norm.y*.5+.5);
  c+=ambient*(.021+.026*(1.-abs(norm.y)))*(.4+c);
  c*=1.-shade*vec3(.164,.117,.068);
 }
 #endif
 float fog=1.-exp(-.0051*max(d-6.,0.)-.000021*d*d);
 #if STYLE==7
 fog=clamp(.16+.00365*d-.0067*pos.y+low.b*.07,.16,.94);
 #endif
 vec3 haze=mix(vec3(.49,.777,.97),vec3(.83,.925,1.),smoothstep(80.,220.,d));
 if(dusk>.5){
  float warmth=pow(max(dot(normalize(pos-cameraPosition),sun),0.),6.);
  haze=mix(vec3(.67,.54,.77),vec3(1.13,.64,.42),warmth);
  fog=1.-(1.-fog)*exp(-.004*d*warmth);
 }
 if(night>.5){
  haze=mix(vec3(.11,.18,.395),vec3(.31,.38,.63),smoothstep(65.,210.,d));
  #if STYLE!=3
   float pier=abs(pos.x)-2.15;
   float along=mod(pos.z+4.,8.)-4.;
   float lantern=exp(-.45*(pier*pier+along*along))*step(-43.,pos.z)*step(pos.z,1.);
   float plaza=exp(-.052*dot(pos.xz-vec2(0.,-49.),pos.xz-vec2(0.,-49.)));
   c*=vec3(.295,.415,.71);
   c+=(c+vec3(.19,.13,.05))*vec3(1.65,.72,.18)*(lantern+.85*plaza);
   #ifdef HOUSE
    if(localPoint.z>1.86){
     vec2 pane=vec2(abs(localPoint.x),localPoint.y);
     vec2 upper=vec2(min(pane.x,abs(pane.x-1.56)),pane.y-4.421);
     vec2 lower=pane-vec2(1.56,1.55);
     c+=vec3(1.,.43,.106)*exp(-1.7*min(dot(upper,upper),dot(lower,lower)));
     if(color.r>1.25)c=vec3(1.68,1.08,.48);
    }
   #endif
   #if STYLE==8
    c+=vec3(.99,.46,.13)*(.31*underRoof+1.22*lightPool);
    if(finish>4.5&&finish<5.5)c=vec3(1.78,1.07,.44);
   #endif
  #endif
 }
 if(rain>0.){
  c*=mix(vec3(1.),vec3(.67,.78,.91)+night*.105,rain);
  haze=mix(haze,mix(vec3(.68,.79,.89),vec3(.163,.236,.39),night),rain);
  fog=1.-(1.-fog)*exp(-.011*rain*max(0.,d-4.));
 }
 #if STYLE==5 || STYLE==6
 if(wet>0. && norm.y>.72 && pos.y+.16>=shelter(pos.xz)){
  // Broken patches of water reflect more sky at grazing angles.
  vec2 film=texture2D(grain,pos.xz*.074).rg;
  float pool=wet*smoothstep(.37,.65,film.x+.22*(film.y-.5))*smoothstep(.72,.96,norm.y);
  float grazing=1.-abs(normalize(cameraPosition-pos).y);
  vec3 sheen=mix(mix(vec3(.76,.885,1.),vec3(.98,.72,.65),dusk),vec3(.25,.43,.76),night);
  c=mix(c*(1.-.16*wet),sheen,pool*(.075+.51*grazing*grazing));
 }
 #endif
 #if STYLE==2
 if(finish>1.5)c+=vec3(.04,.48,.51)*(.35+.65*night+.1*sin(t*2.8+pos.y));
 #endif
 gl_FragColor=vec4(mix(c,haze,fog),1.);
 }`});
}
const mats=[0,1,2,3,4,5,6,7,8].map(paint);
function group(parent=scene,x=0,y=0,z=0){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
// Geometry is batched by material. Rings run counterclockwise when viewed from above.
class Geo{
 constructor(){this.p=[];this.c=[];this.n=[];this.w=[]}
 tri(a,b,c,col,n,w=0){
 if(!n){
 let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],l=c[2]-a[2];
 n=[y*l-z*v,z*u-x*l,x*v-y*u];let h=hypot(...n)||1;n=n.map(k=>k/h)
 }
 this.p.push(...a,...b,...c);if(typeof n[0]==='object')this.n.push(...n[0],...n[1],...n[2]);else this.n.push(...n,...n,...n);
 if(typeof col[0]==='object')this.c.push(...col[0],...col[1],...col[2]);else{let k=rgb(col);this.c.push(...k,...k,...k)}
 if(typeof w==='number')this.w.push(w,w,w);else this.w.push(...w)
 }
 quad(a,b,c,d,col,n,w){this.tri(a,b,c,col,n,w);this.tri(a,c,d,col,n,w)}
 // profiles [height, radius x, radius z, offset x, offset z, color of band above]
 lathe(x,y,z,rows,col,N=10,rot=0,jitter=0){
 let last,prev;
 for(let row of rows){
 let [h,r,s=r,dx=0,dz=0]=row, ring=[];
 for(let i=0;i<N;i++){
 let a=tau*i/N+rot,k=1+rand(-jitter,jitter);
 ring.push([x+dx+sin(a)*r*k,y+h+rand(-jitter,jitter)*r*.45,z+dz+cos(a)*s*k])
 }
 if(last)for(let i=0;i<N;i++){let j=(i+1)%N,cc=prev[5]??col;
 if(prev[1])this.tri(last[i],last[j],ring[i],cc);
 if(r)this.tri(last[j],ring[j],ring[i],cc)}
 last=ring;prev=row
 }
 return this
 }
 ball(x,y,z,r,h,d,c,N=8,L=5,j=0){
 let ar=[];for(let i=0;i<=L;i++){let a=i*pi/L,k=i===L?0:sin(a);ar.push([-h*cos(a),r*k,d*k])}
 return this.lathe(x,y,z,ar,c,N,0,j)
 }
 rod(a,b,r,s,c,N=7){
 let A=V(...a),B=V(...b),u=B.clone().sub(A).normalize(),v=V(abs(u.x)<.9?1:0,abs(u.x)<.9?0:1,0).cross(u).normalize(),w=V().crossVectors(u,v);
 let pts=(p,k,i)=>p.clone().addScaledVector(v,k*cos(tau*i/N)).addScaledVector(w,k*sin(tau*i/N)).toArray()
 for(let i=0;i<N;i++){
 let l=pts(A,r,i),m=pts(A,r,i+1),n=pts(B,s,i+1),o=pts(B,s,i);
 this.quad(l,m,n,o,c);this.tri(o,n,b,c);this.tri(m,l,a,c)
 }return this
 }
 box(x,y,z,w,h,d,c,a=0){
 let pts=[];for(let k of [-1,1])for(let [i,l] of [[-1,1],[1,1],[1,-1],[-1,-1]])
 pts.push([x+(w*i*cos(a)+d*l*sin(a))/2,y+h*k/2,z+(d*l*cos(a)-w*i*sin(a))/2]);
 for(let i=0;i<4;i++){let j=(i+1)%4;this.quad(pts[i],pts[j],pts[j+4],pts[i+4],c)}
 this.quad(...pts.slice(4),c);this.quad(...pts.slice(0,4).reverse(),c);return this
 }
 ring(x,y,z,r,width,c,N=48,tilt=0){
 const p=(i,k)=>[x+k*cos(i*tau/N),y+k*sin(i*tau/N)*cos(tilt),z+k*sin(i*tau/N)*sin(tilt)]
 for(let i=0;i<N;i++)this.quad(p(i,r),p(i+1,r),p(i+1,r-width),p(i,r-width),c,[0,1,0],-1);
 return this
 }
 geometry(){
 let g=new T.BufferGeometry();
 for(let [key,a,n] of [['position',this.p,3],['normal',this.n,3],['col',this.c,3],['sway',this.w,1]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
 if(this.indices)g.setIndex(this.indices);
 this.p=this.n=this.c=this.w=this.indices=null;return g
 }
 mesh(parent=scene,style=0){
 let m=new T.Mesh(this.geometry(),mats[style]);parent.add(m);return m
 }
}
// Static world-space geometry. Keep per-part culling for every camera, including reflections.
const multiDraw=render.capabilities.isWebGL2&&render.extensions.has('WEBGL_multi_draw');
function staticBatch(parts,style){
 if(!multiDraw){
  for(const part of parts)part.mesh(scene,style);
  return
 }
 const vertices=parts.reduce((n,p)=>n+p.w.length,0);
 const indices=parts.reduce((n,p)=>n+(p.indices?.length||0),0);
 const group=new T.BatchedMesh(parts.length,vertices,indices,mats[style]);
 group.sortObjects=false;
 for(const part of parts)group.addGeometry(part.geometry());
 scene.add(group)
}
let shadowLeaves;
function bake(leaves){
 // Freeze the set of static casters before adding actors, sky and effects.
 shadowLeaves=leaves;
 scene.traverse(o=>{o.layers.enable(4);o.layers.enable(2)});
 shadowCam.layers.set(4);
 const top=new T.OrthographicCamera(-80,80,80,-80,1,141);
 top.position.set(0,100,-20);top.up.set(0,0,-1);top.lookAt(0,0,-20);
 top.layers.set(4);
 leaves.visible=false;
 scene.overrideMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
 render.setRenderTarget(roofMap);render.render(scene,top);render.setRenderTarget(null);
 scene.overrideMaterial.dispose();scene.overrideMaterial=null;
 leaves.visible=true;
 refreshLight()
}
function refreshLight(){
 const leaves=shadowLeaves;
 if(night.value)light.set(-.31,.33,-1).normalize();
 else if(dusk.value)light.set(-.52,.32,-1).normalize();
 else light.set(-.63,.92,.38).normalize();
 shadowCam.position.copy(light).multiplyScalar(100).add(V(0,3,-10));shadowCam.lookAt(0,3,-10);shadowCam.updateMatrixWorld();
 uniforms.sunMatrix.value.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse);
 lakeFrame=0;
 leaves.visible=false;
 let m=new T.MeshBasicMaterial({side:T.DoubleSide});
 scene.overrideMaterial=m;render.setRenderTarget(depth);render.render(scene,shadowCam);
 scene.overrideMaterial=null;m.dispose();
 const pass=new T.Scene(),original=leaves.material;
 leaves.visible=true;pass.add(leaves);
 leaves.material=new T.MeshBasicMaterial({map:uniforms.leafMap.value,side:T.DoubleSide,alphaTest:.45});
 render.autoClear=false;render.render(pass,shadowCam);render.autoClear=true;
 leaves.material.dispose();leaves.material=original;scene.add(leaves);render.setRenderTarget(null)
}
function atmosphere(){
 const tex=new T.TextureLoader().load(cloudImage);tex.wrapS=T.RepeatWrapping;
 let sky=new T.Mesh(new T.SphereGeometry(340,48,30),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk,night,rain,clearing,sun:uniforms.sun,clouds:{value:tex},t:time,grain:uniforms.grain,rich:uniforms.rich},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 dir;uniform sampler2D clouds,grain;uniform float t,rich,dusk,night,rain,clearing;uniform vec3 sun;
 // Sample a wind-advected cloud layer with fine erosion around the contours.
 // Sparse stars on a stereographic projection, with independent twinkle phases.
 float stars(vec2 p){
  vec2 tile=floor(p),q=fract(p)-.5;
  float r=fract(sin(dot(tile,vec2(41.72,119.98)))*4375.318);
  q+=.66*(fract(r*vec2(91.55,53.27))-.5);
  float power=smoothstep(.913,1.,r)*(.75+.25*sin(t*2.+r*617.));
  return power*(exp(-dot(q,q)*190.)+.22*exp(-dot(q,q)*25.));
 }
 float vapor(vec3 p){
  vec2 uv=p.xz*.117+vec2(.0023,.0008)*t;
  vec3 noise=texture2D(grain,uv+p.y*vec2(.027,.019)).rgb;
  float detail=texture2D(grain,uv*2.51-p.y*.098).r;
  float field=noise.r+.34*(detail-.5)+.13*(noise.b-.5);
  return smoothstep(.545,.735,field-.16*abs(p.y-.5)*2.);
 }
 void main(){
 vec3 u=normalize(dir);float h=max(0.,u.y);
 vec3 c=mix(vec3(.965,.965,.91),vec3(.22,.735,.988),smoothstep(-.08,.245,h));
 c=mix(c,vec3(.043,.315,.815),smoothstep(.12,.68,h));
 float s=clamp(dot(u,sun),0.,1.);
 float sunset=pow(s,5.);
 vec3 horizon=mix(vec3(1.,.64,.63),vec3(1.,.78,.42),sunset);
 vec3 twilight=mix(horizon,vec3(.53,.39,.76),smoothstep(.04,.42,h));
 twilight=mix(twilight,vec3(.106,.14,.42),smoothstep(.27,.82,h));
 c=mix(c,twilight,dusk);
 if(night>.5){
  vec2 uv=u.xz/(1.+h);
  float dust=texture2D(grain,uv*.68).r;
  float belt=exp(-19.*pow(abs(u.y-.62+.41*u.x+.18*u.z+.33*(dust-.5)),2.));
  c=mix(vec3(.32,.38,.65),vec3(.06,.105,.3),smoothstep(.01,.36,h));
  c=mix(c,vec3(.024,.028,.136),smoothstep(.26,.95,h));
  c+=belt*dust*mix(vec3(.05,.23,.36),vec3(.33,.095,.39),dust);
  float pin=stars(uv*55.)+.61*stars(uv*103.+17.)+.26*stars(uv*162.);
  c+=vec3(.91,.945,1.)*pin*smoothstep(.04,.24,h);
 }
 vec3 tint=mix(vec3(1.),mix(vec3(.95,.68,.85),vec3(1.18,.76,.50),sunset),dusk);
 float a=atan(u.x,-u.z)/6.2831853+.5+t*.00048;
 vec4 v=texture2D(clouds,vec2(a,h*1.23+.074));
 if(night>.5){tint=vec3(.195,.253,.51)+pow(s,26.)*vec3(.29,.35,.36);v.a*=.62;}
 c=mix(c,v.rgb*tint,v.a*smoothstep(.0,.05,min(fract(a),1.-fract(a)))*(1.-smoothstep(.65,.73,h)));
 float trans=1.;
 if(rich>.5&&h>.146){
  vec3 radiance=vec3(0.);
  for(int i=0;i<9;i++){
   float layer=(float(i)+.5)/9.;
   vec3 samplePos=u*((1.+layer*.35)/h);
   samplePos.y=layer;
   float rho=vapor(samplePos);
   float alpha=1.-exp(-rho*(.46-night*.24));
   float sunward=vapor(samplePos+sun*.18);
   vec3 lit=mix(vec3(.67,.779,.954),vec3(1.08,1.044,.993),clamp(.84+layer*.4-.84*sunward,0.,1.));
   radiance+=trans*alpha*lit*tint;trans*=1.-alpha;
  }
  c=mix(c,c*trans+radiance,smoothstep(.146,.34,h));
 }

 if(night>.5){
  float radius=length(u-sun);
  float marbling=texture2D(grain,(u-sun).xy*3.).g;
  vec3 disc=vec3(1.1,1.15,1.27)-vec3(.36,.27,.13)*marbling;
  c+=vec3(.285,.46,.73)*(exp(-radius*9.)+.26*exp(-radius*3.))*(1.-v.a);
  c=mix(c,disc,(1.-smoothstep(.052,.054,radius))*(1.-.65*v.a));
 }else{
 c+=vec3(.98,.79,.56)*smoothstep(.99925,.99956,s)*(1.-.84*v.a);
 c+=mix(vec3(.94,.74,.48),vec3(1.,.51,.16),dusk)*(.16*pow(s,9.)+.31*pow(s,100.)+pow(s,800.))*(1.-.73*v.a);
 }
 if(rain>0.){
  vec2 drift=u.xz/(h+.17)*.085+vec2(-.006,.001)*t;
  float cloud=texture2D(grain,drift).x+.34*(texture2D(grain,drift*2.87).y-.5);
  vec3 storm=mix(vec3(.75,.845,.925),vec3(.26,.383,.554),smoothstep(.0,.67,h));
  storm+=(cloud-.5)*smoothstep(.0,.27,h)*.42;
  storm+=vec3(.22,.105,.055)*dusk*pow(s,4.);
  c=mix(c,storm*mix(vec3(1.),vec3(.19,.26,.39),night),rain*.94);
 }
 if(clearing>0. && night<.5){
  float band=(dot(u,normalize(vec3(.045,-.566,-1.)))-.738)*57.;
  vec3 color=exp(-2.8*pow(abs(vec3(band)-vec3(-.63,.06,.69)),vec3(2.)));
  float glow=exp(-band*band*.65);
  // Preserve colour even against sunlit clouds.
  c=mix(c,vec3(.53)+.65*color,clearing*smoothstep(.035,.18,h)*.62*glow);
 }
 gl_FragColor=vec4(c,1.);}`
 }));sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);sky.layers.enable(2)
 // Distance below sea level provides a continuous shelf even along irregular shores.
 const n=384,depths=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  depths[4*(i+j*n)]=255*clamp(.095-ground((i+.5)*192/n-96,(j+.5)*192/n-96)*.3)
 }
 let shelf=new T.DataTexture(depths,n,n);
 shelf.minFilter=shelf.magFilter=T.LinearFilter;shelf.needsUpdate=true;
 let ocean=new T.Mesh(new T.PlaneGeometry(600,600),new T.ShaderMaterial({
 uniforms:{...uniforms,shelf:{value:shelf}},vertexShader:`varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 fragmentShader:`varying vec3 pos;uniform float t;uniform sampler2D grain,shelf,shadowTex,reflection;uniform mat4 reflected;uniform float rich,reflectReady,dusk,night,rain;uniform vec3 sun;uniform mat4 sunMatrix;
 void main(){
 vec3 view=cameraPosition-pos;
 float d=length(view),f=pow(1.-abs(view.y)/d,3.);
 vec2 p=pos.xz;
 vec3 a=texture2D(grain,p*vec2(.051,.078)+vec2(t*.014,t*.015)).rgb-.5;
 vec3 b=texture2D(grain,p*vec2(.073,.21)+.08*a.rb-vec2(t*.017,t*.044)).rgb-.5;
 float h=texture2D(shelf,p/192.+.5).r;
 vec3 c=mix(vec3(.42,.973,.839),vec3(.019,.746,.774),smoothstep(.0,.99,h+.31*a.r));
 c=mix(c,vec3(.033,.329,.708),smoothstep(1.,38.,abs(p.x)*.43+abs(p.y+21.)*.91+7.*a.r));
 float noise=a.r*.46+b.r*.25+b.b*.28;
 c+=vec3(.14,.21,.16)*noise;
 vec3 q=(sunMatrix*vec4(pos,1.)).xyz*.5+.5;
 c*=mix(vec3(.51,.74,.91),vec3(1.),step(q.z-.001,texture2D(shadowTex,q.xy).x));
 c=mix(c,c*vec3(.89,.61,.88)+vec3(.14,.02,.08),dusk);
 c=mix(c,mix(vec3(.63,.913,1.),vec3(1.,.58,.49),dusk),f*(.42+.52*noise));
 if(night>.5)c*=vec3(.13,.264,.49);
 if(rich>.5&&reflectReady>.5){
  vec4 r=reflected*vec4(pos,1.);
  vec2 uv=r.xy/r.w*.5+.5+vec2(.016*(a.b+b.g),.052*noise+.008*b.g);
  float margin=1.-smoothstep(.44,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 mirrored=texture2D(reflection,uv).rgb*vec3(.87,.983,1.);
  c=mix(c,mirrored,margin*(.24+.48*f)*smoothstep(.05,.53,h));
  float lace=abs(a.b+b.b*.58+.07*sin(p.y*4.+t));
  c+=vec3(.25,.27,.16)*(1.-smoothstep(.0,.044,lace))*(1.-h);
  c+=vec3(.98,.94,.69)*smoothstep(.39,.51,b.g+.7*a.b+.3*b.r);
 }
 float wave=h+.127*sin(18.*h-t*2.+a.r*8.)+.17*b.r;
 c=mix(c,mix(vec3(.8,1.,1.),vec3(.045,.765,1.12),night),.84*(1.-smoothstep(.09,.23,wave)));
 c+=vec3(.7,.87,.91)*smoothstep(.30,.45,b.b+.55*b.g+a.b*.46);
 c+=vec3(.35,.47,.57)*(1.-smoothstep(.02,.116,abs(wave-.46)))*max(.0,.4+b.g);
 vec3 ripple=normalize(vec3(a.r*.29,1.,b.g*.24));
 float glint=max(0.,dot(reflect(-normalize(view),ripple),sun));
 float lit=step(q.z-.001,texture2D(shadowTex,q.xy).x);
 c+=mix(vec3(1.,.99,.87),vec3(1.,.64,.24),dusk)*lit*(.32*pow(glint,65.)+1.45*pow(glint,580.));
 c=mix(c,mix(mix(vec3(.78,.917,1.),vec3(.89,.592,.674),dusk),vec3(.19,.255,.435),night),smoothstep(25.,156.,d));
 if(rain>0.){
  vec3 mist=mix(vec3(.68,.79,.89),vec3(.163,.236,.39),night);
  c=mix(c,mix(c*vec3(.63,.73,.85)+vec3(.06,.064,.08),mist,smoothstep(9.,110.,d)),rain);
 }
 gl_FragColor=vec4(c,1.);}`
 }));ocean.rotation.x=-pi/2;scene.add(ocean)
}
function softTexture(mode){
 let c=document.createElement('canvas');c.width=c.height=128;
 let ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 for(let [p,a] of [[0,1],[.25,mode?.58:.8],[.65,mode?.13:.34],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const glowTex=softTexture(1),blobTex=softTexture(0);
function glow(parent,x,y,z,r,color,opacity=.75){
 let m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color,depthWrite:false,blending:T.AdditiveBlending,opacity}));
 m.scale.set(r,r,1);m.position.set(x,y,z);parent.add(m);return m
}
function blob(r){
 let m=new T.Mesh(new T.PlaneGeometry(r,r*.74),new T.MeshBasicMaterial({map:blobTex,color:0x263447,transparent:true,opacity:.65,depthWrite:false}));
 m.rotation.x=-pi/2;scene.add(m);return m
}
