import * as THREE from './lib/three.module.js';
import {Site,PAD,TWR,LAT0,LON0} from './launch.js';
import {Vehicles,Glow,SIZE,RINGS,lit,LV,LF} from './ship.js';
import {Wreck,Deluge,satellites,slot} from './fx.js';
import {Sound} from './sound.js';
import {Show} from './show.js';
import {FLIGHTS,VER,REAL,SIM} from './content.js';
const $=i=>document.getElementById(i), U=10, R=6371.0088, RAD=Math.PI/180, WE=7.2921159e-5;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- vectors in km, Earth-fixed frame (x to 0 deg, y to 90 deg E, z to the north pole), double precision
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{const l=len(a)||1;return mul(a,1/l)}, lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9?unit(cross(n,[.3,.9,.1])):unit(w)};
const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};
const enu=p=>{const up=unit(p),e=unit(cross([0,0,1],up));return{e,n:cross(up,e),u:up,o:mul(up,R)}};
const ll=(la,lo)=>[Math.cos(la*RAD)*Math.cos(lo*RAD),Math.cos(la*RAD)*Math.sin(lo*RAD),Math.sin(la*RAD)];
const num=(x,d=0)=>(Math.abs(x)<.5*10**-d?0:x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}), p2=n=>String(n).padStart(2,'0');
const span=s=>s<60?num(s,s<10&&Math.abs(s-Math.round(s))>.05?1:0)+' 秒':s<3600?num(s/60,1)+' 分鐘':num(s/3600,1)+' 小時';
const clock=t=>{const a=Math.abs(t),h=Math.floor(a/3600),m=Math.floor(a/60)%60,s=Math.floor(t<0?Math.ceil(a)%60:a%60);return(t<0?'T−':'T+')+(h?h+':'+p2(m):m)+':'+p2(s)};
const BASE=enu(ll(LAT0,LON0));

// ---- sun and sidereal angle (low-precision almanac formulas, about 0.01 deg)
function sky0(ms){const d=ms/864e5-10957.5,g=(357.529+.98560028*d)*RAD,q=280.459+.98564736*d,l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=(23.439-3.6e-7*d)*RAD,th=((280.46061837+360.98564736629*d)%360)*RAD;
  const x=Math.cos(l),y=Math.cos(e)*Math.sin(l),z=Math.sin(e)*Math.sin(l),c=Math.cos(th),s=Math.sin(th);return{sun:[x*c+y*s,-x*s+y*c,z],th}}

// ---- one flight's tracks
let FL=null,D=null,TEND=600,WIN=[];const CACHE={};
function samp(k,t){ // state of stage k: position, Earth-relative velocity (km/s), altitude, speed readout
  const a=D[k],T=a.t,n=T.length-1;if(t<=T[0])return{p:a.p[0],v:mul(a.up0,.001),h:a.h[0],kmh:0};if(t>=T[n])return{p:a.p[n],v:a.vend,h:a.h[n],kmh:a.v[n]};
  let i=a.i||0;if(!(T[i]<=t&&t<T[i+1])){let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;T[m]<=t?lo=m:hi=m}i=a.i=lo}
  const h=T[i+1]-T[i],x=(t-T[i])/h,A=a.p[i],B=a.p[i+1],d0=a.d[i],d1=a.d[i+1],x2=x*x,x3=x2*x,p=[0,0,0],v=[0,0,0];
  for(let j=0;j<3;j++){const q=B[j]-A[j];p[j]=A[j]+h*d0[j]*(x3-2*x2+x)+q*(3*x2-2*x3)+h*d1[j]*(x3-x2);v[j]=d0[j]*(3*x2-4*x+1)+q/h*(6*x-6*x2)+d1[j]*(3*x2-2*x)}
  return{p,v,h:len(p)-R,kmh:mix(a.v[i],a.v[i+1],x)}}
function prep(a){const n=a.t.length;a.d=a.p.map((p,i)=>{const i0=Math.max(0,i-1),i1=Math.min(n-1,i+1);if(i0===i||i1===i)return mul(sub(a.p[i1],a.p[i0]),1/(a.t[i1]-a.t[i0]));const h0=a.t[i]-a.t[i0],h1=a.t[i1]-a.t[i];return lerp(mul(sub(p,a.p[i0]),1/h0),mul(sub(a.p[i1],p),1/h1),h0/(h0+h1))});a.d[0]=[0,0,0];a.vend=a.d[n-1];a.up0=unit(a.p[0]);a.T=a.t[n-1];a.E=enu(a.p[n-1])}
const eng=(L,t)=>{let n=0;for(const[a,b]of L)if(t>=a)n=b;return n};
const real=(k,t)=>{const m=D[k].m;for(const[a,b,f]of m)if(t<=b)return f;return m[m.length-1][2]};
const stack=t=>t<FL.sep;

// ---- attitude: nose direction y and heat-shield direction z, deduced from the phase of flight
const memoH={};
function frameAt(k,t){const s=samp(k,t),up=unit(s.p),h=perp(s.v,up);return{s,up,h}}
function roll0(t,y,up){const e=unit(cross([0,0,1],up)),no=cross(up,e);return perp(lerp(no,mul(up,-1),sm(12,60,t)),y)}
function stackAx(t){const f=frameAt('b',t),y=unit(lerp(f.up,unit(f.s.v),sm(8,26,t)));return{y,z:roll0(t,y,f.up)}}
function spinUp(a,k,t0,t,w){const x=cross(a.y,a.z),ax=unit(add(mul(x,1),mul(a.y,.25))),g=w*(t-t0)*sm(0,14,t-t0);return{y:turn(a.y,ax,g),z:turn(a.z,ax,g)}}
function boostAx(t){if(stack(t)&&!(FL.spin&&t>FL.spin))return stackAx(t);if(FL.spin&&t>FL.spin)return spinUp(stackAx(FL.spin),'b',FL.spin,t,.16);
  const T=D.b.T,q=Math.min(t,T),f=frameAt('b',q),h=frameAt('b',FL.sep-2).h,H=perp(h,f.up),s=stackAx(FL.sep-.01),th0=Math.atan2(dot(s.y,f.up),dot(s.y,H)),b=FL.bb,v=mul(sub(samp('b',Math.min(T,q+4)).p,samp('b',q-4).p),1/(Math.min(T,q+4)-q+4)),vu=dot(v,f.up),vd=Math.atan2(-vu,-dot(v,H)),bk=2.79;
  let th=mix(th0,bk,sm(FL.sep+1,b[0]+7,q));const tail=vd<0?vd+2*Math.PI:vd,fall=sm(.05,.6,-vu);th=mix(th,mix(1.75,clamp(tail,1.1,2.4),fall),sm(b[1],b[1]+45,q));
  if(FL.ob!=='impact'&&!FL.bend0)th=mix(th,Math.PI/2,sm(T-22,T-9,q));
  if(t>T&&['splash','boom'].includes(FL.ob))th+=1.62*sm(T+2.5,T+9,t);
  return{y:add(mul(H,Math.cos(th)),mul(f.up,Math.sin(th))),z:cross(cross(H,f.up),add(mul(H,Math.cos(th)),mul(f.up,Math.sin(th))))}}
function shipAx(t){if(stack(t))return stackAx(t);const T=D.s.T,q=Math.min(t,T),f=frameAt('s',q),V=unit(f.s.v);
  if(FL.tum&&t>FL.tum){const w=FL.os==='breakup'?.35:.035;return spinUp(shipAx(FL.tum-.01),'s',FL.tum,t,w)}
  if(!FL.en||q<FL.en-420){const y=q<FL.seco+20?unit(lerp(V,f.up,.05)):V;return{y,z:q<100?roll0(q,y,f.up):perp(mul(f.up,-1),y)}}
  const N=perp(f.up,V),a=68*RAD*sm(FL.en-400,FL.en-90,q);let y=add(mul(V,Math.cos(a)),mul(N,Math.sin(a)));
  if(FL.sl){if(D.Hd===undefined){let x=T;while(x>FL.en&&samp('s',x).h<32)x-=2;D.Hd=frameAt('s',x).h}
    const H=perp(D.Hd,f.up),lv=add(mul(H,Math.cos(.09)),mul(f.up,Math.sin(.09)));y=unit(lerp(y,lv,sm(34,17,f.s.h)));
    const p=sm(FL.sl,FL.sl+6,q)*Math.PI/2*(1+.10*Math.sin(clamp((q-FL.sl-4)/7,0,1)*Math.PI));if(p>0){const th=.09*(1-sm(0,1,p))+p;let z=add(mul(H,Math.sin(th)),mul(f.up,-Math.cos(th)));y=add(mul(H,Math.cos(th)),mul(f.up,Math.sin(th)));
      if(t>T&&['splash','boom','float'].includes(FL.os)){const g=1.6*sm(T+2.5,T+8,t);y=turn(y,cross(H,f.up),g);z=turn(z,cross(H,f.up),g)}
      if(FL.os==='catch'){const g=sm(T-13,T-4,q)*Math.PI/2*(dot(H,BASE.e)<0?-1:1);z=turn(z,y,g)}return{y,z}}}
  return{y,z:perp(lerp(V,mul(f.up,-1),sm(34,17,f.s.h)),y)}}
// wreckage keeps flying: distance factor of the drag-slowed centre of the debris, seconds of flight at full speed
const drift=(k,t)=>{const a=t-D[k].T,q=D[k].h[D[k].h.length-1]>40?.009:.13;return a>0?(1-Math.exp(-q*a))/q:0},wreck=(k,t)=>D[k]&&t>D[k].T&&D[k].h[D[k].h.length-1]>2;
const memoS={t:NaN};
function state(t){if(memoS.t===t)return memoS;memoS.t=t;const L=SIZE[FL.ver],b=samp('b',t),ab=boostAx(t);let s=null,as=null;
  const onTop=add(b.p,mul(ab.y,L.b/1000));
  if(D.s){s=samp('s',t);as=shipAx(t);const k=stack(t)?0:sm(FL.sep,FL.sep+9,t);if(k<1){const push=stack(t)?0:.0022*(t-FL.sep)**2;s={...s,p:lerp(add(onTop,mul(ab.y,push)),s.p,k)}}}
  else{s={...b,p:onTop};as=ab}
  if(wreck('b',t))b.p=add(b.p,mul(b.v,drift('b',t)));if(s&&wreck('s',t))s={...s,p:add(s.p,mul(s.v,drift('s',t)))};memoS.b={...b,...ab};memoS.s={...s,...as};return memoS}
const alive=(k,t)=>{const T=D[k]?D[k].T:D.b.T,o=k==='b'?FL.ob:FL.os;return t<T+({breakup:0,lost:0,impact:0,boom:k==='s'?7.5:6,splash:12}[o]??1e9)};

// ---- three.js scene. The camera always sits at the origin so metres and thousands of km coexist
const cv=$('gl');
// the graphics driver dropped the page (often because another program filled the card): keep the show going and come back at the lightest level
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=1;$('cap').style.opacity=1;$('cap').textContent='顯示卡暫時中斷，正在恢復畫面…';document.body.classList.add('lost')});cv.addEventListener('webglcontextrestored',()=>{lost=0;ups=2;good=0;lvl=LEV.length-1;$('cap').style.opacity=0;document.body.classList.remove('lost');size()});
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,1e-3,1e7), OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const loader=new THREE.TextureLoader(); let done=0,total=1;
const tick=()=>{done++;$('load').textContent=`載入地面、地球和星空 ${Math.min(99,Math.round(done/total*100))}%`};
function tex(n){total++;return new Promise(r=>loader.load(`tex/${n}`,x=>{x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;tick();r(x)},undefined,()=>{tick();r(null)}))}
const white=new THREE.DataTexture(new Uint8Array([20,40,80,255]),1,1);white.needsUpdate=true;
const earth=new THREE.Mesh(new THREE.SphereGeometry(1,256,128),new THREE.ShaderMaterial({uniforms:{day:{value:white},night:{value:white},sun:{value:new THREE.Vector3()},eye:{value:new THREE.Vector3()},hole:{value:new THREE.Vector4(0,0,1,0)},ct:{value:0},cl:{value:1}},
  vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
  fragmentShader:LF+`uniform sampler2D day,night;uniform vec3 sun,eye;uniform vec4 hole;uniform float ct,cl;varying vec3 P;
  float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.13+vec3(3.1,1.7,5.3);a*=.52;}return s;}
  void main(){\n#include <logdepthbuf_fragment>\n vec3 n=normalize(P);float lo=atan(n.y,n.x),la=asin(clamp(n.z,-1.,1.));vec2 uv=vec2(fract(lo/6.2831853+.5),la/3.14159265+.5);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 c=textureGrad(day,uv,dx,dy).rgb;float w=smoothstep(.0,.06,c.b-c.r*1.12)*step(c.g,c.b);c=mix(c*1.05,c*vec3(.5,.75,.8)+vec3(.004,.016,.026),w);
    float hd=distance(n,hole.xyz),ho=smoothstep(hole.w*.5,hole.w*2.6,hd);
    vec3 q=n*vec3(1.,1.,1.6);float wp=fb(q*3.1+ct);float cv=fb(q*5.2+wp*1.9+ct*2.);float band=.05*cos(la*6.)+.03;float cd=smoothstep(.57-band,.80,cv+.10*(fb(q*31.+wp*3.)-.5))*cl*ho;
    float l=dot(n,sun),k=smoothstep(-.02,.10,l)*max(l,0.);vec3 V=normalize(eye-n);float g=pow(max(dot(reflect(-V,n),sun),0.),60.)*w*(1.-cd);
    vec3 sl=mix(vec3(1.,.62,.36),vec3(1.12,1.05,.95),smoothstep(0.,.3,l));vec3 o=c*sl*k*2.3+c*vec3(.05,.07,.10)*smoothstep(-.12,.2,l)+sl*g*.55*smoothstep(0.,.1,l);
    o=mix(o,vec3(.92)*(sl*k*1.7+vec3(.05,.07,.1)*smoothstep(-.12,.2,l)),cd*.88);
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
// flown part bright, the rest faint
const lines={};
function line(id,tr,color){const n=tr.p.length,g=new THREE.BufferGeometry(),p=new Float32Array(n*3);tr.p.forEach((v,i)=>p.set([v[0]*U,v[1]*U,v[2]*U],i*3));g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('t',new THREE.BufferAttribute(Float32Array.from(tr.t),1));
  const l=new THREE.Line(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},col:{value:new THREE.Color(color)},a:{value:1}},vertexShader:LV+`attribute float t;varying float T;void main(){T=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float now,a;uniform vec3 col;varying float T;void main(){\n#include <logdepthbuf_fragment>\n gl_FragColor=vec4(col*1.3,a*(T<=now?exp(-max(now-T-9000.,0.)/9000.)*.8+.2:.22));}`}));
  l.frustumCulled=false;l.renderOrder=5;scene.add(l);if(lines[id]){scene.remove(lines[id]);lines[id].geometry.dispose()}lines[id]=l}

const lamp=new THREE.DirectionalLight('#fff',3.2),fill=new THREE.AmbientLight('#eef0ff',.3),fireL=new THREE.PointLight('#ffa04a',0,0,2);scene.add(lamp,lamp.target,fill,fireL);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0006;lamp.shadow.normalBias=.003;Object.assign(lamp.shadow.camera,{left:-1.3,right:1.3,top:1.3,bottom:-1.3,near:.1,far:10});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;
(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),k=g.createLinearGradient(0,0,0,128);k.addColorStop(0,'#3d6fb4');k.addColorStop(.40,'#a9c4dc');k.addColorStop(.5,'#efeadc');k.addColorStop(.52,'#7d806a');k.addColorStop(1,'#54564a');g.fillStyle=k;g.fillRect(0,0,256,128);const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl);scene.environment=p.fromEquirectangular(t).texture;p.dispose()})();
const base=new THREE.Group();scene.add(base);
const LS=new Site(gl,scene,base,cam), VE=new Vehicles(scene), plB=new Glow(scene,0), plS=new Glow(scene,0), hot=new Glow(scene,1);
hot.u.ca.value.set(1,.55,.38);hot.u.cb.value.set(.8,.27,.36);plS.u.cb.value.set(1,.5,.28);
// satellites and debris
const NSAT=26,DOOR=36,sats=satellites(NSAT),wr=new Wreck(scene);sats.visible=false;scene.add(sats);
const flot=new THREE.Group();scene.add(flot);
const puffT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<46;i++){const a=R()*6.3,l=R()*34,x=64+Math.cos(a)*l,y=64+Math.sin(a)*l,q=8+R()*20,k=g.createRadialGradient(x,y,0,x,y,q);k.addColorStop(0,'rgba(255,255,255,.17)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)}return new THREE.CanvasTexture(c)})();
const DEL=new Deluge(base,puffT), WT=()=>FL.n===1?null:FL.pad===2?-17:-10, TS=()=>FL.n===1?-12:WT()-3; // when the water starts, when the page starts
const NV=260,vent=new THREE.Points((()=>{const g=new THREE.BufferGeometry(),h=new Float32Array(NV*4);for(let i=0;i<h.length;i++)h[i]=Math.abs(Math.sin(i*127.1+3.3)*43758.5453)%1;g.setAttribute('h',new THREE.BufferAttribute(h,4));g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NV*3),3));return g})(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:puffT},t:{value:0},k:{value:1},up:{value:new THREE.Vector3()},wd:{value:new THREE.Vector3()},eo:{value:new THREE.Vector3()},o:{value:new THREE.Vector3()},H:{value:1},px:{value:800},lit:{value:new THREE.Color()}},
  vertexShader:LV+`attribute vec4 h;uniform vec3 up,wd,eo,o;uniform float t,H,px;varying float A;varying vec2 R;void main(){float life=5.+3.*h.y,a=mod(t+h.x*life,life),u=a/life;float src=floor(h.z*4.);float z=src<1.?.20:src<2.?.50:src<3.?.62:.93;vec3 side=normalize(eo*(h.w-.5)*2.+cross(up,eo)*(src<2.?1.:-1.));
    vec3 p=o+up*(z*H-.0040*a*a-.012*a+.02*(h.w-.5))+side*(.047+.022*sqrt(a))+wd*.016*a*a*.5+wd*.02*a;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(px*(.035+.055*a)/max(-e.z,.01),420.);A=smoothstep(0.,.08,u)*pow(1.-u,1.6);float r=h.x*6.28+a*.25;R=vec2(cos(r),sin(r));\n#include <logdepthbuf_vertex>\n}`,
  fragmentShader:LF+`uniform sampler2D map;uniform float k;uniform vec3 lit;varying float A;varying vec2 R;void main(){\n#include <logdepthbuf_fragment>\n vec2 q=gl_PointCoord-.5;q=vec2(q.x*R.x-q.y*R.y,q.x*R.y+q.y*R.x);if(dot(q,q)>.25)discard;float a=texture2D(map,q+.5).a*A*k;gl_FragColor=vec4(lit*(.85+.3*(.5-gl_PointCoord.y)),a);}`}));vent.frustumCulled=false;vent.renderOrder=3;scene.add(vent);
const NI=420,ice=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#f2f7fb',roughness:.4}),NI);ice.frustumCulled=false;scene.add(ice);const IH=Array.from({length:NI*5},(_,i)=>Math.abs(Math.sin(i*78.233+1.7)*43758.5453)%1);

// ---- state and cameras
const S={t:-12,play:false,view:'tower',tgt:'b',rate:0,started:false,range:'auto',q:'v'};
const ORB={follow:{yaw:2.25,pitch:.10,z:null},tower:{fov:null,yaw:0,pitch:0},board:{yaw:0,pitch:0},earth:{yaw:.25,pitch:.35,z:3.1}};
const VIEWS=[['follow','跟隨'],['tower','地面鏡頭'],['board','機身鏡頭'],['earth','俯瞰地球']];
const rateOf=v=>Math.pow(10,v/1000*4), loc=(B,p)=>{const d=sub(p,B.o);return[dot(d,B.e),dot(d,B.n),dot(d,B.u)]}, glob=(B,q)=>add(B.o,add(mul(B.e,q[0]),add(mul(B.n,q[1]),mul(B.u,q[2]))));
const tkey=t=>S.tgt==='s'&&D.s?'s':'b';
let ez=null,snap=true,fwdS=null,upS=null,lastCap=0;
function nearBase(p,k){const g=len(sub(mul(unit(p),R),BASE.o)),e=D[k].E;if(g<185){const w=e&&len(sub(e.o,BASE.o))>4&&len(sub(mul(unit(p),R),e.o))<8;return w?{B:e,sea:1}:{B:BASE,sea:0}}return len(sub(mul(unit(p),R),e.o))<420?{B:e,sea:1}:null}
function stationOf(t,k){ // a tripod near the pad, or a buoy at the splash-down point
  const s=state(t)[k],tr=D[k],end=tr.p[tr.p.length-1],o=k==='b'?FL.ob:FL.os,home=len(sub(mul(unit(end),R),BASE.o))<3,pd=PAD[FL.pad];
  const pad={B:BASE,q:[(pd[0]+430)/1000,(pd[1]-400)/1000,.009],pad:1};
  let st=pad;if(!home&&tr.h[tr.h.length-1]<2&&t>tr.T-150&&t>200)st={B:tr.E,q:[.36,-.30,.007],pad:0};
  const C=glob(st.B,st.q),d=sub(s.p,C),r=len(d);if(r>620||dot(unit(d),st.B.u)<-.01&&r>20)return null;return{...st,C,r}}
function place(t,dt){
  const k=tkey(t),X=state(t),s=X[k],o=ORB[S.view],L=SIZE[FL.ver],st=stack(t),f1=(st?L.b+L.s:k==='b'?L.b:L.s)/1000,c1=st?(k==='b'?0:-L.b/1000)+f1/2:f1/2;if(snap||!ez||ez.k!==k||dt>2)ez={k,c:c1,f:f1};else{const q=1-Math.exp(-dt*1.1);ez.c+=(c1-ez.c)*q;ez.f+=(f1-ez.f)*q}const oo=k==='b'?FL.ob:FL.os,bw=S.view==='follow'&&D[k]&&(oo==='boom'||oo==='impact'||oo==='breakup'&&D[k].h[D[k].h.length-1]<=2)?sm(-.2,1.6,t-D[k].T-(oo==='boom'?(k==='s'?7.5:6):0)):0,pw=k==='s'&&FL.pay&&S.view==='follow'?sm(FL.pay[0]-60,FL.pay[0]-5,t)*(1-sm(FL.pay[1]+60,FL.pay[1]+160,t)):0,full=ez.f,fire=(st||k==='b'?eng(FL.eb,t):eng(FL.es,t))>0?1:0,P=add(add(s.p,mul(s.y,mix(ez.c,.031,pw))),add(mul(s.z,-.010*pw),mul(unit(s.p),.030*bw)));
  let C,look,up=unit(s.p),fov=46,z=.3,mode=S.view;if(dt>2)snap=true;
  if(mode==='tower'){const g=stationOf(t,k);if(!g)mode='follow';else{C=g.C;const a=clamp(2*Math.atan(full*(g.pad&&t<40?mix(1.05,1.75,sm(2,11,t)):1.5)/g.r)/RAD,.35,46);fov=o.fov?clamp(o.fov,.2,70):a;const low=g.pad&&s.h<.6?glob(g.B,[(PAD[FL.pad][0]-8)/1000,PAD[FL.pad][1]/1000,.07]):P;look=sub(lerp(low,P,g.pad?sm(.015,.15,s.h):1),C);up=st&&g.pad?unit(lerp(g.B.u,s.y,sm(1.2,4,s.h))):g.B.u;look=turn(look,up,-o.yaw);look=turn(look,unit(cross(look,up)),o.pitch);z=g.r}}
  if(mode==='follow'){const O=ORB.follow,sv=k==='b'&&t>FL.sep?(D.Hb??=frameAt('b',FL.sep-1).h):s.v,f=t<60||k==='b'&&s.h<3||k==='s'&&FL.os==='catch'&&t>FL.en&&s.h<34?perp(BASE.e,up):k==='s'&&t>FL.en&&s.h<34&&shipAx(t)&&D.Hd?perp(D.Hd,up):perp(sv,up);
    if(snap||!fwdS){fwdS=f;upS=up}else{const q=1-Math.exp(-dt*1.6);fwdS=unit(lerp(fwdS,f,q));upS=unit(lerp(upS,up,q))}
    const u=perp(fwdS,upS),r=cross(u,upS);up=upS;z=(O.z||full*1000*mix(mix(2.5,2.3,sm(0,60,t)),1.75,pw))/1000;if(!O.z)z*=1+(oo==='breakup'?2:.9)*bw;if(wreck(k,t)&&!O.z)z*=1+(D[k].h[D[k].h.length-1]>40?6:4)*sm(-.3,4,t-D[k].T);const yaw=O.yaw,pit=clamp(O.pitch,-1.5,1.5);
    let d=add(mul(add(mul(u,-Math.cos(yaw)),mul(r,Math.sin(yaw))),Math.cos(pit)),mul(up,Math.sin(pit)));C=add(P,mul(d,z));const h=len(C)-R;if(h<.005)C=add(C,mul(unit(C),.005-h));look=sub(st?add(P,mul(s.y,-.034*sm(3,14,t)-(WT()!==null&&t<0&&O.z&&O.z<260?.044*sm(WT()-1,WT()+3,t):0))):P,C)}
  else if(mode==='board'){const x=cross(s.y,s.z),O=ORB.board,ship=k==='s',H=ship?L.s-13:L.b-13;const sd=ship?unit(add(mul(x,.86),mul(s.z,-.5))):unit(add(mul(x,.72),mul(s.z,-.70)));C=add(s.p,add(mul(s.y,H/1000),mul(sd,.0068)));look=add(mul(s.y,-1),mul(sd,.16));up=sd;look=turn(look,s.y,-O.yaw);look=turn(look,unit(cross(look,up)),O.pitch);fov=74;z=.03}
  else if(mode==='earth'){const n=perp([0,0,1],up),e=cross(n,up);let d=turn(up,n,o.yaw);d=turn(d,unit(cross(n,d)),-o.pitch);z=R*o.z;C=mul(d,z);look=mul(d,-1);up=[0,0,1];fov=40}
  snap=false;return{C,look:unit(look),up,fov,z,mode,P,k,s,X,full}}

const v3=(o,a)=>o.set(a[0],a[1],a[2]), mat=new THREE.Matrix4(), vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),w3=new THREE.Vector3(),u3=new THREE.Vector3();
const orient=(q,x,y,z)=>{mat.makeBasis(v3(vx,x),v3(vy,y),v3(vz,z));return q.setFromRotationMatrix(mat)};
// clouds of steam, dust and fire: [stage, start, kind]
function clouds(){const L=[],c=(t0,t1,B,q,f)=>L.push({t0,t1,B,q,f});const pd=PAD[FL.pad],dust=FL.n===1;
  c(-3,dust?130:80,BASE,[pd[0],pd[1],0],a=>{const g=1-Math.exp(-a*(dust?.075:.085)),k=sm(0,3,a);return{R:14+(dust?430:330)*g*k,H:7+(dust?120:118)*(1-Math.exp(-a*.11))*k,k:(dust?1-sm(70,130,a):1-sm(38,80,a))*k,col:dust?[.62,.52,.40]:[.93,.93,.93]}});
  for(const k of['b','s']){if(!D[k])continue;const T=D[k].T,o=k==='b'?FL.ob:FL.os,E=D[k].E,q=loc(E,D[k].p[D[k].p.length-1]),q2=[q[0]*1000,q[1]*1000,Math.max(0,q[2]*1000)];
    const steam=(R0,H0,kk)=>c(T-10,T+34,E,[q2[0],q2[1],0],a=>({R:10+R0*(1-Math.exp(-a*.16)),H:5+H0*(1-Math.exp(-a*.15)),k:kk*sm(0,5,a)*(1-sm(12,o==='float'?24:40,a)),col:[.93,.93,.93]}));
    const boom=(t0,z,R0)=>c(t0,t0+26,E,[q2[0],q2[1],z],a=>({R:8+R0*(1-Math.exp(-a*1.05)),H:FL.n*1.37+R0*.1,dz:R0*.75*(1-Math.exp(-a*.22)),k:1-sm(5,24,a),hot:1.2*Math.exp(-a*.42),air:1,col:[.20,.185,.17]}));
    // in flight: fire for a moment, then a white cloud of propellant; above the air it thins out at once
    const burst=(t0,z,hi)=>c(t0,t0+(hi?16:26),E,[q2[0],q2[1],z],a=>hi?{R:30+75*Math.pow(a,.8),H:FL.n*2.13,k:.42*Math.exp(-a*.42)*(1-sm(9,15,a)),hot:1.0*Math.exp(-a*1.5),air:1,col:[.86,.9,1]}:{R:22+215*(1-Math.exp(-a*.8)),H:FL.n*1.71,k:.62*(1-sm(5,22,a)),hot:1.2*Math.exp(-a*.62),air:1,col:[.84,.84,.85]});
    if(o==='catch')steam(125,46,.8);else if(o==='float')steam(40,8,.4);else if(o==='splash')steam(60,14,.5);else if(o==='boom'){steam(70,16,.6);boom(T+(k==='s'?7.5:6),14,48)}else if(o==='impact'){boom(T,12,60)}
    else if(q[2]<3)boom(T,q2[2]+30,90);else{burst(T,q2[2],q[2]>60);L[L.length-1].k=k}}
  return L}
const WING={1:.6,2:Math.PI/2}; // which way the flame is thrown out at each pad
const LAMP=new THREE.Color(1,.93,.78);
let CL=[];
let W=1,H=1,F=null,DK=0,OY=0,CH=0;
function draw(dt){
  const t=S.t;F=place(t,dt);const{C,X,k,s}=F,L=SIZE[FL.ver],now=performance.now()/1000,ms=FL.T0+t*1000,A=sky0(ms),su=A.sun;
  cam.fov=W<H?clamp(2*Math.atan(Math.tan(F.fov*RAD/2)*Math.min(1.45,H/W))/RAD,.2,100):F.fov;cam.aspect=W/H;OY=S.started?(DK+CH-(W<600?90:60))/2:0;OY>0?cam.setViewOffset(W,H,0,OY,W,H):cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.position.set(0,0,0);v3(cam.up,perp(F.up,F.look));cam.lookAt(F.look[0],F.look[1],F.look[2]);cam.updateMatrixWorld();
  const pos=(o,p)=>o.set((p[0]-C[0])*U,(p[1]-C[1])*U,(p[2]-C[2])*U),ca=len(C)-R,gu=unit(C),sz=dot(gu,su),day=sm(-.12,.14,sz),far=F.mode==='earth';
  // stars: ecliptic J2000 to equatorial to the turning Earth
  {const c=Math.cos(A.th),z=Math.sin(A.th),ce=Math.cos(EPS),se=Math.sin(EPS);starM.set(c,z*ce,-z*se,-z,c*ce,-c*se,0,se,ce);const kk=ca<140?Math.exp(-Math.max(0,ca)/13)*day:0,sk=clamp(1-kk*6,0,1)*(far?.8:1);if(stars){stars.material.uniforms.k.value=sk;milky.visible=!!milky.userData.ok&&sk>.01;milky.material.uniforms.k.value=sk*sm(2,25,F.fov);cons.visible=$('con').checked&&sk>.05;cons.material.uniforms.k.value=sk}}
  // Earth
  const nb=nearBase(s.p,k);pos(earth.position,[0,0,0]);earth.scale.setScalar(R*U);{const u=earth.material.uniforms;v3(u.sun.value,su);u.eye.value.set(...mul(C,1/R));u.ct.value=FL.n*1.7;const hb=nb||{B:BASE};u.hole.value.set(...hb.B.u,.045)}
  // ground patch
  let bL=null;base.visible=!!nb&&ca<900&&!(far&&ca>900);if(nb){const B=nb.B,l=v=>[dot(v,B.e),dot(v,B.n),dot(v,B.u)];bL={B,l,eye:mul(loc(B,C),1000)};
    if(base.visible){pos(base.position,B.o);orient(base.quaternion,B.e,B.n,B.u);const u=LS.gmat.uniforms;u.ocean.value=nb.sea;LS.st.visible=!nb.sea;v3(u.sun.value,l(su));u.eye.value.set(...mul(bL.eye,.01));u.time.value=t;u.day.value=.05+.95*day;
      const n=eng(k==='b'||stack(t)?FL.eb:FL.es,t),q=loc(B,s.p),on=n>0&&t>-1&&t<=D[k].T+.3;u.fire.value.set(q[0]*U,q[1]*U,q[2]*U-.1,on?.25+1.1*Math.sqrt(n/33):0);u.shade.value.set(q[0]*U,q[1]*U,q[2]*U,alive(k,t)&&q[2]<4?F.full*U:0)}}
  // light
  {const nearG=ca<30&&F.z<3,d=l=>unit(l);pos(lamp.target.position,F.P);v3(lamp.position,su).multiplyScalar(5).add(lamp.target.position);const vis=t<1e9?sm(-.13-.0,.03,dot(unit(s.p),su)+Math.sqrt(Math.max(0,2*s.h/R))):1;lamp.intensity=3.3*vis;lamp.color.setRGB(1,mix(.62,.97,sm(-.02,.35,sz)),mix(.38,.93,sm(-.02,.4,sz)));lamp.castShadow=$('q').value!=='.75'&&F.z<1.6&&!far;
    const air=Math.exp(-Math.max(0,ca)/14);fill.intensity=.17+.30*day*air+(.08+.55*(1-vis))*(1-air);scene.environmentIntensity=.10+.35*(1-vis)*(1-air)+.85*day*(.35+.65*air);const e=perp([1,0,0],gu);mat.makeBasis(v3(vx,e),v3(vy,gu),v3(vz,cross(e,gu)));scene.environmentRotation.setFromRotationMatrix(mat.clone().transpose())}
  // vehicles
  const M=VE.show(FL.ver),aB=alive('b',t)&&!(FL.n>=14&&t>7200),aS=D.s?alive('s',t):alive('b',t),nB=t<-.1?0:eng(FL.eb,t),nS=D.s?eng(FL.es,t):0,close=F.z<60||F.mode==='tower';
  M.B.visible=aB&&close&&!far;M.S.visible=aS&&close&&!far;
  const put=(G,o,y=0)=>{pos(G.position,add(o.p,mul(o.y,y)));const x=cross(o.y,o.z);orient(G.quaternion,x,o.y,o.z);G.updateMatrixWorld()};
  const dip=(k,T,o)=>{ if(t>T&&['splash','boom','float'].includes(o)){const g=sm(T+2,T+8,t),up=unit(X[k].p);return mul(up,-.0005-(o==='float'?.0012:.006*sm(T+8,T+13,t))*g+.0045*g*0)}return[0,0,0]};
  if(M.B.visible){put(M.B,{...X.b,p:add(X.b.p,dip('b',D.b.T,FL.ob))});const rr=FL.ring||1e9;if(FL.ver<3)M.H.visible=t<rr+6;M.H.position.y=t>rr?(t-rr)*3.2*.01:0;const l=lit(nB,33);M.eb.forEach((g,i)=>g.material.color.setRGB(...(l[i]?[6,4.2,2.8]:[.01,.01,.01])))}
  if(M.S.visible){put(M.S,{...X.s,p:add(X.s.p,dip('s',D.s?D.s.T:1e9,FL.os))});const l=lit(nS,6);M.es.forEach((g,i)=>g.material.color.setRGB(...(l[i]?[5,4,3.4]:[.01,.01,.01])));
    const b=FL.sl?sm(FL.en-60,FL.en,t)*(1-sm(FL.sl,FL.sl+5,t)):0;M.flaps.forEach((f,i)=>{const w=.06*Math.sin(t*1.1+i*2)*b;f.rotation.y=f.userData.s*(-.12-b*.55*(f.userData.tilt?.8:1)+w)-0});
    const br=FL.n===10?sm(2900,3150,t)*.75:(FL.n===4?sm(3200,3500,t)*.25:0);M.ss.color.setRGB(1,1-.45*br,1-.75*br)}
  // water starts before the engines: 10 s ahead on the first pad, 17 s on the second; the first flight had none
  {const w=WT(),o=DEL.o;o.visible=w!==null&&!far&&t>w&&t<20&&!!nb&&nb.B===BASE&&F.z<4;if(o.visible){const p=PAD[FL.pad],u=DEL.u,c=.07+.92*day;o.position.set(p[0]*.01,p[1]*.01,0);u.t.value=t;u.t0.value=w;u.t1.value=9;u.pad.value=FL.pad;u.px.value=gl.domElement.height/2/Math.tan(cam.fov*RAD/2);u.lit.value.setRGB(c*.95,c*.98,c);u.fire.value=.35*sm(-.2,1,t)*(1-sm(5,12,t));u.k.value=1-sm(11,19,t)}}
  // vapour from the vents while the rocket stands on the pad, ice falling once the engines light
  {const g=X.b,on=!far&&t<4&&stack(t)&&nb&&F.z<2,u=vent.material.uniforms;vent.visible=on;if(on){const U0=unit(g.p);v3(u.up.value,U0);v3(u.wd.value,unit(add(mul(BASE.e,-.8),mul(BASE.n,.55))));v3(u.eo.value,perp(BASE.e,U0));pos(u.o.value,g.p);u.H.value=(L.b+L.s)*.01;u.t.value=t+500;u.k.value=1-sm(0,4,t);u.px.value=gl.domElement.height/2/Math.tan(cam.fov*RAD/2);const c=.10+.9*day;u.lit.value.setRGB(c*.98,c*.99,c)}
    ice.visible=!far&&t>-.5&&t<16&&stack(t)&&F.z<1.6;if(ice.visible){const y=g.y,x=cross(g.y,g.z);for(let i=0;i<NI;i++){const h=IH.slice(i*5,i*5+5),t0=-.4+h[0]*9,a=t-t0;if(a<0||a>4.5){mat.makeScale(0,0,0);ice.setMatrixAt(i,mat);continue}const an=h[1]*6.283,rr=.00462+.0016*a*h[2],hh=(6+h[3]*(L.b+L.s-16))/1000,b0=state(t).b,fall=.0049*a*a+.5*Math.max(0,len(b0.v))*a*.9;const P=add(b0.p,add(mul(y,hh-fall),add(mul(x,Math.cos(an)*rr),mul(g.z,Math.sin(an)*rr))));if(len(P)<R+.001){mat.makeScale(0,0,0);ice.setMatrixAt(i,mat);continue}pos(w3,P);const z=(.10+.35*h[4]*h[4])*.01;q0.setFromEuler(new THREE.Euler(a*7*h[1],a*5*h[2],h[3]*6));mat.compose(w3,q0,u3.set(z,z*.4,z));ice.setMatrixAt(i,mat)}ice.instanceMatrix.needsUpdate=true}}
  // exhaust
  const atm=h=>Math.exp(-Math.max(0,h)/8.5);
  const plume=(G,o,n,tot,r1,on)=>{G.o.visible=false;if(!on||!n||far)return;const p=atm(o.h),vac=1-Math.pow(p,.45),fr=n/tot,r=r1*(tot===33?(n>13?Math.sqrt(.35+.65*fr):n>3?.72:.46):(n>3?1:n>1?.55:.32)),ld=n<=13&&o.h<8&&(tot===33?t>FL.sep:t>FL.sl)?1-sm(2,8,o.h):0,ln=(tot===33?mix(165,420,vac)*Math.pow(fr,.36):mix(75,190,vac)*Math.pow(fr,.4))*(1+.15*ld),w=Math.min(r*1.9+ln*mix(.035+.09*ld,.78,vac),ln*.95);
    const up=unit(o.p),g=Math.max(0,o.h)*1000+.2;G.u.t.value=now;G.u.r0.value=r;G.u.n.value=n;G.u.land.value=ld;G.u.len.value=ln;G.u.vac.value=vac;G.u.k.value=mix(.95,1.5,vac)*(.94+.06*Math.sin(now*47))*sm(-.1,.6,t);G.box(w,-ln,1.2);G.place(pos(w3,o.p),orient(q0,cross(o.y,o.z),o.y,o.z),v3(u3,up),g)};
  plume(plB,X.b,nB,33,4.4,M.B.visible&&t<D.b.T+.4);plume(plS,X.s,nS,6,3.6,M.S.visible&&D.s&&t<D.s.T+.4);
  // re-entry plasma
  hot.o.visible=false;if(D.s&&M.S.visible&&FL.en){const v=len(X.s.v),h=X.s.h,i=sm(FL.en-70,FL.en+130,t)*sm(3.2,5.6,v)*sm(118,96,h)*(1-.0*h);if(i>.01){const V=unit(X.s.v),ax=perp(X.s.y,V),sa=Math.sqrt(1-dot(X.s.y,V)**2);hot.u.body.value.set(Math.max(6.5,L.s/2*sa+2),6.4);hot.u.len.value=230;hot.u.t.value=now;hot.u.k.value=i*.85*(.93+.07*Math.sin(now*31));const w=hot.u.body.value.x*1.75;hot.box(w,-225,10,22);hot.place(pos(w3,add(X.s.p,mul(X.s.y,L.s/2000))),orient(q0,ax,V,cross(ax,V)),v3(u3,unit(X.s.p)),h*1000)}}
  {const o=nB&&stack(t)||k==='b'?X.b:X.s,n=k==='b'||stack(t)?nB:nS;const pl=FL.pay&&k==='s'&&t>FL.pay[0]-60&&t<FL.pay[1]+90&&!far;fireL.color.set(pl?'#fff4e2':'#ffa04a');if(pl){pos(fireL.position,add(o.p,add(mul(o.y,.0345),mul(o.z,-.0125))));fireL.intensity=.035}else{pos(fireL.position,sub(o.p,mul(o.y,.016)));fireL.intensity=n?(.9+2.2*Math.exp(-Math.max(0,o.h)/.25))*Math.sqrt(n/33)*(.9+.1*Math.sin(now*60)*Math.sin(now*23)):0}}
  // towers
  if(base.visible&&nb.B===BASE){LS.twr[2].G.visible=FL.n>=5;for(const id of[1,2]){let z=.082*1000,op=.5;if(id===FL.pad){op=t<5?.40:.62;z=66;for(const q of['b','s'])if(D[q]&&(q==='b'?FL.ob:FL.os)==='catch'){const T=D[q].T,lp=q==='b'?(FL.ver===3?62:65):L.s-14.5,zc=D[q].h[D[q].h.length-1]*1000+lp-5.2;if(t>T-110&&(q==='s'||t<7000)){z=zc;op=mix(.62,.052,sm(T-5.5,T-.5,t))}}}else op=.35;LS.tower(id,z,op)}}
  for(const q of LS.earthM)q.color.setScalar(mix(.2,1,day));LS.grass.visible=bL&&bL.eye[2]<70;LS.lampM.color.setScalar(.75+7*(1-day)).multiply(LAMP);
  // payload: the slabs lie flat on top of each other and slide out edge first, one at a time
  {const p=FL.pay;if(M.S.visible){if(p&&!M.slot){M.slot=slot(DOOR);M.S.add(M.slot)}if(M.slot)M.slot.visible=!!p&&t>p[0]-60&&t<p[1]+90}
   sats.visible=!!p&&t>p[0]&&t<p[1]+300&&M.S.visible&&F.mode!=='earth';if(sats.visible){const n=FL.n<12?8:FL.n===12?22:FL.n===13?20:FL.n===16?24:26,x=cross(X.s.y,X.s.z);for(let i=0;i<NSAT;i++){const a=t-(p[0]+(p[1]-p[0])*i/Math.max(1,n-1));if(i>=n||a<0||a>800){mat.makeScale(0,0,0);sats.set(i,mat);continue}const w=Math.max(0,a-14),d=.0012+.0005*Math.min(a,14)+Math.min(.0005,.020/((p[1]-p[0])/(n-1)))*w,P=add(X.s.p,add(mul(X.s.y,DOOR/1000+.00005*w*(i%3-.6)),add(mul(X.s.z,-d),mul(x,.00004*w*(i%5-2)))));pos(w3,P);orient(q0,x,X.s.y,cross(x,X.s.y));q1.setFromAxisAngle(u3.set(.8,.1*(i%4-1.5),.35*(i%3-1)).normalize(),w*.012*(i%2?1:-1));mat.compose(w3,q0.multiply(q1),u3.set(1,1,1));sats.set(i,mat)}sats.done()}}
  // wreckage
  wr.g.visible=false;for(const q of['b','s'])if(D[q]&&(q===k||F.mode==='earth')&&!far){const o=q==='b'?FL.ob:FL.os,gnd=o==='boom'||o==='impact';if(!gnd&&o!=='breakup'&&!(q==='s'&&o==='lost'))continue;const T=D[q].T+(o==='boom'?(q==='s'?7.5:6):0),a=t-T,e=D[q].h[D[q].h.length-1];if(a<0||a>(gnd?14:40))continue;const p0=D[q].p[D[q].p.length-1],up=unit(p0);wr.draw({a,p0:gnd?add(p0,mul(up,.010)):p0,v:gnd?[0,0,0]:e<2?[0,0,0]:D[q].vend,up,h0:e,q:e>40?.009:.13,C,z:F.z,day,gnd,R:len(p0)-(gnd?Math.max(0,e):1e9)});break}
  // paths
  for(const id in lines){const l=lines[id];l.visible=far||F.z>1.5&&F.mode==='follow';if(l.visible){pos(l.position,[0,0,0]);l.material.uniforms.now.value=t}}
  // volume clouds: whichever is active and nearest
  let c=null;if(bL)for(const x of CL)if(t>=x.t0&&t<x.t1&&len(sub(x.B.o,bL.B.o))<180){const g=x.k?X[x.k].p:glob(x.B,mul(x.q,.001)),d=len(sub(g,C));if(d<120&&(!c||d<c.d-.05||x.t0>c.t0&&d<c.d+.5)){const r=x.f(t-x.t0);if(r.k>.01)c={...r,p:add(mul(loc(bL.B,g),1000),[0,0,r.dz||0]),age:t-x.t0,d,t0:x.t0,hot:r.hot||0}}}
  const tn=clamp(t,0,LS.u.tc.value),col=nb&&nb.B===BASE&&t>-.2&&t<LS.u.tc.value+90&&ca<300&&!far?(1-sm(LS.u.tc.value,LS.u.tc.value+90,t))*.55:0;let noz=[0,0,0],slope=1;if(col){const a=trail(tn),b=trail(Math.max(0,tn-.5)),d=sub(a,b);noz=mul(a,1000);slope=tn<3?1:clamp(d[2]/len(d),.3,1)}
  // fire that lights the clouds: the foot of the flame and, over the trench, both of its mouths
  let fire=null,haze=null;{const q=k==='b'||stack(t)?'b':'s',n=q==='b'?nB:nS,o=X[q],T=D[q]?D[q].T:0;if(bL&&n&&t<T+.2&&!nb.sea&&o.h<2.5){const e=mul(loc(bL.B,o.p),1000),ax=[dot(o.y,bL.B.e),dot(o.y,bL.B.n),dot(o.y,bL.B.u)],dn=Math.min(e[2]/Math.max(.3,ax[2]),45+60*Math.sqrt(n/33)),g=Math.max(Math.sqrt(n/33),t>FL.sep?.45:0)*sm(-.4,.8,t),p=add(e,mul(ax,-dn)),w=1-sm(60,420,e[2]),W=WING[FL.pad],r=62*sm(0,5,t);
    fire=[[p[0],p[1],Math.max(8,p[2]),0.95*g*(1-sm(300,1500,e[2]))+1e-4],[p[0]+Math.cos(W)*r,p[1]+Math.sin(W)*r,24,g*w],[p[0]-Math.cos(W)*r,p[1]-Math.sin(W)*r,24,g*w]]}
    if(n&&t>0&&t<T&&!far&&o.h<14){const L=(n>13?150:60)/1000,s2=p=>{v3(w3,sub(p,C)).project(cam);return[w3.x*.5+.5,w3.y*.5+.5,w3.z]},a=s2(o.p),b=s2(sub(o.p,mul(o.y,L))),d=len(sub(o.p,C));if(a[2]<1&&b[2]<1)haze=[a[0],a[1],b[0],b[1],Math.exp(-o.h/6),.014/d/Math.tan(cam.fov*RAD/2)*.5]}}
  const B=bL?bL.B:BASE;LS.render({fire,haze,wing:WING[FL.pad],t,up:gu,sun:su,h0:Math.max(.002,ca),air:1,day:.03+.97*day,column:col,cloud:c,eyeL:bL?bL.eye:mul(loc(B,C),1000),noz,slope,basis:[B.e,B.n,B.u]});overlay(t)}
function trail(t){return loc(BASE,samp('b',t).p)}

// ---- labels
const pv=new THREE.Vector3(),lab={};
function project(p){const d=sub(p,F.C);pv.set(d[0],d[1],d[2]).multiplyScalar(1/len(d)).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-1e-4)return null;pv.applyMatrix4(cam.projectionMatrix);return[(pv.x+1)/2*W,(1-pv.y)/2*H]}
function label(id,p,text,color,cls=''){let e=lab[id];if(!p||p[0]<-20||p[0]>W-20||p[1]<0||p[1]>H-DK){if(e)e.hidden=true;return}if(!e){e=lab[id]=document.createElement('span');e.style.setProperty('--c',color);e.className=cls;$('labels').append(e)}e.hidden=false;if(e.textContent!==text)e.textContent=text;e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}
const hidden=p=>{const c=F.C,d=sub(p,c),l=len(d),u=mul(d,1/l),m=-dot(c,u);return m>0&&m<l&&len(add(c,mul(u,m)))<R*.999};
function overlay(t){const far=F.mode==='earth',show={},put=(id,p,s,c,cls)=>{if(hidden(p))return;show[id]=1;label(id,project(p),s,c,cls)};
  if(far){if(len(sub(F.X[F.k].p,BASE.o))>1500)put('pad',BASE.o,'星際基地','#c9d6e4','ring');for(const k of['s','b'])if(D[k]&&(alive(k,t)||t<D[k].T+60)&&!(k==='b'&&t>3600)&&!(k==='s'&&stack(t)))put(k,F.X[k].p,k==='b'?(stack(t)?'星艦':'助推器'):'星艦',k==='b'&&!stack(t)?'#7fc4ff':'#f0603c')}
  else{const o=F.k==='b'?'s':'b';if(D[o]&&!stack(t)&&alive(o,t)&&t<900&&t<D[o].T+40){const d=len(sub(F.X[o].p,F.C));if(d>.6&&d<2500)put(o,F.X[o].p,`${o==='b'?'助推器':'星艦'} ${num(d,d<10?1:0)} 公里`,o==='b'?'#7fc4ff':'#f0603c')}}
  if(cons&&cons.visible)conL.forEach((c,i)=>{vx.set(...c.at).applyMatrix3(starM);const p=add(F.C,mul([vx.x,vx.y,vx.z],1e7));put('c'+i,p,c.name,'#8fa9d6','con')});
  for(const k in lab)if(!show[k])lab[k].hidden=true}

// ---- instruments
const PLAY='<svg width="20" height="22" fill="currentColor"><path d="M2 1l17 10L2 21z"/></svg>',PAUSE='<svg width="20" height="22" fill="currentColor"><path d="M2 1h6v20H2zM12 1h6v20h-6z"/></svg>';
const COL={b:'#7fc4ff',s:'#f0603c'};
function phase(t){const f=FL;if(t<0)return`倒數 ${Math.ceil(-t)} 秒`;if(S.tgt==='b'||!D.s){const T=D.b.T;if(t>T)return{catch:'助推器已被發射塔接住',splash:'助推器已軟著陸海面',boom:'助推器已落海',breakup:f.n===1?'火箭已解體':'助推器已爆炸',impact:'助推器已撞上海面'}[f.ob];if(stack(t))return f.spin&&t>f.spin?'失控翻滾':'升空';if(f.spin)return'失控翻滾';if(t<f.bb[0])return'助推器翻身';if(t<f.bb[1])return'返航點火';if(f.lb&&t>f.lb)return'助推器減速';return'助推器滑降'}
  const T=D.s.T;if(t>T)return{catch:'星艦已被發射塔接住',boom:'星艦已落海',splash:'星艦已軟著陸海面',float:'星艦漂浮在海面',breakup:'星艦已解體',lost:'星艦已失去'}[f.os];if(stack(t))return'升空';if(f.tum&&t>f.tum)return f.en&&t>f.en?'失控重返大氣層':'失去姿態控制';if(t<f.seco)return'星艦加速中';if(f.sl&&t>f.sl)return'翻身減速';if(f.en&&t>f.en)return X0().h<20?'腹部朝下滑降':'重返大氣層';if(eng(f.es,t))return'太空中點火';return f.n>=14&&t>1547?'繞行地球':'太空滑行'}
const X0=()=>F.X[F.k];
const ringPts=RINGS.flatMap(([n,r])=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2+(n===10?.31:0);return[Math.cos(a)*r,Math.sin(a)*r,.6]})),shipPts=[0,1,2].map(i=>[Math.cos(i*2.0944+.52)*1.05,Math.sin(i*2.0944+.52)*1.05,.72]).concat([0,1,2].map(i=>[Math.cos(i*2.0944-.52)*3.1,Math.sin(i*2.0944-.52)*3.1,1.25]));
let ringK='';
function rings(t){const nb=t<-.1?0:t>D.b.T?0:eng(FL.eb,t),ns=D.s&&t<=D.s.T?eng(FL.es,t):0,key=[nb,ns,FL.n].join();if(key===ringK)return;ringK=key;const g=(P,l,n,tot,id,nm)=>{$(id).innerHTML=`<svg viewBox="-5 -5 10 10" aria-hidden="true"><circle r="4.75" fill="#0c0b0a99" stroke="#ffffff40" stroke-width=".12"/>${P.map((p,i)=>`<circle cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" r="${p[2]}" fill="${l[i]?'#fff3dc':'#ffffff1f'}"/>`).join('')}</svg><span>${nm}<b>${n} / ${tot}</b></span>`};
  g(ringPts,lit(nb,33),nb,33,'eb','助推器引擎');g(shipPts,lit(ns,6),ns,6,'es','星艦引擎')}
let uiN=0;
function ui(t){const k=F.k,s=F.s,d=new Date(FL.T0+t*1000),r=real(k,Math.min(t,D[k].T));
  $('date').textContent=clock(t);$('phase').textContent=phase(t);
  const pd=PAD[FL.pad],g=len(sub(mul(unit(s.p),R),glob(BASE,[pd[0]/1000,pd[1]/1000,0]))),dr=2*R*Math.asin(clamp(g/2/R,0,1)),v=t>D[k].T||t<0?0:s.kmh,h=Math.max(0,s.h-(stack(t)?.022:0)),L=[['速度',num(v)+' 公里／時'],['高度',h<10?num(h,h<1?2:1)+' 公里':num(h)+' 公里'],['離發射場',dr<10?num(dr,1)+' 公里':num(dr)+' 公里'],['世界協調時',`${d.getUTCMonth()+1}/${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`],['數據',t<0||t>D[k].T?'':r===1?'轉播讀數':r===2?'速度是讀數，高度重建':'重建']];
  const x=L.filter(x=>x[1]).map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join(''),dl=$('tele').firstElementChild;if(dl.innerHTML!==x)dl.innerHTML=x;rings(t);
  const e=effRate(t),u=rateOf(S.rate);$('rateT').textContent=`1 秒 = ${e<1.15?'1 秒（真實時間）':span(e)}${live()||e<=u*1.2?'':'，滑行快轉中'}`;
  for(const b of document.querySelectorAll('#tg button'))b.setAttribute('aria-pressed',b.dataset.k===k);chart(t)}
const base2=t=>{let p=-1e9,n=1e9;for(const[a,b]of WIN){if(t>=a&&t<=b)return 1;if(b<t)p=Math.max(p,b);if(a>t)n=Math.min(n,a)}return n>1e8?1:clamp(Math.min((n-t)/.7,(t-p)/.7+1),1,FL.en&&t>FL.en?24:2e4)};
const effRate=t=>{if(live())return Math.max(1,effR);const u=rateOf(S.rate);return $('slow').checked?Math.max(u,Math.min(base2(t)*Math.max(1,u),2e4)):u};
// the chart doubles as the time line; solid = read from the webcast, dashed = reconstructed
function rng(t){const f=FL;if(S.range==='all'||!D.s)return[TS(),TEND];const a=Math.max(f.seco||0,D.b.T)+40;if(t<a)return[TS(),a];if(f.en&&t>f.en-120)return[f.en-120,TEND];return[a,f.en?f.en-120:TEND]}
const memoC={};let drag=null;
function curve(k,R0){const id=[FL.n,k,...R0].join();if(memoC[id])return memoC[id];const a=[],n=420;for(let i=0;i<=n;i++){const t=R0[0]+(R0[1]-R0[0])*i/n;if(t<0||t>D[k].T)continue;const s=samp(k,t);a.push([t,s.kmh/1000,s.h,real(k,t)===1])}return memoC[id]=a}
function chart(t){const c=$('chart'),pr=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*pr)||c.height!==Math.round(h*pr)){c.width=Math.round(w*pr);c.height=Math.round(h*pr)}
  const g=c.getContext('2d'),R0=drag||rng(t),ks=D.s?['b','s']:['b'],i=S.q==='v'?1:2,A={};let mx=0;for(const k of ks){A[k]=curve(k,R0);for(const p of A[k])mx=Math.max(mx,p[i])}const st=[1,2,3,5,10,20,30,40,60,100,150,200,300].find(x=>x*2>=mx)||400,top=st*2,x0=40,y0=h-20,X=x=>x0+(x-R0[0])/(R0[1]-R0[0])*(w-x0-4),Y=v=>y0-v/top*(y0-24);c._R=R0;c._x0=x0;
  g.setTransform(pr,0,0,pr,0,0);g.clearRect(0,0,w,h);g.font='13px "Barlow Semi Condensed","Noto Sans TC",sans-serif';g.fillStyle='#b3ada1';g.textAlign='left';g.fillText(S.q==='v'?'速度（千公里／時）':'高度（公里）',0,13);
  if(w>560){let x=150;for(const[c0,n]of D.s?[['#7fc4ff','助推器'],['#f0603c','星艦']]:[['#7fc4ff','整支火箭']]){g.fillStyle=c0;g.fillRect(x,8,14,3);g.fillStyle='#b3ada1';g.fillText(n,x+19,13);x+=76}g.strokeStyle='#b3ada1';g.lineWidth=2;g.setLineDash([4,4]);g.beginPath();g.moveTo(x,9);g.lineTo(x+18,9);g.stroke();g.setLineDash([]);g.fillText('重建',x+24,13)}
  g.textAlign='right';g.strokeStyle='#ffffff1f';g.lineWidth=1;g.fillStyle='#b3ada1';for(const v of[0,st,top]){g.fillText(num(v),x0-6,Y(v)+4);g.beginPath();g.moveTo(x0,Y(v));g.lineTo(w,Y(v));g.stroke()}
  g.textAlign='center';const D0=R0[1]-R0[0],q=[60,120,300,600,1200,1800,3600,7200,14400,21600].find(x=>D0/x<=(w<600?5:9))||43200;for(let x=Math.ceil(Math.max(0,R0[0])/q)*q;x<=R0[1];x+=q)if(X(x)<w-26)g.fillText(x?(q>=3600?x/3600+' 時':R0[0]>7000?Math.floor(x/3600)+':'+p2(x/60%60):num(x/60)+' 分'):'升空',X(x),h-4);
  for(const k of ks)for(const past of[0,1]){g.strokeStyle=COL[k];g.globalAlpha=past?1:.42;g.lineWidth=past?2.5:1.6;let P=null;for(const p of A[k]){if(past&&p[0]>t)break;if(P){g.setLineDash(p[3]?[]:[5,4]);g.beginPath();g.moveTo(X(P[0]),Y(P[i]));g.lineTo(X(p[0]),Y(p[i]));g.stroke()}P=p}}
  g.setLineDash([]);g.globalAlpha=1;for(const e of FL.EV)if(e.chip&&e.t>=R0[0]&&e.t<=R0[1]){g.fillStyle='#e8cfa0';g.fillRect(X(e.t)-1,y0-5,2,5)}
  const px=clamp(X(t),x0,w-4);g.strokeStyle='#f3efe6';g.lineWidth=1;g.beginPath();g.moveTo(px,18);g.lineTo(px,y0);g.stroke();const k=F.k,s=F.s;if(t<=D[k].T){g.fillStyle=COL[k];g.beginPath();g.arc(px,Y(S.q==='v'?s.kmh/1000:s.h),4,0,7);g.fill()}
  c.setAttribute('aria-valuetext',`${clock(t)}，速度 ${num(s.kmh)} 公里每小時，高度 ${num(s.h)} 公里`)}

// ---- control
const snd=new Sound();
function hear(t){if(!snd.ctx)return;const s=F.s,d=len(sub(s.p,F.C))*1000,near=F.mode!=='earth';const f=FL,cr=f.en&&t>f.en-60||t<f.seco+30||!D.s?(t>(f.sl||1e9)-40||t<200||!D.s?'launch':'flyby'):'cruise';snd.update({t,wet:WT()!==null?sm(WT(),WT()+2,t)*(1-sm(1,8,t)):0,play:S.play&&!drag&&effRate(t)<8,d:F.mode==='board'?12:d,h:Math.max(0,Math.max(s.h,len(F.C)-R)),near,ship:F.k==='s'&&!stack(t),alive:t<=D[F.k].T+.2,phase:cr})}
function direct(e){if(live()||!$('auto').checked)return;S.tgt=e.g;setView(e.v,1);for(const k in ORB){ORB[k].fov=null;if(k==='follow')ORB[k].z=null}ORB.tower.yaw=ORB.tower.pitch=0}
function seek(t,show){S.t=clamp(t,TS(),TEND);snap=true;const L=FL.EV,e=L.find(e=>Math.abs(e.t-S.t)<=6&&e.chip);if(show&&e){say(e.text);direct(e)}else $('cap').style.opacity=0;S._e=L.findIndex(e=>e.t>S.t+(show?6:.5));if(S._e<0)S._e=L.length}
function say(s){if(live())return;$('cap').textContent=s;$('cap').style.opacity=1;lastCap=performance.now()}
function setPlay(p){S.play=p;$('play').innerHTML=p?PAUSE:PLAY;$('play').setAttribute('aria-label',p?'暫停':'播放')}
function setView(v,auto){if(!auto)$('auto').checked=false;S.view=v;snap=true;document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
// picture levels: [pixel ratio, most megapixels, smoke scale, most smoke kilopixels, smoke step, most steps, redraw smoke every n frames, antialiasing]
const LEV=[[2,5,.5,560,1,140,1,4],[1.25,2.6,.36,300,1.15,120,1,4],[.75,1.3,.32,130,1.4,90,1,4],[.62,.7,.3,60,1.8,70,2,0],[.45,.35,.3,26,2.4,50,3,0]],QL={'2':0,'1.25':1,'.75':2};let lvl=1;
function size(){W=innerWidth;H=innerHeight;DK=S.started?$('deck').offsetHeight:0;CH=live()&&W<=600?$('cast').offsetHeight+60:0;document.documentElement.style.setProperty('--dk',DK+'px');const Q=LEV[lvl];gl.setPixelRatio(Math.min(Q[0],(devicePixelRatio||1)*1.5,Math.sqrt(Q[1]*1e6/(W*H))));gl.setSize(W,H,false);LS.vol=Q[2];LS.cap=Q[3]*1e3;LS.u.cs.value=Q[4];LS.u.mx.value=Q[5];LS.skip=Q[6];if(LS.A.samples!==Q[7]){LS.A.samples=Q[7];LS.A.dispose()}LS.size(cv.width,cv.height);if(stars)stars.material.uniforms.pr.value=gl.getPixelRatio()}
function zoom(k){const v=F?F.mode:S.view,o=ORB[v];if(v==='tower')o.fov=clamp((o.fov||F.fov)*k,.2,70);else if(v==='follow')o.z=clamp((o.z||F.z*1000)*k,14,4e6);else if(v==='earth')o.z=clamp(o.z*k,1.12,12)}
async function need(n){if(CACHE[n])return;const d=await json(`data/f${p2(n)}.json`);for(const k in d)if(d[k].t&&!d[k].d)prep(d[k]);CACHE[n]=d}
async function fly(n,go=true){leave(1);$('pick').inert=true;try{await need(n)}finally{$('pick').inert=false}use(n);seek(TS());say(FL.sum);if(go){begin();setPlay(true)}}
// put flight n (already loaded) on stage
function use(n){const f=FLIGHTS[n-1];if(FL===f)return;D=CACHE[n];FL=f;memoS.t=NaN;ringK='';snap=true;drag=null;
  TEND=Math.max(D.b.T,D.s?D.s.T:0)+(f.os==='catch'||f.os==='float'?45:32);
  const w=[[TS()-1,(f.seco||D.b.T)+10],[D.b.T-60,Math.min(TEND,D.b.T+14)]];if(D.s)w.push([D.s.T-50,TEND]);if(f.en)w.push([f.en-5,f.en+60]);for(const e of f.EV)w.push([e.t-6,e.t+10]);WIN=w.filter(x=>x[1]>x[0]);
  CL=clouds();snd.flight({...f,bangs:[[D.b.T,f.ob==='catch'?.4:1.2],...(f.ob==='catch'?[[D.b.T-32,1],[D.b.T-31.6,.9]]:[]),...(f.ob==='boom'?[[D.b.T+6,1.2]]:[]),...(D.s?[[D.s.T,f.os==='catch'?.4:1],...(f.os==='catch'?[[D.s.T-120,.9],[D.s.T-119.6,.8]]:[]),...(f.os==='boom'?[[D.s.T+7.5,1.3]]:[])]:[])]});LS.setTrail(trail,Math.min(D.b.T,D.s?f.sep:200));line('b',D.b,COL.b);if(D.s)line('s',D.s,COL.s);else if(lines.s){scene.remove(lines.s);delete lines.s}
  $('ttl').textContent=`第 ${n} 次試飛`;$('veh').textContent=`${f.lift.slice(0,10).replaceAll('-','/')}　${VER[f.ver]}　${f.B.split('（')[0]}／${f.S}`;$('tg').hidden=!D.s;
  $('jump').innerHTML=f.EV.map((e,i)=>e.chip?`<button data-i="${i}">${e.chip}</button>`:'').join('');$('jump').scrollLeft=0;S.tgt='b';S.rate=0;$('rate').value=0;ORB.follow.yaw=2.25;ORB.follow.pitch=.1;for(const k in ORB){ORB[k].fov=null}ORB.follow.z=null;ORB.earth.z=3.1;ORB.tower.yaw=ORB.tower.pitch=0;
  setView('tower',1);document.title=`第 ${n} 次試飛 - 星艦歷次試飛模擬`}
let show=null,effR=1;const live=()=>show&&show.on;
function leave(quiet){if(!live())return;show.stop();S.rate=0;$('rate').value=0;$('auto').checked=true;S._e=FL.EV.findIndex(e=>e.t>S.t+.5);if(S._e<0)S._e=FL.EV.length;if(!quiet)say('已離開轉播，現在由你操作。')}
async function onair(i){if(!show||!show.D)return;$('go2').disabled=$('live').disabled=true;try{await Promise.all(show.N.map(need))}finally{$('go2').disabled=$('live').disabled=false}begin();show.start(i)}
function begin(){$('start').hidden=true;document.body.classList.remove('intro');if(!S.started){S.started=true;try{snd.start()}catch(e){console.error(e)}}size()}
function picker(){leave(1);setPlay(false);document.body.classList.add('intro');$('start').hidden=false;$('back').hidden=!S.started;$('pick').querySelector(`[data-n="${FL?FL.n:16}"]`)?.focus()}
function controls(){
  const P0=(()=>{try{return JSON.parse(localStorage.getItem('sssound'))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem('sssound',JSON.stringify({fx:$('sfx').checked,mu:$('mus').checked,vol:+$('vol').value}))}catch(e){}};
  $('sfx').checked=P0.fx??true;$('mus').checked=P0.mu??true;$('vol').value=P0.vol??70;snd.set('fx',$('sfx').checked);snd.set('mu',$('mus').checked);snd.set('vol',$('vol').value/100);
  $('sfx').onchange=e=>{snd.set('fx',e.target.checked);keep()};$('mus').onchange=e=>{snd.set('mu',e.target.checked);keep()};$('vol').oninput=e=>{snd.set('vol',e.target.value/100);keep()};
  addEventListener('pointerdown',e=>{if($('set').open&&!$('set').contains(e.target))$('set').open=false});
  const badge=(s,k)=>`<i class="${/接住|軟著陸|漂浮|受控/.test(s)?'ok':/重落|改落/.test(s)?'mid':'bad'}">${k}</i>${s}`;
  $('pick').innerHTML=FLIGHTS.slice().reverse().map(f=>`<button data-n="${f.n}"><b>第 ${f.n} 次</b><time>${f.lift.slice(0,10).replaceAll('-','/')}</time><em>${VER[f.ver]}</em><span>${badge(f.rb,'助')}</span><span>${badge(f.rs,'星')}</span></button>`).join('');
  $('pick').onclick=e=>{const b=e.target.closest('button');if(b)fly(+b.dataset.n)};$('back').onclick=()=>{begin();setPlay(true)};$('other').onclick=picker;
  $('views').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('');$('views').onclick=e=>{const v=e.target.dataset.v;if(v)setView(v)};
  $('tg').onclick=e=>{const k=e.target.dataset.k;if(k){$('auto').checked=false;S.tgt=k;snap=true;ORB.follow.z=null;ORB.tower.fov=null;ORB.tower.yaw=ORB.tower.pitch=0}};
  $('jump').onclick=e=>{const i=e.target.dataset.i;if(i===undefined)return;leave();const v=FL.EV[+i];$('auto').checked=true;S.rate=0;$('rate').value=0;seek(v.t-(v.t>8?4:v.t===0?3:v.t<0?1.5:0),1);setPlay(true)};
  $('auto').onchange=e=>{if(e.target.checked){const L=FL.EV.filter(e=>e.t<=S.t+4);if(L.length)direct(L[L.length-1])}};
  $('live').onclick=()=>onair(0);$('go2').onclick=()=>onair(0);$('shx').onclick=()=>leave();$('shch').onchange=e=>show.jump(+e.target.value);
  $('play').onclick=()=>{if(S.t>=TEND)seek(TS());setPlay(!S.play)};$('rate').oninput=e=>{const v=+e.target.value;leave();$('rate').value=v;S.rate=+e.target.value};$('q').onchange=()=>{blv=lvl=QL[$('q').value];slowT=0;hold=0;ups=0;size()};
  $('range').onclick=e=>{const d=e.target.dataset;if(d.r)S.range=S.range==='all'?'auto':'all';if(d.q)S.q=d.q;for(const b of $('range').children)b.setAttribute('aria-pressed',b.dataset.r?S.range==='all':b.dataset.q===S.q)};
  $('about').onclick=$('about2').onclick=()=>$('src').showModal();$('close').onclick=()=>$('src').close();
  const c=$('chart'),to=e=>{const Q=drag,r=c.getBoundingClientRect();seek(Q[0]+(e.clientX-r.left-c._x0)/(r.width-c._x0-4)*(Q[1]-Q[0]))};c.onpointerdown=e=>{leave();drag=c._R;c.setPointerCapture(e.pointerId);to(e)};c.onpointermove=e=>drag&&to(e);c.onpointerup=c.onpointercancel=()=>drag=null;
  c.onkeydown=e=>{const d={ArrowLeft:-10,ArrowRight:10,PageDown:-60,PageUp:60}[e.key];if(d){e.preventDefault();e.stopPropagation();leave();seek(S.t+d)}};
  const P=new Map();let pinch=0;cv.onpointerdown=e=>{if(live())show.tw=[];P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom(pinch/d);pinch=d;return}const v=F.mode,o=ORB[v];if(v==='tower'||v==='board'){const q=F.fov/900;o.yaw=clamp(o.yaw-dx*q*1.6*RAD*8,-3.2,3.2);o.pitch=clamp(o.pitch+dy*q*1.6*RAD*8,-1.4,1.4)}else{o.yaw-=dx*.006;o.pitch=clamp(o.pitch+dy*.005,-1.45,1.45)}};
  cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pinch=0};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))};
  addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='checkbox'||$('src').open||!S.started||!$('start').hidden)return;if(e.code==='Space'){if(/BUTTON|SUMMARY|INPUT/.test(e.target.tagName))return;e.preventDefault();$('play').click()}else if(e.key>='1'&&e.key<='4')setView(VIEWS[e.key-1][0]);else if(e.key==='b'||e.key==='s')$('tg').querySelector(`[data-k=${e.key}]`).click();else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){leave();S.rate=clamp(S.rate+(e.key==='ArrowRight'?50:-50),0,1000);$('rate').value=S.rate}});
  addEventListener('resize',size)}
let last=0,slowT=0,hold=0,lost=0,good=0,ups=0,blv=1;
function frame(now){const raw=(now-last)/1000||0,dt=Math.min(.1,raw);last=now;if(lost){requestAnimationFrame(frame);return}
  // too slow for this graphics card, or something else is using it: step the picture down at once instead of letting the show freeze. One long frame is ignored (tab switch, first frame).
  if(S.play&&!document.hidden&&raw<20){hold=raw>.3?hold+1:0;slowT=raw>.036?slowT+Math.min(raw,1):Math.max(0,slowT-raw*.7);if(lvl<LEV.length-1&&(hold>=2||slowT>1.6)){lvl=hold>=2?Math.min(LEV.length-1,lvl+2):lvl+1;hold=0;slowT=0;good=0;size()}
    // running easily again for a while: take back one level, a few times at most
    good=raw<.022?good+raw:Math.max(0,good-raw*4);if(good>9&&lvl>blv&&ups<4){lvl--;ups++;good=0;size()}}
  if($('start').hidden||!S.started)step(dt);requestAnimationFrame(frame)}
function step(dt){if(live()){const p=S.t,n=FL.n;S.t=clamp(show.tick(dt,S.play),-3600,TEND);if(S.play&&dt&&n===FL.n){const q=(S.t-p)/dt;if(q>=0&&q<4e6)effR+=(q-effR)*Math.min(1,dt*4)}else if(n!==FL.n)effR=1}
  else if(S.play&&!drag){for(let i=0;i<8;i++)S.t=Math.min(TEND,S.t+effRate(S.t)*dt/8);if(S.t>=TEND){S.t=TEND;setPlay(false);say(FL.sum)}
    while(S._e<FL.EV.length&&FL.EV[S._e].t-(FL.EV[S._e].chip?4:0)<=S.t){const e=FL.EV[S._e++];say(e.text);direct(e)}}
  if(performance.now()-lastCap>9000&&S.play)$('cap').style.opacity=0;draw(dt);hear(S.t);if(uiN++%4===0)ui(S.t)}
async function json(u){const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()}
async function boot(){
  $('real').innerHTML=REAL.map(x=>`<li>${x}</li>`).join('');$('sim').innerHTML=SIM.map(x=>`<li>${x}</li>`).join('');controls();size();$('go').onclick=()=>fly(16);show=new Show({S,ORB,snd,setView,setPlay,size,say,use,snap:()=>{snap=true}});total++;const sl=show.load().then(()=>{$('go2').disabled=false}).catch(e=>console.error(e)).finally(tick);
  const big=gl.capabilities.maxTextureSize>=8192;const[st,co]=await Promise.all([json('data/stars.json'),json('data/constellations.json'),fly(16,false),LS.load(tex),tex(big?'earth_day.webp':'earth_day_4k.webp').then(x=>{if(x)earth.material.uniforms.day.value=x}),tex('earth_night.webp').then(x=>{if(x)earth.material.uniforms.night.value=x})]);
  makeStars(st);makeCons(co);size();$('load').textContent='正在準備火焰和煙霧';await Promise.race([LS.warm().catch(e=>console.error(e)),new Promise(r=>setTimeout(r,25000))]);$('cap').style.opacity=0;$('load').textContent='';$('go').disabled=false;$('pick').inert=false;
  window.sim={show,onair,leave,use,need,S,ORB,FLIGHTS,fly,step,seek,setView,setPlay,state,samp,draw,ui,LS,gl,snd,THREE,effRate,scene,cam,get F(){return F},get D(){return D},get FL(){return FL},get TEND(){return TEND}};
  if(location.hash.includes('test'))return;ORB.follow.yaw=2.25;draw(0);requestAnimationFrame(frame)}
boot().catch(e=>{console.error(e);$('load').textContent='載入失敗，請重新整理頁面。'});
