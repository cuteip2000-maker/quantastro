/* Quantastro 帳號與學習歷程（所有頁面共用）
   QA.me()            目前登入的人（沒登入是 null）
   QA.visit(game)     記錄玩過某個遊戲（遊戲頁會自動呼叫）
   QA.achieve(game, key, value)  記錄遊戲內成就，例如 QA.achieve('kaprekar-6174','quiz',8)
   沒有登入的訪客：這些呼叫都會安靜略過，不會出錯 */
(function () {
  var host = location.hostname;
  var API = /(^|\.)quantastro\.org$/.test(host) ? 'https://api.quantastro.org' : location.protocol + '//' + host + ':8787';
  var FLAG = 'qa-login';
  function hasFlag() { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } }
  function setFlag(on) { try { on ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch (e) {} }

  /* 登入的學生 id 記在這台裝置，遊戲一打開就能分辨是誰（id 只是流水號） */
  var gm = location.pathname.match(/\/games\/([a-z0-9-]+)\.html$/), GAME = gm && gm[1];
  var S = null, rawGet, rawSet, rawDel;
  try { S = window.localStorage; rawGet = Storage.prototype.getItem; rawSet = Storage.prototype.setItem; rawDel = Storage.prototype.removeItem; } catch (e) {}
  function lget(k) { try { return rawGet.call(S, k); } catch (e) { return null; } }
  function lset(k, v) { try { v == null ? rawDel.call(S, k) : rawSet.call(S, k, v); } catch (e) {} }
  function setUser(u) { lset('qa-uid', u && u.kind === 'student' && u.id ? String(u.id) : null); }
  var UID = hasFlag() ? Number(lget('qa-uid')) || null : null;

  /* 遊戲存檔：每位學生一份，共用電腦不會看到或算到別人的星星 */
  var ONE = { 'casimir-mems': 'level', 'pigeon-lv': 'level', 'elastic-clear': 'level', 'euler-stars': 'level' }; // 從 0 開始編號的關卡
  var OTHER = { 'gx-missions': '', 'zg-water': '', 'starship-best': 'flight', 'dzh-best': 'quiz' };
  function flat(key, raw) {
    var out = {}, v; try { v = JSON.parse(raw); } catch (e) { return out; }
    function put(k, x) { if (x) out[k] = x === true ? 1 : x; }
    if (v === null || typeof v !== 'object') { put(OTHER[key] || 'best', v); return out; }
    Object.keys(v).forEach(function (k) {
      var x = v[k];
      if (key in ONE) put(ONE[key] + (Number(k) + 1), x);
      else if (key in OTHER) put(OTHER[key] + k, x);
      else if (x && typeof x === 'object') Object.keys(x).forEach(function (j) { put(k + (Number(j) + 1), x[j]); });
    });
    return out;
  }
  if (GAME && UID && S) {
    var pre = 'qa-s' + UID + ':';
    var mapKey = function (st, k) { k = String(k); return st === S && !/^qa-/.test(k) ? pre + k : k; };
    Storage.prototype.getItem = function (k) { return rawGet.call(this, mapKey(this, k)); };
    Storage.prototype.removeItem = function (k) { return rawDel.call(this, mapKey(this, k)); };
    Storage.prototype.setItem = function (k, v) {
      var track = this === S && GAME !== 'drone-coding' && (/-stars$/.test(k) || k in ONE || k in OTHER);
      var old = track ? flat(k, lget(pre + k)) : null;
      // 就算瀏覽器空間滿了存不進去，成就還是要送出；錯誤照原樣交給遊戲處理
      try { rawSet.call(this, mapKey(this, k), v); }
      finally {
        if (track) { var cur = flat(k, String(v)); Object.keys(cur).forEach(function (a) { if (old[a] !== cur[a]) QA.achieve(GAME, a, cur[a]); }); }
      }
    };
  }

  // 有些遊戲一打開就會自動給一顆星，所以等學生真的操作過才開始記錄成就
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
        .then(function (d) { setFlag(true); setUser(d.user); meCache = Promise.resolve(d.user); return d.user; });
    },
    loginTeacher: function (username, password) {
      return call('/api/teacher/login', { method: 'POST', body: { username: username, password: password } })
        .then(function (d) { setFlag(true); setUser(d.user); meCache = Promise.resolve(d.user); return d.user; });
    },
    setupTeacher: function (setup, username, password) {
      return call('/api/teacher/setup', { method: 'POST', body: { setup: setup, username: username, password: password } })
        .then(function (d) { setFlag(true); setUser(d.user); meCache = Promise.resolve(d.user); return d.user; });
    },
    logout: function () {
      meCache = null;
      return call('/api/logout', { method: 'POST', body: {} }).catch(function () {}).then(function () { setFlag(false); setUser(null); });
    },
    progress: function () { return call('/api/progress'); },
    visit: function (game) {
      if (!hasFlag()) return Promise.resolve(false);
      return call('/api/visit', { method: 'POST', body: { game: game } }).then(function () { return true; },
        function (e) { if (e.status === 401) setFlag(false); return false; });
    },
    achieve: function (game, key, value) {
      if (!hasFlag() || !UID || !touched) return Promise.resolve(false);
      key = String(key).toLowerCase(); value = value == null ? null : String(value);
      var id = game + '|' + key;
      if (sent[id] === value) return Promise.resolve(false); // 每一格動畫都呼叫也只送一次
      sent[id] = value;
      var q = queue(); q[id] = { g: game, k: key, v: value }; lset(QK, JSON.stringify(q));
      flush();
      return Promise.resolve(true);
    },
    /* 成就的中文說明，給學生頁和老師頁用 */
    achText: function (list) {
      var N = { quiz: '測驗', found: '收集', year: '達成任務', orbit: '站位成功', build: '組裝完成', align: '校正完成', balance: '平衡完成', tail: '甩出潮汐尾', thief: '星星小偷', calm: '毫髮無傷', wall: '水爬滿牆壁', drink: '用吸管喝光', search: '平均誤差',
        guess: '猜測', nets: '展開圖', lock: '潮汐鎖定', half: '過半抵達', solved: '全對', distance: '量出距離', target: '打靶',
        wobble: '讓水球晃動', split: '拆成小水珠', merge: '合而為一', juice: '柳橙汁水球',
        eat: '鴨子吃掉飼料', kick: '看鴨子踢球', sleep: '看鴨子睡覺', pet: '摸鴨子', scare: '嚇到鴨子', eye: '用鴨眼看世界', fetch: '鴨子叼木樁回窩' };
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
    if (!u || u.kind !== 'student') return;
    if (u.id && u.id !== UID) { // 裝置上記的人和實際登入的人不同：重新載入一次，改用正確的存檔
      var once; try { once = sessionStorage.getItem('qa-reload'); sessionStorage.setItem('qa-reload', '1'); } catch (e) { once = '1'; }
      UID = null;
      if (once !== '1') { location.reload(); return; }
    } else { try { sessionStorage.removeItem('qa-reload'); } catch (e) {} flush(); }
    QA.visit(GAME);
  });
})();
