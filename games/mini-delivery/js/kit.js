/* 共用工具：雜訊、合併模型、材質（全部材質都會蓋上灰塵並套同一種霧） */
const T=THREE,PI=Math.PI,$=q=>document.querySelector(q);
const clp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clp((x-a)/(b-a));return t*t*(3-2*t);};
const rng=s=>()=>{s=(s*16807+7)%2147483647;return s/2147483647;};
const hsh=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
const noi=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hsh(i,j),hsh(i+1,j),a),mix(hsh(i,j+1),hsh(i+1,j+1),a),b)*2-1;};
const fbm=(x,y,n=4)=>{let s=0,a=.5;for(let i=0;i<n;i++){s+=a*noi(x,y);x=x*2.03+17.1;y=y*2.03-9.4;a*=.5;}return s;};

/* 只做一次的東西（材質、貼圖），換關時不重做 */
const ONCE={},once=(k,f)=>ONCE[k]||(ONCE[k]=f());

/* 太陽在路的前方，永遠是逆光。U 是所有材質共用的數值 */
const SUN=new T.Vector3(-.3,.36,-1).normalize();
const U={fa:{value:new T.Color()},fb:{value:new T.Color()},sunC:{value:new T.Color()},fogK:{value:1},time:{value:0},frost:{value:0},night:{value:0},pool:{value:0},trail:{value:null}};
const v3=v=>`vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
const GL=`varying vec3 vWP;varying vec3 vWN;uniform vec3 fa,fb,sunC;uniform float fogK,frost,night,pool;const vec3 SUN=${v3(SUN)};
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 haze(vec3 dir){float s=max(dot(dir,SUN),0.);return mix(fa,fb,.22*s*s+.7*pow(s,9.));}
vec3 fogit(vec3 c,vec3 p){vec3 d=p-cameraPosition;float l=length(d);d/=l;float k=1.-exp(-pow(l*.0115*fogK,1.35)*(1.+.7*exp(-max(p.y,0.)*.35)));return mix(c,haze(d),k);}
`;
const MATS=[];
/* patch(材質, {dust 灰塵量, frag 額外的顏色程式, norm 額外的凹凸程式, light 額外的光, uni 額外數值}) */
function patch(m,o={}){MATS.push(m);const key=[o.dust||0,o.frag||'',o.norm||'',o.light||'',o.pars||''].join('|');m.customProgramCacheKey=()=>key;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.uni||{});
    s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
      #endif
      vWP=(modelMatrix*q).xyz;vWN=normalize(mat3(modelMatrix)*n);}`);
    const dust=o.dust?`{float a=n3(vWP*7.)*.55+n3(vWP*23.)*.45;float k=${o.dust.toFixed(2)}*(smoothstep(.35,1.,normalize(vWN).y)*.7+smoothstep(.55,.0,vWP.y-uGY)*.9);k=smoothstep(.42,.75,k*.75+a*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.17,.085),k*.85);duK=k;}`:'';
    s.fragmentShader=GL+'uniform float uGY;float duK=0.;\n'+(o.pars||'')+'\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+dust+(o.frag||''))
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,duK);'+(o.rough||''))
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.norm||''))
      .replace('#include <opaque_fragment>',(o.light||'')+'\n#include <opaque_fragment>\ngl_FragColor.rgb=fogit(gl_FragColor.rgb,vWP);');
    s.uniforms.uGY=m.userData.gy||(m.userData.gy={value:0});};return m;}
const std=(c,r=.6,me=0,o={dust:1},x={})=>patch(new T.MeshStandardMaterial({color:c,roughness:r,metalness:me,...x}),o);
const glow=(c,k=0)=>{const m=new T.MeshStandardMaterial({color:'#2a1a12',emissive:c,emissiveIntensity:k,roughness:.4});return patch(m);};

/* 合併：同一個材質的零件併成一個，畫起來快很多 */
function merge(gs){let n=0;gs=gs.map(g=>g.index?g.toNonIndexed():g);for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),V=new Float32Array(n*2);let i=0;
  for(const g of gs){P.set(g.attributes.position.array,i*3);N.set(g.attributes.normal.array,i*3);g.attributes.uv&&V.set(g.attributes.uv.array,i*2);i+=g.attributes.position.count;}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3));G.setAttribute('uv',new T.BufferAttribute(V,2));return G;}
const _o=new T.Object3D();_o.rotation.order='YXZ';
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{_o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);Array.isArray(s)?_o.scale.set(...s):_o.scale.setScalar(s);_o.updateMatrix();return g.clone().applyMatrix4(_o.matrix);};
/* parts：[模型, 材質] 清單 */
function build(parts,shadow=true){const by=new Map(),G=new T.Group();for(const[g,m]of parts){by.has(m)||by.set(m,[]);by.get(m).push(g);}for(const[m,l]of by){const q=new T.Mesh(merge(l),m);q.castShadow=shadow&&!m.transparent;q.receiveShadow=!m.transparent;G.add(q);}return G;}
/* 圓角方塊 */
function rbox(w,h,d,r=.06,n=4){const s=2*n+2,g=new T.BoxGeometry(w,h,d,s,s,s),p=g.attributes.position,N=g.attributes.normal,q=new T.Vector3(),c=new T.Vector3(),H=[w/2-r,h/2-r,d/2-r];
  for(let i=0;i<p.count;i++){const f=(v,k)=>{const L=[w,h,d][k]/2,t=Math.round((v/L+1)/2*s);return t<=n?-H[k]-r*Math.cos(t/n*PI/2)*1:t>=s-n?H[k]+r*Math.cos((s-t)/n*PI/2):v/L*0+mix(-H[k],H[k],(t-n)/(s-2*n));};
    q.set(f(p.getX(i),0),f(p.getY(i),1),f(p.getZ(i),2));c.set(clp(q.x,-H[0],H[0]),clp(q.y,-H[1],H[1]),clp(q.z,-H[2],H[2]));q.sub(c);const l=q.length();if(l>1e-6){q.divideScalar(l);N.setXYZ(i,q.x,q.y,q.z);p.setXYZ(i,c.x+q.x*r,c.y+q.y*r,c.z+q.z*r);}}
  return g;}
const cyl=(a,b,h,n=20,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o),ball=(r,n=20)=>new T.SphereGeometry(r,n,Math.ceil(n*.7)),tor=(r,t,n=24,a=PI*2)=>new T.TorusGeometry(r,t,8,n,a);
const tube=(pts,r,n=40,k=8,c=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>p.isVector3?p:new T.Vector3(...p)),c),n,r,k,c);
const lathe=(pts,n=32)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
