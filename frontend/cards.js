'use strict';

const starCards = (() => {
  // Stable collection IDs follow the server pools. Each scene is drawn in a 100 × 100 sky.
  const catalog = [
    ['晴川帆影','海风掀开船帆，第一缕晨光落在甲板上。',
      'M48 18V70H17Q42 48 48 18ZM54 26Q77 44 81 66L54 61ZM12 74H88L73 84H29Z'],
    ['落花来信','信里只有一朵花。那人说，等它开满山坡就回来。',
      'M49 45C15 14 66 4 55 43C78 4 103 49 59 50C103 60 66 97 54 56C58 97 9 78 45 54C4 74 1 21 49 45ZM50 46a5 5 0 1 0 .01 0'],
    ['风车小调','转过三百圈，风车终于记住了孩子们的歌。',
      'M49 47L20 25L36 16ZM54 47L76 18L85 34ZM54 53L83 75L67 84ZM48 53L26 82L17 66ZM50 46a5 5 0 1 0 .01 0M49 60L42 86H58L52 60Z'],
    ['月下白桥','河面映出另一座石桥。桥下的鱼也能走回家。',
      'M51 18A17 17 0 1 0 71 39Q46 45 51 18M8 65Q50 37 92 65V78H75C72 49 28 49 25 78H8ZM14 52H18V63H14ZM82 52H86V63H82Z'],
    ['岚翼巡空','东岸的孩子管它叫云朵，渔人叫它风暴的眼睛。',
      'M9 23Q28 42 43 37L50 28L57 37Q72 42 91 23Q90 52 62 59Q52 62 51 86Q48 66 38 59Q10 52 9 23ZM50 40L44 50L50 56L56 50Z'],
    ['夜航明灯','顺着灯火望去，星河一直铺到海平线下。',
      'M50 12L75 29H25ZM28 33H72L66 67H34ZM49 37L40 52L50 63L60 52ZM34 71H66V75H34ZM48 77H52L55 89H45Z'],
    ['深湾鲸歌','涨潮时枕着贝壳入睡，会梦见蓝色的远方。',
      'M10 58Q12 26 47 40Q82 59 80 35Q67 35 65 21Q79 21 82 30Q86 20 96 19Q97 32 86 36C86 78 25 84 10 58ZM26 49a3 3 0 1 0 .01 0M40 58Q56 58 63 65L42 66Z'],
    ['潮音之钟','一声给海面，一声给风。最后一声，送给还在路上的人。',
      'M47 22V13H53V22C80 27 62 51 83 65H17C38 51 20 27 47 22ZM50 29L46 40L36 45L46 49L50 60L54 49L64 45L54 40ZM16 69H84V74H16ZM42 78Q50 95 58 78Z'],
    ['星海归舟','星弥数到最后一颗星的时候，船也靠岸了。',
      'M50 10L56 32L75 38L56 44L50 65L44 44L25 38L44 32ZM50 28L46 38L50 48L54 38ZM12 48Q44 92 88 48Q54 117 12 48ZM16 26L19 33L26 36L19 39L16 46L13 39L6 36L13 33ZM82 12L84 19L91 21L84 23L82 30L80 23L73 21L80 19Z']
  ];
  const tier = id => id >= 7 ? 2 : id >= 4 ? 1 : 0;
  const rarity = id => ['蓝','紫','金'][tier(id)];
  let book, pending = false, error = '', tab = 'pool', selected = 0, results = [];
  const button = (action, label, disabled = false) =>
    `<button data-do="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;

  function scene(id) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <g stroke="currentColor" stroke-width=".65" fill="none">
        <circle cx="50" cy="50" r="44" stroke-dasharray="1 2"/>
        <path d="M1 50L50 1L99 50L50 99Z" opacity=".45"/>
        <path d="M9 78Q24 70 50 80T91 78M12 85Q26 77 50 87T88 85" />
      </g>
      <path fill="currentColor" fill-rule="evenodd" d="${catalog[id][2]}"/>
    </svg>`;
  }
  function tile(id, label = '', order = 0) {
    return `<button data-do="pick-${id}" class="postcard quality${tier(id)}" style="--order:${order}">
      ${label ? '<small>'+label+'</small>' : ''}${scene(id)}
      <b>${catalog[id][0]}</b><span aria-label="${rarity(id)}色">${'<i></i>'.repeat(3+tier(id))}</span></button>`;
  }
  function badge() {
    const id = book.equipped, el = $('cardBadge');
    el.hidden = id === null;
    el.className = 'quality' + tier(id);
    el.innerHTML = el.hidden ? '' : scene(id) + catalog[id][0];
  }
  function details() {
    const owned = book.counts[selected], equipped = book.equipped === selected;
    return `<div class="starLead">${tile(selected)}
      <div><h2>${catalog[selected][0]}</h2>
      <small>${rarity(selected)}色 · ${owned ? '已获得 × '+owned : '尚未收集'}</small>
      <p>${catalog[selected][1]}</p>
      ${button('album','回图鉴')} ${owned ? button('equip',equipped ? '取下徽章' : '佩戴徽章') : ''}
      </div></div>`;
  }
  function content() {
    if (tab === 'detail') return details();
    if (tab === 'album') return '<div class="starGrid">' + catalog.map((_,id) =>
      tile(id, book.equipped === id ? '佩戴中' : book.counts[id] ? '× '+book.counts[id] : '未获得')).join('') +
      '</div><p>点击卡片查看故事，佩戴后在生命条上方显示徽章。</p>';
    if (tab === 'history') return book.history.length ? '<p>最近 30 抽 · 本地时间，最新在前</p>' +
      book.history.map(entry => `<div class="starRow quality${tier(entry.id)}"><time>${new Date(entry.at*1000).toLocaleString('zh-CN')}</time>
      ${rarity(entry.id)} · ${catalog[entry.id][0]} <b>${entry.new ? '首次' : '星屑 +1'}</b></div>`).join('') : '<p>还没有抽卡记录。</p>';
    if (tab === 'rules') return `<h2>常驻卡池 · 风岬九景</h2>
      <p>每天北京时间 08:00 重置为 10 次免费抽卡，未用完的每日次数不累积。每张重复卡给 1 枚星屑，满 5 枚自动兑换 1 次额外抽卡，永久保留，优先使用每日次数。</p>
      <p>基础概率为金色 5%、紫色 20%、蓝色 75%，同色卡等概率。连续 9 抽未出紫色或金色，下一抽金色 5%、紫色 95%。连续 29 抽未出金色，下一抽必出金色。</p>
      <p>抽中金色重置两项计数，抽中紫色只重置紫色计数。十连逐张结算，保底跨天保留。卡片可作装饰，不影响战斗数值。</p>`;
    if (tab === 'results') return `<div class="starGrid reveal ${results.length===1?'solo':''}">${results.map((e,i) =>
      tile(e.id, e.new ? '新获得' : '星屑 +1', i)).join('')}</div>`;
    return `<div class="starLead"><div class="starPair">${tile(7)}${tile(8)}</div>
      <div><small>常驻卡池 · 共 9 张</small><h2>风岬九景</h2>
      <p>收集风岬的九段回忆，点亮旅途徽章。</p>
      <p>金色 5%　紫色 20%　蓝色 75%</p>
      <small>每天北京时间 08:00 刷新 10 抽</small></div></div>`;
  }
  function paint() {
    if (mode !== 'cards') return;
    const panel = $('panel');
    let html = '<button class="close" data-do="close" aria-label="关闭">×</button>';
    if (pending) html += '<p role="status">正在读取星潮…</p>';
    else if (error) html += '<p role="alert">'+error+'</p>'+button('reload','同步图鉴与记录');
    else {
      const unique = book.counts.filter(Boolean).length;
      const tabs = {pool:'星潮拾笺',album:'图鉴 '+unique+'/9',history:'记录',rules:'规则'};
      const active = tab === 'detail' ? 'album' : tab;
      html += '<div class="starTabs">'+Object.entries(tabs).map(([k,v])=>button(k,v,active===k)).join('')+'</div>';
      html += '<div class="starBody">'+content()+'</div>';
      if (tab === 'pool' || tab === 'results') {
        const left = book.daily+book.extra;
        html += `<div class="starFooter"><div>
          <div>每日 ${book.daily}/10　额外 ${book.extra}　星屑 ${book.shards}/5</div>
          <small>${10-book.violet} 抽内必得紫或金　${30-book.gold} 抽内必得金</small>
          </div><div>${button('one','抽一次',left<1)} ${button('ten','抽十次',left<10)}</div></div>`;
      }
    }
    panel.innerHTML = html;
    panel.scrollTop = 0;
  }
  async function load(change) {
    if (pending) return;
    pending = true;
    error = '';
    paint();
    try {
      const data = await account.api('cards', change && {revision:book.revision,day:book.day,...change});
      book = data.book;
      badge();
      if (change?.draw) {
        results = data.results;
        tab = 'results';
        if (mode==='cards') music(...(results.some(e=>tier(e.id)===2) ? [0,4,7,12,16,19] : [2,7,11,14]));
      } else if (change) {
        if (mode==='cards') music(5,12);
      } else if(!['history','album'].includes(tab)) tab='pool';
    } catch (e) {
      if (e.message === '401') return location.reload();
      error = e.message==='409' ? '日期或图鉴已更新，请同步后查看记录。' :
        change ? '未能确认结果，请同步后查看记录。' : '无法读取图鉴，请检查网络。';
      tab = 'history';
    } finally {
      pending = false;
      if(mode==='gallery') $('panel').querySelector('[data-do=album]').innerHTML=equipped();
      paint();
    }
  }
  function equipped(){
    const id=book?.equipped;
    return '全队徽章 · '+(!book?(error?'同步失败':'同步中'):id==null?'未佩戴':scene(id)+catalog[id][0]);
  }
  function open(start='pool') {
    $('dim').className = 'cards';
    $('dim').hidden = false;
    tab = error ? 'history' : start;
    if (pending) return paint();
    load();
  }
  function action(k) {
    if (pending) return;
    if (k==='reload') return load();
    if (k==='one'||k==='ten') return load({draw:k==='one'?1:10});
    if (k==='equip') return load({equip:book.equipped===selected?null:selected});
    if (k.startsWith('pick-')) {
      selected = Number(k.slice(5));
      tab = 'detail';
    } else tab = k;
    paint();
  }
  return {open,load,action,equipped};
})();
