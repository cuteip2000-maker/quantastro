/* 主程式：畫面、操作、鏡頭、探勘點、地圖、聲音 */
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const KEY='mars-drive-v1';let sv={site:'jezero',t:0,q:1,snd:1,done:{}};try{Object.assign(sv,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
/* 星星：每探勘完一個點得一顆，記成 {level:{編號:1}}，編號＝地點順序×5＋第幾個點（給過就不要改，新地點加在最後面）。
   名稱以 -stars 結尾，網站版的 qa.js 會自動存進登入的人的存檔，換裝置也接得回來 */
const STAR='mars-drive-stars',stars=()=>{try{const v=JSON.parse(localStorage.getItem(STAR));return v&&v.level&&typeof v.level==='object'?v.level:{};}catch(e){return{};}};
for(const k in stars()){const s=SITES[Math.floor(k/5)],i=k%5;if(s&&s.pts[i]){const d=sv.done[s.id]=sv.done[s.id]||[];if(!d.includes(i))d.push(i);}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(sv));const L=stars();let up=0;SITES.forEach((s,n)=>(sv.done[s.id]||[]).forEach(i=>{if(!L[n*5+i]){L[n*5+i]=1;up=1;}}));if(up)localStorage.setItem(STAR,JSON.stringify({level:L}));}catch(e){}}
if(Object.keys(sv.done).length)save();
if(!SITES.find(s=>s.id===sv.site))sv.site='jezero';
let RN,SC,CAM,sun,hemi,SKYM,skySc,pm,env,TER,ROCK,DUST,TRK,R,DM,S,ready=false,play=false,grav=GM,view=0,dview=0,real=false,time=0,lastT=0,acc=0,auto=null,fpsN=0,fpsT=0,noAuto=false;
const key={},pad={x:0,y:0,on:false},btn={},orb={y:0,p:0,t:9};let thHold=0,airMax=0,popCd=0,flipT=0,cardT=0,mapCv=null,pts=[],camP=V3(),camL=V3(),camOK=false,yawS=0;
const touch=matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('touch');

/* ---------- 光線 ---------- */
const DAY={sun:[2.5,2.12,1.72],sky:[.5,.36,.25],hor:[.83,.6,.4],zen:[.46,.33,.23],glow:[.75,.62,.5],den:1/15000,ex:.86};
const SET={sun:[1.45,1.02,.72],sky:[.46,.42,.44],hor:[.5,.4,.34],zen:[.17,.16,.18],glow:[.45,.85,1.3],den:1/11000,ex:1.25};
function setLight(){const L=sv.t?SET:DAY,a=(sv.t?282:S.sun[0])*Math.PI/180,e=(sv.t?7:S.sun[1])*Math.PI/180;U.uSun.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
  for(const[k,u]of[['sun','uSunC'],['sky','uSky'],['hor','uHor'],['zen','uZen'],['glow','uGlow']])U[u].value.setRGB(...L[k]);U.uDen.value=L.den;RN.toneMappingExposure=L.ex;U.uLi.value=0;
  sun.color.setRGB(...L.sun);hemi.color.setRGB(...L.sky);hemi.groundColor.set(S.col[1]).multiplyScalar(sv.t?.3:.8);hemi.intensity=2.2;
  shadeTerrain();ROCK.reset();if(env)env.dispose();env=pm.fromScene(skySc,0,.1,100);SC.environment=env.texture;for(const k in mats)mats[k].envMapIntensity=.8;tintMap();}
function quality(){const hi=sv.q;RN.setPixelRatio(Math.min(devicePixelRatio||1,hi?1.75:1)*(hi?1:.8));RN.setSize(innerWidth,innerHeight,false);sun.shadow.mapSize.set(hi?2048:1024,hi?2048:1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}const N=hi?128:80;if(!TER||TER.N!==N){if(TER)TER.kill();TER=makeTerrain(SC,N);TER.N=N;}size();if(ROCK)ROCK.reset();}
function size(){const w=innerWidth,h=innerHeight;RN.setSize(w,h,false);CAM.aspect=w/h;CAM.fov=w<h?70:58;CAM.updateProjectionMatrix();if(DUST)DUST.m.uniforms.uH.value=h*RN.getPixelRatio()*.9;}

/* ---------- 選地點 ---------- */
let tok=0;
async function pick(id){const my=++tok;S=SITES.find(s=>s.id===id);sv.site=id;save();titleUI();ready=false;const L=$('#load'),bar=$('#load u');L.classList.remove('off');$('#again').hidden=true;$('#load b').textContent='正在讀取'+S.name+'的地形';bar.style.width='0';
  try{await loadSite(S,p=>{if(my===tok)bar.style.width=p*100+'%';});}catch(e){console.error(e);if(my===tok){$('#load b').textContent='地形沒有讀完，請檢查網路。';$('#again').hidden=false;}return;}
  if(my!==tok)return;G.sx=S.start[0]-G.half;G.sz=S.start[1]-G.half;pts=S.pts.map((p,i)=>({...p,i,X:p.x-G.half,Z:p.z-G.half}));for(const p of pts)p.Y=demH(p.X,p.Z);
  await nap();setLight();reset();bar.style.width='100%';L.classList.add('off');ready=true;$('#play').disabled=false;labels();}
function reset(x=G.sx,z=G.sz,h=S.start[2]*Math.PI/180){place(R,x,z,h);DUST.clear();TRK.clear();DR.on=DR.back=false;DR.sp=0;camOK=false;orb.y=orb.p=0;R.steer=0;yawS=h;document.body.classList.remove('air');btns();}
function titleUI(){const b=$('#sites');if(!b.children.length)for(const s of SITES){const e=el('button');e.type='button';e.dataset.id=s.id;const i=el('img');i.src=`thumb/${s.id}.jpg`;i.alt='';e.append(i,el('b','',s.name),el('span','',s.hook),el('em'));e.onclick=()=>pick(s.id);b.append(e);}
  for(const e of b.children){const s=SITES.find(q=>q.id===e.dataset.id),n=(sv.done[s.id]||[]).length;e.setAttribute('aria-pressed',s===S);e.querySelector('em').textContent=n?`已探勘 ${n}／${s.pts.length}`:'';}
  for(const e of $('#when').children)e.setAttribute('aria-pressed',+e.dataset.t===sv.t);$('#play').disabled=!ready;}

/* ---------- 介面 ---------- */
function btns(){$('#bG').textContent=grav===GM?'重力：火星':'重力：地球';$('#bV').textContent=real?'車速：真實':'車速：遊戲';$('#bT').textContent=sv.t?'日落':'下午';$('#bQ').textContent=sv.q?'高畫質':'順暢';$('#bS').textContent=sv.snd?'聲音：開':'聲音：關';$('#tF').textContent=DR.on?(DR.back?'返航中':'返航'):'空拍機';
  $('#keys').innerHTML=(DR.on?[['W','S','前進、後退'],['A','D','轉彎'],['Q','E','左右平移'],['空白鍵','Shift','上升、下降'],['C','往下看'],['F','飛回車上']]:[['W','S','油門、倒車'],['A','D','轉彎'],['空白鍵','煞車'],['F','放出空拍機'],['C','換鏡頭'],['R','扶正車子'],['V','車速'],['M','大地圖']]).map(r=>r.slice(0,-1).map(k=>`<kbd>${k}</kbd>`).join(' ')+' '+r.at(-1)).join('<br>');}
function logUI(){const d=sv.done[S.id]||[];$('#lgN').textContent=S.name;$('#lgC').textContent=`北緯 ${Math.abs(G.o.lat).toFixed(2)}°　東經 ${G.o.lon.toFixed(2)}°`.replace('北緯',G.o.lat<0?'南緯':'北緯');const o=$('#lgP');o.replaceChildren(...pts.map((p,i)=>{const l=el('li',(p.how==='fly'?'fly ':'')+(d.includes(i)?'ok':''));l.append(el('i'),el('b','',p.n),el('span'));l.firstChild.title=p.how==='fly'?'用空拍機':'開車';p.li=l.lastChild;return l;}));o.querySelectorAll('b').forEach(b=>b.style.fontWeight=700);}
function pop(t){const b=el('b','',t),p=$('#pop');while(p.children.length>1)p.firstChild.remove();p.append(b);setTimeout(()=>b.remove(),3000);}
function card(t,x,s=14){$('#card b').textContent=t;$('#card p').textContent=x;$('#card').hidden=false;cardT=s;}
function labels(){const b=$('#labels');b.replaceChildren(...pts.map(p=>{const e=el('div',p.how==='fly'?'fly':'');p.lb=e;e.append(el('b','',p.n),el('span'),el('i'));e.hidden=true;return e;}));}
const _p=V3();function putLabels(){const o=who(),d=sv.done[S.id]||[],w=innerWidth,h=innerHeight;for(const p of pts){const dist=Math.hypot(p.X-o.x,p.Z-o.z),t=dist>=1000?(dist/1000).toFixed(1)+' 公里':Math.round(dist)+' 公尺';if(p.li)p.li.textContent=d.includes(p.i)?'完成':t;
    _p.set(p.X,p.Y+(p.below?2:4),p.Z).project(CAM);const lx=(_p.x+1)/2*w,ly=(1-_p.y)/2*h,vis=play&&!d.includes(p.i)&&_p.z<1&&!(p.below&&!d.includes(p.i-1))&&!(lx<LG.r+50&&ly<LG.b+12)&&!(lx>w-LG.m-40&&ly<LG.t+12)&&Math.abs(_p.x)<1.05&&Math.abs(_p.y)<1.1;p.lb.hidden=!vis;if(!vis)continue;p.lb.children[1].textContent=t;p.lb.style.opacity=dist>1500?.65:1;p.lb.style.transform=`translate(${((_p.x+1)/2*w).toFixed(1)}px,${((1-_p.y)/2*h).toFixed(1)}px) translate(-50%,-100%)`;}}
const LG={r:0,b:0,m:0,t:0};function rects(){const a=$('#log').getBoundingClientRect(),b=$('#mapB').getBoundingClientRect();LG.r=a.right;LG.b=a.bottom;LG.m=innerWidth-b.left;LG.t=b.bottom;}
const who=()=>DR.on?DR.p:R.p;
function check(){const d=sv.done[S.id]=sv.done[S.id]||[];for(const p of pts){if(d.includes(p.i))continue;const o=p.how==='fly'?DR.p:R.p;if(p.how==='fly'&&!DR.on)continue;const r=Math.hypot(p.X-o.x,p.Z-o.z);if(p.below?r<60&&DR.p.y<yStart-p.below:r<(p.how==='fly'?45:24)){d.push(p.i);save();logUI();card(p.n,p.t,16);beep();if(d.length===pts.length)setTimeout(()=>pop('這個地點全部探勘完成！'),400);}
    else if(p.how==='fly'&&!p.hint&&Math.hypot(p.X-R.p.x,p.Z-R.p.z)<330&&!DR.on){p.hint=1;pop('前面這個點要用空拍機');}}}
let yStart=0;

/* ---------- 地圖 ---------- */
function tintMap(){const N=1100;mapCv=mapCv||document.createElement('canvas');mapCv.width=mapCv.height=N;const x=mapCv.getContext('2d',{willReadFrequently:true});x.drawImage(G.im,0,0,N,N);const d=x.getImageData(0,0,N,N),a=d.data,c=S.col.map(q=>[1,3,5].map(i=>parseInt(q.substr(i,2),16))),n=G.n;
  for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k+=4){const q=((j/N*n|0)*n+(i/N*n|0))*4,nx=G.dn[q]/127.5-1,nz=G.dn[q+1]/127.5-1,l=cl(1.02-nx*.75-nz*.5,.35,1.7),t=a[k]/255,A=t<.5?c[0]:c[1],B=t<.5?c[1]:c[2],f=t<.5?t*2:t*2-1;for(let m=0;m<3;m++)a[k+m]=(A[m]+(B[m]-A[m])*f)*l*1.12;}x.putImageData(d,0,0);}
function arrow(x,h,s,c){x.rotate(h);x.beginPath();x.moveTo(0,-s);x.lineTo(s*.72,s*.8);x.lineTo(0,s*.4);x.lineTo(-s*.72,s*.8);x.closePath();x.fillStyle=c;x.strokeStyle='#2b1712';x.lineWidth=3;x.stroke();x.fill();}
function hdg(){if(DR.on)return DR.yaw;_p.set(0,0,1).applyQuaternion(R.q);return Math.atan2(_p.x,-_p.z);}
function rhd(){_p.set(0,0,1).applyQuaternion(R.q);return Math.atan2(_p.x,-_p.z);}
function miniMap(){const c=$('#map'),x=c.getContext('2d'),W=320,o=who(),rg=Math.min(760,G.half*1.1),k=W/rg,u=v=>(v+G.half)/(2*G.half)*mapCv.width,s=rg/(2*G.half)*mapCv.width;x.setTransform(1,0,0,1,0,0);x.fillStyle='#5a3325';x.fillRect(0,0,W,W);x.drawImage(mapCv,u(o.x-rg/2),u(o.z-rg/2),s,s,0,0,W,W);const d=sv.done[S.id]||[];
  for(const p of pts){let X=(p.X-o.x)*k,Y=(p.Z-o.z)*k;const m=Math.max(Math.abs(X),Math.abs(Y))/(W/2-14);const off=m>1;if(off){X/=m;Y/=m;}if(d.includes(p.i)&&off)continue;x.setTransform(1,0,0,1,W/2+X,W/2+Y);if(p.how==='fly')x.rotate(.785);x.beginPath();p.how==='fly'?x.rect(-7,-7,14,14):x.arc(0,0,off?7:9,0,7);x.fillStyle=p.how==='fly'?'#a9dcf2':'#f3e3cf';x.globalAlpha=d.includes(p.i)?.5:1;x.strokeStyle='#2b1712';x.lineWidth=5;x.stroke();x.fill();x.globalAlpha=1;}
  if(DR.on){x.setTransform(1,0,0,1,W/2+cl((R.p.x-o.x)*k,-148,148),W/2+cl((R.p.z-o.z)*k,-148,148));arrow(x,rhd(),12,'#f3e3cf');}x.setTransform(1,0,0,1,W/2,W/2);arrow(x,hdg(),18,DR.on?'#a9dcf2':'#fff');}
function bigMap(on){$('#big').hidden=!on;if(!on){$('#c').focus();return;}for(const k in key)key[k]=0;$('#bgT').replaceChildren(S.name,el('span','','　'+S.en));const x=$('#bgC').getContext('2d'),N=1100,q=v=>(v+G.half)/(2*G.half);x.setTransform(1,0,0,1,0,0);x.drawImage(mapCv,0,0,N,N);
  const m=G.half>600?500:200,l=m/(2*G.half)*N;x.fillStyle='#fff6ec';x.fillRect(24,N-34,l,6);x.font='700 26px "Noto Sans TC",sans-serif';x.fillText(m+' 公尺',24,N-46);x.setTransform(1,0,0,1,q(R.p.x)*N,q(R.p.z)*N);arrow(x,rhd(),20,'#fff');if(DR.on){x.setTransform(1,0,0,1,q(DR.p.x)*N,q(DR.p.z)*N);arrow(x,DR.yaw,16,'#a9dcf2');}
  const d=sv.done[S.id]||[],B=$('#bgP');B.replaceChildren();const add=(X,Z,n,ok,fly,go)=>{const b=el('button',(fly?'fly ':'')+(ok?'ok':''));b.type='button';b.style.left=q(X)*100+'%';b.style.top=q(Z)*100+'%';b.append(el('i'),el('span','',n));if(go){b.append(el('u','','移到這裡'));b.onclick=()=>{bigMap(false);reset(X,Z,rhd());};}else b.disabled=true;B.append(b);};
  add(G.sx,G.sz,'出發點',0,0,!DR.on);for(const p of pts)add(p.X,p.Z,p.n,d.includes(p.i),p.how==='fly',d.includes(p.i)&&p.how==='car'&&!DR.on);
  const I=$('#bgI');I.textContent='圓點開車去，菱形用空拍機去。毅力號、機智號模型：NASA／JPL-Caltech，地形：NASA／JPL-Caltech／亞利桑那大學 HiRISE 和 USGS CTX，都是公開資料。車速和飛行高度是遊戲調過的，照片原本是黑白，小石頭和沙紋是補上去的。';$('#bgX').focus();}

/* ---------- 聲音 ---------- */
let AC=null,au={};
function audio(){if(AC){AC.resume&&AC.resume();return;}const X=window.AudioContext||window.webkitAudioContext;if(!X)return;try{AC=new X();}catch(e){return;}const m=AC.createGain();m.gain.value=sv.snd?.55:0;m.connect(AC.destination);au.m=m;
  const nb=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.03*w)/1.03;d[i]=b*2.6+w*.12;}
  const noise=(f,q,t)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const l=AC.createBiquadFilter();l.type=t;l.frequency.value=f;l.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(l).connect(g).connect(m);s.start();return{g:g.gain,f:l.frequency};};
  const osc=(t,f,lp)=>{const o=AC.createOscillator();o.type=t;o.frequency.value=f;const l=AC.createBiquadFilter();l.frequency.value=lp;const g=AC.createGain();g.gain.value=0;o.connect(l).connect(g).connect(m);o.start();return{g:g.gain,f:o.frequency};};
  au.wind=noise(240,.4,'lowpass');au.roll=noise(420,.7,'bandpass');au.mot=osc('sawtooth',60,320);au.mot2=osc('triangle',120,700);au.rot=osc('sawtooth',84,420);au.rot2=osc('square',42,240);}
const ramp=(p,v)=>p.setTargetAtTime(v,AC.currentTime,.08);
function sound(){if(!AC)return;const sp=R.v.length(),c=ctl.th,o=!play;ramp(au.wind.g,.12+.05*Math.sin(time*.4)+(DR.on?DR.v.length()*.004:0));ramp(au.roll.g,o||!R.on?0:cl(sp*.022,0,.4)*(DR.on?0:1));ramp(au.roll.f,250+sp*38);const mt=o||DR.on?0:.035+Math.abs(c)*.05;ramp(au.mot.g,mt);ramp(au.mot.f,48+sp*9+Math.abs(c)*14);ramp(au.mot2.g,mt*.6);ramp(au.mot2.f,110+sp*23);
  /* 機智號的旋翼聲大約 84 赫茲，是毅力號的麥克風真的錄到的 */
  const near=DR.on?.1*DR.sp:0;ramp(au.rot.g,near);ramp(au.rot.f,84*(.4+.6*DR.sp)*(1+DR.v.length()*.003));ramp(au.rot2.g,near*.4);ramp(au.rot2.f,42*(.4+.6*DR.sp));}
function beep(){if(!AC)return;[660,880].forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+i*.13;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(au.m);o.start(t);o.stop(t+.4);});}

/* ---------- 操作 ---------- */
const ctl={th:0,st:0,br:0,up:0,sd:0,fast:false,hold:true};
function readCtl(dt){const k=c=>key[c]?1:0,a=auto&&auto();if(a)return Object.assign(ctl,{th:0,st:0,br:0,up:0,sd:0,real},a);let th=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown'),st=k('KeyA')+k('ArrowLeft')-k('KeyD')-k('ArrowRight');if(pad.on){th=Math.abs(pad.y)<.18?0:-pad.y;st=Math.abs(pad.x)<.12?0:-pad.x*Math.abs(pad.x)**.4;}ctl.real=real;ctl.th=cl(th,-1,1);ctl.st=cl(st,-1,1);ctl.br=k('Space')||btn.tB?1:0;ctl.up=cl(k('Space')+(btn.tU?1:0)-k('ShiftLeft')-k('ShiftRight')-(btn.tD?1:0),-1,1);ctl.sd=k('KeyE')-k('KeyQ');}
function toggleDrone(){if(!play)return;if(!DR.on){DR.on=true;DR.back=false;DM.getWorldPosition(DR.p);DR.v.set(0,3.5,0);DR.yaw=rhd();DR.sp=0;DR.t=0;camOK=false;orb.y=orb.p=0;if(!sv.fly){sv.fly=1;save();card('空拍機起飛','這是 NASA 公開的「機智號」模型。火星空氣只有地球的百分之一，真的機智號重 1.8 公斤，旋翼每分鐘要轉 2400 圈以上才飛得起來。它在火星飛了 72 次，最高 24 公尺。',11);}}else DR.back=!DR.back;document.body.classList.toggle('air',DR.on);dview=0;btns();}
function dock(){DR.on=DR.back=false;DR.v.set(0,0,0);document.body.classList.remove('air');camOK=false;orb.y=orb.p=0;btns();}
function speed(){real=!real;btns();if(!real){pop('換回遊戲車速');return;}const d=sv.done[S.id]||[],n=pts.filter(p=>p.how!=='fly'&&!d.includes(p.i)).map(p=>[Math.hypot(p.X-R.p.x,p.Z-R.p.z),p.n]).sort((a,b)=>a[0]-b[0])[0],h=n&&n[0]/152;
  card('真實車速','毅力號最快每小時只走 152 公尺，比遊戲車速慢 400 倍。'+(n?`照這個速度直直開到「${n[1]}」，要 ${h<1?Math.max(1,Math.round(h*60))+' 分鐘':h.toFixed(1)+' 小時'}。`:'')+'按 V 或「車速」可以換回來。',14);}
function act(c){if(!play)return;if(c==='KeyF')toggleDrone();else if(c==='KeyC'){if(DR.on)dview=(dview+1)%2;else view=(view+1)%3;orb.y=orb.p=0;camOK=false;}else if(c==='KeyR'&&!DR.on)place(R,R.p.x,R.p.z,rhd());else if(c==='KeyM')bigMap($('#big').hidden);else if(c==='KeyG'){grav=grav===GM?GE:GM;pop(grav===GM?'火星重力：地球的 38%':'地球重力');btns();}else if(c==='KeyV')speed();else if(c==='KeyT'){sv.t=1-sv.t;save();setLight();btns();}}
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')&&!play)return;if(!$('#big').hidden){if(e.code==='Escape'||e.code==='KeyM'){bigMap(false);e.preventDefault();}return;}if(play&&/^(Arrow|Space|Key[WASDQE]|Shift)/.test(e.code)&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(!e.repeat&&!e.ctrlKey&&!e.metaKey)act(e.code);key[e.code]=1;});
addEventListener('keyup',e=>key[e.code]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0;if(play&&!touch)$('#focus').hidden=false;});addEventListener('focus',()=>$('#focus').hidden=true);
{const c=$('#c');let id=null,x=0,y=0;c.onpointerdown=e=>{c.focus();$('#focus').hidden=true;id=e.pointerId;x=e.clientX;y=e.clientY;try{c.setPointerCapture(id);}catch(q){}};c.onpointermove=e=>{if(e.pointerId!==id||!play)return;orb.y-=(e.clientX-x)*.006;orb.p=cl(orb.p+(e.clientY-y)*.005,-.9,1.1);orb.t=0;x=e.clientX;y=e.clientY;};c.onpointerup=c.onpointercancel=()=>id=null;
 const p=$('#pad'),n=$('#pad i');let pid=null;const mv=e=>{const r=p.getBoundingClientRect(),R0=r.width/2;let X=(e.clientX-r.left-R0)/(R0*.8),Y=(e.clientY-r.top-R0)/(R0*.8);const l=Math.hypot(X,Y);if(l>1){X/=l;Y/=l;}pad.x=X;pad.y=Y;n.style.transform=`translate(${X*38}px,${Y*38}px)`;};p.onpointerdown=e=>{pid=e.pointerId;p.setPointerCapture(pid);pad.on=true;mv(e);};p.onpointermove=e=>e.pointerId===pid&&mv(e);p.onpointerup=p.onpointercancel=()=>{pid=null;pad.on=false;pad.x=pad.y=0;n.style.transform='';};
 for(const k of['tU','tD','tB']){const b=$('#'+k);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);btn[k]=1;b.classList.add('dn');};b.onpointerup=b.onpointercancel=()=>{btn[k]=0;b.classList.remove('dn');};}
 /* 左手按著搖桿時，手機不會送出 click，所以觸控改看手指放開 */let tapT=-1e9;const on=(s,f)=>{const b=$(s),go=()=>{f();if(play&&$('#big').hidden)$('#c').focus();};b.onpointerup=e=>{if(e.pointerType!=='touch')return;const r=b.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom||b.disabled)return;tapT=performance.now();go();};b.onclick=()=>{if(performance.now()-tapT>500)go();};};$('#big').addEventListener('click',e=>{if(performance.now()-tapT<500){e.stopPropagation();e.preventDefault();}},true);on('#tF',()=>act('KeyF'));on('#tR',()=>act('KeyR'));on('#bG',()=>act('KeyG'));on('#bV',()=>act('KeyV'));on('#bT',()=>act('KeyT'));on('#bC',()=>act('KeyC'));on('#mapB',()=>bigMap(true));$('#bgX').onclick=()=>bigMap(false);on('#bQ',()=>{sv.q=1-sv.q;noAuto=true;save();quality();btns();});on('#bS',()=>{sv.snd=1-sv.snd;save();if(AC)au.m.gain.value=sv.snd?.55:0;btns();});on('#bX',quit);on('#play',start);on('#again',()=>pick(S.id));
 for(const b of $('#when').children)b.onclick=()=>{if(sv.t===+b.dataset.t)return;sv.t=+b.dataset.t;save();titleUI();if(ready)setLight();};
 $('#card').onclick=()=>$('#card').hidden=true;$('#card').style.pointerEvents='auto';addEventListener('resize',()=>RN&&size());document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume();lastT=0;});}
function start(){if(!ready)return;audio();play=true;yStart=demH(G.sx,G.sz);reset();$('#title').hidden=true;$('#hud').hidden=false;document.body.classList.remove('title');logUI();btns();$('#c').focus();card(S.name,'先開到圓形的點，菱形的點要放出空拍機才到得了。這裡重力只有地球的 38%，煞車和轉彎都會比較滑。',9);}
function quit(){play=false;DR.on=false;reset();$('#title').hidden=false;$('#hud').hidden=true;$('#card').hidden=true;document.body.classList.add('title');titleUI();}

/* ---------- 每一格 ---------- */
const stk={x:0,z:0,t:0};
function step(dt){time+=dt;readCtl(dt);popCd-=dt;
  if(!DR.on){const c=play?ctl:{th:0,st:0,br:1,hold:true},n=Math.max(1,Math.round(dt*120)),h=dt/n;let air=0;for(let i=0;i<n;i++){const a0=R.air;stepRover(R,c,grav,h);if(a0>0&&R.air===0)air=Math.max(air,a0);}
    if(air>1&&popCd<0&&play){popCd=5;pop(grav===GM?`騰空 ${air.toFixed(1)} 秒，在地球大約只有 ${(air*GM/GE).toFixed(1)} 秒`:`騰空 ${air.toFixed(1)} 秒`);}
    if(play&&R.edge&&popCd<0){popCd=5;pop('高解析度地形只到這裡，換個方向吧');}
    /* 踩著油門卻一直在原地：多半是掉進洞裡，告訴他怎麼出來 */if(!play||real||!c.th||Math.hypot(R.p.x-stk.x,R.p.z-stk.z)>9){stk.x=R.p.x;stk.z=R.p.z;stk.t=0;}else if((stk.t+=dt)>7){stk.t=-12;pop('爬不出來？打開大地圖，按「出發點」');}
    _p.set(0,1,0).applyQuaternion(R.q);flipT=_p.y<.35&&R.v.length()<1.5?flipT+dt:0;if(flipT>1.6){flipT=-4;pop(touch?'翻車了，按「扶正」':'翻車了，按 R 扶正');}}
  else{DR.t+=dt;const c={...ctl};thHold=Math.abs(c.th)>.8?thHold+dt:0;c.fast=thHold>2;c.st=-c.st;
    if(DR.back){const X=R.p.x-DR.p.x,Z=R.p.z-DR.p.z,d=Math.hypot(X,Z),a=Math.atan2(X,-Z);let e=mod2(a-DR.yaw);c.st=d>6?cl(e*2,-1.4,1.4):0;c.th=d>6?(Math.abs(e)<.7?cl(d/45,.12,1):0):0;c.sd=0;c.fast=d>150;const ty=(d>25?Math.max(R.p.y+18,landH(DR.p.x+DR.v.x*2,DR.p.z+DR.v.z*2)+16):R.p.y+(d<3?.5:5))-DR.p.y;c.up=cl(ty*.25,-1,1);if(d<6){DR.p.x+=X*dt*1.4;DR.p.z+=Z*dt*1.4;DR.v.x*=.9;DR.v.z*=.9;if(d<.6&&DR.p.y-R.p.y<1.1)return dock();}}
    DR.sp=Math.min(1,DR.sp+dt*.9);stepDrone(DR,c,dt);R.steer*=.95;stepRover(R,{th:0,st:0,br:1,hold:true},grav,Math.min(dt,1/90));if(DR.edge&&popCd<0){popCd=5;pop('高解析度地形只到這裡，換個方向吧');}if(DR.high&&popCd<0){popCd=6;pop('已經飛到最高了');}
    if(DR.h<3.5&&DR.sp>.5){const g=landH(DR.p.x,DR.p.z);for(let i=0;i<2;i++){const a=Math.random()*6.28,s=(3.5-DR.h)*1.3;DUST.add(DR.p.x+Math.cos(a)*.5,g+.08,DR.p.z+Math.sin(a)*.5,Math.cos(a)*s,.25,Math.sin(a)*s,.35,1.4,.16,0);}}}
  wheelsFx(dt);R.pose();const u=DM.userData;
  if(DR.on){DM.position.copy(DR.p);if(DM.parent!==SC)SC.add(DM);const f=V3(Math.sin(DR.yaw),0,-Math.cos(DR.yaw)),l=V3(-f.z,0,f.x),av=ctl.th*.6+DR.v.dot(f)*.022,as=DR.v.dot(l)*.03;DM.quaternion.setFromAxisAngle(V3(0,1,0),Math.PI-DR.yaw);u.b.rotation.x+=(cl(av*.5,-.4,.4)-u.b.rotation.x)*Math.min(1,dt*4);u.b.rotation.z+=(cl(as,-.4,.4)-u.b.rotation.z)*Math.min(1,dt*4);DM.position.y-=.1;}
  else{if(DM.parent!==R.body)R.body.add(DM);DM.position.set(.02,1.3,.24);DM.quaternion.identity();u.b.rotation.set(0,0,0);DR.sp=0;}
  const sp=DR.sp*46;u.rot[0].rotation.y+=sp*dt;u.rot[1].rotation.y-=sp*dt;u.disc.forEach(d=>d.visible=DR.sp>.4);
  DUST.step(dt,lit(R.p.x,R.p.z,R.p.y+.5));if(play)check();if(cardT>0&&(cardT-=dt)<=0)$('#card').hidden=true;}
const mod2=a=>Math.atan2(Math.sin(a),Math.cos(a));
function wheelsFx(dt){const sp=R.v.length();_p.set(1,0,0).applyQuaternion(R.q);const rx=_p.x,rz=_p.z;R.W.forEach((w,i)=>{if(i>3){if(w.on)TRK.put(i-4,w.gx,w.gz,rx,rz);else TRK.cut(i-4);}if(!w.on||!play)return;const q=(sp>1.2?sp*.055:0)+(w.slip?.5:0);if(Math.random()<q*dt*26){const s=.25+Math.min(.5,sp*.03);DUST.add(w.gx,w.gy+.12,w.gz,R.v.x*.28+(Math.random()-.5)*.9,.5+Math.random()*(.4+sp*.07),R.v.z*.28+(Math.random()-.5)*.9,s,1.6+Math.random()*1.5,.2,0);}
    if(sp>4&&Math.random()<sp*dt*1.1)DUST.add(w.gx,w.gy+.1,w.gz,R.v.x*.35+(Math.random()-.5)*1.4,1+Math.random()*sp*.13,R.v.z*.35+(Math.random()-.5)*1.4,.035,1.8,.8,grav);});
  if(R.imp>2.5&&popCd<4){for(let i=0;i<14;i++)DUST.add(R.p.x+(Math.random()-.5)*2,R.p.y-.4,R.p.z+(Math.random()-.5)*2,(Math.random()-.5)*4,Math.random()*1.4,(Math.random()-.5)*4,.6,2,.16,0);}}
const cw=V3(),cl2=V3(),qt=new T.Quaternion();
function camera(dt){orb.t+=dt;if(orb.t>2.5&&!DR.on&&R.v.length()>1.5&&view!==1){orb.y*=1-dt*1.6;orb.p*=1-dt*1.6;}CAM.up.set(0,1,0);let hide=false;
  if(!play){const a=time*.045+(S.start[2]+150)*Math.PI/180,p=innerWidth<innerHeight,r=p?9.4:7.8;cw.set(R.p.x+Math.sin(a)*r,0,R.p.z-Math.cos(a)*r);cw.y=Math.max(landH(cw.x,cw.z)+1.3,R.p.y+1.6);CAM.position.copy(cw);cl2.set(R.p.x,R.p.y-(p?1.2:.75),R.p.z);CAM.lookAt(cl2);camOK=false;}
  else if(DR.on){const y=DR.yaw+orb.y;if(dview===1){CAM.position.copy(DR.p);CAM.position.y+=.1;CAM.up.set(Math.sin(DR.yaw),0,-Math.cos(DR.yaw));CAM.lookAt(DR.p.x,DR.p.y-10,DR.p.z);hide=true;}
    else{const pt=.3+orb.p,d=4.6;yawS+=mod2(y-yawS)*Math.min(1,camOK?dt*5:1);cw.set(DR.p.x-Math.sin(yawS)*Math.cos(pt)*d,DR.p.y+.5+Math.sin(pt)*d,DR.p.z+Math.cos(yawS)*Math.cos(pt)*d);cw.y=Math.max(cw.y,landH(cw.x,cw.z)+.4);if(!camOK){camP.copy(cw);}camP.lerp(cw,Math.min(1,dt*9));CAM.position.copy(camP);cl2.set(DR.p.x+Math.sin(yawS)*7,DR.p.y+.4-Math.tan(pt)*5.2,DR.p.z-Math.cos(yawS)*7);CAM.lookAt(cl2);camOK=true;}}
  else if(view===1){CAM.position.set(-.55,1.98-Y0,.88).applyQuaternion(R.q).add(R.p);qt.setFromEuler(new T.Euler(.1+orb.p,Math.PI+orb.y,0,'YXZ'));qt.x*=1;CAM.quaternion.copy(R.q).multiply(new T.Quaternion().setFromAxisAngle(V3(0,1,0),Math.PI+orb.y)).multiply(new T.Quaternion().setFromAxisAngle(V3(1,0,0),-.14-orb.p));}
  else{const h=rhd(),d=(view===2?12:5.4)*(innerWidth<innerHeight?1.35:1),pt=(view===2?.34:.24)+orb.p*.9;yawS+=mod2(h+orb.y-yawS)*Math.min(1,camOK?dt*3.6:1);cw.set(R.p.x-Math.sin(yawS)*Math.cos(pt)*d,R.p.y+.9+Math.sin(pt)*d,R.p.z+Math.cos(yawS)*Math.cos(pt)*d);/* 下坡時鏡頭順著坡往下 */_p.set(0,0,1).applyQuaternion(R.q);cw.y-=cl(_p.y,-.6,.6)*d*.55*Math.cos(orb.y);let g=-1e9;for(const f of[1,.6])g=Math.max(g,landH(lerp(R.p.x,cw.x,f),lerp(R.p.z,cw.z,f))+.55-(1-f)*.6);cw.y=Math.max(cw.y,g);
    if(!camOK)camP.copy(cw);camP.x+=(cw.x-camP.x)*Math.min(1,dt*12);camP.z+=(cw.z-camP.z)*Math.min(1,dt*12);camP.y+=(cw.y-camP.y)*Math.min(1,dt*7);camOK=true;CAM.position.copy(camP);cl2.set(R.p.x+Math.sin(yawS)*2.4,R.p.y+.7+cl(_p.y,-.6,.6)*2.2*Math.cos(orb.y),R.p.z-Math.cos(yawS)*2.4);CAM.lookAt(cl2);}
  R.mast.visible=!(play&&!DR.on&&view===1);DM.visible=!hide;CAM.near=play&&!DR.on&&view===1?.12:.25;CAM.far=26000;CAM.updateProjectionMatrix();CAM.updateMatrixWorld();}
function draw(){const o=play?who():R.p,L=lit(R.p.x,R.p.z,R.p.y+.6);const near=DR.on&&DR.p.distanceTo(R.p)>20,ty=near?landH(DR.p.x,DR.p.z):o.y;const tx=near?DR.p.x:R.p.x,tz=near?DR.p.z:R.p.z,k=.25;sun.target.position.set(Math.round(tx/k)*k,Math.round(ty/k)*k,Math.round(tz/k)*k);sun.position.copy(sun.target.position).addScaledVector(U.uSun.value,60);sun.target.updateMatrixWorld();sun.intensity=Math.PI*(near?1:L);
  if(sv.t){U.uLi.value=1.1;U.uLp.value.set(0,.45,1.15).applyQuaternion(R.q).add(R.p);U.uLd.value.set(0,-.1,1).normalize().applyQuaternion(R.q);}TER.put(CAM.position);const c=DR.on&&near?DR.p:R.p;ROCK.put(DR.on&&DR.p.y-landH(DR.p.x,DR.p.z)>90?R.p:c,sv.q?92:56);RN.render(SC,CAM);}
let hudT=0;function hud(dt){putLabels();if((hudT-=dt)>0)return;hudT=.1;rects();const o=who();{const v=(DR.on?DR.v:R.v).length()*3.6;$('#dS').textContent=real&&!DR.on&&v<2?v.toFixed(2):Math.round(v);}if(DR.on){$('#dA').textContent=Math.round(DR.h);$('#dAl').textContent='離地（公尺）';}else{_p.set(0,1,0).applyQuaternion(R.q);$('#dA').textContent=Math.round(Math.acos(cl(_p.y,-1,1))*57.3)+'°';$('#dAl').textContent='坡度';}$('#dH').textContent=Math.round(o.y+G.base);miniMap();}
function frame(t){requestAnimationFrame(frame);if(window.HOLD)return;const dt=lastT?Math.min(.05,(t-lastT)/1000):.016,raw=lastT?(t-lastT)/1000:0;lastT=t;if(!ready){return;}if($('#big').hidden)step(dt);camera(dt);draw();if(play)hud(dt);sound();
  if(play&&sv.q&&!noAuto&&raw<1){fpsT+=raw;fpsN++;if(fpsT>5){if(fpsN/fpsT<24){sv.q=0;quality();btns();pop('已換成「順暢」畫面');}fpsT=fpsN=0;}}}
/* ---------- 開始 ---------- */
async function boot(){try{RN=new T.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});if(!RN.capabilities.isWebGL2)throw 0;}catch(e){$('#nogl').hidden=false;$('#load').hidden=true;return;}
  RN.toneMapping=T.ACESFilmicToneMapping;RN.shadowMap.enabled=true;RN.shadowMap.type=T.PCFSoftShadowMap;SC=new T.Scene();CAM=new T.PerspectiveCamera(58,1,.25,26000);sun=new T.DirectionalLight('#fff',3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:5,far:140});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;SC.add(sun,sun.target);hemi=new T.HemisphereLight('#fff','#fff',1);SC.add(hemi);
  const tl=new T.TextureLoader();for(const[u,k]of[['tK','rock'],['tS','sand']]){const x=tl.load(HDTEX[k]);x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=8;U[u].value=x;}
  makeSky(SC);skySc=new T.Scene();makeSky(skySc);pm=new T.PMREMGenerator(RN);ROCK=makeRocks(SC,1500);try{await loadModel();}catch(e){console.error(e);$('#load b').textContent='車子的模型沒有讀完，請重新整理網頁。';return;}DUST=makeDust(SC);TRK=makeTracks(SC);R=makeRover(SC);DM=makeDroneModel();R.body.add(DM);quality();S=SITES.find(s=>s.id===sv.site);btns();pick(sv.site);requestAnimationFrame(frame);}
boot();
