// a volumetric plume or shock glow, marched inside a box (from the Apollo page of this series)
import * as THREE from './lib/three.module.js';
import {LV,LF} from './ship.js';
const NOISE=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// a glowing volume inside a box; `eye` and the box are in metres in the volume's own frame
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
