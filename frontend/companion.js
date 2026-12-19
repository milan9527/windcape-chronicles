'use strict';

// The beak points along local +Z. Only the halo light uses a sprite.
function createCompanion(){
 const g=new Geo(),r=group(),wings=[],eyes=new Geo(),lids=group(r);
 r.name='铃羽';
 r.scale.setScalar(1.46);
 // Nest the enamel mask into a porcelain shell. Eyes follow the curvature of the mask.
 g.ball(0,0,0,.109,.122,.101,ivory,20,14);
 g.ball(0,-.005,.039,.099,.092,.076,gold,20,12);
 g.ball(0,-.006,.046,.094,.086,.075,0x122444,20,12);
 for(const i of [-1,1]){
  const x=.033*i;
  eyes.ball(x,-.003,.114,.013,.026,.008,0x139999,12,8);
  eyes.ball(x,.001,.118,.010,.021,.005,teal,12,8);
  eyes.ball(x-.003,.012,.123,.005,.007,.003,cream,8,5);
  for(let j=0;j<2;j++)gem(g,i*(.047+j*.01),-.029+j*.004,.107-j*.006,.003,.006,silk,.003);
  g.lathe(0,0,0,[[.036,.012,.016,i*.058,.045],[.084,.032,.027,i*.083,.018,ivory],
   [.103,.023,.021,i*.097,.011,silk],[.136,0,0,i*.13,-.019]],gold,10);
  const wing=group(r,i*.083,.002,-.014),plumes=new Geo();
  wings.push({wing,i});
  for(let j=0;j<5;j++){
   // Offset each vane along its own arc, with a gilt rim and turquoise tips.
   const a=.72-j*.34,l=.177-j*.015,h=.01-j*.009;
   const section=(f,w)=>Array.from({length:8},(_,k)=>{
    const angle=k*tau/8,u=w*cos(angle);
    return [i*(l*f*cos(a)-u*sin(a)),h+l*(f*sin(a)+.21*f*f)+u*cos(a),.008*j-.04*f*f+w*.55*sin(angle)]
   });
   let last=section(0,.007);
   for(const [f,w,col] of [[.27,.025,gold],[.66,.022,j%2?silk:ivory],[.87,.011,j%2?ivory:0x69e8dc],[1,0,silk]]){
    const next=section(f,w);
    for(let k=0;k<8;k++){
     const m=(k+i+8)%8;
     plumes.tri(last[k],next[k],last[m],col);
     if(w)plumes.tri(last[m],next[k],next[m],col)
    }
    last=next
   }
  }
  plumes.mesh(wing,2)
 }
 gem(g,0,-.029,.12,.009,.011,gold,.009);
 gem(g,0,.076,.093,.026,.037,gold,.015);
 gem(g,0,.076,.104,.017,.026,teal,.011);
 g.ring(0,.157,0,.106,.009,gold,48,1.28);
 g.ring(0,.157,0,.087,.003,teal,48,1.28);
 gem(g,0,.134,.098,.012,.021,cream,.009);
 g.lathe(0,0,0,[[-.137,.026],[-.116,.067,.061,0,0,navy],[-.09,.084]],gold,16);
 gem(g,0,-.164,0,.023,.04,gold,.019);
 gem(g,0,-.164,.012,.014,.029,teal,.016);
 // A second enamel inset wraps the back. Raised compass points catch side light.
 g.ball(0,.002,-.065,.091,.094,.052,gold,24,16);
 g.ball(0,.002,-.073,.084,.087,.049,navy,24,16);
 g.ring(0,.002,-.122,.055,.004,gold,32);
 for(let i=0;i<8;i++){
  const a=tau*i/8;
  gem(g,.064*sin(a),.002+.064*cos(a),-.109,.007,.009,i%2?silk:gold,.008)
 }
 gem(g,0,.002,-.123,.067,.021,gold,.009);
 gem(g,0,.002,-.125,.027,.079,gold,.011);
 gem(g,0,.002,-.135,.019,.043,teal,.013);
 gem(g,-.003,.011,-.147,.006,.013,cream,.004);
 // A pair of tapering streamers trail the wing beats on a separate pivot.
 const tail=group(r,0,-.083,-.05),silks=new Geo();
 for(const i of [-1,1]){
  silks.lathe(0,0,0,[[-.16,0,0,.096*i,-.096],[-.125,.023,.009,.09*i,-.082,gold],
   [-.115,.026,.01,.085*i,-.078,teal],[-.078,.023,.012,.06*i,-.06,0x168395],
   [-.04,.024,.012,.042*i,-.031,gold],[0,.018,.012,.035*i,0]],silk,10);
  gem(silks,.082*i,-.114,-.089,.008,.016,cream,.005);
  gem(g,.106*i,0,0,.02,.027,gold,.021);
 }
 g.mesh(r,2);eyes.mesh(lids,2);silks.mesh(tail,2);
 glow(r,0,0,0,.54,0xffbc54,.19);
 let bearing,heading,pace=0;
 function steer(from,to,k){
  if(from===undefined)return to;
  return from+atan2(sin(to-from),cos(to-from))*k
 }
 r.follow=(p,face,t,dt,walk,portrait)=>{
  // Orbit the traveller in world space, never the camera. Smooth angular changes
  // instead of interpolating a chord through the body on a U-turn.
  const reset=r.position.distanceToSquared(p)>16;
  const k=reset?1:1-Math.exp(-7*dt);
  pace=mix(pace,walk,k);
  bearing=steer(bearing,face,k);
  heading=steer(heading,bearing+(portrait?(r.turned?0:pi)+.54:-.64-2.24*pace)+.21*sin(t*1.7),k);
  const side=portrait?.68:1.02,trail=portrait?.08:.17+.37*pace;
  const x=side*cos(bearing)+trail*sin(bearing),z=-side*sin(bearing)+trail*cos(bearing);
  const eye=p.y+1.5,dy=portrait?.12+.044*sin(t*3):.56+.085*sin(t*3);
  // Pull in beside walls and rise above the shoulder if space is tight.
  let reach=solid.sweep(p.x,eye,p.z,x,dy,z,.25),rise=dy;
  if(reach<1){
   rise+=.58*(1-reach);
   reach=solid.sweep(p.x,eye,p.z,x,rise,z,.25)
  }
  r.position.set(p.x+x*reach,eye+rise,p.z+z*reach);
  r.rotation.set(.1+.06*sin(t*3)+.31*pace,heading,.08*sin(t*2.1),'YXZ');
  lids.scale.y=1-.93*clamp(1-abs((t%4.3)-3.7)*11);
  tail.rotation.set(.65*pace+.17*sin(t*4),.19*sin(t*2),.15*sin(t*3));
  for(const {wing,i} of wings)wing.rotation.z=i*(.12+(.2+.22*pace)*sin(t*7))
 };
 return r
}
