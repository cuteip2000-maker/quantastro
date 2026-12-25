// Wreckage and satellites. Scene units are 100 m; sizes below are in metres.
import * as THREE from './lib/three.module.js';
import {canvasTex} from './launch.js';
import {LV,LF} from './ship.js';
const mt=.01, fr=x=>x-Math.floor(x), H=(i,k)=>fr(Math.sin(i*127.1+k*311.7+7.3)*43758.5453), sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], len=a=>Math.hypot(a[0],a[1],a[2]);
function merge(list){const P=[],N=[],T=[];for(let g of list){if(g.index)g=g.toNonIndexed();P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);T.push(...g.attributes.uv.array)}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));return o}
// a torn piece of the 9 m hull: part of a cylinder with ragged edges, dented and twisted
function sheet(ang,h,seed,nx=14,ny=9){const g=new THREE.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,R=4.5;for(let i=0;i<p.count;i++){let u=p.getX(i),v=p.getY(i);const ix=i%(nx+1),iy=i/(nx+1)|0,ex=ix===0||ix===nx,ey=iy===0||iy===ny;
    if(ex)u*=1-.42*H(iy,seed);if(ey)v*=1-.48*H(ix,seed+3);const a=u*ang,d=.5*Math.sin(u*7+seed)*Math.sin(v*6+seed*2)+(ex||ey?.7*(H(i,seed+5)-.5):0),r=R+d+v*u*2.2;p.setXYZ(i,Math.sin(a)*r,v*h,(Math.cos(a)*r-R*Math.cos(ang*.28)))}
  g.computeVertexNormals();return g}
function pieces(){const bell=new THREE.LatheGeometry([[.28,1.9],[.3,1.5],[.42,1],[.55,.45],[.64,0]].map(q=>new THREE.Vector2(...q)),16),ch=new THREE.CylinderGeometry(.42,.3,1.1,10).translate(0,2.4,0),pipe=new THREE.CylinderGeometry(.11,.11,2.6,6).rotateZ(.5).translate(.5,2.6,.2);
  const strut=a=>new THREE.BoxGeometry(.3,5.5,.25).rotateZ(a);
  // [geometry, how many, size range, speed]
  return[[sheet(1.25,7,1),13,.7,1.5],[sheet(.75,4.5,2,10,7),18,.5,1.5],[sheet(5.2,9,4,30,8),4,.9,1.25],[merge([sheet(2.2,5,6,16,7),strut(.3).translate(1,0,.6),strut(-.5).translate(-1.4,.4,.5)]),7,.8,1.4],[merge([bell,ch,pipe]),12,1.1,1.6],[merge([strut(.2),strut(1.35).translate(.6,.8,0),strut(-.7).translate(-.4,-1,.2)]),14,.5,1.2]]}
const NT=190; // the first 68 streaks belong to modelled pieces, the rest to small glowing scraps
export class Wreck{
  constructor(scene){this.g=new THREE.Group();this.g.visible=false;scene.add(this.g);
    const tx=canvasTex(256,256,(g,w,h,R)=>{g.fillStyle='#a4a7a9';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle=`rgba(${R()<.5?'60,62,66':'225,228,230'},.3)`;g.fillRect(0,i*32,w,32);g.fillStyle='#4c4f52';g.fillRect(0,i*32,w,2)}for(let i=0;i<90;i++){const x=R()*w,y=R()*h,r=8+R()*42,k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,'rgba(16,13,11,.5)');k.addColorStop(1,'rgba(16,13,11,0)');g.fillStyle=k;g.fillRect(x-r,y-r,2*r,2*r)}});
    const m=this.m=new THREE.MeshStandardMaterial({map:tx,roughness:.5,metalness:.55,side:THREE.DoubleSide});
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float heat;varying float vH;varying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=heat;vQ=position*.8;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;varying vec3 vQ;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float n=.5+.25*sin(vQ.x*2.1+vQ.y*1.3)+.25*sin(vQ.y*2.7-vQ.z*1.9+vQ.x);float h=clamp(vH*(.45+.9*n),0.,1.5);totalEmissiveRadiance+=mix(vec3(1.,.13,.02),vec3(1.,.55,.2),smoothstep(.3,1.2,h))*h*h*3.2;}')};
    this.M=[];this.P=[];pieces().forEach(([geo,n,a,b],k)=>{geo.scale(mt,mt,mt);const o=new THREE.InstancedMesh(geo,m,n),ht=new THREE.InstancedBufferAttribute(new Float32Array(n),1);geo.setAttribute('heat',ht);o.frustumCulled=false;this.g.add(o);this.M.push(o);
      for(let i=0;i<n;i++){const s=this.P.length+1,w=()=>{const c=2*H(s,11)-1,q=Math.sqrt(1-c*c),f=6.2832*H(s,12);return[q*Math.cos(f),q*Math.sin(f),c]};this.P.push({o,i,ht,d:w(),sz:a+(b-a)*H(s,1)**1.6,sp:.25+.75*H(s,2),dr:.68+.85*H(s,3)*(k===4||k===2?.3:1),ax:new THREE.Vector3(H(s,4)-.5,H(s,5)-.5,H(s,6)-.5).normalize(),w:(.6+3.4*H(s,7))*(k===2?.35:1),r:3.2*(k===2?1.7:k>3?.5:1),s})}});
    for(let s=this.P.length+1;s<=NT;s++){const c=2*H(s,11)-1,q=Math.sqrt(1-c*c),f=6.2832*H(s,12);this.P.push({o:null,d:[q*Math.cos(f),q*Math.sin(f),c],sz:.35+.5*H(s,1),sp:.45+.95*H(s,2),dr:.7+1.1*H(s,3),r:1.3,s})}
    // one streak per piece: smoke at low altitude, glowing gas at re-entry speed
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=NT;const at=this.at={};for(const[k,n]of[['a',4],['b',4],['c',4]])g.setAttribute(k,at[k]=new THREE.InstancedBufferAttribute(new Float32Array(NT*n),n));
    this.t=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{sky:{value:new THREE.Color()},t:{value:0}},
      // a: head and width, b: tail and width there, c: smoke, fire, gas glow, seed
      vertexShader:LV+`attribute vec4 a,b,c;varying vec2 q;varying vec4 k;varying float L;void main(){vec3 A=(viewMatrix*vec4(a.xyz,1.)).xyz,B=(viewMatrix*vec4(b.xyz,1.)).xyz;float n=-.02;if(A.z>n||B.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
        float u=position.x;vec3 d=B-A;L=length(d)/a.w;vec3 P=A+d*(u*(1.+a.w/max(length(d),1e-5))-a.w/max(length(d),1e-5));vec3 s=normalize(cross(d,P)+1e-9);P+=s*position.y*mix(a.w,b.w,u);q=vec2(u,position.y);k=c;gl_Position=projectionMatrix*vec4(P,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform vec3 sky;uniform float t;varying vec2 q;varying vec4 k;varying float L;
        float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        void main(){\n#include <logdepthbuf_fragment>\n float u=q.x,s=k.w*37.;float x=u*min(L,60.)*.5;float n=n2(vec2(x-t*3.,q.y*1.6+s))*.6+n2(vec2(x*2.7-t*7.,q.y*3.6+s))*.4;float v=abs(q.y+(n2(vec2(x*.6-t,s))-.5)*.7*smoothstep(.05,.6,u));
          float edge=smoothstep(1.,.15,v+(n-.5)*.9),cap=smoothstep(0.,.03,u);float sa=k.x*edge*cap*pow(1.-u,1.3)*(.55+.9*n);
          float fi=k.y*exp(-u*9.)*smoothstep(.9,.0,v+(n-.5)*.8)*cap;float core=exp(-v*v*26.),gl=k.z*cap*(core*pow(1.-u,2.2)*1.5+exp(-v*v*5.)*pow(1.-u,3.)*.45*(.6+.8*n));
          sa=clamp(sa,0.,.92);vec3 c=sky*mix(.62,1.,n)*sa+mix(vec3(1.,.28,.05),vec3(1.,.72,.34),clamp(fi,0.,1.))*fi*2.6+mix(vec3(1.,.34,.09),vec3(1.,.83,.6),exp(-u*7.))*gl*2.6;gl_FragColor=vec4(c,sa);}`}));
    this.t.frustumCulled=false;this.t.renderOrder=6;this.g.add(this.t);this.q=new THREE.Quaternion();this.mx=new THREE.Matrix4();this.w=new THREE.Vector3();this.s=new THREE.Vector3()}
  // o: a seconds since the break-up, p0 km, v km/s, up, h0 km, q drag, C camera km, z view distance km, day, gnd (a wreck on the surface), R
  draw(o){const{a,p0,v,up,h0,q,C,z,gnd}=o,fast=len(v)>3,thin=h0>60,T=this.at,life=gnd?14:40;this.g.visible=true;this.t.material.uniforms.t.value=a;this.t.material.uniforms.sky.value.setRGB(.05+.80*o.day,.05+.80*o.day,.055+.82*o.day);
    const P=(m,a)=>{const dr=q*(1+(m.dr-1)*(fast?.045:.18+.82*sm(1.5,9,a))),f=gnd?0:(1-Math.exp(-dr*a))/dr,s=gnd?m.sp*.052:m.sp*(thin?.13:.19),e=gnd?a*Math.exp(-a*.10):(1-Math.exp(-(thin?.16:.42)*a))/(thin?.16:.42),g=.0049*a*a*(gnd?1:thin?0:Math.min(1,4/(1+a)));let d=m.d;if(gnd){const n=d[0]*up[0]+d[1]*up[1]+d[2]*up[2];d=add(d,mul(up,(n<0?-2*n:0)+.55))}return add(add(p0,mul(v,f)),add(mul(d,s*e),mul(up,-g)))};
    const big=gnd?1:Math.min(3.4,Math.max(1,z*3)),fade=1-sm(life*.7,life,a),cs=(o,p)=>o.set((p[0]-C[0])*10,(p[1]-C[1])*10,(p[2]-C[2])*10);
    this.P.forEach((m,j)=>{const p=P(m,a),hid=len(p)<o.R-.002,S=hid?0:m.sz*big*fade;cs(this.w,p);const cool=Math.exp(-a*(.16+.25*H(m.s,8))),re=fast?sm(thin?.5:0,thin?9:3,a)*(.5+.5*H(m.s,9)):0;if(m.o){this.q.setFromAxisAngle(m.ax,m.s*2+m.w*a*(gnd?1.4:1));this.mx.compose(this.w,this.q,this.s.setScalar(Math.max(S,1e-6)));m.o.setMatrixAt(m.i,this.mx);
      m.ht.array[m.i]=Math.max((gnd?1.1*Math.exp(-a*.8)*H(m.s,10):1.25*cool*(.35+.8*H(m.s,10))),re*.72)}
      if(j>=NT)return;const dt=Math.min(a,gnd?.5+a*.25:fast?.35:1.1+a*.12),b=P(m,Math.max(0,a-dt));let d=sub(b,p),L=len(d)||1e-6;if(!gnd){const w=sm(1.2,fast?7:5,a),c=add(P({...m,sp:0},a),[0,0,0]),e=sub(c,p),l=len(e)||1e-6;d=add(mul(e,(1-w)*.62*Math.min(1,z*.5/l)),mul(d,w*Math.min(1,z*1.2/L)));L=len(d)||1e-6}const lim=gnd?.05:z*(fast?(.25+1.5*re)*(.2+1.1*H(m.s,13)**2):.30+.6*H(m.s,13));if(L>lim)d=mul(d,lim/L);const W=m.r*m.sz*big*mt*fade,t=add(p,d);
      cs(this.w,p);T.a.setXYZW(j,this.w.x,this.w.y,this.w.z,hid?0:Math.max(W*(fast?.75:.8),z*10*.0022));cs(this.w,t);T.b.setXYZW(j,this.w.x,this.w.y,this.w.z,hid?0:W*(fast?.5:2.1+a*.12));
      const smoke=fast?0:(gnd?.75:m.o?.85:.45)*sm(0,.5,a)*(1-sm(life*.3,life*.8,a))*(.35+.65*H(m.s,14));T.c.setXYZW(j,smoke,hid?0:1.5*cool*(H(m.s,15)>.35?1:.25),re*1.1,H(m.s,16))});
    for(const m of this.M){m.instanceMatrix.needsUpdate=true;m.geometry.attributes.heat.needsUpdate=true}for(const k in T)T[k].needsUpdate=true}
}
// Starlink as it leaves Starship: a flat slab about 7 m long, folded solar array on the back, antenna tiles on the Earth side
export function satellites(n){
  const ant=canvasTex(1024,512,(g,w,h,R)=>{g.fillStyle='#8d9195';g.fillRect(0,0,w,h);const tile=(x,y,a,b,c)=>{g.fillStyle='#3f4347';g.fillRect(x-3,y-3,a+6,b+6);g.fillStyle=c;g.fillRect(x,y,a,b);g.fillStyle='rgba(70,76,84,.26)';for(let i=x+8;i<x+a;i+=9)g.fillRect(i,y,1,b);for(let i=y+8;i<y+b;i+=9)g.fillRect(x,i,a,1)};
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)tile(196+i*160,26+j*236,148,222,['#dfe1e2','#d3d7da','#e6e5e1','#d8dbde'][(i+j)%4]);
    tile(18,26,76,222,'#c0c4c8');tile(18,264,76,222,'#b7bbc0');g.fillStyle='#24272a';g.fillRect(104,26,80,460);g.fillStyle='#b98a3a';g.fillRect(110,34,68,50);g.fillRect(110,428,68,50);g.fillStyle='#63686d';for(let i=0;i<6;i++)g.fillRect(112,100+i*54,64,40);
    tile(844,26,160,140,'#cfd3d6');tile(844,346,160,140,'#cfd3d6');g.fillStyle='#2a2d30';g.fillRect(844,180,160,152)});
  const sol=canvasTex(1024,512,(g,w,h,R)=>{g.fillStyle='#7f8488';g.fillRect(0,0,w,h);for(let k=0;k<2;k++){const y=14+k*248;g.fillStyle='#0b1020';g.fillRect(14,y,w-28,236);for(let i=0;i<24;i++)for(let j=0;j<6;j++){g.fillStyle=`rgb(${10+R()*10|0},${16+R()*12|0},${36+R()*26|0})`;g.fillRect(17+i*41.5,y+3+j*39,39,36.5)}g.fillStyle='#9ba1a6';for(let i=1;i<6;i++)g.fillRect(14+i*166,y,3,236)}g.fillStyle='#c8ccd0';for(const x of[90,500,910])g.fillRect(x,246,34,20)});
  const M=(o)=>new THREE.MeshStandardMaterial(o),ed=M({color:'#a9adb1',roughness:.42,metalness:.7}),up=M({map:sol,roughness:.24,metalness:.35}),dn=M({map:ant,roughness:.5,metalness:.15}),dk=M({color:'#33363a',roughness:.55,metalness:.5}),g=new THREE.Group();
  const B=(x,y,z,a,b,c)=>new THREE.BoxGeometry(a,b,c).translate(x,y,z),C=(x,y,z,r,h)=>new THREE.CylinderGeometry(r,r,h,18).translate(x,y,z);
  const slab=new THREE.BoxGeometry(7,.2,3.2),frame=merge([B(0,0,1.62,7.1,.28,.08),B(0,0,-1.62,7.1,.28,.08),B(3.54,0,0,.08,.28,3.3),B(-3.54,0,0,.08,.28,3.3),B(-2.8,-.13,0,.5,.1,2.6)]),bits=merge([C(2.75,-.16,0,.36,.12),C(2.75,-.16,.72,.2,.1),C(2.75,-.16,-.72,.2,.1),B(-3.2,.14,1.2,.35,.1,.3),B(-3.2,.14,-1.2,.35,.1,.3),B(3.2,.14,0,.3,.1,.9),C(-3.3,-.15,.4,.13,.14),C(-3.3,-.15,-.4,.13,.14)]);
  const L=[[slab,[ed,ed,up,dn,ed,ed]],[frame,ed],[bits,dk]].map(([q,m])=>{q.scale(mt,mt,mt);const o=new THREE.InstancedMesh(q,m,n);o.frustumCulled=false;g.add(o);return o});
  g.set=(i,m)=>{for(const o of L)o.setMatrixAt(i,m)};g.done=()=>{for(const o of L)o.instanceMatrix.needsUpdate=true};return g}
// the open slot near the nose, on the side away from the heat shield
export function slot(L){const g=new THREE.Group(),w=.80,o=new THREE.Mesh(new THREE.CylinderGeometry(4.54*mt,4.54*mt,1.15*mt,24,1,true,Math.PI-w,2*w),new THREE.MeshBasicMaterial({color:'#6b675c'})),r=(y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(4.62*mt,4.62*mt,.16*mt,24,1,true,Math.PI-w-.02,2*w+.04),new THREE.MeshStandardMaterial({color:'#777b80',roughness:.5,metalness:.6,side:THREE.DoubleSide}));m.position.y=y*mt;return m};g.add(o,r(.64),r(-.64));g.position.y=L*mt;return g}

// deluge water: jets, sheets and mist, drawn as soft points in the frame of the launch site (metres, z up)
const NW=4600;
export class Deluge{
  constructor(base,map){const g=new THREE.BufferGeometry(),h=new Float32Array(NW*4),k=new Float32Array(NW*2);for(let i=0;i<NW;i++){for(let j=0;j<4;j++)h[i*4+j]=H(i,j+20);k[i*2]=H(i,30);k[i*2+1]=H(i,31)}g.setAttribute('h',new THREE.BufferAttribute(h,4));g.setAttribute('k',new THREE.BufferAttribute(k,2));g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NW*3),3));
    this.u={map:{value:map},t:{value:0},t0:{value:-10},t1:{value:12},px:{value:800},lit:{value:new THREE.Color()},pad:{value:1},fire:{value:0},k:{value:1}};
    this.o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,
      vertexShader:LV+`attribute vec4 h;attribute vec2 k;uniform float t,t0,t1,px,pad;varying float A,W;varying vec2 R;
        void main(){float kind=k.x,mist=step(.74,kind),life=mist>.5?5.+4.*h.y:(pad<1.5?2.3+.7*h.y:2.6+1.5*h.y),a=mod(t+200.+h.x*life,life),b=t-a,u=a/life;vec3 p;float sz,on=step(t0+(mist>.5?1.2:0.),b)*step(b,t1),grow=smoothstep(0.,2.5,b-t0);float an=h.z*6.2832;vec2 dir=vec2(cos(an),sin(an));
          if(pad<1.5){ // steel plate under the mount: hundreds of holes throw the water straight up
            float r=8.5*sqrt(h.w);if(mist>.5){p=vec3(dir*(r+a*(2.5+3.*k.y)),2.+a*(2.4+1.8*h.x));sz=4.+3.*a;}
            else if(kind<.42){float v=(11.+8.*k.y)*(.35+.65*grow);p=vec3(dir*(r+a*(.5+2.2*k.y+r*.12)),1.+v*a-4.9*a*a);sz=.55+1.1*a;}
            else{float v=(9.+11.*k.y)*(.35+.65*grow);p=vec3(dir*(7.+v*a*(1.-.13*a)),1.+(2.+5.*h.w)*a-4.9*a*a);sz=.8+1.5*a;}}
          else{ // ridge of the flame deflector: sheets run down both curved faces and shoot out of the two mouths of the trench
            float e=h.z<.5?-1.:1.,x=(h.w-.5)*17.;if(mist>.5){float s=20.+a*(5.+6.*k.y);p=vec3(x*(1.+.12*a),e*s,3.+a*(3.4+3.2*h.x));sz=6.+4.*a;}
            else if(kind<.62){float v=(15.+9.*k.y)*(.4+.6*grow),s=1.+v*a*(1.-.07*a),q=clamp((s-1.)/19.,0.,1.),out_=max(0.,s-24.);p=vec3(x*(1.+.010*out_),e*s,.9+10.5*pow(1.-q,1.7)+(1.2+7.*h.x*k.y)*min(1.,s/20.)+out_*(.30+.45*h.y)-.0065*out_*out_);sz=1.5+1.7*a;}
            else{float v=5.+4.*k.y;p=vec3(dir*(5.6+a*(1.2+2.*h.w)),20.8+v*a-4.9*a*a);if(p.z<20.5&&length(p.xy)<12.)p.z=20.5;sz=.4+.7*a;}}
          if(p.z<.4){p.z=.4+.25*sz;}vec4 m=modelViewMatrix*vec4(p*.01,1.);gl_Position=projectionMatrix*m;float d=max(-m.z,.01);gl_PointSize=min(px*sz*.01/d,300.);W=mist;
          A=on*smoothstep(0.,.06,u)*pow(1.-u,mist>.5?1.3:.8)*(mist>.5?(pad>1.5?.40:.28):pad>1.5&&kind<.62?.42:.62)*clamp(px*sz*.01/d*.7,.25,1.);if(A<.004)gl_Position=vec4(2.,2.,2.,1.);float r=h.y*6.28+a*.4;R=vec2(cos(r),sin(r));\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D map;uniform vec3 lit;uniform float fire,k;varying float A,W;varying vec2 R;void main(){\n#include <logdepthbuf_fragment>\n vec2 q=gl_PointCoord-.5;q=vec2(q.x*R.x-q.y*R.y,q.x*R.y+q.y*R.x);float d=dot(q,q);if(d>.25)discard;float a=mix(smoothstep(.25,.02,d)*(.35+texture2D(map,q+.5).a),texture2D(map,q+.5).a,W)*A*k;gl_FragColor=vec4(lit*(.80+.4*(.5-gl_PointCoord.y))+vec3(1.,.5,.2)*fire,min(a,.9));}`}));
    this.o.frustumCulled=false;this.o.renderOrder=2;this.o.visible=false;base.add(this.o)}
}
