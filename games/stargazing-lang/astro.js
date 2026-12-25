/* 天文計算：時間、座標、日月行星。所有天體向量都用 J2000 赤道座標。 */
const RAD = Math.PI / 180;
const vec = (ra, de) => [Math.cos(de * RAD) * Math.cos(ra * RAD), Math.cos(de * RAD) * Math.sin(ra * RAD), Math.sin(de * RAD)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const n = Math.hypot(...a); return a.map(x => x / n); };
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const app = (A, v) => A.map(r => dot(r, v));
const turn = A => [0, 1, 2].map(i => A.map(r => r[i]));
const cent = ut => (ut / 864e5 + 2440587.5 - 2451545) / 36525;   // J2000 起算的世紀數

function precess(T) {
  const a = .6406161 * T * RAD, t = .5567530 * T * RAD, [s, c, S, C] = [Math.sin(a), Math.cos(a), Math.sin(t), Math.cos(t)];
  return [[c * C * c - s * s, -s * C * c - c * s, -S * c], [c * C * s + s * c, -s * C * s + c * c, -S * s], [c * S, -s * S, C]];
}
/* 赤道 J2000 → 地平（東、北、天頂） */
function skyMatrix(ut, lat, lon) {
  const T = cent(ut), d = T * 36525;
  const th = (280.46061837 + 360.98564736629 * d + .000387933 * T * T + lon) * RAD;
  const [s, c, sf, cf] = [Math.sin(th), Math.cos(th), Math.sin(lat * RAD), Math.cos(lat * RAD)];
  return mul([[-s, c, 0], [-sf * c, -sf * s, cf], [cf * c, cf * s, sf]], precess(T));
}
const toAltAz = h => ({ alt: Math.asin(Math.max(-1, Math.min(1, h[2]))) / RAD, az: (Math.atan2(h[0], h[1]) / RAD + 360) % 360 });
const fromAltAz = (alt, az) => [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.cos(alt * RAD) * Math.cos(az * RAD), Math.sin(alt * RAD)];

/* JPL 近似軌道根數（1800–2050 年適用） */
const ORB = {
  水星: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 3.7e-7, 1.906e-5, -.00594749, 149472.67411175, .16047689, -.12534081],
  金星: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 3.9e-6, -4.107e-5, -.0007889, 58517.81538729, .00268329, -.27769418],
  地球: [1.00000261, .01671123, -1.531e-5, 100.46457166, 102.93768193, 0, 5.62e-6, -4.392e-5, -.01294668, 35999.37244981, .32327364, 0],
  火星: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 1.847e-5, 7.882e-5, -.00813131, 19140.30268499, .44441088, -.29257343],
  木星: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -1.1607e-4, -1.3253e-4, -.00183714, 3034.74612775, .21252668, .20469106],
  土星: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -5.0991e-4, .00193609, 1222.49362201, -.41897216, -.28867794]
};
const ECL = 23.43928 * RAD;
function helio(name, T) {
  const o = ORB[name], [a, e, i, L, w, n] = [0, 1, 2, 3, 4, 5].map(k => o[k] + o[k + 6] * T);
  const M = ((L - w) % 360) * RAD; let E = M;
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), p = (w - n) * RAD, N = n * RAD, I = i * RAD;
  const [cp, sp, cn, sn, ci, si] = [Math.cos(p), Math.sin(p), Math.cos(N), Math.sin(N), Math.cos(I), Math.sin(I)];
  const X = (cp * cn - sp * sn * ci) * x + (-sp * cn - cp * sn * ci) * y, Y = (cp * sn + sp * cn * ci) * x + (-sp * sn + cp * cn * ci) * y, Z = sp * si * x + cp * si * y;
  return [X, Y * Math.cos(ECL) - Z * Math.sin(ECL), Y * Math.sin(ECL) + Z * Math.cos(ECL)];
}
function moonVec(ut, lat, lon) {
  const T = cent(ut), s = (a, b) => Math.sin((a + b * T) * RAD), c = (a, b) => Math.cos((a + b * T) * RAD);
  const l = (218.32 + 481267.881 * T + 6.29 * s(135, 477198.87) - 1.27 * s(259.3, -413335.36) + .66 * s(235.7, 890534.22) + .21 * s(269.9, 954397.74) - .19 * s(357.5, 35999.05) - .11 * s(186.5, 966404.03)) * RAD;
  const b = (5.13 * s(93.3, 483202.02) + .28 * s(228.2, 960400.89) - .28 * s(318.3, 6003.15) - .17 * s(217.6, -407332.21)) * RAD;
  const r = 1 / Math.sin((.9508 + .0518 * c(135, 477198.87) + .0095 * c(259.3, -413335.36) + .0078 * c(235.7, 890534.22) + .0028 * c(269.9, 954397.74)) * RAD);
  const y = Math.cos(b) * Math.sin(l), z = Math.sin(b), v = [Math.cos(b) * Math.cos(l), y * Math.cos(ECL) - z * Math.sin(ECL), y * Math.sin(ECL) + z * Math.cos(ECL)];
  const th = (280.46061837 + 360.98564736629 * T * 36525 + lon) * RAD, o = [Math.cos(lat * RAD) * Math.cos(th), Math.cos(lat * RAD) * Math.sin(th), Math.sin(lat * RAD)];
  return norm(app(turn(precess(T)), v.map((q, i) => q * r - o[i])));
}
function bodyVec(name, ut, place) {
  if (name === '月亮') return moonVec(ut, place.lat, place.lon);
  const T = cent(ut), e = helio('地球', T);
  if (name === '太陽') return norm(e.map(x => -x));
  return norm(helio(name, T).map((x, i) => x - e[i]));
}

/* 節目用「當地牆上的時鐘」計時（存成假 UTC 毫秒），這裡換成真正的 UT */
const tzFmt = {};
function wallToUt(wall, tz) {
  const f = tzFmt[tz] || (tzFmt[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const off = t => { const p = {}; for (const x of f.formatToParts(t)) p[x.type] = +x.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; };
  const t = wall - off(wall); return wall - off(t);
}
