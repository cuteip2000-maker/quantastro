/* 觀星語：把中文腳本變成一步一步的指令。
   parse(文字)  → { prog, errors }
   run(prog, 主機) 會依序呼叫主機的 async 方法（找、放大、快轉…）。 */
const PLACES = {};
`台北 25.04 121.56|基隆 25.13 121.74|桃園 24.99 121.31|新竹 24.8 120.97|台中 24.15 120.67|合歡山 24.14 121.28|日月潭 23.86 120.92|彰化 24.08 120.54|嘉義 23.48 120.45|阿里山 23.51 120.8|玉山 23.47 120.96|台南 22.99 120.21|高雄 22.63 120.3|墾丁 21.95 120.8|宜蘭 24.75 121.75|花蓮 23.98 121.6|台東 22.76 121.14|蘭嶼 22.05 121.55|澎湖 23.57 119.58|金門 24.43 118.32|馬祖 26.16 119.95`.split('|').forEach(s => { const [n, a, o] = s.split(' '); PLACES[n] = { name: n, lat: +a, lon: +o, tz: 'Asia/Taipei' }; });
`東京 35.68 139.69 Asia/Tokyo|首爾 37.57 126.98 Asia/Seoul|香港 22.32 114.17 Asia/Hong_Kong|新加坡 1.35 103.82 Asia/Singapore|雪梨 -33.87 151.21 Australia/Sydney|奧克蘭 -36.85 174.76 Pacific/Auckland|倫敦 51.51 -0.13 Europe/London|巴黎 48.86 2.35 Europe/Paris|開羅 30.04 31.24 Africa/Cairo|奈洛比 -1.29 36.82 Africa/Nairobi|紐約 40.71 -74.01 America/New_York|洛杉磯 34.05 -118.24 America/Los_Angeles|夏威夷 19.82 -155.47 Pacific/Honolulu|智利 -24.63 -70.4 America/Santiago|北極 89.9 0 UTC|南極 -89.9 0 UTC`.split('|').forEach(s => { const [n, a, o, z] = s.split(' '); PLACES[n] = { name: n, lat: +a, lon: +o, tz: z }; });

const DIRS = { 正北: 0, 北: 0, 東北: 45, 正東: 90, 東: 90, 東南: 135, 正南: 180, 南: 180, 西南: 225, 正西: 270, 西: 270, 西北: 315 };
const LAYERS = { 星座線: 'lines', 連線: 'lines', 星座名: 'conNames', 星座名稱: 'conNames', 星名: 'starNames', 銀河: 'milky', 星軌: 'trails', 方位: 'compass', 梅西爾: 'messier', 梅西爾天體: 'messier', 梅西爾星表: 'messier', 雙星: 'double', 雙星目錄: 'double' };

/* ---- 天體名冊 ---- */
const OBJ = new Map(), ALL = [];
const reg = (o, alias = []) => { ALL.push(o); for (const n of [o.name, ...alias]) if (!OBJ.has(n)) OBJ.set(n, o); return o; };
const mean = a => norm(a.reduce((s, v) => s.map((x, i) => x + v[i]), [0, 0, 0]));
const byHip = {};
for (const [n, ra, de, mag, ly, note, hip] of STAR_NAMES) { const [a, ...b] = n.split('/'); byHip[hip] = reg({ type: '恆星', name: a, vec: vec(ra, de), mag, ly, note, fov: 14 }, b); }
const CON_ALIAS = { 牡羊座: '白羊', 寶瓶座: '水瓶', 摩羯座: '魔羯,山羊', 室女座: '處女', 人馬座: '射手', 仙后座: '', 南十字座: '', 飛魚座: '' };
const CON_NOTE = { 獵戶座: '冬天最好認的星座，中間三顆星排成腰帶', 金牛座: '畢宿五是牛眼，背上還馱著昴宿星團', 大熊座: '北斗七星就在大熊的背和尾巴上', 小熊座: '尾巴尖端就是北極星', 天蠍座: '夏天南方的大勾子，心宿二在正中間', 南十字座: '全天最小的星座，在台灣南部春天能貼著海面看到', 仙后座: '五顆亮星排成 W，也能用來找北極星', 獅子座: '春天的代表，頭部像一個反過來的問號', 人馬座: '往這個方向看過去就是銀河系的中心', 雙子座: '兩顆亮星北河二、北河三是雙胞胎的頭', 天鵝座: '沿著銀河飛的大十字', 天琴座: '小小的平行四邊形，加上明亮的織女星', 天鷹座: '牛郎星和兩旁的小星就在這裡', 大犬座: '獵戶的獵犬，胸口是天狼星', 飛馬座: '秋季四邊形是飛馬的身體' };
for (const [id, name, lines] of CONS) {
  const seg = lines.map(l => { const p = []; for (let i = 0; i < l.length; i += 2) p.push(vec(l[i], l[i + 1])); return p; }), pts = seg.flat(), c = mean(pts);
  const size = Math.max(...pts.map(p => Math.acos(Math.min(1, dot(p, c))) / RAD)), s = name.slice(0, -1);
  reg({ type: '星座', id, name, vec: c, seg, note: CON_NOTE[name] || '', aka: { 牡羊座: '白羊座', 寶瓶座: '水瓶座', 摩羯座: '山羊座', 室女座: '處女座', 人馬座: '射手座' }[name], fov: Math.max(24, Math.min(85, size * 2.7)) }, [s, ...(CON_ALIAS[name] || '').split(',').filter(Boolean).flatMap(x => [x, x + '座'])]);
}
const HIPS = s => s.split(' ').map(h => byHip[h]);
for (const [name, alias, hips, note, loop] of [
  ['北斗七星', '北斗', '54061 53910 58001 59774 62956 65378 67301', '七顆星排成勺子，勺口兩顆連過去就是北極星', 0],
  ['獵戶腰帶', '三連星', '26727 26311 25930', '三顆排成一直線，往左下延長會碰到天狼星', 0],
  ['冬季大三角', '', '32349 37279 27989', '天狼星、南河三、參宿四', 1],
  ['冬季大橢圓', '冬季六邊形', '32349 24436 21421 24608 37826 37279', '六顆一等星圍成的大圈圈', 1],
  ['春季大三角', '', '69673 65474 57632', '大角星、角宿一、五帝座一', 1],
  ['夏季大三角', '', '91262 97649 102098', '織女星、牛郎星、天津四', 1],
  ['秋季四邊形', '飛馬四邊形', '113963 113881 677 1067', '飛馬座的大方塊', 1],
  ['南斗六星', '南斗', '89341 90496 92041 92855 93864 93506', '人馬座裡的小勺子', 0]
]) { const v = HIPS(hips), pts = v.map(o => o.vec), c = mean(pts); reg({ type: '星群', name, vec: c, seg: [loop ? [...pts, pts[0]] : pts], members: v, note, fov: Math.max(16, Math.max(...pts.map(p => Math.acos(dot(p, c)) / RAD)) * 2.8) }, alias ? [alias] : []); }
for (const [name, alias, ra, de, note, fov, look] of [
  ['銀河中心', '銀心', 266.42, -29.01, '銀河系的中心，藏著一顆超大質量黑洞，距離約 2 萬 6 千光年', 45, '']
]) reg({ type: '深空天體', name, vec: vec(ra, de), note, fov, look }, alias.split(','));
/* 梅西爾天體：有名字的可以叫名字，全部都能叫編號 */
const CON_NAME = Object.fromEntries(CONS.map(c => [c[0], c[1]])), MES = [];
const M_ALIAS = { 31: '仙女座大星系,仙女星系', 42: '獵戶大星雲', 44: '鬼星團', 45: '七姊妹,昴星團', 57: '戒指星雲', 104: '闊邊帽星系' };
for (const [n, ra, de, vm, kind, look, a, b, pa, ly, con, nick, note] of MESSIER) {
  const [first, ...more] = nick.split(',').filter(Boolean), named = [31, 42, 44, 45].includes(n), code = 'M' + n;
  const tool = vm < 4.6 ? '夠暗的地方肉眼就看得到' : vm < 7 ? '用雙筒望遠鏡就有機會看到' : '要用天文望遠鏡看';
  MES.push(reg({ type: '梅西爾天體', m: n, kind, look, name: named ? first : code, tag: first && !named ? `${code} ${first}` : named ? `${first} ${code}` : code, aka: named ? code : first, vec: vec(ra, de), vm, a, b, pa, ly, note: `${note || `在${CON_NAME[con]}`}。${tool}`, fov: Math.max(5, Math.min(11, Math.max(a / 60 * 3.6, 0))) },
    [code, first, ...more, ...(M_ALIAS[n] || '').split(',')].filter(Boolean)));
}
/* 雙星目錄：名冊裡已經有的亮星直接補上伴星資料，其他的新增。全部都能叫編號「雙星 12」 */
const DBL = [];
for (const [n, hip, name, alias, con, ra, de, m1, m2, s, pa, y, col, ly, mm, x, v, note, more] of DOUBLES) {
  const d = { n, con, m: [m1, m2], s, pa, y, col, mm, x, v, note, more }, al = alias.split(',').filter(Boolean);
  let o = byHip[hip];
  if (o) for (const a of [name, ...al]) { if (!OBJ.has(a)) OBJ.set(a, o); }
  else o = reg({ type: '雙星', name, aka: al[0], vec: vec(ra, de), vm: -2.5 * Math.log10(10 ** (-.4 * m1) + 10 ** (-.4 * m2)), ly, fov: s > 190 ? 3.6 : 6 }, al);
  o.d = d; DBL.push(o);
}
for (const [name, alias, note] of [
  ['太陽', '', '離我們最近的恆星，真的觀測時絕對不能直視'], ['月亮', '月球', '陰晴圓缺依照當天的日期計算'],
  ['水星', '', '總是躲在太陽旁邊，只有清晨或黃昏看得到'], ['金星', '', '除了月亮，夜空裡最亮的天體'], ['火星', '', '紅色的行星，地面上都是氧化鐵'],
  ['木星', '', '最大的行星，用雙筒望遠鏡就能看到四顆大衛星'], ['土星', '', '有一圈漂亮的光環，用小望遠鏡就看得到']
]) reg({ type: name === '太陽' ? '恆星' : name === '月亮' ? '衛星' : '行星', name, body: name, note, fov: name === '月亮' ? 8 : 9 }, alias ? [alias] : []);
const objVec = (o, ut, place) => o.body ? bodyVec(o.body, ut, place) : o.vec;

/* ---- 數字與時間 ---- */
const CN = '零一二三四五六七八九', NUM = '(\\d+(?:\\.\\d+)?|[零一二兩三四五六七八九十百]+)';
function num(s) {
  if (s == null) return null; if (/^\d/.test(s)) return +s;
  let t = 0, d = 0;
  for (const c of s) { if (c === '百') { t += (d || 1) * 100; d = 0; } else if (c === '十') { t += (d || 1) * 10; d = 0; } else d = c === '兩' ? 2 : CN.indexOf(c); }
  return t + d;
}
const TIME = new RegExp(`^(?:(昨天|今天|明天|後天|昨晚|今晚|明晚)的?)?(?:(\\d{4})年)?(?:${NUM}月${NUM}[日號])?(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|半夜|午夜)?(?:${NUM}[點時](?:(半)|${NUM}分?)?整?)?$`);
function parseTime(s) {
  const c = s.match(/^(.*?)(\d{1,2})[:：](\d{2})$/); if (c) s = `${c[1]}${c[2]}點${c[3]}分`;
  const m = s.match(TIME); if (!s || !m) return null;
  const [, day, y, mo, d, part, h, half, mi] = m, t = { day, y: y && +y, mo: num(mo), d: num(d), part, h: num(h), mi: half ? 30 : num(mi) || 0 };
  if (t.mo && (t.mo > 12 || t.mo < 1 || t.d < 1 || t.d > new Date(Date.UTC(t.y || 2024, t.mo, 0)).getUTCDate())) return { bad: '沒有這一天，檢查一下月份和日期。' };
  if (t.h > 24 || t.mi > 59) return { bad: '時間超出範圍了，小時是 0 到 24、分鐘是 0 到 59。' };
  return t;
}
/* cur：節目目前時間；today：今天零點。回傳新的牆鐘時間 */
function resolveTime(t, cur, today) {
  const D = 864e5, H = 36e5, day0 = x => Math.floor(x / D) * D;
  let base = day0(cur), dated = !!(t.day || t.mo);
  if (t.day) base = today + { 昨: -1, 今: 0, 明: 1, 後: 2 }[t.day[0]] * D;
  if (t.mo || t.y) { const c = new Date(t.mo ? today : cur); base = Date.UTC(t.y || c.getUTCFullYear(), (t.mo || c.getUTCMonth() + 1) - 1, t.d || c.getUTCDate()); }
  let h = t.h, p = t.part || (t.day && t.day[1] === '晚' ? '晚上' : '');
  if (h == null) h = { 凌晨: 3, 清晨: 5, 早上: 8, 上午: 10, 中午: 12, 下午: 15, 傍晚: 18, 晚上: 20, 半夜: 24, 午夜: 24 }[p] ?? (cur - day0(cur)) / H;
  else if (/晚上|半夜|午夜/.test(p) || !p) { if (h <= 12) h = h === 12 ? 24 : h >= 5 ? h + 12 : h + (h === 0 || p ? 24 : 0); }
  else if (/下午|傍晚/.test(p) && h < 12) h += 12;
  else if (p === '中午' && h < 3) h += 12;
  else if (p === '凌晨' && h === 12) h = 0;
  let w = base + h * H + t.mi * 6e4;
  if (!dated) { if (h >= 24 && cur - base < 12 * H) w -= D; if (h < 12 && cur - base >= 12 * H) w += D; }
  return w;
}

/* ---- 剖析 ---- */
class SkyError extends Error { constructor(msg, line, fix) { super(msg); this.line = line; this.fix = fix; } }
function dist(a, b) {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = q; } }
  return d[b.length];
}
function nearest(s, list) {
  let best = null, bd = 9; for (const w of list) { const d = dist(s, w) - (w[0] === s[0] ? .3 : 0) - (w.endsWith(s) || w.startsWith(s) ? .6 : 0); if (d < bd) { bd = d; best = w; } }
  return best && bd <= Math.max(1, s.length / 2) && bd < Math.max(s.length, best.length) - .5 ? best : null;
}
const VERBS = ['地點', '時間', '面向', '找', '放大', '縮小', '看全天', '跟著', '連線', '標出', '說', '等', '快轉', '倒轉', '打開', '關掉', '重複', '依序', '如果', '否則', '把'];

/* 只寫了指令、後面還空著時的例子 */
const LONELY = { 找: '找 木星', 標出: '標出 木星、土星', 連線: '連線 天狼星、參宿四', 跟著: '跟著 月亮', 地點: '地點 台北', 時間: '今晚 8 點', 面向: '面向 南方', 快轉: '快轉 2 小時', 倒轉: '倒轉 2 小時', 打開: '打開 銀河', 關掉: '關掉 星座線', 說: '說「大家好」', 把: '把 織女星 叫做 小織' };
const NAMED = /^(找|放大|標出|連線|跟著)$/;

function parse(src, opt = {}) {
  const errors = [], names = new Map(), used = new Set();
  const rows = src.replace(/\r/g, '').split('\n').map((raw, i) => ({ line: i, ind: raw.match(/^[\s　]*/)[0].replace(/\t/g, '  ').replace(/　/g, '  ').length, raw, text: raw.trim() }))
    .filter(r => r.text && !/^(#|＃|\/\/|註[:：])/.test(r.text));
  let p = 0;
  const lookup = (n, line, it) => {
    if (n === '它' || n === '他' || n === '牠') { if (!it) throw new SkyError('「它」只能用在「依序」底下，代表現在輪到的那一個。', line); return { it: true }; }
    n = n.replace(/^(?:梅[西希]爾(?:天體|星表)?第?|[MmＭｍ])(\d+)[號号]?$/, 'M$1');
    if (/^M\d+$/.test(n) && !OBJ.has(n)) throw new SkyError('梅西爾星表只有 M1 到 M110。', line);
    const dn = n.match(/^雙星第?(\d+)[號号]?$/); if (dn) { if (DBL[dn[1] - 1]) return DBL[dn[1] - 1]; throw new SkyError(`雙星目錄只有 1 到 ${DBL.length} 號。`, line); }
    if (n === '雙星') throw new SkyError(`雙星目錄有 ${DBL.length} 對，請寫名字或編號，例如「雙星 12」。`, line);
    if (/[a-z]/i.test(n) && !names.has(n) && !OBJ.has(n)) n = [...OBJ.keys()].find(k => k.toLowerCase() === n.toLowerCase()) || n;
    const o = names.get(n) || OBJ.get(n) || OBJ.get(n.replace(/^(行星|星座|恆星)/, ''));
    if (o) return o;
    if (!n) throw new SkyError('這裡少了天體的名字。', line);
    const g = nearest(n, [...names.keys(), ...OBJ.keys()]);
    throw new SkyError(g ? `不認識「${n}」，你是不是要寫「${g}」？` : `星星名冊裡沒有「${n}」。可以到「星星名冊」查。`, line, !g ? { pick: true } : { from: n, to: g });
  };
  const list = (s, line, it) => s.split(/[、,]|和|跟|與/).filter(Boolean).flatMap(n => /^梅[西希]爾(天體|星表)?$/.test(n) ? MES : /^雙星(目錄)?$/.test(n) ? DBL : lookup(n, line, it));
  function split(text) {              // 逗號、句號、分號切句，「」裡不切
    const out = []; let b = '', q = 0;
    for (const c of text) { if ('「『“'.includes(c)) q++; if ('」』”'.includes(c)) q = Math.max(0, q - 1); if (!q && '，。；;！!'.includes(c)) { out.push(b); b = ''; } else b += c; }
    out.push(b); return out.map(x => x.trim()).filter(Boolean);
  }
  const squeeze = s => s.replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"|[\s　]+/g, m => /^\s|^　/.test(m) ? '' : m).replace(/臺/g, '台').replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248));
  function block(ind, it) {
    const out = [];
    while (p < rows.length && rows[p].ind >= ind) {
      const r = rows[p];
      if (r.ind > ind) { errors.push(new SkyError('這行多縮排了。只有「：」後面的內容才要往右縮。', r.line)); p++; continue; }
      p++;
      const qAt = r.text.search(/[「『“"]/), m = r.text.match(/[:：]/);
      const head = /^(重複|依序|如果|否則|不然)/.test(r.text);
      if (head) {
        const at = m && (qAt < 0 || m.index < qAt) ? m.index : -1;
        const h = squeeze(at < 0 ? r.text : r.text.slice(0, at)), rest = at < 0 ? '' : r.text.slice(at + 1).trim();
        let node = null, inner = it;
        try {
          if (at < 0) throw new SkyError('這行最後要加上「：」，下一行再往右縮排。', r.line, { append: '：' });
          node = control(h, r.line, it, out); inner = it || node.k === 'each';
        } catch (e) { if (!(e instanceof SkyError)) throw e; errors.push(e); inner = true; }
        const body = [];
        if (rest) body.push(...stmts(rest, r.line, inner));
        if (p < rows.length && rows[p].ind > ind) body.push(...block(rows[p].ind, inner));
        if (node) { if (!body.length) errors.push(new SkyError('「：」後面還沒有內容。在下一行往右縮兩格，寫要做的事。', r.line)); if (node.k === 'else') node.to.no = body; else { node.body = body; out.push(node); } }
      } else out.push(...stmts(r.text, r.line, it));
    }
    return out;
  }
  function control(h, line, it, out) {
    let m; used.add(h.slice(0, 2));
    if ((m = h.match(new RegExp(`^重複${NUM}[次遍]$`)))) { const n = num(m[1]); if (n < 1 || n > 50) throw new SkyError('重複的次數要在 1 到 50 之間。', line); return { k: 'loop', n, line }; }
    if (h.startsWith('重複')) throw new SkyError('重複要寫次數，例如「重複 3 次：」。', line);
    if (h.startsWith('依序')) { const l = list(h.slice(2).replace(/^(看|對|拜訪|介紹)/, ''), line, it); if (!l.length) throw new SkyError('依序後面要列出名字，用「、」隔開。', line); return { k: 'each', list: l, line }; }
    if (/^(否則|不然)$/.test(h)) { const to = out[out.length - 1]; if (!to || to.k !== 'if' || to.no) throw new SkyError('「否則」前面要先有一個對齊的「如果」。', line); return { k: 'else', to, line }; }
    if ((m = h.match(/^如果(.+?)(看得到|看不到|在天上|不在天上|出現|沒出現)$/))) return { k: 'if', o: lookup(m[1], line, it), neg: /不|沒/.test(m[2]), line };
    if (h.startsWith('如果')) throw new SkyError('如果要這樣寫：「如果 木星 看得到：」或「如果 木星 看不到：」。', line);
    throw new SkyError('看不懂這一行。', line);
  }
  function stmts(text, line, it) {
    const out = [];
    for (const s of split(text)) try { const n = stmt(s, line, it); if (n) { n.line = line; out.push(n); } } catch (e) { if (!(e instanceof SkyError)) throw e; errors.push(e); }
    return out;
  }
  function stmt(raw, line, it) {
    const s = squeeze(raw).replace(/[:：]$/, ''); let m, t;
    if (LONELY[s]) throw new SkyError(`「${s}」後面還要接內容，例如「${LONELY[s]}」。${NAMED.test(s) ? '按「星星名冊」挑名字，就會接在後面。' : ''}`, line, NAMED.test(s) && { pick: true });
    if ((m = s.match(/^(?:說|旁白)[:：]?[「『“"]?(.*?)[」』”"]?$/))) { if (!m[1]) throw new SkyError('要說什麼呢？寫成 說「今晚天氣真好」。', line); const q = raw.match(/[「『“"]([^]*?)[」』”"]?$/); return { k: 'say', text: q ? q[1] : m[1] }; }
    if ((m = s.match(/^把(.+?)(?:叫做|叫作|叫|取名為)(.+)$/))) { const o = lookup(m[1], line, false), n = m[2].replace(/[「」『』]/g, ''); if (OBJ.has(n)) throw new SkyError(`「${n}」已經是天上的名字了，換一個暱稱吧。`, line); names.set(n, { ...o, nick: n }); return { k: 'alias' }; }
    if ((m = s.match(/^(?:地點|在|我在|來到|飛到|搬到)[:：是]?(.+)$/)) && !parseTime(m[1])) {
      if (PLACES[m[1]]) return { k: 'place', place: PLACES[m[1]] };
      const c = m[1].match(/^([北南])緯(\d+(?:\.\d+)?)度?([東西])經(\d+(?:\.\d+)?)度?$/);
      if (c && +c[2] < 90 && +c[4] <= 180) { const lon = +c[4] * (c[3] === '西' ? -1 : 1), z = -Math.round(lon / 15); return { k: 'place', place: { name: m[1], lat: Math.min(89.9, +c[2]) * (c[1] === '南' ? -1 : 1), lon, tz: 'Etc/GMT' + (z > 0 ? '+' + z : z < 0 ? z : '') } }; }
      const g = nearest(m[1], Object.keys(PLACES)); throw new SkyError(g ? `不認識「${m[1]}」這個地方，你是不是要寫「${g}」？` : `還不認識「${m[1]}」這個地方。可以改寫成「北緯 24 度 東經 121 度」。`, line, g && { from: m[1], to: g });
    }
    if (PLACES[s]) return { k: 'place', place: PLACES[s] };
    const ts = s.replace(/^(?:時間|到了|到|在)[:：是]?/, '');
    if ((t = parseTime(ts))) { if (t.bad) throw new SkyError(t.bad, line); return { k: 'time', t }; }
    if ((m = s.match(/^(?:面向|面朝|看向|轉向|轉到)(.+?)(?:方|邊)?(?:仰角|抬高)?(?:(\d+)度)?$/)) && m[1].replace(/方$/, '') in DIRS) { const a = m[2] == null ? 32 : +m[2]; if (a > 90) throw new SkyError('仰角最大是 90 度，也就是頭頂正上方。', line); return { k: 'face', az: DIRS[m[1].replace(/方$/, '')], alt: a }; }
    if (/^(面向|面朝|看向|轉向)/.test(s)) throw new SkyError('方向要寫東、西、南、北，或是東南、西北這類，例如「面向 東方」。', line);
    if (/^(抬頭|看頭頂|看天頂)$/.test(s)) return { k: 'face', az: null, alt: 85 };
    if (/^(看全天|回到全天|看全部|還原)$/.test(s)) return { k: 'wide' };
    if ((m = s.match(new RegExp(`^(放大|縮小)(?:${NUM}倍)?$`)))) { const n = num(m[2]) || 2; if (n < 1 || n > 20) throw new SkyError('倍數要在 1 到 20 之間。', line); return { k: 'scale', by: m[1] === '放大' ? 1 / n : n }; }
    if ((m = s.match(/^(?:找到|找出|找|看看|看)(.+)$/))) return { k: 'find', o: lookup(m[1], line, it) };
    if ((m = s.match(/^(?:放大到|放大|靠近)(.+)$/))) return { k: 'zoom', o: lookup(m[1], line, it) };
    if ((m = s.match(/^(?:跟著|跟隨|追蹤)(.+)$/))) return { k: 'track', o: lookup(m[1], line, it) };
    if ((m = s.match(/^(?:連線|連起來|連出|連)[:：]?(.+)$/))) {
      const l = list(m[1], line, it); if (l.length === 1 && !l[0].seg && !l[0].it) throw new SkyError('連線至少要兩顆星，用「、」隔開，例如「連線 天狼星、參宿四」。', line);
      return { k: 'link', list: l };
    }
    if ((m = s.match(/^(?:標出|標示|標記)(.+)$/))) return { k: 'mark', list: list(m[1], line, it) };
    if ((m = s.match(new RegExp(`^(?:等待|等|停)${NUM}?(半)?秒鐘?$`)))) { const n = m[1] ? num(m[1]) : .5; if (n > 30) throw new SkyError('一次最多等 30 秒，不然觀眾會睡著。', line); return { k: 'wait', n }; }
    if ((m = s.match(new RegExp(`^(快轉|倒轉)(?:(半)|${NUM})個?(半)?(小時|分鐘|天|日|個月|月|年)(半)?$`)))) {
      const n = (m[2] ? .5 : num(m[3])) + (m[4] || m[6] ? .5 : 0), u = { 小時: 1, 分鐘: 1 / 60, 天: 24, 日: 24, 個月: 720, 月: 720, 年: 8766 }[m[5]];
      if (n * u > 8766 * 20) throw new SkyError('一次最多快轉 20 年。', line);
      return { k: 'shift', h: n * u * (m[1] === '快轉' ? 1 : -1) };
    }
    if ((m = s.match(/^快轉到(.+?)(升起|出現|落下|下山)$/))) return { k: 'until', o: lookup(m[1], line, it), up: /升|出/.test(m[2]) };
    if ((m = s.match(/^(?:快轉|倒轉)到(.+)$/)) && (t = parseTime(m[1]))) { if (t.bad) throw new SkyError(t.bad, line); return { k: 'ffto', t }; }
    if (/^(快轉|倒轉)/.test(s)) throw new SkyError('快轉可以寫「快轉 3 小時」、「快轉到 凌晨 3 點」或「快轉到 獅子座 升起」。', line);
    if ((m = s.match(/^(打開|開啟|顯示|關掉|關閉|隱藏)(.+)$/))) {
      const l = LAYERS[m[2].replace('希', '西')]; if (l) return { k: 'layer', l, on: /打開|開啟|顯示/.test(m[1]) };
      const g = nearest(m[2], Object.keys(LAYERS)); throw new SkyError(`「${m[2]}」不能開關。可以用的有：星座線、星座名、星名、銀河、梅西爾、雙星、星軌、方位。`, line, g && { from: m[2], to: g });
    }
    if (/^等/.test(s)) throw new SkyError('等多久呢？例如「等 3 秒」。', line);
    const w = names.get(s) || OBJ.get(s); if (w) throw new SkyError(`要對「${s}」做什麼呢？前面加上「找」或「放大」。`, line, { from: raw, to: '找 ' + raw });
    const g = nearest(s.slice(0, 2), VERBS);
    throw new SkyError(g && s.slice(0, g.length) !== g ? `看不懂「${raw}」。開頭是不是要寫「${g}」？` : `看不懂「${raw}」。每句話要用指令開頭，例如「找」、「放大」、「說」。`, line);
  }
  const prog = rows.length ? block(rows[0].ind, false) : [];
  while (p < rows.length) { errors.push(new SkyError('這行的縮排和前面對不起來。', rows[p].line)); p++; }
  errors.sort((a, b) => a.line - b.line);
  return { prog, errors };
}

/* ---- 執行 ---- */
async function run(prog, host) {
  let steps = 0;
  async function go(list, it, inEach) {
    for (const n of list) {
      if (++steps > 1500) throw new SkyError('這個節目太長了，先休息一下吧。', n.line);
      await host.step(n);
      const real = o => o.it ? it : o;
      if (n.k === 'loop') { for (let i = 0; i < n.n; i++) await go(n.body, it, inEach); }
      else if (n.k === 'each') { for (const o of n.list) await go(n.body, real(o), true); }
      else if (n.k === 'if') { const yes = host.visible(real(n.o)) !== n.neg; host.log({ k: 'if', yes, hasElse: !!n.no }); await go(yes ? n.body : n.no || [], it, inEach); }
      else if (n.k !== 'alias') await host[n.k]({ ...n, o: n.o && real(n.o), list: n.list && n.list.map(real), viaIt: !!(n.o && n.o.it) });
    }
  }
  await go(prog, null, false);
}
