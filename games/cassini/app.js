import * as THREE from './lib/three.module.js';
import {Launch,skins} from './launch.js';
import {Sound} from './sound.js';
import {loadShip,spaceEnv,bin} from './ship.js';
import {Titan,TR,SITE,TA,altOf,offOf,entry} from './titan.js';
import {Show} from './show.js';
import {BODIES,EVENTS,K,PHOTOS,REAL,SIM} from './content.js';
const $=i=>document.getElementById(i), U=10, DAY=86400, RAD=Math.PI/180, LIGHT=299792.458, AU=149597870.7;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- vectors in km, double precision, ecliptic J2000
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{const l=len(a)||1;return mul(a,1/l)}, lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9?unit(cross(n,[.3,.9,.1])):unit(w)};
const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};

// ---- time: t = elapsed seconds since liftoff
const LIFT=Date.UTC(1997,9,15,8,43,0,600), LEAP=[Date.UTC(1999,0,1),Date.UTC(2006,0,1),Date.UTC(2009,0,1),Date.UTC(2012,6,1),Date.UTC(2015,6,1),Date.UTC(2017,0,1)];
const utc=t=>{let m=LIFT+t*1000;let n=0;for(const l of LEAP)if(m-n*1000>=l+1000)n++;return new Date(m-n*1000)};
const D0=(LIFT-Date.UTC(2000,0,1,12))/864e5+63.184/DAY; // days from J2000 (TDB) at liftoff
const p2=n=>String(n).padStart(2,'0');
const dateText=(t,s=1)=>{const d=utc(t);return `${d.getUTCFullYear()}/${d.getUTCMonth()+1}/${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`+(s?':'+p2(d.getUTCSeconds()):'')};
const num=(x,d=0)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const dist=k=>k<1?num(k*1000)+' 公尺':k<100?num(k,1)+' 公里':k<1e4?num(k)+' 公里':k<1e8?num(k/1e4,k<1e6?1:0)+' 萬公里':num(k/1e8,2)+' 億公里';
const span=s=>s<60?num(s,s<10&&Math.abs(s-Math.round(s))>.05?1:0)+' 秒':s<3600?num(s/60,1)+' 分鐘':s<DAY?num(s/3600,1)+' 小時':num(s/DAY,1)+' 天';

// ---- ephemeris: JPL state vectors, joined by quintic curves that also obey gravity at both ends
const T={}; let TEND;const ASSIST=['v1','v2','ea','ju'],AB={v1:'venus',v2:'venus',ea:'earth',ju:'jupiter'},AF={v1:'venus1',v2:'venus2',ea:'earth2',ju:'jupiter'},AN={v1:'金星',v2:'金星',ea:'地球',ju:'木星'};
const MOONS=Object.keys(BODIES).filter(b=>BODIES[b].of),SATM=MOONS.filter(b=>BODIES[b].of==='saturn'),MU={sun:132712440018,earth:398600.4418,earth2:398600.4418,saturn:37931207.7,jupiter:126686534,venus1:324858.6,venus2:324858.6};
let POLE;
function grav(k,p){const r2=p[0]*p[0]+p[1]*p[1]+p[2]*p[2],r=Math.sqrt(r2),m=-k.mu/(r2*r),a=[p[0]*m,p[1]*m,p[2]*m];if(k.sat){const z=dot(p,POLE),q=1.5*16290.7e-6*k.mu*60330**2/r2**2.5,c=1-5*z*z/r2;for(let j=0;j<3;j++)a[j]-=q*(c*p[j]+2*z*POLE[j])}return a}
function state(k,t){const a=k.t,n=a.length;let i=k.i||0;if(!(a[i]<=t&&t<=a[i+1])){let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;a[m]<=t?lo=m:hi=m}i=k.i=lo}
  const h=a[i+1]-a[i],x=(t-a[i])/h,A=[k.p[i*3],k.p[i*3+1],k.p[i*3+2]],B=[k.p[i*3+3],k.p[i*3+4],k.p[i*3+5]];if(k.gi!==i){k.gi=i;k.gA=k.mu?grav(k,A):[0,0,0];k.gB=k.mu?grav(k,B):[0,0,0]}
  const x2=x*x,x3=x2*x,x4=x3*x,x5=x4*x,s=10*x3-15*x4+6*x5,ds=(30*x2-60*x3+30*x4)/h,p=[0,0,0],v=[0,0,0];
  for(let j=0;j<3;j++){const u=k.v[i*3+j],w=k.v[i*3+3+j],d=B[j]-A[j],g=k.gA[j],q=k.gB[j];
    if(k.mu){p[j]=A[j]+d*s+h*(u*(x-6*x3+8*x4-3*x5)+w*(-4*x3+7*x4-3*x5))+h*h*.5*(g*(x2-3*x3+3*x4-x5)+q*(x3-2*x4+x5));
      v[j]=d*ds+u*(1-18*x2+32*x3-15*x4)+w*(-12*x2+28*x3-15*x4)+h*.5*(g*(2*x-9*x2+12*x3-5*x4)+q*(3*x2-8*x3+5*x4))}
    else{p[j]=A[j]+h*u*(x3-2*x2+x)+d*(3*x2-2*x3)+h*w*(x3-x2);v[j]=u*(3*x2-4*x+1)+d/h*(6*x-6*x2)+w*(3*x2-2*x)}}
  return{p,v}}
const has=(k,t)=>k&&t>=k.t[0]&&t<=k.t[k.t.length-1];
const ZERO={p:[0,0,0],v:[0,0,0]},SEP=2550,TK0=2639.98;
let memoT=NaN,memo={},HE=null,LOSs=null;
const FR=[['ascent','earth','earth'],['jupiter','jupiter'],['venus1','venus'],['venus2','venus'],['earth2','earth'],['saturn','saturn'],['earth','earth'],['sun','sun']];
const TH=t=>t-K.t0; // seconds after the first Huygens parachute
let relA=null;
function titanPos(t,h,E,N){const s=at('titan',t),a=axes('titan',t),la=SITE[0]*RAD+N/TR,lo=SITE[1]*RAD+E/(TR*Math.cos(SITE[0]*RAD)),c=Math.cos(la),n=add(add(mul(a.x,c*Math.cos(lo)),mul(a.y,c*Math.sin(lo))),mul(a.z,Math.sin(la)));return add(s.p,mul(n,TR+h))}
const hAlt=t=>{const q=TH(t);return q<TA?len(rel('huygens','titan',t).p)-TR:q<0?HE.h(q):altOf(q)};
function hugeo(t){const q=TH(t),h=hAlt(t);if(q>=0)return[h,offOf(h),0];const k=(h-157)/(HE.h0-157);return[h,mix(-160,HE.E,k),HE.N*k]}
function at(b,t){ // heliocentric state
  if(b==='sun')return ZERO;
  if(t!==memoT){memoT=t;memo={}}
  if(memo[b])return memo[b];
  let r;
  if(b==='cassini'){
    if(t<0){const e=at('earth',t),q=pad(t);r={p:add(e.p,q.p),v:add(e.v,q.v)}}
    else if(t>LOSs.t){const c=at('saturn',t),d=t-LOSs.t;r={p:add(c.p,add(LOSs.p,add(mul(LOSs.v,d),mul(LOSs.a,d*d/2)))),v:add(c.v,add(LOSs.v,mul(LOSs.a,d)))}}
    else{const f=FR.find(f=>has(T['cassini@'+f[0]],t)),s=state(T['cassini@'+f[0]],t),c=at(f[1],t);r={p:add(c.p,s.p),v:add(c.v,s.v)}}
  }else if(b==='huygens'&&t<K.rel){r=at('cassini',t)}
  else if(b==='huygens'){const q=TH(t),k=T['huygens@saturn'];
    if(q<TA){const x=Math.max(k.t[0],t-HE.lag*sm(K.rel,K.t0-600,t)),s=state(k,x),o=state(T['titan@saturn'],x),c=at('titan',t);r={p:add(c.p,sub(s.p,o.p)),v:add(c.v,sub(s.v,o.v))};
      // leaves from its mount on Cassini's side, then joins JPL's path
      const w=t-K.rel;if(w<4e4){relA=relA||attitude(K.rel);memoT=t;memo={};const m=at('cassini',t),p0=add(m.p,add(mul(relA.x,-(2.3+.33*w)/1e3),mul(relA.z,1.5e-3)));r.p=lerp(p0,r.p,sm(2e3,4e4,w))}}
    else if(q>=TA){const P=x=>{const g=hugeo(x);return titanPos(x,...g)},p=P(t);const e=.05,p1=P(t+e),v=mul(sub(p1,p),1/e);memoT=t;memo={};r={p,v}}
  }else{const B=BODIES[b]||{},k=T[b+'@'+(B.of||'sun')];
    if(!has(k,t))return null;const s=state(k,t),c=at(B.of||'sun',t);r={p:add(c.p,s.p),v:add(c.v,s.v)}}
  return memo[b]=r}
const rel=(a,b,t)=>{const x=at(a,t),y=at(b,t);return x&&y&&{p:sub(x.p,y.p),v:sub(x.v,y.v)}};
const HEND=K.t0+20559,craft=t=>S.craft==='huygens'&&t>=K.rel&&t<HEND?'huygens':'cassini';
// ---- body orientation (IAU rotation model); moons keep one face to their planet
const EPS=23.4392911*RAD, ecl=(x,y,z)=>[x,y*Math.cos(EPS)+z*Math.sin(EPS),-y*Math.sin(EPS)+z*Math.cos(EPS)];
function axes(b,t){
  const B=BODIES[b],d=D0+t/DAY,TT=d/36525;let [ra,de]=B.pole||[0,90];
  if(b==='earth'){ra=-.641*TT;de=90-.557*TT}
  ra*=RAD;de*=RAD;
  const z=ecl(Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de));
  if(B.of&&!B.W){const s=rel(B.of,b,t);const x=perp(s.p,z);return{x,y:cross(z,x),z}}
  const q=ecl(-Math.sin(ra),Math.cos(ra),0),r=cross(z,q),W=((B.W[0]+B.W[1]*d)%360)*RAD;
  const x=add(mul(q,Math.cos(W)),mul(r,Math.sin(W)));return{x,y:cross(z,x),z}}
const LAT=28.5622*RAD,LON=-80.5772*RAD;
function site(t){const a=axes('earth',t),to=v=>add(add(mul(a.x,v[0]),mul(a.y,v[1])),mul(a.z,v[2]));
  const e2=1-(6356.752/6378.137)**2,N=6378.137/Math.sqrt(1-e2*Math.sin(LAT)**2);
  const cl=Math.cos(LAT),n=[cl*Math.cos(LON),cl*Math.sin(LON),Math.sin(LAT)];
  const p=to([N*n[0],N*n[1],N*(1-e2)*n[2]]),up=to(n),east=unit(cross(a.z,up));
  return{p,up,east,north:cross(up,east),spin:a.z}}
const pad=t=>{const s=site(t);return{p:s.p,v:cross(mul(s.spin,7.2921159e-5),s.p)}};

// ---- three.js scene. The camera always sits at the origin (floating origin) so metres and billions of km coexist
const cv=$('gl'), gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,4e-4,1e12);
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`, OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const loader=new THREE.TextureLoader(); let done=0,total=1;
const tick=()=>{done++;$('load').textContent=`載入星球影像與軌跡 ${Math.min(99,Math.round(done/total*100))}%`};
function tex(n){total++;return new Promise(r=>loader.load(`tex/${n.includes(".")?n:n+".jpg"}`,x=>{x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;x.wrapS=THREE.RepeatWrapping;tick();r(x)},undefined,()=>{tick();r(null)}))}

// ---- planets. Saturn's rings use Cassini pictures: row 0 the sunlit side, row 1 the shaded side, alpha = how much light they stop
const RING=[74400,140500], SATT=[['saturn_08.webp',2008.56],['saturn_16.webp',2016.32]];
const VS_P=LV+`varying vec3 vP;varying vec2 vUv;varying vec3 vE;void main(){vP=position;vE=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`;
const NOI=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}`;
const FS_P=LF+`uniform sampler2D map;uniform vec3 tint,sun,rad;uniform float useMap,rings,amb,season,haze,near,shine;uniform sampler2D ringT,map2,map3;uniform vec2 ep;varying vec3 vP,vE;varying vec2 vUv;${NOI}
void main(){\n#include <logdepthbuf_fragment>\n vec3 p=normalize(vP);vec3 n=normalize(p/rad);vec3 c;
 #ifdef HYP
  vec2 u=vec2((488.5+p.y*381.5)/1024.,1.-(495.-p.z*420.)/1024.);c=texture2D(map,u).rgb*smoothstep(-.35,.25,p.x)*1.5;c=mix(vec3(.20,.175,.15)*(.8+.4*n3(p*9.)),c,smoothstep(.015,.09,dot(c,vec3(.33))));n=normalize(n+vec3(0.));
 #else
  c=mix(tint,texture2D(map,vUv).rgb*tint,useMap);if(rings>.5&&ep.x>0.)c=mix(mix(c,texture2D(map2,vUv).rgb,ep.x),texture2D(map3,vUv).rgb,ep.y);
 #endif
 float l=dot(n,sun);
 if(haze>0.){float e=pow(max(l,0.),.75);c=mix(c*1.1,vec3(.86,.50,.13)*(.92+.08*p.y),haze);}
 vec3 k=vec3(smoothstep(-.03,.12,l)*max(l,.0)*1.12);
 if(rings>.5){ // limb and terminator shading fitted to the photographs (Minnaert's law, red green blue)
  float w=max(dot(n,normalize((vE-vP)*rad)),.04),l0=max(l,0.);vec3 K=vec3(1.25,1.15,.9);k=pow(vec3(max(l0,1e-4)),K)*pow(vec3(w),K-1.)*smoothstep(0.,.02,l0);
  if(near>.01){float la=asin(p.y);float sh=n3(vec3(la*60.,3.,1.))*5.;vec3 q=vec3(p.x,p.y*7.,p.z)*26.;float d=0.,a=.5;for(int i=0;i<6;i++){d+=a*(n3(q+sh)-.5);q=q*2.7+d*1.3;a*=.62;}float st=n3(vec3(la*420.,1.,7.))-.5+.6*(n3(vec3(la*1900.,2.,3.))-.5);c*=1.+near*(d*.34+st*.14);}
  vec3 q=p*rad;float s=-q.y/sun.y;if(s>0.){vec3 h=q+sun*s;float r=length(h.xz);float u=(r-${RING[0]}.)/${RING[1]-RING[0]}.;if(u>0.&&u<1.){float fu=min(fwidth(u),.05),a=0.;for(int i=0;i<9;i++)a+=pow(1.-min(texture2D(ringT,vec2(u+fu*(float(i)-4.)*.2,.25)).a,.996),1./max(abs(sun.y),.02));k*=a/9.;}}
  {vec3 d=normalize((vP-vE)*rad);float w2=max(dot(n,-d),0.);k+=vec3(1.,.93,.80)*pow(1.-w2,38.)*smoothstep(.985,.9985,dot(d,sun))*1.1;} k+=shine*.006*(1.-smoothstep(-.15,.3,l))*smoothstep(.0,.35,abs(p.y));}
 gl_FragColor=vec4(c*(k+(rings>.5?amb*.03:amb)),1.);${OUT}}`;
// Rings: opacity from the occultation profile, colour from Cassini's colour scans. Brightness follows the height of the Sun and of the camera above the ring plane.
const FS_R=LF+`uniform sampler2D ringT;uniform vec3 sun,rad;uniform float side,dim;varying vec3 vP,vE;float h1(float x){return fract(sin(x*127.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f)-.5;}
float R1(float t,float a,float b){return b/(a+b)*(1.-exp(-t*(1./a+1./b)));}
float T1(float t,float a,float b){if(abs(a-b)<.004)a=b+.004;return b/(a-b)*(exp(-t/a)-exp(-t/b));}
void main(){\n#include <logdepthbuf_fragment>\n float r=length(vP.xy);float w=fwidth(r);float u=(r-${RING[0]}.)/${RING[1]-RING[0]}.;if(u<0.||u>1.)discard;float fu=w/${RING[1]-RING[0]}.,sd=side>.5?.25:.75;vec4 c=vec4(0.);if(fu<2e-4)c=texture2D(ringT,vec2(u,sd));else{for(int i=0;i<12;i++)c+=texture2D(ringT,vec2(u+fu*(float(i)-5.5)/11.,sd));c/=12.;}
 float f=0.;f+=n1(r*.6)*(1.-smoothstep(.4,1.4,w))*.5;f+=n1(r*3.1)*(1.-smoothstep(.08,.3,w))*.45;
 float t=-log(1.-min(c.a,.996))*(1.+f*.5);float a=clamp(abs(vE.z)/length(vE-vP),.012,1.),b=max(abs(sun.y),.004);
 vec3 l=c.rgb*c.rgb*(c.rgb*.305+.682)+c.rgb*.0125;
 float g=side>.5?R1(t,a,b)/max(R1(t,.174,.0692),.002):T1(t,a,b)/max(T1(t,.63,.217),.0008);l*=side>.5?vec3(.1013,.1238,.1519)*min(g,4.):vec3(.082,.090,.098)*min(g,3.);
 vec3 q=vec3(vP.x,0.,-vP.y);float o=dot(q,sun);vec3 m=q-sun*o;float sh=(o<0.&&length(m/vec3(rad.x,rad.y,rad.x))<1.)?.004:1.;
 if(r>139500.){vec3 d=normalize(vP-vE);l*=1.+5.*pow(max(dot(vec3(d.x,d.z,-d.y),sun),0.),12.);}
 gl_FragColor=vec4(l*sh*dim*(1.+f*.3),1.);${OUT} gl_FragColor.a=1.-exp(-t/a);}`;
const FS_A=LF+`uniform vec3 c,col,sun;uniform float R,H;varying vec3 vV;void main(){\n#include <logdepthbuf_fragment>\n vec3 d=normalize(vV);float m=max(0.,dot(c,d));vec3 q=d*m-c;float b=length(q),h=(b-R)/H;float a=h>0.?exp(-h*1.4):.05+.95*exp(h*.45);
 float s=smoothstep(-.25,.35,dot(q/b,sun));gl_FragColor=vec4(col*a*s,a*s);${OUT}}`;
const VS_A=LV+`varying vec3 vV;void main(){vec4 q=modelViewMatrix*vec4(position,1.);vV=(inverse(mat3(viewMatrix))*q.xyz);gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`;
const white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
const JETS=[[-0.12,-0.953,-0.278,-0.263,-0.889,-0.375,0.418],[-0.104,-0.957,-0.272,-0.055,-0.902,-0.428,0.647],[-0.081,-0.966,-0.244,0.032,-0.963,-0.269,0.302],[-0.06,-0.972,-0.228,-0.004,-0.981,-0.196,0.444],[-0.037,-0.974,-0.222,-0.069,-0.96,-0.272,0.784],[-0.023,-0.978,-0.208,-0.152,-0.868,-0.473,0.892],[0.008,-0.984,-0.177,0.107,-0.972,-0.209,0.721],[0.021,-0.985,-0.173,0.077,-0.986,-0.15,0.677],[0.037,-0.986,-0.161,0.039,-0.996,0.074,0.692],[0.062,-0.986,-0.156,0.127,-0.984,-0.126,0.242],[0.072,-0.985,-0.16,0.072,-0.985,-0.16,0.332],[0.091,-0.986,-0.142,0.103,-0.977,-0.188,1.129],[0.097,-0.985,-0.139,-0.144,-0.985,0.096,1.43],[0.114,-0.985,-0.133,0.308,-0.936,-0.17,1.272],[0.126,-0.984,-0.127,0.212,-0.955,-0.206,1.36],[0.15,-0.981,-0.123,0.082,-0.997,-0.013,0.73],[0.16,-0.98,-0.118,-0.033,-0.996,-0.08,0.481],[0.163,-0.981,-0.104,0.201,-0.961,-0.189,0.879],[0.184,-0.978,-0.099,0.438,-0.894,0.09,0.66],[0.191,-0.978,-0.084,0.148,-0.985,-0.093,0.888],[0.203,-0.976,-0.075,0.287,-0.954,0.081,1.602],[0.223,-0.973,-0.065,0.189,-0.954,-0.231,0.781],[0.234,-0.971,-0.049,0.301,-0.951,-0.072,0.602],[0.2,-0.973,-0.119,0.197,-0.98,0.024,1.617],[0.222,-0.968,-0.113,0.332,-0.912,-0.24,1.51],[0.242,-0.964,-0.107,0.38,-0.924,-0.035,1.351],[0.258,-0.959,-0.112,0.356,-0.928,-0.111,0.973],[0.271,-0.956,-0.114,0.272,-0.955,-0.115,1.161],[0.286,-0.951,-0.117,0.385,-0.904,-0.187,1.195],[-0.23,-0.945,-0.234,-0.372,-0.883,-0.287,0.614],[-0.227,-0.948,-0.225,-0.085,-0.978,-0.189,0.617],[-0.205,-0.953,-0.223,-0.212,-0.949,-0.232,0.492],[-0.161,-0.969,-0.188,-0.344,-0.914,-0.214,0.218],[-0.144,-0.977,-0.16,-0.044,-0.938,-0.343,0.428],[-0.127,-0.982,-0.143,-0.119,-0.992,-0.033,0.782],[-0.103,-0.987,-0.124,-0.098,-0.989,-0.11,0.965],[-0.084,-0.992,-0.09,-0.059,-0.995,-0.084,0.835],[-0.069,-0.994,-0.079,0.149,-0.988,-0.04,0.71],[-0.042,-0.998,-0.053,-0.11,-0.979,-0.171,0.842],[-0.02,-0.999,-0.033,-0.089,-0.996,0.02,0.946],[0.0,-1.0,-0.021,-0.145,-0.93,0.339,0.541],[0.011,-1.0,-0.009,0.106,-0.987,0.117,1.477],[0.021,-1.0,-0.008,0.053,-0.993,0.106,1.152],[0.03,-1.0,-0.001,-0.035,-0.946,0.324,1.196],[0.052,-0.999,0.007,0.169,-0.985,0.017,0.883],[0.063,-0.998,0.013,0.139,-0.979,0.15,0.662],[0.082,-0.996,0.017,0.144,-0.976,-0.164,0.956],[0.092,-0.995,0.029,0.096,-0.995,0.038,0.955],[0.116,-0.992,0.047,0.035,-0.988,0.15,0.883],[0.122,-0.992,0.035,0.012,-0.999,-0.05,0.933],[0.139,-0.99,0.037,0.134,-0.99,0.041,1.5],[0.161,-0.986,0.039,0.071,-0.994,-0.081,0.954],[0.176,-0.983,0.043,0.123,-0.992,0.022,0.548],[0.189,-0.98,0.061,0.138,-0.99,0.028,0.476],[0.205,-0.977,0.058,0.183,-0.983,0.006,0.214],[0.137,-0.988,0.067,0.183,-0.95,0.254,0.962],[0.145,-0.986,0.082,0.141,-0.988,0.06,1.018],[0.163,-0.982,0.092,0.393,-0.908,0.146,0.527],[0.165,-0.981,0.102,0.122,-0.991,0.062,0.902],[0.179,-0.978,0.107,0.264,-0.962,0.072,0.82],[0.191,-0.975,0.112,0.166,-0.977,0.134,0.388],[0.203,-0.97,0.131,0.07,-0.946,0.317,0.766],[0.212,-0.967,0.14,0.071,-0.981,0.182,1.042],[0.23,-0.962,0.149,0.346,-0.933,0.099,0.329],[0.244,-0.956,0.16,0.256,-0.955,0.148,0.212],[0.276,-0.947,0.165,0.284,-0.943,0.176,1.012],[-0.297,-0.948,-0.114,-0.207,-0.976,0.063,0.475],[-0.278,-0.955,-0.101,-0.394,-0.909,-0.134,0.826],[-0.26,-0.961,-0.091,-0.226,-0.96,-0.168,0.139],[-0.3,-0.954,-0.002,-0.385,-0.9,0.203,0.574],[-0.274,-0.961,-0.023,-0.264,-0.964,-0.015,0.496],[-0.24,-0.971,-0.017,-0.313,-0.948,0.063,0.507],[-0.23,-0.973,0.007,-0.379,-0.923,0.075,0.345],[-0.217,-0.976,0.012,-0.205,-0.979,0.015,0.45],[-0.19,-0.982,0.021,0.064,-0.973,0.22,0.34],[-0.155,-0.987,0.053,-0.129,-0.987,0.098,0.433],[-0.138,-0.988,0.064,-0.136,-0.989,0.066,0.542],[-0.114,-0.991,0.076,0.07,-0.973,-0.219,0.683],[-0.093,-0.992,0.091,0.101,-0.969,-0.224,1.083],[-0.077,-0.992,0.098,-0.089,-0.991,0.101,0.497],[-0.053,-0.993,0.106,0.237,-0.931,0.278,0.703],[-0.032,-0.993,0.116,-0.052,-0.989,0.135,0.811],[-0.018,-0.993,0.119,-0.119,-0.985,0.125,0.734],[0.002,-0.99,0.14,0.037,-0.987,0.159,0.528],[0.018,-0.988,0.154,0.048,-0.992,0.114,0.386],[0.024,-0.985,0.168,0.026,-0.985,0.17,0.417],[0.068,-0.98,0.188,0.086,-0.978,0.188,0.654],[0.09,-0.977,0.196,0.224,-0.937,0.268,0.827],[0.104,-0.974,0.203,-0.075,-0.964,0.254,0.619],[0.123,-0.971,0.203,0.121,-0.993,0.001,0.798],[0.134,-0.97,0.205,0.188,-0.955,0.229,0.51],[0.13,-0.971,0.202,0.328,-0.898,0.293,0.499],[-0.339,-0.937,0.087,-0.338,-0.937,0.086,0.268],[-0.322,-0.943,0.089,-0.324,-0.94,0.104,0.28],[-0.267,-0.957,0.115,-0.186,-0.982,0.03,0.463],[-0.238,-0.964,0.12,-0.247,-0.962,0.112,0.281],[-0.162,-0.97,0.181,-0.191,-0.968,0.165,0.315],[-0.114,-0.966,0.231,-0.086,-0.985,0.15,0.268],[-0.083,-0.961,0.264,-0.099,-0.959,0.267,0.365]];
const sphere=new THREE.SphereGeometry(1,192,96), M={};let ringTex=new THREE.DataTexture(new Uint8Array(8),2,1);
function makeBody(b){const B=BODIES[b],ax=B.ax||[B.r,B.rp||B.r,B.r];
  const m=new THREE.ShaderMaterial({defines:b==='hyperion'?{HYP:1}:{},vertexShader:VS_P,fragmentShader:FS_P,uniforms:{map:{value:white},useMap:{value:0},tint:{value:new THREE.Color(B.color)},sun:{value:new THREE.Vector3()},rad:{value:new THREE.Vector3(...ax)},rings:{value:b==='saturn'?1:0},ringT:{value:ringTex},amb:{value:B.of==='saturn'?.008:.012},season:{value:0},map2:{value:white},map3:{value:white},ep:{value:new THREE.Vector2()},haze:{value:0},near:{value:0},shine:{value:0}}});
  const o={mesh:new THREE.Mesh(sphere,m),m,ax};scene.add(o.mesh);
  if(B.air){const s=new THREE.ShaderMaterial({vertexShader:VS_A,fragmentShader:FS_A,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Vector3()},col:{value:new THREE.Color(B.air[0])},sun:{value:new THREE.Vector3()},R:{value:1},H:{value:B.air[1]*U}}});o.air=new THREE.Mesh(sphere,s);o.air.renderOrder=3;scene.add(o.air)}
  if(b==='saturn'){const mk=(a,z,f,u,o2={})=>{const x=new THREE.Mesh(new THREE.RingGeometry(a*.999,z*1.0003,256,1),new THREE.ShaderMaterial({vertexShader:VS_P,fragmentShader:f,transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:u,...o2}));x.renderOrder=2;scene.add(x);return x};
    o.ring=mk(...RING,FS_R,{ringT:{value:ringTex},sun:m.uniforms.sun,rad:m.uniforms.rad,side:{value:1},dim:{value:1}},{premultipliedAlpha:true,blending:THREE.NormalBlending});
    // G and E rings: fine dust, only bright when looking towards the Sun
    o.dust=mk(165000,520000,LF+`uniform vec3 sun,rad;uniform float k;varying vec3 vP,vE;void main(){\n#include <logdepthbuf_fragment>\n float r=length(vP.xy)/1e3;float a=exp(-pow((r-170.)/2.6,2.))*.10+exp(-pow((r-238.)/(r<238.?26.:90.),2.))*.20*smoothstep(515.,400.,r)+exp(-pow((r-238.)/9.,2.))*.12;vec3 q=vec3(vP.x,0.,-vP.y);float b=dot(q,sun);vec3 m=q-sun*b;if(b<0.&&length(m/vec3(rad.x,rad.y,rad.x))<1.)a*=.02;
      vec3 d=vP-vE;d=normalize(vec3(d.x,d.z,-d.y));float th=acos(clamp(dot(d,sun),-1.,1.));a*=.35+3.2/(1.+pow(th/.16,2.));a/=max(abs(d.y),.08)*3.;gl_FragColor=vec4(mix(vec3(.75,.72,.68),vec3(.40,.52,.95),smoothstep(175.,205.,r))*min(a*k,1.),1.);}`,{sun:m.uniforms.sun,rad:m.uniforms.rad,k:{value:0}},{blending:THREE.AdditiveBlending})}
  if(b==='enceladus'){ // the south polar geysers: 99 mapped vents (Porco and others 2014), each a real cone in space, cut by the moon's own shadow
    const N=JETS.length,g=new THREE.InstancedBufferGeometry(),wide=JETS.filter((_,i)=>i%4===1),A=[...JETS.map(j=>[...j,0]),...wide.map(j=>[j[0],j[1],j[2],j[0]*.8+j[3]*.2,j[1]*.8+j[4]*.2,j[2]*.8+j[5]*.2,j[6],1])],q=[],id=[];
    for(let i=0;i<=24;i++)for(const x of[-1,1])q.push(x,(i/24)**1.6,0);for(let i=0;i<24;i++){const k=i*2;id.push(k,k+1,k+2,k+1,k+3,k+2)}
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(q),3));g.setIndex(id);g.instanceCount=A.length;const at3=(n,a,b)=>g.setAttribute(n,new THREE.InstancedBufferAttribute(new Float32Array(A.flatMap(j=>j.slice(a,b))),b-a));at3('p0',0,3);at3('d0',3,6);at3('k0',6,8);
    o.jet=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},sun:m.uniforms.sun},
      vertexShader:LV+`attribute vec3 p0,d0;attribute vec2 k0;varying vec3 Q;varying vec4 J;varying vec3 E;void main(){float w=k0.y,L=mix(1.3,2.6,w),s=position.y*L,W=.0035+s*mix(.13,.50,w);vec3 e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz,c=p0*.999+d0*s;vec3 v=cross(d0,e-c);v/=max(length(v),1e-4);Q=c+v*position.x*W*2.4;E=e;J=vec4(position.x*2.4,s,W,k0.x*(w>.5?-1.:1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(Q,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform vec3 sun;uniform float k;varying vec3 Q,E;varying vec4 J;void main(){\n#include <logdepthbuf_fragment>\n float w=J.w<0.?1.:0.,s=J.y,L=mix(1.3,2.6,w);float a=exp(-J.x*J.x*1.1)*abs(J.w)*mix(.0062*exp(-s*5.),.0105*exp(-s*1.45),w)/(J.z+.004);
        float b=dot(Q,sun);if(b<0.)a*=smoothstep(.985,1.012,length(Q-sun*b));vec3 d=Q-E;float D=length(d);float th=acos(clamp(dot(d/D,sun),-1.,1.));a*=.05+1.5/(1.+pow(th/.62,2.)); // small ice grains throw light forwards
        a*=smoothstep(L,L*.55,s)*smoothstep(.0,.25,D);a*=k;gl_FragColor=vec4(vec3(.90,.95,1.)*a,1.);}`}));o.jet.frustumCulled=false;o.jet.renderOrder=3;scene.add(o.jet)}
  M[b]=o;
  if(b==='saturn')SATT.forEach(([n],i)=>tex(n).then(x=>{if(x){m.uniforms['map'+(i+2)].value=x;m.uniforms.season.value++}}));
  if(B.tex)tex(B.tex).then(x=>{if(x){m.uniforms.map.value=x;m.uniforms.useMap.value=1;m.uniforms.tint.value.set(B.tint||'#fff')}})}
// sun
const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fff');r.addColorStop(.12,'#fffdf2');r.addColorStop(.2,'rgba(255,226,170,.42)');r.addColorStop(.5,'rgba(255,190,120,.1)');r.addColorStop(1,'rgba(255,160,90,0)');g.fillStyle=r;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(sun);

// stars and sky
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
// lines that know their own time: the flown part is bright, a long tour fades to the last few weeks
const lines={};
function line(id,pts,times,color,fade=1,win=0){const g=new THREE.BufferGeometry(),p=new Float32Array(pts.length*3);pts.forEach((v,i)=>p.set([v[0]*U,v[1]*U,v[2]*U],i*3));
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('t',new THREE.BufferAttribute(Float32Array.from(times||pts.map(()=>-1e9)),1));
  const l=new THREE.Line(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},col:{value:new THREE.Color(color)},a:{value:fade},w:{value:win}},vertexShader:LV+`attribute float t;varying float T;void main(){T=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float now,a,w;uniform vec3 col;varying float T;void main(){\n#include <logdepthbuf_fragment>\n float k=T<=now?1.:.38;if(w>0.)k=T<=now?mix(.10,1.,smoothstep(now-w*1.6,now-w*.4,T)):.42*(1.-smoothstep(now+w*.35,now+w*.7,T));if(k<.01)discard;gl_FragColor=vec4(col,a*k);${OUT}}`}));
  l.frustumCulled=false;l.renderOrder=1;scene.add(l);if(lines[id]){scene.remove(lines[id]);lines[id].geometry.dispose()}lines[id]=l;return l}
function ellipse(b,t){ // osculating orbit from the JPL state
  const B=BODIES[b],o=B.of||'sun',s=rel(b,o,t);if(!s)return null;const mu=BODIES[o].gm,r=len(s.p),h=cross(s.p,s.v),e=sub(mul(cross(s.v,h),1/mu),mul(s.p,1/r)),E=len(e),a=1/(2/r-dot(s.v,s.v)/mu),P=E>1e-6?unit(e):unit(s.p),Q=cross(unit(h),P),n=360;
  return Array.from({length:n+1},(_,i)=>{const x=i/n*2*Math.PI;return add(mul(P,a*(Math.cos(x)-E)),mul(Q,a*Math.sqrt(1-E*E)*Math.sin(x)))})}

// ---- Cassini (NASA model) and the Titan IVB / Centaur (built from published dimensions)
const lamp=new THREE.DirectionalLight('#fff',3.4),fireL=new THREE.PointLight('#ffb060',0,0,2),flood=new THREE.SpotLight('#fff1dc',0,0,.30,.75,0),flood2=new THREE.SpotLight('#ffe6c4',0,0,.30,.75,0),fill=new THREE.AmbientLight('#eef0ff',.3);scene.add(lamp,lamp.target,flood,flood.target,flood2,flood2.target,fill,fireL);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0006;lamp.shadow.normalBias=.002;Object.assign(lamp.shadow.camera,{left:-.9,right:.9,top:.9,bottom:-.9,near:.1,far:8});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;
const ENV=spaceEnv(gl),ENV2=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),k=g.createLinearGradient(0,0,0,128);[[0,'#c89a5c'],[.3,'#e0b271'],[.49,'#f0c684'],[.505,'#7a5a34'],[.62,'#4a341c'],[1,'#241809']].forEach(a=>k.addColorStop(...a));g.fillStyle=k;g.fillRect(0,0,256,128);g.filter='blur(5px)';g.fillStyle='#ffe6b0';g.fillRect(60,18,50,26);g.fillStyle='#a8793f';g.fillRect(150,30,60,20);g.filter='blur(1px)';g.fillStyle='#8a663a';for(let i=0;i<60;i++)g.fillRect((i*73)%256,66+(i*37)%30,3+i%7,2+i%3);const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl),e=p.fromEquirectangular(t).texture;p.dispose();return e})();scene.environment=ENV;
const probe=new THREE.Group(), rocket=new THREE.Group(), base=new THREE.Group();scene.add(probe,rocket,base);let SHIP=null,TI=null,soiF=[];
const mt=1/100, parts={}; // 1 m = .01 unit
function cyl(g,r1,r2,h,y,mat,x=0,z=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r2*mt,r1*mt,h*mt,48),mat);m.position.set(x*mt,(y+h/2)*mt,z*mt);g.add(m);return m}
const std=(c,r=.5,m=.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function flame(g,r,l,y,x=0,c='#ffb765'){const m=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*2.1*mt,l*mt,28,12,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)},f:{value:1},w:{value:1}},vertexShader:LV+`varying float y;varying vec3 n,e;uniform float w;void main(){y=uv.y;vec3 p=position;p.xz*=mix(w,1.,y);vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`varying float y;varying vec3 n,e;uniform vec3 c;uniform float f;void main(){\n#include <logdepthbuf_fragment>\n float k=pow(abs(dot(normalize(n),normalize(e))),1.4);float a=pow(clamp(y,0.,1.),1.7)*k*f;gl_FragColor=vec4(mix(c,vec3(1.,.96,.86),y*y)*a*1.6,a);${OUT}}`}));m.position.set(x*mt,(y-l/2)*mt,0);m.renderOrder=4;g.add(m);return m}
const SY=49.2; // height of Cassini's centre on the rocket, metres above the solid motors' nozzles
function makeRocket(){
  const Q={};for(const k in skins)Q[k]=skins[k]();
  const sk=(k,r,m)=>new THREE.MeshStandardMaterial({map:Q[k],roughness:r,metalness:m}),srm=sk('srm',.55,0),core=sk('core',.5,.15),s2=sk('s2',.5,.1),css=sk('css',.5,.1),st=sk('steel',.24,.85),dk=std('#2b2a29',.65,.4),pl=std('#e6e3da',.55,0),nz=std('#4a4340',.6,.5),wh=std('#ecebe6',.5,.05);
  const P=n=>{const g=new THREE.Group();rocket.add(g);parts[n]=g;return g};
  const nose=(g,r,h,y,mat,x=0,tip=.12,lean=0)=>{const p=[];for(let i=0;i<=20;i++){const u=i/20;p.push(new THREE.Vector2((tip+(r-tip)*Math.max(0,1-.72*u-.28*u*u+.10*Math.sin(u*Math.PI)))*mt*(i===20?.4:1),(y+h*u)*mt))}const q=new THREE.Mesh(new THREE.LatheGeometry(p,48),mat);q.position.x=x*mt;g.add(q)};
  const bell=(g,r1,r2,h,y,x,z=0)=>cyl(g,r2,r1,h,y,nz,x,z);
  for(const s of[-1,1]){const g=P(s<0?'srmL':'srmR'),x=s*3.36;cyl(g,1.6,1.6,28.6,2.2,srm,x);nose(g,1.6,3.4,30.8,pl,x,.45);cyl(g,1.72,1.66,1.5,1.2,pl,x);bell(g,.8,1.5,2,-.6,x);cyl(g,.2,.2,27,2.6,pl,s*4.98,.35);cyl(g,.12,.12,27,2.6,dk,x,1.66);for(const y of[3.4,29])for(const z of[-.8,.8])cyl(g,.14,.14,1.4,y,dk,s*1.66,z);g.f=flame(g,1.35,62,-.5,x,'#ffcf8a')}
  let g=P('s1');cyl(g,1.525,1.525,24.4,2.6,core);bell(g,.4,.95,2.2,.5,-.95);bell(g,.4,.95,2.2,.5,.95);cyl(g,.13,.13,22,3.2,dk,0,1.6);cyl(g,.09,.09,22,3.2,pl,.4,1.58);g.f=flame(g,1.4,34,.6,0,'#ffb878');
  g=P('s2');cyl(g,1.525,1.525,8.4,27,s2);bell(g,.35,.95,1.9,25.3,0);cyl(g,.1,.1,8,27.2,dk,0,1.58);g.f=flame(g,.9,24,25.3,0,'#a8bcff');
  g=P('cen');cyl(g,1.5,2.15,1.6,36,dk);cyl(g,2.15,2.15,5.2,37.6,st);cyl(g,2.15,1.5,1,42.8,pl);cyl(g,1.5,1.5,1.6,43.8,st);cyl(g,1.5,1.2,.6,45.4,dk);for(const x of[-.75,.75])bell(g,.2,.5,1.2,34.9,x);for(let i=0;i<8;i++)cyl(g,.09,.09,5,37.7,dk,2.18*Math.cos(i*.785),2.18*Math.sin(i*.785));g.f=flame(g,.7,18,34.9,0,'#8fb0ff');
  g=P('css');cyl(g,1.56,2.55,1.7,35.6,wh);cyl(g,2.55,2.55,14.4,37.3,css);cyl(g,2.57,2.57,.2,37.2,dk);nose(g,2.55,4.9,51.7,wh,0,.25);
  rocket.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial)o.castShadow=o.receiveShadow=true})}
// where each stage goes: [name, separation time, engine on, engine off]
const STG=[['srmL',142,0,137],['srmR',142,0,137],['css',211],['s1',321,132,320],['s2',553,321.5,546],['cen',SEP,574,705,1738,2190]];
const bottomOf=t=>t<142?0:t<321?.5:t<553?25.3:t<SEP?35:SY;
function setRocket(t){const on=(a,b)=>a!==undefined&&t>=a&&t<b;
  for(const[n,sep,a,b,c,d]of STG){const g=parts[n],s=t-sep,al=t<sep;g.visible=al||s<(n==='cen'?90:40);const back=al?0:n==='cen'?.35*s+.004*s*s:(n==='css'?.6:1)*(3*s+.9*s*s),side=al?0:n==='srmL'?-1:n==='srmR'?1:n==='css'?1.6:0;
    g.position.set(side*(2.2*s*(al?0:1))*mt,-back*mt,0);g.rotation.z=al?0:-side*.04*Math.min(s,30)-(n[0]==='s'&&!side?.01*s:0);
    if(g.f){const o=t>-.3&&(on(a===0?-.3:a,b)||on(c,d));g.f.visible=o;if(o){g.f.material.uniforms.f.value=(n[1]==='r'?.55:.8)+.2*Math.sin(performance.now()*.045);g.f.material.uniforms.w.value=1+4*sm(30,160,t)}}}}
let LS;
const trailMemo={};function trail(ti){const k=ti.toFixed(2);if(trailMemo[k])return trailMemo[k];const s=site(ti),d=sub(state(T['cassini@ascent'],Math.max(0,ti)).p,s.p);return trailMemo[k]=[dot(d,s.east),dot(d,s.north),dot(d,s.up)]}
// Cassini: engine flame, glow of the last seconds, fragments
const DB=[];let glowS;
const ICE=(()=>{const n=900,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const r=[Math.random()-.5,Math.random()-.5,Math.random()];p.set([...r,...r],i*6);e[i*2+1]=1}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  const l=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},o:{value:0}},vertexShader:LV+`attribute float e;uniform float o;varying float a;void main(){float z=fract(position.z-o*7.);a=smoothstep(0.,.15,z)*smoothstep(1.,.85,z)*(.35+.65*e);vec3 p=vec3(position.xy*.34,(z-.5)*.5+e*.012);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float k;varying float a;void main(){\n#include <logdepthbuf_fragment>\n gl_FragColor=vec4(vec3(.8,.9,1.)*a*k*.8,1.);${OUT}}`}));l.frustumCulled=false;l.visible=false;scene.add(l);return l})();
function makeShip(s){SHIP=s;s.body.scale.setScalar(mt);s.huygens.scale.setScalar(mt);probe.add(s.body,s.huygens);
  for(const o of s.body.children)if(o.name==='white'){o.material.envMap=ENV;o.material.envMapIntensity=2.6}
  for(const x of[-.35,.35]){const g=new THREE.Group();const f=flame(g,.13,5,0,x,'#bcd0ff');g.rotation.x=-Math.PI/2;g.position.z=2.6*mt;f.visible=false;s.body.add(g);g.scale.setScalar(1/mt);g.position.z=2.6;soiF.push(f)}
  glowS=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ff9a5c',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glowS.visible=false;scene.add(glowS);
  let q=9;const r=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<46;i++){const g=new THREE.Group(),m=new THREE.Mesh(new THREE.BoxGeometry((.05+r()*.35)*mt,(.02+r()*.1)*mt,(.05+r()*.4)*mt),new THREE.MeshStandardMaterial({color:i%3?'#caa25a':'#8a8c90',roughness:.5,metalness:.6,emissive:'#ff7a30',emissiveIntensity:.9})),h=new THREE.Sprite(glowS.material.clone());h.scale.setScalar((1.2+r()*3)*mt);g.add(m,h);const tr=new THREE.Mesh(new THREE.CylinderGeometry((.09+r()*.2)*mt,.01*mt,1,8,1,true),new THREE.MeshBasicMaterial({color:'#ffb070',transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));g.add(tr);scene.add(g);g.visible=false;DB.push({g,m,tr,d:[r()*2-1,r()*2-1,r()*2-1],s:.6+r()*2.4,t0:6+r()*26,w:r()*6})}}
// which way Cassini points: big antenna to the Sun at first, later to Earth; engines forward to brake into orbit; antenna as a shield on the first dive
const SOI=[211739340,211745100];
function attitude(t){const V=at('cassini',t),E=at('earth',t),e=unit(sub(E.p,V.p)),s=unit(mul(V.p,-1)),vs=t>210e6?unit(rel('cassini','saturn',t).v):null;
  let n=t<72e6?s:e;const bl=(d,k)=>{n=unit(lerp(n,d,k))};
  if(vs){const a=sm(SOI[0]-4200,SOI[0]-2400,t)*(1-sm(SOI[1]+600,SOI[1]+2400,t));if(a>0)bl(mul(vs,-1),a);const b=sm(K.dive1-5400,K.dive1-3600,t)*(1-sm(K.dive1+2400,K.dive1+4200,t));if(b>0)bl(vs,b);
    for(const c of[346674222,569140780]){const q=1-sm(900,2700,Math.abs(t-c));if(q>0)bl(vs,q)}}
  let z=mul(n,-1),x=perp([.2,.3,1],z);const l=t-K.los+8;if(l>0){const a=l*l*.012;const ax=unit([.4,.8,.2]);z=turn(z,ax,a);x=turn(x,ax,a)}
  if(t>SEP&&t<SEP+900){const r=rocketAxis(SEP-1),k=sm(SEP+40,SEP+900,t),z0=mul(r,-1);z=unit(lerp(z0,z,k));x=perp(lerp(perp(site(600).north,r),x,k),z)}
  x=perp(x,z);return{x,y:cross(z,x),z}}
const lit=(p,t)=>{const s=unit(mul(p,-1));let k=1;for(const b of['earth','saturn','titan','venus','enceladus']){const q=at(b,t);if(!q)continue;const c=sub(q.p,p),m=dot(c,s);if(m<=0)continue;const d=len(sub(c,mul(s,m))),R=BODIES[b].r;k=Math.min(k,sm(R*.985,R*1.004+m*.0005,d))}return k};
// ---- state
const S={t:-14,play:false,view:'follow',tgt:'auto',rate:972,started:false,range:'auto',craft:'cassini',auto:true};
const ORB={follow:{yaw:-.85,pitch:.12,z:null},planet:{yaw:.6,pitch:.5,z:null},over:{yaw:-.4,pitch:1.02,z:null},probe:{fov:null,yaw:.3,pitch:-.55}};
const VIEWS=[['follow','跟隨'],['probe','探測鏡頭'],['planet','行星旁觀'],['over','俯瞰']];
const rateOf=v=>Math.pow(10,v/1000*Math.log10(30*DAY)), TARGETS=['venus','earth','moon','jupiter','saturn',...SATM,'sun'];
const CV=t=>at(craft(t),t);
function nearest(t){const v=CV(t).p;let b='sun',k=0;for(const n of['venus','earth','jupiter','saturn',...MOONS]){const s=at(n,t);if(!s)continue;const a=BODIES[n].r/len(sub(s.p,v));if(a>k){k=a;b=n}}return{b,k}}
const CA={v1:K.v1,v2:K.v2,ea:K.ea,ju:K.ju},pass=t=>ASSIST.reduce((a,b)=>Math.abs(t-CA[b])<Math.abs(t-CA[a])?b:a);
function stagePlanet(t){return t<20*DAY?'earth':t<(K.ju+207e6)/2?AB[pass(t)]:'saturn'}
function target(t){return S.tgt!=='auto'&&at(S.tgt,t)?S.tgt:stagePlanet(t)}
const inHuy=t=>craft(t)==='huygens'&&TH(t)>=TA;
function speedCap(t){if(t<25)return 1;if(t<600)return 9;let c=1e9;
  if(t<3400){c=t<2640?110:200;for(const[a,b,r]of[[1735,1765,8],[1765,2196,30],[2546,2566,1.5],[2566,2600,5]]){if(t>=a&&t<b)return r;if(t<a)c=Math.min(c,Math.max(r,(a-t)*.7))}return c}
  if(t<3*DAY)c=Math.max(200,(t-3000)*.5);
  if(t>=SOI[0]-2600&&t<SOI[1]+1500)c=Math.min(c,t<SOI[0]?160:330);
  if(craft(t)==='huygens'){const q=TH(t);if(q>=-300&&q<0)c=Math.min(c,q<-215?6:q<-140?4:11);if(q>=0&&q<8800)c=Math.min(c,q<8?1.5:q<30?3.5:q<62?4:Math.max(4,Math.min(75,Math.abs(q-900)*.5,(8872-q)*.35)));if(q>=8800&&q<8900)c=Math.min(c,q<8885?1.2:2.5);if(q>=8900)c=Math.min(c,Math.max(3,(q-8890)*.4))}
  if(t>K.los-420)return t<K.los-95?14:t<K.los-24?4:1;
  if(t>K.los-86400*2)c=Math.min(c,Math.max(14,(K.los-400-t)*.45));
  for(const e of EV){if(!e.m)continue;const d=t-e.t;if(craft(t)==='cassini'&&e.craft)continue;c=Math.min(c,Math.max(e.m,d<0?-d*.62:d*(e.af||1.1)))}
  return Math.max(1,c)}

// automatic camera: one fixed shot for each part of the flight
const WIN=(t,c,a,b)=>t>c-a&&t<c+b;
function shot(t){
  if(t<2640)return{n:t<12?'pad':t<142?'up':t<211?'core':t<553?'s2':t<705?'cen':t<1735?'park':t<2200?'esc':'sep',v:'follow',...(t<12?{yaw:-.85,pitch:.12}:t<142?{yaw:-.85,pitch:.04}:t<211?{yaw:1.7,pitch:.1}:t<553?{yaw:2.0,pitch:.28,z:62}:t<705?{yaw:1.9,pitch:.3,z:34}:t<1735?{yaw:2.3,pitch:.42,z:30}:t<2200?{yaw:2.2,pitch:.32,z:38}:{yaw:1.9,pitch:.35,z:24})};
  if(t<.25*DAY)return{n:'leave',v:'follow',yaw:4.1,pitch:.18,z:17};
  for(const a of ASSIST){const w=a==='ju'?[60*DAY,40*DAY]:[3*DAY,2.2*DAY],q=a==='ju'?[12*DAY,14*DAY]:[4200,5200];if(WIN(t,CA[a],...q))return a==='ju'?{n:a+1,v:'probe',tgt:'jupiter'}:{n:a+1,v:'follow',yaw:1.0,pitch:.22,z:15};if(WIN(t,CA[a],...w))return{n:a,v:'planet',tgt:AB[a],yaw:a==='ea'?2.4:1.4,pitch:.35}}
  if(t<206e6)return{n:'cruise'+(t<K.v2-3*DAY?1:t<K.ju?2:3),v:'over'};
  if(WIN(t,210077441,2*3600,2.2*3600))return{n:'phoebe',v:'probe',tgt:'phoebe'};
  if(t<SOI[0]-2600)return{n:'arrive',v:'follow',yaw:1.0,pitch:.16,z:16};
  if(t<SOI[1]+1500)return{n:'soi',v:'follow',yaw:t<K.soi-600?2.4:3.5,pitch:.26,z:17};
  if(WIN(t,221899626,7*3600,2*3600))return{n:'ta',v:t<221899626+60?'probe':'follow',tgt:'titan'};
  if(S.t>=K.rel-1800&&t<K.rel+2600)return{n:'rel'+(t<K.rel+90?0:1),v:'follow',pitch:.18,z:t<K.rel+90?23:17};
  if(t>=K.t0-7200&&t<K.t0+8870+900){const q=TH(t);return{craft:'huygens',...(q<-600?{n:'h0',v:'follow',yaw:1.1,pitch:.12,z:9}:q<-1?{n:'h1',v:'follow',yaw:2.1,pitch:.16,z:12}:q<62?{n:'h2',v:'follow',yaw:1.9,pitch:.10,z:46}:q<900?{n:'h3',v:'follow',yaw:1.5,pitch:-.32,z:30}:q<960?{n:'h4',v:'follow',yaw:1.9,pitch:.05,z:40}:q<2600?{n:'h5',v:'follow',yaw:1.4,pitch:.25,z:9}:q<5600?{n:'h6',v:'probe',yaw:.5,pitch:-.75,fov:62}:q<7600?{n:'h7',v:'follow',yaw:1.2,pitch:.38,z:26}:q<8700?{n:'h8',v:'probe',yaw:1.6,pitch:-.42,fov:58}:{n:'h9',v:'follow',yaw:1.1,pitch:.13,z:q<8868?14:5.2})}}
  for(const[c,b,a,z]of[[244465940,'enceladus',5400,5400],[250796503,'hyperion',5400,-420],[256139677,'rhea',9000,300],[276622950,'titan',600,7200],[312528768,'iapetus',1200,16000],[389176755,'mimas',900,9000],[485948062,'rhea',300,7200],[562931423,'dione',7200,300]])if(WIN(t,c,a,z))return b==='enceladus'?{n:'ej',v:'planet',tgt:b,yaw:'jet',pitch:-.1,z:5.2}:{n:b+c,v:'probe',tgt:b};
  for(const c of[346674222,569140780])if(WIN(t,c,1500,1500))return{n:'pl'+c,v:'follow',yaw:1.1,pitch:.2,z:18};
  if(WIN(t,497364423,8*3600,8*3600))return{n:'eclipse',v:'probe',tgt:'saturn',fov:40};
  if(WIN(t,K.dive1,3*3600,2*3600))return{n:'dive',v:'follow',yaw:t<K.dive1?1.0:3.6,pitch:.2,z:17};
  if(t>K.los-5*3600)return t<K.los-600?{n:'last0',v:'follow',yaw:1.0,pitch:.2,z:18}:t<K.los-20?{n:'last1',v:'follow',yaw:2.2,pitch:.24,z:19}:{n:'last2',v:'follow',yaw:2.9,pitch:.16,z:26};
  return t>615.9e6?{n:'gf',v:'planet',tgt:'saturn',yaw:1.2,pitch:.35,z:5.2}:{n:'tour'+Math.floor((t-2.1e8)/2.6e7),v:t%5.2e7<2.6e7?'over':'planet',tgt:'saturn',yaw:.6,pitch:t%5.2e7<2.6e7?.75:.32,z:t%5.2e7<2.6e7?null:13}}
let shotN='';
function auto(t,dt){if(!S.auto)return;const s=shot(t);if(s.n===shotN){if(S.play&&(S.view==='follow'||S.view==='planet')&&t>142)ORB[S.view].yaw+=dt*.012;return}shotN=s.n;const c=s.craft||'cassini';if(c!==S.craft)setCraft(c,1);S.tgt=s.tgt||'auto';$('tgt').value=S.tgt;const o=ORB[s.v];o.z=s.z||null;if(s.yaw==='jet'){const E=at('enceladus',t),q=mul(E.p,1);o.yaw=Math.atan2(q[1],q[0])+.5}else if(s.yaw!==undefined)o.yaw=s.yaw;if(s.pitch!==undefined)o.pitch=s.pitch;if(s.v==='probe')o.fov=s.fov||null;setView(s.v,1);if(s.v==='follow'&&c==='cassini'&&t>TK0)sunny(t)}
// turn the camera to a side that shows sunlight on the spacecraft and the nearby world behind it
function sunny(t){const o=ORB.follow;let best=-9,by=o.yaw;for(let i=0;i<24;i++){o.yaw=i/24*6.283;snap=true;const f=place(t,0),d=unit(sub(f.C,f.V.p)),s=unit(mul(f.V.p,-1)),n=f.near,b=unit(sub(at(n.b,t).p,f.V.p)),q=-Math.abs(dot(d,s)-.55)*1.3-Math.max(0,-dot(d,s))+(n.b==='sun'?0:sm(.02,.2,n.k)*1.1*(-dot(d,b)-Math.max(0,-dot(d,b)-.9)*3));if(q>best){best=q;by=o.yaw}}o.yaw=by;snap=true}
function setAuto(a){S.auto=a;shotN='';$('auto').setAttribute('aria-pressed',a)}
function setCraft(c,q){S.craft=c;snap=true;for(const k of['cassini','huygens'])$('c-'+k).setAttribute('aria-pressed',c===k);if(!q)setAuto(false)}

let fwdS=null,upS=null,snap=true,lastCap=0;
function rocketAxis(t){const v=rel('cassini','earth',t),s=site(Math.min(t,600));if(t<9)return s.up;
  const w=sub(v.v,t<705?cross(mul(s.spin,7.2921159e-5),v.p):[0,0,0]);return unit(lerp(s.up,unit(w),t<705?sm(9,24,t):1))}
const setMid=t=>t<142?27:t<211?30:t<321?26:t<553?17:t<SEP?8:0;
const camS={};
function place(t,dt){
  const V=CV(t),near=nearest(t),E=at('earth',t),o=ORB[S.view],hu=inHuy(t),TT=hu?at('titan',t):null;let C,look,up=[0,0,1],fov=50,zz;
  const alt=len(sub(V.p,E.p))-6371,early=t<TK0;
  if(S.view==='follow'){
    const mid=early?setMid(t):0,ax=early?rocketAxis(t):null;let P=early?add(V.p,mul(ax,mid/1000)):V.p;
    const rad=hu?unit(sub(V.p,TT.p)):unit(sub(V.p,E.p)),k=hu?1:alt<30000?1-sm(3000,30000,alt):0;up=unit(add(mul(rad,k),mul([0,0,1],1-k)));
    let f;if(early){f=perp(t<60?site(t).east:rel('cassini','earth',t).v,up)}
    else if(hu){const a=axes('titan',t);f=perp(cross(a.z,up),up)}
    else{const vel=perp(sub(V.v,E.v),up),tb=unit(sub(at(near.b,t).p,V.p)),w=sm(.004,.03,near.k);f=unit(lerp(vel,tb,w))}
    if(snap||!fwdS){fwdS=f;upS=up}else{const q=1-Math.exp(-dt*2.5);fwdS=unit(lerp(fwdS,f,q));upS=unit(lerp(upS,up,q))}
    const u=early||hu?perp(fwdS,upS):fwdS;up=early||hu?upS:perp(upS,u);const r=cross(u,up);
    const z=(o.z||(early?(t<142?mix(125,165,sm(0,20,t)):t<553?80:t<SEP?40:26):hu?(TH(t)>2&&TH(t)<K.land-K.t0-30?34:10):16))/1000;
    if(!hu&&t>=K.rel&&t<K.rel+90&&craft(t)==='cassini'){const A=attitude(K.rel);P=add(P,mul(A.x,-(1+.16*(t-K.rel))/1e3))}
    if(hu){const q=TH(t);if(q>2&&z>.016)P=add(P,mul(up,.009*sm(2,7,q)*(1-sm(8840,8868,q))));if(q>8860)P=add(P,mul(up,.0005))}
    const yaw=early?o.yaw+1.3*(1-sm(14,55,t)):o.yaw-1.61,pit=clamp(o.pitch,-1.5,1.5);
    let d=add(mul(add(mul(u,-Math.cos(yaw)),mul(r,Math.sin(yaw))),Math.cos(pit)),mul(up,Math.sin(pit)));
    if(t<8&&t>-1e9){const g=site(t),h=dot(add(sub(P,add(E.p,g.p)),mul(d,z)),g.up);if(h<-.0045)d=add(d,mul(g.up,(-.0045-h)/z))}
    C=add(P,mul(d,z));
    if(hu){const h=len(sub(C,TT.p))-TR;if(h<.0007)C=add(C,mul(up,.0007-h))}
    look=sub(P,C);zz=z;
    if(t<18&&!o.z){const g=site(t),k=1-sm(9,18,t),o0=add(E.p,g.p),h=dot(sub(V.p,o0),g.up),c0=add(o0,add(mul(unit(perp(d,g.up)),.16),mul(g.up,Math.max(0,.004+.09*(pit-.12))))),T0=add(V.p,mul(g.up,Math.max(Math.min(.029-h*.45,.029),-.018)));C=lerp(C,c0,k);look=sub(lerp(P,T0,k),C);zz=.16}
  }else if(S.view==='probe'&&hu&&(S.tgt==='auto'||S.tgt==='titan')){up=unit(sub(V.p,TT.p));const a=axes('titan',t),e=perp(cross(a.z,up),up),n=cross(up,e),p=clamp(o.pitch,-1.45,1.2);C=add(V.p,mul(up,TH(t)>8865?.0002:-.0006));look=add(mul(add(mul(e,Math.cos(o.yaw)),mul(n,Math.sin(o.yaw))),Math.cos(p)),mul(up,Math.sin(p)));fov=o.fov||60
  }else if(S.view==='probe'){
    const b=S.tgt!=='auto'&&at(S.tgt,t)?S.tgt:(near.k>.002?near.b:stagePlanet(t)),s=at(b,t);C=V.p;look=sub(s.p,V.p);
    const an=2*Math.asin(Math.min(1,BODIES[b].r*(b==='saturn'?2.3:1)/Math.max(len(look),BODIES[b].r)))/RAD;fov=o.fov||clamp(an*1.7,.35,70);
    if(b==='saturn'||BODIES[b].of==='saturn')up=axes('saturn',t).z;
    if(early){C=add(V.p,mul(unit(sub(V.p,E.p)),.02));up=perp(rel('cassini','earth',t).v,unit(look))}
  }else if(S.view==='planet'){
    const b=target(t),s=at(b,t),R=BODIES[b].r,dv=len(sub(V.p,s.p));up=axes(b,t).z;if(b==='sun')up=[0,0,1];
    const z=o.z?o.z*R:clamp(dv*2.9,R*(b==='saturn'?5:3.6),R*90);o.now=z/R;
    const f=perp([Math.cos(o.yaw),Math.sin(o.yaw),0],up),r=cross(f,up);
    C=add(s.p,mul(add(mul(f,Math.cos(o.pitch)),mul(up,Math.sin(o.pitch))),z));look=sub(s.p,C)
  }else{const sat=t>207e6&&S.tgt!=='sun',c=sat?at('saturn',t).p:[0,0,0],d=[Math.cos(o.pitch)*Math.cos(o.yaw),Math.cos(o.pitch)*Math.sin(o.yaw),Math.sin(o.pitch)];let q=len(sub(V.p,c));if(sat){const k=t<K.t0?1:.6;q=Math.max(q*k,1.3e6);camS.z=snap||!camS.z||!camS.s?q:mix(camS.z,Math.max(q,1.5e6),1-Math.exp(-dt*.7));q=camS.z}camS.s=sat;
    const z=o.now=o.z||(sat?clamp(q*2.7,3.6e6,2.6e7):clamp(q*2.55,7e8,6e9));C=add(c,mul(d,z));look=mul(d,-1)}
  snap=false;return{C,look:unit(look),up,fov,V,E,near,alt,z:zz,hu}}
const v3=(o,a)=>o.set(a[0],a[1],a[2]), mat=new THREE.Matrix4(), vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3();
// Jupiter turns once in 10 hours: in time-lapse the picture is held to 12 degrees a second, and drifts back to the true meridian once time runs slowly again
const JR={t:0,at:0,off:0,re:true};
function calm(a,t){const n=performance.now(),dr=clamp((n-JR.at)/1000,.001,.1),w=BODIES.jupiter.W[1]/DAY,d=(t-JR.t)*w,cap=12*dr;
  if(JR.re||drag||!S.play&&t!==JR.t){JR.off=0;JR.re=false}else if(t!==JR.t){if(Math.abs(d)>cap)JR.off+=Math.sign(d)*cap-d;else JR.off-=clamp(JR.off,-2*dr,2*dr);JR.off-=360*Math.round(JR.off/360)}
  JR.t=t;JR.at=n;if(!JR.off)return a;const x=turn(a.x,a.z,JR.off*RAD);return{x,y:cross(a.z,x),z:a.z}}
const QE=new THREE.Quaternion(),YU=new THREE.Vector3(0,1,0);
const orient=(o,x,y,z)=>{mat.makeBasis(v3(vx,x),v3(vy,y),v3(vz,z));o.quaternion.setFromRotationMatrix(mat)};
let W=1,H=1,F=null,orbT=1e99,DK=0,OY=0,OX=0,HYP=null;
function draw(dt){
  const t=S.t;F=place(t,dt);const{C,V,E,hu}=F,cr=craft(t),CS=at('cassini',t);
  cam.fov=W<H?clamp(2*Math.atan(Math.tan(F.fov*RAD/2)*Math.min(1.5,H/W))/RAD,.3,100):F.fov;cam.aspect=W/H;OY=S.started?DK/2:0;OX+=((W>900&&!$('assist').hidden?140:0)-OX)*(dt?Math.min(1,dt*3):1);OX||OY?cam.setViewOffset(W,H,OX,OY,W,H):cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.position.set(0,0,0);v3(cam.up,perp(F.up,F.look));cam.lookAt(F.look[0],F.look[1],F.look[2]);cam.updateMatrixWorld();
  const pos=(o,p)=>o.position.set((p[0]-C[0])*U,(p[1]-C[1])*U,(p[2]-C[2])*U);
  const yr=t/(365.25*DAY)+1997.79,TS=at('titan',t),hh=TS?len(sub(C,TS.p))-TR:1e9,deep=hh<156.5;
  for(const b in M){const o=M[b],s=at(b,t),B=BODIES[b],Z=x=>{if(o[x])o[x].visible=!!s&&!deep};o.mesh.visible=!!s&&!deep;Z('air');Z('ring');Z('dust');Z('jet');if(!s||deep)continue;
    let a=axes(b,t);if(b==='hyperion'&&HYP)a=HYP;if(b==='jupiter')a=calm(a,t);const rp=sub(s.p,C),d=len(rp),su=unit(mul(s.p,-1));let k=1;
    if(S.view==='over'&&$('big').checked&&t<207e6){if(B.of)k=1;else k=Math.max(1,d*(.004+.0028*Math.log10(B.r/2000))/B.r)}
    else if(S.view==='over'&&$('big').checked&&B.of==='saturn')k=Math.max(1,d*.0016*(b==='titan'?1.5:1)/B.r);o.k=k;
    if(B.r*k/d<2e-5)o.mesh.visible=false;
    pos(o.mesh,s.p);o.mesh.scale.set(o.ax[0]*U*k,o.ax[1]*U*k,o.ax[2]*U*k);orient(o.mesh,a.x,a.z,mul(a.y,-1));
    const mu=o.m.uniforms;mu.sun.value.set(dot(su,a.x),dot(su,a.z),-dot(su,a.y));if(b==='titan')mu.haze.value=$('ir').checked?0:1;
    if(o.air){const inA=d<B.r*k+B.air[1]*4.6*k,z=(B.r+B.air[1]*4.5)*U*k;pos(o.air,s.p);o.air.scale.set(z,z*(b==='saturn'?B.rp/B.r:1),z);if(b==='saturn')o.air.quaternion.copy(o.mesh.quaternion);const u=o.air.material;u.side=inA?THREE.BackSide:THREE.FrontSide;u.uniforms.c.value.copy(o.air.position);v3(u.uniforms.sun.value,su);u.uniforms.R.value=B.r*U*k;u.uniforms.H.value=B.air[1]*U*k;o.air.visible=B.r*k/d>1e-3&&b!=='saturn';if(b==='titan'){const q=hu?sm(180,900,hh):1;u.uniforms.col.value.set('#a87848').multiplyScalar(q)}}
    if(o.jet){o.jet.visible=B.r/d>.002&&S.view!=='over';pos(o.jet,s.p);o.jet.scale.setScalar(B.r*U);o.jet.quaternion.copy(o.mesh.quaternion);o.jet.material.uniforms.k.value=.36}
    if(o.ring){pos(o.ring,s.p);o.ring.scale.setScalar(U*k);orient(o.ring,a.x,a.y,a.z);pos(o.dust,s.p);o.dust.scale.setScalar(U*k);o.dust.quaternion.copy(o.ring.quaternion);
      const el=dot(su,a.z),sd=el*dot(sub(C,s.p),a.z)>0,ru=o.ring.material.uniforms,fw=Math.pow(clamp(dot(F.look,su),0,1),6);ru.side.value=sd?1:0;ru.dim.value=(sd?1:1+2.6*fw);{const h=Math.abs(dot(sub(C,s.p),a.z)),D=len(sub(C,s.p));o.dust.material.uniforms.k.value=fw*.55*(D>6e5?1:sm(3e3,5e4,h))}o.dust.visible=fw>.01&&k===1;if(mu.season.value>1)mu.ep.value.set(sm(2005,SATT[0][1],yr)||1e-4,sm(2010.8,SATT[1][1]-1,yr));mu.near.value=1-sm(4e4,3.2e5,d-B.r);mu.shine.value=Math.abs(el)*2.2*(1+5*fw)}}
  // sun
  const ds=len(C)||1;sun.visible=!deep;sun.position.set(-C[0]*U,-C[1]*U,-C[2]*U);sun.scale.setScalar(Math.max(696000*U*2/.24,ds*U*.075*Math.tan(cam.fov*RAD/2)/.466*(ds>4e8?.72:1)));
  // sky
  const ca=len(sub(C,E.p))-6371,gu=unit(sub(C,E.p)),su=unit(mul(E.p,-1)),day=sm(-.1,.25,dot(gu,su)),kk=ca<140?Math.exp(-Math.max(0,ca)/13)*day:0;
  const phys=t<7000?1-sm(400,1200,ca):0;const sk=clamp(1-kk*6,0,1)*(1-.45*sm(.2,.6,F.near.k)*(F.near.b!=='sun'&&S.view!=='probe'&&lit(V.p,t)>.5?1:0))*(hu?sm(110,330,hh):1);if(stars){stars.material.uniforms.k.value=sk*(t<142?.55:1);stars.visible=sk>.01;milky.visible=!!milky.userData.ok&&sk>.01;milky.material.uniforms.k.value=sk*(S.view==='over'?.6:1)*sm(2,25,F.fov)*(t<142?.12:1);cons.visible=$('con').checked&&sk>.05;cons.material.uniforms.k.value=sk};
  // light on the spacecraft and rocket
  const ship=S.view==='follow',L1=lit(V.p,t),early=t<TK0,ax=t<SEP+95?rocketAxis(Math.min(t,SEP)):[0,0,0],hq=cr==='huygens';
  {const q=sub(add(V.p,mul(ax,t<TK0?.02:0)),C),mn=early&&L1<.4,sd=mn?unit(sub(at('moon',t).p,V.p)):unit(mul(V.p,-1));lamp.target.position.set(q[0]*U,q[1]*U,q[2]*U);v3(lamp.position,sd).multiplyScalar(4).add(lamp.target.position);lamp.castShadow=ship&&(t<200?day>.05:true);const z=early?.9:.075;if(lamp.shadow.camera.right!==z){Object.assign(lamp.shadow.camera,{left:-z,right:z,top:z,bottom:-z});lamp.shadow.camera.updateProjectionMatrix()}
    const tz=hu?1-sm(120,320,hh):0;lamp.color.set('#fff').lerp(new THREE.Color('#ffc37a'),tz);if(mn)lamp.color.set('#cddcff');lamp.intensity=(mn?1.5:3.4*L1)*(1-.72*tz)*(early?1:1.15);
    const n=sub(sub(V.p,mul(ax,.012)),C);fireL.position.set(n[0]*U,n[1]*U,n[2]*U);fireL.intensity=t>-.2&&t<137?.75*(.92+.08*Math.sin(performance.now()*.06)):0;
    const al=t<=0?0:t<200?altitude(t):99,fk=2.6*(1-sm(.15,1.2,al));flood.visible=flood2.visible=fk>.01;if(fk>.01){const s=site(t);for(const[l,e,nn,uu,i]of[[flood,.55,-1,-.16,1],[flood2,-.9,-.75,-.16,.6]]){const c0=sub(add(add(E.p,s.p),mul(s.up,.027)),C);l.target.position.set(c0[0]*U,c0[1]*U,c0[2]*U);v3(l.position,add(add(mul(s.east,e),mul(s.north,nn)),mul(s.up,uu))).multiplyScalar(1.5).add(l.target.position);l.intensity=fk*i}}
    const sg=F.near.b==='saturn'?sm(.25,.95,F.near.k):0;fill.color.set(hu&&tz>.5?'#e3b987':sg>.05?'#fff0d0':'#eef0ff');fill.intensity=early?.3+.25*kk+.35*(1-L1)*sm(20,100,t):hu?mix(.45,1.25,tz):.22+.75*sg*.8+.45*(1-L1);const env=hu&&tz>.5?ENV2:ENV;if(scene.environment!==env)scene.environment=env;if(env===ENV2){const u=unit(sub(V.p,at('titan',t).p));scene.environmentRotation.setFromQuaternion(QE.setFromUnitVectors(YU,v3(vx,u)))}else scene.environmentRotation.set(0,0,0);scene.environmentIntensity=early?.22:hu?mix(.9,.95,tz):1.6*(.35+.65*Math.max(L1,sg))}
  rocket.visible=t<SEP+90&&ship;const onR=t>=211&&t<SEP;
  if(rocket.visible){const n=perp(site(Math.min(t,600)).north,ax);setRocket(t);pos(rocket,sub(V.p,mul(ax,bottomOf(t)/1e3)));mat.makeBasis(v3(vx,n),v3(vy,ax),v3(vz,cross(n,ax)));rocket.quaternion.setFromRotationMatrix(mat)}
  const near=len(sub(C,CS.p))<5;probe.visible=ship&&near&&(t>=211)&&(cr==='cassini'||t<K.rel+4e4)&&t<K.los+40;
  if(probe.visible&&SHIP){const A=onR?(()=>{const z=mul(ax,-1),x=perp(site(600).north,z);return{x,y:cross(z,x),z}})():attitude(t);pos(probe,onR?add(CS.p,mul(ax,(SY-bottomOf(t))/1e3)):CS.p);orient(probe,A.x,A.y,A.z);SHIP.huygens.visible=t<K.rel;const b=t>SOI[0]&&t<SOI[1];soiF.forEach((f,i)=>{f.visible=b&&!i;f.material.uniforms.f.value=.75+.2*Math.sin(performance.now()*.05)})}
  // Huygens and Titan
  if(TI){TI.p.visible=(hq||(probe.visible&&t>=K.rel&&t<K.rel+4e4))&&t>=K.rel&&S.view==='follow';
    if(TI.p.visible||hu){const q=TH(t);let p=V.p,x,y,z;
      if(q<TA){const s=t-K.rel,A=relA||attitude(K.rel),vv=unit(mul(rel('huygens','titan',Math.max(t,K.t0+TA-1)).v,-1));p=at('huygens',t).p;z=s<4e4?A.x:vv;x=perp([.1,.2,1],z);x=turn(x,z,t%1e5*.785);y=cross(z,x);}
      else{const up=unit(sub(V.p,TS.p)),a=axes('titan',t),ea=perp(cross(a.z,up),up),vv=unit(mul(rel('huygens','titan',t).v,-1)),k=q<0?sm(-60,0,q):1;z=unit(lerp(vv,up,k));x=perp(ea,z);y=cross(z,x);if(q<0){x=turn(x,z,q*.785);y=cross(z,x)}}
      TI.p.visible=TI.p.visible&&len(sub(C,p))<3;pos(TI.p,p);if(q>K.land-K.t0-12)TI.p.position.add(v3(vx,mul(z,.0042*sm(8858,8870,q))));orient(TI.p,x,y,z)}
    const h=hu?hAlt(t):1e9;TI.update(TH(t),h,hu?gload(t):0);
    if(hu&&hh<430){const a=axes('titan',t),la=SITE[0]*RAD,lo=SITE[1]*RAD,n=add(add(mul(a.x,Math.cos(la)*Math.cos(lo)),mul(a.y,Math.cos(la)*Math.sin(lo))),mul(a.z,Math.sin(la))),e=unit(cross(a.z,n)),no=cross(n,e),o=add(TS.p,mul(n,TR)),loc=v=>[dot(v,e),dot(v,no),dot(v,n)],ts=unit(mul(TS.p,-1));
      pos(TI.g,o);orient(TI.g,e,no,n);TI.u.eye.value.set(...mul(loc(sub(C,o)),U));TI.u.h.value=Math.max(.0005,hh);TI.u.sun.value.set(...loc(ts));TI.u.lp.value.set(...mul(loc(sub(V.p,o)),U))}else TI.g.visible=false}
  // ice grains rushing past while Cassini crosses the jets of Enceladus
  {const c=[346674222,569140780].find(c=>Math.abs(t-c)<150),k=c&&ship&&near?1-sm(40,150,Math.abs(t-c)):0;ICE.visible=k>0;if(k){const vv=unit(rel('cassini','enceladus',t).v),x=perp([.3,.2,1],vv);pos(ICE,CS.p);orient(ICE,x,cross(vv,x),vv);ICE.material.uniforms.k.value=k;ICE.material.uniforms.o.value=performance.now()*.00011%1}}
  // the last seconds
  {const l=t-K.los+30,on=l>0&&ship&&cr==="cassini"&&!!glowS;if(glowS)glowS.visible=on;if(on){const vv=unit(rel('cassini','saturn',t).v),i=sm(0,34,l)*(1-sm(75,98,l));pos(glowS,add(V.p,mul(vv,.0012)));glowS.scale.setScalar((.09+.16*i)*(1+.06*Math.sin(performance.now()*.031)));glowS.material.opacity=i;const q=t-K.los;for(const f of DB){const a=q-f.t0;f.g.visible=a>0;if(a>0){const e=V.p,sp=f.s*a*1e-3,p=add(e,add(mul(f.d,sp*1.1),mul(vv,-(.5+.22*a)*a*f.s*1.1e-3)));pos(f.g,p);f.m.rotation.set(a*f.w,a*f.w*.7,0);const fd=1-sm(18,42,a);f.g.children[1].material.opacity=fd;f.tr.material.opacity=.4*fd;f.m.visible=fd>.02;const L=.01*(3+a*1.6);f.tr.scale.y=L;f.tr.quaternion.setFromUnitVectors(vy.set(0,1,0),v3(vx,mul(vv,-1)));f.tr.position.copy(vx.multiplyScalar(L/2))}}}else for(const f of DB)f.g.visible=false}
  base.visible=ca<500&&t<900;let L=null;if(base.visible||phys>0){const s=site(t),o=add(E.p,s.p),loc=v=>[dot(v,s.east),dot(v,s.north),dot(v,s.up)],eye=mul(loc(sub(C,o)),1000);
    if(base.visible){pos(base,o);orient(base,s.east,s.north,s.up);const g=LS.gmat.uniforms;g.sun.value.set(...loc(su));g.eye.value.set(...mul(eye,.01));g.time.value=t;g.day.value=.022+.978*day;const h=loc(sub(V.p,o));g.fire.value.set(h[0]*U,h[1]*U,h[2]*U-.12,t>-.2&&t<137?2.4:0);if(LS.lamps){LS.lamps.material.uniforms.s.value=H;LS.lamps.material.uniforms.k.value=LS.glow.value=1-.96*day}g.lamp.value=1-day}
    const smoke=t>-.25&&t<260&&ca<400,tn=clamp(t,0,137),w=trail(tn),w2=trail(Math.max(0,tn-.5)),dv=sub(w,w2);
    L={t,up:gu,sun:su,h0:Math.max(.002,ca2(C,E,t)),air:phys,day:.035+.965*day,smoke,eyeL:eye,noz:mul(w,1000),slope:tn<3?1:clamp(dv[2]/len(dv),.3,1),basis:[s.east,s.north,s.up]}}
  if(M.earth.air&&phys>0)M.earth.air.visible=phys<1&&M.earth.air.visible;
  // paths
  const inPl=S.view==='planet',ov=S.view==='over',tb=target(t),fr=BODIES[tb].of||tb,sat=t>207e6&&S.tgt!=='sun',sv=(ov&&sat)||(inPl&&fr==='saturn');
  if(Math.abs(t-orbT)>30*DAY){orbT=t;for(const b of['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']){const e=ellipse(b,clamp(t,0,TEND));if(e)line('o_'+b,e,null,BODIES[b].color,.42)}}
  const mb=ov?'saturn':fr;if((inPl||ov&&sat)&&S._mo!==mb+Math.floor(t/DAY/2)){S._mo=mb+Math.floor(t/DAY/2);for(const b in BODIES)if(BODIES[b].of===mb&&b!=='phoebe'){const e=ellipse(b,t);if(e)line('m_'+b,e,null,BODIES[b].color,.3)}}
  for(const id in lines){const l=lines[id],u=l.material.uniforms;let c=null;
    if(id==='sun'){if(ov&&!sat)c=[0,0,0]}
    else if(id==='tour'){if(sv)c=at('saturn',t).p}
    else if(id.startsWith('v_')){const a=id.slice(2);if(inPl&&fr===(AB[a]||a)&&(a==='earth'?t<20*DAY:Math.abs(t-CA[a])<40*DAY))c=at(fr,t).p}
    else if(id.startsWith('o_')){if(ov&&!sat)c=[0,0,0]}
    else if((inPl&&BODIES[id.slice(2)].of===fr||ov&&sat&&BODIES[id.slice(2)].of==='saturn')&&at(id.slice(2),t))c=at(mb,t).p;
    l.visible=!!c&&!deep;if(c){pos(l,c);u.now.value=t}}
  if(L&&phys>0)LS.render(L);else gl.render(scene,cam);overlay(t)}
const gload=t=>{const f=x=>rel('huygens','titan',x),e=.4;if(TH(t)>K.land-K.t0-1)return 0;const a=mul(sub(f(t+e).v,f(t-e).v),500/e);return TH(t)<0?Math.max(0,len(a)/9.80665-1):0};
function ca2(C,E,t){const p=sub(C,E.p),s=axes('earth',t),z=dot(p,s.z),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/6378.137)**2+(Math.sin(l)/6356.752)**2)}
const satAlt=t=>{const p=rel('cassini','saturn',t).p,z=dot(p,POLE),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/60268)**2+(Math.sin(l)/54364)**2)};
// ---- overlay: labels and velocity arrows
const pv=new THREE.Vector3(),lab={};
function project(p){const d=sub(p,F.C);pv.set(d[0],d[1],d[2]).multiplyScalar(1/len(d)).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-1e-4)return null;pv.applyMatrix4(cam.projectionMatrix);return[(pv.x+1)/2*W,(1-pv.y)/2*H]}
function label(id,p,text,color,cls=''){let e=lab[id];if(!p||p[0]<-60||p[0]>W+20||p[1]<0||p[1]>H){if(e)e.hidden=true;return}
  if(!e){e=lab[id]=document.createElement('span');e.style.setProperty('--c',color);e.className=cls;$('labels').append(e)}e.hidden=false;if(e.textContent!==text)e.textContent=text;e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}
function overlay(t){
  const show={},V=F.V,over=S.view==='over',f=H/2/Math.tan(cam.fov*RAD/2),sat=t>207e6&&S.tgt!=='sun',sp=stagePlanet(t),fly=ASSIST.find(a=>Math.abs(t-CA[a])<(a==='ju'?60:3)*DAY),me=craft(t)==='huygens'?'惠更斯號':'卡西尼號';
  const arrB=S.view==='planet'&&fly&&S.tgt!=='sun'?AB[fly]:null,cand=[];if(F.hu&&hAlt(t)<430){for(const k in lab)lab[k].hidden=true;$('over').innerHTML='';$('fov').hidden=true;return}
  for(const b in BODIES){if(b==='sun'){if(over&&!sat)cand.push([b,[0,0,0],1e9]);continue}const s=at(b,t);if(!s)continue;const B=BODIES[b],d=len(sub(s.p,F.C)),px=B.r*(M[b].k||1)/d*f;
    if(over&&!sat&&B.of)continue;if(over&&sat&&B.of!=='saturn'&&b!=='saturn')continue;if(!over&&!B.of&&px<.02&&S.view==='follow'&&b!=='earth'&&b!==sp)continue;if(S.view==='planet'&&!B.of&&b!==target(t)&&b!=='earth')continue;if(B.of){const q=len(sub(s.p,at(B.of,t).p))/d*f;if(q<30||px<.05&&q>9*W)continue}
    if(px>90||F.alt<900)continue;cand.push([b,s.p,px])}
  cand.sort((a,b)=>b[2]-a[2]);const used=[];
  if(S.view!=='probe'&&S.view!=='follow'){const p=project(V.p);if(p){used.push(p);show.vg=1;label('vg',p,me,'#f0603c')}}
  const box=['tele','assist','clock','views'].map(i=>$(i)).filter(e=>!e.hidden).map(e=>e.getBoundingClientRect()),hid=q=>box.some(b=>q[0]>b.left-70&&q[0]<b.right+8&&q[1]>b.top-8&&q[1]<b.bottom+10)||q[1]>H-DK;
  const occ=(p,self)=>{for(const b in M){if(b===self)continue;const s=at(b,t);if(!s)continue;const c=sub(s.p,F.C),d=sub(p,F.C),L=len(d),u=mul(d,1/L),m=dot(c,u);if(m>0&&m<L&&len(sub(c,mul(u,m)))<BODIES[b].r*(M[b].k||1)*.98)return 1}return 0};
  for(const[b,p,px]of cand){const q=project(p);if(!q||hid(q)||(b===arrB)||(S.view==='follow'&&t>TK0&&Math.hypot(q[0]-W/2+OX,q[1]-H/2+OY)<f*.0045/(F.z||.015))||used.some(u=>Math.abs(u[0]-q[0])<78&&Math.abs(u[1]-q[1])<17)||occ(p,b))continue;used.push(q);show[b]=1;label(b,[q[0]+(px>5?px*.72:0),q[1]-(px>5?px*.72:0)],BODIES[b].name.split(' ')[0],BODIES[b].color,px>5?'ring':'')}
  if(cons&&cons.visible)conL.forEach((c,i)=>{const q=project(add(F.C,mul(c.at,1e7)));if(!q||hid(q)||used.some(u=>Math.abs(u[0]-q[0])<80&&Math.abs(u[1]-q[1])<20)||occ(add(F.C,mul(c.at,1e13)),''))return;used.push(q);show['c'+i]=1;label('c'+i,[q[0]-24,q[1]],c.name,'#8fa9d6','con')});
  for(const k in lab)if(!show[k]&&!k.startsWith('a_'))lab[k].hidden=true;
  let svg='';const arrows=[];
  if(arrB){const B=at(arrB,t),k=len(sub(at(target(t),t).p,F.C))*.007;arrows.push(['p',B.p,B.v,k,BODIES[arrB].color,BODIES[arrB].name+' '+num(len(B.v),1)+' km/s'],['v',V.p,V.v,k,'#f0603c','卡西尼 '+num(len(V.v),1)+' km/s'])}
  else if(over&&!sat)arrows.push(['v',V.p,V.v,len(F.C)*.004,'#f0603c','']);
  for(const a of arrows){const q=project(a[1]),e=project(add(a[1],mul(a[2],a[3])));if(!q||!e){a.off=1;continue}const dx=e[0]-q[0],dy=e[1]-q[1],l=Math.hypot(dx,dy)||1,x=dx/l,y=dy/l;
    svg+=`<path d="M${q[0]} ${q[1]}L${e[0]-x*8} ${e[1]-y*8}" stroke="${a[4]}" stroke-width="3"/><path d="M${e[0]} ${e[1]}l${-12*x-5*y} ${-12*y+5*x}l${10*y} ${-10*x}z" fill="${a[4]}"/>`;if(a[5])label('a_'+a[0],e,a[5],a[4],'arr')}
  for(const k of['p','v'])if(lab['a_'+k])lab['a_'+k].hidden=!arrows.some(a=>a[0]===k&&!a.off&&a[5]);
  $('over').innerHTML=svg;
  $('fov').hidden=S.view!=='probe'||cam.fov>30||craft(t)==='huygens';if(!$('fov').hidden)for(const[i,a]of[['wac',3.5],['nac',.35]]){const s=f*2*Math.tan(a*RAD/2),e=$(i);e.style.width=e.style.height=s+'px';e.hidden=s<34||s>Math.min(W,H)}}

// ---- instruments
const PLAY='<svg width="20" height="22" fill="currentColor"><path d="M2 1l17 10L2 21z"/></svg>',PAUSE='<svg width="20" height="22" fill="currentColor"><path d="M2 1h6v20H2zM12 1h6v20h-6z"/></svg>';
let base1={};
function encounter(t){const b=pass(t),t0=CA[b];return{b,t0,on:t>20*DAY&&Math.abs(t-t0)<(b==='ju'?60:12)*DAY}}
function flyby(a){if(base1[a])return base1[a];const t0=CA[a],w=(a==='ju'?80:6)*DAY,g=t=>({V:at('cassini',t).v,P:at(AB[a],t).v}),i=g(t0-w),o=g(t0+w);return base1[a]={i,o,ri:sub(i.V,i.P),ro:sub(o.V,o.P),w:w/DAY}}
function assist(t){const e=encounter(t);$('assist').hidden=!e.on||S.view==='probe'&&!S.auto;if($('assist').hidden)return;const f=flyby(e.b),bn=AB[e.b],n=AN[e.b],P=at(bn,t).v,V=at('cassini',t).v;
  const ex=unit(P),ez=unit(cross(f.ri,f.ro)),nn=Math.abs(dot(ez,ex))>.9?[0,0,1]:ez,ey=unit(cross(nn,ex)),q=v=>[dot(v,ex),dot(v,ey)];
  const pts=[[0,0],q(P),q(f.i.V),q(f.o.V),q(V)],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min(224/(x1-x0||1),150/(y1-y0||1)),X=p=>[(p[0]-(x0+x1)/2)*k+130,95-(p[1]-(y0+y1)/2)*k];
  const ar=(a,b,c,w=3,d='')=>{a=X(a);b=X(b);const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l,y=(b[1]-a[1])/l;return`<path d="M${a}L${b[0]-x*7},${b[1]-y*7}" stroke="${c}" stroke-width="${w}" fill="none" ${d&&'stroke-dasharray="4 4"'}/><path d="M${b}l${-9*x-4*y},${-9*y+4*x}l${8*y},${-8*x}z" fill="${c}"/>`};
  $('asT').textContent=`向${n}借速度`;
  $('asS').innerHTML=ar([0,0],q(f.i.V),'#b3ada1',1.5,1)+ar([0,0],q(P),BODIES[bn].color)+ar(q(P),q(V),'#fff',2)+ar([0,0],q(V),'#f0603c');
  const a=len(f.i.V),b=len(f.o.V);
  $('asP').innerHTML=`<span style="color:${BODIES[bn].color}">${n}公轉 ${num(len(P),1)}</span> 加上 相對${n}的速度 ${num(len(sub(V,P)),1)}，合成<b style="color:#f0603c"> 相對太陽 ${num(len(V),1)} km/s</b>。<br>飛掠前後各 ${f.w} 天相比：相對${n} ${num(len(f.ri),1)} → ${num(len(f.ro),1)}，相對太陽 ${num(a,1)} → <b>${num(b,1)}</b> km/s。`}
function phase(t){if(t<0)return'40 號發射台，倒數 '+Math.ceil(-t)+' 秒';if(t<705)return'升空';if(t<1738)return'地球停泊軌道';if(t<SEP)return'加速離開地球';if(t<20*DAY)return'離開地球';
  if(craft(t)==='huygens'){const q=TH(t);return q<-268?'惠更斯號獨自飛向土衛六':q<0?'衝入土衛六大氣':q<900?'主傘下降':q<8870?'小傘下降':'在土衛六地表'}
  for(const a of ASSIST){const d=t-CA[a];if(Math.abs(d)<(a==='ju'?60:12)*DAY)return`${AN[a]}飛掠，最近點${d<0?'前':'後'} ${span(Math.abs(d))}`}
  if(t<K.ju)return t<K.v1?'飛向金星':t<K.v2?'繞太陽一圈，準備再遇金星':'離開地球，飛向木星';if(t<SOI[0])return'飛向土星';if(t<SOI[1])return'主引擎點火減速，進入土星軌道';
  if(t>K.los)return'訊號中斷';if(t>K.los-91)return'衝入土星大氣';if(t>K.dive1-5*DAY)return'最終任務，鑽進土星與環之間';if(t>391e6)return'夏至任務';if(t>338e6)return'春分任務';return'環繞土星'}
let uiN=0;
function ui(t){const cr=craft(t),V=CV(t),E=rel(cr,'earth',t),n=nearest(t),ea=t<3*DAY,L=[],rr=t>=K.rel-3*DAY&&t<HEND;
  $('craft').hidden=!rr;$('date').textContent=dateText(t)+' UTC';$('phase').textContent=phase(t);
  if(cr==='huygens'){const r=rel('huygens','titan',t),h=hAlt(t),v=TH(t)>=K.land-K.t0?0:len(r.v)-(TH(t)>0?0:0),q=TH(t),dn=q>0&&q<K.land-K.t0?(hAlt(t-.5)-hAlt(t+.5))*1000:0;
    L.push(['離土衛六地面',dist(Math.max(0,h))]);if(q>0)L.push(['下降速度',num(dn,dn<20?1:0)+' 公尺/秒']);else L.push(['相對土衛六速度',num(v,2)+' km/s']);if(q>TA&&q<0)L.push(['減速',num(gload(t),1)+' g']);if(q>0)L.push(['開傘後經過',span(q)]);L.push(['距離卡西尼號',dist(len(sub(at('cassini',t).p,V.p)))])}
  else if(ea){const h=t<=0?0:altitude(t);L.push(['相對地心速度',num(len(E.v),2)+' km/s'],['高度',dist(Math.max(0,h))])}
  else if(t<207e6)L.push(['相對太陽速度',num(len(V.v),2)+' km/s'],['距離地球',dist(len(E.p))],['訊號到地球要',len(E.p)<3e4?'不到 0.1 秒':span(len(E.p)/LIGHT)],['距離太陽',num(len(V.p)/AU,2)+' 天文單位']);
  else{const r=rel('cassini','saturn',t);L.push(['相對土星速度',num(len(r.v),2)+' km/s'],['離土星雲頂',dist(satAlt(t))],['訊號到地球要',span(len(E.p)/LIGHT)])}
  const pl=cr==='cassini'&&n.k>.002&&n.b!=='earth'&&n.b!=='sun'&&n.b!=='saturn'?n.b:null;if(pl){const r=len(rel('cassini',pl,t).p)-BODIES[pl].r;L.push([`離${BODIES[pl].name.split(' ')[0]}表面`,dist(r)])}
  const h=L.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join(''),dl=$('tele').firstElementChild;if(dl.innerHTML!==h)dl.innerHTML=h;
  const lv=show&&show.on,r=lv?effR:rateOf(S.rate),c=!lv&&$('slow').checked?speedCap(t):1e9,e=Math.min(r,c);if(lv)$('rate').value=clamp(Math.log10(Math.max(1,r))/Math.log10(30*DAY)*1000,0,1000);$('rateT').textContent=`1 秒 = ${e<1.4?'1 秒（真實時間）':span(e)}${c<r&&e>=1.4?'，自動放慢中':c<r?'，自動放慢':''}`;
  assist(t);chart(t);photo(t)}
let phCur=null,phOff=null;
function photo(t){const pr=S.view==='probe',b=pr&&craft(t)==='cassini'?target2(t):null;const p=PHOTOS.find(p=>p.at?S.view==='follow'&&t<75:p.craft?craft(t)===p.craft&&t>p.from&&t<p.to:p.from?t>p.from&&t<p.to&&craft(t)==='cassini'&&S.view!=='over':b===p.b&&(!p.in||len(rel('cassini',p.b,t).p)<p.in))||(S.view==='planet'&&S.tgt==='enceladus'&&t>244e6?PHOTOS.find(p=>p.b==='enceladus'):undefined);
  if(p!==phCur){phCur=p;if(p!==phOff)phOff=null;if(p){$('phb').firstElementChild.src=`tex/${p.img}.webp`;$('phb').firstElementChild.alt=p.alt;$('photo').querySelector('figcaption').textContent=p.cap}}$('photo').hidden=!p||p===phOff||!$('assist').hidden}
const target2=t=>{const n=nearest(t);return S.tgt!=='auto'&&at(S.tgt,t)?S.tgt:n.k>.002?n.b:stagePlanet(t)};
function altitude(t){const p=rel('cassini','earth',t).p,s=axes('earth',t),z=dot(p,s.z),r=len(p),l=Math.asin(z/r);return r-1/Math.sqrt((Math.cos(l)/6378.137)**2+(Math.sin(l)/6356.752)**2)}

// speed chart doubles as the time line. R: [key, from, to, kind]
const memoC={},KIND={sun:['相對太陽速度 km/s',t=>len(at('cassini',t).v)],earth:['相對地心速度 km/s',t=>len(rel('cassini','earth',t).v)],saturn:['相對土星速度 km/s',t=>len(rel('cassini','saturn',t).v)],alt:['離土衛六地面高度 公里',t=>Math.max(0,hAlt(t))]};
function rng(t){if(S.range!=='all'){if(t<3000)return['launch',-14,3000,'earth'];if(t<3*DAY)return['leave',0,3*DAY,'earth'];
    if(craft(t)==='huygens'){const q=TH(t);if(q>=-600&&q<60)return['hin',K.t0-600,K.t0+60,'alt'];if(q>=60)return['hdn',K.t0,K.t0+9600,'alt']}
    for(const a of ASSIST){const w=(a==='ju'?40:4)*DAY;if(Math.abs(t-CA[a])<w)return[a,CA[a]-w,CA[a]+w,'sun']}
    if(t>207e6){if(t>K.los-1200)return['end',K.los-1200,TEND,'saturn'];if(t>K.los-1.5*DAY)return['fin',K.los-1.5*DAY,TEND,'saturn'];if(Math.abs(t-K.soi)<.5*DAY)return['soi',K.soi-.5*DAY,K.soi+.5*DAY,'saturn'];const w=80*DAY,i=Math.floor((t-K.soi+20*DAY)/w);return['w'+i,Math.max(207.5e6,K.soi-20*DAY+i*w),Math.min(TEND,K.soi-20*DAY+(i+1)*w),'saturn']}}
  return['all',0,TEND,'sun']}
function curve(R){if(memoC[R[0]])return memoC[R[0]];const n=R[0]==='all'?2600:900,a=[],T0=[],f=KIND[R[3]][1];for(let i=0;i<=n;i++)T0.push(R[1]+(R[2]-R[1])*i/n);if(R[0]==='all')for(const x of ASSIST.map(p=>CA[p]))for(let i=-40;i<=40;i++)T0.push(x+Math.sign(i)*(i/40)**2*5*DAY);T0.sort((a,b)=>a-b);
  for(const t of T0){if(R[0]==='all'&&t<2*DAY)continue;a.push([t,f(t)])}return memoC[R[0]]=a}
const snd=new Sound();let show=null,effR=1;
function hear(t){if(!snd.ctx)return;const near=S.view==='follow',V=CV(t).p,hu=inHuy(t),e=encounter(t),L=near&&t<2700;snd.update({t,play:S.play&&!drag,d:L?len(sub(V,F.C))*1000:1e6,h:t<=0?0:t<3000?altitude(t):1e4,near,titan:hu?hAlt(t):null,q:TH(t),g:hu?gload(t):0,end:t-K.los,rate:show&&show.on?effR:Math.min(rateOf(S.rate),$('slow').checked?speedCap(t):1e9),phase:t<TK0?'launch':e.on||hu||t>SOI[0]-5e4&&t<SOI[1]+2e5||t>K.dive1-DAY?'flyby':'cruise'})}
let drag=null;
function chart(t){const c=$('chart'),pr=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*pr)||c.height!==Math.round(h*pr)){c.width=Math.round(w*pr);c.height=Math.round(h*pr)}
  const g=c.getContext('2d'),R=drag||rng(t),A=curve(R),mx=Math.max(...A.map(a=>a[1])),st=mx<8?2:mx<60?5:mx<300?20:200,top=Math.ceil(mx/st)*st,x0=40,y0=h-20,X=x=>x0+(x-R[1])/(R[2]-R[1])*(w-x0-4),Y=v=>y0-v/top*(y0-24);c._R=R;c._x0=x0;
  g.setTransform(pr,0,0,pr,0,0);g.clearRect(0,0,w,h);g.font='13px "Barlow Semi Condensed","Noto Sans TC",sans-serif';g.fillStyle='#b3ada1';g.textAlign='left';g.fillText(KIND[R[3]][0],0,13);
  g.textAlign='right';g.strokeStyle='#ffffff1f';g.lineWidth=1;for(const v of[0,top/2,top]){g.fillText(num(v,v%1?1:0),x0-6,Y(v)+4);g.beginPath();g.moveTo(x0,Y(v));g.lineTo(w,Y(v));g.stroke()}
  g.textAlign='center';const md=x=>{const d=utc(x);return`${d.getUTCMonth()+1}/${d.getUTCDate()}`},ev=(n,f)=>Array.from({length:n},(_,i)=>{const x=R[1]+(R[2]-R[1])*(i+.5)/n;return[x,f(x)]}),hm=x=>dateText(x,0).split(' ')[1];
  const tk=R[0]==='launch'?[0,600,1200,1800,2400].map(x=>[x,x?x/60+' 分':'升空']):R[0]==='leave'?[0,1,2,3].map(x=>[x*DAY,x?x+' 天':'升空']):R[0]==='all'?Array.from({length:20},(_,i)=>[(Date.UTC(1998+i,0,1)-LIFT)/1000,W<700&&i%3?'':''+(1998+i)]):CA[R[0]]?[-3,-2,-1,0,1,2,3].map(d=>{const u=R[0]==='ju'?10:1;return[CA[R[0]]+d*u*DAY,d?(d>0?'後 ':'前 ')+Math.abs(d*u)+' 天':'最近點']}):R[2]-R[1]<2*DAY?ev(W<700?4:6,hm):ev(W<700?5:8,md);
  for(const[x,s]of tk)if(X(x)>x0+10&&X(x)<w-22)g.fillText(s,X(x),h-4);
  const path=(lim)=>{g.beginPath();let f=1;for(const[x,v]of A){if(x>lim)break;f?g.moveTo(X(x),Y(v)):g.lineTo(X(x),Y(v));f=0}};const thin=R[0]==='all';
  g.lineWidth=thin?1:2;g.strokeStyle='#ffffff59';path(1e99);g.stroke();g.strokeStyle='#f0603c';g.lineWidth=thin?1.2:2.5;path(t);g.stroke();
  for(const e of EV)if(e.t>=R[1]&&e.t<=R[2]&&e.chip){g.fillStyle='#e8cfa0';g.fillRect(X(e.t)-1,y0-5,2,5)}
  const now=KIND[R[3]][1](t),px=clamp(X(t),x0,w-4);g.strokeStyle='#f3efe6';g.lineWidth=1;g.beginPath();g.moveTo(px,18);g.lineTo(px,y0);g.stroke();g.fillStyle='#f3efe6';g.beginPath();g.arc(px,Y(now),4,0,7);g.fill();
  c.setAttribute('aria-valuetext',dateText(t)+' UTC，'+num(now,1))}

// ---- control
const EV=[];
function seek(t,show){JR.re=true;S.t=clamp(t,-14,TEND);snap=true;shotN='';const e=EV.filter(e=>Math.abs(e.t-S.t)<1);if(show&&e[0])say(e[0].text);else $('cap').style.opacity=0;S._e=EV.findIndex(e=>e.t>S.t+1);if(S._e<0)S._e=EV.length}
function say(s){if(show&&show.on)return;$('cap').textContent=s;$('cap').style.opacity=1;lastCap=performance.now()}
function setPlay(p){S.play=p;$('play').innerHTML=p?PAUSE:PLAY;$('play').setAttribute('aria-label',p?'暫停':'播放')}
function setView(v,a){S.view=v;snap=true;document.querySelectorAll('#views button[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
function setRange(r){S.range=r;for(const x of['auto','all'])$('r-'+x).setAttribute('aria-pressed',x===r)}
function size(){W=innerWidth;H=innerHeight;DK=$('deck').offsetHeight;document.documentElement.style.setProperty('--dk',DK+'px');$('cap').style.bottom=DK+14+'px';$('fov').style.bottom=DK+'px';if(W<=600)$('assist').style.bottom=DK+8+'px';gl.setPixelRatio(Math.min(+$('q').value,(devicePixelRatio||1)*1.5));gl.setSize(W,H,false);if(LS){LS.vol={'.75':.34,'1.25':.5,'2':.6}[$('q').value]||.5;LS.size(cv.width,cv.height)}if(stars)stars.material.uniforms.pr.value=gl.getPixelRatio()}
function zoom(k){const o=ORB[S.view];if(S.view==='probe')o.fov=clamp((o.fov||F.fov)*k,.1,100);else if(S.view==='follow')o.z=clamp((o.z||(F.z||.015)*1000)*k,2.4,5000);else if(S.view==='planet')o.z=clamp((o.z||o.now)*k,1.15,4000);else o.z=clamp((o.z||o.now)*k,S.t>207e6?2e5:3e6,2.6e10)}
function leave(){if(show&&show.on){show.stop();S.rate=972;$('rate').value=972;for(const k of['follow','planet','over'])ORB[k].z=null;ORB.probe.fov=null;setAuto(true);S._e=EV.findIndex(e=>e.t>S.t);if(S._e<0)S._e=EV.length;say('已離開轉播，現在由你操作。')}}
function onair(i){begin();if(show.D)show.start(i)}
// the broadcast sets a camera; without one the automatic camera takes over
function showCam(c){JR.re=true;shotN='';S.auto=!c;$('auto').setAttribute('aria-pressed',!c);snap=true;if(!c)return;setCraft(c.craft||'cassini',1);S.tgt=c.tgt||'auto';$('tgt').value=S.tgt;const o=ORB[c.v];if(c.yaw!==undefined)o.yaw=c.yaw;if(c.pitch!==undefined)o.pitch=c.pitch;o.z=c.z||null;if(c.v==='probe')o.fov=c.fov||null;setView(c.v,1);if(c.sunny)sunny(show.time(show.pos));return o}
function jump(e){leave();begin();if(S.play===false&&!S.started)return;setAuto(true);if(e.craft)setCraft(e.craft,1);else setCraft('cassini',1);for(const k of['follow','planet','over'])ORB[k].z=null;ORB.probe.fov=null;seek(e.t-(e.lead||0)*3600,1);auto(S.t,0);if(e.lead<0)say(e.text);else if(e.lead)say(`即將發生：${e.chip}。`)}
function controls(){
  const P0=(()=>{try{return JSON.parse(localStorage.getItem('cassound'))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem('cassound',JSON.stringify({fx:$('sfx').checked,mu:$('mus').checked,vol:+$('vol').value}))}catch(e){}};
  $('sfx').checked=P0.fx??true;$('mus').checked=P0.mu??true;$('vol').value=P0.vol??70;snd.set('fx',$('sfx').checked);snd.set('mu',$('mus').checked);snd.set('vol',$('vol').value/100);
  $('sfx').onchange=e=>{snd.set('fx',e.target.checked);keep()};$('mus').onchange=e=>{snd.set('mu',e.target.checked);keep()};$('vol').oninput=e=>{snd.set('vol',e.target.value/100);keep()};
  addEventListener('pointerdown',e=>{if($('set').open&&!$('set').contains(e.target))$('set').open=false});
  $('views').innerHTML=`<button id="auto" aria-pressed="true">自動運鏡</button>`+VIEWS.map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('')+`<select id="tgt" aria-label="觀看的星球"><option value="auto">自動選星球</option>${TARGETS.map(b=>`<option value="${b}">${BODIES[b].name}</option>`).join('')}</select>`;
  $('views').onclick=e=>{leave();const v=e.target.dataset.v;if(e.target.id==='auto')setAuto(!S.auto);else if(v){setAuto(false);for(const k of['follow','planet','over'])ORB[k].z=null;ORB.probe.fov=null;if(ORB.planet.pitch<0)ORB.planet.pitch=.4;setView(v)}};
  $('tgt').onchange=e=>{const v=e.target.value;leave();setAuto(false);S.tgt=v;$('tgt').value=v;ORB.planet.z=null;ORB.probe.fov=null;if(S.view==='follow'||S.view==='over'&&v!=='sun')setView('planet');snap=true;if(v!=='auto'&&!at(v,S.t))say(`${BODIES[v].name}的資料只涵蓋太空船在附近的時候，先顯示目前的行星。`)};
  $('craft').onclick=e=>{leave();if(e.target.id==='c-huygens'||e.target.id==='c-cassini'){setCraft(e.target.id.slice(2));if(S.view==='planet'||S.view==='over')setView('follow');ORB.follow.z=null}};
  const ch=EV.filter(e=>e.chip);$('jump').innerHTML=ch.map((e,i)=>`<button data-i="${i}">${e.chip}</button>`).join('');$('jump').onclick=e=>{const i=e.target.dataset.i;if(i!==undefined)jump(ch[i])};
  $('play').onclick=()=>{begin();if(S.t>=TEND){setAuto(true);setCraft('cassini',1);seek(-14)}setPlay(!S.play)};$('rate').value=S.rate;$('rate').oninput=e=>{const v=+e.target.value;leave();S.rate=v;$('rate').value=v};$('live').onclick=()=>onair(0);$('go2').onclick=()=>onair(0);$('shx').onclick=()=>leave();$('shch').onchange=e=>show.jump(+e.target.value);$('q').onchange=size;$('range').onclick=e=>{if(e.target.dataset.r)setRange(e.target.dataset.r)};
  $('photo').onclick=e=>{if(e.target.id==='phx'){phOff=phCur;$('photo').hidden=true}else{const b=$('photo').classList.toggle('big');$('phb').setAttribute('aria-expanded',b)}};$('about').onclick=()=>$('src').showModal();$('close').onclick=()=>$('src').close();$('go').onclick=()=>{begin();setPlay(true)};
  const c=$('chart'),to=e=>{const R=drag,r=c.getBoundingClientRect();seek(R[1]+(e.clientX-r.left-c._x0)/(r.width-c._x0-4)*(R[2]-R[1]))};
  c.onpointerdown=e=>{begin();leave();drag=c._R;c.setPointerCapture(e.pointerId);to(e)};c.onpointermove=e=>drag&&to(e);c.onpointerup=c.onpointercancel=()=>drag=null;
  c.onkeydown=e=>{const R=c._R,s=(R[2]-R[1])/100;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.stopPropagation();e.preventDefault();begin();leave();seek(S.t+(e.key==='ArrowRight'?s:-s))}};
  const P=new Map();let pinch=0;
  cv.onpointerdown=e=>{P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom(pinch/d);pinch=d;return}const o=ORB[S.view];if(o.yaw!==undefined){const k=S.view==='probe'?-.5:1;o.yaw-=dx*.006*k;o.pitch=clamp(o.pitch+dy*.005*(S.view==='probe'?.6:1),S.view==='over'?.05:-1.5,1.5)}};
  cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pinch=0};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))};
  addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)||$('src').open)return;if(e.code==='Space'){if(e.target.tagName==='BUTTON')return;e.preventDefault();$('play').click()}else if(e.key>='1'&&e.key<='4'){leave();setAuto(false);setView(VIEWS[e.key-1][0])}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){leave();S.rate=clamp(S.rate+(e.key==='ArrowRight'?25:-25),0,1000);$('rate').value=S.rate}});
  addEventListener('resize',size)}
function begin(){if(S.started)return;S.started=true;$('start').hidden=true;document.body.classList.remove('intro');size();try{snd.start()}catch(e){console.error(e)}}
let last=0,slowT=0;
function frame(now){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(S.play&&S.t>0&&S.t<200&&LS){slowT=dt>.036?slowT+dt:Math.max(0,slowT-dt);if(slowT>1.2&&LS.vol>.2){LS.vol*=.72;LS.size(cv.width,cv.height);slowT=0}}step(dt);requestAnimationFrame(frame)}
function step(dt){
  if(show&&show.on){const p=S.t;S.t=clamp(show.tick(dt,S.play),-100,TEND);if(S.play&&dt){const q=(S.t-p)/dt;if(q>=0&&q<4e7)effR+=(q-effR)*Math.min(1,dt*3)}if(!show.on){$('rate').value=S.rate=972;setAuto(true);S._e=EV.findIndex(e=>e.t>S.t+1);if(S._e<0)S._e=EV.length}}
  else if(S.play&&!drag){for(let i=0;i<12;i++){const r=Math.min(rateOf(S.rate),$('slow').checked?speedCap(S.t):1e9);S.t=Math.min(TEND,S.t+r*dt/12)}
    if(S.auto&&S.craft!=='huygens'&&S.t>K.t0-7200&&S.t<K.t0-300)setCraft('huygens',1);if(S.auto&&S.craft==='huygens'&&TH(S.t)>8870+900)setCraft('cassini',1);
    if(S.t>=TEND){S.t=TEND;setPlay(false);say('任務結束。二十年的飛行留下 45 萬多張照片，也讓我們知道土衛二和土衛六值得再去一趟。')}
    while(S._e>=0&&S._e<EV.length&&EV[S._e].t<=S.t){say(EV[S._e].text);S._e++}}
  if(performance.now()-lastCap>11000&&S.play)$('cap').style.opacity=0;
  auto(S.t,dt);draw(dt);hear(S.t);if(uiN++%4===0)ui(S.t)}

async function getBin(n){total++;const b=await bin(n);tick();return b}
async function get(u,k='json'){total++;const r=await fetch(u);if(!r.ok)throw Error(u);const j=await r[k]();tick();return j}
async function boot(){
  size();$('real').innerHTML=REAL.map(x=>`<li>${x}</li>`).join('');$('sim').innerHTML=SIM.map(x=>`<li>${x}</li>`).join('');
  const[tj,tb,asc,rg,st,co]=await Promise.all([get('data/tracks.json'),getBin('tracks'),get('data/ascent.json'),getBin('rings'),get('data/stars.json'),get('data/constellations.json')]);
  POLE=axes0(BODIES.saturn.pole);
  for(const{k,n,o}of tj){const f=k.split('@')[1];T[k]={t:new Float64Array(tb,o,n),p:new Float64Array(tb,o+n*8,n*3),v:new Float32Array(tb,o+n*32,n*3),mu:MU[f],sat:f==='saturn'}}
  {const n=asc.t.length,p=new Float64Array(n*3),v=new Float64Array(n*3);asc.s.forEach((s,i)=>{p.set(s.slice(0,3),i*3);v.set(s.slice(3),i*3)});T['cassini@ascent']={t:asc.t,p,v}}
  {const k=T['cassini@saturn'],t=K.los,s=state(k,t),r=len(s.p);LOSs={t,p:s.p,v:s.v,a:mul(s.p,-MU.saturn/r**3)};TEND=t+88}
  {const k=T['huygens@saturn'],t=k.t[k.t.length-1],s=state(k,t-.01),c=rel('titan','saturn',t),p=sub(s.p,c.p),v=sub(s.v,c.v),r=len(p),a=axes('titan',t),n=unit(p),la=Math.asin(dot(n,a.z)),lo=Math.atan2(dot(n,a.y),dot(n,a.x)),h0=r-TR;let dl=lo-SITE[1]*RAD;dl-=2*Math.PI*Math.round(dl/2/Math.PI);
    const h=entry(h0,len(v),dot(v,n));HE={h0,h,lag:K.t0+TA-t,E:dl*TR*Math.cos(SITE[0]*RAD),N:(la-SITE[0]*RAD)*TR}}
  ringTex.dispose();ringTex=new THREE.DataTexture(new Uint8Array(rg),rg.byteLength/8,2);ringTex.magFilter=THREE.LinearFilter;ringTex.minFilter=THREE.LinearFilter;ringTex.needsUpdate=true;
  const ca=(b,near,w)=>{let a=near-w,z=near+w;const f=t=>len(rel('cassini',b,t).p);for(let i=0;i<60;i++){const m=a+(z-a)/3,n=z-(z-a)/3;f(m)<f(n)?z=n:a=m}return(a+z)/2};
  for(const p of ASSIST)CA[p]=ca(AB[p],K[p],p==='ju'?DAY:3600);
  for(const e of EVENTS){let t=typeof e.at==='number'?e.at:(Date.parse(e.at)-LIFT)/1000+5,x=e.text;if(e.a){t=ca(e.a,t,e.a==='jupiter'?DAY:900);const d=len(rel('cassini',e.a,t).p),a=e.a==='saturn'?satAlt(t):d-BODIES[e.a].r,f=a<100?a:a>5000?Math.round(a/100)*100:a;x=x.replace('{d}',num(Math.round(d/1e4)/100)+' 百萬').replace('{a}',num(f))}EV.push({...e,t,text:x})}
  EV.sort((a,b)=>a.t-b.t);S._e=0;
  {const t=ca('hyperion',250796503,900)-2400,x=unit(sub(at('cassini',t).p,at('hyperion',t).p)),su=unit(mul(at('hyperion',t).p,-1)),y0=perp(su,x),z=turn(y0,x,1.0);HYP={x,y:cross(z,x),z}}
  for(const b in BODIES)if(b!=='sun')makeBody(b);makeStars(st);makeCons(co);makeRocket();LS=new Launch(gl,scene,base,cam);LS.setTrail(trail);LS.load(tex);
  total++;loadShip().then(s=>{makeShip(s);const hu=s.huygens.clone(true);hu.scale.setScalar(1);TI=new Titan(scene,hu,s.nm,tex)}).catch(e=>console.error(e)).finally(tick);
  const pts=[],tm=[];for(let t=0;t<207.5e6;t+=(t>3*DAY&&Math.abs(t-CA[pass(t)])<20*DAY?.4:2)*DAY){pts.push(at('cassini',t).p);tm.push(t)}line('sun',pts,tm,'#f0603c');
  {const k=T['cassini@saturn'],q=[],w=[];for(let i=0;i<k.t.length-1;i++){const h=k.t[i+1]-k.t[i],n=h>3e4?6:h>4e3?3:2;for(let j=0;j<n;j++){const t=k.t[i]+h*j/n;q.push(state(k,t).p);w.push(t)}}line('tour',q,w,'#f0603c',1,40*DAY)}
  for(const[id,f,b,s]of[['earth','earth','earth',1500],['v1','venus1','venus',900],['v2','venus2','venus',900],['ea','earth2','earth',900],['ju','jupiter','jupiter',20000]]){const q=[],w=[],c=id==='earth'?0:CA[id];for(let i=-420;i<=420;i++){if(id==='earth'&&i<0)continue;const t=id==='earth'?i<140?i*20:2800*Math.pow(1.018,i-140)*1.0:c+Math.sign(i)*(i/420)**2*(id==='ju'?80:16)*DAY;const x=rel('cassini',b,t);q.push(x.p);w.push(t)}line('v_'+id,q,w,'#f0603c')}
  controls();setView('follow');setRange('auto');setPlay(false);setAuto(true);setCraft('cassini',1);size();
  show=new Show({S,snd,setPlay,size,say,snap:()=>{snap=true},cam:showCam});let showReady;const ready=new Promise(r=>{showReady=r});show.load().then(()=>ready).then(()=>{$('go2').disabled=false}).catch(e=>console.error(e));
  const wait=setInterval(()=>{if(done>=total-1){clearInterval(wait);$('load').textContent='準備好了';$('go').disabled=false;showReady()}},150);
  addEventListener('unhandledrejection',e=>console.error(e.reason));
  window.sim={S,JR,ORB,at,axes,rel,step,seek,setView,setPlay,setAuto,setCraft,begin,jump,EV,BODIES,len,CA,K,hAlt,gload,get HE(){return HE},get F(){return F},gl,get LS(){return LS},snd,get TI(){return TI},speedCap,satAlt,show,onair,leave,ui,get auto(){return S.auto}};
  if(!location.hash.includes('test'))requestAnimationFrame(frame);else step(0)}
const axes0=([ra,de])=>{ra*=RAD;de*=RAD;return ecl(Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de))};
boot().catch(e=>{console.error(e);$('load').textContent='載入失敗，請重新整理頁面。'});
