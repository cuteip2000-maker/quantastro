/* 遊戲流程：標題 → 下潛 → 聲納找生物 → 採樣 → 回答問題 → 補給站升級 → 更深的地方 → 和歌鯨合唱。 */
const $=s=>document.querySelector(s),show=(q,v)=>$(q).hidden=!v,put=(q,s)=>{const e=$(q);if(e.textContent!==s)e.textContent=s;};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=s;if(c)e.className=c;return e;};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('europa-dive-'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('europa-dive-'+k,JSON.stringify(v));}catch(e){}}};
/* 存檔：f 每種生物 {q 0 還沒答 1 答對 2 一次答對, img}，up 升級等級，pod 最後停靠的補給站，seen 到過幾個，t 教學進度 */
const fresh=()=>({a:0,f:{},ore:0,got:0,up:{hull:0,o2:0,bat:0,eng:0},pod:0,seen:0,t:0,best:0,done:0});
const sv=Object.assign(fresh(),ls.get('save',null));sv.up=Object.assign(fresh().up,sv.up);if(!sv.f||typeof sv.f!=='object')sv.f={};for(const k in sv.f)if(!SP[k]||!sv.f[k])delete sv.f[k];for(const k in sv.up)if(!(sv.up[k]>=0&&sv.up[k]<(UPS[k]?.v.length||0)))sv.up[k]=0;if(!ANIMALS[sv.a])sv.a=0;if(!PODS[sv.pod])sv.pod=0;
const save=()=>{sv.mt=Date.now();ls.set('save',sv);if(window.SITE)SITE.write(sv);},has=id=>!!sv.f[id],count=()=>Object.keys(sv.f).length,val=k=>UPS[k].v[sv.up[k]],inZone=z=>SPECIES.filter(s=>s.zone===z),left=z=>inZone(z).filter(s=>!has(s.id)).length;

let phase='title',G=0,mobs=[],ores=[],sub,run=true,last=0,pr=1,busy=false;
const P={x:0,y:-15,z:0,yaw:0,w:0,sp:0,vy:0,vx:0,vz:0,o2:130,bat:100,hp:100,dist:0};
let lampOn=true,pingT=-99,blips=[],echo=[],marks=[],target=null,prog=0,taking=false,dock=null,docked=false,duet=null,hurtK=0,shake=0,hotT=0,crushT=0,warn={};
const keys=new Set();let touch=matchMedia('(pointer:coarse)').matches,stick=[0,0],drag=null,camY=0,camP=0,camIdle=9,sid=null,so=null;

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false),hum=null;
function tone(f,f2,d=.15,ty='triangle',v=.14,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.03,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.13,i*g));
const SFX={ping:()=>{tone(1320,1250,.9,'sine',.16);tone(1320,1250,.8,'sine',.05,.35);},echo:(d,big)=>tone(big?380:980-d*3,big?350:940-d*3,.34,'sine',.13*(1-d/200)),ore:()=>arp([784,1175],.14),yes:()=>arp([523,659,784,1047],.2),no:()=>tone(220,140,.25,'square',.05),new:()=>arp([523,784,659,1047,1319],.24,.1),bump:()=>tone(130,50,.25,'sawtooth',.12),creak:()=>{tone(95,58,.7,'sawtooth',.07);tone(230,160,.35,'square',.025,.2);},lamp:()=>tone(500,900,.08),buy:()=>arp([392,523,659,784],.2,.07),bite:()=>{tone(300,60,.3,'sawtooth',.16);},dock:()=>arp([440,554,659],.3,.12),alarm:()=>{tone(740,740,.16,'square',.05);tone(560,560,.2,'square',.05,.2);},blip:()=>tone(700,760,.06,'sine',.04)};
const NOTE=[147,220,330],sing=(n,v=.2)=>{tone(NOTE[n]*.97,NOTE[n],.85,'sine',v);tone(NOTE[n]*2,NOTE[n]*2.03,.7,'triangle',v*.3,.03);tone(NOTE[n]*1.5,NOTE[n]*1.49,.9,'sine',v*.2,.08);};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=48;f.type='lowpass';f.frequency.value=160;g.gain.value=0;o.connect(f).connect(g).connect(AC.destination);o.start();hum={o,g};}catch(e){}if(AC&&AC.state==='suspended')AC.resume();}
const muteT=()=>put('#mute',muted?'出聲':'靜音');addEventListener('pointerdown',sound);addEventListener('keydown',sound);$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);muteT();$('#mute').blur();grab();};
/* 背景：很慢的和弦，加上遠遠的歌聲，越靠近越清楚 */
let beat=0;setInterval(()=>{if(!AC||muted||document.hidden||phase!=='play'||duet)return;const deep=cl(-P.y/200,0,1),ro=[110,98,87,104][(beat>>2)%4];if(beat%4===0){tone(ro,ro,5.5,'sine',.05);tone(ro*1.5,ro*1.5,5,'sine',.028);if(deep<.4)tone(ro*4,ro*4,3,'sine',.012,.8);}if(Math.random()<.35)tone(ro*[4,5,6,8][beat*7%4]*(deep>.5?.5:1),ro*4,2.4,'sine',.012);const w=mobs.find(m=>m.id==='whale');if(beat%9===5&&w){const d=Math.hypot(w.x-P.x,w.y-P.y,w.z-P.z),v=.018+.11*Math.exp(-d/70);[0,2,1].forEach((n,i)=>setTimeout(()=>{if(!duet&&phase==='play'){sing(n,v);w.note=1;}},i*750));}beat++;},1200);

/* ---- 標題 ---- */
ANIMALS.forEach((a,i)=>{const b=el('button',a.name);b.type='button';b.onclick=()=>{sv.a=i;save();newSub();titleUI();};$('#animals').append(b);});
function titleUI(){[...$('#animals').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===sv.a));const p=count()||sv.t>1;show('#reset',!!p);put('#play',p?'繼續下潛':'開始下潛');}
$('#form').onsubmit=e=>{e.preventDefault();document.activeElement.blur();sound();spawn(sv.pod);setPhase('play');say(sv.t?PODS[sv.pod].n+'，出發！':'聽，海底有歌聲……',3);if(!sv.t)[0,2,1].forEach((n,i)=>setTimeout(()=>sing(n,.12),600+i*800));};
let sure=0;$('#reset').onclick=()=>{if(!sure){sure=1;put('#reset','圖鑑和升級會全部清空，再按一次');setTimeout(()=>{sure=0;put('#reset','清空紀錄，重新開始');},5000);return;}sure=0;put('#reset','清空紀錄，重新開始');Object.assign(sv,fresh(),{a:sv.a,r:Date.now()});save();for(const c of mobs)c.happy=0;spawn(0);titleUI();};
$('#quit').onclick=()=>{endDuet();save();spawn(0,1);titleUI();setPhase('title');};
function grab(){try{window.focus();}catch(e){}$('#c').focus({preventScroll:true});}
const lost=()=>phase==='play'&&!touch&&!document.hasFocus();
function classes(){document.body.className=phase+(touch?' touch':'')+(duet?' sing':'');}
function setPhase(p){phase=p;E.play=p==='play';classes();show('#title',p==='title');show('#hud',p==='play');keys.clear();stick=[0,0];if(p==='play')grab();hud();}
function newSub(){if(sub)scene.remove(sub.o);sub=makeSub(sv.a);scene.add(sub.o);}
function fill(){P.o2=val('o2');P.bat=val('bat');P.hp=100;}
/* 從某個補給站出發。title=1 只是回標題，不改紀錄 */
function spawn(i,title){const p=W.pods[i];if(!title){sv.pod=i;}Object.assign(P,{x:p.x+(i?6:0),y:p.y-(i?0:2),z:p.z+(i?6:0),yaw:0,w:0,sp:0,vy:0,vx:0,vz:0});if(!i)P.yaw=0;fill();lampOn=true;camSnap=true;camY=camP=0;docked=true;target=null;prog=0;blips=[];echo=[];clearMarks();}

/* ---- 生物和礦石 ---- */
function populate(){for(const id in HOMES)HOMES[id].forEach(([x,z,h],i)=>{const m=BUILD[id](),fy=floorY(x,z),y=id==='ice'?iceY(x,z)-.1:id==='whale'?-172:fy+(h||0);const c={id,m,x,y,z,hx:x,hy:y,hz:z,yaw:Math.random()*6.28,s:i*1.7+Math.random(),rad:m.rad,k:0};if(id==='worm')c.yaw=i;scene.add(m.o);mobs.push(c);});
  for(const[n,z0,z1,zo]of[[16,-46,46,0],[17,84,152,1],[15,196,266,2]])for(let i=0;i<n;i++)ores.push(newOre(z0,z1,zo));}
const oreGeo=()=>geoc('nod',ORE);let OREM;
function newOre(z0,z1,zo){const o=new T.Group();OREM=OREM||new T.MeshPhongMaterial({vertexColors:true,emissive:'#2fd6e8',emissiveIntensity:.35,shininess:200,specular:'#ffffff'});add(o,oreGeo(),OREM);add(o,geoc('oreB',()=>[[lumpy(new T.SphereGeometry(.85,10,7),.1,3),'#8a7f86',at(0,-.62,0,1,.55,1)]]));o.scale.setScalar(1.25);const h=halo(o,'#8ff5ff',4,0,.2,0,.7);const q={o,h,z0,z1,zo,on:true,t:0};scene.add(o);place(q);return q;}
function place(q){for(let i=0;i<80;i++){const x=(Math.random()*2-1)*56,z=q.z0+Math.random()*(q.z1-q.z0),y=floorY(x,z);if(Math.hypot(floorY(x+1,z)-y,floorY(x,z+1)-y)>.9||W.solid.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+1.8&&s.y0<y+3&&s.y1>y)||VENTS.some(v=>Math.hypot(v[0]-x,v[1]-z)<7)||Math.hypot(x-P.x,z-P.z)<14&&phase==='play'||ores.some(e=>e.on&&Math.hypot(e.x-x,e.z-z)<9))continue;Object.assign(q,{x,y:y+.75,z});break;}q.o.position.set(q.x,q.y,q.z);q.o.visible=q.on=true;q.o.rotation.y=Math.random()*6;}

/* ---- 特效 ---- */
const bits=[],BITG=new T.SphereGeometry(.16,8,6),bitM={};
function burst(x,y,z,cols,n=10,sp=4,up=1){for(let i=0;i<n&&bits.length<160;i++){const k=cols[i%cols.length],m=new T.Mesh(BITG,bitM[k]||(bitM[k]=new T.MeshBasicMaterial({color:k,transparent:true,opacity:.8})));m.position.set(x,y,z);m.frustumCulled=false;scene.add(m);bits.push({m,v:new T.Vector3((Math.random()-.5)*sp,(Math.random()-.3)*sp,(Math.random()-.5)*sp),l:1,up,s:.5+Math.random()});}}
function tickBits(dt){for(let i=bits.length;i--;){const b=bits[i];b.l-=dt*.75;if(b.l<=0){scene.remove(b.m);bits.splice(i,1);continue;}b.v.multiplyScalar(1-dt*1.6);b.v.y+=b.up*5*dt;b.m.position.addScaledVector(b.v,dt);b.m.scale.setScalar(b.s*Math.min(1,b.l*2));}}
let bubT=0;
const RINGT=canvasTex(128,128,(c)=>{c.strokeStyle='#fff';c.lineWidth=7;c.setLineDash([26,13]);c.beginPath();c.arc(64,64,52,0,7);c.stroke();});
function mark(o,kind){const c=kind==='new'?'#ffe04d':kind==='pod'?'#ffb45a':kind==='ore'?'#8ff5ff':'#58ffe0',s=new T.Sprite(new T.SpriteMaterial({map:RINGT,color:c,transparent:true,depthTest:false,depthWrite:false,fog:false}));s.renderOrder=9;scene.add(s);marks.push({s,o,t:kind==='ore'?4:8,T0:kind==='ore'?4:8,kind});}
function clearMarks(){for(const m of marks)scene.remove(m.s);marks=[];}

/* ---- 聲納 ---- */
const PSP=62,PRANGE=135;
function where(o){return o.m?[o.x,o.y+o.m.cy,o.z]:[o.x,o.y,o.z];}
function ping(){if(G-pingT<2.6||duet)return;if(P.bat<3){pop('電力不夠，回補給站充電');SFX.no();return;}P.bat-=3;pingT=G;PING.o.value.set(P.x,P.y,P.z);SFX.ping();echo=[];blips=[];clearMarks();
  const push=(o,kind,big)=>{const[x,y,z]=where(o),d=Math.hypot(x-P.x,y-P.y,z-P.z);if(d<PRANGE)echo.push({o,kind,big,d,t:G+d*2/PSP*.6});};
  for(const l of SPECIES){const c=nearest(l.id);if(c)push(c,has(l.id)?'old':'new',l.id==='whale');}for(const o of ores)if(o.on&&Math.hypot(o.x-P.x,o.y-P.y,o.z-P.z)<75)push(o,'ore');for(const p of W.pods)push(p,'pod');echo.sort((a,b)=>a.t-b.t);
  sv.pings=(sv.pings||0)+1;if(sv.t===2){sv.t=3;save();}hud();}
const nearest=id=>mobs.filter(c=>c.id===id).sort((a,b)=>dist(a)-dist(b))[0];
let told=0;
function tickSonar(dt){const r=(G-pingT)*PSP;PING.r.value=G-pingT<3.4?r:-1;PING.k.value=cl(1.25-(G-pingT)/2.8,0,1);
  while(echo.length&&echo[0].t<=G){const e=echo.shift();blips.push({...e,t0:G});if(e.kind!=='ore'||e.d<45)mark(e.o,e.kind);if(e.kind!=='ore')SFX.echo(e.d,e.big);if(e.o.id==='octo'&&e.d<70)e.o.show=e.o.show>1?e.o.show:14;if(e.kind==='new'&&told!==pingT){told=pingT;const[,y]=where(e.o),dy=y-P.y;pop(`有回聲！約 ${Math.max(1,Math.round(e.d*KM))} 公里外${dy>9?'，在上面':dy<-9?'，在下面':''}`);}}
  blips=blips.filter(b=>G-b.t0<9);
  for(let i=marks.length;i--;){const m=marks[i];m.t-=dt;const[x,y,z]=where(m.o);m.s.position.set(x,y,z);const d=m.s.position.distanceTo(cam.position),pul=1+.18*Math.max(0,m.t-m.T0+.6)*3;m.s.scale.setScalar(Math.max((m.o.m?m.o.rad:1.3)*2.1,d*.055)*pul);m.s.material.opacity=Math.min(1,m.t)*.9*(m.o===target?0:smooth(9,20,d-(m.o.m?m.o.rad:0)));m.s.material.rotation=G*.5;if(m.t<=0||m.kind==='ore'&&!m.o.on){scene.remove(m.s);marks.splice(i,1);}}}
const sc=$('#scope').getContext('2d');
function drawScope(){const c=sc,R=142;c.setTransform(1,0,0,1,150,150);c.clearRect(-150,-150,300,300);c.strokeStyle='#4fd8d050';c.lineWidth=2;for(const r of[.34,.67,1]){c.beginPath();c.arc(0,0,R*r,0,7);c.stroke();}c.beginPath();c.moveTo(0,-R);c.lineTo(0,R);c.moveTo(-R,0);c.lineTo(R,0);c.stroke();
  const a=G-pingT;if(a<2.4){const r=Math.min(1,a*PSP/PRANGE);c.strokeStyle=`rgba(110,255,235,${1-a/2.4})`;c.lineWidth=7;c.beginPath();c.arc(0,0,R*r,0,7);c.stroke();}
  c.textAlign='center';c.textBaseline='middle';c.font=`900 30px ${FONT}`;const cs=Math.cos(P.yaw),sn=Math.sin(P.yaw);
  for(const b of blips){const[x,y,z]=where(b.o),dx=x-P.x,dz=z-P.z,rx=-(dx*cs-dz*sn),ry=-(dx*sn+dz*cs),h=Math.hypot(rx,ry),k=R*Math.min(.93,Math.pow(h/PRANGE,.75))/(h||1),X=rx*k,Y=ry*k,dy=y-P.y;c.globalAlpha=Math.min(1,(9-(G-b.t0))/3);c.fillStyle={new:'#ffe04d',old:'#58ffe0',ore:'#8ff5ff',pod:'#ff9c4a'}[b.kind];
    if(b.o.id==='fish'){for(let i=0;i<7;i++){c.beginPath();c.arc(X+Math.sin(i*2.4)*13,Y+Math.cos(i*2.4)*11,4,0,7);c.fill();}}else if(b.kind==='pod')c.fillRect(X-9,Y-9,18,18);else{c.beginPath();c.arc(X,Y,b.big?25:b.kind==='ore'?4:10,0,7);c.fill();}
    if(b.kind!=='ore'&&Math.abs(dy)>9){c.beginPath();const s=dy>0?-1:1,q=(b.big?30:16)*s;c.moveTo(X-8,Y+q);c.lineTo(X+8,Y+q);c.lineTo(X,Y+q+11*s);c.fill();}}
  c.globalAlpha=1;c.fillStyle='#ffc81f';c.beginPath();c.moveTo(0,-15);c.lineTo(10,11);c.lineTo(0,5);c.lineTo(-10,11);c.fill();}

/* ---- 採樣 ---- */
const reach=c=>c.rad+9,dist=c=>Math.hypot(c.x-P.x,c.y+c.m.cy-P.y,c.z-P.z);
const v3=new T.Vector3(),q3=new T.Vector3();
function find(){let b=null,s=1e9;for(const c of mobs){const d=dist(c)-c.rad;if(d>(c.id==='whale'?34:16)||has(c.id)&&(sv.f[c.id].q||0))continue;if(c.id==='octo'&&c.k<.3&&d>9)continue;const q=d+(has(c.id)?20:0)-6*(Math.sin(P.yaw)*(c.x-P.x)+Math.cos(P.yaw)*(c.z-P.z))/(dist(c)||1);if(q<s){s=q;b=c;}}return b;}
function why(c){if(c.id==='whale')return'';if(dist(c)>reach(c))return'再靠近一點';const w=NEED[c.id](c);return w||(Math.abs(P.sp)>6?'慢一點，不要衝過頭':'');}
function sample(dt){const old=target;target=phase==='play'&&!duet&&!opened()&&!busy?find():null;if(target!==old)prog=0;const c=target;show('#tag',!!c);if(!c){taking&&(prog=0);return;}
  const w=why(c);if(taking&&!w){prog+=dt/(c.id==='whale'?.4:2.2);if(Math.floor(prog*8)!==Math.floor((prog-dt/2.2)*8))SFX.blip();if(prog>=1){prog=0;taking=false;if(c.id==='whale')startDuet(c);else caught(c);return;}}else prog=Math.max(0,prog-dt*.7);
  v3.set(c.x,c.y+c.m.cy,c.z).project(cam);const x=cl((v3.x+1)/2,.18,touch&&innerWidth<innerHeight?.8:.72),y=cl((1-v3.y)/2,.3,.6),t=$('#tag');t.hidden=v3.z>1;t.style.transform=`translate(${x*innerWidth}px,${y*innerHeight}px)`;t.className=w?'no':'';$('#tagP').style.setProperty('--p',prog*100+'%');put('#tagN',has(c.id)?SP[c.id].n:c.id==='whale'?'是誰在唱歌？':'沒看過的生物');put('#tagW',w||(c.id==='whale'?(touch?'按「採樣」跟牠一起唱':'按 E 跟牠一起唱'):touch?'按住「採樣」':'按住 E 採樣'));}
/* 拍一張以生物為中心的照片 */
function photo(c){const vis=marks.map(m=>[m.s,m.s.visible]);vis.forEach(m=>m[0].visible=false);const f=cam.fov,p=cam.position.clone(),q=cam.quaternion.clone();sub.o.visible=false;c.m.o.visible=true;if(cam.view)cam.clearViewOffset();const y=c.y+c.m.cy,d=c.rad*(c.id==='whale'?1.75:c.id==='crab'?3.5:2.7);let a=Math.atan2(P.x-c.x,P.z-c.z);if(['angler','whale'].includes(c.id))a=c.yaw+.7;
  /* 換幾個角度，找一個沒有被石頭擋住的 */
  const clear=b=>{for(let i=2;i<=10;i++){const t=i/10*d,x=c.x+Math.sin(b)*t,z=c.z+Math.cos(b)*t,h=y+c.rad*.35*i/10;if(h<floorY(x,z)+.4&&c.id!=='worm'&&c.id!=='crab'||W.solid.some(s=>s.r>1&&h>s.y0&&h<s.y1&&Math.hypot(x-s.x,z-s.z)<s.r+.8))return false;}return true;};a+=[0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3].find(o=>clear(a+o))||0;
  cam.position.set(c.x+Math.sin(a)*d,y+(c.id==='ice'?-c.rad*.8:c.rad*.35),c.z+Math.cos(a)*d);cam.position.y=Math.max(cam.position.y,floorY(cam.position.x,cam.position.z)+1);cam.fov=48;cam.aspect=4/3;cam.updateProjectionMatrix();cam.lookAt(c.x,y,c.z);cam.updateMatrixWorld();const L=new T.PointLight('#fff4e0',c.id==='jelly'||c.id==='octo'?4:c.rad*4+5,c.rad*14,1);L.position.copy(cam.position);L.position.y+=c.rad*(c.id==='ice'?-.3:.8);scene.add(L);
  const n=new T.Vector2();R3.getSize(n);const rp=R3.getPixelRatio();R3.setPixelRatio(1);R3.setSize(480,360,false);tickHalos();R3.render(scene,cam);const k=document.createElement('canvas');k.width=400;k.height=300;k.getContext('2d').drawImage(R3.domElement,0,0,400,300);scene.remove(L);R3.setPixelRatio(rp);R3.setSize(n.x,n.y,false);cam.fov=f;cam.position.copy(p);cam.quaternion.copy(q);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();sub.o.visible=true;vis.forEach(m=>m[0].visible=m[1]);return k.toDataURL('image/jpeg',.8);}
let after=null;
function caught(c){const id=c.id,l=SP[id],first=!has(id);let img='';try{img=photo(c);}catch(e){console.error(e);}if(first)sv.f[id]={q:0,img};const r=sv.f[id];if(!r.img)r.img=img;sv.t=Math.max(sv.t,4);save();SFX.new();$('#resP').src=r.img;put('#resT','新發現：'+l.n);put('#resL',l.look);put('#resE','');after=id==='whale'?'done':null;quiz(l,r);open('#res');}
function quiz(l,r){show('#resX',false);show('#resQ',true);put('#resQQ',l.q);let miss=0;$('#resA').replaceChildren(...l.a.map((s,i)=>({s,ok:!i})).sort(()=>Math.random()-.5).map(a=>{const b=el('button',a.s);b.type='button';b.onclick=()=>{if(!a.ok){miss++;b.className='no';b.disabled=true;SFX.no();put('#resE','再想想。'+l.tip);return;}for(const c of $('#resA').children)c.disabled=true;b.className='yes';r.q=miss?1:2;const n=miss?1:2;sv.ore+=n;save();SFX.yes();put('#resE',(miss?'答對了！':'一次就答對！')+l.why+`（礦石 +${n}）`);show('#resX',true);put('#resX',after?'看探險報告':'繼續探險');$('#resX').focus({preventScroll:true});$('#resX').scrollIntoView({block:'nearest'});hud();};return b;}));}
$('#resX').onclick=()=>{closeAll();if(after)report();};
function report(){after=null;sv.done=1;save();$('#doneL').replaceChildren(...SPECIES.map(l=>{const f=el('figure'),r=sv.f[l.id];if(r){const i=new Image();i.src=r.img;i.alt='';f.append(i,el('span',l.n));}else f.append(el('div','？','q'),el('span','還沒發現'));return f;}));const n=count();put('#doneD',`唱歌的是深淵歌鯨。你潛到 ${Math.round(sv.best)} 公里深，那裡的水壓約 ${atm(sv.best)} 大氣壓，比地球最深的馬里亞納海溝還大。`+(n<8?`還有 ${8-n} 種生物沒找到，可以回去找找看。`:'8 種生物全部找到，圖鑑完成！'));open('#done');SFX.new();}
$('.x2').onclick=()=>closeAll();$('#doneB').onclick=()=>dex();

/* ---- 合唱：聽歌鯨唱，再照順序唱回去 ---- */
const SONGS=[[0,2,1],[1,0,2,2],[0,1,2,1,0]];let dq=[];
function startDuet(c){duet={c,r:0,i:0,st:'listen'};c.sing=1;P.sp=P.vy=0;keys.clear();stick=[0,0];taking=false;classes();show('#duet',true);playSong(.8);}
function endDuet(){if(!duet)return;duet.c.sing=0;duet=null;dq=[];classes();show('#duet',false);if(phase==='play')grab();}
function dots(n){const s=SONGS[duet.r];$('#duD').replaceChildren(...s.map((_,i)=>el('i',undefined,i<n?'on':'')));}
function flash(n){const b=$('#duB').children[n];b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),420);}
/* dq：排好時間要做的事，跟著遊戲時間走 */
function playSong(w){duet.st='listen';duet.i=0;$('#duB').className='';put('#duT',`第 ${duet.r+1} 段，先聽牠唱`);dots(0);const s=SONGS[duet.r];s.forEach((n,i)=>dq.push([G+w+i*.85,()=>{sing(n,.24);duet.c.note=1;flash(n);dots(i+1);}]));dq.push([G+w+s.length*.85+.15,()=>{duet.st='me';$('#duB').className='me';put('#duT','換你唱，順序要一樣');dots(0);}]);}
function sayNote(n){if(!duet||duet.st!=='me')return;sing(n,.2);flash(n);SFX;PING.o.value.set(P.x,P.y,P.z);pingT=G;const s=SONGS[duet.r];if(s[duet.i]!==n){duet.st='wait';$('#duB').className='';put('#duT','不太一樣，再聽一次');dots(0);dq.push([G+.9,()=>playSong(.5)]);return;}duet.i++;dots(duet.i);if(duet.i<s.length)return;duet.st='wait';$('#duB').className='';const c=duet.c;c.note=1.4;burst(c.x,c.y+5,c.z,['#ffb0e4','#fff0a8','#8fa4ff'],24,16,.2);if(duet.r<2){put('#duT','牠好開心！');duet.r++;dq.push([G+1.3,()=>playSong(.4)]);}else{put('#duT','牠把你當成朋友了！');c.happy=1;SFX.yes();dq.push([G+2.6,()=>{endDuet();caught(c);}]);}}
[...$('#duB').children].forEach((b,i)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();sound();sayNote(i);});b.addEventListener('click',e=>{if(e.detail===0)sayNote(i);});});$('#duX').onclick=endDuet;

/* ---- 補給站和升級 ---- */
function nearPod(){for(const p of W.pods)if(Math.hypot(p.x-P.x,p.z-P.z)<11&&Math.abs(p.y-P.y)<9)return p;return null;}
const need=()=>{const z=sv.up.hull;return z===0||z===1&&left(1)<3?'hull':null;};
function podUI(){const p=dock||W.pods[sv.pod];put('#podT',p.n);put('#podO',`礦石 ${sv.ore} 顆`);$('#podU').replaceChildren(...Object.entries(UPS).map(([k,u])=>{const l=sv.up[k],a=el('article',undefined,k==='hull'&&l<2?'need':''),n=u.v[l+1],b=el('button',n?`升級，${u.c[l]} 顆礦石`:'已經最強');b.type='button';b.disabled=!n||sv.ore<u.c[l];if(n&&sv.ore<u.c[l])b.textContent=`還差 ${u.c[l]-sv.ore} 顆礦石`;b.onclick=()=>{sv.ore-=u.c[l];sv.up[k]++;fill();save();SFX.buy();podUI();hud();};const d=el('div');d.append(el('h3',u.n),el('span',u.d));a.append(d,el('b',n?`${u.f(u.v[l])} → ${u.f(n)}`:u.f(u.v[l])),b);return a;}));
  const g=$('#podG');g.replaceChildren();const o=W.pods.filter(q=>q!==p&&q.i<=sv.seen);if(o.length){g.append(el('span','搭快速纜線去：'));for(const q of o){const b=el('button',q.n);b.type='button';b.onclick=()=>travel(q.i);g.append(b);}}}
function openPod(){if(!dock||opened()||duet)return;podUI();open('#pod');SFX.dock();}
function travel(i,msg){if(busy)return;busy=true;closeAll();endDuet();$('#fade b').textContent=msg||'前往'+W.pods[i].n;$('#fade').className='on';setTimeout(()=>{spawn(i);save();setTimeout(()=>{$('#fade').className='';busy=false;hud();},msg?1500:500);},600);}
function lose(m){if(busy)return;SFX.alarm();const n=Math.floor(sv.ore/3);sv.ore-=n;save();travel(sv.pod,m+'，自動返航！'+(n?`路上掉了 ${n} 顆礦石。`:''));}
E.hurt=(n,m)=>{P.hp-=n;hurtK=1;shake=.6;SFX.bite();if(m)pop(m);burst(P.x,P.y,P.z,['#cfefff','#ffffff'],10,6);if(P.hp<=0)lose('船殼快撐不住了');};

/* ---- 圖鑑、視窗 ---- */
function dex(){$('#dexL').replaceChildren(...SPECIES.map(l=>{const r=sv.f[l.id],a=el('article'),h=el('h3');if(!r){h.textContent='還沒發現';a.append(el('div','？','q'),h,el('p',ZONES[l.zone]+'。'+l.clue));return a;}const i=new Image();i.src=r.img;i.alt=l.n+'的照片';h.textContent=l.n;a.append(i,h,el('p',l.look));if(r.q){const w=el('p'),e=el('p');w.append(el('b','為什麼：'),l.why);e.append(el('b','地球上：'),l.earth);a.append(w,e);}else a.append(el('p','再採樣一次，回答問題就能看到牠的祕密。'));return a;}));$('#dexF').replaceChildren(...FACTS.flatMap(([k,v])=>[el('dt',k),el('dd',v)]));open('#dex');}
$('#book').onclick=()=>{$('#book').blur();if(!duet)dex();};
const sheets=['#res','#dex','#done','#pod'],opened=()=>sheets.some(q=>!$(q).hidden);
function open(q){sheets.forEach(s=>show(s,s===q));keys.clear();stick=[0,0];taking=false;$('#stick i').style.transform='';$(q+' .card').scrollTop=0;if(q!=='#res'){const b=$(q+' .x');if(b)b.focus({preventScroll:true});}}
function closeAll(){sheets.forEach(q=>show(q,false));if(phase==='play')grab();hud();}
document.querySelectorAll('.x').forEach(b=>{if(b.id!=='doneB')b.onclick=closeAll;});for(const q of['#dex','#pod'])$(q).addEventListener('pointerdown',e=>{if(e.target===$(q))closeAll();});

/* ---- 輸入 ---- */
const KMAP={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'up',KeyC:'dn',KeyX:'dn'};
/* 有些輸入法、遠端桌面不給 code，改用 key 猜；注音鍵盤也認得 */
const BYKEY={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',e:'KeyE',q:'KeyQ',c:'KeyC',x:'KeyX',f:'KeyF',r:'KeyR','ㄐ':'KeyR',g:'KeyG',' ':'Space','ㄊ':'KeyW','ㄇ':'KeyA','ㄋ':'KeyS','ㄎ':'KeyD','ㄍ':'KeyE','ㄆ':'KeyQ','ㄏ':'KeyC','ㄌ':'KeyX','ㄑ':'KeyF','ㄕ':'KeyG',1:'Digit1',2:'Digit2',3:'Digit3'},kc=e=>e.code||BYKEY[String(e.key).toLowerCase()]||e.key;
const lampSet=()=>{if(!lampOn&&P.bat<=0){pop('沒有電了，回補給站充電');SFX.no();return;}lampOn=!lampOn;SFX.lamp();hud();};
const act=on=>{if(on&&dock&&(!target||why(target))){openPod();return;}if(on&&!target)pop('附近沒有生物，用聲納找找看');taking=on;};
addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#res').hidden)opened()?closeAll():endDuet();return;}if(phase!=='play'||opened()||busy||e.ctrlKey||e.metaKey||e.altKey)return;const c=kc(e);if(touch){touch=false;classes();}
  if(duet){const n={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[c];if(n!==undefined&&!e.repeat)sayNote(n);return;}
  if(KMAP[c]){keys.add(KMAP[c]);e.preventDefault();return;}if(e.repeat||e.target.tagName==='BUTTON'&&c==='Enter')return;
  if(c==='KeyE'||c==='Enter')act(true);else if(c==='KeyQ')ping();else if(c==='KeyF')lampSet();else if(c==='KeyR')openPod();else if(c==='KeyG')dex();});
addEventListener('keyup',e=>{const c=kc(e);keys.delete(KMAP[c]);if(c==='KeyE'||c==='Enter')taking=false;});addEventListener('blur',()=>{keys.clear();taking=false;});
const cv=$('#c');cv.addEventListener('pointerenter',()=>{if(lost())grab();});
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;classes();}if(phase!=='play')return;grab();try{cv.setPointerCapture(e.pointerId);}catch(_){}const b=$('#stick').getBoundingClientRect(),c=[b.left+b.width/2,b.top+b.height/2];if(touch&&sid===null&&!duet&&Math.hypot(e.clientX-c[0],e.clientY-c[1])<b.width*.8){sid=e.pointerId;so=c;mv(e);}else drag={x:e.clientX,y:e.clientY,id:e.pointerId};});
function mv(e){let x=(e.clientX-so[0])/50,y=(e.clientY-so[1])/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}stick=[x,-y];$('#stick i').style.transform=`translate(${x*40}px,${y*40}px)`;}
cv.addEventListener('pointermove',e=>{if(e.pointerId===sid)return mv(e);if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;camY-=dx*.006;camP=cl(camP+dy*.005,-1,1.1);camIdle=0;});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(e.pointerId===sid){sid=null;stick=[0,0];$('#stick i').style.transform='';}if(drag&&drag.id===e.pointerId)drag=null;});
cv.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
const press=(q,f,up)=>{const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();sound();try{b.setPointerCapture(e.pointerId);}catch(_){}if(!opened()&&!busy)f();});if(up)for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,up);b.addEventListener('click',e=>{if(e.detail===0&&!opened()&&!busy){f();if(up)setTimeout(up,300);}b.blur();if(!opened())grab();});};
press('#ping',ping);press('#lamp',lampSet);press('#take',()=>act(true),()=>taking=false);press('#up',()=>keys.add('up'),()=>keys.delete('up'));press('#down',()=>keys.add('dn'),()=>keys.delete('dn'));$('#dock').onclick=openPod;
addEventListener('contextmenu',e=>e.preventDefault());

/* ---- 畫面文字 ---- */
let sayT=0;function say(s,t){put('#big',s);$('#big').className='on';sayT=t;}
function pop(s){for(const b of $('#pops').children)if(b.textContent===s)return;const b=el('b',s);$('#pops').append(b);while($('#pops').children.length>2)$('#pops').firstChild.remove();setTimeout(()=>b.remove(),2300);}
const depth=()=>Math.max(0,-P.y*KM);
function hint(){const t=touch,c=UPS.hull.c;
  if(sv.t<1)return['先開潛艇走走看',t?'推左下角的圓圈。':'按 W A S D 或方向鍵。'];
  if(sv.t<2)return['往下潛到 12 公里',t?'按住「下潛」。':'按住 C 下潛，空白鍵上浮。'];
  if(sv.t<3)return['打開聲納聽一聽',(t?'按「聲納」':'按 Q ')+'送出聲音。聲音碰到東西會彈回來。'];
  if(!count())return['採第一個樣本','黃色圈圈是沒看過的生物。靠近牠，按住'+(t?'「採樣」。':' E。')+'冰的底面就有。'];
  if(sv.up.hull===0)return sv.ore<c[0]?[`撿礦石 ${sv.ore} / ${c[0]}`,'海底亮晶晶的藍色礦石可以加強船殼，才能潛到更深的地方。']:['回冰下基地升級船殼','基地在冰的正下方，聲納上是橘色方塊。'];
  if(sv.seen<1)return['找到高原補給站','越過懸崖往下潛，跟著聲納上的橘色方塊走，深度約 58 公里。'];
  if(sv.up.hull===1){const n=left(1);return n>1?[`調查黑暗高原 ${3-n} / 3`,'線索：'+inZone(1).find(s=>!has(s.id)).clue]:sv.ore<c[1]?[`撿礦石 ${sv.ore} / ${c[1]}`,'船殼再加強一次，就能去最深的深谷。小心，有些亮光是陷阱。']:['到補給站再升級一次船殼','下面的水壓更大，現在的船殼撐不住。'];}
  if(sv.seen<2)return['潛進熱泉深谷','歌聲越來越清楚了。往下找深谷補給站，深度約 95 公里。'];
  const n=left(2)-(has('whale')?0:1);if(!has('whale'))return n>0&&G%24<12?[`調查熱泉 ${2-n} / 2`,'線索：'+inZone(2).find(s=>!has(s.id)).clue]:['找出是誰在唱歌','歌聲就在深谷的盡頭。聲納上最大的圓點就是牠。'];
  const m=SPECIES.find(s=>!has(s.id));return m?[`圖鑑 ${count()} / 8`,ZONES[m.zone]+'：'+m.clue]:['圖鑑完成！','你可以自由探險，把潛艇升到最強。'];}
function bar(q,v,m,txt){const e=$(q),k=cl(v/m,0,1);e.querySelector('b').style.width=k*100+'%';e.className=k<.25?'low':'';const t=e.querySelector('em');if(t.textContent!==txt)t.textContent=txt;}
function hud(){if(phase!=='play')return;show('#focus',lost()&&!opened());const[a,b]=hint();put('#misT',a);put('#misH',b);put('#cnt',count()+'/8');const d=depth(),lim=val('hull');put('#dep',`深度 ${Math.round(d)} 公里`);put('#prs',d>lim?'太深了！往上浮':`水壓 ${atm(d)} 大氣壓`);$('#env').className=d>lim?'bad':'';bar('#bO',P.o2,val('o2'),Math.max(0,Math.ceil(P.o2))+' 秒');bar('#bB',P.bat,val('bat'),String(Math.max(0,Math.ceil(P.bat))));bar('#bH',P.hp,100,Math.max(0,Math.ceil(P.hp))+'%');$('#rm').style.top=cl(d/104,0,1)*100+'%';$('#rl').style.top=cl(lim/104,0,1)*100+'%';$('#lamp').className=lampOn?'on':'';put('#lamp',lampOn?'燈 開':'燈 關');$('#ping').disabled=G-pingT<2.6;show('#dock',!!dock&&!duet);if(dock)put('#dock',(touch?'':'R　')+'打開'+dock.n);}

/* ---- 每一格 ---- */
const bump=(nx,ny,nz,d)=>{P.x+=nx*d;P.y+=ny*d;P.z+=nz*d;const v=P.vx*nx+P.vy*ny+P.vz*nz;if(v<0){P.vx-=v*nx*1.25;P.vy-=v*ny*1.25;P.vz-=v*nz*1.25;P.sp*=Math.max(0,1+v*.045);if(v<-7&&G-(warn.b||-9)>1){warn.b=G;SFX.bump();shake=.3;const n=Math.round((-v-6)*1.6);P.hp-=Math.min(8,n);if(P.hp<=0)lose('船殼快撐不住了');}}};
const R=2.5;
function drive(dt){let x=stick[0],y=stick[1],v=0;if(opened()||busy||duet)x=y=0;else{x+=(keys.has('r')?1:0)-(keys.has('l')?1:0);y+=(keys.has('u')?1:0)-(keys.has('d')?1:0);v=(keys.has('up')?1:0)-(keys.has('dn')?1:0);}x=cl(x,-1,1);y=cl(y,-1,1);const top=val('eng');
  P.sp+=((y>0?y*top:y*top*.55)-P.sp)*Math.min(1,dt*(y?1.7:2.1));P.w+=(-x*1.65-P.w)*Math.min(1,dt*5);P.yaw+=P.w*dt;const k=Math.min(1,dt*3.2);P.vx+=(Math.sin(P.yaw)*P.sp-P.vx)*k;P.vz+=(Math.cos(P.yaw)*P.sp-P.vz)*k;P.vy+=(v*top*.72-P.vy)*Math.min(1,dt*2.4);
  P.x+=P.vx*dt;P.y+=P.vy*dt;P.z+=P.vz*dt;P.dist+=Math.hypot(P.vx,P.vz)*dt;
  /* 海底、冰面：用坡度推出去 */
  const f=floorY(P.x,P.z),gx=(floorY(P.x+.8,P.z)-floorY(P.x-.8,P.z))/1.6,gz=(floorY(P.x,P.z+.8)-floorY(P.x,P.z-.8))/1.6,l=Math.hypot(gx,1,gz),h=(P.y-f)/l;if(h<R)bump(-gx/l,1/l,-gz/l,R-h);const top2=iceY(P.x,P.z)-3.1;if(P.y>top2)bump(0,-1,0,P.y-top2);
  for(const s of W.solid){const dx=P.x-s.x,dz=P.z-s.z,m=s.r+R;if(Math.abs(dx)>m||Math.abs(dz)>m||P.y>s.y1+R||P.y<s.y0-R)continue;const d=Math.hypot(dx,dz);if(d>=m||d<.01)continue;const up=s.y1+R-P.y,dn=P.y-s.y0+R,sd=m-d;if(up<sd&&up<2.2)bump(0,1,0,up);else if(dn<sd&&dn<2.2)bump(0,-1,0,dn);else bump(dx/d,0,dz/d,sd);}
  for(const c of mobs){const r=c.id==='whale'?8.5:c.id==='angler'?1.7:c.id==='crab'?1:c.id==='worm'?1.6:0;if(!r)continue;const dx=P.x-c.x,dy=P.y-c.y-c.m.cy,dz=P.z-c.z,d=Math.hypot(dx,dy,dz);if(d<r+R&&d>.01)bump(dx/d,dy/d,dz/d,(r+R-d)*Math.min(1,dt*9));}
  if(Math.abs(P.x)>XM-8||P.z<Z0||P.z>Z1){P.x=cl(P.x,8-XM,XM-8);P.z=cl(P.z,Z0,Z1);if(G-(warn.e||-9)>6){warn.e=G;pop('前面是山壁，往回走吧');}}
  const d=depth();sv.best=Math.max(sv.best,d);
  if(sv.t===0&&P.dist>9){sv.t=1;save();SFX.ore();}if(sv.t===1&&d>12){sv.t=2;save();SFX.ore();}
  /* 氧氣、電力、水壓 */
  const p=nearPod();if(p!==dock){dock=p;if(p&&!docked&&d<=val('hull')+3){SFX.dock();docked=true;if(p.i>sv.seen){sv.seen=p.i;say('抵達'+p.n+'！',3);SFX.new();}else pop('補給中，全部補滿！');sv.pod=p.i;save();}if(!p)docked=false;hud();}
  const over=d>val('hull')+3;if(dock&&!over){P.o2=Math.min(val('o2'),P.o2+val('o2')*dt*.7);P.bat=Math.min(val('bat'),P.bat+val('bat')*dt*.7);P.hp=Math.min(100,P.hp+60*dt);}
  else if(!opened()&&!busy&&!duet){P.o2-=dt;if(lampOn)P.bat-=dt*.5;if(P.bat<=0&&lampOn){lampOn=false;pop('電用完了，燈熄了！回補給站充電');SFX.alarm();}
    if(P.o2<30&&!warn.o){warn.o=1;SFX.alarm();pop('氧氣剩 30 秒，快回補給站！');}if(P.o2>40)warn.o=0;if(P.o2<=0)lose('氧氣用完了');
    if(d>val('hull')){crushT-=dt;P.hp-=dt*(6+(d-val('hull'))*.8);if(crushT<=0){crushT=1.7;SFX.creak();shake=.45;hurtK=.5;pop('水壓太大，船殼撐不住！往上浮');}if(P.hp<=0)lose('船殼快被壓扁了');}
    for(const w of W.vents){const q=Math.hypot(P.x-w.x,P.z-w.z);if(q<4&&P.y>w.top-1&&P.y<w.top+17){P.hp-=dt*13;P.vy+=dt*22;hotT-=dt;if(hotT<=0){hotT=1;hurtK=.8;SFX.creak();pop('熱泉好燙，快離開！');}if(P.hp<=0)lose('船殼過熱');}else if(q<13&&P.y<w.top+4&&P.bat<val('bat')){P.bat=Math.min(val('bat'),P.bat+dt*3);if(!warn.h){warn.h=1;pop('熱泉的熱可以慢慢充電');}}}}
  for(const o of ores){if(!o.on){o.t-=dt;if(o.t<=0)place(o);continue;}const q=Math.hypot(o.x-P.x,(o.y-P.y)*.75,o.z-P.z);if(q<4.7){o.on=false;o.t=70;o.o.visible=false;sv.ore++;sv.got++;save();SFX.ore();burst(o.x,o.y,o.z,['#8ff5ff','#ffffff'],9,5,.3);pop('礦石 +1，共 '+sv.ore+' 顆');hud();}}}
const inBeam=c=>{if(!lampOn||phase!=='play')return 0;const dx=c.x-P.x,dy=c.y-P.y,dz=c.z-P.z,d=Math.hypot(dx,dy,dz),a=(dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw)-dy*.05)/(d||1);return smooth(.8,.93,a)*smooth(62,40,d);};E.cone=inBeam;
let camSnap=true;const cp=new T.Vector3(),look=new T.Vector3();
function step(dt){G+=dt;TIME.value=G;if(phase==='play')drive(dt);Object.assign(E,{x:P.x,y:P.y,z:P.z,yaw:P.yaw,sp:P.sp,vy:P.vy,lamp:lampOn&&phase==='play',t:G});
  while(dq.length&&dq[0][0]<=G){const f=dq.shift()[1];if(duet)f();}
  const ti=phase==='title',o=sub.o;o.position.set(P.x,P.y+Math.sin(G*1.1)*.1,P.z);o.rotation.set(0,ti?2.62+Math.sin(G*.25)*.12:P.yaw,0);sub.q.rotation.x+=(cl(-P.vy*.028+P.sp*.007,-.32,.32)-sub.q.rotation.x)*Math.min(1,dt*4);sub.q.rotation.z+=(P.w*.17-sub.q.rotation.z)*Math.min(1,dt*4);for(const p of sub.props)p.rotation.z+=dt*(3+Math.abs(P.sp)*2.4+Math.abs(P.vy));
  const wa=water(cam.position.y),dark=1-smooth(.2,1.2,wa.l),L=lampOn?1:0;sub.lk=(sub.lk??1)+(L-(sub.lk??1))*Math.min(1,dt*10);sub.sp.intensity=sub.lk*(45+dark*70);for(const h of sub.hal)h.userData.k=sub.lk;sub.fill.position.set(0,ti?3:4.6,ti?7:-5);BEAMM.uniforms.k.value=sub.lk*(.06+.13*dark);for(const b of sub.beams)b.visible=sub.lk>.05;
  for(const c of mobs){const far=Math.hypot(c.x-P.x,c.y-P.y,c.z-P.z);c.m.o.visible=far<(c.id==='whale'?190:135);if(far<140||c.id==='whale')TICK[c.id](c,dt);c.m.o.position.set(c.x+(c.lx||0)*Math.sin(c.yaw),c.y,c.z+(c.lx||0)*Math.cos(c.yaw));if(!['fish','ice'].includes(c.id))c.m.o.rotation.y=c.yaw;}
  for(const q of ores)if(q.on){const n=Math.hypot(q.x-P.x,q.y-P.y,q.z-P.z);q.h.userData.k=.22+.3*smooth(30,8,n)+inBeam(q)*(.6+.3*Math.sin(G*5+q.x));}
  /* 兩盞會搬家的燈：最近的補給站和最近的煙囪 */
  {let b=W.pods[0],d=1e9;for(const p of W.pods){const q=Math.hypot(p.x-P.x,p.y-P.y,p.z-P.z);if(q<d){d=q;b=p;}}podL.position.set(b.x,b.i?b.y+1.4:-10.5,b.z);podL.intensity=b.i?70:38;let v=W.vents[0];d=1e9;for(const p of W.vents){const q=Math.hypot(p.x-P.x,p.z-P.z);if(q<d){d=q;v=p;}}ventL.position.set(v.x,v.top+2,v.z);ventL.intensity=85;}
  tickSonar(dt);tickBits(dt);bubT-=dt*(1+Math.abs(P.sp)*.35+Math.abs(P.vy)*.2);if(bubT<0&&phase==='play'){bubT=1.1;const s=Math.random()<.5?-1:1,a=P.yaw;burst(P.x-Math.sin(a)*2.9+Math.cos(a)*1.35*s,P.y,P.z-Math.cos(a)*2.9-Math.sin(a)*1.35*s,['#d8f6ff'],2,1.2);}
  if(sayT>0){sayT-=dt;if(sayT<=0)$('#big').className='';}hurtK=Math.max(0,hurtK-dt*1.3);shake=Math.max(0,shake-dt);$('#hurt').style.opacity=hurtK*.8;
  camera(dt);const w=water(cam.position.y);scene.fog.color.copy(w.c);scene.background.copy(w.c);scene.fog.far=w.f;scene.fog.near=w.f*.1;hemi.intensity=w.l*1.35;topL.intensity=w.l*w.l*.75;
  const u=snow.material.uniforms;u.c.value.copy(cam.position);u.lp.value.copy(o.position);u.ld.value.set(Math.sin(o.rotation.y),-.06,Math.cos(o.rotation.y));u.lk.value=sub.lk;u.am.value=.25+w.l*.45;
  if(hum&&AC){const v=muted||phase!=='play'||document.hidden?0:.02+Math.abs(P.sp)*.0032;hum.g.gain.setTargetAtTime(v,AC.currentTime,.15);hum.o.frequency.setTargetAtTime(44+Math.abs(P.sp)*2.2+Math.abs(P.vy),AC.currentTime,.2);}
  sample(dt);tickHalos();}
function camera(dt){const port=innerHeight>innerWidth,set=f=>{if(Math.abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix();}};
  if(phase==='title'){const w=innerWidth,h=innerHeight;cam.position.set(P.x+2.6,P.y+1.1,P.z-(port?12.5:9.2));cam.lookAt(P.x,P.y+(port?1:1.3),P.z);set(port?62:56);if(port)cam.setViewOffset(w,h,0,h*.13,w,h);else cam.setViewOffset(w,h,-w*.18,0,w,h);camSnap=true;return;}
  if(cam.view&&cam.view.enabled)cam.clearViewOffset();set(port?68:60);camIdle+=dt;if(camIdle>1.8&&Math.abs(P.sp)>1.5&&!drag){camY*=Math.exp(-dt*1.8);camP*=Math.exp(-dt*1.8);}
  let a=P.yaw+camY,D=port?16:14.5,tx=P.x,ty=P.y,tz=P.z,el=.34+camP*.9+cl(P.vy*.022,-.25,.22);
  /* 貼近冰面時鏡頭放低 */{const g=smooth(3,20,iceY(P.x,P.z)-P.y);el=el*g-.12*(1-g);}
  if(duet){const c=duet.c,b=Math.atan2(c.x-P.x,c.z-P.z);a=b+.32;D=15;el=.12;tx=P.x+(c.x-P.x)*.6;ty=P.y+(c.y-P.y)*.6-3;tz=P.z+(c.z-P.z)*.6;}
  cp.set(P.x-Math.sin(a)*D*Math.cos(el),P.y+D*Math.sin(el),P.z-Math.cos(a)*D*Math.cos(el));
  /* 鏡頭不要鑽進石頭或冰裡 */
  let k=1;for(let i=3;i<=10;i++){const t=i/10,x=P.x+(cp.x-P.x)*t,y=P.y+(cp.y-P.y)*t,z=P.z+(cp.z-P.z)*t;if(y<floorY(x,z)+1||y>iceY(x,z)-1||W.solid.some(s=>s.r>1.4&&y>s.y0-.6&&y<s.y1+.6&&Math.hypot(x-s.x,z-s.z)<s.r+.7)){k=Math.max(.32,t-.12);break;}}
  camK+=((k<camK?k:Math.min(k,camK+dt*.8))-camK)*Math.min(1,dt*14);if(camSnap)camK=k;cp.set(P.x+(cp.x-P.x)*camK,P.y+(cp.y-P.y)*camK,P.z+(cp.z-P.z)*camK);const s=camSnap?1:1-Math.exp(-dt*(drag?16:6.5));cam.position.lerp(cp,s);cp.set(tx+(duet?0:Math.sin(a)*4.5),ty+(duet?0:1.9-camP*1.5),tz+(duet?0:Math.cos(a)*4.5));look.lerp(cp,camSnap?1:1-Math.exp(-dt*9));camSnap=false;
  if(shake>0){cam.position.x+=(Math.random()-.5)*shake*.7;cam.position.y+=(Math.random()-.5)*shake*.7;}cam.lookAt(look);}
let camK=1;
function size(){R3.setPixelRatio(pr);R3.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();snow.material.uniforms.h.value=innerHeight*pr;}
let slow=0,hudT=0;function frame(dt){step(dt);hudT-=dt;if(hudT<0){hudT=.2;hud();}if(phase==='play')drawScope();R3.render(scene,cam);}
function loop(t){if(!run)return;requestAnimationFrame(loop);const d=(t-last)/1000;last=t;if(document.hidden||d<=0)return;/* 萬一出錯也不要整個畫面停住 */
  try{frame(Math.min(.05,d));}catch(e){console.error(e);}
  /* 畫面太慢就自動降低解析度 */
  slow=d>.034?slow+1:Math.max(0,slow-.5);if(slow>50){slow=0;if(pr>.65){pr*=.8;size();}}}
try{initView($('#c'));pr=Math.min(devicePixelRatio||1,1.75);newSub();populate();size();spawn(0,1);addEventListener('resize',size);muteT();titleUI();setPhase('title');requestAnimationFrame(t=>{last=t;loop(t);});}catch(e){show('#nogl',true);show('#title',false);console.error(e);}
