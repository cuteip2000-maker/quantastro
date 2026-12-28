// Picture pipeline: planet and sky as one full-screen shader, the craft on top, then glow and film response.
import * as THREE from './lib/three.module.js';
const VS=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}`;
const SKY=`precision highp float;varying vec2 uv0;uniform mat4 iP;uniform mat3 iV,toE;uniform float alt,t,ns;uniform vec3 sun;uniform sampler2D day,night,mw;
const float R=6371.,A=100.;const vec3 BR=vec3(.0058,.0135,.0331);const float BM=.0035;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.07+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec2 ll(vec3 e){return vec2(atan(e.y,e.x)/6.2831853+.5,asin(clamp(e.z,-1.,1.))/3.1415927+.5);}
float air(float mu){return 1./(max(mu,0.)+.50572*pow(max(6.08+asin(clamp(mu,-1.,1.))*57.3+max(-mu,0.)*0.,.35),-1.6364));}
void main(){vec4 q=iP*vec4(uv0*2.-1.,0.,1.);vec3 d=normalize(iV*(q.xyz/q.w));float r0=R+alt,b=r0*d.y,c=r0*r0-R*R,D=b*b-c;bool hit=D>0.&&b<0.;float tg=hit?-b-sqrt(D):0.;
  float ca=r0*r0-(R+A)*(R+A),Da=b*b-ca,ta=0.,tb=-1.;if(Da>0.){float s=sqrt(Da);ta=max(0.,-b-s);tb=-b+s;}if(hit)tb=tg;
  vec3 col=vec3(0.);float mu=dot(d,sun);
  if(!hit){vec3 e=toE*d;vec3 m=texture2D(mw,ll(e)).rgb;col=pow(m,vec3(1.6))*.30;vec3 g=floor(e*260.);float s=h3(g+7.);vec3 f=fract(e*260.)-.5;col+=step(.9962,s)*smoothstep(.34,.0,length(f))*(.25+1.6*fract(s*991.))*vec3(.9,.95,1.1);col+=vec3(1.,.9,.75)*smoothstep(.99996,.99999,mu)*40.;}
  else{vec3 p=vec3(0.,r0,0.)+d*tg,n=p/R,e=toE*n;vec2 u=ll(e);vec3 g=pow(texture2D(day,u).rgb,vec3(1.12))*.85;float sea=smoothstep(.0,.10,g.b-g.r);float m=dot(n,sun);
    float n1=fbm(e*46.)*.72+fbm(e*230.+3.)*.28,cl=smoothstep(.50,.74,n1);float tn=exp(-tg/420.);g*=1.+(fbm(e*900.)-.48)*.7*tn;
    float L=max(m,0.);vec3 st=exp(-(BR*8.+BM*1.2)*min(air(m),24.));vec3 lit=st*L*3.4+vec3(.018,.035,.07)*smoothstep(-.16,.12,m);col=g*lit;
    vec3 hv=normalize(sun-d);col+=sea*st*pow(max(dot(n,hv),0.),160.)*2.6*step(0.,m)*(1.-cl);
    float cs=fbm(e*230.+3.+toE*sun*.12);vec3 cc=lit*.62*(1.+(n1-cs*.28-n1*.72)*3.)+st*.10*smoothstep(-.03,.10,m);col=mix(col,cc,cl*.86);
    vec3 nt=texture2D(night,u).rgb;col+=nt*nt*vec3(1.4,.95,.5)*1.8*smoothstep(.04,-.12,m)*(1.-.75*cl);}
  if(tb>ta){int N=int(ns);float dt=(tb-ta)/ns;vec3 od=vec3(0.),S=vec3(0.),M=vec3(0.);for(int i=0;i<24;i++){if(i>=N)break;float x=(float(i)+.5)/ns;x=hit?1.-pow(1.-x,1.6):x;float w=hit?1.6*pow(1.-(float(i)+.5)/ns,.6):1.;vec3 p=vec3(0.,r0,0.)+d*(ta+(tb-ta)*x);float r=length(p),h=max(r-R,0.),e=exp(-h/8.),em=exp(-h/1.4);float m=dot(p/r,sun);
      float sh=m>0.?1.:smoothstep(-22.,4.,r*sqrt(max(0.,1.-m*m))-R);vec3 ex=BR*e+BM*em;float s=dt*w;od+=ex*s;vec3 T=exp(-od+ex*s*.5-(BR*8.*e+BM*1.4*em)*air(max(m,-.02)));S+=T*e*s*sh;M+=T*em*s*sh;}
    float pr=.0597*(1.+mu*mu),g=.76,pm=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);col=col*exp(-od)+(S*BR*pr+M*BM*pm)*13.;
    if(!hit){float hm=r0*sqrt(max(0.,1.-d.y*d.y))-R;if(d.y<0.)col+=vec3(.10,.22,.10)*exp(-pow((hm-95.)/5.,2.))*.05;}}
  gl_FragColor=vec4(min(col*.42,vec3(20.)),1.);}`;
const tri=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));return g};
export class Stage{
  constructor(cv){const gl=this.gl=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});gl.toneMapping=THREE.NoToneMapping;gl.outputColorSpace=THREE.LinearSRGBColorSpace;gl.info.autoReset=true;
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(38,1,.05,5000);this.T=tri();const W=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);W.needsUpdate=true;
    this.sun=new THREE.Vector3(.35,.13,-.93).normalize();
    this.u={iP:{value:new THREE.Matrix4()},iV:{value:new THREE.Matrix3()},toE:{value:new THREE.Matrix3()},alt:{value:70},t:{value:0},ns:{value:16},sun:{value:this.sun},day:{value:W},night:{value:W},mw:{value:W}};
    const sky=this.sky=new THREE.Mesh(this.T,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:SKY,uniforms:this.u,depthTest:false,depthWrite:false}));sky.frustumCulled=false;
    this.skyS=new THREE.Scene();this.skyS.add(sky);this.k1=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const cp=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 uv0;'+f,uniforms:u,depthTest:false,depthWrite:false});
    this.back=new THREE.Mesh(this.T,cp('uniform sampler2D s;void main(){gl_FragColor=texture2D(s,uv0);}',{s:{value:null}}));this.back.frustumCulled=false;this.back.renderOrder=-10;this.scene.add(this.back);
    this.L=new THREE.DirectionalLight('#ffd9b0',2.6);this.L.position.copy(this.sun).multiplyScalar(100);this.K=new THREE.DirectionalLight('#dbe6ff',2.0);this.K.position.set(30,60,90);this.H=new THREE.HemisphereLight('#26344f','#6f94c6',1.9);this.scene.add(this.L,this.K,this.H);
    this.Sk=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});this.A=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});this.M=[];for(let i=0;i<6;i++)this.M.push([0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false})));
    this.dn=cp(`uniform sampler2D s;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);float W=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 a=min(texture2D(s,uv0+vec2(i,j)*px).rgb,vec3(24.));float w=(i==0?2.:1.)*(j==0?2.:1.);if(th>0.)w/=1.+max(a.r,max(a.g,a.b));c+=a*w;W+=w;}c/=W;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.4,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,{s:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
    this.up=cp(`uniform sampler2D s,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)c+=texture2D(s,uv0+vec2(i,j)*px).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(texture2D(b,uv0).rgb+c/16.*k,1.);}`,{s:{value:null},b:{value:null},px:{value:new THREE.Vector2()},k:{value:1}});
    this.fin=cp(`uniform sampler2D s,b;uniform float t,ex;vec3 f(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 c=texture2D(s,uv0).rgb+texture2D(b,uv0).rgb*.085;vec2 v=uv0-.5;c*=ex*(1.-.55*dot(v,v));c=f(c);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));float n=fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/200.,1.);}`,{s:{value:null},b:{value:null},t:{value:0},ex:{value:1.05}});
    this.qs=new THREE.Scene();this.qm=new THREE.Mesh(this.T,this.dn);this.qm.frustumCulled=false;this.qs.add(this.qm)}
  size(w,h,pr,o){this.gl.setPixelRatio(pr);this.gl.setSize(w,h,false);const W=Math.max(2,Math.round(w*pr)),H=Math.max(2,Math.round(h*pr));this.W=W;this.H=H;if(this.A.samples!==o.aa){this.A.dispose();this.A=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:o.aa})}else this.A.setSize(W,H);this.Sk.setSize(Math.ceil(W*o.sky),Math.ceil(H*o.sky));this.u.ns.value=o.ns;this.M.forEach((m,i)=>m.forEach(r=>r.setSize(Math.max(2,W>>(i+1)),Math.max(2,H>>(i+1)))));this.cam.aspect=w/h}
  pass(m,to){this.qm.material=m;this.gl.setRenderTarget(to);this.gl.render(this.qs,this.k1)}
  // al: height of the eye in km, along: how far round the planet we have flown (km)
  render(al,along,t){const c=this.cam,u=this.u;c.updateMatrixWorld();c.updateProjectionMatrix();u.iP.value.copy(c.projectionMatrixInverse);u.iV.value.setFromMatrix4(c.matrixWorld);u.alt.value=al;
    // east-bound track over the Pacific towards North America, 30 degrees tilted
    const a=along/6371+this.lon0,ci=Math.cos(this.inc),si=Math.sin(this.inc),up=new THREE.Vector3(Math.cos(a),Math.sin(a)*ci,Math.sin(a)*si),fw=new THREE.Vector3(-Math.sin(a),Math.cos(a)*ci,Math.cos(a)*si),rt=new THREE.Vector3().crossVectors(fw,up);u.toE.value.set(fw.x,up.x,rt.x,fw.y,up.y,rt.y,fw.z,up.z,rt.z);
    const gl=this.gl;gl.setRenderTarget(this.Sk);gl.render(this.skyS,this.k1);this.back.material.uniforms.s.value=this.Sk.texture;gl.setRenderTarget(this.A);gl.clear();gl.render(this.scene,c);
    let s=this.A.texture,w=this.W,h=this.H;for(let i=0;i<6;i++){const d=this.dn.uniforms;d.s.value=s;d.px.value.set(1/w,1/h);d.th.value=i?0:.75;this.pass(this.dn,this.M[i][0]);s=this.M[i][0].texture;w=this.M[i][0].width;h=this.M[i][0].height}
    for(let i=4;i>=0;i--){const d=this.up.uniforms,q=i===4?this.M[5][0]:this.M[i+1][1];d.s.value=q.texture;d.b.value=this.M[i][0].texture;d.px.value.set(1/q.width,1/q.height);d.k.value=1;this.pass(this.up,this.M[i][1])}
    const f=this.fin.uniforms;f.s.value=this.A.texture;f.b.value=this.M[0][1].texture;f.t.value=t%97;this.pass(this.fin,null)}
}
Stage.prototype.lon0=2.9;Stage.prototype.inc=.62;
