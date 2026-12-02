import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import load from './vendor/mujoco.js';
import { Yard, Mlp, DT, POLICIES } from './sim.js?v=emo';
import { Voice } from './voice.js';

const $ = id => document.getElementById(id);
const N = new URLSearchParams(location.search).get('n') === '1' ? 1 : 3;   // ?n=1：給慢的裝置，只養一隻
const NAMES = ['鴨媽媽', '小黃', '小藍'], DYE = [null, 0xffd940, 0x73b3ff];

// ---------- 載入 ----------
let got = 0;
async function get(url) {
  const r = await fetch(new URL(url, import.meta.url));   // 相對於這個程式檔，頁面放在哪裡都能用
  if (!r.ok) throw new Error(`${url} 讀取失敗（${r.status}）`);
  const parts = [], rd = r.body.getReader();
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); got += value.length;
    $('load').textContent = `載入中… ${(got / 1e6).toFixed(1)} MB`;
  }
  return new Blob(parts).arrayBuffer();
}

async function main() {
  const [wasm, metaB, mjb, shape, ...w] = await Promise.all(['vendor/mujoco.wasm', 'data/meta.json', `data/yard${N}.mjb`, 'data/duck.bin',
    ...POLICIES.map(p => `data/${p}.bin`)].map(get));
  $('load').textContent = '準備院子…';
  await new Promise(r => setTimeout(r, 30));
  const meta = JSON.parse(new TextDecoder().decode(metaB));
  const mj = await load({ wasmBinary: new Uint8Array(wasm) });
  const yard = new Yard(mj, { meta, mjb: new Uint8Array(mjb), nets: Object.fromEntries(POLICIES.map((p, k) => [p, new Mlp(w[k])])) }, N);
  run(yard, meta, shape);
}

function run(yard, meta, shape) {
  // ---------- 場景（z 軸朝上，和 MuJoCo 相同） ----------
  const touch = matchMedia('(pointer:coarse)').matches;
  const gl = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  gl.shadowMap.enabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .02, 40);
  scene.background = new THREE.Color(0xbfe0f5);
  scene.fog = new THREE.Fog(0xbfe0f5, 9, 16);
  cam.up.set(0, 0, 1);
  const orbit = new OrbitControls(cam, gl.domElement);
  Object.assign(orbit, { enableDamping: true, maxPolarAngle: 1.5, minDistance: .35, maxDistance: 9, enablePan: false });
  scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x7c9a5a, 1.6).translateZ(1));
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.2);
  sun.position.set(1.5, -2, 4); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -2.1, right: 2.1, top: 2.1, bottom: -2.1, near: 1, far: 8 });
  sun.shadow.normalBias = .004;
  scene.add(sun);

  const tile = document.createElement('canvas');
  tile.width = tile.height = 2;
  const tc = tile.getContext('2d');
  tc.fillStyle = '#86b868'; tc.fillRect(0, 0, 2, 2);
  tc.fillStyle = '#7dae60'; tc.fillRect(0, 0, 1, 1); tc.fillRect(1, 1, 1, 1);
  const tex = new THREE.CanvasTexture(tile);
  Object.assign(tex, { magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace });
  tex.repeat.set(60, 60);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshLambertMaterial({ map: tex }));
  ground.receiveShadow = true;
  scene.add(ground);

  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const rgb = c => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  for (const g of meta.scenery) {                        // 圍籬、石頭、池塘、窩、小草
    const [a, b, c] = g.size;
    const geo = g.type === 6 ? new THREE.BoxGeometry(2 * a, 2 * b, 2 * c)
      : g.type === 4 ? new THREE.SphereGeometry(1, 18, 12).scale(a, b, c)
      : g.type === 5 ? new THREE.CylinderGeometry(a, a, 2 * b, 48).rotateX(Math.PI / 2)
      : new THREE.CapsuleGeometry(a, 2 * b, 2, 5).rotateX(Math.PI / 2);
    const m = new THREE.Mesh(geo, lam(rgb(g.color)));
    m.position.set(...g.pos);
    m.quaternion.set(g.quat[1], g.quat[2], g.quat[3], g.quat[0]);
    m.castShadow = g.type === 6 || g.type === 4;
    m.receiveShadow = true;
    scene.add(m);
  }

  const geos = meta.parts.map(p => {
    const q = new Uint16Array(shape, p.at, p.nv * 3), f = new Uint16Array(shape, p.at + p.nv * 6, p.nf * 3), v = new Float32Array(p.nf * 9);
    f.forEach((id, k) => { for (let c = 0; c < 3; c++) v[k * 3 + c] = p.lo[c] + q[id * 3 + c] * p.scale; });
    return crease(v, p.nf);
  });
  const links = [], eyes = [];
  yard.ducks.forEach((d, i) => {
    const groups = {};
    meta.parts.forEach((p, k) => {
      const id = d.info.bodies[p.body], g = groups[id] ??= new THREE.Group();
      const color = p.dye && DYE[i] ? DYE[i] : rgb(p.color);
      const m = new THREE.Mesh(geos[k], new THREE.MeshStandardMaterial({ color, roughness: .6, side: THREE.DoubleSide }));
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    });
    for (const [id, g] of Object.entries(groups)) { scene.add(g); links.push([+id, g]); }
    const eye = new THREE.PerspectiveCamera(75, 4 / 3, .005, 40);     // 臉前的鏡頭，和 Python 版同一個位置
    eye.position.set(.0155, -.0001, -.1033);
    eye.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)));
    groups[d.info.bodies.jaw_soft].add(eye);
    eyes.push(eye);
  });
  const T = meta.toy;                                    // 可以叼的小木樁：圓座＋柱子
  yard.info.toys.forEach((toy, k) => {
    const g = new THREE.Group(), c = T.colors[k % T.colors.length];
    const base = new THREE.Mesh(new THREE.CylinderGeometry(T.base, T.base, .006, 28).rotateX(Math.PI / 2), lam(rgb(c)));
    base.position.z = .003;
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(T.r, T.h - .006, 4, 12).rotateX(Math.PI / 2), lam(0x9e6e40));
    stem.position.z = (.006 + T.h) / 2;
    for (const m of [base, stem]) { m.castShadow = true; g.add(m); }
    scene.add(g);
    links.push([toy.body, g]);
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.035, 24, 16), lam(0xff5933));
  ball.castShadow = true;
  scene.add(ball);
  links.push([yard.info.ballBody, ball]);
  const feed = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 10, 8), lam(0xf2c14e), 40);
  feed.castShadow = true; feed.frustumCulled = false;
  scene.add(feed);
  const tags = yard.ducks.map(() => {
    const t = document.createElement('div');
    t.className = 'tag';
    document.body.append(t);
    return t;
  });

  // ---------- 操作 ----------
  let paused = false, speed = 1, follow = -1, eyeOn = false, tool = 'food', msgT;
  const say = t => {
    $('msg').textContent = t; $('msg').hidden = false;
    clearTimeout(msgT);
    msgT = setTimeout(() => { $('msg').hidden = true; }, 2200);
  };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const pick = e => {
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
    return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.y] : null;
  };
  const screen = d => {
    const p = d.info.trunk * 3;
    v.set(yard.xpos[p], yard.xpos[p + 1], yard.xpos[p + 2] + .04).project(cam);
    return v.z > 1 ? [-1e4, -1e4] : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
  };
  const use = e => {
    if (paused) return say('先按「繼續」');
    if (tool === 'pet') {                                // 離手指最近的那隻
      let best = null, far = Infinity;
      for (const d of yard.ducks) {
        const q = screen(d), r = Math.hypot(q[0] - e.clientX, q[1] - e.clientY);
        if (r < far) { far = r; best = d; }
      }
      const reach = Math.max(36, .16 * innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(v.set(best.x, best.y, .1))));
      if (far > reach) return say('點在鴨子身上才摸得到');
      best.pet(); done.pet++;
      return say(`摸摸${NAMES[best.i]}`);
    }
    const p = pick(e);
    if (!p) return;
    if (tool === 'food') {
      if (yard.food.length >= 40) say('飼料夠多了');
      else if (!yard.scatter(p)) say('這裡不能撒飼料');
    } else if (tool === 'ball') { if (!yard.dropBall(p)) say('這裡不能丟球'); }
    else {
      yard.knock(p);
      if (yard.ducks.some(d => d.fear === 1)) done.scare++;
      say(yard.ducks.some(d => d.fear === 1) ? '咚！嚇到鴨子了' : '咚！太遠了，沒嚇到');
    }
  };
  let press = null;
  const cv = gl.domElement;
  cv.addEventListener('pointerdown', e => { press = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null; });
  cv.addEventListener('pointerup', e => {                // 沒有拖曳才算點一下
    if (!press || !e.isPrimary || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 8) return;
    use(e);
  });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') yard.pointer = pick(e); });
  cv.addEventListener('pointerleave', () => { yard.pointer = null; });
  const view = () => {
    const far = Math.max(1, 1.15 / cam.aspect + .25);
    orbit.target.set(0, 0, 0);
    cam.position.set(0, -2.7 * far, 2.1 * far);
  };
  const off = new THREE.Vector3(), v = new THREE.Vector3();
  const aim = k => {
    follow = k;
    cams.forEach((b, i) => b.setAttribute('aria-pressed', i === k + 1));
    if (k < 0) return view();
    const d = yard.ducks[k], a = d.yaw + .9, far = cam.aspect < 1 ? 1.25 : .85;
    orbit.target.set(d.x, d.y, .1);
    cam.position.set(d.x + far * Math.cos(a), d.y + far * Math.sin(a), .42);
  };
  const bars = [], moods = [];
  const cams = ['整個院子', ...NAMES.slice(0, N)].map((t, i) => {
    const b = document.createElement('button'), name = document.createElement('b');
    name.textContent = t;
    b.append(name);
    if (i) {
      const mood = document.createElement('span'), row = document.createElement('span');
      row.className = 'bars';
      bars.push([0, 1, 2].map(k => {
        const bg = document.createElement('i'), u = document.createElement('u');
        u.className = 'k' + k; bg.append(u); row.append(bg);
        return u;
      }));
      moods.push(mood);
      b.append(' ', mood, row);
    }
    b.onclick = () => aim(i - 1);
    b.setAttribute('aria-pressed', i === 0);
    $('cams').append(b);
    return b;
  });
  const tools = [...document.querySelectorAll('[data-tool]')];
  const HINT = { food: '點地面撒飼料', ball: '點地面丟球', pet: '點鴨子摸頭', knock: '點鴨子附近的地面，會嚇到牠' };
  const choose = (t, quiet) => {
    tool = t;
    tools.forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t));
    if (!quiet) say(HINT[t]);
  };
  tools.forEach(b => { b.onclick = () => choose(b.dataset.tool); });
  choose('food', true);
  const eye2d = $('eyeCv').getContext('2d');
  const eyeGL = new THREE.WebGLRenderTarget(200, 150, { samples: 4 });
  eyeGL.texture.colorSpace = THREE.SRGBColorSpace;
  const raw = new Uint8Array(200 * 150 * 4), img = new ImageData(200, 150);
  $('eyeBtn').onclick = () => {
    eyeOn = !eyeOn;
    if (eyeOn) done.eye = 1;
    $('eye').hidden = !eyeOn;
    $('eyeBtn').setAttribute('aria-pressed', eyeOn);
  };
  const drawEye = () => {                                // 沿用這一格的影子，不重算
    const k = Math.max(0, follow);
    $('eyeName').textContent = `${NAMES[k]}看到的`;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(eyeGL); gl.render(scene, eyes[k]);
    gl.readRenderTargetPixels(eyeGL, 0, 0, 200, 150, raw);
    gl.setRenderTarget(null);
    gl.shadowMap.autoUpdate = true;
    for (let y = 0; y < 150; y++) img.data.set(raw.subarray((149 - y) * 800, (150 - y) * 800), y * 800);
    eye2d.putImageData(img, 0, 0);
  };
  $('speed').onclick = () => { speed = speed === 4 ? 1 : speed * 2; $('speed').textContent = `${speed} 倍速`; };
  $('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? '繼續' : '暫停'; };
  $('reset').onclick = () => yard.reset();
  const voice = new Voice(), snoreT = [1, 1, 1];          // 預設靜音：教室裡很多台一起響會很吵
  $('sound').onclick = () => {
    const on = !voice.on;
    if (!voice.enable(on)) return say('這個瀏覽器不能播放聲音');
    $('sound').setAttribute('aria-pressed', on);
    say(on ? '聲音開了（手機請關掉靜音模式）' : '已靜音');
  };
  const headAt = d => { const p = d.info.trunk * 3; return [yard.xpos[p], yard.xpos[p + 1], yard.xpos[p + 2] + .08]; };
  let shown = '';
  const size = () => {                                   // 直橫轉換才重設視角，手機網址列伸縮時不動
    const w = innerWidth || 1024, h = innerHeight || 768, now = innerWidth ? (w > h ? '橫' : '直') : '';
    gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (now !== shown && follow < 0) view();
    shown = now;
  };
  addEventListener('resize', size);
  size(); view();
  $('load').hidden = true; $('top').hidden = $('ctl').hidden = false;
  say('點地面撒飼料，拖曳旋轉，縮放看近一點');

  // ---------- 主迴圈 ----------
  let last = performance.now(), acc = 0, stat = { t: last, frames: 0, cost: 0, draw: 0, steps: 0 };
  const one = new THREE.Matrix4();
  const sync = () => {                                   // 把物理世界的位置搬到畫面上
    for (const [id, o] of links) {
      o.position.set(yard.xpos[id * 3], yard.xpos[id * 3 + 1], yard.xpos[id * 3 + 2]);
      const q = yard.xquat, k = id * 4;
      o.quaternion.set(q[k + 1], q[k + 2], q[k + 3], q[k]);
    }
    feed.count = yard.food.length;
    yard.food.forEach((f, k) => feed.setMatrixAt(k, one.makeTranslation(f[0], f[1], .008)));
    feed.instanceMatrix.needsUpdate = true;
  };
  // 學習歷程：登入的學生才會記錄（qa.js 由網站載入；沒有登入或在本機時安靜略過）
  const done = { pet: 0, scare: 0, eye: 0 };
  const record = () => {
    if (!window.QA) return;
    const sum = f => yard.ducks.reduce((n, d) => n + f(d), 0);
    const now = { eat: sum(d => d.eaten), kick: sum(d => d.kicks), sleep: sum(d => d.sleeps), fetch: sum(d => d.brought), emote: new Set(yard.ducks.flatMap(d => Object.keys(d.felt))).size, ...done };
    for (const [k, v] of Object.entries(now)) if (v) QA.achieve('duck-yard', k, v);
  };
  const perf = window.perf = { yard, cam, record, voice,
    shot: (w, h) => {                                    // 封面圖：用目前的鏡頭拍一張
      gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      sync(); gl.render(scene, cam);
      const url = gl.domElement.toDataURL('image/jpeg', .86);
      size();
      return url;
    } };
  let slow = 0, level = 0, skip = true, beat = 0;
  addEventListener('pagehide', record);
  document.addEventListener('visibilitychange', () => { skip = true; });
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(now - last, 100) / 1000;
    last = now;
    if (!paused) acc += dt * speed;
    while (acc >= DT) {
      yard.substep(); acc -= DT; stat.steps++;
      if (performance.now() - now > 40) { acc = 0; break; }   // 電腦太慢就放慢時間，不要越欠越多
    }
    const t1 = performance.now();
    stat.cost += t1 - now; stat.frames++;
    sync();
    if (follow >= 0) {
      off.set(yard.ducks[follow].x, yard.ducks[follow].y, .1).sub(orbit.target).multiplyScalar(Math.min(1, dt * 5));
      orbit.target.add(off); cam.position.add(off);
    }
    orbit.update();
    voice.ear(cam);
    yard.ducks.forEach((d, i) => {                       // 鴨子剛剛叫了什麼，就播什麼
      while (d.voice.length) voice.quack(d.voice.shift(), i, headAt(d), speed);
      if (d.plan === 'sleep' && !paused) { if ((snoreT[i] -= dt * speed) <= 0) { snoreT[i] = 3.4; voice.snore(i, headAt(d)); } }
      else snoreT[i] = 1 + i * .7;
    });
    gl.render(scene, cam);
    if (eyeOn && stat.frames % 3 === 0) drawEye();
    stat.draw += performance.now() - t1;
    yard.ducks.forEach((d, i) => {
      const t = tags[i], p = d.info.trunk * 3;
      v.set(yard.xpos[p], yard.xpos[p + 1], yard.xpos[p + 2] + .16).project(cam);
      t.hidden = v.z > 1;
      t.textContent = `${NAMES[i]}：${d.mood()}`;
      t.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
    });
    if (now - stat.t > 500) {
      const el = (now - stat.t) / 1000;
      Object.assign(perf, { fps: stat.frames / el, ratio: stat.steps * DT / el, stepMs: stat.cost / Math.max(1, stat.steps),
        drawMs: stat.draw / stat.frames, tris: gl.info.render.triangles, level });
      yard.ducks.forEach((d, i) => {
        moods[i].textContent = d.mood();
        [1 - d.hunger, d.energy, d.curious].forEach((x, k) => { bars[i][k].style.width = x * 100 + '%'; });
      });
      $('perf').textContent = `${perf.fps.toFixed(0)} 格/秒` + (paused ? '，暫停中' : `，實際 ${perf.ratio.toFixed(1)} 倍速`);
      // 連續 3 秒太慢：先降畫質，還是慢就建議只養一隻
      if (skip || document.hidden || paused || el > 1.5) { slow = 0; skip = false; }
      else slow = perf.fps < 24 || perf.ratio < .85 * Math.min(speed, 1) ? slow + 1 : 0;
      if (slow >= 6 && level < 3) {
        slow = 0; level++;
        if (level === 1) { gl.setPixelRatio(1); size(); }
        else if (level === 2) { sun.castShadow = false; say('裝置有點慢，已降低畫質'); }
        else if (N === 3) {
          const b = document.createElement('button');
          b.textContent = '太慢？改養一隻';
          b.onclick = () => { location.search = '?n=1'; };
          $('cams').append(b);
        }
      }
      if (++beat % 10 === 0) record();                    // 每 5 秒送一次，數字沒變就不送
      stat = { t: now, frames: 0, cost: 0, draw: 0, steps: 0 };
    }
  }
  requestAnimationFrame(frame);
}

// 夾角小於 40 度才平滑，保留機械零件的稜角
function crease(v, nf) {
  const n = new Float32Array(nf * 9), fn = new Float32Array(nf * 3), map = new Map(), keys = [];
  for (let f = 0; f < nf; f++) {
    const o = f * 9, ax = v[o + 3] - v[o], ay = v[o + 4] - v[o + 1], az = v[o + 5] - v[o + 2];
    const bx = v[o + 6] - v[o], by = v[o + 7] - v[o + 1], bz = v[o + 8] - v[o + 2];
    fn.set([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], f * 3);
    for (let k = 0; k < 3; k++) {
      const s = `${v[o + k * 3]},${v[o + k * 3 + 1]},${v[o + k * 3 + 2]}`;
      keys.push(s);
      if (!map.has(s)) map.set(s, []);
      map.get(s).push(f);
    }
  }
  const len = f => Math.hypot(fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2]) || 1e-12;
  for (let f = 0; f < nf; f++) {
    for (let k = 0; k < 3; k++) {
      let x = 0, y = 0, z = 0;
      for (const g of map.get(keys[f * 3 + k])) {
        const dot = fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2];
        if (dot >= .766 * len(f) * len(g)) { x += fn[g * 3]; y += fn[g * 3 + 1]; z += fn[g * 3 + 2]; }
      }
      const l = Math.hypot(x, y, z) || 1;
      n.set([x / l, y / l, z / l], f * 9 + k * 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

main().catch(e => {
  console.error(e);
  $('load').hidden = false;
  $('load').textContent = '載入失敗：' + (e.message || e);
});
