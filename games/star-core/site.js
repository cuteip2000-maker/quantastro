/* 好奇島登入版：登入、接續碼和存檔都用網站的 qa.js，不需要別的帳號。
   存檔放在 star-core-stars，qa.js 會替每個人分開存，並同步到伺服器。
   沒登入也能直接玩，進度只留在這台裝置；之後建立存檔時 qa.js 會自動帶進去。 */
window.SITE={user:null,off:false,KEY:'star-core-stars',
  code(){return this.user&&this.user.kind==='guest'?QA.guestCode():null;},
  note(){const u=this.user;
    if(this.off)return'現在連不上伺服器，進度先存在這台裝置，連上後會自動補存。';
    if(!u)return'你還沒有建立存檔，進度只存在這台裝置。想換裝置繼續玩，請到好奇島「開始新的冒險」，這裡的進度會一起帶過去。';
    return u.kind==='guest'?(this.code()?'這就是你在好奇島的接續碼。換裝置時輸入它，就能接回進度。':'進度存在你的好奇島存檔裡。這台裝置沒有記下接續碼，可以到「我的存檔」換一組新碼。'):'進度存在你的班級帳號裡，換裝置登入就能繼續。用共用電腦的話，玩完記得登出。';},
  read(){try{let v=JSON.parse(localStorage.getItem(this.KEY));if(typeof v==='string')v=JSON.parse(v);return v&&typeof v==='object'?fixSave(v):null;}catch(e){return null;}},
  /* 包成一段文字再存，伺服器合併存檔時才會整份換成新的，不會把兩份混在一起 */
  write(o){try{localStorage.setItem(this.KEY,JSON.stringify(JSON.stringify(o)));return true;}catch(e){return false;}}};
Save.begin=function(code,data){lastRaw='';this.code=code;this.cur=data;this.local();};
/* 內容沒變就不更新時間：另一台裝置開著沒玩時，才不會用舊進度蓋掉新的 */
let lastRaw='';
Save.local=function(){if(!this.cur)return false;const raw=JSON.stringify({...this.cur,t:0});if(raw===lastRaw)return true;this.cur.t=Date.now();const ok=SITE.write(this.cur);if(ok)lastRaw=raw;return ok;};
Save.touch=function(now){const ok=this.local();if(now&&SITE.user)QA.flushSaves().catch(()=>{});return ok;};

const ss={get(k){try{const v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}catch(e){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}};
const band=g=>{const i=QAV.grades.indexOf(g);return i<0?'j':i<6?'e':i<9?'j':'h';};
const go=s=>enter('SITE',s);
Object.assign(pick,{avatar:null,site:null});

function siteTitle(){
  const u=SITE.user,s=SITE.read(),guest=u&&u.kind==='guest',stu=u&&u.kind==='student',tea=u&&u.kind==='teacher';
  const inn=guest||stu||tea||SITE.off;
  $('#acct').replaceChildren();
  if(inn){const w=el('b','',guest?u.nickname+' 的存檔':stu?`${u.className}・${u.seat} 號`:tea?'老師試玩':'離線遊玩');$('#acct').append(w);
    if(guest||stu){const a=el('a','','我的存檔');a.href='../account/';const o=el('button','','登出');o.type='button';o.onclick=async()=>{o.disabled=true;await QA.logout();location.reload();};$('#acct').append(a,o);}}
  $('#acct').hidden=!inn;$('.tabs').hidden=!!inn;if(inn)tab(true);
  for(const id of['#nickBox','#avBox','#sgBox','#moreBox'])$(id).hidden=!!inn;
  $('#gr3Box').hidden=!(stu||tea||SITE.off);
  $('#contBox').hidden=!s;if(s){$('#contBtn').textContent=`繼續：${s.nick}（${s.lv} 級）`;$('#contBtn').onclick=()=>go(s);}
  $('#newBtn').textContent=s&&inn?'放棄舊進度，重新開始':'出發冒險！';$('#newBtn').className=s&&inn?'sec':'main';sure=false;
}
showLast=siteTitle;
let sure=false;
const hero1=(n,g)=>newSave(cleanNick(n)||'旅人',pick.cls,pick.color,g);
$('#newForm').onsubmit=async e=>{e.preventDefault();const m=$('#newMsg'),u=SITE.user,b=$('#newBtn');m.textContent='';
  if(u||SITE.off){
    if(SITE.read()&&!sure){sure=true;b.textContent='舊的進度會不見，再按一次確定';return;}
    if(!(u&&u.kind==='guest')&&!pick.grade){m.textContent='選一下你現在讀國小、國中還是高中以上，題目會配合難度';return;}
    document.activeElement.blur();go(hero1(u&&u.kind==='guest'?u.nickname:u&&u.kind==='student'?u.seat+'號':u?'老師':'旅人',u&&u.kind==='guest'?band(u.grade):pick.grade));return;}
  const nickname=$('#nick').value.trim(),bad=QAV.checkNick(nickname);
  if(bad){m.textContent=bad;return;}if(!pick.avatar){m.textContent='請選一個角色';return;}if(!pick.site){m.textContent='請選年級，題目會配合難度';return;}
  b.disabled=true;b.textContent='建立存檔中…';
  try{const r=await QA.startGuest({nickname,avatar:pick.avatar,grade:pick.site});ss.set('star-core-new',JSON.stringify(hero1(r.user.nickname,band(pick.site))));location.reload();}
  catch(err){m.textContent=err.message+(err.status?'':'。也可以先按「先不用，直接玩」。');b.disabled=false;b.textContent='出發冒險！';}};
$('#skipBtn').onclick=()=>{document.activeElement.blur();go(SITE.read()||hero1('旅人'+String(Math.floor(Math.random()*90)+10),pick.site?band(pick.site):'j'));};

/* 我有接續碼：先問「是你嗎？」，再接回 */
let pv=null;
$('#code').oninput=e=>{const c=normCode(e.target.value).slice(0,6);e.target.value=c.length>3?fmtCode(c):c;pv=null;$('#found').hidden=true;$('#codeBtn').textContent='找出我的存檔';$('#codeMsg').textContent='';};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const c=normCode($('#code').value),m=$('#codeMsg'),b=$('#codeBtn');m.textContent='';if(c.length!==6){m.textContent='接續碼是 6 個英文字母或數字';return;}
  b.disabled=true;
  try{if(!pv){pv=await QA.resumeGuest(c,false);const f=$('#found');f.textContent=`${pv.nickname}（${pv.grade}），是你嗎？`;f.hidden=false;b.textContent='是我，接回存檔';}
    else{await QA.resumeGuest(c,true);ss.set('star-core-go','1');location.reload();return;}}
  catch(err){pv=null;$('#found').hidden=true;b.textContent='找出我的存檔';m.textContent=err.message;}
  b.disabled=false;};

group('#avPick',QAV.avatars,'avatar',(b,v)=>{b.innerHTML=v.svg;b.append(el('span','',v.name));});
group('#sgPick',QAV.grades.map(id=>({id})),'site',(b,v)=>b.textContent=v.id);

(async()=>{
  const late=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
  let flag=null;try{flag=localStorage.getItem('qa-login');}catch(e){}
  SITE.user=await late(QA.me().catch(()=>null),8000);
  try{SITE.off=!SITE.user&&flag==='1'&&localStorage.getItem('qa-login')==='1';}catch(e){}
  const inn=SITE.user&&SITE.user.kind!=='teacher';if(inn)await late(QA.pullSaves(),6000);
  $('#wait').hidden=true;$('#startIn').hidden=false;if(play)return;siteTitle();
  const nu=ss.get('star-core-new'),g=ss.get('star-core-go');
  if(inn&&nu){try{go(fixSave(JSON.parse(nu)));}catch(e){}}else if(inn&&g){const s=SITE.read();if(s)go(s);}
})();
