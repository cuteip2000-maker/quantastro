// Philae's three contacts with the comet. The flight data only gives a point every half minute between the bounces, so the
// seconds around each contact are rebuilt here from the published speeds and angles, on the ground that is really drawn.
import * as THREE from './lib/three.module.js';
const U=10,add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),lerp=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},perp=(a,n)=>unit(sub(a,mul(n,dot(a,n))));
const herm=(p,u,q,w,h,x)=>{const a=x*x,b=a*x;return add(add(mul(p,2*b-3*a+1),mul(u,h*(b-2*a+x))),add(mul(q,3*a-2*b),mul(w,h*(b-a))))};
const V=a=>new THREE.Vector3(...a);
const M=.001; // metres in km
export class Hop{
  // o: {CM, G, TC, track(t)->km in the comet frame, lander: Object3D, rest: Quaternion, sun(t)->unit vector in the comet frame}
  constructor(o){Object.assign(this,o);const{TC,G}=o;this.hull=[];const seen=new Set();o.lander.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(1)).join();if(!seen.has(k)){seen.add(k);this.hull.push(new THREE.Vector3().fromBufferAttribute(p,i))}}});
    const vel=(t,d)=>mul(sub(o.track(t+d),o.track(t-d)),1/(2*d));
    const c1=this.c1={t:TC.t1,n:G.sites.agilkia.n},cg=this.cg={t:TC.tg},c2=this.c2={t:TC.t2,n:G.sites.abydos.n};
    // first contact: 1 m/s, the lander's axis against its path, one foot first
    c1.p=o.track(TC.t1-.5);this.tris(c1,45);c1.g=this.drop(c1,c1.p);const vi=c1.vi=vel(TC.t1-20,6),z1=unit(mul(vi,-1)),x0=perp([.3,.8,-.2],z1);
    c1.qa=this.frame(z1,x0);c1.qf=this.frame(c1.n,perp(x0,c1.n));c1.ha=this.under(c1.qa,c1.n);c1.hf=this.under(c1.qf,c1.n);c1.P=add(c1.g,mul(c1.n,c1.ha));c1.off=sub(c1.P,o.track(TC.t1-.02));
    this.T1b=TC.t1+150;const e=o.track(this.T1b),dr=perp(sub(e,c1.g),c1.n),h=mul(perp(vi,c1.n),.05*M);
    c1.p1=add(add(c1.g,mul(c1.n,c1.hf-.13*M)),mul(h,.6));c1.p2=add(add(c1.p1,mul(c1.n,.16*M)),mul(dr,.14*M));c1.vo=add(mul(dr,.28*M),mul(c1.n,.17*M));c1.ve=vel(this.T1b,8);c1.pe=e;c1.dr=dr;
    // the graze at the crater rim
    cg.p=o.track(TC.tg);const r=o.CM.ground(cg.p);cg.n=r?unit(r.n):unit(cg.p);this.tris(cg,45);{const s=[];for(let i=0;i<cg.L.length;i+=9){const q=cg.L,a=[q[i],q[i+1],q[i+2]];if(len(sub(a,cg.p))<12*M){const e=sub([q[i+3],q[i+4],q[i+5]],a),f=sub([q[i+6],q[i+7],q[i+8]],a);let m=cross(e,f);if(dot(m,cg.n)<0)m=mul(m,-1);s.push(m)}}if(s.length)cg.n=unit(s.reduce(add))}
    cg.g=this.drop(cg,cg.p);cg.off=add(sub(cg.g,cg.p),mul(cg.n,.78*M));cg.dr=perp(vel(TC.tg+15,8),cg.n);
    // second touchdown: on its side against an ice boulder, pressed 0.25 m into it
    const F=G.sites.abydos,f=F.f,s=cross(c2.n,f),z=new THREE.Vector3(0,0,1).applyQuaternion(o.rest),ax=V(cross([z.x,z.y,z.z],c2.n)).normalize();c2.q=new THREE.Quaternion().setFromAxisAngle(ax,.85).multiply(o.rest);
    c2.p=add(F.foot,add(add(mul(f,24*M),mul(s,17*M)),mul(c2.n,3*M)));this.tris(c2,48);c2.g=this.drop(c2,c2.p);c2.h=this.under(c2.q,c2.n);c2.P=add(c2.g,mul(c2.n,c2.h));c2.a=TC.t2-60;c2.pa=o.track(c2.a);c2.va=vel(c2.a,8);c2.dr=perp(mul(sub(c2.pa,c2.P),-1),c2.n);c2.vi=add(mul(c2.dr,.11*M),mul(c2.n,-.19*M));
    c2.b=TC.t2+3;c2.P1=add(add(c2.P,mul(c2.n,-.2*M)),mul(c2.dr,.12*M));c2.P2=add(c2.P1,mul(c2.n,.2*M));
    // the last drift must clear the rocks that are drawn: raise its arc until it does
    for(c2.top=3.5;c2.top<14;c2.top+=.5){let ok=true;for(let i=3;i<=22&&ok;i++){const p=this.arc(i/25);const g=this.drop(c2,p,30);if(dot(sub(p,g),c2.n)<1.15*M)ok=false}if(ok)break}
    c2.hs=[];for(let i=0;i<=24;i++){const p=this.arc(i/24);c2.hs.push(dot(sub(p,this.drop(c2,p,30)),c2.n)*1e3)}
    for(const c of[c1,cg,c2])this.stand(c);this.marks()}
  arc(x){const{c2,G}=this,B=G.philae.at,p=lerp(c2.P2,B,x);return add(p,mul(c2.n,4*c2.top*M*x*(1-x)))}
  frame(z,x){return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(x),V(cross(z,x)),V(z)))}
  under(q,n){const m=V(n).applyQuaternion(q.clone().invert());let b=0;for(const v of this.hull)b=Math.min(b,v.dot(m));return -b*M}
  low(q,n){const m=V(n).applyQuaternion(q.clone().invert());let b=9,r=null;for(const v of this.hull){const d=v.dot(m);if(d<b){b=d;r=v}}r=r.clone().applyQuaternion(q);return mul([r.x,r.y,r.z],M)}
  // triangles really drawn within R metres of a contact (outside the holes cut for finer pieces)
  tris(c,R){const L=[],r=R*M;for(const o of this.CM.grp.children){const g=o.geometry,u=o.material.uniforms;if(!u||!u.ctr||!g.index)continue;const k=u.ctr.value,P=g.attributes.position.array,I=g.index.array,h=u.hole?u.hole.value.map((v,i)=>[v.x,v.y,v.z,u.holeR.value[i]]).filter(v=>v[3]>0):[];
      const x=c.p[0]-k.x,y=c.p[1]-k.y,z=c.p[2]-k.z;for(let i=0;i<I.length;i+=3){const a=I[i]*3;if(Math.abs(P[a]-x)>r||Math.abs(P[a+1]-y)>r||Math.abs(P[a+2]-z)>r)continue;const b=I[i+1]*3,d=I[i+2]*3,q=[P[a]+k.x,P[a+1]+k.y,P[a+2]+k.z];if(h.some(v=>Math.hypot(q[0]-v[0],q[1]-v[1],q[2]-v[2])<v[3]))continue;L.push(...q,P[b]+k.x,P[b+1]+k.y,P[b+2]+k.z,P[d]+k.x,P[d+1]+k.y,P[d+2]+k.z)}}c.L=new Float64Array(L)}
  ray(c,o,d,max){const L=c.L;let best=max;for(let i=0;i<L.length;i+=9){const ax=L[i]-o[0],ay=L[i+1]-o[1],az=L[i+2]-o[2],ex=L[i+3]-L[i],ey=L[i+4]-L[i+1],ez=L[i+5]-L[i+2],fx=L[i+6]-L[i],fy=L[i+7]-L[i+1],fz=L[i+8]-L[i+2],hx=d[1]*fz-d[2]*fy,hy=d[2]*fx-d[0]*fz,hz=d[0]*fy-d[1]*fx,D=ex*hx+ey*hy+ez*hz;if(Math.abs(D)<1e-20)continue;const u=-(ax*hx+ay*hy+az*hz)/D;if(u<0||u>1)continue;const kx=ey*az-ez*ay,ky=ez*ax-ex*az,kz=ex*ay-ey*ax,v=(d[0]*kx+d[1]*ky+d[2]*kz)/D;if(v<0||u+v>1)continue;const t=(fx*kx+fy*ky+fz*kz)/D;if(t>0&&t<best)best=t}return best}
  drop(c,p,up=12){const o=add(p,mul(c.n,up*M)),d=mul(c.n,-1),t=this.ray(c,o,d,1);return t<1?add(o,mul(d,t)):p}
  // where to watch from: a clear line to the lander, light from the side
  stand(c){const s=perp(this.sun(c.t),c.n),q=cross(c.n,s),dr=c.dr,T=[-14,-5,0,4,10,20,30].map(d=>add(this.path(c.t+d),mul(c.n,.15*M)));let best=-9;const z=12*M;
    for(let i=0;i<48;i++){const a=i*Math.PI/24,d=add(mul(s,Math.cos(a)),mul(q,Math.sin(a)));for(const el of[.2,.34,.5]){const E=add(add(c.g,mul(c.n,.8*M)),add(mul(d,z*Math.cos(el)),mul(c.n,z*Math.sin(el))));let k=0;for(const p of T){const v=sub(p,E),l=len(v);if(this.ray(c,E,mul(v,1/l),l)>=l-.7*M)k++}
      const lit=Math.cos(a-.95*Math.sign(Math.sin(a)||1)),side=1-Math.abs(dot(d,dr)),g=this.drop(c,E,30),cl=dot(sub(E,g),c.n)/M,sc=k*2+lit*2.2+side*1.8-(el-.2)*1.2-(cl<.8?6:0);if(sc>best){best=sc;c.d=d;c.el=el;c.see=k}}}c.f=mul(c.d,-1)}
  near(t){const{TC}=this;return t<(TC.t1+TC.tg)/2?this.c1:t<(TC.tg+TC.t2)/2?this.cg:this.c2}
  // how much the camera stays by the contact instead of flying along
  hold(t){const d=t-this.near(t).t,c=this.near(t);return c===this.c1?sm(-16,-6,d)*(1-sm(11,44,d)):c===this.cg?sm(-22,-8,d)*(1-sm(14,60,d)):sm(-40,-12,d)*(1-sm(16,60,d))}
  path(t,p){const{TC,c1,cg,c2}=this;p=p||this.track(t);
    if(t<TC.t1)return add(p,mul(c1.off,sm(TC.t1-240,TC.t1-40,t)));
    if(t<this.T1b){const s=t-TC.t1;if(s<.6)return herm(c1.P,c1.vi,c1.p1,mul(c1.dr,.08*M),.6,s/.6);if(s<1.8)return herm(c1.p1,mul(c1.dr,.08*M),c1.p2,c1.vo,1.2,(s-.6)/1.2);const h=150-1.8;return herm(c1.p2,c1.vo,c1.pe,c1.ve,h,(s-1.8)/h)}
    if(t<c2.a){const w=Math.max(0,1-Math.abs(t-TC.tg)/50);return w?add(p,mul(cg.off,w)):p}
    if(t<TC.t2)return herm(c2.pa,c2.va,c2.P,c2.vi,60,(t-c2.a)/60);
    if(t<c2.b){const s=t-TC.t2;return s<1.2?herm(c2.P,c2.vi,c2.P1,[0,0,0],1.2,s/1.2):herm(c2.P1,[0,0,0],c2.P2,mul(sub(this.arc(.01),c2.P2),100/(TC.t3-c2.b)),1.8,(s-1.2)/1.8)}
    if(t<TC.t3)return this.arc((t-c2.b)/(TC.t3-c2.b));return p}
  high(t,h){const{TC,c1,cg,c2}=this,H=c=>Math.max(0,dot(sub(this.path(t),c.g),c.n)*1e3);
    if(t>TC.t1-240&&t<TC.t1)return Math.max(0,H(c1)-c1.ha*1e3);if(t>=TC.t1&&t<TC.t1+20)return Math.max(0,H(c1)-c1.hf*1e3);if(t<TC.t1+60&&t>TC.t1){const w=sm(TC.t1+20,TC.t1+60,t);return Math.max(0,H(c1)-c1.hf*1e3)*(1-w)+h*w}
    if(Math.abs(t-TC.tg)<50){const w=1-Math.abs(t-TC.tg)/50;return h*(1-w)+w*Math.max(0,H(cg)-.78)}
    if(t>c2.a&&t<TC.t2)return h*(1-sm(c2.a,TC.t2-30,t))+Math.max(0,H(c2)-c2.h*1e3)*sm(c2.a,TC.t2-30,t);
    if(t>=TC.t2&&t<TC.t3){const x=Math.max(0,(t-c2.b)/(TC.t3-c2.b))*24,i=Math.min(23,Math.floor(x));return Math.max(0,c2.hs[i]+(c2.hs[i+1]-c2.hs[i])*(x-i)-c2.h*1e3)}return h}
  // attitude in the comet frame, given the measured one before the landing and the two running angles
  att(t,meas,spa,tum){const{TC,c1,c2}=this,Q=new THREE.Quaternion(),X=new THREE.Quaternion();
    if(t<TC.t1)return Q.copy(meas).slerp(c1.qa,sm(TC.t1-1500,TC.t1-400,t));
    if(t>=TC.t3)return Q.copy(this.rest);
    if(t<TC.t2){const s=t-TC.t1;Q.copy(c1.qa).slerp(c1.qf,sm(0,.55,s));Q.multiply(X.setFromAxisAngle(new THREE.Vector3(0,0,1),spa));
      const w=.16*sm(.8,30,s);if(w)Q.premultiply(X.setFromAxisAngle(V(cross(c1.n,c1.dr)),-w));if(t>TC.tg)Q.premultiply(X.setFromAxisAngle(new THREE.Vector3(.62,.55,-.56).normalize(),tum));return Q.slerp(c2.q,sm(TC.t2-75,TC.t2-8,t))}
    return Q.copy(c2.q).slerp(this.rest,sm(TC.t2+1.5,TC.t3-4,t))}
  // dust thrown up by the feet, the feet's marks, and the bright ice laid open at the second touchdown
  marks(){const g=this.grp=new THREE.Group();g.scale.setScalar(U);this.dust=[];let s=97;const R=()=>(s=s*16807%2147483647)/2147483647;
    const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`,LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
    const puff=(c,n,at,sp,up,col)=>{const o=c.g,P=new Float32Array(n*3),W=new Float32Array(n*3),K=new Float32Array(n),a=perp(c.dr,c.n),b=cross(c.n,a);
      for(let i=0;i<n;i++){const f=at[i%at.length],th=R()*6.283,v=sp*(.15+R()**2),q=[0,1,2].map(k=>f[k]-o[k]);const d=add(add(mul(a,Math.cos(th)*v+.04),mul(b,Math.sin(th)*v)),mul(c.n,up*(.1+R()**1.6)));const j=[R()-.5,R()-.5,R()-.5];for(let k=0;k<3;k++){P[i*3+k]=q[k]+j[k]*.25*M;W[i*3+k]=d[k]*M}K[i]=R()}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('w',new THREE.BufferAttribute(W,3));G.setAttribute('k',new THREE.BufferAttribute(K,1));
      const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{s:{value:0},h:{value:800},c:{value:new THREE.Color(col)},lit:{value:1}},vertexShader:LV+`attribute vec3 w;attribute float k;uniform float s,h;varying float a;void main(){float r=(.03+.07*k)*(1.+s*.1);vec4 q=modelViewMatrix*vec4(position+w*s*(1.-.18*s/(s+20.)),1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(r*${(M*U).toFixed(4)}*h*projectionMatrix[1][1]/-q.z,1.,h*.09);a=(.10+.34*(1.-k))*smoothstep(0.,.25,s)*exp(-s/22.);\n#include <logdepthbuf_vertex>\n}`,
        fragmentShader:LF+`uniform vec3 c;uniform float lit;varying float a;void main(){\n#include <logdepthbuf_fragment>\n float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*lit,a*(1.-smoothstep(.1,1.,r)));\n#include <colorspace_fragment>\n}`});
      const p=new THREE.Points(G,m);p.position.set(...o);p.frustumCulled=false;p.renderOrder=3;p.t=c.t;g.add(p);this.dust.push(p)};
    const{c1,c2,cg}=this,feet=[[1.7,0],[-.45,1.17],[-.45,-1.22]].map(([x,y])=>{const v=new THREE.Vector3(x,y,-.6).applyQuaternion(c1.qf),q=add(add(c1.g,mul(c1.n,c1.hf)),mul([v.x,v.y,v.z],M));return this.drop(c1,q)});
    puff(c1,1600,feet,.42,.2,'#8d877f');puff(cg,400,[cg.g],.3,.16,'#8d877f');const hit=this.drop(c2,add(c2.P,this.low(c2.q,c2.n)));puff(c2,700,[hit,add(hit,mul(c2.dr,.3*M)),c2.g],.3,.2,'#b9b9b8');
    const spot=(c,p,r,col,al,t)=>{const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color(col)},a:{value:al}},polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,side:THREE.DoubleSide,vertexShader:LV+`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`varying vec2 q;uniform vec3 c;uniform float a;void main(){\n#include <logdepthbuf_fragment>\n float an=atan(q.y,q.x),r=length(q)*(1.+.13*sin(an*3.+1.)+.08*sin(an*7.));gl_FragColor=vec4(c,a*(1.-smoothstep(.55,1.,r)));\n#include <colorspace_fragment>\n}`});
      // a small patch laid on the drawn ground
      const n=8,G=new THREE.PlaneGeometry(2,2,n,n),P=G.attributes.position,a=c.dr,b=cross(c.n,a);for(let i=0;i<P.count;i++){const q=this.drop(c,add(p,add(mul(a,P.getX(i)*r*M),mul(b,P.getY(i)*r*M))),1.2),v=add(sub(q,p),mul(c.n,.012*M));P.setXYZ(i,...v)}const o=new THREE.Mesh(G,m);o.position.set(...p);o.frustumCulled=false;o.renderOrder=1;o.t=t;o.mark=1;g.add(o)};
    for(const f of feet)spot(c1,f,.34,'#1d1b19',.72,c1.t+.3);spot(c2,hit,.55,'#c4c8cd',.5,c2.t+1.2);
    this.CM.grp.add(g);this.CM.grp.updateMatrixWorld?.()}
  show(t,h,lit){for(const o of this.grp.children){if(o.mark)o.visible=t>o.t&&t<o.t+7200*3;else{const s=t-o.t;o.visible=s>0&&s<110;if(o.visible){o.material.uniforms.s.value=s;o.material.uniforms.h.value=h;o.material.uniforms.lit.value=.25+.75*lit}}}}
}
