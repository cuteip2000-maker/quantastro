/* 其他九種生物的細緻模型，照 Muse 的 AS02 到 AS10 做。紋路取自 AS11。
   每種的零件只做一次，大家共用（PART）；擺放和會動的部分在 BUILD 裡，行為在 life.js 的 TICK。 */
const PART={},part=(k,f)=>PART[k]||(PART[k]=f());
const col=c=>new T.Color(c),lids=(c,s=30)=>new T.MeshPhongMaterial({color:c,shininess:s,specular:'#4a4448'});
const skin=(p,g,m,x=0,y=0,z=0)=>{const o=add(p,g,m,x,y,z);o.castShadow=true;return o;};
/* 貼著皮膚畫一條嘴巴：w 半寬，y0 中間高度，up 嘴角往上翹多少，z0 從哪裡往回找 */
const lips=(f,w,y0,up,r,c='#5a1d22',z0=6)=>{const p=[];for(let i=0;i<=16;i++){const t=-1+i/8,q=onSkin(f,t*w,y0+up*t*t,z0);q[2]+=r*.5;p.push(q);}return merge([[pipe(p,r,32,6),c]]);};
/* 皮膚往某個方向推出去的點，用來放側面的斑點 */
const outSkin=(f,o,d)=>{const l=Math.hypot(...d);let t=9;for(let i=0;i<80;i++){const v=f(o[0]+d[0]/l*t,o[1]+d[1]/l*t,o[2]+d[2]/l*t);if(v<.004)break;t-=v*.7;}return d.map((v,i)=>o[i]+v/l*t);};

Object.assign(BUILD,{
 /* AS02：扭曲的樹幹、抓地的根、三層黑天鵝絨葉子，葉脈和葉緣會發光 */
 leaf(){const o=new T.Group(),q=new T.Group();o.add(q);
  const D=[[1.35,2.05,.3,.2,.35,.2],[2.15,1.7,.33,-.22,-.3,.2],[2.95,1.25,.36,.06,.05,.2]];
  const k=part('leaf',()=>{const W='#7d4336',dk=col('#4a2420'),lt=col('#a8634a'),P=[rod([0,.2,0],[0,1.2,0],.72,.52,W,.3),rod([0,1.2,0],[.05,2.95,.05],.52,.34,W,.2)];
   for(let i=0;i<7;i++){const a=i*.898+.2,s=Math.sin(a),c=Math.cos(a),l=1.35+(i%3)*.16;P.push(rod([s*.45,.55,c*.45],[s*l*.72,.2,c*l*.72],.26,.19,W,.24),rod([s*l*.72,.2,c*l*.72],[s*l,.04,c*l],.19,.13,W,.1));}
   const tw=(x,y,z)=>Math.sin(Math.atan2(z,x)*7+y*2.4+Math.sin(y*3)*.5),trunk=flesh(P,{cell:.08,disp:(x,y,z)=>.034*tw(x,y,z)*smooth(1.9,.5,Math.hypot(x,z)),paint(c,x,y,z){const t=tw(x,y,z);c.lerp(t<0?dk:lt,Math.abs(t)*.42);},rough:()=>.7});
   /* 葉子：r 方向 12 圈、一圈 48 格，邊緣有波浪，中間凹下去 */
   const top=(r,R,a)=>.2*(1-r*r)-.1*r*r+R*.028*Math.sin(a*8)*r*r*r-.05*Math.pow(Math.abs(Math.cos(a*4)),12)*(1-r)*r*3,leaves=[],glows=[];
   for(const[y,R,rx,rz,x,z]of D){const m=at(x,y,z,1,1,1,rx,0,rz),p=[],I=[],n=[12,64];for(const s of[1,-1])for(let i=0;i<=n[0];i++)for(let j=0;j<=n[1];j++){const r=i/n[0],a=j/n[1]*6.2832;p.push(Math.sin(a)*r*R,top(r,R,a)-(s<0?.09*(1-r*r)+.015:0),Math.cos(a)*r*R);}
    const w=n[1]+1,h=(n[0]+1)*w;for(let i=0;i<n[0];i++)for(let j=0;j<n[1];j++){const a=i*w+j,b=a+w;I.push(a,b,a+1,b,b+1,a+1,h+a,h+a+1,h+b,h+b,h+a+1,h+b+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(I);g.computeVertexNormals();leaves.push([g,'#191426',m]);
    const S=(r,a)=>[Math.sin(a)*r*R,top(r,R,a)+.012,Math.cos(a)*r*R],rim=[];for(let j=0;j<=64;j++)rim.push(S(1,j/64*6.2832));glows.push([pipe(rim,.035,96,6),'#5cf5cb',m]);
    for(let i=0;i<8;i++){const a=i*.7854,v=(r0,a0,r1,a1,t,c)=>{const l=[];for(let u=0;u<=5;u++)l.push(S(r0+(r1-r0)*u/5,a0+(a1-a0)*u/5));glows.push([pipe(l,t,8,4),c,m]);};v(.1,a,.97,a,.017,'#3fd0ab');for(const s of[-1,1]){v(.38,a,.72,a+s*.26,.009,'#2c9c86');v(.6,a,.95,a+s*.24,.009,'#2c9c86');}}}
   return{trunk,leaf:skinned(merge(leaves),.5),glow:merge(glows),bark:skinMat('crag',{scale:.5,bump:.03,rim:'#a05a4a',lo:.7,hi:.4,shine:12}),mat:skinMat('leather',{scale:.8,bump:.012,shine:60,spec:'#3a4a66',rim:'#3f8f9a'})};});
  skin(o,k.trunk,k.bark);skin(q,k.leaf,k.mat);add(q,k.glow,GLOW);
  const b=part('leafB',()=>new T.MeshPhongMaterial({color:'#ff8fc4',emissive:'#ff5fa8',emissiveIntensity:.55,shininess:120,specular:'#ffffff'}));for(const[x,y,z,r]of[[0,3.32,.1,.23],[.3,3.2,.02,.13],[-.16,3.2,.32,.1]]){const m=add(q,SPH,b,x,y,z);m.scale.setScalar(r);}
  halo(q,'#ff8fc4',1.5,0,3.35,.1);halo(o,'#58f0c8',5,0,2.2,.4);return{o,q,rad:2,cy:1.8};},

 /* AS03：有稜有角的岩石殼、水晶、青苔、藍色光點，半睜的眼睛 */
 rock(){const o=new T.Group(),q=new T.Group(),f=new T.Group(),e=new T.Group();o.add(q);
  const k=part('rock',()=>{const r=rng(21),g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,J={};for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],id=v.map(a=>a.toFixed(3)).join(),j=J[id]||(J[id]=[r()-.5,r()-.5,r()-.5]);let[x,y,z]=v.map((a,n)=>a+j[n]*.23);const w=y>0?1-.24*y:1;y=Math.max(-.62,y);if(z>.55&&Math.abs(x)<.6&&y<.6)z=.55+(z-.55)*.65;p.setXYZ(i,x*w,y,z*w);}
   const L=[[g,'#9a83a0',at(0,.95,0,1.6,1.22,1.4)]],cr=[[-.62,2.02,.1,.4],[.68,1.95,-.3,.36],[.2,2.16,-.42,.2],[.36,2.2,-.1,.15],[.02,2.2,-.1,.17],[-1.2,1.35,-.55,.36],[1.38,1.05,-.15,.27],[-1.35,.55,.35,.24]];cr.forEach(([x,y,z,s],i)=>L.push([ico(s,0),i%2?'#a892ae':'#8d7694',at(x,y,z,1,1.3,1,x*.5,z*3+i,-x*.5)]));
   const body=merge(L),c=body.attributes.color,P=body.attributes.position;for(let i=0;i<P.count;i+=3){const s=.74+r()*.48,b=.72+.28*smooth(.1,1.1,P.getY(i));for(let j=0;j<3;j++)c.setXYZ(i+j,c.getX(i+j)*s*b,c.getY(i+j)*s*b,c.getZ(i+j)*s*b);}
   /* 射線找石頭表面，青苔和光點才會貼著長 */
   const me=new T.Mesh(body,new T.MeshBasicMaterial({side:T.DoubleSide})),rc=new T.Raycaster(),hit=d=>{const v=new T.Vector3(...d).normalize();rc.set(v.clone().multiplyScalar(6).add(new T.Vector3(0,1,0)),v.negate());const h=rc.intersectObject(me)[0];return h&&{p:h.point,n:h.face.normal};},moss=[],glow=[];
   for(const d of[[-.4,.8,.25],[.45,.85,-.1],[.1,1,-.5],[-.8,.1,.6],[.9,-.2,.45],[-.3,-.35,-1],[.6,.5,-.7]])for(let i=0;i<16;i++){const h=hit([d[0]+(r()-.5)*.3,d[1]+(r()-.5)*.2,d[2]+(r()-.5)*.3]);if(h){const s=.03+r()*.045;moss.push([LOWB,['#5f7a3c','#7c9348','#4c6432'][i%3],at(h.p.x,h.p.y,h.p.z,s*1.3,s*.8,s*1.2)]);}}
   for(const[d,s]of[[[-.75,.62,.5],.12],[[-.15,.75,.72],.1],[[1,.28,.35],.17],[[.95,.35,-.45],.14],[[-1,.2,-.1],.16],[[-.55,.25,-1],.17],[[.4,.45,-1],.12]]){const h=hit(d);if(h){const Q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),h.n);glow.push([SPH,'#86f2ff',new M4().compose(h.p,Q,new T.Vector3(s,s*1.2,s*.35))]);}}
   const face=hit([0,-.1,1]).p.z;
   return{body:skinned(body),moss:merge(moss),glow:merge(glow),face,mat:skinMat('crag',{scale:.42,bump:.022,flat:true,shine:12,spec:'#2c2832',rim:'#b89ac8',lo:.74,hi:.36})};});
  skin(q,k.body,k.mat);add(q,k.moss,CLAY);add(f,k.glow,GLOW);halo(f,'#4fe3ff',5,0,1.3,0);
  const F=k.face;add(f,geoc('rockF2',()=>{const L=[[pipe([[-.2,.8,F+.05],[-.1,.72,F+.1],[0,.7,F+.11],[.1,.72,F+.1],[.2,.8,F+.05]],.03,16,6),'#3a2030']];for(const s of[-1,1])L.push([SPH,'#5a4658',at(s*.6,.02,.75,.42,.26,.52)],[SPH,'#5a4658',at(s*.6,.02,-.5,.4,.24,.46)],[SPH,'#f08a94',at(s*.78,.86,F-.06,.16,.1,.09)]);return L;}));
  const lm=part('rockLid',()=>lids('#8a7390',14));const ld=[-1,1].map(s=>{add(f,geoc('rockSock',()=>[[SPH,'#6d5a72',at(0,0,0,.37)]]),CLAY,s*.42,1.2,F-.13);return bigEye(e,s*.42,0,0,.34,'#e08a1e',lm,s*.1,.72);});e.position.set(0,1.2,F-.02);f.add(e);q.add(f);return{o,q,f,e,lids:ld,rad:1.65,cy:1.1};},

 /* AS04：一圈一圈的硬殼、螢光綠鈕釦、奶油色的臉 */
 roll(){const o=new T.Group(),q=new T.Group(),f=new T.Group();o.add(q);q.position.y=1;
  const k=part('roll',()=>{const B=[[-.93,-.62],[-.62,-.36],[-.36,-.1],[-.1,.16],[.16,.42],[.42,.68]],p=[[.001,-.93]],nr=[];
   /* 殼的剖面：每一節中間鼓、交界凹 */
   for(let i=0;i<=110;i++){const z=-.93+i/110*1.63,b=B.find(b=>z<=b[1])||B[5],t=cl((z-b[0])/(b[1]-b[0]),0,1);p.push([Math.sqrt(Math.max(0,1-(z/.96)**2))*.97+.075*Math.pow(Math.sin(t*3.1415),.45)-.03,z]);}
   for(let i=0;i<=14;i++){const a=-1.3+i/14*3.6;p.push([.74+.12*Math.cos(a),.72+.12*Math.sin(a)]);}p.push([.6,.62],[.001,.55]);
   const g=lathe(p,56);g.rotateX(1.5708);const P=g.attributes.position,C=[],R=[],c=col(),a=col('#1f6f6c'),d=col('#0c3234'),h=col('#2f8f88'),r=rng(3),J=[...Array(8)].map(()=>r());for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),b=B.findIndex(b=>z<=b[1]),bb=B[b]||B[5],t=cl((z-bb[0])/(bb[1]-bb[0]),0,1),rr=Math.hypot(x,y),e=z<-.62?Math.min(1,Math.abs(rr-.42)*7+.1,t<.7?1:(1-t)*3):Math.sin(t*3.1415);c.copy(a).lerp(h,.4*J[(b+8)%8]+.3*Math.max(0,y));if(z<.6)c.lerp(d,.85*(1-smooth(0,.42,e)));if(Math.hypot(x,y)<.62&&z>.4)c.copy(d);c.multiplyScalar(.82+.18*smooth(-1,.2,y));C.push(c.r,c.g,c.b);R.push(1);}
   g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('rough',new T.Float32BufferAttribute(R,1));
   const st=[],sk=[];for(let i=0;i<9;i++){const a=i*.698,z=i%2?-.23:.29,R=1.0;st.push([SPH,'#c8ff3e',at(Math.sin(a)*R,Math.cos(a)*R,z,.075)]);const Q=at(Math.sin(a)*(R-.005),Math.cos(a)*(R-.005),z,1,1,1,0,0,-a);sk.push([tor(.085,.022,6.2832,6,16),'#0f4442',mul(Q,at(0,.02,0,1,1,1,1.5708))]);}
   const CR='#f6e0bd',face=flesh([ell(0,1,.5,.68,.66,.62,CR,.2),ell(0,.9,.98,.22,.15,.16,CR,.2),ell(-.36,.86,.86,.2,.17,.16,CR,.2),ell(.36,.86,.86,.2,.17,.16,CR,.2)],{cell:.055,paint(c,x,y,z){const b=Math.hypot(Math.abs(x)-.42,(y-.84)*1.2);c.lerp(col('#f49a80'),.75*(1-smooth(.06,.17,b)));},rough:()=>.4});
   const paw=flesh([ell(0,.13,0,.27,.17,.34,CR,.1),ell(-.13,.11,.26,.1,.1,.1,CR,.04),ell(0,.12,.3,.1,.1,.1,CR,.04),ell(.13,.11,.26,.1,.1,.1,CR,.04)],{cell:.045,rough:()=>.4});
   const L=[[SPH,'#16605c',at(0,1,1.145,.095,.075,.07)]];for(const s of[-1,1]){L.push([cap(.095,.16),'#2a7f79',at(s*.5,1.86,.62,1,1,1,.25,0,-s*.42)]);for(const i of[0,1,2])L.push([cap(.008,.05),'#5a3a2a',at(s*(.4+i*.035),1.23-i*.035,1.05-i*.02,1,1,1,0,0,-s*(.9+i*.3))]);}
   return{shell:g,stud:merge(st),sock:merge(sk),face,paw,mouth:lips(face.f,.12,.8,.05,.014),bits:merge(L),mat:skinMat('leather',{scale:.9,bump:.005,shine:30,spec:'#3a5250',rim:'#58c8b8',lo:.75,hi:.32}),fm:skinMat('leather',{scale:1.2,bump:.006,rim:'#ffb890',lo:.88,hi:.18}),lid:lids('#efd4ae')};});
  skin(q,k.shell,k.mat);add(q,k.stud,GLOW);add(q,k.sock,CLAY);halo(q,'#a8ff5a',3.2,0,0,0);o.add(f);skin(f,k.face,k.fm);add(f,k.mouth,CLAY);add(f,k.bits,CLAY);for(const x of[-.48,.48])for(const z of[.62,-.3])skin(f,k.paw,k.fm,x,0,z);
  const ld=[-1,1].map(s=>bigEye(f,s*.28,1.13,.92,.185,'#8a4a1c',k.lid,s*.12,.75));return{o,q,f,lids:ld,rad:1.15,cy:1};},

 /* AS05：深藍皮膚、喉嚨一道道的褶、背上的燈、頭上的釣竿 */
 whale(){const o=new T.Group(),q=new T.Group();o.add(q);
  const k=part('whale',()=>{const B='#1f3a8a',be=col('#b9d2ee'),dk=col('#142a66'),lt=col('#3357ad'),pk=col('#f08aa8'),P=[ell(0,0,.3,2.7,1.95,4.3,B,.6),ell(0,-.15,2.6,2.2,1.5,2.2,B,.6),rod([0,.1,-2.8],[0,.5,-5.2],1.25,.6,B,.7),rod([0,.5,-5.2],[0,1,-6.7],.6,.34,B,.3)];for(const s of[-1,1])P.push(ell(s*1.95,.72,2.75,.62,.6,.66,B,.35),ell(s*.95,1.12,-7.15,1.15,.2,.62,B,.25));
   const line=z=>-.28-.1*smooth(3,-2,z),disp=(x,y,z)=>.05*Math.sin(x*11)*smooth(line(z)-.1,line(z)-.5,y)*smooth(-2.6,-.6,z),body=flesh(P,{cell:.16,disp,paint(c,x,y,z,n){const t=(1-smooth(line(z)-.12,line(z)+.16,y))*smooth(-3.4,-1.6,z);c.lerp(lt,.45*smooth(.2,1,n.y));c.lerp(dk,.45*smooth(.2,-.6,n.y));c.lerp(be,t);if(t>.2)c.multiplyScalar(1-.22*t*smooth(.1,-1,Math.sin(x*11)));c.lerp(pk,.8*(1-smooth(.12,.34,Math.hypot(Math.abs(x)-2,y+.12,(z-3.35)*.8))));},rough:()=>.8});
   const sp=[];for(let i=0;i<8;i++){const z=2.9-i*.92;for(const x of i%2?[-.85,.85]:i%4?[0]:[0,-1.5,1.5]){const p=onSkin(body.f,x,5,z,'y');sp.push([...p,.27+(i%3)*.03]);}}
   const fin=flesh([rod([0,0,0],[1.1,-.12,-.35],.34,.42,B,.2),ell(1.5,-.2,-.6,1.15,.2,.55,B,.3)],{cell:.13,paint(c,x,y,z,n){c.lerp(dk,.5*smooth(.4,-.5,n.y));},rough:()=>.8});
   const stalk=merge([[pipe([[0,1.85,2.3],[0,2.7,2.75],[0,3.1,3.4],[0,3.05,4.1]],.075,24,8),'#3f8fc8'],[tor(.17,.07),'#27479f',at(0,1.86,2.32,1,1,1,1.4)],[tor(.26,.08),'#1c3580',at(0,1.95,.6,1,1,1,1.55)]]);
   return{body,fin,stalk,mouth:lips(body.f,1.5,-.2,.15,.05,'#0f1c44',9),mat:skinMat('leather',{spots:sp,scale:.34,bump:.009,shine:38,spec:'#34436a',rim:'#5a8aff',glow:'#c8fff2',glow2:'#35d8c0',lo:.74,hi:.34}),fm:skinMat('leather',{scale:.34,bump:.009,shine:38,spec:'#34436a',rim:'#5a8aff',lo:.74,hi:.34}),lid:lids('#2b4da8',50)};});
  skin(q,k.body,k.mat);add(q,k.mouth,CLAY);add(q,k.stalk,CLAY);for(const s of[-1,1]){const w=skin(q,k.fin,k.fm,s*2.3,-.5,.9);w.scale.x=s;w.rotation.z=-s*.12;}add(q,geoc('whaleL',()=>[[SPH,'#fff3a0',at(0,3.02,4.35,.33)]]),GLOW);
  const ld=[-1,1].map(s=>bigEye(q,s*2.08,.74,3,.5,'#e0a020',k.lid,s*.75,.72));halo(q,'#fff3a0',5,0,3.02,4.35);halo(q,'#4fe3d8',9,0,1.6,0);return{o,q,lids:ld,rad:3.9,cy:.9};},

 /* AS06：又高又細，環節脖子、毛毛腿套、發光觸角 */
 tall(){const o=new T.Group(),q=new T.Group();o.add(q);
  const k=part('tall',()=>{const Y='#eeb03a',W='#fff0cc',dk=col('#c67a1e'),lt=col('#ffd878');
   const body=flesh([ell(0,8.1,0,.7,.66,1.05,Y,.2),rod([0,8.35,.72],[0,9,1.02],.24,.18,Y,.25),rod([0,9,1.02],[0,10,1.02],.17,.17,Y,.1),...[-.6,.6].flatMap(z=>[-1,1].map(s=>ell(s*.42,7.75,z,.19,.24,.19,Y,.15))),...[-2,-1,0,1,2].map(i=>ell(0,8.75-i*i*.055,i*.34-.1,.12,.1,.12,'#d08a2c',.06))],{cell:.075,disp:(x,y,z)=>y>8.95?.028*Math.sin(y*17):0,paint(c,x,y,z,n){c.lerp(dk,y>8.95?.55*smooth(0,-1,Math.sin(y*17)):.5*smooth(.1,-.8,n.y));c.lerp(lt,.45*smooth(.3,1,n.y));const t=smooth(7.86,7.7,y)*smooth(.5,.2,Math.abs(x));c.lerp(col(W),t*.8);},rough:()=>.7});
   const head=flesh([ell(0,10.42,1.1,.5,.46,.52,Y,.12),ell(0,10.24,1.5,.3,.2,.24,W,.1)],{cell:.055,paint(c,x,y,z,n){c.lerp(lt,.4*smooth(.3,1,n.y));},rough:()=>.45});
   const L=[];for(let i=0;i<5;i++)L.push([tor(.2,.045,6.2832,8,20),'#c67a1e',at(0,8.98+i*.23,1.02,1,1,1,1.5708)]);for(const s of[-1,1])L.push([pipe([[s*.2,10.78,1],[s*.24,11.2,.95],[s*.44,11.55,.98],[s*.62,11.75,1.08]],.045,16,6),'#c67a1e'],[SPH,'#c67a1e',at(s*.2,10.82,1,.09,.06,.09)],[SPH,'#5a2a1a',at(s*.08,10.32,1.73,.022)]);
   const A=[[cyl(.115,.09,3.8,14),Y,at(0,-1.95,0)],[SPH,'#c67a1e',at(0,-3.95,0,.18,.16,.18)],[cyl(.09,.1,3.7,14),Y,at(0,-5.85,0)]];for(const a of[-.6,0,.6])A.push([SPH,'#d08a2c',mul(at(0,-7.74,0),ry(a),at(0,0,.18,.09,.09,.22))]);A.push([SPH,'#d08a2c',at(0,-7.7,0,.14,.12,.14)]);
   /* 腿套：一瓣一瓣的絨毛球，粉白相間 */
   const U=[];for(let j=0;j<4;j++)for(let i=0;i<9;i++){const a=i*.698+j*.35;U.push([LOWB,j%2?'#ffffff':'#f9c9d6',mul(at(0,-6-j*.33,0),ry(a),at(0,0,.17,.1,.21,.13,-.12))]);}
   const puff=merge(U);const leg=skinned(merge(A),.6);leg.userData.n=70;return{body,head,bits:merge(L),mouth:lips(head.f,.13,10.17,.05,.016,'#6a2f1a',3),leg,puff,fz:fuzz(puff,2,.075),fm:fuzzMat(.075,30,{emissive:'#a07a88'}),mat:skinMat('leather',{scale:.8,bump:.007,rim:'#ffd070',lo:.78,hi:.3,spots:[[.68,8.2,.25,.17],[-.68,8.2,.25,.17],[.64,8.2,-.35,.13],[-.64,8.2,-.35,.13]],glow:'#ffe0f4',glow2:'#ff7ac0'}),hm:skinMat('leather',{scale:.8,bump:.005,rim:'#ffd070',lo:.8,hi:.28}),lid:lids('#e0a030')};});
  skin(q,k.body,k.mat);skin(q,k.head,k.hm);add(q,k.bits,CLAY);add(q,k.mouth,CLAY);const ld=[-1,1].map(s=>bigEye(q,s*.36,10.52,1.34,.27,'#d02a78',k.lid,s*.3,.95));
  add(q,geoc('tallG2',()=>[-1,1].map(s=>[SPH,'#ffa6dc',at(s*.65,11.82,1.1,.17)])),GLOW);for(const s of[-1,1])halo(q,'#ff8fd8',2.2,s*.65,11.82,1.1);
  const fz=[],legs=[];for(const z of[.6,-.6])for(const s of[-1,1]){const l=new T.Group();l.position.set(s*.45,7.85,z);l.rotation.z=s*.09;skin(l,k.leg,k.hm);skin(l,k.puff,FURM);fz.push(add(l,k.fz,k.fm));q.add(l);legs.push(l);}return{o,q,legs,fz,lids:ld,rad:3.4,cy:8.6};},

 /* AS07：半透明的大翅膀，從裡面透光，白肚子，頭上兩支彎角 */
 kite(){const o=new T.Group(),q=new T.Group();o.add(q);
  const k=part('kite',()=>{const B='#5468d8',W=col('#eef2ff'),lt=col('#8a9cf4');
   const body=flesh([ell(0,0,.1,.84,.48,1.75,B,.3),ell(0,.06,1.3,.6,.38,.6,B,.3),...[-1,1].flatMap(s=>[ell(s*.5,.26,1.42,.27,.25,.27,B,.14),rod([s*.36,0,1.7],[s*.56,.02,2.1],.15,.13,B,.14),rod([s*.56,.02,2.1],[s*.5,.06,2.4],.13,.11,B,.06),rod([s*.5,.06,2.4],[s*.28,.08,2.45],.11,.08,B,.06)])],{cell:.075,paint(c,x,y,z,n){c.lerp(lt,.4*smooth(.4,1,n.y));c.lerp(W,smooth(-.02,-.2,y)*(z<1.75?1:.4));},rough:()=>.6});
   const tail=merge([[pipe([[0,0,-1.4],[0,.12,-3],[0,-.1,-4.8],[0,.2,-6.4]],.085,30,8),'#4a5cc8']]),p=[],C=[],I=[],n=[26,14];
   /* 翅膀：u 往翼尖，v 從前緣到後緣；越往外越薄，還有一條條的筋 */
   for(const s of[1,-1])for(let i=0;i<=n[0];i++)for(let j=0;j<=n[1];j++){const u=i/n[0],v=j/n[1],zf=1.5-2.3*u*u*(1+.0*u),zb=-1.15-.28*Math.sin(u*3.1415)*(1-u)+.35*u*u*u+.42*Math.sin(u*4.4)*u*(1-u),x=u*4.5,z=zf+(zb-zf)*v*(1-smooth(.93,1,u)*.9),th=(.17*(1-u)+.018)*Math.sqrt(Math.max(0,Math.sin(Math.min(1,v*1.0)*3.1415))),rib=.018*Math.sin((v-.5)*26*(1-u*.35)+u*2)*(1-u)*Math.sin(v*3.1415),y=.22*u*(1-u)-.3*u*u+s*(th+rib);p.push(x,y,z);const c=col(B).lerp(col('#8f7ae0'),.6*v*u).lerp(col('#9fc4ff'),.55*Math.pow(Math.abs(v*2-1),4)+.25*u);if(s<0)c.lerp(W,.55);c.multiplyScalar(1+rib*9);C.push(c.r,c.g,c.b);}
   const w=n[1]+1,h=(n[0]+1)*w;for(let i=0;i<n[0];i++)for(let j=0;j<n[1];j++){const a=i*w+j,b=a+w;I.push(a,b,a+1,b,b+1,a+1,h+a,h+a+1,h+b,h+b,h+a+1,h+b+1);}
   const mk=f=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.map((v,i)=>i%3||f>0?v:-v),3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));const J=I.slice();if(f<0)for(let i=0;i<J.length;i+=3)[J[i],J[i+1]]=[J[i+1],J[i]];g.setIndex(J);g.computeVertexNormals();return skinned(g,.8);};
   const wm=f=>{const m=skinMat('leather',{scale:.6,bump:.005,shine:60,spec:'#6878a8',rim:'#9fe0ff',lo:.8,hi:.3,spots:[[1.2,.1,.2,.2],[2,.06,0,.17],[2.75,-.04,-.2,.14],[3.4,-.15,-.4,.11],[3.9,-.22,-.65,.08]].map(([x,...r])=>[x*f,...r]),glow:'#e0ffff',glow2:'#4fd8ff'});m.transparent=true;m.opacity=.84;m.emissive=new T.Color('#3a4a9a');m.emissiveIntensity=.35;return m;};
   const sp=[[.5,.17],[0,.19],[-.5,.16],[-.95,.1]].map(([z,r])=>[...onSkin(body.f,0,3,z,'y'),r]);
   return{body,tail,wr:mk(-1),wl:mk(1),ml:wm(1),mr:wm(-1),mouth:lips(body.f,.24,-.04,.05,.024,'#2a3280'),mat:skinMat('leather',{spots:sp,scale:.6,bump:.006,shine:40,spec:'#4a5888',rim:'#8fb0ff',glow:'#e0ffff',glow2:'#4fd8ff',lo:.78,hi:.32}),lid:lids('#4a5cc8',50)};});
  skin(q,k.body,k.mat);add(q,k.tail,CLAY);add(q,k.mouth,CLAY);add(q,geoc('kiteT',()=>[[SPH,'#7df0ff',at(0,.2,-6.5,.24)]]),GLOW);halo(q,'#5fe0ff',4,0,.2,-6.5);
  const ld=[-1,1].map(s=>bigEye(q,s*.56,.28,1.5,.235,'#f07a22',k.lid,s*.55,.7)),wing=(g,m,s)=>{const w=new T.Group(),a=skin(w,g,m);a.renderOrder=1;w.position.x=s*.4;q.add(w);return w;};
  return{o,q,wl:wing(k.wl,k.ml,1),wr:wing(k.wr,k.mr,-1),lids:ld,rad:3.6,cy:0};},

 /* AS08：玻璃一樣的傘、裡面一顆發光的氣囊、波浪裙邊、長長的觸手 */
 gas(){const o=new T.Group(),q=new T.Group();o.add(q);
  const k=part('gas',()=>{const jm=(op,c)=>{const m=new T.MeshPhongMaterial({color:c,vertexColors:true,transparent:true,opacity:op,shininess:150,specular:'#ffffff',depthWrite:false,side:T.DoubleSide,emissive:'#ff6aa8',emissiveIntensity:.22});m.customProgramCacheKey=()=>'jelly';
    /* 邊緣看起來厚、正面看起來薄 */
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.8);diffuseColor.a=mix(diffuseColor.a,.95,fr);outgoingLight+=vec3(1.,.55,.75)*fr*.3;}\n#include <opaque_fragment>');};return m;};
   const p=[],C=[],I=[],n=[26,72],c=col();for(let i=0;i<=n[0];i++)for(let j=0;j<=n[1];j++){const a=j/n[1]*6.2832,t=i/n[0],th=Math.min(t/.86,1)*1.62,fl=Math.max(0,t-.86)/.14,seam=Math.pow(Math.abs(Math.cos(a*5)),40),r=1.72*Math.sin(th)*(1-.012*seam)+fl*(.14+.05*Math.sin(a*10)),y=1.72*1.06*Math.cos(th)+.1-fl*(.2+.09*Math.sin(a*10+1));p.push(Math.sin(a)*r,y,Math.cos(a)*r);c.set('#ffc0dc').lerp(col('#ff6fa6'),.5*seam+.75*smooth(.8,1,t));C.push(c.r,c.g,c.b);}
   const w=n[1]+1;for(let i=0;i<n[0];i++)for(let j=0;j<n[1];j++){const a=i*w+j,b=a+w;I.push(a,b,a+1,b,b+1,a+1);}const bell=new T.BufferGeometry();bell.setAttribute('position',new T.Float32BufferAttribute(p,3));bell.setAttribute('color',new T.Float32BufferAttribute(C,3));bell.setIndex(I);bell.computeVertexNormals();
   const ten=[0,1,2].map(i=>{const s=i*2.1,P=[];for(let u=0;u<=8;u++){const y=u/8;P.push([Math.sin(y*7+s)*.15*y**.5,-3.3*y,Math.cos(y*6+s)*.12*y]);}const g=new T.TubeGeometry(new T.CatmullRomCurve3(P.map(v=>new T.Vector3(...v))),36,.085,8);const e=P[8],b=merge([[g,'#ff8ab4']]);const A=b.attributes.position,q=b.attributes.normal;for(let i=0;i<A.count;i++){const k=1-.4*smooth(0,-3.3,A.getY(i));A.setXYZ(i,A.getX(i)-q.getX(i)*.085*(1-k),A.getY(i),A.getZ(i)-q.getZ(i)*.085*(1-k));}return{g:b,e:merge([[SPH,'#fff0b8',at(e[0],e[1]-.05,e[2],.12)]])};});
   return{bell,ten,jm:jm(.26,'#ffffff'),tm:new T.MeshPhongMaterial({vertexColors:true,shininess:110,specular:'#ffffff',emissive:'#ff5f98',emissiveIntensity:.38}),core:new T.MeshPhongMaterial({color:'#ff8fbe',emissive:'#ff5f9f',emissiveIntensity:.7,shininess:60,specular:'#ffffff'}),lid:new T.MeshPhongMaterial({color:'#ff9cc0',shininess:100,emissive:'#ff5f98',emissiveIntensity:.25})};});
  const co=add(q,SPH,k.core,0,.72,-.1);co.scale.set(.72,.68,.72);halo(q,'#ff7ac8',6.5,0,.5,0);
  const d=add(q,k.bell,k.jm);d.renderOrder=2;const ld=[-1,1].map(s=>bigEye(q,s*.6,.3,1.52,.25,'#6a3ac0',k.lid,s*.35,.85));add(q,geoc('gasM',()=>[[pipe([[-.14,.2,1.73],[-.07,.14,1.75],[.07,.14,1.75],[.14,.2,1.73]],.022,12,6),'#8a1f52']]),CLAY);
  const ten=[];for(let i=0;i<8;i++){const a=i*.785,t=new T.Group(),z=k.ten[i%3];t.position.set(Math.sin(a)*1.15,-.05,Math.cos(a)*1.15);t.rotation.y=a;t.scale.y=.72+(i*3%4)*.13;add(t,z.g,k.tm);add(t,z.e,GLOW);q.add(t);ten.push(t);}return{o,q,ten,d,lids:ld,rad:2.1,cy:-.3};},

 /* AS09：一綹一綹的長毛，粉紅、淡紫、白，小臉埋在毛裡 */
 fluff(){const o=new T.Group(),q=new T.Group();o.add(q);
  const k=part('fluff',()=>{const p=[],N=[],C=[],U=[],I=[],up=new T.Vector3(),v=new T.Vector3(),d=new T.Vector3(),sd=new T.Vector3(),c=col(),r=rng(12),O=new T.Vector3(0,1.02,0),n=400;
   /* 每一綹毛：根部寬、尖端細，順著身體往下梳 */
   for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,a=i*2.39996,R=Math.sqrt(1-y*y);v.set(Math.sin(a)*R,y,Math.cos(a)*R);const fx=v.x/.56,fy=(v.y-.04)/.43;if(v.z>.5&&fx*fx+fy*fy<1)continue;
    d.set(v.x*.25,-1,v.z*.25-.25);const fr=v.z>.3&&fx*fx+fy*fy<4;if(fr)d.set(v.x*1.3,(v.y-.04)*1.7,-.2);d.addScaledVector(v,-d.dot(v)).normalize();d.applyAxisAngle(v,(r()-.5)*.6);sd.crossVectors(v,d);const h=['#ffffff','#fdf3f6','#fffaf6','#ffffff','#fbd3de','#e3d5f7','#f9c6d6'][Math.floor(r()*(fr?4:7))],L=.5+r()*.16,W=.098+r()*.03,o0=fr?.02:.3,uo=r(),b=p.length/3,S=5,K=5;
    for(let s=0;s<=S;s++){const t=s/S,wd=W*Math.pow(Math.sin(Math.pow(t*.93+.07,.55)*3.1415),.85)+.002,lift=.84+.15*Math.sin(t*2.1)+.05*t;for(let j=0;j<=K;j++){const u=j/K*3.6-1.8,ridge=1+.07*Math.cos(j*2.1+i);up.copy(O).addScaledVector(v,lift+Math.cos(u)*wd*.62*ridge).addScaledVector(d,(t-o0)*L).addScaledVector(sd,Math.sin(u)*wd*ridge+Math.sin(t*3+i)*.05*t);p.push(up.x,up.y,up.z);U.push(j/K*.4+uo,t*.3+uo*3);
      const nn=new T.Vector3().copy(v).multiplyScalar(Math.cos(u)*.5+.7).addScaledVector(sd,Math.sin(u)*.5).addScaledVector(d,.45*(t-.4)).normalize();N.push(nn.x,nn.y,nn.z);c.set(h);const e=(.7+.3*smooth(1.8,.7,Math.abs(u)))*(.72+.28*smooth(0,.4,t))*(.93+.09*Math.cos(j*2.2+i));C.push(c.r*e,c.g*e,c.b*e);}}
    for(let s=0;s<S;s++)for(let j=0;j<K;j++){const a=b+s*(K+1)+j,e=a+K+1;I.push(a,e,a+1,e,e+1,a+1);}
    /* 尖端岔出來的細毛 */
    for(let q=0;q<4;q++){const b=p.length/3,k=(r()-.5)*1.6,l=.3+r()*.3,h2=.95+r()*.05;for(let j=0;j<4;j++){up.copy(O).addScaledVector(v,j<3?h2+.012*Math.cos(j*2.1):h2+.1+r()*.07).addScaledVector(d,j<3?(.35-o0)*L:(.35-o0)*L+l).addScaledVector(sd,j<3?k*W+Math.sin(j*2.1)*.013:k*W*1.5);p.push(up.x,up.y,up.z);N.push(v.x,v.y+.2,v.z);c.set(h);C.push(c.r,c.g,c.b);U.push(uo,0);}for(const[x,y]of[[0,1],[1,2],[2,0]])I.push(b+x,b+3,b+y,b+x,b+y,b+3);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);skinned(g,1);
   const face=flesh([ell(0,1.02,.1,.8,.8,.78,'#fff1ec',.15),ell(0,.98,.84,.17,.12,.12,'#fffaf6',.12)],{cell:.075,paint(c,x,y,z){if(y>1.25||Math.abs(x)>.6)c.multiplyScalar(.86);},rough:()=>.2});
   const L=[[SPH,'#ec7f9c',at(0,1.05,.95,.052,.038,.035)]];for(const s of[-1,1])L.push([SPH,'#e79aa6',at(s*.27,.1,.28,.17,.12,.23)],[SPH,'#f3b9bf',at(s*.27-.07,.07,.47,.05)],[SPH,'#f3b9bf',at(s*.27+.07,.07,.47,.05)],[SPH,'#f3a8bc',at(s*.8,1.62,.2,.14,.15,.08,0,s*.5,-s*.5)]);
   return{g,face,bits:merge(L),mouth:lips(face.f,.09,.93,.035,.013,'#7a3048',3),mat:(()=>{const m=skinMat('hair',{uv:true,bump:.003,shine:16,spec:'#2a2628',rim:'#ffe0f0',lo:.62,hi:.68});m.emissive=col('#8a7480');m.emissiveIntensity=.4;return m;})(),sm:skinMat('hair',{scale:1.5,bump:.004,rim:'#ffd0d8',lo:.92,hi:.12}),lid:lids('#ffe9e6')};});
  add(q,k.g,k.mat);skin(q,k.face,k.sm);add(q,k.bits,CLAY);add(q,k.mouth,CLAY);const ld=[-1,1].map(s=>bigEye(q,s*.27,1.14,.76,.165,'#5a2f9c',k.lid,s*.18,.95));
  add(q,geoc('fluffC',()=>[-1,1].map(s=>[SPH,'#ffb45a',at(s*.42,.98,.72,.115,.09,.06,0,s*.5)])),GLOW);for(const s of[-1,1])halo(q,'#ffa646',.8,s*.44,.98,.82);return{o,q,lids:ld,rad:1.2,cy:1};},

 /* AS10：短絨毛、超大的眼睛、頭上掛一盞燈 */
 lamp(){const o=new T.Group(),q=new T.Group();
  skin(o,geoc('lampR',()=>{const L=[[cyl(1.15,1.15,.06,24),'#0c1420',at(0,.05,0)]];for(let i=0;i<9;i++){const a=i*.698;L.push([ico(.46,1),i%2?'#5d7f86':'#4b6a74',at(Math.sin(a)*1.4,.12,Math.cos(a)*1.4,1,.75+(i%3)*.15,1,i,a)]);}return L;}),CLAY);o.add(q);
  const k=part('lamp',()=>{const V='#5a35a8',be=col('#c2a6e6'),dk=col('#38207a'),body=flesh([ell(0,.78,0,.92,1.05,.84,V,.3),ell(0,.42,0,.96,.62,.88,V,.3),...[-1,1].flatMap(s=>[rod([s*.85,.95,.12],[s*1.08,.62,.3],.2,.23,V,.14),rod([s*1.08,.62,.3],[s*.82,.46,.72],.23,.19,V,.12)])],{cell:.085,paint(c,x,y,z,n){c.lerp(dk,.5*smooth(.2,-.8,n.y));if(z>.4&&Math.abs(x)<.75)c.lerp(be,1-smooth(.88,1.02,Math.hypot(x/.56,(y-.5)/.56)));},rough:()=>.8});
   return{body,fz:fuzz(body,4,.06),fm:fuzzMat(.06,34),stalk:skinned(merge([[pipe([[0,1.75,0],[.02,2.3,-.02],[0,2.72,.12],[0,2.9,.45],[0,2.84,.72]],.075,28,8),'#6440b4'],[SPH,'#5a35a8',at(0,1.8,0,.15,.08,.15)]]),.6),mouth:lips(body.f,.15,.96,.05,.022,'#2a1450'),mat:skinMat('hair',{scale:1.6,bump:.012,shine:10,spec:'#2a2040',rim:'#a87aff',lo:.72,hi:.42}),lid:lids('#6a42bc',14)};});
  skin(q,k.body,k.mat);const fz=[add(q,k.fz,k.fm)];skin(q,k.stalk,k.mat);const m=add(q,k.mouth,CLAY);m.position.z=.05;
  const ld=[-1,1].map(s=>bigEye(q,s*.43,1.42,.52,.45,'#f0a818',k.lid,s*.12,1.12));
  add(q,geoc('lampG2',()=>[[SPH,'#fff2b0',at(0,2.72,.95,.28)],...[-1,1].map(s=>[SPH,'#8dffdc',at(s*.6,.5,.96,.095)])]),GLOW);halo(q,'#fff0a0',5,0,2.72,.95);return{o,q,lids:ld,fz,rad:1.6,cy:1.3};}
});
/* 有眼皮的都會眨眼；離得遠就不畫最外層的絨毛，比較不會卡。躲躲岩和滾滾球躲起來的時候整張臉不見，不受影響 */
for(const id of['rock','roll','whale','tall','kite','gas','fluff','lamp']){const f=TICK[id];TICK[id]=(c,dt,E)=>{f(c,dt,E);blink(c.m.lids,E.t,c.s);if(c.m.fz){const near=!!photo||Math.hypot(E.x-c.x,E.z-c.z)<38;for(const m of c.m.fz)m.visible=near;}};}
/* 遠看用的簡單版：把擠在同一小格的點併成一個，三角形少很多，學校電腦比較不會卡 */
function lite(g){if(g.userData.lite)return g.userData.lite;g.computeBoundingSphere();const s=g.boundingSphere.radius/(g.userData.n||15),P=g.attributes.position,I=g.index,K=Object.keys(g.attributes),id=new Map(),mp=new Int32Array(P.count),n=[],A={};for(const k of K)A[k]=[];
  for(let i=0;i<P.count;i++){const k=Math.floor(P.getX(i)/s)*1e6+Math.floor(P.getY(i)/s)*1e3+Math.floor(P.getZ(i)/s);let q=id.get(k);if(q===undefined){id.set(k,q=n.length);n.push(0);for(const a of K)for(let j=0;j<g.attributes[a].itemSize;j++)A[a].push(0);}mp[i]=q;n[q]++;for(const a of K){const b=g.attributes[a],z=b.itemSize;for(let j=0;j<z;j++)A[a][q*z+j]+=b.array[i*z+j];}}
  const o=new T.BufferGeometry(),J=[];for(const a of K){const z=g.attributes[a].itemSize,v=A[a];for(let i=0;i<v.length;i++)v[i]/=n[i/z|0];o.setAttribute(a,new T.Float32BufferAttribute(v,z));}o.normalizeNormals();
  for(let i=0,c=I?I.count:P.count;i<c;i+=3){const[a,b,d]=[0,1,2].map(j=>mp[I?I.getX(i+j):i+j]);if(a!==b&&b!==d&&a!==d)J.push(a,b,d);}o.setIndex(J);return g.userData.lite=o;}
for(const id in BUILD){const mk=BUILD[id],tick=TICK[id];BUILD[id]=()=>{const m=mk();m.lod=[];m.o.traverse(o=>{if(o.isMesh&&!(m.fz||[]).includes(o)){const g=o.geometry;if((g.index?g.index.count:g.attributes.position.count)>6000&&o.material!==GLOW)m.lod.push([o,g,lite(g)]);}});return m;};
  TICK[id]=(c,dt,E)=>{tick(c,dt,E);const far=Math.hypot(E.x-c.x,E.z-c.z)*(photo?photo.f/58:1)>34;if(far!==c.far){c.far=far;for(const[o,g,l]of c.m.lod)o.geometry=far?l:g;}};}
