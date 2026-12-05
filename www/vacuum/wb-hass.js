/* =============================================================
 * wb-hass：让 /local/ 页面独立打开时也能控制真实设备
 *
 * 嵌入 HA 仪表板时，app.js 直接读父窗口 home-assistant.hass；
 * 独立打开时没有父窗口 hass，本文件用浏览器里已有的 HA 登录令牌
 * 建立一个轻量 hass 对象（states / callService / callWS），按钮即可正常工作。
 * 令牌只从同源 localStorage 读取，不写死在代码里。
 * ============================================================= */
(function () {
  'use strict';
  if (window.__wbHass) return;

  // 父窗口已有真实 hass 时无需自建，避免重复订阅
  try {
    const parentEl = window.parent && window.parent.document &&
      window.parent.document.querySelector('home-assistant');
    if (parentEl && parentEl.hass) return;
  } catch (e) { /* 跨域 iframe：继续尝试本地令牌 */ }

  let tokens = null;
  try { tokens = JSON.parse(localStorage.getItem('hassTokens') || 'null'); } catch (e) { /* 无登录态 */ }
  if (!tokens || !tokens.access_token) return;

  const token = tokens.access_token;
  const base = String(tokens.hassUrl || location.origin).replace(/\/+$/, '');
  const headers = { Authorization: 'Bearer ' + token };
  const states = {};
  const pending = new Map();
  let ws = null;
  let seq = 1;

  function connect() {
    if (ws && ws.readyState === WebSocket.OPEN) return Promise.resolve(ws);
    return new Promise((resolve, reject) => {
      let sock;
      try { sock = new WebSocket(base.replace(/^http/, 'ws') + '/api/websocket'); }
      catch (e) { reject(e); return; }
      sock.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (msg.type === 'auth_required') {
          sock.send(JSON.stringify({ type: 'auth', access_token: token }));
        } else if (msg.type === 'auth_ok') {
          ws = sock;
          resolve(sock);
        } else if (msg.type === 'auth_invalid') {
          reject(new Error('HA auth invalid'));
        } else if (msg.type === 'event' && msg.event && msg.event.event_type === 'state_changed') {
          // 实时状态推送：让卡片、灯、扫地机位置保持更新
          const data = msg.event.data || {};
          if (data.new_state) states[data.entity_id] = data.new_state;
          else delete states[data.entity_id];
          window.dispatchEvent(new CustomEvent('wb-state-changed', { detail: data }));
        } else if (msg.type === 'result' && pending.has(msg.id)) {
          const done = pending.get(msg.id);
          pending.delete(msg.id);
          done(msg.result);
        }
      };
      sock.onerror = (e) => reject(e || new Error('WS error'));
    });
  }

  async function callWS(msg) {
    const sock = await connect();
    return await new Promise((resolve, reject) => {
      const id = seq++;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('WS timeout')); }, 10000);
      pending.set(id, (result) => { clearTimeout(timer); resolve(result); });
      sock.send(JSON.stringify(Object.assign({}, msg, { id: id })));
    });
  }

  async function callService(domain, service, data) {
    const payload = data || {};
    try {
      const res = await fetch(base + '/api/services/' + domain + '/' + service, {
        method: 'POST',
        headers: Object.assign({}, headers, { 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      // HA 会推送 state_changed；这里主动补一次，避免界面等待下一轮刷新
      if (payload.entity_id) {
        setTimeout(async () => {
          try {
            const r = await fetch(base + '/api/states/' + encodeURIComponent(payload.entity_id), { headers: headers });
            if (r.ok) states[payload.entity_id] = await r.json();
          } catch (e) { /* 忽略刷新失败 */ }
        }, 250);
      }
      window.__wbHass.lastError = null;
      return true;
    } catch (e) {
      window.__wbHass.lastError = String(e);
      console.warn('[wb-hass] 服务调用失败', domain, service, e);
      return false;
    }
  }

  window.__wbHass = { states: states, callService: callService, callWS: callWS, lastError: null };

  (async function init() {
    try {
      const res = await fetch(base + '/api/states', { headers: headers });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      (await res.json()).forEach((s) => { states[s.entity_id] = s; });
      window.dispatchEvent(new CustomEvent('wb-states-ready'));
    } catch (e) {
      console.warn('[wb-hass] 读取 HA 状态失败', e);
    }
    try {
      const sock = await connect();
      sock.send(JSON.stringify({ id: seq++, type: 'subscribe_events', event_type: 'state_changed' }));
    } catch (e) { /* 实时订阅失败时仍有静态状态可用 */ }
  })();
})();
