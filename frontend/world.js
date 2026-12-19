'use strict';
const pathX=z=>z<0?0:-3.85*sin(z*pi/22)*min(1,z*.23), road=z=>1.39+.23*cos(z*.67);
function ground(x,z){
 let w=sin(x*.41+z*.23)*.28+cos(z*.67-x*.33)*.12+sin(z*.18+x*.46)*.24;
 let a=clamp((abs(x-pathX(z))-1)*.44),p=3.02+6.8*clamp((z-5)/16)**1.72;
 p+=a*(w+.52*sin(x*.24+z*.32)+.51);
 p-=max(0,4-z+.5*sin(x*.46))*.21+max(0,-5-z+1.7*sin(x*.43))*.92;
 p-=max(0,hypot(x,z-15)-30+w*3)*1.6;
 let island=3.15-max(0,hypot(x*.93,z+54)-18)*1.36+w*a*clamp((hypot(x,z+54)-14)*.25);
 let hill=(cx,cz,r,h)=>h-max(0,hypot(x-cx,z-cz)-r+w*2)*1.48+w;
 return max(-3,p,island,hill(-31,-14,8,13),hill(32,-20,9,10),hill(24,9,6,9),hill(-21,14,5,10),hill(-12,31,4,13))
}
function bridgeLevel(z){return 2.89+.21*clamp((-z-12)/16)}
function height(x,z,feet=Infinity){
 if(abs(x-150)<6&&abs(z)<6)return 3.15;
 let y=ground(x,z);
 if(onPier(x,z))y=max(y,.76);
 if(feet>=2.11&&z<2&&z>-44&&abs(x)<2.72)y=max(y,bridgeLevel(z));
 return max(-.52,y)
}
let stone=new Geo(),foam=new Geo(),castle=new Geo();
const rockColors=[0x859697,0x75828a,0x8e9596,0xadb2a9],gold=0xffc764,ivory=0xfff3d2,wall=0xf3e2cb,brick=0xd7bba3,roof=0x277da3,blue=0x29426b,wood=0x734637,teal=0x22ffeb;
const mills=[],breezes=[];
function soil(x,z){
 let f=sin(z*.62+x*.35)*.16+sin(x*.69-z*.2)*.19+sin(x*.26+z*.11)*.24+rand(-.06,.06);
 let k=blend(0x329668,0xbdda51,clamp(.45+f));
 if(z < -34)k=blend(k,0xe5d4b7,clamp(16-hypot(x,z+54)));
 if(z>=0||z < -33)k=blend(k,0xddaf74,clamp((road(z)-abs(x-pathX(z))+rand(-.31,.31))/.51+.59));
 return blend(k,0xe8d498,clamp(1.6-ground(x,z)))
}
function terrain(){
 // Keep the shared border samples identical. Each tile owns a small 16-bit index buffer.
 const tiles=new Map(),cols=multiDraw?6:3,rows=multiDraw?8:4;
 function vertex(tile,p){
  if(p.tile!==tile){
   p.tile=tile;p.index=tile.w.length;
   tile.p.push(...p.q);tile.n.push(...p.n);tile.c.push(...p.c);tile.w.push(0)
  }
  return p.index
 }
 let row;
 for(let j=-180;j<=100;j++){
 let next=[];
 for(let i=-114;i<=114;i++){
 let x=i*.48+rand(-.11,.11),z=j*.48+rand(-.11,.11),y=ground(x,z);
 let normal=V(ground(x-.49,z)-ground(x+.49,z),.98,ground(x,z-.49)-ground(x,z+.49)).normalize();
 let lichen=clamp((.85-normal.y)*3.25);
 let p={q:[x,y,z],c:blend(soil(x,z),blend(0x6b7989,0xafaca1,.5+.32*sin(.85*z+.41*x)+.17*sin(y*2)),lichen),n:normal.toArray()};next.push(p);
 if(i>-114&&row){
 let a=row[i+113],b=row[i+114],c=next[i+113];
 if(max(y,a.q[1],b.q[1],c.q[1])<-.4)continue;
 const key=floor((i+113)*cols/228)+cols*floor((j+179)*rows/280);
 let tile=tiles.get(key);
 if(!tile){tile=new Geo();tile.indices=[];tiles.set(key,tile)}
 for(let [u,v,w] of [[a,c,b],[c,p,b]]){
 let slope=max(abs(u.q[1]-v.q[1]),abs(v.q[1]-w.q[1]),abs(w.q[1]-u.q[1]));
 if(slope>.54)rand(); // Keep layout sampling stable.
 tile.indices.push(vertex(tile,u),vertex(tile,v),vertex(tile,w));
 }
 }
 }
 row=next
 }
 staticBatch([...tiles.values()],5);
 for(let j=0;j<255;j++){
 let z=rand(1,32),x=pathX(z)+rand(-1.22,1.22),k=rand(.025,.19);
 if(hypot(x,z-22)<.7)continue;
 stone.ball(x,ground(x,z)+.008,z,k,k*.12,k*.7,pick([0xeed6a0,0xc8a271,0xfbe6bb,0xd8b78c]),6,3,.17)
 }
 for(let i=0;i<380;i++){
 let x=rand(-42,42),z=rand(-42,37),k=rand(.28,2.3);
 if(abs(x-pathX(z))<3.6||hypot(x,z-22)<4)continue;
 let y=ground(x,z);
 if(y<-.7)continue;
 const [a,b]=bank(x,z,k);
 rock(a,ground(a,b)-.1,b,k)
 }
}
function rock(x,y,z,k){
 if(k>.38)solid.round('rock',x,z,y-.66*k,y+.65*k,.83*k);
 stone.lathe(x,y,z,[[-k*.66,k,k*.7],[k*.24,k*.84,k*.67],[k*.56,k*.53,k*.52,k*.15],[k*.69,0]],pick(rockColors),7,rand(0,3),.24)
}
function mountains(){
 const sectors=Array.from({length:multiDraw?25:10},()=>new Geo());
 for(let band=0;band<3;band++)for(let j=0;j<50;j++){
  const ridges=sectors[floor(j*sectors.length/50)];
  let a=j*tau/50+rand(-.05,.05),r=rand(78,98)+band*43,
   x=sin(a)*r,z=cos(a)*r,h=rand(9,30)+band*10,s=rand(14,33);
  if(abs(x)<32&&z<0)h*=.36;
  let k=rand(-9,9),c=pick([0x356d84,0x405687,0x47848e,0x326585,0x4e7e9c]);
  if(!band)c=blend(c,0x2c9775,.53);
  // Move each entire mountain back until its nearest face clears the playfield and orbit camera.
  const start=ridges.p.length;
  // Tall spurs continue through successive cross sections.
  decorate(()=>{
   const N=23,f=Array.from({length:N},()=>rand(.56,1.33));
   let last;
   for(let [p,width] of [[-.37,1.55],[.19,1.05],[.32,.87],[.52,.61],[.59,.53],[.83,.28],[.89,.19],[1,0]]){
    const ring=f.map((v,i)=>{
     let u=tau*i/N+p*.11,w=v*width*s*rand(.86,1.13);
     return [x+sin(u)*w+k*p,h*(p+rand(-.055,.055)*width),z+cos(u)*w+p*k*.4]
    });
    if(!band && (p===.52||p===.83))decorate(()=>{
     for(let i=0;i<N;i++){
      let a=ring[i],b=ring[(i+1)%N];
      for(let t=0;t<1;t+=rand(.16,.47)){
       let x=mix(a[0],b[0],t),z=mix(a[2],b[2],t),y=mix(a[1],b[1],t)-.38,h=rand(.76,2.74);
       let u=h*.236*z/r,v=-h*.236*x/r,clr=tint(0x125451,rand(.81,1.36));
       for(let j=0;j<2;j++){
        let l=y+h*j*.34,d=1.-.32*j;
        ridges.tri([x-u*d,l,z-v*d],[x+u*d,l,z+v*d],[x,l+h*.72,z],[clr,clr,tint(clr,1.6)],[0,.28,1])
       }
      }
     }
    });
    if(last)for(let i=0;i<N;i++){
     let l=(i+1)%N,m=tint(c,rand(.94,1.07));
     ridges.tri(last[i],last[l],ring[i],m);
     if(width)ridges.tri(last[l],ring[l],ring[i],m)
    }
    last=ring
   }
  });
  const dx=sin(a),dz=cos(a),limit=abs(dx)*53+(dz<0?-82:50)*dz;
  let offset=0;
  for(let i=start;i<ridges.p.length;i+=3)offset=max(offset,limit-ridges.p[i]*dx-ridges.p[i+2]*dz);
  for(let i=start;offset&&i<ridges.p.length;i+=3){ridges.p[i]+=dx*offset;ridges.p[i+2]+=dz*offset}
  for(let i=0;i<90;i++)rand()
 }
 staticBatch(sectors,7)
}
// Stepped cornices, leaded lancets and gold ribs.
function masonry(x,y,z,r,h,c){
 const d=y+h;
 for(let [level,w,stone] of [[.47,.95,brick],[.765,1.1,brick],[.794,1.075,gold],[.9,1.096,ivory],[.98,1.16,blue]]){
  castle.lathe(x,y+h*level,z,[[-.12,r*w*.94],[-.055,r*w],[.04,r*w],[.075,r*w*.92]],stone,10);
 }
 for(let j=0;j<10;j++){
  let a=tau*j/10,u=sin(a),v=cos(a),p=(w,dy,b=0)=>[x+r*w*u+b*v,d+dy,z+r*w*v-b*u];
  castle.rod(p(1.35,.05),p(.823,r*.72),r*.026,r*.021,0x78bdcc,4);
  castle.rod(p(.823,r*.72),p(.055,r*2.58),r*.021,.017,0x86c2ce,4);
  castle.ball(...p(1.34,.05),.083,.28,.083,gold,4,2);
  let a2=a+pi/10;
  castle.box(x+sin(a2)*r*.924,y+h*.603,z+cos(a2)*r*.924,r*.128,h*.36,r*.132,ivory,a2);
  castle.tri(p(.89,-.27*h,-r*.156),p(.89,-.27*h,r*.156),p(.89,-.214*h),blue);
  castle.box(...p(.91,-.356*h),.044,h*.197,.04,gold,a);
  castle.box(...p(.92,-.33*h),r*.31,.038,.05,gold,a);
  if(j%2==0&&r>1.65){
   castle.box(...p(.865,.53*r),r*.32,r*.48,.22*r,ivory,a);
   castle.box(...p(.99,.54*r),r*.17,r*.33,.06,blue,a);
   castle.lathe(...p(.867,.735*r),[[0,.31*r],[r*.66,0]],c,5)
  }
 }
 castle.lathe(x,d,z,[[r*2.34,r*.165],[r*2.38,r*.19],[r*2.47,.105],[r*3.37,0]],gold,10);
 castle.ball(x,d+r*2.69,z,.139,.18,.139,gold,7,4);
 if(r>1.53){
  const top=d+r*3.21;
  for(let j=0;j<8;j++){
   const pt=(f,v)=>[x-f*r*1.34,top+r*(.067*sin(f*8)-v*.32*(1.-f*.78)),z+.16*sin(f*6)];
   let u=j/8,v=(j+1)/8;
   castle.quad(pt(u,0),pt(u,1),pt(v,1),pt(v,0),j===1?gold:0xd93651,[0,1,0])
  }
 }
}
function adornBridge(){
 for(let side of [-1,1])for(let j=0;j<40;j++){
  const z=-j,y=height(0,z),x=2.59*side;
  castle.box(x,y+.48,z,.092,.49,.104,wall);
  castle.box(x,y+.741,z,.182,.085,1,gold);
  castle.box(2.28*side,y+.003,z,.174,.025,1.005,0xa7896a);
  castle.box(2.12*side,y+.004,z,.06,.025,1.005,gold);
  if(j%8===0){
   castle.box(x,y+.96,z,.74,.14,.74,blue);
   castle.box(x,y+1.09,z,.78,.1,.78,gold);
   castle.box(x,y+.166,z,.81,.32,.81,brick);
   castle.ball(x,y+1.48,z,.235,.51,.235,0x4aedff,6,2);
   for(let a=0;a<tau-.01;a+=pi*.5){
    const px=x+.26*sin(a),pz=z+.26*cos(a);
    castle.rod([px,y+1.13,pz],[px,y+1.76,pz],.05,.017,blue,5);
    castle.rod([px,y+1.76,pz],[x,y+2.18,z],.038,.021,gold,5)
   }
  }else if(j%2===0){
   castle.ball(x,y+.48,z,.126,.29,.26,gold,4,2);
   castle.ball(x-.074*side,y+.48,z,.077,.17,.16,blue,4,2)
  }
 }
 for(let [x,z] of [[-21,-56],[-12,-60],[11,-46],[14,-52],[-6,-50],[9.7,-51.8],[-9,-45],[12,-43]]){
  let y=ground(x,z);
  if(y<1)continue;
  for(let j=0;j<5;j++)foliage.crown(x+rand(-1,1),y+rand(1.4,3.3),z+rand(-1,1),rand(1,1.58),x<0,3)
 }
}
function tree(x,z,S,pink=false,lean=0,lift=0){
 let y=ground(x,z)-.23, palette=pink?[0xcf5081,0xf6789c,0xffa5b7,0xffcfcc,0xffb7cf]:[0x207e62,0x51ac58,0x96cc41,0xc0df4c,0x9ad64b];
 let bark=pink?0x593641:0x685043;
 let pt=(a,h,b)=>[x+S*a,y+S*h+lift*clamp(h/1.68),z+S*b];
 let A=pt(0,-.36,0),B=pt(lean*.25,1.68,.12),C=pt(lean*.86,2.85,0);
 stone.rod(A,B,.39*S,.276*S,bark).rod(B,C,.26*S,.185*S,bark);
 stone.ball(...B,.279*S,.29*S,.279*S,bark);for(let i=0;i<6;i++)stone.rod(pt(sin(i)*.86,0,cos(i)*.86),pt(0,.86,0),.04*S,.255*S,bark,5)
 for(let i=0;i<8;i++){
 let a=i*2.4,r=i<6?rand(1,1.94):.5,H=i<6?rand(3,3.97):4.9;
 let b=pt(sin(a)*r*.53+lean*.87,H-.86,cos(a)*r*.59),c=pt(sin(a)*r+lean,H,cos(a)*r);
 stone.rod(i<6?B:C,b,S*.13,S*.085,bark,5).rod(b,c,S*.09,S*.034,bark,5);
 for(let j=0;j<6;j++){
 let k=rand(.69,1.25)*S,l=j<2?j:floor(rand(1,5)),
 X=c[0]+rand(-.77,.77)*S,Y=c[1]+S*(l*.18-.3),Z=c[2]+rand(-.7,.7)*S;
 decorate(()=>foliage.crown(X,Y,Z,k,pink,l));
 }
 }
 solid.round('tree',x,z,y,y+3.1*S+lift,.36*S);
}
function pine(x,z,h){
 if(ground(x,z)<1)return;
 [x,z]=bank(x,z,.27*h);
 const y=ground(x,z);
 if(y<1)return;
 solid.round('tree',x,z,y-.3,y+h,.063*h);
 stone.rod([x,y-.3,z],[x,y+h,z],h*.063,.02,wood,5);
 decorate(()=>foliage.fir(x,y,z,h))
}
// Keep flowers and grass tufts intact as the draw range changes.
const meadowCells=[];
function updateMeadow(view){
 for(const {mesh,ends} of meadowCells){
  const g=mesh.geometry,b=g.boundingSphere;
  const distance=view.position.distanceTo(b.center)-b.radius;
  const count=Math.ceil(ends.length*(1-T.MathUtils.smoothstep(distance,12,32)));
  mesh.visible=count>0;
  if(count)g.setDrawRange(0,ends[count-1])
 }
}
function meadow(){
 const cells=new Map();
 for(let i=0;i<92000;i++){
 let x,z;
 if(i<31500){x=rand(-10,10);z=rand(10,27)}
 else{x=rand(-35,35);z=rand(-68,39)}
 let y=ground(x,z),d=abs(x-pathX(z))-road(z);
 if(y<1||d<rand(-.32,.08)||z< -32&&hypot(x,z+54)<15||abs(y-ground(x+.25,z))>.28)continue;
 const key=Math.floor(x/14)+16*Math.floor(z/14)+(i<31500?512:0);
 if(!cells.has(key))cells.set(key,{g:new Geo(),ends:[]});
 const {g,ends}=cells.get(key),f=g;
 let size=rand(.09,.345)*clamp(d*2+.4,.26,1)*(.92+.36*sin(x*1.6+z)),base=soil(x,z),
 top=blend(base,0xfff991,rand(.08,.58)),bottom=blend(base,0x096546,.61);
 for(let j=0;j<4;j++){
 let a=rand(0,tau),w=rand(.012,.043),u=sin(a)*w,v=cos(a)*w,h=size*rand(.55,1.26),
 X=x+rand(-.13,.13),Z=z+rand(-.13,.13);
 g.tri([X-u,y-.075,Z-v],[X+u,y-.075,Z+v],[X+.09+v*2,y+h,Z-u*2],[bottom,base,top],[0,1,0],[0,0,h*.37])
 }

 if(rand()<.057&&size>.12){
 let color=pick([0xfffdea,0xffffff,0xffbb25,0xfffaef,0xff937a,0x999aff]),N=i<31500?4:1;
 for(let k=0;k<N;k++){
 let X=x+rand(-.29,.29),Z=z+rand(-.22,.22),Y=ground(X,Z),h=rand(.18,.39),w=rand(.03,.067);
 f.tri([X-.014,Y-.03,Z],[X+.014,Y-.03,Z],[X,Y+h,Z],0x3b983d,[0,1,0]);
 for(let j=0;j<5;j++){
 let a=tau*j/5,u=sin(a)*w,v=cos(a)*w;
 f.tri([X,Y+h,Z],[X+u-v*.67,Y+h+w*.53,Z+v+u*.67],[X+u+v*.67,Y+h+w*.94,Z+v-u*.67],color,[0,1,0],[-1,.016,.016])
 }
 f.ball(X,Y+h+w*.36,Z,w*.41,w*.35,w*.41,0xffb529,4,2)
 }
 }
 ends.push(g.p.length/3)
 }
 for(const {g,ends} of cells.values()){
  const mesh=g.mesh(scene,1);
  mesh.geometry.computeBoundingSphere();
  mesh.geometry.boundingSphere.radius+=.5;
  meadowCells.push({mesh,ends:new Uint32Array(ends)})
 }
}
function spire(x,y,z,r,h,c=roof){
 solid.round('tower',x,z,y,y+h,r);
 solid.round('roof',x,z,y+h-.1,y+h+r*2.6,r*1.32);
 decorate(()=>masonry(x,y,z,r,h,c));
 castle.lathe(x,y,z,[[0,r*1.14],[.3,r],[h*.76,r*.86],[h*.78,r*1.03],[h*.88,r*1.05],[h*.9,r*.95],[h,r]],wall,10)
 castle.lathe(x,y+h,z,[[-.09,r*1.34,r*1.34,0,0,gold],[.06,r*1.34],[r*.72,r*.82],[r*2.58,.13,.13,0,0,gold],[r*3.3,0]],c,10);
 for(let i=0;i<10;i++){
 let a=i*tau/10;
 castle.box(x+sin(a)*r*.86,y+h*.64,z+cos(a)*r*.86,r*.31,h*.2,.13,blue,a);
 castle.box(x+sin(a)*r,y+h*.84,z+cos(a)*r,r*.4,h*.09,.14,c,a)
 }
}
function town(){
 for(let j=0;j<28;j++){
 let a=tau*j/28,x=sin(a)*17,z=-54+cos(a)*17;
 if(abs(x)<3&&z>-48)continue;
 if(j%3===1)spire(x,2,z,1.5,rand(4,7),blue);
 else{
   castle.box(x,3.7,z,4,3,1,brick,a);
   solid.box('wall',x,z,2.2,5.2,4,1,a)
  }
 }
 // Keep a continuous lane west of the palace, from the bell to the north courtyard.
 for(const [x,z,r,h] of [[6,-59,3.4,19],[.1,-58,1.83,14],[10.6,-56.7,2.24,15],[8,-52.8,1.9,10],[-8,-51,1.75,10],
   [-12,-53,1.63,8],[-9,-62.5,1.8,10],[6,-65,1.46,8],[12,-49.5,1.42,6],[-4.7,-66.7,1.4,6.4]]){
  spire(x,2.6,z,r,h,0x28649d)
 }
 for(let r of [8.3,8.6,10.4])castle.ring(6,24,-60,r,r===8.6?.29:.12,0xffdf80,80);
 for(let i=0;i<12;i++){
 let a=i*pi/6;
 castle.ball(6+10.33*sin(a),24+10.33*cos(a),-60,.47,i%3===0?1.43:.72,.4,gold,4,2)
 }
 for(let z=0;z>-40;z-=2){
 let y=height(0,z);
 solid.box('deck',0,z,y-.535,min(y,bridgeLevel(z))-.05,5.46,2.02);
 if(z%8===0)solid.round('pier',0,z,-1,y-.1,2.1);
 castle.box(0,y-.27,z,5.46,.53,2.02,wall);
 for(let k of [-1,1]){
 solid.box('rail',k*2.59,z,y-.06,y+.78,.33,2.02);
 if(z%8===0)solid.box('post',k*2.59,z,y-.1,y+2.33,.81,.81);
 castle.box(k*2.59,y+.16,z,.33,.38,2.02,brick);
 if(z%8===0){
 castle.box(k*2.59,y+.56,z,.72,1.2,.72,wall);
 castle.ball(k*2.59,y+2.1,z,.093,.23,.093,gold,5,2);
 }else castle.box(k*2.6,y+.71,z,.13,.13,2.09,wall)
 }
 if(z%8===0)castle.lathe(0,0,z,[[-1,2,1.75],[.9,1.7,1.33],[2.45,2.7,3.9]],brick,8);
 }
}
function mill(x,z,S){
 let y=ground(x,z);
 solid.round('mill',x,z,y-1,y+5.6*S,S*1.34);
 castle.lathe(x,y,z,[[-1,S*1.34],[4*S,S],[4.09*S,S*1.37,S*1.37,0,0,0xda5544],[5.6*S,0]],ivory,10);
 decorate(()=>{
  for(let j=0;j<10;j++){
   let a=j*pi*.2;
   castle.box(x+1.13*S*sin(a),y+2.1*S,z+1.13*S*cos(a),.15*S,3.84*S,.14*S,wood,a);
   castle.box(x+1.19*S*sin(a+.314),y+1.6*S,z+1.19*S*cos(a+.314),.27*S,.6*S,.09*S,blue,a+.314)
  }
  for(let v of [.4,2.35,3.92])castle.lathe(x,y+v*S,z,[[0,S*1.29],[.14*S,S*1.29]],wood,10)
 });
 let g=new Geo();
 for(let k=0;k<4;k++){
 let a=k*pi/2;
 g.rod([0,0,0],[3.5*sin(a),3.5*cos(a),0],.069,.043,wood);
 let p=(r,w)=>[r*sin(a)+w*cos(a),r*cos(a)-w*sin(a),.04];
 for(let j=1;j<9;j++){
 let d=.67+j*.338;
 g.rod(p(d,0),p(d,.29+d*.056),.02,.02,wood,4)
 }
 g.rod(p(.68,.32),p(3.4,.48),.031,.028,wood,4);
 g.quad(p(.68,0),p(3.4,0),p(3.4,.48),p(.68,.32),ivory,[0,1,0])
 }
 g.ball(0,0,.09,.25,.25,.26,gold);
 let m=g.mesh(scene,2);m.position.set(x,y+3.86*S,z+1.42*S);m.scale.setScalar(S);mills.push(m);
}
function island(x,y,z,k){
 castle.lathe(x,y,z,[[-k*1.93,0],[-k*.65,k*.8],[-k*.15,k],[-k*.05,k,k,0,0,0x86ca53],[.08,0]],0x587389,9,0,.2);
 spire(x,y,z,k*.23,k*.9);
 decorate(()=>{
 for(let l=0;l<23;l++){
 let u=l*2.4,s=rand(.58,.93)*k;
 let X=x+sin(u)*s,Z=z+cos(u)*s;
 foliage.crown(X,y+.036*k,Z,k*rand(.13,.29),false,3);
 if(l%3===0)foliage.fir(X,y,Z,k*rand(.48,.91));
 if(l%2===0)castle.lathe(X,y,Z,[[-k*rand(.75,1.39),0],[-.31*k,.185*k],[0,k*.25]],0x3b6a78,5)
 }
 });
 for(let i=0;i<8;i++)castle.ball(x+rand(-1.6,1.6)*k,y-rand(1.1,2.1)*k,z,k*.14,k*.28,k*.14,0x6c8492,6,3,.18)
}
const falls=[[-23,12.28,-14,2.25,.96,-.28],[25,9.96,-16,2.65,-.81,.586]],cascades=[];
// Place scenery on the bank before adding either its mesh or collision volume.
function bank(x,z,r){
 for(const [X,,Z,w,dx,dz] of falls){
  const along=(x-X)*dx+(z-Z)*dz,across=(z-Z)*dx-(x-X)*dz;
  if(along<-.5||along>10||abs(across)>=w+r)continue;
  const shift=(across<0?-1:1)*(w+r)-across;
  return [x-dz*shift,z+dx*shift]
 }
 return [x,z]
}
function fall(x,y,z,w,dx,dz){
 // Trace each ribbon down the cliff. The two outside edges return into the bank.
 const count=36,steps=24;
 const point=(u,h,r)=>[x+dx*r-dz*u,h,z+dz*r+dx*u];
 function ribbon(i){
  const u=w*(2*i/count-1),edge=abs(u/w)**12,points=[];
  let r=-2;
  for(let j=0;j<=steps;j++){
   const f=j/steps,h=mix(y,-.15,f*f);
   while(r<13&&ground(x+dx*r-dz*u,z+dz*r+dx*u)>h)r+=.045;
   const lift=.23+.28*sin(pi*f)+.07*sin(13*u+f*4);
   points.push(point(u,h,r+mix(lift,-.17,edge)))
  }
  return points
 }
 let prev=ribbon(0);
 for(let i=1;i<=count;i++){
  const next=ribbon(i),u=w*(2*i/count-1),v=u-2*w/count;
  const c=blend(0x259abb,0x99f9ff,.54+.25*sin(4*u)+.17*cos(11*u));
  for(let j=1;j<=steps;j++){
   const lip=clamp(1-j/6),base=clamp((j-21)/3);
   const tint=blend(c,0xe2fffa,.72*lip+.61*base),n=[0,1,0];
   foam.tri(prev[j-1],next[j-1],next[j],tint,n,[v,u,u]);
   foam.tri(prev[j-1],next[j],prev[j],tint,n,[v,u,v])
  }
  if(i===count/2)cascades.push(next[steps]);
  if(i%2){
   const [a,,b]=next[steps],r=rand(.34,.69),h=rand(.19,.56),depth=rand(.38,.82);
   const spray=pick([0xc3ffff,0xe9ffff,0x95ecf4]);
   foam.ring(a,.025,b,rand(.63,1.25),.042,0xb5faff,24,pi/2);
   foam.ball(a,0,b,r,h,depth,spray,7,4,.19)
  }
  prev=next
 }
}
function world(){
 terrain();mountains();town();
 mill(-25,-13,1.84);mill(21,5,1.43);mill(-13,-45,1.15);
 island(-22,21,-53,4);island(35,26,-74,5.5);island(-36,29,-67,2.5);island(15,18,66,6)
 for(const args of falls)fall(...args);
 for(let i=0;i<165;i++){
 let x=rand(-39,39),z=rand(-41,43);
 if(abs(x)<10||hypot(x,z-22)<10)continue;
 const h=rand(2.1,6.6);
 // Preserve the seeded layout outside the two clearings.
 if(hypot(x-11,z-11)>4.3&&hypot(x-21,z-10)>6.1)pine(x,z,h)
 }
 for(let [x,z,s,p,l] of [[8.7,16.2,1.49,1,-.45],[-11,15,.99,0,.1],[-9,5,1.19,1],[10,3,1.4],[5,-2,1,1],[-8,-38,1.27,1],[7,-39,1],[13,24,1],[-13,28,1.36,1],[-5,33,1.2],[0,39,1.4,1],[16,15,1],[-29,-9,1,1]])tree(x,z,s,p,l);
 for(let [x,z,k] of [[-4.12,19,1.48],[4.3,20,1.15],[-3.5,19.55,.63],[3.66,20,.55],[-6,17.6,1.77],[6,17,1.85]])rock(x,ground(x,z),z,k)
 decorate(adornBridge);decorate(festivalDecor);decorate(places);
 stone.mesh(scene,5);castle.mesh(scene,6);foam.mesh(scene,3);
 for(const side of [-1,1])solid.box('gate',side*3.47,-36,1.9,14.3,2.3,2.78);
 // Separate spans preserve the opening and curved soffit of the Blender arch.
 for(let i=-8;i<=8;i++){
  const x=i*.30;
  solid.box('arch',x,-36,6.62+sqrt(max(0,2.515**2-(abs(x)+.15)**2)),12.6,.305,2.34)
 }
 asset('Gate',scene).position.set(0,3.1,-36);
 for(const [x,z] of [[-7.2,-43],[7.2,-44.8]]){
  const shop=townHouse();
  shop.position.set(x,3.06,z);shop.rotation.y=x<0?pi/2:-pi/2;
  solid.box('house',x,z,2.26,11.4,4.88,4.36,shop.rotation.y)
 }
 bake(foliage.finish());meadow();atmosphere();decorate(driftingPetals)
}

// Street decorations share the baked town geometry and one foliage batch.
function festivalDecor(){
 const garden=new Geo(),g=castle,up=[0,1,0],ink=0x193057,brass=0xeaa448;
 function lantern(side,z){
  const x=side*2.59,y=height(0,z)+.75;
  solid.round('lamp',x,z,y,y+2.53,.15);
  solid.round('lantern',x-side*.69,z,y+1.2,y+2.12,.214);
  const pt=(u,v,d=0)=>[x-side*u,y+v,z+d];
  const profile=rows=>rows.map(([h,r,c])=>[h,r,r,0,0,c]);
  g.lathe(x,y,z,profile([[0,.16],[.13,.15,gold],[.17,.145],[.32,.085],[.52,.079,brass],[.57,.08],[.62,.061],[1.73,.05,gold],[1.83,.075],[2.18,.055,gold],[2.22,.089],[2.34,.05,gold],[2.53,0]]),ink,8);
  for(let line of [[[0,1.74],[.04,1.91],[.22,2.05],[.47,2.1],[.64,2.06],[.69,1.99]],[[0,2.18],[.24,2.21],[.46,2.18],[.7,2.1],[.79,2.11],[.8,2.18]]]){
   for(let j=1;j<line.length;j++)g.rod(pt(...line[j-1]),pt(...line[j]),.026,.023,j===line.length-1?gold:ink,5)
  }
  const u=.69;
  g.rod(pt(u,2.1),pt(u,1.87),.017,.014,brass);
  g.lathe(...pt(u,0),profile([[.84,.05,roof],[1.1,.02,gold],[1.2,.053],[1.28,.126,gold],[1.31,.134,0xffb64a],[1.59,.181,0xffefa0],[1.73,.14,gold],[1.75,.213],[1.81,.117],[1.9,.053,gold],[1.96,0]]),ink,6);
  for(let i=0;i<6;i++){
   let a=i*pi/3,q=(r,v)=>pt(u+sin(a)*r,v,cos(a)*r);
   g.rod(q(.131,1.31),q(.182,1.59),.013,.012,ink,4).rod(q(.182,1.59),q(.14,1.73),.012,.012,brass,4)
  }
  glow(scene,...pt(u,1.55),1.17,0xffc054,.45)
 }
 function blossom(x,y,z,r,c){
  const a=rand(0,tau),h=rand(-.6,.6),s=rand(-.55,.55);
  const p=(t,d,b)=>[x+sin(t)*r*d,y+r*(b+d*(h*sin(t)+s*cos(t))),z+cos(t)*r*d];
  for(let i=0;i<6;i++){
   let t=a+i*pi/3,l=p(t-.43,.78,.3),m=p(t,1,.34),v=p(t+.43,.78,.3);
   const color=[rgb(0xffb448),rgb(c),rgb(c)];
   garden.tri([x,y,z],l,v,color,up);garden.tri(l,m,v,c,up)
  }
  garden.ball(x,y+.014,z,r*.31,r*.28,r*.31,0xffac27,5,2)
 }
 function spray(x,y,z,r){
  for(let j=0;j<9;j++){
   let a=j*2.4,d=rand(.74,1.33)*r,v=rand(-.65,.5);
   const p=(u,h,l)=>[x+d*(sin(a)*u+l*cos(a)),y+h*d,z+d*(cos(a)*u-l*sin(a))];
   for(let k of [-1,1]){
    let c=k<0?0x68ae37:0x3d893e;
    garden.tri(p(0,0,0),p(.53,.13+v*.5,.24*k),p(1,v,0),[rgb(0x205039),rgb(c),rgb(0xa8d83b)],up)
   }
  }
 }
 for(let side of [-1,1]){
  for(let z of [-4,-13,-21,-29])lantern(side,z);
  for(let z of [-8,-16,-24,-32]){
   for(let i=0;i<22;i++){
    let d=i%2?-1:1,m=i/22,t=z+d*(.32+m*1.8),x=side*(2.46+.06*sin(i*2)),y=height(0,t)+.79-.33*sin(m*pi);
    spray(x,y,t,.155);if(i%3)blossom(x-side*.08,y+.07,t,.09,pick([ivory,0xff7b65,0xffc24d]))
   }
  }
  for(let h of [4.02,6.86])for(let k of [-1,1])for(let j=0;j<26;j++){
   let x=4.7*side,y=h+rand(-.13,.07),z=(side<0?-43:-44.8)+k*1.56+rand(-.64,.64);
   spray(x,y,z,.24);blossom(x-.15*side,y+.06,z,.119,pick([ivory,0xff6292,0xff9d39,0xff5051]))
  }
  for(let j=0;j<66;j++){
   let z=rand(14,22),x=pathX(z)+side*rand(1.48,3.7),y=ground(x,z),h=rand(.38,.68);
   spray(x,y+.28,z,.25);
   garden.rod([x,y,z],[x,y+h,z],.012,.007,0x609432,3);
   if(j%2)blossom(x,y+h,z,rand(.075,.145),pick([0xfffdfa,0xff9240,0xffadc6]));
   else for(let i=0;i<9;i++){
    const a=i*2.4,r=.067-i*.004;
    garden.ball(x+cos(a)*r*.67,y+h+i*.032,z+sin(a)*r*.67,r,.064,r,blend(0x624ac8,0xe5ccff,i/9),4,2)
   }
  }
 }
 // Compass mosaics on level paving stones.
 for(let z of [-6,-18,-26,-32]){
  let y=height(0,z)+.014;
  for(let r of [.93,.85,.49])g.ring(0,y,z,r,r===.85?.045:.018,r===.85?brass:blue,56,pi/2);
  const p=(a,r)=>[sin(a)*r,y+.006,cos(a)*r];
  for(let i=0;i<8;i++){
   let a=i*pi/4;
   for(let k of [-1,1])g.tri(p(a,0),p(a+k*pi/8,.22),p(a,i%2?.48:.81),k>0?0x4299b1:blue,up)
  }
 }
 for(let z of [-41.9,-46.1]){
  const pt=(u,h=0)=>[u,7.55+.046*u*u+h,z+.14*sin(1.5*u)-.16*h];
  for(let i=0;i<24;i++){
   let x=(i-11.5)*.42,c=[0x16a9a7,ivory,0xe65a42,0xffb13c][i%4];
   g.rod(pt(x-.21),pt(x+.21),.014,.014,wood,4);
   g.tri(pt(x-.187),pt(x+.187),pt(x,-.57),c,[0,0,1]);
   g.ball(...pt(x,-.57),.027,.047,.027,gold,5,2)
  }
 }
 garden.mesh(scene,1)
}
