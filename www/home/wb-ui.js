/* =============================================================
 * wb-ui：三页共用的轻量交互层
 *  - 打开 HA 设备详情（嵌入 HA 用原生弹窗；独立打开用本地浮层）
 *  - 轻提示 toast
 *  - 页面跳转（统一 target=_top，避免卡在 iframe 内）
 * 所有能力都基于已有的 hass 连接，不额外请求凭证。
 * ============================================================= */
(function () {
  'use strict';
  if (window.__wbUI) return;

  /* ---------------- 取 hass（与三个 app.js 保持同一优先级） ---------------- */
  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return { hass: el.hass, root: el };
    } catch (e) { /* 独立打开或跨域 iframe */ }
    return { hass: window.__wbHass || null, root: null };
  }

  /* ---------------- 轻提示 ---------------- */
  let toastEl = null, toastTimer = null;
  function toast(text) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'wb-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  /* ---------------- 打开实体详情 ---------------- */
  function openInfo(entityId) {
    if (!entityId) return;
    const { hass, root } = getHass();
    const nameOf = (s) => (s && s.attributes && s.attributes.friendly_name) || entityId;
    // 嵌在 HA 里：交给原生 more-info 弹窗，体验与官方卡片一致
    if (root) {
      root.dispatchEvent(new CustomEvent('hass-more-info', {
        detail: { entityId: entityId }, bubbles: true, composed: true
      }));
      return;
    }
    // 独立打开：本地浮层显示状态与主要属性
    const st = hass && hass.states && hass.states[entityId];
    let box = document.getElementById('wbInfo');
    if (!box) {
      box = document.createElement('div');
      box.id = 'wbInfo';
      box.innerHTML = '<div class="wb-panel"><button class="wb-x">✕</button><h3></h3><div class="wb-body"></div></div>';
      document.body.appendChild(box);
      box.addEventListener('click', e => {
        if (e.target === box || e.target.closest('.wb-x')) box.classList.remove('on');
      });
    }
    box.querySelector('h3').textContent = st ? nameOf(st) : entityId;
    const rows = [];
    if (st) {
      rows.push(['状态', st.state]);
      const a = st.attributes || {};
      const keys = ['unit_of_measurement', 'device_class', 'brightness', 'color_temp_kelvin',
        'current_temperature', 'temperature', 'temperature_unit', 'current_position',
        'media_title', 'media_artist', 'options', 'icon'];
      for (const k of keys) if (a[k] != null) rows.push([k, String(a[k])]);
      if (st.last_changed) rows.push(['更新时间', new Date(st.last_changed).toLocaleString('zh-CN')]);
    } else {
      rows.push(['实体', entityId]);
      rows.push(['提示', '状态尚未就绪，请稍后再试']);
    }
    box.querySelector('.wb-body').innerHTML = rows.map(r =>
      `<div class="wb-row"><span>${escapeHtml(r[0])}</span><b>${escapeHtml(r[1])}</b></div>`).join('');
    box.classList.add('on');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------------- 跳转（跳出 iframe） ---------------- */
  function go(path) {
    if (!path) return;
    try { window.top.location.href = path; } catch (e) { location.href = path; }
  }

  /* ---------------- 样式 ---------------- */
  const style = document.createElement('style');
  style.textContent = `
    .wb-toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,10px);z-index:9999;
      background:rgba(28,30,36,.92);color:#fff;padding:8px 15px;border-radius:10px;font-size:12.5px;
      opacity:0;transition:.2s;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.18)}
    .wb-toast.on{opacity:1;transform:translate(-50%,0)}
    #wbInfo{position:fixed;inset:0;z-index:9998;background:rgba(20,22,28,.28);display:none;
      align-items:center;justify-content:center;padding:20px}
    #wbInfo.on{display:flex}
    #wbInfo .wb-panel{position:relative;background:#fff;border-radius:16px;width:min(420px,94vw);
      padding:18px 20px;box-shadow:0 18px 50px rgba(0,0,0,.22)}
    #wbInfo .wb-x{position:absolute;right:12px;top:12px;border:0;background:#f2f2f5;color:#777;
      width:26px;height:26px;border-radius:50%;cursor:pointer;font-size:13px}
    #wbInfo h3{margin:0 0 12px;font-size:17px;font-weight:700}
    #wbInfo .wb-row{display:flex;justify-content:space-between;gap:12px;padding:7px 0;
      border-top:1px solid #f0f0f3;font-size:12.5px;color:#888}
    #wbInfo .wb-row b{color:#333;font-weight:600;max-width:65%;text-align:right;word-break:break-all}
  `;
  document.head.appendChild(style);

  window.__wbUI = { toast: toast, openInfo: openInfo, go: go, getHass: getHass };
})();
