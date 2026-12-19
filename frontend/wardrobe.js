'use strict';
// Build once per costume. The binder consumes these pieces along with the
// exported meshes, so individual ornaments don't cost extra draw calls.
function wardrobe(id,head,spine,body,arms,legs,tails,tail){
 const sea=0x0b606e,mint=0x72ffe2,foam=0xcaffed,red=0xb71f32,ember=0xff6633,
       wine=0x601933,night=0x20194e,iris=0x6346ac,moon=0xe1bdff;
 function sew(g,bone,name='Trim'){
  const geo=g.geometry(),n=geo.attributes.position.count;
  geo.setIndex(Array.from({length:n},(_,i)=>i));
  const colors=Uint8Array.from(geo.attributes.col.array,x=>Math.round(255*x));
  geo.setAttribute('col',new T.BufferAttribute(colors,3,true));
  geo.setAttribute('dye',new T.BufferAttribute(new Uint8Array(n).fill(name==='Pony'?4:0),1));
  geo.setAttribute('surface',new T.BufferAttribute(Uint8Array.from({length:n},(_,i)=>
   colors[3*i]===255&&colors[3*i+1]===199?207:32),1));
  const m=new T.Mesh(geo,costume);
  m.name=name;bone.add(m)
 }
 function feather(g,x,y,z,dx,dy,w,col,tip){
  const l=hypot(dx,dy),a=[x,y,z],b=[x+dx,y+dy,z],p=[x+dx*.39,y+dy*.39,z];
  const ridge=[p[0],p[1],z+Math.sign(z)*w*.45];
  for(const i of [-1,1]){
   const q=[p[0]-dy/l*i*w,p[1]+dx/l*i*w,z];
   g.tri(a,q,ridge,[rgb(col),rgb(tip),rgb(col)]);
   g.tri(q,b,ridge,[rgb(tip),rgb(tip),rgb(col)]);
   g.rod(q,b,.003,.001,gold,5)
  }
  g.rod(a,ridge,.004,.002,silk,5)
 }
 function star(g,x,y,z,r){
  for(let j=0;j<4;j++){
   const a=j*pi/2;
   g.rod([x,y,z],[x+r*cos(a),y+1.35*r*sin(a),z],r*.29,.0005,silk,5)
  }
  gem(g,x,y,z,.25*r,.34*r,cream,r*.32)
 }
 if(id===0){
  // A fan of sea-glass feathers surrounding a lyre on the back.
  const g=new Geo();
  for(const i of [-1,1]){
   for(let j=0;j<4;j++)feather(g,i*.073,.255-j*.027,.206,i*(.219-.014*j),.142-j*.086,.043,sea,j%2?mint:foam);
   let p=[0,-.089,.268];
   for(let j=1;j<=14;j++){
    const t=j/14,q=[i*(.094*sin(t*2.15)+.023*sin(t*5)),-.089+.233*t,.268];
    g.rod(p,q,.012,.009,gold);p=q
   }
   g.ball(...p,.018,.018,.018,cream)
  }
  for(let j=-2;j<=2;j++)g.rod([.027*j,-.08+.012*abs(j),.269],[.027*j,.115,.269],.002,.002,cream,5);
  g.rod([-.083,.115,.27],[.083,.115,.27],.008,.008,silk);
  gem(g,0,-.075,.28,.032,.055,gold);gem(g,0,-.075,.294,.022,.04,mint);
  sew(g,spine);
  for(const {i,elbow} of arms){
   const sleeve=new Geo();
   sleeve.lathe(0,0,0,[[-.23,.116,.115,.028*i,0,gold],[-.216,.115,.114,.028*i,0,sea],
    [-.197,.11,.108,.026*i,0,foam],[-.113,.083,.084,.012*i,0,cream],[-.037,.066],[-.026,.066]],gold,16);
   for(let j=-1;j<=1;j++)feather(sleeve,i*.046,-.058,j*.067+.002,i*(j?.085:.14),j?-.165:-.199,.03,sea,mint);
   gem(sleeve,.026*i,-.183,-.112,.019,.04,gold);
   sew(sleeve,elbow,'Glove')
  }
 }else if(id===1){
  // High ponytail with separate flame-shaped locks and a braided tie.
  const hair=new Geo(),tie=new Geo();
  for(let j=-5;j<=5;j++){
   const f=j/5,x=f*.11,z=.138-.068*f*f;
   const curve=new T.CatmullRomCurve3([
    V(x*.22,.127,-.045),V(x*.55,.22,.028),V(x*.86,.24,z*.78),V(x,.142,z+.05),
    V(x*1.14-.015,-.113,z+.059),V(x*1.27+.01,-.285+.113*f*f,z+.044),
    V(x*1.46+.09,-.546+.192*f*f+.068*sin(7*j),z+.104)]);
   let prev;
   for(let k=0;k<=20;k++){
    const t=k/20,p=curve.getPoint(t),d=curve.getTangent(t),r=.001+.043*(1-t**4);
    const ring=Array.from({length:9},(_,i)=>{
     const a=i*tau/9;
     return [p.x+r*cos(a),p.y+r*1.32*d.z*sin(a),p.z-r*1.32*d.y*sin(a)]
    });
    if(prev)for(let i=0;i<9;i++){
     const l=(i+1)%9;
     hair.quad(prev[i],ring[i],ring[l],prev[l],j%2?0xdf3025:0xfc5129)
    }
    prev=ring
   }
  }
  sew(hair,tail,'Pony');
  tie.lathe(0,.16,.181,[[-.043,.079,.072,0,0,wine],[-.01,.087,.075,0,0,gold],[.004,.089,.077],
   [.044,.081,.078,0,0,gold],[.054,.081,.076]],red,18);
  for(const i of [-1,1]){
   feather(tie,0,.177,.191,.151*i,.159,.037,red,silk);
   feather(tie,0,.176,.198,.17*i,.079,.031,wine,ember)
  }
  sew(tie,head);
  const scarf=new Geo();
  scarf.lathe(0,0,0,[[.256,.16,.166,0,0,wine],[.29,.182,.19,0,0,red],[.345,.187,.183,0,0,ember],
   [.358,.182,.182],[.409,.151,.149],[.421,.091,.094]],red,20);
  feather(scarf,0,.324,-.189,.095,-.187,.068,red,ember);
  gem(scarf,-.044,.321,-.191,.034,.04,gold);
  for(let j=0;j<3;j++)feather(scarf,.127,-.024,-.154,.177-j*.036,-.173-j*.059,.046,wine,j===1?ember:red);
  sew(scarf,spine);
  for(const {i,flap} of tails){
   const g=new Geo(),len=i>0?.59:.43;
   function pt(t,k){return [i*(.173*sin(t*1.8)+k*.071+.05*t*t),-len*t+abs(k)*t*.09,.072+.13*t+.028*sin(t*7+k)]}
   for(let j=0;j<13;j++){
    const a=j/13,b=(j+1)/13;
    for(const [l,h,c] of [[-1,-.9,gold],[-.9,0,wine],[0,.9,red],[.9,1,silk]])
     g.quad(pt(a,l),pt(a,h),pt(b,h),pt(b,l),j===12?ember:c)
   }
   sew(g,flap,'Mantle')
  }
  for(const {i,arm} of arms){
   const pauldron=new Geo();
   pauldron.lathe(0,0,0,[[-.183,.081,.084,0,0,gold],[-.166,.093,.094,0,0,wine],[-.098,.116,.117,0,0,red],
    [-.038,.12,.114,0,0,gold],[.016,.115,.106],[.067,0]],wine,16);
   if(i>0)for(let j=0;j<3;j++)feather(pauldron,.043,-.018-j*.028,-.072,.113+j*.016,.172-j*.073,.032,red,j===1?ember:silk);
   gem(pauldron,i*.048,-.07,-.112,.023,.051,gold);
   sew(pauldron,arm,'Sleeve')
  }
  for(const {i,shin} of legs){
   const g=new Geo();
   g.lathe(0,0,0,[[-.121,.085,.09,0,0,wine],[-.07,.089,.092,0,0,red],[.017,.078,.082,0,0,gold],[.034,.079,.08]],wine,14);
   feather(g,0,-.152,-.09,i*.025,.216,.044,wine,ember);
   sew(g,shin,'Boot')
  }
 }else if(id===2){
  const hat=new Geo();
  // Curved brim, folded velvet crown and a suspended constellation.
  hat.lathe(0,0,0,[[.127,.212,.221,0,0,night],[.139,.368,.349,0,0,iris],[.153,.45,.409,0,0,gold],
   [.164,.472,.426,0,0,silk],[.18,.47,.424,0,0,night],[.188,.442,.398,0,0,iris],
   [.18,.391,.363],[.177,.265,.256,0,0,gold],[.193,.259,.251,0,0,iris],[.254,.225,.219,0,0,gold],
   [.263,.222,.215],[.305,.179,.178,-.016],[.316,.184,.178,-.023,0,iris],[.333,.174,.157,-.034],
   [.418,.126,.118,-.062],[.506,.082,.08,-.124],[.551,.047,.05,-.222],[.486,0,0,-.303]],night,36);
  for(let j=0;j<16;j++){
   const a=tau*j/16,x=.458*sin(a),z=.413*cos(a);
   star(hat,x,.162,z,j%2?.017:.027);
   if(abs(x)>.4&&j%2===0){
    hat.rod([x,.15,z],[x,.012,z],.002,.002,silk,5);
    gem(hat,x,-.009,z,.014,.034,moon)
   }
  }
  for(const i of [-1,1]){
   for(let j=-3;j<=3;j++)star(hat,.078*j,.219,.244*i*cos(j*.32),.017);
   gem(hat,0,.231,.251*i,.055,.075,gold);
   gem(hat,0,.231,.27*i,.039,.055,iris);
   star(hat,0,.231,.296*i,.032)
  }
  star(hat,-.304,.45,0,.04);
  for(let j=0;j<hat.p.length;j+=3)hat.p[j+1]+=.123*hat.p[j]+.076*hat.p[j+2];
  sew(hat,head);
  for(const {i,arm} of arms){
   const cape=new Geo();
   cape.lathe(0,0,0,[[-.243,.124,.108,.027*i,0,gold],[-.229,.124,.108,.027*i,0,iris],
    [-.201,.121,.109,.025*i],[-.094,.12,.118,.008*i],[.022,.11,.11],[.069,0]],night,16);
   for(const k of [-1,1])star(cape,.033*i,-.12,k*.116,.049);
   sew(cape,arm,'Sleeve')
  }

  const skirt=new Geo();
  for(const i of [-1,1]){
   function panel(t,j){
    const a=2.29*j/18,flare=1-(1-t)**2;
    return [i*(.16+.216*flare)*sin(a),.966-t*(.51-.169*j/18-.044*(j%3===0)),(.123+.162*flare)*cos(a)]
   }
   for(let j=0;j<18;j++){
    let t=0;
    for(const u of [.24,.5,.79,.83,.956,1]){
     skirt.quad(panel(t,j),panel(t,j+1),panel(u,j+1),panel(u,j),u===1||u===.83?gold:j%3===1?iris:night);
     t=u
    }
    if(j%3===2)star(skirt,...panel(.682,j),.026);
    if(j===17)skirt.rod(panel(.5,18),panel(1,18),.006,.008,silk)
   }
  }
  sew(skirt,body,'Tunic')
 }else{
  const g=new Geo(),x=.153,z=-.228;
  g.rod([.113,.978,-.126],[x,.876,z],.014,.012,silk);
  if(id===3){
   g.lathe(x,.794,z,[[0,.081],[.016,.085,0,0,0,navy],[.024,.078],[.048,.061],[.105,.05],[.125,0]],gold,16);
   g.ball(x,.786,z,.024,.027,.024,navy);
   star(g,x,.854,z-.059,.024)
  }else if(id===4){
   g.lathe(x,.753,z,[[0,.041],[.038,.073],[.095,.061],[.112,.03, .03,0,0,silk],[.128,.034],[.143,.03]],sea,16);
   g.ball(x,.884,z,.022,.026,.022,0x923d27);
   gem(g,x,.81,z-.069,.025,.032,mint)
  }else if(id===5){
   for(let k=-1;k<=1;k++){
    const a=x+.052*k,b=.828+.035*k;
    feather(g,x,.773,z,k*.119,.114,.036,sea,mint);
    for(let j=0;j<6;j++)g.ball(a+.025*cos(j*pi/3),b+.025*sin(j*pi/3),z-.044,.023,.023,.012,k?0xff89a2:cream,7,5);
    g.ball(a,b,z-.056,.017,.017,.012,gold,8,5)
   }
  }else{
   for(let i=-1;i<=1;i++){
    g.rod([x,.741,z],[x+i*.063,.921,z],.006,.003,gold);
    for(let j=0;j<6;j++)g.ball(x+.01*i*(j+2)+(j%2?.009:-.009),.839+.016*j,z,.014,.023,.014,j%2?silk:gold,7,5)
   }
   for(const i of [-1,1])feather(g,x,.817,z-.024,.063*i,-.065,.025,red,ember)
  }
  sew(g,body)
 }
}
