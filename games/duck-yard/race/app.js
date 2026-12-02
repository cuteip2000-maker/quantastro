import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import load from '../vendor/mujoco.js';
import { Race, Mlp, DT } from './race.js?v=race1';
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
  const [wasm, metaB, mjb, shape, w] = await Promise.all(['../vendor/mujoco.wasm', 'data/meta.json', 'data/race3.mjb', 'data/duck.bin', 'data/roller.bin'].map(get));
  $('load').textContent = '準備溜冰場…';
  await new Promise(r => setTimeout(r, 30));
  const meta = JSON.parse(new TextDecoder().decode(metaB));
  const mj = await load({ wasmBinary: new Uint8Array(wasm) });
  run(new Race(mj, { meta, mjb: new Uint8Array(mjb), net: new Mlp(w) }), meta, shape);
}

function run(race, meta, shape) {
  const T = race.track, touch = matchMedia('(pointer:coarse)').matches;
  const gl = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  gl.shadowMap.enabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .02, 60);
  cam.up.set(0, 0, 1);
  const orbit = new OrbitControls(cam, gl.domElement);
  Object.assign(orbit, { enableDamping: true, maxPolarAngle: 1.5, minDistance: .35, maxDistance: 12, enablePan: false });
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x7c9a5a, 1.6);
  hemi.position.set(0, 0, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.2);
  sun.position.set(1.5, -2, 4); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 9 });
  sun.shadow.normalBias = .004;
  scene.add(sun);

  // ---------- 場地：森林跑道或城市街道（只是畫面，物理上都是平地） ----------
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const tex = (w, h, draw, rep = [1, 1]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
    t.repeat.set(...rep);
    return t;
  };
  // 沿跑道的帶狀網格：從 off0 到 off1，貼圖的 u 沿著跑道走
  const band = (off0, off1, z, mat, n = 240) => {
    const pos = [], uv = [], idx = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n * T.lap;
      for (const [j, o] of [[0, off0], [1, off1]]) { const p = T.at(s, o); pos.push(p[0], p[1], z); uv.push(s, j); }
      if (k < n) { const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }   // 法線朝上
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
    return m;
  };
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const farFromTrack = (x, y, m) => Math.abs(T.locate(x, y)[1]) > T.W / 2 + m;
  const W2 = T.W / 2;
  const themes = {
    forest() {
      const g = new THREE.Group();
      scene.background = new THREE.Color(0xbfe0f5); scene.fog = new THREE.Fog(0xbfe0f5, 9, 22);
      const grass = tex(2, 2, (c) => { c.fillStyle = '#7fb262'; c.fillRect(0, 0, 2, 2); c.fillStyle = '#76a95a'; c.fillRect(0, 0, 1, 1); c.fillRect(1, 1, 1, 1); }, [90, 90]);
      grass.magFilter = THREE.NearestFilter;
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ map: grass }));
      ground.receiveShadow = true; g.add(ground);
      g.add(band(-W2 - .07, W2 + .07, .0008, lam(0xb39368)));             // 泥土路肩
      const path = tex(256, 64, (c, w, h) => {                            // 公園步道
        c.fillStyle = '#9a9590'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '40,40,40'},.08)`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
        c.fillStyle = '#f3efe6'; c.fillRect(0, h * .02, w, 2); c.fillRect(0, h * .98 - 2, w, 2);
      }, [1, 1]);
      path.repeat.set(1 / .5, 1);
      g.add(band(-W2, W2, .0016, new THREE.MeshLambertMaterial({ map: path })));
      // 樹：樹幹＋兩層樹冠
      const trunks = [], crowns = [];
      for (let i = 0; i < 400 && trunks.length < 90; i++) {
        const x = (rnd() - .5) * 14, y = (rnd() - .5) * 11, h = .5 + rnd() * .7;
        const inner = Math.abs(x) < T.S / 2 + .1 && Math.abs(y) < T.R - W2 - .15;
        if (!farFromTrack(x, y, .3) || (y < -1.3 && Math.abs(x) < 4.5) || (Math.hypot(x, y) < 3.2 && !inner && rnd() < .5)) continue;   // 鏡頭前面不種樹
        if (inner && trunks.some(t => Math.hypot(t[0] - x, t[1] - y) < .35)) continue;
        trunks.push([x, y, h]); crowns.push([x, y, h, rnd()]);
      }
      const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .035, 1, 7).rotateX(Math.PI / 2), lam(0x7a5636), trunks.length);
      const cm = new THREE.InstancedMesh(new THREE.ConeGeometry(.2, .55, 9).rotateX(Math.PI / 2), lam(0xffffff), crowns.length * 2);
      const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
      const greens = [0x3f8a46, 0x2f7a40, 0x4f9a4c, 0x5a9f3e].map(c => new THREE.Color(c));
      trunks.forEach(([x, y, h], k) => tm.setMatrixAt(k, M4.compose(v.set(x, y, h * .35), q, sc.set(1, 1, h * .7))));
      crowns.forEach(([x, y, h, r], k) => {
        const s = .7 + r * .6;
        cm.setMatrixAt(2 * k, M4.compose(v.set(x, y, h * .62), q, sc.set(s, s, s)));
        cm.setMatrixAt(2 * k + 1, M4.compose(v.set(x, y, h * .62 + .22 * s), q, sc.set(s * .75, s * .75, s * .8)));
        cm.setColorAt(2 * k, greens[k % 4]); cm.setColorAt(2 * k + 1, greens[(k + 1) % 4]);
      });
      for (const m of [tm, cm]) { m.castShadow = true; g.add(m); }
      const bush = new THREE.InstancedMesh(new THREE.SphereGeometry(.08, 10, 8), lam(0x4b8f3d), 40);
      let nb = 0;
      for (let i = 0; i < 300 && nb < 40; i++) {
        const x = (rnd() - .5) * 9, y = (rnd() - .5) * 7;
        if (farFromTrack(x, y, .15)) bush.setMatrixAt(nb++, M4.compose(v.set(x, y, .03), q, sc.set(1, 1, .7)));
      }
      bush.count = nb; bush.castShadow = true; g.add(bush);
      const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(.012, 6, 5), lam(0xffffff), 160);
      const fc = [0xff7aa8, 0xffe066, 0xffffff, 0xb48cff].map(c => new THREE.Color(c));
      let nf = 0;
      for (let i = 0; i < 900 && nf < 160; i++) {
        const x = (rnd() - .5) * 8, y = (rnd() - .5) * 6;
        if (farFromTrack(x, y, .1)) { flowers.setMatrixAt(nf, M4.makeTranslation(x, y, .012)); flowers.setColorAt(nf, fc[nf % 4]); nf++; }
      }
      flowers.count = nf; g.add(flowers);
      g.add(arch(0x8a5a35, 0xf2e8c9, '森林盃'));
      return g;
    },
    city() {
      const g = new THREE.Group();
      scene.background = new THREE.Color(0xcfe3f2); scene.fog = new THREE.Fog(0xcfe3f2, 10, 24);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lam(0xb9bbbf));
      ground.receiveShadow = true; g.add(ground);
      const walk = tex(64, 64, (c, w, h) => { c.fillStyle = '#d9d6cf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9b5ad'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); });
      walk.repeat.set(1 / .12, 1);
      g.add(band(W2 + .02, W2 + .32, .0016, new THREE.MeshLambertMaterial({ map: walk })));   // 人行道
      g.add(band(-W2 - .32, -W2 - .02, .0016, new THREE.MeshLambertMaterial({ map: walk.clone() })));
      const road = tex(256, 128, (c, w, h) => {                           // 柏油路：白色邊線、虛線分道線
        c.fillStyle = '#3c3f45'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .06})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
        c.fillStyle = '#f2f2f2'; c.fillRect(0, 3, w, 4); c.fillRect(0, h - 7, w, 4);
        c.fillStyle = '#f7d046';
        for (const y of [h / 3, 2 * h / 3]) for (let x = 0; x < w; x += 64) c.fillRect(x, y - 1.5, 34, 3);
      });
      road.repeat.set(1 / .4, 1);
      g.add(band(-W2, W2, .002, new THREE.MeshLambertMaterial({ map: road })));
      // 彎道紅白路緣石
      const kerb = new THREE.InstancedMesh(new THREE.BoxGeometry(.06, .03, .008), lam(0xffffff), 200);
      const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
      let nk = 0;
      for (let s = 0; s < T.lap; s += .06) {
        const p = T.at(s);
        if (!p[3]) continue;
        for (const o of [-W2 - .015, W2 + .015]) {
          const a = T.at(s, o);
          kerb.setMatrixAt(nk, M4.compose(v.set(a[0], a[1], .004), q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a[2]), sc));
          kerb.setColorAt(nk++, new THREE.Color(Math.round(s / .06) % 2 ? 0xd7263d : 0xffffff));
        }
      }
      kerb.count = nk; g.add(kerb);
      // 大樓：窗戶貼圖
      const win = tex(64, 128, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
        for (let y = 6; y < h; y += 16) for (let x = 5; x < w; x += 15) { c.fillStyle = rnd() < .25 ? '#ffe9a8' : '#8fb4d6'; c.fillRect(x, y, 9, 10); }
      });
      const cols = [0xe9d8c4, 0xc9d6e3, 0xf0c9a8, 0xd2d8c2, 0xbfc6d4, 0xe8b8b0];
      const box = new THREE.BoxGeometry(1, 1, 1);
      for (let i = 0; i < 400 && g.children.length < 70; i++) {
        const x = (rnd() - .5) * 16, y = (rnd() - .5) * 13, bw = .45 + rnd() * .5, bd = .45 + rnd() * .5, h = .5 + rnd() * 2.2;
        if (Math.abs(x) < T.S / 2 + T.R + W2 + .9 && Math.abs(y) < T.R + W2 + .9) continue;
        const t = win.clone(); t.repeat.set(Math.max(1, Math.round(bw * 4)), Math.max(1, Math.round(h * 2.5)));
        const m = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: cols[i % cols.length], map: t }));
        m.scale.set(bw, bd, h); m.position.set(x, y, h / 2); m.castShadow = m.receiveShadow = true;
        g.add(m);
      }
      // 中間的小公園
      const park = new THREE.Mesh(new THREE.PlaneGeometry(T.S, 2 * (T.R - W2 - .06)), lam(0x86b868));
      park.position.z = .001; park.receiveShadow = true; g.add(park);
      for (const x of [-.8, -.3, .3, .8]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(.02, .025, .3, 7).rotateX(Math.PI / 2), lam(0x7a5636));
        t.position.set(x, 0, .15); g.add(t);
        const c = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), lam(0x3f8a46));
        c.position.set(x, 0, .36); c.castShadow = true; g.add(c);
      }
      // 路燈
      for (let s = .4; s < T.lap; s += 1.05) {
        const a = T.at(s, W2 + .22);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .55, 6).rotateX(Math.PI / 2), lam(0x4a4f57));
        pole.position.set(a[0], a[1], .275); pole.castShadow = true; g.add(pole);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
        lamp.position.set(a[0], a[1], .56); g.add(lamp);
      }
      // 斑馬線
      for (let k = 0; k < 6; k++) {
        const z = new THREE.Mesh(new THREE.PlaneGeometry(.05, T.W - .04), lam(0xf2f2f2));
        const a = T.at(T.S / 2 + Math.PI * T.R + .6 + k * .1);   // 上面那段直線
        z.position.set(a[0], a[1], .0026); g.add(z);
      }
      g.add(arch(0x4a4f57, 0xffd166, '城市盃'));
      return g;
    },
  };
  // 終點線＋拱門
  function arch(pole, banner, text) {
    const g = new THREE.Group(), [x0, y0] = T.at(0);
    const fin = tex(64, 64, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 16, j * 16, 16, 16); } });
    fin.repeat.set(1, T.W / .08);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(.04, T.W), new THREE.MeshLambertMaterial({ map: fin }));
    line.position.set(x0, y0, .003); g.add(line);
    for (const o of [-W2 - .06, W2 + .06]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .62, 8).rotateX(Math.PI / 2), lam(pole));
      p.position.set(x0, -T.R - o, .31); p.castShadow = true; g.add(p);
    }
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#' + new THREE.Color(banner).getHexString(); x.fillRect(0, 0, 512, 96);
    x.fillStyle = '#16203f'; x.font = 'bold 56px "Noto Sans TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(`🏁 ${text} 🏁`, 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(T.W + .16, .13), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
    b.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZXY');            // 橫跨跑道、面向跑來的方向
    b.position.set(x0, y0, .58); g.add(b);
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
  const links = [];
  race.ducks.forEach((d, i) => {
    const groups = {};
    meta.parts.forEach((p, k) => {
      const id = d.info.bodies[p.body], g = groups[id] ??= new THREE.Group();
      const m = new THREE.Mesh(geos[k], new THREE.MeshStandardMaterial({ color: p.dye && DYE[i] ? DYE[i] : rgb(p.color), roughness: .6, side: THREE.DoubleSide }));
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    });
    for (const [id, g] of Object.entries(groups)) { scene.add(g); links.push([+id, g]); }
  });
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
  let guess = null, follow = -1, speed = 1, msgT;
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
  ['全場', ...NAMES].forEach((t, i) => {
    const b = document.createElement('button'); b.textContent = t;
    b.onclick = () => { aim(i - 1); press($('cams'), b); };
    b.setAttribute('aria-pressed', i === 0);
    $('cams').append(b);
  });

  // ---------- 鏡頭 ----------
  const view = () => {
    const far = Math.max(1, 1.5 / cam.aspect + .1);
    orbit.target.set(0, 0, 0);
    cam.position.set(1.7 * far, -3.3 * far, 2.7 * far);
  };
  const aim = k => { follow = k; if (k < 0) view(); };
  let shown = '';
  const size = () => {
    const w = innerWidth || 1024, h = innerHeight || 768, now = innerWidth ? (w > h ? '橫' : '直') : '';
    gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (now !== shown && follow < 0) view();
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
    race.reset(); follow = -1; press($('cams'), $('cams').firstChild); view();
    $('setup').hidden = true; $('live').hidden = false; $('board').hidden = false; $('result').hidden = true;
    phase.now = 'race'; phase.count = null; reported = false;
  };
  $('start').onclick = start;
  $('again').onclick = () => {
    phase.now = 'setup'; race.reset();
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
    return [`第 ${lap}/${race.laps} 圈　指令 ${fmt(d.want[0])}　實際 ${fmt(Math.max(0, d.speed))} m/s`, false];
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
    if (win.line === 'in') why.push(`${NAMES[win.i]}跑內線：彎道內側的路比較短。`);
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
  const done = { race: 0, winner: 0, speed: 0 };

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
    if (follow >= 0) {                                   // 跟拍：在鴨子後上方
      const d = race.ducks[follow], a = d.yaw;
      const back = cam.aspect < 1 ? 1.05 : .75;
      off.set(d.x - back * Math.cos(a), d.y - back * Math.sin(a), cam.aspect < 1 ? .45 : .38);
      cam.position.lerp(off, Math.min(1, dt * 3));
      orbit.target.lerp(v.set(d.x + .2 * Math.cos(a), d.y + .2 * Math.sin(a), .1), Math.min(1, dt * 5));
    }
    orbit.update();
    if (voice.live) {
      voice.ear(cam);
      if (rolls) race.ducks.forEach((d, i) => {
        const p = head(d), r = rolls[i], s = phase.now === 'race' ? Math.max(0, Math.min(.3, d.speed)) : 0, t = voice.ctx.currentTime;
        r.g.gain.setTargetAtTime(s * .5, t, .1);
        if (r.pan.positionX) { r.pan.positionX.value = p[0]; r.pan.positionY.value = p[1]; r.pan.positionZ.value = p[2]; }
        else r.pan.setPosition(...p);
      });
    }
    gl.render(scene, cam);
    race.ducks.forEach((d, i) => {
      const p = d.info.trunk * 3;
      v.set(race.xpos[p], race.xpos[p + 1], race.xpos[p + 2] + .17).project(cam);
      tags[i].hidden = v.z > 1;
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
