/* =============================================================
 * 首页逻辑：读 hass → 渲染导航/环境条/灯光/家中此刻/家电
 * ============================================================= */
(function () {
  const $ = s => document.querySelector(s);

  const ICON = {
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10.5V20h11v-9.5"/>',
    rooms: '<rect x="3.5" y="4" width="7" height="7" rx="1.6"/><rect x="13.5" y="4" width="7" height="7" rx="1.6"/><rect x="3.5" y="13" width="7" height="7" rx="1.6"/><rect x="13.5" y="13" width="7" height="7" rx="1.6"/>',
    devices: '<rect x="3" y="5" width="12" height="9" rx="2"/><rect x="13" y="13" width="8" height="7" rx="2"/>',
    energy: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    bulb: '<circle cx="12" cy="9" r="5"/><path d="M9.6 13.6 9 17.2h6l-.6-3.6"/><path d="M10.2 20h3.6"/>',
    power: '<path d="M12 4v7"/><path d="M6.4 7.4a7 7 0 1 0 11.2 0"/>',
    tv: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
    vacuum: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="2.2"/><path d="M9 6.2V4"/>',
    doorcam: '<path d="M5 21V4a1 1 0 0 1 1-1h9l1 18"/><circle cx="11.5" cy="9.5" r="1.6"/><path d="M14.5 5h4v6h-4z"/>',
    washer: '<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="14" r="4"/><circle cx="8" cy="6.5" r="1"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>'
  };
  function svg(name, size) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round"${size ? ` width="${size}" height="${size}"` : ''}>${ICON[name] || ICON.devices}</svg>`;
  }

  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开或跨域 iframe，继续用本地 hass */ }
    // 独立打开 /local 页面时，用 wb-hass.js 基于浏览器登录态建立的连接
    return window.__wbHass || null;
  }
  function stateOf(e) {
    const h = getHass();
    if (h && h.states[e]) return h.states[e].state;
    return DEMO[e];
  }
  function attrOf(e, k) {
    const h = getHass();
    if (h && h.states[e]) return h.states[e].attributes[k];
    const a = typeof DEMO_ATTRS !== 'undefined' ? DEMO_ATTRS[e] : null;
    return a ? a[k] : undefined;
  }
  function call(domain, svc, data) {
    const h = getHass();
    if (h) h.callService(domain, svc, data || {});
  }
  function numOf(e) {
    const v = parseFloat(stateOf(e));
    return isFinite(v) ? v : null;
  }

  /* ---------------- 导航 ---------------- */
  function renderNav() {
    const el = document.querySelector('.nav');
    el.innerHTML = NAV.map(n =>
      `<a class="${n.on ? 'on' : ''}" href="${n.href}"${n.top ? ' target="_top"' : ''}>${svg(n.icon)}${n.txt}</a>`
    ).join('');
  }

  /* ---------------- 环境条 ---------------- */
  function aqiOf(pm) {
    if (pm == null) return { t: '空气未知', c: '#b0b0b6' };
    if (pm <= 35) return { t: '空气优', c: '#38c26a' };
    if (pm <= 75) return { t: '空气良', c: '#e5a50a' };
    return { t: '污染', c: '#e0523f' };
  }
  function renderEnvBar() {
    const pm = numOf('sensor.zm1_b0f8931ee681_pm25');
    const aq = aqiOf(pm);
    let html = `<div class="aq"><i></i>${aq.t}</div>`;
    for (const it of ENV_ITEMS) {
      const v = numOf(it.e);
      if (v == null) continue;
      let txt;
      if (it.digits === 0) txt = String(Math.round(v));
      else txt = v.toFixed(it.digits).replace(/0+$/, '').replace(/\.$/, '');
      html += `<div class="item"><span class="k">${it.k}</span><span class="v">${txt}<small>${it.unit || ''}</small></span></div>`;
    }
    html += `<div class="deco">${svg('sparkle')}</div>`;
    $('#envbar').innerHTML = html;
  }

  /* ---------------- 灯光 ---------------- */
  function lightPct(e) {
    const b = attrOf(e, 'brightness');
    return b == null ? null : Math.round(b / 255 * 100);
  }
  function renderLights() {
    $('#lights').innerHTML = LIGHTS.slice(0, 6).map(l => {
      const on = stateOf(l.e) === 'on';
      const pct = lightPct(l.e);
      const ct = attrOf(l.e, 'color_temp_kelvin');
      const p = on ? (pct == null ? 100 : pct) : 0;
      return `<div class="lcard${on ? ' on' : ''}" data-e="${l.e}">
        <div class="top"><span class="ico">${svg('bulb')}</span><span class="nm">${l.n}</span></div>
        <div class="st">${on ? '已开启' : '已关闭'}</div>
        <div class="bar${on ? '' : ' empty'}"><i style="width:${p}%"></i><u style="left:${p}%"></u></div>
        <div class="barlbl"><b>${on ? (pct == null ? '100%' : pct + '%') : '—'}</b><span>${on && ct ? Math.round(ct) + ' K' : ''}</span></div>
        <button class="pw" data-pw="${l.e}">${svg('power')}</button>
      </div>`;
    }).join('');
  }

  /* ---------------- 家中此刻 ---------------- */
  function renderNow() {
    $('#now').innerHTML = NOW.map(n => {
      const s = stateOf(n.e);
      const txt = (n.map && n.map[s]) || s || '--';
      return `<div class="row">
        <span class="ico">${svg(n.icon)}</span>
        <span class="txt"><div class="t1">${n.n}</div><div class="t2">${txt}</div></span>
        <span class="ch">${svg('chevron')}</span>
      </div>`;
    }).join('');
  }

  /* ---------------- 家电 ---------------- */
  function relTime(iso) {
    if (!iso || iso === 'unavailable' || iso === 'unknown') return '—';
    const t = new Date(iso);
    if (isNaN(t)) return '—';
    const d = new Date();
    const sameDay = t.toDateString() === d.toDateString();
    const hh = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
    return sameDay ? hh : `${t.getMonth() + 1}/${t.getDate()} ${hh}`;
  }
  function renderApps() {
    $('#appGrid').innerHTML = APPS.map(a => {
      let val = '—';
      const s = stateOf(a.e);
      if (a.kind === 'number') {
        const v = numOf(a.e);
        val = v == null ? '—' : Math.round(v) + (a.unit || '');
      } else if (a.kind === 'time') {
        val = relTime(s);
      } else if (a.kind === 'media') {
        val = ({ on: '播放中', playing: '播放中', idle: '待机', paused: '已暂停', off: '已关机' })[s] || s || '—';
      } else {
        val = s || '—';
      }
      return `<div class="app">
        <span class="ch">${svg('chevron')}</span>
        <span class="ico">${svg(a.icon)}</span>
        <div class="nm">${a.n}</div>
        <div class="k">${a.k}</div>
        <div class="v">${val}</div>
        ${a.tags ? `<div class="tags">${a.tags.map(t => `<a class="tag" href="${t.href}" target="_top" style="text-decoration:none">${t.t}</a>`).join('')}</div>` : ''}
      </div>`;
    }).join('');
  }

  /* ---------------- 交互 ---------------- */
  document.addEventListener('click', e => {
    const pw = e.target.closest('[data-pw]');
    if (pw) {
      e.stopPropagation();
      call('light', 'toggle', { entity_id: pw.getAttribute('data-pw') });
      setTimeout(sync, 350);
      return;
    }
    const card = e.target.closest('.lcard[data-e]');
    if (card) {
      const eid = card.getAttribute('data-e');
      const bar = e.target.closest('.bar');
      if (bar) {
        const r = bar.getBoundingClientRect();
        const pct = Math.max(4, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100)));
        call('light', 'turn_on', { entity_id: eid, brightness_pct: pct });
        setTimeout(sync, 350);
        return;
      }
      call('light', 'toggle', { entity_id: eid });
      setTimeout(sync, 350);
    }
  });
  $('#allLights').addEventListener('click', e => {
    e.preventDefault();
    call('light', 'toggle', { entity_id: 'light.mijia_cn_group_2111912980119552000_group3_s_2_light' });
    setTimeout(sync, 400);
  });

  /* ---------------- 主循环 ---------------- */
  function sync() {
    renderEnvBar();
    renderLights();
    renderNow();
    renderApps();
  }
  renderNav();
  sync();
  setInterval(sync, 2000);

  // 通知父窗口自己的内容高度，卡片据此设置 iframe 高度
  function reportHeight() {
    const h = Math.ceil(document.body.scrollHeight);
    try { window.parent.postMessage({ type: 'wb-page-height', height: h }, '*'); } catch (e) { }
  }
  window.addEventListener('load', reportHeight);
  setTimeout(reportHeight, 60);
  setTimeout(reportHeight, 600);
  new ResizeObserver(reportHeight).observe(document.body);
})();
