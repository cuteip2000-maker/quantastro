import * as THREE from 'three';
import { OrbitControls } from '../duck-yard/vendor/OrbitControls.js';
import load from '../duck-yard/vendor/mujoco.js';
import { Park, Mlp, steer, Fetch } from './sim.js?v=dog1';
import { openCamera } from './camera.js?v=dog1';
import { openMic } from './mic.js?v=dog1';

const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const KEY = 'dog-park-stars';
const HOME = [0, -3.2];                                  // 「你」站的地方：撿球會帶回這裡

// ---------- 任務 ----------
const MS = [
  { n: '走到旗子', tip: '用左下角的搖桿（或方向鍵）遙控機器狗，走到草地上的黃色旗子。' },
  { n: '推牠站得穩嗎', tip: '按「👋 推牠」，選「輕」或「中」，點機器狗推 3 下。牠會自己踩穩不跌倒嗎？' },
  { n: '推倒再爬起來', tip: '選「大力」推倒機器狗，看牠換成「爬起來 AI」，自己翻身站好。' },
  { n: '丟球撿回來', tip: '按「⚽ 丟球」再點地面丟球，然後按「🐕 去撿球」，看牠把球推回「你」的位置。' },
  { n: '爬上小樓梯', tip: '把機器狗開到東邊的小樓梯（每階 7 公分），走上平台。' },
  { n: '越過小山坡', tip: '從北邊山坡的西側爬上去，越過山頂，走到東側山腳。' },
  { n: '走過石頭路', tip: '西邊有一片高低不平的石頭路，從南走到北。' },
  { n: '挑戰大樓梯', tip: '東南邊的大樓梯每階 12 公分，是 AI 練習過最難的台階（機器狗的腳大約 30 公分長）。慢慢對準樓梯走上去。' },
];
let stars = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s) && s.length === MS.length) return s; } catch (e) { /* 舊資料 */ } return new Array(MS.length).fill(0); })();
const done = { push: 0, fetch: 0, getup: 0, hand: 0, mic: 0 };

let got = 0;
async function get(url) {
  const r = await fetch(new URL(url, import.meta.url));
  if (!r.ok) throw new Error(`${url} 讀取失敗（${r.status}）`);
  const parts = [], rd = r.body.getReader();
  for (;;) {
    const { done: end, value } = await rd.read();
    if (end) break;
    parts.push(value); got += value.length;
    $('load').textContent = `載入中… ${(got / 1e6).toFixed(1)} MB`;
  }
  return new Blob(parts).arrayBuffer();
}

async function main() {
  const [wasm, metaB, mjb, terr, shape, walk, getup] = await Promise.all(['../duck-yard/vendor/mujoco.wasm', 'data/meta.json', 'data/park.mjb',
    'data/terrain.bin', 'data/go1.bin', 'data/walk.bin', 'data/getup.bin'].map(get));
  $('load').textContent = '準備公園…';
  await new Promise(r => setTimeout(r, 30));
  const meta = JSON.parse(new TextDecoder().decode(metaB));
  const mj = await load({ wasmBinary: new Uint8Array(wasm) });
  const park = new Park(mj, { meta, mjb: new Uint8Array(mjb), walk: new Mlp(walk), getup: new Mlp(getup), terrain: new Uint16Array(terr) });
  run(park, meta, shape);
}

function run(park, meta, shape) {
  const touch = matchMedia('(pointer:coarse)').matches;
  const gl = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  gl.shadowMap.enabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .03, 60);
  scene.background = new THREE.Color(0xbfe0f5);
  scene.fog = new THREE.Fog(0xbfe0f5, 14, 30);
  cam.up.set(0, 0, 1);
  const orbit = new OrbitControls(cam, gl.domElement);
  Object.assign(orbit, { enableDamping: true, maxPolarAngle: 1.45, minDistance: .6, maxDistance: 16, enablePan: false });
  scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x6c8a4a, 1.5).translateZ(1));
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: .5, far: 12 });
  sun.shadow.normalBias = .02;
  scene.add(sun, sun.target);
  const lam = c => new THREE.MeshLambertMaterial({ color: c });

  // ---------- 地形：和 MuJoCo 的高度場同一份資料 ----------
  const { nr, nc, sx, sy } = park.hf;
  const P = meta.places;
  {
    const pos = new Float32Array(nr * nc * 3), col = new Float32Array(nr * nc * 3), idx = [];
    const c = new THREE.Color(), grass = [0x86b868, 0x7dae60, 0x8fbf6c], stone = new THREE.Color(0xb9b3a6), rock = new THREE.Color(0x9c9385), bank = new THREE.Color(0x6f9a52);
    const inR = (x, y, r) => x > r.x[0] && x < r.x[1] && y > r.y[0] && y < r.y[1];
    const inStairs = (x, y, s) => Math.abs(y - s.start[1]) < s.w / 2 && x > s.start[0] && x < s.end[0] - .3;
    for (let r = 0; r < nr; r++) for (let k = 0; k < nc; k++) {
      const i = r * nc + k, x = -sx + 2 * sx * k / (nc - 1), y = -sy + 2 * sy * r / (nr - 1);
      pos.set([x, y, park.hf.H[i] / 65535 * park.hf.z], i * 3);
      if (inStairs(x, y, P.stairs) || inStairs(x, y, P.hard)) c.copy(stone).offsetHSL(0, 0, ((Math.floor(x / .35) & 1) ? .04 : -.02));
      else if (inR(x, y, P.rock)) c.copy(rock).offsetHSL(0, 0, (park.hf.H[i] % 7) / 200 - .015);
      else if (Math.abs(x) > sx - .7 || Math.abs(y) > sy - .7) c.copy(bank);
      else c.setHex(grass[((Math.floor(x * 2) + Math.floor(y * 2)) & 1) + (((x * 7 + y * 3) | 0) % 2 ? 0 : 0)]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    for (let r = 0; r + 1 < nr; r++) for (let k = 0; k + 1 < nc; k++) {
      const a = r * nc + k;
      idx.push(a, a + 1, a + nc + 1, a, a + nc + 1, a + nc);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    var ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    ground.receiveShadow = true;
    scene.add(ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), lam(0x7fae62));
    far.position.z = park.height(0, 0) - .03;
    scene.add(far);
  }
  const H = (x, y) => park.height(x, y);
  // 裝飾：樹、圍籬、旗子、「你」的墊子
  const tree = (x, y, s = 1) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.08 * s, .1 * s, .7 * s, 8).rotateX(Math.PI / 2), lam(0x8a5a35));
    trunk.position.z = .35 * s;
    const top = new THREE.Mesh(new THREE.ConeGeometry(.55 * s, 1.3 * s, 10).rotateX(Math.PI / 2), lam(0x3f8a4a));
    top.position.z = 1.2 * s;
    t.add(trunk, top); t.position.set(x, y, H(x, y)); t.traverse(o => { o.castShadow = true; });
    scene.add(t);
  };
  [[-7.4, 5.4], [-5.6, 5.6], [7.5, 5.3], [7.4, 2.2], [-7.5, -5.4], [-3, -5.6], [1.5, -5.6], [7.6, -2.5], [-7.6, 3]].forEach(([x, y], i) => tree(x, y, .8 + (i % 3) * .2));
  const mat = new THREE.Mesh(new THREE.CircleGeometry(.7, 40), new THREE.MeshLambertMaterial({ color: 0xffd166, transparent: true, opacity: .75, depthWrite: false }));
  mat.position.set(HOME[0], HOME[1], H(...HOME) + .01); scene.add(mat);
  const flag = new THREE.Group();
  {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .9, 8).rotateX(Math.PI / 2), lam(0x555555));
    pole.position.z = .45;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.35, .22).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffc107, side: THREE.DoubleSide }));
    cloth.position.set(.18, 0, .78);
    flag.add(pole, cloth); flag.visible = false; scene.add(flag);
  }
  // ---------- 機器狗外型 ----------
  const dv = new DataView(shape), meshes = [];
  for (let o = 0; o < shape.byteLength;) {
    const nv = dv.getUint32(o, true), nf = dv.getUint32(o + 4, true);
    o += 8;
    const v = new Float32Array(shape.slice(o, o + nv * 12)); o += nv * 12;
    const f = new Uint16Array(shape.slice(o, o + nf * 6)); o += nf * 6;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(v, 3));
    g.setIndex(new THREE.BufferAttribute(f, 1));
    g.computeVertexNormals();
    meshes.push(g);
  }
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: .45, metalness: .5 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x8e949e, roughness: .4, metalness: .6 });
  const bodies = new Map();
  for (const vg of meta.visual) {
    const id = meta.bodies.indexOf(vg.body);
    if (!bodies.has(id)) { const grp = new THREE.Group(); grp.matrixAutoUpdate = false; scene.add(grp); bodies.set(id, grp); }
    const m = new THREE.Mesh(meshes[vg.mesh], /thigh/.test(meta.meshes[vg.mesh]) ? legMat : bodyMat);
    m.position.fromArray(vg.pos);
    m.quaternion.set(vg.quat[1], vg.quat[2], vg.quat[3], vg.quat[0]);
    m.castShadow = true;
    bodies.get(id).add(m);
  }
  const ballBody = meta.bodies.indexOf('ball');
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 16), new THREE.MeshLambertMaterial({ color: 0xff6633 }));
  ball.castShadow = true; scene.add(ball);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(.14, .015, 6, 24), lam(0xffffff)); ball.add(stripe);
  const trunkId = meta.bodies.indexOf('trunk');
  const q = new THREE.Quaternion(), pv = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  function sync() {
    const X = park.xpos, Q = park.xquat;
    for (const [id, grp] of bodies) {
      pv.set(X[id * 3], X[id * 3 + 1], X[id * 3 + 2]);
      q.set(Q[id * 4 + 1], Q[id * 4 + 2], Q[id * 4 + 3], Q[id * 4]);
      grp.matrix.compose(pv, q, one);
    }
    ball.position.set(X[ballBody * 3], X[ballBody * 3 + 1], X[ballBody * 3 + 2]);
    ball.quaternion.set(Q[ballBody * 4 + 1], Q[ballBody * 4 + 2], Q[ballBody * 4 + 3], Q[ballBody * 4]);
    sun.target.position.set(park.x, park.y, park.z);
    sun.position.set(park.x + 2, park.y - 2.5, park.z + 5);
  }

  // ---------- 告示牌 ----------
  const tags = [];
  const sign = (text, p, dz = .5) => { const t = document.createElement('div'); t.className = 'tag'; t.textContent = text; document.body.append(t); tags.push([t, p, dz]); return t; };
  sign('小樓梯 7 公分', [P.stairs.start[0] + .9, P.stairs.start[1]], .6);
  sign('大樓梯 12 公分', [P.hard.start[0] + .9, P.hard.start[1]], .8);
  sign('小山坡', P.hill.top, .4);
  sign('石頭路', [(P.rock.x[0] + P.rock.x[1]) / 2, P.rock.y[1] - .5], .4);
  sign('你', HOME, .15);
  const dogTag = sign('', [0, 0]); dogTag.classList.add('dog');
  const v3 = new THREE.Vector3();
  const place = (el, x, y, z) => {
    v3.set(x, y, z).project(cam);
    el.hidden = v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1;
    el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
  };

  // ---------- 畫面大小 ----------
  function size() {
    gl.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < .8 ? 62 : 45;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();
  cam.position.set(0, -4.2, 2.2); orbit.target.set(0, 0, .3);

  // ---------- 訊息 ----------
  let msgT = 0;
  const say = (t, s = 4) => { $('msg').textContent = t; $('msg').hidden = false; msgT = s; };

  // ---------- 音效（WebAudio 合成，沒有聲音檔） ----------
  let ac = null;
  const sound = { on: false };
  const bark = (pitch = 1) => {
    if (!sound.on) return;
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime;
    for (const [d, f] of [[0, 520], [.17, 470]]) {
      const o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
      o.type = 'square'; o.frequency.setValueAtTime(f * pitch, t + d); o.frequency.exponentialRampToValueAtTime(f * pitch * .55, t + d + .12);
      bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 1.2;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.25, t + d + .01); g.gain.exponentialRampToValueAtTime(.001, t + d + .14);
      o.connect(bp).connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + .16);
    }
  };
  const thud = () => {
    if (!sound.on) return;
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(50, t + .2);
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3);
  };
  $('sound').onclick = () => {
    sound.on = !sound.on; $('sound').setAttribute('aria-pressed', sound.on);
    $('sound').textContent = sound.on ? '🔊 音效' : '🔈 音效';
    if (sound.on) bark();
  };

  // ---------- 操作狀態 ----------
  let tool = 'drive', pushS = 1.4, view = 'follow', drive = [0, 0, 0], keys = new Set(), fetchJob = null, gotoP = null, gotoWhy = '', spinT = 0, backT = 0;
  const setTool = t => {
    tool = t;
    document.querySelectorAll('#tools [data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t));
    $('pushLv').hidden = t !== 'push';
    $('joy').hidden = t !== 'drive';
    if (t === 'push') say('點機器狗推牠一下（從你看過去的方向推）');
    if (t === 'ball') say('點地面，球會掉在那裡');
  };
  document.querySelectorAll('#tools [data-tool]').forEach(b => { b.onclick = () => setTool(b.dataset.tool); });
  document.querySelectorAll('#pushLv button').forEach(b => {
    b.onclick = () => { pushS = +b.dataset.lv; document.querySelectorAll('#pushLv button').forEach(c => c.setAttribute('aria-pressed', c === b)); };
  });
  const stopAuto = () => { fetchJob = null; gotoP = null; spinT = 0; backT = 0; $('fetchBtn').setAttribute('aria-pressed', false); };
  const startFetch = () => {
    fetchJob = new Fetch(park, HOME); gotoP = null; fetched = false;
    $('fetchBtn').setAttribute('aria-pressed', true);
    say('🐕 去撿球！牠會繞到球後面，把球推回「你」那裡');
  };
  $('fetchBtn').onclick = () => { if (fetchJob) { stopAuto(); say('不撿了'); } else startFetch(); };
  const VIEWS = { follow: '🎥 跟著狗', free: '🎥 自由看', eye: '🎥 狗的眼睛' };
  $('view').onclick = () => {
    view = view === 'follow' ? 'free' : view === 'free' ? 'eye' : 'follow';
    $('view').textContent = VIEWS[view];
    orbit.enabled = view !== 'eye';
    if (view !== 'eye') { cam.position.set(park.x - 2.2 * Math.cos(park.yaw), park.y - 2.2 * Math.sin(park.yaw), park.z + 1.2); orbit.target.set(park.x, park.y, park.z); }
  };
  $('fold').onclick = () => { const f = document.body.classList.toggle('fold'); $('fold').textContent = f ? '展開' : '收起'; $('fold').setAttribute('aria-expanded', !f); };

  // 搖桿
  const joy = $('joy'), knob = joy.querySelector('i');
  let joyId = null;
  const joyMove = e => {
    const r = joy.getBoundingClientRect(), R = r.width / 2;
    let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    knob.style.transform = `translate(${dx * R * .6}px,${dy * R * .6}px)`;
    drive = [-dy > 0 ? -dy * 1.3 : -dy * .7, 0, -dx * 1.4];
    if (Math.abs(dx) < .12) drive[2] = 0;
    if (Math.abs(dy) < .12) drive[0] = 0;
  };
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); stopAuto(); joyMove(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; drive = [0, 0, 0]; knob.style.transform = ''; };
  joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'q', 'e'].includes(k)) { keys.add(k); stopAuto(); e.preventDefault(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  const keyCmd = () => {
    const has = (...a) => a.some(k => keys.has(k));
    return [has('arrowup', 'w') ? 1.2 : has('arrowdown', 's') ? -.6 : 0, has('q') ? .4 : has('e') ? -.4 : 0, has('arrowleft', 'a') ? 1.2 : has('arrowright', 'd') ? -1.2 : 0];
  };

  // 點畫面：推牠／丟球
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  gl.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; });
  gl.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10 || performance.now() - down[2] > 450) return;
    tap(e.clientX, e.clientY);
  });
  const doPush = s => {
    const a = Math.atan2(park.y - cam.position.y, park.x - cam.position.x);
    park.push(Math.cos(a), Math.sin(a), s);
    pushes.push({ s, t: park.time, fell: park.falls }); done.push++;
    thud();
    say(s > 2 ? '👋 大力推！' : s > 1 ? '👋 推一下' : '👋 輕輕推');
  };
  function tap(x, y) {
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    if (tool === 'push') {
      v3.set(park.x, park.y, park.z).project(cam);
      const px = (v3.x + 1) / 2 * innerWidth, py = (1 - v3.y) / 2 * innerHeight;
      if (Math.hypot(px - x, py - y) < Math.max(70, 0.12 * innerHeight)) doPush(pushS);
      else say('要點在機器狗身上喔');
    } else if (tool === 'ball') {
      const hit = ray.intersectObject(ground)[0];
      if (hit) throwBall([hit.point.x, hit.point.y]);
    }
  }
  const throwBall = p => {
    p = [clamp(p[0], -sx + 1, sx - 1), clamp(p[1], -sy + 1, sy - 1)];
    park.putBall(p, .6);
    say('⚽ 球丟出去了！按「🐕 去撿球」叫牠撿回來');
  };

  // ---------- 任務進行 ----------
  let cur = -1, mStart = { falls: 0 }, pushes = [], rockStart = null, hillSide = 0, fetched = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const renderMs = () => {
    $('ms').innerHTML = '';
    MS.forEach((m, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.setAttribute('aria-pressed', i === cur);
      b.innerHTML = `<span>${i + 1}. ${m.n}</span><s class="${stars[i] ? '' : 'no'}">${'★'.repeat(stars[i])}${'☆'.repeat(3 - stars[i])}</s>`;
      b.onclick = () => startMission(i);
      li.append(b); $('ms').append(li);
    });
  };
  function startMission(i) {
    cur = i; fetched = false; mStart = { falls: park.falls, getups: park.getups, t: park.time }; pushes = []; rockStart = null; hillSide = 0;
    flag.visible = false;
    if (i === 0) {
      const a = rnd(0, 2 * Math.PI), r = rnd(1.8, 2.6);
      const fx = clamp(park.x + r * Math.cos(a), -1.5, 1.6), fy = clamp(park.y + r * Math.sin(a), -2.4, 1.6);
      flag.position.set(fx, fy, H(fx, fy)); flag.visible = true; setTool('drive');
    }
    if (i === 1 || i === 2) { setTool('push'); const s = i === 1 ? 1.4 : 2.6; pushS = s; document.querySelectorAll('#pushLv button').forEach(c => c.setAttribute('aria-pressed', +c.dataset.lv === s)); }
    if (i === 3) setTool('ball');
    if (i >= 4) setTool('drive');
    renderMs();
    say(MS[i].tip, 8);
  }
  const finish = (i, why) => {
    const f = park.falls - mStart.falls, s = i === 2 ? 3 : f === 0 ? 3 : f === 1 ? 2 : 1;
    stars[i] = Math.max(stars[i], s);
    localStorage.setItem(KEY, JSON.stringify(stars));
    $('winT').textContent = `任務 ${i + 1}：${MS[i].n} 完成！`;
    $('winS').textContent = '★'.repeat(s) + '☆'.repeat(3 - s);
    $('winP').textContent = why + (i !== 2 && f ? `（途中跌倒 ${f} 次）` : '');
    $('win').hidden = false;
    bark(1.1);
    cur = -1; flag.visible = false; renderMs(); record();
  };
  $('winOk').onclick = () => { $('win').hidden = true; };
  const LESSON = {
    0: '機器狗的 AI 每秒看 50 次自己的身體（傾斜、速度、每個關節），再決定 12 個馬達要轉到哪裡。你只告訴牠「往哪走、多快」。',
    1: '被推的時候，AI 會很快往傾倒的方向跨一步，把腳踩到身體下面——就像人被推時會跨步一樣。訓練時電腦一直隨機推牠，牠才學會。',
    2: '跌倒後，網頁換成另一個「爬起來 AI」。它是從各種亂七八糟的倒地姿勢開始練習，一次次試著翻身站好學會的。',
    3: '撿球用的是一般的程式：算出「球後面」的位置走過去，對準你，再往前推。走路的細節還是交給走路 AI。',
    4: '這隻 AI 沒有眼睛！牠看不到樓梯，是腳踢到台階後，靠身體感覺把腳抬高。訓練時牠走過很多樓梯和斜坡。',
    5: '上坡時 AI 會把身體往前壓，下坡時腳步變小、往後坐，讓重心保持在腳的上方。',
    6: '石頭路高低不平，AI 靠每隻腳碰到地的感覺調整，像閉著眼睛走路一樣。',
    7: 'AI 一開始只會走平地。訓練時用「課程」：走得好就換更難的地形，最後才練到 12 公分的台階。牠看不見台階，是腳踢到後靠身體感覺抬高的。要上更高的台階，就要練更多，或是給牠「眼睛」（高度感測器）。',
  };
  function checkMission(dt) {
    if (cur < 0) return;
    const x = park.x, y = park.y, h = park.hrel, okWalk = park.mode === 'walk';
    if (cur === 0 && Math.hypot(flag.position.x - x, flag.position.y - y) < .45 && okWalk) finish(0, LESSON[0]);
    if (cur === 1) {
      const good = pushes.filter(p => park.time - p.t > 2 && p.s <= 1.5 && park.falls === p.fell).length;
      if (pushes.filter(p => p.s <= 1.5).length >= 3 && good >= 3 && pushes.every(p => park.time - p.t > 2)) finish(1, LESSON[1]);
      if (park.falls > mStart.falls && pushes.length) { say('跌倒了！換輕一點，再推 3 下試試', 5); mStart.falls = park.falls; pushes = []; }
    }
    if (cur === 2 && park.getups > mStart.getups && okWalk) finish(2, LESSON[2]);
    if (cur === 3 && fetched) finish(3, LESSON[3]);
    const S = P.stairs, onTop = (s, n) => Math.abs(y - s.start[1]) < s.w / 2 - .1 && x > s.top[0] - .5 && x < s.top[0] + .3 && h > .2 && park.z - H(s.start[0] - .3, s.start[1]) > n * s.step - .02 + .2;
    if (cur === 4 && onTop(S, 5) && okWalk) finish(4, LESSON[4]);
    if (cur === 7 && onTop(P.hard, 4) && okWalk) finish(7, LESSON[7]);
    if (cur === 5) {
      const inHill = y > 2.4 && y < 4.8;
      if (inHill && x < P.hill.start[0] + .3) hillSide = 1;
      if (hillSide === 1 && inHill && Math.abs(x - P.hill.top[0]) < .6) hillSide = 2;
      if (hillSide === 2 && inHill && x > P.hill.end[0] - .2 && okWalk) finish(5, LESSON[5]);
    }
    if (cur === 6) {
      const R = P.rock, inX = x > R.x[0] + .2 && x < R.x[1] - .2;
      if (inX && y < R.y[0] + .3) rockStart = true;
      if (!inX) rockStart = rockStart && y > R.y[0] && y < R.y[1] ? rockStart : null;
      if (rockStart && inX && y > R.y[1] - .5 && okWalk) finish(6, LESSON[6]);
    }
  }

  // ---------- 攝影機手勢 ----------
  const GEST = {
    Open_Palm: '🖐 張開手：狗走到你的手那裡', Closed_Fist: '✊ 握拳：停！', Victory: '✌️ 比 YA：丟球，狗去撿',
    Thumb_Up: '👍 比讚：狗開心轉一圈', Pointing_Up: '☝️ 狗轉頭看你的手',
  };
  const ring = new THREE.Mesh(new THREE.RingGeometry(.12, .17, 32), new THREE.MeshBasicMaterial({ color: 0x16203f, transparent: true, opacity: .85, depthWrite: false }));
  ring.visible = false; scene.add(ring);
  let camOn = null, hand = null, gest = '', gestT = 0, cool = {};
  const used = new Set();
  const hctx = $('camOver').getContext('2d');
  const ready = (k, t) => { const n = performance.now(); if ((cool[k] || 0) > n) return false; cool[k] = n + t * 1000; return true; };
  const onHand = r => {
    const L = r.landmarks?.[0];
    hctx.clearRect(0, 0, 200, 150);
    if (!L) { hand = null; $('camGest').textContent = '把手放到鏡頭前：🖐過來　✊停　✌️丟球　👍轉圈'; return; }
    hctx.fillStyle = '#ffd166';
    for (const p of L) { hctx.beginPath(); hctx.arc(p.x * 200, p.y * 150, 2.5, 0, 7); hctx.fill(); }
    const cx = [0, 5, 9, 13, 17].reduce((a, k) => a + L[k].x, 0) / 5, cy = [0, 5, 9, 13, 17].reduce((a, k) => a + L[k].y, 0) / 5;
    // 手在鏡頭裡的位置 → 狗附近 6 公尺 × 4 公尺的地面（照你看的方向，鏡像：手往右，點也往右）
    const yaw = Math.atan2(orbit.target.y - cam.position.y, orbit.target.x - cam.position.x);
    const u = (.5 - cx) * 6, w = (.5 - cy) * 4;
    const gx = clamp(orbit.target.x + w * Math.cos(yaw) + u * Math.sin(yaw), -sx + .8, sx - .8);
    const gy = clamp(orbit.target.y + w * Math.sin(yaw) - u * Math.cos(yaw), -sy + .8, sy - .8);
    hand = hand ? [hand[0] + (gx - hand[0]) * .4, hand[1] + (gy - hand[1]) * .4] : [gx, gy];
    const g = r.gestures?.[0]?.[0], name = g && g.score > .6 && g.categoryName !== 'None' ? g.categoryName : '';
    gestT = name === gest ? gestT + 1 : 0; gest = name;
    $('camGest').textContent = GEST[name] || '🫳 移動手看看';
    if (gestT < 3) return;                               // 同一個手勢連續 3 次才算
    const act = (k, t, f) => { if (ready(k, t) && f() !== false) { used.add(k); done.hand = used.size; } };
    if (name === 'Open_Palm') act('come', .3, () => { stopAuto(); gotoP = hand; gotoWhy = '🖐 跟著手走'; });
    else if (name === 'Closed_Fist') act('stop', 1, () => { stopAuto(); say('✊ 停！'); });
    else if (name === 'Victory') act('ball', 5, () => { throwBall(hand); startFetch(); });
    else if (name === 'Thumb_Up') act('spin', 4, () => { stopAuto(); spinT = 4.2; bark(1.2); say('👍 開心轉一圈'); });
    else if (name === 'Pointing_Up') act('look', 1, () => { stopAuto(); gotoP = hand; gotoWhy = 'look'; });
  };
  $('camBtn').onclick = async () => {
    if (camOn) {
      camOn.stop(); camOn = null; hand = null; ring.visible = false;
      $('cam').hidden = true; $('camBtn').setAttribute('aria-pressed', false);
      return say('攝影機已關閉');
    }
    $('camBtn').disabled = true;
    try {
      $('cam').hidden = false;
      camOn = await openCamera($('camVid'), onHand, t => { $('camGest').textContent = t; });
      $('camBtn').setAttribute('aria-pressed', true);
      say('影像只在這台裝置上分析，不會上傳');
    } catch (e) {
      $('cam').hidden = true;
      say(e.name === 'NotAllowedError' ? '沒有允許使用攝影機' : e.name === 'NotFoundError' ? '找不到攝影機' : (e.message || '攝影機打不開'));
    }
    $('camBtn').disabled = false;
  };

  // ---------- 麥克風：只量聲音大小 ----------
  let micOn = null, talkT = 0, micCd = {};
  const micUsed = new Set();
  const youPt = () => [clamp(cam.position.x, -sx + 1, sx - 1), clamp(cam.position.y, -sy + 1, sy - 1)];
  const micAct = (k, t, f) => { const n = performance.now(); if ((micCd[k] || 0) > n) return; micCd[k] = n + t * 1000; if (f() !== false) { micUsed.add(k); done.mic = micUsed.size; } };
  const onLevel = (db, above, dt) => {
    $('micMeter').firstChild.style.width = clamp(above * 3, 0, 100) + '%';
    if (above > 30 || db > -12) {                        // 很大聲：嚇一跳往後退
      talkT = 0;
      return micAct('shout', 4, () => { stopAuto(); backT = 1.2; say('📢 好大聲！機器狗嚇得往後退'); });
    }
    talkT = above > 10 ? talkT + dt : Math.max(0, talkT - 2 * dt);
    if (talkT > .3) micAct('hear', 3, () => { if (fetchJob) return false; stopAuto(); gotoP = youPt(); gotoWhy = 'look'; bark(); say('🗣️ 牠聽到你了，轉過來看你'); });
    if (talkT > 1.5) micAct('call', 6, () => { stopAuto(); gotoP = [clamp(youPt()[0], -sx + 1.2, sx - 1.2), clamp(youPt()[1], -sy + 1.2, sy - 1.2)]; gotoWhy = '🗣️ 你一直叫，牠跑過來了'; say(gotoWhy); });
  };
  $('micBtn').onclick = async () => {
    if (micOn) {
      micOn.stop(); micOn = null; $('micMeter').hidden = true; $('micBtn').setAttribute('aria-pressed', false);
      return say('麥克風已關閉');
    }
    $('micBtn').disabled = true;
    try {
      micOn = await openMic(onLevel);
      $('micMeter').hidden = false; $('micBtn').setAttribute('aria-pressed', true);
      say('🎤 叫牠一聲、一直叫、或大聲拍手試試看（只量聲音大小，不錄音也不上傳）', 6);
    } catch (e) {
      say(e.name === 'NotAllowedError' ? '沒有允許使用麥克風' : e.name === 'NotFoundError' ? '找不到麥克風' : (e.message || '麥克風打不開'));
    }
    $('micBtn').disabled = false;
  };

  $('reset').onclick = () => { stopAuto(); park.reset(); say('重來'); };

  // ---------- 誰決定往哪走 ----------
  let lastFalls = 0, lastUps = 0;
  function brain(dt) {
    let w;
    const k = keyCmd();
    if (k.some(Boolean)) w = k;
    else if (Math.hypot(...drive) > 0) w = drive;
    else if (spinT > 0) { spinT -= dt; w = [0, 0, 1.5]; }
    else if (backT > 0) { backT -= dt; w = [-.7, 0, 0]; }
    else if (fetchJob) {
      w = fetchJob.update(dt);
      if (fetchJob.stage === 'done') { done.fetch++; fetched = true; bark(1.1); say('🐕 球撿回來了！'); stopAuto(); }
    } else if (gotoP) {
      if (gotoWhy === 'look') { const b = park.bearing(gotoP); w = [0, 0, clamp(2 * b, -1.2, 1.2)]; if (Math.abs(b) < .15) gotoP = null; }
      else { w = steer(park, gotoP, { fast: 1 }); if (park.dist(gotoP) < .35 && !camOn) gotoP = null; }
    } else w = [0, 0, 0];
    park.want = w;
    if (park.falls > lastFalls) { thud(); say('😵 跌倒了！換「爬起來 AI」', 3); }
    if (park.getups > lastUps) { done.getup++; bark(.9); say('💪 自己爬起來了！換回「走路 AI」', 3); }
    lastFalls = park.falls; lastUps = park.getups;
    // 卡住（翻不過來超過 10 秒）就扶正
    if (park.mode === 'getup' && park.upT === 0 && (stuck += dt) > 10) { park.place(clamp(park.x, -sx + 1, sx - 1), clamp(park.y, -sy + 1, sy - 1), park.yaw); stuck = 0; say('牠翻不過來，幫牠扶正（AI 也有學不會的姿勢）'); }
    if (park.mode === 'walk') stuck = 0;
  }
  let stuck = 0;

  const record = () => {
    if (!window.QA) return;
    for (const [k, v] of Object.entries(done)) if (v) QA.achieve('dog-park', { push: 'dogpush', fetch: 'dogfetch', getup: 'dogup', hand: 'doghand', mic: 'dogmic' }[k], v);
  };
  addEventListener('pagehide', record);

  // ---------- 主迴圈 ----------
  const DT = meta.dt;
  let last = performance.now(), acc = 0, stat = { t: last, frames: 0, steps: 0, cost: 0 }, beat = 0, slow = 0, level = 0;
  const perf = window.perf = { park, cam, orbit, startMission, doPush, throwBall, startFetch, onHand, onLevel, setTool, finish, get cur() { return cur; }, stars: () => stars, done,
    shot: (w, h) => { gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); sync(); gl.render(scene, cam); const u = gl.domElement.toDataURL('image/jpeg', .86); size(); return u; },
    flag, goto: p => { gotoP = p; gotoWhy = 'test'; }, drive: w => { drive = w; }, steps: n => { for (let i = 0; i < n; i++) { if (park.sub === 0) brain(DT * meta.nsub); park.substep(); checkMission(DT); } sync(); } };
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(now - last, 100) / 1000;
    last = now;
    acc += dt;
    while (acc >= DT) {
      if (park.sub === 0) brain(DT * meta.nsub);
      park.substep(); acc -= DT; stat.steps++;
      checkMission(DT);
      if (performance.now() - now > 40) { acc = 0; break; }
    }
    stat.cost += performance.now() - now; stat.frames++;
    sync();
    if (view === 'follow') {
      const o = new THREE.Vector3(park.x, park.y, park.z).sub(orbit.target).multiplyScalar(Math.min(1, dt * 4));
      orbit.target.add(o); cam.position.add(o);
    }
    if (view === 'eye') {
      const yaw = park.yaw;
      cam.position.set(park.x + .3 * Math.cos(yaw), park.y + .3 * Math.sin(yaw), park.z + .06);
      cam.lookAt(park.x + 3 * Math.cos(yaw), park.y + 3 * Math.sin(yaw), park.z - .25);
    } else orbit.update();
    ring.visible = !!(camOn && hand);
    if (ring.visible) ring.position.set(hand[0], hand[1], H(hand[0], hand[1]) + .02);
    gl.render(scene, cam);
    for (const [t, p, dz] of tags) if (t !== dogTag) place(t, p[0], p[1], H(p[0], p[1]) + dz);
    dogTag.textContent = park.mode === 'walk' ? '🐕' : '😵';
    place(dogTag, park.x, park.y, park.z + .25);
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').hidden = true;
    if (now - stat.t > 400) {
      const el = (now - stat.t) / 1000;
      $('ai').textContent = park.mode === 'walk' ? '走路 AI' : '爬起來 AI';
      $('ai').classList.toggle('up', park.mode !== 'walk');
      $('state').textContent = park.mode !== 'walk' ? '' : fetchJob ? '撿球中' : gotoP ? (gotoWhy === 'look' ? '轉頭看' : '走過去') : Math.hypot(...park.want) > .05 ? '遙控中' : '站著';
      $('cmd').textContent = `速度 ${park.speed().toFixed(2)} m/s　跌倒 ${park.falls} 次`;
      const fps = stat.frames / el, ratio = stat.steps * DT / el;
      Object.assign(perf, { fps, ratio, stepMs: stat.cost / Math.max(1, stat.steps) });
      $('perf').textContent = `${fps.toFixed(0)} 格/秒，實際 ${ratio.toFixed(1)} 倍速`;
      if (!document.hidden && el < 1.5) slow = fps < 24 || ratio < .85 ? slow + 1 : 0;
      if (slow >= 8 && level < 2) { slow = 0; level++; if (level === 1) { gl.setPixelRatio(1); size(); } else { sun.castShadow = false; say('裝置有點慢，已降低畫質'); } }
      if (++beat % 12 === 0) record();
      stat = { t: now, frames: 0, steps: 0, cost: 0 };
    }
  }
  renderMs();
  for (const id of ['top', 'status', 'ctl', 'joy']) $(id).hidden = false;
  $('load').hidden = true;
  if (innerWidth < 640) { document.body.classList.add('fold'); $('fold').textContent = '展開'; }
  say('點左上角的任務開始，或用搖桿遙控機器狗', 6);
  requestAnimationFrame(frame);
}

main().catch(e => {
  console.error(e);
  $('load').hidden = false;
  $('load').textContent = '載入失敗：' + (e.message || e);
});
