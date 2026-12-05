/* =============================================================
 * 今日运行时长统计：对没有现成时长传感器的设备，用 HA history API
 * 统计当天处于"开/工作"状态的累计时长（小时）。
 * 结果缓存在 sessionStorage，避免每次 setInterval 都请求。
 * ============================================================= */
(function () {
  'use strict';

  const CACHE_KEY = 'wbRuntimeToday';
  const DAY_KEY = 'wbRuntimeDay';
  const ON_STATES = ['on', 'playing', 'cleaning', 'returning', 'heat', 'cool', 'dry', 'fan_only'];

  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开 */ }
    return window.__wbHass || null;
  }

  // 解析历史序列，累计 ON 状态的时长（毫秒）
  function accumulate(series, dayStartMs, nowMs) {
    if (!series || !series.length) return 0;
    let total = 0;
    const pts = series[0];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const t = new Date(p.last_changed).getTime();
      if (!isFinite(t)) continue;
      const on = ON_STATES.indexOf(p.state) >= 0;
      const end = (i + 1 < pts.length) ? new Date(pts[i + 1].last_changed).getTime() : nowMs;
      if (!isFinite(end) || end <= t) continue;
      if (on) total += Math.min(end, nowMs) - Math.max(t, dayStartMs);
    }
    return total;
  }

  // 统计某实体今日运行时长（小时），失败返回 null
  async function fetchRuntime(entityId) {
    const h = getHass();
    if (!h || typeof h.callApi !== 'function') return null;
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // callApi 内部已加 /api 前缀，这里不能再带 /api，否则变成 /api/api/...
    const path = 'history/period/' + dayStart.toISOString();
    const params = { filter_entity_id: entityId, skip_initial_state: false };
    try {
      const data = await h.callApi('GET', path, params);
      const ms = accumulate(data, dayStart.getTime(), now.getTime());
      return ms > 0 ? ms / 3600000 : 0;
    } catch (e) {
      return null;
    }
  }

  // 批量统计多个实体（带当天缓存），返回 { entityId: hours }
  async function runtimes(entityIds) {
    const today = new Date().toDateString();
    let cache = {};
    try {
      if (sessionStorage.getItem(DAY_KEY) === today) cache = JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}');
    } catch (e) { /* 忽略 */ }
    const need = entityIds.filter(e => cache[e] == null);
    if (need.length) {
      const values = await Promise.all(need.map(fetchRuntime));
      need.forEach((e, i) => { if (values[i] != null) cache[e] = values[i]; });
      try {
        sessionStorage.setItem(DAY_KEY, today);
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch (e) { /* 忽略 */ }
    }
    return cache;
  }

  window.__wbRuntime = { runtimes, fetchRuntime };
})();
