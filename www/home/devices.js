/* =============================================================
 * 全部设备页逻辑：分类筛选 + 状态展示 + 点击跳详情/视图
 * ============================================================= */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);

  const ICON = {
    washer: '<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="14" r="4"/><circle cx="8" cy="6.5" r="1"/>',
    fridge: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M6 10h12"/><path d="M9 6v2M9 13v3"/>',
    ac: '<rect x="3" y="5" width="18" height="7" rx="2"/><path d="M6 16c0 1.5 2 1.5 2 3M11 16c0 1.5 2 1.5 2 3M16 16c0 1.5 2 1.5 2 3"/>',
    waterheater: '<rect x="6" y="3" width="12" height="18" rx="5"/><path d="M9 8h6"/><path d="M12 12v5"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 2-6 4-6s2 4-1 5M14 12c4 0 6 2 6 4s-4 2-5-1M12 14c0 4-2 6-4 6s-2-4 1-5M10 12c-4 0-6-2-6-4s4-2 5 1"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 17v4h10v-4"/>',
    speaker: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><circle cx="12" cy="15" r="3.5"/><circle cx="12" cy="7" r="1.2"/>',
    bath: '<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M7 12V6a2 2 0 0 1 4 0"/>',
    computer: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    vacuum: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="2.2"/><path d="M9 6.2V4"/>',
    tv: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
    bulb: '<circle cx="12" cy="9" r="5"/><path d="M9.6 13.6 9 17.2h6l-.6-3.6"/><path d="M10.2 20h3.6"/>',
    curtain: '<path d="M4 3h16"/><path d="M6 3c0 8-2 12-3 18M18 3c0 8 2 12 3 18"/><path d="M10 3c0 8-1 13-2 18M14 3c0 8 1 13 2 18"/>',
    valve: '<circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
    camera: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M8 6l1-2h6l1 2"/>',
    hood: '<path d="M3 6h18l-2 5H5z"/><path d="M12 11v6"/><path d="M8 20c0-1.5 4-1.5 4 0M12 20c0-1.5 4-1.5 4 0"/>',
    kettle: '<path d="M6 8h10l-1 12H7z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    microwave: '<rect x="3" y="5" width="18" height="13" rx="2"/><rect x="5" y="7" width="10" height="9" rx="1"/><path d="M17 8v2M17 12v2"/>',
    dishwasher: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><circle cx="12" cy="14" r="4"/><path d="M7 5.5h.01"/>',
    oven: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="6" y="7" width="12" height="10" rx="1"/><path d="M6 5h.01M9 5h.01"/>',
    cooktop: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5"/><path d="M8 5v1M16 5v1"/>',
    heater: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8c0 1.5 2 1.5 2 3M12 8c0 1.5 2 1.5 2 3M16 8c0 1.5 0 3 0 3M8 14c0 1.5 2 1.5 2 3M12 14c0 1.5 2 1.5 2 3"/>',
    bed: '<path d="M3 18v-7h18v7"/><path d="M3 11V7h8v4"/><path d="M3 18v2M21 18v2"/><path d="M11 11h10v3"/>',
    outlet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 9v2M15 9v2"/><circle cx="12" cy="15" r="1"/>',
    pump: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M10 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/>',
    mosquito: '<circle cx="12" cy="9" r="4"/><path d="M12 5V3M9 6 7 4M15 6l2-2"/><path d="M8 14v4M16 14v4M8 18h8"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1"/>',
    // 服务类图标：NAS 主机用塔式机箱，Docker 用集装箱
    nas: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><circle cx="12" cy="7" r="1.2"/><path d="M8 11h8M8 14h8M8 17h5"/>',
    docker: '<rect x="3" y="12" width="4" height="4"/><rect x="8" y="12" width="4" height="4"/><rect x="13" y="12" width="4" height="4"/><rect x="18" y="12" width="3" height="4"/><rect x="8" y="7" width="4" height="4"/><path d="M3 18h18l-1.5 2H4.5z"/>',
    vm: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M7 8h4M7 11h8"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>'
  };
  function svg(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ICON.computer}</svg>`;
  }
  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开 */ }
    return window.__wbHass || null;
  }
  function stateOf(e) {
    const h = getHass();
    if (h && h.states[e]) return h.states[e].state;
    return DEMO_DEVICES[e];
  }
  function numOf(e) {
    const v = parseFloat(stateOf(e));
    return isFinite(v) ? v : null;
  }

  const STATE_TEXT = {
    on: '运行中', off: '已关闭', idle: '待机', paused: '已暂停', playing: '播放中',
    docked: '充电中', cleaning: '清扫中', returning: '回充中',
    gas: '燃气加热中', heat: '制热中', cool: '制冷中', dry: '除湿中', fan_only: '送风中',
    open: '已打开', closed: '已关闭', opening: '开启中', closing: '关闭中',
    streaming: '画面正常', unknown: '未知', unavailable: '不可用',
    offline: '离线', online: '在线'
  };
  function valueOf(d) {
    const s = stateOf(d.e);
    if (s == null || s === 'unavailable' || s === 'unknown') return '—';
    if (d.kind === 'number') {
      const v = numOf(d.e);
      return v == null ? '—' : (Number.isInteger(v) ? v : v.toFixed(1)) + (d.unit || '');
    }
    if (d.kind === 'text' && s.indexOf('T') > 0) {
      // 事件时间：显示时分
      const dt = new Date(s);
      if (!isNaN(dt)) return String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
    }
    return STATE_TEXT[s] || s;
  }
  function isOn(d) {
    const s = stateOf(d.e);
    return ['on', 'playing', 'cleaning', 'open', 'streaming', 'gas', 'heat', 'cool'].indexOf(s) >= 0;
  }

  // 首页「全部设备（N）」点击后经 sessionStorage 传来意图，默认落到"工作中"分类
  let wantWorking = /[?&]working=1/.test(location.search);
  try {
    if (sessionStorage.getItem('wbDevicesWorking') === '1') { wantWorking = true; sessionStorage.removeItem('wbDevicesWorking'); }
  } catch (e) { }
  let activeCat = wantWorking ? '工作中' : '全部';

  function renderChips() {
    $('#chips').innerHTML = DEVICE_CATS.map(c =>
      `<button class="chip${c === activeCat ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('');
  }
  function renderGroups() {
    let groups;
    if (activeCat === '工作中') {
      // 与首页「家中此刻」完全同口径：只看家电/影音范围内正在运转的设备
      const scope = window.__wbWorkScope || [];
      const items = [];
      DEVICE_GROUPS.forEach(g => {
        if (scope.indexOf(g.cat) < 0) return;
        g.items.forEach(d => {
          if (window.__wbIsWorking && window.__wbIsWorking(stateOf(d.e), d.kind)) items.push(d);
        });
      });
      groups = items.length ? [{ cat: '工作中', title: '正在工作中', items: items }] : [];
    } else {
      groups = DEVICE_GROUPS.filter(g => activeCat === '全部' || g.cat === activeCat);
    }
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    $('#count').textContent = activeCat === '工作中' ? total + ' 个工作中的设备' : total + ' 个设备';
    $('#groups').innerHTML = groups.map(g => {
      const cards = g.items.map(d =>
        `<div class="dcard${isOn(d) ? ' on' : ''}" data-e="${d.e}"${d.view ? ` data-view="${d.view}"` : ''} title="查看 ${d.n}">
          <span class="ch">${svg('chevron')}</span>
          <span class="ico">${svg(d.icon)}</span>
          <div class="nm">${d.n}</div>
          <div class="k">${d.k}</div>
          <div class="v">${valueOf(d)}</div>
        </div>`).join('');
      return `<section class="group"><h2>${g.title}<em>${g.items.length} 个</em></h2><div class="devs">${cards}</div></section>`;
    }).join('');
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#back')) {
      e.preventDefault();
      if (window.__wbUI) window.__wbUI.go('/lovelace/home');
      else location.href = '/lovelace/home';
      return;
    }
    const chip = e.target.closest('.chip[data-cat]');
    if (chip) { activeCat = chip.getAttribute('data-cat'); renderChips(); renderGroups(); return; }
    const card = e.target.closest('.dcard[data-e]');
    if (card && window.__wbUI) {
      const view = card.getAttribute('data-view');
      if (view) window.__wbUI.go(view);
      else window.__wbUI.openInfo(card.getAttribute('data-e'));
    }
  });

  renderChips();
  renderGroups();
  setInterval(renderGroups, 4000);
})();
