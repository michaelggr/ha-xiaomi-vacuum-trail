/* =============================================================
 * 3D 户型渲染（three.js r128）
 * 等轴测剖切娃娃屋：墙体带门窗洞、玻璃、家具、房间暖光
 * 对外接口：FloorScene(canvas, {onRoomClick})
 * ============================================================= */
(function () {
  const T = window.THREE;

  const CX = 5.55;          // 平面中心 x
  const CZ = 5.15;          // 平面中心 z
  const WALL_H = 1.18;      // 剖切墙高（娃娃屋风格）
  const T_EXT = 0.12;       // 外墙厚
  const T_INT = 0.07;       // 内墙厚
  const DOOR_H = 1.08;      // 门洞高
  const WIN_B = 0.44;       // 窗台高
  const WIN_T = 1.10;       // 窗顶高

  /* ---------- 材质 ---------- */
  const M = {
    wall: new T.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.95, metalness: 0 }),
    wallIn: new T.MeshStandardMaterial({ color: 0xf0eade, roughness: 0.95, metalness: 0 }),
    base: new T.MeshStandardMaterial({ color: 0xcfc6b5, roughness: 0.95, metalness: 0 }),
    glass: new T.MeshPhysicalMaterial({
      color: 0xd9e9f0, transparent: true, opacity: 0.22, roughness: 0.06,
      metalness: 0, side: T.DoubleSide, depthWrite: false
    }),
    frame: new T.MeshStandardMaterial({ color: 0x8f9095, roughness: 0.45, metalness: 0.45 }),
    dark: new T.MeshStandardMaterial({ color: 0x3a3c42, roughness: 0.55 }),
    skirt: new T.MeshStandardMaterial({ color: 0xd8d1c4, roughness: 0.9, metalness: 0 })
  };

  const FLOORS = {
    wood: { color: 0xc9a173, tex: 'plank' },
    wood2: { color: 0xcfaa80, tex: 'plank' },
    tile: { color: 0xcac1ae, tex: 'tile' },
    bath: { color: 0xb2c6cb, tex: 'tile' },
    balcony: { color: 0xc1b6a1, tex: 'tile' }
  };

  function mat(color, rough) {
    return new T.MeshStandardMaterial({
      color: color, roughness: rough == null ? 0.86 : rough, metalness: 0.02
    });
  }

  /* ---------- 程序化贴图 ---------- */
  function plankTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#ddc9ab';
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      g.strokeStyle = 'rgba(120,96,66,0.18)';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
      const seam = (row % 2 ? 140 : 60);
      g.beginPath(); g.moveTo(seam, y); g.lineTo(seam, y + 64); g.stroke();
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = 'rgba(140,112,78,0.07)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(0, y + 10 + i * 11);
        g.bezierCurveTo(80, y + 8 + i * 11, 170, y + 15 + i * 11, 256, y + 9 + i * 11);
        g.stroke();
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    tex.encoding = T.sRGBEncoding;
    return tex;
  }

  function tileTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#dcd6c9';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(120,115,105,0.25)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 126, 126);
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.stroke();
    g.beginPath(); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke();
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    tex.encoding = T.sRGBEncoding;
    return tex;
  }

  const TEX = { plank: plankTexture(), tile: tileTexture() };

  function floorMaterial(kind, w, d) {
    const cfg = FLOORS[kind] || FLOORS.wood;
    const tex = TEX[cfg.tex].clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    if (cfg.tex === 'plank') tex.repeat.set(Math.max(1, w / 1.7), Math.max(1, d / 1.7));
    else tex.repeat.set(Math.max(1, w / 1.2), Math.max(1, d / 1.2));
    return new T.MeshStandardMaterial({ map: tex, color: cfg.color, roughness: 0.88, metalness: 0.02 });
  }

  /* ---------- 小工具 ---------- */
  function solids(group, w, h, d, x, y, z, material) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }
  function cyl(group, r, h, x, y, z, material, seg) {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, h, seg || 20), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  }

  /* ---------- 房间暖光贴图 ---------- */
  function glowTexture() {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(s / 2, s / 2, s * 0.05, s / 2, s / 2, s * 0.5);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, s, s);
    return new T.CanvasTexture(c);
  }

  /* =============================================================
   * 墙体：按网格线生成，自动开门洞 / 窗洞
   * ============================================================= */
  function roomAt(rooms, x, z) {
    for (const r of rooms) {
      if (x > r.x + 1e-4 && x < r.x + r.w - 1e-4 && z > r.z + 1e-4 && z < r.z + r.d - 1e-4) return r;
    }
    return null;
  }

  function buildWalls(group, rooms) {
    const lines = new Map();
    const push = (key, a, b) => {
      if (!lines.has(key)) lines.set(key, []);
      lines.get(key).push([a, b]);
    };
    for (const r of rooms) {
      push('h:' + r.z.toFixed(3), r.x, r.x + r.w);
      push('h:' + (r.z + r.d).toFixed(3), r.x, r.x + r.w);
      push('v:' + r.x.toFixed(3), r.z, r.z + r.d);
      push('v:' + (r.x + r.w).toFixed(3), r.z, r.z + r.d);
    }

    for (const [key, spans] of lines) {
      const parts = key.split(':');
      const dir = parts[0], line = parseFloat(parts[1]);
      const cuts = [];
      for (const sp of spans) cuts.push(sp[0], sp[1]);
      const uniq = Array.from(new Set(cuts.map(v => Number(v.toFixed(3))))).sort((p, q) => p - q);

      const cells = [];
      for (let i = 0; i < uniq.length - 1; i++) {
        const a = uniq[i], b = uniq[i + 1];
        if (b - a < 1e-4) continue;
        const mid = (a + b) / 2;
        let ra, rb;
        if (dir === 'h') { ra = roomAt(rooms, mid, line + 0.02); rb = roomAt(rooms, mid, line - 0.02); }
        else { ra = roomAt(rooms, line + 0.02, mid); rb = roomAt(rooms, line - 0.02, mid); }
        cells.push({ a, b, ra, rb });
      }

      const runs = [];
      for (const c of cells) {
        const last = runs[runs.length - 1];
        if (last && last.ra === c.ra && last.rb === c.rb && Math.abs(last.b - c.a) < 1e-4) last.b = c.b;
        else runs.push({ a: c.a, b: c.b, ra: c.ra, rb: c.rb });
      }

      for (const run of runs) {
        const hasA = !!run.ra, hasB = !!run.rb;
        if (!hasA && !hasB) continue;
        const ext = !(hasA && hasB);
        const len = run.b - run.a;
        if (len < 0.02) continue;

        const room = run.ra || run.rb;
        let side;
        if (dir === 'h') side = run.ra ? 'n' : 's';
        else side = run.ra ? 'w' : 'e';

        const openings = [];
        if (!ext) {
          if (len > 1.5) {
            const dw = Math.min(0.92, len - 0.7);
            openings.push({ a: (run.a + run.b) / 2 - dw / 2, b: (run.a + run.b) / 2 + dw / 2, kind: 'door' });
          }
        } else if (room && (room.win || []).indexOf(side) >= 0) {
          const ww = Math.min(1.9, len * 0.68);
          const c = (run.a + run.b) / 2;
          if (ww > 0.6) openings.push({ a: c - ww / 2, b: c + ww / 2, kind: 'window' });
        }

        makeWall(dir, line, run.a, run.b, ext ? T_EXT : T_INT, openings, ext ? M.wall : M.wallIn, group);
      }
    }
  }

  function makeWall(dir, line, a, b, thick, openings, material, group) {
    openings = openings.slice().sort((p, q) => p.a - q.a);
    let cursor = a;
    const seg = (s, e, y0, y1) => {
      if (e - s < 0.004 || y1 - y0 < 0.004) return;
      const h = y1 - y0;
      if (dir === 'h') {
        solids(group, e - s, h, thick, (s + e) / 2 - CX, y0 + h / 2, line - CZ, material);
        if (y0 === 0) solids(group, e - s, 0.05, thick + 0.02, (s + e) / 2 - CX, 0.025, line - CZ, M.skirt);
      } else {
        solids(group, thick, h, e - s, line - CX, y0 + h / 2, (s + e) / 2 - CZ, material);
        if (y0 === 0) solids(group, thick + 0.02, 0.05, e - s, line - CX, 0.025, (s + e) / 2 - CZ, M.skirt);
      }
    };
    for (const op of openings) {
      seg(cursor, op.a, 0, WALL_H);
      if (op.kind === 'door') {
        seg(op.a, op.b, DOOR_H, WALL_H);
      } else {
        seg(op.a, op.b, 0, WIN_B);
        seg(op.a, op.b, WIN_T, WALL_H);
        const gw = op.b - op.a, gh = WIN_T - WIN_B, fr = 0.04;
        const gm = new T.Mesh(new T.BoxGeometry(Math.max(gw - 0.06, 0.1), gh, thick * 0.3), M.glass);
        if (dir === 'h') gm.position.set((op.a + op.b) / 2 - CX, WIN_B + gh / 2, line - CZ);
        else { gm.rotation.y = Math.PI / 2; gm.position.set(line - CX, WIN_B + gh / 2, (op.a + op.b) / 2 - CZ); }
        group.add(gm);
        if (dir === 'h') {
          solids(group, gw, fr, thick * 1.1, (op.a + op.b) / 2 - CX, WIN_B, line - CZ, M.frame);
          solids(group, gw, fr, thick * 1.1, (op.a + op.b) / 2 - CX, WIN_T, line - CZ, M.frame);
          solids(group, fr * 0.9, gh, thick, (op.a + op.b) / 2 - CX, WIN_B + gh / 2, line - CZ, M.frame);
        } else {
          solids(group, thick * 1.1, fr, gw, line - CX, WIN_B, (op.a + op.b) / 2 - CZ, M.frame);
          solids(group, thick * 1.1, fr, gw, line - CX, WIN_T, (op.a + op.b) / 2 - CZ, M.frame);
          solids(group, thick, gh, fr * 0.9, line - CX, WIN_B + gh / 2, (op.a + op.b) / 2 - CZ, M.frame);
        }
      }
      cursor = op.b;
    }
    seg(cursor, b, 0, WALL_H);
  }

  /* =============================================================
   * 家具
   * ============================================================= */
  function furniturePiece(p) {
    const g = new T.Group();
    const w = p.w, d = p.d, h = p.h || 0.6;
    const color = p.c || 0xd9cdb9;
    const m = mat(color);

    switch (p.t) {
      case 'box':
        solids(g, w, h, d, 0, h / 2, 0, m);
        break;

      case 'rug': {
        const mesh = solids(g, w, 0.014, d, 0, 0.008, 0, mat(color, 1));
        mesh.castShadow = false;
        break;
      }

      case 'table': {
        solids(g, w, 0.055, d, 0, h - 0.027, 0, m);
        for (const sx of [-1, 1]) for (const sz of [-1, 1])
          solids(g, 0.055, h - 0.055, 0.055, sx * (w / 2 - 0.07), (h - 0.055) / 2, sz * (d / 2 - 0.07), m);
        break;
      }

      case 'chair': {
        const cm = mat(color);
        solids(g, 0.44, 0.06, 0.44, 0, 0.45, 0, cm);
        solids(g, 0.44, 0.46, 0.06, 0, 0.68, -0.19, cm);
        for (const sx of [-1, 1]) for (const sz of [-1, 1])
          solids(g, 0.04, 0.45, 0.04, sx * 0.18, 0.225, sz * 0.18, cm);
        break;
      }

      case 'sofa': {
        const sm = mat(color);
        const soft = mat(p.c2 || 0xdfd2bd);
        solids(g, w, 0.34, d, 0, 0.17, 0, sm);
        solids(g, w, 0.46, 0.16, 0, 0.55, -d / 2 + 0.08, sm);
        solids(g, 0.15, 0.3, d, -w / 2 + 0.075, 0.47, 0, sm);
        solids(g, 0.15, 0.3, d, w / 2 - 0.075, 0.47, 0, sm);
        const n = w > 2.2 ? 3 : 2;
        const cw = (w - 0.34) / n;
        for (let i = 0; i < n; i++)
          solids(g, cw - 0.06, 0.14, d - 0.24, -w / 2 + 0.17 + cw * (i + 0.5), 0.41, 0.02, soft);
        solids(g, 0.34, 0.3, 0.1, -w / 2 + 0.44, 0.6, -0.16, mat(0xe3d3ba));
        solids(g, 0.34, 0.3, 0.1, w / 2 - 0.44, 0.6, -0.16, mat(0xe3d3ba));
        break;
      }

      case 'bed': {
        const frame = mat(p.c || 0xa98050);
        solids(g, w + 0.06, 0.28, d + 0.06, 0, 0.14, 0, frame);
        solids(g, w, 0.2, d, 0, 0.42, 0, mat(0xf6f1e8, 0.95));
        solids(g, w, 0.1, d * 0.55, 0, 0.54, d * 0.2, mat(0xe7dfd0, 0.95));
        solids(g, w, 0.08, 0.14, 0, 0.55, d * 0.47, mat(0xe7dfd0, 0.95));
        solids(g, w * 0.34, 0.11, 0.32, -w * 0.24, 0.58, -d / 2 + 0.28, mat(0xfdfcf8, 0.95));
        if (w > 1.35) solids(g, w * 0.34, 0.11, 0.32, w * 0.24, 0.58, -d / 2 + 0.28, mat(0xfdfcf8, 0.95));
        solids(g, w + 0.08, 0.8, 0.07, 0, 0.4, -d / 2 - 0.02, frame);
        break;
      }

      case 'wardrobe': {
        const wm = mat(p.c || 0xb08e64);
        solids(g, w, h, d, 0, h / 2, 0, wm);
        if (d > w) {
          solids(g, w + 0.012, h * 0.96, 0.012, 0, h / 2, 0, mat(0x9b7a52));
          solids(g, 0.02, 0.26, 0.03, 0, h * 0.52, 0, M.frame);
        } else {
          solids(g, 0.012, h * 0.96, d + 0.012, 0, h / 2, 0, mat(0x9b7a52));
          solids(g, 0.03, 0.26, 0.02, 0, h * 0.52, 0, M.frame);
        }
        break;
      }

      case 'fridge': {
        solids(g, w, h, d, 0, h / 2, 0, mat(0xe4e6e8, 0.5));
        solids(g, w + 0.005, 0.012, d + 0.005, 0, h * 0.62, 0, mat(0xc9ccd0));
        solids(g, 0.03, 0.5, 0.02, w * 0.3, h * 0.72, d / 2 - 0.005, M.frame);
        break;
      }

      case 'washer': {
        solids(g, w, h, d, 0, h / 2, 0, mat(0xedeeef, 0.5));
        const ring = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.05, 26), mat(0xb4b9bd, 0.4));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, h * 0.45, d / 2);
        g.add(ring);
        const door = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.06, 26), mat(0x596067, 0.25));
        door.rotation.x = Math.PI / 2;
        door.position.set(0, h * 0.45, d / 2 + 0.012);
        g.add(door);
        break;
      }

      case 'counter': {
        solids(g, w, h - 0.04, d, 0, (h - 0.04) / 2, 0, mat(0xeae7e1, 0.8));
        solids(g, w + 0.03, 0.045, d + 0.03, 0, h - 0.022, 0, mat(0xcfcabf, 0.45));
        break;
      }

      case 'sink': {
        solids(g, w, h - 0.04, d, 0, (h - 0.04) / 2, 0, mat(0xeae7e1, 0.8));
        solids(g, w + 0.03, 0.045, d + 0.03, 0, h - 0.022, 0, mat(0xd6d1c6, 0.45));
        const basin = new T.Mesh(new T.CylinderGeometry(Math.min(w, d) * 0.32, Math.min(w, d) * 0.29, 0.1, 24), mat(0xfdfdfd, 0.3));
        basin.position.set(0, h + 0.01, 0);
        g.add(basin);
        cyl(g, 0.018, 0.2, 0, h + 0.1, -Math.min(w, d) * 0.3, M.frame, 10);
        break;
      }

      case 'stove': {
        solids(g, w, h, d, 0, h / 2, 0, mat(0xe8e5df, 0.6));
        solids(g, w, 0.02, d, 0, h + 0.01, 0, mat(0x44464b, 0.35));
        for (const dz of [-0.14, 0.14]) cyl(g, 0.075, 0.012, 0, h + 0.022, dz, mat(0x2b2d31, 0.4), 18);
        break;
      }

      case 'toilet': {
        const wm = mat(0xfbfbf9, 0.4);
        solids(g, 0.36, 0.4, 0.5, 0, 0.2, 0.02, wm);
        const bowl = new T.Mesh(new T.CylinderGeometry(0.19, 0.15, 0.12, 22), wm);
        bowl.position.set(0, 0.4, 0.05);
        g.add(bowl);
        solids(g, 0.36, 0.45, 0.13, 0, 0.62, -0.22, wm);
        break;
      }

      case 'glass': {
        const gm = new T.Mesh(new T.BoxGeometry(w, h, d), M.glass);
        gm.position.set(0, h / 2, 0);
        g.add(gm);
        solids(g, w + 0.01, 0.035, d + 0.01, 0, h, 0, M.frame);
        break;
      }

      case 'shower': {
        cyl(g, 0.02, h, 0, h / 2, 0, M.frame, 10);
        const head = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.03, 20), mat(0xd8dade, 0.3));
        head.position.set(0, h, 0.06);
        g.add(head);
        break;
      }

      case 'plant': {
        const s = p.s || 1;
        const pot = new T.Mesh(new T.CylinderGeometry(0.13 * s, 0.1 * s, 0.22 * s, 18), mat(0xd5cdc0, 0.9));
        pot.position.set(0, 0.11 * s, 0);
        pot.castShadow = true;
        g.add(pot);
        const leaf = mat(0x7e9a6b, 0.9);
        [[0, 0.42, 0, 0.22], [0.12, 0.3, 0.07, 0.16], [-0.1, 0.56, -0.05, 0.14]].forEach(a => {
          const sp = new T.Mesh(new T.SphereGeometry(a[3] * s, 14, 10), leaf);
          sp.position.set(a[0] * s, a[1] * s, a[2] * s);
          sp.scale.set(1, 0.86, 1);
          sp.castShadow = true;
          g.add(sp);
        });
        break;
      }

      case 'lamp': {
        const hh = p.h || 1.5;
        cyl(g, 0.09, 0.02, 0, 0.01, 0, M.frame, 16);
        cyl(g, 0.016, hh, 0, hh / 2, 0, M.frame, 10);
        const shade = new T.Mesh(new T.CylinderGeometry(0.15, 0.19, 0.24, 20, 1, true), mat(0xf4ecdc, 0.9));
        shade.position.set(0, hh - 0.05, 0);
        g.add(shade);
        break;
      }

      case 'tv':
        solids(g, w, h, d, 0, 0, 0, mat(0x1f2126, 0.35));
        break;

      case 'vacdock': {
        solids(g, 0.3, 0.34, 0.26, 0, 0.17, 0, mat(0xefefef, 0.55));
        solids(g, 0.34, 0.05, 0.34, 0, 0.025, 0, mat(0xe2e2e2, 0.6));
        const vac = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.09, 26), mat(0x36383e, 0.4));
        vac.position.set(0, 0.06, 0.02);
        vac.castShadow = true;
        g.add(vac);
        break;
      }

      default:
        solids(g, w, h, d, 0, h / 2, 0, m);
    }
    return g;
  }

  /* =============================================================
   * 主渲染器
   * ============================================================= */
  window.FloorScene = function (canvas, opts) {
    opts = opts || {};
    const scene = new T.Scene();
    scene.background = new T.Color(0xf3f3f5);

    const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;

    const camera = new T.OrthographicCamera(-8, 8, 8, -8, 0.1, 200);

    /* --- 光 --- */
    scene.add(new T.HemisphereLight(0xfffdf8, 0xc6bcaa, 0.46));
    const key = new T.DirectionalLight(0xfff2de, 1.0);
    key.position.set(9, 15, -7);   // 光源放在相机对侧，阴影才看得见
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -11; key.shadow.camera.right = 11;
    key.shadow.camera.top = 11; key.shadow.camera.bottom = -11;
    key.shadow.camera.near = 1; key.shadow.camera.far = 70;
    key.shadow.bias = -0.0008;
    key.shadow.radius = 2.5;
    key.shadow.camera.updateProjectionMatrix();   // r128 改了边界必须手动更新投影
    key.target.position.set(0, 0, 0);
    scene.add(key);
    scene.add(key.target);
    const fill = new T.DirectionalLight(0xdfe9ff, 0.24);
    fill.position.set(10, 6, -9);
    scene.add(fill);

    /* --- 基座 --- */
    const base = new T.Mesh(new T.BoxGeometry(11.5, 0.16, 10.72), M.base);
    base.position.set(0, -0.08, 0);
    base.receiveShadow = true;
    base.castShadow = true;
    scene.add(base);

    // 柔和落地阴影
    const shCanvas = document.createElement('canvas');
    shCanvas.width = shCanvas.height = 256;
    const sctx = shCanvas.getContext('2d');
    const srg = sctx.createRadialGradient(128, 128, 16, 128, 128, 124);
    srg.addColorStop(0, 'rgba(120,112,100,0.5)');
    srg.addColorStop(0.5, 'rgba(120,112,100,0.24)');
    srg.addColorStop(1, 'rgba(120,112,100,0)');
    sctx.fillStyle = srg;
    sctx.fillRect(0, 0, 256, 256);
    const shPlane = new T.Mesh(
      new T.PlaneGeometry(18, 17),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
    );
    shPlane.rotation.x = -Math.PI / 2;
    shPlane.position.set(0.25, -0.19, 0.5);
    scene.add(shPlane);

    const root = new T.Group();
    scene.add(root);

    const roomViews = {};
    const floorMeshes = [];
    const glowTex = glowTexture();

    /* --- 房间地板 + 光晕 + 点光 --- */
    for (const r of ROOMS) {
      const cx = r.x + r.w / 2 - CX;
      const cz = r.z + r.d / 2 - CZ;
      const floor = new T.Mesh(new T.BoxGeometry(r.w - 0.03, 0.06, r.d - 0.03), floorMaterial(r.floor, r.w, r.d));
      floor.position.set(cx, 0.03, cz);
      floor.receiveShadow = true;
      floor.userData.roomId = r.id;
      root.add(floor);
      floorMeshes.push(floor);

      const glow = new T.Mesh(
        new T.PlaneGeometry(r.w * 1.05, r.d * 1.05),
        new T.MeshBasicMaterial({
          map: glowTex, transparent: true, opacity: 0, color: 0xffa64d,
          blending: T.AdditiveBlending, depthWrite: false
        })
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(cx, 0.07, cz);
      root.add(glow);

      const light = new T.PointLight(0xffab5e, 0, Math.max(r.w, r.d) * 1.6, 2);
      light.position.set(cx, 1.15, cz);
      root.add(light);

      roomViews[r.id] = { floor: floor, glow: glow, light: light, lit: 0, target: 0 };
    }

    buildWalls(root, ROOMS);

    const carpetGroups = {};   // 房间 → 地毯网格，由扫地机的实测地毯数据控制显隐
    for (const r of ROOMS) {
      const list = FURNITURE[r.id] || [];
      for (const p of list) {
        const g = furniturePiece(p);
        g.position.x = r.x + p.u - CX;
        g.position.z = r.z + p.v - CZ;
        if (p.y) g.position.y = p.y;
        if (p.rot) g.rotation.y = -p.rot * Math.PI / 180;
        if (p.t === 'rug') {
          g.visible = false;      // 默认不显示，等真实数据
          (carpetGroups[r.id] || (carpetGroups[r.id] = [])).push(g);
        }
        root.add(g);
      }
    }

    /* --- 机器人位置 + 清扫轨迹 --- */
    const robotGroup = new T.Group();
    const robotDisc = new T.Mesh(
      new T.CylinderGeometry(0.22, 0.22, 0.09, 26),
      new T.MeshBasicMaterial({ color: 0x2f7ef0 })
    );
    robotDisc.castShadow = true;
    robotGroup.add(robotDisc);
    const robotRing = new T.Mesh(
      new T.RingGeometry(0.34, 0.42, 32),
      new T.MeshBasicMaterial({ color: 0x2f7ef0, transparent: true, opacity: 0.35, side: T.DoubleSide })
    );
    robotRing.rotation.x = -Math.PI / 2;
    robotGroup.add(robotRing);
    robotGroup.position.y = 0.11;
    robotGroup.visible = false;
    root.add(robotGroup);

    const trailGeo = new T.BufferGeometry();
    const trailMesh = new T.Mesh(trailGeo, new T.MeshBasicMaterial({
      color: 0xff8a1f, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false
    }));
    trailMesh.visible = false;
    root.add(trailMesh);

    /* --- 选中描边 --- */
    const selGroup = new T.Group();
    selGroup.visible = false;
    const selMat = new T.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.95 });
    const selBars = [0, 1, 2, 3].map(() => {
      const m = new T.Mesh(new T.BoxGeometry(1, 0.012, 1), selMat);
      selGroup.add(m);
      return m;
    });
    root.add(selGroup);

    /* --- 相机 --- */
    const view = { az: (new URLSearchParams(location.search).has('top') ? 0 : -0.66), el: (new URLSearchParams(location.search).has('top') ? 1.5 : 0.78), zoom: 1, shiftX: 1.38 };
    let drag = null, moved = 0;

    /* --- 自动取景：把整户投影到画面中，避开左上信息面板与底部条 --- */
    const CORNERS = (() => {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const r of ROOMS) {
        x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x + r.w);
        z0 = Math.min(z0, r.z); z1 = Math.max(z1, r.z + r.d);
      }
      const pts = [];
      for (const x of [x0 - CX, x1 - CX])
        for (const z of [z0 - CZ, z1 - CZ])
          for (const y of [-0.15, 1.35]) pts.push(new T.Vector3(x, y, z));
      return pts;
    })();

    const _dir = new T.Vector3();
    const _right = new T.Vector3();
    const _up = new T.Vector3();

    function updateCamera() {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      const aspect = w / h;
      const narrow = w < 720;

      // 1. 先定朝向（相机在原点看原点，取它的 right/up 基向量）
      _dir.set(
        Math.sin(view.az) * Math.cos(view.el),
        Math.sin(view.el),
        Math.cos(view.az) * Math.cos(view.el)
      ).normalize();
      camera.position.copy(_dir).multiplyScalar(50);
      camera.up.set(0, 1, 0);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      _right.setFromMatrixColumn(camera.matrixWorld, 0);
      _up.setFromMatrixColumn(camera.matrixWorld, 1);

      // 2. 把户型 8 个角投影到相机平面，求需要的半高/半宽
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const c of CORNERS) {
        const px = c.dot(_right), py = c.dot(_up);
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const projW = maxX - minX, projH = maxY - minY;
      const useW = narrow ? 0.86 : (aspect > 1.95 ? 0.70 : 0.58);   // 占画面宽度比例
      const useH = narrow ? 0.66 : 0.66;   // 占画面高度比例
      const halfH = Math.max(projH / 2 / useH, projW / 2 / (useW * aspect)) / view.zoom;

      camera.left = -halfH * aspect;
      camera.right = halfH * aspect;
      camera.top = halfH;
      camera.bottom = -halfH;

      // 3. 把户型中心挪到目标位置（避开左侧面板 / 底部条）
      const cxw = (minX + maxX) / 2, cyw = (minY + maxY) / 2;
      const sx = narrow ? 0.5 : 0.63;
      const sy = 0.455;
      const desiredX = (sx * 2 - 1) * halfH * aspect;
      const desiredY = (1 - sy * 2) * halfH;
      const target = new T.Vector3();
      target.addScaledVector(_right, cxw - desiredX);
      target.addScaledVector(_up, cyw - desiredY);

      camera.position.copy(target).addScaledVector(_dir, 50);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    function tick() {
      requestAnimationFrame(tick);
      for (const id in roomViews) {
        const rv = roomViews[id];
        if (Math.abs(rv.lit - rv.target) > 0.002) {
          rv.lit += (rv.target - rv.lit) * 0.14;
          rv.glow.material.opacity = rv.lit * 0.78;
          rv.light.intensity = rv.lit * 1.5;
          rv.light.visible = rv.lit > 0.01;
        }
      }
      renderer.render(scene, camera);
    }
    tick();

    /* --- 交互 --- */
    const ray = new T.Raycaster();
    const pt = new T.Vector2();
    function pickRoom(ev) {
      const rect = canvas.getBoundingClientRect();
      pt.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pt.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(pt, camera);
      const hits = ray.intersectObjects(floorMeshes, false);
      return hits.length ? hits[0].object.userData.roomId : null;
    }

    canvas.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el };
      moved = 0;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
      view.az = drag.az - dx * 0.005;
      view.el = Math.max(0.25, Math.min(1.15, drag.el + dy * 0.003));
      updateCamera();
    });
    canvas.addEventListener('pointerup', e => {
      if (drag && moved < 8) {
        const id = pickRoom(e);
        if (id && opts.onRoomClick) opts.onRoomClick(id);
      }
      drag = null;
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      view.zoom = Math.max(0.6, Math.min(2.6, view.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
      updateCamera();
    }, { passive: false });

    updateCamera();

    /* --- 对外接口 --- */
    const projV = new T.Vector3();
    return {
      setLit(id, on) { if (roomViews[id]) roomViews[id].target = on ? 1 : 0; },
      /* 扫地机测到的地毯区域：显示/隐藏该房间的地毯 */
      /* 机器人位置（户型平面坐标，米） */
      setRobot(x, z, on) {
        if (x == null) { robotGroup.visible = false; return; }
        robotGroup.position.set(x - CX, 0.11, z - CZ);
        robotGroup.visible = !!on;
        robotGroup.traverse(o => { if (o.material) o.material.needsUpdate = true; });
        if (opts.onRobotDebug) opts.onRobotDebug(robotGroup.visible, x, z);
      },
      /* 清扫轨迹：pts = [[x,z], ...] */
      setTrail(pts) {
        if (!pts || pts.length < 2) { trailMesh.visible = false; return; }
        const W = 0.055, Y = 0.08;
        const pos = [];
        const idx = [];
        for (let i = 0; i < pts.length; i++) {
          const cur = pts[i];
          const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
          const dx = next[0] - prev[0], dz = next[1] - prev[1];
          const len = Math.hypot(dx, dz) || 1;
          const nx = (-dz / len) * W, nz = (dx / len) * W;
          pos.push(cur[0] - CX + nx, Y, cur[1] - CZ + nz);
          pos.push(cur[0] - CX - nx, Y, cur[1] - CZ - nz);
          if (i > 0) {
            const a = (i - 1) * 2;
            idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        trailMesh.geometry.dispose();
        trailMesh.geometry = g;
        trailMesh.visible = true;
      },
      setCarpet(id, on) {
        const arr = carpetGroups[id];
        if (!arr) return;
        arr.forEach(g => { g.visible = !!on; });
      },
      select(id) {
        const r = ROOMS.find(x => x.id === id);
        if (!r) { selGroup.visible = false; return; }
        selGroup.visible = true;
        const w = r.w, d = r.d, cx = r.x + w / 2 - CX, cz = r.z + d / 2 - CZ;
        const bars = [
          [w, 0.05, cx, r.z - CZ + 0.035],
          [w, 0.05, cx, r.z + d - CZ - 0.035],
          [0.05, d, r.x - CX + 0.035, cz],
          [0.05, d, r.x + w - CX - 0.035, cz]
        ];
        selBars.forEach((m, i) => {
          m.geometry.dispose();
          m.geometry = new T.BoxGeometry(bars[i][0], 0.012, bars[i][1]);
          m.position.set(bars[i][2], 0.055, bars[i][3]);
        });
      },
      orbit(daz) { view.az += daz; updateCamera(); },
      resetView() { view.az = -0.66; view.el = 0.78; view.zoom = 1; updateCamera(); },
      zoomBy(f) { view.zoom = Math.max(0.6, Math.min(2.6, view.zoom * f)); updateCamera(); },
      resize() { updateCamera(); },
      /* 房间中心点的屏幕坐标，用于 HTML 房间标签 */
      labelPositions() {
        const rect = canvas.getBoundingClientRect();
        return ROOMS.map(r => {
          projV.set(r.x + r.w / 2 - CX, 0, r.z + r.d * 0.62 - CZ).project(camera);
          return {
            id: r.id,
            x: (projV.x * 0.5 + 0.5) * rect.width,
            y: (-projV.y * 0.5 + 0.5) * rect.height
          };
        });
      }
    };
  };
})();
