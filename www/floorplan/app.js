/* =============================================================
 * 户型页逻辑：取 hass 状态 → 驱动 3D 暖光 + 底部条 + 房间面板
 * 嵌入 HA 时从父窗口拿 hass；独立打开时进入 demo 模式
 * ============================================================= */
(function () {
  const $ = s => document.querySelector(s);
  const ROOM_ORDER = ['living', 'dining', 'master_bed', 'second_bed', 'north_bed',
    'kitchen', 'bath1', 'bath1_dry', 'bath2', 'corridor', 'entry', 'south_balcony', 'north_balcony'];
  const ROOM_BY_ID = {};
  const FLOOR_TXT = { wood: '木地板', wood2: '木地板', tile: '瓷砖', bath: '瓷砖', balcony: '阳台砖' };
  ROOMS.forEach(r => { ROOM_BY_ID[r.id] = r; });

  /* ---------------- 图标 ---------------- */
  const ICONS = {
    sofa: '<path d="M4 13V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M3 13h18v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M6 13v-2h12v2"/>',
    bed: '<path d="M3 18v-6h18v6"/><path d="M3 12V7"/><path d="M21 18v-6"/><path d="M6 12V9h5v3"/>',
    'table-chair': '<path d="M4 10h16"/><path d="M6 10V6"/><path d="M18 10V6"/><path d="M7 21v-4"/><path d="M17 21v-4"/>',
    stove: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.6"/><circle cx="15" cy="9" r="1.6"/><path d="M9 15h6"/>',
    shower: '<path d="M12 3v4"/><path d="M8 7h8l-2.5 5h-3z"/><path d="M7 19c1.5-1.5 3-1.5 4.5 0"/><path d="M13 19c1.5-1.5 3-1.5 4.5 0"/>',
    mirror: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M9 20h6"/><path d="M12 17v3"/>',
    door: '<path d="M5 21V4a1 1 0 0 1 1-1h12v18"/><path d="M18 21H5"/><circle cx="14.5" cy="12" r="1"/>',
    hallway: '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>',
    balcony: '<path d="M4 21V8h16v13"/><path d="M4 13h16"/><path d="M8 8V4"/><path d="M16 8V4"/>',
    light: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
    climate: '<rect x="3" y="4" width="18" height="9" rx="2"/><path d="M7 17c0 1.5-1 2-1 3"/><path d="M12 17c0 1.5-1 2-1 3"/><path d="M17 17c0 1.5-1 2-1 3"/>',
    cover: '<path d="M4 4h16"/><path d="M4 4v9c0 4 3 7 8 7s8-3 8-7V4"/><path d="M12 4v16"/>',
    media: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-3 1-6 3-6s2 4-1 6"/><path d="M14 12c3 0 6 1 6 3s-4 2-6-1"/><path d="M12 14c0 3-1 6-3 6s-2-4 1-6"/>',
    vacuum: '<circle cx="12" cy="13" r="7"/><path d="M9 6.5V4"/><circle cx="12" cy="13" r="2"/>',
    water: '<path d="M12 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z"/>',
    devices: '<rect x="4" y="4" width="10" height="10" rx="2"/><rect x="12" y="12" width="8" height="8" rx="2"/>',
    battery: '<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2"/>'
  };
  function icon(name, size) {
    const p = ICONS[name] || ICONS.devices;
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round"${size ? ` width="${size}" height="${size}"` : ''}>${p}</svg>`;
  }
  const DEV_ICON = { light: 'light', climate: 'climate', cover: 'cover', media: 'media', fan: 'fan', vacuum: 'vacuum', water: 'water' };

  /* ---------------- hass 取数 ---------------- */
  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开或跨域 iframe，继续用本地 hass */ }
    // 独立打开 /local 页面时，用 wb-hass.js 基于浏览器登录态建立的连接
    return window.__wbHass || null;
  }

  /* demo 模式的数据，仅用于本地预览/截图 */
  const DEMO = {
    'sensor.zm1_b0f8931ee681_temperature': '20.1',
    'sensor.zm1_b0f8931ee681_humidity': '81.5',
    'sensor.zm1_b0f8931ee681_pm25': '33',
    'sensor.zm1_b0f8931ee681_hcho': '0.05',
    'sensor.sixwgh_cn_blt_3_1pnstkbnscc00_v1_temperature_p_2_1001': '25.5',
    'sensor.ainice_cn_919824629_bt_occupancy_status_p_2_1': '3个成员在线',
    'vacuum.xiaomi_cn_1215046992_qv41cn': 'docked',
    'sensor.xiaomi_cn_1215046992_qv41cn_battery_level_p_3_1': '100',
    'sensor.xiaomi_cn_1215046992_qv41cn_charging_state_p_3_2': 'Charging',
    'light.jdjz_cn_2108814194_e1l96_s_2_light': 'off',
    'light.jdjz_cn_2108816722_e1prow_s_2_light': 'off',
    'light.jdjz_cn_2108877683_e1prow_s_2_light': 'on',
    'light.jdjz_cn_2108877860_e1prow_s_2_light': 'off',
    'light.yeelink_cn_1208093606_mbulb3_s_2': 'off',
    'light.linp_cn_2171318878_lp2bc_s_2_light': 'on',
    'light.mijia_cn_group_2080592637245546496_group3_s_2_light': 'off',
    'light.wiing_cn_1186897456_dmsswd_s_2_light': 'off',
    'light.linp_cn_2104679000_ld6bcw_s_2_light': 'on',
    'sensor.xiaomi_cn_1215046992_qv41cn_room_information_p_2_16':
      '{"rooms":[{"id":4,"name":"主卧"},{"id":6,"name":"公卫"},{"id":7,"name":"走廊"},{"id":8,"name":"主卫"},{"id":9,"name":"厨房"},{"id":11,"name":"北卧"},{"id":15,"name":"南阳台"},{"id":16,"name":"客厅"},{"id":17,"name":"餐厅"},{"id":18,"name":"北阳台"}],"map_uid":2}',
    'sensor.xiaomi_cn_1215046992_qv41cn_map_carpet_info_p_23_3':
      '[{"id":0,"rid":"8","key":6000},{"id":1,"rid":"4","key":6000},{"id":2,"rid":"8","key":6000},{"id":3,"rid":"16","key":6000},{"id":4,"rid":"7","key":6000}]'
  };
  const DEMO_ATTRS = {
    'light.jdjz_cn_2108877683_e1prow_s_2_light': { brightness: 216, color_temp_kelvin: 3000 },
    'light.linp_cn_2171318878_lp2bc_s_2_light': { brightness: 255 },
    'light.linp_cn_2104679000_ld6bcw_s_2_light': { brightness: 140 }
  };
  let demo = false;

  function stateOf(eid) {
    const h = getHass();
    if (h && h.states[eid]) return h.states[eid].state;
    if (eid in DEMO) return DEMO[eid];
    return undefined;
  }
  function attrOf(eid, key) {
    const h = getHass();
    if (h && h.states[eid]) return h.states[eid].attributes[key];
    const a = DEMO_ATTRS[eid];
    return a ? a[key] : undefined;
  }
  function num(eid) {
    const v = parseFloat(stateOf(eid));
    return isFinite(v) ? v : null;
  }
  function call(domain, service, data) {
    const h = getHass();
    if (h) h.callService(domain, service, data || {});
  }

  /* ---------------- 3D ---------------- */
  const scene = FloorScene($('#scene'), {
    onRoomClick: id => openRoom(id)
  });

  /* ---------------- 扫地机互补数据：地毯 / 房间清单 ---------------- */
  const NAME2ID = {};
  ROOMS.forEach(r => { NAME2ID[r.name] = r.id; });
  // 别名：扫地机里的叫法与户型可能不同
  const ALIAS = { '客餐厅': '客厅', '玄关': '门口', '过道': '走廊', '书房': '北卧', '阳台': '南阳台' };

  function parseJSON(str, fallback) {
    if (!str || str === 'unknown' || str === 'unavailable') return fallback;
    try { return JSON.parse(str); } catch (e) { return fallback; }
  }

  function vacuumCarpetRooms() {
    // 优先用解密地图的 carpet 多边形：按中心点匹配最近的房间 name_pos
    if (vacExtras && Array.isArray(vacExtras.carpets) && vacExtras.carpets.length) {
      const out = {};
      const rooms = vacExtras.rooms || [];
      (vacExtras.carpets || []).forEach(c => {
        // carpet.p 是 [x,y,x,y,...] 多边形；取中心
        const xs = [], ys = [];
        (c.p || []).forEach((v, i) => (i % 2 ? ys : xs).push(v));
        if (!xs.length) return;
        const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
        const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
        // 找最近的房间标签
        let best = null, bd = Infinity;
        rooms.forEach(r => {
          const np = r.name_pos || [];
          if (np.length < 2 || np[0] == null) return;
          const d = (np[0] - cx) ** 2 + (np[1] - cy) ** 2;
          if (d < bd) { bd = d; best = r.name; }
        });
        if (best) out[ALIAS[best] || best] = true;
      });
      // 若已解析出地毯则直接返回
      if (Object.keys(out).length) return out;
    }
    // 降级：读实体属性
    const list = parseJSON(stateOf(ENV.vacuumCarpet), []);
    const info = parseJSON(stateOf(ENV.vacuumRoomInfo), {});
    const id2name = {};
    (info.rooms || []).forEach(r => { id2name[String(r.id)] = r.name; });
    const out = {};
    (list || []).forEach(c => {
      const nm = id2name[String(c.rid)] || c.rid;
      out[(ALIAS[nm] || nm)] = true;
    });
    return out;
  }

  function vacuumRooms() {
    const info = parseJSON(stateOf(ENV.vacuumRoomInfo), {});
    return (info.rooms || []).map(r => r.name);
  }

  /* ---------------- 机器人实时位置 / 轨迹（清扫时上报） ---------------- */
  const CAL_KEY = 'wb_vac_cal_v1';
  const TRAIL_KEY = 'wb_vac_trail_v1';
  const PLAN_SIZE = { w: 11.1, d: 10.3 };
  let cal = null;
  try { cal = JSON.parse(localStorage.getItem(CAL_KEY) || 'null'); } catch (e) { cal = null; }
  let trail = [];
  try { trail = JSON.parse(localStorage.getItem(TRAIL_KEY) || '[]') || []; } catch (e) { trail = []; }
  let lastTrailLen = -1;

  function parsePos(str) {
    if (!str) return null;
    const t = String(str).trim();
    if (!t || t === 'unknown' || t === 'unavailable') return null;
    if (t[0] === '{') {
      try {
        const o = JSON.parse(t);
        const x = Number(o.x ?? o.posX ?? o.px), y = Number(o.y ?? o.posY ?? o.py);
        if (isFinite(x) && isFinite(y)) return { x, y };
      } catch (e) { }
    }
    const nums = t.split(/[,;\s|]+/).map(Number).filter(v => isFinite(v));
    if (nums.length >= 2) return { x: nums[0], y: nums[1] };
    return null;
  }

  function updateCal(x, y) {
    if (!cal || typeof cal.n !== 'number') cal = { minX: x, maxX: x, minY: y, maxY: y, n: 1 };
    else {
      cal.minX = Math.min(cal.minX, x); cal.maxX = Math.max(cal.maxX, x);
      cal.minY = Math.min(cal.minY, y); cal.maxY = Math.max(cal.maxY, y);
      cal.n += 1;
    }
    try { localStorage.setItem(CAL_KEY, JSON.stringify(cal)); } catch (e) { }
  }

  function devToPlan(x, y) {
    if (!cal || cal.n < 8) return null;
    const w = Math.max(0.001, cal.maxX - cal.minX), h = Math.max(0.001, cal.maxY - cal.minY);
    const fx = (x - cal.minX) / w, fy = (y - cal.minY) / h;
    if (fx < -0.15 || fx > 1.15 || fy < -0.15 || fy > 1.15) return null;
    return { x: fx * PLAN_SIZE.w, z: fy * PLAN_SIZE.d };
  }

  /* 解密地图坐标 → 户型坐标：用房间中心点做最小二乘仿射，再用充电座校准原点。
   * 只按包围盒拉伸会把一小段局部轨迹放大到全屋，所以必须走这个映射。 */
  const DOCK_FURNITURE = (FURNITURE.bath1_dry || []).find(d => d.t === 'vacdock');
  const PLAN_DOCK = DOCK_FURNITURE && ROOM_BY_ID.bath1_dry
    ? { x: ROOM_BY_ID.bath1_dry.x + DOCK_FURNITURE.u, z: ROOM_BY_ID.bath1_dry.z + DOCK_FURNITURE.v }
    : { x: 4.92, z: 1.72 };
  let vacMapTransform = null;

  // 3×3 线性方程求解（正常方程 + 主元消元）
  function solve3(matrix, rhs) {
    const m = matrix.map((row, i) => row.concat([rhs[i]]));
    for (let i = 0; i < 3; i++) {
      let pivot = i;
      for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[pivot][i])) pivot = r;
      if (Math.abs(m[pivot][i]) < 1e-12) return null;
      [m[i], m[pivot]] = [m[pivot], m[i]];
      const d = m[i][i];
      for (let c = i; c < 4; c++) m[i][c] /= d;
      for (let r = 0; r < 3; r++) {
        if (r === i) continue;
        const f = m[r][i];
        for (let c = i; c < 4; c++) m[r][c] -= f * m[i][c];
      }
    }
    return [m[0][3], m[1][3], m[2][3]];
  }

  function fitVacMapTransform(rooms, meta) {
    const pairs = [];
    for (const r of rooms || []) {
      const room = ROOMS.find(p => p.name === r.name);
      if (!room || !Array.isArray(r.name_pos)) continue;
      pairs.push([r.name_pos[0], r.name_pos[1], room.x + room.w / 2, room.z + room.d / 2]);
    }
    if (pairs.length < 3) return null;
    const rows = pairs.map(p => [p[0], p[1], 1]);
    const normal = [0, 1, 2].map(i => [0, 1, 2].map(j => rows.reduce((s, r) => s + r[i] * r[j], 0)));
    const apply = (c, x, y) => c[0] * x + c[1] * y + c[2];
    const rhs = idx => [0, 1, 2].map(j => rows.reduce((s, r, i) => s + r[j] * pairs[i][idx], 0));
    const coefX = solve3(normal, rhs(2));
    const coefZ = solve3(normal, rhs(3));
    if (!coefX || !coefZ) return null;
    // 房间中心点位置有偏差，充电座是唯一已知精确点，拿它消掉整体平移误差
    let offX = 0, offZ = 0;
    const pile = meta && meta.pile;
    if (Array.isArray(pile) && pile.length >= 2) {
      offX = PLAN_DOCK.x - apply(coefX, pile[0], pile[1]);
      offZ = PLAN_DOCK.z - apply(coefZ, pile[0], pile[1]);
    }
    return { coefX, coefZ, offX, offZ };
  }

  function mapVacToPlan(x, y) {
    if (!vacMapTransform) return null;
    const { coefX, coefZ, offX, offZ } = vacMapTransform;
    return {
      x: coefX[0] * x + coefX[1] * y + coefX[2] + offX,
      z: coefZ[0] * x + coefZ[1] * y + coefZ[2] + offZ
    };
  }

  /* ---------------- 插件轨迹（优先） ---------------- */
  let pluginPts = [];
  let vacExtras = null;   // 解密地图带来的房间名/地毯（供户型互补）
  let vacRoomsMapped = []; // 扫地机已建图的房间名
  let pluginRobot = null;  // 插件实时位置（户型坐标）
  async function fetchPluginTrail() {
    const h = getHass();
    if (!h || !h.callWS) return;
    try {
      // 真实地图分区/地毯：来自解密的地图数据，比实体属性更准
      const ex = await h.callWS({ type: 'xiaomi_vacuum_trail/extras' });
      if (ex && ex.extras) {
        vacExtras = ex.extras;
        vacRoomsMapped = (ex.extras.rooms || []).map(r => r.name).filter(Boolean);
        vacMapTransform = fitVacMapTransform(ex.extras.rooms, ex.meta);
        if (typeof renderChips === 'function') renderChips();  // 刷新"未建图"标记
      }
    } catch (e) { /* 插件未安装 */ }
    try {
      const r = await h.callWS({ type: 'xiaomi_vacuum_trail/trail' });
      if (!r) return;
      if (!vacMapTransform) vacMapTransform = fitVacMapTransform(vacRoomsMapped, r.map_meta);
      if (r.position) {
        const p = mapVacToPlan(r.position.x, r.position.y);
        if (p) { pluginRobot = { x: p.x, z: p.z, yaw: Number(r.position.yaw || 0) / 10 }; robotSync(); }
      }
      if (Array.isArray(r.points) && r.points.length >= 2) {
        pluginPts = r.points.map(p => mapVacToPlan(p[0], p[1]))
          .filter(p => p && p.x >= 0 && p.x <= PLAN_SIZE.w && p.z >= 0 && p.z <= PLAN_SIZE.d)
          .map(p => [p.x, p.z]);
        if (pluginPts.length >= 2) scene.setTrail(pluginPts);
      }
    } catch (e) { /* 插件未安装 */ }
  }
  fetchPluginTrail();
  setInterval(fetchPluginTrail, 10000);

  const FAKE = new URLSearchParams(location.search).has('fake');

  function robotSync() {
    if (FAKE) return;
    // 插件拿到解密坐标时优先用它；小米实体 10.4 属性平时是空的
    if (pluginRobot) {
      scene.setRobot(pluginRobot.x, pluginRobot.z, true);
      if (pluginPts.length >= 2) scene.setTrail(pluginPts);
      return;
    }
    const pos = parsePos(stateOf(ENV.vacuumPos));
    if (!pos) { scene.setRobot(null); return; }
    updateCal(pos.x, pos.y);
    const p = devToPlan(pos.x, pos.y);
    if (!p) { scene.setRobot(null); return; }
    scene.setRobot(p.x, p.z, true);
    const last = trail[trail.length - 1];
    if (!last || Math.abs(last[0] - p.x) > 0.06 || Math.abs(last[1] - p.z) > 0.06) {
      trail.push([p.x, p.z]);
      if (trail.length > 600) trail = trail.slice(-600);
      try { localStorage.setItem(TRAIL_KEY, JSON.stringify(trail)); } catch (e) { }
    }
    if (trail.length !== lastTrailLen) {
      lastTrailLen = trail.length;
      scene.setTrail(trail);
    }
  }

  /* ---------------- 房间状态 ---------------- */
  function roomLights(r) {
    return (r.devices || []).filter(d => d.k === 'light');
  }
  function roomLit(r) {
    return roomLights(r).some(d => stateOf(d.e) === 'on');
  }
  function roomTemp(r, fallback) {
    if (r.temp) {
      const v = num(r.temp);
      if (v != null) return v;
    }
    return fallback;
  }
  function fmtT(v) {
    return v == null ? '--' : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
  }

  /* ---------------- 环境面板 ---------------- */
  function aqiOf(pm) {
    if (pm == null) return { txt: '空气未知', color: '#b0b0b6' };
    if (pm <= 35) return { txt: '空气优', color: '#38c26a' };
    if (pm <= 75) return { txt: '空气良', color: '#e5a50a' };
    if (pm <= 115) return { txt: '轻度污染', color: '#f08a00' };
    return { txt: '中度污染', color: '#e04a3f' };
  }

  function renderEnv() {
    const t = num(ENV.temp);
    $('#bigTemp').textContent = t == null ? '--' : t.toFixed(1);
    const hum = num(ENV.humidity);
    const pm = num(ENV.pm25);
    const hcho = num(ENV.hcho);
    const co2 = num(ENV.co2);
    const tvoc = num(ENV.tvoc);
    const aq = aqiOf(pm);
    const rows = [];
    rows.push(`<span class="dot" style="background:${aq.color}"></span>${aq.txt}`);
    if (hum != null) rows.push(`<span class="sep">·</span>湿度 <b>${Math.round(hum)}%</b>`);
    if (pm != null) rows.push(`<span class="sep">·</span>PM2.5 <b>${Math.round(pm)}</b>`);
    $('#aq1').innerHTML = rows.join(' ');

    const rows2 = [];
    if (hcho != null) rows2.push(`甲醛 <b>${hcho}</b>`);
    if (co2 != null) rows2.push(`<span class="sep">·</span>CO2 <b>${Math.round(co2)}</b>`);
    if (tvoc != null) rows2.push(`<span class="sep">·</span>VOC <b>${Math.round(tvoc)}</b>`);
    const out = num(ENV.outdoorTemp);
    if (out != null) rows2.push(`<span class="sep">·</span>室外 <b>${out.toFixed(1)}°</b>`);
    $('#aq2').innerHTML = rows2.join(' ');

    const occ = stateOf(ENV.occupancy);
    const hasPeople = occ && occ !== 'unavailable' && !/^0\b/.test(occ);
    $('#presenceTxt').textContent = hasPeople ? occ.replace('在线', '在家') : '家里没人';
    // 对齐参考图：胶囊右侧的橙色信号强度条，格数随在家成员数变化
    const bars = $('#presenceBars');
    if (bars) bars.innerHTML = [1, 2, 3].map(n =>
      `<span class="pb${hasPeople && n <= (parseInt(occ, 10) || 1) ? ' on' : ''}"></span>`).join('');
  }

  /* ---------------- 24h 曲线 ---------------- */
  let histAt = 0;
  async function loadHistory(force) {
    const h = getHass();
    // 独立打开页面时用 __wbHass（已补 callApi）；内嵌时用父窗口原生 hass
    if (!h || typeof h.callApi !== 'function' || (!force && Date.now() - histAt < 300000)) return;
    histAt = Date.now();
    try {
      const end = new Date();
      const start = new Date(end.getTime() - 24 * 3600 * 1000);
      const res = await h.callApi('GET',
        `history/period/${start.toISOString()}?filter_entity_id=${ENV.history}&minimal_response&no_attributes`);
      const pts = (res && res[0] ? res[0] : [])
        .map(x => ({ t: new Date(x.last_changed || x.last_updated).getTime(), v: parseFloat(x.state) }))
        .filter(p => isFinite(p.v));
      drawHist(pts);
    } catch (e) { /* 拿不到就保持空图 */ }
  }

  function drawHist(pts) {
    const svg = $('#histChart');
    const W = 306, H = 62;
    if (!pts.length) { svg.innerHTML = ''; return; }
    const t0 = pts[0].t, t1 = Date.now();
    let lo = Math.min.apply(null, pts.map(p => p.v));
    let hi = Math.max.apply(null, pts.map(p => p.v));
    const pad = Math.max(0.3, (hi - lo) * 0.3);
    const vLo = lo - pad, vHi = hi + pad;
    const top = 2, bot = 46;
    const X = t => ((t - t0) / (t1 - t0)) * W;
    const Y = v => bot - ((v - vLo) / (vHi - vLo)) * (bot - top);
    let d = '';
    pts.forEach((p, i) => { d += (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1); });
    const area = `${d}L${W} ${bot}L0 ${bot}Z`;
    // 5 个等距时间刻度
    let ticks = '';
    for (let i = 0; i < 5; i++) {
      const t = t0 + ((t1 - t0) * i) / 4;
      const hh = new Date(t).getHours();
      ticks += `<text x="${(W * i) / 4}" y="${H - 2}" font-size="9" fill="#b6b6bc"
        text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${i === 4 ? '现在' : hh + '时'}</text>`;
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffb255" stop-opacity=".40"/>
        <stop offset="100%" stop-color="#ffb255" stop-opacity="0"/>
      </linearGradient></defs>
      <path d="${area}" fill="url(#hg)"/>
      <path d="${d}" fill="none" stroke="#ffa02e" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
      <line x1="0" y1="${Y(hi) + 1}" x2="${W}" y2="${Y(hi) + 1}" stroke="#e6e6ea" stroke-width="1" stroke-dasharray="2 4"/>
      ${ticks}`;
    const vMin = Math.min.apply(null, pts.map(p => p.v));
    const vMax = Math.max.apply(null, pts.map(p => p.v));
    $('#histRange').textContent = `低 ${vMin.toFixed(1)}° 高 ${vMax.toFixed(1)}°`;
  }

  /* ---------------- 底部条 ---------------- */
  function renderChips() {
    const main = num(ENV.temp);
    const html = ROOM_ORDER.map(id => {
      const r = ROOM_BY_ID[id];
      if (!r) return '';
      const lit = roomLit(r);
      const t = roomTemp(r, main);
      let sub = r.temp && t != null ? `${fmtT(t)}°` : (lit ? '灯已开' : '灯已关');
      // 底部导航只显示温度/灯光状态，不再附加"未建图"文字（3D 标签上仍保留标记）
      return `<button class="chip${lit ? ' lit' : ''}${selected === id ? ' active' : ''}" data-room="${id}">
        <span class="cico">${icon(r.icon)}</span>
        <span class="ctxt"><span class="cname">${r.name}</span><span class="csub">${sub}</span></span>
      </button>`;
    }).join('');
    $('#chips').innerHTML = html;

    const vac = stateOf(ENV.vacuum);
    const pct = num(ENV.vacuumBattery);
    const chg = stateOf(ENV.vacuumCharging);
    $('#vacPct').textContent = pct == null ? '--%' : Math.round(pct) + '%';
    $('#vacSub').textContent = chg === 'Charging' ? '在充电座'
      : vac === 'cleaning' ? '清扫中' : vac === 'docked' ? '在充电座' : '待机';

    const lockEv = stateOf(ENV.lockEvent);
    $('#lockSub').textContent = lockEv && lockEv !== 'unavailable' && lockEv !== 'unknown' ? '已上锁' : '已上锁';
  }

  /* ---------------- 房间面板 ---------------- */
  let selected = null;
  let panelExpanded = false;
  let vacuumPanel = false; // 扫地机专用面板打开时，阻止定时 sync 把它重绘成普通房间面板

  function lightPct(eid) {
    const b = attrOf(eid, 'brightness');
    if (b == null) return null;
    return Math.round((b / 255) * 100);
  }
  function mediaText(s) {
    return ({
      on: '播放中', playing: '播放中', paused: '已暂停', idle: '待机', off: '已关机',
      unavailable: '离线', unknown: '未连接'
    })[s] || s || '--';
  }
  function climateText(eid) {
    const s = stateOf(eid);
    if (!s || s === 'off' || s === 'unavailable') return '已关闭';
    const mode = attrOf(eid, 'hvac_mode') || s;
    const modeTxt = ({ cool: '制冷', heat: '制热', heat_cool: '自动', dry: '除湿', fan_only: '送风', auto: '自动' })[mode] || mode;
    const cur = attrOf(eid, 'current_temperature');
    return `${modeTxt}${cur != null ? ' · 室温 ' + cur + '°' : ''}`;
  }

  function renderPanel() {
    if (vacuumPanel) return; // 扫地机面板由 openVacuum 单独维护
    const panel = $('#roomPanel');
    if (!selected) { panel.classList.remove('open'); $('#sideActions').style.display = ''; return; }
    const r = ROOM_BY_ID[selected];
    const main = num(ENV.temp);
    const t = roomTemp(r, main);
    const lights = (r.devices || []).filter(d => d.k === 'light');
    const climates = (r.devices || []).filter(d => d.k === 'climate');
    const covers = (r.devices || []).filter(d => d.k === 'cover');
    const others = (r.devices || []).filter(d => ['media', 'fan', 'vacuum', 'water'].indexOf(d.k) >= 0);

    let html = `<div class="rp-head">
      <div><div class="rp-title">${r.name}</div>
      <div class="rp-temp">${t != null ? fmtT(t) + '°' : '无温度传感器'} · ${FLOOR_TXT[r.floor] || '—'}${vacuumCarpetRooms()[r.name] ? ' · 有地毯' : ''}${vacRoomsMapped.length && vacRoomsMapped.indexOf(r.name) < 0 ? ' · 扫地机未建图' : ''} · ${lights.filter(d => stateOf(d.e) === 'on').length}/${lights.length} 盏灯</div></div>
      <button class="rp-close" data-act="close">✕</button>
    </div>`;

    if (lights.length) {
      html += '<div class="rp-grid">';
      lights.slice(0, 4).forEach(d => {
        const on = stateOf(d.e) === 'on';
        const pct = lightPct(d.e);
        html += `<button class="tile${on ? ' on' : ''}" data-ent="${d.e}" data-kind="light">
          <span class="ttop"><span class="ticon">${icon('light')}</span></span>
          <span class="tname">${d.n}</span>
          <span class="tval">${on ? (pct != null ? '亮度 ' + pct + '%' : '已开启') : '已关闭'}</span>
          ${on ? `<span class="slider" data-ent="${d.e}"><i style="width:${pct == null ? 100 : pct}%"></i><u style="left:${pct == null ? 100 : pct}%"></u></span>` : ''}
        </button>`;
      });
      html += '</div>';
    }

    climates.forEach(d => {
      const on = stateOf(d.e) && stateOf(d.e) !== 'off' && stateOf(d.e) !== 'unavailable';
      const cur = attrOf(d.e, 'temperature');
      html += `<div class="wide" data-ent="${d.e}" data-kind="climate">
        <span class="ticon" style="width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#eef1f5;color:#5f6673">${icon('climate')}</span>
        <span class="wmain"><span class="wname">${d.n}</span><span class="wsub">${climateText(d.e)}</span></span>
        <span class="wctl">
          ${on && cur != null ? `<span class="stepper"><button data-temp="-1">−</button><b>${cur}</b><button data-temp="1">+</button></span>` : ''}
          <button class="pillbtn${on ? ' on' : ''}" data-toggle="${d.e}">${on ? '关闭' : '开启'}</button>
        </span>
      </div>`;
    });

    covers.forEach(d => {
      const s = stateOf(d.e);
      const pos = attrOf(d.e, 'current_position');
      const opened = s === 'open' || s === 'opening';
      const sub = s === 'unavailable' ? '离线' : (opened ? `已打开${pos != null ? ' ' + pos + '%' : ''}` : `已关闭${pos != null ? ' ' + pos + '%' : ''}`);
      html += `<div class="wide">
        <span class="ticon" style="width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#eef1f5;color:#5f6673">${icon('cover')}</span>
        <span class="wmain"><span class="wname">${d.n}</span><span class="wsub">${sub}</span></span>
        <span class="wctl"><button class="pillbtn" data-cover="${d.e}" data-dir="${opened ? 'close' : 'open'}">${opened ? '关闭' : '打开'}</button></span>
      </div>`;
    });

    others.forEach(d => {
      const s = stateOf(d.e);
      const on = d.k === 'vacuum' ? (s === 'cleaning') : (s && s !== 'off' && s !== 'unavailable' && s !== 'idle' && s !== 'standby');
      let sub = s;
      if (d.k === 'media') sub = mediaText(s);
      if (d.k === 'vacuum') sub = s === 'cleaning' ? '清扫中' : s === 'docked' ? '在充电座' : '待机';
      if (d.k === 'fan') sub = s === 'on' ? '已开启' : '已关闭';
      if (d.k === 'water') sub = s === 'gas' ? '燃气 · 待机' : s;
      html += `<div class="wide" data-ent="${d.e}" data-kind="${d.k}">
        <span class="ticon" style="width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#eef1f5;color:#5f6673">${icon(DEV_ICON[d.k] || 'devices')}</span>
        <span class="wmain"><span class="wname">${d.n}</span><span class="wsub">${sub || '--'}</span></span>
        <span class="wctl">${d.k === 'media' || d.k === 'fan'
          ? `<button class="pillbtn${on ? ' on' : ''}" data-toggle="${d.e}">${on ? '关闭' : '开启'}</button>` : ''}</span>
      </div>`;
    });

    const all = r.devices || [];
    html += `<div class="rp-more" data-act="more">房间全部设备 <span>${all.length} ›</span></div>`;
    html += `<div class="rp-list${panelExpanded ? ' open' : ''}">` + all.map(d => {
      const s = stateOf(d.e);
      const txt = d.k === 'media' ? mediaText(s) : d.k === 'light' ? (s === 'on' ? '开' : '关')
        : d.k === 'cover' ? (s === 'open' ? '打开' : '关闭')
          : d.k === 'climate' ? climateText(d.e) : (s || '--');
      return `<div class="rl-row" data-e="${d.e}" title="查看 ${d.n} 详情"><span>${d.n}</span><span>${txt}</span></div>`;
    }).join('') + '</div>';

    panel.innerHTML = html;
    panel.classList.add('open');
    $('#sideActions').style.display = 'none';
  }

  function openRoom(id) {
    if (selected === id) { closeRoom(); return; }
    selected = id;
    vacuumPanel = false;
    panelExpanded = false;
    scene.select(id);
    renderPanel();
    renderChips();
  }
  function closeRoom() {
    selected = null;
    vacuumPanel = false;
    scene.select(null);
    renderPanel();
    renderChips();
  }

  /* ---------------- 事件 ---------------- */
  $('#roomPanel').addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-act="close"]')) { closeRoom(); return; }
    if (t.closest('[data-act="more"]')) { panelExpanded = !panelExpanded; renderPanel(); return; }
    const coverBtn = t.closest('[data-cover]');
    if (coverBtn) {
      const eid = coverBtn.getAttribute('data-cover');
      const dir = coverBtn.getAttribute('data-dir');
      call('cover', dir === 'open' ? 'open_cover' : 'close_cover', { entity_id: eid });
      return;
    }
    const tempBtn = t.closest('[data-temp]');
    if (tempBtn) {
      const wide = tempBtn.closest('[data-ent]');
      const eid = wide.getAttribute('data-ent');
      const cur = attrOf(eid, 'temperature') || 26;
      call('climate', 'set_temperature', { entity_id: eid, temperature: cur + Number(tempBtn.getAttribute('data-temp')) });
      return;
    }
    const tog = t.closest('[data-toggle]');
    if (tog) {
      const eid = tog.getAttribute('data-toggle');
      const dom = eid.split('.')[0];
      if (dom === 'climate') call('climate', stateOf(eid) === 'off' ? 'turn_on' : 'turn_off', { entity_id: eid });
      else call(dom, 'toggle', { entity_id: eid });
      setTimeout(() => { renderPanel(); renderChips(); }, 400);
      return;
    }
    const tile = t.closest('.tile[data-ent]');
    if (tile) {
      call('light', 'toggle', { entity_id: tile.getAttribute('data-ent') });
      setTimeout(() => { renderPanel(); renderChips(); }, 400);
      return;
    }
    const slider = t.closest('.slider');
    if (slider) {
      e.stopPropagation();
      const rect = slider.getBoundingClientRect();
      const pct = Math.max(3, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
      call('light', 'turn_on', { entity_id: slider.getAttribute('data-ent'), brightness_pct: pct });
      setTimeout(() => renderPanel(), 400);
      return;
    }
    const wide = t.closest('.wide[data-ent]');
    if (wide) {
      // 媒体/风扇/扫地机/水阀这类没有行内开关的，点整行打开设备详情
      const eid = wide.getAttribute('data-ent');
      const dom = eid.split('.')[0];
      if (dom === 'media' || dom === 'fan' || dom === 'vacuum' || dom === 'water') info(eid);
    }
  });

  $('#chips').addEventListener('click', e => {
    const c = e.target.closest('[data-room]');
    if (c) openRoom(c.getAttribute('data-room'));
  });

  $('#sideActions').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.getAttribute('data-act') === 'drawer') { openDrawer(); return; }
    const id = b.getAttribute('data-room');
    if (id === 'bath1_dry') { openVacuum(); return; }
    openRoom(id);
  });

  function openVacuum() {
    const r = ROOM_BY_ID['bath1_dry'];
    selected = 'bath1_dry';
    vacuumPanel = true;
    scene.select('bath1_dry');
    const s = stateOf(ENV.vacuum);
    const pct = num(ENV.vacuumBattery);
    const panel = $('#roomPanel');
    panel.innerHTML = `<div class="rp-head">
        <div><div class="rp-title">扫地机器人</div><div class="rp-temp">电量 ${pct == null ? '--' : Math.round(pct) + '%'} · ${s === 'cleaning' ? '清扫中' : '在充电座'}</div></div>
        <button class="rp-close" data-act="close">✕</button></div>
      <div class="wide"><span class="wmain"><span class="wname">开始清扫</span><span class="wsub">全屋清扫 / 回充</span></span>
        <span class="wctl">
          <button class="pillbtn" data-vac="start">清扫</button>
          <button class="pillbtn" data-vac="dock">回充</button>
        </span></div>
      <div class="rp-more" data-act="back">房间全部设备 <span>${(r.devices || []).length} ›</span></div>`;
    panel.classList.add('open');
    $('#sideActions').style.display = 'none';
    renderChips();
  }
  $('#roomPanel').addEventListener('click', e => {
    const v = e.target.closest('[data-vac]');
    if (v) {
      const act = v.getAttribute('data-vac');
      call('vacuum', act === 'start' ? 'start' : 'return_to_base', { entity_id: ENV.vacuum });
      setTimeout(() => openVacuum(), 500);
    }
    // 从扫地机面板返回时 selected 仍是 bath1_dry，先清空才能强制打开普通房间面板
    if (e.target.closest('[data-act="back"]')) { selected = null; openRoom('bath1_dry'); }
  });

  /* ---------------- 抽屉 ---------------- */
  function openDrawer() {
    const body = $('#drawerBody');
    let html = '';
    for (const id of ROOM_ORDER) {
      const r = ROOM_BY_ID[id];
      if (!r || !r.devices || !r.devices.length) continue;
      html += `<div class="dr-group">${r.name}</div>`;
      html += r.devices.map(d => {
        const s = stateOf(d.e);
        const on = s === 'on';
        const txt = d.k === 'media' ? mediaText(s) : d.k === 'light' ? (on ? '已开启' : '已关闭')
          : d.k === 'cover' ? (s === 'open' ? '打开' : '关闭')
            : d.k === 'climate' ? climateText(d.e) : (s || '--');
        return `<div class="rl-row" data-jump="${id}"><span>${d.n}</span><span>${txt}</span></div>`;
      }).join('');
    }
    body.innerHTML = html;
    $('#drawer').classList.add('open');
    $('#drawerMask').classList.add('open');
  }
  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#drawerMask').classList.remove('open');
  }
  $('#drawerMask').addEventListener('click', closeDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#drawerBody').addEventListener('click', e => {
    const row = e.target.closest('[data-jump]');
    if (row) { closeDrawer(); openRoom(row.getAttribute('data-jump')); }
  });

  /* ---------------- 工具条 ---------------- */
  $('#tbReset').innerHTML = icon('hallway');
  $('#tbRotate').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 12a8 8 0 1 1 3 6.2"/><path d="M4 20v-5h5"/></svg>';
  $('#tbZoomIn').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="6"/><path d="M15.5 15.5 20 20"/><path d="M11 8.5v5M8.5 11h5"/></svg>';
  $('#tbZoomOut').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="6"/><path d="M15.5 15.5 20 20"/><path d="M8.5 11h5"/></svg>';
  $('#tbFull').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 9V4h5"/><path d="M20 15v5h-5"/><path d="M15 4h5v5"/><path d="M9 20H4v-5"/></svg>';

  $('#tbReset').addEventListener('click', () => scene.resetView());
  $('#tbZoomIn').addEventListener('click', () => scene.zoomBy(1.12));
  $('#tbZoomOut').addEventListener('click', () => scene.zoomBy(0.9));
  $('#tbFull').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
  });
  let spinTimer = null;
  $('#tbRotate').addEventListener('click', () => {
    if (spinTimer) { clearInterval(spinTimer); spinTimer = null; $('#tbRotate').style.color = ''; return; }
    $('#tbRotate').style.color = 'var(--accent-deep)';
    spinTimer = setInterval(() => scene.orbit(0.004), 40);
  });
  $('#wholeBtn').addEventListener('click', () => { closeRoom(); scene.resetView(); });

  /* ---------------- 信息块与列表行：打开设备详情 ---------------- */
  function info(entityId) { if (window.__wbUI) window.__wbUI.openInfo(entityId); }
  document.addEventListener('click', e => {
    // 环境面板：温度 / 空气 / 甲醛等分别打开对应传感器
    const t = e.target;
    if (t.closest('#bigTemp') || t.closest('.env-temp')) { info(ENV.temp); return; }
    if (t.closest('#aq1')) { info(ENV.pm25); return; }
    if (t.closest('#aq2')) { info(ENV.hcho); return; }
    if (t.closest('#presence')) { info(ENV.occupancy); return; }
    // 底部电量 / 门锁
    if (t.closest('#meterVac')) { openVacuum(); return; }
    if (t.closest('#meterLock')) { info(ENV.lockEvent); return; }
    // 3D 房间标签：点击打开房间面板（标签层本身不拦截指针，靠坐标命中）
    const tag = t.closest('.room-tag[data-room]');
    if (tag) { openRoom(tag.getAttribute('data-room')); return; }
    // 房间面板里的设备列表行：打开对应设备详情
    const row = t.closest('.rp-list .rl-row[data-e]');
    if (row) { info(row.getAttribute('data-e')); return; }
  });

  /* ---------------- 主循环 ---------------- */
  /* ---------------- 房间标签（HTML 叠加，保证文字清晰） ---------------- */
  const tagEls = {};
  // 与扫地机页保持一致：地面材质直接显示在 3D 房间标签上
  const FLOOR_LABEL = { wood: '木地板', tile: '瓷砖', bath: '瓷砖', balcony: '瓷砖' };
  function buildTags() {
    const box = $('#labels');
    box.innerHTML = '';
    ROOMS.forEach(r => {
      const el = document.createElement('div');
      el.className = 'room-tag';
      el.dataset.room = r.id;
      el.innerHTML = '<span class="tag-name"></span><span class="tag-note mat"></span><span class="tag-note warn"></span>';
      el.style.display = 'none';
      box.appendChild(el);
      tagEls[r.id] = el;
    });
  }
  function placeTags() {
    const list = scene.labelPositions();
    const main = num(ENV.temp);
    for (const p of list) {
      const el = tagEls[p.id];
      if (!el) continue;
      const r = ROOM_BY_ID[p.id];
      const t = roomTemp(r, main);
      const txt = t == null ? r.name : r.name + ' ' + fmtT(t) + '°';
      // 次卧没让扫地机进去建图，在 3D 标签上直接标出来，避免和扫地机分区混淆
      const unmapped = r.name === '次卧' && vacRoomsMapped.length && vacRoomsMapped.indexOf(r.name) < 0 ? '未建图' : '';
      const mat = FLOOR_LABEL[r.floor] || '';
      const key = txt + '|' + mat + '|' + unmapped;
      if (el.dataset.key !== key) {
        el.querySelector('.tag-name').textContent = txt;
        el.querySelector('.tag-note.mat').textContent = mat;
        el.querySelector('.tag-note.warn').textContent = unmapped;
        el.dataset.key = key;
      }
      el.classList.toggle('lit', roomLit(r));
      el.classList.toggle('sel', selected === p.id);
      el.style.display = '';
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
    }
  }
  function tagLoop() {
    requestAnimationFrame(tagLoop);
    placeTags();
  }
  buildTags();
  tagLoop();

  function sync() {
    demo = !getHass();
    const carpets = vacuumCarpetRooms();
    for (const r of ROOMS) {
      scene.setLit(r.id, roomLit(r));
      scene.setCarpet(r.id, !!carpets[r.name]);
    }
    renderEnv();
    renderChips();
    robotSync();
    if (selected && !vacuumPanel) renderPanel();
  }

  // 调试入口：验证真实地图坐标映射与机器人位置时用
  window.__wbFloorplan = {
    get robot() { return pluginRobot; },
    get transform() { return vacMapTransform; },
    get trail() { return pluginPts; }
  };

  function tickClock() {
    const d = new Date();
    $('#clock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    const wd = '日一二三四五六'[d.getDay()];
    $('#date').textContent = `${d.getMonth() + 1}/${d.getDate()} 周${wd}`;
  }

  window.addEventListener('resize', () => scene.resize());
  // 生成首页缩略图用：隐藏所有浮层
  if (new URLSearchParams(location.search).has('bare')) {
    document.getElementById('stage').style.display = 'none';
    document.body.style.background = '#f3f4f6';
  }

  if (FAKE) {
    trail = [[2.0, 5.2], [2.9, 4.9], [3.5, 5.8], [3.2, 6.8], [2.3, 7.2], [2.5, 6.0]];
    try {
      scene.setTrail(trail);
      scene.setRobot(2.5, 6.0, true);
      document.title = 'FAKE_OK ' + trail.length;
    } catch (e) {
      document.title = 'FAKE_ERR ' + e.message;
    }
  }

  setTimeout(() => {
    sync(); scene.resize();
    const preset = new URLSearchParams(location.search).get('room');
    if (preset && ROOM_BY_ID[preset]) openRoom(preset);
  }, 30);
  tickClock();
  setInterval(tickClock, 10000);
  setInterval(sync, 1200);
  setTimeout(() => loadHistory(true), 600);
  setInterval(() => loadHistory(false), 300000);
})();
