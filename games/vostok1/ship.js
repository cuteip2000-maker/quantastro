// The Vostok rocket (8K72K), the Vostok spacecraft, its parachutes, and the glow of engines and re-entry.
// Built from published dimensions; every group has y along the body and 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
import {canvasTex} from './launch.js';
const mt=.01,V2=THREE.Vector2,PI=Math.PI;
export const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`,LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
const TL=new THREE.TextureLoader(),ltex=(n,kx,ky,srgb=true)=>{const t=TL.load('model/'+n+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kx,ky);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const std=(c,r=.5,q=.1,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q,...o});
const mk=()=>{const G=new THREE.Group();G.visible=false;return G};
const mesh=(g,geo,mat,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x*mt,y*mt,z*mt);g.add(o);return o};
const cyl=(g,r1,r2,h,y,mat,x=0,z=0,n=64,open=false)=>mesh(g,new THREE.CylinderGeometry(r2*mt,r1*mt,h*mt,n,1,open),mat,x,y+h/2,z);
const box=(g,w,h,d,x,y,z,mat,rx=0,ry=0,rz=0)=>{const o=mesh(g,new THREE.BoxGeometry(w*mt,h*mt,d*mt),mat,x,y,z);o.rotation.set(rx,ry,rz);return o};
const rod=(g,a,b,r,mat,n=6)=>{const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*mt,d.length()*mt,n),mat);o.position.copy(p.add(q).multiplyScalar(.5*mt));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(o);return o};
const ball=(g,r,x,y,z,mat,n=20)=>mesh(g,new THREE.SphereGeometry(r*mt,n,Math.max(8,n*.6|0)),mat,x,y,z);
const tube=(g,pts,r,mat,n=48,closed=false)=>mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p).multiplyScalar(mt)),closed),n,r*mt,8,closed),mat);
const lathe=(g,pts,mat,n=64)=>mesh(g,new THREE.LatheGeometry(pts.map(p=>new V2(Math.max(p[0],0)*mt,p[1]*mt)),n),mat);
// evenly spaced rings, so that v on the picture runs straight with height
const skin=(P,n=48)=>{const y0=P[0][1],y1=P[P.length-1][1],o=[];for(let i=0;i<=n;i++){const y=y0+(y1-y0)*i/n;let k=0;while(k<P.length-2&&P[k+1][1]<y)k++;const a=P[k],b=P[k+1],u=(y-a[1])/(b[1]-a[1]||1);o.push([a[0]+(b[0]-a[0])*u,y])}return o};
const nzM=std('#6a5f55',.42,.75,{side:THREE.DoubleSide});
const bell=(g,r0,r1,h,y,x=0,z=0,mat=nzM)=>{const p=[];for(let i=0;i<=10;i++){const u=i/10;p.push(new V2((r1-(r1-r0)*Math.pow(u,1.9))*mt,(y+h*u)*mt))}mesh(g,new THREE.LatheGeometry(p,28),mat,x,0,z);const gl=mesh(g,new THREE.CircleGeometry(r1*.93*mt,20),new THREE.MeshBasicMaterial({color:'#000'}),x,y+.12*h,z);gl.rotation.x=PI/2;return gl};
const shadow=G=>G.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial&&!o.material.transparent)o.castShadow=o.receiveShadow=true});
export const FULL=38.36,CAP=34.6,TIP=19.6; // metres above the engine exits: nose, centre of the cabin sphere, tips of the boosters
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${R()<.6?'52,50,44':'255,255,255'},${a*R()})`;g.fillRect(R()*w,R()*h,1+R()*2,h*(.03+R()*.12))}};
// a painted stage; o.Y(m) is the height on the picture of m metres above the bottom edge
const PAINT='#8d938a';
const paint=(H,f,w=1024,h=1024,base=PAINT)=>canvasTex(w,h,(g,W,HH,R)=>{const Y=m=>(1-m/H)*HH;g.fillStyle=base;g.fillRect(0,0,W,HH);
  const o={g,W,H:HH,R,Y,band:(a,b,c)=>{g.fillStyle=c;g.fillRect(0,Y(b),W,Y(a)-Y(b))},ribs:(a,b,n)=>{for(let i=0;i<n;i++){g.fillStyle=i%2?'rgba(0,0,0,.16)':'rgba(255,255,255,.10)';g.fillRect(i*W/n,Y(b),W/n,Y(a)-Y(b))}},ring:(a,c='rgba(50,50,46,.55)',t=2)=>{g.fillStyle=c;g.fillRect(0,Y(a),W,t);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,Y(a)+t,W,1)},
    hatch:(u,m0,ww,hh)=>{g.strokeStyle='rgba(40,40,36,.6)';g.lineWidth=2;g.strokeRect(u*W,Y(m0),ww,hh);g.fillStyle='rgba(0,0,0,.06)';g.fillRect(u*W,Y(m0),ww,hh)},
    // hoar frost on a tank of liquid oxygen
    frost:(a,b)=>{const y0=Y(b),y1=Y(a);for(let i=0;i<5200;i++){const y=y0+(y1-y0)*R(),e=Math.min(y-y0,y1-y)/(y1-y0)*9;g.fillStyle=`rgba(${232+R()*20|0},${238+R()*14|0},${240+R()*12|0},${Math.min(1,e)*.20*R()+.02})`;const s=6+R()*26;g.beginPath();g.ellipse(R()*W,y,s,s*.6,0,0,7);g.fill()}for(let i=0;i<150;i++){g.fillStyle=`rgba(240,244,246,${R()*.22})`;g.fillRect(R()*W,y1-6,2+R()*5,(y1-y0)*(.05+R()*.18))}}};f(o);grime(g,W,HH,R,220,.07)});
const pm=(t,r=.62,m=.12)=>new THREE.MeshStandardMaterial({map:t,roughness:r,metalness:m});

export class Vehicles{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);this.rocket();this.craft();this.chutes();for(const k in this)if(this[k]&&this[k].isGroup&&k!=='g'&&!this[k].parent){shadow(this[k]);this.g.add(this[k])}}
  rocket(){const dk=std('#33352f',.6,.5),gr=std('#7d837a',.6,.2),st=std('#a9aca4',.45,.6);this.eA=[];this.eB=[];
    // four boosters
    const T=paint(TIP-.9,o=>{o.ribs(0,2.6,96);o.frost(8.2,17);for(const y of[2.6,5.2,7.9,10.6,13.4,17.2])o.ring(y);for(const u of[.1,.35,.6,.85])o.hatch(u,2.1,60,46);o.band(17.4,18.7,'#7c8278')}),bm=pm(T);this.boost=[];
    const S=skin([[1.34,0],[1.34,2.7],[1.24,6],[.98,10.2],[.62,14.6],[.22,18.1],[.05,18.7]],50);
    for(let i=0;i<4;i++){const B=this['b'+i]=mk(),G=new THREE.Group(),a=PI/4+i*PI/2;B.add(G);this.boost.push(G);G.rotation.y=-a;const I=new THREE.Group();G.add(I);I.position.set(2.72*mt,.9*mt,0);I.rotation.z=Math.atan2(1.30,18.7);lathe(I,S,bm,48);cyl(I,1.30,1.30,.1,-.05,dk,0,0,40);
      for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){this.eA.push(bell(I,.13,.36,1.0,-.9,x*.45,z*.45));cyl(I,.16,.2,.3,.0,dk,x*.45,z*.45,12)}for(const z of[-1,1]){this.eA.push(bell(I,.05,.13,.42,-.45,1.0,z*.55));rod(I,[1,.0,z*.55],[.8,.3,z*.45],.05,st)}
      // the small rudder at the foot of each booster
      const sh=new THREE.Shape([[0,0],[.95,-.05],[.95,.62],[0,1.75]].map(q=>new V2(q[0]*mt,q[1]*mt))),f=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.09*mt,bevelEnabled:false}),gr);f.position.set(1.32*mt,.25*mt,-.045*mt);I.add(f);
      for(const z of[-.9,.9])tube(I,[[.95,2.4,z],[.93,6,z*.98],[.74,10,z*.72],[.48,14.4,z*.46]],.06,gr,20);rod(I,[-.2,18.5,0],[-.18,19.0,0],.08,st);
      for(const z of[-1,1])rod(G,[1.0,2.2,z*.5],[1.75,2.2,z*.75],.07,st)}
    // the core stage
    const C=this.core=mk(),ct=paint(26.6,o=>{o.ribs(0,2.4,80);o.ribs(18.6,20.6,96);o.ribs(24.6,26.6,80);o.frost(13.2,24.2);for(const y of[2.4,6,10.9,14.8,18.6,20.6,24.6])o.ring(y);for(const u of[.12,.62])o.hatch(u,25.9,70,40);o.g.fillStyle='rgba(60,62,56,.8)'},1024,2048);
    lathe(C,skin([[1.03,.8],[1.03,11.4],[1.475,19.6],[1.475,20.4],[1.3,27.0],[1.3,27.4]],70),pm(ct));cyl(C,1.0,1.0,.1,.75,dk);cyl(C,1.28,.9,.2,27.35,dk);
    for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){this.eB.push(bell(C,.13,.36,1.0,0,x*.42,z*.42));cyl(C,.16,.2,.3,.85,dk,x*.42,z*.42,12)}for(let i=0;i<4;i++){const a=i*PI/2;this.eB.push(bell(C,.05,.13,.42,.35,Math.cos(a)*.88,Math.sin(a)*.88))}
    for(let i=0;i<4;i++){const a=PI/4+i*PI/2,c=Math.cos(a),s=Math.sin(a);box(C,.42,.8,.42,c*1.5,19.5,s*1.5,st,0,-a);const b=a+PI/4;tube(C,[[Math.cos(b)*1.12,2.4,Math.sin(b)*1.12],[Math.cos(b)*1.12,11,Math.sin(b)*1.12],[Math.cos(b)*1.53,19.4,Math.sin(b)*1.53]],.07,gr,16)}
    // open lattice between the core and the third stage
    const n=8;for(let i=0;i<n;i++){const a=i*2*PI/n,b=a+PI/n,c=a+2*PI/n,p=(q,r,y)=>[Math.cos(q)*r,y,Math.sin(q)*r];rod(C,p(a,1.27,27.45),p(b,1.27,28.75),.045,st);rod(C,p(b,1.27,28.75),p(c,1.27,27.45),.045,st)}mesh(C,new THREE.TorusGeometry(1.27*mt,.05*mt,8,48),st,0,28.75,0).rotation.x=PI/2;
    // third stage with its louvred radiator bands
    const E=this.st3=mk(),et=paint(2.5,o=>{const{g,W}=o;o.ribs(0,.35,72);for(const[a,b]of[[.55,1.0],[1.55,2.0]]){o.band(a,b,'#b9bdbd');for(let i=0;i<120;i++){g.fillStyle=i%2?'rgba(40,44,48,.55)':'rgba(255,255,255,.35)';g.fillRect(i*W/120,o.Y(b),W/240,o.Y(a)-o.Y(b))}}for(const y of[.35,.55,1,1.55,2,2.4])o.ring(y)},2048,512,'#b8b6a6');
    cyl(E,1.29,1.29,2.5,28.82,pm(et,.5,.25));lathe(E,[[0,28.5],[.8,28.55],[1.2,28.7],[1.29,28.85]],std('#7c7f79',.5,.5));this.eE=[bell(E,.14,.52,1.35,27.35)];for(let i=0;i<4;i++){const a=i*PI/2+PI/4;this.eE.push(bell(E,.04,.12,.34,28.15,Math.cos(a)*1.12,Math.sin(a)*1.12))}cyl(E,1.27,1.27,.05,31.32,std('#8a8d88',.4,.6));cyl(E,.62,.5,.25,31.35,dk,0,0,32,true);for(let i=0;i<8;i++){const a=i*PI/4;box(E,.22,.3,.16,Math.cos(a)*.95,31.5,Math.sin(a)*.95,std('#b59a55',.4,.7),0,-a)}
    // nose fairing in two halves; the opening leaves the cabin hatch free, so that the seat could shoot out on the ground
    this.f0=mk();this.f1=mk();const FP=skin([[1.3,0],[1.33,.2],[1.33,3.75],[1.27,4.4],[1.1,5.15],[.84,5.85],[.5,6.5],[.24,6.84],[0,6.98]],60),half=(k)=>paint(6.98,o=>{const{g,W,Y}=o;for(const y of[.2,1.7,3.75,5.2])o.ring(y);g.fillStyle='rgba(40,40,36,.7)';g.fillRect(0,0,3,o.H);g.fillRect(W-3,0,3,o.H);if(k){g.save();g.strokeStyle='#5d625a';g.lineWidth=14;const x=W/2,y=Y(3.35),rx=.62/(PI*1.33)*W,ry=.66/6.98*o.H;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.stroke();g.globalCompositeOperation='destination-out';g.fill();g.restore()}},1024,1024,'#a3a89c');
    [this.f0,this.f1].forEach((G,k)=>{const m=pm(half(k),.6,.1);m.side=THREE.DoubleSide;m.alphaTest=.5;const g=new THREE.LatheGeometry(FP.map(p=>new V2(p[0]*mt,(p[1]+31.38)*mt)),48,k?-PI/2:PI/2,PI);G.add(new THREE.Mesh(g,m))})}
  craft(){const met=(c,r=.3,m=.85,k=2,s=.12)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,normalMap:ltex('crumple_n',k,k,false),normalScale:new V2(s,s)});
    const sil=std('#d5d8da',.22,.95),gold=std('#c4a35a',.32,.85),dk=std('#2f332f',.6,.4),gn=std('#5f6b58',.5,.3),wh=std('#e4e2da',.6,.05),gy=std('#8f948f',.5,.4);
    // the cabin: a 2.3 m ball. Clean: strips of polished foil over the heat shield. Scorched: after re-entry
    const clean=canvasTex(2048,1024,(g,W,H,R)=>{g.fillStyle='#c6c9cb';g.fillRect(0,0,W,H);for(let j=0;j<12;j++)for(let i=0;i<20;i++){const v=186+R()*46|0;g.fillStyle=`rgb(${v},${v+2},${v+5})`;g.fillRect(i*W/20+(j%2)*W/40,j*H/12,W/20,H/12)}g.strokeStyle='rgba(60,62,66,.55)';g.lineWidth=2;for(let j=0;j<=12;j++){g.beginPath();g.moveTo(0,j*H/12);g.lineTo(W,j*H/12);g.stroke()}for(let j=0;j<12;j++)for(let i=0;i<20;i++){const x=i*W/20+(j%2)*W/40;g.beginPath();g.moveTo(x,j*H/12);g.lineTo(x,(j+1)*H/12);g.stroke()}g.fillStyle='rgba(50,52,56,.5)';for(let j=0;j<=12;j++)for(let i=0;i<240;i++)g.fillRect(i*W/240,j*H/12+5,2,2)});
    const burnt=canvasTex(2048,1024,(g,W,H,R)=>{g.fillStyle='#4a3d32';g.fillRect(0,0,W,H);for(let i=0;i<9000;i++){const c=[[28,22,19],[92,74,56],[60,48,38],[128,108,84],[38,30,26]][R()*5|0];g.fillStyle=`rgba(${c},${R()*.35})`;const s=3+R()*34;g.beginPath();g.ellipse(R()*W,R()*H,s*1.6,s*.7,R()*.6,0,7);g.fill()}g.lineWidth=1.5;for(let i=0;i<260;i++){g.strokeStyle=`rgba(18,14,12,${.2+R()*.4})`;let x=R()*W,y=R()*H;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(R()-.5)*70;y+=(R()-.5)*50;g.lineTo(x,y)}g.stroke()}for(let i=0;i<90;i++){g.fillStyle=`rgba(176,150,118,${R()*.35})`;g.fillRect(R()*W,R()*H,10+R()*60,6+R()*22)}});
    this.cleanM=new THREE.MeshStandardMaterial({map:clean,roughness:.26,metalness:.88,normalMap:ltex('crumple_n',9,5,false),normalScale:new V2(.028,.028),side:THREE.DoubleSide});this.burntM=new THREE.MeshStandardMaterial({map:burnt,roughness:.93,metalness:.02,normalMap:ltex('crumple_n',8,5,false),normalScale:new V2(.55,.55),emissive:'#ff5a1c',emissiveIntensity:0,side:THREE.DoubleSide});
    this.flow={value:new THREE.Vector3(0,0,1)};this.burntM.onBeforeCompile=h=>{h.uniforms.flow=this.flow;h.fragmentShader='uniform vec3 flow;\n'+h.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float f=dot(normalize(vNormal),flow);totalEmissiveRadiance*=pow(smoothstep(-.25,1.,f),1.6)*(.55+.9*diffuseColor.r*3.);totalEmissiveRadiance.g*=1.+1.3*smoothstep(.4,1.,f);totalEmissiveRadiance.b*=1.+3.*smoothstep(.6,1.,f);}')};
    const B=this.ball=mk();this.shell=mesh(B,new THREE.SphereGeometry(1.15*mt,96,64),this.cleanM);
    // three round hatches 1.2 m across: the pilot's (+z), the parachute's (up, to the side), and the technical one
    const lid=(par,dir,r,h=.0)=>{const G=new THREE.Group(),a=Math.asin(r/1.15);const c=new THREE.Mesh(new THREE.SphereGeometry((1.165+h)*mt,40,8,0,2*PI,0,a),this.cleanM);G.add(c);const t=new THREE.Mesh(new THREE.TorusGeometry(r*mt,.022*mt,8,56),gy);t.rotation.x=PI/2;t.position.y=Math.cos(a)*1.155*mt;G.add(t);for(let i=0;i<30;i++){const q=i*PI/15,b=new THREE.Mesh(new THREE.CylinderGeometry(.018*mt,.018*mt,.03*mt,6),gy),rr=r-.05;b.position.set(Math.cos(q)*rr*mt,Math.sqrt(1.172**2-rr*rr)*mt,Math.sin(q)*rr*mt);G.add(b)}G.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...dir).normalize());par.add(G);return G};
    this.hd=new THREE.Vector3(0,.34,1).normalize();this.lidP=lid(B,[0,.34,1],.56);this.lidC=lid(B,[.95,.62,-.35],.5);lid(B,[-.9,-.12,-.62],.5);
    // the opening left behind when a hatch has gone
    const hole=(dir,r)=>{const G=new THREE.Group(),a=Math.asin(r/1.15),d=new THREE.Mesh(new THREE.SphereGeometry(1.158*mt,32,6,0,2*PI,0,a),new THREE.MeshStandardMaterial({color:'#0c0b0a',roughness:1}));G.add(d);const t=new THREE.Mesh(new THREE.TorusGeometry(r*mt,.03*mt,8,48),std('#8a7f70',.6,.5));t.rotation.x=PI/2;t.position.y=Math.cos(a)*1.158*mt;G.add(t);G.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...dir).normalize());G.visible=false;B.add(G);return G};this.holeP=hole([0,.34,1],.56);this.holeC=hole([.95,.62,-.35],.5);
    // window beside the pilot and the Vzor sight under his feet
    const win=(dir,r)=>{const G=new THREE.Group(),t=new THREE.Mesh(new THREE.TorusGeometry(r*mt,.035*mt,10,40),gy);t.rotation.x=PI/2;t.position.y=1.15*mt;G.add(t);const d=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*mt,.03*mt,32),std('#0d141c',.05,.6));d.position.y=1.15*mt;G.add(d);G.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...dir).normalize());B.add(G)};win([.9,-.2,.45],.17);win([-.35,-.62,.72],.2);
    // straps and the cable mast that tie the ball to the equipment module, and the aerials
    const M=this.mod=mk();for(let i=0;i<4;i++){const a=i*PI/2+.4,P=[];for(let k=0;k<=14;k++){const q=-.98+k/14*(PI/2+.98-.12);P.push([Math.cos(a)*Math.cos(q)*1.185,Math.sin(q)*1.185,Math.sin(a)*Math.cos(q)*1.185])}for(const s of[-.05,.05]){const c=Math.cos(a+PI/2)*s,d=Math.sin(a+PI/2)*s;tube(M,P.map(p=>[p[0]+c,p[1],p[2]+d]),.022,i%2?gold:gn,40)}}cyl(M,.2,.14,.1,1.15,gy,0,0,24);
    {const a=2.3,c=Math.cos(a),s=Math.sin(a);tube(M,[[c*1.0,-1.55,s*1.0],[c*1.33,-.8,s*1.33],[c*1.31,.0,s*1.31],[c*1.21,.35,s*1.21]],.07,wh,30);box(M,.3,.36,.2,c*1.2,.38,s*1.2,gy,0,-a)}
    for(const e of[-1,1]){tube(M,[[e*.12,1.2,0],[e*.5,1.95,.05],[e*1.15,2.35,.1],[e*1.95,2.45,.12]],.014,sil,30);tube(M,[[0,1.2,e*.12],[.1,1.75,e*.75],[.1,1.5,e*1.35],[0,1.18,e*.5]],.012,sil,30)}
    // equipment module
    const gr=met('#a9ada4',.42,.55,3,.10),cone=canvasTex(1024,512,(g,W,H,R)=>{g.fillStyle='#a8aca2';g.fillRect(0,0,W,H);for(let i=0;i<64;i++){g.fillStyle=i%2?'rgba(30,32,30,.30)':'rgba(255,255,255,.18)';g.fillRect(i*W/64,H*.30,W/64,H*.52)}g.strokeStyle='rgba(30,30,28,.7)';g.lineWidth=3;for(const y of[.04,.28,.84,.97]){g.beginPath();g.moveTo(0,H*y);g.lineTo(W,H*y);g.stroke()}for(let i=0;i<14;i++){g.strokeRect(R()*W,H*.08,40+R()*40,50)}}),cm=new THREE.MeshStandardMaterial({map:cone,roughness:.42,metalness:.5});
    lathe(M,[[1.215,-1.74],[1.05,-1.55],[.80,-1.02],[.74,-.90]],gr);lathe(M,skin([[.52,-2.98],[.6,-2.92],[1.205,-1.86],[1.215,-1.74]],20),cm);cyl(M,.52,.52,.02,-2.99,dk);for(let i=0;i<2;i++)mesh(M,new THREE.TorusGeometry((i?.76:1.22)*mt,.035*mt,8,72),i?gy:gold,0,i?-.95:-1.75,0).rotation.x=PI/2;
    for(let i=0;i<16;i++){const a=i*PI/8,b=ball(M,.155,Math.cos(a)*.99,-1.12,Math.sin(a)*.99,gn,24),t=mesh(M,new THREE.TorusGeometry(.158*mt,.014*mt,6,28),wh,Math.cos(a)*.99,-1.12,Math.sin(a)*.99);t.rotation.y=-a;rod(M,[Math.cos(a)*.99,-1.28,Math.sin(a)*.99],[Math.cos(a)*1.0,-1.5,Math.sin(a)*1.0],.018,sil)}mesh(M,new THREE.TorusGeometry(1.0*mt,.016*mt,6,72),sil,0,-1.34,0).rotation.x=PI/2;
    this.eR=[bell(M,.10,.27,.42,-3.3,0,0)];for(let i=0;i<4;i++){const a=i*PI/2;this.eR.push(bell(M,.03,.07,.16,-3.12,Math.cos(a)*.42,Math.sin(a)*.42))}for(let i=0;i<8;i++){const a=i*PI/4+.2;cyl(M,.035,.035,.14,-1.98,gy,Math.cos(a)*1.17,Math.sin(a)*1.17,8)}
    for(let i=0;i<2;i++){const a=i*PI+.9;rod(M,[Math.cos(a)*1.2,-1.75,Math.sin(a)*1.2],[Math.cos(a)*2.3,-2.5,Math.sin(a)*2.3],.013,sil)}
    // the ejection seat
    const S=this.seat=mk(),sm=std('#6d7468',.5,.5),cu=std('#4e4a3c',.9,0);this.seatG=(g,k=1)=>{box(g,.52,.1,.5,0,.28*k,.02,sm);box(g,.44,.08,.44,0,.37,.02,cu);box(g,.52,1.1,.1,0,.85,-.27,sm,-.12);box(g,.42,.95,.08,0,.88,-.19,cu,-.12);box(g,.34,.24,.12,0,1.5,-.33,sm,-.12);for(const e of[-1,1]){box(g,.05,.4,.55,e*.29,.45,0,sm);cyl(g,.05,.05,1.1,.1,dk,e*.17,-.4,12);rod(g,[e*.29,.6,.25],[e*.29,.72,.3],.02,dk)}};this.seatG(S);
    // inside the cabin: padded wall, the globe instrument, the window, seen from the panel in front of the pilot
    const C=this.cab=mk(),pad=canvasTex(2048,1024,(g,W,H,R)=>{g.fillStyle='#cfc9b4';g.fillRect(0,0,W,H);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${R()<.5?'120,112,92':'255,252,240'},${R()*.10})`;g.fillRect(R()*W,R()*H,2+R()*7,2)}for(let i=0;i<=16;i++){const k=g.createLinearGradient(i*W/16-26,0,i*W/16+26,0);k.addColorStop(0,'rgba(80,72,54,0)');k.addColorStop(.5,'rgba(80,72,54,.55)');k.addColorStop(1,'rgba(80,72,54,0)');g.fillStyle=k;g.fillRect(i*W/16-26,0,52,H)}for(let j=0;j<=7;j++){const y=j*H/7,k=g.createLinearGradient(0,y-24,0,y+24);k.addColorStop(0,'rgba(80,72,54,0)');k.addColorStop(.5,'rgba(80,72,54,.5)');k.addColorStop(1,'rgba(80,72,54,0)');g.fillStyle=k;g.fillRect(0,y-24,W,48)}});
    const wm=new THREE.MeshStandardMaterial({map:pad,roughness:.95,normalMap:ltex('cloth_n',26,13,false),normalScale:new V2(.12,.12),side:THREE.BackSide});mesh(C,new THREE.SphereGeometry(1.12*mt,64,40),wm,0,.55,0);{const G=new THREE.Group();this.seatG(G);C.add(G)}
    for(const[d,r]of[[[.86,.42,-.42],.15],[[-.75,.72,-.35],.52]]){const v=new THREE.Vector3(...d).normalize(),t=new THREE.Mesh(new THREE.TorusGeometry(r*mt,.035*mt,10,44),std('#8c8f8a',.45,.6));t.position.copy(v).multiplyScalar(1.05*Math.sqrt(1-(r/1.12)**2)*mt);t.position.y+=.55*mt;t.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v);C.add(t);if(r<.3){this.glass=new THREE.Mesh(new THREE.CircleGeometry(r*mt,32),new THREE.MeshBasicMaterial({color:'#8fb8e8',side:THREE.DoubleSide}));this.glass.position.copy(t.position);this.glass.quaternion.copy(t.quaternion);C.add(this.glass)}else{for(let i=0;i<20;i++){const q=i*PI/10,b=new THREE.Mesh(new THREE.SphereGeometry(.018*mt,8,6),gy);b.position.set(Math.cos(q)*r*mt,Math.sin(q)*r*mt,0).applyQuaternion(t.quaternion).add(t.position);C.add(b)}}}
    for(let i=0;i<5;i++){const a=2.6+i*.28;tube(C,[[Math.cos(a)*1.02,-.1,Math.sin(a)*1.02],[Math.cos(a+.1)*1.04,.5,Math.sin(a+.1)*1.0],[Math.cos(a-.05)*.86,1.15,Math.sin(a-.05)*.84]],.012+.006*(i%2),std(['#3b3f3a','#7a4a34','#a9a598','#2d3a4a','#57584e'][i],.7),24)}
    box(C,.3,.2,.12,.62,.98,-.62,gy,0,-.8);box(C,.18,.26,.1,-.86,.42,-.32,gn,0,1.2);{const k=std('#3a3d38',.6,.3);rod(C,[.36,.28,.42],[.36,.62,.48],.016,k);ball(C,.035,.36,.64,.48,std('#191a18',.5),14)}
    // the pencil and the note pad that drifted about
    this.pen=new THREE.Group();{const p=new THREE.Mesh(new THREE.CylinderGeometry(.004*mt,.004*mt,.15*mt,8),std('#a33a22',.5));this.pen.add(p);const q=new THREE.Mesh(new THREE.ConeGeometry(.004*mt,.014*mt,8),std('#d8b98a',.7));q.position.y=.082*mt;this.pen.add(q)}this.pad=new THREE.Mesh(new THREE.BoxGeometry(.10*mt,.145*mt,.012*mt),std('#e6dfc8',.85));C.add(this.pen,this.pad);this.cabL=new THREE.PointLight('#ffe9c8',0,0,2);C.add(this.cabL);
    this.man=mk();}
  chutes(){ // canopy(inflated width, gores, colours, length of the lines); y=0 where the lines meet
    const canopy=(D,n,col,L)=>{const G=mk(),R=D/2,NV=14,NS=5,P=[],C=[],I=[],c=new THREE.Color();const at=(j,k,i)=>{const a=(j+k/NS)*2*PI/n,ph=.06+i/NV*1.62,b=1+.055*Math.sin(PI*k/NS)*Math.sin(ph),r=R*Math.sin(Math.min(ph,1.62))*b*(ph>1.5?1-.05*(ph-1.5)/.12:1),y=L+R*.72*Math.cos(ph)-(i===NV?.03*D*Math.sin(PI*k/NS)*-1:0);return[Math.cos(a)*r,y,Math.sin(a)*r]};
      for(let j=0;j<n;j++){c.set(col[j%col.length]);const o=P.length/3;for(let i=0;i<=NV;i++)for(let k=0;k<=NS;k++){P.push(...at(j,k,i).map(v=>v*mt));const s=k===0||k===NS?.82:1;C.push(c.r*s,c.g*s,c.b*s)}for(let i=0;i<NV;i++)for(let k=0;k<NS;k++){const a=o+i*(NS+1)+k,b=a+NS+1;I.push(a,a+1,b,a+1,b+1,b)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide,emissive:'#ffffff',emissiveIntensity:0});m.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.16;')};const cl=new THREE.Mesh(g,m);G.add(cl);const l=[];for(let j=0;j<n;j++){const p=at(j,0,NV);l.push(0,0,0,...p.map(v=>v*mt))}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(l,3));const li=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#8d8878'}));G.add(li);G.userData={cl,li};return G};
    const W='#efece2',O='#e2662a';this.drC=canopy(3.2,16,[O,W],9);this.mnC=canopy(18.5,40,[W,W,O,O],25);this.drP=canopy(1.5,12,[W],5);this.mnP=canopy(8.4,28,[O,O,W,W],8.2);this.rsP=canopy(6.2,24,[W],6.8);
    // cloth left on the ground
    const heap=(R,cols,s)=>{const G=mk(),n=72,m=26,P=[],C=[],I=[],c=new THREE.Color();for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const a=j/n*2*PI,u=i/m,e=1+.22*Math.sin(a*3+s)+.12*Math.sin(a*7+s*2)+.05*Math.sin(a*17),r=R*u*e,w=Math.abs(Math.sin(a*14+u*5+s)*.5+Math.sin(a*23-u*9)*.3+Math.sin(u*21+a*5)*.35);P.push(Math.cos(a)*r*1.35*mt,(.05+.30*w*(1-u*u)*(.5+.5*Math.sin(a*2+u*4+s)**2)+.02*(1-u))*mt,Math.sin(a)*r*mt);c.set(cols[Math.floor(j/n*28)%cols.length]);C.push(c.r,c.g,c.b)}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;I.push(a,a+1,b,a+1,b+1,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();G.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide})));return G};
    this.hpP=heap(3.6,[O,O,W,W],1.3);this.hpC=heap(8.2,[W,W,O,O],2.1)}
}
const NOISE=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export class Glow{
  constructor(scene,mode){const u=this.u={eye:{value:new THREE.Vector3()},lo:{value:new THREE.Vector3()},hi:{value:new THREE.Vector3()},t:{value:0},r0:{value:4},len:{value:120},vac:{value:0},k:{value:1},n:{value:33},land:{value:0},floorN:{value:new THREE.Vector4(0,1,0,1e9)},body:{value:new THREE.Vector2(24,5)},rr:{value:new THREE.Vector3(0,4.6,0)},cn:{value:new THREE.Vector3(1,4,1)},oo:{value:new THREE.Vector3(0,.785,0)},jw:{value:1.9},ca:{value:new THREE.Vector3(1,.74,.46)},cb:{value:new THREE.Vector3(1,.36,.08)}};
    const M=this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,uniforms:u,defines:{MODE:mode},
      vertexShader:LV+`uniform vec3 lo,hi;varying vec3 P;void main(){P=mix(lo,hi,position+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(P*.01,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+NOISE+`uniform vec3 eye,lo,hi,ca,cb;uniform float t,r0,len,vac,k,n,land;uniform vec4 floorN;uniform vec2 body;uniform vec3 rr,cn,oo;uniform float jw;varying vec3 P;
      void main(){\n#include <logdepthbuf_fragment>\n vec3 d=normalize(P-eye);vec3 a=(lo-eye)/d,b=(hi-eye)/d;vec3 mn=min(a,b),mx=max(a,b);float x0=max(max(mn.x,mn.y),max(mn.z,0.)),x1=min(mx.x,min(mx.y,mx.z));
        float dn=dot(d,floorN.xyz),gh=dot(eye,floorN.xyz)+floorN.w;if(dn<0.)x1=min(x1,gh/-dn);
        #if MODE==0
        {float A=dot(d.xz,d.xz),B=dot(eye.xz,d.xz),G=dot(eye.xz,eye.xz)-hi.x*hi.x,D=B*B-A*G;if(D<=0.)discard;D=sqrt(D);if(A>1e-7){x0=max(x0,(-B-D)/A);x1=min(x1,(-B+D)/A);}}
        #endif
        if(x1<=x0)discard;
        const int N=MODE==0?44:30;float st=(x1-x0)/float(N);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float Oa=0.;
        for(int i=0;i<N;i++){vec3 p=eye+d*(x0+st*(float(i)+j));
        #if MODE==0
          // s: metres behind the nozzles. Separate jets leave every engine, merge, and become one ragged column
          float s=-p.y,r=length(p.xz);if(s<0.)continue;float sp=mix(.020+.035*land,.5,vac);float u=s/len;
          float n1=n3(vec3(p.xz*.55/r0,p.y*.20/r0+t*7.)),n2=n3(vec3(p.xz*1.5/r0,p.y*.55/r0+t*15.)),n4=n3(vec3(p.xz*4.1/r0,p.y*1.6/r0+t*29.));
          float rag=(n1*.55+n2*.30+n4*.15-.5)*(1.-.75*vac)*smoothstep(0.,r0*4.,s);
          float R=r0*(1.-.16*smoothstep(0.,r0*2.5,s)*(1.-vac))+sp*s*(1.-.35*u)+.25;float q=r/(R*(1.+rag*(.75+1.1*land)));if(q>1.9)continue;
          float ax=exp(-u*mix(1.7,3.4,vac))*(1.-smoothstep(mix(.45,.72,vac)+.5*rag,1.,u));
          float bodyE=exp(-pow(q,mix(3.4,2.,vac))*mix(1.5,2.2,vac));
          float cell=r0*(3.1+.9*vac),ph=s/cell-.32,seen=(1.-vac)*exp(-s/(r0*15.))*(1.-.6*land);bodyE*=1.-seen*.62*(1.-pow(.5+.5*cos(6.2832*ph),2.));float dia=(1.-vac*.85)*exp(-s/(r0*17.))*pow(.5+.5*cos(6.2832*ph),7.)*exp(-pow(r/(r0*(.16+.42*abs(sin(3.1416*ph)))),2.));
          float jet=0.;
          if(s<r0*5.&&vac<.9){float f=1.-smoothstep(r0*1.2,r0*5.,s);float an=atan(p.z,p.x);
            for(int j=0;j<3;j++){if(cn[j]<.5)continue;float w=6.28318/cn[j],o=oo[j];float da=mod(an-o+.5*w,w)-.5*w;vec2 e=vec2(r*cos(da)-rr[j],r*sin(da));float g=jw*(.8+.05*s);float dd=pow(.5+.5*cos(6.2832*(s/(jw*4.6)-.3)),6.);jet+=exp(-dot(e,e)/(g*g))*(1.1+2.2*dd*exp(-dot(e,e)/(g*g*.25)));}
            jet*=f;bodyE*=mix(1.,.30+.70*(1.-f),1.-vac);}
          float e=bodyE*ax*mix(1.,.70+.75*n2,smoothstep(0.,r0*5.,s)*(1.-.6*vac))*pow(r0/R,mix(.35,1.35,vac));
          float heat=clamp((1.-q*q*.72)*(1.-.6*u)-.10-.16*seen+.5*(n1-.5)*smoothstep(0.,r0*4.,s)-.16*land,0.,1.); // white core, golden skin, dull orange tips
          vec3 c=mix(vec3(1.,.27,.055),mix(vec3(1.,.60,.23),vec3(1.,.90,.80),smoothstep(.42,.86,heat)),smoothstep(.02,.46,heat));
          c=mix(c,mix(mix(ca,cb,smoothstep(.02,.55,u+.18*q)),vec3(.50,.60,1.),.72*smoothstep(0.,.25,u)),smoothstep(.15,.85,vac));
          Oa+=e*st/r0;C+=(c*e*mix(2.15,.55,vac)+vec3(1.,.93,.88)*(dia*4.2*ax+jet*.62*mix(1.,.2,vac)))*st/r0;
        #else
          // a thin shock stands off the belly, bright close to the tiles; the gas then streams back in ragged ribbons round the hull
          vec2 w=p.xz/body;float rr=length(w);float y=body.y*1.35-p.y;if(y<0.)continue;float an=atan(w.y,w.x);
          float rb=n3(vec3(w*2.6,p.y*.020+t*7.)),rb2=n3(vec3(w*7.,p.y*.05+t*13.)),rib=.25+1.5*pow(rb*.62+rb2*.38,2.2);
          float rs=sqrt(y/(body.y*1.9))*1.02;rs=min(rs,1.12+y*.0022)*(1.+.16*(rb-.5)*smoothstep(0.,body.y*2.,y));float q=rr-rs,th=q>0.?.20+y*.009:.12+y*.0035;
          float sh=exp(-q*q/(th*th))*(exp(-y/(body.y*.55))*1.5+.20*exp(-y/(len*.20)));float wk=exp(-rr*rr*1.1)*smoothstep(body.y*1.2,body.y*4.5,y)*exp(-y/(len*.30))*.30;float e=(sh*mix(1.,rib,smoothstep(0.,body.y*1.6,y))+wk*rib)*(1.-smoothstep(.45,.95,y/len));
          float hotp=exp(-y/(body.y*.8));C+=(mix(ca,cb,smoothstep(0.,.30,y/len))+vec3(.35,.30,.22)*hotp)*e*st/body.y*mix(.42,.95,hotp);
        #endif
        }
        gl_FragColor=vec4(C*k,MODE==0?(1.-exp(-Oa*1.5))*(1.-vac)*min(k,1.):0.);}`});
    this.o=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),M);this.o.frustumCulled=false;this.o.renderOrder=4;this.o.visible=false;scene.add(this.o)}
  box(w,y0,y1,z=w){this.u.lo.value.set(-w,y0,-z);this.u.hi.value.set(w,y1,z)}
  // pos: scene position; q: orientation; up: local vertical (scene) and height above the ground in metres
  place(pos,q,up,h){const o=this.o,u=this.u;o.visible=true;o.position.copy(pos);o.quaternion.copy(q);const iq=q.clone().invert();u.eye.value.copy(pos).multiplyScalar(-100).applyQuaternion(iq);const n=up.clone().applyQuaternion(iq);u.floorN.value.set(n.x,n.y,n.z,h);
    const e=u.eye.value,a=u.lo.value,b=u.hi.value,p=.5;const inside=e.x>a.x-p&&e.x<b.x+p&&e.y>a.y-p&&e.y<b.y+p&&e.z>a.z-p&&e.z<b.z+p;this.m.side=inside?THREE.BackSide:THREE.FrontSide;this.m.depthTest=!inside}}
