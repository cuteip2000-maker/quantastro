/* 車上的相機和科學儀器：照毅力號和好奇號的公開規格做的。
   相機：導航相機 96 度、桅杆相機可放大（25.5 度到 6.2 度，焦距 26 到 110 毫米）、前後避障相機。
   雷射：兩台車都有，打得到 7 公尺內的目標，火花的光譜看得出元素。
   鑽孔：石芯粗 1.3 公分、長 6 公分，毅力號一共帶了 43 支樣本管。 */
const CAMS=[{n:'導航相機',h:96,mast:1},{n:'桅杆相機',h:25.5,min:6.2,mast:1},{n:'前避障相機',h:112},{n:'後避障相機',h:112}];
const LASER=7,SCI={cam:0,zoom:1,aim:null,zap:0,drill:0};
/* 每個地點的岩石：el 是光譜上各元素的強弱，t 是雷射的說明，c 是石芯的說明 */
const ROCKS={
 jezero:{el:{Mg:1,Fe:.85,Si:.75,Ca:.35,Al:.25,Na:.25},t:'鎂和鐵的線特別強，這是橄欖石的特徵。毅力號在「塞塔」找到的石頭，就是岩漿慢慢變冷時，橄欖石往下沉、堆出來的。',c:'塞塔的石頭是岩漿變成的，顆粒之間還有碳酸鹽，表示它碰過水。'},
 gale:{el:{Mg:.85,Ca:.9,S:.5,Na:.65,Si:.6,Fe:.6,Al:.3},t:'看得到硫、鎂、鈣和鈉。好奇號在這一帶找到硫酸鎂、硫酸鈣和鹽，都是鹹水慢慢乾掉後留下的。',c:'好奇號在夏普山的鹽類岩層也鑽過洞，粉末裡有硫酸鎂、石膏這類的鹽，是古代的水乾掉時留下的。'},
 victoria:{el:{S:.65,Fe:1,Mg:.6,Ca:.6,Si:.55,Al:.25},t:'硫和鐵都很明顯。機會號發現這裡的砂岩含很多硫酸鹽，還夾著富含鐵的小圓球，綽號叫「藍莓」。',c:'這是古代沙丘變成的砂岩，裡面有硫酸鹽，還有綽號「藍莓」的含鐵小圓球。'},
 nili:{el:{Fe:.9,Mg:.75,Si:.85,Ca:.6,Al:.5,Ti:.35},t:'鐵、鎂、矽都很多，像火山岩。這裡還沒有車子來過，成分是照附近的火山熔岩推測的。',c:'深色的顆粒很可能來自火山。這裡還沒有車子來過，成分是推測的。'},
 coprates:{el:{Mg:.8,Fe:.9,Si:.95,Ca:.2,Al:.3},t:'鐵、鎂、矽很多，鈣很少。衛星在這座峽谷看到「低鈣輝石」，這是照它推測的，還沒有車子來過。',c:'衛星在這座峽谷看到低鈣輝石，是一種岩漿結晶出來的礦物。這裡還沒有車子來過，成分是推測的。'},
 pavonis:{el:{Fe:.85,Si:.9,Mg:.6,Ca:.65,Al:.55,Na:.35,Ti:.3},t:'像一般的火山熔岩。孔雀山是一座大火山，這裡還沒有車子來過，成分是推測的。',c:'火山熔岩變成的石頭。這裡還沒有車子來過，成分是推測的。'}};
const SOIL={Fe:.75,Si:.75,Mg:.55,Ca:.6,Al:.45,Na:.5,S:.25,H:.6,K:.2};
const EN={H:'氫',C:'碳',O:'氧',Na:'鈉',Mg:'鎂',Al:'鋁',Si:'矽',S:'硫',K:'鉀',Ca:'鈣',Ti:'鈦',Fe:'鐵'};
/* 各元素真的會發光的波長（奈米）和相對高度，第一個拿來標名字 */
const LINES={Mg:[[279.6,1],[285.2,.5],[518.4,.4]],Si:[[288.2,.9],[251.6,.5],[634.7,.35]],Ca:[[393.4,1],[396.8,.85],[422.7,.5],[616.2,.3],[854.2,.3]],Al:[[396.2,.55],[394.4,.5],[309.3,.5]],Fe:[[438.4,.7],[404.6,.6],[259.9,.7],[274.9,.6],[302.1,.4],[561.6,.3]],Na:[[589,1],[589.6,.8],[819.5,.3]],H:[[656.3,.8]],K:[[766.5,.9],[769.9,.7]],S:[[545.4,.5],[564,.4]],Ti:[[334.9,.6],[498.2,.4]],O:[[777.4,.85],[844.6,.4]],C:[[247.9,.5]]};

/* ---------- 相機 ---------- */
const camOn=()=>play&&!DR.on&&view===1,mastOn=()=>camOn()&&CAMS[SCI.cam].mast;
function camFov(h){return 2*Math.atan(Math.tan(h*Math.PI/360)/Math.max(1,CAM.aspect))*180/Math.PI;}
function sciFov(){const c=CAMS[SCI.cam];return camFov(c.min?2*Math.atan(Math.tan(c.h*Math.PI/360)/SCI.zoom)*180/Math.PI:c.h);}
const maxZoom=()=>Math.tan(25.5*Math.PI/360)/Math.tan(6.2*Math.PI/360);
function setCam(i){SCI.cam=i;SCI.zoom=1;view=1;camOK=false;if(!CAMS[i].mast)orb.y=orb.p=0;camUI();}
function zoomBy(k){if(!camOn())return;if(!CAMS[SCI.cam].min){if(k<1||!CAMS[SCI.cam].mast)return;SCI.cam=1;SCI.zoom=1;}else{const z=SCI.zoom*k;if(z<.95&&SCI.zoom===1)SCI.cam=0;SCI.zoom=cl(z,1,maxZoom());}camUI();}
function camUI(){const on=camOn();document.body.classList.toggle('cam',on);$('#cams').hidden=!on;$('#aim').hidden=!mastOn();$('#sC').setAttribute('aria-pressed',on);for(const b of $('#cams').querySelectorAll('[data-c]'))b.setAttribute('aria-pressed',+b.dataset.c===SCI.cam);$('#zO').disabled=!on||!CAMS[SCI.cam].min;$('#zI').disabled=!on||!CAMS[SCI.cam].mast||SCI.zoom>=maxZoom()-.01;sciHud();}
const _cq=new T.Quaternion(),_cx=V3(1,0,0),_cy=V3(0,1,0);
function sciCamera(){const c=CAMS[SCI.cam],y=SCI.cam===3?0:Math.PI,b=c.mast?.1:.3;CAM.position.set(...(c.mast?[-.557,1.98-Y0,.86]:SCI.cam===2?[-.25,.82-Y0,1.1]:[0,.86-Y0,-1.27])).applyQuaternion(R.q).add(R.p);
  if(!c.mast){orb.y=cl(orb.y,-.6,.6);orb.p=cl(orb.p,-.4,.4);}CAM.quaternion.copy(R.q).multiply(_cq.setFromAxisAngle(_cy,y+orb.y)).multiply(_cq.setFromAxisAngle(_cx,-b-orb.p));}
/* 鏡頭正中央對到哪裡 */
const _o=V3(),_v=V3();
function sciAim(){if(!mastOn())return SCI.aim=null;CAM.getWorldDirection(_v);_o.copy(CAM.position);let d=.3,s=.04;while(d<900){const x=_o.x+_v.x*d,y=_o.y+_v.y*d,z=_o.z+_v.z*d,near=d<40,h=near?roadH(x,z):landH(x,z);if(y<h)return SCI.aim={d,x,y:h,z,rock:near&&h-landH(x,z)>.03};s=d<12?.03:d<40?.12:d*.012;d+=s;}return SCI.aim=null;}
function sciHud(){const cd=!$('#card').hidden,sm=innerWidth<860||innerHeight<521;$('#cams').hidden=!camOn()||cd&&sm;$('#aim').hidden=!mastOn()||cd&&(sm||!$('#spec').hidden);if(!camOn())return;const c=CAMS[SCI.cam],a=sciAim();$('#cN').textContent=c.n+(c.min?` ${SCI.zoom.toFixed(1)} 倍`:'');$('#cD').textContent=!c.mast?'看輪子旁邊的地面':!a?'天空':a.d>40?`${a.d<950?Math.round(a.d/10)*10:900} 公尺`:`${a.rock?'石頭':'地面'} ${a.d.toFixed(1)} 公尺`;$('#aim').classList.toggle('hit',!!a&&a.d<=LASER);}

/* ---------- 拍照 ---------- */
function photo(){if(!play||SCI.drill)return;camera(.001);draw();const s=RN.domElement,w=Math.min(1600,s.width),h=Math.round(w*s.height/s.width),b=Math.max(34,Math.round(Math.min(w,h)*.055)),c=document.createElement('canvas'),x=c.getContext('2d');c.width=w;c.height=h+b;x.drawImage(s,0,0,w,h);x.fillStyle='#2b1712';x.fillRect(0,h,w,b);x.fillStyle='#fff6ec';x.textBaseline='middle';
  const n=DR.on?'空拍機':view===1?CAMS[SCI.cam].n:'火星越野',o=who(),t=[S.name,n,`海拔 ${Math.round(o.y+G.base)} 公尺`];let f=b*.5;const F=()=>x.font=`700 ${f}px "Noto Sans TC",sans-serif`;F();while(x.measureText(t.join('　')).width>w-b&&f>9){f--;F();}x.fillText(t.join('　'),b*.5,h+b/2);
  const u=c.toDataURL('image/jpeg',.9);$('#shI').src=u;$('#shI').alt=t.join('，');$('#shS').href=u;$('#shS').download=`火星越野_${S.name}_${n}.jpg`;tick(2400,.03,.1);for(const k in key)key[k]=0;$('#shot').hidden=false;$('#shX').focus();}
function shotOff(){$('#shot').hidden=true;$('#shI').removeAttribute('src');$('#c').focus();}

/* ---------- 聲音 ---------- */
function tick(f,l,v,type='square'){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.4,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(au.m);o.start(t);o.stop(t+l+.02);}

/* ---------- 雷射 ---------- */
let FLA=null,PIT=null,pitN=0;
function sciInit(scene){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.18,'#e6e0ff');g.addColorStop(.45,'#7f6cff66');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,64,64);
  FLA=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthTest:false,transparent:true}));FLA.visible=false;FLA.renderOrder=9;scene.add(FLA);
  PIT=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:'#33231b'}),60);PIT.count=0;PIT.frustumCulled=false;scene.add(PIT);
  const m=(k,o)=>hazy(new T.MeshStandardMaterial({color:k,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,...o}));HOLE.m=[m('#77716c'),m('#0d0908')];HOLE.s=scene;}
/* 還沒對準時，自動轉向最近的石頭 */
function aimRock(){_o.set(-.557,1.98-Y0,.86).applyQuaternion(R.q).add(R.p);let b=null,bd=1e9;const i0=Math.floor(R.p.x/CS),j0=Math.floor(R.p.z/CS),n=Math.ceil(9/CS);for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++)for(const s of cell(i,j)){if(s.r<.09)continue;const d=Math.hypot(s.x-_o.x,s.y+s.r*.4-_o.y,s.z-_o.z);if(d>LASER-.3||d<2.4)continue;const a=Math.abs(mod2(Math.atan2(s.x-_o.x,-(s.z-_o.z))-rhd())),k=d+a*2.2-Math.min(1.5,s.r*3);if(a<2.3&&k<bd){bd=k;b=s;}}
  if(!b)return false;_v.set(b.x,b.y+b.r*b.f*.45,b.z).sub(_o).applyQuaternion(_cq.copy(R.q).invert()).normalize();orb.y=Math.atan2(_v.x,_v.z);orb.p=-Math.asin(cl(_v.y,-1,1))-.1;return true;}
function laser(){if(DR.on||SCI.zap||SCI.drill)return;if(R.v.length()>.4){pop('先把車停下來，再打雷射');return;}
  /* 沒開桅杆相機，或鏡頭朝著太遠的地方，就先自動對準近處的石頭或地面 */
  const on=mastOn();if(on)camera(.001);const a=on&&sciAim();
  if(!a||a.d>LASER){const far=on?'剛才那裡太遠了。':'';if(!on)setCam(1);SCI.zoom=innerWidth<innerHeight?1:1.6;if(aimRock())pop(far+(touch?'對準石頭了，再按一次「雷射」':'對準石頭了，再按一次 L'));else{SCI.zoom=1;orb.y=-.1;orb.p=.42;pop(far+(touch?'附近沒有石頭，再按一次「雷射」打地面':'附近沒有石頭，再按一次 L 打地面'));}camera(.001);camUI();return;}
  SCI.zap=.001;SCI.hit=a;SCI.shot=-1;const h=rayRock(0);if(h){a.x=h.x;a.y=h.y;a.z=h.z;a.rock=true;}}
/* 對石頭的模型算出真正打中的位置；k 是左右偏多少 */
const RAY=new T.Raycaster();function rayRock(k){_v.set(k,0,-1).applyQuaternion(CAM.quaternion).normalize();RAY.set(CAM.position,_v);RAY.far=LASER+1;const h=RAY.intersectObjects(ROCK.I,false)[0];return h&&h.point;}
function zapStep(dt){const a=SCI.hit;SCI.zap+=dt;const n=Math.floor(SCI.zap/.13);if(n!==SCI.shot&&n<12){SCI.shot=n;tick(1500,.045,.35);FLA.visible=true;const s=.10+.06*Math.random()+.03*a.d;FLA.scale.set(s,s,1);FLA.position.set(a.x,a.y+.01,a.z);if(n<5){const m=new T.Matrix4(),k=(n-2)*.035,h=a.rock&&rayRock(k/a.d);_v.set(1,0,0).applyQuaternion(CAM.quaternion);const x=h?h.x:a.x+_v.x*k,z=h?h.z:a.z+_v.z*k;m.makeScale(.006,.006,.006).setPosition(x,h?h.y:landH(x,z),z);PIT.setMatrixAt(pitN++%60,m);PIT.count=Math.min(60,pitN);PIT.instanceMatrix.needsUpdate=true;}DUST.add(a.x,a.y+.02,a.z,(Math.random()-.5)*.3,.3,(Math.random()-.5)*.3,.05,.7,.16,0);}
  else if(SCI.zap%.13>.06)FLA.visible=false;if(SCI.zap>1.9){SCI.zap=0;FLA.visible=false;const r=ROCKS[S.id],e=a.rock?r.el:SOIL,big=Object.keys(e).sort((p,q)=>e[q]-e[p]).slice(0,4).map(k=>EN[k]+' '+k).join('、');
    card(`${a.rock?'石頭':'沙土'}的光譜：${big}`,(a.rock?r.t:'沙土裡看得到氫，那是沾在灰塵上的一點點水分，好奇號也量到過。')+'雷射是看不見的紅外線，亮光是燒到大約一萬度的火花。譜線的位置是真的，強弱是模擬的。',26);spectrum(e);if(!sv.zap){sv.zap=1;save();}}}
const wave=n=>n<380?[150,120,230]:n<440?[130,90,255]:n<490?[70,130,255]:n<510?[60,210,220]:n<580?[90,210,80]:n<600?[245,205,50]:n<645?[250,140,50]:n<700?[235,70,50]:[170,60,60];
function spectrum(e){const c=$('#spec'),x=c.getContext('2d'),W=c.width,H=c.height,X=n=>18+(n-240)/620*(W-36),B=H-36;c.hidden=false;x.clearRect(0,0,W,H);x.fillStyle='#2b1712';x.fillRect(0,0,W,H);const all={...e,O:.55,C:.35},Y=new Float32Array(W);
  for(const k in all)for(const[n,h]of LINES[k]||[]){const p=X(n);for(let i=Math.max(0,p-14|0);i<Math.min(W,p+14);i++)Y[i]+=all[k]*h*1/(1+((i-p)/1.5)**2);}
  for(let i=18;i<W-18;i++){const y=Math.min(1,Math.sqrt(Y[i])*.9*(Y[i]>.02)+Y[i]*.02+.012+Math.random()*.012)*(B-38),n=240+(i-18)/(W-36)*620;x.fillStyle=`rgb(${wave(n)})`;x.fillRect(i,B-y,1,y);}
  x.font='700 25px "Barlow Condensed",sans-serif';x.textAlign='center';x.fillStyle='#ffd9b8';for(const n of[300,400,500,600,700,800])x.fillText(n,X(n),H-8);x.textAlign='right';x.fillText('nm',W-6,H-8);
  x.textAlign='center';x.fillStyle='#fff6ec';x.font='700 31px "Barlow Condensed","Noto Sans TC",sans-serif';const used=[];for(const k of Object.keys(all).sort((a,b)=>all[b]-all[a])){let q=(LINES[k]||[]).map(([n,h])=>[X(n),h]);for(const[p,h]of q){if(used.some(([a,b])=>Math.abs(a-p)<32))continue;const y=B-Math.min(1,Math.sqrt(all[k]*h)*.9)*(B-38)-7;x.fillText(k,p,Math.max(26,y));used.push([p,y]);break;}}}

/* ---------- 鑽孔 ---------- */
const HOLE={l:[],m:null,s:null},TIP=[.329,.191],ARM={S:[.823,1.342],a:.819,b:.753},DX=.277,DZ=2.2,ang=[0,0,0];
/* 手臂兩節要轉幾度，鑽頭才會朝下碰到（高 y、前 z） */
function armIK(y,z){const wy=y+TIP[1],wz=z-TIP[0],dy=wy-ARM.S[0],dz=wz-ARM.S[1],d=cl(Math.hypot(dy,dz),.1,ARM.a+ARM.b-.002),t=Math.atan2(dz,dy),k=Math.acos(cl((ARM.a**2+d*d-ARM.b**2)/(2*ARM.a*d),-1,1)),a1=t-k,e=[ARM.S[0]+ARM.a*Math.cos(a1),ARM.S[1]+ARM.a*Math.sin(a1)],a2=Math.atan2(wz-e[1],wy-e[0]),u=a1-Math.PI/2,f=a2-u;return[u,f,Math.PI/2-u-f];}
function setArm(a){R.arm.forEach((o,i)=>o.rotation.x=ang[i]=a[i]);}
/* 鑽頭正下方的地面，換算成車身座標的高度 */
function drillAt(){R.g.updateMatrixWorld(true);let y=0;for(let i=0;i<4;i++){_v.set(DX,y,DZ);R.body.localToWorld(_v);_v.y=roadH(_v.x,_v.z);const w=_o.copy(_v);R.body.worldToLocal(w);y=w.y;}_v.set(DX,y,DZ);R.body.localToWorld(_v);return{y,x:_v.x,h:roadH(_v.x,_v.z),z:_v.z};}
function drill(){if(DR.on||SCI.zap)return;if(SCI.drill){drillStop();return;}if(R.v.length()>.4){pop('先把車停下來，再鑽孔');return;}_p.set(0,1,0).applyQuaternion(R.q);if(R.on<4||_p.y<.88){pop('這裡太斜了，找平一點的地方再鑽');return;}const a=drillAt();if(Math.abs(a.y)>.34){pop('前面的地面高低差太大，換個地方鑽');return;}
  SCI.drill=.001;SCI.at=a;SCI.view=view;if(view===1){view=0;camUI();}camOK=false;$('#card').hidden=true;document.body.classList.add('drill');$('#sX').textContent='收手臂';}
function drillStop(){if(SCI.drill<7.6){SCI.drill=7.6;SCI.stop=!SCI.got;SCI.from=[...ang];}}
function drillEnd(){SCI.drill=0;setArm([0,0,0]);view=SCI.view||0;camOK=false;document.body.classList.remove('drill');sciLabels();camUI();if(!SCI.stop&&SCI.got){sv.tube=(sv.tube||0)+1;save();const sand=G.S.dark&&albedo(SCI.at.x,SCI.at.z)<.35;card(`第 ${sv.tube} 支樣本`,(sand?'這裡是沙地，裝到的是一管深色的沙。':'鑽到一根粗 1.3 公分、長 6 公分的石芯。')+ROCKS[S.id].c+(sv.tube===1?'洞口的粉是灰色的，因為火星只有表面那層灰塵是紅的。':sv.tube===43?'真的毅力號一共帶了 43 支管子，你也裝滿了！':'真的毅力號一共帶了 43 支管子。'),20);beep();}SCI.got=SCI.stop=false;}
const mix3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*smooth(0,1,k));
/* 0～2.4 秒伸過去，～3.4 放下，～6.6 鑽，～7.6 抬起來，～9.8 收回 */
function drillStep(dt){const t0=SCI.drill,t=SCI.drill+=dt;const a=SCI.at=t<3.4||!SCI.got?Object.assign(SCI.at,drillAt()):SCI.at,up=.26,at=h=>armIK(a.y+h,DZ);
  if(t<2.4)setArm(mix3([0,0,0],at(up),t/2.4));else if(t<3.4)setArm(at(up*(1-smooth(0,1,t-2.4))));
  else if(t<6.6){if(!SCI.got&&t>4.2){SCI.got=true;hole(a);}setArm(at(-.012*(t-3.4)/3.2+.0025*Math.sin(t*90)));if(Math.floor(t0*14)!==Math.floor(t*14)){tick(95+Math.random()*25,.07,.32);DUST.add(a.x+(Math.random()-.5)*.08,a.h+.03,a.z+(Math.random()-.5)*.08,(Math.random()-.5)*.5,.35+Math.random()*.3,(Math.random()-.5)*.5,.09,1.1,.22,0);}for(const h of HOLE.l)if(h.a===a.id)h.g.scale.setScalar(cl((t-4)/2.4,.15,1));}
  else if(t<7.6){setArm(at(-.012+(up+.012)*smooth(0,1,t-6.6)));SCI.from=[...ang];}else if(t<9.8)setArm(mix3(SCI.from,[0,0,0],(t-7.6)/2.2));else drillEnd();}
function hole(a){a.id=(a.id||0)+Math.random();const g=new T.Group(),n=landN(a.x,a.z,V3(),.12),r=.1,c=new T.CircleGeometry(r,28),p=c.attributes.position;for(let i=1;i<p.count;i++){const w=i/28*6.2832,k=1+.13*Math.sin(w*2+a.x)+.09*Math.sin(w*3+a.z)+.05*Math.sin(w*7);p.setXY(i,p.getX(i)*k,p.getY(i)*k);}const A=new T.Mesh(c,HOLE.m[0]),B=new T.Mesh(new T.CircleGeometry(.0135,18),HOLE.m[1]);A.receiveShadow=true;B.position.z=.004;B.renderOrder=2;A.renderOrder=1;g.add(A,B);g.position.set(a.x,a.h+.012,a.z);g.quaternion.setFromUnitVectors(V3(0,0,1),n);HOLE.s.add(g);HOLE.l.push({g,a:a.id});if(HOLE.l.length>16)HOLE.s.remove(HOLE.l.shift().g);}
function drillCamera(){const a=SCI.at,s=innerWidth<innerHeight?1.35:1;_v.set(DX-1.75*s,0,DZ+1.55*s);R.body.localToWorld(_v);CAM.position.set(_v.x,Math.max(landH(_v.x,_v.z)+.45,a.h+.95*s),_v.z);CAM.lookAt(a.x+(R.p.x-a.x)*.16,a.h+.42,a.z+(R.p.z-a.z)*.16);}

/* ---------- 共用 ---------- */
function sciLabels(){for(const[q,t,k]of[['#sC','相機','E'],['#sP','拍照','P'],['#sL','雷射','L'],['#sX','鑽孔','X']]){const b=$(q);b.replaceChildren(t);if(!touch)b.append(' ',el('kbd','',k));}}
function sciStep(dt){if(SCI.zap)zapStep(dt);if(SCI.drill)drillStep(dt);else{const k=R.v.length()<.3&&!DR.on?Math.sin(time*.3)*.4:0,h=R.mast.rotation;h.y+=(k-h.y)*Math.min(1,dt*1.5);}}
function sciReset(){SCI.zap=0;if(FLA)FLA.visible=false;if(SCI.drill){SCI.stop=true;drillEnd();}for(const h of HOLE.l)HOLE.s.remove(h.g);HOLE.l=[];pitN=0;if(PIT)PIT.count=0;}
