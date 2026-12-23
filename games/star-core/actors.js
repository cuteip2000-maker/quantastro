/* 角色與怪物的造型、動作（全部用程式組出來，沒有外部模型） */
const smooth=(c,o={})=>mat(c,Object.assign({flatShading:false,roughness:.55},o));
const WHITE=smooth('#f3f0e8'),DARK=smooth('#2b3048',{roughness:.7}),VISOR=smooth('#1c3566',{roughness:.18,metalness:.2,emissive:'#142a5c',emissiveIntensity:.5});
function makeHero(cls,color,npc){
  if(Bl.has('hero'))return Bl.hero(cls,color,npc);
  if(Art.on('hero'))return Art.hero(cls,color,npc);
  const g=new T.Group(),c=smooth(color),lite=glowMat(new T.Color(color).lerp(new T.Color('#fff'),.45)),body=new T.Group();g.add(body);
  const tor=mk(new T.CapsuleGeometry(.33,.34,6,14),WHITE,0,1.02,0,body);tor.scale.z=.86;
  mk(new T.TorusGeometry(.335,.06,8,20),c,0,.86,0,body).rotation.x=Math.PI/2;mk(new T.BoxGeometry(.3,.2,.08),c,0,1.12,.27,body);mk(new T.BoxGeometry(.08,.06,.03),lite,.06,1.14,.32,body);
  mk(new T.BoxGeometry(.52,.62,.26),c,0,1.12,-.36,body);[-.15,.15].forEach(x=>mk(new T.CylinderGeometry(.09,.12,.2,10),DARK,x,.74,-.36,body));
  const head=new T.Group();head.position.y=1.68;body.add(head);
  mk(new T.SphereGeometry(.43,22,16),WHITE,0,0,0,head);const v=mk(new T.SphereGeometry(.36,24,16),VISOR,0,0,.17,head);v.scale.set(1,.8,.86);
  mk(new T.SphereGeometry(.05,8,6),glowMat('#fff'),-.15,.13,.445,head).castShadow=false;
  [-1,1].forEach(s=>{const e=mk(new T.CylinderGeometry(.13,.13,.1,14),c,s*.43,0,0,head);e.rotation.z=Math.PI/2;});
  mk(new T.CylinderGeometry(.02,.02,.3,5),DARK,.43,.24,0,head);mk(new T.SphereGeometry(.055,8,6),lite,.43,.42,0,head);
  if(npc){const cape=mk(new T.CylinderGeometry(.34,.6,1.05,14,1,true,Math.PI*.55,Math.PI*.9),smooth('#ff6b3a',{side:T.DoubleSide}),0,.9,-.06,body);cape.rotation.x=.08;}
  const limb=(x,y,len,r,m,m2)=>{const p=new T.Group();p.position.set(x,y,0);body.add(p);mk(new T.CapsuleGeometry(r,len,4,10),m,0,-len/2-.03,0,p);const e=mk(new T.SphereGeometry(r*1.25,10,8),m2,0,-len-.08,.03,p);return[p,e];};
  const[aL]=limb(-.43,1.3,.32,.115,WHITE,c),[aR]=limb(.43,1.3,.32,.115,WHITE,c),[lL,f1]=limb(-.17,.72,.36,.14,WHITE,DARK),[lR,f2]=limb(.17,.72,.36,.14,WHITE,DARK);f1.scale.z=f2.scale.z=1.35;
  const w=new T.Group();w.position.set(0,-.46,.05);aR.add(w);let orb=null;
  if(!npc){
   if(cls==='blade'){mk(new T.CylinderGeometry(.045,.055,.3,8),DARK,0,0,.05,w).rotation.x=Math.PI/2;const b=mk(new T.BoxGeometry(.07,.17,1.25),lite,0,0,.8,w);b.castShadow=false;const h=mk(new T.BoxGeometry(.16,.32,1.4),addMat(color,.3),0,0,.8,w);h.receiveShadow=false;mk(new T.BoxGeometry(.3,.1,.09),c,0,0,.19,w);w.rotation.x=-.5;}
   if(cls==='gun'){mk(new T.BoxGeometry(.13,.2,.66),DARK,0,.03,.3,w);mk(new T.CylinderGeometry(.045,.045,.45,8),WHITE,0,.07,.75,w).rotation.x=Math.PI/2;mk(new T.BoxGeometry(.15,.07,.3),c,0,.14,.25,w);mk(new T.SphereGeometry(.05,8,6),lite,0,.07,.98,w);w.rotation.x=.0;}
   if(cls==='mage'){const s=mk(new T.CylinderGeometry(.04,.05,1.7,8),DARK,0,.25,.1,w);orb=new T.Group();orb.position.set(0,1.28,.1);w.add(orb);mk(new T.IcosahedronGeometry(.17,1),lite,0,0,0,orb);mk(new T.TorusGeometry(.29,.03,6,20),c,0,0,0,orb).rotation.x=1.2;const h=halo(color,1.2,.6);orb.add(h);}
  }
  const bub=mk(new T.SphereGeometry(1.35,18,12),addMat('#7fe3ff',.22),0,1.05,0,g);bub.visible=false;bub.receiveShadow=false;
  const jet=halo(color,1,.8);jet.position.set(0,.6,-.36);body.add(jet);jet.visible=false;
  return{g,body,head,aL,aR,lL,lR,w,orb,bub,jet,cls,color,ph:0,atk:0,atkN:0,sp:0,air:0};
}
function animHero(h,{speed=0,air=false,t,dt,dash=false}){
  h.sp=lerp(h.sp,speed,Math.min(1,dt*10));h.air=lerp(h.air,air?1:0,Math.min(1,dt*12));
  const k=clamp(h.sp/7,0,1.3);h.ph+=dt*(4+h.sp*1.45);const s=Math.sin(h.ph)*k,c=Math.abs(Math.cos(h.ph))*k;
  h.lL.rotation.x=lerp(s*.95,.7,h.air);h.lR.rotation.x=lerp(-s*.95,-.25,h.air);
  h.aL.rotation.set(lerp(-s*.85,-.6,h.air),0,-.16-h.air*.6);
  h.body.position.y=c*.07+Math.sin(t*2)*.012;h.body.rotation.x=k*.13+(dash?.45:0);h.body.rotation.z=0;h.head.rotation.x=-k*.08;h.body.rotation.y=0;
  let ax=lerp(s*.85,-.5,h.air),az=.16+h.air*.6,ay=0;
  if(h.atk>0){h.atk-=dt;const d=h.cls==='blade'?.3:.24,q=clamp(1-h.atk/d,0,1);
    if(h.cls==='blade'){const side=h.atkN%2?1:-1;ax=-1.5;ay=0;h.body.rotation.y=side*lerp(1,-1,q*q*(3-2*q));az=.5*side;h.w.rotation.x=lerp(-.5,.1,Math.min(1,q*3));}
    else if(h.cls==='gun'){ax=-1.5-.25*(1-q);h.w.rotation.x=1.5;}
    else{ax=-2.3+q*1.3;}
  }else if(h.cls==='gun'){h.w.rotation.x=lerp(h.w.rotation.x,.25,.2);}else if(h.cls==='blade')h.w.rotation.x=-.5;
  h.aR.rotation.set(ax,ay,az);
  if(h.kL){const q=Math.cos(h.ph),hit=h.atk>0; // 膝蓋和手肘
    h.kL.rotation.x=lerp(k*(.2+.95*Math.max(0,-q))+.03,.9,h.air);h.kR.rotation.x=lerp(k*(.2+.95*Math.max(0,q))+.03,.5,h.air);
    h.eL.rotation.x=-(.18+k*.8+h.air*.4);h.eR.rotation.x=lerp(h.eR.rotation.x,hit?-.12:-(.3+k*.5+h.air*.2),Math.min(1,dt*18));if(h.cls==='mage'&&!hit)h.w.rotation.x=-h.eR.rotation.x-ax*.8;}
  if(h.orb){h.orb.rotation.y=t*2;h.orb.rotation.z=t;}
  if(h.tick)h.tick(t,dt);
  h.jet.visible=air||dash;if(h.jet.visible)h.jet.scale.setScalar(.8+Math.random()*.4);
}
function disposeObj(g){if(g.parent)g.parent.remove(g);g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.isMesh&&!o.userData.keep)o.geometry.dispose();});}

/* 怪物產生器：身體、眼睛數量、角、腳、顏色全部由種子決定 */
const EYE=smooth('#fff',{roughness:.2,emissive:'#fff',emissiveIntensity:.25}),PUP=smooth('#140f22',{roughness:.2});
function eyes(g,n,r,y,z,big=1){const L=[];const sp=n===1?0:r*1.15;for(let i=0;i<n;i++){const a=n===1?0:(i/(n-1)-.5),x=a*sp*1.5,yy=y+(n===3&&i===1?r*.35:n===4?(i%2?.12:-.05)*r*2:0),s=r*(n===1?.46:n===2?.3:.23)*big;const e=new T.Group();e.position.set(x,yy,z-Math.abs(a)*r*.45);g.add(e);mk(new T.SphereGeometry(s,14,10),EYE,0,0,0,e);mk(new T.SphereGeometry(s*.56,10,8),PUP,0,0,s*.6,e);L.push(e);}return L;}
function makeMonster(seed,zone,spec){
  const g=new T.Group(),b=new T.Group();g.add(b);const r=RNG(seed);r();r();
  const hs=ZONES[zone].hues,hr=hs[r()*hs.length|0]||[.7,.8],hue=(hr.length?lerp(hr[0],hr[1],r()):.75),c1=new T.Color().setHSL(hue,.62,.36+r()*.12),c2=new T.Color().setHSL((hue+.08+r()*.1)%1,.85,.6),m1=mat(c1),m2=mat(c2,{emissive:c2,emissiveIntensity:.35}),dk=mat(c1.clone().multiplyScalar(.45));
  const o={g,b,legs:[],tent:[],eyes:[],mats:[m1,m2,dk],kind:spec.kind,ph:r()*6,flash:0,c:'#'+c2.getHexString()};
  if(spec.boss)return bossBody(o,zone,spec);
  const k=spec.kind,spikes=2+r()*4|0;
  const bl=Bl.has(Bl.monName(k));if(bl||Art.on('mon')){(bl?Bl:Art).monster(o,k,hue,c1,r);if(spec.elite){const h=halo(o.c,2.6,.35);h.position.y=1;g.add(h);}g.scale.setScalar(spec.sc);o.h=k===1?2.2:k===2?1.7:1.6;return o;}
  if(k===0){const s=mk(new T.DodecahedronGeometry(.62,r()<.5?0:1),m1,0,.72,0,b);s.scale.set(1.2+r()*.3,.72+r()*.2,1);for(let i=0;i<spikes;i++){const a=(i/(spikes-1||1)-.5)*2;mk(new T.ConeGeometry(.13,.42+r()*.4,5),m2,a*.5,1.18-.18*Math.abs(a),-.12,b).rotation.set(-.35,0,-a*.5);}
    for(let i=0;i<6;i++){const sd=i<3?-1:1,p=new T.Group();p.position.set(sd*.6,.65,(i%3-1)*.42);b.add(p);const l=mk(new T.ConeGeometry(.09,.85,5),dk,sd*.22,-.28,0,p);l.rotation.z=Math.PI+sd*.5;o.legs.push(p);}
    [-1,1].forEach(s=>{const p=new T.Group();p.position.set(s*.62,.62,.6);b.add(p);const w=mk(new T.DodecahedronGeometry(.27,0),m2,0,0,.12,p);w.scale.set(.8,.7,1.3);o.tent.push(p);});o.eyes=eyes(b,1+(r()*3|0),.62,.86,.56);}
  if(k===1){const s=mk(new T.SphereGeometry(.68,14,8,0,TAU,0,Math.PI*.58),m1,0,1.55,0,b);s.scale.y=.8+r()*.4;mk(new T.TorusGeometry(.63,.1,6,18),m2,0,1.45,0,b).rotation.x=Math.PI/2;mk(new T.SphereGeometry(.42,12,8),m2,0,1.38,0,b);
    const n=5+r()*3|0;for(let i=0;i<n;i++){const a=i/n*TAU,p=new T.Group();p.position.set(Math.cos(a)*.42,1.35,Math.sin(a)*.42);b.add(p);for(let j=0;j<4;j++)mk(new T.SphereGeometry(.105-j*.018,7,5),j%2?m2:dk,0,-.18-j*.2,0,p);o.tent.push(p);}o.eyes=eyes(b,1+(r()*3|0),.62,1.62,.6);}
  if(k===2){const s=mk(new T.SphereGeometry(.62,14,10),m1,0,.68,0,b);s.scale.set(1,.88+r()*.3,.95);mk(new T.SphereGeometry(.47,12,8),smooth(c2.clone().lerp(new T.Color('#fff'),.45)),0,.56,.2,b);[-1,1].forEach(x=>{const f=mk(new T.SphereGeometry(.24,10,8),dk,x*.4,.14,.16,b);f.scale.set(1,.5,1.5);o.legs.push(f);const e=mk(new T.ConeGeometry(.13,.5+r()*.5,6),m2,x*.33,1.3,-.05,b);e.rotation.z=-x*.4;});o.eyes=eyes(b,1+(r()*3|0),.62,.86,.52,1.1);}
  if(k===3){const s=mk(new T.IcosahedronGeometry(.68,0),m1,0,.78,0,b);const V=[[0,1,0],[.8,.5,0],[-.8,.5,0],[0,.6,-.8],[.6,-.1,-.7],[-.6,-.1,-.7],[.9,-.3,.1],[-.9,-.3,.1]];V.slice(0,4+spikes).forEach(v=>{const d=new T.Vector3(...v).normalize(),q=mk(new T.ConeGeometry(.15,.5,5),m2,d.x*.78,.78+d.y*.78,d.z*.78,b);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);});const hn=mk(new T.ConeGeometry(.2,.8,6),dk,0,.62,.95,b);hn.rotation.x=Math.PI/2;[-1,1].forEach(x=>{const f=mk(new T.CylinderGeometry(.13,.17,.3,6),dk,x*.32,.15,0,b);o.legs.push(f);});o.eyes=eyes(b,2+(r()*2|0),.62,.98,.52);}
  if(spec.elite){const rg=mk(new T.TorusGeometry(.95,.05,6,28),glowMat(c2),0,.12,0,g);rg.rotation.x=Math.PI/2;rg.castShadow=false;const h=halo(c2,3.6,.35);h.position.y=.9;g.add(h);o.ring=rg;}
  if(TOON())ink(b);
  g.scale.setScalar(spec.sc);o.h=(k===1?2.4:1.75);return o;
}
function bossBody(o,zone,spec){
  const B=ZONES[zone].boss,b=o.b,g=o.g,m1=mat(B.c),m2=glowMat(B.g),m3=mat(new T.Color(B.c).lerp(new T.Color('#fff'),.18));o.mats=[m1,m3];o.boss=B.shape;o.c=B.g;o.kind=9;
  const bl=Bl.has(B.shape),art=bl||Art.on(B.shape);if(bl)Bl.boss(o);else if(art)Art.boss(o,B);
  else if(B.shape==='golem'){const t=mk(new T.DodecahedronGeometry(.85,0),m1,0,1.6,0,b);t.scale.set(1.25,1,.9);mk(new T.OctahedronGeometry(.3,0),m2,0,1.62,.72,b);const h=mk(new T.DodecahedronGeometry(.45,0),m3,0,2.55,.1,b);h.scale.y=.85;o.eyes=eyes(b,2,.5,2.6,.48,1);
    [-1,1].forEach(s=>{const p=new T.Group();p.position.set(s*1.25,1.9,0);b.add(p);mk(new T.DodecahedronGeometry(.42,0),m3,0,0,0,p);const f=mk(new T.DodecahedronGeometry(.55,0),m1,s*.15,-1.05,.1,p);mk(new T.TorusGeometry(.42,.07,6,16),m2,s*.1,-.52,0,p).rotation.x=Math.PI/2;o.tent.push(p);const l=mk(new T.CylinderGeometry(.35,.45,.8,6),m1,s*.5,.42,0,b);o.legs.push(l);});}
  if(!art&&B.shape==='queen'){const s=mk(new T.SphereGeometry(1,20,10,0,TAU,0,Math.PI*.55),m1,0,2,0,b);s.scale.y=1.05;mk(new T.SphereGeometry(.62,16,10),m2,0,1.8,0,b);for(let i=0;i<8;i++){const a=i/8*TAU,q=mk(new T.OctahedronGeometry(.24,0),mat('#c9f6ff',{roughness:.1,emissive:'#4fc4ff',emissiveIntensity:.5}),Math.cos(a)*.62,2.95,Math.sin(a)*.62,b);q.scale.y=2.4;q.rotation.z=-Math.cos(a)*.3;q.rotation.x=Math.sin(a)*.3;}
    for(let i=0;i<9;i++){const a=i/9*TAU,p=new T.Group();p.position.set(Math.cos(a)*.7,1.85,Math.sin(a)*.7);b.add(p);for(let j=0;j<6;j++)mk(new T.SphereGeometry(.15-j*.017,8,6),j%2?m2:m3,0,-.25-j*.26,0,p);o.tent.push(p);}o.eyes=eyes(b,3,.95,2.25,.86,1);}
  if(!art&&B.shape==='crab'){const s=mk(new T.DodecahedronGeometry(1,1),m1,0,1.05,0,b);s.scale.set(1.45,.72,1.05);[[0,1.55,-.1,.45],[-.6,1.4,-.25,.3],[.65,1.4,-.2,.32]].forEach(q=>{mk(new T.CylinderGeometry(q[3]*.45,q[3],.5,7),m3,q[0],q[1]+.1,q[2],b);mk(new T.CylinderGeometry(q[3]*.42,q[3]*.42,.08,7),m2,q[0],q[1]+.36,q[2],b);});
    for(let i=0;i<6;i++){const sd=i<3?-1:1,p=new T.Group();p.position.set(sd*1.1,.95,(i%3-1)*.6);b.add(p);const l=mk(new T.ConeGeometry(.16,1.4,5),m3,sd*.4,-.4,0,p);l.rotation.z=Math.PI+sd*.6;o.legs.push(p);}
    [-1,1].forEach(s=>{const p=new T.Group();p.position.set(s*1.25,.95,.85);b.add(p);const w=mk(new T.DodecahedronGeometry(.55,0),m3,0,0,.3,p);w.scale.set(.85,.75,1.35);mk(new T.ConeGeometry(.2,.7,5),m2,s*.12,.1,1,p).rotation.x=Math.PI/2;o.tent.push(p);});o.eyes=eyes(b,2,.8,1.4,.92,1.1);}
  if(!art&&B.shape==='eye'){mk(new T.IcosahedronGeometry(1,1),m1,0,1.9,0,b);const e=new T.Group();e.position.set(0,1.9,.55);b.add(e);mk(new T.SphereGeometry(.62,20,14),EYE,0,0,0,e);mk(new T.SphereGeometry(.4,16,12),m2,0,0,.33,e);mk(new T.SphereGeometry(.22,12,10),PUP,0,0,.57,e);o.eyes=[e];[1.5,1.8].forEach((q,i)=>{const p=new T.Group();p.position.y=1.9;b.add(p);const t=mk(new T.TorusGeometry(q,.06,6,40),i?m2:m3,0,0,0,p);t.rotation.x=1.2+i*.6;for(let k=0;k<4;k++){const a=k/4*TAU,bk=mk(new T.BoxGeometry(.4,.5,.12),mat(['#8a5a3a','#3f6f8f','#8f3f5a','#6f8f4a'][k]),Math.cos(a)*q,Math.sin(a)*q,0,t);}(o.rings=o.rings||[]).push(t);});for(let i=0;i<9;i++){const a=i/9*TAU,p=new T.Group();p.position.set(Math.cos(a)*.7,1.3,Math.sin(a)*.7);b.add(p);for(let j=0;j<5;j++)mk(new T.SphereGeometry(.2-j*.03,7,5),m1,0,-.2-j*.27,0,p);o.tent.push(p);}}
  const h=halo(B.g,art?3:5,art?.16:.4);h.position.y=1.7;g.add(h);g.scale.setScalar(spec.sc);o.h=3.4;return o;
}
/* st：wind 是蓄力進度 0~1（沒有蓄力是 -1），sp 是目前速度 */
function animMonster(o,{t,dt,sp,wind}){
  if(o.bl){o.step({t,dt,sp,wind});return;}
  const p=t*(2+sp*1.6)+o.ph,b=o.b;
  if(o.kind===2){const h=Math.abs(Math.sin(p*1.1))*(sp>.3?1:.12);b.position.y=h*.7;b.scale.set(1-h*.1,1+h*.18-(sp>.3?(1-h)*.14:0),1-h*.1);}
  else if(o.kind===1){b.position.y=Math.sin(t*2+o.ph)*.16;b.scale.setScalar(1);b.rotation.x=Math.min(.3,sp*.06);}
  else if(o.kind===3){b.rotation.z=Math.sin(p*2)*.09*Math.min(1,sp);b.position.y=Math.abs(Math.sin(p*2))*.07*Math.min(2,sp);}
  else if(o.boss==='queen'||o.boss==='eye')b.position.y=.15+Math.sin(t*1.5)*.12;
  else b.position.y=Math.abs(Math.sin(p*2))*.05*Math.min(2,sp);
  if(o.kind===0||o.boss==='crab'||o.boss==='golem')o.legs.forEach((l,i)=>l.rotation.x=Math.sin(p*3+i*2.1)*.4*Math.min(1,sp+.06));
  o.tent.forEach((l,i)=>{if(o.kind===1||o.boss==='queen'||o.boss==='eye'){l.rotation.x=Math.sin(t*2.4+i)*.28;l.rotation.z=Math.cos(t*2+i*1.3)*.28;}else l.rotation.x=wind>=0?-1.7*wind:Math.sin(p*1.5+i*3)*.3;});
  if(o.rings)o.rings.forEach((r,i)=>r.rotation.z=t*(i?-.5:.7));if(o.ring)o.ring.rotation.z=t;
  if(wind>=0){const q=1+Math.sin(t*50)*.02*wind;b.scale.set((1+wind*.12)*q,(1-wind*.14)*q,(1+wind*.12)*q);}else if(o.kind!==2)b.scale.setScalar(1);
  const bl=Math.sin(t*.9+o.ph)>.985?.12:1;o.eyes.forEach(e=>e.scale.y=lerp(e.scale.y,wind>=0?.55:bl,.4));
  if(o.flash>0){o.flash-=dt;const f=o.flash>0;o.mats.forEach(m=>{if(!m.userData.e){m.userData.e=m.emissive.clone();m.userData.i=m.emissiveIntensity;}m.emissive.set(f?'#ffffff':m.userData.e);m.emissiveIntensity=f?.75:m.userData.i;});}
}
