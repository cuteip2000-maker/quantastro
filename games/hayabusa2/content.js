// The flight as a list of moments, and the notes behind the "sources" button. Times are UTC.
export const T0=Date.UTC(2014,11,3,4,22,4);
// seconds since liftoff, leap seconds included
export const at=s=>{const d=Date.parse(s.length<17?s+':00Z':s+'Z');return(d-T0)/1000+(d>=Date.UTC(2015,6,1)?1:0)+(d>=Date.UTC(2017,0,1)?1:0)};
export const K={seco2:6211,sep:6441,swing:at('2015-12-03T10:08:07'),app:at('2018-06-03T06:00'),arr:at('2018-06-27T00:35'),boxc:at('2018-07-20T08:00'),grav:at('2018-08-06T23:10'),rov:at('2018-09-21T04:06'),masc:at('2018-10-03T01:57:20'),tmb:at('2018-10-25T02:37'),con:at('2018-12-11T00:00'),td1:at('2019-02-21T22:29:10'),sci:at('2019-04-05T01:56'),dcam:at('2019-04-05T02:14'),boom:at('2019-04-05T02:36:10'),look:at('2019-04-25T02:50'),tma:at('2019-05-30T02:18'),td2:at('2019-07-11T01:06:18'),rov2:at('2019-10-02T15:57'),dep:at('2019-11-13T01:05')};
// places on Ryugu: latitude, east longitude
export const SITES={rov:[20,135],masc:[-22.2,317.3],td1:[4.30,206.47],sci:[7.9,301.3],td2:[9.98,300.60]};
export const DAWN=16500;
export const EVENTS=(D)=>[
 {t:0,chip:'升空',v:'stand',text:'升空。H-IIA 火箭 26 號機從種子島起飛，載著隼鳥 2 號往東飛過太平洋。'},
 {t:42,v:'follow',text:'火箭往東邊的太平洋轉彎，越飛越快。',o:{yaw:2.4,pitch:.05}},
 {t:107,v:'follow',text:'T+107 秒，兩具固體火箭燒完脫離。',o:{yaw:2.4,pitch:.1}},
 {t:251,v:'follow',text:'T+251 秒，整流罩拋開，隼鳥 2 號第一次露出。',o:{yaw:2.1,pitch:.15}},
 {t:404,v:'follow',text:'T+404 秒，第一節分離，第二節接手點火。'},
 {t:680,chip:'進入地球軌道',v:'map',text:'T+680 秒，進入約 250 公里高的停泊軌道，先繞地球一圈多。'},
 {t:5966,chip:'離開地球',v:'follow',text:'第二節再次點火，把隼鳥 2 號推離地球。'},
 {t:K.sep,chip:'火箭分離',v:'follow',text:'發射後 1 小時 47 分，隼鳥 2 號離開火箭，開始自己的旅程。'},
 {t:at('2015-03-12T00:00'),chip:'離子引擎',v:'follow',text:'離子引擎啟動。推力小到只托得起半張 A4 紙，但可以連續推好幾個月。',o:{pitch:.25,z:11}},
 {t:K.swing-3000,v:'map',text:'2015 年 12 月 3 日，隼鳥 2 號回到地球旁邊，借地球的重力改變方向和速度。'},
 {t:K.swing,chip:'地球借力',v:'follow',text:'從夜晚的那一面掠過，離地面約 3,100 公里。軌道從此對準小行星龍宮。',e:1},
 {t:K.swing+2700,v:'follow',text:'45 分鐘後，隼鳥 2 號已經在 1 萬 6,000 公里外，地球慢慢變小。',e:1},
 {t:at('2016-11-24T00:00'),chip:'追趕龍宮',v:'map',text:'離子引擎連續推了約五個月，慢慢把軌道調成和龍宮一樣。'},
 {t:K.app,v:'map',m:'S',text:'2018 年 6 月 3 日，離子引擎關機，距離龍宮約 3,100 公里。'},
 {t:K.arr,chip:'抵達龍宮',v:'follow',text:'2018 年 6 月 27 日抵達龍宮上空 20 公里。原本以為是圓的，看到的卻像一顆陀螺。',o:{r:1,z:22}},
 {t:K.grav,chip:'下降到 851 公尺',v:'board',text:'下降到 851 公尺，用掉落的快慢量出龍宮的重力，只有地球的八萬分之一。'},
 {t:K.rov,chip:'放出跳跳機器人',v:'follow',g:'rov',text:'在 55 公尺高放出兩個 MINERVA-II1 小機器人。它們靠跳躍移動，是最早在小行星上移動的探測車。',o:{z:2.2,pitch:.5}},
 {t:K.rov+1500,v:'stand',g:'rov',text:'重力太小，輪子抓不住地面，所以用跳的。跳一次可以飄十幾分鐘。'},
 {t:K.masc,chip:'放出 MASCOT',v:'follow',g:'masc',text:'放出德國和法國合作的 MASCOT。它沒有太陽能板，靠電池工作了約 17 小時。',o:{z:2.6,pitch:.35}},
 {t:K.masc+345,v:'stand',g:'masc',text:'約 6 分鐘後碰到地面，彈跳了幾次才停下來。'},
 {t:K.tmb,chip:'放下標記球',v:'follow',g:'tmB',text:'地面到處是大石頭，找不到夠大的平地。先放一顆會反光的標記球，當作降落的路標。',o:{z:3,pitch:.3}},
 {t:K.con,chip:'躲到太陽後面',v:'map',m:'S',text:'太陽擋在中間，地球幾乎聯絡不上它，隼鳥 2 號先退到 110 公里外等待。'},
 {t:K.td1-600,chip:'第一次取樣',v:'follow',text:'降落區只有 6 公尺寬。隼鳥 2 號盯著標記球，自己決定怎麼下降。',o:{z:16,pitch:.25}},
 {t:K.td1-24,v:'follow',text:'每秒只下降 7 公分，取樣筒慢慢靠近地面。',o:{z:9.5,pitch:.10}},
 {t:K.td1,v:'follow',text:'碰到地面。取樣筒射出 5 公克的彈丸，打碎表面，碎片往上飛進筒裡。',o:{z:9.5,pitch:.10}},
 {t:K.td1+9,v:'board',text:'推進器立刻點火上升，碎石和灰塵被吹得到處飛。'},
 {t:K.sci,chip:'撞擊實驗',v:'follow',g:'sci',text:'放出撞擊裝置 SCI，裡面裝著炸藥和一塊銅板。40 分鐘後會自己引爆。',o:{z:5,pitch:.3}},
 {t:K.sci+100,v:'follow',text:'隼鳥 2 號趕快側移，躲到龍宮的另一邊，避免被碎片打到。',o:{z:30,pitch:.3}},
 {t:K.dcam,v:'follow',g:'dcam',text:'半路上放出小相機 DCAM3，讓它留下來看爆炸。',o:{z:2.4,pitch:.2}},
 {t:K.boom-6,v:'stand',g:'sci',text:'引爆。2 公斤的銅塊以每秒 2 公里撞進龍宮，噴出像簾子一樣的碎石。'},
 {t:K.look,chip:'找到人造撞擊坑',v:'stand',g:'crater',text:'回來找到了人造撞擊坑，直徑約 14.5 公尺，比預想的大很多。虛線圈起來的就是它。'},
 {t:K.tma,chip:'第二顆標記球',v:'follow',g:'tmA',text:'在撞擊坑旁邊放下第二顆標記球，準備拿地下噴出來的新鮮材料。',o:{z:3,pitch:.3}},
 {t:K.td2-600,chip:'第二次取樣',v:'follow',text:'第二次降落，目標離撞擊坑中心約 20 公尺。',o:{z:16,pitch:.25}},
 {t:K.td2-22,v:'stand',text:'最後幾公尺。這次的落點誤差只有 60 公分。'},
 {t:K.td2,v:'follow',text:'第二次取樣成功，這是人類第一次拿到小行星地下的樣本。',o:{z:9.5,pitch:.10}},
 {t:K.td2+9,v:'board',text:'帶著樣本離開地面。'},
 {t:K.rov2,chip:'最後一台機器人',v:'follow',g:'rov2',text:'在 1 公里高放出 MINERVA-II2。它的電腦故障，但在落地前繞著龍宮飛，幫忙測量重力。',o:{z:3.4,pitch:.12,yaw:4.2}},
 {t:K.dep,chip:'告別龍宮',v:'follow',text:'2019 年 11 月 13 日，待了一年四個月後離開龍宮，踏上回家的路。',o:{r:1,z:20}},
 {t:at('2020-06-01T00:00'),v:'map',text:'回程同樣靠離子引擎，一點一點修正到剛好擦過地球。'},
 {t:D.sep,chip:'放出返回艙',v:'follow',g:'cap',text:'2020 年 12 月 5 日，在離地球 22 萬公里處放出返回艙。隼鳥 2 號自己轉彎，不會落到地球上。',o:{z:9,pitch:.15}},
 {t:D.ei-1800,v:'map',g:'cap',text:'返回艙獨自掉向地球，目標是澳洲的伍美拉沙漠。'},
 {t:D.ei,chip:'重返大氣層',v:'follow',g:'cap',text:'以每秒約 12 公里衝進大氣層，外殼溫度約攝氏 3,000 度。',o:{z:9,pitch:.1}},
 {t:D.ei+42,v:'stand',g:'cap',text:'澳洲還是半夜，地面上的人看到一顆火球劃過天空。'},
 {t:D.chute,chip:'打開降落傘',v:'follow',g:'cap',text:'離地約 10 公里，隔熱罩脫離，打開降落傘，開始發出無線電訊號。',o:{z:13,pitch:.1}},
 {t:D.land-20,chip:'落地',v:'stand',g:'cap',text:'天還沒亮，返回艙落在伍美拉沙漠。'},
 {t:D.land+DAWN,chip:'天亮後回收',v:'follow',g:'cap',text:'直升機循著訊號，約兩小時後在紅土和灌木之間找到它，天亮後帶回去。裡面裝著約 5.4 公克的龍宮樣本。',o:{z:7,pitch:.42}}];
const A=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
export const REAL=[
`隼鳥 2 號、龍宮、地球和月球每天的位置，以及返回艙重返前的路線，來自 ${A('https://ssd.jpl.nasa.gov/horizons/','JPL Horizons')}。離子引擎什麼時候推、推多大，是從這些速度資料反推的。`,
`龍宮的外形是 JAXA 的${A('https://data.darts.isas.jaxa.jp/pub/hayabusa2/paper/Watanabe_2019/','實測形狀模型')}（約 158 萬個測點，Watanabe 等人，2019）。表面明暗用隼鳥 2 號拍的${A('https://data.darts.isas.jaxa.jp/pub/hayabusa2/map_product/','全球底圖')}，近處的碎石質感取自離地 42 公尺拍的照片。`,
`人造撞擊坑周圍是撞擊後量到的${A('https://data.darts.isas.jaxa.jp/pub/hayabusa2/paper/Arakawa_2020/','地形高度圖')}（Arakawa 等人，2020），用周圍的大石頭對準位置。坑的直徑和深度跟論文一致。`,
`升空各階段的時間取自 ${A('https://global.jaxa.jp/press/2014/12/20141203_h2af26.html','JAXA 新聞稿')}。抵達、下降、放出機器人、兩次取樣、撞擊實驗和離開的時間取自 JAXA 和任務團隊的論文。`,
`太空船、取樣筒、返回艙、小機器人的外形，照 ${A('https://www.hayabusa2.jaxa.jp/en/galleries/','JAXA 的實物照片和設計圖')}重新製作。落地現場的紅土、灌木和白色降落傘，參考 2020 年 12 月 6 日的回收照片。`,
'種子島發射場用 Copernicus Sentinel-2 衛星影像、© OpenStreetMap 貢獻者的地圖資料和 SRTM 高程。發射台、避雷塔和火箭塗裝對照 H-IIA 23、26、29 號機的發射照片重建，尺寸由照片量出，山丘高度是估計值。地球和月球是 NASA 的影像。星空是真實星表的位置和亮度。'];
export const SIM=[
'JAXA 沒有公布連續的升空數據，火箭的高度和速度是用已知時間點推算的，和實際飛行會有些出入。',
'在龍宮附近的下降和上升路線，依公布的時間和高度重建。撞擊實驗時側移躲避的路線是示意。',
'兩個跳跳機器人的落點和每次跳躍、MASCOT 的彈跳、標記球的滾動，都是依公開描述模擬的，不是實際軌跡。',
'地形模型的細節大約到 1 公尺多。更小的石頭和凹凸是另外加上去的，只有大石頭在真實位置。龍宮其實很黑，只反射約 5% 的陽光，畫面有調亮。',
'離子引擎和推進器的光、火箭的煙、撞擊噴出的碎石、取樣時的碎片、重返時的火球都是模擬，為了看得清楚有加亮。',
'返回艙的落地點是大約位置，附近的灌木和地面起伏是示意。降落傘的大小和落下時間是估計的。',
'太空船的姿態依任務階段推算。火箭是依公開尺寸搭建的簡化模型。',
'音效是合成的，太空中其實聽不到聲音。',
 '實況轉播的主播若星和子航是虛構人物，圖片由 AI 產生，語音由 Fish Drama 3 合成（僅限非商業使用），沒有模仿真人。台詞是為這個模擬寫的，任務內容依 JAXA 的資料和新聞報導查證，其他閒聊只是玩笑。轉播時會跳著看重點，也會調整時間快慢。'];
