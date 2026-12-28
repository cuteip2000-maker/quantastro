/* 賽道和風景。W 是現在這條賽道。
   車子的位置用「沿著賽道走了幾公尺 s、偏右幾公尺 lat」來算，所以圈數、名次、路面高度都從這裡來。 */
const HW=8,LIM=11.4,DS=2,RAMP={L:26,H:3.6};
const LOOK={
 earth:{sky:['#2f86d8','#7cc4f0','#d8f1fb'],stars:0,sun:[.45,.62,-.5],sunC:'#fffbe8',sunS:.05,li:2.5,light:'#fff3d8',hemi:['#e4f4ff','#7aa36a',1.7],fog:['#cdeaf7',160,620],ground:['#79b957','#9ccf69','#5b9a4c'],road:'#6d7480',edge:'#ffffff',curb:['#e9443c','#ffffff'],rail:['#ffffff','#e9443c'],line:'#ffd23f',amp:20},
 moon:{sky:['#05060f','#080a16','#0c0f1e'],stars:1,sun:[-.62,.42,-.55],sunC:'#ffffff',sunS:.028,li:3.3,light:'#fffaf0',hemi:['#aab6d8','#50525e',.75],fog:null,ground:['#9b9ba1','#bdbcc0','#77787f'],road:'#5d6170',edge:'#69e6ff',curb:['#27a8d8','#eef6ff'],rail:['#eef2f8','#2b7fd0'],line:'#69e6ff',amp:26},
 mars:{sky:['#a8785a','#d9a274','#f0c696'],stars:0,sun:[.6,.36,.55],sunC:'#eaf4ff',sunS:.026,li:2.5,light:'#ffe6c8',hemi:['#ffd9b4','#8a4a34',1.45],fog:['#e9bd8f',110,560],ground:['#b9603a','#d98a55','#8d4430'],road:'#6b4a48',edge:'#ffe2a0',curb:['#f58a22','#fff2dc'],rail:['#fff2dc','#f58a22'],line:'#ffd27a',amp:42},
 europa:{sky:['#04060f','#070b18','#0d1526'],stars:1,sun:[.52,.5,-.45],sunC:'#ffffff',sunS:.012,li:2.7,light:'#eef6ff',hemi:['#a9c8f0','#5b7290',.95],fog:null,ground:['#bcd6e6','#e6f3fa','#a9705c'],road:'#4c7ea6',edge:'#b9f6ff',curb:['#8c6bff','#ffffff'],rail:['#ffffff','#8c6bff'],line:'#b9f6ff',amp:22}};

let R3,scene,cam,sunL,hemi,skyM,W=null,rockTex;
function initView(cv){
  R3=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();cam=new T.PerspectiveCamera(62,1,.2,1700);
  hemi=new T.HemisphereLight('#fff','#888',1.5);sunL=new T.DirectionalLight('#fff',2);sunL.castShadow=true;sunL.shadow.mapSize.set(1536,1536);Object.assign(sunL.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:5,far:190});sunL.shadow.bias=-.0008;sunL.shadow.normalBias=.08;scene.add(hemi,sunL,sunL.target);
  rockTex=new T.TextureLoader().load(TEX.rock);rockTex.colorSpace=T.SRGBColorSpace;rockTex.wrapS=rockTex.wrapT=T.RepeatWrapping;rockTex.anisotropy=8;
  const col=()=>({value:new T.Color()});
  skyM=new T.Mesh(new T.SphereGeometry(1500,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:col(),b:col(),c:col(),sc:col(),s:{value:new T.Vector3()},sz:{value:.1},st:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 a,b,c,s,sc;uniform float sz,st;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 q=mix(c,b,smoothstep(0.,.25,y));q=mix(q,a,smoothstep(.15,.8,y));
 for(int i=0;i<2;i++){float k=i==0?90.:170.;vec3 g=floor(n*k);float r=h(g+float(i)*7.);vec3 f=fract(n*k)-.5;q+=step(i==0?.996:.99,r)*smoothstep(.34,.0,length(f))*st*mix(vec3(.7,.85,1.),vec3(1.,.9,.75),fract(r*917.));}
 float e=acos(clamp(dot(n,s),-1.,1.));q+=sc*exp(-e*(st>.5?14.:4.))*.45;q=mix(q,sc,1.-smoothstep(sz,sz*1.1+.003,e));
 gl_FragColor=vec4(q,1.);
 #include <colorspace_fragment>
}`}));skyM.renderOrder=-5;skyM.frustumCulled=false;scene.add(skyM);}

/* 中心線：每 2 公尺一個取樣點，存位置、方向、彎度、傾斜 */
function centre(def){
  const cv=new T.CatmullRomCurve3(def.pts.map(p=>new T.Vector3(...[p[0],p[2],p[1]])),true,'centripetal');cv.arcLengthDivisions=1600;
  const len=cv.getLength(),n=Math.round(len/DS),L=n*DS,o={n,L,X:[],Y:[],Z:[],TX:[],TZ:[],K:[],B:[]};
  for(let i=0;i<n;i++){const p=cv.getPointAt(i/n);o.X.push(p.x);o.Y.push(p.y);o.Z.push(p.z);}
  const sm=(a,r)=>a.map((_,i)=>{let s=0,w=0;for(let k=-r;k<=r;k++){const q=r+1-Math.abs(k);s+=a[mod(i+k,n)]*q;w+=q;}return s/w;});o.Y=sm(o.Y,8);
  for(let i=0;i<n;i++){const a=mod(i-1,n),b=(i+1)%n,x=o.X[b]-o.X[a],z=o.Z[b]-o.Z[a],l=Math.hypot(x,z);o.TX.push(x/l);o.TZ.push(z/l);}
  /* 正的是右彎 */
  for(let i=0;i<n;i++){const a=mod(i-2,n),b=(i+2)%n;o.K.push(((o.TX[b]-o.TX[a])*-o.TZ[i]+(o.TZ[b]-o.TZ[a])*o.TX[i])/(4*DS));}
  o.K=sm(o.K,4);o.B=sm(o.K,6).map(k=>cl(k*7,-.2,.2));return o;}

function near(w,x,z){let b=0,d=1e9;for(let i=0;i<w.n;i++){const q=(w.X[i]-x)**2+(w.Z[i]-z)**2;if(q<d){d=q;b=i;}}return[b,Math.sqrt(d)];}
/* 世界座標 → [s, lat]，從上一格的位置附近開始找 */
function project(x,z,s){const w=W;let i=Math.floor(mod(s,w.L)/DS)%w.n;const f=i=>(x-w.X[i])*w.TX[i]+(z-w.Z[i])*w.TZ[i];
  let a=f(i),b;for(let k=0;k<60;k++){if(a<0){i=mod(i-1,w.n);a=f(i);if(a>=0){b=f((i+1)%w.n);break;}continue;}const j=(i+1)%w.n;b=f(j);if(b<=0)break;i=j;a=b;}
  const t=cl(a/(a-b||1),0,1),j=(i+1)%w.n,nx=-lerp(w.TZ[i],w.TZ[j],t),nz=lerp(w.TX[i],w.TX[j],t);
  return[(i+t)*DS,(x-lerp(w.X[i],w.X[j],t))*nx+(z-lerp(w.Z[i],w.Z[j],t))*nz];}
/* 沿線的內插：位置、方向、彎度 */
const P0={};function along(s,o=P0,w=W){const u=mod(s,w.L)/DS,i=Math.floor(u)%w.n,j=(i+1)%w.n,t=u-Math.floor(u);for(const k of['X','Y','Z','TX','TZ','K','B'])o[k]=lerp(w[k][i],w[k][j],t);return o;}
const ahead=(a,b,L)=>mod(b-a+L/2,L)-L/2;
function rampAt(s,w=W){for(const r of w.ramps){const d=ahead(r.lip-RAMP.L,s,w.L);if(d>=0&&d<RAMP.L)return RAMP.H*Math.pow(d/RAMP.L,1.7);}return 0;}
function inGap(s,w=W){for(const r of w.ramps){const d=ahead(r.lip,s,w.L);if(d>=0&&d<r.gap)return r;}return null;}
const G0={};function ground(s,lat){if(inGap(s))return -999;const p=along(s,G0),a=Math.abs(lat);return p.Y-p.B*lat+rampAt(s)+(a>HW?Math.sin(s*1.9)*Math.sin(lat*2.1)*.09:0);}
function world(s,lat,o){const p=along(s,o||P0);return[p.X-p.TZ*lat,p.Z+p.TX*lat];}

/* 一條沿著賽道的帶子。cols 是 [偏右, 高度, 貼圖 u]，會照路面傾斜；跳台和斷崖的地方切開 */
function ribbon(w,cols,vlen=16,rail){const P=[],U=[],I=[],cut=[0,w.L];for(const r of w.ramps){cut.push(r.lip);if(r.gap)cut.push(r.lip+r.gap);}
  cut.sort((a,b)=>a-b);const q={};
  for(let c=0;c<cut.length-1;c++){const a=cut[c],b=cut[c+1];if(b-a<.01||inGap((a+b)/2,w))continue;const n=Math.ceil((b-a)/DS),base=P.length/3;
    for(let i=0;i<=n;i++){const s=lerp(a,b,i/n),e=i===n?s-.001:s+(i?0:.001);along(e,q,w);const rh=rampAt(e,w);for(const[l,y,u,down]of cols){P.push(q.X-q.TZ*l,q.Y-q.B*l+rh*(down?0:1)+y,q.Z+q.TX*l);U.push(u,s/vlen);}}
    const m=cols.length;for(let i=0;i<n;i++)for(let k=0;k<m-1;k++){if(rail&&k%2)continue;const v=base+i*m+k;I.push(v,v+m,v+1,v+1,v+m,v+m+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}

const GROUND=new T.MeshLambertMaterial({vertexColors:true});
GROUND.onBeforeCompile=s=>{s.uniforms.tR={value:rockTex};s.vertexShader='varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;');
  s.fragmentShader='uniform sampler2D tR;varying vec3 vP,vN;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 w=pow(abs(normalize(vN)),vec3(4.));w/=w.x+w.y+w.z;vec3 k=texture2D(tR,vP.zy*.03).rgb*w.x+texture2D(tR,vP.xz*.03).rgb*w.y+texture2D(tR,vP.xy*.03).rgb*w.z;diffuseColor.rgb*=k*2.05;');};

function many(g,geo,list,mat=CLAY,shadow=true){if(!list.length)return;const im=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();list.forEach(([x,y,z,s,r=0,sy=s],i)=>{o.position.set(x,y,z);o.rotation.set(0,r,0);o.scale.set(s,sy,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;g.add(im);return im;}

const PROP={
 rock:c=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.16*Math.sin(x*5+1)*Math.cos(z*4)+.1*Math.sin(y*7+x*3);p.setXYZ(i,x*k*1.2,Math.max(-.4,y*k*.85),z*k);}g.computeVertexNormals();return[[g,c]];},
 tree:()=>[[cyl(.22,.32,2,8),'#8a5a34',at(0,1,0)],[LOWB,'#4ea33f',at(0,3.3,0,1.7,1.6,1.7)],[LOWB,'#67bb4c',at(.7,4.3,.3,1.15)],[LOWB,'#3f8d38',at(-.8,3.9,-.3,1.1)]],
 pine:()=>[[cyl(.2,.3,1.4,8),'#7a4d2c',at(0,.7,0)],[cone(1.8,2.6,10),'#2f8a4e',at(0,2.4,0)],[cone(1.4,2.2,10),'#3a9c57',at(0,3.8,0)],[cone(.95,1.8,10),'#4bb068',at(0,5.1,0)]],
 mesa:()=>{const g=new T.CylinderGeometry(1,1.45,1,14,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.13*Math.sin(a*5+1)+.07*Math.sin(a*9)+.05*Math.sin(y*28);p.setXYZ(i,p.getX(i)*k,y,p.getZ(i)*k);}g.computeVertexNormals();return[[g,'#b9603a',at(0,.42,0)],[cyl(1.02,1.04,.1,14),'#e09a62',at(0,.9,0)],[cyl(1.16,1.2,.1,14),'#8d4430',at(0,.45,0)]];},
 ice:()=>[[new T.ConeGeometry(1,5,6),'#d4efff',at(0,2,0,1,1,1,.12,0,.1)],[new T.ConeGeometry(.7,3.2,5),'#9fd4f2',at(1,1.2,.3,1,1,1,-.1,0,-.35)],[new T.ConeGeometry(.6,2.4,5),'#ffffff',at(-.9,.9,.2,1,1,1,.2,0,.4)]],
 dome:()=>[[dome(3),'#e9f1f8',at(0,.5,0)],[cyl(3.3,3.5,.8,26),'#33434f',at(0,.4,0)],[tor(3.02,.14,6.2832,8,32),'#f58a22',at(0,.9,0,1,1,1,1.5708)],[rbox(1.8,2,1.6,.2),'#c9d4de',at(0,1.1,3)],[rbox(1,1.4,.2,.08),'#2d7fd0',at(0,1,3.82)],...[0,1,2,3].map(i=>[ball,'#5cc7f0',at(Math.sin(i*1.2+.9)*2.65,2,Math.cos(i*1.2+.9)*2.65,.45,.45,.45)])],
 dish:()=>[[cyl(.2,.35,3.4,10),'#a9afb8',at(0,1.7,0)],[lathe([[.001,.1],[1.1,.3],[2,1],[2.05,.92],[1.1,.16],[.001,0]],24),'#f6ecdc',at(0,3.4,0,1,1,1,.8)],[cyl(.05,.05,1.6,6),'#f58a22',at(0,4.1,.75,1,1,1,.8)]],
 lander:()=>[[cyl(1.9,1.9,1.2,8),'#d9a83a',at(0,2,0)],[rbox(2.4,2,2.2,.4),'#dfe4ea',at(0,3.5,0)],[cone(.9,1,14),'#33434f',at(0,1,0)],...[0,1,2,3].flatMap(i=>[[cyl(.08,.08,2.7,6),'#a9afb8',mul(ry(i*1.5708+.785),at(1.9,1.1,0,1,1,1,0,0,.62))],[cyl(.5,.5,.12,12),'#d9a83a',mul(ry(i*1.5708+.785),at(2.7,.1,0))]]),[ball,'#3b4468',at(0,3.7,1.1,.55,.4,.15)]],
 lamp:()=>[[cyl(.09,.14,5.4,8),'#8e98a6',at(0,2.7,0)],[rbox(1.5,.18,.4,.08),'#8e98a6',at(.6,5.4,0)]],lampG:()=>[[rbox(.8,.1,.3,.04),'#fff3c4',at(1,5.28,0)]],
 fan:()=>[[cap(.34,.4),'#ffffff',at(0,.6,0)],[ball,'#ffffff',at(0,1.32,0,.36)],[ball,'#1b1410',at(.13,1.36,.33,.05)],[ball,'#1b1410',at(-.13,1.36,.33,.05)],[cap(.1,.4),'#ffffff',at(.42,1.15,0,1,1,1,0,0,-.5)],[cap(.1,.4),'#ffffff',at(-.42,1.15,0,1,1,1,0,0,.5)]],
 stand:()=>[0,1,2,3].flatMap(i=>[[box(16,1+i*.9,1.6),i%2?'#dfe6ef':'#c4cedb',at(0,(1+i*.9)/2,-i*1.6)]]).concat([[box(16.6,.3,7.4),'#f58a22',at(0,7.4,-2.4,1,1,1,.09)],...[-1,1].flatMap(k=>[[cyl(.14,.14,7.4,8),'#8e98a6',at(k*7.9,3.7,.7)],[cyl(.14,.14,7.6,8),'#8e98a6',at(k*7.9,3.7,-5.4)]])])};
const prop=(k,c)=>geoc('p-'+k+(c||''),()=>PROP[k](c));

/* 看板：畫字的平面，兩根柱子 */
function board(g,w,h,x,y,z,yaw,draw,legs=true){const o=new T.Group(),t=canvasTex(512,Math.round(512*h/w),draw);o.position.set(x,y,z);o.rotation.y=yaw;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));m.position.set(0,legs?h/2+2.4:0,.13);o.add(m);const L=[[rbox(w+.4,h+.4,.22,.1),'#33434f',at(0,legs?h/2+2.4:0,0)]];if(legs)for(const k of[-1,1])L.push([cyl(.13,.16,3,8),'#8e98a6',at(k*w*.36,1.1,0)]);const b=new T.Mesh(merge(L),CLAY);b.castShadow=true;o.add(b);g.add(o);return{o,m,t};}
const text=(c,s,x,y,px,col='#fff',al='center',max)=>{c.font=`900 ${px}px ${FONT}`;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,max);};

function sphereSky(g,dir,dist,r,draw,op=1){const m=new T.Mesh(new T.SphereGeometry(r,40,28),new T.MeshLambertMaterial({map:canvasTex(512,256,draw),fog:false,transparent:op<1,opacity:op}));m.position.set(...dir).normalize().multiplyScalar(dist);m.rotation.z=.18;m.userData.sky=m.position.clone();g.add(m);return m;}

function buildWorld(ti){
  if(W){scene.remove(W.g);W.g.traverse(o=>{if(o.geometry&&!Object.values(GC).includes(o.geometry)&&o.geometry!==ball)o.geometry.dispose();if(o.material&&o.material.map&&o.material.map!==HALO&&o.material.map!==rockTex)o.material.map.dispose();if(o.isInstancedMesh)o.dispose();});}
  const def=TRACKS[ti],L=LOOK[def.id],g=new T.Group(),r=rng(ti*97+13),n1=noise2(ti*31+3),n2=noise2(ti*31+17),w=W={ti,def,L0:L,g,...centre(def),gg:def.g*GK};scene.add(g);
  const S=p=>near(w,p[0],p[1])[0]*DS;w.ramps=def.ramp.map(p=>({lip:S(p),gap:p[2]}));w.gates=def.gate.map(S).sort((a,b)=>a-b);w.pads=def.pad.map(p=>({s:S(p),lat:p[2]}));
  /* ---- 地形：路邊平坦，遠一點才有山 ---- */
  const crat=[];if(def.id==='moon')for(let i=0;i<90;i++)crat.push([(r()-.5)*900,(r()-.5)*900,8+r()*r()*46]);
  const cx=w.X.reduce((a,b)=>a+b)/w.n,cz=w.Z.reduce((a,b)=>a+b)/w.n;w.cx=cx;w.cz=cz;
  const wild=(x,z)=>{let y=(n1(x*.011+50,z*.011+50)-.4)*L.amp+(n1(x*.035+9,z*.035+4)-.5)*L.amp*.25;
    for(const[a,b,R]of crat){const q=Math.hypot(x-a,z-b)/R;if(q<1.5)y+=q<1?(q*q-1)*R*.24+R*.05:R*.05*(1-smooth(1,1.5,q));}
    const e=Math.hypot(x-cx,z-cz);return y+smooth(300,480,e)*L.amp*(1.2+2.2*n1(x*.02+3,z*.02+8));};
  const hgt=(x,z)=>{const[i,d]=near(w,x,z),s=i*DS,lat=cl((x-w.X[i])*-w.TZ[i]+(z-w.Z[i])*w.TX[i],-14,14);let y=w.Y[i]-w.B[i]*lat-1.3;const k=smooth(20,70,d);y=lerp(y,wild(x,z),k);
    for(const q of w.ramps)if(q.gap){const m=ahead(q.lip+q.gap/2,s,w.L),e=Math.abs(m)-q.gap/2;y-=20*(1-smooth(-7,3,e))*(1-smooth(60,110,d));}return y;};w.hgt=hgt;
  const N=170,SZ=1300,geo=new T.PlaneGeometry(SZ,SZ,N,N);geo.rotateX(-Math.PI/2);const q=geo.attributes.position,C=[],ca=new T.Color(),[c0,c1,c2]=L.ground.map(c=>new T.Color(c));
  for(let i=0;i<q.count;i++){/* 中間的格子密，外面疏 */const f=v=>{const t=v/(SZ/2);return(t*.52+t*t*t*.48)*SZ/2;},x=f(q.getX(i))+cx,z=f(q.getZ(i))+cz;q.setXYZ(i,x,hgt(x,z),z);}
  geo.computeVertexNormals();const nn=geo.attributes.normal;
  for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),m=n2(x*.03+7,z*.03+3),sl=1-nn.getY(i);ca.copy(c0).lerp(c1,smooth(.45,.75,m));if(def.id==='europa'){/* 紅褐色的裂紋 */const v=Math.min(Math.abs(n1(x*.012+90,z*.012+31)-.5),Math.abs(n2(x*.016+11,z*.016+70)-.5));ca.lerp(c2,1-smooth(.004,.03,v));}else ca.lerp(c2,Math.max(smooth(.08,.4,sl),smooth(.36,.2,m)*.8));C.push(ca.r,ca.g,ca.b);}
  geo.setAttribute('color',new T.Float32BufferAttribute(C,3));const gm=new T.Mesh(geo,GROUND);gm.receiveShadow=true;g.add(gm);w.tag={ground:gm,wall:[]};

  /* ---- 路面 ---- */
  const rt=canvasTex(512,512,(c,W1,H)=>{const px=l=>(l+12)/24*W1;c.fillStyle=mix(L.ground[0],L.road,.35);c.fillRect(0,0,W1,H);c.fillStyle=L.road;c.fillRect(px(-HW),0,px(HW)-px(-HW),H);
    const q=rng(5);for(let i=0;i<5200;i++){c.fillStyle=q()<.5?'rgba(255,255,255,.055)':'rgba(0,0,0,.075)';const s=1+q()*3.4;c.fillRect(q()*W1,q()*H,s,s);}
    for(let i=0;i<8;i++)for(const k of[-1,1]){c.fillStyle=L.curb[i%2];c.fillRect(px(k>0?HW-.9:-HW),i*H/8,px(.9)-px(0),H/8);}
    c.fillStyle=L.edge;for(const k of[-1,1])c.fillRect(px(k*(HW-1.15))-3,0,6,H);c.globalAlpha=.75;for(const k of[-1,1])for(let i=0;i<2;i++)c.fillRect(px(k*2.7)-3,i*H/2,6,H/4.6);},true);rt.anisotropy=8;
  const u=l=>(l+12)/24,rd=new T.Mesh(ribbon(w,[[-19,-4.2,u(-12),1],[-12.2,0,u(-12)],[-HW,0,u(-HW)],[-4,0,u(-4)],[0,0,.5],[4,0,u(4)],[HW,0,u(HW)],[12.2,0,u(12)],[19,-4.2,u(12),1]].reverse(),16),new T.MeshLambertMaterial({map:rt,side:T.DoubleSide}));rd.receiveShadow=true;g.add(rd);w.tag.road=rd;
  /* 護欄 */
  const bt=canvasTex(128,64,(c,a,b)=>{c.fillStyle=L.rail[0];c.fillRect(0,0,a,b);c.fillStyle=L.rail[1];c.fillRect(0,0,a/2,b);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,b*.8,a,b*.2);},true);bt.rotation=Math.PI/2;
  const rl=new T.Mesh(ribbon(w,[[-12.1,-.2,0],[-12.1,1.05,1],[12.1,1.05,1],[12.1,-.2,0]],9,true),new T.MeshLambertMaterial({map:bt,side:T.DoubleSide}));rl.castShadow=true;g.add(rl);w.tag.rail=rl;
  const gl=new T.Mesh(ribbon(w,[[-12.3,1.12,0],[-11.95,1.12,1],[11.95,1.12,0],[12.3,1.12,1]].reverse(),9,true),new T.MeshBasicMaterial({color:L.line,side:T.DoubleSide}));g.add(gl);

  /* ---- 跳台、斷崖、加速板、答題門 ---- */
  const chev=canvasTex(256,128,(c,a,b)=>{c.fillStyle='#ffd23f';c.fillRect(0,0,a,b);c.fillStyle='#2a2238';for(let i=-1;i<5;i++){c.beginPath();c.moveTo(i*64,b);c.lineTo(i*64+32,b);c.lineTo(i*64+64,0);c.lineTo(i*64+32,0);c.fill();}});
  const face=(s,h0,h1,mat)=>{const p=along(s+.02,{},w),G=new T.BufferGeometry(),V=[];for(const[l,y]of[[-12.2,h1],[12.2,h1],[-12.2,h0],[12.2,h0]])V.push(p.X-p.TZ*l,p.Y-p.B*l+y,p.Z+p.TX*l);G.setAttribute('position',new T.Float32BufferAttribute(V,3));G.setAttribute('uv',new T.Float32BufferAttribute([0,1,4,1,0,0,4,0],2));G.setIndex([0,2,1,1,2,3]);G.computeVertexNormals();const m=new T.Mesh(G,mat);g.add(m);if(mat===rm){G.setAttribute('color',new T.Float32BufferAttribute(new Array(12).fill(1),3));w.tag.wall.push(m);}};
  chev.wrapS=T.RepeatWrapping;const cm=new T.MeshBasicMaterial({map:chev,side:T.DoubleSide}),rm=new T.MeshLambertMaterial({color:L.ground[2],map:rockTex,side:T.DoubleSide});
  w.ramps.forEach((q,i)=>{face(q.lip,RAMP.H-1.2,RAMP.H,cm);if(q.gap){face(q.lip,-24,RAMP.H-1.2,rm);face(q.lip+q.gap,-24,0,rm);face(q.lip+q.gap-.05,-1,0,cm);}else face(q.lip,-1,RAMP.H-1.2,rm);
    /* 跳台上的箭頭 */
    for(let k=0;k<3;k++)pad(g,w,q.lip-20+k*7,0,9,3.4,k,'#ffd23f');
    const s=q.lip-RAMP.L-6,p=along(s,{},w),[x,z]=[p.X+p.TZ*14.5,p.Z-p.TX*14.5];board(g,7,3.4,x,p.Y+p.B*14-1,z,Math.atan2(-p.TX,-p.TZ)-.25,(c,a,b)=>{c.fillStyle=i?'#b3261e':'#2a2238';c.fillRect(0,0,a,b);text(c,i?`斷崖 ${q.gap} 公尺`:'標準跳台',a/2,b*.34,76,'#ffe04d','center',a-30);text(c,i?'加速衝過去！':'每顆星球都一樣高',a/2,b*.72,44,'#fff','center',a-30);});
    /* 距離牌：從跳台邊緣算起 */
    if(!i)for(let m=10;m<=90;m+=10){const p=along(q.lip+m,{},w);for(const k of[-1,1]){const x=p.X-p.TZ*k*13.4,z=p.Z+p.TX*k*13.4;board(g,2.2,1.3,x,p.Y-p.B*k*13-1.6,z,Math.atan2(-p.TX,-p.TZ),(c,a,b)=>{c.fillStyle='#ffffff';c.fillRect(0,0,a,b);text(c,m,a/2,b/2+8,210,'#2a2238');});}}});
  for(const p of w.pads)for(let k=0;k<2;k++)pad(g,w,p.s+k*4,p.lat,5,3.2,k,'#46f0ff');
  w.gm=w.gates.map(s=>{const p=along(s,{},w),o=new T.Group();o.position.set(p.X,p.Y,p.Z);o.rotation.y=Math.atan2(-p.TX,-p.TZ);o.rotation.z=-Math.atan(p.B);const L1=[];for(const x of[-12.4,-2.7,2.7,12.4])L1.push([rbox(.6,7.4,.6,.15),'#33434f',at(x,3.7,0)],[ball,'#ffd23f',at(x,7.6,0,.5)]);L1.push([rbox(25.4,.5,.5,.15),'#33434f',at(0,7.1,0)],[rbox(25.4,.35,.4,.12),'#33434f',at(0,4.3,0)]);add(o,merge(L1));
    const ps=[-7.55,0,7.55].map((x,i)=>{const cvs=canvasTex(512,150,()=>{}),m=new T.Mesh(new T.PlaneGeometry(i===1?4.8:9,2.3),new T.MeshBasicMaterial({map:cvs}));m.position.set(x,5.7,.3);o.add(m);const f=new T.Mesh(new T.PlaneGeometry(i===1?4.8:9,4.2),new T.MeshBasicMaterial({transparent:true,opacity:.2,color:'#ffffff',depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));f.position.set(x,2.1,0);o.add(f);return{m,f,t:cvs,w:i===1?267:500};});g.add(o);return{s,o,ps};});

  /* ---- 起跑線 ---- */
  {const p=along(0,{},w),yaw=Math.atan2(-p.TX,-p.TZ),o=new T.Group();o.position.set(p.X,p.Y,p.Z);o.rotation.y=yaw;const A=[];for(const k of[-1,1])A.push([rbox(1.1,9,1.1,.25),'#f6ecdc',at(k*12.9,4.5,0)],[rbox(1.3,1.2,1.3,.2),'#f58a22',at(k*12.9,1.2,0)],[ball,'#ffd23f',at(k*12.9,9.5,0,.7)]);A.push([rbox(27,.5,.9,.2),'#f58a22',at(0,9.1,0)]);add(o,merge(A));g.add(o);
   const bm=board(o,18,2.7,0,7.5,0,0,(c,a,b)=>{c.fillStyle='#2a2238';c.fillRect(0,0,a,b);text(c,def.n,a/2,b/2+2,50,'#ffffff');},false);const bk=bm.m.clone();bk.rotation.y=Math.PI;bk.position.z=-.13;bm.o.add(bk);
   const ck=canvasTex(256,64,(c,a,b)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#fff':'#1c1826';c.fillRect(i*16,j*16,16,16);}}),m=new T.Mesh(new T.PlaneGeometry(HW*2-2,3.2),new T.MeshBasicMaterial({map:ck,polygonOffset:true,polygonOffsetFactor:-4}));m.rotation.x=-Math.PI/2;m.position.y=.04;o.add(m);}
  /* 看台和觀眾：起跑線右前方 */
  {const fans=[],cols=[];for(const[s0,k]of[[16,1],[34,1],[25,-1]]){const p=along(s0,{},w),yaw=Math.atan2(p.TZ*k,-p.TX*k),x=p.X-p.TZ*k*19,z=p.Z+p.TX*k*19,y=p.Y-1.2,m=add(g,prop('stand'));m.position.set(x,y,z);m.rotation.y=yaw;const M1=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z),v=new T.Vector3();for(let i=0;i<4;i++)for(let j=0;j<9;j++){if(r()<.15)continue;v.set(-7.2+j*1.8+(r()-.5)*.5,1+i*.9,-i*1.6).applyMatrix4(M1);fans.push([v.x,v.y,v.z,.8+r()*.25,yaw]);cols.push(SUITS[Math.floor(r()*7)]);}}
   const im=many(g,prop('fan'),fans,CLAY,false);cols.forEach((c,i)=>im.setColorAt(i,new T.Color(c)));w.fans={im,fans};}

  /* ---- 彎道的箭頭牌 ---- */
  {const arr=k=>canvasTex(256,128,(c,a,b)=>{c.fillStyle='#ffd23f';c.fillRect(0,0,a,b);c.fillStyle='#2a2238';for(let i=0;i<3;i++){const x=k>0?30+i*72:a-30-i*72;c.beginPath();c.moveTo(x,18);c.lineTo(x+k*28,18);c.lineTo(x+k*62,64);c.lineTo(x+k*28,110);c.lineTo(x,110);c.lineTo(x+k*34,64);c.fill();}}),
    G1=new T.PlaneGeometry(4.2,2.1);for(const k of[1,-1]){const ls=[];for(let s=0;s<w.L;s+=16){const p=along(s,{},w);if(p.K*k>.012&&!w.gates.some(q=>Math.abs(ahead(q,s,w.L))<14)&&!inGap(s,w)){const l=-k*13.6;ls.push([p.X-p.TZ*l,p.Y-p.B*l+1.7,p.Z+p.TX*l,1,Math.atan2(-p.TX,-p.TZ)+k*.35]);}}many(g,G1,ls,new T.MeshBasicMaterial({map:arr(k),side:T.DoubleSide}),false);}}

  /* ---- 路燈和風景 ---- */
  {const l=[];for(let s=30;s<w.L;s+=44){const k=Math.round(s/44)%2?1:-1,p=along(s,{},w);if(inGap(s,w)||w.gates.some(q=>Math.abs(ahead(q,s,w.L))<8))continue;l.push([p.X-p.TZ*k*13.2,p.Y-p.B*k*13-.7,p.Z+p.TX*k*13.2,1,Math.atan2(p.TZ*k,p.TX*k)+ (k>0?Math.PI:Math.PI)]);}
   l.forEach(e=>{const[i]=near(w,e[0],e[2]);e[4]=Math.atan2(-(w.Z[i]-e[2]),w.X[i]-e[0]);});many(g,prop('lamp'),l);many(g,prop('lampG'),l,GLOW,false);
   if(L.stars){const b=new T.BufferGeometry(),P=[];for(const e of l)P.push(e[0]+Math.cos(e[4]),e[1]+5.2,e[2]-Math.sin(e[4]));b.setAttribute('position',new T.Float32BufferAttribute(P,3));g.add(new T.Points(b,new T.PointsMaterial({size:7,map:HALO,color:'#ffe9b0',transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending})));}}
  const spots=(n,a,b,f)=>{const o=[];for(let i=0;i<n*14&&o.length<n;i++){const x=cx+(r()-.5)*760,z=cz+(r()-.5)*760,d=near(w,x,z)[1];if(d<a||d>b)continue;const y=hgt(x,z);if(w.ramps.some(q=>q.gap&&Math.hypot(x-world(q.lip+q.gap/2,0)[0],z-world(q.lip+q.gap/2,0)[1])<120))continue;o.push(f(x,y,z,d));}return o;};
  w.tag.base=[];const base=(k,s,lat,sc=1)=>{const p=along(s,{},w),x=p.X-p.TZ*lat,z=p.Z+p.TX*lat,m=add(g,prop(k));m.position.set(x,hgt(x,z)-.1,z);w.tag.base.push([x,z,sc*(k==='dish'?1.6:5)]);m.scale.setScalar(sc);m.rotation.y=Math.atan2(p.TZ*Math.sign(lat),-p.TX*Math.sign(lat));};
  if(def.id==='earth'){many(g,prop('tree'),spots(150,24,230,(x,y,z)=>[x,y-.2,z,.9+r()*.9,r()*6]));many(g,prop('pine'),spots(150,28,260,(x,y,z)=>[x,y-.2,z,1+r()*1.2,r()*6]));many(g,prop('rock','#b8b4a8'),spots(40,22,120,(x,y,z)=>[x,y,z,.7+r()*1.6,r()*6]));
    const cl0=geoc('cloud',()=>[[ball,'#ffffff',at(0,0,0,9,5,7)],[ball,'#ffffff',at(8,-1,1,7,3.6,6)],[ball,'#f3f9ff',at(-8,-1,0,7,3.4,6)],[ball,'#ffffff',at(3,2.6,0,6,4,5)]]);many(g,cl0,Array.from({length:26},()=>[cx+(r()-.5)*1300,120+r()*90,cz+(r()-.5)*1300,1.4+r()*1.8,r()*6]),new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:.93}),false);base('dome',60,-30);base('dish',95,34,1.6);}
  if(def.id==='moon'){many(g,prop('rock','#a5a5ac'),spots(230,17,240,(x,y,z,d)=>[x,y,z,.4+r()*r()*(d>40?5:1.6),r()*6]));base('lander',62,32,1.4);base('dome',105,-34,1.3);base('dome',126,-42,1);base('dish',140,-26,1.5);
    sphereSky(g,[.35,.36,.85],1100,95,(c,a,b)=>{c.fillStyle='#2467c4';c.fillRect(0,0,a,b);const q=rng(4);for(let i=0;i<34;i++){c.fillStyle=q()<.7?'#4f9a4c':'#b79a5c';c.beginPath();c.ellipse(q()*a,40+q()*(b-80),14+q()*40,8+q()*24,q()*3,0,7);c.fill();}c.fillStyle='#fff';c.fillRect(0,0,a,16);c.fillRect(0,b-22,a,22);c.globalAlpha=.75;for(let i=0;i<46;i++){c.beginPath();c.ellipse(q()*a,q()*b,16+q()*50,3+q()*7,(q()-.5)*.6,0,7);c.fill();}});}
  if(def.id==='mars'){const t=w.tag;t.rock=many(g,prop('rock','#a85636'),t.rockL=spots(210,17,220,(x,y,z,d)=>[x,y,z,.4+r()*r()*(d>40?4:1.5),r()*6]));t.mesa=many(g,prop('mesa'),t.mesaL=spots(34,52,330,(x,y,z)=>{const s=9+r()*16,ro=r()*6,h=16+r()*34;/* 山坡上的岩壁往下埋到最低的那一側，底部才不會浮在空中 */let lo=y;for(let i=0;i<8;i++)lo=Math.min(lo,hgt(x+Math.cos(i*.785)*s*1.5,z+Math.sin(i*.785)*s*1.5));return[x,lo-3,z,s,ro,h+(y-lo)];}));base('dome',58,32,1.3);base('dome',80,40,1);base('dish',105,30,1.5);
    sphereSky(g,[-.5,.42,.7],1000,24,(c,a,b)=>{c.fillStyle='#9a8576';c.fillRect(0,0,a,b);const q=rng(8);for(let i=0;i<60;i++){c.fillStyle=q()<.5?'#7d6a5e':'#b09a88';c.beginPath();c.arc(q()*a,q()*b,4+q()*18,0,7);c.fill();}},.85).scale.set(1.25,.9,1);}
  if(def.id==='europa'){const t=w.tag;t.ice=many(g,prop('ice'),t.iceL=spots(170,20,260,(x,y,z,d)=>[x,y-.4,z,.7+r()*r()*(d>45?5:1.6),r()*6]));t.rock=many(g,prop('rock','#d6ebf6'),t.rockL=spots(120,17,200,(x,y,z)=>[x,y,z,.4+r()*1.6,r()*6]));base('dome',60,-32,1.3);base('dish',90,-28,1.5);base('lander',110,34,1.3);
    t.planet=sphereSky(g,[.16,.3,.93],1200,300,(c,a,b)=>{const q=rng(2),cs=['#e9cfae','#c98f63','#f3e3cb','#b3714c','#ddb78e','#f7ecd9','#c58258'];let y=0,i=0;while(y<b){const d=8+q()*22;c.fillStyle=cs[i++%7];c.fillRect(0,y,a,d+1);y+=d;}c.globalAlpha=.35;for(let i=0;i<240;i++){c.fillStyle=cs[Math.floor(q()*7)];c.beginPath();c.ellipse(q()*a,q()*b,10+q()*36,1.5+q()*3,0,0,7);c.fill();}c.globalAlpha=1;for(const[x,k]of[[-20,0]]){c.fillStyle='#f5dfc4';c.beginPath();c.ellipse(a*.30,b*.62,36,20,0,0,7);c.fill();c.fillStyle='#c4512f';c.beginPath();c.ellipse(a*.30,b*.62,28,14,0,0,7);c.fill();c.fillStyle='#d9744c';c.beginPath();c.ellipse(a*.30,b*.62,16,7,0,0,7);c.fill();}});}
  hdWorld(w);w.sky=[];g.traverse(o=>{if(o.userData.sky)w.sky.push(o);});

  const uu=skyM.material.uniforms;uu.a.value.set(L.sky[0]);uu.b.value.set(L.sky[1]);uu.c.value.set(L.sky[2]);uu.s.value.set(...L.sun).normalize();uu.sc.value.set(L.sunC);uu.sz.value=L.sunS;uu.st.value=L.stars;
  scene.fog=L.fog?new T.Fog(...L.fog):null;sunL.color.set(L.light);sunL.intensity=L.li;hemi.color.set(L.hemi[0]);hemi.groundColor.set(L.hemi[1]);hemi.intensity=L.hemi[2];w.sunV=new T.Vector3(...L.sun).normalize();
  /* 小地圖用的外框 */
  const x0=Math.min(...w.X),x1=Math.max(...w.X),z0=Math.min(...w.Z),z1=Math.max(...w.Z);w.map={x0,z0,x1,z1};return w;}

/* 貼在路面上的箭頭 */
const PADT={};function padTex(col){return PADT[col]||(PADT[col]=canvasTex(128,96,(c,a,b)=>{c.clearRect(0,0,a,b);c.fillStyle=col;c.beginPath();c.moveTo(4,b-4);c.lineTo(a/2,b*.42);c.lineTo(a-4,b-4);c.lineTo(a-4,b*.6);c.lineTo(a/2,2);c.lineTo(4,b*.6);c.fill();}));}
function pad(g,w,s,lat,wd,len,k,col){const V=[],q={};for(const[l,d]of[[-wd/2,len],[wd/2,len],[-wd/2,0],[wd/2,0]]){along(s+d,q,w);V.push(q.X-q.TZ*(lat+l),q.Y-q.B*(lat+l)+rampAt(s+d,w)+.05,q.Z+q.TX*(lat+l));}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(V,3));G.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));G.setIndex([0,1,2,1,3,2]);
  const m=new T.Mesh(G,new T.MeshBasicMaterial({map:padTex(col),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}));m.userData.blink=k;m.renderOrder=1;g.add(m);(w.blink=w.blink||[]).push(m);}

/* 答題門上的字。lane 0 左 1 中 2 右 */
const LANE=['#c2305e','#1f6fd0','#1d8a4a'];
function setGate(gt,opts,state){gt.ps.forEach((p,i)=>{const c=p.t.image.getContext('2d'),q=!opts?'#4a5468':!state?LANE[i]:state.ok===i?'#1d8a4a':state.pick===i?'#b3261e':'#4a5468';c.setTransform(1,0,0,1,0,0);c.fillStyle=q;c.fillRect(0,0,512,150);c.strokeStyle='#ffffff';c.lineWidth=10;c.strokeRect(5,5,502,140);
    if(opts){c.setTransform(512/p.w,0,0,1,0,0);let px=72;c.font=`900 ${px}px ${FONT}`;while(c.measureText(opts[i]).width>p.w-34&&px>26)c.font=`900 ${--px}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(opts[i],p.w/2,80);c.setTransform(1,0,0,1,0,0);}
    p.t.needsUpdate=true;p.f.material.color.set(q);p.f.material.opacity=opts?.26:0;});}
function light(x,y,z){sunL.target.position.set(x,y,z);sunL.position.set(x,y,z).addScaledVector(W.sunV,90);skyM.position.copy(cam.position);for(const m of W.sky)m.position.copy(m.userData.sky).add(cam.position);}
