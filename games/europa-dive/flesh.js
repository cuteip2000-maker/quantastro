/* 有血有肉的生物：先用「揉黏土」的方式把橢圓、圓管融成一整塊（距離場），再鋪成網格。
   part 是一塊黏土 {d(x,y,z) 到表面的距離, col 顏色, k 和別塊融合的程度}。
   flesh() 的選項：paint 逐點上色、disp 皺摺、rough 皮膚紋路的強弱。 */
const ell=(x,y,z,a,b,c,col,k=.2)=>({col,k,b:[x-a,y-b,z-c,x+a,y+b,z+c],d(X,Y,Z){const p=(X-x)/a,q=(Y-y)/b,r=(Z-z)/c,l=Math.hypot(p,q,r),m=Math.hypot(p/a,q/b,r/c);return m<1e-6?-Math.min(a,b,c):l*(l-1)/m;}});
const rod=(a,b,r0,r1,col,k=.12)=>({col,k,b:[0,1,2].map(i=>Math.min(a[i]-r0,b[i]-r1)).concat([0,1,2].map(i=>Math.max(a[i]+r0,b[i]+r1))),d(X,Y,Z){const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],t=cl(((X-a[0])*u+(Y-a[1])*v+(Z-a[2])*w)/(u*u+v*v+w*w),0,1);return Math.hypot(X-a[0]-u*t,Y-a[1]-v*t,Z-a[2]-w*t)-(r0+(r1-r0)*t);}});
const field=(parts,disp)=>(x,y,z)=>{let d=9;for(const p of parts){const e=p.d(x,y,z),h=Math.max(p.k-Math.abs(d-e),0)/p.k;d=Math.min(d,e)-h*h*p.k*.25;}return disp?d-disp(x,y,z):d;};
/* 距離場 → 網格（surface nets）：每個跨過表面的格子放一個點，再把相鄰的點連起來 */
function flesh(parts,o={}){const s=o.cell||.085,f=field(parts,o.disp),lo=[9,9,9],hi=[-9,-9,-9];for(const p of parts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p.b[i]);hi[i]=Math.max(hi[i],p.b[i+3]);}
  for(let i=0;i<3;i++){lo[i]-=s*2.5;hi[i]+=s*2.5;}const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1),[nx,ny,nz]=n,V=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;){const v=f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);for(let q=Math.max(1,Math.floor(Math.abs(v)*.5/s));q-->0&&i<nx;)V[id(i++,j,k)]=v;}
  const vi=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,x=0,y=0,z=0,neg=0;const v=[];for(let q=0;q<8;q++){const w=V[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(w);if(w<0)neg++;}if(!neg||neg===8)continue;
    for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)&&(v[a]<0)!==(v[a|b]<0)){const t=v[a]/(v[a]-v[a|b]);x+=(a&1)+(b===1?t:0);y+=(a>>1&1)+(b===2?t:0);z+=(a>>2)+(b===4?t:0);c++;}
    vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/c)*s,lo[1]+(j+y/c)*s,lo[2]+(k+z/c)*s);}
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[id(i,j,k)]<0;for(const[e,u,w]of[[[1,0,0],[0,1,0],[0,0,1]],[[0,1,0],[0,0,1],[1,0,0]],[[0,0,1],[1,0,0],[0,1,0]]]){const b=V[id(i+e[0],j+e[1],k+e[2])]<0;if(a===b)continue;const A=vi[id(i,j,k)],B=vi[id(i-u[0],j-u[1],k-u[2])],C=vi[id(i-u[0]-w[0],j-u[1]-w[1],k-u[2]-w[2])],D=vi[id(i-w[0],j-w[1],k-w[2])];if(a)I.push(A,B,C,A,C,D);else I.push(A,C,B,A,D,C);}}
  const N=[],C=[],F=[],cc=parts.map(p=>new T.Color(p.col)),c=new T.Color(),e=.03,m=P.length;
  for(let q=0;q<m;q+=3){const x=P[q],y=P[q+1],z=P[q+2],nr=new T.Vector3(f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)).normalize();N.push(nr.x,nr.y,nr.z);
    let t=0,r=0,g=0,b=0;parts.forEach((p,i)=>{const w=Math.exp(-Math.max(0,p.d(x,y,z))/(p.k*.28));t+=w;r+=cc[i].r*w;g+=cc[i].g*w;b+=cc[i].b*w;});c.setRGB(r/t,g/t,b/t);if(o.paint)o.paint(c,x,y,z,nr);
    /* 縫隙和底下比較暗 */
    let ao=0;for(const h of[.12,.3,.6])ao+=Math.max(0,h-f(x+nr.x*h,y+nr.y*h,z+nr.z*h))/h;ao=1-cl(ao/3,0,1)*.62;C.push(c.r*ao,c.g*ao,c.b*ao);F.push(o.rough?o.rough(x,y,z,nr):1);}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(C,3));G.setAttribute('rough',new T.Float32BufferAttribute(F,1));G.setIndex(I);G.f=f;return G;}
/* 從正面（+z）或上面（+y）往下找，回傳皮膚表面上的點，用來放嘴巴、斑點 */
const onSkin=(f,x,y,z,ax='z')=>{let t=0;for(let i=0;i<60;i++){const d=ax==='z'?f(x,y,z-t):f(x,y-t,z);if(d<.004)break;t+=d*.8;}return ax==='z'?[x,y,z-t]:[x,y-t,z];};

/* 皮膚材質：紋路貼圖有凹凸；spots 是從皮膚裡透出來的光斑 [x,y,z,半徑]；邊緣有一點透光 */
const skinT={};function skinMat(k,o){const tx=skinT[k]||(skinT[k]=(()=>{const t=typeof TEX[k]==='function'?TEX[k]():new T.TextureLoader().load(TEX[k]);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;})()),sp=(o.spots||[]).map(s=>new T.Vector4(...s)),n=sp.length;
  const m=new T.MeshPhongMaterial({vertexColors:true,shininess:o.shine||34,specular:o.spec||'#4a4038',flatShading:!!o.flat});m.customProgramCacheKey=()=>'skin'+[n,o.lo,o.hi,o.flat,o.uv];
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tS:{value:tx},sc:{value:o.scale||.6},bp:{value:o.bump??.05},rim:{value:new T.Color(o.rim||'#ff9a6a')},gA:{value:new T.Color(o.glow||'#ffe27a')},gB:{value:new T.Color(o.glow2||'#ff8a1e')}});if(n)s.uniforms.sp={value:sp};
   s.vertexShader='attribute float rough;varying float vR;varying vec3 vO,vM;'+(o.uv?'varying vec2 vU;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vM=normal;vR=rough;'+(o.uv?'vU=uv;':''));
   s.fragmentShader=`uniform sampler2D tS;uniform float sc,bp;uniform vec3 rim,gA,gB;varying float vR;varying vec3 vO,vM;${o.uv?'varying vec2 vU;':''}${n?`uniform vec4 sp[${n}];`:''}
float skH(){${o.uv?'return texture2D(tS,vU).r;':''}vec3 w=pow(abs(normalize(vM)),vec3(5.));w/=w.x+w.y+w.z;return texture2D(tS,vO.zy*sc).r*w.x+texture2D(tS,vO.xz*sc).r*w.y+texture2D(tS,vO.xy*sc).r*w.z;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float hh=skH(),gl=0.,hot=0.;${n?`for(int i=0;i<${n};i++){float q=distance(vO,sp[i].xyz)/sp[i].w;q+=(hh-.7)*.16;gl=max(gl,1.-smoothstep(.72,1.02,q));hot=max(hot,1.-smoothstep(.0,.85,q));float ha=1.-smoothstep(.9,1.9,q);diffuseColor.rgb+=gB*ha*ha*.16;}`:''}
diffuseColor.rgb*=mix(1.,${(o.lo??.62).toFixed(2)}+${(o.hi??.46).toFixed(2)}*hh,vR);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);float hx=dFdx(hh)*bp*vR,hy=dFdy(hh)*bp*vR;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal+sign(dt)*(hx*r1+hy*r2));}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=rim*fr*.22;totalEmissiveRadiance+=mix(gB,gA,hot)*gl*(.85+.25*hot);diffuseColor.rgb*=1.-gl*.85;}`);};return m;}

/* 眼睛：虹膜有放射紋、外圈深、上緣有陰影、兩個反光點。p 是裝眼睛的群組，lid 是眼皮顏色 */
const irisT={};function irisTex(col){return irisT[col]||(irisT[col]=canvasTex(256,256,(c,w)=>{c.fillStyle='#fffaf2';c.fillRect(0,0,w,w);const g0=c.createRadialGradient(128,128,60,128,128,128);g0.addColorStop(0,'#fffdf8');g0.addColorStop(1,'#d9c6bd');c.fillStyle=g0;c.fillRect(0,0,w,w);
  const k=new T.Color(col),hx=(a,l)=>'#'+k.clone().lerp(new T.Color(l>0?'#ffffff':'#04101a'),a).getHexString();let g=c.createRadialGradient(128,140,10,128,128,64);g.addColorStop(0,hx(.42,1));g.addColorStop(.6,col);g.addColorStop(.9,hx(.5,-1));g.addColorStop(1,hx(.8,-1));c.fillStyle=g;c.beginPath();c.arc(128,128,64,0,7);c.fill();
  const r=rng(9);c.lineWidth=1.6;for(let i=0;i<110;i++){const a=i/110*6.283+r()*.05,q=36+r()*10,e=50+r()*10;c.strokeStyle=r()<.55?hx(.5,1)+'99':hx(.55,-1)+'88';c.beginPath();c.moveTo(128+Math.cos(a)*q,128+Math.sin(a)*q);c.lineTo(128+Math.cos(a+.03)*e,128+Math.sin(a+.03)*e);c.stroke();}
  c.fillStyle='#0b0a12';c.beginPath();c.arc(128,128,35,0,7);c.fill();c.fillStyle='#ffffff';c.beginPath();c.ellipse(106,104,14,12,-.5,0,7);c.fill();c.globalAlpha=.75;c.beginPath();c.arc(152,152,6,0,7);c.fill();c.globalAlpha=1;}));}
const EYEG=(()=>{const g=new T.SphereGeometry(1,28,20),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const z=p.getZ(i),k=Math.max(-.2,z)<=0?1:Math.acos(Math.min(1,z))/1.5708,l=Math.hypot(p.getX(i),p.getY(i))||1;u.setXY(i,.5+p.getX(i)/l*Math.min(1,k)*.49,.5+p.getY(i)/l*Math.min(1,k)*.49);}return g;})(),LIDG=new T.SphereGeometry(1,24,8,0,6.2832,0,1.5708);
function bigEye(p,x,y,z,r,col,lidMat,yaw=0,open=.5){const e=new T.Group(),b=new T.Mesh(EYEG,new T.MeshPhongMaterial({map:irisTex(col),shininess:160,specular:'#aaaaaa',emissive:'#ffffff',emissiveMap:irisTex(col),emissiveIntensity:.16})),l=new T.Mesh(LIDG,lidMat);e.position.set(x,y,z);e.rotation.y=yaw;b.scale.setScalar(r);l.scale.setScalar(r*1.09);l.rotation.x=-open;e.add(b,l);p.add(e);return{e,l,open};}
/* 眨眼：lids 是 bigEye 回傳的清單 */
function blink(lids,t,s){const q=(t+s*7)%4.3,k=q<.18?Math.sin(q/.18*Math.PI):0;for(const i of lids)i.l.rotation.x=-i.open+k*(i.open+1.15);}

/* 直的細毛紋路，程式產生 */
TEX.hair=()=>canvasTex(256,256,(c,w)=>{c.fillStyle='#8c8c8c';c.fillRect(0,0,w,w);const r=rng(4);for(let i=0;i<1500;i++){const x=r()*w,y=r()*w,l=40+r()*70,b=(r()-.5)*9,v=r()<.5?255:50;c.strokeStyle=`rgba(${v},${v},${v},${.12+r()*.22})`;c.lineWidth=.8+r()*1.6;for(const dx of[-w,0,w])for(const dy of[-w,0]){c.beginPath();c.moveTo(x+dx,y+dy);c.quadraticCurveTo(x+dx+b,y+dy+l/2,x+dx,y+dy+l);c.stroke();}}},true);
/* 給一般幾何加上皮膚紋路的強弱 */
const skinned=(g,r=1)=>{g.setAttribute('rough',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(r),1));return g;};
/* 絨毛：同一個形狀往外疊 n 層，越外層留下的毛越少，邊緣看起來就毛茸茸的 */
function fuzz(g,n,len){g=g.index?g.toNonIndexed():g;const o=new T.BufferGeometry(),m=g.attributes.position.count,rep=(k,s)=>{const a=g.attributes[k].array,b=new Float32Array(a.length*n);for(let i=0;i<n;i++)b.set(a,i*a.length);o.setAttribute(k,new T.BufferAttribute(b,s));},h=new Float32Array(m*n);for(const k of['position','normal','color'])rep(k,3);for(let i=0;i<n;i++)h.fill((i+1)/n,i*m,(i+1)*m);o.setAttribute('sh',new T.BufferAttribute(h,1));o.userData.len=len;return o;}
function fuzzMat(len,dens,o={}){const m=new T.MeshLambertMaterial({vertexColors:true,emissive:o.emissive||'#000000',emissiveIntensity:o.ei||.4});m.customProgramCacheKey=()=>'fuzz';m.onBeforeCompile=s=>{Object.assign(s.uniforms,{len:{value:len},dens:{value:dens}});
  s.vertexShader='attribute float sh;uniform float len;varying float vS;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vS=sh;transformed+=normal*len*sh;transformed.y-=len*.5*sh*sh;');
  s.fragmentShader='uniform float dens;varying float vS;varying vec3 vO;float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 q=vO*dens;if(hs(floor(q))<vS*.92+.08||length(fract(q)-.5)>.78-.3*vS)discard;diffuseColor.rgb*=.86+.3*vS;}');};return m;}
