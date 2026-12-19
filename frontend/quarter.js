'use strict';
// An enclosed set beyond the coast. Only the doorstep belongs to the world map.
const boutiques=[
 {name:'星露药坊',host:'青芷',x:-4.17,z:-47.59,angle:.39,cloth:0x116375,trim:0x56eedf,
  lines:['星露只在黎明前凝成。趁它还没化，抿一小口吧。','带上这点薄荷，坐船时闻一闻就不会晕。']},
 {name:'蔷薇花舍',host:'梨安',x:4.29,z:-41.15,angle:-2.27,cloth:0xa32552,trim:0xff92ac,
  lines:['蓝蔷薇开了，风就要转向了。港口的人都靠它认季节。','这束粉色的留给守钟人。等她弟弟回来，正好开满一瓶。']},
 {name:'金穗面包',host:'柯麦',x:4.47,z:-49.37,angle:-.78,cloth:0x9e3e1f,trim:0xffb346,
  lines:['刚出炉的蜂蜜小圆面包，掰开时小心热气。','船员们都爱带盐焗麦饼。海风再潮，它也能脆上好几天。']}
];
const roomX=150, residents=[];
let inside=null,streetReturn=null,offer=null;
const roomPaint=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
 vertexShader:`
 attribute vec3 col;
 varying vec3 v,n,c;
 void main(){
  v=position;n=normal;c=col;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform sampler2D oakMap,linenMap,grain,actorMap;
 uniform float t,rich;
 uniform mat4 actorMatrix;
 varying vec3 v,n,c;
 void main(){
  vec3 N=normalize(n);
  vec3 eye=normalize(cameraPosition-v-vec3(150.,3.15,0.));
  if(dot(eye,N)<0.)N=-N;
  vec2 uv=abs(N.y)>.66?v.xz:(abs(N.x)>.68?v.zy:v.xy);
  float wood=texture2D(oakMap,uv*vec2(.38,.88)).b;
  float weave=texture2D(linenMap,uv*.93).b;
  bool timber=c.r>c.g*1.26&&c.b<c.g&&c.r<.74;
  vec3 base=c*(timber?.60+.78*wood:.87+.25*weave);
  vec3 a=vec3(abs(v.x)-2.62,v.y-2.53,v.z+1.85);
  vec3 b=vec3(abs(v.x)-3.73,v.y-2.6,v.z-2.15);
  float light=1.65/(1.+dot(a,a)*.85)+1.5/(1.+dot(b,b));
  vec3 sun=normalize(vec3(-.45,.79,-.65));
  float key=max(0.,dot(sun,N));
  float ao=smoothstep(-.5,.36,v.y)*smoothstep(-.35,.5,4.45-abs(v.x))*smoothstep(-.34,.5,4.55-abs(v.z));
  float shade=1.-.48*(1.-smoothstep(.0,.66,length(max(abs(v.xz-vec2(0.,-1.88))-vec2(2.54,.45),0.))))*(1.-smoothstep(.0,.58,v.y));
  vec3 bounce=vec3(.69,.59,.62)+.16*N.y+vec3(.19,.13,.09)*max(-N.y,0.);
  vec3 col=base*(bounce+key*vec3(.32,.385,.47)+vec3(1.,.64,.32)*light)*(.58+.42*ao)*shade;
  // The projection of the leaded window runs across the boards and counter.
  vec3 q=v+sun*(v.z+4.38)/.65;
  vec2 pane=q.xy-vec2(0.,2.94);
  float radius=length(pane);
  float beams=smoothstep(.013,.105,abs(sin(atan(pane.x,pane.y)*6.))*radius);
  float ray=(1.-smoothstep(1.15,1.55,radius))*(.46+.54*beams);
  col+=key*ray*(base+.14)*vec3(.86,.71,.50);
  col+=vec3(.14,.095,.05)*ray*(1.-smoothstep(-3.,1.,v.z));
  float gloss=pow(max(dot(N,normalize(sun+eye)),0.),26.);
  col+=vec3(.94,.76,.58)*gloss*(timber?.17:.34);
  if(v.y<.032)col+=vec3(.19,.16,.135)/(1.+.84*v.x*v.x);
  if(rich>.5&&v.y<1.2){
   vec3 p=(actorMatrix*vec4(v+vec3(150.,3.15,0.),1.)).xyz*.5+.5;
   if(max(abs(p.x-.5),abs(p.y-.5))<.49)col*=mix(.54,1.,step(p.z-.002,texture2D(actorMap,p.xy).r));
  }
  if(c.r>1.01||c.b>1.01)col=c*(.95+.09*sin(4.*t+v.y*3.));
  gl_FragColor=vec4(col,1.);
 }`});
const boxX=2.68,boxZ=1.53;
function musicBox(root,kind){
 const {trim,cloth}=boutiques[kind],g=new Geo(),gear=new Geo();
 const base=group(root,boxX,0,boxZ),wheel=group(base,0,1.27,0),wood=0x693027;
 g.lathe(0,0,0,[[0,.45],[.07,.46,.46,0,0,gold],[.1,.39],[.16,.31,.31,0,0,wood],
  [.3,.17],[.59,.15],[.67,.32,.32,0,0,gold],[.7,.36],[.75,.51,.51,0,0,wood],
  [.84,.51,.51,0,0,gold],[.854,.49,.49,0,0,cloth],[.86,0]],wood,24);
 for(let j=0;j<12;j++){
  const x=sin(j*pi/6),z=cos(j*pi/6);
  g.rod([x*.38,.12,z*.38],[x*.19,.62,z*.19],.021,.011,gold);
  gem(g,.505*x,.797,.505*z,.025,.042,j%2?gold:trim)
 }
 g.lathe(0,.86,0,[[0,.32],[.049,.34],[.064,.29,.29,0,0,cloth],[.14,.27,.27,0,0,gold],[.17,0]],gold,24);
 g.rod([0,1,0],[0,1.26,0],.025,.013,silk);
 gear.ring(0,0,0,.314,.012,silk,48,.42);
 gear.ring(0,0,0,.336,.01,gold,48,-.68);
 for(let i=0;i<8;i++){
  const a=i*pi/4,x=sin(a),z=cos(a);
  gear.rod([0,0,0],[x*.22,.037,z*.22],.017,.005,silk);
  gear.ball(x*.211,.04,z*.211,.034,.044,.034,trim,8,5);
  if(kind===1)gear.ball(x*.085,.087,z*.085,.064,.084,.064,i%2?trim:cloth,10,6);
  if(kind===2)for(let k=0;k<4;k++)gear.ball(x*(.07+.027*k),k*.056-.05,z*(.07+.027*k),.032,.042,.032,k%2?trim:silk)
 }
 gem(gear,0,.025,0,.12,.236,kind?gold:trim,.12);
 gem(gear,0,.346,0,.043,.081,trim,.043);
 g.mesh(base).material=roomPaint;gear.mesh(wheel).material=roomPaint;
 const halo=new Geo();
 for(let j=0;j<8;j++){
  const a=j*pi/4;
  gem(halo,.29*cos(a),.22+.09*sin(a*3),.29*sin(a),.031,.076,j%2?0xffed9b:0xe2fff9,.031)
 }
 wheel.stars=halo.mesh(wheel,2);wheel.stars.visible=false;
 return wheel
}
function roomFor(kind){
 const shop=boutiques[kind],{cloth,trim}=shop;
 const root=group(scene,roomX,3.15,0),g=new Geo(),oak=0x874731,edge=0x481e20,walnut=0x652d21,
 metal=0xe09a43,leaf=0x367566,light=[1.65,1.26,.67],plaster=0xffd49a;
 function bar(a,b,r,c=metal){g.rod(a,b,r,r,c,6)}
 function disk(x,y,z,r,color,n=48){
  for(let j=0;j<n;j++){
   let p=k=>[x+r*cos(k*tau/n),y+r*sin(k*tau/n),z];
   g.tri([x,y,z],p(j),p(j+1),color)
  }
 }
 function lamp(x,z,h){
  bar([x,5,z],[x,h+.32,z],.021,edge);
  g.lathe(x,h,z,[[-.49,0],[-.39,.09],[-.32,.068],[-.26,.19,.19,0,0,light],[.17,.225],[.2,.28,.28,0,0,edge],[.39,.06],[.47,0]],metal,8);
  for(let j=0;j<8;j++){
   let a=j*pi/4;
   bar([x+.19*cos(a),h-.26,z+.19*sin(a)],[x+.23*cos(a),h+.19,z+.23*sin(a)],.013)
  }
  glow(root,x,h,z,1.72,0xff9435,.68)
 }
 function vase(x,y,z,k,c){
  g.lathe(x,y,z,[[0,0],[0,.10],[.045,.107,.107,0,0,c],[.17,.157],[.238,.136],[.29,.067,.067,0,0,gold],[.318,.071,.071,0,0,c],[.367,.063],[.384,.085],[.406,0]].map(([h,r,,,b,col])=>[h*k,r*k,r*k,0,0,col]),metal,12)
 }
 function flowers(x,y,z,k){
  vase(x,y,z,k,ivory);
  for(let j=0;j<11;j++){
   let a=j*2.4,r=.095*sqrt(j)*k,X=x+cos(a)*r,Z=z+sin(a)*r,Y=y+(.91-.026*j+rand(-.08,.06))*k;
   g.rod([x,y+.36*k,z],[X,Y,Z],.046*k,.009*k,leaf,4);
   const petal=pick([trim,cream,0xf5566a,0xffb95b]);
   for(let l=0;l<5;l++)g.ball(X+.046*k*cos(l*1.257),Y+.039*k*sin(l*1.257),Z,.049*k,.049*k,.052*k,petal,5,3);
   g.ball(X,Y,Z+.054*k,.033*k,.033*k,.031*k,gold,6,3)
  }
 }
 function loaf(x,y,z,k){
  g.ball(x,y+.105*k,z,.214*k,.132*k,.143*k,pick([0xe48231,0xf89c3c,0xffbf61]),12,7);
  for(let i=-1;i<=1;i++)g.box(x+.086*i*k,y+(.234-.013*i*i)*k,z,.025*k,.013*k,.074*k,ivory,-.43)
 }
 function goods(x,y,z,k){
  if(kind===1)return flowers(x,y,z,k*.8);
  if(kind===2)return loaf(x,y,z,k);
  vase(x,y,z,k,pick([0x6d76dd,0x34ceb0,0x9e52a7,0x3790dc,0xb84a63]));
  g.box(x,y+.16*k,z+.151*k,.134*k,.11*k,.012*k,ivory);
  gem(g,x,y+.16*k,z+.159*k,.025*k,.04*k,metal,.008)
 }
 // Timber frame and panelled floor
 g.box(0,-.09,0,9.2,.15,9.3,edge);
 for(let i=-10;i<=10;i++)for(let j=-2;j<=2;j++)g.box(i*.438,-.05,j*2.55+(i%2)*1.19,.432,.10,2.54,tint(oak,rand(.87,1.19)));
 g.box(0,5.06,0,9.3,.2,9.3,walnut);
 for(let s of [-1,1]){
  for(let [y,h,c] of [[2.5,5,plaster],[.63,1.26,walnut],[1.29,.10,metal],[4.43,.28,oak],[.13,.24,edge]]){
   let d=c===plaster?.2:c===walnut?.25:.36;
   g.box(s*4.61,y,0,d,h,9.27,c);g.box(0,y,s*4.64,9.15,h,d,c)
  }
  for(let j=-2;j<=2;j++){
   let z=j*2.16;
   g.box(4.36*s,2.51,z,.29,5,.24,walnut);
   g.box(z,2.51,4.38*s,.26,5,.25,walnut);
   if(s>0)g.box(0,4.77,z,9.1,.35,.26,oak);
   bar([s*4.32,3.32,z],[s*2.95,4.78,z],.107,oak)
  }
  for(let z of [-1.85,2.15])lamp(s*(z<0?2.62:3.73),z,2.57);
  // Display cabinets and gilded drawer pulls
  let x=s*3.12;
  g.box(x,1.99,-4.11,2.13,3.96,.26,edge);
  for(let j of [-1,1])g.box(x+j*1.05,2,-3.84,.14,4,.64,oak);
  for(let j=0;j<=4;j++){
   let y=.87+j*.76;
   g.box(x,y,-3.77,2.36,.108,.78,oak);
   g.box(x,y+.014,-3.366,2.35,.022,.04,metal);
   if(j<4)for(let l=-2;l<=2;l++){
    let X=x+l*.39;
    if((j+l)%3===0){
     for(let b=0;b<3;b++)g.box(X+(b-1)*.086,y+.27,-3.67,.077,rand(.42,.56),.27,pick([blue,cloth,oak,leaf]))
    }else goods(X,y+.057,-3.66,.85)
   }
  }
  for(let j=0;j<5;j++){
   let z=.38+j*.57;
   g.box(4.09*s,.465,z,.8,.93,.564,oak);
   g.box(3.68*s,.51,z,.05,.62,.49,walnut);
   g.ball(3.61*s,.56,z,.077,.055,.055,metal);
   goods(3.99*s,.97,z,1.27)
  }
  g.box(4.06*s,.94,1.52,.97,.107,3.01,edge);
  flowers(3.71*s,.015,-2.18,1.89);
  for(let z of [-1.25,1.15,3.21]){
   g.box(s*4.467,2.92,z,.12,2.44,1.51,cloth);
   for(let a of [-1,1])g.box(s*4.38,2.92,z+a*.68,.089,2.44,.048,gold);
   for(let j=0;j<7;j++)g.ball(s*4.36,2.85+.37*cos(j*tau/7),z+.31*sin(j*tau/7),.05,.23,.14,trim)
  }
 }
 if(kind===2){
  // Sandstone arch, iron oven mouth and tiled hearth.
  const stone=[0xeaa874,0xffc990,0xd48852,0xf4b875],Y=2.29;
  g.box(0,2,-3.99,3.74,4,.3,walnut);
  for(let i=0;i<10;i++)for(let j=0;j<5;j++){
   const w=(i%2?3.76/5:3.76/4);
   if(!(i%2)&&j===4)continue;
   g.box(-1.88+w*(j+.5),.19+i*.387,-3.8,w-.022,.364,.15,pick(stone))
  }
  g.box(0,4.25,-3.96,2.38,1.13,.65,oak);
  for(let y of [1.49,3.92,4.07])g.box(0,y,-3.68,3.93,.15,.64,edge);
  g.box(0,1.64,-3.57,3.76,.17,.73,metal);
  disk(0,Y,-3.695,1.13,0x321421);
  g.box(0,2,-3.63,2.26,.62,.1,0x321421);
  for(let s of [-1,1])for(let k=0;k<2;k++)
   g.box(1.32*s,1.85+k*.31,-3.54,.4,.29,.43,stone[k+1]);
  for(let i=0;i<15;i++){
   const pt=(r,k,z)=>[r*cos(k*pi/15),Y+r*sin(k*pi/15),z];
   let a=i+.03,b=i+.97,r=i===7?1.61:1.52;
   for(let [lo,hi,z,c] of [[1.08,1.53,-3.49,edge],[1.11,r,-3.3,stone[i%4]],[1.05,1.1,-3.28,metal]])
    g.quad(pt(lo,a,z),pt(hi,a,z),pt(hi,b,z),pt(lo,b,z),c)
  }
  for(let j=0;j<18;j++){
   let x=rand(-.88,.88),y=rand(1.88,2.86)-x*x*.52;
   gem(g,x,y,-3.39,.02,.04,light)
  }
  for(let i=-4;i<=4;i++){
   let x=i*.21,h=rand(.53,1.23)-.48*x*x;
   for(let k=0;k<3;k++){
    let z=-3.55+i*.009+k*.045,w=.24-k*.052,H=h*(1-.27*k);
    g.quad([x-w,1.74,z],[x+w,1.74,z],[x+.14,1.74+H*.5,z],[x-.1,1.74+H,z],
     [[1.33,.18,.03],[1.57,.53,.06],light][k])
   }
   g.ball(x,1.78,-3.37,.15,.09,.13,i%2?edge:walnut,8,5)
  }
  glow(root,0,2.19,-3.22,3.2,0xff7616,.62);
 }else{
 // A stained glass rose with radial leadwork
 const Y=2.89,Z=-4.18;
 disk(0,Y,Z,1.66,edge,72);
 for(let j=0;j<24;j++){
  let a=j*tau/24,pt=(r,b,d=.03)=>[r*cos(b),Y+r*sin(b),Z+d];
  let glass=j%2?[.42,.99,1.31]:[.84,1.35,1.57];
  g.tri(pt(0,a),pt(1.49,a),pt(1.49,a+pi/12),glass);
  bar(pt(.25,a,.06),pt(1.52,a,.06),.021,metal);
  if(!(j%2)){
   let b=a+pi/12,d=pt(1.36,b,.082);
   g.quad(pt(.34,b,.085),pt(.96,a,.085),d,pt(.96,a+pi/6,.085),j%4?trim:light);
   for(let angle of [a,a+pi/6]){
    bar(pt(.34,b,.1),pt(.96,angle,.1),.023,edge);
    bar(pt(.96,angle,.1),d,.023,edge)
   }
   gem(g,1.532*cos(a),Y+1.532*sin(a),Z+.14,.046,.046,light)
  }
 }
 for(let r of [.37,.47,1.46,1.61])g.ring(0,Y,Z+.13,r,.044,gold,72);
 disk(0,Y,Z+.14,.34,light);
 glow(root,0,Y,Z+.2,4.7,0xfff0c2,.32);
 for(let s of [-1,1])for(let j=0;j<7;j++){
  let x=s*(1.53+j*.29),z=-3.17,y=3.8-.35*sin(pi*j/6);
  if(kind===1){
   let p=[x,4.52,z],count=[15,10,7,9,8,10,14][j];
   for(let k=0;k<count;k++){
    const q=[x+.087*sin(k+j),4.4-.145*k,z+.03*cos(k)];
    bar(p,q,.024,leaf);
    for(let d of [-1,1])g.ball(q[0]+d*.082,q[1],z,.135,.086,.096,
     pick([0x236f55,leaf,0x71b759,0xa6cd62]),7,4);
    if(k%3===1){
     let color=pick([0xff8997,0xffe6c6,0xffacb3,0xf45678]);
     for(let n=0;n<5;n++)g.ball(q[0]+.081*cos(n*tau/5),q[1]+.081*sin(n*tau/5),z+.104,.076,.081,.049,color,6,4);
     gem(g,q[0],q[1],z+.16,.058,.06,light)
    }
    p=q
   }
  }else if(j<4){
   y-=j%2?.15:.64;
   bar([x,4.48,z],[x,y+.19,z],.012);
   g.ring(x,y,z,.184,.018,metal,20);
   gem(g,x,y,z,.099,.238,[.22,1.2,1.45]);
   gem(g,x,y-.334,z,.04,.08,light);
   glow(root,x,y,z+.05,.84,0x72fff7,.34)
  }
 }
 }
 // Inlaid rug, brass medallion and tassels
 for(let [i,c] of [edge,gold,cloth,trim,cloth].entries())g.box(0,.004+i*.003,1.52,3.83-i*.111,.004,5.58-i*.105,c);
 for(let r of [.71,1.01,1.09])g.ring(0,.021,1.52,r,.023,metal,64,pi/2);
 for(let j=0;j<16;j++){
  let a=j*pi/8,p=(b,r)=>[r*cos(b),.024,1.52+r*sin(b)];
  g.quad(p(a,.12),p(a-.157,.48),p(a,j%2?.73:.98),p(a+.157,.48),j%2?trim:gold)
 }
 for(let i of [-1,1])for(let j=0;j<20;j++)g.box(i*1.58,.021,-.82+j*.244,.118,.005,.118,metal,pi/4);
 g.box(0,.49,-1.88,5.1,.98,.88,edge);
 for(let j=-2;j<=2;j++){
  let x=j*.98;
  g.box(x,.49,-1.423,.955,.78,.067,metal);
  g.box(x,.49,-1.38,.886,.71,.046,cloth);
  g.ring(x,.49,-1.35,.262,.018,gold);
  for(let i=0;i<8;i++){
   let a=i*pi/4;
   g.rod([x,.49,-1.33],[x+.238*cos(a),.49+.24*sin(a),-1.33],.053,.003,i%2?trim:ivory,5)
  }
 }
 for(let [y,c] of [[.085,oak],[.901,metal],[.98,oak]])g.box(0,y,-1.88,5.39,.117,1.079,c);
 for(let s of [-1,1]){
  flowers(s*2.21,1.04,-1.91,1.01);
  g.box(1.33*s,1.092,-1.73,1.16,.10,.56,walnut);
  for(let j=-1;j<=1;j++)goods(1.33*s+.378*j,1.14,-1.73,.78)
 }
 // Front entrance
 g.box(0,1.52,4.21,2.64,3.04,.24,edge);
 for(let i of [-1,1]){
  g.box(i*.581,1.47,4.061,1.126,2.94,.09,oak);
  g.box(i*.581,1.65,3.999,.84,2.21,.059,cloth);
  g.ball(i*.23,1.26,3.91,.088,.088,.088,gold)
 }
 const room=g.mesh(root);room.material=roomPaint;
 const host=townsperson(kind);
 root.add(host.root);host.root.position.set(.37,0,-2.66);host.root.rotation.y=pi;
 const box=musicBox(root,kind);root.visible=false;return {root,host,box}
}
function townsperson(kind,visitor=false){
 const m=actor(4+kind),{cloth,trim}=boutiques[kind],g=new Geo(),hat=new Geo();
 const cap=(rows)=>hat.lathe(0,.195,0,rows.map(([h,r,c])=>[h,r,r,0,0,c]),cloth,32);
 if(kind===2){
  cap([[0,.204,cream],[.09,.211,cream],[.21,.15,cream],[.245,0]]);
  for(let j=0;j<9;j++)hat.ball(.164*sin(j*tau/9),.357,.164*cos(j*tau/9),.113,.107,.113,cream)
 }else{
  cap([[0,.23,silk],[.012,kind?.39:.27,cloth],[.033,.225,silk],[.051,.222,cloth],[.135,.157,cloth],[.156,0]]);
  for(let i=0;i<6;i++)hat.ball(.14+.052*cos(i*pi/3),.265+.052*sin(i*pi/3),-.176,.038,.041,.025,trim);
  hat.ball(.14,.266,-.202,.032,.032,.021,gold);
 }
 hat.mesh(m.head,2);
 if(!visitor){
  for(let s of [-1,1])g.rod([s*.148,1.394,-.061],[s*.087,1.18,-.159],.024,.022,cream);
  g.box(0,1.079,-.147,.21,.272,.033,cream);
  g.box(0,.905,-.17,.339,.072,.047,cloth);
  g.quad([-.156,.904,-.175],[.156,.904,-.175],[.224,.59,-.266],[-.224,.59,-.266],cream);
  gem(g,0,1.123,-.171,.044,.06,trim);
 }else{
  g.lathe(0,.79,.21,[[0,.133],[.07,.187],[.37,.16],[.407,.118],[.43,0]],0x744129,12);
  for(let i of [0,.24,.34])g.lathe(0,.81+i,.21,[[0,.188],[.024,.188]],silk,12);
 }
 g.mesh(m.body,2);return m
}
// Keep the bind pose, palette, joint boundaries and vertex buffers shared.
// Only the triangle index changes when a visitor walks into the distance.
function residentDetail(source,cell){
 const geo=new T.BufferGeometry(),grid=new Map(),ids=[];
 for(const [name,a] of Object.entries(source.attributes))geo.setAttribute(name,a);
 const {position:p,skinIndex:j,surface:s}=source.attributes,remap=new Uint32Array(p.count);
 for(let i=0;i<p.count;i++){
  const x=Math.round(p.getX(i)/cell),y=Math.round(p.getY(i)/cell),z=Math.round(p.getZ(i)/cell);
  const key=x+512*(y+512*(z+512*(j.getX(i)+256*s.getX(i))));
  if(!grid.has(key))grid.set(key,i);
  remap[i]=grid.get(key)
 }
 const indices=source.index.array;
 for(let i=0;i<indices.length;i+=3){
  const a=remap[indices[i]],b=remap[indices[i+1]],c=remap[indices[i+2]];
  if(a!==b&&b!==c&&a!==c)ids.push(a,b,c)
 }
 geo.setIndex(ids);return geo
}
const outdoorActors=[];
function addOutdoorActor(model){
 const near=model.skin.geometry;
 outdoorActors.push({near,far:residentDetail(near,.018),model})
}
function updateResidentsDetail(camera){
 for(const {near,far,model} of outdoorActors){
  const d=camera.position.distanceToSquared(model.root.position);
  if(d>9*9)model.skin.geometry=far;
  else if(d<7.8*7.8)model.skin.geometry=near
 }
}
function initResidents(){
 solid.box('musicbox',roomX+boxX,boxZ,3,4.96,1.02,1.02);
 for(const s of [-1,1])solid.box('shelf',roomX+s*3.82,1,3,8,.66,6.6);
 solid.box('counter',roomX,-1.88,3,4.26,5.39,1.079);
 solid.box('entry',roomX,4.17,3,8,8,.38);
 solid.box('back',roomX,-3.95,3,8,8,.38);
 solid.box('ceiling',roomX,0,7.98,8.12,8,8);
 for(const [kind,x,z,len,name,line] of [[0,1.76,-44,3.1,'舟宁','药坊在街西，门口的蓝瓶子晚上还会发光。'],[1,-1.34,-42.2,3.2,'栀子','今天的花都送到东边的蔷薇花舍了。'],[2,2.12,-51.9,1.71,'阿栗','刚从面包铺出来，连帽子上都是蜂蜜香。']]){
  const model=townsperson(kind,true);
  model.root.scale.setScalar(.94+.027*kind);
  model.root.position.copy(at(x,z+len*sin(kind*1.9)));
  solid.follow('resident',model.root.position,.31,1.9);
  addOutdoorActor(model);
  residents.push({model,x,z,len,name,line,clock:kind*1.9,shadow:blob(1.3)})
 }
}
function updateQuarter(dt){
 if(inside){
  const m=inside.room.host;
  inside.room.box.stars.visible=!!inside.played;
  inside.room.box.rotation.y+=dt*(inside.played?1.8:.49);
  inside.room.box.position.y=1.27+.035*sin(t*2);
  pose(m,t,0,false,false,0,false);
  m.head.rotation.y+=clamp(atan2(P.x-roomX-.37,P.z+2.66),-.59,.59);
  return
 }
 for(let r of residents){
  const {model:m,x,z,len,shadow}=r,o=m.root;
  shadow.visible=o.visible=dist(r)<(highQuality?26:16);
  if(!o.visible)continue;
  const p=o.position,watching=dist(p)<1.65;
  const late=night.value>.55,evening=dusk.value>.55;
  // Stagger departures, pause at each end of the route and keep the central lane clear.
  if(!watching)r.clock+=dt*(late?.27:evening?.34:.4);
  const phase=clamp(sin(r.clock)*1.24,-1,1);
  const tx=x+Math.sign(x)*(.32*phase+(late?.35:0));
  const tz=z+len*(late?.38*phase-.44:evening?.67*phase+.23:phase);
  const dx=tx-p.x,dz=tz-p.z,d=hypot(dx,dz);
  const speed=late?.76:1.32,step=watching||d<.018?0:min(1,dt*speed/d);
  const oldX=p.x,oldZ=p.z;
  if(step)p.y=solid.moveBody(p,dx*step,dz*step,.31,1.9);
  const walk=clamp(hypot(p.x-oldX,p.z-oldZ)/max(.0001,dt*1.45));
  shadow.position.copy(p);shadow.position.y+=.064;
  const dir=watching?atan2(p.x-P.x,p.z-P.z):walk>.04?atan2(-dx,-dz):Math.sign(x)*(late?-1:1)*1.36;
  o.rotation.y+=atan2(sin(dir-o.rotation.y),cos(dir-o.rotation.y))*min(1,dt*6);
  pose(m,t+r.x,walk,false,false,0,false);
  if(watching&&!r.watching)r.greet=t;
  r.watching=watching;
  const wave=watching?sin(pi*clamp((t-r.greet)/1.64)):0;
  const {arm,elbow}=m.arms[1];
  arm.rotation.z+=wave*(1.32+.23*sin(t*13));
  elbow.rotation.x+=wave*1.47;
  m.head.rotation.x+=wave*.16

 }
}
let streetCamera;
function enterShop(shop){
 if(storedCamera)portrait();
 shop.room??=decorate(()=>roomFor(boutiques.indexOf(shop)));
 streetReturn=P.clone();streetCamera=[yaw,pitch,zoom,face];
 inside=shop;shop.room.root.visible=true;
 for(let obj of [shop.room.root,shadow,...models.map(m=>m.root)])obj.traverse(o=>o.layers.enable(3));
 camera.layers.set(3);$('actions').hidden=true;for(let f of foes)f.bar.hidden=true;
 P.set(roomX-.6,3.15,1.1);zoom=2.65;pitch=.075;face=yaw=hit=dash=vy=0;
 clearCombo();music(5,9,12);notify(shop.name+'　·　右手边有八音盒')
}
function leaveShop(){
 if(storedCamera)portrait();
 inside.room.root.visible=false;camera.layers.set(0);$('actions').hidden=false;
 P.copy(streetReturn);[yaw,pitch,zoom,face]=streetCamera;
 inside=streetReturn=streetCamera=action=offer=null;
 music(9,5)
}
function localOffer(){
 offer=null;
 if(inside){
  const shop=inside;
  if(P.z>.58&&hypot(P.x-roomX-boxX,P.z-boxZ)<1.55)
   offer={label:'演奏 · '+currentSong().name,run:()=>{menu('melody');listen()}};
  if(P.z<=.58&&abs(P.x-roomX)<2.48)offer={label:'与'+shop.host+'交谈',run(){
   notify(shop.host+'　·　'+shop.lines[shop.speech||0]);shop.speech=shop.speech?0:1;music(5,12)
  }};
  if(P.z>2.25&&abs(P.x-roomX)<1.7)offer={label:'返回商业街',run:leaveShop}
 }else if(!air&&!climb&&!swim){
  for(let shop of boutiques){
   let dx=P.x-shop.x,dz=P.z-shop.z;
   if(dist(shop)<3.05&&dx*sin(shop.angle)+dz*cos(shop.angle)>.36){
    offer={label:'进入 · '+shop.name,run:()=>enterShop(shop)};break
   }
  }
  if(!offer)for(let r of residents)if(r.model.root.visible&&dist(r.model.root.position)<1.65){
   offer={label:'与'+r.name+'交谈',run:()=>notify(r.name+'　·　'+(night.value>.55?['这会儿星露快凝成了，去药坊听一曲吧。','蓝蔷薇收起了花瓣，明早我再去花舍。','明早的第一炉面包，要赶在渔船出港前送到。'][residents.indexOf(r)]:r.line))};break
  }
 }
 return offer?.label
}
