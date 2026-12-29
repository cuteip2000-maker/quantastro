{
const $=(s,p=document)=>p.querySelector(s),{ISLES,ROOT,href}=GAME_ISLE,CURIO=ROOT==='../'?'../island/':'https://claude.ai/artifact/MAbFLP9fCZGzXFJHzWwgqZ';
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dock=$('#dock'),map=$('#map');
let fly=()=>{};

/* ---------- 票券 ---------- */
$('#back').href=CURIO;
ISLES.forEach(z=>(z.games||[]).forEach(g=>{
  const el=document.createElement('article');el.className='tk';el.dataset.z=z.id;
  const im=new Image();im.src=`img/${g.f}.webp`;im.alt='';
  const b=document.createElement('div'),h=document.createElement('h2'),k=document.createElement('small'),p=document.createElement('p'),a=document.createElement('a');
  h.textContent=g.t;k.dataset.f=g.f;p.textContent=g.d;a.textContent='進場';a.href=href(g);a.addEventListener('click',()=>{seen.add(g.u);save();badge();});a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',g.t+'，進場');
  b.append(h,k,a,p);el.append(im,b);dock.append(el);
  el.addEventListener('click',e=>{if(!e.target.closest('a'))pickIsle(z.id);});
  a.addEventListener('focus',()=>mark(z.id));
}));

/* ---------- 探索護照和帳號：和好奇島共用同一份紀錄 ---------- */
let seen=new Set(),stars={};const ALL=ISLES.flatMap(z=>z.games||[]);
const local=()=>{try{return new Set(JSON.parse(localStorage.getItem('island-seen')||'[]'));}catch(e){return new Set();}};
const saveLocal=()=>{try{localStorage.setItem('island-seen',JSON.stringify([...seen]));}catch(e){}};
let save=saveLocal;seen=local();
function badge(){ALL.forEach(g=>{const e=$(`small[data-f="${g.f}"]`),n=stars[g.f]||0,m=window.QA?QA.starMax(g.f):0;e.textContent=n&&m?`★ ${n} / ${m} 顆星星`:seen.has(g.u)?'玩過了・'+g.k:g.k;});}
badge();
if(window.QA&&ROOT==='../'){
  const me=$('#me');me.hidden=false;
  QA.me().catch(()=>null).then(async u=>{
    if(!u||u.kind==='teacher'){if(u){me.textContent='老師後台';me.href='../teacher/';}return;}
    me.textContent=u.kind==='guest'?u.nickname+' 的存檔':`${u.className}・${u.seat} 號`;me.href='../account/';
    // 訪客第一次在這台裝置用：先把只記在這台裝置的護照帶進存檔（做法和好奇島相同，由好奇島負責）；登入後只看帳號裡的紀錄
    save=()=>{};seen=new Set();badge();
    try{(await QA.progress()).progress.forEach(p=>{const g=ALL.find(g=>g.f===p.game);if(g)seen.add(g.u);});}catch(e){}
    try{const v=(await QA.call('/api/saves')).saves||{};stars=QA.starCount(Object.keys(v).map(k=>({skey:k,value:v[k]}))).by;}catch(e){}
    badge();
  });
}
function mark(id){document.querySelectorAll('[data-z]').forEach(e=>e.classList.toggle('on',e.dataset.z===id));}
function pickIsle(id){mark(id);const t=$(`.tk[data-z="${id}"]`);if(t)dock.scrollTo({left:t.offsetLeft-(dock.clientWidth-t.offsetWidth)/2,behavior:reduce?'auto':'smooth'});fly(id);}

/* ---------- 3D ---------- */
function build(){
  const T=THREE,TAU=Math.PI*2;T.ColorManagement.legacyMode=false;
  let R;try{R=new T.WebGLRenderer({antialias:true});}catch(e){return false;}
  R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputEncoding=T.sRGBEncoding;
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;map.prepend(R.domElement);
  const S=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.5,400);
  S.fog=new T.Fog('#ffb893',55,150);
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const anim=[],picks=[],isles={},statics=[],dyn=o=>{o.userData.dyn=1;return o;}; // dyn：會動的東西，不併進靜態模型
  const mats={};
  const M=(c,o={})=>{const k=c+JSON.stringify(o,(q,v)=>v&&v.isTexture?v.uuid:v);return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:c,roughness:.72,...o}));};
  const glowM=new Map(),G=(c,i=1)=>{const m=M(c,{emissive:c,emissiveIntensity:i});glowM.set(m,i);return m;}; // 會發光的材質，白天調暗
  const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
  const grp=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
  const ball=(p,r,m,x,y,z)=>add(p,new T.SphereGeometry(r,22,16),m,x,y,z);
  const cyl=(p,a,b,h,m,x,y,z,n=28)=>add(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z);
  const cap=(p,r,l,m,x,y,z)=>add(p,new T.CapsuleGeometry(r,l,6,14),m,x,y,z);
  function box(p,w,h,d,m,x,y,z,r=.12){ // 圓角方塊
    r=Math.min(r,w/2.1,h/2.1,d/2.1);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);
    const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:4});g.translate(0,0,-d/2+r);return add(p,g,m,x,y,z);}
  function star(r,d){const s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*TAU+Math.PI/2,k=i%2?r*.5:r;s[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k);}
    const g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:r*.14,bevelSize:r*.14,bevelSegments:4});g.translate(0,0,-d/2);return g;}
  function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}

  /* ---------- 台灣時間、太陽和月亮 ----------
     太陽和月亮的位置用日期、時間和台灣的經緯度估算；網址加 ?time=20:30 可以看那個時刻的樣子 */
  const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{const k=cl((x-a)/(b-a));return k*k*(3-2*k);};
  let testT=(new URLSearchParams(location.search).get('time')||'').match(/^(\d{1,2}):(\d{2})$/);
  function twNow(){const d=new Date(Date.now()+8*3600e3);if(testT)d.setUTCHours(+testT[1],+testT[2],0);return d;}
  function body(H,dec){const la=23.8*Math.PI/180,H0=Math.acos(-Math.tan(la)*Math.tan(dec));H=Math.atan2(Math.sin(H),Math.cos(H));
    return{x:Math.sin(cl(H/H0,-1.15,1.15)*Math.PI/2),e:Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H))*180/Math.PI};} // x：-1 東（左）→ 1 西（右）；e：仰角（度）
  const E={day:0,night:0,dusk:1,sun:{x:0,e:0},moon:{x:0,e:0},ph:0,lit:0,heat:0};
  function env(d){const doy=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5,h=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;
    const dc=q=>-23.44*Math.PI/180*Math.cos(TAU*(doy+10)/365.25+q),B=TAU*(doy-81)/364,H=(h+1/15+(9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B))/60-12)*Math.PI/12;
    E.sun=body(H,dc(0));E.ph=(((d.getTime()-8*3600e3)/864e5+2440587.5-2451550.1)/29.530588%1+1)%1;E.moon=body(H-E.ph*TAU,dc(E.ph*TAU));E.lit=(1-Math.cos(E.ph*TAU))/2;
    const e=E.sun.e;E.day=ss(3,16,e);E.night=1-ss(-9,-1.5,e);E.dusk=1-E.day-E.night;E.heat=ss(8,45,e);}
  const mixC=(o,a,b,c)=>{const f=k=>a[k]*E.day+b[k]*E.dusk+c[k]*E.night;return o.setRGB(f('r'),f('g'),f('b'));},C3=(...a)=>a.map(c=>new T.Color(c));
  // 天空和雲直接用螢幕上看到的顏色計算，不經過燈光
  const hx=c=>new T.Vector3(...[1,3,5].map(i=>parseInt(c.substr(i,2),16)/255));

  /* 天空：Muse 的黃昏雲海鋪在畫面最後面，白天和晚上由程式換色。
     轉動的是島，天空、雲、太陽和月亮都留在原位；上下轉時跟著移一點 */
  const TL=new T.TextureLoader(),tex=(f,r=1)=>{const t=TL.load('img/'+f+'.webp');t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(r,r);t.anisotropy=8;return t;};
  const skyT=TL.load('img/sky.webp');skyT.wrapS=T.MirroredRepeatWrapping;skyT.minFilter=T.LinearFilter;
  const sky={m:{value:skyT},o:{value:new T.Vector2(.5,.5)},k:{value:new T.Vector2(1,1)},w:{value:new T.Vector3()},t:{value:0},asp:{value:1},hz:{value:.4},
    sp:{value:new T.Vector3()},mp:{value:new T.Vector3()},ml:{value:new T.Vector3()},px:{value:800}};
  {const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,fog:false,uniforms:sky,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D m;uniform vec2 o,k;uniform vec3 w,sp,mp,ml;uniform float t,asp,hz,px;
     float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
     void main(){vec2 u=vec2((v.x-.5)*k.x+o.x,clamp((v.y-.5)*k.y+o.y,.004,.996)),q=vec2((v.x-.5)*asp,v.y);
      vec3 c=texture2D(m,u).rgb;float L=dot(c,vec3(.3,.45,.25)),sea=smoothstep(.45,.37,u.y+(L-.75)*.12),h=clamp((v.y-hz)/(1.-hz),0.,1.);
      vec3 dy=mix(mix(vec3(.84,.95,.99),vec3(.2,.6,.92),pow(h,.62)),mix(vec3(.56,.72,.9),vec3(1.),smoothstep(.56,.84,L)),sea);
      vec3 ni=mix(mix(vec3(.2,.27,.54),vec3(.035,.06,.19),pow(h,.6)),mix(vec3(.07,.1,.27),vec3(.36,.42,.7),smoothstep(.55,.9,L)),sea);
      vec3 r=dy*w.x+c*w.y+ni*w.z;
      // 星星：格子裡隨機放，慢慢閃
      vec2 g=q*24.,i=floor(g);float s=H(i);vec2 z=(g-i-.2-.6*vec2(H(i+7.),H(i+19.)))/24.*px;
      r+=vec3(.95,.96,1.)*step(.45,s)*smoothstep(1.9+s,.4,length(z)*1000./px)*(.45+.55*sin(t*(.6+s*1.6)+s*50.))*w.z*smoothstep(.02,.3,h)*(.35+.65*H(i+3.));
      // 太陽：低的時候偏橘，落到雲海後面
      vec3 sc=mix(vec3(1.,.66,.34),vec3(1.,.97,.84),w.x);float d=distance(q,sp.xy),b=1.-sea;
      r=mix(r,sc,sp.z*(.55*exp(-d*7.)+.2*exp(-d*2.2))*(1.-.5*sea));r=mix(r,mix(vec3(1.,.88,.6),vec3(1.,.99,.9),w.x),sp.z*smoothstep(.047,.043,d)*b);
      // 月亮：依當天的月相
      vec2 e=(q-mp.xy)/.036;float l=length(e);if(mp.z>.0){vec3 n=vec3(e,sqrt(max(0.,1.-l*l)));float f=smoothstep(-.04,.12,dot(n,ml)),cr=1.-.13*smoothstep(.5,.2,distance(e,vec2(-.25,.2)))-.1*smoothstep(.34,.12,distance(e,vec2(.32,-.25)))-.08*smoothstep(.25,.1,distance(e,vec2(.25,.42)));
       r+=vec3(.5,.58,.85)*exp(-l*.55)*.4*mp.z*w.z*(.3+.7*max(0.,ml.z*.5+.5));r=mix(r,vec3(1.,.97,.86)*cr,smoothstep(1.03,.97,l)*(f+.05*w.z)*mp.z*b);}
      gl_FragColor=vec4(r,1.);}`}));
   m.frustumCulled=false;m.renderOrder=-10;S.add(m);}

  const hemi=new T.HemisphereLight('#cfeeff','#ff9d78',.62);S.add(hemi);
  const sun=new T.DirectionalLight('#ffd9a0',1.18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;S.add(sun);
  const rim=new T.DirectionalLight('#ff8f6b',.35);rim.position.set(20,2,-20);S.add(rim);

  /* 飄動的雲：每朵的大小、高度、速度、方向和壽命都是隨機的，散掉後換一朵新的。
     太陽越高，地面越熱、對流越旺，雲就越多、越大、飄得越快；晚上變少也變慢。受光面朝著太陽或月亮 */
  const NB=20,NF=5,cU={m:{value:TL.load('img/puff.webp')},asp:{value:1},lp:{value:new T.Vector2()},lo:{value:hx('#d98a8c')},hi:{value:hx('#ffe2b0')},gl:{value:hx('#ffb070')},ga:{value:0}};
  const R1=(a,b)=>a+(b-a)*Math.random();let asp=1.6,hz=.4;
  function cloudLayer(n,front){
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.25,0,.5,-.25,0,.5,.25,0,-.5,.25,0],3));g.setIndex([0,1,2,0,2,3]);
    const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=new T.InstancedBufferAttribute(new Float32Array(n*3),3);g.setAttribute('a',a);g.setAttribute('b',b);
    // 後面的雲要在島之前畫，所以放在不透明的那一批，另外開混色
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:front,blending:T.CustomBlending,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthTest:false,depthWrite:false,fog:false,uniforms:cU,
      vertexShader:'attribute vec4 a;attribute vec3 b;uniform float asp;varying vec2 u,q;varying vec3 f;void main(){q=a.xy+position.xy*a.z;f=vec3(a.w,b.y,b.z);vec2 p=position.xy*vec2(1.,2.)+.5;if(b.y<0.)p.x=1.-p.x;u=(vec2(mod(b.x,2.),floor(b.x/2.))+clamp(p,.004,.996))*.5;gl_Position=vec4(q.x/asp*2.,q.y*2.-1.,0.,1.);}',
      fragmentShader:'varying vec2 u,q;varying vec3 f;uniform sampler2D m;uniform vec2 lp;uniform vec3 lo,hi,gl;uniform float ga;void main(){vec4 c=texture2D(m,u);vec3 n=c.rgb*2.-1.;n.x*=f.y;vec2 d=lp-q;float l=dot(normalize(n+vec3(0.,0.,.35)),normalize(vec3(d*1.3,.55)));vec3 r=mix(lo,hi,smoothstep(-.35,.95,l));r=mix(r,gl,ga*exp(-length(d)*3.2)*.6);r=mix(r,hi,f.z);gl_FragColor=vec4(r,c.a*f.x);}'}));
    m.frustumCulled=false;m.renderOrder=front?5:-9;S.add(m);
    const L=[...Array(n)].map((_,i)=>({i,on:0}));
    const born=(c,first)=>{const w=asp/2;c.d=front?1:Math.pow(Math.random(),.8);c.s=front?R1(.5,.85):(.11+.3*c.d)*R1(.7,1.25)*(.8+.45*E.heat);c.y=front?R1(-.43,-.37):.035+.46*c.d*R1(.85,1.1);
      c.v=(front?R1(.004,.012):(.0025+.0125*c.d)*R1(.6,1.5))*(Math.random()<.18?-1:1);c.life=R1(50,140);c.age=first?R1(8,c.life*.8):0;c.x=R1(-w-c.s*.3,w+c.s*.3);c.cell=(Math.random()*4)|0;c.fl=Math.random()<.5?-1:1;c.ph=R1(0,6);c.al=front?R1(.85,.97):R1(.8,1)*(.62+.38*c.d);};
    L.forEach(c=>born(c,true));
    return(dt,t,sh,fade)=>{const w=asp/2,want=front?n:cl(Math.round((6+7*E.heat+2*E.dusk)*cl(asp/1.5,.55,1.2)),3,n),sp=.45+.95*E.heat+.3*E.dusk,gust=1+.35*Math.sin(t*.05)+.2*Math.sin(t*.13+2);
      L.sort((p,q)=>p.d-q.d);
      L.forEach((c,i)=>{c.age+=dt;c.x+=c.v*sp*gust*dt;const out=Math.abs(c.x)>w+c.s*.55;if(c.age>c.life||out)born(c,false);
        const go=c.i<want?1:0;c.on+=cl(go-c.on,-dt/6,dt/6);if(dt===0||c.on0===undefined){c.on=go;c.on0=1;}
        const k=cl(c.age/9)*cl((c.life-c.age)/9),gr=1+.05*Math.sin(t*.11+c.ph)*(.4+E.heat);
        a.setXYZW(i,c.x,hz+c.y+.006*Math.sin(t*.17+c.ph),c.s*gr*(.86+.14*k),k*c.on*c.al*fade);b.setXYZ(i,c.cell,c.fl,front?0:(1-c.d)*.35);});
      a.needsUpdate=b.needsUpdate=true;};}
  const cBack=cloudLayer(NB,false),cFront=cloudLayer(NF,true);

  /* 每秒看一次時間；天空、燈光、雲和燈泡的亮度都跟著變 */
  const P={fog:C3('#c4e8f6','#ffb893','#232d5e'),hs:C3('#e2f3ff','#cfeeff','#8496e6'),hg:C3('#b9c7a0','#ff9d78','#3c3f78'),sun:C3('#fff4dd','#ffd09a','#a9b9ff'),rim:C3('#bcd8ff','#ff8f6b','#5f6fd0')};
  const pal={lo:['#9dbbe0','#d98a8c','#18204a'].map(hx),hi:['#ffffff','#ffe6bd','#6675b4'].map(hx),gl:['#fffbe6','#ffb070','#9aa8e8'].map(hx)};
  const lite=new T.Vector3(),qU={value:1};let envT=-1e9,onTime=()=>{};
  function daylight(dt){const n=performance.now();if(n-envT>1000){envT=n;const d=twNow();env(d);onTime(d);
      const{day:D,dusk:K,night:N}=E,mx=a=>a[0]*D+a[1]*K+a[2]*N;
      mixC(S.fog.color,...P.fog);mixC(hemi.color,...P.hs);mixC(hemi.groundColor,...P.hg);hemi.intensity=mx([.74,.62,.6]);mixC(sun.color,...P.sun);mixC(rim.color,...P.rim);rim.intensity=mx([.25,.35,.3]);
      const si=ss(-5,5,E.sun.e),mu=ss(0,14,E.moon.e),mi=E.night*(.28+.34*E.lit*mu),bySun=si>.02,b=bySun?E.sun:E.moon,up=cl(b.e/50);
      sun.intensity=bySun?.12+1.08*si:Math.max(.12,mi);if(bySun||mu>.01)lite.set(b.x*27,11+20*up,17);else lite.set(-22,26,17);
      for(const k in pal)cU[k].value.set(0,0,0).addScaledVector(pal[k][0],D).addScaledVector(pal[k][1],K).addScaledVector(pal[k][2],N);cU.ga.value=si;
      const lamp=mx([.34,1,1.15]);glowM.forEach((i,m)=>m.emissiveIntensity=i*lamp);qU.value=mx([.12,1,1.25]);sky.w.value.set(D,K,N);}
    // 太陽和月亮在畫面上的位置：東邊（左）升起、西邊（右）落下
    asp=cam.aspect;const oy=cl(.5+(v0.y+.36)*.35,.43,.57);sky.k.value.set(.86*asp/2.83,.86);sky.o.value.set(.5+clock*.0011,oy);hz=.5+(.415-oy)/.86;
    const at=b=>[b.x*asp*.43,hz+(b.e<0?b.e*.012:(.9-hz)*Math.pow(cl(b.e/52),.75))],A=at(E.sun),M=at(E.moon);
    sky.asp.value=cU.asp.value=asp;sky.hz.value=hz;sky.t.value=clock;sky.sp.value.set(...A,ss(-5,-1,E.sun.e));sky.mp.value.set(...M,ss(-2,3,E.moon.e)*(.5*E.day+.8*E.dusk+E.night));sky.ml.value.set(Math.sin(E.ph*TAU),0,-Math.cos(E.ph*TAU));
    if(E.sun.e>-6)cU.lp.value.set(...A);else if(E.moon.e>0)cU.lp.value.set(...M);else cU.lp.value.set(-.3,1.1);
    // 光從畫面上的太陽那邊來，所以轉動島的時候影子會跟著掃過去
    const y=Math.atan2(cam.position.x-ctl.target.x,cam.position.z-ctl.target.z);sun.position.copy(lite).applyAxisAngle(UP,y);rim.position.set(-Math.sign(lite.x||1)*20,2,-20).applyAxisAngle(UP,y);
    cBack(dt,clock,0,1);cFront(dt,clock,0,ss(.5,.85,cam.position.distanceTo(ctl.target)/home.p.distanceTo(home.t)));}
  const UP=new T.Vector3(0,1,0),v0=new T.Vector3();

  /* 燈的光暈：全部放在同一組點裡 */
  const halo=[],hal=(o,s)=>{const e=new T.Object3D();e.userData.halo=s;o.add(e);};const lamp=(p,x,y,z,r=.13,s=1.5)=>{const b=ball(p,r,G('#ffd070',1.1),x,y,z);b.castShadow=false;hal(b,s);return b;};

  /* 共用貼圖和材質 */
  const grassT=tex('grass',1),cliffT=tex('cliff',1),cobT=tex('ground',1);
  const grassM=M('#fff3b0',{map:grassT,roughness:.95}),cliffM=M('#ffe2d2',{map:cliffT,roughness:.92}),cobM=M('#fff0dc',{map:cobT,roughness:.85});
  const cryM=M('#7fdccb',{emissive:'#1fa593',emissiveIntensity:.4,roughness:.18,transparent:true,opacity:.9,flatShading:true});
  const uvFlat=(g,s)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*s,p.getZ(i)*s);return g;};
  const wood=M('#a8683a'),wood2=M('#8a4f2b'),cream=M('#fff0d6'),char=M('#46525c'),org=M('#f08a45'),teal=M('#3fa9a3');

  /* 散在各島的小東西（草叢、石頭、花），最後一次畫完 */
  const bits={bush:[],stone:[],flower:[]},put=(k,x,y,z,s,c,sy=1)=>bits[k].push([x,y,z,s,c,sy]);
  const wob=(a,ph)=>1+.035*Math.sin(a*3+ph)+.025*Math.sin(a*7+ph*2)+.015*Math.sin(a*13);

  /* 浮島：草地邊緣垂下來、岩石往下收尖、鑲著水晶 */
  function rock(p,r,h,o={}){
    const ph=r*7+p.position.x,g=new T.CylinderGeometry(r*.96,r*.05,h,56,18,true),v=g.attributes.position,u=g.attributes.uv,rep=Math.max(3,Math.round(r*.95));
    for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i),k=Math.max(0,.5-v.getY(i)/h),a=Math.atan2(z,x),bul=1+.62*Math.sin(Math.pow(k,.8)*Math.PI)*(.62+.2*Math.sin(a*3+ph)+.12*Math.sin(a*8+k*7)+.06*Math.sin(a*17+k*19));
      const q=bul*(k<.12?wob(a,ph):1);v.setXYZ(i,x*q,v.getY(i)-.9*k*k*Math.sin(a*4+ph),z*q);u.setXY(i,u.getX(i)*rep,u.getY(i)*rep*h/(r*5.2));}
    g.computeVertexNormals();
    {const n=g.attributes.normal;for(let j=0;j<=18;j++){const a=j*57,b=a+56,t=new T.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,t.x,t.y,t.z);n.setXYZ(b,t.x,t.y,t.z);}}
    add(p,g,cliffM,0,-h/2-.3,0);
    for(let i=0;i<4;i++){const a=i/4*TAU+ph,e=add(p,new T.ConeGeometry(r*.2,h*.5,12,3),cliffM,Math.cos(a)*r*.55,-h*.62,Math.sin(a)*r*.55);e.rotation.x=Math.PI;}
    const N=o.cry||8;for(let i=0;i<N;i++){const a=i/N*TAU+ph*2,k=.16+rnd()*.42,rr=r*(1-k*.78)*(1+.42*Math.sin(Math.pow(k,.8)*Math.PI)),s=r*(.055+rnd()*.075);
      for(let j=0;j<2;j++){const c=add(p,new T.CylinderGeometry(s*.35,s,s*1.7,6),cryM,Math.cos(a+j*.13)*rr,-h*k-j*s,Math.sin(a+j*.13)*rr);c.scale.setScalar(j?.6:1);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a+j*.5),-.35+j*.5,Math.sin(a+j*.5)).normalize());c.castShadow=false;const t=add(c,new T.ConeGeometry(s*.35,s*.7,6),cryM,0,s*1.2,0);t.castShadow=false;}}
    // 草皮：外緣往下捲
    const L=[[0,0],[r*.7,.02],[r*.95,0],[r*1.02,-.1],[r*1.035,-.3],[r*.99,-.62],[r*.9,-.7]].map(a=>new T.Vector2(...a)).reverse(),lg=new T.LatheGeometry(L,72),lv=lg.attributes.position;
    for(let i=0;i<lv.count;i++){const x=lv.getX(i),y=lv.getY(i),z=lv.getZ(i),a=Math.atan2(z,x),d=Math.hypot(x,z)/r;if(d>.8){const q=wob(a,ph);lv.setXYZ(i,x*q,y<-.4?y-.28*Math.abs(Math.sin(a*11+ph)):y,z*q);}}
    uvFlat(lg,.2);lg.computeVertexNormals();add(p,lg,grassM);
    // 邊緣的灌木、石頭、小花；避開吊橋那一側和指定的空位
    const cx=p.position.x,cy=p.position.y,cz=p.position.z,skip=o.skip||(()=>false),n=Math.round(r*(o.den||9));
    for(let i=0;i<n;i++){const a=rnd()*TAU,d=r*(.8+rnd()*.14);if(skip(a,d/r))continue;const x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,t=rnd();
      if(t<.34){const s=.16+rnd()*.22;put('bush',x,cy+s*.55,z,s,['#6fae35','#4f9a3c','#83bb3f','#3f9478'][(rnd()*4)|0],.88);put('bush',x+s*.9,cy+s*.35,z+s*.3,s*.68,'#7cb83c',.88);}
      else if(t<.62){const s=.12+rnd()*.19;put('stone',x,cy+s*.4,z,s,['#c9b3a4','#b39c92','#dcc6b2'][(rnd()*3)|0],.72);}
      else for(let j=0;j<4;j++)put('flower',x+(rnd()-.5)*.45,cy+.1,z+(rnd()-.5)*.45,.055+rnd()*.03,['#fff3df','#ff8d6b','#ffc64a','#fff3df'][j]);}
  }
  const ISLE_R=14.2,OPEN=ISLES.map(z=>z.deg*Math.PI/180),near=(a,b,w)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<w;

  /* 小門窗 */
  const winM=G('#ffc65a',.95);
  function arch(p,w,h,m,x,y,z,d=.08){const s=new T.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI);s.lineTo(-r,0);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:12});return add(p,g,m,x,y,z);}
  function door(p,a,r,y,w,h,fr=org){const g=grp(p);g.rotation.y=a;arch(g,w+.16,h+.08,fr,0,y,r-.06,.12);arch(g,w,h,winM,0,y,r-.03,.12);return g;}

  /* 中央廣場：石板地、發光星星燈塔 */
  const plaza=grp(S);
  rock(plaza,7,10,{cry:11,den:12,skip:(a)=>OPEN.some(b=>near(a,b,.17))});
  {const p=plaza;const g=add(p,uvFlat(new T.CylinderGeometry(5.7,5.8,.16,64),.17),cobM,0,.06,0);g.castShadow=false;
   const e=add(p,new T.TorusGeometry(5.72,.13,8,72),M('#e8c39a'),0,.1,0);e.rotation.x=Math.PI/2;
   for(let i=0;i<8;i++){const a=i/8*TAU,s=new T.Shape();s.moveTo(1.7,-.42);s.lineTo(3.15,0);s.lineTo(1.7,.42);s.lineTo(1.7,-.42);const q=new T.ShapeGeometry(s);q.rotateX(-Math.PI/2);const o=add(p,q,M(i%2?'#4fb3ac':'#f39a62'),0,.155,0);o.rotation.y=a+.39;o.castShadow=false;}
   const t=grp(p,0,.1,0),tier=(r0,r1,y,h)=>cyl(t,r1,r0,h,cream,0,y+h/2,0,40),bal=(r,y,m)=>{cyl(t,r,r*.93,.16,m||M('#f3d9b0'),0,y,0,40);const o=add(t,new T.TorusGeometry(r*.97,.035,6,44),m||org,0,y+.34,0);o.rotation.x=Math.PI/2;for(let i=0;i<18;i++){const a=i/18*TAU;cyl(t,.022,.022,.34,cream,Math.cos(a)*r*.97,y+.18,Math.sin(a)*r*.97,5);}};
   tier(1.62,1.42,0,2);bal(1.78,2,teal);tier(1.25,1.08,2.05,1.75);bal(1.42,3.8,org);tier(.98,.84,3.85,1.5);bal(1.16,5.35,teal);
   cyl(t,1.68,1.72,.2,org,0,.12,0,40);add(t,new T.SphereGeometry(.92,32,14,0,TAU,0,Math.PI/2),cream,0,5.4,0);cyl(t,.3,.42,.3,org,0,6.35,0,20);
   [0,1.2,2.4,3.6,4.9].forEach((a,i)=>door(t,a,1.6,.2,i?.42:.62,i?.8:1.15,i%2?teal:org));[.4,1.7,3,4.3,5.6].forEach((a,i)=>door(t,a,1.18,2.55,.36,.75,i%2?org:teal));[0,1.3,2.6,3.9,5.2].forEach((a,i)=>door(t,a,.93,4.2,.32,.66,i%2?teal:org));[.6,2.7,4.8].forEach(a=>door(t,a,.88,5.5,.24,.4));
   // 繞著塔的樓梯
   for(let i=0;i<30;i++){const k=i/29,a=.75+k*4.6,s=box(t,.52,.13,.3,M('#f3d9b0'),Math.sin(a)*(1.72-k*.32),.25+k*3.5,Math.cos(a)*(1.72-k*.32),.04);s.rotation.y=a;}
   const s=dyn(add(p,star(1.25,.34),G('#ffbe3a',.5),0,8,0));hal(s,8);anim.push(k=>{s.rotation.y=Math.sin(k*.5)*.6;s.position.y=8+Math.sin(k*1.4)*.1;});
   // 從塔頂拉到廣場邊的燈串
   for(let i=0;i<6;i++){const a=(OPEN[i]+OPEN[(i+1)%6]+(OPEN[i]-OPEN[(i+1)%6]>Math.PI||OPEN[(i+1)%6]-OPEN[i]>Math.PI?TAU:0))/2,A=new T.Vector3(Math.cos(a)*1.1,5.7,Math.sin(a)*1.1),B=new T.Vector3(Math.cos(a)*5.75,1.75,Math.sin(a)*5.75),C=A.clone().lerp(B,.5);C.y-=1.1;const cv=new T.QuadraticBezierCurve3(A,C,B);
     add(p,new T.TubeGeometry(cv,16,.018,5),wood2);for(let j=1;j<9;j++){const q=cv.getPoint(j/9);lamp(p,q.x,q.y-.07,q.z,.065,.75);}
     post(p,B.x,.05,B.z);const x=Math.cos(a+.2)*5.5,z=Math.sin(a+.2)*5.5;cyl(p,.34,.25,.42,org,x,.3,z,18);put('bush',x,.72,z,.36,'#5aa53c',.95);put('bush',x+.2,.62,z+.16,.22,'#7cb83c',.95);
     const y=Math.cos(a-.2)*5.45,w=Math.sin(a-.2)*5.45,b=grp(p,y,.1,w);b.rotation.y=-a+Math.PI/2;box(b,1,.09,.36,wood,0,.36,0,.03);box(b,1,.34,.08,wood,0,.62,.17,.03);[-.38,.38].forEach(q=>box(b,.09,.36,.3,wood2,q,.18,0,.02));}}
  function post(p,x,y,z,h=1.55){const w=box(p,.17,h,.17,wood2,x,y+h/2,z,.04);box(p,.32,.08,.32,wood,x,y+h,z,.03);lamp(p,x,y+h+.2,z,.15,2.1);const c=add(p,new T.ConeGeometry(.24,.2,4),wood,x,y+h+.46,z);c.rotation.y=.785;return w;}

  /* 時間看板：顯示台灣現在的時間 */
  {const c=document.createElement('canvas');c.width=512;c.height=300;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;const fm=new T.MeshStandardMaterial({map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.2,roughness:.9});
   const g=grp(plaza,-3.4,.1,3.55);g.rotation.y=-.1;g.scale.setScalar(1.35);[-.95,.95].forEach(a=>{box(g,.17,2.7,.17,wood2,a,1.35,0,.05);ball(g,.13,org,a,2.78,0);});box(g,2.6,1.6,.2,teal,0,1.9,0,.09);
   [0,Math.PI].forEach(a=>{const q=dyn(grp(g));q.rotation.y=a;const f=add(q,new T.PlaneGeometry(2.36,1.38),fm,0,1.9,.106);f.castShadow=false;});
   const F='"Chiron GoRound TC","Noto Sans TC",sans-serif';let key='';
   const paint=(d,force)=>{const h=String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0'),dt=`${d.getUTCMonth()+1} 月 ${d.getUTCDate()} 日 星期${'日一二三四五六'[d.getUTCDay()]}`;if(!force&&key===h+dt)return;key=h+dt;
     x.fillStyle='#fff4df';x.fillRect(0,0,512,300);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#0f5c60';x.font='900 42px '+F;x.fillText('台灣現在時間',256,52);x.fillStyle='#e2553a';x.font='900 150px '+F;x.fillText(h,256,158);x.fillStyle='#35595a';x.font='700 38px '+F;x.fillText(dt,256,256);t.needsUpdate=true;
     $('#now').textContent=`台灣時間 ${h}`;};
   onTime=d=>{paint(d);fm.emissiveIntensity=.1+.3*E.dusk+.5*E.night;};
   if(document.fonts)Promise.all(['900','700'].map(w=>document.fonts.load(w+' 40px '+F,'台灣現在時間月日星期一二三四五六0123456789:'))).then(()=>paint(twNow(),true)).catch(()=>{});}

  /* 吊橋：木板、欄杆繩、燈泡、橋頭燈柱 */
  {const pl=[],o=new T.Object3D(),br=grp(S);
   ISLES.forEach((z,q)=>{const a=OPEN[q],ux=Math.cos(a),uz=Math.sin(a),d0=6.3,d1=ISLE_R-z.r+.5,n=Math.round((d1-d0)/.3),y=k=>.1+(z.y)*k-.75*Math.sin(k*Math.PI)*Math.min(1,(d1-d0)/5);
     for(let i=0;i<=n;i++){const k=i/n,d=d0+(d1-d0)*k;o.position.set(ux*d,y(k),uz*d);o.rotation.set(0,-a,(rnd()-.5)*.06);o.scale.set(1,1,.94+rnd()*.12);o.updateMatrix();pl.push(o.matrix.clone());}
     [-1,1].forEach(s=>{const pt=[];for(let i=0;i<=12;i++){const k=i/12,d=d0+(d1-d0)*k;pt.push(new T.Vector3(ux*d-uz*s*.8,y(k)+1.05-.42*Math.sin(k*Math.PI),uz*d+ux*s*.8));if(i%2&&i<12)lamp(br,pt[i].x,pt[i].y-.1,pt[i].z,.085,1);}
       const cv=new T.CatmullRomCurve3(pt);add(br,new T.TubeGeometry(cv,20,.035,6),wood2);[0,12].forEach(i=>post(br,pt[i].x,pt[i].y-1.05,pt[i].z,1.25));[3,6,9].forEach(i=>cyl(br,.02,.02,pt[i].y-y(i/12),wood2,pt[i].x,(pt[i].y+y(i/12))/2,pt[i].z,5));});});
   const im=new T.InstancedMesh(new T.BoxGeometry(.25,.1,1.55),M('#d08f56'),pl.length);pl.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=im.receiveShadow=true;im.frustumCulled=false;S.add(im);statics.push(br);}

  /* 小太空人（小動物或面罩） */
  function buddy(p,x,z,c,kind,s=1){const g=grp(p,x,.07,z);g.scale.setScalar(s);const w=M('#fffaf0');
    cap(g,.2,.16,M(c),0,.42,0);ball(g,.15,w,0,.4,.12).scale.z=.6;[-.1,.1].forEach(a=>cap(g,.075,.08,M(c),a,.12,0));[-1,1].forEach(a=>{const h=cap(g,.06,.16,M(c),a*.24,.46,.03);h.rotation.z=a*.7;});
    box(g,.24,.28,.13,M('#ff8a4c'),0,.48,-.22,.05);
    if(kind==='visor'){ball(g,.25,w,0,.88,0);const v=ball(g,.2,M('#154a78',{roughness:.15,metalness:.2}),0,.88,.09);v.scale.y=.8;}
    else{const f=M({cat:'#f0a35c',rabbit:'#fbf4ea',bear:'#9a6242',frog:'#79c665'}[kind]);ball(g,.25,f,0,.87,0);[-.09,.09].forEach(a=>ball(g,.032,M('#22343a'),a,.9,.235));ball(g,.04,M('#ff9d86'),0,.83,.24);
      [-1,1].forEach(a=>{if(kind==='cat'){const e=add(g,new T.ConeGeometry(.09,.17,8),f,a*.14,1.12,0);e.rotation.z=-a*.25;}else if(kind==='rabbit')cap(g,.05,.22,f,a*.09,1.22,0);else ball(g,.085,f,a*(kind==='bear'?.17:.12),1.09,0);});}
    return g;}
  function rocket(p,x,y,z,s=1){const g=grp(p,x,y,z);g.scale.setScalar(s);const red=M('#e2492f'),pr=[[0,0],[.3,.02],[.46,.5],[.48,1],[.36,1.55]].map(a=>new T.Vector2(...a));add(g,new T.LatheGeometry(pr,28),M('#fff3e0',{side:T.DoubleSide}));
    const n=[[.37,1.52],[.28,1.82],[.12,2.06],[0,2.12]].map(a=>new T.Vector2(...a));add(g,new T.LatheGeometry(n,28),M('#e2492f',{side:T.DoubleSide}));ball(g,.07,red,0,2.16,0);cyl(g,.3,.24,.16,cream,0,-.04,0,20);
    add(g,new T.TorusGeometry(.19,.055,10,24),org,0,1.05,.44);ball(g,.17,M('#3f93b8',{roughness:.15}),0,1.05,.38);for(let i=0;i<3;i++){const f=grp(g);f.rotation.y=i/3*TAU+.5;box(f,.42,.68,.14,red,.52,.18,0,.07).rotation.z=.4;}return g;}
  function tree(p,x,z,s,c=['#6fae35','#86c044','#57993a']){const g=grp(p,x,0,z);g.scale.setScalar(s);cyl(g,.09,.14,.6,wood2,0,.3,0,10);ball(g,.44,M(c[0]),0,.98,0);ball(g,.32,M(c[1]),.27,.8,.14);ball(g,.29,M(c[2]),-.28,.82,-.05);ball(g,.24,M(c[1]),-.08,1.24,.12);return g;}
  function crystal(p,x,y,z,s){[[0,0,1],[.5,.15,.62],[-.45,.2,.7]].forEach(([a,b,k])=>{const c=add(p,new T.CylinderGeometry(.02*s,.24*s*k,1.1*s*k,6),cryM,x+a*s*.5,y+.4*s*k,z+b*s*.5);c.rotation.z=-a*.7;});}
  // 黏土感的石塊：圓角、表面微微起伏
  function clay(p,r,m,x,y,z,sx=1,sy=1,sz=1){const g=new T.IcosahedronGeometry(r,5),v=g.attributes.position,k=x*3+y*5+z;for(let i=0;i<v.count;i++){const a=v.getX(i)/r,b=v.getY(i)/r,c=v.getZ(i)/r,f=q=>Math.sign(q)*Math.pow(Math.abs(q),.72),w=1+.035*Math.sin(a*6+k)*Math.sin(b*7+k)+.03*Math.sin(c*8+k*2);v.setXYZ(i,f(a)*r*.92*w,f(b)*r*.92*w,f(c)*r*.92*w);}
    const n=smooth(g);const o=add(p,n,m,x,y,z);o.scale.set(sx,sy,sz);return o;}
  function smooth(g){const v=g.attributes.position,N={};const nn=new Float32Array(v.count*3),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),key=i=>v.getX(i).toFixed(3)+v.getY(i).toFixed(3)+v.getZ(i).toFixed(3);
    for(let i=0;i<v.count;i+=3){A.fromBufferAttribute(v,i);B.fromBufferAttribute(v,i+1).sub(A);C.fromBufferAttribute(v,i+2).sub(A);B.cross(C);for(let j=0;j<3;j++){const k=key(i+j);(N[k]=N[k]||new T.Vector3()).add(B);}}
    for(let i=0;i<v.count;i++){const n=N[key(i)].clone().normalize();nn.set([n.x,n.y,n.z],i*3);}g.setAttribute('normal',new T.BufferAttribute(nn,3));return g;}
  const flag=(p,x,y,z,m)=>{cyl(p,.03,.03,1.3,wood2,x,y+.65,z,8);const f=dyn(grp(p,x,y+1.12,z));box(f,.5,.32,.04,m,.27,0,0,.015);anim.push(t=>{f.rotation.y=Math.sin(t*2+x)*.35;});};

  const DIVE_AT=[-6.1,-.2,1.1],MARS_AT=[-5.3,1.5,-3.9],MINI_AT=[5.2,-.5,1.9];
  const BUILD={
    /* 合作冒險：發光大拱門，門後坐著紅岩巨像，前面是三個職業 */
    coop(p,z){
      rock(p,4.7,7.5,{skip:a=>near(a,-.52,.3)||near(a,1.2,.75)});
      const st=add(p,uvFlat(new T.CylinderGeometry(3.5,3.6,.2,48),.2),cobM,0,.08,.1);st.castShadow=false;const bs=add(p,new T.TorusGeometry(3.55,.14,8,60),M('#c9603a'),0,.1,.1);bs.rotation.x=Math.PI/2;
      // 巨像
      const red=M('#d8492c',{roughness:.95}),g=dyn(grp(p,-1.75,.15,-1.15)),b=grp(g);g.scale.setScalar(1.12);g.rotation.y=.12;
      clay(b,1,red,0,1.5,0,1.12,1.3,.8);clay(b,.62,red,-.56,2.3,.12,1.05,.75,.95);clay(b,.62,red,.56,2.3,.12,1.05,.75,.95);const hd=grp(b,0,3.2,.12);clay(hd,.5,red,0,0,0,1,1.12,.95);
      [-.17,.17].forEach(x=>ball(hd,.075,G('#ffd36a',1.2),x,.04,.45));
      const arms=[-1,1].map(s=>{const a=grp(b,s*1.2,2.45,0);clay(a,.55,red,0,0,0);clay(a,.42,red,s*.14,-.75,.1,1,1.4,1);const f=clay(a,.38,red,s*.02,-1.35,.62,1,.9,1.6);f.rotation.x=.25;clay(a,.34,red,-s*.12,-1.3,1.15,1.1,.9,1);return a;});
      [-1,1].forEach(s=>{clay(g,.62,red,s*.72,.62,.85,1,.95,1.35);clay(g,.5,red,s*.78,.42,1.62,.95,1.1,.9);});
      const c=add(b,star(.62,.16),G('#ffb43a',.6),0,1.85,.88);hal(c,2.2);
      anim.push(t=>{b.position.y=Math.sin(t*1.2)*.05;hd.rotation.y=Math.sin(t*.5)*.25;arms.forEach((a,i)=>a.rotation.x=Math.sin(t*1.2+i)*.03);c.material.emissiveIntensity=(.55+Math.sin(t*2.4)*.25)*(1-.5*E.day);});
      // 拱門
      const ar=grp(p,1.75,.15,-.35),X=a=>Math.cos(a),R0=2.15,H=1.35;ar.scale.setScalar(.68);ar.rotation.y=-.22;
      const tube=(r,w,m,z0,d)=>{const s=new T.Shape(),i=new T.Path();s.moveTo(-r-w,0);s.lineTo(-r-w,H);s.absarc(0,H,r+w,Math.PI,0,true);s.lineTo(r+w,0);s.lineTo(r,0);s.lineTo(r,H);s.absarc(0,H,r,0,Math.PI);s.lineTo(-r,0);const e=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:.09,bevelSize:.09,bevelSegments:4,curveSegments:28});return add(ar,e,m,0,0,z0);};
      tube(R0,.5,cream,-.5,1);tube(R0-.17,.1,G('#ff9a35',1.05),-.2,.62);
      [.22,.4,.6,.78].forEach(k=>{const a=k*Math.PI,q=grp(ar,X(a)*(R0+.36),H+Math.sin(a)*(R0+.36),0);q.rotation.z=a-Math.PI/2;if(k<.35||k>.7)box(q,1,.46,1.28,char,0,.06,0,.16);});
      [-1,1].forEach(s=>{box(ar,.5,1,1.3,char,s*(R0+.42),.75,0,.16);box(ar,.95,.34,1.5,org,s*(R0+.3),.14,0,.1);lamp(ar,s*(R0-.35),.3,.65,.13,1.6);});
      const bd=cyl(ar,.56,.56,1.35,org,0,H+R0+.32,0,30);bd.rotation.x=Math.PI/2;[1,-1].forEach(s=>{const f=cyl(ar,.44,.44,.06,char,0,H+R0+.32,s*.69,30);f.rotation.x=Math.PI/2;add(ar,star(.3,.07),G('#ffb55e',.5),0,H+R0+.32,s*.75);});
      crystal(p,-3.1,.1,1.5,.8);crystal(p,.35,.15,-2.6,.7);tree(p,-3.7,-.6,1,['#b8322f','#d14a3a','#962a2c']);tree(p,3.1,-2.4,.95);
      const A=buddy(p,-.95,2.6,'#ff8a4c','visor',1.15),B=buddy(p,0,3,'#4aa8dc','visor',1.15),C=buddy(p,.95,2.6,'#26948d','visor',1.15);[A,B,C].forEach(dyn);
      box(A,.07,.85,.05,G('#ffd35c',1),-.42,.85,.1,.02).rotation.z=.5;box(B,.12,.14,.6,char,.26,.5,.28,.04);cyl(C,.03,.03,1.1,cream,.36,.6,.08,8);ball(C,.13,G('#5fe6d6',1),.36,1.22,.08);
      [A,B,C].forEach((o,i)=>anim.push(t=>{o.position.y=.17+Math.abs(Math.sin(t*2+i))*.06;}));
      // 太空站密室逃脫 space-escape：飄在拱門上面的小太空站
      const ss=dyn(grp(p,1.5,5,-1.5)),sp=M('#2a74c9',{roughness:.45}),win=G('#ffd35c',.9);ss.scale.setScalar(.92);
      const hu=cap(ss,.52,2.1,cream,0,0,0);hu.rotation.z=Math.PI/2;[-.75,.75].forEach(x=>{const o=add(ss,new T.TorusGeometry(.55,.09,10,30),org,x,0,0);o.rotation.y=Math.PI/2;});[-.36,0,.36].forEach(x=>ball(ss,.12,win,x,.1,.47));
      const ht=cyl(ss,.36,.42,.34,teal,1.75,0,0,24);ht.rotation.z=Math.PI/2;add(ss,star(.2,.06),G('#ffb55e',.7),0,-.26,.5);
      const bm=cyl(ss,.07,.07,4.4,char,0,.5,0);bm.rotation.x=Math.PI/2;[-1,1].forEach(s=>[-.62,.62].forEach(x=>{box(ss,1.1,.06,1.2,sp,x,.5,s*1.6,.02);box(ss,1.16,.04,.06,cream,x,.52,s*1.6,.01);}));cyl(ss,.03,.03,.7,char,-.9,.75,0);const al=ball(ss,.1,G('#ff5a36',1.4),-.9,1.15,0);
      anim.push(t=>{ss.position.y=5+Math.sin(t*.8)*.12;ss.rotation.set(.22,-.35+Math.sin(t*.25)*.25,.1);al.material.emissiveIntensity=.7+Math.sin(t*3)*.7;});
      return 7;},
    /* 多人對戰：胖胖的充氣拱門、棋盤跑道、掃把、鐘擺球、火箭 */
    versus(p){
      rock(p,4.7,7.5,{skip:a=>near(a,3.27,.35)||near(a,1.35,1.25)});
      const C=['#f08a45','#3fb0aa','#fff0d6','#e8768e','#f3bd3e','#3f86b8'];
      const cv=new T.CatmullRomCurve3([[-3,.32,2.2],[-.6,.32,3.1],[2.2,.4,2.3],[3.1,.75,.1],[1.5,1.15,-1.5],[-1,1.6,-2]].map(a=>new T.Vector3(...a)));
      // 棋盤跑道＋兩邊彩色護條
      const W=.86,N=64,X=6,pos=[],col=[],k1=new T.Color('#fff3df'),k2=new T.Color('#4b8f95');
      const fr=k=>{const q=cv.getPoint(k),t=cv.getTangent(k),l=Math.hypot(t.x,t.z);return[q,-t.z/l,t.x/l];};
      const F=[...Array(N+1)].map((_,i)=>fr(i/N)),P=(f,s,y)=>[f[0].x+f[1]*W*s,f[0].y+y,f[0].z+f[2]*W*s],quad=(a,b,c,d,co)=>{[a,b,c,a,c,d].forEach(q=>{pos.push(...q);col.push(co.r,co.g,co.b);});};
      for(let i=0;i<N;i++){const a=F[i],b=F[i+1];for(let j=0;j<X;j++){const s=j/X*2-1,e=(j+1)/X*2-1;quad(P(a,s,0),P(b,s,0),P(b,e,0),P(a,e,0),(i+j)%2?k1:k2);}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();add(p,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}));
      [-1,1].forEach(s=>{for(let i=0;i<16;i++){const pts=[0,1,2,3,4].map(j=>new T.Vector3(...P(F[i*4+j],s*1.13,.03)));add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),6,.16,10),M(C[[0,1,2][i%3]]));}});
      for(let i=2;i<N;i+=1){const f=F[i],h=f[0].y;if(h>.5)box(p,1.7,h-.05,.25,M('#e9c9a0'),f[0].x,h/2-.04,f[0].z,.03).rotation.y=Math.atan2(-f[2],f[1]);}
      const at=(k,o)=>{const q=cv.getPoint(k),t=cv.getTangent(k);o.position.copy(q);o.rotation.y=Math.atan2(t.x,t.z);return o;};
      // 充氣拱門
      const ar=at(.1,grp(p));for(let i=0;i<13;i++){const a=i/12*Math.PI,o=ball(ar,.47,M(C[[0,2,1,0,5,1,0,2,3,4,5,2,0][i]]),Math.cos(a)*1.55,.2+Math.sin(a)*2.05,0);o.scale.set(1.05,.72,1.05);o.rotation.z=a;}
      add(ar,star(.26,.1),org,-1.02,1.95,.5);add(ar,star(.26,.1),teal,1.08,1.85,.5);flag(ar,0,2.6,0,M('#e8768e'));
      // 兩層掃把
      const sw=at(.36,grp(p));cyl(sw,.3,.4,.2,cream,0,.1,0);cyl(sw,.2,.24,1,teal,0,.6,0);ball(sw,.16,org,0,1.18,0);const br=dyn(grp(sw,0,.0,0));[[.42,'#e2492f','#f3bd3e'],[.82,'#3fb0aa','#f08a45']].forEach(([y,a,b],i)=>{const q=grp(br,0,y,0);q.rotation.y=i*1.57;[[1,a],[-1,b]].forEach(([s,c])=>{const o=cap(q,.09,.85,M(c),s*.6,0,0);o.rotation.z=Math.PI/2;ball(q,.12,cream,s*1.08,0,0);});});anim.push(t=>{br.rotation.y=t*1.5;});
      // 鐘擺球
      const pn=at(.68,grp(p));const pl=cap(pn,.12,2.6,cream,-1.35,1.4,0);cyl(pn,.32,.38,.22,org,-1.35,.05,0);const ta=cap(pn,.11,1.2,cream,-.68,2.85,0);ta.rotation.z=Math.PI/2;ball(pn,.2,org,-1.35,2.86,0);
      const pd=dyn(grp(pn,0,2.8,0));for(let i=0;i<6;i++){const o=add(pd,new T.TorusGeometry(.075,.026,6,12),char,0,-.12-i*.125,0);o.rotation.y=i%2?1.57:0;}
      for(let i=0;i<10;i++){const o=add(pd,new T.SphereGeometry(.46,4,18,i/10*TAU,TAU/10),i%2?teal:cream,0,-1.3,0);o.rotation.z=.4;}anim.push(t=>{pd.rotation.x=Math.sin(t*1.7)*.62;});
      // 終點
      cyl(p,1.1,1.25,.3,org,-1.9,1.72,-2.2);cyl(p,.8,1.05,1.6,cream,-1.9,.8,-2.2);const rk=dyn(rocket(p,-1.9,1.95,-2.2,1.25));anim.push(t=>{rk.position.y=1.98+Math.abs(Math.sin(t*1.1))*.1;});
      [['cat','#4aa8dc'],['rabbit','#ff7043'],['bear','#2bb3a6'],['frog','#ffc53d']].forEach(([k,c],i)=>{const o=dyn(buddy(p,0,0,c,k,.95)),off=(i%2?.32:-.32);anim.push(t=>{const u=.03+((t*.04+i*.13+.12)%1)*.9,q=cv.getPoint(u),d=cv.getTangent(u),l=Math.hypot(d.x,d.z);o.position.set(q.x-d.z/l*off,q.y+Math.abs(Math.sin(t*7+i))*.16,q.z+d.x/l*off);o.rotation.y=Math.atan2(d.x,d.z);});});
      tree(p,.3,.5,.9);tree(p,-2.9,-.6,1);tree(p,1.2,-3.3,.85);flag(p,3.6,0,-1.9,org);flag(p,2.6,0,-2.9,teal);crystal(p,.9,0,.9,.55);
      /* 旁邊的小浮台：怪獸機器人擂台 */
      const ra=grp(p,4.2,-.3,4.1);rock(ra,2.35,3.6,{cry:3,den:4});cyl(ra,1.9,2.02,.42,M('#3f86b8'),0,.21,0,8);cyl(ra,1.72,1.72,.06,cream,0,.45,0,8);add(ra,new T.TorusGeometry(.95,.05,6,40),org,0,.49,0).rotation.x=Math.PI/2;
      const co=[0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*TAU/8)*1.78,Math.sin(i*TAU/8)*1.78]);co.forEach(([x,z],i)=>{cyl(ra,.09,.11,.72,i%2?cream:org,x,.76,z,12);ball(ra,.13,i%2?org:teal,x,1.16,z);const n=co[(i+1)%8];[.76,1].forEach((y,j)=>{const o=cap(ra,.035,1.3,M(j?'#e2492f':'#fff6e6'),(x+n[0])/2,y,(z+n[1])/2);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(n[0]-x,0,n[1]-z).normalize());});});
      [[-1,'#f08a45','#fff0d6'],[1,'#3f86b8','#f3bd3e']].forEach(([s,c,e],i)=>{const o=dyn(grp(ra,s*.78,.48,0));o.rotation.y=-s*1.0;const m=M(c),l=M(e);
        [-1,1].forEach(k=>{cyl(o,.11,.13,.3,char,k*.2,.22,0,12);box(o,.27,.16,.4,l,k*.2,.08,.05,.06);});const b=ball(o,.42,m,0,.72,0);b.scale.set(1.05,1,.9);const tm=ball(o,.27,l,0,.62,.2);tm.scale.z=.7;
        [-1,1].forEach(k=>{ball(o,.12,cream,k*.17,.98,.27);ball(o,.06,char,k*.17,.98,.37);if(i)cyl(o,0,.09,.24,l,k*.22,1.2,0,10);else ball(o,.12,m,k*.28,1.12,0);});
        const f=[-1,1].map(k=>{const a=grp(o,k*.45,.72,.12);cap(a,.08,.2,char,0,0,.1).rotation.x=Math.PI/2;ball(a,.19,l,0,0,.34);return dyn(a);});
        anim.push(t=>{f.forEach((a,k)=>{a.position.z=.12+Math.max(0,Math.sin(t*4+i*1.6+k*Math.PI))*.3;});o.position.x=s*(.78+Math.sin(t*2+i)*.07);o.position.y=.48+Math.abs(Math.sin(t*4+i))*.05;});});
      return 5.4;},
    /* 蓋東西：圓形基地托著迷你星球，半邊荒涼、半邊草地 */
    make(p){
      rock(p,4.3,6.8,{skip:a=>near(a,-1.57,.35)||near(a,1.57,.5)});
      cyl(p,3,3.15,.28,cream,0,.14,0,48);cyl(p,2.3,2.55,.62,cream,0,.58,0,48);const gl=add(p,new T.TorusGeometry(2.44,.06,8,60),G('#ff9a35',1),0,.72,0);gl.rotation.x=Math.PI/2;
      add(p,new T.SphereGeometry(2.3,44,12,0,TAU,0,Math.PI/2),cream,0,.88,0).scale.y=.32;cyl(p,.55,1,.5,M('#f3d9b0'),0,1.65,0);
      for(let i=0;i<10;i++){const a=i/10*TAU+.31;ball(p,.09,org,Math.sin(a)*1.7,1.4,Math.cos(a)*1.7);}
      door(p,0,2.62,.28,.85,.95);[0,1,2].forEach(i=>box(p,1.7-i*.2,.1,.35,M('#f3d9b0'),0,.33-i*.1+.0,3.35-.2*(2-i)+.0,.03));
      const w=dyn(grp(p,0,3.75,0)),r=1.95,q=grp(w);q.rotation.z=-.2;
      const sp=grp(q);ball(sp,r,M('#a9a39c',{roughness:.95}),0,0,0);const gg=new T.SphereGeometry(r+.1,40,24,0,TAU,0,1.6),gv=gg.attributes.position;for(let i=0;i<gv.count;i++){const x=gv.getX(i),y=gv.getY(i),z=gv.getZ(i),a=Math.atan2(z,x);if(y<.35){const e=.16*Math.sin(a*5)+.1*Math.sin(a*9);gv.setY(i,y+e);}}uvFlat(gg,.3);gg.computeVertexNormals();
      const cap2=add(sp,gg,M('#d9e29a',{map:grassT,roughness:.95,side:T.DoubleSide}));sp.rotation.z=1.15;
      const on=(th,ph,f)=>{const g=grp(sp),n=new T.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));g.position.copy(n).multiplyScalar(r+.06);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);f(g);};
      const house=s=>g=>{g.scale.setScalar(s);box(g,.5,.4,.42,cream,0,.2,0,.05);const rf=add(g,new T.CylinderGeometry(.36,.36,.6,3,1,false,Math.PI/2),M('#f08a45',{flatShading:true}),0,.48,0);rf.scale.x=.8;rf.rotation.z=Math.PI/2;arch(g,.15,.25,winM,0,.02,.2,.03);};
      [[.35,1.2,1.1],[.75,2.7,.95],[.8,.2,1],[1.1,1.7,.95],[.9,4.4,.9]].forEach(([a,b,s])=>on(a,b,house(s)));
      [[.55,.7],[.6,2],[1.05,2.4],[.5,3.6],[1.15,1],[.95,5.3],[1.2,3.4],[.2,5]].forEach(([a,b],i)=>on(a,b,g=>tree(g,0,0,.5+i%3*.1)));
      [[2.1,1.2],[1.95,3],[2.3,5]].forEach(([a,b])=>on(a,b,g=>crystal(g,0,-.05,0,.6)));
      [[2.5,2,.3],[2.05,2.1,.2],[2.2,.3,.26],[1.95,4.2,.24]].forEach(([a,b,s])=>on(a,b,g=>{const o=add(g,new T.TorusGeometry(s,s*.3,8,20),M('#b8b1a9'),0,0,0);o.rotation.x=Math.PI/2;}));
      const ri=grp(w);ri.rotation.set(-.12,0,.3);const o1=add(ri,new T.TorusGeometry(2.95,.13,14,72),org,0,0,0);o1.rotation.x=Math.PI/2;o1.scale.z=1.25;const mo=grp(ri);ball(mo,.42,cream,2.95,.05,0);const mb=add(mo,new T.TorusGeometry(.42,.05,8,28),org,2.95,.05,0);mb.rotation.x=Math.PI/2;
      anim.push(t=>{q.rotation.y=Math.sin(t*.16)*1.1;mo.rotation.y=t*.5;});
      buddy(p,-2.2,3,'#4aa8dc','cat',1.05).rotation.y=.4;buddy(p,2.2,3,'#ff7043','rabbit',1.05).rotation.y=-.4;tree(p,-3.5,-.9,1.1);tree(p,3.5,-.7,1);crystal(p,-2.75,.2,.9,.7);crystal(p,2.75,.2,.9,.7);
      /* 旁邊的小浮台：火星小鎮 */
      const mt=grp(p,-5.5,.1,.7);rock(mt,2.35,3.6,{cry:3,den:4,skip:a=>true});const soil=M('#d2693c',{roughness:.95}),sand=M('#b5502c',{roughness:.95}),pane=M('#2c5fa8',{roughness:.3,metalness:.3});
      cyl(mt,2.2,2.32,.24,soil,0,.08,0,40);[[1.55,-1.2,.34],[-1.75,-.85,.4],[-.2,-1.85,.36]].forEach(([x,z,s])=>{ball(mt,s,sand,x,.2,z).scale.y=.7;});[[.35,1.75,.2],[-1.75,.75,.17]].forEach(([x,z,s])=>{const o=add(mt,new T.TorusGeometry(s,s*.3,8,20),sand,x,.2,z);o.rotation.x=Math.PI/2;});
      // 溫室：玻璃圓頂裡種菜
      cyl(mt,.92,1,.26,cream,-.45,.32,-.35,36);cyl(mt,.8,.8,.05,M('#7a4a2c'),-.45,.46,-.35,30);[-.4,0,.4].forEach((x,i)=>[-.4,0,.4].forEach((z,k)=>{ball(mt,.15,M((i+k)%2?'#4f9d34':'#8fcf5a'),-.45+x,.58,-.35+z);}));cyl(mt,.05,.07,.5,wood2,-.45,.7,-.35,8);ball(mt,.26,M('#5fae3c'),-.45,1.02,-.35);
      const gd=add(mt,new T.SphereGeometry(.88,32,14,0,TAU,0,Math.PI/2),new T.MeshStandardMaterial({color:'#cfeeff',transparent:true,opacity:.26,roughness:.08,depthWrite:false}),-.45,.45,-.35);gd.castShadow=false;[0,1,2].forEach(i=>{const o=add(mt,new T.TorusGeometry(.885,.025,6,30,Math.PI),cream,-.45,.45,-.35);o.rotation.y=i*Math.PI/3;});
      // 居住艙和走道
      const hb=add(mt,new T.CapsuleGeometry(.36,.72,8,20),cream,.95,.55,.2);hb.rotation.set(Math.PI/2,0,.5);[-.3,.3].forEach(k=>{const o=add(mt,new T.TorusGeometry(.365,.045,8,26),org,.95-Math.sin(.5)*k,.55,.2+Math.cos(.5)*k);o.rotation.y=-.5;});ball(mt,.17,winM,.68,.62,.72);
      const tu=cap(mt,.15,.5,M('#e8dcc8'),.4,.42,-.05);tu.rotation.z=Math.PI/2;
      // 太陽能板慢慢轉
      [[-1.45,1.05],[-.62,1.45]].forEach(([x,z],i)=>{cyl(mt,.04,.06,.6,char,x,.5,z,8);const o=dyn(grp(mt,x,.84,z));box(o,.76,.05,.5,cream,0,0,0,.02);box(o,.7,.05,.44,pane,0,.012,0,.01);[-.12,.12].forEach(k=>{box(o,.02,.055,.44,cream,k,.014,0,.004);});anim.push(t=>{o.rotation.set(.55,Math.sin(t*.35+i*.3)*.35,0);});});
      // 火箭載著新居民起降
      cyl(mt,.5,.56,.12,char,1.1,.24,-1.0,28);const pr=add(mt,new T.TorusGeometry(.4,.035,8,30),org,1.1,.31,-1.0);pr.rotation.x=Math.PI/2;const mr=dyn(rocket(mt,1.1,.32,-1.0,.62));anim.push(t=>{mr.position.y=.34+Math.max(0,Math.sin(t*.5))*.55;});
      buddy(mt,.45,1.15,'#ffc53d','bear',.7).rotation.y=-.1;const fl=dyn(grp(mt,1.45,.2,1.05));cyl(fl,.025,.025,1,wood2,0,.5,0,8);box(fl,.4,.26,.03,teal,.22,.86,0,.01);anim.push(t=>{fl.rotation.y=Math.sin(t*2)*.3;});
      return 6.3;},
    /* 外星探險：紅色沙地上，六輪探測車繞著長腳生物拍照，旁邊有發光蘑菇和扁扁的甲殼獸 */
    explore(p,z){
      const a0=z.deg*Math.PI/180+Math.PI;rock(p,z.r,6.4,{skip:a=>true});
      const sand=M('#c8604f',{roughness:.95}),sand2=M('#a84a4c',{roughness:.95}),sk=M('#f0a07a'),sk2=M('#8a4a86'),teal2=M('#2f8f9a'),blk=M('#3a3040',{roughness:.9});
      const d=add(p,new T.CylinderGeometry(z.r-.35,z.r-.1,.26,44),sand,0,.1,0);d.castShadow=false;const tr=add(p,new T.TorusGeometry(2.75,.2,6,56),sand2,0,.17,0);tr.rotation.x=Math.PI/2;tr.scale.z=.35;tr.castShadow=false;
      [[-3.1,-1.9,.7],[3.2,-1.6,.55],[.4,-3.5,.75],[-3.3,1.6,.42]].forEach(([x,q,s])=>clay(p,s,sand2,x,.25,q,1.2,.8,1));
      // 長腳生物
      const c=dyn(grp(p,0,.2,0)),b=grp(c,0,2.75,0);ball(b,.62,sk,0,0,0).scale.set(1.05,.8,1.35);ball(b,.5,sk2,0,.2,-.12).scale.set(1.08,.72,1.4);[[.25,.5,.2],[-.22,.52,-.1],[.12,.55,-.42]].forEach(q=>ball(b,.1,G('#ffd36a',.8),...q));
      const nk=grp(b,0,.15,.72);nk.rotation.x=.35;cap(nk,.15,.8,sk,0,.45,0);const hd=grp(nk,0,1,.05);ball(hd,.3,sk,0,0,.05).scale.z=1.25;[-1,1].forEach(s=>{ball(hd,.12,cream,s*.17,.13,.26);ball(hd,.065,M('#22343a',{roughness:.2}),s*.19,.14,.355);cap(hd,.03,.3,sk2,s*.13,.42,-.05).rotation.z=-s*.3;ball(hd,.075,G('#7fe8d8',1),s*.19,.62,-.05);});
      const legs=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([x,q])=>{const l=grp(c,x*.36,2.6,q*.5);l.rotation.set(-q*.1,0,x*.1);cap(l,.1,1.1,sk,0,-.6,0);ball(l,.15,sk2,0,-1.25,0);cap(l,.085,1.05,sk,0,-1.85,0);ball(l,.17,sk2,0,-2.45,.04).scale.y=.6;return l;});
      anim.push(t=>{b.position.y=2.75+Math.sin(t*1.3)*.06;hd.rotation.z=Math.sin(t*.9)*.12;});
      // 六輪探測車：繞著生物開，相機對著牠
      const v=dyn(grp(p)),W=[];v.scale.setScalar(1.12);box(v,.95,.26,1.5,cream,0,.62,0,.1);box(v,1,.1,1.56,org,0,.51,0,.04);box(v,.55,.3,.36,teal2,0,.88,-.5,.07);box(v,.7,.16,.16,char,0,.62,.8,.05);[-.24,.24].forEach(x=>ball(v,.1,G('#ffe08a',1.1),x,.68,.8));
      const dr=buddy(v,0,.12,'#fff0d6','cat',.85);dr.position.y=.5;const gl=ball(v,.33,new T.MeshStandardMaterial({color:'#d8f4ff',roughness:.1,transparent:true,opacity:.28}),0,1.3,.12);gl.castShadow=false;
      cyl(v,.03,.03,.7,char,.32,1.2,-.5,8);const ds=add(v,new T.SphereGeometry(.24,18,8,0,TAU,0,1.15),cream,.32,1.58,-.5);ds.rotation.x=2.4;
      const cm=grp(v,-.36,1.12,.5);cyl(cm,.03,.03,.4,char,0,-.2,0,8);box(cm,.2,.2,.3,char,0,.08,0,.04);const le=cyl(cm,.085,.085,.12,G('#7fe8ff',.7),-.13,.08,0,16);le.rotation.z=Math.PI/2;
      [-1,1].forEach(s=>{const ar=box(v,.07,.08,1.3,char,s*.54,.42,0,.03);[-.62,0,.62].forEach(q=>{const w=dyn(grp(v,s*.68,.25,q)),o=cyl(w,.25,.25,.2,blk,0,0,0,18);o.rotation.z=Math.PI/2;const h=cyl(w,.1,.1,.22,org,0,0,0,10);h.rotation.z=Math.PI/2;for(let i=0;i<8;i++){const k=i/8*TAU;box(w,.21,.05,.09,char,0,Math.cos(k)*.25,Math.sin(k)*.25,.015).rotation.x=k;}W.push(w);});});
      const fl=add(v,star(.2,.04),G('#ffffff',1.6),-.62,1.2,.5);fl.rotation.y=Math.PI/2;dyn(fl);
      // 車往 -角度 方向開，生物在車子左右其中一側，脖子跟著轉過去看
      anim.push(t=>{const a=a0+t*.16,s=t%5;v.position.set(Math.cos(a)*2.75,.2,Math.sin(a)*2.75);v.rotation.y=-a;W.forEach((w,i)=>{w.rotation.x=t*.16*2.75/.28;w.position.y=.25+Math.max(0,Math.sin(a*9+(i%3)*1.4))*.05;});c.rotation.y=Math.PI/2-a+Math.sin(t*.5)*.2;const k=s<.25?1-Math.abs(s-.12)/.13:0;fl.scale.setScalar(Math.max(.001,k*1.6));});
      BUILD.dive(p);BUILD.marsDrive(p);
      // 甲殼獸
      const f=dyn(grp(p,-1.75,.24,.1));const sh=ball(f,.42,M('#d8503a'),0,.2,0);sh.scale.set(1.25,.5,1);[[.2,.36,.12],[-.22,.36,-.05],[0,.4,-.2]].forEach(q=>ball(f,.07,cream,...q));[-1,1].forEach(s=>{ball(f,.08,cream,s*.14,.33,.4);ball(f,.045,blk,s*.14,.34,.465);[-.2,.05,.28].forEach(q=>cap(f,.05,.16,sk,s*.5,.08,q).rotation.z=s*.8);});f.rotation.y=.4;anim.push(t=>{f.position.x=-1.6+Math.sin(t*.5)*.18;f.rotation.z=Math.sin(t*4)*.03;});
      // 發光蘑菇
      [[1.55,.3,1.15],[1.95,-.35,.8],[1.2,-.95,.65],[-.9,-1.6,.95],[-1.5,-1.25,.6],[3.45,.9,.7],[-3.55,-.3,.75],[2,3.1,.55],[-2.1,3,.6]].forEach(([x,q,s],i)=>{const g=grp(p,x,.2,q);g.scale.setScalar(s);cap(g,.1,.7,cream,0,.4,0);const h=add(g,new T.SphereGeometry(.5,20,8,0,TAU,0,1.6),i%2?M('#3fb8ac'):M('#e8628e'),0,.72,0);h.scale.y=.7;add(g,new T.CylinderGeometry(.48,.3,.08,20),G('#ffd98a',.7),0,.71,0);[[0,1.05,.1],[.26,.95,.1],[-.24,.96,.14],[.02,.95,-.28]].forEach(e=>ball(g,.07,G('#fff0b8',.9),...e));});
      [[.7,.35,1.5],[-.6,.35,1.7],[-3.3,.3,.7]].forEach(q=>{const s=add(p,star(.15,.07),G('#ffd23c',1),...q);hal(s,.9);});flag(p,3.35,.1,-.4,org);
      return 5.3;},
    /* 木衛二深潛：外星探險旁邊的小冰山，中間是冰洞，潛艇浮上來再潛下去 */
    dive(p){const q=grp(p,DIVE_AT[0],DIVE_AT[1],DIVE_AT[2]),ice=M('#d9f1f6',{roughness:.5}),ice2=M('#8fd0e2',{roughness:.45}),sea=M('#1d86a8',{roughness:.15,emissive:'#0f5f86',emissiveIntensity:.5}),ye=M('#ffc928',{roughness:.45}),red=M('#e2492f');
      // 冰山：上面平、下面收尖，外圍一圈冰塊
      const pr=[[1.18,.02],[1.3,.2],[2,.2],[2.12,.02],[1.95,-.6],[1.45,-1.5],[.8,-2.4],[.02,-3]].map(a=>new T.Vector2(...a)),b=add(q,new T.LatheGeometry(pr,11),ice);b.material.flatShading=true;
      const w=cyl(q,1.24,1.24,.05,sea,0,.06,0,36);w.castShadow=false;
      [[-1.55,.35,-.75,.42],[-1.1,.5,-1.35,.55],[-.3,.4,-1.72,.4],[1.65,.3,-.5,.32],[.8,.32,-1.5,.36],[-1.75,.26,.35,.26]].forEach(([x,y,z,s],i)=>clay(q,s,i%2?ice2:ice,x,y,z,.85,1.35,.85));
      // 潛艇
      const s=dyn(grp(q,0,.5,0));s.scale.setScalar(.92);const h=ball(s,.5,ye,0,0,-.18);h.scale.set(1,.95,1.35);const g=ball(s,.44,new T.MeshStandardMaterial({color:'#d8f4ff',roughness:.08,transparent:true,opacity:.3}),0,.08,.34);g.castShadow=false;
      const dr=buddy(s,0,.36,'#fff0d6','cat',.5);dr.position.y=-.3;const rg=add(s,new T.TorusGeometry(.45,.05,8,32),char,0,.08,.3);rg.castShadow=false;
      cyl(s,.17,.2,.2,ye,0,.52,-.2,18);cyl(s,.2,.2,.06,red,0,.64,-.2,18);cap(s,.025,.35,char,.05,.84,-.28);
      [-1,1].forEach(k=>{cap(s,.15,.62,ye,k*.6,-.2,-.05).rotation.x=Math.PI/2;ball(s,.09,G('#ffe9a0',1.2),k*.3,.5,.42);});
      [0,1].forEach(k=>{box(s,k?.05:.62,k?.5:.05,.24,red,0,.05,-.86,.02);});
      const pp=dyn(grp(s,0,.02,-1));[0,1,2].forEach(k=>{const l=grp(pp);l.rotation.z=k*TAU/3;box(l,.1,.26,.03,char,0,.15,0,.01);});
      // 水波
      const rs=[0,1].map(()=>{const r=dyn(add(q,new T.TorusGeometry(1,.022,5,40),M('#e6fbff'),0,.1,0));r.rotation.x=Math.PI/2;r.castShadow=false;return r;});
      anim.push(t=>{const c=t%16,k=c<9?0:c<11?(c-9)/2:c<13?1:c<15?1-(c-13)/2:0,e=k*k*(3-2*k);s.position.y=.42+Math.sin(t*1.6)*.05*(1-e)-e*1.75;s.rotation.set(Math.sin(t*1.1)*.05+Math.sin(k*Math.PI)*.18,.75+Math.sin(t*.3)*.3,0);s.visible=e<.98;pp.rotation.z=t*6;rs.forEach((r,i)=>{const u=(t*.45+i*.5)%1;r.scale.set(.55+u*.62,.55+u*.62,1-u*.9);});});},
    /* 火星越野：外星探險旁邊的小片火星，毅力號繞著隕石坑開，機智號在上面跟著飛 */
    marsDrive(p){const q=grp(p,...MARS_AT),soil=M('#c9683c',{roughness:.95}),dark=M('#9a4527',{roughness:.95}),metal=M('#6d7076',{roughness:.5}),gold=M('#d9a441',{roughness:.4,metalness:.3});
      rock(q,2.3,3.4,{cry:2,den:3,skip:a=>true});cyl(q,2.15,2.27,.24,soil,0,.08,0,40);
      // 中間的隕石坑，外圍是沙丘和石頭
      const rim=add(q,new T.TorusGeometry(.62,.2,10,36),soil,0,.2,0);rim.rotation.x=Math.PI/2;rim.scale.z=.8;const pit=cyl(q,.6,.6,.03,dark,0,.21,0,30);pit.castShadow=false;
      [[-1.75,-.7,.3],[1.6,-1,.36],[.3,1.86,.24]].forEach(([x,z,s])=>{const d=ball(q,s,soil,x,.2,z);d.scale.set(1.5,.55,.8);d.rotation.y=x;});[[-.8,-1.75,.2],[1.85,.45,.17],[-1.6,1.05,.15]].forEach(([x,z,s])=>clay(q,s,dark,x,.28,z,1.2,.9,1));
      // 毅力號
      const v=dyn(grp(q)),W=[];v.scale.setScalar(.82);box(v,.62,.24,.9,cream,0,.52,0,.06);box(v,.5,.04,.7,metal,0,.65,.04,.02);const rt=box(v,.26,.26,.3,char,0,.62,-.56,.06);rt.rotation.x=-.5;
      cyl(v,.045,.05,.6,cream,.2,.92,.34,10);box(v,.3,.17,.17,cream,.2,1.28,.36,.05);[-.07,.07].forEach(x=>ball(v,.045,M('#22343a',{roughness:.2}),.2+x,1.28,.45));cyl(v,.13,.13,.03,gold,-.16,.7,-.18,18);
      const ar=grp(v,-.12,.5,.46);cap(ar,.04,.3,cream,0,.06,.16).rotation.x=1.2;cap(ar,.04,.22,cream,0,-.02,.4).rotation.x=2.2;box(ar,.15,.15,.13,metal,0,-.14,.5,.03);
      [-1,1].forEach(s=>{const b=cap(v,.03,.78,cream,s*.38,.36,.02);b.rotation.x=Math.PI/2;[-.42,0,.42].forEach(z=>{const w=grp(v,s*.46,.17,z),c=cyl(w,.17,.17,.17,metal,0,0,0,18);c.rotation.z=Math.PI/2;for(let i=0;i<4;i++){const t=box(w,.18,.345,.035,char,0,0,0,.01);t.rotation.x=i*Math.PI/4;}W.push(w);});});
      // 機智號
      const h=dyn(grp(q));box(h,.17,.15,.17,cream,0,0,0,.03);box(h,.34,.015,.2,M('#2c5fa8',{roughness:.3}),0,.42,0,.005);cyl(h,.015,.015,.4,char,0,.22,0,6);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,z])=>{const l=cap(h,.012,.26,char,x*.12,-.12,z*.12);l.rotation.set(-z*.6,0,x*.6);});
      const ro=[.18,.3].map((y,i)=>{const r=dyn(grp(h,0,y,0));box(r,.95,.012,.07,char,0,0,0,.004);return r;});
      anim.push(t=>{const a=t*.22;v.position.set(Math.cos(a)*1.32,.19,Math.sin(a)*1.32);v.rotation.y=-a;W.forEach(w=>{w.rotation.x=t*.22*1.32/.14;});const b=a+.75;h.position.set(Math.cos(b)*1.15,1.75+Math.sin(t*1.3)*.12,Math.sin(b)*1.15);h.rotation.set(.08,-b,Math.sin(t*.9)*.06);ro[0].rotation.y=t*17;ro[1].rotation.y=-t*17;});},
    /* 重力賽車：有上下坡的小賽道，兩台車一直繞，中間是頒獎台和金獎盃 */
    race(p,z){
      rock(p,z.r,6.2,{skip:a=>true});
      const lawn=add(p,new T.CylinderGeometry(z.r-.3,z.r-.1,.2,44),M('#7cb83c',{roughness:.95}),0,.05,0);lawn.castShadow=false;
      const road=M('#4a4658',{roughness:.9,side:T.DoubleSide}),red=M('#e2402f',{side:T.DoubleSide}),wht=M('#fff6e6',{side:T.DoubleSide}),blk=M('#2c2838',{roughness:.9}),gold=M('#ffc23a',{roughness:.25,metalness:.35});
      const cv=new T.CatmullRomCurve3([[0,.3,3.15],[1.9,.35,2.75],[3.15,.75,1.2],[2.95,1.3,-.9],[1.7,1.95,-2.6],[0,2.1,-3.1],[-1.75,1.55,-2.6],[-3,.8,-.9],[-3.15,.4,1.2],[-1.9,.3,2.75]].map(q=>new T.Vector3(...q)),true),N=96,P=[],Q=[];
      for(let i=0;i<=N;i++){const a=cv.getPointAt(i%N/N),d=cv.getTangentAt(i%N/N);P.push(a);Q.push(new T.Vector3(d.z,0,-d.x).normalize());}
      // 一段一段的帶子：f(i) 決定哪幾段要畫，左右範圍 o0 到 o1
      const strip=(m,o0,o1,y,f)=>{const v=[],u=[],n=[];for(let i=0;i<N;i++){if(!f(i))continue;const c=(j,o)=>[P[j].x+Q[j].x*o,P[j].y+y,P[j].z+Q[j].z*o],a=c(i,o0),b=c(i,o1),d=c(i+1,o1),e=c(i+1,o0);for(const q of[a,b,d,a,d,e]){v.push(...q);u.push(q[0],q[2]);n.push(0,1,0);}}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));return add(p,g,m,0,0,0);};
      const all=()=>true,side=(m,o,f)=>{const v=[],u=[],n=[];for(let i=0;i<N;i++){if(!f(i))continue;const c=(j,y)=>[P[j].x+Q[j].x*o,P[j].y+y,P[j].z+Q[j].z*o],a=c(i,-.16),b=c(i,.07),d=c(i+1,.07),e=c(i+1,-.16),k=Math.sign(o);for(const q of[a,b,d,a,d,e]){v.push(...q);u.push(q[0],q[1]);n.push(Q[i].x*k,0,Q[i].z*k);}}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));return add(p,g,m,0,0,0);};
      strip(road,-.62,.62,0,all).castShadow=true;const odd=i=>(i>>1)%2,ev=i=>!odd(i);
      [[red,odd],[wht,ev]].forEach(([m,f])=>{strip(m,.56,.74,.07,f);strip(m,-.74,-.56,.07,f);side(m,.74,f);side(m,-.74,f);});
      strip(wht,-.03,.03,.012,i=>i%6<3&&i>3&&i<92);strip(G('#7fe8ff',.7),-.3,.3,.016,i=>i>31&&i<36);
      for(let i=6;i<N;i+=8)if(P[i].y>.6)[-.5,.5].forEach(o=>cyl(p,.07,.09,P[i].y-.1,cream,P[i].x+Q[i].x*o,(P[i].y-.1)/2,P[i].z+Q[i].z*o,8));
      // 起點：黑白格地面和拱門
      for(let i=0;i<8;i++)for(let j=0;j<3;j++){const b=box(p,.15,.02,.15,(i+j)%2?blk:wht,-.15+j*.15,.32,2.62+i*.15,.004);b.castShadow=false;}
      [2.2,4.05].forEach(q=>{cyl(p,.1,.12,2,red,0,1.1,q,14);ball(p,.15,gold,0,2.35,q);});box(p,.2,.5,2.2,cream,0,2,3.12,.05);
      for(let i=0;i<10;i++)for(let j=0;j<2;j++)box(p,.23,.2,.2,(i+j)%2?blk:wht,0,1.9+j*.2,2.22+i*.2,.008);
      // 頒獎台和獎盃
      [[0,.85,'#ffc23a'],[-.85,.55,'#cfd6e4'],[.85,.4,'#d8894a']].forEach(([x,h,c],i)=>{box(p,.82,h,.9,cream,x,.15+h/2,-.1,.05);box(p,.86,.1,.94,M(c),x,.17+h,-.1,.03);const s=add(p,star(.17,.05),G('#ffbe3a',.4),x,.15+h*.55,.38);s.scale.z=.6;});
      buddy(p,-.85,-.1,'#4aa8dc','rabbit',.85).position.y=.8;buddy(p,.85,-.1,'#8a6bd8','frog',.85).position.y=.65;
      const cup=dyn(grp(p,0,1.12,-.1));cup.scale.setScalar(1.25);cyl(cup,.22,.27,.16,blk,0,.08,0,20);cyl(cup,.06,.13,.34,gold,0,.32,0,14);add(cup,new T.LatheGeometry([[.02,.46],[.2,.5],[.34,.74],[.38,1.12],[.33,1.12],[.28,.78],[.02,.6]].map(q=>new T.Vector2(...q)),28),gold,0,0,0);[-1,1].forEach(s=>add(cup,new T.TorusGeometry(.17,.04,8,20),gold,s*.4,.9,0));
      const st=add(cup,star(.24,.08),G('#ffbe3a',.7),0,1.5,0);hal(st,1.8);anim.push(t=>{cup.rotation.y=t*.7;});
      // 兩台賽車
      const kart=(c,kind,k0,sp,o)=>{const v=dyn(grp(p)),W=[],m=M(c,{roughness:.35});v.scale.setScalar(.82);box(v,.5,.2,1.3,m,0,.26,0,.08);box(v,.3,.14,.5,m,0,.24,.75,.06);box(v,.9,.05,.24,blk,0,.14,.95,.02);box(v,.8,.16,.6,m,0,.25,-.15,.07);box(v,.95,.05,.26,m,0,.68,-.66,.02);[-.3,.3].forEach(x=>box(v,.05,.34,.12,blk,x,.5,-.64,.01));box(v,.12,.03,1.1,wht,0,.365,.35,.01);
        [-.17,.17].forEach(x=>{const e=cyl(v,.08,.1,.22,blk,x,.32,-.74,12);e.rotation.x=Math.PI/2;const f=add(v,new T.ConeGeometry(.08,.4,10),G('#7fe8ff',1.2),x,.32,-1.02);f.rotation.x=-Math.PI/2;});
        const d=buddy(v,0,-.08,'#fff0d6',kind,.62);d.position.y=.24;
        [[-1,.55,.17],[1,.55,.17],[-1,-.45,.21],[1,-.45,.21]].forEach(([s,q,r])=>{const w=dyn(grp(v,s*.45,r,q)),y=cyl(w,r,r,.18,blk,0,0,0,18);y.rotation.z=Math.PI/2;const h=cyl(w,r*.5,r*.5,.2,wht,0,0,0,5);h.rotation.z=Math.PI/2;W.push(w);});
        const A=new T.Vector3(),B=new T.Vector3();anim.push(t=>{const k=(k0+t*sp+.012*Math.sin(t*.6+k0*9)+1)%1;cv.getPointAt(k,A);cv.getTangentAt(k,B);v.position.set(A.x+B.z*o,A.y+.02,A.z-B.x*o);v.rotation.set(-Math.asin(B.y),Math.atan2(B.x,B.z),0,'YXZ');W.forEach(w=>{w.rotation.x=t*sp*110;});});};
      kart('#ff7a2e','cat',.1,.055,.27);kart('#2f8fe0','bear',.02,.055,-.27);kart('#e8487e','rabbit',.55,.055,.05);
      flag(p,-3.75,.1,2.1,red);flag(p,3.8,.1,2,org);[[-2,.3,.6],[2,.3,.5],[1.5,.3,-1.4]].forEach(q=>{const s=add(p,star(.14,.07),G('#ffd23c',1),...q);hal(s,.8);});tree(p,-1.5,-1.35,.7);tree(p,1.9,-.35,.55);
      return 4.7;},
    /* 輕鬆玩：兩顆小星球，貓郵差站在大的上面，把包裹拋給小的那顆 */
    easy(p,z){
      rock(p,z.r,5.8,{skip:a=>true});
      const lawn=add(p,new T.CylinderGeometry(z.r-.3,z.r-.1,.2,44),M('#8fcf5a',{roughness:.95}),0,.05,0);lawn.castShadow=false;
      const red=M('#e2402f',{roughness:.5}),gold=M('#ffc23a',{roughness:.3,metalness:.3}),blue=M('#2355a8'),kraft=M('#d9a066'),pink=M('#ff9fc4'),wht=M('#fff6e6'),blk=M('#22343a');
      const parcel=(q,s)=>{const g=grp(q);g.scale.setScalar(s);box(g,.6,.5,.6,kraft,0,0,0,.05);box(g,.63,.53,.12,red,0,0,0,.02);box(g,.12,.53,.63,red,0,0,0,.02);[-1,1].forEach(k=>{const t=add(g,new T.TorusGeometry(.1,.04,8,16),red,k*.1,.33,0);t.rotation.z=-k*.4;});return g;};
      // 有草、有花的大星球
      const A=new T.Vector3(-1.05,2.05,-.35),B=new T.Vector3(1.95,3.15,-.2),wa=dyn(grp(p,A.x,A.y,A.z)),wb=dyn(grp(p,B.x,B.y,B.z)),up=new T.Vector3(0,1,0);
      cyl(p,.55,.95,.5,cream,A.x,.35,A.z,30);const cr=add(p,new T.TorusGeometry(.72,.12,10,36),org,A.x,.62,A.z);cr.rotation.x=Math.PI/2;
      ball(wa,1.4,M('#6cc04a',{roughness:.9}),0,0,0);const ga=dyn(grp(wa)),on=(g,r,a,b)=>{const u=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)),q=grp(g);q.position.copy(u).multiplyScalar(r);q.quaternion.setFromUnitVectors(up,u);return q;};
      [[.4,.25],[2.4,.15],[4.2,.35],[5.4,-.1]].forEach(([a,b],i)=>{const q=on(ga,1.36,a,b);cyl(q,.05,.07,.3,wood2,0,.14,0,8);ball(q,.24,M('#4f9d34'),0,.46,0);ball(q,.17,M('#86c044'),.15,.38,.05);});
      [[1.2,.5],[1.8,.05],[.9,-.2],[3.3,.55],[1.5,-.45],[4.9,.5],[2.9,-.2]].forEach(([a,b],i)=>{const q=on(ga,1.39,a,b),c=M(['#ff6f9f','#ffd23c','#fff6e6','#8a6bd8'][i%4]);for(let k=0;k<5;k++)ball(q,.055,c,Math.cos(k*1.257)*.08,.05,Math.sin(k*1.257)*.08);ball(q,.05,gold,0,.08,0);});
      // 郵差：戴帽子、背郵包
      const man=buddy(wa,0,0,'#3fb0e8','cat',1.15);dyn(man);man.position.y=1.38;man.rotation.y=.55;cyl(man,.2,.24,.13,blue,0,1.13,0,20);const br=cyl(man,.2,.2,.03,blue,0,1.07,.12,20);br.scale.x=.9;ball(man,.045,gold,0,1.14,.23);box(man,.12,.26,.3,M('#b8733a'),.3,.4,.05,.04);
      // 粉紅小星球和等包裹的朋友
      ball(wb,.8,pink,0,0,0);[[.8,.2],[2.2,-.3],[1.4,-.1],[4,.3]].forEach(([a,b])=>{const q=on(wb,.74,a,b);ball(q,.17,M('#ffc6dc'),0,0,0).scale.y=.5;});const rg=add(wb,new T.TorusGeometry(1.18,.07,8,48),G('#ffe08a',.5),0,0,0);rg.rotation.set(1.35,.25,0);
      const oc=dyn(grp(wb,0,.76,0));ball(oc,.32,M('#a878e8'),0,.42,0);for(let i=0;i<6;i++){const a=i*1.047;const l=cap(oc,.07,.16,M('#a878e8'),Math.cos(a)*.24,.1,Math.sin(a)*.24);l.rotation.set(Math.sin(a)*.8,0,-Math.cos(a)*.8);}[-1,1].forEach(s=>{ball(oc,.07,wht,s*.12,.47,.27);ball(oc,.042,blk,s*.12,.47,.325);ball(oc,.045,M('#ff9db5'),s*.22,.36,.22);});
      cyl(p,.05,.09,B.y-.9,cream,B.x,(B.y-.8)/2,B.z,10);cyl(p,.3,.4,.16,org,B.x,.2,B.z,20);
      // 包裹沿著弧線飛過去，路上有星星
      const cv=new T.QuadraticBezierCurve3(new T.Vector3(A.x+.25,A.y+2.95,A.z),new T.Vector3(.95,6.7,-.3),new T.Vector3(B.x-.05,B.y+1.45,B.z));
      const bx=dyn(grp(p));parcel(bx,.85);const ST=[.3,.52,.74].map(k=>{const s=dyn(add(p,star(.19,.08),G('#ffd23c',1),0,0,0));s.position.copy(cv.getPoint(k));hal(s,1);return[s,k];});[.15,.22,.38,.45,.6,.67,.82,.89].forEach(k=>{const q=cv.getPoint(k);ball(p,.045,G('#ffffff',1),q.x,q.y,q.z).castShadow=false;});
      anim.push(t=>{const c=(t*.24)%1,k=cl(c/.72),fl=c<.72;cv.getPoint(k,bx.position);bx.rotation.set(k*5,k*4,0);bx.scale.setScalar(fl?1:Math.max(.001,1-(c-.72)*14));ST.forEach(([s,q],i)=>{s.rotation.y=t*1.5+i;s.scale.setScalar(fl&&k>q?.001:1);});oc.position.y=.76+(fl?Math.sin(t*2)*.02:Math.abs(Math.sin(t*9))*.2);man.rotation.z=c<.1?-.18*(1-c/.1):0;ga.rotation.y=Math.sin(t*.2)*.25;});
      // 郵筒、包裹堆、小信封
      const mb=grp(p,.65,.15,2.45);cyl(mb,.36,.38,1.05,red,0,.62,0,28);ball(mb,.37,red,0,1.14,0).scale.y=.6;cyl(mb,.42,.42,.12,blk,0,.06,0,28);cyl(mb,.4,.4,.07,wht,0,1.1,0,28);box(mb,.42,.09,.08,blk,0,.92,.34,.03);const en=box(mb,.3,.22,.04,wht,0,.62,.37,.015);ball(mb,.035,red,0,.62,.395);
      const pile=[[-1.5,.42,2.35,1.05,.2],[-.85,.36,2.75,.8,-.35],[-1.3,.87,2.4,.75,.7],[2.55,.36,1.75,.8,.4]];pile.forEach(([x,y,q,s,a])=>{const b=parcel(p,s);b.position.set(x,y,q);b.rotation.y=a;});
      tree(p,-3,.9,.75);tree(p,3.05,-1.5,.8);tree(p,-2.5,-2.4,.9);flag(p,3.1,.1,.9,blue);flag(p,-3.45,.1,-.7,org);
      BUILD.mini(p);
      return 5.6;},
    /* 迷你火星送貨：輕鬆玩旁邊的一小片火星，玩具車載著番茄繞一圈，停到頭盔小屋門口時窗戶會亮 */
    mini(p){const q=grp(p,...MINI_AT),soil=M('#c9683c',{roughness:.95}),dark=M('#9a4527',{roughness:.95}),wht=M('#f4ecde',{roughness:.5}),teal=M('#1d9a90',{roughness:.45}),red=M('#e2402f',{roughness:.5}),gold=M('#ffc23a',{roughness:.3,metalness:.3}),blk=M('#22343a');
      rock(q,2.35,3.4,{cry:2,den:3,skip:a=>true});cyl(q,2.2,2.32,.24,soil,0,.08,0,40);
      const path=add(q,new T.TorusGeometry(1.5,.2,6,48),dark,0,.17,0);path.rotation.x=Math.PI/2;path.scale.z=.25;path.castShadow=false;
      [[-1.95,.2,.35,.22],[1.9,.2,-.75,.26],[.95,.2,1.98,.16],[-.8,.2,-2,.2],[2.02,.2,.6,.15]].forEach(([x,y,z,s])=>clay(q,s,dark,x,y,z,1,.85,1));
      // 頭盔小屋
      const h=grp(q,0,.2,-.15);h.rotation.y=.35;ball(h,.95,wht,0,.62,0);const rm=add(h,new T.TorusGeometry(.9,.08,8,40),M('#b9b4ae',{roughness:.4,metalness:.4}),0,.06,0);rm.rotation.x=Math.PI/2;
      const vm=new T.MeshStandardMaterial({color:'#7a4312',roughness:.2,metalness:.3,emissive:'#ffb648',emissiveIntensity:0}),v=ball(h,.72,vm,0,.86,.36);v.scale.set(1.08,.66,.95);const vr=add(h,new T.TorusGeometry(.7,.06,8,40),org,0,.83,.62);vr.scale.set(1.06,.62,1);vr.rotation.x=-.22;vr.castShadow=false;
      [-1,1].forEach(s=>{const e=cyl(h,.26,.3,.16,org,s*.95,.72,0,20);e.rotation.z=Math.PI/2;});cyl(h,.02,.03,.5,char,-.4,1.68,-.1,6);ball(h,.06,red,-.4,1.95,-.1);
      const dg=new T.MeshStandardMaterial({color:'#5a2a14',emissive:'#ffb04a',emissiveIntensity:0});box(h,.42,.5,.1,wht,0,.22,.92,.06);box(h,.3,.4,.04,dg,0,.2,.975,.02);const dr=dyn(grp(h,-.15,.2,1));box(dr,.3,.4,.04,red,.15,0,0,.03);ball(dr,.025,gold,.25,0,.04);
      // 玩具車
      const c=dyn(grp(q));c.scale.setScalar(.62);const b=grp(c);box(b,.72,.3,1.2,teal,0,.4,0,.1);box(b,.64,.32,.92,wht,0,.68,-.04,.1);[-1,1].forEach(s=>box(b,.03,.17,.66,blk,s*.32,.7,-.04,.01));box(b,.5,.18,.03,blk,0,.7,.43,.01);[-1,1].forEach(s=>ball(b,.07,G('#ffe9a0',1.1),s*.22,.42,.6).castShadow=false);
      [[-.12,.98,.18],[.12,.98,-.08],[-.08,.98,-.32]].forEach(([x,y,z])=>{ball(b,.16,red,x,y,z);ball(b,.05,M('#4f9d34'),x,y+.15,z);});
      const key=dyn(grp(b,0,.5,-.66));[-1,1].forEach(s=>add(key,new T.TorusGeometry(.1,.03,6,18),gold,s*.11,0,0));
      const wh=[];[-.42,0,.42].forEach(z=>[-1,1].forEach(s=>{const w=dyn(grp(c,s*.4,.2,z)),k=cyl(w,.2,.2,.16,char,0,0,0,16);k.rotation.z=Math.PI/2;const u=cyl(w,.1,.1,.18,gold,0,0,0,12);u.rotation.z=Math.PI/2;box(w,.17,.07,.42,char,0,0,0,.02);wh.push(w);}));
      // 繞一圈 12 秒，門口停 4 秒
      const A0=1.22;anim.push(t=>{const u=t%16,m=cl(u/12),e=m*m*(3-2*m),a=A0+e*TAU,on=u>12?Math.sin((u-12)/4*Math.PI):0,r=1.5,sp=u<12?6*m*(1-m):0;c.position.set(Math.cos(a)*r,.24+Math.abs(Math.sin(t*9))*.015*sp,Math.sin(a)*r);c.rotation.y=-a;wh.forEach(w=>w.rotation.x=e*46);key.rotation.z=t*(1+sp*3);vm.emissiveIntensity=on*1.3;dg.emissiveIntensity=on*1.4;dr.rotation.y=-on*1.7;});},
    /* 空地：圍欄、木吊車、木箱、營火 */
    soon(p,z){
      const a0=z.deg*Math.PI/180+Math.PI;rock(p,z.r,5.2,{cry:6,den:7,skip:a=>near(a,a0,.45)});
      const R=z.r-.5;for(let i=0;i<18;i++){const a=a0+.42+i/17*(TAU-.84);const o=box(p,.17,.72,.17,wood,Math.cos(a)*R,.36,Math.sin(a)*R,.05);if(i<17){const b=a+(TAU-.84)/34;[.3,.56].forEach(y=>{const q=box(p,.09,.1,(TAU-.84)/17*R,wood,Math.cos(b)*R*.995,y,Math.sin(b)*R*.995,.02);q.rotation.y=-b;});}}
      box(p,1.05,.34,1.05,wood,-.5,.2,-.4,.06);[-1,1].forEach(s=>box(p,.16,2.3,.16,wood2,-.5+s*.26,1.35,-.4,.04));const j=dyn(grp(p,-.5,2.5,-.4));box(j,2.5,.2,.2,wood,.65,.1,0,.05);box(j,.55,.42,.5,M('#e8b14a'),-.55,.05,0,.08);cyl(j,.02,.02,1.1,char,1.7,-.5,0,6);const s=grp(j,1.7,-1.3,0);add(s,star(.26,.09),G('#ffbe3a',.5),0,0,0);hal(s,1.4);
      const k=z.deg;anim.push(t=>{j.rotation.y=Math.sin(t*.3+k)*1.1;s.rotation.y=t;});
      box(p,.55,.55,.55,wood,1.1,.28,.7,.05).rotation.y=.4;box(p,.46,.46,.46,wood,.6,.24,1.15,.05).rotation.y=-.3;box(p,.4,.4,.4,wood2,1.05,.75,.75,.05).rotation.y=.9;
      [0,1.05,2.1].forEach(a=>{const l=cap(p,.06,.5,wood2,-1.1,.08,1.1);l.rotation.set(Math.PI/2,0,a);});lamp(p,-1.1,.22,1.1,.14,2.2);return 3.7;}
  };

  ISLES.forEach((z,i)=>{const a=OPEN[i],g=grp(S,Math.cos(a)*ISLE_R,z.y,Math.sin(a)*ISLE_R);z.p=g.position;const n=bits.bush.length;z.h=(BUILD[z.id]||BUILD.soon)(g,z);isles[z.id]=g;statics.push(g);
    if(!z.soon)g.traverse(o=>{if(o.isMesh)o.userData.z=z.id;});});
  statics.push(plaza);

  /* 遠方的小浮石 */
  {const far=grp(S);[[-34,-1,-24,1.5],[31,2,-30,1.8],[36,-5,-12,1.3],[-30,-6,2,1],[-20,4,-38,1.6],[14,-3,-40,1.3]].forEach(([x,y,z,s])=>{const g=grp(far,x,y,z);g.scale.setScalar(s);const c=add(g,new T.ConeGeometry(1,1.7,12,4),cliffM,0,-.95,0);c.rotation.x=Math.PI;const t=ball(g,1.06,grassM,0,-.12,0);t.scale.y=.22;ball(g,.35,M('#6fae35'),.2,.3,0);});statics.push(far);}

  /* 把灌木、石頭、小花一次畫完 */
  {const o=new T.Object3D(),c=new T.Color(),geo={bush:new T.IcosahedronGeometry(1,2),stone:new T.IcosahedronGeometry(1,2),flower:new T.IcosahedronGeometry(1,0)};
   for(const k in bits){const L=bits[k],im=new T.InstancedMesh(geo[k],new T.MeshStandardMaterial({roughness:.9}),L.length);L.forEach(([x,y,z,s,co,sy],i)=>{o.position.set(x,y,z);o.scale.set(s,s*sy,s*(.85+(i%5)*.07));o.rotation.y=i;o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(co));});im.castShadow=k!=='flower';im.receiveShadow=true;im.frustumCulled=false;S.add(im);}}

  /* 往好奇島的飛船 */
  const ship=grp(S,7.1,-.7,10.9);{const g=dyn(grp(ship));g.rotation.y=-.55;const hull=ball(g,1,M('#ff7d54'),0,0,0);hull.scale.set(1.5,.62,.8);const dk=cyl(g,.98,.95,.12,M('#fff1d8'),0,.3,0);dk.scale.set(1.36,1,.74);
    const env=ball(g,1,M('#fff4df'),0,2.2,0);env.scale.set(1.75,.82,.9);[-.75,0,.75].forEach(x=>{const o=add(g,new T.TorusGeometry(.86*Math.sqrt(1-(x/1.75)**2),.07,8,36),M('#0f9a95'),x,2.2,0);o.rotation.y=Math.PI/2;o.scale.set(1.05,.95,1);});
    [[-.9,.35],[.9,.35],[-.9,-.35],[.9,-.35]].forEach(([x,z])=>cyl(g,.03,.03,1.4,M('#0b4a4e'),x,.95,z,6));[0,1,2].forEach(i=>{const f=grp(g,-1.6,2.2,0);f.rotation.x=i*TAU/3;box(f,.6,.55,.08,M('#ff7d54'),-.05,.5,0,.03);});
    const pr=grp(g,-1.6,.05,0);[0,1].forEach(i=>{const b=box(pr,.06,1,.16,M('#fff4df'),0,0,0,.02);b.rotation.x=i*Math.PI/2;});buddy(g,.45,0,'#26948d','bear',.85).position.y=.36;
    for(let i=0;i<5;i++)ball(g,.08,G('#ffe08a',1),-1+i*.5,.12,.79*Math.sqrt(1-((-1+i*.5)/1.6)**2));
    anim.push(t=>{ship.position.y=-.7+Math.sin(t*.9)*.22;g.rotation.z=Math.sin(t*.7)*.03;pr.rotation.x=t*6;});g.traverse(o=>{if(o.isMesh){o.userData.z='boat';picks.push(o);}});}

  /* 不會動的模型依材質併成一個，手機和平板才跑得順 */
  S.traverse(o=>{if(o.userData.dyn)statics.push(o);});
  statics.forEach(root=>{root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),mv=new T.Matrix4();
    const walk=o=>{if(o.userData.dyn)return;if(o.isMesh){const k=o.material.uuid+(o.castShadow?1:0);if(!by.has(k))by.set(k,[]);by.get(k).push(o);}o.children.forEach(walk);};if(root.isMesh)return;root.children.forEach(walk);
    by.forEach(L=>{if(L.length<2)return;const P=[],N=[],U=[],C=[];L.forEach(o=>{let g=o.geometry;if(g.index)g=g.toNonIndexed();else g=g.clone();g.applyMatrix4(mv.multiplyMatrices(inv,o.matrixWorld));P.push(g.attributes.position.array);N.push(g.attributes.normal.array);if(g.attributes.uv)U.push(g.attributes.uv.array);if(g.attributes.color)C.push(g.attributes.color.array);});
      const cat=A=>{const r=new Float32Array(A.reduce((n,a)=>n+a.length,0));let i=0;A.forEach(a=>{r.set(a,i);i+=a.length;});return r;},g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(cat(P),3));g.setAttribute('normal',new T.BufferAttribute(cat(N),3));if(U.length===L.length)g.setAttribute('uv',new T.BufferAttribute(cat(U),2));if(C.length===L.length)g.setAttribute('color',new T.BufferAttribute(cat(C),3));
      const m=new T.Mesh(g,L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=true;m.userData.z=L[0].userData.z;L.forEach(o=>{o.userData.gone=1;});root.add(m);});
    // 併完的零件拿掉；底下還掛著會動的東西就只隱藏自己
    const rm=[];root.traverse(o=>{if(o.userData.gone)rm.push(o);});rm.forEach(o=>{while(o.children.length){const c=o.children[0];o.parent.attach(c);}o.parent.remove(o);});});
  ISLES.forEach(z=>{if(!z.soon)isles[z.id].traverse(o=>{if(o.isMesh)picks.push(o);});});

  /* 光暈 */
  S.traverse(o=>{if(o.userData.halo)halo.push(o);});
  const hp=new Float32Array(halo.length*3),hs=new Float32Array(halo.length*1),hg=new T.BufferGeometry(),hw=new T.Vector3(),hU={h:{value:800}};halo.forEach((o,i)=>hs[i]=o.userData.halo);
  hg.setAttribute('position',new T.BufferAttribute(hp,3));hg.setAttribute('s',new T.BufferAttribute(hs,1));
  {const m=new T.Points(hg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...hU,q:qU},
    vertexShader:'attribute float s;uniform float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.35;gl_Position=projectionMatrix*p;gl_PointSize=min(h*s*1.54/-p.z,400.);}',
    fragmentShader:'uniform float q;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.4);gl_FragColor=vec4(vec3(1.,.66,.26)*a*.62*q,1.);}'}));m.frustumCulled=false;S.add(m);}
  anim.push(()=>{halo.forEach((o,i)=>{o.getWorldPosition(hw);hw.toArray(hp,i*3);});hg.attributes.position.needsUpdate=true;});


  /* 飄浮的小光點 */
  {const n=90,p=new Float32Array(n*3),b=[];for(let i=0;i<n;i++)b.push([(rnd()-.5)*44,-5+rnd()*15,(rnd()-.5)*40,rnd()*6]);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
   const c=canvasTex(32,32,x=>{const q=x.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(0,0,32,32);});
   const pm=new T.PointsMaterial({color:'#ffe9a8',map:c,size:.42,transparent:true,depthWrite:false,blending:T.AdditiveBlending});S.add(new T.Points(g,pm));anim.push(t=>{pm.opacity=1-.75*E.day;b.forEach(([x,y,z,k],i)=>p.set([x+Math.sin(t*.4+k)*.8,y+Math.sin(t*.6+k*2)*.6,z],i*3));g.attributes.position.needsUpdate=true;});}

  /* ---------- 鏡頭 ---------- */
  const ctl=new T.OrbitControls(cam,R.domElement);Object.assign(ctl,{enableDamping:true,dampingFactor:.08,enablePan:false,minDistance:11,maxDistance:170,minPolarAngle:.5,maxPolarAngle:1.5,autoRotate:false});
  const home={p:new T.Vector3(),t:new T.Vector3()};let mv=null,touched=false;
  function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);hU.h.value=R.domElement.height;cam.aspect=w/h;cam.updateProjectionMatrix();
    const k=Math.max(1,1.62/cam.aspect),d=47*Math.min(k,2.8);S.fog.near=d+8;S.fog.far=d+115;home.t.set(0,w<700?2.5:1.2,1.5);home.p.set(0,(w<700?.46:.37)*d,(w<700?.89:.93)*d).add(home.t);if(!touched){cam.position.copy(home.p);ctl.target.copy(home.t);}}
  const go=(p,t)=>{touched=true;mv={s:performance.now(),p0:cam.position.clone(),t0:ctl.target.clone(),p,t};if(reduce)mv.s=-1e9;};
  fly=id=>{const z=ISLES.find(i=>i.id===id);if(!z)return;const d=z.p.clone().setY(0).normalize(),nar=cam.aspect<1?1.75:1;d.x*=.45;d.z=Math.abs(d.z)+.9;d.normalize();if(id==='race')d.set(.8,0,.6);/* 中央的塔會擋住，從旁邊看 */
    const t=z.p.clone();t.y+=nar>1?.4:1.3;if(id==='versus'){t.x+=1.6;t.z+=2;t.y-=nar>1?.6:2.4;}/* 連旁邊的擂台一起看到 */if(id==='make'){t.x-=nar>1?1.9:1;t.y+=nar>1?1.3:0;}/* 連旁邊的火星小鎮一起看到 */if(id==='explore')t.x-=nar>1?1.6:1.8;/* 連旁邊的火星和冰山一起看到 */if(id==='easy'){t.x+=nar>1?1.5:1.6;t.z+=.6;t.y-=.5;}/* 連旁邊的送貨車一起看到 */go(t.clone().add(d.multiplyScalar(19*nar)).setY(t.y+7.5*nar),t);};
  $('#home').onclick=()=>{mark(null);go(home.p.clone(),home.t.clone());};
  R.domElement.addEventListener('wheel',()=>{touched=true;mv=null;},{passive:true});

  /* 招牌 */
  const labs=[];const lab=(tag,cls,txt,v)=>{const e=document.createElement(tag);e.className='lbl '+cls;e.textContent=txt;map.append(e);labs.push([e,v]);return e;};
  ISLES.forEach(z=>{const v=z.p.clone();v.y+=z.h+(z.id==='race'?1.6:.5);if(z.soon)lab('div','soon','即將開放',v);else{const b=lab('button','',z.name,v);b.dataset.z=z.id;b.type='button';b.onclick=()=>pickIsle(z.id);}});
  {const a=lab('a','boat','去好奇島',ship.position.clone().setY(3));a.href=CURIO;a.target='_blank';a.rel='noopener';}

  /* 點選 */
  const ray=new T.Raycaster(),m2=new T.Vector2();let dn=null,hot=null;
  const pick=e=>{m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);const h=ray.intersectObjects(picks,false)[0];return h&&h.object.userData.z;};
  R.domElement.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY];touched=true;mv=null;});
  R.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons){hot=pick(e);R.domElement.style.cursor=hot?'pointer':'grab';}});
  R.domElement.addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>7)return;const z=pick(e);if(z==='boat')$('.lbl.boat').click();else if(z)pickIsle(z);});

  /* 迴圈；太慢就先降解析度、再關陰影 */
  const v=new T.Vector3();let t0=performance.now(),clock=0,qn=0,qs=0,ql=0;
  function draw(dt){clock+=reduce?0:dt;anim.forEach(f=>f(clock));
    ISLES.forEach(z=>{const g=isles[z.id],k=hot===z.id?1.05:1;g.scale.setScalar(g.scale.x+(k-g.scale.x)*.15);});
    if(mv){const k=Math.min(1,(performance.now()-mv.s)/1100),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cam.position.lerpVectors(mv.p0,mv.p,e);ctl.target.lerpVectors(mv.t0,mv.t,e);if(k>=1)mv=null;}
    ctl.update();
    v0.copy(ctl.target).sub(cam.position).normalize();daylight(reduce?0:dt);
    R.render(S,cam);
    labs.forEach(([e,p])=>{v.copy(p).project(cam);const ok=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;e.style.visibility=ok?'':'hidden';if(ok)e.style.transform=`translate(${((v.x+1)/2*innerWidth).toFixed(1)}px,${((1-v.y)/2*innerHeight).toFixed(1)}px) translate(-50%,-100%)`;});}
  function loop(n){if(window.__stop)return;const dt=n-t0;t0=n;draw(Math.min(.1,dt/1000));if(ql<2&&dt<250&&!document.hidden){qs+=dt;if(++qn>=90){if(qs/qn>42){ql++;if(ql===1)R.setPixelRatio(1);else{R.setPixelRatio(.75);sun.castShadow=false;}size();}qn=qs=0;}}requestAnimationFrame(loop);}
  addEventListener('resize',size);size();window.__isl={E,time:s=>{testT=s.match(/(\d+):(\d+)/);envT=-1e9;},draw,R,cam,ctl,go:()=>{if(mv)mv.s=-1e9;}};requestAnimationFrame(loop);return true;
}
let ok=false;try{ok=!!window.THREE&&build();}catch(e){console.error(e);}
if(!ok){const n=document.createElement('p');n.id='nogl';n.textContent='這台裝置沒辦法顯示 3D 小島，請直接點下面的票券進場。';document.body.append(n);}
const fromHash=()=>{const id=location.hash.slice(1);if(ISLES.some(z=>z.id===id&&!z.soon))pickIsle(id);};
addEventListener('hashchange',fromHash);fromHash();
}
