/* 地形：把 data/ 裡的真實高度變成畫面和可以開的地面。
   近景 1～2 公尺一點（HiRISE），遠景 56 公尺一點（CTX）。兩份資料在交界已經接好。 */
const T=THREE,cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,smooth=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const hash=(x,y,s)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
let G=null; // 現在的地形
const U={ // 所有材質共用
  tH:{value:null},tF:{value:null},tN:{value:null},tFN:{value:null},tA:{value:null},tFA:{value:null},tK:{value:null},tS:{value:null},
  uG:{value:new T.Vector4()},uFg:{value:new T.Vector4()},uCam:{value:new T.Vector3()},uSun:{value:new T.Vector3(0,1,0)},uSunC:{value:new T.Color()},uSky:{value:new T.Color()},
  uHor:{value:new T.Color()},uZen:{value:new T.Color()},uGlow:{value:new T.Color()},uDen:{value:0},uC0:{value:new T.Color()},uC1:{value:new T.Color()},uC2:{value:new T.Color()},uDark:{value:0},
  uLp:{value:new T.Vector3()},uLd:{value:new T.Vector3(0,0,1)},uLi:{value:0},uT:{value:0}};
const SKY=`uniform vec3 uSun,uHor,uZen,uGlow;
vec3 skyCol(vec3 d){float m=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(clamp(d.y,0.,1.),.55));return c+uGlow*(pow(m,5.)*.22+pow(m,40.)*.35+pow(m,400.)*.8);}`;
const HAZE=`uniform float uDen;vec3 haze(vec3 c,vec3 v){float d=length(v);vec3 r=v/max(d,.001);float f=1.-exp(-d*uDen);r.y=max(r.y,0.)*.4;return mix(c,skyCol(normalize(r)),f);}`;
/* 小起伏：衛星看不到的幾公分高低，只在車子附近有。JS 和 GLSL 要一樣 */
const micro=(x,z)=>.045*Math.sin(x*.83+1.3*Math.sin(z*.37))*Math.sin(z*.91+1.1*Math.sin(x*.29))+.02*Math.sin(x*2.1+z*1.3)*Math.sin(z*2.3-x*.7);
const HGL=`uniform highp sampler2D tH,tF;uniform vec4 uG,uFg;uniform vec3 uCam;
float hx(ivec2 i){return texelFetch(tH,i,0).r;}
float cr(float a,float b,float c,float d,float t){return b+.5*t*(c-a+t*(2.*a-5.*b+4.*c-d+t*(3.*(b-c)+d-a)));}
float hF(vec2 p){vec2 g=clamp(p/uFg.y+uFg.x*.5-.5,vec2(0.),vec2(uFg.x-1.001));ivec2 i=ivec2(g);vec2 f=g-vec2(i);
 return mix(mix(texelFetch(tF,i,0).r,texelFetch(tF,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tF,i+ivec2(0,1),0).r,texelFetch(tF,i+ivec2(1,1),0).r,f.x),f.y);}
float hAt(vec2 p){vec2 g=p/uG.y+uG.x*.5-.5;if(any(lessThan(g,vec2(1.)))||any(greaterThan(g,vec2(uG.x-3.))))return hF(p);
 ivec2 i=ivec2(floor(g));vec2 f=g-vec2(i);float r[4];for(int k=0;k<4;k++){ivec2 q=i+ivec2(0,k-1);r[k]=cr(hx(q-ivec2(1,0)),hx(q),hx(q+ivec2(1,0)),hx(q+ivec2(2,0)),f.x);}return cr(r[0],r[1],r[2],r[3],f.y);}
float micro(vec2 p){return .045*sin(p.x*.83+1.3*sin(p.y*.37))*sin(p.y*.91+1.1*sin(p.x*.29))+.02*sin(p.x*2.1+p.y*1.3)*sin(p.y*2.3-p.x*.7);}`;

/* 解壓縮：deflate + 平面預測 */
async function unz(b64,n){const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);
  const b=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),N=n*n,v=new Int32Array(N);
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const z=b[i]|b[i+N]<<8,r=(z>>>1)^-(z&1);v[i]=r+(y&&x?v[i-1]+v[i-n]-v[i-n-1]:x?v[i-1]:y?v[i-n]:0);}return v;}
const img=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
const nap=()=>new Promise(r=>setTimeout(r));
function fTex(a,n){const t=new T.DataTexture(a,n,n,T.RedFormat,T.FloatType);t.internalFormat='R32F';t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;}
function box(a,n,r){const o=new Float32Array(n*n),q=new Float32Array(n*n),w=2*r+1;for(let y=0;y<n;y++){let s=0;const k=y*n;for(let x=-r;x<=r;x++)s+=a[k+cl(x,0,n-1)];for(let x=0;x<n;x++){q[k+x]=s/w;s+=a[k+Math.min(n-1,x+r+1)]-a[k+Math.max(0,x-r)];}}
  for(let x=0;x<n;x++){let s=0;for(let y=-r;y<=r;y++)s+=q[cl(y,0,n-1)*n+x];for(let y=0;y<n;y++){o[y*n+x]=s/w;s+=q[Math.min(n-1,y+r+1)*n+x]-q[Math.max(0,y-r)*n+x];}}return o;}
/* 影子：沿著陽光方向掃一次，記住「被擋住的高度」。out 是每一點的影子高度 */
function sweep(h,n,s,S,edge){const o=new Float32Array(n*n),ax=Math.abs(S.x)>Math.abs(S.z),dm=ax?S.x:S.z,dn=(ax?S.z:S.x)/Math.abs(dm),dy=S.y/Math.abs(dm)*s,dir=dm>0?-1:1; // 從太陽那一側開始
  const id=(m,k)=>ax?k*n+m:m*n+k,m0=dir>0?0:n-1;
  for(let c=0,m=m0;c<n;c++,m+=dir)for(let k=0;k<n;k++){const i=id(m,k);let p=-1e9;const kk=k+dn;
    if(c===0||kk<0||kk>n-1){if(edge)p=edge(i)-dy;}else{const a=Math.floor(kk),f=kk-a,b=Math.min(n-1,a+1),q=m-dir;p=Math.max(h[id(q,a)],o[id(q,a)])*(1-f)+Math.max(h[id(q,b)],o[id(q,b)])*f-dy;}o[i]=p;}
  return o;}
/* 法線、影子、縫隙陰影，存成一張貼圖 */
function pack(h,n,s,sh,pen){const d=new Uint8Array(n*n*4),b1=box(h,n,4),b2=box(h,n,16);
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const gx=(h[i+(x<n-1?1:0)]-h[i-(x?1:0)])/(2*s),gz=(h[i+(y<n-1?n:0)]-h[i-(y?n:0)])/(2*s),l=1/Math.sqrt(gx*gx+gz*gz+1),k=i*4;
    d[k]=(-gx*l*.5+.5)*255+.5;d[k+1]=(-gz*l*.5+.5)*255+.5;d[k+2]=cl(1-(sh[i]-h[i])/pen,0,1)*255;d[k+3]=cl(.86-(b1[i]-h[i])/(s*9)-(b2[i]-h[i])/(s*42),.25,1)*255;}
  return d;}
function shadeTerrain(){const g=G,S=U.uSun.value,a=sweep(g.far,g.fn,g.fs,S);
  const e=i=>{const x=((i%g.n)+.5-g.n/2)*g.st,z=((i/g.n|0)+.5-g.n/2)*g.st,X=cl(Math.round(x/g.fs+g.fn/2-.5),0,g.fn-1),Z=cl(Math.round(z/g.fs+g.fn/2-.5),0,g.fn-1);return a[Z*g.fn+X];};
  g.sh=sweep(g.h,g.n,g.st,S,e);const pen=.5+g.st*.5;g.dn=pack(g.h,g.n,g.st,g.sh,pen);g.pen=pen;
  for(const[u,d,n]of[[U.tN,g.dn,g.n],[U.tFN,pack(g.far,g.fn,g.fs,a,12),g.fn]]){if(u.value)u.value.dispose();const t=new T.DataTexture(d,n,n);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;u.value=t;}}
/* 讀一個地點 */
let DATA={};function MARS_DATA(o){DATA[o.id]=o;}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=()=>{s.remove();ok();};s.onerror=()=>{s.remove();no(new Error('load '+src));};document.head.appendChild(s);});}
async function loadSite(S,say){say(.05);if(!DATA[S.id])await loadScript(`data/${S.id}.js`);const o=DATA[S.id];say(.45);await nap();
  const v=await unz(o.h,o.n),fv=await unz(o.fh,o.fn);say(.65);await nap();const im=await img(o.al),fi=await img(o.fa);
  const g={S,o,n:o.n,st:o.st,fn:o.fn,fs:o.fs,half:o.n*o.st/2,im};const base=o.lo+v[(o.n>>1)*o.n+(o.n>>1)]*o.q;g.base=base;
  g.h=new Float32Array(v.length);for(let i=0;i<v.length;i++)g.h[i]=v[i]*o.q+o.lo-base;g.far=new Float32Array(fv.length);for(let i=0;i<fv.length;i++)g.far[i]=fv[i]*o.fq+o.flo-base;
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,512,512);const d=x.getImageData(0,0,512,512).data;g.a=new Uint8Array(512*512);for(let i=0;i<g.a.length;i++)g.a[i]=d[i*4];
  say(.8);await nap();
  for(const u of[U.tH,U.tF,U.tA,U.tFA])if(u.value)u.value.dispose();
  U.tH.value=fTex(g.h,g.n);U.tF.value=fTex(g.far,g.fn);const mk=(i,n)=>{const t=new T.Texture(i);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true;return t;};U.tA.value=mk(im);U.tFA.value=mk(fi);
  U.uG.value.set(g.n,g.st,g.half,0);U.uFg.value.set(g.fn,g.fs,g.fn*g.fs/2,0);U.uC0.value.set(S.col[0]);U.uC1.value.set(S.col[1]);U.uC2.value.set(S.col[2]);U.uDark.value=S.dark||0;
  G=g;g.cells=new Map();say(.9);await nap();return g;}

/* 高度（公尺，相對於近景中央） */
function demH(x,z){const g=G,n=g.n,u=x/g.st+n/2-.5,v=z/g.st+n/2-.5;
  if(u<1||v<1||u>n-3||v>n-3){const N=g.fn,a=cl(x/g.fs+N/2-.5,0,N-1.001),b=cl(z/g.fs+N/2-.5,0,N-1.001),i=a|0,j=b|0,f=a-i,k=b-j,h=g.far,q=j*N+i;return(h[q]*(1-f)+h[q+1]*f)*(1-k)+(h[q+N]*(1-f)+h[q+N+1]*f)*k;}
  const i=u|0,j=v|0,f=u-i,k=v-j,h=g.h,c=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))),r=q=>c(h[q-1],h[q],h[q+1],h[q+2],f),q=j*n+i;return c(r(q-n),r(q),r(q+n),r(q+2*n),k);}
const landH=(x,z)=>demH(x,z)+micro(x,z);
function albedo(x,z){const i=cl((x/G.half+1)*256|0,0,511),j=cl((z/G.half+1)*256|0,0,511);return G.a[j*512+i]/255;}
function lit(x,z,y){const g=G,i=cl(Math.round(x/g.st+g.n/2-.5),0,g.n-1),j=cl(Math.round(z/g.st+g.n/2-.5),0,g.n-1);return cl(1-(g.sh[j*g.n+i]-y)/g.pen,0,1);}
function landN(x,z,o,e=.35,f=landH){const a=f(x-e,z)-f(x+e,z),b=f(x,z-e)-f(x,z+e);return o.set(a,2*e,b).normalize();}

/* 石頭：衛星看不到這麼小的，所以依地面種類補上去；位置固定，每次來都一樣 */
const CS=9;const _n=new T.Vector3();
function cell(i,j){const k=i*100003+j;let c=G.cells.get(k);if(c)return c;c=[];const x0=i*CS,z0=j*CS,cx=x0+CS/2,cz=z0+CS/2;
  if(Math.abs(cx)<G.half&&Math.abs(cz)<G.half){const a=albedo(cx,cz),ny=landN(cx,cz,_n,2,demH).y,pat=hash(i>>2,j>>2,5)*.7+hash(i>>4,j>>4,6)*.6;let m=G.S.rock*9*pat*(G.S.dark?smooth(.3,.5,a):1)*(ny<.8?.35:1);m=Math.floor(m+hash(i,j,1));
    for(let q=0;q<m;q++){const u=hash(i,j,q*7+11),x=x0+hash(i,j,q*7+12)*CS,z=z0+hash(i,j,q*7+13)*CS,r=.07*Math.pow(1-u*.985,-.62);if(Math.hypot(x-G.sx,z-G.sz)<7)continue;const R=Math.min(r,.85);c.push({x,z,r:R,f:.55+hash(i,j,q*7+14)*.45,a:hash(i,j,q*7+15)*6.28,k:hash(i,j,q*7+16)*3|0,c:hash(i,j,q*7+17),y:demH(x,z)+micro(x,z)});}}
  if(G.cells.size>9000)G.cells.clear();G.cells.set(k,c);return c;}
/* 輪子碰到的高度：地面，加上石頭 */
function roadH(x,z){let h=landH(x,z);const i=Math.floor(x/CS),j=Math.floor(z/CS);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const u=x-(i+a)*CS,v=z-(j+b)*CS;if(u<-1||v<-1||u>CS+1||v>CS+1)continue;
    for(const s of cell(i+a,j+b)){const dx=x-s.x,dz=z-s.z,d=(dx*dx+dz*dz)/(s.r*s.r);if(d<1){const t=s.y+s.r*s.f*.68*Math.sqrt(1-d);if(t>h)h=t;}}}return h;}

/* 畫面上的地形：一圈一圈往外變粗的網格，跟著鏡頭走 */
const TV=`#include <common>
#include <shadowmap_pars_vertex>
${HGL}
uniform vec2 uC;uniform float uS,uN;varying vec3 vW;
void main(){vec2 p=uC+position.xz*uS;float hs=uN*.5*uS;vec2 dd=abs(p-uCam.xz)/hs;float k=clamp((max(dd.x,dd.y)-.68)/.26,0.,1.);vec2 q=position.xz;vec2 od=mod(q,2.);p-=od*uS*k;
 float h=hAt(p);float d=distance(p,uCam.xz);h+=micro(p)*(1.-smoothstep(14.,24.,d));
 vec4 worldPosition=vec4(p.x,h,p.y,1.);vW=worldPosition.xyz;vec3 transformedNormal=vec3(0.,1.,0.);
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*worldPosition;
 #endif
 gl_Position=projectionMatrix*viewMatrix*worldPosition;}`;
const TF=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D tN,tFN,tA,tFA,tK,tS;uniform vec4 uG,uFg,uIn;uniform vec3 uCam,uSunC,uSky,uC0,uC1,uC2,uLp,uLd;uniform float uLi,uDark;varying vec3 vW;
${SKY}
${HAZE}
vec3 nrm(vec3 t){return t*2.-1.;}
void main(){vec2 p=vW.xz;if(uIn.z>0.&&all(lessThan(abs(p-uIn.xy),vec2(uIn.z))))discard;
 vec3 v=vW-uCam;float d=length(v);
 vec2 u=p/(uG.x*uG.y)+.5,uf=p/(uFg.x*uFg.y)+.5;float in1=step(max(abs(p.x),abs(p.y)),uG.z-uG.y*2.);
 vec4 n4=mix(texture2D(tFN,uf),texture2D(tN,u),in1);float a=mix(texture2D(tFA,uf).r,texture2D(tA,u).r,in1);
 vec2 nx=n4.xy*2.-1.;vec3 N=vec3(nx.x,sqrt(max(.02,1.-dot(nx,nx))),nx.y);float st=smoothstep(.13,.34,1.-N.y);
 float f1=1.-smoothstep(12.,60.,d),f2=1.-smoothstep(60.,420.,d),f3=1.-smoothstep(500.,2600.,d);
 float sand=uDark>0.?1.-smoothstep(.28,.5,a):.55*(1.-smoothstep(.2,.75,a));
 /* 衛星照片一格 1～2 公尺，更近的紋理是補上去的 */
 vec3 s1=texture2D(tS,p*.23).xyz,s2=texture2D(tS,p.yx*.041+.3).xyz,k1=texture2D(tK,p*.11).xyz,k2=texture2D(tK,p*.017+.17).xyz,g1=texture2D(tK,p*.9).xyz;
 vec2 dn=nrm(s1).xy*mix(.18,.5,sand)*f1+nrm(s2).xy*mix(.12,.42,sand)*f2+nrm(k1).xy*(1.-sand)*.3*f1*(1.-st)+nrm(k2).xy*(1.-sand)*.13*f2+nrm(g1).xy*.16*(1.-smoothstep(3.,16.,d));
 float ao=1.+((s1.z-.5)*.35*f1+(k2.z-.5)*.1*f2+(g1.z-.5)*.3*(1.-smoothstep(3.,16.,d)))*(1.-st);
 vec3 T1=vec3(1.,-N.x/N.y,0.),T2=vec3(0.,-N.z/N.y,1.);N=normalize(N-(T1*dn.x+T2*dn.y)*.8);
 /* 陡坡：從側面貼岩石，才不會被拉長 */
 vec3 c1=texture2D(tK,vec2(p.x+p.y*.3,vW.y)*.07).xyz,c2=texture2D(tK,vec2(p.y-p.x*.3,vW.y)*.07).xyz,c3=texture2D(tK,vec2(p.x-p.y,vW.y*1.4)*.013).xyz;vec3 c=mix(c1,c2,step(abs(N.z),abs(N.x)));
 vec2 cn=nrm(c).xy*.7*f2+nrm(c3).xy*.5*f3;N=normalize(N+vec3(cn.x,cn.y,-cn.x)*st*(1.-sand*.8));ao*=mix(1.,.55+.75*c.z,st*f2*(1.-sand*.8));
 /* 顏色：亮度是真的衛星照片，色彩是照火星地面的樣子上色（衛星拍的是黑白） */
 if(uDark>0.)a=mix(a*.35,a,smoothstep(.3,.6,a));float t=clamp(a+(s2.z-.5)*.1*f2+(k2.z-.5)*.05*f2,0.,1.);vec3 col=t<.5?mix(uC0,uC1,t*2.):mix(uC1,uC2,t*2.-1.);
 col*=mix(1.,.86+.2*sin(vW.y*.55+c3.z*4.),st*f3*(1.-sand));
 float sh=n4.b;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
 DirectionalLightShadow L=directionalLightShadows[0];vec4 sc=vDirectionalShadowCoord[0];if(d<70.)sh*=getShadow(directionalShadowMap[0],L.shadowMapSize,L.shadowBias,L.shadowRadius,sc);
 #endif
 float nl=max(dot(N,uSun),0.);vec3 lg=uSunC*pow(nl,.85)*sh+uSky*(.55+.45*N.y)*n4.a;
 vec3 lv=vW-uLp;float ld=length(lv);float cone=smoothstep(.72,.95,dot(lv/ld,uLd));lg+=vec3(1.,.93,.8)*uLi*cone*max(dot(N,-lv/ld),0.12)*26./(8.+ld*ld*.35);
 gl_FragColor=vec4(haze(col*lg*ao,v),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function makeTerrain(scene,N){const grp=new T.Group(),R=[];
  const geo=hole=>{const h=N/2,P=[],I=[],q=hole?N/4-2:0;for(let z=-h;z<=h;z++)for(let x=-h;x<=h;x++)P.push(x,0,z);const w=N+1;for(let z=0;z<N;z++)for(let x=0;x<N;x++){const X=x-h,Z=z-h;if(q&&X>=-q&&X<q&&Z>=-q&&Z<q)continue;const a=z*w+x;I.push(a,a+w,a+1,a+1,a+w,a+w+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);return g;};
  const g0=geo(false),g1=geo(true),LV=Math.ceil(Math.log2(14000/(N*.25)))+1;
  for(let l=0;l<LV;l++){const own={uC:{value:new T.Vector2()},uS:{value:.5*2**l},uN:{value:N},uIn:{value:new T.Vector4()}};const m=new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...U,...own},vertexShader:TV,fragmentShader:TF,lights:true});
    const o=new T.Mesh(l?g1:g0,m);o.frustumCulled=false;o.receiveShadow=true;grp.add(o);R.push(own);}
  scene.add(grp);
  return{grp,put(cam){U.uCam.value.copy(cam);for(let l=0;l<LV;l++){const s=.5*2**l,o=R[l],x=Math.round(cam.x/(2*s))*2*s,z=Math.round(cam.z/(2*s))*2*s;o.uC.value.set(x,z);if(l){const p=R[l-1];o.uIn.value.set(p.uC.value.x,p.uC.value.y,(N/2-.35)*p.uS.value,0);}}},
    kill(){scene.remove(grp);g0.dispose();g1.dispose();grp.children.forEach(o=>o.material.dispose());}};}
/* 一般材質也套上同一層灰塵空氣 */
function hazy(m,rock){m.onBeforeCompile=s=>{if(rock){s.uniforms.tK=U.tK;}for(const k of['uSun','uHor','uZen','uGlow','uDen','uCam','uC1'])s.uniforms[k]=U[k];
    s.vertexShader='varying vec3 vWh;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wh=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwh=instanceMatrix*wh;\n#endif\nvWh=(modelMatrix*wh).xyz;');
    s.fragmentShader=`varying vec3 vWh;uniform vec3 uCam,uC1;\n${SKY}\n${HAZE}\n`+(rock?'uniform sampler2D tK;\n':'')+s.fragmentShader.replace('#include <normal_fragment_maps>',rock?`{vec3 wn=inverseTransformDirection(normal,viewMatrix),w=pow(abs(wn),vec3(4.));w/=w.x+w.y+w.z;vec3 q=vWh*.9,a=texture2D(tK,q.zy).xyz,b=texture2D(tK,q.xz).xyz,c=texture2D(tK,q.xy).xyz;wn+=(vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z)*1.7;normal=normalize((viewMatrix*vec4(wn,0.)).xyz);diffuseColor.rgb*=.5+.95*(a.z*w.x+b.z*w.y+c.z*w.z);diffuseColor.rgb=mix(diffuseColor.rgb,uC1*.9,smoothstep(.45,.95,wn.y)*.55);}`:'#include <normal_fragment_maps>').replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=haze(gl_FragColor.rgb,vWh-uCam);');};return m;}
/* 附近的石頭 */
function makeRocks(scene,max){const geos=[0,1,2].map(k=>{const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const w=Math.sin(v.x*3.1+k*2)*Math.sin(v.y*2.7+k)*Math.sin(v.z*3.3+k*3);let r=1+w*.22;const c=[.72,.8,.66][k];
      for(const[a,b,e]of[[.6,.5,.62],[-.8,.3,.5],[.1,.9,-.4],[-.3,.6,-.74],[.9,-.1,-.4]]){const l=Math.hypot(a,b,e),d=(v.x*a+v.y*b+v.z*e)/l;if(d*r>c)r=c/d;}v.multiplyScalar(r);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();/* 平面和圓角各一半，邊緣才不會像紙摺的 */const q=g.attributes.normal,M=new Map(),K=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join();for(let i=0;i<p.count;i++){const a=M.get(K(i))||[0,0,0];a[0]+=q.getX(i);a[1]+=q.getY(i);a[2]+=q.getZ(i);M.set(K(i),a);}const N=[];for(let i=0;i<p.count;i++){const a=M.get(K(i)),l=Math.hypot(...a);v.set(q.getX(i)*.35+a[0]/l,q.getY(i)*.35+a[1]/l,q.getZ(i)*.35+a[2]/l).normalize();N.push(v.x,v.y,v.z);}g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return g;});
  const m=hazy(new T.MeshStandardMaterial({roughness:.95,color:'#ffffff'}),true),I=geos.map(g=>{const o=new T.InstancedMesh(g,m,max);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3);scene.add(o);return o;});
  const d=new T.Object3D(),c=new T.Color(),c2=new T.Color();let last='';
  return{I,put(p,R){const i0=Math.floor(p.x/CS),j0=Math.floor(p.z/CS),k=i0+','+j0+','+G.S.id+R;if(k===last)return;last=k;const n=[0,0,0],q=Math.ceil(R/CS);
      for(let i=i0-q;i<=i0+q;i++)for(let j=j0-q;j<=j0+q;j++){const e=Math.hypot(i-i0,j-j0)*CS;if(e>R)continue;for(const s of cell(i,j)){if(s.r<e*.0032||n[s.k]>=max)continue;const x=n[s.k]++;d.position.set(s.x,s.y+s.r*s.f*.12,s.z);d.rotation.set(0,s.a,0);d.scale.set(s.r*1.05,s.r*s.f*.82,s.r*.95);d.updateMatrix();I[s.k].setMatrixAt(x,d.matrix);
          c.copy(U.uC0.value).lerp(U.uC1.value,.25+s.c*.75);if(s.c>.75)c.lerp(c2.set('#6a625e'),.55);const l=.5+.5*lit(s.x,s.z,s.y+.2);c.multiplyScalar(l*(.8+s.c*.35));I[s.k].setColorAt(x,c);}}
      I.forEach((o,k)=>{o.count=n[k];o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;});},reset(){last='';}};}
function makeSky(scene){const m=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 vD;uniform vec3 uSunC;${SKY}
  void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);c+=vec3(1.,.97,.92)*smoothstep(.99995,.99998,dot(d,uSun))*8.;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});const o=new T.Mesh(new T.SphereGeometry(10,32,24),m);o.frustumCulled=false;o.renderOrder=-1;scene.add(o);return o;}
