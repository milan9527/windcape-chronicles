()=>{
 stage=0;update(.025);
 const issues=[],check=(v,...msg)=>{if(!v)issues.push(msg)};
 const doors=boutiques.map(({name,x,z,angle})=>[name,x+2.25*sin(angle),z+2.25*cos(angle)]);
 const stops=waypoints.map(([name,x,z])=>[name,x,z]).concat(doors);
 const mainStops=stops.slice(0,3).concat(doors);
 for(const [name,x,z] of doors){
  P.copy(at(x,z));
  check(localOffer()==='进入 · '+name,name,'entry prompt')
 }
 P.copy(at(0,22));
 for(const [name,x,z] of stops){
  const o=solid.blocked(x,height(x,z),z);
  check(!o,name,'spawn',o?.tag)
 }
 for(const c of chests){
  c.taken=true;
  const o=solid.blocked(c.x,c.mesh.position.y,c.z,.61,.8);
  check(!o,'chest',c.x,c.z,o?.tag,o?.x,o?.z);c.taken=false
 }
 for(const f of foes){
  const {x,y,z}=f.p,o=solid.blocked(x,y,z,f.size*.55,f.size*1.91);
  check(!o,'foe',x,z,o?.tag)
 }
 // Reachability on a 25 cm grid. Exclude swimming from the main route.
 const w=377,h=481,n=w*h,index=(x,z)=>Math.round((z+76)*4)*w+Math.round((x+47)*4);
 const state=new Uint8Array(n),elev=new Float32Array(n),parent=new Int32Array(n).fill(-1);
 const atCell=i=>[i%w/4-47,Math.floor(i/w)/4-76];
 for(let i=0;i<n;i++){
  const [x,z]=atCell(i),y=elev[i]=height(x,z);
  state[i]=solid.blocked(x,y,z)?1:y<0?0:2
 }
 const start=index(0,22),q=[start];parent[start]=start;
 for(let j=0;j<q.length;j++){
  let i=q[j];state[i]=3;
  for(let k of [i-w,i+w,i+1,i-1]){
   if(state[k]!==2||parent[k]!==-1||abs(k%w-i%w)>1||abs(elev[i]-elev[k])>.34)continue;
   parent[k]=i;q.push(k)
  }
 }
 for(const o of solid.all)if(o.tag==='cask'||o.tag==='crate')
  check(abs(o.x)>2||o.z>0||o.z<-33,'cargo on bridge',o.x,o.z);
 const route=[];
 let last=index(0,-46);
 if(parent[last]!==-1)while(last!==start){route.push(atCell(last));last=parent[last]}
 for(const [name,x,z] of mainStops)check(state[index(x,z)]===3,name,'dry path');
 const targets=[keeper,chime,bell,...chests];
 const views=stops.slice();
 for(const [j,{x,z}] of targets.entries()){
  let near=Infinity,chosen;
  for(let a=-9;a<=9;a++)for(let b=-9;b<=9;b++){
   const i=index(x+a*.25,z+b*.25);
   if((j<3?state[i]===3:state[i]>=2)&&abs(height(x,z)-elev[i])<2&&hypot(a,b)<near){near=hypot(a,b);chosen=atCell(i)}
  }
  check(!!chosen,'interaction',j,x,z);
  if(chosen)views.push(['target'+j,...chosen])
 }
 views.push(['gate',0,-33],['arch',0,-36],['market',0,-45],['mill',-25,-9]);
 for(const [name,x,z] of mainStops.concat(views.slice(stops.length,stops.length+3))){
  const via=[];let i=index(x,z);if(parent[i]===-1)continue;
  while(i!==start){via.push(atCell(i));i=parent[i]}
  const p=at(0,22);
  for(const [u,v] of via.reverse()){
   p.y=solid.moveBody(p,u-p.x,v-p.z);
   if(hypot(u-p.x,v-p.z)>.08){issues.push(['walk',name,u,v,p.toArray()]);break}
  }
 }
 let sweeps=0;
 function orbit([name,x,z]){
  P.copy(at(x,z));solid.recover(P);
  for(const a of [-.32,.1,.7,1.09]){
   pitch=a;
   for(let step=0;step<72;step++){
    t+=.025;yaw=step*tau/72;positionCamera();sweeps++;
    const v=camera.position;
    const o=solid.blocked(v.x,v.y-.09,v.z,.09,.18);
    check(!o&&v.y>=height(v.x,v.z,v.y)+.085,name,'camera',a,step,o?.tag)
   }
  }
 }
 for(const v of views)orbit(v);
 const test=(name,x,z,dx,dz,ok)=>{
  const p=at(x,z);
  for(let i=0;i<36;i++)p.y=solid.moveBody(p,dx/36,dz/36);
  check(ok(p)&&!solid.blocked(p.x,p.y,p.z),name,p.toArray())
 };
 test('gate',0,-32,0,-10,p=>p.z<-41.9);
 test('rail',0,-17,6,-2,p=>p.x<2.13&&p.z<-18.9);
 test('mill',-25,-10,0,-10,p=>p.z>-11);
 test('shrine',0,-45,0,-9,p=>p.z>-48);
 const under=V(-4,-.52,-20);
 under.y=solid.moveBody(under,8,0);
 check(under.x>3.9&&under.y<0,'under bridge',under.toArray());
 const tunnel=at(0,-18);
 tunnel.y=solid.moveBody(tunnel,9,0);
 check(tunnel.x<2.12,'long step',tunnel.toArray());
 stage=3;
 test('boss',0,-39,0,-7,p=>p.z>-43);
 stage=0;
 enterShop(boutiques[0]);
 orbit(['room',149.4,1.1]);
 test('counter',150,1.1,0,-6,p=>p.z>=-1.02);
 leaveShop();
 return {issues,stops,route,targets:targets.map(({x,z})=>[x,z]),w,h,state:Array.from(state).join(''),
 summary:{solids:solid.all.length,dry:q.length,sweeps,issues:issues.length}}
}
