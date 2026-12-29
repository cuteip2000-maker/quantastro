/* 路邊的東西：真實大小的石頭、螺絲、水管、玻璃罩小苗，對小車來說都是巨物 */
const HITS=[]; /* 會撞到的東西 [x,z,半徑] */
const AOS=[],LIT=[]; /* 貼地陰影、地上的燈光 */
function rockGeo(seed,det=4){const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,v=new T.Vector3(),r=rng(seed*91+7),cut=[];for(let i=0;i<9;i++)cut.push([new T.Vector3(r()*2-1,r()*1.6-.6,r()*2-1).normalize(),.62+r()*.3]);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let k=1;for(const[n,d]of cut){const q=v.dot(n);if(q>0)k=Math.min(k,d/q);}k*=1+fbm(v.x*2.2+seed,v.y*2.2+v.z*1.7,3)*.16;v.multiplyScalar(k);p.setXYZ(i,v.x,v.y,v.z);}
  /* 共用頂點的平滑法線 */
  g.computeVertexNormals();const N=g.attributes.normal,M=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*1e3)).join();const a=M.get(k)||[0,0,0,[]];a[0]+=N.getX(i);a[1]+=N.getY(i);a[2]+=N.getZ(i);a[3].push(i);M.set(k,a);}
  for(const a of M.values()){const l=1/Math.hypot(a[0],a[1],a[2]);for(const i of a[3])N.setXYZ(i,a[0]*l,a[1]*l,a[2]*l);}return g;}
const rockMat=()=>once('rock',()=>patch(new T.MeshStandardMaterial({roughness:.9}),{uni:{tR:{value:TX.rock},tS:{value:TX.sand}},pars:`uniform sampler2D tR,tS;
  vec3 tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(tR,p.zy).rgb*w.x+texture2D(tR,p.xz).rgb*w.y+texture2D(tR,p.xy).rgb*w.z;}`,
  frag:`{vec3 n=normalize(vWN);vec3 c=tri(vWP*.36,n);vec3 g=mix(vec3(.10,.047,.034),vec3(.50,.27,.17),smoothstep(.1,.85,c.r));g*=.75+.5*n3(vWP*.7);float k=smoothstep(.45,.85,n.y+(n3(vWP*5.)-.5)*.6);diffuseColor.rgb=mix(g,mix(vec3(.16,.06,.03),vec3(.58,.27,.13),texture2D(tS,vWP.xz*.19).r),k*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.70,.78),smoothstep(.55,.9,n.y+(n3(vWP*3.)-.5)*.7)*frost*.8);}`,
  norm:`{float f=1.-smoothstep(10.,36.,length(vWP-cameraPosition));vec3 n=normalize(vWN);float e=.03,h=tri(vWP*.36,n).g;vec3 g=vec3(dot(tri((vWP+vec3(e,0,0))*.36,n),vec3(.33))-h,dot(tri((vWP+vec3(0,e,0))*.36,n),vec3(.33))-h,dot(tri((vWP+vec3(0,0,e))*.36,n),vec3(.33))-h)/e;normal=normalize((viewMatrix*vec4(normalize(n-(g-n*dot(g,n))*f*.13),0.)).xyz);}`}));

function rocks(hi){const G=new T.Group(),m=rockMat(),R=rng(LV.seed),geo=[1,2,3,4].map(i=>once('rg'+i,()=>rockGeo(i,touch?4:5))),geoS=[5,6].map(i=>once('rs'+i,()=>rockGeo(i,1))),L=[[],[],[],[]],S=[[],[]],o=new T.Object3D();
  const put=(x,z,s,big)=>{const y=height(x,z);o.position.set(x,y+s*(big?.18:.1),z);o.rotation.set((R()-.5)*.7,R()*6.28,(R()-.5)*.7);o.scale.set(s*(.8+R()*.5),s*(.65+R()*.55),s*(.8+R()*.5));o.updateMatrix();(big?L[Math.floor(R()*4)]:S[Math.floor(R()*2)]).push(o.matrix.clone());if(big){AOS.push([x,z,s*1.55,.95]);HITS.push([x,z,s*.92]);}};
  const free=(x,z,r)=>Math.hypot(x-HOUSE.x,z-HOUSE.z)>5+r&&Math.hypot(x-PARK.x,z-PARK.z)>5+r&&!KEEP.some(k=>Math.hypot(x-k[0],z-k[1])<k[2]+r)&&!HITS.some(k=>Math.hypot(x-k[0],z-k[1])<(k[2]+r)*.8);
  for(let i=0;i<150;i++){const s=R()*(LEN+22)-8,sd=R()<.5?-1:1,r=.45+R()**3*1.9,d=sd*(2.5+r*1.05+R()*7.5),x=cx(clp(s,0,LEN))+d,z=-s;if(free(x,z,r))put(x,z,r,1);}
  for(let i=0;i<(hi?120:60);i++){const s=R()*190-10,d=(R()<.5?-1:1)*(13+R()*34);put(cx(clp(s,0,LEN))+d,-s,1.2+R()*3.4,1);HITS.pop();AOS.pop();}
  for(let i=0;i<(hi?2600:900);i++){const s=R()*(LEN+20)-8,d=(R()+R()+R()-1.5)*8.5,a=Math.abs(d),x=cx(clp(s,0,LEN))+d,r=a<1.6?.02+R()*.05:.04+R()**4*.3;{const I=iceAt(s);if(I&&Math.abs(s-I.s)<I.l*1.25&&a<I.w*1.35)continue;}if(Math.hypot(x-HOUSE.x,-s-HOUSE.z)<2.6)continue;put(x,-s,r,0);if(r>.1)AOS.push([x,-s,r*1.7,.6]);}
  L.concat(S).forEach((l,i)=>{const q=new T.InstancedMesh(i<4?geo[i]:geoS[i-4],m,l.length);l.forEach((M,j)=>q.setMatrixAt(j,M));q.castShadow=q.receiveShadow=true;q.frustumCulled=false;G.add(q);});return G;}
/* 不能放石頭的地方 */
const KEEP=[],JA=[];const onRoad=(s,d)=>[cx(s)+d,-s];

const PM={};function mats(){Object.assign(PM,{white:std('#e9e2d6',.5),steel:std('#b9b4ae',.32,1,{dust:.9}),dark:std('#33302f',.6),gold:std('#d79a3a',.28,1,{dust:.7}),orange:std('#e0672a',.5),teal:std('#2f9a94',.5),yellow:std('#e9b23a',.5),
  glass:patch(new T.MeshPhysicalMaterial({color:'#dfeee6',roughness:.04,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.5}),{light:'{float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.8);diffuseColor.a=mix(.12,.85,fr);outgoingLight+=sunC*pow(max(dot(normalize(vWP-cameraPosition),SUN),0.),6.)*fr*.5;}'}),
  leaf:patch(new T.MeshStandardMaterial({color:'#4f8f2c',roughness:.55,side:T.DoubleSide}),{frag:'diffuseColor.rgb*=.7+.6*n3(vWP*4.);',light:'outgoingLight+=diffuseColor.rgb*vec3(1.2,1.15,.35)*sunC*(.1+.4*pow(max(dot(normalize(vWP-cameraPosition),SUN),0.),2.));'}),
  tom:patch(new T.MeshPhysicalMaterial({color:'#d3200f',roughness:.28,clearcoat:.6,clearcoatRoughness:.2}),{light:'outgoingLight+=vec3(.5,.06,.02)*sunC*.12*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);'}),soil:std('#3a2114',.95,0,{}),red:std('#c22f22',.42,0,{dust:.8}),cloth:std('#4b6fb5',.7),pink:std('#f08aa0',.55),cream:std('#fff0d6',.6,0,{dust:.3}),gnut:patch(new T.MeshStandardMaterial({color:'#ffc53a',roughness:.2,metalness:1,emissive:'#ff9a10',emissiveIntensity:.55})),crys:patch(new T.MeshPhysicalMaterial({color:'#a9d3ee',roughness:.12,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.4}),{frag:'diffuseColor.rgb*=.55+.7*n3(vWP*3.);',light:'outgoingLight+=vec3(.35,.6,.8)*sunC*(.12+.45*pow(max(dot(normalize(vWP-cameraPosition),SUN),0.),3.));'})});}
function leafGeo(l,w){const g=new T.PlaneGeometry(w,l,4,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=clp(p.getY(i)/l+.5),u=p.getX(i)/w*2;const k=Math.sin(PI*Math.pow(v,.75))*(1-.18*Math.abs(Math.sin(v*13)));p.setXYZ(i,u*w*.5*k,v*l,-v*v*l*.45+Math.abs(u)*k*w*.16);}g.computeVertexNormals();return g;}
/* 玻璃罩裡的番茄苗 */
function jar(sz,seed,fruit){const r=rng(seed*31+3),P=[],H=1.45+r()*.5;P.push([at(cyl(1.06,1.2,.6,36),0,-.08,0),PM.white],[at(tor(1.07,.045,40),0,.23,0,PI/2),PM.teal],[at(cyl(.96,.96,.05,30),0,.23,0),PM.soil],[at(cyl(.16,.2,.12,16),0,H+.93,0),PM.teal],[at(ball(.11,12),0,H+1.05,0),PM.teal]);
  for(let b=0;b<3;b++){const a=b*2.1+r(),top=[Math.cos(a)*.32,H*(.72+r()*.32),Math.sin(a)*.32],c=[[Math.cos(a)*.1,.2,Math.sin(a)*.1],[Math.cos(a)*.26,H*.4,Math.sin(a)*.26],top];P.push([tube(c,.032,14,6),PM.leaf]);
    for(let i=0;i<7;i++){const t=.25+i/7*.75,q=new T.Vector3(mix(c[0][0],top[0],t),mix(.2,top[1],t),mix(c[0][2],top[2],t)),y=a+i*2.4,l=.55*(1.15-t*.45)+r()*.15;for(const[k,s]of[[0,1],[.75,.62],[-.75,.62]])P.push([at(leafGeo(l*s,l*.52*s),q.x,q.y,q.z,.95-t*.35,y+k,0),PM.leaf]);}
    if(fruit)P.push([at(ball(.15+r()*.05,16),Math.cos(a+.7)*.5,H*(.34+r()*.25),Math.sin(a+.7)*.5),PM.tom]);}
  for(let i=0;i<4;i++){const a=i*PI/2+.5,c=Math.cos(a),s=Math.sin(a);P.push([tube([[1,.2],[1.01,H*.5],[1,H-.05],[.95,H+.3],[.78,H+.6],[.5,H+.8],[.12,H+.92]].map(([r,y])=>[c*r,y,s*r]),.022,28,6),PM.white]);}
  if(LV.night){P.push([at(ball(.13,14),0,H+.55,0),W.jarL],[at(cyl(.012,.012,.3,5),0,H+.76,0),PM.dark]);}
  const g=build(P),d=new T.Mesh(lathe([[1,.2],[1,H-.05],[.95,H+.3],[.78,H+.6],[.5,H+.8],[.12,H+.9],[0,H+.9]],40),PM.glass);d.renderOrder=3;g.add(d);g.scale.setScalar(sz);return g;}
function bolt(m=PM.steel){const P=[[at(cyl(.62,.62,.42,6),0,1.75,0),m],[at(cyl(.7,.7,.08,28),0,1.5,0),m],[at(cyl(.33,.33,1.5,18),0,.75,0),m]];for(let i=0;i<12;i++)P.push([at(tor(.33,.035,18),0,.08+i*.085,0,PI/2+.05),m]);return build(P);}
function nut(m=PM.steel){const s=new T.Shape();for(let i=0;i<6;i++)s[i?'lineTo':'moveTo'](Math.cos(i*PI/3)*.7,Math.sin(i*PI/3)*.7);const h=new T.Path();h.absarc(0,0,.36,0,7,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:.42,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:20});g.rotateX(-PI/2);return build([[g,m]]);}
function wrench(){const s=new T.Shape();s.moveTo(-3,-.28);s.lineTo(2.6,-.22);s.quadraticCurveTo(3,-.75,3.6,-.75);s.lineTo(4.15,-.62);s.lineTo(3.55,-.32);s.lineTo(3.55,.32);s.lineTo(4.15,.62);s.lineTo(3.6,.75);s.quadraticCurveTo(3,.75,2.6,.22);s.lineTo(-3,.28);s.absarc(-3.5,0,.68,.42,PI*2-.42,false);const h=new T.Path();h.absarc(-3.5,0,.36,0,7,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:.16,bevelSize:.06,bevelThickness:.06,bevelSegments:4,curveSegments:20});g.rotateX(-PI/2);return build([[g,PM.steel]]);}
function put(G,o,x,z,ry=0,dy=0,hit=0,ao=0,rx=0,rz=0){o.position.set(x,height(x,z)+dy,z);o.rotation.set(rx,ry,rz);G.add(o);KEEP.push([x,z,Math.max(hit,ao*.8,.5)]);if(hit)HITS.push([x,z,hit]);if(ao)AOS.push([x,z,ao,.9]);return o;}

/* 冰晶、齒輪、彈簧、氣球 */
function crystal(seed){const r=rng(seed*57+1),P=[];for(let i=0;i<7;i++){const h=.7+r()*2.1*(i?1:1.3),w=.16+r()*.2,a=r()*6.28,t=i?.25+r()*.45:.08;const g=cyl(w*.92,w,h,6);const c=cyl(0,w*.92,w*1.5,6);const q=merge([at(g,0,h/2,0),at(c,0,h+w*.75,0)]);P.push([at(q,Math.cos(a)*t*.8,-.2,Math.sin(a)*t*.8,Math.sin(a)*t,0,-Math.cos(a)*t),PM.crys]);}
  for(const[g]of P){const f=g.index?g.toNonIndexed():g;f.computeVertexNormals();}return build(P);}
function gearGeo(R=1,n=12,d=.28){const s=new T.Shape(),k=n*4;for(let i=0;i<k;i++){const a=(i+.5)/k*PI*2,q=i%4<2?R:R*.78;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}const h=new T.Path();h.absarc(0,0,R*.3,0,7,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:d,bevelSize:R*.035,bevelThickness:R*.035,bevelSegments:2,curveSegments:18});g.translate(0,0,-d/2);return g;}
const springGeo=(R,h,n,r)=>{const p=[];for(let i=0;i<=n*12;i++){const a=i/12*PI*2;p.push([Math.cos(a)*R,i/(n*12)*h,Math.sin(a)*R]);}return tube(p,r,n*14,7);};
function balloons(x,y,z,n,seed){const r=rng(seed),P=[],c=[PM.red,PM.yellow,PM.teal,PM.pink,PM.cloth];for(let i=0;i<n;i++){const a=i/n*6.28,X=Math.cos(a)*.42*(n>1),Z=Math.sin(a)*.42*(n>1),Y=2.1+r()*.9;P.push([at(ball(.34,22),X,Y,Z,0,0,0,[1,1.18,1]),c[(i+seed)%5]],[at(cyl(.0,.06,.09,8),X,Y-.42,Z),c[(i+seed)%5]],[tube([[0,.1,0],[X*.5,Y*.5,Z*.5],[X,Y-.42,Z]],.008,10,4),PM.dark]);}P.push([at(rockGeo(5,1),0,.05,0,0,0,0,.2),rockMat()]);const g=build(P);g.position.set(x,y,z);JA.push({o:g,k:'sway',p:seed});return g;}

function props(){const G=new T.Group(),r=rng(LV.seed+3);let x,z;for(const b of BOOTS)for(const k of[-.6,0,.6])AOS.push([b.x+b.s*k,b.z-b.c*k,.85,.42]);
  const seat=(s,d,r)=>{const[x,z]=onRoad(s,d);let lo=9;for(let j=0;j<8;j++)lo=Math.min(lo,height(x+Math.cos(j*.785)*r,z+Math.sin(j*.785)*r));return[x,z,Math.max(lo+.02-height(x,z),-.5)];};
  const jarAt=([s,d,k,f],i)=>{const[x,z,dy]=seat(s,d,1.2*k);put(G,jar(k*1.05,i+1,f),x,z,i,dy,1.2*k,2.5*k);if(LV.night)LIT.push([x,z,3.6*k,.95]);};
  /* 太陽能板跳台（先放，別的東西才會避開） */
  for(const R of RAMPS){const w=R.w*2,l=R.b-R.a,a=Math.atan2(R.h,l),L=Math.hypot(l,R.h),m=once('solar',()=>patch(new T.MeshStandardMaterial({roughness:.22,metalness:.35,map:canvasTex(256,384,(c,w,h)=>{c.fillStyle='#14233f';c.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<6;j++){const g=c.createLinearGradient(i*64,j*64,i*64+64,j*64+64);g.addColorStop(0,'#1d3a68');g.addColorStop(1,'#12264a');c.fillStyle=g;c.fillRect(i*64+3,j*64+3,58,58);}c.fillStyle='#c9ced4';for(let i=0;i<8;i++)c.fillRect(i*32+15,0,1.6,h);})}),{dust:.9}));
    const g=new T.Group(),p=new T.Mesh(at(new T.PlaneGeometry(w-.1,L-.1),0,.012,0,-PI/2),m);p.receiveShadow=true;g.add(p,build([[at(rbox(w,.1,L,.04,2),0,-.05,0),PM.steel]]));g.position.set(R.x,R.y+R.h/2,-(R.a+R.b)/2);g.rotation.x=a;G.add(g);KEEP.push([R.x,-(R.a+R.b)/2,2.2],[R.x,-R.b-4.5,2.6]);
    const q=new T.Mesh(rockGeo(3,5),rockMat());q.castShadow=q.receiveShadow=true;q.scale.set(1.15,.5,.5);q.position.set(R.x,R.y+R.h-.48,-R.b+.55);G.add(q);AOS.push([R.x,-R.b+.6,1.7,1]);}
  for(const[s,d]of LV.nuts){const[x,z]=onRoad(s,d);KEEP.push([x,z,1.1]);}
  /* 登陸艇的腳墊 */
  for(const[s,d]of LV.pads){[x,z]=onRoad(s,d);const P=[[lathe([[0,-.1],[2.9,.0],[3.5,.45],[3.62,.75],[3.5,.78],[3.2,.5],[2.2,.38],[0,.42]],48),PM.gold],[at(ball(.62,24),0,.75,0),PM.steel],[at(cyl(.42,.42,30,24),4.9,14.5,-2.2,-.14,0,-.33),PM.white],[at(cyl(.5,.5,.5,24),.55,2.2,-.25,-.14,0,-.33),PM.orange]];for(let i=0;i<3;i++)P.push([at(tor(.5,.05,28),1+i*.18,3.4+i*.5,-.45-i*.07,PI/2-.14,0,-.33),PM.gold]);const g=build(P);if(d<0)g.scale.x=-1;put(G,g,x,z,0,-.1,3.4,5);if(d<0)g.children.forEach(c=>c.material.side=T.DoubleSide);}
  /* 水管：半埋在路邊，偶爾橫過路面當小顛簸 */
  const hose=(l,m,r)=>{const p=l.map(([s,d])=>{const[x,z]=onRoad(s,d);return new T.Vector3(x,height(x,z),z);});const c=new T.CatmullRomCurve3(p),q=[];for(let i=0;i<=90;i++){const v=c.getPoint(i/90);v.y=height(v.x,v.z)+r*.3;q.push(v);AOS.push([v.x,v.z,r*2.6,.6]);}G.add(build([[tube(q,r,260,10),m]]));};
  if(LV.items){ /* 第一趟：手排的位置。小苗對應影片裡比車高的蕨類 */
    [[6,-4.4,1,1],[9,4.6,.85,0],[23,4.3,1.1,1],[31,-4.6,.8,0],[47,4.4,1.05,1],[51,5.9,.7,0],[62,-4.5,1.15,1],[88,4.6,1.1,1],[91,-4.9,.75,0],[103,-4.3,1.05,1],[106.500,-5.9,.72,0]].forEach(jarAt);
    hose([[-6,3.2],[4,2.9],[14,3.3],[20,2.5],[25.500,.6],[27,-1.6],[31,-3],[36,-3.6],[43,-3.3],[50,-3.1]],PM.teal,.13);
    hose([[52,-3.4],[55,-2.2],[57.500,.2],[59,2.3],[64,3.3],[74,3],[84,2.9],[96,3.2],[108,3.1],[116,3.4]],PM.yellow,.1);
    [x,z]=onRoad(21.500,-3.7);put(G,bolt(),x,z,0,.45,.6,1.6,.35,1.25);[x,z]=onRoad(25.500,-3.6);put(G,nut(),x,z,.4,.02,.7,1.2,.1);[x,z]=onRoad(55,2.9);put(G,wrench(),x+1.2,z,.75,.22,0,1.8,0,.12);HITS.push([x+.3,z+.9,.7]);[x,z]=onRoad(97,3.2);put(G,bolt(),x,z,1,-.35,.7,1.6,.12,-.2);[x,z]=onRoad(84.500,-3);put(G,nut(),x,z,1,.1,.7,1.2,.5,.3);
  }else{
    const cr=LV.len*.34+r()*8,cr2=LV.len*.7+r()*6,side=r()<.5?1:-1,H=(a,b,c,sd)=>{const l=[];for(let s=a;s<=b;s+=9)l.push([s,(s<c?sd:-sd)*(3+r()*.4)]);return l;};
    hose(H(-6,LEN*.52,cr,side),PM.teal,.12);hose(H(LEN*.5,LEN-3,cr2,-side),LV.scene==='ice'?PM.cloth:PM.yellow,.1);
    let sd=side,i=0;for(let s=6;s<LEN-9;s+=5.2+r()*3.6,i++){sd=-sd;const d=sd*(4.2+r()*.9),k=.75+r()*.4;if(KEEP.some(q=>Math.hypot(cx(s)+d-q[0],-s-q[1])<q[2]+1.3))continue;[x,z]=onRoad(s,d);const y0=height(x,z);
      if(LV.scene==='ice'&&i%3){put(G,crystal(i+1),x,z,i,-.1,.75,1.7).scale.setScalar(.8+k*.5);continue;}
      if(LV.scene==='part'&&i%4){const w=i%4,e=r()*6;if(w===1){const g=build([[gearGeo(1.25,14,.32),r()<.5?PM.steel:PM.gold]]);put(G,g,x,z,e,.62,.9,1.9,-.3,.2);}else if(w===2)put(G,build([[springGeo(.45,1.9,6,.075),PM.steel]]),x,z,e,-.12,.5,1.2,.12,.1);else put(G,r()<.5?bolt():nut(),x,z,e,-.15,.65,1.4,.15,.12);continue;}
      if(LV.scene==='party'&&i%2){G.add(balloons(x*1,y0,z,3,i+2));AOS.push([x,z,.7,.7]);HITS.push([x,z,.3]);KEEP.push([x,z,.9]);continue;}
      jarAt([s,d,k,r()<.6],i);}
    if(LV.scene==='part'){[x,z]=onRoad(LEN*.47,sd*3.5);put(G,wrench(),x,z,.9,.22,0,1.8,0,.12);}}
  /* 路邊小燈；生日那趟掛三角旗 */
  const tops=[[],[]];for(let s=4,i=0;s<LEN-6;s+=LV.night?6.5:9,i++){const d=(i%2?-1:1)*2.35;if(RAMPS.some(r=>s>r.a-4&&s<r.b+8)||(iceAt(s)&&Math.abs(iceAt(s).s-s)<iceAt(s).l*1.35))continue;[x,z]=onRoad(s,d);const g=build([[at(cyl(.028,.035,.85,8),0,.42,0),PM.dark],[at(cyl(.13,.05,.09,14),0,.93,0),PM.orange]]);const b=new T.Mesh(ball(.055,10),W.lamp);b.position.y=.87;g.add(b);put(G,g,x,z,0,-.04,.12,.35);LIT.push([x,z,2.6,.9]);tops[i%2].push(g.position.clone());}
  if(LV.scene==='party'){const c=[PM.red,PM.yellow,PM.teal,PM.pink,PM.cloth],P=[];let n=0;for(const t of tops)for(let i=0;i<t.length-1;i++){const a=t[i],b=t[i+1];if(a.z-b.z>20)continue;const q=[];for(let j=0;j<=12;j++){const v=a.clone().lerp(b,j/12);v.y+=.92-Math.sin(PI*j/12)*.34;q.push(v);if(j&&j<12){const f=new T.BufferGeometry().setFromPoints([[-.17,0,0],[.17,0,0],[0,-.32,0],[.17,0,0],[-.17,0,0],[0,-.32,0]].map(p=>new T.Vector3(...p)));f.computeVertexNormals();f.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(12),2));P.push([at(f,v.x,v.y,v.z,0,Math.atan2(b.x-a.x,b.z-a.z)+PI/2),c[n++%5]]);}}P.push([tube(q,.01,20,4),PM.dark]);}P.length&&G.add(build(P));}
  /* 金色螺帽 */
  LV.nuts.forEach(([s,d],i)=>{const[x,z]=onRoad(s,d),g=nut(PM.gnut);g.scale.setScalar(.36);g.position.set(x,solid(x,z)+.42,z);G.add(g);JA.push({o:g,k:'nut',i,x,z,y:g.position.y,on:1});LIT.push([x,z,1,.5]);});
  return G;}

/* 遠方的火星基地，只看得到霧裡的輪廓和燈 */
function base(){const m=once('base',()=>std('#cbb8a4',.8,0,{dust:.8})),w=W.win,P=[],Q=(g,...a)=>P.push([at(g,...a),m]),L=(...a)=>P.push([at(new T.PlaneGeometry(1,1),...a),w]);
  Q(ball(15,40),-22,2,-168);Q(cyl(16,17,4,48),-22,3,-168);Q(cyl(7,7,34,32),6,8,-176,0,0,PI/2);Q(ball(7,28),23,8,-176);Q(cyl(6,6.500,15,36),36,10,-160);Q(lathe([[6.300,0],[6.200,2],[4,4.600],[0,5.400]],36),36,17,-160);Q(cyl(.35,.5,34,10),50,20,-170);Q(tor(4,.3,24),50,34,-170,.4);Q(cyl(3,3,16,24),-46,6,-150,PI/2,0,.4);
  for(let i=0;i<9;i++)L(-30+i*2,4,-151.2-Math.abs(i-4)*.3,0,0,0,[1.1,1.4,1]);for(let i=0;i<6;i++)L(-4+i*4,9,-168.900,0,0,0,[1.9,1.3,1]);for(let i=0;i<4;i++)for(let j=0;j<2;j++)L(32.500+i*2.300,9+j*4,-153.500-Math.abs(i-1.5)*-.2+.4,0,0,0,[1,1.5,1]);const g=build(P,false);g.position.z=118-LEN;return g;}

/* 小屋：五種外殼，門、門燈、石板和信箱共用 */
const pane=()=>once('pane',()=>patch(new T.MeshPhysicalMaterial({color:'#1c2126',roughness:.1,metalness:.3,clearcoat:1,emissive:'#fff',emissiveIntensity:0,envMapIntensity:1.4,emissiveMap:canvasTex(256,256,(c,w,h)=>{const g=c.createRadialGradient(128,90,10,128,120,170);g.addColorStop(0,'#fff0c4');g.addColorStop(.5,'#ffbe62');g.addColorStop(1,'#c8641f');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#5a2410';c.fillRect(122,0,12,h);c.fillRect(0,122,w,12);c.fillStyle='#d8683a';c.beginPath();c.moveTo(0,0);c.lineTo(90,0);c.quadraticCurveTo(60,120,0,150);c.fill();c.beginPath();c.moveTo(256,0);c.lineTo(166,0);c.quadraticCurveTo(196,120,256,150);c.fill();})})));
const shellM=(k,c,o={})=>once('sh'+k,()=>patch(new T.MeshPhysicalMaterial({color:c,roughness:.4,clearcoat:.35,clearcoatRoughness:.35,...o}),{dust:1.05}));
/* 圓窗：外框＋玻璃 */
const port=(P,r,x,y,z,ry=0,m=PM.orange,rx=0)=>{const o=(g,d)=>{const v=new T.Vector3(0,0,d).applyEuler(new T.Euler(rx,ry,0,'YXZ'));return at(g,x+v.x,y+v.y,z+v.z,rx,ry);};P.push([o(tor(r,.06,30),.02),m],[o(new T.CircleGeometry(r,30),.03),pane()]);};
const sign=(k,w,h,bg,fg,t,f)=>once('lb'+k,()=>patch(new T.MeshStandardMaterial({roughness:.55,map:canvasTex(w,h,c=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.font=`900 ${f}px "Chiron GoRound TC","PingFang TC","Microsoft JhengHei",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,h/2+f*.04);})}),{dust:.6}));
const SHELL={
helmet(G,P){const R=2.35,cy=1.45,shell=once('shell',()=>patch(new T.MeshPhysicalMaterial({color:'#efe7da',roughness:.38,clearcoat:.35,clearcoatRoughness:.35}),{dust:1.15,frag:'{float a=n3(vWP*vec3(9.,60.,9.));diffuseColor.rgb*=1.-.35*smoothstep(.8,.9,a)*n3(vWP*2.);}'}));
  const sph=(ax,ay,r)=>new T.Vector3(Math.sin(ax)*Math.cos(ay)*r,cy+Math.sin(ay)*r,Math.cos(ax)*Math.cos(ay)*r);
  P.push([at(new T.SphereGeometry(R,64,44),0,cy,0),shell]);
  /* 面罩：超橢圓形的一片球面 */
  const se=(a,k)=>{const c=Math.cos(a),s=Math.sin(a),e=.62;return[Math.sign(c)*Math.abs(c)**e*k*1.0,.46+Math.sign(s)*Math.abs(s)**e*k*.40];};
  const vis=(r,n=30,m=72)=>{const v=[],u=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const[x,y]=se(j/m*PI*2,i/n),q=sph(x,y,r+.07*(1-(i/n)**4));v.push(q.x,q.y,q.z);u.push(x*.5+.5,(y-.46)/.8+.5);if(i<n&&j<m){const a=i*(m+1)+j;I.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();return g;};
  const rim=[];for(let j=0;j<90;j++){const[x,y]=se(j/90*PI*2,1.03);rim.push(sph(x,y,R+.03));}P.push([tube(rim,.1,180,10,true),PM.orange]);
const pic=()=>canvasTex(1024,512,(c,w,h)=>{let g=c.createRadialGradient(w*.5,h*.38,20,w*.5,h*.5,w*.55);g.addColorStop(0,'#fff0c4');g.addColorStop(.45,'#ffbe62');g.addColorStop(1,'#b8541c');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#5a2410';c.fillRect(0,h*.79,w,9);c.fillRect(w*.58,h*.40,w*.26,8);
    const pot=(x,y,k)=>{c.fillStyle='#6e2c14';c.fillRect(x-17*k,y-30*k,34*k,30*k);c.strokeStyle='#3c4a14';c.lineWidth=6*k;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(x,y-28*k);c.quadraticCurveTo(x+i*13*k,y-80*k,x+i*28*k,y-(92-Math.abs(i)*15)*k);c.stroke();c.beginPath();c.fillStyle='#46561a';c.ellipse(x+i*28*k,y-(92-Math.abs(i)*15)*k,15*k,9*k,i*.5,0,7);c.fill();}};pot(w*.22,h*.79,1.5);pot(w*.8,h*.40,.8);
    c.fillStyle='#7a3015';for(let i=0;i<7;i++)c.fillRect(w*.60+i*19,h*.40-34-(i*37%17),13,34+(i*37%17));c.strokeStyle='#5a2410';c.lineWidth=6;c.beginPath();c.moveTo(w*.46,0);c.lineTo(w*.46,h*.2);c.stroke();c.fillStyle='#fffbe6';c.beginPath();c.arc(w*.46,h*.25,30,0,7);c.fill();c.fillStyle='#5a2410';c.beginPath();c.moveTo(w*.46-46,h*.22);c.lineTo(w*.46+46,h*.22);c.lineTo(w*.46+16,h*.14);c.lineTo(w*.46-16,h*.14);c.fill();
    c.fillStyle='#8a3a18';c.fillRect(w*.38,h*.62,w*.17,10);c.fillRect(w*.40,h*.62,9,h*.17);c.fillRect(w*.53,h*.62,9,h*.17);});
  W.visor=once('visor',()=>patch(new T.MeshPhysicalMaterial({color:'#7a4312',metalness:.75,roughness:.12,clearcoat:1,clearcoatRoughness:.05,emissive:'#ffffff',emissiveMap:pic(),emissiveIntensity:0,envMapIntensity:1.5})));const V=new T.Mesh(vis(R+.05),W.visor);G.add(V);
  for(const s of[-1,1])P.push([at(cyl(.62,.7,.3,32),s*(R-.02),cy+.35,-.25,0,0,s*PI/2),PM.white],[at(cyl(.4,.4,.36,28),s*(R+.03),cy+.35,-.25,0,0,s*PI/2),PM.orange],[at(cyl(.12,.12,.42,16),s*(R+.05),cy+.35,-.25,0,0,s*PI/2),PM.steel]);
  P.push([at(tor(R*.985,.13,64),0,.12,0,PI/2),PM.steel]);
  P.push([at(cyl(.035,.05,1.5,8),-1.2,cy+2.55,-.5,0,0,.12),PM.steel],[at(ball(.1,14),-1.29,cy+3.32,-.5),PM.orange],[at(cyl(.2,.24,.75,18),1.05,cy+2.25,-.55),PM.dark],[at(cyl(.32,.32,.07,20),1.05,cy+2.68,-.55),PM.orange]);
  return{DZ:R+.18,A:[-1.29,4.7,-.5],r:2.75,ao:3.9};},
/* 罐頭冰店：打開的舊罐頭 */
can(G,P){const R=1.95,H=3.5,tin=shellM('tin','#c9c6c2',{metalness:.85,roughness:.3}),wrap=once('wrap',()=>patch(new T.MeshStandardMaterial({roughness:.5,map:canvasTex(2048,512,(c,w,h)=>{c.fillStyle='#f6efe0';c.fillRect(0,0,w,h);c.fillStyle='#3f9ec4';c.fillRect(0,0,w,70);c.fillRect(0,h-70,w,70);for(let i=0;i<32;i++){c.beginPath();c.arc(i*64+32,70,32,0,PI);c.fill();}
    for(const x of[w*.02,w*.27,w*.52,w*.77]){c.fillStyle='#d8432f';c.beginPath();c.arc(x+60,184,92,0,7);c.fill();c.fillStyle='#fff8ea';c.font='900 132px "Chiron GoRound TC","PingFang TC","Microsoft JhengHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('冰',x+60,191);}})}),{dust:.9}));
  P.push([at(cyl(R,R,H,64),0,H/2-.1,0),tin],[at(cyl(R+.015,R+.015,1.75,64,true),0,2.12,0,0,-.35),wrap]);for(const y of[.35,.62,.89])P.push([at(tor(R+.01,.045,64),0,y,0,PI/2),tin]);P.push([at(tor(R+.02,.09,64),0,H-.1,0,PI/2),tin],[at(tor(R+.02,.09,64),0,.05,0,PI/2),tin]);
  /* 掀開的蓋子和拉環 */P.push([at(cyl(R-.04,R-.04,.07,56),0,H+1.05,-1.45,1.0),tin],[at(tor(R-.25,.035,56),0,H+1.08,-1.40,1.0+PI/2),tin],[at(tor(.38,.07,26),0,H+1.05+.62,-.62,1.0+PI/2),tin]);
  /* 剉冰和櫻桃 */P.push([at(ball(1.55,34),0,H-.15,.0,0,0,0,[1,.72,1]),once('snow',()=>patch(new T.MeshStandardMaterial({color:'#eef6fb',roughness:.85}),{frag:'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.10,.08),smoothstep(.35,.6,(vWP.y-uGY-3.95)+n3(vWP*2.2)*.75-.1));'}))],[at(ball(.24,18),.1,H+1.1,.2),PM.tom]);
  for(const s of[-1,1])port(P,.34,Math.sin(s*.72)*R,2.05-.55,Math.cos(s*.72)*R,s*.72,PM.teal);
  /* 門上的條紋雨棚 */for(let i=0;i<9;i++)P.push([at(rbox(.22,.035,.8,.012,1),-.88+i*.22,1.98,R+.42,.38),i%2?PM.cream:PM.red]);
  return{DZ:R+.18,A:[-1.75,H+.1,.4],r:2.35,ao:3.3};},
/* 工具箱修車行 */
toolbox(G,P){const red=shellM('red','#c2321f'),D=1.35;P.push([at(rbox(5,2.35,2.7,.16,4),0,1.1,0),red],[at(rbox(5.08,.12,2.78,.05,2),0,2.3,0),PM.steel],[at(rbox(4.9,.75,2.5,.3,5),0,2.65,0),red],[at(rbox(5.1,.2,2.8,.07,2),0,.06,0),PM.dark]);
  for(const s of[-1,1]){P.push([at(rbox(.2,.7,.2,.05,2),s*1.1,3.2,0),PM.steel],[at(rbox(.5,.62,.1,.04,2),s*1.55,2.32,D+.05),PM.steel],[at(cyl(.09,.09,.16,14),s*1.55,2.2,D+.1,PI/2),PM.gold]);port(P,.38,s*1.55,1.28,D+.01,0,PM.yellow);}P.push([at(cyl(.17,.17,2.6,22),0,3.55,0,0,0,PI/2),PM.dark]);
  P.push([at(rbox(1.9,.62,.1,.05,2),0,2.75,D+.0),PM.yellow],[at(new T.PlaneGeometry(1.7,.46),0,2.75,D+.056),sign('fix',512,140,'#f2c04a','#3a1a10','修車行',112)],[at(gearGeo(.72,12,.16),-2.2,3.25,.7,0,.2),PM.gold],[at(gearGeo(.46,9,.16),-1.35,3.45,.72,0,.2,.3),PM.steel],[at(springGeo(.2,1,6,.03),2.05,3.0,.3),PM.steel],[at(ball(.2,14),2.05,4.08,.3),PM.orange]);
  return{DZ:D+.18,A:[-2.2,3.95,.6],r:2.5,ao:3.7,box:1};},
/* 靴子屋：太空人的舊靴子 */
boot(G,P){const R=1.5,m=shellM('boot','#e8e0d2'),toe=ball(1,48),sole=PM.dark;P.push([at(lathe([[R*.98,0],[R*1.0,1],[R*.95,2.2],[R*1.02,3.4],[R*1.1,3.9],[R*1.02,4.05],[R*.85,3.95],[0,3.8]],52),0,.1,0),m],[at(toe,1.75,.95,0,0,0,0,[2.0,1.15,1.42]),m],[at(rbox(5.35,.42,3.02,.2,4),.98,.12,0),sole]);
  for(let i=0;i<9;i++)P.push([at(rbox(.26,.26,3.14,.06,2),-1.45+i*.6,.02,0),sole]);for(const y of[2.05,3.15])P.push([at(tor(R*1.0,.13,52),0,y,0,PI/2),PM.orange]);P.push([at(tor(R*1.08,.17,52),0,4.0,0,PI/2),PM.cloth]);
  P.push([at(rbox(.6,.42,.16,.05,3),.55,3.15,R*.93,0,.38),PM.steel],[at(rbox(1.3,.16,2.6,.07,3),1.9,2.0,0,0,0,-.18),PM.orange],[at(cyl(.2,.24,.95,18),.55,4.5,-.5),PM.steel],[at(cyl(.34,.34,.07,20),.55,5.0,-.5),PM.orange]);
  port(P,.34,-.45,2.62,Math.sqrt(R*R-.2)*.985,-.3);port(P,.27,.62,2.6,R*.9,.42);port(P,.3,1.95,1.02,1.41,.08,PM.orange,-.06);port(P,.24,2.85,.98,1.18,.42,PM.orange,-.04);
  /* 屋頂：小帳篷 */P.push([at(cyl(.06,1.45,1.1,28),0,4.55,0),PM.red],[at(ball(.12,14),0,5.15,0),PM.gold]);
  return{DZ:R+.2,A:[0,5.15,0],r:1.95,ao:3.2,hits:[[1.9,0,1.7]]};},
/* 火箭屋 */
rocket(G,P){const R=1.55,m=shellM('rk','#f4ecde');P.push([lathe([[R*.75,0],[R*.92,.6],[R,1.7],[R*.98,3.2],[R*.86,4.4]],56),m],[at(lathe([[R*.865,0],[R*.7,.8],[R*.42,1.55],[.12,2.05],[0,2.1]],56),0,4.4,0),PM.red],[at(tor(R*.87,.07,56),0,4.4,0,PI/2),PM.gold],[at(tor(R*.99,.06,56),0,2.25,0,PI/2),PM.red],[at(ball(.14,16),0,6.6,0),PM.gold],[at(cyl(.03,.04,.5,8),0,6.55,0),PM.steel]);
  const s=new T.Shape();s.moveTo(0,.1);s.lineTo(0,2.3);s.quadraticCurveTo(1.0,1.8,1.35,-.15);s.lineTo(.95,-.15);s.quadraticCurveTo(.7,.35,0,.1);const f=new T.ExtrudeGeometry(s,{depth:.16,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:16});f.translate(R*.88,0,-.08);for(const a of[.3,PI-.3,PI/2])P.push([at(f,0,.1,0,0,a),PM.red]);
  port(P,.42,0,3.1,R*.965,0,PM.gold);port(P,.26,.95,2.75,R*.79,.65,PM.gold);port(P,.26,-.95,2.75,R*.79,-.65,PM.gold);port(P,.2,0,4.02,R*.9,0,PM.gold,-.15);
  return{DZ:R+.2,A:[0,6.5,0],r:2.0,ao:3.2};}};
function house(){const G=new T.Group(),P=[];W.visor=null;const I=SHELL[LV.house](G,P),DZ=I.DZ;W.wins=[W.visor?{m:W.visor,a:[.19,.056,.006],b:[.05,.018,.004],e:1.05}:{m:pane(),a:[.012,.015,.02],b:[.01,.008,.005],e:1.15}];W.A=I.A;
  /* 門：拱形門廊 */
  const arch=(w,h)=>{const s=new T.Shape();s.moveTo(-w,0);s.lineTo(-w,h-w);s.absarc(0,h-w,w,PI,0,true);s.lineTo(w,0);s.closePath();return s;},ex=(s,d,b=.03)=>new T.ExtrudeGeometry(s,{depth:d,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:22});
  const fr=arch(.72,1.55);const hole=arch(.52,1.33);fr.holes.push(new T.Path(hole.getPoints(20)));P.push([at(ex(fr,.95),0,-.04,DZ-.95),PM.white]);
  const bk=new T.Mesh(new T.ShapeGeometry(arch(.53,1.34),20),W.inside);bk.position.set(0,0,DZ-.34);G.add(bk);
  const dm=LV.house==='toolbox'||LV.house==='rocket'?PM.teal:PM.red,D=W.door=new T.Group(),dg=ex(arch(.5,1.29),.07,.015);D.add(build([[at(dg,.5,0,0),dm],[at(rbox(.78,.05,.03,.012,2),.46,.34,.1),PM.dark],[at(rbox(.78,.05,.03,.012,2),.46,.92,.1),PM.dark],[at(ball(.045,14),.88,.62,.14),PM.gold],[at(tor(.17,.03,26),.5,.96,.095),PM.gold]]));
  const pw=new T.Mesh(new T.CircleGeometry(.155,26),W.inside);pw.position.set(.5,.96,.098);D.add(pw);D.position.set(-.5,.02,DZ-.12);G.add(D);
  P.push([at(cyl(.09,.13,.12,16),.0,1.72,DZ+.09,.5),PM.dark]);const pl=new T.Mesh(ball(.075,14),W.porch);pl.position.set(0,1.64,DZ+.13);G.add(pl);G.add(build(P));
  const st=once('slab',()=>std('#a08873',.85,0,{dust:.9}));G.add(build([[0,.62,.62],[-.42,1.55,.52],[-1.02,2.32,.46]].map(([x,z,r],i)=>[at(cyl(r,r*1.06,.12,9),x,.02,DZ+z-.1,0,i,0,[1.25,1,.95]),st])));
  G.add(build([[at(cyl(.035,.04,.8,8),1.25,.4,DZ+.95),PM.dark],[at(rbox(.3,.26,.46,.08,3),1.25,.88,DZ+.95),PM.teal],[at(rbox(.03,.2,.05,.01,1),1.42,.98,DZ+.9),PM.orange]]));
  const y=height(HOUSE.x,HOUSE.z);G.position.set(HOUSE.x,y,HOUSE.z);G.rotation.y=HOUSE.yaw;HITS.push([HOUSE.x,HOUSE.z,I.r]);AOS.push([HOUSE.x,HOUSE.z,I.ao,1]);
  W.pl=new T.PointLight('#ffa040',0,9,1.6);W.pl.position.set(0,1.0,DZ+.75);G.add(W.pl);W.DZ=DZ;return G;}
const hw=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),HOUSE.yaw).add(new T.Vector3(HOUSE.x,height(HOUSE.x,HOUSE.z),HOUSE.z)); /* 小屋座標轉世界座標 */
/* 串燈 */
function lights(){const G=new T.Group(),A=hw(...W.A),q=[[EX-3.1,-LEN+3.2],[EX-3.4,-LEN-3.2]].map(([x,z])=>{const y=height(x,z);G.add(build([[at(cyl(.035,.05,2.7,8),x,y+1.3,z),PM.dark]]));HITS.push([x,z,.15]);AOS.push([x,z,.4,.8]);return new T.Vector3(x,y+2.6,z);});const g=[],l=[];
  const span=(a,b)=>{const p=[];for(let i=0;i<=16;i++){const t=i/16,v=a.clone().lerp(b,t);v.y-=Math.sin(PI*t)*.75;p.push(v);if(i&&i<16&&i%2===0)g.push(at(ball(.075,10),v.x,v.y-.1,v.z));}l.push([tube(p,.014,40,5),PM.dark]);};span(A,q[0]);span(A,q[1]);G.add(build(l,false),new T.Mesh(merge(g),W.bulb));return G;}
/* 收件的小居民，每趟戴不同的帽子 */
function folk(hat=LV.id,c=PM.teal){const G=new T.Group(),w=PM.white,P=[[at(rbox(.36,.34,.28,.12,4),0,.36,0),w],[at(rbox(.24,.24,.12,.05,3),0,.38,-.17),c],[at(ball(.27,28),0,.76,0,0,0,0,[1.08,.96,1]),w],[at(cyl(.06,.05,.04,14),.29,.76,0,0,0,PI/2),PM.orange],[at(cyl(.06,.05,.04,14),-.29,.76,0,0,0,PI/2),PM.orange],[at(rbox(.12,.18,.16,.05,3),.1,.1,.02),PM.dark],[at(rbox(.12,.18,.16,.05,3),-.1,.1,.02),PM.dark],...({ice:[[at(cyl(.36,.37,.03,24),0,.98,0,-.1),PM.cloth],[at(cyl(.17,.2,.17,20),0,1.07,-.01,-.1),PM.cloth]],part:[[at(cyl(.33,.33,.03,24),0,.94,.05,.05),PM.yellow],[at(ball(.25,22),0,.94,0,0,0,0,[1,.78,1]),PM.yellow]],lamp:[[at(cyl(.02,.24,.42,18),.05,1.1,-.04,-.25,0,-.35),PM.cloth],[at(tor(.23,.045,20),0,.94,0,PI/2),PM.cream],[at(ball(.06,12),.13,1.29,-.09),PM.cream]],cake:[[at(cyl(.01,.17,.4,18),0,1.18,0,0,0,-.12),PM.pink],[at(ball(.055,12),.025,1.39,0),PM.yellow]]}[hat]||[[at(cyl(.012,.012,.16,6),.1,1.06,0,0,0,-.2),PM.steel],[at(ball(.035,10),.118,1.14,0),PM.orange]])];G.add(build(P));
  const f=new T.Mesh(at(ball(.2,40),0,0,0,0,0,0,[1.06,.78,.72]),once('face',()=>std('#1b1414',.12,0,{})));f.position.set(0,.77,.155);G.add(f);const e=new T.Group();for(const s of[-1,1]){const m=new T.Mesh(at(ball(.034,14),0,0,0,0,0,0,[1,1.35,.4]),W.eye);m.position.set(s*.075,.785,.292);e.add(m);}G.add(e);G.userData.eyes=e;
  G.userData.arms=[-1,1].map(s=>{const a=new T.Group();a.add(build([[at(rbox(.1,.26,.11,.05,3),0,-.1,0),w],[at(ball(.065,14),0,-.24,0),PM.orange]]));a.position.set(s*.22,.46,0);G.add(a);return a;});G.visible=false;return G;}
