/* 好奇島登入版：登入、接續碼、存檔都用網站的 qa.js，規則和其他遊戲一樣。
   沒登入：先建立存檔（暱稱、角色、年級）、輸入接續碼、班級登入，或按「先不用，直接玩」。
   原尺寸的照片只留在這台裝置（alien-survey-save）。會同步到伺服器的有：
     alien-stars                          每種生物幾顆星，學習歷程用這一份算星星，只會變多
     alien-survey-stars                   圖鑑進度（文字）
     alien-heavy-stars、alien-light-stars  兩顆星球的縮小照片（文字）
   換裝置時把兩邊的圖鑑合起來：星星取多的，照片用拿到比較多星的那張。
   知道是誰、存檔也接回來之後，才載入 main.js 開始遊戲。 */
(()=>{
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,FULL='alien-survey-save',META='alien-survey-stars',STAR='alien-stars',PICS=['alien-heavy-stars','alien-light-stars'];
const ss={get(k){try{const v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}catch(e){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}};
const late=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
const fmtC=c=>c.slice(0,3)+'-'+c.slice(3),el=(t,s)=>{const e=document.createElement(t);if(s)e.textContent=s;return e;};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null;
/* 圖鑑和照片包成一段文字再存，伺服器才會整份換成新的 */
const rd=k=>{try{let v=JSON.parse(localStorage.getItem(k));if(typeof v==='string')v=JSON.parse(v);return obj(v);}catch(e){return null;}};
const wr=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(JSON.stringify({...o,t:Date.now()})));}catch(e){}};
const NOPIC="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%234a2f50'/%3E%3Ctext x='200' y='160' font-size='24' fill='%23e9c9dc' text-anchor='middle' font-family='sans-serif'%3E照片在另一台裝置%3C/text%3E%3C/svg%3E";

/* 把同步回來的圖鑑併進手上這份 */
function join(o){const m=rd(META);if(!m||!obj(m.f)||(m.r||0)<(o.r||0))return o;const pics={};for(const k of PICS){const p=rd(k);if(p&&(p.r||0)===(m.r||0))Object.assign(pics,obj(p.f));}
  if((m.r||0)>(o.r||0)){o.f={};o.r=m.r;}
  if(!Object.keys(o.f).length){o.a=m.a|0;o.p=m.p|0;}o.tut=Math.max(o.tut|0,m.tut|0);if(m.candy)o.candy=1;
  for(const l of LIFE){const c=m.f[l.id];if(!Array.isArray(c))continue;const s=Math.min(3,Math.max(1,c[0]|0)),q=Math.min(2,Math.max(0,c[1]|0)),e=o.f[l.id],img=/^data:image\//.test(pics[l.id])?pics[l.id]:null;
    if(!e)o.f[l.id]={s,q,img:img||NOPIC};else{if(s>e.s||e.img===NOPIC){if(img)e.img=img;}e.s=Math.max(e.s,s);e.q=Math.max(e.q,q);}}
  return o;}

/* 縮到 3600 個字以內，一顆星球五張才放得進一格存檔 */
const small={};
async function shrink(src){const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');let out='';for(const[w,q]of[[240,.6],[240,.45],[200,.45],[160,.45],[120,.4],[96,.35],[80,.3]]){c.width=w;c.height=w*3/4;c.getContext('2d').drawImage(i,0,0,w,w*3/4);out=c.toDataURL('image/webp',q);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/jpeg',q);if(out.length<=3600)break;}return out.length<=3800?out:'';}
let picBusy=Promise.resolve();
function sendPics(o){picBusy=picBusy.then(async()=>{for(const p of[0,1]){const old=rd(PICS[p]),same=old&&(old.r||0)===(o.r||0),f=same&&obj(old.f)?{...old.f}:{};let ch=!same&&!!old;
    for(const l of LIFE.filter(l=>l.p===p)){const e=o.f[l.id];if(!e||e.img===NOPIC||small[l.id]===e.img||e.img===f[l.id])continue;try{const v=await shrink(e.img);small[l.id]=e.img;if(v&&v!==f[l.id]){f[l.id]=v;ch=true;}}catch(x){}}
    if(ch)wr(PICS[p],{r:o.r||0,f});}}).catch(()=>{});return picBusy;}

let last='',loaded=null;
const meta=o=>({a:o.a,p:o.p,tut:o.tut,candy:o.candy?1:0,r:o.r||0,f:Object.fromEntries(Object.entries(o.f).map(([k,v])=>[k,[v.s,v.q]]))});
const SITE=window.SITE={user:null,off:false,ready:false,
  write(o){const m=meta(o),j=JSON.stringify(m);if(j!==last){last=j;wr(META,m);}
    let old={};try{old=obj(JSON.parse(localStorage.getItem(STAR)))||{};}catch(e){}const L={...obj(old.level)};let up=0;LIFE.forEach((l,i)=>{const v=o.f[l.id]?Math.min(3,o.f[l.id].s):0;if(v>(Number(L[i])||0)){L[i]=v;up=1;}});if(up)try{localStorage.setItem(STAR,JSON.stringify({level:L}));}catch(e){}
    sendPics(o);},
  async boot(){
    /* 這裡會自己接回存檔，qa.js 就不用再接一次、重新載入一次 */
    ss.set('qa-pulled:alien-survey','1');
    let flag=null;try{flag=localStorage.getItem('qa-login');}catch(e){}
    this.user=await late(QA.me().catch(()=>null),8000);try{this.off=!this.user&&flag==='1'&&localStorage.getItem('qa-login')==='1';}catch(e){}
    if(this.user&&this.user.kind!=='teacher')await late(QA.pullSaves(),6000);
    if(this.user||this.off||ss.get('alien-survey-skip'))await this.play();else{show('#load',false);show('#acc',true);}},
  main(){return loaded=loaded||new Promise((ok,no)=>{const s=el('script');s.src=window.MAIN_JS;s.onload=ok;s.onerror=()=>{loaded=null;no();};document.body.append(s);});},
  /* 進到可以出發的畫面 */
  async play(){const u=this.user,A=$('#acct'),g=u&&u.kind==='guest';show('#acc',false);show('#load',true);$('#load').textContent='正在準備探測車…';
    if(!loaded){let o=null;try{o=obj(JSON.parse(localStorage.getItem(FULL)));}catch(e){}o=o||{a:0,p:0,f:{},tut:0};if(!obj(o.f))o.f={};join(o);try{localStorage.setItem(FULL,JSON.stringify(o));}catch(e){}}
    try{await this.main();}catch(e){$('#load').textContent='遊戲沒有載入成功，請重新整理這一頁。';return;}
    if(Object.keys(sv.f).length)this.write(sv);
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
$('#skipBtn').onclick=()=>{ss.set('alien-survey-skip','1');SITE.play();};
/* 我有接續碼：先問「是你嗎？」，再接回 */
let pv=null;const normC=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
$('#gCode').oninput=e=>{const c=normC(e.target.value).slice(0,6);e.target.value=c.length>3?fmtC(c):c;pv=null;show('#found',false);$('#codeBtn').textContent='找出我的存檔';$('#codeMsg').textContent='';};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const c=normC($('#gCode').value),m=$('#codeMsg'),b=$('#codeBtn');m.textContent='';if(c.length!==6){m.textContent='接續碼是 6 個英文字母或數字';return;}
  b.disabled=true;try{if(!pv){pv=await QA.resumeGuest(c,false);$('#found').textContent=`${pv.nickname}（${pv.grade}），是你嗎？`;show('#found',true);b.textContent='是我，接回存檔';}else{await QA.resumeGuest(c,true);SITE.ready=false;location.reload();return;}}
  catch(err){pv=null;show('#found',false);b.textContent='找出我的存檔';m.textContent=err.message;}b.disabled=false;};
SITE.boot();
})();
