// The lunar module and the space suits: packed meshes (tools/mklm.py, tools/mksuit.py) and the materials for them.
import * as THREE from './lib/three.module.js';
import {canvasTex} from './launch.js';
const TL=new THREE.TextureLoader(),tex=(n,k,srgb=true)=>{const t=TL.load('model/'+n+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(k,k);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const V2=(a,b=a)=>new THREE.Vector2(a,b);
let M=null;
const vis=()=>{const t=TL.load('model/visor.webp');t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;return t};
function mats(){if(M)return M;const st=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o}),cr=k=>tex('crumple_n',k,false),two={side:THREE.DoubleSide};
  const plate=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#e9e7e0';g.fillRect(0,0,w,h);g.fillStyle='#17181b';g.textAlign='center';g.textBaseline='middle';g.font='bold 112px Arial,sans-serif';g.fillText('UNITED',w/2,h*.29);g.fillText('STATES',w/2,h*.74)});plate.repeat.set(.2,.2);plate.wrapS=plate.wrapT=THREE.RepeatWrapping;
  return M={
    amber:st({map:tex('amber',.62),normalMap:cr(.75),normalScale:V2(.55),color:'#ffe2bd',roughness:.30,metalness:.72,...two}),
    gold:st({map:tex('gold',1.6),normalMap:cr(1.3),normalScale:V2(.45),color:'#ffe6a4',roughness:.28,metalness:.75,...two}),
    silver:st({map:tex('blanket',.8),normalMap:cr(1.1),normalScale:V2(.42),color:'#dfe2e6',roughness:.27,metalness:.8,...two}),
    black:st({map:tex('blanket',.8),normalMap:cr(.8),normalScale:V2(.4),color:'#4b4c55',roughness:.55,metalness:.15,...two}),
    panel:st({map:tex('blanket',.45),normalMap:cr(.4),normalScale:V2(.085),color:'#ffffff',roughness:.42,metalness:.35,...two}),
    photo:st({map:tex('photo',.1),normalMap:cr(.25),normalScale:V2(.05),color:'#ffffff',roughness:.48,metalness:.2,...two}),
    plate:st({map:plate,roughness:.6,...two}),
    glass:st({color:'#39424f',roughness:.06,metalness:.55,...two}),
    alu:st({color:'#c9ccce',roughness:.42,metalness:.6,...two}),
    tape:st({color:'#d8d6cd',roughness:.35,metalness:.6,...two}),
    bell:st({color:'#6d6a66',roughness:.42,metalness:.65,...two}),
    white:st({color:'#e6e3da',roughness:.6,...two}),
    lamp:st({color:'#fff2c0',roughness:.3,emissive:'#4a4220',...two}),
    ring:st({color:'#f2f1ec',roughness:.6,...two}),
    suit:st({normalMap:tex('cloth_n',2.6,false),normalScale:V2(.10),roughness:.88,metalness:0,...two}),
    visor:st({color:'#d79a3a',roughness:.05,metalness:1,envMap:vis(),envMapIntensity:1.3}),
    gloss:st({roughness:.3,metalness:.1,...two}),
    metal:st({roughness:.35,metalness:.75,...two}),
    badge:st({map:tex('photo',.1),color:'#ffffff',roughness:.8,...two})
  }}
export async function load(file){const z=Uint8Array.from(atob((await(await fetch(file)).json()).gz),c=>c.charCodeAt(0)),b=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),m=mats(),out={};
  for(const p of h.parts){let o=4+n+p.o;const g=new THREE.BufferGeometry(),at=(k,T,c,size,norm)=>{const a=new T(b,o,p.v*c);o+=a.byteLength;g.setAttribute(k,new THREE.BufferAttribute(a,size===undefined?c:size,norm))};
    // positions and normals carry a fourth, empty value that keeps the graphics card's alignment
    const ib=(T,c)=>{const a=new THREE.InterleavedBuffer(new T(b,o,p.v*c),c);o+=p.v*c*T.BYTES_PER_ELEMENT;return a};
    const P=ib(Int16Array,4),N=ib(Int8Array,4);g.setAttribute('position',new THREE.InterleavedBufferAttribute(P,3,0,false));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(N,3,0,true));
    {const a=new Int16Array(b,o,p.v*2),u=new Float32Array(p.v*2);for(let i=0;i<u.length;i++)u[i]=a[i]/3000;o+=a.byteLength;g.setAttribute('uv',new THREE.BufferAttribute(u,2))}
    at('color',Uint8Array,4,4,true);g.setIndex(new THREE.BufferAttribute(p.w===4?new Uint32Array(b,o,p.i):new Uint16Array(b,o,p.i),1));
    const q=new THREE.Mesh(g,m[p.mat]);q.scale.setScalar(.01/h.s);q.castShadow=q.receiveShadow=p.mat!=='tape';q.castShadow=p.mat!=='tape';(out[p.name]=out[p.name]||[]).push(q)}
  return out}
const wipe=(g,keep)=>{for(const o of[...g.children])if(!keep(o)){g.remove(o);o.geometry&&o.geometry.dispose()}};
let lmP,suP;
// puts the detailed lunar module in place of the simple one, which stays if the file cannot be read
export const dressLM=VE=>lmP=lmP||load('model/lm.json').then(o=>{wipe(VE.lmD,c=>VE.legs.includes(c)||VE.eD.includes(c));wipe(VE.lmA,c=>VE.eA.includes(c));VE.lmD.add(...o.D);VE.lmA.add(...o.A);
  VE.legs.forEach((l,i)=>{wipe(l,c=>c.userData.probe);l.add(...o['L'+i])})}).catch(e=>{lmP=null;console.warn(e)});
export const dressSuits=VE=>suP=suP||load('model/suit.json').then(o=>{VE.man.forEach((m,i)=>{wipe(m,()=>false);m.userData.poses={};for(const k in o){const[p,x]=k.split('.'),P=m.userData.poses[p]=m.userData.poses[p]||{g:new THREE.Group()},g=new THREE.Group();g.add(...o[k].map(q=>i?q.clone():q));P.g.add(g);if(x)P[x]=g;P.g.visible=false;if(P.g.parent!==m)m.add(P.g)}})}).catch(e=>{suP=null;console.warn(e)});
// one figure's pose; red: the commander's bands (from Apollo 14 on), pack: the life-support pack
export function pose(m,name,red=false,pack=true){const P=m.userData.poses;if(!P)return;for(const k in P){const on=k===name;P[k].g.visible=on;if(on){P[k].cdr.visible=red;P[k].pack.visible=pack}}}
export const visorSky=on=>{const m=mats().visor;m.userData.e=m.userData.e||m.envMap;const e=on?m.userData.e:null;if(m.envMap!==e){m.envMap=e;m.needsUpdate=true}};
