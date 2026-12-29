/* 好奇島登入版：登入、接續碼、存檔都用網站的 qa.js，規則和其他遊戲一樣。
   沒登入：先建立存檔（暱稱、角色、年級）、輸入接續碼、班級登入，或按「先不用，直接玩」。
   完整的存檔在這台裝置（gravity-race-save）。會同步到伺服器的有：
     gravity-stars                 四條賽道各幾顆星，學習歷程用這一份算星星，只會變多
     gravity-race-stars            設定、每條賽道的排行榜和最遠一跳（文字）
     gravity-<賽道>-stars          每條賽道最佳紀錄的路線，給幽靈車用（文字）
   換裝置時把兩邊合起來：星星和跳遠取多的，排行榜一起排，路線留比較快的那條。
   知道是誰、存檔也接回來之後，才載入 main.js 開始遊戲。 */
(()=>{
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,FULL='gravity-race-save',META='gravity-race-stars',STAR='gravity-stars',GH=id=>'gravity-'+id+'-stars',PREF=['a','c','k','mode','lv','n','v','f'];
const ss={get(k){try{const v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}catch(e){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}};
const late=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
const fmtC=c=>c.slice(0,3)+'-'+c.slice(3),el=(t,s)=>{const e=document.createElement(t);if(s)e.textContent=s;return e;};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null,num=(v,d=0)=>Number.isFinite(v)?v:d;
/* 包成一段文字再存，伺服器才會整份換成新的。內容沒變就不用再送一次 */
const rd=k=>{try{let v=JSON.parse(localStorage.getItem(k));if(typeof v==='string')v=JSON.parse(v);return obj(v);}catch(e){return null;}};
const wr=(k,o)=>{const p=rd(k);if(p){delete p.t;if(JSON.stringify(p)===JSON.stringify(o))return;}try{localStorage.setItem(k,JSON.stringify(JSON.stringify({...o,t:Date.now()})));}catch(e){}};

/* 排行榜：同一個暱稱只留最快的一次，最多 6 名（和 main.js 一樣） */
function board(...L){const by={};for(const r of L.flat()){if(!obj(r)||typeof r.n!=='string'||!(r.t>0))continue;if(!by[r.n]||r.t<by[r.n].t)by[r.n]={n:r.n.slice(0,16),t:+r.t,a:num(r.a)&3,c:num(r.c)&7,v:num(r.v)&3};}return Object.values(by).sort((a,b)=>a.t-b.t).slice(0,6);}
/* 把同步回來的存檔併進手上這份 */
function join(o){const m=rd(META);if(!obj(o.rec))o.rec={};if(!obj(o.seen))o.seen={};
  if(m){if(!Object.keys(o.rec).length)for(const k of PREF)if(m[k]!==undefined)o[k]=m[k];Object.assign(o.seen,obj(m.seen));}
  for(const{id}of TRACKS){const a=obj(o.rec[id]),b=m&&obj(m.rec)&&obj(m.rec[id]),g=rd(GH(id)),gg=g&&typeof g.p==='string'&&g.p&&g.tm>0?{n:String(g.n||''),a:num(g.a)&3,c:num(g.c)&7,v:num(g.v)&3,t:g.tm,p:g.p}:null;if(!a&&!b&&!gg)continue;
    const r=o.rec[id]=a||{st:0,b:[],g:null,j:0};if(b){r.st=Math.min(3,Math.max(num(r.st),num(b.st)));r.j=Math.max(num(r.j),num(b.j));r.b=board(r.b||[],Array.isArray(b.b)?b.b:[]);}
    if(gg&&(!r.g||!r.g.p||gg.t<r.g.t))r.g=gg;}
  return o;}

let loaded=null;
const SITE=window.SITE={user:null,off:false,ready:false,
  write(o){const m={};for(const k of PREF)m[k]=o[k];m.seen=o.seen;m.rec=Object.fromEntries(Object.entries(o.rec).map(([k,r])=>[k,{st:r.st,j:Math.round((r.j||0)*10)/10,b:r.b}]));wr(META,m);
    for(const{id}of TRACKS){const g=o.rec[id]&&o.rec[id].g;if(g&&g.p&&g.p.length<18000)wr(GH(id),{n:g.n,a:g.a,c:g.c,v:g.v,tm:g.t,p:g.p});}
    let old={};try{old=obj(JSON.parse(localStorage.getItem(STAR)))||{};}catch(e){}const L={...obj(old.level)};let up=0;TRACKS.forEach((t,i)=>{const v=o.rec[t.id]?Math.min(3,num(o.rec[t.id].st)):0;if(v>(Number(L[i])||0)){L[i]=v;up=1;}});if(up)try{localStorage.setItem(STAR,JSON.stringify({level:L}));}catch(e){}},
  async boot(){
    /* 這裡會自己接回存檔，qa.js 就不用再接一次、重新載入一次 */
    ss.set('qa-pulled:gravity-race','1');
    let flag=null;try{flag=localStorage.getItem('qa-login');}catch(e){}
    this.user=await late(QA.me().catch(()=>null),8000);try{this.off=!this.user&&flag==='1'&&localStorage.getItem('qa-login')==='1';}catch(e){}
    if(this.user&&this.user.kind!=='teacher')await late(QA.pullSaves(),6000);
    if(this.user||this.off||ss.get('gravity-race-skip'))await this.play();else{show('#load',false);show('#acc',true);}},
  main(){return loaded=loaded||new Promise((ok,no)=>{const s=el('script');s.src=window.MAIN_JS;s.onload=ok;s.onerror=()=>{loaded=null;no();};document.body.append(s);});},
  /* 進到可以出發的畫面 */
  async play(){const u=this.user,A=$('#acct'),g=u&&u.kind==='guest';show('#acc',false);show('#load',true);$('#load').textContent='正在準備賽車…';
    if(!loaded){let o=null;try{o=obj(JSON.parse(localStorage.getItem(FULL)));}catch(e){}if(o||rd(META)){o=join(o||{});try{localStorage.setItem(FULL,JSON.stringify(o));}catch(e){}}}
    try{await this.main();}catch(e){$('#load').textContent='遊戲沒有載入成功，請重新整理這一頁。';return;}
    if(u&&!sv.n)sv.n=(g?u.nickname:u.kind==='student'?u.seat+' 號':'老師').slice(0,8);$('#nm').value=sv.n;
    if(Object.keys(sv.rec).length)this.write(sv);
    if(u&&u.kind!=='teacher')$('#bdL+small').textContent='這是你存檔裡的紀錄，換裝置也看得到。';
    A.replaceChildren(el('b',g?u.nickname:u&&u.kind==='student'?`${u.className}・${u.seat} 號`:u?'老師試玩':this.off?'離線遊玩':'還沒登入'));
    if(u){if(u.kind!=='teacher'){const a=el('a','我的存檔');a.href='../account/';A.append(a);}const o=el('button','登出');o.type='button';o.onclick=async()=>{o.disabled=true;await QA.logout();location.reload();};A.append(o);}
    else if(!this.off){const o=el('button','建立存檔');o.type='button';o.onclick=()=>{show('#form',false);show('#acc',true);};A.append(o);}
    const c=g?QA.guestCode():null;$('#note').replaceChildren(...(this.off?['現在連不上伺服器，紀錄先存在這台裝置，連上後會自動補存。']:c?['接續碼 ',el('strong',fmtC(c)),'，請抄下來，換裝置就能接回紀錄。']:!u?['紀錄只留在這台裝置，建立存檔才能換裝置玩。']:u.kind==='student'?['紀錄會存進班級帳號。用共用電腦的話，玩完記得登出。']:[]));
    show('#load',false);show('#form',true);this.ready=true;}};
/* 切走時馬上送出；離開一陣子再回來，先接回別台裝置的新紀錄 */
let gone=0;const synced=()=>SITE.ready&&SITE.user&&SITE.user.kind!=='teacher';
addEventListener('pagehide',()=>{if(synced())QA.flushSaves().catch(()=>{});});
document.addEventListener('visibilitychange',async()=>{if(!synced())return;if(document.hidden){gone=Date.now();QA.flushSaves().catch(()=>{});return;}
  if(Date.now()-gone<30000)return;if(await late(QA.pullSaves(),6000)){join(sv);save();titleUI();}});

const pick={avatar:null,site:null};
function sitePick(q,list,key,f){for(const v of list){const b=el('button');b.type='button';b.setAttribute('aria-pressed',false);f(b,v);b.onclick=()=>{pick[key]=v.id;for(const o of $(q).children)o.setAttribute('aria-pressed',o===b);};$(q).append(b);}}
function tab(code){$('#tabNew').setAttribute('aria-pressed',!code);$('#tabCode').setAttribute('aria-pressed',code);show('#newForm',!code);show('#codeForm',code);}
$('#tabNew').onclick=()=>tab(false);$('#tabCode').onclick=()=>tab(true);
sitePick('#avPick',QAV.avatars,'avatar',(b,v)=>{b.innerHTML=v.svg;b.append(el('span',v.name));});
sitePick('#sgPick',QAV.grades.map(id=>({id})),'site',(b,v)=>b.textContent=v.id);
$('#newForm').onsubmit=async e=>{e.preventDefault();const nickname=$('#gNick').value.trim(),m=$('#newMsg'),b=$('#newBtn'),bad=QAV.checkNick(nickname)||(!pick.avatar?'請選一個角色':!pick.site?'請選年級':'');m.textContent=bad;if(bad)return;
  b.disabled=true;b.textContent='建立存檔中…';try{await QA.startGuest({nickname,avatar:pick.avatar,grade:pick.site});SITE.ready=false;location.reload();}
  catch(err){m.textContent=err.message+(err.status?'':'。也可以先按「先不用，直接玩」。');b.disabled=false;b.textContent='建立存檔';}};
$('#skipBtn').onclick=()=>{ss.set('gravity-race-skip','1');SITE.play();};
/* 我有接續碼：先問「是你嗎？」，再接回 */
let pv=null;const normC=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
$('#gCode').oninput=e=>{const c=normC(e.target.value).slice(0,6);e.target.value=c.length>3?fmtC(c):c;pv=null;show('#found',false);$('#codeBtn').textContent='找出我的存檔';$('#codeMsg').textContent='';};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const c=normC($('#gCode').value),m=$('#codeMsg'),b=$('#codeBtn');m.textContent='';if(c.length!==6){m.textContent='接續碼是 6 個英文字母或數字';return;}
  b.disabled=true;try{if(!pv){pv=await QA.resumeGuest(c,false);$('#found').textContent=`${pv.nickname}（${pv.grade}），是你嗎？`;show('#found',true);b.textContent='是我，接回存檔';}else{await QA.resumeGuest(c,true);SITE.ready=false;location.reload();return;}}
  catch(err){pv=null;show('#found',false);b.textContent='找出我的存檔';m.textContent=err.message;}b.disabled=false;};
SITE.boot();
})();
