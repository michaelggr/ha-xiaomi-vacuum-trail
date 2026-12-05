/* =============================================================
 * 扫地机页逻辑：地图绘制 + 设备状态 + 设置/基站/耗材
 * ============================================================= */
(function () {
  const $ = s => document.querySelector(s);

  /* ---------------- 图标 ---------------- */
  const ICONS = {
    bed: '<path d="M3 18v-6h18v6"/><path d="M3 12V7"/><path d="M21 18v-6"/><path d="M6 12V9h5v3"/>',
    sofa: '<path d="M4 13V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M3 13h18v5H3z"/>',
    table: '<path d="M4 10h16"/><path d="M6 10V6"/><path d="M18 10V6"/><path d="M7 21v-4"/><path d="M17 21v-4"/>',
    stove: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.6"/><circle cx="15" cy="9" r="1.6"/><path d="M9 15h6"/>',
    toilet: '<path d="M6 10h9v3a4 4 0 0 1-4 4H8a2 2 0 0 1-2-2z"/><path d="M15 10V7a3 3 0 0 0-6 0v3"/>',
    shower: '<path d="M12 3v4"/><path d="M8 7h8l-2.5 5h-3z"/><path d="M7 19c1.5-1.5 3-1.5 4.5 0"/><path d="M13 19c1.5-1.5 3-1.5 4.5 0"/>',
    hall: '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>',
    balcony: '<path d="M4 21V8h16v13"/><path d="M4 13h16"/><path d="M8 8V4"/><path d="M16 8V4"/>',
    sweep: '<circle cx="12" cy="13" r="7"/><path d="M9 6.2V4"/><circle cx="12" cy="13" r="2"/>',
    mop: '<path d="M7 4h10"/><path d="M12 4v9"/><path d="M7 13h10l1 7H6z"/>',
    both: '<circle cx="12" cy="13" r="7"/><path d="M9 6.2V4"/><path d="M9 15h6"/>',
    dust: '<path d="M5 8h11l3 4v5H5z"/><path d="M8 8V5h5v3"/><circle cx="8" cy="18" r="1.6"/>',
    wash: '<path d="M12 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z"/>',
    roller: '<rect x="4" y="5" width="16" height="6" rx="3"/><path d="M7 11v8"/>',
    dry: '<path d="M5 16c4-2 10-2 14 0"/><path d="M8 12l1.5-2"/><path d="M12 11V8"/><path d="M16 12l-1.5-2"/>',
    eject: '<path d="M4 18h16"/><path d="M12 5v9"/><path d="M8 10l4 4 4-4"/>',
    base: '<path d="M4 19V9l8-5 8 5v10"/><rect x="9" y="12" width="6" height="7" rx="1"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    pause: '<rect x="7" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    dock: '<path d="M4 20h16"/><path d="M7 20v-6h10v6"/><path d="M12 6v5"/><path d="M9.5 8.5 12 6l2.5 2.5"/>',
    water: '<path d="M12 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z"/>',
    layers: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>'
  };
  function svg(name, size, cls) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round"${size ? ` width="${size}" height="${size}"` : ''}
      ${cls ? `class="${cls}"` : ''}>${ICONS[name] || ICONS.base}</svg>`;
  }

  /* ---------------- hass ---------------- */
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
    return (DEMO_ATTRS[e] || {})[k];
  }
  function numOf(e) {
    const v = parseFloat(stateOf(e));
    return isFinite(v) ? v : null;
  }
  function call(domain, svc, data) {
    const h = getHass();
    if (h) h.callService(domain, svc, data || {});
  }

  const DEMO_ATTRS = {
    [`select.${VAC_KEY}_sweep_mop_type_p_2_4`]: { options: ['扫拖同步', '仅扫地', '仅拖地'] },
    [`select.${VAC_KEY}_mop_water_output_level_p_2_10`]: { options: ['1挡', '2挡', '3挡'] },
    [`select.${VAC_KEY}_water_output_for_washing_mop_p_2_30`]: { options: ['少量', '日常', '大量'] },
    [`select.${VAC_KEY}_dust_arrest_frequency_p_2_33`]: { options: ['Once', 'Every Day', 'Every Week'] },
    [`select.${VAC_KEY}_carpet_cleaning_method_p_2_73`]: { options: ['自适应', '强力清洁', '规避', '忽略'] },
    [`select.${VAC_KEY}_worry_free_clean_mode_p_2_83`]: { options: ['管家', '标准', '深度'] }
  };

  /* ---------------- 地图 ---------------- */
  const S = 100;               // 1 米 = 100 像素
  const ROOM_HIT = {};
  let mapScale = 1;

  function rectCenter(room) {
    const r = room.rects.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0];
    return [r[0] + r[2] / 2, r[1] + r[3] / 2];
  }

  function buildMap() {
    const el = $('#map');
    let g = '';
    // 已清扫纹理（斜纹）
    g += `<defs>
    <pattern id="carpetPattern" width="11" height="11" patternUnits="userSpaceOnUse">
      <rect width="11" height="11" fill="#ffffff" fill-opacity="0.16"/>
      <circle cx="3" cy="3" r="1.5" fill="#ffffff" fill-opacity="0.85"/>
      <circle cx="8.5" cy="8.5" r="1.5" fill="#ffffff" fill-opacity="0.85"/>
    </pattern>
    <pattern id="cleanhatch" width="14" height="14" patternTransform="rotate(38)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="14" stroke="rgba(255,255,255,0.38)" stroke-width="3"/>
    </pattern></defs>`;
    // 底图 + 网格
    g += `<rect x="0" y="0" width="1110" height="1030" fill="#eef1f7"/>`;
    g += `<g stroke="#e2e8f2" stroke-width="1">`;
    for (let x = 0; x <= 1110; x += 100) g += `<line x1="${x}" y1="0" x2="${x}" y2="1030"/>`;
    for (let z = 0; z <= 1030; z += 100) g += `<line x1="0" y1="${z}" x2="1110" y2="${z}"/>`;
    g += `</g>`;

    // 房间
    g += `<g id="rooms">`;
    MAP_ROOMS.forEach((room, idx) => {
      room._idx = idx;
    });
    for (const room of MAP_ROOMS) {
      const [cx, cz] = rectCenter(room);
      let rects = '';
      for (const [x, z, w, d] of room.rects) {
        rects += `<rect class="room-fill" x="${x * S + 3}" y="${z * S + 3}" width="${w * S - 6}" height="${d * S - 6}"
          rx="9" fill="${room.color}" fill-opacity="0.92" stroke="#ffffff" stroke-width="2.5"/>`;
      }
      let hatch = '';
      g += `<g class="room-hit" data-room="${room.name}">
        ${rects}${hatch}
        <circle cx="${cx * S}" cy="${cz * S - 10}" r="15" fill="#ffffff" fill-opacity="0.95"/>
        <g transform="translate(${cx * S - 9}, ${cz * S - 19}) scale(0.75)" stroke="#4b5563" stroke-width="1.9"
           fill="none" stroke-linecap="round" stroke-linejoin="round">${ICONS[room.icon]}</g>
        <text class="maplabel" x="${cx * S}" y="${cz * S + 22}" text-anchor="middle">${room.name}</text>
        <text class="mapsub" id="sub-${room._idx}" data-mat="${room.mat || ''}" x="${cx * S}" y="${cz * S + 37}" text-anchor="middle"
          stroke="#ffffff" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round">${room.mat || ''}</text>
      </g>`;
    }
    g += `</g>`;

    // 地毯图层（由扫地机实测数据填充）
    g += `<g id="carpetLayer"></g><g id="segLayer"></g><g id="robotLayer"></g>`;

    // 清扫路径（示意：按房间串联）
    const order = ['走廊', '餐厅', '北阳台', '厨房', '公卫', '客厅', '南阳台', '次卧', '主卧', '北卧'];
    const pts = order.map(n => MAP_ROOMS.find(r => r.name === n)).filter(Boolean).map(rectCenter);
    let d = '';
    pts.forEach((p, i) => { d += (i ? ' L' : 'M') + (p[0] * S) + ' ' + (p[1] * S); });
    g += `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2.4"
      stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 9">
      <animate attributeName="stroke-dashoffset" from="0" to="-32" dur="2s" repeatCount="indefinite"/>
    </path>`;

    // 充电座 + 机器人
    const dx = DOCK.x * S, dz = DOCK.z * S;
    g += `<g id="dock">
      <circle cx="${dx}" cy="${dz}" r="20" fill="#ffffff" fill-opacity="0.95" stroke="#dbe3ef"/>
      <g transform="translate(${dx - 10}, ${dz - 10}) scale(0.83)" stroke="#4b5563" stroke-width="1.9"
         fill="none" stroke-linecap="round" stroke-linejoin="round">${ICONS.dock}</g>
    </g>
    <g id="robot">
      <circle cx="${dx}" cy="${dz}" r="9" fill="#4a90e2" stroke="#fff" stroke-width="2.5"/>
    </g>`;

    el.innerHTML = g;
    el.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    // 点击房间：选中高亮
    el.addEventListener('click', ev => {
      const g2 = ev.target.closest('.room-hit');
      document.querySelectorAll('.room-hit .room-fill').forEach(r => r.setAttribute('stroke-width', '2.5'));
      if (g2) {
        g2.querySelectorAll('.room-fill').forEach(r => r.setAttribute('stroke-width', '4'));
        g2.querySelectorAll('.room-fill').forEach(r => r.setAttribute('stroke', '#ffffff'));
      }
    });
  }
  const ROOM_NAMES = MAP_ROOMS.map(r => r.name);
  let showTrail = true;

  /* ---------------- 图片底图模式 ---------------- */
  let mapTipTimer = null;
  function showMapTip(name, sub) {
    const wrap = document.getElementById('mapwrap');
    if (!wrap) return;
    let tip = document.getElementById('mapTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'mapTip';
      wrap.appendChild(tip);
    }
    tip.innerHTML = `<b>${name}</b>${sub ? `<i>${sub}</i>` : ''}`;
    tip.classList.add('on');
    clearTimeout(mapTipTimer);
    mapTipTimer = setTimeout(() => tip.classList.remove('on'), 2600);
  }
  function initMapMode() {
    // 优先：用插件解密的真实栅格地图（含实时机器人/轨迹），天然对齐
    if (typeof WBLiveMap !== 'undefined') {
      const cv = document.getElementById('liveCanvas');
      if (cv) {
        const liveMap = new WBLiveMap(cv);
        // 点击真实地图上的房间：显示材质/地毯提示（与 SVG 模式一致的交互）
        liveMap.onRoomClick = (room) => {
          const metaRoom = MAP_ROOMS.find(r => r.name === room.name) || {};
          const bits = [];
          if (metaRoom.mat) bits.push(metaRoom.mat);
          const carpets = liveMap.carpetsForRoom(room);
          bits.push(carpets.length ? `本房间地毯 ${carpets.length} 处` : '无地毯');
          showMapTip(room.name, bits.join(' · '));
        };
        // 实时位置落到右侧卡片：显示实际房间和设备坐标，而不是固定的“充电座”
        liveMap.onPosition = (pos, room) => {
          if (!pos) return;
          const el = document.getElementById('roomNow');
          const pile = liveMap.meta && liveMap.meta.pile;
          const atDock = pile && Math.hypot(pos.x - pile[0], pos.y - pile[1]) < 250;
          if (el) el.textContent = atDock ? DOCK.name : (room ? room.name : '地图内');
          const coord = document.getElementById('coordNow');
          if (coord) coord.textContent = `坐标 ${Math.round(pos.x)}, ${Math.round(pos.y)} · 朝向 ${Math.round(Number(pos.yaw || 0) / 10) % 360}°`;
        };
        liveMap.init().then(ok => {
          if (!ok) return;               // 取不到则退回抓屏底图
          document.getElementById('map').style.display = 'none';
          document.getElementById('mapimgwrap').style.display = 'none';
          cv.style.display = 'block';
          window.__wbLiveMap = liveMap;  // 供 renderRobot 判断是否跳过 SVG 机器人
          // 真实地图地毯数（来自解密地图的多边形，比户型推算更准）
          const rugEl = document.getElementById('rugCount');
          if (rugEl) rugEl.textContent = liveMap.carpets.length;
          // 画布尺寸随容器变化，重绘以保证清晰度与正确缩放
          const ro = new ResizeObserver(() => liveMap.draw());
          ro.observe(document.getElementById('mapwrap'));
          liveMap.refreshTrail();
          setInterval(() => liveMap.refreshTrail(), 4000);
        });
      }
    }
    if (!MAP_BG || !MAP_BG.src) return;
    const probe = new Image();
    probe.onload = () => {
      // 真实栅格地图已启用时不覆盖
      if (window.__wbLiveMap) return;
      const wrap = document.getElementById('mapimgwrap');
      const img = document.getElementById('mapimg');
      const mapbox = document.getElementById('mapimgbox');
      document.getElementById('map').style.display = 'none';
      img.src = MAP_BG.src;
      wrap.style.display = 'flex';
      // 按容器尺寸等比缩放，热区用百分比，跟图片严格对齐
      const fit = () => {
        const host = wrap.parentElement;
        const r = (img.naturalWidth || 1068) / (img.naturalHeight || 1262);
        let w = host.clientWidth, h = host.clientHeight;
        let bw = w, bh = w / r;
        if (bh > h) { bh = h; bw = h * r; }
        mapbox.style.width = Math.floor(bw) + 'px';
        mapbox.style.height = Math.floor(bh) + 'px';
      };
      img.onload = fit;
      if (img.complete) fit();
      window.addEventListener('resize', fit);
      const box = document.getElementById('hotspots');
      box.innerHTML = '';
      (MAP_BG.hotspots || []).forEach(h => {
        const d = document.createElement('div');
        d.className = 'hotspot';
        d.dataset.name = h.name;
        d.style.left = h.x + '%';
        d.style.top = h.y + '%';
        d.style.width = h.w + '%';
        d.style.height = h.d + '%';
        // 地图本身已带房间名，这里不再重复标注；点击显示材质/地毯
        d.addEventListener('click', () => {
          document.querySelectorAll('.hotspot').forEach(x => x.classList.remove('on'));
          d.classList.add('on');
          const room = MAP_ROOMS.find(r => r.name === h.name) || {};
          const bits = [];
          if (room.mat) bits.push(room.mat);
          if (carpetRooms()[h.name]) bits.push('有地毯');
          showMapTip(h.name, bits.join(' · '));
        });
        box.appendChild(d);
      });
    };
    probe.src = MAP_BG.src;
  }

  /* ---------------- 机器人实时位置 / 轨迹 ---------------- */
  const CAL_KEY = 'wb_vac_cal_v1';
  const TRAIL_KEY = 'wb_vac_trail_v1';
  let cal = null;
  try { cal = JSON.parse(localStorage.getItem(CAL_KEY) || 'null'); } catch (e) { cal = null; }

  function parsePos(s) {
    if (!s) return null;
    const t = String(s).trim();
    if (t === '' || t === 'unknown' || t === 'unavailable') return null;
    if (t[0] === '{') {
      try {
        const o = JSON.parse(t);
        const x = Number(o.x ?? o.posX ?? o.px), y = Number(o.y ?? o.posY ?? o.py);
        if (isFinite(x) && isFinite(y)) return { x, y, a: Number(o.a ?? o.angle ?? 0) || 0 };
      } catch (e) { /* 落到下面按分隔符解析 */ }
    }
    const nums = t.split(/[,;\s|]+/).map(Number).filter(v => isFinite(v));
    if (nums.length >= 2) return { x: nums[0], y: nums[1], a: nums[2] || 0 };
    return null;
  }

  function updateCal(x, y) {
    if (CAL_OVERRIDE) { cal = CAL_OVERRIDE; return; }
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
    const w = Math.max(0.001, cal.maxX - cal.minX);
    const h = Math.max(0.001, cal.maxY - cal.minY);
    const fx = (x - cal.minX) / w, fy = (y - cal.minY) / h;
    if (fx < -0.15 || fx > 1.15 || fy < -0.15 || fy > 1.15) return null;
    return { x: fx * PLAN_SIZE.w, z: fy * PLAN_SIZE.d };
  }

  let trail = [];
  try { trail = JSON.parse(localStorage.getItem(TRAIL_KEY) || '[]') || []; } catch (e) { trail = []; }

  function pushPoint(p) {
    const last = trail[trail.length - 1];
    if (last && Math.abs(last[0] - p.x) < 0.06 && Math.abs(last[1] - p.z) < 0.06) return;
    trail.push([p.x, p.z]);
    if (trail.length > 600) trail = trail.slice(-600);
    try { localStorage.setItem(TRAIL_KEY, JSON.stringify(trail)); } catch (e) { }
  }

  /* ---------------- 插件轨迹（custom_components/xiaomi_vacuum_trail） ----------------
   * 插件在云端攒点后落盘，这里通过 WebSocket 拿；拿不到就退回本地累积的 trail。
   * 插件给的是设备坐标，按自身包围盒归一化到户型坐标（定标由包围盒决定）。 */
  let pluginPts = [];
  async function fetchPluginTrail() {
    const h = getHass();
    if (!h || !h.callWS) return;
    try {
      const r = await h.callWS({ type: 'xiaomi_vacuum_trail/trail' });
      if (r && Array.isArray(r.points) && r.points.length >= 20) {
        const xs = r.points.map(p => p[0]), ys = r.points.map(p => p[1]);
        const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
        const y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        const w = Math.max(x1 - x0, 0.001), hh = Math.max(y1 - y0, 0.001);
        pluginPts = r.points.map(p => [
          ((p[0] - x0) / w) * PLAN_SIZE.w,
          ((p[1] - y0) / hh) * PLAN_SIZE.d
        ]);
      }
    } catch (e) { /* 插件未安装时忽略 */ }
  }
  fetchPluginTrail();
  setInterval(fetchPluginTrail, 10000);

  const FAKE = new URLSearchParams(location.search).has('fake');
  function renderRobot() {
    const layer = document.getElementById('robotLayer');
    if (!layer) return;
    if (FAKE) {
      trail = [[1.2, 5.0], [2.0, 4.5], [2.9, 5.1], [3.4, 6.0], [2.6, 7.1], [1.6, 7.7], [1.0, 6.5], [0.8, 5.4]];
      let d = '';
      trail.forEach((p, i) => { d += (i ? 'L' : 'M') + (p[0] * S).toFixed(1) + ' ' + (p[1] * S).toFixed(1); });
      layer.innerHTML = `<path d="${d}" fill="none" stroke="#ff8a1f" stroke-opacity="0.8" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${0.8 * S}" cy="${5.4 * S}" r="18" fill="#4a90e2" fill-opacity="0.16"/>
        <circle cx="${0.8 * S}" cy="${5.4 * S}" r="8.5" fill="#4a90e2" stroke="#fff" stroke-width="2.5"/>`;
      return;
    }
    const pos = parsePos(stateOf(VPOS));
    const st = stateOf(VSTATE);
    if (pos) updateCal(pos.x, pos.y);
    let g = '';
    // 轨迹
    const drawSrc = pluginPts.length > 1 ? pluginPts : trail;
    if (drawSrc.length > 1 && showTrail) {
      let d = '';
      drawSrc.forEach((p, i) => { d += (i ? 'L' : 'M') + (p[0] * S).toFixed(1) + ' ' + (p[1] * S).toFixed(1); });
      g += `<path d="${d}" fill="none" stroke="#ff8a1f" stroke-opacity="0.75" stroke-width="2.4"
        stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
    }
    const plan = pos ? devToPlan(pos.x, pos.y) : null;
    if (plan) {
      pushPoint(plan);
      g += `<g pointer-events="none">
        <circle cx="${plan.x * S}" cy="${plan.z * S}" r="18" fill="#4a90e2" fill-opacity="0.16"/>
        <circle cx="${plan.x * S}" cy="${plan.z * S}" r="8.5" fill="#4a90e2" stroke="#ffffff" stroke-width="2.5"/>
      </g>`;
    }
    layer.innerHTML = g;
    const btn = document.getElementById('trailBtn');
    if (btn) {
      btn.style.display = trail.length ? '' : 'none';
      btn.classList.toggle('off', !showTrail);
      btn.textContent = showTrail ? '轨迹' : '轨迹关';
    }
  }

  /* ---------------- 扫地机实测：房间/地毯 ---------------- */
  function parseJSON(str, fb) {
    if (!str || str === 'unknown' || str === 'unavailable') return fb;
    try { return JSON.parse(str); } catch (e) { return fb; }
  }
  function carpetRooms() {
    const list = parseJSON(stateOf(VCARPET), []) || [];
    const info = parseJSON(stateOf(VROOM), {}) || {};
    const id2name = {};
    (info.rooms || []).forEach(r => { id2name[String(r.id)] = r.name; });
    const set = {};
    list.forEach(c => { set[id2name[String(c.rid)] || String(c.rid)] = true; });
    return set;
  }
  function segmentedRooms() {
    const info = parseJSON(stateOf(VROOM), {}) || {};
    const set = {};
    (info.rooms || []).forEach(r => { set[r.name] = true; });
    return set;
  }

  function renderSegmented() {
    const layer = document.getElementById('segLayer');
    if (!layer) return;
    const seg = segmentedRooms();
    let g = '';
    for (const room of MAP_ROOMS) {
      if (seg[room.name]) {
        const sub = document.getElementById('sub-' + room._idx);
        if (sub && sub.dataset.mat) sub.textContent = sub.dataset.mat;
        continue;
      }
      const big = room.rects.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0];
      const [cx, cz] = rectCenter(room);
      g += `<rect x="${big[0] * S + 4}" y="${big[1] * S + 4}" width="${big[2] * S - 8}" height="${big[3] * S - 8}"
        rx="9" fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="2" stroke-dasharray="6 6" pointer-events="none"/>`;
      const sub = document.getElementById('sub-' + room._idx);
      if (sub) sub.textContent = (sub.dataset.mat ? sub.dataset.mat + ' · ' : '') + '未分区';
    }
    layer.innerHTML = g;
  }

  function renderCarpets() {
    const layer = document.getElementById('carpetLayer');
    if (!layer) return;
    const set = carpetRooms();
    let g = '';
    let n = 0;
    for (const room of MAP_ROOMS) {
      if (!set[room.name]) continue;
      n++;
      for (const [x, z, w, d] of room.rects) {
        g += `<rect x="${x * S + 10}" y="${z * S + 10}" width="${w * S - 20}" height="${d * S - 20}"
          rx="7" fill="url(#carpetPattern)" pointer-events="none"/>`;
      }
      const big = room.rects.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0];
      const bx = (big[0] + big[2]) * S - 46, by = big[1] * S + 8;
      g += `<g pointer-events="none">
        <rect x="${bx}" y="${by}" width="38" height="16" rx="8" fill="#ffffff" fill-opacity="0.92"/>
        <text class="rugtag" x="${bx + 19}" y="${by + 11.5}" text-anchor="middle">地毯</text>
      </g>`;
    }
    layer.innerHTML = g;
    // 真实地图模式下地毯数来自解密多边形，别用示意图的房间推算覆盖它
    const el = document.getElementById('rugCount');
    if (el && !window.__wbLiveMap) el.textContent = n;
  }

  /* ---------------- 右侧信息 ---------------- */
  const VSTXT = { cleaning: '清扫中', docked: '充电中', returning: '回充中', paused: '已暂停', idle: '待机', error: '故障', unknown: '未连接' };

  function fmtArea() {
    const raw = numOf(V.area);
    if (raw == null) return '--';
    // 单位 0.01 m²
    return (raw / 100).toFixed(1) + ' m²';
  }
  function fmtLast() {
    const ts = numOf(V.lastClean);
    if (!ts) return '--';
    const d = new Date(ts * 1000);
    const now = new Date();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (d.toDateString() === now.toDateString()) return hm;
    return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
  }

  function renderSide() {
    const st = stateOf(V.vac);
    const bat = numOf(V.battery);
    const charging = stateOf(V.charging);
    $('#sideName').textContent = V.name;
    $('#sideSub').textContent = (VSTXT[st] || st || '--') + (charging === 'Charging' && st !== 'docked' ? ' · 充电中' : '');
    $('#vsub').textContent = (VSTXT[st] || '--') + (bat != null ? ' · 电量 ' + Math.round(bat) + '%' : '');
    $('#sideBat').textContent = bat == null ? '--%' : Math.round(bat) + '%';
    $('#sideState').textContent = st === 'cleaning' ? '清扫中' : '全部';
    $('#statArea').textContent = fmtArea();
    $('#statTime').textContent = fmtLast();
    // 真实地图已拿到实时坐标时，房间名交给 onPosition 更新，避免被状态刷新覆盖
    if (!window.__wbLiveMap || !window.__wbLiveMap.position) {
      $('#roomNow').textContent = st === 'docked' ? DOCK.name : '清扫中';
    }
    $('#actPlay').innerHTML = (st === 'cleaning' ? svg('pause') : svg('play')) + '<span>' + (st === 'cleaning' ? '暂停' : '启动') + '</span>';
    $('#actDock').innerHTML = svg('dock') + '<span>回充</span>';
    $('#actWash').innerHTML = svg('wash') + '<span>洗拖布</span>';
    $('#actWater').innerHTML = svg('water') + '<span>水量</span>';
    $('#actLayer').innerHTML = svg('layers') + '<span>图层</span>';
    const q = $('#quick');
    if (q) {
      const rows = [
        ['扫拖模式', `select.${VAC_KEY}_sweep_mop_type_p_2_4`],
        ['拖地水量', `select.${VAC_KEY}_mop_water_output_level_p_2_10`],
        ['自动集尘', `switch.${VAC_KEY}_auto_dust_arrest_p_2_32`]
      ];
      q.innerHTML = rows.map(([label, eid]) => {
        const val = eid.startsWith('switch.') ? (stateOf(eid) === 'on' ? '开启' : '关闭') : (stateOf(eid) || '--');
        return `<div class="q" data-setting="${eid}" title="点击跳转到该设置"><span>${label}</span><b>${val}</b></div>`;
      }).join('');
    }
  }

  /* ---------------- 模式 ---------------- */
  function renderModes() {
    const cur = stateOf(`select.${VAC_KEY}_sweep_mop_type_p_2_4`);
    document.querySelectorAll('#modes button').forEach(b => {
      const t = b.getAttribute('data-mode');
      const on = (t === '扫拖同时' && /同步|同时|both/.test(cur || ''))
        || (t === '只扫地' && /仅扫|只扫/.test(cur || ''))
        || (t === '先扫后拖' && /先扫后拖|仅拖|只拖/.test(cur || ''));
      b.classList.toggle('on', !!on);
      b.innerHTML = svg(MODE_BUTTONS.find(m => m.t === t).icon, 14) + t;
    });
  }

  /* ---------------- 设置页 ---------------- */
  let selectsBuilt = false;
  function renderSettings() {
    const box = $('#settings');
    if (!selectsBuilt) {
      let html = '';
      for (const s of SETTINGS) {
        html += `<div class="srow"><div class="k">${s.k}</div>
          <select data-e="${s.e}"></select></div>`;
      }
      for (const s of SWITCHES) {
        html += `<div class="srow"><div class="k">${s.k}</div>
          <button class="sw" data-sw="${s.e}"></button></div>`;
      }
      box.innerHTML = html;
      box.addEventListener('change', e => {
        const sel = e.target.closest('select');
        if (sel) call('select', 'select_option', { entity_id: sel.getAttribute('data-e'), option: sel.value });
      });
      box.addEventListener('click', e => {
        const sw = e.target.closest('[data-sw]');
        if (sw) call('switch', 'toggle', { entity_id: sw.getAttribute('data-sw') });
      });
      selectsBuilt = true;
    }
    for (const s of SETTINGS) {
      const sel = box.querySelector(`select[data-e="${s.e}"]`);
      if (!sel) continue;
      const opts = attrOf(s.e, 'options') || (DEMO_ATTRS[s.e] && DEMO_ATTRS[s.e].options) || [];
      if (sel.dataset.opts !== opts.join('|')) {
        sel.dataset.opts = opts.join('|');
        sel.innerHTML = opts.map(o => `<option value="${o}">${o}</option>`).join('');
      }
      const cur = stateOf(s.e);
      if (cur && sel.value !== cur) sel.value = cur;
    }
    for (const s of SWITCHES) {
      const sw = box.querySelector(`[data-sw="${s.e}"]`);
      if (sw) sw.classList.toggle('on', stateOf(s.e) === 'on');
    }
  }

  /* ---------------- 基站页 ---------------- */
  let baseBuilt = false;
  function renderBase() {
    const box = $('#basePanel');
    if (!baseBuilt) {
      box.innerHTML = `<div class="btnrow">${BASE_ACTIONS.map(a =>
        `<button class="act2" data-btn="${a.e}">${svg(a.icon, 20)}${a.t}</button>`).join('')}</div>`;
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-btn]');
        if (b) call('button', 'press', { entity_id: b.getAttribute('data-btn') });
      });
      baseBuilt = true;
    }
  }

  /* ---------------- 耗材页 ---------------- */
  function renderMats() {
    let html = '';
    for (const m of MATS) {
      const life = numOf(m.life);
      const left = numOf(m.left);
      const pct = life == null ? 0 : Math.max(0, Math.min(100, life));
      const cls = pct < 20 ? 'low' : pct < 50 ? 'warn' : '';
      html += `<div class="mat" data-e="${m.life}" title="点击查看详情">
        <div class="t"><b>${m.k}</b><span>剩余 ${left == null ? '--' : left + ' ' + m.unit} · ${pct}%</span></div>
        <div class="bar ${cls}"><i style="width:${pct}%"></i></div>
        <button class="mat-reset" data-reset="${m.reset}" title="更换耗材后重置寿命">重置寿命</button>
      </div>`;
    }
    const st = stateOf(V.vac);
    html += `<div class="srow" style="margin-top:2px">
      <div class="k">上次清扫<small>${fmtLast()}</small></div>
      <div class="k" style="text-align:right">清扫面积<small>${fmtArea()}</small></div>
    </div>`;
    $('#matsPanel').innerHTML = html;
  }

  /* ---------------- 交互 ---------------- */
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    const tab = b.getAttribute('data-tab');
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + tab));
    if (tab === 'settings') renderSettings();
    if (tab === 'base') renderBase();
    if (tab === 'mats') renderMats();
  });

  $('#modes').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    const t = b.getAttribute('data-mode');
    const m = MODE_BUTTONS.find(x => x.t === t);
    const opt = t === '扫拖同时' ? '扫拖同步' : t;
    const cur = stateOf(`select.${VAC_KEY}_sweep_mop_type_p_2_4`) || '';
    if (cur !== opt) {
      call('select', 'select_option', {
        entity_id: `select.${VAC_KEY}_sweep_mop_type_p_2_4`,
        option: opt
      });
    }
    call('button', 'press', { entity_id: m.btn });
    setTimeout(sync, 600);
  });

  $('#actPlay').addEventListener('click', () => {
    const st = stateOf(V.vac);
    if (st === 'cleaning') call('vacuum', 'pause', { entity_id: V.vac });
    else if (st === 'paused') call('vacuum', 'start', { entity_id: V.vac });
    else call('vacuum', 'start', { entity_id: V.vac });
    setTimeout(sync, 800);
  });
  $('#actDock').addEventListener('click', () => {
    call('vacuum', 'return_to_base', { entity_id: V.vac });
    setTimeout(sync, 800);
  });
  $('#actWash').addEventListener('click', () => {
    call('button', 'press', { entity_id: `button.${VAC_KEY}_back_mop_wash_a_2_36` });
  });
  $('#actWater').addEventListener('click', () => {
    const eid = `select.${VAC_KEY}_mop_water_output_level_p_2_10`;
    const opts = attrOf(eid, 'options') || (DEMO_ATTRS[eid] && DEMO_ATTRS[eid].options) || [];
    if (!opts.length) return;
    const cur = stateOf(eid);
    const i = Math.max(0, opts.indexOf(cur));
    call('select', 'select_option', { entity_id: eid, option: opts[(i + 1) % opts.length] });
    setTimeout(sync, 500);
  });
  $('#actLayer').addEventListener('click', () => {
    call('switch', 'toggle', { entity_id: `switch.${VAC_KEY}_carpet_display_p_2_22` });
  });
  $('#liveBtn').addEventListener('click', () => {
    // 该机型没有机器人摄像头，改为弹出设备详情
    if (window.__wbUI) window.__wbUI.openInfo(V.vac);
  });

  /* ---------------- 补充交互：地图锁定 / 信息块 / 快捷行 / 耗材 ---------------- */
  const ui = window.__wbUI;
  function info(entityId) { if (ui) ui.openInfo(entityId); }

  // 地图锁定：锁定后禁用滚轮/点击选房间，防止误触；再点解锁
  let mapLocked = false;
  const lockBadge = document.getElementById('lockBadge');
  if (lockBadge) lockBadge.addEventListener('click', () => {
    mapLocked = !mapLocked;
    lockBadge.classList.toggle('locked', mapLocked);
    lockBadge.title = mapLocked ? '地图已锁定，点击解锁' : '锁定地图：禁止误触缩放/选房间';
    const lm = window.__wbLiveMap;
    if (lm) lm.opts.locked = mapLocked;
    if (ui) ui.toast(mapLocked ? '地图已锁定' : '地图已解锁');
  });

  // 右侧信息：电量 / 状态 / 坐标 → 设备详情
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('.side .row1') || t.closest('.side .name') || t.closest('.side .coord')) {
      info(V.vac); return;
    }
    // 上次面积 / 上次清扫 → 跳到耗材与记录页
    if (t.closest('.stats > div')) {
      const tab = document.querySelector('#tabs [data-tab="mats"]');
      if (tab) tab.click();
      return;
    }
    // 所在房间 → 地图定位到该房间
    if (t.closest('.roomnow')) {
      const name = (document.getElementById('roomNow') || {}).textContent || '';
      const lm = window.__wbLiveMap;
      if (lm && lm.focusRoom(name.trim())) {
        if (ui) ui.toast('已定位：' + name);
      } else if (lm && lm.position) {
        lm.setZoom(2);
        if (ui) ui.toast('已放大到机器人附近');
      } else if (ui) ui.toast('当前位置未落在已建图房间');
      return;
    }
    // 快捷行 → 跳到清洁设置并高亮对应项
    const q = t.closest('.quick .q[data-setting]');
    if (q) {
      const tab = document.querySelector('#tabs [data-tab="settings"]');
      if (tab) tab.click();
      const key = q.getAttribute('data-setting');
      setTimeout(() => {
        const row = document.querySelector(`#settings [data-e="${key}"]`) || document.querySelector(`#settings [data-sw="${key}"]`);
        if (row) {
          row.scrollIntoView({ block: 'center', behavior: 'smooth' });
          row.style.outline = '2px solid #4a90e2';
          setTimeout(() => { row.style.outline = ''; }, 2200);
        }
      }, 120);
      return;
    }
    // 耗材卡 → 打开对应寿命传感器详情；重置按钮 → 调用重置动作
    const reset = t.closest('[data-reset]');
    if (reset) {
      call('button', 'press', { entity_id: reset.getAttribute('data-reset') });
      if (ui) ui.toast('已发送耗材重置指令');
      return;
    }
    const mat = t.closest('.mat[data-e]');
    if (mat) { info(mat.getAttribute('data-e')); return; }
  });

  /* 地图缩放 */
  let zoom = 1;
  const VB = { x: -16, y: -16, w: 1142, h: 1062 };
  function applyZoom() {
    const svgEl = $('#map');
    const w = VB.w / zoom, h = VB.h / zoom;
    const cx = VB.x + VB.w / 2, cy = VB.y + VB.h / 2;
    svgEl.setAttribute('viewBox', `${cx - w / 2} ${cy - h / 2} ${w} ${h}`);
  }
  const trailBtn = document.getElementById('trailBtn');
  if (trailBtn) trailBtn.addEventListener('click', () => {
    showTrail = !showTrail;
    // 真实栅格地图模式：切换 liveMap 轨迹与按钮态；同时同步给 SVG 模式
    const lm = window.__wbLiveMap;
    if (lm) { lm.opts.showTrail = showTrail; lm.draw(); }
    renderRobot();
    trailBtn.classList.toggle('off', !showTrail);
    trailBtn.textContent = showTrail ? '轨迹' : '轨迹关';
  });

  $('#zoomIn').addEventListener('click', () => {
    const lm = window.__wbLiveMap;
    if (lm) { lm.setZoom(lm.zoom * 1.25); return; }
    zoom = Math.min(2.2, zoom * 1.2); applyZoom();
  });
  $('#zoomOut').addEventListener('click', () => {
    const lm = window.__wbLiveMap;
    if (lm) { lm.setZoom(lm.zoom / 1.25); return; }
    zoom = Math.max(0.7, zoom / 1.2); applyZoom();
  });

  // 房间名/材质标注开关（真实栅格地图模式）
  let labelsOn = true;
  const labelToggle = document.getElementById('labelToggle');
  if (labelToggle) labelToggle.addEventListener('click', () => {
    labelsOn = !labelsOn;
    const lm = window.__wbLiveMap;
    if (lm) { lm.opts.showLabels = labelsOn; lm.draw(); }
    labelToggle.classList.toggle('off', !labelsOn);
    const st = document.getElementById('labelState');
    if (st) st.textContent = labelsOn ? '开' : '关';
  });

  /* ---------------- 主循环 ---------------- */
  function sync() {
    renderSide();
    renderModes();
    renderCarpets();
    renderSegmented();
    renderRobot();
    if (document.querySelector('#pane-settings.on')) renderSettings();
    if (document.querySelector('#pane-mats.on')) renderMats();
  }

  buildMap();
  applyZoom();
  initMapMode();
  // 直接打开某个页签（?tab=settings|base|mats），方便调试
  const presetTab = new URLSearchParams(location.search).get('tab');
  if (presetTab) {
    const b = document.querySelector(`#tabs [data-tab="${presetTab}"]`);
    if (b) b.click();
  }
  document.querySelectorAll('#modes button').forEach(b => {
    b.innerHTML = svg(MODE_BUTTONS.find(m => m.t === b.getAttribute('data-mode')).icon, 14) + b.getAttribute('data-mode');
  });
  sync();
  setInterval(sync, 2000);

  if (new URLSearchParams(location.search).has('dbg')) {
    setTimeout(() => {
      const wrap = document.querySelector('.mapwrap');
      const box = document.getElementById('mapimgbox');
      const info = {
        win: [window.innerWidth, window.innerHeight],
        bodyH: document.body.scrollHeight,
        pageH: document.querySelector('.page').offsetHeight,
        wrap: wrap ? [wrap.clientWidth, wrap.clientHeight, wrap.offsetHeight] : null,
        box: box ? [box.offsetWidth, box.offsetHeight] : null
      };
      const el = document.createElement('pre');
      el.id = 'dbgOut';
      el.textContent = 'DBG ' + JSON.stringify(info);
      document.body.appendChild(el);
      document.title = 'DBG';
    }, 900);
  }

  function reportHeight() {
    try { window.parent.postMessage({ type: 'wb-page-height', height: Math.ceil(document.body.scrollHeight) }, '*'); } catch (e) { }
  }
  setTimeout(reportHeight, 80);
})();
