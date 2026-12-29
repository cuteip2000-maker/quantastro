/* 賽車：模型、駕駛的物理、電腦對手。
   重力 W.gg 會影響三件事：飛多久（掉下來多快）、輪胎抓地力（轉彎和煞車）、上下坡會不會飛起來。 */
const VMAX=33,VBOOST=46,BOTTLES=3;
const spec=c=>CARS[c&&c.kd||0],grip=c=>{const p=spec(c);return p.air||(7+.5*W.gg)*W.def.mu*p.grip;};

function makeKart(a,ci,v=0){
  const o=new T.Group(),q=new T.Group(),col=SUITS[ci%8],dk=mix(col,'#101a3a',.42),B=BODY[v](col,dk);o.add(q);
  add(q,geoc('kart'+v+'-'+ci,()=>B.body()));add(q,geoc('kartG'+v,()=>[-1,1].flatMap(B.glow)),GLOW);
  const d=makeChar(a,ci);d.scale.setScalar(.82);d.position.set(0,B.seat[0],B.seat[1]);d.userData.bl.visible=false;d.userData.lL.rotation.x=d.userData.lR.rotation.x=-1.4;d.userData.aL.rotation.x=d.userData.aR.rotation.x=-1.1;q.add(d);
  const sw=add(q,geoc('kwheelS'+v,()=>[[tor(.23,.045,6.2832,8,20),'#1f2830',at(0,B.seat[0]+.6,B.seat[1]+.62,1,1,1,-.7)]]));
  const wg=(r,b)=>geoc('kw'+v+'-'+r,()=>wheelL(r,b,B.ty,B.rim));
  const wh=[];for(const[x0,z,r,b,st]of B.wh)for(const x of[x0,-x0]){const s=new T.Group();s.position.set(x,r,z);o.add(s);wh.push({s,w:add(s,wg(r,b)),r,z,st:st||0});}
  /* 噴射火焰：後面兩支，往上噴的兩支 */
  const fl=[-1,1].map(k=>{const f=new T.Group();f.position.set(k*B.fl[0],B.fl[1],B.fl[2]);for(const[r,l,c]of[[.3,2.4,'#ff8a2a'],[.18,1.6,'#fff0a8']]){const m=new T.Mesh(new T.ConeGeometry(r,l,14,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.z=-l/2;f.add(m);}q.add(f);return f;});
  const up=[-1,1].map(k=>{const m=new T.Mesh(new T.ConeGeometry(.24,1.9,12,1,true),new T.MeshBasicMaterial({color:'#7fe6ff',transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.position.set(k*B.up[0],B.up[1]+.98,B.up[2]);q.add(m);return m;});
  const sh=new T.Mesh(new T.CircleGeometry(1.7,22),BLOBM);sh.rotation.x=-Math.PI/2;sh.renderOrder=2;o.add(sh);
  return{o,q,wh,fl,up,d,sh,sw,hv:B.hover||0,pitch:0,roll:0,sq:0,lean:0};}
function ghostKart(a,ci,v){const k=makeKart(a,ci,v),m=new T.MeshBasicMaterial({color:'#9fe8ff',transparent:true,opacity:.3,depthWrite:false});k.o.traverse(o=>{if(o.isMesh){o.material=m;o.castShadow=false;}});for(const f of[...k.fl,...k.up,k.sh])f.visible=false;return k;}

const newCar=(o)=>Object.assign({x:0,z:0,y:0,yaw:0,vx:0,vz:0,vy:0,on:true,s:0,lat:0,prog:0,f:0,boost:0,fuel:1,drift:0,charge:0,air:0,jump:null,best:0,steer:0,in:{t:0,b:0,s:0,d:0},fin:0,out:0,name:'',k:null},o);
function place(c,s,lat,v=0){const p=along(s,{});c.s=mod(s,W.L);c.lat=lat;[c.x,c.z]=world(s,lat);c.y=ground(c.s,lat);c.yaw=Math.atan2(p.TX,p.TZ);c.vx=p.TX*v;c.vz=p.TZ*v;c.vy=0;c.f=v;c.on=true;c.air=0;c.jump=null;c.drift=0;c.charge=0;c.out=0;c.spin=0;c.sA=0;}
/* 撞護欄：擦到會減速，撞得越正減越多；垂直撞上去的速度超過 SPINV 就打轉，打轉時不能控制 */
const SPINV=12,SPINT=1.15,NOIN={t:0,b:0,s:0,d:0};

/* 玩家的車，一步 1/60 秒。ev(事件, 數值) 用來放音效和訊息 */
function drive(c,dt,ev){
  if(c.out>0){c.out-=dt;c.vy-=W.gg*dt;c.y+=c.vy*dt;if(c.out<=0){const r=inGap(c.s)||c.outR;place(c,r?r.lip+r.gap+6:c.s,0,12);ev('back');}return;}
  if(c.spin>0){c.spin=Math.max(0,c.spin-dt);const k=1-Math.pow(c.spin/SPINT,2);c.sA=c.spin?lerp(c.s0,c.s1,k):0;const p=along(c.s,{});c.x+=p.TZ*c.sm*2.4*dt;c.z-=p.TX*c.sm*2.4*dt;}
  const I=c.spin>0?NOIN:c.in,g=W.gg,S=spec(c),VM=VMAX*S.top,G=grip(c)*(1+Math.min(.5,Math.abs(along(c.s).B)*2));let fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),f=c.vx*fx+c.vz*fz,l=c.vx*-fz+c.vz*fx;
  c.steer+=(I.s-c.steer)*Math.min(1,dt*9);c.boost=Math.max(0,c.boost-dt);
  if(c.on){
    const top=c.boost>0?VBOOST:VM*(Math.abs(c.lat)>HW?S.rough:1);
    if(c.boost>0)f+=46*dt*(f<VBOOST?1:0);else if(I.t>0&&f<top)f+=17*S.acc*I.t*(1-Math.pow(Math.max(0,f)/top,2)*.86)*dt;
    if(f>top)f-=Math.min(f-top,(c.boost>0?4:11)*dt);
    if(I.b>0)f=f>.5?Math.max(0,f-G*dt):Math.max(-8,f-9*dt);else if(!I.t&&c.boost<=0)f-=Math.sign(f)*Math.min(Math.abs(f),3.2*dt);
    /* 甩尾：抓地力變小、轉得更急，甩夠久放開就會噴射 */
    if(I.d&&!c.drift&&Math.abs(I.s)>.3&&f>13)c.drift=Math.sign(I.s);
    if(c.drift){if(!I.d||f<9){if(c.charge>.8){c.boost=Math.max(c.boost,Math.min(1.5,.45+c.charge*.45));ev('mini');}c.drift=0;c.charge=0;}else c.charge+=dt*(Math.abs(l)>1.5?1:.5);}
    const v=Math.max(4,Math.abs(f)),wmax=Math.min(2.3,(c.drift?1.75:1.12)*G/v),st=c.drift?cl(c.steer*.75+c.drift*.45,-1.2,1.2):c.steer;
    let w=st*wmax*cl(Math.abs(f)/6,0,1)*Math.sign(f||1);const slip=Math.atan2(l,Math.max(3,f));
    if(Math.abs(slip)>.7&&w*slip<0)w*=.25;c.yaw-=w*dt;if(!c.drift)c.yaw-=slip*1.3*dt;
    fx=Math.sin(c.yaw);fz=Math.cos(c.yaw);/* 車頭轉了，速度還是原來的方向，靠輪胎慢慢拉回來 */
    const ox=Math.sin(c.yaw+w*dt+(c.drift?0:slip*1.3*dt)),oz=Math.cos(c.yaw+w*dt+(c.drift?0:slip*1.3*dt)),X=ox*f-oz*l,Z=oz*f+ox*l;f=X*fx+Z*fz;l=-X*fz+Z*fx;
    const dl=Math.min(Math.abs(l),G*(c.drift?.95:1.15)*dt),l1=l-Math.sign(l)*dl;f=Math.sign(f||1)*Math.sqrt(Math.max(0,f*f+(l*l-l1*l1)*.8));l=l1;
    c.vx=fx*f-fz*l;c.vz=fz*f+fx*l;
  }else{/* 在空中：輪子碰不到地，油門和煞車都沒用，只能靠小噴嘴 */
    c.air+=dt;c.yaw-=c.steer*.9*dt;const k=c.steer*7*dt;c.vx+=-fz*k;c.vz+=fx*k;
    if(I.b>0){c.vy-=26*dt;c.press=true;}}
  c.f=f;c.slip=l;c.x+=c.vx*dt;c.z+=c.vz*dt;
  const os=c.s,[s,lat]=project(c.x,c.z,c.s);c.s=s;c.lat=lat;c.prog+=ahead(os,s,W.L);
  if(Math.abs(lat)>LIM-1){const p=along(s,{}),m=Math.sign(lat),nx=-p.TZ*m,nz=p.TX*m,d=Math.abs(lat)-(LIM-1);c.x-=nx*d;c.z-=nz*d;c.lat=m*(LIM-1);const vn=c.vx*nx+c.vz*nz;if(vn>0){const t=Math.atan2(p.TX,p.TZ);
    if(vn>SPINV&&c.y-ground(c.s,c.lat)<1.3&&!(c.spin>0)){const al=c.vx*p.TX+c.vz*p.TZ,u=Math.max(6,Math.abs(al)*.45)*Math.sign(al||1);c.vx=p.TX*u-nx*3.5;c.vz=p.TZ*u-nz*3.5;c.s0=mod(c.yaw-t+Math.PI,6.2832)-Math.PI;c.s1=6.2832*m;c.sA=c.s0;c.yaw=t;c.spin=SPINT;c.sm=m;c.boost=0;c.drift=0;c.charge=0;ev('spin',vn);}
    else{c.vx-=nx*vn*1.25;c.vz-=nz*vn*1.25;const loss=1-Math.min(.42,.008+vn*.034);c.vx*=loss;c.vz*=loss;if(vn>5)c.boost=0;const e=mod(t-c.yaw+Math.PI,6.2832)-Math.PI;if(Math.abs(e)<1.6)c.yaw+=e*.3;if(vn>2.5)ev('wall',vn);}}}
  const h=ground(c.s,c.lat);
  if(c.on){const ny=c.y+(c.vy-g*dt)*dt;if(h<ny-.03){c.on=false;c.air=0;c.press=false;c.vy-=g*dt;c.y=ny;c.top=ny;c.drift=0;c.charge=0;const v=Math.hypot(c.vx,c.vz),r=W.ramps[0],std=Math.abs(ahead(r.lip,c.s,W.L))<4;c.jump={p:c.prog,vy:c.vy,v,h:c.y-along(c.s).Y,std};}else{c.vy=cl((h-c.y)/dt,-30,16);if(ahead(os,c.s,W.L)>3)c.vy=0;c.y=h;}}
  else{c.vy-=g*dt;c.y+=c.vy*dt;c.top=Math.max(c.top,c.y);
    if(h<-900){if(c.y<along(c.s).Y-4){c.out=1;c.outR=inGap(c.s);c.vx=c.vz=0;c.jump=null;ev('fall');}}
    else if(c.y<=h){if(c.y<h-3.2&&W.ramps.some(r=>r.gap&&Math.abs(ahead(r.lip+r.gap,c.s,W.L))<3)){c.out=1;c.outR=W.ramps.find(r=>r.gap);c.vx=c.vz=0;ev('fall');return;}
      const hit=-c.vy;c.y=h;const j=c.jump;c.on=true;c.vy=0;if(j){const m=c.prog-j.p;/* 同樣的車速和角度，在地球會飛多遠 */const ge=9.81*GK,e=j.v*(j.vy+Math.sqrt(Math.max(0,j.vy*j.vy+2*ge*Math.max(0,j.h))))/ge;if(m>c.best)c.best=m;ev('land',{m,hit,air:c.air,std:j.std,earth:e,press:c.press});}c.jump=null;
      if(hit>11&&g<20){c.vy=hit*.16;c.on=false;c.air=0;c.y+=.02;}}}
}
function fire(c,t=1.5){c.boost=Math.max(c.boost,t);}

/* 自動駕駛：電腦對手用它決定車速，玩家衝過終點之後也用它繼續開 */
function limit(s,v,c){let m=99;const G=grip(c);for(let d=0;d<v*v/(2*G)+14;d+=6){const p=along(s+d),k=Math.abs(p.K);if(k>.002){const vt=Math.sqrt(G*(1+Math.min(.5,Math.abs(p.B)*2))/k)*.97;m=Math.min(m,Math.sqrt(vt*vt+2*G*.8*d));}}return m;}
function autopilot(c,lat=0){const L=8+Math.abs(c.f)*.42,[tx,tz]=world(c.s+L,lat),want=Math.atan2(tx-c.x,tz-c.z),e=mod(want-Math.atan2(c.vx+Math.sin(c.yaw),c.vz+Math.cos(c.yaw))+Math.PI,6.2832)-Math.PI,m=limit(c.s,c.f,c);c.in.s=cl(-e*5,-1,1);c.in.t=c.f<m?1:0;c.in.b=c.on?(c.f>m+1.5?1:0):0;c.in.d=0;}

/* 電腦對手：沿著中心線開，也會因為重力飛起來 */
function rival(c,dt,me,lv){const p=along(c.s,{}),g=W.gg;let top=VMAX*[.8,.92,1.02][lv]*c.sk;const gap=c.prog-me.prog;top*=1-cl(gap/260,-.14,.12);
  if(c.boost>0){c.boost-=dt;top=VBOOST*.95;}const rp=W.ramps.find(r=>r.gap&&mod(r.lip-c.s,W.L)<40);let m=Math.min(top,limit(c.s,c.v)*[.86,.94,1][lv]);if(rp)m=Math.max(m,27);
  if(c.on)c.v+=cl(m-c.v,-grip()*dt,15*dt*(1-.6*c.v/VBOOST)*(c.boost>0?2.5:1));
  for(const q of W.pads)if(c.on&&Math.abs(ahead(q.s,c.s,W.L))<2&&Math.abs(q.lat-c.lat)<2.6)c.boost=.9;
  c.lt-=dt;if(c.lt<0){c.lt=2+Math.random()*3;c.tl=(Math.random()-.5)*10;}const dl=cl(c.tl-c.lat,-3*dt,3*dt)*(c.on?1:.3);c.lat+=dl;
  const ds=c.v*dt/(1-cl(p.K*c.lat,-.4,.4));c.prog+=ds;c.s=mod(c.s+ds,W.L);const h=ground(c.s,c.lat);
  if(c.on){const ny=c.y+(c.vy-g*dt)*dt;if(h<ny-.03){c.on=false;c.vy-=g*dt;c.y=ny;}else{c.vy=cl((h-c.y)/dt,-30,16);c.y=h;}}
  else{c.vy-=(g+(lv&&c.y>along(c.s).Y+7?14:0))*dt;c.y+=c.vy*dt;if(h<-900){const y=along(c.s).Y+.6;if(c.y<y){c.y=y;c.vy=2;}}else if(c.y<=h){c.y=h;c.vy=0;c.on=true;c.k.sq=1;}}
  const q=along(c.s,{});c.x=q.X-q.TZ*c.lat;c.z=q.Z+q.TX*c.lat;c.vx=q.TX*c.v;c.vz=q.TZ*c.v;c.f=c.v;c.yaw=Math.atan2(q.TX,q.TZ)-dl/dt*.03;c.steer=cl(q.K*22,-1,1);}
/* 車子互相碰到就推開 */
function bump(a,b,ev){const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz);if(d>2.7||d<.01||Math.abs(a.y-b.y)>1.8)return;const nx=dx/d,nz=dz/d,m=2.7-d;a.x+=nx*m*.6;a.z+=nz*m*.6;const p=along(b.s,{}),side=nx*-p.TZ+nz*p.TX;b.lat=cl(b.lat-side*m*.6,-9,9);const rv=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(rv<0){a.vx-=nx*rv*.7;a.vz-=nz*rv*.7;b.v=Math.max(6,b.v+(nx*p.TX+nz*p.TZ<0?1:-.4)*-rv*.3);if(rv<-3)ev('bump');}}

/* 把車子畫在該在的地方：四個輪子的地面高度決定車身的傾斜 */
function pose(c,dt,snap){const k=c.k,Y=c.yaw+(c.sA||0),K=r=>snap?1:1-Math.exp(-dt*r);let tp=0,tr=0,h=ground(c.s,c.lat);
  if(c.on&&h>-900){const p=along(c.s,{}),al=Math.sin(Y)*p.TX+Math.cos(Y)*p.TZ,f=ground(mod(c.s+1.5*al,W.L),c.lat),b=ground(mod(c.s-1.5*al,W.L),c.lat);if(f>-900&&b>-900&&Math.abs(f-b)<2.2)tp=Math.atan2(f-b,3);tr=Math.atan(p.B)*al;}
  else tp=cl(c.vy*.018,-.3,.22);
  k.pitch+=(tp-k.pitch)*K(c.on?16:3);k.roll+=(tr-k.roll)*K(c.on?14:3);k.lean+=((c.on?c.steer*cl(c.f/30,0,1)*.07:c.steer*.22)-k.lean)*K(8);k.sq=Math.max(0,k.sq-dt*3.2);
  k.o.position.set(c.x,c.y,c.z);k.o.rotation.set(-k.pitch,Y,k.roll,'YXZ');k.q.rotation.z=k.lean;k.q.rotation.y=c.drift?-c.drift*.16:0;k.q.position.y=-Math.sin(k.sq*Math.PI)*.2+(c.on?Math.sin(performance.now()*.05+c.prog)*.012:.1);
  if(k.hv)k.q.position.y+=k.hv+Math.sin(performance.now()*.004)*.06;k.wh.forEach((w,i)=>{if(w.st)w.s.rotation.y=-c.steer*.42;w.w.rotation.x+=c.f*dt/w.r;const y=w.r+(c.on?0:-.16);w.s.position.y+=(y-w.s.position.y)*K(10);});
  const b=c.boost>0,t=performance.now();k.fl.forEach((f,i)=>{const z=b?1.1+.25*Math.sin(t*.06+i):c.in&&c.in.t&&c.on?.32+.08*Math.sin(t*.05+i*2):!c.in&&c.f>2?.3:0;f.scale.set(b?1:.6,b?1:.6,z+.001);f.visible=z>0;});
  const pr=!!(!c.on&&c.in&&c.in.b>0&&!c.out);k.up.forEach((m,i)=>{m.visible=pr;if(pr)m.scale.y=.9+.2*Math.sin(t*.06+i);});
  k.sh.visible=h>-900&&!c.on;if(k.sh.visible){k.sh.position.y=h-c.y+.1;k.sh.scale.setScalar(cl(1.05-(c.y-h)*.02,.5,1.05));}}
