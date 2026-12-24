/* 賽道、物理和電腦對手。這個檔案不碰畫面，只算數字。
   座標：x 左右、y 上下、s 前進距離。所有障礙的位置都只由「比賽時間 t（秒）」決定，
   所以每台電腦看到的障礙都一樣，不需要互相傳。同一個 seed 會做出同一條賽道。 */
const RUN=9,JUMP=9.2,G=24,LIMIT=180,BODY=.42,TALL=1.5;
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const cl=(v,a,b)=>v<a?a:v>b?b:v,mod=(a,b)=>((a%b)+b)%b;
const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

const SECTIONS={
  /* 旋轉掃把：低的要跳，高的不能跳 */
  sweep(C,R,s,y){const d=74;C.plats.push({x:0,s:s+d/2,w:16,d,y,c:0});
    [14,30,46,62].forEach((o,i)=>{const om=(R()<.5?-1:1)*(1.15+i*.14+R()*.25),ph=R()*6.28;
      C.obs.push({k:'arm',x:0,s:s+o,y,len:8.4,om,ph,h:.5,r:.3});if(i===2)C.obs.push({k:'arm',x:0,s:s+o,y,len:8.4,om,ph:ph+1.57,h:2.1,r:.28,high:1});
      C.obs.push({k:'wall',x:0,s:s+o,w:1.1,d:1.1,y,h:2.6,hub:1});C.ways.push({s:s+o,x:(R()<.5?-1:1)*(2.5+R()*3)});});
    return[s+d,y];},
  /* 答案門：只有寫著正確答案的門可以穿過去 */
  gate(C,R,s,y){const d=48,w=s+36,q=C.qs.shift(),a=shuffle([0,...shuffle([1,2,3],R).slice(0,2)],R),gi=C.gates.length;C.plats.push({x:0,s:s+d/2,w:18,d,y,c:1});
    C.gates.push({q,a:a.map(i=>q.a[i]),ok:a.indexOf(0),s:w,y,from:s-12});
    for(const[x,ww]of[[-8.5,1],[-3,2],[3,2],[8.5,1]])C.obs.push({k:'wall',x,s:w,w:ww,d:1,y,h:7,part:1});
    a.forEach((n,i)=>C.obs.push({k:'wall',door:i,gi,ok:n===0,x:(i-1)*6,s:w,w:4,d:.6,y,h:7}));
    C.ways.push({s:w-9,x:0,spread:2},{s:w+4,x:b=>(b.pick[gi]-1)*6,spread:.4,gi});return[s+d,y];},
  /* 月球：跳起來的速度一樣，重力只有六分之一 */
  moon(C,R,s,y){C.plats.push({x:0,s:s+4,w:14,d:8,y,c:2});C.zones.push([s+2,s+92]);let x=0;
    for(let i=0;i<3;i++){x=cl(x+(R()<.5?-1:1)*(4+R()*4),-8,8);const p={x,s:s+24+i*24,r:5.2-i*.25,y:y+(R()-.4)*2.4,c:2,disc:1};if(i===1)p.mv=[3.5,.7,R()*6];C.plats.push(p);C.ways.push({s:p.s,x:(b,t)=>platX(p,t),land:1,spread:1});}
    C.plats.push({x:0,s:s+94,w:14,d:12,y,c:2});C.ways.push({s:s+94,x:0,land:1,spread:2});return[s+100,y];},
  /* 隕石坡：從上面滾下來的石頭 */
  ramp(C,R,s,y){const d=70,up=14;C.plats.push({x:0,s:s+d/2,w:14,d,y,y1:y+up,c:3,rail:1});
    for(let j=0;j<6;j++){const P=8.4,ph=j*P/6+R()*.6,L=[0,1,2,3,4,5,6].map(()=>-5.4+R()*10.8);
      C.obs.push({k:'ball',rock:1,r:1.35,pos(t){const u=(t+ph)/P,n=Math.floor(u),f=u-n,q=1-f;return[L[mod(n,7)],y+up*q+1.3,s+d*q];}});}
    C.obs.push({k:'pad',x:(R()<.5?-1:1)*4,s:s+34,w:3,d:4,y:y+up*34/d,slope:up/d});
    C.ways.push({s:s+d,x:0,spread:4});return[s+d,y+up];},
  /* 轉盤星球 */
  discs(C,R,s,y){const sg=R()<.5?-1:1;for(let i=0;i<3;i++){const om=sg*(i%2?-1:1)*(.55+R()*.25),q=s+9.4+i*18;C.plats.push({x:0,s:q,r:8,y,c:4,disc:1,om});
      if(i!==1){C.obs.push({k:'arm',x:0,s:q,y,len:7.6,om:-om*1.5,ph:R()*6,h:.5,r:.3});C.obs.push({k:'wall',x:0,s:q,w:1.1,d:1.1,y,h:2.2,hub:1});}
      else for(let j=0;j<4;j++){const a=j*1.57+R()*.5,rr=4.2;C.obs.push({k:'ball',bump:1,r:1,pos(t){const b=a+om*t;return[Math.cos(b)*rr,y+.9,q+Math.sin(b)*rr];}});}
      C.ways.push({s:q-1,x:(R()<.5?-1:1)*2.6,spread:.8},{s:q+6.8,x:0,spread:1});}
    return[s+55,y];},
  /* 閃爍星磚：變暗閃爍的磚快要消失了 */
  tiles(C,R,s,y){for(let r=0;r<8;r++)for(let c=0;c<4;c++)C.plats.push({x:(c-1.5)*3.7,s:s+3+r*5,w:3.3,d:4.2,y,c:5,tile:1,ph:R()*6});
    for(let r=1;r<8;r+=2)C.ways.push({s:s+3+r*5,x:(Math.floor(R()*4)-1.5)*3.7,spread:.5});return[s+41.2,y];},
  /* 彗星鐘擺 */
  pend(C,R,s,y){const d=62;C.plats.push({x:0,s:s+d/2,w:5.4,d,y,c:6});
    for(let i=0;i<5;i++){const ph=R()*6.28,w=1.55+R()*.5,q=s+10+i*10.5;C.obs.push({k:'ball',pend:[0,y+9.2,q],r:1.35,pos(t){const a=1.05*Math.sin(w*t+ph);return[7.7*Math.sin(a),y+9.2-7.7*Math.cos(a),q];}});C.ways.push({s:q+3,x:0,spread:.7});}
    return[s+d,y];}};
const platX=(p,t)=>p.mv?p.x+p.mv[0]*Math.sin(p.mv[1]*t+p.mv[2]):p.x;
/* 星磚：0 不見了、1 正常、2 快消失 */
const tileState=(p,t)=>{const u=mod(t+p.ph,6);return u<3.6?1:u<4.6?2:0;};
const NAMES={sweep:['旋轉掃把','低的跳過去，高的別跳'],gate:['答案門','寫著正確答案的門才穿得過去'],moon:['月球跳島','重力只剩六分之一，跳得又高又遠'],ramp:['隕石坡','左右閃開滾下來的隕石'],discs:['轉盤星球','站上去會被帶著轉'],tiles:['閃爍星磚','開始閃的磚快要消失了'],pend:['彗星鐘擺','看準空檔再衝'],end:['最後一跳','踩彈簧，跳上火箭平台']};

function buildCourse(seed,level,questions){
  const R=rng(seed),C={seed,plats:[],obs:[],gates:[],cps:[],zones:[],ways:[],secs:[]};
  C.qs=shuffle(questions.filter(q=>q.l===level&&q.q.length<=30&&q.a.every(a=>a.length<=9)),R).slice(0,2);
  C.plats.push({x:0,s:-3,w:20,d:30,y:0,c:7});let s=12,y=0;C.cps.push({s:-6,y:0});
  const mid=shuffle(['moon','ramp','discs','tiles'],R),order=['sweep','gate',mid[0],mid[1],'gate',mid[2],mid[3],'pend'];
  order.forEach((k,i)=>{if(i){C.cps.push({s:s+2,y});C.plats.push({x:0,s:s+4,w:14,d:8,y,c:7,cp:1});s+=8;}C.secs.push({k,s});[s,y]=SECTIONS[k](C,R,s,y);});
  C.secs.push({k:'end',s});C.cps.push({s:s+2,y});C.plats.push({x:0,s:s+7,w:14,d:14,y,c:7,cp:1});
  for(const x of[-4.6,0,4.6])C.obs.push({k:'pad',spring:1,x,s:s+12,w:3.6,d:2.6,y});C.ways.push({s:s+12,x:b=>Math.round(b.off*1.4)*4.6,spread:0});
  y+=4.6;C.plats.push({x:0,s:s+33,w:22,d:30,y,c:7,goal:1});C.finish=s+24;C.ways.push({s:s+30,x:0,spread:7,land:1});C.cps.push({s:C.finish,y});C.end=s+48;C.topY=y;
  for(const p of C.plats){p.s0=p.s-(p.r||p.d/2);p.s1=p.s+(p.r||p.d/2);}
  return C;}

function ground(C,x,s,y,t){let best=null,by=-1e9;
  for(const p of C.plats){if(s<p.s0-.3||s>p.s1+.3)continue;const px=platX(p,t);
    if(p.r){if((x-px)**2+(s-p.s)**2>(p.r+.2)**2)continue;}else if(Math.abs(x-px)>p.w/2+.25)continue;
    if(p.tile&&!tileState(p,t))continue;
    const h=p.y1===undefined?p.y:p.y+(p.y1-p.y)*cl((s-p.s0)/p.d,0,1);if(h<=y+.55&&h>by){by=h;best=p;}}
  return best?{y:by,p:best}:null;}
/* 會把人撞飛的東西：回傳撞飛的方向 */
function hits(o,x,y,s,t){
  if(o.k==='arm'){const a=o.ph+o.om*t,c=Math.cos(a),n=Math.sin(a),dx=x-o.x,ds=s-o.s,al=dx*c+ds*n,pe=ds*c-dx*n;
    if(Math.abs(al)<o.len+.2&&Math.abs(pe)<o.r+BODY&&y<o.y+o.h+o.r-.05&&y+TALL>o.y+o.h-o.r){const g=pe<0?-1:1;return[-n*g,c*g];}return null;}
  if(o.k==='ball'){const[bx,by,bs]=o.pos(t),cy=cl(by,y+.4,y+TALL-.3),dx=x-bx,dy=cy-by,ds=s-bs,d=Math.hypot(dx,dy,ds);if(d<o.r+BODY){const m=Math.hypot(dx,ds)||1;return[dx/m,ds/m];}}
  return null;}

const newBody=(x,s,extra)=>({x,y:0,s,vx:0,vy:0,vs:0,on:false,air:0,want:0,stun:0,inv:0,boost:0,dash:0,cd:0,cp:0,fin:0,falls:0,yaw:0,tried:{},pick:{},ev:null,...extra});
function knock(b,nx,ns,pw,up,stun){b.vx=nx*pw;b.vs=ns*pw;b.vy=up;b.on=false;b.stun=stun;b.inv=stun+.35;b.dash=0;b.boost=0;}
function respawn(C,b){const c=C.cps[b.cp];b.falls++;Object.assign(b,{x:((b.falls*37+(b.n||0)*13)%9-4)*.9,y:c.y+2.5,s:c.s+((b.n||0)%3)*.8,vx:0,vy:0,vs:0,stun:0,dash:0,boost:0,inv:1.4});if(b.bot)b.w=C.ways.findIndex(w=>w.s>b.s+.5);b.ev&&b.ev('fall');}
/* 走一小步。i：{mx,ms} 方向、jump/dash 是否剛按下 */
function step(C,b,i,t,dt){
  b.inv-=dt;b.stun-=dt;b.boost-=dt;b.dash-=dt;b.cd-=dt;b.want-=dt;if(i.jump)b.want=.13;
  let mx=i.mx,ms=i.ms;const m=Math.hypot(mx,ms);if(m>1){mx/=m;ms/=m;}const free=b.stun<=0;
  if(!free)mx=ms=0;
  const low=C.zones.some(z=>b.s>z[0]&&b.s<z[1])&&b.y>C.cps[b.cp].y-3.5;b.low=low;
  if(free&&i.dash&&b.cd<=0){const yx=m>.2?mx:Math.sin(b.yaw),ys=m>.2?ms:Math.cos(b.yaw),q=Math.hypot(yx,ys)||1;b.vx=yx/q*14.5;b.vs=ys/q*14.5;b.vy=Math.max(b.vy,low?1.5:4);b.on=false;b.dash=.38;b.cd=1.6;b.ev&&b.ev('dash');}
  if(b.dash<=0){const sp=RUN*(b.boost>0&&ms>0?1.65:1),ac=(b.on?(free?62:14):(free?26:2))*dt,tx=mx*sp,ts=ms*sp,ex=tx-b.vx,es=ts-b.vs,e=Math.hypot(ex,es);if(e<=ac){b.vx=tx;b.vs=ts;}else{b.vx+=ex/e*ac;b.vs+=es/e*ac;}}
  if(free&&m>.15)b.yaw=Math.atan2(mx,ms);
  b.air=b.on?0:b.air+dt;
  if(free&&b.want>0&&b.air<.1&&b.vy<=.01){b.vy=JUMP;b.on=false;b.air=1;b.want=0;b.ev&&b.ev('jump');}
  const was=b.on;b.vy=Math.max(-27,b.vy-(low?G/6:G)*dt);b.x+=b.vx*dt;b.s+=b.vs*dt;b.y+=b.vy*dt;
  if(t<0&&b.s>9.4){b.s=9.4;b.vs=0;}if(b.s<-17){b.s=-17;}
  const g=b.vy<=.01?ground(C,b.x,b.s,b.y,t):null;b.on=false;
  if(g&&(b.y<=g.y+.02||(was&&b.y<g.y+.4))){if(!was&&b.vy<-5&&b.ev)b.ev('land');b.y=g.y;b.vy=0;b.on=true;const p=g.p;
    if(p.mv)b.x+=platX(p,t)-platX(p,t-dt);
    if(p.om){const a=p.om*dt,dx=b.x-p.x,ds=b.s-p.s;b.x=p.x+dx*Math.cos(a)-ds*Math.sin(a);b.s=p.s+dx*Math.sin(a)+ds*Math.cos(a);}
    while(b.cp<C.cps.length-1&&b.s>=C.cps[b.cp+1].s){b.cp++;b.ev&&b.ev('cp');}
    if(!b.fin&&b.s>=C.finish&&t>0){b.fin=t;b.ev&&b.ev('fin');}}
  for(const p of C.plats)if(p.rail&&b.s>p.s0&&b.s<p.s1&&b.y<p.y+(p.y1-p.y)*(b.s-p.s0)/p.d+4){const m=p.w/2-BODY-.3;if(Math.abs(b.x)>m){b.x=Math.sign(b.x)*m;b.vx*=-.3;}}
  for(const o of C.obs){if(o.s!==undefined&&Math.abs(b.s-o.s)>10)continue;
    if(o.k==='pad'){if(b.on&&Math.abs(b.x-o.x)<o.w/2+.3&&Math.abs(b.s-o.s)<o.d/2+.2){if(o.spring){b.vy=17;b.on=false;b.air=1;b.ev&&b.ev('spring');}else{if(b.boost<=0&&b.ev)b.ev('boost');b.boost=1.3;}}continue;}
    if(o.k==='wall'){const ox=Math.abs(b.x-o.x)-o.w/2-BODY,os=Math.abs(b.s-o.s)-o.d/2-BODY;if(ox>=0||os>=0||b.y>o.y+o.h||b.y+TALL<o.y)continue;
      if(o.door!==undefined){if(o.ok){if(!b.tried['ok'+o.gi]){b.tried['ok'+o.gi]=1;b.ev&&b.ev('right',o);}continue;}
        if(b.s<o.s){b.s=o.s-o.d/2-BODY-.02;knock(b,0,-1,8,5,1.9);b.pick[o.gi]=mod(o.door+1+((b.n||0)&1),3);b.ev&&b.ev('wrong',o);continue;}}
      if(ox>os){b.x+=(b.x<o.x?ox:-ox);b.vx=0;}else{b.s+=(b.s<o.s?os:-os);b.vs=0;}continue;}
    if(b.inv>0)continue;const h=hits(o,b.x,b.y,b.s,t);if(h){knock(b,h[0],h[1],o.bump?6.5:o.k==='arm'&&o.len<8?7:9,o.bump?4:6,.7);b.ev&&b.ev('hit');}}
  if(b.y<C.cps[b.cp].y-13)respawn(C,b);}

/* 電腦對手：用同一套物理跑，偶爾會失誤 */
function newBot(C,seed,n){const R=rng(seed*7+n*101+3),b=newBody(-7.5+(n*2.3)%15,-2-(n%3)*2.4,{bot:1,n:n+1,w:0,R,sk:.8+R()*.2,off:R()*2-1,blind:0,seen:0});C.gates.forEach((g,i)=>b.pick[i]=R()<.55?g.ok:Math.floor(R()*3));return b;}
function think(C,b,t,dt){const i={mx:0,ms:0,jump:false,dash:false};if(t<b.off*.25+.3)return i;
  let w=C.ways[b.w];while(w&&b.on&&b.s>=w.s-(w.land?2.6:.8)&&b.w<C.ways.length-1)w=C.ways[++b.w];if(!w)return i;
  if(b.fin){i.jump=b.on&&b.R()<.03;return i;}
  const gx=typeof w.x==='function'?w.x(b,t):w.x,dx=gx+b.off*(w.spread||0)-b.x,ds=w.s-b.s;
  i.ms=(w.land&&!b.on?cl(ds*.22,-1,1):b.sk);i.mx=cl(dx*(b.on?.3:.25),-.8,.8);if(w.gi!==undefined&&Math.abs(dx)>1.4&&ds<11)i.ms=.05;
  b.blind-=dt;b.seen-=dt;
  /* 星磚：挑下一排還亮著的磚，站穩了再跳過去 */
  const here=b.on&&ground(C,b.x,b.s,b.y+.3,t),row=C.plats.filter(p=>p.tile&&p.s0>b.s+.1&&p.s0-b.s<5.4);
  if(!b.on&&b.tt&&b.vy>-14&&b.s<b.tt.s1){i.ms=cl((b.tt.s-b.s)*.4,-1,1);i.mx=cl((b.tt.x-b.x)*.5,-1,1);return i;}if(b.on)b.tt=null;
  if(here&&row.length){const ok=row.filter(p=>tileState(p,t+.5)===1&&tileState(p,t+1.1)).sort((p,q)=>Math.abs(p.x-b.x)-Math.abs(q.x-b.x))[0],gone=here.p.tile&&!tileState(here.p,t+.25);
    if(b.blind<=0&&b.R()<.003)b.blind=.6;
    if(ok||gone||b.blind>0){const g=ok||row[0];i.mx=cl((g.x-b.x)*.6,-1,1);i.ms=Math.abs(g.x-b.x)>3?.35:b.sk;if(gone||!ground(C,b.x+b.vx*.1,b.s+Math.max(b.vs,4)*.1,b.y+.3,t)){i.jump=true;b.tt=g;}}
    else{i.ms=here.p.tile?cl((here.p.s-b.s)*.5,-1,1):cl((here.p.s1-1.4-b.s)*.5,-1,1);i.mx=here.p.tile?cl((here.p.x-b.x)*.5,-1,1):0;}
    return i;}
  if(!b.on)return i;
  /* 鐘擺：算出跑過去的那段時間球會不會剛好在路上 */
  const pd=C.obs.find(o=>o.pend&&o.pend[2]-b.s>1.6&&o.pend[2]-b.s<3.6);
  if(pd&&b.blind<=0){const d=pd.pend[2]-b.s;let bad=false;for(let k=-1.8;k<=1.8;k+=.4){const u=t+Math.max(0,d+k)/(RUN*b.sk);if(hits(pd,b.x,b.y,pd.pend[2]+k,u)||hits(pd,b.x*.8,b.y,pd.pend[2]+k,u+.1))bad=true;}if(bad){if(b.seen<=0&&b.R()<.12)b.blind=1;else i.ms=d<2.3?-.5:0;}b.seen=.8;return i;}
  if(b.blind<=0)for(const o of C.obs){if(o.pend)continue;if(o.k!=='arm'&&o.k!=='ball')continue;if(o.s!==undefined&&Math.abs(o.s-b.s)>12)continue;let hit=false;
    for(const q of(o.k==='arm'?[.12,.24]:[.2,.4,.6]))if(hits(o,b.x+b.vx*q,b.y+(o.rock?b.vs*q*.2:0),b.s+b.vs*q,t+q)){hit=true;break;}
    if(!hit)continue;if(b.seen<=0&&b.R()<.2){b.blind=.9;break;}b.seen=.8;
    if(o.k==='arm'){if(!o.high)i.jump=true;}else{const p=o.pos(t+.3);i.mx=b.x>=p[0]?1:-1;if(Math.abs(b.x)>5)i.mx=-Math.sign(b.x);}
    break;}
  if(Math.abs(i.mx)>.05&&!ground(C,b.x+Math.sign(i.mx)*1.3,b.s+b.vs*.1,b.y+.3,t)&&ground(C,b.x,b.s+b.vs*.1,b.y+.3,t))i.mx=0;
  /* 前面沒有地板就跳 */
  const v=Math.max(b.vs,4),n1=ground(C,b.x+b.vx*.12,b.s+v*.12,b.y+.3,t);
  if(!n1&&i.ms>0)i.jump=true;
  return i;}
if(typeof module!=='undefined')module.exports={buildCourse,newBody,newBot,think,step,LIMIT,ground,hits};
