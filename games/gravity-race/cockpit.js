/* 車內視角（第一人稱）和彎道提示。
   車內視角：鏡頭放在車手的頭上，看得到兩隻手和方向盤，方向盤跟著轉彎轉動，螢幕上有時速和噴射瓶。
   打轉、掉下斷崖和衝過終點的時候會自動換成車外視角，比較不會頭暈。 */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* 每款車：眼睛和方向盤的位置 [左右對稱，所以只有高度和前後]，照駕駛艙的大小調 */
const EYE=[[1.3,-.02,.9,.72],[1.46,-.06,1.1,.66],[1.34,-.04,.93,.72],[1.3,-.02,.9,.72]];
const inCar=()=>!!(sv.f&&phase==='race'&&me&&me.k.ck&&!me.fin&&!(me.out>0)&&!(me.spin>0));

function cockpit(c){const k=c.k,B=BODY[c.kd](SUITS[c.c%8],'#223'),E=EYE[c.kd],g=new T.Group(),suit=SUITS[c.c%8],dk=mix(suit,'#101a3a',.42),fur=ANIMALS[c.a].fur;
  g.position.set(0,B.seat[0]+E[2],B.seat[1]+E[3]);g.rotation.x=-.42;/* 方向盤面向眼睛 */
  const w=new T.Group();g.add(w);add(w,merge([[rbox(.3,.2,.07,.03),'#23262d',at(0,.01,0)],[rbox(.34,.05,.05,.02),suit,at(0,.125,0)],...[-1,1].flatMap(s=>[[pipe([[s*.13,.07,0],[s*.24,.1,0],[s*.285,.03,.0],[s*.27,-.09,0],[s*.13,-.08,0]],.026,16,8),'#23262d'],[cap(.036,.11),'#3a3f49',at(s*.283,0,0,1,1,1,0,0,s*-.08)],[cyl(.017,.017,.02,10),s<0?'#e9443c':'#3fb8ff',at(s*.115,.065,-.04,1,1,1,1.5708)],[cyl(.017,.017,.02,10),s<0?'#ffd23f':'#4fd18b',at(s*.115,-.05,-.04,1,1,1,1.5708)]])]));
  const cv=canvasTex(256,144,()=>{}),sc=new T.Mesh(new T.PlaneGeometry(.185,.104),new T.MeshBasicMaterial({map:cv}));sc.position.set(0,.012,-.037);sc.rotation.y=Math.PI;w.add(sc);
  /* 手掌握在方向盤兩邊，前臂連到畫面外的手肘 */
  const arm=[-1,1].map(s=>{const h=new T.Group();h.position.set(s*.285,0,-.01);w.add(h);add(h,merge([[ball,fur,at(0,0,-.012,.068,.075,.058)],...[0,1,2].map(i=>[ball,fur,at(-s*.02,.04-i*.036,.035,.034,.022,.032)]),[ball,fur,at(-s*.035,.055,-.035,.026,.034,.026)]]));
    const f=add(g,merge([[cyl(.062,.085,1,14),suit,at(0,.5,0)],[cyl(.074,.074,.1,14),'#f4f1ea',at(0,.93,0)],[cyl(.08,.084,.05,14),dk,at(0,.7,0)]]));return{s,h,f};});
  k.q.add(g);k.ck={g,w,arm,cv,key:'',B,E};g.visible=false;g.traverse(o=>{if(o.isMesh)o.castShadow=false;});}
const ca=new T.Vector3(),cb=new T.Vector3(),UPY=new T.Vector3(0,1,0),cq=new T.Quaternion(),cq2=new T.Quaternion(),ce=new T.Euler(0,0,0,'YXZ');
function cockpitStep(dt){const k=me&&me.k;if(!k||!k.ck)return;const C=k.ck,on=inCar();C.g.visible=on;k.d.visible=!on;if(k.sw)k.sw.visible=!on;document.body.classList.toggle('fp',on);if(!on)return;
  const a=me.steer*(me.drift?1.25:.95);C.w.rotation.z=a;C.w.updateMatrix();
  for(const{s,h,f}of C.arm){h.rotation.z=-a*.55;ca.copy(h.position).applyMatrix4(C.w.matrix);cb.set(s*.43,-.42,-.52);cq.setFromUnitVectors(UPY,ca.clone().sub(cb).normalize());const l=ca.distanceTo(cb);f.position.copy(cb);f.quaternion.copy(cq);f.scale.set(1,l-.035,1);}
  /* 螢幕：時速、噴射瓶、上面一排燈是甩尾蓄力 */
  const v=Math.round(Math.hypot(me.vx,me.vz)*3.6),ch=me.boost>0?8:me.drift?Math.min(8,Math.round(me.charge/.8*6)):Math.min(5,Math.round(v/24)),key=[v>>1,me.fuel,ch,me.boost>0].join();
  if(key!==C.key){C.key=key;const c=C.cv.image.getContext('2d');c.fillStyle=me.boost>0?'#5a1d08':'#0b1220';c.fillRect(0,0,256,144);for(let i=0;i<8;i++){c.fillStyle=i<ch?(i<4?'#4fd18b':i<6?'#ffd23f':'#ff5a3c'):'#2a3346';c.fillRect(12+i*29.5,8,24,12);}
    text(c,String(v),128,72,82,'#ffffff');for(let i=0;i<3;i++){c.fillStyle=i<me.fuel?'#ff9a2a':'#2a3346';c.fillRect(56+i*50,114,42,20);}C.cv.needsUpdate=true;}}
/* 鏡頭：跟著車頭，但上下和左右的晃動只跟一部分 */
let fpP=0,fpR=0,fpL=0;
function camIn(dt){const k=me.k,C=k.ck,tall=innerHeight>innerWidth,K=r=>camSnap?1:1-Math.exp(-dt*r),sp=Math.hypot(me.vx,me.vz);
  fpP+=(k.pitch-fpP)*K(7);fpR+=((k.roll*.45-k.lean*.6)*(calm?0:1)-fpR)*K(6);fpL+=(me.steer*.1+(me.drift?me.slip*-.012:0)-fpL)*K(4);
  k.o.updateMatrixWorld(true);ca.set(0,C.B.seat[0]+C.E[0]+(tall?.05:0),C.B.seat[1]+C.E[1]-(tall?.22:0));k.q.localToWorld(ca);cam.position.copy(ca);
  if(shake>0){shake=Math.max(0,shake-dt);if(!calm)cam.position.y+=Math.sin(G*62)*shake*.09;}
  ce.set(fpP*.85-(tall?.2:.13),k.o.rotation.y+Math.PI-fpL+k.q.rotation.y*.5,fpR);cam.quaternion.setFromEuler(ce);
  const fv=(tall?88:68)+(calm?0:cl((sp-22)*.6,0,14)+(me.boost>0?4:0));cam.fov+=(fv-cam.fov)*K(5);cam.updateProjectionMatrix();
  cd3.x=Math.sin(me.yaw);cd3.z=Math.cos(me.yaw);cy=me.y;camSnap=false;}
const viewT=()=>{put('#vw',sv.f?'車內':'車外');$('#vw').setAttribute('aria-label',sv.f?'現在是車內視角，按一下換成車外':'現在是車外視角，按一下換成車內');};
function viewSwap(){sv.f=sv.f?0:1;save();camSnap=true;viewT();}

/* ---- 彎道提示 ---- */
/* 一條賽道的彎：同一個方向、彎度夠大的連在一起，記下起點、終點、最彎的地方 */
function bends(w){const n=w.n,T0=.0045,L=[];let i0=0;while(i0<n&&Math.abs(w.K[i0])>T0)i0++;
  for(let a=0;a<n;){const i=(i0+a)%n,k=w.K[i];if(Math.abs(k)<=T0){a++;continue;}const g=Math.sign(k);let b=a,m=0,mi=i,turn=0;while(b<n&&w.K[(i0+b)%n]*g>T0){const q=Math.abs(w.K[(i0+b)%n]);turn+=q*DS;if(q>m){m=q;mi=(i0+b)%n;}b++;}
    if(turn>.35)L.push({t:'bend',s:i*DS,e:((i0+b)%n)*DS,len:(b-a)*DS,top:mi*DS,k:m,g,turn});a=b;}
  /* 彎的起點往後挪到真的開始彎的地方（最彎處的一半） */
  for(const b of L){let i=Math.round(b.s/DS)%n;while(Math.abs(w.K[i])<b.k*.45){i=(i+1)%n;}b.s=i*DS;b.len=mod(b.e-b.s,w.L);/* 彎度到七成五的這一段都算最彎的地方：in 開始、top 結束 */const m=b.k*.75;let j=i;while(Math.abs(w.K[j])<m)j=(j+1)%n;b.in=j*DS;let e=Math.round(b.e/DS)%n;while(Math.abs(w.K[e])<m)e=mod(e-1,n);b.apex=b.top;b.top=e*DS;}
  for(const r of w.ramps)L.push({t:r.gap?'gap':'ramp',s:mod(r.lip-RAMP.L,w.L),len:4,gap:r.gap});return L;}
/* 這台車在這裡的重力下，過這個彎最快可以多快 */
const bendV=b=>Math.sqrt(grip(me)*(1+Math.min(.5,Math.abs(along(b.apex).B)*2))/b.k)*.97;
const NS='http://www.w3.org/2000/svg';
function arrow(b,lv){const e=document.createElementNS(NS,'svg');e.setAttribute('viewBox','0 0 64 64');const p=document.createElementNS(NS,'path');let d;
  if(b.t==='bend'){const a=[.62,1.12,1.95][lv],r=[30,20,13][lv],x0=[22,20,18][lv],y0=60,y1=[40,36,32][lv],cx=x0+r,X=t=>cx-Math.cos(t)*r,Y=t=>y1-Math.sin(t)*r;/* 往上走，再往右彎 a 弧度 */
    d=`M${x0} ${y0}V${y1}`;for(let i=1;i<=10;i++)d+=`L${X(a*i/10).toFixed(1)} ${Y(a*i/10).toFixed(1)}`;const ux=Math.sin(a),uy=-Math.cos(a),x=X(a)+ux*8,y=Y(a)+uy*8;d+=`L${x.toFixed(1)} ${y.toFixed(1)}`;const h=t=>`L${(x+Math.sin(a+t)*15).toFixed(1)} ${(y-Math.cos(a+t)*15).toFixed(1)}`;d+=h(2.45).replace('L','M')+`L${x.toFixed(1)} ${y.toFixed(1)}`+h(-2.45);if(b.g<0)p.setAttribute('transform','matrix(-1 0 0 1 64 0)');}
  else d=b.t==='gap'?'M4 28H22L22 54M42 54V34H60M16 14Q32 2 48 16M48 16L46 5M48 16L37 15':'M4 52H60M4 52L42 30V52M46 22L58 12M58 12H46M58 12V24';
  p.setAttribute('d',d);e.append(p);return e;}
let bnK='';
function bendUI(){const w=W;if(!w.bn)w.bn=bends(w);let n=null;
  if(cd<1.2&&!me.fin&&me.out<=0&&phase==='race'){const far=cl(me.f*5.2,90,190);for(const b of w.bn){let d=mod(b.s-me.s,w.L);const past=w.L-d;if(b.t==='bend'&&past<mod(b.top-b.s,w.L)+4)d=0;if(d<far&&me.prog+d<LAPS*w.L&&(!n||d<n.d))n={b,d};}}
  if(!n){if(bnK){bnK='';show('#bend',false);}return;}
  const{b,d}=n;let lv=0,v=0,fast=false,a,c;
  if(b.t==='bend'){v=bendV(b);const r=v/(VMAX*spec(me).top);lv=r>.98?0:r>.74?1:2;a=(['緩','','急'][lv])+(b.g>0?'右彎':'左彎');/* 煞車距離不夠了就變紅 */const now=Math.hypot(me.vx,me.vz);fast=now>v+1.5&&(now*now-v*v)/(2*grip(me)*.8)+now*.45>(q=>q>W.L*.5?0:q)(mod(b.in-me.s,W.L));c=lv||fast?`${fast?'快煞車，':''}過彎 ${Math.round(v*3.6/5)*5} 公里以下`:'可以不用煞車';}
  else{a=b.gap?`斷崖 ${b.gap} 公尺`:'跳台';c=b.gap?'加速衝過去':'飛起來以後不能煞車';}
  const id=b.s+'/'+b.t+lv;if(bnK!==id){bnK=id;$('#bnI').replaceChildren(arrow(b,lv));put('#bnA',a);show('#bend',true);}
  put('#bnD',d<6?(b.t==='bend'?'彎道中':'到了'):`前方 ${Math.round(d/5)*5} 公尺`);put('#bnC',c);const cn=(b.t==='bend'?'l'+lv:'l1')+(fast?' hot':'');if($('#bend').className!==cn)$('#bend').className=cn;}
