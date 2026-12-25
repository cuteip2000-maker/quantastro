/* 遊戲流程：標題 → 開車找生物 → 拍照 → 回答為什麼長這樣 → 圖鑑。 */
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,put=(q,s)=>{const e=$(q);if(e.textContent!==s)e.textContent=s;};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('alien-survey-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('alien-survey-'+k,JSON.stringify(v));}catch(e){}}};
/* 存檔：f 是每種生物 {s 星星, q 0 還沒答 1 答對 2 一次就答對, img 照片}，tut 是教學走到哪 */
const fresh=()=>({a:0,p:0,f:{},tut:0});
const sv=Object.assign(fresh(),ls.get('save',null));if(!sv.f||typeof sv.f!=='object')sv.f={};if(!PLANETS[sv.p])sv.p=0;if(!ANIMALS[sv.a])sv.a=0;for(const k in sv.f)if(!LI[k]||!sv.f[k])delete sv.f[k];
const save=()=>{ls.set('save',sv);if(window.SITE)SITE.write(sv);},has=id=>!!sv.f[id],on=p=>LIFE.filter(l=>l.p===p),got=p=>on(p).filter(l=>has(l.id)).length;
const stars=n=>{const e=document.createElement('span'),s=document.createElement('s');e.className='stars';e.setAttribute('aria-label',n+' 顆星');e.append('★'.repeat(n));s.textContent='★'.repeat(3-n);e.append(s);return e;};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=s;if(c)e.className=c;return e;};

let phase='title',G=0,mobs=[],rover,run=true,last=0,pr=1,busy=false;
const P={x:0,z:0,y:0,yaw:0,sp:0,w:0,vy:0,on:true,py:0,top:0,jumped:false,dist:0};
const E={x:0,z:0,sp:0,t:0,lamp:true,lure:null,spook(){const n=performance.now();if(n-spookT>4000){spookT=n;pop('牠被車聲嚇跑了！停遠一點，用相機放大');SFX.no();}},glare(){const n=performance.now();if(n-glareT>14000&&phase==='play'){glareT=n;pop('好像有東西躲進洞裡了，牠怕車燈');}}};let spookT=-9e9,glareT=-9e9;
let scanT=0,scanCd=0,ring=null,sweets=3,candy=[],photo=null,arrow,beams=[];
const keys=new Set();let touch=matchMedia('(pointer:coarse)').matches,stick=[0,0],drag=null,camY=0,camP=0,camIdle=9;

const KEYS=['<kbd>W A S D</kbd> 開車　<kbd>空白鍵</kbd> 跳<br><kbd>Q</kbd> 掃描　<kbd>E</kbd> 拍照　<kbd>滾輪</kbd> 放大<br><kbd>F</kbd> 車燈　<kbd>R</kbd> 丟光糖　<kbd>G</kbd> 圖鑑','<kbd>W A S D</kbd> 或拖曳滑鼠：轉鏡頭<br><kbd>滾輪</kbd> 或 <kbd>+</kbd> <kbd>-</kbd> 放大、縮小<br><kbd>E</kbd> 按快門　<kbd>Q</kbd> 收起相機'];

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false),beat=0;
function tone(f,f2,d=.15,ty='triangle',v=.14,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.14,i*g));
const SFX={boing:()=>tone(240,520,.16),scan:()=>{tone(300,1500,.7,'sine',.12);tone(1500,1450,.9,'sine',.05,.6);},snap:()=>{tone(1900,900,.05,'square',.07);tone(700,300,.07,'square',.06,.07);},jump:()=>tone(220,620,.25),land:()=>tone(150,70,.14,'sine',.16),got:()=>arp([660,990],.12),yes:()=>arp([523,659,784,1047],.2),no:()=>tone(220,140,.25,'square',.05),new:()=>arp([523,784,659,1047,1319],.24,.1),toss:()=>tone(500,900,.16),boom:()=>tone(160,40,.5,'sawtooth',.1)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC&&AC.state==='suspended')AC.resume();}
const muteT=()=>put('#mute',muted?'出聲':'靜音');addEventListener('pointerdown',sound);addEventListener('keydown',sound);$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);muteT();$('#mute').blur();grab();};
setInterval(()=>{if(!AC||muted||document.hidden||phase!=='play')return;const sc=sv.p?[247,277,330,370,415,494,554,659]:[196,233,262,294,349,392,466,523],r=[0,3,1,4][(beat>>3)%4];if(beat%8===0){tone(sc[r]/2,sc[r]/2,3.2,'sine',.055);tone(sc[(r+2)%8]/2,sc[(r+2)%8]/2,3.2,'sine',.03);}if(Math.random()<.42){const f=sc[Math.floor(Math.random()*8)];tone(f*(sv.p?2:1),f*(sv.p?2:1),1.6,'sine',.022);}beat++;},460);

/* ---- 標題 ---- */
ANIMALS.forEach((a,i)=>{const b=el('button',a.name);b.type='button';b.onclick=()=>{sv.a=i;save();newRover();titleUI();};$('#animals').append(b);});
PLANETS.forEach((p,i)=>{const b=el('button'),k=el('i');b.type='button';k.style.setProperty('--k',i?'#5fc4bd':'#c0566a');b.append(k,el('b',p.n),el('em'),el('span',p.d));b.onclick=()=>{if(sv.p===i)return;sv.p=i;save();enter(i);titleUI();};$('#planets').append(b);});
function titleUI(){[...$('#animals').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===sv.a));[...$('#planets').children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===sv.p);b.querySelector('em').textContent=got(i)?`圖鑑 ${got(i)}/5`:'';});show('#reset',Object.keys(sv.f).length>0);}
$('#form').onsubmit=e=>{e.preventDefault();enter(sv.p);document.activeElement.blur();sound();setPhase('play');land();};
let sure=0;$('#reset').onclick=()=>{if(!sure){sure=1;put('#reset','圖鑑和照片會全部清空，再按一次');setTimeout(()=>{sure=0;put('#reset','清空圖鑑，重新開始');},5000);return;}sure=0;put('#reset','清空圖鑑，重新開始');Object.assign(sv,{f:{},tut:0,r:Date.now()});save();titleUI();};
$('#quit').onclick=()=>{closeCam();enter(sv.p);titleUI();setPhase('title');};

/* 鍵盤只送到有焦點的視窗。放在 claude.ai 的視窗裡時焦點常常跑掉，所以主動拿回來；拿不回來就請玩家點一下 */
function grab(){try{window.focus();}catch(e){}$('#c').focus({preventScroll:true});}
const lost=()=>phase==='play'&&!touch&&!document.hasFocus();
function setPhase(p){phase=p;classes();show('#title',p==='title');show('#hud',p==='play');keys.clear();stick=[0,0];if(p==='play')grab();hud();}
function classes(){document.body.className=phase+(touch?' touch':'')+(photo?' photo':'');$('#keys').innerHTML=KEYS[photo?1:0];}
function newRover(){if(rover)scene.remove(rover.o);rover=makeRover(sv.a);scene.add(rover.o);}

/* ---- 降落 ---- */
const HOMES={flat:[[-13,-17,2],[-22,-13,3],[-12,34,4],[30,46,8]],leaf:[[-24,14,6],[-60,30,14],[34,24,12],[-20,-62,14],[70,40,14]],rock:[[-38,-10,8],[24,-70,14],[-74,-26,14],[56,58,14]],roll:[[-44,56,8],[-50,62,8],[8,-64,10],[14,-70,8]],whale:[[46,-34,0]],
 tall:[[15,-24,3],[20,34,5],[-34,30,8],[58,-20,14],[10,-60,12]],kite:[[26,-22,2],[-20,60,4]],gas:[[-14,24,4],[44,30,10],[62,-58,12],[-66,24,12]],fluff:[[52,8,4]],lamp:[[-52,-46,5],[-44,-40,4],[-60,-54,5]]};
function enter(p){buildWorld(p);clearFx();for(const c of mobs)scene.remove(c.m.o);mobs=[];
  for(const l of on(p))for(let[x,z,s]of HOMES[l.id])for(let i=0;i<(l.id==='fluff'?5:1);i++){const b={flat:3,leaf:4,rock:2.4,lamp:2.6}[l.id]||1.6;if(l.id==='fluff'&&i){const a=i*1.571;x=mobs.at(-i).hx+Math.sin(a)*1.75;z=mobs.at(-i).hz+Math.cos(a)*1.75;}else if(s)[x,z]=world.spot(x,z,s,b);
    const m=BUILD[l.id](),c={id:l.id,m,x,z,hx:x,hz:z,y:0,yaw:Math.random()*6.28,s:Math.random()*6.28,rad:m.rad,cy:m.cy,w:Math.random()*3,ph:0,k:0,flee:0,show:0,dir:0,go:false,fy:null};scene.add(m.o);mobs.push(c);
    if(['leaf','rock','lamp'].includes(l.id))world.solid.push({x,z,r:l.id==='rock'?1.5:1,own:1});}
  /* 地上的光糖 */
  for(let i=0;i<16;i++)dropCandy();
  Object.assign(P,{x:0,z:0,yaw:world.sunYaw+(p?.05:-.1),sp:0,w:0,vy:0,on:true,y:world.h(0,0)});P.py=P.y;E.lamp=true;E.lure=null;sweets=Math.max(3,sweets);scanT=0;scanCd=0;camY=camP=0;newRover();camSnap=true;
  const e=$('#env');e.replaceChildren(el('b',PLANETS[p].n),...PLANETS[p].env.slice(0,2).map(([k,v])=>{const s=el('span');s.textContent=k+' '+v;return s;}));hud();}
function land(){say(PLANETS[sv.p].n+'，降落成功！',2.6);SFX.boom();P.y=world.h(0,0)+14;P.vy=0;P.on=false;P.jumped=false;}
function travel(p){if(busy)return;busy=true;closeAll();closeCam();$('#fade b').textContent='飛往'+PLANETS[p].n;$('#fade').className='on';SFX.boom();setTimeout(()=>{sv.p=p;save();enter(p);land();setTimeout(()=>{$('#fade').className='';busy=false;},350);},650);}

/* ---- 特效：碎光、光糖、掃描 ---- */
const bits=[],BITG=new T.IcosahedronGeometry(.13,0),bitM={};
function burst(x,y,z,cols,n=10,sp=5){for(let i=0;i<n&&bits.length<120;i++){const k=cols[i%cols.length],m=new T.Mesh(BITG,bitM[k]||(bitM[k]=new T.MeshBasicMaterial({color:k})));m.position.set(x,y,z);const a=Math.random()*6.28;scene.add(m);bits.push({m,v:new T.Vector3(Math.sin(a)*sp*Math.random(),sp*(.4+Math.random()*.7),Math.cos(a)*sp*Math.random()),l:1});}}
function tickBits(dt){const g=PLANETS[sv.p].g;for(let i=bits.length;i--;){const b=bits[i];b.l-=dt*(g<1?.6:1);if(b.l<=0){scene.remove(b.m);bits.splice(i,1);continue;}b.v.y-=9*g*dt;b.m.position.addScaledVector(b.v,dt);b.m.scale.setScalar(b.l*1.4);}}
const candyGeo=()=>geoc('candy',()=>[[octa(.36),'#ffe98a',at(0,0,0,1,1.25,1)],[octa(.2),'#ffffff',at(0,0,0,1.3,1.6,1.3)]]);
function candyMesh(){const o=new T.Group();add(o,candyGeo(),GLOW);halo(o,'#ffd95e',2.4,0,0,0);scene.add(o);return o;}
function dropCandy(){const[x,z]=world.spot(Math.random()*160-80,Math.random()*160-80,16,1);const y=world.h(x,z)+.9,o=candyMesh();o.position.set(x,y,z);candy.push({x,z,y,o});}
function clearFx(){for(const c of candy)scene.remove(c.o);candy=[];if(E.lure){scene.remove(E.lure.o);E.lure=null;}for(const b of beams)scene.remove(b.m);beams=[];if(ring){scene.remove(ring);ring=null;}for(const b of bits)scene.remove(b.m);bits.length=0;}
function toss(){if(E.lure){pop('等前一顆光糖吃完再丟');return;}if(!sweets){pop('沒有光糖了，去撿地上發亮的光點');SFX.no();return;}sweets--;const x=P.x+Math.sin(P.yaw)*13,z=P.z+Math.cos(P.yaw)*13,o=candyMesh();o.scale.setScalar(1.7);const w=world.lake&&Math.hypot(x-world.lake.x,z-world.lake.z)<world.lake.r;E.lure={x,z,gy:Math.max(world.h(x,z),w?world.lake.y:-99)+.8,t:0,l:20,o,eat:0};SFX.toss();hud();}
/* 掃描：還沒拍到的生物會亮起光柱 */
const BEAM=new T.CylinderGeometry(.5,.9,34,14,1,true),BEAMM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;uniform float k;void main(){gl_FragColor=vec4(.2,.95,.9,pow(1.-v,1.4)*.42*k);}'});
function scan(){if(scanCd>0)return;scanCd=4;scanT=16;SFX.scan();if(ring)scene.remove(ring);ring=new T.Mesh(new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({color:'#7dfff2',transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.set(P.x,P.y+.6,P.z);ring.userData.r=1;scene.add(ring);
  let woke=false;for(const c of mobs)if(c.id==='rock'&&Math.hypot(c.x-P.x,c.z-P.z)<24){woke=woke||!c.show;c.show=16;}
  for(const b of beams)scene.remove(b.m);beams=[];for(const l of on(sv.p)){if(has(l.id))continue;const c=nearest(l.id);if(c){const m=new T.Mesh(BEAM,BEAMM);scene.add(m);beams.push({m,c});}}
  const t=goal();if(sv.tut<2&&sv.tut>=1){sv.tut=2;save();}if(woke)pop('有一顆石頭睜開眼睛了！');else if(t)pop(has(t.id)?`跟著箭頭，再拍一次${LI[t.id].n}`:`${Math.round(Math.hypot(t.x-P.x,t.z-P.z))} 公尺外有還沒登記的生物`);else pop('這顆星球的生物都登記好了');hud();}
const nearest=id=>{let b=null,d=1e9;for(const c of mobs)if(c.id===id){const q=Math.hypot(c.x-P.x,c.z-P.z);if(q<d){d=q;b=c;}}return b;};
/* 箭頭指向最近的、還沒拍到的生物；都拍到了就指向還沒滿三顆星的 */
function goal(){if(sv.tut<3&&sv.p===0&&!has('flat'))return nearest('flat');const L=on(sv.p),need=L.filter(l=>!has(l.id));let b=null,d=1e9;for(const l of need.length?need:L.filter(l=>sv.f[l.id].s<3)){const c=nearest(l.id),q=c?Math.hypot(c.x-P.x,c.z-P.z):1e9;if(q<d){d=q;b=c;}}return b;}

/* ---- 相機 ---- */
const cv3=new T.Vector3(),cR=new T.Vector3();
const eyeY=()=>P.y+2.9;
function openCam(){if(photo||!P.on&&P.y-world.h(P.x,P.z)>4)return;let yaw=P.yaw,pitch=0,b=null,s=-9;for(const c of mobs){if(c.hide||c.id==='rock'&&!c.show)continue;const d=Math.hypot(c.x-P.x,c.z-P.z),a=mod(Math.atan2(c.x-P.x,c.z-P.z)-P.yaw+Math.PI,6.2832)-Math.PI;if(d>75)continue;const q=-d/40-Math.abs(a)*1.1+(has(c.id)?0:.6);if(Math.abs(a)<1.5&&q>s){s=q;b=c;}}
  if(b){yaw=Math.atan2(b.x-P.x,b.z-P.z);pitch=Math.atan2(b.y+b.cy-eyeY(),Math.hypot(b.x-P.x,b.z-P.z));}photo={yaw,pitch:cl(pitch,-.7,1.2),fov:58,f:50,t:0,best:null};P.sp=0;$('#pops').replaceChildren();keys.clear();stick=[0,0];classes();show('#cams',true);show('#finder',true);rover.o.visible=false;SFX.toss();if(sv.tut<3&&sv.tut>=2){sv.tut=3;save();}hud();}
function closeCam(){if(!photo)return;photo=null;classes();show('#cams',false);show('#finder',false);show('#box',false);rover.o.visible=true;camSnap=true;keys.clear();stick=[0,0];hud();}
const zoom=k=>{if(photo)photo.f=cl(photo.f*k,9,58);};
/* 評分：畫面裡最大的那隻。回傳 {c, x, y, r 佔半個畫面高的比例, why 還差什麼, s 星星} */
function judge(){let b=null;cam.updateMatrixWorld();const tan=Math.tan(cam.fov*Math.PI/360),as=cam.aspect;for(const c of mobs){if(c.hide)continue;cv3.set(c.x,c.y+c.cy,c.z);const d=cv3.distanceTo(cam.position);cR.copy(cv3).applyMatrix4(cam.matrixWorldInverse);if(cR.z>-.5)continue;cv3.project(cam);const u=Math.min(1,as),x=cv3.x*as/u,y=cv3.y/u,r=c.rad/(d*tan)/u,off=Math.hypot(x,y);if(Math.abs(cv3.x)>.92||Math.abs(cv3.y)>.92)continue;
    let block=false;const N=Math.min(60,Math.ceil(d/.8));for(let i=1;i<N;i++){const t=i/N,px=cam.position.x+(c.x-cam.position.x)*t,pz=cam.position.z+(c.z-cam.position.z)*t,py=cam.position.y+(c.y+c.cy-cam.position.y)*t;if(world.h(px,pz)>py+.2)block=true;else for(const s of world.solid)if(s.t&&Math.hypot(px-s.x,pz-s.z)<s.or&&py<world.h(s.x,s.z)+s.t)block=true;}
    const q=(has(c.id)?0:.15)+Math.min(r,.8)-off*.45-(block?1:0);if(!b||q>b.q)b={c,q,x:cv3.x,y:cv3.y,r,off,block,sleep:c.id==='rock'&&c.k<.6};}
  if(!b)return null;const big=b.r>=.3,mid=b.off<.36;b.big=big;b.mid=mid;b.s=b.block||b.sleep||b.r<.075?0:1+(big?1:0)+(mid?1:0);
  b.why=b.block?'被擋住了，換個位置':b.r<.075?'太遠了，放大或開近一點':b.sleep?'這顆石頭怪怪的，用掃描照照看？':!big?'再放大一點':!mid?'把牠移到正中間':'就是現在，按快門！';return b;}
let shots=0;
function snap(){if(!photo||photo.t>0||opened())return;photo.t=.6;SFX.snap();const b=judge();R3.render(scene,cam);const f=$('#flash');f.className='';void f.offsetWidth;f.className='on';shots++;
  if(!b||!b.s){pop(!b?'照片裡沒有生物':b.sleep&&!b.block?'只拍到一顆石頭？按掃描照照看':b.why);return;}
  const c=document.createElement('canvas'),s=R3.domElement;c.width=400;c.height=300;/* 以生物為中心裁成 4:3 */
  const W=s.width,H=s.height;const U=Math.min(W,H);let h=Math.min(H,W*.75,Math.max(U*.4,U*b.r*1.45)),w=h/.75;const cx=cl((b.x+1)/2*W,w/2,W-w/2),cy=cl((1-b.y)/2*H,h/2,H-h/2);c.getContext('2d').drawImage(s,cx-w/2,cy-h/2,w,h,0,0,400,300);
  result(b,c.toDataURL('image/jpeg',.78));}

/* ---- 拍到之後：照片、題目 ---- */
let after=null;
function result(b,img){const id=b.c.id,l=LI[id],o=sv.f[id],first=!o;if(!o)sv.f[id]={s:b.s,q:0,img};else if(b.s>=o.s){o.s=b.s;o.img=img;}const rec=sv.f[id];sv.tut=Math.max(sv.tut,4);save();
  $('#resP').src=img;const S=$('#resS');S.replaceChildren(stars(b.s));S.append(el('div',b.s===3?'又大又清楚，完美！':b.big?'放在正中間會更好':b.mid?'再放大一點會更好':'放大、移到中間會更好'));
  put('#resT',(first?'新發現：':'')+l.n);put('#resL',l.look);put('#resE','');first?SFX.new():SFX.got();
  after=first&&got(sv.p)===on(sv.p).length?'done':null;
  if(rec.q){show('#resQ',false);show('#resX',true);put('#resX','繼續調查');}else quiz(l,rec);open('#res');}
function quiz(l,rec){show('#resQ',true);show('#resX',false);put('#resQQ',l.q);let miss=0;$('#resA').replaceChildren(...l.a.map((s,i)=>({s,ok:!i})).sort(()=>Math.random()-.5).map(a=>{const b=el('button',a.s);b.type='button';b.onclick=()=>{
    if(!a.ok){miss++;b.className='no';b.disabled=true;SFX.no();put('#resE','再想想。'+l.tip);return;}
    for(const c of $('#resA').children)c.disabled=true;b.className='yes';rec.q=miss?1:2;sweets++;save();SFX.yes();put('#resE',(miss?'答對了！':'一次就答對！')+l.why+'（光糖 +1）');show('#resX',true);put('#resX',after?'看調查報告':'繼續調查');$('#resX').focus({preventScroll:true});$('#resX').scrollIntoView({block:'nearest'});hud();};return b;}));}
$('#resX').onclick=()=>{closeCam();closeAll();if(after)report();};
function report(){after=null;const p=sv.p,q=PLANETS[p],L=on(p);put('#doneT',q.n+'調查完成！');$('#doneL').replaceChildren(...L.map(l=>{const f=el('figure'),i=new Image();i.src=sv.f[l.id].img;i.alt='';f.append(i,el('span',l.n),stars(sv.f[l.id].s));return f;}));put('#doneD',q.end);const o=1-p;$('#doneN').textContent=got(o)<5?'飛往'+PLANETS[o].n:'打開圖鑑';$('#doneN').onclick=()=>{if(got(o)<5)travel(o);else dex();};open('#done');SFX.new();}

/* ---- 圖鑑 ---- */
let dexAt=0;PLANETS.forEach((p,i)=>{const b=el('button',p.n);b.type='button';b.onclick=()=>{dexAt=i;dexDraw();};$('#dexP').append(b);});
function dexDraw(){[...$('#dexP').children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===dexAt);b.textContent=`${PLANETS[i].n} ${got(i)}/5`;});$('#dexE').replaceChildren(...PLANETS[dexAt].env.map(([k,v])=>{const d=el('div');d.append(el('span',k+' '),v);return d;}));
  $('#dexL').replaceChildren(...on(dexAt).map(l=>{const r=sv.f[l.id],a=el('article'),h=el('h3');if(!r){h.textContent='還沒發現';a.append(el('div','？','q'),h,el('p','線索：'+l.clue));return a;}const i=new Image();i.src=r.img;i.alt=l.n+'的照片';h.append(l.n,stars(r.s));a.append(i,h,el('p',l.look));
    if(r.q){const w=el('p'),e=el('p');w.append(el('b','為什麼：'),l.why);e.append(el('b','地球上：'),l.earth);a.append(w,e);}else a.append(el('p','再拍一次，回答牠為什麼長這樣。'));return a;}));}
function dex(){dexAt=sv.p;dexDraw();open('#dex');$('#dex .card').scrollTop=0;}
$('#book').onclick=()=>{$('#book').blur();dex();};

/* ---- 視窗 ---- */
const sheets=['#res','#dex','#done'],opened=()=>sheets.some(q=>!$(q).hidden);
function open(q){sheets.forEach(s=>show(s,s===q));keys.clear();stick=[0,0];$('#stick i').style.transform='';$(q+' .card').scrollTop=0;if(q!=='#res'){const b=$(q+' .x');if(b)b.focus({preventScroll:true});}}
function closeAll(){sheets.forEach(q=>show(q,false));if(phase==='play')grab();hud();}
document.querySelectorAll('.x').forEach(b=>b.onclick=closeAll);$('#dex').addEventListener('pointerdown',e=>{if(e.target===$('#dex'))closeAll();});

/* ---- 輸入 ---- */
const KM={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
/* 有些輸入法、遠端桌面不給 code，改用 key 猜；注音鍵盤也認得 */
const BYKEY={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',e:'KeyE',q:'KeyQ',r:'KeyR',f:'KeyF',g:'KeyG',' ':'Space','ㄊ':'KeyW','ㄇ':'KeyA','ㄋ':'KeyS','ㄎ':'KeyD','ㄍ':'KeyE','ㄆ':'KeyQ','ㄐ':'KeyR','ㄑ':'KeyF','ㄕ':'KeyG','+':'Equal','-':'Minus'},kc=e=>e.code||BYKEY[String(e.key).toLowerCase()]||e.key;
const lampSet=()=>{E.lamp=!E.lamp;SFX.toss();hud();},jump=()=>{if(P.on){P.vy=9.5;P.on=false;P.jumped=true;P.top=P.y;P.y0=P.y;SFX.jump();}};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#dex').hidden||!$('#done').hidden)closeAll();else if($('#res').hidden)closeCam();return;}if(phase!=='play'||opened()||busy||e.ctrlKey||e.metaKey||e.altKey)return;const c=kc(e);if(touch){touch=false;setTouch();}
  if(KM[c]){keys.add(KM[c]);e.preventDefault();return;}if(e.target.tagName==='BUTTON'&&c==='Enter')return;if(c==='Space')e.preventDefault();if(e.repeat&&c!=='Equal'&&c!=='Minus')return;
  if(c==='KeyE'||c==='Enter')photo?snap():openCam();else if(c==='Space')photo?snap():jump();else if(c==='KeyQ')photo?closeCam():scan();else if(c==='KeyG')dex();else if(c==='KeyF')lampSet();else if(c==='KeyR'&&!photo)toss();else if(c==='Equal'||c==='NumpadAdd')zoom(.88);else if(c==='Minus'||c==='NumpadSubtract')zoom(1.14);});
addEventListener('keyup',e=>keys.delete(KM[kc(e)]));addEventListener('blur',()=>keys.clear());
function setTouch(){classes();}
let sid=null,so=null;const cv=$('#c'),pts=new Map();cv.addEventListener('pointerenter',()=>{if(lost())grab();});
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;setTouch();}if(phase!=='play')return;grab();try{cv.setPointerCapture(e.pointerId);}catch(_){}const b=$('#stick').getBoundingClientRect(),c=[b.left+b.width/2,b.top+b.height/2];if(sid===null&&Math.hypot(e.clientX-c[0],e.clientY-c[1])<b.width*.75){sid=e.pointerId;so=c;mv(e);}else{pts.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,id:e.pointerId};}});
function mv(e){let x=(e.clientX-so[0])/50,y=(e.clientY-so[1])/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}stick=[x,-y];$('#stick i').style.transform=`translate(${x*40}px,${y*40}px)`;}
cv.addEventListener('pointermove',e=>{if(e.pointerId===sid)return mv(e);if(!pts.has(e.pointerId))return;const pinch=()=>{const a=[...pts.values()];return a.length>1?Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]):0;},d0=pinch();pts.set(e.pointerId,[e.clientX,e.clientY]);const d1=pinch();if(d0&&d1){zoom(d0/d1);drag=null;return;}
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(photo){const k=photo.fov*.0175/innerHeight*1.15;photo.yaw+=dx*k;photo.pitch=cl(photo.pitch+dy*k,-.8,1.35);}else{camY-=dx*.006;camP=cl(camP+dy*.004,-.35,.9);camIdle=0;}});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{pts.delete(e.pointerId);if(e.pointerId===sid){sid=null;stick=[0,0];$('#stick i').style.transform='';}if(drag&&drag.id===e.pointerId)drag=null;});
cv.addEventListener('wheel',e=>{e.preventDefault();if(phase==='play'&&!opened()){if(!photo&&e.deltaY<0)openCam();else zoom(e.deltaY<0?.88:1.14);}},{passive:false});
/* 按鈕：按下去就反應，鍵盤 Enter 也可以 */
const press=(q,f)=>{const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();sound();if(!opened()&&!busy)f();});b.addEventListener('click',e=>{if(e.detail===0&&!opened()&&!busy)f();b.blur();grab();});};
press('#shoot',openCam);press('#scan',scan);press('#jump',jump);press('#lure',toss);press('#lamp',lampSet);press('#zin',()=>zoom(.78));press('#zout',()=>zoom(1.28));press('#snap',snap);press('#back',closeCam);
addEventListener('contextmenu',e=>e.preventDefault());

/* ---- 畫面文字 ---- */
let sayT=0;function say(s,t){put('#big',s);$('#big').className='on';sayT=t;}
function pop(s){const b=el('b',s);$('#pops').append(b);while($('#pops').children.length>2)$('#pops').firstChild.remove();setTimeout(()=>b.remove(),1900);}
/* 第一次撿到光糖，左上角的卡片說明 10 秒 */
let candyT=0;
function hint(){const t=touch;if(candyT>0)return['撿到光糖了！',(t?'按「光糖」':'按 R ')+'丟出去，有些生物會過來吃，膽小的也不會跑掉。'];if(sv.tut<1)return['先開車走走看',t?'推左下角的圓圈，探測車就會動。':'按 W A S D 或方向鍵。'];if(sv.tut<2)return['按「掃描」找生物',(t?'按右邊的掃描。':'按 Q。')+'還沒登記的生物會亮起光柱。'];
  if(!Object.keys(sv.f).length){const c=goal(),d=c?Math.hypot(c.x-P.x,c.z-P.z):99;return d>20?['跟著黃色箭頭開過去','靠近一點，就能看清楚牠的樣子。']:['拿出相機拍照',t?'按「拍照」，放大、對準，再按快門。':'按 E 拿出相機，滾輪放大，再按一次 E 拍照。'];}
  const n=got(sv.p);if(n===5){const l=on(sv.p).filter(l=>sv.f[l.id].s<3);return l.length?['五種生物都找到了！','還有 '+l.length+' 種沒拿到三顆星，可以再拍一次。']:['五種生物全部三顆星！','打開圖鑑，複習牠們為什麼長這樣。'];}
  const c=goal();return[`找到 ${n} / 5 種生物`,c?'線索：'+LI[c.id].clue:''];}
function hud(){if(phase!=='play')return;show('#focus',lost()&&!opened());const[a,b]=hint();put('#misT',a);put('#misH',b);put('#cnt',Object.keys(sv.f).length+'/10');put('#lure','光糖 '+sweets);$('#lamp').className=E.lamp?'on':'';put('#lamp',E.lamp?'車燈 開':'車燈 關');$('#scan').disabled=scanCd>0;}

/* ---- 每一格 ---- */
let camSnap=true;const cp=new T.Vector3(),look3=new T.Vector3(),UP=new T.Vector3(0,1,0);
function drive(dt){let x=stick[0],y=stick[1];if(opened()||busy)x=y=0;else{x+=(keys.has('r')?1:0)-(keys.has('l')?1:0);y+=(keys.has('u')?1:0)-(keys.has('d')?1:0);}x=cl(x,-1,1);y=cl(y,-1,1);
  const g=PLANETS[sv.p].g*9.8*1.15;
  if(photo){const k=photo.fov*.0175*.75*dt;photo.yaw-=x*k*1.2;photo.pitch=cl(photo.pitch+y*k,-.8,1.35);x=y=0;}
  const want=y>=0?y*14:y*7;P.sp+=(want-P.sp)*Math.min(1,dt*(Math.abs(want)>Math.abs(P.sp)?1.9:3.4));if(Math.abs(P.sp)<.05&&!want)P.sp=0;
  P.w+=(x*(1.75-.03*Math.abs(P.sp))-P.w)*Math.min(1,dt*9);if(Math.abs(P.w)<.01&&!x)P.w=0;P.yaw-=P.w*dt;const nx=P.x+Math.sin(P.yaw)*P.sp*dt,nz=P.z+Math.cos(P.yaw)*P.sp*dt;
  /* 撞到東西就滑開，水太深不能下去 */
  let ax=nx,az=nz,hit=null;const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw);
  /* 車身當成膠囊形，找中線上離東西最近的點。lo、hi 是東西的最低和最高處，跳得夠高就能越過去；從上面掉下來會彈開 */
  const block=(x,z,r,lo,hi,c)=>{if(P.y>hi||P.y+2.9<lo)return;const top=!P.on&&P.vy<0&&P.y>hi-.9,k=cl((x-ax)*fx+(z-az)*fz,-.8,.8),m=r+1.6;let dx=ax+fx*k-x,dz=az+fz*k-z,d=Math.hypot(dx,dz);if(d>=m)return;if(d<.05){dx=fz;dz=-fx;d=1;ax+=dx*m;az+=dz*m;return;}if(top){P.y=hi+.01;P.vy=6;sq=1;SFX.boing();ax+=dx/d*.25;az+=dz/d*.25;return;}ax+=dx/d*(m-d);az+=dz/d*(m-d);if(c)hit=c;P.sp*=Math.max(0,1-dt*(c?6:2));};
  for(let n=0;n<2;n++){for(const s of world.solid){if(s.own||Math.abs(s.x-ax)>12||Math.abs(s.z-az)>12)continue;const g=world.h(s.x,s.z);block(s.x,s.z,s.cr||s.r,g-9,g+(s.t||9));}
    for(const c of mobs){const b=BODY[c.id];if(Math.abs(c.x-ax)<14&&Math.abs(c.z-az)<14)block(c.x,c.z,b[0],c.y+b[1],c.y+(c.id==='lamp'&&c.k<.5?.8:b[2]),c);}}
  if(hit&&G-bumpT>1.2){bumpT=G;SFX.boing();hit.bump=1;}
  const L=world.lake;if(L){const d=Math.hypot(ax-L.x,az-L.z),m=L.r-2;if(d<m){ax=L.x+(ax-L.x)/d*m;az=L.z+(az-L.z)/d*m;P.sp*=1-dt*2;}}
  const d=Math.hypot(ax,az);if(d>EDGE-2){ax*=(EDGE-2)/d;az*=(EDGE-2)/d;if(!P.warn){P.warn=1;pop('山太陡了，往回開吧');setTimeout(()=>P.warn=0,5000);}}
  P.dist+=Math.hypot(ax-P.x,az-P.z);P.x=ax;P.z=az;if(sv.tut<1&&P.dist>9){sv.tut=1;save();SFX.got();hud();}
  const h=world.h(P.x,P.z);
  if(P.on){const v=(h-P.py)/dt;P.vy=Math.max(P.vy-g*dt,-40);if(h<P.y+P.vy*dt-.02&&P.y-h>.03&&Math.abs(P.sp)>4){P.on=false;P.y+=P.vy*dt;P.jumped=false;}else{P.y=h;P.vy=cl(v,-3,4);}}
  else{P.vy-=g*dt;P.y+=P.vy*dt;P.top=Math.max(P.top,P.y);if(P.y<=h){P.y=h;P.on=true;SFX.land();burst(P.x,h+.2,P.z,sv.p?['#ffffff','#cdeee8']:['#d99a7c','#a8606a'],10,4);sq=1;if(P.jumped){const m=P.top-P.y0;pop(`跳了 ${m.toFixed(1)} 公尺`+(jumps++<3?sv.p?'，重力小，飄好久！':'，重力大，跳不高':''));}P.vy=0;}}
  P.py=h;}
let sq=0,jumps=0,bumpT=-9;
/* 六輪搖臂車：六個輪子各自踩在地上，搖臂跟著擺，車身取左右兩邊的平均，所以過石頭還是很平穩 */
const wy=[0,0,0,0,0,0];
function poseRover(dt){const v=rover,o=v.o,title=phase==='title',yaw=title?world.sunYaw+Math.PI-.75:P.yaw,s=Math.sin(yaw),c=Math.cos(yaw),air=!P.on&&!title,snap=camSnap||title,K=r=>snap?1:1-Math.exp(-dt*r),lim=a=>cl(a,-.62,.62);
  v.wh.forEach((w,i)=>wy[i]=world.wheel(P.x+c*w.x+s*w.z,P.z-s*w.x+c*w.z)-P.y);
  /* 每一邊的順序是前輪、中輪、後輪 */
  const S=[0,3].map(i=>{const b=(wy[i+1]+wy[i+2])/2,a=Math.atan2(wy[i]-b,2.22);return{a,b:Math.atan2(wy[i+1]-wy[i+2],1.48),y:b+(wy[i]-b)*.505};});
  const tp=air?0:(S[0].a+S[1].a)/2,tr=air?0:Math.atan2(S[1].y-S[0].y,3.04),kb=K(air?2.5:15);v.pitch+=(tp-v.pitch)*kb;v.roll+=(tr-v.roll)*kb;v.lift+=((air?0:(S[0].y+S[1].y)/2-Math.sin(tp)*.4)-v.lift)*kb;
  o.position.set(P.x,P.y+v.lift,P.z);o.rotation.set(-v.pitch,yaw,v.roll,'YXZ');
  /* 離地的時候輪子會垂下來 */
  const ka=K(air?5:26);v.arms.forEach((m,i)=>{const a=air?-.13:lim(S[i].a-v.pitch),b=air?.2:lim(S[i].b-S[i].a);m.A.rotation.x+=(-a-m.A.rotation.x)*ka;m.B.rotation.x+=(-b-m.B.rotation.x)*ka;});
  /* 轉彎：前後四輪各轉各的角度，輪子轉多快也照自己走的路算；停著轉就是原地打轉 */
  const om=title?0:-P.w,sp=title||photo?0:P.sp,ks=1-Math.exp(-dt*11);for(const w of v.wh){const vx=om*w.z,vz=sp-om*w.x;let a=0,r=vz;if(w.steer){r=Math.hypot(vx,vz);a=r>.12?Math.atan2(vx,vz):w.s.rotation.y;if(r>.12){if(a>1.5708){a-=Math.PI;r=-r;}else if(a<-1.5708){a+=Math.PI;r=-r;}}w.s.rotation.y+=(a-w.s.rotation.y)*ks;}w.w.rotation.x+=r*dt/.52;}
  sq=Math.max(0,sq-dt*3.5);rover.q.scale.y=1-sq*.08;rover.q.position.y=.28-sq*.16+(P.on?Math.sin(G*21)*.012*Math.min(1,Math.abs(P.sp)*.3):0);rover.d.position.y=1.02+Math.abs(Math.sin(G*9))*.03*Math.min(1,Math.abs(P.sp)*.2);rover.sp.visible=rover.beam.visible=E.lamp&&!photo||E.lamp&&phase==='title';rover.beam.material.uniforms.k.value=.07+world.dk*.2;rover.sp.intensity=60+world.dk*160;}
function step(dt){G+=dt;E.t=G;if(phase==='play')drive(dt);E.x=P.x;E.z=P.z;E.sp=photo?0:P.sp;
  if(phase==='play'){scanCd=Math.max(0,scanCd-dt);scanT=Math.max(0,scanT-dt);
    for(let i=candy.length;i--;){const c=candy[i];c.o.position.set(c.x,c.y+Math.sin(G*2+c.x)*.15,c.z);c.o.rotation.y=G*1.5;if(Math.hypot(c.x-P.x,c.z-P.z)<2.3&&P.y<c.y+2){scene.remove(c.o);candy.splice(i,1);sweets++;SFX.got();burst(c.x,c.y,c.z,['#ffe98a','#ffffff'],7,4);pop('光糖 +1');dropCandy();if(!sv.candy){sv.candy=1;save();candyT=10;}hud();}}
    if(candyT>0&&!photo&&!opened()){candyT-=dt;if(candyT<=0)hud();}
    const l=E.lure;if(l){l.t+=dt;const k=Math.min(1,l.t*1.6);l.o.position.set(P.x+(l.x-P.x)*k,P.y+2+(l.gy-P.y-2)*k+Math.sin(k*3.14)*4,P.z+(l.z-P.z)*k);if(k>=1)l.o.position.set(l.x,l.gy+Math.sin(G*4)*.15,l.z);l.l-=dt*(l.eat?1.5:1);if(l.l<=0){scene.remove(l.o);burst(l.x,l.gy,l.z,['#ffe98a','#ffffff'],8,4);E.lure=null;}}}
  for(const c of mobs){TICK[c.id](c,dt,E);c.y=c.fy??world.h(c.x,c.z);c.m.o.position.set(c.x,c.y,c.z);c.m.o.rotation.y=c.yaw;if(c.bump>0){c.bump=Math.max(0,c.bump-dt*2.2);const w=Math.sin(c.bump*14)*c.bump*.12;c.m.o.scale.set(1+w,1-w,1+w);}}
  if(world.dust){const a=world.dust.geometry.attributes.position;world.dust.position.set(P.x,world.h(P.x,P.z),P.z);world.dust.rotation.y=G*.012;a;}
  if(ring){const u=ring.userData;u.r+=dt*46;ring.scale.setScalar(u.r);ring.material.opacity=cl(1.2-u.r/70,0,1);if(u.r>85){scene.remove(ring);ring=null;}}
  BEAMM.uniforms.k.value=photo?0:Math.min(1,scanT/2);for(const b of beams){b.m.visible=scanT>0&&!has(b.c.id);b.m.position.set(b.c.x,Math.max(world.h(b.c.x,b.c.z),world.lake?world.lake.y:-99)+17,b.c.z);}
  tickBits(dt);if(sayT>0){sayT-=dt;if(sayT<=0)$('#big').className='';}
  poseRover(dt);
  const t=phase==='play'&&!photo&&(scanT>0||sv.tut>=2&&!Object.keys(sv.f).length)?goal():null;arrow.visible=!!t&&Math.hypot(t.x-P.x,t.z-P.z)>7;if(arrow.visible){arrow.position.set(P.x,P.y+4.6,P.z);arrow.rotation.y=Math.atan2(t.x-P.x,t.z-P.z);arrow.children[0].position.z=1.5+Math.sin(G*6)*.15;}
  camera(dt);light(P.x,P.y,P.z,dt);
  if(photo){photo.t-=dt;const b=judge(),a=$('#aim'),w=$('#box');photo.best=b;put('#aim',b?b.why:'沒看到生物，轉動鏡頭找找看');a.className=b&&b.s===3?'ok':'';const v=b&&b.r>.03&&!b.block&&!b.sleep;w.hidden=!v;if(v){const s=Math.min(innerWidth,innerHeight)*Math.min(b.r*1.05,.92);w.style.cssText=`width:${s}px;height:${s}px;left:${(b.x+1)/2*innerWidth-s/2}px;top:${(1-b.y)/2*innerHeight-s/2}px`;w.className=b.s===3?'ok':'';}}}
function camera(dt){const port=innerHeight>innerWidth,set=f=>{if(Math.abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix();}};
  if(phase==='title'){const a=world.sunYaw+Math.PI+(sv.p?-.25:.1)+Math.sin(G*.16)*.1,d=port?11.5:9.5;cam.position.set(P.x+Math.sin(a)*d,Math.max(world.h(P.x+Math.sin(a)*d,P.z+Math.cos(a)*d)+.8,P.y+2),P.z+Math.cos(a)*d);cam.lookAt(P.x,P.y+(port?2.2:3),P.z);set(port?66:55);const w=innerWidth,h=innerHeight;if(port)cam.setViewOffset(w,h,0,h*.2,w,h);else{const b=$('#form').getBoundingClientRect();cam.setViewOffset(w,h,w*(b.left+b.width/2>w/2?.2:-.19),0,w,h);}camSnap=true;return;}
  if(cam.view&&cam.view.enabled)cam.clearViewOffset();
  if(photo){photo.fov+=(photo.f-photo.fov)*Math.min(1,dt*9);set(photo.fov);const c=Math.cos(photo.pitch);cam.position.set(P.x,eyeY(),P.z);look3.set(P.x+Math.sin(photo.yaw)*c,eyeY()+Math.sin(photo.pitch),P.z+Math.cos(photo.yaw)*c);cam.up.copy(UP);cam.lookAt(look3);return;}
  set(port?66:58);camIdle+=dt;if(camIdle>1.6&&Math.abs(P.sp)>1.5&&!drag){camY*=Math.exp(-dt*2);camP*=Math.exp(-dt*2);}
  const a=P.yaw+camY,D=port?11.5:10,H=4.6+camP*9;cp.set(P.x-Math.sin(a)*D,P.y+H,P.z-Math.cos(a)*D);{let k=1;for(const s of world.solid){if(s.r<1.6||Math.hypot(s.x-P.x,s.z-P.z)>D+6)continue;for(let i=4;i<=10;i++){const t=i/10;if(t<k&&t>.4&&Math.hypot(P.x+(cp.x-P.x)*t-s.x,P.z+(cp.z-P.z)*t-s.z)<s.r+.6&&P.y+H*t<world.h(s.x,s.z)+(world.p?15:s.r*1.5))k=t-.1;}}cp.x=P.x+(cp.x-P.x)*k;cp.z=P.z+(cp.z-P.z)*k;cp.y=P.y+H*(.45+.55*k);}cp.y=Math.max(cp.y,world.h(cp.x,cp.z)+1.3);const k=camSnap?1:1-Math.exp(-dt*(drag?16:7));cam.position.lerp(cp,k);cp.set(P.x+Math.sin(a)*3,P.y+2.3-camP*2,P.z+Math.cos(a)*3);look3.lerp(cp,camSnap?1:1-Math.exp(-dt*12));camSnap=false;cam.up.copy(UP);cam.lookAt(look3);}
function size(){R3.setPixelRatio(pr);R3.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
let slow=0,hudT=0;function frame(dt){step(dt);hudT-=dt;if(hudT<0){hudT=.4;hud();}R3.render(scene,cam);}
function loop(t){if(!run)return;requestAnimationFrame(loop);const d=(t-last)/1000;last=t;if(document.hidden||d<=0)return;/* 萬一出錯也不要整個畫面停住 */
  try{frame(Math.min(.05,d));}catch(e){console.error(e);}
  /* 畫面太慢就自動降低解析度，再不行就關掉影子 */
  slow=d>.034?slow+1:Math.max(0,slow-.5);if(slow>50){slow=0;if(pr>.65){pr*=.8;size();}else if(R3.shadowMap.enabled){R3.shadowMap.enabled=false;sunL.castShadow=false;scene.traverse(o=>o.material&&[].concat(o.material).forEach(m=>m.needsUpdate=true));}}}
try{initView($('#c'));pr=Math.min(devicePixelRatio||1,1.75);arrow=new T.Group();{const m=new T.Mesh(new T.ConeGeometry(.42,1.2,4),new T.MeshBasicMaterial({color:'#ffe04d',fog:false}));m.rotation.x=Math.PI/2;m.scale.z=.35;arrow.add(m);arrow.visible=false;scene.add(arrow);}
  size();enter(sv.p);addEventListener('resize',size);muteT();setTouch();titleUI();setPhase('title');requestAnimationFrame(t=>{last=t;loop(t);});}catch(e){show('#nogl',true);show('#title',false);console.error(e);}
