/* 遊戲流程和操作介面。S 是整座小鎮的狀態，規則都在 data.js。 */
const $=s=>document.querySelector(s),show=(q,v)=>{$(q).hidden=!v;},put=(q,s)=>{const e=typeof q==='string'?$(q):q;if(e.textContent!==s)e.textContent=s;};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('mars-town-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('mars-town-'+k,JSON.stringify(v));}catch(e){}},del(k){try{localStorage.removeItem('mars-town-'+k);}catch(e){}}};
/* 存檔放哪裡：以後做好奇島登入版時由 site.js 接手（SITE.box），其他時候存在這台裝置 */
const depot=self.SITE&&SITE.box||{read:()=>ls.get('save',null),write:o=>ls.set('save',o),clear:()=>ls.del('save')};
const SOL=50; /* 1 倍速時，一個火星日是幾秒 */
let S,map,F,phase='title',spd=1,modal=0,place1=null,spotAt=null,look=null,run=true,last=0,time=0,saveT=0,hudT=0,TH={},open='',bigT=0,mouse=false;

/* ---- 圖示 ---- */
const svg=p=>`<svg viewBox="0 0 32 32" aria-hidden="true">${p}</svg>`;
const IC={bat:svg('<path d="M18 2 6 18h8l-2 12 14-18h-9z" fill="#ffd23c"/>'),water:svg('<path d="M16 2c6 8 10 12 10 18a10 10 0 0 1-20 0C6 14 10 10 16 2z" fill="#4db8ec"/><path d="M11 20a5 5 0 0 0 4 5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>'),oxy:svg('<circle cx="12" cy="17" r="9.5" fill="#b9f0e4"/><circle cx="23" cy="10" r="6" fill="#7fd9c4"/><circle cx="24" cy="24" r="4" fill="#dffaf3"/><circle cx="9" cy="13.500" r="2.400" fill="#fff"/>'),food:svg('<path d="M9 28C3 20 6 11 14 11s12 9 5 16c-3 3-8 3-10 1z" fill="#ff8a4a" transform="rotate(28 14 19)"/><path d="M19 12c-1-5 1-9 3-10 0 3 1 4 1 4s2-2 5-2c-1 4-4 8-9 8z" fill="#7cc242"/>'),mat:svg('<rect x="2" y="18" width="13" height="9" rx="2" fill="#e88a5c"/><rect x="17" y="18" width="13" height="9" rx="2" fill="#d9714a"/><rect x="9.500" y="7" width="13" height="9" rx="2" fill="#f2a274"/>'),folk:svg('<circle cx="16" cy="11" r="7.500" fill="#dff6ff"/><circle cx="16" cy="11.500" r="5" fill="#f7a34a"/><path d="M5 30c0-8 5-11 11-11s11 3 11 11z" fill="#ff6f6f"/>'),mood:svg('<circle cx="16" cy="16" r="13" fill="#ffd23c"/><circle cx="11.500" cy="13" r="2" fill="#4a1f1a"/><circle cx="20.500" cy="13" r="2" fill="#4a1f1a"/><path class="m" d="M10 19q6 6 12 0" stroke="#4a1f1a" stroke-width="2.600" fill="none" stroke-linecap="round"/>')};
const CHIPS=[['bat','電'],['water','水'],['oxy','氧氣'],['food','食物'],['mat','建材'],['folk','居民'],['mood','心情']],chip={};
for(const[k,n]of CHIPS){const b=document.createElement('button');b.type='button';b.title=n;b.innerHTML=IC[k]+'<b></b><span></span>';b.onclick=()=>panel(k==='folk'||k==='mood'?'moodP':k==='mat'?'tray':'work');chip[k]={b,v:b.querySelector('b'),s:b.querySelector('span'),n};$('#res').append(b);}

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false),beat=0;
function tone(f,f2,d=.15,ty='triangle',v=.13,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.13,i*g));
const SFX={tap:()=>tone(520,700,.07,'sine',.08),build:()=>{tone(150,70,.18,'square',.05);arp([392,523,659]);},no:()=>tone(220,140,.22,'square',.05),wipe:()=>tone(900,1500,.16,'sine',.09),fix:()=>arp([660,880],.12),mis:()=>arp([523,659,784,1047],.24,.1),alarm:()=>arp([740,587,740,587],.2,.2),ship:()=>{tone(70,140,2.6,'sawtooth',.05);tone(90,60,3,'triangle',.1);},win:()=>arp([523,659,784,1047,784,1047,1319],.35,.13),sad:()=>arp([440,370,311],.3,.18)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC&&AC.state==='suspended')AC.resume();put('#mute',muted?'出聲':'靜音');}
/* 背景音樂：慢慢的木琴，晚上低一點，沙塵暴時換成風聲般的低音 */
setInterval(()=>{if(!AC||muted||document.hidden||phase!=='play'||!F)return;const sc=[220,247,294,330,392,440,494,588],r=[0,3,1,4][(beat>>3)%4],n=S.t%1>DAY?.5:1;if(beat%8===0)tone(sc[r]/2,sc[r]/2,3,'sine',F.st?.07:.045);if(!F.st&&Math.random()<.5){const f=sc[(r+[0,2,4,7][beat%4])%8]*n*2;tone(f,f,.7,'sine',.026);}beat++;},400);
addEventListener('pointerdown',sound);addEventListener('keydown',sound);$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);sound();};

/* ---- 訊息 ---- */
function news(s){const p=document.createElement('p');p.textContent=s;const n=$('#news');n.append(p);while(n.children.length>3)n.firstChild.remove();setTimeout(()=>p.remove(),5200);}
function big(s,t=2.6){put('#big',s);$('#big').classList.add('on');bigT=t;}

/* ---- 標題 ---- */
const load=()=>revive(depot.read()),save=auto=>{if(!S||phase!=='play')return;depot.write(S,auto===1);tally();};addEventListener('pagehide',()=>save());document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
/* 星星另外存一份，放棄小鎮也不會不見。回傳每一類幾顆 */
function tally(){let o={};try{o=JSON.parse(localStorage.getItem('town-stars'))||{};}catch(e){}const L={...o.level};let up=0;const a=STARS.map(([,f],i)=>{const w=Math.min(3,Number(L[i])||0),v=phase==='play'?f(S):0;if(v>w){L[i]=v;up+=v-w;}return Math.max(v,w);});if(up){try{localStorage.setItem('town-stars',JSON.stringify({level:L}));}catch(e){}news(`得到 ${up} 顆星星 ★`);}return a;}
/* 三分鐘沒有人操作，小鎮先暫停，等人回來 */
let seen=0;for(const n of['pointerdown','pointermove','keydown','wheel'])addEventListener(n,()=>{seen=time;},{capture:true,passive:true});
let kept=null,lv=ls.get('lv',1);
LV.forEach((l,i)=>{const b=document.createElement('button');b.type='button';b.textContent=l.n;b.setAttribute('aria-pressed',i===lv);b.onclick=()=>{lv=i;ls.set('lv',i);[...$('#lvs').children].forEach((o,j)=>o.setAttribute('aria-pressed',i===j));};$('#lvs').append(b);});
const badName=s=>{const n=Array.from(s).length;return n<1||n>6?'小鎮名字要 1 到 6 個字':/[<>&"'`\\/\u0000-\u001f\u200b-\u200f\u202a-\u202e]/.test(s)?'名字不能有特殊符號':'';};
/* 標題背景是一座示範小鎮 */
function demo(){const D=newState({seed:5,name:'火星小鎮',t:.17,mood:90}),m=mapOf(5);D.res.mat=9999;const L=[['hab',5,6],['hab',7,6],['green',6,5],['park',6,7],['hab',5,5],['oxy',7,5],['green',5,7],['solar',8,5],['solar',8,6],['solar',9,6],['solar',9,5],['well',4,5],['mine',4,8],['tank',4,6],['reactor',8,8],['radar',3,6],['hab',7,4],['recycle',6,4],['battery',8,4],['fix',5,8],['hab',5,4],['green',4,4],['park',4,7],['well',6,3],['solar',9,4]];for(const[id,x,y]of L){if(m[cellOf(x,y)]!=='pad'&&m[cellOf(x,y)]!=='base'){m[cellOf(x,y)]='';build(D,m,BI[id],x,y);}}while(D.folk.length<16){const f=newFolk(D);D.folk.push(f);place(D,f);}return[D,m];}
function toTitle(){phase='title';document.body.className='title';kept=load();const d=demo();S=d[0];map=d[1];F=flow(S,map);buildTown(S,map);town.tag.visible=false;setPlace(null);panel('');show('#hud',false);show('#ev',false);modal=0;show('#title',true);show('#fresh',!kept);show('#reset',!!kept);put('#play',kept?`繼續經營${kept.name}`:'登陸火星');put('#star',kept?`第 ${Math.floor(kept.t)+1} 天，${kept.folk.length} 位居民，${LV[kept.lv].n}難度`:'');{const a=tally();put('#stars',a.some(v=>v)?'星星　'+STARS.map(([n],i)=>n+' '+'★'.repeat(a[i])+'☆'.repeat(3-a[i])).join('　'):'');}if(!kept&&!$('#nm').value)$('#nm').value='紅沙鎮';Object.assign(V,{x:-1,z:1,d:44,yaw:.6,p:.56});size();}
$('#form').onsubmit=e=>{e.preventDefault();sound();let s=kept;if(!s){const n=$('#nm').value.normalize('NFKC').replace(/\s+/g,'').trim(),bad=badName(n);put('#nmMsg',bad||'1 到 6 個字，請不要用真實姓名。');if(bad){$('#nm').focus();return;}s=newState({name:n,lv});}document.activeElement.blur();start(s);};
let sure=0;$('#reset').onclick=()=>{if(!sure){sure=1;put('#reset','確定嗎？小鎮會消失，再按一次');setTimeout(()=>{sure=0;put('#reset','放棄這座小鎮，重新開始');},5000);return;}sure=0;put('#reset','放棄這座小鎮，重新開始');depot.clear();toTitle();};
function start(s){seen=time;S=s;map=mapOf(S.seed);F=flow(S,map);buildTown(S,map);phase='play';document.body.className='';show('#title',false);show('#hud',true);setSpd(1);home();size();hud();save();if(!S.b.length)big(`歡迎來到${S.name}！`,3);}
/* 開場鏡頭：登陸艇和最近的冰層都要看得到 */
function home(){const tall=innerWidth<innerHeight;Object.assign(V,{x:1,z:1,d:tall?46:36,yaw:.45,p:.86});if(S.b.length)return;let q=null,bd=99;map.forEach((m,i)=>{const x=i%N-MID,y=(i/N|0)-MID,d=Math.hypot(x,y);if(m==='ice'&&d<bd){bd=d;q=[x,y];}});if(q){V.x=q[0]*C*.45;V.z=q[1]*C*.45;}}
$('#quit').onclick=()=>{save();toTitle();};

/* ---- 時間 ---- */
function setSpd(n){spd=n;document.querySelectorAll('.spd button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===n));}
document.querySelectorAll('.spd button').forEach(b=>b.onclick=()=>{setSpd(+b.dataset.s);SFX.tap();});
/* 第一座建築蓋好以前，時間不會走，可以慢慢看 */
const waiting=()=>!S.b.length;
function happen(L){for(const[k,v]of L){const o=v&&v.t!==undefined&&town.b.get(v);
  if(k==='broke'){news(BL[v.t].n+'故障了，點它來修理');SFX.no();}
  if(k==='fixed'){news('維修人員修好了'+BL[v.t].n);SFX.fix();}
  if(k==='wiped'&&o)burst(o.position.x,1.6,o.position.z,['#e8a87a','#fff'],8);
  if(k==='warn'){big('發現沙塵暴！',3);SFX.alarm();}
  if(k==='storm'){big('沙塵暴來了！',2.6);SFX.alarm();}
  if(k==='calm'){big('撐過沙塵暴了！',3);SFX.mis();if(S.b.some(x=>x.t===0&&x.d>.3))news('太陽能板蓋滿沙塵，點一下就能擦乾淨');}
  if(k==='ship'){rocketGo();SFX.ship();const t=['mat','water','oxy','food'].filter(r=>v.got[r]).map(r=>RN[r]+' '+v.got[r]*BOX[r]);setTimeout(()=>{if(phase!=='play')return;syncFolk(1);if(v.nw.length)news('歡迎新居民：'+v.nw.map(f=>f.n).join('、'));if(t.length)news('火箭送來'+t.join('、'));},spd>1?1800:4200);}
  if(k==='sos'){big(`${RN[v]}用光了！救援艙送來一些`,3.4);SFX.alarm();}
  if(k==='leave'){syncFolk();news(v.n+'心情太差，搭火箭回地球了');SFX.sad();}
  if(k==='mission'){news(`完成「${v.t}」，得到建材 ${v.g}`);SFX.mis();}
  if(k==='event')evShow(v);if(k==='win')setTimeout(win,900);}}

/* ---- 事件 ---- */
const EN={water:'水',oxy:'氧氣',food:'食物',mat:'建材',bat:'電',mood:'心情'},eff=e=>Object.entries(e).map(([k,v])=>`${EN[k]} ${v>0?'+':'−'}${Math.abs(v)}`).join('，')||'沒有變化';
function dialog(on){modal=on?1:0;show('#ev',on);if(on){setPlace(null);panel('');}}
function evShow(i){const e=EV[i];dialog(1);put('#evT',e.t);put('#evQ',e.q);put('#evF','');show('#evX',false);const A=$('#evA');A.textContent='';e.a.forEach(([t,x,r],n)=>{const b=document.createElement('button');b.type='button';const ok=evOk(S,x);b.disabled=!ok;const s=document.createElement('span');s.textContent=ok?eff(x):eff(x)+'（不夠）';b.append(t,s);b.onclick=()=>{evDo(S,i,n);SFX.fix();A.textContent='';put('#evQ',r);put('#evF','真實的火星：'+e.f);show('#evX',true);$('#evX').focus();hud();};A.append(b);});}
$('#evX').onclick=()=>{dialog(0);save();};
function win(){if(phase!=='play')return;const n=stars(S);dialog(1);SFX.win();const h=$('#evT');h.textContent='';const s=document.createElement('span');s.className='st';s.textContent='★'.repeat(n)+'☆'.repeat(3-n);h.append(s,S.name+'落成了！');put('#evQ',`你花了 ${Math.ceil(S.won)} 天，讓 ${S.folk.length} 位居民在火星安心住下來，撐過 ${S.storms} 場沙塵暴${S.sos?`，求救過 ${S.sos} 次`:'，一次都沒有求救'}。`);$('#evA').textContent='';put('#evF',n===3?'三顆星全部拿到了！還可以繼續把小鎮蓋得更大。':`想拿三顆星：${[S.sos?'整局不求救':'',S.mood<70?'落成時心情 70 以上':''].filter(Boolean).join('，')}。`);show('#evX',true);$('#evX').focus();for(let i=0;i<5;i++)setTimeout(()=>burst((Math.random()-.5)*14,7,(Math.random()-.5)*14,['#ffd23c','#ee6a4d','#4fc0a4','#fff'],24,7),i*350);}

/* ---- 面板 ---- */
const PANELS=['tray','work','shipP','moodP','look'];
function panel(id){const same=open===id;open=same?'':id;for(const p of PANELS)show('#'+p,p===open);document.body.classList.toggle('open',!!open);show('#dock',!place1&&open!=='tray'&&!(open&&innerWidth<=700));if(open!=='look')look=null;if(open)setPlace(null);if(phase==='play'){SFX.tap();fill();}}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>panel(''));
$('#bBuild').onclick=()=>panel('tray');$('#bWork').onclick=()=>panel('work');$('#bShip').onclick=()=>panel('shipP');
/* 蓋東西 */
const card={};function makeCards(){BL.forEach((b,i)=>{const e=document.createElement('button');e.type='button';const im=new Image;im.src=TH[b.id];im.alt='';const t=document.createElement('b'),c=document.createElement('em');t.append(b.n,c);c.textContent=b.c;c.title='建材';const u=document.createElement('span');u.style.fontWeight=800;u.textContent=[b.gen?`發電 ${b.gen}`:'',b.use?`用電 ${b.use}`:'',b.job?'要派人':''].filter(Boolean).join('，')||'不用電也不用人';const d=document.createElement('span');d.textContent=b.d;e.append(im,t,u,d);e.onclick=()=>{if(S.res.mat<b.c){SFX.no();news(`建材不夠，還差 ${Math.ceil(b.c-S.res.mat)}`);return;}setPlace(i);};card[b.id]=e;$('#items').append(e);});}
/* 分配：人力和電力 */
const rowEl={};function makeRows(){for(const g of[...JOBS,{id:'life',n:'生活設施'}]){const d=document.createElement('div');d.innerHTML='<div><b></b><small></small></div>';const R={d,n:d.querySelector('b'),s:d.querySelector('small')};R.n.textContent=g.n;if(g.b){const st=document.createElement('div');st.className='step';const mk=(t,v)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',g.n+(v>0?'多派 1 人':'少派 1 人'));b.onclick=()=>{setCrew(S,g.id,v)?SFX.tap():SFX.no();hud();};return b;};R.m=mk('−',-1);R.p=mk('+',1);R.o=document.createElement('output');st.append(R.m,R.o,R.p);d.append(st);}else d.append(document.createElement('i'));
    if(GRPS.includes(g.id)){const sg=document.createElement('div');sg.className='seg';sg.setAttribute('role','group');sg.setAttribute('aria-label',g.n+'的電力');R.pw=['關電','一半','全開'].map((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{S.pw[g.id]=i;SFX.tap();hud();};sg.append(b);return b;});d.append(sg);}rowEl[g.id]=R;$('#rows').append(d);}
  for(const[k,n]of[['bat','電'],...NEED]){const d=document.createElement('div');d.innerHTML='<span></span><span></span><b></b>';d.children[0].textContent=n;rowEl['s'+k]=d;$('#sum').append(d);}}
const f1=v=>(Math.round(v*10)/10).toString();
/* 火箭要載什麼 */
const CG=[['folk','居民','#ff8f7a'],['mat','建材','#dd7d4e'],['water','水','#4db8ec'],['oxy','氧氣','#7fd9c4'],['food','食物','#8ac44e']],cgEl={};
for(const[k,n]of CG){const d=document.createElement('div');d.innerHTML='<div><b></b><small></small></div><div class="step"></div>';d.querySelector('b').textContent=n;const mk=(t,v)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',n+(v>0?'多一箱':'少一箱'));b.onclick=()=>{const L=S.load;if(v<0){if(!L[k])return SFX.no();L[k]--;}else{if(k==='folk'&&L.folk>=seats(S))return SFX.no();const used=CG.reduce((a,[q])=>a+L[q],0);if(used>=boxes(S)){const q=['mat','food','water','oxy','folk'].find(q=>q!==k&&L[q]>0);if(!q)return SFX.no();L[q]--;}L[k]++;}SFX.tap();fill();};return b;};const o=document.createElement('output'),m=mk('−',-1),p=mk('+',1);d.lastChild.append(m,o,p);cgEl[k]={s:d.querySelector('small'),o,m,p};$('#cargo').append(d);}
function fill(){if(!S||!F)return;
  if(open==='tray'){const m=MIS[S.m],w=m&&m.b;for(const b of BL){card[b.id].classList.toggle('want',b.id===w);card[b.id].classList.toggle('poor',S.res.mat<b.c);}if(w&&fill.w!==w){fill.w=w;const e=card[w];$('#items').scrollLeft=e.offsetLeft-$('#items').offsetLeft-20;}}else fill.w='';
  if(open==='work'){const id=crew(S,'');put('#idle',`${S.folk.length} 位居民，${id} 位在休息`+(id?'，可以派去工作':''));const lab={well:['water','水'],oxy:['oxy','氧氣'],green:['food','食物'],mine:['mat','建材']};
    for(const j of JOBS){const R=rowEl[j.id],n=crew(S,j.id),mx=slots(S,j.id),l=lab[j.id];R.d.style.opacity=mx?1:.6;put(R.o,`${n}／${mx}`);R.m.disabled=!n;R.p.disabled=n>=mx||!id;put(R.s,!mx?`還沒有${BL[BI[j.b]].n}`:l?`每天做出${l[1]} ${f1(F.mk[l[0]])}`:n?'自動擦太陽能板、修理故障':'派人來才會動工');}
    for(const g of GRPS)rowEl[g].pw.forEach((b,i)=>b.setAttribute('aria-pressed',S.pw[g]===i));const ln=count(S,'park')+count(S,'recycle')+count(S,'radar');rowEl.life.d.style.opacity=ln?1:.6;put(rowEl.life.s,ln?'公園、淨水站、氣象站':'還沒有公園、淨水站或氣象站');
    const sb=rowEl.sbat;put(sb.children[1],`發電 ${f1(F.gen)}，用電 ${f1(F.use)}`);put(sb.children[2],F.gen>=F.use?'夠用':S.bat>0?`電池撐 ${f1(S.bat/(F.use-F.gen)/10)} 天`:'停電中');sb.className=F.gen<F.use&&S.bat<4?'bad':'';
    for(const[k]of NEED){const d=rowEl['s'+k],l=lasts(S,F,k);put(d.children[1],`每天做 ${f1(F.mk[k])}，用 ${f1(F.eat[k])}`);put(d.children[2],l>50?'夠用':`還有 ${f1(l)} 天`);d.className=l<1?'bad':'';}}
  if(open==='shipP'){const left=fitLoad(S),L=S.load,mx=boxes(S),st=seats(S);if(left){L.mat+=left;}put('#shipI',`還有 ${f1(Math.max(0,S.ship-S.t))} 天到。這班可以裝 ${mx} 箱，裝滿了再加，會先換掉建材。`);const C0=$('#crate');C0.textContent='';for(const[k,,c]of CG)for(let i=0;i<L[k];i++){const e=document.createElement('i');e.style.background=c;C0.append(e);}
    for(const[k]of CG){const e=cgEl[k];put(e.o,String(L[k]));e.m.disabled=!L[k]||k==='mat'&&L.mat===mx;e.p.disabled=k==='folk'?L.folk>=st:L[k]>=mx;put(e.s,k==='folk'?S.mood<35?'心情太差，沒有人想搬來':st?`空床 ${st} 張`:S.folk.length>=MAXP?`小鎮住滿了，最多 ${MAXP} 位`:'沒有空床，先蓋居住艙':`一箱 ${BOX[k]} 份`+(k!=='mat'&&lasts(S,F,k)<3?`，只剩 ${f1(lasts(S,F,k))} 天`:''));}}
  if(open==='moodP'){$('#moodB').style.width=S.mood+'%';const g=moodGoal(S,F),u=$('#why');put('#moodT',`居民的心情 ${Math.round(S.mood)}`);u.textContent='';const li=(s,v)=>{const l=document.createElement('li'),e=document.createElement('em');l.append(s,e);e.textContent=v>0?'+'+v:'−'+-v;if(v<0)l.className='no';u.append(l);};g.why.forEach(([v,s])=>li(s,v));if(!g.why.length){const l=document.createElement('li');l.textContent='蓋公園、多存一點糧食、留人休息，心情就會變好。';u.append(l);}
    const fu=$('#folk'),key=S.folk.map(f=>f.n+f.j).join();if(fu.dataset.k!==key){fu.dataset.k=key;fu.textContent='';for(const f of S.folk){const l=document.createElement('li'),s=document.createElement('small');s.textContent=(JOBS.find(j=>j.id===f.j)||{n:'休息'}).n;l.append(f.n,s);fu.append(l);}}}
  if(open==='look'&&look){const b=BL[look.t];put('#lookT',b.n);put('#lookD',b.d);const sp=b.spot&&map[cellOf(look.x,look.y)]===b.spot;put('#lookS',look.br?'故障了，現在沒有作用。':look.t===0?`沙塵蓋住 ${Math.round((look.d||0)*100)}%，現在發電 ${f1(6*(1-.8*(look.d||0))*light(S.t)*(1-.85*F.st))}`:sp?(b.spot==='ice'?'蓋在冰層上，產量最高。':'蓋在礦區上，產量最高。'):b.id==='battery'?`全鎮存了 ${Math.round(S.bat)}／${store(S)} 度電`:b.job?`${JOBS.find(j=>j.id===b.job).n}組有 ${crew(S,b.job)} 人`:'運作正常');const g=$('#lookG');put(g,look.br?'修理（建材 2）':look.t===0?'擦乾淨':b.job||b.grp?'去分配':'好');}}
$('#lookG').onclick=()=>{const x=look;if(!x)return;if(x.br||x.t===0){care(x,1);panel('');}else panel(BL[x.t].job||BL[x.t].grp?'work':'');};
let sureX=0;$('#lookX').onclick=()=>{if(!look)return;if(!sureX){sureX=1;put('#lookX',`拿回 ${Math.floor(BL[look.t].c/2)} 建材，確定？`);setTimeout(()=>{sureX=0;put('#lookX','拆掉');},3500);return;}sureX=0;put('#lookX','拆掉');const x=look;panel('');remove(S,x);const o=town.b.get(x);burst(o.position.x,1,o.position.z,['#e8a87a','#fff'],14);delB(x);SFX.no();hud();};
/* 擦沙塵、修理。回傳有沒有做事 */
function care(x,force){const o=town.b.get(x),p=o.position;if(x.br){if(S.res.mat<2){news('修理要 2 份建材');SFX.no();return true;}S.res.mat-=2;x.br=0;x.fx=0;SFX.fix();burst(p.x,2.4,p.z,['#ffd23c','#fff'],12);hud();return true;}
  if(x.t===0&&(x.d>.15||force)){if(F.st){news('沙塵暴還在吹，等它停了再擦');SFX.no();return true;}x.d=0;SFX.wipe();burst(p.x,1.9,p.z,['#e8a87a','#f6cda5','#fff'],16,5);return true;}return false;}

/* ---- 上方的數字 ---- */
function hud(){F=flow(S,map);const t=S.t,f=t%1;put('#day b',`第 ${Math.floor(t)+1} 天${f<DAY*.35?'早上':f<DAY*.75?'中午':f<DAY?'傍晚':'晚上'}`);$('#day i').style.background=f<DAY?`conic-gradient(#ffb52e ${f/DAY*360}deg,#ffe6b0 0)`:`conic-gradient(#8d86d6 ${(f-DAY)/(1-DAY)*360}deg,#3f3a5c 0)`;
  const set=(k,v,s,c='')=>{const e=chip[k];put(e.v,v);const q=s.split('，');if(e.q!==s){e.q=s;e.s.textContent='';if(q[1]){const i=document.createElement('i');i.textContent=q[0]+'，';e.s.append(i,q[1]);}else e.s.textContent=s;}if(e.b.className!==c)e.b.className=c;const a=`${e.n} ${v}，${s}`;if(e.a!==a)e.b.setAttribute('aria-label',e.a=a);},w=waiting();
  const net=F.gen-F.use;set('bat',`${Math.round(S.bat)}／${store(S)}`,F.k<1?'電，停電中':net>=0?S.bat>=store(S)-.5?'電，存滿了':'電，充電中':`電，撐 ${f1(S.bat/-net/10)} 天`,w?'':F.k<1?'bad':net<0&&S.bat/-net/10<.2?'low':'');
  for(const[k,n]of NEED){const l=lasts(S,F,k);set(k,`${Math.round(S.res[k])}／${caps(S)[k]}`,l>50?n+'，夠用':`${n}，${f1(l)} 天`,l<.8?'bad':l<1.8?'low':'');}
  set('mat',String(Math.floor(S.res.mat)),'建材');set('folk',`${S.folk.length}／${beds(S)}`,'居民');const md=Math.round(S.mood);set('mood',String(md),md>=70?'心情很好':md>=45?'心情普通':'心情不好',md<30?'bad':md<45?'low':'');chip.mood.b.querySelector('.m').setAttribute('d',md>=70?'M10 18q6 8 12 0':md>=45?'M10 20h12':'M10 23q6-6 12 0');
  const id=crew(S,''),em=$('#bWork em'),need=JOBS.some(j=>crew(S,j.id)<count(S,j.id));em.hidden=!(id&&need);put(em,String(id));put('#bShip small',`${f1(Math.max(0,S.ship-S.t))} 天後到`);
  const m=MIS[S.m];show('#mis',!!m);if(m){put('#misT',m.t);put('#misH',m.h);const[a,b]=m.n(S);$('#misB').style.width=cl(a/b*100,0,100)+'%';}$('#bBuild').classList.toggle('hint',!!m&&!!m.b&&S.m<2);$('#bShip').classList.toggle('hint',!!m&&m.p==='ship'&&!S.load.folk&&seats(S)>0);
  const s=S.storm,on=S.t>s.at;show('#storm',s.seen&&!!S.b.length);if(s.seen){$('#storm').classList.toggle('on',on);put('#storm b',on?`沙塵暴，還會吹 ${f1(Math.max(0,s.at+s.len-S.t))} 天`:`沙塵暴 ${f1(s.at-S.t)} 天後到`+(okCount(S,'radar')?`，會吹 ${f1(s.len)} 天`:''));$('#storm i').style.width=(on?(S.t-s.at)/s.len:1-(s.at-S.t)/warnDays(S))*100+'%';}
  fill();}
/* 居民頭上的話 */
const SAY=['今天天氣不錯','好想吃披薩','跳得好高！','地球在哪邊呢','這裡就是我家','沙子跑進鞋子了','夕陽是藍色的'];
function think(f){const r=[];if(S.res.water<=1)r.push('好渴喔');if(S.res.oxy<=1)r.push('有點喘');if(S.res.food<=1)r.push('肚子好餓');if(F.k<.99)r.push('怎麼停電了？');if(r.length)return r[Math.floor(Math.random()*r.length)];if(S.mood<40)return['想回地球','好累喔','想去公園'][Math.floor(Math.random()*3)];if(Math.random()<.4&&f.j)return{well:'挖到冰了！',oxy:'氧氣夠新鮮',green:'菜長高了',mine:'磚塊好漂亮',fix:'交給我修！'}[f.j];return SAY[Math.floor(Math.random()*SAY.length)];}

/* ---- 鏡頭和操作 ---- */
const V={x:0,z:0,d:36,yaw:.45,p:.86};
function camera(dt){if(phase==='title'){V.yaw+=dt*.035;}const c=V.d*Math.cos(V.p),t=phase==='title';cam.position.set(V.x+Math.sin(V.yaw)*c,1.5+V.d*Math.sin(V.p),V.z+Math.cos(V.yaw)*c);cam.lookAt(V.x,1.2,V.z);cam.userData.x=V.x;cam.userData.z=V.z;}
function size(){const w=innerWidth,h=innerHeight;R3.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?48:36;if(phase==='title')w>900?cam.setViewOffset(w,h,-w*.17,0,w,h):w<h?cam.setViewOffset(w,h,0,h*.12,w,h):cam.clearViewOffset();else w<h?cam.setViewOffset(w,h,0,-h*.07,w,h):cam.clearViewOffset();cam.updateProjectionMatrix();if(phase==='play')show('#dock',!place1&&open!=='tray'&&!(open&&w<=700));}
addEventListener('resize',size);
const RC=new T.Raycaster(),PL=new T.Plane(new T.Vector3(0,1,0),-.4),HIT=new T.Vector3();
function cellAt(px,py){RC.setFromCamera({x:px/innerWidth*2-1,y:1-py/innerHeight*2},cam);if(!RC.ray.intersectPlane(PL,HIT))return null;return[Math.round(HIT.x/C)+MID,Math.round(HIT.z/C)+MID];}
/* 點到建築：看射線打到哪一棟，屋頂也算 */
function pickB(px,py){RC.setFromCamera({x:px/innerWidth*2-1,y:1-py/innerHeight*2},cam);const bx=new T.Box3(),h=new T.Vector3();let best=null,bd=1e9;/* 「!」和「擦」的標示優先 */for(const[x,o]of town.b){const sp=o.userData.sp;if(!sp||!x.br&&!(x.d>.3))continue;const c=h.set(o.position.x,sp.position.y,o.position.z);if(RC.ray.distanceToPoint(c)<1){const d=c.distanceToSquared(cam.position);if(d<bd){bd=d;best=x;}}}if(best)return best;for(const[x,o]of town.b){bx.min.set(o.position.x-1.5,0,o.position.z-1.5);bx.max.set(o.position.x+1.5,2.6,o.position.z+1.5);if(RC.ray.intersectBox(bx,h)){const d=h.distanceToSquared(cam.position);if(d<bd){bd=d;best=x;}}}return best;}
function setPlace(i){if(i!==null){$('#c').focus({preventScroll:true});bigT=0;$('#big').classList.remove('on');}place1=i===null?null:{t:i};spotAt=null;setGhost(i===null?null:BL[i].id);$('#c').classList.toggle('put',i!==null);show('#placing',i!==null);show('#okay',false);if(i!==null){for(const p of PANELS)show('#'+p,false);open='';look=null;document.body.classList.remove('open');put('#placing b',BL[i].n);put('#placing span',BL[i].spot==='ice'?'選一格，藍色冰層產量最高':BL[i].spot==='ore'?'選一格，橘色礦區產量最高':'在地上選一格');}if(phase==='play')show('#dock',i===null&&!(open&&innerWidth<=700));}
function aim(c){if(!place1||!c)return;spotAt=c;const e=spotErr(S,map,place1.t,...c),out=c[0]<0||c[1]<0||c[0]>=N||c[1]>=N;if(!out)moveGhost(...c,!e);const b=BL[place1.t],sp=b.spot&&map[cellOf(...c)]===b.spot;put('#placing span',e||(sp?'這裡產量最高！':b.spot?'可以蓋，不過這裡產量普通':'可以蓋在這裡'));$('#okay').disabled=!!e;}
function doPlace(){if(!place1||!spotAt)return;const b=build(S,map,place1.t,...spotAt);if(!b){SFX.no();return;}addB(b);links();SFX.build();burst(X(b.x),.3,X(b.y),['#e8a87a','#f6cda5'],14);setPlace(null);hud();save();}
$('#okay').onclick=doPlace;$('#nope').onclick=()=>setPlace(null);
$('#turn').onclick=()=>{turnTo=(turnTo??V.yaw)+Math.PI/4;};let turnTo=null;
const cv=$('#c'),pt=new Map();let drag=null,pinch=null;
cv.addEventListener('pointerdown',e=>{if(phase!=='play'||modal)return;cv.setPointerCapture(e.pointerId);cv.focus({preventScroll:true});pt.set(e.pointerId,[e.clientX,e.clientY]);mouse=e.pointerType==='mouse';if(pt.size===1)drag={x:e.clientX,y:e.clientY,m:0,r:e.button===2||e.shiftKey};else if(pt.size===2){const[a,b]=[...pt.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0]),vd:V.d,vy:V.yaw};if(drag)drag.m=99;}});
const pan=(dx,dy)=>{const k=V.d*2*Math.tan(cam.fov*Math.PI/360)/innerHeight,s=Math.sin(V.yaw),c=Math.cos(V.yaw),fy=dy*k/Math.sin(V.p);V.x=cl(V.x-(dx*k*c+fy*s),-24,24);V.z=cl(V.z-(-dx*k*s+fy*c),-24,24);};
cv.addEventListener('pointermove',e=>{if(phase!=='play'||modal)return;if(!pt.has(e.pointerId)){if(place1&&e.pointerType==='mouse')aim(cellAt(e.clientX,e.clientY));return;}const o=pt.get(e.pointerId),dx=e.clientX-o[0],dy=e.clientY-o[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
  if(pt.size===2&&pinch){const[a,b]=[...pt.values()];V.d=cl(pinch.vd*pinch.d/Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),14,72);V.yaw=pinch.vy+(Math.atan2(b[1]-a[1],b[0]-a[0])-pinch.a);turnTo=null;return;}
  if(!drag||pt.size>1)return;drag.m+=Math.hypot(dx,dy);if(drag.m<8)return;if(drag.r){turnTo=null;V.yaw-=dx*.006;V.p=cl(V.p+dy*.004,.35,1.35);}else pan(dx,dy);});
const up=e=>{const had=pt.delete(e.pointerId);if(pt.size<2)pinch=null;if(!had||!drag||pt.size)return;const d=drag;drag=null;if(e.type==='pointercancel'||d.m>=8||d.r)return;tap(e.clientX,e.clientY);};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(phase!=='play'||modal)return;e.preventDefault();V.d=cl(V.d*Math.exp(cl(e.deltaY,-120,120)*.0011),14,72);},{passive:false});
function tap(x,y){if(place1){const c=cellAt(x,y);aim(c);if(mouse)doPlace();else show('#okay',true);return;}const b=pickB(x,y);if(!b){if(open)panel('');return;}if(care(b))return;look=b;open='';panel('look');}
const keys=new Set();
addEventListener('keydown',e=>{if(phase!=='play'||modal||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.code;if(k==='Escape'){if(place1)setPlace(null);else panel('');return;}if(e.target.closest?.('input'))return;
  if(place1&&k.startsWith('Arrow')){e.preventDefault();const a=Math.round(V.yaw/HP)*HP,[u,v]={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[k],c=spotAt||[Math.round(V.x/C)+MID,Math.round(V.z/C)+MID],n=[cl(c[0]+Math.round(u*Math.cos(a)+v*Math.sin(a)),0,N-1),cl(c[1]+Math.round(-u*Math.sin(a)+v*Math.cos(a)),0,N-1)];aim(n);V.x+=(X(n[0])-V.x)*.4;V.z+=(X(n[1])-V.z)*.4;return;}
  if(k==='Enter'&&place1&&!e.target.closest?.('button')){doPlace();return;}
  if(k==='Space'&&!e.target.closest?.('button')){e.preventDefault();setSpd(spd?0:1);return;}
  if(k==='KeyB')panel('tray');if(k==='KeyF')panel('work');if(k==='KeyR')panel('shipP');keys.add(k);});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());

/* ---- 主迴圈 ---- */
function step(dt){time+=dt;if(phase==='play'){const v=innerHeight*dt*.9;if(keys.size&&!place1||keys.size&&['KeyW','KeyA','KeyS','KeyD'].some(k=>keys.has(k))){const h=(a,b)=>keys.has(a)||!place1&&keys.has(b);pan((h('KeyA','ArrowLeft')-h('KeyD','ArrowRight'))*v,(h('KeyW','ArrowUp')-h('KeyS','ArrowDown'))*v);if(keys.has('KeyQ'))V.yaw-=dt*1.6;if(keys.has('KeyE'))V.yaw+=dt*1.6;}
    if(turnTo!==null){V.yaw+=(turnTo-V.yaw)*Math.min(1,dt*8);if(Math.abs(turnTo-V.yaw)<.004)turnTo=null;}
    if(spd&&!modal&&!waiting()){let q=dt*spd/SOL;while(q>0&&!modal){const d=Math.min(q,.004);happen(tick(S,map,d));q-=d;}}
    hudT-=dt;if(hudT<=0){hudT=.2;hud();}saveT+=dt;if(saveT>10){saveT=0;save(1);}if(spd&&!modal&&time-seen>180){setSpd(0);save();big('小鎮先暫停，等你回來',4);}if(bigT>0){bigT-=dt;if(bigT<=0)$('#big').classList.remove('on');}}
  else{S.t=.12+(time*.004)%.3;F=flow(S,map);}
  const live=phase==='title'||spd&&!modal?dt*(spd>1&&phase==='play'?1.8:1):0;tickWorld(live,S,F,time);tickFolk(live,S,S.t%1>DAY,F.st>.05,phase==='play'?think:null);camera(dt);}
function loop(t){if(!run)return;requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;step(dt);R3.render(scene,cam);}
try{initView($('#c'));TH=thumbs();}catch(e){console.error(e);show('#nogl',true);show('#title',false);throw e;}
makeCards();makeRows();toTitle();sound();requestAnimationFrame(loop);
if(document.fonts)document.fonts.load('800 32px "Chiron GoRound TC"').then(()=>{if(phase==='play'){const o=town.tag.parent;}});
