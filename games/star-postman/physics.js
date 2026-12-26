/* 重力和飛行。畫面和測試共用，不碰 three.js。
   星球：k 種類（p 星球、j 果凍星、h 黑洞、s 太陽、o 傳送門），x y 位置，r 半徑，g 表面的重力。
   o:{r,w,p} 是繞著 x y 轉的小月亮：半徑、每秒幾弧度、一開始的角度。 */
const LAUNCH=1.95,VMIN=3.5,VMAX=13,TMAX=13,DT=1/120,EDGE=[21,14],PR=.42,rad=d=>d*Math.PI/180;
function place(b,t){return b.o?[b.x+Math.cos(b.o.p+b.o.w*t)*b.o.r,b.y+Math.sin(b.o.p+b.o.w*t)*b.o.r]:[b.x,b.y];}
/* 從郵差的位置丟出去：th 站在星球的哪個角度，al 偏離正上方多少，v 力氣 */
function launch(L,th,al,v,t){const h=L.b[0],d=th+al;return{x:h.x+Math.cos(th)*(h.r+LAUNCH),y:h.y+Math.sin(th)*(h.r+LAUNCH),vx:Math.cos(d)*v,vy:Math.sin(d)*v,t,a:0,out:false,gate:0};}
/* 走一小步。回傳 null 繼續飛，或 {b 撞到第幾顆} {lost:true} */
function fly(L,p){let ax=0,ay=0;p.ev=null;
  for(const b of L.b){if(!b.g)continue;const[x,y]=place(b,p.t),dx=x-p.x,dy=y-p.y,q=Math.max(dx*dx+dy*dy,b.r*b.r*.5),k=b.g*b.r*b.r/(q*Math.sqrt(q));ax+=dx*k;ay+=dy*k;}
  p.vx+=ax*DT;p.vy+=ay*DT;p.x+=p.vx*DT;p.y+=p.vy*DT;p.t+=DT;p.a+=DT;if(p.gate>0)p.gate-=DT;
  for(let i=0;i<L.b.length;i++){const b=L.b[i],[x,y]=place(b,p.t),dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
    if(b.k==='o'){if(p.gate<=0&&d<b.r){const q=L.b[b.to];p.x=q.x+dx*.3;p.y=q.y+dy*.3;p.gate=.7;p.ev='gate';return null;}continue;}
    const lim=b.r+(b.k==='h'?-.1:PR);if(i===0&&!p.out){if(d>lim+.35)p.out=true;else if(d>lim)continue;}
    if(d<lim){if(b.k==='j'){const nx=dx/d,ny=dy/d,vn=p.vx*nx+p.vy*ny;if(vn<0){p.vx-=2*vn*nx;p.vy-=2*vn*ny;p.x=x+nx*(lim+.02);p.y=y+ny*(lim+.02);p.ev='boing';p.hit=i;p.bn=(p.bn||0)+1;if(p.bn>6)return{lost:true};}continue;}return{b:i,at:Math.atan2(dy,dx)};}}
  if(p.a>TMAX||Math.abs(p.x)>EDGE[0]||Math.abs(p.y)>EDGE[1])return{lost:true};return null;}
if(typeof module!=='undefined')module.exports={place,launch,fly,DT,VMIN,VMAX,rad};
