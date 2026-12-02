// 溜冰場競速的物理和比賽規則（和 Python 版 microduck/race.py 相同）
// 溜冰動作：官方溜冰 AI（roller.onnx）；這裡只決定方向和速度指令
import { Mlp } from '../sim.js?v=emo';

export { Mlp };
export const DT = 0.005, DECIMATION = 4, CTRL_DT = DT * DECIMATION;
const DELAY = 4, VIN = 7.4, VIN_DROP = 0.1, VIN_MIN = 6.0, SCALE = 0.8;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };

// ---------- 跑道：中線每 1 公分一個點（Python 版 track_design.py 匯出） ----------
export class Track {
  constructor(M) {
    const T = M.track;
    this.x = T.x; this.y = T.y; this.z = T.z; this.curv = T.curv; this.n = T.x.length;
    this.step = M.step; this.lap = M.length; this.W = M.width;
    this.head = this.x.map((_, k) => {
      const a = (k + 1) % this.n, b = (k - 1 + this.n) % this.n;
      return Math.atan2(this.y[a] - this.y[b], this.x[a] - this.x[b]);
    });
  }
  // 弧長 s、偏移 off（正的是右邊）→ [x, y, 方向, 曲率, 高度]
  at(s, off = 0) {
    const u = (((s % this.lap) + this.lap) % this.lap) / this.step, k = Math.floor(u) % this.n, f = u - Math.floor(u), k2 = (k + 1) % this.n;
    const x = this.x[k] * (1 - f) + this.x[k2] * f, y = this.y[k] * (1 - f) + this.y[k2] * f;
    const h = this.head[k] + wrap(this.head[k2] - this.head[k]) * f, z = this.z[k] * (1 - f) + this.z[k2] * f;
    return [x + off * Math.sin(h), y - off * Math.cos(h), h, this.curv[k], z];
  }
  // 點 → [最近的弧長, 偏離中線多少（正的是右邊）]；hint：上次的位置，先在附近找
  locate(x, y, hint) {
    let best = -1, bd = Infinity;
    const scan = (a, b) => { for (let i = a; i < b; i++) { const k = ((i % this.n) + this.n) % this.n, dx = this.x[k] - x, dy = this.y[k] - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = k; } } };
    if (hint !== undefined) { const c = Math.round(hint / this.step); scan(c - 80, c + 80); }
    if (best < 0 || bd > .09) scan(0, this.n);
    const h = this.head[best], dx = x - this.x[best], dy = y - this.y[best];
    return [best * this.step + dx * Math.cos(h) + dy * Math.sin(h), dx * Math.sin(h) - dy * Math.cos(h)];
  }
}

class Skater {
  constructor(race, i) {
    this.race = race; this.i = i; this.info = race.meta.ducks[i];
    this.look = .35;
    const d = race.meta.defaults[i];
    this.setup(d.fast, d.corner, d.line);
  }
  setup(fast, corner, line) { Object.assign(this, { fast, corner, line }); }
  get x() { return this.race.qpos[this.info.fq]; }
  get y() { return this.race.qpos[this.info.fq + 1]; }
  get yaw() { const r = this.race.xmat, o = this.info.trunk * 9; return Math.atan2(r[o + 3], r[o]); }
  upright() { return this.race.xmat[this.info.trunk * 9 + 8] > .7; }
  get where() {                                        // 每個控制週期算一次
    if (this.whereId !== this.race.stepId) { this.whereId = this.race.stepId; this.whereV = this.race.track.locate(this.x, this.y, this.whereV?.[0]); }
    return this.whereV;
  }
  resetState() {
    const { pose } = this.race.meta, { fq, fv, q, v } = this.info, Y = this.race;
    for (let k = 0; k < 6; k++) Y.qvel[fv + k] = 0;
    q.forEach((a, k) => { Y.qpos[a] = pose[k]; Y.qvel[v[k]] = 0; });
    this.hist = Array(DELAY + 1).fill(pose);
    this.last = new Array(14).fill(0); this.target = pose.slice();
    this.want = [0, 0, 0]; this.vel = [0, 0, 0]; this.head = [0, 0, 0, 0];
  }
  spawn(s, off) {
    this.resetState();
    const [x, y, a, , z] = this.race.track.at(s, off), o = this.info.fq;
    this.race.qpos.set([x, y, z + this.race.meta.z0, Math.cos(a / 2), 0, 0, Math.sin(a / 2)], o);
    this.lane = off; this.whereId = -1; this.whereV = undefined;
  }
  steer(go) {
    const T = this.race.track, [s] = this.where, L = this.race.meta.lines;
    if (!go) {                                           // 停著：到終點的鴨子做表情（頭的指令，同院子）
      this.want = [0, 0, 0];
      const u = this.race.t, e = Math.min(1, Math.max(0, (u - (this.done ?? u)) * 2));
      const H = { win: [-.25, -.2, .3 * Math.sin(u * 12), .25 * Math.sin(u * 9)], ok: [-.05, .3 * Math.abs(Math.sin(u * 7)), 0, 0],
        sad: [.5, .4, .15 * Math.sin(u * 2), 0] }[this.cheer] ?? [0, 0, 0, 0];
      this.head = this.head.map((h, k) => h + clamp(H[k] * e - h, -.08, .08));
      return;
    }
    let goal = L[this.line];
    for (const o of this.race.ducks) {                  // 前面有同伴擋路：換到旁邊超車
      if (o === this) continue;
      const [so, oo] = o.where, ahead = wrap((so - s) / T.lap * 2 * Math.PI) / (2 * Math.PI) * T.lap;
      if (ahead > 0 && ahead < .4 && Math.abs(oo - this.lane) < .15) goal = oo > -.05 ? oo - .2 : oo + .2;
    }
    this.lane += clamp(goal - this.lane, -.15 * CTRL_DT, .15 * CTRL_DT);
    const [tx, ty] = T.at(s + this.look, this.lane);
    const err = wrap(Math.atan2(ty - this.y, tx - this.x) - this.yaw);
    const bend = Math.max(...[0, .2, .4].map(d => Math.abs(T.at(s + d)[3]))) > 1 / 1.2;   // 前面有沒有彎
    this.want = [bend ? this.corner : this.fast, 0, clamp(2.5 * err, -1, 1)];
  }
  think() {
    const step = [CTRL_DT, CTRL_DT, 6 * CTRL_DT];
    for (let k = 0; k < 3; k++) this.vel[k] += clamp(this.want[k] - this.vel[k], -step[k], step[k]);
    const cmd = [...this.vel, ...this.head, 0, 0, 0, 0, 0, 0];
    const Y = this.race, { q, v, gyro, trunk } = this.info, { pose } = Y.meta, g = Y.data.sensordata, R = Y.xmat, o = trunk * 9;
    const obs = new Array(61);
    for (let k = 0; k < 3; k++) { obs[k] = g[gyro + k]; obs[3 + k] = -R[o + 6 + k]; }
    for (let k = 0; k < 14; k++) { obs[6 + k] = Y.qpos[q[k]] - pose[k]; obs[20 + k] = Y.qvel[v[k]]; obs[34 + k] = this.last[k]; }
    for (let k = 0; k < 13; k++) obs[48 + k] = cmd[k];
    this.last = Array.from(Y.net.run(obs));
    this.target = this.last.map((a, k) => a * SCALE + pose[k]);
  }
  // XL330 伺服馬達 BAM M6 模型（同院子）
  drive(act, fric, bias, con, ctrl, loss, damp) {
    this.hist.push(this.target); this.hist.shift();
    const goal = this.hist[0], { q, v, acts } = this.info, Y = this.race, p = Y.meta.bam, gain = Y.meta.gain;
    let sum = 0;
    for (let k = 0; k < 14; k++) sum += Math.abs(act[v[k]]);
    const vin = Math.max(VIN - VIN_DROP * sum, VIN_MIN);
    for (let k = 0; k < 14; k++) {
      const dof = v[k], dq = Y.qvel[dof], tau = act[dof];
      const volts = vin * clamp((goal[k] - Y.qpos[q[k]]) * gain, -1, 1);
      ctrl[acts[k]] = p.kt * volts / p.R - p.kt * p.kt * dq / p.R;
      const ext = con[dof] - bias[dof] - fric[dof];
      const s = Math.exp(-(Math.abs(dq / p.dtheta_stribeck) ** p.alpha));
      let l = p.friction_base + Math.abs(ext * p.load_friction_external - tau * p.load_friction_motor);
      l += s * (p.friction_stribeck + Math.abs(ext * p.load_friction_external_stribeck - tau * p.load_friction_motor_stribeck));
      if (Math.sign(ext) !== Math.sign(tau))
        l += s * (Math.abs(ext) < Math.abs(tau) ? p.load_friction_external_quad * ext * ext : p.load_friction_motor_quad * tau * tau);
      loss[dof] = l; damp[dof] = p.friction_viscous;
    }
  }
}

export class Race {
  constructor(mj, { meta, mjb, net }) {
    this.mj = mj; this.meta = meta; this.net = net; this.track = new Track(meta);
    const vfs = new mj.MjVFS();
    vfs.addBuffer('race.mjb', mjb);
    this.model = mj.MjModel.from_binary_path('race.mjb', vfs);
    vfs.delete();
    this.model.opt.timestep = DT;
    this.data = new mj.MjData(this.model);
    this.views();
    this.fric = new Float64Array(this.model.nv);
    this.ducks = meta.ducks.map((_, i) => new Skater(this, i));
    this.laps = 1; this.sub = 0; this.stepId = 0;
    this.reset();
  }
  views() {
    const d = this.data, m = this.model;
    this.qpos = d.qpos; this.qvel = d.qvel; this.xmat = d.xmat; this.xpos = d.xpos; this.xquat = d.xquat;
    this.act = d.qfrc_actuator; this.bias = d.qfrc_bias; this.con = d.qfrc_constraint; this.ctrl = d.ctrl;
    this.loss = m.dof_frictionloss; this.damp = m.dof_damping;
  }
  // 回到起跑線（跑法一樣的排前後），倒數 3 秒
  reset() {
    this.mj.mj_resetData(this.model, this.data);
    this.views(); this.sub = 0;
    const L = this.meta.lines, lap = this.track.lap;
    for (const k of this.ducks) {
      const same = this.ducks.filter(o => o.line === k.line);
      k.start = -.3 * same.indexOf(k);
      k.spawn(k.start, L[k.line]);
      Object.assign(k, { dist: k.start, lastS: ((k.start % lap) + lap) % lap, done: null, downT: 0, outT: 0, falls: 0, rescues: 0,
        wasDown: false, stallT: 0, speed: 0, cheer: null });
    }
    this.mj.mj_forward(this.model, this.data);
    this.views();
    this.t = -3; this.go = false; this.finished = false;
  }
  physics() {
    if (!this.qpos.length) this.views();
    const d = this.data, fric = this.fric;
    fric.fill(0);
    const force = d.efc_force, type = d.efc_type, id = d.efc_id;
    for (let k = d.ne, e = d.ne + d.nf; k < e; k++) if (type[k] === 1) fric[id[k]] += force[k];
    for (const k of this.ducks) k.drive(this.act, fric, this.bias, this.con, this.ctrl, this.loss, this.damp);
    this.mj.mj_step(this.model, d);
    if (!this.qpos.length) this.views();
  }
  substep() {
    if (this.sub === 0) {
      this.t += CTRL_DT; this.go = this.t >= 0; this.stepId++;
      for (const k of this.ducks) { k.steer(this.go && k.done === null && !this.finished); k.think(); }
    }
    this.physics();
    if (++this.sub < DECIMATION) return;
    this.sub = 0;
    const T = this.track;
    this.stepId++;
    for (const k of this.ducks) {
      const [s, off] = k.where, ds = wrap((s - k.lastS) / T.lap * 2 * Math.PI) / (2 * Math.PI) * T.lap;
      k.lastS = s;
      k.speed += (ds / CTRL_DT - k.speed) * .05;
      k.stallT = this.go && k.done === null && k.speed < .05 ? k.stallT + CTRL_DT : 0;
      if (this.go && k.done === null && !this.finished) {
        k.dist += ds;
        if (k.dist >= this.laps * T.lap) k.done = this.t;
      }
      const down = !k.upright();
      if (down && !k.wasDown) k.falls++;
      k.wasDown = down;
      k.downT = down ? k.downT + CTRL_DT : 0;
      k.outT = Math.abs(off) > T.W / 2 + .15 ? k.outT + CTRL_DT : 0;
      if (k.downT > 4 || k.outT > 2) {                   // 跌倒或衝出跑道：放回跑道上（會耽誤時間）
        k.spawn(s, clamp(off, -.2, .2)); k.rescues++; k.downT = k.outT = 0;
        this.mj.mj_forward(this.model, this.data); this.views();
      }
    }
    for (const k of this.ducks) if (k.done !== null && !k.cheer) k.cheer = this.ducks.every(o => o.done === null || o.done >= k.done) ? 'win' : 'ok';
    if (!this.finished && this.over) {
      this.finished = true;
      for (const k of this.ducks) if (k.done === null) k.cheer = 'sad';
    }
  }
  // 全部到終點，或第一名到了 30 秒後（沒到的算沒完成）
  get over() {
    const t = this.ducks.filter(k => k.done !== null).map(k => k.done), first = t.length ? Math.min(...t) : null;
    return t.length === this.ducks.length || (first !== null && this.t > first + 30) || this.t > this.laps * this.track.lap / .06;
  }
  rank() {
    return [...this.ducks].sort((a, b) => (a.done === null) - (b.done === null) || (a.done !== null ? a.done - b.done : b.dist - a.dist));
  }
}
