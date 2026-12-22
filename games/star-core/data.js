/* 遊戲設定：星球、職業、寶物、劇情文字。改數字和文字都在這裡。 */
const CLASSES={
 blade:{name:'光刃騎士',tag:'近戰',desc:'衝進怪群揮光刃，血量最厚',hp:1.25,atk:1.1,range:3.6,cd:.36,
  s1:{name:'旋風斬',cd:5,en:25,d:'轉一圈，打中身邊所有敵人'},s2:{name:'能量護盾',cd:14,en:30,d:'6 秒內受到的傷害減少七成'}},
 gun:{name:'星槍手',tag:'遠程',desc:'保持距離連續射擊，跑得最快',hp:.95,atk:.82,range:20,cd:.3,
  s1:{name:'流星散射',cd:5,en:25,d:'一次射出七發星彈'},s2:{name:'軌道砲擊',cd:13,en:35,d:'呼叫光柱轟炸目標'}},
 mage:{name:'引力術士',tag:'範圍・治療',desc:'重力球會波及一整群，還能治療隊友',hp:1,atk:.95,range:17,cd:.55,
  s1:{name:'引力井',cd:7,en:30,d:'把附近的敵人吸在一起並造成傷害'},s2:{name:'星光治療',cd:12,en:35,d:'治療自己和身邊的隊友'}},
};
const COLORS=['#ff6b4a','#2f8fff','#ffc233','#31b87a','#e85d9e','#8c6bff'];
const GRADES=[['e','國小'],['j','國中'],['h','高中以上']];

/* 星球。lv：怪物等級範圍；amp：地形起伏；g：跳躍重力（越小跳越高） */
const ZONES={
 hub:{name:'曙光號星港',sub:'集合點',lv:[0,0],r:27,amp:0,g:1,flat:true,
  ground:['#c9ccd6','#aeb3c2','#8b90a3'],sky:['#0b1030','#3a2a5e'],fog:'#2a2550',fogD:[60,190],sun:['#fff1da',2.6,[20,34,16]],hemi:['#b9c4ff','#6b5a80',1.5],
  beacons:[[-9,6]],hues:[0,0,0]},
 mars:{name:'火星・鏽紅平原',sub:'等級 1 到 4',lv:[1,4],r:84,amp:7,g:.72,seed:11,core:'赤鐵星核',
  ground:['#a8492c','#d9744a','#7a3527'],sky:['#7b4a55','#f2b98c'],fog:'#e9a67e',fogD:[45,150],sun:['#fff0d8',3,[30,40,18]],hemi:['#ffd9bd','#7a3a2a',1.35],
  beacons:[[0,-58],[-48,14],[40,-12]],bn:['登陸點','隕石谷','舊探測站'],arena:[6,48,17],hues:[[.0,.06],[.08,.13],[.93,.99]],
  boss:{name:'鏽蝕巨像',shape:'golem',c:'#8a3b22',g:'#ffb03b',types:[1,3]},
  intro:['這裡是火星。亞歷山卓號有一大塊艙體掉在平原上。','四處走走，打散黑霧長出來的遺忘體，再找出知識寶箱。寶箱只認得知道答案的人。','打散 10 隻遺忘體、答對 4 個寶箱，平原另一頭的防護罩就會打開，裡面有個大傢伙。']},
 europa:{name:'木衛二・冰晶海',sub:'等級 5 到 8',lv:[5,8],r:84,amp:6,g:.5,seed:29,core:'冰海星核',
  ground:['#9fcbe0','#e8f6fb','#6f9fc4'],sky:['#0c1a3c','#4f86b5'],fog:'#7fb0d0',fogD:[45,155],sun:['#eaf4ff',2.7,[-26,38,20]],hemi:['#cfeaff','#5a7ea8',1.4],
  beacons:[[0,-58],[46,16],[-42,-8]],bn:['冰原營地','裂縫觀測站','冰塔林'],arena:[-6,48,17],hues:[[.5,.56],[.58,.66],[.76,.84]],
  boss:{name:'冰冠女王',shape:'queen',c:'#3f6fc0',g:'#a8f4ff',types:[2,5,3]},
  intro:['木衛二的冰殼底下可能有一整片海洋。小心，這裡重力很小，跳起來要等一下才會落地。','我收到冰海星核的訊號了，它被一隻戴著冰冠的傢伙吞進肚子裡。']},
 io:{name:'木衛一・熔岩荒野',sub:'等級 9 到 12',lv:[9,12],r:84,amp:8,g:.55,seed:47,core:'熔火星核',
  ground:['#b98a2c','#e8c65a','#5a3324'],sky:['#2a1326','#c4562c'],fog:'#b9583a',fogD:[42,145],sun:['#ffe3a8',2.8,[24,36,-20]],hemi:['#ffd08a','#5a2a24',1.3],
  beacons:[[0,-58],[-44,20],[44,2]],bn:['硫磺基地','玄武岩台','熔岩湖畔'],arena:[4,48,17],hues:[[.02,.08],[.12,.16],[.86,.92]],
  boss:{name:'熔核巨蟹',shape:'crab',c:'#4a2320',g:'#ff6a1a',types:[1,4,5]},
  intro:['木衛一有四百多座活火山，是太陽系最吵鬧的星球。發亮的熔岩池不要踩。','最後一顆星核就在這裡。拿到它，我們就能打開通往黑洞的航道。']},
 hole:{name:'事件視界・遺忘王座',sub:'等級 13 以上',lv:[13,15],r:44,amp:0,g:.8,flat:true,core:'亞歷山卓的記憶',
  ground:['#4b4668','#6a6390','#2e2a48'],sky:['#05040d','#1b1030'],fog:'#150e2a',fogD:[50,210],sun:['#ffd9a0',2.6,[10,26,34]],hemi:['#c4baff','#5a4680',2.2],
  beacons:[[0,-32]],bn:['最後的錨點'],arena:[0,10,19],hues:[[.7,.76],[.8,.86],[.62,.68]],
  boss:{name:'大遺忘者',shape:'eye',c:'#1c1533',g:'#ff5fa8',types:[5,6,3,1]},
  intro:['前面就是黑洞。大遺忘者把圖書館剩下的記憶都拖到這裡來了。','三顆星核會保護你不被吸進去。去吧，把大家忘掉的東西拿回來。']},
};
const ZORDER=['mars','europa','io','hole'];
/* 打開首領防護罩的條件：打散幾隻、答對幾題寶箱 */
const NEED={mars:{kills:10,shards:4},europa:{kills:14,shards:5},io:{kills:16,shards:6},hole:{kills:12,shards:5}};

const STORY={
 start:['歡迎登上曙光號。我是艦長海拉。','人類把幾千年的知識存進星核，放在星際圖書館「亞歷山卓號」。三天前，一團會吃記憶的黑霧撞碎了圖書館。','黑霧落到哪裡，哪裡就長出怪物，我們叫牠們「遺忘體」。三顆星核也掉在火星、木衛二和木衛一。','散落的知識自己鎖進了寶箱，只有答對問題的人打得開。你願意去把它們找回來嗎？','走到前面發光的發射台，選擇火星出發。路上看到藍色的紀錄點，記得去存檔。'],
 hub:['需要出發的時候，就走到發射台。','在紀錄點存檔之後，倒下了也會從那裡醒來。','寶箱答錯沒關係，看完說明再試一題，你就多記住一件事。'],
 end:['大遺忘者的霧散開了，裡面是一個很小、很舊的機器人。','「我想起來了……我叫阿特拉斯。我是亞歷山卓號的管理員。」','「圖書館被撞的時候，我把所有記憶都吞下去，怕它們不見。結果我忘了自己是誰。」','「謝謝你，一題一題把它們答回來。」','三顆星核重新亮起。圖書館的燈，從第一排書架開始，一盞一盞亮了。','（你可以繼續探索各個星球，和朋友一起挑戰更強的首領，收集傳說寶物。）'],
};
const SAY=['你好！','跟我來','需要幫忙！','一起打首領','謝謝！','太厲害了','等我一下','這題我會'];

/* 寶物 */
const RAR=[{n:'普通',c:'#8b93a7',m:1},{n:'精良',c:'#2f9e62',m:1.25},{n:'稀有',c:'#2b7be0',m:1.55},{n:'傳說',c:'#e0701a',m:2}];
const SLOT={w:'武器',a:'護甲',c:'晶片'};
const PRE={mars:['赤鐵','風沙','隕鐵','奧林帕斯'],europa:['冰晶','潮汐','深海','伽利略'],io:['硫火','熔岩','玄武','普羅米修斯'],hole:['事件視界','暗物質','奇異點','亞歷山卓']};
const NOUN={w:{blade:['光刃','長劍','雙月刀'],gun:['脈衝槍','星弩','磁軌槍'],mage:['引力杖','星環杖','重力核心']},a:['太空衣','外骨骼','護甲'],c:['']};
const CHIPS={crit:['瞄準晶片','爆擊率',v=>v+'%'],regen:['充能晶片','能量恢復',v=>'+'+v+'%'],speed:['推進晶片','移動速度',v=>'+'+v+'%'],leech:['修復晶片','攻擊吸血',v=>v+'%']};
function makeItem(zone,lv,rar,cls){
  const p=a=>a[Math.random()*a.length|0],slot=p(['w','w','a','a','c']),m=RAR[rar].m,j=.9+Math.random()*.2,it={s:slot,r:rar,l:lv,i:Math.random().toString(36).slice(2,9)};
  if(slot==='w'){it.n=p(PRE[zone])+p(NOUN.w[cls]);it.atk=Math.round((4+lv*1.9)*m*j);}
  if(slot==='a'){it.n=p(PRE[zone])+p(NOUN.a);it.def=Math.round((3+lv*1.6)*m*j);it.hp=Math.round((10+lv*7)*m*j);}
  if(slot==='c'){it.k=p(Object.keys(CHIPS));it.n=p(PRE[zone])+CHIPS[it.k][0];it.v=Math.round(({crit:7,regen:22,speed:6,leech:2})[it.k]*m*(1+lv*.03));}
  return it;}
const itemText=it=>it.s==='w'?`攻擊 +${it.atk}`:it.s==='a'?`防禦 +${it.def}　生命 +${it.hp}`:`${CHIPS[it.k][1]} ${CHIPS[it.k][2](it.v)}`;
const itemPow=it=>it?it.s==='w'?it.atk:it.s==='a'?it.def+it.hp/4:it.v*({crit:1,regen:.35,speed:1.1,leech:3})[it.k]:0;

/* 共用小工具 */
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;
const num=(v,a,b,d=0)=>{v=Number(v);return Number.isFinite(v)?clamp(v,a,b):d;};
function RNG(s){s=(s*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const angLerp=(a,b,t)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*t;};
const xpNeed=l=>Math.round(40+25*Math.pow(l,1.3)),MAXLV=20;

/* 怪物：同一個種子在每個人的畫面長得一樣 */
const KIND=[{n:['石蟹','甲蟲','鉗怪'],sp:3.3,rg:2.6,type:1,wind:.6},{n:['霧水母','漂浮眼','孢子球'],sp:2.3,rg:13,type:2,wind:.75},{n:['跳跳菌','彈簧蛙','蹦蹦怪'],sp:3.4,rg:7.5,type:3,wind:.8},{n:['衝角獸','滾石','尖刺球'],sp:3.6,rg:8.5,type:4,wind:.8}];
const AFFIX=[{n:'迅捷',sp:1.45,hp:1.5,atk:1.1,sc:1.05},{n:'厚甲',sp:.85,hp:2.8,atk:1.15,sc:1.25},{n:'狂暴',sp:1.15,hp:1.7,atk:1.55,sc:1.15},{n:'巨大',sp:.8,hp:2.4,atk:1.3,sc:1.6}];
const FORGET=['迷糊','恍神','健忘','空白','走神','模糊','斷片','發呆'];
function monSpec(seed,lv,zone,boss,pn=1){
  if(boss){const b=ZONES[zone].boss,base=(36+18*lv);return{boss:true,name:b.name,types:b.types,sp:2.6,rg:9,wind:1.05,hp:Math.round(base*24*(1+.6*(pn-1))),atk:(9+4*lv)*1.7,sc:zone==='hole'?3.4:3,xp:90+lv*22,elite:true};}
  const r=RNG(seed),kind=r()*4|0,el=r()<.13?AFFIX[r()*4|0]:null,k=KIND[kind];
  return{kind,elite:!!el,name:(el?el.n+'的':FORGET[r()*FORGET.length|0])+k.n[r()*3|0],types:[k.type],sp:k.sp*(el?el.sp:1),rg:k.rg,wind:k.wind,hp:Math.round((36+18*lv)*(el?el.hp:1)),atk:(9+4*lv)*(el?el.atk:1),sc:(.85+r()*.35)*(el?el.sc:1),xp:Math.round((10+4*lv)*(el?2.4:1))};}
