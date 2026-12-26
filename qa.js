/* Quantastro 帳號與學習歷程（所有頁面共用）
   QA.me()            目前登入的人（沒登入是 null）：學生、老師或訪客
   QA.visit(game)     記錄玩過某個遊戲（遊戲頁會自動呼叫）
   QA.achieve(game, key, value)  記錄遊戲內成就，例如 QA.achieve('kaprekar-6174','quiz',8)
   訪客：QA.startGuest / resumeGuest / newCode / updateGuest / deleteGuest，憑接續碼換裝置接回存檔
   沒有登入的人：這些呼叫都會安靜略過，不會出錯 */
(function () {
  var host = location.hostname;
  var API = /(^|\.)quantastro\.org$/.test(host) ? 'https://api.quantastro.org' : location.protocol + '//' + host + ':8787';
  var FLAG = 'qa-login';
  function hasFlag() { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } }
  function setFlag(on) { try { on ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch (e) {} }

  /* 登入的人記在這台裝置，遊戲一打開就能分辨是誰：學生是流水號，訪客是 g＋流水號 */
  var gm = location.pathname.match(/\/games\/([a-z0-9-]+)\.html$/), GAME = gm && gm[1];
  var S = null, rawGet, rawSet, rawDel;
  try { S = window.localStorage; rawGet = Storage.prototype.getItem; rawSet = Storage.prototype.setItem; rawDel = Storage.prototype.removeItem; } catch (e) {}
  function lget(k) { try { return rawGet.call(S, k); } catch (e) { return null; } }
  function lset(k, v) { try { v == null ? rawDel.call(S, k) : rawSet.call(S, k, v); } catch (e) {} }
  function uidOf(v) { return !v ? null : /^g\d+$/.test(v) ? v : Number(v) || null; }
  function preOf(uid) { return (typeof uid === 'string' ? 'qa-' + uid : 'qa-s' + uid) + ':'; }
  function setUser(u) { lset('qa-uid', u && (u.kind === 'student' || u.kind === 'guest') && u.id ? String(u.id) : null); UID = uidOf(lget('qa-uid')); QK = 'qa-q' + UID; VK = 'qa-v' + UID; }
  var UID = hasFlag() ? uidOf(lget('qa-uid')) : null;

  /* 遊戲存檔：每個人一份，共用電腦不會看到或算到別人的星星 */
  var ONE = { 'casimir-mems': 'level', 'pigeon-lv': 'level', 'elastic-clear': 'level', 'euler-stars': 'level' }; // 從 0 開始編號的關卡
  var OTHER = { 'gx-missions': '', 'zg-water': '', 'starship-best': 'flight', 'dzh-best': 'quiz' };
  function tracked(k) { return /-stars$/.test(k) || k in ONE || k in OTHER; }
  /* 整份的 RPG 存檔（文字）：只同步，不算星星和成就；兩份不同時留比較新的 */
  var WHOLE = { 'star-core-stars': 1, 'star-build-stars': 1, 'alien-survey-stars': 1, 'alien-heavy-stars': 1, 'alien-light-stars': 1, 'gravity-race-stars': 1, 'gravity-earth-stars': 1, 'gravity-moon-stars': 1, 'gravity-mars-stars': 1, 'gravity-europa-stars': 1, 'postman-trip-stars': 1, 'robot-arena-stars': 1, 'mars-town-stars': 1, 'europa-dive-stars': 1, 'europa-ice-stars': 1, 'europa-deep-stars': 1 };
  function saveTime(raw) { try { var v = JSON.parse(raw); if (typeof v === 'string') v = JSON.parse(v); return Number(v.t) || 0; } catch (e) { return 0; } }
  function flat(key, raw) {
    if (key in WHOLE) return {};
    var out = {}, v; try { v = JSON.parse(raw); } catch (e) { return out; }
    function put(k, x) { if (x) out[k] = x === true ? 1 : x; }
    if (v === null || typeof v !== 'object') { put(OTHER[key] || 'best', v); return out; }
    Object.keys(v).forEach(function (k) {
      var x = v[k];
      if (key in ONE) put(ONE[key] + (Number(k) + 1), x);
      else if (key in OTHER) put(OTHER[key] + k, x);
      else if (x && typeof x === 'object') Object.keys(x).forEach(function (j) { put(k + (Number(j) + 1), x[j]); });
      else if (Array.isArray(v)) put('level' + (Number(k) + 1), x); // 平的清單 [3,2,0]：第 1、2、3 關
    });
    return out;
  }
  /* 兩份存檔合併（和伺服器同一套）：物件逐項合併，數字取大，有值勝過沒值 */
  function mergeSave(a, b) {
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = k in a ? mergeSave(a[k], b[k]) : b[k]; return o;
    }
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (b == null || b === false || b === '') return a;
    return b;
  }
  function parseJ(v) { try { return JSON.parse(v); } catch (e) { return v; } }
  function impKey() { return 'qa-imp' + UID; }
  function imported() { try { return JSON.parse(lget(impKey())) || {}; } catch (e) { return {}; } }

  if (GAME && UID && S) {
    var pre = preOf(UID);
    var mapKey = function (st, k) { k = String(k); return st === S && !/^qa-/.test(k) ? pre + k : k; };
    Storage.prototype.getItem = function (k) {
      var v = rawGet.call(this, mapKey(this, k));
      // 從這台裝置帶進訪客存檔的星星，第一次被遊戲讀到時補記成就
      if (this === S && v != null && GAME !== 'drone-coding') { var im = imported(); if (im[k]) { delete im[k]; lset(impKey(), JSON.stringify(im)); var f = flat(k, v); Object.keys(f).forEach(function (a) { record(GAME, a, f[a]); }); } }
      return v;
    };
    Storage.prototype.removeItem = function (k) { return rawDel.call(this, mapKey(this, k)); };
    Storage.prototype.setItem = function (k, v) {
      var tr = this === S && tracked(k), track = tr && GAME !== 'drone-coding';
      var old = track ? flat(k, lget(pre + k)) : null;
      // 就算瀏覽器空間滿了存不進去，成就還是要送出；錯誤照原樣交給遊戲處理
      try { rawSet.call(this, mapKey(this, k), v); }
      finally {
        if (track) { var cur = flat(k, String(v)); Object.keys(cur).forEach(function (a) { if (old[a] !== cur[a]) QA.achieve(GAME, a, cur[a]); }); }
        if (tr) queueSave(k, String(v));
      }
    };
  }

  // 有些遊戲一打開就會自動給一顆星，所以等使用者真的操作過才開始記錄成就
  var touched = false;
  ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { touched = true; }, true); });

  /* 成就佇列：斷線時先存著，下次打開遊戲再送 */
  var QK = 'qa-q' + UID, sent = {}, flushing = false, again = false;
  function queue() { try { return JSON.parse(lget(QK)) || {}; } catch (e) { return {}; } }
  function flush() {
    if (!UID) return;
    if (flushing) { again = true; return; }
    var q = queue(), id = Object.keys(q)[0]; if (!id) return;
    flushing = true; var it = q[id];
    call('/api/achieve', { method: 'POST', keepalive: true, body: { game: it.g, key: it.k, value: it.v, uid: UID } })
      .then(function () { return true; }, function (e) { if (e.status === 401) setFlag(false); return e.status === 400; })
      .then(function (drop) {
        flushing = false;
        if (drop) { var n = queue(); if (n[id] && n[id].v === it.v) { delete n[id]; lset(QK, Object.keys(n).length ? JSON.stringify(n) : null); } }
        if (drop) { again = false; flush(); } else if (again) { again = false; setTimeout(flush, 15000); }
      });
  }
  function record(game, key, value) {
    if (!hasFlag() || !UID) return false;
    key = String(key).toLowerCase(); value = value == null ? null : String(value);
    var id = game + '|' + key;
    if (sent[id] === value) return false; // 每一格動畫都呼叫也只送一次
    sent[id] = value;
    var q = queue(); q[id] = { g: game, k: key, v: value }; lset(QK, JSON.stringify(q));
    flush();
    return true;
  }

  /* 存檔原文佇列：存到伺服器，換裝置時接回來 */
  var VK = 'qa-v' + UID, vt = null, vflushing = false;
  function vqueue() { try { return JSON.parse(lget(VK)) || {}; } catch (e) { return {}; } }
  function queueSave(k, v) {
    if (!hasFlag() || !UID || v.length > 20000) return;
    var q = vqueue(); q[k] = v; lset(VK, JSON.stringify(q));
    clearTimeout(vt); vt = setTimeout(flushSaves, 1500);
  }
  function flushSaves() {
    if (!UID || vflushing) return Promise.resolve(false);
    var q = vqueue(), keys = Object.keys(q).slice(0, 50); if (!keys.length) return Promise.resolve(true);
    vflushing = true;
    return call('/api/save', { method: 'POST', keepalive: true, body: { uid: UID, items: keys.map(function (k) { return [k, q[k]]; }) } })
      .then(function () { return true; }, function (e) { if (e.status === 401) setFlag(false); return e.status === 400 ? true : false; })
      .then(function (drop) {
        vflushing = false;
        if (!drop) return false;
        var n = vqueue(); keys.forEach(function (k) { if (n[k] === q[k]) delete n[k]; }); lset(VK, Object.keys(n).length ? JSON.stringify(n) : null);
        return Object.keys(n).length ? flushSaves() : true;
      });
  }
  window.addEventListener('pagehide', function () { if (vt) { clearTimeout(vt); flushSaves(); } });

  /* 把伺服器上的存檔合併進這台裝置；有變動就回傳 true */
  function pullSaves() {
    if (!hasFlag() || !UID) return Promise.resolve(false);
    var uid = UID, p = preOf(uid);
    return call('/api/saves').then(function (d) {
      if (uid !== UID) return false;
      var changed = false, back = [];
      Object.keys(d.saves || {}).forEach(function (k) {
        var local = lget(p + k), remote = d.saves[k];
        var m = local == null ? remote : k in WHOLE ? (saveTime(local) > saveTime(remote) ? local : remote) : JSON.stringify(mergeSave(parseJ(local), parseJ(remote)));
        if (m !== local) { lset(p + k, m); changed = true; }
        if (local != null && m !== remote) back.push(k);
      });
      back.forEach(function (k) { queueSave(k, lget(p + k)); });
      return changed;
    }, function () { return false; });
  }
  /* 第一次建立訪客存檔：把這台裝置原本（沒登入時）的星星帶進來 */
  function importDevice() {
    if (!UID || !S) return 0;
    var p = preOf(UID), im = imported(), n = 0, keys = [];
    try { for (var i = 0; i < S.length; i++) keys.push(S.key(i)); } catch (e) {}
    keys.forEach(function (k) {
      if (!k || /^qa-/.test(k) || !tracked(k)) return;
      var raw = lget(k); if (raw == null || lget(p + k) != null) return;
      lset(p + k, raw); im[k] = 1; queueSave(k, raw); n++;
    });
    lset(impKey(), JSON.stringify(im));
    return n;
  }

  function call(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || 'GET', credentials: 'include', headers: {} };
    if (opts.keepalive) init.keepalive = true;
    if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    return fetch(API + path, init).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (data) {
        if (!r.ok) { var e = new Error((data && data.error) || '連線失敗（' + r.status + '）'); e.status = r.status; throw e; }
        return data;
      });
    }, function () { var e = new Error('連不上伺服器，請檢查網路'); e.status = 0; throw e; });
  }

  var meCache = null;
  function signedIn(u) { setFlag(true); setUser(u); meCache = Promise.resolve(u); return u; }
  var QA = {
    api: API,
    call: call,
    me: function (force) {
      if (!hasFlag()) return Promise.resolve(null);
      if (meCache && !force) return meCache;
      meCache = call('/api/me').then(function (d) {
        if (!d || !d.user) setFlag(false);
        setUser(d && d.user);
        return d && d.user || null;
      }, function (e) { if (e.status === 401) setFlag(false); meCache = null; return null; });
      return meCache;
    },
    loginStudent: function (code, seat, pin) {
      return call('/api/student/login', { method: 'POST', body: { code: code, seat: Number(seat), pin: pin } })
        .then(function (d) { signedIn(d.user); return pullSaves().then(function () { return d.user; }); });
    },
    loginTeacher: function (username, password) {
      return call('/api/teacher/login', { method: 'POST', body: { username: username, password: password } }).then(function (d) { return signedIn(d.user); });
    },
    setupTeacher: function (setup, username, password) {
      return call('/api/teacher/setup', { method: 'POST', body: { setup: setup, username: username, password: password } }).then(function (d) { return signedIn(d.user); });
    },
    /* 訪客 */
    startGuest: function (p) {
      return call('/api/guest/start', { method: 'POST', body: p }).then(function (d) {
        signedIn(d.user); lset('qa-code:' + d.user.id, d.code);
        var n = importDevice(); flushSaves();
        return { user: d.user, code: d.code, imported: n };
      });
    },
    /* 沒有 confirm：只看「是你嗎？」；confirm 為 true 才真的接回 */
    resumeGuest: function (code, confirm) {
      return call('/api/guest/resume', { method: 'POST', body: { code: code, confirm: !!confirm } }).then(function (d) {
        if (!confirm) return d.preview;
        signedIn(d.user); lset('qa-code:' + d.user.id, String(code).toUpperCase().replace(/[^A-Z0-9]/g, ''));
        return pullSaves().then(function () { return d.user; });
      });
    },
    guestCode: function () { return UID && typeof UID === 'string' ? lget('qa-code:' + UID) : null; },
    newCode: function () { return call('/api/guest/code', { method: 'POST', body: {} }).then(function (d) { lset('qa-code:' + UID, d.code); return d.code; }); },
    updateGuest: function (p) { return call('/api/guest', { method: 'PATCH', body: p }).then(function (d) { return signedIn(d.user); }); },
    deleteGuest: function () {
      var uid = UID;
      return call('/api/guest', { method: 'DELETE' }).then(function () {
        var p = preOf(uid), keys = []; try { for (var i = 0; i < S.length; i++) keys.push(S.key(i)); } catch (e) {}
        keys.forEach(function (k) { if (k && (k.indexOf(p) === 0 || k === 'qa-code:' + uid || k === 'qa-imp' + uid || k === 'qa-q' + uid || k === 'qa-v' + uid)) lset(k, null); });
        meCache = null; setFlag(false); setUser(null);
      });
    },
    /* 學生把訪客存檔併進班級帳號 */
    mergeGuest: function (code, confirm) {
      return call('/api/student/merge-guest', { method: 'POST', body: { code: code, confirm: !!confirm } }).then(function (d) {
        return confirm ? pullSaves().then(function () { return true; }) : d.preview;
      });
    },
    pullSaves: pullSaves,
    flushSaves: flushSaves,
    logout: function () {
      meCache = null;
      return flushSaves().catch(function () {}).then(function () { return call('/api/logout', { method: 'POST', body: {} }).catch(function () {}); })
        .then(function () { setFlag(false); setUser(null); });
    },
    progress: function () { return call('/api/progress'); },
    visit: function (game) {
      if (!hasFlag()) return Promise.resolve(false);
      return call('/api/visit', { method: 'POST', body: { game: game } }).then(function () { return true; },
        function (e) { if (e.status === 401) setFlag(false); return false; });
    },
    visits: function (games) {
      if (!hasFlag() || !games.length) return Promise.resolve(false);
      return call('/api/visits', { method: 'POST', body: { games: games } }).then(function () { return true; }, function () { return false; });
    },
    achieve: function (game, key, value) {
      if (!touched) return Promise.resolve(false);
      return Promise.resolve(record(game, key, value));
    },
    /* 成就的中文說明，給學生頁和老師頁用 */
    /* 數星星：rows 是 [{skey, value}]（遊戲存檔原文），名稱以 -stars 結尾的才算；每一格 1、2、3 或 true 就是幾顆星 */
    starCount: function (rows) {
      var SK = window.STAR_KEYS || {}, by = {}, total = 0;
      function leaf(v) { return v === true ? 1 : typeof v === 'number' && v > 0 && v <= 10 ? Math.floor(v) : v && typeof v === 'object' ? Object.keys(v).reduce(function (n, k) { return n + leaf(v[k]); }, 0) : 0; }
      (rows || []).forEach(function (r) {
        if (!/-stars$/.test(r.skey)) return;
        var v; try { v = JSON.parse(r.value); } catch (e) { return; }
        var n = leaf(v); total += n; var g = SK[r.skey]; if (g) by[g] = (by[g] || 0) + n;
      });
      return { total: total, by: by };
    },
    /* 全部可拿的星星（STAR_MAX 是建置時產生的每個遊戲上限） */
    starMax: function (game) { var M = window.STAR_MAX || {}; if (game) return M[game] || 0; var n = 0; for (var k in M) n += M[k]; return n; },
    achText: function (list) {
      var N = { quiz: '測驗', found: '收集', year: '達成任務', orbit: '站位成功', build: '組裝完成', align: '校正完成', balance: '平衡完成', tail: '甩出潮汐尾', thief: '星星小偷', calm: '毫髮無傷', wall: '水爬滿牆壁', drink: '用吸管喝光', search: '平均誤差',
        guess: '猜測', nets: '展開圖', lock: '潮汐鎖定', half: '過半抵達', solved: '全對', distance: '量出距離', target: '打靶',
        wobble: '讓水球晃動', split: '拆成小水珠', merge: '合而為一', juice: '柳橙汁水球',
        eat: '鴨子吃掉飼料', kick: '看鴨子踢球', sleep: '看鴨子睡覺', pet: '摸鴨子', scare: '嚇到鴨子', eye: '用鴨眼看世界', fetch: '鴨子叼木樁回窩', emote: '看到鴨子的表情（種）',
        race: '完成溜冰比賽', winner: '猜中溜冰賽冠軍', speed: '溜冰最快平均速度（公分/秒）', hand: '用手勢和鴨子互動（種）', mic: '用聲音和鴨子互動（種）',
        dogpush: '推機器狗（次）', dogfetch: '機器狗把球撿回來（次）', dogup: '看機器狗自己爬起來（次）', doghand: '用手勢指揮機器狗（種）', dogmic: '用聲音指揮機器狗（種）' };
      if (list.length && /^sci-news-/.test(list[0].game)) {
        var tot = 0, qs = list.filter(function (a) { return /^level\d+$/.test(a.key); }).sort(function (a, b) { return a.key.slice(5) - b.key.slice(5); });
        qs.forEach(function (a) { tot += Number(a.value) || 0; });
        return qs.length ? '共 ' + tot + ' 顆星（' + qs.map(function (a) { return '第 ' + a.key.slice(5) + ' 題 ' + a.value; }).join('、') + '）' : '';
      }
      return list.slice().sort(function (a, b) { return a.key < b.key ? -1 : 1; }).map(function (a) {
        var m = a.key.match(/^([a-z_-]+?)(\d*)$/), v = a.value && a.value !== '1' ? ' ' + a.value : '';
        if (!m) return a.key + v;
        if (m[1] === 'level') return '第 ' + m[2] + ' 關' + v;
        if (m[1] === 'flight') return '第 ' + m[2] + ' 次試飛' + v;
        if (m[2] && m[1].length === 1) return m[1].toUpperCase() + (Number(m[2]) + (a.game === 'drone-coding' ? 1 : 0)) + v; // drone-coding 的關卡從 0 編號
        return (N[m[1]] || m[1]) + (m[2] ? ' ' + m[2] : '') + v;
      }).join('、');
    }
  };
  window.QA = QA;

  if (GAME) QA.me().then(function (u) {
    if (!u || (u.kind !== 'student' && u.kind !== 'guest')) return;
    var real = uidOf(String(u.id));
    if (real !== UID) { // 裝置上記的人和實際登入的人不同：重新載入一次，改用正確的存檔
      var once; try { once = sessionStorage.getItem('qa-reload'); sessionStorage.setItem('qa-reload', '1'); } catch (e) { once = '1'; }
      UID = null;
      if (once !== '1') { location.reload(); return; }
    } else {
      try { sessionStorage.removeItem('qa-reload'); } catch (e) {}
      flush(); flushSaves();
      // 別台裝置玩過的星星：這次開啟時合併進來，有新東西就重新載入一次讓遊戲讀到
      var pk = 'qa-pulled:' + GAME, done; try { done = sessionStorage.getItem(pk); } catch (e) { done = '1'; }
      if (!done) pullSaves().then(function (ch) { try { sessionStorage.setItem(pk, '1'); } catch (e) {} if (ch && !touched) location.reload(); });
    }
    QA.visit(GAME);
  });
})();
