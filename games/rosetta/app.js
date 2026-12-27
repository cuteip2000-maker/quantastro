import * as THREE from './lib/three.module.js';
import {Hop} from './hop.js';
import {Show} from './show.js';
import {Launch,skins} from './launch.js';
import {Sound} from './sound.js';
import {Comet,asteroid,unpack} from './comet.js';
import {BODIES,EVENTS,PHOTOS,REAL,SIM} from './content.js';
const $=i=>document.getElementById(i), U=10, DAY=86400, RAD=Math.PI/180, LIGHT=299792.458, AU=149597870.7;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- vectors in km, double precision, ecliptic J2000
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{const l=len(a)||1;return mul(a,1/l)}, lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9?unit(cross(n,[.3,.9,.1])):unit(w)};
const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};

// ---- time: t = elapsed seconds since liftoff
const LIFT=Date.UTC(2004,2,2,7,17,51), LEAP=[Date.UTC(2006,0,1),Date.UTC(2009,0,1),Date.UTC(2012,6,1),Date.UTC(2015,6,1)];
const utc=t=>{const m=LIFT+t*1000;let n=0;for(const l of LEAP)if(m-n*1000>=l+1000)n++;return new Date(m-n*1000)};
const secs=iso=>{const d=Date.parse(iso);return(d-LIFT)/1000+LEAP.filter(l=>d>=l).length};
const D0=(LIFT-Date.UTC(2000,0,1,12))/864e5+64.184/DAY; // days from J2000 (TDB) at liftoff
const p2=n=>String(n).padStart(2,'0');
const dateText=(t,s=1)=>{const d=utc(t);return `${d.getUTCFullYear()}/${d.getUTCMonth()+1}/${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`+(s?':'+p2(d.getUTCSeconds()):'')};
const num=(x,d=0)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const dist=k=>k<1?num(k*1000)+' 公尺':k<100?num(k,1)+' 公里':k<1e4?num(k)+' 公里':k<1e8?num(k/1e4,k<1e6?1:0)+' 萬公里':num(k/1e8,2)+' 億公里';
const span=s=>s<60?num(s,s<10&&Math.abs(s-Math.round(s))>.05?1:0)+' 秒':s<3600?num(s/60,1)+' 分鐘':s<DAY?num(s/3600,1)+' 小時':num(s/DAY,1)+' 天';

// ---- ephemeris
const T={}; let TEND,G,CA={},TC={},ROT,FLY=[];const PL=['mercury','venus','earth','mars','jupiter','saturn'],DUR=8010;
function hermite(k,t){ // cubic interpolation of JPL state vectors
  const a=k.t;let i=k.i||0;
  if(!(a[i]<=t&&t<=a[i+1])){let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;a[m]<=t?lo=m:hi=m}i=k.i=lo}
  const h=a[i+1]-a[i],x=(t-a[i])/h,A=k.s[i],B=k.s[i+1],x2=x*x,x3=x2*x,p=[0,0,0],v=[0,0,0];
  for(let j=0;j<3;j++){const d=B[j]-A[j],u=A[j+3],w=B[j+3];
    p[j]=A[j]+h*u*(x3-2*x2+x)+d*(3*x2-2*x3)+h*w*(x3-x2);
    v[j]=u*(3*x2-4*x+1)+d/h*(6*x-6*x2)+w*(3*x2-2*x)}
  return {p,v}}
const has=(k,t)=>k&&t>=k.t[0]&&t<=k.t[k.t.length-1], seg=(id,t)=>{const L=T[id];if(L)for(const k of L)if(has(k,t))return k;return null};
const ZERO={p:[0,0,0],v:[0,0,0]},CEN=['earth','mars','steins','lutetia','comet','sun'];
let memoT=NaN,memo={};
const into=(a,v)=>add(add(mul(a.x,v[0]),mul(a.y,v[1])),mul(a.z,v[2])), onto=(a,v)=>[dot(v,a.x),dot(v,a.y),dot(v,a.z)];
function at(b,t){ // heliocentric state
  if(b==='sun')return ZERO;
  if(t!==memoT){memoT=t;memo={}}
  if(memo[b]!==undefined)return memo[b];
  let r=null;
  if(b==='rosetta'){
    if(t<0){const e=at('earth',t),q=pad(t);r={p:add(e.p,q.p),v:add(e.v,q.v)}}
    else for(const f of CEN){const k=seg('rosetta@'+f,t);if(k){const s=hermite(k,t),c=at(f,t);r={p:add(c.p,s.p),v:add(c.v,s.v),f};break}}
  }else if(b==='philae'){
    if(t<TC.sep){const R=at('rosetta',t);r={p:add(R.p,into(attitude(t),[-.000869,0,.001326])),v:R.v}}
    else{const a=axes('comet',t),c=at('comet',t),k=seg('philae@cometfix',t),s=k?hermite(k,t):{p:G.philae.at,v:[0,0,0]};if(HOP&&t>TC.t1-240&&t<TC.t3)s.p=HOP.path(t,s.p);const p=into(a,s.p);r={p:add(c.p,p),v:add(c.v,add(into(a,s.v),cross(mul(a.z,a.rate||0),p))),fix:s.p,vf:s.v}}
  }else if(b==='moon'){for(const f of['launch','earth1','earth2','earth3']){const k=seg('moon@'+f,t);if(k){const s=hermite(k,t),c=at('earth',t);r={p:add(c.p,s.p),v:add(c.v,s.v)}}}}
  else{const k=seg(b+'@sun',b==='comet'?Math.min(t,CEND):t);if(k)r=hermite(k,Math.min(t,k.t[k.t.length-1]))}
  return memo[b]=r}
let CEND=1e12,HOP=null;
const rel=(a,b,t)=>{const x=at(a,t),y=at(b,t);return x&&y&&{p:sub(x.p,y.p),v:sub(x.v,y.v)}};

// ---- body orientation: IAU rotation model; the comet uses its measured attitude
const EPS=23.4392911*RAD, ecl=(x,y,z)=>[x,y*Math.cos(EPS)+z*Math.sin(EPS),-y*Math.sin(EPS)+z*Math.cos(EPS)];
let SLIP=0; // the turning is shown slower while many hours pass every second
function cometSpin(t){const{t0,dt,z,w,r}=ROT,x=clamp((t-t0)/dt,0,w.length-1.0001),i=Math.floor(x),f=x-i,g=f*f,h=g*f;
  let W=w[i]*(2*h-3*g+1)+r[i]*dt*(h-2*g+f)+w[i+1]*(3*g-2*h)+r[i+1]*dt*(h-g);if(t<t0)W=w[0]+r[0]*(t-t0);return{z:unit(lerp(z[i],z[i+1],f)),W,rate:mix(r[i],r[i+1],f)}}
function axes(b,t){
  if(b==='comet'){const{z,W,rate}=cometSpin(t),n=unit(cross([0,0,1],z)),m=cross(z,n),w=W+SLIP,x=add(mul(n,Math.cos(w)),mul(m,Math.sin(w)));return{x,y:cross(z,x),z,rate}}
  const B=BODIES[b],d=D0+t/DAY,TT=d/36525;let [ra,de]=B.pole||[0,90];
  if(b==='earth'){ra=-.641*TT;de=90-.557*TT}
  ra*=RAD;de*=RAD;
  const z=ecl(Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de));
  if(B.of){const s=rel(B.of,b,t);const x=perp(s.p,z);return{x,y:cross(z,x),z}}
  const q=ecl(-Math.sin(ra),Math.cos(ra),0),r=cross(z,q),W=(B.W?(B.W[0]+B.W[1]*d)%360:0)*RAD;
  const x=add(mul(q,Math.cos(W)),mul(r,Math.sin(W)));return{x,y:cross(z,x),z}}
let PADF=null; // launch pad in the turning Earth frame, from the start of the flown path
function site(t){const a=axes('earth',t),z=a.z,q=PADF,la=Math.atan2(q[2]/(1-(1-(6356.752/6378.137)**2)),Math.hypot(q[0],q[1])),lo=Math.atan2(q[1],q[0]);
  const up=into(a,[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)]),east=unit(cross(z,up));return{p:into(a,q),up,east,north:cross(up,east),spin:z}}
const pad=t=>{const s=site(t);return{p:s.p,v:cross(mul(s.spin,7.2921159e-5),s.p)}};
// the spacecraft points its instruments (+Z) at the comet or the body it passes, with the arrays' axis (Y) square to the sun
function attitude(t){const V=at('rosetta',t),s=unit(mul(V.p,-1));let z=perp([0,0,1],s);
  if(t<DUR+4000){const a=rocketAxis(Math.min(t,DUR));z=unit(lerp(a,z,sm(DUR+600,DUR+4000,t)))}
  else{const c=at('comet',t);if(t>TC.near)z=unit(sub(c.p,V.p));else for(const f of FLY){const d=Math.abs(t-f.t);if(d<2*DAY){const o=at(f.b,t),k=1-sm(.5*DAY,2*DAY,d);if(o)z=unit(lerp(z,unit(sub(o.p,V.p)),k))}}}
  let x=perp(s,z);
  if(t>TC.down){const h=height('rosetta',t),w=1-sm(20,260,h);if(w>0){const n=into(axes('comet',t),G.sites.maat.n),y=cross(z,x),q=unit(lerp(y,perp(y,n),w));x=perp(x,q);z=cross(x,q)}} // arrays level with the ground at the end
  return{x,y:cross(z,x),z}}
// ---- three.js scene. The camera always sits at the origin (floating origin) so metres and billions of km coexist
const cv=$('gl'), gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,1e-3,1e12);
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`, OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const loader=new THREE.TextureLoader(); let done=0,total=1;
const tick=()=>{done++;$('load').textContent=`載入彗星、太空船與軌跡 ${Math.min(99,Math.round(done/total*100))}%`};
function tex(n,ext='webp',lin){total++;return new Promise(r=>loader.load(`tex/${n.includes('.')?n:n+'.'+ext}`,x=>{x.colorSpace=lin?THREE.NoColorSpace:THREE.SRGBColorSpace;x.anisotropy=8;x.wrapS=THREE.RepeatWrapping;tick();r(x)},undefined,()=>{tick();r(null)}))}

const VS_P=LV+`varying vec3 vP;varying vec2 vUv;void main(){vP=position;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`;
const FS_P=LF+`uniform sampler2D map,night;uniform vec3 tint,sun,rad;uniform float useMap,useN,amb;varying vec3 vP;varying vec2 vUv;
void main(){\n#include <logdepthbuf_fragment>\n vec3 c=mix(tint,texture2D(map,vUv).rgb*tint,useMap);vec3 p=normalize(vP);vec3 n=normalize(p/rad);float l=dot(n,sun);
 float k=smoothstep(-.03,.12,l)*max(l,.0)*1.12;vec3 o=c*(k+amb);if(useN>.5)o+=texture2D(night,vUv).rgb*vec3(1.,.82,.6)*.7*(1.-smoothstep(-.12,.04,l));
 gl_FragColor=vec4(o,1.);${OUT}}`;
const FS_A=LF+`uniform vec3 c,col,sun;uniform float R,H;varying vec3 vV;void main(){\n#include <logdepthbuf_fragment>\n vec3 d=normalize(vV);float m=max(0.,dot(c,d));vec3 q=d*m-c;float b=length(q),h=(b-R)/H;float a=h>0.?exp(-h*1.4):.05+.95*exp(h*.45);
 float s=smoothstep(-.25,.35,dot(q/b,sun));gl_FragColor=vec4(col*a*s,a*s);${OUT}}`;
const VS_A=LV+`varying vec3 vV;void main(){vec4 q=modelViewMatrix*vec4(position,1.);vV=(inverse(mat3(viewMatrix))*q.xyz);gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`;
const white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
const sphere=new THREE.SphereGeometry(1,192,96), M={};
function makeBody(b){const B=BODIES[b];
  if(b==='comet'){M[b]={mesh:CM.grp,comet:1};scene.add(CM.grp);return}
  const m=new THREE.ShaderMaterial({vertexShader:VS_P,fragmentShader:FS_P,uniforms:{map:{value:white},night:{value:white},useN:{value:0},useMap:{value:0},tint:{value:new THREE.Color(B.color)},sun:{value:new THREE.Vector3()},rad:{value:new THREE.Vector3(B.r,B.rp||B.r,B.r)},amb:{value:.008}}});
  const o={mesh:new THREE.Mesh(sphere,m),m};scene.add(o.mesh);
  if(B.air){const s=new THREE.ShaderMaterial({vertexShader:VS_A,fragmentShader:FS_A,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Vector3()},col:{value:new THREE.Color(B.air[0])},sun:{value:new THREE.Vector3()},R:{value:1},H:{value:B.air[1]*U}}});o.air=new THREE.Mesh(sphere,s);o.air.renderOrder=3;scene.add(o.air)}
  M[b]=o;
  if(B.shape)asteroid(b,B.shape).then(q=>{o.rock=q;q.scale.setScalar(U);scene.add(q)});
  if(B.night)tex(B.night).then(x=>{if(x){m.uniforms.night.value=x;m.uniforms.useN.value=1}});
  if(B.tex)tex(B.tex).then(x=>{if(x){m.uniforms.map.value=x;m.uniforms.useMap.value=1;m.uniforms.tint.value.set(B.tint||'#fff')}})}

// sun
const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fff');r.addColorStop(.12,'#fffdf2');r.addColorStop(.2,'rgba(255,226,170,.42)');r.addColorStop(.5,'rgba(255,190,120,.1)');r.addColorStop(1,'rgba(255,160,90,0)');g.fillStyle=r;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(sun);

// stars and sky
const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{up:{value:new THREE.Vector3(0,0,1)},sun:{value:new THREE.Vector3()},k:{value:0}},
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
  fragmentShader:`uniform vec3 up,sun;uniform float k;varying vec3 d;void main(){vec3 n=normalize(d);float e=max(dot(n,up),0.);vec3 z=vec3(.05,.19,.52),h=vec3(.42,.60,.80);vec3 c=mix(h,z,pow(e,.45));float s=max(dot(n,sun),0.);c+=vec3(1.,.85,.6)*(pow(s,24.)*.28+pow(s,400.)*.8);gl_FragColor=vec4(c*k,1.);${OUT}}`}));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
let stars,milky,cons,conL=[];
function bvColor(bv){const T=4600*(1/(.92*bv+1.7)+1/(.92*bv+.62))/100,c=x=>clamp(x,0,255)/255;const R=T<=66?255:329.7*Math.pow(T-60,-.1332),G=T<=66?99.47*Math.log(T)-161.12:288.12*Math.pow(T-60,-.0755),B=T>=66?255:T<=19?0:138.52*Math.log(T-10)-305.04;return[c(R),c(G),c(B)].map(x=>Math.pow(x,1.9))}
function makeStars(L){const n=L.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n);
  L.forEach(([x,y,z,m,bv],i)=>{p.set([x,y,z],i*3);const f=Math.pow(10,-.4*(m-2.6)),q=clamp(bv,-.35,1.9),k=bvColor(q),b=Math.min(1,.10+Math.pow(f,.5)*1.1);c.set(k.map(v=>v*b),i*3);s[i]=clamp(1.5+2.6*Math.pow(f,.34),1.6,10)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('size',new THREE.BufferAttribute(s,1));
  stars=new THREE.Points(g,new THREE.ShaderMaterial({vertexColors:true,transparent:false,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},pr:{value:1}},vertexShader:`attribute float size;uniform float pr;varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_PointSize=size*pr;}`,fragmentShader:`uniform float k;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.2)*smoothstep(1.,.75,r);gl_FragColor=vec4(c*1.25,k*a);${OUT}}`}));
  stars.renderOrder=-9;stars.frustumCulled=false;scene.add(stars);
  milky=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{map:{value:null},k:{value:0}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader:`uniform sampler2D map;uniform float k;varying vec3 d;void main(){vec3 n=normalize(d);const float C=${Math.cos(EPS)},S=${Math.sin(EPS)};vec3 q=vec3(n.x,n.y*C-n.z*S,n.y*S+n.z*C);vec3 c=texture2D(map,vec2(fract(.5-atan(q.y,q.x)/6.2831853),.5+asin(clamp(q.z,-1.,1.))/3.14159265)).rgb;c=max(c-.02,0.)*.62;gl_FragColor=vec4(c*k,1.);${OUT}}`}));
  milky.renderOrder=-10;milky.frustumCulled=false;milky.visible=false;scene.add(milky);
  tex('milkyway','jpg').then(x=>{if(!x)return;x.generateMipmaps=false;x.minFilter=THREE.LinearFilter;x.anisotropy=1;x.needsUpdate=true;milky.material.uniforms.map.value=x;milky.userData.ok=1})}
function makeCons(L){const v=[];for(const c of L)for(const l of c.lines)for(let i=1;i<l.length;i++)v.push(...l[i-1],...l[i]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));
  cons=new THREE.LineSegments(g,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:`void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,fragmentShader:`uniform float k;void main(){gl_FragColor=vec4(.30,.42,.62,.55*k);${OUT}}`}));cons.renderOrder=-8;cons.frustumCulled=false;cons.visible=false;scene.add(cons);conL=L}
// lines that know their own time, so the flown part is bright
const lines={};
function line(id,pts,times,color,fade=1){const g=new THREE.BufferGeometry(),p=new Float32Array(pts.length*3);pts.forEach((v,i)=>p.set([v[0]*U,v[1]*U,v[2]*U],i*3));
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('t',new THREE.BufferAttribute(Float32Array.from(times||pts.map(()=>-1e9)),1));
  const l=new THREE.Line(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},col:{value:new THREE.Color(color)},a:{value:fade}},vertexShader:LV+`attribute float t;varying float T;void main(){T=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float now,a;uniform vec3 col;varying float T;void main(){\n#include <logdepthbuf_fragment>\n gl_FragColor=vec4(col,a*(T<=now?1.:.38));${OUT}}`}));
  l.frustumCulled=false;l.renderOrder=1;scene.add(l);if(lines[id]){scene.remove(lines[id]);lines[id].geometry.dispose()}lines[id]=l;return l}
function ellipse(b,t){ // osculating orbit from the JPL state
  const B=BODIES[b],o=B.of||'sun',s=rel(b,o,t);if(!s)return null;const mu=BODIES[o].gm,r=len(s.p),h=cross(s.p,s.v),e=sub(mul(cross(s.v,h),1/mu),mul(s.p,1/r)),E=len(e),a=1/(2/r-dot(s.v,s.v)/mu),P=E>1e-6?unit(e):unit(s.p),Q=cross(unit(h),P),n=360;
  return Array.from({length:n+1},(_,i)=>{const x=i/n*2*Math.PI;return add(mul(P,a*(Math.cos(x)-E)),mul(Q,a*Math.sqrt(1-E*E)*Math.sin(x)))})}

const lamp=new THREE.DirectionalLight('#fff',3.4),fireL=new THREE.PointLight('#ffa04a',0,0,2), fill=new THREE.AmbientLight('#eef0ff',.3);scene.add(lamp,lamp.target,fill,fireL);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0006;lamp.shadow.normalBias=.002;Object.assign(lamp.shadow.camera,{left:-.36,right:.36,top:.36,bottom:-.36,near:.1,far:8});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;
(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),k=g.createLinearGradient(0,0,0,128);k.addColorStop(0,'#3d6fb4');k.addColorStop(.42,'#a9c4dc');k.addColorStop(.5,'#e9e4d6');k.addColorStop(.52,'#6d7359');k.addColorStop(1,'#4a4d3c');g.fillStyle=k;g.fillRect(0,0,256,128);const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl);scene.environment=p.fromEquirectangular(t).texture;p.dispose()})();
const mt=1/100;

// ---- Rosetta and Philae: ESA shape models, metres in their own spacecraft frames
const SHIP=new THREE.Group(), PHI=new THREE.Group(), rocket=new THREE.Group(), base=new THREE.Group(), RIG={};scene.add(SHIP,PHI,rocket,base);
async function makeCraft(){const buf=await unpack('model/craft.json');tick();const n=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o0=4+n;
  const[cr,bl,go,am]=await Promise.all([tex('crumple_n','webp',1),tex('blanket'),tex('gold'),tex('amber')]);for(const x of[cr,bl,go,am])if(x)x.wrapT=THREE.RepeatWrapping;
  const cell=canvasT(512,(g,w,R)=>{g.fillStyle='#8b8d92';g.fillRect(0,0,w,w);const cx=13,cy=8;for(let i=0;i<cx;i++)for(let j=0;j<cy;j++){const k=R();g.fillStyle=`rgb(${14+k*9|0},${20+k*12|0},${46+k*22|0})`;g.fillRect(i*w/cx+1.6,j*w/cy+1.6,w/cx-3,w/cy-3);g.fillStyle='#7f8794';g.fillRect((i+.5)*w/cx-.6,j*w/cy+2,1.1,w/cy-4)}});
  const back=canvasT(512,(g,w,R)=>{g.fillStyle='#1d1d20';g.fillRect(0,0,w,w);for(let i=0;i<900;i++){g.fillStyle=`rgba(${R()<.5?'70,70,76':'0,0,0'},${R()*.25})`;g.fillRect(R()*w,R()*w,R()*40,1.5)}g.strokeStyle='#a5876099';g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();g.moveTo(w*(.1+i*.04),0);g.lineTo(w*(.1+i*.04),w);g.stroke()}});
  const hood=canvasT(256,(g,w,R)=>{g.fillStyle='#3a3c42';g.fillRect(0,0,w,w);const c=8;for(let i=0;i<c;i++)for(let j=0;j<c;j++){const k=R();g.fillStyle=`rgb(${15+k*10|0},${19+k*12|0},${36+k*18|0})`;g.fillRect(i*w/c+1.5,j*w/c+1.5,w/c-3,w/c-3);g.fillStyle='#777d88';g.fillRect((i+.5)*w/c-.5,j*w/c+1,1,w/c-2)}});hood.repeat.set(4,4);
  const s=(p)=>new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...p}),nm=(k)=>({normalMap:cr,normalScale:new THREE.Vector2(k,k)});
  const R={mli:s({color:'#2c2d31',roughness:.42,metalness:.55,...nm(1.5)}),alu:s({color:'#9b9da0',roughness:.45,metalness:.6}),dark:s({color:'#151516',roughness:.6,metalness:.3}),silver:s({color:'#d6d8dc',roughness:.26,metalness:.85,...nm(.5)}),louvre:s({color:'#c9ccd2',roughness:.2,metalness:.95}),gold:s({map:am,color:'#fff',roughness:.38,metalness:.7,...nm(1)}),metal:s({color:'#77787b',roughness:.45,metalness:.55}),dish:s({color:'#a9aaa9',roughness:.62,metalness:.15}),struct:s({color:'#37383b',roughness:.55,metalness:.4}),cells:s({map:cell,roughness:.22,metalness:.35}),rear:s({map:back,roughness:.55,metalness:.2}),
    hood:s({map:hood,roughness:.28,metalness:.35}),foil:s({map:go,color:'#fff',roughness:.35,metalness:.75,...nm(1)}),cfrp:s({color:'#2c2c2e',roughness:.5,metalness:.35})};
  const L={gold:s({map:am,color:'#ffe9c4',roughness:.36,metalness:.7,...nm(.8)}),metal:s({color:'#a6a7a8',roughness:.42,metalness:.55})};
  for(const h of H){const a=new Int16Array(buf,o0+h.at,h.n*3),b=new Int8Array(buf,o0+h.at+h.n*6,h.n*3),P=new Float32Array(h.n*3),q=new Float32Array(h.n*2);for(let i=0;i<a.length;i++)P[i]=a[i]*h.s/32767;
    for(let i=0;i<h.n;i+=3){const x=Math.abs(b[i*3]),y=Math.abs(b[i*3+1]),z=Math.abs(b[i*3+2]);for(let j=i;j<i+3;j++){const X=P[j*3],Y=P[j*3+1],Z=P[j*3+2];if(z>=x&&z>=y)q.set([X,Y],j*2);else if(x>=y)q.set([Y,Z],j*2);else q.set([X,Z],j*2)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(b,3,true));g.setAttribute('uv',new THREE.BufferAttribute(q,2));
    const m=new THREE.Mesh(g,(/lander|stowed/.test(h.o)&&L[h.m])||R[h.m]);m.castShadow=m.receiveShadow=true;(RIG[h.o]=RIG[h.o]||new THREE.Group()).add(m)}
  RIG.wings=[-1,1].map(k=>{const g=new THREE.Group(),i=new THREE.Group(),w=k<0?RIG.wing:RIG.wing.clone();i.rotation.z=k>0?Math.PI:0;i.add(w);g.position.set(0,k*1.0,1.225);g.add(i);g.w=i;return g});
  RIG.dish=new THREE.Group();RIG.dish.position.set(2.08,0,.08);RIG.dish.add(RIG.hga);
  SHIP.add(RIG.bus,...RIG.wings,RIG.dish);PHI.add(RIG.lander,RIG.stowed);SHIP.scale.setScalar(mt);PHI.scale.setScalar(mt);
  // the same shapes throw their shadows on the comet's ground
  const flat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),cl=g=>{const c=g.clone();c.traverse(o=>{if(o.isMesh)o.material=flat});CM.boxes.add(c);c.matrixAutoUpdate=false;return c};SHIP.sh=cl(SHIP);PHI.sh=cl(PHI)}
function canvasT(n,f){const c=document.createElement('canvas');c.width=c.height=n;let s=31;f(c.getContext('2d'),n,()=>(s=s*16807%2147483647)/2147483647);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}

// ---- Ariane 5 G+ from published dimensions
const parts={};
function cyl(g,r1,r2,h,y,mat,x=0,z=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r2*mt,r1*mt,h*mt,40),mat);m.position.set(x*mt,(y+h/2)*mt,z*mt);g.add(m);return m}
const std=(c,r=.5,m=.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function flame(g,r,l,y,x=0,c='#ffb765'){const m=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*2.1*mt,l*mt,28,12,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)},f:{value:1},w:{value:1}},vertexShader:LV+`varying float y;varying vec3 n,e;uniform float w;void main(){y=uv.y;vec3 p=position;p.xz*=mix(w,1.,y);vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`varying float y;varying vec3 n,e;uniform vec3 c;uniform float f;void main(){\n#include <logdepthbuf_fragment>\n float k=pow(abs(dot(normalize(n),normalize(e))),1.4);float a=pow(clamp(y,0.,1.),1.7)*k*f;gl_FragColor=vec4(mix(c,vec3(1.,.96,.86),y*y)*a*1.6,a);${OUT}}`}));m.position.set(x*mt,(y-l/2)*mt,0);m.renderOrder=4;g.add(m);return m}
function makeRocket(){
  const K={};for(const k in skins)K[k]=skins[k]();
  const sk=(k,r,m)=>new THREE.MeshStandardMaterial({map:K[k],roughness:r,metalness:m}),eap=sk('eap',.5,.05),epc=sk('epc',.6,.02),fair=sk('fair',.42,.03),veb=sk('veb',.5,.2),dk=std('#2b2a29',.65,.4),pl=std('#e8e6e0',.5,0),nz=std('#4a4340',.55,.5),in1=std('#8d8f8c',.7,.1);in1.side=THREE.BackSide;
  const P=n=>{const g=new THREE.Group();rocket.add(g);parts[n]=g;return g};
  const nose=(g,r,h,y,mat,x=0,tip=.12,mt2)=>{const p=[];for(let i=0;i<=26;i++){const u=i/26;p.push(new THREE.Vector2((tip+(r-tip)*Math.sqrt(1-u*u*.995)*(1-.12*u*(1-u)))*mt*(i===26?.3:1),(y+h*u)*mt))}const q=new THREE.Mesh(new THREE.LatheGeometry(p,56),mat);q.position.x=x*mt;g.add(q);return q};
  const bell=(g,r1,r2,h,y,x,z=0)=>cyl(g,r2,r1,h,y,nz,x,z);
  for(const s of[-1,1]){const g=P(s<0?'eapL':'eapR'),x=s*4.35;cyl(g,1.53,1.53,24.6,3.2,eap,x);nose(g,1.53,3.8,27.8,pl,x,.22);cyl(g,1.75,1.55,1.6,1.6,pl,x);cyl(g,1.5,1.75,.5,1.2,dk,x);bell(g,.8,1.5,2.5,-1.2,x);for(const y of[4.4,26])for(const z of[-.8,.8])cyl(g,.13,.13,.9,y,dk,s*2.78,z);cyl(g,.16,.16,24,3.4,pl,x,1.6);g.f=flame(g,1.45,40,-1.1,x,'#ffb668')}
  let g=P('epc');cyl(g,2.7,2.7,25.6,3.4,epc);cyl(g,2.55,2.7,1.2,2.2,dk);cyl(g,1.5,2.4,1,1.3,dk);bell(g,.45,1.05,3,-1.6,0);cyl(g,.17,.17,23,3.8,pl,0,2.82);cyl(g,.17,.17,23,3.8,pl,0,-2.82);cyl(g,2.7,2.7,1.4,29,veb);g.f=flame(g,.95,26,-1.5,0,'#a9c2ff');
  g=P('eps');cyl(g,2.7,2.7,1.3,30.4,veb);cyl(g,1.9,1.35,1.5,31.7,std('#c79a4b',.35,.7));bell(g,.2,.62,1.5,29.4,0);cyl(g,1.35,.65,.8,33.2,pl);g.f=flame(g,.6,16,29.4,0,'#ffd9a8');
  g=P('fair');cyl(g,2.7,2.72,.5,31.7,dk);cyl(g,2.72,2.72,7.2,32.2,fair);nose(g,2.72,5.4,39.4,pl,0,.35);
  rocket.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial)o.castShadow=o.receiveShadow=true})}
const PAYY=35.2; // Rosetta's centre above the pad inside the fairing
// where each stage goes: [name, separation time, engine on, engine off]
const STG=[['eapL',131.7,0,131.7],['eapR',131.7,0,131.7],['epc',588.7,-7.3,582.7],['fair',183.7],['eps',DUR,6989,7985]];
function setRocket(t){let bottom=t<588.7?0:t<DUR?29.4:PAYY;
  for(const[n,sep,a,b]of STG){const g=parts[n],s=t-sep,al=t<sep;g.visible=al||s<60;const back=al?0:n==='eps'?.5*s:(n==='fair'?.6:1)*(3*s+.9*s*s),side=al?0:n==='eapL'?-1:n==='eapR'?1:n==='fair'?1.6:0;
    g.position.set(side*2.2*s*(al?0:1)*mt,-back*mt,0);g.rotation.z=al?0:-side*.04*Math.min(s,30);
    if(g.f){const o=t>=a&&t<b;g.f.visible=o;if(o){g.f.material.uniforms.f.value=(n==='epc'?.55:.8)+.2*Math.sin(performance.now()*.045);g.f.material.uniforms.w.value=1+4*sm(30,160,t)}}}
  return bottom}
let LS;
const trailMemo={};function trail(ti){const k=ti.toFixed(2);if(trailMemo[k])return trailMemo[k];const s=site(ti),d=sub(hermite(seg('rosetta@earth',ti),ti).p,s.p);return trailMemo[k]=[dot(d,s.east),dot(d,s.north),dot(d,s.up)]}

// ---- Philae's attitude: measured on the way down and at rest, tumbling in between
const Qa=new THREE.Quaternion(),Qb=new THREE.Quaternion(),Qc=new THREE.Quaternion(),qw=(q,a)=>q.set(a[1],a[2],a[3],a[0]),QF=(a,q)=>{mat.makeBasis(v3(vx,a.x),v3(vy,a.y),v3(vz,a.z));return q.setFromRotationMatrix(mat)};
let SPA=0,TUM=0;
function philaeQ(t){const p=G.philae,q=p.q,a=axes('comet',t);
  if(t<TC.sep){const A=attitude(t);QF(A,Qa);mat.set(-.999,0,-.044,0,0,-1,0,0,-.044,0,.999,0,0,0,0,1);return Qa.multiply(Qb.setFromRotationMatrix(mat))}
  const meas=t=>{let i=0;while(i<q.length-2&&q[i+1][0]<t)i++;const A=q[i],B=q[i+1];return qw(Qa,A.slice(1)).normalize().slerp(qw(Qb,B.slice(1)).normalize(),clamp((t-A[0])/(B[0]-A[0]),0,1))};
  if(!HOP)return meas(t);
  const m=t<TC.t1?Qb.copy(QF(a,Qc)).invert().multiply(meas(t)):null;return QF(a,Qa).multiply(HOP.att(t,m,SPA,TUM))}

// ---- state
const S={t:-12,play:false,view:'follow',ship:'auto',tgt:'auto',rate:930,started:false,range:'auto'};
const ORB={follow:{yaw:1.25,pitch:.12,z:null},planet:{yaw:.55,pitch:.32,z:null},over:{yaw:-.4,pitch:1.02,z:null},probe:{fov:null}};
const VIEWS=[['follow','跟隨'],['probe','相機'],['planet','旁觀'],['over','俯瞰']];
const rateOf=v=>Math.pow(10,v/1000*Math.log10(60*DAY)), TARGETS=['comet','earth','moon','mars','steins','lutetia','sun'];
function nearest(t){const v=at('rosetta',t).p;let b='sun',k=0;for(const n of['earth','moon','mars','steins','lutetia','comet']){const s=at(n,t);if(!s)continue;const a=BODIES[n].r/len(sub(s.p,v));if(a>k){k=a;b=n}}return{b,k}}
function stage(t){if(t<20*DAY)return'earth';if(t>TC.near)return'comet';let b=null,d=1e99;for(const f of FLY){const q=Math.abs(t-f.t);if(q<d){d=q;b=f.b}}return d<20*DAY?b:'comet'}
const shipOf=t=>S.ship!=='auto'?S.ship:(t>TC.sep-300&&t<TC.t3+3*DAY)||Math.abs(t-TC.wake)<2*DAY?'philae':'rosetta';
const tableOf=(A,t)=>{if(t<=A[0][0])return A[0][1];let lo=0,hi=A.length-1;if(t>=A[hi][0])return A[hi][1];while(hi-lo>1){const m=(lo+hi)>>1;A[m][0]<=t?lo=m:hi=m}return mix(A[lo][1],A[hi][1],(t-A[lo][0])/(A[hi][0]-A[lo][0]))};
function height(s,t){ // metres above the ground, where it is known
  if(s==='philae'&&HOP&&t>TC.t1-240&&t<TC.t3)return HOP.high(t,height0(t));if(s==='philae')return height0(t);
  return t>=G.down[0][0]?Math.max(0,tableOf(G.down,t)-G.down[G.down.length-1][1]):null}
function height0(t){return t<TC.sep?null:t<TC.t1?Math.max(0,tableOf(G.philae.down,t)-1):t<TC.t3?Math.max(0,tableOf(G.philae.hop,t)-1):0;}
let SLOW=[];
function speedCap(t){if(t<25)return 1;if(t<600)return 9;
  if(t<DUR+60){let c=500;for(const[a,b,k]of[[6985,7990,28],[8000,DUR+60,7]]){if(t>=a&&t<b)return k;if(t<a)c=Math.min(c,Math.max(k,(a-t)*.6))}return c}
  if(t<DUR+1500)return 60;
  let c=t>TC.near+8*DAY?6*DAY:1e9;const v=at('rosetta',t);
  for(const n of['earth','mars','steins','lutetia']){const s=at(n,t);if(s)c=Math.min(c,(BODIES[n].shape?.42:.36)*len(sub(v.p,s.p))/Math.max(1,len(sub(v.v,s.v))))}
  for(const[p,m,a,b]of SLOW)c=Math.min(c,Math.max(m,t<p?(p-t)*a:(t-p)*b));
  return Math.max(1,c)}

let fwdS=null,upS=null,snap=true,lastCap=0;
function rocketAxis(t){const v=rel('rosetta','earth',t),s=site(Math.min(t,600));if(t<7)return s.up;
  const w=sub(v.v,t<588.7?cross(mul(s.spin,7.2921159e-5),v.p):[0,0,0]);return unit(lerp(s.up,unit(w),t<588.7?sm(7,20,t):1))}
const setMid=t=>t<131.7?23:t<588.7?16:t<DUR?5:0;
const siteOf=(s,t)=>s==='rosetta'?'maat':t<(TC.t1+TC.tg)/2?'agilkia':'abydos';
const VIEWDIR={agilkia:2.3,abydos:.4,maat:2.4};
function localFrame(k){const g=G.sites[k];if(g.f)return g;const t=k==='agilkia'?TC.t1:k==='abydos'?TC.t3:TEND,s=onto(axes('comet',t),unit(mul(at('comet',t).p,-1)));g.f=turn(perp(s,g.n),g.n,VIEWDIR[k]);return g}

function frameAt(sh,t){if(sh==='philae'&&HOP){const c=HOP.near(t),w=HOP.hold(t);if(w>0){const b=frame0(sh,t);return{n:unit(lerp(b.n,c.n,w)),f:unit(lerp(b.f,c.f,w)),foot:b.foot,w,c}}}return frame0(sh,t)}
function frame0(sh,t){if(sh==='philae'&&t>TC.t1&&t<TC.tg){const a=localFrame('agilkia'),b=localFrame('abydos'),w=sm(TC.t1+300,TC.tg-300,t);return{n:unit(lerp(a.n,b.n,w)),f:unit(lerp(a.f,b.f,w)),foot:b.foot}}return localFrame(siteOf(sh,t))}

function place(t,dt){
  const V=at('rosetta',t),near=nearest(t),E=at('earth',t),o=ORB[S.view];let C,look,up=[0,0,1],fov=50,zz;
  const alt=len(sub(V.p,E.p))-6371,co=at('comet',t),ac=t>TC.near?axes('comet',t):null,sh=shipOf(t),X=sh==='philae'&&ac?at('philae',t):V,hh=height(sh,t);
  const wn=hh===null?0:1-sm(300,3500,hh),lf=wn>0?frameAt(sh,t):null;
  if(S.view==='follow'){
    const early=t<DUR,mid=early?setMid(t):0,ax=early?rocketAxis(t):null,hw=lf&&lf.w||0,P=early?add(V.p,mul(ax,mid/1000)):hw?lerp(X.p,add(co.p,into(ac,add(lf.c.g,mul(lf.c.n,.0009)))),.66*hw):X.p;
    const rad=unit(sub(V.p,E.p)),k=alt<30000?1-sm(3000,30000,alt):0;up=unit(add(mul(rad,k),mul([0,0,1],1-k)));
    let f;if(early)f=perp(t<60?site(t).east:rel('rosetta','earth',t).v,up);
    else if(ac){f=unit(sub(co.p,X.p));up=perp([0,0,1],f);if(sh==='philae'&&hh>3500){const r=sub(V.p,X.p),l=len(r);f=unit(lerp(perp(r,up),f,sm(.8,3,l)))}if(wn>0){f=unit(lerp(f,into(ac,lf.f),wn));up=unit(lerp(up,into(ac,lf.n),wn))}}
    else{const vel=perp(V.v,up),s=at(near.b,t),tb=unit(sub(s.p,V.p)),w=near.b==='sun'?0:sm(.0008,.01,near.k);f=unit(lerp(vel,tb,w))}
    if(snap||!fwdS||wn>0){fwdS=f;upS=up}else{const q=1-Math.exp(-dt*2.5);fwdS=unit(lerp(fwdS,f,q));upS=unit(lerp(upS,up,q))}
    const u=early?perp(fwdS,upS):fwdS;up=early?upS:perp(upS,u);const r=cross(u,up);
    const z=(o.z||(early?mix(t<132?mix(118,150,sm(0,20,t)):t<590?85:46,30,sm(7000,8000,t)):sh==='philae'?(hh===null?16:mix(9,6.5,sm(TC.t1,TC.t3,t))+1.6*hw):44))/1000;zz=z;
    const yaw=early?o.yaw+2.15*(1-sm(14,55,t)):o.yaw-1.25+mix(-.42,0,wn),pit=clamp(o.pitch+(hw?hw*(lf.c.el-.24):0)+(wn>0?wn*(.12+(sh==='rosetta'?.85:.62)*sm(40,900,hh)):0),-1.5,1.5);
    let d=add(mul(add(mul(u,-Math.cos(yaw)),mul(r,Math.sin(yaw))),Math.cos(pit)),mul(up,Math.sin(pit)));
    if(t<8){const g=site(t),h=dot(add(sub(P,add(E.p,g.p)),mul(d,z)),g.up);if(h<-.0025)d=add(d,mul(g.up,(-.0025-h)/z))}
    C=add(P,mul(d,z));
    if(ac&&wn>.5){for(let i=0;i<4;i++){const l=onto(ac,sub(C,co.p)),g=CM.ground(l);if(!g||g.h>.0014)break;C=add(C,mul(into(ac,lf.n),Math.max(.0004,.0015-g.h)))}look=sub(add(P,mul(up,sh==='rosetta'?.002*wn:0)),C)}
    else look=sub(P,C);
    if(t<17&&!o.z){const g=site(t),k=1-sm(8,17,t),o0=add(E.p,g.p),h=dot(sub(V.p,o0),g.up),c0=add(o0,add(mul(unit(perp(d,g.up)),.172),mul(g.up,Math.max(0,.005+.09*(pit-.12))))),T0=add(V.p,mul(g.up,Math.max(Math.min(.024-h*.45,.012),-.022)));C=lerp(C,c0,k);look=sub(lerp(P,T0,k),C);zz=.17}
  }else if(S.view==='probe'){
    if(S.tgt==='philae'&&ac&&t>TC.sep){ // looking out of the lander
      const g=localFrame(siteOf('philae',t)),n=into(ac,g.n),h=hh/1000;C=add(X.p,mul(n,.0009));const w=sm(TC.t3-240,TC.t3,t);look=t<TC.t1?sub(add(co.p,into(ac,g.foot)),C):unit(lerp(mul(n,-1),add(into(ac,turn(g.f,g.n,-.55)),mul(n,.12)),w));up=w>.5?n:into(ac,g.f);fov=o.fov||mix(58,70,w);
    }else{const b=S.tgt!=='auto'&&S.tgt!=='philae'&&at(S.tgt,t)?S.tgt:stage(t),s=at(b,t),R=BODIES[b].r;C=V.p;look=sub(s.p,V.p);const an=2*Math.asin(Math.min(1,R/Math.max(len(look),R)))/RAD;fov=o.fov||clamp(an*1.7,.42,b==='comet'?5:70);
      const h=height('rosetta',t);if(b==='comet'&&h!==null){look=lerp(look,sub(add(co.p,into(ac,G.sites.maat.foot)),V.p),1-sm(4000,15000,h));up=into(ac,[0,0,1])}
      if(t<DUR){C=add(V.p,mul(unit(sub(V.p,E.p)),.02));up=perp(rel('rosetta','earth',t).v,unit(look))}}
  }else if(S.view==='planet'){
    const b=target(t),s=at(b,t),R=BODIES[b].r,dv=len(sub(V.p,s.p));up=b==='sun'||BODIES[b].shape||b==='comet'?[0,0,1]:axes(b,t).z;
    const z=o.z?o.z*R:b==='comet'?clamp(dv*2.1,8.5,26):clamp(dv*2.9,R*3.6,R*90);o.now=z/R;
    const su=b==='sun'?[1,0,0]:unit(mul(s.p,-1)),f=turn(perp(su,up),up,o.yaw),r=cross(f,up);
    C=add(s.p,mul(add(mul(f,Math.cos(o.pitch)),mul(up,Math.sin(o.pitch))),z));look=sub(s.p,C)
  }else{const d=[Math.cos(o.pitch)*Math.cos(o.yaw),Math.cos(o.pitch)*Math.sin(o.yaw),Math.sin(o.pitch)];const z=o.now=o.z||2.15e9;C=mul(d,z);look=mul(d,-1)}
  snap=false;return{C,look:unit(look),up,fov,V,E,near,alt,z:zz,ac,co,sh,hh,wn,X}}
function target(t){return S.tgt!=='auto'&&S.tgt!=='philae'&&at(S.tgt,t)?S.tgt:stage(t)}

const mat=new THREE.Matrix4(), vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3(),v3=(o,a)=>o.set(a[0],a[1],a[2]);
const orient=(o,x,y,z)=>{mat.makeBasis(v3(vx,x),v3(vy,y),v3(vz,z));o.quaternion.setFromRotationMatrix(mat)};
let W=1,H=1,F=null,orbT=1e99,DK=0,OY=0,OX=0,LIT=1,litK=null,shK='',winT=1e99;
const tail=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:LV+`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,position.y+.5,0.,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`varying vec2 q;uniform float k;void main(){\n#include <logdepthbuf_fragment>\n float w=.1+.9*q.y,x=(q.x-.5)*2./w;float a=exp(-x*x*4.)*pow(1.-q.y,1.6)*smoothstep(0.,.03,q.y)*k;gl_FragColor=vec4(vec3(.62,.82,1.)*a*.5,1.);${OUT}}`}));tail.frustumCulled=false;tail.renderOrder=2;scene.add(tail);
function draw(dt){
  const t=S.t;F=place(t,dt);const{C,V,E}=F;
  cam.fov=W<H?clamp(2*Math.atan(Math.tan(F.fov*RAD/2)*Math.min(1.5,H/W))/RAD,.3,100):F.fov;cam.aspect=W/H;OY=S.started?DK/2:0;OX+=((W>900&&!$('assist').hidden?140:0)-OX)*(dt?Math.min(1,dt*3):1);OX||OY?cam.setViewOffset(W,H,OX,OY,W,H):cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.position.set(0,0,0);v3(cam.up,perp(F.up,F.look));cam.lookAt(F.look[0],F.look[1],F.look[2]);cam.updateMatrixWorld();
  const pos=(o,p)=>o.position.set((p[0]-C[0])*U,(p[1]-C[1])*U,(p[2]-C[2])*U);
  let su0=unit(mul(E.p,-1));
  for(const b in M){const o=M[b],s=at(b,t),B=BODIES[b];o.mesh.visible=!!s;if(o.air)o.air.visible=!!s;if(o.rock)o.rock.visible=false;if(!s)continue;
    const a=axes(b,t),d=len(sub(s.p,C)),su=unit(mul(s.p,-1));let k=1;
    if(S.view==='over'&&$('big').checked&&!B.of)k=Math.max(1,d*(.004+.0028*Math.log10(Math.max(B.r,1500)/2000))/B.r);if(b==='comet'||B.shape)k=1;o.k=k;
    if(B.r*k/d<2e-5)o.mesh.visible=false;
    if(o.comet){const r=len(s.p)/AU,near=o.mesh.visible&&t>TC.near-60*DAY;o.mesh.visible=near;if(!near)continue;pos(o.mesh,s.p);orient(o.mesh,a.x,a.y,a.z);const sb=onto(a,su),eb=onto(a,sub(C,s.p));CM.sh.sun.value.set(...sb);CM.sh.eye.value.set(...eb);CM.sh.px.value=2*Math.tan(cam.fov*RAD/2)/cv.height;CM.act=Math.pow(1.3/r,2.7);CM.jm.uniforms.act.value=CM.act;CM.jm.uniforms.time.value=(t/900)%1000;CM.coma.visible=F.near.k<.6||S.view!=='follow';continue}
    pos(o.mesh,s.p);
    if(o.rock){o.rock.visible=o.mesh.visible;o.mesh.visible=false;pos(o.rock,s.p);orient(o.rock,a.x,a.y,a.z);const u=o.rock.material.uniforms;u.sun.value.set(...onto(a,su));u.eye.value.set(...onto(a,sub(C,s.p)));u.px.value=2*Math.tan(cam.fov*RAD/2)/cv.height;continue}
    o.mesh.scale.set(B.r*U*k,(B.rp||B.r)*U*k,B.r*U*k);orient(o.mesh,a.x,a.z,mul(a.y,-1));
    o.m.uniforms.sun.value.set(dot(su,a.x),dot(su,a.z),-dot(su,a.y));
    if(o.air){const inA=d<B.r+B.air[1]*4.6,z=(B.r+B.air[1]*4.5)*U*k;pos(o.air,s.p);o.air.scale.setScalar(z);const u=o.air.material;u.side=inA?THREE.BackSide:THREE.FrontSide;u.uniforms.c.value.copy(o.air.position);v3(u.uniforms.sun.value,su);u.uniforms.R.value=B.r*U*k;u.uniforms.H.value=B.air[1]*U*k;o.air.visible=B.r*k/d>1e-3}}
  // sun
  const ds=len(C)||1;sun.position.set(-C[0]*U,-C[1]*U,-C[2]*U);sun.scale.setScalar(Math.max(696000*U*2/.24,ds*U*.075*Math.tan(cam.fov*RAD/2)/.466));
  // sky
  const ca=t<9000?ca2(C,E,t):len(sub(C,E.p))-6371,gu=unit(sub(C,E.p)),su=unit(mul(E.p,-1)),day=sm(-.1,.25,dot(gu,su)),kk=ca<140?Math.exp(-Math.max(0,ca)/13)*day:0;
  const phys=t<7000?1-sm(400,1200,ca):0;sky.visible=false;v3(sky.material.uniforms.up.value,gu);v3(sky.material.uniforms.sun.value,su);sky.material.uniforms.k.value=kk;const sk=clamp(1-kk*6,0,1)*(1-.45*sm(.2,.6,F.near.k)*(F.near.b==='earth'?1:0))*(1-.5*F.wn);if(stars){stars.material.uniforms.k.value=sk;milky.visible=!!milky.userData.ok&&sk>.01;milky.material.uniforms.k.value=sk*(S.view==='over'?.3:.5)*sm(2,25,F.fov)*(1-.8*F.wn)*(F.near.k>.02?.55:1);cons.visible=$('con').checked&&sk>.05;cons.material.uniforms.k.value=sk};
  // spacecraft and rocket
  const showR=t<DUR+60,phy=F.sh==='philae',ship=S.view==='follow'||(S.view==='planet'&&F.near.k>.5)||(S.view==='probe'&&S.tgt==='philae'),sun3=unit(mul(F.X.p,-1)),own=S.view==='probe'&&S.tgt!=='philae';
  {const q=sub(t<DUR?add(V.p,mul(rocketAxis(t),setMid(t)/1000)):F.X.p,C),big=t<DUR?.36:phy?.045:.2;lamp.target.position.set(q[0]*U,q[1]*U,q[2]*U);v3(lamp.position,sun3).multiplyScalar(4).add(lamp.target.position);lamp.castShadow=S.view==='follow'||ship;
    const c=lamp.shadow.camera;if(c.right!==big){Object.assign(c,{left:-big,right:big,top:big,bottom:-big});c.updateProjectionMatrix();lamp.shadow.normalBias=big*.006;lamp.shadow.bias=-.0002}
    if(F.ac&&phy&&F.hh!==null&&F.hh<400){const l=F.X.fix,s=onto(F.ac,sun3),now=performance.now();if(!litK||dot(s,litK.s)<.99995||len(sub(l,litK.l))>.002&&(now-litK.n>200||!S.play)){LIT=CM.lit(add(l,mul(G.sites[siteOf('philae',t)].n,.0004)),s)?1:0;litK={s,l:[...l],n:now}}}else{LIT=1;litK=null}
    const night=t<DUR&&F.alt<2e4?shade(V.p,E.p,sun3):1;lamp.intensity=4.6*(lamp.k=dt&&lamp.k!==undefined?mix(lamp.k,LIT*night,Math.min(1,dt*4)):LIT*night);
    const n=sub(sub(V.p,mul(t<DUR?rocketAxis(t):[0,0,0],.012)),C);fireL.position.set(n[0]*U,n[1]*U,n[2]*U);fireL.intensity=t>-.2&&t<131.7?.42*(.92+.08*Math.sin(performance.now()*.06)):0}
  const padL=t<200?1-sm(60,400,ca*1000):0;for(const l of LS.flood)l.intensity=.62*padL;LS.gmat.uniforms.pad.value=1;
  SHIP.visible=t>=183.7&&ship&&!own&&!!RIG.bus;PHI.visible=SHIP.visible&&!(S.view==='probe'&&t<TC.t3);rocket.visible=showR&&ship;const gl0=F.wn||0;fill.intensity=t<DUR?.24:.32+.4*gl0;CM.sh.amb.value=.02+(phy&&F.hh!==null&&F.hh<300?.06*(1-lamp.k)*(1-sm(60,300,F.hh)):0);scene.environmentIntensity=t<DUR?.3:.32;mat.makeBasis(v3(vx,perp([1,0,0],gu)),v3(vy,gu),v3(vz,cross(perp([1,0,0],gu),gu)));scene.environmentRotation.setFromRotationMatrix(mat.clone().transpose());
  if(rocket.visible){const ax=rocketAxis(t),s0=site(Math.min(t,600)),n=perp(add(s0.north,s0.east),ax),bottom=setRocket(t);let p0=sub(V.p,mul(ax,bottom/1e3));if(t>=DUR)p0=sub(V.p,mul(ax,PAYY/1e3));pos(rocket,p0);orient(rocket,n,ax,cross(n,ax))}
  if(SHIP.visible){const A=attitude(t),sp=t<DUR?add(V.p,mul(rocketAxis(t),(t<588.7?PAYY:PAYY-29.4)/1000)):V.p;pos(SHIP,sp);orient(SHIP,A.x,A.y,A.z);
    const sb=onto(A,sun3),w=t<DUR?.13:mix(.13,1,sm(DUR+60,DUR+900,t));for(const g of RIG.wings){g.rotation.y=t<DUR+60?0:Math.atan2(sb[0],sb[2])*sm(DUR+60,DUR+1500,t);g.w.scale.y=w}
    const e=onto(A,unit(sub(E.p,V.p))),x=perp([1,0,0],e);orient(RIG.dish,x,cross(e,x),e);RIG.dish.visible=t>DUR;
    const X=at('philae',t);if(t<DUR){PHI.position.copy(SHIP.position)}else pos(PHI,X.p);PHI.quaternion.copy(philaeQ(t));if(t<DUR){vx.set(-.869,0,1.326).multiplyScalar(mt).applyQuaternion(SHIP.quaternion);PHI.position.add(vx)}const dep=t>TC.sep+600;RIG.lander.visible=dep;RIG.stowed.visible=!dep}
  // shadows on the comet: the whole nucleus once per degree of turning, the ground near us in detail
  if(M.comet.mesh.visible){const a=F.ac||axes('comet',t),s=onto(a,unit(mul(F.co.p,-1)));let foc=[0,0,0],ext=0;const L0=onto(a,sub(F.X.p,F.co.p)),hh=F.hh;
    if(hh!==null&&hh<350&&(S.view==='follow'||S.view==='probe')){const g=G.sites[siteOf(F.sh,t)],up=Math.max(.15,dot(s,g.n));foc=sub(L0,mul(g.n,hh/1000));foc=sub(foc,mul(perp(s,g.n),Math.min(.3,hh/1000*Math.sqrt(1-up*up)/up*.5)));ext=clamp((F.z||(F.sh==="philae"?.008:.07))*2.2+hh/1000*1.4+.006,.02,.6)}
    else if(S.view==='probe'&&S.tgt!=='philae'&&height('rosetta',t)!==null&&height('rosetta',t)<6000){foc=G.sites.maat.foot;ext=.5}
    const key=[t,ext.toFixed(3),SLIP.toFixed(3)].join();if(key!==shK){shK=key;const inv=QF(a,Qc).invert();for(const g of[SHIP,PHI]){if(!g.sh)continue;const l=onto(a,sub(add(C,[g.position.x/U,g.position.y/U,g.position.z/U]),F.co.p));g.sh.matrix.compose(vx.set(...l),Qb.copy(inv).multiply(g.quaternion),vy.setScalar(.001));if(g===SHIP)g.sh.children.forEach((c,i)=>{c.position.copy(g.children[i].position);c.quaternion.copy(g.children[i].quaternion);if(c.children[0])c.children[0].scale.copy(g.children[i].children[0].scale)});else g.sh.children.forEach((c,i)=>c.visible=g.children[i].visible)}
      CM.shadow(s,foc,ext,SHIP.visible)}}
  if(HOP)HOP.show(t,cv.height,lamp.k||0);
  base.visible=ca<500&&t<1200;let L=null;if(base.visible||phys>0){const s=site(t),o=add(E.p,s.p),loc=v=>[dot(v,s.east),dot(v,s.north),dot(v,s.up)],eye=mul(loc(sub(C,o)),1000);
    if(base.visible){pos(base,o);orient(base,s.east,s.north,s.up);const g=LS.gmat.uniforms;g.sun.value.set(...loc(su));g.eye.value.set(...mul(eye,.01));g.time.value=t;g.day.value=.03+.97*day;const h=loc(sub(V.p,o));g.fire.value.set(h[0]*U,h[1]*U,h[2]*U-.12,t>-.2&&t<131.7?1.1:0);}
    const smoke=t>-.25&&t<260&&ca<400,tn=clamp(t,0,131.7),w=trail(tn),w2=trail(Math.max(0,tn-.5)),dv=sub(w,w2);
    L={t,up:gu,sun:su,h0:Math.max(.002,ca2(C,E,t)),air:phys,day:.03+.97*day,smoke,eyeL:eye,noz:mul(w,1000),slope:tn<3?1:clamp(dv[2]/len(dv),.3,1),basis:[s.east,s.north,s.up]}}
  if(M.earth.air&&phys>0)M.earth.air.visible=phys<1&&M.earth.air.visible;
  // paths
  const inPl=S.view==='planet',tb=target(t),fr=tb;
  if(Math.abs(t-orbT)>30*DAY){orbT=t;for(const b of[...PL,'comet']){const e=ellipse(b,clamp(t,0,TEND));if(e)line('o_'+b,e,null,BODIES[b].color,b==='comet'?.8:.42)}}
  if(inPl&&tb==='comet'&&t>TC.near&&Math.abs(t-winT)>DAY*.4){winT=t;const q=[],w=[];const a=Math.max(TC.near,t-14*DAY),b=Math.min(TEND,t+6*DAY);for(let i=0;i<=700;i++){const x=a+(b-a)*i/700,k=seg('rosetta@comet',x);q.push(hermite(k,x).p);w.push(x)}line('v_comet',q,w,'#ffb454')}
  for(const id in lines){const l=lines[id],u=l.material.uniforms;let c=null,tb0=0;
    if(id==='sun'){if(S.view==='over')c=[0,0,0]}
    else if(id==='phi'){if(inPl&&tb==='comet'&&t>TC.sep&&t<TC.t3+DAY)c=F.co.p}
    else if(id==='v_comet'){if(inPl&&tb==='comet'&&t>TC.near)c=F.co.p}
    else if(id.startsWith('v_')){const g=l.userData;if(inPl&&tb===g.f&&t>=g.a-DAY&&t<=g.b+DAY)c=at(g.f,t).p}
    else if(id.startsWith('o_')){if(S.view==='over')c=[0,0,0]}
    l.visible=!!c;if(c){pos(l,c);u.now.value=id==='phi'?t-TC.sep:t;if(id==='phi'){const a=F.ac;orient(l,a.x,a.y,a.z)}}}
  tail.visible=S.view==='over';if(tail.visible){const c=F.co.p,r=len(c)/AU,k=Math.min(1,Math.pow(1.3/r,1.5)),y=unit(c),x=perp(cross(y,sub(C,c)),y),L=k*.75*AU*U;pos(tail,c);orient(tail,x,y,cross(x,y));tail.scale.set(L*.32,L,1);tail.material.uniforms.k.value=k*.9}
  if(L&&phys>0)LS.render(L);else gl.render(scene,cam);overlay(t)}
const shade=(p,c,s)=>{const q=sub(p,c),b=dot(q,s),m=len(sub(q,mul(s,b)));return b>0?1:sm(6365,6420,m)};
function ca2(C,E,t){const p=sub(C,E.p),s=axes('earth',t),z=dot(p,s.z),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/6378.137)**2+(Math.sin(l)/6356.752)**2)}

// ---- overlay: labels and velocity arrows
const pv=new THREE.Vector3(),lab={};
function project(p){const d=sub(p,F.C);pv.set(d[0],d[1],d[2]).multiplyScalar(1/len(d)).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-1e-4)return null;pv.applyMatrix4(cam.projectionMatrix);return[(pv.x+1)/2*W,(1-pv.y)/2*H]}
function label(id,p,text,color,cls=''){let e=lab[id];if(!p||p[0]<-60||p[0]>W+20||p[1]<0||p[1]>H){if(e)e.hidden=true;return}
  if(!e){e=lab[id]=document.createElement('span');e.style.setProperty('--c',color);e.className=cls;$('labels').append(e)}e.hidden=false;if(e.textContent!==text)e.textContent=text;e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}
function overlay(t){
  const show={},V=F.V,over=S.view==='over',f=H/2/Math.tan(cam.fov*RAD/2);
  const bs=stage(t),arrB=S.view==='planet'&&bs!=='comet'&&t>DUR&&len(sub(V.p,at(bs,t).p))<(t<20*DAY?4e6:4e7)?bs:null;const cand=[];for(const b in BODIES){if(b==='sun'){if(over)cand.push([b,[0,0,0],1e9]);continue}const s=at(b,t);if(!s)continue;const B=BODIES[b],d=len(sub(s.p,F.C)),px=B.r*(M[b].k||1)/d*f;
    if(over&&B.of)continue;if(over&&B.shape&&Math.abs(t-CA[b][0])>120*DAY)continue;if(!over&&px<.02&&S.view==='follow'&&b!=='earth'&&b!==bs)continue;if(B.of){const q=len(sub(s.p,at(B.of,t).p))/d*f;if(q<26)continue}
    if(px>90||F.alt<900||S.view==='probe'&&S.tgt==='philae'||F.wn>.5&&dot(unit(sub(s.p,F.C)),F.up)<.3)continue;cand.push([b,s.p,px])}
  cand.sort((a,b)=>b[2]-a[2]);const used=[];
  const tag=(id,p,n,c)=>{const q=project(p);if(!q)return;if(used.some(u=>Math.abs(u[0]-q[0])<70&&Math.abs(u[1]-q[1])<16))return;used.push(q);show[id]=1;label(id,q,n,c)};
  if(S.view!=='probe'&&S.view!=='follow'){tag('vg',V.p,'羅塞塔號','#ffb454');if(!over&&t>TC.sep)tag('ph',at('philae',t).p,'菲萊','#8fe0c0')}
  else if(S.view==='follow'&&t>TC.sep){const o=F.sh==='philae'?['vg',V.p,'羅塞塔號','#ffb454']:['ph',at('philae',t).p,'菲萊','#8fe0c0'],d=len(sub(o[1],F.C));if(d>.12&&!(F.ac&&hidden(F.C,o[1])))tag(...o)}
  const box=['tele','assist','clock','views'].map(i=>$(i)).filter(e=>!e.hidden).map(e=>e.getBoundingClientRect()),hid=q=>box.some(b=>q[0]>b.left-70&&q[0]<b.right+8&&q[1]>b.top-8&&q[1]<b.bottom+10)||q[1]>H-DK;
  const occ=(p,self)=>{for(const b in M){if(b===self)continue;const s=at(b,t);if(!s)continue;const c=sub(s.p,F.C),d=sub(p,F.C),L=len(d),u=mul(d,1/L),m=dot(c,u);if(m>0&&m<L&&len(sub(c,mul(u,m)))<BODIES[b].r*(M[b].k||1)*(b==='comet'?.6:.98))return 1}return 0};
  for(const[b,p,px]of cand){const q=project(p);if(!q||hid(q)||(b===arrB)||(S.view==='follow'&&t>DUR&&Math.hypot(q[0]-W/2+OX,q[1]-H/2+OY)<f*.0024/(F.z||.015))||used.some(u=>Math.abs(u[0]-q[0])<74&&Math.abs(u[1]-q[1])<17)||occ(p,b))continue;used.push(q);show[b]=1;label(b,[q[0]+(px>5?px*.72:0),q[1]-(px>5?px*.72:0)],BODIES[b].name,BODIES[b].color,px>5?'ring':'')}
  if(cons&&cons.visible)conL.forEach((c,i)=>{const q=project(add(F.C,mul(c.at,1e7)));if(!q||hid(q)||used.some(u=>Math.abs(u[0]-q[0])<80&&Math.abs(u[1]-q[1])<20)||occ(add(F.C,mul(c.at,1e13)),''))return;used.push(q);show['c'+i]=1;label('c'+i,[q[0]-24,q[1]],c.name,'#8fa9d6','con')});
  for(const k in lab)if(!show[k]&&!k.startsWith('a_'))lab[k].hidden=true;
  // arrows
  let svg='';const arrows=[];
  if(S.view==='planet'||over){const b=bs,B=at(b,t),R=len(sub(V.p,B.p)),near=b!=='comet'&&t>DUR&&(b==='earth'?R<4e6:R<4e7);
    if(near&&!over){const k=len(sub(at(target(t),t).p,F.C))*.007;arrows.push(['p',B.p,B.v,k,BODIES[b].color,BODIES[b].name+' '+num(len(B.v),1)+' km/s'],['v',V.p,V.v,k,'#ffb454','羅塞塔 '+num(len(V.v),1)+' km/s'])}
    else if(over)arrows.push(['v',V.p,V.v,len(F.C)*.004,'#ffb454',''])}
  for(const a of arrows){const q=project(a[1]),e=project(add(a[1],mul(a[2],a[3])));if(!q||!e){a.off=1;continue}const dx=e[0]-q[0],dy=e[1]-q[1],l=Math.hypot(dx,dy)||1,x=dx/l,y=dy/l;
    svg+=`<path d="M${q[0]} ${q[1]}L${e[0]-x*8} ${e[1]-y*8}" stroke="${a[4]}" stroke-width="3"/><path d="M${e[0]} ${e[1]}l${-12*x-5*y} ${-12*y+5*x}l${10*y} ${-10*x}z" fill="${a[4]}"/>`;if(a[5])label('a_'+a[0],e,a[5],a[4],'arr')}
  for(const k of['p','v'])if(lab['a_'+k])lab['a_'+k].hidden=!arrows.some(a=>a[0]===k&&!a.off&&a[5]);
  $('over').innerHTML=svg;
  $('fov').hidden=S.view!=='probe'||cam.fov>40||S.tgt==='philae'||W<H&&cam.fov>9;if(!$('fov').hidden)for(const[i,a]of[['nav',5],['nac',2.2]]){const s=f*2*Math.tan(a*RAD/2),e=$(i);e.style.width=e.style.height=s+'px';e.hidden=s<34||s>Math.min(W,H)}}

const hidden=(a,b)=>{const c=F.co.p,d=sub(b,a),L=len(d),u=mul(d,1/L),q=sub(c,a),m=dot(q,u);return F.wn>.5?dot(d,into(F.ac,localFrame(siteOf(F.sh,S.t)).n))<0:m>0&&m<L&&len(sub(q,mul(u,m)))<1.2};
// ---- instruments
const PLAY='<svg width="20" height="22" fill="currentColor"><path d="M2 1l17 10L2 21z"/></svg>',PAUSE='<svg width="20" height="22" fill="currentColor"><path d="M2 1h6v20H2zM12 1h6v20h-6z"/></svg>';
let base1={};
function encounter(t){let f=FLY[0];for(const g of FLY)if(Math.abs(t-g.t)<Math.abs(t-f.t))f=g;return{...f,on:Math.abs(t-f.t)<20*DAY&&!BODIES[f.b].shape}}
function flyby(f){if(base1[f.id])return base1[f.id];const g=t=>({V:at('rosetta',t).v,P:at(f.b,t).v});const i=g(f.t-19.9*DAY),o=g(f.t+19.9*DAY);return base1[f.id]={i,o,ri:sub(i.V,i.P),ro:sub(o.V,o.P)}}
function assist(t){const e=encounter(t);$('assist').hidden=!e.on||S.view==='probe';if($('assist').hidden)return;const f=flyby(e),n=BODIES[e.b].name,P=at(e.b,t).v,V=at('rosetta',t).v;
  const ex=unit(P),ez=unit(cross(f.ri,f.ro)),nn=Math.abs(dot(ez,ex))>.9?[0,0,1]:ez,ey=unit(sub(cross(nn,ex),[0,0,0])),q=v=>[dot(v,ex),dot(v,ey)];
  const pts=[[0,0],q(P),q(f.i.V),q(f.o.V),q(V)],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min(224/(x1-x0||1),150/(y1-y0||1)),X=p=>[(p[0]-(x0+x1)/2)*k+130,95-(p[1]-(y0+y1)/2)*k];
  const ar=(a,b,c,w=3,d='')=>{a=X(a);b=X(b);const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l,y=(b[1]-a[1])/l;return`<path d="M${a}L${b[0]-x*7},${b[1]-y*7}" stroke="${c}" stroke-width="${w}" fill="none" ${d&&'stroke-dasharray="4 4"'}/><path d="M${b}l${-9*x-4*y},${-9*y+4*x}l${8*y},${-8*x}z" fill="${c}"/>`};
  $('asT').textContent=len(f.o.V)>len(f.i.V)?`向${n}借速度`:`讓${n}拉慢並轉向`;
  $('asS').innerHTML=ar([0,0],q(f.i.V),'#b3ada1',1.5,1)+ar([0,0],q(P),BODIES[e.b].color)+ar(q(P),q(V),'#fff',2)+ar([0,0],q(V),'#ffb454');
  const a=len(f.i.V),b=len(f.o.V);
  $('asP').innerHTML=`<span style="color:${BODIES[e.b].color}">${n}公轉 ${num(len(P),1)}</span> 加上 相對${n}的速度 ${num(len(sub(V,P)),1)}，合成<b style="color:#ffb454"> 相對太陽 ${num(len(V),1)} km/s</b>。<br>飛掠前後各 20 天相比：相對${n} ${num(len(f.ri),1)} → ${num(len(f.ro),1)}，相對太陽 ${num(a,1)} → <b>${num(b,1)}</b> km/s。`}
const cuts=()=>[[0,()=>'庫魯 ELA-3 發射台，倒數 '+Math.ceil(-S.t)+' 秒'],[588.7,'升空'],[6989,'滑行，等待上面級點火'],[7985,'加速離開地球'],[DUR,'準備分離'],[DUR+1500,'展開太陽能板'],[20*DAY,'離開地球'],[TC.near-20*DAY,null],[TC.arr,'接近彗星'],[TC.sep,'環繞彗星'],[TC.t1,'菲萊下降中'],[TC.tg,'第一次彈跳'],[TC.t2,'擦撞後繼續飄'],[TC.t3,'第二次彈跳'],[TC.off,'菲萊停在懸崖下'],[TC.down,'伴飛彗星'],[TEND-1,'最後下降'],[1e99,'任務結束']];
function phase(t){for(const f of FLY)if(Math.abs(t-f.t)<20*DAY&&t>21*DAY){const d=t-f.t;return`飛掠${BODIES[f.b].name}，最近點${d<0?'前':'後'} ${span(Math.abs(d))}`}
  for(const[a,n]of cuts())if(t<a){if(n)return typeof n==='function'?n():n;break}
  if(t>TC.hib&&t<TC.up)return'休眠中';const x=FLY.find(f=>t<f.t);return'飛向'+(x?BODIES[x.b].name:'67P 彗星')}
let uiN=0,cost=0;
function ui(t){const V=at('rosetta',t),E=rel('rosetta','earth',t),n=nearest(t),ea=t<3*DAY,sh=shipOf(t),L=[];
  $('date').textContent=dateText(t)+' UTC';$('phase').textContent=phase(t);
  if(ea){const h=t<=0?0:altitude(t);L.push(['相對地心速度',num(len(E.v),2)+' km/s'],['高度',dist(Math.max(0,h))]);if(t>DUR)L.push(['相對太陽速度',num(len(V.v),2)+' km/s'])}
  else if(t>TC.near){const h=height(sh,t),c=rel('rosetta','comet',t);
    if(h!==null&&h<2.5e4&&(sh==='rosetta'||t<TC.t3+3*DAY)){const t0=Math.max(t-4,TC.sep),t1=Math.min(t+4,TEND-1),v=(height(sh,t1)-height(sh,Math.min(t0,t1-4)))/(t1-Math.min(t0,t1-4));L.push([(sh==='philae'?'菲萊':'羅塞塔號')+'離地',h<1?(sh==='philae'&&t>TC.t3?'停在地面':num(h,1)+' 公尺'):h<1000?num(h,h<30?1:0)+' 公尺':num(h/1000,1)+' 公里']);if(!(sh==='philae'&&t>TC.t3))L.push([v>.005?'上升速度':'下降速度',num(Math.abs(v),2)+' 公尺/秒']);if(sh==='philae'&&h<400)L.push(['菲萊的陽光',LIT?'照得到':'在陰影裡'])}
    else L.push(['羅塞塔號離彗星中心',dist(len(c.p))]);
    L.push(['彗星離太陽',num(len(at('comet',t).p)/AU,2)+' 天文單位'],['訊號到地球要',span(len(E.p)/LIGHT)])}
  else{L.push(['相對太陽速度',num(len(V.v),2)+' km/s'],['距離地球',dist(len(E.p))],['訊號到地球要',span(len(E.p)/LIGHT)],['距離太陽',num(len(V.p)/AU,2)+' 天文單位']);
    const b=n.k>.0002||BODIES[n.b].shape&&n.k>1e-6?n.b:null;if(b&&b!=='earth')L.push([`距離${BODIES[b].name}中心`,dist(len(rel('rosetta',b,t).p))]);else if(t>TC.up-900*DAY)L.push(['距離 67P 彗星',dist(len(rel('rosetta','comet',t).p))])}
  const h=L.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join(''),dl=$('tele').firstElementChild;if(dl.innerHTML!==h)dl.innerHTML=h;
  const lv=live(),r=lv?show.rate():rateOf(S.rate),c=!lv&&$('slow').checked?speedCap(t):1e9,e=Math.min(r,c);if(lv)$('rate').value=clamp(Math.log(Math.max(1,r))/Math.log(60*DAY)*1000,0,1000);$('rateT').textContent=`1 秒 = ${e<1.5?'1 秒（真實時間）':span(e)}${c<r&&e>=1.5?'，自動放慢中':c<r?'，自動放慢':''}`;
  assist(t);chart(t);photo(t)}
let phCur=null,phOff=null;
function photo(t){const p=PHOTOS.find(p=>t>=p.ta&&t<p.tb);
  if(p!==phCur){phCur=p;if(p!==phOff)phOff=null;if(p){$('phb').firstElementChild.src=`tex/${p.img}.webp`;$('phb').firstElementChild.alt=p.alt;$('photo').querySelector('figcaption').textContent=p.cap}}$('photo').hidden=!p||p===phOff||!$('assist').hidden}
function altitude(t){const p=rel('rosetta','earth',t).p,s=axes('earth',t),z=dot(p,s.z),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/6378.137)**2+(Math.sin(l)/6356.752)**2)}

// the chart doubles as the time line; each stage plots the number that matters there
const memoC={};
const SUN_V=['相對太陽速度 km/s',t=>len(at('rosetta',t).v)];
function rng(t){const all={id:'all',a:0,b:TEND,n:SUN_V[0],f:SUN_V[1]};if(S.range==='all')return all;
  if(t<DUR+300)return{id:'launch',a:-12,b:DUR+300,n:'高度 公里',f:t=>t<=0?0:altitude(t)};if(t<3*DAY)return{id:'leave',a:0,b:3*DAY,n:'相對地心速度 km/s',f:t=>len(rel('rosetta','earth',t).v)};
  for(const f of FLY)if(Math.abs(t-f.t)<6*DAY)return{id:f.id,a:f.t-6*DAY,b:f.t+6*DAY,mid:f.t,n:SUN_V[0],f:SUN_V[1]};
  if(t>=TC.sep-600&&t<TC.t1-420)return{id:'down',a:TC.sep,b:TC.t1,n:'菲萊離地 公里',f:t=>height('philae',Math.max(TC.sep,t))/1000};
  if(t>=TC.t1-420&&t<TC.t3+1800)return{id:'hop',a:TC.t1-420,b:TC.t3+300,n:'菲萊離地 公尺',f:t=>height('philae',t)};
  if(t>=G.down[0][0])return{id:'end',a:G.down[0][0],b:TEND,n:'羅塞塔號離地 公里',f:t=>height('rosetta',t)/1000};
  if(t>=TC.near)return{id:'comet',a:TC.near,b:TEND,log:1,n:'離彗星中心 公里',f:t=>len(rel('rosetta','comet',t).p)};return all}
function curve(R){if(memoC[R.id])return memoC[R.id];const n=R.id==='comet'?2600:900,T0=[];for(let i=0;i<=n;i++)T0.push(R.a+(R.b-R.a)*i/n);if(R.id==='all')for(const f of FLY)for(let i=-60;i<=60;i++)T0.push(f.t+Math.sign(i)*(i/60)**2*5*DAY);T0.sort((a,b)=>a-b);
  return memoC[R.id]=T0.filter(t=>R.id!=='all'||t>=2*DAY).map(t=>[t,R.f(t)])}
const snd=new Sound();
function hear(t){if(!snd.ctx)return;const near=S.view==='follow'&&t<DUR+20,V=at('rosetta',t).p,day=t>TC.sep-DAY&&t<TC.t3+DAY||t>TC.down;snd.update({t,play:S.play&&!drag,d:near?len(sub(V,F.C))*1000:1e6,h:t<=0?0:altitude(t),near,phase:t<DUR+600?'launch':day||t>TC.near-10*DAY&&t<TC.arr+20*DAY||FLY.some(f=>Math.abs(t-f.t)<3*DAY)?'flyby':'cruise'});
  if(S.play&&hear.t<t&&t-hear.t<400)for(const[x,a]of[[TC.t1,.9],[TC.tg,.6],[TC.t2,.6],[TC.t3,.4],[TEND-.5,1]])if(hear.t<x&&t>=x)snd.thud(a);hear.t=t}
let drag=null;
const TK={launch:()=>[0,1200,2400,3600,4800,6000,7200].map(x=>[x,x?x/60+' 分':'升空']),leave:()=>[0,1,2,3].map(x=>[x*DAY,x?x+' 天':'升空']),all:()=>Array.from({length:12},(_,i)=>[(Date.UTC(2005+i,0,1)-LIFT)/1000,''+(2005+i)]),comet:()=>['2014-10','2015-01','2015-04','2015-07','2015-10','2016-01','2016-04','2016-07'].map(s=>[secs(s+'-01T00:00:00Z'),+s.slice(5)===1?s.slice(0,4)+' 年':+s.slice(5)+' 月']),
  hr:(R,st)=>{const o=[];for(let x=Math.ceil(Date.parse(utc(R.a).toISOString())/st/1000)*st*1000;secs(new Date(x).toISOString())<R.b;x+=st*1000){const d=new Date(x);o.push([secs(d.toISOString()),d.getUTCHours()+':'+p2(d.getUTCMinutes())])}return o}};
function chart(t){const c=$('chart'),pr=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*pr)||c.height!==Math.round(h*pr)){c.width=Math.round(w*pr);c.height=Math.round(h*pr)}
  const g=c.getContext('2d'),R=drag||rng(t),A=curve(R),mx=R.mx||(R.mx=Math.max(...A.map(a=>a[1]))),st=R.log?1:[1,2,5,10,20,50,100,200,500,1e3,2e3,5e3].find(s=>mx/s<=5),top=R.log?1e4:Math.ceil(mx/st)*st,x0=R.log||top>999?46:34,y0=h-20,X=x=>x0+(x-R.a)/(R.b-R.a)*(w-x0-4),q=v=>R.log?clamp(Math.log10(Math.max(v,2))/4,0,1):v/top,Y=v=>y0-q(v)*(y0-24);c._R=R;c._x0=x0;
  g.setTransform(pr,0,0,pr,0,0);g.clearRect(0,0,w,h);g.font='13px "Barlow Semi Condensed","Noto Sans TC",sans-serif';g.fillStyle='#b3ada1';g.textAlign='left';g.fillText(R.n,0,13);
  g.textAlign='right';g.strokeStyle='#ffffff1f';g.lineWidth=1;for(const v of R.log?[10,100,1000,10000]:[0,top/2,top]){g.fillText(num(v,v%1?1:0),x0-6,Y(v)+4);g.beginPath();g.moveTo(x0,Y(v));g.lineTo(w,Y(v));g.stroke()}
  g.textAlign='center';const tk=R.tk||(R.tk=R.mid?[-4,-2,0,2,4].map(d=>[R.mid+d*DAY,d?(d>0?'後 ':'前 ')+Math.abs(d)+' 天':'最近點']):TK[R.id]?TK[R.id]():TK.hr(R,R.id==='hop'?1800:R.id==='down'?3600:7200));
  let lx=-99;for(const[x,s]of tk){const p=X(x);if(p>x0+14&&p<w-22&&p-lx>54){g.fillText(s,p,h-4);lx=p}}
  const path=lim=>{g.beginPath();let f=1;for(const[x,v]of A){if(x>lim)break;f?g.moveTo(X(x),Y(v)):g.lineTo(X(x),Y(v));f=0}};
  g.lineWidth=2;g.strokeStyle='#ffffff59';path(1e99);g.stroke();g.strokeStyle='#ffb454';g.lineWidth=2.5;path(t);g.stroke();
  for(const e of EV)if(e.t>=R.a&&e.t<=R.b&&e.chip){g.fillStyle='#bfe4ff';g.fillRect(X(e.t)-1,y0-5,2,5)}
  const now=R.f(clamp(t,R.id==='all'?2*DAY:R.a,R.b)),px=clamp(X(t),x0,w-4);g.strokeStyle='#f3efe6';g.lineWidth=1;g.beginPath();g.moveTo(px,18);g.lineTo(px,y0);g.stroke();g.fillStyle='#f3efe6';g.beginPath();g.arc(px,Y(now),4,0,7);g.fill();
  c.setAttribute('aria-valuetext',dateText(t)+' UTC，'+R.n+' '+num(now,1))}

// ---- control
const EV=[];
function seek(t,show){S.t=clamp(t,-12,TEND);snap=true;SLIP=0;lamp.k=undefined;litK=null;const e=EV.filter(e=>Math.abs(e.t-S.t)<1);if(show&&e[0])say(e[0].text);else $('cap').style.opacity=0;S._e=EV.findIndex(e=>e.t>S.t+1);if(S._e<0)S._e=EV.length;cost=0}
function say(s){if(live())return;$('cap').textContent=s;$('cap').style.opacity=1;lastCap=performance.now()}
function setPlay(p){S.play=p;$('play').innerHTML=p?PAUSE:PLAY;$('play').setAttribute('aria-label',p?'暫停':'播放')}
function setView(v){S.view=v;snap=true;document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));const s=$('tgt'),opt=(k,n)=>`<option value="${k}">${n}</option>`;
  s.innerHTML=v==='follow'?opt('auto','自動切換')+opt('rosetta','羅塞塔號')+opt('philae','菲萊'):v==='probe'?opt('auto','自動對準')+opt('philae','從菲萊看')+TARGETS.map(b=>opt(b,BODIES[b].name)).join(''):opt('auto','自動選星球')+TARGETS.map(b=>opt(b,BODIES[b].name)).join('');
  s.setAttribute('aria-label',v==='follow'?'跟隨哪一艘':'看哪個目標');if(v==='planet'&&S.tgt==='philae')S.tgt='auto';s.value=v==='follow'?S.ship:S.tgt;s.disabled=v==='over'}
function setRange(r){S.range=r;for(const x of['auto','all'])$('r-'+x).setAttribute('aria-pressed',x===r)}
function size(){W=innerWidth;H=innerHeight;DK=$('deck').offsetHeight;document.documentElement.style.setProperty('--dk',DK+'px');$('cap').style.bottom=DK+14+'px';$('fov').style.bottom=DK+'px';if(W<=600)$('assist').style.bottom=DK+8+'px';gl.setPixelRatio(Math.min(+$('q').value,(devicePixelRatio||1)*1.5));gl.setSize(W,H,false);if(LS){LS.vol={'.75':.34,'1.25':.5,'2':.6}[$('q').value]||.5;LS.size(cv.width,cv.height)}if(stars)stars.material.uniforms.pr.value=gl.getPixelRatio()}
function zoom(k){const o=ORB[S.view];if(S.view==='probe')o.fov=clamp((o.fov||F.fov)*k,.2,90);else if(S.view==='follow')o.z=clamp((o.z||F.z*1000)*k,2.5,5000);else if(S.view==='planet')o.z=clamp((o.z||o.now)*k,target(S.t)==='comet'?1.7:1.15,4000);else o.z=clamp((o.z||o.now)*k,3e6,2.6e10)}
function controls(){
  const P0=(()=>{try{return JSON.parse(localStorage.getItem('rossound'))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem('rossound',JSON.stringify({fx:$('sfx').checked,mu:$('mus').checked,vol:+$('vol').value}))}catch(e){}};
  $('sfx').checked=P0.fx??true;$('mus').checked=P0.mu??true;$('vol').value=P0.vol??70;snd.set('fx',$('sfx').checked);snd.set('mu',$('mus').checked);snd.set('vol',$('vol').value/100);
  $('sfx').onchange=e=>{snd.set('fx',e.target.checked);keep()};$('mus').onchange=e=>{snd.set('mu',e.target.checked);keep()};$('vol').oninput=e=>{snd.set('vol',e.target.value/100);keep()};
  addEventListener('pointerdown',e=>{if($('set').open&&!$('set').contains(e.target))$('set').open=false});
  $('views').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('')+'<select id="tgt"></select>';
  $('views').onclick=e=>{const v=e.target.dataset.v;if(v)setView(v)};$('tgt').onchange=e=>{const v=e.target.value;ORB.follow.z=ORB.planet.z=null;ORB.probe.fov=null;snap=true;if(S.view==='follow'){S.ship=v;return}S.tgt=v;if(v==='philae'&&S.t<TC.sep)say('菲萊還沒分離，先顯示羅塞塔號的畫面。');else if(v!=='auto'&&v!=='philae'&&!at(v,S.t))say(`${BODIES[v].name}的資料只涵蓋飛掠前後，先顯示目前的目標。`)};
  $('jump').innerHTML=EV.filter(e=>e.chip).map((e,i)=>`<button data-i="${EV.indexOf(e)}">${e.chip}</button>`).join('');
  $('jump').onclick=e=>{const v=EV[e.target.dataset.i];if(!v)return;leave(1);begin();S.ship=/philae|rosetta/.test(v.tgt)?v.tgt:'auto';S.tgt=v.tgt&&BODIES[v.tgt]?v.tgt:'auto';for(const k of['follow','planet','over'])ORB[k].z=null;ORB.follow.yaw=1.25;ORB.follow.pitch=.12;ORB.probe.fov=null;setView(v.view||'follow');seek(v.t-(v.lead||0)*3600,1);if(v.lead)say(`接下來：${/^小行星/.test(v.chip)?'飛掠':''}${v.chip}。`)};
  $('play').onclick=()=>{begin();if(S.t>=TEND)seek(-12);setPlay(!S.play)};$('live').onclick=$('go2').onclick=()=>onair(0);$('shx').onclick=()=>leave();$('shch').onchange=e=>show.jump(+e.target.value);$('rate').oninput=e=>{const v=+e.target.value;leave();S.rate=v;$('rate').value=v};$('q').onchange=size;$('range').onclick=e=>{if(e.target.dataset.r)setRange(e.target.dataset.r)};
  $('photo').onclick=e=>{if(e.target.id==='phx'){phOff=phCur;$('photo').hidden=true}else{const b=$('photo').classList.toggle('big');$('phb').setAttribute('aria-expanded',b)}};$('about').onclick=()=>$('src').showModal();$('close').onclick=()=>$('src').close();$('go').onclick=()=>{begin();setPlay(true)};
  const c=$('chart'),to=e=>{const R=drag,r=c.getBoundingClientRect();seek(R[1]+(e.clientX-r.left-c._x0)/(r.width-c._x0-4)*(R[2]-R[1]))};
  c.onpointerdown=e=>{begin();leave(1);drag=c._R;c.setPointerCapture(e.pointerId);to(e)};c.onpointermove=e=>drag&&to(e);c.onpointerup=c.onpointercancel=()=>drag=null;
  const P=new Map();let pinch=0;
  cv.onpointerdown=e=>{if(live())show.spin=null;P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom(pinch/d);pinch=d;return}const o=ORB[S.view];if(o.yaw!==undefined){o.yaw-=dx*.006;o.pitch=clamp(o.pitch+dy*.005,S.view==='over'?.05:-1.5,1.5)}};
  cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pinch=0};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))};
  addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)||$('src').open)return;if(e.code==='Space'){if(e.target.tagName==='BUTTON')return;e.preventDefault();$('play').click()}else if(e.key>='1'&&e.key<='4')setView(VIEWS[e.key-1][0]);else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){leave();S.rate=clamp(S.rate+(e.key==='ArrowRight'?25:-25),0,1000);$('rate').value=S.rate}});
  addEventListener('resize',size)}
function begin(){if(S.started)return;S.started=true;$('start').hidden=true;document.body.classList.remove('intro');size();try{snd.start()}catch(e){console.error(e)}}
let show=null;const live=()=>show&&show.on;
function leave(quiet){if(!live())return;show.stop();S.rate=930;$('rate').value=930;S.ship=S.tgt='auto';if(S.t<-12)S.t=-12;setView(S.view);S._e=EV.findIndex(e=>e.t>S.t+1);if(S._e<0)S._e=EV.length;if(!quiet)say('已離開轉播，現在由你操作。')}
function onair(i){if(!show||!show.D)return;begin();setRange('auto');show.start(i)}
let last=0,slowT=0;
function frame(now){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(S.play&&S.t>0&&S.t<200&&LS){slowT=dt>.036?slowT+dt:Math.max(0,slowT-dt);if(slowT>1.2&&LS.vol>.2){LS.vol*=.72;LS.size(cv.width,cv.height);slowT=0}}step(dt);requestAnimationFrame(frame)}
// what turns by itself between two moments: the comet, and Philae tumbling between its touchdowns
function spinOn(t0,dt){
  if(!(dt&&S.t>TC.near-60*DAY))return;const dT=S.t-t0,w=Math.abs(cometSpin(S.t).rate)*dT,mx=1.1*dt,busy=S.t>TC.sep-3600&&S.t<TC.t3+3600||S.t>TC.down; // never turn faster than the eye can follow
  if(w>mx&&!busy)SLIP-=w-mx;else{SLIP=((SLIP+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;SLIP*=busy?0:Math.exp(-dt*1.2)}
  const cap=x=>Math.min(x*dT,2.2*dt);if(S.t>TC.t1&&S.t<TC.t3){if(S.t<TC.tg)SPA+=cap(2*Math.PI/13*sm(TC.t1+.6,TC.t1+45,S.t));else TUM+=cap(2*Math.PI/24)}}
function step(dt){
  if(live()){const t0=S.t,k=show.key(show.pos);S.t=clamp(show.tick(dt,S.play),-60,TEND);if(live()&&S.play&&show.key(show.pos)-k<2&&S.t>t0&&S.t-t0<show.rate()*dt*4+1)spinOn(t0,dt);if(!live()&&S.t>=TEND)S._e=EV.length}
  else if(S.play&&!drag){let left=dt;const t0=S.t;for(let i=0;i<8;i++){const r=Math.min(rateOf(S.rate),$('slow').checked?speedCap(S.t):1e9);S.t=Math.min(TEND,S.t+r*left/8)}
    spinOn(t0,dt);
    if(S.t>=TEND){S.t=TEND;setPlay(false);say(EV[EV.length-1].text);S._e=EV.length}
    while(S._e>=0&&S._e<EV.length&&EV[S._e].t<=S.t){say(EV[S._e].text);S._e++}}
  if(performance.now()-lastCap>9000&&S.play)$('cap').style.opacity=0;
  draw(dt);hear(S.t);if(uiN++%4===0)ui(S.t)}

let CM;
async function json(u){total++;const r=await fetch(u);if(!r.ok)throw Error(u);const j=await r.json();tick();return j}
async function boot(){
  size();$('real').innerHTML=REAL.map(x=>`<li>${x}</li>`).join('');$('sim').innerHTML=SIM.map(x=>`<li>${x}</li>`).join('');
  CM=new Comet(gl);total+=5;const cm=CM.load(tick);
  const[tr,st,co]=await Promise.all([json('data/tracks.json'),json('data/stars.json'),json('data/constellations.json')]);
  G=tr;ROT=G.rot;CA=G.CA;TEND=CA.end;for(const k of G.tracks)(T[k.body+'@'+k.frame]=T[k.body+'@'+k.frame]||[]).push(k);
  FLY=['earth1','mars','earth2','steins','earth3','lutetia'].map(id=>({id,b:id.replace(/\d/,''),t:CA[id][0]}));
  const c=G.philae.c;TC={sep:seg('philae@cometfix',c.t1).t[0],t1:c.t1,tg:c.tg,t2:c.t2,t3:c.t3,near:seg('rosetta@comet',c.t1).t[0],arr:secs('2014-08-06T09:06:00Z'),off:secs('2014-11-15T00:36:00Z'),wake:secs('2015-06-13T20:28:00Z'),hib:secs('2011-06-08T14:00:00Z'),up:secs('2014-01-20T18:18:00Z'),down:G.down[0][0]};
  SLOW=[[TC.arr,4*3600,.2,.2],[TC.sep,12,.3,.13],[TC.t1,1.5,.12,.08],[TC.tg,2.5,.12,.1],[TC.t2,2.5,.12,.08],[TC.t3,6,.08,.5],[TEND,4,.07,1]];
  const w0=onto(axes('earth',0),hermite(seg('rosetta@earth',0),0).p);PADF=w0;
  for(const e of EVENTS){const f=FLY.find(f=>f.id===e.at),t=f?f.t:typeof e.at==='number'?e.at:Math.min(TEND,secs(e.at)),d=f?CA[f.id][1]:0;EV.push({...e,t,text:e.text.replace('{d}',num(d)).replace('{a}',num(d-(f?BODIES[f.b].r:0)))})}
  EV.sort((a,b)=>a.t-b.t);S._e=0;for(const p of PHOTOS){p.ta=secs(p.a);p.tb=secs(p.b)}
  // the last metres: end exactly on the ground
  {const k=seg('rosetta@comet',TEND),n=k.t.length,ax=axes('comet',TEND),off=into(ax,G.maat.off);for(let i=0;i<n;i++){const w=sm(TEND-3000,TEND,k.t[i]);if(w>0)for(let j=0;j<3;j++)k.s[i][j]+=off[j]*w*.35}}
  for(const b in BODIES)if(b!=='sun')makeBody(b);makeStars(st);makeCons(co);makeRocket();LS=new Launch(gl,scene,base,cam);LS.setTrail(trail);const lt=LS.load(tex),cr=makeCraft();cr.catch(e=>console.error(e));
  const pts=[],tm=[];for(let t=0;t<TEND;t+=(FLY.some(f=>Math.abs(t-f.t)<20*DAY)?.5:3)*DAY){pts.push(at('rosetta',t).p);tm.push(t)}line('sun',pts,tm,'#ffb454');
  ['earth','mars','steins','lutetia'].forEach(f=>T['rosetta@'+f].forEach((k,i)=>{const q=[],w=[];for(let j=0;j<k.t.length-1;j++)for(let m=0;m<6;m++){const x=k.t[j]+(k.t[j+1]-k.t[j])*m/6;q.push(hermite(k,x).p);w.push(x)}Object.assign(line('v_'+f+i,q,w,'#ffb454').userData,{f,a:k.t[0],b:k.t[k.t.length-1]})}));
  {const k=seg('philae@cometfix',c.t1);line('phi',k.s.map(s=>s.slice(0,3)),k.t.map(t=>t-TC.sep),'#8fe0c0')}
  show=new Show({S,ORB,snd,setView,setPlay,size,say,snap:()=>{snap=true;SLIP=0;lamp.k=undefined;litK=null;cost=0}});total++;const sl=show.load().then(()=>{$('go2').disabled=false}).catch(e=>{console.error(e);for(const i of['go2','live','livep'])$(i).hidden=true}).finally(tick);
  controls();setView('follow');setRange('auto');setPlay(false);size();
  await Promise.all([cm,cr,sl]);localFrame('abydos');localFrame('agilkia');CM.build(G.sites);
  {const k=T['philae@cometfix'],q=qw(new THREE.Quaternion(),G.philae.rest).normalize();HOP=new Hop({CM,G,TC,track:t=>{const g=k.find(g=>has(g,t));return g?hermite(g,t).p:G.philae.at},lander:RIG.lander,rest:q,sun:t=>onto(axes('comet',t),unit(mul(at('comet',t).p,-1)))});memoT=NaN}tick();
  $('load').textContent='準備好了';$('go').disabled=false;
  addEventListener('unhandledrejection',e=>console.error(e.reason));
  window.sim={get HOP(){return HOP},show,onair,leave,ui,S,ORB,at,rel,axes,step,seek,setView,setPlay,begin,EV,BODIES,len,CA,TC,get G(){return G},height,philaeQ,speedCap,get F(){return F},gl,cv,CM,SHIP,PHI,RIG,get LS(){return LS},snd,lt,size,get SLIP(){return SLIP}};
  if(!location.hash.includes('test'))requestAnimationFrame(frame);else step(0)}
boot().catch(e=>{console.error(e);$('load').textContent='載入失敗，請重新整理頁面。'});
