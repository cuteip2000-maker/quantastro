/* 場景：地形、天空、紀錄點、裝飾、寶箱、特效 */
const T=THREE;
/* 讓地面往遠方彎下去，看起來像站在一顆小星球上 */
const BEND=.0016;
T.ShaderLib.depth.vertexShader=T.ShaderLib.depth.vertexShader.replace('#include <project_vertex>',T.ShaderChunk.project_vertex);
T.ShaderChunk.project_vertex=T.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;',
`#ifndef NOBEND
 mvPosition.xyz -= (viewMatrix * vec4(0.,1.,0.,0.)).xyz * dot(mvPosition.xyz,mvPosition.xyz) * ${BEND};
#endif
gl_Position = projectionMatrix * mvPosition;`);
const noBend=m=>{m.defines=Object.assign(m.defines||{},{NOBEND:1});m.fog=false;return m;};
/* 動漫畫面：明暗只分三段，再加描邊 */
const GRAD=(()=>{const t=new T.DataTexture(new Uint8Array([70,70,175,255,255,255]),6,1,T.RedFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;})();
const TOON=()=>Style.toon&&hasImg(),CLEAN=()=>(Style.toon||Style.toy)&&hasImg(); // CLEAN：動漫和卡通共用的乾淨配色
function lit(o,toon=TOON()){if(!toon)return new T.MeshStandardMaterial(o);const{roughness,metalness,flatShading,...k}=o,m=new T.MeshToonMaterial({...k,gradientMap:GRAD});m.flatShading=!!flatShading;return m;}
const mat=(c,o={})=>lit(Object.assign({color:c,roughness:Style.toy?.6:.8,metalness:0,flatShading:!(Style.toy&&hasImg())},o));
/* 描邊：把模型沿法線放大一點點，只畫背面。稜角分明的形狀改用中心往外的方向，邊線才不會裂開 */
const INK=[0,1].map(p=>{const m=new T.MeshBasicMaterial({color:'#2a1226',side:T.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;
{mat4 mm=modelViewMatrix;
#ifdef USE_INSTANCING
mm=mm*instanceMatrix;
#endif
vec3 dn=${p?'normalize(position)':'normal'};transformed+=dn*clamp(-(mm*vec4(position,1.)).z*.0021,.004,.06)/max(length(mm*vec4(dn,0.)),.001);}`);};m.customProgramCacheKey=()=>'ink'+p;return m;});
function ink(root){const L=[];root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.noInk&&(o.material.isMeshToonMaterial||o.material.isMeshStandardMaterial)&&!o.material.transparent&&o.geometry.attributes.normal)L.push(o);});
  for(const o of L){const q=new T.Mesh(o.geometry,INK[/hedron|Box/.test(o.geometry.type)?1:0]);q.userData.keep=true;o.add(q);}return root;}
const glowMat=(c,o={})=>new T.MeshBasicMaterial(Object.assign({color:c},o));
const addMat=(c,op=.5,o={})=>new T.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide},o));
/* 表面質感：用世界座標把貼圖投在三個方向上，地面、石頭、柱子都能共用，不需要攤 UV。
   貼圖只提供明暗和紋理，除以自己的平均色後再乘上原本的顏色，所以換圖也不會跑掉整體配色 */
/* 動漫的石頭：每個切面給一點不同的深淺，像手繪的色塊 */
function facet(m){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFc;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 fcw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfcw=instanceMatrix*fcw;\n#endif\nvFc=(modelMatrix*fcw).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFc;').replace('#include <color_fragment>',`#include <color_fragment>
{vec3 n=normalize(cross(dFdx(vFc),dFdy(vFc)));diffuseColor.rgb*=1.+.3*n.y+.16*sin(dot(floor(n*6.+.5),vec3(1.7,2.9,4.3)));}`);};m.customProgramCacheKey=()=>'facet';return m;}
function skin(m,tex,sc=.16,top=false){if(!tex)return m.isMeshToonMaterial&&m.flatShading?facet(m):m;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{sk:{value:tex},skP:{value:sc}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSk;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 skw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nskw=instanceMatrix*skw;\n#endif\nvSk=(modelMatrix*skw).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vSk;uniform sampler2D sk;uniform float skP;
${top===2?'vec3 skT(vec2 u){return texture2D(sk,u).rgb;}':top?'vec3 skT(vec2 u){float f=smoothstep(12.,60.,length(vSk-cameraPosition));return mix(texture2D(sk,u).rgb,texture2D(sk,u*.23+.37).rgb,.35+.45*f);}':''}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 q=vSk*skP;${top?'vec3 c=skT(q.xz);':`vec3 n=abs(normalize(cross(dFdx(vSk),dFdy(vSk))));n=pow(n,vec3(4.));n/=n.x+n.y+n.z;
vec3 c=texture2D(sk,q.zy).rgb*n.x+texture2D(sk,q.xz).rgb*n.y+texture2D(sk,q.xy).rgb*n.z;`}
c/=max(textureLod(sk,vec2(.5),12.).rgb,vec3(.02));diffuseColor.rgb*=clamp(c,0.,2.2);}`);};
  m.customProgramCacheKey=()=>'skin'+top;return m;}
const TEXL=new T.TextureLoader();
function tile(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
/* 寫實畫面的配色：跟天空圖的地平線一致 */
const LOOK={europa:{ground:['#94b4c6','#cfe2ec','#6a8ea4'],fog:'#28587f',fogD:[45,175],sun:['#dfefff',2.5],hemi:['#9cc6ea','#41607a',1.5]},io:{ground:['#a47a2c','#c9a14a','#5f4028'],fog:'#a2481c',fogD:[42,165],sun:['#ffcf9a',2.7],hemi:['#e09a6a','#5a2a20',1.7]},
 mars:{ground:['#96503a','#b26a4c','#6d3d2e'],fog:'#b8623c',fogD:[40,165],sun:['#ffdcb4',3.3],hemi:['#f0c4a6','#9a5a42',2.1]}};
/* 有圖的星球才換新材質，還沒有圖的星球維持原本的樣子 */
/* 換風格時丟掉舊風格的貼圖 */
function dropTex(){for(const k in _tx){_tx[k].dispose();delete _tx[k];}}
const hasImg=(id=W.id)=>!!(self.STAR_IMG&&STAR_IMG['ground-'+id]),_tx={};
const lookOf=id=>(self.STAR_IMG&&STAR_IMG['ground-'+id]&&(Style.look||LOOK)[id])||null;
function groundTex(id){if(!hasImg(id==='rock'||id==='metal'||id==='lava'?W.id:id))return null;if(_tx[id])return _tx[id];const im=STAR_IMG['ground-'+id];if(im)return _tx[id]=tile(TEXL.load(im));
  if(Style.toon||Style.toy)return null; // 動漫和卡通的石頭和金屬用乾淨的色塊
  // 石頭和金屬還沒有圖，先用程式畫
  const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n),h=(a,b,p,s)=>hash2(((a%p)+p)%p,((b%p)+p)%p,s),f=t=>t*t*(3-2*t);
  const nz=(u,v,p,s)=>{u*=p;v*=p;const a=Math.floor(u),b=Math.floor(v),k=f(u-a),l=f(v-b);return lerp(lerp(h(a,b,p,s),h(a+1,b,p,s),k),lerp(h(a,b+1,p,s),h(a+1,b+1,p,s),k),l);};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n,v=j/n,b=nz(u,v,4,1)*.42+nz(u,v,9,2)*.25+nz(u,v,23,3)*.17+nz(u,v,61,4)*.16,pa=u*3%1,pb=v*3%1,pe=Math.min(pa,1-pa,pb,1-pb),rv=hyp(Math.min(pa,1-pa)-.09,Math.min(pb,1-pb)-.09)<.022,k=clamp(id==='lava'?.16+b*.18+Math.pow(1-Math.min(1,Math.abs(nz(u,v,6,31)-.5)*7),3)*.8:id==='metal'?.72+(hash2(Math.floor(u*3),Math.floor(v*3),4)-.5)*.12+b*.22-Math.pow(nz(u,v,7,21),3)*.6-(pe<.025?.3:0)-(rv?.25:0):.28+b*.75-(Math.abs(nz(u,v,5,11)-.5)<.012?.2:0),0,1)*255,o=(j*n+i)*4;d.data[o]=d.data[o+1]=d.data[o+2]=k;d.data[o+3]=255;}
  x.putImageData(d,0,0);return _tx[id]=tile(new T.CanvasTexture(c));}
/* 有圖的星球：機械改用帶接縫和磨損的金屬表面 */
const realC=()=>hasImg()&&!CLEAN(); // 寫實用偏舊的配色，動漫和卡通用原本鮮明的配色
const plate=(c,sc=.33)=>hasImg()?skin(lit({color:c,roughness:.6,metalness:.1,side:T.FrontSide}),groundTex('metal'),sc):mat(c);
function mk(geo,m,x=0,y=0,z=0,p){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;if(p)p.add(o);return o;}

const renderer=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.1,900);
const hemi=new T.HemisphereLight('#fff','#888',1),sun=new T.DirectionalLight('#fff',2);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:130});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
scene.add(hemi,sun,sun.target);scene.fog=new T.Fog('#000',50,150);

/* 圓形漸層貼圖：光暈用 */
const GLOWTEX=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.3,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const halo=(c,s,op=.6)=>{const m=new T.Sprite(new T.SpriteMaterial({map:GLOWTEX,color:c,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false}));m.scale.setScalar(s);return m;};

const W={id:null,group:null,cfg:null,col:[],pools:[],anim:[],beacons:[],shield:null,dots:[]};
function hash2(x,z,s){let h=Math.sin(x*127.1+z*311.7+s*74.7)*43758.5453;return h-Math.floor(h);}
function vnoise(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-xi),v=f(z-zi);
  return lerp(lerp(hash2(xi,zi,s),hash2(xi+1,zi,s),u),lerp(hash2(xi,zi+1,s),hash2(xi+1,zi+1,s),u),v);}
function rawH(c,x,z){return c.amp*((vnoise(x*.035,z*.035,c.seed)-.5)*1.7+(vnoise(x*.09,z*.09,c.seed+3)-.5)*.6);}
function heightAt(x,z,c=W.cfg){
  if(!c||c.flat)return 0;
  let h=rawH(c,x,z);
  for(const f of c._flat){const d=hyp(x-f[0],z-f[1]);if(d<f[2]+9){const t=clamp((d-f[2])/9,0,1),k=t*t*(3-2*t);h=lerp(f[3],h,k);}}
  const e=hyp(x,z)-(c.r-13);if(e>0)h+=(1-Math.exp(-e*e/110))*(9+13*vnoise(x*.07,z*.07,c.seed+9)+5*vnoise(x*.2,z*.2,c.seed+5)); // 邊緣的環形山
  return h;}

function clearWorld(){if(!W.group)return;scene.remove(W.group);W.group.traverse(o=>{if(o.isMesh||o.isPoints||o.isInstancedMesh){if(!o.userData.keep)o.geometry.dispose();if(o.dispose)o.dispose();}});}
function buildWorld(id){
  clearWorld();Bl.zone(id);const c=ZONES[id],g=new T.Group(),rnd=RNG((c.seed||5)*97);
  Object.assign(W,{id,group:g,cfg:c,col:[],pools:[],anim:[],beacons:[],shield:null,dots:[]});scene.add(g);
  if(!c._flat){c._flat=[];const fl=c.beacons.map(b=>[b[0],b[1],7]);if(c.arena)fl.push(c.arena);if(!c.flat)c._flat=fl.map(f=>[f[0],f[1],f[2]+1,clamp(rawH(c,f[0],f[1]),-1.5,2.5)]);}
  const lk=lookOf(id)||{};renderer.toneMapping=CLEAN()?T.LinearToneMapping:T.ACESFilmicToneMapping;renderer.toneMappingExposure=CLEAN()?1:1.12;scene.fog.color.set(lk.fog||c.fog);[scene.fog.near,scene.fog.far]=lk.fogD||c.fogD;scene.background=new T.Color(c.sky[1]);
  sun.color.set((lk.sun||c.sun)[0]);sun.intensity=(lk.sun||c.sun)[1];W.sunDir=new T.Vector3(...c.sun[2]);{const h=lk.hemi||c.hemi;hemi.color.set(h[0]);hemi.groundColor.set(h[1]);hemi.intensity=h[2];}
  sky(g,c,id,rnd);
  c.flat?platform(g,c,id):terrain(g,c,id);
  if(id!=='hub')c.beacons.forEach((b,i)=>beacon(g,b[0],b[1],i));else beacon(g,c.beacons[0][0],c.beacons[0][1],0);
  if(c.arena)arena(g,c);
  ({hub:decoHub,mars:decoMars,europa:decoEuropa,io:decoIo,hole:decoHole})[id](g,c,rnd);
  if(TOON())ink(g);
  g.traverse(o=>{if(o.isMesh&&o.userData.static){o.updateMatrix();o.matrixAutoUpdate=false;}});
}
function sky(g,c,id,rnd){
  const top=new T.Color(c.sky[0]),bot=new T.Color(c.sky[1]);
  const dome=new T.Mesh(new T.SphereGeometry(600,24,16),noBend(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:top},b:{value:bot}},
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 a,b;uniform sampler2D im;uniform float on,hz;uniform vec3 tn;varying vec3 v;void main(){vec3 n=normalize(v);gl_FragColor=vec4(mix(b,a,smoothstep(-.12,.55,n.y)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
if(on>1.5){float p=asin(clamp(n.y,-1.,1.))/3.1415927,u=atan(n.x,n.z)/6.2831853*4.;u=abs(mod(u+1.,2.)-1.);float w=abs(mod(p*3.+1.5,2.)-1.);vec3 c=textureLod(im,vec2(u*.98+.01,w*.98+.01),0.).rgb;
gl_FragColor.rgb=mix(gl_FragColor.rgb,c*tn,1.-smoothstep(.3,.46,abs(p)));}
else if(on>.5){float e=asin(clamp(n.y,-1.,1.))/1.15,u=atan(n.x,n.z)/6.2831853*4.;u=abs(mod(u+1.,2.)-1.);vec3 c=textureLod(im,vec2(u*.98+.01,clamp(e*(1.-hz)/.945+hz,.004,.996)),0.).rgb;
gl_FragColor.rgb=mix(gl_FragColor.rgb,c,smoothstep(-.06,-.02,e)*(1.-smoothstep(.82,1.,e)));}}`})));
  const si=self.STAR_IMG&&STAR_IMG['sky-'+id];if(si&&lookOf(id))bot.set(lookOf(id).fog);dome.material.uniforms.im={value:null};dome.material.uniforms.on={value:0};{const l=lookOf(id)||{},v=l.sky||(id==='hole'?[.8,.45,.7]:[.5,.55,.75]);dome.material.uniforms.hz={value:l.hz||.055};dome.material.uniforms.tn={value:new T.Vector3(...v)};}if(si)TEXL.load(si,t=>{dome.material.uniforms.im.value=t;dome.material.uniforms.on.value=id==='hole'?3:id==='hub'?2:1;});
  dome.renderOrder=-10;dome.frustumCulled=false;g.add(dome);W.dome=dome;
  const n=si?0:id==='mars'?260:1300,p=new Float32Array(n*3),col=new Float32Array(n*3),cc=new T.Color();
  for(let i=0;i<n;i++){const a=rnd()*TAU,y=(c.flat?rnd()*2-1:rnd()*.95+.05),r=Math.sqrt(1-y*y);p.set([Math.cos(a)*r*560,y*560,Math.sin(a)*r*560],i*3);cc.setHSL(rnd()<.5?.6:.09,.6,.7+rnd()*.3);const b=(.35+rnd()*.65)*(id==='mars'?.6:1);col.set([cc.r*b,cc.g*b,cc.b*b],i*3);}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(p,3));sg.setAttribute('color',new T.BufferAttribute(col,3));
  const st=new T.Points(sg,noBend(new T.PointsMaterial({size:2.1,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));st.renderOrder=-9;st.frustumCulled=false;g.add(st);
  W.sky=new T.Group();g.add(W.sky);
  const ball=(r,tex,x,y,z,o={})=>{const m=new T.Mesh(new T.SphereGeometry(r,40,28),noBend(new T.MeshStandardMaterial(Object.assign({map:tex,roughness:1},o))));m.position.set(x,y,z);W.sky.add(m);return m;};
  if(id==='mars'){ball(9,mottle('#b9a393','#7d6a60'),-150,150,330);ball(4.5,mottle('#cdbfae','#8d8072'),130,200,300);}
  if(id==='europa'||id==='io'){const j=ball(id==='io'?120:92,jupiter(),id==='io'?-190:180,150,430);j.rotation.z=.12;W.anim.push(t=>j.rotation.y=t*.012);ball(6,mottle('#d9d2c6','#9a8f80'),-60,190,380);}
  if(id==='hub'){const e=ball(150,earthTex(),-60,-150,330);W.anim.push(t=>e.rotation.y=t*.01);const at=new T.Mesh(new T.SphereGeometry(156,40,28),noBend(addMat('#6fb8ff',.16,{side:T.FrontSide})));at.position.copy(e.position);W.sky.add(at);ball(16,mottle('#d8d5cf','#9c9890'),190,95,330);}
  if(id==='hole'){const h=new T.Group();h.position.set(0,95,330);h.lookAt(0,20,0);W.sky.add(h);
    const M=noBend(new T.MeshBasicMaterial({color:'#000'}));h.add(new T.Mesh(new T.SphereGeometry(52,40,28),M));
    const disk=(ri,ro,tilt,sp)=>{const m=noBend(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},ri:{value:ri},ro:{value:ro}},
      vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float t,ri,ro;varying vec2 p;void main(){float r=length(p),a=atan(p.y,p.x),k=(r-ri)/(ro-ri);float s=.55+.45*sin(r*.55+sin(a*3.+t*.6-r*.06)*1.6);s*=.7+.3*sin(a*2.-t*.8+r*.12);vec3 c=mix(vec3(1.,.93,.75),mix(vec3(1.,.5,.14),vec3(.75,.12,.42),k),smoothstep(0.,.45,k));gl_FragColor=vec4(c*1.5,s*smoothstep(0.,.05,k)*pow(1.-k,1.3)*(1.+.45*cos(a)));}'}));
      const d=new T.Mesh(new T.RingGeometry(ri,ro,96,4),m);d.rotation.x=tilt;h.add(d);W.anim.push(t=>m.uniforms.t.value=t*sp);};
    disk(60,150,1.36,1);disk(54,72,0,1.6);
    const hl=halo('#ff9a4a',420,.35);noBend(hl.material);h.add(hl);}
}
function canv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t;}
const mottle=(a,b)=>canv(256,128,(x,w,h)=>{x.fillStyle=a;x.fillRect(0,0,w,h);x.fillStyle=b;for(let i=0;i<60;i++){x.globalAlpha=.15+Math.random()*.3;x.beginPath();x.arc(Math.random()*w,Math.random()*h,2+Math.random()*14,0,TAU);x.fill();}});
const jupiter=()=>canv(512,256,(x,w,h)=>{const b=['#e9d9bf','#c99f73','#efe2cc','#b37a52','#f3e7d3','#d8b78f','#a8694a','#ecdcc2','#caa27a','#e8d8c0'];b.forEach((c,i)=>{x.fillStyle=c;x.fillRect(0,i*h/10,w,h/10+1);});
  for(let i=0;i<900;i++){x.globalAlpha=.16;x.fillStyle=Math.random()<.5?'#fff6e6':'#8a5236';const y=(Math.random()*10|0)*h/10+Math.random()*8-4;x.fillRect(Math.random()*w,y,20+Math.random()*70,1.5);}
  x.globalAlpha=1;x.fillStyle='#c2553a';x.beginPath();x.ellipse(150,h*.64,30,15,0,0,TAU);x.fill();x.strokeStyle='#f3dfc4';x.lineWidth=3;x.stroke();});
const earthTex=()=>canv(512,256,(x,w,h)=>{x.fillStyle='#2468b8';x.fillRect(0,0,w,h);const r=RNG(77);for(let i=0;i<17;i++){const cx=r()*w,cy=h*(.2+r()*.6);x.fillStyle=['#4f9a56','#7da356','#c2a567'][i%3];for(let j=0;j<16;j++){x.beginPath();x.arc(cx+(r()-.5)*80,cy+(r()-.5)*46,5+r()*15,0,TAU);x.fill();}}
  x.fillStyle='#fff';x.fillRect(0,0,w,12);x.fillRect(0,h-14,w,14);for(let i=0;i<150;i++){x.globalAlpha=.35;x.beginPath();x.ellipse(r()*w,r()*h,14+r()*34,2+r()*5,0,0,TAU);x.fill();}});

function terrain(g,c,id){
  const S=c.r*2+16,N=150,geo=new T.PlaneGeometry(S,S,N,N);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,col=new Float32Array(p.count*3),A=(lookOf(id)||c).ground.map(k=>new T.Color(k)),q=new T.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i)+(hash2(i,1,2)-.5)*.5,z=p.getZ(i)+(hash2(i,3,4)-.5)*.5;p.setX(i,x);p.setZ(i,z);p.setY(i,heightAt(x,z,c));}
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),sl=Math.abs(heightAt(x+.8,z,c)-y)+Math.abs(heightAt(x,z+.8,c)-y);
    q.copy(A[0]).lerp(A[1],clamp(.5+y*.12+(vnoise(x*.2,z*.2,7)-.5)*.9,0,1)).lerp(A[2],clamp(sl*1.1-.45,0,.85));
    if(id==='europa'){const cr=Math.abs(vnoise(x*.05,z*.05,71)-.5);if(cr<.03)q.lerp(new T.Color((lookOf(id)||{}).crack||'#b5674a'),.55*(1-cr/.03));}
    col.set([q.r,q.g,q.b],i*3);}
  geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeVertexNormals();
  const m=mk(geo,skin(mat('#fff',{vertexColors:true,flatShading:!hasImg(id),roughness:id==='europa'&&!CLEAN()?.45:.95}),groundTex(id),.13,true),0,0,0,g);m.userData.noInk=true;m.castShadow=false;m.frustumCulled=false;}
function platform(g,c,id){
  const hx=id==='hole',top=mk(new T.CylinderGeometry(c.r,c.r-1.5,2.4,48,1),skin(mat(c.ground[0],{roughness:.6,metalness:.15}),groundTex(id),.16,2),0,-1.2,0,g);top.castShadow=false;
  mk(new T.CylinderGeometry(c.r-1.5,c.r*.35,12,24,1),mat(c.ground[2]),0,-8.4,0,g).castShadow=false;
  const ring=(r,w,cl)=>{const m=mk(new T.RingGeometry(r,r+w,72),mat(cl,{roughness:.6}),0,.02,0,g);m.rotation.x=-Math.PI/2;m.castShadow=false;return m;};
  ring(c.r-1.4,1,hx?'#ff5fa8':'#ff6b3a');ring(c.r*.55,.35,c.ground[1]);ring(c.r*.3,.3,c.ground[1]);
  for(let i=0;i<24;i++){const a=i/24*TAU,l=mk(new T.BoxGeometry(c.r*.62,.03,.12),mat(c.ground[1]),Math.cos(a)*c.r*.64,.012,Math.sin(a)*c.r*.64,g);l.rotation.y=-a;l.castShadow=false;}
}
function beacon(g,x,z,i){
  const y=heightAt(x,z),b=new T.Group();b.position.set(x,y,z);g.add(b);
  const re=hasImg(),w=plate(realC()?'#cfc8bb':'#f4f1ea'),o=plate(realC()?'#c4552a':'#ff6b3a'),cy=glowMat('#59d8ff'),sg=re?28:8;
  const bl=Bl.has('beacon');if(bl)Bl.stat('beacon','root',null,b);else{
  mk(new T.CylinderGeometry(1.7,2,.35,sg),re?plate('#4a4c50'):w,0,.17,0,b);mk(new T.CylinderGeometry(1.25,1.4,.2,sg),o,0,.42,0,b);
  mk(new T.CylinderGeometry(.16,.3,2.2,re?20:8),w,0,1.5,0,b);}
  const c=bl?Bl.stat('beacon','gem',null,b):mk(new T.OctahedronGeometry(.62,0),cy,0,3.5,0,b);c.castShadow=false;const r1=bl?Bl.stat('beacon','ring',null,b):mk(new T.TorusGeometry(1.05,.06,6,28),w,0,3.5,0,b),hl=halo('#59d8ff',3.6,.4);hl.position.y=r1.position.y=3.5;b.add(hl);
  const beam=mk(new T.CylinderGeometry(.35,.5,40,10,1,true),addMat('#59d8ff',.13),0,22,0,b);
  W.anim.push(t=>{c.rotation.y=t;c.position.y=3.5+Math.sin(t*1.6)*.12;if(bl)r1.rotation.set(Math.sin(t*.7)*.3,t*.8,Math.cos(t*.6)*.2);else r1.rotation.set(Math.sin(t*.7)*.5+1.57,t*.8,0);beam.material.opacity=.1+.05*Math.sin(t*2);});
  W.col.push([x,z,1.3]);W.beacons.push({x,z,y,i});}
function arena(g,c){
  const[x,z,r]=c.arena,y=heightAt(x,z),n=14,m=skin(mat(CLEAN()?lookOf(W.id).pillar:hasImg()?{mars:'#8a5140',europa:'#86a9bb',io:'#5e4636',hole:'#5a5078'}[W.id]:c.boss.c),groundTex('rock'),.35),gm=glowMat(c.boss.g),bl=Bl.has('rocks'),bm=bl&&stone({mars:'#c4775c',europa:'#a9ccde',io:'#8a6a54',hole:'#8a7fb4'}[W.id]);
  for(let i=0;i<n;i++){const a=i/n*TAU,px=x+Math.cos(a)*(r+1),pz=z+Math.sin(a)*(r+1),h=3+hash2(i,2,5)*2.4,q=bl?mk(Bl.geo('rocks',i%2?'pillar':'pillarB'),bm,px,heightAt(px,pz)+h/2-.62,pz,g):mk(hasImg()?rockGeo(3).scale(.85,h*.85,.8):new T.CylinderGeometry(.5,.95,h,5),m,px,heightAt(px,pz)+h/2-.4,pz,g);if(bl){q.scale.set(.95,h/2.35,.95);q.userData.keep=true;}q.rotation.set((hash2(i,1,1)-.5)*.25,a+(bl?hash2(i,7,3)*6:0),(hash2(i,4,1)-.5)*.25);mk(new T.OctahedronGeometry(.3,0),gm,px,heightAt(px,pz)+h+.2,pz,g).castShadow=false;W.col.push([px,pz,.9]);}
  const s=mk(new T.SphereGeometry(r+2.4,32,14,0,TAU,0,Math.PI/2),addMat(c.boss.g,.13),x,y-.4,z,g);s.receiveShadow=false;W.shield=s;W.anim.push(t=>{s.material.opacity=.1+.04*Math.sin(t*2.2);});
  const rg=mk(new T.RingGeometry(r-.6,r-.2,64),glowMat(c.boss.g,{transparent:true,opacity:.6}),x,y+.06,z,g);rg.rotation.x=-Math.PI/2;}
function free(c,x,z,r,extra=4){if(hyp(x,z)>c.r-12)return false;for(const b of c.beacons)if(hyp(x-b[0],z-b[1])<7+extra+r)return false;if(c.arena&&hyp(x-c.arena[0],z-c.arena[1])<c.arena[2]+5+r)return false;for(const k of W.col)if(hyp(x-k[0],z-k[1])<k[2]+r)return false;return true;}
function scatter(c,rnd,n,r,fn,ex){let k=0,t=0;while(k<n&&t++<n*40){const a=rnd()*TAU,d=Math.sqrt(rnd())*(c.r-10),x=Math.cos(a)*d,z=Math.sin(a)*d;if(free(c,x,z,r,ex))fn(x,z,k++);}}
const _o=new T.Object3D();
function inst(g,geo,m,list,shadow=true){const im=new T.InstancedMesh(geo,m,list.length||1);im.count=list.length;list.forEach((l,i)=>{_o.position.set(l[0],l[1],l[2]);_o.rotation.set(l[4]||0,l[5]||0,l[6]||0);const s=l[3];Array.isArray(s)?_o.scale.set(...s):_o.scale.setScalar(s);_o.updateMatrix();im.setMatrixAt(i,_o.matrix);});im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;g.add(im);return im;}
/* Blender 做的石頭：貼圖是中性灰，乘上各星球的顏色，再疊上原本的岩石紋理 */
function stone(c,k=1){if(CLEAN()){const m=lit({color:new T.Color(c).multiplyScalar(1.12),map:Bl.tex('rocks','color'),...(Style.toy?{normalMap:Bl.tex('rocks','normal')}:{}),roughness:.6});if(m.normalScale)m.normalScale.set(1,-1);return Style.toy?m:skin(m,groundTex('rock'),.3);}const m=new T.MeshStandardMaterial({color:new T.Color(c).lerp(new T.Color('#b9a89c'),.32).multiplyScalar(k),map:Bl.tex('rocks','color'),normalMap:Bl.tex('rocks','normal'),roughness:.95});m.normalScale.set(1,-1);return skin(m,groundTex('rock'),.3);}
/* 有稜有角但不規則的石頭 */
function rockGeo(d=2){const toy=Style.toy&&hasImg(),N=d<2?9:20,M=d<2?6:14,q=toy?new T.SphereGeometry(1,N,M):new T.IcosahedronGeometry(1,d),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.78+.42*vnoise(x*1.9+7,y*1.9+z*1.3+3,5)+(toy?.06:.12*vnoise(x*5+3,z*5+y*4,8)),f=y>.45?.45+(y-.45)*.45:y;p.setXYZ(i,x*k,f*k,z*k);}q.computeVertexNormals();if(toy){const n=q.attributes.normal;for(let r=0;r<=M;r++){const a=r*(N+1),b=a+N,v=[n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)],l=Math.hypot(...v)||1;[a,b].forEach(i=>n.setXYZ(i,v[0]/l,v[1]/l,v[2]/l));}}return q;}
function rocks(g,c,rnd,cl,n,big){
  if(CLEAN())cl=lookOf(W.id).rock;
  const a=[],b=[];scatter(c,rnd,big,2.2,(x,z)=>{const s=1.2+rnd()*2.2;a.push([x,heightAt(x,z)+s*.25,z,[s*(1+rnd()*.5),s*(.7+rnd()*.7),s],rnd()*.4,rnd()*6,rnd()*.4]);W.col.push([x,z,s*1.12]);});
  scatter(c,rnd,n,.2,(x,z)=>{const s=.15+rnd()*.45;b.push([x,heightAt(x,z)+s*.2,z,s,rnd()*3,rnd()*6,rnd()]);},-3);
  if(Bl.has('rocks')){const m=stone(cl[0],2.1),k=x=>{x.userData.keep=true;return x;};k(inst(g,Bl.geo('rocks','rockA'),m,a.filter((v,i)=>i%2)));k(inst(g,Bl.geo('rocks','rockB'),m,a.filter((v,i)=>!(i%2))));k(inst(g,Bl.geo('rocks','pebble'),stone(cl[1],2),b));if(TOON())['rockA','rockB'].forEach((n,j)=>k(inst(g,Bl.inkGeo('rocks',n),INK[0],a.filter((v,i)=>i%2!==j),false)));return;}
  inst(g,hasImg()?rockGeo():new T.DodecahedronGeometry(1,0),skin(mat(cl[0]),groundTex('rock'),.3),a);inst(g,hasImg()?rockGeo(1):new T.DodecahedronGeometry(1,0),skin(mat(cl[1]),groundTex('rock'),.6),b);if(TOON())inst(g,rockGeo(),INK[1],a,false);
  // 地平線上的山
  if(hasImg())return; // 天空圖裡已經有遠山
  const m=[];for(let i=0;i<34;i++){const an=i/34*TAU+rnd()*.1,d=c.r+26+rnd()*30,s=9+rnd()*11;m.push([Math.cos(an)*d,10,Math.sin(an)*d,[s,s*(.8+rnd()*.9),s],0,rnd()*6,0]);}inst(g,new T.ConeGeometry(1,1.6,6),mat(cl[2]),m,false);}

function decoHub(g,c,rnd){
  const re=hasImg(),w=plate(realC()?'#c9c4ba':'#f1eee6'),o=plate(realC()?'#a8482a':'#ff6b3a'),d=plate('#3a3f55'),cy=glowMat('#7fe3ff');
  // 欄杆和燈
  for(let i=0;i<40;i++){const a=i/40*TAU,x=Math.cos(a)*(c.r-.5),z=Math.sin(a)*(c.r-.5);mk(new T.CylinderGeometry(.08,.08,1.1,6),w,x,.55,z,g);if(i%5===0){mk(new T.CylinderGeometry(.09,.12,3.4,6),d,x,1.7,z,g);mk(new T.SphereGeometry(.24,10,8),glowMat('#fff0c4'),x,3.5,z,g).castShadow=false;const h=halo('#ffd79a',3,.4);h.position.set(x,3.5,z);g.add(h);}}
  const rl=mk(new T.TorusGeometry(c.r-.5,.07,6,80),o,0,1.1,0,g);rl.rotation.x=Math.PI/2;
  // 發射台與太空船
  const pad=new T.Group();pad.position.set(0,0,-15);g.add(pad);W.pad=[0,-15];
  mk(new T.CylinderGeometry(4.4,4.7,.3,32),d,0,.15,0,pad);const r=mk(new T.TorusGeometry(3.9,.12,6,48),cy,0,.34,0,pad);r.rotation.x=Math.PI/2;r.castShadow=false;
  const sh=new T.Group();sh.position.y=.6;pad.add(sh);
  const hull=re?plate('#c4beb2',.18):w.clone();hull.flatShading=false;
  if(Bl.has('ship'))Bl.stat('ship',null,null,sh);else{
  mk(new T.LatheGeometry([[0,0],[1.1,.1],[1.55,1.2],[1.6,2.6],[1.25,4.2],[.6,5.4],[0,5.9]].map(p=>new T.Vector2(...p)),24),hull,0,.5,0,sh);
  mk(new T.LatheGeometry([[.95,4.86],[.6,5.42],[0,5.94]].map(p=>new T.Vector2(...p)),24),o,0,.52,0,sh);
  const wi=mk(new T.SphereGeometry(.55,18,12),mat('#1c2a4a',{roughness:.15,metalness:.4,flatShading:false}),0,3.2,1.2,sh);wi.scale.z=.6;mk(new T.TorusGeometry(.56,.1,8,24),o,0,3.2,1.38,sh);
  for(let i=0;i<3;i++){const f=new T.Group();f.rotation.y=i/3*TAU+.5;sh.add(f);const q=mk(new T.BoxGeometry(.18,1.9,1.3),o,0,.9,1.9,f);q.rotation.x=-.35;}}
  const beam=mk(new T.CylinderGeometry(3.9,3.9,9,32,1,true),addMat('#59d8ff',.08),0,4.6,0,pad);W.anim.push(t=>{sh.position.y=.6+Math.sin(t*1.1)*.1;r.material.color.setHSL(.53,1,.6+.15*Math.sin(t*3));beam.material.opacity=.06+.04*Math.sin(t*1.7);});
  W.col.push([0,-15,2.2]);
  // 艙房、溫室、箱子
  [[-17,-6,.9],[17,-6,-.9]].forEach(([x,z,ry],i)=>{const h=new T.Group();h.position.set(x,0,z);h.rotation.y=ry;g.add(h);const b=mk(new T.CapsuleGeometry(2.4,4,6,14),hull,0,1.9,0,h);b.rotation.z=Math.PI/2;for(let k=-1;k<2;k++){mk(new T.CylinderGeometry(.5,.5,.2,16),glowMat(i?'#ffe2a0':'#a8f0ff'),k*1.7,2.3,2.32,h).rotation.x=Math.PI/2;}mk(new T.BoxGeometry(5.6,.5,4.9),o,0,.25,0,h);W.col.push([x,z,3.6]);});
  const gh=new T.Group();gh.position.set(-15,0,12);g.add(gh);mk(new T.CylinderGeometry(3.1,3.3,.8,20),w,0,.4,0,gh);mk(new T.SphereGeometry(3,20,10,0,TAU,0,Math.PI/2),new T.MeshStandardMaterial({color:'#bff0e0',transparent:true,opacity:.28,roughness:.1}),0,.8,0,gh);
  for(let i=0;i<9;i++){const a=i*2.4,q=.5+i*.24;mk(new T.IcosahedronGeometry(.45+rnd()*.35,0),mat(['#3fa05f','#5fbf6b','#ff8fb1'][i%3]),Math.cos(a)*q,1.3+rnd()*.5,Math.sin(a)*q,gh);}W.col.push([-15,12,3.4]);
  [[13,11],[14.6,12],[13.6,12.6],[19,5],[-20,3]].forEach(([x,z],i)=>{const s=1+rnd()*.5,b=mk(new T.BoxGeometry(s,s,s),i%2?o:w,x,s/2,z,g);b.rotation.y=rnd()*2;W.col.push([x,z,s*.75]);});
  const b2=mk(new T.BoxGeometry(.9,.9,.9),w,13.7,1.8,11.7,g);b2.rotation.y=.4;
  // 艦長
  const cap=makeHero('mage','#2f8fff',true);cap.g.position.set(5.5,0,0);cap.g.rotation.y=-1.2;g.add(cap.g);W.npc={x:5.5,z:0,v:cap};W.col.push([5.5,0,.7]);W.anim.push((t,dt)=>animHero(cap,{speed:0,air:false,t,dt}));
  if(typeof S!=='undefined'&&S&&S.end&&(Bl.has('atlas')||Art.on('eye'))){const a=Bl.has('atlas')?Bl.robot():Art.robot();a.position.set(6.6,0,1.3);a.rotation.y=-1.6;g.add(a);W.anim.push(t=>a.position.y=Math.abs(Math.sin(t*1.7))*.03);} // 結局後阿特拉斯也住進來
}
function decoMars(g,c,rnd){rocks(g,c,rnd,['#8e4530','#a65a3c','#8f4c38'],240,34);
  // 撞毀的艙體與舊探測車
  const re=hasImg(),w=plate(realC()?'#cdc4b6':'#ece6da'),o=plate(realC()?'#b9502a':'#ff6b3a'),d=plate(realC()?'#3a3836':'#3b3340');
  const put=(x,z,ry,f)=>{const q=new T.Group();q.position.set(x,heightAt(x,z),z);q.rotation.y=ry;g.add(q);f(q);return q;};
  put(22,-34,.6,q=>{const b=mk(new T.CylinderGeometry(3,3,9,14,1,true,0,5),Object.assign(plate(realC()?'#cdc4b6':'#ece6da',.2),{side:T.DoubleSide}),0,1.6,0,q);b.rotation.z=1.35;for(let i=0;i<4;i++){const r=mk(new T.TorusGeometry(3.05,.16,6,24),o,-3.6+i*2.4,1.6+(i-1.5)*.55,0,q);r.rotation.y=Math.PI/2;r.rotation.x=.0;}});W.col.push([22,-34,4]);
  put(48,-16,2,q=>{if(Bl.has('rover')){Bl.stat('rover',null,null,q);return;}mk(new T.BoxGeometry(2.6,.7,1.7),w,0,1.2,0,q);mk(new T.BoxGeometry(2.9,.08,2.3),mat('#24407a',{roughness:.3}),-.2,1.65,0,q);mk(new T.CylinderGeometry(.08,.08,1.5,6),w,1,2.2,.3,q);mk(new T.BoxGeometry(.6,.35,.35),d,1.05,3,.3,q);[-1,0,1].forEach(i=>[-1,1].forEach(s=>{mk(new T.CylinderGeometry(.42,.42,.35,12),d,i*1.15,.42,s*1.1,q).rotation.x=Math.PI/2;}));});W.col.push([48,-16,2]);
  const cr=[];scatter(c,rnd,14,2,(x,z)=>{const s=1.4+rnd()*2.4;cr.push([x,heightAt(x,z)-.12*s,z,[s,s*.35,s],-Math.PI/2,0,0]);});cr.forEach(l=>{l[3]=[l[3][0],l[3][2],l[3][1]*2];});inst(g,re?new T.TorusGeometry(1,.26,10,36):new T.TorusGeometry(1,.22,5,14),re?skin(mat(CLEAN()?lookOf('mars').ground[0]:'#a35c42',{flatShading:false}),groundTex('mars'),.2):mat('#c4633f'),cr);
  dust(g,'#ffd2a8',c);}
function decoEuropa(g,c,rnd){rocks(g,c,rnd,['#8fc3e4','#c9ecfa','#8db9d8'],150,16);
  const a=[],b=[];scatter(c,rnd,30,1.8,(x,z)=>{const n=2+rnd()*3|0;for(let i=0;i<n;i++){const s=.6+rnd()*1.1,h=2+rnd()*5,px=x+(rnd()-.5)*2,pz=z+(rnd()-.5)*2;(rnd()<.35?b:a).push([px,heightAt(px,pz)+h*.32,pz,[s,h*.62,s],(rnd()-.5)*.5,rnd()*6,(rnd()-.5)*.5]);}W.col.push([x,z,1.7]);});
  const K=(CLEAN()&&lookOf('europa').ice)||['#a9e6ff','#1d5c8a','#c9b6ff','#5a3fa8'],ice=skin(mat(K[0],{roughness:.12,metalness:.1,emissive:K[1],emissiveIntensity:.35,flatShading:true}),groundTex('europa'),.3);const og=Bl.has('rocks')?Bl.geo('rocks','ice'):new T.OctahedronGeometry(1,0);inst(g,og,ice,a).userData.keep=og.type==='BufferGeometry';inst(g,og,mat(K[2],{roughness:.15,emissive:K[3],emissiveIntensity:.4,flatShading:true}),b).userData.keep=og.type==='BufferGeometry';
  // 間歇噴泉
  [[-22,-32],[26,30],[-30,34]].forEach(([x,z],i)=>{const y=heightAt(x,z);mk(new T.TorusGeometry(1.3,.4,6,14),mat('#dff5fd'),x,y+.1,z,g).rotation.x=Math.PI/2;const p=mk(new T.CylinderGeometry(1.3,.4,15,12,1,true),addMat('#d6f6ff',.3),x,y+7.4,z,g);W.anim.push(t=>{const k=Math.max(0,Math.sin(t*.8+i*2));p.scale.set(.5+k*.6,k+.01,.5+k*.6);p.position.y=y+7.4*k;p.material.opacity=k*.3;});});
  dust(g,'#ffffff',c);}
function decoIo(g,c,rnd){rocks(g,c,rnd,['#5b382c','#8a6a34','#6a3a2c'],200,26);
  const im=hasImg(),re=im&&!CLEAN(),lava=skin(new T.MeshBasicMaterial({color:'#ff7a1f'}),groundTex('lava'),.12);
  scatter(c,rnd,15,4.2,(x,z)=>{const r=2.1+rnd()*2,y=heightAt(x,z);W.pools.push([x,z,r]);const p=mk(new T.CircleGeometry(r,im?40:18),lava,x,y+.16,z,g);p.rotation.x=-Math.PI/2;p.castShadow=false;const rim=mk(im?new T.TorusGeometry(r+.15,.42,10,40):new T.TorusGeometry(r+.15,.42,5,16),skin(mat(CLEAN()?lookOf('io').pillar:realC()?'#4a3228':'#3c211b',{flatShading:!im}),groundTex('rock'),.4),x,y,z,g);rim.rotation.x=Math.PI/2;const h=halo('#ff6a1a',r*4,.3);h.position.set(x,y+.6,z);g.add(h);});
  W.anim.push(t=>{const cl=im&&!re;lava.color.setHSL((re?.035:cl?.04:.055)+(im?.008:.02)*Math.sin(t*1.4),1,(re?.27:cl?.5:.53)+(re?.03:.04)*Math.sin(t*2.3));});
  // 遠方的火山（天空圖裡已經有了就不用）
  if(!hasImg())[[-95,70,30],[88,84,24],[104,-40,20]].forEach(([x,z,s],i)=>{mk(new T.CylinderGeometry(s*.22,s,s*1.1,9),mat('#5a2e24'),x,s*.35,z,g).castShadow=false;const cr=mk(new T.CylinderGeometry(s*.2,s*.2,.6,9),lava,x,s*.9,z,g);cr.castShadow=false;const pl=mk(new T.ConeGeometry(s*.55,s*1.7,14,1,true),addMat('#ffb45a',.2),x,s*1.7,z,g);pl.rotation.x=Math.PI;W.anim.push(t=>{const k=.8+.25*Math.sin(t*.9+i*2);pl.scale.set(k,k,k);});});
  dust(g,'#ffb45a',c);}
function decoHole(g,c,rnd){
  const m=skin(mat(CLEAN()?lookOf('hole').rock[0]:'#4a4370'),groundTex('rock'),.2),e=glowMat('#ff5fa8'),bk=[mat('#8a5a3a'),mat('#3f6f8f'),mat('#8f3f5a'),mat('#6f8f4a')];
  const ps=Bl.has('rocks')&&stone(CLEAN()?lookOf('hole').rock[0]:'#8a7fb4');
  // 漂浮的書架碎片
  for(let i=0;i<26;i++){const a=rnd()*TAU,d=c.r+6+rnd()*34,y=rnd()*24-6,q=new T.Group();q.position.set(Math.cos(a)*d,y,Math.sin(a)*d);q.rotation.set(rnd(),rnd()*6,rnd());g.add(q);
    if(i%2){mk(new T.BoxGeometry(5,.3,1.5),m,0,0,0,q);mk(new T.BoxGeometry(5,.3,1.5),m,0,2.2,0,q);mk(new T.BoxGeometry(.3,2.5,1.5),m,-2.4,1.1,0,q);mk(new T.BoxGeometry(.3,2.5,1.5),m,2.4,1.1,0,q);for(let k=0;k<9;k++)mk(new T.BoxGeometry(.32,1.2+rnd()*.6,1.1),bk[rnd()*4|0],-1.9+k*.45,1,0,q);}
    else if(ps){const r=1+rnd()*3,o=mk(Bl.geo('rocks',i%4?'rockA':'rockB'),ps,0,0,0,q);o.scale.setScalar(r);o.userData.keep=true;}else mk(new T.DodecahedronGeometry(1+rnd()*3,0),m,0,0,0,q);
    const v=.1+rnd()*.2;W.anim.push(t=>{q.position.y=y+Math.sin(t*v*2+i)*1.2;q.rotation.y+=.0012;});}
  scatter({...c,r:c.r+6},rnd,9,1.2,(x,z,k)=>{const h=1+rnd()*2;if(Bl.has('rocks')){const q=mk(Bl.geo('rocks',k%2?'pillar':'pillarB'),ps,x,h/2,z,g);q.userData.keep=true;q.scale.set(.75,h/2.2,.75);q.rotation.y=k*2;}else mk(new T.CylinderGeometry(.7,.9,h,6),m,x,h/2,z,g);mk(new T.OctahedronGeometry(.25,0),e,x,h+.5,z,g).castShadow=false;W.col.push([x,z,1]);});
  dust(g,'#ff9ad0',c);}
function dust(g,cl,c){const n=260,p=new Float32Array(n*3),b=[];for(let i=0;i<n;i++)b.push([Math.random()*60-30,Math.random()*14,Math.random()*60-30,Math.random()*6]);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));const q=new T.Points(geo,new T.PointsMaterial({color:cl,size:.11,transparent:true,opacity:.65,depthWrite:false}));q.frustumCulled=false;g.add(q);
  W.anim.push(t=>{const cx=camera.position.x,cz=camera.position.z,wr=(v,o)=>((v-o+30)%60+60)%60-30+o;b.forEach((k,i)=>{p[i*3]=wr(k[0]+t*.9,cx);p[i*3+1]=k[1]+Math.sin(t*.6+k[3])*.6;p[i*3+2]=wr(k[2]+Math.sin(t*.2+k[3])*2,cz);});geo.attributes.position.needsUpdate=true;});}

/* 寶箱：小金庫造型，上面飄著問號 */
const QTEX=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.font='900 104px "Lexend","Noto Sans TC",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=14;x.strokeStyle='#17324a';x.strokeText('?',64,68);x.fillStyle='#fff';x.fillText('?',64,68);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
function makeChest(big){const g=new T.Group(),re=hasImg(),a=plate(big?(realC()?'#b8652a':'#e0701a'):(realC()?'#2f7381':'#1f9bb0'),.8),b=plate(realC()?'#c9c2b4':'#f4f1ea',.8),y=mat('#ffd15a',{metalness:.3,roughness:.4}),bl=Bl.has('chest'),bm=bl&&Bl.shared('chest',{tint:CLEAN()?(big?'#e0701a':'#1f9bb0'):big?'#b8602c':'#2f7a8c',k:1.05}),lid=new T.Group();lid.position.set(0,.8,-.5);g.add(lid);
  if(bl){Bl.stat('chest','root',bm,g);Bl.stat('chest','lid',bm,lid);}else{
  mk(new T.BoxGeometry(1.5,.75,1),a,0,.42,0,g);[-.62,.62].forEach(x=>mk(new T.BoxGeometry(.18,.82,1.08),b,x,.42,0,g));
  const l=mk(new T.CylinderGeometry(.5,.5,1.5,12,1,false,0,Math.PI),a,0,0,.5,lid);l.rotation.set(0,0,Math.PI/2);l.rotation.order='ZXY';
  [-.62,.62].forEach(x=>{const q=mk(new T.CylinderGeometry(.54,.54,.18,12,1,false,0,Math.PI),b,x,0,.5,lid);q.rotation.z=Math.PI/2;});
  mk(new T.BoxGeometry(.34,.4,.12),y,0,.74,.53,g);}
  const q=new T.Sprite(new T.SpriteMaterial({map:QTEX,transparent:true,depthWrite:false}));q.scale.setScalar(1);q.position.y=2.1;g.add(q);const h=halo(big?'#ffae4a':'#7ff0ff',3.4,.4);h.position.y=1.2;g.add(h);
  if(big)g.scale.setScalar(1.35);return{g,lid,q,h};}

/* ---------- 特效 ---------- */
const FX={parts:[],rings:[],n:420,list:[]};
FX.im=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({transparent:true,opacity:.92}),FX.n);FX.im.frustumCulled=false;FX.im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(FX.n*3),3);scene.add(FX.im);
const _c=new T.Color(),_m=new T.Matrix4();
function burst(x,y,z,cl,n=12,sp=5,sz=.16,up=2){for(let i=0;i<n&&FX.parts.length<FX.n;i++){const a=Math.random()*TAU,e=Math.random()*2-1,v=sp*(.4+Math.random()*.7),r=Math.sqrt(1-e*e);_c.set(cl);FX.parts.push({x,y,z,vx:Math.cos(a)*r*v,vy:e*v+up,vz:Math.sin(a)*r*v,l:1,k:1.3+Math.random()*1.4,s:sz*(.6+Math.random()*.8),r:_c.r,g:_c.g,b:_c.b});}}
/* 會貼著地形的圓形或長條預警 */
function decal(x,z,r,cl,dur,shape,ang=0,len=0){
  let geo;if(shape==='line'){geo=new T.PlaneGeometry(r*2,len,2,10);geo.rotateX(-Math.PI/2);geo.translate(0,0,len/2);geo.rotateY(ang);}else{geo=new T.RingGeometry(.01,r,30,4);geo.rotateX(-Math.PI/2);}
  const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,heightAt(p.getX(i)+x,p.getZ(i)+z)+.13);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:cl,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4}));m.position.set(x,0,z);scene.add(m);
  FX.list.push({m,t:0,d:dur,f:(o,k)=>{o.m.material.opacity=.16+.42*k*(k>.75?.7+.3*Math.sin(o.t*40):1);}});return m;}
function ring(x,y,z,cl,r,dur=.45){const m=new T.Mesh(new T.RingGeometry(.82,1,40),addMat(cl,.9));m.rotation.x=-Math.PI/2;m.position.set(x,y+.25,z);scene.add(m);FX.list.push({m,t:0,d:dur,f:(o,k)=>{const s=r*(1-(1-k)*(1-k));o.m.scale.set(s+.01,s+.01,1);o.m.material.opacity=.9*(1-k);}});}
function pillar(x,y,z,cl,r=1,dur=.5,h=16){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,18,1,true),addMat(cl,.75));m.position.set(x,y+h/2,z);scene.add(m);FX.list.push({m,t:0,d:dur,f:(o,k)=>{o.m.scale.set(1-k*.8,1,1-k*.8);o.m.material.opacity=.75*(1-k);}});}
function slash(x,y,z,ry,cl,r,side=1,full=false){const m=new T.Mesh(new T.RingGeometry(r*.45,r,28,1,full?0:-1.15,full?TAU:2.3),addMat(cl,.85));const p=new T.Group();p.position.set(x,y+1,z);p.rotation.y=ry-Math.PI/2;m.rotation.set(-Math.PI/2+(full?0:.35*side),0,0);p.add(m);scene.add(p);FX.list.push({m:p,t:0,d:full?.35:.2,f:(o,k)=>{m.material.opacity=.85*(1-k);p.scale.setScalar(.75+k*.35);if(full)p.rotation.y+=.35;}});}
function fxTick(dt){
  for(let i=FX.parts.length-1;i>=0;i--){const p=FX.parts[i];p.l-=dt*p.k;if(p.l<=0){FX.parts.splice(i,1);continue;}p.vy-=9*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
  const n=FX.im.count=FX.parts.length;for(let i=0;i<n;i++){const p=FX.parts[i],s=p.s*p.l;_m.makeScale(s,s,s).setPosition(p.x,p.y,p.z);FX.im.setMatrixAt(i,_m);FX.im.instanceColor.setXYZ(i,p.r,p.g,p.b);}
  FX.im.instanceMatrix.needsUpdate=FX.im.instanceColor.needsUpdate=true;
  for(let i=FX.list.length-1;i>=0;i--){const o=FX.list[i];o.t+=dt;const k=o.t/o.d;if(k>=1||o.dead){scene.remove(o.m);o.m.traverse(q=>{if(q.geometry){q.geometry.dispose();q.material.dispose();}});FX.list.splice(i,1);}else o.f(o,k);}
}
function fxClear(){FX.list.forEach(o=>o.dead=true);FX.parts.length=0;fxTick(0);}
/* 螢幕座標（要算進地面的彎曲） */
const _v=new T.Vector3();
function toScreen(x,y,z,w,h){_v.set(x,y,z);const d2=_v.distanceToSquared(camera.position);_v.y-=d2*BEND;_v.project(camera);return _v.z<1?[(_v.x*.5+.5)*w,(-_v.y*.5+.5)*h,Math.sqrt(d2)]:null;}
