/* 對戰規則，不碰畫面。座標：x 往右、z 往鏡頭，擂台中心是原點。
   t 是身體傾斜的角度（方向是往哪邊倒），超過 critOf 就會倒下。 */
const RING=6.6,TIME=70,PUSH=2.6;
const angN=a=>Math.atan2(Math.sin(a),Math.cos(a));
function fighter(r,ar,x,i){const s=build(r,ar.g,ar.mu);return{i,s,hp:s.hp,en:100,x,z:0,vx:0,vz:0,a:x<0?Math.PI/2:-Math.PI/2,tx:0,tz:0,ux:0,uz:0,low:0,down:0,safe:0,dir:[0,1],out:0,fallT:0,arm:[0,1].map(k=>({w:k?s.p.R:s.p.L,ph:0,t:0,n:0,hit:0})),in:{x:0,z:0,l:0,r:0,low:0},mv:0,stat:{fell:0,hit:0}};}
function newMatch(ra,rb,ar){return{f:[fighter(ra,ar,-3,0),fighter(rb,ar,3,1)],ar,t:TIME,shots:[],ev:[],over:null};}
/* f 被從 (nx,nz) 方向推了 J，tip 是推倒的效果 */
function shove(m,f,nx,nz,J,tip,dmg,src){if(f.down||f.out)return;const s=f.s;let k=1,dk=1;const g=f.arm.find(a=>a.w.k==='guard'&&a.ph===2);
  if(g&&src!=='self'){const c=-(nx*Math.sin(f.a)+nz*Math.cos(f.a));if(c>.45){k=.38;dk=.2;m.ev.push({k:'block',f});}}
  if(f.safe>0&&src!=='self'){dk=0;k*=.4;}
  J*=k;const v=J/s.M*PUSH*(f.low?.45:1);f.vx+=nx*v;f.vz+=nz*v;const om=J*tip*(s.H+.35)/inert(s,f.low);f.ux+=nx*om;f.uz+=nz*om;
  if(dmg){const d=dmg*dk;f.hp=Math.max(0,f.hp-d);f.stat.hit+=d;if(d>0)m.ev.push({k:'hit',f,d,J,nx,nz});}}
function fall(m,f,nx,nz){f.down=1.7;f.dir=[nx,nz];f.stat.fell++;f.hp=Math.max(0,f.hp-26);f.tx=f.tz=f.ux=f.uz=0;for(const a of f.arm){a.ph=0;a.t=0;}m.ev.push({k:'fall',f,nx,nz});}
function strike(m,f,o,a){const w=a.w,dx=o.x-f.x,dz=o.z-f.z,D=Math.hypot(dx,dz)||1,nx=dx/D,nz=dz/D,gap=D-f.s.rad-o.s.rad,off=Math.abs(angN(Math.atan2(dx,dz)-f.a));
  if(gap<w.rg&&off<.62&&!o.down){shove(m,o,nx,nz,w.J,w.tip,w.dmg,'foe');if(!o.safe)shove(m,f,-nx,-nz,w.J*.22,.6,0,'self');return true;}return false;}
function tickArm(m,f,o,a,want,dt){const w=a.w;a.t-=dt;
  if(a.ph===0){if(want&&f.en>=w.en&&!f.down){f.en-=w.en;a.ph=1;a.t=w.w;a.n=0;a.hit=0;m.ev.push({k:'wind',f,a});}return;}
  if(a.ph===1&&a.t<=0){a.ph=2;const fx=Math.sin(f.a),fz=Math.cos(f.a);
    if(w.k==='hit'){a.t=.16;a.hit=strike(m,f,o,a);m.ev.push({k:a.hit?'bang':'miss',f,a});}
    else if(w.k==='multi'){a.t=.5;}
    else if(w.k==='guard'){a.t=.95;a.hit=strike(m,f,o,a);m.ev.push({k:'guard',f,a});}
    else if(w.k==='pull'){a.t=.75;m.ev.push({k:'pull',f,a});}
    else if(w.k==='shot'){a.t=.12;const sd=f.arm.indexOf(a)?-1:1;m.shots.push({x:f.x+fx*(f.s.rad+.5)+fz*sd*.5,z:f.z+fz*(f.s.rad+.5)-fx*sd*.5,vx:fx*9.5,vz:fz*9.5,f,w,t:1.5,y:f.s.p.l.h+f.s.p.b.sy});shove(m,f,-fx,-fz,w.rec,.6,0,'self');m.ev.push({k:'shot',f,a});}}
  else if(a.ph===2){
    if(w.k==='multi'){const n=Math.floor((.5-a.t)/.1);while(a.n<Math.min(w.hits,n)){a.n++;if(strike(m,f,o,a))a.hit=1;}}
    if(w.k==='pull'&&!o.down&&!o.out){const dx=f.x-o.x,dz=f.z-o.z,D=Math.hypot(dx,dz)||1,off=Math.abs(angN(Math.atan2(-dx,-dz)-f.a));if(D-f.s.rad-o.s.rad<w.rg&&D>f.s.rad+o.s.rad+.15&&off<.7){const F=(o.low?1100:2100)*dt;o.vx+=dx/D*F/o.s.M;o.vz+=dz/D*F/o.s.M;f.vx-=dx/D*F/f.s.M*.5;f.vz-=dz/D*F/f.s.M*.5;const q=F*.42/inert(o.s,o.low);o.ux+=dx/D*q;o.uz+=dz/D*q;a.hit=1;a.n+=dt;if(a.n>.25){a.n=0;o.hp=Math.max(0,o.hp-w.dmg/3);}}}
    if(a.t<=0){a.ph=3;a.t=w.cd;}}
  else if(a.ph===3&&a.t<=0)a.ph=0;}
function step(m,dt){const[A,B]=m.f;if(!m.over)m.t=Math.max(0,m.t-dt);
  for(const f of m.f){const o=f===A?B:A,s=f.s,I=f.in;
    if(f.out){f.fallT+=dt;f.x+=f.vx*dt;f.z+=f.vz*dt;continue;}
    f.safe=Math.max(0,f.safe-dt);
    if(f.down){f.down-=dt;if(f.down<=0){f.down=0;f.safe=1.1;f.en=Math.max(f.en,50);if(!m.over)m.ev.push({k:'up',f});}}
    const live=!f.down&&!m.over;f.low=live&&I.low?1:0;f.en=Math.min(100,f.en+s.regen*dt);
    const busy=f.arm.some(a=>a.ph===1||a.ph===2&&a.w.k!=='guard'),l=Math.hypot(I.x,I.z),k=l>1?1/l:1;let wx=0,wz=0;
    const tilt=Math.hypot(f.tx,f.tz);
    if(live&&!f.low){const v=s.spd*(busy?.55:1)*(tilt>.12?.5:1);wx=I.x*k*v;wz=I.z*k*v;}
    /* 腳用摩擦力把速度拉到想要的速度，重力小、地面滑，就拉得慢 */
    let dx=wx-f.vx,dz=wz-f.vz,dl=Math.hypot(dx,dz),mx=s.grip*(f.low?1.7:f.down?.7:1)*dt*(l<.1?.8:1);if(dl>mx){dx*=mx/dl;dz*=mx/dl;}f.vx+=dx;f.vz+=dz;f.x+=f.vx*dt;f.z+=f.vz*dt;f.mv=live&&!f.low?Math.hypot(wx,wz):0;
    if(live){const w=Math.atan2(o.x-f.x,o.z-f.z),d=angN(w-f.a),tr=(2.2+s.spd*.45)*(busy?.35:1)*dt;f.a+=Math.max(-tr,Math.min(tr,d));}
    /* 傾斜 */
    if(!f.down&&(tilt>0||f.ux||f.uz)){f.tx+=f.ux*dt;f.tz+=f.uz*dt;const L=Math.hypot(f.tx,f.tz);if(L>1e-4){const nx=f.tx/L,nz=f.tz/L,c=Math.cos(f.a),n=Math.sin(f.a),lx=nx*c-nz*n,lz=nx*n+nz*c,cr=critOf(s,lx,lz,f.low),ac=s.G/s.H*Math.max(.06,cr-L)*(s.gyro?1.35:1);f.ux-=nx*ac*dt;f.uz-=nz*ac*dt;f.lean=L/cr;
        const vr=f.ux*nx+f.uz*nz;if(L>cr){fall(m,f,nx,nz);}else if(L<.012&&vr<0){f.tx=f.tz=f.ux=f.uz=0;}
        const dk=Math.exp(-(vr<0?2.6:.5)*dt);f.ux*=dk;f.uz*=dk;}}else f.lean=0;
    tickArm(m,f,o,f.arm[0],live&&I.l,dt);tickArm(m,f,o,f.arm[1],live&&I.r,dt);
    if(Math.hypot(f.x,f.z)>RING+.12&&!f.out){f.out=1;m.ev.push({k:'out',f});}}
  /* 兩台撞在一起：照動量分配 */
  if(!A.out&&!B.out){const dx=B.x-A.x,dz=B.z-A.z,D=Math.hypot(dx,dz)||.01,ov=A.s.rad+B.s.rad-D;if(ov>0){const nx=dx/D,nz=dz/D,M=A.s.M+B.s.M,ka=B.s.M/M,kb=A.s.M/M;A.x-=nx*ov*ka;A.z-=nz*ov*ka;B.x+=nx*ov*kb;B.z+=nz*ov*kb;const v=(A.vx-B.vx)*nx+(A.vz-B.vz)*nz;if(v>0){const J=v*A.s.M*B.s.M/M*1.15;A.vx-=nx*J/A.s.M;A.vz-=nz*J/A.s.M;B.vx+=nx*J/B.s.M;B.vz+=nz*J/B.s.M;if(v>2.4){m.ev.push({k:'bump',f:A,v});const q=J*.32;if(!B.down){B.ux+=nx*q/inert(B.s,B.low);B.uz+=nz*q/inert(B.s,B.low);}if(!A.down){A.ux-=nx*q/inert(A.s,A.low);A.uz-=nz*q/inert(A.s,A.low);}}}}}
  for(const b of m.shots){b.t-=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;const o=b.f===A?B:A,D=Math.hypot(o.x-b.x,o.z-b.z);if(!o.down&&!o.out&&D<o.s.rad+.3){const v=Math.hypot(b.vx,b.vz);shove(m,o,b.vx/v,b.vz/v,b.w.J,b.w.tip,b.w.dmg,'foe');b.t=0;m.ev.push({k:'pop',x:b.x,y:b.y,z:b.z});}}m.shots=m.shots.filter(b=>b.t>0);
  if(!m.over){const d=m.f.map(f=>f.out||f.hp<=0);if(d[0]||d[1]||m.t<=0){const why=m.f.some(f=>f.out)?'out':d[0]||d[1]?'hp':'time',q=m.f.map(f=>f.hp/f.s.hp);m.over={why,win:d[0]&&d[1]?-1:d[0]?1:d[1]?0:Math.abs(q[0]-q[1])<.01?-1:q[0]>q[1]?0:1};m.ev.push({k:'over'});}}}

/* 電腦操控。q 是實力 0 到 1：反應快慢、會不會躲、會不會蹲、會不會注意邊緣 */
function brain(q,rnd=Math.random){let t=0,side=1,st=0,low=0,act=[0,0],go=[0,0];
 return(m,f,dt)=>{const o=m.f[1-f.i],I=f.in;t-=dt;st-=dt;low-=dt;I.l=I.r=0;const dx=o.x-f.x,dz=o.z-f.z,D=Math.hypot(dx,dz)||1,nx=dx/D,nz=dz/D,gap=D-f.s.rad-o.s.rad;
  if(st<0){side=rnd()<.5?-1:1;st=.8+rnd()*1.6;}
  if(t<0){t=.34-.24*q+rnd()*(.4-.3*q);const off=Math.abs(angN(Math.atan2(dx,dz)-f.a));
    const rgs=f.arm.map(a=>a.w.k==='guard'?1:a.w.k==='shot'?6:a.w.k==='pull'?5:a.w.rg*.85),near=Math.min(...f.arm.map((a,i)=>a.w.k==='guard'||a.w.k==='pull'?9:rgs[i])),wish=Math.min(near,4)*(.55+.2*q);
    let r=gap>wish?1:gap<wish*.45?-.6:.12;const threat=o.arm.some(a=>a.ph===1&&(a.w.k!=='hit'||gap<a.w.rg+.4));
    const tired=f.en<22;if(tired)r=-.7;if(o.down)r=gap<1.6?-.5:.3;if(o.safe>.2&&q>.5)r=-.4;
    let vx=nx*r-nz*side*(.35+.5*q),vz=nz*r+nx*side*(.35+.5*q);
    if(threat&&rnd()<q*.75){if(rnd()<.45)low=.45;else{vx=-nx-nz*side;vz=-nz+nx*side;}}
    /* 靠近邊緣就往中間走 */
    const R=Math.hypot(f.x,f.z),e=(R-RING+2.6)/2.2;if(e>0){const k=e*(1+q*2.2);vx-=f.x/R*k;vz-=f.z/R*k;}
    const sp=.55+.45*Math.min(1,q*1.3);const l=Math.hypot(vx,vz)||1;go=[vx/l*sp,vz/l*sp];
    act=[0,0];f.arm.forEach((a,i)=>{if(a.ph||f.en<a.w.en||o.down||off>.5)return;let p=0;if(a.w.k==='guard')p=threat?.25+q*.7:0;else if(a.w.k==='shot')p=gap<rgs[i]?.3+q*.4:0;else if(a.w.k==='pull')p=gap>1.2&&gap<5?.3+q*.4:0;else p=gap<rgs[i]+.12?.35+q*.6:0;if(o.safe>.25&&q>.4)p*=.15;if(rnd()<p)act[i]=1;});}
  if(f.lean>.55&&q>.45)low=Math.max(low,.2);
  I.x=go[0];I.z=go[1];I.low=low>0?1:0;I.l=act[0];I.r=act[1];act=[0,0];};}
if(typeof module!=='undefined')Object.assign(globalThis,{newMatch,step,brain,RING,shove});
