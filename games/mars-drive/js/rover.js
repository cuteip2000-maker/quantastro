/* 六輪探測車：外形是 NASA/JPL-Caltech 公開的毅力號 3D 模型，尺寸、重量、輪子大小也照官方公布的數字。
   每顆輪子各自算懸吊和抓地力，重力改一個數字，手感就全變了。
   只有馬力是遊戲用的：真的車每小時最多走 152 公尺，「車速：真實」就是照那個速度。 */
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const GM=3.71,GE=9.81;
/* 輪心位置（公尺，照模型量的）、輪子半徑、懸吊長度、重量 1025 公斤 */
const WR=.263,WX=1.0625,WZ=1.095,L0=.5,L1=.12,MASS=1025,Y0=WR+.38;
const WH=[[WX,WZ,1],[-WX,WZ,1],[1.185,-.09,0],[-1.185,-.09,0],[WX,-1.165,-1],[-WX,-1.165,-1]];
const TOPR=152/3600,TOPG=17;
const mats={};const MT=()=>mats;
const GEO={};
/* 讀模型：位置、法線、貼圖座標、顏色（含金屬感和粗糙度）、面，壓縮在 model.js */
async function loadModel(){const u=Uint8Array.from(atob(NASA_MODEL.bin),c=>c.charCodeAt(0)),b=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());let o=0;
  const pl=(n,w)=>{const r=new Uint8Array(n*w);for(let k=0;k<w;k++)for(let i=0;i<n;i++)r[i*w+k]=b[o++];return r.buffer;};
  for(const k in NASA_MODEL.parts){const m=NASA_MODEL.parts[k],n=m.v,q=new Uint16Array(pl(n,6)),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=m.lo[i%3]+q[i]*m.sc[i%3];const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(pl(n,3)),3,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(pl(n,4)),2,true));const c=new Uint8Array(pl(n,5)),C=new Uint8Array(n*3),M=new Uint8Array(n*2);for(let i=0;i<n;i++){C.set(c.subarray(i*5,i*5+3),i*3);M.set(c.subarray(i*5+3,i*5+5),i*2);}g.setAttribute('color',new T.BufferAttribute(C,3,true));g.setAttribute('mr',new T.BufferAttribute(M,2,true));
    const d=new Uint32Array(pl(m.i,4)),I=new Uint32Array(m.i);let t=0;for(let i=0;i<m.i;i++){t+=(d[i]>>>1)^-(d[i]&1);I[i]=t;}g.setIndex(new T.BufferAttribute(I,1));GEO[k]=g;}
  const x=await new T.TextureLoader().loadAsync(NASA_MODEL.tex);x.flipY=false;x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;NASA_MODEL.bin=NASA_MODEL.tex=null;
  const m=mats.nasa=hazy(new T.MeshStandardMaterial({map:x,vertexColors:true,roughness:1,metalness:1,side:T.DoubleSide})),f=m.onBeforeCompile;
  m.onBeforeCompile=s=>{f(s);s.vertexShader='attribute vec2 mr;varying vec2 vMR;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMR=mr;');s.fragmentShader='varying vec2 vMR;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=max(vMR.y,.2);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.x*.75;');};}
/* 零件：把模型的一塊搬到轉軸當原點的位置 */
const part=(k,p,x=0,y=0,z=0)=>{const o=new T.Mesh(GEO[k],mats.nasa);o.position.set(-x,-y,-z);o.castShadow=o.receiveShadow=true;p.add(o);return o;},grp=(p,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o;};
function makeDroneModel(){const g=new T.Group(),b=grp(g),rot=[grp(b),grp(b)];part('dbody',b);part('rotA',rot[0]);part('rotB',rot[1]);rot[0].rotation.y=1.2;rot[1].rotation.y=2.3;
  const dm=new T.MeshBasicMaterial({color:'#2a2422',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),disc=[.315,.42].map(y=>{const o=new T.Mesh(new T.CircleGeometry(.56,40),dm);o.rotation.x=-Math.PI/2;o.position.y=y;o.visible=false;b.add(o);return o;});
  g.userData={b,rot,disc,sp:0};return g;}
/* 搖臂懸吊：前輪連在主搖臂，中輪和後輪連在後搖臂，兩邊的主搖臂由車頂的差速桿牽著，一邊抬高、另一邊就壓低 */
const PV=[.9,.2],BG=[.67,-.54];// 主搖臂接車身的軸、後搖臂的軸（高、前後）
function makeRover(scene){const g=new T.Group();scene.add(g);const m=grp(g,0,-Y0,0),body=grp(m);part('body',body);const mast=grp(body,-.557,1.922,.713);part('head',mast,-.557,1.922,.713);
  /* 機械手臂：肩、肘、腕三個轉軸，照模型裡的關節位置 */const aU=grp(body,0,.823,1.342),aF=grp(aU,0,0,.819),aT=grp(aF,0,.753,0);part('armU',aU,0,.823,1.342);part('armF',aF,0,.823,2.161);part('armT',aT,0,1.576,2.161);const diff=grp(body,0,0,-.14);part('diff',diff,0,0,-.14);
  const side=['L','R'].map((s,i)=>{const X=(i?-1:1)*WX,rk=grp(m),bo=grp(m);part('rocker'+s,rk);part('bogie'+s,bo);const sf=grp(rk,X,0,WZ),sb=grp(bo,X,0,-1.165);part('steerF'+s,sf,X,0,WZ);part('steerB'+s,sb,X,0,-1.165);return{rk,bo,sf,sb,md:grp(bo,(i?-1:1)*1.185,0,-.09),a:0,px:0};});
  const W=WH.map(([x,z,s],i)=>{const S=side[i%2],k=i<2?S.sf:i<4?S.md:S.sb,h=grp(k,0,WR,0);h.scale.x=x<0?-1:1;const w=grp(h);part('wheel',w,WX,WR,WZ);return{k,w,x,z,s,L:L0-.12,v:0,on:false,ws:0,n:0,rot:0,slip:0,sa:0,pa:Math.atan(-z/x),pr:-Math.sign(x)*Math.hypot(x,z)};});
  const R={g,W,body,mast,arm:[aU,aF,aT],p:V3(),q:new T.Quaternion(),v:V3(),w:V3(),steer:0,piv:0,air:0,on:0,imp:0,slip:0};
  /* 把一根搖臂擺到兩個點都對上的位置：ro 是轉軸物件，點用（高、前後）表示 */
  const fit=(o,a,b,A,B)=>{const t=Math.atan2(B[1]-A[1],B[0]-A[0])-Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(t),s=Math.sin(t),my=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;o.rotation.x=t;o.position.y=(A[0]+B[0])/2-(my*c-mz*s);o.position.z=(A[1]+B[1])/2-(my*s+mz*c);return[t,c,s];},at=(o,r,p)=>[p[0]*r[1]-p[1]*r[2]+o.position.y,p[0]*r[2]+p[1]*r[1]+o.position.z];
  R.pose=()=>{g.position.copy(R.p);g.quaternion.copy(R.q);const h=i=>Y0-W[i].L;
    side.forEach((S,i)=>{const M=[WR,-.09],K=[WR,-1.165],r=fit(S.bo,M,K,[h(2+i),-.09],[h(4+i),-1.165]),B=at(S.bo,r,BG),q=fit(S.rk,[WR,WZ],BG,[h(i),WZ],B);S.a=q[0];S.px=at(S.rk,q,PV)[0]-PV[0];});
    const[l,r]=side,av=(l.a+r.a)/2,lift=(l.px+r.px)/2,ro=(l.px-r.px)/1.6;body.rotation.set(av,0,ro);body.position.set(0,PV[0]+lift-(PV[0]*Math.cos(av)-PV[1]*Math.sin(av)),PV[1]-(PV[0]*Math.sin(av)+PV[1]*Math.cos(av)));diff.rotation.y=cl((l.a-r.a)*.35,-.2,.2);
    for(const w of W){if(w.s)w.k.rotation.y=w.sa;w.w.rotation.x=w.rot;}};
  return R;}

/* 物理 */
const inr=V3(600,900,650),_a=V3(),_b=V3(),_c=V3(),_d=V3(),_f=V3(),_t=V3(),_r=V3(),_u=V3(),_m=V3(),_N=V3(),_u2=V3(),_iq=new T.Quaternion(),_dq=new T.Quaternion();
const PTS=[];for(const x of[-.6,.6])for(const z of[-1.1,0,.95])PTS.push(V3(x,.02,z));PTS.push(V3(-.7,.6,.8),V3(.65,.6,1.2),V3(-.5,.65,-1.7),V3(.5,.65,-1.7),V3(-.5,1.2,-1.08),V3(.46,.12,1.4),V3(.35,1.2,2.2),V3(-.55,1.5,.75));
function place(R,x,z,hd){let y=-1e9;R.v.set(0,0,0);R.w.set(0,0,0);landN(x,z,_N,1.6);_f.set(Math.sin(hd),0,-Math.cos(hd));_f.addScaledVector(_N,-_f.dot(_N)).normalize();_r.crossVectors(_N,_f);R.q.setFromRotationMatrix(new T.Matrix4().makeBasis(_r,_N,_f));
  for(const w of WH){_a.set(w[0],0,w[1]).applyQuaternion(R.q);y=Math.max(y,roadH(x+_a.x,z+_a.z)-_a.y);}R.p.set(x,y+WR+L0-.1,z);R.W.forEach(w=>{w.L=L0-.12;w.v=0;});R.air=0;}
function stepRover(R,c,g,dt){ // c: th 油門 -1~1, st 轉向 -1~1, br 煞車
  const F=_m.set(0,-MASS*g,0).clone(),Q=V3();_u.set(0,1,0).applyQuaternion(R.q);_f.set(0,0,1).applyQuaternion(R.q);const fwd=R.v.dot(_f),sp=Math.abs(fwd);
  const mx=lerp(.55,.12,smooth(3,17,sp));R.steer+=cl(c.st*mx-R.steer,-dt*1.9,dt*1.9);let on=0,slip=0,kN=5300*Math.max(1,g/GM*.8);
  /* 停著只按轉彎：四個角的輪子轉斜，原地打轉（真的毅力號也會） */const pv=c.st&&!c.th&&!c.br&&sp<.7&&R.on>3;R.piv=cl(R.piv+(pv?dt*2.4:-dt*3),0,1);const top0=c.real?TOPR:TOPG,wr=pv&&R.piv>.95?c.st*(c.real?TOPR/1.6:.75):0;for(const w of R.W)w.sa=lerp(w.s*R.steer,w.s?w.pa:0,smooth(0,1,R.piv));
  for(const w of R.W){_a.set(w.x,0,w.z).applyQuaternion(R.q);const px=R.p.x+_a.x,py=R.p.y+_a.y,pz=R.p.z+_a.z;let L=L0;w.on=false;w.n=0;
    if(_u.y>.25){const hx=px-_u.x*w.L,hz=pz-_u.z*w.L,gy=roadH(hx,hz);L=(py-gy-WR)/_u.y;if(L<L0){w.on=true;on++;const raw=L;L=Math.max(L,L1);landN(hx,hz,_N,.5);w.gx=hx;w.gy=gy;w.gz=hz;
      _b.set(_a.x-_u.x*(L+WR),_a.y-_u.y*(L+WR),_a.z-_u.z*(L+WR));_c.crossVectors(R.w,_b).add(R.v);const vn=_c.dot(_N);
      let N=kN*(L0-L)-(vn<0?1500:900)*vn;if(raw<L1)N+=52000*(L1-raw)-3200*Math.min(0,vn);N=cl(N,0,MASS*g*6);w.n=N;
      const st=w.sa;_d.set(Math.sin(st),0,Math.cos(st)).applyQuaternion(R.q);_d.addScaledVector(_N,-_d.dot(_N)).normalize();_r.crossVectors(_N,_d);const vf=_c.dot(_d),vs=_c.dot(_r);
      const al=albedo(hx,hz),sand=G.S.dark&&al<.35?1:0,mu=sand?.8:.98;let D=0;const roll=(sand?.05:.022)*N;
      if(c.br||!c.th&&!c.st&&(c.real||sp<.9)){/* 快停下來又沒踩油門，就自動拉住 */D=-cl(vf*MASS/6/dt*.35,-N*mu,N*mu);}else if(c.th){const top=c.th>0?top0:Math.min(6,top0),want=c.th*top;D=c.real?cl((want-vf)*9000+MASS*g*_d.y/6,-1200,1200):cl((want-vf)*1000,-1200,1200)*(Math.sign(c.th)===Math.sign(want-vf)?1:.4);}else if(R.piv>.02){D=cl((wr*w.pr-vf)*(c.real?9000:2600)+MASS*g*_d.y/6,-1200,1200);}else D=-cl(vf*160,-120,120);
      D-=cl(vf*MASS/6/dt*.2,-roll,roll);let Sd=-vs*MASS/6/dt*.32;const M=N*mu,l=Math.hypot(D,Sd),spin=l>M&&N>30;if(l>M){const k=M/l;D*=k;Sd*=k;slip=Math.max(slip,Math.min(1,(l-M)/(M+200)));}w.slip=spin?1:0;
      w.ws=lerp(w.ws,(spin&&c.th&&!c.br?vf+Math.sign(c.th)*3:c.br&&spin?vf*.2:vf)/WR,.25);
      _t.copy(_N).multiplyScalar(N);F.add(_t);Q.add(_u2.copy(_b).cross(_t));/* 抓地力的力臂縮短一半，重心等於比較低，過彎才不容易翻 */_t.set(0,0,0).addScaledVector(_d,D).addScaledVector(_r,Sd);F.add(_t);_b.addScaledVector(_u,(L+WR)*.55);Q.add(_b.cross(_t));}else L=L0;}
    else L=L0;
    if(!w.on)w.ws=lerp(w.ws,c.br?0:c.th?c.th*40:w.ws*.99,.04);w.rot+=w.ws*dt;w.L+=(L-w.L)*Math.min(1,dt*26);if(w.on)w.L=Math.min(w.L,L+.02);}
  R.imp=0;for(const b of PTS){_a.copy(b).applyQuaternion(R.q);const x=R.p.x+_a.x,y=R.p.y+_a.y,z=R.p.z+_a.z,h=(b.y>1?landH:roadH)(x,z),pen=h-y;if(pen>0){landN(x,z,_N,.5);_c.crossVectors(R.w,_a).add(R.v);const vn=_c.dot(_N),N=cl(26000*Math.min(pen,.5)*_N.y-2600*vn,0,42000);R.imp=Math.max(R.imp,-vn);_t.copy(_c).addScaledVector(_N,-vn);const l=_t.length();_t.multiplyScalar(-Math.min(N*.45,l*500)/(l+.001)).addScaledVector(_N,N);F.add(_t);Q.add(_a.cross(_t));}}
  R.on=on;R.slip=slip;
  if(!on){Q.addScaledVector(_r.crossVectors(_u,_d.set(0,1,0)),700);Q.addScaledVector(R.w,-460);R.air+=dt;}else R.air=0; // 在空中慢慢擺正，比較不會翻車
  if(on&&!c.th&&!c.br&&R.v.lengthSq()<.02&&c.hold){R.v.multiplyScalar(.9);}
  R.v.addScaledVector(F,dt/MASS);R.v.multiplyScalar(1-.004*dt);_iq.copy(R.q).invert();Q.applyQuaternion(_iq);_a.copy(R.w).applyQuaternion(_iq);_a.x+=Q.x/inr.x*dt;_a.y+=Q.y/inr.y*dt;_a.z+=Q.z/inr.z*dt;_a.multiplyScalar(1-dt*.35);const wl=_a.length();if(wl>5)_a.multiplyScalar(5/wl);R.w.copy(_a.applyQuaternion(R.q));
  R.p.addScaledVector(R.v,dt);const wm=R.w.length();if(wm>1e-6){_dq.setFromAxisAngle(_a.copy(R.w).multiplyScalar(1/wm),wm*dt);R.q.premultiply(_dq).normalize();}
  const B=G.half-45;R.edge=false;for(const k of['x','z'])if(Math.abs(R.p[k])>B){R.p[k]=Math.sign(R.p[k])*B;if(R.v[k]*R.p[k]>0)R.v[k]*=-.2;R.edge=true;}
  const fl=landH(R.p.x,R.p.z);if(R.p.y<fl-.6){R.p.y=fl+.9;R.v.y=Math.max(0,R.v.y);}}

/* 空拍機：外形照機智號，飛得比真的快一點、高一點 */
const DR={p:V3(),v:V3(),yaw:0,on:false,back:false,tilt:V3(),sp:0,h:0};
function stepDrone(D,c,dt){const f=_a.set(Math.sin(D.yaw),0,-Math.cos(D.yaw)),r=_b.set(Math.cos(D.yaw),0,Math.sin(D.yaw)),top=c.fast?34:17;D.yaw+=c.st*dt*1.5;
  _t.copy(f).multiplyScalar(c.th*top).addScaledVector(r,(c.sd||0)*top*.7);_t.y=c.up*(c.fast?14:9);
  /* 空氣只有地球的百分之一，加速和煞車都要靠傾斜，所以反應慢半拍 */
  for(const k of['x','y','z']){const lim=(k==='y'?9:c.th||c.sd?7.5:6)*dt;D.v[k]+=cl((_t[k]-D.v[k])*2.2*dt,-lim,lim);}
  D.p.addScaledVector(D.v,dt);const B=G.half-20;D.edge=false;for(const k of['x','z'])if(Math.abs(D.p[k])>B){D.p[k]=Math.sign(D.p[k])*B;D.v[k]=0;D.edge=true;}
  let g=landH(D.p.x,D.p.z);D.h=D.p.y-g;if(D.h<.35){D.p.y=g+.35;D.h=.35;if(D.v.y<0)D.v.y=0;D.v.x*=.9;D.v.z*=.9;}const cap=G.S.id==='coprates'?500:300;if(D.h>cap&&D.v.y>0){D.v.y=0;D.high=true;}else D.high=false;}

/* 揚塵 */
function makeDust(scene){const N=700,P=new Float32Array(N*3),A=new Float32Array(N*3),v=new Float32Array(N*3),life=new Float32Array(N),max=new Float32Array(N).fill(1),gr=new Float32Array(N),sz=new Float32Array(N);let n=0;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('a',new T.BufferAttribute(A,3));
  const m=new T.ShaderMaterial({uniforms:{...U,uH:{value:700}},transparent:true,depthWrite:false,vertexShader:'attribute vec3 a;varying vec2 vA;uniform float uH;void main(){vA=a.yz;vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(a.x*uH/max(.3,-q.z),260.);}',
   fragmentShader:`varying vec2 vA;uniform vec3 uC1,uC2,uSunC,uSky;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;float k=(1.-r);k*=k;vec3 c=mix(uC1,uC2,.6)*(uSunC*(.35+.5*vA.y)+uSky*.8)*mix(1.1,.8,(u.y+1.)*.5);gl_FragColor=vec4(c,k*vA.x);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=5;scene.add(o);
  return{m,add(x,y,z,vx,vy,vz,s,l,al,gv){const i=n++%N;P.set([x,y,z],i*3);v.set([vx,vy,vz],i*3);sz[i]=s;life[i]=max[i]=l;A[i*3+1]=al;gr[i]=gv;o.userData[i]=al;},
   step(dt,sh){for(let i=0;i<N;i++){const k=i*3;if(life[i]<=0){A[k]=0;continue;}life[i]-=dt;const t=1-life[i]/max[i];v[k+1]-=gr[i]*dt;const dr=gr[i]?1:1-dt*1.6;v[k]*=dr;v[k+2]*=dr;if(!gr[i])v[k+1]*=dr;P[k]+=v[k]*dt;P[k+1]+=v[k+1]*dt;P[k+2]+=v[k+2]*dt;A[k]=sz[i]*(gr[i]?1:1+t*3.2);A[k+1]=(o.userData[i]||0)*(1-t)*Math.min(1,t*12);A[k+2]=sh;}g.attributes.position.needsUpdate=g.attributes.a.needsUpdate=true;},
   clear(){life.fill(0);}};}
/* 輪痕：後輪各拖一條 */
function makeTracks(scene){const N=1400,mk=()=>{const P=new Float32Array(N*12),B=new Float32Array(N*8),I=[];for(let i=0;i<N;i++)I.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(B,2));g.setIndex(I);const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=1;scene.add(o);return{g,P,B,n:0,d:0,l:null};};
  const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,side:T.DoubleSide,vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 q=viewMatrix*vec4(position,1.);vD=-q.z;gl_Position=projectionMatrix*q;}',
   fragmentShader:`varying vec2 vU;varying float vD;uniform vec3 uC0,uC1,uSky,uSunC;void main(){float x=abs(vU.x-.5)*2.,e=smoothstep(1.,.72,x),b=smoothstep(.25,.6,abs(fract(vU.y*8.)-.5)*2.),n=1.-smoothstep(12.,45.,vD);float a=e*mix(.36,mix(.24,.6,b),n)+smoothstep(.7,.85,x)*smoothstep(1.,.9,x)*.12*n;a*=1.-smoothstep(70.,240.,vD);gl_FragColor=vec4(mix(uC0,uC1,.25)*(uSky*.9+uSunC*.12),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const T2=[mk(),mk()];return{put(k,x,z,rx,rz){const t=T2[k],w=.165,q=[x-rx*w,landH(x-rx*w,z-rz*w)+.03,z-rz*w,x+rx*w,landH(x+rx*w,z+rz*w)+.03,z+rz*w];if(t.l){const s=Math.hypot(x-t.x,z-t.z);if(s<.28)return;if(s<1.2){const i=t.n++%N;t.P.set([...t.l,...q],i*12);t.B.set([0,t.d,1,t.d,0,t.d+s,1,t.d+s],i*8);t.d+=s;t.g.attributes.position.needsUpdate=t.g.attributes.uv.needsUpdate=true;}}t.l=q;t.x=x;t.z=z;},cut(k){T2[k].l=null;},clear(){for(const t of T2){t.P.fill(0);t.n=0;t.l=null;t.g.attributes.position.needsUpdate=true;}}};}
