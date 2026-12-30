'use strict';
(()=>{
const T=THREE,$=s=>document.querySelector(s),{sin,cos,PI,abs,min,max,exp}=Math,cl=(x,a,b)=>max(a,min(b,x)),tau=PI*2
let seed=809;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,750),renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true})
scene.fog=new T.FogExp2(0xb5c6d8,.013)
const group=(p=scene)=>{let o=new T.Group();p.add(o);return o},mesh=(p,g,m,x=0,y=0,z=0)=>{let o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.68,...extra}),flat=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
const boxG=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16),rockG=new T.DodecahedronGeometry(1,0)
function shape(p,g,m,x,y,z,w,h=w,d=w){let o=mesh(p,g,m,x,y,z);o.scale.set(w,h,d);return o}
const box=(p,...a)=>shape(p,boxG,...a),oval=(p,...a)=>shape(p,sphere,...a)
function rod(p,m,a,b,r,h=r){let u=new T.Vector3(...a),v=new T.Vector3(...b).sub(u),o=mesh(p,new T.CylinderGeometry(h,r,v.length(),12),m);o.position.copy(u.addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function tex(n,paint){let a=document.createElement('canvas');a.width=a.height=n;paint(a.getContext('2d'),n);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;return t}
const vista=new T.TextureLoader().load('lava-board/summit.jpg');vista.colorSpace=T.SRGBColorSpace;scene.background=vista
const light=new T.DirectionalLight(0xffe3c8,2.13);light.position.set(-19,27,-8);scene.add(light,new T.HemisphereLight(0xc5d9ff,0x8291b3,1.58))

renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
scene.add(light.target);light.castShadow=true
light.shadow.mapSize.set(1024,1024)
Object.assign(light.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:90})
light.shadow.normalBias=.038;light.shadow.bias=-.00024
let noiseSeed=91
function noise(){noiseSeed=(noiseSeed*16807)%2147483647;return noiseSeed/2147483647}
const white=mat(0xf4faff),ink=mat(0x151632),orange=mat(0xff4811),teal=mat(0x0bc9be),black=mat(0x151221),stone=mat(0x32293d,{flatShading:true}),ember=flat(0xff5121,{fog:false}),gold=flat(0xffde62),ice=flat(0x77ffef)

const halo=tex(128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.36,'#ffffff68');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(p,x,y,z,col,w){let a=new T.Sprite(new T.SpriteMaterial({color:col,map:halo,depthWrite:false,blending:T.AdditiveBlending,fog:false}));a.position.set(x,y,z);a.scale.setScalar(w);p.add(a);return a}
// Keep the original course seed after retiring distant scenery.
for(let i=0;i<806;i++)rnd()
const lava=new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`
varying vec3 p;uniform float t;

float hash(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.545);}
float ns(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 a){return ns(a)*.53+ns(a*2.21)*.27+ns(a*4.1)*.13+ns(a*9.3)*.07;}
void main(){vec2 u=p.xz*vec2(.79,1.31);u.x+=t*.89;
float a=fb(u+vec2(fb(u*1.9+t*.35),fb(u-t*.22))*1.43);
float v=abs(a-.49)*3.1;
vec3 c=mix(vec3(1.,.99,.64),vec3(1.,.40,.018),smoothstep(.0,.19,v));
c=mix(c,vec3(.88,.064,.004),smoothstep(.18,.41,v));c=mix(c,vec3(.11,.045,.064)+.1*ns(u*17.),smoothstep(.35,.52,v));

gl_FragColor=vec4(c,1.);}`})
for(let i=0;i<80000;i++)rnd()
const snowTex=new T.TextureLoader().load('lava-board/piste.jpg')
snowTex.colorSpace=T.SRGBColorSpace;snowTex.wrapS=snowTex.wrapT=T.MirroredRepeatWrapping;
snowTex.anisotropy=4
const snow=mat(0xffffff,{map:snowTex,vertexColors:true}),ground=mat(0x948cad,{flatShading:true}),bank=mat(0xb7c6e4,{flatShading:true})
const route=Number(new URLSearchParams(location.search).get('trail'))||0
const trail=route===1||route===2?route:0
const center=d=>trail===1?7*sin(.045*d)+3*sin(.081*d):trail===2?9*sin(.033*d)+4*sin(.057*d):6*sin(d*.038)+5*sin(d*.021),Y=d=>-[.235,.211,.288][trail]*d+1.6*sin(d*.06)+.46*sin(d*.145),slope=d=>(Y(d+.1)-Y(d-.1))*5
let gaps=(trail===1?[97,217,347,477,590,701,816,951,1032]:trail===2?[94,198,266,385,509,636,775,902,996,1061]:[82,177,289,358,471,566,653,761,849,934,1048]).map((d,i)=>({d,w:3.2+i%3*.88}))

const powder=(d,x)=>cl((sin(.045*d+.32*x)+abs(x)*.13-.69+(trail===2?.53:0))*1.55,0,1)
function surface(d,x){
 const edge=cl((abs(x)-4.1-.65*sin(d*.19+x*.45))/3.6,0,1)
 return Y(d)+powder(d,x)*.104+x*(.046*sin(d*.038)+.027*sin(.05*d+trail))+x*(.046*sin(d*.038)+.018*sin(d*.083))+.093*sin(x*.95+d*.35)+.042*sin(d*.72-x*.65)+edge*edge*(.49+.21*sin(d*.53+x))
}
const grade=(d,x)=>(surface(d+.18,x)-surface(d-.18,x))/.36
const cross=(d,x)=>(surface(d,x+.12)-surface(d,x-.12))/.24
const iceLevel=(d,x)=>cl((sin(d*.031+trail)+(trail===1?.55:0)+.11*sin(d*.39+x*.9)-.6)*4,0,1)
function strip(a,b,l,h,m,side=0){
 let v=[],uv=[],idx=[],colors=[],n=Math.ceil((b-a)/.56),w=side?5:33
 for(let i=0;i<=n;i++){let d=a+(b-a)*i/n
 for(let j=0;j<w;j++){
 let x=l+(h-l)*j/(w-1),edge=max(0,abs(x)-8),z=surface(d,cl(x,-8,8))+edge*(.105+.057*sin(d*.16+x))
 v.push(center(d)+x,z-(m===lava?.025:0),-d)
 uv.push(.5+x/12+.038*sin(d*.16)+.009*sin(d*.41+x),d/13+.042*sin(x*.91+d*.11))
 let f=iceLevel(d,x),q=cl(.99-.13*f-.04*cos(3*x+d*.14)-.08*sin(d*.21+x*.5),.66,1.08)
 colors.push(q-.17*f,q-.045*f,min(1.08,q+.075*f))
 let k=i*w+j;if(i&&j)idx.push(k-w-1,k-w,k-1,k-1,k-w,k)
 }}

 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();let o=mesh(scene,g,m);o.receiveShadow=m!==lava;return o
}
let a=-20
for(let gap of gaps){strip(a,gap.d,-8,8,snow);strip(gap.d,gap.d+gap.w,-10,10,lava);a=gap.d+gap.w}
strip(a,1230,-8,8,snow)
for(let s of [-1,1]){strip(-20,1230,s<0?-38:8,s<0?-8:38,bank,1)}


const crag=new T.TextureLoader().load('lava-board/basalt.jpg')
crag.colorSpace=T.SRGBColorSpace;crag.wrapS=crag.wrapT=T.MirroredRepeatWrapping;crag.anisotropy=4
const basalt=mat(0xffffff,{map:crag,roughness:.95,vertexColors:true})
basalt.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 rockP;varying vec3 rockN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockP=position;rockN=normal;')
 shader.fragmentShader='varying vec3 rockP;varying vec3 rockN;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
 'vec3 w=pow(abs(rockN),vec3(5.));w/=max(.001,w.x+w.y+w.z);',
 'vec3 p=rockP*.61;',
 'vec3 albedo=texture2D(map,p.yz).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;',
 'float h=rockP.y+.19*sin(rockP.x*8.+rockP.z*3.)+.22*albedo.r;',
 'float snowMask=smoothstep(.46,.65,h)*smoothstep(.19,.72,rockN.y);',
 'diffuseColor.rgb*=mix(albedo*1.48,vec3(.69,.76,.85)+albedo*.32,snowMask);'
 ].join('\n'))
}
function outcrop(j,detail){
 const g=new T.IcosahedronGeometry(1,detail),a=g.attributes.position,c=[]
 let cuts=Array.from({length:10},(_,i)=>{let z=sin(j*37+i*69),u=i*2.4+j*.53,l=Math.sqrt(1-z*z);return [cos(u)*l,z,sin(u)*l,.54+.31*abs(sin(j*4+i*1.7))]})
 for(let i=0;i<a.count;i++){
 let x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1
 for(let [u,v,w,h] of cuts)k=min(k,h/max(.01,u*x+v*y+w*z))
 let seam=abs(sin(x*4+y*2.4+z*3+j)),tilt=.16*sin(j*3),n=.045*sin(x*15+j)*cos(z*12+y*7)+.021*sin(36*x+28*y+11*z)
 k+=n-.068*exp(-seam*13)
 a.setXYZ(i,(x+y*tilt)*k,y*k*(.92+.12*cos(j))+.09*x,z*k)
 let tone=(.9+n*1.6)*(.62+.38*min(1,seam*6));c.push(tone,tone,tone)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingBox();return g
}
const cliffs=Array.from({length:9},(_,j)=>outcrop(j,5)),boulders=Array.from({length:15},(_,j)=>outcrop(j+19,14))

snow.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.84,.17,smoothstep(.08,.22,vColor.b-vColor.r));')
}
snow.bumpMap=snowTex;snow.bumpScale=.024
bank.map=snowTex;bank.color.setHex(0xc7d8ed)
// The course edges are part of the continuous surface.
const alloy=mat(0xb7bec8,{metalness:.63}),fabric=mat(0xff590d),nylon=mat(0x26292d),tape=mat(0xffedab)
const flagTexture=tex(256,c=>{
 c.fillStyle='#da3d13';c.fillRect(0,0,256,256);c.fillStyle='white'
 for(let y of [32,113]){c.beginPath();c.moveTo(20,y);c.lineTo(128,y+48);c.lineTo(236,y);c.lineTo(236,y+43);c.lineTo(128,y+91);c.lineTo(20,y+43);c.fill()}
})
const flag=mat(0xffffff,{map:flagTexture,side:T.DoubleSide})
function marker(g,d,s){
 let p=group(g);p.position.set(center(d)+s*7.69,surface(d,s*7.69)-.2,-d);p.rotation.z=-s*.055
 rod(p,orange,[0,0,0],[0,1.84,0],.034);rod(p,tape,[0,1.39,0],[0,1.57,0],.037)
 if(Math.floor(d/10)%3===0){let o=mesh(p,new T.PlaneGeometry(.54,.72),flag,s*.28,1.39,0);o.rotation.y=-s*.31}
 p.traverse(o=>{if(o.isMesh)o.castShadow=true})
}
const softShade=flat(0x182035,{map:halo,transparent:true,depthWrite:false,opacity:.78});const pack=group();pack.visible=false
mesh(pack,new T.PlaneGeometry(1.68,1.08),softShade,0,.064,0).rotation.x=-PI/2;oval(pack,fabric,0,.33,0,.38,.39,.248)
box(pack,fabric,0,.335,0,.602,.49,.386)
box(pack,nylon,0,.055,0,.625,.12,.41)
box(pack,fabric,0,.58,0,.64,.14,.421)
box(pack,nylon,0,.495,.216,.607,.03,.035)
for(let side of [-1,1]){
 box(pack,nylon,side*.201,.368,.228,.061,.59,.045)
 box(pack,alloy,side*.201,.422,.261,.083,.083,.047)
 box(pack,nylon,side*.201,.422,.286,.05,.046,.013)
 box(pack,tape,side*.2,.179,.254,.056,.07,.012)
 box(pack,nylon,side*.1,.715,0,.028,.113,.048)
}
box(pack,nylon,0,.77,0,.224,.032,.048)
box(pack,ink,0,.316,.258,.254,.218,.042)
box(pack,tape,0,.316,.286,.166,.05,.01)
box(pack,tape,0,.316,.286,.05,.166,.01)
rod(pack,nylon,[-.34,.04,-.14],[-.34,1.24,-.14],.014)
mesh(pack,new T.PlaneGeometry(.34,.23),flag,-.17,1.13,-.14)
pack.traverse(o=>{if(o.isMesh&&o.material!==softShade)o.castShadow=true})

const items=[],segments=[]
for(let j=0;j<31;j++){
 let g=group();segments.push(g)
 for(let s of [-1,1])for(let i=0;i<11;i++){
 let d=j*40+i*3.6,x=center(d)+s*(10+rnd()*9),h=1+rnd()*8
 let o=shape(g,cliffs[(j*5+i+(s>0?3:0))%9],basalt,x+s*2.6,Y(d)-1.1,-d,2.4+rnd()*3,h*(.46+.21*sin(d*.11)),3+rnd()*3);o.rotation.y=rnd();o.castShadow=true
 if(i%2===0){rnd();rnd()}
 if(i%3===0)marker(g,d,s)
 }
}
for(let d=15;d<1100;d+=10){
 if(gaps.some(q=>abs(q.d-d)<10))continue
 let x=3.85*sin(d*.068),o=pack.clone();scene.add(o);o.position.set(center(d)+x,surface(d,x)-.042,-d);o.rotation.set(Math.atan(grade(d,x)),-.29*sin(d),Math.atan(cross(d,x)),'YXZ');items.push({o,d,x,k:'gem'})
 if(d>35&&d%30===15){let x2=d%120===15&&d!==375?0:x>0?-3.1:3.1,h=.8+rnd()*.52;let falling=d%90===45
 let id=(d-45)/30,geo=boulders[id%15],b=group()
 b.position.set(center(d)+x2,surface(d,x2),-d)
 let sz=geo.boundingBox.getSize(new T.Vector3()),mid=geo.boundingBox.getCenter(new T.Vector3())
 let scale=2*h/max(sz.x,sz.z),height=h*(1.07+.23*sin(id*2.3))+.19
 let core=shape(b,geo,basalt,-mid.x*scale,height-(geo.boundingBox.max.y*(height+.28)/sz.y),-mid.z*scale,scale,(height+.28)/sz.y,scale)
 b.rotation.y=id*2.4+.31;core.castShadow=core.receiveShadow=true
 if(!falling)for(let k=0;k<6;k++){
 let t=k*2.4+id,w=h*(.1+.24*abs(sin(k+id)))
 let chip=shape(b,cliffs[(id+k)%9],basalt,cos(t)*h*.83,.02,sin(t)*h*.83,w,w*.91,w*.74)
 chip.rotation.y=t;chip.castShadow=true}
 let contact=mesh(scene,new T.PlaneGeometry(h*3.4,h*3.2),softShade,b.position.x,surface(d,x2)+.045,-d)
 contact.rotation.set(Math.atan(grade(d,x2))-PI/2,0,Math.atan(cross(d,x2)),'ZXY')
 items.push({o:b,d,x:x2,k:falling?'bomb':'rock',h,height,contact})}
}
const arch=group();arch.position.set(center(1100),Y(1100),-1100)
for(let s of [-1,1]){
 rod(arch,ink,[s*7,-.6,0],[s*7,4.3,0],.41)
 rod(arch,fabric,[s*7,.15,0],[s*7,2.7,0],.42)
 rod(arch,ink,[s*7,4.25,0],[s*5.8,5.2,0],.43)
 rod(arch,nylon,[s*7,4,0],[s*8.6,1,3],.019)
}
rod(arch,ink,[-5.93,5.19,0],[5.93,5.19,0],.49)
const banner=tex(512,c=>{c.fillStyle='#f04b17';c.fillRect(0,0,512,512);c.fillStyle='white';c.textAlign='center';c.scale(1,5.1);c.font='italic 900 78px Arial';c.fillText('FINISH',256,78)})
mesh(arch,new T.PlaneGeometry(7,1.05),mat(0xffffff,{map:banner}),0,5.17,.5)
arch.traverse(o=>{if(o.isMesh)o.castShadow=true})

const poolLight=new T.PointLight(0xff4c10,0,10),sparks=new T.InstancedMesh(rockG,ember,78),ash=new T.Object3D()
scene.add(poolLight,sparks);sparks.frustumCulled=false
function heat(t){
 let near=gaps.find(q=>q.d>d-9&&q.d<d+60)
 sparks.visible=!!near;poolLight.intensity=0
 if(!near)return
 let u=near.d+near.w*.5
 poolLight.position.set(center(u)+x,Y(u)+1,-u);poolLight.intensity=39+9*sin(t*8)
 for(let i=0;i<78;i++){
 let f=(i*.379+t*(.45+.08*(i%6)))%1,z=u+sin(i*33)*near.w*.41
 ash.position.set(center(z)+sin(i*5.6)*7.6+f*.5,Y(z)+.09+f*(1+i%4),-z)
 ash.scale.set(.032,.105,.032).multiplyScalar(1-f);ash.rotation.z=.35*sin(i);ash.updateMatrix();sparks.setMatrixAt(i,ash.matrix)}
 sparks.instanceMatrix.needsUpdate=true
}

const rider=group(),torso=new T.Group(),helmet=new T.Group(),board=group(rider),pose=[]
const shell=mat(0xd84910),charcoal=mat(0x202936),trousers=mat(0x293442),trim=mat(0xe5aa4c),lens=mat(0x00a6ce,{metalness:.43,roughness:.1})
const deck=new T.Shape();deck.moveTo(-.151,-.68);deck.quadraticCurveTo(0,-1.08,.151,-.68);deck.quadraticCurveTo(.119,0,.151,.68);deck.quadraticCurveTo(0,1.08,-.151,.68);deck.quadraticCurveTo(-.119,0,-.151,-.68)
let deckG=new T.ExtrudeGeometry(deck,{depth:.033,bevelSize:.006,bevelThickness:.006,bevelSegments:2})
let dv=deckG.attributes.position;for(let i=0;i<dv.count;i++)dv.setZ(i,dv.getZ(i)+max(0,abs(dv.getY(i))-.57)**2*1.38)
deckG.computeVertexNormals();mesh(board,deckG,teal,0,.018,0).rotation.x=-PI/2
const vec=(...a)=>new T.Vector3(...a),quat=()=>new T.Quaternion()
const bones=[],rig=group(rider);rig.name='Ridge_03'
function bone(name,parent,x,y,z){
 const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);b.slot=bones.length;bones.push(b);return b
}
const hips=bone('Hips',rig,0,.99,0),spine=bone('Spine',hips,0,.112,0),chest=bone('Chest',spine,0,.144,0),upperChest=bone('UpperChest',chest,0,.119,0),neck=bone('Neck',upperChest,0,.124,0),head=bone('Head',neck,-.04,.154,0)
const pairs=[-1,1].map(s=>{
 const id=s<0?'Left':'Right'
 const clav=bone(id+'Clavicle',upperChest,0,.035,s*.058),arm=bone(id+'UpperArm',clav,0,0,s*.132)
 const elbow=bone(id+'Forearm',arm,0,-.147,s*.2615),wrist=bone(id+'Hand',elbow,0,-.147,s*.2615)
 const thigh=bone(id+'Thigh',hips,0,0,s*.109),shin=bone(id+'Shin',thigh,0,-.4,0),ankle=bone(id+'Foot',shin,0,-.4,0),toe=bone(id+'Toe',ankle,-.112,-.055,0)
 return {s,id,clav,arm,elbow,wrist,thigh,shin,ankle,toe}
})
const clothData=window.ridgeCloth
function dress(data,top){
 const index=[],weights=[],colors=[]
 function smooth(a,b,x){let k=cl((x-a)/(b-a),0,1);return k*k*(3-2*k)}
 for(let j=0;j<data.v.length;j+=3){
 const [x,y,z]=data.v.slice(j,j+3),h=abs(z),p=pairs[z>0?1:0],w=new Map()
 function blend(b,v){if(v>0)w.set(b,(w.get(b)||0)+v)}
 function chain(t,parts,k){
 let left=k
 for(let i=1;i<parts.length;i++){let [b,a,r]=parts[i],next=smooth(a-r,a+r,t)*left;blend(parts[i-1][0],left-next);left=next}
 blend(parts.at(-1)[0],left)
 }
 let color
 if(top){
 let arm=smooth(.12,.263,h)*smooth(1.13,1.335,y+.48*max(0,h-.19))
 chain(y,[[hips],[spine,1.1,.115],[chest,1.234,.11],[upperChest,1.354,.09],[neck,1.5,.054]],1-arm)
 chain(h,[[p.clav],[p.arm,.195,.09],[p.elbow,.452,.116],[p.wrist,.736,.049]],arm)
 color=arm>.65&&h>.655?0x172536:arm>.65&&h>.632?0xfbc95b:y<.979?0x252c39:y>1.477?0x192230:0xf25518
 }else{
 chain(-y,[[hips],[p.thigh,-.971,.116],[p.shin,-.59,.123],[p.ankle,-.21,.048]],1)
 color=y<.263?0x141b27:y>.52&&y<.655&&x<-.061?0x202736:0x333e50
 }
 let a=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=a.reduce((v,b)=>v+b[1],0)
 for(let i=0;i<4;i++){index.push(a[i]?.[0].slot||0);weights.push((a[i]?.[1]||0)/sum)}
 const c=new T.Color(color);colors.push(c.r,c.g,c.b)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(data.i)
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.computeVertexNormals()
 const model=new T.SkinnedMesh(g,mat(0xffffff,{vertexColors:true,roughness:.84}));model.name=data.name;model.frustumCulled=false;rig.add(model);return model
}
const jacket=dress(clothData[0],true),pants=dress(clothData[1],false)
const fabricMap=tex(256,c=>{for(let i=0;i<256;i++)for(let j=0;j<256;j++){const w=106+29*sin(i*1.55+j*3.1)+15*cos(j*1.55)+noise()*42;c.fillStyle='rgb('+w+','+w+','+w+')';c.fillRect(i,j,1,1)}})
fabricMap.wrapS=fabricMap.wrapT=T.RepeatWrapping
for(let mesh of [jacket,pants]){
 const p=mesh.geometry.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push((p.getZ(i)+p.getX(i)*.62)*2,p.getY(i)*2)
 mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.material.bumpMap=fabricMap;mesh.material.bumpScale=.014
}
const reflection=vista.clone();reflection.mapping=T.EquirectangularReflectionMapping
vista.onUpdate=()=>{reflection.needsUpdate=true;vista.onUpdate=null}
lens.envMap=reflection;lens.envMapIntensity=1.35;lens.roughness=.16
const identity=quat(),down=vec(0,-1,0)
function orient(b,q){b.localQ.copy(q);b.quaternion.copy(b.parent.localQ||identity).invert().multiply(q)}
function locate(b){return b.at.copy(b.position).applyQuaternion(b.parent.localQ).add(b.parent.at)}
function solve(a,b,end,target,pole,rest,frame){
 const start=locate(a),axis=vec().subVectors(target,start)
 const distance=cl(axis.length(),.01,2*rest.length()-.00001);axis.normalize()
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const hinge=start.clone().addScaledVector(axis,distance*.5).addScaledVector(pole,Math.sqrt(max(0,rest.lengthSq()-distance*distance*.25)))
 const alignment=(from,to)=>quat().setFromUnitVectors(rest.clone().normalize().applyQuaternion(frame),to.clone().sub(from).normalize()).multiply(frame)
 orient(a,alignment(start,hinge));locate(b)
 orient(b,alignment(hinge,target));locate(end)
}
function animateBody(c,tuck,look,lean){
 hips.position.copy(torso.position);hips.at.copy(hips.position)
 const q=torso.quaternion
 orient(hips,quat().setFromEuler(new T.Euler(-.025,-.21-.13*shift,.055+.06*c,'YXZ')))
 for(let [b,k] of [[spine,.47],[chest,.81],[upperChest,1]]){locate(b);orient(b,hips.localQ.clone().slerp(q,k))}
 const gaze=quat().setFromEuler(new T.Euler(-.13-.13*c,look,-lean*.64,'YXZ'))
 locate(neck);orient(neck,q.clone().slerp(gaze,.56));locate(head);orient(head,gaze)
 for(let fn of pose)fn(c,tuck)
}

head.add(helmet)
oval(upperChest,shell,.091,.088,0,.108,.068,.157)
oval(upperChest,ink,-.026,.177,0,.101,.121,.11)
helmet.position.set(0,0,0);helmet.scale.setScalar(.91)
oval(helmet,charcoal,0,-.028,0,.126,.141,.122)
oval(helmet,white,0,.032,.008,.152,.137,.171)
oval(helmet,black,0,.008,-.092,.153,.084,.116)
oval(helmet,lens,0,.015,-.118,.15,.066,.078)
oval(helmet,black,0,.003,.024,.157,.033,.158)
for(let s of [-1,1]){
 oval(helmet,ink,s*.128,-.056,0,.029,.061,.059)
 oval(helmet,trim,s*.153,-.043,0,.008,.021,.021)
 for(let j=0;j<3;j++)oval(helmet,charcoal,s*(.032+.027*j),.161-j*.011,.027,.007,.006,.045)
 rod(upperChest,ink,[.131,.065,s*.117],[.132,-.243,s*.115],.017)
}
const bib=tex(256,c=>{c.fillStyle='#122234';c.fillRect(0,0,256,256);c.fillStyle='#ff6a22';c.fillRect(0,0,256,40);c.fillStyle='white';c.textAlign='center';c.font='bold 26px Arial';c.fillText('V O L C A N O',128,30);c.font='italic 900 162px Arial';c.fillText('03',122,196);c.fillStyle='#fff';c.fillRect(22,216,212,8)})
const badge=mesh(upperChest,new T.CylinderGeometry(.205,.183,.257,24,1,true,-.78,1.56),mat(0xffffff,{map:bib}),.02,-.08,0)
badge.scale.z=.81;badge.rotation.y=PI/2
for(const p of pairs){
 const {s,clav,arm,elbow,wrist,thigh,shin,ankle,toe}=p
 const boot=group(ankle);boot.position.y=-.045
 box(boot,black,0,-.082,0,.306,.044,.165);box(boot,orange,0,-.083,0,.311,.012,.17)
 oval(boot,black,-.03,0,0,.172,.078,.078)
 box(boot,white,-.023,-.055,0,.308,.026,.137)
 box(boot,charcoal,.087,.055,0,.049,.226,.162).rotation.z=-.14
 for(let k=0;k<2;k++)box(boot,trim,-.08+.093*k,.043+.04*k,0,.036,.046,.158)

 const palm=bone(p.id+"Palm",wrist,0,0,0)
  const leather=mat(0x121a23),panel=mat(0x344051)
 oval(palm,leather,0,.012,0,.046,.061,.025)
 oval(palm,panel,0,.013,.016,.041,.045,.013)
 for(let j=0;j<4;j++){
 const finger=bone(p.id+"Digit"+j,palm,0,0,0);finger.position.set((j-1.5)*.021,.048,0)
 finger.rotation.z=(1.5-j)*.075
 const l=[.056,.062,.058,.046][j]
 rod(finger,leather,[0,0,0],[0,l*.63,-.006],.012,.011)
 rod(finger,leather,[0,l*.63,-.006],[0,l,-.019],.011,.009)
 oval(finger,panel,0,.009,.006,.009,.015,.007)
 }
 const thumb=bone(p.id+"Thumb",palm,0,0,0);rod(thumb,leather,[-s*.025,-.012,0],[-s*.057,.029,-.018],.022,.016)
 rod(thumb,leather,[-s*.057,.029,-.018],[-s*.055,.053,-.033],.016,.012)


 const digits=palm.children.filter(o=>o.isBone)
 const restArm=elbow.position.clone(),restLeg=shin.position.clone(),targetFoot=vec(0,.19,s*.289)
 pose.push((bend,jump)=>{
 const qa=quat().setFromEuler(new T.Euler(0,-s*.31,0))
 solve(thigh,shin,ankle,targetFoot,vec(-1,0,s*(.29+.12*bend)+.1*pelvis),restLeg,qa)
 orient(ankle,qa);locate(toe);orient(toe,qa)
 digits.forEach((digit,j)=>digit.rotation.x=-.16-.24*bend-.17*jump+.03*j)
 const inner=cl(-s*pelvis,0,1),outer=cl(s*pelvis,0,1)
 locate(clav)
 const cq=upperChest.localQ.clone().multiply(quat().setFromEuler(new T.Euler(s*(.135*inner-.09*outer-.085*jump),-s*(.13+.16*jump+.09*braking),0)))
 orient(clav,cq)
 const shoulder=locate(arm),outward=vec(0,0,s).applyQuaternion(cq),forward=vec(-1,0,0).applyQuaternion(cq)
 const target=shoulder.clone().addScaledVector(outward,(s<0?.334:.25)+.11*pressure+.065*outer+.04*s*shift)
 target.addScaledVector(forward,(s>0?.24:.057)+.06*braking)
 target.y=shoulder.y-.408-.103*inner+.136*outer+.1*jump+.08*unweight
 target.z+=s*(.058+.072*pressure)-.055*shift
 if(s>0)target.lerp(vec(-.23,.267,.23),jump*.93)
 else target.addScaledVector(outward,.12*jump)
 const pole=outward.clone().multiplyScalar(.47).addScaledVector(forward,-.79);pole.y-=.62
 solve(arm,elbow,wrist,target,pole,restArm,cq)
 const lower=wrist.at.clone().sub(elbow.at).normalize()
 const back=outward.clone().addScaledVector(forward,-.45);back.addScaledVector(lower,-lower.dot(back)).normalize()
 const across=vec().crossVectors(lower,back).normalize()
 orient(wrist,elbow.localQ)
 palm.quaternion.copy(wrist.localQ).invert().multiply(quat().setFromRotationMatrix(new T.Matrix4().makeBasis(across,lower,back)))
 })
}
for(let b of bones){b.at=vec();b.localQ=quat()}
rig.updateMatrixWorld(true)
const skeleton=new T.Skeleton(bones)
for(let part of [jacket,pants])part.bind(skeleton)

rider.traverse(o=>{if(o.isMesh)o.castShadow=true});const tracks=new T.InstancedMesh(new T.PlaneGeometry(.09,.56),flat(0x7796c3,{transparent:true,opacity:.45}),96)
scene.add(tracks);tracks.frustumCulled=false
let trailIndex=0,mark=-1
const shadow=mesh(scene,new T.PlaneGeometry(2.7,3.9),flat(0x211331,{map:halo,transparent:true,depthWrite:false}))
const bits=[],dust=new T.InstancedMesh(new T.PlaneGeometry(1,1),flat(0xf7fcff,{map:halo,transparent:true,opacity:.53,depthWrite:false}),128),dummy=new T.Object3D();scene.add(dust);dust.frustumCulled=false
let flakePos=new Float32Array(1200)
for(let i=0;i<flakePos.length;i++)flakePos[i]=rnd()*36-18
let flakeG=new T.BufferGeometry();flakeG.setAttribute('position',new T.BufferAttribute(flakePos,3));let flakes=new T.Points(flakeG,new T.PointsMaterial({size:.067,color:0xffeac8,transparent:true,opacity:.76}));scene.add(flakes)
const key={},hud=$('#hud'),warn=$('#alert'),note=$('#note'),menu=$('main'),pause=$('#pause'),start=$('#start'),bar=$('progress')
// CMU Graphics Lab 16_01, frames 35–256: hip height and knee flexion, 120 Hz.
const capture=[[17.817,18.597],[17.82,18.678],[17.82,18.737],[17.817,18.801],[17.816,18.863],[17.812,18.947],[17.809,19.116],[17.808,19.392],[17.809,19.715],[17.808,20.073],[17.797,20.489],[17.787,20.977],[17.781,21.533],[17.771,22.211],[17.761,23],[17.746,23.833],[17.725,24.667],[17.702,25.503],[17.681,26.378],[17.66,27.273],[17.629,28.193],[17.597,29.151],[17.566,30.145],[17.531,31.144],[17.491,32.179],[17.454,33.244],[17.415,34.293],[17.374,35.309],[17.338,36.337],[17.291,37.383],[17.234,38.456],[17.18,39.563],[17.128,40.692],[17.072,41.846],[17.013,43.029],[16.947,44.26],[16.881,45.517],[16.817,46.781],[16.747,48.051],[16.677,49.343],[16.606,50.674],[16.525,52.058],[16.445,53.459],[16.364,54.874],[16.282,56.289],[16.195,57.728],[16.104,59.172],[16.013,60.651],[15.922,62.164],[15.835,63.678],[15.748,65.177],[15.665,66.617],[15.586,68.037],[15.502,69.469],[15.412,70.959],[15.333,72.383],[15.253,73.787],[15.168,75.223],[15.081,76.634],[14.997,77.932],[14.919,79.056],[14.847,80.071],[14.787,80.929],[14.73,81.695],[14.673,82.384],[14.629,82.893],[14.597,83.247],[14.576,83.44],[14.575,83.467],[14.59,83.354],[14.612,83.096],[14.642,82.641],[14.69,81.968],[14.765,81.049],[14.866,79.801],[14.982,78.26],[15.11,76.535],[15.251,74.681],[15.408,72.652],[15.583,70.406],[15.763,68.028],[15.957,65.523],[16.158,62.892],[16.37,60.163],[16.612,57.338],[16.866,54.415],[17.126,51.364],[17.401,48.193],[17.691,44.949],[17.983,41.651],[18.273,38.315],[18.566,34.933],[18.853,31.583],[19.134,28.353],[19.407,25.463],[19.667,23.147],[19.911,21.519],[20.137,20.471],[20.351,19.893],[20.561,19.66],[20.769,19.602],[20.967,19.697],[21.152,19.997],[21.321,20.465],[21.478,21.094],[21.629,21.872],[21.767,22.701],[21.895,23.589],[22.015,24.538],[22.121,25.456],[22.214,26.26],[22.296,26.968],[22.366,27.541],[22.42,27.94],[22.462,28.215],[22.494,28.358],[22.507,28.36],[22.5,28.229],[22.485,28.011],[22.467,27.699],[22.429,27.291],[22.378,26.83],[22.32,26.34],[22.247,25.815],[22.159,25.313],[22.062,24.884],[21.955,24.508],[21.839,24.125],[21.705,23.79],[21.556,23.471],[21.402,23.148],[21.241,22.828],[21.059,22.526],[20.87,22.238],[20.676,22.058],[20.468,22.005],[20.243,22.051],[20.006,22.129],[19.764,22.218],[19.511,22.345],[19.238,22.929],[18.943,24.114],[18.616,26.082],[18.343,28.529],[18.074,31.045],[17.784,33.293],[17.563,35.401],[17.395,37.483],[17.19,39.695],[16.976,42.084],[16.807,44.503],[16.683,46.831],[16.587,49.127],[16.478,51.499],[16.346,53.832],[16.225,55.896],[16.144,57.41],[16.101,58.282],[16.076,58.647],[16.06,58.674],[16.06,58.457],[16.069,58.063],[16.095,57.535],[16.135,56.9],[16.177,56.231],[16.223,55.521],[16.278,54.732],[16.334,53.825],[16.397,52.717],[16.473,51.413],[16.552,50.014],[16.631,48.621],[16.71,47.278],[16.784,45.967],[16.861,44.631],[16.939,43.248],[17.004,41.836],[17.067,40.397],[17.135,38.97],[17.201,37.572],[17.258,36.261],[17.305,35.057],[17.349,33.931],[17.391,32.877],[17.433,31.875],[17.471,30.879],[17.505,29.888],[17.532,28.957],[17.554,28.063],[17.582,27.224],[17.609,26.529],[17.629,25.986],[17.645,25.498],[17.658,25.067],[17.672,24.67],[17.684,24.238],[17.694,23.82],[17.705,23.473],[17.714,23.177],[17.719,22.857],[17.723,22.533],[17.727,22.18],[17.734,21.812],[17.743,21.46],[17.749,21.182],[17.753,20.956],[17.758,20.732],[17.766,20.532],[17.771,20.375],[17.776,20.251],[17.78,20.16],[17.782,20.093],[17.785,20.02],[17.793,19.929],[17.799,19.783],[17.796,19.637],[17.795,19.498],[17.799,19.352],[17.802,19.218],[17.803,19.155],[17.802,19.099],[17.807,19.045]]
let kit=0,view=0,fall=null,fallTime=0,slip=0,excess=0,flex=0,flexV=0,front=-42,reason='',lastRumble=-9
const restDeck=dv.clone()
function cleanupFall(){if(fall){fall.free();fall=null}}
function save(k,v){try{localStorage.setItem('lava-board-'+k,JSON.stringify(v))}catch{}}
function capturedMotion(){
 let delta=(gaps[track]?.d-d)/v
 let frame=land?178+66*(1-land):air?105+73*cl(flight/1.04,0,1):delta<1.08&&delta>0?40+65*cl((1.08-delta)/.65,0,1):35
 let i=cl(Math.round(frame)-35,0,capture.length-1),[height,knee]=capture[i]
 return (air?cl(1-flight*2,0,1)+cl((flight-.69)*3,0,1):1)*.13*cl((knee-20)/62,0,1)+.05*cl((18-height)/3,-1,1)
}
const routeSelect=$('#route'),gear=$('#kit'),sound=$('#audio')
function loadGear(){
 let wins=get('wins')||0
 gear.options[1].disabled=!wins;gear.options[2].disabled=!(wins&2)
 gear.options[1].textContent=wins?'刻滑板 · 強抓地':'刻滑板 🔒 完賽解鎖'
 gear.options[2].textContent=wins&2?'浮雪板 · 抗下陷':'浮雪板 🔒 計時達標'
 let n=get('gear')||0;kit=gear.options[n]&&!gear.options[n].disabled?n:0;gear.selectedIndex=kit
 teal.color.setHex([0x0bc9be,0xff6324,0xedc745][kit])
}
function choose(){
 routeSelect.selectedIndex=trail;loadGear()
 let best=get('time'+trail)
 $('#desc').textContent=['滑完 1,100 公尺，看到起跳提示就跳。橘色補給包恢復 1 格護具。','72 秒內完成冰谷。入彎前減速，連續急轉容易側滑。','雪崩在身後 42 公尺，維持速度穿過粉雪。'][trail]+(best?'　最佳 '+best.toFixed(1)+' 秒':'')
 $('main small').textContent='VOLCANIC RUN　/　0'+(trail+1)
}
routeSelect.onchange=()=>{let url=new URL(location.href);url.searchParams.set('trail',routeSelect.selectedIndex);location.assign(url.href)}
gear.onchange=()=>{save('gear',gear.selectedIndex);loadGear();gear.blur()}
$('#again').onclick=()=>{state='menu';reset();ui();choose();$('h1').textContent='火山極速滑雪'}
$('#view').onclick=()=>{view=(view+1)%3;$('#view').textContent=['跟拍 V','第一人稱 V','低角度 V'][view];$('#view').blur()}
let ac,wind,cut,rumble,enabled=get('sound')!==false
function labelSound(){sound.textContent=enabled?'音效 開':'音效 關'}
labelSound()
function channel(hz){
 let f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.Q.value=.66;f.frequency.value=hz;g.gain.value=0
 let b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),a=b.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 let n=ac.createBufferSource();n.buffer=b;n.loop=true;n.connect(f).connect(g).connect(ac.destination);n.start()
 return {f,g,n}
}
function initAudio(){
 if(!enabled||!window.AudioContext)return
 if(!ac){ac=new AudioContext();wind=channel(476);cut=channel(3500);rumble=channel(81)}
 ac.resume().catch(()=>{})
}
function audioLevel(a,b,c){
 if(!ac)return
 for(let [o,v] of [[wind,a],[cut,b],[rumble,c]])o.g.gain.setTargetAtTime(enabled?v:0,ac.currentTime,.07)
}
function noiseHit(freq,duration,gain){
 if(!ac||!enabled)return
 const u=channel(freq),t=ac.currentTime
 u.g.gain.setValueAtTime(gain,t);u.g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 u.n.stop(t+duration)
}
sound.onclick=()=>{enabled=!enabled;save('sound',enabled);labelSound();if(enabled)initAudio();else ac?.suspend();sound.blur()}

const avalanche=group(),plume=[]
for(let i=0;i<30;i++){let p=new T.Sprite(new T.SpriteMaterial({color:0xdde8ff,map:halo,transparent:true,depthWrite:false,opacity:.67}));avalanche.add(p);plume.push(p)}
const ashField=new T.Points(flakeG,new T.PointsMaterial({size:.044,color:0x42394a,transparent:true,opacity:.67}))
scene.add(ashField)
const fragments=new T.InstancedMesh(rockG,stone,64),shard=new T.Object3D()
scene.add(fragments);fragments.frustumCulled=false
function updateWorld(t,play){
 let delta=d-front
 avalanche.visible=trail===2&&play&&delta<13
 if(avalanche.visible){
 avalanche.position.set(posX(),surface(d,x),-front)
 plume.forEach((o,i)=>{let a=t*1.7+i*5;o.position.set(sin(i*4)*7+cos(a),1.4+sin(a)*1.4,-1.7-2*sin(a*.6));o.scale.setScalar(7+3*sin(i))})
 }
 ashField.position.set(cam.position.x+sin(t)*4,cam.position.y-2,cam.position.z-3)
 ashField.rotation.z=.09*t
 let n=0
 for(let q of items)if(q.k==='bomb'&&q.d-d<48&&q.d-d> -5){
 for(let i=0;i<24;i++){
 let f=cl((38-(q.d-d)-i*.28)/23,0,1)
 let off=(1-f)*Math.sign(q.x||1)*8
 shard.position.set(center(q.d)+q.x+off+sin(i*4.8)*1.65,surface(q.d,q.x)+.09+7*(1-f)+abs(sin(11*f+i))*(1-f)*2,-q.d+cos(i)*1.9)
 shard.rotation.set(i,t*3,i+t);shard.scale.setScalar(.05+.107*abs(sin(i*49)));shard.updateMatrix();fragments.setMatrixAt(n++,shard.matrix)
 }}
 fragments.count=n;fragments.instanceMatrix.needsUpdate=true
 for(let j=0;j<dv.count;j++){let u=abs(restDeck.getY(j));dv.setZ(j,restDeck.getZ(j)+flex*(u*u-.084)*1.5)}
 dv.needsUpdate=true
 let danger=play&&trail===2?cl((32-delta)/29,0,1):0
 $('#snowFront').style.opacity=danger*.87
 if(!play)return
 $('#clock').textContent=trail===2?'雪崩距離 '+Math.ceil(delta)+' m':trail===1?'剩 '+max(0,72-time).toFixed(1)+' 秒':time.toFixed(1)+' 秒'
 if(trail===2&&delta<16&&notify<=0)say('雪崩逼近！',.65)
 if(ac&&enabled){
 audioLevel(.038+v*.004,air?0:.024+.05*pressure+.11*braking+.08*slip,.048+(trail===2?.28*cl(1-delta/42,0,1):0))
 cut.f.frequency.setTargetAtTime(1800+iceLevel(d,x)*2100,ac.currentTime,.12)
 if(time-lastRumble>11){noiseHit(69,3.1,.54);lastRumble=time}
 }
}
function posX(){return center(d)+x}

let edge=0,pelvis=0,pressure=0,prep=0,flight=0,braking=0,unweight=0,shift=0
const maxHealth=4
let state='menu',d,x,v,side,air,vy,angle,turn,health,gems,points,passed,time,cool,notify,rot,launch,queued,track,tilt,combo,land
function get(k){try{return JSON.parse(localStorage.getItem('lava-board-'+k))}catch{}}
function stats(){$('#best').textContent='最佳 '+(get('best')||0)+' 分　'+'★'.repeat(get('stars')?.[0]||0)}
function reset(){cleanupFall();slide=null;slip=excess=flex=flexV=0;front=-42;reason="";lastRumble=-9;
 d=x=side=air=vy=angle=turn=gems=points=passed=time=cool=notify=rot=queued=tilt=combo=land=0
 edge=pelvis=pressure=prep=flight=braking=unweight=shift=0;mark=-1;trailIndex=0;tracks.count=0;v=13;health=maxHealth;bits.length=0;track=0;for(let q of gaps)q.burn=false;for(let o of items)o.done=false
}
function say(t,n=1.1){note.textContent=t;notify=n}
function ui(){
 for(let k in key)key[k]=false
 let play=state==='play',paused=state==='pause'
 menu.hidden=play||paused;pause.hidden=!menu.hidden;hud.hidden=bar.hidden=$('footer').hidden=!play
 pause.textContent=paused?'繼續 ▶':'暫停 Ⅱ';note.hidden=true;warn.hidden=!paused
 $('#again').hidden=!paused;$('#clock').hidden=$('#view').hidden=!play
 if(!play)audioLevel(0,0,0)
 if(paused)warn.textContent='比賽暫停'
}
start.disabled=true;window.snowReady.then(()=>start.disabled=false).catch(()=>start.textContent='物理引擎未載入，請重新整理');start.onclick=()=>{start.blur();initAudio();reset();state='play';ui()}
pause.onclick=()=>{if(['pause','play'].includes(state)){state=state==='play'?'pause':'play';ui()}}
onblur=()=>{if(state==='play')pause.click()}
function press(k){if(k==='Space'&&!key[k])queued=.14;key[k]=true}
onkeydown=e=>{if(e.code==='KeyV'&&state==='play'&&!e.repeat)$('#view').click();if(e.code==='Escape'&&!e.repeat)pause.click();if(state!=='play')return;if(['ArrowLeft','ArrowRight','ArrowDown','KeyA','KeyD','KeyS','Space'].includes(e.code)){e.preventDefault();press(e.code)}}
onkeyup=e=>key[e.code]=false
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k);b.classList.add('active')}
 b.onlostpointercapture=()=>{key[b.dataset.k]=false;b.classList.remove('active')}
}
function end(win){cleanupFall();
 if(win){
 let pb=get('time'+trail)
 if(!pb||pb>time)save('time'+trail,time)
 save('wins',(get('wins')||0)|(1<<trail))
 loadGear()
 }
 state='end';ui();points+=Math.floor(d)+(win?health*150:0)
 let stars=win?1+(gems>=18)+(health>=3):0
 try{localStorage.setItem('lava-board-best',Math.max(points,get('best')||0));localStorage.setItem('lava-board-stars',JSON.stringify([max(stars,get('stars')?.[0]||0)]))}catch{}
 stats();$('h1').textContent=win?(trail===1?'計時達標':trail===2?'逃離雪崩':'成功下山'):(reason||'護具耗盡');$('#desc').textContent=Math.floor(d)+' 公尺　'+points+' 分　補給包 '+gems+'　越過 '+passed+' 道裂縫　'+time.toFixed(1)+' 秒'
 start.textContent='再滑一次　↗'
}
let slide=null
const pathRate=u=>(center(u+.05)-center(u-.05))*10
function hit(text,severe=false,rock=null){
 if(cool>0||fall)return
 noiseHit(150,.4,.24);health--;cool=1.32;say(text+'　護具 −1')
 if(!severe){v*=.59;side*=-.39;if(health<=0)end(false);return}
 if(!hips.at.lengthSq())animateBody(.3,0,0,0)
 const wall=abs(x)>=7.34,along=pathRate(d),speed=Math.hypot(v,side)
 const bias=rock?cl((x-rock.x)/(rock.h+.29),-1,1):0
 const sign=wall?-Math.sign(x):Math.sign(bias||side||turn||1)
 const retain=rock?.56+.26*abs(bias):wall?.71:.91
 let lateral=wall?sign*abs(side)*.36:side*retain
 if(rock)lateral+=sign*speed*(.10+.22*abs(bias))
 slide={vx:along*v*retain+lateral,dist:0,lift:air,up:rock?min(4.1,1.3+.105*speed*rock.h):wall?1.35:.44,stand:0,origin:d}
 fall=window.tumble(hips,head,pairs,board,sign,speed)
 fallTime=0;v*=retain;side=lateral;air=vy=angle=rot=0;queued=0
}
function slideStep(dt){
 fallTime+=dt;fall.step()
 const s=slide,sx=cross(d,x),path=pathRate(d),sy=grade(d,x)-sx*path
 const norm=9.81/(1+sx*sx+sy*sy)
 const ice=iceLevel(d,x),deep=powder(d,x)*(1-ice)
 const speed=Math.hypot(v,s.vx)
 const grip=.56-.30*ice+.34*deep+.49*cl((fallTime-1.85)/1.25,0,1)
 if(s.lift<=0&&s.up<=0){
 const drag=max(0,1-dt*(norm*grip/max(.1,speed)+.009*speed))
 s.vx=(s.vx-sx*norm*dt)*drag
 v=max(0,(v-sy*norm*dt)*drag)
 }else{
 s.up-=9.81*dt;s.lift+=s.up*dt
 if(s.lift<=0){s.lift=0;s.up=0;noiseHit(205,.23,.23)}
 }
 const old=d,prev=x
 d=min(1100,d+v*dt);x+=s.vx*dt+center(old)-center(d)
 if(abs(x)>7.36){
 const dir=Math.sign(x);x=dir*7.35
 const approach=s.vx-pathRate(d)*v
 v*=.80;s.vx=pathRate(d)*v-dir*abs(approach)*.28
 noiseHit(180,.16,.12)
 }
 for(const q of items){
 if(q.done||q.k==='gem'||abs(q.d-d)>2||s.lift>q.height)continue
 if(Math.hypot(q.d-d,q.x-x)<q.h+.29){
 q.done=true;v*=.51;s.vx=v*pathRate(d)+Math.sign(x-q.x||1)*2.9
 s.up=1.7;noiseHit(165,.22,.21)
 }}
 side=s.vx-v*pathRate(d)
 s.dist+=Math.hypot(d-old,x-prev+center(d)-center(old))
 let g=gaps[track]
 if(g&&d>=g.d){
 if(!g.burn&&s.lift<.04){g.burn=true;noiseHit(115,.38,.19);say('滑入裂縫　救援中');v*=.56;s.vx*=.56}
 if(d>=g.d+g.w)track++
 }
 // Snow dragged by the suit and the board as the rider comes to rest.
 for(let q of bits){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=9.81*dt;q.t-=dt}
 if(!s.lift&&speed>2){
 for(let i=0;i<2;i++)bits.push({x:center(d)+x+(rnd()-.5)*.8,y:surface(d,x)+.16,z:-d+.27,vx:(rnd()-.5)*3-s.vx*.1,vy:rnd()*2.7,t:.23+rnd()*.4})
 }
 while(bits.length>128||bits[0]?.t<0)bits.shift()
 if(!s.lift&&fallTime>.9&&speed<4.5)s.stand+=dt
 if(s.stand>=.52){
 if(g&&g.burn&&d>=g.d&&d<g.d+g.w){d=g.d+g.w+.25;track++}
 let distance=Math.round(s.dist)
 cleanupFall();slide=null;cool=.92;side=0;land=.48;rot=turn=edge=pelvis=pressure=slip=excess=shift=braking=0
 if(health<=0){end(false);return}
 if(d>=1100){end(true);return}
 say('滑出 '+distance+' m　重新站穩',1.35)
 }else if(d>=1100)end(health>0)
}

function step(dt){
 time+=dt;cool-=dt;notify-=dt;land=max(0,land-dt*4)
 if(trail===1&&time>=72){reason='超過 72 秒';end(false);return}
 if(trail===2){front+=dt*(15.8+min(4,time*.079));if(front>=d){reason='被雪崩追上';end(false);return}}
 if(fall){slideStep(dt);return}
 const input=Number(!!(key.ArrowRight||key.KeyD))-Number(!!(key.ArrowLeft||key.KeyA)),brake=key.ArrowDown||key.KeyS
 turn+=(input-turn)*(1-exp(-dt*9))
 const follow=(a,b,k)=>a+(b-a)*(1-exp(-dt*k))
 const toLip=(gaps[track]?.d-d)/v
 const loading=!air&&toLip>0&&toLip<1.03?cl((1.03-toLip)*2.9,0,1):0
 prep=follow(prep,loading,air?21:12)
 braking=follow(braking,brake&&!air?1:0,9)
 flight=air?flight+dt:0
 let switchSide=edge*input<-.08
 unweight=follow(unweight,switchSide?1:0,switchSide?20:7)
 let speedFactor=cl(v/16,.52,1)
 edge=follow(edge,air?0:cl(turn*.83+side*.029,-1,1)*speedFactor,air?10:8)
 pelvis=follow(pelvis,edge,10)
 pressure=follow(pressure,abs(edge)*(1-unweight*.64),12)
 shift=follow(shift,air?0:cl((input-turn)*1.7,-1,1),9)
 const hill=grade(d,x),bankSlope=cross(d,x),normal=9.81/Math.hypot(1,hill,bankSlope),ice=iceLevel(d,x),deep=powder(d,x)*(1-ice),friction=.055-.029*ice+deep*(kit===2?.018:.061)
 const demand=abs(turn)*(v*v/30)+abs(side)*.32+abs(shift)*2
 const grip=(14.1-6.8*ice+1.7*deep)*(kit===1?1.17:kit===2?.94:1)
 slip=follow(slip,air?0:cl((demand-grip)/7,0,1),7)
 excess=max(0,excess+dt*(slip>.55?slip*1.42:-1.9))
 if(excess>.52){excess=0;hit('板刃失去抓地',true);if(fall||state!=='play')return}
 flexV+=dt*(198*((air?0:pressure*.027+land*.042)-flex)-16*flexV);flex+=flexV*dt
 if(air===0){
 v=cl(v+dt*(-normal*hill-normal*friction-.0035*v*v-abs(turn)*.65-(brake?7.1:0)),min(8.5,v+dt*3.4),29)
 side+=dt*(-normal*bankSlope+turn*(19-ice*6+slip*3)*(kit===1?1.05:1)-side*(2.19-.82*ice-.53*slip))
 if(brake&&deep>.72&&v>19&&abs(turn)>.82&&kit!==2){hit("板頭陷入粉雪",true);if(fall||state!=="play")return}
 if(queued>0){vy=6.48+flex*7+v*hill+side*bankSlope;air=.002;angle=0;queued=0;launch=d}
 }else{angle+=input*dt*5.68;side+=input*dt*1.12}
 queued-=dt
 let old=d,prevX=x;d+=v*dt;x+=side*dt
 if(abs(x)>7.36){x=cl(x,-7.35,7.35);hit('碰到岩壁',abs(side)>6);if(fall)return;side=-Math.sign(x)*3}
 if(state!=='play')return
 if(air>0){
 vy-=12.2*dt;air+=vy*dt+surface(old,prevX)-surface(d,x)
 if(air<=0){
 air=0;land=1;let err=abs(Math.atan2(sin(angle),cos(angle)))
 noiseHit(280,.24,.19);if(err>1.38){hit('落地偏轉過大',true);if(fall)return}
 else if(abs(angle)>4.9){points+=250;say('轉體 360°　+250')}
 rot=Math.atan2(sin(angle),cos(angle));angle=0
 }}
 rot*=exp(-dt*11)
 if(state!=='play')return
 let gap=gaps[track]
 if(gap&&d>=gap.d){
 if(air<.031&&!gap.burn){gap.burn=true;hit('掉入熔岩');if(state!=='play'||fall)return;vy=4.6;air=.1}
 if(d>=gap.d+gap.w){if(!gap.burn){passed++;points+=120;say('飛越熔岩　+120')}track++}
 }
 for(let q of items){
 if(q.done||q.d<old-2||q.d>d+2)continue
 if(q.k==='gem'){if(abs(q.d-d)<1&&abs(q.x-x)<.88&&air<.86){q.done=true;gems++;points+=50;const repair=health<maxHealth;if(repair)health++;say((repair?'護具 +1':'護具已滿')+'　+50 分',1.25)}}
 else if(Math.hypot(q.d-d,q.x-x)<q.h+.29&&air<q.height){q.done=true;hit(q.k==='bomb'?'撞上落石':'撞上黑岩',q.h>1.02&&v>14,q);if(state!=='play'||fall)return;let push=Math.sign(x-q.x)||Math.sign(-q.x)||1;side=push*(3+3*q.h);air=max(air,.08);vy=max(vy,grade(d,x)*v+2.5+1.8*q.h);rot=push*.62}
 }
 if(!air&&d-mark>.36){
 dummy.position.set(center(d)+x,surface(d,x)+.024,-d)
 dummy.rotation.set(Math.atan(hill)-PI/2,-Math.atan((center(d+.1)-center(d-.1))*5+side/v),0,'YXZ')
 dummy.scale.setScalar(1);dummy.updateMatrix();tracks.setMatrixAt(trailIndex++%96,dummy.matrix);tracks.count=min(96,trailIndex);tracks.instanceMatrix.needsUpdate=true;mark=d
 }
 if(!air)for(let i=0;i<(brake||slip>.24||unweight>.31||land>.36?4:abs(edge)>.45?1:0);i++)bits.push({x:center(d)+x+rnd()*.28-.14,y:surface(d-.63,x)+.072,z:-d+.63,vx:(rnd()-.5)*4-side*.52,vy:rnd()*(brake?4.8:2.45),t:.27+rnd()*.31})
 for(let q of bits){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=dt*7;q.t-=dt}
 while(bits.length>128||bits[0]?.t<0)bits.shift()
 if(d>=1100){d=1100;end(true)}
}

function draw(t){
 let play=state==='play',wide=cam.aspect>1,pos=center(d)+x,base=surface(d,x),heading=Math.atan((center(d+3)-center(d-3))/6),pitch=Math.atan(grade(d,x)+cross(d,x)*side/v)
 let behind=(wide?4.28:5.55)+(fall?1.16*min(1,fallTime*3,1-slide.stand/.52):0)
 cam.position.set(center(d-behind)+x*.85,Y(d)+(base-Y(d))*.38+2.77+air*.56,-d+behind)
 let focus=d+10;cam.lookAt(center(focus)+x*.65,Y(focus)+.39+air*.35,-focus)
 cam.rotateZ(-turn*.036)
 const pov=play&&!fall?view:0
 if(pov===1){
 cam.position.set(pos,base+1.41+air-.23*pressure,-d-.34)
 cam.lookAt(center(d+13)+x+side*.18,Y(d+13)+.22+air*.45,-d-13);cam.rotateZ(-edge*.14)
 }else if(pov===2){
 cam.position.set(center(d-3.58)+x*.87+1.22,base+1.12+air*.38,-d+3.58)
 cam.lookAt(center(d+4)+x*.85,base+.83+air*.76,-d-4)
 }
 rider.visible=pov!==1
 const fov=58+cl((v-12)*.52,0,10)+(pov===1?8:0)
 if(abs(cam.fov-fov)>.04){cam.fov=fov;cam.updateProjectionMatrix()}
 const height=max(pov===2?.94:pov===1?.87:.74,cam.aspect/2.96),width=cam.aspect/(3*height)
 const pan=cl(.518+heading*(wide?.205:.085)+x*.001,width/2,1-width/2)
 vista.repeat.set(width,1/height)
 vista.offset.set(pan-width*.5,1-(1+.022*(1+sin(d*.058))+air*.009)/height)
 const smooth=z=>{let f=cl(z,0,1);return f*f*(3-2*f)}
 const pop=air?smooth(flight/.09)*(1-smooth((flight-.09)/.19)):0
 const tuck=air?smooth((flight-.09)/.26)*smooth(air/.79):0
 const absorb=land>0?sin(PI*(1-land))**1.25:0
 const heel=max(0,pelvis),toe=max(0,-pelvis)
 const compression=cl(.22+capturedMotion()+.41*pressure+.14*heel+.43*braking+.45*prep-.23*unweight-.25*pop+.69*tuck+.63*absorb,0,1)
 const lean=-edge*(.66+.07*toe)
 const skid=slip*turn*.36+braking*(.46+.19*abs(side)/9)
 const nose=air?(.24*pop+.025*tuck-.055*cl(-vy/6,0,1)*smooth(air/.35)):0
 rider.position.set(pos,base+air+.014+.142*abs(sin(lean)),-d)
 rider.rotation.set(pitch+ nose,-heading-Math.atan2(side,v)+angle+rot-skid,Math.atan(cross(d,x))+lean+sin(cool*18)*cl(cool,0,1)*.54,'YXZ')
 torso.position.set(.077+.135*heel-.145*toe+.082*compression+.046*braking,
 .927-.305*compression+.006*sin(t*5),-.062-.064*shift+.096*prep-.052*pop+.055*tuck)
 torso.rotation.set(-.09-.085*shift+.07*heel,-.78-.16*heel+.20*toe-.16*shift+.17*tuck,
 .28+.25*compression+.32*heel-.17*toe+.15*braking,'YXZ')
 torso.updateMatrix()
 animateBody(compression,tuck,-.24-.42*turn-.17*shift,lean)
 if(fall){rider.position.y=base+.018+slide.lift;rider.rotation.set(Math.atan(grade(d,x)),-heading,Math.atan(cross(d,x)),'YXZ');fall.apply(slide.stand/.52)}
 updateWorld(t,play)
 light.position.set(pos-23,base+25,-d-17);light.target.position.set(pos,base,-d-5);light.target.updateMatrixWorld()
 heat(t)

shadow.position.set(pos,base+.049,-d);shadow.rotation.set(pitch-PI/2,-heading,0,'YXZ');shadow.material.opacity=.48/(1+air)
 lava.uniforms.t.value=t

 segments.forEach((g,i)=>g.visible=i*40<d+185&&i*40>d-52)
 for(let q of items){
 let ahead=q.d-d;q.o.visible=(!q.done||q.k!=="gem")&&ahead> -4&&ahead<(q.k==="gem"?55:115)
 if(q.contact)q.contact.visible=q.o.visible;if(!q.o.visible)continue
 if(q.k==='gem')q.o.children.at(-1).rotation.y=.17*sin(t*7+q.d)
 if(q.k==='bomb'){let f=cl((ahead-11)/32,0,1);q.o.position.y=surface(q.d,q.x)+f*(2-f)*15;q.o.rotation.x=f*9}
 }
 dust.count=bits.length;bits.forEach((q,i)=>{dummy.position.set(q.x,q.y,q.z);dummy.quaternion.copy(cam.quaternion);dummy.scale.setScalar(max(.001,q.t*(i%3?.32:.89)));dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix)});dust.instanceMatrix.needsUpdate=true
 flakes.position.copy(cam.position);for(let i=1;i<flakePos.length;i+=3)flakePos[i]=((i*1.77-t*1.14+3600)%36)-18;flakeG.attributes.position.needsUpdate=true
 if(play){
 bar.value=d;let gap=gaps[track],delta=gap?gap.d-d:1100-d
 let a=Math.ceil(delta),jump=delta/v,when=gap?cl(.91-gap.w/v,.31,.59):.6
 warn.hidden=!!fall||delta>v*2.45||air>0
 warn.textContent=gap?(jump<when?'起跳！': '熔岩裂縫　'+a+' m'):'終點　'+a+' m'
 warn.style.background=gap&&jump<when?'#ec4418':'#151532cb'
 const obstacle=items.find(q=>q.k!=='gem'&&!q.done&&q.d>d&&q.d-d<1.48*v&&abs(q.x-x)<q.h+.84)
 if(!fall&&obstacle&&warn.hidden&&!air){
 warn.hidden=false;warn.textContent=(obstacle.k==='rock'?'黑岩':'落石')+'　'+Math.ceil(obstacle.d-d)+' m　'+(x>obstacle.x?'往右 ➜':'⬅ 往左')
 warn.style.background='#38253bec'
 }
 note.hidden=notify<=0
 let status='<b>'+Math.round((fall?Math.hypot(v,slide.vx):v)*3.6)+'</b> km/h　'+Math.floor(d)+' m<br>護具 '+('◆'.repeat(health)+'◇'.repeat(maxHealth-health))+'　補給包 '+gems+'<br>'+points+' 分　'+(air?'騰空 '+Math.round(abs(angle)*180/PI)+'°':fall?'滑出 '+Math.round(slide.dist)+' m':slip>.28?'側滑':iceLevel(d,x)>.52?'冰面':powder(d,x)>.55?'粉雪':'壓雪')
 if(status!==hud.innerHTML)hud.innerHTML=status
 }
 renderer.render(scene,cam)
}
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize();reset();ui();stats();choose()
if(matchMedia('(pointer:coarse)').matches)$('#tips').textContent='按住左右鍵刻滑，右手控制煞車和起跳。騰空時按住方向鍵轉體。'
let last=performance.now(),acc=0,clock=0
function frame(now){let dt=min(.13,(now-last)/1000);last=now;acc+=dt;if(state!=='pause')clock+=dt
while(acc>=1/120){if(state==='play')step(1/120);acc-=1/120}draw(clock);requestAnimationFrame(frame)}
requestAnimationFrame(frame)
})()
