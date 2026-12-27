// Where everything is at time t. Doubles in km and km/s, axes of the ecliptic of J2000, origin at the Sun. t: SI seconds since liftoff.
import {K,SITES} from './content.js';
import {PAT} from './ryugu.js';
export const R=6371.0088,RE=6378.137,RP=6356.752,RAD=Math.PI/180,WE=7.2921159e-5,EPS=23.4392911*RAD,D=86400;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return mul(a,1/l)},lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
export const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9*(len(v)+1e-9)?unit(cross(n,[.3,.9,.1])):unit(w)};
export const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};
export const ll=(la,lo)=>[Math.cos(la*RAD)*Math.cos(lo*RAD),Math.cos(la*RAD)*Math.sin(lo*RAD),Math.sin(la*RAD)];
export const toI=(X,q)=>add(add(mul(X[0],q[0]),mul(X[1],q[1])),mul(X[2],q[2])),toF=(X,p)=>[dot(X[0],p),dot(X[1],p),dot(X[2],p)];
const q2e=v=>{const c=Math.cos(EPS),s=Math.sin(EPS);return[v[0],c*v[1]+s*v[2],-s*v[1]+c*v[2]]};
let TK=null,ION=[];export const setData=(d,ion)=>{TK=d.tracks;ION=ion;for(const k in TK){const a=TK[k];a.n=a.t.length;a.i=0}};
export const span_=k=>[TK[k].t[0],TK[k].t[TK[k].n-1]],knots=k=>TK[k];
export function tr(k,t){const a=TK[k],T=a.t;let i=a.i;if(!(T[i]<=t&&t<=T[i+1])){let lo=0,hi=a.n-1;while(hi-lo>1){const m=(lo+hi)>>1;T[m]<=t?lo=m:hi=m}i=a.i=lo}const A=a.s[i],B=a.s[i+1],H=T[i+1]-T[i],x=clamp((t-T[i])/H,0,1),x2=x*x,x3=x2*x,p=[0,0,0],v=[0,0,0];for(let j=0;j<3;j++){const u=A[j+3],w=B[j+3];p[j]=A[j]+(B[j]-A[j])*(3*x2-2*x3)+H*(u*(x3-2*x2+x)+w*(x3-x2));v[j]=(B[j]-A[j])/H*(6*x-6*x2)+u*(3*x2-4*x+1)+w*(3*x2-2*x)}return{p,v}}
// ---- turning bodies (IAU models)
const D0=2456994.5+(4*3600+22*60+4)/86400-2451545+(35+32.184)/86400;
const axes=(ra,de,W)=>{const z=[Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de)],n=[-Math.sin(ra),Math.cos(ra),0],m=cross(z,n),x=add(mul(n,Math.cos(W)),mul(m,Math.sin(W)));return[q2e(x),q2e(cross(z,x)),q2e(z)]};
export const earthX=t=>{const d=D0+t/D,T=d/36525;return axes(-.641*T*RAD,(90-.557*T)*RAD,((190.147+360.9856235*d)%360)*RAD)};
export const ryuguX=t=>{const d=D0+t/D;return axes(96.43*RAD,-66.39*RAD,((274.16225+1131.98280286*d)%360)*RAD)};
export const moonX=t=>{const d=D0+t/D;return axes(269.99*RAD,66.54*RAD,((38.32+13.17635815*d)%360)*RAD)};
export const POLE=ryuguX(0)[2];
export const earthP=t=>tr('earth@sun',t),ryuguP=t=>tr('ryugu@sun',t),moonP=t=>{const e=earthP(t),m=tr('moon@earth',t);return{p:add(e.p,m.p),v:add(e.v,m.v)}};
export const rloc=u=>1/Math.sqrt((u[0]*u[0]+u[1]*u[1])/(RE*RE)+u[2]*u[2]/(RP*RP));
export const geo=(la,lo)=>{const e2=1-(RP/RE)**2,s=Math.sin(la*RAD),N=RE/Math.sqrt(1-e2*s*s),n=ll(la,lo);return[N*n[0],N*n[1],N*(1-e2)*n[2]]};
// a local frame on the ground, relative to the Earth's centre
export const local=(la,lo,t)=>{const X=earthX(t),u=toI(X,ll(la,lo)),e=unit(cross(X[2],u));return{e,n:cross(u,e),u,o:toI(X,geo(la,lo))}};
export const loc=(B,p)=>{const d=sub(p,B.o);return[dot(d,B.e),dot(d,B.n),dot(d,B.u)]},glob=(B,q)=>add(B.o,add(mul(B.e,q[0]),add(mul(B.n,q[1]),mul(B.u,q[2]))));
// ---- ion engines: days on which the JPL trajectory shows a steady push
export function ion(t){let lo=0,hi=ION.length-1;if(hi<0||t<ION[0][0]-6e4||t>ION[hi][0]+6e4)return null;while(hi-lo>1){const m=(lo+hi)>>1;ION[m][0]<=t?lo=m:hi=m}const A=ION[lo],B=ION[hi];if(t-A[0]>6e4&&B[0]-t>6e4)return null;const k=clamp((t-A[0])/(B[0]-A[0]||1),0,1);if(B[0]-A[0]>4e5)return k<.5?{d:A.slice(1,4),a:A[4]}:{d:B.slice(1,4),a:B[4]};return{d:unit(lerp(A.slice(1,4),B.slice(1,4),k)),a:mix(A[4],B[4],k)}}
// smoothed thrust direction for the attitude, also between two runs
export function ionDir(t){let lo=0,hi=ION.length-1;if(hi<0)return null;t=clamp(t,ION[0][0],ION[hi][0]);while(hi-lo>1){const m=(lo+hi)>>1;ION[m][0]<=t?lo=m:hi=m}const A=ION[lo],B=ION[hi];return unit(lerp(A.slice(1,4),B.slice(1,4),clamp((t-A[0])/(B[0]-A[0]||1),0,1)))}
// ---- monotone curves through a few published heights
function pchip(P){const n=P.length,h=[],d=[],m=[];for(let i=0;i<n-1;i++){h.push(P[i+1][0]-P[i][0]);d.push((P[i+1][1]-P[i][1])/h[i])}m.push(d[0]);for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0)m.push(0);else{const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m.push((a+b)/(a/d[i-1]+b/d[i]))}}m.push(d[n-2]);return x=>{if(x<=P[0][0])return P[0][1];if(x>=P[n-1][0])return P[n-1][1];let i=0;while(P[i+1][0]<x)i++;const s=(x-P[i][0])/h[i],s2=s*s,s3=s2*s;return P[i][1]*(2*s3-3*s2+1)+h[i]*m[i]*(s3-2*s2+s)+P[i+1][1]*(3*s2-2*s3)+h[i]*m[i+1]*(s3-s2)}}
// ---- work at Ryugu. a: [seconds from the event, metres above the target]; lock: moving with the turning ground
const HP=20000,H=3600;
export const OPS=[
 {k:'boxc',t:K.boxc,a:[[-3.5*D,HP],[-1.2*D,6500],[2.5*D,6500],[5*D,HP]]},
 {k:'grav',t:K.grav,a:[[-15*H,HP],[-6*H,5400],[0,851],[5*H,6300],[13*H,HP]]},
 {k:'rov',t:K.rov,s:'rov',lock:[-900,60],a:[[-23*H,HP],[-12*H,5000],[-1800,130],[-600,58],[0,55],[60,55.4],[500,140],[3*H,3200],[15*H,HP]]},
 {k:'masc',t:K.masc,s:'masc',lock:[-900,40],a:[[-23*H,HP],[-12*H,5000],[-1800,130],[-600,58],[0,51],[60,51.4],[500,120],[2*H,3000],[34*H,3000],[46*H,HP]]},
 {k:'tmb',t:K.tmb,s:'td1',lock:[-1300,20],a:[[-23*H,HP],[-12*H,5000],[-1330,45],[-60,12.2],[0,12],[15,12.1],[120,45],[9*H,HP]]},
 {k:'con',t:K.con,a:[[-18*D,HP],[-5*D,107000],[0,110000],[5*D,107000],[18*D,HP]]},
 {k:'td1',t:K.td1,s:'td1',lock:[-1300,45],a:[[-65300,HP],[-48700,5000],[-6000,520],[-1330,45],[-900,20],[-560,8.6],[-130,8.5],[0,0],[1.6,.14],[6,2.9],[60,37.5],[31200,HP]]},
 {k:'sci',t:K.sci,s:'sci',lock:[-200,0],a:[[-22*H,HP],[-11*H,5000],[-1500,620],[0,500],[200,500]],
  path:[[0,.950,0],[90,.950,0],[420,.90,.50],[950,.62,1.55],[2532,-1.9,3.2],[2*H,-6,7],[1*D,-5,45],[5*D,40,75],[14*D,20.45,0]]},
 {k:'look',t:K.look,s:'sci',a:[[-17*H,HP],[-8*H,6000],[-900,1720],[0,1700],[1500,1730],[16*H,HP]]},
 {k:'tma',t:K.tma,s:'td2',lock:[-1500,20],a:[[-23*H,HP],[-12*H,5000],[-1500,36],[-60,9.1],[0,9],[15,9.1],[120,42],[9*H,HP]]},
 {k:'td2',t:K.td2,s:'td2',lock:[-1500,45],a:[[-81000,HP],[-43500,5000],[-6000,560],[-1520,30],[-900,14],[-600,8.6],[-130,8.5],[0,0],[1.6,.14],[6,2.9],[60,37.5],[31200,HP]]},
 {k:'rov2',t:K.rov2,a:[[-23*H,HP],[-9*H,4200],[0,1000],[700,1000],[14*H,HP]]}];
for(const o of OPS){o.f=pchip(o.a);o.t0=o.t+o.a[0][0];o.t1=o.t+(o.path?o.path[o.path.length-1][0]:o.a[o.a.length-1][0]);if(o.path)o.g=[1,2].map(i=>pchip(o.path.map(p=>[p[0],p[i]])))}
export const op=t=>OPS.find(o=>t>=o.t0&&t<=o.t1)||null;
let RY=null;export const setRyugu=r=>{RY=r};
export const e_=t=>unit(sub(earthP(t).p,ryuguP(t).p)); // from Ryugu to the Earth
// time that stands still before the lock, runs with the ground inside it, stands still again after it
const lockT=(o,t)=>{const q=260,[a,b]=[o.t+o.lock[0],o.t+o.lock[1]],s=(t,a)=>{const x=t-a;return x<-q?0:x>q?x:(x+q)*(x+q)/4/q},s2=(t,b)=>{const q=40,x=t-b;return x<-q?0:x>q?x:(x+q)*(x+q)/4/q};return a+s(t,a)-s2(t,b)};
const siteOf=o=>o.s==='sci'?SITES.sci:SITES[o.s];
export const siteD=k=>ll(...SITES[k]),radius=d=>RY?RY.radius(d)/1000:.448;
const dJ=t=>sub(tr('h@sun',t).p,ryuguP(t).p);
let app=null;
// probe relative to Ryugu's centre: p km, dir: outward, w: 0 far .. 1 close to a landing place, alt m
function rel(t){const e=e_(t);
  if(t<K.arr){app??=dJ(K.app);if(t<K.app){const j=dJ(t);return{p:j,dir:unit(j),w:0,alt:(len(j)-.448)*1000}}const x=(t-K.app)/(K.arr-K.app),d=HP/1000+.448+(len(app)-20.448)*Math.pow(1-x,1.9),u=unit(lerp(unit(app),e,sm(0,.8,x)));return{p:mul(u,d),dir:u,w:0,alt:(d-.448)*1000}}
  if(t>K.dep){const s=t-K.dep,d=20.448+s*1.0e-4+s*s*1.5e-10,own=mul(e,d),k=sm(3*D,45*D,s);const p=k>0?lerp(own,dJ(t),k):own;return{p,dir:unit(p),w:0,alt:(len(p)-.448)*1000}}
  const o=op(t);if(!o)return{p:mul(e,20.448),dir:e,w:0,alt:HP};
  const a=t-o.t;if(o.path&&a>0){const X0=toI(ryuguX(lockT(o,o.t)),ll(...siteOf(o))),s=perp(cross(POLE,X0),X0),p0=add(mul(X0,o.g[0](a)),mul(s,o.g[1](a))),k=sm(6*D,14*D,a),p=lerp(p0,mul(e,20.448),k);return{p,dir:unit(p),w:1-sm(900,30000,a),alt:(len(p)-.448)*1000,path:1}}
  const alt=o.f(a);if(!o.s)return{p:mul(e,.448+alt/1000),dir:e,w:0,alt,o,a};
  const w=1-sm(350,7000,alt),b=ll(...siteOf(o)),X=ryuguX(o.lock?lockT(o,t):o.t),g=toI(X,b),dir=w>=1?g:unit(lerp(e,g,w)),r=mix(.448,radius(b),w);return{p:mul(dir,r+alt/1000+.00166*w),dir,w,alt,o,a}}
// ---- the spacecraft
const M={t:NaN},PAD_=[30.40095,130.97759];
export function ship(t){if(M.t===t)return M.v;const E=earthP(t),RU=ryuguP(t);let p,v,o,vr,c,h,u,g=null;
  const e0=t<502000,e1=t>31347500&&t<31779300,e2=t>=189200300;
  if(t<0){const X=earthX(t);o=toI(X,geo(...PAD_));vr=cross(mul(X[2],WE),o);p=add(E.p,o);v=add(E.v,vr)}
  else if(e0||e1||e2){const q=tr(e0?'h@earth0':e1?'h@earth1':'h@earth2',t);o=q.p;vr=q.v;p=add(E.p,o);v=add(E.v,vr)}
  else if(t>K.app-40*D&&t<K.dep+70*D){g=rel(t);const a=rel(t-1).p,b=rel(t+1).p;vr=mul(sub(b,a),.5);p=add(RU.p,g.p);v=add(RU.v,vr);o=g.p}
  else{const q=tr('h@sun',t);p=q.p;v=q.v}
  const de=len(sub(p,E.p)),dr=len(sub(p,RU.p));
  if(de<1.6e6){c='E';o=sub(p,E.p);vr=sub(v,E.v);u=unit(o);h=len(o)-rloc(toF(earthX(t),u))}else if(g&&dr<6000){c='R';u=g.dir;h=g.alt/1000}else{c='S';o=p;vr=v;u=unit(p);h=len(p)}
  M.t=t;return M.v={t,p,v,o,vr,c,u,h,g,E:E.p,R:RU.p,de,dr}}
export const airV=(s,t)=>sub(s.vr,cross(mul(earthX(t)[2],WE),s.o)); // speed relative to the turning ground
// attitude: y away from Ryugu (antennas), x the ion engines, z the solar panels
export function shipAx(t){const s=ship(t),sun=unit(mul(s.p,-1));let y,z,x;
  if(t<K.sep+240){const f=airV(s,t),V=s.t<9?s.u:unit(lerp(s.u,unit(f),sm(9,30,t))),yy=unit(lerp(V,unit(s.vr),sm(150,500,t))),N=turn(unit(cross(s.u,s.vr)),s.u,-23*RAD*(1-sm(9,40,t))),zz=perp(N,yy);if(t<=K.sep)return{y:yy,z:zz,x:cross(yy,zz)};const k=sm(K.sep+40,K.sep+240,t);y=unit(lerp(yy,sun,k));z=perp(zz,y);return{y,z,x:cross(y,z)}}
  if(s.c==='R'||s.g){const e=e_(t),w=s.g.w,o=s.g.o;y=w>0?unit(lerp(e,s.g.dir,w)):e;z=perp(POLE,y);if(o&&o.k==='td1'){const a=t-o.t,k=sm(-420,-120,a)*(1-sm(2,14,a));if(k)y=turn(y,z,-10*RAD*k)}if(o&&o.k==='td2'){const a=t-o.t,k=sm(-420,-120,a)*(1-sm(2,14,a));if(k)y=turn(y,z,-3*RAD*k)}return{y,z,x:cross(y,z)}}
  if(t<K.sep+3*D){y=sun;z=perp([0,0,1],y);const w=perp(shipAx(K.sep+239).z,y);z=unit(lerp(w,z,sm(K.sep+240,K.sep+9000,t)));z=perp(z,y);return{y,z,x:cross(y,z)}}
  const a=ionDir(t);x=mul(a,-1);y=perp(sun,x);z=cross(x,y);return{x,y,z}}
export {rel};
