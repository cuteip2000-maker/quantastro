// The launch scene: LC-41 rebuilt from 1977 photos on USGS aerial imagery, volumetric exhaust, and a physical sky.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
const m=.01, DECK=8, ZMAX=60000; // the launch deck stands 8 m above the surrounding ground
export const LVL={};
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};
export const skins={
  srm:()=>canvasTex(512,1024,(g,w,h,R)=>{g.fillStyle='#e9e7e1';g.fillRect(0,0,w,h);grime(g,w,h,R,260,.07);for(let i=1;i<6;i++){const y=h*i/6;g.fillStyle='#3b3633';g.fillRect(0,y-3,w,5);g.fillStyle='#8f2a20';g.fillRect(0,y+4,w,3);g.fillStyle='#c9c5bd';g.fillRect(0,y-12,w,7)}g.fillStyle='#d3cfc7';g.fillRect(w*.24,0,w*.035,h)}),
  core:()=>canvasTex(512,2048,(g,w,h,R)=>{g.fillStyle='#a9a69d';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=h/22){g.fillStyle=`rgba(${R()<.5?'70,66,58':'225,222,212'},${.1+R()*.22})`;g.fillRect(0,y,w,h/22);g.fillStyle='#00000040';g.fillRect(0,y,w,2)}for(let i=0;i<26;i++){g.fillStyle='#0000001c';g.fillRect(i*w/26,0,1.5,h)}grime(g,w,h,R,420,.12);
    for(let i=0;i<4;i++){g.fillStyle='#191817';g.fillRect(0,h*.052+i*h*.0165,w,h*.0132)}g.fillStyle='#565b5e';g.fillRect(w*.1,h*.0,w*.16,h*.05);g.fillRect(w*.62,h*.012,w*.12,h*.03);g.fillStyle='#e6e3da';g.fillRect(w*.3,h*.006,w*.05,h*.02)}),
  s2:()=>canvasTex(512,512,(g,w,h,R)=>{g.fillStyle='#b9a184';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=h/9){g.fillStyle=`rgba(${['90,70,52','214,205,190','70,74,78'][R()*3|0]},${.25+R()*.35})`;g.fillRect(0,y,w,h/9)}g.fillStyle='#4b5054';g.fillRect(0,h*.3,w*.34,h*.12);g.fillRect(w*.55,h*.62,w*.2,h*.2);g.fillStyle='#e8e5dc';g.fillRect(w*.4,h*.12,w*.07,h*.08);grime(g,w,h,R,240,.14)}),
  css:()=>canvasTex(1024,512,(g,w,h,R)=>{const k=g.createLinearGradient(0,0,w,0);g.fillStyle='#bfc1c2';g.fillRect(0,0,w,h);for(let i=0;i<128;i++){g.fillStyle=i%2?'#d9dbdc':'#a3a6a8';g.fillRect(i*w/128,0,w/256,h)}for(let y=0;y<=h;y+=h/6){g.fillStyle='#7f8284';g.fillRect(0,y-2,w,4)}g.fillStyle='#e8e7e2';g.fillRect(w*.2,h*.36,w*.045,h*.11);g.fillStyle='#8d2b22';g.fillRect(w*.205,h*.62,w*.03,h*.05);g.fillStyle='#2a2a2b';g.fillRect(w*.7,h*.2,w*.03,h*.07);grime(g,w,h,R,160,.1)}),
  white:()=>canvasTex(512,512,(g,w,h,R)=>{g.fillStyle='#efede7';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle='#0000001e';g.fillRect(i*w/8,0,2,h)}g.fillStyle='#262626';for(let i=0;i<4;i++)g.fillRect(w*(.08+i*.25),h*.12,w*.04,h*.1);g.fillStyle='#00000030';g.fillRect(0,h*.5,w,3);g.fillRect(0,h*.88,w,4);grime(g,w,h,R,120,.08)}),
  steel:()=>canvasTex(512,512,(g,w,h,R)=>{g.fillStyle='#d4d7d9';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=h/12){g.fillStyle='#8a8f93';g.fillRect(0,y,w,2);g.fillStyle=`rgba(120,126,132,${R()*.3})`;g.fillRect(0,y,w,h/12)}})};

export class Launch{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.5;this.build();this.pipeline()}
  async load(tex,trees){await Promise.all(['near','mid','far'].flatMap(k=>['','_sea'].map(async s=>{const t=await tex('lc41_'+k+s);if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;if(s)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;this.gmat.uniforms[k+s].value=t}})));this.plant(trees)}
  build(){
    // ground: three nested image layers, 1 m, 6 m and 60 m per pixel
    const g=new THREE.PlaneGeometry(1200,1200,160,160),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*600*Math.pow(Math.abs(v)/600,1.7),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710-DECK*m)}
    const W=new THREE.DataTexture(new Uint8Array([120,130,110,255]),1,1);W.needsUpdate=true;
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:{near:{value:W},mid:{value:W},far:{value:W},near_sea:{value:W},mid_sea:{value:W},far_sea:{value:W},ok:{value:0},sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},time:{value:0},fire:{value:new THREE.Vector4()},day:{value:1}},
      vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D near,mid,far,near_sea,mid_sea,far_sea;uniform vec3 sun,eye;uniform vec4 fire;uniform float time,day;varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float wave(vec2 p){float s=0.,a=.5;vec2 d=vec2(1.,.25);for(int i=0;i<4;i++){s+=a*vn(p+d*time*.9);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1;float R=max(abs(km.x),abs(km.y));float n=smoothstep(.99,.86,R),d=smoothstep(8.95,7.6,R);
        vec2 un=km/2.+.5,ud=km/18.+.5,uf=km/120.+.5;
        vec3 c=mix(mix(texture2D(far,uf).rgb,texture2D(mid,ud).rgb,d),texture2D(near,un).rgb,n);float s=mix(mix(texture2D(far_sea,uf).r,texture2D(mid_sea,ud).r,d),texture2D(near_sea,un).r,n);
        vec3 V=eye-P;float D=length(V);V/=D;vec2 M=P.xy*100.; // metres
        float near1=1.-smoothstep(30.,190.,D),near2=1.-smoothstep(6.,45.,D);c*=1.+(vn(M*1.1)*.6+vn(M*2.9)*.4-.5)*.5*near1+(vn(M*9.)-.5)*.5*near2+(vn(M*.23)-.5)*.22;
        vec3 L=vec3(1.18,1.06,.9)*max(sun.z,0.)*1.75+vec3(.30,.38,.50);vec3 o=c*L*day;
        if(s>.02){float e=1.5,k=1./(1.+D*.012);float a=wave(M*.11),b=wave((M+vec2(e,0.))*.11),q=wave((M+vec2(0.,e))*.11);vec3 N=normalize(vec3((a-b)*2.2*k,(a-q)*2.2*k,1.));float F=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.);
          float g=pow(max(dot(reflect(-V,N),sun),0.),90.*k+22.);vec3 w=c*vec3(.55,.7,.75)*L*.75*(.85+.3*a)*day+mix(vec3(.20,.32,.5),vec3(.62,.72,.82),pow(clamp(1.-abs(V.z),0.,1.),4.))*F*.8*day+vec3(1.,.9,.72)*g*1.3*day;
          float foam=smoothstep(.12,.5,s)*(1.-smoothstep(.5,.95,s))*smoothstep(.45,.7,vn(vec2(M.x*.05-time*.25,M.y*.02)));o=mix(o,mix(w,vec3(1.)*day,foam*.7*step(D,60.)),smoothstep(.35,.65,s));}
        vec3 f=fire.xyz-P;float fd=dot(f,f);o+=c*vec3(1.,.55,.22)*fire.w*max(f.z,.02)/sqrt(fd)/(fd+.12);
        float A=1.-smoothstep(38.,58.,length(km));gl_FragColor=vec4(o,A);if(A<.003)discard;}`});
    const G=this.ground=new THREE.Mesh(g,this.gmat);G.renderOrder=-2;G.frustumCulled=false;this.base.add(G);
    this.structures()}
  structures(){
    const B=[],bx=(x,y,z,w,d,h,c)=>B.push([[x,y,z+h/2],[w,d,h],null,c]),V=(a,b,w,c)=>B.push([[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[w,w,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])],[b[0]-a[0],b[1]-a[1],b[2]-a[2]],c]);
    const red='#6e2f24',dk='#3a2723',gr='#8c8a84',con='#aaa59a',lt='#cfcbc0';
    const truss=(x,y,wx,wy,z0,z1,n,w,c,stairs)=>{const q=[[x-wx,y-wy],[x+wx,y-wy],[x+wx,y+wy],[x-wx,y+wy]],dz=(z1-z0)/n;for(let i=0;i<=n;i++){const z=z0+i*dz;for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4];V([...a,z],[...b,z],w*.7,c);if(i<n){V([...a,z],[...a,z+dz],w,c);(i+k)%2?V([...a,z],[...b,z+dz],w*.6,c):V([...b,z],[...a,z+dz],w*.6,c)}}
      if(stairs&&i<n){const s=i%2?1:-1;V([x-wx*.5,y-s*wy*.8,z],[x-wx*.5,y+s*wy*.8,z+dz],.55,c);bx(x,y,z,wx*1.9,wy*1.9,.12,dk);for(const e of[-1,1])V([x+e*wx,y-wy,z+1.1],[x+e*wx,y+wy,z+1.1],.07,c)}}};
    // umbilical tower: stair truss, clad elevator tower, twin concrete masts with steel tops (from the 1977 roll-out photo)
    truss(-27,0,3.4,4.4,0,56,14,.42,red,1);truss(-13,-4.6,1.5,1.5,33,50,4,.32,red);truss(-13,4.6,1.5,1.5,33,50,4,.32,red);
    for(let i=0;i<14;i++)V([-15,-3,i*4],[-15,3,i*4+4],.25,dk);V([-13,-4.6,50],[-13,4.6,50],.6,red);for(const z of[9,17,25,33,41])V([-13,-4.6,z],[-13,4.6,z],.45,gr);
    for(const[y,z]of[[-1.5,19],[1.6,26.5],[-1.2,33],[1.2,40]])V([-12,y,z],[-7.4,y*.6,z-1.6],.5,dk);
    for(let i=0;i<6;i++){bx(-33.4,0,6+i*5,3,2.6,.25,red);bx(-33.6,0,6.3+i*5,1,1.6,1.3,dk)}
    // mobile service tower, rolled back
    for(const y of[36,64])truss(-150,y,9,5,-6,72,12,.6,'#87857e');for(const z of[58,65,72])for(const x of[-159,-141])V([x,41,z],[x,59,z],.8,'#87857e');bx(-150,50,58,18,18,9,'#a5a39b');bx(-150,36,20,12,8,26,'#9b9a92');
    // lattice masts and lights
    for(const[x,y,h]of[[-40,-74,96],[-62,80,96],[70,82,96]]){truss(x,y,.7,.7,-DECK,h,30,.16,'#8a2d1f')}
    for(const[x,y]of[[40,-26],[24,-52],[52,18],[-12,-56],[12,50]]){V([x,y,-DECK],[x,y,14],.3,'#5b5a56');for(let k=0;k<3;k++)bx(x+Math.cos(k*2.1)*1,y+Math.sin(k*2.1)*1,14,.9,.9,.9,lt)}
    // mound walls, tanks, sheds, pipes
    bx(0,-36,-DECK,64,3,9.4,con);bx(0,37,-DECK,64,3,9.4,con);bx(40,0,-DECK,3,20,10.5,con);
    for(const[x,y,w,d,h]of[[84,-6,12,6,3.4],[60,40,18,8,4],[-60,-60,20,12,6],[-92,-34,30,14,7],[98,10,16,7,3.6],[-110,-90,40,18,8]])bx(x,y,-DECK,w,d,h,'#b9b5aa');
    for(let i=0;i<14;i++)bx(46+i*4,-62,-DECK,.3,.3,2.4,gr);V([44,-62,-5.6],[104,-62,-5.6],.7,lt);V([44,-63.2,-5.9],[104,-63.2,-5.9],.4,gr);
    for(let i=0;i<60;i++){const a=i/60*6.283;V([Math.cos(a)*170,Math.sin(a)*170,-DECK],[Math.cos(a)*170,Math.sin(a)*170,-DECK+2.6],.14,gr)}
    bx(-6650,300,-DECK,158,218,160,'#d8d6cf');bx(-6572,300,-DECK,3,30,140,'#6f7276');bx(-6572,240,-DECK,3,24,140,'#6f7276');bx(-6560,120,-DECK,80,60,22,'#c9c7c0'); // Vehicle Assembly Building, 6.6 km west
    const I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.82,metalness:.12}),B.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),v=new THREE.Vector3(),s=new THREE.Vector3(),o=new THREE.Vector3(),C=new THREE.Color();
    B.forEach((b,i)=>{b[2]?Q.setFromUnitVectors(Z,v.set(...b[2]).normalize()):Q.identity();M.compose(o.set(...b[0]).multiplyScalar(m),Q,s.set(...b[1]).multiplyScalar(m));I.setMatrixAt(i,M);I.setColorAt(i,C.set(b[3]))});I.castShadow=I.receiveShadow=true;I.frustumCulled=false;this.base.add(I);
    const add=(g,mat,x,y,z,rx=0,ry=0,rz=0)=>{const h=new THREE.Mesh(g,mat);h.position.set(x*m,y*m,z*m);h.rotation.set(rx,ry,rz);h.castShadow=h.receiveShadow=true;this.base.add(h);return h};
    const S=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0});
    const conc=canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#a8a399';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${R()<.6?'60,54,46':'230,226,214'},${R()*.12})`;g.beginPath();g.arc(R()*w,R()*h,R()*26,0,7);g.fill()}g.strokeStyle='#00000038';g.lineWidth=2;for(let i=0;i<=12;i++){g.beginPath();g.moveTo(i*w/12,0);g.lineTo(i*w/12,h);g.moveTo(0,i*h/12);g.lineTo(w,i*h/12);g.stroke()}const k=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.22);k.addColorStop(0,'#1a1512d0');k.addColorStop(1,'#1a151200');g.fillStyle=k;g.fillRect(0,0,w,h)});
    const cm=new THREE.MeshStandardMaterial({map:conc,roughness:.95,metalness:0});
    add(new THREE.BoxGeometry(76*m,70*m,DECK*m),cm,0,0,-DECK/2-.05);
    const ramp=new THREE.BoxGeometry(90*m,22*m,.5*m);add(ramp,cm,-80,0,-DECK/2+.1,0,-Math.asin(DECK/90),0);
    for(const y of[-4.6,4.6]){const g=new THREE.CylinderGeometry(1.9*m,3.4*m,34*m,4,1);g.rotateY(Math.PI/4);add(g,S('#a59f92'),-13,y,17,Math.PI/2)}
    const rib=canvasTex(512,1024,(g,w,h,R)=>{g.fillStyle='#5d3a31';g.fillRect(0,0,w,h);for(let i=0;i<64;i++){g.fillStyle=i%2?'#6f473c':'#462a24';g.fillRect(i*w/64,0,w/128,h)}g.fillStyle='#d8d3c6';g.font='bold 26px sans-serif';for(let i=1;i<=14;i++)g.fillText(i,30,h-i*h/14+34);grime(g,w,h,R,200,.12)});
    add(new THREE.BoxGeometry(6*m,8*m,57*m),new THREE.MeshStandardMaterial({map:rib,roughness:.8,metalness:.2}),-19.6,0,28.5).geometry.rotateX(0);
    const tank=(x,y,r,l,rz=0)=>{const g=new THREE.CapsuleGeometry(r*m,l*m,8,24);add(g,S('#e6e3da',.5),x,y,-DECK+r+1.2,0,0,rz)};tank(50,-58,1.5,9,Math.PI/2);tank(66,-58,1.5,9,Math.PI/2);tank(70,12,1.6,8);
    const sign=canvasTex(1024,256,(g,w,h,R)=>{g.fillStyle='#d9d5c9';g.fillRect(0,0,w,h);g.fillStyle='#26282b';g.font='bold 84px "Arial Narrow",Arial,sans-serif';g.fillText('LAUNCH COMPLEX 41',50,155,924);grime(g,w,h,R,90,.15)});
    add(new THREE.BoxGeometry(34*m,.4*m,7.4*m),[S('#bdb8ac'),S('#bdb8ac'),S('#bdb8ac'),S('#bdb8ac'),S('#bdb8ac'),S('#bdb8ac')],56,-38,-DECK+3.7);
    const sg=new THREE.PlaneGeometry(34*m,7.4*m);add(sg,new THREE.MeshStandardMaterial({map:sign,roughness:.9}),56,-38.4,-DECK+3.7,Math.PI/2)}
  plant(L){const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,R=rnd(5),k={};for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();k[q]??=.72+R()*.5;p.setXYZ(i,p.getX(i)*k[q],p.getY(i)*k[q],p.getZ(i)*k[q])}g.computeVertexNormals();
    const I=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:1,metalness:0,flatShading:true}),L.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),o=new THREE.Vector3(),s=new THREE.Vector3(),C=new THREE.Color();
    L.forEach(([x,y,h,r,G,b],i)=>{Q.setFromEuler(E.set(R()*6,R()*6,R()*6));const w=h*(.75+R()*.5);M.compose(o.set(x*m,y*m,(-DECK+h*.42)*m),Q,s.set(w*m,w*m,h*.72*m));I.setMatrixAt(i,M);I.setColorAt(i,C.setRGB(r/255*.8,G/255*.86,b/255*.7,THREE.SRGBColorSpace))});I.frustumCulled=false;this.trees=I;this.base.add(I)}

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
      eye:{value:new THREE.Vector3()},sunL:{value:new THREE.Vector3()},t:{value:0},noz:{value:new THREE.Vector3()},cosS:{value:1},on:{value:0},up:{value:new THREE.Vector3()},sun:{value:new THREE.Vector3()},h0:{value:0},air:{value:1},day:{value:1},px:{value:new THREE.Vector2()}};
    const VS=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
    const COM=`precision highp float;precision highp sampler3D;varying vec2 uv0;uniform sampler2D dep;uniform mat4 iP;uniform mat3 iV;uniform float far;uniform vec3 fwd;
      vec3 ray(){vec4 q=iP*vec4(uv0*2.-1.,0.,1.);return normalize(iV*(q.xyz/q.w));}
      float dist(vec3 d){float z=texture2D(dep,uv0).r;if(z>.99999)return 1e12;return(exp2(z*log2(far+1.))-1.)/max(1e-4,dot(d,fwd));}`;
    const SM=COM+`uniform sampler3D n3;uniform highp sampler2D tr;uniform mat3 toL;uniform vec3 eye,sunL,noz;uniform float t,cosS,day;
      vec4 T(float z){float u=sqrt(clamp(z/${ZMAX}.,0.,1.))*511.;int i=int(min(u,510.));return mix(texelFetch(tr,ivec2(i,0),0),texelFetch(tr,ivec2(i+1,0),0),u-float(i));}
      float gapD;float back; // metres behind the nozzles
      vec4 field(vec3 p,out float rad){ // xyz: noise coordinates, w: signed distance to the plume surface
        float z=max(p.z,0.);vec4 c=T(min(z,noz.z));float age=max(t-c.z,0.),wide=1.+z/9000.;vec2 w=vec2(-.8,.5)*age*min(z*.004,2.5);
        float s=max(noz.z-p.z,0.)/cosS;float R=4.4+min(.19*s,16.)*wide+(6.*sqrt(max(age-.4,0.))+.35*age)*wide;vec2 q=p.xy-c.xy-w;float r=length(q)*cosS;float d=r-R;
        if(p.z>noz.z)d=max(d,length(p-noz)-4.);back=s;rad=R;vec3 n=vec3(q/R*.42,c.w*.42+t*.02);
        float a=max(t,0.),k=1.-exp(-a*.16),G=12.+185.*k,H=8.+50.*(1.-exp(-a*.12));vec3 g=vec3(p.xy-vec2(6.*k,0.),p.z+8.);vec2 e=vec2(G*.8,G*1.2);float l=length(g.xy/e);float top=max(4.,H*max(.35,1.05-.55*l*l));float dg=(length(vec3(g.xy/e,g.z/top))-1.)*min(top,G)*.62;
        float rg=min(H*.75,G*.5);gapD=min(d-rad*.5,dg-rg*.5);if(dg/rg<d/rad){d=dg;rad=rg;n=vec3(g.xy/(G*.62+18.),g.z/52.-a*.03+l*.3);back=1e3;}
        return vec4(n,d);}
      float dens(vec4 f,float rad,bool fine){float L=rad*.62;float e=-f.w/L;if(e<-.75)return 0.;vec3 q=f.xyz;vec4 a=texture(n3,q);float n=a.r*.6+a.g*.28+a.b*.12;if(fine){vec4 b=texture(n3,q*3.7+.3);n=n*.8+(b.r*.5+b.g*.3+b.b*.2)*.2;}return smoothstep(0.,.22,e+(n-.56)*1.9);}
      void main(){vec3 dw=ray(),d=toL*dw;float tm=dist(dw)*100.;tm=min(tm,1.5e5);if(d.z<-1e-5)tm=min(tm,(eye.z+8.)/-d.z);
        float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float x=0.,A=1.;vec3 C=vec3(0.);float old=exp(-max(t-110.5,0.)/40.);
        vec3 sc=mix(vec3(1.,.72,.45),vec3(1.,.93,.84),clamp(sunL.z*2.6+eye.z/2e4,0.,1.))*2.5*day;float mu=dot(d,sunL),ph=.55+.75*pow(max(mu,0.),6.)+.25*mu*mu;
        for(int i=0;i<140;i++){vec3 p=eye+d*x;if(x>tm||A<.012||p.z>noz.z+60.&&d.z>=0.)break;float rad;vec4 f=field(p,rad);float gap=gapD;
          if(gap>0.){x+=max(gap*.72,.8+x*.014)+(i==0?h*2.:0.);continue;}
          float st=clamp(rad*.13,.7,60.)*(.75+.5*h)*(1.+x*.0006);float bk=back,D=dens(f,rad,x<rad*60.);
          if(D>.004){float age=clamp(rad/26.,.2,8.);float k=D*min(.34,2.6/rad+.02)*old/(1.+p.z/9000.);
            float sh=0.,ls=rad*.22;for(int j=1;j<5;j++){float r2;vec4 g=field(p+sunL*ls,r2);sh+=dens(g,r2,false)*ls*.6;ls*=1.9;}
            float bz=min(.34,2.6/rad+.02);float lit=exp(-sh*bz*.5)*.78+exp(-sh*bz*.09)*.22;
            float hot=bk<900.?exp(-bk/52.)*smoothstep(.0,.55,-f.w/rad+.32):0.;vec3 q=p-noz;float gl=exp(-length(q)/85.);
            vec3 alb=mix(vec3(.93,.90,.86),vec3(.80,.70,.58),bk>=900.?.45*exp(-max(p.z,0.)/22.):0.);
            vec3 e=alb*(sc*lit*ph*.62+vec3(.34,.42,.55)*day*(.55+.45*clamp(p.z/30.,0.,1.)))+alb*vec3(1.,.50,.17)*gl*2.4*step(t,110.5)+mix(vec3(1.,.42,.10),vec3(1.,.86,.60),hot)*hot*11.*step(t,110.5);
            float a=1.-exp(-k*st*(1.+hot*2.));C+=A*a*e;A*=1.-a;}
          x+=st;}
        gl_FragColor=vec4(C,A);}`;
    const FX=COM+`uniform sampler2D col,smk;uniform vec3 up,sun;uniform float h0,air,day,on;uniform vec2 px;const float R=6371.,H=95.;const vec3 bR=vec3(5.8e-3,13.5e-3,33.1e-3);const float bM=5.2e-3;
      float km(float c){return 1./(max(c,0.)+.025*exp(-11.*max(c,0.)));}
      void main(){vec3 d=ray();vec3 c=texture2D(col,uv0).rgb;float s1=dist(d)*.1;
        if(air>.001){float r0=R+h0,mu=dot(d,up),e=h0*(2.*R+h0),b=r0*mu,g=e-H*(2.*R+H),q=b*b-g;
          if(q>0.){q=sqrt(q);float a=max(0.,-b-q),z=min(-b+q,s1);float qg=b*b-e;if(s1>1e9&&qg>0.&&b<0.&&h0>0.)z=min(z,-b-sqrt(qg));
            if(z>a){vec3 S=vec3(0.),Mi=vec3(0.),od=vec3(0.);float L=z-a,p=a;for(int i=1;i<=18;i++){float f=float(i)/18.;float n=a+L*f*f;float ds=n-p,s=.5*(n+p);p=n;float x=e+2.*r0*mu*s+s*s;float r=sqrt(R*R+x);float h=max(0.,x/(r+R));vec3 u=(up*r0+d*s)/r;float cs=dot(u,sun);
                float dr=exp(-h/8.)*ds,dm=exp(-h/1.2)*ds;od+=.5*(bR*dr+bM*1.1*dm);float k=km(cs);vec3 T=exp(-od-(bR*8.*exp(-h/8.)+bM*1.2*exp(-h/1.2))*k)*smoothstep(-.12,.02,cs);S+=T*dr;Mi+=T*dm;od+=.5*(bR*dr+bM*1.1*dm);}
              float m=dot(d,sun);vec3 I=13.*(S*bR*.0597*(1.+m*m)+Mi*bM*.0796*.4224*(1.+m*m)/pow(1.5776-1.52*m,1.5));I+=S*bR*.55; // last term: light scattered more than once
              c=mix(c,c*exp(-od)+I,air);if(s1>1e9){float g2=smoothstep(.99988,.99996,m);c+=air*exp(-od)*vec3(1.,.95,.85)*g2*14.;}}}}
        if(on>.5){vec4 s=texture2D(smk,uv0);vec2 o=px*.7;s=s*.4+.15*(texture2D(smk,uv0+vec2(o.x,o.y))+texture2D(smk,uv0+vec2(-o.x,o.y))+texture2D(smk,uv0+vec2(o.x,-o.y))+texture2D(smk,uv0-o));c=c*s.a+s.rgb;}
        vec3 k=max(c-.55,0.);c=min(c,vec3(.55))+.45*(1.-exp(-k/.62));c=mix(c,vec3(1.),smoothstep(3.,14.,dot(max(k,0.),vec3(.33)))*.35);
        gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c)),1.);}`;
    const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));tri.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
    const q=f=>{const s=new THREE.Scene(),h=new THREE.Mesh(tri,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:U,depthTest:false,depthWrite:false,toneMapped:false}));h.frustumCulled=false;s.add(h);return s};
    this.sSm=q(SM);this.sFx=q(FX);this.ortho=new THREE.Camera()}
  setTrail(fn){const a=this.trail.image.data,ts=[];let z=0;for(let t=0;t<=110.5;t+=.25){const p=fn(t);ts.push([p[2]*1000,p[0]*1000,p[1]*1000,t])}let j=0,ze=0,pz=0;for(let i=0;i<512;i++){z=(i/511)**2*ZMAX;while(j<ts.length-2&&ts[j+1][0]<z)j++;const A=ts[j],B=ts[j+1],k=Math.min(1.5,Math.max(0,(z-A[0])/(B[0]-A[0]||1)));ze+=(z-pz)/(24*(1+z/6000));pz=z;a.set([A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+(B[3]-A[3])*k,ze],i*4)}this.trail.needsUpdate=true}
  size(w,h){this.A.setSize(w,h);const k=this.vol;this.B.setSize(Math.max(2,w*k|0),Math.max(2,h*k|0));this.u.px.value.set(1/(w*k),1/(h*k))}
  render(o){ // o: {t, up, sun (world), h0 km, air, smoke, eyeL (m), noz (m), slope, basis:[e,n,u]}
    const{gl,u,cam}=this;u.t.value=o.t;u.h0.value=o.h0;u.air.value=o.air;u.day.value=o.day;u.on.value=o.smoke?1:0;u.up.value.set(...o.up);u.sun.value.set(...o.sun);u.far.value=cam.far;
    u.iP.value.copy(cam.projectionMatrixInverse);u.iV.value.setFromMatrix4(cam.matrixWorld);cam.getWorldDirection(u.fwd.value);
    const[e,n,z]=o.basis;u.toL.value.set(...e,...n,...z);u.eye.value.set(...o.eyeL);u.noz.value.set(...o.noz);u.cosS.value=o.slope;u.sunL.value.set(...o.sun).applyMatrix3(u.toL.value);
    gl.setRenderTarget(this.A);gl.render(this.scene,cam);if(o.smoke){gl.setRenderTarget(this.B);gl.render(this.sSm,this.ortho)}gl.setRenderTarget(null);gl.render(this.sFx,this.ortho)}
}
