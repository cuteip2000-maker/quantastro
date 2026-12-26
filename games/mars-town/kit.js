/* 共用零件：太空小動物和做模型的小工具，取自星球建造的 chars.js 和 models.js。要改造型請改 models.js。 */
const T=THREE;
const SUITS=['#ff5f8f','#ff9b3d','#ffd23f','#4fd18b','#3fb8ff','#8c6bff','#f5f5fb','#3b4468'];
const ANIMALS=[{id:'cat',name:'貓',fur:'#ffb45e'},{id:'rabbit',name:'兔',fur:'#fff1f4'},{id:'bear',name:'熊',fur:'#a8714a'},{id:'frog',name:'蛙',fur:'#7fd957'}];
const FONT='"Chiron GoRound TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(a,b)=>((a%b)+b)%b;
const mat=(c,o)=>new T.MeshLambertMaterial({color:c,...o}),matC={};const M=c=>matC[c]||(matC[c]=mat(c));
function canvasTex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
const mix=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString();

/* 合併幾何，用頂點顏色，一隻角色只要畫幾次 */
/* 小顆的球用面數少的版本，學校電腦比較順 */
const LOWB=new T.SphereGeometry(1,8,6);
function merge(list){const P=[],N=[],C=[],c=new T.Color();for(let[g0,col,m]of list){if(m&&g0===ball&&m.getMaxScaleOnAxis()<.15)g0=LOWB;const g=(g0.index?g0.toNonIndexed():g0.clone());if(m)g.applyMatrix4(m);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);c.set(col);for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b);}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));return o;}
const at=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const VC=new T.MeshLambertMaterial({vertexColors:true}),GLASS=new T.MeshPhongMaterial({color:'#cfefff',transparent:true,opacity:.26,shininess:120,specular:'#ffffff',depthWrite:false});
const SPH=new T.SphereGeometry(1,18,14),CAP=new T.CapsuleGeometry(1,1,5,12),gc={};
const DOME=new T.SphereGeometry(1,20,14),BLOB=new T.CircleGeometry(.55,20),BLOBM=new T.MeshBasicMaterial({color:'#20104a',transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
function nameTag(name,col='#ffffff'){const t=canvasTex(256,64,(c,w,h)=>{c.font=`800 32px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#5a1f16';c.strokeText(name,w/2,h/2,240);c.fillStyle=col;c.fillText(name,w/2,h/2,240);});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(2.6,.65,1);s.position.y=2.45;return s;}


const CR='#f6ecdc',CR2='#e4d6c0',OR='#f58a22',OR2='#d96c12',TE='#2b9aa3',DK='#33434f',ME='#a9afb8',GR='#5aa632',GR2='#7cc242',SO='#7a4a2c',BLU='#2d7fd0',RED='#e23a30',GL='#ffd27a';
const M4=T.Matrix4,cyl=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n),box=(x,y,z)=>new T.BoxGeometry(x,y,z),cone=(r,h,n=16)=>new T.ConeGeometry(r,h,n),tor=(r,q,arc=6.2832,a=10,b=28)=>new T.TorusGeometry(r,q,a,b,arc),dome=(r,n=26)=>new T.SphereGeometry(r,n,12,0,6.2832,0,1.5708),ico=(r,d=1)=>new T.IcosahedronGeometry(r,d),cap=(r,l)=>new T.CapsuleGeometry(r,l,4,12),octa=r=>new T.OctahedronGeometry(r);
const ball=new T.SphereGeometry(1,14,10),ry=a=>new M4().makeRotationY(a),mul=(...m)=>m.reduce((a,b)=>new M4().multiplyMatrices(a,b));
const lathe=(p,n=28)=>new T.LatheGeometry(p.map(v=>new T.Vector2(...v)),n);
/* 圓角方塊：w 寬 h 高 d 深，r 圓角 */
const RB={};function rbox(w,h,d,r=.12){r=Math.min(r,w*.49,h*.49,d*.49);const k=[w,h,d,r].join();if(RB[k])return RB[k];const n=r>.1?6:4,g=new T.BoxGeometry(w,h,d,n,n,n),p=g.attributes.position,q=g.attributes.normal,H=[w/2,h/2,d/2],v=new T.Vector3(),c=new T.Vector3();
  /* 把格線擠到圓角附近，再往外推成圓弧 */
  const sn=(x,m)=>{const t=x/m,j=Math.round((t+1)/2*n),e=n/2;return j===e?0:(j<e?-1:1)*(m-r+r*Math.tan((Math.abs(j-e)-1)/(e-1)*Math.PI/4));};
  for(let i=0;i<p.count;i++){v.set(sn(p.getX(i),H[0]),sn(p.getY(i),H[1]),sn(p.getZ(i),H[2]));c.set(cl(v.x,r-H[0],H[0]-r),cl(v.y,r-H[1],H[1]-r),cl(v.z,r-H[2],H[2]-r));v.sub(c).normalize();q.setXYZ(i,v.x,v.y,v.z);c.addScaledVector(v,r);p.setXYZ(i,c.x,c.y,c.z);}return RB[k]=g;}
/* 沿著點走的圓管 */
const pipe=(pts,r,n=24,k=10)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),n,r,k);
function arch(w,h,d){const s=new T.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI);s.lineTo(-r,0);const g=new T.ExtrudeGeometry(s,{depth:d,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:10});return g;}
function star(r,d){const s=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5,q=i%2?r*.48:r;s[i?'lineTo':'moveTo'](Math.sin(a)*q,Math.cos(a)*q);}s.closePath();return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});}
/* 圓窗：a 繞著建築的角度，r 牆的半徑，tl 往上仰 */
function port(s,g,a,y,r,q,tl=0,col=TE,warm=1,o=[0,0]){const b=mul(new M4().makeTranslation(o[0],0,o[1]),ry(a),at(0,y,r,1,1,1,-tl));s.push([tor(q,q*.2),CR,b],[ball,col,mul(b,at(0,0,-q*.12,q*.95,q*.95,q*.3))],[ball,'#d8f6f8',mul(b,at(-q*.38,q*.42,q*.15,q*.17,q*.12,q*.06))]);if(warm)g.push([ball,GL,mul(b,at(q*.18,-q*.3,q*.1,q*.36,q*.26,q*.1))]);}
const PET=['#f27ba6','#f7a531','#8a7be8','#fff6ea','#f0683c'];
function bloom(s,x,y,z,c,q=.13){for(let k=0;k<6;k++){const a=k*1.0472;s.push([ball,c,at(x+Math.sin(a)*q,y,z+Math.cos(a)*q,q*.68,q*.42,q*.68)]);}s.push([ball,'#ffc233',at(x,y+q*.22,z,q*.55,q*.42,q*.55)]);}
function sprig(s,x,z,k=1,y=0){for(let i=0;i<5;i++){const a=i*1.2566+x*9;s.push([ball,i%2?GR:GR2,at(x+Math.sin(a)*.13*k,y+.1*k,z+Math.cos(a)*.13*k,.07*k,.17*k,.07*k,Math.cos(a)*.6,0,-Math.sin(a)*.6)]);}}
function charGeo(a,col){const k=a+col;if(gc[k])return gc[k];const id=ANIMALS[a].id,f={cat:'#f0962e',rabbit:'#fbf1ec',bear:'#a9683a',frog:'#5cb83a'}[id],lt={cat:'#ffe6c4',rabbit:'#ffffff',bear:'#d9a878',frog:'#8fdc5a'}[id],dk=mix(col,'#101a3a',.28),B=[];
  B.push([lathe([[0,.34],[.33,.36],[.42,.5],[.41,.75],[.34,.95],[0,1]],20),col,at(0,0,0)],[rbox(.42,.46,.14,.065),CR,at(0,.68,.38,1,1,1,-.08)],[tor(.33,.085,6.2832,10,24),CR,at(0,.98,0,1,1,1,1.5708)],[ball,OR,at(.1,.78,.445,.085,.085,.03)],[star(.05,.01),'#ffffff',at(.1,.78,.472)],[rbox(.54,.56,.24,.09),dk,at(0,.74,-.42)],[rbox(.44,.1,.06,.03),CR,at(0,.72,-.55)],[ball,OR,at(0,.86,-.55,.075)]);for(const s of[-1,1])B.push([rbox(.09,.5,.06,.025),CR,at(s*.26,.74,.335,1,1,1,-.12)],[cyl(.13,.13,.12,14),CR,at(s*.62,1.42,0,1,1,1,0,0,1.5708)],[ball,BLU,at(s*.69,1.42,0,.05,.1,.1)]);
  B.push([ball,f,at(0,1.4,0,.42,.38,.38)]);const eye=(x,y,z)=>B.push([new T.TorusGeometry(.06,.018,6,8,3.1416),'#2a1c14',at(x,y,z,1,1,1,-.1,x*.8)]);
  if(id==='frog'){for(const s of[-1,1]){B.push([ball,f,at(s*.2,1.72,.06,.14)],[ball,'#ffffff',at(s*.2,1.73,.14,.1,.1,.08)],[ball,'#1b1410',at(s*.2,1.73,.205,.06,.07,.03)],[ball,'#ffffff',at(s*.18,1.76,.23,.02)],[ball,'#ff9d9d',at(s*.27,1.38,.29,.065,.045,.03)]);}B.push([ball,lt,at(0,1.24,.1,.3,.18,.26)],[new T.TorusGeometry(.17,.017,6,14,3.1416),'#1f5a18',at(0,1.43,.375,1,.6,1,-.25,0,Math.PI)]);}
  else{for(const s of[-1,1]){eye(s*.17,1.42,.36);B.push([ball,'#ff9d9d',at(s*.27,1.31,.28,.06,.04,.03)]);}B.push([ball,lt,at(0,1.3,.3,.15,.1,.1)],[ball,id==='rabbit'?'#f28aa0':'#4a2a1a',at(0,1.35,.395,.045,.033,.03)]);}
  if(id==='cat')for(const s of[-1,1])B.push([cone(.15,.26,4),f,at(s*.24,1.76,0,1,1,.6,0,0,-s*.3)],[cone(.09,.17,4),'#ffb9a8',at(s*.24,1.75,.05,1,1,.4,0,0,-s*.3)],[box(.1,.025,.03),'#c46a14',at(s*.33,1.4,.24,1,1,1,0,s*.8)],[box(.1,.025,.03),'#c46a14',at(s*.34,1.34,.22,1,1,1,0,s*.8)]);if(id==='cat')for(const x of[-.1,0,.1])B.push([box(.035,.12,.03),'#c46a14',at(x,1.71,.22,1,1,1,-.9)],[box(.035,.14,.03),'#c46a14',at(x,1.68,-.26,1,1,1,.8)]);
  if(id==='rabbit')for(const s of[-1,1])B.push([cap(.09,.28),f,at(s*.15,1.88,-.02,1,1,.7,0,0,-s*.1)],[cap(.05,.22),'#ffb0c2',at(s*.15,1.88,.04,1,1,.5,0,0,-s*.1)]);
  if(id==='bear')for(const s of[-1,1])B.push([ball,f,at(s*.29,1.7,0,.13,.13,.08)],[ball,lt,at(s*.29,1.7,.05,.08,.08,.05)]);
  const limb=merge([[cap(.125,.16),col,at(0,-.13,0)],[tor(.115,.035,6.2832,8,16),CR,at(0,-.28,0,1,1,1,1.5708)],[ball,f,at(0,-.36,.01,.125,.13,.12)]]),leg=merge([[cap(.155,.08),col,at(0,-.1,0)],[ball,dk,at(0,-.25,.05,.165,.11,.22)],[ball,'#ffffff',at(0,-.32,.05,.17,.05,.225)]]);return gc[k]={body:merge(B),limb,leg};}
const CLAY=new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:'#3a3630'}),GLOW=new T.MeshBasicMaterial({vertexColors:true}),CLEAR=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.24,shininess:130,specular:'#ffffff',depthWrite:false}),WET=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.62,shininess:120,specular:'#ffffff',depthWrite:false});
GLASS.color.set('#dff6ff');GLASS.opacity=.2;
