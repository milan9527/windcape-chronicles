// The world is paused behind the panel. Only geometry and textures are shared.
const showcase=(()=>{
 const actors=new Map(),stage=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 const studio={sun:{value:new T.Vector3(-.5,.81,-.69).normalize()},night:{value:0},
  rain:{value:0},wet:{value:0},dusk:{value:0},t:{value:0}};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let renderer,fabric,model,art,lost=false,angle=0,target=0,zoom=0,detail=false,elapsed=0;
 function setup(){
  renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.domElement.addEventListener('webglcontextlost',()=>{lost=true;close()});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false});
  fabric=new T.ShaderMaterial({side:T.DoubleSide,uniforms:studio,
   vertexShader:costume.vertexShader,fragmentShader:costume.fragmentShader});
  Object.assign(fabric.defaultAttributeValues,{dye:[0],surface:[160],rest:[0,0,0]})
 }
 function mannequin(id){
  if(!actors.has(id)){
   const m=actor(id);
   m.preview=true;
   m.root.traverse(o=>{
    if(o.material===costume||o.material===mats[2])o.material=fabric;
    if(o.name==='Face')Object.assign(o.material.uniforms,studio,{clock:studio.t})
   });
   actors.set(id,m)
  }
  return actors.get(id)
 }
 function open(id){
  if(lost)return;
  if(!renderer){
   try{setup()}catch(error){console.warn('角色预览使用静态图',error);return}
  }
  model=mannequin(id);
  model.lastPose=undefined;
  stage.add(model.root);
  angle=target=zoom=elapsed=studio.t.value=0;
  detail=false;
  art=document.querySelector('.heroArt');
  art.append(renderer.domElement);
  art.classList.add('live');
  art.querySelector('span').lastChild.textContent=' 拖动旋转';
  controls(art);
  draw(0)
 }
 function close(){
  if(!art)return;
  stage.remove(model.root);
  renderer.domElement.remove();
  art.classList.remove('live');
  art.onpointerdown=art.onpointermove=art.onlostpointercapture=art.onclick=art.onkeydown=null;
  art.querySelector('span').lastChild.textContent=' 转向';
  art=model=null
 }
 function controls(button){
  let start,x,pointer=null,drag=false;
  button.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   start=x=e.clientX;pointer=e.pointerId;drag=false;
   button.setPointerCapture(pointer)
  };
  button.onpointermove=e=>{
   if(pointer!==e.pointerId)return;
   if(!drag&&Math.abs(e.clientX-start)<4)return;
   drag=true;
   target+=(e.clientX-x)*Math.PI*1.55/button.clientWidth;
   x=e.clientX
  };
  button.onlostpointercapture=()=>{pointer=null};
  button.onclick=e=>{if(drag&&e.detail){e.stopPropagation();drag=false}};
  button.onkeydown=e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
   e.preventDefault();e.stopPropagation();
   target+=e.key==='ArrowLeft'?-Math.PI/8:Math.PI/8
  }
 }
 function draw(dt){
  const width=art.clientWidth,height=art.clientHeight;
  if(!width||!height)return;
  const ratio=Math.min(2,960/height,960/width);
  const w=Math.round(width*ratio),h=Math.round(height*ratio);
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
  const blend=reduced.matches?1:1-Math.exp(-dt*12);
  angle+=(target-angle)*(reduced.matches?1:1-Math.exp(-dt*21));
  zoom+=(Number(detail)-zoom)*blend;
  const half=Math.max(1.14-(model.id===2?.53:.59)*zoom,(.85-.4*zoom)*height/width);
  const center=1.07+.48*zoom;
  lens.top=half;lens.bottom=-half;lens.right=half*width/height;lens.left=-lens.right;
  lens.position.set(0,center,-5);lens.lookAt(0,center,0);lens.updateProjectionMatrix();
  model.root.rotation.y=angle;
  if(!reduced.matches)studio.t.value+=dt;
  pose(model,studio.t.value,0,false,false,0,false);
  art.style.setProperty('--shadow',1-zoom);
  renderer.render(stage,lens)
 }
 function frame(dt){
  if(!art)return;
  elapsed+=dt;
  if(elapsed<.032)return;
  draw(elapsed);elapsed=0
 }
 function turn(){if(art)target+=Math.PI/2;else travelUI.rotate()}
 function magnify(){
  if(!art)return;
  detail=!detail;
  const button=document.querySelector('.heroZoom');
  button.querySelector('span').textContent=detail?'全身':'特写';
  button.setAttribute('aria-pressed',String(detail))
 }
 return {open,close,frame,turn,magnify}
})();
