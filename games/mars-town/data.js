/* 規則：建築、居民、資源、沙塵暴、任務、事件。這個檔案不碰畫面，可以單獨測試（tests/bot.js）。
   時間單位是「火星日」，t=3.5 就是第 4 天過了一半。每天前六成是白天。 */
const N=13,MID=6,DAY=.6;
/* 要加新建築，加在最後面。c 造價（建材）、use 用電、job 要派哪一組的人、grp 分配電力時算哪一組 */
const BL=[
 {id:'solar',n:'太陽能板',c:5,gen:6,d:'白天發電。沙塵會蓋住它，點一下就能擦乾淨。'},
 {id:'well',n:'冰井',c:8,use:1,job:'well',d:'把地下的冰融成水。蓋在藍色冰層上，產量多很多。',spot:'ice'},
 {id:'oxy',n:'製氧廠',c:8,use:2,job:'oxy',d:'用電把水分解，得到氧氣。'},
 {id:'green',n:'溫室',c:10,use:2,job:'green',d:'用水和燈光種菜，也會放出一點氧氣。'},
 {id:'hab',n:'居住艙',c:10,use:1,d:'可以住 4 位居民。晚上靠電保暖，所以一定先供電。',bed:4},
 {id:'battery',n:'電池',c:6,store:15,d:'把白天多的電存起來，晚上和沙塵暴時用。'},
 {id:'mine',n:'建材廠',c:10,use:2,job:'mine',d:'把火星的土做成磚塊。蓋在橘色礦區上，產量更多。',spot:'ore'},
 {id:'tank',n:'儲存槽',c:6,cap:15,d:'水、氧氣、食物各多存 15 份，沙塵暴前很有用。'},
 {id:'park',n:'玻璃公園',c:8,use:1,grp:'life',d:'有真的樹和草地。一座能讓 8 位居民放鬆。'},
 {id:'fix',n:'維修站',c:8,job:'fix',d:'派人進駐後，會自動擦太陽能板、修理故障。'},
 {id:'recycle',n:'淨水站',c:14,use:1,grp:'life',d:'把用過的水變乾淨，6 位居民喝的水可以省下一半。'},
 {id:'radar',n:'氣象站',c:8,use:1,grp:'life',d:'提早 2 天半發現沙塵暴，還知道會吹多久。'},
 {id:'reactor',n:'核能發電機',c:34,gen:10,d:'不靠太陽，晚上和沙塵暴時照樣發電。'}];
const BI=Object.fromEntries(BL.map((b,i)=>[b.id,i]));
/* 工作分組。電力可以切換 全開、一半、關 */
const JOBS=[{id:'well',n:'取水',b:'well'},{id:'oxy',n:'製氧',b:'oxy'},{id:'green',n:'種菜',b:'green'},{id:'mine',n:'做建材',b:'mine'},{id:'fix',n:'維修',b:'fix'}];
const GRPS=['well','oxy','green','mine','life'],PWF=[0,.5,1];
const NEED=[['water','水'],['oxy','氧氣'],['food','食物']],RN={mat:'建材',water:'水',oxy:'氧氣',food:'食物'};
const LV=[{n:'輕鬆',eat:.8,storm:.7,brk:.03},{n:'一般',eat:1,storm:1,brk:.05},{n:'挑戰',eat:1.12,storm:1.3,brk:.08}];
const SHIP=3,BOX={mat:8,water:5,oxy:5,food:5};
const NAMES='小茉 阿奇 米粒 大福 豆豆 可可 小星 阿光 糖糖 布丁 小雨 奇奇 圓圓 阿布 小葵 波波 麻糬 小楓 阿樂 果果 小夏 阿浩 芽芽 多多 小月 阿吉 泡芙 小海 栗子 阿風 鈴鈴 小宇 花生 阿德 小晴 餅乾 阿山 露露 小松 芝麻'.split(' ');
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const lim=(v,a,b)=>Math.max(a,Math.min(b,v));

/* 地圖：冰層、礦區、大石頭。中間是登陸艇，右下是火箭降落場，不能蓋 */
function mapOf(seed){const r=rng(seed*7+3),m=Array(N*N).fill(''),far=(i,q)=>Math.max(Math.abs(i%N-MID),Math.abs((i/N|0)-MID))>=q;m[MID*N+MID]='base';m[(MID+1)*N+MID+1]='pad';
  /* 登陸艇旁邊一定有一塊冰和一塊礦，其他的一小群一小群散在外面 */
  const near=[[2,0],[-2,1],[1,-2],[-1,2],[2,-2],[-2,-1]],a=Math.floor(r()*6),b=(a+1+Math.floor(r()*4))%6;m[(MID+near[a][1])*N+MID+near[a][0]]='ice';m[(MID+near[b][1])*N+MID+near[b][0]]='ore';
  for(const[k,q,min,sz]of[['ice',3,3,3],['ore',3,3,2],['rock',9,2,1]])for(let j=0,g=0;j<q&&g<300;g++){let i=Math.floor(r()*N*N);if(m[i]||!far(i,min))continue;j++;for(let z=0;z<sz;z++){if(!m[i])m[i]=k;const o=[1,-1,N,-N][Math.floor(r()*4)],n=i+o;if(n>=0&&n<N*N&&Math.abs(n%N-i%N)<2&&!m[n]&&far(n,min))i=n;}}
  return m;}
function newFolk(S){const used=new Set(S.folk.map(f=>f.n)),r=Math.random,free=NAMES.filter(n=>!used.has(n));return{n:free.length?free[Math.floor(r()*free.length)]:NAMES[Math.floor(r()*NAMES.length)]+(2+Math.floor(r()*8)),a:Math.floor(r()*4),c:Math.floor(r()*7),j:''};}
function newState(o={}){const S={v:1,name:'紅沙鎮',lv:1,seed:1+Math.floor(Math.random()*60000),t:.04,res:{mat:30,water:13,oxy:13,food:13},bat:8,b:[],folk:[],mood:62,pw:{well:2,oxy:2,green:2,mine:2,life:2},ship:2,load:{folk:0,mat:4,water:0,oxy:0,food:2},storm:{at:5.35,len:.8,seen:0},storms:0,m:0,sos:0,dry:{water:0,oxy:0,food:0},ev:[],evT:1.45,won:0,low:0,...o};while(S.folk.length<4)S.folk.push(newFolk(S));return S;}

/* ---- 算數字 ---- */
const light=t=>{const f=t%1;return f<DAY?Math.min(1,1.6*Math.sin(Math.PI*f/DAY)):0;};
const count=(S,id)=>{let n=0;for(const x of S.b)if(x.t===BI[id])n++;return n;},okCount=(S,id)=>{let n=0;for(const x of S.b)if(x.t===BI[id]&&!x.br)n++;return n;};
const crew=(S,j)=>{let n=0;for(const f of S.folk)if(f.j===j)n++;return n;};
const slots=(S,j)=>count(S,j)*2,beds=S=>4+count(S,'hab')*4,boxes=S=>S.folk.length>=20?10:S.folk.length>=11?8:6;
const caps=S=>{const k=20+count(S,'tank')*15;return{mat:80,water:k,oxy:k,food:k};},store=S=>10+okCount(S,'battery')*15;
function stormNow(S){const s=S.storm,d=S.t-s.at;return d<=0||d>=s.len?0:Math.min(1,d/.12,(s.len-d)/.12);}
const warnDays=S=>okCount(S,'radar')&&S.pw.life?2.5:1;
const cellOf=(x,y)=>y*N+x,adj=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
const PER={well:[7,13],oxy:[7,7],green:[6,6],mine:[6,10]};
/* 一組人的效率：每棟第 1 個人有 100%，第 2 個人再加 50%，先派去產量高的那棟 */
function output(S,map,j){let w=crew(S,j);const L=S.b.filter(x=>x.t===BI[j]&&!x.br).map(x=>{const b=BL[x.t];return b.spot&&map[cellOf(x.x,x.y)]===b.spot?1:0;}).sort((a,b)=>b-a);let on=0,out=0;L.forEach((s,i)=>{if(i<w){on++;out+=PER[j][s]*(i<w-L.length?1.5:1);}});return{on,out};}
/* 現在每天各產多少、用多少。畫面上的「還能撐幾天」也是從這裡來 */
function flow(S,map){const L=LV[S.lv],P=S.folk.length,st=stormNow(S),mo=.8+.4*S.mood/100,o={};for(const j of['well','oxy','green','mine'])o[j]=output(S,map,j);
  let sun=0,nuc=2;for(const x of S.b){if(x.br)continue;if(x.t===0)sun+=6*(1-.8*(x.d||0));else if(x.t===BI.reactor)nuc+=10;}
  const gen=sun*light(S.t)*(1-.85*st)+nuc,use={hab:okCount(S,'hab')};for(const j of['well','oxy','green','mine'])use[j]=o[j].on*BL[BI[j]].use*PWF[S.pw[j]];const lifeN=okCount(S,'park')+okCount(S,'recycle')+okCount(S,'radar');use.life=lifeN*PWF[S.pw.life];
  const total=use.hab+use.well+use.oxy+use.green+use.mine+use.life,k=total<=gen||S.bat>0?1:lim((gen-use.hab)/Math.max(.01,total-use.hab),0,1),f=j=>PWF[S.pw[j]]*k,life=f('life');
  const mk={water:o.well.out*f('well')*mo,oxy:o.oxy.out*f('oxy')*mo,food:o.green.out*f('green')*mo,mat:o.mine.out*f('mine')*mo*(1-.7*st)};
  if(S.res.water<=0&&mk.water<mk.oxy*.4+mk.food*.3){const q=mk.water/(mk.oxy*.4+mk.food*.3||1);mk.oxy*=q;mk.food*=q;}
  const save=Math.min(P,okCount(S,'recycle')*6*life)*.5*L.eat;
  const eat={water:P*L.eat-save+mk.oxy*.4+mk.food*.3,oxy:P*L.eat,food:P*L.eat,mat:0};mk.oxy+=mk.food*.15;
  return{gen,use:total,k,mk,eat,life,st,P,sunAvg:sun*.49+nuc,cold:total>gen&&S.bat<=0&&gen<use.hab};}
/* 照現在的分配，每種東西還能撐幾天（99 就是用不完） */
function lasts(S,F,r){const net=F.mk[r]-F.eat[r];return net>=-.01?99:S.res[r]/-net;}
function moodGoal(S,F){const why=[];let m=52;const add=(v,s)=>{if(Math.abs(v)<1)return;m+=v;why.push([Math.round(v),s]);};
  const P=S.folk.length,pk=okCount(S,'park')*8*F.life;add(Math.min(1,pk/P)*26,'有公園可以放鬆');const rest=crew(S,'')/P;add(Math.min(.25,rest)*48,'有人可以輪流休息');
  if(NEED.every(([k])=>S.res[k]>P*1.5))add(10,'存糧很充足');for(const[k,n]of NEED)if(S.res[k]<=0)add(-26,n+'不夠');if(P>beds(S))add(-20,'床位不夠');if(F.cold)add(-20,'晚上沒電，好冷');
  const mi=S.b.filter(x=>x.t===BI.mine),no=S.b.filter(x=>x.t===BI.hab&&mi.some(y=>adj(x,y))).length;add(-6*no,'住在建材廠隔壁，好吵');if(F.st)add(-8,'沙塵暴讓人不安');return{m:lim(m,0,100),why};}

/* ---- 時間前進 dt 天。回傳這段時間發生的事 ---- */
function tick(S,map,dt,rand=Math.random){const out=[],L=LV[S.lv],F=flow(S,map),c=caps(S),t0=S.t;S.t+=dt;
  S.bat=lim(S.bat+(F.gen-F.use)*dt*10,0,store(S));
  for(const k in S.res)S.res[k]=Math.max(0,S.res[k]>c[k]&&F.mk[k]>F.eat[k]?S.res[k]:Math.min(Math.max(c[k],S.res[k]),S.res[k]+(F.mk[k]-F.eat[k])*dt));
  const g=moodGoal(S,F).m;S.mood+=(g-S.mood)*(1-Math.exp(-dt*(g<S.mood?1.5:1.1)));
  /* 沙塵和故障 */
  let hands=okCount(S,'fix')?Math.min(crew(S,'fix'),okCount(S,'fix')*2)*dt:0;for(const x of S.b){if(x.t===0)x.d=Math.min(1,(x.d||0)+dt*(.04+.75*F.st*L.storm));if(!x.br&&BL[x.t].id!=='tank'&&S.t>3&&rand()<L.brk*dt*(F.st?3:1)){x.br=1;out.push(['broke',x]);}}
  for(const x of S.b)if(x.br&&hands>0){x.fx=(x.fx||0)+hands*4;hands=0;if(x.fx>=1){x.br=0;x.fx=0;out.push(['fixed',x]);}}
  if(hands>0&&!F.st){const s=S.b.filter(x=>x.t===0&&x.d>.12).sort((a,b)=>b.d-a.d)[0];if(s){s.d=Math.max(0,s.d-hands*3.5);if(s.d<=.12)out.push(['wiped',s]);}}
  /* 沙塵暴 */
  const s=S.storm;if(!s.seen&&S.t>s.at-warnDays(S)){s.seen=1;out.push(['warn']);}if(t0<=s.at&&S.t>s.at)out.push(['storm']);if(S.t>=s.at+s.len){S.storms++;out.push(['calm']);const big=S.storms%3===2;S.storm={at:S.t+4.2+rand()*2,len:(big?1.7:.9)+rand()*.5+Math.min(.6,S.storms*.08),seen:0};if(S.lv===2)S.storm.len*=1.2;}
  /* 補給火箭 */
  if(S.t>=S.ship){S.ship+=SHIP;out.push(['ship',land(S)]);}
  /* 用光超過半天，軌道上的補給艙會來救援 */
  for(const[k]of NEED){S.dry[k]=S.res[k]<=0?S.dry[k]+dt:0;if(S.dry[k]>.45){S.dry[k]=0;S.sos++;S.res[k]+=Math.max(8,Math.ceil(S.folk.length*1.3));out.push(['sos',k]);}}
  /* 心情太差，有人搭火箭回地球 */
  S.low=S.mood<22?S.low+dt:0;if(S.low>1&&S.folk.length>4){S.low=.3;const i=S.folk.findIndex(f=>!f.j),f=S.folk.splice(i<0?S.folk.length-1:i,1)[0];out.push(['leave',f]);}
  if(S.t>=S.evT){S.evT=S.t+1.7+rand()*.8;if(!F.st)out.push(['event',nextEvent(S,rand)]);}
  const m=MIS[S.m];if(m&&m.n(S)[0]>=m.n(S)[1]){S.m++;S.res.mat+=m.g;out.push(['mission',m]);if(S.m>=MIS.length&&!S.won){S.won=S.t;out.push(['win']);}}
  return out;}
const MAXP=48;
const seats=S=>S.mood<35?0:Math.max(0,Math.min(MAXP,beds(S))-S.folk.length);
function fitLoad(S){const L=S.load,mx=boxes(S);L.folk=Math.min(L.folk,seats(S));let n=L.folk+L.mat+L.water+L.oxy+L.food;for(const k of['mat','food','water','oxy','folk'])while(n>mx&&L[k]>0){L[k]--;n--;}return mx-n;}
function land(S){const left=fitLoad(S),L=S.load,got={...L,mat:L.mat+left},nw=[],c=caps(S);for(let i=0;i<got.folk;i++){const f=newFolk(S);S.folk.push(f);nw.push(f);place(S,f);}for(const k in BOX)S.res[k]=Math.min(Math.max(c[k],S.res[k]),S.res[k]+got[k]*BOX[k]);L.folk=0;return{got,nw};}
/* 新來的人先補最缺人的工作，之後玩家可以再調整 */
function place(S,f){for(const j of['well','oxy','green','mine','fix'])if(crew(S,j)<count(S,j)){f.j=j;return;}f.j='';}
function setCrew(S,j,d){if(d>0){if(crew(S,j)>=slots(S,j))return false;const f=S.folk.find(f=>!f.j);if(!f)return false;f.j=j;return true;}const f=S.folk.filter(f=>f.j===j).pop();if(!f)return false;f.j='';return true;}
function spotErr(S,map,t,x,y){if(x<0||y<0||x>=N||y>=N)return '太遠了，蓋近一點';const m=map[cellOf(x,y)];if(m==='base')return '這裡是登陸艇';if(m==='pad')return '這裡要留給火箭降落';if(m==='rock')return '有大石頭，換個地方';if(S.b.some(b=>b.x===x&&b.y===y))return '這裡已經有建築了';if(S.res.mat<BL[t].c)return '建材不夠';return '';}
function build(S,map,t,x,y){if(spotErr(S,map,t,x,y))return null;const b={t,x,y};S.res.mat-=BL[t].c;S.b.push(b);const j=BL[t].job;if(j){const f=S.folk.find(f=>!f.j);if(f)f.j=j;}return b;}
function remove(S,b){S.b.splice(S.b.indexOf(b),1);S.res.mat+=Math.floor(BL[b.t].c/2);const j=BL[b.t].job;if(j)while(crew(S,j)>slots(S,j))setCrew(S,j,-1);S.bat=Math.min(S.bat,store(S));}

/* ---- 任務：n 回傳 [現在, 目標]，b 是要蓋的建築，g 是獎勵的建材 ---- */
const pop=S=>S.folk.length;
const MIS=[
 {t:'蓋一座冰井',h:'按「蓋東西」選冰井，蓋在藍色冰層上。',n:S=>[count(S,'well'),1],b:'well',g:6},
 {t:'蓋兩片太陽能板',h:'冰井和製氧廠都要用電。',n:S=>[count(S,'solar'),2],b:'solar',g:8},
 {t:'蓋一座製氧廠',h:'電可以把水分解成氧氣和氫氣。',n:S=>[count(S,'oxy'),1],b:'oxy',g:10},
 {t:'蓋一座溫室',h:'從地球運食物太貴了，自己種。',n:S=>[count(S,'green'),1],b:'green',g:10},
 {t:'蓋一間居住艙',h:'先有床位，新居民才能搬來。',n:S=>[count(S,'hab'),1],b:'hab',g:8},
 {t:'住滿 6 位居民',h:'打開「火箭」，把居民排進下一班。',n:S=>[pop(S),6],p:'ship',g:8},
 {t:'蓋一座建材廠',h:'火星的土也能做磚塊，不用等火箭。',n:S=>[count(S,'mine'),1],b:'mine',g:6},
 {t:'蓋一顆電池',h:'晚上沒有太陽，要靠存下來的電。',n:S=>[count(S,'battery'),1],b:'battery',g:6},
 {t:'撐過一場沙塵暴',h:'先存水、氧氣和食物，電不夠就關掉建材廠。',n:S=>[S.storms,1],p:'work',g:12},
 {t:'住滿 10 位居民',h:'每一種東西都要夠 10 個人用。',n:S=>[pop(S),10],p:'ship',g:10},
 {t:'蓋一座玻璃公園',h:'心情好的居民，工作比較有效率。',n:S=>[count(S,'park'),1],b:'park',g:8},
 {t:'心情達到 75',h:'留一點人休息，存糧多一點，大家就安心。',n:S=>[Math.floor(S.mood),75],p:'work',g:12},
 {t:'住滿 16 位居民',h:'人多了，淨水站可以省下很多水。',n:S=>[pop(S),16],p:'ship',g:14},
 {t:'蓋一座核能發電機',h:'晚上和沙塵暴的時候，它照樣發電。',n:S=>[count(S,'reactor'),1],b:'reactor',g:10},
 {t:'撐過三場沙塵暴',h:'第三場會吹特別久，要提早準備。',n:S=>[S.storms,3],p:'work',g:14},
 {t:'住滿 24 位居民',h:'到了 24 位，火星小鎮就落成了！',n:S=>[pop(S),24],p:'ship',g:20}];
/* 三顆星：落成、沒有求救過、心情夠好 */
/* 三類星星，各 3 顆：學習歷程會用到，只會變多 */
const STARS=[['居民',S=>[10,16,24].filter(n=>S.folk.length>=n).length],['沙塵暴',S=>[1,3,6].filter(n=>S.storms>=n).length],['落成',S=>stars(S)]];
const stars=S=>S.won?1+(S.sos===0?1:0)+(S.mood>=70?1:0):0;

/* ---- 事件：兩個選擇都有好處和代價。f 是真實的火星知識 ---- */
const EV=[
 {t:'水管結冰了',q:'昨晚太冷，冰井的水管凍住了。要怎麼辦？',a:[['用電加熱',{bat:-8},'水管暖起來了，水又流動了。'],['派人用工具敲開',{mat:-3,mood:-3},'大家花了一早上，終於敲開了。']],f:'火星平均大約攝氏零下 60 度，晚上可以冷到零下 100 度左右。'},
 {t:'菜苗長得太好',q:'溫室的萵苣大豐收，吃不完了！',a:[['辦一場沙拉派對',{mood:12},'大家吃得好開心。'],['全部存起來',{food:6},'冰箱塞得滿滿的。']],f:'太空人在國際太空站種過萵苣，也真的吃了。'},
 {t:'發現奇怪的石頭',q:'有居民在散步時，撿到一塊有波紋的石頭。',a:[['好好研究它',{mat:-2,mood:8},'波紋是很久以前的流水留下的！'],['拿去做磚塊',{mat:6},'做成了很漂亮的磚。']],f:'探測車在火星找到水流過的痕跡。幾十億年前，火星有河流和湖。'},
 {t:'居民想看電影',q:'大家想連看三部電影，會用掉不少電。',a:[['好啊，一起看',{bat:-7,mood:12},'笑聲傳遍整座小鎮。'],['今天先省電',{mood:-5},'大家有點失望，不過能理解。']],f:'太陽能板在火星收到的陽光，只有地球的四成多。'},
 {t:'泥土裡有壞東西',q:'火星的土含有過氯酸鹽，不能直接種菜。',a:[['用水把土洗乾淨',{water:-5,food:6},'洗過的土種出了好多馬鈴薯。'],['改用水耕，不用土',{mat:-4,food:4},'根泡在養分水裡，也長得很好。']],f:'火星的土裡有過氯酸鹽，對人體不好，要先處理才能種東西。'},
 {t:'想跟地球視訊',q:'有居民想家了，想跟地球上的家人視訊。',a:[['架一支大天線',{mat:-5,mood:11},'雖然要等很久，聽到聲音還是好開心。'],['改寫信',{mood:3},'大家寫了長長的信。']],f:'訊號從火星傳到地球，要大約 3 到 22 分鐘，所以沒辦法馬上回話。'},
 {t:'氧氣慢慢變少',q:'警報響了，有個地方在漏氣！',a:[['馬上封起來',{mat:-4},'找到小洞，補好了。'],['慢慢找最省材料',{oxy:-5},'找到了，不過漏掉一些氧氣。']],f:'火星的空氣非常稀薄，不到地球的百分之一，房子要密封才能住人。'},
 {t:'跳高比賽',q:'居民想在外面辦跳高比賽。',a:[['辦！大家都來',{oxy:-3,mood:12},'有人跳過了兩公尺半！'],['在室內做體操',{mood:4},'流了一身汗，也很舒服。']],f:'火星的重力只有地球的四成左右，同樣的力氣可以跳得更高。'},
 {t:'用過的水要不要喝',q:'工程師說，汗水和尿液都能變成乾淨的水。',a:[['試試看',{water:7,mood:-4},'喝起來跟一般的水一樣！'],['還是不要好了',{mood:2},'大家鬆了一口氣。']],f:'國際太空站會回收汗水和尿液，大約 98% 的水都能再利用。'},
 {t:'藍色的夕陽',q:'今天的夕陽特別美，大家想停下工作去看。',a:[['放半天假',{mat:-3,mood:11},'火星的夕陽，真的是藍色的。'],['先把工作做完',{mat:5,mood:-3},'多做了幾塊磚。']],f:'火星的細沙塵會讓太陽旁邊的光偏藍，所以夕陽看起來是藍色的。'},
 {t:'從空氣做氧氣',q:'科學家想試一台新機器，把二氧化碳變成氧氣。',a:[['給他們電',{bat:-9,oxy:8},'成功了！機器吐出氧氣。'],['先不要',{},'他們說下次再試。']],f:'毅力號探測車帶的 MOXIE，真的用火星的二氧化碳做出過氧氣。'},
 {t:'直升機要不要飛',q:'小直升機可以去遠處找材料，但是可能會摔壞。',a:[['飛吧',{mat:7,bat:-4},'它帶回遠處的好材料。'],['留在家裡',{mood:2},'大家幫它畫上了笑臉。']],f:'機智號是第一架在別的星球飛行的直升機，在火星飛了 72 次。'}];
function nextEvent(S,rand){const left=EV.map((e,i)=>i).filter(i=>!S.ev.includes(i));if(!left.length)S.ev=[];const p=left.length?left:EV.map((e,i)=>i),i=p[Math.floor(rand()*p.length)];S.ev.push(i);return i;}
/* 付不起的選擇不能選 */
const evOk=(S,e)=>Object.entries(e).every(([k,v])=>k==='mood'||v>=0||(k==='bat'?S.bat:S.res[k])>=-v);
function evDo(S,i,n){const e=EV[i].a[n][1],c=caps(S);for(const[k,v]of Object.entries(e)){if(k==='mood')S.mood=lim(S.mood+v,0,100);else if(k==='bat')S.bat=lim(S.bat+v,0,store(S));else S.res[k]=Math.max(0,Math.min(Math.max(c[k],S.res[k]),S.res[k]+v));}}

/* 存檔檢查：壞掉的存檔不會讓遊戲打不開 */
function revive(o){try{if(!o||o.v!==1||!Array.isArray(o.b)||!Array.isArray(o.folk)||!o.folk.length)return null;const S=newState({...o});const ok=v=>Number.isFinite(v)&&v>=0;if(!ok(S.t)||!ok(S.bat)||!ok(S.mood)||!ok(S.ship)||!LV[S.lv]||![...Object.values(S.res),...Object.values(S.load)].every(ok)||!ok(S.storm.at)||!ok(S.storm.len))return null;S.b=S.b.filter(x=>BL[x.t]&&x.x>=0&&x.x<N&&x.y>=0&&x.y<N);return S;}catch(e){return null;}}
if(typeof module!=='undefined')module.exports={N,MID,BL,BI,JOBS,NEED,LV,MIS,EV,SHIP,mapOf,newState,tick,flow,lasts,moodGoal,build,remove,spotErr,setCrew,crew,slots,count,okCount,beds,seats,boxes,caps,store,evOk,evDo,cellOf,rng,revive,stars,STARS,stormNow,fitLoad};
