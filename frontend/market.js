// Keep each shop to one draw call. Red and green store tangent normals,
// blue stores luminance. The lettering uses regular colour textures.
['oakMap','linenMap','limestoneMap','plaqueA','plaqueB','plaqueC'].forEach((name,i)=>{
 const texture=new T.TextureLoader().load(shopImages[i]);
 if(i<3)texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.anisotropy=4;
 uniforms[name]={value:texture}
});
function marketMesh(kind){
 const {count,bytes}=shopData[kind], buffer=Uint8Array.from(atob(bytes),v=>v.charCodeAt(0));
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
