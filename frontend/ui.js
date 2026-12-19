'use strict';
const art={
wind:'M4 26Q12 30 21 25Q28 22 24 17Q20 14 17 19Q17 11 24 12C36 15 28 35 4 26M0 21Q12 22 13 15C14 7 4 8 7 15C-1 10 9 2 15 8C22 16 12 25 0 21M18 7Q22 2 29 5Q24 6 23 10Z',
fire:'M14 31C1 30 1 16 9 11Q8 17 12 17Q9 10 17 1C16 10 26 12 22 20Q26 19 26 14Q34 26 19 31Q24 25 16 18Q17 21 13 24Q10 27 14 31',
bolt:'M19 1L6 18L14 17L10 31L27 11L18 12ZM4 19Q3 11 12 6Q2 7 4 19M26 16Q28 22 18 27Q29 26 26 16',
quest:'M16 0L30 16L16 32L2 16ZM16 5L7 16L16 27L25 16ZM16 8L18 14L23 16L18 18L16 24L14 18L9 16L14 14Z',
bag:'M11 7Q11 0 16 1Q21 1 21 7L25 8L27 16L30 18V25L26 27L23 29H9L6 27L2 25V18L5 16L7 8ZM14 6H18Q18 2 16 3Q14 3 14 6M7 12L7 15L13 18L16 22L19 18L25 15V12L19 15L16 12L13 15ZM9 24V26H23V24Z',
book:'M4 6L23 2L28 5V27L9 31L4 27ZM7 7L10 9L24 6L22 5ZM7 10V25L9 27V12ZM19 9Q18 16 12 18Q18 19 19 25Q20 18 26 16Q20 16 19 9',
compass:'M16 0L19 5A12 12 0 0 1 27 13L32 16L27 19A12 12 0 0 1 19 27L16 32L13 27A12 12 0 0 1 5 19L0 16L5 13A12 12 0 0 1 13 5ZM16 6A10 10 0 1 0 16.01 6ZM23 8L19 19L8 24L13 13ZM16 14A2 2 0 1 0 16.01 14Z',
gear:'M13 2H19L20 6L23 7L27 6L30 11L27 14V18L30 21L27 26L23 25L20 26L19 30H13L12 26L9 25L5 26L2 21L5 18V14L2 11L5 6L9 7L12 6ZM16 9A7 7 0 1 0 16.01 9ZM16 12A4 4 0 1 0 16.01 12Z',
keys:'M1 6H31V26H1ZM3 8V24H29V8ZM6 11H9V14H6ZM11 11H14V14H11ZM16 11H19V14H16ZM21 11H25V14H21ZM6 16H10V18H6ZM12 16H15V18H12ZM17 16H20V18H17ZM22 16H25V18H22ZM9 20H23V22H9Z',
attack:'M26 1Q21 12 29 27Q22 20 16 22Q10 23 4 31Q12 19 3 6Q12 14 26 1M19 11L11 16L13 21L21 16ZM6 17L4 22L0 23L4 24L6 28L7 24L11 23L7 22ZM27 4L29 9L32 10L29 11L27 15L26 11L23 10L26 9Z',
jump:'M18 4A3 3 0 1 0 18.01 4ZM26 1L25 9L19 14L18 17L24 19L20 26H17L19 21L14 20L10 26L3 31L2 29L8 23L13 13L9 14L5 19L3 18L8 11L19 10L23 7L24 1Z',
run:'M23 3A3 3 0 1 0 23.01 3ZM3 11L11 7L21 11L23 17L30 15L24 20L20 19L18 15L14 18L21 22L16 31L14 30L16 24L8 20L14 11L11 10ZM1 28L8 21L12 23L6 28ZM1 15H10L8 17H1Z',
burst:'M16 0Q17 10 29 5Q21 14 32 18Q21 19 25 30Q16 22 7 30Q11 19 0 18Q11 14 3 5Q15 10 16 0M16 7Q14 14 6 16Q14 17 16 25Q18 17 26 16Q18 14 16 7M16 12L19 16L16 20L13 16Z'
};
const icon=k=>'<svg viewBox="0 0 32 32"><path fill="currentColor" fill-rule="evenodd" d="'+art[k]+'"/></svg>';
for(let el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
function teamPortrait(id){
 let [h,l,s,eye]=[['#fff7dc','#fff','#cfac80','#16a89f'],['#ea5741','#ffaf65','#8c2335','#ff9529'],['#9a83e8','#e5caff','#4a3177','#8755d9']][id];
 let hair=['M12 61Q-1 28 26 13Q67 -7 72 53L62 48L58 26Q56 36 38 41L44 29Q33 42 21 46L27 33Z','M8 56Q1 18 26 14L19 7L44 11L59 4L55 14Q78 21 69 58L59 35L54 43L44 25L42 46L35 32L16 47L22 34Z','M10 58Q1 12 34 8Q72 3 71 52L62 44L57 33L57 40L44 39L40 25L38 40L21 40L23 31Z'][id];
 return '<svg viewBox="0 0 80 80"><path fill="'+s+'" d="M7 76Q-9 7 40 8Q85 0 78 76"/><path fill="'+team[id].color+'" d="M7 80Q36 55 73 80"/><path fill="#ffe1cd" d="M33 59H47V74H33Z"/><path fill="#ffe6d4" d="M14 37Q13 60 40 69Q66 60 66 37L45 17L17 20"/>'+
 [0,1].map(i=>'<g transform="translate('+(i?80:0)+' 0) scale('+(i?-1:1)+' 1)"><ellipse cx="28" cy="49" rx="7.5" ry="6" fill="white"/><ellipse cx="29" cy="49" rx="5" ry="6.5" fill="'+eye+'"/><ellipse cx="29" cy="47" rx="3.2" ry="4.6" fill="#302038"/><path fill="#361e35" d="M36 47Q29 41 21 48L17 41L22 43Q31 39 36 47"/><circle cx="27" cy="46" r="2" fill="white"/><path d="M15 39Q12 60 24 76L21 39" fill="'+h+'"/></g>').join('')+
 '<path d="M37 59Q40 61 43 59" stroke="#b96361" fill="none"/><path d="'+hair+'" fill="'+h+'" stroke="'+s+'" stroke-width=".9"/><path fill="'+l+'" d="M16 29Q23 13 42 15L33 18L39 20L26 21L29 23ZM53 17L63 22L65 30Z"/><path fill="#ffcd58" stroke="#fff6c5" d="M62 14L65 24L75 21L68 30L76 36L65 34L60 41L60 33L51 30L60 26Z"/><path fill="'+eye+'" d="M63 24L67 29L63 34L59 29Z"/></svg>'
}
$('party').innerHTML=team.map((a,i)=>'<button data-key="'+(i+1)+'" style="--c:'+a.color+'"><div>'+icon(a.mark)+a.name+'<u></u></div><figure>'+teamPortrait(i)+'</figure><kbd>'+(i+1)+'</kbd></button>').join('');
$('attack').innerHTML+='<kbd>J</kbd>';$('jump').innerHTML+='<kbd>空格</kbd>';$('run').innerHTML+='<kbd>Shift</kbd>';
const chart=document.createElement('canvas');
function survey(){
 chart.width=512;chart.height=640;
 let ctx=chart.getContext('2d');ctx.scale(4,4);ctx.translate(64,90);
 for(let x=-64;x<64;x+=.5)for(let z=-90;z<70;z+=.5){
 let h=ground(x,z);
 ctx.fillStyle=h<-.97?'#3289ad':h<0?'#5ebfc7':h<1?'#f8e1ac':h<2?'#b3c986':h<5?'#81b477':h<8?'#92c379':h<10?'#b8cd81':'#d5d997';
 ctx.fillRect(x,z,.5,.5)
 }
 ctx.fillStyle='#ddd2bb';ctx.beginPath();ctx.arc(0,-54,16,0,tau);ctx.fill();
 ctx.lineWidth=2.8;ctx.strokeStyle='#fce6b0';ctx.beginPath();
 for(let z=-54;z<42;z++)ctx.lineTo(pathX(z),z);ctx.stroke();
 ctx.fillStyle="#b98b55";for(let [x,z,w,d] of pierDecks)ctx.fillRect(x-w/2,z-d/2,w,d)
 for(const {tag,x,z,r,u,v,a,lo,hi} of solid.all){
  if(x>48||lo>height(x,z)+1.9||hi<height(x,z)+.1||tag==='chest')continue;
  ctx.fillStyle=tag==='tree'?'#558f64':tag==='rock'?'#a2a89d':z<-37?'#918f86':'#975735';
  if(r){ctx.beginPath();ctx.arc(x,z,tag==='tree'?r+1.2:r,0,tau);ctx.fill()}
  else{ctx.save();ctx.translate(x,z);ctx.rotate(-a);ctx.fillRect(-u,-v,2*u,2*v);ctx.restore()}
 }
}
const atlasScale=4.5,atlasCenter=-14;
const atlasIcons={
 player:['#05d9ca','M0 -1.3L.85 .9L0 .5L-.85 .9Z','位置'],
 goal:['#ffb53a','M0 -1L1 0L0 1L-1 0ZM0 -.54L.54 0L0 .54L-.54 0Z','目标'],
 waypoint:['#4fcaff','M0 -1.3L.8 0L0 1.2L-.8 0Z','传送'],
 chest:['#916339','M-1 -.7H1V.7H-1ZM-1 0H1','宝箱'],
 bell:['#9253ab','M0 -1.3L1 .7H-1Z','潮音钟'],
 coast:['#248b91','M0 -1.3L1 0L0 1.3L-1 0Z','渡海']
};
function pickDestination(e){
 const canvas=e.target,r=canvas.getBoundingClientRect(),scale=canvas.width/r.width/atlasScale;
 const x=(e.clientX-r.left-r.width/2)*scale,z=(e.clientY-r.top-r.height/2)*scale+atlasCenter;
 let nearest=null,range=18*scale;
 for(const o of destinations()){
  const d=dist(o.point,{x,z});
  if(d<range){nearest=o;range=d}
 }
 return nearest
}
function mapDraw(id){
 let full=id==='atlas',ctx=$(id).getContext('2d'),s=full?atlasScale:6.9,w=$(id).width/2,u=full?0:(streetReturn||P).x,v=full?atlasCenter:(streetReturn||P).z;
 ctx.save();ctx.translate(w,w);
 if(!full&&trial){
  u=challenger.home.x;v=challenger.home.z;s=(w-13)/tideRadius;
  drawTideMap(ctx,w,s,challenger);
  marker(challenger.p.x,challenger.p.z,['#be76df',atlasIcons.coast[1]],15);
  marker(P.x,P.z,atlasIcons.player,18,-yaw);
  ctx.restore();return
 }
 ctx.fillStyle='#3289ad';ctx.fillRect(-w,-w,w*2,w*2);ctx.drawImage(chart,(-64-u)*s,(-90-v)*s,128*s,160*s);
 function marker(x,z,[c,shape],r,angle=0,edge=false){
 x=(x-u)*s;z=(z-v)*s;
 let k=edge?min(1,128/hypot(x,z)):1;ctx.save();ctx.translate(x*k,z*k);ctx.rotate(angle);ctx.scale(r,r);ctx.fillStyle=c;ctx.lineWidth=.22;ctx.strokeStyle='#fffbeb';ctx.shadowColor='#213247';ctx.shadowBlur=5;
 let p=new Path2D(shape);ctx.fill(p);ctx.stroke(p);ctx.restore()
 }
 if(full&&stage===5)marker(bell.x,bell.z,atlasIcons.bell,11);
 for(let [,x,z] of waypoints)marker(x,z,atlasIcons.waypoint,10);
 for(let c of chests)if(!c.taken)marker(c.x,c.z,atlasIcons.chest,10);
 if(stage===5){const p=coast.destination().point;marker(p.x,p.z,atlasIcons.coast,10)}
 let o=goal();if(o)marker(o.x,o.z,atlasIcons.goal,16,0,!full);
 marker((streetReturn||P).x,(streetReturn||P).z,atlasIcons.player,18,-yaw);
 if(full){ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.fillStyle='white';ctx.shadowColor='#182438';ctx.shadowBlur=5;
 for(let [x,z,n] of [[0,-60,'潮音城'],[-32,-19,'鸣风崖'],[30,4,'晴川台'],[0,33,'落花坡']])ctx.fillText(n,x*s,(z-v)*s)}
 ctx.restore()
}
function project(el,p,edge=false){
 let q=V(p.x,p.y,p.z).project(camera);
 if(!edge&&(q.z>1||q.z<0||abs(q.x)>1.1||abs(q.y)>1.1)){el.hidden=true;return}
 el.hidden=false;
 if(edge&&q.z>1){q.x=q.x>0?-.91:.91;q.y=0}
 el.style.left=(50+clamp(q.x,-.93,.93)*50)+'%';el.style.top=(50-clamp(q.y,-.82,.79)*50)+'%'
}
function notify(msg){
 $('notice').textContent=msg;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('notice').textContent='',2400)
}
function damage(p,amount,color){
 let d=document.createElement('div');d.className='damage';d.style.color=color;d.textContent=amount;$('labels').append(d);project(d,p);
 d.animate([{opacity:1,transform:'translate(-50%,-60%) scale(.7)'},{opacity:1,transform:'translate(-50%,-145%) scale(1.18)',offset:.25},{opacity:0,transform:'translate(-50%,-255%)'}],870);setTimeout(()=>d.remove(),860)
}
