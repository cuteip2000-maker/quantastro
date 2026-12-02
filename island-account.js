/* 好奇島的帳號功能：登入（班級學生或訪客）後，探索護照改用帳號裡的紀錄（換裝置也看得到）
   沒有登入時維持原本的做法，只記在這台裝置；第一次來會問要不要開始冒險 */
(function () {
  if (!window.QA || typeof ZONES === 'undefined') return;
  var FILE2U = {};
  Object.keys(GAME_FILES).forEach(function (u) { FILE2U[GAME_FILES[u].replace(/\.html$/, '')] = u; });
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  var css = document.createElement('style');
  css.textContent = '.qa-side{display:flex;flex-direction:column;align-items:flex-end;gap:6px}' +
    '.qa-acct{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:6px;font:700 13px/1.4 "Noto Sans TC",sans-serif}' +
    '.qa-acct a,.qa-acct button{background:var(--paper,#fff);border:2px solid var(--ink,#2f4a6d);border-radius:999px;padding:2px 11px;color:inherit;text-decoration:none;cursor:pointer;font:inherit;display:inline-flex;align-items:center;gap:6px}' +
    '.qa-acct .me{background:#fff2b8}.qa-acct .me svg,.qa-acct .me img{width:22px;height:22px;border-radius:50%;margin-left:-6px}' +
    '.qa-wel{position:fixed;inset:0;z-index:50;background:rgba(15,25,50,.55);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.qa-wel .box{background:var(--paper,#fffaf0);color:var(--ink,#2f4a6d);border:3px solid var(--ink,#2f4a6d);border-radius:20px;box-shadow:0 6px 0 var(--ink,#2f4a6d);max-width:420px;width:100%;padding:22px 20px;text-align:center;font-family:"Noto Sans TC",sans-serif}' +
    '.qa-wel h2{margin:4px 0 6px;font-size:24px}.qa-wel p{margin:0 0 14px;font-size:15px;line-height:1.6}' +
    '.qa-wel .faces{display:flex;justify-content:center;gap:6px;margin-bottom:6px}.qa-wel .faces svg,.qa-wel .faces img{width:44px;height:44px;border-radius:50%}' +
    '.qa-wel a,.qa-wel button{display:block;width:100%;margin-top:8px;padding:10px;border-radius:12px;border:2px solid var(--ink,#2f4a6d);background:#fff;color:inherit;font:700 16px/1.3 "Noto Sans TC",sans-serif;text-decoration:none;cursor:pointer}' +
    '.qa-wel .go{background:#ffd166}.qa-wel .skip{border:0;background:none;font-weight:500;font-size:14px;text-decoration:underline}';
  document.head.appendChild(css);

  var pass = document.querySelector('.pass');
  var side = document.createElement('div'); side.className = 'qa-side';
  pass.parentNode.insertBefore(side, pass); side.appendChild(pass);
  var acct = document.createElement('div'); acct.className = 'qa-acct'; side.appendChild(acct);
  var foot = document.querySelector('.foot');
  var W = 'qa-welcome-seen';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function welcome() {
    if (lsGet(W) || !window.QAV) return;
    var d = document.createElement('div'); d.className = 'qa-wel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '開始冒險');
    d.innerHTML = '<div class="box"><div class="faces">' + QAV.avatars.slice(0, 4).map(function (a) { return a.svg; }).join('') + '</div><h2>歡迎來到好奇島！</h2>' +
      '<p>取一個暱稱、選角色，玩過的遊戲和星星都會幫你存起來，換裝置也接得回來。</p>' +
      '<a class="go" href="../account/?tab=new&next=island">開始新的冒險</a><a href="../account/?tab=resume&next=island">我有接續碼</a><a href="../account/?tab=class&next=island">班級登入</a>' +
      '<button class="skip" type="button">先不用，直接逛逛</button></div>';
    document.body.appendChild(d);
    var close = function () { lsSet(W, '1'); d.remove(); };
    d.querySelector('.skip').onclick = close;
    d.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { lsSet(W, '1'); }); });
    d.addEventListener('click', function (e) { if (e.target === d) close(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
  }
  function guestUI() {
    acct.innerHTML = '<a href="../account/?tab=new&next=island">開始冒險，存下進度</a><a href="../account/?tab=resume&next=island">我有接續碼</a>';
    if (foot) foot.textContent = '沒有存檔時，「探索護照」只記在這台裝置的瀏覽器裡。開始冒險或班級登入後會存起來，換電腦也看得到。';
  }
  function rerender() { updPass(); show((location.hash || '').slice(1) || ZONES[0].id); }

  QA.me().then(function (u) {
    if (!u || (u.kind !== 'student' && u.kind !== 'guest')) { guestUI(); welcome(); return; }
    var g = u.kind === 'guest';
    var label = g ? (window.QAV ? QAV.svg(u.avatar) : '') + esc(u.nickname) + ' 的存檔' : esc(u.className) + ' · ' + u.seat + ' 號的學習歷程';
    acct.innerHTML = '<a class="me" href="../account/">' + label + '</a><button type="button">登出</button>';
    acct.querySelector('button').onclick = function () {
      QA.logout().then(function () {
        seen = new Set();
        try { seen = new Set(JSON.parse(localStorage.getItem('island-seen') || '[]')); } catch (e) {}
        saveSeen = function () { try { localStorage.setItem('island-seen', JSON.stringify(Array.from(seen))); } catch (e) {} };
        guestUI(); rerender();
      });
    };
    if (foot) foot.textContent = g ? '「探索護照」存在你的存檔裡，換裝置時用接續碼接回。用共用電腦的話，玩完記得登出。' : '你已登入，「探索護照」存在你的帳號裡。用共用電腦的話，玩完記得登出。';
    // 訪客第一次在這台裝置使用：把原本只記在這台裝置的探索護照帶進存檔
    var impK = 'qa-seen-imp:' + u.id, local = [];
    try { local = JSON.parse(localStorage.getItem('island-seen') || '[]'); } catch (e) {}
    var imp = g && !lsGet(impK) && local.length ? QA.visits(local.map(function (k) { return (GAME_FILES[k] || '').replace(/\.html$/, ''); }).filter(Boolean)).then(function () { lsSet(impK, '1'); }) : Promise.resolve();
    if (g && !local.length) lsSet(impK, '1');
    // 登入時，護照只顯示帳號裡的紀錄，不把這台電腦上別人的紀錄算進來
    saveSeen = function () {};
    seen = new Set();
    rerender();
    imp.then(function () { return QA.progress(); }).then(function (d) {
      d.progress.forEach(function (p) { var k = FILE2U[p.game]; if (k) seen.add(k); });
      rerender();
    }, function () {});
    QA.pullSaves();
  });
})();
