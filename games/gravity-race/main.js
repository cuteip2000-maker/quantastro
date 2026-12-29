/* 遊戲流程：選賽道 → 倒數 → 比三圈（答題門、噴射、跳台）→ 成績和排行榜。 */
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,put=(q,s)=>{const e=$(q);if(e.textContent!==String(s))e.textContent=s;};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=s;if(c)e.className=c;return e;};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('gravity-race-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('gravity-race-'+k,JSON.stringify(v));}catch(e){}}};
/* 存檔。rec 是每條賽道的紀錄 {st 星星, b 排行榜 [{n 暱稱,t 秒,a 車手,c 顏色}], g 最佳紀錄的路線, j 最遠一跳} */
const sv=Object.assign({a:0,c:1,k:0,mode:0,lv:0,n:'',seen:{},rec:{}},ls.get('save',null));if(!TRACKS[sv.k])sv.k=0;if(!sv.rec||typeof sv.rec!=='object')sv.rec={};
if(sv.q===undefined)sv.q=matchMedia('(pointer:coarse)').matches?0:1;if(!CARS[sv.v])sv.v=0;const save=()=>{ls.set('save',sv);if(window.SITE)SITE.write(sv);},rec=id=>sv.rec[id]||(sv.rec[id]={st:0,b:[],g:null,j:0});
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2);},stars=n=>{const e=el('span','','stars'),s=el('s','★'.repeat(3-n));e.setAttribute('aria-label',n+' 顆星');e.append('★'.repeat(n));e.append(s);return e;};

let phase='title',me=null,cars=[],ghost=null,cd=0,clock=0,run=true,last=0,pr=1,acc=0,G=0,busy=false,over=0,right=0,asked=[],deck=[],lapT=[],trace=[],trT=0;
const keys=new Set(),tch={l:0,r:0,b:0,d:0};let touch=matchMedia('(pointer:coarse)').matches;

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false),eng=null,beat=0;
function tone(f,f2,d=.15,ty='triangle',v=.14,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.14,i*g));
const SFX={beep:()=>tone(440,440,.18,'square',.07),go:()=>tone(880,880,.5,'square',.08),boost:()=>{tone(180,900,.45,'sawtooth',.09);tone(90,300,.6,'square',.05);},yes:()=>arp([659,880,1175],.16),no:()=>tone(220,130,.3,'square',.06),land:v=>tone(150,55,.18,'sine',Math.min(.25,.08+v*.01)),wall:()=>tone(200,80,.14,'square',.08),spin:()=>{tone(150,50,.3,'square',.14);tone(900,320,.9,'sawtooth',.045);},bump:()=>tone(260,120,.12,'triangle',.16),fall:()=>tone(700,80,.9,'sine',.12),lap:()=>arp([784,1047],.2),win:()=>arp([523,659,784,1047,1319],.3,.12)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=500;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g).connect(AC.destination);o.start();o2.start();eng={o,o2,f,g};}catch(e){}if(AC&&AC.state==='suspended')AC.resume();}
function engine(){if(!eng)return;const on=phase==='race'&&!muted&&!document.hidden&&!paused(),v=me?Math.abs(me.f):0,k=(v*7)%80,t=AC.currentTime,p=52+v*2.1+k*.5+(me&&!me.on?26:0);eng.o.frequency.setTargetAtTime(p,t,.05);eng.o2.frequency.setTargetAtTime(p*.5,t,.05);eng.f.frequency.setTargetAtTime(260+v*14+(me&&me.boost>0?700:0),t,.05);eng.g.gain.setTargetAtTime(on?.035+(me&&me.boost>0?.02:0):0,t,.06);}
setInterval(()=>{if(!AC||muted||document.hidden||phase!=='race'||cd>0||paused())return;const R=[0,0,5,3][(beat>>4)%4],b=110*Math.pow(2,R/12),s=[1,1.5,2,2.4,3,2.4,2,1.5];if(beat%2===0)tone(b/2*(beat%8===6?1.5:1),b/2,.2,'triangle',.1);tone(b*2*s[beat%8],b*2*s[beat%8],.13,'triangle',beat%4?.022:.036);if(beat%4===2)tone(1600,500,.04,'square',.018);beat++;},150);
addEventListener('pointerdown',sound);addEventListener('keydown',sound);const muteT=()=>put('#mute',muted?'出聲':'靜音');$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);muteT();$('#mute').blur();grab();};

$('#vw').onclick=()=>{viewSwap();$('#vw').blur();grab();};const qtT=()=>put('#qt',sv.q?'高畫質':'順暢');$('#qt').onclick=()=>{sv.q=sv.q?0:1;save();setHD(sv.q);qtT();titleUI();$('#qt').blur();grab();};

/* ---- 標題 ---- */
const PK={earth:'#3f8fe0',moon:'#a6a7ae',mars:'#cf6a3c',europa:'#8fc3dd'};
TRACKS.forEach((t,i)=>{const b=el('button'),k=el('i');b.type='button';k.style.setProperty('--k',PK[t.id]);b.append(k,el('b',t.n),el('em',t.gt),el('span',t.d));b.onclick=()=>{if(sv.k===i)return;sv.k=i;save();titleUI();fade(()=>{buildWorld(i);stage();});};$('#tracks').append(b);});
const seg=(q,L,k,f)=>L.forEach((s,i)=>{const b=el('button',s);b.type='button';b.onclick=()=>{sv[k]=i;save();titleUI();f&&f();};$(q).append(b);});
seg('#cars',CARS.map(c=>c.n),'v',()=>stage());seg('#animals',ANIMALS.map(a=>a.name),'a',()=>stage());seg('#modes',['和電腦比','挑戰紀錄'],'mode');seg('#lvs',['慢','中','快'],'lv');$('#qs').onclick=()=>{sv.q=sv.q?0:1;save();setHD(sv.q);titleUI();};
SUITS.forEach((c,i)=>{if(i>5&&i!==6&&i!==7)return;const b=el('button');b.type='button';b.style.setProperty('--k',c);b.setAttribute('aria-label',['粉紅','橘','黃','綠','藍','紫','白','深藍'][i]);b.onclick=()=>{sv.c=i;save();titleUI();stage();};$('#cols').append(b);});
$('#nm').value=sv.n;$('#nm').oninput=()=>{sv.n=$('#nm').value.trim().slice(0,8);save();};
function carUI(){const c=CARS[sv.v];put('#carD',c.d);$('#carB').replaceChildren(...['速度','起步','抓地'].map((n,i)=>{const e=el('span',n),b=el('i');b.style.setProperty('--w',c.bars[i]*20+'%');e.setAttribute('aria-label',`${n} ${c.bars[i]} 格，滿分 5 格`);e.append(b);return e;}));}
function titleUI(){const on=(q,k)=>[...$(q).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===sv[k]));on('#tracks','k');on('#cars','v');carUI();on('#animals','a');on('#cols','c');on('#modes','mode');on('#lvs','lv');put('#qs','畫質：'+(sv.q?'高畫質':'順暢'));show('#qs',!!HDL[TRACKS[sv.k].id]);show('#lvBox',!sv.mode);show('#nmBox',!!sv.mode);
  [...$('#tracks').children].forEach((b,i)=>{const r=sv.rec[TRACKS[i].id];b.querySelector('em').textContent=TRACKS[i].gt+(r&&r.st?' '+'★'.repeat(r.st):'');});}
$('#form').onsubmit=e=>{e.preventDefault();document.activeElement.blur();sound();const t=TRACKS[sv.k];if(sv.seen[t.id])return start();brief();};
/* 第一次到這個地方：先看重力有多大 */
function gravBars(q,f,now){const m=Math.max(...TRACKS.map(t=>f(t)));$(q).replaceChildren(...TRACKS.map((t,i)=>{const d=el('div','','bar'),s=el('span'),k=el('i');k.style.setProperty('--k',i===now?'#d8352c':'#aeb3c6');s.style.setProperty('--w',(f(t)/m*76).toFixed(1)+'%');s.append(k,el('b',f(t,1)));d.append(t.sh,s);return d;}));}
function brief(){const t=TRACKS[sv.k];put('#brT',t.n+'，'+t.gt);gravBars('#brG',(a,s)=>s?(a.g/9.81).toFixed(2).replace('1.00','1')+' 倍':a.g,sv.k);put('#brP',t.tip);show('#brief',true);$('#brX').focus();}
$('#brX').onclick=()=>{show('#brief',false);sv.seen[TRACKS[sv.k].id]=1;save();start();};
$('#quit').onclick=()=>toTitle();$('#rsX').onclick=()=>toTitle();$('#rsA').onclick=()=>{show('#res',false);start();};
function fade(f){if(busy)return;busy=true;$('#fade').className='on';setTimeout(()=>{try{f();}finally{$('#fade').className='';busy=false;}},260);}
function toTitle(){show('#res',false);fade(()=>{stage();titleUI();setPhase('title');});}
const nameOf=()=>sv.n||ANIMALS[sv.a].name+'車手';

/* ---- 上場 ---- */
function clear(){for(const c of cars)scene.remove(c.k.o);cars=[];if(ghost){scene.remove(ghost.k.o);ghost=null;}}
function addCar(a,c,o,g){const v=o.kd||0,k=g?ghostKart(a,c,v):makeKart(a,c,v);scene.add(k.o);return newCar({k,a,c,...o});}
function stage(){clear();me=addCar(sv.a,sv.c,{kd:sv.v});cars=[me];place(me,W.L-8,0);pose(me,.1,true);for(const g of W.gm)setGate(g,null);setHD(sv.q);}
function start(){fade(()=>{clear();const race=!sv.mode;me=addCar(sv.a,sv.c,{name:nameOf(),kd:sv.v});cockpit(me);cars=[me];const grid=[[-7,2.6],[-7,-2.6],[-14,2.6],[-14,-2.6]];
  const put1=(c,i)=>{place(c,grid[i][0],grid[i][1]);c.prog=grid[i][0];};put1(me,0);
  if(race){const as=[0,1,2,3].filter(a=>a!==sv.a),cs=[0,2,3,4,5,1].filter(c=>c!==sv.c);as.forEach((a,i)=>{const c=addCar(a,cs[i],{name:ANIMALS[a].name,sk:[1.015,.985,.95][i],lt:1+i,tl:grid[i+1][1],ai:1,kd:[0,1,2,3].filter(v=>v!==sv.v)[i],v:0});c.in=null;put1(c,i+1);c.lat=grid[i+1][1];cars.push(c);});}
  else{const g=rec(W.def.id).g;if(g&&g.p){ghost=addCar(g.a,g.c,{name:g.n,kd:CARS[g.v]?g.v:0},true);ghost.d=unpack(g.p);ghost.in=null;}}
  cars.forEach(c=>pose(c,.1,true));setHD(sv.q);show('#qt',HDOK());qtT();viewT();clock=0;cd=3.6;over=0;right=0;asked=[];lapT=[];trace=[];trT=0;me.lapNo=1;me.lapAt=0;deck=QS[W.def.id].map((q,i)=>i).sort(()=>Math.random()-.5);
  W.gm.forEach(g=>nextQ(g));camSnap=true;askG=null;show('#ask',false);show('#fly',false);$('#pops').replaceChildren();$('#keys').className='';put('#gv',W.def.gt);setPhase('race');});}
/* 路線紀錄：每 0.2 秒一筆 [走了多遠, 偏多少, 多高]，用差值存，很省空間 */
function pack(t){let p=[0,0,0];return t.map(r=>{const q=[Math.round(r[0]*4),Math.round(r[1]*8),Math.round(r[2]*8)],d=q.map((v,i)=>v-p[i]);p=q;return d.join();}).join(';');}
function unpack(s){let p=[0,0,0];return String(s).split(';').map(r=>{p=r.split(',').map((v,i)=>(+v||0)+p[i]);return[p[0]/4,p[1]/8,p[2]/8];});}
function ghostMove(dt){const d=ghost.d,u=clock/.2,i=Math.floor(u),a=d[Math.min(i,d.length-1)],b=d[Math.min(i+1,d.length-1)],t=u-i,pg=lerp(a[0],b[0],t),q=lerp(a[1],b[1],t),h=lerp(a[2],b[2],t),p=along(pg,{});ghost.prog=pg;ghost.s=mod(pg,W.L);ghost.lat=q;[ghost.x,ghost.z]=world(pg,q);ghost.y=p.Y+h;ghost.on=ghost.y-ground(ghost.s,q)<.4;ghost.yaw=Math.atan2(p.TX,p.TZ)-Math.atan2(b[1]-a[1],Math.max(1,b[0]-a[0]));ghost.f=(b[0]-a[0])/.2;ghost.k.o.visible=i<d.length+4;}

/* ---- 答題門 ---- */
let askG=null,askT=0;
function nextQ(g){if(!deck.length)deck=QS[W.def.id].map((q,i)=>i).sort(()=>Math.random()-.5);g.q=QS[W.def.id][deck.pop()];const o=g.q[1].map((s,i)=>({s,ok:!i})).sort(()=>Math.random()-.5);g.o=o.map(a=>a.s);g.ok=o.findIndex(a=>a.ok);g.done=0;setGate(g,g.o);}
const laneOf=l=>l<-2.7?0:l>2.7?2:1;
function gates(dt,os){for(const g of W.gm){const a=ahead(os,g.s,W.L),b=ahead(me.s,g.s,W.L);
    if(!g.done&&a>0&&b<=0&&a<20){const p=laneOf(me.lat),ok=p===g.ok;g.done=2.5;setGate(g,g.o,{ok:g.ok,pick:p});asked.push({q:g.q,ok,s:g.o[p]});askG=g;askT=1.9;$('#ask').className='done';[...$('#askA').children].forEach((e,i)=>e.className=i===g.ok?'yes':i===p?'no':'');
      if(ok){right++;me.fuel=Math.min(BOTTLES,me.fuel+1);fire(me,1.6);SFX.yes();SFX.boost();pop('答對了！加速，噴射瓶 +1');}else{me.vx*=.8;me.vz*=.8;SFX.no();pop('答案是「'+g.o[g.ok]+'」');}}
    if(g.done){g.done-=dt;if(g.done<=0)nextQ(g);}}
  if(askT>0){askT-=dt;if(askT<=0){askG=null;show('#ask',false);}return;}
  let n=null;for(const g of W.gm){const d=mod(g.s-me.s,W.L);if(!g.done&&d<Math.max(210,me.f*8.5)&&d>0&&me.prog+d<LAPS*W.L)if(!n||d<n.d)n={g,d};}
  if(n&&askG!==n.g){askG=n.g;$('#ask').className='';put('#askQ',n.g.q[0]);[...$('#askA').children].forEach((e,i)=>e.textContent=n.g.o[i]);show('#ask',true);}else if(!n&&askG){askG=null;show('#ask',false);}
  if(n){const l=laneOf(me.lat);[...$('#askA').children].forEach((e,i)=>e.className=i===l?'on':'');}}

/* ---- 事件 ---- */
let shake=0,flyT=0;
function ev(n,v){
  if(n==='land'){SFX.land(v.hit);me.k.sq=1;shake=Math.min(.5,v.hit*.02);dust(me,Math.min(26,6+v.hit),4);if(v.m>9&&!over){put('#fly b',`飛了 ${v.m.toFixed(0)} 公尺`);const r=v.m/Math.max(.5,v.earth);put('#fly span',W.ti?`在地球只能飛 ${v.earth.toFixed(0)} 公尺`:'記住這個距離，再去月球試試看');show('#fly',true);flyT=2.6;}}
  else if(n==='wall'){SFX.wall();shake=Math.min(.4,.12+v*.02);dust(me,Math.min(14,4+v),3);}else if(n==='spin'){SFX.spin();shake=.55;dust(me,28,6);pop('撞太大力，打轉了！');}else if(n==='bump')SFX.bump();else if(n==='fall'){SFX.fall();pop(rpFall());}else if(n==='back'){camSnap=true;}else if(n==='mini'){SFX.boost();pop('甩尾噴射！');}}
const rpFall=()=>'掉下去了，救援機把你吊回來';
function useFuel(){if(phase!=='race'||cd>0||over||me.out>0||me.boost>.4||me.spin>0)return;if(me.fuel<1){pop('沒有噴射瓶了，答對題目就有');SFX.no();return;}me.fuel--;fire(me);SFX.boost();if(!me.on){const v=Math.hypot(me.vx,me.vz)||1;me.vx*=1+7/v;me.vz*=1+7/v;}}
function rescue(){if(phase==='race'&&cd<=0&&!over&&me.out<=0){const r=inGap(me.s);place(me,r?r.lip+r.gap+6:me.s,0,8);camSnap=true;}}

/* ---- 灰塵和火花：沒有空氣的地方，灰塵會照著拋物線直直落下 ---- */
const PN=260,pp=new Float32Array(PN*3),pa=new Float32Array(PN),pc=new Float32Array(PN*3),pv=Array.from({length:PN},()=>({x:0,y:0,z:0,l:0,r:1}));let pi=0,pts;const DC={earth:'#c9d9a8',moon:'#c4c4cc',mars:'#d99a6c',europa:'#f2fbff'},tc=new T.Color();
function dustInit(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pp,3));g.setAttribute('a',new T.BufferAttribute(pa,1));g.setAttribute('col',new T.BufferAttribute(pc,3));pts=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:700}},vertexShader:'attribute float a;attribute vec3 col;varying float v;varying vec3 c;uniform float h;void main(){v=a;c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,h*(.32+(1.-a)*.75)/max(1.,-p.z));gl_Position=projectionMatrix*p;}',fragmentShader:'varying float v;varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.12,d)*v*.6);\n#include <colorspace_fragment>\n}'}));pts.frustumCulled=false;pts.renderOrder=3;scene.add(pts);}
function puff(x,y,z,vx,vy,vz,col,l=1){const i=pi=(pi+1)%PN,p=pv[i];pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;p.x=vx;p.y=vy;p.z=vz;p.l=l;p.r=l;tc.set(col);pc[i*3]=tc.r;pc[i*3+1]=tc.g;pc[i*3+2]=tc.b;}
function dust(c,n,sp,col){for(let i=0;i<n;i++){const a=Math.random()*6.28,k=Math.random()*sp;puff(c.x+Math.sin(a)*1.2,c.y+.2,c.z+Math.cos(a)*1.2,c.vx*.35+Math.sin(a)*k,1+Math.random()*sp*.7,c.vz*.35+Math.cos(a)*k,col||DC[W.def.id],.9+Math.random()*.6);}}
function dustStep(dt){const air=W.ti===0||W.ti===2,k=air?Math.exp(-dt*2.4):1,g=W.gg*(air?.12:.5);for(let i=0;i<PN;i++){const p=pv[i];if(p.l<=0){pa[i]=0;continue;}p.l-=dt;p.y-=g*dt;p.x*=k;p.y*=k;p.z*=k;pp[i*3]+=p.x*dt;pp[i*3+1]+=p.y*dt;pp[i*3+2]+=p.z*dt;pa[i]=Math.max(0,p.l/p.r);}for(const n of['position','a','col'])pts.geometry.attributes[n].needsUpdate=true;}
let dT=0;function trail(dt){dT-=dt;if(dT>0)return;dT=.035;for(const c of cars){if(!c.on||Math.abs(c.f)<6||c.out>0)continue;const sl=c===me&&(Math.abs(c.slip||0)>3||c.drift),off=Math.abs(c.lat)>HW;if(!sl&&!off&&Math.random()>.35)continue;const k=Math.random()<.5?1:-1,s=Math.sin(c.yaw),q=Math.cos(c.yaw),x=c.x-s*1.4-q*k*1.3,z=c.z-q*1.4+s*k*1.3;puff(x,c.y+.15,z,c.vx*.25+(Math.random()-.5)*2,.8+Math.random()*2,c.vz*.25+(Math.random()-.5)*2,DC[W.def.id],sl||off?1:.6);
  if(c===me&&c.drift)puff(x,c.y+.2,z,c.vx*.6+(Math.random()-.5)*6,2+Math.random()*3,c.vz*.6+(Math.random()-.5)*6,c.charge>.8?'#ff9a2a':'#7fe6ff',.4);}}

/* ---- 輸入 ---- */
function grab(){try{window.focus();}catch(e){}$('#c').focus({preventScroll:true});}
const paused=()=>false,lost=()=>phase==='race'&&!touch&&!document.hasFocus();
function setPhase(p){phase=p;cls();show('#title',p==='title');show('#hud',p==='race');keys.clear();for(const k in tch)tch[k]=0;if(p==='race')grab();}
function cls(){document.body.className=phase+(touch?' touch':'');}
const KM={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'j'};
/* 有些輸入法不給 code，改用 key 猜；注音鍵盤也認得 */
const BYKEY={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',e:'KeyE',r:'KeyR',c:'KeyC','ㄏ':'KeyC',' ':'Space','ㄊ':'KeyW','ㄇ':'KeyA','ㄋ':'KeyS','ㄎ':'KeyD','ㄍ':'KeyE','ㄐ':'KeyR'},kc=e=>e.code||BYKEY[String(e.key).toLowerCase()]||e.key;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#brd').hidden){show('#brd',false);return;}if(phase!=='race'||!$('#res').hidden||e.ctrlKey||e.metaKey||e.altKey)return;if(touch){touch=false;cls();}const c=kc(e);if(KM[c]){keys.add(KM[c]);e.preventDefault();return;}if(e.repeat)return;if(c==='KeyE'||c==='ShiftLeft'||c==='ShiftRight')useFuel();else if(c==='KeyR')rescue();else if(c==='KeyC')viewSwap();});
addEventListener('keyup',e=>keys.delete(KM[kc(e)]));addEventListener('blur',()=>keys.clear());addEventListener('contextmenu',e=>e.preventDefault());
$('#c').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;cls();}if(phase==='race')grab();});$('#c').addEventListener('pointerenter',()=>{if(lost())grab();});
/* 觸控鈕：手指滑到旁邊的鈕也算 */
const TB={bl:'l',br:'r',bb:'b',bd2:'d'},fing=new Map();function fingers(){for(const k in tch)tch[k]=0;for(const v of fing.values())if(v)tch[TB[v]]=1;for(const id in TB)$('#'+id).className=tch[TB[id]]?'dn':'';}
const hit=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&TB[t.id]?t.id:null;};
for(const id in TB)$('#'+id).addEventListener('pointerdown',e=>{e.preventDefault();sound();try{e.target.releasePointerCapture(e.pointerId);}catch(_){}fing.set(e.pointerId,id);fingers();});
addEventListener('pointermove',e=>{if(fing.has(e.pointerId)){const h=hit(e);if(h!==fing.get(e.pointerId)){fing.set(e.pointerId,h);fingers();}}});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(fing.delete(e.pointerId))fingers();});
$('#bf').addEventListener('pointerdown',e=>{e.preventDefault();sound();useFuel();});

/* ---- 畫面文字 ---- */
let sayT=0;function say(s,t){put('#big',s);$('#big').className='on';sayT=t;}
function pop(s){$('#pops').append(el('b',s));const b=$('#pops').lastChild;while($('#pops').children.length>2)$('#pops').firstChild.remove();setTimeout(()=>b.remove(),2400);}
const rankOf=()=>1+cars.filter(c=>c!==me&&(c.fin&&(!me.fin||c.fin<me.fin)||!me.fin&&!c.fin&&c.prog>me.prog)).length;
function hud(){const rk=$('#rk');if(sv.mode)rk.replaceChildren();else{const n=rankOf();if(rk.dataset.n!=n||!rk.firstChild){rk.dataset.n=n;rk.replaceChildren(el('small','第 '),String(n),el('small',' 名'));}}
  put('#lap',`第 ${cl(me.lapNo,1,LAPS)} 圈，共 ${LAPS} 圈`);put('#tm',fmt(me.fin||clock));put('#spd',Math.round(Math.hypot(me.vx,me.vz)*3.6));[...$('#fuel').children].forEach((e,i)=>e.className=i<me.fuel?'on':'');$('#bf').disabled=me.fuel<1;put('#bf','噴射 '+me.fuel);bendUI();show('#focus',lost()&&$('#res').hidden);mini();}
function mini(){const c=$('#map').getContext('2d'),m=W.map,k=Math.min(264/(m.x1-m.x0),264/(m.z1-m.z0)),X=x=>150-(x-(m.x0+m.x1)/2)*k,Y=z=>150-(z-(m.z0+m.z1)/2)*k;c.clearRect(0,0,300,300);c.lineJoin='round';for(const[w,s]of[[17,'#1c1830cc'],[9,'#ffffff']]){c.lineWidth=w;c.strokeStyle=s;c.beginPath();for(let i=0;i<W.n;i+=4)c[i?'lineTo':'moveTo'](X(W.X[i]),Y(W.Z[i]));c.closePath();c.stroke();}
  c.fillStyle='#ffd23f';for(const g of W.gates){const p=along(g,{});c.fillRect(X(p.X)-7,Y(p.Z)-7,14,14);}
  for(const q of[...cars.filter(c=>c!==me),...(ghost?[ghost]:[]),me]){c.beginPath();c.arc(X(q.x),Y(q.z),q===me?14:10,0,7);c.fillStyle=q===ghost?'#9fe8ff':SUITS[q.c];c.fill();c.lineWidth=q===me?5:3;c.strokeStyle=q===me?'#1c1830':'#1c183099';c.stroke();}}

/* ---- 終點 ---- */
function finish(){me.fin=clock;over=2.4;if(ghost)ghost.done=1;const rk=rankOf();say(sv.mode?'完成！':rk===1?'第一名！':`第 ${rk} 名`,2.4);SFX.win();show('#ask',false);askG=null;askT=0;dust(me,30,9,'#ffd23f');
  const R=rec(W.def.id),old=R.b[0]?R.b[0].t:null,row={n:nameOf(),t:+clock.toFixed(2),a:sv.a,c:sv.c,v:sv.v};
  /* 同一個暱稱只留最快的一次 */
  const mine=R.b.find(r=>r.n===row.n);let kept=true;if(mine&&mine.t<=row.t)kept=false;else{R.b=R.b.filter(r=>r!==mine);R.b.push(row);R.b.sort((a,b)=>a.t-b.t);R.b.length=Math.min(R.b.length,6);}
  const best=old===null||row.t<old;if(best)R.g={n:row.n,a:sv.a,c:sv.c,v:sv.v,t:row.t,p:pack(trace)};
  const s=1+(right>=4?1:0)+(sv.mode?(old!==null&&best?1:0):(rk===1?1:0));R.st=Math.max(R.st,s);R.j=Math.max(R.j||0,me.best);save();me.res={rk,s,best,old,row:kept?row:mine};}
function results(){const r=me.res,t=W.def,R=rec(t.id);put('#rsT',sv.mode?(r.best?'新紀錄！':'完成挑戰'):r.rk===1?'第一名！':`第 ${r.rk} 名`);
  const need=[];if(right<4)need.push('答對 4 題');if(sv.mode?!(r.old!==null&&r.best):r.rk>1)need.push(sv.mode?'打破紀錄':'跑第一名');$('#rsS').replaceChildren(stars(r.s),el('span',need.length?need.join('、')+'，可以再拿星星':'三顆星全拿到了'));
  $('#rsN').replaceChildren(...[['總時間',fmt(me.fin)],['最快一圈',fmt(Math.min(...lapT))],['答對',`${right} 題，共 ${asked.length} 題`]].flatMap(([a,b])=>[el('span',a),el('b',b)]));
  const J=$('#rsJ');if(me.std){const v=me.std;J.replaceChildren(el('h3','同樣的車速，標準跳台可以飛多遠'));const d=el('div');d.id='jb';J.append(d);const f=x=>{const g=x.g*GK;return v.v*(v.vy+Math.sqrt(v.vy*v.vy+2*g*v.h))/g;};gravBars('#jb',(x,s)=>s?f(x).toFixed(0)+' 公尺':f(x),W.ti);J.append(el('small','遊戲把每個地方的重力都放大 4.2 倍，車子比較好開，彼此的比例是真的。'));}else J.replaceChildren();
  put('#rsH',t.sh+'排行榜');$('#rsB').replaceChildren(...rows(R.b,r.row));
  const miss=asked.filter(a=>!a.ok);$('#rsQ').replaceChildren(...miss.map(a=>{const d=el('div');d.append(el('b',a.q[0]+' '+a.q[1][0]+'。'),a.q[2]);return d;}));
  show('#res',true);$('#res .card').scrollTop=0;$('#rsA').focus({preventScroll:true});}
const rows=(b,me)=>b.length?b.map((x,i)=>{const l=el('li','',x===me?'me':'');l.append(el('span',i+1),el('span',x.n+(CARS[x.v]&&x.v!==undefined?'・'+CARS[x.v].n:'')),el('b',fmt(x.t)));return l;}):[el('li','還沒有紀錄')];
$('#bd').onclick=()=>{$('#bdL').replaceChildren(...TRACKS.map(t=>{const s=el('section'),o=el('ol'),r=sv.rec[t.id];s.append(el('h3',t.n));o.append(...rows(r?r.b:[]));s.append(o);if(r&&r.j)s.append(el('small',`最遠一跳 ${r.j.toFixed(0)} 公尺`));return s;}));show('#brd',true);$('#bdX').focus();};$('#bdX').onclick=()=>show('#brd',false);

/* ---- 每一格 ---- */
const DT=1/60;
function tick(dt){
  if(cd>0){const a=Math.ceil(cd);cd-=dt;const b=Math.ceil(cd);if(b!==a||a===4&&!sayT){if(b>0&&b<4){say(String(b),.9);SFX.beep();}else if(b<=0){say('出發！',.9);SFX.go();setTimeout(()=>{if(phase==='race')$('#keys').className='off';},14000);}}return;}
  if(!me.fin||over>0||phase==='race')clock+=dt;const os=me.s;
  if(me.fin){autopilot(me);}else{const I=me.in,k=x=>keys.has(x)?1:0;I.s=cl(k('r')-k('l')+tch.r-tch.l,-1,1);I.b=k('d')||tch.b?1:0;I.d=k('j')||tch.d?1:0;I.t=I.b?0:touch?1:k('u');if(auto)autopilot(me,auto(me));}
  drive(me,dt,ev);
  if(me.jump&&me.jump.std&&(!me.std||me.jump.v>=me.std.v))me.std={...me.jump};
  if(me.on)for(const q of W.pads)if(Math.abs(ahead(q.s+4,me.s,W.L))<5&&Math.abs(q.lat-me.lat)<3.2&&me.boost<.5){fire(me,.9);SFX.boost();}
  for(const c of cars)if(c.ai){rival(c,dt,me,sv.lv);if(!me.out)bump(me,c,ev);if(!c.fin&&c.prog>=LAPS*W.L)c.fin=clock;}
  for(let i=1;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j];if(Math.abs(a.prog-b.prog)<4&&Math.abs(a.lat-b.lat)<2.6){const k=a.lat>b.lat?1:-1;a.lat=cl(a.lat+k*2*dt,-9,9);b.lat=cl(b.lat-k*2*dt,-9,9);a.tl=a.lat;b.tl=b.lat;}}
  if(ghost)ghostMove(dt);
  if(!me.fin){gates(dt,os);trT-=dt;if(trT<=0){trT+=.2;trace.push([me.prog,me.lat,me.y-along(me.s).Y]);}
    if(me.prog>=me.lapNo*W.L){lapT.push(clock-me.lapAt);me.lapAt=clock;me.lapNo++;if(me.lapNo>LAPS){trace.push([me.prog,me.lat,0]);finish();}else{SFX.lap();say(me.lapNo===LAPS?'最後一圈':`第 ${me.lapNo} 圈`,1.3);}}
    const p=along(me.s,{}),fw=Math.sin(me.yaw)*p.TX+Math.cos(me.yaw)*p.TZ;wrong=fw<-.3?wrong+dt:0;if(wrong>1.2){wrong=-1.5;pop('方向反了！按 R 轉回來');}}
  else if(over>0){over-=dt;if(over<=0)results();}}
let wrong=0,auto=null;
const low1=()=>innerHeight<=520;let camSnap=true,cy=0;const cp=new T.Vector3(),ct=new T.Vector3(),cd3=new T.Vector3(0,0,1);
function camera(dt){if(inCar())return camIn(dt);if(phase==='title'){const a=Math.sin(G*.12)*.45,p=along(me.s,{}),y=Math.atan2(p.TX,p.TZ)+.72+a*.5,wide=innerWidth>innerHeight*1.15,d=wide?(low1()?9.5:8.2):15;cam.fov=wide?46:52;cam.position.set(me.x+Math.sin(y)*d,me.y+(wide?2.7:4.2),me.z+Math.cos(y)*d);const rx=Math.cos(y),rz=-Math.sin(y),low=innerHeight<=520,o=wide?(low?3.4:-2.7):0;ct.set(me.x+rx*o,me.y+(wide?1.5:-3),me.z+rz*o);cam.lookAt(ct);cam.updateProjectionMatrix();return;}
  const sp=Math.hypot(me.vx,me.vz),K=r=>camSnap?1:1-Math.exp(-dt*r),fx=Math.sin(me.yaw),fz=Math.cos(me.yaw),m=sp>8&&me.f>0?.45:0;let dx=lerp(fx,me.vx/(sp||1),m),dz=lerp(fz,me.vz/(sp||1),m);if(me.fin){const a=.6*Math.min(1,(clock-me.fin)*.6);[dx,dz]=[dx*Math.cos(a)-dz*Math.sin(a),dz*Math.cos(a)+dx*Math.sin(a)];}
  cd3.x+=(dx-cd3.x)*K(6);cd3.z+=(dz-cd3.z)*K(6);const l=Math.hypot(cd3.x,cd3.z)||1;cd3.x/=l;cd3.z/=l;const tall=innerHeight>innerWidth,d=(tall?10.5:8.4)+sp*.035,h=(tall?5.4:3.9);cy+=(me.y-cy)*K(me.on?9:7);if(me.y<cy-6)cy=me.y+6;
  cam.position.set(me.x-cd3.x*d,cy+h,me.z-cd3.z*d);const[s,lat]=project(cam.position.x,cam.position.z,me.s-8),gy=along(s).Y-along(s).B*cl(lat,-12,12)+rampAt(s);if(cam.position.y<gy+1.6)cam.position.y=gy+1.6;
  if(shake>0){shake=Math.max(0,shake-dt);cam.position.y+=Math.sin(G*70)*shake*.35;cam.position.x+=Math.sin(G*53)*shake*.2;}
  ct.set(me.x+cd3.x*7,lerp(cy,me.y,.6)+(tall?-.4:1.5),me.z+cd3.z*7);cam.lookAt(ct);const fv=(tall?82:62)+cl((sp-24)*.55,0,12);cam.fov+=(fv-cam.fov)*K(5);cam.updateProjectionMatrix();camSnap=false;}
let fpWas=false;function step(dt){G+=dt;
  if(phase==='race'&&$('#res').hidden){acc=Math.min(acc+dt,.12);while(acc>=DT-1e-6){tick(DT);acc-=DT;}trail(dt);}
  for(const c of cars)pose(c,dt);if(ghost)pose(ghost,dt);
  for(const c of cars){const u=c.k.d.userData;if(c.fin||phase==='title'&&Math.sin(G*.7)>.75){u.aL.rotation.x=u.aR.rotation.x=-2.7+Math.sin(G*14)*.3;}else{u.aL.rotation.x=u.aR.rotation.x=-1.1;u.q.rotation.z=(c.steer||0)*.12;}}
  dustStep(dt);for(const m of W.blink||[])m.material.opacity=.35+.65*Math.max(0,Math.sin(G*7-m.userData.blink*1.1));
  if(sayT>0){sayT-=dt;if(sayT<=0)$('#big').className='';}if(flyT>0){flyT-=dt;if(flyT<=0)show('#fly',false);}
  cockpitStep(dt);if(inCar()!==fpWas){fpWas=!fpWas;camSnap=true;}camera(dt);light(me.x,me.y,me.z);engine();if(phase==='race')hud();}
function size(){R3.setPixelRatio(pr);R3.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();pts.material.uniforms.h.value=innerHeight*pr*.9;}
let slow=0;function loop(t){if(!run)return;requestAnimationFrame(loop);const d=(t-last)/1000;last=t;if(document.hidden||d<=0)return;
  /* 跑不動就降低解析度 */
  if(d<.3){slow=slow*.96+d*.04;if(slow>.028&&pr>.75){pr=Math.max(.75,pr-.25);slow=.017;size();}else if(slow>.036&&HD.on&&!loop.w){loop.w=1;pop('畫面有點卡？按右上角的「高畫質」改成順暢');}}
  try{step(Math.min(d,.1));draw();}catch(e){if(!loop.e){loop.e=1;console.error(e);}}}
try{initView($('#c'));pr=Math.min(devicePixelRatio||1,1.75);dustInit();hdT('rock');hdT('sand');hdT('ice');size();buildWorld(sv.k);stage();addEventListener('resize',size);muteT();titleUI();setPhase('title');requestAnimationFrame(t=>{last=t;loop(t);});}catch(e){show('#nogl',true);show('#title',false);console.error(e);}
