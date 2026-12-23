/* 畫面：天空、賽道、障礙和太空動物。s（前進）在畫面上是 -z。 */
const T=THREE,PAL=['#ff7eb6','#6fd3ff','#cfc7ff','#ff9a5c','#6fe3b4','#ffd84d','#a98bff','#d8ccff'],SIDE=['#c93f86','#2b86d6','#8579e0','#c95327','#25a27c','#e89a17','#6844d8','#8a78dc'];
const SUITS=['#ff5f8f','#ff9b3d','#ffd23f','#4fd18b','#3fb8ff','#8c6bff','#f5f5fb','#3b4468'];
const ANIMALS=[{id:'cat',name:'貓',fur:'#ffb45e'},{id:'rabbit',name:'兔',fur:'#fff1f4'},{id:'bear',name:'熊',fur:'#a8714a'},{id:'frog',name:'蛙',fur:'#7fd957'}];
const FONT='"Chiron GoRound TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
let R3,scene,cam,sun,courseG=null,courseUpd=[],skyG;
const mat=(c,o)=>new T.MeshLambertMaterial({color:c,...o}),matC={};const M=c=>matC[c]||(matC[c]=mat(c));
function canvasTex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
const mix=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString();

/* 合併幾何，用頂點顏色，一隻角色只要畫幾次 */
function merge(list){const P=[],N=[],C=[],c=new T.Color();for(const[g0,col,m]of list){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m)g.applyMatrix4(m);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);c.set(col);for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b);}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));return o;}
const at=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const VC=new T.MeshLambertMaterial({vertexColors:true}),GLASS=new T.MeshPhongMaterial({color:'#cfefff',transparent:true,opacity:.26,shininess:120,specular:'#ffffff',depthWrite:false});
const SPH=new T.SphereGeometry(1,18,14),CAP=new T.CapsuleGeometry(1,1,5,12),gc={};
/* 臉朝 +z */
function charGeo(a,col){const k=a+col;if(gc[k])return gc[k];const A=ANIMALS[a],dk=mix(col,'#1a1440',.35),w='#ffffff',f=A.fur,B=[];
  B.push([CAP,col,at(0,.66,0,.4,.27,.35)],[SPH,w,at(0,.66,.2,.27,.27,.2)],[new T.TorusGeometry(.36,.075,8,22),'#ffffff',at(0,1.0,0,1,1,1,Math.PI/2)],
    [new T.BoxGeometry(.5,.5,.22),dk,at(0,.76,-.4)],[SPH,'#ffd84d',at(0,.84,-.52,.1)],[new T.CylinderGeometry(.07,.1,.16,10),'#e9e6ff',at(-.15,.46,-.42)],[new T.CylinderGeometry(.07,.1,.16,10),'#e9e6ff',at(.15,.46,-.42)],
    [SPH,f,at(0,1.32,0,.34,.31,.32)]);
  if(A.id==='frog')for(const s of[-1,1])B.push([SPH,f,at(s*.19,1.6,.06,.13)],[SPH,w,at(s*.19,1.62,.12,.1)],[SPH,'#1b1836',at(s*.19,1.62,.19,.055)]);
  else for(const s of[-1,1])B.push([SPH,'#1b1836',at(s*.14,1.36,.29,.05,.07,.04)],[SPH,w,at(s*.13,1.385,.325,.018)]);
  for(const s of[-1,1])B.push([SPH,'#ff8fa8',at(s*.22,1.25,.24,.06,.04,.03)]);
  if(A.id==='cat')for(const s of[-1,1])B.push([new T.ConeGeometry(.13,.24,4),f,at(s*.2,1.64,0,1,1,.6,0,0,-s*.25)],[SPH,'#ff8fa8',at(0,1.28,.32,.035)]);
  if(A.id==='rabbit')for(const s of[-1,1])B.push([CAP,f,at(s*.12,1.72,-.02,.075,.15,.05,0,0,-s*.12)],[CAP,'#ffb3c6',at(s*.12,1.72,.025,.04,.12,.02,0,0,-s*.12)],[SPH,'#ff8fa8',at(0,1.28,.32,.035)]);
  if(A.id==='bear')for(const s of[-1,1])B.push([SPH,f,at(s*.24,1.58,0,.12,.12,.07)],[SPH,'#e8c39e',at(0,1.25,.27,.13,.1,.09)],[SPH,'#3a2418',at(0,1.29,.35,.045,.035,.03)]);
  const limb=merge([[CAP,col,at(0,-.17,0,.105,.13,.105)],[SPH,w,at(0,-.36,.0,.12)]]),leg=merge([[CAP,dk,at(0,-.13,0,.13,.1,.13)],[SPH,w,at(0,-.28,.05,.15,.1,.2)]]);
  return gc[k]={body:merge(B),limb,leg};}
function makeChar(a,ci,shadow=true){const g=new T.Group(),q=new T.Group(),G=charGeo(a%4,SUITS[ci%8]);g.add(q);const add=(geo,x,y,z,m=VC)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=shadow&&m===VC;q.add(o);return o;};
  const body=add(G.body,0,0,0),dome=add(DOME,0,1.38,0,GLASS);dome.scale.set(a%4===1?.52:.5,a%4===1?.68:.52,.5);if(a%4===1)dome.position.y=1.52;
  const aL=add(G.limb,-.44,.98,0),aR=add(G.limb,.44,.98,0),lL=add(G.leg,-.19,.38,0),lR=add(G.leg,.19,.38,0);
  const bl=new T.Mesh(BLOB,BLOBM);bl.rotation.x=-Math.PI/2;bl.renderOrder=1;g.userData={q,aL,aR,lL,lR,bl,ph:Math.random()*9,sq:1};g.add(bl);return g;}
const DOME=new T.SphereGeometry(1,20,14),BLOB=new T.CircleGeometry(.55,20),BLOBM=new T.MeshBasicMaterial({color:'#20104a',transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
/* an：0 站 1 跑 2 空中 3 撲 4 被撞飛 5 慶祝 */
function poseChar(g,an,sp,dt,floorY){const u=g.userData,q=u.q;u.ph+=dt*(an===1?6+sp*.75:3);const s=Math.sin(u.ph);let aL=0,aR=0,aZ=.25,l1=0,l2=0,rx=0,rz=0,y=0;
  if(an===1){l1=s*.95;l2=-l1;aL=-s*.9;aR=s*.9;rx=.13;y=Math.abs(s)*.07;}else if(an===2){aZ=2.2;l1=.5;l2=-.4;rx=.05;}else if(an===3){rx=1.25;aL=aR=-2.9;l1=l2=.3;y=.35;}
  else if(an===4){u.tum=(u.tum||0)+dt*11;rx=-u.tum;aZ=1.6+s*.6;l1=s;l2=-s;y=.3;}else if(an===5){aZ=2.6+s*.25;y=Math.abs(s)*.28;}else{aZ=.22+s*.03;y=s*.012;}
  if(an!==4){u.tum=0;}const k=Math.min(1,dt*16),f=(o,p,v)=>o[p]+=(v-o[p])*k;
  f(u.aL.rotation,'x',aL);f(u.aR.rotation,'x',aR);f(u.aL.rotation,'z',-aZ);f(u.aR.rotation,'z',aZ);f(u.lL.rotation,'x',l1);f(u.lR.rotation,'x',l2);if(an===4)q.rotation.x=rx;else{q.rotation.x=mod(q.rotation.x+3.1416,6.2832)-3.1416;f(q.rotation,'x',rx);}q.position.y+=(y-q.position.y)*k;
  const h=g.position.y-floorY;u.bl.visible=floorY>-900&&h<16;u.bl.position.y=-h+.04;u.bl.scale.setScalar(cl(1-h*.045,.4,1));}
function nameTag(name,col='#ffffff'){const t=canvasTex(256,64,(c,w,h)=>{c.font=`800 32px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#2a1a5e';c.strokeText(name,w/2,h/2,240);c.fillStyle=col;c.fillText(name,w/2,h/2,240);});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(2.6,.65,1);s.position.y=2.45;return s;}

function initView(canvas){R3=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;scene=new T.Scene();cam=new T.PerspectiveCamera(58,1,.1,1400);
  scene.fog=new T.Fog('#7a5bd0',70,330);scene.add(new T.HemisphereLight('#fff2ff','#8a6be0',1.9));sun=new T.DirectionalLight('#fff0d8',2.3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-20,right:20,top:26,bottom:-22,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  skyG=new T.Group();scene.add(skyG);const nf={fog:false};
  const sky=canvasTex(1024,1024,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);[[0,'#170a45'],[.3,'#3a1b86'],[.46,'#8b3fc4'],[.54,'#ff7fb6'],[.62,'#ffc58a'],[1,'#ff9fc0']].forEach(x=>g.addColorStop(...x));c.fillStyle=g;c.fillRect(0,0,w,h);const r=rng(5);
    for(let i=0;i<26;i++){const x=r()*w,y=h*(.12+r()*.3),q=50+r()*120,z=c.createRadialGradient(x,y,0,x,y,q);z.addColorStop(0,['#ff6fc244','#5fc8ff3c','#ffd27a30'][i%3]);z.addColorStop(1,'#0000');c.fillStyle=z;c.fillRect(x-q,y-q,q*2,q*2);}
    for(let i=0;i<620;i++){const y=r()*r()*h*.52;c.fillStyle=`rgba(255,255,255,${(.35+r()*.65)*(1-y/h/.6)})`;const q=r()<.07?2.6:1+r()*.8;c.beginPath();c.arc(r()*w,y,q,0,7);c.fill();}});
  skyG.add(new T.Mesh(new T.SphereGeometry(900,32,20),new T.MeshBasicMaterial({map:sky,side:T.BackSide,...nf,depthWrite:false})));
  const planet=(r,x,y,z,cols,ring)=>{const t=canvasTex(256,256,(c,w,h)=>{const q=rng(r|0);let y0=0;while(y0<h){const d=8+q()*30;c.fillStyle=cols[Math.floor(q()*cols.length)];c.fillRect(0,y0,w,d+1);y0+=d;}});const m=new T.Mesh(new T.SphereGeometry(r,36,24),new T.MeshLambertMaterial({map:t,...nf}));m.position.set(x,y,z);m.rotation.z=.35;skyG.add(m);
    if(ring){const g=new T.Mesh(new T.RingGeometry(r*1.35,r*2.05,64),new T.MeshBasicMaterial({color:'#ffe3a8',transparent:true,opacity:.75,side:T.DoubleSide,...nf}));g.position.copy(m.position);g.rotation.set(1.25,.35,0);skyG.add(g);}return m;};
  planet(78,-265,150,-620,['#ffcf8a','#ffb36b','#ffe0ad','#f79a5e'],1);planet(34,250,205,-560,['#7fe3ff','#59bdf2','#b9f3ff'],0);planet(15,95,250,-600,['#d9d2f2','#c4bbe6'],0);
  const cl0=canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#ff9fc6';c.fillRect(0,0,w,h);const r=rng(9);for(let i=0;i<420;i++){const x=r()*w,y=r()*h,q=14+r()*46;c.fillStyle=['#ffd0e2aa','#fff1f6aa','#ff86b888','#ffc3a0aa'][i%4];c.beginPath();c.ellipse(x,y,q*2,q*.5,0,0,7);c.fill();}},1);cl0.repeat.set(4,2);
  const low=new T.Mesh(new T.SphereGeometry(700,48,32),new T.MeshLambertMaterial({map:cl0,emissive:'#7a3a78',emissiveIntensity:.35,fog:false}));low.position.y=-745;skyG.add(low);skyG.userData.low=low;}
/* 地板貼圖：每段一種圖案 */
const topTex=[];function topT(c){if(topTex[c])return topTex[c];const t=canvasTex(256,256,(x,w,h)=>{const a=PAL[c],b=mix(a,'#ffffff',.3),d=mix(a,SIDE[c],.22);x.fillStyle=a;x.fillRect(0,0,w,h);
  if(c===7||c===1){x.fillStyle=b;x.fillRect(0,0,w/2,h/2);x.fillRect(w/2,h/2,w/2,h/2);}
  else if(c===2){for(const[u,v,r]of[[60,70,34],[180,50,18],[200,170,42],[70,200,24],[130,130,12]]){x.fillStyle=d;x.beginPath();x.arc(u,v,r,0,7);x.fill();x.fillStyle=mix(a,SIDE[c],.08);x.beginPath();x.arc(u+3,v+4,r*.78,0,7);x.fill();}}
  else if(c===3){x.fillStyle=b;for(let i=-1;i<3;i++){x.beginPath();x.moveTo(0,i*128+90);x.lineTo(128,i*128+20);x.lineTo(256,i*128+90);x.lineTo(256,i*128+130);x.lineTo(128,i*128+60);x.lineTo(0,i*128+130);x.fill();}}
  else{x.fillStyle=b;for(const[u,v]of[[64,64],[192,192]]){x.beginPath();x.arc(u,v,30,0,7);x.fill();}x.fillStyle=d;for(const[u,v]of[[192,64],[64,192]]){x.beginPath();x.arc(u,v,14,0,7);x.fill();}}},1);t.repeat.set(1/6,1/6);return topTex[c]=t;}
const slabC={};function slab(w,d,h=1.5){const k=[w,d,h].map(v=>v.toFixed(2)).join();if(slabC[k])return slabC[k];const r=Math.min(1.1,w/4,d/4),b=.18,W=w/2-b,D=d/2-b,s=new T.Shape();s.moveTo(-W+r,-D);s.lineTo(W-r,-D);s.quadraticCurveTo(W,-D,W,-D+r);s.lineTo(W,D-r);s.quadraticCurveTo(W,D,W-r,D);s.lineTo(-W+r,D);s.quadraticCurveTo(-W,D,-W,D-r);s.lineTo(-W,-D+r);s.quadraticCurveTo(-W,-D,-W+r,-D);
  const g=new T.ExtrudeGeometry(s,{depth:h-b*2,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:5});g.rotateX(-Math.PI/2);g.translate(0,-h+b,0);return slabC[k]=g;}
const stripes=(a,b)=>{const t=canvasTex(128,64,(c,w,h)=>{c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle=b;for(const o of[0,w]){c.beginPath();c.moveTo(o-32,0);c.lineTo(o+32,0);c.lineTo(o+0,h);c.lineTo(o-64,h);c.fill();}},1);return t;};
let STR=null;
function board(w,h,px,f){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:canvasTex(px,Math.round(px*h/w),f),transparent:true,fog:false}));return m;}
function fit(c,s,max,size,weight=900){do{c.font=`${weight} ${size}px ${FONT}`;size-=4;}while(size>18&&c.measureText(s).width>max);}

function buildView(C){if(courseG){scene.remove(courseG);courseG.traverse(o=>{const m=o.material;if(o.geometry)o.geometry.dispose();if(o.userData.own){(Array.isArray(m)?m:[m]).forEach(q=>{q.map&&q.map.dispose();q.dispose();});}});}
  courseG=new T.Group();scene.add(courseG);courseUpd=[];const add=(o,x,y,s)=>{o.position.set(x,y,-s);courseG.add(o);return o;},own=o=>{o.userData.own=1;return o;},U=f=>courseUpd.push(f);
  if(!STR)STR={arm:mat('#ffffff',{map:stripes('#ffffff','#ff4f7e')}),armH:mat('#ffffff',{map:stripes('#ffffff','#3f7bff')}),ball:mat('#ffffff',{map:stripes('#ffffff','#7a4dff')})},STR.arm.map.repeat.set(1,9),STR.armH.map.repeat.set(1,9),STR.ball.map.repeat.set(3,4);
  const plats=[];
  for(const p of C.plats){let m;const ms=c=>[new T.MeshLambertMaterial({map:topT(c)}),M(SIDE[c])];
    if(p.r){m=new T.Mesh(new T.CylinderGeometry(p.r,p.r*.86,1.5,40),[M(SIDE[p.c]),(()=>{const t=canvasTex(256,256,(x,w)=>{x.fillStyle=PAL[p.c];x.fillRect(0,0,w,w);x.translate(w/2,w/2);if(p.om)for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.fillStyle=i%2?mix(PAL[p.c],'#ffffff',.38):PAL[p.c];x.beginPath();x.moveTo(0,0);x.arc(0,0,w,0,Math.PI/4);x.fill();}
        else for(const[u,v,r]of[[-50,-40,26],[40,-60,16],[50,40,30],[-40,60,18],[0,5,10]]){x.fillStyle=mix(PAL[p.c],SIDE[p.c],.25);x.beginPath();x.arc(u,v,r,0,7);x.fill();}
        x.lineWidth=10;x.strokeStyle='#ffffff';x.beginPath();x.arc(0,0,w/2-7,0,7);x.stroke();});return new T.MeshLambertMaterial({map:t});})(),M(SIDE[p.c])]);m.userData.own=1;add(m,p.x,p.y-.75,p.s);
      if(p.om)U(t=>m.rotation.y=p.om*t);if(p.mv)U(t=>m.position.x=platX(p,t));}
    else if(p.y1!==undefined){const h=p.y1-p.y,a=Math.atan2(h,p.d),L=p.d/Math.cos(a);m=new T.Mesh(slab(p.w,L),ms(p.c));add(m,p.x,p.y+h/2,p.s);m.rotation.x=a;for(const s of[-1,1]){const r=new T.Mesh(new T.CapsuleGeometry(.28,L-1,4,10),M('#ffffff'));r.rotation.x=Math.PI/2;r.position.set(s*(p.w/2-.3),.45,0);r.castShadow=true;m.add(r);}}
    else{const mm=ms(p.c);m=new T.Mesh(slab(p.w,p.d,p.tile?.8:1.5),mm);add(m,p.x,p.y,p.s);
      if(p.tile){m.userData.own2=1;U(t=>{const st=tileState(p,t),k=st===1?1:st===2?(Math.sin(t*22)>0?1:.55):0;m.visible=st>0||mod(t+p.ph,6)<4.85;const f=st===0?(mod(t+p.ph,6)-4.6)*14:0;m.position.y=p.y-f+(st===2?Math.sin(t*50)*.05:0);mm[0].color.setScalar(k||.5);mm[0].emissive.set(st===2?'#ff3b6b':'#000000');mm[0].emissiveIntensity=k*.4;});}}
    m.receiveShadow=true;plats.push(m);
    if(p.cp){for(const s of[-1,1]){const q=add(new T.Mesh(new T.CylinderGeometry(.16,.22,3.6,10),M('#ffffff')),s*6.2,p.y+1.8,p.s0+2);q.castShadow=true;const b=add(new T.Mesh(SPH,mat('#7dffc4',{emissive:'#2fe39a',emissiveIntensity:.7})),s*6.2,p.y+3.8,p.s0+2);b.scale.setScalar(.36);}}}
  /* 起點閘門 */
  const bar=add(own(new T.Mesh(new T.PlaneGeometry(20,2.4),new T.MeshBasicMaterial({map:canvasTex(1024,128,(c,w,h)=>{c.fillStyle='#ff4f9acc';c.fillRect(0,0,w,h);c.fillStyle='#ffffffdd';for(let i=-1;i<16;i++){c.beginPath();c.moveTo(i*72,h);c.lineTo(i*72+36,h);c.lineTo(i*72+76,0);c.lineTo(i*72+40,0);c.fill();}}),transparent:true,side:T.DoubleSide}))),0,1.2,10);U(t=>{bar.visible=t<.25;bar.position.y=t<0?1.2:1.2-t*10;});
  const arch=(y,s,txt,a,b)=>{for(const k of[-1,1]){const q=add(new T.Mesh(new T.CylinderGeometry(.5,.6,7,14),M(b)),k*9.2,y+3.5,s);q.castShadow=true;const z=add(new T.Mesh(SPH,M('#ffd84d')),k*9.2,y+7.3,s);z.scale.setScalar(.8);}
    add(own(board(17,2.9,1024,(c,w,h)=>{c.fillStyle=a;c.beginPath();c.roundRect(6,6,w-12,h-12,50);c.fill();c.lineWidth=10;c.strokeStyle='#fff';c.stroke();c.fillStyle='#fff';fit(c,txt,w-120,124);c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+6);})),0,y+6.6,s).name='arch';};
  arch(0,11,'起點','#6b3df0','#ff7eb6');arch(C.topY,C.finish,'終點','#ff4f8b','#6fd3ff');
  for(const o of C.obs){
    if(o.k==='arm'){const g=new T.Group(),m=new T.Mesh(new T.CapsuleGeometry(o.r,o.len*2-o.r*2,6,14),o.high?STR.armH:STR.arm);m.rotation.z=Math.PI/2;m.castShadow=true;g.add(m);add(g,o.x,o.y+o.h,o.s);U(t=>g.rotation.y=o.ph+o.om*t);}
    else if(o.hub){const m=add(new T.Mesh(new T.CylinderGeometry(.55,.75,o.h,18),M('#5b35d6')),o.x,o.y+o.h/2,o.s);m.castShadow=true;const b=add(new T.Mesh(SPH,M('#ffd84d')),o.x,o.y+o.h+.2,o.s);b.scale.setScalar(.55);b.castShadow=true;}
    else if(o.part){const m=add(new T.Mesh(slab(o.w,o.d,o.h),M('#4a63e0')),o.x,o.y+o.h,o.s);m.castShadow=m.receiveShadow=true;}
    else if(o.k==='ball'){let m;const g=new T.Group();
      if(o.rock){const q=new T.IcosahedronGeometry(o.r,3),v=q.attributes.position,V=new T.Vector3();for(let i=0;i<v.count;i++){V.fromBufferAttribute(v,i);const n=1+.09*Math.sin(V.x*3.1+1)*Math.cos(V.y*2.7)+.07*Math.sin(V.z*4.3+V.x*2);v.setXYZ(i,V.x*n,V.y*n,V.z*n);}q.computeVertexNormals();m=new T.Mesh(q,M('#8a5a86'));for(const[a,b]of[[.4,.3],[2,.9],[3.6,-.4],[5,.6],[1.2,-1]]){const c=new T.Mesh(SPH,M('#5f3a66'));c.scale.set(.42,.42,.16);const d=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));c.position.copy(d).multiplyScalar(o.r*.97);c.lookAt(d.multiplyScalar(9));m.add(c);}}
      else m=new T.Mesh(new T.SphereGeometry(o.r,26,18),o.bump?M('#ff5f8f'):STR.ball);
      m.castShadow=true;g.add(m);courseG.add(g);let rod;if(o.pend){rod=new T.Mesh(new T.CylinderGeometry(.09,.09,7.7,8),M('#fff3c8'));rod.position.y=3.85;const h=new T.Group();h.add(rod);g.add(h);rod=h;
        const[px,py,ps]=o.pend;for(const s of[-1,1]){const l=add(new T.Mesh(new T.CylinderGeometry(.22,.3,11.5,10),M('#6844d8')),px+s*9.4,py-5.5,ps);l.castShadow=true;}const bm=add(new T.Mesh(new T.CapsuleGeometry(.28,18.6,4,10),M('#6844d8')),px,py+.1,ps);bm.rotation.z=Math.PI/2;}
      if(o.bump){const b=new T.Mesh(new T.TorusGeometry(o.r*.98,.14,8,24),M('#ffffff'));b.rotation.x=Math.PI/2;g.add(b);}
      U(t=>{const p=o.pos(t);g.position.set(p[0],p[1],-p[2]);if(o.rock)m.rotation.x=p[2]*-.75;if(rod)rod.rotation.z=-Math.atan2(p[0]-o.pend[0],o.pend[1]-p[1])*-1;});}
    else if(o.k==='pad'){const t=canvasTex(128,128,(c,w)=>{c.fillStyle=o.spring?'#ff4f8b':'#24d6a4';c.fillRect(0,0,w,w);c.fillStyle='#fff';if(o.spring){c.lineWidth=14;c.strokeStyle='#fff';for(const r of[22,46]){c.beginPath();c.arc(64,64,r,0,7);c.stroke();}}else for(const y of[18,62]){c.beginPath();c.moveTo(64,y);c.lineTo(108,y+42);c.lineTo(84,y+42);c.lineTo(64,y+22);c.lineTo(44,y+42);c.lineTo(20,y+42);c.fill();}});
      const m=own(new T.Mesh(new T.BoxGeometry(o.w,.18,o.d),new T.MeshLambertMaterial({map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.35})));add(m,o.x,o.y+.09,o.s);if(o.slope)m.rotation.x=Math.atan(o.slope);if(o.spring)U(t=>m.position.y=o.y+.09+Math.max(0,Math.sin(t*5))*.12);}}
  C.gates.forEach((g,gi)=>{g.view=[];add(own(board(17,3.1,1400,(c,w,h)=>{c.fillStyle='#2c1a78';c.beginPath();c.roundRect(6,6,w-12,h-12,46);c.fill();c.lineWidth=10;c.strokeStyle='#ffd84d';c.stroke();c.fillStyle='#fff';fit(c,g.q.q,w-90,92);c.textAlign='center';c.textBaseline='middle';c.fillText(g.q.q,w/2,h/2+4);})),0,g.y+8.9,g.s-.6);
    g.a.forEach((a,i)=>{const cc=['#ff4f8b','#ffa62b','#19b98a'][i],m=add(own(board(3.96,6.9,440,(c,w,h)=>{c.fillStyle=cc;c.fillRect(0,0,w,h);c.fillStyle='#ffffff30';for(let k=0;k<h;k+=56)c.fillRect(0,k,w,26);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font=`900 190px ${FONT}`;c.fillText('ABC'[i],w/2,150);c.fillStyle='#ffffff';c.beginPath();c.roundRect(16,290,w-32,300,34);c.fill();c.fillStyle='#2c1a78';const n=a.length>5?Math.ceil(a.length/2):a.length,L=[a.slice(0,n),a.slice(n)].filter(Boolean);L.forEach((s,j)=>{fit(c,s,w-60,96);c.fillText(s,w/2,440+(j-(L.length-1)/2)*112);});})),(i-1)*6,g.y+3.45,g.s-.34);
      m.material.side=T.DoubleSide;g.view.push(m);});});
  /* 終點火箭 */
  const rk=new T.Group(),W=M('#ffffff'),P=M('#ff4f8b');rk.add(new T.Mesh(new T.CylinderGeometry(2.6,3,11,28),W));const nose=new T.Mesh(new T.ConeGeometry(2.6,5,28),P);nose.position.y=8;rk.add(nose);const win=new T.Mesh(new T.SphereGeometry(1.2,20,14),mat('#6fd3ff',{emissive:'#2b86d6',emissiveIntensity:.5}));win.position.set(0,2.5,2.1);rk.add(win);const wr=new T.Mesh(new T.TorusGeometry(1.25,.22,8,24),M('#ffd84d'));wr.position.set(0,2.5,2.55);rk.add(wr);
  for(let i=0;i<4;i++){const f=new T.Mesh(new T.BoxGeometry(.4,4.5,3),P);f.position.set(Math.cos(i*1.57+.78)*3.4,-4.2,Math.sin(i*1.57+.78)*3.4);f.rotation.y=-(i*1.57+.78)+1.57;rk.add(f);}rk.traverse(o=>o.castShadow=true);add(rk,0,C.topY+7,C.finish+17);U(t=>rk.position.y=C.topY+7+Math.sin(t*1.5)*.25);
  /* 飄浮裝飾 */
  const r=rng(C.seed+1),deco=['#ff7eb6','#6fd3ff','#ffd84d','#6fe3b4','#a98bff'];for(let i=0;i<60;i++){const s=r()*C.end,k=r()<.5?-1:1,m=new T.Mesh(i%3?new T.IcosahedronGeometry(1,1):new T.TorusGeometry(1,.38,10,22),M(deco[i%5]));const z=.7+r()*2.2,y=-9+r()*24;m.scale.setScalar(z);add(m,k*(18+r()*30),y,s);const a=r()*6;if(i%2)U(t=>{m.rotation.set(t*.2+a,t*.3+a,0);});}
  setTime(-1);}
function setTime(t){for(const f of courseUpd)f(t);}
/* 彩帶 */
let conf=null;function confetti(x,y,s){if(conf)scene.remove(conf);const n=140,g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3),v=[],q=new T.Color();for(let i=0;i<n;i++){p.set([x+(Math.random()-.5)*6,y+2+Math.random()*2,-s+(Math.random()-.5)*4],i*3);q.set(SUITS[i%6]);c.set([q.r,q.g,q.b],i*3);v.push([(Math.random()-.5)*9,6+Math.random()*9,(Math.random()-.5)*9]);}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));conf=new T.Points(g,new T.PointsMaterial({size:.32,vertexColors:true}));conf.frustumCulled=false;conf.userData={v,l:4};scene.add(conf);}
function tickConfetti(dt){if(!conf)return;const u=conf.userData,p=conf.geometry.attributes.position;u.l-=dt;if(u.l<0){scene.remove(conf);conf.geometry.dispose();conf=null;return;}u.v.forEach((v,i)=>{v[1]-=11*dt;for(let k=0;k<3;k++){v[k]*=1-dt*(k===1?1.2:.8);p.array[i*3+k]+=v[k]*dt;}});p.needsUpdate=true;}
