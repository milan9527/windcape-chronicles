'use strict';
// Each row is a ramp for the hair and the fabric, darkest to lightest.
const dyes=[null,
 [0x561932,0x8d2033,0xca2836,0xe74830,0xff7544,0xffac6e,0xffecbf,0x451936,0x82273b,0xb82535,0xf65c32,0xffb84c,0xffebc2],
 [0x281e51,0x412865,0x61438e,0x926bd7,0xbba0ff,0xefd4ff,0xffeeff,0x201843,0x432477,0x623eac,0xae6fff,0xf3aeff,0xffffed],
 [0x26344c,0x416584,0x5e93b9,0xa4cddd,0xdbe6ff,0xf7fbff,0xffffff,0x15233d,0x234971,0x2b6390,0x6dbcdf,0xa0edff,0xcefdff],
 [0x142537,0x163451,0x235972,0x34808b,0x76bcc5,0xc5ede4,0xffffff,0x172544,0x1c3c53,0x176575,0x43aca5,0x69ecdd,0xfff6dc],
 [0x3d1930,0x682938,0x95404b,0xc57879,0xffb9a2,0xffd3ae,0xfffada,0x301734,0x76254d,0xab3656,0xe96975,0xffafad,0xfff1df],
 [0x3e2225,0x71382e,0x91422b,0xb96638,0xe79d53,0xffd28d,0xfff6d3,0x39223c,0x632e35,0x923629,0xd47545,0xf2bd61,0xfff5d3]
];
const portraits=new T.TextureLoader().load(facePaint),lids=new T.TextureLoader().load(blinkPaint),buffers=new Map();
function complexion(id){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{night,rain,voice:{value:0},mood:{value:new T.Vector3()},focus:{value:0},dusk,sun:uniforms.sun,clock:time,phase:{value:id*1.31},features:{value:[0,1,-1,.3,-.45,-.6,.62][id]},closed:{value:lids},portrait:{value:portraits},hue:{value:rgb([0x00e7ee,0xff6732,0xb077ff,0x4ca5ff,0x4bfadc,0xffbc6b,0xffa337][id])}},
 vertexShader:`
 attribute vec2 portraitXY;
 varying vec2 st;varying vec3 n,eye;
 void main(){
   st=portraitXY.xy/.44+.5;
   vec4 p=modelMatrix*vec4(position,1.);
   eye=cameraPosition-p.xyz;
   n=mat3(modelMatrix)*normal;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 varying vec2 st;varying vec3 n,eye;uniform sampler2D portrait,closed;uniform vec3 mood;uniform float clock,phase,features,focus,voice,dusk,night,rain;uniform vec3 sun;uniform vec3 hue;
 void main(){
   float blink=1.-smoothstep(.034,.104,abs(mod(clock+phase,4.73)-3.16));
   blink=max(blink,max(mood.x,mood.z*smoothstep(.48,.52,st.x)));
   float talk=max(voice,.75*mood.x+mood.y+.37*mood.z);
   vec2 uv=st;
   vec2 offset=vec2(abs(st.x-.5)-.162,st.y-.457);
   float mask=1.-smoothstep(.104,.216,length(offset));
   uv.y+=features*mask*(offset.y*.13-offset.x*.145);
   uv.x+=features*.009*sign(st.x-.5)*mask;
   uv.y-=mood.y*mask*offset.y*.18;
   uv.y+=focus*mask*(.19*offset.y-.16*offset.x);
   float smile=1.32*mood.x+.92*mood.z+(1.-mood.y)*(1.-focus)*(.5+.5*sin(clock*1.4+phase));
   uv.y-=smile*.015*smoothstep(.006,.055,abs(st.x-.5))*(1.-smoothstep(.04,.098,length(st-vec2(.5,.265))));
   float gaze=(1.-smoothstep(.045,.103,length(offset)))*(1.-blink);
   uv.x+=.008*gaze*sin(1.52*clock+phase)*smoothstep(.1,.4,sin(.94*clock+phase));
   vec3 c=mix(texture2D(portrait,uv).rgb,texture2D(closed,uv).rgb,blink);
   vec2 cheek=st-vec2(.722,.349);
   if(features<-.9){
     vec2 d=abs(cheek)/vec2(.024,.032);
     float star=dot(sqrt(d),vec2(1.));
     c=mix(c,vec3(.97,.59,.15),1.-smoothstep(.86,1.13,star));
   }else if(features>.9){
     cheek.y-=.42*cheek.x;
     float mark=min(length(cheek/vec2(.034,.007)),length((cheek+vec2(.005,.019))/vec2(.019,.005)));
     c=mix(c,vec3(.87,.23,.14),.8*(1.-smoothstep(.71,1.19,mark)));
   }
   vec2 lip=uv-vec2(.5,.265);
   lip.y-=lip.x*lip.x*1.85;
   float open=length(lip/vec2(.052+.006*talk-.03*mood.y,.002+.019*talk+.011*mood.y));
   vec3 mouth=mix(vec3(.32,.093,.13),vec3(.98,.49,.50),smoothstep(.001,.018,-lip.y));
   c=mix(c,mouth,smoothstep(.0,.25,talk)*(1.-smoothstep(.77,1.,open)));
   float iris=smoothstep(.07,.44,c.b-c.r);
   c=mix(c,hue*c.b+vec3(.06,.01,.05),iris);
   float edge=1.-smoothstep(.17,.95,dot(normalize(n),normalize(eye)));
   float shadow=smoothstep(.473,.637,st.y+.12*abs(st.x-.5));
   c*=mix(vec3(1.),vec3(.966,.807,.793),shadow);
   c+=vec3(.014,.023,.038)*iris;
   c*=mix(vec3(1.),vec3(.91,.826,.967),night);
   c*=mix(vec3(1.),vec3(1.02,.88,.89)+vec3(.10,.052,.01)*max(0.,dot(normalize(n),sun)),dusk);
   c*=mix(vec3(1.),vec3(.94,.97,1.025),rain);
   gl_FragColor=vec4(c*mix(vec3(1.,1.,1.),vec3(.97,.81,.86),edge),1.);
 }`})
}
// The dye ramp exported by Blender distinguishes silk, hair and painted trim.
const costume=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
 vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 attribute vec3 col,rest;attribute float dye,surface;uniform float t;
 varying vec3 base,n,local,eye;varying float ramp;varying vec2 finishMap;
 void main(){
   #include <skinbase_vertex>
   #include <beginnormal_vertex>
   #include <skinnormal_vertex>
   #include <begin_vertex>
   #include <skinning_vertex>
   vec4 p=modelMatrix*vec4(transformed,1.);
   n=mat3(modelMatrix)*objectNormal;
   eye=cameraPosition-p.xyz;
   base=col;local=rest;ramp=dye;finishMap=vec2(floor(surface/64.)/3.,mod(surface,64.)/63.);
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 uniform vec3 sun;uniform float dusk,night,rain,wet;
 varying vec3 base,n,local,eye;varying float ramp;varying vec2 finishMap;
 void main(){
   vec3 v=normalize(eye),m=normalize(n);
   if(dot(m,v)<0.)m=-m;
   float nl=dot(m,sun),edge=1.-dot(m,v);
   float key=smoothstep(-.22,.14,nl);
   float rim=smoothstep(.61,.98,edge)*(.36+.64*key);
   vec3 c=base*mix(vec3(.61,.63,.81),vec3(1.04,1.,.97),.14+.66*key+.2*nl);
   if(ramp>.5 && ramp<7.5){
     float flow=local.x-.28*local.y+.93*local.z;
     float thread=sin(365.*flow+1.7*sin(local.y*18.))*.6+.4*sin(758.*flow);
     thread*=1.-smoothstep(.001,.008,fwidth(flow));
     float band=local.y-.083+.74*local.x*local.x+.014*thread+.018*v.y;
     float shine=1.-smoothstep(.003,.028,abs(band));
     c=mix(base*vec3(.88,.61,.63),base*vec3(1.02,.97,.94),clamp(.2+.41*key+.18*nl+.31*smoothstep(-.27,.16,local.y),0.,1.));
     c*=1.+thread*.057;
     c=mix(c,vec3(1.,.973,.88),(.13+.32*key)*shine+.076*smoothstep(.03,.22,local.y));
     c+=vec3(.29,.22,.16)*rim;
   }else{
     // GGX + Schlick with a soft shoulder to retain the painted colour ramp.
     float metal=finishMap.x,rough=max(.21,finishMap.y);
     float film=wet*smoothstep(-.3,.8,m.y)*(1.-metal);
     rough=mix(rough,.29,.58*film);
     c*=1.-.095*film;
     vec3 h=normalize(v+sun);
     float nv=max(.01,dot(m,v)),nh=max(0.,dot(m,h)),light=max(0.,nl);
     float a2=rough*rough*rough*rough,d=nh*nh*(a2-1.)+1.;
     float k=(rough+1.)*(rough+1.)*.125;
     float lobe=a2*light/(12.56637*d*d*mix(nv,1.,k)*mix(light,1.,k));
     vec3 f0=mix(vec3(.045),base*base,metal);
     vec3 fresnel=f0+(1.-f0)*pow(clamp(1.-dot(h,v),0.,1.),5.);
     vec3 spec=fresnel*lobe;
     float sky=smoothstep(-.25,.45,reflect(-v,m).y);
     c*=mix(vec3(1.),mix(vec3(.58,.45,.38),vec3(1.12,1.08,1.15),sky),metal);
     c+=spec/(.56+spec)+vec3(1.,.89,.64)*(.33+.23*metal)*rim;
     c+=vec3(.14,.23,.29)*film*sky*(.24+edge*edge);
     if(ramp>7.5){
       vec2 thread=local.xy*vec2(888.,1240.);
       c*=1.+.04*sin(thread.x)*cos(thread.y)*(1.-smoothstep(.9,3.,length(fwidth(thread))));
     }
     if(ramp>11.5)c=mix(c,base,.56)+vec3(.04,.11,.12);
     if(ramp>7.5 && ramp<11.5)c+=vec3(.016,.069,.087)*pow(edge,2.);
   }
   // Sky fill and warm ground bounce in the shaded half of the pose.
   c+=base*mix(vec3(.072,.038,.012),vec3(.025,.065,.113),.5+.5*m.y)*(1.-key);
   c*=mix(vec3(1.),mix(vec3(.89,.8,.97),vec3(1.17,.91,.72),key),dusk);
   if(night>.5)c=c*vec3(.64,.72,.96)+rim*vec3(.18,.44,.68)*(.29+.71*key);
   c+=vec3(.43,.19,.06)*dusk*rim*max(0.,nl);
   c*=mix(vec3(1.),vec3(.83,.91,.99),rain);
   c+=vec3(.09,.155,.19)*rain*rim;
   gl_FragColor=vec4(c,1.);
 }`});
// Keep the portrait UVs anchored while sculpting the jaw and chin.
// Transform packed normals by the inverse transpose of the deformation.
function sculptFace(id,p,n){
 const uv=new Float32Array(p.length/3*2);
 const [a,b,c]=id===1?[-.106,-.008,-.008]:[.094,.01,.006];
 for(let j=0,k=0;j<p.length;j+=3){
  const x=p[j],y=p[j+1];
  uv[k++]=x;uv[k++]=y;
  if(id!==1&&id!==2)continue;
  const u=Math.min(1,Math.max(0,(-y-.022)/.129));
  if(!u)continue;
  const amount=u*u*(3-2*u),slope=-6*u*(1-u)/.129,scale=1+a*amount;
  p[j]*=scale;p[j+1]+=b*amount;p[j+2]+=c*amount;
  const nx=n[j]/scale,nz=n[j+2],ny=(n[j+1]-(a*x*nx+c*nz)*slope)/(1+b*slope);
  const f=127/(Math.hypot(nx,ny,nz)||1);
  n[j]=Math.round(nx*f);n[j+1]=Math.round(ny*f);n[j+2]=Math.round(nz*f)
 }
 return new T.BufferAttribute(uv,2)
}
function asset(name,parent,id=0){
 const key=name+id;
 if(!buffers.has(key)){
  const [count,unit,src]=importedMeshes[name],bytes=Uint8Array.from(atob(src),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer);
  const p=new Float32Array(count*3),n=new Int8Array(p.length),c=new Uint8Array(p.length);
  for(let j=0,k=0;j<count;j++,k+=13){
   const dye=dyes[id]?.[bytes[k+12]-1];
   for(let d=0;d<3;d++){
    p[3*j+d]=v.getInt16(k+d*2,true)*unit;
    n[3*j+d]=v.getInt8(k+6+d);
    c[3*j+d]=dye===undefined?bytes[k+9+d]:dye>>(16-8*d)
   }
  }
  const g=new T.BufferGeometry();
  if(name==='Face')g.setAttribute('portraitXY',sculptFace(id,p,n));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.slice(count*13).buffer),1));
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(n,3,true));
  g.setAttribute('col',new T.BufferAttribute(c,3,true));

  g.setAttribute('dye',new T.BufferAttribute(Uint8Array.from({length:count},(_,j)=>bytes[13*j+12]),1));
  if(name==='Compass'||name==='Plumes')g.setAttribute('rest',g.attributes.position);
  const surface=importedMeshes[name][3];
  if(surface)g.setAttribute('surface',new T.BufferAttribute(Uint8Array.from(atob(surface),c=>c.charCodeAt(0)),1));
  buffers.set(key,[g,['Gate','House','Beacon'].includes(name)?mats[6]:costume])
 }
 const mesh=new T.Mesh(...buffers.get(key));mesh.name=name;parent.add(mesh);return mesh
}

// Bind the Blender pieces in model space once per costume. Keep the original
// coordinates for the strand shader and share vertex buffers across residents.
const outfits=new Map();
function bindOutfit(id,root,bones,legs,spine){
 const parts=[];
 root.updateMatrixWorld(true);
 root.traverse(m=>{if(m.material===costume)parts.push(m)});
 if(!outfits.has(id)){
  const geo=new T.BufferGeometry(),index=[],coords=V(),normal=V();
  const size=parts.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  function attr(key,Type,width,normalized=false){
   const a=new T.BufferAttribute(new Type(size*width),width,normalized);
   geo.setAttribute(key,a);return a
  }
  const p=attr('position',Float32Array,3),n=attr('normal',Int8Array,3,true),
   rest=attr('rest',Float32Array,3),color=attr('col',Uint8Array,3,true),
   surface=attr('surface',Uint8Array,1),dye=attr('dye',Uint8Array,1),joints=attr('skinIndex',Uint8Array,4),
   weights=attr('skinWeight',Float32Array,4);
  let start=0;
  for(const part of parts){
   const {geometry:g,parent:bone,matrixWorld:matrix}=part,a=g.attributes;
   const mirrored=matrix.determinant()<0,transform=new T.Matrix3().getNormalMatrix(matrix);
   const primary=bones.indexOf(bone);
   rest.array.set(a.position.array,3*start);color.array.set(a.col.array,3*start);
   dye.array.set(a.dye.array,start);surface.array.set(a.surface.array,start);
   for(let j=0;j<a.position.count;j++){
    const k=start+j;
    coords.fromBufferAttribute(a.position,j).applyMatrix4(matrix);
    normal.fromBufferAttribute(a.normal,j).applyMatrix3(transform).normalize();
    p.setXYZ(k,coords.x,coords.y,coords.z);n.setXYZ(k,normal.x,normal.y,normal.z);
    let l=primary,r=primary,w=0;
    const y=coords.y;
    // Use the same blend band on either side of a joint.
    function hinge(child,center,width){
     l=bones.indexOf(child.parent);r=bones.indexOf(child);
     w=T.MathUtils.smoothstep(center-y,-width,width)
    }
    switch(part.name){
     case 'Tunic':
      if(y>1){r=bones.indexOf(spine);w=T.MathUtils.smoothstep(y,1,1.265);break}
      r=bones.indexOf(legs[+(coords.x>0)].leg);
      w=.49*T.MathUtils.smoothstep(.89-y,0,.26)*clamp(abs(coords.x)*11);break;
     case 'Thigh':
      if(y>.66)hinge(bone,.866,.105);else hinge(bone.children[0],.446,.087);break;
     case 'Boot':
      if(y>.29)hinge(bone,.446,.087);else hinge(bone.children[0],.113,.061);break;
     case 'Shoe':hinge(bone,.113,.061);break;
     case 'Sleeve':
      if(y>1.22)hinge(bone,1.349,.074);else hinge(bone.children[0],1.081,.087);break;
     case 'Glove':hinge(bone,1.081,.087);break;
     case 'Pony':case 'Mantle':{
      const d=(part.name==='Pony'?1.628:1.33)-y,step=bone.step;
      const seg=d>step*1.5?2:1;
      l=primary+seg-1;r=l+1;w=T.MathUtils.smoothstep(d/step,seg-.5,seg+.5);break
     }
    }
    joints.setXYZW(k,l,r,0,0);weights.setXYZW(k,1-w,w,0,0)
   }
   const ids=g.index.array;
   for(let i=0;i<ids.length;i+=3)index.push(start+ids[i],start+ids[i+(mirrored?2:1)],start+ids[i+(mirrored?1:2)]);
   start+=a.position.count
  }
  geo.setIndex(index);outfits.set(id,geo)
 }
 parts.forEach(part=>part.removeFromParent());
 const skin=new T.SkinnedMesh(outfits.get(id),costume);
 root.add(skin);skin.bind(new T.Skeleton(bones));
 skin.boundingSphere=new T.Sphere(V(0,1,0),1.85);
 return skin
}

// Reduce the shared facade in local space. Keep the artist's separate
// normals and UV seams, but weld positions before removing collapsed faces.
const townHouses=[];
let houseLevels;
function clusterHouse(source,cell){
 const g=source.clone(),p=g.attributes.position,groups=new Map(),byVertex=[];
 for(let i=0;i<p.count;i++){
  const v=V().fromBufferAttribute(p,i),key=v.clone().divideScalar(cell).round().toArray().join(',');
  if(!groups.has(key))groups.set(key,{sum:V(),n:0});
  const bucket=groups.get(key);
  bucket.sum.add(v);bucket.n++;byVertex.push(bucket)
 }
 for(const b of groups.values())b.sum.divideScalar(b.n);
 byVertex.forEach(({sum:v},i)=>p.setXYZ(i,v.x,v.y,v.z));
 const ids=source.index.array,keep=[];
 for(let i=0;i<ids.length;i+=3){
  const a=ids[i],b=ids[i+1],c=ids[i+2];
  if(byVertex[a]!==byVertex[b]&&byVertex[b]!==byVertex[c]&&byVertex[a]!==byVertex[c])keep.push(a,b,c)
 }
 g.setIndex(keep);
 return g
}
function townHouse(){
 const lod=new T.LOD(),full=asset('House',lod);
 if(!houseLevels){
  const material=paint(6);material.defines.HOUSE=1;
  houseLevels=[full.geometry,clusterHouse(full.geometry,.12),clusterHouse(full.geometry,.32)].map(g=>[g,material])
 }
 lod.remove(full);
 houseLevels.forEach(([g,m],i)=>{
  const mesh=new T.Mesh(g,m);
  mesh.visible=i===0;
  lod.addLevel(mesh,[0,30,62][i],.1)
 });
 // Select once for all passes so reflections do not switch the detail level.
 lod.autoUpdate=false;scene.add(lod);townHouses.push(lod);return lod
}
