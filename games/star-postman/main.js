/* 流程、操作、介面 */
const $=s=>document.querySelector(s),show=(s,v)=>{$(s).hidden=!v;},ls={get(k,d){try{const v=JSON.parse(localStorage.getItem('postman-'+k));return v??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('postman-'+k,JSON.stringify(v));}catch(e){}}};
let me=ls.get('me',{a:0,c:4}),prog=ls.get('prog',{}); // prog[關]=拿過的星星數
const keep=()=>{ls.set('me',me);ls.set('prog',prog);if(window.SITE)SITE.write(me,prog);};
const nextLv=()=>{for(let i=0;i<LV.length;i++)if(prog[i]===undefined)return i;return LV.length;};
const STAR='<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.200 4.900 1.400 7.100L12 17.900 5.800 21.400l1.400-7.100L2 9.400l7-.8z"/></svg>',starRow=n=>`<span class="st">${[0,1,2].map(i=>`<i class="${i<n?'on':''}">${STAR}</i>`).join('')}</span>`;

/* ---- 聲音 ---- */
let AC=null,muted=ls.get('mute',false),beat=0;
function tone(f,f2,d=.15,ty='triangle',v=.14,w=0){if(muted||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);}
const arp=(a,d=.16,g=.08)=>a.forEach((f,i)=>tone(f,f,d,'triangle',.14,i*g));
const SFX={go:()=>{tone(300,900,.25);tone(900,500,.4,'sine',.06,.1);},star:n=>arp([[660,990],[784,1175],[988,1480]][n]||[660],.2),boing:()=>tone(200,900,.35,'triangle',.18),gate:()=>{tone(400,1600,.25,'sine',.12);tone(1600,500,.3,'sine',.09,.12);},bump:()=>tone(170,80,.14,'sine',.2),no:()=>tone(330,200,.3,'triangle',.1),hole:()=>tone(500,50,.8,'sine',.16),hot:()=>tone(900,300,.35,'sawtooth',.04),hop:()=>tone(420,620,.09,'triangle',.08),open:()=>arp([523,659,784,1047,1319],.22),stamp:()=>{tone(150,60,.2,'square',.12);arp([784,1047,1319],.25,.1);},tick:()=>tone(700,760,.05,'triangle',.05)};
function sound(){if(!AC)try{AC=new(self.AudioContext||self.webkitAudioContext)();}catch(e){}if(AC&&AC.state==='suspended')AC.resume();$('#mute').textContent=muted?'出聲':'靜音';}
const TUNE=[0,2,4,2,5,4,2,-1,1,2,4,1,3,2,0,-1,0,2,4,5,7,5,4,-1,3,2,1,2,0,-1,0,-1],SC=[523,587,659,784,880,1047,1175,1319],BASS=[262,220,175,196];
setInterval(()=>{if(!AC||muted||document.hidden)return;const n=TUNE[beat%32];if(beat%4===0)tone(BASS[(beat>>3)%4]/2,BASS[(beat>>3)%4]/2,.9,'sine',.05);if(n>=0)tone(SC[n],SC[n],.45,'sine',.026);beat++;},330);
addEventListener('pointerdown',sound);addEventListener('keydown',sound);$('#mute').onclick=()=>{muted=!muted;ls.set('mute',muted);sound();$('#mute').blur();};
/* 唸出來：裝置有中文語音才會出現這個按鈕 */
let voice=null;const SY=self.speechSynthesis;function findVoice(){const v=SY?SY.getVoices():[];voice=v.find(x=>/zh[-_]TW/i.test(x.lang))||v.find(x=>/^zh/i.test(x.lang)&&!/HK/i.test(x.lang))||null;show('#say',!!voice);show('#sayF',!!voice);}
if(SY){findVoice();SY.addEventListener?.('voiceschanged',findVoice);}
function speak(t){if(!voice)return;SY.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=voice;u.lang=voice.lang;u.rate=.85;SY.speak(u);}
$('#say').onclick=()=>speak($('#tip span').textContent);$('#sayF').onclick=()=>speak($('#endT').textContent+'。'+$('#endF').textContent);

/* ---- 一關 ---- */
let phase='title',G=0,lt=0,cur=-1,L=null,W=null,root=null,man=null,pk=null,parcel=null,th=0,al=0,pw=8,help=0,got=[],doneT=[],timer=0,then=null,walkD=0,walking=0,drag=null,old=[];
const tall=()=>innerHeight>innerWidth,recA=t=>rad(t.a-(tall()?90:0));
function clearWorld(){if(root){scene.remove(root);root.traverse(o=>{if(o.isMesh&&o.userData.own)o.geometry.dispose();});}root=new T.Group();scene.add(root);for(const b of bits)scene.remove(b.m);bits.length=0;parcel=null;}
function sky(w){neb.material.uniforms.a.value.set(WORLDS[w].sky);neb.material.uniforms.b.value.set(WORLDS[w].sky2);}
function build(i){cur=i;L=LV[i];sky(L.w);clearWorld();lt=0;help=0;old=[];th=rad(L.a);pw=8;al=firstAim();got=[0,0,0];doneT=L.t.map(()=>false);
  W={b:L.b.map((b,k)=>{const busy=L.t.filter(t=>t.b===k).map(t=>rad(t.a)).concat(L.t.filter(t=>t.b===k).map(t=>rad(t.a-90)));if(k===0)busy.push(rad(L.a));const g=makeBody(b,i*9+k+1,busy);root.add(g);return g;}),s:STARPOS[i].map(([x,y])=>{const s=starMesh();s.position.set(x,y,0);root.add(s);return s;})};
  W.t=L.t.map(t=>{const o=makeFolk(t.w),g=new T.Group();g.add(o);o.scale.setScalar(1.02);const u=bubble(t.g,FOLK[t.w][0]);root.add(g,u);return{g,o,u,j:Math.random()*6,happy:0};});
  man=makePost(me.a,me.c);man.scale.setScalar(.72);root.add(man);pk=makeBox();pk.visible=true;root.add(pk);layout();$('#name').innerHTML=`第 ${i+1} 站<span>　${L.n}</span>`;stars3();show('#walk',!!L.walk);}
/* 一開始的瞄準方向：大概對著朋友，但不能剛好就送得到 */
function firstAim(){const h=L.b[0],b=L.b[L.t[0].b],d=norm(Math.atan2(b.y-h.y-Math.sin(th)*(h.r+LAUNCH),b.x-h.x-Math.cos(th)*(h.r+LAUNCH))-th);for(const o of[.55,-.55,.8,-.8,1.1,-1.1]){const a=cl(d+o,-1.5,1.5),p=launch(L,th,a,8,0);let r=null;while(!r)r=fly(L,p);if(r.lost||!L.t.some(t=>t.b===r.b))return a;}return 0;}
function stars3(){const n=got.reduce((a,b)=>a+b,0);$('#got').innerHTML=starRow(n);$('#got').setAttribute('aria-label',`星星 ${n} 顆`);}
function start(i){show('#end',false);show('#book',false);show('#title',false);document.body.className='';show('#hud',true);build(i);phase='intro';const t=L.t[0];focus(0);tip('');view.snap=true;say(L.t.length>1?`有 ${L.t.length} 份包裹要送`:`${FOLK[t.w][0]}想要${GIFTS[t.g]}`,2);wait(2,()=>{phase='aim';view.f=null;tip(L.tip);btn();});btn();}
const wait=(s,f)=>{timer=s;then=f;};
function say(t,s=1.6){$('#big').textContent=t;$('#big').className='on';sayT=s;}let sayT=0;
function tip(t){$('#tip span').textContent=t;$('#tip').className=t?'':'off';}
function btn(){$('#throw').disabled=phase!=='aim';}

/* 鏡頭：平常看整個場地，介紹和拆包裹時拉近 */
const view={x:0,y:0,h:9,f:null,snap:true};
function whole(){const a=innerWidth/innerHeight;if(tall()){const h=Math.max(19,8.6/a);return[1.3,0,h];}const H=innerHeight,h=Math.max(8.5*H/(H-60),14.6/a);return[0,h*60/H-.1,h];}
function focus(j){const t=L.t[j],b=L.b[t.b],a=recA(t);view.f=[b.x+Math.cos(a)*(b.r+.9),b.y+Math.sin(a)*(b.r+.9),tall()?7.5:5.2];}
const cp=V3(0,0),cq=V3(0,0);
function camera(dt){let g=view.f||whole();if(phase==='title'){const h=L.b[0];g=tall()?[h.x+.2,h.y-0,7.6]:innerHeight<481?[h.x+innerWidth/innerHeight*2.1,h.y+1.6,4.7]:[h.x-(innerWidth/innerHeight)*1.75,h.y+1.35,4.7];}
  const k=view.snap?1:1-Math.exp(-dt*4);view.x+=(g[0]-view.x)*k;view.y+=(g[1]-view.y)*k;view.h+=(g[2]-view.h)*k;view.snap=false;
  const p=tall()&&phase!=='title',d=view.h/Math.tan(cam.fov*Math.PI/360),e=.13;cam.up.set(p?1:0,p?0:1,0);cp.set(view.x,view.y,0).addScaledVector(cam.up,Math.sin(e)*d);cp.z=Math.cos(e)*d;cam.position.copy(cp);cam.lookAt(cq.set(view.x,view.y,0));cam.updateMatrixWorld();
  sunL.target.position.set(0,0,0);sunL.position.set(p?22:-14,p?14:22,40);hemi.position.copy(cam.up);neb.material.uniforms.asp.value=innerWidth/innerHeight;}

/* 站好位置 */
function layout(){L.b.forEach((b,i)=>{const[x,y]=place(b,lt);W.b[i].position.set(x,y,0);});
  L.t.forEach((t,i)=>{const w=W.t[i],b=L.b[t.b],p=place(b,lt),a=recA(t);surf(w.g,b,p,a);const up=b.r+1.72;w.u.position.set(p[0]+Math.cos(a)*up,p[1]+Math.sin(a)*up,.6);
    /* 對話框不要跑出畫面或被上面的按鈕蓋住 */if(!view.f&&phase!=='title'){const v=whole(),as=innerWidth/innerHeight,P=tall(),hi=(P?v[0]:v[1])+v[2]*(1-2*(P?122:66)/innerHeight)-2.5,q=w.u.position;if(P&&q.x>hi){q.x=hi;q.y+=q.y>0?-2:2;}else if(!P&&q.y>hi){q.y=hi;q.x+=q.x>0?-2:2;}}});}
const hand=()=>launch(L,th,al,pw,lt);

/* ---- 瞄準線：真的算一次飛行，把路上的點畫出來 ---- */
const DN=110;let dots,trail,arrow;
function initAim(){const g=new T.SphereGeometry(1,10,8);dots=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:'#ffffff'}),DN);trail=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.4,depthWrite:false}),160);for(const m of[dots,trail]){m.frustumCulled=false;m.count=0;scene.add(m);}
  arrow=new T.Group();const a=new T.Mesh(new T.CylinderGeometry(.13,.13,1,12),new T.MeshBasicMaterial({color:'#ffd21f'})),b=new T.Mesh(new T.ConeGeometry(.4,.75,20),a.material);a.name='bar';arrow.add(a,b);scene.add(arrow);}
const D0=new T.Matrix4();const dot=(m,i,x,y,s)=>{D0.makeScale(s,s,s).setPosition(x,y,.2);m.setMatrixAt(i,D0);};
function preview(){const on=phase==='aim';arrow.visible=on;if(!on){dots.count=0;return;}const p=hand(),sec=Math.min(8,L.pv+help),n=Math.round(sec/DT);let k=0,r=null;const d=th+al,q=pw*.17;arrow.position.set(p.x+Math.cos(d)*.55,p.y+Math.sin(d)*.55,.35);arrow.rotation.z=d-Math.PI/2;arrow.children[0].scale.y=q;arrow.children[0].position.y=q/2;arrow.children[1].position.y=q+.3;arrow.children[0].material.color.setHSL(.14-.11*(pw-VMIN)/(VMAX-VMIN),1,.55);
  const gap=10,ph=Math.floor((G*22)%gap);for(let i=0;i<n&&!r;i++){r=fly(L,p);if(i>14&&i%gap===ph&&k<DN)dot(dots,k++,p.x,p.y,.15-.07*i/n);}dots.count=k;dots.instanceMatrix.needsUpdate=true;}
function drawOld(){const n=Math.min(160,old.length);for(let i=0;i<n;i++)dot(trail,i,old[i][0],old[i][1],.075);trail.count=n;trail.instanceMatrix.needsUpdate=true;}

/* ---- 丟！ ---- */
function toss(){if(phase!=='aim')return;parcel=hand();phase='fly';old=[[parcel.x,parcel.y]];tip('');SFX.go();burst(V3(parcel.x,parcel.y),['#ffffff','#ffe04d'],8,4);man.userData.kick=.5;btn();}
function miss(t,f){f();say(t);phase='back';parcel=null;pk.visible=false;misses++;if(misses>=3){help=Math.min(5,help+1.2);}wait(1,()=>{pk.visible=true;phase='aim';btn();SFX.hop();if(misses===3)tip('幫你把瞄準線變長了');else if(misses<3)tip('再試一次，換個方向或力氣');});}
let misses=0;
function land(r){const p=V3(parcel.x,parcel.y);if(r.lost)return miss('飛太遠了！',SFX.no);const b=L.b[r.b];if(b.k==='h'){burst(p,['#c79bff','#ffb46a'],12,4);return miss('被黑洞吃掉了！',SFX.hole);}if(b.k==='s'){burst(p,['#ff8a2b','#ffe04d','#8a8a8a'],14,4);return miss('好燙好燙！',SFX.hot);}
  const j=L.t.findIndex((t,i)=>t.b===r.b&&!doneT[i]);if(j<0){burst(p,['#ffffff','#d9a066'],10,4);return miss(r.b===0?'掉回來了！':b.o?'撞到月亮了！':L.t.some(t=>t.b===r.b)?'這裡送過了！':'這裡沒有人！',SFX.bump);}
  /* 落在朋友的星球上：包裹自己跳過去 */
  SFX.bump();burst(p,['#ffffff','#ffe04d'],10,4);const a=recA(L.t[j]);let d=a-r.at;d=Math.atan2(Math.sin(d),Math.cos(d));const near=Math.abs(d)*b.r<1.5;d-=Math.sign(d)*.95/b.r;hop={j,b,a0:r.at,d:near?0:d,t:0,n:near?.25:Math.max(.5,Math.abs(d)*b.r/4.5),near};phase='hop';parcel=null;doneT[j]=true;focus(j);W.t[j].u.visible=false;}
let hop=null;
function open(){const w=W.t[hop.j],t=L.t[hop.j],b=L.b[t.b];pk.visible=false;SFX.open();burst(pk.position,['#ff5f6f','#ffe04d','#7fd8ff','#8fe06a','#ffffff'],30,6);wear(w.o,t.w,t.g);w.happy=1;const f=bloomOn(b);W.b[t.b].add(f);W.bl=(W.bl||[]);W.bl.push(f);say(hop.near?'正中！謝謝你！':'謝謝你！',2);speakOff();phase='show';
  wait(2.4,()=>{if(doneT.every(Boolean))return finish();view.f=null;phase='aim';pk.visible=true;tip('還有朋友在等');old=[];btn();});}
function speakOff(){if(SY)SY.cancel();}
const stampHTML=(i,n)=>{const w=LV[i].t[0].w;return`<img src="${TH[w]}" alt=""><span>${FOLK[w][0]}</span>${starRow(n)}`;};
function finish(){const n=got.reduce((a,b)=>a+b,0),first=prog[cur]===undefined;prog[cur]=Math.max(n,prog[cur]||0);keep();phase='end';view.f=null;$('#stampBox').innerHTML=`<div class="stamp">${stampHTML(cur,n)}</div>`;const all=nextLv()>=LV.length;$('#endT').textContent=first&&all?'全部送完了！':first?'得到新郵票！':'送到了！';$('#endS').innerHTML=starRow(n);$('#endS').setAttribute('aria-label',`拿到 ${n} 顆星星`);$('#endF').textContent=L.f;$('#next').textContent=cur+1<LV.length?'下一站':'看集郵冊';show('#end',true);SFX.stamp();$('#next').focus({preventScroll:true});}
$('#next').onclick=()=>{speakOff();misses=0;if(cur+1<LV.length)start(cur+1);else{show('#end',false);book();}};$('#again').onclick=()=>{speakOff();misses=0;start(cur);};

/* ---- 集郵冊：也是選關的地方 ---- */
function book(){const nx=nextLv(),tot=Object.values(prog).reduce((a,b)=>a+b,0);$('#bookN').textContent=`郵票 ${Object.keys(prog).length} / ${LV.length}　星星 ${tot} / ${LV.length*3}`;
  $('#pages').innerHTML=WORLDS.map((w,k)=>`<section style="--k:${w.c}"><h3>${w.n}</h3><div>${LV.map((l,i)=>l.w!==k?'':prog[i]!==undefined?`<button type="button" class="stamp" data-i="${i}" aria-label="第 ${i+1} 站 ${l.n}，星星 ${prog[i]} 顆">${stampHTML(i,prog[i])}</button>`:i===nx?`<button type="button" class="new" data-i="${i}">${i+1}<small>出發</small></button>`:`<button type="button" class="lock" disabled aria-label="第 ${i+1} 站，還沒開放">${i+1}</button>`).join('')}</div></section>`).join('');show('#book',true);$('#bookX').focus({preventScroll:true});}
$('#pages').onclick=e=>{const b=e.target.closest('[data-i]');if(b){misses=0;start(+b.dataset.i);}};
$('#bookT2').onclick=()=>{show('#book',false);toTitle();};
$('#album').onclick=$('#albumT').onclick=book;$('#bookX').onclick=()=>{show('#book',false);if(phase==='end')toTitle();};

/* ---- 標題 ---- */
function toTitle(){document.body.className='title';show('#hud',false);show('#end',false);show('#title',true);build(0);phase='title';view.snap=true;W.t[0].u.visible=false;$('#play').textContent=Object.keys(prog).length?'繼續送信':'出發送信';}
function picks(){$('#animals').innerHTML=ANIMALS.map((a,i)=>`<button type="button" data-a="${i}" aria-pressed="${me.a===i}">${a.name}</button>`).join('');$('#suits').innerHTML=SUITS.map((c,i)=>`<button type="button" data-c="${i}" aria-pressed="${me.c===i}" aria-label="${['粉紅','橘色','黃色','綠色','藍色','紫色','白色','深藍'][i]}" style="--k:${c}"><i></i></button>`).join('');}
$('#form').onclick=e=>{const b=e.target.closest('[data-a],[data-c]');if(!b)return;if(b.dataset.a)me.a=+b.dataset.a;else me.c=+b.dataset.c;keep();const s=b.dataset.a?`[data-a="${me.a}"]`:`[data-c="${me.c}"]`;picks();$(s).focus();root.remove(man);man=makePost(me.a,me.c);man.scale.setScalar(.72);root.add(man);SFX.hop();};
$('#form').onsubmit=e=>{e.preventDefault();misses=0;start(Math.min(nextLv(),LV.length-1));if(nextLv()>=LV.length)book();};

/* ---- 操作：手指指哪裡就往哪裡丟，離郵差越遠力氣越大 ---- */
const RC=new T.Raycaster(),PL=new T.Plane(ZF,0),PT2=new T.Vector2(),HIT=V3(0,0);
function point(e){PT2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);RC.setFromCamera(PT2,cam);return RC.ray.intersectPlane(PL,HIT);}
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a)),AM=1.65;
function aimAt(q){const h=L.b[0],hx=h.x+Math.cos(th)*(h.r+LAUNCH),hy=h.y+Math.sin(th)*(h.r+LAUNCH),dx=q.x-hx,dy=q.y-hy,d=Math.hypot(dx,dy);if(d<.5)return;al=cl(norm(Math.atan2(dy,dx)-th),-AM,AM);pw=cl(VMIN+(d-.8)*(VMAX-VMIN)/9,VMIN,VMAX);}
const cv=$('#c');cv.addEventListener('pointerdown',e=>{if(phase==='intro'){timer=0;return;}if(phase!=='aim')return;e.preventDefault();const q=point(e);if(!q)return;const h=L.b[0],on=Math.hypot(q.x-h.x,q.y-h.y);drag=L.walk&&on<h.r+.3?'walk':'aim';try{cv.setPointerCapture(e.pointerId);}catch(_){}
  $('#tip').className='off';if(drag==='aim')aimAt(q);else walkTo=Math.atan2(q.y-h.y,q.x-h.x);});
let walkTo=null;
cv.addEventListener('pointermove',e=>{if(!drag||phase!=='aim')return;const q=point(e);if(!q)return;if(drag==='aim')aimAt(q);else walkTo=Math.atan2(q.y-L.b[0].y,q.x-L.b[0].x);});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{drag=null;});
$('#throw').onclick=()=>{toss();$('#throw').blur();};
for(const[id,d]of[['#wl',1],['#wr',-1]]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();walkD=d;walkTo=null;b.classList.add('on');try{b.setPointerCapture(e.pointerId);}catch(_){}});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{walkD=0;b.classList.remove('on');});b.addEventListener('contextmenu',e=>e.preventDefault());}
/* 鍵盤：左右轉方向、上下調力氣、A D 走路、空白鍵丟。注音輸入法的ㄇㄎ就是 A D */
const keys=new Set(),KM={KeyA:'wl',KeyD:'wr',ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d'},BY={a:'KeyA',d:'KeyD','ㄇ':'KeyA','ㄎ':'KeyD',' ':'Space'},kc=e=>e.code||BY[String(e.key).toLowerCase()]||e.key;
const sheet=()=>!$('#end').hidden||!$('#book').hidden||!$('#title').hidden;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#book').hidden){$('#bookX').click();return;}if(sheet()||e.ctrlKey||e.metaKey||e.altKey)return;const c=kc(e);if(KM[c]){keys.add(KM[c]);if(KM[c][0]==='w')walkTo=null;e.preventDefault();}else if(c==='Space'||c==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(e.repeat)return;if(phase==='intro')timer=0;else toss();}});
addEventListener('keyup',e=>{const c=kc(e);if(KM[c])keys.delete(KM[c]);if(c==='Space'&&!sheet())e.preventDefault();});addEventListener('blur',()=>{keys.clear();walkD=0;drag=null;});

/* ---- 每一格 ---- */
function step(dt){G+=dt;PT.value=G;if(!L)return;if(sayT>0&&(sayT-=dt)<=0)$('#big').className='';
  if(timer>0||then){timer-=dt;if(timer<=0){const f=then;then=null;timer=0;f&&f();}}
  if(phase!=='end')lt+=dt;walking=0;
  if(phase==='aim'&&!sheet()){const k=e=>keys.has(e)?1:0;al=cl(al+(k('l')-k('r'))*dt*.9,-AM,AM);pw=cl(pw+(k('u')-k('d'))*dt*4.5,VMIN,VMAX);if(L.walk){let w=walkD||k('wl')-k('wr');if(!w&&walkTo!==null){const d=norm(walkTo-th);if(Math.abs(d)<.03)walkTo=null;else w=Math.sign(d);}if(w){th+=w*dt*3.4/L.b[0].r;walking=w;}}}
  layout();
  W.b.forEach((g,i)=>{if(g.userData.spin)g.userData.spin.rotation.z=G*.25;if(g.userData.face)g.userData.face.rotation.z=tall()?-Math.PI/2:0;const q=g.userData.wob;if(q){g.userData.w=Math.max(0,(g.userData.w||0)-dt*1.6);const s=Math.sin(G*18)*g.userData.w*.13+Math.sin(G*2+i)*.012;q.scale.set(1+s,1-s,1+s);}});
  W.s.forEach((s,i)=>{if(got[i]){s.visible=false;return;}s.rotation.y=Math.sin(G*1.8+i)*.6;s.scale.setScalar(1+Math.sin(G*3+i)*.06);if(tall())s.rotation.z=-Math.PI/2;});
  /* 郵差 */
  const h=L.b[0],u=V3(Math.cos(th),Math.sin(th)),side=walking?walking:-Math.sign(al||.001)*-1,f=V3(-u.y,u.x).multiplyScalar(walking?walking*1.6:side*Math.min(1,Math.abs(al))*.8);f.z=walking?.6:1;man.userData.f=(man.userData.f||f.clone()).lerp(f,Math.min(1,dt*10));surf(man,h,[h.x,h.y],th,man.userData.f);
  man.userData.kick=Math.max(0,(man.userData.kick||0)-dt);poseChar(man,walking?1:phase==='show'||phase==='end'||phase==='title'?5:man.userData.kick>0?2:0,walking?5:0,dt,-999);const hold=pk.visible&&!parcel&&!hop&&phase!=='title';if(hold){const q=man.userData;q.aL.rotation.set(0,0,-2.75);q.aR.rotation.set(0,0,2.75);}
  /* 包裹 */
  if(parcel){let r=null;while(!r&&parcel.t<lt){const n=old.length;r=fly(L,parcel);if(parcel.ev==='boing'){SFX.boing();W.b[parcel.hit].userData.w=1;burst(V3(parcel.x,parcel.y),['#ffc0e4','#ffffff'],8,3);}else if(parcel.ev==='gate')SFX.gate();
      if(Math.floor(parcel.a/.09)>n-1)old.push([parcel.x,parcel.y]);STARPOS[cur].forEach(([x,y],i)=>{if(!got[i]&&Math.hypot(parcel.x-x,parcel.y-y)<1){got[i]=1;SFX.star(got.reduce((a,b)=>a+b,0)-1);burst(V3(x,y),['#ffd21f','#fff3b0'],12,4);stars3();}});
      if(!r)L.t.forEach((t,i)=>{if(doneT[i]||r)return;const b=L.b[t.b],a=recA(t);if(Math.hypot(parcel.x-b.x-Math.cos(a)*(b.r+.8),parcel.y-b.y-Math.sin(a)*(b.r+.8))<.95)r={b:t.b,at:a};});}
    pk.position.set(parcel.x,parcel.y,0);pk.rotation.set(G*3,G*2,G*4);if(r)land(r);}
  else if(hop){hop.t+=dt;const k=Math.min(1,hop.t/hop.n),a=hop.a0+hop.d*k,b=hop.b,n=Math.max(1,Math.round(hop.n/.28)),y=.3+Math.abs(Math.sin(k*n*Math.PI))*.7;surf(pk,b,place(b,lt),a);pk.position.x+=Math.cos(a)*y;pk.position.y+=Math.sin(a)*y;pk.position.z=.5;const c=Math.floor(k*n);if(c!==hop.c&&!hop.near){hop.c=c;SFX.hop();}if(hop.t>hop.n+.3){open();hop=null;}}
  else if(hold){const p=hand();stand(pk,u,ZF);const b=1+Math.sin(G*4)*.02;pk.position.set(p.x,p.y+(phase==='aim'?0:0),0);pk.scale.setScalar(b);}
  else if(phase==='title')pk.position.set(-99,0,0);
  /* 朋友們 */
  W.t.forEach((w,i)=>{const s=w.happy?Math.abs(Math.sin(G*6)):0;w.o.position.y=s*.45;w.o.rotation.y=w.happy?Math.sin(G*3)*.5:Math.sin(G*1.3+w.j)*.25;const q=Math.sin(G*2.4+w.j)*.02+(w.happy?s*.06:0);w.o.scale.set(1.02-q,1.02+q,1.02-q);const z=(view.f?1.5:tall()?2.5:2.1);w.u.scale.set(z,z*300/256,1);if(!w.happy&&!doneT[i])w.u.visible=phase!=='title';});
  for(const f of W.bl||[])f.scale.setScalar(Math.min(1,f.scale.x+dt*.5));
  tickBits(dt);camera(dt);preview();drawOld();trail.visible=phase==='aim'||phase==='fly';}
let pr=1,last=0,slow=0,run=true;
function size(){R3.setPixelRatio(pr);R3.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();view.snap=true;}
function frame(dt){step(dt);R3.render(scene,cam);}
function loop(t){if(!run)return;requestAnimationFrame(loop);const d=(t-last)/1000;last=t;if(document.hidden||d<=0)return;try{frame(Math.min(.05,d));}catch(e){console.error(e);}
  /* 畫面太慢就自動降低解析度，學校舊電腦也跑得動 */
  slow=d>.034?slow+1:Math.max(0,slow-.5);if(slow>50){slow=0;if(pr>.65){pr*=.8;size();}else if(R3.shadowMap.enabled){R3.shadowMap.enabled=false;sunL.castShadow=false;scene.traverse(o=>o.material&&[].concat(o.material).forEach(m=>m.needsUpdate=true));}}}
function boot(){initAim();thumbs();picks();pr=Math.min(devicePixelRatio||1,1.75);size();addEventListener('resize',size);toTitle();requestAnimationFrame(t=>{last=t;loop(t);});}
try{initView(cv);/* 對話框上的字是畫上去的，等字型好了再開始，最多等 1.5 秒 */Promise.race([document.fonts?document.fonts.load(`900 42px ${FONT}`,'綿泡啾刺菇慢嗶飄'):0,new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(()=>{try{boot();}catch(e){fail(e);}});}catch(e){fail(e);}
function fail(e){show('#nogl',true);show('#title',false);console.error(e);}
