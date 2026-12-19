'use strict';
// World units are metres. Each shape carries its own vertical interval.
// Only moving bodies bypass the static 6 m grid.
const solid=(()=>{
 const all=[],grid=new Map(),moving=[],cell=x=>floor(x/6),R=.32,H=1.86,eps=.0001;
 function add(o){
  all.push(o);
  const r=o.r||hypot(o.u,o.v);
  for(let i=cell(o.x-r);i<=cell(o.x+r);i++)
   for(let j=cell(o.z-r);j<=cell(o.z+r);j++){
    const key=i+','+j;
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(o)
   }
  return o
 }
 function box(tag,x,z,lo,hi,w,d,a=0){
  return add({tag,x,z,lo,hi,u:w/2,v:d/2,c:cos(a),s:sin(a),a})
 }
 function round(tag,x,z,lo,hi,r){return add({tag,x,z,lo,hi,r})}
 function follow(tag,p,r,h,enabled=()=>true){
  moving.push({tag,p,r,h,enabled})
 }
 function near(x,z,dx=0,dz=0,r=R){
  const set=new Set();
  for(let i=cell(min(x,x+dx)-r);i<=cell(max(x,x+dx)+r);i++)
   for(let j=cell(min(z,z+dz)-r);j<=cell(max(z,z+dz)+r);j++){
    const list=grid.get(i+','+j);
    if(list)for(const o of list)if(!o.enabled||o.enabled())set.add(o)
   }
  for(const o of moving)if(o.enabled()&&abs(o.p.x-x)<abs(dx)+r+o.r&&abs(o.p.z-z)<abs(dz)+r+o.r)
   set.add(Object.assign(o,{x:o.p.x,z:o.p.z,lo:o.p.y,hi:o.p.y+o.h}));
  return set
 }
 // Smallest horizontal displacement out of a cylinder or rounded box.
 function contact(o,x,z,r){
  let a=x-o.x,b=z-o.z;
  if(o.r)r+=o.r;
  else{
   let u=o.c*a-o.s*b,v=o.s*a+o.c*b;
   if(abs(u)>=o.u+r||abs(v)>=o.v+r)return;
   const du=u-clamp(u,-o.u,o.u),dv=v-clamp(v,-o.v,o.v);
   if(!du&&!dv){
    if(o.u-abs(u)<o.v-abs(v))return [o.c*(Math.sign(u)||1)*(o.u+r-abs(u)),-o.s*(Math.sign(u)||1)*(o.u+r-abs(u))];
    return [o.s*(Math.sign(v)||1)*(o.v+r-abs(v)),o.c*(Math.sign(v)||1)*(o.v+r-abs(v))]
   }
   a=o.c*du+o.s*dv;b=o.c*dv-o.s*du
  }
  if(a*a+b*b>=(r-eps)**2)return;
  const d=hypot(a,b);
  return d?[a*(r/d-1),b*(r/d-1)]:[r,0]
 }
 function floorAt(x,z,y,set=near(x,z),r=R){
  let h=height(x,z,y);
  for(const o of set)if(o.hi>h&&o.hi<=y+eps&&contact(o,x,z,r))h=o.hi;
  return h
 }
 function blocked(x,y,z,r=R,h=H,set=near(x,z,0,0,r)){
  for(const o of set)if(o.lo<y+h-eps&&o.hi>y+eps&&contact(o,x,z,r))return o
 }
 function moveBody(p,dx,dz,r=R,h=H){
  const set=near(p.x,p.z,dx,dz,r+.4),n=max(1,Math.ceil(hypot(dx,dz)/.09));
  const room=p.x>100;
  for(let k=0;k<n;k++){
   let x=p.x+dx/n,z=p.z+dz/n;
   for(let j=0;j<5;j++){
    x=clamp(x,room?roomX-3.03:-47,room?roomX+3.03:47);
    z=clamp(z,room?-.88:-76,room?3.36:44);
    let moved=false;
    for(const o of set){
     if(o.p===p||o.lo>=p.y+h-eps||o.hi<=p.y+eps)continue;
     const d=contact(o,x,z,r);
     if(d){x+=d[0];z+=d[1];moved=true}
    }
    if(!moved){p.x=x;p.z=z;break}
   }
  }
  return floorAt(p.x,p.z,p.y,set,r)
 }
 function ceiling(p){
  let limit=Infinity;
  for(const o of near(p.x,p.z))if(o.lo>=p.y+H-eps&&contact(o,p.x,p.z,R))limit=min(limit,o.lo-H);
  return limit
 }
 function recover(p){
  if(!blocked(p.x,p.y,p.z))return;
  for(let i=1;i<=60;i++)for(let j=0;j<8*i;j++){
   const a=tau*j/(8*i),x=p.x+.15*i*sin(a),z=p.z+.15*i*cos(a),y=height(x,z);
   if(abs(x)<=47&&z>=-76&&z<=44&&!blocked(x,y,z))return p.set(x,y,z)
  }
  p.copy(at(0,22))
 }
 // Clip a camera sweep against inflated shapes, including overhead spans.
 function sweep(x,y,z,dx,dy,dz,r=.18){
  let end=1;
  for(const o of near(x,z,dx,dz,r)){
   let enter=0,exit=end;
   function slab(a,b,l,h){
    if(abs(b)<1e-8)return a>=l&&a<=h;
    let t1=(l-a)/b,t2=(h-a)/b;
    enter=max(enter,min(t1,t2));exit=min(exit,max(t1,t2));
    return enter<=exit
   }
   if(!slab(y,dy,o.lo-r,o.hi+r))continue;
   const a=x-o.x,b=z-o.z;
   if(o.r){
    const A=dx*dx+dz*dz,B=a*dx+b*dz,C=a*a+b*b-(r+o.r)**2,D=B*B-A*C;
    if(A<1e-9){if(C>0)continue}
    else{
     if(D<0)continue;
     enter=max(enter,(-B-sqrt(D))/A);exit=min(exit,(-B+sqrt(D))/A);
     if(enter>exit)continue
    }
   }else if(!slab(a*o.c-b*o.s,dx*o.c-dz*o.s,-o.u-r,o.u+r)||
            !slab(b*o.c+a*o.s,dz*o.c+dx*o.s,-o.v-r,o.v+r))continue;
   end=enter
  }
  const steps=Math.ceil(hypot(dx,dy,dz)/.14);
  for(let i=1;i<=steps&&i-1<end*steps;i++){
   const a=min(end,i/steps);
   if(y+a*dy<height(x+a*dx,z+a*dz,y+a*dy)+r){end=(i-1)/steps;break}
  }
  return max(0,end)
 }
 return {all,box,round,follow,blocked,floorAt,moveBody,ceiling,recover,sweep,R,H}
})();
