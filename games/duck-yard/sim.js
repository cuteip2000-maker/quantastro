// 鴨子院子模擬核心（瀏覽器與 Node 共用，不含畫面）
// 改寫自 duck_sim.py / yard.py；觀測與控制依 pollen-robotics/microduck_rl，馬達模型依 Rhoban/bam（皆 Apache 2.0）
export const DT = 0.005, DECIMATION = 4, CTRL_DT = DT * DECIMATION;
const DELAY = 4, VIN = 7.4, VIN_DROP = 0.1, VIN_MIN = 6.0, PECK = 0.08;
const GRAB = .056, GRAB_TOL = .005;                    // 木樁在身前 5.1~6.1 公分才叼得到（test_mouth.py 實測）
const OPEN = 30 * Math.PI / 180, CLOSED = -5 * Math.PI / 180;   // 嘴巴範圍，同官方 duck-control
const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
// 動作: [策略, 秒數]
const ONESHOT = { pick: ['alpha_ground_pick', 2.8], roulade: ['roulade', 1], kick_left: ['ball_kick_left', .5], kick_right: ['ball_kick_right', .5] };
export const POLICIES = ['velstand', 'alpha_sitstand', ...Object.values(ONESHOT).map(o => o[0])];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const rand = (a, b) => a + Math.random() * (b - a);
// 叫聲：每個音節 [開始秒, 長度秒, 音高倍數]。嘴巴照這個節奏開合，app.js 照這個節奏發聲
export const VOICE = {
  eat: [[0, .15, 1]], kick: [[0, .12, 1.05]], answer: [[0, .15, 1.04]], fall: [[0, .32, .85]],
  pet: [[0, .13, 1.1], [.2, .17, 1.2]], home: [[0, .12, 1.12], [.17, .14, 1.22]], call: [[0, .15, 1], [.21, .15, .94]],
  scare: [[0, .09, 1.3], [.12, .09, 1.36], [.24, .13, 1.42]], grip: [[0, .2, .9]],
  // 表情動作的聲音（第 4 個數字：音高從頭到尾的變化，大於 1 是往上揚）
  yes: [[.12, .14, 1.1], [.55, .14, 1.15], [.98, .14, 1.2]], no: [[.1, .22, .85, .8], [.55, .22, .8, .75]],
  excited: [[0, .09, 1.3], [.13, .09, 1.42], [.26, .09, 1.35], [.39, .13, 1.52]], curious: [[.25, .26, .95, 1.5]],
  sad: [[.25, .45, .9, .6], [.85, .55, .78, .55]], angry: [[0, .12, .78, .95], [.16, .12, .78, .95], [.32, .22, .82, .7]],
  laugh: [[0, .08, 1.22], [.14, .08, 1.28], [.28, .08, 1.22], [.42, .08, 1.16], [.56, .11, 1.05]],
  impatient: [[.25, .14, 1], [.95, .14, 1], [1.65, .16, 1.06]],
};
// 表情動作：參考真機內建的 13 種挑 8 種。頭的指令 [脖子俯仰, 頭俯仰, 頭左右, 頭側傾]（正的俯仰是低頭），u 從 0 到 1
const S = Math.sin, PI = Math.PI, env = u => Math.min(1, u * 6, (1 - u) * 6);
export const EMOTE = {
  yes: { T: 1.35, name: '點頭', head: u => [-.05, .42 * Math.abs(S(3 * PI * u)) - .05, 0, 0] },
  no: { T: 1.4, name: '搖頭', head: u => [0, .1, .6 * S(5 * PI * u) * env(u), 0] },
  excited: { T: 1.6, name: '興奮', head: u => [-.25, -.2, .3 * S(8 * PI * u), .25 * S(6 * PI * u)], want: u => [0, 0, 1.6 * S(4 * PI * u)] },
  curious: { T: 1.9, name: '好奇', head: (u, e) => [-.1, .12, e.look * env(u), .31 * env(u)] },
  sad: { T: 2.4, name: '難過', head: u => [.55 * env(u), .45 * env(u), .15 * S(PI * u), 0] },
  angry: { T: 1.5, name: '生氣', head: u => [.3 * env(u), -.15, .25 * S(10 * PI * u), 0], want: u => [u < .3 ? .25 : 0, 0, 0] },
  laugh: { T: 1.6, name: '大笑', head: u => [-.3 * env(u), -.3 * env(u) + .12 * S(12 * PI * u), 0, .15 * S(6 * PI * u)] },
  impatient: { T: 2.2, name: '不耐煩', head: u => [0, .12 * Math.abs(S(6 * PI * u)), .8 * S(2 * PI * u), 0] },
};
const HEAD_LIMIT = [1.1, 1.1, 1.4, .31];                 // 官方訓練時的頭部指令範圍

// 官方策略：正規化 → 512 → 256 → 128 → 14（ELU）
export class Mlp {
  constructor(buf) {
    const f = new Float32Array(buf);
    let o = 0;
    const take = n => f.subarray(o, o += n);
    this.mean = take(61); this.div = take(61);
    this.layers = [[61, 512], [512, 256], [256, 128], [128, 14]].map(([i, n]) =>
      ({ i, n, w: take(i * n), b: take(n), out: new Float32Array(n) }));
    this.x = new Float32Array(61);
  }
  run(obs) {
    let x = this.x;
    for (let k = 0; k < 61; k++) x[k] = (Math.fround(obs[k]) - this.mean[k]) / this.div[k];
    this.layers.forEach((L, k) => {
      const { i: ni, n, w, b, out } = L;
      for (let r = 0, p = 0; r < n; r++) {
        let s = b[r];
        for (let c = 0; c < ni; c++) s += w[p++] * x[c];
        out[r] = k < 3 && s < 0 ? Math.expm1(s) : s;
      }
      x = out;
    });
    return x;
  }
}

class Duck {
  constructor(yard, i) {
    this.yard = yard; this.i = i; this.info = yard.info.ducks[i];
    this.spawn();
  }
  get x() { return this.yard.qpos[this.info.fq]; }
  get y() { return this.yard.qpos[this.info.fq + 1]; }
  get yaw() { const r = this.yard.xmat, o = this.info.trunk * 9; return Math.atan2(r[o + 3], r[o]); }
  get up() { return this.yard.xmat[this.info.trunk * 9 + 8]; }
  upright() { return this.up > 0.7; }
  dist(p) { return Math.hypot(p[0] - this.x, p[1] - this.y); }
  bearing(p) { return wrap(Math.atan2(p[1] - this.y, p[0] - this.x) - this.yaw); }

  resetState() {
    const { pose } = this.yard.meta, { fq, fv, q, v } = this.info, Y = this.yard;
    Y.qpos[fq + 2] = 0.125;
    for (let k = 0; k < 6; k++) Y.qvel[fv + k] = 0;
    q.forEach((a, k) => { Y.qpos[a] = pose[k]; Y.qvel[v[k]] = 0; });
    this.hist = Array(DELAY + 1).fill(pose);
    this.last = new Array(14).fill(0);
    this.want = [0, 0, 0]; this.vel = [0, 0, 0]; this.head = [0, 0, 0, 0];
    this.state = 'walk'; this.t = 0; this.queue = null;
  }
  place(x, y, a) {
    const o = this.info.fq;
    this.yard.qpos.set([x, y, 0.125, Math.cos(a / 2), 0, 0, Math.sin(a / 2)], o);
  }
  spawn() {
    this.resetState();
    this.place([-.4, -.75, -.75][this.i], [0, .25, -.25][this.i], rand(-.6, .6));
    Object.assign(this, { hunger: rand(.2, .5), energy: rand(.6, 1), curious: rand(.2, .6), fear: 0, danger: null, joy: 0, kicks: 0, sleeps: 0, rolls: 0, plan: 'idle', goal: null, food: null, clock: 1, tries: 0,
      back: 0, backW: 0, turning: false, mark: null, markT: 0, eaten: 0, fallenT: 0, lostT: 0, falls: 0, down: false,
      phase: rand(0, 6), acted: false, toy: null, carry: null, carryT: 0, dest: null, mouthGoal: CLOSED, brought: 0, hold: null, grips: 0, voice: [], honk: null, reply: 0, emote: null, emoteCd: 0, felt: {}, wantNod: 0, wantSad: 0 });
  }

  // ---------- 身體 ----------
  trigger(name) {
    if (name === 'sit' && this.state === 'sit') { this.state = 'rise'; this.t = 0; return true; }
    if (this.state !== 'walk' || this.queue || !this.upright()) return false;
    this.queue = name; this.t = 0;
    return true;
  }
  policy() {
    const cmd = new Array(13).fill(0);
    this.t += CTRL_DT;
    if (this.queue && this.state === 'walk' && this.t > 0.8) { this.state = this.queue; this.queue = null; this.t = 0; }
    if (this.t >= (ONESHOT[this.state]?.[1] ?? (this.state === 'rise' ? 3 : Infinity))) { this.state = 'walk'; this.t = 0; }
    const go = this.state === 'walk' && !this.queue;
    for (let k = 0; k < 3; k++) {
      const s = (k < 2 ? 1 : 6) * CTRL_DT;
      this.vel[k] += clamp((go ? this.want[k] : 0) - this.vel[k], -s, s);
    }
    if (this.state === 'walk') {
      for (let k = 0; k < 3; k++) cmd[k] = this.vel[k];
      for (let k = 0; k < 4; k++) cmd[3 + k] = this.head[k];
      return ['velstand', cmd];
    }
    if (this.state === 'sit' || this.state === 'rise') {
      cmd[0] = this.state === 'sit' ? 1 : 0;
      for (let k = 0; k < 4; k++) cmd[3 + k] = this.head[k];
      return ['alpha_sitstand', cmd];
    }
    if (this.state === 'pick') {
      const ph = 2 * Math.PI * this.t / 4;
      cmd[0] = Math.cos(ph); cmd[1] = Math.sin(ph);
    }
    return [ONESHOT[this.state][0], cmd];
  }
  observe(cmd) {
    const Y = this.yard, { q, v, gyro, trunk } = this.info, { pose } = Y.meta, g = Y.data.sensordata, R = Y.xmat, o = trunk * 9;
    const obs = new Array(61);
    for (let k = 0; k < 3; k++) { obs[k] = g[gyro + k]; obs[3 + k] = -R[o + 6 + k]; }
    for (let k = 0; k < 14; k++) {
      obs[6 + k] = Y.qpos[q[k]] - pose[k]; obs[20 + k] = Y.qvel[v[k]]; obs[34 + k] = this.last[k];
    }
    for (let k = 0; k < 13; k++) obs[48 + k] = cmd[k];
    return obs;
  }
  think() {
    const [file, cmd] = this.policy();
    this.file = file; this.obs = this.observe(cmd);
    this.last = Array.from(this.yard.nets[file].run(this.obs));
    this.target = this.last.map((a, k) => a + this.yard.meta.pose[k]);
  }
  // XL330 伺服馬達 BAM M6 模型，每個物理步更新一次
  drive(force, act, fric, bias, con, ctrl, loss, damp) {
    this.hist.push(this.target); this.hist.shift();
    const goal = this.hist[0], { q, v, acts } = this.info, Y = this.yard, p = Y.meta.bam, gain = Y.meta.gain;
    let sum = 0;
    for (let k = 0; k < 14; k++) sum += Math.abs(act[v[k]]);
    const vin = Math.max(VIN - VIN_DROP * sum, VIN_MIN);
    for (let k = 0; k < 14; k++) {
      const dof = v[k], dq = Y.qvel[dof], tau = act[dof];
      const volts = vin * clamp((goal[k] - Y.qpos[q[k]]) * gain, -1, 1);
      ctrl[acts[k]] = p.kt * volts / p.R - p.kt * p.kt * dq / p.R;
      const ext = con[dof] - bias[dof] - fric[dof];     // 扣掉上一步的摩擦力本身
      const s = Math.exp(-(Math.abs(dq / p.dtheta_stribeck) ** p.alpha));
      let l = p.friction_base + Math.abs(ext * p.load_friction_external - tau * p.load_friction_motor);
      l += s * (p.friction_stribeck + Math.abs(ext * p.load_friction_external_stribeck - tau * p.load_friction_motor_stribeck));
      if (Math.sign(ext) !== Math.sign(tau))
        l += s * (Math.abs(ext) < Math.abs(tau) ? p.load_friction_external_quad * ext * ext : p.load_friction_motor_quad * tau * tau);
      loss[dof] = l; damp[dof] = p.friction_viscous;
    }
  }

  // ---------- 走路 ----------
  face(err) {
    this.turning = Math.abs(err) > (this.turning ? .12 : .3);
    this.want = this.turning ? [0, 0, Math.sign(err) * 1.3] : [0, 0, 0];
  }
  steer(p, fast) {
    const M = this.yard.meta;
    let vx = p[0] - this.x, vy = p[1] - this.y;
    const far = Math.hypot(vx, vy) + 1e-9;
    vx /= far; vy /= far;
    let px = 0, py = 0;
    const obs = [[M.pond[0], M.pond[1], M.pond[2] + .12], ...M.rocks,
      ...this.yard.ducks.filter(o => o !== this).map(o => [o.x, o.y, .1])];
    for (const [x, y, r] of obs) {
      let ax = this.x - x, ay = this.y - y;
      const dd = Math.hypot(ax, ay) + 1e-9, gap = dd - r - .12;
      ax /= dd; ay /= dd;
      if (gap < .3 && dd - r < far + .1) {
        const w = Math.min(1.5, (.3 - gap) / .3);
        if (vx * ax + vy * ay < .1) {                    // 擋在前面：沿著切線繞過去
          const s = (-ay * vx + ax * vy) >= 0 ? 1.6 * w : -1.6 * w;
          px += -ay * s; py += ax * s;
        }
        const k = w * Math.max(0, .6 - gap * 3);
        px += k * ax; py += k * ay;
      }
    }
    const Y = this.yard;                                 // 木樁就在正前方時輕輕側身，少踢倒一點
    Y.info.toys.forEach((t, k) => {
      if ((k === this.toy && this.plan === 'fetch') || k === this.carry || Y.qpos[t.q + 2] > .02) return;
      const [tx, ty] = Y.toyXY(k), ax = this.x - tx, ay = this.y - ty, dd = Math.hypot(ax, ay) + 1e-9;
      if (dd < .15 && vx * ax + vy * ay < 0 && dd < far) { const s = (-ay * vx + ax * vy) >= 0 ? .8 : -.8; px += -ay / dd * s; py += ax / dd * s; }
    });
    const wall = (c, lim) => { const gap = lim - Math.abs(c) - .15; return gap < .12 ? -Math.sign(c) * (.12 - gap) / .12 : 0; };
    px += wall(this.x, M.hx); py += wall(this.y, M.hy);
    const err = wrap(Math.atan2(vy + py, vx + px) - this.yaw);
    this.turning = Math.abs(err) > (this.turning ? .35 : .9);
    this.want = this.turning ? [0, 0, Math.sign(err) * 1.4] : [fast ? .55 : .42, 0, clamp(2.2 * err, -1.4, 1.4)];
  }

  // ---------- 大腦（手寫規則） ----------
  start(plan, t) { this.plan = plan; this.clock = t; this.mark = null; this.acted = false; }
  get mates() { return this.yard.ducks.filter(o => o !== this); }
  get pos() { return [this.x, this.y]; }
  choose() {
    this.tries = 0; this.food = null;
    if (this.carry !== null) return this.carryT > 60 ? this.start('drop', 1.2) : this.start('carry', 40);   // 嘴裡還叼著
    if (this.energy < .15) return this.start('nest', 40);
    if (this.hunger > .45 && this.pickFood()) return this.start('eat', 45);
    const mom = this.yard.ducks[0];
    if (this.i && mom.plan !== 'sleep' && this.dist(mom.pos) > .75 && Math.random() < .75) return this.start('follow', rand(8, 16));
    if (this.curious > .45 && Math.random() < .7) return this.start('ball', 35);
    if (Math.random() < .45 && this.pickToy()) return this.start('fetch', 40);
    const r = Math.random();
    if (r < .55) { this.goal = this.yard.freeSpot(); return this.start('wander', 25); }
    if (r < .82 || !this.room()) return this.start('look', rand(2, 5));
    this.start('roll', 4);
  }
  room() {                                               // 前方空曠才翻滾
    const c = [this.x + .25 * Math.cos(this.yaw), this.y + .25 * Math.sin(this.yaw)];
    return this.yard.clear(c, .2) && this.mates.every(o => o.dist(c) > .4);
  }
  pickFood() {
    const taken = this.mates.filter(o => o.plan === 'eat').map(o => o.food);
    const near = this.mates.map(o => o.plan === 'eat' && o.food ? o.food : o.pos);
    let best = null;
    for (const f of this.yard.food) {
      if (taken.includes(f) || near.some(n => Math.hypot(f[0] - n[0], f[1] - n[1]) <= .22)) continue;
      if (!best || this.dist(f) < this.dist(best)) best = f;
    }
    this.food = best;
    return !!best;
  }
  pickToy() {                                            // 立著、沒人要的木樁；窩外的叼回窩，窩裡的偶爾叼出去
    const Y = this.yard, taken = new Set();
    for (const o of this.mates) { if (['fetch', 'carry'].includes(o.plan)) taken.add(o.toy); taken.add(o.carry); }
    let best = null;
    for (let k = 0; k < Y.info.toys.length; k++) {
      if (taken.has(k) || !Y.toyUp(k) || !Y.clear(Y.toyXY(k), .1, true) || (Y.inNest(k) && Math.random() >= .25)) continue;
      if (best === null || this.dist(Y.toyXY(k)) < this.dist(Y.toyXY(best))) best = k;
    }
    this.toy = best;
    return best !== null;
  }
  scare(p) {
    const d = this.dist(p);
    if (d < 1) { if (this.fear < .5) this.say('scare', true); this.emote = null; this.fear = 1; this.danger = [p[0], p[1]]; }
    else if (d < 1.8) this.feel('curious', '什麼聲音？', this.bearing(p));   // 遠遠的聲音：歪頭聽
  }
  // 出聲（真機頭裡有喇叭）：記下來給畫面那邊播放，嘴巴同時跟著節奏開合
  say(kind, wake) {
    if ((this.plan === 'sleep' && !wake) || (this.honk && this.honk.t < this.honk.end)) return;
    const pat = VOICE[kind], end = Math.max(...pat.map(([a, d]) => a + d));
    this.honk = { kind, pat, end, t: 0 };
    this.voice.push(kind);
    if (this.voice.length > 8) this.voice.shift();
    if (kind === 'call') for (const o of this.mates) if (o.dist(this.pos) < 1.2 && Math.random() < .6) o.reply = rand(.45, .9);   // 旁邊的鴨子回一聲
  }
  // 表情動作：頭、身體、嘴巴一起動，再配上聲音（和真機一樣）
  feel(kind, why = '', look = 0) {
    if (this.emote || this.emoteCd > 0 || this.down || this.state !== 'walk' || this.queue || this.carry !== null
      || ['sleep', 'flee', 'drop'].includes(this.plan)) return false;
    this.emote = { kind, why, t: 0, look: clamp(look, -1.2, 1.2) };
    this.emoteCd = 3; this.felt[kind] = (this.felt[kind] || 0) + 1;
    if (this.honk && this.honk.t < this.honk.end) this.honk = null;   // 換成表情的聲音
    this.say(kind);
    return true;
  }
  pet() {
    this.joy = 1; this.fear = 0;
    if (!this.feel('yes', '被摸好舒服')) this.say('pet');
    if (!['sleep', 'nest', 'eat'].includes(this.plan) && this.state === 'walk') this.start('happy', 3);
  }
  brain() {
    const dt = CTRL_DT, c01 = x => clamp(x, 0, 1), asleep = this.plan === 'sleep', M = this.yard.meta;
    this.hunger = c01(this.hunger + dt / (asleep ? 300 : 120));
    this.energy = c01(this.energy + (asleep ? dt / 25 : -dt / 150));
    this.curious = c01(this.curious + dt / 60);
    this.fear = c01(this.fear - dt / 5); this.joy = c01(this.joy - dt / 4);
    this.clock -= dt; this.phase += dt; this.want = [0, 0, 0];
    const wasDown = this.down;
    this.down = !this.upright() && this.state === 'walk';
    if (this.down && !wasDown && this.prev !== 'roulade') { this.falls++; this.say('fall', true); }
    this.prev = this.state;
    this.fallenT = this.down ? this.fallenT + dt : 0;
    const wet = Math.hypot(this.x - M.pond[0], this.y - M.pond[1]) < M.pond[2] - .05;
    this.lostT = wet || Math.abs(this.x) > M.hx || Math.abs(this.y) > M.hy ? this.lostT + dt : 0;
    if (this.fallenT > 12 || this.lostT > 3) this.yard.rescue(this);
    if (this.down && this.carry !== null) this.release();
    if (this.carry !== null) {
      this.carryT += dt;
      if (!this.yard.held(this.carry, this)) { this.release(); if (this.plan === 'carry') { this.start('look', 2); this.wantSad = .6; } }   // 掉了
    }
    if (this.honk) this.honk.t += dt;
    if (this.reply > 0 && (this.reply -= dt) <= 0) this.say('answer');
    this.emoteCd -= dt;
    if (this.wantSad > 0 && (this.wantSad -= dt) <= 0) this.feel('sad', '木樁掉了');
    if (this.wantNod > 0 && (this.wantNod -= dt) <= 0) this.feel('yes', '好吃');
    if (this.hunger > .85 && !this.yard.food.length && ['idle', 'look', 'wander'].includes(this.plan) && Math.random() < dt / 10) this.feel('impatient', '好餓，飼料呢？');
    if (!this.down && this.state === 'walk' && this.carry === null && Math.random() < dt / (this.plan === 'happy' ? .7 : 45)) this.say(this.plan === 'happy' ? 'pet' : 'call');
    this.mouthGoal = this.mouthTarget();
    if (this.down || this.queue || (this.state !== 'walk' && this.state !== 'sit')) {
      this.mark = null;
      if (this.state === 'pick') this.bite();
      if (this.down) this.head = [0, 0, 0, 0];
      return;
    }
    if (this.fear > .35 && this.danger && this.plan !== 'flee') {
      if (this.state === 'sit') this.trigger('sit');
      this.start('flee', 4);
    }
    if (this.clock <= 0 && this.plan !== 'sleep') this.choose();
    if (this.back > 0) {                                 // 卡住：退後並轉向
      this.back -= dt; this.want = [-.45, 0, this.backW]; this.mark = null;
      this.head = this.head.map(h => h * .9);
      return;
    }
    if (this.emote) {                                    // 做表情的時候先停下來
      const e = this.emote, E = EMOTE[e.kind], u = (e.t += dt) / E.T;
      if (u >= 1 || this.state !== 'walk' || this.carry !== null) this.emote = null;
      else {
        const h = E.head(u, e);
        this.want = E.want ? E.want(u) : [0, 0, 0]; this.mark = null;
        this.head = this.head.map((x, k) => clamp(x + clamp(h[k] - x, -.1, .1), -HEAD_LIMIT[k], HEAD_LIMIT[k]));
        return;
      }
    }
    let head = [0, 0, 0, 0];
    const p = this.plan, wob = Math.sin(this.phase * 1.1), ptr = this.yard.pointer, mom = this.yard.ducks[0];
    if (p === 'idle' || p === 'look') {
      head = [-.15, .1 * Math.sin(this.phase * .7), .9 * wob, 0];
      if (ptr && this.dist(ptr) < 1.3) {                 // 看你的滑鼠
        const b = this.bearing(ptr);
        if (Math.abs(b) < 1.5) head = [0, this.dist(ptr) < .4 ? .25 : 0, clamp(b, -1.3, 1.3), 0];
      }
    } else if (p === 'happy') head = [-.2, -.1, .25 * Math.sin(this.phase * 5), .3 * Math.sin(this.phase * 7)];
    else if (p === 'wander') {
      head[2] = .35 * wob;
      if (this.dist(this.goal) < .2) this.start('look', rand(1, 3)); else this.steer(this.goal);
    } else if (p === 'follow') {
      if (mom.plan === 'sleep' || this.dist(mom.pos) < .42) head[2] = clamp(this.bearing(mom.pos), -1.2, 1.2);
      else this.steer(mom.pos, this.dist(mom.pos) > .8);
    } else if (p === 'flee') {
      const ax = this.x - this.danger[0], ay = this.y - this.danger[1], l = Math.hypot(ax, ay) + 1e-6;
      const g = [clamp(this.x + .5 * ax / l, .25 - M.hx, M.hx - .25), clamp(this.y + .5 * ay / l, .25 - M.hy, M.hy - .25)];
      if (this.dist(g) > .08) this.steer(g, true);
    } else if (p === 'eat') this.goEat();
    else if (p === 'ball') this.goBall(head);
    else if (p === 'nest') {
      const o = [[0, 0], [.02, .24], [.24, -.06]][this.i], spot = [M.nest[0] + o[0], M.nest[1] + o[1]];
      if (this.dist(spot) < .12 || (this.dist(M.nest) < .32 && this.clock < 25) || this.clock < .5) {   // 走不到窩就地睡
        this.start('sleep', 0); this.sleeps++;
        this.trigger('sit');
      } else this.steer(spot);
    } else if (p === 'sleep') {
      if (this.state === 'sit') {
        head = [.25, .35 + .05 * Math.sin(this.phase), 0, 0];
        if (this.energy > .95) { this.trigger('sit'); this.start('look', 3); }
      } else if (!this.queue) this.trigger('sit');
    } else if (p === 'fetch') this.goFetch(head);
    else if (p === 'carry' && this.carry === null) this.start('look', 2);   // 途中跌倒鬆口了
    else if (p === 'carry') {
      const Y = this.yard;
      if (!this.dest) this.dest = Y.inNest(this.carry) ? Y.freeSpot(.3) : [M.nest[0] + rand(-.12, .12), M.nest[1] + rand(-.12, .12)];
      head[1] = .15;
      if (this.dist(this.dest) < .12) this.start('drop', 1.2); else this.steer(this.dest);
    } else if (p === 'drop') {
      if (this.clock < .4 && this.carry !== null) {     // 嘴巴張開一下，東西就掉下去
        const k = this.carry;
        this.release();
        this.brought += this.yard.inNest(k); this.joy = .8;
        if (this.yard.inNest(k)) this.say('home');
      }
    } else if (p === 'roll') {
      if (!this.acted && this.room()) { this.acted = this.trigger('roulade'); if (this.acted) this.rolls++; }
      else if (this.acted && this.state === 'walk' && this.clock < 1) this.feel('laugh', '好好玩');
      else if (!this.acted) this.clock = 0;
    }
    if (p !== 'sleep' && this.state === 'walk' && !this.queue)      // 撞到同伴：後面編號的先退開
      for (const o of this.mates)
        if (this.back <= 0 && this.dist(o.pos) < .17 && Math.abs(this.bearing(o.pos)) < 1 && (o.i < this.i || o.down || o.state === 'sit')) {
          this.back = .7; this.backW = this.bearing(o.pos) > 0 ? -1.2 : 1.2;
        }
    if (this.want.some(w => w) && !['idle', 'look', 'happy', 'sleep'].includes(p)) {   // 想走卻沒前進 → 卡住了
      if (!this.mark) { this.mark = [this.x, this.y, this.yaw]; this.markT = 0; }
      this.markT += dt;
      if (this.markT > 3) {
        const moved = this.dist(this.mark) > .08 || Math.abs(wrap(this.yaw - this.mark[2])) > .35;
        this.mark = null;
        if (!moved) { this.back = 1.2; this.backW = Math.random() < .5 ? -1.2 : 1.2; }
      }
    } else this.mark = null;
    this.head = this.head.map((h, k) => h + clamp(head[k] - h, -.04, .04));
  }
  // ---------- 嘴巴：AI 不管嘴巴，跟真機一樣由程式決定張或閉 ----------
  mouthTarget() {
    if (this.plan === 'drop') return OPEN;
    if (this.carry !== null) return this.hold - .03;      // 夾住的角度再稍微用力
    if (this.state === 'pick' && this.plan === 'fetch' && this.t >= 1.3) {
      if (this.lipsTouch(this.toy)) { this.grab(this.toy); return this.hold - .03; }   // 兩片軟墊都碰到：停下來叼住
      return Math.max(CLOSED, OPEN - (this.t - 1.3) * 2);  // 慢慢閉，約 0.3 秒
    }
    if (this.state === 'pick' || this.queue === 'pick') return this.state !== 'pick' || this.t < 1 ? OPEN : CLOSED;
    const h = this.honk;                                 // 叫的時候：每個音節張一次嘴
    if (h && h.t < h.end && this.state !== 'pick') {
      const s = h.pat.find(([a, d]) => h.t >= a && h.t < a + d);
      return s ? CLOSED + (OPEN * .7 - CLOSED) * Math.sin(Math.PI * (h.t - s[0]) / s[1]) : CLOSED;
    }
    return CLOSED;
  }
  lipsTouch(k) {                                         // 上下兩片軟墊是不是都碰到這根木樁（真的物理接觸）
    const Y = this.yard, m = Y.model, tb = Y.info.toys[k].body, [a, b] = this.info.lips, hit = new Set();
    const cs = Y.data.contact;
    for (let i = 0, n = Y.data.ncon; i < n; i++) {
      const c = cs.get(i), b1 = m.geom_bodyid[c.geom1], b2 = m.geom_bodyid[c.geom2];
      if (b1 === tb) hit.add(b2); else if (b2 === tb) hit.add(b1);
    }
    cs.delete();
    if (!Y.qpos.length) Y.views();                       // 讀接觸點會配置記憶體，WASM 記憶體長大後舊陣列失效
    return hit.has(a) && hit.has(b);
  }
  // 夾住以後，用軟性固定代替軟墊的摩擦力（簡化：模擬抓不準真機軟墊的摩擦和彈性）
  grab(k) {
    const Y = this.yard, e = this.info.grip[k], b1 = this.info.jaw, b2 = Y.info.toys[k].body, R = Y.xmat, x = Y.xpos, q = Y.xquat;
    const dx = [0, 1, 2].map(i => x[b2 * 3 + i] - x[b1 * 3 + i]);
    const rel = [0, 1, 2].map(c => R[b1 * 9 + c] * dx[0] + R[b1 * 9 + 3 + c] * dx[1] + R[b1 * 9 + 6 + c] * dx[2]);
    const qr = qmul([q[b1 * 4], -q[b1 * 4 + 1], -q[b1 * 4 + 2], -q[b1 * 4 + 3]], [q[b2 * 4], q[b2 * 4 + 1], q[b2 * 4 + 2], q[b2 * 4 + 3]]);
    const ed = Y.model.eq_data, o = e * Y.info.eqSize;
    ed.set([0, 0, 0, ...rel, ...qr], o);
    Y.data.eq_active[e] = 1;
    Object.assign(this, { carry: k, carryT: 0, dest: null, hold: Y.qpos[this.info.jawq] });
    this.grips++; this.say('grip');
  }
  release() {
    if (this.carry !== null) this.yard.data.eq_active[this.info.grip[this.carry]] = 0;
    this.carry = null; this.dest = null; this.hold = null;
  }
  goFetch(head) {
    const Y = this.yard, k = this.toy;
    if (this.acted) {                                    // 低頭夾完了：檢查有沒有叼起來
      this.acted = false;
      if (this.carry !== null && Y.held(this.carry, this)) return this.start('carry', 40);
      this.release();
      if (++this.tries > 4) { this.clock = 0; this.feel('sad', '叼不起來'); return; }
    }
    if (!Y.toyUp(k) || this.mates.some(o => o.carry === k)) { this.clock = 0; return; }
    const p = Y.toyXY(k), dd = this.dist(p), b = this.bearing(p);
    head[1] = dd < .35 ? .3 : 0;
    if (dd > .22) this.steer(p);
    else if (Math.abs(b) > .25 || this.turning) { if (dd < .04) this.want[0] = -.42; else this.face(b); }
    else if (dd > GRAB + GRAB_TOL) this.want = [.4, 0, clamp(2 * b, -1, 1)];
    else if (dd < GRAB - GRAB_TOL) this.want[0] = -.42;
    else if (Math.abs(this.vel[0]) < .05) this.acted = this.trigger('pick');   // 站定了才低頭
  }
  goEat() {
    const f = this.food;
    if (!this.yard.food.includes(f)) {                  // 被吃掉了
      this.clock = 0;
      if (this.dist(f) < .5 && this.hunger > .4 && this.mates.some(o => o.dist(f) < .15)) this.feel('angry', '被搶走了！', this.bearing(f));
      return;
    }
    if (this.acted) { this.acted = false; if (++this.tries > 5) { this.clock = 0; return; } }
    const dd = this.dist(f), b = this.bearing(f);
    if (dd > .22) this.steer(f, this.hunger > .8);
    else if (Math.abs(b) > .3 || this.turning) { if (dd < .05) this.want[0] = -.42; else this.face(b); }
    else if (dd > PECK + .035) this.want = [.4, 0, clamp(2 * b, -1, 1)];
    else if (dd < PECK - .045) this.want[0] = -.42;
    else if (this.vel[0] < .05) this.acted = this.trigger('pick');
  }
  bite() {
    const s = this.yard.data.site_xpos, o = this.info.mouth * 3, f = this.food, i = this.yard.food.indexOf(f);
    if (i >= 0 && s[o + 2] < .06 && Math.hypot(s[o] - f[0], s[o + 1] - f[1]) < .06) {
      this.yard.food.splice(i, 1);
      const was = this.hunger; this.hunger = Math.max(0, this.hunger - .35); this.joy = .8; this.eaten++; this.say('eat');
      if (was > .7) this.wantNod = .9;               // 很餓時吃到：嚼完點點頭
    }
  }
  goBall(head) {
    const bp = this.yard.ballXY(), dd = this.dist(bp), b = this.bearing(bp);
    head[1] = dd < .4 ? .3 : 0;
    const crowd = this.mates.some(o => o.plan === 'ball' && o.dist(bp) < Math.min(dd, .5));
    if (!this.acted && (!this.yard.clear(bp, .15) || (crowd && dd < .5))) {   // 球卡在邊邊，或別人正在玩：看看就好
      this.curious = Math.max(0, this.curious - .3);
      return this.start('look', 3);
    }
    if (this.acted) {                                    // 踢完了
      this.kicks++; this.curious = Math.max(0, this.curious - .5); this.joy = .7;
      this.start('look', 2);
      if (!(this.yard.ballSpeed() > .25 && this.feel('laugh', '踢好遠！'))) this.say('kick');
      return;
    }
    if (dd > .25) return this.steer(bp);
    const x = dd * Math.cos(b), y = dd * Math.sin(b);
    if (x > .03 && x < .105 && Math.abs(y) < .07) {
      if (Math.abs(this.vel[0]) < .05 && this.yard.ballSpeed() < .03) this.acted = this.trigger(y > 0 ? 'kick_left' : 'kick_right');
    } else if (Math.abs(b) > .5) { if (dd < .1) this.want[0] = -.42; else this.face(b); }
    else if (x >= .105) this.want = [.4, 0, clamp(2 * b, -1, 1)];
    else this.want[0] = -.42;
  }
  mood() {
    if (this.down) return '跌倒了！';
    if (this.emote) { const e = this.emote; return EMOTE[e.kind].name + (e.why ? '：' + e.why : ''); }
    const act = { rise: '起來囉', pick: '啄啄啄', roulade: '滾～', kick_left: '踢！', kick_right: '踢！' }[this.state];
    if (act) return act;
    if (this.plan === 'sleep') return 'Zzz…';
    if (this.carry !== null && this.plan === 'carry') return this.yard.inNest(this.carry) ? '搬出去玩' : '叼回窩裡';
    if (this.joy > .3 && ['happy', 'look', 'idle'].includes(this.plan)) return '♥';
    return { eat: '找東西吃', ball: '想玩球', nest: '好睏…', flee: '嚇一跳！', follow: '跟著媽媽', wander: '散步',
      look: '看一看', idle: '…', happy: '♥', roll: '來翻一圈', fetch: '去叼木樁', carry: '叼著走', drop: '放下' }[this.plan];
  }
}

export class Yard {
  // assets: { meta, mjb: Uint8Array, nets: { 名稱: Mlp } }
  constructor(mj, { meta, mjb, nets }, n = 1) {
    this.mj = mj; this.meta = meta; this.nets = nets; this.info = meta['n' + n];
    const vfs = new mj.MjVFS();
    vfs.addBuffer('yard.mjb', mjb);
    this.model = mj.MjModel.from_binary_path('yard.mjb', vfs);
    vfs.delete();
    this.model.opt.timestep = DT;
    this.data = new mj.MjData(this.model);
    this.views();
    this.fric = new Float64Array(this.model.nv);
    this.food = []; this.pointer = null; this.rescues = 0; this.ballResets = 0; this.ballT = 0; this.sub = 0;
    this.toyT = this.info.toys.map(() => 0); this.toyResets = 0;
    this.ducks = this.info.ducks.map((_, i) => new Duck(this, i));
    this.reset();
  }
  // WASM 記憶體長大時，舊的陣列會失效，要重新取得
  views() {
    const d = this.data, m = this.model;
    this.qpos = d.qpos; this.qvel = d.qvel; this.xmat = d.xmat; this.xpos = d.xpos; this.xquat = d.xquat;
    this.act = d.qfrc_actuator; this.bias = d.qfrc_bias; this.con = d.qfrc_constraint; this.ctrl = d.ctrl;
    this.loss = m.dof_frictionloss; this.damp = m.dof_damping;
  }
  reset() {
    this.mj.mj_resetData(this.model, this.data);
    this.views(); this.food.length = 0; this.sub = 0;
    for (const k of this.ducks) k.spawn();
    this.placeToys();
    this.mj.mj_forward(this.model, this.data);
    this.scatter([.1, .15], 4);
  }
  clear(p, m, nest = false) {
    const M = this.meta;
    return Math.abs(p[0]) < M.hx - m && Math.abs(p[1]) < M.hy - m
      && [M.pond, ...M.rocks].every(([a, b, r]) => Math.hypot(p[0] - a, p[1] - b) > r + m)
      && (nest || Math.hypot(p[0] - M.nest[0], p[1] - M.nest[1]) > .36 || m < .2);
  }
  // ---------- 木樁 ----------
  toyXY(k) { const q = this.info.toys[k].q; return [this.qpos[q], this.qpos[q + 1]]; }
  toyUp(k) { return this.xmat[this.info.toys[k].body * 9 + 8] > .9; }
  inNest(k) { const [x, y] = this.toyXY(k), n = this.meta.nest; return Math.hypot(x - n[0], y - n[1]) < .3; }
  held(k, duck) {                                        // 木樁就在這隻鴨子嘴邊（夾住時固定在下嘴上）
    const b = this.info.toys[k].body * 3, s = this.data.site_xpos, o = duck.info.mouth * 3;
    return Math.hypot(this.xpos[b] - s[o], this.xpos[b + 1] - s[o + 1], this.xpos[b + 2] + .045 - s[o + 2]) < .09;
  }
  putToy(k, p) {
    const { q, v } = this.info.toys[k];
    this.qpos.set([p[0], p[1], 0, 1, 0, 0, 0], q);
    for (let i = 0; i < 6; i++) this.qvel[v + i] = 0;
  }
  placeToys() { this.info.toys.forEach((_, k) => this.putToy(k, this.freeSpot(.3))); }
  freeSpot(m = .25) {
    for (;;) { const p = [rand(-this.meta.hx, this.meta.hx), rand(-this.meta.hy, this.meta.hy)]; if (this.clear(p, m)) return p; }
  }
  scatter(p, n = 5, spread = .22) {
    let added = 0;
    for (let k = 0; k < n * 20 && added < n && this.food.length < 40; k++) {
      const q = [p[0] + rand(-spread, spread), p[1] + rand(-spread, spread)];
      if (this.clear(q, .2)) { this.food.push(q); added++; }
    }
    if (added) for (const k of this.ducks) if (k.dist(p) < .9 && k.hunger < .2) k.feel('no', '吃飽了', k.bearing(p));   // 吃飽了：搖頭
    return added;
  }
  rescue(k) {
    let p = [k.x, k.y];
    while (!this.clear(p, .15) || this.ducks.some(o => o !== k && o.dist(p) < .3)) p = this.freeSpot();
    const a = k.yaw;
    k.release();
    k.resetState(); k.place(...p, a); k.fallenT = k.lostT = 0; this.rescues++;
  }
  ballXY() { const q = this.info.ball[0]; return [this.qpos[q], this.qpos[q + 1]]; }
  ballSpeed() { const v = this.info.ball[1]; return Math.hypot(this.qvel[v], this.qvel[v + 1]); }
  putBall(p, z) {
    const [q, v] = this.info.ball;
    this.qpos.set([p[0], p[1], z, 1, 0, 0, 0], q);
    for (let k = 0; k < 6; k++) this.qvel[v + k] = 0;
    this.ballT = 0;
  }
  dropBall(p) {
    if (!this.clear(p, .06)) return false;
    this.putBall(p, .35);
    for (const k of this.ducks) {                        // 大家都會注意到球
      k.curious = Math.max(k.curious, .8);
      if (['idle', 'look', 'wander', 'follow'].includes(k.plan) && k.hunger < .7) k.start('ball', 35);
      if (k.dist(p) < 1.3 && k.hunger < .7) k.feel('excited', '有球！');
    }
    return true;
  }
  knock(p) { for (const k of this.ducks) k.scare(p); }
  physics() {
    if (!this.qpos.length) this.views();
    const { data: d, fric } = this, [, bv] = this.info.ball;
    fric.fill(0);                                        // 摩擦力約束排在等式約束之後
    const force = d.efc_force, type = d.efc_type, id = d.efc_id, FR = 1;   // mjCNSTR_FRICTION_DOF
    for (let k = d.ne, e = d.ne + d.nf; k < e; k++) if (type[k] === FR) fric[id[k]] += force[k];
    for (const k of this.ducks) k.drive(force, this.act, fric, this.bias, this.con, this.ctrl, this.loss, this.damp);
    this.qvel[bv] *= 1 - .6 * DT; this.qvel[bv + 1] *= 1 - .6 * DT;
    this.mj.mj_step(this.model, d);
    if (!this.qpos.length) this.views();
  }
  // 前進一個物理步（5 毫秒）
  substep() {
    if (this.sub === 0) for (const k of this.ducks) { k.brain(); this.ctrl[k.info.jawAct] = k.mouthGoal; k.think(); }
    this.physics();
    if (++this.sub === DECIMATION) {
      this.sub = 0;
      const M = this.meta, b = this.ballXY(), z = this.qpos[this.info.ball[0] + 2];   // 球卡在角落或掉出去就放回來
      this.ballT = !this.clear(b, .15) && this.ballSpeed() < .02 && z < .08 ? this.ballT + CTRL_DT : 0;
      if (this.ballT > 8 || Math.abs(b[0]) > M.hx || Math.abs(b[1]) > M.hy || Math.hypot(b[0] - M.pond[0], b[1] - M.pond[1]) < M.pond[2] - .05) {
        this.putBall(this.freeSpot(.3), .2); this.ballResets++;
      }
      this.info.toys.forEach((_, k) => {                 // 木樁倒了沒人管 8 秒，或掉出院子、掉進池塘，就扶正
        const [x, y] = this.toyXY(k);
        this.toyT[k] = !this.toyUp(k) && !this.ducks.some(o => o.carry === k) ? this.toyT[k] + CTRL_DT : 0;
        const out = Math.abs(x) > M.hx || Math.abs(y) > M.hy || Math.hypot(x - M.pond[0], y - M.pond[1]) < M.pond[2] - .05;
        if (this.toyT[k] > 8 || out) {
          this.putToy(k, out || !this.clear([x, y], .08, true) ? this.freeSpot(.3) : [x, y]);
          this.toyT[k] = 0; this.toyResets++;
        }
      });
    }
  }
}
