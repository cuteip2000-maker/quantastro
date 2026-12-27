// Mars around Jezero crater: nested ground maps, the dusty air, the sky and stars.
// Positions are metres east, north, up from the landing point; the picture is drawn with the camera at the origin.
import * as THREE from './lib/three.module.js';
export const R0=3391936.5,LON0=77.45088572,LAT0=18.44462715,RAD=Math.PI/180,KN=R0*RAD,KE=KN*Math.cos(LAT0*RAD);
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// east/north on the map plane plus height -> point on the round planet
const c0=Math.cos(LAT0*RAD),s0=Math.sin(LAT0*RAD);
export function onSphere(e,n,h){const lo=e/KE*RAD,la=(LAT0+n/KN)*RAD,r=R0+h,cl=Math.cos(la),sl=Math.sin(la),co=Math.cos(lo),so=Math.sin(lo);return[r*cl*so,r*(c0*sl-s0*cl*co),r*(s0*sl+c0*cl*co)-R0]}
// and back
export function mapOf(p){const x=p[0],y=p[1],z=p[2]+R0,r=Math.hypot(x,y,z),sl=(c0*y+s0*z)/r,a=c0*z-s0*y,la=Math.asin(sl),lo=Math.atan2(x,a);return{e:lo/RAD*KE,n:(la/RAD-LAT0)*KN,h:r-R0,u:[x/r,y/r,z/r]}}
export const T3=(p,c,o=new THREE.Vector3())=>o.set(p[0]-c[0],p[2]-c[2],-(p[1]-c[1]));
export const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`,LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`,OUT=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
export const AU={aSun:{value:new THREE.Vector3(0,1,0)},aUp:{value:new THREE.Vector3(0,1,0)},aR:{value:3400},aK:{value:1}};
// sunlight scattered by the dust that hangs in the air; the haze thins out by a factor e every 11 km
export const AIR=`uniform vec3 aSun,aUp;uniform float aR,aK;
vec4 airOf(vec3 rd,float tm){const float RM=3391.9365,HT=75.;float b=aR*dot(aUp,rd),c=aR*aR-(RM+HT)*(RM+HT),d=b*b-c;if(d<=0.)return vec4(0.,0.,0.,1.);d=sqrt(d);float t0=max(0.,-b-d),t1=min(tm,-b+d);if(t1<=t0)return vec4(0.,0.,0.,1.);
 float in_=step(c,0.),L=t1-t0,tau=0.;vec3 S=vec3(0.);float mu=dot(rd,aSun);float ha=.42+.9*pow(max(mu,0.),6.)+2.6*pow(max(mu,0.),60.);vec3 du=mix(vec3(1.,.66,.40),vec3(1.,.93,.92),clamp(pow(max(mu,0.),14.)*.75,0.,1.));float pa=t0;
 for(int i=1;i<=14;i++){float x=float(i)/14.;x=mix(x,x*x,in_);float t=t0+L*x,ds=t-pa,m=.5*(t+pa);pa=t;vec3 P=aUp*aR+rd*m;float r=length(P),h=max(r-RM,0.),de=.040*exp(-h/11.)*aK*ds,su=dot(P,aSun)/r;
  float lit=smoothstep(-.10,.12,su)*exp(-.30*aK*exp(-h/11.)/max(su+.12,.14));S+=du*ha*lit*exp(-tau)*(1.-exp(-de));tau+=de;}
 return vec4(S*1.55,exp(-tau));}`;
// brightness of the orbital pictures -> colours of Jezero's floor
const RAMP=`vec3 ramp(float g){vec3 a=vec3(.17,.128,.102),b=vec3(.455,.338,.248),c=vec3(.70,.55,.42),d=vec3(.90,.78,.64);vec3 s=g<.42?mix(a,b,g/.42):g<.72?mix(b,c,(g-.42)/.30):mix(c,d,(g-.72)/.28);return pow(s,vec3(2.2));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const NH=8;
export function groundMat(o){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,envMapIntensity:.55});
  const u=m.userData.u={gm:{value:o.map},rect:{value:new THREE.Vector4(...o.b)},holes:{value:Array.from({length:NH},()=>new THREE.Vector4(1,0,1,0))},nh:{value:0},near:{value:o.near?1:0},...AU};
  m.defines={USE_UV:'',...(o.grey?{GREY:''}:{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRel;').replace('#include <project_vertex>','#include <project_vertex>\nvRel=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vRel;uniform sampler2D gm;uniform vec4 rect,holes[${NH}];uniform int nh;uniform float near;${AIR}${RAMP}`)
     .replace('#include <map_fragment>',`vec2 EN=vec2(mix(rect.x,rect.y,vUv.x),mix(rect.z,rect.w,vUv.y));for(int i=0;i<${NH};i++){if(i>=nh)break;vec4 q=holes[i];if(EN.x>q.x&&EN.x<q.y&&EN.y>q.z&&EN.y<q.w)discard;}
      float dist=length(vRel);
      #ifdef GREY
       float g=texture2D(gm,vUv).r;vec2 fa=dFdx(EN),fb=dFdy(EN);float fw=sqrt(length(fa)*length(fb)+1e-9);if(near>.5&&fw<.4){float k=1.-smoothstep(.06,.4,fw),k2=1.-smoothstep(.014,.09,fw),k3=1.-smoothstep(.004,.026,fw);float a=n2(EN*1.7)*.55+n2(EN*5.3)*.45-.5,b=n2(EN*17.)-.5,c=n2(EN*61.)-.5;float pb=smoothstep(.70,.84,n2(EN*9.))-smoothstep(.72,.86,n2(EN*9.+vec2(.16,.10)));g=clamp(g+a*.13*k+(b*.12+pb*.10)*k2+c*.13*k3,0.,1.);}
       diffuseColor.rgb=ramp(g);
      #else
       vec3 q3=texture2D(gm,vUv).rgb;diffuseColor.rgb=q3;
      #endif`)
     .replace('#include <opaque_fragment>',`#include <opaque_fragment>\n{vec3 rd=vRel/dist;vec4 A=airOf(rd,dist*.001);gl_FragColor.rgb=gl_FragColor.rgb*A.a+A.rgb;}`)};
  m.customProgramCacheKey=()=>'g'+(o.grey?1:0);return m}
const img=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error(u));i.src=u});
async function heights(u,w,h,z){const b=await createImageBitmap(await(await fetch(u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const d=g.getImageData(0,0,w,h).data,H=new Float32Array(w*h),k=(z[1]-z[0])/65535;for(let i=0;i<H.length;i++)H[i]=z[0]+(d[i*4]*256+d[i*4+1])*k;return H}
// a piece of ground: rows run from north to south. st: use every st-th height
function patchGeo(b,w,h,H,st=1,skirt=0){const W=Math.floor((w-1)/st)+1,Q=Math.floor((h-1)/st)+1,ex=skirt?1:0,nx=W+2*ex,ny=Q+2*ex,P=new Float32Array(nx*ny*3),U=new Float32Array(nx*ny*2),C=onSphere((b[0]+b[1])/2,(b[2]+b[3])/2,0);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=clamp(i-ex,0,W-1),c=clamp(j-ex,0,Q-1),x=a/(W-1),y=c/(Q-1),k=j*nx+i,sk=ex&&(i===0||j===0||i===nx-1||j===ny-1),hh=H?H[Math.min(h-1,c*st)*w+Math.min(w-1,a*st)]:0,p=onSphere(mix(b[0],b[1],x),mix(b[3],b[2],y),hh-(sk?skirt:0));P[k*3]=p[0]-C[0];P[k*3+1]=p[2]-C[2];P[k*3+2]=-(p[1]-C[1]);U[k*2]=x;U[k*2+1]=1-y}
  const I=new Uint32Array((nx-1)*(ny-1)*6);let q=0;for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,c=a+nx;I[q++]=a;I[q++]=c;I[q++]=a+1;I[q++]=a+1;I[q++]=c;I[q++]=c+1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();
  if(skirt){const N=g.attributes.normal;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(i<2||j<2||i>nx-3||j>ny-3){const a=clamp(j,2,ny-3)*nx+clamp(i,2,nx-3);N.setXYZ(j*nx+i,N.getX(a),N.getY(a),N.getZ(a))}}
  return{g,C}}
const bi=(H,w,h,b,e,n)=>{const x=clamp((e-b[0])/(b[1]-b[0]),0,1)*(w-1),y=clamp((b[3]-n)/(b[3]-b[2]),0,1)*(h-1),i=Math.min(w-2,x|0),j=Math.min(h-2,y|0),a=x-i,c=y-j,k=j*w+i;return(H[k]*(1-a)+H[k+1]*a)*(1-c)+(H[k+w]*(1-a)+H[k+w+1]*a)*c};
export class World{
  constructor(gl,scene){this.gl=gl;this.scene=scene;this.pieces=[];this.tiles={};this.res=1;this.group=new THREE.Group();scene.add(this.group);
    this.sky=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.SrcAlphaFactor,uniforms:{...AU,ip:{value:new THREE.Matrix4()},iv:{value:new THREE.Matrix3()},sd:{value:1}},
      vertexShader:`varying vec3 d;uniform mat4 ip;uniform mat3 iv;void main(){vec4 q=ip*vec4(position.xy,0.,1.);d=iv*(q.xyz/q.w);gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader:`varying vec3 d;uniform float sd;${AIR}void main(){vec3 rd=normalize(d);vec4 A=airOf(rd,1e6);float m=acos(clamp(dot(rd,aSun),-1.,1.))*57.29578;vec3 s=vec3(1.,.97,.93)*(smoothstep(.20,.16,m)*30.+.55*exp(-m*1.5)+.10*exp(-m*.35))*A.a*sd;gl_FragColor=vec4(A.rgb+s,A.a);${OUT}}`}));this.sky.frustumCulled=false;this.sky.renderOrder=-8;scene.add(this.sky)}
  add(id,b,geo,mat){const m=new THREE.Mesh(geo.g,mat);m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=-2;this.group.add(m);const p={id,b,C:geo.C,m,u:mat.userData.u};this.pieces.push(p);return p}
  tex(i,grey){const t=new THREE.Texture(i);if(grey){t.format=THREE.RedFormat;t.colorSpace=THREE.NoColorSpace}else t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,this.gl.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t}
  async load(tick){const J=this.J=await(await fetch('data/ter.json')).json();const rg=J.region.ll,rb=[(rg[0]-LON0)*KE,(rg[1]-LON0)*KE,(rg[2]-LAT0)*KN,(rg[3]-LAT0)*KN];J.region.b=rb;
    const one=async(id,st)=>{const q=J[id],[i,H]=await Promise.all([img(`ter/${id}.webp`),heights(`ter/${id}_h.png`,...q.n,q.z)]);tick();const p=this.add(id,q.b,patchGeo(q.b,...q.n,H,st),groundMat({map:this.tex(i,id!=='region'),b:q.b,grey:id!=='region',near:id==='mid'}));if(id==='mid'||id==='ctx')p.H=H,p.n=q.n;return p};
    const gb=[(-180-LON0)*KE,(180-LON0)*KE,(-90-LAT0)*KN,(90-LAT0)*KN];
    const[m,mid,ctx,cra,reg]=await Promise.all([img('tex/mars.webp').then(i=>(tick(),i)),one('mid',1),one('ctx',2),one('crater',2),one('region',2)]);
    this.globe=this.add('globe',gb,patchGeo(gb,721,361,null),groundMat({map:this.tex(m),b:gb}));this.mid=mid;this.ctx=ctx;
    const hole=(p,c,k)=>{const x=(c[1]-c[0])*k,y=(c[3]-c[2])*k;p.u.holes.value[0].set(c[0]+x,c[1]-x,c[2]+y,c[3]-y);p.u.nh.value=1};hole(ctx,mid.b,.004);hole(cra,ctx.b,.004);hole(reg,cra.b,.012);hole(this.globe,reg.b,.004)}
  H(e,n){const S=this.J.S,t=this.tiles[Math.floor(e/S)+'_'+Math.floor(n/S)];if(t&&t.H)return bi(t.H,257,257,t.b,e,n);const m=this.mid;if(e>m.b[0]&&e<m.b[1]&&n>m.b[2]&&n<m.b[3])return bi(m.H,...m.n,m.b,e,n);return bi(this.ctx.H,...this.ctx.n,this.ctx.b,e,n)}
  // fine tiles near the places that matter now
  focus(pts){const S=this.J.S,want=new Set();for(const[e,n,r]of pts)for(const a of[-r,r])for(const b of[-r,r]){const k=Math.floor((e+a)/S)+'_'+Math.floor((n+b)/S);if(this.J.tiles[k])want.add(k)}
    const W=[...want].slice(0,NH);for(const k of W)if(!this.tiles[k])this.tile(k);
    for(const k in this.tiles)if(!want.has(k)&&this.tiles[k].m&&Object.keys(this.tiles).length>5){const t=this.tiles[k];this.group.remove(t.m);t.m.geometry.dispose();t.m.material.dispose();t.u.gm.value.dispose();this.pieces.splice(this.pieces.indexOf(t.p),1);delete this.tiles[k]}
    const u=this.mid.u;let c=0;for(const k in this.tiles){const t=this.tiles[k];if(t.m&&c<NH)u.holes.value[c++].set(t.b[0]-.3,t.b[1]+.3,t.b[2]-.3,t.b[3]+.3)}u.nh.value=c;return W.every(k=>this.tiles[k].m||this.tiles[k].bad)}
  async tile(k){const S=this.J.S,[i,j]=k.split('_').map(Number),b=[i*S,i*S+S,j*S,j*S+S],t=this.tiles[k]={b};try{const[im,H]=await Promise.all([img(`ter/t_${k}.webp`),heights(`ter/t_${k}_h.png`,257,257,this.J.tiles[k])]);let s=im;if(this.res<1){s=document.createElement('canvas');s.width=s.height=1024;s.getContext('2d').drawImage(im,0,0,1024,1024)}
      const p=this.add('t'+k,b,patchGeo(b,257,257,H,1,6),groundMat({map:this.tex(s,true),b,grey:true,near:true}));t.H=H;this.ver=(this.ver||0)+1;t.m=p.m;t.u=p.u;t.p=p;this.place(this.cam||[0,0,0])}catch(e){console.warn(e);t.bad=1}}
  place(c){this.cam=c;for(const p of this.pieces)T3(p.C,c,p.m.position);const r=Math.hypot(c[0],c[1],c[2]+R0);AU.aUp.value.set(c[0]/r,(c[2]+R0)/r,-c[1]/r);AU.aR.value=r/1000;const h=r-R0;for(const p of this.pieces)p.m.visible=p.id==='globe'?h>2500:p.id==='region'?h>400:p.id==='mid'||p.id[0]==='t'?h<60000:p.id==='ctx'?h<4e5:true}
  view(cam){const u=this.sky.material.uniforms;u.ip.value.copy(cam.projectionMatrixInverse);u.iv.value.setFromMatrix4(cam.matrixWorld)}
}
export function stars(scene,L,j2l){const n=L.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n),M=j2l,f=(x,y,z)=>{const e=M[0]*x+M[1]*y+M[2]*z,q=M[3]*x+M[4]*y+M[5]*z,u=M[6]*x+M[7]*y+M[8]*z;return[e,u,-q]};
  const col=bv=>{const T=4600*(1/(.92*bv+1.7)+1/(.92*bv+.62))/100,c=x=>clamp(x,0,255)/255,r=T<=66?255:329.7*Math.pow(T-60,-.1332),G=T<=66?99.47*Math.log(T)-161.12:288.12*Math.pow(T-60,-.0755),B=T>=66?255:T<=19?0:138.52*Math.log(T-10)-305.04;return[c(r),c(G),c(B)].map(x=>Math.pow(x,1.9))};
  L.forEach(([x,y,z,m,bv],i)=>{p.set(f(x,y,z),i*3);const q=Math.pow(10,-.4*(m-2.6)),k=col(clamp(bv,-.35,1.9)),b=Math.min(1,.10+Math.pow(q,.5)*1.1);c.set(k.map(v=>v*b),i*3);s[i]=clamp(1.5+2.6*Math.pow(q,.34),1.6,10)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('size',new THREE.BufferAttribute(s,1));
  const o=new THREE.Points(g,new THREE.ShaderMaterial({vertexColors:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},pr:{value:1}},vertexShader:`attribute float size;uniform float pr;varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_PointSize=size*pr;}`,fragmentShader:`uniform float k;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.2)*smoothstep(1.,.75,r);gl_FragColor=vec4(c*1.25*k*a,1.);${OUT}}`}));o.renderOrder=-10;o.frustumCulled=false;scene.add(o);return o}
