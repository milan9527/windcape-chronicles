// The street, collisions and far LOD are always present. Keep the same uniform
// objects for shop interiors that may open while their textures are loading.
const marketStream=(()=>{
 const maps=['oakMap','linenMap','limestoneMap','plaqueA','plaqueB','plaqueC'];
 for(const name of maps)uniforms[name]={value:null};
 const shops=[];
 let loading=false,retryAt=0;
 function requestData(){
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='market-data.js';
   script.onload=()=>{script.remove();resolve()};
   script.onerror=()=>{script.remove();reject(new Error('Market data unavailable'))};
   document.head.append(script)
  })
 }
 async function load(p){
  loading=true;
  try{
   if(typeof shopData==='undefined')await requestData();
   const loader=new T.TextureLoader();
   await Promise.all(maps.map(async(name,i)=>{
    if(uniforms[name].value)return;
    const texture=await loader.loadAsync(shopImages[i]);
    if(i<3)texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=4;
    uniforms[name].value=texture
   }));
   // Decode the closest facade first and yield between buildings.
   while(shops.length){
    await new Promise(resolve=>setTimeout(resolve,0));
    shops.sort((a,b)=>p.distanceToSquared(b.lod.position)-p.distanceToSquared(a.lod.position));
    const {lod,kind}=shops[shops.length-1];
    const mesh=marketMesh(kind);
    mesh.layers.mask=lod.layers.mask;
    mesh.visible=false;
    lod.addLevel(mesh,0);
    shops.pop()
   }
  }catch(error){
   retryAt=performance.now()+10000;
   console.warn('商业街暂用远景模型',error)
  }finally{loading=false}
 }
 return {
  register(lod,kind){shops.push({lod,kind})},
  get ready(){return !shops.length},
  approach(p){
   if(!shops.length||loading||performance.now()<retryAt)return;
   if(shops.some(({lod})=>p.distanceToSquared(lod.position)<34*34))load(p)
  }
 }
})();

// Keep each shop to one draw call. Red and green store tangent normals,
// blue stores luminance. The lettering uses regular colour textures.
function marketMesh(kind){
 const {count,bytes}=shopData[kind], raw=atob(bytes), buffer=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)buffer[i]=raw.charCodeAt(i);
 const data=new DataView(buffer.buffer), geo=new T.BufferGeometry();
 let offset=0;
 const fields=[['position',3,'getInt16',2,8000],['normal',3,'getInt8',1,127],
               ['col',3,'getUint8',1,255],['sway',1,'getUint8',1,1],['uv',2,'getInt16',2,2048]];
 for(const [name,size] of fields)geo.setAttribute(name,new T.BufferAttribute(new Float32Array(size*count),size));
 for(let i=0;i<count;i++){
  for(const [name,size,read,step,scale] of fields){
   const a=geo.attributes[name].array;
   for(let j=0;j<size;j++,offset+=step)a[i*size+j]=data[read](offset,true)/scale
  }
 }
 const indices=new Uint16Array((buffer.length-offset)/2);
 for(let j=0;j<indices.length;j++,offset+=2)indices[j]=data.getUint16(offset,true);
 geo.setIndex(new T.BufferAttribute(indices,1));
 return new T.Mesh(geo,mats[8])
}
