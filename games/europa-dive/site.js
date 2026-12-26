/* 好奇島登入版：登入、接續碼、存檔都用網站的 qa.js，規則和其他遊戲一樣。
   沒登入：先建立存檔（暱稱、角色、年級）、輸入接續碼、班級登入，或按「先不用，直接玩」。
   原尺寸的照片只留在這台裝置（europa-dive-save）。會同步到伺服器的有：
     europa-stars                          每種生物幾顆星（採到 1、答對 2、一次答對 3），學習歷程用這一份，只會變多
     europa-dive-stars                   圖鑑、升級和礦石（文字）
     europa-ice-stars、europa-deep-stars  前四種和後四種生物的縮小照片（文字）
   換裝置時把兩邊合起來：圖鑑都留，升級取高的，礦石用比較新的那份。
   知道是誰、存檔也接回來之後，才載入 main.js 開始遊戲。 */
(()=>{
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,FULL='europa-dive-save',META='europa-dive-stars',STAR='europa-stars',PICS=['europa-ice-stars','europa-deep-stars'];
const ss={get(k){try{const v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}catch(e){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}};
const late=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
const fmtC=c=>c.slice(0,3)+'-'+c.slice(3),el=(t,s)=>{const e=document.createElement(t);if(s)e.textContent=s;return e;};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null;
/* 圖鑑和照片包成一段文字再存，伺服器才會整份換成新的 */
const rd=k=>{try{let v=JSON.parse(localStorage.getItem(k));if(typeof v==='string')v=JSON.parse(v);return obj(v);}catch(e){return null;}};
const wr=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(JSON.stringify({...o,t:Date.now()})));}catch(e){}};
const NOPIC="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%230a3246'/%3E%3Ctext x='200' y='160' font-size='24' fill='%239fdbe8' text-anchor='middle' font-family='sans-serif'%3E照片在另一台裝置%3C/text%3E%3C/svg%3E";

/* 把同步回來的存檔併進手上這份：圖鑑合起來，升級取高的，礦石看哪一份比較新 */
const num=v=>Number.isFinite(v)&&v>0?v:0;
function join(o){const m=rd(META);if(!m||!obj(m.f)||num(m.r)<num(o.r))return o;const pics={};for(const k of PICS){const p=rd(k);if(p&&num(p.r)===num(m.r))Object.assign(pics,obj(p.f));}
  if(num(m.r)>num(o.r)){o.f={};o.r=m.r;o.ore=o.got=o.pod=o.seen=o.t=o.best=o.done=o.mt=0;o.up={};}
  if(num(m.mt)>num(o.mt)){o.ore=Math.floor(num(m.ore));o.a=m.a|0;o.pod=m.pod|0;o.mt=m.mt;}
  o.up=obj(o.up)||{};const u=obj(m.up)||{};for(const k in UPS)o.up[k]=Math.min(UPS[k].v.length-1,Math.max(num(o.up[k])|0,num(u[k])|0));
  for(const k of['got','seen','best','done'])o[k]=Math.max(num(o[k]),num(m[k]));o.t=Math.max(num(o.t),num(m.tt));o.seen=Math.min(2,o.seen);o.pod=Math.min(o.seen,num(o.pod));
  for(const l of SPECIES){if(!(l.id in m.f))continue;const q=Math.min(2,num(m.f[l.id])|0),e=o.f[l.id],img=/^data:image\//.test(pics[l.id])?pics[l.id]:null;
    if(!e)o.f[l.id]={q,img:img||NOPIC};else{if(e.img===NOPIC&&img)e.img=img;e.q=Math.max(num(e.q),q);}}
  return o;}

/* 縮到 3600 個字以內，四張放一格存檔 */
const small={};
async function shrink(src){const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');let out='';for(const[w,q]of[[240,.6],[240,.45],[200,.45],[160,.45],[120,.4],[96,.35],[80,.3]]){c.width=w;c.height=w*3/4;c.getContext('2d').drawImage(i,0,0,w,w*3/4);out=c.toDataURL('image/webp',q);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/jpeg',q);if(out.length<=3600)break;}return out.length<=3800?out:'';}
let picBusy=Promise.resolve();
function sendPics(o){picBusy=picBusy.then(async()=>{for(const p of[0,1]){const old=rd(PICS[p]),same=old&&(old.r||0)===(o.r||0),f=same&&obj(old.f)?{...old.f}:{};let ch=!same&&!!old;
    for(const l of SPECIES.filter((l,i)=>(i>3?1:0)===p)){const e=o.f[l.id];if(!e||e.img===NOPIC||small[l.id]===e.img||e.img===f[l.id])continue;try{const v=await shrink(e.img);small[l.id]=e.img;if(v&&v!==f[l.id]){f[l.id]=v;ch=true;}}catch(x){}}
    if(ch)wr(PICS[p],{r:o.r||0,f});}}).catch(()=>{});return picBusy;}

let last='',loaded=null;
const meta=o=>({a:o.a,ore:o.ore,got:o.got,up:o.up,pod:o.pod,seen:o.seen,best:Math.round(o.best*10)/10,done:o.done,mt:o.mt||0,r:o.r||0,tt:o.t,f:Object.fromEntries(Object.entries(o.f).map(([k,v])=>[k,v.q]))});
const SITE=window.SITE={user:null,off:false,ready:false,
  write(o){const m=meta(o),j=JSON.stringify(m);if(j!==last){last=j;wr(META,m);}
    let old={};try{old=obj(JSON.parse(localStorage.getItem(STAR)))||{};}catch(e){}const L={...obj(old.level)};let up=0;SPECIES.forEach((l,i)=>{const v=o.f[l.id]?Math.min(3,1+o.f[l.id].q):0;if(v>(Number(L[i])||0)){L[i]=v;up=1;}});if(up)try{localStorage.setItem(STAR,JSON.stringify({level:L}));}catch(e){}
    sendPics(o);},
  async boot(){
    /* 這裡會自己接回存檔，qa.js 就不用再接一次、重新載入一次 */
    ss.set('qa-pulled:europa-dive','1');
    let flag=null;try{flag=localStorage.getItem('qa-login');}catch(e){}
    this.user=await late(QA.me().catch(()=>null),8000);try{this.off=!this.user&&flag==='1'&&localStorage.getItem('qa-login')==='1';}catch(e){}
    if(this.user&&this.user.kind!=='teacher')await late(QA.pullSaves(),6000);
    if(this.user||this.off||ss.get('europa-dive-skip'))await this.play();else{show('#load',false);show('#acc',true);}},
  main(){return loaded=loaded||new Promise((ok,no)=>{const s=el('script');s.src=window.MAIN_JS;s.onload=ok;s.onerror=()=>{loaded=null;no();};document.body.append(s);});},
  /* 進到可以出發的畫面 */
  async play(){const u=this.user,A=$('#acct'),g=u&&u.kind==='guest';show('#acc',false);show('#load',true);$('#load').textContent='正在準備潛艇…';
    if(!loaded){let o=null;try{o=obj(JSON.parse(localStorage.getItem(FULL)));}catch(e){}o=o||{a:0,f:{}};if(!obj(o.f))o.f={};join(o);try{localStorage.setItem(FULL,JSON.stringify(o));}catch(e){}}
    try{await this.main();}catch(e){$('#load').textContent='遊戲沒有載入成功，請重新整理這一頁。';return;}
    if(Object.keys(sv.f).length||sv.got)this.write(sv);
    A.replaceChildren(el('b',g?u.nickname:u&&u.kind==='student'?`${u.className}・${u.seat} 號`:u?'老師試玩':this.off?'離線遊玩':'還沒登入'));
    if(u){if(u.kind!=='teacher'){const a=el('a','我的存檔');a.href='../account/';A.append(a);}const o=el('button','登出');o.type='button';o.onclick=async()=>{o.disabled=true;await late(picBusy,3000);await QA.logout();location.reload();};A.append(o);}
    else if(!this.off){const o=el('button','建立存檔');o.type='button';o.onclick=()=>{show('#form',false);show('#acc',true);};A.append(o);}
    const c=g?QA.guestCode():null;$('#note').replaceChildren(...(this.off?['現在連不上伺服器，圖鑑先存在這台裝置，連上後會自動補存。']:c?['接續碼 ',el('strong',fmtC(c)),'，請抄下來，換裝置就能接回圖鑑。']:!u?['圖鑑只留在這台裝置，建立存檔才能換裝置玩。']:u.kind==='student'?['圖鑑會存進班級帳號。用共用電腦的話，玩完記得登出。']:[]));
    show('#load',false);show('#form',true);this.ready=true;}};
/* 切走時馬上送出；離開一陣子再回來，先接回別台裝置的新進度，才不會用舊的蓋掉 */
let gone=0;const synced=()=>SITE.ready&&SITE.user&&SITE.user.kind!=='teacher';
addEventListener('pagehide',()=>{if(synced())QA.flushSaves().catch(()=>{});});
document.addEventListener('visibilitychange',async()=>{if(!synced())return;if(document.hidden){gone=Date.now();QA.flushSaves().catch(()=>{});return;}
  if(Date.now()-gone<30000)return;if(await late(QA.pullSaves(),6000)){join(sv);save();titleUI();hud();}});

const pick={avatar:null,site:null};
function sitePick(q,list,key,f){for(const v of list){const b=el('button');b.type='button';b.setAttribute('aria-pressed',false);f(b,v);b.onclick=()=>{pick[key]=v.id;for(const o of $(q).children)o.setAttribute('aria-pressed',o===b);};$(q).append(b);}}
function tab(code){$('#tabNew').setAttribute('aria-pressed',!code);$('#tabCode').setAttribute('aria-pressed',code);show('#newForm',!code);show('#codeForm',code);}
$('#tabNew').onclick=()=>tab(false);$('#tabCode').onclick=()=>tab(true);
sitePick('#avPick',QAV.avatars,'avatar',(b,v)=>{b.innerHTML=v.svg;b.append(el('span',v.name));});
sitePick('#sgPick',QAV.grades.map(id=>({id})),'site',(b,v)=>b.textContent=v.id);
$('#newForm').onsubmit=async e=>{e.preventDefault();const nickname=$('#gNick').value.trim(),m=$('#newMsg'),b=$('#newBtn'),bad=QAV.checkNick(nickname)||(!pick.avatar?'請選一個角色':!pick.site?'請選年級':'');m.textContent=bad;if(bad)return;
  b.disabled=true;b.textContent='建立存檔中…';try{await QA.startGuest({nickname,avatar:pick.avatar,grade:pick.site});SITE.ready=false;location.reload();}
  catch(err){m.textContent=err.message+(err.status?'':'。也可以先按「先不用，直接玩」。');b.disabled=false;b.textContent='建立存檔';}};
$('#skipBtn').onclick=()=>{ss.set('europa-dive-skip','1');SITE.play();};
/* 我有接續碼：先問「是你嗎？」，再接回 */
let pv=null;const normC=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
$('#gCode').oninput=e=>{const c=normC(e.target.value).slice(0,6);e.target.value=c.length>3?fmtC(c):c;pv=null;show('#found',false);$('#codeBtn').textContent='找出我的存檔';$('#codeMsg').textContent='';};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const c=normC($('#gCode').value),m=$('#codeMsg'),b=$('#codeBtn');m.textContent='';if(c.length!==6){m.textContent='接續碼是 6 個英文字母或數字';return;}
  b.disabled=true;try{if(!pv){pv=await QA.resumeGuest(c,false);$('#found').textContent=`${pv.nickname}（${pv.grade}），是你嗎？`;show('#found',true);b.textContent='是我，接回存檔';}else{await QA.resumeGuest(c,true);SITE.ready=false;location.reload();return;}}
  catch(err){pv=null;show('#found',false);b.textContent='找出我的存檔';m.textContent=err.message;}b.disabled=false;};
SITE.boot();
})();
