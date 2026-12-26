/* 冰下海洋：海底、冰層、水的顏色、植物、煙囪、補給站、潛艇。
   座標：y=0 是冰的底面，往下是負的。z 越大，海底越深：平台、高原、深谷。 */
const GC={},geoc=(k,f)=>GC[k]||(GC[k]=merge(f()));
const add=(p,geo,m=CLAY,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;};
const smooth=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t);};
function noise2(seed){const H=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
  return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(H(i,j)*(1-a)+H(i+1,j)*a)*(1-b)+(H(i,j+1)*(1-a)+H(i+1,j+1)*a)*b;};}
const N1=noise2(11),N2=noise2(29),N3=noise2(47);
const XM=78,Z0=-58,Z1=290;

/* 海底高度 */
function floorY(x,z){
  const w=z+(N1(x*.035+9,z*.02)-.5)*34,s1=smooth(46,80,w),s2=smooth(158,192,w);
  let y=-52-70*s1-74*s2;
  y+=(N1(x*.045+50,z*.045+50)-.5)*17+(N2(x*.13+20,z*.13+20)-.5)*4;
  /* 四周是山壁 */
  const e=Math.max(smooth(58,86,Math.abs(x)),smooth(-42,-68,z),smooth(272,300,z));
  return y+e*(62+30*N2(x*.06,z*.06))+0;}
/* 冰的底面：起伏，還有往下長的冰柱（冰柱另外放） */
const iceY=(x,z)=>{const d=smooth(6,26,Math.hypot(x,z));return-1.2-d*(9*N3(x*.05+3,z*.05+7)+2.5*N2(x*.17,z*.17));};

/* 每個深度的水色、光線、看得多遠 */
const WATER=[[0,'#0f6f8c',1.5,105],[-30,'#0a5273',1.05,92],[-58,'#063450',.62,78],[-95,'#041d36',.34,68],[-125,'#04142b',.26,62],[-165,'#030b1c',.18,56],[-200,'#050814',.16,54]].map(w=>[w[0],new T.Color(w[1]),w[2],w[3]]);
const wc=new T.Color();function water(y){let i=0;while(i<WATER.length-2&&y<WATER[i+1][0])i++;const a=WATER[i],b=WATER[i+1],t=cl((y-a[0])/(b[0]-a[0]),0,1);wc.copy(a[1]).lerp(b[1],t);return{c:wc,l:a[2]+(b[2]-a[2])*t,f:a[3]+(b[3]-a[3])*t};}

let R3,scene,cam,hemi,topL,podL,ventL,rockT,snow,W;
const TIME={value:0},PING={o:{value:new T.Vector3()},r:{value:-1},k:{value:0}};
/* 光點的貼圖 */
const HALO=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.18,'rgba(255,255,255,.4)');g.addColorStop(.5,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w);});
/* 光暈不受海水影響，遠遠就看得到，所以自己依距離變淡 */
const halos=[];function halo(p,col,s,x,y,z,o=.6){const h=new T.Sprite(new T.SpriteMaterial({map:HALO,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:o,fog:false}));h.scale.setScalar(s);h.position.set(x,y,z);h.userData.o=o;h.userData.k=1;p.add(h);halos.push(h);return h;}
const hv=new T.Vector3();function tickHalos(){for(const h of halos){let v=true,p=h;while(p){if(!p.visible&&p!==h){v=false;break;}p=p.parent;}if(!v)continue;h.getWorldPosition(hv);const d=hv.distanceTo(cam.position),k=h.userData.o*h.userData.k*(1-smooth(60,125,d));h.material.opacity=k;h.visible=k>.004;}}

/* 聲納掃過去的時候，海底會浮出一圈一圈的等高線 */
const PINGF=`{float pd=distance(vW,pO),e=pR-pd;float w=smoothstep(0.,1.5,e)*exp(-e*.055)*pK;float ln=smoothstep(.12,.0,abs(fract(vW.y*.28)-.5))+.12;gl_FragColor.rgb+=vec3(.1,.95,.85)*(w*ln*.62+exp(-e*e*.35)*pK*.55);}`;
function rockMat(ice){const m=new T.MeshLambertMaterial({vertexColors:true});m.customProgramCacheKey=()=>'rock'+ice;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tR:{value:rockT},pO:PING.o,pR:PING.r,pK:PING.k});
  s.vertexShader='varying vec3 vP,vN,vW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vP=position;vN=normal;vec4 q4=vec4(position,1.);
#ifdef USE_INSTANCING
q4=instanceMatrix*q4;vP=q4.xyz;vN=mat3(instanceMatrix)*normal;
#endif
vW=(modelMatrix*q4).xyz;`);
  s.fragmentShader='uniform sampler2D tR;uniform vec3 pO;uniform float pR,pK;varying vec3 vP,vN,vW;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 w=pow(abs(normalize(vN)),vec3(4.));w/=w.x+w.y+w.z;vec3 k=texture2D(tR,vP.zy*.05).rgb*w.x+texture2D(tR,vP.xz*.05).rgb*w.y+texture2D(tR,vP.xy*.05).rgb*w.z;${ice?'k=vec3(dot(k,vec3(.33)))*1.25+.08;':''}diffuseColor.rgb*=k*2.1;`).replace('#include <emissivemap_fragment>',ice?'totalEmissiveRadiance+=diffuseColor.rgb*.3*vec3(.35,.8,1.);':'').replace('#include <fog_fragment>','#include <fog_fragment>\n'+PINGF);};return m;}
/* 植物會跟著水流搖 */
function swayMat(base){const m=base.clone();m.customProgramCacheKey=()=>'sway'+base.type;m.onBeforeCompile=s=>{s.uniforms.t=TIME;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
{float a=t*.9+instanceMatrix[3].x*.13+instanceMatrix[3].z*.17,h=transformed.y*transformed.y*.016;transformed.x+=sin(a)*h;transformed.z+=cos(a*.8)*h;}
#endif`);};return m;}

function initView(cv){
  R3=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  scene=new T.Scene();cam=new T.PerspectiveCamera(60,1,.1,420);scene.fog=new T.Fog('#0a5273',6,90);scene.background=new T.Color('#0a5273');
  hemi=new T.HemisphereLight('#bff2ff','#12324a',1.5);topL=new T.DirectionalLight('#c8f4ff',1);topL.position.set(.2,1,.15);
  podL=new T.PointLight('#ffd9a0',0,46,1.2);ventL=new T.PointLight('#ff7a30',0,44,1.2);scene.add(hemi,topL,podL,ventL);
  rockT=new T.TextureLoader().load(TEX.rock);rockT.colorSpace=T.SRGBColorSpace;rockT.wrapS=rockT.wrapT=T.RepeatWrapping;rockT.anisotropy=8;
  /* 海雪：一直圍在鏡頭附近的小白點 */
  const n=1100,p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=Math.random()*60;p[i*3+1]=Math.random()*60;p[i*3+2]=Math.random()*60;s[i]=Math.random();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('s',new T.BufferAttribute(s,1));
  snow=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:TIME,c:{value:new T.Vector3()},h:{value:600},lp:{value:new T.Vector3()},ld:{value:new T.Vector3(0,0,1)},lk:{value:1},am:{value:.5}},
   vertexShader:`attribute float s;uniform float t,h,lk,am;uniform vec3 c,lp,ld;varying float a;void main(){vec3 q=position;q.y-=t*(.35+s*.5);q.x+=sin(t*.3+s*40.)*.8;q=mod(q-c+30.,60.)-30.+c;vec4 v=modelViewMatrix*vec4(q,1.);float d=-v.z;vec3 r=q-lp;float l=length(r),k=smoothstep(.8,.96,dot(r/l,ld))*lk/(1.+l*.05);a=(am*.35+k*.75)*smoothstep(30.,16.,length(q-c))*smoothstep(1.,4.,d);gl_PointSize=min(9.,h*(.045+s*.07)/d);gl_Position=projectionMatrix*v;}`,
   fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.86,.97,1.,a*smoothstep(.5,.1,r));}'}));snow.frustumCulled=false;scene.add(snow);
  buildSea();}

function many(geo,mat,list){const im=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();list.forEach(([x,y,z,s,r,t=0,sy=s],i)=>{o.position.set(x,y,z);o.rotation.set(t,r,0);o.scale.set(s,sy,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.frustumCulled=false;scene.add(im);return im;}
function lumpy(g,k,f){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),q=1+k*Math.sin(a*3+y*f)+k*.6*Math.sin(a*7-y*f*1.7);p.setXYZ(i,x*q,y+Math.sin(a*4)*k,z*q);}g.computeVertexNormals();return g;}

const TINY=new T.SphereGeometry(1,6,4);
const FLORA={
 pen:()=>[[pipe([[0,0,0],[.12,1.4,0],[0,2.9,.1],[.15,4.2,.1]],.07,14,6),'#2a7f86'],...[0,1,2,3,4,5,6].flatMap(i=>[-1,1].map(s=>[TINY,i%2?'#58c4b4':'#3da79f',at(s*.36,1.1+i*.45,.04,.42-.03*i,.09,.16,0,0,s*.55)]))],
 penG:()=>[[ball,'#aaffe4',at(.15,4.3,.1,.17,.24,.17)],...[1,3,5].flatMap(i=>[-1,1].map(s=>[TINY,'#7df5dc',at(s*.7,1.32+i*.45,.04,.075)]))],
 fan:()=>{const L=[[pipe([[0,0,0],[0,.8,0],[.05,1.5,0]],.13,8,7),'#7a2f5c']];for(let i=0;i<9;i++){const a=(i-4)*.27,l=1.9-Math.abs(i-4)*.12;L.push([pipe([[0,1.1,0],[Math.sin(a)*l*.5,1.1+Math.cos(a)*l*.55,.06],[Math.sin(a)*l,1.1+Math.cos(a)*l,0]],.06,8,5),i%2?'#c24a86':'#a53a78']);}return L;},
 fanG:()=>Array.from({length:9},(_,i)=>{const a=(i-4)*.27,l=1.95-Math.abs(i-4)*.12;return[TINY,'#ff9fd6',at(Math.sin(a)*l,1.1+Math.cos(a)*l,0,.11)];}),
 cup:()=>[[lathe([[.001,0],[.28,0],[.2,.5],[.32,1],[.8,1.5],[.72,1.52],[.25,1.1],[.001,1.05]],16),'#4c5fb0']],
 cupG:()=>[[tor(.76,.045,6.2832,6,22),'#8fb4ff',at(0,1.5,0,1,1,1,1.5708)],[LOWB,'#c9dcff',at(0,1.2,0,.2,.14,.2)]],
 stone:()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.14*Math.sin(x*5+1)*Math.cos(z*4)+.09*Math.sin(y*7+x*3);p.setXYZ(i,x*k,y*k*.8,z*k);}g.computeVertexNormals();return[[g,'#ffffff']];},
 icicle:()=>[[lumpy(new T.CylinderGeometry(1,.04,8,9,8),.09,1.3),'#c9f2fb',at(0,-3.6,0)]],
 pillar:()=>[[lumpy(new T.CylinderGeometry(2,3.3,30,12,12),.12,.5),'#ffffff',at(0,13,0)],[ico(2.4,1),'#ffffff',at(.2,28,0,1,.6,1)]],
 vent:()=>[[lumpy(new T.CylinderGeometry(1.05,3.2,13,12,12),.17,.9),'#6d5648',at(0,6,0)],[lumpy(new T.CylinderGeometry(.6,1.5,7,10,8),.17,1.1),'#7d6250',at(2.3,3,.8,1,1,1,0,0,-.18)],[lumpy(new T.CylinderGeometry(.5,1.4,5,10,8),.17,1.1),'#5f4a40',at(-2.2,2,-.9,1,1,1,0,0,.2)]],
 ventG:()=>[[tor(.8,.16,6.2832,8,20),'#ffb04a',at(0,12.45,0,1,1,1,1.5708)],[cyl(.75,.75,.1,16),'#ff6a1e',at(0,12.4,0)],[cyl(.45,.45,.1,12),'#ff7a2a',at(2.92,6.35,.8)],[cyl(.38,.38,.1,12),'#ff7a2a',at(-2.72,4.4,-.9)]]
};
const flora=k=>geoc('f-'+k,FLORA[k]);
const VENTS=[[-26,222],[22,214],[34,246],[-38,254],[-6,238]];
/* 補給站：第一個掛在冰底下，另外兩個站在海底 */
const PODS=[{n:'冰下基地',x:0,z:0},{n:'高原補給站',x:4,z:94},{n:'深谷補給站',x:-2,z:200}];

function buildSea(){
  W={solid:[],vents:[],pods:[]};const r=rng(5),rock=rockMat(0),ice=rockMat(1);
  const grid=(f,col,mat,flip)=>{const g=new T.PlaneGeometry(200,384,100,192);g.rotateX(-Math.PI/2);g.translate(0,0,116);const p=g.attributes.position,C=[],c=new T.Color();for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=f(x,z);p.setY(i,y);col(c,x,y,z);C.push(c.r,c.g,c.b);}
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));if(flip){const I=g.index.array;for(let i=0;i<I.length;i+=3){const a=I[i];I[i]=I[i+1];I[i+1]=a;}}g.computeVertexNormals();const m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m);return m;};
  const A=['#4f9a9c','#d8cfae','#3b6f86','#6a5f9a','#3a3f78','#8a5648','#d8a14a','#4a3440'].map(c=>new T.Color(c));
  grid(floorY,(c,x,y,z)=>{const m=N2(x*.06+7,z*.06+3),sl=Math.hypot(floorY(x+1,z)-y,floorY(x,z+1)-y),b=smooth(-75,-105,y),d=smooth(-150,-180,y);c.copy(A[0]).lerp(A[1],smooth(.42,.75,m)).lerp(A[2],smooth(.6,1.6,sl));const c2=A[3].clone().lerp(A[4],Math.max(smooth(.6,1.6,sl),smooth(.6,.3,m)));c.lerp(c2,b);let v=9e9;for(const[a,e]of VENTS)v=Math.min(v,Math.hypot(x-a,z-e));const c3=A[5].clone().lerp(A[7],smooth(.5,1.4,sl)).lerp(A[6],.8*smooth(17,5,v)*smooth(.3,.6,N2(x*.3,z*.3)));c.lerp(c3,d);},rock);
  grid(iceY,(c,x,y,z)=>{const d=Math.hypot(x,z);c.set('#8fdcee').lerp(new T.Color('#e8fbff'),smooth(.4,.8,N1(x*.09,z*.09))).multiplyScalar(.22+.5*smooth(95,8,d)+.25*smooth(.62,.85,N3(x*.07+30,z*.07)));},ice,true);
  const spots=(n,x0,z0,z1,f,gap=2)=>{const a=[];for(let i=0;i<n*25&&a.length<n;i++){const x=(r()*2-1)*x0,z=z0+r()*(z1-z0),y=floorY(x,z),sl=Math.hypot(floorY(x+1,z)-y,floorY(x,z+1)-y);if(sl>.8||W.solid.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+gap)||PODS.some(p=>Math.hypot(p.x-x,p.z-z)<8)||VENTS.some(p=>Math.hypot(p[0]-x,p[1]-z)<6))continue;a.push(f(x,y,z));}return a;};
  const solid=(x,z,r,y0,y1)=>W.solid.push({x,z,r,y0,y1});
  /* 冰柱 */
  {const L=[];for(let i=0;i<150;i++){const x=(r()*2-1)*80,z=-50+r()*160;if(Math.hypot(x,z)<17)continue;const s=.5+r()*r()*1.9,y=iceY(x,z)+.6;L.push([x,y,z,s,r()*6]);if(s>.9)solid(x,z,s*.8,y-7*s,2);}many(flora('icicle'),ice,L);}
  /* 岩柱：黑暗高原的迷宮 */
  {const L=spots(20,62,88,152,(x,y,z)=>{const s=.55+r()*.75;solid(x,z,2.6*s,y-4,y+28*s);return[x,y-2,z,s,r()*6];},6),m=many(flora('pillar'),rock,L);L.forEach((_,i)=>m.setColorAt(i,new T.Color(i%2?'#5b5a96':'#47508a')));}
  const st=spots(150,74,-50,280,(x,y,z)=>{const s=.5+r()*1.5;if(s>1.1)solid(x,z,s*.95,y-3,y+s*.8);return[x,y,z,s,r()*6];}),sm=many(flora('stone'),rock,st);st.forEach((q,i)=>sm.setColorAt(i,new T.Color(q[2]<70?'#6fa0a4':q[2]<175?'#5d5c96':'#6b4d48').multiplyScalar(.8+r()*.4)));
  const sc=swayMat(CLAY),sg=swayMat(GLOW),glow=[];
  const plant=(k,n,z0,z1,c,gy,s0,s1)=>{const L=spots(n,72,z0,z1,(x,y,z)=>{const s=s0+r()*(s1-s0);glow.push([x,y+gy*s,z,c,s]);return[x,y-.1,z,s,r()*6];},1);many(flora(k),sc,L);many(flora(k+'G'),sg,L);};
  plant('pen',120,-50,52,'#5ff0d0',3.6,.5,1.35);plant('fan',90,72,170,'#ff6fc0',2.4,.6,1.7);plant('cup',95,78,280,'#6a94ff',1.4,.6,1.5);
  {const b=new T.BufferGeometry(),P=[],K=[],S=[],c=new T.Color();for(const[x,y,z,k,s]of glow){P.push(x,y,z);c.set(k);K.push(c.r,c.g,c.b);S.push(s);}b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('color',new T.Float32BufferAttribute(K,3));b.setAttribute('s',new T.Float32BufferAttribute(S,1));
   const m=W.glow=new T.Points(b,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:TIME,h:snow.material.uniforms.h,m:{value:HALO}},vertexShader:'attribute float s;attribute vec3 color;uniform float t,h;varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z;c=color*(.5+.18*sin(t*1.3+position.x))*smoothstep(95.,25.,d);gl_PointSize=min(160.,h*3.6*s/d);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform sampler2D m;varying vec3 c;void main(){gl_FragColor=vec4(c,texture2D(m,gl_PointCoord).a);}'}));m.frustumCulled=false;scene.add(m);}
  /* 海底煙囪和黑煙 */
  {const L=[],P=[],F=[];for(const[x,z]of VENTS){const y=floorY(x,z)-1.2,s=.85+r()*.4;L.push([x,y,z,s,r()*6]);solid(x,z,2.6*s,y,y+12*s);W.vents.push({x,z,y,top:y+12.4*s,s});for(let i=0;i<70;i++){P.push(x,y+12.4*s,z);F.push(r());}}
   many(flora('vent'),rock,L);many(flora('ventG'),GLOW,L);for(const v of W.vents)halo(scene,'#ff7a2a',13,v.x,v.top+.8,v.z,.5);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('s',new T.Float32BufferAttribute(F,1));
   const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:TIME,h:snow.material.uniforms.h},vertexShader:'attribute float s;uniform float t,h;varying float k,f;void main(){k=fract(s+t*.09);vec3 q=position;float a=s*80.;q.y+=k*24.;q.x+=(sin(a)*(.4+k*3.4))+sin(k*5.+t*.5)*k*1.6;q.z+=cos(a)*(.4+k*3.4);vec4 v=modelViewMatrix*vec4(q,1.);float d=-v.z;f=smoothstep(85.,25.,d);gl_PointSize=min(220.,h*(1.3+k*5.5)/d);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float k,f;void main(){float r=length(gl_PointCoord-.5);vec3 c=mix(vec3(1.,.5,.16),vec3(.1,.085,.1),smoothstep(0.,.2,k));gl_FragColor=vec4(c,smoothstep(.5,.0,r)*(1.-k)*.42*f);}'}));m.frustumCulled=false;scene.add(m);}
  PODS.forEach((p,i)=>{const o=i?makePod():makeBase(),y=i?floorY(p.x,p.z):0;o.position.set(p.x,y,p.z);scene.add(o);W.pods.push({...p,i,y:i?y+7:-13,o});solid(p.x,p.z,i?2.1:3.2,i?y-2:-9.5,i?y+5.6:3);});}

/* 冰下基地：從冰洞伸下來的圓筒和停靠環，往下打燈 */
function makeBase(){const o=new T.Group(),L=[[cyl(2.6,2.6,8,28),CR,at(0,-3,0)],[cyl(2.75,2.75,.7,28),OR,at(0,-4.2,0)],[cyl(2.75,2.75,.25,28),DK,at(0,-5,0)],[tor(5.2,.5,6.2832,12,44),'#f7c531',at(0,-7.6,0,1,1,1,1.5708)],[cyl(3,2.2,1.6,28),ME,at(0,-7.7,0)],[dome(2),DK,at(0,-8.4,0,1,.5,1,Math.PI)]],G=[];
  for(let i=0;i<4;i++){const a=i*1.5708+.785;L.push([rbox(.5,.5,2.9,.12),CR,mul(ry(a),at(0,-7.6,3.7))],[cyl(.75,.55,.9,18),DK,mul(ry(a),at(0,-8.1,5.2))]);G.push([cyl(.6,.6,.12,18),'#fff6d8',mul(ry(a),at(0,-8.6,5.2))]);}
  for(let i=0;i<10;i++)G.push([ball,'#bff6ff',mul(ry(i*.628),at(0,-2.6,2.6,.24,.24,.1))]);add(o,merge(L));add(o,merge(G),GLOW);halo(o,'#fff0c8',19,0,-9,0,.4);
  /* 往下照的光柱 */
  for(let i=0;i<4;i++){const a=i*1.5708+.785,b=new T.Mesh(SHAFT,SHAFTM);b.position.set(Math.sin(a)*5.2,-8.7,Math.cos(a)*5.2);b.rotation.set(Math.cos(a)*-.16,0,Math.sin(a)*.16);o.add(b);}return o;}
const beamMat=(c,k)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:k},c:{value:new T.Color(c)}},vertexShader:'varying float v;varying vec3 n,p;void main(){v=uv.y;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'varying float v;varying vec3 n,p;uniform float k;uniform vec3 c;void main(){float e=abs(dot(normalize(n),normalize(-p)));gl_FragColor=vec4(c,pow(v,2.2)*pow(e,1.6)*k);}'});
const SHAFT=(()=>{const g=new T.CylinderGeometry(.6,5.5,34,24,1,true);g.translate(0,-17,0);return g;})(),SHAFTM=beamMat('#d8f6ff',.3);
/* 海底補給站：四隻腳的艙體 */
function makePod(){const o=new T.Group(),L=[[cyl(1.7,1.9,3,28),CR,at(0,3.1,0)],[dome(1.7),'#f7c531',at(0,4.6,0,1,.62,1)],[tor(1.85,.22,6.2832,10,32),OR,at(0,2.1,0,1,1,1,1.5708)],[cyl(.09,.09,2.6,8),ME,at(0,6.6,0)],[cyl(1.9,1.2,.7,24),DK,at(0,1.4,0)]],G=[[ball,'#fff2c0',at(0,8,0,.36)]];
  for(let i=0;i<4;i++){const a=i*1.5708+.785;L.push([cap(.17,2.3),ME,mul(ry(a),at(0,1,2,1,1,1,-.62))],[cyl(.6,.7,.24,16),DK,mul(ry(a),at(0,.12,2.95))]);G.push([ball,'#9ff2ff',mul(ry(a),at(0,3.3,1.72,.42,.42,.14))]);L.push([tor(.46,.09,6.2832,8,20),ME,mul(ry(a),at(0,3.3,1.76))]);}
  add(o,merge(L));add(o,merge(G),GLOW);halo(o,'#ffdf90',16,0,8,0,.75);return o;}

/* 透明球艙：正面很透、邊緣亮 */
const BUBBLE=(()=>{const m=new T.MeshPhongMaterial({color:'#bfeeff',transparent:true,opacity:.07,shininess:220,specular:'#ffffff',depthWrite:false});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);diffuseColor.a+=fr*.62;outgoingLight+=vec3(.45,.8,.9)*fr*.75;}\n#include <opaque_fragment>');};return m;})();
/* 潛艇：前面一顆大玻璃球艙，兩邊尖尾浮筒，後面一具大螺旋槳和十字尾舵 */
function makeSub(a){const o=new T.Group(),q=new T.Group();o.add(q);q.scale.setScalar(.92);const Y='#ffc81f',Y2='#e79a10',RD='#e2483a';
  const pon=lathe([[.001,-2.75],[.16,-2.6],[.42,-1.7],[.55,-.7],[.56,.9],[.47,1.45],[.27,1.8],[.001,1.92]],26);pon.rotateX(1.5708);
  const tail=lathe([[.001,-3.55],[.2,-3.5],[.34,-3],[.72,-2],[.98,-1.2],[1.02,-.75],[.001,-.7]],28);tail.rotateX(1.5708);
  const L=[[tail,Y,at(0,-.18,0)],[tor(1,.12,6.2832,10,36),DK,at(0,-.05,-.92)],[cyl(1.02,1.18,.42,28),DK,at(0,-1.22,0)],[tor(1.45,.075,6.2832,10,46),DK,at(0,.1,-.25)],[rbox(.55,.5,.5,.14),DK,at(0,-1.12,1.15)],[cyl(.42,.5,.2,20),Y,at(0,1.5,0)],[tor(.42,.07,6.2832,8,24),RD,at(0,1.6,0,1,1,1,1.5708)]],G=[];
  /* 尾舵 */for(let i=0;i<4;i++){const m=new M4().makeRotationZ(i*1.5708);L.push([rbox(.12,1.05,.75,.055),i%2?Y2:RD,mul(at(0,-.18,0),m,at(0,.92,-2.75,1,1,1,-.35))]);}
  L.push([tor(.72,.075,6.2832,8,34),DK,at(0,-.18,-3.45)]);
  for(const s of[-1,1]){L.push([pon,Y,at(s*1.72,-.82,0)],[tor(.55,.07,6.2832,8,26),'#ffffff',at(s*1.72,-.82,.55)],[tor(.55,.07,6.2832,8,26),'#ffffff',at(s*1.72,-.82,-.45)],[rbox(.9,.18,.9,.08),Y2,at(s*1.15,-.95,0)],[rbox(.7,.09,.85,.04),RD,at(s*2.35,-.75,-1.05,1,1,1,0,s*.35)],
     [rbox(.1,.1,.75,.04),ME,at(s*.92,1.12,.55,1,1,1,-.15)],[cyl(.27,.18,.4,18),DK,at(s*.96,1.2,1.05,1,1,1,1.5708)],
     /* 手臂 */[cap(.08,.6),ME,at(s*.55,-1.28,1.5,1,1,1,1.3)],[cap(.07,.5),ME,at(s*.5,-1.2,2.05,1,1,1,1.9)],[ball,RD,at(s*.52,-1.31,1.81,.12)],[cone(.065,.26,8),DK,at(s*.44,-1.08,2.37,1,1,1,1.6,0,.25)],[cone(.065,.26,8),DK,at(s*.56,-1.08,2.37,1,1,1,1.6,0,-.25)]);
    G.push([cyl(.22,.22,.05,18),'#fff8e0',at(s*.96,1.2,1.26,1,1,1,1.5708)],[ball,s>0?'#58ff9a':'#ff5a5a',at(s*2.27,-.8,.1,.08)]);}
  add(q,merge(L));const lens=add(q,merge(G),GLOW);
  /* 駕駛坐在球裡 */
  const d=makeChar(a,6);d.userData.bl.visible=false;d.scale.setScalar(.92);d.position.set(0,-1.12,-.1);d.userData.lL.rotation.x=d.userData.lR.rotation.x=-1.4;d.userData.aL.rotation.x=d.userData.aR.rotation.x=-.95;q.add(d);d.userData.q.children.forEach(m=>{if(m.material===GLASS)m.visible=false;});
  add(q,geoc('panel',()=>[[rbox(1.1,.3,.34,.09),DK,at(0,-.5,.9,1,1,1,-.5)],[ball,'#58e0d0',at(-.3,-.35,.87,.09)],[ball,'#ff7a6a',at(0,-.35,.87,.09)],[ball,'#ffd23f',at(.3,-.35,.87,.09)]]));
  const gl=add(q,new T.SphereGeometry(1.42,40,28),BUBBLE,0,.1,0);gl.renderOrder=3;
  const prop=add(q,geoc('prop',()=>[[ball,RD,at(0,0,-.05,.16,.16,.26)],...[0,1,2,3].map(i=>[rbox(.24,.56,.05,.02),'#dfe6ea',mul(new M4().makeRotationZ(i*1.5708),at(0,.37,0,1,1,1,0,.5))])]),CLAY,0,-.18,-3.5);
  const hal=[-1,1].map(s=>halo(q,'#fff3d0',2.4,s*.96,1.2,1.4,.7));
  const beams=[-1,1].map(s=>{const g=new T.CylinderGeometry(.22,7.5,30,28,1,true);g.translate(0,-15,0);g.rotateX(-Math.PI/2);const b=new T.Mesh(g,BEAMM);b.position.set(s*.96,1.2,1.3);b.rotation.set(.09,s*.07,0);q.add(b);return b;});
  const sp=new T.SpotLight('#fff1d4',0,85,.56,.6,.9);sp.position.set(0,1.4,1.2);sp.target.position.set(0,-1.2,18);q.add(sp,sp.target);
  const fill=new T.PointLight('#d8f2ff',26,13,1.4);fill.position.set(0,4.6,-5);const cab=new T.PointLight('#fff0d8',2.6,2.3,1);cab.position.set(0,.95,1);q.add(fill,cab);
  return{o,q,props:[prop],hal,beams,sp,lens,d,fill};}
const BEAMM=beamMat('#fff0d0',.13);
