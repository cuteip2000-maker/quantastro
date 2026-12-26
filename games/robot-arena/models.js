/* 機器人的模型。每個零件寫成清單再合併成一個幾何，正面朝 +z。
   s 一般材質、g 自己會亮。c 是玩家選的顏色，k 是深一點、l 是淺一點的同色。 */
const EY='#1b2a4a',WH='#ffffff',YE='#ffc62e';
function bigEye(s,x,y,z,r,iris='#2d7fd0',ry0=0){const b=at(x,y,z,1,1,1,0,ry0);s.push([tor(r*1.02,r*.17),DK,mul(b,at(0,0,-r*.08))],[SPH,WH,mul(b,at(0,0,-r*.3,r,r,r*.6))],[ball,iris,mul(b,at(0,0,r*.12,r*.62,r*.62,r*.24))],[ball,EY,mul(b,at(0,0,r*.24,r*.38,r*.38,r*.16))],[ball,WH,mul(b,at(-r*.2,r*.24,r*.36,r*.16,r*.16,r*.07))],[ball,WH,mul(b,at(r*.16,-r*.16,r*.36,r*.08,r*.08,r*.05))]);}
const bolt=(s,x,y,z,r=.05,rx=0,ry0=0)=>s.push([cyl(r,r*1.1,.04,10),ME,at(x,y,z,1,1,1,1.5708+rx,0,-ry0)]);
function teeth(s,w,y,z,n,up,bend=.1){for(let i=0;i<n;i++){const q=n>1?i/(n-1)*2-1:0;s.push([cone(.065,.15,8),'#fffbea',at(q*w,y,z-q*q*bend,1,1,.8,up?0:Math.PI)]);}}
const BODYG={
 dino(s,g,c,k,l){s.push([lathe([[.001,-.02],[.42,0],[.62,.18],[.72,.46],[.69,.78],[.52,1.06],[.28,1.2],[.001,1.24]],32),c,at(0,0,0,1,1,.94)],[SPH,'#fff0d2',at(0,.44,.3,.5,.44,.42)],
   [rbox(.78,.36,.42,.17),l,at(0,.72,.62)],[rbox(.7,.1,.38,.05),'#6d1f33',at(0,.55,.6)],[ball,k,at(-.17,.86,.8,.045)],[ball,k,at(.17,.86,.8,.045)]);teeth(s,.27,.51,.76,5,0,.05);
  for(const x of[-1,1]){bigEye(s,x*.25,1.05,.5,.18,'#2fae6a',x*.16);s.push([rbox(.36,.09,.16,.04),k,at(x*.26,1.25,.47,1,1,1,-.2,0,-x*.22)],[cyl(.17,.17,.14,16),DK,at(x*.72,.62,0,1,1,1,0,0,1.5708)]);bolt(s,x*.38,.2,.56,.045);}
  for(let i=0;i<4;i++)s.push([cone(.15-.012*i,.32-.03*i,4),YE,at(0,1.22-i*.27,-.36-Math.sin(i*.9+.35)*.33,.55,1,1,-.55-i*.33)]);
  s.push([pipe([[0,.22,-.5],[0,.12,-.82],[0,.26,-1.08],[0,.44,-1.14]],.13,10,10),c,at(0,0,0)],[ball,YE,at(0,.52,-1.14,.15)]);for(const x of[-.09,.09])g.push([ball,'#ffe27a',at(x,.3,.71,.04,.04,.02)]);},
 cube(s,g,c,k,l){s.push([rbox(1.36,1.16,1.12,.26),c,at(0,.6,0)],[rbox(1.42,.2,1.18,.09),k,at(0,.14,0)],[rbox(1.04,.7,.12,.14),l,at(0,.76,.54)]);bigEye(s,0,.8,.62,.29,'#ff8a2b');
  s.push([rbox(.86,.24,.14,.06),DK,at(0,.3,.56)]);teeth(s,.33,.37,.64,5,0,0);for(const x of[-.24,0,.24])s.push([cone(.06,.13,8),'#fffbea',at(x,.24,.64)]);
  for(const x of[-1,1]){s.push([cyl(.2,.2,.16,18),DK,at(x*.72,.7,0,1,1,1,0,0,1.5708)],[pipe([[x*.36,1.14,0],[x*.42,1.36,0],[x*.56,1.46,0]],.045,8,8),ME,at(0,0,0)]);g.push([ball,'#ff6b5a',at(x*.6,1.5,0,.1)]);for(const y of[.5,1.02])bolt(s,x*.55,y,.55,.045);s.push([rbox(.05,.5,.6,.02),k,at(x*.685,.72,-.02)]);}
  for(let i=0;i<3;i++)s.push([rbox(.7,.07,.06,.03),k,at(0,.5+i*.17,-.57)]);s.push([rbox(.5,.1,.5,.05),k,at(0,1.2,0)]);},
 crab(s,g,c,k,l){s.push([lathe([[.001,.02],[.62,.04],[.9,.22],[.98,.42],[.9,.6],[.66,.8],[.3,.92],[.001,.95]],36),c,at(0,0,0,1,1,.9)],[tor(.95,.075,6.2832,10,36),k,at(0,.42,0,1,.9,1,1.5708)],[lathe([[.001,0],[.6,0],[.72,.1],[.86,.22]],30),CR,at(0,-.02,0,1,1,.9)]);
  for(const[x,z,r]of[[0,-.1,.2],[.42,-.22,.14],[-.42,-.22,.14],[.25,-.55,.12],[-.25,-.55,.12]])s.push([ball,l,at(x,.9-(x*x+z*z)*.62,z,r,.07,r,z*.8,0,-x*.8)]);
  for(const x of[-1,1]){s.push([pipe([[x*.24,.72,.42],[x*.28,.95,.5],[x*.3,1.06,.52]],.075,8,8),l,at(0,0,0)]);bigEye(s,x*.31,1.2,.52,.2,'#8c6bff',x*.1);s.push([pipe([[x*.1,.3,.86],[x*.3,.24,.98],[x*.16,.12,1.06]],.07,10,8),k,at(0,0,0)],[cyl(.18,.18,.16,18),DK,at(x*.93,.45,0,1,1,1,0,0,1.5708)]);}
  s.push([rbox(.7,.13,.12,.05),DK,at(0,.5,.83,1,1,1,-.25)]);teeth(s,.26,.47,.9,5,0,.06);for(const x of[-.5,.5])g.push([ball,'#ffe27a',at(x,.42,.79,.06,.06,.04)]);},
 horn(s,g,c,k,l){s.push([lathe([[.001,0],[.36,.02],[.5,.16],[.5,.5],[.58,.8],[.55,1.08],[.36,1.3],[.001,1.38]],30),c,at(0,0,0,1,1,.92)],[rbox(.7,.32,.24,.13),DK,at(0,1.02,.42)],[lathe([[.5,-.05],[.55,0],[.5,.05]],30),k,at(0,.42,0,1.02,1,.95)]);
  for(const x of[-1,1]){s.push([pipe([[x*.36,1.18,0],[x*.62,1.26,.02],[x*.76,1.48,.08],[x*.68,1.74,.16]],.085,14,10),'#fff0d2',at(0,0,0)],[cone(.086,.2,10),'#fff0d2',at(x*.63,1.82,.19,1,1,1,.3,0,x*.42)],[tor(.12,.04),YE,at(x*.42,1.2,0,1,1,1,0,1.5708)],[rbox(.3,.09,.1,.04),k,at(x*.19,1.22,.5,1,1,1,-.3,0,-x*.35)],[cyl(.16,.16,.12,16),DK,at(x*.58,.8,0,1,1,1,0,0,1.5708)]);g.push([ball,'#ffe04d',at(x*.17,1.03,.54,.105,.075,.04,0,0,x*.25)]);}
  s.push([rbox(.42,.12,.12,.05),'#6d1f33',at(0,.74,.5)]);teeth(s,.14,.71,.56,3,0,.01);s.push([tor(.17,.045),ME,at(0,.44,.46)]);g.push([ball,'#7ff0ff',at(0,.44,.45,.14,.14,.06)]);
  for(let i=0;i<3;i++)s.push([cone(.1,.26,4),k,at(0,1.1-i*.3,-.52+Math.abs(i-1)*.05,.5,1,1,-1.1)]);}};
/* 腳：p 是會動的部分，照順序給 poseBot 用 */
const LEGG={
 feet(c,k){const L=[[cyl(.13,.15,.36,14),ME,at(0,-.18,0)],[ball,DK,at(0,-.02,0,.18)],[rbox(.44,.24,.72,.11),c,at(0,-.46,.1)],[rbox(.46,.08,.74,.035),DK,at(0,-.57,.1)]];for(const x of[-.13,0,.13])L.push([ball,'#fffbea',at(x,-.5,.46,.065,.06,.08)]);return{s:[[rbox(.86,.2,.6,.09),DK,at(0,.02,0)]],p:[[L,-.4,0,0],[L,.4,0,0]]};},
 track(c,k){const s=[[rbox(.9,.24,.8,.1),k,at(0,-.08,0)]],w=[];for(const x of[-1,1]){s.push([rbox(.32,.46,1.46,.22),DK,at(x*.6,-.27,0)],[rbox(.08,.26,1.16,.1),c,at(x*.78,-.26,0)]);for(const z of[-.42,0,.42])s.push([cyl(.12,.12,.06,14),ME,at(x*.82,-.28,z,1,1,1,0,0,1.5708)],[cyl(.045,.045,.08,8),YE,at(x*.83,-.28,z,1,1,1,0,0,1.5708)]);}
  const tr=[];for(let i=0;i<9;i++)for(const x of[-1,1])tr.push([rbox(.36,.05,.07,.02),'#1d2a33',at(x*.6,-.035,-.56+i*.14)],[rbox(.36,.05,.07,.02),'#1d2a33',at(x*.6,-.49,-.56+i*.14)]);return{s,p:[[tr,0,0,0]]};},
 wheel(c,k){const W=[[tor(.2,.12,6.2832,12,26),DK,at(0,0,0,1,1,1.1,0,1.5708)],[cyl(.17,.17,.16,18),c,at(0,0,0,1,1,1,0,0,1.5708)]];for(let i=0;i<5;i++)W.push([rbox(.2,.05,.09,.02),YE,at(0,Math.sin(i*1.2566)*.1,Math.cos(i*1.2566)*.1,1,1,1,-i*1.2566)]);const s=[[rbox(.84,.18,.9,.08),k,at(0,-.06,0)]],p=[];for(const x of[-1,1])for(const z of[-1,1]){p.push([W,x*.58,-.22,z*.42]);s.push([rbox(.32,.08,.12,.03),ME,at(x*.42,-.18,z*.42)]);}return{s,p};},
 spider(c,k){const s=[[lathe([[.001,-.18],[.4,-.16],[.52,-.02],[.46,.08],[.001,.1]],24),DK,at(0,0,0)]],L=[[pipe([[0,-.02,.36],[0,.18,.66],[0,.1,.88],[0,-.5,1.06]],.085,16,10),c,at(0,0,0)],[ball,ME,at(0,.16,.74,.14)],[cone(.12,.24,10),DK,at(0,-.54,1.07,1,1,1,Math.PI)],[tor(.1,.03),YE,at(0,-.2,.97,1,1,1,1.3)]];return{s,p:[.72,2.42,-2.42,-.72].map(a=>[L,0,0,0,a])};},
 spring(c,k){const pts=[];for(let i=0;i<=60;i++){const a=i/60*Math.PI*8;pts.push([Math.cos(a)*.15,-i/60*.7,Math.sin(a)*.15]);}const L=[[new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),90,.036,6),YE,at(0,-.08,0)],[cyl(.2,.2,.08,16),DK,at(0,-.06,0)]],F=[[rbox(.38,.18,.62,.08),c,at(0,0,.06)],[rbox(.4,.06,.64,.025),DK,at(0,-.08,.06)],[cyl(.19,.19,.06,16),ME,at(0,.11,0)]];return{s:[[rbox(.8,.18,.54,.08),k,at(0,.02,0)]],p:[[L,-.32,0,0],[L,.32,0,0],[F,-.32,-.87,0],[F,.32,-.87,0]]};}};
/* 武器：從肩膀往前伸。a 固定在手臂上，m 會動的部分 */
const fistG=(c,z)=>[[rbox(.5,.46,.5,.17),c,at(0,0,z)],[rbox(.46,.12,.14,.05),mix(c,'#101a3a',.25),at(0,.1,z+.21)],[rbox(.46,.12,.14,.05),mix(c,'#101a3a',.25),at(0,-.04,z+.22)],[cyl(.17,.2,.14,16),CR,at(0,0,z-.28,1,1,1,1.5708)]];
const FORE=[[ball,ME,at(0,0,0,.19)],[cyl(.11,.13,.42,14),DK,at(0,0,.24,1,1,1,1.5708)]];
const ARMG={
 fist:c=>({m:[...FORE,...fistG(c,.62)]}),
 hammer:(c,k)=>({m:[...FORE,[cyl(.065,.065,1.05,12),'#c98a4b',at(0,.32,.5,1,1,1,0)],[rbox(.5,.46,.86,.12),k,at(0,.95,.5)],[rbox(.54,.5,.14,.06),YE,at(0,.95,.86)],[rbox(.54,.5,.14,.06),YE,at(0,.95,.14)],[ball,CR,at(0,-.02,.5,.17)]]}),
 glove:(c,k)=>({a:[...FORE,[rbox(.42,.42,.3,.1),DK,at(0,0,.36)],[tor(.17,.04),YE,at(0,0,.51)]],m:fistG(RED,.78),coil:1}),
 shovel:(c,k)=>{const s=[...FORE,[rbox(.16,.16,.5,.05),ME,at(0,-.1,.5)]];s.push([new T.CylinderGeometry(.56,.56,1.04,20,1,true,Math.PI*.7,Math.PI*.78),YE,at(0,.12,1.14,1,1,1,0,0,1.5708)],[cap(.05,.96),k,at(0,.57,.8,1,1,1,0,0,1.5708)]);for(const x of[-.5,.5])s.push([cyl(.44,.44,.05,18),k,at(x,-.02,.98,1,1,.62,0,0,1.5708)]);for(let i=0;i<5;i++)s.push([cone(.065,.2,4),ME,at(-.4+i*.2,-.44,1.2,1,1,1,1.5708)]);return{m:s,dbl:1};},
 drill:(c,k)=>{const d=[[lathe([[.001,.78],[.06,.66],[.24,.08],[.28,0],[.001,0]],20),ME,at(0,0,.5,1,1,1,1.5708)]];for(let i=0;i<5;i++)d.push([tor(.255-.043*i,.03,6.2832,6,18),i%2?YE:DK,at(0,0,.6+i*.125,1,1,1,.22,.1)]);return{a:[...FORE,[cyl(.25,.21,.24,18),c,at(0,0,.38,1,1,1,1.5708)]],m:d,spin:1};},
 bubble:(c,k)=>({m:[...FORE,[SPH,c,at(0,0,.46,.29)],[lathe([[.16,0],[.15,.16],[.25,.32],[.29,.36],[.27,.4],[.2,.38],[.13,.2]],22),CR,at(0,0,.66,1,1,1,1.5708)],[tor(.27,.05),YE,at(0,0,1.03)],[ball,'#1c4f9c',at(0,0,.92,.14)],[ball,'#8fe4ff',at(.0,.3,.42,.12)]]}),
 shield:(c,k,l)=>({m:[...FORE,[lathe([[.001,.17],[.3,.14],[.52,.05],[.62,-.03],[.6,-.08],[.001,-.02]],28),c,at(0,0,.55,.94,1,1.2,1.5708)],[tor(.59,.06,6.2832,10,32),ME,at(0,0,.52,.94,1.2,1)],[star(.26,.06),YE,at(0,0,.69)]]}),
 magnet:(c,k)=>({m:[...FORE,[tor(.3,.13,Math.PI,12,22),RED,at(0,0,.66,1,1,1,-1.5708,0,Math.PI)],...[-1,1].flatMap(x=>[[cyl(.13,.13,.2,14),RED,at(x*.3,0,.75,1,1,1,1.5708)],[cyl(.132,.132,.16,14),'#f4f4f4',at(x*.3,0,.93,1,1,1,1.5708)]])],lift:.0})};
const GEARG={none:()=>[[],[]],
 weight:(c)=>[[[rbox(.8,.26,.62,.08),'#5b6672',at(0,-.3,0)],[rbox(.5,.3,.2,.06),'#444f5a',at(0,-.16,-.42)],[tor(.09,.03),YE,at(0,-.02,-.44)]],[]],
 rocket:(c)=>[[...[-1,1].flatMap(x=>[[lathe([[.001,.95],[.1,.82],[.17,.6],[.18,.12],[.13,0],[.18,-.12]],18),CR,at(x*.22,.62,-.72)],[cone(.13,.26,14),OR,at(x*.22,1.45,-.72)],[rbox(.05,.26,.2,.02),OR,at(x*.4,.68,-.76)]]),[rbox(.44,.4,.2,.07),DK,at(0,.9,-.6)]],[[cone(.11,.34,10),'#ffb347',at(-.22,.36,-.72,1,1,1,Math.PI)],[cone(.11,.34,10),'#ffb347',at(.22,.36,-.72,1,1,1,Math.PI)]]],
 gyro:()=>[[[rbox(.4,.4,.16,.06),DK,at(0,.6,-.58)],[tor(.31,.045,6.2832,8,28),ME,at(0,.62,-.86)],[tor(.25,.035,6.2832,8,26),YE,at(0,.62,-.86,1,1,1,0,1.2)],[cyl(.14,.14,.08,18),TE,at(0,.62,-.86,1,1,1,.5)]],[]],
 cell:()=>[[[rbox(.74,.72,.34,.1),DK,at(0,.56,-.72)],[rbox(.78,.12,.38,.05),YE,at(0,.88,-.72)]],[[rbox(.12,.36,.03,.01),'#7dff8a',at(-.2,.52,-.9)],[rbox(.12,.36,.03,.01),'#7dff8a',at(0,.52,-.9)],[rbox(.12,.36,.03,.01),'#7dff8a',at(.2,.52,-.9)]]]};
const CLAY2=CLAY.clone();CLAY2.side=T.DoubleSide;
const MC={};const cached=(k,f)=>MC[k]||(MC[k]=f());
const meshOf=(geo,m=CLAY)=>{const o=new T.Mesh(geo,m);o.castShadow=m!==GLOW;o.receiveShadow=m!==GLOW;return o;};
const COILG=(()=>{const p=[];for(let i=0;i<=70;i++){const a=i/70*Math.PI*12;p.push(new T.Vector3(Math.cos(a)*.12,Math.sin(a)*.12,i/70));}return new T.TubeGeometry(new T.CatmullRomCurve3(p),110,.028,5);})(),COILM=new T.MeshPhongMaterial({color:ME,shininess:60});
/* 做一台機器人。回傳的 userData 給 poseBot 用 */
function makeBot(r){const P=partOf(r),c=SUITS[r[5]],k=mix(c,'#101a3a',.34),l=mix(c,'#ffffff',.42),root=new T.Group(),q=new T.Group(),up=new T.Group();root.add(q);q.add(up);const u={P,q,up,legs:[],arms:[],ph:0,sq:0,hurt:0,fl:0};
 const add=(par,key,f)=>{const G=cached(key+c,()=>{const s=[],g=[];f(s,g);return{s:s.length&&merge(s),g:g.length&&merge(g)};});if(G.s)par.add(meshOf(G.s));if(G.g)par.add(meshOf(G.g,GLOW));};
 add(up,'b'+P.b.id,(s,g)=>BODYG[P.b.id](s,g,c,k,l));add(up,'g'+P.g.id,(s,g)=>{const[a,b]=GEARG[P.g.id](c);s.push(...a);g.push(...b);});up.position.y=P.l.h;
 const lg=new T.Group();lg.position.y=P.l.h;q.add(lg);const LD=LEGG[P.l.id](c,k);lg.add(meshOf(cached('l'+P.l.id+c,()=>merge(LD.s))));LD.p.forEach(([g,x,y,z,a=0],i)=>{const o=new T.Group();o.add(meshOf(cached('p'+P.l.id+c+LD.p.findIndex(e=>e[0]===g),()=>merge(g))));o.position.set(x,y,z);o.rotation.y=a;o.userData={x,y,z,a};lg.add(o);u.legs.push(o);});u.lg=lg;
 [P.L,P.R].forEach((w,i)=>{const sd=i?-1:1,o=new T.Group(),D=ARMG[w.id](c,k,l),m=new T.Group();o.position.set(sd*(P.b.sx+ARM_OUT),P.b.sy,0);o.add(meshOf(cached('conn'+c,()=>merge([[ball,c,at(0,0,0,.24)],[cyl(.1,.1,.34,12),ME,at(0,0,0,1,1,1,0,0,1.5708)]]))));if(D.a)o.add(meshOf(cached('a'+w.id+c,()=>merge(D.a))));m.add(meshOf(cached('m'+w.id+c,()=>merge(D.m)),D.dbl?CLAY2:CLAY));o.add(m);let coil=null;if(D.coil){coil=new T.Mesh(COILG,COILM);coil.position.z=.45;o.add(coil);}up.add(o);u.arms.push({o,m,w,D,coil,sd,v:0,g:0});});
 root.userData=u;return root;}
/* 擺姿勢。f 是 sim 的 fighter；工房裡傳 null */
function poseBot(root,f,dt,T0){const u=root.userData,P=u.P;const mv=f?f.mv:0;u.ph+=dt*(mv?3+mv*1.7:0);const sw=mv?Math.min(1,mv/2.5):0,s=Math.sin(u.ph*1.4),k=Math.min(1,dt*14),id=P.l.id;u.sw=(u.sw||0)+(sw-(u.sw||0))*k;
 u.legs.forEach((o,i)=>{const d=o.userData;if(id==='feet'){const a=s*(i?1:-1);o.rotation.x=a*.6*u.sw;o.position.y=Math.max(0,Math.cos(u.ph*1.4)*(i?-1:1))*.12*u.sw;}else if(id==='wheel')o.rotation.x+=mv*dt/.32;else if(id==='track')o.position.z=((u.ph*.2)%.14);else if(id==='spider'){const a=Math.sin(u.ph*2+(i%3?0:Math.PI));o.rotation.y=d.a+a*.22*u.sw;o.position.y=Math.max(0,Math.cos(u.ph*2+(i%3?0:Math.PI)))*.13*u.sw;}});
 const low=f&&f.low?1:0;u.sq+=(low-u.sq)*Math.min(1,dt*16);const idle=Math.sin(T0*2.3+(u.seed||0))*.012,b=id==='spring'?Math.abs(Math.sin(u.ph*1.5))*.22*u.sw:Math.abs(s)*.045*u.sw,drop=u.sq*P.l.h*.38;u.up.position.y=P.l.h-drop+idle+b;u.lg.position.y=P.l.h-drop+b;u.up.rotation.x=.1*u.sw+u.sq*.12;
 if(id==='spring'){for(const i of[0,1])u.legs[i].scale.y=1-u.sq*.42;for(const i of[2,3])u.legs[i].position.y=-.87+drop;}else if(id==='feet')for(const o of u.legs){o.scale.y=1-u.sq*.36;}else if(id==='spider')for(const o of u.legs){o.scale.y=1-u.sq*.36;}else u.lg.position.y=P.l.h+b*.3;
 u.arms.forEach((a,i)=>{const A=f&&f.arm[i],ph=A?A.ph:0,w=a.w;let t=ph===1?-1:ph===2?1:0;const rate=ph===2?30:ph===1?14:9;a.v+=(t-a.v)*Math.min(1,dt*rate);const v=a.v,m=a.m,o=a.o;const sway=Math.sin(T0*2+i*2)*.04+s*.12*u.sw*(i?-1:1);
  if(w.id==='hammer'){o.rotation.x=-.12+sway+(v<0?v*.75:v*1.55);}
  else if(w.id==='shovel'){o.rotation.x=.15+sway*.4+(v<0?-v*.55:-v*1.25);o.position.z=v>0?v*.4:0;}
  else if(w.id==='shield'){o.rotation.y=-a.sd*(.1+Math.max(0,v)*.5);o.position.z=Math.max(0,v)*.42;o.position.x=a.sd*(P.b.sx+ARM_OUT)*(1-Math.max(0,v)*.42);o.rotation.x=sway*.4;}
  else if(w.id==='magnet'){o.rotation.x=sway+(v>0?-.1:-v*.3);o.position.z=v>0?v*.2:0;}
  else if(w.id==='bubble'){o.rotation.x=sway*.5;o.position.z=v>0?-v*.34:v*-.05;}
  else if(w.id==='glove'){o.rotation.x=sway*.4;const e=v>0?v*1.75:v*.18;m.position.z=e;a.coil.scale.z=Math.max(.08,e+.12);}
  else if(w.id==='drill'){o.rotation.x=.08+sway*.4;o.position.z=v>0?v*.42:v*.2;m.rotation.z+=dt*(ph===1||ph===2?34:1.5);}
  else{o.rotation.x=.12+sway+(v>0?-.12*v:0);m.position.z=v>0?v*.8:v*.28;o.rotation.y=-a.sd*Math.max(0,v)*.22;}});}
/* 身體傾斜或倒下：繞著支撐邊緣轉 */
const VA=new T.Vector3(),QT0=new T.Quaternion(),PV=new T.Vector3();
function tiltBot(root,f,dt){const u=root.userData,q=u.q;let nx=0,nz=1,a=0;if(f.down||f.out){[nx,nz]=f.down?f.dir:[Math.sin(u.oa||0),Math.cos(u.oa||0)];if(f.down){const up=Math.min(1,f.down/.45),k=Math.min(1,(1.7-f.down)/.3);a=1.42*(1-Math.pow(1-k,2))*up;}}else{a=Math.hypot(f.tx,f.tz);if(a>1e-4){nx=f.tx/a;nz=f.tz/a;}}
 const c=Math.cos(f.a),n=Math.sin(f.a),lx=nx*c-nz*n,lz=nx*n+nz*c,r=reachOf(f.s,lx,lz);VA.set(lz,0,-lx);QT0.setFromAxisAngle(VA,a);PV.set(lx*r,0,lz*r);q.quaternion.copy(QT0);q.position.copy(PV).sub(PV.clone().applyQuaternion(QT0));}
