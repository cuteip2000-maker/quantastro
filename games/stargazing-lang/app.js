{
const $ = i => document.getElementById(i), cv = $('sky'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const H = 36e5, D = 864e5, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = t => t * t * (3 - 2 * t);
const FONT = '"LXGW WenKai TC","Noto Serif TC",serif';

/* ---------- 天空狀態 ---------- */
let W = 0, Hh = 0, dpr = 1, stars = [], M, HM, sunAlt = -40, K = 1, mx = 0, my = 0;
const LAY = { lines: true, conNames: true, starNames: true, milky: true, trails: false, compass: true, messier: false, double: false };
const S = { place: PLACES.台北, wall: 0, cam: { az: 150, alt: 38, fov: 80 }, lay: { ...LAY }, links: [], marks: new Set(), focus: null, track: null };
const realToday = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
let today = realToday();
const utOf = w => wallToUt(w, S.place.tz);
function altAzAt(o, w) { const u = utOf(w); return toAltAz(app(skyMatrix(u, S.place.lat, S.place.lon), objVec(o, u, S.place))); }
const SUN = OBJ.get('太陽'), isSunMoon = o => o.body === '太陽' || o.body === '月亮';
const low = o => o.type === '星座' && o.fov > 30 ? 8 : 3;
const seen = (o, w, dark = -6) => altAzAt(o, w).alt >= low(o) - .5 && (isSunMoon(o) || altAzAt(SUN, w).alt < dark);
function nextUp(o, w) { for (let t = 0; t <= D; t += 4 * 6e4) if (seen(o, w + t + 0, -9) && altAzAt(o, w + t).alt >= low(o)) return w + t; return null; }
function nextDown(o, w) { let was = altAzAt(o, w).alt > 0; for (let t = 4 * 6e4; t <= D; t += 4 * 6e4) { const up = altAzAt(o, w + t).alt > 0; if (was && !up) return w + t; was = up; } return null; }

/* ---------- 畫面 ---------- */
const PAL = ['#a9c2ff', '#c6d6ff', '#eef2ff', '#fff6e6', '#ffe2b8', '#ffc48a', '#ff9d6b'], tint = b => PAL[b < -.1 ? 0 : b < .15 ? 1 : b < .45 ? 2 : b < .75 ? 3 : b < 1.1 ? 4 : b < 1.6 ? 5 : 6];
const glow = (c, core = .12) => { const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(core, c); r.addColorStop(core + .12, c + '55'); r.addColorStop(1, c + '00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return s; };
const SPR = Object.fromEntries(PAL.map(c => [c, glow(c)]));
const mist = c => { const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c + '3a'); r.addColorStop(.5, c + '1a'); r.addColorStop(1, c + '00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return s; };
const MIST = mist('#b9b6e6'), WARM = mist('#f0c3b4'), milky = MILKY.map(([a, d, n]) => ({ v: vec(a, d), n }));
const trail = document.createElement('canvas'), tg = trail.getContext('2d'); let trailKey = '', prev = null;
let ridge = [], ridge2 = [];
for (let a = 0; a < 360; a += 1.5) { const q = a * RAD; ridge.push([a, 1 + .7 * Math.sin(3 * q + 1) + .5 * Math.sin(11 * q) + .3 * Math.sin(29 * q + 2)]); ridge2.push([a, 2 + 1 * Math.sin(4 * q + 3) + .5 * Math.sin(13 * q + 1) + .25 * Math.sin(37 * q)]); }

function setup() {
  const c = S.cam, u = utOf(S.wall); HM = skyMatrix(u, S.place.lat, S.place.lon);
  if (S.track) { const p = toAltAz(app(HM, objVec(S.track, u, S.place))); if (p.alt > 0) { c.az = p.az; c.alt = Math.max(p.alt, liftFor(c.fov)); } }
  c.az = (c.az + 360) % 360; c.alt = clamp(c.alt, 4, 89); c.fov = clamp(c.fov, 3, 130);
  const [s, k, sa, ca] = [Math.sin(c.az * RAD), Math.cos(c.az * RAD), Math.sin(c.alt * RAD), Math.cos(c.alt * RAD)];
  const C = [[k, -s, 0], [-sa * s, -sa * k, ca], [ca * s, ca * k, sa]];
  M = mul(C, HM); setup.C = C; K = Math.min(W, Hh) / 2 / (2 * Math.tan(c.fov * RAD / 4)); mx = W / 2; my = Hh * (W < 481 && S.focus && (S.focus.o.m || S.focus.o.d) ? .33 : .47);   // 手機上照片卡在下方，天體往上讓
  sunAlt = toAltAz(app(HM, bodyVec('太陽', u, S.place))).alt; return u;
}
function pj(A, v) { const z = A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]; if (z < -.6) return null; const s = 2 * K / (1 + z); return [mx + dot(A[0], v) * s, my - dot(A[1], v) * s]; }
const on = (p, m = 0) => p && p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < Hh + m;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
function skyCols() { const a = sunAlt, st = [[-18, '#0b0a1a', '#251a3a'], [-9, '#141433', '#6b3350'], [-2, '#2c3a70', '#e07a55'], [8, '#3f7fc4', '#b9d8ea'], [90, '#2f74c0', '#a9d2ee']]; if (a <= -18) return st[0].slice(1); for (let i = 1; i < 5; i++) if (a <= st[i][0]) { const t = (a - st[i - 1][0]) / (st[i][0] - st[i - 1][0]); return [mix(st[i - 1][1], st[i][1], t), mix(st[i - 1][2], st[i][2], t)]; } }
let boxes = [];
function label(t, x, y, size, col, force, align = 'left') {
  g.font = `${size}px ${FONT}`; const w = g.measureText(t).width, l = align === 'center' ? x - w / 2 : x, b = [l - 3, y - size, l + w + 3, y + 5];
  if (!force && (b[0] < 4 || b[2] > W - 4 || boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]))) return;
  boxes.push(b); g.textAlign = 'left'; g.fillStyle = col; g.fillText(t, l, y);
}
function path(A, seg, t = 1) {
  const tot = seg.reduce((n, p) => n + p.length - 1, 0); let left = tot * t; g.beginPath();
  for (const p of seg) for (let i = 1; i < p.length && left > 0; i++, left--) {
    const a = pj(A, p[i - 1]), b = pj(A, p[i]); if (!a || !b || (!on(a, 900) && !on(b, 900))) continue;
    const f = Math.min(1, left), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, e = Math.min(7, n * .2);
    g.moveTo(a[0] + dx / n * e, a[1] + dy / n * e); g.lineTo(lerp(a[0], b[0], f) - (f === 1 ? dx / n * e : 0), lerp(a[1], b[1], f) - (f === 1 ? dy / n * e : 0));
  } g.stroke();
}
const BODY = { 水星: ['#cdbfae', 2.4], 金星: ['#fff3d2', 4.4], 火星: ['#ff8a5c', 3.2], 木星: ['#f3d9b0', 4], 土星: ['#ecd08d', 3.2] };
function drawBody(o, v, p) {
  const n = o.body, big = K * .0068; let r;
  if (n === '太陽') { r = Math.max(13, K * .0112); g.drawImage(SPR[PAL[4]], p[0] - r * 5, p[1] - r * 5, r * 10, r * 10); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(...p, r, 0, 7); g.fill(); return r; }
  if (n === '月亮') {
    r = Math.max(9, K * .0112); const s = bodyVec('太陽', utOf(S.wall), S.place), c = dot(v, s), t = s.map((x, i) => x - c * v[i]), k = (1 - c) / 2;
    g.save(); g.translate(...p); g.globalAlpha = .5; g.drawImage(SPR[PAL[2]], -r * 3.4, -r * 3.4, r * 6.8, r * 6.8); g.globalAlpha = 1;
    g.fillStyle = '#2b2a3d'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.rotate(Math.atan2(-dot(M[1], t), dot(M[0], t)));
    g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(1 - 2 * k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < .5); g.fillStyle = '#f5efdf'; g.fill(); g.clip();
    g.fillStyle = '#c9c1b466'; for (const [x, y, q] of [[-.3, -.35, .3], [.25, -.25, .24], [.05, .1, .2], [-.45, .15, .22], [.45, .2, .16], [-.1, .55, .13]]) { g.beginPath(); g.arc(x * r, y * r, q * r, 0, 7); g.fill(); } g.restore(); return r;
  }
  const [col, min] = BODY[n]; r = Math.max(min, big * ({ 水星: .55, 金星: .9, 火星: .7, 木星: 1.3, 土星: 1 }[n]));
  if (r < 7) { g.drawImage(SPR[tint({ 水星: .8, 金星: .5, 火星: 1.7, 木星: .7, 土星: 1 }[n])], p[0] - r * 4, p[1] - r * 4, r * 8, r * 8); return r; }
  g.save(); g.translate(...p); g.rotate(-.35);
  if (n === '土星') { g.strokeStyle = '#d9b878'; g.lineWidth = r * .34; g.beginPath(); g.ellipse(0, 0, r * 1.9, r * .62, 0, Math.PI, 2 * Math.PI); g.stroke(); }
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.save(); g.fillStyle = col; g.fill(); g.clip();
  if (n === '木星') for (const [y, h, c] of [[-.62, .16, '#c99a6e'], [-.28, .2, '#b9774f'], [.16, .22, '#c08458'], [.58, .14, '#cfa57c']]) { g.fillStyle = c; g.fillRect(-r, y * r, r * 2, h * r); }
  if (n === '木星') { g.fillStyle = '#c4533a'; g.beginPath(); g.ellipse(r * .35, r * .34, r * .2, r * .12, 0, 0, 7); g.fill(); }
  if (n === '土星') { g.fillStyle = '#d3ad66'; g.fillRect(-r, -r * .25, r * 2, r * .2); }
  if (n === '火星') { g.fillStyle = '#b9512f'; g.beginPath(); g.ellipse(-r * .1, r * .1, r * .6, r * .22, .3, 0, 7); g.fill(); g.fillStyle = '#fff2ea'; g.beginPath(); g.ellipse(0, -r * .93, r * .35, r * .16, 0, 0, 7); g.fill(); }
  g.fillStyle = '#1a071055'; g.beginPath(); g.arc(-r * .35, -r * .3, r * 1.25, 0, 7); g.rect(r * 2, -r * 2, -r * 4, r * 4); g.fill('evenodd'); g.restore();
  if (n === '土星') { g.strokeStyle = '#efd49a'; g.lineWidth = r * .34; g.beginPath(); g.ellipse(0, 0, r * 1.9, r * .62, 0, 0, Math.PI); g.stroke(); }
  g.restore(); return r;
}
function ground(pts, col) {
  g.beginPath(); g.rect(-20, -20, W + 40, Hh + 40); let f = 1;
  for (const [a, h] of pts) { const v = fromAltAz(h, a), z = dot(setup.C[2], v), s = 2 * K / Math.max(.004, 1 + z), x = mx + dot(setup.C[0], v) * s, y = my - dot(setup.C[1], v) * s; f ? g.moveTo(x, y) : g.lineTo(x, y); f = 0; }
  g.closePath(); g.fillStyle = col; g.fill('evenodd');
}
function observer() {                    // 坐在地上的觀星人與望遠鏡，鏡筒跟著視線抬高
  const s = clamp(Math.min(W, Hh) / 560, .62, 1.25), x = W - 120 * s, y = Hh - 6;
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = '#050309'; g.lineCap = 'round';
  g.beginPath(); g.ellipse(10, 14, 190, 34, 0, 0, 7); g.fill();
  g.lineWidth = 5; for (const q of [-24, 2, 24]) { g.beginPath(); g.moveTo(0, -62); g.lineTo(q, -8); g.stroke(); }
  g.save(); g.translate(0, -66); g.rotate(-(12 + S.cam.alt * .75) * RAD); g.scale(-1, 1); g.rotate(Math.PI); g.fillRect(-34, -8, 84, 16); g.fillRect(44, -11, 14, 22); g.fillRect(-44, -4, 12, 8); g.restore();
  g.beginPath(); g.moveTo(34, -10); g.quadraticCurveTo(38, -52, 58, -50); g.quadraticCurveTo(80, -46, 80, -8); g.fill();
  g.beginPath(); g.arc(55, -62, 13, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(54, -40); g.lineTo(34, -46); g.lineTo(22, -54); g.stroke();
  g.fillStyle = '#ff6f61'; g.beginPath(); g.arc(44, -66, 2.6, 0, 7); g.fill(); g.globalAlpha = .35; g.drawImage(RED, 20, -90, 48, 48); g.restore();
}
const RED = glow('#ff5040', .05);

/* ---------- 梅西爾天體：依種類畫成小圖，第一次看到才畫 ---------- */
const MCOL = o => /星系/.test(o.kind) ? '#ffd9a0' : /星雲|殘骸/.test(o.kind) ? '#ff9db0' : '#a9d0ff';
const mesR = o => Math.max(K * o.a / 60 * RAD / 2, K * (o.a < 4 ? .008 : .0105));      // 太小的放大一點才看得出樣子
const showM = o => S.lay.messier || S.cam.fov < 30 || o.vm < 5 && S.cam.fov < 60;
function paAngle(o, p) {                 // 長軸沿著天上的方位角
  const v = o.vec, n = norm([-v[2] * v[0], -v[2] * v[1], 1 - v[2] * v[2]]), e = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]], c = Math.cos(o.pa * RAD) * .002, s = Math.sin(o.pa * RAD) * .002;
  const q = pj(M, norm(v.map((x, i) => x + c * n[i] + s * e[i]))) || p; return Math.atan2(q[1] - p[1], q[0] - p[0]);
}
const SPRITES = new Map();
function sprite(o) {                     // 座標範圍 256×256（實際畫成 640×640，放大才不糊），天體半徑 100，長軸朝右
  if (SPRITES.has(o.m)) return SPRITES.get(o.m);
  const c = document.createElement('canvas'); c.width = c.height = 640; const x = c.getContext('2d'); x.scale(2.5, 2.5); x.translate(128, 128); SPRITES.set(o.m, c);
  let z = o.m * 7919 + 13; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, gs = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const puff = (px, py, r, col, a) => { const q = x.createRadialGradient(px, py, 0, px, py, r); for (const [t, k] of [[0, 1], [.35, .5], [.7, .13], [1, 0]]) q.addColorStop(t, col + Math.round(255 * a * k).toString(16).padStart(2, '0')); x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  const star = (px, py, r, col, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.globalAlpha = 1; };
  const cols = ['#cfe0ff', '#a9c2ff', '#fff6e6', '#ffd9a8'], pick = () => cols[Math.floor(rnd() * 4)], q = o.m === 104 ? .3 : Math.max(.24, o.b / o.a);
  const erase = f => { x.globalCompositeOperation = 'destination-out'; f(); x.globalCompositeOperation = 'source-over'; };
  if (o.look === 'gc') { puff(0, 0, 100, '#ffe3b8', .3); puff(0, 0, 45, '#fff0d0', .7); for (let i = 0; i < 620; i++) { const r = 98 * rnd() ** 2.1, a = rnd() * 7; star(Math.cos(a) * r, Math.sin(a) * r, .6 + rnd() * 1.1, pick(), .4 + rnd() * .6); } }
  else if (o.look === 'oc') { const n = o.m === 45 ? 0 : 34 + o.m % 5 * 9; if (o.m === 45) for (let i = 0; i < 7; i++) puff(gs() * 45, gs() * 35, 45, '#7f9dff', .22); for (let i = 0; i < n; i++) { const a = rnd() * 7, r = 92 * rnd() ** .75, s = 1 + rnd() ** 4 * 3; if (s > 2) puff(Math.cos(a) * r, Math.sin(a) * r, s * 4, '#a9c2ff', .5); star(Math.cos(a) * r, Math.sin(a) * r, s, i % 9 ? cols[i % 3] : '#ffb27a', .75 + rnd() * .25); } }
  else if (o.look === 's') {
    x.save(); x.scale(1, q); puff(0, 0, 100, '#9fb0e8', .34); const arms = o.m === 33 || o.m === 101 ? 3 : 2, tw = o.m === 51 ? 5.4 : 4.4;
    for (let i = 0; i < (o.m === 104 ? 0 : 900); i++) { const t = rnd(), r = 12 + 84 * t, a = i % arms * 2 * Math.PI / arms + tw * t ** .8 + gs() * .34, px = Math.cos(a) * r + gs() * 5, py = Math.sin(a) * r + gs() * 5; if (i % 3) puff(px, py, 7, i % 14 === 1 ? '#ff8fa8' : '#b4c6ff', .2 * (1.25 - t)); else star(px, py, .5 + rnd() * .7, '#e6edff', .55 * (1.2 - t)); }
    puff(0, 0, 40, '#ffdca6', .85); x.restore(); puff(0, 0, 13, '#fff6e0', .95);
    if (o.m === 51) { puff(-88, 6, 24, '#ffdfb0', .8); puff(-88, 6, 8, '#ffffff', .8); }
    if (o.m === 104) { puff(0, 0, 58, '#ffe2b4', .6); x.save(); x.scale(1, .26); puff(0, 0, 100, '#ffe9cc', .9); x.restore(); erase(() => { x.lineWidth = 7; x.globalAlpha = .85; x.beginPath(); x.ellipse(0, 3, 90, 13, 0, .15, Math.PI - .15); x.stroke(); x.globalAlpha = 1; }); }
    if (o.m === 64) erase(() => { x.lineWidth = 15; x.globalAlpha = .8; x.beginPath(); x.ellipse(2, 2, 25, 17, 0, 3.4, 6); x.stroke(); x.globalAlpha = 1; });
  }
  else if (o.look === 'e') { x.save(); x.scale(1, q); puff(0, 0, 100, '#ffdcae', .5); puff(0, 0, 42, '#fff0d4', .9); x.restore(); if (o.m === 87) { x.strokeStyle = '#a9c8ff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(8, -3); x.lineTo(46, -16); x.stroke(); } if (o.m === 102) erase(() => { x.lineWidth = 2.5; x.beginPath(); x.moveTo(-70, 0); x.lineTo(70, 0); x.stroke(); }); }
  else if (o.look === 'i') { x.save(); x.scale(1, .34); puff(0, 0, 100, '#c9d4ff', .8); puff(0, 0, 60, '#ffe6c8', .8); x.restore(); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; puff(gs() * 24, s * (14 + rnd() * 42), 13, '#ff6f7d', .3); } erase(() => { for (let i = 0; i < 6; i++) puff(gs() * 50, gs() * 9, 9, '#000000', .8); }); }
  else if (o.look === 'pn') {
    if (o.m === 57) { x.save(); x.scale(1, .8); for (const [r, w, k, a] of [[80, 26, '#ff8a6a', .5], [68, 24, '#ffd58a', .6], [54, 22, '#7fe0c8', .6]]) { x.strokeStyle = k; x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.globalAlpha = 1; puff(0, 0, 60, '#5f9fd8', .5); x.restore(); }
    else if (o.m === 97) { puff(0, 0, 100, '#8fd6d0', .5); x.fillStyle = '#7fc8c899'; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fill(); erase(() => { puff(-28, -8, 27, '#000000', .95); puff(28, 8, 27, '#000000', .95); }); }
    else { for (const s of [-1, 1]) { puff(s * 38, 0, 60, '#7fd8cf', .75); puff(s * 66, 0, 34, '#ff8f86', .6); } puff(0, 0, 50, '#9fe6dc', .7); }
    star(0, 0, 2.2, '#ffffff');
  }
  else if (o.look === 'snr') {           // 蟹狀星雲：藍白色的內部，外面包著一張彎彎曲曲的細絲網
    x.save(); x.scale(1, .7); puff(0, 0, 100, '#7f9fe0', .55); puff(0, 0, 66, '#c3d4ff', .5);
    for (let i = 0; i < 26; i++) puff(gs() * 55, gs() * 55, 20 + rnd() * 18, i % 3 ? '#9db8f5' : '#ffb08c', .12);
    x.lineCap = x.lineJoin = 'round';
    for (let i = 0; i < 210; i++) {
      let a = rnd() * 7, r = 18 + 70 * Math.sqrt(rnd()), d = rnd() * 7, turn = gs() * .3; const p = [[Math.cos(a) * r, Math.sin(a) * r]];
      for (let k = 0; k < 12; k++) { const [u, v] = p[k]; turn += gs() * .28; d += turn * .5; const q = [u + Math.cos(d) * 3.2, v + Math.sin(d) * 3.2], R = Math.hypot(...q); if (R > 88) { d += .9; q[0] *= 87 / R; q[1] *= 87 / R; } p.push(q); }
      const col = ['#ff7f5c', '#ff9a6a', '#ffc58a', '#e8606a'][i % 4], fade = .35 + .5 * Math.min(1, r / 60);
      for (const [w, al] of [[3.6, .07], [.5 + rnd() * .7, .5]]) { x.strokeStyle = col; x.lineWidth = w; x.globalAlpha = al * fade; x.beginPath(); x.moveTo(...p[0]); for (let k = 1; k < p.length - 1; k++) x.quadraticCurveTo(...p[k], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2); x.stroke(); }
    }
    x.globalAlpha = 1; x.restore(); star(2, 1, 1.1, '#ffffff', .9);
  }
  else if (o.look === 'sfr') {
    for (let i = 0; i < 34; i++) { const a = rnd() * 7, r = 62 * rnd(); puff(Math.cos(a) * r, Math.sin(a) * r * Math.max(.6, q), 24 + rnd() * 26, i % 4 ? '#ff6f8f' : '#b48cff', .2); } puff(0, 0, 38, '#ffe0dc', .6);
    if (o.m === 20) { puff(64, -14, 34, '#7fa8ff', .8); erase(() => { x.lineCap = 'round'; x.lineWidth = 7; x.globalAlpha = .8; for (const a of [.5, 2.6, 4.6]) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a + .3) * 28, Math.sin(a + .3) * 28, Math.cos(a) * 66, Math.sin(a) * 66); x.stroke(); } x.globalAlpha = 1; }); }
    if (o.m === 16) erase(() => { x.lineCap = 'round'; x.globalAlpha = .75; for (const [a, b, w] of [[-15, -14, 9], [2, 2, 8], [16, 14, 7]]) { x.lineWidth = w; x.beginPath(); x.moveTo(a + 6, 46); x.lineTo(a, b); x.stroke(); } x.globalAlpha = 1; });
    if (o.m === 42) erase(() => puff(-34, -34, 26, '#000000', .75));
    if (o.m === 8) erase(() => { x.lineWidth = 9; x.globalAlpha = .7; x.beginPath(); x.moveTo(-34, 50); x.quadraticCurveTo(6, 6, 30, -54); x.stroke(); x.globalAlpha = 1; });
    for (let i = 0; i < 26; i++) star(gs() * 85, gs() * 70, .7 + rnd() * 1.3, pick(), .9);
  }
  else if (o.look === 'rn') { for (let i = 0; i < 12; i++) puff(gs() * 45, gs() * 35, 45, '#86a8ff', .25); star(-14, -6, 3, '#ffffff'); star(16, 8, 2.6, '#ffffff'); }
  else if (o.look === 'cloud') { for (let i = 0; i < 14; i++) puff(gs() * 70, gs() * 40, 48, '#e8d5c0', .13); for (let i = 0; i < 420; i++) star(gs() * 95, gs() * 60, .5 + rnd(), pick(), .4 + rnd() * .5); }
  else for (const [px, py, s] of o.look === 'two' ? [[-24, 0, 5], [24, 4, 4.5]] : [[-30, 20, 4.5], [28, 24, 4], [2, -8, 3.5], [6, -38, 4]]) { puff(px, py, s * 4, '#cfe0ff', .7); star(px, py, s, '#ffffff'); }
  return c;
}

/* ---------- 雙星 ---------- */
const showD = o => S.lay.double || S.cam.fov < 16, DCOL = '#a9ecd0', dcol = (d, i) => PAL[+d.col[i]];
function split(o, p) {                   // 星空裡兩顆的間隔是放大過的示意，方向照方位角；本來就分得開的不用畫
  const d = o.d; if (K * d.s / 206265 >= 5) return;
  const r1 = Math.max(2.4, (5.6 - d.m[0]) * .7), r2 = Math.max(1.6, r1 * 10 ** (-.07 * (d.m[1] - d.m[0]))), t = Math.max(9 + 5 * Math.log10(d.s + 1), r1 + r2 + 3), a = paAngle({ vec: o.vec, pa: d.pa }, p);
  for (const [r, c, x, y] of [[r1, dcol(d, 0), ...p], [r2, dcol(d, 1), p[0] + Math.cos(a) * t, p[1] + Math.sin(a) * t]]) { g.drawImage(SPR[c], x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}
function eyepiece(px, o, big) {          // 望遠鏡裡的樣子：上北左東，角距和方向照資料，縮放到剛好看得清楚
  const c = el('canvas', { width: px, height: Math.round(px * (big ? 1 : .56)) }), x = c.getContext('2d'), h = c.height, R = h / 2 - 3, d = o.d;
  const at = (s, pa) => [-Math.sin(pa * RAD) * s, -Math.cos(pa * RAD) * s], pts = [[0, 0, d.m[0], dcol(d, 0)], [...at(d.s, d.pa), d.m[1], dcol(d, 1)], ...d.more.map(([s, pa, m]) => [...at(s, pa), m, dcol(d, 1)])];
  const mid = i => (Math.min(...pts.map(p => p[i])) + Math.max(...pts.map(p => p[i]))) / 2, ox = mid(0), oy = mid(1), q = R * .52 / Math.max(...pts.map(p => Math.hypot(p[0] - ox, p[1] - oy)));
  x.fillStyle = '#000'; x.fillRect(0, 0, px, h); x.translate(big ? px / 2 : px * .36, h / 2); x.fillStyle = '#0b0d1c'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.strokeStyle = '#4a4660'; x.lineWidth = big ? 3 : 2; x.stroke();
  for (const [a, b, m, col] of pts.slice().reverse()) { const r = Math.max(R * .022, R * .085 * 10 ** (-.09 * (m - d.m[0]))), X = (a - ox) * q, Y = (b - oy) * q, w = r * 4.2; x.drawImage(SPR[col], X - w, Y - w, w * 2, w * 2); x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }
  if (big) { x.fillStyle = '#d9b9b4'; x.font = `${px / 26}px ${FONT}`; x.textAlign = 'center'; x.fillText('北', 0, -R + px / 18); x.fillText('東', -R + px / 24, px / 70); const w = Math.min(d.s * q, R * 1.1), y = R * .74; x.strokeStyle = '#d9b9b4'; x.lineWidth = 2; x.beginPath(); x.moveTo(-w / 2, y - 7); x.lineTo(-w / 2, y); x.lineTo(w / 2, y); x.lineTo(w / 2, y - 7); x.stroke(); x.fillText(arc(d.s), 0, y + px / 22); }
  return c;
}
const arc = s => `${s}″`;

/* 放得夠大時改用真實照片：邊緣淡出，照片沒載入前先用小圖 */
const PICS = new Map(), drawnOnly = o => o.look === 'oc' && o.m !== 45 || /cloud|two|four/.test(o.look) || o.m === 32 || o.m === 110;
function skyPhoto(o) {
  if (drawnOnly(o) || !PHOTOS[o.m]) return null; if (PICS.has(o.m)) return PICS.get(o.m);
  PICS.set(o.m, null); const im = new Image(), N = 560;
  im.onload = () => {
    const c = document.createElement('canvas'), k = N / Math.max(im.width, im.height), w = c.width = Math.round(im.width * k), h = c.height = Math.round(im.height * k), x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; x.translate(w / 2, h / 2); x.scale(w / 2, h / 2); const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#000'); q.addColorStop(.55, '#000'); q.addColorStop(.8, '#0007'); q.addColorStop(1, '#0000'); x.fillStyle = q; x.fillRect(-1, -1, 2, 2);
    PICS.set(o.m, c); dirty = 1;
  };
  im.src = (window.SKY_BASE || '') + PHOTOS[o.m].src; return null;
}

let bodies = [];
function draw(now) {
  const u = setup(), c = S.cam, night = clamp((-sunAlt - 1) / 11, 0, 1), [top, bot] = skyCols(); boxes = [[0, 0, 200, 92]]; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const hy = clamp(my + K * 2 * Math.tan(c.alt * RAD / 2), Hh * .5, Hh * 1.8), gr = g.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, top); gr.addColorStop(.45, mix(top, bot, .22)); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  const wide = clamp((c.fov - 6) / 30, 0, 1);
  if (S.lay.milky && night > .3) { g.globalCompositeOperation = 'lighter'; const r = K * .13 * (1 + .3 * (1 - wide)); for (const m of milky) { const p = pj(M, m.v); if (!on(p, r)) continue; g.globalAlpha = night ** 3 * lerp(.2, 1, wide) * (.012 + m.n * .02); g.drawImage(m.n > 2 ? WARM : MIST, p[0] - r, p[1] - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  /* 星軌：視線不動時，把每顆亮星走過的路畫在另一層 */
  const key = S.lay.trails ? [c.az, c.alt, c.fov, W, Hh, S.place.name].map(x => x.toFixed ? x.toFixed(3) : x).join() : '';
  if (key !== trailKey) { trailKey = key; trail.width = W * dpr; trail.height = Hh * dpr; tg.setTransform(dpr, 0, 0, dpr, 0, 0); prev = null; }
  if (key && night > .2) { const cur = []; tg.lineWidth = 1.3; for (let i = 0; i < stars.length && stars[i].m < 4.3; i++) { const p = pj(M, stars[i].v); cur.push(p); const q = prev && prev.w !== S.wall && prev[i]; if (q && p && on(p, 50) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 60) { tg.strokeStyle = stars[i].c; tg.globalAlpha = clamp((5.2 - stars[i].m) / 6, .15, .8); tg.beginPath(); tg.moveTo(...q); tg.lineTo(...p); tg.stroke(); } } cur.w = S.wall; prev = cur; g.drawImage(trail, 0, 0, W, Hh); }
  if (S.lay.lines && night > .1) { g.strokeStyle = '#9db4e8'; g.lineWidth = 1; g.globalAlpha = .42 * night; for (const o of ALL) if (o.type === '星座' && dot(M[2], o.vec) > -.2) path(M, o.seg); g.globalAlpha = 1; }
  const foc = S.focus, ft = foc ? calm ? 1 : clamp((now - foc.t) / 1100, 0, 1) : 0;
  if (foc && foc.o.seg) { g.strokeStyle = '#dbe7ff'; g.lineWidth = 2; path(M, foc.o.seg, ease(ft)); }
  g.strokeStyle = '#ff8d80'; g.lineWidth = 2.5; for (const l of S.links) path(M, l.seg, calm ? 1 : ease(clamp((now - l.t) / 1300, 0, 1)));
  /* 恆星 */
  const lim = lerp(6.6, 5.1, clamp((c.fov - 25) / 60, 0, 1)), zs = lerp(1.7, 1, clamp((c.fov - 8) / 50, 0, 1));
  if (night > .02) for (const s of stars) {
    if (s.m > lim) break; const p = pj(M, s.v); if (!on(p, 20)) continue;
    const r = Math.max(.55, (5.6 - s.m) * .42) * zs, a = night * clamp((lim + .9 - s.m) / 1.6, .25, 1);
    if (s.m < 2.8) { const tw = calm ? 1 : 1 + .1 * Math.sin(now / 260 + s.p); const q = r * 4.3 * tw; g.globalAlpha = a; g.drawImage(SPR[s.c], p[0] - q, p[1] - q, q * 2, q * 2); } else { g.globalAlpha = a; g.fillStyle = s.c; if (r < .9) g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); else { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); } }
  } g.globalAlpha = 1;
  if (night > .3) for (const o of MES) {
    const p = pj(M, o.vec), r = mesR(o); if (!on(p, r + 10)) continue; o.r = r;
    const pic = r > 30 && skyPhoto(o);
    if (pic) { const s = r * 2.5 / Math.max(pic.width, pic.height); g.save(); g.translate(...p); g.rotate(paAngle({ vec: o.vec, pa: 0 }, p) + Math.PI / 2); g.globalAlpha = night; g.globalCompositeOperation = 'lighter'; g.drawImage(pic, -pic.width * s / 2, -pic.height * s / 2, pic.width * s, pic.height * s); g.restore(); }
    else if (r > 7) { const q = r * 1.28; g.save(); g.translate(...p); g.rotate(paAngle(o, p)); g.globalAlpha = night; g.globalCompositeOperation = 'lighter'; g.drawImage(sprite(o), -q, -q, q * 2, q * 2); g.restore(); }
    else if (o.vm < 7 || S.lay.messier) { const q = Math.max(7, r * 2.6); g.globalAlpha = night * clamp((9 - o.vm) / 4, .3, 1); g.drawImage(MIST, p[0] - q, p[1] - q, q * 2, q * 2); g.drawImage(MIST, p[0] - q / 2, p[1] - q / 2, q, q); }
    g.globalAlpha = 1;
    if (S.lay.messier && r < 40) { const q = Math.max(5, r + 3); g.strokeStyle = MCOL(o); g.lineWidth = 1.5; g.beginPath(); if (/星系/.test(o.kind)) g.ellipse(...p, q * 1.25, q * .65, -.5, 0, 7); else if (/星雲|殘骸/.test(o.kind)) g.rect(p[0] - q * .85, p[1] - q * .85, q * 1.7, q * 1.7); else { g.setLineDash([2.5, 2.5]); g.arc(...p, q, 0, 7); } g.stroke(); g.setLineDash([]); }
  }
  if (night > .3 && (S.lay.double || c.fov <= 15)) for (const o of DBL) {
    const p = pj(M, o.vec); if (!on(p, 20)) continue; g.globalAlpha = night; if (c.fov <= 15) split(o, p);
    if (S.lay.double && !(foc && foc.o.name === o.name)) { const a = c.fov <= 15 ? 30 : 6; g.strokeStyle = DCOL; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0] - a - 7, p[1]); g.lineTo(p[0] - a, p[1]); g.moveTo(p[0] + a, p[1]); g.lineTo(p[0] + a + 7, p[1]); g.stroke(); } g.globalAlpha = 1;
  }
  bodies = []; for (const o of ALL) if (o.body) { const v = objVec(o, u, S.place), p = pj(M, v); if (!on(p, 60)) continue; if (!isSunMoon(o) && night < .15) continue; bodies.push([o, p, drawBody(o, v, p)]); }
  /* 名字 */
  const under = v => dot(HM[2], v) < .02;
  if (foc) { const v = objVec(foc.o, u, S.place), p = pj(M, v); if (p) { if (!foc.o.seg) { const r = (foc.o.body ? 24 + K * .012 : foc.o.m ? Math.min(mesR(foc.o) + 20, Math.min(W, Hh) * .36) : foc.o.d && c.fov <= 15 ? 34 : 20) + (1 - ease(ft)) * 60; g.strokeStyle = '#ff8d80'; g.globalAlpha = ft; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(...p, r, i * Math.PI / 2 + .35, (i + 1) * Math.PI / 2 - .35); g.stroke(); } g.globalAlpha = 1; label(foc.o.nick || foc.o.name, p[0] + r + 6 > W - (foc.o.m ? 440 : 130) ? p[0] - 40 : p[0] + r + 6, p[0] + r + 6 > W - (foc.o.m ? 440 : 130) ? p[1] + r + 26 : p[1] + 6, 20, '#fff1ea', 1); } else label(foc.o.nick || foc.o.name, p[0], Math.min(Hh - 90, Math.max(...foc.o.seg.flat().map(q => (pj(M, q) || p)[1])) + 34), 24, '#fff1ea', 1, 'center'); } }
  const lab = (o, col, sz, f) => { if (foc && foc.o.name === o.name) return; const v = objVec(o, u, S.place), p = pj(M, v); if (on(p, 10) && !under(v)) label(o.nick || o.name, p[0] + (o.seg ? 0 : o.d && S.lay.double ? 18 : 12), p[1] + (o.seg ? 0 : 5), sz, col, f, o.seg ? 'center' : 'left'); };
  for (const o of S.marks) lab(o, '#ffb3a7', 17);
  for (const l of S.links) for (const o of l.objs) if (!o.seg) lab(o, '#ffe0d9', 16);
  for (const [o] of bodies) if (S.lay.starNames && !S.marks.has(o)) lab(o, '#ffe9d6', 15);
  if (night > .3) for (const o of MES) if (showM(o) && (S.lay.messier || S.lay.starNames)) lab(o, MCOL(o), 14);
  if (night > .3) { if (S.lay.double || c.fov < 16 && S.lay.starNames) for (const o of DBL) lab(o, DCOL, 14); if (S.lay.starNames) for (const o of ALL) if (o.mag != null && o.mag < (c.fov < 30 ? 4.2 : c.fov < 65 ? 1.9 : 1.3)) lab(o, '#d6e0ff', 14); if (S.lay.conNames && c.fov > 22) for (const o of ALL) if (o.type === '星座' && (o.fov > 26 || c.fov < 60)) lab(o, '#93a5d8', 15); }
  /* 地面 */
  ground(ridge2, mix('#1b1228', bot, .16)); ground(ridge, '#0a0712');
  if (S.lay.compass) for (const [n, a] of [['北', 0], ['東北', 45], ['東', 90], ['東南', 135], ['南', 180], ['西南', 225], ['西', 270], ['西北', 315]]) { const p = pj(setup.C, fromAltAz(-2.2, a)); if (on(p)) label(n, p[0], Math.min(p[1] + 10, Hh - 10), n.length > 1 ? 14 : 20, '#ff9b8f', 1, 'center'); }
  observer();
}
const WK = '日一二三四五六'; let clockT = '';
function clock() { const d = new Date(S.wall), t = `${S.place.name}\n${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日（${WK[d.getUTCDay()]}）\n${hm(S.wall)}`; if (t !== clockT) { clockT = t; $('clock').replaceChildren(...t.split('\n').flatMap(x => [x, el('br')])); } }
const hm = w => { const d = new Date(w), h = d.getUTCHours(), p = h < 5 ? '凌晨' : h < 11 ? '早上' : h < 13 ? '中午' : h < 17 ? '下午' : h < 19 ? '傍晚' : '晚上'; return `${p} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

/* ---------- 動畫迴圈 ---------- */
let speed = 1, tw = null, playing = false, dirty = 1, last = 0, clk = 0, prevNow = 0;
class Stop extends Error {}
const tween = (sec, fn, motion) => new Promise((ok, no) => { if (motion && calm) { fn(1); dirty = 1; return ok(); } tw = { t: 0, d: Math.max(.01, sec), fn, ok, no }; });
function advance(dt) { if (!tw || box.open) return; const w = tw; w.t += dt * speed; const t = Math.min(1, w.t / w.d); w.fn(t); dirty = 1; if (t >= 1 && tw === w) { tw = null; w.ok(); } }
function frame(now) { const dt = Math.min(.1, (now - prevNow) / 1000 || 0); prevNow = now; advance(dt); const anim = S.focus && now - S.focus.t < 1300 || S.links.some(l => now - l.t < 1500); if (dirty || anim || (!calm && now - last > 70)) { draw(now); clock(); last = now; dirty = 0; } requestAnimationFrame(frame); }
function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; Hh = r.height; cv.width = W * dpr; cv.height = Hh * dpr; dirty = 1; if (stars.length) draw(performance.now()); }

const liftFor = f => Math.min(26, f * .27);
function look(o, w = S.wall) { const p = altAzAt(o, w); return { az: p.az, alt: Math.max(p.alt, liftFor(o.fov)) }; }
function fly(to) {
  S.track = null; const a = { ...S.cam }, b = { ...a, ...to }; let dz = ((b.az - a.az + 540) % 360) - 180;
  const far = Math.acos(clamp(dot(fromAltAz(a.alt, a.az), fromAltAz(b.alt, b.az)), -1, 1)) / RAD, bump = clamp(far / 90, 0, 1) * Math.max(0, 70 - Math.max(a.fov, b.fov));
  return tween(clamp(1 + far / 70 + Math.abs(Math.log(b.fov / a.fov)) * .5, .8, 3.4), t => { const e = ease(t); Object.assign(S.cam, { az: a.az + dz * e, alt: lerp(a.alt, b.alt, e), fov: Math.exp(lerp(Math.log(a.fov), Math.log(b.fov), e)) + bump * Math.sin(Math.PI * e) }); }, true);
}
async function flow(to) {
  const a = S.wall, h = (to - a) / H, days = Math.abs(h) >= 120 ? Math.trunc((to - a) / D) : 0;
  if (calm && S.lay.trails && !days) for (let i = 1; i < 120; i++) { S.wall = lerp(a, to, i / 120); draw(0); }   // 不播動畫時也要畫出星軌
  await tween(clamp(Math.abs(h) * .9, 1.5, 9), t => { S.wall = t === 1 ? to : days ? a + Math.round(days * ease(t)) * D : lerp(a, to, t < .1 ? t * t * 5 : t > .9 ? 1 - (1 - t) ** 2 * 5 : lerp(.05, .95, (t - .1) / .8)); }, true);
  ev({ k: 'time', h, trails: S.lay.trails, north: Math.cos(S.cam.az * RAD) > .7 });
}

/* ---------- 腳本的主機 ---------- */
let events = [], line = -1; const ev = e => events.push(e);
const nm = o => o.nick || o.name;
function need(o) {
  if (seen(o, S.wall)) return; const p = altAzAt(o, S.wall), at = nextUp(o, S.wall), up = p.alt >= low(o) - .5;
  const why = up ? `現在天還亮著，看不到${nm(o)}。` : p.alt > 0 ? `${nm(o)}現在太靠近地平線，還看不清楚。` : `${nm(o)}現在還躲在地平線下面。`;
  throw new SkyError(at ? `${why}大約${hm(at)} 就看得到了。` : `${why}這天在${S.place.name}整晚都看不到，換個日期或地點試試。`, line, at && { before: `快轉到 ${nm(o)} 升起` });
}
const host = {
  log: ev, visible: o => seen(o, S.wall),
  step(n) { if (!playing) throw new Stop(); line = n.line; hot(line); return tween(.12, () => {}); },
  async place({ place }) { S.place = place; S.track = null; S.focus = null; dirty = 1; card(null); await tween(.7, () => {}); },
  async time({ t }) { const to = resolveTime(t, S.wall, today); S.wall = to; S.focus = null; dirty = 1; await tween(.5, () => {}); },
  async ffto({ t }) { let to = resolveTime(t, S.wall, today); if (!t.day && !t.mo && !t.y) while (to <= S.wall) to += D; await flow(to); },
  shift: ({ h }) => flow(S.wall + h * H),
  async until({ o, up }) {
    const to = up ? nextUp(o, S.wall) : nextDown(o, S.wall);
    if (to == null) throw new SkyError(up ? `接下來 24 小時在${S.place.name}都看不到${nm(o)}，換個日期或地點試試。` : `接下來 24 小時${nm(o)}都不會落下。`, line);
    if (to > S.wall) await flow(to);
  },
  async find(n) { need(n.o); await fly({ ...look(n.o), fov: n.o.seg ? Math.max(48, n.o.fov * 1.25) : 50 }); focus(n.o); await tween(1.4, () => {}); ev(n); },
  async zoom(n) { need(n.o); await fly({ ...look(n.o), fov: n.o.fov }); focus(n.o); await tween(1.8, () => {}); ev(n); },
  async track(n) { need(n.o); await fly({ ...look(n.o), fov: Math.min(S.cam.fov, 60) }); focus(n.o); S.track = n.o; await tween(.6, () => {}); },
  async scale({ by }) { const t = S.track; await fly({ fov: clamp(S.cam.fov * by, 3, 125) }); S.track = t; },
  async wide() { S.focus = null; card(null); await fly({ alt: 42, fov: 105 }); },
  async face({ az, alt }) { S.focus = null; card(null); await fly({ alt, az: az ?? S.cam.az, fov: Math.max(70, S.cam.fov) }); },
  async link({ list }) {
    list.forEach(need); const dots = list.filter(o => !o.seg), u = utOf(S.wall), seg = [...list.filter(o => o.seg).flatMap(o => o.seg), ...(dots.length > 1 ? [dots.map(o => objVec(o, u, S.place))] : [])], pts = seg.flat(), c = mean(pts), r = Math.max(...pts.map(p => Math.acos(clamp(dot(p, c), -1, 1)) / RAD));
    const p = toAltAz(app(skyMatrix(u, S.place.lat, S.place.lon), c)), f = clamp(r * 2.9, 30, 110); await fly({ az: p.az, alt: Math.max(p.alt, liftFor(f)), fov: f }); S.focus = null; card(null);
    S.links.push({ seg, objs: list.flatMap(o => o.members || [o]), t: performance.now() }); await tween(1.8, () => {});
    ev({ k: 'link', pairs: dots.slice(1).map((o, i) => dots[i].name + o.name) });
  },
  async mark({ list }) { list.forEach(o => S.marks.add(o)); dirty = 1; await tween(.6, () => {}); },
  async layer({ l, on }) { S.lay[l] = on; dirty = 1; await tween(.3, () => {}); },
  async say({ text }) { const s = $('say'); s.textContent = text; s.hidden = false; await tween(1.4 + text.length * .17, () => {}); s.hidden = true; },
  wait: ({ n }) => tween(n, () => {})
};
function focus(o) { S.focus = { o, t: performance.now() }; card(o); }
/* 真實照片：資料卡放小張，點開看大張。出處一定跟著照片 */
const credit = ph => { const p = el('p', { className: 'cr' }, '照片：', el('a', { href: ph.url, target: '_blank', rel: 'noopener', textContent: ph.credit })); if (ph.lic) p.append('，', el('a', { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener', textContent: ph.lic })); return p; };
const box = $('photo'); let shown = null;
function photo(o) {
  shown = o; const ph = PHOTOS[o.m], im = el('img', { src: (window.SKY_BASE || '') + ph.src, width: ph.w, height: ph.h, alt: `${o.tag}的照片` }), step = d => photo(MES[(o.m - 1 + d + 110) % 110]);
  const say = el('p', { textContent: `${o.kind}，約 ${far(o.ly)}。${o.note}` });
  im.onerror = () => im.replaceWith(el('p', { textContent: '照片沒有載入，請檢查網路後再試一次。' }));
  $('pic').replaceChildren(im); $('cap').replaceChildren(el('h2', { textContent: o.tag }), say, ...(ph.cap ? [el('p', { textContent: `照片說明：${ph.cap}。` })] : []), credit(ph));
  box.setAttribute('aria-label', '真實照片'); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); if (!box.open) box.showModal();
}
function pair(o) {                        // 雙星的大圖
  const d = o.d, step = i => pair(DBL[(d.n - 1 + i + DBL.length) % DBL.length]), P = t => el('p', { textContent: t }), cv = eyepiece(720, o, true);
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${o.name}在望遠鏡裡的樣子，兩顆星相距 ${d.s} 角秒`);
  $('pic').replaceChildren(cv);
  $('cap').replaceChildren(el('h2', { textContent: `雙星 ${d.n}　${o.name}` }), P(`${d.con}。${d.m[0]} 等和 ${d.m[1]} 等，相距 ${sep(d.s)}，伴星在主星的方位角 ${d.pa} 度${d.y ? `（${d.y} 年測量）` : ''}。`), ...(d.note ? [P(`${d.note}。`)] : []),
    P(`${d.s > 190 ? '眼力好或用雙筒望遠鏡就有機會分開。' : ''}${d.mm ? `望遠鏡設備舉例：口徑 ${d.mm} mm，約 ${d.x} 倍。` : '需要很大的口徑和非常穩定的夜空。'}難易度 ${'★'.repeat(d.v)}${'☆'.repeat(5 - d.v)}。`), el('p', { className: 'cr', textContent: '這是依資料畫的示意圖，每一對都縮放到剛好看得清楚，星點大小和顏色也是示意。北在上，東在左。' }));
  box.setAttribute('aria-label', '雙星在望遠鏡裡的樣子'); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); if (!box.open) box.showModal();
}
const sep = s => `${s} 角秒${s >= 60 ? `（${(s / 60).toFixed(1)} 角分）` : ''}`;
$('shut').onclick = () => box.close();
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') $('prev').click(); if (e.key === 'ArrowRight') $('next').click(); });
const far = ly => ly >= 1e4 ? `${(ly / 1e4).toLocaleString()} 萬光年` : `${ly.toLocaleString()} 光年`;
function card(o, add) {
  const c = $('card'); c.hidden = !o; if (!o) return; const p = altAzAt(o, S.wall), dir = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'][Math.round(p.az / 45) % 8];
  const mg = o.mag ?? o.vm, facts = [(o.kind || o.type) + (o.aka ? `，也叫${/^[A-Za-zα-ω]/.test(o.aka) ? ' ' : ''}${o.aka}` : ''), mg != null && `${mg.toFixed(1)} 等`, o.ly && `約 ${far(o.ly)}`].filter(Boolean).join('，');
  c.replaceChildren(el('h3', { textContent: o.nick ? `${o.nick}（${o.name}）` : o.name }), el('p', { textContent: facts }), ...(o.d ? [el('p', { className: 'dp', textContent: `雙星 ${o.d.n} 號：${o.d.m[0]} 等和 ${o.d.m[1]} 等，相距 ${sep(o.d.s)}` })] : []), ...(o.note || o.d?.note ? [el('p', { textContent: o.note || o.d.note })] : []), el('p', { textContent: p.alt > 0 ? `在${dir}方，高度 ${Math.round(p.alt)} 度` : '目前在地平線下' }));
  const ph = o.m && PHOTOS[o.m]; c.classList.toggle('ph', !!(ph || o.d)); if (o.d) { const b = el('button', { className: 'pic', onclick: () => pair(o) }, eyepiece(540, o), el('span', { textContent: '看大圖' })); b.setAttribute('aria-label', `看${o.name}在望遠鏡裡的樣子`); c.prepend(b); }
  if (ph) { const b = el('button', { className: 'pic', onclick: () => photo(o) }, el('img', { src: (window.SKY_BASE || '') + ph.src, alt: '', onerror: () => { b.remove(); cr.remove(); } }), el('span', { textContent: '看大圖' })), cr = credit(ph); b.setAttribute('aria-label', `看${o.tag}的大張照片`); c.prepend(b); c.append(cr); }
  if (add) c.append(el('button', { textContent: '加進腳本', onclick: () => { addName(o.m || o.type === '雙星' ? '放大' : '找', o.name); c.hidden = true; } }));
}

/* ---------- 編輯器 ---------- */
const code = $('code'), KEY = 'stargazing-lang-v1'; let store = { cur: 'winter', drafts: {}, done: [] }, tab = 'ex', bad = new Map(), hotLine = -1;
const MINE = { id: 'mine', name: '我的節目', about: '從空白開始，寫一個自己的星象館節目。', code: '地點 台北\n今晚 9 點\n說「歡迎來到我的星象館。」\n' };
const BOOK = Object.fromEntries([...EXAMPLES, ...MISSIONS, MINE].map(x => [x.id, x])), cur = () => BOOK[store.cur];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const names = [...OBJ.keys(), ...Object.keys(PLACES), '它', '雙星'].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const TOK = new RegExp(`(「[^」]*」?|"[^"]*"?)|(${VERBS.slice().sort((a, b) => b.length - a.length).join('|')}|升起|落下|看得到|看不到|叫做)|(${names.join('|')})|([\\d零一二兩三四五六七八九十百半]+)`, 'g');
function paint() {
  $('hl').innerHTML = code.value.split('\n').map((l, i) => `<span class="ln${i === hotLine ? ' on' : ''}${bad.has(i) ? ' bad' : ''}">${/^\s*(#|＃|\/\/)/.test(l) ? `<i class="c" style="font-style:normal">${esc(l)}</i>` : esc(l).replace(TOK, (m, q, v, n) => `<b class="${q ? 'q' : v ? 'v' : n ? 'n' : 'd'}" style="font-weight:inherit">${m}</b>`) || ' '}</span>`).join('');
}
function hot(i) { if (i === hotLine) return; hotLine = i; paint(); if (i >= 0) { const e = $('ed'), y = i * 30; if (y < e.scrollTop || y > e.scrollTop + e.clientHeight - 60) e.scrollTop = Math.max(0, y - 60); } }
function msg(t, cls = '', ...btn) { const m = $('msg'); m.className = cls; m.replaceChildren(el('span', { textContent: t }), ...btn); }
function put(text, a, b, sel) { code.focus({ preventScroll: true }); code.setSelectionRange(a, b); let ok = false; if (document.activeElement === code) try { ok = document.execCommand('insertText', false, text); } catch {} if (!ok) { code.setRangeText(text, a, b, 'end'); changed(); } if (sel != null) code.setSelectionRange(sel, sel); }
const lineAt = i => { const l = code.value.split('\n'); let s = 0; for (let k = 0; k < i; k++) s += l[k].length + 1; return [s, l[i] || '']; };
function insert(t) { const at = code.selectionStart, v = code.value, s = v.lastIndexOf('\n', at - 1) + 1, e0 = v.indexOf('\n', at), e = e0 < 0 ? v.length : e0, l = v.slice(s, e), ind = l.match(/^\s*/)[0] + (/[：:]\s*$/.test(l) ? '  ' : ''); t = t.split('\n').map(x => ind + x).join('\n'); if (l.trim()) put('\n' + t, e, e); else put(t, s, e); }
/* 游標那行如果是還沒寫完的指令，名字直接接上去；標出和連線可以一直加 */
function addName(v, name) {
  const at = code.selectionStart, t = code.value, s = t.lastIndexOf('\n', at - 1) + 1, e0 = t.indexOf('\n', at), e = e0 < 0 ? t.length : e0, l = t.slice(s, e).trimEnd(), w = l.trim();
  const add = NAMED.test(w) ? ' ' + name : /^(標出|連線)[\s　]*[^，。]+$/.test(w) ? (w.endsWith('、') ? '' : '、') + name : '';
  if (add) put(l + add, s, e); else insert(`${v} ${name}`); return add ? name : `${v} ${name}`;
}
function fixBtn(e) {
  if (!e.fix) return []; const f = e.fix;
  if (f.pick) return [el('button', { textContent: '星星名冊', onclick() { const [s, l] = lineAt(e.line); code.setSelectionRange(s + l.length, s + l.length); pick(); } })];
  return [el('button', { textContent: f.before ? '幫我加上' : f.append ? '補上「：」' : `改成「${f.to.replace(/^找 /, '找 ')}」`, onclick() { const [s, l] = lineAt(e.line); if (f.before) put(l.match(/^\s*/)[0] + f.before + '\n', s, s); else if (f.append) put(f.append, s + l.trimEnd().length, s + l.length); else { const i = l.replace(/臺/g, '台').indexOf(f.from); if (i >= 0) put(f.to, s + i, s + i + f.from.length); } } })];
}
function lint() { const r = parse(code.value); bad = new Map(r.errors.map(e => [e.line, e])); paint(); const e = r.errors[0]; if (e) msg(`第 ${e.line + 1} 行：${e.message}`, 'err', ...fixBtn(e)); else msg('按「播放節目」看星空照著腳本動。'); return r; }
let lt; function changed() { store.drafts[store.cur] = code.value; save(); bad = new Map(); hotLine = -1; paint(); clearTimeout(lt); lt = setTimeout(() => { if (!playing) lint(); }, 450); }
code.addEventListener('input', () => { if (playing) halt(); changed(); });
code.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); play(); }
  else if (e.key === 'Enter' && !e.isComposing) { const a = code.selectionStart, l = code.value.slice(code.value.lastIndexOf('\n', a - 1) + 1, a), ind = l.match(/^\s*/)[0] + (/[：:]\s*$/.test(l) ? '  ' : ''); if (ind) { e.preventDefault(); put('\n' + ind, a, code.selectionEnd); } }
});

/* ---------- 播放 ---------- */
let runId = 0;
function halt() { runId++; playing = false; if (tw) { const w = tw; tw = null; w.no(new Stop()); } $('say').hidden = true; $('go').textContent = '播放節目'; hot(-1); }
function fresh() { const b = cur(); today = b.date ? Date.UTC(b.date[0], b.date[1] - 1, b.date[2]) : realToday(); Object.assign(S, { place: PLACES.台北, wall: today + 20 * H, links: [], marks: new Set(), focus: null, track: null, lay: { ...LAY }, cam: { az: 150, alt: 38, fov: 80 } }); card(null); dirty = 1; }
async function play() {
  if (playing) { halt(); return msg('節目停下來了。'); }
  clearTimeout(lt); const r = lint(); if (r.errors.length) return; if (!r.prog.length) return msg('腳本還是空的，先寫一句「找 月亮」吧。');
  fresh(); events = []; playing = true; const id = ++runId, show = cur(); $('go').textContent = '停止'; msg('播放中…');
  if (innerWidth < 900) cv.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  try { await run(r.prog, host); if (id !== runId) return; halt(); finish(show); }
  catch (e) { if (e instanceof Stop || id !== runId) return; halt(); if (!(e instanceof SkyError)) { console.error(e); return msg('節目意外中斷了，請再播放一次。', 'err'); } bad.set(e.line, e); paint(); msg(`第 ${e.line + 1} 行：${e.message}`, 'err', ...fixBtn(e)); }
}
/* 放在 quantastro.org 時，過關紀錄另存一份給帳號用（每關一顆星） */
function stars10() { if (!window.QA) return; try { localStorage.setItem('stargaze-stars', JSON.stringify(Object.fromEntries(store.done.map(id => [id, 1])))); } catch {} }
function finish(b) {
  if (!b.ok) return msg('節目播完了。拖曳星空可以自己逛，點星星看名字。');
  if (!b.ok(events)) return msg('節目播完了，但任務還沒達成。再看一次任務說明，或打開提示。', 'err');
  if (!store.done.includes(b.id)) store.done.push(b.id); save(); stars10(); shelf();
  const nx = MISSIONS[MISSIONS.indexOf(b) + 1], all = MISSIONS.every(m => store.done.includes(m.id));
  msg(all ? `${MISSIONS.length} 關全部完成，你是合格的星象館導演了！` : `過關！「${b.name}」完成。`, 'win', ...(nx ? [el('button', { className: 'main', textContent: '下一關', onclick: () => open(nx.id) })] : []));
}

/* ---------- 節目單 ---------- */
function open(id) { if (playing) halt(); store.cur = id; tab = id === 'mine' ? 'mine' : id[0] === 'm' ? 'mi' : 'ex'; code.value = store.drafts[id] ?? cur().code; code.setSelectionRange(code.value.length, code.value.length); save(); shelf(); fresh(); $('ed').scrollTop = 0; lint(); }
function shelf() {
  $('tabs').replaceChildren(...[['ex', '看範例', 'winter'], ['mi', '闖關', MISSIONS.find(m => !store.done.includes(m.id))?.id || 'm1'], ['mine', '自己寫', 'mine']].map(([k, t, to]) => { const b = el('button', { textContent: k === 'mi' ? `闖關 ${store.done.length}/${MISSIONS.length}` : t, onclick: () => tab !== k && open(to) }); b.setAttribute('aria-pressed', tab === k); return b; }));
  const L = tab === 'ex' ? EXAMPLES : tab === 'mi' ? MISSIONS : []; $('shows').hidden = !L.length;
  $('shows').replaceChildren(...L.map((x, i) => { const b = el('button', { textContent: tab === 'mi' ? `${store.done.includes(x.id) ? '✓' : i + 1} ${x.name}` : x.name, onclick: () => open(x.id) }); b.setAttribute('aria-pressed', x.id === store.cur); return b; }));
  const a = $('shows').querySelector('[aria-pressed=true]'); if (a) $('shows').scrollLeft = a.offsetLeft - $('shows').offsetLeft - 60;
  const b = cur(), box = $('brief');
  if (!b.goal) return box.replaceChildren(el('p', { textContent: b.about }));
  const hint = el('p', { id: 'hint', hidden: true, textContent: b.hint, style: 'white-space:pre-line' });
  box.replaceChildren(el('h2', { textContent: b.goal }), el('p', { textContent: `任務裡的「今晚」是 ${b.date[0]} 年 ${b.date[1]} 月 ${b.date[2]} 日。` }), hint, el('div', { className: 'row' }, el('button', { textContent: '提示', onclick: () => { hint.hidden = !hint.hidden; } }), el('button', { textContent: '看解答', onclick: () => { hint.textContent = b.ans; hint.hidden = false; } })));
}
$('go').onclick = play;
$('speed').onclick = () => { speed = { 1: 2, 2: 4, 4: 1 }[speed]; $('speed').textContent = `速度 ${speed}×`; };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(code.value); msg('腳本複製好了。'); } catch { code.focus(); code.select(); msg('請按 Ctrl+C（Mac 是 ⌘C）複製選取的腳本。'); } };
$('reset').onclick = () => { if (playing) halt(); const old = code.value; code.value = cur().code; changed(); fresh(); msg('回到原本的腳本了。', '', el('button', { textContent: '復原', onclick: () => { code.value = old; changed(); } })); clearTimeout(lt); };
$('keys').replaceChildren(...['找 ', '放大 ', '說「」', '等 2 秒', '快轉 2 小時', '面向 南方', '連線 ', '標出 ', '看全天', '今晚 9 點', '地點 '].map(t => el('button', { textContent: t.trim(), onclick: () => { insert(t); if (t === '說「」') { const a = code.selectionStart - 1; code.setSelectionRange(a, a); } } })));
$('ref').replaceChildren(...REF.map(([c, d]) => el('button', { onclick: () => { insert(c); msg('加進腳本了。'); } }, el('code', { textContent: c }), d)));
function cat() { const q = $('q').value.trim(), hit = o => !q || [...OBJ].some(([k, v]) => v === o && k.toLowerCase().includes(q.toLowerCase())); let any = 0;
  $('cat').replaceChildren(...[['太陽系', o => o.body], ['星群與深空天體', o => /星群|深空/.test(o.type)], ['梅西爾天體 M1 到 M110', o => o.m], [`雙星 1 到 ${DBL.length} 號`, o => o.d], ['亮星', o => o.mag != null], ['88 個星座', o => o.type === '星座']].flatMap(([t, f]) => { const l = ALL.filter(o => f(o) && (hit(o) || o.kind?.includes(q) || o.d && t[0] === '雙' && o.d.con.includes(q))); if (t[0] === '雙') l.sort((a, b) => a.d.n - b.d.n); any += l.length; return l.length ? [el('h3', { textContent: t }), el('div', { className: 'chips' }, ...l.map(o => el('button', { textContent: t[0] === '雙' ? `${o.d.n} ${o.name}` : o.tag || o.name, onclick: () => { msg(`加上「${addName(o.m || t[0] === '雙' ? '放大' : '找', o.name)}」了。`); } })))] : []; }));
  if (!any) $('cat').append(el('p', { textContent: '名冊裡沒有這個名字。' })); }
$('q').oninput = cat;
/* 名冊也能在編輯區直接打開：同一份名冊搬進視窗，關掉再放回頁面下方 */
const pk = $('pick'), home = $('q').parentNode;
const curLine = () => { const at = code.selectionStart, t = code.value; return t.slice(t.lastIndexOf('\n', at - 1) + 1).split('\n')[0].trim(); };
const pickNow = () => { $('pickline').textContent = curLine() ? `目前這一行：${curLine()}` : '點一個名字，就會加進腳本。'; };
function pick() { if (playing) halt(); $('pickbox').append($('q'), $('cat')); pickNow(); pk.showModal(); pk.scrollTop = 0; }
pk.addEventListener('close', () => { home.append($('q'), $('cat')); code.focus({ preventScroll: true }); });
pk.addEventListener('click', e => { if (e.target === pk) pk.close(); else if (e.target.closest('#cat button')) pickNow(); });
$('pickshut').onclick = () => pk.close();
$('book').onclick = pick;

/* ---------- 用手逛星空 ---------- */
const ptr = new Map(); let moved = 0, pinch = 0; const free = () => !playing;
cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (!free()) return;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) S.cam.fov = clamp(S.cam.fov * pinch / d, 3, 130); pinch = d; }
  else { S.track = null; S.cam.az -= dx / K / RAD / Math.max(.25, Math.cos(S.cam.alt * RAD)); S.cam.alt = clamp(S.cam.alt + dy / K / RAD, 4, 89); } dirty = 1;
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { ptr.delete(e.pointerId); pinch = 0; if (t === 'pointerup' && moved < 8 && free()) tap(e); });
cv.addEventListener('wheel', e => { if (!free() || !(e.ctrlKey || document.activeElement === cv)) return; e.preventDefault(); S.cam.fov = clamp(S.cam.fov * Math.exp(e.deltaY * .0012), 3, 130); dirty = 1; }, { passive: false });
cv.addEventListener('keydown', e => { const s = S.cam.fov / 12, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (!free()) return; if (m) { S.cam.az += m[0]; S.cam.alt += m[1]; } else if (e.key === '+' || e.key === '=') S.cam.fov *= .85; else if (e.key === '-') S.cam.fov /= .85; else return; e.preventDefault(); S.track = null; dirty = 1; });
function tap(e) {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, u = utOf(S.wall); let best = null, bd = 26;
  for (const o of ALL) { if (o.type === '星群' || o.type === '星座' || o.m && !showM(o) || o.type === '雙星' && !showD(o)) continue; const v = objVec(o, u, S.place), p = dot(HM[2], v) > 0 && pj(M, v); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = o; } }
  if (!best) { bd = 40; for (const o of ALL) if (o.type === '星座' && dot(HM[2], o.vec) > 0) { const p = pj(M, o.vec); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = o; } } }
  if (best) { focus(best); card(best, true); } else { S.focus = null; card(null); } dirty = 1;
}

/* ---------- 開場 ---------- */
async function start(d) {
  try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} if (d && d.cur) Object.assign(store, d); if (!BOOK[store.cur]) store.cur = 'winter';
  if (window.QA) try { store.done = [...new Set([...store.done, ...Object.keys(JSON.parse(localStorage.getItem('stargaze-stars') || '{}')).filter(id => BOOK[id])])]; } catch {}
  cat(); open(store.cur); new ResizeObserver(size).observe(cv); size();
  try { const r = await fetch((window.SKY_BASE || '') + 'stars.json'); if (!r.ok) throw r.status; stars = (await r.json()).map(([a, de, m, b], i) => ({ v: vec(a, de), m, c: tint(b), p: i * 2.4 })); $('load').hidden = true; }
  catch { $('load').textContent = '星表沒有載入，請重新整理頁面。'; }
  if (cur().id === 'winter' && !playing) { S.wall = Date.UTC(new Date(today).getUTCFullYear(), 11, 20, 22); S.cam = { az: 128, alt: 36, fov: 82 }; }
  requestAnimationFrame(frame);
}
const hotApi = window.claude?.hot; hotApi?.snapshot?.(() => store); hotApi?.ready ? hotApi.ready(start) : start(hotApi?.data);
}
