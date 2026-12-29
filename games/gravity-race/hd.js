/* 高畫質：岩石裂紋、粗糙度、縫隙變暗、輪廓光、火焰發光、電影感色調。目前火星和木衛二賽道有。
   「順暢」就是原來的畫面，兩邊用同一份場景，只換材質和最後的處理，所以比賽中也能切換。 */
const HD={on:false,time:{value:0}},HDL={
 mars:{hemi:['#ffc9a8','#6a2c16',1.45],li:3.5,light:'#fff0e0',sun:[.6,.3,.55],sky:['#93573f','#c98260','#e6ab86'],sc:1.7,fog:['#d8906a',70,620],rim:'#ffd2a0',dust:[.45,.19,.08],ct:0},
 europa:{hemi:['#7fa6dc','#2c4766',.62],li:4.1,light:'#f4f8ff',sun:[.62,.33,-.42],sky:['#020309','#040712','#081022'],sc:1.6,rim:'#8fc4ff',dust:[.62,.75,.86],ct:1}},HDOK=()=>!!(W&&HDL[W.def.id]);
const hdTex={};function hdT(k){if(!hdTex[k]){const t=hdTex[k]=new T.TextureLoader().load(HDTEX[k]);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;}return hdTex[k];}
const RIM={value:new T.Color('#ffd2a0')},DUST={value:new T.Vector3()},SUNV={value:new T.Vector3(0,1,0)};

/* 共用的片段程式：從三個方向貼凹凸圖（形狀再複雜也不會拉長） */
const TRI=`uniform sampler2D tK,tS,tI;uniform vec3 uRim,uSun,uDust;varying vec3 vW,vO;
vec4 tri(sampler2D t,vec3 p,vec3 w,out vec3 d){vec3 a=texture2D(t,p.zy).xyz,b=texture2D(t,p.xz).xyz,c=texture2D(t,p.xy).xyz;vec2 x=a.xy*2.-1.,y=b.xy*2.-1.,z=c.xy*2.-1.;d=vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z;return vec4(a.z*w.x+b.z*w.y+c.z*w.z);}
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
`;
const KIND={
 /* 木衛二的冰原：光滑的裸冰會反光，蓋著霜的地方是霧的；裸冰看得到冰裡面的裂紋 */
 iceGround:`float D=length(vViewPosition),nr=1.-smoothstep(16.,70.,D),fr=1.-smoothstep(45.,190.,D),st=smoothstep(.1,.38,1.-wn.y);float a1=tri(tI,vW*.03,w,d1).x,a2=tri(tK,vW*.05,w,d2).x,a3=tri(tS,vW.zyx*.33,w,d3).x;
  float big=texture2D(tK,vW.xz*.0052).z,frost=clamp(smoothstep(.5,.74,big+(a2-.6)*.35)+st*.55,0.,1.);wn=normalize(wn+(d1*mix(.8,.5,frost)*(1.-st*.8)+d2*mix(.05,.95,st))*fr+d3*.32*nr*frost);
  vec3 V=normalize(cameraPosition-vW);vec2 po=V.xz/max(V.y,.22);float deep=texture2D(tI,(vW.xz-po*1.5)*.055+.37).z;deep=mix(.72,deep,fr);vec3 v0=diffuseColor.rgb;float red=smoothstep(-.18,.16,v0.r-v0.b);
  vec3 ice=mix(vec3(.4,.62,.74),vec3(.035,.15,.27),smoothstep(.3,.85,deep))*mix(.75,1.15,big),k=mix(ice,vec3(.62,.74,.85),frost);k=mix(k,vec3(.3,.1,.05)*mix(.7,1.3,a2),red*mix(.75,.5,frost));
  diffuseColor.rgb=k*mix(mix(.42,.95,max(st,1.-fr)),1.12,smoothstep(.1,.85,a1))*mix(mix(.85,.32,st),1.16,smoothstep(.25,.8,a2))*mix(1.,mix(.8,1.1,a3),nr*frost);roughnessFactor=mix(mix(.17,.3,1.-deep),.94,max(frost,red*.8));`,
 /* 冰做的賽道：車輪壓過的地方磨得很亮，兩邊積霜 */
 iceRoad:`float D=length(vViewPosition),nr=1.-smoothstep(18.,75.,D),lt=abs(vMapUv.x-.5)*24.,on=1.-smoothstep(7.2,8.6,lt);float a1=tri(tI,vW*.07,w,d1).x,a2=tri(tS,vW.zyx*.4,w,d2).x,pat=texture2D(tK,vW.xz*.017).z;
  float frost=clamp(smoothstep(4.4,8.,lt)*.8+smoothstep(.62,.8,pat)*.55,0.,1.),tr=(exp(-pow((lt-1.35)*1.5,2.))+exp(-pow((lt-4.2)*1.4,2.))*.8)*on;frost*=1.-tr*.75;wn=normalize(wn+d1*.16*(1.-tr*.6)*nr+d2*.24*nr*frost);
  vec3 V=normalize(cameraPosition-vW);vec2 po=V.xz/max(V.y,.2);float deep=texture2D(tI,(vW.xz-po*.7)*.09).z;vec3 k=diffuseColor.rgb*mix(1.,.62,on*(1.-frost));k+=vec3(.2,.36,.44)*(1.-smoothstep(.25,.8,deep))*(1.-frost)*on*.55;
  k=mix(k,vec3(.58,.72,.83),frost*mix(.8,.42,on)*mix(1.,.45,smoothstep(6.9,7.1,lt)*(1.-smoothstep(7.95,8.1,lt))))*mix(1.,.72,tr);diffuseColor.rgb=k*mix(.7,1.06,smoothstep(.1,.8,a1))*mix(1.,.5,smoothstep(10.4,12.1,lt)*(1.-step(12.25,lt)));roughnessFactor=mix(mix(.26,.13,tr),.9,frost);`,
 /* 冰柱和冰塊：背光的時候會透出藍光，底部靠近地面的地方變暗 */
 ice:`float a1=tri(tI,vO*.23,w,d1).x,a2=tri(tK,vO*.31,w,d2).x;wn=normalize(wn+d1*.22+d2*.12);float hi=smoothstep(-.2,3.6,vO.y),frost=smoothstep(.35,.95,wn.y+(a2-.6)*.8)*.8;vec3 V=normalize(cameraPosition-vW);
  diffuseColor.rgb=mix(mix(vec3(.05,.2,.33),vec3(.3,.56,.72),hi*.6+(1.-a1)*.5),vec3(.72,.83,.92),frost)*mix(.35,1.,smoothstep(-.1,.9,vO.y))*mix(.75,1.08,a2);roughnessFactor=mix(.14,.8,frost);
  float bk=pow(clamp(dot(-V,uSun)*.5+.5,0.,1.),2.);glow=vec3(.05,.22,.36)*(.18+1.25*bk)*(1.-frost*.7)*mix(.5,1.25,hi)*mix(.7,1.2,a1);`,
 berg:`float a1=tri(tK,vW*.17,w,d1).x,a2=tri(tI,vW*.12,w,d2).x;wn=normalize(wn+d1*.8+d2*.3);float frost=smoothstep(.15,.7,wn.y+(a1-.6)*.7);diffuseColor.rgb=mix(vec3(.12,.3,.42),vec3(.68,.8,.9),frost)*mix(.45,1.15,a1)*mix(.4,1.,smoothstep(-.3,.4,vO.y));roughnessFactor=mix(.32,.92,frost);vec3 V=normalize(cameraPosition-vW);glow=vec3(.03,.12,.2)*(1.-frost)*pow(clamp(dot(-V,uSun)*.5+.5,0.,1.),2.);`,
 /* 平的地方是沙，陡的地方是岩石 */
 ground:`float st=smoothstep(.1,.32,1.-wn.y);float a1=tri(tS,vW*.07,w,d1).x,a2=tri(tK,vW*.045,w,d2).x,a3=tri(tS,vW.zyx*.31,w,d3).x;float nr=1.-smoothstep(25.,90.,length(vViewPosition));
  float fr=1.-smoothstep(50.,190.,length(vViewPosition));a1=mix(.62,a1,fr);
  wn=normalize(wn+mix(d1*.95*fr+d3*.45*nr,d2*1.25,st));float ao=mix(mix(.62,1.22,a1)*mix(1.,mix(.72,1.2,a3),nr),mix(.3,1.38,a2),st);vec3 k=diffuseColor.rgb;float big=texture2D(tK,vW.xz*.004).z;
  k=mix(mix(k,vec3(.56,.2,.085),.6)*mix(.78,1.28,big),mix(k,vec3(.42,.12,.05),.55)*(.8+.35*sin(vW.y*1.3+a2*3.)),st);diffuseColor.rgb=k*ao;roughnessFactor=mix(.95,.78,st);`,
 /* 岩壁：一層一層的顏色，越靠近地面越暗 */
 cliff:`float a1=tri(tK,vW*.052,w,d1).x,a2=tri(tK,vW.yzx*.17+.3,w,d2).x;float nr=1.-smoothstep(40.,170.,length(vViewPosition));wn=normalize(wn+d1*1.35+d2*.6*nr);
  float s=vW.y*.42+a1*1.1+sin(vW.x*.05)*.8+sin(vW.z*.043)*.8,b=.5+.5*sin(s*2.1),c=.5+.5*sin(s*.83+1.7);vec3 k=mix(vec3(.34,.085,.035),vec3(.6,.2,.075),b);k=mix(k,vec3(.72,.34,.18),smoothstep(.72,.98,c)*.75);k=mix(k,vec3(.68,.31,.14),smoothstep(.55,.9,vN2.y)*.8);
  diffuseColor.rgb=k*mix(.26,1.36,a1)*mix(1.,mix(.6,1.25,a2),nr)*mix(.5,1.,smoothstep(.0,.3,vO.y));roughnessFactor=mix(.92,.7,a1);`,
 rock:`float a1=tri(tK,vW*.16,w,d1).x;wn=normalize(wn+d1*1.1);diffuseColor.rgb=mix(vec3(.38,.1,.045),vec3(.62,.24,.1),smoothstep(.1,.9,wn.y*.6+a1*.5))*mix(.3,1.35,a1)*mix(.45,1.,smoothstep(-.3,.35,vO.y));roughnessFactor=.82;`,
 /* 路面：壓實的泥土，中間有輪胎痕 */
 road:`float a1=tri(tK,vW*.13,w,d1).x,a2=tri(tS,vW.zyx*.4,w,d2).x;float nr=1.-smoothstep(18.,70.,length(vViewPosition));wn=normalize(wn+d1*.2+d2*.34*nr);float lt=abs(vMapUv.x-.5)*24.,on=1.-smoothstep(7.2,8.6,lt),dust=smoothstep(3.6,7.4,lt)*texture2D(tK,vW.xz*.021).z,tr=exp(-pow((lt-1.35)*1.7,2.))+exp(-pow((lt-4.2)*1.6,2.))*.7;
  vec3 k=diffuseColor.rgb;k=mix(k,vec3(.5,.18,.08),mix(.75,dust*.85,on));k*=mix(1.,.62,tr*on*(.6+.4*texture2D(tS,vec2(vMapUv.x*9.,vMapUv.y*.4)).z));diffuseColor.rgb=k*mix(.62,1.22,a1)*mix(1.,mix(.8,1.12,a2),nr)*mix(1.,.55,smoothstep(10.6,12.1,lt)*(1.-step(12.25,lt)));roughnessFactor=mix(.93,.66,tr*on);`,
 rail:`float a1=tri(tK,vW*.35,w,d1).x;wn=normalize(wn+d1*.3);float g=smoothstep(.55,.2,a1);diffuseColor.rgb=mix(diffuseColor.rgb,uDust*.92,g*.7+.25*texture2D(tS,vW.xy*.1+vW.z*.1).z)*mix(.75,1.1,a1);roughnessFactor=mix(.45,.9,g);`,
 /* 車子：灰色的零件是金屬，深色的是橡膠，其他是烤漆；底部和縫隙變暗，邊緣沾一點沙 */
 car:`vec3 v0=diffuseColor.rgb;float mx=max(v0.r,max(v0.g,v0.b)),mn=min(v0.r,min(v0.g,v0.b)),sa=(mx-mn)/max(mx,.001),me=(1.-smoothstep(.36,.46,sa))*smoothstep(.13,.2,mx)*(1.-smoothstep(.5,.6,mx)),rb=1.-smoothstep(.1,.15,mx);
  vec3 q=vO;float a1=tri(tK,q*.42+.2,w,d1).x;wn=normalize(wn+d1*mix(mix(.05,.16,me),.02,rb));float dirt=smoothstep(.62,.25,a1)*smoothstep(1.3,.2,vO.y)*.6*(1.-rb*.8);diffuseColor.rgb=mix(v0,uDust,dirt)*mix(.42,1.,smoothstep(-.6,.55,normalize(wn).y+.35))*mix(.8,1.08,a1);
  metalnessFactor=me*(1.-dirt)*.92;roughnessFactor=clamp(mix(mix(mix(mix(.36,.6,smoothstep(.3,.6,mn)),.42,me),.92,rb),.95,dirt)+(.62-a1)*.2,.3,1.);rimK=1.-rb*.85;`,
 fur:`diffuseColor.rgb*=mix(.55,1.05,smoothstep(-.8,.4,wn.y));roughnessFactor=.72;`,
 plain:`float a1=tri(tK,vW*.3,w,d1).x;wn=normalize(wn+d1*.14);diffuseColor.rgb*=mix(.7,1.08,a1)*mix(.6,1.,smoothstep(-.7,.3,wn.y));roughnessFactor=.6;`};
const hdMats={};let envT=null;const envs={};
function hdMat(kind,o={}){if(hdMats[kind]&&!o.map)return hdMats[kind];const ic=/^ice|berg/.test(kind),rim=kind==='car'||kind==='fur'?.62:kind==='cliff'||kind==='rock'?.16:.1,m=new T.MeshStandardMaterial({vertexColors:!o.map,roughness:.9,metalness:0,envMapIntensity:0,...o});
  if(kind==='car'||kind==='rail'||kind==='plain'||ic){m.envMap=envT;m.envMapIntensity=kind==='car'?.55:ic?1:.3;m.userData.env=1;}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tK:{value:hdT('rock')},tS:{value:hdT('sand')},tI:{value:hdT('ice')},uRim:RIM,uSun:SUNV,uDust:DUST});
    s.vertexShader='varying vec3 vW,vO;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 w4=vec4(transformed,1.);vO=transformed;\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;');
    s.fragmentShader=TRI+s.fragmentShader.replace('#include <normal_fragment_maps>',`float rimK=1.;vec3 glow=vec3(0.);vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix)),vN2=wn,d1=vec3(0.),d2=d1,d3=d1;vec3 w=pow(abs(wn),vec3(5.));w/=w.x+w.y+w.z;{${KIND[kind]}}normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
     .replace('#include <emissivemap_fragment>',`{totalEmissiveRadiance+=glow;float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2);totalEmissiveRadiance+=uRim*f*rimK*${rim.toFixed(2)}*(.35+.65*smoothstep(-.3,.6,dot(vN2,uSun)))*.75;}`).replace('#include <opaque_fragment>','outgoingLight*=min(1.,1.3/max(.001,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))));\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>'hd-'+kind;if(!o.map)hdMats[kind]=m;return m;}

/* 有層次的岩壁：一層凸、一層凹，柱狀的大裂縫，底下是碎石坡 */
function cliffGeo(seed){const r=rng(seed),n=noise2(seed),NA=60,NH=34,g=new T.CylinderGeometry(1,1,1,NA,NH,true),top=new T.CircleGeometry(1,NA,0,6.2832),p=g.attributes.position,lay=Array.from({length:9},()=>[(r()-.5)*.17,.5+r()]),sx=1.05+r()*.3,off=r()*6,cols=Array.from({length:13},()=>[r()*6.283,.09+r()*.13,.05+r()*.13]);
  const rad=(a,y)=>{const c=Math.cos(a),s=Math.sin(a);let q=1.02-.1*y+.24*Math.pow(Math.max(0,1-y*3.6),2);const t=y*9,i=Math.min(8,Math.floor(t)),f=smooth(.78,1,t-i);q+=lerp(lay[i][0],lay[Math.min(8,i+1)][0],f)*smooth(.1,.3,y);
    q+=(n(c*1.6+9,s*1.6+9)-.5)*.5+(n(c*4.5+30+i*.35,s*4.5+30)-.5)*.17+(n(c*11+60,s*11+60+y*7)-.5)*.07;for(const[b,wd,dp]of cols){const d=Math.abs(mod(a-b+Math.PI,6.2832)-Math.PI);q-=dp*(1-smooth(wd*.3,wd,d))*smooth(.12,.32,y);}return Math.max(.45,q);};
  const hTop=a=>.93+(n(Math.cos(a)*2+70,Math.sin(a)*2+70)-.5)*.2;
  for(let i=0;i<p.count;i++){const y=p.getY(i)+.5,a=Math.atan2(p.getX(i),p.getZ(i)),q=rad(a+off,y);p.setXYZ(i,Math.sin(a)*q*sx,y*hTop(a),Math.cos(a)*q);}
  const tp=top.attributes.position;const V=[],I=[],R=5;for(let j=0;j<=R;j++)for(let i=0;i<NA;i++){const a=i/NA*6.2832,k=1-j/R,q=rad(a+off,1)*k;V.push(Math.sin(a)*q*sx,hTop(a)*k+(1-k)*(.96+(n(j*3,i*.2)-.5)*.04),Math.cos(a)*q);}
  for(let j=0;j<R;j++)for(let i=0;i<NA;i++){const u=j*NA+i,v=j*NA+(i+1)%NA;I.push(u,v,u+NA,v,v+NA,u+NA);}const cap=new T.BufferGeometry();cap.setAttribute('position',new T.Float32BufferAttribute(V,3));cap.setIndex(I);cap.computeVertexNormals();
  /* 接縫兩邊的方向要一樣，才不會有一條線 */
  g.computeVertexNormals();const nn=g.attributes.normal;for(let j=0;j<=NH;j++){const a=j*(NA+1),b=a+NA;for(const k of['X','Y','Z']){const v=(nn['get'+k](a)+nn['get'+k](b))/2;nn['set'+k](a,v);nn['set'+k](b,v);}}
  return merge([[g,'#ffffff'],[cap,'#ffffff']]);}
/* 有稜有角的石頭：拿一顆球用很多平面去切 */
function boulderGeo(seed){const r=rng(seed),g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,v=new T.Vector3(),pl=Array.from({length:15},()=>{const a=r()*6.283,y=r()*1.9-.9,s=Math.sqrt(Math.max(0,1-y*y));return[new T.Vector3(Math.cos(a)*s,y,Math.sin(a)*s).normalize(),.62+r()*.3];});
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let q=1.15;for(const[n,h]of pl){const d=v.dot(n);if(d>.05)q=Math.min(q,h/d);}p.setXYZ(i,v.x*q*1.35,Math.max(-.4,v.y*q),v.z*q*1.1);}g.computeVertexNormals();return merge([[g,'#ffffff']]);}

/* 蓋好火星之後呼叫：放進高畫質專用的岩壁和石頭，和原本的互相切換 */
function hdWorld(w){w.hd=null;const id=w.def.id;if(!HDL[id])return;envT=envs[id]=envs[id]||envMake(id);for(const k in hdMats)if(hdMats[k].userData.env)hdMats[k].envMap=envT;RIM.value.set(HDL[id].rim);DUST.value.set(...HDL[id].dust);const A=[],B=[],tag=w.tag;
  if(id==='europa')return hdEuropa(w,A,B,tag);
  tag.ground.userData.hi=hdMat('ground');tag.road.userData.hi=hdMat('road',{map:tag.road.material.map,side:T.DoubleSide});tag.rail.userData.hi=hdMat('rail',{map:tag.rail.material.map,side:T.DoubleSide});
  const split=(L,n,f,mat)=>{for(let k=0;k<n;k++){const m=many(w.g,geoc(f.name+k,()=>[[f(k*7+3),'#ffffff']]),L.filter((_,i)=>i%n===k),mat);if(m){m.visible=false;B.push(m);}}};
  split(tag.mesaL.map(([x,y,z,s,r0,sy])=>[x,y,z,s*.98,r0,sy*1.02]),4,cliffGeo,hdMat('cliff'));split(tag.rockL,4,boulderGeo,hdMat('rock'));A.push(tag.mesa,tag.rock);
  for(const m of tag.wall)m.userData.hi=hdMat('rock');
  w.g.traverse(o=>{if(o.material===CLAY&&!A.includes(o))o.userData.hi=hdMat('plain');});w.hd={A,B};}
/* 一叢冰柱：六角形的柱子，頂端削尖，每一面都是平的才會閃 */
function shardGeo(seed){const r=rng(seed+50),L=[],n=5+Math.floor(r()*3);for(let i=0;i<n;i++){const a=i/n*6.283+r()*.8,big=i===0,h=big?4.6+r()*1.2:1.3+r()*2,q=big?.8:.32+r()*.3,g=new T.CylinderGeometry(q*.82,q,h,6,1,true),t=new T.ConeGeometry(q*.82,q*(1.5+r()),6,1,true);t.translate((r()-.5)*q*.5,h/2+t.parameters.height/2,0);
  /* 尖端歪一點，底邊仍要接在柱子上 */{const p=t.attributes.position,c=g.attributes.position;for(let k=0;k<p.count;k++)if(p.getY(k)<h/2+.01){const j=k%7;p.setXYZ(k,c.getX(j),h/2,c.getZ(j));}}
  const lean=big?.08:.3+r()*.35,d=big?0:.75+r()*.35,m=at(Math.sin(a)*d,h*.42-.5,Math.cos(a)*d,1,1,1,Math.cos(a)*lean,0,-Math.sin(a)*lean);for(const x of[g,t]){const f=x.toNonIndexed();f.computeVertexNormals();L.push([f,'#ffffff',m]);}}return merge(L);}
/* 貼地的暗影：石頭、冰柱和房子碰到地面的地方比較暗，看起來才不會浮著 */
const SHADE=new T.MeshBasicMaterial({map:canvasTex(64,64,(c,a)=>{const g=c.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'rgba(4,14,30,.8)');g.addColorStop(.5,'rgba(4,14,30,.45)');g.addColorStop(1,'rgba(4,14,30,0)');c.fillStyle=g;c.fillRect(0,0,a,a);}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),BQ=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
function blobs(w,L){const im=new T.InstancedMesh(BQ,SHADE,L.length),o=new T.Object3D(),n=new T.Vector3(),up=new T.Vector3(0,1,0),h=w.hgt;L.forEach(([x,z,q],i)=>{const e=Math.max(1,q*.6);n.set(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize();o.position.set(x,h(x,z),z).addScaledVector(n,.14);o.quaternion.setFromUnitVectors(up,n);o.scale.setScalar(q);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.frustumCulled=false;im.renderOrder=1;im.visible=false;w.g.add(im);return im;}
/* 有亂流的木星：條紋被雜訊攪動，太陽照不到的那一側是暗的 */
const JUP=new T.ShaderMaterial({fog:false,uniforms:{tK:{value:null},uSun:SUNV},vertexShader:'varying vec3 o,n;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 o,n;uniform sampler2D tK;uniform vec3 uSun;void main(){float lo=atan(o.x,o.z),la=o.y;vec2 u=vec2(lo*.62,la*1.1);float a=textureLod(tK,u*vec2(.35,1.3),3.).z-.62,b=textureLod(tK,u*vec2(1.1,3.6)+a*.25,1.5).z-.62,y=la+a*.05+b*.022;
 float s=sin(y*19.)+.6*sin(y*37.+1.3)+.35*sin(y*71.+.4)+b*1.5;vec3 c=mix(vec3(.4,.17,.075),vec3(.8,.62,.42),smoothstep(-1.1,.9,s));c=mix(c,vec3(.92,.84,.7),smoothstep(.75,1.7,s));c=mix(c,vec3(.5,.36,.27),smoothstep(.55,.95,abs(la))*.8);
 vec2 g=vec2(mod(lo-PH+3.14159,6.28318)-3.14159,(la+.36)*2.1);float e=length(g*vec2(1.,1.35));c=mix(c,vec3(.88,.74,.56),smoothstep(.36,.27,e));c=mix(c,vec3(.62,.19,.08)*(1.+.25*sin(e*46.)),smoothstep(.245,.2,e));
 float l=smoothstep(-.12,.75,dot(n,uSun));gl_FragColor=vec4(c*(.012+1.05*l),1.);
#include <colorspace_fragment>
}`.replace('PH','(PHA)').replace('PHA','-2.75')});
function hdEuropa(w,A,B,tag){JUP.uniforms.tK.value=hdT('rock');
  tag.ground.userData.hi=hdMat('iceGround');tag.road.userData.hi=hdMat('iceRoad',{map:tag.road.material.map,side:T.DoubleSide});tag.rail.userData.hi=hdMat('rail',{map:tag.rail.material.map,side:T.DoubleSide});for(const m of tag.wall)m.userData.hi=hdMat('berg');
  const split=(L,n,f,mat)=>{for(let k=0;k<n;k++){const m=many(w.g,geoc(f.name+k,()=>[[f(k*7+3),'#ffffff']]),L.filter((_,i)=>i%n===k),mat);if(m){m.visible=false;B.push(m);}}};
  split(tag.iceL,4,shardGeo,hdMat('ice'));split(tag.rockL,4,boulderGeo,hdMat('berg'));A.push(tag.ice,tag.rock);
  B.push(blobs(w,[...tag.iceL.map(e=>[e[0],e[2],e[3]*2.5]),...tag.rockL.map(e=>[e[0],e[2],e[3]*2.1]),...tag.base]));tag.planet.userData.hi=JUP;
  w.g.traverse(o=>{if(o.material===CLAY&&!A.includes(o))o.userData.hi=hdMat('plain');});w.hd={A,B};}
const ENV={mars:[[0,'#b98a66'],[.38,'#f3cfa0'],[.49,'#ffe9c8'],[.51,'#8a4a2c'],[1,'#4a2012']],europa:[[0,'#05070f'],[.36,'#0b1426'],[.46,'#5d7da0'],[.5,'#c4dcf0'],[.53,'#7f9fbd'],[1,'#274460']]};
function envMake(id){const s=new T.Scene(),t=canvasTex(64,128,(c,a,b)=>{const g=c.createLinearGradient(0,0,0,b);for(const[k,v]of ENV[id])g.addColorStop(k,v);c.fillStyle=g;c.fillRect(0,0,a,b);});s.add(new T.Mesh(new T.SphereGeometry(10,24,16),new T.MeshBasicMaterial({map:t,side:T.BackSide})));
  const sun=new T.Mesh(new T.SphereGeometry(1.1,12,10),new T.MeshBasicMaterial({color:new T.Color(9,8,6.5)}));sun.position.set(...HDL[id].sun).multiplyScalar(8);s.add(sun);if(id==='europa'){const j=new T.Mesh(new T.SphereGeometry(2.2,20,14),new T.MeshBasicMaterial({color:'#c99a70'}));j.position.set(1.4,2.7,8.3);s.add(j);}const pm=new T.PMREMGenerator(R3);const e=pm.fromScene(s,.03).texture;pm.dispose();return e;}

/* 噴射火焰：中間白、外面橘，會抖動。亮度超過 1，後面的發光處理才抓得到 */
const FIRE=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:HD.time},vertexShader:'uniform float t;varying float v;varying vec3 n,e;void main(){v=uv.y;vec3 p=position;p.xz*=1.+.22*sin(v*13.+t*42.)*v;vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:'varying float v;varying vec3 n,e;uniform float t;void main(){float f=abs(dot(normalize(n),normalize(e))),a=pow(1.-v,1.5)*smoothstep(.0,.75,f);a*=.8+.2*sin(v*30.-t*60.);vec3 c=mix(vec3(3.4,.75,.1),vec3(4.2,3.2,1.9),smoothstep(.35,.95,f*(1.-v*.8)));gl_FragColor=vec4(c*a,1.);}'});
const GLOWHD=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.1,2,1.8)});
const GLASSHD=new T.MeshPhongMaterial({color:'#e8f4ff',transparent:true,opacity:.16,shininess:260,specular:'#4a4640',depthWrite:false});
/* 車底的影子，讓車子看起來踩在地上 */
const CONT=new T.MeshBasicMaterial({map:canvasTex(64,64,(c,a)=>{const g=c.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(30,8,2,.85)');g.addColorStop(.55,'rgba(30,8,2,.5)');g.addColorStop(1,'rgba(30,8,2,0)');c.fillStyle=g;c.fillRect(0,0,a,a);}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),CONTM=CONT.map,CQ=new T.PlaneGeometry(4.2,5.6);

/* 換材質。車子和風景都走這裡 */
function hdApply(root,on){root.traverse(o=>{if(!o.isMesh)return;const u=o.userData;if(u.hi){if(!u.lo)u.lo=o.material;o.material=on?u.hi:u.lo;}});}
function hdCar(k){if(k.hdDone)return;k.hdDone=1;const chars=new Set();k.d.traverse(o=>chars.add(o));if(k.ck)k.ck.g.traverse(o=>chars.add(o));k.o.traverse(o=>{if(!o.isMesh)return;if(o.material===CLAY)o.userData.hi=hdMat(chars.has(o)?'fur':'car');else if(o.material===GLOW)o.userData.hi=GLOWHD;else if(o.material===GLASS)o.userData.hi=GLASSHD;});for(const f of k.fl)for(const m of f.children)m.userData.hi=FIRE;
  k.ct=new T.Mesh(CQ,CONT);k.ct.rotation.x=-Math.PI/2;k.ct.position.y=.07;k.ct.renderOrder=1;k.o.add(k.ct);}
function setHD(want){const on=!!want&&HDOK(),L=W.L0;HD.on=on;if(W.hd){hdApply(W.g,on);for(const m of W.hd.A)m.visible=!on;for(const m of W.hd.B)m.visible=on;}
  const P=HDL[W.def.id];if(P){hemi.intensity=on?P.hemi[2]:L.hemi[2];hemi.color.set(on?P.hemi[0]:L.hemi[0]);hemi.groundColor.set(on?P.hemi[1]:L.hemi[1]);sunL.intensity=on?P.li:L.li;sunL.color.set(on?P.light:L.light);W.sunV.set(...(on?P.sun:L.sun)).normalize();SUNV.value.copy(W.sunV);
    const u=skyM.material.uniforms;u.s.value.copy(W.sunV);u.sc.value.set(L.sunC);['a','b','c'].forEach((k,i)=>u[k].value.set((on?P.sky:L.sky)[i]));if(on)u.sc.value.multiplyScalar(P.sc);const f=on?P.fog:L.fog;if(f&&scene.fog){scene.fog.color.set(f[0]);scene.fog.near=f[1];scene.fog.far=f[2];}CONT.map=P.ct?SHADE.map:CONTM;}
  hdCars();}
function hdCars(){for(const c of typeof cars==='undefined'?[]:cars){if(HD.on||c.k.hdDone){hdCar(c.k);hdApply(c.k.o,HD.on);c.k.ct.visible=HD.on;}}}

/* ---- 最後的處理：發光 + ACES 電影感色調 ---- */
let post=null;
function postMake(){const HF=T.HalfFloatType,rt=(o={})=>new T.WebGLRenderTarget(4,4,{type:HF,depthBuffer:false,...o}),mk=(f,u)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;\n'+f});
  const sc=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
  post={sc,q,cam:new T.Camera(),ok:R3.capabilities.isWebGL2&&!!(R3.extensions.has('EXT_color_buffer_float')||R3.extensions.has('EXT_color_buffer_half_float')),main:rt({depthBuffer:true,samples:4}),a:rt(),b:rt(),c:rt(),d:rt(),
   hi:mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 c=min(texture2D(t,v+o*p).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(1.35,2.4,l);}gl_FragColor=vec4(s*.25,1.);}',{t:{value:null},p:{value:new T.Vector2()}}),
   bl:mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 s=texture2D(t,v).rgb*.227;s+=(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316;s+=(texture2D(t,v+p*3.231).rgb+texture2D(t,v-p*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}',{t:{value:null},p:{value:new T.Vector2()}}),
   out:mk(`uniform sampler2D t,b,c;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 x=texture2D(t,v).rgb+texture2D(b,v).rgb*.55+texture2D(c,v).rgb*.75;x*=1.-.32*smoothstep(.45,.95,length((v-.5)*vec2(1.05,1.)));x*=.92;float m=max(x.r,max(x.g,x.b))+1e-4;x=mix(aces(x),x/m*aces(vec3(m)),.6*(1.-smoothstep(1.4,3.,m)));x=mix(vec3(dot(x,vec3(.25,.65,.1))),x,1.08);gl_FragColor=vec4(x,1.);
#include <colorspace_fragment>
}`,{t:{value:null},b:{value:null},c:{value:null}})};}
function pass(m,to){post.q.material=m;R3.setRenderTarget(to);R3.render(post.sc,post.cam);}
function draw(){HD.time.value=G%100;if(!HD.on){R3.toneMapping=T.NoToneMapping;R3.setRenderTarget(null);return R3.render(scene,cam);}if(!post)postMake();if(!post.ok){R3.toneMapping=T.ACESFilmicToneMapping;R3.toneMappingExposure=1.1;return R3.render(scene,cam);}
  const s=R3.getDrawingBufferSize(new T.Vector2()),P=post;if(P.w!==s.x||P.h!==s.y){P.w=s.x;P.h=s.y;P.main.setSize(s.x,s.y);for(const[k,n]of[['a',4],['b',4],['c',16],['d',16]])P[k].setSize(Math.max(2,s.x/n|0),Math.max(2,s.y/n|0));}
  R3.setRenderTarget(P.main);R3.render(scene,cam);const sh=R3.shadowMap.autoUpdate;R3.shadowMap.autoUpdate=false;P.hi.uniforms.t.value=P.main.texture;P.hi.uniforms.p.value.set(1/s.x,1/s.y);pass(P.hi,P.a);
  const bl=(from,to,x,y)=>{P.bl.uniforms.t.value=from.texture;P.bl.uniforms.p.value.set(x/to.width,y/to.height);pass(P.bl,to);};bl(P.a,P.b,1,0);bl(P.b,P.a,0,1);bl(P.a,P.c,1,0);bl(P.c,P.d,0,1);bl(P.d,P.c,1.6,0);bl(P.c,P.d,0,1.6);
  P.out.uniforms.t.value=P.main.texture;P.out.uniforms.b.value=P.a.texture;P.out.uniforms.c.value=P.d.texture;pass(P.out,null);R3.shadowMap.autoUpdate=sh;}
