'use strict';

const account = (() => {
  const id = name => document.getElementById(name);
  const form = id('loginForm'), legacy = id('legacy'), note = id('loginNote');
  const key = 'fengjia.player.v1';
  const auth = {};
  let token;

  async function api(path, data) {
    const headers = {'Content-Type':'application/json'};
    if (auth.session) headers['X-Session'] = auth.session;
    const response = await fetch('/api/' + path, {
      method: data ? 'POST' : 'GET', headers, body: JSON.stringify(data),
      cache: 'no-store', signal: AbortSignal.timeout(18000)
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  function failed(message) {
    document.body.inert = false;
    document.body.classList.add('locked');
    id('loadMeter').hidden = true;
    form.hidden = legacy.hidden = true;
    note.textContent = message;
    id('retryLogin').hidden = false;
  }

  async function start() {
    legacy.hidden = form.hidden = true;
    note.textContent = '正在准备旅程…';
    try {
      const files = id('bundle').content.querySelectorAll('script');
      const meter = id('loadMeter');
      meter.max = files.length;
      meter.hidden = false;
      // Fetch together after authentication, then execute in dependency order.
      for (const tag of files) {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'script';
        link.href = tag.getAttribute('src');
        document.head.appendChild(link);
      }
      for (const tag of files) {
        note.textContent = '载入潮音城　' + meter.value + ' / ' + files.length;
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.onload = resolve;
          script.onerror = reject;
          script.src = tag.getAttribute('src');
          document.head.appendChild(script);
        });
        meter.value++;
      }
      if (!meter.hidden) note.textContent = '正在读取旅途进度…';
    } catch { failed('资源加载失败，请检查网络后重试'); }
  }

  async function welcome(info) {
    if (!info.player) {
      note.textContent = '';
      form.hidden = false;
      return;
    }
    Object.assign(auth, info);
    id('playerPass').value = '';
    form.hidden = true;
    try {token = localStorage.getItem(key);} catch {}
    if (info.empty && /^[0-9a-f]{64}$/.test(token)) {
      id('legacyText').textContent = '此浏览器有旧存档标识。确认是你的进度后，可将它一次性绑定到 ' + info.player + '。开始新旅程并保存后，此账号无法再导入。';
      note.textContent = '';
      legacy.hidden = false;
    } else await start();
  }

  form.onsubmit = async e => {
    e.preventDefault();
    if (id('enter').disabled) return;
    gameAudio.wake();
    id('enter').disabled = true;
    note.textContent = '正在登录…';
    try {
      await welcome(await api('login', {player:id('playerName').value.trim().toLowerCase(), password:id('playerPass').value}));
    } catch (error) {
      note.textContent = ({401:'账号或密码错误，或账号已停用',429:'尝试次数过多，请五分钟后再试'})[error.message] || '暂时无法登录，请稍后重试';
    } finally {id('enter').disabled = false;}
  };
  id('retryLogin').onclick = () => location.reload();
  id('fresh').onclick = start;
  id('change').onclick = async () => {
    try {await api('logout', {}); location.reload();}
    catch {failed('切换失败，请刷新重试');}
  };
  id('importSave').onclick = async () => {
    legacy.hidden = true;
    note.textContent = '正在导入进度…';
    try {
      await api('migrate', {token});
      try {localStorage.removeItem(key);} catch {}
      await start();
    } catch (error) {
      if (['401','409'].includes(error.message)) return location.reload();
      note.textContent = error.message==='404' ? '没有可导入的旧进度，可能已过期或已绑定' : '导入失败，请稍后再试';
      legacy.hidden = false;
    }
  };
  api('session').then(welcome).catch(() => failed('连接失败，请检查网络'));
  return Object.assign(auth,{api,failed});
})();
