/* 地面。1 單位 = 10 公分：小車長約 15 公分，每條路約 12 公尺。往 -z 開 */
let LV,LEN,EX,EY,HOUSE,HF,PARK,BOOTS,ICES,CRACKS,RAMPS,ARC,CU,HI;
const cx=s=>smooth(2,26,s)*(CU[0]*Math.sin(s*CU[1]+CU[2])+CU[3]*Math.sin(s*CU[4]+CU[5])),roadY=s=>HI[0]*Math.sin(s*HI[1]+HI[2])+HI[3]*Math.sin(s*HI[4]+HI[5])-.004*s;
/* 太空人的鞋印：中心、方向、左右腳 */
const STEPS=[[-7.5,2.8,1.35,1],[-3.2,.4,1.3,-1],[1.4,.6,1.42,1],[5.8,-2.2,1.3,-1],[10.4,-2.2,1.36,1]];
function setLevel(l){LV=l;LEN=l.len;CU=l.curve;HI=l.hill;EX=cx(LEN);EY=roadY(LEN);HOUSE={x:EX+4.1,z:-LEN-3.6,yaw:-.52};HF=[Math.sin(HOUSE.yaw),Math.cos(HOUSE.yaw)];PARK={x:EX-.15,z:-LEN+1.2,a:-.12};
  BOOTS=l.boots.flatMap(s=>STEPS.map(([x,z,a,f])=>({x:x+cx(s),z:z-s,y:s,c:Math.cos(a),s:Math.sin(a),f})));ICES=l.ice.map(([s,L,w])=>({s,l:L,w,y:roadY(s)-.13}));CRACKS=l.cracks;RAMPS=[];
  for(const[a,b,h]of l.ramps)RAMPS.push({a,b,h,w:1.25,x:cx((a+b)/2),y:height(cx(a),-a)-.05});
  ARC=[0];for(let i=1;i<=LEN*2;i++)ARC[i]=ARC[i-1]+Math.hypot(.5,cx(i/2)-cx(i/2-.5));KEEP.length=HITS.length=AOS.length=0;}
const iceD=(c,d,s)=>Math.hypot((s-c.s)/c.l,(d-.2)/c.w)+fbm(s*.35,d*.5,2)*.42;
const iceAt=s=>ICES.find(c=>Math.abs(s-c.s)<c.l*1.7);
function height(x,z){const s=-z,c=cx(s),d=x-c,a=Math.abs(d);let h=roadY(clp(s,-20,LEN+8));
  const hd=Math.hypot(x-HOUSE.x,z-HOUSE.z),yard=1-smooth(5,11,hd);
  const bank=smooth(2.1,6.2,a+fbm(x*.22,z*.22,2)*1.6)*(1-yard);
  h+=bank*(1.25+fbm(x*.13+5,z*.13,3)*1.7)+smooth(7,30,a)*(2.6+fbm(x*.05,z*.05,3)*5);
  h+=fbm(x*.8,z*.8,3)*mix(.16,.42,bank)*(1-yard*.75)+fbm(x*2.9,z*2.9,2)*.05;
  h-=(Math.exp(-(((a-.62)/.3)**2))*.055)*(1-smooth(LEN-4,LEN,s)); /* 舊的車轍 */
  const I=iceAt(s);if(I)h=mix(h,I.y-.16,1-smooth(.72,1.12,iceD(I,d,s)));
  for(const k of CRACKS){const cr=s-k-.5*Math.sin(d*.55)-fbm(d*.6,3+k-78,2)*.8;if(Math.abs(cr)<4)h-=.95*Math.exp(-((cr/.85)**2))*(1-smooth(9,15,a));}
  for(const b of BOOTS){const Z=z-b.z;if(Z*Z>5)continue;const X=x-b.x,u=X*b.s-Z*b.c,v=(X*b.c+Z*b.s)*b.f;if(u*u+v*v>5)continue; /* u 腳尖方向 */
    const w=(u>.15?.62:u>-.55?mix(.46,.62,(u+.55)/.7):.5),e=Math.max(Math.abs(u)-1.05,0),r=Math.hypot(e/.52,(v-.06*Math.cos(u*1.6))/w);
    if(r<1.1)h=mix(h,roadY(b.y),.75*(1-smooth(.9,1.1,r)));h+=-.3*(1-smooth(.88,1.0,r))+.1*Math.exp(-(((r-1.2)/.14)**2));if(r<.95)h+=.12*smooth(-.25,.25,Math.sin(u*8.2));}
  return h;}
const rampAt=s=>RAMPS.find(r=>s>r.a-.1&&s<r.b);
/* 車輪踩到的高度：地面、冰面或太陽能板跳台 */
function solid(x,z){let h=height(x,z);const s=-z,I=iceAt(s),r=rampAt(s);if(I&&iceD(I,x-cx(s),s)<1.12)h=Math.max(h,I.y);
  if(r&&Math.abs(x-r.x)<r.w)h=Math.max(h,r.y+(s-r.a)/(r.b-r.a)*r.h);return h;}
const onIce=(x,z)=>{const s=-z,I=iceAt(s);return!!I&&iceD(I,x-cx(s),s)<1&&height(x,z)<I.y;};
/* 剩下的路程（公尺） */
const left=s=>{const q=clp(s*2,0,LEN*2-1e-4),i=Math.floor(q);return(ARC[LEN*2]-mix(ARC[i],ARC[i+1],q-i))/10+(s<0?-s/10:0);};

/* 痕跡圖：紅＝輪胎痕，綠＝貼地陰影 */
const TR={x0:-14,z0:6,w:28,l:148,W:768,H:4096};
function trailInit(R){TR.rt=new T.WebGLRenderTarget(TR.W,Math.min(TR.H,R.capabilities.maxTextureSize),{depthBuffer:false,generateMipmaps:false});TR.rt.texture.anisotropy=4;
  TR.cam=new T.OrthographicCamera(0,TR.w,0,-TR.l,-1,1);TR.sc=new T.Scene();
  const q=(col,f)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.MaxEquation,uniforms:{k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform float k;void main(){float a=${f};gl_FragColor=vec4(${col});}`}));m.frustumCulled=false;return m;};
  TR.tire=[];for(let i=0;i<6;i++){const m=q('a*k,0.,0.,1.','(1.-smoothstep(.6,1.,abs(u.x)))');TR.tire.push(m);}TR.ao=q('0.,a*k,0.,1.','pow(max(1.-dot(u,u),0.),1.2)');TR.lit=q('0.,0.,a*k,1.','pow(max(1.-dot(u,u),0.),2.)');U.trail.value=TR.rt.texture;}
function trailDraw(R,ms){const t=R.getRenderTarget(),a=R.autoClear;R.autoClear=false;R.setRenderTarget(TR.rt);for(const m of ms)TR.sc.add(m);R.render(TR.sc,TR.cam);for(const m of ms)TR.sc.remove(m);R.setRenderTarget(t);R.autoClear=a;}
function trailReset(R,aos){const t=R.getRenderTarget();R.setRenderTarget(TR.rt);R.setClearColor(0,1);R.clear();R.setRenderTarget(t);for(const[x,z,r,k]of aos){TR.ao.position.set(x-TR.x0,z-TR.z0,0);TR.ao.scale.set(r*2,r*2,1);TR.ao.material.uniforms.k.value=k;trailDraw(R,[TR.ao]);}for(const[x,z,r,k]of LIT){TR.lit.position.set(x-TR.x0,z-TR.z0,0);TR.lit.scale.set(r*2,r*2,1);TR.lit.material.uniforms.k.value=k;trailDraw(R,[TR.lit]);}}

function loadTex(src){const t=new T.TextureLoader().load(src);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;}
const TX={sand:loadTex(HDTEX.sand),rock:loadTex(HDTEX.rock)};

function ground(hi){const m=once('ground',()=>patch(new T.MeshStandardMaterial({roughness:.93}),{uni:{tS:{value:TX.sand},tR:{value:TX.rock}},pars:`uniform sampler2D tS,tR,trail;vec2 tuv(vec2 p){return vec2((p.x-(${TR.x0}.))/${TR.w}.,1.+(p.y-${TR.z0}.)/${TR.l}.);}
    float gH(vec2 p){float r=texture2D(trail,tuv(p)).r;return texture2D(tS,p*.19).g*.15*(1.-r*.6)+texture2D(tS,p.yx*.53+.3).g*.05*(1.-r*.8)-r*(.06+.025*sin((p.x*.2+p.y)*40.));}
    float gL=0.;vec2 gT=vec2(0.);`,
    frag:`{vec2 p=vWP.xz;float m=n3(vec3(p*.32,1.)),m2=n3(vec3(p*1.7,4.));vec3 a=texture2D(tS,p*.19).rgb,b=texture2D(tS,p.yx*.53+.3).rgb;float big=texture2D(tS,p*.041).g;
      float l=a.r*.65+b.r*.35;vec3 g=mix(vec3(.135,.048,.022),vec3(.60,.275,.13),smoothstep(.12,.78,l*.75+big*.2+m*.12));g=mix(g,vec3(.33,.20,.15)*(.35+a.r*1.3),a.b*.75);g=mix(g,g*vec3(1.18,.86,.68),smoothstep(.4,.7,m2)*.7);g*=.55+.6*smoothstep(.1,.6,a.g);vec3 tt=texture2D(trail,tuv(p)).rgb;gT=tt.rg;gL=tt.b;{float fr=smoothstep(.42,.78,m*.6+a.g*.45+(normalize(vWN).y-.9)*.8)*frost;g=mix(g,vec3(.62,.66,.74)*(.6+.5*a.g),fr*.8);}
      float sl=1.-normalize(vWN).y;g*=mix(1.,.62,smoothstep(.08,.4,sl));g*=1.-gT.r*.5;
      diffuseColor.rgb=g;}`,
    norm:`{float f=1.-smoothstep(14.,42.,length(vWP-cameraPosition));if(f>0.){vec2 p=vWP.xz;float e=.022,h=gH(p);vec2 g=vec2(gH(p+vec2(e,0.))-h,gH(p+vec2(0.,e))-h)/e;normal=normalize((viewMatrix*vec4(normalize(normalize(vWN)-vec3(g.x,0.,g.y)*f*.95),0.)).xyz);}}`,
    light:`outgoingLight*=1.-gT.g*.72;outgoingLight+=diffuseColor.rgb*vec3(1.,.6,.26)*gL*gL*pool;`}));
  const G=new T.Group(),nx=hi?150:84,off=[];for(let i=0;i<=nx;i++){const u=i/nx*2-1,b=Math.abs(u);off.push(Math.sign(u)*(b*7.2+b**4*52));}
  const zs=[];for(let z=16;z>-LEN-12;z-=hi?.15:.26)zs.push(z);for(let z=zs.at(-1),d=.4;z>-250;d*=1.12)zs.push(z-=d);
  const ch=hi?120:70;for(let k=0;k<zs.length-1;k+=ch){const zz=zs.slice(k,k+ch+1),n=zz.length,P=new Float32Array(n*(nx+1)*3),N=new Float32Array(P.length),I=[];
    zz.forEach((z,j)=>off.forEach((o,i)=>{const c=cx(clp(-z,0,LEN+12))*(1-smooth(10,50,Math.abs(o))),x=c+o,e=.06,h=height(x,z),q=(j*(nx+1)+i)*3;P[q]=x;P[q+1]=h;P[q+2]=z;let a=(h-height(x+e,z))/e,b=(h-height(x,z+e))/e;const l=1/Math.hypot(a,1,b);N[q]=a*l;N[q+1]=l;N[q+2]=b*l;
      if(i<nx&&j<n-1){const v=j*(nx+1)+i;I.push(v,v+1,v+nx+1,v+1,v+nx+2,v+nx+1);}}));
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setIndex(I);const M=new T.Mesh(g,m);M.receiveShadow=true;G.add(M);}
  return G;}

/* 溫室漏水結成的薄冰 */
function ice(){const m=once('icem',()=>patch(new T.MeshPhysicalMaterial({color:'#3b2c2c',roughness:.07,metalness:0,transparent:true,opacity:.86,specularIntensity:1,ior:1.6,envMapIntensity:1.6}),{uni:{tR:{value:TX.rock}},pars:'uniform sampler2D tR,trail;',
    frag:`{vec2 p=vWP.xz;float c=abs(n3(vec3(p*1.1,2.))-.5)*2.;float k=(1.-smoothstep(.0,.028,c))*smoothstep(.35,.7,n3(vec3(p*.6,5.)));float w=n3(vec3(p*3.,7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.86,.95),k*.5+smoothstep(.7,.95,w)*.12);duK=smoothstep(.55,.95,w)*.12+k*.25;}`,
    norm:`{vec2 p=vWP.xz;vec2 g=vec2(n3(vec3(p*2.2,1.)),n3(vec3(p*2.2,9.)))-.5;normal=normalize((viewMatrix*vec4(g.x*.05,1.,g.y*.05,0.)).xyz);}`}));
  const G=new T.Group();for(const c of ICES){const g=new T.PlaneGeometry(9,c.l*2.6);g.rotateX(-PI/2);const q=new T.Mesh(g,m);q.position.set(cx(c.s),c.y,-c.s);q.receiveShadow=true;G.add(q);}return G;}

/* 天空 */
function sky(){const m=once('sky',()=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...U,top:U.top={value:new T.Color()}},vertexShader:'varying vec3 vWP;varying vec3 vWN;void main(){vWN=normal;vec4 q=modelMatrix*vec4(position,1.);vWP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader:GL+'uniform vec3 top;void main(){vec3 d=normalize(vWP-cameraPosition);vec3 c=mix(haze(d),top,smoothstep(.02,.75,d.y+(n3(vec3(d.xz/(d.y+.25)*2.2,1.))-.5)*.12));float s=max(dot(d,SUN),0.);c+=sunC*(smoothstep(.9988,.9994,s)*9.+pow(s,350.)*1.1+pow(s,28.)*.22);if(night>0.){vec3 q=d*190.;vec3 id=floor(q);float st=step(.9975,h3(id+7.));vec3 f=fract(q)-.5;c+=st*night*smoothstep(.5,.0,length(f))*vec3(1.1,1.15,1.3)*smoothstep(.02,.3,d.y)*(.35+h3(id)*1.6);}gl_FragColor=vec4(c,1.);}'}));
  const q=new T.Mesh(new T.SphereGeometry(300,32,20),m);q.frustumCulled=false;q.renderOrder=-1;return q;}
