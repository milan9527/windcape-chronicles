'use strict';

// The cycle uses play time. Pausing, taking a picture or replaying a story
// cannot advance the weather. Photo overrides live only until the camera closes.
const weather=(()=>{
 const names={auto:'自动',rain:'海雨',after:'雨霁',clear:'晴朗'};
 const choices=Object.keys(names);
 let setting='auto',preview=null;
 try{
  const saved=localStorage.getItem('fj-weather');
  if(choices.includes(saved))setting=saved
 }catch{}
 const drops=decorate(makeRain);
 function ramp(a,b,u){
  const v=clamp((u-a)/(b-a));
  return v*v*(3-2*v)
 }
 function update(){
  const u=t%300,mode=preview??setting;
  const intensity=mode==='auto'?ramp(90,115,u)*(1-ramp(175,195,u)):+(mode==='rain');
  const dry=1-ramp(220,270,u);
  rain.value=inside?0:intensity;
  wet.value=inside?0:mode==='auto'?ramp(96,129,u)*dry:+(mode==='after'||mode==='rain');
  clearing.value=inside?0:mode==='auto'?ramp(190,201,u)*dry:+(mode==='after');
  drops.visible=rain.value>.01;
  drops.geometry.instanceCount=highQuality?4200:1550;
  gameAudio.rain(inside?intensity*.16:intensity)
 }
 return {
  update,
  get name(){return names[preview??setting]},
  cycle(photo=false){
   const next=choices[(choices.indexOf(preview??setting)+1)%choices.length];
   if(photo)preview=next;
   else{
    setting=next;
    try{localStorage.setItem('fj-weather',setting)}catch{}
   }
   lakeFrame=0
  },
  restore(){preview=null}
 }
})();

function makeRain(){
 // Stable world-space columns wrap outside the visible radius. One quad
 // per drop alternates between a falling streak and an expanding impact ring.
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
 const seeds=Float32Array.from({length:4200*4},()=>rand());
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
 const drops=new T.Mesh(geo,new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms,
  vertexShader:`
   attribute vec4 seed;
   uniform float t,rain,rich;
   varying vec2 coord;
   varying float alpha,impact;
   ${roofShader}
   void main(){
    coord=position.xy;
    float radius=mix(9.,14.,rich);
    vec2 offset=(fract(seed.xy-cameraPosition.xz/(radius*2.)+.5)-.5)*2.*radius;
    vec2 at=cameraPosition.xz+offset;
    float level=shelter(at);
    float life=fract(t*(.91+seed.w*.49)+seed.z);
    impact=step(.79,life);
    alpha=rain*(1.-smoothstep(radius*.73,radius,length(offset)));
    vec3 world=vec3(at.x,level+.024,at.y);
    if(impact>.5){
     float age=(life-.79)/.21;
     world.xz+=coord*(.032+.103*age);
     alpha*=.45*(1.-age);
    }else{
     float y=(.79-life)*15.;
     world+=vec3(-.076*y,y,.023*y);
     // Catch overhangs crossed by the wind as well as vertical roofs.
     alpha*=smoothstep(0.,.25,y)*smoothstep(0.,.65,world.y-shelter(world.xz));
     alpha*=.37+.16*seed.w;
    }
    vec4 v=viewMatrix*vec4(world,1.);
    alpha*=smoothstep(1.6,3.5,-v.z);
    if(impact<.5){
     v.xy+=vec2(coord.x*(.004-.00048*v.z),0.);
     v.xyz+=mat3(viewMatrix)*vec3(-.076,1.,.023)*coord.y*(.087+.069*seed.w);
    }
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec2 coord;
   varying float alpha,impact;
   uniform float night;
   void main(){
    float streak=(1.-abs(coord.x))*(1.-smoothstep(.24,1.,abs(coord.y)));
    float ring=1.-smoothstep(.035,.22,abs(length(coord)-.74));
    gl_FragColor=vec4(mix(vec3(.82,.934,1.),vec3(.52,.75,1.),night),alpha*mix(streak,ring,impact));
   }`
 }));
 drops.frustumCulled=false;
 drops.visible=false;
 scene.add(drops);
 return drops
}
