// Launch Complexes 39, 34 and 37 on USGS aerial pictures, volumetric smoke and fire, and a physical atmosphere.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
const m=.01, ZMAX=60000;
export const PADS={'39A':[28.6084,-80.6043],'39B':[28.6272,-80.6208],'34':[28.5218,-80.5611],'37B':[28.5319,-80.5657]},KM=110.95,KX=111.32*Math.cos(28.59*Math.PI/180);
export const PADZ={'39A':26,'39B':26,'34':12,'37B':12}; // metres from the ground to the engine bells
const BOX={p39:[28.598,28.639,-80.634,-80.590],p34:[28.512,28.5325,-80.5725,-80.5495],p37:[28.522,28.542,-80.577,-80.5555],mid:[28.49,28.66,-80.72,-80.53],wide:[28.04214,29.12466,-81.19642,-79.96958]};
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};

export class Site{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.36;this.cap=3e5;this.skip=1;this.fn=0;this.ground();this.structures();this.pipeline()}
  async load(tex){await Promise.all(Object.keys(BOX).flatMap(k=>['','_sea'].map(async s=>{const t=await tex('pad_'+k+s+(s?'.png':'.webp'));if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;if(s)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;this.gmat.uniforms[k+s].value=t}})))}
  // which pad is on stage
  use(id){const p=PADS[id];this.pad=id;this.gmat.uniforms.ll0.value.set(p[1],p[0]);this.A39.visible=id[0]==='3'&&id!=='34'&&id!=='37B';this.A34.visible=!this.A39.visible;const v=[(-80.6508-p[1])*KX*1000,(28.5862-p[0])*KM*1000];this.vab.position.set(v[0]*m,v[1]*m,-(v[0]**2+v[1]**2)/2/6371000*m)}
  ground(){
    const L=1800,g=new THREE.PlaneGeometry(2*L,2*L,200,200),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*L*Math.pow(Math.abs(v)/L,2),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710)}
    const W=new THREE.DataTexture(new Uint8Array([90,100,80,255]),1,1);W.needsUpdate=true;const u={ocean:{value:0},sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},time:{value:0},fire:{value:new THREE.Vector4()},day:{value:1},shade:{value:new THREE.Vector4()},ll0:{value:new THREE.Vector2()}};
    let q='',c='';for(const k in BOX){u[k]={value:W};u[k+'_sea']={value:W};const b=BOX[k],f=v=>v.toFixed(6);q+=`uniform sampler2D ${k},${k}_sea;`;
      c=`{vec2 q=vec2((ll.x-(${f(b[2])}))/${f(b[3]-b[2])},(ll.y-(${f(b[0])}))/${f(b[1]-b[0])});vec2 e=min(q,1.-q);float a=smoothstep(${k==='mid'?'.03,.12':k==='wide'?'.02,.14':'.01,.10'},min(e.x,e.y));if(a>0.){c=mix(c,texture2D(${k},q).rgb,a);s=mix(s,texture2D(${k}_sea,q).r,a);}${k==='wide'?'edge=a;':''}}`+c}
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:u,vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+q+`uniform vec3 sun,eye;uniform vec4 fire,shade;uniform float time,day,ocean;uniform vec2 ll0;varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float wave(vec2 p){float s=0.,a=.5;vec2 d=vec2(1.,.25);for(int i=0;i<4;i++){s+=a*vn(p+d*time*.9);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1;vec2 ll=vec2(ll0.x+km.x/${KX.toFixed(5)},ll0.y+km.y/${KM.toFixed(5)});vec3 deep=vec3(.012,.055,.105),c=deep;float s=1.,edge=1.;
        if(ocean<.5){${c} c=mix(c,deep*1.15,.85*s*smoothstep(2.,16.,km.x));}
        vec3 V=eye-P;float D=length(V);V/=D;vec2 M=P.xy*100.;
        float near1=1.-smoothstep(30.,190.,D),near2=1.-smoothstep(6.,45.,D);if(s<.5)c*=1.+(vn(M*1.1)*.6+vn(M*2.9)*.4-.5)*.5*near1+(vn(M*9.)-.5)*.5*near2+(vn(M*.23)-.5)*.2;
        float sh=1.;if(shade.w>0.){vec2 q=P.xy-shade.xy;vec2 a=-sun.xy/max(sun.z,.08);float L=shade.w,u=clamp(dot(q,a)/dot(a,a),shade.z,shade.z+L);float d=length(q-a*u);sh=1.-.55*(1.-smoothstep(.03,.07+.02*u,d))*step(.03,sun.z)*step(shade.z-.01,u);}
        vec3 L=vec3(1.18,1.06,.9)*max(sun.z,0.)*1.75*sh+vec3(.30,.38,.50)*(.25+.75*smoothstep(-.08,.35,sun.z));vec3 o=c*L*day;
        if(s>.02){float e=1.5,k=1./(1.+D*.012);float a=wave(M*.11),b=wave((M+vec2(e,0.))*.11),q=wave((M+vec2(0.,e))*.11);vec3 N=normalize(vec3((a-b)*2.2*k,(a-q)*2.2*k,1.));float F=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.);
          float hz=pow(clamp(1.-abs(V.z),0.,1.),4.);float low=smoothstep(-.1,.4,sun.z);vec3 sk=mix(vec3(.20,.32,.5),mix(vec3(.75,.55,.42),vec3(.62,.72,.82),low),hz)*(.15+.85*low);
          float g=pow(max(dot(reflect(-V,N),sun),0.),90.*k+22.)*smoothstep(-.04,.04,sun.z);vec3 w=c*vec3(.55,.7,.75)*L*(.65+.25*a)*day+sk*F*.8*day+vec3(1.,.9,.72)*g*1.3*day;
          float cap=smoothstep(.63,.74,wave(M*.045+7.))*near1*.22;w+=cap*day*(.3+.7*low);
          float foam=smoothstep(.12,.5,s)*(1.-smoothstep(.5,.95,s))*smoothstep(.45,.7,vn(vec2(M.x*.05-time*.25,M.y*.02)))*(1.-ocean);o=mix(o,mix(w,vec3(1.)*day,foam*.6*step(D,60.)),smoothstep(.35,.65,s));}
        vec3 f=fire.xyz-P;float fd=dot(f,f);o+=(c+.03)*vec3(1.,.58,.26)*fire.w*max(f.z,.02)/sqrt(fd)/(fd+.12);
        float A=(1.-smoothstep(ocean>.5?110.:22.,ocean>.5?176.:58.,length(km)))*(ocean>.5?1.:edge);gl_FragColor=vec4(o,A);if(A<.003)discard;}`});
    const G=new THREE.Mesh(g,this.gmat);G.renderOrder=-2;G.frustumCulled=false;this.base.add(G)}
  structures(){
    const C0=new THREE.Color(),S=this.st=new THREE.Group(),PI=Math.PI;this.base.add(S);this.twr={};this.lamps=[];
    // paint, dust, streaks and rust from the object's own position, so nothing looks like a plain box
    const weather=(mat,k=1,rust=0)=>{mat.onBeforeCompile=h=>{h.vertexShader='varying vec3 wP;varying vec3 wN;\n'+h.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
        wP=(instanceMatrix*vec4(position,1.)).xyz*100.;wN=mat3(instanceMatrix)*normal;
        #else
        wP=(modelMatrix*vec4(position,1.)).xyz*0.+position*100.;wN=normal;
        #endif`);
      h.fragmentShader=`varying vec3 wP;varying vec3 wN;float wh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
        `+h.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        {float a=wn(wP*.35),b=wn(vec3(wP.xy*2.2,wP.z*.22)),c=wn(wP*1.7+9.);float g=(a*.5+b*.35+c*.15-.5)*${k.toFixed(2)};diffuseColor.rgb*=1.+g*.95;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.105,.045)*(.6+b),${rust.toFixed(2)}*smoothstep(.58,.80,a*.55+b*.45));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.05,.045,.04),smoothstep(26.,4.,wP.z)*.35*b);}`)};
      mat.customProgramCacheKey=()=>'w'+k+rust;return mat};
    const set=()=>{const B=[],o={B,bx:(x,y,z,w,d,h,c)=>B.push([[x,y,z+h/2],[w,d,h],null,c]),V:(a,b,w,c)=>B.push([[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[w,w,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])],[b[0]-a[0],b[1]-a[1],b[2]-a[2]],c])};
      o.rail=(p,z,c='#8d9094')=>{for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/2.6));o.V([...a,z+1.1],[...b,z+1.1],.09,c);o.V([...a,z+.55],[...b,z+.55],.06,c);for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;o.V([x,y,z],[x,y,z+1.1],.07,c)}}};
      o.mesh=(par,r=.7,mt=.35,k=1,rust=0,cast=true)=>{const I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),weather(new THREE.MeshStandardMaterial({roughness:r,metalness:mt}),k,rust),B.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),v=new THREE.Vector3(),s=new THREE.Vector3(),p=new THREE.Vector3();
        B.forEach((b,i)=>{b[2]?Q.setFromUnitVectors(Z,v.set(...b[2]).normalize()):Q.identity();M.compose(p.set(...b[0]).multiplyScalar(m),Q,s.set(...b[1]).multiplyScalar(m));I.setMatrixAt(i,M);I.setColorAt(i,C0.set(b[3]))});I.castShadow=cast;I.receiveShadow=true;I.frustumCulled=false;par.add(I);return I};return o};
    const std=(c,r=.9,q=0,k=.8,ru=0)=>weather(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q}),k,ru);
    const add=(par,g,mat,x,y,z,rx=0,ry=0,rz=0)=>{const h=new THREE.Mesh(g,mat);h.position.set(x*m,y*m,z*m);h.rotation.set(rx,ry,rz);h.castShadow=h.receiveShadow=true;par.add(h);return h};
    const pipeM=std('#c9ccce',.35,.7),dkM=std('#4a4d51',.6,.5,1,.3);
    const pipe=(par,pts,r,mat=pipeM,seg=0)=>{const c=seg?new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p).multiplyScalar(m))):(()=>{const P=new THREE.CurvePath();for(let i=0;i<pts.length-1;i++)P.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]).multiplyScalar(m),new THREE.Vector3(...pts[i+1]).multiplyScalar(m)));return P})();const h=new THREE.Mesh(new THREE.TubeGeometry(c,seg||(pts.length-1)*6,r*m,8),mat);h.castShadow=h.receiveShadow=true;par.add(h);return h};
    const conc=(scorch,seed)=>canvasTex(1024,1024,(g,w,h,R)=>{for(let i=0;i<seed;i++)R();g.fillStyle='#a8a49b';g.fillRect(0,0,w,h);for(let i=0;i<9;i++)for(let j=0;j<9;j++){g.fillStyle=`rgba(${R()<.5?'60,56,50':'232,228,216'},${R()*.16})`;g.fillRect(i*w/9,j*h/9,w/9,h/9)}
      for(let i=0;i<2600;i++){g.fillStyle=`rgba(${R()<.6?'70,64,56':'222,218,206'},${R()*.10})`;g.beginPath();g.arc(R()*w,R()*h,R()*22,0,7);g.fill()}g.strokeStyle='#3b373060';g.lineWidth=2.5;for(let i=0;i<=9;i++){g.beginPath();g.moveTo(i*w/9,0);g.lineTo(i*w/9,h);g.moveTo(0,i*h/9);g.lineTo(w,i*h/9);g.stroke()}
      g.strokeStyle='#2d2a2650';g.lineWidth=1;for(let i=0;i<40;i++){let x=R()*w,y=R()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(R()-.5)*60;y+=(R()-.5)*60;g.lineTo(x,y)}g.stroke()}
      for(let i=0;i<30;i++){g.strokeStyle=`rgba(38,34,30,${R()*.14})`;g.lineWidth=5+R()*7;g.beginPath();let y=R()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+(R()-.5)*300,w*.6,y+(R()-.5)*300,w,y+(R()-.5)*300);g.stroke()}
      if(scorch){const k=g.createRadialGradient(w*.57,h*.5,20,w*.57,h*.5,w*.42);k.addColorStop(0,'#1c1815e8');k.addColorStop(.35,'#2a2520a0');k.addColorStop(1,'#2a252000');g.fillStyle=k;g.fillRect(0,0,w,h);for(let i=0;i<220;i++){const a=R()*7,l=w*(.12+R()*.4);g.strokeStyle=`rgba(${R()<.6?'24,20,17':'214,206,192'},${R()*.16})`;g.lineWidth=2+R()*9;g.beginPath();g.moveTo(w*.57+Math.cos(a)*30,h*.5+Math.sin(a)*30);g.lineTo(w*.57+Math.cos(a)*l,h*.5+Math.sin(a)*l);g.stroke()}}});
    const slab=(map,x,y,w,d,z=.35)=>{const h=add(S,new THREE.BoxGeometry(w*m,d*m,z*2*m),new THREE.MeshStandardMaterial({map,roughness:.95}),x,y,0);h.castShadow=false;return h};
    const lampM=this.lampM=new THREE.MeshBasicMaterial({color:'#fff'}),lampG=new THREE.BoxGeometry(1.1*m,1.1*m,.7*m),lp=[],lamp=(par,x,y,z)=>{const h=new THREE.Mesh(lampG,lampM);h.position.set(x*m,y*m,z*m);par.add(h)};
    // --- Launch Complex 39: concrete hardstand split by the flame trench, mobile launcher, umbilical tower with nine arms
    const A39=this.A39=new THREE.Group(),A34=this.A34=new THREE.Group(),V=this.vab=new THREE.Group();S.add(A39,A34,V);this.arms=[];
    const red='#a5301f',red2='#8c2a1c',dk='#2b2d30',lt='#8b8f93',gy='#6d7074',cm=new THREE.MeshStandardMaterial({map:conc(0,5),roughness:.95});cm.map.repeat.set(.03/m,.03/m);
    const prism=(pts,y0,y1,mat,par)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*m,p[1]*m))),q=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*m,bevelEnabled:false});q.rotateX(PI/2);const h=new THREE.Mesh(q,mat);h.position.y=y1*m;h.castShadow=h.receiveShadow=true;par.add(h);return h};
    const truss=(o,cx,cy,w0,w1,z0,z1,n,c1,c2,floors=true)=>{const cn=[[-1,-1],[1,-1],[1,1],[-1,1]],dz=(z1-z0)/n,W=z=>w0+(w1-w0)*Math.min(1,(z-z0)/(z1-z0)*1.0);for(let i=0;i<n;i++){const a=z0+i*dz,b=a+dz,wa=W(a),wb=W(b);cn.forEach((q,k)=>{const r=cn[(k+1)%4],A=[cx+q[0]*wa,cy+q[1]*wa,a],B=[cx+q[0]*wb,cy+q[1]*wb,b],C=[cx+r[0]*wa,cy+r[1]*wa,a],D=[cx+r[0]*wb,cy+r[1]*wb,b];o.V(A,B,.62,c1);o.V(B,D,.5,c1);const M=[(B[0]+D[0])/2,(B[1]+D[1])/2,b];o.V(A,M,.34,c2);o.V(C,M,.34,c2)});if(floors){o.bx(cx,cy,b-.1,wb*2+1.6,wb*2+1.6,.26,'#5b2a20');o.rail([[cx-wb-.8,cy-wb-.8],[cx+wb+.8,cy-wb-.8],[cx+wb+.8,cy+wb+.8],[cx-wb-.8,cy+wb+.8],[cx-wb-.8,cy-wb-.8]],b+.16,'#9c4a38')}}};
    {const o=set(),{bx,V:L,rail}=o,H=12,Z=26;
      for(const e of[-1,1])prism(e>0?[[9,0],[9,H],[60,H],[84,0]]:[[-9,0],[-84,0],[-60,H],[-9,H]],-78,78,cm,A39);
      bx(0,0,.1,17.9,156,.3,'#4a3f36');for(const e of[-1,1])for(let k=0;k<8;k++){const f=u=>[e*(1+22*u),11*Math.pow(1-u,1.6)],p=f(k/8),q=f((k+1)/8);o.B.push([[0,(p[0]+q[0])/2,(p[1]+q[1])/2+.3],[17.4,Math.hypot(q[0]-p[0],q[1]-p[1])*1.03,.6],[0,(p[1]-q[1])*e,Math.abs(q[0]-p[0])],k%2?'#5b5048':'#675b51'])}
      // crawlerway ramp to the south
      {const s=new THREE.Shape([[-78,H],[-210,0],[-78,0]].map(p=>new THREE.Vector2(p[0]*m,p[1]*m))),q=new THREE.ExtrudeGeometry(s,{depth:44*m,bevelEnabled:false});q.rotateX(PI/2);q.rotateZ(PI/2);const h=new THREE.Mesh(q,cm);h.position.x=-22*m;h.receiveShadow=true;A39.add(h)}
      // mobile launcher: platform with a square opening under the engines, on six pedestals
      const P0=18.7,P1=Z-.2,sh=new THREE.Shape([[-20.5,-15],[20.5,-15],[20.5,34],[-20.5,34]].map(q=>new THREE.Vector2(q[0]*m,q[1]*m)));sh.holes.push(new THREE.Path([[-6.9,-6.9],[-6.9,6.9],[6.9,6.9],[6.9,-6.9]].map(q=>new THREE.Vector2(q[0]*m,q[1]*m))));add(A39,new THREE.ExtrudeGeometry(sh,{depth:(P1-P0)*m,bevelEnabled:false}),std('#84888b',.6,.4,1,.35),0,0,P0);
      for(const x of[-16,16])for(const y of[-11,9,29])bx(x,y,H,3.4,3.4,P0-H,'#77716a');for(let i=0;i<9;i++)for(const e of[-1,1])bx(e*20.8,-12+i*5.4,P0+.8,.5,.6,P1-P0-1.4,'#5f6366');rail([[-20,-14.6],[20,-14.6],[20,33.6],[-20,33.6],[-20,-14.6]],P1,'#a9a08a');
      for(const[x,y]of[[-7.4,0],[7.4,0],[0,-7.4],[0,7.4]])bx(x,y,P1,2.6,2.6,2.1,'#55585c');for(const[x,y]of[[-8,-8],[8,-8],[8,8],[-8,8]]){L([x,y,P1],[x*.86,y*.86,P1+9],.8,red2)}
      // tower: 18 levels, lift shaft, hammerhead crane
      const ty=29,T0=P1,T1=P1+116;truss(o,0,ty,9.1,6.1,T0,T0+18,3,red,red2);truss(o,0,ty,6.1,6.1,T0+18,T1,16,red,red2);bx(1.4,ty+1,T0,3,3,114,'#7a4a3e');bx(-2.6,ty+1.6,T0,1.1,2.2,114,'#54575a');for(const q of[-3.9,-3.3,3.4,4])L([q,ty-6.5,T0+4],[q,ty-6.5,T1-4],.3,q<0?'#c6c4bc':'#8a8d90');
      for(let i=0;i<16;i++){const z=T0+18+i*6.1;L([2.6,ty-4.6,z],[-3.4,ty-4.6,z+6.1],.7,'#6f4338')}
      bx(0,ty-4,T1+3,4.4,30,2.6,red);bx(0,ty+8,T1+1.4,6,8,3.6,red2);truss(o,0,ty,3,2.4,T1,T1+3,1,red,red2,false);L([0,ty,T1+5],[0,ty,T1+16],.25,lt);for(const e of[-1,1])L([e*1.8,ty-18,T1+5.6],[e*1.8,ty,T1+9],.3,red2);L([0,ty,T1+9],[0,ty,T1+5],.8,red2);
      for(let i=0;i<7;i++)for(const e of[-1,1])lamp(A39,e*6.8,ty-6.6,T0+20+i*15);
      // storage spheres, water tower, perimeter lights, camera mounds
      for(const[x,y,r]of[[-265,330,10.5],[285,330,12.8]]){add(A39,new THREE.SphereGeometry(r*m,40,24),std('#e9e7e0',.4,.2,.4,.12),x,y,r+4);for(let i=0;i<10;i++){const a=i*PI/5;L([x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9,0],[x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9,r+3],.55,'#cfccc3')}pipe(A39,[[x*.94,y*.94,3],[x*.2,y*.24+20,3],[x*.08,60,14]],.35)}
      for(const[x,y]of[[-150,60],[-150,-90],[150,60],[150,-90],[-70,-170],[70,-170]]){L([x,y,0],[x,y,38],.8,'#8a8478');bx(x,y,36,7,1,3,'#55585b');for(const q of[-2.4,0,2.4])lamp(A39,x+q,y-.8,38)}
      for(const[x,y,w,d,h]of[[-120,40,26,14,6],[112,-30,18,12,5],[-132,-60,16,22,5],[118,60,14,26,6]]){bx(x,y,0,w,d,h,'#b9b4a6');bx(x,y,h,w+.8,d+.8,.35,'#75716a')}
      o.mesh(A39,.7,.3,1,.3);
      // swing arms: each turns on its hinge at the tower
      const lv=[[23,2.2,1],[40,2.4,1],[46.5,2.2,0],[57,2.6,0],[66.5,2.4,0],[73.5,2.6,0],[85.5,2.6,0],[95.5,2.2,0],[100.2,2.6,2]];lv.forEach(([z,h,early],i)=>{const G=new THREE.Group(),a=set(),Lg=z>90?18.6:z>70?17.6:15.8,w=1.35;G.position.set(5.6*m,(ty-6.3)*m,(P1+z)*m);for(const x of[-w,w])for(const q of[0,h]){a.V([x-5.6,0,q],[x*.8-5.6,-Lg,q*.9],.34,red)}for(let k=0;k<7;k++){const y0=-Lg*k/7,y1=-Lg*(k+1)/7;for(const x of[-w,w])a.V([x-5.6,y0,k%2?0:h],[x-5.6,y1,k%2?h:0],.2,red2);a.V([-w-5.6,y1,0],[w-5.6,y1,0],.2,red2);a.V([-w-5.6,y1,h],[w-5.6,y1,h],.2,red2)}a.bx(-5.6,-Lg/2,-.1,2.1,Lg,.16,'#6b2c20');a.V([0,0,-1],[0,0,h+1],.7,red2);if(early===2){a.bx(-5.6,-Lg+.6,-.2,3.6,3.4,3.4,'#e8e6df')}else for(let k=0;k<3;k++)a.V([-6.4+k*.8,0,h+.4],[-6.4+k*.8,-Lg+.4,h*.7],.26,k%2?'#c9c7c0':'#54585c');a.mesh(G,.65,.35,1,.3);A39.add(G);this.arms.push({G,early,i})})}
    // --- Launch Complexes 34 and 37: raised pedestal, umbilical tower, service structure rolled back
    {const o=set(),{bx,V:L,rail}=o;const sh=new THREE.Shape([[-6.5,-6.5],[6.5,-6.5],[6.5,6.5],[-6.5,6.5]].map(q=>new THREE.Vector2(q[0]*m,q[1]*m)));sh.holes.push(new THREE.Path().absarc(0,0,4.9*m,0,7,true));add(A34,new THREE.ExtrudeGeometry(sh,{depth:2.4*m,bevelEnabled:false,curveSegments:40}),cm,0,0,8.6);for(const e of[-1,1])for(const f of[-1,1])bx(e*5.6,f*5.6,0,2,2,8.8,'#a19a8c');for(let i=0;i<8;i++){const a=i*PI/4+.2;bx(Math.cos(a)*5.3,Math.sin(a)*5.3,11,.9,.9,1.6,'#55585c')}
      for(let k=0;k<7;k++)for(const e of[-1,1]){const f=u=>[e*(.4+13*u),7*Math.pow(1-u,1.6)],p=f(k/7),q=f((k+1)/7);o.B.push([[(p[0]+q[0])/2,0,(p[1]+q[1])/2+.2],[9,Math.hypot(q[0]-p[0],q[1]-p[1])*1.03,.5],[(p[1]-q[1])*e,0,Math.abs(q[0]-p[0])],'#5b5048'])}
      const ty=14;truss(o,0,ty,4.6,3,0,16,2,red,red2);truss(o,0,ty,3,3,16,76,10,red,red2);bx(.6,ty+.6,0,1.8,1.8,74,'#7a4a3e');for(const[z,l]of[[26,8.5],[36,8.8],[53,9],[64,9.2]]){for(const x of[-.9,.9])for(const q of[0,1.8])L([x,ty-3,z+q],[x,ty-3-l+.6,z+q],.24,red);for(let k=0;k<4;k++)L([-.9,ty-3-k*l/4,z],[.9,ty-3-(k+1)*l/4,z+1.8],.16,red2)}L([0,ty,76],[0,ty,86],.25,lt);
      const sx=-150,sy=-52;for(const e of[-1,1]){truss(o,sx+e*15,sy,4.2,4.2,0,66,8,red,red2)}truss(o,sx,sy,18,14,66,92,3,red,red2);bx(sx,sy,92,8,18,3,red2);for(const e of[-16,16])bx(-80,sy+e*.4,0,180,1.2,.4,'#6d6a64');
      for(const[x,y,w,d,h]of[[-70,50,22,14,6],[80,-50,18,12,5]]){bx(x,y,0,w,d,h,'#b9b4a6')}add(A34,new THREE.SphereGeometry(7*m,32,20),std('#e9e7e0',.4,.2,.4,.12),110,90,10);add(A34,new THREE.SphereGeometry(6*m,32,20),std('#e9e7e0',.4,.2,.4,.12),-60,120,9);const dome=add(A34,new THREE.SphereGeometry(18*m,40,14,0,7,0,PI/2),std('#cfcabd',.9,0,.8),-290,-110,-3,PI/2);dome.scale.y=.55;
      for(const[x,y]of[[-60,-70],[70,60],[60,-80]]){L([x,y,0],[x,y,30],.6,'#8a8478');for(const q of[-1.5,0,1.5])lamp(A34,x+q,y,30)}o.mesh(A34,.7,.3,1,.3)}
    // the assembly building and the launch control centre, five and a half kilometres from pad A
    {const o=set(),{bx}=o;bx(0,0,0,158,158,160,'#d9d8d2');bx(0,-115,0,134,84,64,'#d2d1cb');for(let i=0;i<2;i++){for(const e of[-1,1]){bx(e*79.4,-38+i*76,0,.6,22,139,'#6f7276');bx(e*79.6,-38+i*76,0,.5,46,34,'#63666a')}}for(const e of[-1,1]){bx(e*79.6,0,0,.4,8,158,'#4d5054')}bx(0,0,160,130,130,3,'#a7a69f');bx(112,-116,0,30,116,23,'#e0ded6');bx(97.6,-116,12,1,104,7,'#29323a');for(const[x,y]of[[-190,20],[-190,70],[-190,120]]){}const G=o.mesh(V,.8,.1,.5,.05,false);G.receiveShadow=false}
  }
  // t: seconds from liftoff. Two arms leave early, the cabin arm minutes before, the rest at first motion
  swing(t){for(const a of this.arms){const k=a.early===2?1:a.early===1?sm(-22,-14,t):sm(-.2,4.6,t);a.G.rotation.z=k*(a.early===2?2.75:1.9)}}
  pipeline(){
    const N=64,d=new Uint8Array(N**3*4),R=rnd(77),cells=[4,8,16].map(n=>{const a=new Float32Array(n**3*3);for(let i=0;i<a.length;i++)a[i]=R();return[n,a]});
    const wor=(x,y,z,[n,a])=>{x*=n;y*=n;z*=n;const X=x|0,Y=y|0,Z=z|0;let b=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const u=(X+i+n)%n,v=(Y+j+n)%n,w=(Z+k+n)%n,q=(u+n*(v+n*w))*3,dx=X+i+a[q]-x,dy=Y+j+a[q+1]-y,dz=Z+k+a[q+2]-z,e=dx*dx+dy*dy+dz*dz;if(e<b)b=e}return 1-Math.min(1,Math.sqrt(b))};
    let i=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N,v=(y+.5)/N,w=(z+.5)/N;for(const c of cells)d[i++]=wor(u,v,w,c)*255;d[i++]=255}
    const n3=new THREE.Data3DTexture(d,N,N,N);n3.minFilter=n3.magFilter=THREE.LinearFilter;n3.wrapS=n3.wrapT=n3.wrapR=THREE.RepeatWrapping;n3.unpackAlignment=1;n3.needsUpdate=true;
    this.A=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});this.A.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
    this.B=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
    const tr=this.trail=new THREE.DataTexture(new Float32Array(512*4),512,1,THREE.RGBAFormat,THREE.FloatType);
    const U=this.u={col:{value:this.A.texture},dep:{value:this.A.depthTexture},smk:{value:this.B.texture},n3:{value:n3},tr:{value:tr},iP:{value:new THREE.Matrix4()},iV:{value:new THREE.Matrix3()},toL:{value:new THREE.Matrix3()},far:{value:1},fwd:{value:new THREE.Vector3()},
      eye:{value:new THREE.Vector3()},sunL:{value:new THREE.Vector3()},t:{value:0},noz:{value:new THREE.Vector3()},cosS:{value:1},on:{value:0},up:{value:new THREE.Vector3()},sun:{value:new THREE.Vector3()},h0:{value:0},air:{value:1},day:{value:1},ov:{value:0},px:{value:new THREE.Vector2()},tc:{value:150},col1:{value:1},cl:{value:new THREE.Vector4()},cr:{value:new THREE.Vector4(1,1,0,0)},cc:{value:new THREE.Vector3(.9,.9,.9)},zt:{value:0},seaL:{value:0},wing:{value:0},fl:{value:[0,1,2].map(()=>new THREE.Vector4())},blm:{value:null},hz:{value:new THREE.Vector4()},hz2:{value:new THREE.Vector4()},dirB:{value:new THREE.Vector2()},src:{value:null},asp:{value:1},cs:{value:1},mx:{value:140}};
    const VS=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
    const COM=`precision highp float;precision highp sampler3D;varying vec2 uv0;uniform sampler2D dep;uniform mat4 iP;uniform mat3 iV;uniform float far;uniform vec3 fwd;
      vec3 ray(){vec4 q=iP*vec4(uv0*2.-1.,0.,1.);return normalize(iV*(q.xyz/q.w));}
      float dist(vec3 d){float z=texture2D(dep,uv0).r;if(z>.99999)return 1e12;return(exp2(z*log2(far+1.))-1.)/max(1e-4,dot(d,fwd));}`;
    const SM=COM+`uniform sampler3D n3;uniform highp sampler2D tr;uniform mat3 toL;uniform vec3 eye,sunL,noz,cc;uniform vec4 cl,cr;uniform float t,cosS,day,tc,col1,zt;uniform vec4 fl[3];uniform float wing,cs,mx;
      vec4 T(float z){float u=sqrt(clamp(z/${ZMAX}.,0.,1.))*511.;int i=int(min(u,510.));return mix(texelFetch(tr,ivec2(i,0),0),texelFetch(tr,ivec2(i+1,0),0),u-float(i));}
      float gapD;float back; // metres behind the nozzles, 1e3 for the ground cloud
      vec4 field(vec3 p,out float rad){ // xyz: noise coordinates, w: signed distance to the surface
        float d=1e9;vec3 n=vec3(0.);rad=1.;back=0.;gapD=1e9;
        if(col1>0.){float z=max(p.z,0.);vec4 c=T(min(z,noz.z));float age=max(t-c.z,0.),wide=1.+z/9000.;vec2 w=vec2(-.8,.5)*age*min(z*.004,2.5);
          float s=max(noz.z-p.z,0.)/cosS;float R=4.2+min(.10*s,10.)*wide+(2.9*sqrt(max(age-.5,0.))+.22*age)*wide;vec2 q=p.xy-c.xy-w;float r=length(q)*cosS;d=r-R;
          if(p.z>noz.z)d=max(d,length(p-noz)-4.);back=s;rad=R;n=vec3(q/R*.42,c.w*.42+t*.02);gapD=d-rad*.5;}
        if(cr.z>0.){vec3 g=p-cl.xyz;float dg,rg;vec3 k;
          if(cr.w<.5){vec2 e=vec2(cr.x*1.15,cr.x*.9);float l=length(g.xy/e),a=atan(g.y,g.x);float wg=abs(cos(a-wing));l*=1.18-.30*wg*wg+.10*sin(a*3.+1.7)+.07*sin(a*7.);float top=max(4.,cr.y*max(.3,(1.08-.62*l*l)*(.72+.42*wg*smoothstep(.1,.5,l))));dg=(length(vec3(g.xy/e,g.z/top))-1.)*min(top,cr.x)*.62;rg=min(cr.y*.75,cr.x*.5);k=vec3(g.xy,g.z*.92)/(cr.x*.40+30.)+vec3(0.,0.,-cl.w*.022+l*.25);}
          else{vec3 u=g/max(length(g),1.);dg=length(g)-cr.x*(1.+.06*sin(u.x*2.7+u.y*1.9+u.z*2.3+1.+cr.y)+.06*sin(u.y*4.3-u.z*3.7+u.x*1.7+2.-cr.y*1.7)+.06*sin(u.z*7.3+u.x*5.9-u.y*4.1));rg=cr.x*.75;k=g/(cr.x*1.5)+vec3(cr.y*.37,cr.y*.71,cr.y*.53-cl.w*.03);}
          gapD=min(gapD,dg-rg*.5);if(dg/rg<d/rad){d=dg;rad=rg;n=k;back=1e3;}}
        return vec4(n,d);}
      float dens(vec4 f,float rad,bool fine){float L=rad*.62;float e=-f.w/L;if(e<-.75)return 0.;vec3 q=f.xyz;vec4 a=texture(n3,q);float n=a.r*.6+a.g*.28+a.b*.12;if(fine){vec4 b=texture(n3,q*3.7+.3);n=n*.8+(b.r*.5+b.g*.3+b.b*.2)*.2;}return smoothstep(0.,.13,min(e,.9)+(n-.62)*2.1);}
      void main(){vec3 dw=ray(),d=toL*dw;float tm=dist(dw)*100.;tm=min(tm,1.5e5);if(d.z<-1e-5)tm=min(tm,max(eye.z,0.)/-d.z);
        float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float x=0.,A=1.;vec3 C=vec3(0.);float old=exp(-max(t-tc,0.)/50.);
        vec3 sc=mix(vec3(1.,.72,.45),vec3(1.,.93,.84),clamp(sunL.z*2.6+eye.z/2e4,0.,1.))*2.5*day;float mu=dot(d,sunL),ph=.55+.75*pow(max(mu,0.),6.)+.25*mu*mu;
        for(int i=0;i<140;i++){vec3 p=eye+d*x;if(float(i)>=mx||x>tm||A<.012||p.z>zt&&d.z>=0.)break;float rad;vec4 f=field(p,rad);float gap=gapD;
          if(gap>0.){x+=max(gap*.72,(.8+x*.014)*cs)+(i==0?h*2.:0.);continue;}
          float st=clamp(rad*.13,.7,back>=900.?9.:60.)*(.75+.5*h)*(1.+x*.0006)*cs*(back>=900.&&cr.w>1.02?.5:1.);float bk=back,D=dens(f,rad,x<rad*60.);
          if(D>.004){float age=clamp(rad/26.,.2,8.);bool gc=bk>=900.;float k=D*min(.34,2.6/rad+.02)*(gc?cr.z:old*col1*smoothstep(70.,300.,bk)*exp(-p.z/14000.));
            float sh=0.,ls=rad*.22;for(int j=1;j<5;j++){float r2;vec4 g=field(p+sunL*ls,r2);sh+=dens(g,r2,false)*ls*.6;ls*=1.9;}
            float bz=min(.34,2.6/rad+.02);float lit=exp(-sh*bz*.75)*.86+exp(-sh*bz*.12)*.14;
            float w0=max(cr.w-1.,0.);vec4 hn=gc&&w0>0.?texture(n3,f.xyz*1.7+.37):vec4(0.);float hot=gc?clamp(w0*(.5+.7*smoothstep(0.,.6,-f.w/rad))*1.5-(hn.r*.9+hn.g*.55)*(1.25-.45*w0)+.12*w0,0.,1.25):exp(-bk/75.)*smoothstep(.0,.55,-f.w/rad+.32)*step(t,tc);vec3 q=p-noz;float gl=exp(-length(q)/85.);
            vec3 alb=(gc?cc*(1.-.8*smoothstep(0.,.7,w0)):vec3(.9,.88,.86))*(1.-.35*smoothstep(0.,.5,-f.w/rad));
            vec3 e=alb*(sc*lit*ph*(gc?.45:.5)+vec3(.30,.37,.48)*day*(gc?.46:.8)*(.45+.55*clamp(p.z/60.,0.,1.)))+alb*vec3(1.,.50,.17)*gl*.9*step(t,tc)*step(.001,col1)*(gc?0.:1.)+(gc?mix(vec3(1.,.17,.02),mix(vec3(1.,.42,.10),vec3(1.,.80,.46),smoothstep(.55,1.15,hot)),smoothstep(.05,.6,hot))*hot*hot*1.9:mix(vec3(1.,.42,.10),vec3(1.,.86,.60),hot)*hot*2.6);
            if(fl[0].w>0.){vec3 F=vec3(0.);float g0=0.;for(int j=0;j<3;j++){vec3 q=fl[j].xyz-p;float l=length(q);g0+=fl[j].w*(exp(-l/36.)*3.0+exp(-l/80.)*.34);}
              if(g0>.02){float r2;vec3 q=fl[0].xyz-p;vec4 g=field(p+normalize(q)*min(length(q)*.5,rad*.16+4.),r2);float s2=dens(g,r2,false);g0*=mix(1.25,.30,s2)*(gc?1.:.6);
                F=g0*mix(vec3(1.,.40,.13),vec3(1.,.74,.36),smoothstep(.1,1.6,g0));e+=F*1.5;}}
            float a=1.-exp(-k*st*(1.+hot*2.));C+=A*a*e;A*=1.-a;}
          x+=st;}
        gl_FragColor=vec4(C,A);}`;
    const FX=COM+`uniform sampler2D blm;uniform vec4 hz,hz2;uniform float asp,t;uniform sampler2D col,smk;uniform vec3 up,sun;uniform float h0,air,day,on,ov;uniform vec2 px;const float R=6371.0088,H=95.;const vec3 bR=vec3(5.8e-3,13.5e-3,33.1e-3);const float bM=5.2e-3;
      float km(float c){return 1./(max(c,0.)+.025*exp(-11.*max(c,0.)));}
      float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
      void main(){vec3 d=ray();vec2 uv1=uv0;
        if(hz2.x>0.){vec2 k=vec2(asp,1.),a=hz.xy*k,b=hz.zw*k,p=uv0*k,ab=b-a;float u0=dot(p-a,ab)/max(dot(ab,ab),1e-6),u=clamp(u0,0.,1.),q=length(p-a-ab*u)/hz2.y;float w=exp(-q*q)*hz2.x*smoothstep(.04,.22,u0);if(w>.01){vec2 z=p/hz2.y;uv1+=w*hz2.y*.16*(vec2(hn(z*3.+vec2(0.,t*9.)),hn(z*3.+vec2(7.,t*9.)))-.5)/k;}}
        vec3 c=texture2D(col,uv1).rgb;float s1=dist(d)*.1;
        if(air>.001){float r0=R+h0,mu=dot(d,up),e=h0*(2.*R+h0),b=r0*mu,g=e-H*(2.*R+H),q=b*b-g;
          if(q>0.){q=sqrt(q);float a=max(0.,-b-q),z=min(-b+q,s1);float qg=b*b-e;if(s1>1e9&&qg>0.&&b<0.&&h0>0.)z=min(z,-b-sqrt(qg));
            if(z>a){vec3 S=vec3(0.),Mi=vec3(0.),od=vec3(0.);float L=z-a,p=a;for(int i=1;i<=18;i++){float f=float(i)/18.;float n=a+L*f*f;float ds=n-p,s=.5*(n+p);p=n;float x=e+2.*r0*mu*s+s*s;float r=sqrt(R*R+x);float h=max(0.,x/(r+R));vec3 u=(up*r0+d*s)/r;float cs=dot(u,sun);
                float dr=exp(-h/8.)*ds,dm=exp(-h/1.2)*ds;od+=.5*(bR*dr+bM*1.1*dm);float k=km(cs);vec3 T=exp(-vec3(.65e-3,1.88e-3,.085e-3)*8.*min(k,38.)-od-(bR*8.*exp(-h/8.)+bM*1.2*exp(-h/1.2))*k)*smoothstep(-.12,.02,cs);S+=T*dr;Mi+=T*dm;od+=.5*(bR*dr+bM*1.1*dm);}
              float m=dot(d,sun);vec3 I=13.*(S*bR*.0597*(1.+m*m)+Mi*bM*.0796*.4224*(1.+m*m)/pow(1.5776-1.52*m,1.5));I+=S*bR*.55; // last term: light scattered more than once
              c=mix(c,c*exp(-od)+I,air);if(s1>1e9){float g2=smoothstep(.99988,.99996,m);c+=air*exp(-od)*vec3(1.,.95,.85)*g2*14.*(1.-ov*step(h0,7.));}}}
          if(ov>0.){float a=1.-smoothstep(5.,8.,h0),b=dot(d,up),f=s1>1e9?1.:1.-exp(-s1/(h0<.6?16.:5.));f*=mix(1.,smoothstep(.0,.03,-b)+step(0.,b),0.);vec3 G=vec3(.50,.53,.56)*day*(.75+.35*smoothstep(-.1,.8,b));c=mix(c,G,ov*a*f);if(b<0.)c=mix(c,vec3(.80,.84,.90)*day,ov*(1.-a)*.85*(1.-exp(-s1/14.))*smoothstep(0.,.02,-b));}}
        if(on>.5){vec4 s=texture2D(smk,uv0);vec2 o=px*.7;s=s*.4+.15*(texture2D(smk,uv0+vec2(o.x,o.y))+texture2D(smk,uv0+vec2(-o.x,o.y))+texture2D(smk,uv0+vec2(o.x,-o.y))+texture2D(smk,uv0-o));c=c*s.a+s.rgb;}
        c+=texture2D(blm,uv0).rgb;
        vec3 k=max(c-.55,0.);c=min(c,vec3(.55))+.45*(1.-exp(-k/.62));c=mix(c,vec3(1.),smoothstep(3.,14.,dot(max(k,0.),vec3(.33)))*.35);
        gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c)),1.);}`;
    const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));tri.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
    const q=f=>{const s=new THREE.Scene(),h=new THREE.Mesh(tri,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:U,depthTest:false,depthWrite:false,toneMapped:false}));h.frustumCulled=false;s.add(h);return s};
    const HB=`precision highp float;varying vec2 uv0;uniform sampler2D src,smk;uniform vec2 dirB;uniform float on;`;
    this.sBr=q(HB.replace('src,','col,')+`void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*dirB;vec3 a=min(texture2D(col,uv0+o).rgb,vec3(12.));if(on>.5){vec4 s=texture2D(smk,uv0+o);a=a*s.a+s.rgb;}c+=a*.25;}if(!(c.r+c.g+c.b<1e4))c=vec3(0.);float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c*max(m-1.35,0.)/max(m,1e-3),vec3(5.)),1.);}`);
    this.sBl=q(HB+`void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/22.);c+=texture2D(src,uv0+dirB*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`);
    this.sMx=q(HB+`void main(){gl_FragColor=vec4(texture2D(src,uv0).rgb*.16+texture2D(smk,uv0).rgb*.13,1.);}`);
    const T=()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});this.P=[T(),T(),T(),T(),T()];this.sSm=q(SM);this.sFx=q(FX);this.ortho=new THREE.Camera()}
  // fn(t) -> [east, north, up] km of the nozzles during ascent, te: time the launch track ends
  setTrail(fn,te){const a=this.trail.image.data,ts=[];let z=0;for(let t=0;t<=te;t+=.5){const p=fn(t);ts.push([p[2]*1000,p[0]*1000,p[1]*1000,t]);if(p[2]>60)break}this.u.tc.value=ts[ts.length-1][3];let j=0,ze=0,pz=0;for(let i=0;i<512;i++){z=(i/511)**2*ZMAX;while(j<ts.length-2&&ts[j+1][0]<z)j++;const A=ts[j],B=ts[j+1],k=Math.min(1.5,Math.max(0,(z-A[0])/(B[0]-A[0]||1)));ze+=(z-pz)/(24*(1+z/6000));pz=z;a.set([A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+(B[3]-A[3])*k,ze],i*4)}this.trail.needsUpdate=true}
  // smoke is the expensive part: it is drawn on a small buffer with a fixed ceiling of pixels, whatever the window size
  size(w,h){this.A.setSize(w,h);const k=Math.min(this.vol,Math.sqrt(this.cap/(w*h)));this.B.setSize(Math.max(2,w*k|0),Math.max(2,h*k|0));this.u.px.value.set(1/(w*k),1/(h*k));this.u.asp.value=w/h;this.P.forEach((p,i)=>{const s=i<2||i===4?4:16;p.setSize(Math.max(2,w/s|0),Math.max(2,h/s|0))})}
  // build the heavy shaders and draw them once while loading, so that nothing has to be built at the moment of liftoff
  async warm(){const{gl,scene,cam,ortho,u}=this,job=[],c=(s,k,to)=>{gl.setRenderTarget(to);job.push(gl.compileAsync(s,k))};c(scene,cam,this.A);c(this.sSm,ortho,this.B);for(const s of[this.sBr,this.sBl,this.sMx])c(s,ortho,this.P[0]);c(this.sFx,ortho,null);gl.setRenderTarget(null);await Promise.all(job);
    const w=this.B.width,h=this.B.height;this.B.setSize(8,8);gl.setRenderTarget(this.B);gl.render(this.sSm,ortho);gl.readRenderTargetPixels(this.B,0,0,1,1,new Uint16Array(4));gl.setRenderTarget(null);this.B.setSize(w,h)}
  glare(){const{gl,u,P,ortho}=this,pass=(s,to)=>{gl.setRenderTarget(to);gl.render(s,ortho)},d=u.dirB.value,B=u.smk.value;d.set(2/P[0].width,2/P[0].height).multiplyScalar(.5);pass(this.sBr,P[0]);
    u.src.value=P[0].texture;d.set(1/P[0].width,0);pass(this.sBl,P[1]);u.src.value=P[1].texture;d.set(0,1/P[0].height);pass(this.sBl,P[0]);u.src.value=P[0].texture;d.set(1/P[2].width,0);pass(this.sBl,P[2]);u.src.value=P[2].texture;d.set(0,1/P[2].height);pass(this.sBl,P[3]);
    u.src.value=P[0].texture;u.smk.value=P[3].texture;pass(this.sMx,P[4]);u.smk.value=B;u.src.value=null;u.blm.value=P[4].texture}
  render(o){ // o: {t, up, sun (world), h0 km, air, day, column, cloud, eyeL (m), noz (m), slope, basis:[e,n,u]}
    const{gl,u,cam}=this,c=o.cloud,on=o.column>0||c;u.t.value=o.t;u.h0.value=o.h0;u.air.value=o.air;u.day.value=o.day;u.ov.value=o.ov||0;u.on.value=on?1:0;(o.fire||[]).forEach((f,i)=>u.fl.value[i].set(...f));if(!o.fire)u.fl.value[0].w=0;u.wing.value=o.wing||0;if(o.haze){u.hz.value.set(...o.haze.slice(0,4));u.hz2.value.set(o.haze[4],o.haze[5],0,0)}else u.hz2.value.x=0;u.up.value.set(...o.up);u.sun.value.set(...o.sun);u.far.value=cam.far;u.col1.value=o.column;
    if(c){u.cl.value.set(...c.p,c.age);u.cr.value.set(c.R,c.H,c.k,c.air?1+c.hot:0);u.cc.value.set(...c.col)}else u.cr.value.z=0;u.zt.value=Math.max(o.column?o.noz[2]+60:0,c?c.p[2]+(c.air?c.R:c.H)*1.5+20:0);
    u.iP.value.copy(cam.projectionMatrixInverse);u.iV.value.setFromMatrix4(cam.matrixWorld);cam.getWorldDirection(u.fwd.value);
    const[e,n,z]=o.basis;u.toL.value.set(...e,...n,...z);u.eye.value.set(...o.eyeL);u.noz.value.set(...o.noz);u.cosS.value=o.slope;u.sunL.value.set(...o.sun).applyMatrix3(u.toL.value);
    gl.setRenderTarget(this.A);gl.render(this.scene,cam);if(on&&this.fn++%this.skip===0){gl.setRenderTarget(this.B);gl.render(this.sSm,this.ortho)}if(!on)this.fn=0;this.glare();gl.setRenderTarget(null);gl.render(this.sFx,this.ortho)}
}
