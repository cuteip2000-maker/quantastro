/* 選單、儀器面板，還有氣象站、透地雷達、製氧和自動駕駛。
   平常畫面上只留「選單」和「儀器」兩顆按鈕，用到的東西才打開。 */
const LAB={tool:null,t:0};
const JOBS=[['相機','cam',()=>act('KeyE')],['拍照','pic',()=>act('KeyP')],['空拍機','fly',()=>act('KeyF')],['雷射','las',()=>act('KeyL')],['鑽孔','dri',()=>act('KeyX')],['自動駕駛','nav',()=>navAsk()],['氣象站','met',()=>tool('met')],['透地雷達','rad',()=>tool('rad')],['製造氧氣','oxy',()=>tool('oxy')]];
const AIRJOB={pic:1,fly:1};

/* ---------- 面板開關 ---------- */
function menu(on){$('#menu').hidden=!on;$('#mB').setAttribute('aria-expanded',on);if(on){inst(false);btns();}}
function inst(on){$('#inst').hidden=!on;$('#iB').setAttribute('aria-expanded',on);if(on){menu(false);instUI();}}
function shut(){let a=false;for(const[k,f]of[['#menu',menu],['#inst',inst]])if(!$(k).hidden){f(false);a=true;}return a;}
function instUI(){const b=$('#inst').children;JOBS.forEach(([n,k],i)=>{b[i].disabled=DR.on?!AIRJOB[k]:!!SCI.drill&&k!=='dri';b[i].setAttribute('aria-pressed',k==='cam'?camOn():k==='nav'?NAV.on:k==='dri'?!!SCI.drill:k===LAB.tool);b[i].firstChild.data=k==='fly'&&DR.on?(DR.back?'繼續飛':'叫回空拍機'):k==='dri'&&SCI.drill?'收手臂':n;});}
function job(i){const j=JOBS[i],b=$('#inst').children[i];if(!j||b.disabled)return;inst(false);j[2]();}
function logOpen(on){$('#lgD').hidden=!on;$('#lgB').setAttribute('aria-expanded',on);if(on)tool(null);}
/* 左邊一次只開一個儀器 */
const TNAME={met:'氣象站',rad:'透地雷達（模擬圖）',oxy:'製造氧氣'};
function tool(k){if(k&&k===LAB.tool)k=null;if(LAB.tool==='oxy'&&k!=='oxy')oxyStop();LAB.tool=k;$('#tool').hidden=!k;for(const n in TNAME)$('#t-'+n).hidden=n!==k;if(!k)return;$('#tN').textContent=TNAME[k];logOpen(false);if(k==='rad')radDraw();if(k==='oxy')oxyUI();LAB.t=0;labHud();}
/* 正在自動做的事，畫面下方留一條，隨時可以停 */
function nowUI(){const n=$('#now'),t=SCI.drill?'手臂鑽岩石中':NAV.on?`自動駕駛：${NAV.name}　${navLeft()}`:'';n.hidden=!t;if(t){n.firstChild.textContent=t;$('#nX').textContent=SCI.drill?'收手臂':'停止';}}
function labInit(){const p=$('#inst');JOBS.forEach(([n],i)=>{const b=el('button','',n);b.type='button';b.id='j'+i;if(!touch)b.append(el('kbd','',i+1));p.append(b);tap('#j'+i,()=>job(i));});if(!touch)$('#iB').append(' ',el('kbd','','I'));
  tap('#mB',()=>menu($('#menu').hidden));tap('#iB',()=>inst($('#inst').hidden));tap('#lgB',()=>logOpen($('#lgD').hidden));tap('#tX',()=>tool(null));tap('#nX',()=>SCI.drill?drillStop():navStop('自動駕駛停止'));tap('#cX',()=>act('KeyE'));tap('#oB',()=>OX.on?oxyStop():oxyGo());
  const c=new T.CircleGeometry(.17,14);c.rotateX(-Math.PI/2);NAV.dots=new T.InstancedMesh(c,new T.MeshBasicMaterial({color:'#a9dcf2',transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}),40);NAV.dots.count=0;NAV.dots.frustumCulled=false;SC.add(NAV.dots);
  $('#bgW').onclick=e=>{if(!NAV.ask||e.target.closest('button'))return;const r=$('#bgC').getBoundingClientRect(),q=v=>v*2*G.half-G.half;navGo(q((e.clientX-r.left)/r.width),q((e.clientY-r.top)/r.height),'你選的地方');};}
function labReset(){navStop();if(OX.on)oxyStop();tool(null);shut();RAD.n=RAD.d=0;RAD.at=null;if(RAD.x)RAD.x.clearRect(0,0,RAD.W,RAD.H);nowUI();}
function labStep(dt){if(LAB.tool==='rad'&&!DR.on)radStep();if(OX.on)oxyStep(dt);}
function labHud(){nowUI();if(!$('#inst').hidden)instUI();document.body.classList.toggle('flip',!DR.on&&R.v.length()<1.5&&_v.set(0,1,0).applyQuaternion(R.q).y<.5);if((LAB.t-=.1)>0)return;LAB.t=1;if(LAB.tool==='met')metUI();}

/* ---------- 氣象站 ----------
   氣壓用高度算：零海拔 610 帕，每升高 11 公里變成約三分之一。傑澤羅算出來是七百多帕，和毅力號量到的 632～804 帕相符。
   hi、lo 是一天的最高和最低氣溫（攝氏）。 */
const MET={jezero:{hi:-22,lo:-83,w:5,s:'最高和最低溫是毅力號 2021 年 4 月量到的。'},gale:{hi:-6,lo:-79,w:5,s:'最高和最低溫是好奇號 2012 到 2015 年的平均。'},victoria:{hi:-10,lo:-85,w:4},nili:{hi:-15,lo:-85,w:8},coprates:{hi:-12,lo:-85,w:7},pavonis:{hi:-25,lo:-95,w:6}};
const pres=y=>610*Math.exp(-(y+G.base)/11000);
function metNow(){const m=MET[S.id],k=sv.t?.62:.96,y=R.p.y;return{t:m.lo+(m.hi-m.lo)*k+.5*Math.sin(time*.21),p:pres(y),w:Math.max(.5,m.w*(1+.45*Math.sin(time*.37)+.3*Math.sin(time*1.13+2)))};}
function metUI(){const m=MET[S.id],n=metNow(),rho=n.p/(189*(n.t+273)),f=n.w*Math.sqrt(rho/1.2);$('#mT').textContent=Math.round(n.t)+'°C';$('#mP').textContent=Math.round(n.p)+' 帕';$('#mW').textContent=n.w.toFixed(1)+' 公尺/秒';
  $('#mI').textContent=`一天裡最高約 ${m.hi}°C，最低約 ${m.lo}°C。氣壓只有地球海邊的 ${(n.p/1013.25).toFixed(1)}%，所以這陣風吹在身上，只像地球每秒 ${f.toFixed(1)} 公尺的微風。`;$('#mS').textContent=(m.s||'這裡沒有氣象站量過，氣溫是推測的。')+'現在的數字是模擬的。';}

/* ---------- 透地雷達 ----------
   照毅力號的 RIMFAX：車子往前開，每隔一小段往地下打一次無線電波。遊戲開得快，改成每 0.5 公尺一次（真實車速時 0.1 公尺）。
   岩層是照高度和傾斜算出來的，同一個地方每次看都一樣。dip 是岩層往東、往南的傾斜，f 是疏密，r 是埋著的石頭多少。 */
const RAD={W:200,H:120,D:15,n:0,d:0,at:null,x:null,cv:null};
const BEDS={jezero:{dip:[.16,.07],f:1.5,r:.35,t:'毅力號真的在這裡看到斜斜的岩層，最深看到 15 公尺，科學家還在研究那是熔岩還是湖裡的泥沙。'},gale:{dip:[.02,-.03],f:2.2,r:.12,t:'一層一層平平的岩層。好奇號沒有這種雷達，這是照山坡上露出的地層推測的。'},victoria:{dip:[.05,.02],f:1.7,r:.1,x:.35,t:'斜斜交錯的是古代沙丘的紋路，和崖壁上看到的一樣。這是推測的。'},nili:{dip:[.02,.02],f:.7,r:.4,sand:1,t:'開上深色的沙丘，會看到很多斜線，那是沙子一次次滑下來堆成的。這是推測的。'},coprates:{dip:[-.22,.12],f:1.3,r:.4,t:'峽谷山脊裡的岩層。這裡還沒有雷達探過，是推測的。'},pavonis:{dip:[-.03,.05],f:.55,r:.45,t:'一層層厚厚的熔岩，代表火山噴發了很多次。這是推測的。'}};
const n1=(v,s)=>{const i=Math.floor(v),f=v-i,u=f*f*(3-2*f);return lerp(hash(i,s,71),hash(i+1,s,71),u);};
function radCol(x,z){const b=BEDS[S.id],e=demH(x,z),O=[],sand=b.sand&&albedo(x,z)<.35,H=RAD.H,w=1.2*Math.sin(x*.021+z*.013)+.5*Math.sin(z*.05-x*.03),near=[];const gx=Math.floor(x/7),gz=Math.floor(z/7);
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(hash(gx+i,gz+j,31)<b.r){const X=(gx+i+hash(gx+i,gz+j,32))*7-x,Z=(gz+j+hash(gx+i,gz+j,33))*7-z;near.push(Math.hypot(1.2+hash(gx+i,gz+j,34)*8,Math.hypot(X,Z)*1.25));}
  for(let k=0;k<H;k++){const d=k/H*RAD.D;let s=e-d-b.dip[0]*x-b.dip[1]*z+w;if(b.x&&n1(s*.25,9)>.5)s-=b.x*(x+z*.4);if(sand&&d<9)s=e-d+.5*x+.18*z;let v=(n1(s*b.f*(sand&&d<9?1.6:1)*2.4,3)-.5)*2.6*smooth(.25,.75,n1(s*b.f*.5,4));
    for(const q of near){const u=(d-q)*2.6;v+=Math.exp(-u*u)*Math.cos(u*3.2)*.9;}
    v=v*Math.exp(-d/9)*1.25+(Math.random()-.5)*.16;if(d<.7)v=.9*Math.cos(d*13);O.push(v);}return O;}
function radStep(){const a=RAD.at,st=real?.1:.5,p=R.p;if(!a){RAD.at={x:p.x,z:p.z};return;}let l=Math.hypot(p.x-a.x,p.z-a.z);if(l>25){RAD.at=null;return;}let i=0;while(l>=st&&i++<8){a.x+=(p.x-a.x)*st/l;a.z+=(p.z-a.z)*st/l;l-=st;radPut(a.x,a.z);RAD.d+=st;}if(i)radDraw();}
function radPut(x,z){const{W,H}=RAD;if(!RAD.cv){RAD.cv=document.createElement('canvas');RAD.cv.width=W;RAD.cv.height=H;RAD.x=RAD.cv.getContext('2d',{willReadFrequently:true});}const c=RAD.x,im=c.createImageData(1,H),v=radCol(x,z);for(let k=0;k<H;k++){const t=cl(.5+v[k]*.5,0,1),q=k*4;im.data[q]=28+t*222;im.data[q+1]=16+t*t*205;im.data[q+2]=14+t*t*t*170;im.data[q+3]=255;}
  if(RAD.n<W)c.putImageData(im,RAD.n++,0);else{c.globalCompositeOperation='copy';c.drawImage(RAD.cv,-1,0);c.globalCompositeOperation='source-over';c.putImageData(im,W-1,0);}}
function radDraw(){const c=$('#rC'),x=c.getContext('2d'),w=c.width,h=c.height,L=84;x.fillStyle='#1c100d';x.fillRect(0,0,w,h);if(RAD.n)x.drawImage(RAD.cv,L,0,w-L,h);x.font='700 24px "Barlow Condensed","Noto Sans TC",sans-serif';x.fillStyle='#fff6ec';x.textAlign='right';x.textBaseline='middle';for(const d of[0,5,10,15]){const y=cl(d/RAD.D*h,14,h-14);x.fillText(d?d+' 公尺':'地面',L-6,y);}
  $('#rI').textContent=RAD.n<6?'往前開，地底的樣子就會一條一條畫出來。':`已經掃了 ${RAD.d<10?RAD.d.toFixed(1):Math.round(RAD.d)} 公尺。${BEDS[S.id].t}`;}

/* ---------- 製造氧氣 ----------
   照毅力號的 MOXIE：把二氧化碳加熱到 800 度，用電拆出氧氣，一次大約一小時，最多每小時 12 公克。遊戲把一小時縮成 12 秒。 */
const OX={on:false,t:0,g:0,m:[]};
const oxyRate=()=>cl(10*pres(R.p.y)/700,3,12);
function oxyGo(){if(R.v.length()>.4){pop('先把車停下來，再製造氧氣');return;}OX.on=true;OX.t=OX.g=0;oxyUI();}
function oxyStop(){if(!OX.on)return;OX.on=false;oxyUI();}
function oxyStep(dt){if(R.v.length()>1.2){oxyStop();pop('車子動了，製氧先停下來');return;}OX.t+=dt;if(OX.t>4)OX.g=oxyRate()*Math.min(1,(OX.t-4)/12);oxyDraw();if(OX.t>=16){OX.on=false;sv.o2=(sv.o2||0)+OX.g;sv.o2n=(sv.o2n||0)+1;save();beep();oxyUI();}}
function oxyUI(){$('#oB').textContent=OX.on?'停止':OX.g?'再做一次':'開始';$('#oI').textContent=OX.on?'火星空氣有 95% 是二氧化碳。機器把它加熱到 800 度，再用電把氧拆下來。':OX.g&&OX.t>=16?`一小時做出 ${OX.g.toFixed(1)} 公克，大約夠一個人呼吸 ${Math.round(OX.g/.54)} 分鐘。你一共做了 ${(sv.o2||0).toFixed(0)} 公克，真的毅力號做了 16 次，一共 122 公克。`:'把火星的空氣變成可以呼吸的氧氣。毅力號真的做過這個實驗，空氣越稀薄的地方做得越少。';oxyDraw();}
function oxyDraw(){const c=$('#oC'),x=c.getContext('2d'),w=c.width,h=c.height,t=OX.t,hot=OX.on?smooth(0,4,t):0,work=OX.on&&t>4;x.fillStyle='#1c100d';x.fillRect(0,0,w,h);const B=[220,34,130,h-68];
  x.font='700 25px "Noto Sans TC",sans-serif';x.textAlign='center';x.textBaseline='middle';const mol=(X,Y,a)=>{for(const[dx,k]of a){x.beginPath();x.arc(X+dx,Y,k==='C'?11:13,0,7);x.fillStyle=k==='C'?'#6d625c':k==='o'?'#e2694c':'#a9dcf2';x.fill();}};
  if(OX.on)for(let i=0;i<4;i++){const p=(time*.32+i/4)%1;mol(20+p*200,58+i*(h-116)/3,[[-20,'o'],[0,'C'],[20,'o']]);}
  if(work)for(let i=0;i<3;i++){const p=(time*.3+i/3)%1;mol(360+p*220,28+i*17,[[-10,'O'],[10,'O']]);mol(360+p*220,h-62+i*17,[[-9,'C'],[11,'o']]);}
  x.fillStyle=`rgb(${70+hot*175},${52+hot*70},${44+hot*4})`;x.beginPath();x.roundRect?x.roundRect(...B,14):x.rect(...B);x.fill();x.fillStyle='#fff6ec';x.fillText(OX.on?Math.round(-20+hot*820)+'°C':'製氧機',B[0]+B[2]/2,h/2);
  if(!OX.on){x.fillText('二氧化碳',110,h/2);x.fillStyle='#a9dcf2';x.fillText('氧氣',470,64);x.fillStyle='#fff6ec';x.fillText('一氧化碳',470,h-64);}else if(work){x.font='700 32px "Barlow Condensed","Noto Sans TC",sans-serif';x.fillStyle='#a9dcf2';x.fillText(OX.g.toFixed(1)+' 公克',490,h/2+2);}}

/* ---------- 自動駕駛 ----------
   和真的火星車一樣分兩步：先在地圖上找一條不太陡的路，再邊開邊看前面的石頭閃過去。 */
const NAV={on:false,ask:false,P:[],i:0,name:'',grid:null,rev:0,slow:0,fail:0,dots:null,t:0,hold:false};
function navAsk(){if(NAV.on){navStop('自動駕駛停止');return;}if(SCI.drill||SCI.zap)return;NAV.ask=true;bigMap(true);}
function navGrid(){if(NAV.grid&&NAV.grid.id===S.id)return NAV.grid;const N=Math.min(256,Math.floor(2*G.half/8)),c=2*G.half/N,s=new Float32Array(N*N),y=new Float32Array(N*N),n=V3();for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++){const x=(i+.5)*c-G.half,z=(j+.5)*c-G.half,e=Math.min(i,j,N-1-i,N-1-j)*c<60;landN(x,z,n,3,demH);let t=Math.hypot(n.x,n.z)/n.y;landN(x+c*.4,z+c*.4,n,3,demH);t=Math.max(t,Math.hypot(n.x,n.z)/n.y);s[k]=e?9:t;y[k]=demH(x,z);}return NAV.grid={id:S.id,N,c,s,y};}
/* A* 找路：越陡越不想走，超過大約 30 度就不走；直直往下的坡可以陡一點，慢慢開 */
function navPath(X,Z){const g=navGrid(),{N,c,s,y}=g,at=v=>cl(Math.floor((v+G.half)/c),0,N-1),a=at(R.p.z)*N+at(R.p.x),b=at(Z)*N+at(X),D=new Float32Array(N*N).fill(1e9),F=new Int32Array(N*N).fill(-1),done=new Uint8Array(N*N),bad=new Uint8Array(N*N),bi=b%N,bj=b/N|0,H=[],push=(f,k)=>{let i=H.length;H.push([f,k]);while(i){const p=i-1>>1;if(H[p][0]<=f)break;H[i]=H[p];i=p;}H[i]=[f,k];},popH=()=>{const r=H[0],l=H.pop();if(H.length){let i=0;for(;;){let q=2*i+1;if(q>=H.length)break;if(q+1<H.length&&H[q+1][0]<H[q][0])q++;if(H[q][0]>=l[0])break;H[i]=H[q];i=q;}H[i]=l;}return r;};
  D[a]=0;push(0,a);while(H.length){const k=popH()[1];if(done[k])continue;done[k]=1;if(k===b)break;const i=k%N,j=k/N|0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){if(!u&&!v)continue;const I=i+u,J=j+v;if(I<0||J<0||I>=N||J>=N)continue;const q=J*N+I;if(done[q])continue;const t=Math.max(s[q],s[k]<2?s[k]:0),dn=(y[k]-y[q])/(c*Math.hypot(u,v)),no=t>(dn>t*.6?1:.58),w=no?60:1+(t/.24)**2,d=D[k]+Math.hypot(u,v)*w;if(d<D[q]){D[q]=d;F[q]=k;bad[q]=no;push(d+Math.hypot(I-bi,J-bj),q);}}}
  let K=[];for(let k=b;k>=0;k=F[k])K.unshift(k);/* 前面太陡就停在它之前；一開始就站在陡坡上的那幾格不算 */let i0=0;while(i0<K.length&&i0<4&&(bad[K[i0]]||!i0))i0++;let cut=K.findIndex((k,i)=>i>=i0&&bad[k]);let part=cut>0;if(part)K=K.slice(0,cut);/* 不要停在會往下滑的陡坡上 */let e0=K.length;while(e0>1&&s[K[e0-1]]>.5)e0--;if(e0<K.length){if((K.length-e0)*c>20)part=true;else{const k=K[e0-1];X=(k%N+.5)*c-G.half;Z=((k/N|0)+.5)*c-G.half;}K=K.slice(0,e0);}
  let P=K.map(k=>[(k%N+.5)*c-G.half,((k/N|0)+.5)*c-G.half]);P[0]=[R.p.x,R.p.z];if(!part)P[P.length-1]=[X,Z];for(let n=0;n<4;n++)P=P.map((p,i)=>i&&i<P.length-1?[0,1].map(m=>(P[i-1][m]+p[m]*2+P[i+1][m])/4):p);return{P,part};}
function navGo(X,Z,name){NAV.ask=false;bigMap(false);if(DR.on)return;const B=G.half-70;X=cl(X,-B,B);Z=cl(Z,-B,B);const r=navPath(X,Z),e=r.P.at(-1);if(r.P.length<2||Math.hypot(e[0]-R.p.x,e[1]-R.p.z)<9){pop(r.part?'前面太陡，找不到可以開的路':'已經在這裡了');return;}
  Object.assign(NAV,{on:true,P:r.P,i:0,name,rev:0,slow:0,fail:0,hold:false,part:r.part,off:0});if(view===1&&!CAMS[SCI.cam].mast){view=0;camUI();}orb.y=orb.p=0;if(r.part)pop('那裡太陡，先開到最近的地方');nowUI();
  if(!sv.nav){sv.nav=1;save();card('自動駕駛','車子會自己找比較平的路，看到石頭就繞開。毅力號到現在走的路，超過九成是這樣自己開的。想自己開的話，隨時踩油門或轉彎就會換回來。',13);}}
function navStop(t){NAV.ask=false;if(!NAV.on)return;NAV.on=false;NAV.hold=true;NAV.dots.count=0;NAV.P=[];if(t)pop(t);nowUI();}
function navLeft(){let d=0;const P=NAV.P;for(let i=Math.max(NAV.i,1);i<P.length;i++)d+=i===NAV.i?Math.hypot(P[i][0]-R.p.x,P[i][1]-R.p.z):Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return d>=1000?(d/1000).toFixed(1)+' 公里':Math.round(d)+' 公尺';}
function navCtl(dt){const P=NAV.P,p=R.p,v=R.v.length(),h=rhd(),E=P.at(-1),end=Math.hypot(E[0]-p.x,E[1]-p.z);if(end<(real?2:6)){navStop(NAV.part?'再過去太陡了，先停在這裡':'到了！');return{br:1};}
  const la=7+v*.9;while(NAV.i<P.length-1&&Math.hypot(P[NAV.i][0]-p.x,P[NAV.i][1]-p.z)<la)NAV.i++;const t=P[NAV.i],e=mod2(Math.atan2(t[0]-p.x,-(t[1]-p.z))-h);
  if(!real){/* 卡住就倒車換個方向，試太多次就交還給人 */if(NAV.rev>0){NAV.rev-=dt;return{th:-.5,st:NAV.fail%2?.7:-.7};}NAV.slow=v<.5?NAV.slow+dt:0;if(NAV.slow>3){NAV.slow=0;NAV.rev=2.2;if(++NAV.fail>6){navStop('這裡過不去，換你來開');return{br:1};}}if(v>4)NAV.fail=Math.max(0,NAV.fail-dt*.1);}
  /* 每 0.12 秒看一次前面的石頭，挑一個最不會撞到又順路的方向 */
  if((NAV.t-=dt)<=0){NAV.t=.12;navDots();const L=[],n=2,i0=Math.floor(p.x/CS),j0=Math.floor(p.z/CS),m=Math.ceil(16/CS);for(let i=i0-m;i<=i0+m;i++)for(let j=j0-m;j<=j0+m;j++)for(const s of cell(i,j))if(s.r*s.f*.68>.2){const x=s.x-p.x,z=s.z-p.z,d=Math.hypot(x,z);if(d<16)L.push([mod2(Math.atan2(x,-z)-h),d,s.r]);}
    let best=1e9;for(let k=-6;k<=6;k++){const o=cl(e,-1.1,1.1)+k*.13;let c=Math.abs(k)*.13+Math.abs(o-(NAV.off||0))*.15;for(const[a,d,r]of L){const u=mod2(a-o),f=d*Math.cos(u),l=Math.abs(d*Math.sin(u));if(f>.6&&l<r+1.45)c+=(1.2-f/16)*(1-l/(r+1.45)*.5);}if(c<best){best=c;NAV.off=o;}}NAV.risk=best;}
  const o=NAV.off,A=Math.abs(e);_v.set(0,0,1).applyQuaternion(R.q);let w=11*(1-.62*Math.min(1,A))*(1-cl(-_v.y-.12,0,.4)*1.6)*(NAV.risk>.7?.6:1);_v.set(1,0,0).applyQuaternion(R.q);w*=1-cl(Math.abs(_v.y)-.15,0,.4)*1.4;/* 前面突然變陡就先慢下來 */{let q=0;for(let f=2;f<5+v*2;f+=3.5){const x=p.x+Math.sin(h)*f,z=p.z-Math.cos(h)*f;q=Math.max(q,(demH(x,z)-demH(x+Math.sin(h)*3.5,z-Math.cos(h)*3.5))/3.5);}w=Math.min(w,Math.max(2.2,11-cl(q-.15,0,.5)*24));}w=Math.min(w,2.5+end*.35);if(real)return{th:1,st:-cl(o*2.2,-1,1)};if(A>1.9&&v<1.2)return{th:0,st:-Math.sign(e)};return v>w+2?{br:1,st:-cl(o*2.2,-1,1)}:{th:cl(w/TOPG,.18,1),st:-cl(o*2.2,-1,1)};}
/* 地上的藍點：接下來要走的路 */
const _nm=new T.Matrix4(),_nq=new T.Quaternion(),_ns=V3(1,1,1),_nv=V3();
function navDots(){let n=0,i=NAV.i,x=R.p.x,z=R.p.z,go=3.2;const P=NAV.P;while(n<40&&i<P.length){const dx=P[i][0]-x,dz=P[i][1]-z,l=Math.hypot(dx,dz);if(l<go){go-=l;x=P[i][0];z=P[i][1];i++;continue;}x+=dx/l*go;z+=dz/l*go;go=1.6;landN(x,z,_nv,.3);_nq.setFromUnitVectors(_cy,_nv);_o.set(x,landH(x,z)+.04,z);NAV.dots.setMatrixAt(n++,_nm.compose(_o,_nq,_ns));}NAV.dots.count=n;NAV.dots.instanceMatrix.needsUpdate=true;}
/* 把路線畫在地圖上 */
function navLine(x,f,w){if(!NAV.on)return;x.beginPath();x.moveTo(...f(R.p.x,R.p.z));for(let i=NAV.i;i<NAV.P.length;i++)x.lineTo(...f(...NAV.P[i]));x.lineJoin='round';x.strokeStyle='#2b1712';x.lineWidth=w*2;x.stroke();x.strokeStyle='#a9dcf2';x.lineWidth=w;x.stroke();}
