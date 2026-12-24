/* 寫實科幻、精緻動漫、可愛卡通三種風格的 Blender 模型：帶骨架、材質和動作。檔名開頭 an-＝動漫、cu-＝卡通。
   模型分包下載（bl-hero、bl-mon、bl-props 和每隻首領各一包），還沒下載好之前先用原本的模型。 */
const Bl=(()=>{
  const PACK={hero:['hero','cape','hilt','gun','staff'],mon:['frog','crab0','jelly','spike'],golem:['golem'],queen:['queen'],crab:['crab'],eye:['eye','atlas'],props:['rocks','chest','beacon','ship','rover']},CORE=['hero','mon','props'];
  const MON=['crab0','jelly','frog','spike'],ZB={mars:'golem',europa:'queen',io:'crab',hole:'eye'},geos={},texs={},mats={},st={},corpses=[],allClips={};
  const PF={real:'',anime:'an-',cute:'cu-'},pf=()=>PF[Style.cur]||'',on=()=>Style.cur in PF,pk=n=>Object.keys(PACK).find(k=>PACK[k].includes(n)),has=n=>on()&&st[pf()+pk(n)]===2;
  const data=n=>BL[pf()+n],TX=()=>Style.toon?['color','mask']:['color','normal','mask']; // 動漫是平塗畫法，不需要凹凸貼圖
  const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer);};
  /* ---------- 下載 ---------- */
  const tex=(n,k)=>{const id=pf()+n+k;if(texs[id])return texs[id];const t=texs[id]=new T.TextureLoader().load(`star-core/img/bl-${pf()}${n}-${k}.webp?v=b8c1dd62`,()=>{t.ok=1;t.cb&&t.cb();},undefined,()=>{t.ok=1;t.cb&&t.cb();});if(k==='color')t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;return t;};
  const wait={};
  function load(name,cb){if(!on())return;const p=pf(),k=p+name;if(st[k]===2){cb&&cb();return;}(wait[k]=wait[k]||[]).push(cb);if(st[k]===1)return;st[k]=1;
    const s=document.createElement('script');s.src=`star-core/bl-${k}.js?v=cf0cb323`;s.onerror=()=>{st[k]=0;wait[k]=[];s.remove();};
    s.onload=()=>{if(pf()!==p||!on()){st[k]=0;wait[k]=[];return;} // 下載途中換了風格：下次選回來再準備貼圖
      const L=PACK[name].flatMap(n=>TX().map(q=>tex(n,q)));let n=L.length;const one=()=>{if(--n)return;st[k]=2;wait[k].splice(0).forEach(f=>f&&f());};L.forEach(t=>{if(t.ok)one();else t.cb=one;});};document.head.append(s);}
  /* 主角、小怪物、場景都到齊才一起換上，畫面不會一直跳 */
  function start(cb){if(!on())return;const p=pf();let n=CORE.length;CORE.forEach(k=>load(k,()=>{if(!--n&&on()&&pf()===p)cb();}));}
  /* 進到哪顆星球才準備那裡的首領；離開後把首領的貼圖從顯示卡放掉 */
  function zone(id){corpses.splice(0).forEach(c=>disposeObj(c.o.g));if(!on())return;const b=ZB[id]||(id==='hub'&&typeof S!=='undefined'&&S&&S.end?'eye':null);
    for(const z of Object.values(ZB))if(z!==b)PACK[z].forEach(n=>TX().forEach(k=>{const t=texs[pf()+n+k];if(t)t.dispose();}));
    const p=pf();if(b)load(b,()=>{if(pf()!==p||!on())return;for(const m of mons.values())if(m.boss&&!m.o.bl){const o=makeMonster(m.seed,W.id,m.sp);o.g.position.copy(m.o.g.position);disposeObj(m.o.g);m.o=o;scene.add(o.g);}});}
  function drop(){for(const k in texs)texs[k].dispose();for(const k in mats){mats[k].dispose();delete mats[k];}corpses.splice(0).forEach(c=>disposeObj(c.o.g));}
  /* ---------- 幾何 ---------- */
  function geo(n,bone){const k=pf()+n+(bone||'');if(geos[k])return geos[k];const D=data(n),g=new T.BufferGeometry(),pad=(a,q)=>{const o=new a.constructor(a.length/q*4);for(let i=0,j=0;i<a.length;i+=q,j+=4)for(let e=0;e<q;e++)o[j+e]=a[i+e];return o;};
    let p=Float32Array.from(dec(D.p,Int16Array),v=>v/D.s),nr=dec(D.n,Int8Array),u=dec(D.u,Uint16Array),ix=dec(D.i,Uint16Array),j=D.j&&dec(D.j,Uint8Array),w=D.w&&dec(D.w,Uint8Array);
    if(bone){ // 拆出一根骨頭上的零件，原點放在骨頭的位置
      const b=D.b.findIndex(x=>x[0]===bone),o=D.b[b][2],mp=new Map(),P=[],N=[],U=[],I=[];for(const v of ix)if(j[v*4]===b){let q=mp.get(v);if(q===undefined){mp.set(v,q=mp.size);P.push(p[v*3]-o[0],p[v*3+1]-o[1],p[v*3+2]-o[2]);N.push(nr[v*3],nr[v*3+1],nr[v*3+2]);U.push(u[v*2],u[v*2+1]);}I.push(q);}
      p=new Float32Array(P);nr=new Int8Array(N);u=new Uint16Array(U);ix=new Uint16Array(I);j=w=null;}
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(pad(nr,3),4),3,0,true));g.setAttribute('uv',new T.BufferAttribute(u,2,true));
    if(j){g.setAttribute('skinIndex',new T.BufferAttribute(j,4));if(!w){w=new Uint8Array(j.length);for(let i=0;i<w.length;i+=4)w[i]=255;}g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));}
    g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();return geos[k]=g;}
  /* 動漫的描邊：法線先把同一個位置的平均起來，邊線才不會裂開 */
  function inkGeo(n,bone){const k=pf()+n+(bone||'')+'~';if(geos[k])return geos[k];const g=geo(n,bone),p=g.attributes.position,nr=g.attributes.normal,q=g.clone(),mp=new Map(),id=[],o=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){const h=Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3);let a=mp.get(h);if(!a)mp.set(h,a=[0,0,0]);a[0]+=nr.getX(i);a[1]+=nr.getY(i);a[2]+=nr.getZ(i);id.push(a);}
    id.forEach((a,i)=>{const l=Math.hypot(...a)||1;o[i*3]=a[0]/l;o[i*3+1]=a[1]/l;o[i*3+2]=a[2]/l;});for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(g.index);q.setAttribute('normal',new T.BufferAttribute(o,3));q.deleteAttribute('uv');return geos[k]=q;}
  const line=(o,n,bone)=>{o.userData.noInk=true;if(!Style.toon)return o;const g=inkGeo(n,bone),q=o.isSkinnedMesh?new T.SkinnedMesh(g,INK[0]):new T.Mesh(g,INK[0]);q.userData.keep=q.userData.noInk=true;if(o.isSkinnedMesh){q.bind(o.skeleton,o.bindMatrix);q.boundingSphere=o.boundingSphere;}(o.isSkinnedMesh?o.parent:o).add(q);return o;};
  /* ---------- 材質 ----------
     mask 貼圖：紅＝要換成玩家顏色的地方、綠＝粗糙度、藍＝自己會發亮的燈 */
  const AMB={hero:.14,cape:.16,golem:.2,queen:.26,crab:.22,eye:.26,atlas:.2,frog:.2,crab0:.22,jelly:.26,spike:.2};
  const GLOW={hero:1.3,golem:1.5,queen:1.5,crab:1.7,eye:.8,jelly:1.1};
  function material(n,o={}){const tn=Style.toon,cu=Style.toy,cl=tn||cu,am=tn?.16:cu?(n==='golem'?.2:.1):AMB[n]||.12,gl=cl?(n==='eye'?.7:.9):GLOW[n]||1.2,vz=n==='hero'&&!cl,
      m=tn?new T.MeshToonMaterial({map:tex(n,'color'),gradientMap:GRAD}):new T.MeshStandardMaterial({map:tex(n,'color'),normalMap:tex(n,'normal'),roughnessMap:tex(n,'mask'),roughness:1,metalness:0}),t=o.tint,h=o.hue!=null,u=m.userData.u={flash:{value:0},lamp:{value:1},tint:{value:new T.Color(t||'#fff')},hue:{value:new T.Vector2(Math.cos(o.hue||0),Math.sin(o.hue||0))},paint:{value:new T.Color(o.paint||'#fff')},pk:{value:o.pk||0}};
    if(!tn)m.normalScale.set(1,-1);
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{mkm:{value:tex(n,'mask')},skyc:{value:hemi.color},ground:{value:scene.fog.color}});
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D mkm;uniform float flash,lamp,pk;uniform vec3 tint,paint,skyc,ground;uniform vec2 hue;')
      .replace('#include <map_fragment>',`#include <map_fragment>
vec3 tc=diffuseColor.rgb,mk=texture2D(mkm,vMapUv).rgb;
${h?'{vec3 k=vec3(.57735);vec3 z=max(tc*hue.x+cross(k,tc)*hue.y+k*dot(k,tc)*(1.-hue.x),0.);tc=mix(z,paint*dot(z,vec3(.3,.6,.1))*2.2,pk);diffuseColor.rgb=tc;}':''}
${t?'tc=mix(tc,tint*dot(tc,vec3(.3,.6,.1))*float('+(o.k||1.5)+'),smoothstep(.12,.7,mk.r));diffuseColor.rgb=tc;':''}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float fr=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=tc*(smoothstep(.05,.95,mk.b)*lamp*${gl.toFixed(2)}+${am.toFixed(2)}+fr*fr*fr*.3)+vec3(flash);
${vz?'float vz=1.-smoothstep(.10,.17,mk.g);vec3 vd=normalize(vViewPosition),rf=reflect(-vd,normal);float up=dot(rf,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);totalEmissiveRadiance+=vz*(.1+.5*fr*fr)*mix(ground,skyc,smoothstep(-.12,.12,up))*(.8+.5*smoothstep(.1,.9,up));':''}}`);};
    m.customProgramCacheKey=()=>'bl'+(tn?'T':cu?'Y':'')+(vz?'H':'')+gl+'_'+am+(t?'t'+(o.k||1.5):'')+(h?'h':'');return m;}
  const shared=(n,o={})=>{const k=pf()+n+(o.tint||'')+(o.k||'');return mats[k]||(mats[k]=material(n,o));};
  /* ---------- 骨架 ---------- */
  const seen=o=>{o.castShadow=o.receiveShadow=true;o.userData.keep=true;return o;};
  function rig(n,m,parent){const D=data(n),g=geo(n),b={},L=D.b.map(([k,q,c],i)=>{const x=new T.Bone();x.name='b'+i;const o=q<0?[0,0,0]:D.b[q][2];x.position.set(c[0]-o[0],c[1]-o[1],c[2]-o[2]);b[k]=x;return x;});
    D.b.forEach(([k,q],i)=>{if(q>=0)L[q].add(L[i]);else parent.add(L[i]);});const mesh=seen(new T.SkinnedMesh(g,m));parent.add(mesh);
    mesh.bind(new T.Skeleton(L,D.b.map(x=>new T.Matrix4().makeTranslation(-x[2][0],-x[2][1],-x[2][2]))),new T.Matrix4());mesh.boundingSphere=g.boundingSphere.clone();mesh.boundingSphere.radius*=1.6;line(mesh,n);return{mesh,b,L};}
  const stat=(n,bone,m,p)=>{const o=line(seen(new T.Mesh(geo(n,bone),m||shared(n))),n,bone);if(p)p.add(o);return o;};
  const at=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
  /* ---------- 主角 ---------- */
  function hero(cls,color,npc){const an=Style.toon,cu=Style.toy,K=an?3:cu?2.4:0,g=new T.Group(),body=new T.Group();g.add(body);const R=rig('hero',shared('hero',{tint:color,k:K}),body),b=R.b,a0=b.foreR.position,A=an||cu?Math.atan2(a0.x,-a0.y)*(an?.86:.5):.33;
    // 模型的手臂是微微張開的，先轉成自然垂下，再讓原本的動作去帶
    const arm=q=>{const s=q==='L'?1:-1,a=b['arm'+q],p=new T.Group();p.position.copy(a.position);b.chest.add(p);p.add(a);a.position.set(0,0,0);a.rotation.z=s*A;return p;};
    const aL=arm('L'),aR=arm('R'),w0=b.gripR?at(b.gripR,0,0,0):at(b.foreR,.128,-.36,.075),w=new T.Group();w0.rotation.z=A;w0.add(w);let orb=null,cp=null;
    b.handL.rotation.x=b.handR.rotation.x=-.12;
    const lite=glowMat(new T.Color(color).lerp(new T.Color('#fff'),.45)),glow=(r,l,m,z)=>{const o=mk(new T.CapsuleGeometry(r,l,4,12),m,0,0,z,w);o.rotation.x=Math.PI/2;o.castShadow=o.receiveShadow=false;return o;};
    if(npc||cls==='mage'){cp=rig('cape',shared('cape',an||cu?{tint:npc?'#3f74e0':color,k:3.2}:{tint:npc?'#2c4a86':color,k:npc?2.6:2}),body);cp.b.chest.position.set(0,0,0);b.chest.add(cp.b.chest);}
    if(!npc){
      if(cls==='blade'){stat('hilt',null,shared('hilt',{tint:color,k:K}),w);if(an){const bl=(r,h,mm)=>{const q=new T.Group();q.position.z=.30;q.scale.y=1;w.add(q);const a=mk(new T.CylinderGeometry(r,r,h,4),mm,0,0,h/2,q),e=mk(new T.ConeGeometry(r,r*2.8,4),mm,0,0,h+r*1.4,q);[a,e].forEach(v=>{v.rotation.x=Math.PI/2;v.castShadow=v.receiveShadow=false;v.userData.noInk=true;});q.scale.x=.3;};bl(.05,1.02,glowMat('#fff3b8'));bl(.078,1.04,addMat('#ffd24a',.4,{side:T.FrontSide}));bl(.12,1.06,addMat('#ffb82e',.16,{side:T.FrontSide}));}else if(cu){glow(.06,.74,glowMat('#fff6b8'),.6);glow(.085,.76,addMat('#ffd84a',.35,{side:T.FrontSide}),.6);glow(.12,.78,addMat('#ffc23a',.14,{side:T.FrontSide}),.6);}else{glow(.02,1.06,glowMat('#fffbe6'),.75);glow(.036,1.07,addMat('#ffd45a',.5,{side:T.FrontSide}),.75);glow(.072,1.09,addMat('#ffb43a',.17,{side:T.FrontSide}),.75);}w.rotation.x=-.5;}
      if(cls==='gun')stat('gun',null,shared('gun',{tint:color,k:K&&1.6}),w);
      if(cls==='mage'){stat('staff',null,shared('staff',{tint:color,k:K}),w);if(cu)w0.rotation.z=A-.5;orb=at(w,0,cu?.60:1.25,0);mk(new T.IcosahedronGeometry(cu?.15:an?.10:.085,cu?3:2),lite,0,0,0,orb).castShadow=false;orb.add(halo(color,.75,.7));}}
    const bub=mk(new T.SphereGeometry(1.35,18,12),addMat('#7fe3ff',.22),0,1.15,0,g);bub.visible=false;bub.receiveShadow=false;const jet=halo(color,1,.8);jet.position.set(0,cu?1.1:1.25,-.5);body.add(jet);jet.visible=false;
    const h={g,body,head:b.head,aL,aR,lL:b.thighL,lR:b.thighR,eL:b.foreL,eR:b.foreR,kL:b.shinL,kR:b.shinR,w,orb,bub,jet,cls,color,cape:cp,ph:0,atk:0,atkN:0,sp:0,air:0,bl:true};let f=0,tw=0;
    h.tick=(t,dt)=>{const k=clamp(h.sp/7,0,1.3),s=Math.sin(h.ph)*k,br=Math.sin(t*1.9);
      b.hips.rotation.y=-s*.10;b.hips.rotation.z=Math.cos(h.ph)*k*.03;b.chest.rotation.set(br*.012*(1-k),s*.20,0);b.head.rotation.y=-s*.1+Math.sin(t*.6)*.10*(1-Math.min(1,k*2));b.head.rotation.x+=br*.012;
      b.footL.rotation.x=lerp(-Math.max(0,-s)*.25+Math.max(0,s)*.2,.5,h.air)*Math.min(1,k*2+h.air);b.footR.rotation.x=lerp(-Math.max(0,s)*.25+Math.max(0,-s)*.2,.35,h.air)*Math.min(1,k*2+h.air);
      if(cp){f=lerp(f,k*.42+h.air*.5,Math.min(1,dt*5));tw=lerp(tw,s*.08,Math.min(1,dt*6));for(let c=0;c<3;c++)for(let q=0;q<4;q++){const x=cp.b['c'+c+q];x.rotation.x=f*(q?.22:.55)+Math.sin(t*(2+k*5)-q*.9+c*1.3)*(.018+.045*k)*(q+1)*.6;x.rotation.z=(c-1)*f*-.03+tw*(q?.5:1);}}};
    return h;}
  /* ---------- 怪物共用 ---------- */
  function pre(o,m,rate=1){const s=o.S={ph:o.ph,sp:0,w:0,was:false,hit:0,hurt:0},u=m.userData.u;o.mats=[m];o.eyes=[];o.legs=[];o.tent=[];o.bl=true;
    o.step=({t,dt,sp,wind})=>{s.sp=lerp(s.sp,Math.min(sp,5),Math.min(1,dt*8));s.ph+=dt*(1.6+s.sp*2.1)*rate;const w=wind>=0;if(w)s.w=wind*(2-wind);else{if(s.was)s.hit=1;s.w=Math.max(0,s.w-dt*7);}s.was=w;s.hit=Math.max(0,s.hit-dt*2.4);
      if(o.flash>0){if(!s.fl)s.hurt=1;s.fl=true;o.flash-=dt;}else s.fl=false;s.hurt=Math.max(0,s.hurt-dt*4.5);u.flash.value=s.fl?.32:0;u.lamp.value=1+s.w*(.7+.25*Math.sin(t*26)*s.w)+s.hit*.6;o.move(s,t,dt,sp,wind);};}
  /* 觸手：k 是第幾節，往外張開 out、左右擺動 sway、往後拖 drag */
  const tentacle=(R,i,n)=>{const c=[];for(let k=0;k<n;k++)c.push(R.b['t'+i+k]);const p=c[0].position,a=Math.atan2(p.z,p.x),d=hyp(p.x,p.z)>.02?1:0;return{c,x:Math.cos(a)*d,z:Math.sin(a)*d,i};};
  const wave=(q,t,sway,out,drag,sp=2.2)=>q.c.forEach((b,k)=>{const f=out*(k?.62/k+.05:.6),a=sway*(.35+k*.3);b.rotation.x=-q.z*f+Math.sin(t*sp-k*.75+q.i*1.7)*a+drag*(k?.5:.3);b.rotation.z=q.x*f+Math.cos(t*sp*.83-k*.7+q.i*2.3)*a;});
  const rim=(b,v)=>{b.rimF.rotation.x=v;b.rimB.rotation.x=-v;b.rimR.rotation.z=-v;b.rimL.rotation.z=v;};
  /* 螃蟹類的腳：兩組三腳架輪流往前跨 */
  const step=(hip,knee,s,ph,a,yaw,lift)=>{const f=Math.sin(ph)*a,u=Math.max(0,Math.cos(ph))*a;hip.rotation.y=-s*f*yaw;hip.rotation.z=s*u*lift;knee.rotation.z=-s*u*lift*.55;};
  /* ---------- 小怪物 ---------- */
  function monster(o,k,hue,c1,r){const n=MON[k],m=material(n,{hue:k===0?(r()-.5)*.7:(hue-.73)*TAU*.8,paint:c1.clone().multiplyScalar(1.6),pk:k===0?.3:.1}),R=rig(n,m,o.b),b=R.b,B=o.b;pre(o,m);
    if(k===0)o.move=(s,t)=>{const a=Math.min(1,s.sp*.7+.05);for(let i=0;i<3;i++)for(const[q,g]of[['L',-1],['R',1]])step(b['l'+i+q],b['k'+i+q],g,s.ph*2.4+(i%2)*Math.PI+(g>0?Math.PI:0),a,.42,.5);
      B.position.y=Math.abs(Math.sin(s.ph*2.4))*.035*a;B.rotation.x=-.16*s.w+.22*s.hit-.12*s.hurt;b.body.rotation.z=Math.sin(s.ph*2.4)*.03*a;
      for(const[q,g]of[['L',-1],['R',1]]){const c=b['cl'+q];c.rotation.x=-1.15*s.w+.45*s.hit+Math.sin(t*1.7+g)*.07;c.rotation.y=-g*(.35*s.w-.3*s.hit);b['pw'+q].rotation.x=-.3*s.w;b['fg'+q].rotation.y=g*(.5*s.w+.1+.1*Math.sin(t*2.3+g*2));}};
    if(k===1){const L=[];for(let i=0;b['t'+i+'0'];i++)L.push(tentacle(R,i,4));const h=halo('#ffc59a',1,.4);h.position.y=-.2;b.body.add(h);
      o.move=(s,t,dt,sp)=>{const p=Math.sin(s.ph*1.5);B.position.y=Math.sin(s.ph*1.5-.9)*.13+s.w*.2;B.rotation.x=Math.min(.3,s.sp*.07)-.2*s.w+.35*s.hit;rim(b,p*.16+.2*s.w-.35*s.hit);const q=1+p*.025;b.body.scale.set(1/q,q,1/q);L.forEach(x=>wave(x,t,.12+s.hurt*.15,.10+s.w*.75-s.hit*.2+p*.06,s.sp*.07-s.hit*.3));};}
    if(k===2)o.move=(s,t)=>{const go=s.sp>.35,h=Math.abs(Math.sin(s.ph*.95)),j=go?h:0,gd=go?1-h:0;B.position.y=j*.62;const q=1+j*.10-gd*.10*Math.min(1,s.sp)-s.w*.22+s.hit*.18+Math.sin(t*2.1+o.ph)*.012;B.scale.set(1/Math.sqrt(q),q,1/Math.sqrt(q));B.rotation.x=(go?-Math.cos(s.ph*.95)*Math.sign(Math.sin(s.ph*.95))*.18:0)-.12*s.w-.1*s.hurt;
      for(const g of['L','R']){b['th'+g].rotation.x=j*.75;b['sh'+g].rotation.x=-j*.35;b['ft'+g].rotation.x=j*.8;b['ar'+g].rotation.x=-j*.7;const e=g==='L'?1:-1;b['an'+g].rotation.set(-j*.3+Math.sin(t*2.3+e)*.08+.35*s.w,0,e*(.05*Math.sin(t*1.7+e)));b['ay'+g].rotation.set(-j*.45+Math.sin(t*2.3+e-.8)*.14+.3*s.w,0,0);}
      b.head.rotation.x=-j*.12+Math.sin(t*1.3+o.ph)*.03+.18*s.w;b.head.rotation.y=Math.sin(t*.7+o.ph)*.12*(go?0:1);};
    if(k===3)o.move=(s,t)=>{const a=Math.min(1,s.sp*.6),p=s.ph*2.2;[['flL',0],['brR',0],['flR',Math.PI],['blL',Math.PI],['blR',0]].forEach(([n,f])=>{if(b[n])b[n].rotation.x=Math.sin(p+f)*.6*a;});B.position.y=Math.abs(Math.sin(p))*.05*a;B.rotation.z=Math.sin(p)*.05*a;B.rotation.x=.16*s.w-.18*s.hit-.1*s.hurt;B.position.z=-.22*s.w;
      b.head.rotation.x=.42*s.w-.4*s.hit+Math.sin(t*1.5+o.ph)*.04;b.head.rotation.y=Math.sin(t*.8+o.ph)*.14*(1-a);if(s.w>.05){b.flL.rotation.x=Math.sin(t*14)*.5*s.w;}b.body.rotation.x=Math.sin(t*1.9+o.ph)*.015;};
  }
  /* ---------- 首領 ---------- */
  function golem(o){const D=data('golem'),m=material('golem'),R=rig('golem',m,o.b),b=R.b;pre(o,m);
    if(!allClips[pf()])allClips[pf()]=Object.fromEntries(Object.entries(D.a).map(([n,a])=>[n,new T.AnimationClip(n,a.d,a.c.map(([i,p,t,v])=>{const q=p==='q';return new(q?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack)('b'+i+'.'+(q?'quaternion':'position'),Float32Array.from(dec(t,Uint16Array),x=>x/1000),Float32Array.from(dec(v,Int16Array),x=>x/(q?32767:4096)));}))]));
    const clips=allClips[pf()];const mix=new T.AnimationMixer(o.b),A={};for(const n in clips){const a=A[n]=mix.clipAction(clips[n]);if(!/idle|walk/.test(n)){a.setLoop(T.LoopOnce);a.clampWhenFinished=true;}}
    let cur=A.idle;cur.play();const play=(n,f=.18)=>{const a=A[n];if(a===cur&&/idle|walk/.test(n))return;a.paused=false;a.reset().setEffectiveWeight(1).play();if(cur!==a)cur.crossFadeTo(a,f,false);cur=a;};
    const gh=halo('#ff8a20',1.4,.4);gh.position.set(0,(Style.toon?2.23:Style.toy?1.67:2.36)-D.b.find(x=>x[0]==='spine')[2][1],.9);b.spine.add(gh);let busy=0;const HIT=1.05;
    o.move=(s,t,dt,sp,wind)=>{ // 蓄力進度直接對到砸地動作的時間，出手那一刻拳頭剛好落地
      if(wind>=0){if(cur!==A.smash)play('smash',.12);A.smash.timeScale=0;A.smash.time=wind*HIT*.98;busy=1.15;}
      else if(busy>0){A.smash.timeScale=1;busy-=dt;if(busy<=0)play(sp>.3?'walk':'idle',.25);}
      else if(s.hurt===1&&!(s.cool>t)){play('hit',.06);s.cool=t+1.6;s.hb=.5;}
      else if(s.hb>0){s.hb-=dt;if(s.hb<=0)play(sp>.3?'walk':'idle',.2);}
      else{play(s.sp>.35?'walk':'idle',.25);A.walk.timeScale=clamp(s.sp/2.8,.5,1.6);}
      gh.material.opacity=.36*(1+s.w*.8);mix.update(dt);};
    o.die=()=>{play('death',.15);return t=>{gh.material.opacity=Math.max(0,.4-t*.4);m.userData.u.lamp.value=Math.max(0,1-t/1.2);mix.update(.0001);};};o.mix=mix;}
  function queen(o){const m=material('queen'),R=rig('queen',m,o.b),b=R.b,B=o.b;pre(o,m,.8);const L=[];for(let i=0;b['t'+i+'0'];i++)L.push(tentacle(R,i,6));const h=halo('#5affe0',1.6,.4);h.position.set(0,-.35,.1);b.body.add(h);
    o.move=(s,t,dt)=>{const p=Math.sin(t*1.7);B.position.y=.15+Math.sin(t*1.7-.8)*.10+s.w*.12-s.hit*.12;B.rotation.x=Math.min(.22,s.sp*.06)-.14*s.w+.26*s.hit-.1*s.hurt;B.rotation.z=Math.sin(t*.8)*.03;rim(b,p*.10+.16*s.w-.30*s.hit);const q=1+p*.018+s.w*.03;b.body.scale.set(1/q,q,1/q);h.material.opacity=.3+.3*s.w+.2*s.hit;
      L.forEach(x=>wave(x,t,.085+.05*s.hurt+.03*s.w,.16+s.w*1.0-s.hit*.25+p*.05,s.sp*.05-.22*s.hit,1.8));};
    o.die=()=>t=>{const k=Math.min(1,t/1.5);B.rotation.z=k*.35;B.rotation.x=-k*.25;B.position.y=-k*k*1.2;rim(b,-.3*k);L.forEach(x=>wave(x,t,.05,.15+k*.9,0,1));m.userData.u.lamp.value=1-k;h.material.opacity=.4*(1-k);};}
  function crab(o){const m=material('crab'),R=rig('crab',m,o.b),b=R.b,B=o.b;pre(o,m,.8);const cl=Style.toon||Style.toy,H=(Style.toy?[[.03,2.25,0,1],[-.52,1.92,-.36,.6],[.61,1.90,-.36,.6]]:cl?[[0,2.2,-.11,1],[-.46,1.92,-.52,.6],[.5,1.94,-.52,.6]]:[[0,2.05,-.05,1.1],[-.5,1.8,-.3,.65],[.5,1.8,-.3,.65]]).map(([x,y,z,r])=>{const h=halo('#ff7a2a',r,.5);h.position.set(x,y-1.15,z+.05);b.body.add(h);return h;});
    o.move=(s,t)=>{const a=Math.min(1,s.sp*.6+.04);for(let i=0;i<3;i++)for(const[q,g]of[['L',-1],['R',1]]){const ph=s.ph*2.2+(i%2)*Math.PI+(g>0?Math.PI:0);step(b['a'+i+q],b['b'+i+q],g,ph,a,.34,.34);b['c'+i+q].rotation.z=-g*.12*s.w;b['a'+i+q].rotation.z+=-g*.10*s.w+g*.12*s.hit;}
      B.position.y=Math.abs(Math.sin(s.ph*2.2))*.03*a+.02*s.w-.06*s.hit;b.body.rotation.x=-.10*s.w+.17*s.hit-.07*s.hurt+Math.sin(t*1.4)*.012;b.body.rotation.z=Math.sin(s.ph*2.2)*.025*a+s.hurt*.05;
      b.aL.rotation.x=-.75*s.w+.28*s.hit+Math.sin(t*1.3)*.05;b.aL.rotation.y=-.25*s.w+.2*s.hit;b.pL.rotation.x=-.45*s.w+.2*s.hit;b.fL.rotation.y=.45*s.w+.12+.10*Math.sin(t*1.9)-.1*s.hit;b.aR.rotation.x=-.6*s.w+.25*s.hit+Math.sin(t*1.3+2)*.07;b.aR.rotation.y=.2*s.w;b.pR.rotation.x=-.3*s.w;b.fR.rotation.y=-.4*s.w-.1-.12*Math.sin(t*2.4);
      if(cl){b.aL.rotation.x=-.32*s.w+.95*s.hit+Math.sin(t*1.3)*.04;b.pL.rotation.x=-.15*s.w+.40*s.hit;b.fL.rotation.set(0,0,-(.32*s.w+.06+.08*Math.sin(t*1.9)-.3*s.hit));b.aR.rotation.x=-.3*s.w+.5*s.hit+Math.sin(t*1.3+2)*.06;b.pR.rotation.x=-.1*s.w;b.fR.rotation.set(0,0,.3*s.w+.06+.10*Math.sin(t*2.4));} // 舉高的大鉗子：往後仰、再往前砸
      H.forEach((h,i)=>h.material.opacity=.42+.08*Math.sin(t*5+i*2)+.4*s.w);};
    o.die=()=>t=>{const k=Math.min(1,t/.5),q=k*k;b.body.position.y=1.15-q*.55;b.body.rotation.z=q*.12;for(let i=0;i<3;i++)for(const[n,g]of[['L',-1],['R',1]]){b['a'+i+n].rotation.z=g*q*.55;b['b'+i+n].rotation.z=g*q*.25;}b.aL.rotation.x=q*.25;b.aR.rotation.x=q*.2;m.userData.u.lamp.value=Math.max(0,1-t/1.4);H.forEach(h=>h.material.opacity=.45*Math.max(0,1-t));};}
  function eye(o){const m=material('eye'),R=rig('eye',m,o.b),b=R.b,B=o.b,D=data('eye').b;pre(o,m,.8);const C=D.map((x,i)=>[x[0],R.L[i],i]).filter(x=>/^(top|tl|tr|bk|dn|dl)\d/.test(x[0])),h=halo('#ff4fb0',1.8,.35);h.position.set(0,0,.6);b.eyeb.add(h);let lx=0,ly=0,nx=0,ny=0,nt=0,a1=0,a2=0;
    o.move=(s,t,dt)=>{if(t>nt){nt=t+.8+Math.random()*2;nx=(Math.random()-.5)*.35;ny=(Math.random()-.5)*.6;}if(s.w>.05)nx=ny=0;const q=Math.min(1,dt*9);lx=lerp(lx,nx,q);ly=lerp(ly,ny,q);b.eyeb.rotation.set(lx,ly,0);b.eyeb.scale.setScalar(1+.10*s.hit);
      const bl=Math.sin(t*.9+o.ph)>.988?.75:0,cl=Math.max(bl,.38*s.w,s.hurt*.6)-.18*s.hit;b.lidT.rotation.x=lerp(b.lidT.rotation.x,cl*.8,Math.min(1,dt*18));b.lidB.rotation.x=lerp(b.lidB.rotation.x,-cl*.6,Math.min(1,dt*18));
      a1+=dt*(.45+s.w*2.6+s.hit*2);a2-=dt*(.35+s.w*2.2+s.hit*2);b.r1.rotation.set(Math.sin(t*.5)*.10,a1,Math.cos(t*.4)*.08);b.r2.rotation.set(Math.cos(t*.45)*.10,a2,Math.sin(t*.5)*.08);b.r1.position.y=.62+Math.sin(t*1.1)*.05+.12*s.w;b.r2.position.y=-.62+Math.sin(t*1.1+1.6)*.05-.12*s.w;
      C.forEach(([n,x,i])=>{x.rotation.x=Math.sin(t*1.3+i*.9)*.10;x.rotation.z=Math.cos(t*1.1+i*1.1)*.12;});B.position.y=.12+Math.sin(t*1.5)*.10+.1*s.w;B.rotation.x=-.08*s.w+.16*s.hit-.12*s.hurt;h.material.opacity=.28+.35*s.w+.3*s.hit;};
    o.die=()=>t=>{const k=Math.min(1,t/1.3);b.r1.rotation.y+=.16;b.r2.rotation.y-=.16;b.lidT.rotation.x=k*.75;b.lidB.rotation.x=-k*.55;B.rotation.y=k*k*3;const s=1-k*k;B.scale.setScalar(Math.max(.001,s));B.position.y=1.2*k;h.material.opacity=.4*(1-k);};}
  const BOSS={golem,queen,crab,eye};
  /* 被打倒後：小怪物翻倒消散、首領播完倒下的動作再沉下去 */
  function fall(m){const o=m.o;if(!o.bl||!W.group)return;const a=Math.atan2(m.x-me.x,m.z-me.z);if(corpses.length>7)disposeObj(corpses.shift().o.g);corpses.push({o,t:0,boss:!!m.boss,k:o.g.scale.x,y:m.y,fn:m.boss?o.die():null,dx:Math.sin(a),dz:Math.cos(a)});o.mats[0].userData.u.flash.value=0;m.o={g:new T.Group(),c:o.c,h:o.h};}
  function tick(dt){for(let i=corpses.length-1;i>=0;i--){const c=corpses[i],g=c.o.g;c.t+=dt;let end;
      if(c.boss){end=c.o.boss==='golem'?3.9:c.o.boss==='crab'?2.8:1.5;if(c.o.mix)c.o.mix.update(dt);c.fn(c.t);if(c.t<.9){g.position.x+=c.dx*dt*2.6;g.position.z+=c.dz*dt*2.6;}const s=clamp((c.t-end+.9)/.9,0,1);if(c.o.boss==='golem'||c.o.boss==='crab')g.position.y=c.y-s*s*2.6;}
      else{end=.62;const k=c.t/end;g.position.x+=c.dx*dt*3*(1-k);g.position.z+=c.dz*dt*3*(1-k);g.position.y=c.y+Math.sin(Math.min(1,k*1.6)*Math.PI)*.35*c.k;c.o.b.rotation.x=-k*1.5;g.scale.setScalar(c.k*Math.max(.001,1-k*k*k));c.o.mats[0].userData.u.lamp.value=1+k*2;}
      if(c.t>=end){disposeObj(g);corpses.splice(i,1);}}}
  /* 小機器人阿特拉斯 */
  function robot(){const g=new T.Group(),R=rig('atlas',shared('atlas'),g),b=R.b,h=halo('#7ac4ff',.45,.6);h.position.set(0,.13,.3);b.head.add(h);
    R.mesh.onBeforeRender=()=>{const t=performance.now()/1000,w=clamp(Math.sin(t*.5)*4-2.6,0,1);b.head.rotation.set(Math.sin(t*.9)*.05,Math.sin(t*.6)*.35,Math.sin(t*.43)*.06);b.arR.rotation.z=w*2.2+Math.sin(t*9)*.25*w;b.arL.rotation.x=Math.sin(t*1.2)*.12;b.body.rotation.y=Math.sin(t*.4)*.05;};return g;}
  return{on,has,start,zone,inkGeo,drop,hero,monster,monName:k=>MON[k],boss:o=>BOSS[o.boss](o),fall,tick,robot,geo,stat,shared,tex,st};
})();
