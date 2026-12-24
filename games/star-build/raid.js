/* 來襲：大隕石和搗蛋怪獸。先警報再來；防護罩擋隕石，泡泡砲台趕怪獸，玩家也能自己趕。
   沒擋住的建築只會故障，花礦石就能修好，不會消失。這個檔案要在 main.js 前面載入。 */
let raid=null,raidT=45,raidN=0;const shots=[],REACH={shield:7,turret:8.5},FIX=2;
const BOOMM=resMat(.2,1,[1.35,.5,.42]),FLAME=new T.MeshBasicMaterial({color:'#ff9a3c',transparent:true,opacity:.45,depthWrite:false}),SHIELDM=new T.MeshBasicMaterial({color:'#7fe4ff',transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide}),RINGM=new T.MeshBasicMaterial({color:'#ff3b2f',transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}),BUBM=new T.MeshPhongMaterial({color:'#9fe8ff',transparent:true,opacity:.5,shininess:140,specular:'#ffffff',depthWrite:false});
const UP=new T.Vector3(0,1,0);
const reachDome=id=>{const g=new T.Group();g.add(new T.Mesh(new T.SphereGeometry(REACH[id],32,20),id==='shield'?SHIELDM:SHIELDM));return g;};

/* 誰在保護這個位置：要有電、沒故障 */
const guard=(id,u)=>pw&&pw.on?home.b.find(x=>x.t===BI[id]&&!x.br&&ang(x.u,u)*R<REACH[id]):null;
const targets=()=>home.b.filter(x=>{const b=BL[x.t];return !b.deco&&!b.def&&!x.br&&b.id!=='cannon';});
const pick=L=>L[Math.floor(Math.random()*L.length)];

/* 故障與修理：重新擺一次建築，順便加上歪掉的樣子和牌子 */
function setBroken(x,v){if(v)x.br=1;else delete x.br;delBld(x);addBld(x);syncFolk();save();hud();}
function markBroken(o){o.rotateZ(.13);const t=bubble('要修理');t.position.y=3.6;o.add(t);}
function repair(x){if(home.res.ore<FIX)return;home.res.ore-=FIX;setBroken(x,0);world.blds.get(x).userData.t=.3;P.act=.4;burst(V(x.u).multiplyScalar(R+1.4),V(x.u),['#5fd068','#ffffff','#ffe04d'],14,6);SFX.build();say(BL[x.t].n+'修好了！',1.8);}

function clearRaid(){if(raid){for(const o of raid.objs)scene.remove(o);raid=null;}for(const s of shots)scene.remove(s.m);shots.length=0;raidT=Math.max(raidT,30);}
function endRaid(){clearRaid();raidT=95+Math.random()*45;hud();}
function won(u,s){home.def++;for(const[k]of RES)home.res[k]+=3;say(s,2.6);pop('每種材料 +3');SFX.yes();save();}

function startRaid(kind){const L=targets();if(!L.length){raidT=20;return;}raidN++;kind=kind||(raidN%2?'met':'mon');SFX.alarm();
  if(kind==='met'){const x=pick(L),o=new T.Group(),m=new T.Mesh(nodeGeo('gold'),BOOMM),f=new T.Mesh(new T.ConeGeometry(1.5,7,16,1,true),FLAME),ring=new T.Mesh(new T.RingGeometry(BL[x.t].r+.5,BL[x.t].r+1,40),RINGM),rg=new T.Group();m.scale.setScalar(1.9);f.position.y=5.2;o.add(m,f);ring.rotation.x=-Math.PI/2;rg.add(ring);scene.add(o,rg);
    raid={k:kind,x,o,m,ring,rg,objs:[o,rg],T:raidN===1?35:22};raid.t=raid.T;
    /* 從玩家前方斜斜飛來，才不會被頭頂的面板遮住 */
    const u=V(x.u),d=u.clone().addScaledVector(P.u,-1);d.addScaledVector(u,-d.dot(u));if(d.lengthSq()<.01)d.copy(P.cf).addScaledVector(u,-P.cf.dot(u));raid.dir=d.normalize();
    for(const s of home.b)if(s.t===BI.shield&&!s.br){const d=reachDome('shield');stand(d,V(s.u),V(face(s.u,s.r)),world.ter.h(s.u));scene.add(d);raid.objs.push(d);raid.domes=(raid.domes||[]).concat(d);}
    say('警報！大隕石飛過來了！',2.6);}
  else{raid={k:kind,T:raidN<=2?15:10,ms:[],objs:[]};raid.t=raid.T;const n=1+Math.min(2,Math.floor(L.length/9));for(let i=0;i<n;i++)addMon(pick(L));say('警報！搗蛋怪獸要來了！',2.6);}
  hud();}

function addMon(x){const u=V(x.u),ax=V(rndU(Math.random)).cross(u).normalize();u.applyAxisAngle(ax,1+Math.random()*.35);const o=new T.Group(),b=new T.Mesh(monGeo(),CLAY),bub=new T.Mesh(new T.SphereGeometry(1.35,20,14),BUBM);b.castShadow=true;bub.position.y=.95;bub.visible=false;o.add(b,bub);o.visible=false;scene.add(o);raid.objs.push(o);
  raid.ms.push({x,u,f:V(x.u).sub(u).normalize(),o,b,bub,hp:3,drop:24,eat:0,off:0,ph:Math.random()*6,hit:0});}
function hurt(m){if(m.off||m.hp<=0)return;m.hp--;m.hit=1;SFX.pop();burst(m.o.position.clone().addScaledVector(m.u,1),m.u,['#9fe8ff','#ffffff'],5,4);if(m.hp<=0){m.off=.01;m.bub.visible=true;won(m.u,'怪獸被泡泡送回太空了！');}}
const hitMon=m=>{P.act=.3;hurt(m);};

function tickMeteor(dt){const q=raid;if(!home.b.includes(q.x)){const L=targets();if(!L.length)return endRaid();q.x=pick(L);}
  q.t-=dt;const a=q.x.u,u=V(a),h=world.ter.h(a),y=Math.max(0,q.t)*5;q.o.position.copy(u).multiplyScalar(h+1.2+y).addScaledVector(q.dir,y*2.2);q.o.quaternion.setFromUnitVectors(UP,tmp.copy(u).addScaledVector(q.dir,2.2).normalize());stand(q.rg,u,V(face(a,0)),h+.25);q.m.rotation.y+=dt*2;q.m.rotation.x+=dt*1.3;const s=1+Math.sin(G*8)*.08;q.ring.scale.set(s,s,1);
  const on=!!(pw&&pw.on);if(q.domes)for(const d of q.domes)d.visible=on;
  const g=guard('shield',a);if(g&&y*2.4<REACH.shield){burst(q.o.position,u,['#7fe4ff','#ffffff','#ff8a3c','#8a4a3a'],26,8);SFX.boom();endRaid();won(u,'防護罩擋下大隕石了！');return;}
  if(q.t<=0){burst(q.o.position,u,['#ff8a3c','#ffd23c','#5a4038','#ffffff'],28,9);SFX.boom();const x=q.x;endRaid();setBroken(x,1);home.res.ore+=FIX;pop('撿到隕石碎片：礦石 +'+FIX);say(BL[x.t].n+'被撞到故障了，過去修理吧',3);}}

function tickMon(m,dt){const y0=()=>Math.max(WATER,world.ter.h(m.u.toArray()));m.hit=Math.max(0,m.hit-dt*4);
  if(m.off){m.off+=dt;m.b.rotation.y+=dt*4;stand(m.o,m.u,m.f,y0()+m.off*m.off*3);if(m.off>3.2)m.gone=1;return;}
  if(m.drop>0){m.o.visible=true;m.drop=Math.max(0,m.drop-20*dt);if(!m.drop){SFX.land();burst(m.u.clone().multiplyScalar(R+.5),m.u,['#d8d2ea','#ffffff'],10,5);}stand(m.o,m.u,m.f,y0()+m.drop);return;}
  if(m.x.br||!home.b.includes(m.x)){const L=targets();if(!L.length){m.off=.01;return;}m.x=pick(L);m.eat=0;}
  const c=V(m.x.u),d=m.u.angleTo(c)*R,o=world.blds.get(m.x);m.ph+=dt*6;tmp.copy(c).addScaledVector(m.u,-c.dot(m.u));if(tmp.lengthSq()>1e-8)m.f.copy(tmp.normalize());
  if(d>BL[m.x.t].r+.75){m.u.addScaledVector(m.f,1.5*dt/R).normalize();stand(m.o,m.u,m.f,y0()+Math.abs(Math.sin(m.ph))*.55);}
  else{m.eat+=dt;stand(m.o,m.u,m.f,y0()+Math.abs(Math.sin(m.ph*1.8))*.25);if(o&&o.userData.t>=1)o.scale.set(1+Math.sin(G*22)*.025,1-Math.abs(Math.sin(G*11))*.05,1);
    if(m.eat>8){const x=m.x;m.off=.01;setBroken(x,1);SFX.no();say(BL[x.t].n+'被怪獸弄壞了，過去修理吧',3);return;}}
  const s=1+m.hit*.25;m.b.scale.set(s,1/s+Math.sin(m.ph*2)*.05,s);
  const g=guard('turret',m.u.toArray());if(g&&!m.shot){const from=V(g.u).multiplyScalar(world.ter.h(g.u)+1.15),b=new T.Mesh(new T.SphereGeometry(.32,12,8),BUBM),gb=world.blds.get(g);tmp.copy(m.u).addScaledVector(V(g.u),-m.u.dot(V(g.u))).normalize();stand(gb,V(g.u),tmp,world.ter.h(g.u)-.06);scene.add(b);b.position.copy(from);shots.push({m:b,from,to:m,t:0});m.shot=1.3;SFX.pop();}m.shot=Math.max(0,(m.shot||0)-dt);}

let smoke=0;function tickRaid(dt){if(opened()||busy)return;
  smoke-=dt;if(smoke<0){smoke=.7;for(const x of home.b)if(x.br&&near(V(x.u),16))burst(V(x.u).multiplyScalar(R+1.6),V(x.u),['#6b7078','#9aa0a8'],2,3);}
  for(let i=shots.length;i--;){const s=shots[i];s.t+=dt*2.6;tm2.copy(s.to.o.position).addScaledVector(s.to.u,1);s.m.position.lerpVectors(s.from,tm2,Math.min(1,s.t)).addScaledVector(s.to.u,Math.sin(Math.min(1,s.t)*Math.PI)*.8);if(s.t>=1){scene.remove(s.m);shots.splice(i,1);hurt(s.to);}}
  if(!raid){if(home.m<7)return;raidT-=dt;if(raidT<0&&!(gold&&gold.drop))startRaid();return;}
  if(raid.k==='met')return tickMeteor(dt);
  if(raid.t>0){raid.t-=dt;return;}
  for(const m of raid.ms)if(!m.gone){tickMon(m,dt);if(m.gone)scene.remove(m.o);}if(raid.ms.every(m=>m.gone))endRaid();}

const liveMon=()=>raid&&raid.k==='mon'?raid.ms.filter(m=>!m.off&&!m.drop):[];
/* 給動作鈕、箭頭和左上角的任務框用 */
function raidAction(){let b=null,d=2.7;for(const m of liveMon()){const q=P.u.angleTo(m.u)*R;if(q<d){d=q;b=m;}}if(b)return{l:'趕走怪獸',f:()=>hitMon(b),hold:1};
  if(home.res.ore>=FIX)for(const x of home.b)if(x.br&&ang(x.u,P.u.toArray())*R-BL[x.t].r<1.1)return{l:'修理',f:()=>repair(x)};return null;}
function raidGoal(){const near1=L=>L.reduce((a,u)=>!a||P.u.angleTo(u)<P.u.angleTo(a)?u:a,null);if(raid&&raid.k==='met'&&!want)return V(raid.x.u);const L=liveMon();if(L.length)return near1(L.map(m=>m.u));
  if(gold||want)return null;const B=home.b.filter(x=>x.br);if(!B.length)return null;if(home.res.ore<FIX)return near1(nodes.filter(n=>n.g&&n.k==='ore').map(n=>n.u));return near1(B.map(x=>V(x.u)));}
function raidHud(){const e=$('#mis');e.className=raid?'warn':'';if(!raid)return false;const n=Math.max(0,Math.ceil(raid.t));
  if(raid.k==='met'){const safe=guard('shield',raid.x.u),off=!safe&&home.b.some(x=>x.t===BI.shield&&!x.br&&ang(x.u,raid.x.u)*R<REACH.shield);put('#misT',`大隕石 ${n} 秒後撞上${BL[raid.x.t].n}`);put('#misH',safe?'那裡有防護罩，擋得住！':off?'防護罩沒電了，快補電力！':'在紅圈旁邊蓋一座防護罩，就能擋下來。');}
  else if(n){put('#misT',`怪獸 ${n} 秒後降落`);put('#misH',home.b.some(x=>x.t===BI.turret)?'準備好，跟著箭頭去幫忙趕走牠。':'可以先蓋泡泡砲台，也可以自己去趕走牠。');}
  else{put('#misT','趕走搗蛋怪獸！');put('#misH','跟著箭頭跑過去，按「趕走怪獸」3 下。');}
  $('#misB').style.width=Math.max(0,raid.t/raid.T*100)+'%';return true;}
