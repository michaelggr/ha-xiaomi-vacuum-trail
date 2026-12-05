/* =============================================================
 * 全部灯光页逻辑：按房间渲染灯光卡，支持开关 / 亮度拖动 / 详情
 * ============================================================= */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ICON_BULB = '<circle cx="12" cy="9" r="5"/><path d="M9.6 13.6 9 17.2h6l-.6-3.6"/><path d="M10.2 20h3.6"/>';

  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开，走本地连接 */ }
    return window.__wbHass || null;
  }
  function stateOf(e) {
    const h = getHass();
    if (h && h.states[e]) return h.states[e].state;
    return DEMO_LIGHTS[e];
  }
  function attrOf(e, k) {
    const h = getHass();
    if (h && h.states[e]) return h.states[e].attributes[k];
    const a = DEMO_LIGHT_ATTRS[e];
    return a ? a[k] : undefined;
  }
  function call(domain, svc, data) {
    const h = getHass();
    if (h) h.callService(domain, svc, data || {});
  }
  function svg(path) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  }
  function pctOf(e) {
    const b = attrOf(e, 'brightness');
    return b == null ? null : Math.round(b / 255 * 100);
  }

  // 扁平化所有灯，便于统计与批量开关
  const ALL = LIGHT_GROUPS.reduce((acc, g) => acc.concat(g.items), []);

  function render() {
    let onCount = 0;
    $('#groups').innerHTML = LIGHT_GROUPS.map(g => {
      const cards = g.items.map(l => {
        const on = stateOf(l.e) === 'on';
        if (on) onCount++;
        const pct = pctOf(l.e);
        const p = on ? (pct == null ? 100 : pct) : 0;
        const ct = attrOf(l.e, 'color_temp_kelvin');
        return `<div class="lcard${on ? ' on' : ''}" data-e="${l.e}">
          <div class="top"><span class="ico">${svg(ICON_BULB)}</span><span class="nm">${l.n}</span></div>
          <div class="st">${on ? '已开启' : '已关闭'}</div>
          <div class="slider" data-slider="${l.e}"><i style="width:${p}%"></i><u style="left:${p}%"></u></div>
          <div class="lbl"><b>${on ? (pct == null ? '100%' : pct + '%') : '—'}</b><span>${on && ct ? Math.round(ct) + ' K' : ''}</span></div>
          <button class="sw" data-sw="${l.e}" aria-label="开关"></button>
        </div>`;
      }).join('');
      const onN = g.items.filter(l => stateOf(l.e) === 'on').length;
      return `<section class="group"><h2>${g.room}<em>${onN}/${g.items.length} 亮</em></h2><div class="lights">${cards}</div></section>`;
    }).join('');
    $('#count').textContent = onCount + ' 盏亮着';
    const masterOn = stateOf(MASTER_LIGHT) === 'on';
    $('#master').classList.toggle('on', masterOn);
    $('#masterSub').textContent = masterOn ? '全屋灯组已开启 · 点击可整体关闭' : '一键控制所有照明灯';
  }

  // 亮度拖动：pointer 兼容点击与拖拽
  let drag = null;
  function setBright(eid, slider, clientX) {
    const r = slider.getBoundingClientRect();
    const pct = Math.max(4, Math.min(100, Math.round((clientX - r.left) / r.width * 100)));
    call('light', 'turn_on', { entity_id: eid, brightness_pct: pct });
    slider.querySelector('i').style.width = pct + '%';
    slider.querySelector('u').style.left = pct + '%';
    const lbl = slider.nextElementSibling.querySelector('b');
    if (lbl) lbl.textContent = pct + '%';
  }
  document.addEventListener('pointerdown', e => {
    const s = e.target.closest('.slider[data-slider]');
    if (!s) return;
    drag = s;
    setBright(s.getAttribute('data-slider'), s, e.clientX);
  });
  document.addEventListener('pointermove', e => {
    if (drag) setBright(drag.getAttribute('data-slider'), drag, e.clientX);
  });
  document.addEventListener('pointerup', () => {
    if (!drag) return;
    drag = null;
    setTimeout(render, 350);
  });

  document.addEventListener('click', e => {
    // 返回首页
    if (e.target.closest('#back')) {
      e.preventDefault();
      if (window.__wbUI) window.__wbUI.go('/lovelace/home');
      else location.href = '/lovelace/home';
      return;
    }
    // 全屋总控：全部开 / 全部关
    const act = e.target.closest('.master .acts button');
    if (act) {
      const turnOn = act.getAttribute('data-act') === 'on';
      ALL.forEach(l => call('light', turnOn ? 'turn_on' : 'turn_off', { entity_id: l.e }));
      if (window.__wbUI) window.__wbUI.toast(turnOn ? '已开启全部灯光' : '已关闭全部灯光');
      setTimeout(render, 400);
      return;
    }
    const sw = e.target.closest('[data-sw]');
    if (sw) {
      e.stopPropagation();
      call('light', 'toggle', { entity_id: sw.getAttribute('data-sw') });
      setTimeout(render, 350);
      return;
    }
    const card = e.target.closest('.lcard[data-e]');
    if (card && !e.target.closest('.slider')) {
      // 卡片空白处：打开设备详情
      if (window.__wbUI) window.__wbUI.openInfo(card.getAttribute('data-e'));
    }
  });

  render();
  setInterval(render, 3000);
})();
