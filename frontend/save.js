'use strict';

// Never write before loading the previous revision, even after a failed read.
const progress = (() => {
  let revision, previous, busy = false, queued = false, enabled = false, leaving = false;
  let uncertain;
  let status = '正在读取云存档';

  function setStatus(text) {
    status = text;
    const label = $('saveStatus');
    if (label) label.textContent = text;
  }

  function snapshot() {
    return {
      stage, x: +(streetReturn||P).x.toFixed(2), z: +(streetReturn||P).z.toFixed(2), hp: [...hp], idx,
      chests: chests.map(c => +c.taken), foes: foes.slice(0,3).map(f => Math.max(0, f.hp)),
      coins, fruit, purchases:[...purchases], bestMs, festival
    };
  }

  function apply(s) {
    stage = s.stage;
    P.copy(at(s.x, s.z));
    hp = s.hp;
    select(s.idx);
    chests.forEach((c, i) => {
      c.taken = !!s.chests[i];
      c.mesh.visible = !c.taken;
    });
    foes.slice(0,3).forEach((f, i) => f.hp = s.foes[i]);
    coins = s.coins;
    fruit = s.fruit;
    purchases = s.purchases || [0,0,0];
    bestMs = s.bestMs || 0;
    festival = s.festival || 0;
    solid.recover(P);
  }

  async function request(state) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), state ? 10000 : 20000);
    try {
      const response = await fetch('/api/save', {
        method: state ? 'PUT' : 'GET',
        headers: {'X-Session': account.session, 'Content-Type': 'application/json'},
        body: state ? JSON.stringify({revision, state}) : undefined,
        cache: 'no-store', keepalive: !!state, signal: controller.signal
      });
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      if (!Number.isSafeInteger(result.revision)) throw new Error('invalid revision');
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  // A timed-out PUT may have committed. Only accept the exact next snapshot.
  async function reconcile(candidate) {
    const cloud = await request();
    if (cloud.revision === revision) return false;
    const keys = Object.keys(candidate);
    if (cloud.revision !== revision + 1 || !cloud.state ||
        Object.keys(cloud.state).length !== keys.length ||
        !keys.every(k => JSON.stringify(cloud.state[k]) === JSON.stringify(candidate[k]))) {
      throw new Error('409');
    }
    revision = cloud.revision;
    previous = JSON.stringify(candidate);
    uncertain = undefined;
    return true;
  }

  async function save() {
    if (!enabled || trial) return;
    if (busy) { queued = true; return; }
    const state = snapshot(), serialized = JSON.stringify(state);
    if (!uncertain && serialized === previous) return;
    busy = true;
    try {
      if (uncertain) await reconcile(uncertain);
      if (serialized !== previous || uncertain) {
        const prior = uncertain;
        uncertain = state;
        try {
          const result = await request(state);
          revision = result.revision;
          previous = serialized;
          uncertain = undefined;
        } catch (error) {
          if (error.message === '401') throw error;
          // A delayed write can also land between the read and retry.
          if (error.message === '409' && prior) {
            uncertain = prior;
            if (!await reconcile(prior)) throw error;
            queued = true;
          } else if (error.message === '409' || !await reconcile(state)) {
            throw error;
          }
        }
      }
      setStatus('进度已保存 · ' + account.player);
    } catch (error) {
      if (error.message === '401') {
        enabled = false;
        location.reload();
      } else if (error.message === '409') {
        enabled = false;
        setStatus('云端已有新进度 · 请刷新读取');
        account.failed(status);
      } else {
        if (!status.includes('重试')) notify('暂时无法保存，稍后自动重试');
        setStatus('保存失败 · 正在重试');
      }
    } finally {
      busy = false;
      if (queued) { queued = false; save(); }
    }
  }

  async function load() {
    document.body.inert = true;
    try {
      const result = await request();
      revision = result.revision;
      if (result.state) apply(result.state);
      previous = JSON.stringify(snapshot());
      enabled = true;
      setStatus('自动存档已开启 · ' + account.player);
      $('notice').textContent = '';
      if (result.state) notify('已载入旅途进度');
      setInterval(save, 5000);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) save(); else verify();
      });
      window.addEventListener('pagehide', save);
      setInterval(verify, 30000);
      document.body.classList.remove('locked');
      return true;
    } catch (error) {
      if (error.message === '401') location.reload();
      else account.failed('暂时无法读取云存档，请重试');
      return false;
    } finally {
      document.body.inert = false;
    }
  }

  async function verify() {
    if (leaving) return;
    try {
      const current = await account.api('session');
      if (!leaving && current.session !== account.session) {
        enabled = false;
        location.reload();
      }
    } catch {
      if (Date.now() >= account.until * 1000) location.reload();
    }
  }

  async function flush() {
    // A queued write may start inside save's finally block.
    while (busy) await new Promise(resolve => setTimeout(resolve, 80));
    await save();
    while (busy) await new Promise(resolve => setTimeout(resolve, 80));
    return enabled && !uncertain;
  }

  async function logout() {
    if (leaving) return;
    leaving = true;
    document.body.inert = true;
    try {
      await flush();
      if (!enabled) return;
      if (status.includes('重试') && !confirm('最新进度未能保存。仍要退出登录吗？')) return;
      enabled = false;
      await account.api('logout', {});
      location.reload();
    } catch (error) {
      if (error.message === '401') return location.reload();
      enabled = true;
      notify('退出失败，请检查网络并重试');
    } finally {
      document.body.inert = false;
      leaving = false;
    }
  }

  return {load, save, flush, logout, get status() {return status;}};
})();

progress.load().then(ok => { if (ok) { starCards.load(); gameAudio.enter(); frame(performance.now()); } });
