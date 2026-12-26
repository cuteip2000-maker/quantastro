/* 太空站的樣子：四個艙房排成一直線，往 -z 走。沒有天花板，鏡頭從上面看進來；擋在鏡頭和人中間的牆會自動收起來。 */
const RW=7,RD=13,WH=4.2,DW=1.5,Zc=k=>-k*RD-RD/2,Z0=k=>-k*RD;
let R3,scene,cam,hemi,sunL,lamp,alarmL,earth,walls=[],solids=[],doors=[],upd=[],SV={};
const RT=[['#e9dcc4','#f0a43a'],['#dfe8dc','#3fa66a'],['#d8e2ee','#3a7fd6'],['#eadccf','#e8552e']];
const plane=(w,h)=>new T.PlaneGeometry(w,h);
function mesh(list,m=CLAY,sh=true){const o=new T.Mesh(merge(list),m);o.castShadow=sh&&m===CLAY;o.receiveShadow=m===CLAY;return o;}
const glowT=()=>glowT.t||(glowT.t=canvasTex(64,64,(c)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}));
function halo(col,s,x,y,z){const o=new T.Sprite(new T.SpriteMaterial({map:glowT(),color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));o.scale.setScalar(s);o.position.set(x,y,z);return o;}
/* 畫著字或圖示的小螢幕，內容可以換 */
function screen(w,h,px=128){const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(plane(w,h),new T.MeshBasicMaterial({map:t}));m.draw=f=>{const x=c.getContext('2d');x.save();x.scale(px,px);x.textAlign='center';x.textBaseline='middle';f(x,w,h);x.restore();t.needsUpdate=true;};return m;}
/* solid：[x1,x2,z1,z2,高度] */
const block=(x,z,w,d,h=2)=>solids.push([x-w/2,x+w/2,z-d/2,z+d/2,h]);
function wallG(axis,p){let w=walls.find(q=>q.axis===axis&&q.p===p);if(!w){w={axis,p,g:new T.Group()};walls.push(w);scene.add(w.g);}return w.g;}

function initStation(cv){
  R3=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();scene.background=new T.Color('#071a26');cam=new T.PerspectiveCamera(50,1,.1,600);
  hemi=new T.HemisphereLight('#fff6e6','#5b7f92',1.6);sunL=new T.DirectionalLight('#fff0d8',2);sunL.castShadow=true;sunL.shadow.mapSize.set(1536,1536);Object.assign(sunL.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:50});sunL.shadow.bias=-.0006;sunL.shadow.normalBias=.03;scene.add(hemi,sunL,sunL.target);
  lamp=new T.SpotLight('#ffe9bd',0,17,.62,.55,1.1);scene.add(lamp,lamp.target);alarmL=new T.PointLight('#ff3b1f',0,26,1.2);scene.add(alarmL);
  space();for(let k=0;k<4;k++)room(k);end();room0();room1();room2();room3();hull();}

function space(){const n=1500,P=new Float32Array(n*3),C=new Float32Array(n*3),r=rng(5),v=new T.Vector3(),c=new T.Color();for(let i=0;i<n;i++){v.set(r()-.5,r()-.5,r()-.5).normalize().multiplyScalar(420);P.set([v.x,v.y,v.z],i*3);c.set(['#ffffff','#ffe3b8','#bfe4ff'][r()*3|0]).multiplyScalar(.35+r()*.65);C.set([c.r,c.g,c.b],i*3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));scene.add(new T.Points(g,new T.PointsMaterial({size:2.6,sizeAttenuation:false,vertexColors:true})));
  const im=new Image(),t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;im.onload=()=>{t.needsUpdate=true;};im.src=EARTH;
  earth=new T.Mesh(new T.SphereGeometry(95,72,48),new T.MeshBasicMaterial({map:t}));earth.position.set(40,-150,-70);earth.rotation.set(.5,2.1,.25);scene.add(earth);
  /* 大氣邊緣 */
  const at2=new T.Mesh(new T.SphereGeometry(99.5,64,40),new T.ShaderMaterial({transparent:true,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false,vertexShader:'varying vec3 n;varying vec3 p;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 n;varying vec3 p;void main(){float f=pow(clamp(-dot(n,p),0.,1.)*3.2,1.6);gl_FragColor=vec4(.35,.72,1.,1.)*min(f,1.)*.9;}'}));at2.position.copy(earth.position);scene.add(at2);upd.push((t,dt)=>earth.rotation.y+=dt*.004);}

function room(k){const zc=Zc(k),[base,acc]=RT[k],g=new T.Group();scene.add(g);
  const ft=canvasTex(512,512,(c,w)=>{c.fillStyle=mix(base,'#7f93a0',.35);c.fillRect(0,0,w,w);for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=i*256,y=j*256;c.fillStyle=mix(base,'#8a9ca8',(i+j)%2?.22:.34);c.beginPath();c.roundRect(x+5,y+5,246,246,20);c.fill();c.fillStyle='#ffffff20';c.beginPath();c.roundRect(x+13,y+13,230,10,5);c.fill();c.fillStyle='#2b404c40';for(const[a,b]of[[26,30],[230,30],[26,230],[230,230]]){c.beginPath();c.arc(x+a,y+b,6,0,7);c.fill();}}},true);ft.repeat.set(3.5,3.25);
  const f=new T.Mesh(plane(RW*2,RD),new T.MeshPhongMaterial({map:ft,shininess:40,specular:'#26323a'}));f.rotation.x=-Math.PI/2;f.position.z=zc;f.receiveShadow=true;g.add(f);
  /* 走道：從門到門的色帶 */
  const L=[];for(const s of[-1,1])L.push([box(.12,.02,RD-.6),acc,at(s*1.45,.012,zc)]);g.add(mesh(L,CLAY,false));
  for(const s of[-1,1]){const W=wallG('x',s*RW),B=[],G=[];for(let i=0;i<4;i++){const z=zc+(i-1.5)*RD/4,big=k===2&&(i===1||i===2);
      if(big){B.push([rbox(.3,1,RD/4-.06,.08),base,at(s*(RW+.15),.5,z)],[rbox(.3,.6,RD/4-.06,.08),base,at(s*(RW+.15),WH-.3,z)],[rbox(.34,2.7,.22,.08),CR,at(s*(RW+.13),2.3,z+(i===1?-1:1)*(RD/8-.11))]);}
      else{B.push([rbox(.3,WH,RD/4-.06,.1),base,at(s*(RW+.15),WH/2,z)],[rbox(.14,WH-1.5,RD/4-.6,.06),mix(base,'#ffffff',.45),at(s*(RW+.02),WH/2+.35,z)],[rbox(.16,.16,RD/4-.9,.05),acc,at(s*(RW-.03),.75,z)]);}}
    B.push([box(.36,.34,RD),DK,at(s*(RW+.1),.17,zc)],[rbox(.6,.24,RD,.08),CR,at(s*(RW+.12),WH+.06,zc)]);G.push([box(.05,.07,RD-.5),'#ffffff',at(s*(RW-.05),.4,zc)]);
    W.add(mesh(B));const st=mesh(G,new T.MeshBasicMaterial({color:acc}),false);W.add(st);(SV.strip=SV.strip||[]).push({m:st.material,k,c:new T.Color(acc)});}
  bulk(k);}
/* 隔艙的牆和門：第 k 面在艙房 k 的入口，k=4 是最後面 */
function bulk(k){const z=Z0(k),W=wallG('z',z),c=RT[Math.min(k,3)][0],B=[];const seg=(x1,x2,y1,y2,col=c)=>B.push([rbox(x2-x1,y2-y1,.4,.1),col,at((x1+x2)/2,(y1+y2)/2,z)]);
  const open=k>0&&k<4;if(open){seg(-RW-.3,-DW-.25,0,WH);seg(DW+.25,RW+.3,0,WH);seg(-DW-.3,DW+.3,3.05,WH);for(const s of[-1,1]){B.push([rbox(.4,3.2,.62,.12),CR,at(s*(DW+.2),1.6,z)]);for(let i=0;i<3;i++)B.push([rbox(1.45,WH-1.4,.5,.06),mix(c,'#ffffff',.45),at(s*(2.72+i*1.6),WH/2+.35,z)]);}
    B.push([rbox(3.8,.42,.66,.12),CR,at(0,3.12,z)]);solids.push([-9,-DW,z-.3,z+.3,9],[DW,9,z-.3,z+.3,9]);}
  else{for(let i=0;i<4;i++){const x=(i-1.5)*3.5;B.push([rbox(3.46,WH,.4,.1),c,at(x,WH/2,z)],[rbox(2.7,WH-1.5,.5,.06),mix(c,'#ffffff',.45),at(x,WH/2+.35,z)]);}}
  B.push([rbox(RW*2+.8,.24,.7,.08),CR,at(0,WH+.06,z)]);W.add(mesh(B));
  if(open){const d={k,l:0,on:0,g:[]};for(const s of[-1,1]){const p=mesh([[rbox(DW+.02,2.95,.2,.07),'#5b6d78',at(0,1.48,0)],[rbox(DW-.4,1.1,.26,.06),'#6f838f',at(0,.85,0)],[rbox(DW-.4,1.0,.26,.06),'#6f838f',at(0,2.15,0)],[rbox(.14,2.8,.28,.04),'#f0a43a',at(-s*(DW/2-.1),1.48,0)],...[0,1,2,3].map(i=>[box(.15,.26,.285),'#33434f',at(-s*(DW/2-.1),.45+i*.68,0,1,1,1)])]);p.position.set(s*DW/2,0,z);W.add(p);d.g.push(p);}
    const lm=new T.MeshBasicMaterial({color:'#ff3b1f'});for(const q of[-1,1]){const l=new T.Mesh(rbox(1.1,.16,.06,.03),lm);l.position.set(0,3.12,z+q*.36);W.add(l);}d.lm=lm;d.solid=[-DW,DW,z-.3,z+.3,9];solids.push(d.solid);doors[k]=d;}}
function end(){bulk(4);solids.push([-9,9,-4*RD-.4,-4*RD+.3,9],[-9,9,-.3,.4,9],[-9,-RW+.1,-60,4,9],[RW-.1,9,-60,4,9]);}
/* 外殼和太陽能板，標題畫面會看到 */
function hull(){const B=[[rbox(RW*2+1.4,1.1,RD*4+1.4,.4),'#cfd6d8',at(0,-.62,-RD*2)],[rbox(RW*2-2,.9,RD*4-2,.3),DK,at(0,-1.5,-RD*2)]],S=[];for(let k=0;k<4;k++)B.push([rbox(RW*2+1.8,.4,.8,.12),RT[k][1],at(0,-.6,Zc(k))]);
  for(const s of[-1,1])for(const z of[-10,-42]){B.push([cyl(.22,.22,7),'#e6e2d6',at(s*11,-.8,z,1,1,1,0,0,1.5708)]);for(let i=0;i<4;i++){const x=s*(15.5+i*4.6);B.push([rbox(4.4,.14,10,.05),'#efe7d6',at(x,-.8,z)]);for(let a=0;a<3;a++)for(let b=0;b<7;b++)S.push([box(1.3,.05,1.28),(a+b)%2?'#1f5fae':'#2a74c9',at(x+(a-1)*1.4,-.7,z+(b-3)*1.38)]);}}
  scene.add(mesh(B,CLAY,false),mesh(S,CLAY,false));}

/* ---- 可以操作的東西 ---- */
/* 線索板：發光的平板，屬於你的會變黃色 */
const CL=[[],[],[],[]],LK=[[],[]];let PN=[];
function tablet(k,i,x,y,z,ry,stand){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;const b=[[rbox(.78,.58,.08,.05),CR,at(0,0,0)],[rbox(.2,.06,.1,.02),OR,at(0,.31,0)]];g.add(mesh(b));const s=screen(.64,.44,160);s.position.z=.046;g.add(s);const h=halo('#ffd23f',2.2,0,0,.1);g.add(h);scene.add(g);
  if(stand){const st=mesh([[cyl(.34,.42,.12),DK,at(x,.06,z)],[cyl(.07,.09,y-.3),CR2,at(x,(y-.3)/2,z)]]);scene.add(st);block(x,z,.6,.6);}
  let beam=null;if(k===2){beam=new T.Mesh(new T.CylinderGeometry(.34,.5,1,18,1,true),new T.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));scene.add(beam);}
  g.rotation.x=stand?-.35:0;return CL[k][i]={beam,g,s,h,x,y,z,k,i,st:''};}
function drawTablet(c,mode){if(c.st===mode)return;c.st=mode;const col={mine:'#ffd23f',other:'#5d7684',read:'#58c98a'}[mode];c.s.draw((x,w,h)=>{x.fillStyle=mode==='mine'?'#4a3200':'#10222d';x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle=col;x.lineWidth=.035;if(mode==='other'){x.fillRect(w/2-.09,h/2-.03,.18,.14);x.beginPath();x.arc(w/2,h/2-.03,.06,Math.PI,0);x.stroke();}else if(mode==='read'){x.lineWidth=.05;x.beginPath();x.moveTo(w/2-.1,h/2);x.lineTo(w/2-.02,h/2+.08);x.lineTo(w/2+.12,h/2-.09);x.stroke();}else{x.font=`900 .34px ${FONT}`;x.scale(1,1);x.fillText('!',w/2,h/2+.02);}});c.h.material.color.set(col);c.h.material.opacity=mode==='mine'?1:.35;}
function locker(k,i,x,z,ry){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;const a=RT[k][1];g.add(mesh([[rbox(1.2,2.3,.1,.04),CR2,at(0,1.2,-.36)],[rbox(.1,2.3,.8,.04),CR,at(-.56,1.2,0)],[rbox(.1,2.3,.8,.04),CR,at(.56,1.2,0)],[rbox(1.24,.12,.84,.05),CR,at(0,2.36,0)],[rbox(1.24,.16,.84,.05),DK,at(0,.08,0)],[box(1,.05,.6),CR2,at(0,.85,0)]]));
  const d=new T.Group();d.position.set(-.56,0,.4);d.add(mesh([[rbox(1.1,2.1,.08,.035),a,at(.56,1.2,0)],[rbox(.8,.7,.1,.04),mix(a,'#ffffff',.25),at(.56,1.75,.01)],[rbox(.8,.9,.1,.04),mix(a,'#ffffff',.25),at(.56,.75,.01)],[rbox(.08,.34,.12,.03),CR,at(1,1.25,.07)]]));g.add(d);wallG('x',Math.sign(x)*RW).add(g);const s=Math.abs(Math.sin(ry))>.5;block(x,z,s?.9:1.3,s?1.3:.9);
  LK[k][i]={d,x:x+Math.sin(ry)*.9,z:z+Math.cos(ry)*.9,cx:x+Math.sin(ry)*.08,cz:z+Math.cos(ry)*.08,ry,k,i,a:0,junk:null};}
const crate=(x,y,z,s,c,ry=0)=>[[rbox(s,s,s,.08),c,at(x,y+s/2,z,1,1,1,0,ry)],[rbox(s*1.03,s*.16,s*1.03,.04),CR,at(x,y+s*.5,z,1,1,1,0,ry)],[rbox(s*.3,s*.3,s*1.05,.03),DK,at(x,y+s*.5,z,1,1,1,0,ry)]];
function panelMark(k,x,z,y=2.9){const s=new T.Group();s.add(new T.Mesh(cone(.26,.46,4),new T.MeshPhongMaterial({color:'#ffd23f',emissive:'#c78a00',flatShading:true})));s.children[0].rotation.x=Math.PI;s.position.set(x,y,z);scene.add(s);PN[k].mark=s;upd.push(t=>{s.position.y=y+Math.sin(t*3)*.12;s.rotation.y=t*1.5;});}

function room0(){const zc=Zc(0),W=wallG('x',-RW);
  /* 配電盤：左邊四個線頭，右邊四顆行星 */
  W.add(mesh([[rbox(.5,2.9,4.6,.12),DK,at(-6.7,1.75,zc)],[rbox(.12,2.5,4.2,.05),'#1b2a33',at(-6.42,1.8,zc)],[rbox(.9,.3,4.6,.1),OR,at(-6.6,.35,zc)]]));block(-6.6,zc,1.1,4.7);
  SV.sock=[0,1,2,3].map(i=>{const y=2.75-i*.63;W.add(mesh([[cyl(.17,.17,.2),WIRES[i][1],at(-6.32,y,zc+1.75,1,1,1,0,0,1.5708)],[cyl(.2,.2,.08),CR,at(-6.36,y,zc+1.75,1,1,1,0,0,1.5708)]]));const p=new T.Mesh(ball,new T.MeshPhongMaterial({emissiveIntensity:.35}));p.scale.setScalar(.2);p.position.set(-6.22,y,zc-1.65);W.add(p);const r=new T.Mesh(tor(1.5,.14),new T.MeshBasicMaterial({color:'#cdb27a'}));r.rotation.x=1.2;r.scale.z=.3;p.add(r);return p;});SV.cable=[null,null,null,null];SV.wall0=W;
  PN[0]={x:-5.4,z:zc};panelMark(0,-5.9,zc,3.75);
  /* 電池架和發電線圈 */
  const E=wallG('x',RW),B=[],G=[];for(const z of[zc-1.5,zc+1.5]){B.push([rbox(1,2.6,2.3,.1),DK,at(6.4,1.3,z)]);for(let i=0;i<3;i++)for(let j=0;j<3;j++){B.push([cyl(.24,.24,.62),CR,at(5.88,.55+i*.78,z-.7+j*.7)],[cyl(.25,.25,.12),OR,at(5.88,.86+i*.78,z-.7+j*.7)]);G.push([cyl(.25,.25,.14),'#ffffff',at(5.88,.5+i*.78,z-.7+j*.7)]);}block(6.2,z,1.3,2.4);}E.add(mesh(B));SV.bat=mesh(G,new T.MeshBasicMaterial({color:'#4a2018'}),false);E.add(SV.bat);
  const coil=mesh([[cyl(1,1.15,.3),DK,at(0,.15,0)],[cyl(.24,.24,1.5),CR,at(0,.9,0)],...[0,1,2,3].map(i=>[tor(.55-i*.06,.09),OR,at(0,.55+i*.3,0,1,1,1,1.5708)]),[ball,CR,at(0,1.8,0,.32)]]);coil.position.set(3.2,0,zc-3.6);scene.add(coil);block(3.2,zc-3.6,1.9,1.9);SV.spark=halo('#ffd98a',3,3.2,1.8,zc-3.6);SV.spark.material.opacity=0;scene.add(SV.spark);
  scene.add(mesh([...crate(4.9,0,zc+5.1,1,OR2,.2),...crate(3.7,0,zc+5.3,.8,TE,-.3),...crate(4.8,1,zc+5.1,.62,CR2,.5),...crate(-3.4,0,zc-5.3,.9,TE,.15)]));block(4.9,zc+5.1,1.2,1.2);block(3.7,zc+5.3,.9,.9);block(-3.4,zc-5.3,1,1);
  locker(0,0,-6.4,zc+4.6,1.5708);locker(0,1,-6.4,zc-4.6,1.5708);locker(0,2,6.4,zc-4.4,-1.5708);locker(0,3,6.4,zc+3.5,-1.5708);}

function room1(){const zc=Zc(1),E=wallG('x',RW),W=wallG('x',-RW),B=[],G=[];
  /* 四個閥門 */
  B.push([rbox(.5,2.9,5.6,.12),DK,at(6.7,1.6,zc)],[pipe([[6.3,.5,zc-2.7],[6.3,.5,zc+2.7]],.16),CR2]);SV.wheel=[0,1,2,3].map(i=>{const z=zc-2.1+i*1.4;B.push([pipe([[6.3,.5,z],[6.2,1.1,z],[6.3,2.9,z]],.13),CR2],[rbox(.3,.5,.5,.06),VALVES[i][1],at(6.25,.95,z)]);const w=mesh([[tor(.42,.075),VALVES[i][1],at(0,0,0)],[ball,CR,at(0,0,0,.13)],...[0,1,2].map(a=>[box(.8,.08,.06),VALVES[i][1],at(0,0,0,1,1,1,0,0,a*Math.PI/3)])]);w.rotation.y=-Math.PI/2;w.position.set(5.92,1.6,z);E.add(w);const s=screen(.5,.42);s.rotation.y=-Math.PI/2;s.position.set(6.12,2.5,z);E.add(s);w.scr=s;return w;});
  E.add(mesh(B));block(6.4,zc,1.5,5.7);PN[1]={x:5.1,z:zc};panelMark(1,5.7,zc,3.6);
  /* 植物架 */
  const P=[],r=rng(8);for(const z of[zc-1.8,zc+1.8]){for(let i=0;i<3;i++){P.push([rbox(1.1,.12,3,.05),CR,at(-6.3,.35+i*.95,z)],[rbox(.9,.16,2.8,.06),SO,at(-6.3,.46+i*.95,z)]);G.push([box(.7,.04,2.7),'#ff9fd0',at(-6.3,1.2+i*.95,z)]);for(let j=0;j<6;j++){const x=-6.3+(r()-.5)*.4,q=z-1.2+j*.48;for(let a=0;a<4;a++)P.push([ball,r()>.5?GR:GR2,at(x+Math.cos(a*1.6)*.12,.68+i*.95+r()*.06,q+Math.sin(a*1.6)*.12,.1,.15,.1)]);if(j%2&&i<2)P.push([ball,RED,at(x+.1,.72+i*.95,q,.08)]);}}for(const s of[-1,1])P.push([rbox(1.1,3,.1,.04),CR,at(-6.3,1.5,z+s*1.5)]);block(-6.3,z,1.3,3.2);}
  W.add(mesh(P));SV.grow=mesh(G,new T.MeshBasicMaterial({vertexColors:true}),false);W.add(SV.grow);
  /* 水槽：修好才會冒泡 */
  SV.tank=[];for(const x of[-3.4,3.4]){const z=zc-4.6;scene.add(mesh([[cyl(.85,.95,.4,26),DK,at(x,.2,z)],[cyl(.9,.85,.35,26),CR,at(x,2.95,z)],[tor(.78,.07),TE,at(x,.45,z,1,1,1,1.5708)],[cyl(.2,.2,.5),OR,at(x,3.3,z)]]));const w=new T.Mesh(cyl(.72,.72,2.1,26),new T.MeshPhongMaterial({color:'#45c7dd',transparent:true,opacity:.5,emissive:'#0d5f78',shininess:120,specular:'#ffffff',depthWrite:false}));w.position.set(x,1.55,z);scene.add(w);const b=[...Array(9)].map((_,i)=>{const o=new T.Mesh(LOWB,new T.MeshBasicMaterial({color:'#d8fbff'}));o.scale.setScalar(.04+r()*.05);scene.add(o);return[o,x+(r()-.5)*.9,z+(r()-.5)*.9,r()*2];});SV.tank.push(...b);block(x,z,1.7,1.7);}
  upd.push(t=>{const on=SV.stage>1;for(const[o,x,z,p]of SV.tank){o.visible=on;const y=(t*.7+p)%1.9;o.position.set(x+Math.sin(t*3+p*9)*.04,.65+y,z);}});
  scene.add(mesh([...crate(-3.2,0,zc+4.7,.9,GR,.2),...crate(3.4,0,zc+5,.9,TE,-.2),...crate(3.4,.9,zc+5,.6,OR,.4)]));block(-3.2,zc+4.7,1,1);block(3.4,zc+5,1,1);
  locker(1,0,-6.4,zc+4.9,1.5708);locker(1,1,-6.4,zc-4.9,1.5708);locker(1,2,6.4,zc+4.6,-1.5708);locker(1,3,6.4,zc-4.6,-1.5708);
  /* 缺氧時的紅霧 */
  SV.fog=[...Array(14)].map(()=>{const s=halo('#c2452c',5+r()*3,(r()-.5)*12,.6+r()*1.2,zc+(r()-.5)*11);s.material.blending=T.NormalBlending;s.material.opacity=.2;scene.add(s);return s;});}

function room2(){const zc=Zc(2),B=[];
  B.push([cyl(1.5,1.8,.35,30),DK,at(0,.18,0)],[cyl(.7,1,.5,24),CR,at(0,.5,0)],[cyl(1.65,1.4,.22,32),CR,at(0,.85,0)],[tor(1.6,.07),BLU,at(0,.96,0,1,1,1,1.5708)]);const tb=mesh(B);tb.position.set(3.4,0,zc);scene.add(tb);block(3.4,zc,2.9,2.9,.9);
  const gl=new T.Mesh(new T.CircleGeometry(1.45,40),new T.MeshBasicMaterial({color:'#0f3f63'}));gl.rotation.x=-Math.PI/2;gl.position.set(3.4,.975,zc);scene.add(gl);
  const H=SV.holo=new T.Group();H.position.set(3.4,2.35,zc);scene.add(H);H.dots={};const cone1=new T.Mesh(new T.CylinderGeometry(1.75,1.3,2.5,40,1,true),new T.MeshBasicMaterial({color:'#49b4ff',transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));cone1.position.set(3.4,2.2,zc);scene.add(cone1);
  for(let a=0;a<6;a++)for(let b=0;b<5;b++){const o=new T.Mesh(LOWB,new T.MeshBasicMaterial({color:'#2f6d9c'}));o.position.set((a-2.5)*.5,(2-b)*.42,0);o.scale.setScalar(.035);H.add(o);H.dots['ABCDEF'[a]+(b+1)]=o;}
  upd.push(t=>H.rotation.y=Math.sin(t*.4)*.5);PN[2]={x:3.4,z:zc,r:2.9};panelMark(2,3.4,zc,4.1);
  /* 駕駛座和儀表 */
  const W=wallG('x',-RW),D=[],G=[],r=rng(4);for(const z of[zc-1.7,zc+1.7]){D.push([rbox(1.2,.9,2.6,.1),CR,at(-6.3,.45,z)],[rbox(1,.12,2.5,.05),DK,at(-6.2,.96,z,1,1,1,0,0,-.2)]);for(let i=0;i<16;i++)G.push([rbox(.1,.05,.1,.02),['#ffd23f','#58d0ff','#ff7a4a','#7be08a'][r()*4|0],at(-6.5+(i%4)*.18,1.06-(i%4)*.036,z-.9+(i>>2)*.55,1,1,1,0,0,-.2)]);D.push([cyl(.3,.36,.4),DK,at(-4.7,.2,z)],[rbox(.8,.2,.8,.09),BLU,at(-4.7,.55,z)],[rbox(.2,1.1,.8,.09),BLU,at(-4.3,1.15,z,1,1,1,0,0,-.12)]);block(-6.3,z,1.3,2.8);block(-4.6,z,1,.9);}W.add(mesh(D),mesh(G,GLOW,false));
  /* 大窗戶的玻璃 */
  for(const s of[-1,1]){const g=new T.Mesh(plane(RD/2-.4,2.6),new T.MeshPhongMaterial({color:'#9fdcff',transparent:true,opacity:.13,shininess:150,specular:'#ffffff',side:T.DoubleSide,depthWrite:false}));g.rotation.y=Math.PI/2;g.position.set(s*(RW+.15),2.3,zc);wallG('x',s*RW).add(g);}
  /* 失重時飄著的東西 */
  const fl=[[...crate(0,-.4,0,.8,TE)],[...crate(0,-.3,0,.6,OR)],[[cyl(.16,.13,.34),RED,at(0,0,0)],[tor(.09,.025),RED,at(.18,0,0)]],[[rbox(.5,.68,.1,.04),BLU,at(0,0,0)],[rbox(.42,.6,.11,.02),'#ffffff',at(.02,0,.01)]],[[ball,OR,at(0,0,0,.2)],[cyl(.02,.02,.1),GR,at(0,.22,0)]],[...crate(0,-.35,0,.7,CR2)]];
  SV.float=fl.map((l,i)=>{const o=mesh(l);o.p=[[-3,2.3,4.5],[5.2,1.6,4.6],[-1.6,1.9,-1],[1.2,2.6,3.2],[-5,2.6,-4.8],[4.8,2.9,-4.6]][i];o.rest=[.4,.3,.17,.05,.2,.35][i];scene.add(o);return o;});
  upd.push((t,dt)=>{const z=SV.stage<=2?1:0;SV.zg=(SV.zg??1)+(z-(SV.zg??1))*Math.min(1,dt*2.5);SV.float.forEach((o,i)=>{const w=SV.zg;o.position.set(o.p[0],o.rest+(o.p[1]+Math.sin(t*.7+i*2)*.25-o.rest)*w,zc+o.p[2]);o.rotation.set(Math.sin(t*.3+i)*w*1.2,i+t*.2*w,Math.cos(t*.25+i*2)*w);});});}

function room3(){const zc=Zc(3),W=wallG('z',Z0(4)),z=Z0(4);
  /* 逃生艙：牆上的圓形艙門 */
  W.add(mesh([[tor(1.65,.3,6.2832,12,40),OR,at(0,1.9,z+.35)],[cyl(1.6,1.6,.3,40),CR,at(0,1.9,z+.3,1,1,1,1.5708)],[tor(1.05,.09),TE,at(0,1.9,z+.47)],[cyl(.62,.62,.12,30),'#123243',at(0,1.9,z+.46,1,1,1,1.5708)],[tor(.62,.08),DK,at(0,1.9,z+.5)],...[...Array(12)].map((_,i)=>[ball,DK,at(Math.cos(i*Math.PI/6)*1.65,1.9+Math.sin(i*Math.PI/6)*1.65,z+.62,.1)]),...[-1,1].flatMap(s=>[[rbox(1.6,2.8,.5,.12),DK,at(s*4.6,1.6,z+.4)],[pipe([[s*2,.5,z+.5],[s*2.8,.35,z+.7],[s*3.8,.6,z+.6]],.14),ME],[pipe([[s*2,3.2,z+.5],[s*2.8,3.5,z+.7],[s*3.8,2.7,z+.6]],.14),RED]])]));
  SV.hatch=halo('#ffcf7a',5,0,1.9,z+.9);W.add(SV.hatch);
  /* 啟動台 */
  const c=mesh([[rbox(3.4,.9,1.1,.12),CR,at(0,.45,0)],[rbox(3.2,.16,1.1,.06),DK,at(0,.98,.0,1,1,1,.22)]]);c.position.set(-4.3,0,zc-1.5);c.rotation.y=.35;scene.add(c);block(-4.3,zc-1.5,3.4,1.7);SV.btn=STEPS.map((s,i)=>{const b=new T.Mesh(cyl(.17,.2,.14),new T.MeshPhongMaterial({color:s[1],emissive:s[1],emissiveIntensity:.1}));b.position.set(-1.25+i*.5,1.1,.05);b.rotation.x=.22;c.add(b);return b;});PN[3]={x:-3.9,z:zc-.2,r:2.4};panelMark(3,-4.3,zc-1.5,2.9);
  /* 集合圈 */
  const p=SV.pad=new T.Group();p.position.set(0,.02,Z0(4)+3.1);const rg=new T.Mesh(new T.RingGeometry(1.75,2.05,48),new T.MeshBasicMaterial({color:'#5d7684',transparent:true})),fi=new T.Mesh(new T.CircleGeometry(1.75,48),new T.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:0}));rg.rotation.x=fi.rotation.x=-Math.PI/2;p.add(rg,fi);p.rg=rg;p.fi=fi;scene.add(p);
  scene.add(mesh([...crate(5.4,0,zc+4.6,1.1,OR,.1),...crate(5.5,0,zc+3,.9,CR2,.4),...crate(5.3,1.1,zc+4.6,.7,RED,.5),...crate(-5.6,0,zc+4.8,1,TE,.2)]));block(5.4,zc+4.6,1.3,1.3);block(5.5,zc+3,1.1,1.1);block(-5.6,zc+4.8,1.2,1.2);}

/* 每一局：把線索放好 */
function layout(P){for(const l of CL){for(const c of l){scene.remove(c.g);if(c.beam)scene.remove(c.beam);}l.length=0;}for(const o of SV.stands||[])scene.remove(o);solids=solids.filter(s=>!s.tmp);const n0=scene.children.length,s0=solids.length;
  const pos=[[[4.6,1.3,1.9],[2.9,1.3,-1.1]],[[-3.9,1.3,1.2],[2.6,1.3,2]],[[-5.2,3.7,4.7],[5.3,3.9,4.2],[-2.6,3.9,-4.6],[5,3.6,-4.7]],[[-4.8,1.3,2.4],[4.9,1.3,.6],[4.9,1.3,-3.9],[-2.6,1.3,4.7]]];
  for(let k=0;k<4;k++){let a=0;for(let i=0;i<4;i++){const h=P[k].lock[i-2];if(k<2&&i>1){const L=LK[k][h],c=tablet(k,i,L.cx,1.25,L.cz,L.ry,false);c.lk=h;c.ax=L.x;c.az=L.z;}else{const[x,y,z]=pos[k][a++];tablet(k,i,x,y,Zc(k)+z,0,k!==2);}}}
  for(const s of solids.slice(s0))s.tmp=1;SV.stands=scene.children.slice(n0).filter(o=>!CL.flat().some(c=>c.g===o||c.beam===o));
  P[0].pl.forEach((p,i)=>{const o=SV.sock[i];o.material.color.set(PLANETS[p].c);o.material.emissive.set(PLANETS[p].c);o.children[0].visible=!!PLANETS[p].ring;});SV.st=[];}
/* 把謎題現在的狀態畫到場景裡 */
function showState(k,v){const s=v+'';if(SV.st[k]===s)return;SV.st[k]=s;const zc=Zc(0);
  if(k===0)for(let i=0;i<4;i++){const o=SV.cable[i];if(o){SV.wall0.remove(o);o.geometry.dispose();SV.cable[i]=null;}if(v[i]<0)continue;const y=2.75-i*.63,y2=2.75-v[i]*.63;SV.cable[i]=mesh([[pipe([[-6.25,y,zc+1.75],[-6.0,y-.1,zc+1.2],[-5.95-.04*i,(y+y2)/2-.28,zc],[-6.0,y2-.1,zc-1.1],[-6.2,y2,zc-1.6]],.065,30,7),WIRES[i][1]]]);SV.wall0.add(SV.cable[i]);}
  if(k===1)SV.wheel.forEach((w,i)=>{w.to=v[i]*.7;w.scr.draw((x,a,b)=>{x.fillStyle='#10222d';x.fillRect(0,0,a,b);x.fillStyle='#ffe9b0';x.font=`900 .34px ${FONT}`;x.fillText(v[i]||'0',a/2,b/2+.02);});});
  if(k===2)for(const n in SV.holo.dots){const on=v.includes(n),o=SV.holo.dots[n];o.scale.setScalar(on?.1:.035);o.material.color.set(on?'#fff0b0':'#3f86b8');}
  if(k===3)SV.btn.forEach((b,i)=>b.material.emissiveIntensity=v.includes(i)?.9:.08);}

/* 每一格：燈光跟著電力，門跟著進度，擋路的牆收起來 */
let pow=1;
function stationFrame(t,dt,me,stage,title){SV.stage=stage;const on=title||stage>0?1:0;pow+=(on-pow)*Math.min(1,dt*1.8);const fl=on&&pow<.96?(Math.sin(t*47)>0?1:.45):1,p=pow*fl;
  hemi.intensity=.16+1.49*p;sunL.intensity=.12+1.9*p;lamp.intensity=(1-pow)*60;const emer=!title&&stage<4?1:0,pu=.5+.5*Math.sin(t*3.2),k=cl(Math.floor(-me.z/RD),0,3);
  alarmL.intensity=emer*(stage===0?4+7*pu:stage===1&&k===1?6+12*pu:0);alarmL.position.set(0,3.8,Zc(k));
  for(const s of SV.strip){const ok=title||s.k<stage||(s.k===3&&stage>3);s.m.color.copy(s.c).multiplyScalar(ok?1:stage===0?.22+.2*pu:.45+.3*pu);if(!ok&&stage<=s.k&&s.k===k)s.m.color.lerp(RC,.6);}
  SV.bat.material.color.set(on?'#8dff9a':'#5a2018');SV.spark.material.opacity=p*(.35+.25*Math.sin(t*9));SV.grow.material.color.setScalar(title||stage>1?1:.3);
  for(const f of SV.fog){const a=title||stage>1?0:.2;f.material.opacity+=(a-f.material.opacity)*Math.min(1,dt*1.5);f.visible=f.material.opacity>.01;}
  SV.wheel.forEach(w=>w.rotation.z+=((w.to||0)-w.rotation.z)*Math.min(1,dt*8));
  for(let i=1;i<4;i++){const d=doors[i],o=title||stage>=i?1:0;d.on+=(o-d.on)*Math.min(1,dt*2.4);d.g[0].position.x=-DW/2-d.on*(DW-.08);d.g[1].position.x=DW/2+d.on*(DW-.08);d.lm.color.set(o?'#6dff8c':pu>.5?'#ff3b1f':'#8a1f10');d.solid[4]=d.on>.6?-9:9;}
  const f=SV.pad;f.rg.material.color.set(stage===4?'#ffd23f':'#5d7684');f.fi.material.opacity=stage===4?.18+.14*pu:0;SV.hatch.material.opacity=stage===4||title?.7+.3*pu:.12;
  for(const w of walls){const c=w.axis==='x'?cam.position.x:cam.position.z,m=w.axis==='x'?me.x:me.z;w.g.visible=title?!(w.axis==='x'&&(c-w.p)*w.p>0)&&!(w.axis==='z'&&w.p===0):(c-w.p)*(m-w.p)>=0;}
  sunL.position.set(me.x+7,17,me.z+8);sunL.target.position.set(me.x,0,me.z-1);for(const f of upd)f(t,dt);}
const RC=new T.Color('#ff3b1f');
/* 碰撞：把圓柱從方塊裡推出來；回傳腳下的高度 */
function collide(o,r=.42){let fl=0;for(const[a,b,c,d,h]of solids){if(h<0)continue;const x=cl(o.x,a,b),z=cl(o.z,c,d),dx=o.x-x,dz=o.z-z,q=dx*dx+dz*dz;if(q>=r*r)continue;if(o.y>=h-.25){fl=Math.max(fl,h);continue;}
    if(q>1e-6){const l=Math.sqrt(q);o.x=x+dx/l*r;o.z=z+dz/l*r;}else{const m=[[o.x-a,-1,0],[b-o.x,1,0],[o.z-c,0,-1],[d-o.z,0,1]].sort((p,q)=>p[0]-q[0])[0];o.x+=m[1]*(m[0]+r);o.z+=m[2]*(m[0]+r);}}
  return fl;}
