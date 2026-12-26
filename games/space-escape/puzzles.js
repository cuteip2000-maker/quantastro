/* 四個艙房的謎題。同一個編號（seed）和難度，每台電腦算出來的題目都一樣，所以連線時只要傳編號。
   每題的線索固定分成 4 份，遊戲會平均分給在場的人。 */
const LIMIT=900,WRONG=20,HINT=30,SPARE=300;
const ROOMS=[
 {name:'電力艙',goal:'把四條電線接到正確的行星插座',done:'電力恢復了！',learn:'國際太空站靠太陽能板發電。它大約 90 分鐘繞地球一圈，飛進地球影子時就改用電池。'},
 {name:'氧氣艙',goal:'把四個閥門轉到正確的格數',done:'氧氣開始流動了！',learn:'國際太空站會用電把水分解成氧氣和氫氣，太空人呼吸的氧氣有一部分就是這樣來的。'},
 {name:'導航艙',goal:'在星圖上點出完整的星座',done:'找到方向了，重力也恢復了！',learn:'太空船會拍下星空，和電腦裡的星圖比對，算出自己正朝著哪個方向。'},
 {name:'逃生艙',goal:'排出正確的啟動順序',done:'逃生艙準備好了！',learn:'有太空人住在國際太空站時，外面會停著載人太空船，遇到緊急狀況可以當救生艇。'}];
const PLANETS=[
 {n:'水星',c:'#a59a92',f:['離太陽最近的行星','繞太陽一圈只要 88 天的行星','幾乎沒有大氣，白天和晚上溫差大約 600 度的行星']},
 {n:'金星',c:'#e8c069',f:['表面最熱的行星','一天比一年還長的行星','地面氣壓大約是地球 90 倍的行星']},
 {n:'地球',c:'#3f8fe0',f:['有海洋和森林的行星','太陽系裡密度最大的行星','大氣大約 78% 是氮、21% 是氧的行星']},
 {n:'火星',c:'#d9572f',f:['因為鐵鏽而看起來紅紅的行星','有太陽系最高火山的行星','大氣大多是二氧化碳，氣壓卻不到地球 1% 的行星']},
 {n:'木星',c:'#d9a273',f:['太陽系裡最大的行星','有大紅斑這個巨大風暴的行星','質量是其他七顆行星加起來兩倍多的行星']},
 {n:'土星',c:'#e6cf94',ring:1,f:['光環最明顯的行星','平均密度比水還小的行星','衛星泰坦有濃厚大氣，它繞著的那顆行星']},
 {n:'天王星',c:'#8fdbe0',f:['躺著自轉的行星','自轉軸傾斜大約 98 度的行星','很多衛星用莎士比亞劇中人物命名的行星']},
 {n:'海王星',c:'#3558d6',f:['離太陽最遠的行星','先用數學算出位置，才用望遠鏡找到的行星','風速可以超過每小時 2000 公里的行星']}];
const WIRES=[['紅線','#e8442e'],['黃線','#f5b91f'],['藍線','#2f7fe0'],['綠線','#3fa648']];
const VALVES=[['氧氣','#2f7fe0'],['氮氣','#3fa648'],['水','#19a5b5'],['過濾器','#ef7d1a']];
const STARS=[
 {n:'北斗七星',s:'A1 B2 C2 D3 D5 F5 F3',e:'北斗七星屬於大熊座。把勺口兩顆星的連線延長大約五倍，就能找到北極星。'},
 {n:'仙后座',s:'A1 B4 C2 E4 F1',e:'仙后座的五顆亮星排成 W 形，和北斗七星分別在北極星的兩側。'},
 {n:'獵戶座',s:'B1 F1 C3 D3 E3 B5 F5',e:'獵戶座中間三顆排成一直線的星是「腰帶」，冬天晚上很容易看到。'},
 {n:'天鵝座',s:'D1 D2 B2 F2 D3 D5',e:'天鵝座的亮星排成大十字。最亮的天津四是夏季大三角的一角。'},
 {n:'南十字座',s:'C1 A3 E2 D4 C5',e:'南十字座在南半球很有名。春天到初夏在台灣南部，也能在很低的南方天空看到。'},
 {n:'天蠍座',s:'E1 F2 E2 D3 C4 C5 B5 A4',e:'天蠍座的形狀像一個大勾子，中間的紅色亮星叫心宿二，夏天晚上在南方。'}];
const STEPS=[['艙門','#e8442e'],['氧氣瓶','#2f7fe0'],['引擎','#ef7d1a'],['導航','#3fa648'],['對接夾','#19a5b5'],['天線','#8a5a3c']];

const shuf=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
/* 從一堆「正確的敘述」裡挑出一組：剛好只剩一個答案，而且少任何一句都解不開 */
function deduce(all,pool,lo,hi,r){for(let k=0;k<400;k++){let left=all,use=[];for(const p of shuf(pool,r)){if(left.length<2)break;const n=left.filter(p.ok);if(n.length<left.length){left=n;use.push(p);}}
  if(left.length!==1)continue;for(const p of[...use]){const o=use.filter(q=>q!==p);if(all.filter(v=>o.every(q=>q.ok(v))).length===1)use=o;}if(use.length>=lo&&use.length<=hi)return use;}
  throw Error('deduce');}
function perms(n){let o=[[]];for(let k=0;k<n;k++)o=o.flatMap(p=>[...Array(n).keys()].filter(i=>!p.includes(i)).map(i=>[...p,i]));return o;}
const split4=a=>{const o=[[],[],[],[]];a.forEach((v,i)=>o[i%4].push(v));return o;};

function makeGame(seed,lv){const r=rng(seed),P=[];
  /* 電力：四條線對四顆行星 */
  {const pl=shuf([...PLANETS.keys()],r).slice(0,4),ans=shuf([0,1,2,3],r);  // ans[線]=第幾個插座
   P.push({pl,ans,clues:shuf([0,1,2,3],r).map(w=>({t:[`${WIRES[w][0]}接到${PLANETS[pl[ans[w]]].f[lv-1]}。`]})),hint:k=>`${WIRES[k][0]}要接到${PLANETS[pl[ans[k]]].n}。`});}
  /* 氧氣：四個閥門的數字 */
  {const M=lv===1?6:9,all=[];for(let i=0;i<M**4;i++)all.push([i%M+1,(i/M|0)%M+1,(i/M/M|0)%M+1,(i/M/M/M|0)+1]);
   let use,v;for(let k=0;!use;k++){v=[0,0,0,0].map(()=>1+(r()*M|0));const N=i=>VALVES[i][0],pool=[];
    for(let a=0;a<4;a++){if(lv===1)pool.push({t:`${N(a)}開到 ${v[a]}。`,ok:x=>x[a]===v[a]});
     for(let b=0;b<4;b++)if(a!==b){const d=v[a]-v[b];if(a<b)pool.push({t:`${N(a)}和${N(b)}加起來是 ${v[a]+v[b]}。`,ok:x=>x[a]+x[b]===v[a]+v[b]});
      if(d>0)pool.push({t:`${N(a)}比${N(b)}多 ${d}。`,ok:x=>x[a]-x[b]===d});if(d===0&&a<b)pool.push({t:`${N(a)}和${N(b)}一樣多。`,ok:x=>x[a]===x[b]});
      if(v[a]===2*v[b])pool.push({t:`${N(a)}是${N(b)}的 2 倍。`,ok:x=>x[a]===2*x[b]});if(lv===3){if(v[a]===3*v[b])pool.push({t:`${N(a)}是${N(b)}的 3 倍。`,ok:x=>x[a]===3*x[b]});if(a<b)pool.push({t:`${N(a)}乘${N(b)}等於 ${v[a]*v[b]}。`,ok:x=>x[a]*x[b]===v[a]*v[b]});}}}
    if(lv>1){const s=v[0]+v[1]+v[2]+v[3];pool.push({t:`四個閥門加起來是 ${s}。`,ok:x=>x[0]+x[1]+x[2]+x[3]===s});}
    /* 國小一定剛好有一句直接說出數字，其他要推 */
    try{const u=deduce(all,pool,4,4,r);if(lv>1||u.filter(p=>/開到/.test(p.t)).length===1)use=u;}catch(e){if(k>60)throw e;}}
   P.push({max:M,ans:v,clues:shuf(use,r).map(p=>({t:[p.t]})),hint:k=>`${VALVES[k][0]}要開到 ${v[k]}。`});}
  /* 導航：每個人只看得到一部分的星星。國中以上會混進雜訊，出現在兩份星圖上的才是真的 */
  {const S=STARS[r()*STARS.length|0],ans=S.s.split(' ').sort(),g=[[],[],[],[]],free=shuf([...'ABCDEF'].flatMap(c=>[1,2,3,4,5].map(n=>c+n)).filter(s=>!ans.includes(s)),r),o=shuf([0,1,2,3],r);
   if(lv===1)shuf(ans,r).forEach((s,i)=>g[i%4].push(s));
   else{const pr=shuf([[0,1],[2,3],[0,3],[1,2],[0,2],[1,3]],r);shuf(ans,r).forEach((s,i)=>pr[i%6].forEach(k=>g[k].push(s)));for(let i=0;i<(lv===2?4:8);i++)g[i%4].push(free[i]);}
   P.push({star:S,ans,noise:lv>1,clues:o.map(k=>({grid:g[k].sort(),t:[lv===1?'這是星座的一部分，其他部分在別的星圖上。':'有些亮點是雜訊。同時出現在兩張星圖上的，才是真的星星。']})),hint:k=>`${ans[(k*2+1)%ans.length]} 和 ${ans[(k*2+2)%ans.length]} 有星星。`});}
  /* 逃生：啟動順序 */
  {const n=lv===1?5:6,ans=shuf([...Array(n).keys()],r),pos=i=>ans.indexOf(i),all=perms(n),N=i=>`「${STEPS[i][0]}」`,pool=[];
   for(let a=0;a<n;a++){const p=pos(a);if(lv<3||p===0)pool.push({t:`第 ${p+1} 個啟動${N(a)}。`,ok:x=>x[p]===a});if(p>0&&p<n-1)pool.push({t:`${N(a)}不是第一個，也不是最後一個。`,ok:x=>x[0]!==a&&x[n-1]!==a});
    for(let b=0;b<n;b++)if(a!==b){const q=pos(b);if(p<q)pool.push({t:`${N(a)}要比${N(b)}早啟動。`,ok:x=>x.indexOf(a)<x.indexOf(b)});if(q===p+1)pool.push({t:`${N(a)}啟動之後，馬上換${N(b)}。`,ok:x=>x.indexOf(b)===x.indexOf(a)+1});
     if(lv>1&&a<b&&Math.abs(p-q)>1)pool.push({t:`${N(a)}和${N(b)}中間隔了 ${Math.abs(p-q)-1} 個。`,ok:x=>Math.abs(x.indexOf(a)-x.indexOf(b))===Math.abs(p-q)});}}
   const use=deduce(all,pool,4,lv===1?5:8,r);P.push({n,ans,clues:split4(shuf(use,r)).map(l=>({t:l.map(p=>p.t)})),hint:k=>`第 ${k+1} 個啟動「${STEPS[ans[k]][0]}」。`});}
  /* 線索放在哪裡：電力艙和氧氣艙各有兩份藏在櫃子裡 */
  P.forEach((p,k)=>{p.lock=k<2?shuf([0,1,2,3],r).slice(0,2):[];p.own=r()*4|0;});return P;}
/* 檢查答案，回傳錯了幾個 */
const BLANK=[[-1,-1,-1,-1],[0,0,0,0],[],[]];
function wrongs(k,p,v){if(k===2)return v.filter(s=>!p.ans.includes(s)).length+p.ans.filter(s=>!v.includes(s)).length;return p.ans.filter((a,i)=>a!==v[i]).length;}
