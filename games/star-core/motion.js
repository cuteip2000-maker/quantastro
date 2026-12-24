/* 把 Kimodo 的真人動作疊在遊戲主角身上。用法：把 animHero(h,a) 換成 Mo.tick(h,a)；勝利時呼叫 Mo.play(h,'win')。普通版的主角會直接用原本的動作 */
const Mo=(()=>{
  const I16=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer);};
  const NB=MOTION.bones.length,PAR=[-1,0,1,1,3,4,0,6,7,1,9,10,0,12,13],UP=[1,2,3,4,5,9,10,11],raw={},cache={},V=(x,y,z)=>new T.Vector3(x,y,z);
  for(const k in MOTION.clips){const c=MOTION.clips[k];raw[k]={n:c.n,loop:c.loop,stride:c.stride,q:I16(c.q),p:I16(c.p)};}
  /* 骨頭長短、張開角度每種風格都不一樣，所以第一次用到時才換算 */
  function fit(k,m){const id=m.st+k,D=m.D;if(cache[id])return cache[id];const R=raw[k],B=n=>V(...D.b.find(b=>b[0]===n)[2]),A=[],bn=MOTION.bones;
    for(let i=0;i<NB;i++){const n=bn[i],s=n.endsWith('L')?-1:1,a=new T.Quaternion(),to=(x,y,d)=>a.setFromUnitVectors(B(y).sub(B(x)).normalize(),d);
      if(/^(arm|fore|hand)/.test(n)){const q=n.slice(-1);n[0]==='a'?to('arm'+q,'fore'+q,V(s,0,0)):to('fore'+q,'hand'+q,V(s,0,0));}
      else if(/^(thigh|shin)/.test(n)){const q=n.slice(-1),d=(n[0]==='t'?B('shin'+q).sub(B('thigh'+q)):B('foot'+q).sub(B('shin'+q))).normalize();a.setFromUnitVectors(d,V(s*(d.x*s)*.35,-1,0).normalize());} // 模型本來站得比較開，留一點，腿才不會夾在一起
      A.push(a);}
    const q=new Float32Array(R.n*NB*4),p=new Float32Array(R.n*3),G=[],t=new T.Quaternion(),hipY=B('hips').y,b=i=>B(bn[i]);
    for(let i=0;i<NB;i++)G.push(new T.Quaternion());const pos=[],foot=[];let low=9;
    for(let f=0;f<R.n;f++){for(let i=0;i<NB;i++){const o=(f*NB+i)*4;G[i].set(R.q[o]/32767,R.q[o+1]/32767,R.q[o+2]/32767,R.q[o+3]/32767).normalize().multiply(A[i]);
        t.copy(G[i]);if(PAR[i]>=0)t.premultiply(G[PAR[i]].clone().invert());t.toArray(q,o);
        pos[i]=PAR[i]<0?V(R.p[f*3]/8192*hipY,R.p[f*3+1]/8192*hipY,R.p[f*3+2]/8192*hipY):b(i).sub(b(PAR[i])).applyQuaternion(G[PAR[i]]).add(pos[PAR[i]]);}
      /* 腳底高度：腳踝加上腳尖、腳跟 */
      let m=9;foot[f]=[];for(const i of[8,14]){const h=b(i).y;for(const z of[-.09,.2]){const e=V(0,-h,z*hipY/1.25).applyQuaternion(G[i]).add(pos[i]);foot[f].push(e);m=Math.min(m,e.y);}}
      low=Math.min(low,m);p[f*3]=pos[0].x;p[f*3+1]=pos[0].y;p[f*3+2]=pos[0].z;p['m'+f]=m;}
    for(let f=0;f<R.n;f++)p[f*3+1]-=R.loop?low:Math.min(p['m'+f],Math.max(low,0)); // 腳不陷進地面
    /* 步幅：量著地那隻腳往後退多快，移動速度照這個配，腳才不會滑 */
    let stride=R.stride*hipY;if(R.loop){const d=[];for(let f=0;f<R.n;f++){const a=foot[f],c=foot[(f+1)%R.n],j=a.reduce((x,e,i)=>e.y<a[x].y?i:x,0);if(a[j].y-low<.035)d.push(a[j].z-c[j].z);}d.sort((x,y)=>x-y);if(d.length>4)stride=d[d.length>>1]*R.n;}
    return cache[id]={n:R.n,loop:R.loop,stride,dur:R.n/MOTION.fps,q,p,hipY};}
  const ZAX=new T.Vector3(0,0,1),qa=new T.Quaternion(),qb=new T.Quaternion(),va=new T.Vector3(),LOW=[0,6,7,8,12,13,14],PF={real:'',anime:'an-',cute:'cu-'};
  function init(h){const b={};let mesh;h.body.traverse(o=>{if(o.isSkinnedMesh&&!mesh&&!o.userData.noInkOnly)mesh=o;});const D=BL[PF[Style.cur]+'hero'];
    D.b.forEach((x,i)=>b[x[0]]=mesh.skeleton.bones[i]);const m=h.mo={D,st:Style.cur,toy:Style.toy,L:MOTION.bones.map(n=>b[n]),on:true,ph:0,one:null,n:h.atkN,er:0,atk:0,kick:0};
    m.fix=m.L.map((o,i)=>/^arm/.test(MOTION.bones[i])?o.quaternion.clone().invert():null);m.tg=m.L.map((o,i)=>m.fix[i]?o.parent:o);
    m.rest=m.tg.map(o=>o.quaternion.clone());m.hp=b.hips.position.clone();m.w0=h.w.parent;m.wq=h.w.quaternion.clone();m.now=m.tg.map(o=>o.quaternion.clone());m.nhp=m.hp.clone();}
  function lay(m,c,t,w,set){if(w<=.001)return;let f=t*MOTION.fps;if(c.loop)f=((f%c.n)+c.n)%c.n;else f=clamp(f,0,c.n-1);const a=f|0,b=c.loop?(a+1)%c.n:Math.min(a+1,c.n-1),k=f-a;
    for(const i of set||m.L.keys()){qa.fromArray(c.q,(a*NB+i)*4);qa.slerp(qb.fromArray(c.q,(b*NB+i)*4),k);if(m.toy&&(i===3||i===9)){const y=va.copy(m.L[i+1].position).normalize().applyQuaternion(qa).y;qa.premultiply(qb.setFromAxisAngle(ZAX,(i===3?1:-1)*.32*clamp(y*1.6,-1,1)));}
      if(m.fix[i])qa.multiply(m.fix[i]);m.tg[i].quaternion.slerp(qa,w);} // 可愛版身體圓，手臂往外張一點，舉高時也是往外
    if(!set||set===LOW){const P=m.L[0].position,g=j=>lerp(c.p[a*3+j],c.p[b*3+j],k);P.set(lerp(P.x,g(0),w),lerp(P.y,g(1),w),lerp(P.z,g(2),w));}}
  /* rate 播放速度；in、out 淡入淡出秒數；hold 播完停住幾秒；t0 從第幾秒開始（攻擊在遊戲裡是按下去就算，所以直接從快揮出去的那一刻開始） */
  const ONE={cast:{rate:2.2,in:.08,out:.22,hold:-.07},slA:{rate:2.7,in:.07,out:.24,hold:.04,t0:.1},slB:{rate:2.7,in:.07,out:.24,hold:.04,t0:.1},aim:{rate:1,in:.06,out:.25,hold:.15},win:{rate:1,in:.18,out:.35,hold:-.35}};
  function play(h,k){if(!h.bl)return;if(!h.mo)init(h);const m=h.mo,c=ONE[k];
    m.one={k,t:c.t0||0,e:0,...c,from:m.one&&{q:m.now.map(q=>q.clone()),p:m.nhp.clone(),w:h.w.quaternion.clone()}};} // 連續出招時從現在的姿勢接過去
  function tick(h,a){if(!h.bl)return animHero(h,a);if(!h.mo)init(h);const m=h.mo,{dt}=a,cls=h.cls;
    m.tg.forEach((o,i)=>o.quaternion.copy(m.rest[i]));m.L[0].position.copy(m.hp);h.eR.rotation.x=m.er;const lastW=qb.copy(h.w.quaternion).clone();h.w.quaternion.copy(m.wq);
    if(h.atkN!==m.n){m.n=h.atkN;if(h.atk>0){play(h,cls==='mage'?'cast':cls==='gun'?'aim':h.atkN%2?'slA':'slB');m.kick=1;}}
    const wasAtk=h.atk;h.atk=0;animHero(h,a);m.er=h.eR.rotation.x;m.wq.copy(h.w.quaternion);h.atk=Math.max(0,wasAtk-dt); // 攻擊的計時照舊，姿勢改用新的
    const g=1-h.air,sp=h.sp,wk=clamp(sp/1.2,0,1)*g,r=clamp((sp-2.6)/1.8,0,1);
    const cw=fit('walk',m),cr=fit('run',m),len=lerp(cw.stride,cr.stride,r);m.ph=(m.ph+dt*sp/Math.max(.5,len))%1;
    h.body.rotation.x*=1-wk*(a.dash?0:1);h.body.position.y*=1-wk;
    lay(m,cw,m.ph*cw.dur,wk*(1-r));lay(m,cr,m.ph*cr.dur,r>0?wk*(r/(1-(1-wk)*(1-r)||1)):0);
    let act=0,cheer=0;const o=m.one;m.kick*=Math.exp(-dt*11);
    if(o){o.t+=dt*o.rate;o.e+=dt;const c=fit(o.k,m),end=(c.dur-(o.t0||0))/o.rate+o.hold+o.out,sm=x=>x*x*(3-2*x),k=sm(clamp(o.e/o.in,0,1)),w=sm(clamp((end-o.e)/o.out,0,1)),low=w*g*(1-wk);
      const win=o.k==='win',up=win?low:w;act=win?0:o.from?w:w*k;cheer=win?low*k:0;
      if(o.from){m.tg.forEach((b,i)=>b.quaternion.slerp(o.from.q[i],LOW.includes(i)?low:up));m.L[0].position.lerp(o.from.p,low);}
      lay(m,c,o.t,k*up,UP);lay(m,c,o.t,k*low,LOW);if(o.e>=end||(win&&wk>.5))m.one=null;}
    const cut=o&&(o.k==='slA'?1:o.k==='slB'?-1:0);if(cut&&act>.001){const u=cutK(o),z=cut*lerp(-.3,.3,u)*act,y=cut*lerp(-.45,.5,u)*act; // 上身跟著轉、往前壓，砍出斜的一刀
      m.tg[1].quaternion.premultiply(qa.setFromEuler(new T.Euler(-.5*u*act,y,z)));m.tg[2].quaternion.premultiply(qa.setFromEuler(new T.Euler(-.4*u*act,-y*.75,-z*.8)));}
    m.tg.forEach((b,i)=>m.now[i].copy(b.quaternion));m.nhp.copy(m.L[0].position);
    if(cls==='gun'&&m.kick>.01){for(const i of[4,10])m.tg[i].quaternion.premultiply(qa.setFromAxisAngle(va.set(1,0,0),-.3*m.kick*act));}
    /* 武器的方向另外算，不跟著手腕亂甩 */
    const wW=cls==='mage'?1:Math.max(wk,act,cheer);if(wW>.001){h.body.updateWorldMatrix(true,true);h.body.getWorldQuaternion(qa).invert();m.w0.getWorldQuaternion(qb).premultiply(qa).invert();
      const want=new T.Quaternion(),H=m.w0.getWorldPosition(new T.Vector3()).sub(m.L[1].getWorldPosition(va)).applyQuaternion(qa),up=cheer*clamp(H.y/m.hp.y*3,0,1); // 歡呼時手舉高，武器就朝天
      if(cls==='mage')want.setFromEuler(new T.Euler(lerp(.12+.1*Math.sin(m.ph*TAU)*wk,castTilt(o),act),0,(m.toy?-.55:-.1)*(1-act*.6)));
      else if(cls==='gun')want.setFromEuler(new T.Euler(lerp(lerp(.45,-.04-.3*m.kick,act),-1.35,up),0,0));
      else if(cut){const a=lerp(2.25,-.55,cutK(o)),s=Math.sin(a);want.setFromUnitVectors(ZAX,va.set(.25,.35,.9).normalize().lerp(new T.Vector3(cut*(s*.62+lerp(.1,-.4,cutK(o))),s*.78,Math.cos(a)),act).normalize());}
      else{H.y*=.35;H.normalize();want.setFromUnitVectors(ZAX,H.lerp(va.set(.25,.35,.9),1-act).lerp(va.set(.15,1,.2),up).normalize());} // 光刃順著手臂往外伸
      h.w.quaternion.slerp(qb.multiply(want),wW);if(o&&o.from&&o.e<o.in)h.w.quaternion.slerp(lastW,1-o.e/o.in);}
    if(o&&(o.k==='cast'||cut))hold2(h,m,act,cut);
    if(cut)trail(h,m,o);
    if(h.cape)cloth(h,m,o,dt);
  }
  /* 法杖的前後傾斜（弧度）跟著手走：往後拉、刺向前方、停一下、收回 */
  /* 砍下去的進度 0→1：舉過肩膀停一下，再很快砍到底 */
  const cutK=o=>{const x=clamp((o.t*MOTION.fps-7)/13,0,1);return x*x*(3-2*x);};
  /* 刀光：記住光刃剛剛掃過的位置，連成一片會淡掉的光 */
  const tA=new T.Vector3(),tB=new T.Vector3();
  function trail(h,m,o){if(typeof FX==='undefined'||!h.g.parent)return;const u=cutK(o),N=90;if(u<=.02&&!o.tr)return;
    if(!o.tr){const g=new T.BufferGeometry(),ix=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(N*6),3));
      for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);const mt=addMat('#ffffff',.62);mt.vertexColors=true;const q=new T.Mesh(g,mt);q.frustumCulled=false;scene.add(q);
      const c=new T.Color(h.color),tr=o.tr={q,pt:[]};FX.list.push({m:q,t:0,d:.5,f:e=>{const L=tr.pt,p=g.attributes.position,k=g.attributes.color;for(let i=0;i<N;i++){const s=L[Math.min(i,L.length-1)];if(!s)break;const w=clamp(1-(e.t-s.e)/.17,0,1),b=w*w*Math.min(1,i/4);
          p.setXYZ(i*2,s.a.x,s.a.y,s.a.z);p.setXYZ(i*2+1,s.b.x,s.b.y,s.b.z);k.setXYZ(i*2,c.r*b*.12,c.g*b*.12,c.b*b*.12);k.setXYZ(i*2+1,lerp(c.r,1,.45)*b,lerp(c.g,1,.45)*b,lerp(c.b,1,.45)*b);}p.needsUpdate=k.needsUpdate=true;tr.e=e.t;}});}
    if(u>=1&&o.tr.end)return;if(u>=1)o.tr.end=1;h.w.updateWorldMatrix(true,false);const z=m.toy?[.35,1]:[.5,1.4],L=o.tr.pt,l=L[L.length-1],e=o.tr.e||0;h.w.localToWorld(tA.set(0,0,z[0]));h.w.localToWorld(tB.set(0,0,z[1]));
    const d0=l&&l.b.clone().sub(l.a),d1=tB.clone().sub(tA),len=d1.length(),n=l?Math.max(1,Math.ceil(d0.angleTo(d1)/.09)):1;for(let i=1;i<=n&&L.length<N;i++){const k=i/n,a=l?l.a.clone().lerp(tA,k):tA.clone(),d=l?d0.clone().lerp(d1,k).setLength(len):d1;L.push({a,b:a.clone().add(d),e:l?lerp(l.e,e,k):e});}}
  /* 雙手施法：左手握到法杖靠下面那一段。先彎手肘讓距離剛好，再把整隻手臂轉過去 */
  const P3=[0,1,2,3,4,5].map(()=>new T.Vector3()),qw=new T.Quaternion(),qp=new T.Quaternion();
  const turn=(o,q)=>{o.parent.getWorldQuaternion(qp);o.quaternion.premultiply(qp.clone().invert().multiply(q).multiply(qp));o.updateWorldMatrix(false,true);};
  function hold2(h,m,k,cut){if(k<.01)return;const[S,E,H,G,A,B]=P3,arm=m.tg[3],fore=m.tg[4],hand=m.L[5],q0=[arm.quaternion.clone(),fore.quaternion.clone()];h.g.updateWorldMatrix(true,true);
    if(!m.palm){m.palm=m.L[11].worldToLocal(m.w0.getWorldPosition(new T.Vector3()));m.palm.x*=-1;} // 右手握把的位置，左右對調就是左手的
    cut?G.set(0,0,-(m.toy?.12:.1)):G.set(0,-(m.toy?.17:.34),0);h.w.localToWorld(G);
    for(let i=0;i<3;i++){m.L[3].getWorldPosition(S);m.L[4].getWorldPosition(E);hand.localToWorld(H.copy(m.palm));
      const a=S.distanceTo(E),b=E.distanceTo(H),d=clamp(S.distanceTo(G),Math.abs(a-b)*1.05,(a+b)*.995),want=Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1)),now=A.copy(S).sub(E).angleTo(B.copy(H).sub(E));
      A.cross(B);if(A.lengthSq()<1e-8)A.set(1,0,0).applyQuaternion(h.g.getWorldQuaternion(qw));turn(fore,qw.setFromAxisAngle(A.normalize(),want-now));
      hand.localToWorld(H.copy(m.palm));turn(arm,qw.setFromUnitVectors(A.copy(H).sub(S).normalize(),B.copy(G).sub(S).normalize()));}
    m.gap=hand.localToWorld(H.copy(m.palm)).distanceTo(G);[arm,fore].forEach((o,i)=>{const q=o.quaternion.clone();o.quaternion.copy(q0[i]).slerp(q,k);});}
  /* 斗篷：身體往前衝、轉身時會落後甩動，施法刺出去那一下往後揚起，再彈回來慢慢停住 */
  const cq=new T.Quaternion(),cv=new T.Vector3(),SEG=[.5,.27,.2,.16];
  function cloth(h,m,o,dt){if(!(dt>0))return;const b=h.cape.b,ch=m.L[1];h.g.updateWorldMatrix(true,true);h.g.worldToLocal(ch.getWorldPosition(cv));cv.divideScalar(m.hp.y);
    ch.getWorldQuaternion(cq);const e=va.set(0,0,1).applyQuaternion(cq),yaw=Math.atan2(e.x,e.z),C=m.cl||(m.cl={z:cv.z,yaw,a:SEG.map(()=>[0,0,0,0])});
    const vz=clamp((cv.z-C.z)/dt,-3,3);let w=yaw-C.yaw;w=clamp((w-TAU*Math.round(w/TAU))/dt,-9,9);C.z=cv.z;C.yaw=yaw;
    let gust=0;if(o&&o.k==='cast'){const f=o.t*MOTION.fps;gust=.75*(1-.4*clamp(h.sp/5,0,1))*clamp((f-4)/4,0,1)*(1-clamp((f-12)/10,0,1));}
    const n=Math.max(1,Math.ceil(dt*90)),d=dt/n;for(let i=0;i<n;i++){let x=Math.max(-.1,vz*.22+Math.abs(w)*.03+gust),z=clamp(w*.05,-.3,.3);for(const a of C.a){a[1]+=((x-a[0])*150-a[1]*13)*d;a[0]+=a[1]*d;a[3]+=((z-a[2])*110-a[3]*11)*d;a[2]+=a[3]*d;x=a[0];z=a[2];}}
    for(let c=0;c<3;c++)for(let q=0;q<4;q++){const B=b['c'+c+q],x=clamp(C.a[q][0]*(1+(c-1)*C.a[q][2]*.8),-.12,1.2);B.rotation.x+=x*SEG[q];B.rotation.z+=C.a[q][2]*SEG[q]+(c-1)*Math.max(0,x)*SEG[q]*.32;}}
  const castTilt=o=>{if(!o||o.k!=='cast')return .1;const f=o.t*MOTION.fps,e=(a,b)=>{const x=clamp((f-a)/(b-a),0,1);return x*x*(3-2*x);};return lerp(lerp(-.35,1.2,e(4,12)),.1,e(21,31));};
  return{tick,play,fit,raw};
})();
