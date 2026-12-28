// The launch scene: SLC-41 as it stood in January 2006, on USGS aerial imagery, volumetric exhaust, and a physical sky.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
const m=.01, DECK=2.5, ZMAX=60000, PADX=18, PADY=13; // ground lies 2.5 m below the rocket's lowest point; PAD: where the rocket stands on the aerial picture (m)
export const LVL={};
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};
export const skins={
  foam:()=>canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#d9cdb4';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${R()<.5?'150,122,84':'250,244,228'},${R()*.14})`;g.fillRect(R()*w,R()*h,20+R()*90,2+R()*16)}for(let y=0;y<=h;y+=h/7){g.fillStyle='#8d836f';g.fillRect(0,y,w,3)}g.fillStyle='#eeece6';g.fillRect(w*.2,0,w*.03,h);g.fillStyle='#b7b2a8';g.fillRect(w*.62,h*.1,w*.05,h*.12);grime(g,w,h,R,160,.08)}),
  steel:()=>canvasTex(512,512,(g,w,h,R)=>{g.fillStyle='#d4d7d9';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=h/12){g.fillStyle='#8a8f93';g.fillRect(0,y,w,2);g.fillStyle=`rgba(120,126,132,${R()*.3})`;g.fillRect(0,y,w,h/12)}})};

export class Launch{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.5;this.build();this.pipeline()}
  async load(tex,trees){tex('av_mast.webp').then(t=>{if(t){t.anisotropy=16;this.mastM.map=t;this.mastM.needsUpdate=true}});await Promise.all(['near','mid','far'].flatMap(k=>['','_sea'].map(async s=>{const t=await tex('lc41_'+k+s);if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;if(s)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;this.gmat.uniforms[k+s].value=t}})));this.plant(trees)}
  build(){
    // ground: three nested image layers, 1 m, 6 m and 60 m per pixel
    const g=new THREE.PlaneGeometry(1200,1200,160,160),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*600*Math.pow(Math.abs(v)/600,1.7),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710-DECK*m)}
    const W=new THREE.DataTexture(new Uint8Array([120,130,110,255]),1,1);W.needsUpdate=true;
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:{near:{value:W},mid:{value:W},far:{value:W},near_sea:{value:W},mid_sea:{value:W},far_sea:{value:W},ok:{value:0},sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},time:{value:0},fire:{value:new THREE.Vector4()},day:{value:1}},
      vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D near,mid,far,near_sea,mid_sea,far_sea;uniform vec3 sun,eye;uniform vec4 fire;uniform float time,day;varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float wave(vec2 p){float s=0.,a=.5;vec2 d=vec2(1.,.25);for(int i=0;i<4;i++){s+=a*vn(p+d*time*.9);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1+vec2(${PADX}.,${PADY}.)*.001;float R=max(abs(km.x),abs(km.y));float n=smoothstep(.99,.86,R),d=smoothstep(8.95,7.6,R);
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
    const st='#7d8184',std='#5d6266',wt='#d9d8d3',yl='#c9a83a';
    // launch mount on the mobile platform, handrails, hold-down gear (heights read from the NASA photograph)
    const rail=(x0,y0,x1,y1,z)=>{const n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/1.9));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;V([x,y,z],[x,y,z+1.1],.06,wt)}for(const h of[.55,1.1])V([x0,y0,z+h],[x1,y1,z+h],.05,wt)};
    rail(-8.7,-6.9,7.2,-6.9,5);rail(7.2,-6.9,7.2,6.9,5);rail(-8.7,6.9,7.2,6.9,5);for(let i=0;i<9;i++)bx(-3+i*.75,-3.75,6.7,.22,.22,.45,dk);bx(-4.1,-3.4,5,1.1,.9,4,'#3a3d3f');bx(4.6,-1.5,5,2.2,2.2,1.5,gr);
    for(const x of[-7.6,-3.2,3.2,6.2])for(const y of[-6,6])bx(x,y,-DECK,1.1,1.1,3.2,std);for(let i=0;i<14;i++)V([-8.2+i*1.15,-7.05,.7],[-8.2+i*1.15,-7.05,4.9],.12,st);V([-8.7,-7.05,2.8],[7.2,-7.05,2.8],.14,st);
    // concrete service blocks west of the platform with their pipes, sloping flame duct on the east side
    bx(-19.5,3,-DECK,14,15,12.6,con);bx(-14.4,-2,-DECK,3.6,8,7.6,'#b5b0a4');bx(-10.9,-1,-DECK,1.3,1.6,17,con);V([-16.6,-4,9],[-10.9,-1,14.6],1.1,st);
    V([-16,-6.6,7.7],[-10.6,-6.6,7.7],.55,wt);V([-10.3,-6.6,7.7],[-10.3,-6.6,-1],.6,wt);V([-13,-6.6,7.7],[-13,-6.6,4.6],.35,wt);V([-13.6,-6.7,4.6],[-11.4,-6.7,7.3],.3,wt);
    V([3.4,-3.4,7.2],[8.6,-3.4,7.2],.55,wt);V([9.2,-6,8.2],[9.2,-6,-DECK],.65,wt);bx(9,0,-DECK,3,9,9.2,'#a29d92');V([9.6,-5,5],[15.6,-5,-DECK+.2],1.2,std);V([9.6,5,5],[15.6,5,-DECK+.2],1.2,std);
    // rail tracks to the integration building in the south
    for(const x of[-6.6,-4.4,4.4,6.6])V([x,-7,-DECK+.06],[x-52,-520,-DECK+.06],.16,'#55504a');
    // four lightning towers: lattice below, tube above
    for(const[x,y]of[[-30,62],[50,47],[-55,-64],[37,-46]]){truss(x,y,1.5,1.5,-DECK,78,26,.2,'#b9bcbd');V([x,y,78],[x,y,96],.85,wt);V([x,y,96],[x,y,102],.5,yl);bx(x,y,-DECK,6,6,1,con)}
    // integration building (VIF), propellant tanks, sheds, light poles, fence
    bx(-60,-547,-DECK,27,30,89,'#d4d3cd');bx(-60,-531.6,-DECK,14,.8,84,'#8f9598');bx(-60,-531,58,16,1.2,1.4,'#6b7073');bx(-40,-552,-DECK,14,22,18,'#c6c4bd');for(let i=1;i<9;i++)bx(-60,-531.9,-DECK+i*9.6,27.2,.5,.35,'#a7a69f');
    for(const[x,y,w,d,h]of[[84,-6,12,6,3.4],[62,30,14,8,4],[-66,-34,18,12,5],[-98,-34,26,14,6],[100,10,14,7,3.6],[-110,-90,36,18,7],[24,70,10,6,3.4]])bx(x,y,-DECK,w,d,h,'#c2beb3');
    for(const[x,y,h]of[[34,-12,12],[31,-34,12],[36,14,12],[-32,-30,12],[-36,24,12],[8,40,12],[20,-58,12]]){V([x,y,-DECK],[x,y,h],.24,'#8d9092');bx(x-.3,y,h,1.1,.6,.4,lt)}
    for(let i=0;i<14;i++)bx(46+i*4,-62,-DECK,.3,.3,2.4,gr);V([44,-62,.1],[104,-62,.1],.6,lt);V([44,-63.2,-.2],[104,-63.2,-.2],.35,gr);V([14,-7,-1.6],[96,80,-1.6],.5,lt);
    for(let i=0;i<60;i++){const a=i/60*6.283;V([Math.cos(a)*170,Math.sin(a)*170,-DECK],[Math.cos(a)*170,Math.sin(a)*170,-DECK+2.6],.12,gr)}
    bx(-6650,300,-DECK,158,218,160,'#d8d6cf');bx(-6572,300,-DECK,3,30,140,'#6f7276');bx(-6572,240,-DECK,3,24,140,'#6f7276');bx(-6560,120,-DECK,80,60,22,'#c9c7c0'); // Vehicle Assembly Building, 6.6 km west
    const I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.82,metalness:.12}),B.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),v=new THREE.Vector3(),s=new THREE.Vector3(),o=new THREE.Vector3(),C=new THREE.Color();
    B.forEach((b,i)=>{b[2]?Q.setFromUnitVectors(Z,v.set(...b[2]).normalize()):Q.identity();M.compose(o.set(...b[0]).multiplyScalar(m),Q,s.set(...b[1]).multiplyScalar(m));I.setMatrixAt(i,M);I.setColorAt(i,C.set(b[3]))});I.castShadow=I.receiveShadow=true;I.frustumCulled=false;this.base.add(I);
    const add=(g,mat,x,y,z,rx=0,ry=0,rz=0,to=this.base)=>{const h=new THREE.Mesh(g,mat);h.position.set(x*m,y*m,z*m);h.rotation.set(rx,ry,rz);h.castShadow=h.receiveShadow=true;to.add(h);return h};
    const S=(c,r=.9,q=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q});
    const conc=canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#b2ada2';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${R()<.6?'60,54,46':'230,226,214'},${R()*.1})`;g.beginPath();g.arc(R()*w,R()*h,R()*26,0,7);g.fill()}g.strokeStyle='#00000030';g.lineWidth=2;for(let i=0;i<=10;i++){g.beginPath();g.moveTo(i*w/10,0);g.lineTo(i*w/10,h);g.moveTo(0,i*h/10);g.lineTo(w,i*h/10);g.stroke()}});
    add(new THREE.BoxGeometry(44*m,36*m,.5*m),new THREE.MeshStandardMaterial({map:conc,roughness:.95}),0,-1,-DECK+.0);
    const plate=canvasTex(1024,512,(g,w,h,R)=>{g.fillStyle='#8b9196';g.fillRect(0,0,w,h);for(let i=0;i<=16;i++){g.fillStyle='#62686d';g.fillRect(i*w/16,0,3,h);g.fillStyle='#a5abb0';g.fillRect(i*w/16+3,0,2,h)}for(const y of[.0,.28,.62,.97]){g.fillStyle='#5b6166';g.fillRect(0,h*y,w,6)}for(let i=0;i<240;i++){g.fillStyle=`rgba(${R()<.5?'60,58,54':'210,212,212'},${R()*.18})`;g.fillRect(R()*w,R()*h,R()*50,R()*26)}g.fillStyle='#34383b';for(let i=0;i<9;i++)g.fillRect(R()*w,h*(.3+R()*.4),14+R()*26,12+R()*26);grime(g,w,h,R,260,.2)});
    const pm=new THREE.MeshStandardMaterial({map:plate,roughness:.75,metalness:.25});add(new THREE.BoxGeometry(15.9*m,13.8*m,4.3*m),pm,-.75,0,2.85).geometry.attributes.uv.needsUpdate=true;add(new THREE.BoxGeometry(6.2*m,7*m,1.7*m),S('#4d5255',.8,.3),-.1,0,5.85);
    // umbilical mast: outline and south face from the photograph of 16-17 January 2006
    this.mastM=new THREE.MeshStandardMaterial({roughness:.72,metalness:.12});const MS=S('#777c7f',.75,.2),PX=(x,y)=>[(x-916.5)/35.3,(2316-y)/35.3],L=[[643,341],[639,560],[636,800],[634,1040],[632,1290],[628,1600],[624,1850],[622,2130]],E=[[677,341],[697,560],[716,737],[742,1069],[765,1250],[772,1390],[771,1700],[768,2130]],yt=(A,y)=>{for(let i=1;i<A.length;i++)if(y<=A[i][1]){const k=(y-A[i-1][1])/(A[i][1]-A[i-1][1]);return A[i-1][0]+(A[i][0]-A[i-1][0])*k}return A[A.length-1][0]};
    {const f=[],u=[],sd=[],n=48,Y0=-2.5,Y1=2.5;const q=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<n;i++){const a=341+(2130-341)*i/n,b=341+(2130-341)*(i+1)/n,la=yt(L,a),lb=yt(L,b),ra=yt(E,a),rb=yt(E,b),p=(x,y,d)=>{const[X,Z]=PX(x,y);return[X*m,d*m,Z*m]},t=(x,y)=>[(x-615)/165,1-(y-330)/1810];
      q(f,p(la,a,Y0),p(lb,b,Y0),p(rb,b,Y0),p(ra,a,Y0));q(u,t(la,a),t(lb,b),t(rb,b),t(ra,a));q(sd,p(ra,a,Y0),p(rb,b,Y0),p(rb,b,Y1),p(ra,a,Y1));q(sd,p(la,a,Y1),p(lb,b,Y1),p(lb,b,Y0),p(la,a,Y0));q(sd,p(ra,a,Y1),p(rb,b,Y1),p(lb,b,Y1),p(la,a,Y1));if(!i)q(sd,p(la,a,Y1),p(la,a,Y0),p(ra,a,Y0),p(ra,a,Y1))}
      const G=(v,w)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));if(w)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(w),2));g.computeVertexNormals();return g};add(G(f,u),this.mastM,0,0,0);add(G(sd),MS,0,0,0);for(let i=0;i<16;i++)for(const y of[-1.2,1.2])add(new THREE.BoxGeometry(.12*m,.12*m,3*m),MS,(E[7][0]-916.5)/35.3+.1-(i>8?(i-8)*.33:0),y,7+i*3)}
    // three service arms, which swing clear as the rocket lifts
    this.arms=[[54.3,-6.5,2.7,.42],[46.8,-5.8,2.7,.5],[35.4,-5,1.95,.42]].map(([z,x,r,w],i)=>{const g=new THREE.Group();g.position.set(x*m,-1.6*m,z*m);this.base.add(g);const l=-r-x,wm=S('#e4e2dc',.6);for(const[y,h]of[[-.55,0],[.55,0],[0,.8]]){const c=new THREE.CylinderGeometry(w*.32*m,w*.32*m,l*m,12);c.rotateZ(Math.PI/2);add(c,wm,l/2,1.6+y,h,0,0,0,g)}for(let k=0;k<=5;k++)add(new THREE.BoxGeometry(.1*m,1.3*m,.95*m),wm,l*k/5,1.6,.35,0,0,0,g);add(new THREE.BoxGeometry(.5*m,1*m,1*m),S('#c8c5bd',.7),l-.3,1.6,.35,0,0,0,g);return g});
    const tank=(x,y,r,l,rz=0,z=r+1.4)=>{const g=new THREE.CapsuleGeometry(r*m,l*m,8,24);add(g,S('#eceae3',.5),x,y,-DECK+z,0,0,rz)};tank(-68,80,1.9,16,Math.PI/2);tank(-68,86,1.9,16,Math.PI/2);tank(-68,92,1.9,16,Math.PI/2);tank(66,-58,1.4,9,Math.PI/2);
    add(new THREE.SphereGeometry(8.5*m,48,32),S('#efede7',.45),105,87,-DECK+10.5);for(let i=0;i<10;i++){const a=i*.6283;add(new THREE.CylinderGeometry(.35*m,.35*m,10*m,8),S('#dedcd5',.6),105+Math.cos(a)*7.8,87+Math.sin(a)*7.8,-DECK+5,Math.PI/2)}
    const berm=new THREE.TorusGeometry(74*m,7*m,8,72,Math.PI*1.1);berm.scale(1,1,.55);add(berm,S('#6d7747'),0,0,-DECK-.4,0,0,-.4)}
  swing(t){const k=Math.min(1,Math.max(0,(t+.6)/3.2)),e=k*k*(3-2*k);for(const g of this.arms)g.rotation.z=1.45*e}
  plant(L){const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,R=rnd(5),k={};for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();k[q]??=.72+R()*.5;p.setXYZ(i,p.getX(i)*k[q],p.getY(i)*k[q],p.getZ(i)*k[q])}g.computeVertexNormals();
    const I=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:1,metalness:0,flatShading:true}),L.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),o=new THREE.Vector3(),s=new THREE.Vector3(),C=new THREE.Color();
    L.forEach(([x,y,h,r,G,b],i)=>{Q.setFromEuler(E.set(R()*6,R()*6,R()*6));const w=h*(.75+R()*.5);M.compose(o.set((x-PADX)*m,(y-PADY)*m,(-DECK+h*.42)*m),Q,s.set(w*m,w*m,h*.72*m));I.setMatrixAt(i,M);I.setColorAt(i,C.setRGB(r/255*.8,G/255*.86,b/255*.7,THREE.SRGBColorSpace))});I.frustumCulled=false;this.trees=I;this.base.add(I)}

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
        float a=max(t,0.),k=1.-exp(-a*.16),G=12.+185.*k,H=8.+50.*(1.-exp(-a*.12));vec3 g=vec3(p.xy-vec2(6.*k,0.),p.z+2.5);vec2 e=vec2(G*.8,G*1.2);float l=length(g.xy/e);float top=max(4.,H*max(.35,1.05-.55*l*l));float dg=(length(vec3(g.xy/e,g.z/top))-1.)*min(top,G)*.62;
        float rg=min(H*.75,G*.5);gapD=min(d-rad*.5,dg-rg*.5);if(dg/rg<d/rad){d=dg;rad=rg;n=vec3(g.xy/(G*.62+18.),g.z/52.-a*.03+l*.3);back=1e3;}
        return vec4(n,d);}
      float dens(vec4 f,float rad,bool fine){float L=rad*.62;float e=-f.w/L;if(e<-.75)return 0.;vec3 q=f.xyz;vec4 a=texture(n3,q);float n=a.r*.6+a.g*.28+a.b*.12;if(fine){vec4 b=texture(n3,q*3.7+.3);n=n*.8+(b.r*.5+b.g*.3+b.b*.2)*.2;}return smoothstep(0.,.22,e+(n-.56)*1.9);}
      void main(){vec3 dw=ray(),d=toL*dw;float tm=dist(dw)*100.;tm=min(tm,1.5e5);if(d.z<-1e-5)tm=min(tm,(eye.z+2.5)/-d.z);
        float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float x=0.,A=1.;vec3 C=vec3(0.);float old=exp(-max(t-94.,0.)/40.);
        vec3 sc=mix(vec3(1.,.72,.45),vec3(1.,.93,.84),clamp(sunL.z*2.6+eye.z/2e4,0.,1.))*1.75*day;float mu=dot(d,sunL),ph=.55+.75*pow(max(mu,0.),6.)+.25*mu*mu;
        for(int i=0;i<140;i++){vec3 p=eye+d*x;if(x>tm||A<.012||p.z>noz.z+60.&&d.z>=0.)break;float rad;vec4 f=field(p,rad);float gap=gapD;
          if(gap>0.){x+=max(gap*.72,.8+x*.014)+(i==0?h*2.:0.);continue;}
          float st=clamp(rad*.13,.7,60.)*(.75+.5*h)*(1.+x*.0006);float bk=back,D=dens(f,rad,x<rad*60.);
          if(D>.004){float age=clamp(rad/26.,.2,8.);float k=D*min(.34,2.6/rad+.02)*old/(1.+p.z/9000.);
            float sh=0.,ls=rad*.22;for(int j=1;j<5;j++){float r2;vec4 g=field(p+sunL*ls,r2);sh+=dens(g,r2,false)*ls*.6;ls*=1.9;}
            float bz=min(.34,2.6/rad+.02);float lit=exp(-sh*bz*.5)*.78+exp(-sh*bz*.09)*.22;
            float hot=bk<900.?exp(-bk/52.)*smoothstep(.0,.55,-f.w/rad+.32):0.;vec3 q=p-noz;float gl=exp(-length(q)/85.);
            vec3 alb=mix(vec3(.93,.90,.86),vec3(.80,.70,.58),bk>=900.?.45*exp(-max(p.z,0.)/22.):0.);
            vec3 e=alb*(sc*lit*ph*.62+vec3(.25,.31,.41)*day*(.55+.45*clamp(p.z/30.,0.,1.)))+alb*vec3(1.,.50,.17)*gl*2.4*step(t,94.)+mix(vec3(1.,.42,.10),vec3(1.,.86,.60),hot)*hot*11.*step(t,94.);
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
  setTrail(fn){const a=this.trail.image.data,ts=[];let z=0;for(let t=0;t<=94;t+=.25){const p=fn(t);ts.push([p[2]*1000,p[0]*1000,p[1]*1000,t])}let j=0,ze=0,pz=0;for(let i=0;i<512;i++){z=(i/511)**2*ZMAX;while(j<ts.length-2&&ts[j+1][0]<z)j++;const A=ts[j],B=ts[j+1],k=Math.min(1.5,Math.max(0,(z-A[0])/(B[0]-A[0]||1)));ze+=(z-pz)/(24*(1+z/6000));pz=z;a.set([A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+(B[3]-A[3])*k,ze],i*4)}this.trail.needsUpdate=true}
  size(w,h){this.A.setSize(w,h);const k=this.vol;this.B.setSize(Math.max(2,w*k|0),Math.max(2,h*k|0));this.u.px.value.set(1/(w*k),1/(h*k))}
  render(o){ // o: {t, up, sun (world), h0 km, air, smoke, eyeL (m), noz (m), slope, basis:[e,n,u]}
    const{gl,u,cam}=this;u.t.value=o.t;u.h0.value=o.h0;u.air.value=o.air;u.day.value=o.day;u.on.value=o.smoke?1:0;u.up.value.set(...o.up);u.sun.value.set(...o.sun);u.far.value=cam.far;
    u.iP.value.copy(cam.projectionMatrixInverse);u.iV.value.setFromMatrix4(cam.matrixWorld);cam.getWorldDirection(u.fwd.value);
    const[e,n,z]=o.basis;u.toL.value.set(...e,...n,...z);u.eye.value.set(...o.eyeL);u.noz.value.set(...o.noz);u.cosS.value=o.slope;u.sunL.value.set(...o.sun).applyMatrix3(u.toL.value);
    gl.setRenderTarget(this.A);gl.render(this.scene,cam);if(o.smoke){gl.setRenderTarget(this.B);gl.render(this.sSm,this.ortho)}gl.setRenderTarget(null);gl.render(this.sFx,this.ortho)}
}
