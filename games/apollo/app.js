import * as THREE from './lib/three.module.js';
import {Site,PADS,PADZ} from './launch.js';
import {Vehicles,Glow,TOP,BASE,FULL,LV,LF} from './ship.js';
import {dressLM,dressSuits,pose,visorSky} from './model.js';
import {Moon,RM} from './moon.js';
import {Sound} from './sound.js';
import {Show} from './show.js';
import {FLIGHTS,KIND,REAL,SIM} from './content.js';
const $=i=>document.getElementById(i), U=10, R=6371.0088, RE=6378.137, RP=6356.752, RAD=Math.PI/180, WE=7.292115e-5, MU=398600.44;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- vectors in km, Earth-fixed frame (x to 0 deg, y to 90 deg E, z to the north pole), double precision
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{const l=len(a)||1;return mul(a,1/l)}, lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9?unit(cross(n,[.3,.9,.1])):unit(w)};
const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};

const ll=(la,lo)=>[Math.cos(la*RAD)*Math.cos(lo*RAD),Math.cos(la*RAD)*Math.sin(lo*RAD),Math.sin(la*RAD)];
const num=(x,d=0)=>(Math.abs(x)<.5*10**-d?0:x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}), p2=n=>String(n).padStart(2,'0');
const span=s=>s<60?num(s,s<10&&Math.abs(s-Math.round(s))>.05?1:0)+' 秒':s<3600?num(s/60,1)+' 分鐘':num(s/3600,1)+' 小時';
const clock=t=>{const a=Math.abs(t),h=Math.floor(a/3600),m=Math.floor(a/60)%60,s=Math.floor(t<0?Math.ceil(a)%60:a%60);return(t<0?'T−':'T+')+(h?h+':'+p2(m):m)+':'+p2(s)};
const rz=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]};
const rloc=u=>1/Math.sqrt((u[0]*u[0]+u[1]*u[1])/(RE*RE)+u[2]*u[2]/(RP*RP)); // surface radius along a unit vector
const gdir=(la,lo)=>ll(Math.atan((RP/RE)**2*Math.tan(la*RAD))/RAD,lo);
// ---- where the Earth and the Moon are and how they are turned
let FL=null,D=null,TEND=600,WIN=[],PH=[];const CACHE={};
const era=t=>{const d=(FL.T0+t*1000)/864e5+2440587.5-2451545;return 2*Math.PI*((.779057273264+1.00273781191135448*d)%1)};
function tab(T,t){const n=T.length,h=T[1][0]-T[0][0];let i=clamp(Math.floor((t-T[0][0])/h),0,n-2);const A=T[i],B=T[i+1],H=B[0]-A[0],x=(t-A[0])/H,x2=x*x,x3=x2*x,o=[0,0,0];for(let j=0;j<3;j++)o[j]=A[j+1]*(2*x3-3*x2+1)+H*A[j+4]*(x3-2*x2+x)+B[j+1]*(3*x2-2*x3)+H*B[j+4]*(x3-x2);return o}
const moonP=t=>tab(D.moon,t), moonV=t=>mul(sub(tab(D.moon,t+60),tab(D.moon,t-60)),1/120), sunU=t=>unit(tab(D.sun,t));
const mx_={t:NaN};
function moonX(t){if(mx_.t===t)return mx_.a;const d=(FL.T0+t*1000)/864e5+2440587.5-2451545,T=d/36525,e=[125.045-.0529921*d,250.089-.1059842*d,260.008+13.0120009*d,176.625+13.3407154*d,357.529+.9856003*d,311.589+26.4057084*d,134.963+13.064993*d],s=e.map(x=>Math.sin(x*RAD)),c=e.map(x=>Math.cos(x*RAD));
  const ra=269.9949+.0031*T-3.8787*s[0]-.1204*s[1]+.07*s[2]-.0172*s[3]+.0072*s[5],de=66.5392+.013*T+1.5419*c[0]+.0239*c[1]-.0278*c[2]+.0068*c[3]-.0029*c[5],w=38.3213+13.17635815*d-1.4e-12*d*d+3.561*s[0]+.1208*s[1]-.0642*s[2]+.0158*s[3]+.0252*s[4]-.0066*s[5]-.0047*s[6];
  const z=ll(de,ra),n=[-Math.sin(ra*RAD),Math.cos(ra*RAD),0],m=cross(z,n),x=add(mul(n,Math.cos(w*RAD)),mul(m,Math.sin(w*RAD)));mx_.t=t;return mx_.a=[x,cross(z,x),z]}
const toI=(X,q)=>add(add(mul(X[0],q[0]),mul(X[1],q[1])),mul(X[2],q[2])), toF=(X,p)=>[dot(X[0],p),dot(X[1],p),dot(X[2],p)];

// ---- tracks: Hermite tables in five frames (Earth, Moon, both turning, relative to the command module)
function seg(L,t){let lo=0,hi=L.length-1;while(lo<hi){const m=(lo+hi+1)>>1;L[m].t0<=t?lo=m:hi=m-1}return L[lo]}
const memoP={c:{t:NaN},l:{t:NaN}};
function samp(k,t){const M=memoP[k];if(M.t===t)return M.v;const L=D[k];const s=seg(L,t),d=s.d,n=d.length/7-1;let i=s.i||0;const q=clamp(t,s.t0,s.t1);if(!(d[i*7]<=q&&q<=d[i*7+7])){let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;d[m*7]<=q?lo=m:hi=m}i=s.i=lo}
  const a=i*7,b=a+7,H=d[b]-d[a]||1,x=(q-d[a])/H,x2=x*x,x3=x2*x;let p=[0,0,0],v=[0,0,0];for(let j=1;j<4;j++){const A=d[a+j],B=d[b+j],u=d[a+j+3],w=d[b+j+3];p[j-1]=A+(B-A)*(3*x2-2*x3)+H*(u*(x3-2*x2+x)+w*(x3-x2));v[j-1]=(B-A)/H*(6*x-6*x2)+u*(3*x2-4*x+1)+w*(3*x2-2*x)}
  let vr=v;if(s.f==='F'){const th=era(t);vr=rz(v,th);p=rz(p,th);v=add(vr,[-WE*p[1],WE*p[0],0]);if(k==='c'&&t<FL.eoi)p=add(p,mul(unit(p),PADZ[FL.pad]/1000*(1-sm(10,200,t))))}
  else if(s.f==='M'||s.f==='L'){const m=moonP(t),mv=moonV(t);if(s.f==='L'){const X=moonX(t);vr=toI(X,v);p=toI(X,p);v=add(vr,mul(cross(X[2],p),2.6617e-6))}else vr=v;p=add(p,m);v=add(v,mv)}
  else if(s.f==='R'){const c=samp('c',t),m=c.b==='M'?moonP(t):[0,0,0],u=unit(sub(c.p,m)),w=sub(c.v,c.b==='M'?moonV(t):[0,0,0]),nn=unit(cross(u,w)),al=cross(nn,u);p=add(c.p,add(add(mul(u,p[0]),mul(al,p[1])),mul(nn,p[2])));v=c.v;vr=c.vr}
  const m=moonP(t),dm=len(sub(p,m)),near=dm<66000,b_=near?'M':'E',o=near?sub(p,m):p,u=unit(o);if(s.f==='E'&&near)vr=sub(v,moonV(t));const z0=FL.z0||0;
  const h=near?dm-RM-(dm<RM+150&&FL.td?z0/1000:0):len(p)-rloc(u);M.t=t;return M.v={p,v,vr,b:b_,f:s.f,u,h,o}}
const enuI=(la,lo,t)=>{const u=rz(gdir(la,lo),era(t)),e=unit(cross([0,0,1],u));return{e,n:cross(u,e),u,o:mul(u,rloc(u))}};
const base_=t=>enuI(...PADS[FL.pad],t), sea_=t=>enuI(FL.slat,FL.slon,t);
const site_=t=>{const X=moonX(t),u=toI(X,ll(FL.la,FL.lo_)),e=unit(cross(X[2],u));return{e,n:cross(u,e),u,o:add(moonP(t),mul(u,RM+FL.z0/1000))}};
const loc=(B,p)=>{const d=sub(p,B.o);return[dot(d,B.e),dot(d,B.n),dot(d,B.u)]}, glob=(B,q)=>add(B.o,add(mul(B.e,q[0]),add(mul(B.n,q[1]),mul(B.u,q[2]))));

// ---- attitude. y: nose, z: the side turned to the ground (or the lunar module's front)
const orth=(y,z)=>({y,z:perp(z,y)});
const fr=(k,t)=>{const s=samp(k,t),v=s.b==='M'?sub(s.v,moonV(t)):s.v,h=perp(v,s.u);return{s,v:unit(v),h,n:unit(cross(s.u,h))}}; // n: left of the direction of flight
const burnW=(t,a,b)=>sm(a-900,a-200,t)*(1-sm(b+60,b+900,t));
function csmAx(t){const f=FL;
  if(t<f.eoi+30){const q=fr('c',t),y=unit(lerp(q.s.u,unit(q.s.vr),sm(9,30,t)*(1-.0*t))),yy=unit(lerp(y,q.v,sm(150,400,t))),e=unit(cross([0,0,1],q.s.u)),z=lerp(cross(q.s.u,e),mul(q.s.u,-1),sm(12,60,t));return orth(yy,z)}
  if(f.sms&&t>f.sms){const s=samp('c',t),a=unit(mul(s.vr,-1)),w=sm(f.sms+20,f.sms+300,t)*(1-sm(f.dr-6,f.dr+4,t))+(t<f.dr?0:0);const y0=csmAx(f.sms-.01),flt=t<f.dr?a:s.u;let y=unit(lerp(y0.y,flt,t<f.dr?sm(f.sms+20,f.sms+300,t):1));if(t>f.sp){const k=.05*Math.exp(-(t-f.sp)/30)+.02;y=unit(add(s.u,add(mul(y0.y,k*Math.sin(t*1.7)),mul(y0.z,k*Math.cos(t*1.3)))))}return orth(y,perp(y0.z,y))}
  if(f.un5&&t>f.cs)return orth(fr('c',t).v,mul(fr('c',t).s.u,-1));
  const q=fr('c',t);let y=q.v,z=mul(q.s.u,-1),ph=0;
  if(f.cs&&t>f.cs&&t<(f.ej||f.cs)+1500){const o=csmAx(f.cs-.01);y=o.y;z=o.z;if(f.dk){ph=Math.PI*sm(f.cs+40,f.cs+260,t)}y=turn(y,z,ph)}
  const st=f.cs?(f.ej||f.cs)+1500:1e9,near=q.s.b==='M'&&q.s.h<3000||q.s.b==='E'&&q.s.h<3000;
  if(t>st-1200){const spin=t*.0052,w=sm(st-1200,st,t);let Y=y,Z=z;if(near&&t>st){Y=q.v;Z=mul(q.s.u,-1)}else{const N=[0,-.3978,.9175],X=perp([1,0,0],N);Y=N;Z=turn(X,N,spin);const e=SPW[f.n];if(e&&f.n!==9){const w2=sm(e-900,e-300,t)*(1-sm(e+3200,e+3800,t));if(w2>0)Z=perp(lerp(Z,turn(perp(sunU(t),N),N,.8),w2),N)}}
    y=unit(lerp(y,Y,w));z=perp(lerp(z,Z,w),y);if(near&&t>st){y=Y;z=Z}
    for(const[a,b,who,rt]of f.B){if(who!=='c'&&!(who==='l'&&!f.un))continue;const k=burnW(t,a,b);if(k>0){let d=rt?mul(q.v,-1):q.v;if(who==='l')d=mul(d,-1);y=k>.999?d:unit(add(turn(lerp(y,d,k),z,0),mul(z,.02*k*(1-k))));z=perp(mul(q.s.u,-1),y)}}
    if(f.loi){const k=burnW(t,...f.loi);if(k>0){y=unit(add(lerp(y,mul(q.v,-1),k),mul(q.n,k*(1-k)*2)));z=perp(mul(q.s.u,-1),y)}const j=f.tei?burnW(t,...f.tei):0;if(j>0){y=unit(lerp(y,q.v,j));z=perp(mul(q.s.u,-1),y)}}}
  return orth(y,z)}
function lmAx(t){const f=FL,c=csmAx(t);if(!f.un||t<=f.un||t>=f.dkl)return orth(mul(c.y,-1),c.z);
  if(f.pdi&&t>f.pdi-600&&t<f.lo+0){if(t>=f.td){const S=site_(t),h=mul(S.e,-1);return orth(S.u,h)}const s=samp('l',t),u=s.u,h=t>f.td-60?perp(mul(site_(t).e,-1),u):perp(s.vr,u),K=[[f.pdi-600,90],[f.pdi,88],[f.td-420,70],[f.td-240,56],[f.td-130,24],[f.td-70,9],[f.td-25,3],[f.td,0]];let p=K[K.length-1][1];for(let i=0;i<K.length-1;i++)if(t<=K[i+1][0]){p=mix(K[i][1],K[i+1][1],sm(K[i][0],K[i+1][0],t));break}p*=RAD;return orth(add(mul(u,Math.cos(p)),mul(h,-Math.sin(p))),add(mul(h,Math.cos(p)),mul(u,Math.sin(p))))}
  const q=fr('l',t),asc=f.lo&&t<f.ins+30;if(asc){const s=t-f.lo,p=RAD*(s<10?0:mix(0,54,sm(10,17,s))+34*sm(40,430,s)),S=site_(t),h=s<30?perp(mul(S.e,-1),q.s.u):q.h;return orth(add(mul(q.s.u,Math.cos(p)),mul(h,Math.sin(p))),add(mul(q.s.u,-Math.sin(p)),mul(h,Math.cos(p))))}
  let a=Math.PI*sm(f.dkl-2600,f.dkl-1700,t);if(t<(f.pdi||f.ins0))a=Math.PI;const y=turn(q.v,q.n,-a);return orth(y,perp(mul(q.s.u,-1),y))}

// ---- pieces that fall away on their own
const JET={};
function fallen(id,t0,kick,area){const k=FL.n+id;if(!JET[k]){const s=samp('c',t0),a=csmAx(t0),T=[],y0=[...s.p,...add(s.v,add(mul(a.y,kick[0]/1000),add(mul(a.z,kick[1]/1000),mul(cross(a.y,a.z),kick[2]/1000))))];let y=y0.slice();const dt=1;
    const f=y=>{const p=y.slice(0,3),v=y.slice(3),r=len(p),h=r-rloc(mul(p,1/r)),vr=sub(v,[-WE*p[1],WE*p[0],0]),V=len(vr),d=area*.5*1.2e3*Math.exp(-Math.max(h,0)/7.2)*V;return[...v,...sub(mul(p,-MU/r**3),mul(vr,d))]};
    const hv=.5;for(let i=0;i<900;i++){T.push(y.slice());const p=y.slice(0,3);if(len(p)-rloc(unit(p))<.02&&i>5)break;for(let j=0;j<2;j++){const k1=f(y),k2=f(y.map((q,m)=>q+hv*.5*k1[m]));y=y.map((q,m)=>q+hv*k2[m])}}JET[k]={T,y:a.y,z:a.z}}
  const J=JET[k],a=S.t-t0,i=Math.min(J.T.length-2,Math.floor(a));if(a<0||a>J.T.length-1)return null;const x=a-i,A=J.T[i],B=J.T[i+1],p=lerp(A,B,x);const g=add(mul(sub(B.slice(3),A.slice(3)),-(x-x*x)/2),p);return{p:g,v:lerp(A.slice(3),B.slice(3),x),y:J.y,z:J.z,a}}

// ---- places on the lunar surface: the rover's loop, Surveyor 3, the height of the drawn ground
const sv3=t=>FL.n===12&&FL.eva&&t>=FL.eva[1][0]+0&&t<FL.eva[1][0]+5400;
function rovAt(t){const f=FL,w=f.rover&&f.eva.find(([a,b])=>t>a+5400&&t<b-4500);if(!w||STOP.some(([n,a,b])=>n===f.n&&t>a&&t<b))return null;const q=t*.085;return[-33+21*Math.cos(q),6+15*Math.sin(q)]}
function surfZ(x,y){const p=MN.near.geometry.attributes.position,N=256,u=(x/8+1)/2*N,v=(y/8+1)/2*N,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*(N+1)+i,z=q=>p.getZ(q)/U;return a>b?z(k)+(z(k+1)-z(k))*a+(z(k+N+2)-z(k+1))*b:z(k)+(z(k+N+2)-z(k+N+1))*a+(z(k+N+1)-z(k))*b}

// ---- the whole stage at time t
let memoS={t:NaN};
const topY=()=>(FL.v==='v'?BASE.v:BASE.b)+TOP;
function state(t){if(memoS.t===t)return memoS;const f=FL,c=samp('c',t),ca=csmAx(t),S={};S.t=t;S.c={...c,...ca};const K=sm(f.eoi+60,f.eoi+500,t);S.K=K;
  // origin of the stack (engine end of the first stage) while everything is in one piece
  S.off=(topY()+4)/1000*K;S.free=t>f.cs;S.o=sub(c.p,mul(ca.y,S.free?.004:S.off));
  S.l=null;if(f.lm&&f.n!==5&&t>=f.ej&&t<f.jel+3000){const la=lmAx(t);if(t<=f.un||f.un===undefined||(t>=f.dkl&&t<=f.jel)){S.l={...c,...la,p:add(c.p,mul(ca.y,.01124)),dock:1}}else{const l=samp('l',t);let p=l.p;if(l.f==='R')p=add(p,mul(ca.y,.01124));if(l.f!=='R'&&t<f.un+500&&t>f.un)p=lerp(add(c.p,mul(ca.y,.01124)),p,sm(f.un,f.un+480,t));S.l={...l,...la,p}}}
  return memoS=S}
const tgt=t=>S.tgt==='l'&&state(t).l&&!state(t).l.dock?'l':'c';

// ---- three.js scene. The camera always sits at the origin so metres and hundreds of thousands of km coexist
const cv=$('gl');
// the graphics driver dropped the page (often because another program filled the card): keep the show going and come back at the lightest level
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=1;$('cap').style.opacity=1;$('cap').textContent='顯示卡暫時中斷，正在恢復畫面…';document.body.classList.add('lost')});cv.addEventListener('webglcontextrestored',()=>{lost=0;ups=2;good=0;lvl=LEV.length-1;$('cap').style.opacity=0;document.body.classList.remove('lost');size()});
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,1e-3,3e7), OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const loader=new THREE.TextureLoader(); let done=0,total=1;
const tick=()=>{done++;$('load').textContent=`載入地球、月球和星空 ${Math.min(99,Math.round(done/total*100))}%`};
function tex(n,raw){total++;return new Promise(r=>loader.load(`tex/${n}`,x=>{x.colorSpace=raw?THREE.NoColorSpace:THREE.SRGBColorSpace;x.anisotropy=8;tick();r(x)},undefined,()=>{tick();console.error('tex',n);r(null)}))}
const white=new THREE.DataTexture(new Uint8Array([20,40,80,255]),1,1);white.needsUpdate=true;const grey=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);grey.needsUpdate=true;
const earth=new THREE.Mesh(new THREE.SphereGeometry(1,256,128).rotateX(Math.PI/2),new THREE.ShaderMaterial({uniforms:{day:{value:white},night:{value:white},sun:{value:new THREE.Vector3()},eye:{value:new THREE.Vector3()},hole:{value:new THREE.Vector4(0,0,1,0)},ct:{value:0},cl:{value:1},rim:{value:0}},
  vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
  fragmentShader:LF+`uniform sampler2D day,night;uniform vec3 sun,eye;uniform vec4 hole;uniform float ct,cl,rim;varying vec3 P;
  float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.13+vec3(3.1,1.7,5.3);a*=.52;}return s;}
  void main(){\n#include <logdepthbuf_fragment>\n vec3 n=normalize(P);float lo=atan(n.y,n.x),la=asin(clamp(n.z,-1.,1.));vec2 uv=vec2(fract(lo/6.2831853+.5),la/3.14159265+.5);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 c=textureGrad(day,uv,dx,dy).rgb;float w=smoothstep(.0,.06,c.b-c.r*1.12)*step(c.g,c.b);c=mix(c*1.05,c*vec3(.5,.75,.8)+vec3(.004,.016,.026),w);
    float hd=distance(n,hole.xyz),ho=smoothstep(hole.w*.5,hole.w*2.6,hd);
    vec3 q=n*vec3(1.,1.,1.6);float wp=fb(q*3.1+ct);float cv=fb(q*5.2+wp*1.9+ct*2.);float band=.05*cos(la*6.)+.03;float cd=smoothstep(.57-band,.80,cv+.10*(fb(q*31.+wp*3.)-.5))*cl*ho;
    float l=dot(n,sun),k=smoothstep(-.02,.10,l)*max(l,0.);vec3 V=normalize(eye-n);float g=pow(max(dot(reflect(-V,n),sun),0.),60.)*w*(1.-cd);
    vec3 sl=mix(vec3(1.,.62,.36),vec3(1.12,1.05,.95),smoothstep(0.,.3,l));vec3 o=c*sl*k*2.3+c*vec3(.05,.07,.10)*smoothstep(-.12,.2,l)+sl*g*.55*smoothstep(0.,.1,l);
    o=mix(o,vec3(.92)*(sl*k*1.7+vec3(.05,.07,.1)*smoothstep(-.12,.2,l)),cd*.88);
    if(rim>0.){float f=pow(1.-max(dot(n,V),0.),2.6);o=mix(o,vec3(.30,.52,1.)*(.05+1.15*smoothstep(-.12,.35,l)),rim*(.10+.75*f)*smoothstep(-.2,.15,l));}
    vec3 nt=textureGrad(night,uv,dx,dy).rgb;o+=nt*nt*vec3(1.6,1.15,.7)*smoothstep(.02,-.12,l)*(1.-cd*.7);o+=vec3(.0012,.0018,.0032);gl_FragColor=vec4(o,1.);}`}));
earth.frustumCulled=false;earth.renderOrder=-5;scene.add(earth);
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.18,'#fffdf2');r.addColorStop(.3,'rgba(255,226,170,.35)');r.addColorStop(1,'rgba(255,160,90,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
// stars are fixed in space; the ground turns under them
const EPS=23.4392911*RAD, starM=new THREE.Matrix3(), SV=`uniform mat3 sm;`;
let stars,milky,cons,conL=[];
function bvColor(bv){const T=4600*(1/(.92*bv+1.7)+1/(.92*bv+.62))/100,c=x=>clamp(x,0,255)/255;const r=T<=66?255:329.7*Math.pow(T-60,-.1332),G=T<=66?99.47*Math.log(T)-161.12:288.12*Math.pow(T-60,-.0755),B=T>=66?255:T<=19?0:138.52*Math.log(T-10)-305.04;return[c(r),c(G),c(B)].map(x=>Math.pow(x,1.9))}
function makeStars(L){const n=L.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n);
  L.forEach(([x,y,z,m,bv],i)=>{p.set([x,y,z],i*3);const f=Math.pow(10,-.4*(m-2.6)),k=bvColor(clamp(bv,-.35,1.9)),b=Math.min(1,.10+Math.pow(f,.5)*1.1);c.set(k.map(v=>v*b),i*3);s[i]=clamp(1.5+2.6*Math.pow(f,.34),1.6,10)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('size',new THREE.BufferAttribute(s,1));
  stars=new THREE.Points(g,new THREE.ShaderMaterial({vertexColors:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},pr:{value:1},sm:{value:starM}},vertexShader:SV+`attribute float size;uniform float pr;varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(sm*position),1.);gl_PointSize=size*pr;}`,fragmentShader:`uniform float k;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.2)*smoothstep(1.,.75,r);gl_FragColor=vec4(c*1.25,k*a);${OUT}}`}));
  stars.renderOrder=-9;stars.frustumCulled=false;scene.add(stars);
  milky=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{map:{value:null},k:{value:0},sm:{value:starM}},vertexShader:SV+`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(sm*position),1.);}`,
    fragmentShader:`uniform sampler2D map;uniform float k;varying vec3 d;void main(){vec3 n=normalize(d);const float C=${Math.cos(EPS)},S=${Math.sin(EPS)};vec3 q=vec3(n.x,n.y*C-n.z*S,n.y*S+n.z*C);vec3 c=texture2D(map,vec2(fract(.5-atan(q.y,q.x)/6.2831853),.5+asin(clamp(q.z,-1.,1.))/3.14159265)).rgb;c=max(c-.02,0.)*.62;gl_FragColor=vec4(c*k,1.);${OUT}}`}));
  milky.renderOrder=-10;milky.frustumCulled=false;milky.visible=false;scene.add(milky);
  tex('milkyway.jpg').then(x=>{if(!x)return;x.wrapS=THREE.RepeatWrapping;x.generateMipmaps=false;x.minFilter=THREE.LinearFilter;x.anisotropy=1;x.needsUpdate=true;milky.material.uniforms.map.value=x;milky.userData.ok=1})}
function makeCons(L){const v=[];for(const c of L)for(const l of c.lines)for(let i=1;i<l.length;i++)v.push(...l[i-1],...l[i]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));
  cons=new THREE.LineSegments(g,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},sm:{value:starM}},vertexShader:SV+`void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(sm*position),1.);}`,fragmentShader:`uniform float k;void main(){gl_FragColor=vec4(.30,.42,.62,.55*k);${OUT}}`}));cons.renderOrder=-8;cons.frustumCulled=false;cons.visible=false;scene.add(cons);conL=L}

const MN=new Moon(scene,grey);
const sunS=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:LV+`varying vec2 q;void main(){q=position.xy*2.;vec4 e=modelViewMatrix*vec4(0.,0.,0.,1.);e.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*e;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float k;varying vec2 q;void main(){\n#include <logdepthbuf_fragment>\n float r=length(q)*11.;float d=smoothstep(.56,.46,r)*14.+.30*exp(-r*1.0)+.05*exp(-r*.32);gl_FragColor=vec4(vec3(1.,.97,.9)*d*k*smoothstep(1.,.7,length(q)),1.);}`}));sunS.frustumCulled=false;sunS.renderOrder=-6;scene.add(sunS);
// paths: the flown part bright, the rest faint. One set stays fixed in space, the other goes along with the Moon
const lines={};
function line(id,pts,ts,color){if(lines[id]){scene.remove(lines[id]);lines[id].geometry.dispose();delete lines[id]}if(pts.length<2)return;const n=pts.length,g=new THREE.BufferGeometry(),p=new Float32Array(n*3);pts.forEach((v,i)=>p.set([v[0]*U,v[1]*U,v[2]*U],i*3));g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('t',new THREE.BufferAttribute(Float32Array.from(ts),1));
  const l=new THREE.Line(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},col:{value:new THREE.Color(color)},a:{value:1},tail:{value:1e9}},vertexShader:LV+`attribute float t;varying float T;void main(){T=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float now,a,tail;uniform vec3 col;varying float T;void main(){\n#include <logdepthbuf_fragment>\n float f=T<=now?.25+.75*exp(-max(now-T-tail,0.)/tail):.20;if(T>now&&tail<1e8&&T>now+tail)discard;gl_FragColor=vec4(col*1.3,a*f);}`}));l.frustumCulled=false;l.renderOrder=5;scene.add(l);lines[id]=l}
function paths(){const go=(k,id,col)=>{const E=[],Et=[],M=[],Mt=[];for(const s of D[k]){const n=s.d.length/7;for(let i=0;i<n;i++){const t=s.d[i*7],q=samp(k,t);if(s.f==='R'||s.f==='F'&&t>1e4&&t<FL.ei-1)continue;const m=q.b==='M';if(m){M.push(q.o);Mt.push(t)}if(!m||FL.n===13||(FL.loi&&(t<FL.loi[0]+60||t>FL.tei[0]))){E.push(q.p);Et.push(t)}}}
    line(id+'E',E,Et,col);line(id+'M',M,Mt,col)};go('c','c','#f0a85c');if(D.l.length&&FL.n!==9)go('l','l','#7fc4ff');else{for(const x of['lE','lM'])if(lines[x]){scene.remove(lines[x]);delete lines[x]}}
  // the Moon's own path during the flight
  const P=[],T=[];if(FL.tli&&FL.n!==4)for(let t=-86400*2;t<TEND+86400*2;t+=7200){P.push(moonP(t));T.push(t)}line('moon',P,T,'#8a93a3')}

const lamp=new THREE.DirectionalLight('#fff',3.2),fill=new THREE.AmbientLight('#eef0ff',.3),fireL=new THREE.PointLight('#ffa04a',0,0,2);scene.add(lamp,lamp.target,fill,fireL);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0006;lamp.shadow.normalBias=.003;Object.assign(lamp.shadow.camera,{left:-1.3,right:1.3,top:1.3,bottom:-1.3,near:.1,far:10});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;
const envs=['earth','moon'].map(n=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),k=x.createLinearGradient(0,0,0,128);if(n==='earth'){k.addColorStop(0,'#3d6fb4');k.addColorStop(.40,'#a9c4dc');k.addColorStop(.5,'#efeadc');k.addColorStop(.52,'#7d806a');k.addColorStop(1,'#54564a')}else{k.addColorStop(0,'#050507');k.addColorStop(.49,'#08080a');k.addColorStop(.52,'#8b877f');k.addColorStop(1,'#6d6963')}x.fillStyle=k;x.fillRect(0,0,256,128);const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl),r=p.fromEquirectangular(t).texture;p.dispose();return r});scene.environment=envs[0];
const base=new THREE.Group();scene.add(base);
const LS=new Site(gl,scene,base,cam), VE=new Vehicles(scene), pl1=new Glow(scene,0), pl2=new Glow(scene,0), hot=new Glow(scene,1);
hot.u.ca.value.set(1,.62,.36);hot.u.cb.value.set(1,.34,.22);
const puffT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<46;i++){const a=R()*6.3,l=R()*34,x=64+Math.cos(a)*l,y=64+Math.sin(a)*l,q=8+R()*20,k=g.createRadialGradient(x,y,0,x,y,q);k.addColorStop(0,'rgba(255,255,255,.17)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)}return new THREE.CanvasTexture(c)})();

// soft points: vapour at the pad, separation flashes, escape-tower exhaust, the gas that left Apollo 13
class Puff{constructor(n){this.n=n;const g=new THREE.BufferGeometry(),h=new Float32Array(n*4);for(let i=0;i<h.length;i++)h[i]=Math.abs(Math.sin(i*127.1+3.3)*43758.5453)%1;g.setAttribute('h',new THREE.BufferAttribute(h,4));g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
    this.u={map:{value:puffT},t:{value:0},life:{value:1},burst:{value:0},o:{value:new THREE.Vector3()},line:{value:new THREE.Vector3()},dir:{value:new THREE.Vector3()},wind:{value:new THREE.Vector3()},spread:{value:1},sz:{value:new THREE.Vector2(.02,.02)},px:{value:800},col:{value:new THREE.Color()},k:{value:1},hot:{value:0}};
    this.p=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:LV+`attribute vec4 h;uniform vec3 o,line,dir,wind;uniform vec2 sz;uniform float t,life,burst,spread,px;varying float A,H;varying vec2 R;void main(){float L=life*(.6+.4*h.y),a=burst>.5?t*(.35+.65*h.x):mod(t+h.x*L,L),u=clamp(a/L,0.,1.);float z=2.*h.z-1.,f=6.2832*h.w,q=sqrt(1.-z*z);vec3 rd=vec3(q*cos(f),q*sin(f),z);vec3 p=o+line*floor(h.w*5.)/4.+(dir+rd*spread*length(dir))*a+wind*a*a*.5+rd*sz.x*.5;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(px*(sz.x+sz.y*a)/max(-e.z,.001),500.);A=smoothstep(0.,.06,u)*pow(1.-u,1.5);H=1.-u;float r=h.x*6.28+a*.25;R=vec2(cos(r),sin(r));\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D map;uniform float k,hot;uniform vec3 col;varying float A,H;varying vec2 R;void main(){\n#include <logdepthbuf_fragment>\n vec2 q=gl_PointCoord-.5;q=vec2(q.x*R.x-q.y*R.y,q.x*R.y+q.y*R.x);if(dot(q,q)>.25)discard;float a=texture2D(map,q+.5).a*A*k;gl_FragColor=vec4(col*(.85+.3*(.5-gl_PointCoord.y))+hot*vec3(3.,1.5,.5)*H*H,a);}`}));this.p.frustumCulled=false;this.p.renderOrder=3;this.p.visible=false;scene.add(this.p)}}
const vent=new Puff(260), puf=new Puff(420), NI=420, ice=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#f2f7fb',roughness:.4}),NI);ice.frustumCulled=false;scene.add(ice);const IH=Array.from({length:NI*5},(_,i)=>Math.abs(Math.sin(i*78.233+1.7)*43758.5453)%1);
const bolt=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:new THREE.Color(9,9,12)}));bolt.frustumCulled=false;bolt.visible=false;scene.add(bolt);
const HAM=602520,YOUNG=433541,ERISE=272990,SURV=[.115,-.115],SPW={9:262742,15:871032,16:787186,17:917680},STOP=[[16,433200,433900],[17,512900,514200],[15,602000,603500],[17,604000,606000]];
const SVY=new THREE.Group();{const M=(c,m=.3,r=.6)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r}),W=M('#cfc9b8'),A=M('#a9a69c',.6,.4),K=M('#2a3038',.2,.4),k=.01,rod=(a,b,r,m)=>{const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=new THREE.Mesh(new THREE.CylinderGeometry(r*k,r*k,d.length()*k,8),m);o.position.copy(p).add(q).multiplyScalar(.5*k);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());SVY.add(o)},box=(w,h,d,x,y,z,m,rx=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w*k,h*k,d*k),m);o.position.set(x*k,y*k,z*k);o.rotation.x=rx;SVY.add(o)};
  const V=[0,1,2].map(i=>{const a=i*2.094+.5;return[Math.cos(a),Math.sin(a)]});V.forEach(([c,s],i)=>{const[d,e]=V[(i+1)%3];rod([c*.75,.9,s*.75],[d*.75,.9,e*.75],.03,A);rod([c*.75,.9,s*.75],[c*2.0,.12,s*2.0],.035,A);rod([c*.45,1.5,s*.45],[c*2.0,.12,s*2.0],.025,A);rod([c*.75,.9,s*.75],[0,1.75,0],.025,A);const f=new THREE.Mesh(new THREE.CylinderGeometry(.13*k,.17*k,.12*k,16),W);f.position.set(c*2*k,.06*k,s*2*k);SVY.add(f)});
  rod([0,.7,0],[0,3.05,0],.035,A);box(1.05,.04,1.05,.32,3.0,0,K,.5);box(.95,.05,.95,-.75,2.8,0,W,.3);box(.45,.55,.35,.45,1.0,.3,W);box(.4,.5,.4,-.4,1.05,.3,W);box(.28,.45,.28,.25,1.55,-.35,A);const b=new THREE.Mesh(new THREE.SphereGeometry(.42*k,20,14),A);b.position.y=.75*k;SVY.add(b)}SVY.traverse(o=>{o.castShadow=o.receiveShadow=true});SVY.visible=false;scene.add(SVY);
const HF=[new THREE.Group(),new THREE.Mesh(new THREE.PlaneGeometry(.0009,.0032).rotateX(-1.2),new THREE.MeshStandardMaterial({color:'#f1ede2',side:THREE.DoubleSide,emissive:'#555'}))];{const m=new THREE.MeshStandardMaterial({color:'#9aa0a4',metalness:.6,roughness:.4});HF[0].add(new THREE.Mesh(new THREE.BoxGeometry(.0040,.0003,.0003),m));const h=new THREE.Mesh(new THREE.BoxGeometry(.0006,.0005,.0015),m);h.position.x=.0019;HF[0].add(h)}HF.forEach(o=>{o.visible=false;o.traverse(q=>q.castShadow=true);scene.add(o)});

// ---- state and cameras
const S={t:-12,play:false,view:'tower',tgt:'c',rate:0,started:false,range:'auto',q:'h'};
const ORB={follow:{yaw:2.25,pitch:.10,z:null},tower:{fov:null,yaw:0,pitch:0},board:{yaw:0,pitch:0},earth:{yaw:.5,pitch:.55,z:null}};
const VIEWS=[['follow','跟隨'],['tower','地面鏡頭'],['board','船上鏡頭'],['earth','全圖']];
const rateOf=v=>Math.pow(10,v/1000*5);
let ez=null,snap=true,fwdS=null,upS=null,lastCap=0;
// what is left of the vehicle: [bottom, top] in metres above the stack origin
function extent(t){const f=FL,v=f.v==='v',st=f.st,top=topY(),cap=t<(st[4]||f.nose||1e9)?FULL[f.v]:top+8.2,b=t<st[2]+.01?0:v&&t<st[5]+.6?46:v?BASE.v+3:BASE.b+3;return[b,cap]}
function focus(t,k){const X=state(t),f=FL;if(k==='l'){const l=X.l;return{P:add(l.p,mul(l.y,t>(f.stg||f.lo||1e9)?.005:.0035)),full:t>(f.stg||f.lo||1e9)?6:8.5,near:1}}
  if(!X.free){const[a,b]=extent(t),K=X.K;return{P:add(X.o,mul(X.c.y,mix((a+b)/2,topY()-6,K)/1000)),full:mix(b-a,44,K)}}
  if(f.n===5)return{P:add(X.c.p,mul(X.c.y,.0035)),full:9};
  if(f.sms&&t>f.sms+2){const ch=t>f.dr&&t<f.sp?1:0;return{P:add(X.c.p,mul(X.c.y,ch?(t<f.mn?.012:.026):.002)),full:ch?(t<f.mn?34:62):6}}
  const dl=X.l&&X.l.dock||f.ej&&t>f.cs&&t<f.ej;return{P:add(X.c.p,mul(X.c.y,dl?.0045:0)),full:dl?20:12}}
function groundOf(t,k){const f=FL,X=state(t),s=k==='l'?X.l:X.c;if(t<900){const B=base_(t),lc=PADZ[f.pad]>20,q=lc?[.50,-.33,.016]:[.27,-.20,.007],C=glob(B,q),r=len(sub(s.p,C));return r<620&&dot(unit(sub(s.p,C)),B.u)>-.01?{B,C,r,pad:1}:null}
  if(k==='l'&&f.td&&t>f.pdi+240&&t<f.lo+400){const B=site_(t),C=glob(B,[-.013,-.021,.0017]),r=len(sub(s.p,C));return r<90?{B,C,r,moon:1}:null}
  if(f.sp&&t>f.dr-60&&k==='c'){const B=sea_(t),C=glob(B,[.42,-.34,.011]),r=len(sub(s.p,C));return{B,C,r}}return null}
function place(t,dt){const k=tgt(t),X=state(t),s=k==='l'?X.l:X.c,o=ORB[S.view],fo=focus(t,k),f=FL;if(snap||!ez||ez.k!==k||dt>2)ez={k,f:fo.full,d:[0,0,0],P:fo.P,y:s.y};else{const q=1-Math.exp(-dt*1.3);ez.f+=(fo.full-ez.f)*q}const full=ez.f;
  // the focus slides when a stage drops off; keep the slide in body coordinates
  {const rel=sub(fo.P,s.p),a=[dot(rel,s.y),dot(rel,s.z)];if(snap||!ez.a||ez.ak!==k)ez.a=a;else{const q=1-Math.exp(-dt*1.3);ez.a=ez.a.map((v,i)=>v+(a[i]-v)*q)}ez.ak=k;fo.P=add(s.p,add(mul(s.y,ez.a[0]),mul(s.z,ez.a[1])))}
  let P=fo.P,C,look,up=s.u,fov=46,z=.3,mode=S.view;if(dt>2)snap=true;
  if(mode==='tower'){const G=groundOf(t,k);if(!G)mode='follow';else{C=G.C;const a=G.moon?(t<f.td-8||t>f.lo+4?(t>f.lo?mix(58,clamp(2*Math.atan((14+22*Math.exp(-(t-f.lo)/9))/1000/G.r)/RAD,2.2,62),sm(7,10,t-f.lo)):clamp(2*Math.atan(24/1000/G.r)/RAD,2.2,52)):50+0):clamp(2*Math.atan(full/1000*(G.pad?mix(1.28,1.8,sm(3,14,t)):1.7)/G.r)/RAD,.3,46);fov=o.fov?clamp(o.fov,.2,75):a;if(G.moon&&sv3(t)){C=glob(G.B,[.1235,-.1262,surfZ(.1235,-.1262)+.0019]);P=glob(G.B,[SURV[0]-.001,SURV[1]+.001,surfZ(...SURV)+.0016]);G.r=.0165}const rv=G.moon&&rovAt(t);if(rv){P=glob(G.B,[rv[0]/1000,rv[1]/1000,.0012]);if(!o.fov)fov=38}if(G.moon&&sv3(t)&&!o.fov)fov=44;const hm=f.n===15&&Math.abs(t-HAM)<40;if(hm&&!o.fov)fov=9;const low=hm?glob(G.B,[-.0053,-.0063,.0010]):rv||G.moon&&sv3(t)?P:G.moon&&t>f.td-3&&t<f.lo?glob(G.B,[-.0015,-.0015,.0024]):P;look=sub(G.moon&&t>f.lo?lerp(glob(G.B,[0,0,.0032]),P,mix(.12,clamp((t-f.lo)*.06+.40,.4,1),sm(4.5,11,t-f.lo))):low,C);up=G.B.u;look=turn(look,up,-o.yaw);look=turn(look,unit(cross(look,up)),o.pitch);z=G.r}}
  if(mode==='board'&&k==='c'&&f.sp&&t>f.dr)mode='follow';
  if(mode==='follow'){const O=ORB.follow,B=t<900?base_(t):null;let fw=t<60?B.e:s.b==='M'&&s.h<.6?mul(site_(t).e,-1):f.sp&&t>f.mn-40?sea_(t).e:s.b==='M'?sub(s.v,moonV(t)):s.vr;fw=perp(fw,up);
    if(snap||!fwdS){fwdS=fw;upS=up}else{const q=1-Math.exp(-dt*1.6);fwdS=unit(lerp(fwdS,fw,q));upS=unit(lerp(upS,up,q))}const u=perp(fwdS,upS),r=cross(u,upS);if(O.sy){O.sy=0;if(t>600){const q=sunU(t),a=dot(q,u),b=dot(q,r);let w=Math.atan2(b,-a);const wr=x=>Math.atan2(Math.sin(x),Math.cos(x)),c=[w+.85,w-.85].map(wr);O.yaw=Math.abs(wr(c[0]-2.25))<Math.abs(wr(c[1]-2.25))?c[0]:c[1];if(Math.hypot(a,b)<.25)O.yaw=2.25;O.pitch=.1;const aim=(d,p)=>{O.yaw=Math.atan2(dot(d,r),-dot(d,u));O.pitch=p??Math.asin(clamp(dot(unit(d),upS),-1,1))},e=SPW[f.n];if(e&&t>e-60&&t<e+3000)aim(f.n===9?add(s.z,mul(cross(s.y,s.z),.9)):add(s.z,mul(cross(s.y,s.z),.45)),f.n===9?.15:undefined);if(f.n===17&&t>18300&&t<30000)O.pitch=1.12;if(f.n===13&&t>f.smj&&t<f.jel-600)aim(add(csmAx(f.smj).z,mul(cross(csmAx(f.smj).y,csmAx(f.smj).z),.5)))}}up=upS;const mul0=full>60?mix(2.0,1.75,sm(0,60,t)):full>30?1.9:2.3;z=(O.z||full*mul0)/1000;const yaw=O.yaw,pit=clamp(O.pitch,-1.5,1.5);
    const d=add(mul(add(mul(u,-Math.cos(yaw)),mul(r,Math.sin(yaw))),Math.cos(pit)),mul(up,Math.sin(pit)));C=add(P,mul(d,z));const o2=s.b==='M'?moonP(t):[0,0,0],cu=unit(sub(C,o2)),h=len(sub(C,o2))-(s.b==='M'?RM+(f.td?f.z0/1000:0):rloc(cu));if(h<.0025&&h>-60&&s.h<200)C=add(C,mul(cu,.0025-h));look=sub(P,C)}
  else if(mode==='board'){const O=ORB.board,x=cross(s.y,s.z);if(k==='l'){const fwd=t>f.td-240&&t<f.lo?sm(f.td-240,f.td-100,t):t<f.pdi&&t>f.un?.7:.55,down=t>=f.td&&t<f.lo?.22:.62;C=add(s.p,add(mul(s.y,.0059),mul(s.z,.0032)));look=unit(add(mul(s.z,mix(.9,1,fwd)),mul(s.y,-down)));up=s.y;fov=70;if(f.lo&&t>=f.lo&&t<f.dkl-3000){look=unit(add(mul(s.z,.42),mul(s.y,-1)));up=s.z}else if(f.lo&&t>=f.dkl-3000){look=add(mul(s.y,1),mul(s.z,.15));C=add(s.p,add(mul(s.y,.0078),mul(s.z,.0012)));up=s.z}}
    else if(!X.free){const st=f.st,v=f.v==='v';let y=v?topY()-6:40,ra=t<st[2]&&v?5.03:3.3,dn=1;if(v&&t<st[5]){y=62;ra=5.03}else if(t<st[6]+100)y=v?BASE.v+15.5:BASE.b+15.5;const sd=unit(add(mul(x,.8),mul(s.z,-.6)));C=add(X.o,mul(add(mul(s.y,y),mul(sd,ra+1.5)),.001));look=add(mul(s.y,-1),mul(sd,.10));up=sd;fov=76}
    else{const dl=X.l&&X.l.dock||f.ej&&t<f.ej&&t>f.cs,out=dl?.0:0;C=add(s.p,add(mul(s.y,.0012),mul(s.z,-.0034)));look=add(mul(s.y,1),mul(s.z,.05));if(s.b==='M'&&!(f.un&&t>f.dkl-3600&&t<f.jel)&&!(X.l&&X.l.dock)){look=add(mul(s.y,1),mul(s.z,.14));C=add(s.p,add(mul(s.y,-.0034),mul(s.z,-.0046)))}up=mul(s.z,-1);if(t>(f.sms||1e9)){C=add(s.p,add(mul(s.y,.0052),mul(s.z,-.0030)));look=add(mul(s.y,1),mul(s.z,-.15))}fov=66}
    if(f.n===8&&Math.abs(t-ERISE)<420){look=unit(lerp(mul(s.p,-1/len(s.p)),mul(s.u,-1),.10));C=add(s.p,mul(s.y,.0052));up=s.u;fov=24}look=turn(look,up,-O.yaw);look=turn(look,unit(cross(look,up)),O.pitch);z=.03}
  else if(mode==='earth'){const m=moonP(t),nearM=s.b==='M'&&s.h<9000,nearE=s.b==='E'&&len(s.p)<60000;let ctr=nearM?m:nearE?[0,0,0]:mul(m,.5),zz=o.z||(nearM?RM*4.4:nearE?Math.max(R*3.3,len(s.p)*1.0+Math.max(...[0,FL.apo||0])*1.6):len(m)*1.5);const N=nearM?moonX(t)[2]:nearE?[0,0,1]:unit(cross(m,moonV(t)));const a=nearM?perp(s.o,N):nearE?perp(s.p,N):unit(m);let d=nearM||nearE?turn(a,N,o.yaw+(nearE&&len(s.p)>12000?.9:0)):turn(a,N,Math.PI/2+o.yaw-.5);d=turn(d,unit(cross(N,d)),-o.pitch-(nearM||nearE?0:.35));z=zz*(W<H&&!o.z?1.6:1);C=add(ctr,mul(d,z));look=mul(d,-1);up=N;fov=40;P=ctr}
  snap=false;return{C,look:unit(look),up,fov,z,mode,P,k,s,X,full}}

const v3=(o,a)=>o.set(a[0],a[1],a[2]), mat=new THREE.Matrix4(), vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),w3=new THREE.Vector3(),u3=new THREE.Vector3();
const orient=(q,x,y,z)=>{mat.makeBasis(v3(vx,x),v3(vy,y),v3(vz,z));return q.setFromRotationMatrix(mat)};
let CL=[];
function clouds(){const L=[],v=FL.v==='v';L.push({t0:-6.5,t1:85,f:a=>{const g=1-Math.exp(-a*.085),k=sm(0,4,a);return{R:14+(v?350:210)*g*k,H:8+(v?128:80)*(1-Math.exp(-a*.11))*k,k:(1-sm(42,84,a))*k,col:[.93,.92,.90]}}});return L}
let W=1,H=1,F=null,DK=0,OY=0,CH=0;
// engines alight now: [plume anchor, axis, count, kind]
const ENG={f1:{r:5.4,rr:4.62,cn:[1,4],oo:.785,jw:1.7,len:[235,560],vac:0},h1:{r:3.0,rr:2.4,cn:[1,4],oo:.785,jw:.8,len:[95,300]},j5:{r:3.4,rr:2.65,cn:[1,4],oo:.785,jw:1,len:[60,75]},j1:{r:1.0,rr:0,cn:[1,0],oo:0,jw:1,len:[36,46]},sps:{r:.9,rr:0,cn:[1,0],oo:0,jw:.9,len:[14,17]},dps:{r:.7,rr:0,cn:[1,0],oo:0,jw:.7,len:[9,12]},aps:{r:.38,rr:0,cn:[1,0],oo:0,jw:.4,len:[7,8]},les:{r:.7,rr:0,cn:[1,0],oo:0,jw:.6,len:[18,24]}};
const burning=(t,L)=>L.some(([a,b])=>t>=a&&t<b);
function engines(t){const f=FL,st=f.st,v=f.v==='v',o={};if(t>-8.9&&t<st[1])o.s1=v?(t<st[0]?(t<0?Math.round(clamp((t+8.9)/2*5,1,5)):5):4):(t<st[0]?(t<-3?0:8):4);if(v){const i=st[2]+1.7;if(t>i&&t<st[5]){let n=5;if(f.n===6)n=t<412.92?5:t<414.18?4:3;else if(f.n===13)n=t<330.64?5:4;else if([10,11,12,14,16,17].includes(f.n)&&t>(f.n===11?460.6:461.5))n=4;o.s2=n}if(t>st[5]+4&&t<st[6])o.s3=1}else if(t>st[2]+1.4&&t<st[6])o.s3=1;
  if(f.tli&&t>f.tli[0]&&t<f.tli[1])o.s3=1;for(const w of['loi','tei'])if(f[w]&&t>f[w][0]&&t<f[w][1])o.sps=1;for(const[a,b,k]of f.B)if(t>=a&&t<b){if(k==='c')o.sps=1;else if(t>(f.stg||f.lo||1e9))o.aps=1;else o.dps=1}
  if(f.pdi){if(t>f.pdi&&t<f.td-.8)o.dps=1;if(t>=f.lo&&t<f.ins)o.aps=1}if(st[4]&&t>st[4]&&t<st[4]+4)o.les=1;return o}
function draw(dt){
  const t=S.t,f=FL;F=place(t,dt);const{C,X,k,s}=F,now=performance.now()/1000,su=sunU(t),th=era(t),onM=s.b==='M',mc=moonP(t);
  cam.fov=W<H?clamp(2*Math.atan(Math.tan(F.fov*RAD/2)*Math.min(1.45,H/W))/RAD,.2,100):F.fov;cam.aspect=W/H;OY=S.started?(DK+CH-(W<600?90:60))/2:0;OY>0?cam.setViewOffset(W,H,0,OY,W,H):cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.position.set(0,0,0);v3(cam.up,perp(F.up,F.look));cam.lookAt(F.look[0],F.look[1],F.look[2]);cam.updateMatrixWorld();
  const pos=(o,p)=>o.set((p[0]-C[0])*U,(p[1]-C[1])*U,(p[2]-C[2])*U),gu=unit(C),ca=len(C)-rloc(gu),far=F.mode==='earth',airOn=ca<45000&&!onM,sz=dot(gu,su),day=Math.pow(sm(-.17,.13,sz),.75),mg=sub(C,mc),cm=len(mg)-RM,px=gl.domElement.height/2/Math.tan(cam.fov*RAD/2);
  // stars: ecliptic J2000 to equatorial
  {const ce=Math.cos(EPS),se=Math.sin(EPS);starM.set(1,0,0,0,ce,-se,0,se,ce);const kk=ca<140?Math.exp(-Math.max(0,ca)/13)*day:0,glr=onM&&cm<3000?.45+.55*sm(.05,-.1,dot(unit(mg),su)):1,sk=clamp(1-kk*6,0,1)*(far?.8:glr);if(stars){stars.material.uniforms.k.value=sk;milky.visible=!!milky.userData.ok&&sk>.01;milky.material.uniforms.k.value=sk*sm(2,25,F.fov)*(ca<3000&&!onM?mix(.75,.22,day)*(ca<60?1-sm(.0,.35,day):1):onM&&cm<3000&&glr<.7?.18:.5);cons.visible=$('con').checked&&sk>.05;cons.material.uniforms.k.value=sk}}
  {const d=2e7;v3(sunS.position,mul(su,d));sunS.scale.setScalar(d*.0093*22);sunS.material.uniforms.k.value=ca<120?0:1}
  // Earth
  pos(earth.position,[0,0,0]);earth.scale.set(RE*U,RE*U,RP*U);earth.quaternion.setFromAxisAngle(u3.set(0,0,1),th);
  const near=ca<900&&!onM&&!far?(t<2500&&len(sub(s.p,base_(t).o))<900?1:f.sp&&t>f.ei&&len(sub(s.p,sea_(t).o))<500?2:0):0,B=near===2?sea_(t):base_(t);
  {const u=earth.material.uniforms;v3(u.sun.value,rz(su,-th));const e=rz(C,-th);u.eye.value.set(e[0]/RE,e[1]/RE,e[2]/RP);u.ct.value=f.n*1.7;u.hole.value.set(...rz(B.u,-th),near?.045:0);u.rim.value=sm(18000,45000,ca)}
  let eyeL=mul(loc(B,C),1000);const l3=v=>[dot(v,B.e),dot(v,B.n),dot(v,B.u)],E=engines(t);
  base.visible=!!near;if(near){pos(base.position,B.o);orient(base.quaternion,B.e,B.n,B.u);const u=LS.gmat.uniforms;u.ocean.value=near===2?1:0;LS.st.visible=near===1&&len(sub(C,B.o))<60;v3(u.sun.value,l3(su));u.eye.value.set(...mul(eyeL,.01));u.time.value=t%1e4;u.day.value=.05+.95*day;const q=loc(B,X.o),on=E.s1&&t<f.st[1]+.3;u.fire.value.set(q[0]*U,q[1]*U,q[2]*U-.1,on?(.25+1.1)*(f.v==='v'?1.2:.7)*(t<0?sm(-8.9,-6,t):1):0);u.shade.value.set(q[0]*U,q[1]*U,q[2]*U,near===1&&q[2]<4?1.1:0);if(near===1)LS.swing(t)}
  // Moon
  {const X_=moonX(t),u=MN.gm.uniforms,q=orient(q0,...X_);pos(MN.g.position,mc);MN.g.quaternion.copy(q);MN.g.scale.setScalar(RM*U);v3(u.sun.value,toF(X_,su));v3(u.eye.value,mul(toF(X_,mg),1/RM));const st=!!(f.td&&MN.n===f.n&&cm<1500&&!far);u.cut.value=st?117:0;u.det.value=cm<900?1-sm(300,900,cm):0;u.es.value=.006+.012*Math.max(0,-dot(unit(mc),su)*-1*0+.5);MN.g.visible=!(t<900);
    MN.site.visible=st;if(st){const G=site_(t),l=v=>[dot(v,G.e),dot(v,G.n),dot(v,G.u)];pos(MN.site.position,G.o);orient(MN.site.quaternion,G.e,G.n,G.u);v3(u.se.value,toF(X_,G.e));v3(u.sn.value,toF(X_,G.n));v3(u.su.value,G.u&&toF(X_,G.u));const e=mul(loc(G,C),U),sl=l(su);for(const o of[MN.far,MN.near]){const v=o.material.uniforms;v3(v.sun.value,sl);v3(v.eye.value,e);v.foot.value=f.eva?sm(f.eva[0][0],f.eva[0][0]+1800,t):0;v.blast.value=t>f.td-5?1:0}MN.rk.visible=len(loc(G,C))<4;
      const L=t>f.pdi&&t<f.td+2.5&&X.l?X.l.h*1000:t>f.lo&&t<f.lo+3?4:1e9,dk=L<34?(1-sm(4,34,L))*(t>f.td-.5?1-sm(f.td-.5,f.td+2.5,t):1)*(t>f.lo?1-sm(f.lo,f.lo+3,t):1):0;MN.du.visible=dk>.01;MN.dm.uniforms.k.value=dk;MN.dm.uniforms.t.value=t;const p=t<f.td&&X.l?loc(G,X.l.p):[0,0,0];MN.du.position.set(p[0]*U,p[1]*U,.004);MN.dm.uniforms.lit.value=.9;
      [VE.flag,VE.alsep].forEach(o=>o.visible=false);let ev=f.eva&&t>f.eva[0][0]+600;const pt=(o,x,y,ry,z=0)=>{o.visible=true;pos(o.position,glob(G,[x/1000,y/1000,z/1000]));orient(q1,G.e,G.u,mul(G.n,-1));o.quaternion.copy(q1).multiply(q0.setFromAxisAngle(u3.set(0,1,0),ry));o.updateMatrixWorld()};const cls=len(loc(G,C))<2&&cm<30;
      if(ev&&cls){pt(VE.flag,-7.5,-5.5,.5);if(f.n===11&&t>f.lo+.6){const a=Math.min(1,(t-f.lo-.6)/2.2),w=unit(cross(G.u,add(mul(G.e,-.8),mul(G.n,-.6))));VE.flag.quaternion.premultiply(q0.setFromAxisAngle(u3.set(...w),1.5*a*a));VE.flag.updateMatrixWorld()}pt(VE.alsep,-46,38,.4)}const out=f.eva&&f.eva.some(([a,b])=>t>a&&t<b),w=f.eva&&f.eva.find(([a,b])=>t>a&&t<b);VE.lrv.visible=false;const drv=rovAt(t),s3=sv3(t);SVY.visible=st&&f.n===12&&cm<30;if(SVY.visible){pos(SVY.position,glob(G,[...SURV,surfZ(...SURV)]));orient(SVY.quaternion,G.e,G.u,mul(G.n,-1))}if(f.rover&&cls&&t>f.eva[0][0]+6e3){if(drv){const q=t*.085,x=drv[0],y=drv[1];pt(VE.lrv,x,y,Math.atan2(-21*Math.sin(q),-15*Math.cos(q)))}else pt(VE.lrv,-11.5,-.5,2.5)}
      if(cls)visorSky(true);VE.man.forEach((m,i)=>{m.visible=false;if(!cls||!out)return;const red=i===0&&f.n>13;if(drv){m.visible=true;pose(m,'sit',red);m.position.set((i?-.32:.32)*.01,-.0008,-.0008).applyQuaternion(VE.lrv.quaternion).add(VE.lrv.position);m.quaternion.copy(VE.lrv.quaternion);m.updateMatrixWorld();return}if(s3){const q=t*.05+i*2,x=SURV[0]*1000+(i?2.6:-1.9)+.3*Math.sin(q),y=SURV[1]*1000+(i?.9:-1.6)+.3*Math.cos(q*.8);pose(m,i?'work':'stand',red);pt(m,x,y,i?-1.4:.9,surfZ(x/1000,y/1000)*1000);return}if(f.n===15&&i===0&&Math.abs(t-HAM)<40){pose(m,'drop',red);pt(m,-5.10,-6.20,-.49);const g=Math.max(0,t-HAM),z=Math.max(.03,1.08-.81*g*g);HF.forEach((o,j)=>{o.visible=true;pos(o.position,glob(G,[(j?-5.79:-4.78)/1000,(j?-6.28:-6.82)/1000,z/1000]));o.quaternion.copy(q1).multiply(q0.setFromAxisAngle(u3.set(0,1,0),-.49))});return}if(f.n===15&&Math.abs(t-HAM)<40){pose(m,'stand');pt(m,-8.8,-3.5,.94);return}const a=t-w[0],lad=i===0&&w===f.eva[0]&&a<70;if(i&&a<900&&w===f.eva[0])return;if(lad){pose(m,'stand',red);pt(m,-4.55,0,Math.PI/2,.95*(1-sm(5,30,a))+.05);return}
        if(f.n===16&&Math.abs(t-YOUNG)<22){if(i){pose(m,'stand');pt(m,-9.6,-6.0,1.45);return}const j=t-YOUNG>5.9?t-YOUNG-6:t<YOUNG?9:t-YOUNG,h=j<1.45?.81*j*(1.45-j):0;pose(m,'salute',red);pt(m,-5.7,-6.5,-.5,h);return} // John Young's jumping salute: 1.45 s off the ground
        // from one task to the next: a few loping steps, then work, look or salute the flag
        const W_=i?[[-7.2,-8.6],[-9.4,-7.0],[-5.4,-8.8]]:[[-5.0,-4.2],[-6.3,-4.5],[-4.4,-6.6]],per=24,c=t/per+i*.43,k=Math.floor(c),u=(c-k)*per,A_=W_[(k%3+3)%3],B_=W_[((k+1)%3+3)%3],dx=B_[0]-A_[0],dy=B_[1]-A_[1],L_=Math.hypot(dx,dy),go=L_/.6;
        if(u<go){const q=u*1.05,e=q%1;pose(m,Math.floor(q)%2?'hopA':'hopB',red);pt(m,A_[0]+dx*u/go,A_[1]+dy*u/go,Math.atan2(dx,-dy),Math.max(0,.42*e*(1-e)*1.4-.02))}else{const n_=((k+1)%3+3)%3,s_=!i&&n_===1;pose(m,s_?'salute':n_===0?'stand':'work',red);pt(m,B_[0],B_[1],s_?-.88:i?-1.1+n_*.9:2.4-n_*.7)}})}
    HF.forEach(o=>{if(!(st&&f.n===15&&Math.abs(t-HAM)<40))o.visible=false});if(!st)SVY.visible=false;if(!st)for(const o of[VE.flag,VE.alsep,VE.lrv,...VE.man])o.visible=false}
  // walks in open space: bringing film back from the instrument bay, and the porch of Apollo 9
  {const z=SPW[f.n];if(z&&t>z&&t<z+3000&&!far){const m=VE.man[0],a=(t-z)*.05,y=X.c.y,q=f.n===9&&X.l?add(X.l.p,add(mul(X.l.y,.0034),mul(X.l.z,.0036))):add(X.c.p,add(mul(y,-.0012+.0007*Math.sin(a*.7)),mul(X.c.z,.0031+.0002*Math.sin(a)))),uy=f.n===9&&X.l?X.l.y:turn(y,X.c.z,.25*Math.sin(a*.5)),uz=mul(f.n===9&&X.l?X.l.z:X.c.z,-1);m.visible=true;pose(m,'float',false,f.n===9);visorSky(f.n!==9);pos(m.position,q);orient(m.quaternion,cross(uy,perp(uz,uy)),uy,perp(uz,uy));m.updateMatrixWorld();VE.man[1].visible=false}}
  // light
  {const lunar=onM&&s.h<3,sun=unit(add(su,[0,0,0])),su2=onM?dot(unit(mg),su):sz,R0=onM?RM:R,h0=onM?cm:ca,vis=sm(-.10,.03,dot(s.u,su)+Math.sqrt(Math.max(0,2*Math.max(0,s.h)/R0)));pos(lamp.target.position,F.P);const r=lunar||F.full<25&&F.z<.12?.32:1.3;if(lamp.shadow.camera.right!==r){Object.assign(lamp.shadow.camera,{left:-r,right:r,top:r,bottom:-r});lamp.shadow.camera.updateProjectionMatrix();lamp.shadow.normalBias=r<1?.0012:.003}v3(lamp.position,sun).multiplyScalar(5).add(lamp.target.position);lamp.intensity=3.3*vis;const air=onM?0:Math.exp(-Math.max(0,ca)/14);lamp.color.setRGB(1,mix(1,mix(.62,.97,sm(-.02,.35,sz)),air),mix(.98,mix(.38,.93,sm(-.02,.4,sz)),air));lamp.castShadow=$('q').value!=='.75'&&F.z<1.6&&!far;
    fill.intensity=onM?.07+.10*vis:.15+.30*day*air+(.06+.45*(1-vis))*(1-air);const en=envs[onM?1:0];if(scene.environment!==en)scene.environment=en;scene.environmentIntensity=onM?(h0<800?.95*sm(-.02,.25,su2)+.35*(s.h<2?1:0)+.08:.12):.10+.35*(1-vis)*(1-air)+.85*day*(.35+.65*air);const cu=onM?unit(mg):gu,e=perp([1,0,0],cu);mat.makeBasis(v3(vx,e),v3(vy,cu),v3(vz,cross(e,cu)));scene.environmentRotation.setFromRotationMatrix(mat.clone().transpose())}
  // vehicles
  for(const n of['sic','sib','ring','sii','sivb','slaG','nose','les','sm','cm','lmD','lmA','main','drog','hull','helo'])VE[n].visible=false;const close=(F.z<80||F.mode==='tower')&&!far;
  const put=(G,p,y,z,w)=>{G.visible=true;pos(G.position,p);orient(G.quaternion,cross(y,z),y,z);if(w)G.quaternion.multiply(q1.setFromAxisAngle(u3.set(...w[0]).normalize(),w[1]));G.updateMatrixWorld()};
  let nz1=null,nz2=null;const v=f.v==='v',st=f.st,lift=t=>t>0;
  if(close){const o=X.o,y=X.c.y,z=X.c.z,A=h=>add(o,mul(y,h/1000));const up1=v?BASE.v:BASE.b;
    const drop=(G,t0,h0,kick,area,ax,w,max=600)=>{const a=t-t0;if(a<0||a>max)return null;const j=fallen(G.name||kick.join()+h0,t0,kick,area);if(!j)return null;const p=j.p;put(G,p,j.y,j.z);if(w){const c=(h0)*.01;const Q=q1.setFromAxisAngle(u3.set(...ax).normalize(),w*Math.max(0,a-3)*sm(3,20,a));w3.set(0,c,0);vx.copy(w3).applyQuaternion(Q);w3.sub(vx).applyQuaternion(G.quaternion);G.position.add(w3);G.quaternion.multiply(Q);G.updateMatrixWorld()}return j};
    if(v){if(t<st[2])put(VE.sic,o,y,z);else drop(VE.sic,st[2],20,[-26,0,0],3.2e-4*.02,[1,0,.2],.05);
      if(t<st[3])put(VE.ring,o,y,z);else drop(VE.ring,st[3],45,[-9,0,1],2e-3*.02,[1,.3,.4],.22,240);
      if(t<st[5]+.6){if(t>0||1)put(VE.sii,o,y,z)}else drop(VE.sii,st[5]+.6,58,[-16,0,0],4e-4*.02,[.3,0,1],.03)}
    else{if(t<st[2])put(VE.sib,o,y,z);else drop(VE.sib,st[2],13,[-20,0,0],5e-4*.02,[1,0,.2],.06)}
    // third stage: carries on alone after the spacecraft has left
    let So=null,Sy=y,Sz=z;if(t<=f.cs)So=A(up1);else{const a=csmAx(f.cs-.01),e=t-f.cs;Sy=a.y;Sz=a.z;let d;if(f.dk){const w=sm(8,260,e)*(1-sm(f.dk-500,f.dk-20,t));d=26*w+.35;if(f.n===14&&t>f.cs+600&&t<f.dk)d=.35+3.4*(.5+.5*Math.sin(t*.004))*(1-sm(f.dk-120,f.dk-20,t));if(t>f.ej)d=.35+.35*(t-f.ej)+.0004*(t-f.ej)**2}else d=.3*e+.0006*e*e;const h=f.dk?29.84:f.n===5?18.6:30.4,own=f.n===5?0:0;So=add(X.c.p,mul(Sy,-(h+d)/1000));if(d>9000)So=null}
    if(So&&(!f.tli||t<f.cs+4e4)){put(VE.sivb,So,Sy,Sz);const op=t<=f.cs?0:sm(f.cs,f.cs+12,t),fly=op&&f.n!==7&&f.n!==5?Math.max(0,t-f.cs-12):0;if(t<f.cs+500||f.n===7||f.n===5){VE.slaG.visible=true;VE.slaG.position.copy(VE.sivb.position);VE.slaG.quaternion.copy(VE.sivb.quaternion);VE.sla.forEach(p=>{const u=p.userData;p.rotation.set(0,0,0);p.quaternion.setFromAxisAngle(u.ax,op*(f.n===7||f.n===5?.80:.5+Math.min(2.4,fly*.05)));p.userData.b??=p.position.clone();p.position.copy(p.userData.b).addScaledVector(u.d,fly*.016);p.position.y+=fly*.004});VE.slaG.updateMatrixWorld()}
      // the lunar module waits between the panels
      const inS=add(So,mul(Sy,.0186));if(f.lm&&t<(f.ej||f.cs)){if(f.n===5){if(t>f.nose){put(VE.lmD,inS,Sy,Sz);put(VE.lmA,inS,Sy,Sz)}}else if(t>f.cs-1){put(VE.lmD,inS,Sy,Sz);put(VE.lmA,inS,Sy,Sz)}}}
    if(f.n===5){if(t<f.nose)put(VE.nose,A(up1),y,z);else if(t<f.nose+200){put(VE.nose,add(A(up1),mul(y,.0025*(t-f.nose))),y,z,[[1,0,0],.0])}if(t>=f.cs){put(VE.lmD,X.c.p,y,z);put(VE.lmA,X.c.p,y,z);VE.lmD.visible=t<g5(t)}}
    else{const co=t<=f.cs?A(up1+TOP):add(X.c.p,mul(y,-.004));const cmo=co;
      // command module, service module, escape tower
      put(VE.cm,f.sms&&t>f.sms?add(X.c.p,mul(y,-.0055-(f.sp?.0010*sm(f.sp-.1,f.sp+1.5,t):0))):cmo,y,z);if(!f.sms||t<=(f.smj||f.sms))put(VE.sm,co,y,z);else{const e=t-(f.smj||f.sms),a=csmAx((f.smj||f.sms)-.01);if(e<700&&t<f.ei+20)put(VE.sm,add(X.c.p,mul(a.y,-(4+.9*e+.0015*e*e)/1000)),f.smj?a.y:a.y,a.z,[[0,1,0],e*.06])}
      if(st[4]){if(t<st[4])put(VE.les,A(up1),y,z);else{const j=t-st[4]<60?fallen('les',st[4],[0,0,0],0):null;if(j){const e=t-st[4],q=Math.min(e,4),d=e<4?.5*62*q*q:.5*62*16+248*(e-4);put(VE.les,add(A(up1),add(mul(j.y,d/1000),mul(j.z,-d*.22/1000))),j.y,j.z);nz2=['les',add(A(up1+37),add(mul(j.y,d/1000),mul(j.z,-d*.22/1000))),j.y]}}}
      VE.bay[0].visible=f.n===13&&t>f.bang;VE.bay[1].visible=!!f.sim&&t>f.sim;VE.flot.visible=false;VE.collar.visible=!!f.sp&&t>f.sp+26;
      VE.shieldM.emissive.setRGB(1,.42,.12);VE.shieldM.emissiveIntensity=f.ei&&t>f.ei&&t<f.dr?1.3*sm(3,6.5,len(s.vr))*sm(112,88,s.h):0;VE.cmM.color.setScalar(f.ei&&t>f.ei+60?mix(1,.42,sm(f.ei+60,f.ei+200,t)):1)}
    // lunar module on its own or docked
    if(X.l){const l=X.l,ab=t>(f.stg||f.lo||1e9);if(!ab||f.n===13)put(VE.lmD,l.p,l.y,l.z);else if(f.td&&MN.site.visible){const G=site_(t);put(VE.lmD,G.o,G.u,mul(G.e,-1))}else if(f.stg&&t<f.stg+300){const a=lmAx(f.stg-.01);put(VE.lmD,add(l.p,mul(a.y,-.0012*(t-f.stg))),a.y,a.z,[[1,0,.4],.05*(t-f.stg)])}
      let lp=l.p,ly=l.y,lz=l.z;if(f.n===10&&t>f.stg-.1&&t<f.stg+14){const w=(t-f.stg)*2.2*(1-sm(8,14,t-f.stg));ly=turn(ly,lz,w);lz=turn(lz,cross(l.y,l.z),w*.6)}if(t<(f.jel||1e9)+3000)put(VE.lmA,lp,ly,lz)}
    if(f.td&&t>=f.td-.5&&VE.probes)VE.probes.forEach(p=>p.visible=t<f.td-.5||t<f.pdi);else VE.probes.forEach(p=>p.visible=!!(f.un&&t>f.un-7200)||f.n===13&&t>f.bang+16500);VE.gear(f.n===13?sm(f.bang+16500,f.bang+16530,t):f.un?sm(f.un-7230,f.un-7200,t):0);VE.legs.forEach(l=>l.visible=f.n!==5);
    // parachutes, recovery ship and helicopter
    if(f.sp){const cp=add(X.c.p,mul(X.c.y,-.0035));if(t>f.dr&&t<f.mn){put(VE.drog,cp,X.c.y,X.c.z);const k_=sm(0,1.6,t-f.dr);VE.drog.scale.set(k_*.9+.1,1,k_*.9+.1)}if(t>=f.mn&&t<f.sp+14){const a=t-f.mn,q=.16+.18*sm(0,2,a)+.66*sm(6,11,a);put(VE.main,cp,X.c.y,X.c.z);VE.main.scale.set(q,1,q);VE.mains.forEach((m,i)=>{const bad=f.n===15&&i===2&&a>38;m.scale.set(bad?.14:1,bad?.86:1,bad?.14:1);if(t>f.sp){const e=sm(0,12,t-f.sp);m.scale.y=1-.0*e}});if(t>f.sp){const G=sea_(t);VE.main.quaternion.multiply(q1.setFromAxisAngle(u3.set(1,0,.3).normalize(),1.62*sm(0,9,t-f.sp)))}}
      if(near===2&&t>f.mn){const G=sea_(t),q=glob(G,[-1.15,1.5,-.0004]);put(VE.hull,q,G.u,unit(add(mul(G.e,.5),mul(G.n,.85))));const hp=glob(G,[-.12+.03*Math.sin(t*.05),.10,.055+.004*Math.sin(t*.3)]);put(VE.helo,hp,G.u,unit(add(G.e,mul(G.n,-.6))));VE.rotor.rotation.y=now*22}}}
  // exhaust
  const atm=h=>Math.exp(-Math.max(0,h)/8.5);pl1.o.visible=pl2.o.visible=false;const glo=(L,on)=>L.forEach((g,i)=>g.material.color.setRGB(...(on(i)?[6,4.4,3]:[.01,.01,.01])));
  glo(VE.eF,i=>E.s1&&v&&(E.s1>=5||(t<0?i<E.s1||i===4:i<4)));glo(VE.eB,i=>E.s1&&!v&&(E.s1>=8||i<4));glo(VE.eS,i=>E.s2>=5||E.s2===4&&i<4||E.s2===3&&(i===0||i===3||i===4));glo(VE.eJ,()=>E.s3);glo(VE.eP,()=>E.sps);glo(VE.eD,()=>E.dps);glo(VE.eA,()=>E.aps);
  const plume=(G,kd,p,ax,n)=>{const e=ENG[kd],h=onM?1e4:s.h,pr=onM?0:atm(h),vac=1-Math.pow(pr,.45),fire=kd==='f1'||kd==='h1',r=e.r*(n<5&&fire?.9:1),ln=mix(e.len[0],e.len[1],vac),w=Math.min(r*1.9+ln*mix(.04,.72,vac),ln*.95),z=X.c.z;G.u.t.value=now;G.u.r0.value=r;G.u.jw.value=e.jw;G.u.rr.value.set(0,e.rr,0);G.u.cn.value.set(n===4&&fire||n===4&&kd==='j5'?0:1,e.cn[1],0);G.u.oo.value.set(0,e.oo,0);G.u.land.value=0;G.u.len.value=ln;G.u.vac.value=vac;G.u.k.value=(fire?mix(1.0,1.35,vac):kd==='les'?1.1:kd==='sps'?.20:kd==='dps'||kd==='aps'?.26:.34)*(.95+.05*Math.sin(now*47))*(kd==='f1'||kd==='h1'?sm(-8.9,-7.4,t):1);
    if(fire||kd==='les'){G.u.ca.value.set(1,.74,.46);G.u.cb.value.set(1,.36,.08)}else if(kd[0]==='j'){G.u.ca.value.set(.62,.74,1);G.u.cb.value.set(.38,.5,1)}else{G.u.ca.value.set(1,.80,.62);G.u.cb.value.set(.8,.55,.5)}
    const u=s.u,hh=kd==='dps'&&f.td&&s.b==='M'?Math.max(0,X.l?X.l.h:9)*1000+.2:onM?1e5:Math.max(0,near===1?loc(B,p)[2]*1000-(t<9?1:0):s.h*1000)+.2;G.box(w,-ln,1.2);const zz=perp(z,ax);G.place(pos(w3,p),orient(q0,cross(ax,zz),ax,zz),v3(u3,u),hh)};
  if(close){const y=X.c.y,A=h=>add(X.o,mul(y,h/1000));if(E.s1)plume(pl1,v?'f1':'h1',A(v?-.4:.4),y,E.s1);else if(E.s2)plume(pl1,'j5',A(43.6),y,E.s2);else if(E.s3&&VE.sivb.visible)plume(pl1,'j1',A((v?BASE.v:BASE.b)+2.3),y,1);else if(E.sps)plume(pl1,'sps',add(X.c.p,mul(y,-.0066)),y,1);
    if(E.dps||E.aps){const l=f.n===5?X.c:X.l;if(l)plume(E.sps?pl2:pl1,E.aps?'aps':'dps',add(l.p,mul(l.y,E.aps?.0031:.0005)),l.y,1)}if(nz2&&E.les)plume(pl2,'les',nz2[1],nz2[2],1)}
  // re-entry
  hot.o.visible=false;if(close&&f.ei&&t>f.ei&&t<f.dr){const V=len(s.vr),i=sm(3,6.5,V)*sm(112,88,s.h)*(f.lunar?1.05:.6);if(i>.01){const Vv=unit(s.vr),ax=perp(X.c.z,Vv);hot.u.body.value.set(2.5,2.5);hot.u.len.value=f.lunar?95:60;hot.u.t.value=now;hot.u.k.value=i*.72*(.93+.07*Math.sin(now*31));hot.box(7,-90,4,7);hot.place(pos(w3,s.p),orient(q0,ax,Vv,cross(ax,Vv)),v3(u3,s.u),s.h*1000)}}
  {const kd=E.s1?1:0;fireL.color.set('#ffa04a');pos(fireL.position,sub(X.o,mul(X.c.y,.016)));fireL.intensity=kd?(.9+2.6*Math.exp(-Math.max(0,s.h)/.25))*(v?1:.6)*sm(-8.9,-6.5,t)*(.9+.1*Math.sin(now*60)*Math.sin(now*23)):0}
  // vapour, ice, separation puffs
  vent.p.visible=puf.p.visible=false;const lum=.10+.9*day;if(near===1&&t<5&&close){const u=vent.u;vent.p.visible=true;u.px.value=px;u.t.value=t+500;u.life.value=7;u.burst.value=0;pos(u.o.value,add(X.o,mul(X.c.y,v?.024:.02)));v3(u.line.value,mul(X.c.y,(v?.058:.025)*U));v3(u.dir.value,mul(add(B.u,mul(B.e,-.8)),-.0022*U*.45));u.spread.value=.9;v3(u.wind.value,mul(add(mul(B.e,-.6),mul(B.n,.5)),.0006*U));u.sz.value.set(.05,.05);u.col.value.setRGB(lum,lum,lum);u.k.value=.85*(1-sm(0,5,t));u.hot.value=0}
  const burst=(t0,L,p,dir,spr,sz,gr,kk,col,ht=0)=>{const a=t-t0;if(a<0||a>L||!close)return;const u=puf.u;puf.p.visible=true;u.px.value=px;u.t.value=a;u.life.value=L;u.burst.value=1;pos(u.o.value,p);u.line.value.set(0,0,0);v3(u.dir.value,mul(dir,U));u.wind.value.set(0,0,0);u.spread.value=spr;u.sz.value.set(sz,gr);u.col.value.setRGB(...col);u.k.value=kk;u.hot.value=ht*Math.exp(-a*2)};
  {const y=X.c.y,A=h=>add(X.o,mul(y,h/1000));if(v){burst(st[2]-.1,3.2,A(42.5),mul(y,-.030),1.1,.05,.12,.5,[.95,.9,.85],1.2);burst(st[5]+.5,2.6,A(68),mul(y,-.022),1.1,.03,.09,.6,[.9,.9,.95],.7)}else burst(st[2]-.1,3,A(26),mul(y,-.026),1.1,.04,.1,.5,[.95,.9,.85],1.1);
    if(f.n===13&&t>f.bang&&t<f.bang+9000){const z=X.c.z,p=add(X.c.p,add(mul(z,.0022),mul(y,-.0018)));if(t<f.bang+7)burst(f.bang,7,p,mul(z,.016),1.2,.012,.048,.30,[.95,.97,1],2);else{const u=puf.u;puf.p.visible=close;u.px.value=px;u.t.value=t%1000+100;u.life.value=6;u.burst.value=0;pos(u.o.value,p);u.line.value.set(0,0,0);v3(u.dir.value,mul(z,.0035*U));u.wind.value.set(0,0,0);u.spread.value=.35;u.sz.value.set(.006,.012);u.col.value.setRGB(.8,.86,.95);u.k.value=.36*(1-sm(5000,9000,t-f.bang));u.hot.value=0}}
    if(f.sp&&t>f.sp-.2&&t<f.sp+5)burst(f.sp-.1,2.2,sea_(t).o,mul(sea_(t).u,.0042),.8,.0025,.010,.45,[.9*lum,.95*lum,lum])}
  ice.visible=close&&t>-.5&&t<16&&F.z<1.6&&near===1;if(ice.visible){const y=X.c.y,x=cross(y,X.c.z),hT=v?92:44;for(let i=0;i<NI;i++){const h=IH.slice(i*5,i*5+5),t0=-.4+h[0]*9,a=t-t0;if(a<0||a>4.5){mat.makeScale(0,0,0);ice.setMatrixAt(i,mat);continue}const an=h[1]*6.283,rr=(v?.0052:.0034)+.0016*a*h[2],hh=(6+h[3]*(hT-12))/1000,fall=.0049*a*a+.5*Math.max(0,len(s.vr))*a*.9,P=add(X.o,add(mul(y,hh-fall),add(mul(x,Math.cos(an)*rr),mul(X.c.z,Math.sin(an)*rr))));if(loc(B,P)[2]<.014){mat.makeScale(0,0,0);ice.setMatrixAt(i,mat);continue}pos(w3,P);const z=(.10+.35*h[4]*h[4])*.01;q0.setFromEuler(new THREE.Euler(a*7*h[1],a*5*h[2],h[3]*6));mat.compose(w3,q0,u3.set(z,z*.4,z));ice.setMatrixAt(i,mat)}ice.instanceMatrix.needsUpdate=true}
  // lightning on Apollo 12: from the cloud, down the rocket and its trail to the ground
  bolt.visible=false;if(f.n===12&&near===1&&!far)for(const t0 of[36.5,52]){const a=t-t0;if(a>=0&&a<.55&&Math.sin(a*70)>-.5){bolt.visible=true;const q=loc(B,X.o),P=[],n=60,rd=i=>Math.abs(Math.sin(i*91.7+t0)*43758.5)%1-.5;const top=[q[0]+.5,q[1]+.4,q[2]+1.3],nose=loc(B,add(X.o,mul(X.c.y,.112)));let L=null;const zig=(a,b,k)=>{const l=len(sub(a,b));if(k>5||l<.006){for(const o of[0,.0004,-.0004])P.push((a[0]+o)*U,(a[1]+o)*U,a[2]*U,(b[0]+o)*U,(b[1]+o)*U,b[2]*U);return}const j=P.length+k*7,m=add(lerp(a,b,.5),mul([rd(j+1),rd(j+2),rd(j+3)*.5],l*.34));zig(a,m,k+1);zig(m,b,k+1)},push=p=>{if(L)zig(L,p,2);L=p};for(let i=0;i<=16;i++)push(add(lerp(top,nose,i/16),mul([rd(i),rd(i+30),rd(i+60)],i%16?.09:0)));for(let i=0;i<=n;i++){const w=i/n,b=trail(Math.max(0,t*(1-w)));push([q[0]+(b[0]-q[0])+rd(i+90)*.10*(i?1:0),b[1]+rd(i+140)*.10*(i?1:0),q[2]*(1-w)])}bolt.geometry.dispose();bolt.geometry=new THREE.BufferGeometry();bolt.geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));pos(bolt.position,B.o);orient(bolt.quaternion,B.e,B.n,B.u)}}
  LS.lampM.color.setScalar(.75+7*(1-day)).multiply(LAMP);
  // paths
  for(const id in lines){const l=lines[id],M=id[1]==='M',nb=onM&&s.h<9000;l.visible=far&&(id==='moon'?!nb&&len(s.p)>60000||id==='moon'&&len(C)>3e5:M?nb:!nb);if(l.visible){pos(l.position,M?mc:[0,0,0]);l.material.uniforms.now.value=t;l.material.uniforms.tail.value=M||[5,7,9].includes(f.n)?9000:1e9;l.material.uniforms.a.value=id==='moon'?.45:1}}
  // smoke
  let c=null;if(near===1)for(const x of CL)if(t>=x.t0&&t<x.t1){const r=x.f(t-x.t0),d=len(sub(B.o,C));if(r.k>.01&&d<120)c={...r,p:[0,0,0],age:t-x.t0,hot:0}}
  const tc=LS.u.tc.value,tn=clamp(t,0,tc),col=near===1&&t>-.2&&t<tc+90&&!far?(1-sm(tc,tc+90,t))*.42*(v?1:.8):0;let noz=[0,0,0],slope=1;if(col){const a=trail(tn),b=trail(Math.max(0,tn-.5)),d=sub(a,b);noz=mul(a,1000);slope=tn<3?1:clamp(d[2]/len(d),.3,1)}
  let fire=null,haze=null;if(near&&E.s1){const kk=v?1.1:.6;if(s.h<2.5){const e=mul(loc(B,X.o),1000),ax=l3(X.c.y),dn=Math.min(e[2]/Math.max(.3,ax[2]),45+60*kk),gg=kk*sm(-8,-5,t),p=add(e,mul(ax,-dn)),w=1-sm(80,420,e[2]),r=70*sm(-7,2,t);fire=[[p[0],p[1],Math.max(8,p[2]),.95*gg*(1-sm(300,1500,e[2]))+1e-4],[p[0],p[1]+r,22,gg*w],[p[0],p[1]-r,22,gg*w]]}
    if(t>0&&s.h<14&&!far){const s2=p=>{v3(w3,sub(p,C)).project(cam);return[w3.x*.5+.5,w3.y*.5+.5,w3.z]},a=s2(X.o),b=s2(sub(X.o,mul(X.c.y,.15))),d=len(sub(X.o,C));if(a[2]<1&&b[2]<1)haze=[a[0],a[1],b[0],b[1],Math.exp(-s.h/6),.014/d/Math.tan(cam.fov*RAD/2)*.5]}}
  LS.render({ov:f.n===12&&near===1?.93:0,fire,haze,wing:Math.PI/2,t:t<1e4?t:0,up:gu,sun:su,h0:Math.max(.002,Math.min(ca,45000)),air:airOn?1-sm(25000,45000,ca):0,day:.03+.97*day,column:col,cloud:c,eyeL,noz,slope,basis:[B.e,B.n,B.u]});overlay(t)}
const g5=t=>27000;const LAMP=new THREE.Color(1,.93,.78);
const TR=[];function trail(t){const i=Math.min(TR.length-2,Math.max(0,Math.floor(t))),x=t-i;return lerp(TR[i],TR[i+1],Math.min(1,x))}

// ---- labels
const WIN_={l:'M12 7Q10 4 14 4.500L90 12Q95 12.500 93 17L73 90Q71 96 65 94L42 88Q38 87 36 83Z',c:'M9 12Q9 5 16 5H84Q91 5 91 12V86Q91 93 84 93H16Q9 93 9 86Z'};let winK='';
function frame_(k){if(k===winK)return;winK=k;$('win').style.opacity=k?1:0;if(k)$('win').firstElementChild.setAttribute('d','M-5 -5H105V105H-5Z'+WIN_[k])}
const pv=new THREE.Vector3(),lab={};
function project(p){const d=sub(p,F.C);pv.set(d[0],d[1],d[2]).multiplyScalar(1/len(d)).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-1e-4)return null;pv.applyMatrix4(cam.projectionMatrix);return[(pv.x+1)/2*W,(1-pv.y)/2*H]}
function label(id,p,text,color,cls=''){let e=lab[id];if(!p||p[0]<-20||p[0]>W-20||p[1]<0||p[1]>H-DK){if(e)e.hidden=true;return}if(!e){e=lab[id]=document.createElement('span');e.style.setProperty('--c',color);e.className=cls;$('labels').append(e)}e.hidden=false;if(e.textContent!==text)e.textContent=text;e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}
const behind=(p,c,r)=>{const d=sub(p,F.C),l=len(d),u=mul(d,1/l),w=sub(c,F.C),m=dot(w,u);return m>0&&m<l&&len(sub(w,mul(u,m)))<r*.999}, hidden=p=>behind(p,[0,0,0],R)||behind(p,moonP(S.t),RM);
function overlay(t){frame_(F.mode!=='board'?'':F.k==='l'&&!(FL.lo&&t>=FL.lo)?'l':F.k==='c'&&FL.n===8&&Math.abs(t-ERISE)<420?'c':'');const f=FL,far=F.mode==='earth',show={},put=(id,p,s,c,cls)=>{if(hidden(p))return;show[id]=1;label(id,project(p),s,c,cls)},X=F.X,mc=moonP(t);
  if(far){const nm=F.s.b==='M'&&F.s.h<9000;put('c',X.c.p,f.n===5&&t>f.cs?'登月小艇':X.free?(f.cm||'太空船'):'農神火箭','#f0a85c');if(X.l&&!X.l.dock&&!(f.td&&t>f.td&&t<f.lo))put('l',X.l.p,f.lm,'#7fc4ff');if(f.td&&nm){const G=site_(t);put('site',G.o,f.site,'#cfd6e0','ring')}if(!nm){if(len(F.C)>9e4)put('earth',add([0,0,0],mul(unit(F.C),R)),'地球','#9fd0ff','ring');else{const B=base_(t);if(len(sub(X.c.p,B.o))>1500)put('pad',B.o,'甘迺迪太空中心','#c9d6e4','ring');if(f.sp&&t>f.sp-7200)put('sea',sea_(t).o,'落海點','#c9d6e4','ring')}if(len(F.C)>9e4)put('moon',add(mc,mul(unit(sub(F.C,mc)),RM)),'月球','#d5d5d0','ring')}}
  else{if(X.l&&!X.l.dock){const o=F.k==='l'?X.c:X.l,d=len(sub(o.p,F.C));if(d>.4&&d<2500&&!(F.k==='c'&&f.td&&t>f.td&&t<f.lo&&d>800))put(F.k==='l'?'c':'l',o.p,`${F.k==='l'?f.cm:f.lm} ${num(d,d<10?1:0)} 公里`,F.k==='l'?'#f0a85c':'#7fc4ff')}
    if(X.free&&t<f.cs+4e4&&VE.sivb.visible){const p=w3.copy(VE.sivb.position),d=p.length()/U;if(d>.25)put('s4',add(F.C,[p.x/U,p.y/U,p.z/U]),'第三節','#c9d6e4')}
    if(t>f.cs||F.s.b==='M'){if(len(F.C)>5e4)put('earth',[0,0,0],'地球','#9fd0ff','ring');if(F.s.b==='E'&&f.tli&&f.n!==4)put('moon',mc,'月球','#d5d5d0','ring')}}
  if(cons&&cons.visible)conL.forEach((c,i)=>{vx.set(...c.at).applyMatrix3(starM);const p=add(F.C,mul([vx.x,vx.y,vx.z],1e7));put('c'+i,p,c.name,'#8fa9d6','con')});
  for(const k in lab)if(!show[k])lab[k].hidden=true}

// ---- instruments
const PLAY='<svg width="20" height="22" fill="currentColor"><path d="M2 1l17 10L2 21z"/></svg>',PAUSE='<svg width="20" height="22" fill="currentColor"><path d="M2 1h6v20H2zM12 1h6v20h-6z"/></svg>';
const COL={c:'#f0a85c',l:'#7fc4ff'};
function phase(t){const f=FL,st=f.st,E=engines(t),k=tgt(t),X=state(t);if(t<0)return`倒數 ${Math.ceil(-t)} 秒`;if(t<st[2])return'第一節推進';if(f.v==='v'){if(t<st[5])return'第二節推進';if(t<st[6])return'第三節推進'}else if(t<st[6])return'第二節推進';
  if(k==='l'){if(f.td){if(t>f.pdi&&t<f.td)return X.l.h<3?'準備著陸':'動力下降';if(t>=f.td&&t<f.lo)return f.eva.some(([a,b])=>t>a&&t<b)?'月面漫步':'停在月面';if(t>=f.lo&&t<f.ins)return'從月面起飛'}if(t>f.jel)return'登月小艇已拋棄';if(E.dps||E.aps)return'登月小艇點火';if(t>(f.ins||f.stg||1e9))return'追趕指揮艙';return'登月小艇單獨飛行'}
  if(f.sp){if(t>=f.sp)return'已落海';if(t>=f.mn)return'主降落傘';if(t>=f.dr)return'減速傘';if(t>=f.ei)return'重返大氣層';if(t>f.sms)return'只剩指揮艙'}if(f.bang&&t>f.bang&&t<f.jel&&!E.dps)return'以登月小艇求生';if(E.s3)return'第三節點火';if(E.sps)return'服務艙引擎點火';if(E.dps)return'登月小艇引擎點火';if(f.cs&&t>f.cs&&f.dk&&t<f.ej)return t<f.dk?'轉身對接':'已接上登月小艇';
  if(f.end&&t>=f.end)return'測試結束';if(f.loi&&t>f.loi[0]&&t<f.tei[1])return f.td&&t>f.td&&t<f.lo?'獨自繞月球':'繞月球';if(f.tli&&f.n!==4&&t>f.tli[1]){return(f.tei?t>f.tei[1]:t>f.per)?'返回地球':'飛向月球'}return'繞地球'}
let uiN=0;
function dist(a,b){return 2*R*Math.asin(clamp(len(sub(unit(a),unit(b)))/2,0,1))}
function ui(t){const f=FL,k=F.k,s=F.s,d=new Date(f.T0+t*1000),X=F.X;$('date').textContent=clock(t);$('phase').textContent=phase(t);
  const m=s.b==='M',asc=t<f.st[6],ld=t>=(f.td||1e9)&&k==='l'&&t<f.lo,vr=asc||f.ei&&t>f.dr?s.vr:m?(s.h<30&&k==='l'?s.vr:sub(s.v,moonV(t))):s.v,vv=t<0||ld||f.sp&&t>=f.sp?0:len(vr)*3600,hh=t<0||ld?0:Math.max(0,s.h-(asc?PADZ[f.pad]/1000*(1-sm(10,200,t)):0)),L=[[asc?'速度（對地面）':m?'速度（對月球）':'速度',num(vv)+' 公里／時'],[m?'離月面':'高度',hh<10?(hh<1?num(hh*1000)+' 公尺':num(hh,2)+' 公里'):num(hh)+' 公里']];
  if(asc)L.push(['離發射場',num(dist(s.p,base_(t).o),0)+' 公里']);else if(m)L.push(['離地球',num(len(s.p)-R)+' 公里']);else if(f.tli&&f.n!==4&&t>f.tli[1])L.push(['離月球',num(len(sub(s.p,moonP(t)))-RM)+' 公里']);
  if(X.l&&!X.l.dock&&t<f.jel){const q=len(sub(X.l.p,X.c.p));L.push(['兩船相距',q<1?num(q*1000)+' 公尺':num(q,q<10?1:0)+' 公里'])}const tw=new Date(+d+288e5);L.push(['臺灣時間',`${tw.getUTCMonth()+1}/${tw.getUTCDate()} ${p2(tw.getUTCHours())}:${p2(tw.getUTCMinutes())}`]);
  const x=L.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join(''),dl=$('tele').firstElementChild;if(dl.innerHTML!==x)dl.innerHTML=x;
  const e=effRate(t),u=rateOf(S.rate);$('rateT').textContent=`1 秒 = ${e<1.15?'1 秒（真實時間）':span(e)}${live()||e<=u*1.2?'':'，自動快轉中'}`;
  $('tg').hidden=!(f.lm&&f.un);const can=X.l&&!X.l.dock;for(const b of document.querySelectorAll('#tg button')){b.setAttribute('aria-pressed',b.dataset.k===k);b.disabled=b.dataset.k==='l'&&!can}chart(t)}
const cap_=t=>{for(const[a,b,m]of ZON)if(t>=a&&t<=b)return m;return 2e4};let ZON=[];
const base2=t=>{let p=-1e9,n=1e9;for(const[a,b]of WIN){if(t>=a&&t<=b)return 1;if(b<t)p=Math.max(p,b);if(a>t)n=Math.min(n,a)}return n>1e8?1:clamp(Math.min((n-t)/.7,(t-p)/.7+1),1,cap_(t))};
const effRate=t=>{if(live())return Math.max(1,show.rate());const u=rateOf(S.rate);return $('slow').checked?Math.max(u,Math.min(base2(t)*Math.max(1,u),5e4)):u};
// the chart doubles as the time line
function rng(t){if(S.range==='all')return[TS(),TEND,'A'];for(const p of PH)if(t<=p[1])return p;return PH[PH.length-1]}
const TS=()=>-14;const memoC={};let drag=null;
function curve(k,R0){const id=[FL.n,k,R0[0],R0[1],R0[2]].join();if(memoC[id])return memoC[id];const a=[],n=460;for(let i=0;i<=n;i++){const t=R0[0]+(R0[1]-R0[0])*i/n;if(t<0)continue;if(k==='l'&&!(FL.un&&t>=FL.un&&t<=FL.dkl)){a.push(null);continue}const s=samp(k,t),M=R0[2]==='M',m=M&&s.b==='M',v=t<FL.st[6]?s.vr:m?sub(s.v,moonV(t)):s.v,h=R0[2]==='M'?len(sub(s.p,moonP(t)))-RM:len(s.p)-rloc(unit(s.p));a.push([t,len(v)*3.6,Math.max(0,h)])}return memoC[id]=a}
function chart(t){const c=$('chart'),pr=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*pr)||c.height!==Math.round(h*pr)){c.width=Math.round(w*pr);c.height=Math.round(h*pr)}
  const x_=c.getContext('2d'),g=x_,R0=drag||rng(t),ks=FL.un&&FL.n!==9&&R0[0]<FL.dkl&&R0[1]>FL.un&&R0[2]==='M'?['c','l']:['c'],i=S.q==='v'?1:2,A={};let mx=0;for(const k of ks){A[k]=curve(k,R0);for(const p of A[k])if(p)mx=Math.max(mx,p[i])}const p10=10**Math.floor(Math.log10(mx||1)),st=[.5,1,2,2.5,5,10].map(x=>x*p10).find(x=>x*2>=mx)||mx,top=st*2,big=i===2&&top>=2e4,x0=46,y0=h-20,X=x=>x0+(x-R0[0])/(R0[1]-R0[0])*(w-x0-4),Y=v=>y0-v/top*(y0-24);c._R=R0;c._x0=x0;
  g.setTransform(pr,0,0,pr,0,0);g.clearRect(0,0,w,h);g.font='13px "Barlow Semi Condensed","Noto Sans TC",sans-serif';g.fillStyle='#b3ada1';g.textAlign='left';const what=i===1?'速度（千公里／時）':`${R0[2]==='M'?'離月面':'離地面'}（${big?'萬公里':'公里'}）`;g.fillText(what,0,13);
  if(ks.length>1&&w>560){let x=170;for(const k of ks){g.fillStyle=COL[k];g.fillRect(x,8,14,3);g.fillStyle='#b3ada1';g.fillText(k==='c'?FL.cm:FL.lm,x+19,13);x+=100}}
  g.textAlign='right';g.strokeStyle='#ffffff1f';g.lineWidth=1;g.fillStyle='#b3ada1';for(const v of[0,st,top]){const q=big?v/1e4:v;g.fillText(num(q,q&&q<10&&q%1?1:0),x0-6,Y(v)+4);g.beginPath();g.moveTo(x0,Y(v));g.lineTo(w,Y(v));g.stroke()}
  g.textAlign='center';const D0=R0[1]-R0[0],q=[60,120,300,600,1200,1800,3600,7200,14400,21600,43200,86400].find(x=>D0/x<=(w<600?5:9))||172800;for(let x=Math.ceil(Math.max(0,R0[0])/q)*q;x<=R0[1];x+=q)if(X(x)<w-26&&X(x)>x0+10)g.fillText(x?(q>=3600?x/3600+' 時':R0[0]>7000?Math.floor(x/3600)+':'+p2(x/60%60):num(x/60)+' 分'):'升空',X(x),h-4);
  for(const k of ks)for(const past of[0,1]){g.strokeStyle=COL[k];g.globalAlpha=past?1:.42;g.lineWidth=past?2.5:1.6;g.beginPath();let P=0;for(const p of A[k]){if(!p){P=0;continue}if(past&&p[0]>t)break;P?g.lineTo(X(p[0]),Y(p[i])):g.moveTo(X(p[0]),Y(p[i]));P=1}g.stroke()}
  g.globalAlpha=1;for(const e of FL.EV)if(e.chip&&e.t>=R0[0]&&e.t<=R0[1]){g.fillStyle='#e8cfa0';g.fillRect(X(e.t)-1,y0-5,2,5)}
  const px=clamp(X(t),x0,w-4);g.strokeStyle='#f3efe6';g.lineWidth=1;g.beginPath();g.moveTo(px,18);g.lineTo(px,y0);g.stroke();
  c.setAttribute('aria-valuetext',`${clock(t)}，${phase(t)}`)}

// ---- control
const snd=new Sound();
function hear(t){if(!snd.ctx)return;const f=FL,s=F.s,d=len(sub(s.p,F.C))*1000,near=F.mode!=='earth',mus=t<f.st[6]+60||f.ei&&t>f.sms||f.pdi&&t>f.pdi-60&&t<f.td+60||f.lo&&t>f.lo-60&&t<f.ins?'launch':f.loi&&t>f.loi[0]-3600&&t<f.tei[1]?'flyby':'cruise';snd.update({t,wet:0,play:S.play&&!drag&&effRate(t)<8,d:F.mode==='board'?12:d,h:s.b==='M'?300:Math.max(0,Math.max(s.h,len(F.C)-R)),near,ship:t>f.st[2]&&(F.k==='l'||t>f.st[2]),alive:!(f.sp&&t>f.sp),phase:mus})}
function direct(e){if(live())return;ORB.follow.sy=1;if(!$('auto').checked)return;S.tgt=e.g;setView(e.v,1);for(const k in ORB){ORB[k].fov=null}ORB.follow.z=ORB.earth.z=null;ORB.tower.yaw=ORB.tower.pitch=ORB.board.yaw=ORB.board.pitch=0;ORB.follow.yaw=2.25;ORB.follow.pitch=.1}
function seek(t,show){S.t=clamp(t,TS(),TEND);snap=true;const L=FL.EV,e=L.find(e=>Math.abs(e.t-S.t)<=6&&e.chip);if(show&&e){say(e.text);direct(e)}else $('cap').style.opacity=0;S._e=L.findIndex(e=>e.t>S.t+(show?6:.5));if(S._e<0)S._e=L.length}
function say(s){if(live())return;$('cap').textContent=s;$('cap').style.opacity=1;lastCap=performance.now()}
function setPlay(p){S.play=p;$('play').innerHTML=p?PAUSE:PLAY;$('play').setAttribute('aria-label',p?'暫停':'播放')}
function setView(v,auto){if(!auto){$('auto').checked=false;ORB.follow.sy=1}S.view=v;snap=true;document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
// picture levels: [pixel ratio, most megapixels, smoke scale, most smoke kilopixels, smoke step, most steps, redraw smoke every n frames, antialiasing]
const LEV=[[2,5,.5,560,1,140,1,4],[1.25,2.6,.36,300,1.15,120,1,4],[.75,1.3,.32,130,1.4,90,1,4],[.62,.7,.3,60,1.8,70,2,0],[.45,.35,.3,26,2.4,50,3,0]],QL={'2':0,'1.25':1,'.75':2};let lvl=1;
function size(){W=innerWidth;H=innerHeight;DK=S.started?$('deck').offsetHeight:0;CH=live()&&W<=600?$('cast').offsetHeight+60:0;document.documentElement.style.setProperty('--dk',DK+'px');const Q=LEV[lvl];gl.setPixelRatio(Math.min(Q[0],(devicePixelRatio||1)*1.5,Math.sqrt(Q[1]*1e6/(W*H))));gl.setSize(W,H,false);LS.vol=Q[2];LS.cap=Q[3]*1e3;LS.u.cs.value=Q[4];LS.u.mx.value=Q[5];LS.skip=Q[6];if(LS.A.samples!==Q[7]){LS.A.samples=Q[7];LS.A.dispose()}LS.size(cv.width,cv.height);if(stars)stars.material.uniforms.pr.value=gl.getPixelRatio()}
function zoom(k){const v=F?F.mode:S.view,o=ORB[v];if(v==='tower')o.fov=clamp((o.fov||F.fov)*k,.2,75);else if(v==='follow')o.z=clamp((o.z||F.z*1000)*k,6,4e6);else if(v==='earth')o.z=clamp((o.z||F.z)*k,2200,1.6e6)}
async function need(n){const M_=Promise.all([[4,6,7,8].includes(n)?0:dressLM(VE),n===9||n>10&&n!==13?dressSuits(VE):0]);if(location.hash==='#test')await M_; // the detailed models may arrive later: the flight need not wait for them
  if(!CACHE[n]){const d=await json(`data/a${p2(n)}.json`);for(const k of['c','l'])for(const s of d[k]){s.d=Float64Array.from(s.d);s.t0=s.d[0];s.t1=s.d[s.d.length-7]}CACHE[n]=d}if(FLIGHTS[n-4].td)await MN.load(tex,n)}
async function fly(n,go=true){$('pick').inert=true;const b=$('pick').querySelector(`[data-n="${n}"]`);if(b&&go)b.classList.add('wait');try{await need(n)}finally{$('pick').inert=false;b&&b.classList.remove('wait')}use(n);seek(TS());say(FL.sum);if(go){begin();setPlay(true)}}
const SITE={11:[.67416,23.47314,-1927],12:[-3.0128,-23.4219,-1424],14:[-3.64589,-17.47194,-1062],15:[26.13239,3.6333,-1926],16:[-8.9734,15.5011,14],17:[20.1911,30.7723,-2628]};
// put flight n (already loaded) on stage
function use(n){const f=FLIGHTS[n-4];if(FL===f)return;D=CACHE[n];FL=f;f.T0=D.T0;f.eoi=D.c[0].t1;const s=SITE[n];if(s){[f.la,f.lo_,f.z0]=s;MN.use(n,s[2])}f.un5=n===5;f.ins0=n===9?3.44e5:n===10?370502:0;f.apo=n===4?18092:n===6?22204:0;memoS.t=memoP.c.t=memoP.l.t=mx_.t=NaN;snap=true;drag=null;LS.use(f.pad);
  TEND=f.sp?f.sp+70:f.end;const w=[[TS()-1,f.st[2]+16]];for(const e of f.EV)w.push([e.t-6,e.t+(e.v==='tower'&&e.g==='l'?16:12)]);if(f.sp)w.push([f.sp-25,TEND]);if(f.td)w.push([f.td-60,f.td+14],[f.lo-10,f.lo+34]);if(f.dkl)w.push([f.dkl-70,f.dkl+10]);WIN=w;
  ZON=[[0,f.eoi,14]];if(f.tli)ZON.push([f.tli[0],f.tli[1],24]);if(f.dk)ZON.push([f.cs,f.dk,n===14?120:28]);if(f.pdi)ZON.push([f.pdi,f.td,9],[f.lo,f.ins,16]);if(f.loi)ZON.push([f.loi[0],f.loi[1],30]);if(f.sp)ZON.push([f.ei,f.dr,14],[f.dr,f.sp,12]);if(f.dkl)ZON.push([f.dkl-1500,f.dkl,60]);if(n===9)ZON.push([f.un,f.dkl,900]);for(const[a,b]of f.B)ZON.push([a,b,30]);
  PH=[[TS(),f.eoi+60,'E']];const add_=(t,b)=>PH.push([PH[PH.length-1][1],t,b]);if(f.tli&&n!==4){add_(f.tli[0]-300,'E');add_(f.ej?f.ej+3600:f.cs+7200,'E');if(f.loi){add_(f.loi[0]-3600,'E');if(f.pdi){add_(f.un,'M');add_(f.pdi-900,'M');add_(f.td+240,'M');add_(f.lo-300,'M');add_(f.ins+240,'M');add_(f.dkl+1800,'M')}add_(f.tei[1]+3600,'M')}add_(f.ei-600,'E')}else if(f.sp)add_(f.ei-600,'E');add_(TEND,'E');
  TR.length=0;const B0=base_(0);for(let t=0;t<=f.st[2]+40;t++){const p=loc(base_(t),samp('c',t).p);TR.push(p)}LS.setTrail(trail,f.st[1]);CL=clouds();paths();
  const E1=[],E2=[],T=f.v==='v';E1.push([-8.9,T?33:20],[f.st[1],0]);const add2=(a,b,q)=>E2.push([a,q],[b,0]);if(T){add2(f.st[2]+1.7,f.st[5],3);add2(f.st[5]+4,f.st[6],2)}else add2(f.st[2]+1.4,f.st[6],2);if(f.tli)add2(f.tli[0],f.tli[1],2);for(const q of['loi','tei'])if(f[q])add2(...f[q],1.6);for(const[a,b]of f.B)add2(a,b,1.2);if(f.pdi){add2(f.pdi,f.td,1.3);add2(f.lo,f.ins,1)}E2.sort((a,b)=>a[0]-b[0]);
  snd.flight({eb:E1,es:E2,sep:f.st[2],bangs:[[f.st[5]+.6,.9],[f.st[3]||1e9,.6],[f.st[4]||1e9,.8],[f.cs,.7],[f.dk||1e9,.8],[f.un||1e9,.5],[f.dkl||1e9,.8],[f.bang||1e9,1.4],[f.sms||1e9,.7],[f.dr||1e9,.8],[f.mn||1e9,.7],[f.sp||1e9,1.1],...(n===12?[[36.5,1.4],[52,1.3]]:[])]});
  $('ttl').textContent=f.title;$('veh').textContent=`${f.lift.slice(0,10).replaceAll('-','/')}　${f.crew}`;const tb=$('tg').children;tb[0].textContent=f.cm||'指揮艙';tb[1].textContent=f.lm||'登月小艇';$('tg').hidden=!(f.lm&&f.un);
  $('jump').innerHTML=f.EV.map((e,i)=>e.chip?`<button data-i="${i}">${e.chip}</button>`:'').join('');$('jump').scrollLeft=0;S.tgt='c';S.rate=0;$('rate').value=0;ORB.follow.yaw=2.25;ORB.follow.pitch=.1;for(const k in ORB)ORB[k].fov=null;ORB.follow.z=ORB.earth.z=null;ORB.tower.yaw=ORB.tower.pitch=0;S._e=0;
  setView('tower',1);document.title=`${f.title} - 阿波羅歷次任務模擬`}
let show=null,held=0;const live=()=>show&&show.on;
function leave(quiet){if(!live())return;show.stop();S.rate=0;$('rate').value=0;$('auto').checked=true;S._e=FL.EV.findIndex(e=>e.t>S.t+.5);if(S._e<0)S._e=FL.EV.length;if(!quiet)say('已離開轉播，現在由你操作。')}
// the broadcast visits all 14 flights: wait only for this chapter and the next, fetch the rest while it runs
const has=n=>CACHE[n]&&(!FLIGHTS[n-4].td||MN.P[n]),toShow=i=>{const c=show.D.ch,a=c[i][1],b=c[i+1]?c[i+1][1]+c[i+1][2]:1e9;return[...new Set(show.K.filter(k=>k[0]>=a-.5&&k[0]<b).map(k=>k[1]))]};
async function onair(i){if(!show||!show.D)return;const B=[$('go2'),$('live'),$('shch')];for(const b of B)b.disabled=true;show.halt();setPlay(false);try{await Promise.all(toShow(i).map(need))}catch(e){console.error(e);$('load').textContent='轉播載入失敗，請檢查網路後再試一次。';return}finally{for(const b of B)b.disabled=false}$('load').textContent='';begin();show.start(i);(async()=>{for(const n of show.N)await need(n).catch(()=>{})})()}
function onUse(n){if(has(n))return use(n);if(!held){held=1;setPlay(false);need(n).then(()=>{held=0;if(live())setPlay(true)},()=>{held=0})}}
function begin(){$('start').hidden=true;document.body.classList.remove('intro');if(!S.started){S.started=true;try{snd.start()}catch(e){console.error(e)}}size()}
function picker(){leave(1);setPlay(false);document.body.classList.add('intro');$('start').hidden=false;$('back').hidden=!S.started;$('pick').querySelector(`[data-n="${FL?FL.n:11}"]`)?.focus()}
function controls(){
  const P0=(()=>{try{return JSON.parse(localStorage.getItem('apsound'))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem('apsound',JSON.stringify({fx:$('sfx').checked,mu:$('mus').checked,vol:+$('vol').value}))}catch(e){}};
  $('sfx').checked=P0.fx??true;$('mus').checked=P0.mu??true;$('vol').value=P0.vol??70;snd.set('fx',$('sfx').checked);snd.set('mu',$('mus').checked);snd.set('vol',$('vol').value/100);
  $('sfx').onchange=e=>{snd.set('fx',e.target.checked);keep()};$('mus').onchange=e=>{snd.set('mu',e.target.checked);keep()};$('vol').oninput=e=>{snd.set('vol',e.target.value/100);keep()};
  addEventListener('pointerdown',e=>{if($('set').open&&!$('set').contains(e.target))$('set').open=false});
  $('pick').innerHTML=FLIGHTS.map(f=>`<button data-n="${f.n}" data-kd="${KIND(f)}"><b>${f.n} 號</b><time>${f.lift.slice(0,10).replaceAll('-','/')}</time><em>${KIND(f)}${f.site?'，'+f.site:''}</em><span>${f.sum}</span></button>`).join('');
  $('pick').onclick=e=>{const b=e.target.closest('button');if(b)fly(+b.dataset.n)};$('back').onclick=()=>{begin();setPlay(true)};$('other').onclick=picker;
  $('views').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('');$('views').onclick=e=>{const v=e.target.dataset.v;if(v)setView(v)};
  $('tg').onclick=e=>{const k=e.target.dataset.k;if(k){$('auto').checked=false;S.tgt=k;snap=true;ORB.follow.z=null;ORB.tower.fov=null;ORB.tower.yaw=ORB.tower.pitch=0}};
  $('jump').onclick=e=>{const i=e.target.dataset.i;if(i===undefined)return;leave();const v=FL.EV[+i];$('auto').checked=true;S.rate=0;$('rate').value=0;seek(v.t-(v.t>8?4:v.t===0?10:0),v.t!==0);if(v.t===0){direct(v);S._e=0}setPlay(true)};
  $('auto').onchange=e=>{if(e.target.checked){const L=FL.EV.filter(e=>e.t<=S.t+4);if(L.length)direct(L[L.length-1])}};
  $('live').onclick=$('go2').onclick=()=>onair(0);$('shx').onclick=()=>leave();$('shch').onchange=e=>onair(+e.target.value);
  $('play').onclick=()=>{if(S.t>=TEND)seek(TS());setPlay(!S.play)};$('rate').oninput=e=>{const v=+e.target.value;leave();$('rate').value=v;S.rate=v};$('q').onchange=()=>{blv=lvl=QL[$('q').value];slowT=0;hold=0;ups=0;size()};
  $('range').onclick=e=>{const d=e.target.dataset;if(d.r)S.range=S.range==='all'?'auto':'all';if(d.q)S.q=d.q;for(const b of $('range').children)b.setAttribute('aria-pressed',b.dataset.r?S.range==='all':b.dataset.q===S.q)};
  $('about').onclick=$('about2').onclick=()=>$('src').showModal();$('close').onclick=()=>$('src').close();
  const c=$('chart'),to=e=>{const Q=drag,r=c.getBoundingClientRect();seek(Q[0]+(e.clientX-r.left-c._x0)/(r.width-c._x0-4)*(Q[1]-Q[0]))};c.onpointerdown=e=>{leave();drag=c._R;c.setPointerCapture(e.pointerId);to(e)};c.onpointermove=e=>drag&&to(e);c.onpointerup=c.onpointercancel=()=>drag=null;
  c.onkeydown=e=>{const d={ArrowLeft:-10,ArrowRight:10,PageDown:-600,PageUp:600}[e.key];if(d){e.preventDefault();e.stopPropagation();leave();seek(S.t+d)}};
  const P=new Map();let pinch=0;cv.onpointerdown=e=>{if(live())show.spin=null;P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom(pinch/d);pinch=d;return}const v=F.mode,o=ORB[v];if(v==='tower'||v==='board'){const q=F.fov/900;o.yaw=clamp(o.yaw-dx*q*1.6*RAD*8,-3.2,3.2);o.pitch=clamp(o.pitch+dy*q*1.6*RAD*8,-1.4,1.4)}else{o.yaw-=dx*.006;o.pitch=clamp(o.pitch+dy*.005,-1.45,1.45)}};
  cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pinch=0};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))};
  addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='checkbox'||$('src').open||!S.started||!$('start').hidden)return;if(e.code==='Space'){if(/BUTTON|SUMMARY|INPUT/.test(e.target.tagName))return;e.preventDefault();$('play').click()}else if(e.key>='1'&&e.key<='4')setView(VIEWS[e.key-1][0]);else if(e.key==='c'||e.key==='l')$('tg').querySelector(`[data-k=${e.key}]`).click();else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){leave();S.rate=clamp(S.rate+(e.key==='ArrowRight'?50:-50),0,1000);$('rate').value=S.rate}});
  addEventListener('resize',size)}
let last=0,slowT=0,hold=0,lost=0,good=0,ups=0,blv=1;
function frame(now){const raw=(now-last)/1000||0,dt=Math.min(.1,raw);last=now;if(lost){requestAnimationFrame(frame);return}
  // too slow for this graphics card, or something else is using it: step the picture down at once instead of letting the show freeze. One long frame is ignored (tab switch, first frame).
  if(S.play&&!document.hidden&&raw<20){hold=raw>.3?hold+1:0;slowT=raw>.036?slowT+Math.min(raw,1):Math.max(0,slowT-raw*.7);if(lvl<LEV.length-1&&(hold>=2||slowT>1.6)){lvl=hold>=2?Math.min(LEV.length-1,lvl+2):lvl+1;hold=0;slowT=0;good=0;size()}
    // running easily again for a while: take back one level, a few times at most
    good=raw<.022?good+raw:Math.max(0,good-raw*4);if(good>9&&lvl>blv&&ups<4){lvl--;ups++;good=0;size()}}
  if($('start').hidden||!S.started)step(dt);requestAnimationFrame(frame)}
function step(dt){if(live()){const T_=show.tick(dt,S.play);if(!held)S.t=clamp(T_,-3600,TEND);}
  else if(S.play&&!drag){for(let i=0;i<8;i++)S.t=Math.min(TEND,S.t+effRate(S.t)*dt/8);if(S.t>=TEND){S.t=TEND;setPlay(false);say(FL.sum)}
    while(S._e<FL.EV.length&&FL.EV[S._e].t-(FL.EV[S._e].chip?4:0)<=S.t){const e=FL.EV[S._e++];say(e.text);direct(e)}}
  if(performance.now()-lastCap>9000&&S.play)$('cap').style.opacity=0;draw(dt);hear(S.t);if(uiN++%4===0)ui(S.t)}
async function json(u){const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()}
async function boot(){
  $('real').innerHTML=REAL.map(x=>`<li>${x}</li>`).join('');$('sim').innerHTML=SIM.map(x=>`<li>${x}</li>`).join('');controls();size();$('go').onclick=()=>fly(11);show=new Show({S,ORB,snd,setView,setPlay,size,say,use:onUse,flight:()=>FL.n,snap:()=>{snap=true}});show.load().catch(e=>console.error(e));
  const big=gl.capabilities.maxTextureSize>=8192;const[st,co]=await Promise.all([json('data/stars.json'),json('data/constellations.json'),fly(11,false),LS.load(tex),tex(big?'earth_day.webp':'earth_day_4k.webp').then(x=>{if(x)earth.material.uniforms.day.value=x}),tex('earth_night.webp').then(x=>{if(x)earth.material.uniforms.night.value=x}),tex(big?'moon.webp':'moon_4k.webp').then(x=>{if(x)MN.gm.uniforms.col.value=x}),tex('moon_n.webp',1).then(x=>{if(x)MN.gm.uniforms.nrm.value=x})]);
  makeStars(st);makeCons(co);size();$('load').textContent='正在準備火焰和煙霧';await Promise.race([LS.warm().catch(e=>console.error(e)),new Promise(r=>setTimeout(r,25000))]);$('cap').style.opacity=0;$('load').textContent='';$('go').disabled=false;$('go2').disabled=!show.D;if(!show.D)show.load().then(()=>{$('go2').disabled=false}).catch(()=>{});$('pick').inert=false;
  window.sim={show,onair,leave,use,need,S,ORB,FLIGHTS,fly,step,seek,setView,setPlay,state,samp,draw,ui,LS,MN,VE,gl,snd,THREE,effRate,scene,cam,size,get F(){return F},get D(){return D},get FL(){return FL},get TEND(){return TEND},site_,base_,sea_,sunU,loc,moonP,dot,sub,len,csmAx,lmAx};
  if(location.hash.includes('test'))return;draw(0);requestAnimationFrame(frame)}
boot().catch(e=>{console.error(e);$('load').textContent='載入失敗，請重新整理頁面。'});
