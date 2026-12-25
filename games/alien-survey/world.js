/* 星球表面：地形、天空、植物、石頭、湖、探測車。world 是現在這顆星球。 */
const EDGE=104;
const LOOK=[
 {sky:['#2c1233','#b8485a','#ff9d6e'],sunC:'#ffb27a',sunS:.2,sunDir:[-.72,.2,-.66],light:'#ffab86',li:2.3,hemi:['#e0a3b4','#5a3040',1.55],fog:[45,215],ground:['#b0606a','#f0b98e','#6d4576'],amp:5.5,freq:.021,seed:7,stars:.5},
 {sky:['#0c4458','#4fa3b0','#c4efe4'],sunC:'#fffbe6',sunS:.055,sunDir:[.5,.42,-.75],light:'#eafff6',li:1.7,hemi:['#d6f8f2','#5a8592',1.9],fog:[26,165],ground:['#7fb3b4','#e6f7f2','#4d8492'],amp:13,freq:.024,seed:21,stars:.25}];
const LAKE={x:46,z:-34,r:25,y:-2.6},DARK={x:-52,z:-46,r:27};
const smooth=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t);};
function noise2(seed){const H=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
  return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(H(i,j)*(1-a)+H(i+1,j)*a)*(1-b)+(H(i,j+1)*(1-a)+H(i+1,j+1)*a)*b;};}

let R3,scene,cam,sunL,hemi,skyM,world=null,rockTex;
function initView(cv){
  R3=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();cam=new T.PerspectiveCamera(58,1,.1,900);scene.fog=new T.Fog('#ffffff',40,200);
  hemi=new T.HemisphereLight('#fff','#888',1.5);sunL=new T.DirectionalLight('#fff',2);sunL.castShadow=true;sunL.shadow.mapSize.set(1536,1536);Object.assign(sunL.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:5,far:150});sunL.shadow.bias=-.0008;sunL.shadow.normalBias=.08;scene.add(hemi,sunL,sunL.target);
  rockTex=new T.TextureLoader().load(TEX.rock);rockTex.colorSpace=T.SRGBColorSpace;rockTex.wrapS=rockTex.wrapT=T.RepeatWrapping;rockTex.anisotropy=8;
  skyM=new T.Mesh(new T.SphereGeometry(700,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()},s:{value:new T.Vector3()},sc:{value:new T.Color()},sz:{value:.1},st:{value:.5},dk:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 a,b,c,s,sc;uniform float sz,st,dk;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 q=mix(c,b,smoothstep(0.,.3,y));q=mix(q,a,smoothstep(.18,.85,y));
 float e=acos(clamp(dot(n,s),-1.,1.));q+=sc*exp(-e*3.2)*.28;q=mix(q,sc,1.-smoothstep(sz,sz*1.05+.004,e));
 vec3 g=floor(n*130.);float r=h(g);vec3 f=fract(n*130.)-.5;q+=step(.994,r)*smoothstep(.32,.0,length(f))*smoothstep(.2,.7,y)*st;
 gl_FragColor=vec4(q*(1.-dk*.72),1.);
 #include <colorspace_fragment>
}`}));skyM.renderOrder=-5;skyM.frustumCulled=false;scene.add(skyM);}

/* 合併好的東西一次畫很多個。list 每筆是 [x,z,大小,轉角,下沉] */
function many(g,geo,mat,list,h){const im=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();list.forEach(([x,z,s,r,d=0],i)=>{o.position.set(x,h(x,z)-d,z);o.rotation.set(0,r,0);o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.castShadow=im.receiveShadow=mat===CLAY;im.frustumCulled=false;g.add(im);return im;}

const FLORA={
 /* 沉沉星：又矮又寬 */
 pad:()=>[[lathe([[.001,0],[.5,0],[.36,.3],[.34,.55],[.001,.55]],14),'#d8a08c',at(0,0,0)],[lathe([[.34,.5],[1.5,.62],[1.55,.75],[1.2,.98],[.6,1.12],[.001,1.15]],24),'#8a3450',at(0,0,0)],...[[.5,.4],[-.6,.2],[.1,-.7],[-.4,-.5],[.8,-.3]].map(([x,z])=>[ball,'#c65a68',at(x,1.04-(x*x+z*z)*.12,z,.2,.07,.2)])],
 padG:()=>[[tor(1.42,.06,6.2832,6,30),'#ffcf6a',at(0,.64,0,1,1,1,1.5708)],[tor(.9,.04,6.2832,6,24),'#ffcf6a',at(0,.6,0,1,1,1,1.5708)]],
 moss:()=>[0,1,2,3,4].map(i=>[LOWB,['#3a1f33','#54263c','#6d2f42'][i%3],at(Math.sin(i*1.3)*.5,.06,Math.cos(i*1.3)*.45,.45,.24,.42)]),
 /* 飄飄星：又細又高 */
 reed:()=>[[pipe([[0,0,0],[.25,3,.1],[-.1,6,.1],[.35,9.4,0]],.11,18,7),'#2f8f86',at(0,0,0)],[pipe([[.3,0,.3],[.7,2.2,.5],[.6,4.4,.7],[1,6.3,.7]],.08,14,7),'#46ab98',at(0,0,0)],[pipe([[-.3,0,-.2],[-.5,1.6,-.4],[-.9,3.4,-.4]],.07,10,7),'#46ab98',at(0,0,0)],[ball,'#2f8f86',at(0,0,0,.5,.2,.5)]],
 reedG:()=>[[ball,'#ffa8dd',at(.35,9.7,0,.34,.5,.34)],[ball,'#ffd1ee',at(1,6.55,.7,.26,.38,.26)],[ball,'#ffa8dd',at(-.9,3.6,-.4,.2,.3,.2)]],
 fern:()=>[0,1,2,3,4,5].map(i=>[pipe([[0,0,0],[0,.5,.2],[0,.95,.55],[0,1.1,1]],.05,8,5),i%2?'#ffffff':'#bfe8df',ry(i*1.047)]),
 pillar:()=>{const g=new T.CylinderGeometry(1.5,2.6,17,10,9),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.16*Math.sin(y*.8+a*2)+.1*Math.sin(a*5+y);p.setXYZ(i,p.getX(i)*k,y,p.getZ(i)*k);}g.computeVertexNormals();return[[g,'#456a78',at(0,7.5,0)],[ico(1.9,1),'#557d88',at(.1,16.2,0,1,.6,1)]];},
 /* 車子壓得過去的扁石頭 */
 flat:()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.07*Math.sin(x*5+1)*Math.cos(z*4);p.setXYZ(i,x*k,Math.max(-.3,y)*.42,z*k);}g.computeVertexNormals();return[[g,'#ffffff']];},
 stone:()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.12*Math.sin(x*5+1)*Math.cos(z*4)+.08*Math.sin(y*7+x*3);p.setXYZ(i,x*k,Math.max(-.35,y*k),z*k);}g.computeVertexNormals();return[[g,'#ffffff',at(0,.45,0,1.5,1.1,1.35)],[ico(.45,0),'#e6dfe4',at(.7,1.35,-.2)],[ico(.4,0),'#cfc6d0',at(-.6,1.35,.3)]];}
};
const FG={},flora=k=>FG[k]||(FG[k]=merge(FLORA[k]()));

/* 地面顏色加貼圖 */
const GROUND=new T.MeshLambertMaterial({vertexColors:true});
GROUND.onBeforeCompile=s=>{s.uniforms.tR={value:rockTex};s.vertexShader='varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;');
  s.fragmentShader='uniform sampler2D tR;varying vec3 vP,vN;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 w=pow(abs(normalize(vN)),vec3(4.));w/=w.x+w.y+w.z;vec3 k=texture2D(tR,vP.zy*.045).rgb*w.x+texture2D(tR,vP.xz*.045).rgb*w.y+texture2D(tR,vP.xy*.045).rgb*w.z;diffuseColor.rgb*=k*2.05;');};

function buildWorld(p){
  if(world){scene.remove(world.g);world.g.traverse(o=>{if(o.userData.own){o.geometry.dispose();}if(o.isInstancedMesh)o.dispose();});}
  const L=LOOK[p],g=new T.Group(),n1=noise2(L.seed),n2=noise2(L.seed+9),r=rng(L.seed*31+5),lake=p===0?LAKE:null,dark=p===1?DARK:null,solid=[];scene.add(g);
  /* 地面高度：起點附近平坦，外圍是一圈山 */
  const h=(x,z)=>{const d=Math.hypot(x,z);let y=(n1(x*L.freq+50,z*L.freq+50)-.5)*2+(n1(x*L.freq*2.3+9,z*L.freq*2.3+4)-.5)*.7;y=y*L.amp*smooth(6,34,d)+(n2(x*.13+20,z*.13+20)-.5)*.5;
    if(lake){const q=Math.hypot(x-lake.x,z-lake.z);y=y*smooth(20,44,q);if(q<lake.r+5)y-=9*(1-smooth(4,lake.r+5,q));else y=Math.max(y,-1.7);}
    if(dark){const q=Math.hypot(x-dark.x,z-dark.z);y=y*smooth(18,46,q)-4*(1-smooth(16,40,q));}
    return y+smooth(EDGE-9,EDGE+20,d)*(p?21:9)*(.55+.9*n1(x*.045+3,z*.045+8));};
  const W0={g,h,L,lake,dark,solid,p,sunYaw:Math.atan2(L.sunDir[0],L.sunDir[2]),dk:0};
  const N=150,S=300,geo=new T.PlaneGeometry(S,S,N,N);geo.rotateX(-Math.PI/2);const q=geo.attributes.position,C=[],ca=new T.Color(),[c0,c1,c2]=L.ground.map(c=>new T.Color(c));
  for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),y=h(x,z);q.setY(i,y);const m=n2(x*.05+7,z*.05+3),sl=Math.hypot(h(x+1,z)-y,h(x,z+1)-y);ca.copy(c0).lerp(c1,smooth(.48,.72,m)).lerp(c2,Math.max(smooth(.45,1,sl),smooth(.42,.2,m)));if(lake&&y<lake.y+1)ca.lerp(new T.Color('#e8b98f'),smooth(lake.y+1,lake.y-.4,y)*.8);if(dark)ca.multiplyScalar(1-.45*(1-smooth(12,40,Math.hypot(x-dark.x,z-dark.z))));C.push(ca.r,ca.g,ca.b);}
  geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals();const ground=new T.Mesh(geo,GROUND);ground.receiveShadow=true;ground.userData.own=1;g.add(ground);
  if(lake){const w=new T.Mesh(new T.CircleGeometry(lake.r+9,48),new T.MeshPhongMaterial({color:'#39b3c4',emissive:'#0d5a70',transparent:true,opacity:.66,shininess:160,specular:'#ffb48a'}));w.rotation.x=-Math.PI/2;w.position.set(lake.x,lake.y,lake.z);w.userData.own=1;w.receiveShadow=true;g.add(w);W0.water=w;}

  /* 找空地 */
  /* 第一次降落看到的那群生物，旁邊不要長東西 */
  const first=p?[15,-24]:[-13,-17],clear=(x,z,m)=>Math.hypot(x,z)>9&&!(lake&&Math.hypot(x-lake.x,z-lake.z)<lake.r+3)&&!solid.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+m);
  W0.spot=(x,z,sp,m=2)=>{for(let i=0;i<60;i++){const a=x+(r()-.5)*2*sp,b=z+(r()-.5)*2*sp;if(Math.hypot(a,b)<EDGE-12&&clear(a,b,m))return[a,b];}return[x,z];};
  W0.free=(x,z,m)=>Math.hypot(x,z)<EDGE-3&&!(lake&&Math.hypot(x-lake.x,z-lake.z)<lake.r+1)&&!solid.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+m);
  const scatter=(n,f,m=1.5,ok)=>{const a=[];for(let i=0;i<n*20&&a.length<n;i++){const t=r()*6.2832,d=Math.sqrt(r())*(EDGE+6),x=Math.cos(t)*d,z=Math.sin(t)*d;if(!clear(x,z,m)||Math.hypot(x-first[0],z-first[1])<8||Math.hypot(x-first[0]/2,z-first[1]/2)<5||ok&&!ok(x,z))continue;a.push(f(x,z));}return a;};
  const glow=[];
  if(p===0){
    const pads=scatter(75,(x,z)=>{const s=.8+r()*r()*2.4;solid.push({x,z,r:s*.75,cr:s*1.5,or:s*1.1,t:s*1.1});glow.push([x,h(x,z)+s*.7,z,'#ffb84d']);return[x,z,s,r()*6];},3);many(g,flora('pad'),CLAY,pads,h);many(g,flora('padG'),GLOW,pads,h);
    many(g,flora('moss'),CLAY,scatter(320,(x,z)=>[x,z,.5+r()*1.1,r()*6,.05]),h);
  }else{
    const out=(x,z)=>Math.hypot(x-dark.x,z-dark.z)>dark.r-6;
    const pl=[];for(let i=0;i<15;i++){const a=i/15*6.2832,d=dark.r-3+r()*5,x=dark.x+Math.cos(a)*d,z=dark.z+Math.sin(a)*d;if(Math.abs(mod(a-.72+Math.PI,6.2832)-Math.PI)<.34)continue;const s=.85+r()*.5;solid.push({x,z,r:2.5*s,or:1.9*s,t:15*s});pl.push([x,z,s,r()*6,1]);}
    for(let i=0;i<9;i++){const[x,z]=W0.spot(r()*150-75,r()*150-75,20,7);if(!out(x,z))continue;const s=.5+r()*.9;solid.push({x,z,r:2.5*s,or:1.9*s,t:15*s});pl.push([x,z,s,r()*6,1]);}many(g,flora('pillar'),CLAY,pl,h);
    const rd=scatter(95,(x,z)=>{const s=.7+r()*.9;solid.push({x,z,r:.4*s});glow.push([x+.35*s,h(x,z)+9.7*s,z,'#ff8fd8']);return[x,z,s,0];},2.4,out);many(g,flora('reed'),CLAY,rd,h);many(g,flora('reedG'),GLOW,rd,h);
    many(g,flora('fern'),CLAY,scatter(260,(x,z)=>[x,z,.5+r()*.9,r()*6],1,out),h);}
  /* 石頭：躲躲岩就混在裡面 */
  const st=scatter(p?45:60,(x,z)=>{const s=.5+r()*.75;solid.push({x,z,r:1.35*s,cr:1.6*s,or:1.25*s,t:1.45*s});return[x,z,s,r()*6];},2.5),sm=many(g,flora('stone'),CLAY,st,h),sc=[new T.Color(p?'#7fa3aa':'#8d7482'),new T.Color(p?'#9fc0c2':'#a38290')];st.forEach((_,i)=>sm.setColorAt(i,sc[i%2]));
  /* 扁石頭：不擋路，輪子會一個一個爬過去。另外用一組亂數，其他東西的位置才不會變 */
  {const q=rng(p*7+77),b=W0.bumps=[];for(let i=0;i<900&&b.length<150;i++){const near=i<60,x=(q()-.5)*(near?44:190),z=(q()-.5)*(near?44:190),s=.55+q()*.6;if(Math.hypot(x,z)>EDGE-8||Math.hypot(x,z)<4||!clear(x,z,1.2+s)||b.some(e=>Math.hypot(e.x-x,e.z-z)<e.r+s*.7))continue;b.push({x,z,r:s,t:s*.42});}const m=many(g,flora('flat'),CLAY,b.map(e=>[e.x,e.z,e.r,e.x]),h);b.forEach((_,i)=>m.setColorAt(i,sc[i%2]));}
  /* 輪子底下的高度：地面加上扁石頭 */
  W0.wheel=(x,z)=>{let t=0;for(const e of W0.bumps){const dx=x-e.x,dz=z-e.z,R=e.r+.22,d=dx*dx+dz*dz;if(d<R*R)t=Math.max(t,e.t*Math.pow(1-d/(R*R),.6));}return h(x,z)+t;};
  /* 發光植物的光暈，一次畫完 */
  {const b=new T.BufferGeometry(),P=[],K=[],c=new T.Color();for(const[x,y,z,k]of glow){P.push(x,y,z);c.set(k);K.push(c.r,c.g,c.b);}b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('color',new T.Float32BufferAttribute(K,3));const m=new T.Points(b,W0.gm=new T.PointsMaterial({size:p?4.5:5.5,map:HALO,vertexColors:true,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.userData.own=1;m.frustumCulled=false;g.add(m);}
  /* 空中的小光點 */
  {const b=new T.BufferGeometry(),P=[];for(let i=0;i<260;i++)P.push((r()-.5)*90,r()*16,(r()-.5)*90);b.setAttribute('position',new T.Float32BufferAttribute(P,3));const m=new T.Points(b,new T.PointsMaterial({size:.32,map:HALO,color:p?'#ffffff':'#ffd9a0',transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));m.userData.own=1;m.frustumCulled=false;g.add(m);W0.dust=m;}
  /* 天上的鄰居星球 */
  {const pt=canvasTex(128,128,(c,w,hh)=>{const q=rng(p+3),cs=p?['#f5c8dc','#e7a3c4','#fbe3ea','#d58bb4']:['#7a3a63','#9b4f72','#643057','#b76a7e'];for(let y=0;y<hh;){const d=5+q()*18;c.fillStyle=cs[Math.floor(q()*4)];c.fillRect(0,y,w,d+1);y+=d;}}),m=new T.Mesh(new T.SphereGeometry(p?62:38,32,20),new T.MeshLambertMaterial({map:pt,fog:false,transparent:true,opacity:p?.75:.95}));m.position.set(p?-330:300,p?230:250,p?-390:-360);m.rotation.z=.4;m.userData.own=1;g.add(m);if(p){const k=new T.Mesh(new T.RingGeometry(84,125,60),new T.MeshBasicMaterial({color:'#fbe3ea',side:T.DoubleSide,transparent:true,opacity:.5,fog:false}));k.position.copy(m.position);k.rotation.set(1.25,.35,0);k.userData.own=1;g.add(k);}}
  const u=skyM.material.uniforms;u.a.value.set(L.sky[0]);u.b.value.set(L.sky[1]);u.c.value.set(L.sky[2]);u.s.value.set(...L.sunDir).normalize();u.sc.value.set(L.sunC);u.sz.value=L.sunS;u.st.value=L.stars;
  sunL.color.set(L.light);hemi.color.set(L.hemi[0]);hemi.groundColor.set(L.hemi[1]);W0.fogC=new T.Color(L.sky[2]).lerp(new T.Color(L.sky[1]),.35);W0.dirV=new T.Vector3(...L.sunDir).normalize();
  return world=W0;}
/* 每一格更新光線：走進石柱谷會變暗 */
function light(x,y,z,dt){const w=world,L=w.L,k=w.dark?1-smooth(w.dark.r-6,w.dark.r+12,Math.hypot(x-w.dark.x,z-w.dark.z)):0;w.dk+=(k-w.dk)*Math.min(1,dt*2);const d=w.dk;
  sunL.intensity=L.li*(1-d*.93);hemi.intensity=L.hemi[2]*(1-d*.78)*(phase==='title'?1.75:1);scene.fog.color.copy(w.fogC).multiplyScalar(1-d*.86);scene.fog.near=L.fog[0]*(1-d*.6);scene.fog.far=L.fog[1]*(1-d*.45);skyM.material.uniforms.dk.value=d*1.25;
  sunL.target.position.set(x,y,z);sunL.position.set(x,y,z).addScaledVector(w.dirV,70);if(w.dirV.y<.4)sunL.position.y+=22;skyM.position.copy(cam.position);}

/* ---- 探測車 ---- */
function makeRover(a){const o=new T.Group(),q=new T.Group();o.add(q);
  add(q,geoc('rover',()=>{const L=[[rbox(2.1,.55,3.3,.22),CR,at(0,1.05,0)],[rbox(2.2,.16,3.4,.07),OR,at(0,.86,0)],[rbox(1.5,.22,1.1,.1),'#33434f',at(0,1.38,-1.05)],[rbox(1.5,.2,.5,.08),CR2,at(0,1.4,1.2)]];
   for(const k of[-1,1])L.push([cyl(.17,.17,.3,16),'#5b6670',at(k*1.08,.77,.4,1,1,1,0,0,1.5708)],[cyl(.2,.24,.18,16),OR,at(k*.7,1.12,1.68,1,1,1,1.5708)],[rbox(.5,.45,.7,.1),TE,at(k*.75,1.5,-1.1)]);
   L.push([cyl(.05,.06,1.1,8),'#a9afb8',at(.78,1.9,-1.35)],[lathe([[.001,.1],[.3,.16],[.55,.34],[.58,.32],[.32,.1],[.001,0]],20),CR,at(.78,2.45,-1.35,.72,.72,.72,.9)],[cyl(.045,.045,1.15,8),'#a9afb8',at(-.75,1.95,-1.35)],[ball,OR,at(-.75,2.6,-1.35,.12)],[star(.18,.05),'#ffd23f',at(0,1.02,1.66)]);return L;}));
  add(q,geoc('roverG',()=>[-1,1].map(k=>[cyl(.17,.17,.06,16),'#fff6cf',at(k*.7,1.12,1.79,1,1,1,1.5708)])),GLOW);
  const d=makeChar(a,1);d.scale.setScalar(.92);d.position.set(0,1.02,.1);d.userData.bl.visible=false;d.userData.lL.rotation.x=d.userData.lR.rotation.x=-1.4;d.userData.aL.rotation.x=d.userData.aR.rotation.x=-1.1;q.add(d);
  add(q,geoc('seat',()=>[[rbox(.95,1,.2,.09),OR,at(0,1.65,-.62)],[tor(.26,.045,6.2832,8,20),'#33434f',at(0,1.75,.72,1,1,1,-.7)],[cyl(.04,.05,.5,8),'#33434f',at(0,1.52,.86,1,1,1,-.5)]]));
  const wg=geoc('wheel',()=>{const L=[[cyl(.48,.48,.4,20),'#2c343c',at(0,0,0,1,1,1,0,0,1.5708)],[cyl(.28,.28,.44,16),CR,at(0,0,0,1,1,1,0,0,1.5708)],[cyl(.1,.1,.5,10),OR,at(0,0,0,1,1,1,0,0,1.5708)]];for(let i=0;i<14;i++)L.push([box(.42,.08,.09),'#5a6771',mul(new M4().makeRotationX(i*.4488),at(0,.49,0))]);for(let i=0;i<5;i++)L.push([box(.47,.3,.07),'#7f8a94',mul(new M4().makeRotationX(i*1.2566),at(0,.24,0))]);return L;}),wh=[],arms=[];
  /* 搖臂懸吊，跟真的火星車一樣：前輪裝在大搖臂上，中輪和後輪裝在小搖臂上，兩支都能擺動。前後四個輪子會轉向 */
  const AM='#8d98a2',JT='#3b4650';
  for(const k of[-1,1]){const A=new T.Group(),B=new T.Group();A.position.set(k*1.2,1.05,.4);B.position.set(0,-.25,-1.12);A.add(B);o.add(A);
   add(A,geoc('rockA'+k,()=>[[pipe([[0,-.25,-1.12],[0,.04,-.55],[0,.06,0],[0,.2,.5],[k*.2,.33,.95],[k*.32,.33,1.1]],.085,24,8),AM],[cyl(.17,.17,.24,16),OR,at(0,.02,0,1,1,1,0,0,1.5708)],[cyl(.13,.13,.24,14),JT,at(0,-.25,-1.12,1,1,1,0,0,1.5708)],[cyl(.11,.11,.2,14),JT,at(k*.32,.27,1.1)]]));
   add(B,geoc('bogA'+k,()=>[[pipe([[0,-.3,.74],[0,-.06,.36],[0,.02,0],[0,.24,-.4],[k*.18,.53,-.66],[k*.32,.55,-.74]],.075,24,8),AM],[cyl(.1,.1,.3,12),JT,at(k*.06,-.3,.74,1,1,1,0,0,1.5708)],[cyl(.11,.11,.2,14),JT,at(k*.32,.5,-.74)]]));
   const put=(p,y,z,steer)=>{const s=new T.Group();s.position.set(k*.32,y,z);p.add(s);if(steer)add(s,geoc('fork'+k,()=>[[pipe([[0,.78,0],[0,.66,0],[-k*.2,.62,0],[-k*.31,.5,0],[-k*.31,0,0]],.06,20,8),AM],[cyl(.1,.1,.12,12),JT,at(-k*.27,0,0,1,1,1,0,0,1.5708)]]));wh.push({s,w:add(s,wg),steer,x:k*1.52,z:{'1.1':1.5,'0.74':.02,'-0.74':-1.46}[z]});};
   put(A,-.55,1.1,true);put(B,-.3,.74,false);put(B,-.3,-.74,true);arms.push({A,B,k});}
  const sp=new T.SpotLight('#fff1c4',90,46,.5,.55,1.3);sp.position.set(0,1.6,1.7);sp.target.position.set(0,.2,14);q.add(sp,sp.target);
  const beam=new T.Mesh(new T.ConeGeometry(3.1,13,24,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:.16}},vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;uniform float k;void main(){gl_FragColor=vec4(1.,.93,.7,v*v*k);}'}));beam.rotation.x=-1.5708;beam.position.set(0,1.05,8.2);q.add(beam);
  return{o,q,wh,arms,sp,beam,d,pitch:0,roll:0,lift:0};}
