// Engine sound and score. The engine follows simulated time, camera distance and air density; the score follows the phase of the flight.
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const BURN=[[0,137,1],[132,320,.5],[321.5,546,.3],[574,705,.2],[1738,2190,.2],[211739340,211745100,.16]];
const BANG=[[0,1.3],[132,.4],[142,.9],[211,.7],[321,.9],[553,.7],[574,.4],[1738,.5],[2550,.6],[211739340,.5],[227035082,.5],[228788841.2,.7],[228788846,.6],[228788873.7,.6],[228789741,.6],[228797711.2,.8]];
export class Sound{
  constructor(){this.on={fx:true,mu:true};this.vol=.7;this.buf={};this.cur=null;this.lastT=null}
  start(ctx=null){if(this.ctx)return;const C=this.ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();const g=v=>{const n=C.createGain();n.gain.value=v;return n},bq=(t,f,q=.7)=>{const n=C.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;return n};
    const lim=this.lim=C.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.25;this.master=g(this.vol);this.master.connect(lim);lim.connect(C.destination);
    this.fx=g(this.on.fx?1:0);this.mu=g(this.on.mu?1:0);this.duck=g(1);this.bfx=g(1);this.bmu=g(1);this.fx.connect(this.bfx);this.bfx.connect(this.master);this.mu.connect(this.bmu);this.bmu.connect(this.duck);this.voice=g(1.25);this.voice.connect(this.master);this.duck.connect(this.master);
    // through the air: rumble + crackle, dulled by distance. Through the structure: only the deepest part, all the way into vacuum
    this.air=g(0);this.lpf=bq('lowpass',8000);this.air.connect(this.lpf);this.lpf.connect(this.fx);this.rG=g(1);this.cG=g(.8);this.rG.connect(this.air);this.cG.connect(this.air);
    this.hull=g(0);const h1=bq('lowpass',150);this.hull.connect(h1);h1.connect(this.fx);this.wind=g(0);const w1=bq('bandpass',420,.5);this.wind.connect(w1);w1.connect(this.fx);
    this.ready=Promise.all(['rumble','crackle'].map(n=>this.load(n))).then(()=>{for(const[n,outs]of[['rumble',[this.rG,this.hull,this.wind]],['crackle',[this.cG]]]){if(!this.buf[n])continue;const s=this.loop(n);for(const o of outs)s.connect(o);s.start(C.currentTime,1+Math.random()*8)}});
    document.addEventListener('visibilitychange',()=>document.hidden?C.suspend&&C.suspend():C.resume())}
  async load(n){if(this.buf[n]!==undefined)return this.buf[n];this.buf[n]=null;try{const r=await fetch(`snd/${n}.mp3`);this.buf[n]=await this.ctx.decodeAudioData(await r.arrayBuffer())}catch(e){console.error(e)}return this.buf[n]}
  loop(n){const s=this.ctx.createBufferSource(),b=this.buf[n];s.buffer=b;s.loop=true;s.loopStart=1;s.loopEnd=1+LEN[n];return s}
  set(k,v){if(k==='vol')this.vol=v;else this.on[k]=v;if(!this.ctx)return;const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(this.vol,t,.05);this.fx.gain.setTargetAtTime(this.on.fx?1:0,t,.05);this.mu.gain.setTargetAtTime(this.on.mu?1:0,t,.25)}
  talk(on){if(!this.ctx)return;const t=this.ctx.currentTime;this.bfx.gain.setTargetAtTime(on?.42:1,t,.4);this.bmu.gain.setTargetAtTime(on?.5:1,t,.4)}
  bang(a){const C=this.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.frequency.setValueAtTime(78,t);o.frequency.exponentialRampToValueAtTime(27,t+.5);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55*a,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+1.1);o.connect(g);g.connect(this.fx);o.start(t);o.stop(t+1.2)}
  async score(n){if(n===this.cur||!this.ctx)return;this.cur=n;const old=this.play,C=this.ctx;const b=await this.load(n);if(this.cur!==n||!this.buf[n])return;const s=this.loop(n),g=C.createGain(),t=C.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+3);s.connect(g);g.connect(this.mu);s.start(t,1);this.play={s,g};if(old){old.g.gain.cancelScheduledValues(t);old.g.gain.setTargetAtTime(0,t,1.4);old.s.stop(t+8)}}
  // d: camera to rocket (m), h: altitude (km), near: the camera rides with the rocket
  update({t,play,d,h,near,phase,titan,q,g,end,rate}){if(!this.ctx)return;const C=this.ctx,n=C.currentTime,k=.09;const heard=t-Math.min(d/340,3),air=Math.exp(-Math.max(0,h)/9),lvl=x=>{let m=0;for(const[a,b,v]of BURN)if(x>=a&&x<b)m=Math.max(m,v*smooth(a-.01,a+.35,x)*(1-smooth(b-.5,b,x)));return m};
    const go=play&&near?1:0,A=lvl(heard)*air*go/(1+d/260),S=lvl(t)*go*(t<9?smooth(3,9,t):1);
    // Huygens: shaking during entry, then wind past the probe; Cassini: buffeting of the last two minutes
    let W=near&&t<60?.05*air:0,X=0;if(titan!==null&&play){X=Math.min(1,g/9)*.9;if(q>0)W=q>8870?.035:.10+.35*smooth(130,0,q)+.10*smooth(60,2,titan)}
    if(end>-91&&end<80&&go){X=Math.max(X,smooth(-91,-4,end)*(1-smooth(30,75,end)));W=Math.max(W,.3*X)}
    const s=(p,v,q=k)=>p.setTargetAtTime(v,n,q);s(this.air.gain,A*1.5);s(this.lpf.frequency,Math.max(300,9000/(1+d/420)));s(this.cG.gain,.8*air);s(this.hull.gain,Math.max(S,X)*.8);s(this.wind.gain,W,.4);s(this.duck.gain,1-.62*Math.min(1,Math.max(A*1.5,X*.7)),.6);
    if(go&&this.lastT!==null&&t>this.lastT&&t-this.lastT<400)for(const[x,a]of BANG)if(this.lastT<x&&t>=x&&(x<227035082||x>=228789741-1e3&&titan!==null||titan!==null||x===227035082))this.bang(a);this.lastT=t;this.score(phase)}
}
const LEN={rumble:12,crackle:12,launch:76.8,cruise:96,flyby:80};
