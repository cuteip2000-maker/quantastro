import * as THREE from './lib/three.module.js';
import {Launch,skins} from './launch.js';
import {Sound} from './sound.js';
import {Show} from './show.js';
import {BODIES,EVENTS,PLACES,PHOTOS,REAL,SIM} from './content.js';
const $=i=>document.getElementById(i), U=10, DAY=86400, RAD=Math.PI/180, LIGHT=299792.458, AU=149597870.7;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- vectors in km, double precision, ecliptic J2000
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{const l=len(a)||1;return mul(a,1/l)}, lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9?unit(cross(n,[.3,.9,.1])):unit(w)};
const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};

// ---- time: t = elapsed seconds since liftoff
const LIFT=Date.UTC(2006,0,19,19,0,0), LEAP=[Date.UTC(2009,0,1),Date.UTC(2012,6,1),Date.UTC(2015,6,1),Date.UTC(2017,0,1)];
const utc=t=>{let m=LIFT+t*1000;let n=0;for(const l of LEAP)if(m-n*1000>=l+1000)n++;return new Date(m-n*1000)};
const D0=(LIFT-Date.UTC(2000,0,1,12))/864e5+65.184/DAY; // days from J2000 (TDB) at liftoff
const p2=n=>String(n).padStart(2,'0');
const dateText=(t,s=1)=>{const d=utc(t);return `${d.getUTCFullYear()}/${d.getUTCMonth()+1}/${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`+(s?':'+p2(d.getUTCSeconds()):'')};
const num=(x,d=0)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const dist=k=>k<1?num(k*1000)+' 公尺':k<100?num(k,1)+' 公里':k<1e4?num(k)+' 公里':k<1e8?num(k/1e4,k<1e6?1:0)+' 萬公里':num(k/1e8,2)+' 億公里';
const span=s=>s<60?num(s,s<10&&Math.abs(s-Math.round(s))>.05?1:0)+' 秒':s<3600?num(s/60,1)+' 分鐘':s<DAY?num(s/3600,1)+' 小時':num(s/DAY,1)+' 天';

// ---- ephemeris
const T={}; let TEND;const PL=['jupiter','pluto','arrokoth'],CA={},pass=t=>PL.reduce((a,b)=>Math.abs(t-CA[b])<Math.abs(t-CA[a])?b:a);
const MOONS=Object.keys(BODIES).filter(b=>BODIES[b].of);
function hermite(k,t){ // cubic interpolation of JPL state vectors
  const a=k.t;let i=k.i||0;
  if(!(a[i]<=t&&t<=a[i+1])){let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;a[m]<=t?lo=m:hi=m}i=k.i=lo}
  const h=a[i+1]-a[i],x=(t-a[i])/h,A=k.s[i],B=k.s[i+1],x2=x*x,x3=x2*x,p=[0,0,0],v=[0,0,0];
  for(let j=0;j<3;j++){const d=B[j]-A[j],u=A[j+3],w=B[j+3];
    p[j]=A[j]+h*u*(x3-2*x2+x)+d*(3*x2-2*x3)+h*w*(x3-x2);
    v[j]=u*(3*x2-4*x+1)+d/h*(6*x-6*x2)+w*(3*x2-2*x)}
  return {p,v}}
const has=(k,t)=>k&&t>=k.t[0]&&t<=k.t[k.t.length-1];
const ZERO={p:[0,0,0],v:[0,0,0]};
let memoT=NaN,memo={};
function at(b,t){ // heliocentric state
  if(b==='sun')return ZERO;
  if(t!==memoT){memoT=t;memo={}}
  if(memo[b])return memo[b];
  let r;
  if(b==='nh'){
    if(t<0){const e=at('earth',t),q=pad(t);r={p:add(e.p,q.p),v:add(e.v,q.v)}}
    else{const f=[...PL,'earth','sun'].find(f=>has(T['nh@'+f],t)),s=hermite(T['nh@'+f],t),c=at(f,t);r={p:add(c.p,s.p),v:add(c.v,s.v)}}
  }else{const B=BODIES[b]||{},k=T[b+'@'+(B.of||'sun')];
    if(!has(k,t))return null;const s=hermite(k,t),c=at(B.of||'sun',t);r={p:add(c.p,s.p),v:add(c.v,s.v)}}
  return memo[b]=r}
const rel=(a,b,t)=>{const x=at(a,t),y=at(b,t);return x&&y&&{p:sub(x.p,y.p),v:sub(x.v,y.v)}};

// ---- body orientation (IAU rotation model); moons keep one face to their planet
const EPS=23.4392911*RAD, ecl=(x,y,z)=>[x,y*Math.cos(EPS)+z*Math.sin(EPS),-y*Math.sin(EPS)+z*Math.cos(EPS)];
function axes(b,t){
  const B=BODIES[b],d=D0+t/DAY,TT=d/36525;let [ra,de]=B.pole||[0,90];
  if(b==='earth'){ra=-.641*TT;de=90-.557*TT}
  ra*=RAD;de*=RAD;
  const z=ecl(Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de));
  if(B.of){const s=rel(B.of,b,t);const x=perp(s.p,z);return{x,y:cross(z,x),z}}
  const q=ecl(-Math.sin(ra),Math.cos(ra),0),r=cross(z,q),W=((B.W[0]+B.W[1]*d)%360)*RAD;
  const x=add(mul(q,Math.cos(W)),mul(r,Math.sin(W)));return{x,y:cross(z,x),z}}
const LAT=28.5834*RAD,LON=-80.583*RAD;
function site(t){const a=axes('earth',t),to=v=>add(add(mul(a.x,v[0]),mul(a.y,v[1])),mul(a.z,v[2]));
  const e2=1-(6356.752/6378.137)**2,N=6378.137/Math.sqrt(1-e2*Math.sin(LAT)**2);
  const cl=Math.cos(LAT),n=[cl*Math.cos(LON),cl*Math.sin(LON),Math.sin(LAT)];
  const p=to([N*n[0],N*n[1],N*(1-e2)*n[2]]),up=to(n),east=unit(cross(a.z,up));
  return{p,up,east,north:cross(up,east),spin:a.z}}
const pad=t=>{const s=site(t);return{p:s.p,v:cross(mul(s.spin,7.2921159e-5),s.p)}};

// ---- three.js scene. The camera always sits at the origin (floating origin) so metres and billions of km coexist
const cv=$('gl'), gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,1e-3,1e12);
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`, OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const loader=new THREE.TextureLoader(); let done=0,total=1;
const tick=()=>{done++;$('load').textContent=`載入星球影像與軌跡 ${Math.min(99,Math.round(done/total*100))}%`};
function tex(n){total++;return new Promise(r=>loader.load('tex/'+(n.includes('.')?n:n+'.jpg'),x=>{x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;x.wrapS=THREE.RepeatWrapping;tick();r(x)},undefined,()=>{tick();r(null)}))}

const VS_P=LV+`varying vec3 vP;varying vec2 vUv;void main(){vP=position;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`;
const FS_P=LF+`uniform sampler2D map;uniform vec3 tint,sun,rad;uniform float useMap,amb;varying vec3 vP;varying vec2 vUv;
void main(){\n#include <logdepthbuf_fragment>\n vec3 c=mix(tint,texture2D(map,vUv).rgb*tint,useMap);vec3 n=normalize(normalize(vP)/rad);float l=dot(n,sun);
 float k=smoothstep(-.03,.12,l)*max(l,.0)*1.12;gl_FragColor=vec4(c*(k+amb),1.);${OUT}}`;
const FS_A=LF+`uniform vec3 c,col,sun;uniform float R,H,hz;varying vec3 vV;void main(){\n#include <logdepthbuf_fragment>\n vec3 d=normalize(vV);float m=max(0.,dot(c,d));vec3 q=d*m-c;float b=length(q),h=(b-R)/H;float a=h>0.?exp(-h*1.4):.05+.95*exp(h*.45);
 float s=smoothstep(-.25,.35,dot(q/b,sun));if(hz>.5){float f=max(dot(d,sun),0.);a*=.10+1.25*f*f*f;s=smoothstep(-.55,.25,dot(q/b,sun));if(h>0.)a*=.86+.14*cos(h*9.);}gl_FragColor=vec4(col*a*s,a*s);${OUT}}`;
const VS_A=LV+`varying vec3 vV;void main(){vec4 q=modelViewMatrix*vec4(position,1.);vV=(inverse(mat3(viewMatrix))*q.xyz);gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`;
const white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
const sphere=new THREE.SphereGeometry(1,192,96), M={};
// Arrokoth: the mission's shape model, wearing the sharpest photograph on the side that was seen
function rock(o,B){const p=ROCK,g=new THREE.BufferGeometry(),q=b64(p.pos,Int16Array),n=b64(p.nor,Int8Array),v=new Float32Array(q.length),w=new Float32Array(n.length),e=p.scale/32767/B.r;
  for(let i=0;i<q.length;i+=3){v[i]=q[i]*e;v[i+1]=q[i+2]*e;v[i+2]=-q[i+1]*e;w[i]=n[i]/127;w[i+1]=n[i+2]/127;w[i+2]=-n[i+1]/127}
  g.setAttribute('position',new THREE.BufferAttribute(v,3));g.setAttribute('normal',new THREE.BufferAttribute(w,3));g.setAttribute('uv',new THREE.BufferAttribute(b64(p.uv,Float32Array),2));g.setAttribute('k',new THREE.BufferAttribute(b64(p.k,Uint8Array),1,true));g.setIndex(new THREE.BufferAttribute(b64(p.idx,Uint32Array),1));
  o.m=new THREE.ShaderMaterial({uniforms:o.m.uniforms,vertexShader:LV+`attribute float k;varying float K;varying vec3 N,P;varying vec2 T;void main(){K=k;N=normal;P=position;T=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader:LF+`uniform sampler2D map;uniform vec3 sun;varying float K;varying vec3 N,P;varying vec2 T;float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){\n#include <logdepthbuf_fragment>\n vec3 base=vec3(.305,.150,.092)*(.8+.4*vn(P*9.)*.6+.2*vn(P*31.));vec3 c=mix(base,texture2D(map,T).rgb*vec3(.90,.92,.94),K);float l=dot(normalize(N),sun);gl_FragColor=vec4(c*(smoothstep(-.05,.1,l)*pow(max(l,0.),.8)*1.7+.012),1.);${OUT}}`});
  o.mesh=new THREE.Mesh(g,o.m);tex('arrokoth.webp').then(x=>{if(x)o.m.uniforms.map.value=x})}
let ROCK=null;
function makeBody(b){const B=BODIES[b];
  const m=new THREE.ShaderMaterial({vertexShader:VS_P,fragmentShader:FS_P,uniforms:{map:{value:white},useMap:{value:0},tint:{value:new THREE.Color(B.color)},sun:{value:new THREE.Vector3()},rad:{value:new THREE.Vector3(B.r,B.rp||B.r,B.r)},amb:{value:.012}}});
  const o={mesh:new THREE.Mesh(sphere,m),m};if(B.mesh)rock(o,B);scene.add(o.mesh);if(b==='io')plume(o);
  if(B.air){const s=new THREE.ShaderMaterial({vertexShader:VS_A,fragmentShader:FS_A,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Vector3()},col:{value:new THREE.Color(B.air[0])},sun:{value:new THREE.Vector3()},R:{value:1},H:{value:B.air[1]*U},hz:{value:B.haze?1:0}}});o.air=new THREE.Mesh(sphere,s);o.air.renderOrder=3;scene.add(o.air)}
  M[b]=o;
  if(B.tex)tex(B.tex).then(x=>{if(x){m.uniforms.map.value=x;m.uniforms.useMap.value=1;m.uniforms.tint.value.set(B.tint||'#fff')}})}

// Tvashtar on Io: an umbrella of gas and dust, 330 km high, lit by the sun
function plume(o){const la=62*RAD,lo=-122*RAD,n=new THREE.Vector3(Math.cos(la)*Math.cos(lo),Math.sin(la),-Math.cos(la)*Math.sin(lo)),pr=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI/2;pr.push(new THREE.Vector2(Math.cos(a)*.30+.002,Math.sin(a)*.181))}
  const m=new THREE.Mesh(new THREE.LatheGeometry(pr,48),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{sun:o.m.uniforms.sun},vertexShader:LV+`varying vec3 n,e;varying float y;void main(){y=position.y/.181;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`varying vec3 n,e;varying float y;void main(){\n#include <logdepthbuf_fragment>\n float k=1.-abs(dot(normalize(n),normalize(e)));float a=(.16+.75*k*k*k)*(.45+.55*y);gl_FragColor=vec4(vec3(.66,.74,.92)*a,a);${OUT}}`}));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n);m.position.copy(n).multiplyScalar(.985);m.renderOrder=3;o.mesh.add(m)}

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
  tex('milkyway').then(x=>{if(!x)return;x.generateMipmaps=false;x.minFilter=THREE.LinearFilter;x.anisotropy=1;x.needsUpdate=true;milky.material.uniforms.map.value=x;milky.userData.ok=1})}
function makeCons(L){const v=[];for(const c of L)for(const l of c.lines)for(let i=1;i<l.length;i++)v.push(...l[i-1],...l[i]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));
  cons=new THREE.LineSegments(g,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:`void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,fragmentShader:`uniform float k;void main(){gl_FragColor=vec4(.30,.42,.62,.55*k);${OUT}}`}));cons.renderOrder=-8;cons.frustumCulled=false;cons.visible=false;scene.add(cons);conL=L}
// the Kuiper belt as a sprinkle of dots, only to show where it is
let belt=null;function makeBelt(){let q=77;const R=()=>(q=q*16807%2147483647)/2147483647,n=2600,p=new Float32Array(n*3);for(let i=0;i<n;i++){const k=R(),res=k<.22,a=res?39.45:k<.84?42.2+R()*5.2:46+R()*14,e=res?.1+R()*.2:k<.84?R()*.09:.2+R()*.15,inc=(res?14:k<.84?(R()<.5?2.4:10):16)*RAD*Math.sqrt(-2*Math.log(1-R()*.99))*.7,f=R()*6.2832,w=R()*6.2832,r=a*(1-e*e)/(1+e*Math.cos(f))*AU*U,l=f+w;p.set([r*Math.cos(l),r*Math.sin(l),r*Math.sin(inc)*Math.sin(f+R()*6.28)],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));belt=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pr:{value:1}},vertexShader:LV+`uniform float pr;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=2.1*pr;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`void main(){\n#include <logdepthbuf_fragment>\n gl_FragColor=vec4(.38,.86,.84,.55);${OUT}}`}));belt.frustumCulled=false;scene.add(belt)}
// lines that know their own time, so the flown part is bright
const lines={};
function line(id,pts,times,color,fade=1){const g=new THREE.BufferGeometry(),p=new Float32Array(pts.length*3);pts.forEach((v,i)=>p.set([v[0]*U,v[1]*U,v[2]*U],i*3));
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('t',new THREE.BufferAttribute(Float32Array.from(times||pts.map(()=>-1e9)),1));
  const l=new THREE.Line(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},col:{value:new THREE.Color(color)},a:{value:fade}},vertexShader:LV+`attribute float t;varying float T;void main(){T=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float now,a;uniform vec3 col;varying float T;void main(){\n#include <logdepthbuf_fragment>\n gl_FragColor=vec4(col,a*(T<=now?1.:.38));${OUT}}`}));
  l.frustumCulled=false;l.renderOrder=1;scene.add(l);if(lines[id]){scene.remove(lines[id]);lines[id].geometry.dispose()}lines[id]=l;return l}
function ellipse(b,t){ // osculating orbit from the JPL state
  const B=BODIES[b],o=B.of||'sun',s=rel(b,o,t);if(!s)return null;const mu=BODIES[o].gm,r=len(s.p),h=cross(s.p,s.v),e=sub(mul(cross(s.v,h),1/mu),mul(s.p,1/r)),E=len(e),a=1/(2/r-dot(s.v,s.v)/mu),P=E>1e-6?unit(e):unit(s.p),Q=cross(unit(h),P),n=360;
  return Array.from({length:n+1},(_,i)=>{const x=i/n*2*Math.PI;return add(mul(P,a*(Math.cos(x)-E)),mul(Q,a*Math.sqrt(1-E*E)*Math.sin(x)))})}

// ---- New Horizons (NASA model) and the Atlas V 551 (published dimensions, skins from a photograph of the same rocket)
const lamp=new THREE.DirectionalLight('#fff',3.4),fireL=new THREE.PointLight('#ffa04a',0,0,2), fill=new THREE.AmbientLight('#eef0ff',.3);scene.add(lamp,lamp.target,fill,fireL);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0006;lamp.shadow.normalBias=.002;Object.assign(lamp.shadow.camera,{left:-.9,right:.9,top:.9,bottom:-.9,near:.1,far:8});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;
(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),k=g.createLinearGradient(0,0,0,128);k.addColorStop(0,'#3d6fb4');k.addColorStop(.42,'#a9c4dc');k.addColorStop(.5,'#e9e4d6');k.addColorStop(.52,'#6d7359');k.addColorStop(1,'#4a4d3c');g.fillStyle=k;g.fillRect(0,0,256,128);const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl);scene.environment=p.fromEquirectangular(t).texture;p.dispose()})();
const probe=new THREE.Group(), rocket=new THREE.Group(), base=new THREE.Group();scene.add(probe,rocket,base);
const b64=(s,C)=>new C(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
let studio=null; // what the gold foil mirrors in space: black sky, a broad warm glow and two soft bright patches
function space(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#17130f';g.fillRect(0,0,512,256);const spot=(x,y,r,a,b)=>{const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,a);k.addColorStop(.35,b);k.addColorStop(1,'#0000');g.fillStyle=k;g.fillRect(0,0,512,256)};
  spot(130,70,150,'#fff6e4','#8d8071');spot(390,120,120,'#e8eefc','#55585f');spot(260,215,130,'#7a6a55','#3a3026');spot(20,150,60,'#cfc2ae','#4a4238');spot(500,40,60,'#fff','#666');for(let i=0;i<40;i++){g.fillStyle=`rgba(${i%2?'255,240,215':'0,0,0'},.16)`;g.fillRect(i*37%512,i*61%230,26,14)}
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl);studio=p.fromEquirectangular(t).texture;p.dispose()}
async function makeProbe(parts){space();const[A,B,D,nm]=await Promise.all(['nh_tex_01.webp','nh_tex_02.webp','nh_ao_dish.webp','crumple_n.webp'].map(tex));nm.colorSpace=THREE.NoColorSpace;nm.wrapT=THREE.RepeatWrapping;nm.needsUpdate=true;
  const mk={foil_gold:()=>new THREE.MeshStandardMaterial({color:'#f2b545',metalness:1,roughness:.4,normalMap:nm,normalScale:new THREE.Vector2(1.05,1.05),envMap:studio,envMapIntensity:2.6}),
    tex_01:()=>new THREE.MeshStandardMaterial({map:A,metalness:.35,roughness:.5,envMap:studio,envMapIntensity:.9}),tex_02:()=>new THREE.MeshStandardMaterial({map:B,metalness:.2,roughness:.5,envMap:studio,envMapIntensity:.8}),
    AO_dish:()=>new THREE.MeshStandardMaterial({map:D,color:'#efece6',metalness:.05,roughness:.55,envMap:studio,envMapIntensity:.6}),AO_1:()=>new THREE.MeshStandardMaterial({color:'#8d8a86',metalness:.5,roughness:.5,envMap:studio})};
  for(const p of parts){const g=new THREE.BufferGeometry(),q=b64(p.pos,Int16Array),v=new Float32Array(q.length),k=p.scale/32767*mt;for(let i=0;i<q.length;i++)v[i]=q[i]*k;
    g.setAttribute('position',new THREE.BufferAttribute(v,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(p.nor,Int8Array),3,true));g.setAttribute('uv',new THREE.BufferAttribute(b64(p.uv,Float32Array),2));g.setIndex(new THREE.BufferAttribute(b64(p.idx,Uint32Array),1));
    const m=mk[p.name]();m.side=THREE.DoubleSide;const h=new THREE.Mesh(g,m);h.castShadow=h.receiveShadow=true;probe.add(h)}}
const mt=1/100, parts={}; // 1 m = .01 unit
function cyl(g,r1,r2,h,y,mat,x=0,z=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r2*mt,r1*mt,h*mt,40),mat);m.position.set(x*mt,(y+h/2)*mt,z*mt);g.add(m);return m}
const std=(c,r=.5,m=.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function flame(g,r,l,y,x=0,c='#ffb765'){const m=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*2.1*mt,l*mt,28,12,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)},f:{value:1},w:{value:1}},vertexShader:LV+`varying float y;varying vec3 n,e;uniform float w;void main(){y=uv.y;vec3 p=position;p.xz*=mix(w,1.,y);vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`varying float y;varying vec3 n,e;uniform vec3 c;uniform float f;void main(){\n#include <logdepthbuf_fragment>\n float k=pow(abs(dot(normalize(n),normalize(e))),1.4);float a=pow(clamp(y,0.,1.),1.7)*k*f;gl_FragColor=vec4(mix(c,vec3(1.,.96,.86),y*y)*a*1.6,a);${OUT}}`}));m.position.set(x*mt,(y-l/2)*mt,0);m.renderOrder=4;g.add(m);return m}
function makeRocket(){
  const K={};for(const k in skins)K[k]=skins[k]();
  const ph=(n,o={})=>{const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.5,metalness:0,...o});tex(n+'.webp').then(x=>{if(x){x.wrapT=THREE.RepeatWrapping;x.anisotropy=16;if(o.rp){x.repeat.set(1,o.rp);x.offset.set(0,1-o.rp)}m.map=x;m.needsUpdate=true}});delete m.rp;return m};
  const top=ph('av_top',{side:THREE.DoubleSide,roughness:.42}),coreM=(()=>{const m=std('#fff',.4,.3);tex('av_core.webp').then(x=>{if(x){x.wrapT=THREE.RepeatWrapping;x.anisotropy=16;x.repeat.set(1,1.3);x.offset.set(0,-.3);m.map=x;m.needsUpdate=true}});return m})(),srb=ph('av_srb',{roughness:.46});
  const st=new THREE.MeshStandardMaterial({map:K.steel,roughness:.3,metalness:.75}),foam=new THREE.MeshStandardMaterial({map:K.foam,roughness:.6}),dk=std('#2b2a29',.65,.4),pl=std('#eceae5',.5,0),gd=std('#c79a4b',.35,.7),nz=std('#4a4340',.5,.55),ti=std('#b9b4ab',.32,.8);
  const P=n=>{const g=new THREE.Group();rocket.add(g);parts[n]=g;return g};
  // a turned shape whose picture is placed by real height, so the photograph lines up across parts
  const lathe=(g,p,mat,y0,y1,a0=0,a1=2*Math.PI,x=0,z=0)=>{const q=new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(Math.max(r,.001)*mt,y*mt)),a1-a0<6?48:72,a0,a1-a0),u=q.attributes.uv,o=q.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,(a0+u.getX(i)*(a1-a0))/(2*Math.PI),(o.getY(i)/mt-y0)/(y1-y0));const m=new THREE.Mesh(q,mat);m.position.set(x*mt,0,z*mt);g.add(m);return m};
  const bell=(g,r1,r2,h,y,x,z=0,mat=nz)=>lathe(g,Array.from({length:14},(_,i)=>{const u=i/13;return[r1+(r2-r1)*Math.pow(1-u,.62),y+h*u]}),mat,y,y+h,0,2*Math.PI,x,z);
  // five solid boosters, set asymmetrically as on the real AV-010
  for(const[n,L]of[['sA',[-18,18]],['sB',[-146,146,180]]]){const g=P(n);for(const d of L){const a=d*RAD,x=-Math.cos(a)*2.74,z=Math.sin(a)*2.74;cyl(g,.79,.79,16.9,1.1,srb,x,z).rotation.y=-a;
      const nc=[];for(let i=0;i<=16;i++){const u=i/16;nc.push([.79*Math.sqrt(1-Math.pow(u,2.6))*(1-.12*u),18+3.05*u])}lathe(g,nc,pl,18,21,0,2*Math.PI,x-(-Math.cos(a))*.0,z);cyl(g,.83,.83,.5,.9,dk,x,z);bell(g,.3,.62,1.3,-.35,x,z);for(const y of[3,15.6])cyl(g,.12,.12,.5,y,dk,-Math.cos(a)*1.95,Math.sin(a)*1.95)}}
  let g=P('atl');cyl(g,1.905,1.905,32.5,1.5,coreM);lathe(g,[[1.905,34],[1.905,38]],top,34,59.7);cyl(g,1.95,1.905,.7,1.1,dk);for(const z of[-.78,.78])bell(g,.42,.76,2.2,-1.0,0,z);cyl(g,.16,.16,30,3,std('#8d4a34',.5,.2),-.2,-1.98);g.f=flame(g,1.5,40,-1,0,'#ffbf7a');
  g=P('cen');cyl(g,1.525,1.525,9.6,37.2,foam);lathe(g,[[.4,36.4],[1.1,36.7],[1.525,37.2]],st,36,38);lathe(g,[[1.525,46.8],[1.35,47.6],[.95,48.4]],st,46,49);cyl(g,.9,.62,.9,48.3,dk);bell(g,.16,.59,1.9,34.5,0,0,std('#77706a',.4,.7));for(let i=0;i<4;i++)cyl(g,.26,.26,.52,36.5,ti,1.1*Math.cos(i*1.57+.6),1.1*Math.sin(i*1.57+.6));cyl(g,.07,.07,9,37.4,dk,-1.56,0);g.f=flame(g,.6,16,34.5,0,'#8fb0ff');
  g=P('pm');lathe(g,Array.from({length:21},(_,i)=>{const a=i/20*Math.PI;return[.62*Math.sin(a)+.02,50.15-.72*Math.cos(a)]}),ti,49,51);bell(g,.14,.42,.62,48.85,0);cyl(g,.64,.64,.1,50.1,dk);cyl(g,.45,.32,.7,50.75,pl);g.f=flame(g,.42,12,48.85,0,'#ffd08a');
  // the 5.4 m fairing opens along the seam that faces the camera in the photograph
  const fp=[[1.905,38],[2.7,40.5],[2.7,46.6],[2.7,52.4]];for(let i=1;i<=26;i++){const u=i/26;fp.push([NOSE(u),52.4+7.3*u])}
  lathe(P('fE'),fp,top,34,59.7,-Math.PI/2,Math.PI/2);lathe(P('fW'),fp,top,34,59.7,Math.PI/2,1.5*Math.PI);
  rocket.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial)o.castShadow=o.receiveShadow=true})}
const NOSE=u=>{const L=7.3,rn=.45,rho=(2.7*2.7+L*L)/5.4,y=u*L,o=Math.sqrt(Math.max(0,rho*rho-y*y))+2.7-rho;return u>.955?Math.min(o+.02,Math.sqrt(Math.max(0,1-((u-.955)/.045)**2))*(Math.sqrt(rho*rho-(.955*L)**2)+2.7-rho)):o};
// where each stage goes: [name, separation time, drift direction (north, east), engine on, engine off, ...]
const SEP=2690,OFF=SEP+45,STACK=51.9; // STACK: height of the spacecraft's centre above the pad
const STG=[['sA',105,[-1,0]],['sB',107,[1,0]],['fE',203,[0,1]],['fW',203,[0,-1]],['atl',273,[0,0],0,267],['cen',2400,[0,0],283,608,1820,2375],['pm',SEP,[0,0],2432,2520]];
function setRocket(t){const on=(a,b)=>a!==undefined&&t>=a&&t<b;
  for(const[n,sep,dir,a,b,c,d]of STG){const g=parts[n],s=t-sep,al=s<0;g.visible=al||s<40;const fx=n[0]==='f',sb=n[0]==='s',back=al?0:n==='pm'?1.1*s:(fx?.45:sb?1:.7)*(3*s+.9*s*s),side=al?0:(sb?2.6:2.4)*s;
    g.position.set(dir[0]*side*mt,-back*mt,dir[1]*side*mt);const w=al?0:(sb?.03:.05)*Math.min(s,30);g.rotation.set(dir[1]*w,0,-dir[0]*w+(n==='atl'&&!al?.004*s:0));
    if(g.f){const o=t>-.3&&(on(a===0?-.3:a,b)||on(c,d));g.f.visible=o;if(o){g.f.material.uniforms.f.value=.8+.2*Math.sin(performance.now()*.045);g.f.material.uniforms.w.value=1+4*sm(30,160,t)}}}
  return t<273?0:t<2400?34.5:t<SEP?48.85:STACK}
const midAbs=t=>30+4*sm(107,140,t)+12*sm(273,300,t)+(STACK-46)*sm(2400,2425,t),setMid=t=>t>=SEP?0:midAbs(t)-(t<273?0:t<2400?34.5:48.85);
// real pointing of the spacecraft near Pluto and Arrokoth: quaternions from its own attitude record
let ATT=[];const Qa=new THREE.Quaternion(),Qb=new THREE.Quaternion(),Qc=new THREE.Quaternion();
function attitude(t,o){for(const a of ATT){const T=a.t,n=T.length-1;if(t<T[0]-3600||t>T[n]+3600)continue;let lo=0,hi=n;const x=clamp(t,T[0],T[n]);while(hi-lo>1){const m=(lo+hi)>>1;T[m]<=x?lo=m:hi=m}const q=i=>a.q[i],A=q(lo),B=q(hi);Qa.set(A[1],A[2],A[3],A[0]);Qb.set(B[1],B[2],B[3],B[0]);Qa.slerp(Qb,clamp((x-T[lo])/(T[hi]-T[lo]||1),0,1));const k=t<T[0]?sm(T[0]-3600,T[0],t):t>T[n]?1-sm(T[n],T[n]+3600,t):1;o.quaternion.slerp(Qa,k);return}}
let LS;
const trailMemo={};function trail(ti){const k=ti.toFixed(2);if(trailMemo[k])return trailMemo[k];const s=site(ti),d=sub(hermite(T['nh@earth'],ti).p,s.p);return trailMemo[k]=[dot(d,s.east),dot(d,s.north),dot(d,s.up)]}

// ---- state
const S={t:-12,play:false,view:'follow',tgt:'auto',rate:925,started:false,range:'auto'};
const ORB={follow:{yaw:1.25,pitch:.12,z:null},planet:{yaw:.6,pitch:.5,z:null},over:{yaw:-.4,pitch:1.02,z:null},probe:{fov:null}};
const VIEWS=[['follow','跟隨'],['probe','探測鏡頭'],['planet','行星旁觀'],['over','俯瞰']];
const rateOf=v=>Math.pow(10,v/1000*Math.log10(30*DAY)), TARGETS=['earth','moon',...PL.flatMap(p=>[p,...MOONS.filter(m=>BODIES[m].of===p)]),'sun'];
function nearest(t){const v=at('nh',t).p;let b='sun',k=0;for(const n of['earth',...PL,...MOONS]){const s=at(n,t);if(!s)continue;const a=BODIES[n].r/len(sub(s.p,v));if(a>k){k=a;b=n}}return{b,k}}
function stagePlanet(t){return t<20*DAY?'earth':pass(t)}
function target(t){return S.tgt!=='auto'&&at(S.tgt,t)?S.tgt:stagePlanet(t)}
function speedCap(t){if(t<25)return 1;if(t<600)return 9;let c=t<1805?120:1e9;
  for(const[a,b,r]of[[1805,2380,26],[2395,2720,6]]){if(t>=a&&t<b)return r;if(t<a)c=Math.min(c,Math.max(r,(a-t)*.6))}
  const v=at('nh',t);for(const n of['earth',...PL,'charon']){if(n==='earth'&&t<OFF)continue;const s=at(n,t);if(!s)continue;c=Math.min(c,.11*len(sub(v.p,s.p))/Math.max(1,len(sub(v.v,s.v)))*(BODIES[n].of?2:1))}
  return Math.max(1,c)}

let fwdS=null,upS=null,snap=true,lastCap=0;
function rocketAxis(t){const v=rel('nh','earth',t),s=site(Math.min(t,600));if(t<9)return s.up;
  const w=sub(v.v,t<608?cross(mul(s.spin,7.2921159e-5),v.p):[0,0,0]);return unit(lerp(s.up,unit(w),t<608?sm(9,22,t):1))}

function place(t,dt){
  const V=at('nh',t),near=nearest(t),E=at('earth',t),o=ORB[S.view];let C,look,up=[0,0,1],fov=50;
  const alt=len(sub(V.p,E.p))-6371;
  if(S.view==='follow'){
    const early=t<SEP,mid=early?setMid(t):0,ax=early?rocketAxis(t):null,P=early?add(V.p,mul(ax,mid/1000)):V.p;
    const rad=unit(sub(V.p,E.p)),k=alt<30000?1-sm(3000,30000,alt):0;up=unit(add(mul(rad,k),mul([0,0,1],1-k)));
    let f;if(t<SEP){f=perp(t<60?site(t).east:rel('nh','earth',t).v,up)}
    else{const vel=perp(sub(V.v,E.v),up),tb=unit(sub(at(near.b,t).p,V.p)),w=sm(.004,.03,near.k);f=unit(lerp(vel,tb,w))}
    if(snap||!fwdS){fwdS=f;upS=up}else{const q=1-Math.exp(-dt*2.5);fwdS=unit(lerp(fwdS,f,q));upS=unit(lerp(upS,up,q))}
    const u=early?perp(fwdS,upS):fwdS;up=early?upS:perp(upS,u);const r=cross(u,up);
    const z=(o.z||(early?t<107?mix(150,185,sm(0,20,t)):mix(mix(mix(185,120,sm(107,135,t)),46,sm(273,300,t)),mix(17,9,sm(SEP-60,SEP,t)),sm(2400,2430,t)):mix(9,7.5,sm(SEP,SEP+60,t))))/1000;
    const yaw=early?o.yaw+.62*(1-sm(14,55,t)):o.yaw-1.25-.36,pit=clamp(o.pitch,-1.5,1.5);
    let d=add(mul(add(mul(u,-Math.cos(yaw)),mul(r,Math.sin(yaw))),Math.cos(pit)),mul(up,Math.sin(pit)));
    if(t<8&&t>-1e9){const g=site(t),h=dot(add(sub(P,add(E.p,g.p)),mul(d,z)),g.up);if(h<-.0045)d=add(d,mul(g.up,(-.0045-h)/z))}
    C=add(P,mul(d,z));look=sub(P,C);var zz=z;
    if(t<17&&!o.z){const g=site(t),k=1-sm(8,17,t),o0=add(E.p,g.p),h=dot(sub(V.p,o0),g.up),c0=add(o0,add(mul(unit(perp(d,g.up)),.132),mul(g.up,Math.max(0,.005+.09*(pit-.12))))),T0=add(V.p,mul(g.up,Math.max(Math.min(.031-h*.45,.02),-.022)));C=lerp(C,c0,k);look=sub(lerp(P,T0,k),C);zz=.13}
  }else if(S.view==='probe'){
    const b=S.tgt!=='auto'&&at(S.tgt,t)?S.tgt:(near.k>.002?near.b:stagePlanet(t)),s=at(b,t);C=V.p;look=sub(s.p,V.p);
    const an=2*Math.asin(Math.min(1,BODIES[b].r/Math.max(len(look),BODIES[b].r)))/RAD;fov=o.fov||clamp(an*1.7,.16,70);
    if(t<SEP){C=add(V.p,mul(unit(sub(V.p,E.p)),.02));up=perp(rel('nh','earth',t).v,unit(look))}else if(b==='pluto'||b==='charon')up=axes(b,t).z
  }else if(S.view==='planet'){
    const b=target(t),s=at(b,t),R=BODIES[b].r,dv=len(sub(V.p,s.p));up=b==='sun'?[0,0,1]:axes(b,t).z;
    const z=o.z?o.z*R:clamp(dv*2.9,R*3.6,R*(R<100?14:R<3000?260:90));o.now=z/R;
    const f=perp([Math.cos(o.yaw),Math.sin(o.yaw),0],up),r=cross(f,up),h=perp(at(b,t).v,up);
    C=add(s.p,mul(add(mul(f,Math.cos(o.pitch)),mul(up,Math.sin(o.pitch))),z));look=sub(s.p,C)
  }else{const c=[0,0,0],d=[Math.cos(o.pitch)*Math.cos(o.yaw),Math.cos(o.pitch)*Math.sin(o.yaw),Math.sin(o.pitch)];const z=o.now=o.z||clamp(len(V.p)*2.55,2.3e9,2e10);C=add(c,mul(d,z));look=mul(d,-1)}
  snap=false;return{C,look:unit(look),up,fov,V,E,near,alt,z:zz}}


const v3=(o,a)=>o.set(a[0],a[1],a[2]), mat=new THREE.Matrix4(), vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3();
const orient=(o,x,y,z)=>{mat.makeBasis(v3(vx,x),v3(vy,y),v3(vz,z));o.quaternion.setFromRotationMatrix(mat)};
let W=1,H=1,F=null,orbT=1e99,DK=0,OY=0,OX=0;
function draw(dt){
  const t=S.t;F=place(t,dt);const{C,V,E}=F;
  cam.fov=W<H?clamp(2*Math.atan(Math.tan(F.fov*RAD/2)*Math.min(1.5,H/W))/RAD,.3,100):F.fov;cam.aspect=W/H;OY=S.started?DK/2:0;OX+=((W>900&&!$('assist').hidden?140:0)-OX)*(dt?Math.min(1,dt*3):1);OX||OY?cam.setViewOffset(W,H,OX,OY,W,H):cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.position.set(0,0,0);v3(cam.up,perp(F.up,F.look));cam.lookAt(F.look[0],F.look[1],F.look[2]);cam.updateMatrixWorld();
  const pos=(o,p)=>o.position.set((p[0]-C[0])*U,(p[1]-C[1])*U,(p[2]-C[2])*U);
  for(const b in M){const o=M[b],s=at(b,t),B=BODIES[b];o.mesh.visible=!!s;if(o.air)o.air.visible=!!s;if(!s)continue;
    const a=axes(b,t),d=len(sub(s.p,C)),su=unit(mul(s.p,-1));let k=1;
    if(S.view==='over'&&$('big').checked){if(B.of)k=1;else k=Math.max(1,d*(.004+.0028*Math.max(-.5,Math.log10(B.r/2000)))/B.r)}o.k=k;
    if(B.r*k/d<2e-5)o.mesh.visible=false;
    pos(o.mesh,s.p);B.mesh?o.mesh.scale.setScalar(B.r*U*k):o.mesh.scale.set(B.r*U*k,(B.rp||B.r)*U*k,(B.rb||B.r)*U*k);orient(o.mesh,a.x,a.z,mul(a.y,-1));
    o.m.uniforms.sun.value.set(dot(su,a.x),dot(su,a.z),-dot(su,a.y));
    if(o.air){const inA=d<B.r+B.air[1]*4.6,z=(B.r+B.air[1]*4.5)*U*k;pos(o.air,s.p);o.air.scale.setScalar(z);const u=o.air.material;u.side=inA?THREE.BackSide:THREE.FrontSide;u.uniforms.c.value.copy(o.air.position);v3(u.uniforms.sun.value,su);u.uniforms.R.value=B.r*U*k;u.uniforms.H.value=B.air[1]*U*k;o.air.visible=B.r*k/d>1e-3}
    }
  // sun
  const ds=len(C)||1;sun.position.set(-C[0]*U,-C[1]*U,-C[2]*U);sun.scale.setScalar(Math.max(696000*U*2/.24,ds*U*.075*Math.tan(cam.fov*RAD/2)/.466));
  if(belt){belt.visible=S.view==='over';belt.position.set(-C[0]*U,-C[1]*U,-C[2]*U);belt.material.uniforms.pr.value=gl.getPixelRatio()}
  // sky
  const ca=len(sub(C,E.p))-6371,gu=unit(sub(C,E.p)),su=unit(mul(E.p,-1)),day=sm(-.1,.25,dot(gu,su)),kk=ca<140?Math.exp(-Math.max(0,ca)/13)*day:0;
  const phys=t<7000?1-sm(400,1200,ca):0;sky.visible=false;v3(sky.material.uniforms.up.value,gu);v3(sky.material.uniforms.sun.value,su);sky.material.uniforms.k.value=kk;const sk=clamp(1-kk*6,0,1)*(1-.45*sm(.2,.6,F.near.k)*(F.near.b==='earth'?1:0));if(stars){stars.material.uniforms.k.value=sk;milky.visible=!!milky.userData.ok&&sk>.01;milky.material.uniforms.k.value=sk*(S.view==='over'?.6:1)*sm(2,25,F.fov);cons.visible=$('con').checked&&sk>.05;cons.material.uniforms.k.value=sk};
  // spacecraft and rocket
  {const ax=t<OFF?rocketAxis(t):[0,0,0],q=sub(add(V.p,mul(ax,t<SEP?.03:0)),C),sd=unit(mul(V.p,-1));lamp.target.position.set(q[0]*U,q[1]*U,q[2]*U);v3(lamp.position,sd).multiplyScalar(4).add(lamp.target.position);lamp.castShadow=(t<200||t>SEP+20)&&S.view==='follow';lamp.color.set(kk>.01?new THREE.Color('#fff').lerp(new THREE.Color('#ffe2bd'),kk):'#fff');
    const n=sub(sub(V.p,mul(ax,.012)),C);fireL.position.set(n[0]*U,n[1]*U,n[2]*U);fireL.intensity=t>-.2&&t<94?.42*(.92+.08*Math.sin(performance.now()*.06)):0}
  const showR=t<OFF,ship=S.view==='follow'||(S.view==='planet'&&F.near.k>.5);probe.visible=t>=203&&S.view==='follow';rocket.visible=showR&&(ship);fill.intensity=t>SEP?.22:.12+.25*kk;scene.environmentIntensity=.1+.75*kk;mat.makeBasis(v3(vx,perp([1,0,0],gu)),v3(vy,gu),v3(vz,cross(perp([1,0,0],gu),gu)));scene.environmentRotation.setFromRotationMatrix(mat.clone().transpose());
  if(showR&&ship){const ax=rocketAxis(t),n=perp(site(Math.min(t,600)).north,ax);const bottom=setRocket(t);pos(rocket,sub(V.p,mul(ax,bottom/1e3)));orient(rocket,cross(ax,n),ax,mul(n,1));mat.makeBasis(v3(vx,n),v3(vy,ax),v3(vz,cross(n,ax)));rocket.quaternion.setFromRotationMatrix(mat)}
  if(probe.visible){const y=unit(sub(E.p,V.p)),x=perp([0,0,1],y);if(t<SEP+240){const ax=rocketAxis(t);pos(probe,t<SEP?add(V.p,mul(ax,(STACK-(t<273?0:t<2400?34.5:48.85))/1e3)):V.p);const n=perp(site(Math.min(t,600)).north,ax);orient(probe,n,ax,cross(n,ax));if(t>SEP+30){Qc.copy(probe.quaternion);orient(probe,x,y,cross(x,y));probe.quaternion.slerp(Qc,1-sm(SEP+30,SEP+240,t))}}
    else{pos(probe,V.p);orient(probe,x,y,cross(x,y));attitude(t,probe)}}
  base.visible=ca<500&&t<900;let L=null;if(base.visible||phys>0){const s=site(t),o=add(E.p,s.p),loc=v=>[dot(v,s.east),dot(v,s.north),dot(v,s.up)],eye=mul(loc(sub(C,o)),1000);
    if(base.visible){pos(base,o);orient(base,s.east,s.north,s.up);const g=LS.gmat.uniforms;g.sun.value.set(...loc(su));g.eye.value.set(...mul(eye,.01));g.time.value=t;g.day.value=.04+.96*day;LS.swing(t);const h=loc(sub(V.p,o));g.fire.value.set(h[0]*U,h[1]*U,h[2]*U-.12,t>-.2&&t<94?1.1:0);if(LS.trees)LS.trees.visible=ca<12}
    const smoke=t>-.25&&t<240&&ca<400,tn=clamp(t,0,94),w=trail(tn),w2=trail(Math.max(0,tn-.5)),dv=sub(w,w2);
    L={t,up:gu,sun:su,h0:Math.max(.002,ca2(C,E,t)),air:phys,day:.03+.97*day,smoke,eyeL:eye,noz:mul(w,1000),slope:tn<3?1:clamp(dv[2]/len(dv),.3,1),basis:[s.east,s.north,s.up]}}
  if(M.earth.air&&phys>0)M.earth.air.visible=phys<1&&M.earth.air.visible;
  // paths
  const inPl=S.view==='planet',tb=target(t),fr=BODIES[tb].of||tb;
  if(Math.abs(t-orbT)>60*DAY){orbT=t;for(const b of['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','pluto','arrokoth']){const e=ellipse(b,clamp(t,0,TEND));if(e)line('o_'+b,e,null,BODIES[b].color,.42)}}
  if(inPl&&S._mo!==fr+Math.floor(t/DAY/2)){S._mo=fr+Math.floor(t/DAY/2);for(const b in BODIES)if(BODIES[b].of===fr){const e=ellipse(b,t);if(e)line('m_'+b,e,null,BODIES[b].color,.4)}}
  for(const id in lines){const l=lines[id],u=l.material.uniforms;let c=null;
    if(id==='sun'){if(S.view==='over')c=[0,0,0]}
    else if(id.startsWith('v_')){if(inPl&&fr===id.slice(2))c=at(fr,t).p}
    else if(id.startsWith('o_')){if(S.view==='over')c=[0,0,0]}
    else if(inPl&&BODIES[id.slice(2)].of===fr&&at(id.slice(2),t))c=at(fr,t).p;
    l.visible=!!c;if(c){pos(l,c);u.now.value=t}}
  if(L&&phys>0)LS.render(L);else gl.render(scene,cam);overlay(t)}
function ca2(C,E,t){const p=sub(C,E.p),s=axes('earth',t),z=dot(p,s.z),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/6378.137)**2+(Math.sin(l)/6356.752)**2)}

// ---- overlay: labels and velocity arrows
const pv=new THREE.Vector3(),lab={};
function project(p){const d=sub(p,F.C);pv.set(d[0],d[1],d[2]).multiplyScalar(1/len(d)).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-1e-4)return null;pv.applyMatrix4(cam.projectionMatrix);return[(pv.x+1)/2*W,(1-pv.y)/2*H]}
function label(id,p,text,color,cls=''){let e=lab[id];if(!p||p[0]<-60||p[0]>W+20||p[1]<0||p[1]>H){if(e)e.hidden=true;return}
  if(!e){e=lab[id]=document.createElement('span');e.style.setProperty('--c',color);e.className=cls;$('labels').append(e)}e.hidden=false;if(e.textContent!==text)e.textContent=text;e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}
function overlay(t){
  const show={},V=F.V,REACH=t=>t<20*DAY?4e6:pass(t)==='jupiter'?4e7:pass(t)==='pluto'?3e6:0,over=S.view==='over',f=H/2/Math.tan(cam.fov*RAD/2);
  const arrB=S.view==='planet'&&t>SEP&&len(sub(V.p,at(stagePlanet(t),t).p))<REACH(t)?stagePlanet(t):null;const cand=[];for(const b in BODIES){if(b==='sun'){if(over)cand.push([b,[0,0,0],1e9]);continue}const s=at(b,t);if(!s)continue;const B=BODIES[b],d=len(sub(s.p,F.C)),px=B.r*(M[b].k||1)/d*f;
    if(over&&B.of)continue;if(!over&&!B.of&&px<.02&&S.view==='follow'&&b!=='earth'&&b!==stagePlanet(t))continue;if(B.of){const q=len(sub(s.p,at(B.of,t).p))/d*f;if(q<26)continue}
    if(px>90||F.alt<900||(over&&b==='arrokoth'&&t<4*365*DAY*2))continue;cand.push([b,s.p,px])}
  cand.sort((a,b)=>b[2]-a[2]);const used=[];
  if(S.view!=='probe'&&S.view!=='follow'){const p=project(V.p);if(p){used.push(p);show.vg=1;label('vg',p,'新視野號','#f0603c')}}
  const box=['tele','assist','clock','views'].map(i=>$(i)).filter(e=>!e.hidden).map(e=>e.getBoundingClientRect()),hid=q=>box.some(b=>q[0]>b.left-70&&q[0]<b.right+8&&q[1]>b.top-8&&q[1]<b.bottom+10)||q[1]>H-DK;
  const occ=(p,self)=>{for(const b in M){if(b===self)continue;const s=at(b,t);if(!s)continue;const c=sub(s.p,F.C),d=sub(p,F.C),L=len(d),u=mul(d,1/L),m=dot(c,u);if(m>0&&m<L&&len(sub(c,mul(u,m)))<BODIES[b].r*(M[b].k||1)*.98)return 1}return 0};
  for(const[b,p,px]of cand){const q=project(p);if(!q||hid(q)||(b===arrB)||(S.view==='follow'&&t>SEP&&Math.hypot(q[0]-W/2+OX,q[1]-H/2+OY)<f*.0024/(F.z||.015))||used.some(u=>Math.abs(u[0]-q[0])<74&&Math.abs(u[1]-q[1])<17)||occ(p,b))continue;used.push(q);show[b]=1;label(b,[q[0]+(px>5?px*.72:0),q[1]-(px>5?px*.72:0)],BODIES[b].name,BODIES[b].color,px>5?'ring':'')}
  if(over){const q=project([-6.1e9,3.0e9,0]);if(q&&!hid(q)&&!used.some(u=>Math.abs(u[0]-q[0])<110&&Math.abs(u[1]-q[1])<20)){used.push(q);show.kb=1;label('kb',q,'古柏帶（示意）','#61dbd6','con')}}
  if(cons&&cons.visible)conL.forEach((c,i)=>{const q=project(add(F.C,mul(c.at,1e7)));if(!q||hid(q)||used.some(u=>Math.abs(u[0]-q[0])<80&&Math.abs(u[1]-q[1])<20)||occ(add(F.C,mul(c.at,1e13)),''))return;used.push(q);show['c'+i]=1;label('c'+i,[q[0]-24,q[1]],c.name,'#8fa9d6','con')});
  for(const k in lab)if(!show[k]&&!k.startsWith('a_'))lab[k].hidden=true;
  // arrows
  let svg='';const arrows=[];
  if(S.view==='planet'||over){const b=stagePlanet(t),B=at(b,t),R=len(sub(V.p,B.p)),near=t>SEP&&R<REACH(t);
    if(near&&!over){const k=len(sub(at(target(t),t).p,F.C))*.007;arrows.push(['p',B.p,B.v,k,BODIES[b].color,BODIES[b].name+' '+num(len(B.v),1)+' km/s'],['v',V.p,V.v,k,'#f0603c','新視野號 '+num(len(V.v),1)+' km/s'])}
    else if(over)arrows.push(['v',V.p,V.v,len(F.C)*.004,'#f0603c',''])}
  for(const a of arrows){const q=project(a[1]),e=project(add(a[1],mul(a[2],a[3])));if(!q||!e){a.off=1;continue}const dx=e[0]-q[0],dy=e[1]-q[1],l=Math.hypot(dx,dy)||1,x=dx/l,y=dy/l;
    svg+=`<path d="M${q[0]} ${q[1]}L${e[0]-x*8} ${e[1]-y*8}" stroke="${a[4]}" stroke-width="3"/><path d="M${e[0]} ${e[1]}l${-12*x-5*y} ${-12*y+5*x}l${10*y} ${-10*x}z" fill="${a[4]}"/>`;if(a[5])label('a_'+a[0],e,a[5],a[4],'arr')}
  for(const k of['p','v'])if(lab['a_'+k])lab['a_'+k].hidden=!arrows.some(a=>a[0]===k&&!a.off&&a[5]);
  $('over').innerHTML=svg;
  $('fov').hidden=S.view!=='probe'||cam.fov>40;if(!$('fov').hidden)for(const[i,a]of[['wac',5.7],['nac',.29]]){const s=f*2*Math.tan(a*RAD/2),e=$(i);e.style.width=e.style.height=s+'px';e.hidden=s<34||s>Math.min(W,H)}}

// ---- instruments
const PLAY='<svg width="20" height="22" fill="currentColor"><path d="M2 1l17 10L2 21z"/></svg>',PAUSE='<svg width="20" height="22" fill="currentColor"><path d="M2 1h6v20H2zM12 1h6v20h-6z"/></svg>';
let base1={};
function encounter(t){const b=pass(t),t0=CA[b];return{b,t0,on:Math.abs(t-t0)<20*DAY}}
function flyby(b){if(base1[b])return base1[b];const t0=CA[b],g=t=>({V:at('nh',t).v,P:at(b,t).v});const i=g(t0-20*DAY),o=g(t0+20*DAY);return base1[b]={i,o,ri:sub(i.V,i.P),ro:sub(o.V,o.P)}}
function assist(t){const e=encounter(t);$('assist').hidden=!e.on||e.b!=='jupiter'||S.view==='probe';if($('assist').hidden)return;const f=flyby(e.b),n=BODIES[e.b].name,P=at(e.b,t).v,V=at('nh',t).v;
  const ex=unit(P),ez=unit(cross(f.ri,f.ro)),nn=Math.abs(dot(ez,ex))>.9?[0,0,1]:ez,ey=unit(sub(cross(nn,ex),[0,0,0])),q=v=>[dot(v,ex),dot(v,ey)];
  const pts=[[0,0],q(P),q(f.i.V),q(f.o.V),q(V)],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min(224/(x1-x0||1),150/(y1-y0||1)),X=p=>[(p[0]-(x0+x1)/2)*k+130,95-(p[1]-(y0+y1)/2)*k];
  const ar=(a,b,c,w=3,d='')=>{a=X(a);b=X(b);const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l,y=(b[1]-a[1])/l;return`<path d="M${a}L${b[0]-x*7},${b[1]-y*7}" stroke="${c}" stroke-width="${w}" fill="none" ${d&&'stroke-dasharray="4 4"'}/><path d="M${b}l${-9*x-4*y},${-9*y+4*x}l${8*y},${-8*x}z" fill="${c}"/>`};
  $('asT').textContent=len(f.o.V)>len(f.i.V)?`向${n}借速度`:`被${n}拉慢並轉向`;
  $('asS').innerHTML=ar([0,0],q(f.i.V),'#b3ada1',1.5,1)+ar([0,0],q(P),BODIES[e.b].color)+ar(q(P),q(V),'#fff',2)+ar([0,0],q(V),'#f0603c');
  const a=len(f.i.V),b=len(f.o.V);
  $('asP').innerHTML=`<span style="color:${BODIES[e.b].color}">${n}公轉 ${num(len(P),1)}</span> 加上 相對${n}的速度 ${num(len(sub(V,P)),1)}，合成<b style="color:#f0603c"> 相對太陽 ${num(len(V),1)} km/s</b>。<br>飛掠前後各 20 天相比：相對${n} ${num(len(f.ri),1)} → ${num(len(f.ro),1)}，相對太陽 ${num(a,1)} → <b>${num(b,1)}</b> km/s。`}
function phase(t){if(t<0)return'發射台 SLC-41，倒數 '+Math.ceil(-t)+' 秒';if(t<608)return'升空';if(t<1820)return'地球停泊軌道';if(t<SEP)return'加速離開地球';if(t<20*DAY)return'離開地球';for(const p of PL)if(Math.abs(t-CA[p])<20*DAY){const d=t-CA[p];return`${BODIES[p].name}飛掠，最近點${d<0?'前':'後'} ${span(Math.abs(d))}`}const nx=PL.find(p=>t<CA[p]);return nx?'飛向'+BODIES[nx].name:'離開天涯海角，往太陽系外飛'}
let uiN=0,cost=0;
function ui(t){const V=at('nh',t),E=rel('nh','earth',t),n=nearest(t),pl=n.k>.0008?n.b:null,ea=t<3*DAY;
  $('date').textContent=dateText(t)+' UTC';$('phase').textContent=phase(t);
  const L=[];if(ea){const h=t<=0?0:altitude(t);L.push(['相對地心速度',num(len(E.v),2)+' km/s'],['高度',dist(Math.max(0,h))]);if(t>SEP)L.push(['相對太陽速度',num(len(V.v),2)+' km/s'])}
  else{L.push(['相對太陽速度',num(len(V.v),2)+' km/s'],['距離地球',dist(len(E.p))],['訊號到地球要',span(len(E.p)/LIGHT)],['距離太陽',num(len(V.p)/AU,2)+' 天文單位'])}
  if(show&&show.on&&show.now){L.length=0;L.push(['距離地球','約 100 億公里'],['訊號到地球要','約 9.2 小時']);$('date').textContent='2026 年底';$('phase').textContent='目前位置，依航向估算'}
  else if(pl&&pl!=='earth'){const r=rel('nh',pl,t);L.push([`距離${BODIES[pl].name.split(' ')[0]}中心`,dist(len(r.p))])}
  const h=L.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join(''),dl=$('tele').firstElementChild;if(dl.innerHTML!==h)dl.innerHTML=h;
  const lv=show&&show.on,r=lv?effR:rateOf(S.rate),c=!lv&&$('slow').checked?speedCap(t):1e9,e=Math.min(r,c);if(lv)$('rate').value=clamp(Math.log10(Math.max(1,r))/Math.log10(30*DAY)*1000,0,1000);$('rateT').textContent=`1 秒 = ${e<1.5?'1 秒（真實時間）':span(e)}${c<r&&e>=1.5?'，自動放慢中':c<r?'，自動放慢':''}`;
  assist(t);chart(t);photo(t)}
let phCur=null,phOff=null;
function photo(t){const p=PHOTOS.find(p=>p.t?S.view==='follow'&&t>=p.t[0]&&t<p.t[1]:S.view==='probe'&&t>20*DAY&&target2(t)===p.b&&(!p.w||(t-CA[p.b]>p.w[0]&&t-CA[p.b]<p.w[1])));
  if(p!==phCur){phCur=p;if(p!==phOff)phOff=null;if(p){$('phb').firstElementChild.src='tex/'+p.img;$('phb').firstElementChild.alt=p.alt;$('photo').querySelector('figcaption').textContent=p.cap}}$('photo').hidden=!p||p===phOff}
const target2=t=>{const n=nearest(t);return S.tgt!=='auto'&&at(S.tgt,t)?S.tgt:n.k>.002?n.b:stagePlanet(t)};
function altitude(t){const p=rel('nh','earth',t).p,s=axes('earth',t),z=dot(p,s.z),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/6378.137)**2+(Math.sin(l)/6356.752)**2)}

// speed chart doubles as the time line
const memoC={};
function rng(t){if(S.range!=='all'){if(t<3300)return['launch',-12,3300,'earth'];if(t<3*DAY)return['leave',0,3*DAY,'earth'];for(const k of PL)if(Math.abs(t-CA[k])<6*DAY)return[k,CA[k]-6*DAY,CA[k]+6*DAY,'sun']}return['all',0,TEND,'sun']}
function curve(R){if(memoC[R[0]])return memoC[R[0]];const n=900,a=[];const T0=[];for(let i=0;i<=n;i++)T0.push(R[1]+(R[2]-R[1])*i/n);if(R[0]==='all')for(const x of PL.map(p=>CA[p]))for(let i=-60;i<=60;i++)T0.push(x+Math.sign(i)*(i/60)**2*5*DAY);T0.sort((a,b)=>a-b);
  for(const t of T0){if(R[0]==='all'&&t<2*DAY)continue;a.push([t,len(R[3]==='sun'?at('nh',t).v:rel('nh','earth',t).v)])}return memoC[R[0]]=a}
const snd=new Sound();let show=null,effR=1;
function hear(t){if(!snd.ctx)return;const near=S.view==='follow'&&t<SEP+10,V=at('nh',t).p,e=encounter(t);snd.update({t,play:S.play&&!drag,d:near?len(sub(V,F.C))*1000:1e6,h:t<=0?0:altitude(t),near,phase:t<SEP?'launch':e.on?'flyby':'cruise'})}
let drag=null;
function chart(t){const c=$('chart'),pr=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*pr)||c.height!==Math.round(h*pr)){c.width=Math.round(w*pr);c.height=Math.round(h*pr)}
  const g=c.getContext('2d'),R=drag||rng(t),A=curve(R),mx=Math.max(...A.map(a=>a[1])),top=Math.ceil(mx/5)*5,x0=34,y0=h-20,X=x=>x0+(x-R[1])/(R[2]-R[1])*(w-x0-4),Y=v=>y0-v/top*(y0-24);c._R=R;c._x0=x0;
  g.setTransform(pr,0,0,pr,0,0);g.clearRect(0,0,w,h);g.font='13px "Barlow Semi Condensed","Noto Sans TC",sans-serif';g.fillStyle='#b3ada1';g.textAlign='left';g.fillText(R[3]==='sun'?'相對太陽速度 km/s':'相對地心速度 km/s',0,13);
  g.textAlign='right';g.strokeStyle='#ffffff1f';g.lineWidth=1;for(const v of[0,top/2,top]){g.fillText(num(v,v%1?1:0),x0-6,Y(v)+4);g.beginPath();g.moveTo(x0,Y(v));g.lineTo(w,Y(v));g.stroke()}
  g.textAlign='center';const tk=R[0]==='launch'?[0,600,1200,1800,2400,3000].map(x=>[x,x?x/60+' 分':'升空']):R[0]==='leave'?[0,1,2,3].map(x=>[x*DAY,x?x+' 天':'升空']):R[0]==='all'?Array.from({length:13},(_,i)=>[(Date.UTC(2007+i,0,1)-LIFT)/1000,W<600&&i%2?'':''+(2007+i)]):[-4,-2,0,2,4].map(d=>[(R[1]+R[2])/2+d*DAY,d?(d>0?'後 ':'前 ')+Math.abs(d)+' 天':'最近點']);
  for(const[x,s]of tk)if(X(x)>x0+10&&X(x)<w-22)g.fillText(s,X(x),h-4);
  const path=(lim)=>{g.beginPath();let f=1;for(const[x,v]of A){if(x>lim)break;f?g.moveTo(X(x),Y(v)):g.lineTo(X(x),Y(v));f=0}};
  g.lineWidth=2;g.strokeStyle='#ffffff59';path(1e99);g.stroke();g.strokeStyle='#f0603c';g.lineWidth=2.5;path(t);g.stroke();
  for(const e of EV)if(e.t>=R[1]&&e.t<=R[2]&&e.chip){g.fillStyle='#e8cfa0';g.fillRect(X(e.t)-1,y0-5,2,5)}
  const now=len(R[3]==='sun'?at('nh',t).v:rel('nh','earth',t).v),px=clamp(X(t),x0,w-4);g.strokeStyle='#f3efe6';g.lineWidth=1;g.beginPath();g.moveTo(px,18);g.lineTo(px,y0);g.stroke();g.fillStyle='#f3efe6';g.beginPath();g.arc(px,Y(now),4,0,7);g.fill();
  c.setAttribute('aria-valuetext',dateText(t)+' UTC，'+num(now,1)+' km/s')}

// ---- control
const EV=[];
function seek(t,show){S.t=clamp(t,-12,TEND);snap=true;const e=EV.filter(e=>Math.abs(e.t-S.t)<1);if(show&&e[0])say(e[0].text);else $('cap').style.opacity=0;S._e=EV.findIndex(e=>e.t>S.t+1);cost=0}
function say(s){if(show&&show.on)return;$('cap').textContent=s;$('cap').style.opacity=1;lastCap=performance.now()}
function setPlay(p){S.play=p;$('play').innerHTML=p?PAUSE:PLAY;$('play').setAttribute('aria-label',p?'暫停':'播放')}
function setView(v){S.view=v;snap=true;document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('tgt').disabled=v==='follow'||v==='over'}
function setRange(r){S.range=r;for(const x of['auto','all'])$('r-'+x).setAttribute('aria-pressed',x===r)}
function size(){W=innerWidth;H=innerHeight;DK=$('deck').offsetHeight;document.documentElement.style.setProperty('--dk',DK+'px');$('cap').style.bottom=DK+14+'px';$('fov').style.bottom=DK+'px';if(W<=600)$('assist').style.bottom=DK+8+'px';gl.setPixelRatio(Math.min(+$('q').value,(devicePixelRatio||1)*1.5));gl.setSize(W,H,false);if(LS){LS.vol={'.75':.34,'1.25':.5,'2':.6}[$('q').value]||.5;LS.size(cv.width,cv.height)}if(stars)stars.material.uniforms.pr.value=gl.getPixelRatio()}
function zoom(k){const o=ORB[S.view];if(S.view==='probe')o.fov=clamp((o.fov||F.fov)*k,.2,90);else if(S.view==='follow')o.z=clamp((o.z||(S.t<SEP?100:8))*k,3,5000);else if(S.view==='planet')o.z=clamp((o.z||o.now)*k,1.15,4000);else o.z=clamp((o.z||o.now)*k,3e6,3.4e10)}
function controls(){
  const P0=(()=>{try{return JSON.parse(localStorage.getItem('nhsound'))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem('nhsound',JSON.stringify({fx:$('sfx').checked,mu:$('mus').checked,vol:+$('vol').value}))}catch(e){}};
  $('sfx').checked=P0.fx??true;$('mus').checked=P0.mu??true;$('vol').value=P0.vol??70;snd.set('fx',$('sfx').checked);snd.set('mu',$('mus').checked);snd.set('vol',$('vol').value/100);
  $('sfx').onchange=e=>{snd.set('fx',e.target.checked);keep()};$('mus').onchange=e=>{snd.set('mu',e.target.checked);keep()};$('vol').oninput=e=>{snd.set('vol',e.target.value/100);keep()};
  addEventListener('pointerdown',e=>{if($('set').open&&!$('set').contains(e.target))$('set').open=false});
  $('views').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('')+`<select id="tgt" aria-label="觀看的星球"><option value="auto">自動選星球</option>${TARGETS.map(b=>`<option value="${b}">${BODIES[b].name.split(" ")[0]}</option>`).join('')}</select>`;
  $('views').onclick=e=>{const v=e.target.dataset.v;if(v)setView(v)};$('tgt').onchange=e=>{S.tgt=e.target.value;ORB.planet.z=null;ORB.probe.fov=null;if(S.tgt!=='auto'&&!at(S.tgt,S.t))say(`${BODIES[S.tgt].name}的資料只涵蓋飛掠前後 30 天，先顯示目前的行星。`)};
  $('jump').innerHTML=EV.filter(e=>e.chip).map(e=>`<button data-t="${e.t-(e.lead||0)*3600}" data-n="${e.lead?e.chip:''}" data-v="${e.view||''}" data-g="${e.tgt||'auto'}" data-f="${e.fov||''}">${e.chip}</button>`).join('');
  $('jump').onclick=e=>{const d=e.target.dataset;if(d.t===undefined)return;begin();leave();S.tgt=d.g;$('tgt').value=d.g;for(const k of['follow','planet','over'])ORB[k].z=null;ORB.probe.fov=+d.f||null;if(d.v)setView(d.v);seek(+d.t,1);if(d.n)say(`正在接近${d.n.replace('最近點','')}。`)};
  $('play').onclick=()=>{begin();if(S.t>=TEND)seek(-12);setPlay(!S.play)};$('rate').oninput=e=>{const v=+e.target.value;leave();S.rate=v;$('rate').value=v};$('live').onclick=()=>show.on?leave():onair(0);$('go2').onclick=()=>onair(0);$('shx').onclick=()=>leave();$('shch').onchange=e=>show.jump(+e.target.value);$('q').onchange=size;$('range').onclick=e=>{if(e.target.dataset.r)setRange(e.target.dataset.r)};
  $('photo').onclick=e=>{if(e.target.id==='phx'){phOff=phCur;$('photo').hidden=true}else{const b=$('photo').classList.toggle('big');$('phb').setAttribute('aria-expanded',b)}};$('about').onclick=()=>$('src').showModal();$('close').onclick=()=>$('src').close();$('go').onclick=()=>{begin();setPlay(true)};
  const c=$('chart'),to=e=>{const R=drag,r=c.getBoundingClientRect();seek(R[1]+(e.clientX-r.left-c._x0)/(r.width-c._x0-4)*(R[2]-R[1]))};
  c.onpointerdown=e=>{begin();leave();drag=c._R;c.setPointerCapture(e.pointerId);to(e)};c.onpointermove=e=>drag&&to(e);c.onpointerup=c.onpointercancel=()=>drag=null;
  const P=new Map();let pinch=0;
  cv.onpointerdown=e=>{P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom(pinch/d);pinch=d;return}const o=ORB[S.view];if(o.yaw!==undefined){o.yaw-=dx*.006;o.pitch=clamp(o.pitch+dy*.005,S.view==='over'?.05:-1.5,1.5)}};
  cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pinch=0};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))};
  addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)||$('src').open)return;if(e.code==='Space'){if(e.target.tagName==='BUTTON')return;e.preventDefault();$('play').click()}else if(e.key>='1'&&e.key<='4')setView(VIEWS[e.key-1][0]);else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){leave();S.rate=clamp(S.rate+(e.key==='ArrowRight'?25:-25),0,1000);$('rate').value=S.rate}});
  addEventListener('resize',size)}
function begin(){if(S.started)return;S.started=true;$('start').hidden=true;document.body.classList.remove('intro');size();try{snd.start()}catch(e){console.error(e)}}
let last=0,slowT=0;
function frame(now){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(S.play&&S.t>0&&S.t<200&&LS){slowT=dt>.036?slowT+dt:Math.max(0,slowT-dt);if(slowT>1.2&&LS.vol>.2){LS.vol*=.72;LS.size(cv.width,cv.height);slowT=0}}step(dt);requestAnimationFrame(frame)}
const HOME=JSON.parse(JSON.stringify(ORB));
function leave(){if(show&&show.on){show.stop('已離開轉播，現在由你操作。');S.rate=925;$('rate').value=925}}
function onair(i){begin();if(!show.D)return;show.start(i)}
function step(dt){
  if(show&&show.on){const p=S.t;S.t=clamp(show.tick(dt,S.play),-3600,TEND);if(S.play&&dt){const q=(S.t-p)/dt;if(q>=0&&q<4e7)effR+=(q-effR)*Math.min(1,dt*3)}if(!show.on)$('rate').value=S.rate}
  else if(S.play&&!drag){let left=dt;for(let i=0;i<8;i++){const r=Math.min(rateOf(S.rate),$('slow').checked?speedCap(S.t):1e9);S.t=Math.min(TEND,S.t+r*left/8)}
    if(S.t>=TEND){S.t=TEND;setPlay(false);say('模擬到這裡結束。新視野號至今仍在古柏帶外飛行，繼續往太陽系外去。')}
    while(S._e>=0&&S._e<EV.length&&EV[S._e].t<=S.t){say(EV[S._e].text);S._e++}}
  if(performance.now()-lastCap>9000&&S.play)$('cap').style.opacity=0;
  draw(dt);hear(S.t);if(uiN++%4===0)ui(S.t)}

async function json(u){total++;const r=await fetch(u);if(!r.ok)throw Error(u);const j=await r.json();tick();return j}
async function boot(){
  size();$('real').innerHTML=REAL.map(x=>`<li>${x}</li>`).join('');$('sim').innerHTML=SIM.map(x=>`<li>${x}</li>`).join('');
  const[tr,st,vg,trees,co,rk,at0]=await Promise.all([json('data/tracks.json'),json('data/stars.json'),json('data/craft.json'),json('data/trees.json'),json('data/constellations.json'),json('data/arrokoth.json'),json('data/att.json')]);ROCK=rk;ATT=at0;
  for(const k of tr)T[k.body+'@'+k.frame]=k;TEND=PLACES.end;
  const ca=(b,near,w)=>{let a=near-w,z=near+w;const f=t=>len(rel('nh',b,t).p);for(let i=0;i<90;i++){const m=a+(z-a)/3,n=z-(z-a)/3;f(m)<f(n)?z=n:a=m}return(a+z)/2};
  for(const p of PL)CA[p]=ca(p,PLACES[p],DAY);
  for(const e of EVENTS){const t=typeof e.at==='number'?e.at:Array.isArray(e.at)?ca(e.at[0],e.at[1],DAY*.4):(Date.parse(e.at)-LIFT)/1000;const d=Array.isArray(e.at)?len(rel('nh',e.at[0],t).p):0;EV.push({...e,t,text:e.text.replace('{d}',num(d)).replace('{a}',num(d-(d?BODIES[e.at[0]].r:0)))})}
  EV.sort((a,b)=>a.t-b.t);S._e=0;
  for(const b in BODIES)if(b!=='sun')makeBody(b);makeStars(st);makeCons(co);makeBelt();makeRocket();LS=new Launch(gl,scene,base,cam);LS.setTrail(trail);LS.load(tex,trees);makeProbe(vg);
  const pts=[],tm=[];for(let t=0;t<TEND;t+=(Math.abs(t-CA[pass(t)])<30*DAY?.25:3)*DAY){pts.push(at('nh',t).p);tm.push(t)}line('sun',pts,tm,'#f0603c');
  for(const b of['earth',...PL]){const k=T['nh@'+b],q=[],w=[];k.s.forEach((s,i)=>{if(i%(b==='earth'&&k.t[i]<4000?4:1)===0){q.push(s.slice(0,3));w.push(k.t[i])}});line('v_'+b,q,w,'#f0603c')}
  at.end=TEND;show=new Show({S,ORB,snd,setView,setPlay,size,say,home:HOME,snap:()=>{snap=true;cost=0},tgt:v=>{S.tgt=v;$('tgt').value=v},free:()=>{for(const k of['follow','planet','over'])Object.assign(ORB[k],HOME[k]);ORB.probe.fov=null;S._e=EV.findIndex(e=>e.t>S.t+1)}});total++;const live=show.load().catch(e=>{console.error(e);for(const i of['go2','live','livep'])$(i).hidden=true}).finally(tick);controls();setView('follow');setRange('auto');setPlay(false);size();
  const wait=setInterval(()=>{if(done>=total-1){clearInterval(wait);$('load').textContent='準備好了';$('go').disabled=false;live.then(()=>{$('go2').disabled=!show.D})}},150);
  addEventListener('unhandledrejection',e=>console.error(e.reason));
  window.sim={S,ORB,at,rel,step,seek,setView,setPlay,begin,EV,BODIES,len,CA,get F(){return F},gl,get LS(){return LS},snd,probe,rocket,show,onair,ui};
  if(!location.hash.includes('test'))requestAnimationFrame(frame);else step(0)}
boot().catch(e=>{console.error(e);$('load').textContent='載入失敗，請重新整理頁面。'});
