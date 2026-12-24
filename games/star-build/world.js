/* 畫面：星球、天空、建築、資源。星球中心在原點，「上」就是離開中心的方向。 */
const V=(a)=>new T.Vector3(a[0],a[1],a[2]),X0=new T.Vector3(),Y0=new T.Vector3(),Z0=new T.Vector3(),MM=new T.Matrix4();
/* 把物件站在星球上：u 是上方，f 是正面 */
function stand(o,u,f,h){Y0.copy(u);Z0.copy(f).addScaledVector(Y0,-f.dot(Y0)).normalize();X0.crossVectors(Y0,Z0);MM.makeBasis(X0,Y0,Z0);o.quaternion.setFromRotationMatrix(MM);o.position.copy(Y0).multiplyScalar(h);}

/* ---- 場景 ---- */
const pic=n=>{const t=new T.TextureLoader().load(TEX[n]);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
let neb,GTEX=null;let R3,scene,cam,sunL,hemi,stars,sunM,world=null,clouds,atmo;
function initView(cv){R3=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;scene=new T.Scene();cam=new T.PerspectiveCamera(55,1,.1,900);scene.background=new T.Color('#0b1430');
  hemi=new T.HemisphereLight('#f2f6ff','#a596a6',1.5);scene.add(hemi);sunL=new T.DirectionalLight('#ffeccb',2.4);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);Object.assign(sunL.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:20,far:95});sunL.shadow.bias=-.0008;sunL.shadow.normalBias=.06;scene.add(sunL,sunL.target);
  const r=rng(3),p=[],c=[];for(let i=0;i<1500;i++){const u=rndU(r),q=.4+r()*.6;p.push(u[0]*600,u[1]*600,u[2]*600);c.push(q,q*(.85+r()*.15),q*(.8+r()*.2));}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));stars=new T.Points(g,new T.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false}));scene.add(stars);
  const nt=pic('sky');nt.wrapS=T.RepeatWrapping;nt.repeat.set(2,1);neb=new T.Mesh(new T.SphereGeometry(700,40,24),new T.MeshBasicMaterial({map:nt,side:T.BackSide,transparent:true,depthWrite:false}));neb.renderOrder=-2;neb.rotation.set(.5,1.1,.3);scene.add(neb);
  const st=canvasTex(256,256,(c,w)=>{const g=c.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'#fffdf0');g.addColorStop(.2,'#fff3b8');g.addColorStop(.26,'#ffd76a88');g.addColorStop(1,'#ffb84d00');c.fillStyle=g;c.fillRect(0,0,w,w);});sunM=new T.Sprite(new T.SpriteMaterial({map:st,depthWrite:false,transparent:true}));sunM.scale.setScalar(170);scene.add(sunM);
  const pl=(r,pos,cols,ring)=>{const t=canvasTex(128,128,(c,w,h)=>{const q=rng(r);for(let y=0;y<h;){const d=4+q()*16;c.fillStyle=cols[Math.floor(q()*cols.length)];c.fillRect(0,y,w,d+1);y+=d;}}),m=new T.Mesh(new T.SphereGeometry(r,32,20),new T.MeshLambertMaterial({map:t}));m.position.set(...pos);m.rotation.z=.4;scene.add(m);if(ring){const g=new T.Mesh(new T.RingGeometry(r*1.35,r*2,56),new T.MeshLambertMaterial({color:'#f3dfc2',side:T.DoubleSide}));g.position.copy(m.position);g.rotation.set(1.2,.4,0);scene.add(g);}};
  pl(34,[250,190,250],['#d9b8d8','#f2c9b0','#b9a0dc','#f7dcc4','#e5b3c0'],1);pl(16,[-230,60,200],['#8fe0d0','#5fc0b8','#c9f5ea']);pl(22,[60,-220,-300],['#ff9f9f','#f27a86','#ffc9b8']);pl(12,[-190,170,-260],['#d9d2f2','#c4bbe6']);
  const cg=merge([[SPH,'#ffffff',at(0,0,0,1.5,.8,1.1)],[SPH,'#ffffff',at(1.3,-.1,.1,1,.6,.8)],[SPH,'#ffffff',at(-1.3,-.15,0,1.1,.6,.8)],[SPH,'#ffffff',at(.3,.5,0,.9,.7,.8)]]),cm=new T.MeshLambertMaterial({color:'#ffffff',transparent:true,emissive:'#8fb4d6',emissiveIntensity:.35});clouds=new T.Group();const q=rng(12);for(let i=0;i<9;i++){const m=new T.Mesh(cg,cm),u=V(rndU(q));stand(m,u,new T.Vector3(.3,.2,.9),R+8+q()*2);m.scale.setScalar(.8+q()*.7);clouds.add(m);}clouds.userData.m=cm;scene.add(clouds);
  /* 大氣光暈：只在星球邊緣亮 */
  atmo=new T.Mesh(new T.SphereGeometry(R+4.5,48,32),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{k:{value:0},s:{value:new T.Vector3()}},vertexShader:'varying vec3 n,w;void main(){n=normalize(position);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n,w;uniform float k;uniform vec3 s;void main(){float e=dot(normalize(w-cameraPosition),n);float a=pow(clamp(e*1.5,0.,1.),2.)*k*clamp(dot(n,s)*1.4+.55,.08,1.);gl_FragColor=vec4(.45,.82,1.,a*.75);}'}));scene.add(atmo);}

/* 地面材質：岩石和草地兩張貼圖從三個方向貼上去，球面就不會有接縫 */
function groundMat(k){GTEX=GTEX||{rock:pic('rock'),grass:pic('grass')};const m=new T.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tR:{value:GTEX.rock},tG:{value:GTEX.grass},tint:{value:new T.Color(KTINT[k])}});
  s.vertexShader='attribute vec2 mixv;varying vec2 vMix;varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMix=mixv;vP=position;vN=normal;');
  s.fragmentShader='uniform sampler2D tR,tG;uniform vec3 tint;varying vec2 vMix;varying vec3 vP,vN;vec3 tri(sampler2D t,float z){vec3 w=pow(abs(normalize(vN)),vec3(5.));w/=w.x+w.y+w.z;return texture2D(t,vP.zy*z).rgb*w.x+texture2D(t,vP.xz*z).rgb*w.y+texture2D(t,vP.xy*z).rgb*w.z;}\n'+s.fragmentShader.replace('#include <color_fragment>','vec3 ro=tri(tR,.085);float lu=ro.g;ro=ro*2.1*mix(tint,vec3(.86,.68,.4),vMix.y);vec3 gr=tri(tG,.12)*1.12;float q=vMix.x+(lu-.38)*.9;diffuseColor.rgb=mix(ro,gr,smoothstep(.44,.54,q));diffuseColor.rgb*=1.-.28*smoothstep(.3,.45,q)*(1.-smoothstep(.45,.52,q));');};return m;}
const KTINT=['#8f73c9','#d98452','#8fbcd6'];
/* 換星球：地面、水、草。life 改變時只重新上色 */
function buildWorld(S){if(world){scene.remove(world.g);world.g.traverse(o=>{if(o.userData.own){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map&&m.map.dispose();m.dispose();});}});}
  const g=new T.Group(),ter=terrain(S.seed),W0={g,ter,kind:S.k,blds:new Map(),shown:-9,life:0};scene.add(g);
  /* 共用頂點的圓滑球面；mix 記錄每個頂點的草和沙的比例，貼圖在 GROUND 裡混合 */
  const src=new T.IcosahedronGeometry(1,30).attributes.position,ix=[],ps=[],seen=new Map();for(let i=0;i<src.count;i++){const u=norm([src.getX(i),src.getY(i),src.getZ(i)]),k=u.map(v=>Math.round(v*5e3)).join();let j=seen.get(k);if(j===undefined){j=ps.length/3;seen.set(k,j);const h=ter.h(u);ps.push(u[0]*h,u[1]*h,u[2]*h);}ix.push(j);}
  const geo=new T.BufferGeometry(),N=ps.length/3;geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setIndex(ix);geo.computeVertexNormals();geo.setAttribute('mixv',new T.BufferAttribute(new Float32Array(N*2),2));W0.nz=new Float32Array(N);W0.ht=new Float32Array(N);for(let i=0;i<N;i++){const p=[ps[i*3],ps[i*3+1],ps[i*3+2]],l=Math.hypot(...p);W0.ht[i]=l-R;W0.nz[i]=ter.n2(p.map(v=>v/l));}
  const m=new T.Mesh(geo,groundMat(S.k));m.receiveShadow=m.castShadow=true;m.userData.own=1;g.add(m);W0.ground=m;
  const w=new T.Mesh(new T.SphereGeometry(1,72,48),new T.MeshPhongMaterial({color:'#1fb0bf',transparent:true,opacity:.8,shininess:140,specular:'#ffffff'}));w.userData.own=1;g.add(w);W0.water=w;
  const tuft=merge([[cone(.07,.5,4),'#57c04a',at(0,.22,0)],[cone(.06,.4,4),'#7fd85a',at(.1,.17,.04,1,1,1,0,0,-.35)],[cone(.06,.4,4),'#3fa63f',at(-.1,.17,.02,1,1,1,0,0,.35)]]),im=new T.InstancedMesh(tuft,CLAY,620);im.frustumCulled=false;im.userData.keep=1;g.add(im);W0.tuft=im;W0.tu=[];const r=rng(S.seed+5);while(W0.tu.length<620){const u=rndU(r);if(ter.h(u)>WATER+.2)W0.tu.push({u:V(u),n:ter.n2(u),h:ter.h(u),f:V(rndU(r)),z:.7+r()*.8});}
  const rk=new T.Mesh(merge(rocketGeo()),CLAY);rk.castShadow=true;rk.userData.own=0;stand(rk,V(HOME),new T.Vector3(.5,0,0),ter.h(HOME)-.1);g.add(rk);const nm=nameTag(S.n+'的星球');nm.scale.set(4,1,1);nm.position.y=6.6;rk.add(nm);W0.rk=rk;
  return world=W0;}
const cA=new T.Color(),cB=new T.Color();
function paint(life){const w=world;if(Math.abs(life-w.shown)<.4)return;w.shown=life;const c=w.ground.geometry.attributes.mixv,k=cl((life-8)/88,0,1)*1.15,sd=cl((life-40)/20,0,1);
  for(let i=0;i<w.nz.length;i++){const h=w.ht[i];c.setXY(i,cl(.5+(k-w.nz[i])*3,0,1)*cl((h+.3)*9,0,1)*(life>8?1:0),h<-.12?sd*cl((-.12-h)*8,0,.9):0);}c.needsUpdate=true;
  w.water.visible=life>38;w.water.scale.setScalar(R-1.5+(1.5-(R-WATER))*cl((life-38)/22,0,1));
  const o=new T.Object3D();w.tu.forEach((t,i)=>{const q=cl((k-t.n-.1)*5,0,1)*t.z;stand(o,t.u,t.f,t.h);o.scale.setScalar(q||.0001);o.updateMatrix();w.tuft.setMatrixAt(i,o.matrix);});w.tuft.instanceMatrix.needsUpdate=true;
  clouds.visible=life>24;clouds.userData.m.opacity=cl((life-24)/30,0,.92);atmo.material.uniforms.k.value=cl((life-10)/50,0,1);}
/* 天空：沒有大氣時白天也是黑的；大氣越厚，白天越藍 */
const SKY={space:new T.Color('#0b1430'),day:new T.Color('#58bdf2'),dusk:new T.Color('#ff9a6b'),night:new T.Color('#101c48')};
function sky(sun,u,life){const e=u.dot(sun),a=cl((life-10)/45,0,1),d=cl(e*2.6+.35,0,1);cA.copy(SKY.night).lerp(SKY.day,d);cA.lerp(SKY.dusk,cl(1-Math.abs(e+.02)*4,0,.62));scene.background.copy(SKY.space).lerp(cA,a*.94);stars.material.opacity=neb.material.opacity=1-a*d*.97;neb.visible=neb.material.opacity>.04;stars.visible=stars.material.opacity>.06;
  sunL.position.copy(sun).multiplyScalar(56);sunM.position.copy(sun).multiplyScalar(520);hemi.intensity=1.5+.6*cl(e*2,0,1);}

function addBld(x,pop){const id=BL[x.t].id,o=building(id),u=V(x.u);stand(o,u,V(face(x.u,x.r)),world.ter.h(x.u)-.06);o.userData.t=pop?0:1;world.g.add(o);world.blds.set(x,o);if(x.br)markBroken(o);return o;}
function delBld(x){const o=world.blds.get(x);if(o)world.g.remove(o);world.blds.delete(x);}
/* 建築縮圖：開機時用同一個畫布畫一次 */
function thumbs(){const s=new T.Scene(),c=new T.PerspectiveCamera(30,1,.1,60),out={},z=R3.getSize(new T.Vector2()),pr=R3.getPixelRatio();s.add(new T.HemisphereLight('#ffffff','#a8c0cc',2));const d=new T.DirectionalLight('#fff4dc',2.2);d.position.set(3,6,5);s.add(d);s.background=new T.Color('#e9eef0');R3.setPixelRatio(1);R3.setSize(168,132,false);c.aspect=168/132;c.updateProjectionMatrix();
  for(const b of BL){const o=building(b.id);s.add(o);const bb=new T.Box3().setFromObject(o),m=bb.getCenter(new T.Vector3()),q=bb.getSize(new T.Vector3()).length();c.position.set(m.x+q*.75,m.y+q*.6,m.z+q*1.65);c.lookAt(m);R3.render(s,c);out[b.id]=R3.domElement.toDataURL('image/webp',.85);s.remove(o);}
  R3.setPixelRatio(pr);R3.setSize(z.x,z.y,false);return out;}
/* 小碎片 */
const bits=[];const BITG=new T.IcosahedronGeometry(.13,0);
function burst(pos,up,cols,n=10,sp=5){for(let i=0;i<n&&bits.length<140;i++){const m=new T.Mesh(BITG,M(cols[i%cols.length]));m.position.copy(pos);const v=V(rndU(Math.random)).multiplyScalar(sp*.6).addScaledVector(up,sp*(.6+Math.random()*.6));m.scale.setScalar(.7+Math.random()*1.2);scene.add(m);bits.push({m,v,l:.9,up:up.clone()});}}
function tickBits(dt,to){for(let i=bits.length;i--;){const b=bits[i];b.l-=dt;if(b.l<=0){scene.remove(b.m);bits.splice(i,1);continue;}if(b.suck&&b.l<.6)b.m.position.lerp(to,Math.min(1,dt*11));else{b.v.addScaledVector(b.up,-14*dt);b.m.position.addScaledVector(b.v,dt);}}}
function bubble(s){const t=canvasTex(384,104,(c,w,h)=>{c.font=`800 38px ${FONT}`;const q=Math.min(w-8,c.measureText(s).width+48);c.fillStyle='#fff';c.beginPath();c.roundRect((w-q)/2,4,q,72,28);c.fill();c.beginPath();c.moveTo(w/2-14,72);c.lineTo(w/2+14,72);c.lineTo(w/2,98);c.fill();c.fillStyle='#123c47';c.textAlign='center';c.textBaseline='middle';c.fillText(s,w/2,42,w-40);}),m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));m.scale.set(4.4,1.19,1);m.position.y=2.75;return m;}
