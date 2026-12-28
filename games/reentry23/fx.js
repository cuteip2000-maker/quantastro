// The glow round a craft: a shock layer that hugs the windward side and a wake drawn out behind its outline.
// Shape comes from the craft's own outline seen along the airflow; stand-off distance from the usual density-ratio rule (0.78 x nose radius x density ratio, about 1/12 at these speeds).
import * as THREE from './lib/three.module.js';
const PI=Math.PI,NA=72,KF=12,KW=30;
const NO=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const VS=`attribute vec3 uvp;varying vec2 q;varying vec3 N,V,P;uniform float L,x0;void main(){q=uvp.xy;vec3 p=position;p.x-=uvp.z*L;P=p;vec4 w=modelMatrix*vec4(p,1.);N=mat3(modelMatrix)*normal;V=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`varying vec2 q;varying vec3 N,V,P;uniform float I,t,D,sh,hot,thin,vis;uniform vec3 cF,cW,cT;${NO}
void main(){vec3 v=normalize(V);float c=abs(dot(normalize(N),v));float a=q.x*6.28318;vec3 ring=vec3(cos(a),sin(a),0.);
  float o=0.;vec3 C;
  if(q.y<=0.){if(sh>.5)discard; // shock layer: brightest where we look along it, fading out at the very rim
    float e=min(1./(c+.12),6.)*.17*smoothstep(.0,.22,c);float n=.55+.9*n3(vec3(P.yz/D*8.,P.x/D*5.-t*3.));o=e*n*mix(1.15,.55,-q.y);C=mix(cF,cW,smoothstep(-.35,0.,q.y)*.55);}
  else{float s=q.y,f=t*(3.4+sh),w=n3(vec3(ring.xy*2.,s*4.+f*.6))-.5; // wake: long thin streaks torn off the shoulder
    vec3 r2=vec3(ring.xy+w*.22*s,0.);float n=n3(vec3(r2.xy*(4.+sh*2.),s*5.+f))*.45+n3(vec3(r2.xy*13.,s*7.+f*1.7))*.33+n3(vec3(r2.xy*34.,s*9.+f*2.6))*.22;float st=pow(smoothstep(.22,.82,n),1.6)*2.1;
    float soft=smoothstep(.0,sh<.5?.42:.6,c);float body=soft*(sh<.5?.28+.95*pow(1.-c,1.2):.85);
    float tear=smoothstep(-.12,.35,n-.25-s*.55+.35);float fall=exp(-s*(sh<.5?3.3:sh<1.5?3.9:4.6))*smoothstep(1.,.6,s)*tear;o=body*fall*(.16+st);o*=.32+.68*smoothstep(.02,.20,s);o+=soft*exp(-s*30.)*.38*(.4+st)*(sh<.5?1.:0.);
    C=mix(cW,cT,smoothstep(.03,.40,s+(n-.5)*.25));C=mix(C,cF,clamp(exp(-s*13.)*.9*(.5+n),0.,1.));C=mix(C,cF*1.1,sh*.18*smoothstep(.55,.9,n));}
  gl_FragColor=vec4(C*o*I*vis*(q.y<=0.?.42:.30),1.);}`;
export class Wake{
  // T: triangles of the craft turned into the flight attitude (air comes from +x)
  constructor(T,Rn){
    let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const t of T)for(const p of t)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
    const cy=this.cy=(lo[1]+hi[1])/2,cz=this.cz=(lo[2]+hi[2])/2,S=Math.max(hi[1]-lo[1],hi[2]-lo[2]);this.D=S;const h=S/50;
    const R=new Float32Array(NA),E=new Float32Array(NA).fill(-1e9),pts=[];
    const put=p=>{const y=p[1]-cy,z=p[2]-cz,r=Math.hypot(y,z);pts.push([p[0],r,(Math.atan2(z,y)/2/PI+1)%1*NA])};
    for(const t of T){const m=Math.max(Math.hypot(t[0][1]-t[1][1],t[0][2]-t[1][2]),Math.hypot(t[1][1]-t[2][1],t[1][2]-t[2][2]),Math.hypot(t[0][1]-t[2][1],t[0][2]-t[2][2])),n=Math.min(40,Math.max(1,Math.ceil(m/h)));for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const a=i/n,b=j/n,c=1-a-b;put([0,1,2].map(k=>t[0][k]*a+t[1][k]*b+t[2][k]*c))}}
    for(const p of pts){const a=Math.floor(p[2])%NA;if(p[1]>R[a])R[a]=p[1]}
    const ring=(A,n,mx)=>{for(;n--;){const B=A.slice();for(let i=0;i<NA;i++){const v=(B[(i+NA-1)%NA]+2*B[i]+B[(i+1)%NA])/4;A[i]=mx?Math.max(v,B[i]*.985):v}}};
    for(let i=0;i<NA;i++)if(!R[i])R[i]=R[(i+NA-1)%NA]||S/2;ring(R,3,1);
    // height of the windward side over the outline
    const H=[];for(let k=0;k<=KF;k++)H.push(new Float32Array(NA).fill(-1e9));for(const p of pts){const a=Math.floor(p[2])%NA,k=Math.min(KF,Math.round(p[1]/R[a]*KF));if(p[0]>H[k][a])H[k][a]=p[0]}
    let top=-1e9;for(let i=0;i<NA;i++)top=Math.max(top,H[0][i]);for(let i=0;i<NA;i++)H[0][i]=top;
    for(let k=1;k<=KF;k++){for(let w=0;w<NA;w++)for(let i=0;i<NA;i++)if(H[k][i]<-1e8){const a=H[k][(i+1)%NA],b=H[k][(i+NA-1)%NA];if(Math.max(a,b)>-1e8)H[k][i]=Math.max(a,b)}for(let i=0;i<NA;i++)if(H[k][i]<-1e8)H[k][i]=H[k-1][i];ring(H[k],4,1)}
    for(let r=0;r<2;r++)for(let i=0;i<NA;i++)for(let k=1;k<KF;k++)H[k][i]=Math.max(H[k][i],(H[k-1][i]+H[k+1][i])/2);
    const d=this.d=Math.max(.065*Rn,S*.02);this.x0=0;let xe=0;for(let i=0;i<NA;i++)xe+=H[KF][i]/NA;this.x0=xe;let mR=0;for(let i=0;i<NA;i++)mR+=R[i]/NA;
    const sb=Math.max(0,xe-lo[0])/S/6;const make=(sh,sc)=>{const P=[],U=[],I=[];const f0=sh?KF:0;for(let k=f0;k<=KF;k++)for(let i=0;i<=NA;i++){const j=i%NA,a=(j+.5)/NA*2*PI,u=k/KF,r=(R[j]+d*1.2)*u*(sh?sc:1);P.push(H[k][j]+d*(1-.35*u)-(sh?S*.02:0),cy+Math.cos(a)*r,cz+Math.sin(a)*r);U.push(i/NA,u-1,0)}
      for(let k=1;k<=KW;k++){const s=Math.pow(k/KW,1.7);for(let i=0;i<=NA;i++){const j=i%NA,a=(j+.5)/NA*2*PI,b=Math.min(1,s*3.2),neck=1-.22*Math.sin(Math.min(1,Math.max(0,s-sb)*6)*PI)*(1-s),r=((R[j]+d*1.2)*(1-b)+(R[j]*.35+mR*.75)*b)*neck*(1+s*.75)*(sh?sc*(1+s*.4):1);const x=(H[KF][j]+d*.4)*(1-b)+xe*b;P.push(x,cy+Math.cos(a)*r,cz+Math.sin(a)*r);U.push(i/NA,s,s*S)}}
      const rows=(sh?1:KF+1)+KW,w=NA+1;for(let k=0;k<rows-1;k++)for(let i=0;i<NA;i++){const a=k*w+i,b=a+w;I.push(a,b,a+1,a+1,b,b+1)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uvp',new THREE.Float32BufferAttribute(U,3));g.setIndex(I);{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.array[i*3]-=U[i*3+2]*7;g.computeVertexNormals();for(let i=0;i<p.count;i++)p.array[i*3]+=U[i*3+2]*7}const n=g.attributes.normal;for(let k=0;k<rows;k++){const a=k*w,b=a+NA;for(let c=0;c<3;c++){const v=(n.array[a*3+c]+n.array[b*3+c])/2;n.array[a*3+c]=n.array[b*3+c]=v}}g.boundingSphere=new THREE.Sphere(new THREE.Vector3(xe-S*3,cy,cz),S*5.5);return g};
    this.g=new THREE.Group();this.u={I:{value:0},t:{value:0},D:{value:S},L:{value:8},x0:{value:xe},vis:{value:1},hot:{value:0},thin:{value:0},cF:{value:new THREE.Color()},cW:{value:new THREE.Color()},cT:{value:new THREE.Color()}};
    this.m=[[0,1],[1,.74],[2,.42]].map(([sh,sc])=>{const m=new THREE.Mesh(make(sh,sc),new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{...this.u,sh:{value:sh}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));m.renderOrder=5+sh;this.g.add(m);return m});
    // bits of burnt shield carried off
    const n=70,sp=[],k=[];for(let i=0;i<n;i++){const a=Math.random()*2*PI,j=Math.floor(a/2/PI*NA)%NA,r=R[j]*(.75+Math.random()*.3),x=xe-S*.05;for(const e of[0,1]){sp.push(x,cy+Math.cos(a)*r,cz+Math.sin(a)*r);k.push(i/n+Math.random()*.0,e,Math.random())}k[k.length-1]=k[k.length-4]}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));g.setAttribute('k',new THREE.Float32BufferAttribute(k,3));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(xe-S*3,cy,cz),S*5.5);
    this.su={t:this.u.t,D:this.u.D,L:this.u.L,I:this.u.I,vis:this.u.vis,on:{value:0},cc:{value:new THREE.Vector2(cy,cz)}};this.sp=new THREE.LineSegments(g,new THREE.ShaderMaterial({uniforms:this.su,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 k;uniform float t,D,L;uniform vec2 cc;varying float a;void main(){float f=fract(t*(.35+k.z*.5)+k.x*7.);float s=pow(f,1.5)+k.y*.035*(.3+f);vec3 p=position;p.x-=s*D*L*.7;p.yz=cc+(p.yz-cc)*(1.+s*.5);p.y+=sin(k.x*40.+f*5.)*D*.05*f;a=(1.-f)*(1.-k.y*.8)*step(.02,f);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,
      fragmentShader:`varying float a;uniform float I,on,vis;void main(){gl_FragColor=vec4(vec3(1.,.62,.28)*a*a*2.2*I*on*vis,1.);}`}));this.g.add(this.sp)}
  // q: heating W/cm2, V: km/s, h: km, ab: how much the shield sheds
  set(q,V,h,t,ab){const I=Math.min(2.6,Math.pow(Math.max(0,q)/55,.42))*Math.min(1,Math.max(0,(V-1.6)/2.2)),u=this.u;u.I.value=I;u.t.value=t%1000;u.L.value=3+6*Math.min(1,I)*Math.min(1,V/7.5)+Math.max(0,I-1)*1.6;const k=Math.min(1,Math.max(0,(V-8)/3)),c=Math.min(1,Math.max(0,(V-2.5)/4));
    u.cF.value.setRGB(1,.36+.40*k,.10+.50*k);u.cW.value.setRGB(1,.27+.12*k,.20+.30*k);u.cT.value.setRGB(.95-.25*k,.10+.08*k,.30*c+.28*k+.05);this.su.on.value=ab;this.g.visible=I>.012;return I}
}
