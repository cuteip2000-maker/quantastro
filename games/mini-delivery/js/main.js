/* 流程、駕駛、鏡頭、送達動畫 */
const mem={get(k){try{return localStorage.getItem('minidel-'+k);}catch(e){return null;}},set(k,v){try{localStorage.setItem('minidel-'+k,v);}catch(e){}}};
const touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const W={lamp:null};let R,S,cam,post,hi=mem.get('q')?mem.get('q')==='1':!touch,car,man,sun,fill,mode='load',run=true,tm=0,scale=1;
const me={x:0,z:0,y:0,a:0,v:0,vy:0,air:0,pit:0,rol:0,st:0,sp:0,b:1,bs:0,bob:0,bv:0,t:0,go:0},key={},joy={on:0,x:0,y:0,id:null};
const cs=(h)=>new T.Color(h);

/* ---------- 光線：一路從金黃走到傍晚 ---------- */
let DAY;const PRE={},preset=l=>PRE[l.id]||(PRE[l.id]=Object.fromEntries(Object.entries(l.sky).map(([k,v])=>[k,typeof v[0]==='string'?v.map(cs):v])));let dusk=-1;
function light(k){if(Math.abs(k-dusk)<.004)return;dusk=k;const L=(a,o)=>o.copy(a[0]).lerp(a[1],k);L(DAY.fa,U.fa.value);L(DAY.fb,U.fb.value);U.fa.value.multiplyScalar(mix(1.15,.85,k));U.fb.value.multiplyScalar(mix(1.4,1.2,k));L(DAY.top,U.top.value);L(DAY.sun,U.sunC.value);U.sunC.value.multiplyScalar(mix(...DAY.sk,k));sun.color.copy(DAY.sun[0]).lerp(DAY.sun[1],k);sun.intensity=mix(...DAY.si,k);fill.intensity=mix(...DAY.fill,k);
  const e=mix(...DAY.env,k);for(const m of MATS)if('envMapIntensity'in m){m.userData.e??=m.envMapIntensity;m.envMapIntensity=m.userData.e*e;}}
function envMap(){const s=new T.Scene(),k=sky();light(0);s.add(k);const g=new T.Mesh(new T.CircleGeometry(200,32),new T.MeshBasicMaterial({color:LV.night?'#0d0c14':'#8a4426'}));g.rotation.x=-PI/2;g.position.y=-12;s.add(g);W.env&&W.env.dispose();const p=new T.PMREMGenerator(R);W.env=p.fromScene(s,.03,.1,500);S.environment=W.env.texture;p.dispose();}

/* ---------- 揚沙 ---------- */
const DN=touch?160:320,du={i:0,p:new Float32Array(DN*3),k:new Float32Array(DN*2),v:Array.from({length:DN},()=>({l:0,L:1,x:0,y:0,z:0,s:1}))};
function dustInit(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(du.p,3));g.setAttribute('k',new T.BufferAttribute(du.k,2));du.m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,ph:{value:700}},vertexShader:'attribute vec2 k;varying vec3 vWP;varying vec3 vWN;varying float vA;uniform float ph;void main(){vWN=vec3(0.);vWP=position;vA=k.y;vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=k.y<=0.?0.:min(k.x*ph/max(-q.z,.3),260.);}',
    fragmentShader:GL+'varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=(1.-r);a*=a*(.65+.7*n3(vec3(p*2.2,vWP.x+vWP.z)));vec3 d=normalize(vWP-cameraPosition);vec3 c=vec3(.42,.2,.11)*.75*mix(1.,.13,night)+sunC*(.12+.55*pow(max(dot(d,SUN),0.),5.));gl_FragColor=vec4(fogit(c,vWP),a*vA);}'});
  du.o=new T.Points(g,du.m);du.o.frustumCulled=false;du.o.renderOrder=5;S.add(du.o);
  const n=touch?90:220,q=new Float32Array(n*3),r=rng(9);for(let i=0;i<n*3;i++)q[i]=r();const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(q,3));du.mm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...U,ph:du.m.uniforms.ph,c:{value:new T.Vector3()},wx:{value:0}},vertexShader:'uniform vec3 c;uniform float time,ph,wx;varying float a;void main(){vec3 b=vec3(16.,5.,18.);vec3 p=position*b+vec3(wx,sin(time*.4+position.x*40.)*.25,time*.12);p=mod(p-c,b)+c-b*vec3(.5,.12,.85);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float d=-q.z;a=smoothstep(.6,2.,d)*(1.-smoothstep(9.,15.,d));gl_PointSize=(.016+.02*position.y)*ph/max(d,.4);}',fragmentShader:'uniform vec3 sunC;varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(sunC*.8*max(1.-dot(p,p),0.)*a,1.);}'});const o=new T.Points(mg,du.mm);o.frustumCulled=false;o.renderOrder=6;S.add(o);}
function puff(x,y,z,vx,vy,vz,s,l,al){const i=du.i=(du.i+1)%DN,q=du.v[i];du.p.set([x,y,z],i*3);Object.assign(q,{l,L:l,x:vx,y:vy,z:vz,s,a:al});}
function dustStep(dt){for(let i=0;i<DN;i++){const q=du.v[i];if(q.l<=0){du.k[i*2+1]=0;continue;}q.l-=dt;const t=1-q.l/q.L,d=Math.exp(-dt*1.9);q.x*=d;q.y=q.y*d-dt*.12;q.z*=d;du.p[i*3]+=(q.x+.12+gust*3.2)*dt;du.p[i*3+1]+=q.y*dt;du.p[i*3+2]+=q.z*dt;du.k[i*2]=q.s*(.35+t*1.5);du.k[i*2+1]=q.a*Math.min(1,t*9)*(1-t)**1.3;}
  du.o.geometry.attributes.position.needsUpdate=du.o.geometry.attributes.k.needsUpdate=true;}

/* ---------- 聲音 ---------- */
let AC,snd={},muted=mem.get('m')==='1';
function audio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();snd.out=AC.createGain();snd.out.gain.value=muted?0:.8;snd.out.connect(AC.destination);
  const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='triangle';f.type='lowpass';f.frequency.value=320;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g).connect(snd.out);o.start();o2.start();
  const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.86+(Math.random()*2-1)*.14;d[i]=l*2.2;}const n=AC.createBufferSource(),nf=AC.createBiquadFilter(),ng=AC.createGain();n.buffer=b;n.loop=true;nf.type='bandpass';nf.frequency.value=900;nf.Q.value=.6;ng.gain.value=0;n.connect(nf).connect(ng).connect(snd.out);n.start();Object.assign(snd,{o,o2,f,g,ng,nf});}catch(e){AC=null;}}
function note(f,t=0,l=.5,v=.16,ty='sine'){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+t;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.012);g.gain.exponentialRampToValueAtTime(.0008,n+l);o.connect(g).connect(snd.out);o.start(n);o.stop(n+l+.05);}
function hum(){if(!AC)return;const n=AC.currentTime,v=Math.abs(me.sp),on=mode==='drive'||mode==='park';snd.o.frequency.setTargetAtTime(48+v*11+me.bs*16,n,.06);snd.o2.frequency.setTargetAtTime(97+v*22,n,.06);snd.f.frequency.setTargetAtTime(240+v*60,n,.1);snd.g.gain.setTargetAtTime(on?.05+Math.min(v,6)*.012:0,n,.12);snd.ng.gain.setTargetAtTime(on&&!me.air?Math.min(v*.05,.34):0,n,.06);snd.nf.frequency.setTargetAtTime(onIce(me.x,me.z)?2600:700+v*70,n,.08);}

/* ---------- 建場景 ---------- */
function init(){const c=$('#c');R=new T.WebGLRenderer({canvas:c,antialias:false,powerPreference:'high-performance'});R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.info.autoReset=false;
  S=new T.Scene();cam=new T.PerspectiveCamera(42,1,.12,420);post=makePost(R);trailInit(R);S.add(sky());
  sun=new T.DirectionalLight('#fff',5);sun.castShadow=true;const s=hi?2048:1024;sun.shadow.mapSize.set(s,s);Object.assign(sun.shadow.camera,{left:-15,right:15,top:14,bottom:-10,near:1,far:75});sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;sun.shadow.radius=2.5;S.add(sun,sun.target);
  fill=new T.DirectionalLight('#b8c2ff',.7);fill.position.set(.5,.75,1);S.add(fill);
  mats();W.lamp=glow('#ffc060',1.6);W.win=glow('#ffc873',2.2);W.jarL=glow('#ffc26a',5);W.night=glow('#ffd08a',4);W.inside=glow('#ffb04a');W.porch=glow('#ffd28a');W.bulb=glow('#ffc765');W.eye=glow('#9ff2ff',2.4);
  car=rover();S.add(car);for(const m of W.carM)m.userData.gy={value:0};dustInit();confInit();buildWorld(cur);size();}
let WG=null,cur=0,pals=[];
function buildWorld(i){cur=i;if(WG){S.remove(WG);const keep=new Set(Object.values(ONCE));WG.traverse(o=>{if(o.isMesh){o.isInstancedMesh&&o.dispose();keep.has(o.geometry)||o.geometry.dispose();}});}
  setLevel(LEVELS[i]);JA.length=LIT.length=0;DAY=preset(LV);U.frost.value=LV.frost||0;U.night.value=LV.night||0;U.pool.value=LV.night?2.6:.35;U.fogK.value=LV.fog||1;W.lamp.emissiveIntensity=LV.night?4.5:1.6;W.spot.intensity=LV.night?150:0;W.win.emissiveIntensity=LV.night?3.2:2.2;
  WG=new T.Group();WG.add(house(),lights(),props(),base());WG.add(rocks(hi));WG.add(ground(hi),ice());man=folk();WG.add(man);pals=[];
  if(LV.id==='cake')[['tomato',PM.red,-1.75,1.0],['ice',PM.yellow,1.95,1.5],['part',PM.pink,-2.4,.3],['lamp',PM.orange,2.6,.75]].forEach(([h,k,x,z],n)=>{const q=folk(h,k),p=hw(x,0,W.DZ+z);q.visible=true;q.position.set(p.x,height(p.x,p.z)+.02,p.z);q.rotation.y=HOUSE.yaw-.25-x*.12;q.userData.y=q.position.y;q.userData.n=n;AOS.push([p.x,p.z,.5,.9]);WG.add(q);pals.push(q);});
  if(ONCE.snow)(ONCE.snow.userData.gy||={value:0}).value=height(HOUSE.x,HOUSE.z);S.add(WG);loadCargo();dusk=-1;envMap();dusk=-1;light(0);reset();}
/* 彩帶 */
const CN=touch?90:180,conf=[];let confM;function confInit(){const m=patch(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.6}),{light:'outgoingLight+=diffuseColor.rgb*.35;'});confM=new T.InstancedMesh(new T.PlaneGeometry(.09,.055),m,CN);const k=['#ff5a4a','#ffd24a','#35c2b5','#ff9ab8','#5a8fe0','#fff3dc'].map(cs);for(let i=0;i<CN;i++){confM.setColorAt(i,k[i%6]);conf.push({p:new T.Vector3(),v:new T.Vector3(),r:i,w:3+i%7});}confM.visible=false;confM.frustumCulled=false;S.add(confM);}
function confGo(){confM.visible=true;conf.forEach((q,i)=>{const s=i%2?1:-1,p=hw(s*1.5,1.2,W.DZ+.9);q.p.copy(p);q.v.set((Math.random()-.5)*3.2+s*.5,4+Math.random()*3.4,(Math.random()-.3)*3);});for(let i=0;i<5;i++)note([784,988,1175,1319,1568][i],.1*i,.5,.12,'triangle');}
function confStep(dt){if(!confM.visible)return;conf.forEach((q,i)=>{const g=height(q.p.x,q.p.z)+.03;if(q.p.y>g||q.v.y>0){q.v.y-=4.2*dt;const d=Math.exp(-dt*1.5);q.v.multiplyScalar(d);if(q.v.y<-.9)q.v.y=-.9;q.p.addScaledVector(q.v,dt);q.r+=dt*q.w;_o.rotation.set(q.r,q.r*.7,0);}else{q.p.y=g;_o.rotation.set(-PI/2,q.r,0);}_o.position.copy(q.p);_o.scale.setScalar(1);_o.updateMatrix();confM.setMatrixAt(i,_o.matrix);});confM.instanceMatrix.needsUpdate=true;}
/* 金螺帽、氣球 */
let gust=0;function scenery(dt){for(const j of JA){if(j.k==='sway'){j.o.rotation.z=Math.sin(tm*1.1+j.p)*.07;j.o.rotation.x=Math.sin(tm*.9+j.p*2)*.05;}else if(j.on){j.o.rotation.set(.35,tm*2.2+j.i,0);j.o.position.y=j.y+Math.sin(tm*2.6+j.i)*.06;
    if(mode==='drive'&&Math.hypot(me.x-j.x,me.z-j.z)<1.0&&Math.abs(me.y+.4-j.y)<1.3){j.on=0;j.t=0;me.got|=1<<j.i;nutUI();[988,1319].forEach((f,k)=>note(f,k*.08,.45,.16));}}
    else if(j.t<.5){j.t+=dt;const k=j.t/.5;j.o.position.y=j.y+k*1.2;j.o.rotation.y+=dt*18;j.o.scale.setScalar(.36*(1-k*k));if(k>=1)j.o.visible=false;}}
  const g=LV.wind&&mode!=='load'?smooth(-.1,.9,Math.sin(tm*.85)+.35*Math.sin(tm*2.1+1)):0;gust=mix(gust,g*(LV.wind||0),Math.min(1,dt*3));du.mm.uniforms.wx.value+=dt*(.35+gust*6);
  if(LV.wind){me.sw=(me.sw||0)+dt*(2+gust*(hi?16:8));while(me.sw>1){me.sw--;const z=me.z-9+Math.random()*13,x=cam.position.x-6+Math.random()*6;puff(x,height(x,z)+.15+Math.random()*.9,z,1.5+gust*3,.1,0,.9+Math.random()*1.1,1.6+Math.random(),.10+.1*gust);}}
  confStep(dt);for(const p of pals){const t=tm*5+p.userData.n*1.7,j=mode==='end'||fin.on&&fin.t-fin.T>2.4?1:0;p.position.y=p.userData.y+Math.max(0,Math.sin(t))*.16*j;const[a,b]=p.userData.arms;a.rotation.z=j?-2.4-Math.sin(t*2)*.3:-.12;b.rotation.z=j?2.4+Math.sin(t*2+1)*.3:.12;}}
function reset(){Object.assign(me,{x:cx(1.5),z:-1.5,a:0,v:0,sp:0,lat:0,vy:0,air:0,pit:0,rol:0,st:0,b:1,bs:0,bob:0,bv:0,t:0,hit:0,ph:0,un:0,ut:0,ux:0,uz:0,got:0,cs:1});for(const j of JA)if(j.k==='nut'){j.on=1;j.o.visible=true;j.o.scale.setScalar(.36);}confM.visible=false;nutUI();me.y=solid(me.x,me.z);trailReset(R,AOS);for(let i=0;i<du.v.length;i++)du.v[i].l=0;
  W.door.rotation.y=0;W.pl.intensity=0;for(const w of W.wins){w.m.emissiveIntensity=0;w.m.color.setRGB(...w.a);}for(const m of[W.inside,W.porch,W.bulb])m.emissiveIntensity=0;man.visible=false;man.userData.arms.forEach(a=>a.rotation.set(0,0,0));car.userData.tm.forEach((t,i)=>{t.parent!==car.userData.B&&car.userData.B.add(t);t.position.set(...SLOT[i]);t.rotation.set(0,0,0);t.scale.setScalar(1);});fin.on=0;lastT=null;}
function size(){const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio||1,hi?1.75:1.3)*scale;R.setPixelRatio(p);R.setSize(w,h,false);cam.aspect=w/h;const q=R.getDrawingBufferSize(new T.Vector2());post.size(q.x,q.y,hi);du.m.uniforms.ph.value=q.y*1.25;}

/* ---------- 駕駛 ---------- */
let lastT=null;
function input(){let t=0,s=0;if(key.ArrowUp||key.KeyW)t++;if(key.ArrowDown||key.KeyS)t--;if(key.ArrowLeft||key.KeyA)s--;if(key.ArrowRight||key.KeyD)s++;if(joy.on){t=joy.y>.55?-1:1;s=clp(joy.x,-1,1);}return{t,s,b:key.Space||key.ShiftLeft||joy.b};}
let bot=null;
function drive(dt){let i=bot?bot():input();
  /* 卡住超過一秒就自己倒車、把車頭轉回路上 */
  if(i.t>0&&me.un<=0){me.ut+=dt;if(me.ut>1.1){if(Math.hypot(me.x-me.ux,me.z-me.uz)<.6)me.un=.9;me.ut=0;me.ux=me.x;me.uz=me.z;}}else if(i.t<=0)me.ut=0,me.ux=me.x,me.uz=me.z;
  if(me.un>0){me.un-=dt;i={t:-1,s:0,b:0};const s=clp(-me.z+2.5,0,LEN),e=((Math.atan2(-(cx(s)-me.x),2.5)-me.a+PI)%(2*PI)+2*PI)%(2*PI)-PI;me.a+=clp(e*3,-1,1)*2.2*dt;}
  const ice=onIce(me.x,me.z)&&!me.air,s=-me.z;me.t+=me.go?dt:0;if(i.t)me.go=1;
  me.st+=(i.s-me.st)*Math.min(1,dt*7);const bo=i.b&&me.b>.02&&i.t>0;me.bs+=((bo?1:0)-me.bs)*Math.min(1,dt*6);me.b=clp(me.b+(bo?-dt*.42:dt*.16));
  const rough=smooth(2.2,4.6,Math.abs(me.x-cx(clp(s,0,LEN)))),max=mix(5.6,8.4,me.bs)*(1-rough*.45),f=[-Math.sin(me.a),-Math.cos(me.a)];
  if(!me.air){const acc=i.t>0?(max-me.sp)*mix(1.5,2.6,me.bs):i.t<0?(me.sp>.2?-9:(-2.4-me.sp)*2.5):-me.sp*1.1;me.sp+=acc*dt*(ice?.55:1);
    const g=(solid(me.x+f[0]*.4,me.z+f[1]*.4)-solid(me.x-f[0]*.4,me.z-f[1]*.4))/.8;me.sp-=clp(g,-.8,.8)*3.2*dt;
    const w=-me.st*2.35*clp(me.sp/2.6,-1,1)/(1+Math.max(0,Math.abs(me.sp)-4)*.13);me.a+=w*dt;
    /* 幫忙扶一下方向盤：放開時慢慢對準路；快開出路外時往回帶 */
    if(me.sp>.8){const S1=clp(s+3,0,LEN),aim=Math.atan2(-(cx(S1)-me.x),3),e=((aim-me.a+PI)%(2*PI)+2*PI)%(2*PI)-PI,out=(me.x-cx(clp(s,0,LEN)))*e>0;if(Math.abs(e)<1.7)me.a+=clp(e*2,-1,1)*dt*((1-Math.min(1,Math.abs(i.s)*2.5))*.75+(out?rough*1.5:0));}me.lat+=-w*me.sp*dt*(ice?.95:.5);me.lat*=Math.exp(-dt*(ice?1.3:7));}
  const r=[Math.cos(me.a),-Math.sin(me.a)];let vx=f[0]*me.sp+r[0]*me.lat,vz=f[1]*me.sp+r[1]*me.lat;me.x+=(vx+(s>3&&s<LEN-6?gust*1.15:0))*dt;me.z+=vz*dt;
  if(LV.id==='ice'&&me.go){me.cs=Math.max(.6,1-me.t*.0095);for(const t of car.userData.tm)t.scale.setScalar(me.cs);}
  /* 路外的坡越爬越慢，會被推回來 */
  const c=cx(clp(-me.z,0,LEN)),d=me.x-c;if(Math.abs(d)>3.5)me.x-=(d-Math.sign(d)*3.5)*Math.min(1,dt*5);if(me.z>2.5){me.z=2.5;me.sp*=.8;}if(me.z<-LEN-2)me.z=-LEN-2;
  for(const[hx,hz,hr]of HITS){const X=me.x-hx,Z=me.z-hz,l=Math.hypot(X,Z),q=hr+.52;if(l<q&&l>1e-3){me.x+=X/l*(q-l);me.z+=Z/l*(q-l);const n=(f[0]*X+f[1]*Z)/l*Math.sign(me.sp||1);if(n<-.3&&me.hit<=0){const k=Math.abs(me.sp);me.sp*=-.25;me.bv+=k*.12;me.hit=.4;if(k>1.5)note(90,0,.18,.3,'triangle');}else if(n<0)me.sp*=1-dt*2;if(n<-.15&&me.sp>-.3){const sd=(f[0]*Z-f[1]*X)>0?-1:1;me.a+=sd*dt*2.6;}}}
  me.hit-=dt;body(dt);if(Math.hypot(me.x-PARK.x,me.z-PARK.z)<2.6||me.z<-LEN+.6)park();}
/* 車身貼地、避震、輪胎、痕跡、揚沙 */
function body(dt){const f=[-Math.sin(me.a),-Math.cos(me.a)],r=[Math.cos(me.a),-Math.sin(me.a)],wh=car.userData.wh;let g=0,fr=0,bk=0,L=0,Rr=0;
  for(const w of wh){w.wx=me.x+r[0]*w.x-f[0]*w.z;w.wz2=me.z+r[1]*w.x-f[1]*w.z;w.h=solid(w.wx,w.wz2);g+=w.h/6;if(w.z<0)fr+=w.h/2;if(w.z>0)bk+=w.h/2;w.x<0?L+=w.h/3:Rr+=w.h/3;}
  const was=me.y;if(me.air){me.vy-=7.4*dt;me.y+=me.vy*dt;me.airT+=dt;if(me.y<=g){me.y=g;me.air=0;me.bv-=Math.min(2.4,-me.vy*.55);if(me.airT>.25){for(let i=0;i<16;i++){const a=Math.random()*6.28;puff(me.x+Math.cos(a)*.4,me.y+.08,me.z+Math.sin(a)*.5,Math.cos(a)*1.5,.5,Math.sin(a)*1.5,.55,1.1,.5);}note(70,0,.22,.4,'triangle');}}}
  else{const slope=me.gv||0,nv=(g-was)/Math.max(dt,1e-3);if(g<was-.05&&nv<slope-3.2&&Math.abs(me.sp)>2.5){me.air=1;me.airT=0;me.vy=clp(slope,-.5,2.6);me.y+=me.vy*dt;}else{me.y+=(g-was)*Math.min(1,dt*(g>was?26:20));me.gv=mix(me.gv||0,(me.y-was)/Math.max(dt,1e-3),Math.min(1,dt*18));}}
  const tp=me.air?clp(me.vy*.09,-.3,.3):Math.atan2(fr-bk,1.04),tr=me.air?me.rol*.98:Math.atan2(Rr-L,.86);me.pit+=(tp-me.pit)*Math.min(1,dt*(me.air?3:12));me.rol+=(tr-me.rol)*Math.min(1,dt*12);
  me.bv+=(-me.bob*190-me.bv*11)*dt;if(!me.air)me.bv+=clp((g-(me.lg??g))/Math.max(dt,.001),-3,3)*dt*9;me.lg=g;me.bob=clp(me.bob+me.bv*dt,-.11,.13);
  car.position.set(me.x,me.y,me.z);car.rotation.set(me.pit,me.a,me.rol,'YXZ');const B=car.userData.B;B.position.y=me.bob;B.rotation.set(me.bob*.5+(me.dv||0)*.012,0,-me.st*clp(me.sp/6,-1,1)*.06);
  const acc=(me.sp-(me.ls||0))/Math.max(dt,.001);me.ls=me.sp;me.dv=mix(me.dv||0,clp(acc,-9,9),Math.min(1,dt*6));
  const cy=Math.cos(me.pit);for(const w of wh){const plane=me.y+(-w.z*Math.sin(me.pit)+w.x*Math.sin(me.rol))*cy;w.y=clp(me.air?-.09:w.h-plane,-.1,.12);w.p.position.y+=(CAR.r+w.y-w.p.position.y)*Math.min(1,dt*22);w.p.rotation.y=w.z<0?-me.st*.42:w.z>0?me.st*.2:0;w.q.rotation.x-=me.sp*dt/CAR.r;}
  car.userData.K.rotation.z+=dt*(.5+Math.abs(me.sp)*.9+me.bs*7);car.userData.F.rotation.set(-me.dv*.02+Math.sin(tm*9)*.03*Math.min(1,Math.abs(me.sp)),0,Math.sin(tm*7)*.03-gust*.28);car.userData.fl.rotation.y=-PI/2+Math.sin(tm*8)*.25;
  car.userData.tm.forEach((t,i)=>{if(t.parent===B)t.position.y=1.075+Math.max(0,-me.bob*.55+Math.sin(tm*21+i*2)*.006*Math.abs(me.sp));});
  for(const m of W.carM)m.userData.gy.value=me.y+.05;W.tail.emissiveIntensity=me.dv<-2.5?5:1.1;
  /* 痕跡：用一小段一小段的長方形連起來 */
  if(!me.air){const ms=[];const P=wh.map(w=>[w.wx,w.wz2]);if(lastT){const l0=Math.hypot(P[4][0]-lastT[4][0],P[4][1]-lastT[4][1]);if(l0>.05){[0,1,4,5].forEach((k,n)=>{const[a,b]=lastT[k],[x,z]=P[k],l=Math.hypot(x-a,z-b),m=TR.tire[n];m.position.set((a+x)/2-TR.x0,-(TR.z0-(b+z)/2),0);m.scale.set(.2,l*1.25+.03,1);m.rotation.z=Math.atan2(-(x-a),z-b);const on=onIce(x,z);m.material.uniforms.k.value=on?.0:.92;ms.push(m);});trailDraw(R,ms);lastT=P;}}else lastT=P;}else lastT=null;
  /* 揚沙：越快越多 */
  const v=Math.abs(me.sp);if(!me.air&&v>1.2&&!onIce(me.x,me.z)&&!rampAt(-me.z)){me.ph+=dt*v*(hi?8:4)*(1+me.bs*.8);while(me.ph>1){me.ph--;const w=wh[4+(Math.random()<.5?0:1)];puff(w.wx+(Math.random()-.5)*.12,w.h+.06,w.wz2,-f[0]*v*.28+(Math.random()-.5)*.6,.35+Math.random()*.5*v*.16,-f[1]*v*.28+(Math.random()-.5)*.6,.34+Math.random()*.4+v*.04,.8+Math.random()*.9,.09+v*.016);}}}

/* ---------- 送達 ---------- */
const fin={on:0,t:0};
function park(){mode='park';key.Space=0;joy.on=0;joy.b=0;let a=me.a-PARK.a;a=((a+PI)%(2*PI)+2*PI)%(2*PI)-PI;const f=[-Math.sin(me.a),-Math.cos(me.a)],d=Math.hypot(PARK.x-me.x,PARK.z-me.z);Object.assign(fin,{on:1,t:0,x:me.x,z:me.z,a:PARK.a+a,A:a,v:clp(me.sp,1,6),fx:f[0],fz:f[1],T:clp(d/Math.max(1.6,me.sp*.55),1.1,1.8),time:me.t,c0:cam.position.clone(),l0:look.clone(),fov0:cam.fov,o:0,d:0,n:0,cf:0,k0:undefined});tip('');$('#boost').hidden=true;$('#dist').hidden=$('#nuts').hidden=true;}
const ez=t=>t*t*(3-2*t),back=t=>1+2.2*(t-1)**3+1.2*(t-1)**2;
function parking(dt){const q=fin;q.t+=dt;const t=q.t;if(t<q.T+.5){const k=clp(t/q.T),h1=((k-2)*k+1)*k,e=ez(k),ox=me.x,oz=me.z;me.x=mix(q.x,PARK.x,e)+h1*q.fx*q.v*q.T;me.z=mix(q.z,PARK.z,e)+h1*q.fz*q.v*q.T;me.a=PARK.a+q.A*(1-e);const f=[-Math.sin(me.a),-Math.cos(me.a)];me.sp=((me.x-ox)*f[0]+(me.z-oz)*f[1])/Math.max(dt,1e-3);me.st*=1-Math.min(1,dt*5);body(dt);}else{me.sp=0;body(dt);}
  const D=t-q.T,B=car.userData.B,y0=.2;
  /* 三顆番茄跳到門口石板 */
  car.userData.tm.forEach((m,i)=>{const k=clp((D-.45-i*.38)/.62);if(k<=0)return;if(m.parent===B){m.userData.from=m.getWorldPosition(new T.Vector3());S.add(m);}const e=hw([-.27,.02,.29][i],0,W.DZ+[.62,.80,.60][i]);e.y=height(e.x,e.z)+y0;const a=m.userData.from;m.position.lerpVectors(a,e,k);m.position.y+=Math.sin(PI*k)*.85;m.rotation.x=k*6.28*(i%2?1:-1);if(k>=1){m.rotation.x=0;if(!(q.n>>i&1)){q.n|=1<<i;note([523,659,784][i],0,.6,.2);puff(e.x,e.y-.1,e.z,.2,.2,.2,.3,.7,.3);}const s=D-.45-i*.38-.62;const z=me.cs;m.scale.set(z*(1+.12*Math.exp(-s*8)*Math.sin(s*28+1.5)),z*(1-.2*Math.exp(-s*8)*Math.cos(s*28)),z);}});
  /* 亮燈、開門 */
  const L=(s,l)=>ez(clp((D-s)/l)),fl=D>1.95&&D<2.35?(Math.sin(D*90)>0?.6:.15):1;W.porch.emissiveIntensity=9*L(1.8,.2)*fl;const vi=L(2.0,.55)*fl;for(const w of W.wins){w.m.emissiveIntensity=w.e*vi;w.m.color.setRGB(...w.a.map((a,k)=>mix(a,w.b[k],vi)));}if(D>2.6&&!q.cf){q.cf=1;if(LV.id==='cake')confGo();}W.inside.emissiveIntensity=1.5*L(2.0,.4)*fl;W.pl.intensity=5.5*L(2.35,.8);
  if(D>1.95&&!q.o){q.o=1;note(392,0,.9,.13);note(494,.09,.9,.13);note(587,.18,.9,.13);note(784,.3,1.5,.16);}
  const o=clp((D-2.45)/.9);W.door.rotation.y=-back(o)*1.75*(o>0?1:0);W.bulb.emissiveIntensity=3.4*L(2.9,1.1);light(mix(q.k0??(q.k0=dusk),1,L(.3,3)));
  /* 小居民走出來、揮手 */
  if(D>2.75){man.visible=true;const k=clp((D-2.85)/1.1),z=mix(W.DZ-.42,W.DZ+.36,ez(k)),p=hw(mix(0,.0,k),0,z),hop=k<1?Math.abs(Math.sin(k*PI*3))*.10:0,j=D>4?Math.max(0,Math.sin((D-4)*7))*.13*Math.exp(-(D-4)*.75):0;man.position.set(p.x,height(p.x,p.z)+.1+hop+j,p.z);man.rotation.y=HOUSE.yaw-.12*ez(k);man.rotation.z=k<1?Math.sin(k*PI*6)*.06:0;const[a,b]=man.userData.arms,w=L(4,.3);b.rotation.z=w*(2.5+Math.sin(D*10)*.35);a.rotation.z=-w*(.5+Math.sin(D*7)*.15);man.userData.eyes.scale.y=D%2.7<.12?.1:1;}
  if(D>4.6&&!q.d){q.d=1;finish();}}
/* 星星另外存一份 {level:{第幾趟*3+第幾顆:1}}：名稱以 -stars 結尾，網站版的 qa.js 會自動存進登入的人的存檔，換裝置也接得回來 */
const STARK='minidel-stars',lv3=()=>{try{const v=JSON.parse(localStorage.getItem(STARK));return v&&v.level&&typeof v.level==='object'?v.level:{};}catch(e){return{};}};
const rec=()=>{let r={};try{r=JSON.parse(mem.get('rec')||'{}')||{};}catch(e){}const L=lv3();LEVELS.forEach((l,i)=>{let s=r[l.id]?.s||0;for(let b=0;b<3;b++)if(L[i*3+b])s|=1<<b;if(s)r[l.id]={s,t:r[l.id]?.t||0};});return r;};
function saveStars(r){const L=lv3();let up=0;LEVELS.forEach((l,i)=>{for(let b=0;b<3;b++)if((r[l.id]?.s||0)>>b&1&&!L[i*3+b]){L[i*3+b]=1;up=1;}});if(up)try{localStorage.setItem(STARK,JSON.stringify({level:L}));}catch(e){}}
function finish(){const t=fin.time,R0=rec(),o=R0[LV.id]||{s:0,t:0},all=me.got===(1<<LV.nuts.length)-1,s=1|(t<=LV.par?2:0)|(all?4:0),n=[0,1,2].reduce((a,i)=>a+(me.got>>i&1),0),nb=o.t&&t<o.t;R0[LV.id]={s:o.s|s,t:+(o.t?Math.min(o.t,t):t).toFixed(1)};mem.set('rec',JSON.stringify(R0));saveStars(R0);mode='end';
  $('#endT').textContent=LV.done;$('#endS').textContent=`花了 ${t.toFixed(1)} 秒。${nb?'破了自己的紀錄！':o.t?`最快 ${R0[LV.id].t.toFixed(1)} 秒。`:''}`;
  $('#stars').innerHTML=[['送到門口',1],[`${LV.par} 秒內`,2],[`金螺帽 ${n}／3`,4]].map(([a,b])=>`<li class="${s&b?'on':''}">${STAR}<span>${a}</span></li>`).join('');
  const last=cur===LEVELS.length-1;$('#next').textContent=last?'選路線':`下一趟：${LEVELS[cur+1].name}`;$('#endM').hidden=last;$('#end').hidden=false;if(!touch)$('#next').focus({preventScroll:true});}

/* ---------- 鏡頭 ---------- */
const look=new T.Vector3(),want=new T.Vector3(),wl=new T.Vector3();let shake=0;
function camera(dt,snap){const pt=innerWidth<innerHeight,f=[-Math.sin(me.a),-Math.cos(me.a)];let fov=pt?56:42,k=3.6;
  if(mode==='title'||mode==='load'){const a=.62+Math.sin(tm*.16)*.12,d=pt?4.3:3.5;want.set(me.x+Math.sin(a)*d*-.9,me.y+.72,me.z-Math.cos(a)*d);wl.set(me.x+(pt?0:-.75),me.y+(pt?.05:.55),me.z);if(!pt){want.set(me.x-1.5+Math.sin(tm*.16)*.25,me.y+.78,me.z+3.5);wl.set(me.x-.85,me.y+.74,me.z-1);}else{want.set(me.x-1.2+Math.sin(tm*.16)*.2,me.y+1,me.z+3.9);wl.set(me.x,me.y-.55,me.z-.6);}k=2;}
  else if(mode==='drive'){const b=pt?3.7:3.15,v=clp(me.sp/8,0,1),c=cx(clp(-me.z+5,0,LEN)),t=(c-me.x)*.14;want.set(me.x-f[0]*(b+v*.5),me.y+(pt?1.75:1.42)-me.pit*.8,me.z-f[1]*(b+v*.5));wl.set(me.x+f[0]*2.6+t,me.y+.62,me.z+f[1]*2.6);fov+=v*7+me.bs*6;k=mix(4,6.5,v);}
  else{const e=ez(clp(fin.t/(fin.T+1.6)));const tall={rocket:1.7,boot:1,can:1}[LV.house]||0;want.set(EX-(pt?1.0:1.35),EY+(pt?1.75:1.3),-LEN+(pt?10.4:6.3)+tall*(pt?1.2:1.3));wl.set(EX+(pt?2.3:.95),EY+(pt?-.35:1.28)+tall*(pt?.35:.55),-LEN-1.6);const z=ez(clp((fin.t-fin.T-2)/3.5));want.x+=z*.5;want.z-=z*(pt?.5:.8);cam.position.lerpVectors(fin.c0,want,e);look.lerpVectors(fin.l0,wl,e);cam.fov=mix(fin.fov0,pt?56:40,e);k=0;}
  if(k){const q=snap?1:1-Math.exp(-dt*k),q2=snap?1:1-Math.exp(-dt*k*1.7);cam.position.lerp(want,q);look.lerp(wl,q2);cam.fov+=(fov-cam.fov)*(snap?1:Math.min(1,dt*3));}
  const g=height(cam.position.x,cam.position.z)+.45;if(cam.position.y<g)cam.position.y=mix(cam.position.y,g,snap?1:Math.min(1,dt*12));
  cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld();}

function step(dt){tm+=dt;U.time.value=tm;if(mode==='drive'){drive(dt);light(smooth(50,LEN,-me.z)*.45);hud();}else if(mode==='park'||mode==='end')parking(dt);else body(dt);scenery(dt);dustStep(dt);camera(dt);hum();
  /* 太陽跟著車走，影子貼圖對齊格子才不會閃 */
  const g=30/sun.shadow.mapSize.x*2,tx=Math.round((mode==='title'?me.x:look.x)/g)*g,tz=Math.round((me.z-5)/g)*g;sun.target.position.set(tx,me.y,tz);sun.position.set(tx+SUN.x*36,me.y+SUN.y*36,tz+SUN.z*36);du.mm.uniforms.c.value.copy(cam.position);}
const _v=new T.Vector3();
function draw(){R.info.reset();const u=post.u;u.foc.value.set(cam.position.distanceTo(car.position)+(mode==='end'||mode==='park'?1.8:0),mode==='drive'?20:15,1);if(mode==='end'||mode==='park')u.foc.value.y=22;u.mb.value=calm||!hi?0:mode==='drive'?smooth(3,9,Math.abs(me.sp))*.8:0;u.tm.value=(tm*7.3)%1;_v.copy(SUN).multiplyScalar(200).add(cam.position).project(cam);const f=_v.z<1?1-smooth(.75,1.5,Math.max(Math.abs(_v.x),Math.abs(_v.y))):0;u.sun.value.set(_v.x*.5+.5,_v.y*.5+.5,f*(hi?1:.8));post.render(S,cam,hi);}

/* ---------- 畫面文字和操作 ---------- */
let hm='',tipS='';const tip=t=>{if(t===tipS)return;tipS=t;if(t)$('#tip').textContent=t;$('#tip').classList.toggle('on',!!t);};
function hud(){const s=-me.z,m=Math.max(0,left(s)).toFixed(1);if(m!==hm)$('#m').textContent=hm=m;$('#ring').style.strokeDashoffset=100-me.b*100;$('#key').style.transform=`rotate(${car.userData.K.rotation.z*57}deg)`;
  const q=LV.tips.find(t=>s>t[0]&&s<t[1]);tip(!me.go?(touch?'按住畫面往前開，左右滑轉彎':'按 ↑ 前進，← → 轉彎'):!q?'':q[2]==='boost'?(touch?'按住發條加速，衝上跳台！':'按空白鍵加速，衝上跳台！'):q[2]);}
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400-5.700-3.100-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/></svg>';
function nutUI(){$('#nuts').innerHTML=[0,1,2].map(i=>`<i class="${me.got>>i&1?'on':''}"></i>`).join('');}
const ICON={tomato:'<circle cx="24" cy="28" r="15" fill="#e2381f"/><path d="M24 17l-8-4 6 0 2-6 2 6 6 0z" fill="#5f9a2e"/>',ice:'<path d="M8 17l16-8 16 8v16l-16 8-16-8z" fill="#a9daf2"/><path d="M8 17l16 8v16l-16-8z" fill="#7dbde0"/><path d="M24 25l16-8v16l-16 8z" fill="#5da3cc"/>',part:'<path d="M21 5h6l1 6 5 2 5-3 4 4-3 5 2 5 6 1v0l-6 1-2 5 3 5-4 4-5-3-5 2-1 6h-6l-1-6-5-2-5 3-4-4 3-5-2-5-6-1 6-1 2-5-3-5 4-4 5 3 5-2z" fill="#e2a83a"/><circle cx="24" cy="25" r="6.500" fill="#5a2a14"/>',lamp:'<path d="M17 12h14l3 5H14zM14 36h20v5H14z" fill="#d79a3a"/><rect x="15" y="17" width="18" height="19" rx="6" fill="#ffe08a"/><path d="M19 12a5 5 0 0 1 10 0" fill="none" stroke="#d79a3a" stroke-width="2.500"/>',cake:'<rect x="8" y="25" width="32" height="15" rx="3" fill="#fff0d6"/><rect x="14" y="16" width="20" height="10" rx="3" fill="#f08aa0"/><path d="M8 30q4 5 8 0t8 0 8 0 8 0" fill="none" stroke="#f08aa0" stroke-width="3"/><path d="M24 16v-6" stroke="#4b6fb5" stroke-width="3"/><circle cx="24" cy="7" r="2.500" fill="#ffc53a"/>'};
const unlocked=i=>i===0||!!rec()[LEVELS[i-1].id];
function menu(){const r=rec();$('#routes').innerHTML=LEVELS.map((l,i)=>{const o=unlocked(i),s=r[l.id]?.s||0;return`<li><button type="button" id="r${i}" data-i="${i}" ${o?'':'disabled'} aria-pressed="${i===cur}"><svg viewBox="0 0 48 48" aria-hidden="true">${ICON[l.id]}</svg><b>${l.name}</b><span class="st" aria-label="${o?[1,2,4].filter(b=>s&b).length+' 顆星':'還沒開放'}">${o?[1,2,4].map(b=>`<i class="${s&b?'on':''}">${STAR}</i>`).join(''):'先送完上一趟'}</span></button></li>`;}).join('');
  $('#sub').textContent=`把${LV.item}送到路底的${LV.to}。`;const b=$('#r'+cur);b&&b.parentNode.parentNode.scrollTo({left:b.parentNode.offsetLeft-60});}
function fadeTo(f){$('#fade').classList.remove('off');busy=1;setTimeout(()=>{f();camera(0,1);step(.016);draw();busy=0;$('#fade').classList.add('off');},calm?60:430);}
let busy=0;
function start(){audio();AC&&AC.resume&&AC.resume();$('#title').hidden=$('#end').hidden=true;$('#hud').hidden=$('#menuB').hidden=false;$('#boost').hidden=$('#dist').hidden=$('#nuts').hidden=false;me.go=0;mode='drive';document.activeElement&&document.activeElement.blur();for(const n of[660,880])note(n,n===880?.1:0,.3,.1);}
function toTitle(i){if(busy)return;fadeTo(()=>{fin.on=0;tip('');if(i!==cur)buildWorld(i);else{reset();dusk=-1;light(0);}mode='title';$('#hud').hidden=$('#end').hidden=$('#menuB').hidden=true;$('#title').hidden=false;menu();});}
function play(i){if(busy)return;audio();fadeTo(()=>{if(i!==cur)buildWorld(i);else{reset();dusk=-1;light(0);}start();});}
function again(){play(cur);}
function label(){$('#q').textContent=hi?'高畫質':'順暢';$('#q').setAttribute('aria-label','畫質：'+(hi?'高畫質':'順暢')+'，按一下切換');$('#mute').textContent=muted?'開聲音':'靜音';}
$('#how').textContent=touch?'按住畫面前進，左右滑轉彎，往下拉倒車。':'↑ 前進，← → 轉彎，↓ 倒車，空白鍵加速。';
$('#go').onclick=()=>busy||start();$('#again').onclick=again;$('#endM').onclick=()=>toTitle(cur);$('#menuB').onclick=()=>toTitle(cur);$('#next').onclick=()=>cur===LEVELS.length-1?toTitle(cur):play(cur+1);$('#routes').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled&&+b.dataset.i!==cur)toTitle(+b.dataset.i);};$('#mute').onclick=()=>{muted=!muted;mem.set('m',muted?1:0);if(AC)snd.out.gain.value=muted?0:.8;label();};
$('#q').onclick=()=>{hi=!hi;mem.set('q',hi?1:0);scale=1;slow=0;size();label();};
addEventListener('keydown',e=>{if(/^(Arrow|Space)/.test(e.code)&&mode==='drive')e.preventDefault();if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&e.target===document.body){if(busy)return;if(mode==='title')start();else if(mode==='end')$('#next').click();}key[e.code]=1;});addEventListener('keyup',e=>key[e.code]=0);
const drop=()=>{for(const k in key)key[k]=0;joy.on=joy.b=0;joy.id=null;};addEventListener('blur',drop);
const C=$('#c');C.addEventListener('pointerdown',e=>{if(mode!=='drive'||joy.on)return;joy.on=1;joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;try{C.setPointerCapture(e.pointerId);}catch(_){}});
C.addEventListener('pointermove',e=>{if(e.pointerId!==joy.id||!joy.on)return;const r=70;joy.x=(e.clientX-joy.ox)/r;joy.y=(e.clientY-joy.oy)/r;if(Math.abs(joy.x)>1){joy.ox=e.clientX-Math.sign(joy.x)*r;joy.x=Math.sign(joy.x);}if(joy.y<0)joy.oy=e.clientY;});
for(const n of['pointerup','pointercancel'])C.addEventListener(n,e=>{if(e.pointerId===joy.id){joy.on=0;joy.id=null;}});
const bB=$('#boost');bB.addEventListener('pointerdown',e=>{e.preventDefault();joy.b=1;try{bB.setPointerCapture(e.pointerId);}catch(_){}});for(const n of['pointerup','pointercancel','lostpointercapture'])bB.addEventListener(n,()=>joy.b=0);document.addEventListener('contextmenu',e=>e.preventDefault());
/* 手機長按開車後馬上點按鈕，或另一隻手指還按著時，瀏覽器有時不送出 click，這裡補上 */
{let dn=null,ok=0,skip=null;const B=e=>e.target.closest&&e.target.closest('button');addEventListener('pointerdown',e=>{dn=B(e);},true);
addEventListener('click',e=>{const b=B(e);if(!b||!e.isTrusted)return;if(skip===b){e.stopPropagation();e.preventDefault();return;}ok=1;},true);
addEventListener('pointerup',e=>{const b=B(e);if(e.pointerType!=='touch'||!b||b!==dn||b.id==='boost'||b.disabled)return;ok=0;setTimeout(()=>{if(ok||!b.isConnected)return;skip=b;setTimeout(()=>skip=null,600);b.click();},90);},true);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)drop();if(AC)document.hidden?AC.suspend():AC.resume();});addEventListener('resize',()=>R&&size());

/* 太慢就自動降解析度 */
let lt=0,slow=0,nf=0;function frame(t){if(!run)return;requestAnimationFrame(frame);let dt=(t-lt)/1000;lt=t;if(dt>.5)return;if(mode!=='load'){nf++;slow=mix(slow||dt,dt,.03);if(nf>70&&slow>1/40&&scale>.55){scale*=.84;nf=0;slow=0;size();}}dt=Math.min(dt,.05);const n=dt>.024?2:1;for(let i=0;i<n;i++)step(dt/n);draw();}
label();saveStars(rec());{const i=LEVELS.findIndex((l,i)=>unlocked(i)&&!rec()[l.id]);cur=i<0?0:i;}
setTimeout(()=>{try{init();}catch(e){console.error(e.stack||e);$('#nogl').hidden=false;return;}camera(0,1);step(.016);const im=[TX.sand,TX.rock],ready=()=>{if(im.some(t=>!t.image||!t.image.complete))return setTimeout(ready,60);mode='title';menu();camera(0,1);draw();$('#go').disabled=false;$('#go').textContent='出發';$('#fade').classList.add('off');requestAnimationFrame(t=>{lt=t;frame(t);});};ready();},60);
