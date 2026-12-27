// Site 1 at Tyuratam and the field near Smelovka on Copernicus Sentinel-2 pictures, volumetric smoke and fire, and a physical atmosphere.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
const m=.01,ZMAX=60000;
export const PAD=[45.920278,63.342222],LAND=[51.2764,46.01657],SINK=3; // SINK: metres from the engine exits up to the deck
const KM=111.13;
// near (metres round the pad), mid and wide pictures: [south, north, west, east]
const BOX={pad:{n:[45.920278-1.5/KM,45.920278+1.5/KM,63.342222-1.5/(111.32*Math.cos(45.920278*Math.PI/180)),63.342222+1.5/(111.32*Math.cos(45.920278*Math.PI/180))],m:[45.830,46.010,63.2133,63.4711],w:[45.47,46.37,62.697,63.987]},
  land:{n:[0,1e-3,0,1e-3],m:[51.1806,51.3606,45.8534,46.1410],w:[50.8206,51.7206,45.279,46.716]}},FILE={pad:{n:'near',m:'mid',w:'wide'},land:{m:'lmid',w:'lwide'}};
// edge of the flame pit, metres from the pad (OpenStreetMap)
const PIT=[[-18, 59], [-15, 65], [-6, 76], [18, 90], [30, 93], [44, 91], [148, 62], [229, 24], [237, 16], [239, 1], [239, -11], [234, -15], [194, -21], [166, -32], [139, -51], [105, -70], [76, -83], [65, -92], [62, -92], [59, -86], [35, -87], [1, -86], [-10, -81], [-17, -74], [-24, -52], [-26, -23]],N_=PIT.length;
const BLD=[[-62.71, -76.58, 51.46, 31.82, -1.67], [-163.12, 246.45, 24.3, 66.51, 1.56], [-222.68, 186.87, 29.99, 10.44, -0.03], [-99.74, 50.26, 6.62, 9.91, -0.01], [-43.93, 105.4, 8.31, 5.89, -1.58], [-215.3, 120.81, 6.92, 9.79, -0.01], [-227.06, 283.24, 12.29, 42.85, 1.58], [-45.99, 204.0, 12.04, 10.9, 1.56], [-144.74, -140.47, 6.14, 10.55, -0.02], [-252.14, 391.94, 9.31, 29.2, 1.56], [-481.99, -158.34, 7.23, 31.47, 0.01], [-39.03, 134.46, 11.64, 14.12, 1.56], [-499.11, -72.33, 38.8, 11.21, -1.58], [-98.0, 320.54, 7.3, 12.08, 0.0], [-530.89, -111.86, 32.72, 9.09, -0.03], [-45.86, 226.24, 12.04, 10.9, 1.56], [-87.95, 442.33, 14.22, 8.41, 0.01], [-46.33, 182.57, 12.04, 10.9, 1.56], [-175.19, 300.5, 15.18, 9.77, -0.01], [-513.85, -98.71, 6.53, 11.86, -0.01], [-56.53, -33.77, 12.6, 13.66, 3.07], [-283.54, 186.98, 42.49, 12.34, -0.04], [-101.46, 225.05, 11.14, 32.22, -0.01], [-72.25, 156.8, 5.79, 9.87, 1.56], [-534.38, -133.17, 36.54, 12.62, 0], [-103.11, 88.19, 10.38, 21.87, -0.01], [-158.35, 121.28, 8.57, 7.46, -0.16], [-511.67, -139.32, 7.76, 22.14, -0.32], [-21.82, 112.15, 10.37, 22.43, -0.01], [-473.75, -52.18, 27.03, 10.75, -1.58], [-472.33, 443.78, 28.2, 8.77, -1.55], [-44.09, 70.15, 22.78, 41.53, -0.01], [-159.51, 183.88, 48.06, 18.57, -0.03]];
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};

export class Site{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.36;this.cap=3e5;this.skip=1;this.fn=0;this.T={};this.ground();this.structures();this.field();this.pipeline()}
  async load(tex){await Promise.all(Object.entries(FILE).flatMap(([p,o])=>Object.entries(o).map(async([k,f])=>{const t=await tex(f+'.webp');if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;t.needsUpdate=true;this.T[p+k]=t}})));this.at=null;this.use('pad')}
  use(id){if(this.at===id)return;this.at=id;const u=this.gmat.uniforms,l=id==='pad'?PAD:LAND;u.ll0.value.set(l[1],l[0]);u.kx.value=111.32*Math.cos(l[0]*Math.PI/180);u.pad.value=id==='pad'?1:0;for(const k of['n','m','w']){const b=BOX[id][k];u['b'+k].value.set(b[2],b[0],1/(b[3]-b[2]),1/(b[1]-b[0]));if(this.T[id+k])u['t'+k].value=this.T[id+k]}this.st.visible=id==='pad';this.fd.visible=id!=='pad'}
  ground(){
    const L=1800,g=new THREE.PlaneGeometry(2*L,2*L,240,240),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*L*Math.pow(Math.abs(v)/L,2),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710)}
    const W=new THREE.DataTexture(new Uint8Array([150,130,105,255]),1,1);W.needsUpdate=true;const V=()=>({value:new THREE.Vector4()}),u={sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},fire:V(),day:{value:1},shade:V(),ll0:{value:new THREE.Vector2()},kx:{value:77},pad:{value:1},tn:{value:W},tm:{value:W},tw:{value:W},bn:V(),bm:V(),bw:V(),pit:{value:PIT.map(q=>new THREE.Vector2(...q))},scar:{value:0}};
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:u,vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D tn,tm,tw;uniform vec4 bn,bm,bw;uniform vec3 sun,eye;uniform vec4 fire,shade;uniform float day,kx,pad,scar;uniform vec2 ll0,pit[${N_}];varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      vec4 pic(sampler2D t,vec4 b,vec2 ll,float e){vec2 q=(ll-b.xy)*b.zw;vec2 k=min(q,1.-q);return vec4(texture2D(t,q).rgb,smoothstep(.01,e,min(k.x,k.y)));}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1,M=P.xy*100.;
        if(pad>.5&&abs(M.x-110.)<140.&&abs(M.y)<105.){bool in_=false;int j=${N_-1};for(int i=0;i<${N_};i++){vec2 a=pit[i],b=pit[j];if((a.y>M.y)!=(b.y>M.y)&&M.x<(b.x-a.x)*(M.y-a.y)/(b.y-a.y)+a.x)in_=!in_;j=i;}if(in_)discard;}
        vec2 ll=ll0+vec2(km.x/kx,km.y/111.13);vec4 q=pic(tw,bw,ll,.12);float edge=q.a;vec3 c=q.rgb;q=pic(tm,bm,ll,.08);c=mix(c,q.rgb,q.a);if(pad>.5){q=pic(tn,bn,ll,.12);c=mix(c,q.rgb,q.a);}
        vec3 V=eye-P;float D=length(V);V/=D;float n1=1.-smoothstep(12.,120.,D),n2=1.-smoothstep(1.5,14.,D),n3=1.-smoothstep(.12,1.6,D);vec3 N=vec3(0.,0.,1.);
        if(pad>.5){c*=1.+(fbm(M*.22)-.47)*.55*n1+(vn(M*1.6)-.5)*.34*n2;float tf=smoothstep(.62,.78,fbm(M*.55+3.));c=mix(c,vec3(.17,.165,.09),tf*.42*n2*step(.0,1.));float r=length(M*vec2(.8,1.));float cl=1.-smoothstep(55.,120.,r);c=mix(c,c*vec3(.92,.9,.88)*(1.+.12*(vn(M*vec2(.7,3.))-.5)),cl*n1);
          float a=vn(M*2.3),b=vn(M*2.3+vec2(.35,0.)),d=vn(M*2.3+vec2(0.,.35));N=normalize(vec3((a-b)*1.1*n2,(a-d)*1.1*n2,1.));}
        else{ // ploughed steppe soil: furrows, clods, last year's stubble
          vec2 F=vec2(dot(M,vec2(.94,.34)),dot(M,vec2(-.34,.94)));float nf=1.-smoothstep(.12,1.1,D);float w=sin(F.x*6.2832/.62+vn(F*vec2(.8,.12))*2.6)*nf;float cl=fbm(M*2.1),cs=fbm(M*8.);c*=1.+(fbm(M*.06)-.47)*.35*n1;c=mix(c,c*vec3(.62,.58,.56)*(1.+.24*w*nf)*(1.+1.1*(cl-.47)),n2*.35+.5*nf);c*=1.+(cs-.47)*1.1*n3;c=mix(c,vec3(.36,.29,.15),smoothstep(.66,.8,vn(F*vec2(9.,1.3)))*.5*n3);
          float e=.10;float a=cl*.9+w*.10+cs*.18*n3,b=fbm((M+vec2(e,0.))*2.1)*.9+sin((F.x+e*.94)*6.2832/.62+vn(F*vec2(.8,.12))*2.6)*.10*nf+fbm((M+vec2(e,0.))*8.)*.18*n3,d=fbm((M+vec2(0.,e))*2.1)*.9+sin((F.x+e*.34)*6.2832/.62+vn(F*vec2(.8,.12))*2.6)*.10*nf+fbm((M+vec2(0.,e))*8.)*.18*n3;N=normalize(vec3((a-b)*2.2*n2,(a-d)*2.2*n2,1.));}
        float sh=1.;if(shade.w>0.){vec2 q=P.xy-shade.xy;vec2 a=-sun.xy/max(sun.z,.08);float L=shade.w,k=clamp(dot(q,a)/dot(a,a),shade.z,shade.z+L);float d=length(q-a*k),r=L*.045;sh=1.-.6*(1.-smoothstep(r*.6,r*1.5+.02*k,d))*step(.03,sun.z);}
        vec3 L=vec3(1.18,1.06,.9)*max(dot(N,sun),0.)*1.75*sh+vec3(.30,.38,.50)*(.25+.75*smoothstep(-.08,.35,sun.z))*(.6+.4*N.z);vec3 o=c*L*day;
        vec3 f=fire.xyz-P;float fd=dot(f,f);o+=(c+.03)*vec3(1.,.58,.26)*fire.w*max(f.z,.02)/sqrt(fd)/(fd+.12);
        float A=(1.-smoothstep(24.,47.,length(km)))*edge;gl_FragColor=vec4(o,A);if(A<.003)discard;}`});
    const G=new THREE.Mesh(g,this.gmat);G.renderOrder=-2;G.frustumCulled=false;this.base.add(G)}
  structures(){
    const C0=new THREE.Color(),S=this.st=new THREE.Group(),PI=Math.PI;this.base.add(S);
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
    const gn='#5d6656',g2='#4b5347',st='#8d8f88',dk='#33352f',ye='#b39a4a',cm=new THREE.MeshStandardMaterial({map:conc(0,5),roughness:.95});cm.map.repeat.set(.045/m,.045/m);
    // the flame pit: walls slope down from its edge; it climbs back to the steppe in the east
    {const X0=-30,X1=246,Y0=-96,Y1=98,nx=138,ny=97,P=[],C=[],I=[],R=rnd(5);const pd=(x,y)=>{let d=1e9,in_=false;for(let i=0,j=N_-1;i<N_;j=i++){const a=PIT[i],b=PIT[j],vx=b[0]-a[0],vy=b[1]-a[1],u=Math.min(1,Math.max(0,((x-a[0])*vx+(y-a[1])*vy)/(vx*vx+vy*vy)));d=Math.min(d,Math.hypot(x-a[0]-u*vx,y-a[1]-u*vy));if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])in_=!in_}return in_?d:-d};
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=X0+(X1-X0)*i/nx,y=Y0+(Y1-Y0)*j/ny,d=pd(x,y),fl=30*(1-sm(70,235,x)),w=x<34?2.4:.85,z=-Math.min(Math.max(0,d)*w,fl)-.12;P.push(x*m,y*m,(d<0?-.12:z+(z<-1?(R()-.5)*.5:0))*m);const con=Math.max(1-sm(20,75,Math.hypot(x*1.0,y*.8)),0),so=1-.55*(1-sm(0,130,Math.hypot(x-20,y*1.6))),q=.9+R()*.2;const a=[.47,.40,.31],b=[.52,.50,.46];C.push(...[0,1,2].map(k=>(a[k]+(b[k]-a[k])*con)*so*q*.75))}
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1,x=X0+(X1-X0)*(i+.5)/nx,y=Y0+(Y1-Y0)*(j+.5)/ny;if(pd(x,y)<-3)continue;I.push(a,a+1,b,a+1,b+1,b)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const h=new THREE.Mesh(g,weather(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96}),.9,0));h.receiveShadow=true;S.add(h)}
    const o=set(),{bx,V:L,rail}=o;
    // the deck with its round opening, standing over the pit on concrete piers
    {const sh=new THREE.Shape([[-34,-24],[17,-24],[17,24],[-34,24]].map(q=>new THREE.Vector2(q[0]*m,q[1]*m)));sh.holes.push(new THREE.Path().absarc(0,0,7.6*m,0,7,true));add(S,new THREE.ExtrudeGeometry(sh,{depth:2.4*m,bevelEnabled:false,curveSegments:56}),cm,0,0,-2.4);
      const rg=add(S,new THREE.RingGeometry(7.55*m,9.4*m,64),std('#5b5f58',.6,.5,1,.35),0,0,.04);rg.castShadow=false;for(const x of[-9,3,14])for(const y of[-20,-11,11,20])bx(x,y,-31,2.6,2.6,28.7,'#8d887d');for(const y of[-15.5,15.5])bx(2,y,-5,28,1.6,2.6,'#7d786d');bx(-20,0,-14,24,46,11.6,'#8a857a');
      rail([[17,-24],[17,24]],0,'#7b8073');rail([[-34,-24],[17,-24]],0,'#7b8073');rail([[-34,24],[17,24]],0,'#7b8073');
      for(let i=0;i<9;i++)bx(17.05,-22+i*5.5,-2.2,.16,.5,2,'#4f4c45');
      // the railway that brought the rocket
      for(const y of[-.76,.76]){bx(-29.5,y,0,42,.09,.2,'#5a4a3e');}for(let i=0;i<54;i++)bx(-10-i*.76,0,0,.26,2.7,.1,'#5d5245')}
    // four arms that carry the rocket by its waist and fall open at liftoff
    this.arm=[];for(let i=0;i<4;i++){const G=new THREE.Group(),a=i*PI/2,H=new THREE.Group(),q=set();G.rotation.z=a;G.position.set(0,0,0);S.add(G);H.position.set(8.4*m,0,1.1*m);G.add(H);
      const top=[-5.5,0,15.4];for(const e of[-1,1]){q.V([0,e*2.1,0],[top[0],e*.45,top[2]],.52,gn);q.V([2.0,e*1.9,1.4],[top[0]+.5,e*.45,top[2]-.2],.34,gn)}for(let k=0;k<6;k++){const f=k/6,h=(k+1)/6,w0=2.1-1.65*f,w1=2.1-1.65*h,x0=-5.5*f,x1=-5.5*h,z0=15.4*f,z1=15.4*h,s=k%2?1:-1;q.V([x0,-w0*s,z0],[x1,w1*s,z1],.2,g2);q.V([x1,-w1,z1],[x1,w1,z1],.2,g2);for(const e of[-1,1]){const p=2*(1-f)+.5*f;q.V([x0+p,e*w0*.9,z0+1.4*(1-f)],[x1,e*w1,z1],.16,g2)}}q.bx(top[0]-.1,0,top[2]-.5,.9,1.4,1.0,'#7e8279');
      q.V([0,-2.6,0],[0,2.6,0],.7,dk);q.bx(3.3,0,-1.0,3.0,4.0,2.4,'#6d7266');for(const e of[-1,1])q.V([0,e*1.6,0],[2.4,e*1.6,.3],.5,gn);q.mesh(H,.6,.35,1,.18);this.arm.push(H);for(const e of[-1,1])bx(Math.cos(a)*9.2-Math.sin(a)*e*2.9,Math.sin(a)*9.2+Math.cos(a)*e*2.9,0,1.3,1.3,1.8,'#565b50')}
    // two service gantries, already lowered to the north and south
    for(const e of[-1,1]){const Y=y=>e*(12.5+y),z=2.2;for(const x of[-3.2,3.2]){for(const h of[0,4.2]){L([x,Y(0),z+h*.6],[x*.8,Y(27),z+.4+h*.55],.34,gn)}}for(let k=0;k<11;k++){const y=k*2.7,r=1-.2*k/11,b=y+2.7,q=1-.2*(k+1)/11,zt=z+2.52-.02*k;for(const s of[-1,1]){L([s*3.2*r,Y(y),k%2?z:zt],[s*3.2*q,Y(b),k%2?zt:z],.18,g2);L([s*3.2*r,Y(y),z],[s*3.2*r,Y(y),zt],.18,g2)}L([-3.2*r,Y(y),z],[3.2*r,Y(y),z],.2,g2);L([-3.2*r,Y(y),zt],[3.2*r,Y(y),zt],.2,g2)}
      // half-round working platforms, now standing on edge
      for(const[y,r]of[[5,5.4],[11,5],[17,4.3],[22.5,3.6],[26.6,3.1]])for(let k=0;k<9;k++){const a=PI*k/9,b=PI*(k+1)/9,p=q=>[Math.cos(q)*r,Y(y),z+2.6+Math.sin(q)*r*.92];L(p(a),p(b),.3,ye);L(p(a),[Math.cos(a)*r*.62,Y(y),z+2.6+Math.sin(a)*r*.55],.16,g2);L([p(a)[0],Y(y+.95),p(a)[2]],[p(b)[0],Y(y+.95),p(b)[2]],.1,ye)}
      bx(0,Y(-1.6),0,9.4,2.8,2.1,'#5a6052');bx(0,Y(16),0,5,1.2,2.2,'#6b6e63')}
    // the cable mast swings away shortly before ignition
    {const G=this.mast=new THREE.Group(),q=set();G.position.set(-10.2*m,5.4*m,.6*m);S.add(G);const n=12;for(let k=0;k<n;k++){const z0=k*2.05,z1=z0+2.05,w=(z)=>.95-.5*z/24.6;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){q.V([a*w(z0),b*w(z0),z0],[a*w(z1),b*w(z1),z1],.17,gn);q.V([a*w(z0),b*w(z0),z0],[-b*w(z1),a*w(z1),z1],.1,g2)}}q.V([0,0,24.6],[3.4,-1.8,25.4],.3,gn);q.V([.5,.4,0],[.45,.3,24.6],.24,'#23241f');q.mesh(G,.6,.35,1,.18)}
    // floodlight masts and lightning rods, buildings and the rails, where the map has them
    for(const[x,y]of[[91,-99],[-107,-76],[-116,73],[92,95],[-22,60]]){const h=45;for(let k=0;k<11;k++){const z0=h*k/11,z1=h*(k+1)/11,w=z=>2.3-1.8*z/h;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){L([x+a*w(z0),y+b*w(z0),z0],[x+a*w(z1),y+b*w(z1),z1],.26,st);L([x+a*w(z0),y+b*w(z0),z0],[x-b*w(z1),y+a*w(z1),z1],.13,st)}}bx(x,y,h,3.4,3.4,.3,dk);L([x,y,h],[x,y,h+11],.14,st);for(const e of[-1.2,0,1.2])lamp(S,x+e,y+(y>0?-1.4:1.4),h+1.2)}
    for(const[x,y,w,d,a]of BLD){const h=w*d>900?7.5:w*d>300?5.2:3.4,q=set();const G=new THREE.Group();G.position.set((x-2)*m,(y+3)*m,0);G.rotation.z=a;S.add(G);q.bx(0,0,0,w,d,h,['#b7ae9a','#a99f8c','#c4bcaa'][(w*7|0)%3]);q.bx(0,0,h,w+.5,d+.5,.3,'#6e6a61');for(const s of[-1,1])for(let i=0;i<Math.floor(w/4);i++)q.bx(-w/2+2.4+i*4,s*(d/2+.02),h*.36,1.3,.08,1.3,'#2f3a40');q.mesh(G,.85,.05,.8,.05)}
    // covered observation periscopes and bunker mound to the north
    {const g=new THREE.SphereGeometry(20*m,40,14,0,7,0,PI/2),h=add(S,g,std('#a08f72',.98,0,1),4,204,-2,PI/2);h.scale.y=.22;for(const x of[-6,4,14])L([x,200,0],[x,200,6.2],.35,dk)}
    o.mesh(S,.72,.25,1,.12)}
  // t: seconds from liftoff
  swing(t){const k=Math.min(1,Math.max(0,(t-.35)/3.4)),f=k*k*(3-2*k),b=t>3.75&&t<6?.05*Math.exp(-(t-3.75)*2)*Math.cos((t-3.75)*9):0;for(const a of this.arm)a.rotation.y=f*1.02+b;this.mast.rotation.y=-sm(-34,-20,t)*.62}
  field(){ // a dry tree belt and a track beside the ploughed land, as on any Volga steppe field
    const S=this.fd=new THREE.Group();this.base.add(S);const R=rnd(31),n=560,B=[];for(let i=0;i<n;i++){const u=i/n*1500-750,x=u*.34-260*.94+(R()-.5)*7,y=u*.94+260*.34*1+(R()-.5)*7,h=3+R()*4.5;const br=(p,d,l,r,k)=>{const q=[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l];B.push([p,q,r]);if(k<3)for(let j=0;j<(k?2:4);j++)br(q,[d[0]*.55+(R()-.5)*1.1,d[1]*.55+(R()-.5)*1.1,Math.abs(d[2])*.6+R()*.5],l*.66,r*.6,k+1)};br([x,y,0],[0,0,1],h*.32,.13,0)}
    const I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#5b5046',roughness:1}),B.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),d=new THREE.Vector3(),p=new THREE.Vector3(),s=new THREE.Vector3();B.forEach(([a,b,r],i)=>{d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=d.length();Q.setFromUnitVectors(Z,d.normalize());M.compose(p.set((a[0]+b[0])/2*m,(a[1]+b[1])/2*m,(a[2]+b[2])/2*m),Q,s.set(r*m,r*m,l*m));I.setMatrixAt(i,M)});I.frustumCulled=false;S.add(I)}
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
