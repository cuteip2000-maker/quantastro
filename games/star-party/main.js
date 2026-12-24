/* 遊戲流程：標題 → 等待區 → 比賽 → 成績。比賽時間 t 是「離起跑幾秒」，負的是倒數。 */
const $=s=>document.querySelector(s),LEVELS=[[1,'國小'],[2,'國中'],[3,'高中']];
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('star-party-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('star-party-'+k,JSON.stringify(v));}catch(e){}}};
const nick0='小行星'+(10+Math.floor(Math.random()*90)),me0=ls.get('me',{}),my={n:String(me0.n||nick0).slice(0,8),a:cl(me0.a|0,0,3),c:cl(me0.c??4,0,7)|0,l:cl(me0.l|0||1,1,3)};
let phase='title',C,B,bots=[],race=null,t0=0,multi=false,hostF=false,noHost=0,meG=null,time=-1,acc=0,peers=new Map(),lastG=null,spec=null,ended=0,botT=0,passed={},camP=new THREE.Vector3(0,6,14),shake=0,wrongs={},secI=-1;
const now=()=>performance.now()/1000,show=(q,v)=>$(q).hidden=!v,put=(q,s)=>{const e=$(q);if(e.textContent!==s)e.textContent=s;};

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false);const bgm=new Audio('star-party/snd/party.mp3?v=3cfc9049');bgm.loop=true;bgm.volume=.3;
function sfx(f,f2,d=.15,ty='triangle',v=.16,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const SFX={jump:()=>sfx(380,760,.16),land:()=>sfx(170,90,.09,'sine',.12),dash:()=>sfx(260,900,.2,'sawtooth',.06),hit:()=>{sfx(300,70,.3,'square',.1);shake=.35;},wrong:()=>{sfx(220,110,.4,'square',.1);shake=.4;},right:()=>[523,659,784].forEach((f,i)=>sfx(f,f,.16,'triangle',.15,i*.08)),cp:()=>[660,880].forEach((f,i)=>sfx(f,f,.12,'triangle',.12,i*.08)),spring:()=>sfx(240,1100,.35,'triangle',.2),boost:()=>sfx(300,1200,.3,'sawtooth',.06),fall:()=>sfx(600,120,.4,'sine',.14),fin:()=>[523,659,784,1047].forEach((f,i)=>sfx(f,f,.25,'triangle',.18,i*.11)),tick:()=>sfx(520,520,.12),go:()=>sfx(1040,1040,.4)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC&&AC.state==='suspended')AC.resume();if(muted||document.hidden)bgm.pause();else bgm.play().catch(()=>{});put('#mute',muted?'開聲音':'關聲音');}
addEventListener('pointerdown',()=>sound());addEventListener('keydown',()=>sound());document.addEventListener('visibilitychange',()=>AC&&sound());
$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);sound();$('#mute').blur();};

/* ---- 標題 ---- */
if($('#nick'))$('#nick').value=my.n;function group(q,list,key,f){const box=$(q);list.forEach(([v,label])=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',my[key]===v);f(b,v,label);b.onclick=()=>{my[key]=v;for(const o of box.children)o.setAttribute('aria-pressed',o===b);save();if(key!=='l')remakeMe();};box.append(b);});}
/* 暱稱規則和好奇島一樣：2 到 8 個字，不能有特殊符號 */
const checkNick=s=>{const n=Array.from(s).length;return n<2||n>8?'暱稱要 2 到 8 個字':/[<>&"'`\/\u0000-\u001f\u200b-\u200f\u202a-\u202e]/.test(s)?'暱稱不能有特殊符號':'';};
const save=()=>{ls.set('me',my);};
function nickOk(){const e=$('#nick');if(!e)return true;const s=e.value.normalize('NFKC').replace(/\s+/g,' ').trim(),bad=checkNick(s);put('#nickMsg',bad||'2 到 8 個字。一起玩的人會看到，請不要用真實姓名。');if(bad){e.focus();return false;}e.value=my.n=s;save();return true;}
/* 星星：每種難度最多 3 顆，記最好的一局。名稱以 -stars 結尾，好奇島會跟著存檔同步 */
const SK='party-stars',readStars=()=>{try{const v=JSON.parse(localStorage.getItem(SK));return v&&v.level&&typeof v.level==='object'?v:{level:{}};}catch(e){return{level:{}};}};
function showStars(){const L=readStars().level,n=k=>cl(L[k]|0,0,3);$('#stars').innerHTML=LEVELS.map(([,t],k)=>`${t} <b>${'★'.repeat(n(k))}${'☆'.repeat(3-n(k))}</b>`).join('　');}
function giveStars(place){if(!B.fin)return '跑到終點就有第一顆星星。';const clean=C.gates.every((g,i)=>passed[i]&&!wrongs[i]),n=1+(place<=3?1:0)+(clean?1:0),v=readStars(),k=race.l-1;if(n>(v.level[k]|0)){v.level[k]=n;try{localStorage.setItem(SK,JSON.stringify(v));}catch(e){}}
  return `<b>${'★'.repeat(n)}${'☆'.repeat(3-n)}</b>　跑到終點${place<=3?'、前三名':''}${clean?'、兩題都一次答對':''}${n<3?'。還差：'+[place<=3?'':'前三名',clean?'':'兩題都一次答對'].filter(Boolean).join('、'):'，三顆全拿！'}`;}
group('#animals',ANIMALS.map((a,i)=>[i,a.name]),'a',(b,v,l)=>b.textContent=l);group('#levels',LEVELS,'l',(b,v,l)=>b.textContent=l);
group('#suits',['粉紅','橘','黃','綠','藍','紫','白','深藍'].map((n,i)=>[i,n]),'c',(b,v,l)=>{b.setAttribute('aria-label',l);const i=document.createElement('i');i.style.setProperty('--k',SUITS[v]);b.append(i);});
$('#room').value=cl(ls.get('room',0)|0,0,999)||100+Math.floor(Math.random()*900);$('#room').oninput=e=>e.target.value=e.target.value.normalize('NFKC').replace(/\D/g,'');
$('#form').onsubmit=e=>{e.preventDefault();if(!nickOk())return;document.activeElement.blur();sound();multi=false;startRace({i:1+Math.floor(Math.random()*1e9),l:my.l,b:7},3.6);};
$('#multi').onclick=()=>{if(!nickOk())return;if(!(+$('#room').value>0)){put('#mode','請輸入 1 到 999 的房號，和同學用同一個。');$('#room').focus();return;}sound();document.activeElement.blur();multi=true;hostF=false;noHost=now();lastG=null;const r=+$('#room').value;ls.set('room',r);Net.enter(r);toLobby();};
Net.onMode=()=>{put('#mode',Net.mode==='online'||self.PARTY_WS&&!Net.room?'和同學輸入同一個房號（1 到 999），一間最多 40 人。':Net.mode==='full'?'這間滿 40 人了，請換一個房號。':Net.mode==='tabs'?'這裡是測試模式：只有同一台電腦的其他分頁看得到你。':'目前沒有連上線，「和同學一起玩」只會有你和電腦對手。');};
function remakeMe(){if(meG)scene.remove(meG);meG=makeChar(my.a,my.c);scene.add(meG);}

/* ---- 流程 ---- */
function setPhase(p){phase=p;document.body.className=p+(touch?' touch':'');show('#title',p==='title');show('#hud',p!=='title');show('#lobby',p==='lobby');show('#res',p==='result');keys.clear();stick=[0,0];$('#stick i').style.transform='';}
function clearBots(){for(const b of bots)scene.remove(b.g);bots=[];}
function setCourse(seed,l){C=buildCourse(seed,l,QUESTIONS);buildView(C);B=newBody((Math.random()-.5)*13,4.5+Math.random()*2.6-1,{ev:onEv});passed={};wrongs={};secI=-1;show('#ask',false);}
function toTitle(){setPhase('title');flT=0;showStars();multi=false;Net.enter(null);race=null;clearBots();setCourse(20261223,1);B.x=0;B.s=3;courseG.traverse(o=>{if(o.name==='arch')o.visible=false;});put('#big','');}
function toLobby(){setPhase('lobby');race=null;clearBots();setCourse(777+(+$('#room').value),my.l);put('#big','');put('#place','等待區');put('#clock','');$('#bar').querySelectorAll('span').forEach(e=>e.remove());}
function startRace(g,cd){if(phase==='title'||!C||race?.i!==g.i){}clearBots();setCourse(g.i,g.l);race={i:g.i,l:g.l,b:g.b};t0=now()+cd;ended=0;cdN=99;spec=null;$('#bar').querySelectorAll('span').forEach(e=>e.remove());
  bots=[...Array(g.b)].map((_,n)=>{const b=newBot(C,g.i,n);b.name=['彗星','流星','極光','星塵','日冕','隕石','光子'][n];b.a=(g.i+n*3)%4;b.c=(g.i+n*5+3)%8;b.g=makeChar(b.a,b.c);b.g.add(nameTag('電腦'+b.name,'#d9ccff'));scene.add(b.g);return b;});botT=-4;
  if(cd<-1){B.x=0;}setPhase('race');}
let cdN=99;
function onEv(e,o){(SFX[e]||(()=>{}))();if(e==='right'){passed[o.gi]=1;C.gates[o.gi].view[o.door].visible=false;flash('答對了！');confetti(B.x,B.y,B.s);}
  if(e==='wrong'){(wrongs[o.gi]=wrongs[o.gi]||{})[o.door]=1;askKey='';flash('這扇門打不開');}if(e==='fin'){confetti(B.x,B.y,B.s);}}
let flT=0;function flash(s){put('#big',s);$('#big').className='sm';flT=now()+1.1;}
/* 名次：到終點的看時間，沒到的看跑了多遠 */
function ranking(){const L=[{n:my.n,me:1,f:B.fin,s:B.s,c:my.c}];for(const b of bots)L.push({n:b.name,bot:1,f:b.fin,s:b.s,c:b.c});for(const p of peers.values())if(race&&p.i===race.i)L.push({n:p.n,f:p.f,s:p.ts,c:p.c});
  return L.sort((a,b)=>a.f&&b.f?a.f-b.f:a.f?-1:b.f?1:b.s-a.s);}
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function toResult(){const L=ranking(),k=L.findIndex(x=>x.me)+1;setPhase('result');put('#big','');put('#resT',B.fin?(k===1?'冠軍！':`第 ${k} 名！`):'時間到！');
  $('#rank').replaceChildren(...L.map((x,i)=>{const e=document.createElement('li'),b=document.createElement('b'),n=document.createElement('div'),t=document.createElement('span');if(x.me)e.className='me';b.textContent=i+1;n.textContent=(x.bot?'電腦':'')+x.n;t.textContent=x.f?mmss(x.f)+'.'+Math.floor(x.f*10%10):`跑到 ${Math.floor(cl(x.s/C.finish,0,.99)*100)}%`;e.append(b,n,t);return e;}));
  $('#resS').innerHTML=giveStars(k);const h=document.createElement('h3');h.textContent='這局的題目';$('#recap').replaceChildren(h,...C.gates.map(g=>{const p=document.createElement('p'),b=document.createElement('b');b.textContent=g.q.a[0]+'。';p.append(g.q.q,b,g.q.e);return p;}));resUI();if(!touch)($('#again').hidden?$('#home'):$('#again')).focus();}
function resUI(){const w=multi&&!isHost();show('#again',!w);put('#wait',w?'等房主開下一局':'');}
$('#again').onclick=()=>multi?hostStart():startRace({i:1+Math.floor(Math.random()*1e9),l:my.l,b:7},3.6);
$('#home').onclick=toTitle;$('#quit').onclick=()=>{$('#quit').blur();toTitle();};$('#start').onclick=()=>{$('#start').blur();hostStart();};
function hostStart(){startRace({i:1+Math.floor(Math.random()*1e9),l:my.l,b:Math.max(0,7-peers.size)},5);sendNet();}

/* ---- 連線 ---- */
const isHost=()=>hostF||(multi&&(Net.mode==='solo'||Net.mode==='full')),num=(v,d=0)=>typeof v==='number'&&isFinite(v)?v:d;
function sendNet(){if(!multi)return;const r=v=>Math.round(v*100)/100;Net.send({n:my.n,a:my.a,c:my.c,h:hostF?1:0,i:race?race.i:0,f:r(B.fin),q:r(B.s),r:[r(B.x),r(B.y),r(B.s),r(B.yaw),anim(B)],g:hostF&&race?{i:race.i,l:race.l,b:race.b,t:Math.round((now()-t0)*1000)}:null});}
setInterval(()=>{if(multi){syncNet();sendNet();}},100);
function syncNet(){const L=Net.peers(),seen=new Set(),id=Net.id();let host=null,minId=id;
  for(const{id:pid,p}of L){seen.add(pid);let o=peers.get(pid);const a=cl(num(p.a)|0,0,3),c=cl(num(p.c)|0,0,7),n=String(p.n).slice(0,8);
    if(!o||o.a!==a||o.c!==c||o.n!==n){if(o)scene.remove(o.g);o={x:0,y:0,s:0,yaw:0,...o,a,c,n,g:makeChar(a,c),nu:!o};o.g.add(nameTag(n));scene.add(o.g);peers.set(pid,o);}
    const r=Array.isArray(p.r)?p.r:[];o.tx=cl(num(r[0]),-60,60);o.ty=cl(num(r[1]),-60,90);o.ts=cl(num(r[2]),-30,2e3);o.tw=num(r[3]);o.an=num(r[4])|0;o.i=num(p.i);o.f=num(p.f);if(o.f<20||o.f>LIMIT+5)o.f=0;
    if(o.nu||Math.hypot(o.tx-o.x,o.ts-o.s)>9){o.x=o.tx;o.y=o.ty;o.s=o.ts;o.nu=0;}if(pid<minId)minId=pid;if(p.h&&(!host||pid<host.id))host={id:pid,g:p.g};}
  for(const[k,o]of peers)if(!seen.has(k)){scene.remove(o.g);peers.delete(k);}
  if(host){noHost=now();if(hostF&&host.id<id)hostF=false;}else if(!hostF&&Net.mode!=='solo'&&Net.mode!=='full'&&now()-noHost>1.8&&minId===id)hostF=true;
  if(host&&!hostF&&host.g&&host.g!==lastG){const g=host.g;lastG=g;const gi=num(g.i),t=num(g.t,1e9)/1000;
    if(gi>0&&(!race||race.i!==gi)){if(t>-9&&t<LIMIT-15)startRace({i:gi,l:cl(num(g.l,1)|0,1,3),b:cl(num(g.b)|0,0,7)},-t);}else if(race&&race.i===gi){const d=(now()-t)-t0;if(d<-.02||Math.abs(d)>1.5)t0+=d;}}
  if(phase==='lobby'){put('#lobT',`${$('#room').value} 號房，現在 ${peers.size+1} 人`);const w=!isHost();show('#start',!w);
    put('#lobP',w?'等房主按開始。可以先練習跑跳。':Net.mode==='full'?'這間滿 40 人了，請按離開換一個房號，或直接和電腦對手比賽。':Net.mode==='solo'?'還沒連上線，按開始會和電腦對手比賽。':'你是房主，人到齊就按開始。');}
  if(phase==='result')resUI();}

/* ---- 操作 ---- */
let touch=matchMedia('(pointer:coarse)').matches,stick=[0,0],jumpP=false,dashP=false;const keys=new Set();
const MOVE={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(phase==='title'||phase==='result'||/INPUT|SELECT/.test(e.target.tagName))return;if(MOVE[e.code]){keys.add(MOVE[e.code]);e.preventDefault();}if(e.code==='Space'){if(e.target.tagName==='BUTTON')return;if(!e.repeat)jumpP=true;e.preventDefault();}if((e.code==='ShiftLeft'||e.code==='ShiftRight')&&!e.repeat)dashP=true;});
addEventListener('keyup',e=>{if(MOVE[e.code])keys.delete(MOVE[e.code]);});addEventListener('blur',()=>keys.clear());
addEventListener('touchstart',()=>{if(!touch){touch=true;document.body.classList.add('touch');}},{passive:true});
let sid=null,so=null;const sk=$('#stick');
$('#c').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||sid!==null||e.clientX>innerWidth*.55)return;sid=e.pointerId;so=[e.clientX,e.clientY];$('#c').setPointerCapture(sid);});
$('#c').addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;const x=(e.clientX-so[0])/46,y=(e.clientY-so[1])/46,m=Math.max(1,Math.hypot(x,y));stick=[x/m,-y/m];sk.firstElementChild.style.transform=`translate(${stick[0]*42}px,${-stick[1]*42}px)`;});
const sEnd=e=>{if(e.pointerId===sid){sid=null;stick=[0,0];sk.firstElementChild.style.transform='';}};$('#c').addEventListener('pointerup',sEnd);$('#c').addEventListener('pointercancel',sEnd);
for(const[q,f]of[['#bJump',()=>jumpP=true],['#bDash',()=>dashP=true]]){const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');f();});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>b.classList.remove('on'));}
addEventListener('contextmenu',e=>{if(phase!=='title')e.preventDefault();});
function input(){let mx=stick[0],ms=stick[1];if(keys.size){mx=(keys.has('r')?1:0)-(keys.has('l')?1:0);ms=(keys.has('u')?1:0)-(keys.has('d')?1:0);}const i={mx,ms,jump:jumpP,dash:dashP};jumpP=dashP=false;return i;}
const NOIN={mx:0,ms:0,jump:false,dash:false};

/* ---- 每一格 ---- */
const anim=b=>b.fin&&b.on?5:b.stun>0?4:b.dash>0?3:!b.on?2:Math.hypot(b.vx,b.vs)>.8?1:0;
function floorAt(x,s,y){const g=ground(C,x,s,y+.2,time);return g?g.y:-999;}
function drawBody(b,g,dt){g.position.set(b.x,b.y,-b.s);let d=Math.PI-b.yaw-g.rotation.y;d=mod(d+Math.PI,6.2832)-Math.PI;g.rotation.y+=d*Math.min(1,dt*14);poseChar(g,b.an??anim(b),Math.hypot(b.vx||0,b.vs||0)||RUN,dt,floorAt(b.x,b.s,b.y));}
function pushPeers(dt){for(const o of peers.values()){const dx=B.x-o.x,ds=B.s-o.s,d=Math.hypot(dx,ds);if(d<.95&&Math.abs(B.y-o.y)<1.3&&B.inv<=0){const q=d||1;if(o.an===3&&B.stun<=0){knock(B,dx/q,ds/q,4.5,3.5,.35);onEv('hit');}else{B.x+=dx/q*(.95-d)*.4;B.s+=ds/q*(.95-d)*.4;}}}}
let askKey='',hudT=0;
function hud(){if(phase!=='race'&&phase!=='lobby')return;
  const t=time;if(phase==='race'){if(t<0){const n=Math.ceil(-t);if(n!==cdN){cdN=n;if(n<=3){put('#big',String(n));$('#big').className='';SFX.tick();}else put('#big','');}}else if(cdN!==0&&t<1.2){cdN=0;put('#big','跑！');$('#big').className='';flT=now()+.8;SFX.go();}}
  if(flT&&now()>flT){flT=0;put('#big','');}
  let k=-1;C.secs.forEach((x,i)=>{if(B.s>x.s-6&&B.cp>=i)k=i;});if(k!==secI&&phase==='race'){secI=k;if(k>=0){const n=NAMES[C.secs[k].k];$('#sec b').textContent=n[0];$('#sec span').textContent=n[1];$('#sec').classList.add('on');clearTimeout(hud.tm);hud.tm=setTimeout(()=>$('#sec').classList.remove('on'),2600);}}
  const gi=C.gates.findIndex((g,i)=>!passed[i]&&B.s>g.from-28&&B.s<g.s+1);show('#ask',gi>=0&&phase==='race');if(gi>=0){const w=wrongs[gi]||{},key=race?.i+'-'+gi+Object.keys(w);if(key!==askKey){askKey=key;put('#askQ',C.gates[gi].q.q);$('#askA').replaceChildren(...C.gates[gi].a.map((a,i)=>{const e=document.createElement('li');e.textContent='ABC'[i]+' '+a;if(w[i])e.className='no';return e;}));$('#sec').classList.remove('on');}}
  if(phase!=='race'||now()-hudT<.2)return;hudT=now();const L=ranking(),pl=L.findIndex(x=>x.me)+1;put('#place',`第 ${pl} 名`);put('#clock',`剩 ${mmss(cl(LIMIT-Math.max(0,t),0,LIMIT))}，共 ${L.length} 位`);
  const bar=$('#bar'),d=[...bar.querySelectorAll('span')];L.forEach((x,i)=>{const e=d[i]||bar.appendChild(document.createElement('span'));e.className=x.me?'me':'';e.style.background=SUITS[x.c];e.style.left=cl(x.s/C.finish,0,1)*100+'%';});d.slice(L.length).forEach(e=>e.remove());$('#barF').style.width=cl(B.s/C.finish,0,1)*100+'%';}
function camera(dt){const a=innerWidth/innerHeight;let tx,ty,tz,lx,ly,lz,k=1-Math.exp(-dt*7);
  if(phase==='title'){const sm=innerHeight<=480,w=a<1?0:sm?1.75:-1.55*Math.min(1.5,a*.75);tx=w+.3;ty=1.9;tz=-B.s+(a>1?5.4:9);lx=w;ly=a>1?(sm?1.5:1.25):-3.5;lz=-B.s;k=1;}
  else{const f=a<1?1.25:1;tx=B.x*.82;ty=B.y+4.7*f;tz=-B.s+8.6*f;lx=B.x*.9;ly=B.y+1.3;lz=-B.s-5.5;}
  camP.lerp(new THREE.Vector3(tx,ty,tz),k);if(Math.abs(camP.z-tz)>40)camP.set(tx,ty,tz);cam.position.copy(camP);shake=Math.max(0,shake-dt);if(shake&&!matchMedia('(prefers-reduced-motion:reduce)').matches){cam.position.x+=Math.sin(now()*70)*shake*.35;cam.position.y+=Math.cos(now()*83)*shake*.3;}
  cam.lookAt(lx+(camP.x-tx),ly+(camP.y-ty),lz);skyG.position.set(cam.position.x,0,cam.position.z);skyG.userData.low.rotation.x=-camP.z/700*-1;sun.position.set(B.x+14,B.y+34,-B.s+12);sun.target.position.set(B.x,B.y,-B.s-4);}
function frame(dt){
  time=phase==='race'||(phase==='result'&&race)?now()-t0:phase==='lobby'?-1:-1;const vt=race?time:now()%1e4;
  acc=Math.min(acc+dt,.25);const live=phase==='race'||phase==='lobby';let i=live?input():NOIN;while(acc>=1/60){acc-=1/60;step(C,B,i,time-acc,1/60);if(multi)pushPeers();i={...i,jump:false,dash:false};}
  if(race){const T1=Math.min(time,LIMIT),dl=performance.now()+24;while(botT+1/60<=T1&&performance.now()<dl){botT+=1/60;for(const b of bots)step(C,b,think(C,b,botT,1/60),botT,1/60);}for(const b of bots)drawBody(b,b.g,dt);}
  for(const o of peers.values()){const k=1-Math.exp(-dt*12);const px=o.x,ps=o.s;o.x+=(o.tx-o.x)*k;o.y+=(o.ty-o.y)*k;o.s+=(o.ts-o.s)*k;o.yaw=o.tw;o.vx=(o.x-px)/dt;o.vs=(o.s-ps)/dt;o.g.visible=o.i===(race?race.i:0);drawBody(o,o.g,dt);}
  if(phase==='title')B.yaw=.35+Math.sin(now()*.6)*.25;drawBody(B,meG,dt);if(phase==='title')meG.rotation.y=B.yaw;
  setTime(phase==='race'||phase==='result'?time:-vt-1);tickConfetti(dt);hud();camera(dt);
  if(phase==='race'){const mates=[...peers.values()].filter(p=>p.i===race.i);if(time>LIMIT||(B.fin&&mates.every(p=>p.f))){if(!ended)ended=now()+(time>LIMIT?.5:2.6);if(now()>ended)toResult();}else{ended=0;if(B.fin&&!flT){put('#big',`第 ${ranking().findIndex(x=>x.me)+1} 名！等其他人到終點`);$('#big').className='sm';}}}
  R3.render(scene,cam);}
/* 太慢就自動降低畫質 */
let pr=0,slow=0,last=0,run=true;function size(){const w=innerWidth,h=innerHeight;if(!pr)pr=Math.min(devicePixelRatio||1,1.6);R3.setPixelRatio(pr);R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?72:58;cam.updateProjectionMatrix();}
function loop(ms){if(!run)return;requestAnimationFrame(loop);const dt=Math.min(.1,Math.max(.001,(ms-last)/1000));last=ms;frame(dt);
  if(phase==='race'){slow=slow*.98+(dt>.027?1:0)*.02;if(slow>.6){slow=0;if(pr>.8){pr=Math.max(.75,pr*.8);size();}else if(R3.shadowMap.enabled){R3.shadowMap.enabled=false;sun.castShadow=false;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});}}}}
(async()=>{try{initView($('#c'));}catch(e){show('#nogl',true);show('#title',false);return;}
  await Promise.race([Promise.all([document.fonts.load(`900 40px ${FONT}`,'太空派對闖關終點'),document.fonts.load(`500 16px ${FONT}`)]).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  if(document.readyState==='loading')await new Promise(r=>addEventListener('DOMContentLoaded',r));if(self.SITE)await SITE.boot();remakeMe();size();addEventListener('resize',size);toTitle();sound();Net.init();requestAnimationFrame(loop);})();
