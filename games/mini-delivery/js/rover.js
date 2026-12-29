/* 玩具火星車：車頭朝 -z */
const CAR={wx:.43,wz:[-.52,0,.52],r:.205};
function tomato(){const P=[[at(ball(.135,24),0,0,0,0,0,0,[1.05,.88,1.05]),PM.tom],[at(cyl(.012,.016,.07,6),0,.14,0,.2),PM.leaf]];for(let i=0;i<5;i++)P.push([at(leafGeo(.12,.05),0,.112,0,1.25,i*1.257),PM.leaf]);return build(P);}
function rover(){const G=new T.Group(),B=new T.Group(),paint=c=>patch(new T.MeshPhysicalMaterial({color:c,roughness:.36,clearcoat:.5,clearcoatRoughness:.25}),{dust:.8}),lo=paint('#14877f'),up=paint('#f3e7cf'),glass=patch(new T.MeshPhysicalMaterial({color:'#17191c',roughness:.08,clearcoat:1,envMapIntensity:1.4})),chrome=std('#d8d2ca',.2,1,{dust:.5}),brass=std('#d9a441',.24,1,{dust:.35}),rub=std('#2a2625',.85,0,{dust:.9}),hub=paint('#f0b13c');
  W.carM=[lo,up,glass,chrome,brass,rub,hub];const P=[];
  P.push([at(rbox(.8,.3,1.46,.11,5),0,.42,0),lo],[at(rbox(.735,.36,1.14,.12,5),0,.705,.08),up],[at(rbox(.808,.035,1.465,.017,2),0,.555,0),up],[at(rbox(.62,.1,1.2,.03,2),0,.26,0),PM.dark]);
  P.push([at(rbox(.6,.21,.05,.035,3),0,.715,-.478,.0),glass]);for(const s of[-1,1]){P.push([at(rbox(.04,.19,.3,.03,3),s*.356,.725,-.24),glass],[at(rbox(.04,.19,.3,.03,3),s*.356,.725,.1),glass],[at(rbox(.04,.19,.24,.03,3),s*.356,.725,.42),glass],[at(rbox(.25,.17,.04,.03,3),s*.155,.735,.64),glass]);
    P.push([at(cyl(.082,.082,.05,20),s*.25,.44,-.735,PI/2),chrome],[at(rbox(.07,.1,.03,.012,2),s*.325,.43,.735),chrome],[at(rbox(.012,.16,.012,.004,1),s*.362,.45,.2),PM.dark]);
    P.push([at(rbox(.05,.055,1.2,.02,2),s*.40,.235,0),chrome]);}
  for(const z of[-.77,.77])P.push([at(rbox(.8,.065,.07,.03,3),0,.3,z),chrome]);
  P.push([at(rbox(.27,.1,.015,.006,1),0,.385,.733),up]);
  /* 車頂行李架 */
  const y=.945;for(const h of[0,.085])for(const s of[-1,1])P.push([at(cyl(.011,.011,.96,6),s*.29,y+h,.1,PI/2),chrome],[at(cyl(.011,.011,.58,6),0,y+h,.1+s*.48,0,0,PI/2),chrome]);for(let i=0;i<5;i++)P.push([at(cyl(.009,.009,.58,6),0,y,-.26+i*.18,0,0,PI/2),chrome]);for(const s of[-1,1])for(let i=0;i<4;i++)P.push([at(cyl(.01,.01,.13,6),s*.29,y+.02,-.38+i*.32),chrome]);
  /* 相機桅杆、天線 */
  P.push([at(cyl(.022,.026,.24,10),-.2,.98,-.44),chrome],[at(rbox(.25,.12,.12,.035,3),-.2,1.13,-.45),up],[at(cyl(.042,.042,.03,18),-.26,1.13,-.515,PI/2),glass],[at(cyl(.042,.042,.03,18),-.14,1.13,-.515,PI/2),glass]);
  B.add(build(P));
  const pt=canvasTex(128,48,(c,w,h)=>{c.fillStyle='#f6ecd8';c.fillRect(0,0,w,h);c.fillStyle='#262626';c.font='900 34px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('M-07',w/2,h/2+2);}),pl=new T.Mesh(new T.PlaneGeometry(.24,.08),patch(new T.MeshStandardMaterial({map:pt,roughness:.6})));pl.position.set(0,.385,.743);B.add(pl);
  W.tail=glow('#ff2410',1.2);W.head=glow('#ffe2a8',3.2);const lt=[],lh=[];for(const s of[-1,1]){lt.push(at(rbox(.05,.075,.03,.012,2),s*.325,.43,.748));lh.push(at(cyl(.064,.064,.03,18),s*.25,.44,-.752,PI/2));}B.add(new T.Mesh(merge(lt),W.tail),new T.Mesh(merge(lh),W.head));
  /* 發條鑰匙 */
  const K=new T.Group();K.add(build([[at(cyl(.024,.024,.16,12),0,0,.05,PI/2),brass],[at(tor(.082,.024,22),-.095,0,.13),brass],[at(tor(.082,.024,22),.095,0,.13),brass]]));K.position.set(0,.53,.75);B.add(K);
  const F=new T.Group();F.add(build([[at(cyl(.007,.009,.62,6),0,.31,0),PM.dark]]));const fg=new T.PlaneGeometry(.2,.12,8,2);fg.translate(.1,0,0);const fm=patch(new T.MeshStandardMaterial({color:'#e8602a',side:T.DoubleSide,roughness:.7}),{light:'outgoingLight+=diffuseColor.rgb*sunC*.35;'}),fl=new T.Mesh(fg,fm);fl.rotation.y=-PI/2;fl.position.y=.55;F.add(fl);F.position.set(.3,.86,.55);B.add(F);
  B.add(W.cargo=new T.Group());
  G.add(B);
  const tg=[[at(cyl(CAR.r-.035,CAR.r-.035,.15,26),0,0,0,0,0,PI/2),rub],[at(tor(CAR.r-.05,.045,26),.045,0,0,0,PI/2),rub],[at(tor(CAR.r-.05,.045,26),-.045,0,0,0,PI/2),rub],[at(cyl(.105,.12,.17,20),0,0,0,0,0,PI/2),hub],[at(cyl(.035,.035,.19,12),0,0,0,0,0,PI/2),chrome]];for(let i=0;i<16;i++){const a=i/16*PI*2;tg.push([at(rbox(.17,.03,.035,.008,1),0,Math.cos(a)*(CAR.r-.012),Math.sin(a)*(CAR.r-.012),a),rub]);}
  const wh=[];for(const z of CAR.wz)for(const s of[-1,1]){const p=new T.Group(),q=build(tg);p.add(q);p.position.set(s*CAR.wx,CAR.r,z);G.add(p);wh.push({p,q,x:s*CAR.wx,z,y:0});}
  /* 車燈 */const sp=new T.SpotLight('#ffe0b0',0,22,.52,.55,1.1);sp.position.set(0,.62,-.7);sp.target.position.set(0,-.25,-6);B.add(sp,sp.target);W.spot=sp;
  G.userData={B,K,F,fl,tm:[],wh};return G;}
/* 貨物：每趟三件，會一件一件跳到門口 */
const SLOT=[[.1,1.075,-.12],[-.09,1.075,.13],[.07,1.075,.38]];
function gift(m,r,s=.24){return build([[rbox(s,s*.85,s,.02,2),m],[rbox(s*1.03,s*.87,s*.2,.008,1),r],[rbox(s*.2,s*.87,s*1.03,.008,1),r],[at(tor(s*.16,s*.05,14),-s*.17,s*.5,0,0,.5,.4),r],[at(tor(s*.16,s*.05,14),s*.17,s*.5,0,0,-.5,-.4),r]]);}
const CARGO={tomato:()=>[0,1,2].map(i=>{const t=tomato();t.scale.setScalar(1.08);t.rotation.set(.3*i,i*2,.25);return t;}),
 ice:()=>[0,1,2].map(i=>{const g=build([[rbox(.27,.25,.27,.045,3),once('cube',()=>patch(new T.MeshPhysicalMaterial({color:'#bfe4f7',roughness:.06,transparent:true,opacity:.8,clearcoat:1,envMapIntensity:1.8}),{light:'float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);diffuseColor.a=mix(.62,.95,fr);outgoingLight+=vec3(.4,.62,.75)*sunC*(.14+.4*fr);'}))],[at(ball(.045,8),.03,.02,.02),PM.cream],[at(ball(.028,8),-.05,-.04,.04),PM.cream]],false);g.rotation.y=i*.5-.4;return g;}),
 part:()=>[build([[at(gearGeo(.17,10,.08),0,0,0,-.5,.4),PM.gold]]),build([[at(springGeo(.085,.3,5,.018),0,-.13,0),PM.steel]]),build([[at(cyl(.09,.09,.24,20),0,0,0),PM.teal],[at(cyl(.092,.092,.07,20),0,.06,0),PM.gold],[at(cyl(.035,.035,.04,12),0,.14,0),PM.steel]])],
 lamp:()=>[0,1,2].map(i=>build([[at(cyl(.085,.1,.05,18),0,-.11,0),PM.gold],[at(ball(.105,20),0,.0,0,0,0,0,[1,1.05,1]),W.night],[at(cyl(.04,.075,.04,16),0,.115,0),PM.gold],[at(tor(.05,.01,16),0,.17,0),PM.gold]],false)),
 cake:()=>{const P=[[at(cyl(.2,.2,.13,30),0,-.06,0),PM.cream],[at(cyl(.135,.135,.11,28),0,.06,0),PM.pink],[at(tor(.2,.022,30),0,0,0,PI/2),PM.pink],[at(cyl(.24,.24,.02,30),0,-.13,0),PM.steel]];for(let i=0;i<3;i++){const a=i*2.1;P.push([at(cyl(.012,.012,.1,8),Math.cos(a)*.065,.16,Math.sin(a)*.065),PM.cloth],[at(ball(.02,10),Math.cos(a)*.065,.235,Math.sin(a)*.065,0,0,0,[1,1.5,1]),W.lamp]);}return[gift(PM.teal,PM.yellow),build(P),gift(PM.red,PM.cream,.21)];}};
function loadCargo(){const g=W.cargo;const u=car.userData;for(const t of u.tm){t.parent&&t.parent.remove(t);t.traverse(o=>o.geometry&&o.geometry.dispose());}u.tm=CARGO[LV.id]().map((m,i)=>{const q=new T.Group();q.add(m);q.position.set(...SLOT[i]);u.B.add(q);return q;});W.lift={tomato:.2,ice:.2,part:.2,lamp:.2,cake:.2}[LV.id];}
