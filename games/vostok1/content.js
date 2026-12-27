// Captions and sources. t: seconds after liftoff; chip: short name on the button row ('' = caption only); v: view; g: c spacecraft, p Gagarin
export const SUM='東方一號從升空到加加林落地共 106 分鐘。他成為第一個進入太空，也第一個繞地球一圈的人，那年 27 歲。';
export const EV=[
{t:-13.9,v:'tower',text:'1961 年 4 月 12 日，拜科努爾發射場。27 歲的尤里‧加加林坐在火箭頂端，無線電代號「雪松」。',hold:6},
{t:0,chip:'升空',v:'tower',text:'莫斯科時間早上 9 點 07 分，加加林喊出：「我們出發吧！」四支夾住火箭的鋼架向外倒開。',hold:16},
{t:26,v:'follow',text:'火箭慢慢轉向東北方。二十具主燃燒室同時噴火，把大約 280 公噸的火箭往上推。',hold:9},
{t:119,chip:'助推器脫落',v:'follow',text:'升空 119 秒，四具助推器燒完，同時向外翻落。'},
{t:156,chip:'整流罩分開',v:'follow',text:'保護太空船的整流罩分成兩半掉落。加加林第一次從小窗看見地球，他說：「我看見地球了，真美。」'},
{t:215,chip:'艙內',v:'cabin',text:'加加林不需要動手操作。沒有人知道人在失重時會不會慌亂，所以手動控制用密碼鎖住，密碼放在信封裡。',hold:14},
{t:300,chip:'第三節點火',v:'follow',text:'中央芯級關機，第三節接手。芯級比計畫多燒了約半秒，太空船因此飛得比預定高。'},
{t:686,chip:'進入軌道',v:'follow',text:'升空 11 分鐘多，太空船和第三節分開，用每小時 2 萬 8 千公里的速度繞地球。人類第一次進入軌道。',hold:15},
{t:760,chip:'失重',v:'cabin',text:'加加林說失重的感覺很好。寫字的鉛筆後來飄走了，他改用錄音機記錄。',hold:16},
{t:930,v:'board',text:'小窗外是地球的弧線和薄薄一層藍色大氣。加加林是第一個親眼看見它的人。',hold:12},
{t:1800,chip:'飛進黑夜',v:'board',text:'太空船在北太平洋上空飛進地球的影子，窗外只剩星空。',hold:12},
{t:2460,chip:'環球路線',v:'earth',text:'越過赤道，進入南太平洋。地面還在計算軌道，加加林問了幾次，都沒有得到確定的數字。',hold:12},
{t:3180,v:'earth',text:'通過南美洲最南端的麥哲倫海峽。莫斯科電台正在向全世界廣播這次飛行。',hold:10},
{t:3450,chip:'最高點',v:'follow',text:'到達軌道最高點，離地 327 公里，比計畫高了將近 100 公里。',hold:10},
{t:3735,chip:'日出',v:'board',text:'太陽從地平線升起，加加林結束三十多分鐘的黑夜。太空船開始尋找太陽，準備調整方向。',hold:12},
{t:4714.3,chip:'減速點火',v:'follow',text:'反推火箭在非洲西岸外點火 44 秒，讓太空船慢下來，掉回大氣層。沒有備用的反推火箭。',hold:14},
{t:4764,chip:'失控翻滾',v:'follow',text:'點火剛結束，太空船就開始翻滾，每秒約轉 30 度。設備艙應該在 10 秒後脫離，卻一直連著。',hold:16},
{t:4920,v:'board',text:'加加林看見非洲、地平線和天空輪流掃過窗口。他判斷還能平安回去，用無線電報告一切正常。',hold:12},
{t:5340,chip:'設備艙脫離',v:'follow',text:'過了約 10 分鐘，艙體開始受熱，設備艙才終於脫離。這時正飛近地中海。',hold:14},
{t:5604,chip:'衝進大氣層',v:'follow',text:'返回艙是一顆球，沒有翅膀也不能操縱，靠偏重的一邊自動轉到前面。外層防熱材料被燒掉，把熱帶走。',hold:14},
{t:5662,v:'cabin',text:'窗外一片通紅，艙壁噼啪作響。加加林承受約 8 到 10 倍體重，眼前一度變灰。',hold:14},
{at:'eject',d:0,chip:'彈射',v:'follow',g:'c',text:'離地 7 公里，艙蓋彈開。兩秒後，加加林連同座椅被射出返回艙，這是計畫中的步驟。',hold:4},
{at:'seat',d:1.5,v:'follow',g:'p',text:'座椅帶著他落下，再和他分開。蘇聯當時沒有公開他是跳傘降落，直到多年後才承認。',hold:14},
{at:'main',d:0,chip:'張傘',v:'follow',g:'p',text:'主降落傘打開。加加林認出下方的窩瓦河，他以前就在這一帶學跳傘。',hold:14},
{at:'main',d:84,v:'board',g:'p',text:'備用傘也跑出來張開了。頭盔的進氣閥又被衣服纏住，他花了幾分鐘才打開，能呼吸外面的空氣。',hold:12},
{at:'capL',d:-3,chip:'返回艙落地',v:'tower',g:'c',text:'空的返回艙先落地，在田裡砸出一個淺坑，又彈了一下。',hold:12},
{at:'land',d:-6,chip:'加加林落地',v:'tower',g:'p',text:'加加林落在薩拉托夫州斯梅洛夫卡村附近的犁過的田地，離返回艙約 1.5 公里。',hold:18},
{at:'land',d:25,v:'tower',g:'p',text:'第一個看見他的是農婦安娜和她的孫女莉塔。加加林走過去說，自己是蘇聯人，剛從太空回來，需要找電話打到莫斯科。',hold:30}];
// places on the map; t: shown from this moment
export const MARK=[['m1',45.92,63.342,'發射場'],['m2',51.27,46.01,'降落點',4600],['m3',54,159,'堪察加半島',760],['m4',-53.5,-70.9,'麥哲倫海峽',2400],['m5',-9.8,10.4,'減速點火',4600]];
const a=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
export const REAL=[
`時間、軌道高度和事件順序：${a('https://www.russianspaceweb.com/vostok1.html','RussianSpaceWeb 的東方一號專頁')}與${a('https://www.russianspaceweb.com/vostok1_landing.html','返航與降落')}（引用 2011 年解密的文件）、${a('https://en.wikipedia.org/wiki/Vostok_1','維基百科 Vostok 1')}、${a('https://ru.wikipedia.org/wiki/Восток-1','俄文版')}、${a('https://sma.nasa.gov/SignificantIncidents/assets/the-flight-of-vostok-1.pdf','NASA 安全辦公室整理的飛行經過')}。`,
`加加林的感受和艙內情形，根據他返航後的報告：${a('https://www.nkj.ru/open/34344/','《科學與生活》雜誌刊載的內容')}。`,
`轉播裡的故事：${a('https://russianspaceweb.com/vostok1_launch.html','發射前後的經過')}（艙門的三十顆螺絲、每分鐘 64 下的心跳）、${a('https://en.wikipedia.org/wiki/Ivan_Ivanovich_(Vostok_programme)','假人伊凡')}。`,
`火箭與太空船尺寸：${a('https://www.russianspaceweb.com/vostok_lv.html','東方號火箭')}、${a('https://en.wikipedia.org/wiki/Vostok-K','Vostok-K')}、${a('https://en.wikipedia.org/wiki/Vostok_(spacecraft)','東方號太空船')}。`,
'發射場和降落點的地面，是歐盟哥白尼計畫 Sentinel-2 衛星在 2024 年 4 月 12 日和 2023 年 4 月 17 日拍的照片。',
`發射台、火焰坑、鐵路和建築的位置：© ${a('https://www.openstreetmap.org/copyright','OpenStreetMap 貢獻者')}（ODbL）。`,
`加加林的臉：${a('https://commons.wikimedia.org/wiki/File:Yuri_Gagarin_(1961)_-_Restoration.jpg','Arto Jousi 1961 年拍的人像')}（維基共享資源，在芬蘭屬於公有領域），顏色是我們加的。`,
'地球與夜間燈光：NASA Blue Marble、Black Marble。銀河：NASA SVS Deep Star Maps。星星的位置、亮度和顏色來自星表。太陽位置依當天日期計算。'];
export const SIM=[
'飛行路線是重建的：用火箭的重量、推力和紀錄中的時間、高度、降落點反推，再算出中間每一刻。主要事件和紀錄對得上。',
'紀錄說彈射在 10 點 42 分，依減速點火時間往下算會落在 10 點 44 分左右。這裡採用計算結果，加加林落地時間則和紀錄同為 10 點 53 分。早期資料寫落地 10 點 55 分、全程 108 分鐘，2011 年公布的報告是 106 分鐘。',
'火箭、太空船、發射台和人物是照尺寸和照片做的 3D 模型，不是掃描。火箭的灰綠色、降落傘的橘白配色和艙內小零件，公開資料不完整，屬於推測。加加林的臉取自 1961 年的黑白人像照，五官起伏是從照片估算的，膚色和眼睛顏色是我們上的。眨眼、轉頭、說話等動作是模擬的，不是紀錄影像。',
'衛星照片是現代拍的，1961 年的道路、房屋和田地會不一樣。水岸線也受後來的水庫影響。',
'太空船在軌道上的轉動方向、翻滾軸和返回艙的擺動沒有詳細紀錄，按描述推算。「窗外」視角在繞行時會穩住畫面，方便觀看，真正的窗口會跟著艙體慢慢轉。',
'「地面鏡頭」和「跟隨」視角都是想像的攝影機，當時沒有這樣的畫面。雲的分布是隨機產生的。',
'實況轉播的主播若星和子航是虛構人物，圖片由 AI 產生，語音由 Fish Drama 3 合成（僅限非商業使用），沒有模仿真人。轉播會跳著看重點，部分時段放慢或加快。假人伊凡、拆螺絲、密碼和隱瞞跳傘的故事有資料可查，在輪胎旁邊上廁所是流傳的說法，其他閒聊只是玩笑。',
'引擎聲和配樂都是合成的，不是當天錄音。加加林的話是中文翻譯。'];
