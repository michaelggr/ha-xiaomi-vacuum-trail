/*
 * 真实地图渲染核心：从 xiaomi_vacuum_trail 插件取解密后的栅格/轨迹/位置，
 * 用 Canvas 画出米家真实地图，并叠加机器人与清扫轨迹。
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

  function getHass() {
    try {
      const el = window.parent.document.querySelector('home-assistant');
      return (el && el.hass) || null;
    } catch (e) { return null; }
  }

  async function zlibInflate(base64) {
    // base64 -> Uint8Array
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    // DecompressionStream('deflate') 对应 zlib 包装
    const ds = new DecompressionStream('deflate');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  class WBLiveMap {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = Object.assign({ robotColor: '#e53935', trailColor: '#ff9800',
                                  showTrail: true }, opts);
      this.grid = null;       // Uint8Array
      this.width = 0;
      this.height = 0;
      this.meta = null;
      this.trail = [];
      this.position = null;
      this.hash = null;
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
        this.meta = extras.meta;
        this.extras = extras.extras;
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
        this.trail = r.points || [];
        this.position = r.position || null;
        this.draw();
      } catch (e) { /* 忽略 */ }
    }

    toPixel(x, y) {
      const m = this.meta || {};
      const res = m.resolution || 50;
      const ox = (m.origin || [0, 0])[0], oy = (m.origin || [0, 0])[1];
      return [(x - ox) / res, (y - oy) / res];
    }

    draw() {
      if (!this.grid) return;
      const c = this.canvas, ctx = this.ctx;
      const w = this.width, h = this.height;
      c.width = w; c.height = h;

      // 画栅格底图
      const img = ctx.createImageData(w, h);
      for (let i = 0; i < this.grid.length; i++) {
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
      ctx.putImageData(img, 0, 0);

      // 轨迹
      if (this.opts.showTrail && this.trail.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = this.opts.trailColor;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        this.trail.forEach((pt, i) => {
          const [px, py] = this.toPixel(pt[0], pt[1]);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // 充电座
      if (this.meta && this.meta.pile) {
        const [px, py] = this.toPixel(this.meta.pile[0], this.meta.pile[1]);
        ctx.fillStyle = '#2196f3';
        ctx.fillRect(px - 3, py - 3, 6, 6);
      }

      // 机器人（带朝向箭头）
      if (this.position) {
        const [px, py] = this.toPixel(this.position.x, this.position.y);
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = this.opts.robotColor;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  global.WBLiveMap = WBLiveMap;
})(window);
