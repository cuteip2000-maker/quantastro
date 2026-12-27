// Cassini and Huygens. Geometry: NASA's assembly model plus a draped blanket (tools/mkship3.py). Units: metres; +z = main engines, -z = big antenna, -x = Huygens
import * as THREE from './lib/three.module.js';
const MAT={ // colour, roughness, metalness, foil relief
  foil:['#ffc75a',.24,.93,1],foilboom:['#ffc452',.26,.93,.8],blackfoil:['#1b1c22',.30,.45,.9],shield:['#f7a848',.22,.94,.95],gold:['#d39a3e',.3,.85,.6],seam:['#d9cba4',.6,.1,0],
  white:['#a6a5a1',.62,0,0],silver:['#c3c6ca',.34,.75,0],aluminum:['#b4b7bb',.36,.8,0],anod_aluminum:['#a9a294',.42,.6,0],louver:['#c9cfd6',.16,.92,0],black:['#1b1b1d',.5,.15,0],grey:['#75767a',.6,.3,0],nozzle:['#5a4a44',.45,.7,0]};
export function foilMat(o,nmap,k=1,sc=1.6){const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:!!o.vertexColors,...o});
  m.onBeforeCompile=s=>{s.uniforms.fN={value:nmap};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fP,fO;').replace('#include <begin_vertex>','#include <begin_vertex>\nfP=position;fO=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 fP,fO;uniform sampler2D fN;uniform mat3 normalMatrix;')
      .replace('#include <normal_fragment_maps>',`{vec3 w=pow(abs(normalize(fO)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=fP*${sc.toFixed(2)};
        #define FT(a) (texture2D(fN,a).xy*2.-1.+.22*(texture2D(fN,(a)*2.7+.31).xy*2.-1.))
        vec2 a=FT(q.yz),b=FT(q.zx),c=FT(q.xy);vec3 d=vec3(0.,a.x,a.y)*w.x+vec3(b.y,0.,b.x)*w.y+vec3(c.x,c.y,0.)*w.z;
        normal=normalize(normal+normalize(normalMatrix*vec3(1.))*0.+(normalMatrix*d)*${(k*.34).toFixed(3)}*faceDirection);}`)};
  m.customProgramCacheKey=()=>'foil'+k+sc;return m}
// binary data travels as base64 inside JSON, because public links do not serve .bin files
export async function bin(n){const r=await fetch(`data/${n}_bin.json`);if(!r.ok)throw Error(n);return Uint8Array.from(atob((await r.json()).base64),c=>c.charCodeAt(0)).buffer}
export async function loadShip(tick=()=>{}){
  const [J,B,nm]=await Promise.all([fetch('data/ship.json').then(r=>r.json()),bin('ship'),new Promise(r=>new THREE.TextureLoader().load('tex/crumple_n.webp',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;r(t)},undefined,()=>r(null)))]);tick();
  const body=new THREE.Group(),huygens=new THREE.Group();
  for(const e of J){const g=new THREE.BufferGeometry(),q=new Int16Array(B,e.p,e.nv*4),n=new Int8Array(B,e.n,e.nv*4),p=new Float32Array(e.nv*3),nn=new Float32Array(e.nv*3),c=new Float32Array(e.nv*3),k=e.scale/32767;
    for(let i=0;i<e.nv;i++)for(let j=0;j<3;j++){p[i*3+j]=q[i*4+j]*k;nn[i*3+j]=n[i*4+j]/127;c[i*3+j]=n[i*4+3]/127}
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(new THREE.BufferAttribute(e.w===2?new Uint16Array(B,e.i,e.nf*3):new Uint32Array(B,e.i,e.nf*3),1));
    const [col,r,m,f]=MAT[e.mat]||['#f0f',.5,0,0],o={color:col,roughness:r,metalness:m,vertexColors:true};
    const mesh=new THREE.Mesh(g,f?foilMat(o,nm,f,e.mat==='shield'?.36:e.mat==='foil'?.36:.5):new THREE.MeshStandardMaterial({...o,side:THREE.DoubleSide}));mesh.castShadow=mesh.receiveShadow=true;mesh.name=e.mat;(e.group==='huygens'?huygens:body).add(mesh)}
  return{body,huygens,nm}}
// reflections for the spacecraft: dark space with soft panels round it, like the light in the assembly-hall photographs, so that every fold of the foil has something to mirror
export function spaceEnv(gl){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'#3a3d44');l.addColorStop(.5,'#17181c');l.addColorStop(1,'#26211a');g.fillStyle=l;g.fillRect(0,0,512,256);
  const b=(x,y,w,h,s,a=1)=>{for(const o of[-512,0,512]){g.save();g.filter='blur(7px)';g.globalAlpha=a;g.fillStyle=s;g.fillRect(x+o-w/2,y-h/2,w,h);g.restore()}};
  b(70,60,90,46,'#fff');b(200,45,60,70,'#fff4dc',.9);b(330,70,110,30,'#e8f0ff',.95);b(455,95,46,90,'#fff',.8);b(140,150,40,80,'#d8c7a4',.6);b(280,165,70,46,'#cfd8ea',.55);b(400,200,120,26,'#ffe9c4',.6);b(30,205,70,24,'#fff',.5);
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(gl),e=p.fromEquirectangular(t).texture;p.dispose();return e}
