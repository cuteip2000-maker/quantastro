// 物理實驗室共用程式：載入 MuJoCo 網頁版（和鴨子院子共用 games/duck-yard/vendor）、把模型畫成 three.js、滑桿與任務星星
import * as THREE from 'three';
import { OrbitControls } from '../duck-yard/vendor/OrbitControls.js';
import load from '../duck-yard/vendor/mujoco.js';

export { THREE };
export const $ = id => document.getElementById(id);
export const DEG = Math.PI / 180;
export const G = 9.81;

// ---------- 載入 MuJoCo（約 11 MB，顯示進度） ----------
let mjP = null;
async function getBytes(url, onp) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`讀取失敗（${r.status}）`);
  const parts = [], rd = r.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); got += value.length; onp && onp(got);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
export function getMujoco(onp) {
  return mjP ||= getBytes(new URL('../duck-yard/vendor/mujoco.wasm', import.meta.url), onp).then(b => load({ wasmBinary: b }));
}

// ---------- 小音效（只用 Web Audio 合成） ----------
let ac = null, muted = false;
export function setMuted(v) { muted = v; }
function audio() {
  if (muted) return null;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function beep(freq = 880, dur = .12, vol = .15, type = 'sine') {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
export function clack(vol = .3) {                       // 金屬球相撞的「喀」
  const a = audio(); if (!a) return;
  const t = a.currentTime, n = Math.floor(a.sampleRate * .03), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * .12));
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 3; g.gain.value = Math.min(.6, vol);
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
export function chime() { beep(784, .14, .12); setTimeout(() => beep(1175, .22, .12), 110); }

// ---------- 實驗台：MuJoCo 模型 + three.js 畫面 ----------
export class Lab {
  constructor(mj, view, { cam = [2.4, -3.2, 1.6], target = [0, 0, .7], fov = 40, shadow = 3, minD = .5, maxD = 12, floor = true } = {}) {
    this.mj = mj; this.view = view;
    const touch = matchMedia('(pointer:coarse)').matches;
    const gl = this.gl = new THREE.WebGLRenderer({ antialias: true });
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 2));
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    view.prepend(gl.domElement);
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#e9f3fc');
    const camera = this.camera = new THREE.PerspectiveCamera(fov, 1, .02, 80);
    camera.up.set(0, 0, 1); camera.position.set(...cam);
    const orbit = this.orbit = new OrbitControls(camera, gl.domElement);
    orbit.target.set(...target);
    Object.assign(orbit, { enableDamping: true, maxPolarAngle: 1.52, minDistance: minD, maxDistance: maxD, enablePan: false });
    const hemi = new THREE.HemisphereLight(0xf2f8ff, 0xb9c6d6, 1.5); hemi.position.set(0, 0, 1); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 2.0);
    sun.position.set(2, -3, 6); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: .5, far: 20 });
    sun.shadow.normalBias = .02;
    scene.add(sun);
    if (floor) {                                          // 實驗室地板（只有畫面，物理的地板由各實驗自己放）
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'); x.fillStyle = '#f4f7fb'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = '#d6e1ee'; x.lineWidth = 4; x.strokeRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }));
      f.receiveShadow = true; f.position.z = -.001; scene.add(f);
    }
    this.group = new THREE.Group(); scene.add(this.group);
    this.extra = new THREE.Group(); scene.add(this.extra);  // 各實驗自己的裝飾
    this.meshes = []; this.byName = {};
    this.running = false; this.speed = 1; this.t = 0; this.acc = 0; this.maxSteps = 4000;
    this.onStep = null; this.onFrame = null;
    new ResizeObserver(() => this.resize()).observe(view);
    this.resize();
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (this.m && this.running) {
        this.acc += dt * this.speed;
        let n = Math.floor(this.acc / this.dt);
        if (n > this.maxSteps) { n = this.maxSteps; this.acc = 0; } else this.acc -= n * this.dt;
        this.steps(n);
      }
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const w = this.view.clientWidth, h = this.view.clientHeight;
    if (!w || !h) return;
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  // 編譯新的模型（參數改了就重建，模型很小，很快）
  load(xml, style = () => null) {
    const mj = this.mj;
    if (this.m) { this.d.delete(); this.m.delete(); }
    this.m = mj.MjModel.from_xml_string(xml);
    this.d = new mj.MjData(this.m);
    this.dt = this.m.opt.timestep; this.t = 0; this.acc = 0;
    for (const o of this.meshes) { o.mesh.geometry.dispose(); this.group.remove(o.mesh); }
    this.meshes = []; this.byName = {};
    const m = this.m, type = m.geom_type, size = m.geom_size, rgba = m.geom_rgba;
    for (let i = 0; i < m.ngeom; i++) {
      const name = m.geom(i).name, s = [size[3 * i], size[3 * i + 1], size[3 * i + 2]], c = [...rgba.slice(4 * i, 4 * i + 4)];
      const st = style(name, i) || {};
      if (st.hide || (c[3] === 0 && !st.color)) continue;
      let geo;
      switch (type[i]) {
        case 2: geo = new THREE.SphereGeometry(s[0], 32, 20); break;
        case 3: geo = new THREE.CapsuleGeometry(s[0], 2 * s[1], 6, 16).rotateX(Math.PI / 2); break;
        case 4: geo = new THREE.SphereGeometry(1, 32, 20).scale(...s); break;
        case 5: geo = new THREE.CylinderGeometry(s[0], s[0], 2 * s[1], st.seg || 28).rotateX(Math.PI / 2); break;
        case 6: geo = new THREE.BoxGeometry(2 * s[0], 2 * s[1], 2 * s[2]); break;
        default: continue;                               // 平面等：畫面另外處理
      }
      const mat = st.material || new THREE.MeshStandardMaterial({
        color: st.color || new THREE.Color(c[0], c[1], c[2]), roughness: st.rough ?? .5, metalness: st.metal ?? .05,
        transparent: (st.opacity ?? c[3]) < 1, opacity: st.opacity ?? c[3], map: st.map || null });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false; mesh.castShadow = st.shadow ?? true; mesh.receiveShadow = true;
      this.group.add(mesh);
      this.meshes.push({ i, mesh }); if (name) this.byName[name] = mesh;
    }
    mj.mj_forward(m, this.d);
    this.sync();
    return this;
  }
  id(kind, name) { return this.mj.mj_name2id(this.m, this.mj.mjtObj['mjOBJ_' + kind].value, name); }
  get qpos() { return this.d.qpos; }
  get qvel() { return this.d.qvel; }
  forward() { this.mj.mj_forward(this.m, this.d); this.sync(); }
  steps(n) {
    const mj = this.mj, m = this.m, d = this.d;
    for (let k = 0; k < n; k++) {
      mj.mj_step(m, d); this.t += this.dt;
      if (this.onStep && this.onStep(this) === false) { this.running = false; break; }
    }
  }
  // 測試用：不用等畫面，直接算 sec 秒
  advance(sec) { const was = this.running; this.running = true; this.steps(Math.round(sec / this.dt)); this.running = was && this.running; this.sync(); }
  sync() {
    const d = this.d, p = d.geom_xpos, R = d.geom_xmat;
    for (const { i, mesh } of this.meshes) {
      const a = 9 * i, b = 3 * i;
      mesh.matrix.set(R[a], R[a + 1], R[a + 2], p[b], R[a + 3], R[a + 4], R[a + 5], p[b + 1], R[a + 6], R[a + 7], R[a + 8], p[b + 2], 0, 0, 0, 1);
      mesh.matrixWorldNeedsUpdate = true;
    }
  }
  draw() {
    if (this.m) this.sync();
    this.onFrame && this.onFrame(this);
    this.orbit.update();
    this.gl.render(this.scene, this.camera);
  }
}

// ---------- 介面小工具 ----------
export function slider(host, { label, min, max, step, value, fmt = v => v, on }) {
  const el = document.createElement('label'); el.className = 'sl';
  el.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}"><output></output>`;
  host.appendChild(el);
  const inp = el.querySelector('input'), out = el.querySelector('output');
  const api = {
    el, get value() { return +inp.value; },
    set(v, fire = true) { inp.value = v; out.textContent = fmt(+inp.value); if (fire && on) on(+inp.value); },
    range(a, b) { inp.min = a; inp.max = b; out.textContent = fmt(+inp.value); }
  };
  inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); on && on(+inp.value); });
  out.textContent = fmt(value);
  return api;
}
export function seg(host, label, opts, value, on) {
  const el = document.createElement('div'); el.className = 'seg'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', label);
  el.innerHTML = `<span>${label}</span>` + opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v == value}">${t}</button>`).join('');
  host.appendChild(el);
  let cur = value;
  const api = {
    el, get value() { return cur; },
    set(v, fire = true) { cur = v; el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v == v)); if (fire && on) on(v); }
  };
  el.querySelectorAll('button').forEach(b => b.onclick = () => {
    const o = opts.find(([v]) => String(v) === b.dataset.v); api.set(o[0]);
  });
  return api;
}
let toastT = 0;
export function toast(msg, ms = 2200) {
  const el = $('toast'); if (!el) return;
  el.textContent = msg; el.hidden = false; el.style.opacity = 1;
  clearTimeout(toastT); toastT = setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.hidden = true, 300); }, ms);
}

// 折線圖：好幾條線，x 是時間（只畫最近 span 秒）
export class Plot {
  constructor(canvas, { span = 8, ymin = -1, ymax = 1, ylabel = '', series = [{ color: '#2f7fd1' }], zero = true } = {}) {
    Object.assign(this, { canvas, span, ymin, ymax, ylabel, series, zero });
    this.data = series.map(() => []);
  }
  clear() { this.data = this.series.map(() => []); this.draw(); }
  push(k, t, y) { const a = this.data[k]; a.push(t, y); if (a.length > 4000) a.splice(0, 2); }
  draw() {
    const c = this.canvas, r = devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
    const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, H);
    let tmax = 0; const a0 = this.data[0];                // 跟著第一條線（這一次）走
    if (a0.length) tmax = a0[a0.length - 2]; else for (const a of this.data) if (a.length) tmax = Math.max(tmax, a[a.length - 2]);
    const t0 = Math.max(0, tmax - this.span), L = 34, B = 18;
    const X = t => L + (t - t0) / this.span * (W - L - 6), Y = y => 6 + (1 - (y - this.ymin) / (this.ymax - this.ymin)) * (H - 6 - B);
    x.font = '11px system-ui,sans-serif'; x.fillStyle = '#53657e'; x.strokeStyle = '#e3ebf4'; x.lineWidth = 1;
    for (let s = Math.ceil(t0); s <= t0 + this.span; s++) { x.beginPath(); x.moveTo(X(s), 6); x.lineTo(X(s), H - B); x.stroke(); x.fillText(s + 's', X(s) - 6, H - 4); }
    if (this.zero && this.ymin < 0) { x.strokeStyle = '#b8c7d8'; x.beginPath(); x.moveTo(L, Y(0)); x.lineTo(W - 6, Y(0)); x.stroke(); }
    x.fillText(String(this.ymax), 2, 14); x.fillText(String(this.ymin), 2, H - B);
    x.save(); x.translate(10, (H - B) / 2 + 20); x.rotate(-Math.PI / 2); x.fillText(this.ylabel, 0, 0); x.restore();
    this.data.forEach((a, k) => {
      if (a.length < 4) return;
      x.strokeStyle = this.series[k].color; x.lineWidth = 2; x.beginPath();
      let first = true;
      for (let i = 0; i < a.length; i += 2) { if (a[i] < t0) continue; const px = X(a[i]), py = Y(Math.max(this.ymin, Math.min(this.ymax, a[i + 1]))); first ? x.moveTo(px, py) : x.lineTo(px, py); first = false; }
      x.stroke();
    });
  }
}

// ---------- 任務與星星：達成條件 → 回答問題 → 第一次答對 3 星、第二次 2 星、之後 1 星 ----------
// list: [{t:標題, p:要做什麼, hint:提示, q:問題, a:[正解, 錯, 錯], why:解說}]
export class Missions {
  constructor(host, key, list) {
    this.host = host; this.key = key; this.list = list;
    let s = null;
    try { s = JSON.parse(localStorage.getItem(key)); } catch (e) {}
    this.stars = Array.isArray(s) && s.length === list.length ? s.map(v => Math.max(0, Math.min(3, v | 0))) : list.map(() => 0);
    this.reached = list.map(() => false); this.tries = list.map(() => 0); this.answered = list.map(() => null);
    this.prog = list.map(() => '');
    this.order = list.map(m => this.shuffle(m.a.map((_, k) => k)));
    this.cur = Math.max(0, this.stars.findIndex(v => !v));
    this.render();
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.stars)); } catch (e) {} }
  pick(i) { this.cur = i; this.render(); }
  setProg(i, text) { if (this.prog[i] === text) return; this.prog[i] = text; if (i === this.cur) { const el = this.host.querySelector('.prog'); if (el) el.textContent = text; } }
  reach(i) {
    if (this.reached[i]) return;
    this.reached[i] = true; this.cur = i;
    toast(`任務 ${i + 1} 達成！回答一個問題拿星星`); chime();
    this.render();
  }
  // k：0 是正解（畫面上的順序是打亂的）
  answer(k, i = this.cur) {
    if (!this.reached[i] || this.answered[i] === 0) return;
    const m = this.list[i];
    if (k === 0) {
      const s = this.tries[i] === 0 ? 3 : this.tries[i] === 1 ? 2 : 1;
      this.stars[i] = Math.max(this.stars[i], s); this.answered[i] = 0; this.save();
      this.lastStars = s; chime(); toast(`答對了！得到 ${'★'.repeat(s)}`);
    } else { this.tries[i]++; this.answered[i] = k; beep(220, .18, .12, 'square'); }
    this.render();
  }
  render() {
    const i = this.cur, m = this.list[i], st = n => '★'.repeat(n) + '☆'.repeat(3 - n);
    let body;
    if (this.reached[i]) {
      const done = this.answered[i] === 0;
      body = `<p class="got">✔ 已經做到了！${done ? '' : '回答問題拿星星：'}</p><div class="quiz"><p><b>${m.q}</b></p>` +
        this.order[i].map(k => `<button type="button" data-k="${k}" class="${done && k === 0 ? 'ok' : ''}${this.answered[i] === k && k !== 0 ? 'no' : ''}" ${done ? 'disabled' : ''}>${m.a[k]}</button>`).join('') +
        `</div>${this.answered[i] && this.answered[i] !== 0 ? '<p class="hint">不對喔，再想想看（看看實驗的結果）。</p>' : ''}${done ? `<div class="explain">${m.why}</div>` : ''}`;
    } else {
      body = `<p class="prog">${this.prog[i]}</p>${this.stars[i] ? `<p class="hint">之前已經拿到 ${st(this.stars[i])}，可以再做一次。</p>` : ''}`;
    }
    this.host.innerHTML = `<div class="mtabs" role="group" aria-label="任務">${this.list.map((o, k) => `<button type="button" data-i="${k}" aria-pressed="${k === i}">任務 ${k + 1}<span class="st">${st(this.stars[k])}</span></button>`).join('')}</div>
      <div class="mission"><h3>${m.t}</h3><p>${m.p}</p>${m.hint ? `<p class="hint">提示：${m.hint}</p>` : ''}${body}</div>`;
    this.host.querySelectorAll('.mtabs button').forEach(b => b.onclick = () => this.pick(+b.dataset.i));
    this.host.querySelectorAll('.quiz button').forEach(b => b.onclick = () => this.answer(+b.dataset.k));
  }
}

// 載入畫面 + 錯誤顯示
export async function start(view, opts) {
  const ld = document.createElement('div'); ld.className = 'load'; ld.textContent = '載入物理引擎…'; view.appendChild(ld);
  try {
    const mj = await getMujoco(n => ld.textContent = `載入物理引擎… ${(n / 1e6).toFixed(1)} / 11.2 MB`);
    const lab = new Lab(mj, view, opts);
    ld.remove();
    return lab;
  } catch (e) {
    ld.textContent = '物理引擎載入失敗，請重新整理再試一次。（' + e.message + '）';
    throw e;
  }
}
