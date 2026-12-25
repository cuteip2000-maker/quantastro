/* 外星生物的模型和行為。模型正面朝 +z，腳底在 y=0。
   build() 回傳 {o 整隻, 其他會動的零件}；c 是一隻生物：x z y 位置、yaw 方向、rad 大小、cy 中心高度（拍照評分用）。 */
const GC={},geoc=(k,f)=>GC[k]||(GC[k]=merge(f()));
const add=(p,geo,m=CLAY,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=m===CLAY;p.add(o);return o;};
const HALO=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w);}),haloM={};
function halo(p,col,s,x,y,z){const m=haloM[col]||(haloM[col]=new T.SpriteMaterial({map:HALO,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.6})),o=new T.Sprite(m);o.scale.setScalar(s);o.position.set(x,y,z);p.add(o);return o;}
/* 一顆眼睛：眼白、虹膜、瞳孔、反光 */
function eye(L,x,y,z,r,col='#2a9d8f',white='#fffdf6'){L.push([SPH,white,at(x,y,z,r)],[SPH,col,at(x,y,z+r*.55,r*.66,r*.66,r*.5)],[SPH,'#1a1220',at(x,y,z+r*.84,r*.42,r*.46,r*.26)],[SPH,'#ffffff',at(x-r*.22,y+r*.26,z+r*1.02,r*.17,r*.17,r*.09)]);}
const FUR=new T.SphereGeometry(1,7,6);FUR.scale(.2,.3,.2);
const smile=(L,x,y,z,r,col='#4a1f28')=>L.push([new T.TorusGeometry(r,r*.14,6,14,3.1416),col,at(x,y,z,1,.7,1,0,0,Math.PI)]);
const FURM=new T.MeshLambertMaterial({vertexColors:true,emissive:'#7a6480',emissiveIntensity:.55});
const JELLY=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.5,shininess:120,specular:'#ffffff',depthWrite:false,side:T.DoubleSide});

/* 餅餅獸的零件，做一次大家共用 */
let FL=null;function flatParts(OG,CM){
  const parts=[ell(0,1.36,-.15,1.78,.86,1.95,OG,.3),ell(0,1.02,.05,1.55,.5,1.85,CM,.3),ell(0,1.3,1.62,1.3,.6,.86,OG,.35),ell(0,1.02,1.72,1.16,.42,.78,CM,.2),ell(0,1.3,-2.12,.3,.29,.32,OG,.14)];
  for(const s of[-1,1])parts.push(ell(s*.56,1.93,1.9,.42,.42,.42,OG,.22),ell(s*1.02,1.3,2.02,.24,.17,.17,'#f0675c',.12),rod([s*1.2,1.15,1.3],[s*1.22,.72,1.3],.42,.36,OG,.22),rod([s*1.24,1.15,.15],[s*1.24,.72,.15],.42,.36,OG,.22),rod([s*1.16,1.15,-1],[s*1.2,.72,-1],.42,.36,OG,.22));
  /* 身體側邊被重量壓出來的皺摺 */
  const side=(x,y,z)=>smooth(.95,1.45,Math.abs(x)+Math.max(0,-z-1)*.8)*smooth(.8,1,y)*(1-smooth(1.25,1.5,y))*(1-smooth(1.2,1.6,z)),disp=(x,y,z)=>.034*side(x,y,z)*Math.sin((y+Math.sin(z*2.1)*.07)*34)+.02*smooth(1.7,2.1,y)*Math.sin(x*4+1)*Math.sin(z*3.4)*(z<1?1:0);
  const cm=new T.Color(CM),og=new T.Color(OG),dk=new T.Color('#b5301a'),lt=new T.Color('#f47a3c');
  const body=flesh(parts,{cell:.075,disp,paint(c,x,y,z,n){const hd=smooth(1,1.9,z),line=(1+Math.sin(z*3)*.05)*(1-hd)+(1.1+.17*x*x)*hd,near=Math.min(...[1.3,.15,-1].map(q=>Math.hypot(Math.abs(x)-1.2,z-q))),t=(1-smooth(line-.05,line+.07,y))*smooth(.4,.56,near+Math.max(0,z-1.75));if(Math.hypot(Math.abs(x)-1.04,y-1.3,(z-2.05)*.8)>.22)c.copy(og).lerp(cm,t);c.lerp(lt,(1-t)*.4*smooth(.2,.95,n.y));c.lerp(dk,(1-t)*.3*smooth(.3,-.4,n.y));},rough:(x,y,z,n)=>.22+.78*smooth(1.25,1.6,y)*(1-smooth(1.25,1.75,z))});
  const spots=[[0,-.05,.42],[.74,.5,.25],[-.7,.62,.23],[.98,-.45,.29],[-.94,-.35,.3],[.2,-1.05,.31],[-.62,-1.25,.22],[.84,-1.2,.2],[-.15,.85,.14],[1.36,.2,.15],[-1.38,.3,.17]].map(([x,z,r])=>{const p=onSkin(body.f,x,3,z-.15,'y');return[...p,r];});
  const pt=[];for(let i=0;i<=16;i++){const x=-1+i/8,p=onSkin(body.f,x,1.1+.17*x*x,4);p[2]+=.012;pt.push(p);}
  const mouth=merge([[pipe(pt,.022,40,6),'#6b1c14',at(0,0,0)]]);
  const leg=flesh([rod([0,.32,0],[0,-.5,0],.35,.37,OG,.2),ell(.02,-.62,.05,.43,.24,.45,OG,.2)],{cell:.075,disp:(x,y,z)=>(.02*Math.sin(y*26+Math.sin(Math.atan2(z,x)*2)*.8)*smooth(-.55,-.4,y)),paint(c,x,y,z,n){c.lerp(dk,.35*smooth(-.45,-.85,y));},rough:()=>.3});
  const M=x=>skinMat('scale',{spots:x,scale:.95,bump:.034,rim:'#ff8a58',glow:'#ffe88a',glow2:'#ff8f1c'});return{body,mouth,leg,mat:M(spots),legM:M([]),lid:new T.MeshPhongMaterial({color:'#dc4c28',shininess:30,specular:'#4a4038'})};}

const BUILD={
 /* 照 Muse AS01：鱗甲、側邊皺摺、六條短粗的腿、從皮膚裡透出來的光斑 */
 flat(){const o=new T.Group(),q=new T.Group();o.add(q);
  const OG='#e4502a',CM='#f3c793',k=FL||(FL=flatParts(OG,CM));
  const b=add(q,k.body,k.mat);b.castShadow=true;add(q,k.mouth,CLAY).castShadow=false;
  const lids=[-1,1].map(s=>bigEye(q,s*.56,1.9,2.08,.33,'#2f8f97',k.lid,s*.16,.62));
  halo(q,'#ff9a3d',4.2,0,2.1,-.2);
  const legs=[];for(const z of[1.3,.15,-1])for(const s of[-1,1]){const l=add(q,k.leg,k.legM,s*1.22,.86,z);l.castShadow=true;if(s<0)l.scale.x=-1;legs.push(l);}return{o,q,legs,lids,rad:1.95,cy:1.25};},
 leaf(){const o=new T.Group(),q=new T.Group();
  add(o,geoc('leafT',()=>{const L=[[lathe([[.001,0],[1,0],[.72,.25],[.5,.8],[.46,1.7],[.38,2.6],[.001,2.7]],20),'#7a4a52',at(0,0,0)]];for(let i=0;i<6;i++){const a=i*1.047;L.push([pipe([[0,.35,.4],[0,.22,.95],[0,-.12,1.5]],.17,10,8),'#7a4a52',ry(a)]);}return L;}));
  o.add(q);const disc=(y,r,rx,rz,x,z)=>[[lathe([[.001,.22],[r*.5,.16],[r*.92,-.04],[r,-.12],[r*.94,-.16],[.001,.02]],30),'#1c1626',at(x,y,z,1,1,1,rx,0,rz)]];
  const D=[[1.15,2,.3,.2,.35,.25],[1.95,1.65,.32,-.24,-.35,.2],[2.7,1.25,.34,.05,.05,.15]];
  add(q,geoc('leafD',()=>D.flatMap(d=>disc(...d))));
  add(q,geoc('leafG',()=>D.flatMap(([y,r,rx,rz,x,z])=>{const b=at(x,y,z,1,1,1,rx,0,rz),L=[[tor(r*.985,.035,6.2832,6,36),'#58f0c8',mul(b,at(0,-.12,0,1,1,1,1.5708))]];for(let i=0;i<7;i++)L.push([box(.035,.02,r*.82),'#2fae96',mul(b,ry(i*.8976),at(0,.1,r*.5,1,1,1,.17))]);return L;})),GLOW);
  add(o,geoc('leafB',()=>[[ball,'#ffb3e0',at(0,3.05,.1,.2)],[ball,'#ffb3e0',at(.3,2.9,-.1,.12)]]),GLOW);halo(o,'#58f0c8',5,0,2.2,.4);return{o,q,rad:2,cy:1.7};},

 rock(){const o=new T.Group(),q=new T.Group(),f=new T.Group(),e=new T.Group();o.add(q);
  add(q,geoc('rock',()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.12*Math.sin(x*5+1)*Math.cos(z*4)+.08*Math.sin(y*7+x*3);p.setXYZ(i,x*k,Math.max(-.35,y*k),z*k);}g.computeVertexNormals();
   const L=[[g,'#8d7482',at(0,.75,0,1.55,1.15,1.4)]];for(const[x,y,z,r]of[[.7,1.65,-.2,.4],[-.6,1.7,.1,.46],[.1,1.85,-.6,.36],[-1.1,1.05,-.5,.42],[1.15,.95,.2,.36]])L.push([ico(r,0),x>0?'#a38c98':'#7a6370',at(x,y,z,1,.8,1,x,z,y)]);return L;}));
  add(f,geoc('rockG',()=>{const L=[];for(let i=0;i<8;i++){const a=i*.785+.5,r=1.35;L.push([ball,'#7df9ff',at(Math.sin(a)*r,1.15+(i%3)*.16,Math.cos(a)*r*.86,.13,.13,.13)]);}return L;}),GLOW);halo(f,'#4fe3ff',5.4,0,1.3,0);
  add(f,geoc('rockF',()=>{const L=[];for(const k of[-1,1])L.push([ball,'#5b4753',at(k*.75,.1,.9,.42,.24,.5)],[ball,'#ff9fb0',at(k*.82,.88,1.24,.15,.1,.07)]);smile(L,0,.78,1.44,.2);return L;}));
  e.position.set(0,1.18,1.2);add(e,geoc('rockE',()=>{const L=[];for(const k of[-1,1])eye(L,k*.4,0,0,.3,'#f2a53c');return L;}));f.add(e);q.add(f);return{o,q,f,e,rad:1.6,cy:1};},

 roll(){const o=new T.Group(),q=new T.Group(),f=new T.Group();o.add(q);q.position.y=1;
  add(q,geoc('roll',()=>{const L=[[SPH,'#3f8f8a',at(0,0,0,.94)]];for(let i=0;i<6;i++){const a=-1.15+i*.46;L.push([tor(Math.cos(a)*.97,.1,6.2832,8,28),i%2?'#57b8a8':'#2f7774',at(0,0,Math.sin(a)*.97,1,1,1.3)]);}return L;}));
  add(q,geoc('rollG',()=>{const L=[];for(let i=0;i<10;i++){const a=i*.628;L.push([ball,'#c8ff6a',at(Math.sin(a)*1.03,Math.cos(a)*1.03,(i%2?-.35:.12),.1,.1,.1)]);}return L;}),GLOW);halo(q,'#a8ff5a',3.6,0,0,0);
  o.add(f);add(f,geoc('rollF',()=>{const L=[[SPH,'#ffe3bd',at(0,1,.62,.66,.62,.56)],[ball,'#2f7774',at(0,.98,1.2,.1,.075,.07)]];for(const k of[-1,1]){eye(L,k*.29,1.16,1.03,.2,'#7a4b2a');L.push([ball,'#ffa28f',at(k*.45,.9,.98,.12,.08,.07)],[ball,'#ffe3bd',at(k*.5,.12,.5,.24,.15,.32)],[ball,'#ffe3bd',at(k*.5,.12,-.35,.24,.15,.3)],[cap(.11,.16),'#57b8a8',at(k*.55,1.78,.35,1,1,1,.2,0,-k*.45)]);}smile(L,0,.86,1.16,.12);return L;}));return{o,q,f,rad:1.15,cy:1};},

 whale(){const o=new T.Group(),q=new T.Group();o.add(q);
  add(q,geoc('whale',()=>{const L=[[SPH,'#3b62b5',at(0,0,0,2.7,1.9,4.6)],[SPH,'#cfe4ff',at(0,-.35,.35,2.55,1.65,4.35)],[pipe([[0,.1,-3.6],[0,.25,-5.4],[0,.9,-6.8]],.75,14,12),'#3b62b5',at(0,0,0)]];
   for(const k of[-1,1]){eye(L,k*1.95,.62,2.75,.5,'#f0b429');L.push([SPH,'#3b62b5',at(k*1.95,.98,2.6,.6,.3,.6)],[SPH,'#325299',at(k*3.1,-.4,.8,1.5,.18,.75,0,k*.5,-k*.3)],[SPH,'#325299',at(k*1.05,1.05,-7.2,1.25,.16,.65,0,k*.5,k*.15)],[ball,'#ff9fb8',at(k*2,-.05,3.15,.36,.2,.2)]);}
   L.push([pipe([[-1.7,.12,3.25],[-.8,-.12,4.4],[0,-.18,4.75],[.8,-.12,4.4],[1.7,.12,3.25]],.07,24,6),'#22356e',at(0,.1,0)],[tor(.26,.1),'#325299',at(0,1.86,1.1,1,1,1,1.5)]);return L;}));
  add(q,geoc('whaleG',()=>{const L=[];for(let i=0;i<8;i++){const z=2.6-i*.95;for(const k of i%2?[-.8,.8]:[0])L.push([ball,'#9dfff0',at(k,1.92*Math.sqrt(Math.max(.05,1-(z/4.6)**2-(k/2.7)**2)),z,.24,.14,.24)]);}L.push([pipe([[0,1.7,2.6],[0,2.7,3.3],[0,2.9,4.2]],.07,12,6),'#5fc9d8',at(0,0,0)],[ball,'#fff3a0',at(0,2.8,4.35,.34)]);return L;}),GLOW);
  halo(q,'#fff3a0',5,0,2.8,4.35);halo(q,'#4fe3d8',9,0,1.6,0);return{o,q,rad:3.9,cy:.9};},

 tall(){const o=new T.Group(),q=new T.Group();o.add(q);
  add(q,geoc('tall',()=>{const L=[[SPH,'#f2c14e',at(0,8.1,0,.72,.68,1.05)],[SPH,'#fff0c2',at(0,7.98,.06,.64,.56,.96)],[pipe([[0,8.3,.7],[0,9.1,1],[0,10.1,.95]],.17,12,8),'#f2c14e',at(0,0,0)],[SPH,'#f2c14e',at(0,10.4,1.1,.5,.44,.55)],[ball,'#fff0c2',at(0,10.25,1.5,.3,.22,.28)]];
   for(let i=0;i<4;i++)L.push([tor(.19,.05,6.2832,6,14),'#d9892b',at(0,8.75+i*.35,.9+i*.03,1,1,1,1.45)]);for(const k of[-1,1]){eye(L,k*.36,10.52,1.42,.26,'#d6447c');L.push([pipe([[k*.2,10.75,1],[k*.34,11.3,.95],[k*.6,11.75,1.1]],.045,8,6),'#d9892b',at(0,0,0)]);}smile(L,0,10.2,1.76,.12);for(let i=0;i<5;i++)L.push([ball,'#d9892b',at(0,8.72-(i-2)**2*.05,(i-2)*.36,.14,.12,.14)]);return L;}));
  add(q,geoc('tallG',()=>[-1,1].flatMap(k=>[[ball,'#ff9fe0',at(k*.64,11.8,1.12,.17)],[ball,'#ffd9f4',at(k*.62,8.25,.3,.1,.16,.16)],[ball,'#ffd9f4',at(k*.62,8.2,-.3,.1,.14,.14)]])),GLOW);halo(q,'#ff8fd8',2.6,.64,11.8,1.12);halo(q,'#ff8fd8',2.6,-.64,11.8,1.12);
  const lg=geoc('tallL',()=>{const L=[[cyl(.1,.08,3.9,8),'#f2c14e',at(0,-1.95,0)],[ball,'#d9892b',at(0,-3.95,0,.17)],[cyl(.08,.07,3.9,8),'#f2c14e',at(0,-5.85,0)],[ball,'#d9892b',at(0,-7.75,.08,.22,.12,.3)]];
   for(let j=0;j<4;j++)for(let i=0;i<9;i++){const a=i*.698+j*.3;L.push([LOWB,j%2?'#ffffff':'#fbe3ec',mul(at(0,-6-j*.3,0),ry(a),at(0,0,.13,.1,.2,.1,-.25))]);}return L;});
  const legs=[];for(const z of[.6,-.6])for(const k of[-1,1]){const l=add(q,lg,CLAY,k*.45,7.85,z);l.rotation.z=k*.09;legs.push(l);}return{o,q,legs,rad:3.4,cy:8.6};},

 kite(){const o=new T.Group(),q=new T.Group();o.add(q);
  add(q,geoc('kite',()=>{const L=[[SPH,'#5a7be0',at(0,0,.2,.85,.42,1.7)],[SPH,'#eaf2ff',at(0,-.12,.3,.76,.36,1.55)],[pipe([[0,0,-1.2],[0,.15,-3],[0,-.1,-4.8],[0,.2,-6.4]],.08,22,6),'#5a7be0',at(0,0,0)]];for(const k of[-1,1]){eye(L,k*.5,.2,1.45,.22,'#ff8a3d');L.push([pipe([[k*.42,-.05,1.6],[k*.5,-.1,2.1],[k*.32,-.12,2.4]],.11,10,8),'#4763c4',at(0,0,0)]);}smile(L,0,-.02,1.86,.16);return L;}));
  add(q,geoc('kiteG',()=>[[ball,'#8ff5ff',at(0,.2,-6.5,.26)],[ball,'#8ff5ff',at(0,.42,.5,.14,.06,.14)],[ball,'#8ff5ff',at(0,.44,0,.17,.06,.17)],[ball,'#8ff5ff',at(0,.38,-.5,.13,.06,.13)]]),GLOW);halo(q,'#5fe0ff',4,0,.2,-6.5);
  const wing=k=>{const s=new T.Shape();s.moveTo(0,1.5);s.quadraticCurveTo(1.8,1.5,4.4,-.7);s.quadraticCurveTo(2.4,-.55,1.6,-1.1);s.quadraticCurveTo(.8,-1.5,0,-1.1);const g=new T.ExtrudeGeometry(s,{depth:.08,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:10}),w=new T.Group();
   const dots=[[1.1,.35,.18],[1.9,0,.15],[2.7,-.25,.12],[3.4,-.45,.09]];add(w,geoc('kw',()=>[[g,'#6e8df0',at(0,0,0,1,1,1,1.5708)]]));add(w,geoc('kwg',()=>dots.map(([x,z,r])=>[ball,'#bdf8ff',at(x,.07,z,r,.05,r)])),GLOW);w.scale.x=k;w.position.x=k*.45;q.add(w);return w;};
  const wl=wing(1),wr=wing(-1);wr.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.side=T.DoubleSide;}});return{o,q,wl,wr,rad:3.6,cy:0};},

 gas(){const o=new T.Group(),q=new T.Group();o.add(q);
  add(q,geoc('gasG',()=>[[SPH,'#ffb3de',at(0,.5,0,.75,.6,.75)],[ball,'#fff2c9',at(0,.4,0,.36)],[tor(1.52,.07,6.2832,8,36),'#ff9ad5',at(0,-.28,0,1,1,1,1.5708)]]),GLOW);halo(q,'#ff7ac8',7.5,0,.4,0);
  add(q,geoc('gasE',()=>{const L=[];for(const k of[-1,1])eye(L,k*.55,.2,1.42,.24,'#7a4bd0');smile(L,0,.06,1.62,.13,'#8a2a6a');return L;}));
  const d=add(q,geoc('gas',()=>[[new T.SphereGeometry(1.7,30,18,0,6.2832,0,1.8),'#ffc4e8',at(0,.1,0,1,1.05,1)]]),JELLY);d.renderOrder=2;
  const ten=[];const tg=geoc('gasT',()=>[[pipe([[0,0,0],[.16,-.8,0],[-.14,-1.6,.06],[.1,-2.5,0],[0,-3.3,0]],.065,18,6),'#ff9ad5',at(0,0,0)],[ball,'#fff2c9',at(0,-3.35,0,.13)]]);for(let i=0;i<8;i++){const a=i*.785,t=add(q,tg,GLOW,Math.sin(a)*1.1,-.3,Math.cos(a)*1.1);t.rotation.y=a;t.scale.y=.7+(i%3)*.2;ten.push(t);}return{o,q,ten,d,rad:2.1,cy:-.3};},

 fluff(){const o=new T.Group(),q=new T.Group();o.add(q);
  add(q,geoc('fluff',()=>{const L=[[SPH,'#fbeef4',at(0,1,0,.86)]],up=new T.Vector3(0,1,0),n=150;for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,a=i*2.39996,r=Math.sqrt(1-y*y),v=new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r);if(v.z>.72&&Math.abs(v.y-.05)<.55)continue;const m=new M4().compose(v.clone().multiplyScalar(.9).add(new T.Vector3(0,1,0)),new T.Quaternion().setFromUnitVectors(up,v.clone().add(new T.Vector3(0,-.35,0)).normalize()),new T.Vector3(1,1,1));L.push([FUR,['#ffffff','#fbe9f2','#efe0f7'][i%3],m]);}
   for(const k of[-1,1]){eye(L,k*.28,1.12,.78,.17,'#5a3b8c');L.push([ball,'#d9a4c4',at(k*.3,.12,.3,.2,.12,.26)],[ball,'#d9a4c4',at(k*.42,1.86,.1,.12,.12,.08)]);}L.push([ball,'#d9779f',at(0,.98,.9,.08,.06,.06)]);smile(L,0,.92,.88,.09);return L;}),FURM).castShadow=true;
  add(q,geoc('fluffG',()=>[-1,1].map(k=>[ball,'#ffd27a',at(k*.48,.92,.78,.12,.09,.06)])),GLOW);halo(q,'#ffc46a',2.6,0,1,.5);return{o,q,rad:1.2,cy:1};},

 lamp(){const o=new T.Group(),q=new T.Group();
  add(o,geoc('lampH',()=>{const L=[[cyl(1.15,1.15,.06,24),'#0c1420',at(0,.05,0)]];for(let i=0;i<9;i++){const a=i*.698;L.push([ico(.46,1),i%2?'#5d7f86':'#4b6a74',at(Math.sin(a)*1.4,.12,Math.cos(a)*1.4,1,.75+(i%3)*.15,1,i,a)]);}return L;}));
  o.add(q);add(q,geoc('lamp',()=>{const L=[[SPH,'#6a4fb0',at(0,.7,0,.88,1.1,.8)],[SPH,'#cdbcf5',at(0,.5,.22,.66,.8,.64)],[pipe([[0,1.7,.1],[0,2.6,.15],[0,2.9,.75]],.06,12,6),'#8b70d6',at(0,0,0)]];for(const k of[-1,1]){eye(L,k*.42,1.36,.55,.46,'#ffc93c');L.push([ball,'#8b70d6',at(k*.86,.7,.3,.18,.36,.2,0,0,k*.5)]);}smile(L,0,.82,.84,.16);return L;}));
  add(q,geoc('lampG',()=>[[ball,'#fff6b8',at(0,2.72,.95,.27)],...[-1,1].map(k=>[ball,'#9dffd8',at(k*.5,.35,.72,.09)])]),GLOW);halo(q,'#fff0a0',5,0,2.72,.95);return{o,q,rad:1.6,cy:1.3};}
};

/* 行為。E 是環境：車的位置和速度、車燈、光糖、時間 */
const turnTo=(c,a,k)=>{const d=mod(a-c.yaw+Math.PI,6.2832)-Math.PI;c.yaw+=d*Math.min(1,k);};
/* 車子撞得到的範圍：[半徑, 最低, 最高]，高度從生物的位置算起。和模型的大小要一致 */
const BODY={flat:[2.1,0,2.3],leaf:[1.9,0,3.2],rock:[1.7,-.5,1.9],roll:[1.15,0,2],whale:[4,-2,2],tall:[1.2,0,12],kite:[3,-1,1],gas:[1.8,-4,1.9],fluff:[1.25,0,2.1],lamp:[1.8,0,3]};
function walk(c,dt,sp){let nx=c.x+Math.sin(c.yaw)*sp*dt,nz=c.z+Math.cos(c.yaw)*sp*dt;
  /* 走到車子旁邊就繞過去，不會鑽進車裡 */
  if(phase==='play'){const m=BODY[c.id][0]+2.3,dx=nx-P.x,dz=nz-P.z,d=Math.hypot(dx,dz);if(d<m&&d<Math.hypot(c.x-P.x,c.z-P.z)){const k=Math.sin(c.yaw)*dz-Math.cos(c.yaw)*dx>0?1:-1;nx=c.x+dz/d*k*sp*dt;nz=c.z-dx/d*k*sp*dt;}}
  if(world.free(nx,nz,c.id==='flat'?2.3:1.2)){c.x=nx;c.z=nz;return true;}c.dir=c.yaw+2.2;return false;}
/* 慢慢逛，不離家太遠 */
function roam(c,dt,sp,range){c.w-=dt;if(c.w<0){c.go=!c.go;c.w=c.go?3+Math.random()*4:1.5+Math.random()*3;const h=Math.hypot(c.x-c.hx,c.z-c.hz);c.dir=h>range?Math.atan2(c.hx-c.x,c.hz-c.z):c.yaw+(Math.random()-.5)*2.4;}if(c.go){turnTo(c,c.dir,dt*2);walk(c,dt,sp);}return c.go;}
/* 去吃光糖：回傳有沒有被吸引 */
function lured(c,E,dt,sp,range=34){const l=E.lure;if(!l)return false;const d=Math.hypot(l.x-c.x,l.z-c.z);if(d>range)return false;turnTo(c,Math.atan2(l.x-c.x,l.z-c.z),dt*4);if(d>2.6)walk(c,dt,sp);else l.eat=1;return true;}
/* 膽小的生物：車越快，聽得越遠 */
function scared(c,E,dt,sp){const d=Math.hypot(E.x-c.x,E.z-c.z),hear=9+Math.abs(E.sp)*1.35;if(c.flee<=0&&d<hear&&!E.lure){c.flee=3;c.dir=Math.atan2(c.x-E.x,c.z-E.z)+(Math.random()-.5)*.7;if(d<40)E.spook(c);}if(c.flee>0){c.flee-=dt;turnTo(c,c.dir,dt*8);if(!walk(c,dt,sp))c.yaw=c.dir;return true;}return false;}
const swing=(legs,ph,a)=>legs.forEach((l,i)=>l.rotation.x=Math.sin(ph+(i%2?Math.PI:0)+(i>>1)*1.9)*a);
const TICK={
 flat(c,dt,E){const l=lured(c,E,dt,2.2),d=Math.hypot(E.x-c.x,E.z-c.z);let go=l;if(!l){if(d<11){turnTo(c,Math.atan2(E.x-c.x,E.z-c.z),dt*1.2);go=false;}else go=roam(c,dt,1.5,16);}c.ph+=dt*(go?5:0);swing(c.m.legs,c.ph,go?.4:0);blink(c.m.lids,E.t,c.s);c.m.q.position.y=Math.sin(E.t*2+c.s)*.03;},
 leaf(c,dt,E){c.yaw=world.sunYaw;c.m.q.rotation.z=Math.sin(E.t*.7+c.s)*.03;},
 rock(c,dt,E){c.show=Math.max(0,c.show-dt);const k=c.k+=((c.show>0?1:0)-c.k)*Math.min(1,dt*4);if(c.show>0)turnTo(c,Math.atan2(E.x-c.x,E.z-c.z),dt*2);c.m.q.position.y=-.35+k*.45+(k>.9?Math.sin(E.t*3)*.04:0);c.m.f.visible=k>.06;c.m.e.scale.y=Math.max(.05,k*(Math.sin(E.t*1.3+c.s)>.985?.1:1));},
 roll(c,dt,E){const f=scared(c,E,dt,11),l=!f&&lured(c,E,dt,3.4);if(!f&&!l)roam(c,dt,1.2,14);c.k+=((f?1:0)-c.k)*Math.min(1,dt*9);c.m.f.visible=c.k<.5;c.m.f.scale.setScalar(Math.max(.05,1-c.k));if(f)c.m.q.rotation.x+=dt*11;else c.m.q.rotation.x*=Math.max(0,1-dt*6),c.m.q.rotation.x=mod(c.m.q.rotation.x,6.2832);c.m.q.position.y=1+(l||c.go?Math.abs(Math.sin(E.t*7))*.08:0);},
 whale(c,dt,E){const w=world.lake,l=E.lure&&Math.hypot(E.lure.x-w.x,E.lure.z-w.z)<w.r;c.w+=dt;const up=l||c.w%26<13;c.k+=((up?1:0)-c.k)*Math.min(1,dt*1.1);c.a=(c.a||0)+dt*.09;c.x=w.x+Math.sin(c.a)*6;c.z=w.z+Math.cos(c.a)*6;c.yaw=c.a+1.5708;c.fy=w.y-7+c.k*6.9+Math.sin(E.t*1.2)*.15;c.m.q.rotation.x=-.05+(1-c.k)*.25;c.hide=c.k<.75;if(l&&c.k>.8)E.lure.eat=1;},
 tall(c,dt,E){const l=lured(c,E,dt,2.6),go=l||roam(c,dt,2.1,26);c.ph+=dt*(go?2.1:0);swing(c.m.legs,c.ph,go?.24:0);c.m.q.position.y=Math.sin(E.t*1.1+c.s)*.08;c.m.q.rotation.z=Math.sin(c.ph)*.02;},
 kite(c,dt,E){c.a=(c.a??c.s)+dt*.2;const r=22;c.x=c.hx+Math.sin(c.a)*r;c.z=c.hz+Math.cos(c.a)*r;c.yaw=c.a+1.5708;c.fy=world.h(c.hx,c.hz)+15+Math.sin(E.t*.5+c.s)*2.5;const f=Math.sin(E.t*1.5+c.s)*.28+.12;c.m.wl.rotation.z=f;c.m.wr.rotation.z=-f;c.m.q.rotation.z=.22;},
 gas(c,dt,E){c.a=(c.a??c.s)+dt*.07;c.x=c.hx+Math.sin(c.a)*7;c.z=c.hz+Math.cos(c.a*1.3)*7;turnTo(c,Math.atan2(E.x-c.x,E.z-c.z),dt*.8);const d=Math.hypot(E.x-c.x,E.z-c.z);c.k+=((d<15?1:0)-c.k)*Math.min(1,dt*2);c.fy=world.h(c.x,c.z)+6.2+c.k*3+Math.sin(E.t*.8+c.s)*.9;const p=1+Math.sin(E.t*2+c.s)*.05;c.m.d.scale.set(p,2-p,p);c.m.ten.forEach((t,i)=>t.rotation.x=Math.sin(E.t*1.6+i)*.12);},
 fluff(c,dt,E){const f=scared(c,E,dt,6.5),l=!f&&lured(c,E,dt,3.6);let go=f||l;if(!go){const d=Math.hypot(c.x-c.hx,c.z-c.hz);if(d>.6){turnTo(c,Math.atan2(c.hx-c.x,c.hz-c.z),dt*3);walk(c,dt,2.4);go=true;}else turnTo(c,c.s,dt*2);}c.ph+=dt*(go?9:2.4);c.m.q.position.y=go?Math.abs(Math.sin(c.ph))*.8:0;const b=1+Math.sin(c.ph)*.03;c.m.q.scale.set(b,2-b,b);},
 lamp(c,dt,E){const d=Math.hypot(E.x-c.x,E.z-c.z),afraid=E.lamp&&d<48||d<4;c.w=afraid?1.6:c.w-dt;const up=c.w<0;c.k+=((up?1:0)-c.k)*Math.min(1,dt*(up?1.6:5));turnTo(c,Math.atan2(E.x-c.x,E.z-c.z),dt*2);c.m.q.position.y=-3.2+c.k*3.2+(up?Math.sin(E.t*2+c.s)*.08:0);c.m.q.visible=c.k>.03;c.hide=c.k<.7;if(afraid&&E.lamp&&d<40)E.glare();}
};
