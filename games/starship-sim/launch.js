// The launch site and the sky: Starbase rebuilt on USGS and Sentinel-2 imagery, volumetric steam and fire, and a physical atmosphere.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
const m=.01, ZMAX=60000;
export const LAT0=25.9962, LON0=-97.1544, KM=111.1949, KX=KM*Math.cos(LAT0*Math.PI/180);
export const PAD={1:[0,0],2:[(-97.15811-LON0)*KX*1000,(25.99697-LAT0)*KM*1000]}, TWR=[-31,8]; // metres from pad 1; tower centre relative to its launch mount
const BOX={ground:[25.987006,26.004994,-97.165006,-97.144994],tight:[25.96,26.03,-97.19,-97.12],sat:[25.862276,26.132124,-97.291024,-97.021176],regional:[24.1972,27.7972,-98.9561,-95.3561]};
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};

export class Site{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.36;this.cap=3e5;this.skip=1;this.fn=0;this.ground();this.structures();this.pipeline()}
  async load(tex){await Promise.all(Object.keys(BOX).flatMap(k=>['','_sea'].map(async s=>{const t=await tex('sb_'+k+s+(s?'.png':'.webp'));if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;if(s)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;this.gmat.uniforms[k+s].value=t}})))}
  ground(){
    const L=1800,g=new THREE.PlaneGeometry(2*L,2*L,200,200),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*L*Math.pow(Math.abs(v)/L,2),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710)}
    const W=new THREE.DataTexture(new Uint8Array([90,100,80,255]),1,1);W.needsUpdate=true;const u={ocean:{value:0},sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},time:{value:0},fire:{value:new THREE.Vector4()},day:{value:1},shade:{value:new THREE.Vector4()}};
    let q='',c='';for(const k in BOX){u[k]={value:W};u[k+'_sea']={value:W};const b=BOX[k],f=v=>v.toFixed(6);q+=`uniform sampler2D ${k},${k}_sea;`;
      c=`{vec2 q=vec2((ll.x-(${f(b[2])}))/${f(b[3]-b[2])},(ll.y-(${f(b[0])}))/${f(b[1]-b[0])});vec2 e=min(q,1.-q);float a=smoothstep(${k==='sat'?'.055,.12':k==='tight'?'.05,.10':k==='regional'?'.02,.14':'.0,.06'},min(e.x,e.y));if(a>0.){c=mix(c,texture2D(${k},q).rgb,a);s=mix(s,texture2D(${k}_sea,q).r,a);}${k==='regional'?'edge=a;':''}}`+c}
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:u,vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+q+`uniform vec3 sun,eye;uniform vec4 fire,shade;uniform float time,day,ocean;varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float wave(vec2 p){float s=0.,a=.5;vec2 d=vec2(1.,.25);for(int i=0;i<4;i++){s+=a*vn(p+d*time*.9);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1;vec2 ll=vec2(${LON0.toFixed(4)}+km.x/${KX.toFixed(5)},${LAT0.toFixed(4)}+km.y/${KM.toFixed(5)});vec3 deep=vec3(.012,.055,.105),c=deep;float s=1.,edge=1.;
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
        float A=(1.-smoothstep(130.,176.,length(km)))*(ocean>.5?1.:edge);gl_FragColor=vec4(o,A);if(A<.003)discard;}`});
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
    slab(conc(1,3),-12,0,150,120);slab(conc(1,900),PAD[2][0]-10,PAD[2][1],140,130);
    for(const id of[1,2]){const G=new THREE.Group(),[px,py]=PAD[id];G.position.set(px*m,py*m,0);S.add(G);const o=set(),{bx,V,rail}=o,[tx,ty]=TWR,c1='#4b4e52',c2='#3d4044',dk='#2b2d30',lt='#84888d',W=5.6;
      // integration tower: nine prefabricated sections, about 146 m, corner columns, K bracing, floors, stairs, lift shaft, cable trays
      const cn=[[-1,-1],[1,-1],[1,1],[-1,1]],z0=11,nS=9,dz=(140-z0)/nS;
      for(const[a,b]of cn){V([tx+a*W,ty+b*W,0],[tx+a*W,ty+b*W,140],1.25,c1);V([tx+a*W,ty+b*W,140],[tx+a*W*.8,ty+b*W*.8,146],.7,c1)}
      for(let i=0;i<=nS;i++){const z=z0+i*dz;for(let k=0;k<4;k++){const a=cn[k],b=cn[(k+1)%4],p=u=>[tx+(a[0]+(b[0]-a[0])*u)*W,ty+(a[1]+(b[1]-a[1])*u)*W];V([...p(0),z],[...p(1),z],1.05,c1);if(i<nS){const h=z+dz/2;V([...p(0),h],[...p(1),h],.55,c2);V([...p(.5),z+dz],[...p(0),h],.62,c2);V([...p(.5),z+dz],[...p(1),h],.62,c2);V([...p(.5),z],[...p(0),h],.62,c2);V([...p(.5),z],[...p(1),h],.62,c2);V([...p(.25),z+dz*.75],[...p(.25),z+dz],.3,c2);V([...p(.75),z+dz*.75],[...p(.75),z+dz],.3,c2)}}
        bx(tx,ty,z-.1,W*2+2.6,W*2+2.6,.35,dk);rail([[tx-W-1.3,ty-W-1.3],[tx+W+1.3,ty-W-1.3],[tx+W+1.3,ty+W+1.3],[tx-W-1.3,ty+W+1.3],[tx-W-1.3,ty-W-1.3]],z+.2);if(i<nS){for(let q=0;q<2;q++){const e=q?1:-1,za=z+q*dz/2;V([tx-3.6,ty-e*3.6,za],[tx-3.6,ty+e*3.6,za+dz/2],.9,'#5f6266');V([tx-2.9,ty-e*3.6,za+1.1],[tx-2.9,ty+e*3.6,za+dz/2+1.1],.09,lt)}bx(tx+1.2,ty+3.4,z,2.2,2.2,dz,'#54575b')}}
      bx(tx-W-1.6,ty-2.5,8,.9,3.2,131,'#5a5d60');bx(tx-W-1.6,ty+1.8,8,.6,1.4,131,'#6d7074');for(const q of[-3.4,-2.6,2.7,3.5])V([tx-1+q,ty-W-1,4],[tx-1+q,ty-W-1,137],.34,q>0?'#b9bcbf':'#8c9094');for(let z=14;z<138;z+=4.8)bx(tx-1,ty-W-1.1,z,8,.3,.3,dk);
      for(const e of[-1,1]){V([tx+W+.9,ty+e*4.4,9],[tx+W+.9,ty+e*4.4,139],.85,dk);V([tx-W-.9,ty+e*4.4,9],[tx-W-.9,ty+e*4.4,139],.6,dk);for(const q of[1.2,1.7,2.2])V([tx+W+.7,ty+e*q,12],[tx+W+.7,ty+e*q,141],.1,'#1c1d1f')}
      // base housing, crown block, lightning mast
      bx(tx,ty,0,14.6,14.6,z0-.6,id===2?'#8d9195':'#8f8b83');bx(tx-11,ty+1,0,8,12,id===2?8:6,'#787c80');bx(tx+7.4,ty-3,.2,.4,3.6,4.4,'#26282a');bx(tx-2,ty-7.4,.2,3.6,.4,4.4,'#26282a');rail([[tx-15,ty-5],[tx-15,ty+7]],id===2?8:6);
      bx(tx+2.6,ty,141.2,15.5,3,2.6,dk);bx(tx,ty,144.6,9,9,.4,dk);rail([[tx-4.5,ty-4.5],[tx+4.5,ty-4.5],[tx+4.5,ty+4.5],[tx-4.5,ty+4.5],[tx-4.5,ty-4.5]],145);V([tx,ty,145],[tx,ty,158],.36,lt);V([tx,ty,158],[tx,ty,163],.14,lt);bx(tx+3,ty+2.6,145,2,2,1.6,'#6a6d70');
      for(const[z,e]of[[40,-1],[40,1],[79,-1],[79,1],[118,-1],[118,1],[139,-1],[139,1]]){V([tx+W,ty+e*W,z+2],[tx+W+3,ty+e*(W+2),z+2.6],.16,lt);lamp(G,tx+W+3,ty+e*(W+2),z+2.6)}
      // launch mount
      const steelM=std('#5b5e62',.55,.55,1,.35);steelM.side=THREE.DoubleSide;
      if(id===1){for(let i=0;i<6;i++){const a=i*PI/3+.52,x=Math.cos(a),y=Math.sin(a);V([x*11,y*11,0],[x*8.4,y*8.4,16.4],2.7,'#74767a');V([x*11,y*11,0],[x*11,y*11,2.4],4.4,'#8d8a83');const b=a+PI/3;V([x*10.4,y*10.4,3.5],[Math.cos(b)*9.2,Math.sin(b)*9.2,11.5],.7,'#5d6064');V([Math.cos(b)*10.4,Math.sin(b)*10.4,3.5],[x*9.2,y*9.2,11.5],.7,'#5d6064')}
        const cy=(r,h,z)=>add(G,new THREE.CylinderGeometry(r*m,r*m,h*m,64,1,true),steelM,0,0,z,PI/2);cy(10.2,4.6,18);cy(5.05,4.6,18);for(const z of[15.7,20.3])add(G,new THREE.RingGeometry(5.05*m,10.2*m,64),steelM,0,0,z);for(let i=0;i<20;i++){const a=i/20*2*PI;bx(Math.cos(a)*10.5,Math.sin(a)*10.5,16.6,1.3,1.3,2.6,i%3?'#686b6f':'#494c50')}rail(Array.from({length:25},(_,i)=>[Math.cos(i/24*2*PI)*10.1,Math.sin(i/24*2*PI)*10.1]),20.3);bx(0,0,.4,16,16,.5,'#6f7276');for(let i=0;i<9;i++)bx(-7+i*1.75,0,.9,.25,15,.12,'#54575a');
        bx(-10.8,-6,16.5,4,5,4,'#55585c');V([-12,-14,0],[-9.4,-8,16],.7,'#6b6d70');bx(-15,-15,0,6,7,5,'#a09c93')}
      else{// a thick steel block with a round opening, over a trench open to the north and south
        const sh=new THREE.Shape([[-12,-12],[12,-12],[12,12],[-12,12]].map(q=>new THREE.Vector2(q[0]*m,q[1]*m)));sh.holes.push(new THREE.Path().absarc(0,0,5.3*m,0,7,true));add(G,new THREE.ExtrudeGeometry(sh,{depth:5.4*m,bevelEnabled:true,bevelSize:.25*m,bevelThickness:.25*m,bevelSegments:1,curveSegments:48}),steelM,0,0,15.0);
        for(const e of[-1,1]){bx(e*11.8,0,0,5.4,66,8.5,'#8b8d8f');bx(e*11.8,0,8.5,4.6,24,6.6,'#74777b');for(let k=-5;k<=5;k++)bx(e*(11.8-2.8),k*6,0,.35,.5,8.4,'#5d6063');rail([[e*11.8,-33],[e*11.8,-12.6]],8.5);rail([[e*11.8,12.6],[e*11.8,33]],8.5);bx(e*11.6,e*2,20.9,1.3,20,.3,'#4c4f53')}
        bx(0,0,.36,18.2,66,.1,'#2b2927');for(const e of[-1,1])for(let k=0;k<9;k++){const a=k/9,b=(k+1)/9,f=u=>[e*(1+19*u),10.5*Math.pow(1-u,1.7)];const p=f(a),q=f(b);o.B.push([[0,(p[0]+q[0])/2,(p[1]+q[1])/2],[18,Math.hypot(q[0]-p[0],q[1]-p[1])*1.02,.6],[0,(p[1]-q[1])*e,Math.abs(q[0]-p[0])],k%2?'#5c5f63':'#66696d'])}
        for(const e of[-1,1]){bx(9.2,e*6.4,20.6,3.4,4.2,4.6,'#6d7074');V([13.5,e*6.4,0],[13.5,e*6.4,20],1.1,'#5f6266');for(let k=0;k<8;k++)V([15+k*.1,e*6.4-2+(k%2)*4,k*2.5],[15+k*.1,e*6.4+2-(k%2)*4,k*2.5+2.5],.7,'#6b6e72')}
        rail([[-12,-12],[12,-12],[12,12],[-12,12],[-12,-12]],20.8);bx(26,2,0,17,34,9,'#9b978e');bx(26,2,9,17.6,34.6,.5,'#7d7a73');for(let k=0;k<5;k++)bx(20+k*3,-10+k*5,9.5,2,2.6,1.6,'#83878a');for(let k=0;k<6;k++)pipe(G,[[17.6,-12+k*4.6,6],[14.6,-12+k*4.6,6],[14.6,-12+k*4.6,16]],.42)}
      for(let i=0;i<20;i++){const a=i/20*2*PI;V([Math.cos(a)*5.9,Math.sin(a)*5.9,20.4],[Math.cos(a)*4.9,Math.sin(a)*4.9,22.4],.62,dk);V([Math.cos(a)*6.4,Math.sin(a)*6.4,20.4],[Math.cos(a)*5.2,Math.sin(a)*5.2,21.4],.4,'#6e7175')}
      // ship quick-disconnect arm with hoses
      {const y=ty-4.5,L=17;for(const[q,z]of[[-1.4,84],[1.4,84],[-1.4,88.4],[1.4,88.4]])V([tx+W,y+q,z],[tx+W+L,y-2+q*.8,z<86?85.6:88.4],.55,c1);for(let i=0;i<6;i++){const a=tx+W+i*L/6,b=a+L/6,t0=1.6*i/6,t1=1.6*(i+1)/6;for(const q of[-1.4,1.4]){V([a,y-2*i/6+q,i%2?88.4:84+t0],[b,y-2*(i+1)/6+q,i%2?84+t1:88.4],.3,c2)}V([a,y-2*i/6-1.4,88.4],[a,y-2*i/6+1.4,88.4],.3,c2)}bx(tx+W+L,y-2,84.6,2,3.6,5,'#6a6d71');rail([[tx+W,y-1.5],[tx+W+L,y-3.3]],88.6);
        for(let i=0;i<5;i++)pipe(G,[[tx+W,y-1+i*.6,82],[tx+W+4,y-1.2+i*.6,79.5+i*.5],[tx+W+10,y-1.8+i*.6,81+i*.4],[tx+W+L-1,y-2.4+i*.5,85]],.17,dkM,24)}
      const I=o.mesh(G,.62,.45,1,.55);
      // chopsticks on their carriage: deep trusses with a catch rail on top
      const C=new THREE.Group();G.add(C);const c=set();for(const z of[-3.4,.4,5]){c.bx(tx,ty,z,15.6,15.6,.9,dk)}for(const x of[-7.3,7.3])for(const y of[-7.3,7.3]){c.V([tx+x,ty+y,-3.4],[tx+x,ty+y,5.9],1.2,dk);c.bx(tx+x*.93,ty+y*.62,-2.6,1.2,1.2,1.4,'#7a7d80');c.bx(tx+x*.93,ty+y*.62,4,1.2,1.2,1.4,'#7a7d80')}for(const e of[-1,1]){c.V([tx-7.3,ty+e*7.3,-3],[tx+7.3,ty+e*7.3,5],.6,c2);c.V([tx+7.6,ty+e*3,1.6],[tx+15,ty+e*7.4,2.2],.75,'#9ea2a6');c.V([tx+7.6,ty+e*3,1.6],[tx+11,ty+e*5,1.9],1.1,'#4c4f53')}c.mesh(C,.6,.45,1,.4);
      const arms=[-1,1].map(e=>{const A=new THREE.Group();A.position.set((tx+7.6)*m,(ty+e*6.9)*m,0);C.add(A);const a=set(),L=id===2?28:37,k='#36393c',N=id===2?9:12,bot=x=>-2.6+5.6*Math.pow(x/L,.8);
        for(const y of[-1.7,1.7]){a.V([0,y,4.2],[L,y*.7,4.2],.85,k);for(let i=0;i<N;i++){const x0=i*L/N,x1=(i+1)*L/N;a.V([x0,y*(1-.3*i/N),bot(x0)],[x1,y*(1-.3*(i+1)/N),bot(x1)],.8,k);a.V([x0,y*(1-.3*i/N),bot(x0)],[x0,y*(1-.3*i/N),4.2],.42,'#44474b');a.V([i%2?x0:x1,y*(1-.3*i/N),bot(i%2?x0:x1)],[i%2?x1:x0,y*(1-.3*i/N),4.2],.42,'#44474b')}}
        for(let i=0;i<=N;i++){const x=i*L/N;a.V([x,-1.7+.5*i/N,4.2],[x,1.7-.5*i/N,4.2],.36,'#44474b');a.V([x,-1.7+.5*i/N,bot(x)],[x,1.7-.5*i/N,bot(x)],.36,'#44474b');if(i<N)a.V([x,(i%2?1:-1)*1.6,4.2],[x+L/N,(i%2?-1:1)*1.5,4.2],.3,'#44474b')}
        a.bx(L*.66,-e*1.5,4.3,L*.6,.95,.75,'#6c7074');a.bx(L*.66,-e*2.05,3.5,L*.6,.25,1.7,'#1d1e20');for(let i=0;i<7;i++)a.bx(L*.4+i*L*.085,-e*1.5,3.6,.7,1.5,.7,'#55585c');a.rail([[2,e*1.6],[L*.96,e*1.1]],4.6);a.bx(L,0,2.4,1.2,2.6,2.2,'#5b5e62');a.mesh(A,.58,.45,1,.4);lamp(A,L*.5,e*1.9,5.2);return A});
      this.twr[id]={G,C,arms}}
    this.yard({set,std,add,pipe,pipeM,dkM,lamp,slab,conc,weather,PI})}
  // everything round the pads: tank farm, water farm, roads, berms, fences, vehicles, grass, the factory and South Padre Island
  yard({set,std,add,pipe,pipeM,dkM,lamp,slab,conc,weather,PI}){
    const S=this.st,o=set(),{bx,V,rail}=o,R=rnd(4242),wt=std('#e6e5e0',.42,.25,.45,.15),tk=std('#c9cccd',.3,.75,.5),inst=(g,mat,L,sh=true)=>{const I=new THREE.InstancedMesh(g,mat,L.length),d=new THREE.Object3D(),c=new THREE.Color();d.rotation.order='ZXY';L.forEach((p,i)=>{d.position.set(p[0]*m,p[1]*m,p[2]*m);d.rotation.set(p[6]||0,0,p[3]||0);d.scale.set(...(p[4]||[1,1,1]));d.updateMatrix();I.setMatrixAt(i,d.matrix);if(p[5])I.setColorAt(i,c.set(p[5]))});I.castShadow=I.receiveShadow=sh;I.frustumCulled=false;S.add(I);return I};
    // graded sand and gravel under and around the slabs, fading into the scrub
    const gr=canvasTex(1024,1024,(g,w,h,Q)=>{const I=g.createImageData(w,h),d=I.data,N=64,a=Array.from({length:N*N},Q),n=(x,y)=>{x=(x%N+N)%N;y=(y%N+N)%N;const i=x|0,j=y|0,u=x-i,v=y-j,f=u*u*(3-2*u),e=v*v*(3-2*v),A=(p,q)=>a[(q%N)*N+p%N];return(A(i,j)*(1-f)+A(i+1,j)*f)*(1-e)+(A(i,j+1)*(1-f)+A(i+1,j+1)*f)*e};
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,b=n(x/90,y/90)*.5+n(x/31,y/31)*.3+n(x/9,y/9)*.2,e=Math.min(x,y,w-x,h-y)/w,t=n(x/140+9,y/18)*.5+n(x/5,y/5)*.5,c=.78+.34*(t-.5)+.25*(b-.5);d[k]=196*c;d[k+1]=182*c;d[k+2]=155*c;d[k+3]=255*Math.max(0,Math.min(1,(e*7.5-.45+(b-.5)*1.7)))*.94}g.putImageData(I,0,0)});
    for(const[x,y,w,d]of[[-14,4,270,230],[PAD[2][0]-10,PAD[2][1],260,240],[-205,76,310,190],[-225,-58,270,190]]){const h=add(S,new THREE.PlaneGeometry(w*m,d*m),new THREE.MeshStandardMaterial({map:gr,roughness:1,transparent:true,depthWrite:false}),x,y,.12);h.castShadow=false;h.renderOrder=-1}
    // upright and lying cryogenic tanks with saddles, ladders, domes, frost-pale piping
    slab(conc(0,50),-196,72,200,86);slab(conc(0,400),-262,-40,120,60);
    const up=[];for(let i=0;i<4;i++)up.push([-140-i*15,96,5.4,30,i%2?tk:wt]);for(let i=0;i<3;i++)up.push([-146-i*15,78,4.2,24,wt]);
    for(const[x,y,r,h,mt]of up){add(S,new THREE.CylinderGeometry(r*m,r*m,h*m,40),mt,x,y,h/2+1.4,PI/2);add(S,new THREE.SphereGeometry(r*m,40,14,0,7,0,PI/2),mt,x,y,h+1.4,PI/2).scale.y=.42;add(S,new THREE.CylinderGeometry((r+.5)*m,(r+.5)*m,1.4*m,40),std('#8f8b83'),x,y,.7,PI/2);for(let k=0;k<h;k+=1.1)bx(x+r+.35,y,k+1.6,.12,.8,.08,'#7c7f82');V([x+r+.35,y-.4,1],[x+r+.35,y-.4,h+3],.09,'#7c7f82');V([x+r+.35,y+.4,1],[x+r+.35,y+.4,h+3],.09,'#7c7f82');rail(Array.from({length:9},(_,i)=>[x+Math.cos(i*PI/4)*r*.55,y+Math.sin(i*PI/4)*r*.55]),h+3);V([x,y,h+3],[x,y,h+6.5],.35,'#9a9da0');for(let k=6;k<h;k+=6)add(S,new THREE.TorusGeometry((r+.02)*m,.10*m,6,48),mt,x,y,k+1.4)}
    const cap=new THREE.CapsuleGeometry(2.1*m,30*m,8,24);for(const[y,n]of[[56,9],[118,8]])for(let i=0;i<n;i++){const x=-118-i*6.4;add(S,cap,i%4===3?tk:wt,x,y+(y>100?0:-2),3.6);for(const e of[-11,11])bx(x,y+(y>100?0:-2)+e,.4,3.6,1,1.5,'#7e7a72');V([x,y-16,3.6],[x,y-19,3.6],.3,'#a9acaf')}
    pipe(S,[[-114,38,2.2],[-176,38,2.2]],.55);pipe(S,[[-114,36.4,2.2],[-176,36.4,2.2]],.4);for(const[a,b]of[[[-114,38,2.2],[-46,14,2.2]],[[-114,36.4,2.2],[-46,12,2.2]],[[-114,34.8,2.2],[-46,10,2.2]],[[-178,38,2.6],[PAD[2][0]+34,PAD[2][1]-6,2.6]],[[-178,36,2.6],[PAD[2][0]+34,PAD[2][1]-9,2.6]]])pipe(S,[a,b],.5);
    for(let i=0;i<=12;i++){const f=i/12;bx(-114+68*f,36.4-24*f,0,.5,5,2,'#6f7276')}
    // water farm: racks of tall gas bottles and tanks for the deluge
    const bot=[];for(const[x0,y0,nx,ny]of[[44,40,9,5],[44,58,9,5],[PAD[2][0]-68,PAD[2][1]-34,7,6],[PAD[2][0]-68,PAD[2][1]-6,7,6]])for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)bot.push([x0+i*2.5,y0+j*2.6,6.6,0,[1,1,1],R()<.15?'#c2c4c4':'#dfe0dc',PI/2]);inst(new THREE.CapsuleGeometry(1.05*m,10.6*m,6,14),std('#fff',.45,.3,.5),bot);
    for(let i=0;i<4;i++)add(S,new THREE.CylinderGeometry(4.6*m,4.6*m,13*m,32),i%2?wt:tk,76+i*10.6,50,6.5,PI/2);pipe(S,[[40,46,1.6],[22,20,1.6],[9,8,1.6]],.95,dkM);pipe(S,[[40,48,1.6],[20,22,1.6],[7,9,1.6]],.95,dkM);
    // sheds, containers, pump skids, stairs, blast walls
    for(const[x,y,w,d,h,c]of[[-82,64,20,12,6,'#a9aaa9'],[-86,-34,14,8,4.4,'#d0cdc4'],[-240,-44,26,14,7.5,'#c4c1b8'],[-282,-30,38,18,9,'#a6a9ac'],[-262,84,30,12,6,'#8f9396'],[98,-34,22,11,5.5,'#bcb8ad']]){bx(x,y,0,w,d,h,c);bx(x,y,h,w+.8,d+.8,.35,'#6d6f71');bx(x-w*.2,y-d/2-.05,.2,3.4,.2,3.6,'#54575b');bx(x+w*.24,y-d/2-.05,1.4,2.4,.2,1.4,'#2b3036');bx(x+w*.3,y,h+.3,2.4,2.4,1.4,'#8b8f92')}
    const pal=['#b04a2c','#2f5e86','#c9c4b6','#6f7478','#3f6b4d','#d5d2c8','#8a3b2a'];for(let i=0;i<34;i++){const c=R()<.5?[-230-R()*90,-66+R()*20]:[-110-R()*30,-58+R()*14],t=R()<.5;bx(c[0],c[1],0,t?12.2:2.45,t?2.45:12.2,2.6,pal[R()*7|0]);if(R()<.3)bx(c[0],c[1],2.6,t?12.2:2.45,t?2.45:12.2,2.6,pal[R()*7|0])}
    for(let i=0;i<16;i++)bx(-108+R()*22,18+i*2.1,0,3+R()*3,1.5,1.4+R()*2,['#83878a','#bfc2c3','#5f6367','#a39f95'][R()*4|0]);for(let i=0;i<24;i++)bx(-100+i*.0,-26+i*3.1,0,1.2,3,7,'#9a968d');
    // cars, lift trucks, cranes
    const car=(x,y,a,c)=>{const u=[Math.cos(a),Math.sin(a)],P=(f,z,h,l,w,q)=>o.B.push([[x+u[0]*f,y+u[1]*f,z+h/2],[w,h,l],[u[0],u[1],0],q]);P(0,.5,.9,5.2,2,c);P(-.4,1.4,.75,2.7,1.8,'#22282d');for(const f of[-1.6,1.6])P(f,0,.75,.8,2.1,'#141414')};
    for(let i=0;i<11;i++)car(-206-i*(3+R()*3),-84-(i%3?9:0),PI/2+(R()-.5)*.05,['#e9e9e6','#d9dadb','#8c9196','#26292c','#7d2a22','#2c4a66','#c4bfb2'][R()*7|0]);for(let i=0;i<7;i++)car(-60-R()*140,-104+R()*3,0,'#e4e3de');
    // flood-light masts
    for(const[x,y]of[[52,-50],[-74,-56],[-196,-62],[-300,-60],[54,72],[-300,120],[-104,130],[PAD[2][0]+58,PAD[2][1]+56],[PAD[2][0]-70,PAD[2][1]+58]]){V([x,y,0],[x,y,31],.5,'#75777a');bx(x,y,0,1.8,1.8,1,'#8f8b83');bx(x,y,30.4,4.6,.4,.4,'#55585b');bx(x,y,28.8,4.6,.4,.4,'#55585b');for(const q of[-1.7,0,1.7])for(const z of[31,29.4])lamp(S,x+q,y-.5,z)}
    // perimeter fence and road signs, highway 4 and the site roads
    const F=[[122,-118],[-330,-118],[-338,150],[-470,150],[-470,170],[90,170],[128,120],[122,-118]];for(let i=0;i<F.length-1;i++){const a=F[i],b=F[i+1],n=Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/5);V([...a,2.4],[...b,2.4],.07,'#8c8f91');V([...a,1.3],[...b,1.3],.05,'#8c8f91');for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;V([x,y,0],[x,y,2.6],.11,'#8c8f91')}}
    const road=canvasTex(256,1024,(g,w,h,Q)=>{g.fillStyle='#6d6a64';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${Q()<.5?'30,29,27':'205,200,188'},${Q()*.16})`;g.fillRect(Q()*w,Q()*h,3,3)}for(const x of[.27,.40,.63,.76]){g.fillStyle='#2e2b2828';g.fillRect(w*x-14,0,28,h)}g.fillStyle='#d8b64a';for(let y=0;y<h;y+=128)g.fillRect(w/2-3,y,6,70);g.fillStyle='#d9d6cc';g.fillRect(10,0,6,h);g.fillRect(w-16,0,6,h)});
    const strip=(pts,w,tx=road)=>{const v=[],uv=[],ix=[];let L=0;pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2];if(i)L+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);v.push((p[0]+n[0])*m,(p[1]+n[1])*m,.32*m,(p[0]-n[0])*m,(p[1]-n[1])*m,.32*m);uv.push(0,L/36,1,L/36);if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const h=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tx,roughness:.95,side:THREE.DoubleSide}));h.receiveShadow=true;S.add(h)};
    strip([[-96,-108],[-90,-70],[-70,-40],[-60,-16]],9);strip([[-330,-100],[-200,-100],[-96,-104],[70,-104]],9);strip([[-210,-100],[-206,-20],[-214,34]],8);strip([[PAD[2][0]+70,PAD[2][1]-60],[-250,-10],[-212,-14]],8);
    o.mesh(S,.72,.25,1,.25);
    // grass and salt scrub, thickest where the ground pictures are green (rough mask from noise), none on the pads
    const tuft=new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),Q=rnd(5);for(let i=0;i<150;i++){const x=20+Q()*216,l=40+Q()*82*(1-Math.abs(x-128)/190),d=(Q()-.5)*56;g.strokeStyle=['#a9b374','#cdc285','#8c9c60','#e2d29a','#9caa6a'][Q()*5|0];g.lineWidth=1.5+Q()*2.2;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+d*.2,128-l*.6,x+d,128-l);g.stroke()}return c})());tuft.colorSpace=THREE.SRGBColorSpace;
    const q=new THREE.BufferGeometry(),pv=[],pu=[],pi=[],pn=[];for(let k=0;k<3;k++){const a=k*PI/3,c=Math.cos(a)*.5,s=Math.sin(a)*.5,b=k*4;pv.push(-c,-s,0,c,s,0,c,s,.5,-c,-s,.5);pu.push(0,0,1,0,1,1,0,1);pi.push(b,b+1,b+2,b,b+2,b+3);for(let j=0;j<4;j++)pn.push(0,0,1)}q.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(pn,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(pu,2));q.setIndex(pi);
    const gm=new THREE.MeshStandardMaterial({map:tuft,alphaTest:.45,side:THREE.DoubleSide,roughness:1}),gl=[],clear=(x,y)=>x>-345&&x<128&&y>-124&&y<176||x>-470&&x<-300&&y>20&&y<176;
    const put=(x,y)=>{if(clear(x,y))return;const z=.8+R()*R()*3.;gl.push([x,y,-.05,R()*6.3,[z*1.15*m,z*1.15*m,z*(.7+R()*.7)*m],['#ffffff','#f4f0d4','#dfe8c4','#fff3d6'][R()*4|0]])};
    for(let i=0;i<9000;i++){const C=i%2?PAD[2]:PAD[1],u=Math.pow(R(),1.35),a=2.38+(R()-.5)*1.5,x=C[0]+430+Math.cos(a)*(13+u*330),y=C[1]-400+Math.sin(a)*(13+u*330);if(Math.sin(x*.05)+Math.sin(y*.063+x*.021)+Math.sin(x*.21+y*.17)*.6>-.7+R()*.8)put(x,y)}for(let i=0;i<5200;i++){const x=-700+R()*1350,y=-560+R()*1050;if(Math.sin(x*.021+1)+Math.sin(y*.027+x*.011)+R()*.8>.15)put(x,y)}
    const gi=this.grass=inst(q,gm,gl,false);gi.receiveShadow=true;
    // low dunes toward the beach and earth berms
    const bm=std('#ffffff',1,0,.9),B=[];for(let i=0;i<46;i++){const f=i/46;B.push([330+Math.sin(f*9)*14+R()*24,-620+f*1500,-1.6-R(),R()*6,[(16+R()*20)*m*100,(9+R()*9)*m*100,(3+R()*3.4)*m*100],['#b3a27c','#a59a70','#98946a'][R()*3|0]])}for(let i=0;i<22;i++)B.push([-345+i*21,-134,-1,.0,[18,6,3.4],'#9c8d6b']);inst(new THREE.SphereGeometry(m,20,10),bm,B,false);this.earthM=[gm,bm];
    // the factory four kilometres inland and the hotels on South Padre Island
    const at=(la,lo)=>[(lo-LON0)*KX*1000,(la-LAT0)*KM*1000],f=set(),b1=at(25.9880,-97.1868),sag=(x,y)=>-(x*x+y*y)/2/6371000;
    for(const[x,y,w,d,h,c]of[[0,0,44,44,94,'#3b3e42'],[60,14,44,44,94,'#43464a'],[-70,20,38,34,81,'#5b5f63'],[-150,-60,250,130,24,'#c7c9c9'],[120,-70,160,90,20,'#b9bcbd'],[230,20,90,60,14,'#d7d6d0'],[-330,40,120,60,14,'#a9acae'],[40,90,120,40,12,'#8f9396']])f.bx(b1[0]+x,b1[1]+y,sag(...b1),w,d,h,c);
    for(let i=0;i<34;i++){const p=at(26.072+i*.0016+R()*.001,-97.1655+R()*.003),h=14+Math.pow(R(),2.2)*88;f.bx(p[0],p[1],sag(...p)-2,18+R()*30,18+R()*34,h,['#e4ded0','#d5d9db','#c9b79c','#eae6dc','#b7c0c4'][R()*5|0])}f.mesh(S,.8,.05,.3,0,false)}
  tower(id,z,open){const t=this.twr[id];t.C.position.z=z*m;t.arms[0].rotation.z=-open;t.arms[1].rotation.z=open}
  // ---- render pipeline: scene -> (depth) -> exhaust volume at reduced size -> air + tone curve
  pipeline(){
    const N=64,d=new Uint8Array(N**3*4),R=rnd(77),cells=[4,8,16].map(n=>{const a=new Float32Array(n**3*3);for(let i=0;i<a.length;i++)a[i]=R();return[n,a]});
    const wor=(x,y,z,[n,a])=>{x*=n;y*=n;z*=n;const X=x|0,Y=y|0,Z=z|0;let b=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const u=(X+i+n)%n,v=(Y+j+n)%n,w=(Z+k+n)%n,q=(u+n*(v+n*w))*3,dx=X+i+a[q]-x,dy=Y+j+a[q+1]-y,dz=Z+k+a[q+2]-z,e=dx*dx+dy*dy+dz*dz;if(e<b)b=e}return 1-Math.min(1,Math.sqrt(b))};
    let i=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N,v=(y+.5)/N,w=(z+.5)/N;for(const c of cells)d[i++]=wor(u,v,w,c)*255;d[i++]=255}
    const n3=new THREE.Data3DTexture(d,N,N,N);n3.minFilter=n3.magFilter=THREE.LinearFilter;n3.wrapS=n3.wrapT=n3.wrapR=THREE.RepeatWrapping;n3.unpackAlignment=1;n3.needsUpdate=true;
    this.A=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});this.A.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
    this.B=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
    const tr=this.trail=new THREE.DataTexture(new Float32Array(512*4),512,1,THREE.RGBAFormat,THREE.FloatType);
    const U=this.u={col:{value:this.A.texture},dep:{value:this.A.depthTexture},smk:{value:this.B.texture},n3:{value:n3},tr:{value:tr},iP:{value:new THREE.Matrix4()},iV:{value:new THREE.Matrix3()},toL:{value:new THREE.Matrix3()},far:{value:1},fwd:{value:new THREE.Vector3()},
      eye:{value:new THREE.Vector3()},sunL:{value:new THREE.Vector3()},t:{value:0},noz:{value:new THREE.Vector3()},cosS:{value:1},on:{value:0},up:{value:new THREE.Vector3()},sun:{value:new THREE.Vector3()},h0:{value:0},air:{value:1},day:{value:1},px:{value:new THREE.Vector2()},tc:{value:150},col1:{value:1},cl:{value:new THREE.Vector4()},cr:{value:new THREE.Vector4(1,1,0,0)},cc:{value:new THREE.Vector3(.9,.9,.9)},zt:{value:0},seaL:{value:0},wing:{value:0},fl:{value:[0,1,2].map(()=>new THREE.Vector4())},blm:{value:null},hz:{value:new THREE.Vector4()},hz2:{value:new THREE.Vector4()},dirB:{value:new THREE.Vector2()},src:{value:null},asp:{value:1},cs:{value:1},mx:{value:140}};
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
    const FX=COM+`uniform sampler2D blm;uniform vec4 hz,hz2;uniform float asp,t;uniform sampler2D col,smk;uniform vec3 up,sun;uniform float h0,air,day,on;uniform vec2 px;const float R=6371.0088,H=95.;const vec3 bR=vec3(5.8e-3,13.5e-3,33.1e-3);const float bM=5.2e-3;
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
              c=mix(c,c*exp(-od)+I,air);if(s1>1e9){float g2=smoothstep(.99988,.99996,m);c+=air*exp(-od)*vec3(1.,.95,.85)*g2*14.;}}}}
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
    const{gl,u,cam}=this,c=o.cloud,on=o.column>0||c;u.t.value=o.t;u.h0.value=o.h0;u.air.value=o.air;u.day.value=o.day;u.on.value=on?1:0;(o.fire||[]).forEach((f,i)=>u.fl.value[i].set(...f));if(!o.fire)u.fl.value[0].w=0;u.wing.value=o.wing||0;if(o.haze){u.hz.value.set(...o.haze.slice(0,4));u.hz2.value.set(o.haze[4],o.haze[5],0,0)}else u.hz2.value.x=0;u.up.value.set(...o.up);u.sun.value.set(...o.sun);u.far.value=cam.far;u.col1.value=o.column;
    if(c){u.cl.value.set(...c.p,c.age);u.cr.value.set(c.R,c.H,c.k,c.air?1+c.hot:0);u.cc.value.set(...c.col)}else u.cr.value.z=0;u.zt.value=Math.max(o.column?o.noz[2]+60:0,c?c.p[2]+(c.air?c.R:c.H)*1.5+20:0);
    u.iP.value.copy(cam.projectionMatrixInverse);u.iV.value.setFromMatrix4(cam.matrixWorld);cam.getWorldDirection(u.fwd.value);
    const[e,n,z]=o.basis;u.toL.value.set(...e,...n,...z);u.eye.value.set(...o.eyeL);u.noz.value.set(...o.noz);u.cosS.value=o.slope;u.sunL.value.set(...o.sun).applyMatrix3(u.toL.value);
    gl.setRenderTarget(this.A);gl.render(this.scene,cam);if(on&&this.fn++%this.skip===0){gl.setRenderTarget(this.B);gl.render(this.sSm,this.ortho)}if(!on)this.fn=0;this.glare();gl.setRenderTarget(null);gl.render(this.sFx,this.ortho)}
}
