// 鴨子的聲音：全部用 Web Audio 即時合成，不用錄音檔
// 嘎嘎聲 = 鋸齒波（聲帶）＋兩個帶通濾波（鼻腔共鳴），音高往下滑
import { VOICE } from './sim.js?v=emo';

const PITCH = [330, 430, 520];                           // 鴨媽媽低一點，小黃、小藍高一點

export class Voice {
  constructor() { this.ctx = null; this.on = false; }
  // 必須在使用者點按的當下呼叫（瀏覽器規定）
  enable(on) {
    this.on = on;
    if (on && !this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      const c = this.ctx = new C();
      this.master = c.createGain(); this.master.gain.value = 1.6;
      const lim = c.createDynamicsCompressor();          // 很多隻一起叫也不會破音
      this.master.connect(lim).connect(c.destination);
      const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
    }
    if (this.ctx) on ? this.ctx.resume() : this.ctx.suspend();
    return true;
  }
  get live() { return this.on && this.ctx && this.ctx.state === 'running'; }
  // 耳朵放在鏡頭的位置
  ear(cam) {
    if (!this.live) return;
    const L = this.ctx.listener, p = cam.position, f = cam.getWorldDirection(this.tmp ??= cam.position.clone()), u = cam.up, t = this.ctx.currentTime;
    if (L.positionX) {
      L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t);
      L.forwardX.setValueAtTime(f.x, t); L.forwardY.setValueAtTime(f.y, t); L.forwardZ.setValueAtTime(f.z, t);
      L.upX.setValueAtTime(u.x, t); L.upY.setValueAtTime(u.y, t); L.upZ.setValueAtTime(u.z, t);
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  }
  spot(p) {                                              // 聲音從鴨子頭的位置發出
    const c = this.ctx, s = c.createPanner();
    Object.assign(s, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 1.5, rolloffFactor: .8, maxDistance: 50 });
    if (s.positionX) { s.positionX.value = p[0]; s.positionY.value = p[1]; s.positionZ.value = p[2]; } else s.setPosition(...p);
    s.connect(this.master);
    return s;
  }
  quack(kind, who, p, rate = 1) {
    if (!this.live) return;
    const c = this.ctx, out = this.spot(p), t0 = c.currentTime + .01, f0 = PITCH[who] * (.96 + Math.random() * .08);
    const muffled = kind === 'grip';                     // 嘴裡叼著東西：悶悶的
    for (const [a, d, m, slide] of VOICE[kind]) {
      const t = t0 + a / rate, dur = d / rate, f = f0 * m;
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(slide ? f : f * 1.18, t);
      o.frequency.exponentialRampToValueAtTime(slide ? f * slide : f * .82, t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(muffled ? .3 : .32, t + .012);
      g.gain.setTargetAtTime(0, t + dur * .55, dur * .18);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = muffled ? 700 : 3800;
      o.connect(g).connect(lp);
      for (const [fq, q, v] of [[1050, 4, 1], [2400, 7, .7]]) {   // 鼻腔共鳴
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fq * (f0 / 430) ** .3; bp.Q.value = q;
        const k = c.createGain(); k.gain.value = v * 2.2;
        lp.connect(bp).connect(k).connect(out);
      }
      o.start(t); o.stop(t + dur + .3);
    }
  }
  snore(who, p) {                                        // 睡覺：輕輕吸氣、吐氣
    if (!this.live) return;
    const c = this.ctx, out = this.spot(p), t = c.currentTime + .01;
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380 + who * 60; lp.Q.value = 3;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.25, t + .9);
    g.gain.linearRampToValueAtTime(0, t + 1.5);
    g.gain.linearRampToValueAtTime(.1, t + 1.9);
    g.gain.linearRampToValueAtTime(0, t + 2.6);
    n.connect(lp).connect(g).connect(out);
    n.start(t); n.stop(t + 2.7);
  }
}
