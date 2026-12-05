/*
 * 真实地图渲染核心：从 xiaomi_vacuum_trail 集成取解密后的栅格/轨迹/位置，
 * 用 Canvas 画出米家真实地图，叠加房间名/地面材质/地毯，并支持点击房间交互。
 *
 * 坐标换算（与官方解析器一致）：
 *   图像像素 = (设备坐标 - origin) / resolution
 * 栅格字节值：0=外部 1=扫描 4/6/7/8/9/11/15/16/17/18=房间 127=地板 128=墙
 */
(function (global) {
  'use strict';

  // 房间配色（按 grid_id 取模，保证相邻房间不同色）
  const ROOM_COLORS = [
    '#f4c7c3', '#cfe0f5', '#d7efd5', '#f9e7b6', '#e6d7f5',
    '#f8d9bf', '#c9eeeb', '#e8d2ef', '#d4e6c9', '#cdd6f0',
  ];

  // 设备坐标 -> 像素（供外部复用）
  function toPixel(x, y, meta) {
    const res = (meta && meta.resolution) || 50;
    const ox = ((meta && meta.origin) || [0, 0])[0];
    const oy = ((meta && meta.origin) || [0, 0])[1];
    return [(x - ox) / res, (y - oy) / res];
  }

  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      if (el && el.hass) return el.hass;
    } catch (e) { /* 独立打开页面时走本地连接 */ }
    return window.__wbHass || null;
  }

  // 射线法：判断设备坐标点是否落在地毯多边形里
  function pointInPolygon(x, y, poly) {
    if (!Array.isArray(poly) || poly.length < 6) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
      const xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  async function zlibInflate(base64) {
    // base64 -> Uint8Array -> DecompressionStream('deflate')（zlib 包装）
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ds = new DecompressionStream('deflate');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  class WBLiveMap {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = Object.assign({
        robotColor: '#e53935', trailColor: '#ff9800', showTrail: true,
        showLabels: true, showCarpets: true,
      }, opts);
      this.grid = null;
      this.width = 0;
      this.height = 0;
      this.meta = null;
      this.extras = null;
      this.rooms = [];
      this.carpets = [];
      this.trail = [];
      this.position = null;
      this.hash = null;
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.selectedRoom = null;
      this.onRoomClick = null;        // 外部可注入：点击房间回调 (room)=>void
      this.onPosition = null;         // 外部可注入：实时位置回调 (pos, room)=>void
      this._bindInteractions();
    }

    async init() {
      const h = getHass();
      if (!h || !h.callWS) return false;
      try {
        const map = await h.callWS({ type: 'xiaomi_vacuum_trail/map' });
        if (!map || !map.grid) return false;
        this.hash = map.hash;
        this.width = map.width;
        this.height = map.height;
        this.grid = await zlibInflate(map.grid);
        const extras = await h.callWS({ type: 'xiaomi_vacuum_trail/extras' });
        this.meta = extras.meta || {};
        this.extras = extras.extras || {};
        this.rooms = this.extras.rooms || [];
        this.carpets = this.extras.carpets || [];
        this.draw();
        return true;
      } catch (e) {
        console.warn('WBLiveMap init failed', e);
        return false;
      }
    }

    async refreshTrail() {
      const h = getHass();
      if (!h || !h.callWS) return;
      try {
        const r = await h.callWS({ type: 'xiaomi_vacuum_trail/trail' });
        if (!r) return;
        // 地图 hash 变了说明底图更新，重新拉栅格
        if (r.map_hash && r.map_hash !== this.hash) {
          await this.init();
        }
        let pts = r.points || [];
        // 待机时当前 track 没点：从历史 track 里找最近一段有点的显示，
        // 避免地图上看不到任何清扫轨迹（后端 track_count 给出存档段数）
        if (!pts.length && (r.track_count || 0) > 0) {
          for (let i = 1; i <= Math.min(r.track_count, 8); i++) {
            const snap = await h.callWS({ type: 'xiaomi_vacuum_trail/trail', track: -1 - i });
            if (snap && (snap.points || []).length) { pts = snap.points; break; }
          }
        }
        // 轨迹累积：后端给的是本次清扫快照，前端按坐标去重合并成全程轨迹
        this._mergeTrail(pts);
        this.position = r.position || null;
        if (this.onPosition) {
          const room = this.position ? this.roomAt(this.position.x, this.position.y) : null;
          this.onPosition(this.position, room);
        }
        this.draw();
      } catch (e) { /* 忽略瞬时失败 */ }
    }

    _mergeTrail(pts) {
      // 用 2 格（100 设备单位）作为去重粒度，避免同点反复追加
      const seen = new Set();
      for (const p of this.trail) seen.add(Math.round(p[0] / 100) + ',' + Math.round(p[1] / 100));
      for (const p of pts) {
        const k = Math.round(p[0] / 100) + ',' + Math.round(p[1] / 100);
        if (seen.has(k)) continue;
        seen.add(k);
        this.trail.push([p[0], p[1]]);
      }
      // 上限防止无限增长（8 万点足够覆盖全屋多轮）
      if (this.trail.length > 80000) this.trail.splice(0, this.trail.length - 80000);
    }

    clearTrail() { this.trail = []; this.draw(); }

    toPixelXY(x, y) { return toPixel(x, y, this.meta); }

    // 某个房间内的地毯（用房间标签点做命中判断）
    carpetsForRoom(room) {
      if (!room || !Array.isArray(room.name_pos)) return [];
      return this.carpets.filter(c => pointInPolygon(room.name_pos[0], room.name_pos[1], c.p));
    }

    // 机器人当前所在房间：找不到分区时返回 null
    roomAt(x, y) {
      let best = null, bestD = Infinity;
      for (const room of this.rooms) {
        if (!room.name_pos) continue;
        const d = Math.hypot(x - room.name_pos[0], y - room.name_pos[1]);
        if (d < bestD) { bestD = d; best = room; }
      }
      // name_pos 是标签位置，不是严格边界；超过 4.5m 就认为不在任何已建图房间
      return best && bestD < 4500 ? best : null;
    }

    // 设备坐标点 -> 画布像素（含缩放/平移）
    toCanvas(x, y) {
      const [px, py] = this.toPixelXY(x, y);
      const c = this.canvas;
      const base = Math.min(c.width / this.width, c.height / this.height);
      const k = base * this.zoom;
      const ox = (c.width - this.width * k) / 2 + this.panX;
      const oy = (c.height - this.height * k) / 2 + this.panY;
      return [ox + px * k, oy + py * k, k];
    }

    _bindInteractions() {
      const c = this.canvas;
      // 点击房间：按 name_pos 找最近房间（阈值内命中）
      c.addEventListener('click', (ev) => {
        if (!this.meta || this.opts.locked) return;
        const rect = c.getBoundingClientRect();
        const sx = (ev.clientX - rect.left) * (c.width / rect.width);
        const sy = (ev.clientY - rect.top) * (c.height / rect.height);
        let best = null, bestD = 1e9;
        for (const room of this.rooms) {
          if (!room.name_pos) continue;
          const [cx, cy] = this.toCanvas(room.name_pos[0], room.name_pos[1]);
          const d = Math.hypot(sx - cx, sy - cy);
          if (d < bestD) { bestD = d; best = room; }
        }
        // 阈值随缩放放大（房间标签区域约 90 画布像素）
        const base = Math.min(c.width / (this.width || 1), c.height / (this.height || 1));
        if (best && bestD < 90 * base * this.zoom) {
          this.selectedRoom = best;
          this.draw();
          if (this.onRoomClick) this.onRoomClick(best);
        } else {
          this.selectedRoom = null;
          this.draw();
        }
      });
      // 双击缩放：放大/复位切换
      c.addEventListener('dblclick', (ev) => {
        ev.preventDefault();
        this.zoom = this.zoom >= 1.8 ? 1 : 2;
        this.panX = this.panY = 0;
        this.draw();
      });
      // 滚轮缩放（以指针为中心）
      c.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        if (this.opts.locked) return;
        const rect = c.getBoundingClientRect();
        const sx = (ev.clientX - rect.left) * (c.width / rect.width);
        const sy = (ev.clientY - rect.top) * (c.height / rect.height);
        const old = this.zoom;
        const next = Math.max(1, Math.min(4, old * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
        if (next === old) return;
        // 保持指针下的地图点不动
        const cx = c.width / 2, cy = c.height / 2;
        this.panX = sx - cx - (sx - cx - this.panX) * (next / old);
        this.panY = sy - cy - (sy - cy - this.panY) * (next / old);
        this.zoom = next;
        this.draw();
      }, { passive: false });
    }

    setZoom(z) { this.zoom = Math.max(1, Math.min(4, z)); this.panX = this.panY = 0; this.draw(); }

    // 定位到某个房间：选中并放大，便于"所在房间"等入口快速跳转
    focusRoom(name) {
      const room = this.rooms.find(r => r.name === name) || null;
      this.selectedRoom = room;
      if (room && room.name_pos) {
        const [px, py] = this.toPixelXY(room.name_pos[0], room.name_pos[1]);
        this.zoom = 2.2;
        // 平移使目标房间落在画布中心
        const c = this.canvas;
        const base = Math.min(c.width / this.width, c.height / this.height) * this.zoom;
        this.panX = c.width / 2 - px * base - (c.width - this.width * base) / 2;
        this.panY = c.height / 2 - py * base - (c.height - this.height * base) / 2;
      }
      this.draw();
      return !!room;
    }

    draw() {
      if (!this.grid) return;
      const c = this.canvas, ctx = this.ctx;
      const w = this.width, h = this.height;
      // 用 CSS 尺寸 * DPR 作为画布分辨率，保证缩放后清晰
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const cssW = c.clientWidth || w, cssH = c.clientHeight || h;
      if (c.width !== Math.round(cssW * dpr) || c.height !== Math.round(cssH * dpr)) {
        c.width = Math.round(cssW * dpr);
        c.height = Math.round(cssH * dpr);
      }
      ctx.clearRect(0, 0, c.width, c.height);
      const base = Math.min(c.width / w, c.height / h);
      const k = base * this.zoom;
      const ox = (c.width - w * k) / 2 + this.panX;
      const oy = (c.height - h * k) / 2 + this.panY;
      const px = (gx, gy) => [ox + gx * k, oy + gy * k];

      // 1) 栅格底图：用一个离屏 canvas 画原生分辨率，再整体缩放（imageSmoothing 关闭保持像素风）
      const off = document.createElement('canvas');
      off.width = w; off.height = h;
      const octx = off.getContext('2d');
      const img = octx.createImageData(w, h);
      for (let i = 0; i < this.grid.length && i < w * h; i++) {
        const v = this.grid[i];
        let rgb;
        if (v === 0) rgb = [238, 243, 250];        // 外部
        else if (v === 1) rgb = [205, 225, 255];   // 扫描区
        else if (v === 127) rgb = [226, 236, 247]; // 地板
        else if (v === 128) rgb = [120, 140, 165]; // 墙
        else if (v >= 10 && v <= 59) {
          const col = ROOM_COLORS[(v - 10) % ROOM_COLORS.length];
          rgb = [parseInt(col.slice(1,3),16), parseInt(col.slice(3,5),16), parseInt(col.slice(5,7),16)];
        } else {
          const col = ROOM_COLORS[v % ROOM_COLORS.length];
          rgb = [parseInt(col.slice(1,3),16), parseInt(col.slice(3,5),16), parseInt(col.slice(5,7),16)];
        }
        const p = i * 4;
        img.data[p] = rgb[0]; img.data[p+1] = rgb[1]; img.data[p+2] = rgb[2]; img.data[p+3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, ox, oy, w * k, h * k);
      ctx.imageSmoothingEnabled = true;

      // 2) 地面材质：房间名旁标注（材质来自 data.js MAP_ROOMS，与全屋户型一致）
      const matOf = (name) => {
        if (typeof MAP_ROOMS === 'undefined') return '';
        const r = MAP_ROOMS.find(x => x.name === name);
        return r ? (r.mat || '') : '';
      };

      // 3) 地毯多边形（设备坐标 -> 像素）
      if (this.opts.showCarpets) {
        for (const carpet of this.carpets) {
          const p = carpet.p || [];
          if (p.length < 6) continue;
          ctx.beginPath();
          for (let i = 0; i < p.length; i += 2) {
            const [cx, cy] = px(...this.toPixelXY(p[i], p[i + 1]));
            if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(120,144,180,.28)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(90,110,150,.55)';
          ctx.lineWidth = Math.max(1, 1.2 * this.zoom);
          ctx.stroke();
        }
      }

      // 4) 房间名 + 材质标签
      if (this.opts.showLabels) {
        const fs = Math.max(10, 11 * this.zoom);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const room of this.rooms) {
          if (!room.name_pos) continue;
          const [cx, cy] = px(...this.toPixelXY(room.name_pos[0], room.name_pos[1]));
          const sel = this.selectedRoom && this.selectedRoom.id === room.id;
          const mat = matOf(room.name);
          // 标签底板
          const label = room.name;
          ctx.font = `600 ${fs}px -apple-system, "PingFang SC", sans-serif`;
          const tw = ctx.measureText(label).width;
          const boxW = tw + 14, boxH = fs + 8;
          ctx.fillStyle = sel ? 'rgba(33,150,243,.95)' : 'rgba(255,255,255,.88)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 6);
          else ctx.rect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
          ctx.fill();
          ctx.fillStyle = sel ? '#fff' : '#454b57';
          ctx.fillText(label, cx, cy);
          // 材质副标签
          if (mat) {
            ctx.font = `${Math.max(8, fs - 2)}px -apple-system, "PingFang SC", sans-serif`;
            ctx.fillStyle = sel ? 'rgba(255,255,255,.9)' : '#6b7280';
            ctx.fillText(mat, cx, cy + boxH / 2 + fs * 0.75);
          }
        }
      }

      // 5) 轨迹（累积）
      if (this.opts.showTrail && this.trail.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = this.opts.trailColor;
        ctx.lineWidth = Math.max(1.2, 1.6 * this.zoom);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        this.trail.forEach((pt, i) => {
          const [cx, cy] = px(...this.toPixelXY(pt[0], pt[1]));
          if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
      }

      // 6) 充电座
      if (this.meta && this.meta.pile) {
        const [cx, cy] = px(...this.toPixelXY(this.meta.pile[0], this.meta.pile[1]));
        const r = Math.max(4, 5 * this.zoom);
        ctx.fillStyle = '#2196f3';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 7) 机器人（带朝向箭头）
      if (this.position) {
        const [cx, cy] = px(...this.toPixelXY(this.position.x, this.position.y));
        const r = Math.max(5, 6 * this.zoom);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = this.opts.robotColor;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // 朝向：yaw 单位是度*10（如 7853 ≈ 785° 取模 360）
        const yaw = Number(this.position.yaw || 0) / 10;
        const a = (yaw - 90) * Math.PI / 180;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r * 1.9, cy + Math.sin(a) * r * 1.9);
        ctx.strokeStyle = this.opts.robotColor;
        ctx.lineWidth = Math.max(1.5, 2 * this.zoom);
        ctx.stroke();
      }
    }
  }

  global.WBLiveMap = WBLiveMap;
  global.WBLiveMap.toPixel = toPixel;
})(window);
