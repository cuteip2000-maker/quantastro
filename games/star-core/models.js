/* 依照設計圖做出的模型：資料在 art-models.js，貼圖由 STAR_IMG 提供 */
const Art=(()=>{
  const on=n=>!!(self.ART&&ART[n]&&self.STAR_IMG&&STAR_IMG[n]),geos={},tex={},mats={};
  const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer);};
  function geo(c,n){const k=c+n;if(geos[k])return geos[k];const q=ART[c][n],g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from(dec(q.p,Int16Array),v=>v/4096),3));
    // 每個頂點補到 4 個位元組，手機的顯示晶片讀起來比較快
    const s=dec(q.n,Int8Array),m=new Int8Array(s.length/3*4);for(let i=0,j=0;i<s.length;i+=3,j+=4){m[j]=s[i];m[j+1]=s[i+1];m[j+2]=s[i+2];}
    g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(m,4),3,0,true));
    g.setAttribute('uv',new T.BufferAttribute(dec(q.u,Uint16Array),2,true));g.setIndex(new T.BufferAttribute(dec(q.i,Uint16Array),1));return geos[k]=g;}
  function map(c){if(!tex[c]){const t=tex[c]=new T.TextureLoader().load(STAR_IMG[c]);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;}return tex[c];}
  /* 每張設計圖哪些像素算「燈」：lamp 會自己發亮 */
  const LAMP={hero:'smoothstep(.2,.42,tc.g-tc.b)',golem:'smoothstep(.2,.42,tc.g-tc.b)*2.2',mon:'smoothstep(.12,.45,min(tc.g,tc.b)-tc.r)',queen:'smoothstep(.12,.45,min(tc.g,tc.b)-tc.r)*1.5',crab:'smoothstep(.3,.75,tc.r-tc.b)*1.8',eye:'smoothstep(.12,.4,min(tc.r,tc.b)-tc.g)*1.5',mage:'0.'},
    AMB={hero:.12,golem:.22,mon:.2,queen:.3,crab:.25,eye:.3,mage:.12},ROUGH={hero:.62,golem:.85,mon:.45,queen:.3,crab:.8,eye:.8,mage:.95};
  const CLAMP={mon:'0.',queen:'0.',crab:'smoothstep(.5,.95,tc.r-tc.b)*.45',eye:'smoothstep(.32,.6,min(tc.r,tc.b)-tc.g)*.5'}; // 動漫和卡通的顏色本來就亮，只留一點點自發光
  /* tint：把配件換成玩家選的顏色；hue：小怪物隨機換色；輪廓加一圈天光 */
  function material(c,o={}){const tn=Style.toon,ty=Style.toy,cl=tn||ty,m=lit({map:map(c),roughness:ty?(/hero|queen|mage/.test(c)?.42:/mon/.test(c)?.5:.72):ROUGH[c],metalness:0,side:o.two?T.DoubleSide:T.FrontSide},tn),t=o.tint,h=o.hue!=null;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tint:{value:new T.Color(t||'#fff')},skyc:{value:hemi.color},ground:{value:scene.fog.color},hue:{value:new T.Vector2(Math.cos(o.hue||0),Math.sin(o.hue||0))},paint:{value:new T.Color(o.paint||'#fff')},pk:{value:o.pk||0}});
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 tint,skyc,ground,paint;uniform vec2 hue;uniform float pk;')
      .replace('#include <map_fragment>',`#include <map_fragment>
vec3 tc=diffuseColor.rgb;float lamp=${cl&&CLAMP[c]||LAMP[c]};
${t&&c==='hero'?`float ac=smoothstep(.09,.2,tc.r-tc.g)*(1.-lamp);diffuseColor.rgb=mix(tc,tint*(tc.r*${cl?'1.15':'1.5'}),ac);`:''}
${t&&c==='mage'?`float ac=${cl?'smoothstep(.1,.2,(min(tc.r,tc.b)-tc.g)/(tc.b+.03))':'smoothstep(.004,.03,min(tc.r,tc.b)-tc.g)'};if(!gl_FrontFacing){ac=1.;tc=vec3(${cl?'.3':'.12'});}diffuseColor.rgb=mix(tc,tint*(tc.b*${cl?'2.':'3.2'}),ac);`:''}
${h?`{vec3 k=vec3(.57735);vec3 z=max(tc*hue.x+cross(k,tc)*hue.y+k*dot(k,tc)*(1.-hue.x),0.);z=max(mix(vec3(dot(z,vec3(.3,.6,.1))),z,${cl?'1.05':'1.45'}),0.);tc=mix(z,paint*dot(z,vec3(.3,.6,.1))*2.2,pk);diffuseColor.rgb=tc;}`:''}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=tc*lamp+tc*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*.35+diffuseColor.rgb*${tn?'.16':ty?(c==='golem'?'.24':'.1'):AMB[c]};
${c==='hero'&&!cl?'{float vz=smoothstep(1.5,2.6,tc.b/(tc.r+.008))*(1.-smoothstep(.12,.3,tc.r));vec3 vd=normalize(vViewPosition),rf=reflect(-vd,normal);float up=dot(rf,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),fr=.1+.5*pow(1.-clamp(dot(normal,vd),0.,1.),2.);totalEmissiveRadiance+=vz*fr*mix(ground,skyc,smoothstep(-.12,.12,up))*(.8+.5*smoothstep(.1,.9,up));}':''}`);};
    m.customProgramCacheKey=()=>'art'+(tn?'T':ty?'Y':'')+c+(t?1:0)+(h?1:0);return m;}
  const shared=(c,tint,two)=>mats[c+tint]||(mats[c+tint]=material(c,{tint,two}));
  const part=(c,n,m,x,y,z,p,flip)=>{const o=mk(geo(c,n),m,x,y,z,p);o.userData.keep=true;if(flip)o.scale.x=-1;return o;};
  /* 照設計圖上的位置放一個零件，再加上位移 */
  const at=(c,n,m,p,dx=0,dy=0,dz=0,flip)=>{const o=ART[c][n].o;return part(c,n,m,(flip?-o[0]:o[0])+dx,o[1]+dy,o[2]+dz,p,flip);};
  /* 眼睛：半球面，正面貼上設計圖裡那顆眼睛 */
  function bump(c,n,m,r,x,y,z,p,d=.6){const k=c+n+'b';if(!geos[k]){const g=geos[k]=new T.SphereGeometry(1,16,12,0,Math.PI),q=ART[c][n],a=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,lerp(q[0],q[2],a.getX(i)*.49+.5),lerp(q[1],q[3],.5-a.getY(i)*.49));}
    const e=new T.Group();e.position.set(x,y,z);p.add(e);const b=mk(geos[k],m,0,0,0,e);b.userData.keep=true;b.scale.set(r,r,r*d);return e;}
  const rectGeo=(g,c,n)=>{const r=ART[c][n],u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,lerp(r[0]+.003,r[2]-.003,u.getX(i)),lerp(r[3]-.003,r[1]+.003,u.getY(i)));return g;};
  let metal,rust;const pm=o=>lit(o,Style.toon),prep=()=>{metal=pm({color:Style.toon?'#4a4654':'#3a3d42',roughness:.45,metalness:.35});rust=pm({color:'#8a7462',roughness:.9});};
  const dist=(c,a,b)=>{const p=ART[c][a].o,q=ART[c][b].o;return hyp(p[0]-q[0],p[1]-q[1]);};
  function hero(cls,color,npc){
    prep();const an=Style.toon,cu=Style.toy,O=ART.hero,g=new T.Group(),body=new T.Group(),k=1.06,m=shared('hero',color);g.add(body);const rig=new T.Group();rig.scale.setScalar(k);body.add(rig);
    part('hero','torso',m,0,O.torso.o[1],0,rig);part('hero','pack',m,0,O.pack.o[1],0,rig);
    const head=new T.Group();head.position.y=O.head.o[1];rig.add(head);part('hero','head',m,0,0,0,head);
    if(cu){const og=pm({color,roughness:.4}),wh=pm({color:'#f1ebee',roughness:.4});mk(new T.CylinderGeometry(.014,.02,.16,10),metal,.28,.47,-.05,head).rotation.z=-.12;mk(new T.SphereGeometry(.05,16,12),og,.292,.575,-.05,head);
      [-1,1].forEach(q=>{const e=mk(new T.TorusGeometry(.082,.03,10,26),og,q*.318,.235,-.06,head);e.rotation.y=Math.PI/2;const d=mk(new T.SphereGeometry(.08,16,12),wh,q*.31,.235,-.06,head);d.scale.x=.45;});}
    else{const ant=mk(new T.CylinderGeometry(.007,.009,.2,5),metal,.17,.26,-.06,head);ant.rotation.z=-.08;}
    if(!cu)mk(new T.CylinderGeometry(.013,.013,.035,6),new T.MeshStandardMaterial({color,roughness:.6}),.178,.365,-.06,head);
    const ax=-O.arm.o[0]*.98,lx=-O.thigh.o[0]*.96,la=dist('hero','arm','fore'),ll=dist('hero','thigh','shin');
    const limb=(x,y,a,b,len,flip)=>{const p=new T.Group(),q=new T.Group();if(cu&&a==='arm'){const s=new T.Group();s.position.set(x,y,0);s.rotation.z=x<0?-.3:.3;rig.add(s);s.add(p);}else{p.position.set(x,y,0);rig.add(p);}part('hero',a,m,0,0,0,p,flip);q.position.y=-len;p.add(q);part('hero',b,m,0,0,0,q,flip);return[p,q];};
    const[aL,eL]=limb(-ax,O.arm.o[1],'arm','fore',la),[aR,eR]=limb(ax,O.arm.o[1],'arm','fore',la,1),[lL,kL]=limb(-lx,O.thigh.o[1],'thigh','shin',ll),[lR,kR]=limb(lx,O.thigh.o[1],'thigh','shin',ll,1);
    const c=new T.MeshStandardMaterial({color,roughness:.5}),lite=glowMat(new T.Color(color).lerp(new T.Color('#fff'),.45)),ivory=new T.MeshStandardMaterial({color:'#cfc6b6',roughness:.6});let cape=null;
    if((npc||cls==='mage')&&on('mage')){const cm=shared('mage',npc?(an||cu?'#3f74e0':'#2c4a86'):color,true);at('mage','mantle',cm,rig);const cp=at('mage','cape',cm,rig,0,0,-.02);cape=cp;}
    const w=new T.Group();w.position.set(0,an?-.4:cu?-.2:-.335,.03);eR.add(w);let orb=null;
    if(!npc){
      if(cls==='blade'&&O.hilt){['hilt','guard'].forEach(n=>{part('hero',n,m,0,0,0,w).rotation.x=Math.PI/2;}); // 設計圖裡的光劍：扁平的菱形劍身
        if(cu){[[.075,glowMat('#fff6b8')],[.1,addMat('#ffd84a',.35,{side:T.FrontSide})],[.14,addMat('#ffc23a',.14,{side:T.FrontSide})]].forEach(([r,mm])=>{const q=mk(new T.CapsuleGeometry(r,.72,6,16),mm,0,0,.29+.36+.075,w);q.rotation.x=Math.PI/2;q.scale.z=.6;q.castShadow=q.receiveShadow=false;});}
        const bl=(r,h,mm)=>{const q=new T.Group();q.position.z=.44;q.scale.y=.3;w.add(q);const a=mk(new T.CylinderGeometry(r,r,h,4),mm,0,0,h/2,q),b=mk(new T.ConeGeometry(r,r*2.6,4),mm,0,0,h+r*1.3,q);[a,b].forEach(v=>{v.rotation.x=Math.PI/2;v.castShadow=v.receiveShadow=false;});return q;};
        if(!cu)bl(.055,1.0,glowMat('#fff3b8'));if(!cu)bl(.085,1.02,addMat('#ffd24a',.4,{side:T.FrontSide}));if(!cu)bl(.13,1.04,addMat('#ffb82e',.16,{side:T.FrontSide}));w.rotation.x=-.5;}
      else if(cls==='blade'){const cy=(r,l,z,mm)=>{const o=mk(new T.CylinderGeometry(r,r,l,12),mm,0,0,z,w);o.rotation.x=Math.PI/2;return o;};
        cy(.034,.3,0,metal);cy(.042,.05,.12,c);cy(.042,.04,-.1,c);cy(.038,.04,.17,new T.MeshStandardMaterial({color:'#b9b4a8',roughness:.35,metalness:.4}));
        const b=mk(new T.CapsuleGeometry(.02,1.05,4,10),glowMat('#fff6d2'),0,0,.74,w);b.rotation.x=Math.PI/2;b.castShadow=false;
        for(const[r,o]of[[.036,.45],[.068,.16]]){const h=mk(new T.CapsuleGeometry(r,1.07,4,10),addMat('#ffc84a',o,{side:T.FrontSide}),0,0,.74,w);h.rotation.x=Math.PI/2;h.receiveShadow=false;}w.rotation.x=-.5;}
      if(cls==='gun'&&(an||cu)){const gm=shared('mage',color,true);['gun','grip'].forEach(n=>{part('mage',n,gm,0,0,an?.05:.03,w).rotation.y=Math.PI/2;});} // 設計圖裡的步槍
      else if(cls==='mage'&&(an||cu)){const R=an?.235:.29,y=an?1.2:.62,z=.05,iv=pm({color:'#f4eef6',roughness:.4}),gd=pm({color:'#f2b632',roughness:.4}),cc=pm({color,roughness:.4});const v=new T.Group();w.add(v);if(cu)v.rotation.z=-.5;part('mage','staff',shared('mage',color,true),0,an?.35:.1,z,v);
        mk(new T.TorusGeometry(R,an?.032:.075,12,36),iv,0,y,z,v);orb=new T.Group();orb.position.set(0,y,z);v.add(orb);mk(new T.SphereGeometry(an?.105:.15,20,14),lite,0,0,0,orb).castShadow=false;orb.add(halo(color,an?.8:.95,.65));
        for(let i=0;i<4;i++){const a=i*Math.PI/2,q=mk(new T.SphereGeometry(an?.05:.075,12,10),an?cc:gd,Math.cos(a)*R,y+Math.sin(a)*R,z,v);q.rotation.z=a;q.scale.set(an?1.5:.8,.8,1);if(cu){const e=mk(new T.TorusGeometry(.075,.022,8,18),cc,Math.cos(a)*R,y+Math.sin(a)*R,z,v);e.rotation.set(Math.PI/2,a+Math.PI/2,0);}}}
      else if(cls==='gun'){const bx=(a,b,l,x,y,z,mm,rx=0)=>{const q=mk(new T.BoxGeometry(a,b,l),mm,x,y,z,w);q.rotation.x=rx;return q;}; // 能量步槍
        bx(.075,.12,.5,0,.05,.16,ivory);bx(.09,.05,.62,0,.0,.24,metal);bx(.06,.1,.24,0,.03,-.2,ivory,.18);bx(.05,.16,.07,0,-.07,.02,metal,-.25);bx(.055,.05,.34,0,.115,.1,metal);bx(.085,.02,.26,0,.035,.3,lite);bx(.085,.025,.1,0,.08,.05,c);
        mk(new T.CylinderGeometry(.03,.036,.34,12),metal,0,.05,.55,w).rotation.x=Math.PI/2;mk(new T.CylinderGeometry(.045,.045,.07,12),ivory,0,.05,.7,w).rotation.x=Math.PI/2;mk(new T.CylinderGeometry(.027,.027,.02,12),lite,0,.05,.74,w).rotation.x=Math.PI/2;
        [-1,1].forEach(q=>{const d=mk(new T.TorusGeometry(.032,.009,6,18),lite,q*.04,.07,-.02,w);d.rotation.y=Math.PI/2;});}
      else if(cls==='mage'){const rd=(r1,r2,l,y,mm)=>mk(new T.CylinderGeometry(r1,r2,l,10),mm,0,y,.05,w);rd(.018,.02,1.62,.16,metal);[-.62,-.2,.62].forEach(y=>{rd(.026,.026,.12,y,lite);rd(.032,.032,.025,y+.075,ivory);rd(.032,.032,.025,y-.075,ivory);});rd(.045,.02,.1,1.0,ivory);
        orb=new T.Group();orb.position.set(0,1.24,.05);w.add(orb);mk(new T.IcosahedronGeometry(.085,2),lite,0,0,0,orb);orb.add(halo(color,.75,.7));
        mk(new T.TorusGeometry(.2,.026,8,28),ivory,0,1.24,.05,w);mk(new T.TorusGeometry(.2,.03,6,28),addMat(color,.35),0,1.24,.05,w);for(let i=0;i<4;i++){const a=i*Math.PI/2,q=mk(new T.BoxGeometry(.075,.05,.07),metal,Math.cos(a)*.2,1.24+Math.sin(a)*.2,.05,w);q.rotation.z=a+Math.PI/2;}}
    }
    const bub=mk(new T.SphereGeometry(1.35,18,12),addMat('#7fe3ff',.22),0,1.15,0,g);bub.visible=false;bub.receiveShadow=false;
    const jet=halo(color,1,.8);jet.position.set(0,1.2,-.42);body.add(jet);jet.visible=false;
    if(an)ink(body);
    return{g,body,head,aL,aR,lL,lR,eL,eR,kL,kR,w,orb,bub,jet,cls,color,cape,ph:0,atk:0,atkN:0,sp:0,air:0};
  }
  function golem(o,B){prep();const b=o.b,O=ART.golem,an=Style.toon,cu=Style.toy,al=an||cu,m=material('golem',{});o.mats=[m];o.eyes=[];
    part('golem','head',m,0,O.head.o[1],0,b);part('golem','torso',m,0,O.torso.o[1],0,b);
    for(const[s,x]of[['L',al?O.armL.o[0]:-.8],['R',al?O.armR.o[0]:.76]]){const p=new T.Group();p.position.set(x,O.armL.o[1],0);b.add(p);part('golem','arm'+s,m,0,0,0,p);part('golem','fore'+s,m,0,0,0,p);o.tent.push(p);}
    for(const[s,x]of[['L',O.legL.o[0]],['R',O.legR.o[0]]]){const p=new T.Group();p.position.set(x,O.legL.o[1],0);b.add(p);part('golem','leg'+s,m,0,0,0,p);o.legs.push(p);}
    // 舊探測器的零件
    const rc=(g,n,f)=>{const r=ART.golem[n],u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,f(i)?lerp(r[0],r[2],u.getX(i)):r[0]+.002,f(i)?lerp(r[1],r[3],u.getY(i)):r[1]+.002);return g;};
    if(cu){ // 頭頂的小石頭、胸口的水晶、左肩太陽能板、右肩輪子
      const sm=c=>pm({color:c,roughness:.75}),st=(x,y,z,a,q)=>{const s=mk(new T.SphereGeometry(a,18,12),sm('#c4533a'),x,y,z,b);s.scale.y=q;};st(-.05,2.93,.3,.125,.68);st(.16,2.86,.12,.07,.75);
      [-.165,.195].forEach(x=>{const h=halo('#ffd83a',.42,.35);h.position.set(x,2.64,.7);b.add(h);});
      const rg=mk(new T.TorusGeometry(.335,.085,10,30),sm('#7a4a34'),.042,1.694,.68,b);rg.scale.z=.8;for(let i=0;i<8;i++){const a=i/8*TAU+.4;mk(new T.SphereGeometry(.032,10,8),sm('#a0603c'),.042+Math.cos(a)*.335,1.694+Math.sin(a)*.335,.745,b);}
      bump('golem','gem',m,.27,.042,1.694,.68,b,.75);const gh=halo('#ffc02a',1.7,.5);gh.position.set(.042,1.694,1.0);b.add(gh);
      const p=new T.Group();p.position.set(-1.0,2.38,-.02);p.rotation.set(.75,0,.22);b.add(p);mk(new T.BoxGeometry(.8,.07,.56),sm('#a07c6c'),0,-.02,0,p);const f=mk(rc(new T.BoxGeometry(.72,.04,.48),'panel',i=>i>=8&&i<16),m,0,.025,0,p);f.castShadow=false;[-.25,.25].forEach(x=>{mk(new T.CylinderGeometry(.03,.03,.34,8),sm('#8a5a3c'),-1.0+x,2.2,-.05,b);});
      const w=new T.Group();w.position.set(.95,2.36,-.12);w.rotation.set(-.1,.6,.12);b.add(w);mk(new T.TorusGeometry(.32,.125,12,30),sm('#4a3430'),0,0,0,w);[1,-1].forEach(q=>{const d=mk(rc(new T.CircleGeometry(.27,24),'wheel',()=>true),m,0,0,q*.05,w);if(q<0)d.rotation.y=Math.PI;});mk(new T.BoxGeometry(.13,.42,.06),sm('#a8682c'),.0,-.2,.14,w);
      return;}
    if(an){ // 胸口的水晶、背上的太陽能板、頭旁的天線和鏡頭
      bump('golem','gem',m,.225,.035,2.34,.53,b,.7);const gh=halo('#ffc02a',1.5,.55);gh.position.set(.035,2.34,.8);b.add(gh);
      const p=mk(rc(new T.BoxGeometry(.86,.05,.44),'panel',i=>i>=8&&i<16),m,0,2.72,-.6,b);p.rotation.x=-.95;
      
      const iv=pm({color:'#c9b7a4'}),wl=(x,y,z,ry,q)=>{const w=new T.Group();w.position.set(x,y,z);w.rotation.y=ry;w.scale.setScalar(q);b.add(w);mk(new T.TorusGeometry(.17,.07,8,20),pm({color:'#3d3636'}),0,0,0,w);const d=mk(rc(new T.CircleGeometry(.17,18),'wheel',()=>true),m,0,0,.05,w);d.castShadow=false;};
      wl(.52,1.72,.34,.7,.85);wl(-.56,1.7,.34,-.7,.85);
      mk(new T.CylinderGeometry(.03,.04,.3,8),iv,.22,2.95,-.1,b);const d=mk(new T.SphereGeometry(.26,16,6,0,TAU,0,.95),Object.assign(iv.clone(),{side:T.DoubleSide}),.32,3.02,-.02,b);d.rotation.set(-2.3,0,.45);d.position.y=3.36;
      mk(new T.BoxGeometry(.24,.15,.18),iv,-.38,2.99,.0,b);[-.05,.05].forEach(x=>mk(new T.CylinderGeometry(.036,.036,.04,10),metal,-.38+x,2.99,.1,b).rotation.x=Math.PI/2);mk(new T.CylinderGeometry(.01,.012,.3,5),iv,-.47,3.2,-.05,b);
      ink(b);return;}
    const pn=mk(rc(new T.BoxGeometry(.66,.035,.44),'panel',i=>i>=8&&i<16),m,-.62,2.86,-.04,b);pn.rotation.set(.3,.25,.5);
    const wh=new T.Group();wh.position.set(.62,2.83,-.12);wh.rotation.set(.35,.6,0);b.add(wh);mk(new T.TorusGeometry(.17,.062,8,20),new T.MeshStandardMaterial({color:'#2b2622',roughness:.95}),0,0,0,wh);
    [1,-1].forEach(s=>{const d=mk(rc(new T.CircleGeometry(.17,18),'wheel',()=>true),m,0,0,s*.03,wh);if(s<0)d.rotation.y=Math.PI;});
    const pl=mk(new T.CylinderGeometry(.022,.03,.4,6),rust,-.62,2.9,-.48,b);pl.rotation.z=.15;const ds=mk(new T.SphereGeometry(.2,14,6,0,TAU,0,.9),Object.assign(rust.clone(),{side:T.DoubleSide}),-.66,3.0,-.5,b);ds.rotation.set(2.5,0,.4);ds.position.y=3.24;
  }
  /* 書架和書：木框是一個盒子，正反兩面貼圖 */
  function book(w,h,d,n,m,frame){const g=rectGeo(new T.BoxGeometry(w,h,d),'eye',n);g.setDrawRange(24,12);const f=new T.BoxGeometry(w*1.06,h*1.06,d*.92);return(x,y,z,p)=>{const o=mk(f,frame,x,y,z,p);mk(g,m,0,0,0,o).userData.noInk=true;return o;};}
  /* 動漫和卡通的小怪物：臉直接畫在身體上，顏色只微微變化，保留設計圖的配色 */
  function monster2(o,k,r){const b=o.b,an=Style.toon,m=material('mon',{hue:(r()-.5)*(an?1.1:.9)}),P=(n,x,y,z,p,f)=>part('mon',n,m,x,y,z,p,f),grp=(x,y,z)=>{const p=new T.Group();p.position.set(x,y,z);b.add(p);return p;},UP=new T.Vector3(0,1,0);o.mats=[m];o.eyes=[];
    const dir=(n,c,R,d,q)=>{d.normalize();const s=P(n,c[0]+d.x*R[0],c[1]+d.y*R[1],c[2]+d.z*R[2],b);s.quaternion.setFromUnitVectors(UP,d);s.scale.setScalar(q);return s;};
    if(k===0){at('mon','crab',m,b);[[0,1,.1,1.2],[-.62,.8,0,1],[.62,.8,0,1],[-1,.32,-.05,.9],[1,.32,-.05,.9],[-.5,.75,-.75,.9],[.5,.75,-.75,.9],[0,.4,-1,1]].forEach(([x,y,z,q])=>dir('crabS',[0,an?.8:.72,an?0:0],an?[.6,.42,.5]:[.56,.5,.54],new T.Vector3(x,y,z),q*(.9+r()*.35)));
      [-1,1].forEach(s=>{const p=an?grp(s*.48,.58,.34):grp(s*.66,.73,.24);P('crabC',0,0,0,p,s>0);if(an)P('crabF',0,0,0,p,s>0);p.rotation.y=-s*(an?.3:.2);o.tent.push(p);});
      for(let i=0;i<6;i++){const s=i<3?-1:1,p=grp(s*(an?.44:.36),an?.52:.29,(i%3-1)*.3-.05),l=P('crabL',0,0,0,p,s>0);l.rotation.z=s*(an?.35:.25);o.legs.push(p);}}
    if(k===1){const up=an?0:.4;at('mon','jelly',m,b,0,up);for(let i=0;i<8;i++){const a=i/8*TAU+.4,R=an?.3:.4,p=grp(Math.cos(a)*R,(an?1.19:.82)+up,Math.sin(a)*R*.85),l=P('jelly'+'BCA'[i%3],0,0,0,p);l.rotation.y=Math.PI-a;o.tent.push(p);}}
    if(k===2){at('mon','frog',m,b);[-1,1].forEach(s=>{const l=P('frogL',s*(an?.3:.29),an?.59:.26,an?-.16:-.08,b,false);l.rotation.y=Math.PI/2;
        if(an)at('mon','leaf',m,b,0,0,-.02,s>0);
        else{const q=new T.CatmullRomCurve3([[.1,1.08,0],[.16,1.27,0],[.27,1.37,.02],[.4,1.3,.05]].map(v=>new T.Vector3(v[0]*s,v[1],v[2])));mk(rectGeo(new T.TubeGeometry(q,14,.065,10),'mon','pink'),m,0,0,0,b);mk(rectGeo(new T.SphereGeometry(.12,16,12),'mon','pink'),m,.4*s,1.29,.05,b);}});}
    if(k===3){at('mon','spike',m,b);const n=an?16:18;for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.35,a=i*2.4+.5,q=Math.sqrt(1-y*y),d=new T.Vector3(Math.cos(a)*q,y,Math.sin(a)*q);if(d.z>.35)d.z=-d.z;dir('spikeC',[0,.67,0],an?[.5,.4,.5]:[.52,.5,.52],d,an?.85+r()*.4:.95+r()*.2);}
      if(an)P('spikeH',0,.98,.42,b).rotation.x=.35;else P('spikeH',0,1.0,.4,b).rotation.x=.75;
      [[-1,.24],[1,.24],[-1,-.24],[1,-.24]].forEach(([s,z])=>{const p=grp(s*.29,an?.33:.3,z);P('spikeL',0,0,0,p,s>0);o.legs.push(p);});}
    if(an)ink(b);}
  function queen2(o){const b=o.b,an=Style.toon,m=material('queen',{});o.mats=[m];o.eyes=[];at('queen','bell',m,b);
    const cy=an?2.98:2.72,cr=an?.46:.66;if(!an){const pw=pm({color:'#e6e8ff',roughness:.35});const t=mk(new T.TorusGeometry(cr,.075,12,44),pw,0,cy,-.02,b);t.rotation.x=Math.PI/2;for(let i=0;i<9;i++){const a=(i+.5)/9*TAU+Math.PI/2;mk(new T.SphereGeometry(.1,16,12),pw,Math.cos(a)*(cr+.03),cy,Math.sin(a)*(cr+.03)-.02,b);}
      const d=part('queen','ice',m,0,cy-.2,cr+.09,b);d.scale.set(.75,.7,.4);
      bump('queen','e1',m,.29,0,2.15,.74,b,.45);[-1,1].forEach(s=>{bump('queen','e2',m,.2,s*.56,2.1,.62,b,.5).rotation.y=s*.62;});}
    const n=an?11:9;for(let i=0;i<n;i++){const a=i/n*TAU+Math.PI/2,s=part('queen','ice',m,Math.cos(a)*cr,cy,Math.sin(a)*cr-.02,b);s.scale.setScalar(i===0?(an?1.5:1.05):an?.7+(i%2)*.35:.5+(i%2)*.18);s.rotation.set(Math.sin(a)*.3,0,-Math.cos(a)*.32);}
    for(let i=0;i<9;i++){const a=i/9*TAU+Math.PI/2,R=i?(an?.42:.4):.05,p=new T.Group();p.position.set(Math.cos(a)*R,an?2.32:1.44,Math.sin(a)*R);b.add(p);const l=part('queen',['t1','t2','t4','t3','t2','t4','t2','t3','t4'][i],m,0,0,0,p,an&&/^t4$/.test(['t1','t2','t4','t3','t2','t4','t2','t3','t4'][i]));l.rotation.y=Math.PI-a;o.tent.push(p);}
    if(an){const h=halo('#5affe0',1.5,.35);h.position.set(0,2.55,.9);b.add(h);ink(b);}}
  function crab2(o){const b=o.b,an=Style.toon,m=material('crab',{});o.mats=[m];o.eyes=[];at('crab','body',m,b);[0,1].forEach(f=>{at('crab','c2',m,b,0,an?0:-.06,-.12,f);});
    [[0,an?2.12:2.46,0],[an?-.45:-.5,an?1.95:2.1,-.12],[an?.45:.5,an?1.95:2.1,-.12]].forEach(([x,y,z],i)=>{const h=halo('#ff8a2a',i?.6:.95,.5);h.position.set(x,y,z);b.add(h);});
    const L=new T.Group();L.position.set(an?-.7:-.95,an?1.18:1.0,an?.3:.2);b.add(L);['claw','fing'].forEach(n=>part('crab',n,m,0,0,0,L));mk(new T.TubeGeometry(new T.CatmullRomCurve3((an?[[.25,-.05],[-.2,-.12],[-.55,0],[-.72,.35]]:[[.2,-.02],[-.15,-.02],[-.38,.15],[-.48,.5]]).map(v=>new T.Vector3(v[0],v[1],0))),14,an?.13:.19,10),pm({color:an?'#4a3a3c':'#c2502a',roughness:.75}),0,0,0,L);L.rotation.y=.25;
    const R=new T.Group();R.position.set(an?.68:.98,an?1.18:1.0,an?.3:.2);b.add(R);part('crab','clawS',m,0,0,0,R);R.rotation.y=-.25;o.tent.push(L,R);
    for(let i=0;i<6;i++){const s=i<3?-1:1,p=new T.Group(),z=(i%3-1)*(an?.5:.48);p.position.set(s*(an?.72:.64),an?.98:.68,z);b.add(p);const l=part('crab','leg',m,0,0,0,p,s<0);l.rotation.y=-s*(i%3-1)*.55;o.legs.push(p);}
    if(an)ink(b);}
  function eye2(o){const b=o.b,an=Style.toon,m=material('eye',{}),Y=an?1.94:1.54;o.mats=[m];part('eye','smoke',m,0,ART.eye.smoke.o[1],0,b);
    o.eyes=[bump('eye','iris',m,an?.36:.52,an?0:.06,Y,an?.72:.9,b,.55)];const eh=halo('#ff4fb0',an?1.8:1.6,an?.4:.25);eh.position.set(0,Y,an?1.05:1.3);b.add(eh);
    const gd=pm({color:an?'#d9a54a':'#f0b040',roughness:.4}),sh=book(an?.42:.62,.5,.16,'shelf',m,pm({color:an?'#5c3b38':'#b06a40',roughness:.7})),bk=an?null:book(.34,.4,.12,'book',m,pm({color:'#f0dcc0',roughness:.7}));o.rings=[];
    if(!an){const pf=[1,1.18].map(q=>pm({color:new T.Color('#5b3a86').multiplyScalar(q),roughness:.8}));[[-.75,.75,.1,.42],[.75,.72,.1,.4],[0,1.05,-.1,.5],[-1.1,.05,0,.45],[1.1,0,0,.47],[-.85,-.6,.1,.42],[.85,-.62,.05,.4],[0,-1,-.05,.45],[-.6,.5,-.85,.55],[.65,.45,-.85,.52],[0,-.35,-1.05,.6],[-.75,-.45,-.7,.45],[.75,-.5,-.7,.45],[.05,.95,-.75,.45]].forEach(([x,y,z,q],i)=>mk(new T.SphereGeometry(q,18,14),pf[i%2],x,Y+y,z,b));}
    [[an?1.45:1.5,1.42,.16,.75],[an?1.6:1.65,1.72,-.2,-.55]].forEach(([q,tx,tz,y],i)=>{const p=new T.Group();p.position.y=Y+y;p.rotation.set(tx,tz,0);b.add(p);const t=new T.Group();p.add(t);mk(new T.TorusGeometry(q,an?.035:.075,10,56),gd,0,0,0,t);
      for(let k=0;k<5;k++){const a=k/5*TAU+.3,s=(bk&&k%2?bk:sh)(Math.cos(a)*q,Math.sin(a)*q,0,t);s.rotation.set(Math.PI/2+(k%3-1)*.25,a,(k%2-.5)*.4);s.scale.setScalar(.8+(k%3)*.15);}o.rings.push(t);});
    if(an)ink(b);}
  /* 小怪物：造型固定四種，顏色、大小、尖刺由種子決定 */
  function monster(o,k,hue,c1,r){if(Style.toon||Style.toy)return monster2(o,k,r);const b=o.b,m=material('mon',{hue:k===0?(r()-.5)*.8:(hue-.73)*TAU,paint:c1.clone().multiplyScalar(1.6),pk:k===0?.35:.12}),em=mats.monEye||(mats.monEye=material('mon',{}));o.mats=[m];
    const pair=(n,rr,x,y,z,d)=>o.eyes=[-1,1].map(s=>bump('mon',n,em,rr,s*x,y,z,b,d)),grp=(x,y,z)=>{const p=new T.Group();p.position.set(x,y,z);b.add(p);return p;};
    if(k===0){at('mon','crab',m,b);[[0,1.24,-.02,1.5,0,0],[-.36,1.14,-.05,1.1,.45,0],[.36,1.14,-.05,1.1,-.45,0],[-.2,1.1,-.38,1.2,.2,-.6],[.2,1.1,-.38,1.2,-.2,-.6],[-.58,.94,-.12,1,.9,0],[.58,.94,-.12,1,-.9,0]].forEach(([x,y,z,q,a,c])=>{const s=part('mon','crabS',m,x,y-.05,z,b);s.scale.setScalar(q*(1.1+r()*.5));s.rotation.set(c,0,a);});
      [-1,1].forEach(s=>{const p=grp(s*.5,.72,.42);part('mon','crabC',m,0,0,0,p,s>0);p.rotation.y=-s*.25;o.tent.push(p);});
      for(let i=0;i<6;i++){const s=i<3?-1:1,p=grp(s*.5,.62,(i%3-1)*.34-.1),l=part('mon','crabL',m,0,0,0,p);l.rotation.z=s*.42;l.rotation.y=(i%3-1)*-s*.5;o.legs.push(p);}pair('crabE',.145,.29,.895,.55,.8);}
    if(k===1){at('mon','jelly',m,b);const n=6;for(let i=0;i<n;i++){const a=i/n*TAU+.4,p=grp(Math.cos(a)*.27,1.2,Math.sin(a)*.27),l=part('mon','jelly'+'BCA'[i%3],m,0,0,0,p);l.scale.setScalar(1.15);l.rotation.y=-a;o.tent.push(p);}
      const h=halo('#ffc59a',1.1,.55);h.position.set(0,1.2,0);b.add(h);pair('jellyE',.15,.24,1.51,.42,.7);}
    if(k===2){at('mon','frog',m,b);[-1,1].forEach(s=>{const l=part('mon','frogL',m,s*.4,.497,-.18,b);l.rotation.y=Math.PI/2;at('mon','frogA',m,b,s>0?0:.04,-.02,.3,s>0);
        const q=new T.CatmullRomCurve3([[.1,1.16,.2],[.17,1.33,.2],[.3,1.4,.24],[.4,1.4,.28]].map(v=>new T.Vector3(v[0]*s,v[1],v[2])));mk(new T.TubeGeometry(q,10,.022,6),smooth(c1.clone().lerp(new T.Color('#fff'),.25)),0,0,0,b);mk(new T.SphereGeometry(.05,10,8),glowMat('#ffe6d0'),.42*s,1.4,.28,b);});pair('frogE',.145,.268,1.015,.36,.85);}
    if(k===3){at('mon','spike',m,b);const n=20+(r()*8|0);for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.25,a=i*2.4,q=Math.sqrt(1-y*y),d=new T.Vector3(Math.cos(a)*q,y,Math.sin(a)*q);if(d.z>.45||d.y<-.3)d.z=-Math.abs(d.z);const s=part('mon','spikeC',m,d.x*.42,.72+d.y*.4,d.z*.42,b);s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);s.scale.setScalar(.85+r()*.4);}
      const hn=part('mon','spikeH',m,0,.98,.42,b);hn.rotation.x=.75;hn.scale.setScalar(.72);[[-1,.26],[1,.26],[-1,-.26],[1,-.26]].forEach(([s,z])=>{const p=grp(s*.32,.36,z);part('mon','spikeL',m,0,0,0,p,s>0);o.legs.push(p);});pair('spikeE',.15,.265,.77,.52,.8);}
  }
  function queen(o){const b=o.b,m=material('queen',{});o.mats=[m];at('queen','bell',m,b);
    for(let i=0;i<15;i++){const a=i/15*TAU+Math.PI/2,s=part('queen','ice',m,Math.cos(a)*.5,3.2,Math.sin(a)*.42-.05,b);s.scale.setScalar(i===0?1.9:.75+(i%3)*.4);s.rotation.set(Math.sin(a)*.3,0,-Math.cos(a)*.38);}
    for(let i=0;i<9;i++){const a=i/9*TAU+Math.PI/2,p=new T.Group();p.position.set(Math.cos(a)*(i?.5:.1),2.52,Math.sin(a)*(i?.42:.1));b.add(p);const l=part('queen',['t1','t2','t4','t3','t2','t4','t2','t3','t4'][i],m,0,0,0,p);l.rotation.y=-a+Math.PI/2;o.tent.push(p);}
    o.eyes=[bump('queen','e1',m,.1,.023,3.03,.52,b),bump('queen','e2',m,.08,-.186,2.97,.51,b),bump('queen','e2',m,.08,.232,2.97,.51,b)];const h=halo('#5affe0',1.7,.5);h.position.set(0,2.6,0);b.add(h);}
  function crab(o){const b=o.b,m=material('crab',{});o.mats=[m];at('crab','body',m,b);at('crab','c1',m,b,0,-.02,-.08);[0,1].forEach(f=>{at('crab','c2',m,b,0,-.02,-.4,f);});
    [[0,2.05,-.08],[-.51,1.86,-.4],[.51,1.86,-.4]].forEach(([x,y,z],i)=>{const h=halo('#ff7a2a',i?.8:1.2,.7);h.position.set(x,y,z);b.add(h);});
    const L=new T.Group();L.position.set(-1.05,1.02,.62);b.add(L);part('crab','claw',m,0,0,0,L);const f=part('crab','fing',m,0,0,0,L);const O=ART.crab.fing.o,C=ART.crab.claw.o;f.position.set(O[0]-C[0],O[1]-C[1],0);L.rotation.y=.2;
    const R=new T.Group();R.position.set(.8,.85,.75);b.add(R);part('crab','clawS',m,0,0,0,R).scale.setScalar(1.2);o.tent.push(L,R);
    [[-.95,.9,.35],[.7,.82,.45]].forEach(([x,y,z],i)=>{const a=part('crab','leg',m,x*.75,y+.18,z-.1,b);a.scale.setScalar(.75);a.rotation.set(-1,0,i?.7:-.7);});
    for(let i=0;i<6;i++){const s=i<3?-1:1,p=new T.Group();p.position.set(s*1.08,1.1,(i%3-1)*.6-.15);b.add(p);const l=part('crab','leg',m,0,0,0,p,s<0);l.rotation.z=s*.38;l.rotation.y=-s*(i%3-1)*.6;l.scale.setScalar(1.18);o.legs.push(p);}}
  function eyeBoss(o){const b=o.b,m=material('eye',{});o.mats=[m];part('eye','smoke',m,0,1.9,-.1,b).scale.set(1.15,1,1.15);const l=part('eye','lens',m,0,1.9,.5,b);l.rotation.z=Math.PI/2;
    o.eyes=[bump('eye','iris',m,.35,0,1.9,.72,b,.5)];const eh=halo('#ff4fb0',1.9,.45);eh.position.set(0,1.9,1);b.add(eh);
    const SG=rectGeo(new T.BoxGeometry(.62,.46,.2),'eye','shelf'),rm=new T.MeshStandardMaterial({color:'#6f6462',roughness:.75}),pg=glowMat('#ffe3f4',{side:T.DoubleSide});o.rings=[];
    [[1.2,1.42,.16],[1.3,1.72,-.14]].forEach(([q,tx,tz],i)=>{const p=new T.Group();p.position.y=1.9+(i?-.8:.85);p.rotation.set(tx,tz,0);b.add(p);const t=new T.Group();p.add(t);for(let k=0;k<3;k++){const a=mk(new T.TorusGeometry(q,.045,5,16,1.6),rm,0,0,0,t);a.rotation.z=k*TAU/3;a.scale.z=2;}
      for(let k=0;k<6;k++){const a=k/6*TAU+.3,s=mk(SG,m,Math.cos(a)*q*.95,Math.sin(a)*q*.95,(k%2-.5)*.4,t);s.rotation.set(Math.PI/2+(k%3-1)*.25,a,(k%2-.5)*.5);s.scale.setScalar(.6+(k%3)*.18);}
      for(let k=0;k<7;k++){const a=k/7*TAU,s=mk(new T.PlaneGeometry(.11,.15),pg,Math.cos(a)*q*1.12,Math.sin(a)*q*1.12,Math.sin(k*2)*.35,t);s.rotation.set(k,k*2,0);s.castShadow=false;}o.rings.push(t);});
    for(let i=0;i<10;i++){const p=new T.Group(),a=i*2.4;p.position.set(Math.cos(a)*.35,1.9,Math.sin(a)*.3-.2);b.add(p);const s=halo('#2a2030',1.1+i%3*.35,.42);s.material.blending=T.NormalBlending;s.position.set(Math.cos(a)*.3,(i%5-2)*.42,Math.sin(a)*.2);p.add(s);o.tent.push(p);}}
  const BOSS={golem,queen,crab,eye:eyeBoss},BOSS2={golem,queen:queen2,crab:crab2,eye:eye2};
  /* 結局才會出現的小機器人阿特拉斯 */
  function robot(){const g=new T.Group(),m=material('eye',{});
    if(Style.toon||Style.toy){prep();const an=Style.toon;['bHead','bBody'].forEach(n=>at('eye',n,m,g));[0,1].forEach(f=>{at('eye','bArm',m,g,(f?-1:1)*.13,0,.02,f);at('eye','bLeg',m,g,0,0,0,f);});const h=halo('#7ac4ff',.45,.4);h.position.set(0,an?.84:.7,.4);g.add(h);
      if(!an){const gd=pm({color:'#d99a3a',roughness:.4});mk(new T.TorusGeometry(.1,.028,10,28),gd,0,1.13,0,g);mk(new T.CylinderGeometry(.02,.05,.1,10),gd,0,.98,0,g);}else ink(g);return g;}
    ['bHead','bBody'].forEach(n=>at('eye',n,m,g));[0,1].forEach(f=>{at('eye','bArm',m,g,f?-.03:.03,0,0,f);at('eye','bLeg',m,g,0,0,0,f);});const h=halo('#7ac4ff',.5,.7);h.position.set(0,1.0,.28);g.add(h);return g;}
  const drop=()=>{for(const k in mats){mats[k].dispose();delete mats[k];}for(const k in tex){tex[k].dispose();delete tex[k];}for(const k in geos){geos[k].dispose();delete geos[k];}};
  return{on,hero,monster,boss:(o,B)=>(Style.toon||Style.toy?BOSS2:BOSS)[B.shape](o,B),robot,drop};
})();
