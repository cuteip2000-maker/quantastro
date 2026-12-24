// Live broadcast: two presenters talk over the flight and work the controls. The voice track is the clock; simulated time follows it.
const $=id=>document.getElementById(id),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),NAME={F:'若星',M:'子航'};
const hide=(e,b)=>e.toggleAttribute('hidden',!!b);
const img=u=>new Promise((r,x)=>{const i=new Image();i.onload=()=>r(i);i.onerror=x;i.src=u});
export class Show{
  constructor(sim){this.sim=sim;this.on=false;this.pos=0;this.buf={};this.lv={F:0,M:0};this.bl={F:2,M:3.4};this.po={F:0,M:0};this.nod={F:9,M:9};this.nx={F:2,M:3};this.off={};this.mf={F:{v:0,r:0,k:0},M:{v:0,r:0,k:0}};this.lat=0;this.clk=0;this.tw=[]}
  async load(){const g=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
    [this.D,this.A]=await Promise.all([g('data/show.json'),g('cast/anchors.json')]);
    const I=await Promise.all(['F','F_mouth','F_eyes','M','M_mouth','M_eyes'].map(n=>img(`cast/${n}.webp`)));this.I={F:I.slice(0,3),M:I.slice(3)};
    const{EV,at}=this.sim,ref={J:at.CA.jupiter,S:at.CA.saturn,U:at.CA.uranus,N:at.CA.neptune,end:at.end};for(const e of EV)if(e.chip)ref['@'+e.chip]=e.t;
    this.K=this.D.keys.map(k=>[k[0],(ref[k[1]]||0)+k[2],k[3]]);
    $('shch').innerHTML=this.D.ch.map((c,i)=>`<option value="${i}">${c[0]}</option>`).join('')}
  time(p){const K=this.K;let i=0;while(i<K.length-1&&K[i+1][0]<=p)i++;const a=K[i],b=K[i+1];if(!b)return a[1];if(!b[2])return a[1]+(b[1]-a[1])*(p-a[0])/(b[0]-a[0]);
    const z=K[i-1];return a[2]||!z?a[1]:a[1]+(a[1]-z[1])/(a[0]-z[0])*(p-a[0])}
  chapter(p=this.pos){let i=0;while(i<this.D.ch.length-1&&this.D.ch[i+1][1]<=p)i++;return i}
  async voice(i){const c=this.D.ch[i],C=this.sim.snd.ctx;if(!c||!C||this.buf[i]!==undefined)return;this.buf[i]=null;
    try{const b=await C.decodeAudioData(await(await fetch('snd/'+c[3])).arrayBuffer());this.buf[i]=b;for(const k in this.buf)if(Math.abs(k-i)>1&&this.buf[k]&&+k!==this.chapter())delete this.buf[k]}catch(x){console.error(x);this.buf[i]=0}}
  start(i=0){const s=this.sim;this.on=true;document.body.classList.add('live');s.snd.talk(true);this.jump(i);s.size()}
  jump(i){this.halt();this.tw=[];this.pend=null;this.pos=this.D.ch[i][1];this.ai=this.D.acts.findIndex(a=>a[0]>=this.pos-.01);if(this.ai<0)this.ai=this.D.acts.length;this.voice(i);
    const s=this.sim;s.ORB.follow.z=s.ORB.planet.z=s.ORB.over.z=null;s.ORB.over.yaw=-.4;s.ORB.over.pitch=1.02;s.ORB.probe.fov=null;s.tgt('auto');s.setView('follow');if($('con').checked)$('con').checked=false;s.setRange('auto');
    for(const k of this.D.acts.slice(0,this.ai)){if(k[1]==='view')s.setView(k[2]);if(k[1]==='tgt')s.tgt(k[2]);if(k[1]==='chip'){const e=s.EV.find(e=>e.chip===k[2]);s.tgt(e.tgt||'auto');if(e.view)s.setView(e.view)}}if(i===0){s.ORB.follow.yaw=1.25;s.ORB.follow.pitch=.12}
    s.S.t=this.time(this.pos);s.snap();s.setPlay(true)}
  halt(){if(this.src){try{this.src.stop()}catch(e){}this.src=null}}
  stop(msg){if(!this.on)return;this.halt();this.on=false;this.sim.spin();document.body.classList.remove('live');hide($('hand'),1);$('set').open=false;this.sim.snd.talk(false);this.sim.setRange('auto');this.sim.size();if(msg)this.sim.say(msg)}
  // returns simulated time
  tick(dt,play){const C=this.sim.snd.ctx,ci=this.chapter(),c=this.D.ch[ci];this.clk+=dt;
    if(!play)this.halt();
    else if(this.buf[ci]){if(!this.src||this.sc!==ci){this.halt();const s=this.src=C.createBufferSource();s.buffer=this.buf[ci];s.connect(this.sim.snd.voice);const o=cl(this.pos-c[1],0,c[2]);s.start(0,o);this.sc=ci;this.t0=C.currentTime-o}
      this.pos=Math.max(this.pos,Math.min(c[1]+c[2],c[1]+C.currentTime-this.t0));if(this.pos>c[1]+c[2]-12)this.voice(ci+1);if(this.pos>=c[1]+c[2]-.004){if(ci<this.D.ch.length-1)this.pos=this.D.ch[ci+1][1]+.0005;else this.end=1}}
    else if(this.buf[ci]===0||!C)this.pos+=dt; // no audio: carry on with subtitles
    if(this.pos>=this.D.dur-.01||this.end){this.end=0;this.sim.setPlay(false);this.stop();return this.time(this.D.dur)}
    this.lat=C&&this.src?Math.min(.4,C.outputLatency||C.baseLatency||0):0; // what is heard now left the clock a moment ago
    if(play)this.acts();this.move(dt,play);this.face(dt,play);const T=this.time(this.pos),z=(this.D.spin||[]).find(z=>this.pos>=z[1]&&this.pos<z[2]);this.sim.spin(z&&z[0],z&&z[3]+z[4]*(this.pos-z[1]));return T}
  el(a){return a[1]==='view'?document.querySelector(`#views [data-v=${a[2]}]`):a[1]==='chip'?[...document.querySelectorAll('#jump button')].find(b=>b.textContent===a[2]):a[1]==='range'?$('r-'+a[2]):a[1]==='con'?$('con'):null}
  acts(){const L=this.D.acts,p=this.pos;const n=L.slice(this.ai).find(a=>!['cam','tgt','fov'].includes(a[1]));
    if(n&&n[0]-p<.75&&this.pend!==n){this.pend=n;const e=this.el(n);if(n[1]==='con')$('set').open=true;if(e){if(n[1]==='chip'){const j=$('jump');j.scrollLeft=e.offsetLeft-j.offsetLeft-j.clientWidth/2+e.offsetWidth/2}const r=e.getBoundingClientRect(),h=$('hand');hide(h,!r.width);h.classList.remove('tap');h.style.transform=`translate(${r.left+r.width/2}px,${r.top+r.height*.6}px)`}}
    while(this.ai<L.length&&L[this.ai][0]<=p)this.act(L[this.ai++]);
    if(this.hide&&this.clk>this.hide){this.hide=0;hide($('hand'),1);$('set').open=false}}
  act(a){const s=this.sim,[,k,v]=a;if(k==='cam'){const[,,w,yaw,pitch,z,d]=a,o=s.ORB[w];this.tw=this.tw.filter(x=>x.o!==o);if(d)this.tw.push({o,a:[o.yaw,o.pitch,o.z||o.now],b:[yaw,pitch,z],t:0,d});else{o.yaw=yaw;o.pitch=pitch;o.z=z}return}
    if(k==='tgt')return s.tgt(v);if(k==='fov'){s.ORB.probe.fov=v;return}$('hand').classList.add('tap');this.hide=this.clk+1.1;
    if(k==='view')s.setView(v);else if(k==='range')s.setRange(v);else if(k==='con')$('con').checked=!!v;else if(k==='chip'){const e=s.EV.find(e=>e.chip===v);s.ORB.follow.z=s.ORB.planet.z=null;s.ORB.probe.fov=e.lfov||e.fov||null;s.tgt(e.tgt||'auto');if(e.view)s.setView(e.view);s.snap()}}
  move(dt,play){if(!play)return;for(const w of this.tw){w.t=Math.min(w.d,w.t+dt);const u=w.t/w.d,e=u*u*(3-2*u);w.o.yaw=w.a[0]+(w.b[0]-w.a[0])*e;w.o.pitch=w.a[1]+(w.b[1]-w.a[1])*e;if(w.b[2]&&w.a[2])w.o.z=Math.exp(Math.log(w.a[2])+(Math.log(w.b[2])-Math.log(w.a[2]))*e)}this.tw=this.tw.filter(w=>w.t<w.d)}
  // The presenters: sprites with mouth, blink and head-turn frames, driven by each voice's own loudness
  face(dt,play){const c=$('stage'),r=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
    const g=c.getContext('2d'),D=this.D,p=this.pos;let l=null;for(const x of D.lines){if(x[0]>p+.05)break;l=x}
    const ci=this.chapter();if(l&&this.cur!==l){this.cur=l;$('sub').innerHTML=`<b class="${l[2]}">${NAME[l[2]]}</b>`;const q=document.createElement('span');q.textContent=l[3];$('sub').append(q)}if($('shch').value!=ci)$('shch').value=ci;
    g.setTransform(r,0,0,r,0,0);const G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'#1d4650');G.addColorStop(1,'#0e2329');g.fillStyle=G;g.fillRect(0,0,w,h);g.fillStyle='#ffffff0d';for(let i=0;i<5;i++)g.fillRect(w*(.04+i*.2),0,w*.11,h);
    const s=Math.min(h/560,w/1120),still=matchMedia('(prefers-reduced-motion:reduce)').matches,bg=D.bg.find(b=>p>=b[0]-.15&&p<b[1]+.25),fun=l&&l[5]&&p<l[1]+.5;
    for(const n of ['F','M']){const A=this.A[n],[b,mo,ey]=this.I[n],me=l&&l[2]===n&&p<l[1]+.15,v=play?parseInt(D.env[n][Math.floor((p+.03)*25)]||'0',36)/35:0;
      this.lv[n]+=(v-this.lv[n])*(1-Math.exp(-dt*(v>this.lv[n]?34:22)));const L=this.lv[n];
      // who to look at: the partner when talking to each other or reacting, the audience otherwise
      const other=bg&&bg[2]!==n&&me,look=l&&(l[4]?(!me||(p-l[0])%5<3.6):me?other:(p-l[0])%6<3.4)||(bg&&bg[2]===n)?1:0,was=Math.round(this.po[n]*2);
      this.po[n]+=cl(look-this.po[n],-dt*6,dt*6);const P=Math.round(this.po[n]*2);if(P!==was&&P===1&&this.bl[n]>.3)this.bl[n]=.16;
      if(this.bl[n]>.16&&this.bl[n]-dt<=.16&&L>.4);else this.bl[n]-=dt;let y=0;if(this.bl[n]<.16)y=this.bl[n]<.05||this.bl[n]>.11?1:2;if(this.bl[n]<0)this.bl[n]=2.2+Math.random()*3.2;if(fun&&!y)y=1;
      // small nods while listening, or on a reaction
      this.nod[n]+=dt;if(!me&&play&&(this.nx[n]-=dt)<0){this.nod[n]=0;this.nx[n]=1.8+Math.random()*2.6}if(bg&&bg[2]===n&&this.bgd!==bg){this.bgd=bg;this.nod[n]=0}
      const k=this.nod[n],nd=still?0:(k<.7?Math.sin(k/.7*Math.PI*2-Math.PI/2)*.5+.5:0)*7+L*3+(fun?Math.abs(Math.sin(this.clk*9))*3:0),q=this.clk*(n==='F'?1:1.13)+(n==='F'?0:2);
      const o=this.off[n]||(this.off[n]=Object.assign(document.createElement('canvas'),{width:A.w,height:A.h})),t=o.getContext('2d'),m=A.m,mw=m[2]-m[0],mh=m[3]-m[1];
      t.clearRect(0,0,A.w,A.h);t.drawImage(b,P*A.w,0,A.w,A.h,0,0,A.w,A.h);// lips: targets come from the exact times of each sound; opening and rounding move continuously between frames
      const q0=p-this.lat+.035,z=play?D.vis[n][Math.floor(q0*50)]||'a':'a',u=this.mf[n],R=z==='u'||z==='o',ease=1-Math.exp(-dt/.022);
      u.r+=((R?1:0)-u.r)*ease;if(R)u.k+=((z==='o'?1:0)-u.k)*ease;else u.v+=((z.charCodeAt(0)-97)/2.6-u.v)*ease;if(R&&u.r>.9)u.v+=(1.5-u.v)*ease;
      const fr=(i,al)=>{if(al<.02)return;t.globalAlpha=Math.min(1,al);if(i)t.drawImage(mo,i*mw,P*mh,mw,mh,m[0],m[1],mw,mh);else t.drawImage(b,P*A.w+m[0],m[1],mw,mh,m[0],m[1],mw,mh);t.globalAlpha=1};
      const v0=cl(u.v,0,5),lo=Math.floor(v0);if(lo)fr(lo,1);fr(Math.min(5,lo+1),v0-lo);if(u.r>.02){fr(6,u.r);fr(7,u.r*u.k)}
      if(y){const u=A.e,uw=u[2]-u[0],uh=u[3]-u[1];t.clearRect(u[0],u[1],uw,uh);t.drawImage(ey,(y-1)*uw,P*uh,uw,uh,u[0],u[1],uw,uh)}
      g.save();g.translate(w/2+(n==='F'?-1:1)*287*s,h);if(!still)g.rotate(Math.sin(q*.9)*.005+this.po[n]*A.turn*.018+(me?Math.sin(q*2.3)*.006:0));g.scale(s,s);g.translate(-A.w/2,-A.h+4);
      const tilt=still?0:(Math.sin(q*1.1)*2+this.po[n]*A.turn*5+(me?Math.sin(q*2.7)*2.5:0)),top=A.neck-30,bot=A.neck+80;
      const H=4,cut=Math.ceil(bot/H)*H;for(let Y=0;Y<cut;Y+=H){const z=cl((bot-Y)/(bot-top),0,1),e=z*z*(3-2*z);g.drawImage(o,0,Y,A.w,H+1,tilt*e,Y+nd*e,A.w,H+1.6)}
      g.drawImage(o,0,cut,A.w,A.h-cut,0,cut,A.w,A.h-cut);g.restore()}
    const d=h-46*s;g.fillStyle='#0a171b';g.fillRect(0,d,w,h-d);g.fillStyle='#e8cfa0';g.fillRect(0,d,w,Math.max(1,3*s));
    this.dbg=[l&&l[2],+this.lv.F.toFixed(2),+this.lv.M.toFixed(2)]}
}
