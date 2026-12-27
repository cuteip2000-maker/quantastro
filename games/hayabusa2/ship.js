// Hayabusa2, everything it carried, and its H-IIA rocket, built from published dimensions and photographs.
// Every group: y is "up" (away from the engines, or away from the asteroid). 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
import {canvasTex} from './launch.js';
const mt=.01,V2=THREE.Vector2,PI=Math.PI;
export const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`,LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
export const std=(c,r=.5,q=.1,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q,...o});
const cyl=(g,r1,r2,h,y,mat,x=0,z=0,n=48,open=false)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r2*mt,r1*mt,h*mt,n,1,open),mat);o.position.set(x*mt,(y+h/2)*mt,z*mt);g.add(o);return o};
const box=(g,w,h,d,x,y,z,mat,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w*mt,h*mt,d*mt),mat);o.position.set(x*mt,y*mt,z*mt);o.rotation.set(rx,ry,rz);g.add(o);return o};
const rod=(g,a,b,r,mat,n=8)=>{const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*mt,d.length()*mt,n),mat);o.position.copy(p.add(q).multiplyScalar(.5*mt));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(o);return o};
const lathe=(g,p,mat,n=56)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(p.map(q=>new V2(q[0]*mt,q[1]*mt)),n),mat);g.add(o);return o};
const bell=(g,r0,r1,h,y,mat,x=0,z=0)=>{const p=[];for(let i=0;i<=10;i++){const u=i/10;p.push([r1-(r1-r0)*Math.pow(u,1.9),y+h*u])}const o=lathe(g,p,mat,32);o.position.set(x*mt,0,z*mt);return o};
const TL=new THREE.TextureLoader(),tex=(n,k,s=true)=>{const t=TL.load('model/'+n+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(k,k);t.anisotropy=8;if(s)t.colorSpace=THREE.SRGBColorSpace;return t};
const shadow=G=>G.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial)o.castShadow=o.receiveShadow=true});
// a glowing, soft-edged exhaust; w widens it as the air thins out
export function flame(g,r,l,y,col,x=0,z=0){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(col)},f:{value:1},w:{value:1}},
  vertexShader:LV+`uniform float w;varying float v;varying vec3 n,e;void main(){v=uv.y;vec3 p=position;p.xz*=1.+w*(1.-v)*1.2;vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`,
  fragmentShader:LF+`uniform vec3 c;uniform float f,w;varying float v;varying vec3 n,e;void main(){\n#include <logdepthbuf_fragment>\n float k=pow(abs(dot(normalize(n),normalize(e))),2.2);float a=pow(clamp(v,0.,1.),2.6)*k*f/(1.+w*.25);gl_FragColor=vec4(mix(c,vec3(1.),pow(clamp(v,0.,1.),8.)*.6)*a*1.7,a);}`});
  const o=new THREE.Mesh(new THREE.CylinderGeometry(r*mt,r*1.9*mt,l*mt,40,14,true),m);o.position.set(x*mt,(y-l/2)*mt,z*mt);o.renderOrder=4;o.visible=false;g.add(o);return o}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${R()<.6?'40,24,12':'255,250,240'},${a*R()})`;g.fillRect(R()*w,R()*h,1+R()*2,h*(.02+R()*.12))}};
function hinomaru(g,x,y,w){g.fillStyle='#fff';g.fillRect(x-w/2,y-w/3,w,w/1.5);g.fillStyle='#bc002d';g.beginPath();g.arc(x,y,w*.2,0,7);g.fill()}

export class Rocket{ // H-IIA 202 with the 4S fairing: 53 m tall, 4 m across
  constructor(){const G=this.g=new THREE.Group(),P=this.p={},part=n=>{const q=new THREE.Group();G.add(q);return P[n]=q};
    const wh=std('#edebe6',.45,.05),dk=std('#25262a',.6,.3),nz=std('#54565b',.42,.75,{side:THREE.DoubleSide}),gr=std('#a9abad',.5,.4);
    const foam=canvasTex(2048,2048,(g,w,h,R)=>{g.fillStyle='#cf9d51';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){g.fillStyle=`rgba(${R()<.5?'166,112,48':'236,196,128'},${R()*.10})`;g.beginPath();g.arc(R()*w,R()*h,3+R()*26,0,7);g.fill()}
      for(let y=0;y<h;y+=h/9){g.fillStyle='rgba(140,92,40,.30)';g.fillRect(0,y,w,3)}grime(g,w,h,R,520,.13);g.fillStyle='#e9e6df';g.fillRect(0,h*.955,w,h*.045);
      // from the top: maker's panel, ribbed section, flag and NIPPON down the side, attachment patches; bare lighter skin at the bottom
      const Y=m=>(31.3-m)/28.5*h;g.fillStyle='#d6c27a';g.fillRect(0,Y(5.0),w,h);g.fillRect(0,Y(26.0),w,Y(23.9)-Y(26));for(let i=0;i<150;i++){g.fillStyle='rgba(120,96,40,.28)';g.fillRect(i*w/150,Y(26),3,Y(23.9)-Y(26))}g.fillStyle='#e9e4d6';for(const y of[26,23.9,5])g.fillRect(0,Y(y)-3,w,6);
      const u0=.25,cx=u0*w;g.textAlign='center';g.textBaseline='middle';
      for(const u of[.25,.75]){const T=(s,y,z,f='Arial,sans-serif')=>{g.font=`bold ${z*100}px ${f}`;g.save();g.translate(0,y);g.scale(.01,.01);g.fillText(s,0,0);g.restore()};g.save();g.translate(u*w,0);g.scale(w/12.566,h/28.5);g.translate(0,31.3);const N=y=>-y; // metres
        g.fillStyle='#f1efea';g.fillRect(-1.05,N(30.6),2.1,3);g.fillStyle='#c8102e';for(const k of[0,1,2]){g.save();g.translate(0,N(29.55));g.rotate(k*2.0944);g.beginPath();g.moveTo(0,0);g.lineTo(.25,-.43);g.lineTo(0,-.86);g.lineTo(-.25,-.43);g.fill();g.restore()}g.fillStyle='#17181b';T('三菱重工',N(28.0),.44,'sans-serif');T('H-IIA',N(26.9),.72);
        g.fillStyle='#fff';g.fillRect(-.75,N(23.4),1.5,1);g.fillStyle='#bc002d';g.beginPath();g.arc(0,N(22.9),.3,0,7);g.fill();g.fillStyle='#17181b';[...'NIPPON'].forEach((c,i)=>T(c,N(21.75-i*1.02),1.05));g.restore()}
      for(const u of[0,.5,1]){g.fillStyle='rgba(120,74,30,.62)';for(const e of[-1,1])g.fillRect(u*w+e*120-70,Y(14.9),140,Y(11.6)-Y(14.9))}});
    const inter=canvasTex(2048,1024,(g,w,h,R)=>{g.fillStyle='#1d1e22';g.fillRect(0,0,w,h);for(let i=0;i<64;i++){g.fillStyle=i%2?'#00000030':'#ffffff08';g.fillRect(i*w/64,0,w/64,h)}grime(g,w,h,R,160,.05);g.fillStyle='#e8e5dc';g.fillRect(0,h*.975,w,h*.025);
      // mission panel: the asteroid explorer over its target
      for(const u of[.25,.75]){g.save();g.translate(u*w,0);g.scale(1,.98);g.translate(-u*w,0);const x=u*w,W=360,T=h*.06,H=h*.70;g.fillStyle='#e9e8e4';g.fillRect(x-W/2,T,W,H);g.fillStyle='#e8762c';g.beginPath();g.arc(x,T+H*.36,132,0,7);g.fill();g.fillStyle='#23345e';g.beginPath();g.arc(x,T+H*.36,112,0,7);g.fill();g.fillStyle='#8d8477';g.beginPath();g.arc(x+34,T+H*.44,52,0,7);g.fill();g.fillStyle='#d9b64f';g.fillRect(x-48,T+H*.27,40,34);g.fillStyle='#7d9ad6';g.fillRect(x-104,T+H*.285,46,18);g.fillRect(x+2,T+H*.285,46,18);g.fillStyle='#17181b';g.textAlign='center';g.font='bold 50px sans-serif';g.fillText('はやぶさ2',x,T+H*.74);g.font='bold 40px Arial,sans-serif';g.fillText('JAXA  NEC',x,T+H*.90);g.restore()}
      g.fillStyle='#e6e3d8';for(const u of[.06,.44,.56,.94]){g.beginPath();g.arc(u*w,h*.5,16,0,7);g.fill()}});
    const srb=canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#eeece7';g.fillRect(0,0,w,h);grime(g,w,h,R,200,.06);g.fillStyle='#8b8c8e';g.fillRect(0,h*.03,w,6);g.fillRect(0,h*.90,w,8);g.fillStyle='#2b2c30';g.fillRect(0,h*.94,w,h*.06)});
    const fair=canvasTex(2048,1024,(g,w,h,R)=>{g.fillStyle='#f1efeb';g.fillRect(0,0,w,h);g.fillStyle='#00000022';for(const u of[0,.5])g.fillRect(u*w,0,3,h);for(const y of[.33,.66])g.fillRect(0,y*h,w,2);for(const u of[.12,.62]){g.fillStyle='#d5d3cd';g.beginPath();g.arc(u*w,h*.72,26,0,7);g.fill()}grime(g,w,h,R,90,.05)});
    const M=(t,r=.7)=>new THREE.MeshStandardMaterial({map:t,roughness:r,metalness:.02});
    let g=part('s1');cyl(g,2,2,28.5,2.8,M(foam,.9),0,0,96);cyl(g,1.7,2,1.4,1.4,dk);bell(g,.42,.92,2.7,-1.1,nz);for(const e of[-1,1])cyl(g,.10,.10,26,4,wh,e*1.15,e*1.72,12);cyl(g,2.005,2.005,6.4,31.3,M(inter,.55),0,0,96);cyl(g,2.03,2.03,.28,31.2,wh,0,0,96);
    for(let i=0;i<4;i++)box(g,.5,2.2,.5,Math.cos(i*PI/2+.78)*2.05,2.6,Math.sin(i*PI/2+.78)*2.05,wh,0,-(i*PI/2+.78));g.f=flame(g,.85,26,-1.1,'#7f9dff');
    for(const s of[-1,1]){const q=part(s<0?'srbL':'srbR'),z=s*3.32;const b=cyl(q,1.25,1.25,12.4,.4,M(srb,.5),0,z,64);lathe(q,[[1.25,12.8],[1.18,13.6],[.95,14.5],[.55,15.3],[.18,15.75],[0,15.85]],wh).position.z=z*mt;bell(q,.55,1.12,2.0,-1.5,nz,0,z);for(const y of[2.2,11.6])for(const e of[-.6,.6])rod(q,[e,y,s*2],[e*.6,y+.5,s*2.2],.12,gr);q.f=flame(q,1.0,38,-1.4,'#ffb46a',0,z)}
    g=part('s2');cyl(g,2.0,2.0,3.5,37.7,wh,0,0,96);cyl(g,2.02,2.02,.12,39.4,gr,0,0,96);cyl(g,1.2,1.2,2.6,34.8,gr);bell(g,.3,1.05,2.9,33.0,nz);cyl(g,2.03,2.03,.9,41.0,wh,0,0,96);cyl(g,1.2,.6,1.3,41.9,gr,0,0,40);g.f=flame(g,.95,20,33,'#8fa8ff');
    for(const s of[-1,1]){const q=part(s<0?'fL':'fR'),p=[[2.035,41.9],[2.035,49]];for(let i=1;i<=14;i++){const u=i/14;p.push([Math.max(.001,2.035*Math.pow(1-u*u*.98,.72)*(1-.02*u)),49+5.0*u])}p[p.length-1][0]=.16;p.push([0,54.05]);
      const o=new THREE.Mesh(new THREE.LatheGeometry(p.map(q=>new V2(q[0]*mt,q[1]*mt)),64,s<0?0:PI,PI),new THREE.MeshStandardMaterial({map:fair,roughness:.4,side:THREE.DoubleSide}));q.add(o)}
    shadow(G)}
  // engine bells are at y = 0. t: seconds from liftoff
  set(t,flick){const P=this.p,on=(a,b)=>t>=a&&t<b,wid=Math.min(9,Math.max(0,(t-25)*.075));
    const st=(q,sep,vis,dx=0,dz=0,spin=0)=>{const s=t-sep;q.visible=s<vis;if(s<0){q.position.set(0,0,0);q.rotation.set(0,0,0)}else{q.position.set(dx*s*mt,-(2*s+.55*s*s)*mt,dz*s*mt);q.rotation.set(-dz*spin*s,0,dx*spin*s)}};
    st(P.srbL,107,30,0,-3.2,.011);st(P.srbR,107,30,0,3.2,.011);st(P.fL,251,25,4,0,.02);st(P.fR,251,25,-4,0,.02);st(P.s1,404,40);st(P.s2,6441,400);if(t>6441){P.s2.position.y=-(t-6441)*.8*mt}
    const fl=(q,o,w,k=1)=>{q.f.visible=o;if(o){q.f.material.uniforms.f.value=k*(.82+.18*flick);q.f.material.uniforms.w.value=w}};
    fl(P.s1,on(-3,396),wid,t<100?.55:1);for(const n of['srbL','srbR'])fl(P[n],false,0);fl(P.s2,on(414,680)||on(5966,6211),5);
    return t<404?0:t<6441?33:0}
}

let MT=null;
function mats(){if(MT)return MT;const cr=(k)=>tex('crumple_n',k,false),two={side:THREE.DoubleSide},n=(k,s)=>({normalMap:cr(k),normalScale:new V2(s,s)});
  const cells=canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#4c505a';g.fillRect(0,0,w,h);const nx=14,ny=22,cw=w/nx,ch=h/ny;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const k=R()*10;g.fillStyle=`rgb(${14+k*.5},${17+k*.7},${36+k*1.7})`;g.fillRect(i*cw+2,j*ch+2,cw-4,ch-4);g.fillStyle='#9ea2b030';for(let q=1;q<9;q++)g.fillRect(i*cw+q*cw/9,j*ch+3,1,ch-6);g.fillStyle='#b9bcc460';g.fillRect(i*cw+3,j*ch+ch*.5,cw-6,1.4)}});cells.wrapS=cells.wrapT=THREE.ClampToEdgeWrapping;
  return MT={gold:std('#e3bd62',.30,.72,{...n(2.6,.8),...two}),shell:std('#c99a4a',.16,.85,two),film:std('#85878d',.2,.9,{...n(.9,.28),...two}),rad:std('#9da1a4',.14,.85),rad2:std('#4a4c50',.25,.7),skirt:std('#1b1c1f',.6,.3,two),pback:std('#ffffff',.6,.1,{map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#1b1c20';g.fillRect(0,0,w,h);g.fillStyle='#b9bcbe';for(const x of[.04,.5,.955])g.fillRect(x*w,h*.04,5,h*.92);for(const y of[.04,.23,.78,.955])g.fillRect(w*.04,y*h,w*.92,5);g.fillStyle='#8a8c90';for(const x of[.22,.78])for(const y of[.13,.4,.65,.87])g.fillRect(x*w,y*h-14,7,28)})}),black:std('#33343a',.5,.3,{...n(8,.6)}),silver:std('#c3c6ca',.3,.8,{...n(9,.55),...two}),white:std('#eceae5',.55,.03),cells:std('#ffffff',.22,.35,{map:cells}),back:std('#3a3b40',.5,.3),dark:std('#17181b',.5,.4),alu:std('#b9bcc0',.36,.8),nz:std('#4b4a4c',.4,.75,two),glass:std('#0a0f1c',.05,.9),carbon:std('#242529',.45,.25),capsule:std('#8c7a62',.75,.05),green:std('#1e6d4a',.5,.1),red:std('#a02a20',.5,.1)}}
export class Probe{ // body 1.6 x 1.25 x 1.0 m, 6 m between the panel edges. +x: ion engines, -x: star trackers and return capsule, z: panels, -y: sampler horn
  constructor(){const m=mats(),G=this.g=new THREE.Group(),dn=-.625;this.m=m;
    // crinkled blankets: a box whose faces bulge a little between the seams
    const bl=(w,h,d,x,y,z,mat)=>{const g=new THREE.BoxGeometry(w,h,d,14,14,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=[p.getX(i)/w*2,p.getY(i)/h*2,p.getZ(i)/d*2],n=Math.sin(a[0]*9+a[1]*5)*Math.sin(a[2]*8-a[1]*7)*.004,f=[0,1,2].map(k=>Math.abs(a[k])>.999?Math.sign(a[k])*(.012*[(1-a[1]**4)*(1-a[2]**4),(1-a[0]**4)*(1-a[2]**4),(1-a[0]**4)*(1-a[1]**4)][k]+n):0);p.setXYZ(i,(p.getX(i)+f[0]+x)*mt,(p.getY(i)+f[1]+y)*mt,(p.getZ(i)+f[2]+z)*mt)}g.computeVertexNormals();const o=new THREE.Mesh(g,mat);G.add(o);return o};
    const tube=(a,b,r1,r2,mat,open=true)=>{const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=new THREE.Mesh(new THREE.CylinderGeometry(r2*mt,r1*mt,d.length()*mt,32,1,open),mat);o.position.copy(p.add(q).multiplyScalar(.5*mt));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());G.add(o);return o};
    bl(1.6,1.25,1.0,0,0,0,m.gold);bl(.06,1.27,1.02,.79,0,0,m.black);
    for(const x of[-.8,.8])for(const z of[-.5,.5])rod(G,[x*1.004,-.625,z*1.01],[x*1.004,.625,z*1.01],.011,x>0?m.black:m.gold);
    // front: a wide mirror-like radiator, two star trackers, the capsule in its ring, a small grid panel and patches
    box(G,.012,.40,.80,-.818,.24,0,m.rad);box(G,.014,.21,.15,-.818,-.27,.40,m.rad);box(G,.014,.12,.13,-.82,-.36,-.33,m.rad);
    {const q=canvasTex(128,160,(g,w,h)=>{g.fillStyle='#c9cdd0';g.fillRect(0,0,w,h);g.fillStyle='#2a2c30';for(let i=0;i<=5;i++)g.fillRect(i*w/5-1,0,2,h);for(let i=0;i<=7;i++)g.fillRect(0,i*h/7-1,w,2)});box(G,.02,.24,.17,-.83,-.27,.41,new THREE.MeshStandardMaterial({map:q,roughness:.35,metalness:.4}))}
    for(const z of[-.02,.25]){tube([-.70,.43,z],[-1.0,.45,z],.095,.090,m.gold);tube([-.86,.44,z],[-1.012,.451,z],.080,.084,m.dark);const e=tube([-.90,.443,z],[-.905,.4433,z],.078,.078,m.glass,false);bl(.10,.12,.20,-.84,.46,z,m.gold)}
    this.cap=new THREE.Group();this.cap.position.set(-.86*mt,-.22*mt,.06*mt);this.cap.rotation.z=PI/2;this.capsule(this.cap);G.add(this.cap);
    tube([-.78,-.22,.06],[-.885,-.22,.06],.265,.245,m.gold);tube([-.80,-.22,.06],[-.892,-.22,.06],.225,.225,m.dark);{const r=new THREE.Mesh(new THREE.TorusGeometry(.236*mt,.012*mt,10,56),m.gold);r.position.set(-.89*mt,-.22*mt,.06*mt);r.rotation.y=PI/2;G.add(r)}
    // sides: radiators let into the blanket
    for(const s of[-1,1])for(const[x,y,w,h]of[[-.60,.20,.24,.42],[-.60,-.36,.20,.26],[-.30,-.02,.20,.26],[-.33,.40,.16,.16],[-.02,.10,.18,.40],[-.04,-.38,.22,.28],[.24,.36,.22,.24],[.26,-.10,.20,.36],[.52,.12,.22,.46],[.52,-.38,.20,.28]])box(G,w,h,.012,x*(s<0?1:.96),y,s*.516,m.rad2);
    // top: gold deck, the two flat high-gain antennas under dark reflecting film, medium-gain antenna on its turntable, low-gain antennas
    box(G,1.58,.02,.98,0,.632,0,m.gold);for(let i=0;i<9;i++)bl(.10+.05*(i%3),.05,.09+.04*(i%2),-.62+.10*(i%3),.655,-.36+.09*i,m.gold);
    for(const z of[-.43,.43]){const x=.10;lathe(G,[[0,0],[.43,0],[.445,.012],[.445,.026],[.43,.036],[0,.040]],m.film,72).position.set(x*mt,.80*mt,z*mt);cyl(G,.12,.42,.10,.70,m.gold,x,z,40);for(let i=0;i<4;i++){const a=i*PI/2+.6;rod(G,[x+Math.cos(a)*.2,.63,z*.75+Math.sin(a)*.18],[x+Math.cos(a)*.33,.80,z+Math.sin(a)*.33],.012,m.gold)}}
    {const q=new THREE.Group();q.position.set(.62*mt,.64*mt,.05*mt);cyl(q,.075,.065,.10,0,m.gold,0,0,24);const b=ball(q,.075,0,.15,0,m.gold,18);cyl(q,.03,.055,.13,.20,m.dark,0,0,20,true);cyl(q,.028,.028,.01,.215,m.alu,0,0,20);G.add(q)}
    cyl(G,.028,.028,.13,.64,m.white,-.42,.02,18);ball(G,.032,-.42,.775,.02,m.gold,16);for(let i=0;i<6;i++){const a=i*PI/3;rod(G,[.68+Math.cos(a)*.035,.64,-.34+Math.sin(a)*.035],[.68+Math.cos(a)*.035,.78,-.34+Math.sin(a)*.035],.0035,m.gold,4)}
    // back: four 10 cm ion engines on one tilting plate, in front of black blankets
    {const q=new THREE.Group();q.position.set(.83*mt,.06*mt,0);box(q,.02,1.06,.84,0,-.03,0,m.rad2);box(q,.06,.62,.62,.03,0,0,m.dark);box(q,.02,.52,.52,.07,0,0,m.black);this.ion=[];
      for(const[y,z]of[[.15,.15],[.15,-.15],[-.15,.15],[-.15,-.15]]){const c=cyl(q,.088,.080,.09,0,m.black,0,0,32,true);c.position.set(.115*mt,y*mt,z*mt);c.rotation.z=-PI/2;const s=cyl(q,.074,.074,.006,0,std('#24252a',.7,.3),0,0,32);s.position.set(.150*mt,y*mt,z*mt);s.rotation.z=PI/2;rod(q,[.10,y+.10,z],[.19,y+.075,z],.013,m.alu);
        const f=new THREE.Mesh(new THREE.CylinderGeometry(.10*mt,.075*mt,2.6*mt,28,10,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:LV+`varying float v;varying vec3 n,e;void main(){v=uv.y;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float k;varying float v;varying vec3 n,e;void main(){\n#include <logdepthbuf_fragment>\n float a=pow(clamp(1.-v*1.03,0.,1.),2.2)*smoothstep(0.,.10,v)*pow(clamp(abs(dot(normalize(n),normalize(e))),0.,1.),2.6)*k;if(!(a>.0015))discard;gl_FragColor=vec4(vec3(.42,.62,1.)*a*.9,a);}`}));
        f.position.set((.155+1.3)*mt,y*mt,z*mt);f.rotation.z=-PI/2;f.visible=false;q.add(f);this.ion.push(f)}
      G.add(q)}
    // solar panels: on each side three panels in a row parallel to the body, held by an open frame
    this.wing=[];for(const s of[-1,1]){const W=new THREE.Group();W.position.set(0,.44*mt,s*.50*mt);for(const x of[-.30,.30])rod(W,[x*.8,0,0],[x,0,s*1.16],.019,m.dark);for(const z of[.34,.80])rod(W,[-.27,0,s*z],[.27,0,s*z],.014,m.dark);
      for(let i=-1;i<2;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(1.385*mt,.024*mt,1.32*mt),[m.back,m.back,m.cells,m.pback,m.back,m.back]);p.position.set(i*1.42*mt,0,s*1.84*mt);W.add(p);for(const z of[-.42,.42])if(i<1)box(W,.05,.04,.09,(i+.5)*1.42,0,s*(1.84+z),m.alu);for(const x of[-.38,.38])for(const z of[-.36,.36])cyl(W,.022,.022,.006,.013,m.alu,i*1.42+x,s*1.84+z,14)}G.add(W);this.wing.push(W)}
    // underside: launch ring with the impactor inside, sampler horn, laser altimeter, cameras, spectrometer, thermal imager, target markers
    box(G,1.56,.02,.96,0,-.635,0,m.black);cyl(G,.40,.42,.07,dn-.075,m.alu,.16,0,72,true);cyl(G,.385,.385,.07,dn-.075,m.alu,.16,0,72,true);{const r=new THREE.Mesh(new THREE.RingGeometry(.385*mt,.42*mt,72),m.alu);r.position.set(.16*mt,(dn-.075)*mt,0);r.rotation.x=PI/2;G.add(r)}
    const H=this.horn=new THREE.Group();H.position.set(-.55*mt,dn*mt,.04*mt);cyl(H,.115,.13,.07,-.07,m.gold,0,0,40);
    {const t=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#17181b';g.fillRect(0,0,w,h);g.strokeStyle='#8d8a80';g.lineWidth=2;for(let i=-20;i<24;i++){g.beginPath();g.moveTo(i*w/8,0);g.lineTo(i*w/8+w*.9,h);g.stroke();g.beginPath();g.moveTo(i*w/8,0);g.lineTo(i*w/8-w*.9,h);g.stroke()}g.fillStyle='#6d4526';for(const y of[.28,.55,.8])g.fillRect(0,y*h,w,9)});cyl(H,.078,.078,.60,-.68,new THREE.MeshStandardMaterial({map:t,roughness:.5,metalness:.2}),0,0,40,true)}
    for(let i=0;i<9;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.082*mt,.004*mt,6,40),m.dark);r.position.y=(-.08-i*.072)*mt;r.rotation.x=PI/2;H.add(r)}
    cyl(H,.105,.088,.17,-.85,m.dark,0,0,40);for(let i=0;i<8;i++){const a=i*PI/4;box(H,.018,.17,.03,Math.cos(a)*.108,-.765,Math.sin(a)*.108,m.black,0,-a)}
    lathe(H,[[.20,-.905],[.10,-.862],[.088,-.855]],m.skirt,56);cyl(H,.092,.10,.13,-1.0,m.skirt,0,0,40,true);cyl(H,.099,.096,.02,-1.02,m.alu,0,0,40,true);for(let i=0;i<24;i++){const a=i*PI/12;box(H,.006,.014,.010,Math.cos(a)*.097,-1.026,Math.sin(a)*.097,m.alu,0,-a)}G.add(H);
    box(G,.012,.20,.17,-.80,-.72,-.22,m.dark); // shade beside the horn
    const lens=(x,z,r,h,mat=m.black)=>{cyl(G,r*1.12,r,h,dn-.01-h,mat,x,z,32,true);cyl(G,r*.98,r*.98,.006,dn-.03,m.glass,x,z,32)};
    lens(-.58,-.34,.10,.14,m.gold);lens(-.30,.40,.055,.15);lens(-.16,-.42,.045,.08);lens(-.30,-.34,.065,.11,m.silver);lens(.66,.34,.06,.09);lens(.66,-.36,.05,.09,m.silver);
    for(let i=0;i<5;i++){const a=i*.62-1.2,x=.16+Math.cos(a+PI)*.29,z=Math.sin(a+PI)*.29;cyl(G,.062,.062,.04,dn-.05,m.alu,x,z,24);ball(G,.048,x,dn-.055,z,m.white)}
    this.sci=new THREE.Group();this.sci.position.set(.20*mt,(dn-.02)*mt,.04*mt);this.impactor(this.sci);G.add(this.sci);
    // the small hoppers and the German-French lander
    this.minerva=new THREE.Group();this.minerva.position.set(.46*mt,(dn-.06)*mt,-.33*mt);bl(.24,.10,.22,.46,-.68,-.33,m.gold);cyl(this.minerva,.10,.10,.05,-.09,m.cells,0,0,24);G.add(this.minerva);
    this.masc=new THREE.Group();this.masc.position.set(-.18*mt,-.30*mt,-.63*mt);this.masc.rotation.x=.22;this.mascot(this.masc);G.add(this.masc);box(G,.33,.32,.05,-.18,-.28,-.525,m.dark);
    // twelve 20 N thrusters
    this.jets=[];for(const x of[-1,1])for(const z of[-1,1])for(const y of[-1,1]){const q=new THREE.Group();q.position.set(x*.76*mt,y*.655*mt,z*.49*mt);const b=bell(q,.012,.030,.075,-.075,m.nz);for(let i=0;i<3;i++){const a=i*2.09+.5;const w=box(q,.09,.10,.004,Math.cos(a)*.045,-.03,Math.sin(a)*.045,y>0?m.white:m.gold,0,-a+PI/2)}if(y>0)q.rotation.x=PI;G.add(q);
      const f=flame(q,.03,1.1,-.07,'#bcd0ff');f.material.uniforms.w.value=3;this.jets.push({f,x,y,z})}
    shadow(G)}
  capsule(g){const m=mats();lathe(g,[[0,.135],[.06,.130],[.115,.112],[.155,.083],[.183,.048],[.197,.012]],m.shell,64);lathe(g,[[.197,.012],[.203,.006],[.203,-.010],[.196,-.014]],m.dark,64);lathe(g,[[.196,-.014],[.185,-.026],[.12,-.082],[.095,-.092],[0,-.094]],m.shell,64)}
  impactor(g){const m=this.m;cyl(g,.15,.15,.14,-.16,m.silver,0,0,40);lathe(g,[[.13,-.165],[.09,-.145],[.04,-.13],[0,-.125]],std('#b4693a',.3,.85,{side:THREE.DoubleSide}),40);cyl(g,.165,.165,.02,-.17,m.alu,0,0,40,true);cyl(g,.15,.10,.05,-.02,m.gold,0,0,40)}
  mascot(g){const m=this.m;box(g,.275,.195,.29,0,0,0,m.gold);box(g,.20,.012,.21,0,-.10,0,m.alu);box(g,.18,.014,.20,0,.10,0,m.white);const c=cyl(g,.032,.032,.02,0,m.glass,0,0,24);c.rotation.x=PI/2;c.position.set(.07*mt,.02*mt,-.148*mt);for(const x of[-.137,.137])for(const z of[-.145,.145])rod(g,[x,-.0975,z],[x,.0975,z],.006,m.alu)}
  // names of thruster groups: 'up' pushes away from the asteroid
  fire(k,on,flick=1){for(const j of this.jets){const o=on&&(k==='up'?j.y<0:k==='down'?j.y>0:k==='px'?j.x<0:k==='mx'?j.x>0:false);j.f.visible=!!o;if(o)j.f.material.uniforms.f.value=.5*flick}}
  ions(n,k=1){this.ion.forEach((f,i)=>{f.visible=i<n;f.material.uniforms.k.value=k})}
}
const ball=(g,r,x,y,z,mat,n=20)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r*mt,n,n*.6|0),mat);o.position.set(x*mt,y*mt,z*mt);g.add(o);return o};
export class Cargo{ // things that leave the spacecraft
  constructor(pr){const m=mats(),mk=()=>{const g=new THREE.Group();g.visible=false;return g};this.m=m;
    this.sci=mk();pr.impactor(this.sci);this.masc=mk();pr.mascot(this.masc);this.cap=mk();pr.capsule(this.cap);
    this.dcam=mk();cyl(this.dcam,.04,.04,.08,-.04,m.white,0,0,28);cyl(this.dcam,.022,.022,.01,-.048,m.glass,0,0,20);for(let i=0;i<4;i++)rod(this.dcam,[Math.cos(i*PI/2)*.035,.04,Math.sin(i*PI/2)*.035],[Math.cos(i*PI/2)*.06,.12,Math.sin(i*PI/2)*.06],.002,m.alu,4);
    // target marker: a 10 cm bag of beads in reflecting film, with four short feet
    const tm=()=>{const g=mk();ball(g,.048,0,0,0,std('#f3f2ee',.18,.35,{flatShading:true}),14);for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]])for(const y of[-1,1])rod(g,[x*.026,y*.026,z*.026],[x*.042,y*.042,z*.042],.003,m.alu,5);return g};this.tmB=tm();this.tmA=tm();
    this.rov=[0,1].map(()=>{const g=mk();const c=new THREE.Mesh(new THREE.CylinderGeometry(.09*mt,.09*mt,.07*mt,16),m.cells);g.add(c);cyl(g,.091,.091,.006,.032,m.alu,0,0,16);cyl(g,.091,.091,.006,-.038,m.alu,0,0,16);cyl(g,.02,.02,.012,.03,m.gold,.04,0,14);for(let i=0;i<8;i++)rod(g,[Math.cos(i*PI/4)*.085,.035,Math.sin(i*PI/4)*.085],[Math.cos(i*PI/4)*.10,.055,Math.sin(i*PI/4)*.10],.003,m.alu,4);return g});
    // parachute: a white cross of cloth above the instrument container
    const C=this.chute=mk(),pm=new THREE.MeshStandardMaterial({color:'#f1efe9',side:THREE.DoubleSide,roughness:.9}),R=1.25,l=4.4,wd=.62;
    for(const o of[0,1]){const g=new THREE.PlaneGeometry(1,1,36,12),q=g.attributes.position;for(let i=0;i<q.count;i++){const u=q.getX(i)*2,v=q.getY(i)*2,a=u*1.32,e=1-.07*v*v*Math.min(1,Math.abs(u)*1.6),puff=.035*Math.sin(v*9)*Math.abs(u),x=Math.sin(a)*(R*e+puff),y=l+Math.cos(a)*R*.86*e,z=v*wd*(1-.10*Math.abs(u));o?q.setXYZ(i,z*mt,(y+.004)*mt,x*mt):q.setXYZ(i,x*mt,y*mt,z*mt)}g.computeVertexNormals();C.add(new THREE.Mesh(g,pm));
      for(const s of[-1,1])for(const v of[-1,-.33,.33,1]){const a=s*1.32,x=Math.sin(a)*R*.95,y=l+Math.cos(a)*R*.8,z=v*wd*.9;rod(C,[0,.12,0],o?[z,y,x]:[x,y,z],.0035,m.white,3)}}
    cyl(C,.13,.15,.14,-.06,m.alu,0,0,32);cyl(C,.10,.10,.05,.07,m.gold,0,0,28);
    for(const k of['sci','masc','cap','dcam','tmA','tmB','chute'])shadow(this[k]);this.rov.forEach(shadow)}
}
