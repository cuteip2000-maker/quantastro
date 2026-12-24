/* 共用的角色和小工具，取自太空派對闖關的 view.js。模型在 models.js。 */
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
/* an：0 站 1 跑 2 空中 3 撲 4 被撞飛 5 慶祝 */
function poseChar(g,an,sp,dt,floorY){const u=g.userData,q=u.q;u.ph+=dt*(an===1?6+sp*.75:3);const s=Math.sin(u.ph);let aL=0,aR=0,aZ=.25,l1=0,l2=0,rx=0,rz=0,y=0;
  if(an===1){l1=s*.95;l2=-l1;aL=-s*.9;aR=s*.9;rx=.13;y=Math.abs(s)*.07;}else if(an===2){aZ=2.2;l1=.5;l2=-.4;rx=.05;}else if(an===3){rx=1.25;aL=aR=-2.9;l1=l2=.3;y=.35;}
  else if(an===4){u.tum=(u.tum||0)+dt*11;rx=-u.tum;aZ=1.6+s*.6;l1=s;l2=-s;y=.3;}else if(an===5){aZ=2.6+s*.25;y=Math.abs(s)*.28;}else{aZ=.22+s*.03;y=s*.012;}
  if(an!==4){u.tum=0;}const k=Math.min(1,dt*16),f=(o,p,v)=>o[p]+=(v-o[p])*k;
  f(u.aL.rotation,'x',aL);f(u.aR.rotation,'x',aR);f(u.aL.rotation,'z',-aZ);f(u.aR.rotation,'z',aZ);f(u.lL.rotation,'x',l1);f(u.lR.rotation,'x',l2);if(an===4)q.rotation.x=rx;else{q.rotation.x=mod(q.rotation.x+3.1416,6.2832)-3.1416;f(q.rotation,'x',rx);}q.position.y+=(y-q.position.y)*k;
  const h=g.position.y-floorY;u.bl.visible=floorY>-900&&h<16;u.bl.position.y=-h+.04;u.bl.scale.setScalar(cl(1-h*.045,.4,1));}
function nameTag(name,col='#ffffff'){const t=canvasTex(256,64,(c,w,h)=>{c.font=`800 32px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#2a1a5e';c.strokeText(name,w/2,h/2,240);c.fillStyle=col;c.fillText(name,w/2,h/2,240);});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(2.6,.65,1);s.position.y=2.45;return s;}

