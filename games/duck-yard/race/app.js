import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import load from '../vendor/mujoco.js';
import { Race, Mlp, DT } from './race.js?v=race2';
import { Voice } from '../voice.js?v=emo';

const $ = id => document.getElementById(id);
const NAMES = ['鴨媽媽', '小黃', '小藍'], DYE = [null, 0xffd940, 0x73b3ff], DOT = ['#f4f4f4', '#ffd940', '#73b3ff'];
const LINE_NAME = { in: '內線', mid: '中線', out: '外線' };
const fmt = x => x.toFixed(2);

// ---------- 載入 ----------
let got = 0;
async function get(url) {
  const r = await fetch(new URL(url, import.meta.url));
  if (!r.ok) throw new Error(`${url} 讀取失敗（${r.status}）`);
  const parts = [], rd = r.body.getReader();
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); got += value.length;
    $('load').textContent = `載入中… ${(got / 1e6).toFixed(1)} MB`;
  }
  return new Blob(parts).arrayBuffer();
}
async function main() {
  const [wasm, metaB, mjb, shape, w, terr] = await Promise.all(['../vendor/mujoco.wasm', 'data/meta.json', 'data/race3.mjb', 'data/duck.bin', 'data/roller.bin', 'data/terrain.bin'].map(get));
  $('load').textContent = '準備溜冰場…';
  await new Promise(r => setTimeout(r, 30));
  const meta = JSON.parse(new TextDecoder().decode(metaB));
  const mj = await load({ wasmBinary: new Uint8Array(wasm) });
  run(new Race(mj, { meta, mjb: new Uint8Array(mjb), net: new Mlp(w) }), meta, shape, terr);
}

function run(race, meta, shape, terrBuf) {
  const T = race.track, touch = matchMedia('(pointer:coarse)').matches;
  const gl = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  gl.shadowMap.enabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .02, 60);
  cam.up.set(0, 0, 1);
  const orbit = new OrbitControls(cam, gl.domElement);
  Object.assign(orbit, { enableDamping: true, maxPolarAngle: 1.5, minDistance: .35, maxDistance: 16, enablePan: false });
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x7c9a5a, 1.6);
  hemi.position.set(0, 0, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.2);
  sun.position.set(1.5, -2, 4); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  sun.position.set(2, -2.5, 5);
  Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 12 });
  sun.shadow.normalBias = .004;
  scene.add(sun);

  // ---------- 場地：森林或城市。地形、河流、橋都是畫面；物理上是平地加斜板，跑道範圍內高度一樣 ----------
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const tex = (w, h, draw, rep = [1, 1]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
    t.repeat.set(...rep);
    return t;
  };
  const TR = meta.terrain, tq = new Uint16Array(terrBuf), W2 = T.W / 2;
  const height = (x, y) => {                             // 地形高度（雙線性內插）
    const u = Math.min(TR.nx - 1.001, Math.max(0, (x + TR.hx) / TR.cell)), v = Math.min(TR.ny - 1.001, Math.max(0, (y + TR.hy) / TR.cell));
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, at = (a, b) => tq[b * TR.nx + a];
    const q = at(i, j) * (1 - f) * (1 - g) + at(i + 1, j) * f * (1 - g) + at(i, j + 1) * (1 - f) * g + at(i + 1, j + 1) * f * g;
    return TR.lo + q / 65535 * (TR.hi - TR.lo);
  };
  const RV = meta.river, RW = meta.riverW, WATER = -meta.riverDepth * .4;
  const riverDist = (x, y) => { let d = Infinity; for (let k = 0; k < RV.length; k += 2) d = Math.min(d, Math.hypot(RV[k][0] - x, RV[k][1] - y)); return d; };
  const trackOff = (x, y) => Math.abs(T.locate(x, y)[1]);
  const tvSpots = [];                                    // 轉播機位：跑道外側 8 台（城市的大樓會避開）
  for (let k = 0; k < 8; k++) {
    let s = (k + .5) / 8 * T.lap, p = T.at(s, W2 + .8);
    for (let t = 0; t < 20 && (riverDist(p[0], p[1]) < RW / 2 + .15 || trackOff(p[0], p[1]) < W2 + .6); t++) { s += .1; p = T.at(s, W2 + .8); }
    tvSpots.push(new THREE.Vector3(p[0], p[1], p[4] + .65));
  }
  // 地形網格：顏色由場地決定
  const ground = paint => {
    const nx = TR.nx, ny = TR.ny, pos = new Float32Array(nx * ny * 3), col = new Float32Array(nx * ny * 3), idx = [], c = new THREE.Color();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = -TR.hx + i * TR.cell, y = -TR.hy + j * TR.cell, h = TR.lo + tq[k] / 65535 * (TR.hi - TR.lo);
      pos.set([x, y, h], k * 3);
      paint(c, x, y, h); col.set([c.r, c.g, c.b], k * 3);
      if (i < nx - 1 && j < ny - 1) idx.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    return m;
  };
  // 沿跑道的帶狀網格（跟著跑道高度）：從 off0 到 off1，貼圖的 u 沿跑道
  const band = (off0, off1, dz, mat, s0 = 0, s1 = T.lap, n = 900) => {
    const pos = [], uv = [], idx = [], m = Math.max(2, Math.round(n * (s1 - s0) / T.lap));
    for (let k = 0; k <= m; k++) {
      const s = s0 + (s1 - s0) * k / m;
      for (const [j, o] of [[0, off0], [1, off1]]) { const p = T.at(s, o); pos.push(p[0], p[1], p[4] + dz); uv.push(s, j); }
      if (k < m) { const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true;
    return mesh;
  };
  // 河面：沿河流中線的帶子
  const water = (color, opacity) => {
    const pos = [], uv = [], idx = [];
    RV.forEach((p, k) => {
      const a = RV[Math.max(0, k - 1)], b = RV[Math.min(RV.length - 1, k + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (const [j, o] of [[0, -RW / 2 - .04], [1, RW / 2 + .04]]) { pos.push(p[0] + o * Math.sin(h), p[1] - o * Math.cos(h), WATER); uv.push(k * .02, j); }
      if (k < RV.length - 1) { const q = 2 * k; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const ripple = tex(128, 64, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.0)'; c.strokeStyle = `rgba(180,220,255,${.3 + rnd() * .4})`; c.lineWidth = 2; c.beginPath(); const x = rnd() * w, y = rnd() * h; c.moveTo(x, y); c.lineTo(x + 10 + rnd() * 20, y); c.stroke(); }
    }, [1 / .5, 1]);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, map: ripple, transparent: true, opacity }));
    m.userData.flow = ripple;
    return m;
  };
  // 橋：兩側的牆和欄杆
  const bridges = (wall, rail, post) => {
    const g = new THREE.Group();
    for (const c of meta.bridges) {
      const sc = c * T.step, s0 = sc - .42, s1 = sc + .42;
      for (const side of [-1, 1]) {
        const o = side * (W2 + .02), pos = [], idx = [], m = 30;
        for (let k = 0; k <= m; k++) {
          const p = T.at(s0 + (s1 - s0) * k / m, o);
          pos.push(p[0], p[1], WATER - .02, p[0], p[1], p[4] + .012);
          if (k < m) { const a = 2 * k; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const wm = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: wall, side: THREE.DoubleSide })); wm.castShadow = true; g.add(wm);
        const pg = new THREE.CylinderGeometry(.006, .006, .07, 6).rotateX(Math.PI / 2);
        for (let s = s0; s <= s1 + 1e-6; s += .084) { const p = T.at(s, o); const pm = new THREE.Mesh(pg, lam(post)); pm.position.set(p[0], p[1], p[4] + .045); pm.castShadow = true; g.add(pm); }
        const pts = []; for (let k = 0; k <= m; k++) { const p = T.at(s0 + (s1 - s0) * k / m, o); pts.push(new THREE.Vector3(p[0], p[1], p[4] + .08)); }
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .006, 6), lam(rail)); tube.castShadow = true; g.add(tube);
      }
    }
    return g;
  };
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1);
  const scatter = (n, tries, ok) => { const out = []; for (let i = 0; i < tries && out.length < n; i++) { const x = (rnd() - .5) * 2 * (TR.hx - .2), y = (rnd() - .5) * 2 * (TR.hy - .2); if (ok(x, y)) out.push([x, y, height(x, y)]); } return out; };
  const inView = (x, y) => y < -1.9 && x > -2.6 && x < 4.6;   // 預設鏡頭前面
  const grade = s => (T.at(s + .05)[4] - T.at(s - .05)[4]) / .1;
  // 坡道告示牌：連續 50 公分以上都在爬坡（或下坡）的起點，橋不算
  const slopeSigns = post => {
    const g = new THREE.Group(), marks = [];
    for (let s = 0; s < T.lap; s += .05) {
      for (const [dir, label] of [[1, '上坡'], [-1, '下坡']]) {
        const on = d => dir * grade(s + d) > .012;
        if (!on(-.05) && [0, .15, .3, .45].every(on) && !marks.some(m => Math.abs(m - s) < 1)) {
          marks.push(s);
          const [x, y, h, , z] = T.at(s - .1, T.W / 2 + .12);
          const c = document.createElement('canvas'); c.width = c.height = 128;
          const k = c.getContext('2d');
          k.fillStyle = '#ffd23f'; k.strokeStyle = '#16203f'; k.lineWidth = 8;
          k.beginPath(); k.moveTo(64, 8); k.lineTo(120, 112); k.lineTo(8, 112); k.closePath(); k.fill(); k.stroke();
          k.fillStyle = '#16203f'; k.font = 'bold 30px "Noto Sans TC","Microsoft JhengHei",sans-serif'; k.textAlign = 'center'; k.fillText(label, 64, 96);
          k.beginPath(); dir > 0 ? (k.moveTo(40, 64), k.lineTo(88, 44), k.lineTo(88, 64)) : (k.moveTo(40, 44), k.lineTo(88, 64), k.lineTo(40, 64)); k.closePath(); k.fill();
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(.12, .12), new THREE.MeshLambertMaterial({ map: t, transparent: true }));
          sign.rotation.set(Math.PI / 2, 0, h - Math.PI / 2, 'ZXY');   // 面向跑過來的鴨子
          sign.position.set(x, y, z + .2); g.add(sign);
          const p = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .15, 6).rotateX(Math.PI / 2), lam(post));
          p.position.set(x, y, z + .075); p.castShadow = true; g.add(p);
        }
      }
    }
    return g;
  };
  const themes = {
    forest() {
      const g = new THREE.Group();
      scene.background = new THREE.Color(0xbfe0f5); scene.fog = new THREE.Fog(0xbfe0f5, 10, 26);
      const grass = new THREE.Color(0x7fb262), dark = new THREE.Color(0x5f9a4c), sand = new THREE.Color(0xc9b48a), bed = new THREE.Color(0x6f7f6a);
      g.add(ground((c, x, y, h) => {
        const r = riverDist(x, y);
        if (r < RW / 2 + .02) c.copy(bed); else if (r < RW / 2 + .1) c.copy(sand);
        else c.copy(grass).lerp(dark, Math.min(1, Math.max(0, h * 2.2)) * .8 + (Math.sin(x * 7) * Math.sin(y * 9)) * .06);
      }));
      g.add(band(-W2 - .07, W2 + .07, .003, lam(0xb39368)));             // 泥土路肩
      const path = tex(256, 64, (c, w, h) => {                            // 公園步道
        c.fillStyle = '#9a9590'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '40,40,40'},.08)`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
        c.fillStyle = '#f3efe6'; c.fillRect(0, h * .02, w, 2); c.fillRect(0, h * .98 - 2, w, 2);
      }, [1 / .5, 1]);
      g.add(band(-W2, W2, .005, new THREE.MeshLambertMaterial({ map: path })));
      g.add(water(0x5fa8d8, .85));
      g.add(bridges(0x8a6a48, 0x6b4a2b, 0x6b4a2b));
      // 樹：山上比較多，避開跑道和河
      const trees = scatter(170, 5000, (x, y) => trackOff(x, y) > W2 + .3 && riverDist(x, y) > RW / 2 + .15 && !inView(x, y) && tvSpots.every(p => Math.hypot(p.x - x, p.y - y) > .6) && (height(x, y) > .06 || rnd() < .45));
      const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .035, 1, 7).rotateX(Math.PI / 2), lam(0x7a5636), trees.length);
      const cm = new THREE.InstancedMesh(new THREE.ConeGeometry(.2, .55, 9).rotateX(Math.PI / 2), lam(0xffffff), trees.length * 2);
      const greens = [0x3f8a46, 0x2f7a40, 0x4f9a4c, 0x5a9f3e].map(c => new THREE.Color(c));
      trees.forEach(([x, y, z], k) => {
        const h = .5 + rnd() * .7, s = .7 + rnd() * .6;
        tm.setMatrixAt(k, M4.compose(V.set(x, y, z + h * .35), Q.identity(), SC.set(1, 1, h * .7)));
        cm.setMatrixAt(2 * k, M4.compose(V.set(x, y, z + h * .62), Q, SC.set(s, s, s)));
        cm.setMatrixAt(2 * k + 1, M4.compose(V.set(x, y, z + h * .62 + .22 * s), Q, SC.set(s * .75, s * .75, s * .8)));
        cm.setColorAt(2 * k, greens[k % 4]); cm.setColorAt(2 * k + 1, greens[(k + 1) % 4]);
      });
      for (const m of [tm, cm]) { m.castShadow = true; g.add(m); }
      // 河邊石頭、蘆葦、睡蓮
      const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.04, 0), lam(0x8d8b86), 90);
      let nr = 0;
      for (let k = 0; k < RV.length && nr < 90; k += 3) {
        const a = RV[Math.max(0, k - 1)], b = RV[Math.min(RV.length - 1, k + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (const side of [-1, 1]) {
          const o = side * (RW / 2 + .03 + rnd() * .05), x = RV[k][0] + o * Math.sin(h), y = RV[k][1] - o * Math.cos(h);
          if (trackOff(x, y) < W2 + .35 || rnd() < .55) continue;
          const s = .5 + rnd(); rocks.setMatrixAt(nr++, M4.compose(V.set(x, y, height(x, y) + .01), Q.setFromAxisAngle(UP, rnd() * 6), SC.set(s, s * .8, s * .6)));
        }
      }
      rocks.count = nr; rocks.castShadow = true; g.add(rocks);
      const reeds = new THREE.InstancedMesh(new THREE.CylinderGeometry(.003, .004, .12, 4).rotateX(Math.PI / 2), lam(0x6f8f3a), 200);
      let ne = 0;
      for (let k = 0; k < RV.length && ne < 200; k += 1) {
        if (rnd() < .6) continue;
        const a = RV[Math.max(0, k - 1)], b = RV[Math.min(RV.length - 1, k + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]), o = (rnd() < .5 ? -1 : 1) * (RW / 2 - .01 + rnd() * .04);
        const x = RV[k][0] + o * Math.sin(h), y = RV[k][1] - o * Math.cos(h);
        if (trackOff(x, y) < W2 + .35) continue;
        reeds.setMatrixAt(ne++, M4.compose(V.set(x, y, WATER + .05), Q.setFromAxisAngle(V.set(rnd() - .5, rnd() - .5, 0).normalize(), .15), SC.set(1, 1, .7 + rnd() * .6)));
      }
      reeds.count = ne; g.add(reeds);
      const lily = new THREE.InstancedMesh(new THREE.CircleGeometry(.025, 12), lam(0x4f9a4c), 30);
      let nl = 0;
      for (let k = 5; k < RV.length && nl < 30; k += 7) {
        const x = RV[k][0] + (rnd() - .5) * RW * .6, y = RV[k][1] + (rnd() - .5) * RW * .6;
        if (trackOff(x, y) < W2 + .2) continue;
        lily.setMatrixAt(nl++, M4.makeTranslation(x, y, WATER + .002));
      }
      lily.count = nl; g.add(lily);
      const bush = new THREE.InstancedMesh(new THREE.SphereGeometry(.08, 10, 8), lam(0x4b8f3d), 60);
      const bs = scatter(60, 2000, (x, y) => trackOff(x, y) > W2 + .15 && riverDist(x, y) > RW / 2 + .1 && Math.hypot(x, y) < 4);
      bs.forEach(([x, y, z], k) => bush.setMatrixAt(k, M4.compose(V.set(x, y, z + .03), Q.identity(), SC.set(1, 1, .7))));
      bush.count = bs.length; bush.castShadow = true; g.add(bush);
      const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(.012, 6, 5), lam(0xffffff), 220);
      const fc = [0xff7aa8, 0xffe066, 0xffffff, 0xb48cff].map(c => new THREE.Color(c));
      const fs = scatter(220, 4000, (x, y) => trackOff(x, y) > W2 + .1 && riverDist(x, y) > RW / 2 + .1 && Math.hypot(x, y) < 4.5);
      fs.forEach(([x, y, z], k) => { flowers.setMatrixAt(k, M4.makeTranslation(x, y, z + .012)); flowers.setColorAt(k, fc[k % 4]); });
      flowers.count = fs.length; g.add(flowers);
      g.add(slopeSigns(0x6b4a2b));
      g.add(arch(0x8a5a35, 0xf2e8c9, '森林盃'));
      return g;
    },
    city() {
      const g = new THREE.Group();
      scene.background = new THREE.Color(0xcfe3f2); scene.fog = new THREE.Fog(0xcfe3f2, 11, 28);
      const conc = new THREE.Color(0xb9bbbf), park = new THREE.Color(0x86b868), stone = new THREE.Color(0x9c958a), bed = new THREE.Color(0x56676b);
      g.add(ground((c, x, y, h) => {
        const r = riverDist(x, y);
        if (r < RW / 2 + .02) c.copy(bed); else if (r < RW / 2 + .09) c.copy(stone);
        else if (h > .04) c.copy(park).lerp(new THREE.Color(0x6fa458), Math.min(1, h * 2));
        else c.copy(conc);
      }));
      const walk = tex(64, 64, (c, w, h) => { c.fillStyle = '#d9d6cf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9b5ad'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); }, [1 / .12, 1]);
      g.add(band(W2 + .02, W2 + .3, .004, new THREE.MeshLambertMaterial({ map: walk })));   // 人行道
      g.add(band(-W2 - .3, -W2 - .02, .004, new THREE.MeshLambertMaterial({ map: walk.clone() })));
      const road = tex(256, 128, (c, w, h) => {                           // 柏油路：白色邊線、黃色虛線分道
        c.fillStyle = '#3c3f45'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .06})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
        c.fillStyle = '#f2f2f2'; c.fillRect(0, 3, w, 4); c.fillRect(0, h - 7, w, 4);
        c.fillStyle = '#f7d046';
        for (const y of [h / 3, 2 * h / 3]) for (let x = 0; x < w; x += 64) c.fillRect(x, y - 1.5, 34, 3);
      }, [1 / .4, 1]);
      g.add(band(-W2, W2, .006, new THREE.MeshLambertMaterial({ map: road })));
      g.add(water(0x4f8fa8, .9));
      g.add(bridges(0x8f8a82, 0x5d6670, 0x5d6670));
      // 彎道紅白路緣石
      const kerb = new THREE.InstancedMesh(new THREE.BoxGeometry(.06, .03, .008), lam(0xffffff), 600);
      let nk = 0;
      for (let s = 0; s < T.lap; s += .06) {
        if (Math.abs(T.at(s)[3]) < 1 / 1.2) continue;
        for (const o of [-W2 - .015, W2 + .015]) {
          const a = T.at(s, o);
          kerb.setMatrixAt(nk, M4.compose(V.set(a[0], a[1], a[4] + .008), Q.setFromAxisAngle(UP, a[2]), SC.set(1, 1, 1)));
          kerb.setColorAt(nk++, new THREE.Color(Math.round(s / .06) % 2 ? 0xd7263d : 0xffffff));
        }
      }
      kerb.count = nk; g.add(kerb);
      // 大樓：避開跑道、河和公園山丘
      const win = tex(64, 128, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
        for (let y = 6; y < h; y += 16) for (let x = 5; x < w; x += 15) { c.fillStyle = rnd() < .25 ? '#ffe9a8' : '#8fb4d6'; c.fillRect(x, y, 9, 10); }
      });
      const cols = [0xe9d8c4, 0xc9d6e3, 0xf0c9a8, 0xd2d8c2, 0xbfc6d4, 0xe8b8b0], box = new THREE.BoxGeometry(1, 1, 1);
      const spots = scatter(60, 6000, (x, y) => trackOff(x, y) > W2 + .75 && riverDist(x, y) > RW / 2 + .5 && height(x, y) < .02 && !inView(x, y) && Math.hypot(x, y) > 1.2 && tvSpots.every(p => Math.hypot(p.x - x, p.y - y) > .9));
      const placed = [];
      for (const [x, y] of spots) {
        const bw = .4 + rnd() * .45, bd = .4 + rnd() * .45, h = .5 + rnd() * 2.2;
        if (placed.some(([a, b, r]) => Math.hypot(a - x, b - y) < r + Math.max(bw, bd) * .75)) continue;
        if ([[x - bw / 2, y - bd / 2], [x + bw / 2, y + bd / 2], [x - bw / 2, y + bd / 2], [x + bw / 2, y - bd / 2]].some(([a, b]) => trackOff(a, b) < W2 + .4 || riverDist(a, b) < RW / 2 + .25)) continue;
        placed.push([x, y, Math.max(bw, bd) * .75]);
        const t = win.clone(); t.repeat.set(Math.max(1, Math.round(bw * 4)), Math.max(1, Math.round(h * 2.5)));
        const m = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: cols[placed.length % cols.length], map: t }));
        m.scale.set(bw, bd, h); m.position.set(x, y, h / 2); m.castShadow = m.receiveShadow = true;
        g.add(m);
      }
      // 公園山丘上的樹
      const trees = scatter(40, 3000, (x, y) => height(x, y) > .06 && trackOff(x, y) > W2 + .3);
      for (const [x, y, z] of trees) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(.02, .025, .3, 7).rotateX(Math.PI / 2), lam(0x7a5636)); t.position.set(x, y, z + .15); g.add(t);
        const c = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), lam(0x3f8a46)); c.position.set(x, y, z + .36); c.castShadow = true; g.add(c);
      }
      // 路燈
      for (let s = .4; s < T.lap; s += 1.1) {
        const a = T.at(s, W2 + .22);
        if (riverDist(a[0], a[1]) < RW / 2 + .1) continue;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .55, 6).rotateX(Math.PI / 2), lam(0x4a4f57));
        pole.position.set(a[0], a[1], a[4] + .275); pole.castShadow = true; g.add(pole);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
        lamp.position.set(a[0], a[1], a[4] + .56); g.add(lamp);
      }
      // 斑馬線：找最直的平路
      let best = 0, bk = Infinity;
      for (let s = 9; s < 14; s += .05) { const v = Math.max(...[-.4, 0, .4].map(d => Math.abs(T.at(s + d)[3]))) + T.at(s)[4] * 50; if (v < bk) { bk = v; best = s; } }
      for (let k = 0; k < 6; k++) {
        const a = T.at(best + k * .1 - .25), z = new THREE.Mesh(new THREE.PlaneGeometry(.05, T.W - .04), lam(0xf2f2f2));
        z.position.set(a[0], a[1], a[4] + .008); z.rotation.z = a[2]; g.add(z);
      }
      g.add(slopeSigns(0x4a4f57));
      g.add(arch(0x4a4f57, 0xffd166, '城市盃'));
      return g;
    },
  };
  // 終點線＋拱門（橫跨起點）
  function arch(pole, banner, text) {
    const g = new THREE.Group(), [x0, y0, h0, , z0] = T.at(0);
    const fin = tex(64, 64, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 16, j * 16, 16, 16); } });
    fin.repeat.set(1, T.W / .08);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(.04, T.W), new THREE.MeshLambertMaterial({ map: fin }));
    line.position.set(x0, y0, z0 + .009); line.rotation.z = h0; g.add(line);
    for (const o of [-W2 - .06, W2 + .06]) {
      const [px, py, , , pz] = T.at(0, o);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .62, 8).rotateX(Math.PI / 2), lam(pole));
      p.position.set(px, py, pz + .31); p.castShadow = true; g.add(p);
    }
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#' + new THREE.Color(banner).getHexString(); x.fillRect(0, 0, 512, 96);
    x.fillStyle = '#16203f'; x.font = 'bold 56px "Noto Sans TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(`🏁 ${text} 🏁`, 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    for (const back of [0, Math.PI]) {                  // 正反兩面都看得到正的字
      const b = new THREE.Mesh(new THREE.PlaneGeometry(T.W + .16, .13), new THREE.MeshLambertMaterial({ map: t }));
      b.rotation.set(Math.PI / 2, 0, h0 + Math.PI / 2 + back, 'ZXY');
      b.position.set(x0, y0, z0 + .58); g.add(b);
    }
    return g;
  }
  let themeName = 'forest', world = null;
  const setTheme = name => {
    themeName = name;
    if (world) { scene.remove(world); world.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => { m?.map?.dispose(); m?.dispose(); }); }); }
    world = themes[name]();
    scene.add(world);
  };
  setTheme('forest');

  // ---------- 鴨子（同院子的外型檔，多了直排輪） ----------
  const geos = meta.parts.map(p => {
    const q = new Uint16Array(shape, p.at, p.nv * 3), f = new Uint16Array(shape, p.at + p.nv * 6, p.nf * 3), v = new Float32Array(p.nf * 9);
    f.forEach((id, k) => { for (let c = 0; c < 3; c++) v[k * 3 + c] = p.lo[c] + q[id * 3 + c] * p.scale; });
    return crease(v, p.nf);
  });
  const rgb = c => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  const links = [], eyes = [];
  race.ducks.forEach((d, i) => {
    const groups = {};
    meta.parts.forEach((p, k) => {
      const id = d.info.bodies[p.body], g = groups[id] ??= new THREE.Group();
      const m = new THREE.Mesh(geos[k], new THREE.MeshStandardMaterial({ color: p.dye && DYE[i] ? DYE[i] : rgb(p.color), roughness: .6, side: THREE.DoubleSide }));
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    });
    for (const [id, g] of Object.entries(groups)) { scene.add(g); links.push([+id, g]); }
    const eye = new THREE.PerspectiveCamera(75, 4 / 3, .005, 40);     // 臉前的鏡頭（同院子的鴨眼）
    eye.position.set(.0155, -.0001, -.1033);
    eye.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)));
    groups[d.info.bodies.jaw_soft].add(eye);
    eyes.push(eye);
  });
  // ---------- 三隻鴨眼：每格輪流畫一隻，每隻每 3 格更新一次 ----------
  const EW = 192, EH = 144, eyeGL = new THREE.WebGLRenderTarget(EW, EH, { samples: 4 });
  eyeGL.texture.colorSpace = THREE.SRGBColorSpace;
  const raw = new Uint8Array(EW * EH * 4), img = new ImageData(EW, EH);
  const eyeViews = race.ducks.map((_, i) => {
    const box = document.createElement('div'), c = document.createElement('canvas'), t = document.createElement('span');
    c.width = EW; c.height = EH; t.innerHTML = `<span class="dot" style="background:${DOT[i]}"></span>${NAMES[i]}看到的`;
    box.append(c, t); $('eyes').append(box);
    return c.getContext('2d');
  });
  let eyeOn = false, eyeTurn = 0;
  $('eyeBtn').onclick = () => { eyeOn = !eyeOn; $('eyes').hidden = !eyeOn; $('eyeBtn').setAttribute('aria-pressed', eyeOn); if (eyeOn) done.eye = 1; };
  const drawEye = () => {
    const i = eyeTurn++ % eyes.length;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(eyeGL); gl.render(scene, eyes[i]);
    gl.readRenderTargetPixels(eyeGL, 0, 0, EW, EH, raw);
    gl.setRenderTarget(null);
    gl.shadowMap.autoUpdate = true;
    for (let y = 0; y < EH; y++) img.data.set(raw.subarray((EH - 1 - y) * EW * 4, (EH - y) * EW * 4), y * EW * 4);
    eyeViews[i].putImageData(img, 0, 0);
  };
  const tags = race.ducks.map((_, i) => {
    const t = document.createElement('div');
    t.className = 'tag'; t.textContent = NAMES[i];
    t.style.borderBottom = `3px solid ${DOT[i]}`;
    document.body.append(t);
    return t;
  });
  const sync = () => {
    for (const [id, o] of links) {
      o.position.set(race.xpos[id * 3], race.xpos[id * 3 + 1], race.xpos[id * 3 + 2]);
      const q = race.xquat, k = id * 4;
      o.quaternion.set(q[k + 1], q[k + 2], q[k + 3], q[k]);
    }
  };

  // ---------- 比賽前的設定 ----------
  let guess = null, speed = 1, msgT;
  const say = t => { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(msgT); msgT = setTimeout(() => { $('msg').hidden = true; }, 2600); };
  const press = (wrap, b) => wrap.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const SAFE = meta.safe;
  race.ducks.forEach((d, i) => {
    const box = document.createElement('div'); box.className = 'duck';
    box.innerHTML = `<span class="nm"><span class="dot" style="background:${DOT[i]}"></span>${NAMES[i]}</span>`;
    const slider = (label, key, lo, hi) => {
      const row = document.createElement('label'); row.className = 'sl';
      row.innerHTML = `<span>${label}</span><input type="range" min="${lo}" max="${hi}" step="0.05"><output></output>`;
      const inp = row.querySelector('input'), out = row.querySelector('output');
      const show = () => {
        d[key] = +inp.value;
        out.textContent = `${fmt(d[key])}${d[key] > SAFE + 1e-9 ? ' 沒練過' : ' 練過'}`;
        out.className = d[key] > SAFE + 1e-9 ? 'warn' : 'ok';
      };
      inp.value = d[key]; inp.oninput = show; show();
      box.append(row);
    };
    slider('直線', 'fast', .4, 1.4);
    slider('彎道', 'corner', .4, 1.2);
    const lines = document.createElement('div'); lines.className = 'sl';
    lines.innerHTML = '<span>跑法</span>';
    const g = document.createElement('span'); g.className = 'lines'; g.setAttribute('role', 'group');
    for (const l of ['in', 'mid', 'out']) {
      const b = document.createElement('button'); b.textContent = LINE_NAME[l];
      b.onclick = () => { d.line = l; press(g, b); };
      b.setAttribute('aria-pressed', d.line === l);
      g.append(b);
    }
    lines.append(g, document.createElement('span'));
    box.append(lines);
    $('ducks').append(box);
    const b = document.createElement('button');
    b.innerHTML = `<span class="dot" style="background:${DOT[i]}"></span>${NAMES[i]}`;
    b.onclick = () => { guess = i; press($('guess'), b); };
    b.setAttribute('aria-pressed', false);
    $('guess').append(b);
  });
  for (const n of [1, 2, 3]) {
    const b = document.createElement('button'); b.textContent = `${n} 圈`;
    b.onclick = () => { race.laps = n; press($('laps'), b); };
    b.setAttribute('aria-pressed', n === race.laps);
    $('laps').append(b);
  }
  for (const [k, t] of [['forest', '森林跑道'], ['city', '城市街道']]) {
    const b = document.createElement('button'); b.textContent = t;
    b.onclick = () => { setTheme(k); press($('theme'), b); };
    b.setAttribute('aria-pressed', k === themeName);
    $('theme').append(b);
  }
  // ---------- 鏡頭：像賽車轉播一樣的多種視角 ----------
  const VIEWS = [['overview', '全場'], ['chase', '追尾'], ['eye', '鴨眼'], ['side', '側拍'], ['top', '空拍'], ['tv', '轉播'], ['split', '三分割']];
  let mode = 'overview', target = -1, snap = true, tvCam = 0, topS = 0, topV = 0;     // target -1：自動跟拍第一名
  const lookPt = new THREE.Vector3(), SCL = new THREE.Vector3();
  const splitCams = race.ducks.map(() => Object.assign(new THREE.PerspectiveCamera(50, 1, .02, 60), { up: new THREE.Vector3(0, 0, 1) }));
  splitCams.forEach(c => { c.userData.look = new THREE.Vector3(); });
  const splitTags = race.ducks.map((_, i) => {
    const t = document.createElement('div'); t.className = 'tag split';
    t.innerHTML = `<span class="dot" style="background:${DOT[i]}"></span>${NAMES[i]}`;
    t.hidden = true; document.body.append(t);
    return t;
  });
  // 自動跟拍第一名：兩隻差不多時名次會一直換，鏡頭會在兩隻之間跳來跳去；所以要領先 15 公分、維持 1 秒才換人
  let leader = 0, leadT = 0, lastT = 0;
  const who = () => {
    if (target >= 0) return target;
    const top = race.rank()[0], cur = race.ducks[leader], dt = Math.max(0, race.t - lastT);
    lastT = race.t;
    if (top.i === leader || race.t < 0) { leadT = 0; if (race.t < 0) leader = top.i; return leader; }
    const clear = top.done !== null || cur.downT > 0 || top.dist - cur.dist > .15;
    leadT = clear ? leadT + dt : 0;
    if (leadT > 1) { leader = top.i; leadT = 0; }
    return leader;
  };
  const setMode = m => {
    mode = m; snap = true; document.body.classList.toggle('split', m === 'split');
    orbit.enabled = m === 'overview';
    cam.up.set(0, 0, 1); cam.fov = m === 'eye' ? 75 : 42; cam.updateProjectionMatrix();
    if (m === 'overview') view();
    press($('views'), [...$('views').children][VIEWS.findIndex(v => v[0] === m)]);
    $('cams').style.opacity = m === 'overview' || m === 'split' ? .45 : 1;
  };
  VIEWS.forEach(([k, t]) => {
    const b = document.createElement('button'); b.textContent = t;
    b.onclick = () => setMode(k);
    b.setAttribute('aria-pressed', k === mode);
    $('views').append(b);
  });
  ['自動', ...NAMES].forEach((t, i) => {
    const b = document.createElement('button'); b.textContent = i ? t : '第一名';
    b.title = i ? `跟拍${t}` : '自動跟拍目前第一名';
    b.onclick = () => { target = i - 1; snap = true; press($('cams'), b); if (mode === 'overview') setMode('chase'); };
    b.setAttribute('aria-pressed', i === 0);
    $('cams').append(b);
  });
  // 鴨子 d 在某個視角下，鏡頭要放哪裡、看哪裡
  // 鏡頭方向用「跑道方向」再平滑，不用鴨子身體的角度（溜冰時身體會左右扭，鏡頭會跟著晃）
  const camHead = (d, dt, jump) => {
    const h = T.at(d.where[0])[2];
    if (jump || d.camH === undefined) d.camH = h;
    else d.camH += Math.atan2(Math.sin(h - d.camH), Math.cos(h - d.camH)) * Math.min(1, dt * 1.5);
    const z = race.qpos[d.info.fq + 2] - meta.z0;
    d.camZ = jump || d.camZ === undefined ? z : d.camZ + (z - d.camZ) * Math.min(1, dt * 2);
    return d.camH;
  };
  const pose = (d, m, aspect, pos, look) => {
    const a = d.camH, c = Math.cos(a), sn = Math.sin(a), z = d.camZ;
    if (m === 'chase') {
      const back = aspect < 1 ? 1.05 : .75;
      pos.set(d.x - back * c, d.y - back * sn, z + (aspect < 1 ? .45 : .38)); look.set(d.x + .2 * c, d.y + .2 * sn, z + .1);
    } else if (m === 'side') {                           // 在鴨子左邊，一起往前移動
      pos.set(d.x - .6 * sn + .12 * c, d.y + .6 * c + .12 * sn, z + .15); look.set(d.x + .08 * c, d.y + .08 * sn, z + .1);
    } else {                                             // 空拍：正上方往下看，前進方向朝畫面上方
      pos.set(d.x - .02 * c, d.y - .02 * sn, z + 2.1); look.set(d.x, d.y, z);
    }
  };

  // ---------- 鏡頭 ----------
  const view = () => {
    const far = Math.max(1, 1.7 / cam.aspect + .1);
    orbit.target.set(.3, .3, 0);
    cam.position.set(.3 + 1.6 * far, .3 - 3.6 * far, 2.9 * far);
  };
  let shown = '';
  const size = () => {
    const w = innerWidth || 1024, h = innerHeight || 768, now = innerWidth ? (w > h ? '橫' : '直') : '';
    gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (now !== shown && mode === 'overview') view();
    shown = now;
  };
  addEventListener('resize', size);
  size(); view();

  // ---------- 聲音：倒數嗶聲、輪子滾動聲、到終點的叫聲 ----------
  const voice = new Voice();
  let rolls = null;
  const sound = on => {
    if (!voice.enable(on)) return say('這個瀏覽器不能播放聲音');
    for (const b of [$('sound'), $('sound2')]) b.setAttribute('aria-pressed', on);
    if (on && !rolls) {                                  // 每隻鴨子一個滾輪聲：噪音經過帶通，音量跟速度
      const c = voice.ctx;
      rolls = race.ducks.map((_, i) => {
        const n = c.createBufferSource(); n.buffer = voice.noise; n.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900 + i * 150; bp.Q.value = .8;
        const g = c.createGain(); g.gain.value = 0;
        const pan = voice.spot([0, 0, 0]);
        n.connect(bp).connect(g).connect(pan);
        n.start();
        return { g, pan };
      });
    }
    say(on ? '聲音開了（手機請關掉靜音模式）' : '已靜音');
  };
  $('sound').onclick = $('sound2').onclick = () => sound(!voice.on);
  const beep = (f, len) => {
    if (!voice.live) return;
    const c = voice.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(.12, t); g.gain.setTargetAtTime(0, t + len * .7, len * .15);
    o.connect(g).connect(voice.master); o.start(t); o.stop(t + len + .2);
  };
  const head = d => { const p = d.info.trunk * 3; return [race.xpos[p], race.xpos[p + 1], race.xpos[p + 2] + .08]; };

  // ---------- 開始、進行、結果 ----------
  const phase = { now: 'setup', count: null };
  const start = () => {
    if (guess === null) return say('先猜一隻冠軍');
    race.reset(); setMode(mode);
    $('setup').hidden = true; $('live').hidden = false; $('board').hidden = false; $('result').hidden = true; $('eyes').hidden = !eyeOn;
    phase.now = 'race'; phase.count = null; reported = false;
  };
  $('start').onclick = start;
  $('again').onclick = () => {
    phase.now = 'setup'; race.reset();
    $('eyes').hidden = true;
    $('setup').hidden = false; $('live').hidden = true; $('result').hidden = true; $('count').hidden = true; $('board').hidden = true;
  };
  $('retry').onclick = () => $('again').onclick();
  $('close').onclick = () => { $('result').hidden = true; };
  $('speed').onclick = () => { speed = speed === 4 ? 1 : speed * 2; $('speed').textContent = `${speed} 倍速`; };

  const rows = race.ducks.map((_, i) => {
    const r = document.createElement('div'); r.className = 'row3';
    r.innerHTML = `<span class="num"></span><b><span class="dot" style="background:${DOT[i]}"></span>${NAMES[i]}</b><span class="num"></span><span class="st"></span>`;
    return r;
  });
  const status = d => {
    if (d.done !== null) return [`完成 ${d.done.toFixed(1)} 秒`, false];
    if (race.finished) return ['沒完成', true];
    if (!race.go) return [`${fmt(d.fast)}／${fmt(d.corner)}，${LINE_NAME[d.line]}`, false];
    if (d.downT > 0) return ['跌倒了！', true];
    if (d.stallT > 2) return [`溜不動：指令 ${fmt(d.want[0])} 太快，AI 沒練過`, true];
    const lap = Math.min(race.laps, Math.floor(Math.max(0, d.dist) / T.lap) + 1);
    const gr = grade(d.where[0]), slope = gr > .01 ? '上坡　' : gr < -.01 ? '下坡　' : '';
    return [`第 ${lap}/${race.laps} 圈　${slope}指令 ${fmt(d.want[0])}　實際 ${fmt(Math.max(0, d.speed))} m/s`, false];
  };
  const board = () => {
    const order = race.rank();
    $('rows').replaceChildren(...order.map((d, k) => {
      const r = rows[d.i], [st, warn] = status(d);
      r.children[0].textContent = k + 1;
      r.children[2].textContent = d.done === null && race.go ? `${Math.max(0, d.dist).toFixed(1)} m` : '';
      r.children[3].textContent = st; r.children[3].className = 'st' + (warn ? ' warn' : '');
      return r;
    }));
    $('clock').textContent = race.t < 0 ? '' : `${race.t.toFixed(1)} 秒`;
  };
  let reported = false;
  const results = () => {
    const order = race.rank(), win = order[0];
    $('ranks').replaceChildren(...order.map(d => {
      const li = document.createElement('li');
      const avg = d.done !== null ? race.laps * T.lap / d.done : null;
      li.innerHTML = `<span class="dot" style="background:${DOT[d.i]}"></span><b>${NAMES[d.i]}</b>　` +
        (d.done !== null ? `${d.done.toFixed(1)} 秒（平均 ${avg.toFixed(2)} m/s）` : `沒完成（溜了 ${Math.max(0, d.dist).toFixed(1)} m）`);
      return li;
    }));
    const why = [];
    why.push(guess === win.i ? `🎉 你猜對了！冠軍是${NAMES[win.i]}。` : `你猜${NAMES[guess]}，冠軍是${NAMES[win.i]}。`);
    for (const d of race.ducks) {
      const n = NAMES[d.i], over = [d.fast > SAFE + 1e-9 && `直線 ${fmt(d.fast)}`, d.corner > SAFE + 1e-9 && `彎道 ${fmt(d.corner)}`].filter(Boolean);
      if (over.length && (d.done === null || d.falls)) why.push(`${n}的${over.join('、')}超過溜冰 AI 練過的速度（${SAFE} 以下）。AI 沒學過的指令，牠就不知道怎麼溜，${d.falls ? '會跌倒' : '只能停在原地'}。`);
      else if (d.falls) why.push(`${n}跌倒 ${d.falls} 次，被放回跑道，耽誤了時間。`);
    }
    if (win.line === 'in') why.push(`${NAMES[win.i]}跑內線：大部分彎道的內側路比較短。`);
    why.push('上坡時溜冰鴨會變慢，下坡會變快：位能和動能互相轉換。下坡後馬上接彎道，彎道速度太快容易衝出去。');
    $('why').replaceChildren(...why.map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
    $('result').hidden = false;
    // 學習歷程（qa.js 由網站載入；沒有登入或在本機時安靜略過）
    if (window.QA && !reported) {
      reported = true;
      done.race++; if (guess === win.i) done.winner++;
      const best = Math.max(0, ...race.ducks.filter(d => d.done !== null).map(d => Math.round(100 * race.laps * T.lap / d.done)));
      done.speed = Math.max(done.speed, best);
      for (const [k, v] of Object.entries(done)) if (v) QA.achieve('duck-race', k, v);
    }
    if (voice.live) race.ducks.forEach((d, i) => setTimeout(() => voice.quack(d.cheer === 'win' ? 'excited' : d.cheer === 'sad' ? 'sad' : 'yes', i, head(d)), i * 350));
  };
  const done = { race: 0, winner: 0, speed: 0, eye: 0 };

  $('load').hidden = true; $('ctl').hidden = false;
  window.perf = { race, cam, setTheme,
    shot: (w, h) => { gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); sync(); gl.render(scene, cam);
      const u = gl.domElement.toDataURL('image/jpeg', .86); size(); return u; } };

  // ---------- 主迴圈 ----------
  let last = performance.now(), acc = 0;
  const off = new THREE.Vector3(), v = new THREE.Vector3();
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(now - last, 100) / 1000;
    last = now;
    if (phase.now === 'race') {
      acc += dt * speed;
      while (acc >= DT) {
        race.substep(); acc -= DT;
        if (performance.now() - now > 40) { acc = 0; break; }
      }
      const c = race.t < 0 ? Math.ceil(-race.t) : race.t < .8 ? 0 : null;
      if (c !== phase.count) {
        phase.count = c;
        $('count').hidden = c === null;
        $('count').textContent = c === 0 ? '出發！' : c;
        if (c !== null) beep(c === 0 ? 880 : 440, c === 0 ? .5 : .18);
      }
      if (race.finished && $('result').hidden && !reported) results();
      board();
    }
    sync();
    const d = race.ducks[who()], k1 = snap ? 1 : Math.min(1, dt * 3), k2 = snap ? 1 : Math.min(1, dt * 5);
    let label = '';
    if (mode === 'overview') orbit.update();
    else if (mode === 'eye') {                           // 鴨眼：用鴨子臉前的鏡頭當主畫面
      scene.updateMatrixWorld();
      eyes[d.i].matrixWorld.decompose(cam.position, cam.quaternion, SCL);
      label = `鴨眼：${NAMES[d.i]}看到的`;
    } else if (mode === 'tv') {                          // 轉播：跑道邊固定機位，鴨子跑到哪就切到最近的一台，用變焦拉近
      v.set(d.x, d.y, race.qpos[d.info.fq + 2] - meta.z0 + .1);
      const dist = tvSpots.map(p => p.distanceTo(v)), best = dist.indexOf(Math.min(...dist));
      if (snap || dist[best] < dist[tvCam] * .7 || dist[tvCam] > 2.4) { tvCam = best; snap = true; }
      cam.position.copy(tvSpots[tvCam]);
      lookPt.lerp(v, snap ? 1 : Math.min(1, dt * 6));
      cam.up.set(0, 0, 1); cam.lookAt(lookPt);
      const fov = Math.min(55, Math.max(12, 2 * Math.atan(.5 / dist[tvCam]) * 180 / Math.PI));   // 畫面高度大約 1 公尺
      if (Math.abs(fov - cam.fov) > .2) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
      label = `轉播 ${tvCam + 1} 號機`;
    } else if (mode === 'top') {                         // 空拍：鏡頭沿跑道中線滑行，只跟著「跑到哪裡」這一個數（彈簧平滑），不管鴨子身體怎麼扭
      if (snap) { topS = d.dist; topV = 0; }
      const w = 2.2, h = Math.min(dt, .05);
      topV += (w * w * (d.dist - topS) - 2 * w * topV) * h; topS += topV * h;
      const [x, y, a, , z] = T.at(topS);
      cam.position.set(x, y, z + 2.1); cam.up.set(Math.cos(a), Math.sin(a), 0); cam.lookAt(x, y, z);
    } else if (mode !== 'split') {
      camHead(d, dt, snap);
      pose(d, mode, cam.aspect, off, v);
      cam.position.lerp(off, snap ? 1 : Math.min(1, dt * 3)); lookPt.lerp(v, snap ? 1 : Math.min(1, dt * 5));
      cam.up.set(0, 0, 1);
      cam.lookAt(lookPt);
    }
    snap = false;
    if (mode !== 'overview' && mode !== 'split') label = (label ? label + '　' : '') + (target < 0 ? `跟拍第一名：${NAMES[d.i]}` : `跟拍${NAMES[d.i]}`);
    $('camtag').hidden = !label || phase.now !== 'race'; $('camtag').textContent = label;
    if (voice.live) {
      voice.ear(cam);
      if (rolls) race.ducks.forEach((d, i) => {
        const p = head(d), r = rolls[i], s = phase.now === 'race' ? Math.max(0, Math.min(.3, d.speed)) : 0, t = voice.ctx.currentTime;
        r.g.gain.setTargetAtTime(s * .5, t, .1);
        if (r.pan.positionX) { r.pan.positionX.value = p[0]; r.pan.positionY.value = p[1]; r.pan.positionZ.value = p[2]; }
        else r.pan.setPosition(...p);
      });
    }
    world.traverse(o => { if (o.userData.flow) o.userData.flow.offset.x -= dt * .15; });   // 河水流動
    const split = mode === 'split', W = innerWidth, H = innerHeight, tall = H > W;
    if (split) {                                         // 三分割：三隻鴨子的追尾畫面（直的螢幕上下排，橫的左右排）
      const top = tall ? Math.min(H, $('ctl').getBoundingClientRect().top - 6) : H;   // 直的螢幕：三格都放在控制面板上方
      gl.clear();
      gl.setScissorTest(true);
      race.ducks.forEach((k, i) => {
        const c = splitCams[i], w = tall ? W : W / 3, h = tall ? top / 3 : H, x = tall ? 0 : i * w, y = tall ? H - (i + 1) * h : 0;
        if (Math.abs(c.aspect - w / h) > 1e-3) { c.aspect = w / h; c.updateProjectionMatrix(); }
        camHead(k, dt, !c.userData.on);
        pose(k, 'chase', 1.4, off, v);
        c.position.lerp(off, c.userData.on ? Math.min(1, dt * 3) : 1); c.userData.look.lerp(v, c.userData.on ? Math.min(1, dt * 5) : 1); c.userData.on = true;
        c.lookAt(c.userData.look);
        gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.render(scene, c);
        splitTags[i].hidden = false;
        splitTags[i].style.transform = `translate(${x + w - 10}px,${H - y - h + (tall ? 8 : 52)}px) translate(-100%,0)`;   // 每格右上角（避開排名欄和鏡頭標籤）
      });
      gl.setScissorTest(false); gl.setViewport(0, 0, W, H);
    } else {
      splitCams.forEach((c, i) => { c.userData.on = false; splitTags[i].hidden = true; });
      gl.render(scene, cam);
    }
    if (eyeOn) drawEye();
    race.ducks.forEach((d, i) => {
      const p = d.info.trunk * 3;
      v.set(race.xpos[p], race.xpos[p + 1], race.xpos[p + 2] + .17).project(cam);
      tags[i].hidden = v.z > 1 || split || mode === 'eye';
      tags[i].style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
    });
  }
  requestAnimationFrame(frame);
}

// 夾角小於 40 度才平滑，保留機械零件的稜角（同院子）
function crease(v, nf) {
  const n = new Float32Array(nf * 9), fn = new Float32Array(nf * 3), map = new Map(), keys = [];
  for (let f = 0; f < nf; f++) {
    const o = f * 9, ax = v[o + 3] - v[o], ay = v[o + 4] - v[o + 1], az = v[o + 5] - v[o + 2];
    const bx = v[o + 6] - v[o], by = v[o + 7] - v[o + 1], bz = v[o + 8] - v[o + 2];
    fn.set([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], f * 3);
    for (let k = 0; k < 3; k++) {
      const s = `${v[o + k * 3]},${v[o + k * 3 + 1]},${v[o + k * 3 + 2]}`;
      keys.push(s);
      if (!map.has(s)) map.set(s, []);
      map.get(s).push(f);
    }
  }
  const len = f => Math.hypot(fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2]) || 1e-12;
  for (let f = 0; f < nf; f++) {
    for (let k = 0; k < 3; k++) {
      let x = 0, y = 0, z = 0;
      for (const g of map.get(keys[f * 3 + k])) {
        const dot = fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2];
        if (dot >= .766 * len(f) * len(g)) { x += fn[g * 3]; y += fn[g * 3 + 1]; z += fn[g * 3 + 2]; }
      }
      const l = Math.hypot(x, y, z) || 1;
      n.set([x / l, y / l, z / l], f * 9 + k * 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

main().catch(e => {
  console.error(e);
  $('load').hidden = false;
  $('load').textContent = '載入失敗：' + (e.message || e);
});
