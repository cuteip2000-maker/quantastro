/* 畫面：火星地形、天空、沙塵、建築、居民、火箭。不改規則，只把 S（data.js 的狀態）畫出來。 */
const C=4,X=c=>(c-MID)*C,PADX=X(MID+1),PADZ=X(MID+1);
let R3,scene,cam,sunL,hemi,town=null,ground,dustP,starP,grid,ghost,rocketG,sunS;
const col=h=>new T.Color(h),cA=new T.Color(),cB=new T.Color();
/* 地面高度：中間是平的，外圍是沙丘和隕石坑邊緣 */
function hills(x,z){const d=Math.hypot(x,z),e=cl((d-29)/26,0,1),k=e*e*(3-2*e),a=Math.atan2(z,x);const dune=(Math.sin(x*.11+z*.05)+Math.sin(z*.13-x*.04+1.7))*.5+1;const rim=Math.exp(-(((d-86-7*Math.sin(a*3+1))/13)**2))*(11+4*Math.sin(a*5)+3*Math.sin(a*9+2));return k*(dune*1.5+rim)-.02;}
function initView(cv){R3=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;scene=new T.Scene();scene.fog=new T.Fog('#e8b488',70,190);scene.background=col('#e8b488');cam=new T.PerspectiveCamera(36,1,1,420);
  hemi=new T.HemisphereLight('#fff1e2','#b0644a',1.5);sunL=new T.DirectionalLight('#fff0d8',2.4);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);Object.assign(sunL.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:10,far:150});sunL.shadow.bias=-.0006;sunL.shadow.normalBias=.08;scene.add(hemi,sunL,sunL.target);
  const tx=new T.TextureLoader().load(TEX.ground);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.MirroredRepeatWrapping;tx.repeat.set(11,11);tx.anisotropy=8;
  const g=new T.PlaneGeometry(260,260,130,130);g.rotateX(-HP);const p=g.attributes.position,cs=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=hills(x,z);p.setY(i,h);const n=.5+.25*Math.sin(x*.09+Math.sin(z*.07)*2)+.25*Math.sin(z*.12+x*.03);cA.setRGB(1.5,1.95,2.5).lerp(cB.setRGB(1.32,1.6,1.9),n).lerp(cB.setRGB(1.15,1.2,1.35),cl(h/14,0,.8));cs.push(cA.r,cA.g,cA.b);}
  g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.computeVertexNormals();ground=new T.Mesh(g,new T.MeshLambertMaterial({map:tx,vertexColors:true}));ground.receiveShadow=true;scene.add(ground);
  /* 遠方的平頂山和散落的石頭 */
  const r=rng(8),mes=[];for(let i=0;i<13;i++){const a=i/13*6.283+r()*.3,d=100+r()*18,q=7+r()*9,h=10+r()*9;mes.push([lathe([[0,h],[q*.8,h],[q*.92,h*.92],[q*.96,h*.6],[q*1.3,h*.25],[q*1.7,-2]],11),['#d97a50','#cc6b45','#e0885c'][i%3],at(Math.cos(a)*d,0,Math.sin(a)*d,1,1,.8,0,r()*3)]);}
  scene.add(new T.Mesh(merge(mes),new T.MeshLambertMaterial({vertexColors:true})));
  const im=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({color:'#b9745a'}),260),o=new T.Object3D();for(let i=0;i<260;i++){const a=r()*6.283,d=i<70?6+r()*22:29+r()*50,x=Math.cos(a)*d,z=Math.sin(a)*d,q=i<70?.06+r()*.13:.15+r()*r()*1.5;o.position.set(x,hills(x,z)+q*.2,z);o.rotation.set(r()*3,r()*3,r()*3);o.scale.set(q,q*.75,q*(.8+r()*.5));o.updateMatrix();im.setMatrixAt(i,o.matrix);}im.castShadow=im.receiveShadow=true;scene.add(im);
  /* 星星、太陽、沙塵 */
  const sp=[];for(let i=0;i<700;i++){const a=r()*6.283,y=r(),q=Math.sqrt(1-y*y);sp.push(Math.cos(a)*q*380,y*380,Math.sin(a)*q*380);}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));starP=new T.Points(sg,new T.PointsMaterial({color:'#ffffff',size:2,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));scene.add(starP);
  const gl=canvasTex(128,128,(c,w)=>{const q=c.createRadialGradient(64,64,6,64,64,64);q.addColorStop(0,'#fffdf2');q.addColorStop(.22,'#fff6d8');q.addColorStop(.3,'#cfe6ff88');q.addColorStop(1,'#a9cdf500');c.fillStyle=q;c.fillRect(0,0,w,w);});sunS=new T.Sprite(new T.SpriteMaterial({map:gl,transparent:true,depthWrite:false,fog:false}));sunS.scale.setScalar(60);scene.add(sunS);
  const puff=canvasTex(64,64,(c,w)=>{const q=c.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'#ffd2a4cc');q.addColorStop(1,'#ffd2a400');c.fillStyle=q;c.fillRect(0,0,w,w);}),dp=[];for(let i=0;i<900;i++)dp.push((r()-.5)*110,r()*16,(r()-.5)*110);const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(dp,3));dustP=new T.Points(dg,new T.PointsMaterial({map:puff,size:4.6,transparent:true,opacity:0,depthWrite:false,color:'#ffcf9f'}));dustP.frustumCulled=false;dustP.visible=false;scene.add(dustP);
  /* 蓋東西時才出現的格線 */
  const gt=canvasTex(128,128,(c,w)=>{c.strokeStyle='#fff';c.lineWidth=5;c.setLineDash([14,18]);c.beginPath();c.roundRect(8,8,112,112,16);c.stroke();},1);gt.repeat.set(N,N);grid=new T.Mesh(new T.PlaneGeometry(N*C,N*C),new T.MeshBasicMaterial({map:gt,transparent:true,opacity:.6,depthWrite:false}));grid.rotation.x=-HP;grid.position.y=.14;grid.visible=false;scene.add(grid);}

/* ---- 小鎮 ---- */
const put3=(o,x,y)=>{o.position.set(X(x),0,X(y));return o;};
function buildTown(S,map){if(town){scene.remove(town.g);}town={g:new T.Group(),b:new Map(),links:new T.Group(),f:new Map(),S,map};scene.add(town.g);town.g.add(town.links);
  map.forEach((m,i)=>{if(!m)return;const x=i%N,y=i/N|0;if(m==='base'){const o=put3(model('base'),x,y);town.g.add(o,put3(model('slab'),x,y));const s=nameTag(S.name,'#ffffff');s.scale.set(4.4,1.1,1);s.position.y=4.5;o.add(s);town.tag=s;return;}const o=put3(model(m),x,y);if(m!=='pad')o.rotation.y=(i*7%4)*HP;town.g.add(o);});
  for(const x of S.b)addB(x,1);links();syncFolk();
  rocketG=new T.Group();const rk=model('rocket'),fl=model('flame');rocketG.add(rk,fl);rocketG.userData={fl,t:-1};rocketG.visible=false;rocketG.position.set(PADX,0,PADZ);town.g.add(rocketG);}
function addB(x,old){const o=put3(building(BL[x.t].id,x.x*2+x.y),x.x,x.y);o.add(model('slab'));o.userData.pop=old?1:0;o.userData.x=x;town.g.add(o);town.b.set(x,o);return o;}
function delB(x){const o=town.b.get(x);if(o)town.g.remove(o);town.b.delete(x);links();}
/* 有空氣的建築相鄰時，用玻璃走道接起來；其他的鋪石板路 */
const AIR=new Set(['hab','green','park','oxy','recycle','base','fix']);
function links(){const L=town.links;while(L.children.length)L.remove(L.children[0]);const all=[{x:MID,y:MID,id:'base'},...town.S.b.map(b=>({x:b.x,y:b.y,id:BL[b.t].id}))],at2=new Map(all.map(b=>[cellOf(b.x,b.y),b]));for(const b of all)for(const[dx,dy]of[[1,0],[0,1]]){if(b.x+dx>=N)continue;const o=at2.get(cellOf(b.x+dx,b.y+dy));if(!o)continue;const m=model(AIR.has(b.id)&&AIR.has(o.id)?'tube':'path');m.position.set(X(b.x)+dx*2,.02,X(b.y)+dy*2);if(dy)m.rotation.y=HP;L.add(m);}}

/* 壞掉、要擦的標示 */
const SG={};function sign(k){if(!SG[k])SG[k]=new T.SpriteMaterial({map:canvasTex(128,128,(c,w)=>{c.fillStyle=k==='br'?'#d43a2a':'#fff';c.beginPath();c.arc(64,58,50,0,7);c.fill();c.beginPath();c.moveTo(44,98);c.lineTo(84,98);c.lineTo(64,124);c.fill();c.fillStyle=k==='br'?'#fff':'#a34a1c';c.font=`900 ${k==='br'?74:46}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(k==='br'?'!':'擦',64,62);}),depthTest:false,transparent:true});const s=new T.Sprite(SG[k]);s.scale.setScalar(1.7);s.position.y=4.3;s.renderOrder=5;return s;}
const SM=new T.MeshBasicMaterial({color:'#5b4a48',transparent:true,opacity:.55,depthWrite:false});
const bitG=new T.IcosahedronGeometry(.14,0),bitC={},bits=[];
function burst(x,y,z,cols,n=12,sp=4){for(let i=0;i<n&&bits.length<160;i++){const c=cols[i%cols.length],m=new T.Mesh(bitG,bitC[c]||(bitC[c]=new T.MeshLambertMaterial({color:c})));const a=Math.random()*6.283;m.position.set(x+Math.cos(a)*.8,y,z+Math.sin(a)*.8);m.scale.setScalar(.8+Math.random()*1.6);scene.add(m);bits.push({m,v:new T.Vector3(Math.cos(a)*sp*.5,sp*(.5+Math.random()*.6),Math.sin(a)*sp*.5),l:1});}}

/* ---- 居民：低重力，一跳一跳地走 ---- */
const FG={};function folkGeo(a,c){const k=a+'-'+c;if(FG[k])return FG[k];const G=charGeo(a,SUITS[c]),L=[];const add=(g,x,y,z,rz=0)=>{const q=g.clone();q.applyMatrix4(at(x,y,z,1,1,1,0,0,rz));L.push(q);};add(G.body,0,0,0);add(G.limb,-.42,.88,0,-.35);add(G.limb,.42,.88,0,.35);add(G.leg,-.19,.36,0);add(G.leg,.19,.36,0);
  const o=new T.BufferGeometry();for(const n of['position','normal','color']){let len=0;for(const g of L)len+=g.attributes[n].array.length;const A=new Float32Array(len);let i=0;for(const g of L){A.set(g.attributes[n].array,i);i+=g.attributes[n].array.length;}o.setAttribute(n,new T.BufferAttribute(A,3));}return FG[k]=o;}
const FZ=.62;
function syncFolk(at0){const S=town.S,keep=new Set(S.folk);for(const[f,o]of town.f)if(!keep.has(f)){town.g.remove(o.g);town.f.delete(f);}
  for(const f of S.folk){if(town.f.has(f))continue;const g=new T.Group(),m=new T.Mesh(folkGeo(f.a,f.c),CLAY),d=new T.Mesh(DOME,GLASS),b=new T.Mesh(BLOB,BLOBM);d.position.y=f.a===1?1.56:1.46;d.scale.set(.64,f.a===1?.76:.64,.62);b.rotation.x=-HP;b.position.y=.06;const q=new T.Group();q.add(m,d);g.add(q,b);g.scale.setScalar(FZ);const p=at0?[PADX+(Math.random()-.5)*2,PADZ+2]:[X(MID)+(Math.floor(Math.random()*5)-2)*C+(Math.random()-.5)*2,X(MID)+2+(Math.floor(Math.random()*4)-2)*C];g.position.set(p[0],0,p[1]);town.g.add(g);town.f.set(f,{g,q,path:[],wait:Math.random()*4,ph:Math.random()*6,hide:0,say:0});}}
/* 沿著格子之間的空隙走，不會穿過房子 */
function route(o,x,y){const cx=Math.round(o.g.position.x/C)+MID,cz=Math.round((o.g.position.z-2)/C)+MID,sx=o.g.position.x<X(x)?-1:1,j=(Math.random()-.5)*.5;const z0=X(cz)+2+j,z1=X(y)+2+j,xm=X(x)+sx*2+j;return[[o.g.position.x,z0],[xm,z0],[xm,z1],[X(x)+(Math.random()-.5)*1.4,z1]];}
function goal(f,S,night,storm){const at2=id=>S.b.filter(b=>BL[b.t].id===id&&!b.br),pick=a=>a[Math.floor(Math.random()*a.length)];
  if(!night&&!storm&&f.j&&Math.random()<.65){const b=pick(at2(f.j));if(b)return[b.x,b.y,f.j==='mine'||f.j==='well'?0:1];}
  const parks=at2('park'),homes=at2('hab');if(!night&&!storm&&Math.random()<.35){const s=pick(S.b);if(s)return[s.x,s.y,0];}if(parks.length&&Math.random()<.5&&!night){const b=pick(parks);return[b.x,b.y,1];}const h=pick(homes);return h&&Math.random()<.85?[h.x,h.y,1]:[MID,MID,1];}
let bubT=3;
function tickFolk(dt,S,night,storm,think){bubT-=dt;for(const[f,o]of town.f){o.ph+=dt;if(o.path.length){const[tx,tz]=o.path[0],p=o.g.position,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),v=(storm?4.2:2.3)*dt;if(d<=v){p.x=tx;p.z=tz;o.path.shift();if(!o.path.length){o.wait=2+Math.random()*(night?14:6);if(o.inn)o.hide=1;}}else{p.x+=dx/d*v;p.z+=dz/d*v;const a=Math.atan2(dx,dz);let r=a-o.q.rotation.y;r=Math.atan2(Math.sin(r),Math.cos(r));o.q.rotation.y+=r*Math.min(1,dt*9);}const h=Math.abs(Math.sin(o.ph*4.2));o.q.position.y=h*.62;o.q.rotation.z=Math.sin(o.ph*4.2)*.07;}
    else{o.q.position.y=0;o.q.rotation.z=Math.sin(o.ph*2)*.03;o.wait-=dt;if(o.wait<=0||storm&&!o.hide){const[x,y,inn]=goal(f,S,night,storm);o.path=route(o,x,y);o.inn=inn;o.hide=0;}}
    o.g.visible=!o.hide;if(o.bub){o.say-=dt;if(o.say<=0||o.hide){o.g.remove(o.bub);o.bub.material.map.dispose();o.bub.material.dispose();o.bub=null;}}
    else if(bubT<0&&!o.hide&&think){bubT=3.5+Math.random()*4;const s=think(f);if(s){o.bub=bubble(s);o.g.add(o.bub);o.say=3.4;}}}}
function bubble(s){const t=canvasTex(384,104,(c,w)=>{c.font=`800 38px ${FONT}`;const q=Math.min(w-8,c.measureText(s).width+48);c.fillStyle='#fff';c.beginPath();c.roundRect((w-q)/2,4,q,72,28);c.fill();c.beginPath();c.moveTo(w/2-14,72);c.lineTo(w/2+14,72);c.lineTo(w/2,98);c.fill();c.fillStyle='#4a1f1a';c.textAlign='center';c.textBaseline='middle';c.fillText(s,w/2,42,w-40);}),m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false}));m.scale.set(6.4,1.73,1);m.position.y=3.2;m.renderOrder=6;return m;}

/* ---- 補給火箭：r.t 是動畫秒數，0~4 降落，4~10 停著，10~13 起飛 ---- */
function rocketGo(){rocketG.userData.t=0;rocketG.visible=true;}
function tickRocket(dt){const u=rocketG.userData;if(u.t<0)return;const was=u.t;u.t+=dt;const t=u.t;if(t<4){const k=1-t/4;rocketG.position.y=.16+k*k*46;}else if(t<10)rocketG.position.y=.16;else if(t<14){const k=(t-10)/4;rocketG.position.y=.16+k*k*60;}else{u.t=-1;rocketG.visible=false;return;}
  const on=t<4||t>9.6;u.fl.visible=on;if(on)u.fl.scale.set(1,1+Math.sin(t*40)*.25,1);if(on&&rocketG.position.y<9&&Math.random()<.5)burst(PADX,.3,PADZ,['#e8a87a','#f6cda5'],3,3);if(was<4&&t>=4)burst(PADX,.3,PADZ,['#e8a87a','#f6cda5','#fff'],22,5);}

/* ---- 天空：白天是奶油橘色，日落的太陽旁邊偏藍，沙塵暴整片變暗橘 ---- */
const SKY={day:col('#f0c096'),dusk:col('#9db4cf'),night:col('#2a2446'),storm:col('#c4703c'),stormN:col('#4a2a2a')};
function sky(t,st){const f=t%1,L=light(t),a=f<DAY?Math.PI*(f/DAY):0,d=cl(L*1.5,0,1),dusk=f<DAY?cl(1-Math.abs(L-.25)*4,0,1)*(f>DAY/2?1:.45):cl(1-(f-DAY)*14,0,1)*.6;
  cA.copy(SKY.night).lerp(SKY.day,d).lerp(SKY.dusk,dusk*.6);cA.lerp(cl(d,0,1)>.3?SKY.storm:SKY.stormN,st*.85);scene.background.copy(cA);scene.fog.color.copy(cA);scene.fog.near=70-66*st;scene.fog.far=200-134*st;starP.material.opacity=(1-d)*(1-st);starP.visible=starP.material.opacity>.05;
  const day=f<DAY,A=day?.35+a*.76:.9;sunL.position.set(-Math.cos(A)*60,26+Math.sin(A)*46,34);sunL.color.set(day?'#fff0d8':'#9fb0ff');sunL.intensity=(day?.5+2.1*L:.75)*(1-.75*st);hemi.color.set('#fff1e2').lerp(col('#8e9cff'),(1-d)*.75);hemi.intensity=1.05+.55*d-.25*st;
  sunS.position.set(-Math.cos(a)*300,Math.sin(a)*170-12,-230);sunS.visible=day&&st<.6;}
let dA=0;
function tickWorld(dt,S,F,time){const st=F.st;
  for(const[x,o]of town.b){const u=o.userData,m=u.mv,id=BL[x.t].id;if(u.pop<1){u.pop=Math.min(1,u.pop+dt*2.2);const k=u.pop,e=1+2.7*(k-1)**3+1.7*(k-1)**2;o.scale.set(e,Math.max(.02,e),e);}
    const run=!x.br&&(!BL[x.t].grp&&!BL[x.t].job||F.k>.05);if(m.panel){const f=S.t%1,a=f<DAY?(f/DAY-.5)*1.5:0;m.panel.rotation.z=-a*.55*-1;if(m.dust){const q=cl((x.d||0)*1.15,0,.95);m.dust.visible=q>.05;m.dust.material.opacity=q;}}
    if(run){if(m.drill)m.drill.position.y=1.55+Math.sin(time*2.2+x.x)*.32;if(m.bubbles)m.bubbles.position.y=.45+(time*.55+x.y*.3)%.55;if(m.wheel)m.wheel.rotation.z=-time*1.1;if(m.arm)m.arm.rotation.y=time*.7;if(m.dish)m.dish.rotation.y=time*.6;}if(m.charge){const q=S.bat/store(S);m.charge.children[0].geometry.setDrawRange(0,Math.ceil(q*5)*m.charge.children[0].geometry.attributes.position.count/5);}
    const k=x.br?'br':x.t===0&&x.d>.3&&!st?'wipe':'';if(u.sg!==k){if(u.sp)o.remove(u.sp);u.sp=k?sign(k):null;if(u.sp)o.add(u.sp);u.sg=k;}if(u.sp)u.sp.position.y=4.1+Math.sin(time*4)*.15;if(x.br&&Math.random()<dt*3)burst(o.position.x,2,o.position.z,['#6b5a58','#8d7a76'],1,3);}
  for(let i=bits.length;i--;){const b=bits[i];b.l-=dt*1.1;if(b.l<=0){scene.remove(b.m);bits.splice(i,1);continue;}b.v.y-=6*dt;b.m.position.addScaledVector(b.v,dt);if(b.m.position.y<.1){b.m.position.y=.1;b.v.set(0,0,0);}b.m.scale.multiplyScalar(1-dt*.9);}
  dA+=((st?.8:0)-dA)*Math.min(1,dt*1.5);dustP.visible=dA>.02;if(dustP.visible){dustP.material.opacity=dA;dustP.position.set(cam.userData.x||0,0,cam.userData.z||0);const p=dustP.geometry.attributes.position,A=p.array;for(let i=0;i<A.length;i+=3){A[i]+=dt*(20+i%17);A[i+1]+=Math.sin(time*2+i)*dt*1.4;if(A[i]>55)A[i]-=110;}p.needsUpdate=true;}
  tickRocket(dt);sky(S.t,st);}

/* 蓋之前的預覽 */
const GOK=new T.MeshBasicMaterial({color:'#7dffb0',transparent:true,opacity:.55,depthWrite:false}),GNO=new T.MeshBasicMaterial({color:'#ff6a5a',transparent:true,opacity:.5,depthWrite:false});
function setGhost(id){if(ghost)scene.remove(ghost);ghost=null;grid.visible=!!id;if(!id)return;ghost=new T.Group();ghost.add(building(id,0,GOK));const s=new T.Mesh(new T.PlaneGeometry(3.7,3.7),GOK);s.rotation.x=-HP;s.position.y=.17;ghost.add(s);ghost.visible=false;scene.add(ghost);}
function moveGhost(x,y,ok){if(!ghost)return;ghost.visible=true;put3(ghost,x,y);ghost.traverse(o=>{if(o.isMesh)o.material=ok?GOK:GNO;});}
/* 建築縮圖：開機時畫一次 */
function thumbs(){const s=new T.Scene(),c=new T.PerspectiveCamera(28,1.3,.1,60),out={},z=R3.getSize(new T.Vector2()),pr=R3.getPixelRatio();s.add(new T.HemisphereLight('#ffffff','#e0b8a0',1.9));const d=new T.DirectionalLight('#fff4dc',2.2);d.position.set(3,6,5);s.add(d);s.background=col('#fbe3d0');R3.setPixelRatio(1);R3.setSize(208,160,false);
  for(const b of BL){const o=building(b.id);s.add(o);const bb=new T.Box3().setFromObject(o),m=bb.getCenter(new T.Vector3()),q=bb.getSize(new T.Vector3()).length();c.position.set(m.x+q*.8,m.y+q*.75,m.z+q*1.5);c.lookAt(m);R3.render(s,c);out[b.id]=R3.domElement.toDataURL('image/webp',.86);s.remove(o);}R3.setPixelRatio(pr);R3.setSize(z.x,z.y,false);return out;}
