/* 遊戲島的浮島和遊戲。遊戲島、網站首頁、學習歷程都讀這一份。
   新增遊戲：在對應浮島的 games 加一筆（t 名稱、k 一句玩法、d 介紹、f 是 games/ 裡的檔名）。
   開放空地：把 soon 拿掉、補上 name 和 games，再到 island.js 的 BUILD 加同名的造型。
   deg 是浮島在廣場外圍的方向：0 右邊、90 正前方、180 左邊、270 後面；y 是高低。
   u 是好奇島探索護照用的編號，一旦給了就不要改。 */
(()=>{
const ISLES=[
 {id:'coop',name:'合作冒險',deg:158,y:.6,r:4.7,games:[
  {t:'星核遠征隊',k:'和同學一起打首領',f:'star-core',u:'MJD1fL5dhVu3KvRkvZr8Ye',
   d:'選一個職業，和同學去火星、木衛二、木衛一和黑洞打怪物。答對太空科學題就能開寶箱拿裝備。'},
  {t:'太空站密室逃脫',k:'交換線索逃出去',f:'space-escape',u:'8myAYmge9iEwFbRr9SvvVN',
   d:'太空站被隕石撞壞了。每個人看到的線索都不一樣，要說給隊友聽，才能修好電力、氧氣和導航，坐逃生艙離開。'}]},
 {id:'make',name:'蓋東西',deg:90,y:-1.3,r:4.3,games:[
  {t:'星球建造',k:'自己慢慢蓋',f:'star-build',u:'MnfmxWzySuFfh1edteUm8M',
   d:'採集礦石、冰塊和晶體，把荒涼的小星球蓋成綠色的家，再去參觀同學的星球。'},
  {t:'火星小鎮',k:'照顧火星居民',f:'mars-town',u:'LXxv7RRtaoUs8nPwvo84Tt',
   d:'當火星小鎮的鎮長，分配水、電、氧氣和食物，撐過沙塵暴，讓居民從 4 人變成 24 人。'}]},
 {id:'versus',name:'多人對戰',deg:22,y:.6,r:4.7,games:[
  {t:'太空派對闖關',k:'最多 40 人同場',f:'star-party',u:'CEkcHVdfGF5y3UwEz7ecnm',
   d:'扮成太空小動物，躲開掃把、隕石和鐘擺，穿過正確答案的門，搶先跳上火箭。'},
  {t:'怪獸機器人擂台',k:'自己組、自己打',f:'robot-arena',u:'BJ2PLzYhX37vceRNgXzDhX',
   d:'挑身體、手臂和腳，組一台怪獸機器人，到不同重力的星球打擂台，也能挑戰同學的機器人，或兩人同一台裝置對打。'}]},
 {id:'explore',name:'外星探險',deg:213,y:1.7,r:4.2,games:[
  {"t":"星際探索者","k":"四大太空任務","d":"選擇三款戰機，飛往土星環採礦、木星護航、小行星帶救援及黑洞觀測站防衛。","f":"nova-flight","u":"CiS0Nk6oNTNopb3VkBwt40"},
  {t:'外星生物調查隊',k:'開車找生物、拍照',f:'alien-survey',u:'XDecK37ZRm1q4MHNwvsYAc',
   d:'開著六輪探測車降落在兩顆陌生星球，找出 10 種外星生物，拍下照片、想一想牠們為什麼長這樣，完成一本圖鑑。'},
  {t:'木衛二深潛',k:'用聲納找生物',f:'europa-dive',u:'63XH5FK7brmn1wZiJzzccQ',
   d:'開著小潛艇從木衛二的冰層底下潛到 100 公里深的海底，用聲納聽回聲找出 8 種深海生物，管好氧氣和電力，找出是誰在唱歌。'},
  {t:'火星越野',k:'開毅力號跑火星',f:'mars-drive',u:'GfciYKnjZXLoULvcxXanH3',
   d:'開著毅力號到六個真實的火星地點探勘，放出空拍機，打雷射、鑽岩石、看地底和製造氧氣。地形和車子都用 NASA 公開資料做成。'}]},
 {id:'race',name:'星際賽車',deg:270,y:2.6,r:4.4,games:[
  {"t":"火山極速滑雪","k":"飛越熔岩裂縫","d":"左右刻滑收集橘色補給包，靠近橘色熔岩時起跳。飛越裂縫得分，滑完 1,100 公尺。","f":"lava-board","u":"9p0tzatyNWfCJRDS4UYbPM"},
  {"t":"星際極限騎行","k":"三世界速降","d":"切換第一人稱與追車視角，騎過地球、月球和火星，蒐集六個天文地標。","f":"lunar-bike","u":"R1EZm6qtjxgM4hMS4_0jjE"},
  {t:'重力賽車',k:'在四種重力下比賽',f:'gravity-race',u:'UMRMPamDL3ysJyCYRmuvL6',
   d:'選一款車，到地球、月球、火星和木衛二比賽。重力越小跳得越遠，煞車也越慢，答對科學題就能噴射加速。'}]},
 {id:'easy',name:'輕鬆玩',deg:327,y:1.5,r:4.2,games:[
  {t:'小小星際郵差',k:'瞄準、丟包裹',f:'star-postman',u:'5zKq4pjFR4v8bEZJvTY7Hg',
   d:'站在小星球上，借星球的重力把包裹彎彎地丟給外星朋友。沒有時間限制，丟幾次都可以，低年級也能玩。'},
  {t:'迷你火星送貨',k:'開玩具車送貨',f:'mini-delivery',u:'E7rEAeCH97bkLvJCKq2idU',
   d:'開一台玩具大小的發條火星車，穿過比車還高的石頭、薄冰、沙塵暴和黑夜，把番茄、冰塊和生日蛋糕送到小屋門口。每趟約 30 秒，低年級也能玩。'}]},
];
// claude.ai 版連到網站，任何人點了都能玩，也能登入存進度
const ROOT=/(^|\.)quantastro\.org$|^localhost$/.test(location.hostname)?'../':'https://quantastro.org/';
window.GAME_ISLE={ISLES,ROOT,href:g=>ROOT+'games/'+g.f+'.html'};
// 首頁和學習歷程：把遊戲島當成一個主題區
if(window.ISLAND_ZONES)window.ISLAND_ZONES.push({id:'gameisle',name:'遊戲島',tag:'闖關・對戰・建造・探險・賽車・輕鬆玩',color:'#ffa67a',x:0,z:-.1,
  games:ISLES.flatMap(z=>z.games||[]).map(g=>({title:g.t,desc:g.d,url:'games/'+g.f+'.html',isNew:true}))});
})();
