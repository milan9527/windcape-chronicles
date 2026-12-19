'use strict';
// Isolate decorative sampling from the world layout and collectibles.
function decorate(fn){
 const s=seed;
 try{return fn()}finally{seed=s}
}
// Tileable noise. Red stores broad strokes, green stores fine grain, blue stores ripples.
const grain=decorate(()=>{
 const N=256,data=new Uint8Array(N*N*4);
 let layers=[4,8,16,32,64,128].map(m=>{
  const samples=Float32Array.from({length:m*m},()=>rand(-1,1));
  const read=(x,y)=>samples[(x%m)+(y%m)*m];
  return (u,v)=>{
   let x=u*m/N,y=v*m/N,i=floor(x),j=floor(y),a=x-i,b=y-j;
   return mix(mix(read(i,j),read(i+1,j),a),mix(read(i,j+1),read(i+1,j+1),a),b);
  }
 });
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let k=(x+y*N)*4,[a,b,c,d,e,f]=layers.map(fn=>fn(x,y));
  data[k]=128+120*(.46*a+.26*b+.15*c+.09*d+.04*e);
  data[k+1]=128+116*(.43*d+.34*e+.16*f+.07*rand(-1,1));
  data[k+2]=128+120*(.49*b+.31*c+.16*d+.04*e);
  data[k+3]=255;
 }
 const tex=new T.DataTexture(data,N,N);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
});
uniforms.grain={value:grain};

function foliageAtlas(){
 let canvas=document.createElement('canvas'),N=512;
 canvas.width=N*2;canvas.height=N;
 let ctx=canvas.getContext('2d');
 // Two silhouettes, a spray of round leaves and a feathery conifer branch.
 function dab(x,y,a,w,h,tone){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='hsl(0,0%,'+tone+'%)';
  ctx.beginPath();ctx.moveTo(-w,0);ctx.bezierCurveTo(-.2*w,-h,.6*w,-.8*h,w,0);
  ctx.bezierCurveTo(.32*w,h,-.64*w,h,-w,0);ctx.fill();ctx.restore()
 }
 for(let j=0;j<70;j++){
  let a=j*2.4,r=rand(.12,.88),x=256+sin(a)*r*191,y=258+cos(a)*r*175;
  for(let k=0;k<31;k++){
   let u=rand(-61,61),v=rand(-51,51);
   dab(x+u,y+v,u*.014+rand(-.43,.43),rand(8,27),rand(6,15),clamp(67-v*.38+rand(-9,10),34,99))
  }
 }
 ctx.translate(512,0);
 for(let j=0;j<15;j++){
  let x=256+rand(-24,24),y=23+j*27;
  for(let sign of [-1,1]){
   let w=rand(.78,1.12)*(1-j*.051);
   for(let k=0;k<85;k++){
    let u=rand(),v=rand(-25,29);
    dab(x+sign*u*198*w,y+u*100*w+v,sign*(.8+v*.02),rand(16,39),rand(5,11),65+j-v*.6+rand(-9,9))
   }
  }
 }
 let tex=new T.CanvasTexture(canvas);tex.anisotropy=4;return tex
}
const foliage=decorate(()=>{
 const atlas=foliageAtlas(),g=new Geo(),uv=[];
 function spray(x,y,z,r,h,a,tilt,col,bottom,pine=false){
  const p=(u,v)=>[x+r*u*cos(a)+h*v*sin(a)*sin(tilt),y+h*v*cos(tilt),z-r*u*sin(a)+h*v*cos(a)*sin(tilt)];
  let A=p(-1,-1),B=p(1,-1),C=p(1,1),D=p(-1,1);
  let n=[0,1,0],s=min(.1,r*.095);
  g.tri(A,B,C,[bottom,bottom,col],n,[0,0,s]);
  g.tri(A,C,D,[bottom,col,col],n,[0,s,s]);
  let u=pine?.502:.002,v=u+.496;
  uv.push(u,0,v,0,v,1,u,0,v,1,u,1)
 }
 function crown(x,y,z,k,pink,l){
  let lo=pink?0x9e3f75:0x126056,mid=pink?0xff83a2:0x70ba38,hi=pink?0xffdedb:0xe0f462;
  for(let j=0;j<8;j++){
   let a=j*2.4+rand(-.28,.28),u=sin(a),v=cos(a),side=j<6,
   lightness=clamp(.33+l*.125-.24*u+.07*v+rand(-.1,.14)),
   shade=blend(lo,mid,lightness*.82),top=blend(mid,hi,clamp(lightness*1.24-.27)),
   r=side?.58*k:.16*k;
   spray(x+u*r,y+(side?rand(-.28,.18):.41)*k,z+v*r,k*rand(.75,1.06),k*rand(.6,.86),
    a,side?rand(-.94,-.04):-1.18,top,side?shade:blend(shade,mid,.7))
  }
 }
 function fir(x,y,z,h){
  for(let j=0;j<9;j++){
   let k=h*(.316-.028*j),a=j*1.65,base=blend(0x0c4850,0x58a75a,j*.085);
   for(let l=0;l<6;l++,a+=tau/6){
    spray(x+sin(a)*k*.48,y+h*(.22+j*.093)+rand(-.15,.12)*k,z+cos(a)*k*.48,k*.83,k*.79,a,rand(-1.14,-.63),
     blend(base,0xb3d955,clamp(.1+j*.04-.23*sin(a))),base,true)
   }
  }
 }
 function finish(){
  const m=g.mesh(scene,1);
  m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));uv.length=0;
  m.material=paint(4);uniforms.leafMap={value:atlas};
  m.renderOrder=1;
  return m
 }
 return {crown,fir,finish,spray}
});

// Render into a depth buffer for fine ink edges. Bloom is gathered at quarter resolution.
let cinematicPass;
// One asynchronous timer at most. Never wait for GPU work to finish.
let recentGPU=0;
function gpuSampler(gl){
 const ext=gl.createQuery&&gl.getExtension('EXT_disjoint_timer_query_webgl2');
 if(!ext)return null;
 let pending=null,next=0;
 return function(now){
  if(gl.isContextLost()){pending=null;recentGPU=0;return}
  if(now<next)return;
  next=now+250;
  const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT);
  if(pending){
   if(!disjoint){
    if(!gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE))return;
    recentGPU=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6
   }
   gl.deleteQuery(pending);pending=null
  }
  if(disjoint){recentGPU=0;return}
  pending=gl.createQuery();
  if(!pending)return;
  gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);
  return ()=>gl.endQuery(ext.TIME_ELAPSED_EXT)
 }
}
const sampleGPU=gpuSampler(render.getContext());
function present(){
 const finish=sampleGPU?.(performance.now());
 try{renderFrame()}finally{finish?.()}
}
function renderFrame(){
 render.info.autoReset=false;render.info.reset();
 camera.updateMatrixWorld();
 weather.update();
 if(!inside){updateMeadow(camera);updateResidentsDetail(camera)}
 if(!inside)for(const house of townHouses)house.update(camera);
 uniforms.rich.value=highQuality?1:0;
 if(!highQuality){render.render(scene,camera);return}
 environmentPass();
 if(!cinematicPass)cinematicPass=makeEffects();
 cinematicPass()
}
function makeEffects(){
 const image=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)}),
 haze=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),pixel=new T.Vector2(),
 screen=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));
 const pass=code=>new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  uniforms:{portrait:{value:0},base:{value:image.texture},depthMap:{value:image.depthTexture},lightMap:{value:haze.texture},pixel:{value:pixel}},
  vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D base,depthMap,lightMap;uniform vec2 pixel;varying vec2 at;
  `+code
 });
 let bright=pass(`
 void main(){
  vec3 sum=vec3(0.);
  for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
   vec2 p=vec2(float(x),float(y));
   vec3 col=texture2D(base,at+p*pixel*2.5).rgb;
   sum+=col*smoothstep(.69,.99,dot(col,vec3(.29,.61,.1)))*exp(-.35*dot(p,p));
  }
  gl_FragColor=vec4(sum*.117,1.);
 }`);
 let grade=pass(`
 uniform float portrait;
 float brightness(vec2 uv){return dot(texture2D(base,uv).rgb,vec3(.299,.587,.114));}
 // Sample along the edge to preserve thin hair and blade silhouettes.
 vec3 antialias(){
  vec3 center=texture2D(base,at).rgb;
  vec2 h=pixel*.65;
  float nw=brightness(at+vec2(-h.x,h.y)),ne=brightness(at+h);
  float sw=brightness(at-h),se=brightness(at+vec2(h.x,-h.y));
  float mid=dot(center,vec3(.299,.587,.114));
  float hi=max(mid,max(max(nw,ne),max(sw,se)));
  float lo=min(mid,min(min(nw,ne),min(sw,se)));
  if(hi-lo<max(.07,hi*.115))return center;
  vec2 t=vec2((sw+se)-(nw+ne),(nw+sw)-(ne+se));
  vec2 stepUV=clamp(t/(min(abs(t.x),abs(t.y))+.0625),-3.,3.)*pixel*.32;
  vec3 filtered=.5*(texture2D(base,at+stepUV).rgb+texture2D(base,at-stepUV).rgb);
  return mix(center,filtered,.4);
 }
 float z(vec2 delta){return .055/(1.00013926-texture2D(depthMap,at+pixel*delta).x);}
 float crease(vec2 dir,float center){
  float d1=z(dir),d2=z(-dir);
  float line=smoothstep(.016,.055,abs(d1+d2-2.*center)/center);
  return line*(1.-smoothstep(14.,53.,min(center,min(d1,d2))));
 }
 void main(){
  float d=z(vec2(0.));
  float e=crease(vec2(1.,0.),d)+crease(vec2(0.,1.),d);
  float o=crease(vec2(2.,2.),d)+crease(vec2(2.,-2.),d);
  vec3 col=antialias();
  vec3 bloom=texture2D(lightMap,at).rgb*.32;
  for(int i=0;i<6;i++){
   float a=float(i)*1.0472;
   bloom+=texture2D(lightMap,at+pixel*9.*vec2(cos(a),sin(a))).rgb*.113;
  }
  // Opposite depth samples cancel the gradient of a smooth sloping surface.
  float ao=0.;
  if(d<30.){
   for(int i=0;i<5;i++){
    float angle=1.88496*float(i);
    vec2 radius=vec2(cos(angle),sin(angle))*(.34+.17*float(i))*clamp(.058/(pixel.y*d),4.,19.);
    vec2 cliff=(d-vec2(z(radius),z(-radius)))/min(.6,d*.22);
    cliff*=1.-smoothstep(.55,1.5,abs(cliff));
    ao+=smoothstep(.023,.34,cliff.x+cliff.y);
   }
   col*=1.-vec3(.049,.042,.032)*ao*(1.-smoothstep(14.,30.,d));
  }
  float blur=min(1.,portrait)*smoothstep(1.36+max(0.,portrait-1.),4.8+max(0.,portrait-1.),d);
  col=mix(col,vec3(.082,.083,.18),min(.34,e*.155+o*.04)*(1.-blur));
  if(blur>.025){
   vec3 sum=col;float weights=1.;
   for(int i=1;i<=22;i++){
    float angle=2.39996*float(i);
    vec2 disk=vec2(cos(angle),sin(angle))*sqrt(float(i)/22.)*blur*.011/pixel.y;
    vec3 tap=texture2D(base,at+disk*pixel).rgb;
    float w=smoothstep(1.34,2.4,z(disk))*(.5+dot(tap,tap));
    sum+=tap*w;weights+=w;
   }
   col=sum/weights;
  }
  col=(col-.48)*1.058+.48+vec3(.008,.005,.017);
  col+=vec3(1.,.91,.74)*.245*bloom*(1.-.76*col);
  vec2 p=at-.5;
  col*=1.-.125*dot(p,p);
  gl_FragColor=vec4(col,1.);
 }`);
 return ()=>{
  let {width:w,height:h}=render.domElement;
  if(w!==image.width||h!==image.height){
   image.setSize(w,h);haze.setSize(max(1,w>>2),max(1,h>>2));pixel.set(1/w,1/h);
  }
  grade.uniforms.portrait.value=shot?(shot.actor?shot.offset.length()-.36:0):inside&&!storedCamera?0:clamp((2.35-zoom)*.94);render.setRenderTarget(image);render.render(scene,camera);
  render.setRenderTarget(haze);quad.material=bright;render.render(quad,screen);
  render.setRenderTarget(null);quad.material=grade;render.render(quad,screen)
 }
}

// Each petal descends on its own cycle and fades where the loop wraps.
function driftingPetals(){
 const centers=[],phases=[];
 for(let i=0;i<420;i++){
  let x=rand(-15,15),z=rand(-6,33);
  centers.push(x,ground(x,z),z);phases.push(rand(),rand(.7,1.35))
 }
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
 geo.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(centers),3));
 geo.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(phases),2));
 geo.instanceCount=centers.length/3;
 const petals=new T.Mesh(geo,new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:time,rain},
  vertexShader:`
  attribute vec3 anchor;attribute vec2 phase;uniform float t,rain;
  varying vec2 p;varying float fade;
  void main(){
   float a=t*phase.y+phase.x*58.;
   float h=fract(phase.x-t*.066*phase.y);
   vec3 pos=anchor+vec3(3.2-6.4*h+sin(a),9.*h+.27*cos(a*1.7),.9*sin(a*.83));
   vec4 v=viewMatrix*vec4(pos,1.);
   vec2 s=position.xy*vec2(.67*cos(a*2.),1.)*.047*phase.y;
   v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*s;
   p=position.xy;
   fade=(1.-rain)*smoothstep(.0,.1,min(h,1.-h))*smoothstep(1.,3.,-v.z);
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`
  varying vec2 p;varying float fade;
  void main(){
   float r=length(vec2(p.x*(1.+.32*p.y),p.y));
   gl_FragColor=vec4(mix(vec3(1.,.53,.68),vec3(1.,.96,.91),.5-.5*p.y),fade*(1.-smoothstep(.75,1.,r)));
  }`
 }));
 petals.frustumCulled=false;scene.add(petals)
}
