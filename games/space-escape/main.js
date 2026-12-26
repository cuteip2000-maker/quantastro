/* 遊戲流程：標題 → 等待區 → 逃脫 → 成績。
   沒有房主：每個人都把「整局的共用狀態 S」一起廣播出去，收到別人的就合併，所以誰離開都不會中斷。
   S.g  [第幾局,編號,難度]，數字大的贏      S.p  四個操作台的內容 [版本,內容]，版本大的贏
   S.st 修好幾個艙房（4＝全修好，5＝逃出去了）  S.fo 每個艙房找到的線索  S.lo 打開的櫃子  S.wr 錯幾次  S.hi 提示次數  S.e 經過秒數 */
const $=s=>document.querySelector(s),LEVELS=[[1,'國小'],[2,'國中'],[3,'高中']],MAXP=4;
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('space-escape-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('space-escape-'+k,JSON.stringify(v));}catch(e){}}};
const me0=ls.get('me',{}),my={n:String(me0.n||'太空人'+(10+Math.floor(Math.random()*90))).slice(0,8),a:cl(me0.a|0,0,3),c:cl(me0.c??1,0,7)|0,l:cl(me0.l|0||1,1,3)};
const now=()=>performance.now()/1000,show=(q,v)=>{const e=$(q);if(e.hidden===!!v)e.hidden=!v;},put=(q,s)=>{const e=$(q);if(e.textContent!==s)e.textContent=s;},el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;};
const num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?cl(v,a,b):d,int=(v,a,b,d=0)=>Math.round(num(v,a,b,d));
let phase='title',multi=false,P=null,S=blank(),B,meG,peers=new Map(),yaw=0,pit=.62,say=[0,0],joinT=0,open=-1,near=null,padT=0,ended=false,curK=0,saidSpare=false,seenNew=-1,last=0,run=true,pr=Math.min(devicePixelRatio||1,1.75);
function blank(g=[0,0,1]){return{g,p:BLANK.map(v=>[0,v]),st:0,fo:[0,0,0,0],lo:[0,0],wr:0,hi:[0,0,0,0],e:0};}

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false),hum=null;
function sfx(f,f2,d=.15,ty='triangle',v=.16,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const seq=(a,d=.1,v=.15)=>a.forEach((f,i)=>sfx(f,f,.2,'triangle',v,i*d));
const SFX={jump:()=>sfx(300,560,.16,'triangle',.1),clue:()=>seq([660,990]),tap:()=>sfx(520,620,.07,'triangle',.08),lock:()=>sfx(200,150,.15,'square',.05),door:()=>{sfx(90,240,.7,'sawtooth',.06);sfx(700,500,.3,'sine',.05,.5);},right:()=>seq([523,659,784,1047],.11,.18),wrong:()=>{sfx(220,110,.4,'square',.09);sfx(180,90,.4,'square',.07,.15);},alarm:()=>{sfx(620,440,.45,'triangle',.05);},say:()=>sfx(800,1000,.08),win:()=>seq([523,659,784,1047,1319,1568],.13,.2),boom:()=>{sfx(70,30,2.2,'sawtooth',.16);sfx(110,400,2.4,'triangle',.1);}};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC){if(AC.state==='suspended')AC.resume();if(!hum){hum=AC.createGain();hum.gain.value=0;hum.connect(AC.destination);for(const[f,v]of[[55,.5],[82.6,.3],[110.3,.16]]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;g.gain.value=v;o.connect(g).connect(hum);o.start();}}hum.gain.setTargetAtTime(muted||document.hidden?0:.11,AC.currentTime,.4);}put('#mute',muted?'開聲音':'關聲音');}
addEventListener('pointerdown',()=>sound());addEventListener('keydown',()=>sound());document.addEventListener('visibilitychange',()=>AC&&sound());
$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);sound();$('#mute').blur();};

/* ---- 標題 ---- */
if($('#nick'))$('#nick').value=my.n;const save=()=>ls.set('me',my);
function group(q,list,key,f){const box=$(q);list.forEach(([v,label])=>{const b=el('button');b.type='button';b.setAttribute('aria-pressed',my[key]===v);f(b,v,label);b.onclick=()=>{my[key]=v;for(const o of box.children)o.setAttribute('aria-pressed',o===b);save();if(key!=='l')remakeMe();};box.append(b);});}
/* 暱稱規則和好奇島一樣：2 到 8 個字，不能有特殊符號 */
const checkNick=s=>{const n=Array.from(s).length;return n<2||n>8?'暱稱要 2 到 8 個字':/[<>&"'`\/\u0000-\u001f\u200b-\u200f\u202a-\u202e]/.test(s)?'暱稱不能有特殊符號':'';};
function nickOk(){const e=$('#nick');if(!e)return true;const s=e.value.normalize('NFKC').replace(/\s+/g,' ').trim(),bad=checkNick(s);put('#nickMsg',bad||'2 到 8 個字。隊友會看到，請不要用真實姓名。');if(bad){e.focus();return false;}e.value=my.n=s;save();return true;}
/* 星星：每種難度最多 3 顆，記最好的一局 */
const SK='escape-stars',readStars=()=>{try{const v=JSON.parse(localStorage.getItem(SK));return v&&v.level&&typeof v.level==='object'?v:{level:{}};}catch(e){return{level:{}};}};
function showStars(){const L=readStars().level,n=k=>cl(L[k]|0,0,3);$('#stars').innerHTML=LEVELS.map(([,t],k)=>`${t} <b>${'★'.repeat(n(k))}${'☆'.repeat(3-n(k))}</b>`).join('　');}
group('#animals',ANIMALS.map((a,i)=>[i,a.name]),'a',(b,v,l)=>b.textContent=l);group('#levels',LEVELS,'l',(b,v,l)=>b.textContent=l);
group('#suits',['粉紅','橘','黃','綠','藍','紫','白','深藍'].map((n,i)=>[i,n]),'c',(b,v,l)=>{b.setAttribute('aria-label',l);const i=el('i');i.style.setProperty('--k',SUITS[v]);b.append(i);});
$('#room').value=cl(ls.get('room',0)|0,0,999)||100+Math.floor(Math.random()*900);$('#room').oninput=e=>e.target.value=e.target.value.normalize('NFKC').replace(/\D/g,'');
$('#form').onsubmit=e=>{e.preventDefault();if(!nickOk())return;const r=+$('#room').value;if(!(r>0)){put('#mode','請輸入 1 到 999 的房號，和隊友用同一個。');$('#room').focus();return;}document.activeElement.blur();sound();multi=true;ls.set('room',r);S=blank();joinT=now();Net.enter(r);toLobby();};
$('#solo').onclick=()=>{if(!nickOk())return;document.activeElement.blur();sound();multi=false;S=blank();begin();};
Net.onMode=()=>put('#mode',Net.mode==='online'||self.ESCAPE_WS&&!Net.room?'和隊友輸入同一個房號，一間 2 到 4 人。':Net.mode==='tabs'?'這裡是測試模式：同一台電腦的其他分頁才看得到你。':'目前沒有連上線，可以先一個人練習。');
function remakeMe(){if(meG)scene.remove(meG);meG=makeChar(my.a,my.c);scene.add(meG);}

/* ---- 流程 ---- */
function setPhase(p){phase=p;document.body.className=p+(touch?' touch':'');show('#title',p==='title');show('#hud',p!=='title');show('#lobby',p==='lobby');show('#res',p==='result');for(const q of['#stat','#bNote','#cnt'])show(q,p!=='lobby');if(p!=='play'){closePanel();show('#brief',false);show('#notes',false);show('#act',false);}show('#says',false);keys.clear();stick=[0,0];$('#stick i').style.transform='';}
function spawn(k){B={x:(Math.random()-.5)*3,y:0,z:Z0(k)-1.8-Math.random()*1.4,vy:0,yaw:Math.PI,on:true,mv:0};yaw=0;}
function toTitle(){setPhase('title');multi=false;Net.enter(null);S=blank();P=null;spawn(0);showStars();put('#big','');hideClues();}
const hideClues=()=>CL.flat().forEach(c=>{c.g.visible=false;if(c.beam)c.beam.visible=false;});
function toLobby(){setPhase('lobby');P=null;spawn(0);put('#big','');hideClues();}
/* 誰都可以按開始；新的一局編號比較大，其他人收到就跟著進去 */
function begin(){S=blank([S.g[0]+1,1+Math.floor(Math.random()*1e9),my.l]);enterGame();sendNet();}
function enterGame(){P=makeGame(S.g[1],S.g[2]);layout(P);ended=false;saidSpare=false;padT=0;seenNew=-1;launch=0;S.e0=now()-S.e;setPhase('play');spawn(Math.min(3,S.st));curK=-1;lastSt=S.st;
  const n=multi?peers.size+1:1,L=n>1?['黃色發光的板子是你的線索，只有你看得懂。灰色的是隊友的。','走近線索按「看線索」，然後大聲說給隊友聽。','找到四份線索，再到操作台一起解開。猜錯會少 '+WRONG+' 秒。']:['一個人練習的時候，所有線索你都看得懂。','四個線索藏在艙房各處，有的在櫃子裡。走近後按「看線索」。','找齊以後，到黃色箭頭指的操作台解開。猜錯會少 '+WRONG+' 秒。'];$('#bL').replaceChildren(...L.map(t=>el('li',t)));show('#brief',S.st===0);if(!touch)$('#bGo').focus();refresh();}
$('#bGo').onclick=()=>show('#brief',false);$('#start').onclick=()=>{$('#start').blur();begin();};$('#again').onclick=()=>begin();$('#home').onclick=toTitle;$('#quit').onclick=()=>{$('#quit').blur();toTitle();};
let flT=0,launch=0,lastSt=0;function big(t,s='',d=3){const e=$('#big');e.replaceChildren(t,...(s?[el('small',s)]:[]));flT=now()+d;}
let toT=0;function toast(s){put('#toast',s);$('#toast').classList.add('on');toT=now()+2.6;}
const left=()=>LIMIT-S.e-S.wr*WRONG-S.hi.reduce((a,b)=>a+b)*HINT,mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

/* ---- 線索屬於誰 ---- */
function crew(){return[{id:multi?Net.id():'me',n:my.n,c:my.c,me:1},...[...peers].map(([id,o])=>({id,n:o.n,c:o.c}))].sort((a,b)=>a.id<b.id?-1:1).slice(0,MAXP);}
const owner=(k,i,C=crew())=>C[(i+P[k].own)%C.length],mine=(k,i)=>!!owner(k,i)?.me,found=(k,i)=>S.fo[k]>>i&1,bits=m=>[0,1,2,3].filter(i=>m>>i&1).length;
function clueCard(k,i){const c=P[k].clues[i],e=el('div',null,'clue'+(seenNew===k*4+i?' new':''));if(c.grid)e.append(grid('mini',c.grid));for(const t of c.t)e.append(el('p',t));return e;}
function grid(cls,on,f){const g=el('div',null,cls);g.append(el('span'));for(const a of'ABCDEF')g.append(el('span',a));for(let n=1;n<6;n++){g.append(el('span',n));for(const a of'ABCDEF'){const s=a+n,h=on.includes(s);if(f){const b=el('button');b.type='button';b.setAttribute('aria-label',s);b.setAttribute('aria-pressed',h);b.onclick=()=>f(s);g.append(b);}else g.append(el('i',null,h?'on':''));}}return g;}
function myClues(k){const o=[0,1,2,3].filter(i=>found(k,i)&&mine(k,i)).map(i=>clueCard(k,i));if(o.length)return o;return[el('p',k>3?'線索都用完了。':'還沒有。在艙房裡找黃色發光的板子。','empty')];}
function refresh(){if(phase!=='play')return;const k=Math.min(3,S.st);$('#nList').replaceChildren(...(S.st>3?[el('p','所有線索都用完了，快到逃生艙前面集合！','empty')]:myClues(k)));if(open>=0)drawPanel();for(let q=0;q<4;q++)showState(q,S.p[q][1]);}

/* ---- 操作台 ---- */
let pick=0;
function setP(k,v){S.p[k]=[S.p[k][0]+1,v];SFX.tap();put('#pMsg','');refresh();sendNet();}
function openPanel(k){open=k;pick=0;show('#panel',true);show('#notes',false);put('#pT',ROOMS[k].name+'操作台');put('#pG',ROOMS[k].goal);put('#pMsg','');drawPanel();keys.clear();if(!touch)$('#pClose').focus();}
function closePanel(){if(open<0)return;open=-1;show('#panel',false);}
$('#pClose').onclick=closePanel;$('#panel').onclick=e=>{if(e.target.id==='panel')closePanel();};
function drawPanel(){const k=open,p=P[k],v=S.p[k][1],b=$('#pBody'),fo=document.activeElement,fi=b.contains(fo)?[...b.querySelectorAll('button')].indexOf(fo):-1,btn=(t,f,c,col)=>{const e=el('button',t,c);e.type='button';if(col)e.style.setProperty('--k',col);e.onclick=f;return e;};
  $('#pNotes').className=k===2?'g':'';$('#pNotes').replaceChildren(el('b','我的線索'),...myClues(k));
  if(k===0){const w=el('div',null,'wire'),L=el('div',null,'w'),R=el('div',null,'p'),sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('viewBox','0 0 100 100');sv.setAttribute('preserveAspectRatio','none');
    v.forEach((s,i)=>{const e=btn(WIRES[i][0],()=>{pick=i;drawPanel();},i===1?'y':'',WIRES[i][1]);e.setAttribute('aria-pressed',pick===i);L.append(e);if(s>=0){const q=document.createElementNS(sv.namespaceURI,'path'),y=i*25+12.5,z=s*25+12.5;q.setAttribute('d',`M0 ${y}C45 ${y} 55 ${z} 100 ${z}`);q.setAttribute('stroke',WIRES[i][1]);sv.append(q);}});
    p.pl.forEach((n,s)=>{const e=btn('',()=>{const a=v.map(x=>x===s?-1:x);a[pick]=s;const w=pick;for(let j=1;j<4;j++){const q=(w+j)%4;if(a[q]<0){pick=q;break;}}setP(0,a);}),d=el('i',null,PLANETS[n].ring?'ring':'');d.style.setProperty('--k',PLANETS[n].c);e.append(d,PLANETS[n].n);R.append(e);});w.append(L,sv,R);b.replaceChildren(el('p','先點左邊的電線，再點右邊的行星。'),w);}
  if(k===1){const w=el('div',null,'valve');v.forEach((x,i)=>{const d=el('div'),s=(n,l)=>{const e=btn(l,()=>{const a=[...S.p[1][1]];a[i]=(a[i]+n+p.max+1)%(p.max+1);setP(1,a);});e.setAttribute('aria-label',VALVES[i][0]+(n>0?'加一格':'減一格'));return e;};d.style.setProperty('--k',mix(VALVES[i][1],'#12303d',.3));d.append(VALVES[i][0],s(1,'＋'),el('b',x||'－'),s(-1,'－'));w.append(d);});b.replaceChildren(el('p',`每個閥門可以轉到 1 到 ${p.max} 格。`),w);}
  if(k===2)b.replaceChildren(el('p',p.noise?'每張星圖都混了雜訊。同時出現在兩張星圖上的，才是真的星星。':'把每張星圖的星星全部合起來。'),grid('sky',v,s=>setP(2,v.includes(s)?v.filter(x=>x!==s):[...v,s])));
  if(k===3){const w=el('div',null,'steps'),a=el('div',null,'slots'),c=el('div',null,'pal');a.style.setProperty('--n',p.n);for(let i=0;i<p.n;i++){const s=v[i];const e=s==null?btn(i+1,()=>{},'no'):btn(STEPS[s][0],()=>setP(3,v.filter(x=>x!==s)),'',mix(STEPS[s][1],'#12303d',.25));if(s!=null)e.setAttribute('aria-label',`第 ${i+1} 個，${STEPS[s][0]}，按一下拿掉`);a.append(e);}for(let i=0;i<p.n;i++){const e=btn(STEPS[i][0],()=>setP(3,[...S.p[3][1],i]),'',mix(STEPS[i][1],'#12303d',.25));e.disabled=v.includes(i);c.append(e);}w.append(a,c);b.replaceChildren(el('p','從第 1 個開始，照順序點下面的按鈕。點上面的可以拿掉。'),w);}
  if(fi>=0)b.querySelectorAll('button')[fi]?.focus();const h=S.hi[k];$('#pHint').textContent=h<2?`看提示（少 ${HINT} 秒）`:'提示用完了';$('#pHint').disabled=h>1;if(h)$('#pNotes').append(...[...Array(h)].map((_,i)=>{const e=el('div',null,'clue');e.append(el('p','提示：'+p.hint(i)));return e;}));}
$('#pHint').onclick=()=>{if(S.hi[open]<2){S.hi[open]++;SFX.clue();refresh();sendNet();}};
$('#pOk').onclick=()=>{const k=open,v=S.p[k][1];if(k!==S.st)return;if(k===0&&v.includes(-1)||k===1&&v.includes(0)||k===2&&!v.length||k===3&&v.length<P[3].n){put('#pMsg',['四條電線都要接上。','四個閥門都要轉到 1 以上。','先點出星星。','每一格都要排上去。'][k]);return;}
  const w=wrongs(k,P[k],v);if(w){S.wr++;SFX.wrong();put('#pMsg',(k===2?`還有 ${w} 顆星星不對（多點或漏掉）`:`有 ${w} 個地方不對`)+`，少了 ${WRONG} 秒。再和隊友對一次線索。`.replace(multi?'':'再和隊友對一次線索','再看一次線索'));sendNet();return;}
  S.st=k+1;advance();sendNet();};
/* 進度往前：自己解開的或隊友解開的都走這裡 */
function advance(){if(S.st===lastSt)return;const k=S.st-1;lastSt=S.st;closePanel();seenNew=-1;show('#notes',false);if(S.st<=4){SFX.right();SFX.door();big(ROOMS[k].done,ROOMS[k].learn+(S.st===4?' 所有人快到逃生艙前面的圓圈集合！':' 往前走到'+ROOMS[S.st].name+'。'),8);}else{launch=now();SFX.boom();setTimeout(()=>SFX.win(),1800);}refresh();}

/* ---- 附近有什麼可以做 ---- */
function findNear(){if(phase!=='play'||S.st>3)return null;const k=S.st;let b=null,bd=2.1;const t=(o,d)=>{if(d<bd){bd=d;b=o;}};
  for(const c of CL[k]){if(c.lk!=null&&!(S.lo[k]>>c.lk&1))continue;const d=Math.hypot((c.ax??c.x)-B.x,(c.az??c.z)-B.z,k===2?(c.y-B.y-1)*1.6:0);const m=mine(k,c.i),f=found(k,c.i);if(m&&!f)t({k:'clue',c,t:'看線索'},d-.5);else if(!f)t({k:'other',c,t:`這是${owner(k,c.i).n}的線索`,dim:1},d);}
  if(k<2)for(const l of LK[k])if(!(S.lo[k]>>l.i&1))t({k:'lock',l,t:'打開櫃子'},Math.hypot(l.x-B.x,l.z-B.z));
  const p=PN[k],d=Math.hypot(p.x-B.x,p.z-B.z);if(d<(p.r||1.9))t({k:'panel',t:'使用操作台'},k===0||k===1?Math.min(d,Math.abs(p.x-B.x)):d-1.2);return b;}
function act(){if(!near||open>=0||phase!=='play')return;const k=S.st;
  if(near.k==='clue'){S.fo[k]|=1<<near.c.i;seenNew=k*4+near.c.i;SFX.clue();show('#notes',true);show('#says',false);refresh();$('#nList .new')?.scrollIntoView({block:'nearest'});sendNet();}
  if(near.k==='other'){SFX.lock();toast(`只有${owner(k,near.c.i).n}看得懂這份線索，叫他過來看。`.replace('他','對方'));}
  if(near.k==='lock'){S.lo[k]|=1<<near.l.i;SFX.door();if(!CL[k].some(c=>c.lk===near.l.i))toast('櫃子裡是空的，再找找看。');refresh();sendNet();}
  if(near.k==='panel')openPanel(k);near=null;}
$('#act').onclick=()=>{$('#act').blur();act();};
$('#bNote').onclick=()=>{$('#bNote').blur();const h=$('#notes').hidden;show('#notes',h);show('#says',false);};$('#nClose').onclick=()=>show('#notes',false);
const SAY=['過來這裡！','我有線索','再說一次','等我一下','我懂了！','好耶！'];
SAY.forEach((t,i)=>{const b=el('button',t);b.type='button';b.onclick=()=>{say=[say[0]+1,i];show('#says',false);bubble(meG,t);SFX.say();sendNet();};$('#says').append(b);});
$('#bSay').onclick=()=>{$('#bSay').blur();show('#says',$('#says').hidden);show('#notes',false);};
function bubble(g,t){if(g.bub){g.remove(g.bub);g.bub.material.map.dispose();}const s=nameTag(t,'#ffe27a');s.scale.set(3.6,.9,1);s.position.y=3;g.add(s);g.bub=s;g.bubT=now()+3.5;}

/* ---- 連線 ---- */
const FULL='這間已經有 4 個人了，請換一個房號。';
function sendNet(){if(!multi)return;const r=v=>Math.round(v*100)/100;const{e0,...s}=S;Net.send({n:my.n,a:my.a,c:my.c,l:my.l,ag:Math.round(now()-joinT),r:[r(B.x),r(B.y),r(B.z),r(B.yaw),B.an|0],sy:say,S:S.g[0]?JSON.parse(JSON.stringify({...s,e:Math.round(S.e)})):null});}
/* 別人送來的資料都先檢查，超出範圍的不採用 */
const CELL=/^[A-F][1-5]$/;
function cleanVal(k,v){if(!Array.isArray(v))return null;if(k<2){return v.length===4&&v.every(x=>Number.isInteger(x)&&x>=(k?0:-1)&&x<=(k?P[1].max:3))?v.slice():null;}
  if(new Set(v).size!==v.length)return null;return k===2?v.length<=30&&v.every(x=>typeof x==='string'&&CELL.test(x))?v.slice():null:v.length<=P[3].n&&v.every(x=>Number.isInteger(x)&&x>=0&&x<P[3].n)?v.slice():null;}
function mergeS(o){if(!o||typeof o!=='object'||!Array.isArray(o.g))return;const g=[int(o.g[0],0,1e6),int(o.g[1],0,1e9),int(o.g[2],1,3,1)];if(!g[0]||!g[1])return;
  if(g[0]>S.g[0]||g[0]===S.g[0]&&g[1]>S.g[1]){S=blank(g);S.e=num(o.e,0,LIMIT+SPARE);S.st=int(o.st,0,5);enterGame();}else if(g[0]!==S.g[0]||g[1]!==S.g[1])return;
  if(!P)return;let ch=false;const up=(a,i,v)=>{if(v!==a[i]){a[i]=v;ch=true;}},A=v=>Array.isArray(v)?v:[];
  for(let k=0;k<4;k++){up(S.fo,k,S.fo[k]|int(A(o.fo)[k],0,15));if(k<2)up(S.lo,k,S.lo[k]|int(A(o.lo)[k],0,15));up(S.hi,k,Math.max(S.hi[k],int(A(o.hi)[k],0,2)));
    const q=A(o.p)[k];if(Array.isArray(q)){const n=int(q[0],0,1e6),v=cleanVal(k,q[1]);if(v&&(n>S.p[k][0]||n===S.p[k][0]&&JSON.stringify(v)>JSON.stringify(S.p[k][1]))){S.p[k]=[n,v];ch=true;}}}
  up(S,'wr',Math.max(S.wr,int(o.wr,0,99)));const e=num(o.e,0,LIMIT+SPARE);if(e>S.e+1.5){S.e=e;S.e0=now()-e;}
  const st=int(o.st,0,5);if(st>S.st){S.st=st;if(phase==='play')advance();ch=true;}if(ch)refresh();}
function syncNet(){if(Net.mode==='full'){toTitle();put('#mode',FULL);return;}const L=Net.peers(),seen=new Set(),id=Net.id(),age=now()-joinT;let ch=false,older=0;
  for(const{id:pid,p}of L){const ag=num(p.ag,0,1e6);if(ag>age+.6||Math.abs(ag-age)<=.6&&pid<id)older++;}
  if(older>=MAXP){toTitle();put('#mode',FULL);return;}
  for(const{id:pid,p}of L.slice(0,MAXP+2)){seen.add(pid);let o=peers.get(pid);const a=int(p.a,0,3),c=int(p.c,0,7),n=[...String(p.n)].slice(0,8).join('');
    if(!o||o.a!==a||o.c!==c||o.n!==n){if(o)scene.remove(o.g);const sy=Array.isArray(p.sy)?p.sy[0]:0;o={x:0,y:0,z:0,yaw:0,sy,...o,a,c,n,g:makeChar(a,c),nu:!o};o.g.add(nameTag(n));scene.add(o.g);peers.set(pid,o);ch=true;}
    const r=Array.isArray(p.r)?p.r:[];o.tx=num(r[0],-8,8);o.ty=num(r[1],0,9);o.tz=num(r[2],-55,2);o.tw=num(r[3],-1e3,1e3);o.an=int(r[4],0,5);
    if(o.nu||Math.hypot(o.tx-o.x,o.tz-o.z)>7){o.x=o.tx;o.y=o.ty;o.z=o.tz;o.nu=0;}
    if(Array.isArray(p.sy)&&p.sy[0]!==o.sy){o.sy=p.sy[0];const t=SAY[p.sy[1]];if(t){bubble(o.g,t);SFX.say();}}
    mergeS(p.S);if(phase==='title')return;}
  for(const[k,o]of peers)if(!seen.has(k)){scene.remove(o.g);peers.delete(k);ch=true;if(phase==='play')toast(`${o.n}離線了，線索重新分給在場的人。`);}
  if(ch){refresh();$('#team').replaceChildren(...crew().map(c=>{const s=el('span'),i=el('i');i.style.setProperty('--k',SUITS[c.c]);s.append(i,c.n+(c.me?'（你）':''));return s;}));}
  if(phase==='lobby'){const n=peers.size+1;put('#lobT',`${$('#room').value} 號房，現在 ${n} 人`);put('#lobP',Net.mode==='solo'?'還沒連上線，再等一下。':n<2?'等隊友輸入同一個房號。':n<4?'人到齊就按開始，誰按都可以。':'四個人到齊了，可以開始！');put('#start',n<2?'先一個人開始':`開始任務（${LEVELS[my.l-1][1]}題目）`);}}
setInterval(()=>{if(multi){syncNet();if(multi)sendNet();}else if(peers.size){for(const o of peers.values())scene.remove(o.g);peers.clear();$('#team').replaceChildren();}},120);

/* ---- 操作 ---- */
let touch=matchMedia('(pointer:coarse)').matches,stick=[0,0],jumpP=false;const keys=new Set(),cv=$('#c');
const MOVE={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'},busy=()=>open>=0||!$('#brief').hidden;
addEventListener('keydown',e=>{if(phase==='title'||phase==='result')return;if(e.code==='Escape'){if(open>=0)closePanel();else{show('#brief',false);show('#notes',false);show('#says',false);}return;}if(busy())return;if(MOVE[e.code]){keys.add(MOVE[e.code]);e.preventDefault();}if(e.code==='Space'){if(e.target.tagName==='BUTTON')return;if(!e.repeat)jumpP=true;e.preventDefault();}if(e.code==='KeyE'&&!e.repeat){act();e.preventDefault();}});
addEventListener('keyup',e=>{if(MOVE[e.code])keys.delete(MOVE[e.code]);});addEventListener('blur',()=>keys.clear());
addEventListener('touchstart',()=>{if(!touch){touch=true;document.body.classList.add('touch');}},{passive:true});
let sid=null,so=null,lid=null,lo=null;
cv.addEventListener('pointerdown',e=>{if(phase==='title')return;cv.setPointerCapture(e.pointerId);if(e.pointerType!=='mouse'&&sid===null&&e.clientX<innerWidth*.5){sid=e.pointerId;so=[e.clientX,e.clientY];}else if(lid===null){lid=e.pointerId;lo=[e.clientX,e.clientY];}});
cv.addEventListener('pointermove',e=>{if(e.pointerId===sid){const x=(e.clientX-so[0])/46,y=(e.clientY-so[1])/46,m=Math.max(1,Math.hypot(x,y));stick=[x/m,-y/m];$('#stick i').style.transform=`translate(${stick[0]*40}px,${-stick[1]*40}px)`;}
  if(e.pointerId===lid){yaw-=(e.clientX-lo[0])*.006;pit=cl(pit+(e.clientY-lo[1])*.004,.28,1.15);lo=[e.clientX,e.clientY];}});
const sEnd=e=>{if(e.pointerId===sid){sid=null;stick=[0,0];$('#stick i').style.transform='';}if(e.pointerId===lid)lid=null;};cv.addEventListener('pointerup',sEnd);cv.addEventListener('pointercancel',sEnd);
$('#bJump').addEventListener('pointerdown',e=>{e.preventDefault();jumpP=true;});addEventListener('contextmenu',e=>{if(phase!=='title')e.preventDefault();});

/* ---- 每一格 ---- */
const camT=new T.Vector3(),camP=new T.Vector3(),UP=new T.Vector3();
const lerpA=(a,b,k)=>a+(mod(b-a+Math.PI,6.28318530718)-Math.PI)*k;
function step(dt){let mx=stick[0],mf=stick[1];if(keys.size){mx=(keys.has('r')?1:0)-(keys.has('l')?1:0);mf=(keys.has('u')?1:0)-(keys.has('d')?1:0);}if(busy()||launch)mx=mf=0;const l=Math.hypot(mx,mf);if(l>1){mx/=l;mf/=l;}
  const zg=phase==='play'&&S.st===2&&B.z<Z0(2)&&B.z>Z0(3),sp=zg?4.4:5.4,s=Math.sin(yaw),c=Math.cos(yaw),vx=(mx*c-mf*s)*sp,vz=(-mx*s-mf*c)*sp;B.mv=Math.hypot(vx,vz);
  const G=zg?4.6:22;if(jumpP&&B.on&&!busy()){B.vy=zg?5.9:8.2;B.on=false;SFX.jump();}jumpP=false;
  B.x+=vx*dt;B.z+=vz*dt;const y0=B.y;B.vy-=G*dt;B.y+=B.vy*dt;const fl=collide({...B,y:Math.max(B.y,y0-.01)},.3);const q={x:B.x,y:B.y,z:B.z};collide(q);B.x=q.x;B.z=q.z;if(B.y<=fl&&B.vy<=0){B.y=fl;B.vy=0;B.on=true;}else if(B.y>fl+.05)B.on=false;
  if(B.mv>.3)B.yaw=lerpA(B.yaw,Math.atan2(vx,vz),Math.min(1,dt*13));B.an=launch?5:!B.on?2:B.mv>.3?1:0;B.fl=fl;}
function frame(dt){const t=now();
  if(phase!=='title'){for(let n=Math.ceil(dt/.034),i=0;i<n;i++)step(dt/n);}
  if(phase==='play'&&!launch&&!ended){S.e=t-S.e0;const r=left();if(r<=0&&!saidSpare){saidSpare=true;SFX.wrong();big('氧氣用完了！','打開備用氧氣，還有 5 分鐘。',4);}
    put('#clock',r>0?mmss(r):'備用 '+mmss(r+SPARE));$('#clock').className=r<60?'low':'';if(r<=-SPARE){ended=true;result(false);}
    const k=Math.min(3,S.st);put('#goal',S.st>3?'快到逃生艙前面的圓圈集合':`${ROOMS[k].name}：${ROOMS[k].goal}`);put('#cnt',S.st>3?'':`找到線索 ${bits(S.fo[k])}／4`);
    near=busy()?null:findNear();show('#act',!!near);if(near){put('#act',near.t);$('#act').className=near.dim?'dim':'';}
    if(S.st===4&&!launch){const z=Z0(4)+3.1,inn=o=>Math.hypot(o.x-0,o.z-z)<2.3,all=[B,...peers.values()],n=all.filter(inn).length;padT=n===all.length?padT+dt:0;if(n&&n<all.length)put('#cnt',`圓圈裡有 ${n}／${all.length} 人`);if(padT>1.6){S.st=5;advance();sendNet();}}
    if((alarmN+=dt)>3){alarmN=0;if(S.st<2&&!busy())SFX.alarm();}}
  if(launch&&phase==='play'&&t-launch>4.6)result(true);
  /* 線索和櫃子 */
  if(P){for(let k=0;k<4;k++){for(const c of CL[k]){const vis=phase!=='title'&&k<=S.st;c.g.visible=vis&&(c.lk==null||!!(S.lo[k]>>c.lk&1));if(vis)drawTablet(c,found(k,c.i)?'read':mine(k,c.i)?'mine':'other');if(k===2){const w=SV.zg??1;c.g.position.y=1.4+(c.y-1.4)*w+Math.sin(t*1.1+c.i)*.12;c.g.rotation.y=Math.sin(t*.5+c.i)*.4;const h=c.g.position.y-.3;c.beam.visible=vis&&k===S.st&&!found(k,c.i);c.beam.scale.y=h;c.beam.position.set(c.x,h/2,c.z);c.beam.material.color.copy(c.h.material.color);}c.h.scale.setScalar(2+Math.sin(t*4+c.i)*.35);}}}
  for(let k=0;k<2;k++)for(const l of LK[k]){const o=P&&(S.lo[k]>>l.i&1)?1:0;l.a+=(o-l.a)*Math.min(1,dt*7);l.d.rotation.y=-l.a*1.9;}
  PN.forEach((p,k)=>p.mark.visible=phase==='play'&&k===S.st);
  /* 人物 */
  const ti=phase==='title';if(ti){B.x=2.2;B.z=Zc(1)+4.6;B.y=0;B.yaw=.7;B.an=5;B.mv=0;B.fl=0;}meG.position.set(B.x,B.y,B.z);meG.rotation.y=B.yaw;poseChar(meG,B.an,B.mv,dt,B.fl);
  for(const o of peers.values()){const k=Math.min(1,dt*11),x=o.x,z=o.z;o.x+=(o.tx-x)*k;o.y+=(o.ty-o.y)*k;o.z+=(o.tz-z)*k;o.yaw=lerpA(o.yaw,o.tw,k);o.g.position.set(o.x,o.y,o.z);o.g.rotation.y=o.yaw;poseChar(o.g,o.an,Math.hypot(o.x-x,o.z-z)/Math.max(dt,.001),dt,0);}
  for(const g of[meG,...[...peers.values()].map(o=>o.g)])if(g.bub&&t>g.bubT){g.remove(g.bub);g.bub.material.map.dispose();g.bub=null;}
  /* 鏡頭 */
  if(ti){const a=.62+Math.sin(t*.12)*.12,wide=innerWidth>innerHeight;camT.set(wide?-9:0,0,wide?-20:-25);UP.set(camT.x+Math.sin(a)*30,wide?25:44,camT.z+Math.cos(a)*(wide?33:46));camP.copy(UP);cam.position.copy(camP);cam.lookAt(camT);}
  else{const port=innerWidth<innerHeight,D=(port?9.6:8.4),h=Math.sin(pit)*D,d=Math.cos(pit)*D,k=Math.min(1,dt*9);UP.set(B.x,B.y*.7+1.25,B.z-.5);if(camT.distanceTo(UP)>14)camT.copy(UP);camT.lerp(UP,k);let sh=0;if(launch){sh=Math.min(1,(t-launch)/1.5)*.14;}
    camP.set(camT.x+Math.sin(yaw)*d+(Math.random()-.5)*sh,camT.y+h+(Math.random()-.5)*sh,camT.z+Math.cos(yaw)*d);cam.position.copy(camP);cam.lookAt(camT);}
  lamp.position.set(B.x-Math.sin(B.yaw)*.3,B.y+2.6,B.z-Math.cos(B.yaw)*.3);lamp.target.position.set(B.x+Math.sin(B.yaw)*5,B.y,B.z+Math.cos(B.yaw)*5);
  stationFrame(t,dt,ti?{x:0,z:-26}:B,phase==='play'||phase==='result'?S.st:ti?4:0,phase!=='play'&&phase!=='result');if(launch){const w=cl((t-launch-2.4)/1.8,0,1);R3.domElement.style.filter=w?`brightness(${1+w*2.4})`:'';}else R3.domElement.style.filter='';
  if(flT&&t>flT){flT=0;put('#big','');}if(toT&&t>toT){toT=0;$('#toast').classList.remove('on');}
  R3.render(scene,cam);}
let alarmN=0;
function result(win){const L=left(),clean=S.wr<=2,n=win?1+(L>0?1:0)+(clean?1:0):0,used=S.e;ended=true;setPhase('result');launch=0;put('#big','');
  put('#rT',win?'逃出去了！':'救援隊把大家接走了');if(win){const v=readStars(),k=S.g[2]-1;if(n>(v.level[k]|0)){v.level[k]=n;try{localStorage.setItem(SK,JSON.stringify(v));}catch(e){}}
    $('#rS').innerHTML=`<b>${'★'.repeat(n)}${'☆'.repeat(3-n)}</b>　逃出太空站${L>0?'、沒用到備用氧氣':''}${clean?'、最多錯 2 次':''}${n<3?'。還差：'+[L>0?'':'不用備用氧氣',clean?'':'最多錯 2 次'].filter(Boolean).join('、'):'，三顆全拿！'}`;}
  else put('#rS',`這次修好了 ${Math.min(4,S.st)} 個艙房。再試一次，題目會換新的。`);
  put('#rStat',`花了 ${mmss(used)}，錯 ${S.wr} 次，看了 ${S.hi.reduce((a,b)=>a+b)} 次提示。`);
  const q=P,T1=q[0].ans.map((s,i)=>`${PLANETS[q[0].pl[s]].f[S.g[2]-1]}：${PLANETS[q[0].pl[s]].n}`).join('；')+'。',L2=[T1+ROOMS[0].learn,ROOMS[1].learn,`${q[2].star.n}：${q[2].star.e}${ROOMS[2].learn}`,ROOMS[3].learn].slice(0,win?4:Math.max(0,S.st));show('#rH',L2.length);$('#recap').replaceChildren(...L2.map(t=>el('p',t)));if(!touch)$('#again').focus();}
function size(){const w=innerWidth,h=innerHeight;R3.setPixelRatio(pr);R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?62:50;cam.updateProjectionMatrix();}
let slow=0;function loop(ms){if(!run)return;requestAnimationFrame(loop);const d=(ms-last)/1000;last=ms;frame(cl(d,.001,.1));if(document.hidden)return;
  /* 跑不順就先降解析度，再關影子 */
  slow=d>.036?slow+1:Math.max(0,slow-.5);if(slow>50){slow=0;if(pr>.7){pr*=.8;size();}else if(R3.shadowMap.enabled){R3.shadowMap.enabled=false;sunL.castShadow=false;scene.traverse(o=>o.material&&(o.material.needsUpdate=true));}}}
try{initStation(cv);}catch(e){console.error(e);show('#nogl',true);throw e;}
layout(makeGame(1,1));SV.stage=4;for(let k=0;k<4;k++)showState(k,[[0,1,2,3],[3,4,2,5],STARS[2].s.split(' '),[0,1,2]][k]);
remakeMe();toTitle();Net.onMode();Net.init();size();addEventListener('resize',size);sound0();requestAnimationFrame(loop);
if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>self.SITE&&SITE.boot());
function sound0(){put('#mute',muted?'開聲音':'關聲音');}
