// names, sizes (km), IAU poles and rotation, GM (km^3/s^2); words shown on the page
const PP=[132.993,-6.163];
export const BODIES={
 sun:{name:'太陽',r:696000,color:'#ffe9b8',gm:132712440018},
 mercury:{name:'水星',r:2439.7,color:'#a59c92',pole:[281.01,61.41],W:[329.55,6.1385025]},
 venus:{name:'金星',r:6051.8,color:'#e6c48c',pole:[272.76,67.16],W:[160.2,-1.4813688],tex:'venus'},
 earth:{name:'地球',r:6378.137,rp:6356.752,color:'#7db4e6',W:[190.147,360.9856235],tex:'earth',gm:398600.4,air:['#5ea2ff',26]},
 moon:{name:'月球',r:1737.4,color:'#b9b6b0',of:'earth',pole:[266.86,65.64]},
 mars:{name:'火星',r:3396.2,rp:3376.2,color:'#d9805a',pole:[317.681,52.887],W:[176.63,350.89198226],tex:'mars'},
 jupiter:{name:'木星',r:71492,rp:66854,color:'#e3b083',pole:[268.057,64.495],W:[284.95,870.536],tex:'jupiter',gm:126686534},
 io:{name:'木衛一 Io',r:1821.6,color:'#eed36c',of:'jupiter',pole:[268.05,64.5],tex:'io'},
 europa:{name:'木衛二 Europa',r:1560.8,color:'#d8cdb8',of:'jupiter',pole:[268.08,64.51],tex:'europa',tint:'#f4e8d6'},
 ganymede:{name:'木衛三 Ganymede',r:2631.2,color:'#a99f91',of:'jupiter',pole:[268.2,64.57],tex:'ganymede',tint:'#d8cbb8'},
 callisto:{name:'木衛四 Callisto',r:2410.3,color:'#8d8378',of:'jupiter',pole:[268.72,64.83],tex:'callisto',tint:'#a89a88'},
 saturn:{name:'土星',r:60268,rp:54364,color:'#ead39a',pole:[40.589,83.537],W:[38.9,810.7939024],gm:37931207},
 uranus:{name:'天王星',r:25559,rp:24973,color:'#aee3e6',pole:[257.311,-15.175],W:[203.81,-501.1600928],gm:5793951},
 neptune:{name:'海王星',r:24764,rp:24341,color:'#7ba2ec',pole:[299.36,43.46],W:[253.18,536.3128492],gm:6835100},
 pluto:{name:'冥王星',r:1188.3,color:'#d8b896',pole:PP,W:[302.695,56.3625225],tex:'pluto.webp',gm:975.5,air:['#7fb0ff',48],haze:1},
 charon:{name:'冥衛一 Charon',r:606,color:'#b3aca6',of:'pluto',pole:PP,tex:'charon.webp'},
 styx:{name:'冥衛五 Styx',r:8,rp:4.5,rb:4,color:'#c9c6c2',of:'pluto',pole:PP,tex:'charon.webp'},
 nix:{name:'冥衛二 Nix',r:24.2,rp:15.7,rb:16.9,color:'#cfc6c0',of:'pluto',pole:PP,tex:'charon.webp'},
 kerberos:{name:'冥衛四 Kerberos',r:9.5,rp:4.5,rb:5,color:'#c4c1bd',of:'pluto',pole:PP,tex:'charon.webp'},
 hydra:{name:'冥衛三 Hydra',r:26,rp:14.7,rb:18.3,color:'#d6d6d4',of:'pluto',pole:PP,tex:'charon.webp'},
 arrokoth:{name:'天涯海角',r:17.9,color:'#c9744e',pole:[319.368582,-25.5875063],W:[71.9541475,559.393617318826],mesh:1}};
const D=86400,H=3600;
export const PLACES={jupiter:34944220,pluto:299177312,arrokoth:408623606,end:408623606+30*D};
const P=PLACES;
export const EVENTS=[
 {at:0,chip:'升空',view:'follow',text:'升空。新視野號只有 478 公斤，卻用上擎天神五號最強的配置：5 具固體火箭，加上第三節。'},
 {at:94,text:'T+94 秒，5 具固體火箭燒完，主引擎 RD-180 繼續推。'},
 {at:105,text:'T+105 秒，固體火箭開始脫離，先 2 具，再 3 具。'},
 {at:203,text:'T+203 秒，整流罩拋開，金色的新視野號露出來。'},
 {at:273,text:'T+273 秒，第一節分離，半人馬座上面級接手。'},
 {at:608,chip:'進入地球軌道',view:'follow',text:'T+10 分鐘，進入停泊軌道，滑行到非洲上空等待出發位置。'},
 {at:1820,chip:'離開地球',view:'follow',text:'半人馬座第二次點火，連燒 9 分鐘，把新視野號推離地球軌道。'},
 {at:2400,text:'半人馬座分離，第三節 STAR 48B 準備點火。'},
 {at:2432,text:'第三節點火約 88 秒。之後它比當時任何太空船離開地球都快。'},
 {at:2690,chip:'太空船分離',view:'follow',text:'T+45 分鐘，新視野號獨自飛行。相對地球的速度約每秒 16 公里。'},
 {at:8.938*H,chip:'越過月球軌道',view:'planet',tgt:'earth',text:'升空不到 9 小時就越過月球軌道的距離。當年阿波羅要飛 3 天。'},
 {at:'2006-06-13T04:05:00Z',text:'2006 年 6 月 13 日，順路從約 10 萬公里外拍了小行星 132524 APL，拿它練習追蹤。'},
 {at:['jupiter',P.jupiter],chip:'木星最近點',view:'planet',tgt:'jupiter',text:'木星最近點，距離木星中心 {d} 公里。借木星的引力加速，到冥王星少飛 3 年。'},
 {at:'2007-02-28T11:04:00Z',chip:'木衛一火山',view:'probe',tgt:'io',fov:.16,text:'木衛一北邊的特瓦史塔火山正在噴發，噴流高約 330 公里。'},
 {at:'2007-06-28T00:00:00Z',chip:'開始休眠',view:'over',text:'2007 年 6 月，第一次進入休眠。往後 7 年多，它大約三分之二的時間都在睡。'},
 {at:'2008-06-08T00:00:00Z',text:'2008 年 6 月 8 日，越過土星軌道。'},
 {at:'2011-03-18T00:00:00Z',text:'2011 年 3 月 18 日，越過天王星軌道。'},
 {at:'2014-08-25T00:00:00Z',text:'2014 年 8 月 25 日，越過海王星軌道，正好是航海家二號飛掠海王星滿 25 年。'},
 {at:'2014-12-06T20:00:00Z',chip:'醒來',view:'follow',text:'2014 年 12 月 6 日，最後一次從休眠醒來，準備拜訪冥王星。'},
 {at:'2015-07-04T17:54:00Z',chip:'電腦當機',view:'probe',tgt:'pluto',text:'飛掠前 10 天，主電腦過載，太空船改用備用電腦並失聯約 81 分鐘。團隊在 3 天內救了回來。'},
 {at:'2015-07-13T20:00:00Z',chip:'冥王星的心',view:'probe',tgt:'pluto',text:'飛掠前約 16 小時。左右不對稱的心形冰原，是人類第一次看清楚冥王星的樣子。'},
 {at:['nix',P.pluto-37*60],text:'飛掠冥衛二，距離中心 {d} 公里。'},
 {at:['pluto',P.pluto],chip:'冥王星最近點',view:'follow',text:'冥王星最近點，距離中心 {d} 公里。飛了 9 年半，只比預定時間早 1 分多鐘。'},
 {at:['charon',P.pluto+14*60],chip:'冥衛一',view:'probe',tgt:'charon',text:'飛掠冥衛一，距離中心 {d} 公里。它的北極有一片暗紅色。'},
 {at:P.pluto+3.5*H,chip:'藍色薄霧',view:'probe',tgt:'pluto',text:'飛過之後回頭看，陽光從背後照亮冥王星的大氣，薄霧是藍色的。'},
 {at:'2015-07-15T00:52:37Z',text:'地球收到平安訊號。飛掠時它忙著拍照，沒有對地球說話，這通電話又走了 4 個半小時。'},
 {at:'2016-10-25T21:48:00Z',chip:'資料傳完',view:'over',text:'2016 年 10 月 25 日，冥王星的資料終於傳完，前後花了 15 個月。'},
 {at:['arrokoth',P.arrokoth],chip:'天涯海角最近點',view:'probe',tgt:'arrokoth',lead:.12,text:'2019 年元旦，飛掠天涯海角，距離 {d} 公里。這是人類近看過最遠的天體。'}];


export const PHOTOS=[
 {t:[-1e9,75],img:'ph_launch.webp',alt:'擎天神五號 AV-010 載著新視野號立在 41 號發射台的實拍照片',cap:'2006 年 1 月，發射台上的新視野號實拍，NASA/KSC'},
 {t:[2700,5*D],img:'ph_craft.webp',alt:'新視野號在無塵室裡的實拍照片',cap:'升空前的新視野號實拍，NASA'},
 {b:'jupiter',img:'ph_jupiter.webp',alt:'新視野號拍的木星和木衛一',cap:'新視野號拍的木星與木衛一，NASA/JHUAPL/SwRI'},
 {b:'io',img:'ph_io.webp',alt:'新視野號拍的木衛一與特瓦史塔火山噴流',cap:'新視野號拍的木衛一火山噴流，NASA/JHUAPL/SwRI'},
 {b:'pluto',w:[-3*H,1.2*H],img:'ph_mountains.webp',alt:'新視野號拍的冥王星山脈與冰原',cap:'最近點後 15 分鐘拍的冰山與薄霧，NASA/JHUAPL/SwRI'},
 {b:'pluto',w:[1.2*H,40*D],img:'ph_haze.webp',alt:'新視野號拍的冥王星藍色薄霧',cap:'新視野號回頭拍的藍色薄霧，NASA/JHUAPL/SwRI'},
 {b:'pluto',w:[-40*D,0],img:'ph_pluto.webp',alt:'新視野號拍的冥王星全貌，接近真實顏色',cap:'新視野號拍的冥王星，接近真實顏色，NASA/JHUAPL/SwRI'},
 {b:'charon',img:'ph_charon.webp',alt:'新視野號拍的冥衛一，顏色經過加強',cap:'新視野號拍的冥衛一，顏色經過加強，NASA/JHUAPL/SwRI'},
 {b:'arrokoth',img:'ph_arrokoth.webp',alt:'新視野號拍的天涯海角',cap:'新視野號拍的天涯海角，NASA/JHUAPL/SwRI'}];
export const REAL=[
 '從升空後 50 分鐘到 2019 年 1 月底，太空船位置來自新視野號任務的還原軌道檔（NASA/JPL NAIF 的 SPICE 資料），行星位置來自 JPL DE440s。算出的最近距離：冥王星 13,674 公里、天涯海角 3,537 公里。',
 '冥王星前後 30 小時、天涯海角前後 14 小時，太空船的轉向用的是它自己傳回的姿態紀錄。',
 '冥王星和冥衛一的表面，是新視野號拍照拼成的全球地圖，冥王星的顏色調成接近肉眼看到的樣子。冥王星的五顆衛星位置來自任務的衛星軌道解。',
 '天涯海角的形狀，是任務團隊用照片解出的 3D 模型，表面貼的是飛掠時拍的最清晰照片。',
 '新視野號是 NASA 公開的 3D 模型，放大到真實尺寸，天線直徑 2.1 公尺。',
 '擎天神五號的外皮、標誌和臍帶塔，取自 NASA 甘迺迪太空中心拍攝的同一枚火箭 AV-010。發射場地面是美國地質調查局的航照圖。',
 '木星和它的衛星、地球、金星、火星的表面是 NASA 影像。星星來自依巴谷星表，銀河是 NASA 的星圖。'];
export const SIM=[
 '升空到第 50 分鐘的飛行路徑是模型，依新聞資料袋的時刻表計算，再接上真實軌道。真實飛行的細部姿態沒有公開。',
 '從第 1 節到太空船分離的火箭內部、第三節和半人馬座外觀，依公開尺寸製作，細節簡化。',
 '發射場的建築依航照圖和照片重建，背面與內部是推測。',
 '火焰、煙和聲音都是模擬。太空裡聽不到聲音，配樂是原創。',
 '除了兩次飛掠，太空船的天線一律對著地球。真實飛行中它常以自轉保持穩定，休眠時也是。',
 '冥王星南半球在飛掠時是永夜，沒有照片，用周圍的顏色補上。冥衛一和天涯海角的背面也一樣。',
 '四顆小衛星只有大小是真的，形狀和表面是簡化的。木衛一的噴流高度依照片，形狀是示意。',
 '俯瞰視角的古柏帶小點是示意，用來表示這一帶的位置。行星大小預設放大，可以在設定裡關掉。',
 '太陽在冥王星只有地球上的千分之一亮，畫面已經調亮，就像相機拉長曝光。',
 '冥衛一的紅色北極依照片上色，顏色加強過。',
 '實況轉播的主播若星和子航是虛構人物，圖片由 AI 產生，語音由 Fish Drama 3 合成（僅限非商業使用），沒有模仿真人。台詞是為這個模擬寫的，內容依 NASA、約翰霍普金斯大學應用物理實驗室的資料和新聞報導查證。',
 '轉播最後一段的 2026 年底距離，是依目前航向和速度估算的，畫面沿用 2019 年的位置。'];
