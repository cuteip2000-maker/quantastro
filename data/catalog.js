/* ==========================================================
   Quantastro 內容清單：想在首頁新增內容，只要改這個檔案
   詳細說明請看 README.md

   每一筆用 { } 包起來，結尾加逗號。可用的 type：
     world     互動世界（像好奇島這種大型作品）
     game      單獨的互動遊戲
     video     影片（填 youtube，放 YouTube 影片 ID）
     resource  教學資源（學習單、簡報、PDF）
     product   我設計的產品

   範例（刪掉開頭的 // 再改內容就能使用）：
   // { type:'video', title:'影片名稱', desc:'一句話介紹', youtube:'dQw4w9WgXcQ', topic:'天文', date:'2026-12-01' },
   // { type:'resource', title:'學習單名稱', desc:'一句話介紹', url:'resources/worksheet.pdf', topic:'數學', date:'2026-12-01' },
   // { type:'product', title:'產品名稱', desc:'一句話介紹', url:'https://example.com', image:'images/product.jpg', date:'2026-12-01' },
   // { type:'game', title:'遊戲名稱', desc:'一句話介紹', url:'games/my-game.html', topic:'物理', date:'2026-12-01' },

   同一系列的影片加上 series:'系列名稱'，例如 series:'科學家故事'，影片區會自動出現系列分類
   想放到首頁最上方的大卡片，加上 featured:true
   ========================================================== */
window.SITE_ITEMS = [
  {
    type: 'world',
    title: '星星糖好奇島',
    desc: '一座可以旋轉的小島，八個地區加上國中數學島、國小資優數學島和國小資優自然島，藏著 157 個科學與數學遊戲。從火箭碼頭出發，一路玩到無人機基地、數學迷宮花園和物理實驗室。',
    url: 'island/',
    image: 'images/island.jpg', // 白天全島縮圖，用 node ../island-thumb.js 重拍
    topic: '科學探索',
    featured: true,
    date: '2026-11-23'
  },

  /* ↓ 新內容加在這一行下面 ↓ */
  { type:'video', title:'《星曆》第 2 集：午時三刻', desc:'「明日午時三刻，若天不黑，就斬了你。」只剩一個晚上，林以辰和司天台女官沈知微翻遍三百年的日食紀錄，發現同樣的日食每隔 18 年又 11 天會再來一次（沙羅週期）；日偏食時，樹葉縫隙落在地上的光斑還會變成月牙形。原創 AI 短劇，朝代和人物都是虛構的，3 分 36 秒。看完可以到好奇島玩「月相的成因」，找出日食和月食。', youtube:'QQsXvjZgMUg', series:'AI 短劇《星曆》', topic:'天文', isNew:true, date:'2026-12-10' },
  { type:'resource', series:'科學新聞星星站', title:'科學新聞星星站：2026/12/9 這一週', desc:'國中生讀得懂的本週天文新聞：羅馬望遠鏡第一批照片、天問二號採樣、歐羅巴快船借地球加速、Terra 衛星退休。附引用、先備與延伸知識，答題拿星星。', url:'games/sci-news-2026-12-09.html', image:'images/sci-news-2026-12-09.jpg', topic:'天文', date:'2026-12-09', featured:true, isNew:true },
  { type:'video', title:'《星曆》第 1 集：日食之約', desc:'天文老師林以辰在日全食直播中穿越到一千年前的司天台，算錯明天的日食就要被斬！跟著故事認識怎麼安全看太陽、什麼是鑽石環、月亮為什麼走得時快時慢。原創 AI 短劇，朝代和人物都是虛構的，4 分 59 秒。看完可以到好奇島玩「月相的成因」，找出日食和月食。', youtube:'KhSMscgGYrs', series:'AI 短劇《星曆》', topic:'天文', date:'2026-12-09' },
  { type:'video', title:'打雷時，雷聲為什麼比閃電慢？', desc:'驚蟄（約 3 月 5、6 日）的春雷響了！閃電和雷聲其實同時發生，只是光一秒鐘約跑 30 萬公里，聲音只跑約 340 公尺；看到閃電就開始數秒，秒數除以 3 約是雷離你幾公里，最後再學打雷時怎麼保護自己（依中央氣象署宣導）。蠟筆科普，2 分 34 秒。看完可以到好奇島「尖端放電實驗室」看電怎麼從尖端衝出去，再到「資優自然5 聲音與振動」玩玩聲音怎麼傳過來。', youtube:'u1Fr1-Kyx6E', series:'蠟筆科普', topic:'物理', date:'2026-12-08' },
  { type:'video', title:'為什麼過年的日期每年都不一樣？', desc:'農曆的月份跟著月亮走，十二個月約 354 天，比一年少約 11 天，所以春節每年提早；存夠了就加一個閏月，再靠節氣（中氣）和冬至把月份對齊季節，春節因此總落在國曆約 1 月 21 日到 2 月 20 日之間（以台灣為準）。剪紙科普，2 分 30 秒。看完可以到好奇島「月相的成因」玩，轉轉看月亮的圓缺。', youtube:'MDXlWwmQw4U', series:'剪紙科普', topic:'天文', date:'2026-12-07' },
  { type:'video', title:'冬天地球離太陽最近？', desc:'每年 1 月初（約 3 日前後，會差一兩天）地球經過近日點，北半球卻是冬天；地球軌道幾乎是正圓，最近和最遠只差約 3%，真正造成四季的是傾斜約 23.4 度的地軸（以北半球為準）。黑板粉筆科普，1 分 55 秒。看完可以到好奇島「四季的祕密」玩。', youtube:'WHuI1HWF40E', series:'黑板科普', topic:'天文', date:'2026-12-07' },
  { type:'video', title:'新年第一場流星雨：象限儀座', desc:'每年 1 月 3、4 日前後的象限儀座流星雨，名字來自一個已經被取消的星座「牆象限儀座」；極大期只有幾小時，母體很可能是小行星 2003 EH1（以台灣觀看為準）。銅版畫科普，3 分 16 秒。看完可以到好奇島「觀星山丘」玩雙子座流星雨遊戲。', youtube:'Y1suurQdnRc', series:'銅版畫科普', topic:'天文', date:'2026-12-07' },
  { type:'video', title:'為什麼冬至白天最短？', desc:'冬至時地球反而比較靠近太陽，讓北半球變冷、白天變短的，是傾斜約 23.5 度的地軸：陽光斜射、白天變短（以北半球為準）。彩色鉛筆科普，2 分 15 秒。看完可以到好奇島「四季的祕密」玩。', youtube:'GpmrqUKXYQU', series:'彩鉛科普', topic:'天文', date:'2026-12-07' },
  { type:'video', title:'二十四節氣怎麼來的？', desc:'節氣不看月亮，而是跟著太陽走：地球繞太陽一圈，每 15 度一個節氣。用一幅水墨畫看完二十四節氣與四季的由來（以北半球為準）。3 分 04 秒。看完可以到好奇島「四季的祕密」玩地球繞太陽。', youtube:'jJoIGz-o3Es', series:'水墨科普', topic:'天文', date:'2026-12-06' },
  { type:'resource', title:'無人機足球學習單', desc:'搭配「無人機足球訓練場」遊戲：推力與重力、傾斜飛行、慣性煞車、比賽規則，共 16 題加反思，可直接列印。', url:'resources/drone-soccer-worksheet.html', topic:'物理', isNew:true, date:'2026-11-26' },
  { type:'resource', title:'無人機編程學習單', desc:'搭配「無人機程式飛行」遊戲：指令順序、迴圈與轉角、感測器規則，共 16 題加反思，可直接列印。', url:'resources/drone-coding-worksheet.html', topic:'程式設計', date:'2026-11-26' },
  { type:'video', title:'雙子座流星雨從哪裡來？', desc:'每年 12 月中的雙子座流星雨，來自一顆被太陽烤裂的小行星法厄同。白板科普，2 分 52 秒。看完可以到好奇島「觀星山丘」玩雙子座流星雨遊戲。', youtube:'pqIntbQ0-O4', series:'白板科普', topic:'天文', date:'2026-12-05' },
  { type:'video', title:'等不到的約定：哈雷彗星', desc:'哈雷算出一顆彗星每 76 年回來一次，預言它 1758 年再現。他沒能等到那一天，但彗星準時赴約。4 分 53 秒。', youtube:'2WljIF89jNs', series:'科學家故事', topic:'天文', date:'2026-11-25' },
  { type:'video', title:'一封改變命運的信：拉馬努金', desc:'沒受過正規數學訓練的印度青年拉馬努金，寫信給劍橋的哈代，信裡滿是驚人的公式，從此改變了他的一生。4 分 45 秒。', youtube:'IzS0fSMpmmE', series:'科學家故事', topic:'數學', date:'2026-11-25' },
  { type:'video', title:'影子量地球：埃拉托斯特尼', desc:'兩千多年前，埃拉托斯特尼比較兩座城市正午的影子，只差約 7 度，就算出了地球的周長。4 分 50 秒。', youtube:'-EscfnM_VFg', series:'科學家故事', topic:'地球科學', date:'2026-11-25' },
  { type:'video', title:'筆尖下的行星：海王星', desc:'勒維耶只靠紙筆計算天王星軌道的偏差，就預言了海王星的位置，望遠鏡一看果然在那裡。4 分 53 秒。', youtube:'C-RvpcTQZtI', series:'科學家故事', topic:'天文', date:'2026-11-25' },
  { type:'video', title:'發光的元素：居禮夫人', desc:'居禮夫人從成噸的礦石裡提煉出會發光的鐳，成為第一位兩度獲得諾貝爾獎的人。4 分 50 秒。', youtube:'Hzd2q2MzC20', series:'科學家故事', topic:'化學', date:'2026-11-25' },
  { type:'video', title:'化名的數學家：索菲・熱爾曼', desc:'女性不能進大學的年代，熱爾曼化名「勒布朗先生」自學數學，還在費馬最後定理留下重要成果。5 分 05 秒。', youtube:'mfH9f2pxfAI', series:'科學家故事', topic:'數學', date:'2026-11-25' },
  { type:'video', title:'巴塞爾問題：歐拉與 π 的驚喜', desc:'1＋¼＋⅑＋… 一直加下去會等於多少？歐拉算出答案竟然是 π²/6。4 分 55 秒。', youtube:'aAYRdRgP3FY', topic:'數學', date:'2026-11-25' },
  { type:'video', title:'星艦第 15 次試飛', desc:'老師當主播，34 秒快速看完星艦第 15 次試飛。', youtube:'9O79g_kDOUs', topic:'太空', date:'2026-11-25' },
  { type:'video', title:'宇宙的量尺：勒維特的故事', desc:'勒維特從造父變星的明暗變化裡，找到量測宇宙距離的方法。4 分 52 秒。', youtube:'4Z8ORDTJ9O0', series:'科學家故事', topic:'天文', date:'2026-11-24' },

];
