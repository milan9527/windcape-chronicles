'use strict';
const travelUI=(()=>{
  // Toolbar labels can change while a photo is being saved. Keep their art separate.
  Object.assign(art,{
    camera:'M2 9H8L11 5H21L24 9H30V27H2ZM16 11a7 7 0 1 0 .01 0M16 14a4 4 0 1 0 .01 0M25 12v3h3v-3Z',
    person:'M16 2a7 7 0 1 0 .01 0M3 29Q3 17 16 17T29 29Z',
    smile:'M16 2a14 14 0 1 0 .01 0M10 10a2 3 0 1 0 .01 0M22 10a2 3 0 1 0 .01 0M7 18Q16 25 25 18Q16 33 7 18',
    sun:'M16 0L19 6L27 5L26 12L32 16L26 20L27 27L19 26L16 32L13 26L5 27L6 20L0 16L6 12L5 5L13 6ZM16 8a8 8 0 1 0 .01 0M16 10a6 6 0 1 0 .01 0',
    cloud:'M7 25C-2 25-2 12 7 12C9 0 25 3 25 14C33 14 33 25 26 25Z',
    scene:'M2 4H30V28H2ZM5 7V22L13 13L18 20L22 16L27 22V7ZM21 9a3 3 0 1 0 .01 0',
    volume:'M2 12H8L16 5V27L8 20H2ZM19 12L21 10Q27 16 21 22L19 20Q23 16 19 12M23 7L25 5Q36 16 25 27L23 25Q32 16 23 7',
    music:'M10 6L28 2V21C28 27 17 29 17 23Q17 18 25 18V9L13 12V25C13 31 2 33 2 27Q2 22 10 22Z',
    back:'M14 5L3 15L14 25V19Q24 18 29 27Q30 12 14 11Z',
    exit:'M2 3H17V9H14V6H5V26H14V23H17V29H2ZM10 14H23L19 10L21 8L30 16L21 24L19 22L23 18H10Z',
    plus:'M5 14H14V5H18V14H27V18H18V27H14V18H5Z',
    minus:'M5 14H27V18H5Z',
    chest:'M3 15V10Q3 5 9 5H23Q29 5 29 10V15H19V13H13V15ZM3 17H13V21H19V17H29V27H3ZM7 18V25H10V18ZM22 18V25H25V18ZM7 8V14H10V8ZM22 8V14H25V8Z',
    leaf:'M15 11Q16 2 26 2Q26 10 15 11M16 13C0 4 1 26 12 30L16 29L20 30C31 26 32 4 16 13M7 20Q7 14 13 15Z',
    go:'M6 3L29 16L6 29Z'
  });
  const tools={next:'person',g:'smile',h:'wind',o:'camera',p:'back',
    sky:'sun',weather:'cloud',near:'plus',far:'minus',save:'camera',close:'back'};
  document.querySelectorAll('[data-portrait],[data-photo]').forEach(el=>{
    const key=tools[el.dataset.portrait||el.dataset.photo];
    const svg=icon(key).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
    el.style.setProperty('--symbol','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
  });

  const cape=`<svg aria-hidden="true" class="cape" viewBox="0 0 640 100" preserveAspectRatio="xMaxYMid slice">
    <defs>
      <linearGradient id="skyBand" x2="0" y2="1"><stop stop-color="#3179ad"/><stop offset=".45" stop-color="#82d4df"/><stop offset=".8" stop-color="#ffda9d"/></linearGradient>
      <linearGradient id="seaBand" x2="0" y2="1"><stop stop-color="#52c5c6"/><stop offset="1" stop-color="#25628b"/></linearGradient>
      <linearGradient id="veil"><stop stop-color="#142a48"/><stop offset=".4" stop-color="#1f425e"/><stop offset=".73" stop-color="#274f6e" stop-opacity="0"/></linearGradient>
      <radialGradient id="afterglow"><stop stop-color="#fff2bd"/><stop offset="1" stop-color="#ffde8e" stop-opacity="0"/></radialGradient>
    </defs>
    <path fill="url(#skyBand)" d="M0 0H640V100H0z"/>
    <circle cx="457" cy="53" r="69" fill="url(#afterglow)"/>
    <circle cx="457" cy="53" r="22" fill="#fff9dc"/>
    <g fill="#fff5dc" opacity=".84">
      <path d="M270 49Q291 42 329 46Q344 31 369 36Q391 6 409 32Q433 30 442 42H381L403 47Z"/>
      <path d="M472 38Q498 34 516 34Q524 23 539 26Q559 0 577 24Q602 20 612 34H559L573 38Z"/>
      <path d="M362 55L439 50L420 55H493L389 59Z"/>
    </g>
    <path fill="#78aeba" d="M300 68L387 32L426 60L441 57L458 68L489 60L515 39L576 64L620 29L640 36V80H300Z"/>
    <path fill="#d7f0e2" d="M360 43L387 32L411 50L385 39L389 42L375 41ZM494 57L515 39L544 51L516 46L518 53L510 49Z"/>
    <path fill="#437f9c" d="M245 72L341 50L401 64L409 62L444 72L483 71L528 56L640 77Z"/>
    <path fill="url(#seaBand)" d="M0 72H640V100H0z"/>
    <path fill="#ffe8ac" d="M404 72H502L457 75L479 76L424 77L462 79L441 82L481 83L445 86L462 87L434 91L473 92L450 94L479 97H426L442 93L421 90L455 87L428 84L442 80L415 78L442 75Z"/>
    <path fill="#bdffff" d="M360 79H416L395 81ZM472 88L521 85L509 88ZM365 92L412 89L422 91ZM473 80H522L488 81Z"/>
    <path fill="#203e60" d="M485 100L502 88L518 87L525 74L546 65L567 67L601 57L640 49V100Z"/>
    <path fill="#36757b" d="M504 89L531 82L536 75L587 73L619 58L574 65L547 63L524 73L518 85Z"/>
    <path fill="#b9d67b" d="M518 79L523 72L539 65L562 62L582 66L535 69Z"/>
    <path fill="#163b56" d="M570 68L577 37L583 66L586 54L588 66L602 19L612 64L624 26L641 63V89Z"/>
    <g transform="translate(545 12)">
      <path fill="#fff1ca" d="M-9 54L-5 19H6L10 54Z"/>
      <path fill="#6593ab" d="M0 54V19H6L10 54Z"/>
      <path fill="#24435d" d="M-2 54V46Q0 42 2 46V54ZM-10 17H10V20H-10ZM-7 11H7V18H-7ZM-10 11L0 3L10 11ZM-1 0H1V4H-1ZM-4 27H-2V31H-4Z"/>
      <path fill="#c76947" d="M-8 38L7 32L8 37L-8 43Z"/>
      <path fill="#ffd481" d="M-5 12H5V17H-5ZM0 0L13 2L0 4Z"/>
    </g>
    <path fill="#203e60" d="M422 20Q428 18 432 22Q434 16 443 15Q437 17 433 25ZM451 10L458 12L464 8L458 15ZM475 26L482 28L489 24L482 31Z"/>
    <path fill="url(#veil)" d="M0 0H640V100H0z"/>
  </svg>`;

  const fruitArt=`<svg class="sunfruit" viewBox="0 0 120 116" aria-hidden="true">
    <defs>
      <radialGradient id="peach" cx="28%" cy="22%" r="78%"><stop stop-color="#ffec84"/><stop offset=".48" stop-color="#ffaf40"/><stop offset=".83" stop-color="#fb593d"/><stop offset="1" stop-color="#be3750"/></radialGradient>
      <linearGradient id="sprig" x2=".5" y2="1"><stop stop-color="#e1fc77"/><stop offset=".6" stop-color="#61d78c"/><stop offset="1" stop-color="#199479"/></linearGradient>
    </defs>
    <ellipse fill="#501932" opacity=".32" cx="61" cy="104" rx="32" ry="6"/>
    <path fill="url(#peach)" stroke="#ffe19b" stroke-width="2" d="M58 42C4 17 10 101 56 104Q61 102 66 104C105 102 116 19 58 42Z"/>
    <path fill="#ffcc60" d="M61 96Q86 90 93 63Q90 93 61 96"/>
    <path fill="none" stroke="#8c4938" stroke-width="5" stroke-linecap="round" d="M59 49Q57 30 49 23"/>
    <path fill="url(#sprig)" stroke="#dcf9a1" d="M56 38Q53 17 20 19Q28 43 56 38M57 37Q55 10 96 8Q89 37 57 37"/>
    <path fill="#157c63" d="M59 37Q65 25 85 16L57 38L32 25Q48 29 57 36"/>
    <g fill="#fff9cc"><ellipse cx="35" cy="53" rx="7" ry="4" transform="rotate(-40 35 53)"/><circle cx="30" cy="62" r="2"/>
    <path d="M65 54Q66 71 81 73Q66 75 65 92Q63 75 48 73Q63 71 65 54M88 44L91 50L97 53L91 55L88 62L86 55L79 53L86 50ZM13 66L15 71L20 73L15 75L13 80L11 75L6 73L11 71Z"/></g>
  </svg>`;

  function gallery(button,id){
    const a=team[id], role=['风琴歌者','焰羽先锋','观星术士'][id];
    const trait=['元素爆发为全队恢复 770 点生命','每次命中附加 62 点伤害','元素技覆盖半径 8 米'][id];
    return `<div class="gallery" style="--tint:${a.color}">
      <button class="heroArt" data-do="rotate" aria-label="转动${a.name}的模型视图">
        <img id="turntable" data-mark="${a.mark}" data-view="0" src="${a.mark}-0.webp" alt="${a.name}正面">
        <span><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6a9 9 0 1 1-2 10M6 1v6h6" fill="none" stroke="currentColor" stroke-width="2"/></svg> 转向</span>
      </button>
      <div class="heroInfo">
        <div class="heroList">${team.map((h,i)=>`<button data-do="hero-${i}" aria-label="${h.name}" aria-pressed="${i===id}" style="--tint:${h.color}">
          <img src="${h.mark}-face.webp" alt="">${h.name}</button>`).join('')}</div>
        <strong>${icon(a.mark)}${a.name} <small>${role}</small>
          <button class="heroZoom" data-do="zoom" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8"/><path class="plus" d="M10 6v8"/></svg><span>特写</span></button></strong>
        <div class="heroHP">生命　${hp[id]} / ${hpMax[id]}<div class="hpTrack"><i style="width:${hp[id]/hpMax[id]*100}%"></i></div></div>
        <div class="heroSkills"><b>${icon(a.mark)}${a.skill}</b><b>${icon('burst')}${a.burst}</b></div>
        <div>${trait}</div>
        <div class="heroTools">${button('album',starCards.equipped())}${button('bag','背包')}</div>
      </div></div>`
  }
  function rotate(){
    const img=$('turntable'), view=(Number(img.dataset.view)+1)%4;
    img.dataset.view=view;
    img.src=`${img.dataset.mark}-${view}.webp`;
    img.alt=team.find(a=>a.mark===img.dataset.mark).name+['正面','侧面','背面','侧面'][view];
  }
  function pack(button){
    return `<div class="wallet">
      <span><i class="tideCoin"></i>潮币 <b>${coins}</b></span>
      <span>${icon('chest')}宝箱 <b>${chests.filter(c=>c.taken).length} / ${chests.length}</b></span>
    </div>
    <div class="packGrid">
      <div class="packItem">${fruitArt}<div><strong>晴果 <b>× ${fruit}</b></strong>
      <p>全队生命 <b>+1200</b><br>可唤醒倒下的伙伴</p></div>${button('eat','食用一枚')}</div>
      <div class="roster">${team.map((a,i)=>{
        const percent=Math.max(0,Math.min(100,hp[i]/hpMax[i]*100));
        return `<div class="member" style="--element:${a.color}">
          <figure>${teamPortrait(i)}</figure><div><div class="memberInfo">${icon(a.mark)}${a.name}
          <small>${hp[i]} / ${hpMax[i]}</small></div>
          <div class="hpTrack"><i style="width:${percent}%" class="${percent<=25?'danger':''}"></i></div>
          </div></div>`
      }).join('')}</div>
    </div>
    <div class="packActions">${button('gallery','角色')}${button('cards','星潮拾笺 · 抽卡')}${button('close','返回')}</div>`
  }

  function journal(){
    const marks=['person','wind','music','bolt','burst','chest'];
    return `<ol class="itinerary">${tasks.map((task,i)=>{
      const state=i<stage?'done':i===stage?'now':'later';
      return `<li class="${state}" aria-label="${i<stage?'已完成 '+task:i===stage?'当前目标 '+task:'尚未开启'}">${icon(marks[i])}</li>`
    }).join('')}</ol><div class="goal">${icon(marks[stage])}<div><small>当前目标</small><br>${tasks[stage]}</div></div>
    ${stage?'<details><summary>已完成 · '+stage+'</summary><ul>'+tasks.slice(0,stage).map(task=>'<li>'+task+'</li>').join('')+'</ul></details>':''}`
  }

  function settings(button){
    const tile=(key,name,value)=>button(key,'<span>'+name+(value?'<small>'+value+'</small>':'')+'</span>');
    return '<div class="tiles">'+
      tile('sky','天色',skyName())+tile('weather','天气',weather.name)+tile('quality','画质',qualityNames[detail])+
      tile('sound','总音量',gameAudio.label)+tile('score','夜曲',gameAudio.scoreLabel)+
      tile('portrait',storedCamera?'返回远景':'角色特写',typeof fengExit==='function'?'切换':'P')+
      (storedCamera?tile('mood','表情',moods[poseIndex]):'')+'</div>'
  }

  const badges={gallery:'person',bag:'bag',map:'compass',quest:'book',help:'gear',shop:'bag',challenge:'burst',challengePause:'burst',result:'burst'};
  const actions={gallery:'person',bag:'bag',portrait:'person',photo:'camera',mood:'smile',sky:'sun',weather:'cloud',quality:'scene',
    sound:'volume',score:'music',close:'back',logout:'exit',exit:'exit',cards:'burst',eat:'leaf',map:'compass',
    coast:'wind',festival:'music',wisp:'burst',buy:'bag',start:'go',retire:'exit',untrack:'back',auto:'compass'};
  function mapLegend(){
    const keys=['player','goal','waypoint','chest'];
    if(stage===5)keys.push('bell','coast');
    return '<div class="mapLegend">'+keys.map(key=>{
      const [color,path,label]=atlasIcons[key];
      return `<span><svg aria-hidden="true" viewBox="-1.6 -1.6 3.2 3.2"><path d="${path}" fill="${color}" stroke="#fffbeb" stroke-width=".22"/></svg>${label}</span>`
    }).join('')+'</div>'
  }
  function decorate(id){
    if(!badges[id])return;
    const panel=$('panel');
    $('dim').className='illustrated page-'+id;
    panel.querySelector('.close').setAttribute('aria-label','关闭');
    const heading=panel.querySelector('h2');
    heading.insertAdjacentHTML('beforebegin','<header>'+cape+'<i>'+icon(badges[id])+'</i></header>');
    panel.querySelector('header').append(heading);
    for(const b of panel.querySelectorAll('button:not(.close)')){
      const action=b.dataset.do;
      if(action==='rotate'||action==='zoom'||action==='album'||action.startsWith('hero-'))continue;
      const key=actions[action]||(action.startsWith('replay')?'go':action.startsWith('go')?'compass':'quest');
      b.insertAdjacentHTML('afterbegin',icon(key));
    }
  }
  return {gallery,rotate,pack,journal,settings,mapLegend,decorate}
})();
