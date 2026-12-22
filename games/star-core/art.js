/* 四種畫面風格：只換外觀和背景音樂（tools 的 songs.py 自己作曲、合成），玩法、存檔、連線都共用。
   img 沒列到的星球和角色維持普通版的樣子；還沒有素材的風格 img 是 null，入口會顯示「準備中」 */
/* 動漫和卡通的圖檔名稱規則一樣，只差開頭 */
const pack=k=>({...Object.fromEntries(['hero','golem','mon','queen','crab','eye','mage'].map(n=>[n,`star-core/img/${k}-${n}.webp?v=6fc38115`])),
  ...Object.fromEntries(['mars','europa','io'].flatMap(z=>[['sky-'+z,`star-core/img/${k}-${z}-sky.webp?v=6fc38115`],['ground-'+z,`star-core/img/${k}-${z}-ground.webp?v=6fc38115`]])),
  'sky-hub':`star-core/img/${k}-nebula.webp?v=6fc38115`,'sky-hole':`star-core/img/${k}-nebula.webp?v=6fc38115`,'ground-hub':`star-core/img/${k}-floor.webp?v=6fc38115`,'ground-hole':`star-core/img/${k}-floor.webp?v=6fc38115`,'ground-rock':`star-core/img/${k}-rock.webp?v=6fc38115`,'face-艦長海拉':`star-core/img/${k}-hela.webp?v=6fc38115`,'face-阿特拉斯':`star-core/img/${k}-atlas.webp?v=6fc38115`});
const STYLES=[
  {id:'basic',name:'普通版',desc:'最順暢',music:['star-core/snd/basic.mp3?v=5a409dcd',68.57143],img:{}},
  {id:'real',name:'寫實科幻',desc:'電影感',music:['star-core/snd/real.mp3?v=3d960187',58.18181],models:'star-core/art-models.js?v=36c852a2',
   img:{...Object.fromEntries(['hero','golem','mon','queen','crab','eye','mage'].map(n=>[n,`star-core/img/${n}.webp?v=6fc38115`])),
    ...Object.fromEntries(['mars','europa','io'].flatMap(z=>[['sky-'+z,`star-core/img/${z}-sky.webp?v=6fc38115`],['ground-'+z,`star-core/img/${z}-ground.webp?v=6fc38115`]])),
    'sky-hub':'star-core/img/nebula.webp?v=6fc38115','sky-hole':'star-core/img/nebula.webp?v=6fc38115','ground-hub':'star-core/img/floor.webp?v=6fc38115','ground-hole':'star-core/img/floor.webp?v=6fc38115','ground-rock':'star-core/img/rock.webp?v=6fc38115','face-艦長海拉':'star-core/img/hela.webp?v=6fc38115','face-阿特拉斯':'star-core/img/atlas.webp?v=6fc38115'}},
  {id:'anime',name:'精緻動漫',desc:'日系動畫',music:['star-core/snd/anime.mp3?v=d0b37158',64.00000],models:'star-core/art-anime.js?v=df41f012',toon:true, // toon：分段明暗加描邊
   img:pack('an'),
   look:{mars:{ground:['#dc6a42','#ec8055','#b04b34'],fog:'#b35250',fogD:[45,175],sun:['#fff1dc',2.3],hemi:['#ffdccb','#a8607e',1.35],rock:['#b4523c','#c9684c','#8a3d3a'],pillar:'#a5493a'},
    europa:{hz:.12,ground:['#a9d5f2','#dff2ff','#6fb0de'],fog:'#5cb4e2',fogD:[45,175],sun:['#f2fbff',2.2],hemi:['#d8f0ff','#5a7fc0',1.35],rock:['#6fa8d8','#9fd0f0','#4f86bc'],pillar:'#5f98cf',crack:'#5fb8ea',ice:['#7fdcff','#2a7fd0','#b9a4ff','#5a4ad0']},
    io:{hz:.03,ground:['#e8be42','#f6d765','#a8743a'],fog:'#e08a34',fogD:[42,170],sun:['#ffe6b8',2.2],hemi:['#ffd0a0','#8a4a5a',1.35],rock:['#8a4f48','#b0704a','#6a3a40'],pillar:'#7a4048'},
    hub:{sky:[.95,.95,1.05],fog:'#22285a',fogD:[60,170],sun:['#fff4e4',2.1],hemi:['#dfe6ff','#7a78b0',1.4],rock:['#8a90b0','#aab0cc','#6a7098'],pillar:'#7a80a8'},
    hole:{sky:[1.05,.8,1],fog:'#3a1f52',fogD:[45,150],sun:['#ffd9f0',2],hemi:['#e0b8ff','#6a3f8a',1.4],rock:['#7a5fa8','#9a7cc8','#5a4488'],pillar:'#7458a8'}}},
  {id:'cute',name:'可愛卡通',desc:'玩具感',music:['star-core/snd/cute.mp3?v=c48d684d',62.95082],models:'star-core/art-cute.js?v=b8ba7926',toy:true, // toy：圓滑、乾淨、像軟膠玩具
   img:pack('cu'),
   look:{mars:{ground:['#f0703c','#ff9258','#dd6238'],fog:'#f08a5c',fogD:[45,175],sun:['#fff3df',2.2],hemi:['#fff0e4','#e89a86',2],rock:['#cf6748','#e08058','#b0503c'],pillar:'#c9614a'},
    europa:{hz:.1,ground:['#c4e4fa','#eef9ff','#92c8f0'],fog:'#7fd0fa',fogD:[45,175],sun:['#ffffff',1.75],hemi:['#e6f5ff','#8fc0ee',1.5],rock:['#8cc4ee','#b8e0fa','#6faee0'],pillar:'#7fb8ea',crack:'#8fd4f8',ice:['#8fe6ff','#2a8fe0','#cdb4ff','#7a5ae0']},
    io:{hz:.06,ground:['#f2c81c','#ffde4a','#d99a24'],fog:'#e8845a',fogD:[42,175],sun:['#fff0d0',2],hemi:['#fff0dc','#d88a6a',1.8],rock:['#a8644a','#c98458','#8a4c40'],pillar:'#9a5a48'},
    hub:{sky:[1,1,1],fog:'#4a4fa0',fogD:[60,170],sun:['#fffaf0',2],hemi:['#f4f4ff','#a8a4d8',1.8],rock:['#a8acd0','#c4c8e4','#8a90bc'],pillar:'#9aa0cc'},
    hole:{sky:[1.05,.85,1.05],fog:'#5a3a86',fogD:[45,150],sun:['#fff0fa',1.9],hemi:['#f2dcff','#9a70c8',1.8],rock:['#9a7cd0','#b89ae4','#7c5fb4'],pillar:'#9476cc'}}}];
const Style={cur:'basic',
  set(id){const s=STYLES.find(x=>x.id===id&&x.img)||STYLES[0];this.cur=s.id;window.STAR_IMG=s.img;this.toon=!!s.toon;this.toy=!!s.toy;this.look=s.look;this.music=s.music;if(this.src!==s.models)window.ART=null;this.need=s.models&&!window.ART?s.models:null;return s.id===id;},
  /* 模型資料比較大，選到需要的風格才下載 */
  load(cb){const u=this.need;if(!u)return;const s=document.createElement('script');s.src=u;s.onload=()=>{this.src=u;this.need=null;if(STYLES.find(x=>x.id===this.cur).models===u)cb();else{this.set(this.cur);this.load(cb);}};/* 下載途中又換了風格就重來 */document.head.append(s);},
  /* 網站登入後每個人的設定分開存，所以另外記一份在這個分頁，建立存檔後重新載入才不會跳回普通版 */
  save(){for(const n of['localStorage','sessionStorage'])try{self[n].setItem('star-core-look',this.cur);}catch(e){}},
  init(){let v=null;for(const n of['sessionStorage','localStorage'])try{v=v||self[n].getItem('star-core-look');}catch(e){}this.set(v||window.STYLE_DEFAULT||'basic');}};
Style.init();
