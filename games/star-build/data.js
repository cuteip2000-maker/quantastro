/* 規則：建築、任務、示範星球、星球碼。這個檔案不碰畫面，可以單獨測試。 */
const R=16,RES=[['ore','礦石'],['ice','冰塊'],['cry','晶體']],RN=Object.fromEntries(RES);
/* id 的順序就是星球碼裡的編號：要加新建築，加在最後面，不要插在中間 */
const BL=[
 {id:'solar',n:'太陽能板',r:1.3,c:{ore:4,cry:2},pw:3,life:1,d:'曬到太陽就發電，晚上那一面沒有電。'},
 {id:'battery',n:'電池',r:.9,c:{ore:4,cry:3},store:45,life:0,d:'白天把多的電存起來，晚上用。'},
 {id:'oxy',n:'製氧機',r:1.3,c:{ore:5,ice:6},use:2,o2:4,life:7,d:'用電把水分解成氧氣和氫氣，供 4 位居民呼吸。'},
 {id:'hab',n:'居住艙',r:1.8,c:{ore:8,ice:2,cry:2},use:1,bed:2,life:4,d:'可以住 2 位居民。要有氧氣和食物才會搬來。'},
 {id:'green',n:'溫室',r:1.7,c:{ore:5,ice:7,cry:1},use:1,food:4,life:8,d:'植物行光合作用長大，供 4 位居民吃。'},
 {id:'miner',n:'採礦機',r:1.2,c:{ore:8,cry:3},use:2,make:['ore',5],life:0,d:'有電的時候，每 5 秒自動挖 1 個礦石。'},
 {id:'well',n:'融冰井',r:1,c:{ore:8,cry:2},use:1,make:['ice',6],life:2,d:'有電的時候，每 6 秒自動取 1 個冰塊。'},
 {id:'obs',n:'天文台',r:1.6,c:{ore:10,cry:6},use:1,life:2,d:'提早發現金色隕石，隕石會來得更頻繁。'},
 {id:'cannon',n:'彈射砲',r:1.2,c:{ore:6,cry:2},life:0,d:'站在旁邊按「發射」，飛到星球的另一頭。'},
 {id:'tramp',n:'彈跳床',r:1.2,c:{ore:3,cry:1},life:0,d:'跳上去會彈得很高。小星球重力小，飛更久。',deco:1},
 {id:'tree',n:'太空樹',r:.7,c:{ice:3},life:2,d:'吸收二氧化碳，放出氧氣，讓星球更有生機。',deco:1},
 {id:'flower',n:'花圃',r:.7,c:{ice:2},life:1,d:'居民都喜歡花。',deco:1},
 {id:'lamp',n:'路燈',r:.4,c:{ore:2,cry:1},life:0,d:'晚上也亮亮的。',deco:1},
 {id:'flag',n:'旗子',r:.4,c:{ore:2},life:0,d:'告訴大家這是你的星球。',deco:1},
 {id:'fount',n:'噴泉',r:1.4,c:{ore:4,ice:5},life:3,d:'重力小，水會噴得特別高。',deco:1},
 {id:'rainbow',n:'彩虹拱門',r:1.7,c:{ore:4,cry:4},life:3,gift:0,d:'森林星送的設計圖。',deco:1},
 {id:'jelly',n:'水母燈',r:.7,c:{ice:3,cry:3},life:2,gift:1,d:'極光星送的設計圖。',deco:1},
 {id:'snow',n:'太空雪人',r:.8,c:{ice:6},life:2,gift:2,d:'遊樂星送的設計圖。',deco:1},
 {id:'shield',n:'防護罩',r:1.1,c:{ore:6,cry:4},use:1,life:0,d:'有電的時候，擋住附近掉下來的大隕石。',def:1},
 {id:'turret',n:'泡泡砲台',r:1,c:{ore:7,ice:3},use:1,life:0,d:'有電的時候，用泡泡把靠近的怪獸送回太空。',def:1}];
const BI=Object.fromEntries(BL.map((b,i)=>[b.id,i])),KINDS=['紫岩星','紅沙星','藍冰星'],MAXB=90;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))));
const rndU=r=>{const y=r()*2-1,a=r()*6.2832,q=Math.sqrt(1-y*y);return[q*Math.cos(a),y,q*Math.sin(a)];},HOME=[0,0,1];

/* 地形：緩緩的起伏加上隕石坑，坑以後會積水變成湖 */
function terrain(seed){const r=rng(seed),p=[...Array(9)].map(()=>r()*6.28),cr=[];let k=0;while(cr.length<8&&k++<400){const u=rndU(r),q=.2+r()*.17;if(ang(u,HOME)>q*1.3+.32&&cr.every(c=>ang(c.u,u)>(c.q+q)*1.15))cr.push({u,q});}
  const n=u=>(Math.sin(u[0]*3.1+p[0])*Math.cos(u[1]*2.7+p[1])+Math.sin(u[2]*4.3+p[2]+u[0]*2)*.6+Math.sin(u[1]*6.1+p[3]+u[2]*3)*.35)/1.95;
  const h=u=>{let v=n(u)*.24;for(const c of cr){const d=ang(c.u,u)/c.q;if(d<1.35)v+=d<1?-1.25*(1-d*d)+.18*d:.18*(1-(d-1)/.35);}return R+v;};
  const n2=u=>.5+.5*(Math.sin(u[0]*7+p[4])*Math.sin(u[1]*6+p[5])*.5+Math.sin(u[2]*8+p[6]+u[1]*3)*.3+Math.sin(u[0]*15+u[2]*13+p[7])*.2);return{h,n2,cr};}
const WATER=R-.38,buildable=(t,u)=>t.h(u)>WATER+.12;

/* 星球的數字都由建築算出來 */
function stats(b){const s={o2:0,food:0,bed:0,use:0,store:6,life:0};for(const x of b){const d=BL[x.t];for(const k in s)if(!x.br||k==='life')s[k]+=d[k]||0;}s.life=Math.min(100,s.life);s.pop=Math.max(0,Math.min(s.bed,s.o2,2+s.food,12));
  s.lack=s.pop>=12?'':s.pop===s.bed?'居住艙':s.pop===s.o2?'製氧機':'溫室';return s;}
const lit=(u,sun)=>dot(u,sun)>.06;
/* 太陽繞著赤道走，稍微偏北，所以北極附近一直是白天 */
const sunAt=t=>{const a=-.75+t*6.2832/160;return norm([Math.sin(a),.32,Math.cos(a)]);};
function power(S,sun,dt){const s=stats(S.b),up=S.b.reduce((n,x)=>n+(BL[x.t].pw&&!x.br&&lit(x.u,sun)?BL[x.t].pw:0),0);S.bat=Math.max(0,Math.min(s.store,(S.bat||0)+(up-s.use)*dt*.5));return{...s,up,on:up>=s.use||S.bat>0};}
const canPay=(res,c)=>Object.keys(c).every(k=>res[k]>=c[k]);
function spotErr(S,ter,t,u){const r=BL[t].r;if(S.b.length>=MAXB)return `一顆星球最多蓋 ${MAXB} 個`;if(ang(u,HOME)*R<r+2.3)return '離火箭太近了';if(!buildable(ter,u))return '坑裡以後會積水，換個地方';if(S.b.some(x=>ang(x.u,u)*R<r+BL[x.t].r+.15))return '這裡已經有東西了';return '';}

/* 任務：n 回傳 [現在, 目標]；want 是箭頭要帶去找的東西 */
const cnt=(S,id)=>S.b.filter(x=>x.t===BI[id]).length;
const MIS=[
 {t:'採集 8 個礦石',h:'走到灰色石頭旁邊，按「採集」。',n:S=>[S.got.ore,8],want:'ore'},
 {t:'蓋一片太陽能板',h:'先撿晶體，再按「蓋東西」。',n:S=>[cnt(S,'solar'),1],b:'solar',give:{ice:3}},
 {t:'蓋一台製氧機',h:'冰就是水，分解水可以得到氧氣。',n:S=>[cnt(S,'oxy'),1],b:'oxy',give:{ore:5}},
 {t:'蓋一間居住艙',h:'蓋好後，第一批居民就會搬來。',n:S=>[cnt(S,'hab'),1],b:'hab',give:{ore:4,cry:4}},
 {t:'讓晚上也有電',h:'在星球背面再蓋一片太陽能板，或蓋一顆電池。',n:S=>{const p=S.b.filter(x=>x.t===0);return[cnt(S,'battery')||p.some(a=>p.some(b=>ang(a.u,b.u)>1.9))?1:0,1];},b:'solar',give:{cry:4}},
 {t:'種 3 棵太空樹',h:'星球的生機越高，變化越大。',n:S=>[cnt(S,'tree'),3],b:'tree',give:{ice:6}},
 {t:'答對 1 題金色隕石',h:'跟著箭頭去找發光的金色隕石。',n:S=>[S.ok,1],give:{ore:6,cry:3}},
 {t:'蓋一間溫室',h:'有了食物，才能住更多居民。',n:S=>[cnt(S,'green'),1],b:'green',give:{ore:6}},
 {t:'讓 4 位居民住下來',h:'要有足夠的居住艙、氧氣和食物。',n:S=>[stats(S.b).pop,4],b:'hab',give:{cry:6}},
 {t:'搭火箭拜訪別的星球',h:'按右上角的「拜訪」，去打開對方的禮物。',n:S=>[Object.keys(S.vis).length,1],give:{ice:6,ore:6}},
 {t:'生機 60%，讓湖水出現',h:'製氧機、溫室和樹都會增加生機。',n:S=>[stats(S.b).life,60],b:'green',give:{ore:8,cry:6}},
 {t:'生機 100%，變成綠色星球',h:'繼續種樹、蓋溫室和製氧機。',n:S=>[stats(S.b).life,100],b:'oxy',give:{ore:10,ice:10,cry:10}},
 {t:'蓋一座防護罩',h:'有電的防護罩，可以擋住附近的大隕石。',n:S=>[cnt(S,'shield'),1],b:'shield',give:{ore:6,ice:4}},
 {t:'蓋一座泡泡砲台',h:'怪獸靠近時，砲台會用泡泡把牠送走。',n:S=>[cnt(S,'turret'),1],b:'turret',give:{ore:6,cry:4}},
 {t:'擋下 3 次來襲',h:'擋下大隕石或趕走怪獸，都算一次。',n:S=>[S.def||0,3],give:{ore:15,ice:15,cry:15}}];
const missing=(S,id)=>{const c=BL[BI[id]].c;return Object.keys(c).find(k=>S.res[k]<c[k])||null;};

/* 存檔與星球碼。每棟 4 個位元組：種類、方向、緯度經度各 12 位元 */
const newState=(o={})=>({n:'小行星',a:0,c:4,l:1,k:0,seed:1+Math.floor(Math.random()*65000),b:[],res:{ore:0,ice:0,cry:0},got:{ore:0,ice:0,cry:0},m:0,ok:0,def:0,bat:0,vis:{},un:[],time:0,...o});
const badNick=s=>{const n=Array.from(s).length;return n<2||n>8?'暱稱要 2 到 8 個字':/[<>&"'`\/\u0000-\u001f\u200b-\u200f\u202a-\u202e]/.test(s)?'暱稱不能有特殊符號':'';};
function encode(S){const nm=[...new TextEncoder().encode(S.n)],B=[S.a|S.c<<2,S.k|S.l<<2,S.seed>>8,S.seed&255,nm.length,...nm];
  for(const x of S.b){const la=Math.round((x.u[1]+1)/2*4095),lo=Math.round((Math.atan2(x.u[0],x.u[2])/6.28318531+.5)*4095);B.push(x.t|(x.r&7)<<5,la>>4,(la&15)<<4|lo>>8,lo&255);}
  B.push(B.reduce((a,v)=>(a*31+v)%251,7));return 'P1'+btoa(String.fromCharCode(...B)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function decode(s){try{s=String(s).replace(/\s/g,'');if(!/^P1[\w-]{8,900}$/.test(s))return null;const B=[...atob(s.slice(2).replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0)),ck=B.pop();if(B.reduce((a,v)=>(a*31+v)%251,7)!==ck)return null;
  const L=B[4],n=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(B.slice(5,5+L)));if(badNick(n))return null;const b=[];let i=5+L;if((B.length-i)%4)return null;
  for(;i<B.length;i+=4){const t=B[i]&31,la=B[i+1]<<4|B[i+2]>>4,lo=(B[i+2]&15)<<8|B[i+3];if(!BL[t]||b.length>=MAXB)return null;const y=la/4095*2-1,a=(lo/4095-.5)*6.28318531,q=Math.sqrt(Math.max(0,1-y*y));b.push({t,r:B[i]>>5,u:[Math.sin(a)*q,y,Math.cos(a)*q]});}
  return newState({n,a:B[0]&3,c:B[0]>>2&7,k:Math.min(2,B[1]&3),l:B[1]>>2&3||1,seed:B[2]<<8|B[3],b});}catch(e){return null;}}
/* 給畫面用的方位：一棟的正面朝哪裡，分 8 個方向 */
function face(u,r){let e=norm([u[2],0,-u[0]]);if(Math.hypot(u[0],u[2])<1e-3)e=[1,0,0];const n=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]],a=r*Math.PI/4;return e.map((v,i)=>v*Math.sin(a)-n[i]*Math.cos(a));}

/* 示範星球：照清單用固定亂數擺好 */
function sample(o,list){const S=newState(o),t=terrain(S.seed),r=rng(S.seed+7);for(const[id,n,near]of list)for(let i=0;i<n;i++)for(let k=0;k<400;k++){let u=rndU(r);if(near)u=norm(HOME.map((v,j)=>v+u[j]*near));if(!spotErr(S,t,BI[id],u)){S.b.push({t:BI[id],u,r:Math.floor(r()*8)});break;}}return S;}
const SAMPLES=[
 {key:'forest',gift:15,note:'到處都是樹和花，生機 100%。',S:sample({n:'森林星',a:1,c:3,k:0,seed:4201},[['rainbow',1,.45],['fount',2,.6],['hab',4,.9],['oxy',3,1.4],['green',4,1.4],['solar',5],['lamp',6,.8],['flower',12,1.1],['tree',30]])},
 {key:'aurora',gift:16,note:'兩面都有太陽能板，晚上也不停電。',S:sample({n:'極光星',a:3,c:5,k:2,seed:7345},[['jelly',5,.7],['obs',2,.8],['hab',3,.8],['battery',4,.9],['oxy',2,1.2],['green',2,1.2],['solar',12],['miner',3],['well',3],['lamp',10],['tree',6]])},
 {key:'park',gift:17,note:'彈射砲、彈跳床，隨便你玩。',S:sample({n:'遊樂星',a:2,c:1,k:1,seed:1188},[['cannon',2,.35],['tramp',4,.5],['snow',3,.6],['flag',6,.7],['fount',2,.9],['hab',4,1],['oxy',2,1.3],['green',3,1.3],['cannon',4],['tramp',5],['solar',5],['lamp',8],['tree',10],['flower',6]])}];
if(typeof module!=='undefined')module.exports={BL,BI,MIS,SAMPLES,R,HOME,terrain,stats,power,sunAt,spotErr,encode,decode,newState,ang,face,dot,rng,rndU,norm,canPay,missing};
