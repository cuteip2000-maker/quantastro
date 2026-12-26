/* 零件、對手、場地、機器人代碼。
   m 重量（公斤）、y 零件自己的重心高度（從零件底部算）、hp 體力。新增零件請加在陣列最後面，代碼存的是順序。 */
const BODY=[
 {id:'dino',n:'圓滾龍',m:40,y:.56,hp:184,sx:.74,sy:.62,h:1.2,r:.72,d:'什麼都普通，很好上手。'},
 {id:'cube',n:'大眼方塊',m:58,y:.64,hp:200,sx:.8,sy:.7,h:1.25,r:.75,d:'身體寬、體力多，不過有點重。'},
 {id:'crab',n:'鐵殼蟹',m:80,y:.46,hp:208,sx:.98,sy:.45,h:.95,r:.9,d:'又扁又重，重心最低，體力最多。'},
 {id:'horn',n:'尖角獸',m:30,y:.7,hp:172,sx:.62,sy:.8,h:1.35,r:.66,d:'又高又輕，跑得快，但容易被推倒。'}];
/* w 左右腳距的一半、d 前後腳距的一半、h 腳的高度、load 能輕鬆背的重量、grip 抓地力 */
const LEGS=[
 {id:'feet',n:'大腳丫',m:20,y:.3,h:.62,w:.62,dd:.52,spd:4.3,load:150,grip:.85,d:'能走能轉，沒有明顯缺點。'},
 {id:'track',n:'履帶',m:42,y:.28,h:.5,w:.76,dd:.72,spd:3,load:260,grip:1.15,d:'很穩、抓地力強、背得動重東西，但是慢。'},
 {id:'wheel',n:'飆風輪',m:22,y:.28,h:.54,w:.72,dd:.64,spd:6.2,load:175,grip:.85,d:'跑最快，抓地力差，容易被推走。'},
 {id:'spider',n:'蜘蛛腳',m:32,y:.35,h:.66,w:.94,dd:.9,spd:3.7,load:180,grip:.95,d:'四隻腳張得很開，支撐面積最大。'},
 {id:'spring',n:'彈簧腳',m:14,y:.4,h:.98,w:.5,dd:.46,spd:5.4,load:125,grip:.7,d:'輕又快，但是站得高、腳距窄。'}];
/* 武器。rg 打得到的距離、w 準備時間、cd 休息時間、en 耗電、dmg 傷害、J 推力、tip 推倒的效果（打得高或往上鏟就大） */
const ARMS=[
 {id:'fist',n:'鐵拳',m:12,k:'hit',rg:.95,w:.12,cd:.42,en:13,dmg:7,J:75,tip:1,d:'出拳快，可以一直打。'},
 {id:'hammer',n:'大鎚',m:30,k:'hit',rg:1.15,w:.42,cd:1.05,en:30,dmg:17,J:150,tip:1.25,d:'又重又慢，打中就很痛。'},
 {id:'glove',n:'彈簧拳套',m:16,k:'hit',rg:2.5,w:.22,cd:1,en:24,dmg:9,J:110,tip:1.05,d:'拳頭會彈出去，遠遠就打得到。'},
 {id:'shovel',n:'推土鏟',m:24,k:'hit',rg:.95,w:.28,cd:.95,en:23,dmg:8,J:140,tip:1.75,d:'從下面往上鏟，傷害小，但很會把人掀倒。'},
 {id:'drill',n:'鑽頭',m:20,k:'multi',rg:.95,w:.16,cd:.9,en:24,dmg:3.8,J:26,tip:.7,hits:5,d:'連續鑽五下，專門扣體力。'},
 {id:'bubble',n:'泡泡砲',m:22,k:'shot',rg:9,w:.2,cd:1.05,en:24,dmg:8,J:85,tip:1,rec:50,d:'遠距離射泡泡。射的時候自己也會往後退。'},
 {id:'shield',n:'盾牌',m:28,k:'guard',rg:.8,w:.05,cd:.55,en:12,dmg:5,J:70,tip:.8,d:'舉起來能擋住前面的攻擊，舉的瞬間還會頂一下。'},
 {id:'magnet',n:'磁鐵手',m:18,k:'pull',rg:6,w:.15,cd:1,en:20,dmg:15,J:0,tip:1,d:'把對手吸過來。對手越輕，吸得越快。'}];
const GEAR=[
 {id:'none',n:'不裝',m:0,y:.6,d:'最輕。'},
 {id:'weight',n:'底盤配重',m:42,y:-.32,d:'把鐵塊裝在最下面，重心變低，也變重。'},
 {id:'rocket',n:'火箭背包',m:16,y:1,d:'速度加三成，但是裝得高，重心會往上跑。'},
 {id:'gyro',n:'陀螺儀',m:14,y:.55,d:'晃動時幫你站回來，比較不容易倒。'},
 {id:'cell',n:'大電池',m:22,y:.5,d:'電力恢復快一半，可以一直出招。'}];
const KIND=[['b','身體',BODY],['l','腳',LEGS],['L','左手',ARMS],['R','右手',ARMS],['g','背包',GEAR]];
const PCOL=['粉紅','橘','黃','綠','藍','紫','白','深藍'];
const LEVELS=[[1,'國小'],[2,'國中'],[3,'高中']];
/* 場地：g 重力（地球是 1）、mu 地面的摩擦 */
const ARENA=[
 {id:'earth',n:'地球軌道擂台',g:1,mu:1,t:'重力和地球一樣'},
 {id:'mars',n:'火星擂台',g:.38,mu:1,t:'重力只有地球的 38%，比較容易被推走'},
 {id:'moon',n:'月球擂台',g:.17,mu:1,t:'重力只有地球的 17%，倒下去和站穩都變慢'},
 {id:'europa',n:'木衛二冰上擂台',g:.13,mu:.62,t:'重力只有地球的 13%，地面又是滑滑的冰'}];
/* 聯賽：r 機器人 [身體,腳,左手,右手,背包,顏色]、ai 實力 0 到 1、win 打贏的獎品、quiz 答對的獎品 */
const RIVALS=[
 {n:'咚咚圓',r:[0,0,0,0,0,3],ar:0,ai:.12,win:['l',2],quiz:['L',2],tip:'牠只會出拳。先練習走位，靠近再打。'},
 {n:'飆風角',r:[3,2,2,0,0,4],ar:0,ai:.3,win:['l',3],quiz:['L',3],tip:'牠跑很快，但是又高又輕。看準機會推一把就倒。'},
 {n:'鏟鏟蟹',r:[2,3,3,0,0,1],ar:1,ai:.26,win:['b',2],quiz:['L',4],tip:'牠會從下面把你掀起來。重心低一點比較安全，或是從旁邊打。'},
 {n:'搖搖塔',r:[1,4,1,1,2,0],ar:1,ai:.45,win:['l',4],quiz:['g',2],tip:'大鎚裝太多，頭重腳輕。躲開大鎚，再把牠推倒。'},
 {n:'泡泡眼',r:[1,1,5,6,0,5],ar:3,ai:.55,win:['L',5],quiz:['L',6],tip:'牠會躲在盾牌後面射泡泡。冰上很滑，不要站在邊邊。'},
 {n:'吸吸怪',r:[1,3,7,4,3,7],ar:2,ai:.6,win:['L',7],quiz:['g',3],tip:'牠會把你吸過去鑽。越重越難吸動。'},
 {n:'巨顎王',r:[2,1,1,3,1,1],ar:0,ai:.62,win:['b',3],quiz:['g',4],tip:'又重又穩的冠軍。推不太動，要靠走位慢慢扣體力。'}];
const START={b:[0,1],l:[0,1],L:[0,1],g:[0,1]};
const own0=()=>JSON.parse(JSON.stringify(START));
const slotKey=k=>k==='R'?'L':k;
const listOf=k=>KIND.find(x=>x[0]===k)[2];
const partOf=r=>({b:BODY[r[0]],l:LEGS[r[1]],L:ARMS[r[2]],R:ARMS[r[3]],g:GEAR[r[4]]});

/* 力學：把零件加起來，算出總重、重心、支撐面積 */
const ARM_OUT=.28;
function build(r,g=1,mu=1){const p=partOf(r),B=p.b,Lg=p.l,ge=p.g,items=[[Lg.m,0,Lg.y],[B.m,0,Lg.h+B.y],[p.L.m,B.sx+ARM_OUT,Lg.h+B.sy-.12],[p.R.m,-B.sx-ARM_OUT,Lg.h+B.sy-.12],[ge.m,0,ge.id==='weight'?.2:Lg.h+ge.y]];
  let m=0,x=0,y=0;for(const[a,b,c]of items){m+=a;x+=a*b;y+=a*c;}x/=m;y/=m;
  const G=14*Math.sqrt(g),s=Math.min(1,Math.pow(Lg.load/m,.9));
  const o={p,r,M:m,cx:x,H:y,w:Lg.w,d:Lg.dd,G,hp:B.hp,spd:Lg.spd*s*(ge.id==='rocket'?1.3:1),slow:s<.93,grip:Lg.grip*mu*G,rad:B.r,top:Lg.h+B.h,gyro:ge.id==='gyro',regen:ge.id==='cell'?33:22};
  o.front=pushNeed(o,0,1);o.back=pushNeed(o,0,-1);o.left=pushNeed(o,1,0);o.right=pushNeed(o,-1,0);return o;}
/* 從重心到支撐面邊緣的水平距離，(x,z) 是機器人自己的方向 */
function reachOf(o,x,z){const l=Math.hypot(x,z)||1;x/=l;z/=l;const e=1/Math.hypot(x/o.w,z/o.d);return Math.max(.1,e-o.cx*x);}
const critOf=(o,x,z,low)=>Math.atan(reachOf(o,x,z)*(low?1.18:1)/(o.H*(low?.72:1)))*(o.gyro?1.2:1);
const inert=(o,low)=>100*Math.pow(o.M/100,.7)*((low?.72*.72:1)*o.H*o.H+.4);
/* 一次要用多大的推力（衝量）推在身體高度才會倒 */
function pushNeed(o,x,z){const c=critOf(o,x,z);return c*Math.sqrt(o.G/o.H)*inert(o)/(o.H+.35);}

/* 機器人代碼：R1＋暱稱和零件，最後一個位元組是檢查碼 */
const badNick=s=>{const n=Array.from(s).length;return n<2||n>8?'名字要 2 到 8 個字':/[<>&"'`\/\u0000-\u001f\u200b-\u200f\u202a-\u202e]/.test(s)?'名字不能有特殊符號':'';};
const chk=B=>B.reduce((a,v)=>(a*31+v)%251,7);
function encode(n,r){const B=[...r,...new TextEncoder().encode(n)];B.push(chk(B));return'R1'+btoa(String.fromCharCode(...B)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function validR(r){return Array.isArray(r)&&r.length===6&&r.every((v,i)=>Number.isInteger(v)&&v>=0&&v<[BODY,LEGS,ARMS,ARMS,GEAR,PCOL][i].length);}
function decode(s){try{s=String(s).replace(/\s/g,'');if(!/^R1[\w-]{8,60}$/.test(s))return null;const B=[...atob(s.slice(2).replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0)),c=B.pop();if(chk(B)!==c)return null;const r=B.slice(0,6),n=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(B.slice(6)));return badNick(n)||!validR(r)?null:{n,r};}catch(e){return null;}}
if(typeof module!=='undefined')Object.assign(globalThis,{BODY,LEGS,ARMS,GEAR,KIND,ARENA,RIVALS,START,build,critOf,inert,reachOf,encode,decode,partOf,own0});
