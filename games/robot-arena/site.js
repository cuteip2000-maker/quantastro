/* 好奇島登入版：登入、接續碼、存檔都用網站的 qa.js，規則和其他遊戲一樣。
   沒登入：先建立存檔（暱稱、角色、年級）、輸入接續碼、班級登入，或按「先不用，直接玩」。
   機器人和進度整份存在 robot-arena-stars，星星存在 robot-stars，qa.js 會替每個人分開存，並同步到伺服器。
   換裝置時把兩邊合起來：聯賽、答題、友誼賽取多的，同學的機器人放在一起，裝扮用比較新的。
   知道是誰、存檔也接回來之後，才載入 main.js 開始遊戲。 */
(()=>{
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,KEY='robot-arena-stars';
const ss={get(k){try{const v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}catch(e){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}};
const late=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
const fmtC=c=>c.slice(0,3)+'-'+c.slice(3),el=(t,s)=>{const e=document.createElement(t);if(s)e.textContent=s;return e;};
const arr=v=>Array.isArray(v)?v:[],num=v=>Number.isFinite(v)&&v>0?v:0;
/* 包成一段文字再存，伺服器才會整份換成新的。內容沒變就不用再送一次 */
const read=()=>{try{let v=JSON.parse(localStorage.getItem(KEY));if(typeof v==='string')v=JSON.parse(v);return v&&typeof v==='object'?v:null;}catch(e){return null;}};
const same=(a,b)=>JSON.stringify({...a,t:0})===JSON.stringify({...b,t:0});
const box={read,write(o){const p=read();if(p&&same(p,o))return;try{localStorage.setItem(KEY,JSON.stringify(JSON.stringify({...o,t:Date.now()})));}catch(e){}}};
function join(a,b){if(!a||!b)return a||b;if(num(b.t)>num(a.t))[a,b]=[b,a];const o={...a};for(const k of['w','ok','fr'])o[k]=Math.max(num(a[k]),num(b[k]));o.q=[...new Set([...arr(a.q),...arr(b.q)])].sort((x,y)=>x-y);o.pals=[...new Set([...arr(a.pals),...arr(b.pals)])].slice(0,24);return o;}
/* 先記住這台的，接回伺服器的之後再合起來 */
async function pull(){const mine=read(),ch=await late(QA.pullSaves(),6000),o=join(read(),mine);if(o)box.write(o);return ch;}

let loaded=null,fresh=0;
const SITE=window.SITE={box,user:null,off:false,ready:false,
  async boot(){
    /* 這裡會自己接回存檔，qa.js 就不用再接一次、重新載入一次 */
    ss.set('qa-pulled:robot-arena','1');
    let flag=null;try{flag=localStorage.getItem('qa-login');}catch(e){}
    this.user=await late(QA.me().catch(()=>null),8000);try{this.off=!this.user&&flag==='1'&&localStorage.getItem('qa-login')==='1';}catch(e){}
    if(this.user&&this.user.kind!=='teacher')await pull();
    if(this.user||this.off||ss.get('robot-arena-skip'))await this.play();else{show('#load',false);show('#acc',true);}},
  main(){return loaded=loaded||new Promise((ok,no)=>{const s=el('script');s.src=window.MAIN_JS;s.onload=ok;s.onerror=()=>{loaded=null;no();};document.body.append(s);});},
  /* 進到可以進工房的畫面 */
  async play(){const u=this.user,A=$('#acct'),g=u&&u.kind==='guest';show('#acc',false);show('#load',true);$('#load').textContent='正在準備機器人…';
    try{await this.main();}catch(e){$('#load').textContent='遊戲沒有載入成功，請重新整理這一頁。';return;}
    if(!fresh&&!read()){fresh=1;const n=g?u.nickname:u&&u.kind==='student'?u.seat+'號機':u?'老師機':'';if(n&&!badNick(n))$('#nick').value=S.n=n;const i=g?QAV.grades.indexOf(u.grade):-1;if(i>=0)$('#levels').children[i<6?0:i<9?1:2].click();}
    A.replaceChildren(el('b',g?u.nickname:u&&u.kind==='student'?`${u.className}・${u.seat} 號`:u?'老師試玩':this.off?'離線遊玩':'還沒登入'));
    if(u){if(u.kind!=='teacher'){const a=el('a','我的存檔');a.href='../account/';A.append(a);}const o=el('button','登出');o.type='button';o.onclick=async()=>{o.disabled=true;await QA.logout();location.reload();};A.append(o);}
    else if(!this.off){const o=el('button','建立存檔');o.type='button';o.onclick=()=>{show('#form',false);show('#acc',true);};A.append(o);}
    const c=g?QA.guestCode():null;$('#note').replaceChildren(...(this.off?['現在連不上伺服器，進度先存在這台裝置，連上後會自動補存。']:c?['接續碼 ',el('strong',fmtC(c)),'，請抄下來，換裝置就能接著玩。']:!u?['進度只留在這台裝置，建立存檔才能換裝置玩。']:u.kind==='student'?['進度會存進班級帳號。用共用電腦的話，玩完記得登出。']:[]));
    show('#load',false);show('#form',true);this.ready=true;}};
/* 切走時馬上送出；離開一陣子再回來，先接回別台裝置的新進度 */
let gone=0;const synced=()=>SITE.ready&&SITE.user&&SITE.user.kind!=='teacher';
addEventListener('pagehide',()=>{if(synced())QA.flushSaves().catch(()=>{});});
document.addEventListener('visibilitychange',async()=>{if(!synced())return;if(document.hidden){gone=Date.now();QA.flushSaves().catch(()=>{});return;}
  if(Date.now()-gone<30000)return;await pull();const o=read();if(o&&(num(o.w)>S.w||arr(o.q).length>S.q.length||num(o.fr)>S.fr||arr(o.pals).length>S.pals.length||phase!=='fight'&&o.t>gone))reloadSave();});

const pick={avatar:null,site:null};
function sitePick(q,list,key,f){for(const v of list){const b=el('button');b.type='button';b.setAttribute('aria-pressed',false);f(b,v);b.onclick=()=>{pick[key]=v.id;for(const o of $(q).children)o.setAttribute('aria-pressed',o===b);};$(q).append(b);}}
function tab(code){$('#tabNew').setAttribute('aria-pressed',!code);$('#tabCode').setAttribute('aria-pressed',code);show('#newForm',!code);show('#codeForm',code);}
$('#tabNew').onclick=()=>tab(false);$('#tabCode').onclick=()=>tab(true);
sitePick('#avPick',QAV.avatars,'avatar',(b,v)=>{b.innerHTML=v.svg;b.append(el('span',v.name));});
sitePick('#sgPick',QAV.grades.map(id=>({id})),'site',(b,v)=>b.textContent=v.id);
$('#newForm').onsubmit=async e=>{e.preventDefault();const nickname=$('#gNick').value.trim(),m=$('#newMsg'),b=$('#newBtn'),bad=QAV.checkNick(nickname)||(!pick.avatar?'請選一個角色':!pick.site?'請選年級，題目會配合難度':'');m.textContent=bad;if(bad)return;
  b.disabled=true;b.textContent='建立存檔中…';try{await QA.startGuest({nickname,avatar:pick.avatar,grade:pick.site});SITE.ready=false;location.reload();}
  catch(err){m.textContent=err.message+(err.status?'':'。也可以先按「先不用，直接玩」。');b.disabled=false;b.textContent='建立存檔';}};
$('#skipBtn').onclick=()=>{ss.set('robot-arena-skip','1');SITE.play();};
/* 我有接續碼：先問「是你嗎？」，再接回 */
let pv=null;const normC=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
$('#gCode').oninput=e=>{const c=normC(e.target.value).slice(0,6);e.target.value=c.length>3?fmtC(c):c;pv=null;show('#found',false);$('#codeBtn').textContent='找出我的存檔';$('#codeMsg').textContent='';};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const c=normC($('#gCode').value),m=$('#codeMsg'),b=$('#codeBtn');m.textContent='';if(c.length!==6){m.textContent='接續碼是 6 個英文字母或數字';return;}
  b.disabled=true;try{if(!pv){pv=await QA.resumeGuest(c,false);$('#found').textContent=`${pv.nickname}（${pv.grade}），是你嗎？`;show('#found',true);b.textContent='是我，接回存檔';}else{await QA.resumeGuest(c,true);SITE.ready=false;location.reload();return;}}
  catch(err){pv=null;show('#found',false);b.textContent='找出我的存檔';m.textContent=err.message;}b.disabled=false;};
SITE.boot();
})();
