// 麥克風：只量聲音大小（分貝），在這台裝置上算，不錄音、不上傳，也聽不懂字
// 背景噪音會自動學：安靜時慢慢往下追，吵的時候很慢才往上，所以教室有點吵也能用
export async function openMic(onLevel) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('這個瀏覽器不能使用麥克風');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false }, video: false });
  const C = window.AudioContext || window.webkitAudioContext, ctx = new C();
  await ctx.resume();
  const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
  an.fftSize = 1024; src.connect(an);
  const buf = new Float32Array(an.fftSize);
  let floor = -60, on = true, last = performance.now();
  const tick = () => {
    if (!on) return;
    an.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    const db = 10 * Math.log10(s / buf.length + 1e-12), now = performance.now(), dt = Math.min(.2, (now - last) / 1000);
    last = now;
    floor += (db < floor ? .5 : .02) * dt * (db - floor);      // 噪音底：往下快、往上很慢
    floor = Math.max(-80, Math.min(-25, floor));
    onLevel(db, db - floor, dt);
    setTimeout(tick, 30);
  };
  tick();
  return { stop() { on = false; stream.getTracks().forEach(t => t.stop()); ctx.close(); } };
}
