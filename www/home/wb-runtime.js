/* =============================================================
 * 今日运行时长统计：对没有现成时长传感器的设备，用 HA history API
 * 统计当天处于"开/工作"状态的累计时长（小时）。
 * 结果缓存在 sessionStorage，避免每次 setInterval 都请求。
 * ============================================================= */
(function () {
  'use strict';

  const CACHE_KEY = 'wbRuntimeToday';
  const DAY_KEY = 'wbRuntimeDay';
  // 默认口径：开关 on / 播放 playing / 清扫等（音箱等在规则里单独收紧为仅 playing）
  const ON_STATES = ['on', 'playing', 'cleaning', 'returning', 'heat', 'cool', 'dry', 'fan_only'];

  // 规格归一化：字符串=默认口径；{ e, states }=自定义计入状态（如音箱仅 playing）
  function norm(spec) {
    if (typeof spec === 'string') return { e: spec, states: null };
    return { e: spec.e, states: (spec.states && spec.states.length) ? spec.states : null };
  }
  // 缓存键带口径，避免同一实体改动口径后命中旧值
  function cacheKey(item) { return item.e + '|' + (item.states ? item.states.join(',') : '*'); }

  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开 */ }
    return window.__wbHass || null;
  }

  // 解析历史序列，累计指定状态的时长（毫秒）
  function accumulate(series, dayStartMs, nowMs, states) {
    if (!series || !series.length) return 0;
    const onStates = states || ON_STATES;
    let total = 0;
    const pts = series[0];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const t = new Date(p.last_changed).getTime();
      if (!isFinite(t)) continue;
      const on = onStates.indexOf(p.state) >= 0;
      const end = (i + 1 < pts.length) ? new Date(pts[i + 1].last_changed).getTime() : nowMs;
      if (!isFinite(end) || end <= t) continue;
      if (on) total += Math.min(end, nowMs) - Math.max(t, dayStartMs);
    }
    return total;
  }

  // 统计某实体今日时长（小时），失败返回 null
  async function fetchRuntime(entityId, states) {
    const h = getHass();
    if (!h || typeof h.callApi !== 'function') return null;
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // callApi 内部已加 /api 前缀，这里不能再带 /api，否则变成 /api/api/...
    const path = 'history/period/' + dayStart.toISOString();
    const params = { filter_entity_id: entityId, skip_initial_state: false };
    try {
      const data = await h.callApi('GET', path, params);
      const ms = accumulate(data, dayStart.getTime(), now.getTime(), states);
      return ms > 0 ? ms / 3600000 : 0;
    } catch (e) {
      return null;
    }
  }

  // 批量统计（带当天缓存），specs 为实体 ID 或 { e, states }，返回 { entityId: hours }
  async function runtimes(specs) {
    const today = new Date().toDateString();
    let cache = {};
    try {
      if (sessionStorage.getItem(DAY_KEY) === today) cache = JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}');
    } catch (e) { /* 忽略 */ }
    const items = specs.map(norm);
    const need = items.filter(it => cache[cacheKey(it)] == null);
    if (need.length) {
      const values = await Promise.all(need.map(it => fetchRuntime(it.e, it.states)));
      need.forEach((it, i) => { if (values[i] != null) cache[cacheKey(it)] = values[i]; });
      try {
        sessionStorage.setItem(DAY_KEY, today);
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch (e) { /* 忽略 */ }
    }
    // 对外仍按 entityId 返回，兼容 metricsOf 用 runtimeOf 取值
    const out = {};
    items.forEach(it => { const v = cache[cacheKey(it)]; if (v != null) out[it.e] = v; });
    return out;
  }

  window.__wbRuntime = { runtimes, fetchRuntime };
})();
