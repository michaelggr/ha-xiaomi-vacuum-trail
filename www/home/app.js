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
    fridge: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M6 10h12"/><path d="M9 6v2M9 13v3"/>',
    ac: '<rect x="3" y="5" width="18" height="7" rx="2"/><path d="M6 16c0 1.5 2 1.5 2 3M11 16c0 1.5 2 1.5 2 3M16 16c0 1.5 2 1.5 2 3"/>',
    waterheater: '<rect x="6" y="3" width="12" height="18" rx="5"/><path d="M9 8h6"/><path d="M12 12v5"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 2-6 4-6s2 4-1 5M14 12c4 0 6 2 6 4s-4 2-5-1M12 14c0 4-2 6-4 6s-2-4 1-5M10 12c-4 0-6-2-6-4s4-2 5 1"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 17v4h10v-4"/><path d="M7 13h.01"/>',
    speaker: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><circle cx="12" cy="15" r="3.5"/><circle cx="12" cy="7" r="1.2"/>',
    bath: '<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M7 12V6a2 2 0 0 1 4 0"/><path d="M6 19l-1 2M18 19l1 2"/>',
    computer: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    hood: '<path d="M3 6h18l-2 5H5z"/><path d="M12 11v6"/><path d="M8 20c0-1.5 4-1.5 4 0M12 20c0-1.5 4-1.5 4 0"/>',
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
    // 独立打开时先用首页兜底值，再用设备页清单里的兜底值
    if (DEMO[e] != null) return DEMO[e];
    return typeof DEMO_DEVICES !== 'undefined' ? DEMO_DEVICES[e] : undefined;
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
    el.innerHTML = NAV.map((n, i) =>
      `<a class="${n.on ? 'on' : ''}" data-nav="${i}" href="${n.href}"${n.top ? ' target="_top"' : ''}>${svg(n.icon)}${n.txt}</a>`
    ).join('');
  }
  // 站内锚点：切换高亮并平滑滚动；跨视图导航交给 href + target=_top
  document.addEventListener('click', e => {
    const a = e.target.closest('.nav a[data-nav]');
    if (!a) return;
    document.querySelectorAll('.nav a').forEach(x => x.classList.toggle('on', x === a));
    const href = a.getAttribute('href');
    if (href && href.charAt(0) === '#') {
      const target = document.querySelector(href);
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  });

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
      html += `<div class="item" data-e="${it.e}" title="查看 ${it.k} 详情"><span class="k">${it.k}</span><span class="v">${txt}<small>${it.unit || ''}</small></span></div>`;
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

  /* ---------------- 家中此刻：只显示正在工作中的设备 ---------------- */
  // 复用共享模块的筛选（规则见 work-rules.js：功率阈值/火焰/开关/状态）
  function workingDevices() {
    if (!window.__wbWorkingDevices) return [];
    return window.__wbWorkingDevices(stateOf);
  }
  // 指标数值格式化：保留配置的小数位，去掉多余的 0
  function fmtMetric(m) {
    const v = parseFloat(m.v);
    if (!isFinite(v)) return '—';
    const digits = m.digits == null ? 0 : m.digits;
    return v.toFixed(digits).replace(/\.0+$/, '') + (m.unit || '');
  }
  // 今日运行时长缓存（由 wb-runtime.js 用 history 统计）
  let runtimeCache = {};
  // 卡片副标题：优先展示运行时长/功率/水温等指标，否则退回状态文案
  function nowSubText(d) {
    const metrics = window.__wbMetricsOf ? window.__wbMetricsOf(d, stateOf, runtimeCache) : [];
    const parts = metrics.map(m => m.k + ' ' + fmtMetric(m));
    return parts.length ? parts.join(' · ') : appValue(d);
  }
  // 异步刷新今日运行时长（统计工作中设备对应的开关/媒体实体）
  function refreshRuntime() {
    if (!window.__wbRuntime || typeof WORK_RULES === 'undefined') return;
    const specs = [];
    Object.keys(WORK_RULES).forEach(e => {
      const r = WORK_RULES[e];
      if (!r.runtimeOf) return;
      // 音箱等规则可用 runtimeStates 收紧口径（如仅 playing），其余用默认口径
      const spec = { e: r.runtimeOf, states: r.runtimeStates || null };
      if (!specs.some(s => s.e === spec.e && String(s.states) === String(spec.states))) specs.push(spec);
    });
    if (!specs.length) return;
    window.__wbRuntime.runtimes(specs).then(cache => {
      const changed = JSON.stringify(cache) !== JSON.stringify(runtimeCache);
      runtimeCache = cache || {};
      if (changed) renderNow(); // 统计完成且值有变化时重绘
    }).catch(() => { });
  }
  function renderNow() {
    const list = workingDevices();
    // 「全部设备（N）」角标与列表数量保持一致
    const badge = $('#nowCount');
    if (badge) badge.textContent = '（' + list.length + '）';
    if (!list.length) {
      $('#now').innerHTML = '<div class="row empty">当前没有正在工作的设备</div>';
      return;
    }
    $('#now').innerHTML = list.map(d => {
      return `<div class="row" data-e="${d.e}" title="查看 ${d.n} 详情">
        <span class="ico">${svg(d.icon)}</span>
        <span class="txt"><div class="t1">${d.n}</div><div class="t2">${nowSubText(d)}</div></span>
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
  // 家电状态文案：按设备类型映射，避免把英文 state 直接显示给用户
  const STATE_TEXT = {
    on: '运行中', off: '已关闭', idle: '待机', paused: '已暂停', playing: '播放中',
    docked: '充电中', cleaning: '清扫中', returning: '回充中',
    gas: '燃气加热中', heat: '制热中', cool: '制冷中', dry: '除湿中', fan_only: '送风中',
    online: '在线', offline: '离线', unknown: '未知', unavailable: '不可用'
  };
  function appValue(a) {
    const s = stateOf(a.e);
    if (s == null || s === 'unavailable' || s === 'unknown') return '—';
    if (a.kind === 'number') {
      const v = numOf(a.e);
      return v == null ? '—' : (Number.isInteger(v) ? v : v.toFixed(1)) + (a.unit || '');
    }
    if (a.kind === 'climate' || a.kind === 'onoff') return STATE_TEXT[s] || s;
    if (a.kind === 'media') return STATE_TEXT[s] || s;
    if (a.kind === 'vacuum') return STATE_TEXT[s] || s;
    // text：洗衣机/打印机等中文状态直接用原值
    return s;
  }
  // 参考图里的家电卡底部有小指标；统一从真实实体取值，缺失时显示 —
  function tagText(t) {
    if (t.type === 'vacArea') {
      // 清扫记录 state 有 255 字截断，但前面几条含面积的 label 完整；取最大面积与扫地机页一致
      const s = stateOf('sensor.xiaomi_cn_1215046992_qv41cn_clean_record_p_10_3') || '';
      const areas = [...s.matchAll(/"label":"\d+_(\d+)_\d+_\d+_\d+"/g)].map(m => Number(m[1]));
      const area = Math.max(0, ...areas);
      return area ? (area / 1000).toFixed(1) + ' m²' : '—';
    }
    const v = numOf(t.e);
    if (v == null) return '—';
    const digits = t.digits == null ? 0 : t.digits;
    return v.toFixed(digits) + (t.unit || '');
  }
  function appCard(a) {
    const tags = (a.tags || []).map(t => `<span class="tag">${t.k} ${tagText(t)}</span>`).join('');
    return `<div class="app" data-e="${a.e}"${a.view ? ` data-view="${a.view}"` : ''} title="查看 ${a.n}">
      <span class="ch">${svg('chevron')}</span>
      <span class="ico">${svg(a.icon)}</span>
      <div class="nm">${a.n}</div>
      <div class="k">${a.k}</div>
      <div class="v">${appValue(a)}</div>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
    </div>`;
  }
  function renderApps() {
    $('#appGrid').innerHTML = APPS.map(appCard).join('');
  }

  /* ---------------- 交互 ---------------- */
  let dragBar = null;     // 当前拖拽的亮度条；记住元素本身，拖出范围也能继续调光
  function setBrightness(eid, bar, clientX) {
    const r = bar.getBoundingClientRect();
    const pct = Math.max(4, Math.min(100, Math.round((clientX - r.left) / r.width * 100)));
    call('light', 'turn_on', { entity_id: eid, brightness_pct: pct });
    bar.querySelector('i').style.width = pct + '%';
    bar.querySelector('u').style.left = pct + '%';
  }
  document.addEventListener('pointerdown', e => {
    const bar = e.target.closest('.lcard .bar');
    if (!bar) return;
    dragBar = bar;
    setBrightness(bar.closest('.lcard').getAttribute('data-e'), bar, e.clientX);
  });
  document.addEventListener('pointermove', e => {
    if (dragBar) setBrightness(dragBar.closest('.lcard').getAttribute('data-e'), dragBar, e.clientX);
  });
  document.addEventListener('pointerup', () => {
    if (!dragBar) return;
    dragBar = null;
    setTimeout(sync, 350);
  });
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
      const bar = e.target.closest('.bar');
      if (bar) {
        // 同时兼容点击与拖拽：pointer 已处理时 dragBar 非空，跳过避免重复调用
        if (!dragBar) setBrightness(card.getAttribute('data-e'), bar, e.clientX);
        return;
      }
      const eid = card.getAttribute('data-e');
      call('light', 'toggle', { entity_id: eid });
      setTimeout(sync, 350);
      return;
    }
    // 环境条 / 家中此刻 / 家电卡：打开对应设备详情（扫地机卡直达视图）
    const env = e.target.closest('.envbar .item[data-e]');
    if (env) { window.__wbUI && window.__wbUI.openInfo(env.getAttribute('data-e')); return; }
    const row = e.target.closest('.now .row[data-e]');
    if (row) { window.__wbUI && window.__wbUI.openInfo(row.getAttribute('data-e')); return; }
    const app = e.target.closest('.app[data-e]');
    if (app && !e.target.closest('a.tag')) {
      const view = app.getAttribute('data-view');
      if (view && window.__wbUI) window.__wbUI.go(view);
      else if (window.__wbUI) window.__wbUI.openInfo(app.getAttribute('data-e'));
      return;
    }
  });
  // 全部灯光 / 全部设备：跳转到独立控制页（跳出 iframe）
  $('#allLights').addEventListener('click', e => {
    e.preventDefault();
    if (window.__wbUI) window.__wbUI.go('/lovelace/all-lights');
    else location.href = '/lovelace/all-lights';
  });
  $('#allDevices').addEventListener('click', e => {
    e.preventDefault();
    // 告诉设备页默认选中"工作中"分类；iframe 内通过 location.search 读取
    try { sessionStorage.setItem('wbDevicesWorking', '1'); } catch (err) { }
    if (window.__wbUI) window.__wbUI.go('/lovelace/all-devices');
    else location.href = '/lovelace/all-devices';
  });
  // 展开全部：显示家电主清单里除常用 4 个外的其余家电，再点收起
  let appsExpanded = false;
  $('#allApps').addEventListener('click', e => {
    e.preventDefault();
    appsExpanded = !appsExpanded;
    const link = e.currentTarget;
    link.childNodes[0].nodeValue = appsExpanded ? '收起 ' : '展开全部 ';
    const extra = $('#appGridExtra');
    if (extra) extra.remove();
    if (appsExpanded) {
      const rest = APPLIANCES.slice(APPS.length);
      const box = document.createElement('div');
      box.id = 'appGridExtra';
      box.className = 'apps';
      box.style.marginTop = '10px';
      box.innerHTML = rest.map(appCard).join('');
      $('#appGrid').parentNode.insertBefore(box, $('#appGrid').nextSibling);
    }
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
  // 今日运行时长：首次 + 每 30 秒异步刷新（内部有当天缓存）
  refreshRuntime();
  setInterval(refreshRuntime, 30000);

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
