// The launch scene: Space Launch Complex 40 on the night of 15 October 1997, rebuilt from launch photos on USGS aerial imagery, volumetric exhaust, and a physical sky.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
const m=.01, DECK=8, ZMAX=60000; // the launch deck stands 8 m above the surrounding ground
export const LVL={};
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};
// skins painted after the launch-pad photographs of vehicle B-33
export const skins={
  srm:()=>canvasTex(512,1024,(g,w,h,R)=>{g.fillStyle='#e3ddcf';g.fillRect(0,0,w,h);grime(g,w,h,R,300,.06);for(const y of[.30,.64]){g.fillStyle='#f3f1ea';g.fillRect(0,h*y-9,w,18);g.fillStyle='#8f8a7e';g.fillRect(0,h*y-1,w,2)}g.fillStyle='#cfc8b8';g.fillRect(w*.24,0,w*.03,h);g.fillStyle='#bdb6a6';for(const y of[.12,.93])g.fillRect(0,h*y,w,3)}),
  core:()=>canvasTex(1024,2048,(g,w,h,R)=>{g.fillStyle='#d2c8b4';g.fillRect(0,0,w,h);const b=(a,z,c)=>{g.fillStyle=c;g.fillRect(0,h*a,w,h*(z-a))};b(0,.025,'#9b6a43');b(.055,.10,'#8c7a56');b(.10,.165,'#eeebe2');b(.165,.215,'#8f8468');b(.215,.33,'#eeebe2');
    for(let i=0;i<4;i++){const x=w*(.02+i*.25);g.fillStyle='#241f1c';g.fillRect(x+w*.02,h*.25,w*.06,h*.035);g.fillStyle='#5a2a22';g.fillRect(x+w*.10,h*.25,w*.07,h*.035)}
    b(.33,.60,'#cfc4ae');b(.60,.63,'#a5743f');b(.63,.66,'#efece3');b(.66,.685,'#a5743f');b(.685,.94,'#c3bda9');b(.94,1,'#e9e6dc');
    for(let i=0;i<9;i++){g.fillStyle=`rgba(80,72,58,${.05+R()*.14})`;const x=R()*w;g.beginPath();g.ellipse(x,h*(.72+R()*.18),20+R()*50,10+R()*16,0,0,7);g.fill()}
    for(let y=0;y<h;y+=h/30){g.fillStyle='#00000026';g.fillRect(0,y,w,2)}for(let i=0;i<20;i++){g.fillStyle='#00000012';g.fillRect(i*w/20,0,2,h)}
    for(const x of[.25,.75]){const X=w*x,Y=h*.348;g.fillStyle='#23283a';g.beginPath();g.arc(X,Y,26,0,7);g.fill();g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?10:25;g.lineTo(X+q*Math.cos(a),Y+q*Math.sin(a))}g.fill();g.fillStyle='#2b2a2a';g.font='bold 40px "Arial Narrow",Arial,sans-serif';g.textAlign='center';[...'US AIR FORCE'].forEach((c,i)=>g.fillText(c,X,h*.385+i*38))}
    grime(g,w,h,R,500,.08)}),
  s2:()=>canvasTex(512,512,(g,w,h,R)=>{g.fillStyle='#e9e6dd';g.fillRect(0,0,w,h);const b=(a,z,c)=>{g.fillStyle=c;g.fillRect(0,h*a,w,h*(z-a))};b(.0,.12,'#d8d5cb');b(.30,.42,'#85816f');b(.42,.6,'#efece4');b(.72,.86,'#9a8f72');b(.93,1,'#9b6a43');g.fillStyle='#7a3c28';g.fillRect(w*.55,h*.6,w*.05,h*.3);for(let i=0;i<16;i++){g.fillStyle='#0000001a';g.fillRect(i*w/16,0,2,h)}grime(g,w,h,R,200,.1)}),
  css:()=>canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#ecebe6';g.fillRect(0,0,w,h);for(let i=0;i<3;i++){g.fillStyle='#8b8b88';g.fillRect(w*i/3-2,0,5,h)}for(const y of[.18,.36,.52,.70,.86]){g.fillStyle='#b9b8b2';g.fillRect(0,h*y,w,3)}g.strokeStyle='#a3a29c';g.lineWidth=2;for(let i=0;i<14;i++){const x=R()*w,y=h*(.3+R()*.6);g.strokeRect(x,y,26+R()*60,24+R()*46)}g.fillStyle='#8f8f8a';for(let i=0;i<260;i++)g.fillRect(R()*w,h*(.18+R()*.8),3,3);grime(g,w,h,R,130,.05)}),
  steel:()=>canvasTex(512,512,(g,w,h,R)=>{g.fillStyle='#d4d7d9';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=h/12){g.fillStyle='#8a8f93';g.fillRect(0,y,w,2);g.fillStyle=`rgba(120,126,132,${R()*.3})`;g.fillRect(0,y,w,h/12)}})};

export class Launch{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.5;this.build();this.pipeline()}
  async load(tex){await Promise.all(['near','mid','far'].flatMap(k=>['','_sea'].map(async s=>{const t=await tex((k==='near'?'pad_':'lc41_')+k+s+(k==='near'?'.webp':'.jpg'));if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;if(s)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;this.gmat.uniforms[k+s].value=t}})))}
  build(){
    // ground: three nested image layers, 1 m, 6 m and 60 m per pixel
    const g=new THREE.PlaneGeometry(1200,1200,160,160),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*600*Math.pow(Math.abs(v)/600,1.7),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710-DECK*m)}
    const W=new THREE.DataTexture(new Uint8Array([120,130,110,255]),1,1);W.needsUpdate=true;
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:{near:{value:W},mid:{value:W},far:{value:W},near_sea:{value:W},mid_sea:{value:W},far_sea:{value:W},ok:{value:0},sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},time:{value:0},fire:{value:new THREE.Vector4()},day:{value:1},lamp:{value:1}},
      vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D near,mid,far,near_sea,mid_sea,far_sea;uniform vec3 sun,eye;uniform vec4 fire;uniform float time,day,lamp;varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float wave(vec2 p){float s=0.,a=.5;vec2 d=vec2(1.,.25);for(int i=0;i<4;i++){s+=a*vn(p+d*time*.9);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1;float R=max(abs(km.x),abs(km.y));float n=smoothstep(.99,.80,R),d=smoothstep(6.4,5.2,R);
        vec2 un=km/2.+.5,ud=(km+vec2(.567,-2.35))/18.+.5,uf=(km+vec2(.567,-2.35))/120.+.5;
        vec3 c=mix(mix(texture2D(far,uf).rgb,texture2D(mid,ud).rgb,d),texture2D(near,un).rgb,n);float s=mix(mix(texture2D(far_sea,uf).r,texture2D(mid_sea,ud).r,d),texture2D(near_sea,un).r,n);
        vec3 V=eye-P;float D=length(V);V/=D;vec2 M=P.xy*100.; // metres
        float near1=1.-smoothstep(30.,190.,D),near2=1.-smoothstep(6.,45.,D);c*=1.+(vn(M*1.1)*.6+vn(M*2.9)*.4-.5)*.5*near1+(vn(M*9.)-.5)*.5*near2+(vn(M*.23)-.5)*.22;
        vec3 L=vec3(1.18,1.06,.9)*max(sun.z,0.)*1.75+vec3(.30,.38,.50);vec3 o=c*L*day;
        if(s>.02){float e=1.5,k=1./(1.+D*.012);float a=wave(M*.11),b=wave((M+vec2(e,0.))*.11),q=wave((M+vec2(0.,e))*.11);vec3 N=normalize(vec3((a-b)*2.2*k,(a-q)*2.2*k,1.));float F=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.);
          float g=pow(max(dot(reflect(-V,N),sun),0.),90.*k+22.);vec3 w=c*vec3(.55,.7,.75)*L*.75*(.85+.3*a)*day+mix(vec3(.20,.32,.5),vec3(.62,.72,.82),pow(clamp(1.-abs(V.z),0.,1.),4.))*F*.8*day+vec3(1.,.9,.72)*g*1.3*day;
          float foam=smoothstep(.12,.5,s)*(1.-smoothstep(.5,.95,s))*smoothstep(.45,.7,vn(vec2(M.x*.05-time*.25,M.y*.02)));o=mix(o,mix(w,vec3(1.)*day,foam*.7*step(D,60.)),smoothstep(.35,.65,s));}
        float lp=exp(-dot(M,M)/2600.)*.55;for(int i=0;i<6;i++){vec2 q=M-(i==0?vec2(42.,-78.):i==1?vec2(-34.,-84.):i==2?vec2(-88.,-14.):i==3?vec2(86.,16.):i==4?vec2(30.,82.):vec2(-40.,88.));lp+=.16*exp(-dot(q,q)/260.);}o+=c*vec3(1.,.86,.62)*lp*lamp;vec3 f=fire.xyz-P;float fd=dot(f,f);o+=c*vec3(1.,.55,.22)*fire.w*max(f.z,.02)/sqrt(fd)/(fd+.12);
        float A=1.-smoothstep(38.,58.,length(km));gl_FragColor=vec4(o,A);if(A<.003)discard;}`});
    const G=this.ground=new THREE.Mesh(g,this.gmat);G.renderOrder=-2;G.frustumCulled=false;this.base.add(G);
    this.structures()}
  structures(){ // laid out after NASA's night photographs of vehicle B-33 on 14 and 15 October 1997. Boosters lie along x, the photographs look from the south (-y)
    const B=[],C=[],LAMPS=[],F=-4,G=-DECK; // F: concrete floor, G: surrounding ground; z = 0 is the foot of the rocket
    const bx=(x,y,z,w,d,h,c)=>B.push([[x,y,z+h/2],[w,d,h],null,c]),bar=(L,a,b,w,c)=>L.push([[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[w,w,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])],[b[0]-a[0],b[1]-a[1],b[2]-a[2]],c]),V=(a,b,w,c)=>bar(B,a,b,w,c),P=(a,b,w,c)=>bar(C,a,b,w,c),light=(x,y,z,k=1,w=0)=>LAMPS.push([x,y,z,k,w]);
    const side='#66737a',rib='#808d93',cream='#d2c6a4',steel='#8f9492',dk='#4b4d4c',con='#a39d90',pipe='#8b989c',lt='#d8d6cc';
    const rail=(x0,y0,x1,y1,z,c=lt)=>{const n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/1.4));for(const h of[.55,1.1])V([x0,y0,z+h],[x1,y1,z+h],.06,c);for(let i=0;i<=n;i++){const k=i/n,x=x0+(x1-x0)*k,y=y0+(y1-y0)*k;V([x,y,z],[x,y,z+1.1],.06,c)}};
    const lattice=(x,y,w0,w1,z0,z1,n,w,c,rot=0)=>{const cs=Math.cos(rot),sn=Math.sin(rot),q=(k,i)=>{const h=(w0+(w1-w0)*i/n)/2,a=[-h,h,h,-h][k%4],b=[-h,-h,h,h][k%4];return[x+a*cs-b*sn,y+a*sn+b*cs,z0+(z1-z0)*i/n]};
      for(let i=0;i<n;i++)for(let k=0;k<4;k++){V(q(k,i),q(k,i+1),w,c);V(q(k,i),q(k+1,i+1),w*.45,c);V(q(k+1,i),q(k,i+1),w*.45,c);V(q(k,i+1),q(k+1,i+1),w*.55,c)}};
    // ribbed enclosure of the umbilical tower: two wings with a working recess between them, facing the rocket
    const wall=(x0,x1,y0,y1,top)=>{const nz=9,dz=(top-F)/nz;for(let j=0;j<nz;j++){const z=F+j*dz;bx((x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,dz+.01,side);for(let x=x0+.2;x<x1;x+=.42){bx(x,y0-.06,z,.17,.12,dz,rib);bx(x,y1+.06,z,.17,.12,dz,rib)}for(let y=y0+.2;y<y1;y+=.42){bx(x0-.06,y,z,.12,.17,dz,rib);bx(x1+.06,y,z,.12,.17,dz,rib)}}for(const z of[top-.3,top*.66,top*.33])bx((x0+x1)/2,(y0+y1)/2,z,x1-x0+.3,y1-y0+.3,.22,side)};
    wall(-11.4,-5.4,7,16,46);wall(.9,5,7.6,16,44.5);wall(-5.4,.9,12.5,16,46);
    rail(-11.4,7,-5.4,7,46);rail(-11.4,7,-11.4,16,46);rail(-5.4,7,-5.4,12.5,46);rail(.9,7.6,5,7.6,44.5);for(const[x,y]of[[-10.6,7.6],[-6.2,8],[3,8.4]])V([x,y,46],[x,y,48.6],.12,dk),light(x,y,48.7,.8);
    // vertical pipes and cable trays on the corner
    for(let i=0;i<6;i++)P([-11.9-i*.17,6.5+i*.28,F],[-11.9-i*.17,6.5+i*.28,44+i*.3],i%2?.34:.5,pipe);for(let z=1;z<44;z+=5.6){bx(-12.3,7.1,z,1.7,1.9,.28,steel);V([-12.3,7.1,z],[-11.4,8.4,z+2],.16,steel)}
    // open stair tower
    for(let i=0,n=15,dz=(45-F)/n;i<=n;i++){const z=F+i*dz,X0=-17.2,X1=-13.2,Y0=8.2,Y1=13.6;bx((X0+X1)/2,(Y0+Y1)/2,z-.12,X1-X0,Y1-Y0,.12,dk);
      for(const[a,b,c,d]of[[X0,Y0,X1,Y0],[X1,Y0,X1,Y1],[X1,Y1,X0,Y1],[X0,Y1,X0,Y0]]){V([a,b,z],[c,d,z],.24,steel);rail(a,b,c,d,z,steel);if(i<n){V([a,b,z],[a,b,z+dz],.34,steel);i%2?V([a,b,z],[c,d,z+dz],.2,steel):V([c,d,z],[a,b,z+dz],.2,steel)}}
      if(i<n){const s=i%2;for(const x of[-15.9,-14.7])V([x,s?Y1-.6:Y0+.6,z],[x,s?Y0+.6:Y1-.6,z+dz],.16,steel);for(let j=1;j<11;j++){const k=j/11;bx(-15.3,(s?Y1-.6:Y0+.6)+(s?-1:1)*k*(Y1-Y0-1.2),z+k*dz,1.2,.3,.05,steel)}}
      light(X0+.5,Y0+.3,z+2.4,.55);if(i%2)light(X1-.4,Y1-.5,z+2.4,.5)}
    // cream umbilical mast: closed below, open truss above, swing arms and hoses to the Centaur
    bx(-4.6,6.6,F,2.1,1.7,34.5,cream);for(let z=0;z<30;z+=3)bx(-4.6,5.72,z,2.2,.1,.12,'#b3a887');
    for(let i=0;i<4;i++){const z=30.5+i*2.9,q=[[-5.6,5.8],[-3.6,5.8],[-3.6,7.4],[-5.6,7.4]];q.forEach((a,k)=>{const b=q[(k+1)%4];V([...a,z],[...a,z+2.9],.26,cream);V([...a,z+2.9],[...b,z+2.9],.22,cream);i%2?V([...a,z],[...b,z+2.9],.16,cream):V([...b,z],[...a,z+2.9],.16,cream)})}bx(-4.6,6.6,37.5,2.1,1.7,2.3,cream);
    for(const z of[31.6,34.4,39.2]){V([-3.6,6.2,z],[-1.6,2.2,z],.4,cream);V([-3.6,6.2,z+1],[-1.6,2.2,z+.1],.16,cream);bx(-1.2,8.4,z-.6,3.6,4.6,.14,steel);rail(-3,6.1,.6,6.1,z-.5,steel);light(-2.6,7.2,z+1.4,.8)}
    for(let i=0;i<9;i++){const h=k=>[-4+2.2*k,6-3.7*k,45.5-Math.sin(k*2.6)*2.6-2*k];P(h(i/9),h((i+1)/9),.3,'#e4e4e0');}
    // hinged work platforms on the near wing, each with a pair of sodium lamps
    for(const z of[2.4,5.7,10.1,14.2,17.6,20.9,24.4,27.9]){bx(-8.1,5.5,z,4.6,2.7,.26,'#a9adab');rail(-10.4,4.2,-5.8,4.2,z+.2);rail(-10.4,4.2,-10.4,6.8,z+.2);rail(-5.8,4.2,-5.8,6.8,z+.2);V([-10.2,6.9,z-1.6],[-10.2,4.4,z],.16,steel);V([-6,6.9,z-1.6],[-6,4.4,z],.16,steel)}
    for(const z of[3.8,7.9,11.4,13.4,17,19.8,22.9,26.2,29.7])for(const x of[-9.6,-7.9]){bx(x,6.7,z,.5,.5,.35,lt);light(x,6.3,z,1.25)}
    for(let i=0;i<13;i++){const z=2+i*3.3;bx(-2.2,10,z,5.8,4.6,.12,dk);rail(-5,7.8,.7,7.8,z,steel);light(-2.2,8.6,z+2.2,.7)}
    // launch mount: stepped cream steel, booster hold-downs, the big water main in front
    bx(0,0,-1.5,14.5,6.4,1.3,cream);bx(0,0,-2.4,17,8.2,.9,'#c4b993');bx(0,0,F,18.6,9.6,1.65,'#b7ac88');for(let x=-8;x<=8;x+=1.6)for(const y of[-4.86,4.86])bx(x,y,F,.2,.16,1.6,'#8d8468');
    for(const x of[-5.1,5.1])for(const y of[-1.9,1.9])for(const e of[-1.5,1.5]){bx(x+e,y,-.25,.9,.8,.9,lt);V([x+e,y,.6],[x+e*.45,y*.5,2],.22,lt)}rail(-8.4,-4.3,8.4,-4.3,-2.3);rail(8.4,-4.3,8.4,4.3,-2.3);
    P([-13,-6.6,-1.1],[11,-6.6,-1.1],.95,pipe);P([-13,-6.6,-1.1],[-13,-6.6,G+1],.95,pipe);P([11,-6.6,-1.1],[13.5,-3,-1.1],.95,pipe);P([13.5,-3,-1.1],[13.5,9,-1.1],.95,pipe);for(const x of[-9,-3,3,9])bx(x,-6.6,F,.4,.5,2.5,steel);
    for(let i=0;i<9;i++){bx(9.4+i*.75,-9.4,F-.45*i*.5,.75,2.2,.12,steel)}rail(9.2,-10.5,16,-10.5,F-1);rail(9.2,-8.3,16,-8.3,F-1);
    // four lightning towers: steel lattice, white fibreglass masts, catenary wires and guys
    const T=[[-59,-66],[69,-52],[56,66],[-71,53]],top=98;
    for(const[x,y]of T){const r=.22;lattice(x,y,12.4,5.4,G,66,13,.34,'#a3a5a0',r);lattice(x,y,4.6,4.6,66,75,2,.32,'#a3a5a0',r);bx(x,y,66,5.8,5.8,.25,steel);P([x,y,67],[x,y,top-.5],2,'#efeee8');P([x,y,top-.5],[x,y,top+2],.18,'#999');light(x,y,top+2.2,.25,2)}
    const wire=(a,b,s,n=10)=>{for(let i=0;i<n;i++){const p=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k-s*4*k*(1-k)];V(p(i/n),p((i+1)/n),.09,'#8a8a86')}};
    T.forEach((a,i)=>{const b=T[(i+1)%4],k=(a[0]*a[0]+a[1]*a[1])**.5;wire([...a,top],[...b,top],3);wire([...a,top],[a[0]*2.35,a[1]*2.35,G],2,8)});for(const e of[[14,20,G],[22,8,G],[34,30,G]])wire([...T[2],top],e,1.5,8);
    // mobile service tower on its rails, rolled back east for launch
    {const x=212;for(const y of[-15,15]){for(const X of[x-11,x+11])lattice(X,y,6.5,6.5,G+1,80,13,.5,'#6d6a64');for(let i=0;i<9;i++)for(const X of[x-11,x+11])light(X-3.6,y*(1-.24),4+i*8.6,.55)}for(let i=0;i<9;i++){const z=26+i*6;bx(x+3,0,z,24,26,.6,dk);rail(x-9,-13,x-9,13,z+.6,steel);for(const y of[-9,-3,3,9])light(x-8.6,y,z+4,.65);V([x-9,-13,z],[x-9,13,z],.5,steel)}bx(x+9,0,24,10,28,52,'#4d5355');bx(x,0,80,34,40,3,'#5b5f5f');for(const y of[-16,16]){V([x-30,y,83],[x+16,y,83],1,steel);V([x-30,y,83],[x-10,y,72],.6,steel)}bx(x-30,0,82.4,1,33,1.2,steel);for(const y of[-15,15])bx(x-95,y,G,250,1.2,.35,'#6e6d68')}
    // sheds, pipe racks, cluster lights and the ring of perimeter lights seen in the wide photographs
    const shed=(x,y,w,d,h,c)=>{bx(x,y,G,w,d,h,c);const n=6;for(let i=0;i<n;i++)bx(x,y,G+h+i*.28,w+.6,d*(1-i/n),.29,'#777b7a');for(let X=-w/2+.4;X<w/2;X+=1.6)for(const e of[-1,1])bx(x+X,y+e*(d/2+.05),G,.14,.1,h,'#8f9390')};
    shed(-128,30,30,11,5,'#7f8380');shed(96,-84,26,12,5.4,'#8a8c86');shed(-88,92,22,10,4.6,'#7f8380');shed(118,70,30,14,6,'#858884');
    for(const y of[104,108])for(let x=-40;x<10;x+=6){V([x,y,G],[x,y,G+6],.3,steel);V([x,y,G+6],[x+6,y,G+6],.35,steel);V([x,y,G+4.4],[x+6,y,G+4.4],.2,steel)}for(let i=0;i<4;i++)P([-40,104.5+i,G+6.4],[10,104.5+i,G+6.4],.5,pipe);
    for(const[x,y]of[[42,-78],[-34,-84],[-88,-14],[86,16],[30,82],[-40,88]]){V([x,y,G],[x,y,12],.34,dk);const f=Math.atan2(-y,-x);for(let k=0;k<6;k++){const X=x+((k%3)-1)*1*-Math.sin(f),Y=y+((k%3)-1)*Math.cos(f),z=10.8+(k/3|0)*1.1;bx(X,Y,z,.7,.7,.7,'#33312d');light(X+Math.cos(f)*.5,Y+Math.sin(f)*.5,z+.35,1.1,1)}}
    const R=rnd(41);for(let i=0;i<34;i++){const a=i/34*6.283+R()*.1,r=235+R()*230,x=Math.cos(a)*r,y=Math.sin(a)*r,h=9+R()*7;V([x,y,G],[x,y,G+h],.26,dk);V([x,y,G+h],[x-Math.cos(a)*1.8,y-Math.sin(a)*1.8,G+h],.2,dk);light(x-Math.cos(a)*1.8,y-Math.sin(a)*1.8,G+h-.1,.8,R()<.6?1:0);if(i%5===1)lattice(x+18,y,2,2,G,G+17+R()*8,8,.18,steel)}
    for(let i=0;i<120;i++){const a=i/120*6.283,b=(i+1)/120*6.283,p=[Math.cos(a)*176,Math.sin(a)*176],q=[Math.cos(b)*176,Math.sin(b)*176];V([...p,G],[...p,G+2.6],.1,steel);for(const h of[1.3,2.5])V([...p,G+h],[...q,G+h],.04,steel)}
    // lamp glow, and the sodium light each lamp throws on the steel around it
    {const g=new THREE.BufferGeometry(),n=LAMPS.length;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(LAMPS.flatMap(p=>p.slice(0,3).map(v=>v*m))),3));g.setAttribute('c',new THREE.BufferAttribute(new Float32Array(LAMPS.flatMap(p=>(p[4]===2?[1,.12,.08]:p[4]?[1,.93,.82]:[1,.62,.24]).map(v=>v*p[3]))),3));
      const M=this.lamps=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},s:{value:1}},vertexShader:LV+`attribute vec3 c;uniform float s;varying vec3 C;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;float z=s*.016/-q.z;C=c*clamp(z/2.4,.35,1.);gl_PointSize=clamp(z,2.4,46.);\n#include <logdepthbuf_vertex>\n}`,fragmentShader:LF+`uniform float k;varying vec3 C;void main(){\n#include <logdepthbuf_fragment>\n float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((C*(exp(-r*r*22.)*2.6+exp(-r*r*5.)*.26)+vec3(1.,.9,.7)*exp(-r*r*60.)*1.6*step(.4,C.r))*k*smoothstep(1.,.7,r),1.);}`}));M.frustumCulled=false;M.renderOrder=3;this.base.add(M)}
    const near=LAMPS.filter(l=>l[4]!==2),gl=(p,s)=>{let e=0;for(const l of near){const dx=Math.max(0,Math.abs(l[0]-p[0])-s*.3),dy=l[1]-p[1],dz=l[2]-p[2],d=dx*dx+dy*dy+dz*dz;if(d<260)e+=l[3]*1.5/(d+1.6)*(1-d/260)}return Math.min(e,1.5)};
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),v=new THREE.Vector3(),s=new THREE.Vector3(),o=new THREE.Vector3(),K=new THREE.Color();this.glow={value:1};
    const inst=(geo,L)=>{const mt=new THREE.MeshStandardMaterial({roughness:.8,metalness:.12});mt.onBeforeCompile=s=>{s.uniforms.lampK=this.glow;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float glow;varying float vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=glow;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vG;uniform float lampK;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.20)*vG*lampK;')};
      const I=new THREE.InstancedMesh(geo,mt,L.length),g=new Float32Array(L.length);L.forEach((b,i)=>{b[2]?Q.setFromUnitVectors(Z,v.set(...b[2]).normalize()):Q.identity();M.compose(o.set(...b[0]).multiplyScalar(m),Q,s.set(...b[1]).multiplyScalar(m));I.setMatrixAt(i,M);I.setColorAt(i,K.set(b[3]));g[i]=gl(b[0],Math.max(b[1][0],b[1][1]))});geo.setAttribute('glow',new THREE.InstancedBufferAttribute(g,1));I.castShadow=I.receiveShadow=true;I.frustumCulled=false;this.base.add(I)};
    inst(new THREE.BoxGeometry(1,1,1),B);inst(new THREE.CylinderGeometry(.5,.5,1,12).rotateX(Math.PI/2),C);this.parts=B.length+C.length;
    // concrete: a raised floor with sloping sides
    const conc=canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#968f83';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){g.fillStyle=`rgba(${R()<.65?'48,42,35':'224,219,206'},${R()*.10})`;g.beginPath();g.ellipse(R()*w,R()*h,R()*34,R()*14,R()*3,0,7);g.fill()}for(let i=0;i<240;i++){g.fillStyle=`rgba(40,32,24,${R()*.12})`;g.fillRect(R()*w,R()*h,1+R()*3,30+R()*150)}g.strokeStyle='#0000003a';g.lineWidth=2;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*w/8,0);g.lineTo(i*w/8,h);g.moveTo(0,i*h/8);g.lineTo(w,i*h/8);g.stroke()}const k=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.3);k.addColorStop(0,'#1a1512b0');k.addColorStop(1,'#1a151200');g.fillStyle=k;g.fillRect(0,0,w,h)});
    const cm=new THREE.MeshStandardMaterial({map:conc,roughness:.95,metalness:0,side:THREE.DoubleSide}),a=[-30,30,-20,24],b=[-40,46,-29,36],pt=[],uv=[],quad=(...q)=>{for(const i of[0,1,2,0,2,3]){pt.push(...q[i].map(v=>v*m));uv.push(q[i][0]/60+.5+q[i][2]*.02,q[i][1]/60+.5+q[i][2]*.02)}},c4=(e,z)=>[[e[0],e[2],z],[e[1],e[2],z],[e[1],e[3],z],[e[0],e[3],z]],hi=c4(a,F),lo=c4(b,G-.3);quad(...hi);for(let i=0;i<4;i++)quad(lo[i],lo[(i+1)%4],hi[(i+1)%4],hi[i]);
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pt),3));fg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));fg.computeVertexNormals();const fl=new THREE.Mesh(fg,cm);fl.receiveShadow=true;this.base.add(fl);
  }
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
        float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float x=0.,A=1.;vec3 C=vec3(0.);float old=exp(-max(t-137.,0.)/40.);
        vec3 sc=mix(vec3(1.,.72,.45),vec3(1.,.93,.84),clamp(sunL.z*2.6+eye.z/2e4,0.,1.))*2.5*day;float mu=dot(d,sunL),ph=.55+.75*pow(max(mu,0.),6.)+.25*mu*mu;
        for(int i=0;i<140;i++){vec3 p=eye+d*x;if(x>tm||A<.012||p.z>noz.z+60.&&d.z>=0.)break;float rad;vec4 f=field(p,rad);float gap=gapD;
          if(gap>0.){x+=max(gap*.72,.8+x*.014)+(i==0?h*2.:0.);continue;}
          float st=clamp(rad*.13,.7,60.)*(.75+.5*h)*(1.+x*.0006);float bk=back,D=dens(f,rad,x<rad*60.);
          if(D>.004){float age=clamp(rad/26.,.2,8.);float k=D*min(.34,2.6/rad+.02)*old/(1.+p.z/9000.);
            float sh=0.,ls=rad*.22;for(int j=1;j<5;j++){float r2;vec4 g=field(p+sunL*ls,r2);sh+=dens(g,r2,false)*ls*.6;ls*=1.9;}
            float bz=min(.34,2.6/rad+.02);float lit=exp(-sh*bz*.5)*.78+exp(-sh*bz*.09)*.22;
            float hot=bk<900.?exp(-bk/52.)*smoothstep(.0,.55,-f.w/rad+.32):0.;vec3 q=p-noz;float gl=exp(-length(q)/(70.+70.*(1.-min(day*4.,1.))));if(gl>.02&&t<140.){vec3 dn=-normalize(q);float s2=0.,l2=rad*.16;for(int j=0;j<3;j++){float r2;vec4 g=field(p+dn*l2,r2);s2+=dens(g,r2,j==0)*l2*.7;l2*=2.1;}gl*=.10+1.5*exp(-s2*bz*.42);}
            vec3 alb=mix(vec3(.93,.90,.86),vec3(.80,.70,.58),bk>=900.?.45*exp(-max(p.z,0.)/22.):0.);
            vec3 e=alb*(sc*lit*ph*.62+vec3(.34,.42,.55)*day*(.55+.45*clamp(p.z/30.,0.,1.)))+alb*vec3(1.,.66,.32)*gl*(1.7+.5*(1.-min(day*4.,1.)))*step(t,137.)+mix(vec3(1.,.55,.18),vec3(1.,.92,.74),hot)*hot*11.*step(t,137.);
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
  setTrail(fn){const a=this.trail.image.data,ts=[];let z=0;for(let t=0;t<=137.;t+=.25){const p=fn(t);ts.push([p[2]*1000,p[0]*1000,p[1]*1000,t])}let j=0,ze=0,pz=0;for(let i=0;i<512;i++){z=(i/511)**2*ZMAX;while(j<ts.length-2&&ts[j+1][0]<z)j++;const A=ts[j],B=ts[j+1],k=Math.min(1.5,Math.max(0,(z-A[0])/(B[0]-A[0]||1)));ze+=(z-pz)/(24*(1+z/6000));pz=z;a.set([A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+(B[3]-A[3])*k,ze],i*4)}this.trail.needsUpdate=true}
  size(w,h){this.A.setSize(w,h);const k=this.vol;this.B.setSize(Math.max(2,w*k|0),Math.max(2,h*k|0));this.u.px.value.set(1/(w*k),1/(h*k))}
  render(o){ // o: {t, up, sun (world), h0 km, air, smoke, eyeL (m), noz (m), slope, basis:[e,n,u]}
    const{gl,u,cam}=this;u.t.value=o.t;u.h0.value=o.h0;u.air.value=o.air;u.day.value=o.day;u.on.value=o.smoke?1:0;u.up.value.set(...o.up);u.sun.value.set(...o.sun);u.far.value=cam.far;
    u.iP.value.copy(cam.projectionMatrixInverse);u.iV.value.setFromMatrix4(cam.matrixWorld);cam.getWorldDirection(u.fwd.value);
    const[e,n,z]=o.basis;u.toL.value.set(...e,...n,...z);u.eye.value.set(...o.eyeL);u.noz.value.set(...o.noz);u.cosS.value=o.slope;u.sunL.value.set(...o.sun).applyMatrix3(u.toL.value);
    gl.setRenderTarget(this.A);gl.render(this.scene,cam);if(o.smoke){gl.setRenderTarget(this.B);gl.render(this.sSm,this.ortho)}gl.setRenderTarget(null);gl.render(this.sFx,this.ortho)}
}
