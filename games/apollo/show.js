// Live broadcast: two presenters talk over the flight and work the controls. The voice track is the clock; which flight is shown, and at what second, follows it.
const $=id=>document.getElementById(id),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),NAME={F:'若星',M:'子航'};
const hide=(e,b)=>e.toggleAttribute('hidden',!!b);
const img=u=>new Promise((r,x)=>{const i=new Image();i.onload=()=>r(i);i.onerror=x;i.src=u});
export class Show{
  constructor(sim){this.sim=sim;this.on=false;this.pos=0;this.buf={};this.lv={F:0,M:0};this.bl={F:2,M:3.4};this.po={F:0,M:0};this.nod={F:9,M:9};this.nx={F:2,M:3};this.off={};this.mf={F:{v:0,r:0,k:0},M:{v:0,r:0,k:0}};this.lat=0;this.clk=0;this.ct=-1;this.still=0;this.tw=[]}
  async load(){const g=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
    [this.D,this.A]=await Promise.all([g('data/show.json'),g('cast/anchors.json')]);
    const I=await Promise.all(['F','F_mouth','F_eyes','M','M_mouth','M_eyes'].map(n=>img(`cast/${n}.webp`)));this.I={F:I.slice(0,3),M:I.slice(3)};
    this.K=this.D.keys;this.N=[...new Set(this.K.map(k=>k[1]))];
    $('shch').innerHTML=this.D.ch.map((c,i)=>`<option value="${i}">${c[0]}</option>`).join('')}
  // [flight, seconds from liftoff] at a place in the broadcast; before a cut the last scene simply runs on
  time(p){const K=this.K;let i=0;while(i<K.length-1&&K[i+1][0]<=p)i++;const a=K[i],b=K[i+1];return[a[1],!b||b[3]||b[1]!==a[1]?a[2]+(p-a[0]):a[2]+(b[2]-a[2])*(p-a[0])/Math.max(.001,b[0]-a[0])]}
  rate(){const K=this.K,p=this.pos;let i=0;while(i<K.length-1&&K[i+1][0]<=p)i++;const a=K[i],b=K[i+1];return!b||b[3]||b[1]!==a[1]?1:(b[2]-a[2])/Math.max(.001,b[0]-a[0])}
  chapter(p=this.pos){let i=0;while(i<this.D.ch.length-1&&this.D.ch[i+1][1]<=p)i++;return i}
  async voice(i,n=0){const c=this.D.ch[i],C=this.sim.snd.ctx;if(!c||!C||this.buf[i]!==undefined)return;this.buf[i]=null;
    try{const r=await fetch('snd/'+c[3],{signal:AbortSignal.timeout?.(12000)});if(!r.ok)throw Error(c[3]);const b=await C.decodeAudioData(await r.arrayBuffer());this.buf[i]=b;for(const k in this.buf)if(Math.abs(k-i)>1&&this.buf[k]&&+k!==this.chapter())delete this.buf[k]}catch(x){console.error(x);if(n<1){delete this.buf[i];return this.voice(i,n+1)}this.buf[i]=0}}
  start(i=0){const s=this.sim;this.on=true;document.body.classList.add('live');s.snd.talk(true);this.jump(i);s.size()}
  jump(i){this.halt();this.tw=[];this.pend=null;this.pos=this.D.ch[i][1];this.ai=this.D.acts.findIndex(a=>a[0]>=this.pos-.01);if(this.ai<0)this.ai=this.D.acts.length;this.voice(i);
    this.sim.snap();this.sim.setPlay(true)}
  halt(){if(this.src){try{this.src.stop()}catch(e){}this.src=null}}
  stop(msg){if(!this.on)return;this.halt();this.on=false;document.body.classList.remove('live');hide($('hand'),1);$('set').open=false;this.sim.snd.talk(false);this.sim.size();if(msg)this.sim.say(msg)}
  // returns simulated time
  tick(dt,play){const C=this.sim.snd.ctx,ci=this.chapter(),c=this.D.ch[ci];this.clk+=dt;
    if(!play)this.halt();
    else if(this.buf[ci]){if(!this.src||this.sc!==ci){this.halt();const s=this.src=C.createBufferSource();s.buffer=this.buf[ci];s.connect(this.sim.snd.voice);const o=cl(this.pos-c[1],0,c[2]);s.start(0,o);this.sc=ci;this.t0=C.currentTime-o}
      this.pos=Math.max(this.pos,Math.min(c[1]+c[2],c[1]+C.currentTime-this.t0));if(this.pos>c[1]+c[2]-20)this.voice(ci+1);
      // the sound clock stood still (device changed or was taken away): wake it, and carry on without it if it stays silent
      if(C.currentTime===this.ct){if((this.still+=dt)>1){C.resume?.();if(this.still>3){this.halt();this.buf[ci]=0;this.still=0}}}else{this.ct=C.currentTime;this.still=0}if(this.pos>=c[1]+c[2]-.004){if(ci<this.D.ch.length-1)this.pos=this.D.ch[ci+1][1]+.0005;else this.end=1}}
    else if(this.buf[ci]===0||!C)this.pos+=dt; // no audio: carry on with subtitles
    if(this.pos>=this.D.dur-.01||this.end){this.end=0;this.sim.setPlay(false);this.stop();return this.time(this.D.dur)[1]}
    this.lat=C&&this.src?Math.min(.4,C.outputLatency||C.baseLatency||0):0; // what is heard now left the clock a moment ago
    const T=this.time(this.pos);this.sim.use(T[0]);if(play)this.acts();this.move(dt,play);this.face(dt,play);return T[1]}
  el(a){return a[1]==='view'?document.querySelector(`#views [data-v=${a[2]}]`):a[1]==='point'?$(a[2]):null}
  acts(){const L=this.D.acts,p=this.pos;const n=L.slice(this.ai).find(a=>a[1]==='point'||a[1]==='view'&&a[2]!==this.sim.S.view);
    if(n&&n[0]-p<.75&&this.pend!==n){this.pend=n;const e=this.el(n);if(e){const r=e.getBoundingClientRect(),h=$('hand');hide(h,!r.width);h.classList.remove('tap');h.style.transform=`translate(${r.left+r.width/2}px,${r.top+r.height*.6}px)`}}
    while(this.ai<L.length&&L[this.ai][0]<=p)this.act(L[this.ai++]);
    if(this.hide&&this.clk>this.hide){this.hide=0;hide($('hand'),1);$('set').open=false}}
  act(a){const s=this.sim,[,k,v]=a;
    if(k==='cam'){const[,,w,yaw,pitch,z,d]=a,o=s.ORB[w];this.tw=this.tw.filter(x=>x.o!==o);if(w==='tower'){o.yaw=o.pitch=0;o.fov=z||null}else if(d)this.tw.push({o,a:[o.yaw,o.pitch,o.z],b:[yaw,pitch,z],t:0,d});else{o.yaw=yaw;o.pitch=pitch;o.z=z;s.snap()}return}
    if(k==='orb'){const[,,w,z,rate,pit,yaw]=a,o=s.ORB[w];this.tw=[];this.spin=rate?{o,rate}:null;
      if(w==='follow'){o.sy=yaw==null?1:0;o.z=z||null;o.yaw=yaw??2.25;o.pitch=.1;this.pit=pit}else if(w==='earth'){o.yaw=yaw??.5;o.pitch=pit??.55;o.z=z||null}else{o.yaw=yaw||0;o.pitch=(pit||0)+(w==='board'&&innerWidth<=600&&s.flight()===8?.14:0);o.fov=z||null}s.snap();return}
    if(k==='tgt'){if(s.S.tgt!==v){s.S.tgt=v;s.snap()}return}
    if(k==='view'){if(s.S.view===v)return;s.setView(v,1)}$('hand').classList.add('tap');this.hide=this.clk+1.1}
  move(dt,play){if(!play)return;if(this.pit!=null&&!this.sim.ORB.follow.sy){this.sim.ORB.follow.pitch=this.pit;this.pit=null}if(this.spin)this.spin.o.yaw+=this.spin.rate*dt;for(const w of this.tw){w.t=Math.min(w.d,w.t+dt);const u=w.t/w.d,e=u*u*(3-2*u);w.o.yaw=w.a[0]+(w.b[0]-w.a[0])*e;w.o.pitch=w.a[1]+(w.b[1]-w.a[1])*e;if(w.b[2]&&w.a[2])w.o.z=Math.exp(Math.log(w.a[2])+(Math.log(w.b[2])-Math.log(w.a[2]))*e)}this.tw=this.tw.filter(w=>w.t<w.d)}
  // The presenters: sprites with mouth, blink and head-turn frames, driven by each voice's own loudness
  face(dt,play){const c=$('stage'),r=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
    const g=c.getContext('2d'),D=this.D,p=this.pos;let l=null;for(const x of D.lines){if(x[0]>p+.05)break;l=x}
    const ci=this.chapter();if(l&&this.cur!==l){this.cur=l;$('sub').innerHTML=`<b class="${l[2]}">${NAME[l[2]]}</b>`;const q=document.createElement('span');q.textContent=l[3];$('sub').append(q)}if($('shch').value!=ci)$('shch').value=ci;
    g.setTransform(r,0,0,r,0,0);const G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'#5a3526');G.addColorStop(1,'#231712');g.fillStyle=G;g.fillRect(0,0,w,h);g.fillStyle='#ffffff0d';for(let i=0;i<5;i++)g.fillRect(w*(.04+i*.2),0,w*.11,h);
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
    const d=h-46*s;g.fillStyle='#150f0c';g.fillRect(0,d,w,h-d);g.fillStyle='#e8cfa0';g.fillRect(0,d,w,Math.max(1,3*s));
    this.dbg=[l&&l[2],+this.lv.F.toFixed(2),+this.lv.M.toFixed(2)]}
}
