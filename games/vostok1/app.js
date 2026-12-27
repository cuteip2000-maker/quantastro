// Vostok 1, 12 April 1961. The flight is worked out beforehand (tools/traj.py) and stored as positions fixed to the turning Earth.
import * as THREE from './lib/three.module.js';
import {Site,PAD,LAND,SINK} from './launch.js';
import {Vehicles,Glow,FULL,CAP,LV,LF} from './ship.js';
import {dress,pose as pose0,alive} from './model.js';
let lifeT=0;const pose=(m,n,p)=>{pose0(m,n,p);const t=S.t;alive(m,n,lifeT,{load:n==='sit'?sm(5600,5650,t)*(1-sm(5735,5775,t)):0,talk:n==='sit'?1:0})};
import {Sound} from './sound.js';
import {Show} from './show.js';
import {EV,REAL,SIM,SUM,MARK} from './content.js';
const $=i=>document.getElementById(i),U=10,R=6371.0088,RE=6378.137,RP=6356.752,RAD=Math.PI/180,WE=7.292115e-5;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- vectors in km, Earth-fixed frame (x to 0 deg, y to 90 deg E, z to the north pole), double precision
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{const l=len(a)||1;return mul(a,1/l)}, lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const perp=(v,n)=>{const w=sub(v,mul(n,dot(v,n)));return len(w)<1e-9?unit(cross(n,[.3,.9,.1])):unit(w)};
const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))};

const ll=(la,lo)=>[Math.cos(la*RAD)*Math.cos(lo*RAD),Math.cos(la*RAD)*Math.sin(lo*RAD),Math.sin(la*RAD)];
const num=(x,d=0)=>(Math.abs(x)<.5*10**-d?0:x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}), p2=n=>String(n).padStart(2,'0');

const span=s=>s<60?num(s,s<10&&Math.abs(s-Math.round(s))>.05?1:0)+' 秒':num(s/60,1)+' 分鐘';
const clock=t=>{const a=Math.abs(t),h=Math.floor(a/3600),m=Math.floor(a/60)%60,s=Math.floor(t<0?Math.ceil(a)%60:a%60);return(t<0?'T−':'T+')+(h?h+':'+p2(m):m)+':'+p2(s)};
const rz=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]};
const rloc=u=>1/Math.sqrt((u[0]*u[0]+u[1]*u[1])/(RE*RE)+u[2]*u[2]/(RP*RP)); // surface radius along a unit vector
const gdir=(la,lo)=>ll(Math.atan((RP/RE)**2*Math.tan(la*RAD))/RAD,lo);

// ---- times of the flight, seconds after liftoff
const T={bo:119,fr:156,co:300,cut:676,sep:686,ret:4714.3,re1:4758.3,mod:5340},TEND=6445,TS=()=>-14;
let D=null,T0=0;
const era=t=>D.era+WE*t;
function sunU(t){const d=(T0+t*1000)/864e5+2440587.5-2451545,g=(357.528+.9856003*d)*RAD,l=(280.46+.9856474*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.4393*RAD;return rz([Math.cos(l),Math.sin(l)*Math.cos(e),Math.sin(l)*Math.sin(e)],-era(t))}
function herm(L,t){const n=L.length;let lo=L._i||0;t=clamp(t,L[0][0],L[n-1][0]);if(!(L[lo][0]<=t&&t<=L[lo+1][0])){lo=0;let hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;L[m][0]<=t?lo=m:hi=m}L._i=lo}
  const A=L[lo],B=L[lo+1],H=B[0]-A[0]||1,x=(t-A[0])/H,x2=x*x,x3=x2*x,p=[0,0,0],v=[0,0,0];for(let j=1;j<4;j++){const d=B[j]-A[j],u=A[j+3],w=B[j+3];p[j-1]=A[j]+d*(3*x2-2*x3)+H*(u*(x3-2*x2+x)+w*(x3-x2));v[j-1]=d/H*(6*x-6*x2)+u*(3*x2-4*x+1)+w*(3*x2-2*x)}return{p,v}}
const memoT={};
// k: c spacecraft, p pilot, or a dropped piece. vr: speed over the turning ground, v: speed in space
function samp(k,t){const M=memoT[k];if(M&&M.t===t)return M;const L=k==='c'||k==='p'?D[k]:D.j[k],q=herm(L,t),u=unit(q.p);if(t<=L[0][0]&&k==='c')q.v=[0,0,0];if(t>=L[L.length-1][0])q.v=[0,0,0];return memoT[k]={t,p:q.p,vr:q.v,v:add(q.v,[-WE*q.p[1],WE*q.p[0],0]),u,h:len(q.p)-rloc(u)}}
const enu=(la,lo)=>{const g=gdir(la,lo),u=ll(la,lo),e=unit(cross([0,0,1],u));return{e,n:cross(u,e),u,o:mul(g,rloc(g))}},BP=enu(...PAD),BL=enu(...LAND);
const loc=(B,p)=>{const d=sub(p,B.o);return[dot(d,B.e),dot(d,B.n),dot(d,B.u)]},glob=(B,q)=>add(B.o,add(mul(B.e,q[0]),add(mul(B.n,q[1]),mul(B.u,q[2]))));

// ---- attitude. y: nose, z: the side with the pilot's hatch
const orth=(y,z)=>({y,z:perp(z,y)});
let HD=null;
function pitchAt(t){const P=D.pitch;t=clamp(t,P[0][0],P[P.length-1][0]);let i=0;while(i<P.length-2&&P[i+1][0]<t)i++;const a=P[i],b=P[i+1];return mix(a[1],b[1],(t-a[0])/(b[0]-a[0]))*RAD}
function stack(t){const s=samp('c',t),h=perp(t>60?s.vr:HD,s.u),a=t<4?Math.PI/2:pitchAt(t);return orth(add(mul(h,Math.cos(a)),mul(s.u,Math.sin(a))),add(mul(h,Math.sin(a)),mul(s.u,-Math.cos(a))))}
const retro=t=>{const s=samp('c',t),v=unit(s.v),c=Math.cos(D.al),q=Math.sin(D.al);return orth(add(mul(v,-c),mul(perp(s.u,v),-q)),mul(s.u,-1))};
const spinAx=a=>unit(add(mul(a.z,.45),mul(cross(a.y,a.z),.89)));
const memoA={};
function craft(t){if(memoA.t===t)return memoA;let a;
  if(t<=T.cut)a=stack(t);
  else if(t<T.ret-20){const s0=memoA.s0=memoA.s0||stack(T.cut),ax=unit(add(mul(s0.z,.75),mul(s0.y,.35))),e=t-T.sep,g=e<0?0:(e<30?e*e/60:e-15)*.042,k=sm(4150,4560,t);a={y:turn(s0.y,ax,g),z:turn(s0.z,ax,g)};if(k>0){const r=retro(t);a=k>=1?r:orth(unit(add(lerp(a.y,r.y,k),mul(cross(r.y,r.z),.4*k*(1-k)))),lerp(a.z,r.z,k))}}
  else if(t<T.re1)a=retro(t);
  else{const r=memoA.r=memoA.r||retro(T.re1),ax=spinAx(r),e=t-T.re1,w=30*RAD,g=w*(e<4?e*e/8:e-2),sp=x=>({y:turn(r.y,ax,x),z:turn(r.z,ax,x)});
    if(t<T.mod)a=sp(g);
    else{const s=samp('c',t),q=t-T.mod,b=sp(w*(T.mod-T.re1-2)+w*20*(1-Math.exp(-q/20))),down=t<6e3?unit(lerp(mul(s.vr,-1/(len(s.vr)||1)),s.u,sm(5900,5960,t))):s.u,x=perp(cross(BL.e,s.u),down),am=t<D.drog?1.5*Math.exp(-q/70)+.22*sm(5560,5640,t)*(1-sm(D.drog-30,D.drog,t)):t<D.capL?.10*Math.exp(-(t-D.drog)/60)+.035:0,ph=q*.55;let y=add(down,add(mul(x,Math.tan(am*.7)*Math.sin(ph)),mul(cross(down,x),am*.6*Math.cos(ph*.83))));if(t>=D.capL)y=add(s.u,mul(add(BL.e,mul(BL.n,-.6)),.42*sm(0,.7,t-D.capL)));
      a=orth(unit(y),t>D.drog?add(BL.e,mul(BL.n,-.75)):add(x,mul(cross(down,x),.4)));const k=sm(0,26,q);if(k<1)a=orth(unit(lerp(b.y,a.y,k)),lerp(b.z,a.z,k))}}
  memoA.t=t;memoA.y=a.y;memoA.z=a.z;return memoA}
const memoS={};
function state(t){if(memoS.t===t)return memoS;const c=samp('c',t),a=craft(t),K=sm(500,T.cut,t),S=memoS;S.t=t;S.c={...c,y:a.y,z:a.z};
  // the track marks the foot of the rocket at liftoff and the cabin once in orbit
  S.o=sub(sub(c.p,mul(a.y,CAP/1000*K)),mul(BP.u,SINK/1000*(1-sm(20,140,t))));S.b=t<T.cut?add(S.o,mul(a.y,CAP/1000)):c.p;if(t>=D.capL)S.b=add(c.p,mul(c.u,.00104));else if(t>D.capL-9)S.b=add(c.p,mul(c.u,.00104*sm(D.capL-9,D.capL,t)));
  S.p=null;if(t>=D.seat){const p=samp('p',t),f=perp(sub(BL.o,samp('p',D.land-60).p),p.u),e=t-D.seat,sw=.16*Math.exp(-Math.max(0,t-D.main)/50)+.03;let y=p.u,z=f;if(t<D.main){const w=1.3*Math.exp(-e/7);y=unit(add(p.u,add(mul(f,w*Math.sin(e*1.1)),mul(cross(f,p.u),w*.5*Math.cos(e*.9)))))}else if(t<D.land){const q=t-D.main;y=unit(add(p.u,add(mul(f,sw*Math.sin(q*1.05)),mul(cross(f,p.u),sw*.7*Math.cos(q*.8)))))}else z=add(mul(BL.n,-1),mul(BL.e,.75));S.p={...p,...orth(y,z)}}
  return S}
const tgt=t=>S.tgt==='p'&&t>=D.seat?'p':'c';

// ---- three.js scene. The camera always sits at the origin so metres and thousands of km coexist
const cv=$('gl');
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=1;$('cap').style.opacity=1;$('cap').textContent='顯示卡暫時中斷，正在恢復畫面…';document.body.classList.add('lost')});cv.addEventListener('webglcontextrestored',()=>{lost=0;ups=2;good=0;lvl=LEV.length-1;$('cap').style.opacity=0;document.body.classList.remove('lost');size()});
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,1e-3,3e7), OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const loader=new THREE.TextureLoader(); let done=0,total=1;
const tick=()=>{done++;if(!$('go').disabled)return;$('load').textContent=`載入地球、火箭和太空船 ${Math.min(99,Math.round(done/total*100))}%`};
function tex(n,raw){total++;return new Promise(r=>loader.load(`tex/${n}`,x=>{x.colorSpace=raw?THREE.NoColorSpace:THREE.SRGBColorSpace;x.anisotropy=8;tick();r(x)},undefined,()=>{tick();console.error('tex',n);r(null)}))}
const white=new THREE.DataTexture(new Uint8Array([20,40,80,255]),1,1);white.needsUpdate=true;const grey=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);grey.needsUpdate=true;
const earth=new THREE.Mesh(new THREE.SphereGeometry(1,256,128).rotateX(Math.PI/2),new THREE.ShaderMaterial({uniforms:{day:{value:white},night:{value:white},sun:{value:new THREE.Vector3()},eye:{value:new THREE.Vector3()},hole:{value:new THREE.Vector4(0,0,1,0)},ct:{value:0},cl:{value:1},rim:{value:0},amb:{value:0}},
  vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
  fragmentShader:LF+`uniform sampler2D day,night;uniform vec3 sun,eye;uniform vec4 hole;uniform float ct,cl,rim,amb;varying vec3 P;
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
    o+=c*vec3(.30,.40,.58)*amb*(1.-k);o+=c*vec3(.30,.40,.58)*amb*(1.-k);vec3 nt=textureGrad(night,uv,dx,dy).rgb;o+=nt*nt*vec3(1.6,1.15,.7)*smoothstep(.02,-.12,l)*(1.-cd*.7);o+=vec3(.0012,.0018,.0032);gl_FragColor=vec4(o,1.);}`}));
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
    fragmentShader:`uniform sampler2D map;uniform float k;varying vec3 d;void main(){vec3 n=normalize(d);const float C=${Math.cos(EPS)},S=${Math.sin(EPS)};vec3 q=vec3(n.x,n.y*C-n.z*S,n.y*S+n.z*C);vec3 c=texture2D(map,vec2(fract(.5-atan(q.y,q.x)/6.2831853),.5+asin(clamp(q.z,-1.,1.))/3.14159265)).rgb;c=max(c-.05,0.)*.62;gl_FragColor=vec4(c*k,1.);${OUT}}`}));
  milky.renderOrder=-10;milky.frustumCulled=false;milky.visible=false;scene.add(milky);
  tex('milkyway.jpg').then(x=>{if(!x)return;x.wrapS=THREE.RepeatWrapping;x.generateMipmaps=false;x.minFilter=THREE.LinearFilter;x.anisotropy=1;x.needsUpdate=true;milky.material.uniforms.map.value=x;milky.userData.ok=1})}
function makeCons(L){const v=[];for(const c of L)for(const l of c.lines)for(let i=1;i<l.length;i++)v.push(...l[i-1],...l[i]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));
  cons=new THREE.LineSegments(g,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},sm:{value:starM}},vertexShader:SV+`void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(sm*position),1.);}`,fragmentShader:`uniform float k;void main(){gl_FragColor=vec4(.30,.42,.62,.55*k);${OUT}}`}));cons.renderOrder=-8;cons.frustumCulled=false;cons.visible=false;scene.add(cons);conL=L}

const sunS=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:LV+`varying vec2 q;void main(){q=position.xy*2.;vec4 e=modelViewMatrix*vec4(0.,0.,0.,1.);e.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*e;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float k;varying vec2 q;void main(){\n#include <logdepthbuf_fragment>\n float r=length(q)*11.;float d=smoothstep(.56,.46,r)*14.+.30*exp(-r*1.0)+.05*exp(-r*.32);gl_FragColor=vec4(vec3(1.,.97,.9)*d*k*smoothstep(1.,.7,length(q)),1.);}`}));sunS.frustumCulled=false;sunS.renderOrder=-6;scene.add(sunS);
const lines={};
function line(id,pts,ts,color){if(lines[id]){scene.remove(lines[id]);lines[id].geometry.dispose();delete lines[id]}if(pts.length<2)return;const n=pts.length,g=new THREE.BufferGeometry(),p=new Float32Array(n*3);pts.forEach((v,i)=>p.set([v[0]*U,v[1]*U,v[2]*U],i*3));g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('t',new THREE.BufferAttribute(Float32Array.from(ts),1));
  const l=new THREE.Line(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},col:{value:new THREE.Color(color)},a:{value:1},tail:{value:1e9}},vertexShader:LV+`attribute float t;varying float T;void main(){T=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float now,a,tail;uniform vec3 col;varying float T;void main(){\n#include <logdepthbuf_fragment>\n float f=T<=now?.25+.75*exp(-max(now-T-tail,0.)/tail):.20;if(T>now&&tail<1e8&&T>now+tail)discard;gl_FragColor=vec4(col*1.3,a*f);}`}));l.frustumCulled=false;l.renderOrder=5;scene.add(l);lines[id]=l}

const lamp=new THREE.DirectionalLight('#fff',3.2),fill=new THREE.AmbientLight('#eef0ff',.3),fireL=new THREE.PointLight('#ffa04a',0,0,2);scene.add(lamp,lamp.target,fill,fireL);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0006;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;let shR=0;
function shBox(r){if(shR===r)return;shR=r;Object.assign(lamp.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1,far:10});lamp.shadow.camera.updateProjectionMatrix();lamp.shadow.normalBias=r*.0022}shBox(.7);
const envs=['ground','orbit'].map(n=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),k=x.createLinearGradient(0,0,0,256);if(n==='ground'){k.addColorStop(0,'#3d6fb4');k.addColorStop(.40,'#a9c4dc');k.addColorStop(.5,'#efeadc');k.addColorStop(.52,'#8d7d64');k.addColorStop(1,'#6a5b47')}else{k.addColorStop(0,'#020204');k.addColorStop(.575,'#040509');k.addColorStop(.60,'#6fa4e0');k.addColorStop(.625,'#bcd3e8');k.addColorStop(.72,'#6f96bd');k.addColorStop(1,'#48709c')}x.fillStyle=k;x.fillRect(0,0,512,256);if(n==='orbit'){let s=5;const Q=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<420;i++){x.fillStyle=`rgba(240,246,252,${Q()*.42})`;x.beginPath();x.ellipse(Q()*512,162+Q()*94,4+Q()*26,1+Q()*4,Q()-.5,0,7);x.fill()}}const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl),r=p.fromEquirectangular(t).texture;p.dispose();return r});scene.environment=envs[0];
const base=new THREE.Group();scene.add(base);
const LS=new Site(gl,scene,base,cam),VE=new Vehicles(scene),pl=new Glow(scene,0),hot=new Glow(scene,1);hot.u.ca.value.set(1,.50,.30);hot.u.cb.value.set(1,.22,.12);
const puffT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<46;i++){const a=R()*6.3,l=R()*34,x=64+Math.cos(a)*l,y=64+Math.sin(a)*l,q=8+R()*20,k=g.createRadialGradient(x,y,0,x,y,q);k.addColorStop(0,'rgba(255,255,255,.17)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)}return new THREE.CanvasTexture(c)})();

// soft points: vapour at the pad, separation flashes, escape-tower exhaust, the gas that left Apollo 13
class Puff{constructor(n){this.n=n;const g=new THREE.BufferGeometry(),h=new Float32Array(n*4);for(let i=0;i<h.length;i++)h[i]=Math.abs(Math.sin(i*127.1+3.3)*43758.5453)%1;g.setAttribute('h',new THREE.BufferAttribute(h,4));g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
    this.u={map:{value:puffT},t:{value:0},life:{value:1},burst:{value:0},o:{value:new THREE.Vector3()},line:{value:new THREE.Vector3()},dir:{value:new THREE.Vector3()},wind:{value:new THREE.Vector3()},spread:{value:1},sz:{value:new THREE.Vector2(.02,.02)},px:{value:800},col:{value:new THREE.Color()},k:{value:1},hot:{value:0}};
    this.p=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:LV+`attribute vec4 h;uniform vec3 o,line,dir,wind;uniform vec2 sz;uniform float t,life,burst,spread,px;varying float A,H;varying vec2 R;void main(){float L=life*(.6+.4*h.y),a=burst>.5?t*(.35+.65*h.x):mod(t+h.x*L,L),u=clamp(a/L,0.,1.);float z=2.*h.z-1.,f=6.2832*h.w,q=sqrt(1.-z*z);vec3 rd=vec3(q*cos(f),q*sin(f),z);vec3 p=o+line*floor(h.w*5.)/4.+(dir+rd*spread*length(dir))*a+wind*a*a*.5+rd*sz.x*.5;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(px*(sz.x+sz.y*a)/max(-e.z,.001),500.);A=smoothstep(0.,.06,u)*pow(1.-u,1.5);H=1.-u;float r=h.x*6.28+a*.25;R=vec2(cos(r),sin(r));\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D map;uniform float k,hot;uniform vec3 col;varying float A,H;varying vec2 R;void main(){\n#include <logdepthbuf_fragment>\n vec2 q=gl_PointCoord-.5;q=vec2(q.x*R.x-q.y*R.y,q.x*R.y+q.y*R.x);if(dot(q,q)>.25)discard;float a=texture2D(map,q+.5).a*A*k;gl_FragColor=vec4(col*(.85+.3*(.5-gl_PointCoord.y))+hot*vec3(3.,1.5,.5)*H*H,a);}`}));this.p.frustumCulled=false;this.p.renderOrder=3;this.p.visible=false;scene.add(this.p)}}
const vent=new Puff(200),puf=new Puff(420),NI=380,ice=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#f2f7fb',roughness:.4}),NI);ice.frustumCulled=false;scene.add(ice);const IH=Array.from({length:NI*5},(_,i)=>Math.abs(Math.sin(i*78.233+1.7)*43758.5453)%1);

// ---- state and cameras
const S={t:-12,play:false,view:'tower',tgt:'c',rate:0,started:false,range:'auto',q:'h'};
const ORB={follow:{yaw:2.25,pitch:.10,z:null},tower:{fov:null,yaw:0,pitch:0},board:{yaw:0,pitch:0},cabin:{yaw:0,pitch:0,fov:null},earth:{yaw:.35,pitch:.05,z:null}};
const VIEWS=[['follow','跟隨'],['tower','地面鏡頭'],['board','窗外'],['cabin','艙內'],['earth','全圖']];
const rateOf=v=>Math.pow(10,v/1000*2.6);
let ez=null,snap=true,fwdS=null,upS=null,lastCap=0;
const extent=t=>t<T.co+.01?[t<T.bo?0:.8,t<T.fr?FULL:36.4]:[27.3,36.4];
function focus(t,k){const X=state(t);if(k==='p'){const p=X.p;if(t<D.main)return{P:add(p.p,mul(p.y,.0012)),full:4.4};if(t<D.land)return{P:add(p.p,mul(p.y,.0055)),full:15};return{P:add(p.p,mul(p.u,.0010)),full:3.4}}
  if(t<T.sep){const[a,b]=extent(t);return{P:add(X.o,mul(X.c.y,(a+b)/2000)),full:b-a}}
  if(t<T.mod)return{P:sub(X.b,mul(X.c.y,.0009)),full:7.4};
  if(t>5560&&t<5800)return{P:add(X.b,mul(unit(X.c.vr),-.0022)),full:8.5};
  if(t>D.cmain&&t<D.capL)return{P:add(X.b,mul(X.c.y,.0165)),full:44};if(t>D.drog&&t<D.capL)return{P:add(X.b,mul(X.c.y,.0055)),full:17};return{P:X.b,full:4.6}}
function groundOf(t,k){const X=state(t),q=k==='p'?X.p:X.c;let B,c;if(t<800){B=BP;c=[.055,-.318,.0075]}else if(t>D.eject-60){B=BL;const e=loc(BL,samp(k,1e5).p);c=k==='p'?[e[0]+.0042,e[1]-.0066,.0016]:[e[0]+.010,e[1]-.012,.0017];if(k==='c'&&t<D.capL-26||k==='p'&&t<D.land-24)c=[e[0]+.16,e[1]-.22,.0022]}else return null;const C=glob(B,c),r=len(sub(q.p,C));return r<620&&dot(unit(sub(q.p,C)),B.u)>-.4?{B,C,r,pad:B===BP}:null}
function place(t,dt){const k=tgt(t),X=state(t),s=k==='p'?X.p:X.c,o=ORB[S.view],fo=focus(t,k);if(snap||!ez||ez.k!==k||dt>2)ez={k,f:fo.full};else ez.f+=(fo.full-ez.f)*(1-Math.exp(-dt*1.3));const full=ez.f;
  // the focus slides when a part drops off; the slide is kept in body coordinates
  {const rel=sub(fo.P,s.p),a=[dot(rel,s.y),dot(rel,s.z),dot(rel,cross(s.y,s.z))];if(snap||!ez.a||ez.ak!==k)ez.a=a;else{const q=1-Math.exp(-dt*1.6);ez.a=ez.a.map((v,i)=>v+(a[i]-v)*q)}ez.ak=k;if(t<T.sep||t>5800)fo.P=add(s.p,add(mul(s.y,ez.a[0]),add(mul(s.z,ez.a[1]),mul(cross(s.y,s.z),ez.a[2]))))}
  let P=fo.P,C,look,up=s.u,fov=46,z=.3,mode=S.view;if(dt>2)snap=true;
  if(mode==='cabin'&&t>=D.seat)mode='follow';if(mode==='board'&&t>D.eject&&k==='c')mode='follow';
  if(mode==='tower'){const G=groundOf(t,k);if(!G)mode='follow';else{C=G.C;const a=clamp(2*Math.atan(full/1000*(G.pad?mix(1.45,1.8,sm(3,14,t)):k==='p'&&t>D.land-24||t>D.capL-26&&k==='c'?1.35:1.7)/G.r)/RAD,.3,48);fov=o.fov?clamp(o.fov,.2,75):a;look=sub(P,C);up=G.B.u;look=turn(look,up,-o.yaw);look=turn(look,unit(cross(look,up)),o.pitch);z=G.r}}
  if(mode==='follow'){const O=ORB.follow;let fw=t<60?BP.e:t>D.eject?BL.e:s.vr;fw=perp(fw,up);
    if(snap||!fwdS){fwdS=fw;upS=up}else{const q=1-Math.exp(-dt*1.6);fwdS=unit(lerp(fwdS,fw,q));upS=unit(lerp(upS,up,q))}const u=perp(fwdS,upS),r=cross(u,upS);
    // keep the sun behind the camera's shoulder
    if(O.sy){O.sy=0;if(t>700){const q=sunU(t),a=dot(q,u),b=dot(q,r);const w=Math.atan2(b,-a),wr=x=>Math.atan2(Math.sin(x),Math.cos(x)),c=[w+.85,w-.85].map(wr);O.yaw=Math.abs(wr(c[0]-2.25))<Math.abs(wr(c[1]-2.25))?c[0]:c[1];if(Math.hypot(a,b)<.25)O.yaw=2.25;O.pitch=t<T.mod?.16:t>D.eject&&t<D.land?.05:.1}}
    up=upS;z=(O.z||full*(full>30?1.75:2.3))/1000;const yaw=O.yaw,pit=clamp(O.pitch,-1.5,1.5),d=add(mul(add(mul(u,-Math.cos(yaw)),mul(r,Math.sin(yaw))),Math.cos(pit)),mul(up,Math.sin(pit)));C=add(P,mul(d,z));const cu=unit(C),h=len(C)-rloc(cu);if(h<.0014&&h>-60&&s.h<200)C=add(C,mul(cu,.0014-h));look=sub(P,C)}
  else if(mode==='board'){const O=ORB.board,y=X.c.y,Z=X.c.z,x=cross(y,Z);
    if(k==='p'){const p=X.p;C=add(p.p,add(mul(p.y,.00172),mul(p.z,.00012)));look=t<D.land?add(p.z,mul(p.y,-.62)):add(p.z,mul(p.y,-.12));up=p.y;fov=74}
    else if(t<T.fr){const sd=unit(add(mul(x,.8),mul(Z,-.6)));C=add(X.o,mul(add(mul(y,26.5),mul(sd,2.9)),.001));look=add(mul(y,-1),mul(sd,.10));up=sd;fov=76}
    else{fov=62;if(t<T.re1||t>D.eject){const f=perp(s.v,s.u),sd=cross(f,s.u);C=add(X.b,add(mul(s.u,.0016),mul(sd,.0032)));look=add(add(mul(f,.55),mul(sd,.8)),mul(s.u,t<T.cut?-.1:-.30));up=s.u}else{const w=unit(add(mul(x,.86),add(mul(y,-.2),mul(Z,.45))));C=add(X.b,mul(w,.0019));look=w;up=y}}
    look=turn(unit(look),up,-O.yaw);look=turn(look,unit(cross(look,up)),O.pitch);z=.03}
  else if(mode==='cabin'){const O=ORB.cabin,y=X.c.y,Z=X.c.z,x=cross(y,Z),L=q=>add(X.b,mul(add(add(mul(x,q[0]),mul(y,q[1]-.55)),mul(Z,q[2])),.001)),a=O.yaw,b=clamp(O.pitch,-.5,.5),d=.76,j=(t>-9&&t<T.cut?.0028:t>5560&&t<5800?.0045:0)*(S.play?1:0),c=L([d*Math.sin(.26-a)*Math.cos(b)+j*Math.sin(t*71),1.20-d*Math.sin(b)+j*Math.sin(t*83),d*Math.cos(.26-a)*Math.cos(b)+.02]);C=c;P=L([0,1.08,.04]);look=sub(P,C);up=y;fov=O.fov?clamp(O.fov,14,80):62;z=.001}
  else if(mode==='earth'){const zz=o.z||R*3.1,N=[0,0,1],a=unit([s.p[0],s.p[1],s.p[2]*.7]);let d=turn(a,N,o.yaw);d=turn(d,unit(cross(N,d)),-o.pitch);z=zz*(W<H&&!o.z?1.6:1);C=mul(d,z);look=mul(d,-1);up=N;fov=40;P=[0,0,0]}
  snap=false;return{C,look:unit(look),up,fov,z,mode,P,k,s,X,full}}

const v3=(o,a)=>o.set(a[0],a[1],a[2]),mat=new THREE.Matrix4(),vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),w3=new THREE.Vector3(),u3=new THREE.Vector3(),m3=new THREE.Matrix3();
const orient=(q,x,y,z)=>{mat.makeBasis(v3(vx,x),v3(vy,y),v3(vz,z));return q.setFromRotationMatrix(mat)};
let W=1,H=1,F=null,DK=0,CH=0,OY=0;
const PIECES=['b0','b1','b2','b3','core','st3','f0','f1','ball','mod','seat','cab','man','drC','mnC','drP','mnP','rsP','hpP','hpC'];
const plasma=(s,t)=>sm(1.8,5.2,len(s.vr))*sm(108,86,s.h)*(t>T.mod?1:0);
// the two pieces of flame that count: how each engine group looks. r: jet radius, rr: ring of jets, len: at sea level and in vacuum (m)
const ENG={all:{r:3.5,rr:2.72,n:4,jw:1.15,len:[118,360],k:1},core:{r:1.05,rr:.45,n:4,jw:.42,len:[60,150],k:.9},st3:{r:.62,rr:0,n:0,jw:.5,len:[30,44],k:.42},ret:{r:.30,rr:0,n:0,jw:.25,len:[7,9],k:.34}};
const engine=t=>t>-9&&t<T.bo?'all':t>=T.bo&&t<T.co?'core':t>T.co+.2&&t<T.cut?'st3':t>T.ret&&t<T.re1?'ret':null;
const TR=[];function trail(t){const i=Math.min(TR.length-2,Math.max(0,Math.floor(t))),x=t-i;return lerp(TR[i],TR[i+1],Math.min(1,x))}

function draw(dt){
  const t=S.t;F=place(t,dt);const{C,X,k,s}=F,now=performance.now()/1000,su=sunU(t),y=X.c.y,z=X.c.z,x=cross(y,z),cabin=F.mode==='cabin';
  cam.fov=W<H?clamp(2*Math.atan(Math.tan(F.fov*RAD/2)*Math.min(cabin?(CH?1.6:1.25):1.45,H/W))/RAD,.2,100):F.fov;cam.aspect=W/H;OY=S.started?(DK+CH-(W<600?90:60))/2:0;OY>0?cam.setViewOffset(W,H,0,OY,W,H):cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.position.set(0,0,0);v3(cam.up,perp(F.up,F.look));cam.lookAt(F.look[0],F.look[1],F.look[2]);cam.updateMatrixWorld();
  const pos=(o,p)=>o.set((p[0]-C[0])*U,(p[1]-C[1])*U,(p[2]-C[2])*U),gu=unit(C),ca=len(C)-rloc(gu),far=F.mode==='earth',sz=dot(gu,su),day=Math.pow(sm(-.17,.13,sz),.75),px=gl.domElement.height/2/Math.tan(cam.fov*RAD/2);
  {const ce=Math.cos(EPS),se=Math.sin(EPS),a=-era(t),c=Math.cos(a),n=Math.sin(a);starM.set(c,-n*ce,n*se,n,c*ce,-c*se,0,se,ce);const kk=ca<140?Math.exp(-Math.max(0,ca)/13)*day:0,sk=clamp(1-kk*6,0,1)*(far?.8:1);if(stars){stars.material.uniforms.k.value=sk;milky.visible=!!milky.userData.ok&&sk>.01;milky.material.uniforms.k.value=sk*sm(2,25,F.fov)*mix(.75,.22,day)*(ca<60?1-sm(0,.35,day):1);cons.visible=$('con').checked&&sk>.05;cons.material.uniforms.k.value=sk}}
  {const d=2e7;v3(sunS.position,mul(su,d));sunS.scale.setScalar(d*.0093*22);sunS.material.uniforms.k.value=ca<120?0:1}
  pos(earth.position,[0,0,0]);earth.scale.set(RE*U,RE*U,RP*U);
  const near=far?0:t<900&&ca<900&&len(sub(s.p,BP.o))<900?1:t>5200&&len(sub(s.p,BL.o))<600?2:0,B=near===2?BL:BP;
  {const u=earth.material.uniforms;v3(u.sun.value,su);u.eye.value.set(C[0]/RE,C[1]/RE,C[2]/RP);u.ct.value=2.1;u.hole.value.set(...B.u,near?.16:.02);u.cl.value=.8;u.amb.value=far?.55:0}
  const eyeL=mul(loc(B,C),1000),l3=v=>[dot(v,B.e),dot(v,B.n),dot(v,B.u)],E=engine(t);
  base.visible=!!near;if(near){LS.use(near===1?'pad':'land');pos(base.position,B.o);orient(base.quaternion,B.e,B.n,B.u);const u=LS.gmat.uniforms;LS.st.visible=near===1&&len(sub(C,B.o))<60;LS.fd.visible=near===2&&len(sub(C,B.o))<30;v3(u.sun.value,l3(su));u.eye.value.set(...mul(eyeL,.01));u.day.value=.05+.95*day;const q=loc(B,near===1?X.o:k==='p'?X.p.p:X.b),on=near===1&&t>-9&&t<T.bo;u.fire.value.set(q[0]*U,q[1]*U,q[2]*U-.1,on?.95*(t<0?sm(-9,-6,t):1):0);const L=near===1?.38:k==='p'?(t<D.land?.15:.019):t<D.capL?.34:.024;u.shade.value.set(q[0]*U,q[1]*U,q[2]*U,near===1&&q[2]<4||near===2&&q[2]<3&&(k==='c'||k==='p')?L:0);if(near===1)LS.swing(t)}
  // light
  {const R0=R,vis=sm(-.10,.03,dot(s.u,su)+Math.sqrt(Math.max(0,2*Math.max(0,s.h)/R0)));pos(lamp.target.position,F.P);shBox(F.full<9&&F.z<.06?.07:F.full<25&&F.z<.12?.2:t<20?.7:.45);v3(lamp.position,su).multiplyScalar(5).add(lamp.target.position);const air=Math.exp(-Math.max(0,ca)/14);lamp.intensity=cabin?0:3.3*vis;lamp.color.setRGB(1,mix(1,mix(.62,.97,sm(-.02,.35,sz)),air),mix(.98,mix(.38,.93,sm(-.02,.4,sz)),air));lamp.castShadow=$('q').value!=='.75'&&F.z<1.6&&!far&&!cabin;
    fill.color.set(cabin?'#fff0dc':'#eef0ff');fill.intensity=cabin?1.5:.15+.30*day*air+(.06+.30*(1-vis))*(1-air);const en=envs[ca>45?1:0];if(scene.environment!==en)scene.environment=en;scene.environmentIntensity=cabin?.6:ca>45?.10+1.05*sm(-.12,.25,sz)+.12*(1-vis):.10+.85*day*(.35+.65*air);const e=perp([1,0,0],gu);mat.makeBasis(v3(vx,e),v3(vy,gu),v3(vz,cross(e,gu)));scene.environmentRotation.setFromRotationMatrix(mat.clone().transpose())}
  // vehicles
  for(const n of PIECES)VE[n].visible=false;const close=(F.z<80||F.mode==='tower')&&!far;
  const put=(G,p,y,z,w)=>{G.visible=true;pos(G.position,p);orient(G.quaternion,cross(y,z),y,z);if(w)G.quaternion.multiply(q1.setFromAxisAngle(u3.set(...w[0]).normalize(),w[1]));G.updateMatrixWorld();return G};
  // a dropped piece: its own track, turning about the point (0,h,0)+off metres in the rocket's frame
  const drop=(n,t0,h,ax,w,off=[0,0])=>{const L=D.j[n],a=t-t0;if(a<0||t>L[L.length-1][0])return;const j=samp(n,t),c0=samp('c',t0),o=stack(t0),K=sm(500,T.cut,t0),B0=sub(j.p,mul(o.y,CAP/1000*K)),q=q1.setFromAxisAngle(u3.set(...ax).normalize(),w*(a<4?a*a/8:a-2)),G=VE[MAP[n]];if(len(sub(B0,C))>260)return;put(G,B0,o.y,o.z);w3.set(off[0]*.01,h*.01,off[1]*.01);vx.copy(w3).applyQuaternion(q);w3.sub(vx).applyQuaternion(G.quaternion);G.position.add(w3);G.quaternion.multiply(q);G.updateMatrixWorld()};
  const pq=plasma(X.c,t),burnt=t>5600;
  if(cabin){const G=put(VE.cab,sub(X.b,mul(y,.00055)),y,z);put(VE.man,VPOS(X.b,x,y,z,[0,-1.07,-.06]),y,z);pose(VE.man,'sit',false);
    // the pencil and the pad drift once the engine has stopped
    const f=t-T.cut,ad=(o,a,b,q)=>{if(f<0||t>T.ret){o.position.set(a[0]*.01,a[1]*.01,a[2]*.01);o.rotation.set(1.3,0,.5)}else{const g=sm(0,40,f);o.position.set((a[0]+b[0]*g*Math.sin(f*.071*q)+.02*g)*.01,(a[1]+.34*g+.09*g*Math.sin(f*.113*q))*.01,(a[2]+b[2]*g*Math.cos(f*.057*q))*.01);o.rotation.set(1.3+f*.21*q,f*.13,.5+f*.17*q)}};ad(VE.pen,[.30,.62,.20],[.06,0,.05],1);ad(VE.pad,[-.30,.60,.20],[.07,0,.05],.7);
    const wv=unit(add(mul(x,.86),mul(z,-.42))),dn=-dot(wv,s.u),lit=t<T.fr?.02:.05+.95*sm(-.1,.2,dot(s.u,su)),ea=dn>.28?1:0;VE.glass.material.color.setRGB(...(pq>.05?[mix(.3,5,pq),mix(.2,1.5,pq),mix(.2,.5,pq)]:t<T.fr?[.01,.01,.012]:ea||s.h<60?[.55*lit*2,.85*lit*2,1.35*lit*2]:[.01,.012,.02]));VE.cabL.position.set(.25*.01,1.45*.01,.62*.01);const fl=.9+.1*Math.sin(now*31)*Math.sin(now*17);VE.cabL.color.setRGB(1,mix(.86,.42,pq),mix(.68,.16,pq));VE.cabL.intensity=1.6e-3*(1+1.4*pq*fl);G.updateMatrixWorld()}
  else if(close){const o=X.o;
    if(t<T.bo)for(let i=0;i<4;i++)put(VE['b'+i],o,y,z);else for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;drop('b'+i,T.bo,17.5,[-Math.sin(a),0,Math.cos(a)],.085,[Math.cos(a)*1.7,Math.sin(a)*1.7])}
    if(t<T.co)put(VE.core,o,y,z);else drop('k0',T.co,14,[1,0,.2],.03);
    if(t<T.sep)put(VE.st3,o,y,z);else drop('e0',T.sep,30,[.3,0,1],.008);
    if(t<T.fr){put(VE.f0,o,y,z);put(VE.f1,o,y,z)}else{drop('f0',T.fr,34,[1,0,0],-.35);drop('f1',T.fr,34,[1,0,0],.35)}
    if(k==='c'||len(sub(X.b,C))<60){put(VE.ball,X.b,y,z);VE.shell.material=burnt?VE.burntM:VE.cleanM;for(const L of[VE.lidP,VE.lidC])L.children[0].material=VE.shell.material;VE.burntM.emissiveIntensity=burnt?1.7*pq:0;{w3.set(...unit(X.c.vr)).applyQuaternion(cam.quaternion.clone().invert());VE.flow.value.copy(w3)}VE.lidP.visible=t<D.eject+4;VE.lidP.position.copy(VE.hd).multiplyScalar(t>D.eject?(t-D.eject)*.16:0);VE.holeP.visible=t>D.eject;VE.lidC.visible=t<D.drog;VE.holeC.visible=t>=D.drog;
      if(t<T.mod)put(VE.mod,X.b,y,z);else if(t<5700){const j=samp('m0',t),a=t-T.mod,r=craft(T.mod-.01),my=r.y,mz=r.z,q=turn(my,mz,a*.3);if(len(sub(j.p,C))<200)put(VE.mod,j.p,q,mz);craft(t)}
      if(t>=D.drog&&t<D.cmain){const k_=sm(0,1.4,t-D.drog);put(VE.drC,add(X.b,mul(y,.0010)),y,z);VE.drC.scale.set(k_*.9+.1,1,k_*.9+.1)}
      if(t>=D.cmain&&t<D.capL+7){const a=t-D.cmain,q=.12+.88*sm(1,6,a);put(VE.mnC,add(X.b,mul(y,.0010)),y,z);VE.mnC.scale.set(q,1,q);if(t>D.capL){const e=sm(0,7,t-D.capL);orient(VE.mnC.quaternion,cross(unit(lerp(y,BL.e,e*.97)),BL.n),unit(lerp(y,BL.e,e*.97)),BL.n);VE.mnC.scale.set(1-.35*e,1,1-.35*e);VE.mnC.updateMatrixWorld()}}
      if(t>=D.capL+6.5)put(VE.hpC,glob(BL,add(loc(BL,X.c.p),[-.024,.014,0])),BL.u,BL.n)}
    if(X.p){const p=X.p,py=p.y,pz=p.z,at=h=>add(p.p,mul(py,h/1000)),me=F.mode==='board'&&k==='p';if(len(sub(p.p,C))<60){
      if(t<D.main){if(!me){put(VE.man,at(-.52),py,pz);pose(VE.man,'sit',false);put(VE.seat,at(0),py,pz)}const k_=sm(.6,2,t-D.seat);if(k_>0){put(VE.drP,at(1.5),unit(lerp(py,p.u,.7)),pz);VE.drP.scale.set(k_,1,k_)}}
      else if(t<D.land){if(!me){put(VE.man,at(0),py,pz);pose(VE.man,'hang',true)}const a=t-D.main,q=.12+.88*sm(.8,4,a);put(VE.mnP,at(1.62),py,pz);VE.mnP.scale.set(q,1,q);if(a<25){const e=sub(at(0),mul(p.u,(.0049*a*a/(1+a*.09))));put(VE.seat,e,turn(py,pz,a*1.2),pz)}
        if(a>74){const b=sm(74,79,a),ty=unit(add(py,add(mul(pz,.62),mul(cross(py,pz),.22))));put(VE.rsP,add(at(1.35),mul(pz,.00018)),ty,pz);VE.rsP.scale.set(.1+.75*b,1,.1+.75*b)}}
      else{const a=t-D.land;if(!me){put(VE.man,p.p,p.u,pz);pose(VE.man,a>5&&a<9||a>30&&a<36?'wave':'stand',a<14)}if(a<4){const e=sm(0,4,a),d=unit(lerp(p.u,BL.e,e*.96));put(VE.mnP,at(1.4*(1-e)+.1),d,BL.n);VE.mnP.scale.set(1-.3*e,1,1-.3*e)}else put(VE.hpP,glob(BL,add(loc(BL,p.p),[-.0085,.0050,0])),BL.u,BL.n)}}}}
  // exhaust
  const glo=(L,on)=>L.forEach(g=>g.material.color.setRGB(...(on?[6,4.4,3]:[.01,.01,.01])));glo(VE.eA,E==='all');glo(VE.eB,E==='all'||E==='core');glo(VE.eE,E==='st3');glo(VE.eR,E==='ret');pl.o.visible=false;
  if(close&&E){const e=ENG[E],pr=Math.exp(-Math.max(0,s.h)/8.5),vac=1-Math.pow(pr,.45),r=e.r,ln=mix(e.len[0],e.len[1],vac),w=Math.min(r*1.9+ln*mix(.04,.72,vac),ln*.95),G=pl,h0=E==='all'?.05:E==='core'?.2:E==='st3'?27.4:-3.25,p=E==='ret'?add(X.b,mul(y,h0/1000)):add(X.o,mul(y,h0/1000));G.u.t.value=now;G.u.r0.value=r;G.u.jw.value=e.jw;G.u.rr.value.set(0,e.rr,0);G.u.cn.value.set(1,e.n,0);G.u.oo.value.set(0,.785,0);G.u.len.value=ln;G.u.vac.value=vac;G.u.k.value=e.k*mix(1,1.3,vac)*(.95+.05*Math.sin(now*47))*(E==='all'?sm(-9,-6.8,t):1);if(E==='ret'){G.u.ca.value.set(1,.80,.62);G.u.cb.value.set(.8,.55,.5)}else{G.u.ca.value.set(1,.74,.46);G.u.cb.value.set(1,.36,.08)}
    G.box(w,-ln,1.0);G.place(pos(w3,p),orient(q0,x,y,z),v3(u3,s.u),Math.max(0,near===1?loc(BP,p)[2]*1000+(t<12?28:0):s.h*1000)+.2)}
  hot.o.visible=false;if(close&&pq>.01&&!cabin){const V=unit(X.c.vr),ax=perp(z,V);hot.u.body.value.set(1.3,1.3);hot.u.len.value=34;hot.u.t.value=now;hot.u.k.value=pq*2.5*(.93+.07*Math.sin(now*31));hot.box(4.2,-40,2.2,4.2);hot.place(pos(w3,X.b),orient(q0,cross(V,ax),V,ax),v3(u3,s.u),s.h*1000)}
  pos(fireL.position,sub(X.o,mul(y,.012)));fireL.intensity=E==='all'?(.55+1.5*Math.exp(-Math.max(0,s.h)/.25))*sm(-9,-6.5,t)*(.9+.1*Math.sin(now*60)*Math.sin(now*23)):0;
  // vapour, frost, puffs of separation and landing dust
  vent.p.visible=puf.p.visible=false;const lum=.10+.9*day;if(near===1&&t<4&&close&&!cabin){const u=vent.u;vent.p.visible=true;u.px.value=px;u.t.value=t+500;u.life.value=6;u.burst.value=0;pos(u.o.value,add(X.o,mul(y,.012)));v3(u.line.value,mul(y,.013*U));v3(u.dir.value,mul(add(BP.u,mul(BP.e,-1.6)),-.0016*U*.45));u.spread.value=.9;v3(u.wind.value,mul(add(mul(BP.e,.6),mul(BP.n,.2)),.0006*U));u.sz.value.set(.026,.028);u.col.value.setRGB(lum,lum,lum);u.k.value=.6*(1-sm(0,4,t));u.hot.value=0}
  const burst=(t0,L,p,dir,spr,sz,gr,kk,col,ht=0)=>{const a=t-t0;if(a<0||a>L||!close||cabin)return;const u=puf.u;puf.p.visible=true;u.px.value=px;u.t.value=a;u.life.value=L;u.burst.value=1;pos(u.o.value,p);u.line.value.set(0,0,0);v3(u.dir.value,mul(dir,U));u.wind.value.set(0,0,0);u.spread.value=spr;u.sz.value.set(sz,gr);u.col.value.setRGB(...col);u.k.value=kk;u.hot.value=ht*Math.exp(-a*2)};
  {const A=h=>add(X.o,mul(y,h/1000));burst(T.bo-.05,2.6,A(17),mul(y,-.022),1.1,.008,.045,.16,[.95,.9,.85],1);burst(T.co-.05,2.4,A(28),mul(y,-.02),1.1,.006,.03,.16,[.92,.9,.88],1.1);burst(T.mod,2.2,sub(X.b,mul(y,.001)),mul(y,-.004),1.2,.006,.02,.4,[.95,.95,1],.8);if(k==='c')burst(D.eject,1.6,add(X.b,mul(z,.0011)),mul(z,.006),.8,.0015,.006,.4,[.9,.9,.92],1);else burst(D.seat,1.8,samp('c',D.seat).p,mul(unit(samp('p',D.seat+.5).vr),.004),.8,.0015,.007,.4,[.9,.88,.86],2);const du=[.52*lum,.42*lum,.31*lum];burst(D.capL,4,samp('c',1e5).p,mul(BL.u,.0022),1.5,.012,.020,.55,du);burst(D.land,2.6,samp('p',1e5).p,mul(BL.u,.0008),1.5,.004,.007,.4,du)}
  ice.visible=close&&t>-1&&t<16&&F.z<1.6&&near===1&&!cabin;if(ice.visible){for(let i=0;i<NI;i++){const h=IH.slice(i*5,i*5+5),t0=-.6+h[0]*8,a=t-t0;if(a<0||a>4){mat.makeScale(0,0,0);ice.setMatrixAt(i,mat);continue}const an=h[1]*6.283,hh=7+h[3]*17,rr=((hh<18?mix(3.9,1.9,(hh-7)/11):1.5)+1.2*a*h[2])/1000,fall=.0049*a*a+.5*len(s.vr)*a*.9,P=add(X.o,add(mul(y,hh/1000-fall),add(mul(x,Math.cos(an)*rr),mul(z,Math.sin(an)*rr))));if(loc(BP,P)[2]<0){mat.makeScale(0,0,0);ice.setMatrixAt(i,mat);continue}pos(w3,P);const q=(.05+.2*h[4]*h[4])*.01;q0.setFromEuler(new THREE.Euler(a*7*h[1],a*5*h[2],h[3]*6));mat.compose(w3,q0,u3.set(q,q*.4,q));ice.setMatrixAt(i,mat)}ice.instanceMatrix.needsUpdate=true}
  LS.lampM.color.setScalar(.75+7*(1-day)).multiply(LAMP);
  for(const id in lines){const l=lines[id];l.visible=far;if(far){pos(l.position,[0,0,0]);l.material.uniforms.now.value=t}}
  // smoke
  let c=null;if(near===1&&t>-8.6&&t<80&&!cabin){const a=t+8.6,g=1-Math.exp(-a*.07),kk=sm(0,3,a);if(len(sub(BP.o,C))<100)c={R:12+165*g*kk,H:6+62*(1-Math.exp(-a*.09))*kk,k:(1-sm(40,78,a-8.6))*kk*.8,col:[.86,.80,.71],p:[mix(35,120,sm(0,9,a))+a*1.2,2,-14*(1-sm(6,24,a))],age:a,hot:0}}
  const tc=LS.u.tc.value,tn=clamp(t,0,tc),col=near===1&&t>.6&&t<tc+80&&!cabin?(1-sm(tc,tc+80,t))*.20*sm(.6,3,t):0;let noz=[0,0,0],slope=1;if(col){const a=trail(tn),b=trail(Math.max(0,tn-.5)),d=sub(a,b);noz=mul(a,1000);slope=tn<3?1:clamp(d[2]/len(d),.3,1)}
  let fire=null,haze=null;if(near===1&&E==='all'){if(s.h<2.5){const e=mul(loc(BP,X.o),1000),ax=l3(y),kk=.62,dn=Math.min((e[2]+30)/Math.max(.3,ax[2]),60),gg=kk*sm(-8.6,-6,t),p=add(e,mul(ax,-dn)),w=1-sm(60,360,e[2]),r=70*sm(-7.5,1,t);fire=[[p[0],p[1],Math.max(4,p[2]),.95*gg*(1-sm(300,1500,e[2]))+1e-4],[p[0]+r,p[1],10,gg*w],[p[0]+r*.4,p[1],4,gg*w]]}
    if(t>0&&s.h<14&&!far&&!cabin){const s2=p=>{v3(w3,sub(p,C)).project(cam);return[w3.x*.5+.5,w3.y*.5+.5,w3.z]},a=s2(X.o),b=s2(sub(X.o,mul(y,.09))),d=len(sub(X.o,C));if(a[2]<1&&b[2]<1)haze=[a[0],a[1],b[0],b[1],Math.exp(-s.h/6),.008/d/Math.tan(cam.fov*RAD/2)*.5]}}
  LS.render({ov:0,fire,haze,wing:0,t:t<1e4?t:0,up:near?unit(lerp(B.u,gu,sm(5,60,ca))):gu,sun:su,h0:Math.max(.0012,Math.min(ca,45000)),air:cabin?0:ca<45000?1-sm(25000,45000,ca):0,day:.03+.97*day,column:col,cloud:c,eyeL,noz,slope,basis:[B.e,B.n,B.u]});overlay(t)}
const VPOS=(o,x,y,z,q)=>add(o,mul(add(add(mul(x,q[0]),mul(y,q[1])),mul(z,q[2])),.001)),MAP={b0:'b0',b1:'b1',b2:'b2',b3:'b3',f0:'f0',f1:'f1',k0:'core',e0:'st3'};
const LAMP=new THREE.Color(1,.93,.78);

// ---- labels and the frame of the porthole or the helmet
let winK='';
function frame_(k){const id=k+W+'x'+H;if(id===winK)return;winK=id;$('win').style.opacity=k?1:0;if(!k)return;const w=$('win');const h=H-DK;w.setAttribute('viewBox',`0 0 ${W} ${h}`);const cx=W/2,cy=(H-DK)/2+(W<600?40:18),r=k==='p'?0:Math.min(W*.47,(H-DK)*.52),a=k==='v'?[W*.62,(H-DK)*.72]:[r,r],y0=k==='v'?cy+(H-DK)*.02:cy;w.firstElementChild.setAttribute('d',`M-5 -5H${W+5}V${h+5}H-5ZM${cx-a[0]} ${y0}a${a[0]} ${a[1]} 0 1 0 ${2*a[0]} 0a${a[0]} ${a[1]} 0 1 0 ${-2*a[0]} 0Z`);w.dataset.k=k}
const pv=new THREE.Vector3(),lab={};
function project(p){const d=sub(p,F.C);pv.set(d[0],d[1],d[2]).multiplyScalar(1/len(d)).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-1e-4)return null;pv.applyMatrix4(cam.projectionMatrix);return[(pv.x+1)/2*W,(1-pv.y)/2*H]}
function label(id,p,text,color,cls=''){let e=lab[id];if(!p||p[0]<-20||p[0]>W-20||p[1]<0||p[1]>H-DK){if(e)e.hidden=true;return}if(!e){e=lab[id]=document.createElement('span');e.style.setProperty('--c',color);e.className=cls;$('labels').append(e)}e.hidden=false;if(e.textContent!==text)e.textContent=text;e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}
const behind=p=>{const d=sub(p,F.C),l=len(d),u=mul(d,1/l),w=mul(F.C,-1),m=dot(w,u);return m>0&&m<l&&len(sub(w,mul(u,m)))<R*.9985};
function overlay(t){frame_(F.mode!=='board'?'':F.k==='p'?'v':t>=T.fr?'c':'');const far=F.mode==='earth',show={},put=(id,p,s,c,cls)=>{if(behind(p))return;show[id]=1;label(id,project(p),s,c,cls)},X=F.X;
  if(far){put('c',X.c.p,t<T.sep?'東方號火箭':'東方一號','#f0a85c');for(const[id,la,lo,n,a]of MARK)if(a===undefined||t>=a)put(id,mul(gdir(la,lo),R+2),n,'#c9d6e4','ring')}
  else if(F.mode!=='cabin'){const o=F.k==='p'?X.b:X.p&&X.p.p;if(o){const d=len(sub(o,F.C));if(d>.06&&d<60)put('o',o,`${F.k==='p'?'返回艙':'加加林'} ${d<1?num(d*1000)+' 公尺':num(d,1)+' 公里'}`,F.k==='p'?'#c9d6e4':'#f0a85c')}
    if(t>T.sep&&t<T.sep+900){const d=len(sub(samp('e0',t).p,F.C));if(d>.12)put('s3',samp('e0',t).p,'第三節','#c9d6e4')}if(t>T.mod+1&&t<5700){const p=samp('m0',t).p,d=len(sub(p,F.C));if(d>.06&&F.mode==='follow')put('m',p,`設備艙 ${d<1?num(d*1000)+' 公尺':num(d,1)+' 公里'}`,'#c9d6e4')}if(t>T.bo+4&&t<T.bo+80&&F.mode!=='board')put('bb',samp('b1',t).p,'助推器','#c9d6e4')}
  if(cons&&cons.visible&&F.mode!=='cabin')conL.forEach((c,i)=>{vx.set(...c.at).applyMatrix3(starM);const p=add(F.C,mul([vx.x,vx.y,vx.z],1e7));put('c'+i,p,c.name,'#8fa9d6','con')});
  for(const k in lab)if(!show[k])lab[k].hidden=true}

// ---- instruments
const PLAY='<svg width="20" height="22" fill="currentColor"><path d="M2 1l17 10L2 21z"/></svg>',PAUSE='<svg width="20" height="22" fill="currentColor"><path d="M2 1h6v20H2zM12 1h6v20h-6z"/></svg>';
function phase(t){const k=F?F.k:'c';if(t<0)return t>-9?'點火':`倒數 ${Math.ceil(-t)} 秒`;if(t<T.bo)return'第一節與第二節一起推進';if(t<T.co)return'第二節推進';if(t<T.cut)return'第三節推進';if(t<T.sep)return'進入軌道';
  if(t<T.ret)return dot(state(t).c.u,sunU(t))<-.28?'繞地球，黑夜':'繞地球';if(t<T.re1)return'反推火箭點火';if(t<T.mod)return'艙體翻滾，設備艙還沒脫離';if(t<D.eject){const s=state(t).c;return plasma(s,t)>.1?'衝過大氣層':'重返大氣層'}
  if(t<D.seat)return'艙蓋彈開';if(k==='p'){if(t<D.main)return'坐在彈射座椅上落下';if(t<D.land)return'跳傘下降';return'平安落地'}return t<D.drog?'空艙落下':t<D.cmain?'減速傘':t<D.capL?'返回艙主降落傘':'返回艙已落地'}
let uiN=0;
const dist=(a,b)=>2*R*Math.asin(clamp(len(sub(unit(a),unit(b)))/2,0,1)),hm=(d,z)=>{const q=new Date(+d+z*36e5);return p2(q.getUTCHours())+':'+p2(q.getUTCMinutes())+(z===3?':'+p2(q.getUTCSeconds()):'')};
function ui(t){const s=F.s,d=new Date(T0+t*1000);$('date').textContent=clock(t);$('phase').textContent=phase(t);
  const gr=t<T.cut||t>D.eject-120,st=t<0||t>=(F.k==='p'?D.land:D.capL),vv=st?0:len(gr?s.vr:s.v)*3600,hh=st?0:Math.max(0,s.h),L=[[gr?'速度（對地面）':'速度',num(vv)+' 公里／時'],['高度',hh<10?(hh<1?num(hh*1000)+' 公尺':num(hh,2)+' 公里'):num(hh)+' 公里']];
  if(t<T.cut)L.push(['離發射場',num(dist(s.p,BP.o))+' 公里']);else if(t>T.re1)L.push(['離降落點',num(dist(s.p,samp(F.k,1e5).p),dist(s.p,samp(F.k,1e5).p)<10?1:0)+' 公里']);else L.push(['已飛過',num(clamp((t-T.cut)/5340*1,0,1)*100)+' %']);if(t>=T.cut&&t<=T.re1)L.pop();
  L.push(['莫斯科時間',hm(d,3)],['臺灣時間',hm(d,8)]);const x=L.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join(''),dl=$('tele').firstElementChild;if(dl.innerHTML!==x)dl.innerHTML=x;
  const e=effRate(t),u=rateOf(S.rate);$('rateT').textContent=`1 秒 = ${e<1.15?'1 秒（真實時間）':span(e)}${live()||e<=u*1.2?'':'，自動快轉中'}`;
  for(const b of document.querySelectorAll('#tg button')){b.setAttribute('aria-pressed',b.dataset.k===F.k);b.disabled=b.dataset.k==='p'&&t<D.seat}{const b=document.querySelector('#views [data-v=board]'),n=F.k==='p'?'眼前':'窗外';if(b.textContent!==n)b.textContent=n}$('tg').hidden=t<D.eject-30;document.querySelector('#views [data-v=cabin]').disabled=t>=D.seat;chart(t)}
let WIN=[];const ZON=[[0,T.sep,9],[T.sep,T.ret-120,110],[T.ret-120,T.mod,30],[T.mod,5870,12],[5870,TEND,10]],cap_=t=>{for(const[a,b,m]of ZON)if(t<=b)return m;return 10};
const base2=t=>{let p=-1e9,n=1e9;for(const[a,b]of WIN){if(t>=a&&t<=b)return 1;if(b<t)p=Math.max(p,b);if(a>t)n=Math.min(n,a)}return n>1e8?1:clamp(Math.min((n-t)/.7,(t-p)/.7+1),1,cap_(t))};
const effRate=t=>{if(live())return Math.max(1,show.rate());const u=rateOf(S.rate);return $('slow').checked?Math.max(u,Math.min(base2(t)*Math.max(1,u),2e3)):u};
// the chart doubles as the time line
const PH=[[-14,T.sep+40],[T.sep+40,T.ret-60],[T.ret-60,5840],[5840,TEND]];let drag=null;const memoC={};
const rng=t=>S.range==='all'?[TS(),TEND]:PH.find(p=>t<=p[1])||PH[3];
function curve(k,R0){const id=[k,...R0].join();if(memoC[id])return memoC[id];const a=[],n=420;for(let i=0;i<=n;i++){const t=R0[0]+(R0[1]-R0[0])*i/n;if(t<0||k==='p'&&t<D.seat)continue;const s=samp(k,t),end=t>=(k==='p'?D.land:D.capL);a.push([t,end?0:len(t<T.cut||t>D.eject-120?s.vr:s.v)*3.6,Math.max(0,s.h)])}return memoC[id]=a}
function chart(t){const c=$('chart'),pr=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*pr)||c.height!==Math.round(h*pr)){c.width=Math.round(w*pr);c.height=Math.round(h*pr)}
  const g=c.getContext('2d'),R0=drag||rng(t),ks=R0[0]>5e3?['c','p']:['c'],i=S.q==='v'?1:2,A={},COL={c:'#f0a85c',p:'#7fc4ff'};let mx=0;for(const k of ks){A[k]=curve(k,R0);for(const p of A[k])mx=Math.max(mx,p[i])}const p10=10**Math.floor(Math.log10(mx||1)),st=[.5,1,2,2.5,5,10].map(x=>x*p10).find(x=>x*2>=mx)||mx,top=st*2,x0=46,y0=h-20,X=x=>x0+(x-R0[0])/(R0[1]-R0[0])*(w-x0-4),Y=v=>y0-v/top*(y0-24);c._R=R0;c._x0=x0;
  g.setTransform(pr,0,0,pr,0,0);g.clearRect(0,0,w,h);g.font='13px "Barlow Semi Condensed","Noto Sans TC",sans-serif';g.fillStyle='#b3ada1';g.textAlign='left';g.fillText(i===1?'速度（千公里／時）':'離地面（公里）',0,13);
  if(ks.length>1&&w>430){let x=124;for(const k of ks){g.fillStyle=COL[k];g.fillRect(x,8,14,3);g.fillStyle='#b3ada1';g.fillText(k==='c'?'返回艙':'加加林',x+19,13);x+=78}}
  g.textAlign='right';g.strokeStyle='#ffffff1f';g.lineWidth=1;for(const v of h<70?[0,top]:[0,st,top]){g.fillText(num(v,v&&v<10&&v%1?1:0),x0-6,Y(v)+4);g.beginPath();g.moveTo(x0,Y(v));g.lineTo(w,Y(v));g.stroke()}
  g.textAlign='center';const D0=R0[1]-R0[0],q=[60,120,300,600,1200,1800].find(x=>D0/x<=(w<600?5:9))||1800;for(let x=Math.ceil(Math.max(0,R0[0])/q)*q;x<=R0[1];x+=q)if(X(x)<w-26&&X(x)>x0+10)g.fillText(x?num(x/60)+' 分':'升空',X(x),h-4);
  for(const k of ks)for(const past of[0,1]){g.strokeStyle=COL[k];g.globalAlpha=past?1:.42;g.lineWidth=past?2.5:1.6;g.beginPath();let P=0;for(const p of A[k]){if(past&&p[0]>t)break;P?g.lineTo(X(p[0]),Y(p[i])):g.moveTo(X(p[0]),Y(p[i]));P=1}g.stroke()}
  g.globalAlpha=1;for(const e of EV)if(e.chip&&e.t>=R0[0]&&e.t<=R0[1]){g.fillStyle='#e8cfa0';g.fillRect(X(e.t)-1,y0-5,2,5)}
  const px=clamp(X(t),x0,w-4);g.strokeStyle='#f3efe6';g.lineWidth=1;g.beginPath();g.moveTo(px,18);g.lineTo(px,y0);g.stroke();c.setAttribute('aria-valuetext',`${clock(t)}，${phase(t)}`)}

// ---- control
const snd=new Sound();
function hear(t){if(!snd.ctx)return;const d=len(sub(F.s.p,F.C))*1000,near=F.mode!=='earth',on=F.mode==='cabin'||F.mode==='board'&&F.k==='c';snd.update({t,wet:t>D.eject&&t<D.capL&&S.play?.35:0,play:S.play&&!drag&&effRate(t)<8,d:on?14:d,h:F.mode==='cabin'?16:Math.max(0,Math.max(F.s.h,len(F.C)-R)),near,ship:t>T.co,alive:true,phase:t<T.sep+40||t>T.ret-30&&t<D.main?'launch':t>D.main?'flyby':'cruise'})}
function home(){for(const k in ORB){ORB[k].fov=null}ORB.follow.z=ORB.earth.z=null;for(const k of['tower','board','cabin'])ORB[k].yaw=ORB[k].pitch=0;ORB.follow.yaw=2.25;ORB.follow.pitch=.1;ORB.earth.yaw=.35;ORB.earth.pitch=.05}
function direct(e){if(live())return;ORB.follow.sy=1;if(!$('auto').checked)return;S.tgt=e.g||'c';home();setView(e.v,1)}
function seek(t,show){S.t=clamp(t,TS(),TEND);snap=true;const e=EV.find(e=>Math.abs(e.t-S.t)<=6&&e.chip);if(show&&e){say(e.text);direct(e)}else $('cap').style.opacity=0;S._e=EV.findIndex(e=>e.t>S.t+(show?6:.5));if(S._e<0)S._e=EV.length}
function say(s){if(live())return;$('cap').textContent=s;$('cap').style.opacity=1;lastCap=performance.now()}
function setPlay(p){S.play=p;$('play').innerHTML=p?PAUSE:PLAY;$('play').setAttribute('aria-label',p?'暫停':'播放')}
function setView(v,auto){if(!auto){$('auto').checked=false;ORB.follow.sy=1}S.view=v;snap=true;document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
// picture levels: [pixel ratio, most megapixels, smoke scale, most smoke kilopixels, smoke step, most steps, redraw smoke every n frames, antialiasing]
const LEV=[[2,5,.5,560,1,140,1,4],[1.25,2.6,.36,300,1.15,120,1,4],[.75,1.3,.32,130,1.4,90,1,4],[.62,.7,.3,60,1.8,70,2,0],[.45,.35,.3,26,2.4,50,3,0]],QL={'2':0,'1.25':1,'.75':2};let lvl=1;
function size(){W=innerWidth;H=innerHeight;DK=S.started?$('deck').offsetHeight:0;CH=live()&&W<=600?$('cast').offsetHeight+60:0;document.documentElement.style.setProperty('--dk',DK+'px');const Q=LEV[lvl];gl.setPixelRatio(Math.min(Q[0],(devicePixelRatio||1)*1.5,Math.sqrt(Q[1]*1e6/(W*H))));gl.setSize(W,H,false);LS.vol=Q[2];LS.cap=Q[3]*1e3;LS.u.cs.value=Q[4];LS.u.mx.value=Q[5];LS.skip=Q[6];if(LS.A.samples!==Q[7]){LS.A.samples=Q[7];LS.A.dispose()}LS.size(cv.width,cv.height);if(stars)stars.material.uniforms.pr.value=gl.getPixelRatio()}
// ---- the broadcast: while it is on air the voice track is the clock
let show=null;const live=()=>show&&show.on;
function resync(){S.rate=0;$('rate').value=0;$('auto').checked=true;S.t=clamp(S.t,TS(),TEND);snap=true;S._e=EV.findIndex(e=>e.t>S.t+.5);if(S._e<0)S._e=EV.length}
function leave(quiet){if(!live())return;show.stop();resync();if(!quiet)say('已離開轉播，現在由你操作。')}
function onair(i){if(!show||!show.D)return;begin();show.start(i)}
function zoom(k){const v=F?F.mode:S.view,o=ORB[v];if(v==='tower'||v==='cabin')o.fov=clamp((o.fov||F.fov)*k,.2,75);else if(v==='follow')o.z=clamp((o.z||F.z*1000)*k,2.5,4e6);else if(v==='earth')o.z=clamp((o.z||F.z)*k,7200,9e4)}
function begin(){$('start').hidden=true;document.body.classList.remove('intro');if(!S.started){S.started=true;try{snd.start()}catch(e){console.error(e)}}size()}
function controls(){
  const P0=(()=>{try{return JSON.parse(localStorage.getItem('vksound'))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem('vksound',JSON.stringify({fx:$('sfx').checked,mu:$('mus').checked,vol:+$('vol').value}))}catch(e){}};
  $('sfx').checked=P0.fx??true;$('mus').checked=P0.mu??true;$('vol').value=P0.vol??70;snd.set('fx',$('sfx').checked);snd.set('mu',$('mus').checked);snd.set('vol',$('vol').value/100);
  $('sfx').onchange=e=>{snd.set('fx',e.target.checked);keep()};$('mus').onchange=e=>{snd.set('mu',e.target.checked);keep()};$('vol').oninput=e=>{snd.set('vol',e.target.value/100);keep()};
  addEventListener('pointerdown',e=>{if($('set').open&&!$('set').contains(e.target))$('set').open=false});
  $('views').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('');$('views').onclick=e=>{const v=e.target.dataset.v;if(v)setView(v)};
  $('tg').onclick=e=>{const k=e.target.dataset.k;if(k){$('auto').checked=false;S.tgt=k;snap=true;ORB.follow.z=null;ORB.tower.fov=null;ORB.tower.yaw=ORB.tower.pitch=0;ORB.follow.sy=1}};
  $('jump').innerHTML=EV.map((e,i)=>e.chip?`<button data-i="${i}">${e.chip}</button>`:'').join('');
  $('jump').onclick=e=>{const i=e.target.dataset.i;if(i===undefined)return;leave(1);const v=EV[+i];$('auto').checked=true;S.rate=0;$('rate').value=0;seek(v.t-(v.t>8?4:v.t===0?11:0),v.t!==0);if(v.t===0){direct(v);S._e=0}setPlay(true)};
  $('auto').onchange=e=>{if(e.target.checked){const L=EV.filter(e=>e.t<=S.t+4);if(L.length)direct(L[L.length-1])}};
  $('play').onclick=()=>{if(!live()&&S.t>=TEND){seek(TS());direct(EV[0])}setPlay(!S.play)};$('rate').oninput=e=>{leave();S.rate=+e.target.value};$('q').onchange=()=>{blv=lvl=QL[$('q').value];slowT=0;hold=0;ups=0;size()};
  $('range').onclick=e=>{const d=e.target.dataset;if(d.r)S.range=S.range==='all'?'auto':'all';if(d.q)S.q=d.q;for(const b of $('range').children)b.setAttribute('aria-pressed',b.dataset.r?S.range==='all':b.dataset.q===S.q)};
  $('live').onclick=$('go2').onclick=()=>onair(0);$('shx').onclick=()=>leave();$('shch').onchange=e=>onair(+e.target.value);$('about').onclick=$('about2').onclick=()=>$('src').showModal();$('close').onclick=()=>$('src').close();$('go').onclick=()=>{begin();seek(TS());direct(EV[0]);S._e=0;setPlay(true)};
  const c=$('chart'),to=e=>{const Q=drag,r=c.getBoundingClientRect();seek(Q[0]+(e.clientX-r.left-c._x0)/(r.width-c._x0-4)*(Q[1]-Q[0]))};c.onpointerdown=e=>{leave(1);drag=c._R;c.setPointerCapture(e.pointerId);to(e)};c.onpointermove=e=>drag&&to(e);c.onpointerup=c.onpointercancel=()=>drag=null;
  c.onkeydown=e=>{const d={ArrowLeft:-10,ArrowRight:10,PageDown:-300,PageUp:300}[e.key];if(d){e.preventDefault();e.stopPropagation();leave(1);seek(S.t+d)}};
  const P=new Map();let pinch=0;cv.onpointerdown=e=>{if(live())show.spin=null;P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom(pinch/d);pinch=d;return}const v=F.mode,o=ORB[v];if(v==='tower'||v==='board'){const q=F.fov/900;o.yaw=clamp(o.yaw-dx*q*1.6*RAD*8,-3.2,3.2);o.pitch=clamp(o.pitch+dy*q*1.6*RAD*8,-1.4,1.4)}else if(v==='cabin'){o.yaw=clamp(o.yaw+dx*.004,-.9,.9);o.pitch=clamp(o.pitch-dy*.003,-.4,.35)}else{o.yaw-=dx*.006;o.pitch=clamp(o.pitch+dy*.005,-1.45,1.45)}};
  cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pinch=0};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))};
  addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='checkbox'||$('src').open||!S.started)return;if(e.code==='Space'){if(/BUTTON|SUMMARY|INPUT/.test(e.target.tagName))return;e.preventDefault();$('play').click()}else if(e.key>='1'&&e.key<='5')setView(VIEWS[e.key-1][0]);else if(e.key==='c'||e.key==='g'){if(!$('tg').hidden)$('tg').querySelector(`[data-k=${e.key==='g'?'p':'c'}]`).click()}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){leave();S.rate=clamp(S.rate+(e.key==='ArrowRight'?50:-50),0,1000);$('rate').value=S.rate}});
  addEventListener('resize',size)}
let last=0,slowT=0,hold=0,lost=0,good=0,ups=0,blv=1;
function frame(now){const raw=(now-last)/1000||0,dt=Math.min(.1,raw);last=now;if(lost){requestAnimationFrame(frame);return}
  // too slow for this graphics card: step the picture down at once instead of letting the show freeze. One long frame is ignored
  if(S.play&&!document.hidden&&raw<20){hold=raw>.3?hold+1:0;slowT=raw>.036?slowT+Math.min(raw,1):Math.max(0,slowT-raw*.7);if(lvl<LEV.length-1&&(hold>=2||slowT>1.6)){lvl=hold>=2?Math.min(LEV.length-1,lvl+2):lvl+1;hold=0;slowT=0;good=0;size()}
    good=raw<.022?good+raw:Math.max(0,good-raw*4);if(good>9&&lvl>blv&&ups<4){lvl--;ups++;good=0;size()}}
  step(dt);requestAnimationFrame(frame)}
function step(dt){if(S.play)lifeT+=Math.min(dt,.1);if(live()){S.t=clamp(show.tick(dt,S.play),-400,TEND);if(!live()){resync();say('轉播結束，太空船交給你。按播放繼續，或按時間軸上方的按鈕跳到想看的時刻。')}}else if(S.play&&!drag){for(let i=0;i<8;i++)S.t=Math.min(TEND,S.t+effRate(S.t)*dt/8);if(S.t>=TEND){S.t=TEND;setPlay(false);say(SUM)}
    while(S._e<EV.length&&EV[S._e].t-(EV[S._e].chip&&EV[S._e].t>0?4:0)<=S.t){const e=EV[S._e++];say(e.text);direct(e)}}
  if(performance.now()-lastCap>9500&&S.play)$('cap').style.opacity=0;draw(dt);hear(S.t);if(uiN++%4===0)ui(S.t)}
async function json(u){const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()}
async function boot(){
  $('real').innerHTML=REAL.map(x=>`<li>${x}</li>`).join('');$('sim').innerHTML=SIM.map(x=>`<li>${x}</li>`).join('');controls();show=new Show({S,ORB,snd,setView,setPlay,size,say,use(){},snap:()=>{snap=true}});show.load().then(()=>{$('go2').disabled=$('go').disabled}).catch(e=>{console.error(e);$('live').hidden=$('go2').hidden=true});
  D=await json('data/v1.json');T0=Date.parse(D.T0);HD=samp('c',60).vr;for(const e of EV){if(e.at)e.t=+(D[e.at]+e.d).toFixed(1)}for(const e of EV)WIN.push([e.t-6,e.t+(e.hold||12)]);WIN.push([-20,18],[T.ret-6,T.re1+14],[5600,5628],[D.eject-6,D.main+14],[D.capL-14,D.capL+9],[D.land-14,TEND]);
  for(let t=0;t<=T.bo+30;t++){const X=state(t);TR.push(loc(BP,X.o))}LS.setTrail(trail,T.bo);{const P=[],Q=[];for(let t=0;t<D.capL;t+=t<700||t>5600?10:30){P.push(samp('c',t).p);Q.push(t)}line('c',P,Q,'#f0a85c')}
  snd.flight({eb:[[-9,18],[0,30],[T.bo,8],[T.co,0]],es:[[T.co+.2,2.2],[T.cut,0],[T.ret,1.6],[T.re1,0],[5590,1.8],[5760,.5],[D.eject,0]],sep:T.bo,bangs:[[T.fr,.6],[T.co,.7],[T.sep,.6],[T.mod,1],[D.eject,1.2],[D.seat,1],[D.drog,.5],[D.main,.7],[D.capL,1.1],[D.land,.4]]});
  size();seek(TS());setView('tower',1);const big=gl.capabilities.maxTextureSize>=8192,[st,co]=await Promise.all([json('data/stars.json'),json('data/constellations.json'),LS.load(tex),dress(VE.man),tex(big?'earth_day.webp':'earth_day_4k.webp').then(x=>{if(x)earth.material.uniforms.day.value=x}),tex('earth_night.webp').then(x=>{if(x)earth.material.uniforms.night.value=x})]);
  makeStars(st);makeCons(co);size();$('load').textContent='正在準備火焰和煙霧';await Promise.race([LS.warm().catch(e=>console.error(e)),new Promise(r=>setTimeout(r,25000))]);$('load').textContent='';$('go').disabled=false;$('go2').disabled=!show.D;
  window.sim={set life(v){lifeT=v},show,onair,leave,S,ORB,EV,step,seek,setView,setPlay,home,direct,state,samp,craft,draw,ui,LS,VE,gl,snd,THREE,effRate,scene,cam,size,begin,T,BP,BL,loc,sunU,dot,len,sub,plasma,get F(){return F},get D(){return D}};
  if(location.hash.includes('test'))return;requestAnimationFrame(frame)}
boot().catch(e=>{console.error(e);$('load').textContent='載入失敗，請重新整理頁面。'});
