// The launch scene: ELA-3 at Kourou on Sentinel-2 imagery, at night, volumetric exhaust, and a physical sky.
// Local frame of everything under `base`: x east, y north, z up. 1 unit = 100 m.
import * as THREE from './lib/three.module.js';
import {buildPad,trees} from './pad.js';
const m=.01, DECK=8, ZMAX=60000; // the foot of the rocket stands 8 m above the surrounding ground
export const LVL={};
const LV=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`, LF=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
function rnd(s){return()=>(s=s*16807%2147483647)/2147483647}
export function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rnd(11));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const grime=(g,w,h,R,n,a)=>{for(let i=0;i<n;i++){const x=R()*w,l=h*(.05+R()*.25),y=R()*h;g.fillStyle=`rgba(${R()<.5?'30,24,18':'255,250,240'},${a*R()})`;g.fillRect(x,y,1+R()*2,l)}};
export const skins={
  eap:()=>canvasTex(512,1024,(g,w,h,R)=>{g.fillStyle='#ecebe6';g.fillRect(0,0,w,h);grime(g,w,h,R,220,.06);for(const y of[.09,.42,.75]){g.fillStyle='#77736c';g.fillRect(0,h*y-2,w,4);g.fillStyle='#d2cfc8';g.fillRect(0,h*y-12,w,9)}g.fillStyle='#c9c6be';g.fillRect(w*.24,0,w*.03,h)}),
  epc:()=>canvasTex(1024,1024,(g,w,h,R)=>{g.fillStyle='#e7dfcf';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${R()<.5?'196,170,128':'255,252,244'},${R()*.09})`;g.fillRect(R()*w,R()*h,R()*90,R()*50)}for(let i=0;i<9;i++){g.fillStyle='#0000001c';g.fillRect(0,i*h/9,w,2)}grime(g,w,h,R,300,.06);g.fillStyle='#d9d3c6';g.fillRect(w*.48,0,w*.03,h);
    g.save();g.translate(w*.25,h*.62);g.rotate(-Math.PI/2);g.fillStyle='#1c2f6b';g.font='bold 92px Arial,sans-serif';g.textAlign='center';g.fillText('ariane 5',0,0);g.restore();g.save();g.translate(w*.75,h*.62);g.rotate(-Math.PI/2);g.fillStyle='#1c2f6b';g.font='bold 92px Arial,sans-serif';g.textAlign='center';g.fillText('ariane 5',0,0);g.restore()}),
  fair:()=>canvasTex(1024,512,(g,w,h,R)=>{g.fillStyle='#f2f1ed';g.fillRect(0,0,w,h);grime(g,w,h,R,120,.05);g.fillStyle='#00000024';for(const x of[.0,.5])g.fillRect(w*x,0,3,h);g.fillRect(0,h*.06,w,3);g.fillStyle='#24449c';g.font='bold 58px Arial,sans-serif';g.textAlign='center';for(const x of[.25,.75])g.fillText('ROSETTA',w*x,h*.5)}),
  veb:()=>canvasTex(512,128,(g,w,h,R)=>{g.fillStyle='#d8d5cb';g.fillRect(0,0,w,h);g.fillStyle='#2b2b2c';g.fillRect(0,h*.42,w,h*.16);for(let i=0;i<24;i++){g.fillStyle='#0000002a';g.fillRect(i*w/24,0,2,h)}grime(g,w,h,R,60,.1)})};

export class Launch{
  constructor(gl,scene,base,cam){Object.assign(this,{gl,scene,base,cam});this.vol=.5;this.build();this.pipeline()}
  async load(tex){await Promise.all(['near','mid','far','mid_sea','far_sea'].map(async k=>{const t=await tex('kr_'+k,k.endsWith('sea')?'png':'webp');if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;if(k.endsWith('sea'))t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;this.gmat.uniforms[k].value=t;if(k==='near')trees(this,t.image,DECK)}}))}
  build(){
    // ground: three nested image layers, 1 m, 6 m and 60 m per pixel
    const g=new THREE.PlaneGeometry(1200,1200,160,160),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*600*Math.pow(Math.abs(v)/600,1.7),x=f(p.getX(i)),y=f(p.getY(i));p.setXYZ(i,x,y,-(x*x+y*y)/2/63710-DECK*m)}
    const px=a=>{const t=new THREE.DataTexture(new Uint8Array(a),1,1);t.needsUpdate=true;return t},W=px([60,72,48,255]),K0=px([0,0,0,255]);
    this.gmat=new THREE.ShaderMaterial({transparent:true,uniforms:{near:{value:W},mid:{value:W},far:{value:W},near_sea:{value:K0},mid_sea:{value:K0},far_sea:{value:K0},pad:{value:1},ok:{value:0},sun:{value:new THREE.Vector3(0,0,1)},eye:{value:new THREE.Vector3()},time:{value:0},fire:{value:new THREE.Vector4()},day:{value:1}},
      vertexShader:LV+`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader:LF+`uniform sampler2D near,mid,far,near_sea,mid_sea,far_sea;uniform vec3 sun,eye;uniform vec4 fire;uniform float time,day,pad;varying vec3 P;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float wave(vec2 p){float s=0.,a=.5;vec2 d=vec2(1.,.25);for(int i=0;i<4;i++){s+=a*vn(p+d*time*.9);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){\n#include <logdepthbuf_fragment>\n vec2 km=P.xy*.1;float R=max(abs(km.x),abs(km.y));float n=smoothstep(.99,.86,R),d=smoothstep(8.95,7.6,R);
        vec2 un=km/2.+.5,ud=km/18.+.5,uf=km/120.+.5;
        vec3 c=mix(mix(texture2D(far,uf).rgb,texture2D(mid,ud).rgb,d),texture2D(near,un).rgb,n);float s=mix(texture2D(far_sea,uf).r,texture2D(mid_sea,ud).r,d);
        c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.5);vec3 V=eye-P;float D=length(V);V/=D;vec2 M=P.xy*100.; // metres
        float near1=1.-smoothstep(30.,190.,D),near2=1.-smoothstep(6.,45.,D);c*=1.+(vn(M*1.1)*.6+vn(M*2.9)*.4-.5)*.5*near1+(vn(M*9.)-.5)*.5*near2+(vn(M*.23)-.5)*.22;
        vec3 L=vec3(1.18,1.06,.9)*max(sun.z,0.)*1.75+vec3(.30,.38,.50);vec3 o=c*L*day;
        if(s>.02){float e=1.5,k=1./(1.+D*.012);float a=wave(M*.11),b=wave((M+vec2(e,0.))*.11),q=wave((M+vec2(0.,e))*.11);vec3 N=normalize(vec3((a-b)*2.2*k,(a-q)*2.2*k,1.));float F=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.);
          float g=pow(max(dot(reflect(-V,N),sun),0.),90.*k+22.);vec3 w=c*vec3(.55,.7,.75)*L*.75*(.85+.3*a)*day+mix(vec3(.20,.32,.5),vec3(.62,.72,.82),pow(clamp(1.-abs(V.z),0.,1.),4.))*F*.8*day+vec3(1.,.9,.72)*g*1.3*day;
          float foam=smoothstep(.12,.5,s)*(1.-smoothstep(.5,.95,s))*smoothstep(.45,.7,vn(vec2(M.x*.05-time*.25,M.y*.02)));o=mix(o,mix(w,vec3(1.)*day,foam*.7*step(D,60.)),smoothstep(.35,.65,s));}
        {float q=length(M);o+=c*pad*(vec3(1.,.93,.80)*1.5/(1.+q*q/5200.)+vec3(1.,.72,.4)*.012);float town=0.;}vec3 f=fire.xyz-P;float fd=dot(f,f);o+=c*vec3(1.,.55,.22)*fire.w*max(f.z,.02)/sqrt(fd)/(fd+.12);
        float A=1.-smoothstep(38.,58.,length(km));gl_FragColor=vec4(o,A);if(A<.003)discard;}`});
    const G=this.ground=new THREE.Mesh(g,this.gmat);G.renderOrder=-2;G.frustumCulled=false;this.base.add(G);
    this.structures()}
  structures(){const at=buildPad(this,DECK);
    this.flood=[];for(const[x,y]of at){const l=new THREE.PointLight('#fff0d2',0,0,2);l.position.set(x*.92*m,y*.92*m,21*m);this.base.add(l);this.flood.push(l)}}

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
      float lobe(vec2 q,vec2 c,float z,float r,float h){return(length(vec3((q-c)/r,z/h))-1.)*min(r,h)*.62;}
      vec4 field(vec3 p,out float rad){ // xyz: noise coordinates, w: signed distance to the plume surface
        float z=max(p.z,0.);vec4 c=T(min(z,noz.z));float age=max(t-c.z,0.),wide=1.+z/9000.;vec2 w=vec2(-.8,.5)*age*min(z*.004,2.5);
        float s=max(noz.z-p.z,0.)/cosS;float R=4.4+min(.19*s,16.)*wide+(6.*sqrt(max(age-.4,0.))+.35*age)*wide;vec2 q=p.xy-c.xy-w;float r=length(q)*cosS;float d=r-R;
        if(p.z>noz.z)d=max(d,length(p-noz)-4.);back=s;rad=R;vec3 n=vec3(q/R*.42,c.w*.42+t*.02);
        float a=max(t,0.),k=1.-exp(-a*.16),G=12.+130.*k,H=8.+50.*(1.-exp(-a*.12));vec3 g=vec3(p.xy-vec2(6.*k,0.),p.z+8.);vec2 e=vec2(G*.8,G*1.2);float l=length(g.xy/e);float top=max(4.,H*max(.35,1.05-.55*l*l));float dg=(length(vec3(g.xy/e,g.z/top))-1.)*min(top,G)*.62;
        {float b=1.-exp(-max(a-.35,0.)*.55),r1=7.+(34.+62.*k)*b,h1=5.+(20.+38.*k)*b;float dl=min(lobe(p.xy,vec2(8.,88.+(26.+70.*k)*b),g.z,r1,h1),lobe(p.xy,vec2(-80.-(26.+70.*k)*b,-9.),g.z,r1,h1));dl=min(dl,lobe(p.xy,vec2(-36.-(16.+50.*k)*b,36.+(16.+50.*k)*b),g.z,r1*.7,h1*.8));dg=min(dg,dl);} // the clouds roll out of the three flame ducts
        float rg=min(H*.75,G*.5);gapD=min(d-rad*.5,dg-rg*.5);if(dg/rg<d/rad){d=dg;rad=rg;n=vec3(g.xy/(G*.62+18.),g.z/52.-a*.03+l*.3);back=1e3;}
        return vec4(n,d);}
      float dens(vec4 f,float rad,bool fine){float L=rad*.62;float e=-f.w/L;if(e<-.75)return 0.;vec3 q=f.xyz;vec4 a=texture(n3,q);float n=a.r*.6+a.g*.28+a.b*.12;if(fine){vec4 b=texture(n3,q*3.7+.3);n=n*.8+(b.r*.5+b.g*.3+b.b*.2)*.2;}return smoothstep(0.,.22,e+(n-.56)*1.9);}
      void main(){vec3 dw=ray(),d=toL*dw;float tm=dist(dw)*100.;tm=min(tm,1.5e5);if(d.z<-1e-5)tm=min(tm,(eye.z+8.)/-d.z);
        float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float x=0.,A=1.;vec3 C=vec3(0.);float old=exp(-max(t-131.7,0.)/40.);
        vec3 sc=mix(vec3(1.,.72,.45),vec3(1.,.93,.84),clamp(sunL.z*2.6+eye.z/2e4,0.,1.))*2.5*day;float mu=dot(d,sunL),ph=.55+.75*pow(max(mu,0.),6.)+.25*mu*mu;
        for(int i=0;i<140;i++){vec3 p=eye+d*x;if(x>tm||A<.012||p.z>noz.z+60.&&d.z>=0.)break;float rad;vec4 f=field(p,rad);float gap=gapD;
          if(gap>0.){x+=max(gap*.72,.8+x*.014)+(i==0?h*2.:0.);continue;}
          float st=clamp(rad*.13,.7,60.)*(.75+.5*h)*(1.+x*.0006);float bk=back,D=dens(f,rad,x<rad*60.);
          if(D>.004){float age=clamp(rad/26.,.2,8.);float k=D*min(.34,2.6/rad+.02)*old/(1.+p.z/9000.);
            float sh=0.,ls=rad*.22;for(int j=1;j<5;j++){float r2;vec4 g=field(p+sunL*ls,r2);sh+=dens(g,r2,false)*ls*.6;ls*=1.9;}
            float bz=min(.34,2.6/rad+.02);float lit=exp(-sh*bz*.5)*.78+exp(-sh*bz*.09)*.22;
            float hot=bk<900.?exp(-bk/52.)*smoothstep(.0,.55,-f.w/rad+.32):0.;vec3 q=p-noz;float gl=exp(-length(q)/85.);
            vec3 alb=mix(vec3(.93,.90,.86),vec3(.80,.70,.58),bk>=900.?.45*exp(-max(p.z,0.)/22.):0.);
            vec3 e=alb*(sc*lit*ph*.62+vec3(.34,.42,.55)*day*(.55+.45*clamp(p.z/30.,0.,1.)))+alb*vec3(1.,.50,.17)*gl*2.4*step(t,131.7)+mix(vec3(1.,.42,.10),vec3(1.,.86,.60),hot)*hot*11.*step(t,131.7);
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
  setTrail(fn){const a=this.trail.image.data,ts=[];let z=0;for(let t=0;t<=131.7;t+=.25){const p=fn(t);ts.push([p[2]*1000,p[0]*1000,p[1]*1000,t])}let j=0,ze=0,pz=0;for(let i=0;i<512;i++){z=(i/511)**2*ZMAX;while(j<ts.length-2&&ts[j+1][0]<z)j++;const A=ts[j],B=ts[j+1],k=Math.min(1.5,Math.max(0,(z-A[0])/(B[0]-A[0]||1)));ze+=(z-pz)/(24*(1+z/6000));pz=z;a.set([A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+(B[3]-A[3])*k,ze],i*4)}this.trail.needsUpdate=true}
  size(w,h){this.A.setSize(w,h);const k=this.vol;this.B.setSize(Math.max(2,w*k|0),Math.max(2,h*k|0));this.u.px.value.set(1/(w*k),1/(h*k))}
  render(o){ // o: {t, up, sun (world), h0 km, air, smoke, eyeL (m), noz (m), slope, basis:[e,n,u]}
    const{gl,u,cam}=this;u.t.value=o.t;u.h0.value=o.h0;u.air.value=o.air;u.day.value=o.day;u.on.value=o.smoke?1:0;u.up.value.set(...o.up);u.sun.value.set(...o.sun);u.far.value=cam.far;
    u.iP.value.copy(cam.projectionMatrixInverse);u.iV.value.setFromMatrix4(cam.matrixWorld);cam.getWorldDirection(u.fwd.value);
    const[e,n,z]=o.basis;u.toL.value.set(...e,...n,...z);u.eye.value.set(...o.eyeL);u.noz.value.set(...o.noz);u.cosS.value=o.slope;u.sunL.value.set(...o.sun).applyMatrix3(u.toL.value);
    gl.setRenderTarget(this.A);gl.render(this.scene,cam);if(o.smoke){gl.setRenderTarget(this.B);gl.render(this.sSm,this.ortho)}gl.setRenderTarget(null);gl.render(this.sFx,this.ortho)}
}
