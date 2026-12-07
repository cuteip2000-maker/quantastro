// 機器狗公園模擬核心（瀏覽器與 Node 共用，不含畫面）
// 物理：MuJoCo（WASM）；狗：MuJoCo Menagerie 的 Unitree Go1（BSD-3-Clause）
// 走路和爬起來的 AI 是這個專案自己用強化學習訓練的（train/），觀測要和 train/env.py 的 observe() 完全一樣
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const NQ = 19;

// 小型神經網路：48 → 512 → 256 → 128 → 12（ELU），權重是 float32 依序 W(列優先)、b
export class Mlp {
  constructor(buf, dims = [48, 512, 256, 128, 12]) {
    const f = new Float32Array(buf);
    let o = 0;
    this.layers = [];
    for (let k = 0; k + 1 < dims.length; k++) {
      const i = dims[k], n = dims[k + 1];
      this.layers.push({ i, n, w: f.subarray(o, o += i * n), b: f.subarray(o, o += n), out: new Float32Array(n) });
    }
    if (o !== f.length) throw new Error('AI 檔案大小不對');
  }
  run(x) {
    const L = this.layers;
    L.forEach((l, k) => {
      const { i: ni, n, w, b, out } = l;
      for (let r = 0, p = 0; r < n; r++) {
        let s = b[r];
        for (let c = 0; c < ni; c++) s += w[p++] * x[c];
        out[r] = k < L.length - 1 && s < 0 ? Math.expm1(s) : s;
      }
      x = out;
    });
    return x;
  }
}

// 四元數 → 旋轉矩陣（身體 → 世界），和 env.py 的 quat_rot 一樣
function rot(q, o) {
  const w = q[o], x = q[o + 1], y = q[o + 2], z = q[o + 3];
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}

export class Park {
  // assets: { meta, mjb: Uint8Array, walk: Mlp, getup: Mlp, terrain: Uint16Array }
  constructor(mj, { meta, mjb, walk, getup, terrain }) {
    this.mj = mj; this.meta = meta; this.nets = { walk, getup };
    const vfs = new mj.MjVFS();
    vfs.addBuffer('park.mjb', mjb);
    this.model = mj.MjModel.from_binary_path('park.mjb', vfs);
    vfs.delete();
    this.data = new mj.MjData(this.model);
    const h = meta.hfield;
    this.hf = { nr: h.nrow, nc: h.ncol, sx: h.size[0], sy: h.size[1], z: h.size[2], H: terrain };
    this.pose = Float64Array.from(meta.pose);
    const r = this.model.actuator_ctrlrange;
    this.lo = Array.from({ length: 12 }, (_, k) => r[2 * k]); this.hi = Array.from({ length: 12 }, (_, k) => r[2 * k + 1]);
    this.obs = new Float32Array(48);
    this.act = new Float32Array(12);
    this.target = new Float64Array(12);
    this.cmd = [0, 0, 0];            // AI 收到的指令（平滑後）
    this.want = [0, 0, 0];           // 想要的指令 [前後 m/s, 左右 m/s, 轉彎 rad/s]
    this.reset();
  }
  views() {
    const d = this.data;
    this.qpos = d.qpos; this.qvel = d.qvel; this.ctrl = d.ctrl; this.xpos = d.xpos; this.xquat = d.xquat;
  }
  reset(x = 0, y = 0, yaw = Math.PI / 2) {
    this.mj.mj_resetData(this.model, this.data);
    this.views();
    this.place(x, y, yaw);
    this.putBall(this.meta.places.ball);
    this.mode = 'walk'; this.sub = 0; this.time = 0; this.downT = 0; this.upT = 0; this.falls = 0; this.getups = 0;
    this.mj.mj_forward(this.model, this.data);
    this.views();
  }
  place(x, y, yaw) {
    const q = this.qpos;
    q.set([x, y, this.height(x, y) + .3, Math.cos(yaw / 2), 0, 0, Math.sin(yaw / 2)], 0);
    q.set(this.pose, 7);
    for (let k = 0; k < 18; k++) this.qvel[k] = 0;
    this.act.fill(0); this.cmd = [0, 0, 0];
    for (let k = 0; k < 12; k++) this.ctrl[k] = this.pose[k];
    this.mode = 'walk'; this.downT = this.upT = 0;
  }
  // ---------- 地形 ----------
  height(x, y) {                     // 和 MuJoCo 高度場一樣的雙線性內插
    const { nr, nc, sx, sy, z, H } = this.hf;
    const fx = clamp((x + sx) / (2 * sx) * (nc - 1), 0, nc - 1.001), fy = clamp((y + sy) / (2 * sy) * (nr - 1), 0, nr - 1.001);
    const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, g = (r, c) => H[r * nc + c] / 65535 * z;
    return (g(iy, ix) * (1 - ax) + g(iy, ix + 1) * ax) * (1 - ay) + (g(iy + 1, ix) * (1 - ax) + g(iy + 1, ix + 1) * ax) * ay;
  }
  // ---------- 狗的狀態 ----------
  get x() { return this.qpos[0]; }
  get y() { return this.qpos[1]; }
  get z() { return this.qpos[2]; }
  get yaw() { const q = this.qpos; return Math.atan2(2 * (q[3] * q[6] + q[4] * q[5]), 1 - 2 * (q[5] * q[5] + q[6] * q[6])); }
  get up() { const q = this.qpos; return 1 - 2 * (q[4] * q[4] + q[5] * q[5]); }   // 身體朝上的程度（1 = 正、-1 = 翻肚）
  get hrel() { return this.z - this.height(this.x, this.y); }
  speed() { return Math.hypot(this.qvel[0], this.qvel[1]); }
  dist(p) { return Math.hypot(p[0] - this.x, p[1] - this.y); }
  bearing(p) { return wrap(Math.atan2(p[1] - this.y, p[0] - this.x) - this.yaw); }
  // ---------- 球 ----------
  get ball() { const o = this.meta.ball_q; return [this.qpos[o], this.qpos[o + 1], this.qpos[o + 2]]; }
  putBall(p, drop = .5) {
    const o = this.meta.ball_q, v = this.meta.ball_v;
    this.qpos.set([p[0], p[1], this.height(p[0], p[1]) + drop, 1, 0, 0, 0], o);
    for (let k = 0; k < 6; k++) this.qvel[v + k] = 0;
  }
  // 推一下：身體突然有一個速度（訓練時也會隨機推，最多 1 m/s）
  // 大力（s > 2）：AI 太會站了，光推推不倒，所以同時把牠抬起來、往側邊翻
  push(dx, dy, s = 1) {
    this.qvel[0] += dx * s; this.qvel[1] += dy * s;
    this.qvel[2] += .15 * s;
    if (s > 2) {
      const R = rot(this.qpos, 3), side = dx * R[1] + dy * R[4];      // 推的方向在身體左邊還是右邊
      this.qvel[2] += 1.5; this.qvel[3] += (side >= 0 ? -1 : 1) * 10;
    }
  }
  // ---------- AI ----------
  observe() {
    const q = this.qpos, v = this.qvel, R = rot(q, 3), o = this.obs;
    for (let i = 0; i < 3; i++) {
      o[i] = (R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]) * 2;     // 身體座標的速度
      o[3 + i] = v[3 + i] * .25;                                         // 轉動速度
      o[6 + i] = -R[6 + i];                                              // 重力方向
    }
    o[9] = this.cmd[0] * 2; o[10] = this.cmd[1] * 2; o[11] = this.cmd[2] * .25;
    for (let k = 0; k < 12; k++) {
      o[12 + k] = q[7 + k] - this.pose[k];
      o[24 + k] = v[6 + k] * .05;
      o[36 + k] = this.act[k];
    }
    return o;
  }
  think() {
    // 跌倒了換「爬起來」的 AI，站穩了再換回「走路」的 AI
    const up = this.up, dt = this.meta.dt * this.meta.nsub;
    if (this.mode === 'walk') {
      this.downT = up < .5 || this.hrel < .13 ? this.downT + dt : 0;
      // 翻過去了就馬上換（讓走路 AI 亂踢，腳會卡住翻不回來）
      if (this.downT > .3 || up < .2) { this.mode = 'getup'; this.falls++; this.upT = 0; this.act.fill(0); this.cmd = [0, 0, 0]; }
    } else {
      this.upT = up > .9 && this.hrel > .22 ? this.upT + dt : 0;
      if (this.upT > .6) { this.mode = 'walk'; this.getups++; this.downT = 0; this.act.fill(0); this.cmd = [0, 0, 0]; }
    }
    const go = this.mode === 'walk';
    for (let k = 0; k < 3; k++) {    // 指令慢慢變，不要突然
      const s = (k < 2 ? 2.5 : 5) * dt;
      this.cmd[k] += clamp((go ? this.want[k] : 0) - this.cmd[k], -s, s);
    }
    const a = this.nets[this.mode].run(this.observe());
    for (let k = 0; k < 12; k++) {
      this.act[k] = clamp(a[k], -5, 5);
      this.target[k] = clamp(this.pose[k] + this.meta.act_scale * this.act[k], this.lo[k], this.hi[k]);
      this.ctrl[k] = this.target[k];
    }
  }
  // 前進一個物理步（4 毫秒）；每 5 步 AI 想一次（每秒 50 次）
  substep() {
    if (!this.qpos.length) this.views();
    if (this.sub === 0) this.think();
    const v = this.meta.ball_v;                         // 草地讓球慢下來
    this.qvel[v] *= 1 - 1.2 * this.meta.dt; this.qvel[v + 1] *= 1 - 1.2 * this.meta.dt;
    this.mj.mj_step(this.model, this.data);
    if (!this.qpos.length) this.views();
    this.time += this.meta.dt;
    this.sub = (this.sub + 1) % this.meta.nsub;
  }
}

// ---------- 自己走到某個地方（給撿球、手勢、聲音用） ----------
export function steer(park, p, { fast = 1, stop = .25, backOk = false } = {}) {
  const d = park.dist(p), b = park.bearing(p);
  if (d < stop) return [0, 0, 0];
  if (backOk && Math.abs(b) > 2.4 && d < 1.2) return [-.5, 0, clamp(2 * wrap(b + Math.PI), -1, 1)];
  const turn = clamp(2.2 * b, -1.5, 1.5);
  const go = clamp(d * 1.2, .25, fast) * Math.max(0, Math.cos(b)) ** 2;
  return [go, clamp(.6 * Math.sin(b) * Math.min(1, d), -.3, .3), turn];
}

// 往世界座標的方向走（可以側走），同時把頭轉向 face：把世界速度換成狗身體的前後、左右
export function move(P, vx, vy, face) {
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
  return [clamp(c * vx + s * vy, -.6, 1.2), clamp(-s * vx + c * vy, -.5, .5), clamp(2.2 * wrap(face - P.yaw), -1.3, 1.3)];
}

// 撿球：先繞到球的後面（球在狗和你中間），再用身體把球往你推
// 繞的方向選好就不換，避免在兩邊之間猶豫
export class Fetch {
  constructor(park, home) { this.park = park; this.home = home; this.stage = 'go'; this.t = 0; this.side = 0; }
  update(dt) {
    const P = this.park, b = P.ball, h = this.home;
    this.t += dt;
    const toH = Math.atan2(h[1] - b[1], h[0] - b[0]), ux = Math.cos(toH), uy = Math.sin(toH);
    if (Math.hypot(h[0] - b[0], h[1] - b[1]) < .7) { this.stage = 'done'; return [0, 0, 0]; }
    const rx = P.x - b[0], ry = P.y - b[1], along = -(rx * ux + ry * uy), lat = -rx * uy + ry * ux;   // along>0：狗在球後面
    const toBall = Math.atan2(-ry, -rx);
    if (this.stage === 'go') {
      const rel = wrap(Math.atan2(ry, rx) - (toH + Math.PI));
      let p;
      if (Math.abs(rel) > .8 && Math.hypot(rx, ry) < 1.7) {     // 站錯邊：繞著球走到後面
        if (!this.side) this.side = rel > 0 ? 1 : -1;
        const r = this.side > 0 ? (rel < -.5 ? rel + 2 * Math.PI : rel) : (rel > .5 ? rel - 2 * Math.PI : rel);
        const a = toH + Math.PI + r - this.side * .8;
        p = [b[0] + 1.0 * Math.cos(a), b[1] + 1.0 * Math.sin(a)];
      } else { this.side = 0; p = [b[0] - .6 * ux, b[1] - .6 * uy]; }
      const dx = p[0] - P.x, dy = p[1] - P.y, d = Math.hypot(dx, dy), sp = clamp(1.5 * d, .35, 1) / (d || 1);
      if (!this.side && d < .2 && Math.abs(wrap(toH - P.yaw)) < .3) this.stage = 'push';
      if (!this.side && d < .2) return [0, 0, clamp(2.2 * wrap(toH - P.yaw), -1.3, 1.3)];
      return move(P, dx * sp, dy * sp, d < .4 ? toH : toBall);
    }
    // push：沿著「球 → 你」的線往前走，左右偏了就側走修正
    if (along < .05 || along > 1 || Math.abs(lat) > .3) { this.stage = 'go'; return [0, 0, 0]; }
    return move(P, .55 * ux - 1.5 * lat * -uy, .55 * uy - 1.5 * lat * ux, toH);
  }
}
