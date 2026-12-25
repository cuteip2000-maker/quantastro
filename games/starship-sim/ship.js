// The vehicles, built from published dimensions, plus exhaust and re-entry plasma as small ray-marched volumes.
// Vehicle frame: y along the body from the engine end, z out of the heat-shield side, 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
import {canvasTex} from './launch.js';
const mt=.01, V2=THREE.Vector2;
export const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
export const SIZE={1:{b:71,s:50.3},2:{b:71,s:52.1},3:{b:72.3,s:52.1}};
export const RINGS=[[3,1.05],[10,2.45],[20,3.95]];
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${R()<.5?'40,42,46':'255,255,255'},${a*R()})`;g.fillRect(R()*w,R()*h,1+R()*2,h*(.03+R()*.12))}};
const steel=(rings,o={})=>canvasTex(1024,2048,(g,w,h,R)=>{g.fillStyle='#c6cacd';g.fillRect(0,0,w,h);const d=h/rings;for(let i=0;i<rings;i++){const k=R();g.fillStyle=`rgba(${k<.5?'146,152,158':'236,239,241'},${.08+R()*.28})`;g.fillRect(0,i*d,w,d);for(let x=0;x<w;x+=w/16){g.fillStyle=`rgba(${R()<.5?'120,126,132':'250,252,253'},${R()*.14})`;g.fillRect(x,i*d,w/16,d)}g.fillStyle='#6d7277';g.fillRect(0,i*d,w,2);g.fillStyle='#eef0f1';g.fillRect(0,i*d+2,w,1.5)}
  if(o.frost){for(const[a,b]of o.frost){const k=g.createLinearGradient(0,a*h,0,b*h);k.addColorStop(0,'#f4f7f900');k.addColorStop(.08,'#f4f7f9b0');k.addColorStop(.9,'#f4f7f990');k.addColorStop(1,'#f4f7f900');g.fillStyle=k;g.fillRect(0,a*h,w,(b-a)*h)}}
  grime(g,w,h,R,300,.12);
  if(o.tiles){const t=(x0,x1)=>{g.fillStyle='#17181a';g.fillRect(x0,0,x1-x0,h);const s=11;for(let y=0,j=0;y<h;y+=s*.87,j++)for(let x=x0-(j%2)*s/2;x<x1;x+=s){g.fillStyle=`rgba(${R()<.9?'255,255,255':'0,0,0'},${.02+R()*.07})`;g.fillRect(Math.max(x0,x+.8),y+.8,Math.min(s-1.6,x1-x),s*.87-1.6)}};t(0,w*.262);t(w*.738,w)}
  if(o.scorch){const k=g.createLinearGradient(0,h*.9,0,h);k.addColorStop(0,'#1c1a1800');k.addColorStop(1,'#1c1a18c0');g.fillStyle=k;g.fillRect(0,h*.9,w,h*.1)}
  if(o.door){g.strokeStyle='#3c4044';g.lineWidth=4;g.strokeRect(w*.38,h*.03,w*.24,h*.05)}});
const std=(c,r=.5,q=.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q});
export class Vehicles{
  constructor(scene){this.g=new THREE.Group();this.scene=scene;scene.add(this.g);this.set_={}}
  make(ver){if(this.set_[ver])return this.set_[ver];
    const B=new THREE.Group(),S=new THREE.Group(),H=new THREE.Group(),L=SIZE[ver],sk=(m,r,q)=>new THREE.MeshStandardMaterial({map:m,roughness:r,metalness:q}),dark=std('#1f2123',.6,.5),nz=std('#5a5c60',.45,.75),lining=std('#1a1512',.8,.2);
    const cyl=(g,r1,r2,h,y,mat,x=0,z=0,n=64,open=false)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r2*mt,r1*mt,h*mt,n,1,open),mat);o.position.set(x*mt,(y+h/2)*mt,z*mt);g.add(o);return o};
    const bell=(g,r0,r1,h,y,x,z)=>{const p=[];for(let i=0;i<=8;i++){const u=i/8;p.push(new V2((r1-(r1-r0)*Math.pow(u,1.9))*mt,(y+h*u)*mt))}const geo=new THREE.LatheGeometry(p,20);nz.side=THREE.DoubleSide;const o=new THREE.Mesh(geo,nz);o.position.set(x*mt,0,z*mt);g.add(o);const gl=new THREE.Mesh(new THREE.CircleGeometry(r1*.93*mt,16),new THREE.MeshBasicMaterial({color:'#000'}));gl.rotation.x=Math.PI/2;gl.position.set(x*mt,(y+.12)*mt,z*mt);g.add(gl);return gl};
    // booster
    const bs=sk(steel(39,{frost:[[.09,.46],[.56,.9]],scorch:1}),.3,.88);const top=ver===3?L.b-3.4:69.2;cyl(B,4.5,4.5,top,0,bs);cyl(B,4.62,4.62,1.6,.2,dark);
    const eb=[];for(const[n,r]of RINGS)for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(n===10?.31:0);eb.push(bell(B,.28,.64,1.9,-1.4,Math.cos(a)*r,Math.sin(a)*r))}
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,g=new THREE.Mesh(new THREE.CapsuleGeometry(.75*mt,14*mt,6,16),bs);g.scale.z=1;g.position.set(Math.cos(a)*4.7*mt,10.5*mt,Math.sin(a)*4.7*mt);B.add(g)}
    for(const a of[.2,3.34]){cyl(B,.22,.22,52,10,dark,Math.cos(a)*4.6,Math.sin(a)*4.6,8)}
    const fin=canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#4a4d50';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.fillRect(0,0,14,h);g.fillRect(w-14,0,14,h);g.lineWidth=7;g.strokeStyle='#54575b';for(let i=-6;i<12;i++){g.beginPath();g.moveTo(i*36,0);g.lineTo(i*36+h,h);g.moveTo(i*36+h,0);g.lineTo(i*36,h);g.stroke()}}),fm=new THREE.MeshStandardMaterial({map:fin,alphaTest:.5,side:THREE.DoubleSide,roughness:.6,metalness:.6});
    const nf=ver===3?3:4;for(let i=0;i<nf;i++){const a=ver===3?[0,Math.PI,-Math.PI/2][i]+Math.PI/2:i*Math.PI/2+(i%2?-.35:.35),w=ver===3?5.6:4.4,l=ver===3?6.6:5.8,y=ver===3?60:64.5,p=new THREE.Group();p.rotation.y=a;for(const e of[-.32,0,.32]){const f=new THREE.Mesh(new THREE.PlaneGeometry(l*mt,w*mt),fm);f.rotation.x=Math.PI/2;f.position.set((4.6+l/2)*mt,(y+e)*mt,0);p.add(f)}for(const z of[-1,1]){const f=new THREE.Mesh(new THREE.BoxGeometry(l*mt,.75*mt,.18*mt),dark);f.position.set((4.6+l/2)*mt,y*mt,z*w/2*mt);p.add(f)}const f=new THREE.Mesh(new THREE.BoxGeometry(.18*mt,.75*mt,w*mt),dark);f.position.set((4.6+l)*mt,y*mt,0);p.add(f);B.add(p)}
    // hot-stage section: an open truss
    const y0=ver===3?top:69.2,y1=L.b,hg=ver===1||ver===2?H:B;for(let i=0;i<24;i++){const a=i/24*6.2832,b=(i+(i%2?1:-1)*.9)/24*6.2832,p=new THREE.Vector3(Math.cos(a)*4.4,y0,Math.sin(a)*4.4),q=new THREE.Vector3(Math.cos(b)*4.4,y1,Math.sin(b)*4.4),d=q.clone().sub(p),o=new THREE.Mesh(new THREE.BoxGeometry(.34*mt,d.length()*mt,.34*mt),dark);o.position.copy(p.add(q).multiplyScalar(.5*mt));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());hg.add(o)}
    cyl(hg,4.5,4.5,.35,y1-.35,sk(steel(2),.35,.85));cyl(hg,3.9,1,.9,y0-.2,dark);if(hg===H)B.add(H);
    // ship
    const bodyH=ver===1?36.3:38,ss=sk(steel(26,{tiles:1,door:1,frost:[[.3,.94]]}),.34,.72),L2=L.s;ss.metalness=.55;cyl(S,4.5,4.5,bodyH,0,ss);
    {const p=[],h=L2-bodyH;for(let i=0;i<=28;i++){const u=i/28;p.push(new V2(Math.max(.02,4.5*Math.pow(1-Math.pow(u,2.05),.72))*mt,(bodyH+h*u)*mt))}const nose=sk(steel(8,{tiles:1}),.34,.55);const o=new THREE.Mesh(new THREE.LatheGeometry(p,64),nose);S.add(o)}
    cyl(S,4.3,4.3,.1,2.2,dark);const es=[];for(let i=0;i<3;i++){const a=i*2.0944+.52;es.push(bell(S,.28,.64,1.9,.2,Math.cos(a)*1.05,Math.sin(a)*1.05))}for(let i=0;i<3;i++){const a=i*2.0944-.52;es.push(bell(S,.32,1.15,2.8,-.7,Math.cos(a)*2.95,Math.sin(a)*2.95))}
    const tile=std('#1a1b1d',.85,.05),st2=std('#b9bdc1',.35,.8);
    const flap=(pts,x,y,z,s,tilt)=>{const sh=new THREE.Shape(pts.map(p=>new V2(p[0]*mt,p[1]*mt))),geo=new THREE.ExtrudeGeometry(sh,{depth:.55*mt,bevelEnabled:true,bevelSize:.12*mt,bevelThickness:.12*mt,bevelSegments:2});const o=new THREE.Mesh(geo,[st2,tile]),t=new THREE.Mesh(geo,tile);const P=new THREE.Group();o.position.z=-.28*mt;t.position.z=.02*mt;t.scale.set(1.002,1.002,.62);P.add(o,t);P.position.set(s*x*mt,y*mt,z*mt);P.scale.x=s;P.userData={s,tilt};S.add(P);return P};
    const flaps=[];for(const s of[-1,1]){flaps.push(flap([[0,0],[5.2,.3],[5.4,6.2],[1.2,12.8],[0,12.8]],4.35,2.2,.9,s,0));
      if(ver===1)flaps.push(flap([[0,0],[3.6,.2],[3.9,2.4],[.9,7.6],[-.9,7.6]],4.15,bodyH+.2,1.1,s,1));else flaps.push(flap([[0,0],[3.2,.2],[3.3,2.2],[.6,6.6],[-1.1,6.6]],4.1,bodyH+.6,-1.2,s,1))}
    for(const G of[B,S,H])G.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial&&!o.userData.nos)o.castShadow=o.receiveShadow=true});
    this.g.add(B,S);const r={B,S,H,eb,es,flaps,L,ring:69.2,ss};for(const G of[B,S])G.visible=false;return this.set_[ver]=r}
  show(ver){for(const k in this.set_)if(+k!==ver){this.set_[k].B.visible=this.set_[k].S.visible=false}return this.make(ver)}}
// which engines are alight when n of them are (positions of failed engines are illustrative)
export function lit(n,total){if(total===6){return[0,1,2,3,4,5].map(i=>n>=6||(n===5?i!==4:n===4?i<3||i===3:n===3?i<3:n===2?i<2:n===1&&i<1))}
  const o=[];for(let i=0;i<33;i++){let a;if(i<3)a=n>=3||i<n;else if(i<13)a=n>=13||n>3&&((i-3)*7%10)<n-3;else a=n>=33||n>13&&((i-13)*7%20)<n-13;o.push(a)}return o}

const NOISE=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// a glowing volume inside a box; `eye` and the box are in metres in the volume's own frame
export class Glow{
  constructor(scene,mode){const u=this.u={eye:{value:new THREE.Vector3()},lo:{value:new THREE.Vector3()},hi:{value:new THREE.Vector3()},t:{value:0},r0:{value:4},len:{value:120},vac:{value:0},k:{value:1},n:{value:33},land:{value:0},floorN:{value:new THREE.Vector4(0,1,0,1e9)},body:{value:new THREE.Vector2(24,5)},ca:{value:new THREE.Vector3(1,.74,.46)},cb:{value:new THREE.Vector3(1,.36,.08)}};
    const M=this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,uniforms:u,defines:{MODE:mode},
      vertexShader:LV+`uniform vec3 lo,hi;varying vec3 P;void main(){P=mix(lo,hi,position+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(P*.01,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+NOISE+`uniform vec3 eye,lo,hi,ca,cb;uniform float t,r0,len,vac,k,n,land;uniform vec4 floorN;uniform vec2 body;varying vec3 P;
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
          if(s<r0*5.&&vac<.9){float f=1.-smoothstep(r0*1.2,r0*5.,s);vec3 rr=n>30.?vec3(1.05,2.45,3.95):n>7.?vec3(1.05,2.45,0.):vec3(1.05,n>5.?2.95:0.,0.);vec3 cn=n>7.?vec3(3.,10.,20.):vec3(3.,3.,0.);float an=atan(p.z,p.x);
            for(int j=0;j<3;j++){if(rr[j]<.1)continue;float w=6.28318/cn[j],o=j==1?(n>7.?.31:-.52):(n>7.?0.:.52);float da=mod(an-o+.5*w,w)-.5*w;vec2 e=vec2(r*cos(da)-rr[j],r*sin(da));float g=.55+.045*s;float dd=pow(.5+.5*cos(6.2832*(s/2.7-.3)),6.);jet+=exp(-dot(e,e)/(g*g))*(1.1+2.2*dd*exp(-dot(e,e)/(g*g*.25)));}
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
