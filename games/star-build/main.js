/* 遊戲流程：標題 → 自己的星球 ↔ 參觀別人的星球。home 是自己的存檔，cur 是現在腳下的星球。 */
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,put=(q,s)=>{const e=$(q);if(e.textContent!==s)e.textContent=s;};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('star-build-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('star-build-'+k,JSON.stringify(v));}catch(e){}},del(k){try{localStorage.removeItem('star-build-'+k);}catch(e){}}};
/* 存檔放哪裡：好奇島登入版由 site.js 接手（SITE.box），其他時候存在這台裝置 */
const depot=self.SITE&&SITE.box||{read:()=>ls.get('save',null),write:o=>ls.set('save',o),clear:()=>ls.del('save')};
const LEVELS=[[1,'國小'],[2,'國中'],[3,'高中']],RCOL={ore:'#a9b0c4',ice:'#8fe4ff',cry:'#ff62b8'};
let home,cur,pw=null,phase='title',G=0,sun=V(sunAt(0)),lifeV=0,nodes=[],folk=[],gold=null,goldT=35,wish=null,wishT=60,put0=null,gift=null,want=null,run=true,last=0,saveT=0,mineT={},asked=[];
const P={u:V(HOME),f:new T.Vector3(1,0,0),cf:new T.Vector3(1,0,0),h:0,vy:0,on:true,fly:null,act:0,sp:0,g:null};
const keys=new Set();let touch=matchMedia('(pointer:coarse)').matches,stick=[0,0],held=false,drag=null;

/* ---- 存檔 ---- */
function load(){const o=depot.read();if(!o||!o.code)return null;const s=decode(o.code);if(!s)return null;const num=(v,d=0)=>Number.isFinite(v)&&v>=0?Math.min(v,99999):d;for(const k of['res','got'])for(const[r]of RES)s[k][r]=num(o[k]&&o[k][r]);
  s.m=Math.min(MIS.length,Math.floor(num(o.m)));s.ok=num(o.ok);s.bat=num(o.bat);s.def=num(o.def);if(Array.isArray(o.br))for(const i of o.br)if(s.b[i])s.b[i].br=1;s.time=num(o.time);s.vis=o.vis&&typeof o.vis==='object'?o.vis:{};s.un=Array.isArray(o.un)?o.un.filter(x=>x>=0&&x<3):[];return s;}
function save(auto){if(!home||!home.live)return;depot.write({code:encode(home),res:home.res,got:home.got,m:home.m,ok:home.ok,def:home.def,br:home.b.flatMap((x,i)=>x.br?[i]:[]),bat:home.bat,time:home.time,vis:home.vis,un:home.un},auto===1);tally();}
/* 星星：任務、答題、守護各 3 顆，重新開始也不會不見 */
const STARS=[['任務','m',[5,10,15]],['答題','ok',[1,5,10]],['守護','def',[1,3,10]]];
function tally(){let o={};try{o=JSON.parse(localStorage.getItem('planet-stars'))||{};}catch(e){}const L=o.level||{};let up=0;const a=STARS.map(([n,k,g],i)=>{const v=home&&home.live?g.filter(x=>home[k]>=x).length:0,w=Math.min(3,Number(L[i])||0);if(v>w){L[i]=v;up+=v-w;}return Math.max(v,w);});
  if(up){try{localStorage.setItem('planet-stars',JSON.stringify({level:L}));}catch(e){}if(phase==='play')pop(`得到 ${up} 顆星星 ★`);}
  put('#star','星星　'+STARS.map(([n],i)=>n+' '+'★'.repeat(a[i])+'☆'.repeat(3-a[i])).join('　'));}
addEventListener('pagehide',save);

/* ---- 聲音：短音效加上慢慢飄的音樂盒 ---- */
let AC=null,muted=ls.get('mute',false),beat=0;
function tone(f,f2,d=.15,ty='triangle',v=.14,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.14,i*g));
const SFX={hit:()=>tone(300,150,.1,'square',.06),got:()=>arp([660,990],.12),jump:()=>tone(340,720,.18),land:()=>tone(170,90,.09,'sine',.1),boing:()=>tone(200,1100,.4,'triangle',.16),boom:()=>{tone(160,40,.5,'sawtooth',.12);tone(300,1400,.6,'sine',.1);},build:()=>arp([392,523,659,784]),no:()=>tone(220,140,.25,'square',.06),yes:()=>arp([523,659,784,1047],.2),alarm:()=>arp([880,620,880,620,880],.2,.2),mis:()=>arp([523,784,659,1047,1319],.24,.1),pop:()=>tone(500,900,.1)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC&&AC.state==='suspended')AC.resume();put('#mute',muted?'出聲':'靜音');}
setInterval(()=>{if(!AC||muted||document.hidden||phase!=='play')return;const sc=[262,294,330,392,440,523,587,659],r=[0,2,4,3][(beat>>3)%4];if(beat%8===0)tone(sc[r]/2,sc[r]/2,2.6,'sine',.05);if(Math.random()<.55)tone(sc[(r+[0,2,4,7][Math.floor(Math.random()*4)])%8]*2,sc[0]*2,1.1,'sine',.0001),tone(sc[(r+Math.floor(Math.random()*4)*2)%8],sc[(r+Math.floor(Math.random()*4)*2)%8],1,'sine',.028);beat++;},420);
addEventListener('pointerdown',sound);addEventListener('keydown',sound);$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);sound();$('#mute').blur();};

/* ---- 標題 ---- */
const kept=load(),my=kept||newState({n:'小行星'+(10+Math.floor(Math.random()*90)),c:4,time:0});if(kept)my.live=1;home=my;
function group(q,list,key,f){const box=$(q);list.forEach(([v,label])=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',home[key]===v);f(b,v,label);b.onclick=()=>{home[key]=v;for(const o of box.children)o.setAttribute('aria-pressed',o===b);if(key==='k')enter(home,1);else if(key!=='l')remake();save();};box.append(b);});}
$('#nick').value=home.n;group('#animals',ANIMALS.map((a,i)=>[i,a.name]),'a',(b,v,l)=>b.textContent=l);group('#levels',LEVELS,'l',(b,v,l)=>b.textContent=l);group('#kinds',KINDS.map((k,i)=>[i,k]),'k',(b,v,l)=>{const i=document.createElement('i');i.style.background=['#8f73c9','#d98452','#8fbcd6'][v];b.append(i,l);});
group('#suits',['粉紅','橘','黃','綠','藍','紫','白','深藍'].map((n,i)=>[i,n]),'c',(b,v,l)=>{b.setAttribute('aria-label',l);const i=document.createElement('i');i.style.setProperty('--k',SUITS[v]);b.append(i);});
$('#form').onsubmit=e=>{e.preventDefault();const s=$('#nick').value.normalize('NFKC').replace(/\s+/g,' ').trim(),bad=badNick(s);put('#nickMsg',bad||'2 到 8 個字，會顯示在你的星球上，請不要用真實姓名。');if(bad){$('#nick').focus();return;}$('#nick').value=home.n=s;home.live=1;document.activeElement.blur();sound();save();enter(home);setPhase('play');if(!home.m&&!home.b.length)say('歡迎來到'+home.n+'的星球！',3);};
let sure=0;$('#reset').onclick=()=>{if(!sure){sure=1;put('#reset','確定嗎？蓋好的東西會全部消失，再按一次');setTimeout(()=>{sure=0;put('#reset','放棄這顆星球，重新開始');},5000);return;}const o=home;home=newState({n:o.n,a:o.a,c:o.c,l:o.l,k:o.k});depot.clear();sure=0;put('#reset','放棄這顆星球，重新開始');toTitle();};
function remake(){if(P.g)scene.remove(P.g);P.g=new T.Group();P.c=makeChar(home.a,home.c);P.g.add(P.c);scene.add(P.g);}
/* 鍵盤只送到有焦點的視窗。遊戲放在別的網頁裡時焦點常常跑掉，所以主動拿回來；拿不回來就請玩家點一下 */
function grab(){try{window.focus();}catch(e){}$('#c').focus({preventScroll:true});}
const lost=()=>phase==='play'&&!touch&&!document.hasFocus();
function setPhase(p){phase=p;if(p==='play')grab();document.body.className=p+(touch?' touch':'');show('#title',p==='title');show('#hud',p==='play');keys.clear();held=false;stick=[0,0];}
function toTitle(){save();tally();closeAll();setPlace(null);enter(home,1);setPhase('title');show('#reset',!!home.live);show('#newOnly',!home.live);put('#play',home.live?'回到我的星球':'登陸星球');}
$('#quit').onclick=()=>{if(cur!==home)travel(home);else toTitle();};

/* ---- 進入一顆星球 ---- */
function enter(S,quiet){setPlace(null);clearRaid();cur=S;buildWorld(S);for(const x of S.b)addBld(x);lifeV=stats(S.b).life;paint(lifeV);pw=null;for(const n of nodes)n.g&&scene.remove(n.g);nodes=[];for(const f of folk)scene.remove(f.o);folk=[];if(gold){scene.remove(gold.o);gold=null;}if(gift){scene.remove(gift.o);gift=null;}wish=null;mineT={};
  P.u.copy(V(norm([.2,-.3,1])));P.f.set(0,1,0);P.cf.set(0,1,0);fixT(P.f);fixT(P.cf);P.h=0;P.vy=0;P.fly=null;camSnap=true;remake();
  if(S===home){for(const[k,n]of[['ore',7],['ice',5],['cry',5]])for(let i=0;i<n;i++)spawn(k,i<2);goldT=Math.min(goldT,35);}
  else{const o=new T.Group(),m=new T.Mesh(merge([[box(1,.8,1),'#ff5a4a',at(0,.4,0)],[box(1.12,.24,1.12),'#ff7a5c',at(0,.86,0)],[box(.2,.86,1.02),'#ffe04d',at(0,.44,0)],[box(1.14,.26,.2),'#ffe04d',at(0,.86,0)],[tor(.2,.07),'#ffe04d',at(-.2,1.12,0)],[tor(.2,.07),'#ffe04d',at(.2,1.12,0)]]),CLAY);m.castShadow=true;o.add(m);const u=V(norm([.2,.24,1]));stand(o,u,P.f,world.ter.h(u.toArray()));scene.add(o);gift={o,u,open:!!home.vis[S.key]};o.visible=!gift.open;}
  put('#quit',S===home?'離開':'回家');syncFolk();hud();}
function fixT(v){v.addScaledVector(P.u,-v.dot(P.u)).normalize();}
let busy=false;function travel(S){if(busy)return;busy=true;closeAll();save();$('#fade b').textContent=S===home?'回到我的星球':'飛往'+S.n+'的星球';$('#fade').className='on';SFX.boom();setTimeout(()=>{enter(S);say(S===home?'到家了！':S.n+'的星球'+(gift&&!gift.open?'，去打開禮物吧！':''),2.6);setTimeout(()=>{$('#fade').className='';busy=false;},350);},650);}

/* ---- 資源：小隕石帶來 ---- */
function spawn(k,near){for(let i=0;i<60;i++){let u=rndU(Math.random);if(near)u=norm(HOME.map((v,j)=>v+u[j]*.75));if(!buildable(world.ter,u)||ang(u,HOME)<.24||cur.b.some(x=>ang(x.u,u)*R<BL[x.t].r+.9)||nodes.some(n=>n.g&&ang(n.a,u)<.12))continue;
    const g=new T.Mesh(nodeGeo(k),RESM),v=V(u);g.castShadow=true;stand(g,v,V(rndU(Math.random)),world.ter.h(u));scene.add(g);nodes.push({k,a:u,u:v,g,hp:2,h:world.ter.h(u),drop:phase==='play'&&!near?14:0,wob:0});return;}nodes.push({k,g:null,t:3});}
function hitNode(n){n.hp--;n.wob=1;SFX.hit();P.act=.3;const pos=n.g.position.clone().addScaledVector(n.u,.6);burst(pos,n.u,[RCOL[n.k]],5,4);home.res[n.k]+=2;home.got[n.k]+=2;pop('+2 '+RN[n.k]);bits.slice(-3).forEach(b=>b.suck=1);if(n.hp<=0){scene.remove(n.g);n.g=null;n.t=9+Math.random()*6;SFX.got();}hud();}

/* ---- 居民 ---- */
const TALK=['我愛這裡！','今天重力剛剛好','記得多種樹喔','北極那邊一直是白天','晚上的星星好亮','跳起來好輕鬆','你蓋得真好','繞星球一圈只要十幾秒'];
function syncFolk(){const s=stats(cur.b),n=cur===home&&!pw?s.pop:s.pop;while(folk.length>n){scene.remove(folk.pop().o);}while(folk.length<n){const i=folk.length,hs=cur.b.filter(x=>x.t===BI.hab),h=hs[Math.floor(i/2)%hs.length],o=new T.Group(),c=makeChar((cur.seed+i*3)%4,(cur.seed+i*5+1)%8,true);c.scale.setScalar(.82);o.add(c);scene.add(o);const u=V(h.u),f=V(face(h.u,h.r));u.addScaledVector(f,2.3/R).normalize();folk.push({o,c,u,f,w:Math.random()*2,go:false,b:null,bt:0});if(phase==='play'&&cur===home&&i>=0)burst(u.clone().multiplyScalar(R+1),u,['#ffe04d','#ff8a2b','#5fd068'],8,5);}}
function talk(f,s,t=3.5){if(f.b){f.c.remove(f.b);f.b.material.map.dispose();f.b.material.dispose();f.b=null;}if(s){f.b=bubble(s);f.c.add(f.b);f.bt=t;}}
const tmp=new T.Vector3(),tm2=new T.Vector3();
function tickFolk(dt){for(const f of folk){f.w-=dt;if(f.w<0){f.go=!f.go||wish&&wish.f===f;if(wish&&wish.f===f)f.go=false;f.w=f.go?2+Math.random()*3:1.5+Math.random()*3;if(f.go)f.f.applyAxisAngle(f.u,(Math.random()-.5)*2.6);else if(!f.b&&Math.random()<.22&&phase==='play')talk(f,TALK[Math.floor(Math.random()*TALK.length)]);}
    if(f.b&&f.bt<900){f.bt-=dt;if(f.bt<0)talk(f,'');}
    if(f.go){tmp.copy(f.u).addScaledVector(f.f,1.9*dt/R).normalize();const a=tmp.toArray();if(world.ter.h(a)<WATER+.05||ang(a,HOME)*R<1.9||cur.b.some(x=>ang(x.u,a)*R<BL[x.t].r*.9+.35&&ang(x.u,a)<ang(x.u,f.u.toArray())))f.f.applyAxisAngle(f.u,1.2);else f.u.copy(tmp);f.f.addScaledVector(f.u,-f.f.dot(f.u)).normalize();}
    stand(f.o,f.u,f.f,world.ter.h(f.u.toArray()));poseChar(f.c,f.go?1:0,2,dt,0);}}
function tickWish(dt){if(cur!==home||home.m<8||wish||!folk.length)return;wishT-=dt;if(wishT<0){const L=BL.map((b,i)=>i).filter(i=>BL[i].deco&&(BL[i].gift===undefined||home.un.includes(BL[i].gift))),t=L[Math.floor(Math.random()*L.length)],f=folk[Math.floor(Math.random()*folk.length)];wish={t,f};talk(f,'想要'+BL[t].n+'！',999);SFX.pop();}}

/* ---- 金色隕石與題目 ---- */
function dropGold(){const o=new T.Group(),m=new T.Mesh(nodeGeo('gold'),GOLDM),ray=new T.Mesh(cyl(.28,.5,16,12),new T.MeshBasicMaterial({color:'#ffe27a',transparent:true,opacity:.4,depthWrite:false}));ray.position.y=8;m.castShadow=true;o.add(m,ray);
  for(let i=0;i<80;i++){const u=rndU(Math.random),d=ang(u,P.u.toArray());if(d<.45||d>1.5||!buildable(world.ter,u)||ang(u,HOME)<.25||cur.b.some(x=>ang(x.u,u)*R<BL[x.t].r+1))continue;const v=V(u);stand(o,v,P.f,world.ter.h(u));scene.add(o);gold={o,m,u:v,h:world.ter.h(u),drop:26};say('金色隕石掉下來了！跟著箭頭去找',3);tone(1400,300,1.1,'sine',.08);return;}}
function ask(){let L=QUESTIONS.map((q,i)=>[q,i]).filter(([q,i])=>q.l===home.l&&!asked.includes(i));if(!L.length){asked=[];L=QUESTIONS.map((q,i)=>[q,i]).filter(([q])=>q.l===home.l);}const[q,i]=L[Math.floor(Math.random()*L.length)];asked.push(i);
  put('#quizQ',q.q);put('#quizE','');show('#quizX',false);const A=q.a.map((s,j)=>({s,ok:j===0})).sort(()=>Math.random()-.5);
  $('#quizA').replaceChildren(...A.map(a=>{const b=document.createElement('button');b.type='button';b.textContent=a.s;b.dataset.ok=a.ok?1:'';b.onclick=()=>{for(const c of $('#quizA').children){c.disabled=true;if(c.dataset.ok)c.className='yes';}if(!a.ok)b.className='no';const g=a.ok?6:2;for(const[k]of RES)home.res[k]+=g;if(a.ok){home.ok++;SFX.yes();}else SFX.no();put('#quizE',(a.ok?'答對了，每種材料各得 6 個。':'答錯了，還是撿到每種材料各 2 個。')+q.e);show('#quizX',true);$('#quizX').focus();
    burst(gold.o.position,gold.u,['#ffc928','#fff0a0'],14,7);scene.remove(gold.o);gold=null;goldT=cnt(home,'obs')?45:85;save();hud();};return b;}));open('#quiz');}
$('#quizX').onclick=closeAll;

/* ---- 視窗 ---- */
const sheets=['#shop','#trip','#quiz','#look'];function open(q){closeAll();show(q,true);keys.clear();held=false;stick=[0,0];$('#stick i').style.transform='';const b=$(q+' button');if(b&&q!=='#quiz')b.focus({preventScroll:true});}
function closeAll(){sheets.forEach(q=>show(q,false));if(phase==='play')grab();else if(document.activeElement)document.activeElement.blur();}const opened=()=>sheets.some(q=>!$(q).hidden);
document.querySelectorAll('.x').forEach(b=>b.onclick=closeAll);sheets.forEach(q=>$(q).addEventListener('pointerdown',e=>{if(e.target===$(q)&&q!=='#quiz')closeAll();}));
let TH=null;function shop(){if(cur!==home){say('這是別人的星球，回家再蓋吧',2);return;}const mb=home.m<MIS.length&&MIS[home.m].b;$('#items').replaceChildren(...BL.map((b,i)=>[b,i]).filter(([b])=>b.gift===undefined||home.un.includes(b.gift)).sort((p,q)=>(p[0].def?8.5:p[1])-(q[0].def?8.5:q[1])).map(([b,i])=>{const e=document.createElement('button'),im=new Image(),n=document.createElement('b'),c=document.createElement('span'),d=document.createElement('span');e.type='button';im.src=TH[b.id];im.alt='';n.textContent=b.n;c.className='cost';Object.keys(b.c).forEach((k,j)=>{if(j)c.append('、');const m=document.createElement(home.res[k]<b.c[k]?'em':'span');m.style.padding=0;m.textContent=RN[k]+' '+b.c[k];c.append(m);});d.textContent=b.d;if(!canPay(home.res,b.c))e.className='poor';if(mb===b.id||wish&&wish.t===i||raid&&b.id===(raid.k==='met'?'shield':'turret'))e.className+=' want';e.append(im,n,c,d);
    e.onclick=()=>{const k=missing(home,b.id);if(k){const m=`${b.n}還缺 ${b.c[k]-home.res[k]} 個${RN[k]}`;want={k,b:b.id};closeAll();say(m+'，跟著箭頭去撿',2.6);SFX.no();return;}closeAll();setPlace(i);};return e;}));open('#shop');}
$('#build').onclick=()=>{$('#build').blur();shop();};
function trip(){$('#stars').replaceChildren(...SAMPLES.map(s=>{const e=document.createElement('button'),i=document.createElement('i'),b=document.createElement('b'),d=document.createElement('span');e.type='button';i.style.setProperty('--k',s.S.k===2?'#5cc7a8':s.S.k===1?'#8ccf5a':'#46a84a');b.textContent=s.S.n+'（示範）';d.textContent=s.note+(home.vis[s.key]?'':'有一份設計圖禮物。');e.append(i,b,d);e.onclick=()=>{s.S.key=s.key;s.S.gift=s.gift;travel(s.S);};return e;}));$('#mine').value=encode(home);put('#codeM','');open('#trip');}
$('#visit').onclick=()=>{$('#visit').blur();trip();};
$('#codeF').onsubmit=e=>{e.preventDefault();const s=decode($('#code').value);if(!s){put('#codeM','這個星球碼讀不出來，請確認有整段貼上。');return;}s.key='c'+s.n+s.seed;$('#code').value='';travel(s);};
$('#copy').onclick=async()=>{const i=$('#mine');try{await navigator.clipboard.writeText(i.value);put('#copy','已複製');}catch(e){i.focus();i.select();put('#copy','請按 Ctrl+C');}setTimeout(()=>put('#copy','複製'),2200);};
let looking=null;function look(x){looking=x;const b=BL[x.t],s=stats(cur.b),day=lit(x.u,sun.toArray());put('#lookT',b.n);put('#lookD',b.d);let t='';if(b.pw)t=day?'現在曬得到太陽，正在發電。':'現在是晚上，沒有在發電。';else if(b.store)t=`目前存了 ${Math.round(cur.bat||0)} / ${s.store} 的電。`;else if(b.id==='hab')t=`現在住了 ${s.pop} 位居民，床位有 ${s.bed} 個。`+(s.lack?`想再多住人，要多蓋${s.lack}。`:'住滿了！');else if(b.use)t=pw&&!pw.on?'現在沒電，停工中。':'有電，正常運作。';if(x.br)t=`故障了。拿 ${FIX} 個礦石過來，按「修理」就能修好。`;put('#lookS',t);show('#lookX',cur===home);open('#look');}
$('#lookX').onclick=()=>{const x=looking;if(!x||cur!==home)return;home.b.splice(home.b.indexOf(x),1);delBld(x);for(const k in BL[x.t].c)home.res[k]+=BL[x.t].c[k];burst(V(x.u).multiplyScalar(R+1),V(x.u),['#c9d6da','#ffffff'],12,5);closeAll();syncFolk();save();hud();};

/* ---- 蓋東西 ---- */
const OKM=new T.MeshBasicMaterial({color:'#6dff9a',transparent:true,opacity:.55,depthWrite:false}),NOM=new T.MeshBasicMaterial({color:'#ff5a4a',transparent:true,opacity:.5,depthWrite:false});
function setPlace(t){if(put0){scene.remove(put0.o);put0=null;}put('#err','');show('#place',t!==null);show('#build',t===null);if(t===null)return;const o=building(BL[t].id,OKM);if(BL[t].def)o.add(reachDome(BL[t].id));scene.add(o);put0={t,r:4,o,u:P.u.clone(),err:''};}
$('#cancel').onclick=()=>setPlace(null);$('#turn').onclick=()=>{if(put0)put0.r=(put0.r+1)%8;$('#turn').blur();};
function doBuild(){const p=put0;if(!p)return;if(p.err){SFX.no();return;}const b=BL[p.t];if(!canPay(home.res,b.c)){setPlace(null);return;}for(const k in b.c)home.res[k]-=b.c[k];const x={t:p.t,u:p.u.toArray(),r:p.r},life0=stats(home.b).life;home.b.push(x);const o=addBld(x,1);o.scale.setScalar(.01);SFX.build();burst(o.position.clone().addScaledVector(p.u,.6),p.u,['#ffe04d','#ff8a2b','#ffffff','#5fd068'],16,6);P.act=.4;
  for(const n of nodes)if(n.g&&ang(n.a,x.u)*R<b.r+.6){scene.remove(n.g);n.g=null;n.t=2;}
  const l1=stats(home.b).life;for(const[v,s]of[[25,'星球有大氣了，看看天空！'],[45,'坑裡開始積水了！'],[70,'草地長滿了！'],[100,'你把荒涼的石頭變成了綠色星球！']])if(life0<v&&l1>=v)setTimeout(()=>{say(s,3.4);SFX.mis();},900);
  if(wish&&wish.t===p.t){const f=wish.f;wish=null;wishT=40;talk(f,'謝謝你！');for(const[k]of RES)home.res[k]+=3;pop('居民開心，每種材料 +3');SFX.yes();}if(want&&want.b===b.id)want=null;
  if(!b.deco||!canPay(home.res,b.c))setPlace(null);syncFolk();save();hud();}

/* ---- 動作鈕：依身邊的東西決定 ---- */
const near=(u,r)=>P.u.angleTo(u)*R<r;
function action(){if(put0)return{l:'蓋在這裡',f:doBuild,off:!!put0.err};if(P.fly||!P.on)return null;if(gold&&!gold.drop&&near(gold.u,2.6))return{l:'打開隕石',f:ask};if(gift&&!gift.open&&near(gift.u,2.3))return{l:'打開禮物',f:openGift};
  if(cur===home){const ra=raidAction();if(ra)return ra;let b=null,d=2;for(const n of nodes)if(n.g&&n.drop<=0){const q=P.u.angleTo(n.u)*R;if(q<d){d=q;b=n;}}if(b)return{l:'採集'+RN[b.k],f:()=>hitNode(b),hold:1};}
  let b=null,d=9;for(const x of cur.b){const q=ang(x.u,P.u.toArray())*R-BL[x.t].r;if(q<d){d=q;b=x;}}if(b&&d<1.1){if(b.t===BI.cannon)return{l:'發射',f:()=>fire(b)};return{l:'查看'+BL[b.t].n,f:()=>look(b)};}
  if(near(V(HOME),3.2))return{l:'搭火箭',f:trip};return null;}
let actNow=null,actCd=0;function press(){if(opened()||busy||phase!=='play')return;const a=action();if(a&&actCd<=0){actCd=a.hold?.32:.25;a.f();}}
function fire(x){P.u.copy(V(x.u));fixT(P.f);fixT(P.cf);P.f.copy(P.cf);P.fly={d:P.cf.clone()};P.vy=15.5;P.h=1.4;P.on=false;SFX.boom();burst(P.u.clone().multiplyScalar(R+2),P.u,['#ffffff','#ffe04d','#ff8a2b'],16,8);}
function openGift(){gift.open=true;gift.o.visible=false;home.vis[cur.key]=1;burst(gift.o.position,gift.u,['#ff5a4a','#ffe04d','#5fd068','#3fb8ff'],24,8);SFX.yes();if(cur.gift!==undefined&&!home.un.includes(BL[cur.gift].gift)){home.un.push(BL[cur.gift].gift);say(`得到設計圖：${BL[cur.gift].n}！回家就能蓋`,3.5);}else{for(const[k]of RES)home.res[k]+=5;say('得到每種材料各 5 個！',3);}save();hud();}
function jump(){if(P.on&&phase==='play'&&!opened()){P.vy=8.2;P.on=false;SFX.jump();}}

/* ---- 輸入 ---- */
const KM={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
/* 有些輸入法、遠端桌面不給 code，改用 key 猜；注音的 ㄊㄋㄇㄎ 就是 WSAD */
const BYKEY={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',e:'KeyE',b:'KeyB',r:'KeyR',' ':'Space','ㄊ':'KeyW','ㄇ':'KeyA','ㄋ':'KeyS','ㄎ':'KeyD','ㄍ':'KeyE','ㄖ':'KeyB','ㄐ':'KeyR'},kc=e=>e.code||BYKEY[String(e.key).toLowerCase()]||e.key;
addEventListener('keydown',e=>{if(e.key==='Escape'){if(opened()&&$('#quiz').hidden)closeAll();else if(put0)setPlace(null);return;}if(phase!=='play'||opened()||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT')return;const c=kc(e);if(touch){touch=false;setTouch();}
  if(KM[c]){keys.add(KM[c]);e.preventDefault();}else if(c==='Space'){e.preventDefault();if(!e.repeat)jump();}else if(c==='KeyE'||c==='Enter'&&e.target.tagName!=='BUTTON'){held=true;if(!e.repeat)press();e.preventDefault();}else if(c==='KeyB'&&!e.repeat){if(put0)setPlace(null);else shop();}else if(c==='KeyR'&&put0)put0.r=(put0.r+1)%8;});
addEventListener('keyup',e=>{const c=kc(e);keys.delete(KM[c]);if(c==='KeyE'||c==='Enter')held=false;});addEventListener('blur',()=>{keys.clear();held=false;});
function setTouch(){document.body.classList.toggle('touch',touch);const h=$('#keys');if(!h.children.length)h.innerHTML='<kbd>W A S D</kbd> 走路　<kbd>空白鍵</kbd> 跳<br><kbd>E</kbd> 採集、使用　<kbd>B</kbd> 蓋東西　<kbd>R</kbd> 轉方向<br>按住滑鼠拖曳可以轉鏡頭';}
let sid=null,so=null;const cv=$('#c');cv.addEventListener('pointerenter',()=>{if(lost())grab();});
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;setTouch();}if(phase!=='play')return;grab();try{cv.setPointerCapture(e.pointerId);}catch(_){}const sb=$('#stick').getBoundingClientRect(),on=Math.hypot(e.clientX-sb.left-sb.width/2,e.clientY-sb.top-sb.height/2)<sb.width*.7;if((on||e.pointerType==='touch'&&e.clientX<innerWidth*.45&&e.clientY>innerHeight*.35)&&sid===null){sid=e.pointerId;const b=$('#stick').getBoundingClientRect();so=[b.left+b.width/2,b.top+b.height/2];if(Math.hypot(e.clientX-so[0],e.clientY-so[1])>90)so=[e.clientX,e.clientY];mv(e);}else drag={id:e.pointerId,x:e.clientX};});
function mv(e){let x=(e.clientX-so[0])/52,y=(e.clientY-so[1])/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}stick=[x,-y];$('#stick i').style.transform=`translate(${x*42}px,${y*42}px)`;}
cv.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e);else if(drag&&drag.id===e.pointerId){P.cf.applyAxisAngle(P.u,-(e.clientX-drag.x)*.006);drag.x=e.clientX;}});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(e.pointerId===sid){sid=null;stick=[0,0];$('#stick i').style.transform='';}if(drag&&drag.id===e.pointerId)drag=null;});
$('#act').addEventListener('pointerdown',e=>{e.preventDefault();held=true;press();});for(const n of['pointerup','pointercancel','pointerleave'])$('#act').addEventListener(n,()=>held=false);$('#act').addEventListener('click',e=>{if(e.detail===0)press();$('#act').blur();});
$('#jump').addEventListener('pointerdown',e=>{e.preventDefault();jump();});$('#jump').addEventListener('click',e=>{if(e.detail===0)jump();$('#jump').blur();});addEventListener('contextmenu',e=>{if(e.target.tagName!=='INPUT')e.preventDefault();});

/* ---- 畫面文字 ---- */
$('#res').innerHTML=RES.map(([k,n])=>`<span><img src="star-build/img/${k}.webp" alt=""><small>${n}</small><b id="r-${k}"></b></span>`).join('');
let sayT=0;function say(s,t){put('#big',s);$('#big').className='on';sayT=t;}function pop(s){const b=document.createElement('b');b.textContent=s;$('#pops').append(b);while($('#pops').children.length>4)$('#pops').firstChild.remove();setTimeout(()=>b.remove(),1500);}
function hud(){show('#focus',lost());for(const[k]of RES)put('#r-'+k,String(home.res[k]));const s=stats(cur.b);put('#lifeT',`生機 ${s.life}%`);$('#lifeB').style.width=s.life+'%';put('#info',`居民 ${s.pop} 位・`+(cur!==home?'正在參觀':!s.use?'還沒用電':!pw||pw.on?'電力夠用':'沒電了，機器停工'));
  show('#mis',cur===home);show('#build',cur===home&&!put0);if(cur===home&&!raidHud()){const m=MIS[home.m];if(m){const[a,b]=m.n(home);put('#misT',m.t);put('#misH',m.h);$('#misB').style.width=Math.min(100,a/b*100)+'%';}else{put('#misT',wish?`有居民想要${BL[wish.t].n}`:'任務全部完成！');put('#misH',wish?'幫他蓋一個，他會送你材料。':'繼續佈置你的星球，把星球碼傳給同學吧。');$('#misB').style.width='100%';}}}
function checkMis(){if(cur!==home&&home.m!==9||home.m>=MIS.length||!home.live)return;const m=MIS[home.m],[a,b]=m.n(home);if(a<b)return;home.m++;SFX.mis();if(m.give){const g=Object.keys(m.give);for(const k of g)home.res[k]+=m.give[k];pop('獎勵：'+g.map(k=>RN[k]+' +'+m.give[k]).join('、'));}say(home.m===MIS.length?'任務全部完成！':'任務完成！',2);want=null;save();hud();}

/* ---- 箭頭：帶去現在最需要的地方 ---- */
let arrow;function goal(){if(cur!==home)return gift&&!gift.open?gift.u:null;if(put0)return null;const rg=raidGoal();if(rg)return rg;if(gold)return gold.u;const m=MIS[home.m];let k=null;if(want){k=home.res[want.k]<BL[BI[want.b]].c[want.k]?want.k:missing(home,want.b);if(!k)want=null;}if(!k&&m)k=m.want||m.b&&missing(home,m.b);if(!k)return null;let b=null,d=9;for(const n of nodes)if(n.g&&n.k===k){const q=P.u.angleTo(n.u);if(q<d){d=q;b=n.u;}}return b;}

/* ---- 每一格 ---- */
let camSnap=true;const cp=new T.Vector3(),cq=new T.Vector3(),cu=new T.Vector3(),right=new T.Vector3(),dir=new T.Vector3();
function move(dt){let x=stick[0],y=stick[1];if(!opened()){x+=(keys.has('r')?1:0)-(keys.has('l')?1:0);y+=(keys.has('u')?1:0)-(keys.has('d')?1:0);}else x=y=0;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
  let sp=0;const old=P.u.clone();if(P.fly){dir.copy(P.fly.d);sp=19;P.f.copy(dir);}else if(l>.12){P.cf.applyAxisAngle(P.u,-x*1.5*dt);right.crossVectors(P.cf,P.u);dir.copy(P.cf).multiplyScalar(y).addScaledVector(right,x).normalize();sp=8.2*Math.min(1,l);const a=P.f.angleTo(dir),k=Math.min(1,dt*13);if(a>3)P.f.applyAxisAngle(P.u,.5);P.f.lerp(dir,k);fixT(P.f);}
  P.sp=sp;if(sp){P.u.addScaledVector(dir,sp*dt/R).normalize();fixT(P.cf);fixT(P.f);if(P.fly)fixT(P.fly.d);}
  /* 撞到東西就滑開 */
  const wall=(c,r,top)=>{if(P.h>top||P.fly)return;const d=P.u.angleTo(c)*R;if(d<r&&d>1e-4){tmp.copy(P.u).addScaledVector(c,-P.u.dot(c)).normalize();P.u.copy(c).addScaledVector(tmp,Math.tan(r/R)).normalize();}};wall(V(HOME),1.75,6);
  for(const b of cur.b){const d=BL[b.t];if(d.id==='rainbow'||d.id==='flower')continue;if(d.id==='tramp'){if(ang(b.u,P.u.toArray())*R<1.15&&P.h<.7&&(P.vy<=0)){P.h=.7;P.vy=13;P.on=false;SFX.boing();}continue;}wall(V(b.u),d.r*(d.r>1?.8:.6)+.2,d.id==='tree'?2:2.4);}
  if(P.u.distanceToSquared(old)){fixT(P.cf);fixT(P.f);}
  if(!P.on){P.vy-=(P.fly?9:17)*dt;P.h+=P.vy*dt;if(P.h<=0){P.h=0;P.vy=0;P.on=true;if(P.fly){P.fly=null;burst(P.u.clone().multiplyScalar(R+.3),P.u,['#ffffff','#d8d2ea'],12,5);}SFX.land();}}}
function step(dt){G+=dt;if(phase==='play')home.time+=dt;sun.fromArray(sunAt(phase==='title'?16:home.time));const day=sun.toArray();if(phase==='play')move(dt);
  pw=power(cur,day,phase==='play'?dt:0);
  if(cur===home&&phase==='play'){for(const x of home.b){const m=BL[x.t].make;if(m&&pw.on&&!x.br){const o=world.blds.get(x);o.userData.mk=(o.userData.mk||0)+dt;if(o.userData.mk>m[1]){o.userData.mk=0;home.res[m[0]]++;home.got[m[0]]++;if(near(V(x.u),16))pop('+1 '+RN[m[0]]);}}}
    for(let i=nodes.length;i--;){const n=nodes[i];if(!n.g){n.t-=dt;if(n.t<0){nodes.splice(i,1);spawn(n.k);}continue;}if(n.drop>0){n.drop=Math.max(0,n.drop-26*dt);n.g.position.copy(n.u).multiplyScalar(n.h+n.drop);if(!n.drop)burst(n.g.position,n.u,['#d8d2ea',RCOL[n.k]],6,4);}if(n.wob>0){n.wob=Math.max(0,n.wob-dt*5);n.g.scale.set(1+n.wob*.2,1-n.wob*.25,1+n.wob*.2);}}
    if(!gold&&home.m>=3){goldT-=dt;if(goldT<0&&!opened())dropGold();}if(gold){if(gold.drop){gold.drop=Math.max(0,gold.drop-18*dt);if(!gold.drop){SFX.boom();burst(gold.o.position,gold.u,['#ffc928','#fff0a0'],14,7);}}gold.o.position.copy(gold.u).multiplyScalar(gold.h+gold.drop);gold.m.rotation.y=G*.8;}
    tickRaid(dt);tickWish(dt);checkMis();saveT-=dt;if(saveT<0){saveT=5;save(1);}}else if(phase==='play')checkMis();
  tickFolk(dt);actCd-=dt;if(held)press();
  if(put0){put0.u.copy(P.u).addScaledVector(P.f,(1.6+BL[put0.t].r)/R).normalize();const a=put0.u.toArray();put0.err=spotErr(home,world.ter,put0.t,a);put('#err',put0.err);stand(put0.o,put0.u,V(face(a,put0.r)),world.ter.h(a)+.02);const m=put0.err?NOM:OKM;put0.o.children.forEach(c=>c.material=m);}
  for(const o of world.blds.values())if(o.userData.t<1){o.userData.t=Math.min(1,o.userData.t+dt*2.6);const t=o.userData.t,s=1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2);o.scale.setScalar(Math.max(.01,s));}
  const tl=stats(cur.b).life;if(lifeV!==tl){lifeV+=cl(tl-lifeV,-22*dt,14*dt);if(Math.abs(tl-lifeV)<.05)lifeV=tl;}paint(lifeV);
  if(sayT>0){sayT-=dt;if(sayT<=0)$('#big').className='';}
  P.act=Math.max(0,P.act-dt);const gh=world.ter.h(P.u.toArray());stand(P.g,P.u,P.f,gh);P.c.position.y=P.h;poseChar(P.c,P.fly?3:!P.on?2:P.act>0?5:P.sp>.5?1:0,P.sp,dt,0);
  tickBits(dt,tmp.copy(P.u).multiplyScalar(gh+1));clouds.rotation.y+=dt*.012;
  const a=phase==='play'?action():null,l=a?a.l:put0?'蓋在這裡':'採集';put('#act',l);$('#act').disabled=!a||!!a.off;
  const gu=phase==='play'?goal():null;arrow.visible=!!gu&&P.u.angleTo(gu)*R>3;if(arrow.visible){tm2.copy(gu).addScaledVector(P.u,-gu.dot(P.u)).normalize();stand(arrow,P.u,tm2,gh+.25+P.h);arrow.children[0].position.z=1.9+Math.sin(G*6)*.15;}
  sky(sun,P.u,phase==='title'?0:lifeV);camera(dt,gh);}
function camera(dt,gh){const port=innerHeight>innerWidth;if(phase==='title'){const a=G*.12;const q=port?1.75:1;cp.set(Math.sin(a+.4)*46*q,14*q,Math.cos(a+.4)*46*q);cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(0,0,0);const wd=innerWidth,hg=innerHeight;if(port)cam.setViewOffset(wd,hg,0,hg*.31,wd,hg);else cam.setViewOffset(wd,hg,-wd*.17,0,wd,hg);camSnap=true;return;}
  cam.clearViewOffset();const D=port?10.5:9.5,H=port?6.6:5.4;cp.copy(P.u).multiplyScalar(gh+H+P.h*.8).addScaledVector(P.cf,-D);cq.copy(P.u).multiplyScalar(gh+1.2+P.h*.75).addScaledVector(P.cf,3.2);const k=camSnap?1:1-Math.exp(-dt*9);cam.position.lerp(cp,k);cu.lerp(P.u,k).normalize();look3.lerp(cq,k);camSnap=false;cam.up.copy(cu);cam.lookAt(look3);}
const look3=new T.Vector3();
let hudT=0,slow=0,pr=1;function frame(dt){step(dt);hudT-=dt;if(hudT<0){hudT=.4;hud();}if(phase!=='title')R3.render(scene,cam);}
function size(){R3.setPixelRatio(pr);R3.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=innerHeight>innerWidth?62:55;cam.updateProjectionMatrix();}
function loop(t){if(!run)return;requestAnimationFrame(loop);const d=(t-last)/1000;last=t;if(document.hidden||d<=0)return;/* 萬一出錯也不要整個畫面停住 */
  try{frame(Math.min(.05,d));}catch(e){console.error(e);clearRaid();}
  /* 畫面太慢就自動降低解析度，學校舊電腦也跑得動 */
  slow=d>.034?slow+1:Math.max(0,slow-.5);if(slow>50){slow=0;if(pr>.65){pr*=.8;size();}else if(R3.shadowMap.enabled){R3.shadowMap.enabled=false;sunL.castShadow=false;scene.traverse(o=>o.material&&[].concat(o.material).forEach(m=>m.needsUpdate=true));}}}
try{initView($('#c'));pr=Math.min(devicePixelRatio||1,1.75);arrow=new T.Group();{const m=new T.Mesh(new T.ConeGeometry(.34,.95,4),new T.MeshBasicMaterial({color:'#ffe04d'}));m.rotation.x=Math.PI/2;m.scale.z=.35;arrow.add(m);arrow.visible=false;scene.add(arrow);}
  size();TH=thumbs();addEventListener('resize',size);setTouch();toTitle();requestAnimationFrame(t=>{last=t;loop(t);});}catch(e){show('#nogl',true);show('#title',false);console.error(e);}
