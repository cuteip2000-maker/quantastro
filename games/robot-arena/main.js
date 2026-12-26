/* 流程：標題 → 工房 → 對打 → 結果（聯賽打贏有零件，答對題目再拿一個）→ 工房 */
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,put=(q,s)=>{const e=typeof q==='string'?$(q):q;if(e.textContent!==s)e.textContent=s;};
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!==undefined)e.textContent=s;return e;};
/* 存檔放哪裡：之後的好奇島登入版可以由 SITE.box 接手，其他時候存在這台裝置 */
const LSK='robot-arena-save',depot=self.SITE&&SITE.box||{read(){try{return JSON.parse(localStorage.getItem(LSK));}catch(e){return null;}},write(o){try{localStorage.setItem(LSK,JSON.stringify(o));}catch(e){}}};
let F=null,S,phase='title',TH=null,tab='b',bot=null,spec=null,muted=false,run=true,T0=0,turn=-.5,drag=null,test=null;
/* 工房的轉盤：機器人和重心示意放在同一個群組裡轉 */
const view=new T.Group(),keys=new Set();let touch=matchMedia('(pointer:coarse)').matches,stick=[0,0],hold={l:0,r:0,low:0};

/* ---- 存檔 ---- */
function load(){const o=depot.read()||{},s={n:typeof o.n==='string'&&!badNick(o.n)?o.n:'小怪獸'+(10+Math.floor(Math.random()*90)),lv:[1,2,3].includes(o.lv)?o.lv:1,r:validR(o.r)?o.r:[0,0,0,0,0,1],own:own0(),w:0,q:[],ok:0,fr:0,pals:[],lose:{},mute:!!o.mute};
 const num=v=>Number.isInteger(v)&&v>0?Math.min(v,99999):0;s.w=Math.min(RIVALS.length,num(o.w));s.ok=num(o.ok);s.fr=num(o.fr);if(Array.isArray(o.q))s.q=[...new Set(o.q.filter(i=>Number.isInteger(i)&&i>=0&&i<s.w))];if(Array.isArray(o.pals))s.pals=o.pals.map(decode).filter(Boolean).slice(0,24);
 RIVALS.forEach((v,i)=>{if(i<s.w)give(s,v.win);if(s.q.includes(i))give(s,v.quiz);});s.r=s.r.map((v,i)=>i<5&&!s.own[['b','l','L','L','g'][i]].includes(v)?0:v);return s;}
function give(s,[k,i]){if(!s.own[k].includes(i))s.own[k].push(i);}
function save(){depot.write({n:S.n,lv:S.lv,r:S.r,w:S.w,q:S.q,ok:S.ok,fr:S.fr,pals:S.pals.map(p=>encode(p.n,p.r)),mute:muted});}

/* 登入版從別台裝置接回新進度時用。對打中不換機器人 */
function reloadSave(){const r=S.r,n=S.n;S=load();if(phase==='fight'){S.r=r;S.n=n;return;}$('#nick').value=S.n;put('#myName',S.n);tally();remake();if(phase==='shop')cardsUI();}
/* 星星：聯賽、答題、友誼賽各 3 顆，只會變多 */
const STARS=[['聯賽',()=>S.w,[2,4,7]],['答題',()=>S.q.length,[2,4,7]],['友誼賽',()=>S.fr,[1,3,6]]];
function tally(){let o={};try{o=JSON.parse(localStorage.getItem('robot-stars'))||{};}catch(e){}const L=o.level||{};let up=0;const a=STARS.map(([,f,g],i)=>{const v=g.filter(x=>f()>=x).length,w=Math.min(3,Number(L[i])||0);if(v>w){L[i]=v;up+=v-w;}return Math.max(v,w);});if(up)try{localStorage.setItem('robot-stars',JSON.stringify({level:L}));}catch(e){}
 $('#star').replaceChildren(...STARS.map(([n],i)=>el('span','',n+' '+'★'.repeat(a[i])+'☆'.repeat(3-a[i]))));return up;}

/* ---- 聲音 ---- */
let AC=null,beat=0;
function tone(f,f2,d=.15,ty='triangle',v=.14,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
let NBUF=null;function noise(d,f,v){if(muted||!AC)return;if(!NBUF){NBUF=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NBUF.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}const s=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=NBUF;q.type='bandpass';q.frequency.value=f;q.Q.value=.8;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(g).connect(AC.destination);s.start(t,Math.random()*.5,d);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.13,i*g));
const SFX={tick:()=>tone(620,760,.06),put:()=>{noise(.06,2400,.25);tone(330,520,.1);},hit:()=>{noise(.12,900,.5);tone(220,90,.14,'square',.08);},big:()=>{noise(.22,500,.7);tone(150,45,.3,'sawtooth',.14);tone(900,700,.35,'sine',.05);},miss:()=>noise(.12,1500,.12),block:()=>{tone(1200,900,.25,'triangle',.1);noise(.06,3000,.2);},fall:()=>{noise(.35,220,.8);tone(110,40,.4,'sine',.2);},shot:()=>tone(300,900,.14,'sine',.12),pop:()=>tone(700,1500,.09,'sine',.12),pull:()=>{tone(120,420,.6,'sawtooth',.04);},guard:()=>tone(500,720,.1),out:()=>tone(900,120,.9,'sine',.12),bell:()=>arp([880,880,1320],.3,.12),win:()=>arp([523,659,784,1047,1319],.26,.11),lose:()=>arp([440,392,330],.26,.16),yes:()=>arp([523,659,784,1047],.2),no:()=>tone(220,140,.25,'square',.06),bump:()=>noise(.1,400,.35)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC&&AC.state==='suspended')AC.resume();}
function muteLabel(){put('#mute',muted?'出聲':'靜音');}
setInterval(()=>{if(!AC||muted||document.hidden||!run||phase==='title')return;const b=beat++,fight=phase==='fight',B=[110,110,131,98][(b>>4)%4];if(fight){if(!$('#stop').hidden)return;if(b%4===0)tone(120,48,.12,'sine',.16);if(b%4===2)noise(.04,6000,.05);if(b%2===0)tone(B,B,.13,'square',.022);if([0,3,6,10,12].includes(b%16))tone(B*[4,5,6,8][(b>>2)%4],B*4,.12,'triangle',.028);}else if(b%4===0){const s=[262,330,392,440,523][(b*7>>2)%5];tone(s,s,.7,'sine',.03);if(b%16===0)tone(131,131,1.6,'sine',.04);}},140);
addEventListener('pointerdown',sound);addEventListener('keydown',sound);
$('#mute').onclick=()=>{muted=!muted;muteLabel();save();$('#mute').blur();};

/* ---- 標題 ---- */
S=load();muted=S.mute;muteLabel();tally();$('#nick').value=S.n;
function group(q,list,get,set){const x=$(q);x.textContent='';list.forEach(([v,label])=>{const b=el('button','',label);b.type='button';b.setAttribute('aria-pressed',get()===v);b.onclick=()=>{set(v);SFX.tick();for(const o of x.children)o.setAttribute('aria-pressed',o===b);};x.append(b);});}
group('#levels',LEVELS,()=>S.lv,v=>{S.lv=v;save();});
$('#form').onsubmit=e=>{e.preventDefault();const s=$('#nick').value.normalize('NFKC').replace(/\s+/g,' ').trim(),bad=badNick(s);put('#nickMsg',bad||'2 到 8 個字，同學會看到，請不要用真實姓名。');if(bad){$('#nick').focus();return;}$('#nick').value=S.n=s;document.activeElement.blur();sound();save();toShop();};
$('#toTitle').onclick=()=>{tally();setPhase('title');};
function setPhase(p){phase=p;document.body.className=p+(touch?' touch':'')+(p==='fight'&&F&&F.duo?' duo':'');show('#title',p==='title');show('#shop',p==='shop');show('#hud',p==='fight');keys.clear();stick=[0,0];hold={l:0,r:0,low:0};com.visible=p==='shop';if(p!=='fight')clearFight();if(p==='fight')grab();bot.visible=p!=='fight';size();}
const sheets=['#league','#pal','#res','#quiz','#stop'];let back=null;
function open(q){back=document.activeElement;for(const s of sheets)show(s,s===q);const b=$(q+' button:not([hidden]):not(:disabled)');if(b)b.focus({preventScroll:true});}
function closeAll(){for(const s of sheets)show(s,false);if(back&&back.isConnected)back.focus({preventScroll:true});back=null;}
document.querySelectorAll('.sheet .x').forEach(b=>b.onclick=closeAll);

/* ---- 工房 ---- */
function remake(){if(bot)view.remove(bot);bot=makeBot(S.r);view.add(bot,com);spec=build(S.r);test=null;setCom(spec);bot.visible=phase!=='fight';nums();}
const VERD=[['#ff5f5f','很容易被推倒'],['#ffc62e','穩度普通'],['#5ff08a','很穩，不容易倒']];
function nums(){const v=stable(spec),e=$('#verdict');e.textContent='';const i=el('i');i.style.setProperty('--k',VERD[v][0]);e.append(i,VERD[v][1]);const n=$('#nums');n.textContent='';const heavy=Math.abs(spec.cx)>.055;
 for(const[a,b,bad]of[['總重',Math.round(spec.M)+' 公斤',spec.slow],['重心高度',spec.H.toFixed(2)+' 公尺'],['推多大力會倒',Math.round(weak(spec))+''],['速度',spec.spd.toFixed(1)+(spec.slow?' 太重了':''),spec.slow],['體力',spec.hp+''],...(heavy?[['重心偏向',spec.cx>0?'左手邊':'右手邊',1]]:[])]){const d=el('dd',bad?'bad':'',b);n.append(el('dt','',a),d);}}
const TABS=[...KIND.map(k=>[k[0],k[1]]),['c','顏色']];
function tabsUI(){const x=$('#tabs');x.textContent='';for(const[k,n]of TABS){const b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',k===tab);b.onclick=()=>{tab=k;SFX.tick();tabsUI();cardsUI(1);};x.append(b);}}
const IX={b:0,l:1,L:2,R:3,g:4,c:5};
function lockText(k,i){const a=RIVALS.findIndex(v=>v.win[0]===k&&v.win[1]===i),b=RIVALS.findIndex(v=>v.quiz[0]===k&&v.quiz[1]===i);return a>=0?`打贏${RIVALS[a].n}就能拿到。`:`打贏${RIVALS[b].n}，再答對一題就能拿到。`;}
function statOf(k,p){return k==='g'?p.d:k==='b'?`體力 ${p.hp}。${p.d}`:k==='l'?`速度 ${p.spd}，輕鬆背 ${p.load} 公斤。${p.d}`:`傷害 ${Math.round(p.dmg*(p.hits||1))}，推倒力 ${Math.round(p.J*p.tip*(p.hits||1))}。${p.d}`;}
function cardsUI(top){const x=$('#cards'),y=x.scrollTop,l=x.scrollLeft;x.textContent='';const i0=IX[tab],cur=S.r[i0];
 if(tab==='c'){PCOL.forEach((n,i)=>{const b=el('button');b.type='button';b.setAttribute('aria-pressed',i===cur);const w=el('i','sw');w.style.background=SUITS[i];b.append(w,el('b','',n));b.onclick=()=>pick(i);x.append(b);});put('#desc','顏色不影響強弱，選你喜歡的。');}
 else{const k=slotKey(tab),L=listOf(tab);L.forEach((p,i)=>{const have=S.own[k].includes(i),b=el('button',have?'':'lock');b.type='button';b.setAttribute('aria-pressed',i===cur);if(TH[k][i]){const m=el('img');m.src=TH[k][i];m.alt='';b.append(m);}else b.append(el('i','no','空'));b.append(el('b','',p.n),el('span','',have?p.m+' 公斤':'還沒拿到'));b.onclick=()=>{if(have)pick(i);else{put('#desc',p.n+'：'+lockText(k,i));SFX.no();}};x.append(b);});const p=L[cur];put('#desc',p.n+'：'+statOf(k,p));}
 if(!top){x.scrollTop=y;x.scrollLeft=l;}else x.scrollTop=x.scrollLeft=0;}
function pick(i){S.r=[...S.r];S.r[IX[tab]]=i;SFX.put();save();remake();const f=document.activeElement&&[...$('#cards').children].indexOf(document.activeElement);cardsUI();if(f>=0)$('#cards').children[f].focus({preventScroll:true});burst(V3(0,1,0),8,[SUITS[S.r[5]],'#ffc62e'],3,3);}
function toShop(){closeAll();setStage('earth');remake();put('#myName',S.n);tabsUI();cardsUI();setPhase('shop');}
/* 推推看：用和對戰一樣的規則，讓大鎚從前面或旁邊推一下 */
let side=0;$('#push').onclick=()=>{if(test&&test.t<3&&!test.end)return;const m=newMatch(S.r,[0,0,0,0,0,0],ARENA[0]);const f=m.f[0];f.x=f.z=0;f.a=0;m.f[1].x=99;const d=[[0,-1,'前面'],[1,0,'右邊'],[-1,0,'左邊'],[0,1,'後面']][side++%4];test={m,f,t:0,d,end:0};const w=ARMS[1];shove(m,f,d[0],d[1],w.J,w.tip,0,'foe');SFX.big();shake=.25;word('big',V3(-d[0],1.7,-d[1]*.6),1.1);put('#push',`從${d[2]}推…`);};
function tickTest(dt){if(!test)return;test.t+=dt;const f=test.f;if(!test.end)step(test.m,dt);f.hp=999;if(f.down&&!test.fell){test.fell=1;SFX.fall();burst(V3(f.x,.2,f.z),14,['#f1e4cc','#ffc62e'],4,3);}
 if(test.t>1.1&&!f.down&&!test.end&&(test.fell||test.t>2)){test.end=1;put('#push',test.fell?`從${test.d[2]}推，倒了！再推推看`:`從${test.d[2]}推，沒倒！再推推看`);}
 if(test.end&&!f.down){f.x*=Math.exp(-dt*6);f.z*=Math.exp(-dt*6);}}

/* ---- 聯賽 ---- */
const pics={};function photo(r){const k=r.join();if(pics[k])return pics[k];const cv=snapBot(r);return pics[k]=cv;}
$('#goLeague').onclick=()=>{const x=$('#rivals');x.textContent='';RIVALS.forEach((v,i)=>{const b=el('button',i<S.w?'done':i===S.w?'next':'');b.type='button';b.disabled=i>S.w;const m=el('img');m.src=photo(v.r);m.alt='';b.append(m,el('b','',i>S.w?'？？？':v.n),el('span','',ARENA[v.ar].n),el('span','st',i<S.w?(S.q.includes(i)?'已經打贏':'打贏了，還有一題可以答'):i===S.w?'下一個對手':'先打贏前一個'));b.onclick=()=>{if(i<S.w&&!S.q.includes(i)){quiz(i);return;}startFight({kind:'league',i,n:v.n,r:v.r,ar:v.ar,ai:Math.max(.05,v.ai-.1*(S.lose[i]||0))});};x.append(b);});open('#league');};

/* ---- 找人對打 ---- */
const DEMO=[{n:'三鎚俠',r:[1,0,1,1,1,4]},{n:'小飛輪',r:[3,2,2,5,2,6]},{n:'城牆',r:[2,1,6,3,1,2]}];
let po={i:0,c:1,ar:0};const CTRL=[[0,'電腦：簡單'],[1,'電腦：普通'],[2,'電腦：厲害'],[3,'雙人同一台電腦']];
const palList=()=>[...S.pals.map((p,i)=>({...p,own:i})),{n:S.n+'的分身',r:S.r},...RIVALS.slice(0,S.w).map(v=>({n:v.n,r:v.r})),...DEMO];
function palsUI(){const x=$('#pals');x.textContent='';const L=palList();po.i=Math.min(po.i,L.length-1);L.forEach((p,i)=>{const b=el('button');b.type='button';b.setAttribute('aria-pressed',i===po.i);const m=el('img');m.src=photo(p.r);m.alt='';b.append(m,p.n);b.onclick=()=>{po.i=i;SFX.tick();[...x.children].forEach((o,j)=>o.setAttribute('aria-pressed',j===i));};x.append(b);});}
$('#goPal').onclick=()=>{palsUI();const L=touch?CTRL.slice(0,3):CTRL;if(touch&&po.c===3)po.c=1;group('#ctrl',L,()=>po.c,v=>po.c=v);const at0=()=>put('#arT',ARENA[po.ar].t+'。');group('#arenas',ARENA.map((a,i)=>[i,a.n.replace('擂台','').replace('軌道','')]),()=>po.ar,v=>{po.ar=v;at0();});at0();$('#mine').value=encode(S.n,S.r);put('#codeM','');put('#copy','複製');open('#pal');};
$('#codeF').onsubmit=e=>{e.preventDefault();const p=decode($('#code').value);if(!p){put('#codeM','這個代碼不對，請整串重新複製一次。');SFX.no();return;}const c=encode(p.n,p.r);S.pals=[p,...S.pals.filter(q=>encode(q.n,q.r)!==c)].slice(0,24);save();po.i=0;palsUI();$('#code').value='';put('#codeM',p.n+'加入了！');SFX.yes();};
$('#copy').onclick=async()=>{const i=$('#mine');try{await navigator.clipboard.writeText(i.value);put('#copy','複製好了');}catch(e){i.focus();i.select();let ok=false;try{ok=document.execCommand('copy');}catch(e){}put('#copy',ok?'複製好了':'請按 Ctrl+C');}};
$('#palGo').onclick=()=>{const p=palList()[po.i];startFight({kind:'pal',n:p.n,r:p.r,ar:po.ar,ai:[.2,.5,.85][po.c]??.5,duo:po.c===3});};

/* ---- 對打 ---- */
function startFight(o){closeAll();clearFight();F={...o,round:1,score:[0,0],fell:[0,0],st:'intro',t:0};setStage(ARENA[F.ar].id);F.b=[makeBot(S.r),makeBot(o.r)];F.b[1].userData.seed=3;scene.add(...F.b);setPhase('fight');put('#w0 b',S.n);put('#w1 b',F.n);put('#n0 span',F.duo?'1P':'你');put('#n1 span',F.duo?'2P':'對手');const p=partOf(S.r);for(const[q,h,w]of[['#aL','左手',p.L],['#aR','右手',p.R]]){const e=$(q);e.textContent=h;e.append(el('small','',w.n));}
 keysUI();newRound();}
function keysUI(){const k=$('#keys');k.textContent='';const add=(L,par)=>{for(const[a,b]of L){const s=el('span');s.append(el('kbd','',a),b);par.append(s);}};if(F.duo){for(const L of[[['WASD','1P 走'],['F','左手'],['G','右手'],['H','蹲穩']],[['方向鍵','2P 走'],['，','左手'],['．','右手'],['／','蹲穩']]]){const d=el('div');d.style.cssText='display:flex;gap:6px 14px;flex-wrap:wrap';add(L,d);k.append(d);}}else add([['WASD','走路'],['J','左手'],['K','右手'],['L','蹲穩']],k);}
function newRound(){F.m=newMatch(S.r,F.r,ARENA[F.ar]);F.brain=brain(F.ai);F.st='intro';F.t=0;F.n3=0;F.acc=0;F.slow=0;for(const b of F.b){b.userData.oa=0;b.visible=true;}camSnap=true;pips();}
function pips(){for(const i of[0,1]){const e=$(`#w${i} .pips`);e.textContent='';for(let k=0;k<2;k++)e.append(el('i',k<F.score[i]?'on':''));}}
function clearFight(){if(!F)return;scene.remove(...F.b);for(const b of balls)b.visible=false;F=null;$('#big').className='';}
let bigT=0;function big(s,t=1){put('#big',s);$('#big').className='on';bigT=t;}
const CODE={KeyW:[0,'u'],KeyS:[0,'d'],KeyA:[0,'l'],KeyD:[0,'r'],ArrowUp:[1,'u'],ArrowDown:[1,'d'],ArrowLeft:[1,'l'],ArrowRight:[1,'r'],KeyF:[0,'L'],KeyG:[0,'R'],KeyH:[0,'S'],Comma:[1,'L'],Period:[1,'R'],Slash:[1,'S'],KeyJ:[2,'L'],KeyK:[2,'R'],KeyL:[2,'S'],Space:[2,'S']};
function readKeys(p,I){const on=c=>[...keys].some(k=>{const v=CODE[k];return v&&v[1]===c&&(F.duo?v[0]===p||v[0]===2&&p===0:true);});let x=(on('r')?1:0)-(on('l')?1:0),z=(on('d')?1:0)-(on('u')?1:0);const l=Math.hypot(x,z)||1;I.x=x/l;I.z=z/l;I.l=on('L')?1:0;I.r=on('R')?1:0;I.low=on('S')?1:0;}
function control(dt){const[A,B]=F.m.f;readKeys(0,A.in);if(!F.duo){if(Math.hypot(...stick)>.12){A.in.x=stick[0];A.in.z=stick[1];}A.in.l=A.in.l||hold.l;A.in.r=A.in.r||hold.r;A.in.low=A.in.low||hold.low;F.brain(F.m,B,dt);}else readKeys(1,B.in);}
function tickFight(dt){const m=F.m;F.t+=dt;
 if(F.st==='intro'){const n=Math.floor(F.t/.62);if(n>=F.n3){F.n3=n+1;if(n===0){big(F.round===1?ARENA[F.ar].n:`第 ${F.round} 回合`,1.1);SFX.tick();}else if(n===2){big('開打！',.7);SFX.bell();F.st='go';F.t=0;}}}
 else{let q=dt;if(F.slow>0){F.slow-=dt;q*=F.st==='end'?.35:.08;}F.acc+=q;let n=0;while(F.acc>=1/60&&n++<6){F.acc-=1/60;if(F.st==='go')control(1/60);else for(const f of m.f)f.in={x:0,z:0,l:0,r:0,low:0};step(m,1/60);events();}if(n>6)F.acc=0;
  if(F.st==='end'&&F.t>2.6)nextRound();}}
function events(){const m=F.m;for(const e of m.ev){const f=e.f,p=f&&V3(f.x,f.s.p.l.h+f.s.p.b.h*.6,f.z);
  if(e.k==='hit'){const bg=e.J>110;p.x-=e.nx*f.s.rad;p.z-=e.nz*f.s.rad;(bg?SFX.big:SFX.hit)();burst(p,bg?12:5,['#ffd23f','#ffffff',SUITS[f.s.r[5]]],bg?6:4,4);if(bg){word('big',p.clone().add(V3(0,.7,0)),1.5);F.slow=.07;shake=Math.max(shake,.4);ring(V3(f.x,0,f.z),2.2);cheer=Math.max(cheer,.5);}else if(e.J>50){word('hit',p.clone().add(V3(0,.6,0)),1.05);shake=Math.max(shake,.15);}}
  else if(e.k==='block'){SFX.block();p.y+=.4;word('block',p,1.1);}
  else if(e.k==='fall'){SFX.fall();word('fall',V3(f.x+e.nx,2,f.z+e.nz),2);burst(V3(f.x+e.nx*1.3,.2,f.z+e.nz*1.3),22,['#ffffff',LOOK[stageId].deck[0],'#ffc62e'],6,4);ring(V3(f.x+e.nx,0,f.z+e.nz),3.2);shake=.7;F.slow=.1;cheer=1;F.fell[f.i]++;}
  else if(e.k==='bump'){SFX.bump();burst(p,5,['#ffffff','#ffd23f'],4,3);}
  else if(e.k==='miss')SFX.miss();else if(e.k==='shot')SFX.shot();else if(e.k==='pull')SFX.pull();else if(e.k==='guard')SFX.guard();else if(e.k==='up')SFX.put();
  else if(e.k==='pop'){SFX.pop();burst(V3(e.x,e.y,e.z),8,['#9fe6ff','#ffffff'],3,2);}
  else if(e.k==='out'){SFX.out();F.b[f.i].userData.oa=Math.atan2(f.x,f.z)-f.a;word('out',V3(f.x,2.2,f.z),2);cheer=1;}
  else if(e.k==='over'){const o=m.over;if(o.win>=0)F.score[o.win]++;pips();F.st='end';F.t=0;F.slow=.9;F.why=o.why;F.last=o.win;cheer=1;const who=o.win===0?S.n:F.n;big(o.win<0?'平手！':o.why==='out'?`推出去了！${who}得分`:o.why==='time'?`時間到！${who}體力比較多`:`${who}得分！`,2.4);if(o.win===0||F.duo&&o.win===1)SFX.win();else SFX.lose();if(o.why==='hp')m.f.forEach((f,i)=>{if(f.hp<=0&&!f.down){f.down=1.7;f.dir=[-Math.sin(f.a),-Math.cos(f.a)];}});}}
 if(m.over)for(const f of m.f)if(f.hp<=0&&f.down&&f.down<.6)f.down=.6;m.ev.length=0;}
function nextRound(){if(Math.max(...F.score)>=2||F.round>=5)return finish();F.round++;newRound();}
function advice(){const s=build(S.r,ARENA[F.ar].g,ARENA[F.ar].mu),a=F.fell[0];if(F.why==='out'&&F.last===1)return'你最後被推出場外。站在中間一點，或換重一點、抓地力好一點的腳，會比較難被推走。';if(a>=2)return s.H>1?`你倒了 ${a} 次，重心在 ${s.H.toFixed(2)} 公尺高。試試矮一點的身體，或裝底盤配重。`:Math.abs(s.cx)>.055?`你倒了 ${a} 次，而且兩隻手不一樣重，重心偏一邊。換成差不多重的武器會更穩。`:`你倒了 ${a} 次。對手舉起武器時按「蹲穩」，就比較不會倒。`;if(s.slow)return'你的機器人太重，走得很慢。換背得動的腳，或拿掉一些重量。';return'對手舉起武器時往旁邊走開，等牠打空再反擊。電力用完時先後退休息。';}
function finish(){const won=F.score[0]>F.score[1],tie=F.score[0]===F.score[1],o=F;show('#prize',false);put('#resA','');const again={kind:o.kind,i:o.i,n:o.n,r:o.r,ar:o.ar,ai:o.ai,duo:o.duo};let b1=['再打一次',()=>startFight(again)],b2=['回工房',toShop];
 put('#resT',o.duo?(tie?'平手':`${won?S.n:o.n}（${won?'1P':'2P'}）贏了！`):tie?'平手':won?`打贏${o.n}了！`:`輸給${o.n}了`);put('#resD',`比數 ${o.score[0]} 比 ${o.score[1]}。你倒了 ${o.fell[0]} 次，對手倒了 ${o.fell[1]} 次。`);
 if(o.kind==='league'&&won&&o.i===S.w){S.w++;delete S.lose[o.i];const v=RIVALS[o.i];give(S,v.win);prize(v.win,'新零件');put('#resA',`答對一題，還能再拿到「${listOf(v.quiz[0])[v.quiz[1]].n}」。`);b1=['答題拿零件',()=>quiz(o.i)];b2=['先回工房',toShop];}
 else if(!won&&!o.duo){put('#resA',(o.kind==='league'?RIVALS[o.i].tip+' ':'')+advice());if(o.kind==='league'&&!tie)S.lose[o.i]=(S.lose[o.i]||0)+1;b1=['回工房改裝',toShop];b2=['再打一次',()=>startFight(again)];}
 else if(o.kind==='pal'&&!o.duo)S.fr++;
 if(o.kind==='league'&&won&&o.i<S.w-1)b1=['下一個對手',()=>{toShop();$('#goLeague').click();}];
 save();const up=tally();if(up)put('#resA',`得到 ${up} 顆星星 ★ `+$('#resA').textContent);put('#res1',b1[0]);$('#res1').onclick=b1[1];put('#res2',b2[0]);$('#res2').onclick=b2[1];F.st='done';open('#res');back=null;if(won)SFX.win();}
function prize([k,i],t){const p=$('#prize'),d=listOf(k)[i];p.textContent='';const m=el('img');m.src=TH[k][i];m.alt='';p.append(m,el('b','',`${t}：${d.n}`),el('span','',d.d));p.hidden=false;}

/* ---- 答題 ---- */
let asked=[];
function quiz(i){let L=QUESTIONS.map((q,j)=>j).filter(j=>QUESTIONS[j].l===S.lv&&!asked.includes(j));if(!L.length){asked=[];L=QUESTIONS.map((q,j)=>j).filter(j=>QUESTIONS[j].l===S.lv);}const j=L[Math.floor(Math.random()*L.length)],q=QUESTIONS[j],v=RIVALS[i],pz=listOf(v.quiz[0])[v.quiz[1]];asked.push(j);
 put('#quizP',`答對可以拿到「${pz.n}」`);put('#quizQ',q.q);put('#quizE','');show('#quizX',false);const x=$('#quizA');x.textContent='';const A=q.a.map((s,k)=>({s,ok:k===0})).sort(()=>Math.random()-.5);
 for(const a of A){const b=el('button','',a.s);b.type='button';b.onclick=()=>{[...x.children].forEach((o,k)=>{o.disabled=true;if(A[k].ok)o.className='yes';});if(!a.ok)b.className='no';put('#quizE',(a.ok?'答對了！':'差一點。')+q.e);show('#quizX',true);if(a.ok){SFX.yes();S.ok++;S.q.push(i);give(S,v.quiz);save();const up=tally();put('#quizP',`拿到「${pz.n}」了！`+(up?`還得到 ${up} 顆星星 ★`:''));put('#quizX','回工房試裝');$('#quizX').onclick=()=>{tab=v.quiz[0];toShop();};}else{SFX.no();put('#quizX','再試另一題');$('#quizX').onclick=()=>quiz(i);}$('#quizX').focus({preventScroll:true});};x.append(b);}open('#quiz');back=null;}

/* ---- 暫停 ---- */
function pause(){if(phase!=='fight'||!F||F.st==='done'||!$('#stop').hidden)return;const h=$('#help');h.textContent='';for(const s of['推出場外、打光體力，或時間到時體力比較多，就得一分。先拿兩分的贏。','頭上的黃色長條是身體傾斜的程度，滿了就會倒，倒下會扣體力。','蹲穩時重心變低、抓得更牢，但是不能走。',ARENA[F.ar].t+'。為了好操控，遊戲把差別調小了。'])h.append(el('p','',s));open('#stop');}
$('#pause').onclick=pause;$('#stop1').onclick=()=>{closeAll();grab();};$('#stop2').onclick=toShop;

/* ---- 輸入。用 e.code，開著注音也能操控 ---- */
function grab(){try{window.focus();}catch(e){}$('#c').focus({preventScroll:true});}
const lost=()=>phase==='fight'&&!touch&&!document.hasFocus();
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.code==='Escape'){if(phase==='fight'){if($('#stop').hidden)pause();else{closeAll();grab();}}else if($('#res').hidden&&$('#quiz').hidden)closeAll();return;}if(phase!=='fight'||sheets.some(s=>!$(s).hidden))return;if(CODE[e.code]){keys.add(e.code);e.preventDefault();if(touch){touch=false;document.body.classList.remove('touch');}}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();hold={l:0,r:0,low:0};});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;document.body.classList.add('touch');}},true);
$('#hud').parentNode.addEventListener('pointerenter',()=>{if(lost())grab();});
for(const[q,k]of[['#aL','l'],['#aR','r'],['#aD','low']]){const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();hold[k]=1;try{b.setPointerCapture(e.pointerId);}catch(_){}});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>hold[k]=0);b.addEventListener('contextmenu',e=>e.preventDefault());}
{const s=$('#stick'),k=s.firstElementChild;let id=null;s.style.pointerEvents='auto';s.style.touchAction='none';const mv=e=>{const r=s.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R*1.3,y=(e.clientY-r.top-R)/R*1.3;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}stick=[x,y];k.style.transform=`translate(${x*R*.62}px,${y*R*.62}px)`;};
 s.addEventListener('pointerdown',e=>{id=e.pointerId;try{s.setPointerCapture(id);}catch(_){}mv(e);});s.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});for(const t of['pointerup','pointercancel','lostpointercapture'])s.addEventListener(t,()=>{id=null;stick=[0,0];k.style.transform='';});}
/* 工房裡拖曳轉機器人 */
$('#c').addEventListener('pointerdown',e=>{if(phase==='fight'){grab();return;}drag=e.clientX;$('#c').setPointerCapture(e.pointerId);});$('#c').addEventListener('pointermove',e=>{if(drag===null)return;turn+=(e.clientX-drag)*.011;drag=e.clientX;});for(const t of['pointerup','pointercancel'])$('#c').addEventListener(t,()=>drag=null);

/* ---- 鏡頭和迴圈 ---- */
let camSnap=true,W=1,H=1,pr=1;const CT=V3(0,1,0),CPz=V3(0,3,9),tv=V3(0,0,0),tp=V3(0,0,0);
function size(){W=innerWidth;H=innerHeight;R3.setPixelRatio(pr);R3.setSize(W,H,false);cam.aspect=W/H;const wide=W>760;if(phase==='fight')cam.clearViewOffset();else if(wide){const o=phase==='shop'?(Math.min($('#panel').offsetWidth||432,W*.5)-(H>480?60:120))*.5:H>480?-W*.2:W*.06;cam.setViewOffset(W,H,o,phase==='title'?0:-H*.02,W,H);}else cam.setViewOffset(W,H,phase==='shop'?-W*.14:0,phase==='shop'?H*.215:H*.03,W,H);cam.updateProjectionMatrix();}
function camera(dt){const t2=Math.tan(cam.fov*Math.PI/360),wide=W>760;if(phase==='fight'&&F){const[a,b]=F.m.f,cx=(f,k)=>f.out?Math.max(-RING,Math.min(RING,f[k])):f[k],mx=(cx(a,'x')+cx(b,'x'))/2,mz=(cx(a,'z')+cx(b,'z'))/2,sx=Math.abs(cx(a,'x')-cx(b,'x')),sz=Math.abs(cx(a,'z')-cx(b,'z'));let D=Math.max(8.6,(sx/2+2.1)/(t2*cam.aspect),5.6+sz*.95+3);D=Math.min(D,wide?19:30);if(F.st==='intro')D*=1+.35*Math.max(0,1-F.t/1.1);tv.set(mx*.86,wide?1.05:.6,mz*.72);tp.set(tv.x,tv.y+D*(wide?.4:.62),tv.z+D*(wide?.92:.8));}
 else{const h=spec?spec.top+.75:2.6,D=(phase==='shop'?(wide?(H>480?h*1.75:h*1.6):h*3.5):(wide?h*1.55:h*2.6))/t2*.5+1.2;tv.set(0,h*.42,0);tp.set(0,h*.42+D*.2,D);}
 const k=camSnap?1:1-Math.exp(-dt*(phase==='fight'?4.2:5));CT.lerp(tv,k);CPz.lerp(tp,k);camSnap=false;cam.position.copy(CPz);if(shake>0&&!calm){cam.position.x+=(Math.random()-.5)*shake*.45;cam.position.y+=(Math.random()-.5)*shake*.45;}cam.lookAt(CT);}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function place(root,f,dt){root.position.set(f.x,f.out?-9*f.fallT*f.fallT:0,f.z);root.rotation.y=f.a;if(f.out){const u=root.userData;u.q.position.set(0,0,0);tiltOut(u,f);}else tiltBot(root,f,dt);poseBot(root,f,dt,T0);}
function tiltOut(u,f){const a=u.oa,k=Math.min(2.6,f.fallT*3.2);VA.set(Math.cos(a),0,-Math.sin(a));u.q.quaternion.setFromAxisAngle(VA,k);}
function tick(dt){T0+=dt;tickCrowd(T0,dt);
 if(phase==='fight'&&F){if($('#stop').hidden&&F.st!=='done')tickFight(dt);if(!F)return;F.m.f.forEach((f,i)=>{place(F.b[i],f,$('#stop').hidden?dt:0);F.b[i].visible=!(f.out&&f.fallT>2.4)&&!(f.safe>0&&!F.m.over&&Math.floor(T0*12)%2);});balls.forEach((b,i)=>{const s=F.m.shots[i];b.visible=!!s;if(s)b.position.set(s.x,s.y+Math.sin(T0*14)*.05,s.z);});tickFx(dt,14*Math.sqrt(ARENA[F.ar].g));}
 else{tickTest(dt);if(drag===null&&!test)turn+=dt*.22*(phase==='title'?1:0);if(test&&test.f){place(bot,test.f,dt);bot.rotation.y=test.f.a;com.position.set(test.f.x,0,test.f.z);com.visible=phase==='shop'&&!test.f.down;if(test.end&&Math.hypot(test.f.x,test.f.z)<.01&&!Math.hypot(test.f.tx,test.f.tz)){test=null;bot.position.set(0,0,0);bot.userData.q.position.set(0,0,0);bot.userData.q.quaternion.identity();}}else{bot.position.set(0,0,0);poseBot(bot,null,dt,T0);com.position.set(0,0,0);com.visible=phase==='shop';}
  view.rotation.y=turn;tickFx(dt,14);}
 if(bigT>0){bigT-=dt;if(bigT<=0)$('#big').className='';}}
const PJ=V3(0,0,0);function hud(){if(phase!=='fight'||!F)return;const m=F.m;m.f.forEach((f,i)=>{const q=f.hp/f.s.hp,h=$(`#w${i} .hp`);h.firstChild.style.width=q*100+'%';h.className='bar hp'+(q<.3?' low':q<.6?' mid':'');$(`#w${i} .en i`).style.width=f.en+'%';const n=$('#n'+i);PJ.set(f.x,f.s.top+(f.s.p.b.id==='horn'?1:.72),f.z).project(cam);n.style.transform=`translate(${(PJ.x*.5+.5)*W}px,${Math.max(118,(-PJ.y*.5+.5)*H)-24}px)`;n.style.visibility=f.out||f.down?'hidden':'';const l=Math.min(1,f.lean||0);n.className='lean'+(l>.08?' on':'')+(l>.62?' warn':'');n.lastElementChild.firstChild.style.width=l*100+'%';});
 put('#clock b',String(Math.ceil(m.t)));put('#clock small',`第 ${F.round} 回合`);const A=m.f[0];A.arm.forEach((a,i)=>$(i?'#aR':'#aL').className=a.ph||A.en<a.w.en?'off':'');show('#focus',lost()&&F.st!=='done'&&$('#stop').hidden);}
function snapBot(r){const s=new T.Scene();s.add(new T.HemisphereLight('#ffffff','#c8b8d8',1.8));const d=new T.DirectionalLight('#fff0d8',2.4);d.position.set(-3,5,5);s.add(d);const b=makeBot(r),C=new T.PerspectiveCamera(26,1.5,.1,50);poseBot(b,null,.016,0);b.rotation.y=-.5;s.add(b);const h=build(r).top+(r[2]===1||r[3]===1?1:.7);C.position.set(0,h*.5+1,h*2.6);C.lookAt(0,h*.48,0);R3.setPixelRatio(1);R3.setSize(270,180,false);const bg=R3.getClearAlpha();R3.setClearColor('#000',0);R3.render(s,C);const u=R3.domElement.toDataURL('image/png');size();R3.render(scene,cam);return u;}
let last=0,avg=16,slowN=0;function loop(t){requestAnimationFrame(loop);if(!run)return;const dt=Math.min(.05,(t-last)/1000||.016);avg+=((t-last)-avg)*.05;last=t;tick(dt);camera(dt);hud();R3.render(scene,cam);
 /* 跑不動就降低解析度，再不行就關影子 */
 if(avg>30&&++slowN>90){slowN=0;if(pr>.8){pr=Math.max(.75,pr*.8);size();}else if(sun.castShadow)sun.castShadow=false;}else if(avg<26)slowN=0;}
try{initView($('#c'));initCom();scene.add(view);pr=Math.min(devicePixelRatio||1,1.75);TH=thumbs();setStage('earth');remake();size();setPhase('title');addEventListener('resize',size);requestAnimationFrame(t=>{last=t;loop(t);});}catch(e){show('#nogl',true);show('#title',false);console.error(e);}
