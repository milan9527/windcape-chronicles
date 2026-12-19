'use strict';

let fengExiting = false;
async function fengExit() {
  if (fengExiting || document.body.inert) return;
  fengExiting = true;
  const playing = !document.body.classList.contains('locked');
  const resume = playing && !mode;
  let finished = false;
  if (resume) menu('help');
  try {
    const prompt = !playing ? '确定要退出游戏吗？' :
      trial ? '退出游戏会结束当前挑战，返回时将读取上次存档。' :
      '退出游戏前会保存进度，并保留登录状态。';
    if (!confirm(prompt)) return;
    if (playing) {
      document.body.inert = true;
      resetKeys();
      if (!await progress.flush() && !confirm('最新进度未能保存，仍要退出游戏吗？')) return;
    }
    AndroidGame.finishGame();
    finished = true;
  } finally {
    if (!finished) {
      if (resume) closeMenu();
      document.body.inert = false;
      fengExiting = false;
    }
  }
}

function fengBack() {
  if (fengExiting || document.body.inert) return true;
  if (document.body.classList.contains('locked')) fengExit();
  else if (mode) press('escape');
  else if (storedCamera) press('p');
  else fengExit();
  return true;
}

function fengPause() {
  if (document.body.classList.contains('locked') || document.body.inert) return;
  resetKeys();
  if (!mode) menu('help');
  progress.save();
}

(() => {
  try {
    if (!localStorage.getItem('fj-detail')) localStorage.setItem('fj-detail', 'low');
  } catch {}
  const view = document.getElementById('view');
  const panel = document.getElementById('panel');
  function touchLabels(buttons) {
    for (const button of buttons) {
      const label = button.lastChild;
      if (label?.nodeType === Node.TEXT_NODE) label.data = label.data.replace(/ [GHOP]$/, '');
    }
  }
  touchLabels(document.querySelectorAll('[data-portrait]'));
  const hints = [
    '左手推摇杆移动，右手拖动画面转向，双指开合调整远近。轻点疾跑可闪避，长按持续奔跑。',
    '跳起后再点跳跃可滑翔。靠近目标时，点画面中的提示互动。贴近陡坡自动攀爬，入水自动游泳。',
    '按住攻击可连续出招。点头像换人，五秒内交替施放不同元素的技能可追加伤害。金圈接近红圈时轻点疾跑可刷新元素技。',
    '点「角色特写」切换队员和表情，点「精灵转身」查看背饰。拍照时可调整天色和天气，点「保存照片」选择保存位置。'
  ];
  new MutationObserver(() => {
    if (!panel.querySelector('#saveStatus')) return;
    panel.querySelectorAll('.guide p').forEach((p, i) => {
      if (i < hints.length) p.textContent = hints[i];
      else p.remove();
    });
    touchLabels(panel.querySelectorAll('[data-do=portrait],[data-do=photo],[data-do=mood]'));
  }).observe(panel, {childList:true});

  // Only fingers on the 3D scene participate. Movement and attack keep their own captures.
  const points = new Map();
  let gap = 0;
  function distance() {
    const [a,b] = points.values();
    return Math.hypot(a.x-b.x, a.y-b.y);
  }
  view.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    points.set(event.pointerId, {x:event.clientX, y:event.clientY});
    if (points.size < 2) return;
    event.stopImmediatePropagation();
    view.setPointerCapture(event.pointerId);
    drag = null;
    gap = distance();
  }, true);
  view.addEventListener('pointermove', event => {
    if (!points.has(event.pointerId)) return;
    points.set(event.pointerId, {x:event.clientX, y:event.clientY});
    if (points.size !== 2) return;
    const next = distance();
    zoom = clamp(zoom + (gap-next)*0.018, .67, 9);
    gap = next;
  }, true);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    view.addEventListener(type, e => {
      if (points.delete(e.pointerId) && points.size === 2) gap = distance();
    }, true);
  }
  window.addEventListener('blur', () => points.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) fengPause(); });
  view.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    fengPause();
    account.failed('图形显示已中断，请重新载入游戏');
  });
  // Game scripts are inserted after sign-in. Show a recoverable error for failed GPU startup.
  window.addEventListener('error', event => {
    if (event.filename && document.body.classList.contains('locked') &&
        /\/(engine|game|save|world|loader)\.js$/.test(event.filename)) {
      account.failed('3D 场景启动失败。请更新 Android 系统 WebView，并确认设备支持 WebGL。');
    }
  });
})();
