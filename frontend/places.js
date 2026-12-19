'use strict';

// Coordinates shared by the dock model, the player's floor and the map.
const pierDecks=[[13,-21.5,3.2,12],[16.7,-20,4.2,2.5]];
function onPier(x,z){
 return x>11&&z< -15&&z> -28&&pierDecks.some(([u,v,w,d])=>abs(x-u)<=w/2&&abs(z-v)<=d/2)
}
function places(){
 coasts();
 oldTown();
 hillside();
}

function cask(g,x,y,z,k=1,onDeck=false){
 if(!onDeck)solid.round('cask',x,z,y,y+.84*k,.355*k);
 const hoop=0x35455a,oak=0xa95430;
 g.lathe(x,y,z,[[0,.29],[.42,.355],[.84,.29],[.84,0]].map(([v,r])=>[v*k,r*k]),oak,12);
 for(const [v,r] of [[.04,.311],[.27,.349],[.57,.349],[.775,.313]])
  g.lathe(x,y+v*k,z,[[0,r*k],[.052*k,r*k]],hoop,12);
 for(let j=0;j<10;j++){
  const p=(v,r)=>[x+r*k*cos(j*tau/10),y+v*k,z+r*k*sin(j*tau/10)];
  g.rod(p(.04,.293),p(.42,.352),.009*k,.012*k,wood,3);
  g.rod(p(.42,.352),p(.8,.293),.012*k,.009*k,wood,3)
 }
}
function crate(g,x,y,z,s,onDeck=false){
 if(!onDeck)solid.box('crate',x,z,y,y+s,s,s);
 g.box(x,y+s/2,z,s,s,s,0xb36a39);
 for(const i of [-1,1]){
  for(const j of [-1,1]){
   g.box(x+i*s/2,y+s/2,z+j*s/2,.074,s,.074,wood);
   g.box(x,y+s*(.5+.45*i),z+j*s/2,s,.067,.071,0xdf9752);
   g.box(x+j*s/2,y+s*(.5+.45*i),z,.071,.067,s,0xdf9752)
  }
  g.rod([x-s/2,y,z+i*s/2],[x+s/2,y+s,z+i*s/2],.044,.044,0xe4ac6d,4);
  g.rod([x+i*s/2,y,z-s/2],[x+i*s/2,y+s,z+s/2],.044,.044,0xe4ac6d,4)
 }
}
function lantern(g,x,y,z,r){
 g.lathe(x,y,z,[[-2,0],[-1.4,.52],[-1.13,1],[-1,.78,.78,0,0,0xffdf87],[.8,.93],[1.1,1.27],[1.83,.23],[2,0]].map(([h,w,,,a,c])=>[h*r,w*r,w*r,0,0,c]),blue,6);
 for(let j=0;j<6;j++){
  const p=(u,v)=>[x+u*r*sin(j*pi/3),y+v*r,z+u*r*cos(j*pi/3)];
  g.rod(p(.78,-1),p(.93,.86),r*.092,r*.092,gold,4)
 }
}

// Build the vessel in local coordinates. A curved keel, planked hull and
// the aft rail share the same cross sections, including the raised bow.
function cutter(x,z,size,angle,paint){
 const g=new Geo(),tar=0x342641;
 const hull=(u,h,side)=>[side*(.24+.96*(1-u*u))*(.48+.52*h),-.43+1.33*h+u**4*(.55+.25*h),u*(4+.47*h)];
 const planks=[tar,0x662e28,0x89392d,gold,paint,0xc87535,paint,gold];
 for(let i=-10;i<10;i++){
  let u=i/10,v=(i+1)/10;
  for(let k of [-1,1]){
   let p=(u,h)=>hull(u,h,k);
   for(let j=0;j<8;j++){
    let a=[0,.32,.46,.6,.635,.78,.81,.95,1];
    g.quad(p(u,a[j]),p(v,a[j]),p(v,a[j+1]),p(u,a[j+1]),tint(planks[j],i%2?.98:1.04))
   }
   const rail=(u,h)=>{let a=p(u,1);a[1]+=h;return a};
   if(i%2===0){
    g.rod(rail(u,0),rail(u,.42),.041,.044,wood);
    g.ball(...rail(u,.42),.066,.081,.066,gold,5,3)
   }
   for(let h of [.39,.18])g.rod(rail(u,h),rail(v,h),.03,.03,h>.2?gold:wood,5)
  }
  g.quad(hull(u,1,-1),hull(v,1,-1),hull(v,1,1),hull(u,1,1),i%2?0xd4884f:0xc58046,[0,1,0])
 }
 const line=(a,b,r=.017,c=tar)=>g.rod(a,b,r,r,c,5);
 g.rod([0,.87,.63],[0,8.04,.63],.128,.065,wood,9);
 g.rod([0,1.35,-3],[0,2.51,-5.58],.1,.04,wood);
 for(let end of [[0,2.48,-5.53],[0,1.75,4.4],[-1.05,1,1.6],[1.05,1,1.6]])line([0,7.53,.63],end);
 for(let j of [1,2.3,6.95,7.34,7.85])g.ball(0,j,.63,.142,.104,.142,gold,8,4);
 // Billow the sails over curved battens. Trim and insignia follow the fabric.
 function sail(main){
  const pt=(u,v,d=0)=>main?
    [.14+.83*sin(u*pi)*(.72+.28*sin(v*pi))+d,1.86+v*5.2+.72*u*v-.29*sin(u*pi),.63+u*(3.53-2.09*v)]:
    [.18+.71*sin(u*pi)+d,1.92+v*4.65+.53*u-.24*sin(u*pi),.48-u*(4.98-4.45*v)];
  const rows=[0,.048,.11,.26,.41,.56,.71,.86,.94,1];
  for(let j=1;j<rows.length;j++)for(let i=0;i<10;i++){
   let a=i*.1,b=(i+1)*.1,c=rows[j-1],e=rows[j];
   let col=j===1||j===9?paint:j===2?gold:j%2?ivory:0xffeac3;
   g.quad(pt(a,c),pt(b,c),pt(b,e),pt(a,e),col);
   line(pt(a,c),pt(b,c),j===1?.037:.014,j===1?wood:0xca8640);
   if(j===9)line(pt(a,e),pt(b,e),.036,wood);
   if(!i||i===9)line(pt(i?1:0,c),pt(i?1:0,e),.027,paint)
  }
  for(let side of [-1,1]){
   const p=(a,r)=>pt(.48+r*.263*cos(a),.5+r*.138*sin(a),side*.036);
   for(let i=0;i<32;i++){
    let a=i*pi/16,b=a+pi/16;
    g.quad(p(a,1),p(b,1),p(b,.913),p(a,.913),paint);
    g.quad(p(a,.22),p(b,.22),p(b,i%4?.31:.83),p(a,i%4?.31:.83),gold)
   }
  }
 }
 sail(true);sail(false);
 for(let i=0;i<12;i++){
  const p=(j,h)=>[sin(j*.66)*.17,8.02+.115*sin(j*.46)-h*(1-j/12),.64+j*.19];
  g.quad(p(i,0),p(i,.49),p(i+1,.49),p(i+1,0),paint)
 }
 g.box(0,1.39,2.68,1.37,.93,1.56,wood);
 g.box(0,1.97,2.68,1.66,.21,1.83,paint);
 for(let s of [-1,1]){
  g.box(s*.71,1.46,2.67,.085,.46,1.31,0xffd175);
  for(let j=0;j<5;j++)g.box(s*.76,1.46,2.1+j*.284,.065,.57,.05,blue);
  lantern(g,s*.8,1.88,1.76,.132);
  // Cargo is local to the ship and covered by its world-space hull.
  cask(g,s*.48,.91,-1,.88,true)
 }
 crate(g,.13,.92,-2,.61,true);
 const m=g.mesh(scene,6);m.rotation.y=angle;m.scale.setScalar(size);m.position.set(x,0,z);
 for(let i=-4;i<=4;i++)solid.round('hull',x+i*size*sin(angle),z+i*size*cos(angle),-1,size*1.56,size*(1.18-i*i*.039));
 solid.box('sail',x,z,size*1.56,size*7,.45*size,4.4*size,angle)
}

function coasts(){
 cutter(-9.6,-18.4,1,-.17,0xc53636);
 cutter(8.6,-26,.64,.22,0x12797c);
 const g=new Geo(),tar=0x493644,oak=0x995037,red=0xd44836;
 for(let [x,z,w,d] of pierDecks){
  let n=Math.ceil(d/.31);
  for(let i=0;i<n;i++){
   let v=z-d/2+(i+.5)*d/n;
   g.box(x,.675,v,w+rand(-.02,.03),.17,d/n-.008,pick([0xbd7143,0xc07849,0xb46a42,0xab5934]));
   for(let s of [-1,1])g.box(x+s*(w*.5-.37),.764,v,.036,.009,.034,tar)
  }
  for(let s of [-1,1])g.box(x+s*(w*.5-.37),.45,z,.22,.29,d,tar)
 }
 for(let x of [11.55,14.46,18.4])for(let i=0;i<=4;i++){
  let z=-27.3+i*2.88;
  if(x>15)z=i===0?-21:i===1?-19:0;
  if(!z||x>14&&x<15&&i===3)continue;
  solid.round('bollard',x,z,-1,1.22,.16);
  g.lathe(x,-1,z,[[0,.14],[1.18,.15],[2.08,.128],[2.19,.16],[2.22,.14]],oak,10);
  for(let y of [.3,.95,1,1.05])g.ring(x,y,z,.146,.028,y<.5?tar:0xf5cc84,9,pi/2);
  if(i<2&&x<15){
   let prev;
   for(let j=0;j<=10;j++){
    let p=[x,1.02-.21*sin(pi*j/10),z+.288*j];
    if(j)g.rod(prev,p,.022,.022,0xe5c38b,5);
    prev=p
   }
  }
 }
 for(let [x,z] of [[12,-22.4],[12.68,-22.6],[14,-25.8],[14,-24.9],[14,-18.83]])cask(g,x,.76,z,.81);
 crate(g,12.36,.76,-23.3,.79);crate(g,12.55,1.55,-23.28,.42);
 const x=13,z=-17.49;
 let tier=(y,a,b,h,c,n=16)=>g.lathe(x,y,z,[[0,a],[h,b]],c,n);
 tier(.15,1.53,1.36,1,blue);
 for(let j=0;j<5;j++){
  tier(1.15+j*1.09,1.32-.105*j,1.215-.105*j,1.09,j%2?red:ivory);
  tier(1.15+j*1.09,1.34-.105*j,1.335-.105*j,.065,j%2?0x8b3335:brick)
 }
 for(let j=0;j<6;j++){
  let a=j*pi/3,y=2.84+j*.58;
  for(let r of [.195,.14]){
   let b=1.27-(y-2)*.093+(r<.15?.018:0);
   g.rod([x+b*sin(a),y,z+b*cos(a)],[x+(b+.09)*sin(a),y,z+(b+.09)*cos(a)],r,r,r>.15?gold:blue,10)
  }
 }
 g.box(x-1.25,1.69,z,.15,1.44,.85,tar);
 g.box(x-1.32,1.65,z,.1,1.38,.65,oak);
 g.ball(x-1.38,1.68,z+.23,.06,.06,.06,gold,6,4);
 tier(6.48,.87,1.32,.38,blue);tier(6.86,1.32,1.32,.11,gold);
 tier(6.97,.68,.68,.39,blue);tier(7.36,.63,.63,1.09,0xffe896,8);
 for(let j=0;j<16;j++){
  let a=j*tau/16;
  g.rod([x+1.19*sin(a),6.95,z+1.19*cos(a)],[x+1.19*sin(a),7.55,z+1.19*cos(a)],.031,.031,blue,5);
  if(!(j%2))g.rod([x+.64*sin(a),7.33,z+.64*cos(a)],[x+.64*sin(a),8.5,z+.64*cos(a)],.063,.058,blue,6)
 }
 for(let y of [7.16,7.55])g.ring(x,y,z,1.19,.035,y>7.2?gold:blue,16,pi/2);
 tier(8.45,.91,.91,.12,gold);tier(8.57,.92,.18,.84,red,8);
 tier(9.39,.22,.012,1.03,blue);g.ball(x,9.57,z,.14,.14,.14,gold,8,5);
 g.tri([x,10.4,z],[x,9.86,z],[x+.22,10.21,z+1.57],red);
 solid.round('beacon',x,z,.45,10.4,1.31);g.mesh(scene,6);
 // Low clusters of rushes and flowering lily pads along the waterline.
 let reeds=new Geo();
 for(let i=0;i<180;i++){
  let z=rand(-32,-8),s=i%2?1:-1,x=23;
  while(x>10&&ground(x*s,z)>.05)x-=.19;
  if(x<11||onPier(s*x,z))continue;
  x=s*(x-rand(0,1.3));
  if(i%5===1){rock(x,-.23,z,rand(.46,1.24));continue}
  if(i%3){
   for(let j=0;j<8;j++){
    let a=x+rand(-.46,.46),b=z+rand(-.42,.42),c=[a+rand(-.21,.21),rand(.19,.85),b+rand(-.21,.21)];
    reeds.tri([a-.066,-.08,b],[a+.06,-.08,b+.09],c,pick([0xd2da37,0x6caa4a,0xa8c636]),[.1,1,.12]);
    if(!j)reeds.rod(c,[c[0],c[1]+.19,c[2]],.027,.022,oak,5)
   }
  }else{
   reeds.ball(x,.02,z,.31,.042,.27,0x50ad62,8,3);
   for(let j=0;j<6;j++)reeds.ball(x+.062*sin(j),.097,z+.062*cos(j),.051,.069,.05,j%2?0xffadde:ivory,5,3)
  }
 }
 reeds.mesh(scene,1);
}

// The canopy follows a bowed ridge. Alternate canvas panels end in scallops.
function stall(x,z,angle,color,kind){
 const g=new Geo(),trim=0x633432;
 for(let s of [-1,1]){
  for(let h of [-1,1]){
   g.box(s*1.37,1.2,h*.62,.108,2.4,.12,trim);
   g.ball(s*1.37,2.38,h*.62,.094,.169,.094,gold,6,3);
   g.rod([s*1.37,1.73,h*.62],[s*.97,2.24,h*.62],.052,.052,wood,5)
  }
  g.rod([s*1.37,2.18,-.62],[s*1.37,2.18,.62],.09,.09,wood);
  g.box(0,2.19,s*.62,3.04,.11,.115,trim);
  lantern(g,s*1.32,1.95,.83,.153)
 }
 g.box(0,2.8,-.07,3.26,.09,.09,gold);
 for(let i=0;i<9;i++){
  const u=(i-4.5)*.35,c=i%2?ivory:color;
  for(let s of [-1,1]){
   let p=(a,b)=>[u+.35*a,2.85-.92*b+.24*b*b,-.07+b*s*1.04];
   for(let j=0;j<4;j++)g.quad(p(0,j/4),p(0,(j+1)/4),p(1,(j+1)/4),p(1,j/4),c,[0,.84,s*.54]);
   for(let j=0;j<6;j++){
    let v=t=>[u+.35*t,2.084-.116*sin(t*pi),-.07+s*1.04];
    g.quad(p(j/6,1),v(j/6),v((j+1)/6),p((j+1)/6,1),c,[0,0,s])
   }
  }
 }
 g.box(0,.38,.32,2.6,.76,.75,wood);
 for(let j=-6;j<=6;j++)g.box(.2*j,.38,.71,.189,.73,.044,j%2?0xa45131:0xbf663d);
 for(let y of [.09,.68,.79])g.box(0,y,.34,2.67,.08,.92,trim);
 for(let j=-1;j<=1;j++){
  let u=j*.828;
  g.box(u,.905,.34,.806,.15,.73,0xbb773e);
  g.box(u,.93,.715,.77,.042,.027,gold);
  for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
   let a=u+i*.233+rand(-.02,.02),b=.36+k*.209,r=rand(.103,.135);
   g.ball(a,1.037,b,r,r*1.02,r,j===-1?0xf3372a:j===1?0x95cd37:0xffa21a,7,4);
   g.tri([a-.023,1.14,b],[a+.041,1.136,b+.046],[a+.111,1.19,b-.023],0x408331,[0,1,0])
  }
 }
 for(let i=0;i<7;i++){
  let h=rand(.25,.64),u=(i-3)*.31;
  g.rod([u,2.17,-.64],[u,2.17-h,-.64],.008,.008,gold,4);
  g.ball(u,2.16-h,-.64,.086,.177,.074,i%2?0xe84632:0xc9aa5a,7,4)
 }
 const m=new T.LOD();
 m.addLevel(marketMesh(kind),0);
 m.addLevel(g.mesh(m,6),23,.1);
 m.rotation.y=angle;m.position.set(x,3.15,z);scene.add(m);
 solid.box('stall',x,z,3.06,4.47,2.92,1.53,angle);
 solid.box('canopy',x,z,5.18,6.39,3.44,2.21,angle);
 for(const s of [-1,1])solid.round('strut',x+s*1.32*cos(angle),z-s*1.32*sin(angle),3.15,5.68,.098)
}

function hall(g){
 const x=2.48,z=-54.75,navy=0x203565;
 g.box(x,8.29,z-1.16,7.76,10.42,2.3,wall);
 g.tri([x-3.88,13.48,z],[x+3.88,13.48,z],[x,16.95,z],brick);
 for(let y of [3.5,7.62,8.4,13.38]){
  g.box(x,y,z-.12,8.34,.31,.87,brick);
  g.box(x,y+.16,z,8.46,.088,.78,gold)
 }
 for(let side of [-1,1]){
  g.rod([x,17,z],[x+side*4.17,13.37,z],.29,.32,navy);
  g.rod([x,16.85,z+.19],[x+side*4.17,13.22,z+.19],.085,.085,gold);
  let a=x+side*.78;
  g.box(a,4.53,z,1.55,2.79,.27,wood);
  for(let j=-3;j<=3;j++)g.box(a+j*.211,4.54,z+.148,.19,2.74,.05,j%2?0x9e5632:0x8a412e);
  for(let y of [3.5,4.44,5.32,5.88])g.box(a,y,z+.206,1.54,.108,.065,navy);
  g.ring(x+side*.24,4.46,z+.26,.139,.032,gold,16);
  // Brass straps, enamel and a climbing rose on each side of the gate.
  for(let cy of [3.96,4.88]){
   let tip=(i,r)=>[a+.43*r*sin(pi*i/2),cy+.36*r*cos(pi*i/2),z+.192];
   for(let i=0;i<4;i++){
    g.rod(tip(i,1),tip(i+1,1),.017,.017,gold,5);
    g.tri([a,cy,z+.205],tip(i,.58),tip(i+1,.58),i%2?navy:blue)
   }
   g.ball(a,cy,z+.221,.094,.154,.055,gold,4,2);
   g.ball(a,cy,z+.26,.057,.106,.039,0x39bfbd,4,2)
  }
  for(let i=0;i<4;i++)for(let b of [-1,1])
   g.ball(a+b*.62,3.5+[0,.94,1.82,2.38][i],z+.245,.037,.037,.027,gold,6,3);
  let vine=i=>{
   let th=min(i,19)*pi/38;
   return [x+side*(1.64*sin(th)+.055*sin(2*i)),5.94+1.64*cos(th)-max(0,i-19)*.127,z+.39+.038*cos(i)]
  };
  for(let i=0;i<32;i++){
   let [u,v,d]=vine(i);
   g.rod([u,v,d],vine(i+1),.025,.024,0x35775c,5);
   for(let b of [-1,1]){
    let dx=.113*b*cos(i*.44),dy=.107*b*sin(i*.44);
    g.ball(u+dx,v+dy,d,.108,.083,.061,b<0?0x29805d:0x75ab45,5,3)
   }
   if(i%4===1||i===18){
    for(let k=0;k<5;k++){
     let th=k*tau/5+i;
     g.ball(u+.076*cos(th),v+.076*sin(th),d+.076,.071,.068,.05,i%3?0xf4677b:ivory,5,3)
    }
    g.ball(u,v,d+.116,.056,.056,.042,gold,6,3)
   }
  }
  for(let j of [2,3.42]){
   let u=x+side*j,h=j===2?5.04:10.36;
   solid.round("column",u,z+.19,3.08,3.08+h,.46);
   g.lathe(u,3.08,z+.19,[[0,.46],[.74,.46],[1,.324],[h-.61,.27],[h-.28,.4],[h,.4],[h,0]],ivory,8);
   for(let v of [.77,1.07,h-.55,h-.24])g.lathe(u,3.08+v,z+.19,[[0,.41],[.093,.41]],gold,8);
   if(j>3){
    g.lathe(u,13.44,z,[[0,.63],[.27,.65],[1.93,.08],[2.43,0]],navy,8);
    g.ball(u,15.22,z,.164,.192,.164,gold)
   }
  }
  lantern(g,x+side*2.72,5.33,z+.38,.304);
  g.box(x+side*2.72,6.73,z+.14,.76,1.28,.063,navy);
  g.ball(x+side*2.72,6.73,z+.19,.19,.43,.062,gold,4,2)
 }
 // Glazed fan above the doors and a second full rose above the gallery.
 for(let [h,r,n] of [[5.95,1.57,8],[10.93,2.18,16]]){
  let p=(j,t,d)=>[x+r*t*cos(j*pi/8),h+r*t*sin(j*pi/8),z+d];
  for(let j=0;j<n;j++){
   g.tri(p(0,0,.126),p(j,1,.126),p(j+1,1,.126),navy);
   for(let k of [-1,1]){
    let a=p(j+.5,.169,.145),b=p(j+.5+k*.39,.53,.145),c=p(j+.5,.96,.145);
    g.tri(a,b,c,k===1?0x4fd8ef:j%2?0x5265d4:0xe67587,[0,0,1]);
    g.rod(a,b,.021,.023,gold,4);g.rod(b,c,.023,.021,gold,4)
   }
   for(let [v,d,w,c] of [[1,.19,.088,gold],[1.084,.08,.128,brick]])g.rod(p(j,v,d),p(j+1,v,d),w,w,c,7)
  }
  g.ball(x,h,z+.218,r*.171,r*.171,.084,gold,10,4)
 }
 g.ring(x,5.95,z+.32,.332,.036,gold,32);
 g.ball(x,5.95,z+.318,.15,.219,.066,0x39bfbd,6,3);
 solid.box('door',x,z+.14,3.08,6.1,3.17,.28);
 solid.box('hall',x,z-1.16,3.08,16.95,7.76,2.3)
}

function fountain(g,x,z){
 const y=3.15;
 g.lathe(x,y,z,[[-.27,1.97],[.144,1.97],[.22,1.76],[.48,1.76],[.56,1.86],[.68,1.86],[.68,1.51],[.25,1.51]],wall,16);
 g.lathe(x,y,z,[[.47,1.796],[.53,1.812]],gold,16);
 foam.ball(x,y+.54,z,1.57,.034,1.57,0x57eaff,16,4);
 g.lathe(x,y,z,[[0,.53],[.78,.57],[.94,.28],[1.52,.18],[1.72,.88],[1.95,.98],[1.95,.79],[1.91,.36],[2.26,.16],[2.4,0]],ivory,12);
 for(let h of [.83,1.92])g.lathe(x,y+h,z,[[0,h/2+.045],[.052,h/2+.045]],gold,12);
 g.ball(x,y+2.69,z,.27,.59,.27,teal,6,2);
 for(let j=0;j<8;j++){
  let p=t=>[x+(.24+t*1.09)*sin(j*pi/4),y+2.19+.933*t-2.58*t*t,z+(.24+t*1.09)*cos(j*pi/4)];
  for(let k=0;k<9;k++)foam.rod(p(k/9),p((k+1)/9),.04,.049,0x9af9ff,5);
  foam.ball(...p(1),.158,.093,.152,0xcaffff,7,4)
 }
 solid.round('fountain',x,z,y-.27,y+.68,1.97);
 solid.round('basin',x,z,y+.25,y+2.4,.81)
}
function oldTown(){
 let g=new Geo();
 boutiques.forEach(({x,z,angle,cloth},i)=>stall(x,z,angle,cloth,i));
 crate(g,-5.57,3.15,-46.31,.74);crate(g,-5.61,3.89,-46.29,.49);
 cask(g,-2.66,3.15,-46.97,.81);cask(g,4.18,3.15,-47.12);
 hall(g);
 fountain(g,.34,-67.23);
 for(let [x,z,s] of [[-10.55,-57.9,.86],[10.1,-61.6,.78]]){
  let h=townHouse();
  h.position.set(x,3.04,z);h.rotation.y=x<0?pi/2:-pi/2;h.scale.setScalar(s);
  solid.box('house',x,z,2.26,3.04+8.34*s,4.88*s,4.36*s,h.rotation.y)
 }
 for(let [x,z,pink] of [[-5.42,-56,1],[-3.8,-63,0],[3.71,-66.73,1],[-11,-45.8,0],[10,-47,1]]){
  tree(x,z,.84,pink,0,1.78);
  g.lathe(x,3.1,z,[[-.32,1.36],[.38,1.36],[.43,1.45],[.52,1.45],[.52,0]],brick,12);
  for(let j=0;j<27;j++){
   let a=j*2.4,b=sqrt((j+1)/27),u=x+b*sin(a),v=z+b*cos(a);
   g.ball(u,3.68,v,.364,rand(.23,.47),.379,pick([0x57a844,0x419458,0xafd043]),6,4,.16);
   g.ball(u+.13,4.013,v,.116,.105,.116,pick([0xff628e,ivory,0xfeca42]),6,3)
  }
  solid.round('planter',x,z,2.78,3.62,1.45)
 }
 // Cut-stone wind rose and double borders leading to the bell.
 const up=[0,1,0];
 for(let i=0;i<24;i++){
  const point=(j,r)=>[r*sin(j*pi/12),3.172,-49+r*cos(j*pi/12)];
  for(let b of [-1,1])g.tri(point(i,2.8),point(i+b*.29,2.8),point(i,i%3?3:3.31),b>0?gold:0x258283,up)
 }
 for(let b of [-1,1]){
  for(let j=0;j<10;j++){
   let z=-45.78+j*.52;
   const tile=(x,d,h=0)=>[b*(1.25+x),3.171+h,z+d];
   for(let [w,r,c] of [[.19,.143,gold],[.139,-.139,blue],[-.143,-.19,gold]])
    g.quad(tile(w,-.252),tile(w,.252),tile(r,.252),tile(r,-.252),c,up);
   g.quad(tile(0,-.223,.005),tile(.118,0,.005),tile(0,.223,.005),tile(-.118,0,.005),j%2?ivory:0x4bd7c4,up)
  }
 }
 for(let r of [1.99,2.11,2.69,2.79])g.ring(0,3.177,-49,r,.057,r<2.5?blue:gold,48,pi/2);
 for(let i=0;i<24;i++){
  let p=(j,r)=>[r*sin(j*pi/12),3.18,-49+r*cos(j*pi/12)];
  g.quad(p(i,2.14),p(i+.37,2.39),p(i,2.64),p(i-.37,2.39),i%3?0xb47243:blue,[0,1,0])
 }
 g.mesh(scene,6)
}

function hillside(){
 const g=new Geo();
 for(const [side,start,count] of [[1,13,5],[-1,15.2,4],[-1,3,4],[1,6,3]]){
  let prev;
  for(let i=0;i<count;i++){
   const z=start+i*1.74,x=pathX(z)+side*2.38,y=ground(x,z);
   const post=h=>[x,y+h,z];
   solid.round('fencePost',x,z,y-.43,y+(i?1.12:1.65),.14);
   if(prev){
    const [u,h,v]=prev(0);
    solid.box('fence',(x+u)/2,(z+v)/2,min(h,y),max(h,y)+.83,.15,hypot(x-u,z-v),atan2(x-u,z-v))
   }
   g.rod(post(-.43),post(.94),.138,.112,wood,6);
   g.rod(post(.91),post(.968),.128,.123,gold,6);
   if(i===0){
    g.rod(post(.946),post(1.19),.114,.043,blue,6);
    lantern(g,x,y+1.4,z,.158);
   }else g.rod(post(.97),post(1.12),.126,0,blue,6);
   if(prev)for(let h of [.37,.76]){
    const u=prev(h),v=post(h);
    g.rod(u,v,.067,.073,0x9e5938,5);
    for(let k of [.07,.11,.89,.93]){
     const p=t=>v.map((n,j)=>mix(u[j],n,t));
     g.rod(p(k-.012),p(k+.012),.083,.083,0xf3c78a,6)
    }
   }
   prev=post
  }
 }
 g.mesh(scene,6)
}
