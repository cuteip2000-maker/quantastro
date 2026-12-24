/* 遊戲主程式：操作、戰鬥、怪物、問答、介面 */
const $=s=>document.querySelector(s),el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const ov=$('#ov'),ox=ov.getContext('2d'),mini=$('#mini').getContext('2d');
let S=null;                       // 目前的存檔
let play=false,modal=null,talkQ=null,now=0,yaw=0,pitch=.42,cdist=8.6,shake=0;
const me={x:0,y:0,z:0,vx:0,vz:0,vy:0,ry:0,hp:100,mhp:100,en:100,hero:null,ground:true,cd:{},inv:0,dash:0,shield:0,dead:0,combat:-99,atkN:0,a:[0,0,0],hl:[0,0,0,0],e:[0,0]};
const mons=new Map(),peers=new Map(),chests=[],shots=[],nums=[],keys={};
/* 背景音樂：每種畫面風格一首，換風格時淡出淡入；問答和對話時自動變小聲。
   檔案頭尾各多錄了半秒的循環內容，所以從 .25 秒處循環不會有接縫 */
const music=(()=>{let ac=null,cur=null,want='',lv=1,on=true,bad='',badT=0,no=0;const PAD=.5,AT=.25,VOL=.3,L={};
  for(const n of['sessionStorage','localStorage'])try{const v=self[n].getItem('star-core-music');if(v){on=v!=='0';break;}}catch(e){}
  const fade=(g,v,t)=>{const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(v,n,t/3);};
  const drop=()=>{if(!cur)return;const c=cur;cur=null;fade(c.g,0,.8);c.s.stop(ac.currentTime+1.2);};
  async function sync(){if(!ac)return;const[f,len]=Style.music,u=on&&sfx.on?f:'';if(u===want||(u&&u===bad&&Date.now()-badT<15000))return;want=u;drop();const my=++no;if(!u)return;
    try{const b=L[u]||await fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});L[u]=b;if(my!==no)return;const d=await ac.decodeAudioData(b.slice(0));if(my!==no)return; // 下載途中又換了風格或關掉
      const s=ac.createBufferSource(),g=ac.createGain();s.buffer=d;s.loop=true;s.loopStart=AT;s.loopEnd=AT+len;g.gain.value=0;s.connect(g);g.connect(ac.destination);s.start(0,AT);cur={s,g};fade(g,VOL*lv,1.5);}
    catch(e){bad=u;badT=Date.now();if(my===no)want='';}} // 下載失敗就安靜地玩，下次操作再試
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume();}); // 切到別的分頁就停
  return{start(a){ac=a;sync();},sync,get on(){return on;},get playing(){return cur&&want;},duck(d){const v=d?.45:1;if(v===lv)return;lv=v;if(cur)fade(cur.g,VOL*lv,.5);},
    toggle(){on=!on;for(const n of['localStorage','sessionStorage'])try{self[n].setItem('star-core-music',on?'1':'0');}catch(e){}sync();}};})();
const sfx=(()=>{let ac=null,out,on=true;try{on=localStorage.getItem('star-core-mute')!=='1';}catch(e){}
  function start(){if(ac){if(ac.state==='suspended')ac.resume();music.sync();return;}try{ac=new(self.AudioContext||self.webkitAudioContext)();}catch(e){return;}out=ac.createGain();out.gain.value=on?.5:0;out.connect(ac.destination);
    music.start(ac);}
  const tone=(f0,f1,d,type='square',v=.12,dl=0)=>{if(!ac||!on)return;const t=ac.currentTime+dl,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d);};
  const noise=(d,v=.2,fq=900)=>{if(!ac||!on)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=fq;g.gain.value=v;s.buffer=b;s.connect(f);f.connect(g);g.connect(out);s.start();};
  const P={swing:()=>noise(.12,.12,2400),shoot:()=>tone(880,240,.12,'square',.05),orb:()=>tone(300,120,.25,'sine',.16),hit:()=>{noise(.08,.16,1600);tone(220,90,.08,'square',.06);},hurt:()=>tone(180,60,.22,'sawtooth',.12),die:()=>{tone(420,60,.3,'triangle',.16);noise(.2,.1,700);},jump:()=>tone(260,520,.14,'sine',.12),dash:()=>noise(.2,.16,1400),boom:()=>{noise(.5,.35,420);tone(90,30,.5,'sine',.3);},ok:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.22,'triangle',.16,i*.09)),no:()=>[330,262].forEach((f,i)=>tone(f,f,.25,'triangle',.14,i*.14)),save:()=>[392,587,784].forEach((f,i)=>tone(f,f,.3,'sine',.16,i*.1)),lv:()=>[392,523,659,784,1047].forEach((f,i)=>tone(f,f,.3,'square',.06,i*.07)),ui:()=>tone(660,660,.05,'sine',.08)};
  return{start,play:n=>P[n]&&P[n](),get on(){return on;},toggle(){on=!on;if(out)out.gain.value=on?.5:0;music.sync();try{localStorage.setItem('star-core-mute',on?'0':'1');}catch(e){}}};})();

/* ---------- 數值 ---------- */
const chip=k=>{const c=S.eq.c;return c&&c.k===k?c.v:0;};
function stats(){const c=CLASSES[S.cls],L=S.lv-1,w=S.eq.w,a=S.eq.a;return{mhp:Math.round((100+18*L)*c.hp+(a?a.hp:0)),atk:((10+2.5*L)+(w?w.atk:3))*c.atk,def:2*L+(a?a.def:0),spd:(S.cls==='gun'?7.6:7)*(1+chip('speed')/100)};}
const quest=z=>S.q[z]||{k:0,s:0,b:0};
const need=z=>NEED[z]||{kills:1e9,shards:1e9};
const ready=z=>{const q=quest(z),n=need(z);return q.k>=n.kills&&q.s>=n.shards;};
const unlocked=z=>z==='hub'||z==='mars'||(z==='europa'&&quest('mars').b>0)||(z==='io'&&quest('europa').b>0)||(z==='hole'&&['mars','europa','io'].every(k=>quest(k).b>0));
function toast(t,big){const d=el('div',big?'big':'',t);$('#toast').append(d);while($('#toast').children.length>4)$('#toast').firstChild.remove();setTimeout(()=>d.remove(),big?3200:2600);}
function gainXp(n){const mates=Math.min(3,peers.size);n=Math.round(n*(1+mates*.1));if(S.lv>=MAXLV)return;S.xp+=n;let up=false;while(S.lv<MAXLV&&S.xp>=xpNeed(S.lv)){S.xp-=xpNeed(S.lv);S.lv++;up=true;}
  if(up){const s=stats();me.mhp=s.mhp;me.hp=s.mhp;toast('升到 '+S.lv+' 級！',true);sfx.play('lv');pillar(me.x,me.y,me.z,'#ffd15a',1.4,1);burst(me.x,me.y+1,me.z,'#ffd15a',26,6);Save.touch();}hud();}
function addItem(it){if(S.inv.length>=24){let i=0;S.inv.forEach((v,k)=>{if(itemPow(v)*(1+v.r)<itemPow(S.inv[i])*(1+S.inv[i].r))i=k;});const o=S.inv.splice(i,1)[0];gainXp(5+o.l*2);toast('背包滿了，已分解「'+o.n+'」');}S.inv.push(it);}

/* ---------- 連線廣播 ---------- */
let sendT=0,hostT=0,amHost=true,led={},base={},dead=[];
const r1=v=>Math.round(v*10)/10;
function sayHello(){Net.send({n:S.nick,c:S.cls,g:S.color,l:S.lv});}
function broadcast(dt){sendT-=dt;hostT-=dt;if(sendT>0)return;sendT=.09;
  const p={n:S.nick,c:S.cls,g:S.color,l:S.lv,x:r1(me.x),y:r1(me.y),w:Math.round(me.ry*100)/100,s:r1(hyp(me.vx,me.vz)),j:me.ground?0:1,b:[Math.round(me.hp),me.mhp],a:me.a,hl:me.hl,e:me.e,v:document.hidden?0:1,m:modal||talkQ?1:0,q:ready(W.id)?1:0,sh:me.shield>now?1:0,k:Math.round(me.z*10)/10};
  p.h=amHost?null:led;if(amHost&&hostT<=0){hostT=.12;p.o=[...mons.values()].map(m=>[m.id,m.seed,m.lv,m.boss?1:0,Math.round(m.x*10),Math.round(m.z*10),Math.round(m.ry*100),Math.round(m.hp),m.mhp,m.k,m.at,Math.round(m.tx*10),Math.round(m.tz*10)]);dead=dead.filter(d=>now-d[1]<4);p.d=dead.map(d=>d[0]);}
  if(!amHost){p.o=null;p.d=null;}
  Net.send(p);}
function readPeers(){
  const list=Net.peers().slice(0,40),ids=new Set();
  for(const{id,p}of list){ids.add(id);let o=peers.get(id);const cls=has(CLASSES,p.c)?p.c:'blade',color=COLORS.includes(p.g)?p.g:COLORS[0];
    if(!o){o={id,x:num(p.x,-120,120),y:num(p.y,-20,80),z:num(p.k,-120,120),ry:0,hero:makeHero(cls,color),a:null,hl:null,e:null,say:''};scene.add(o.hero.g);peers.set(id,o);if(play)toast((cleanNick(p.n)||'旅人')+' 來到這裡');}
    o.name=cleanNick(p.n)||'旅人';o.cls=cls;o.color=color;o.lv=num(p.l,1,MAXLV,1)|0;o.nx=num(p.x,-120,120);o.ny=num(p.y,-20,80);o.nz=num(p.k,-120,120);o.nr=num(p.w,-99,99);o.sp=num(p.s,0,30);o.air=!!p.j;o.vis=p.v!==0;o.busy=!!p.m;o.q=!!p.q;o.sh=!!p.sh;o.p=p;
    const b=Array.isArray(p.b)?p.b:[1,1];o.hp=num(b[0],0,9999);o.mhp=num(b[1],1,9999,1);
    if(Array.isArray(p.a)){const n=num(p.a[0],0,1e9);if(o.a!==null&&n!==o.a){o.hero.atk=.3;o.hero.atkN=n;atkFx(o,num(p.a[1],0,2)|0,num(p.a[2],-99,99));}o.a=n;}
    if(Array.isArray(p.hl)){const n=num(p.hl[0],0,1e9);if(o.hl!==null&&n!==o.hl&&hyp(num(p.hl[2],-120,120)-me.x,num(p.hl[3],-120,120)-me.z)<9&&!me.dead){heal(num(p.hl[1],0,400));toast(o.name+' 治療了你');}o.hl=n;}
    if(Array.isArray(p.e)){const n=num(p.e[0],0,1e9);if(o.e!==null&&n!==o.e){o.say=SAY[num(p.e[1],0,SAY.length-1)|0];o.sayT=now+4;}o.e=n;}}
  for(const[id,o]of peers)if(!ids.has(id)){disposeObj(o.hero.g);peers.delete(id);delete base[id];}
  // 誰負責控制怪物：正在看畫面的人裡面，代號最小的那一位
  const my=Net.myId();let h=document.hidden?null:my,hp=null;for(const o of peers.values())if(o.vis&&(h===null||o.id<h)){h=o.id;hp=o;}
  const was=amHost;amHost=!hp;
  if(amHost&&!was){led={};for(const o of peers.values())base[o.id]={...(o.p.h||{})};for(const m of mons.values())m.cd=1;}
  if(!amHost)readMons(hp.p);
}
function readMons(p){if(!Array.isArray(p.o))return;const ids=new Set(),d=new Set(Array.isArray(p.d)?p.d.slice(0,40):[]);
  for(const a of p.o.slice(0,26)){if(!Array.isArray(a)||typeof a[0]!=='string'||!/^[mbt][a-z0-9]{1,11}$/.test(a[0]))continue;const id=a[0];ids.add(id);let m=mons.get(id);const x=num(a[4],-1200,1200)/10,z=num(a[5],-1200,1200)/10;
    if(d.has(id))continue;
    if(!m){m=addMon(id,num(a[1],1,1e9,1)|0,num(a[2],1,30,1)|0,!!a[3],x,z,num(a[8],1,1e6,1));m.k=num(a[9],0,1e9);}
    m.nx=x;m.nz=z;m.nr=num(a[6],-9999,9999)/100;m.mhp=num(a[8],1,1e6,1);const hp=num(a[7],0,1e6);if(hp<m.hp||now-(m.hitT||-9)>.7)m.hp=hp;
    const k=num(a[9],0,1e9);if(k!==m.k){m.k=k;windup(m,num(a[10],1,6)|0,num(a[11],-1200,1200)/10,num(a[12],-1200,1200)/10);}}
  for(const m of[...mons.values()])if(!ids.has(m.id)||d.has(m.id)){delete led[m.id];if(d.has(m.id))kill(m);else rmMon(m);}
}

/* ---------- 怪物 ---------- */
function addMon(id,seed,lv,boss,x,z,mhp){const sp=monSpec(seed,lv,W.id,boss,1),o=makeMonster(seed,W.id,sp),m={id,seed,lv,boss,sp,o,x,z,y:heightAt(x,z),ry:Math.random()*6,hp:mhp||sp.hp,mhp:mhp||sp.hp,k:0,at:1,tx:x,tz:z,nx:x,nz:z,nr:0,cd:1+Math.random(),v:0,rad:(boss?.95:.75)*sp.sc,born:now,wx:x,wz:z};
  scene.add(o.g);o.g.position.set(x,m.y,z);mons.set(id,m);burst(x,m.y+1,z,'#2a1d45',18,4,.3,1);if(boss)$('#boss').hidden=false;return m;}
function rmMon(m){disposeObj(m.o.g);mons.delete(m.id);if(m.dec)m.dec.forEach(d=>FX.list.forEach(f=>{if(f.m===d)f.dead=true;}));if(m.boss)$('#boss').hidden=true;}
/* 打敗首領：附近的隊友一起歡呼，移動就會停下來 */
function cheer(){const w=W.id;setTimeout(()=>{if(!play||W.id!==w)return;if(!me.dead)Mo.play(me.hero,'win');for(const o of peers.values())if(o.hp>0)Mo.play(o.hero,'win');},700);}
function kill(m){if(!mons.has(m.id))return;const y=m.y+m.sp.sc;burst(m.x,y,m.z,m.o.c,m.boss?90:22,m.boss?13:6,m.boss?.4:.2,3);ring(m.x,m.y,m.z,m.o.c,m.boss?14:3,.6);sfx.play(m.boss?'boom':'die');if(m.boss)shake=1;
  const mine=m.mine;Bl.fall(m);rmMon(m);if(!mine||!S)return;
  S.kills++;const z=W.id,q=S.q[z]=S.q[z]||{k:0,s:0,b:0};q.k++;gainXp(m.sp.xp);
  if(m.boss){cheer();q.b++;const first=q.b===1;toast(m.sp.name+'被打敗了！',true);chest(m.x,m.z,true,2);if(z==='hole'&&!S.end){S.end=1;if(Bl.has('atlas')||Art.on('eye')){const a=Bl.has('atlas')?Bl.robot():Art.robot();{const d=hyp(me.x-m.x,me.z-m.z)||1,ux=(me.x-m.x)/d,uz=(me.z-m.z)/d;a.position.set(m.x+uz*2+ux,m.y,m.z-ux*2+uz);}a.rotation.y=Math.atan2(me.x-m.x,me.z-m.z);W.group.add(a);}setTimeout(()=>talk('阿特拉斯',STORY.end),2600);}else if(first){const n=ZORDER[ZORDER.indexOf(z)+1];setTimeout(()=>talk('艦長海拉',['你拿到「'+W.cfg.core+'」了！做得好。','新的航線打開了：'+ZONES[n].name+'。按星圖就能出發。別忘了先打開首領留下的寶箱。']),1800);}}
  else{if(m.sp.elite||Math.random()<.17)chest(m.x,m.z,m.sp.elite,m.sp.elite?1:0);if(q.k===need(z).kills)toast('遺忘體清除完成！');}
  checkReady(z);Save.touch();hud();}
let wasReady=false;
function checkReady(z){const r=ready(z);if(r&&!wasReady&&!quest(z).b)toast('防護罩打開了，首領在等你！',true);wasReady=r;if(W.shield)W.shield.visible=!r;}
function windup(m,type,tx,tz){const d=m.sp.wind;m.at=type;m.tx=tx;m.tz=tz;m.w={t:0,d,type,tx,tz};m.dec=[];const sc=m.sp.sc,red='#ff2d1a',a=Math.atan2(tx-m.x,tz-m.z);if(type!==5)m.ry=m.nr=a;
  const C=(x,z,r)=>{m.w.c=m.w.c||[];m.w.c.push([x,z,r]);m.dec.push(decal(x,z,r,red,d));};
  if(type===1)m.boss?C(m.x,m.z,7.2):C(m.x+Math.sin(a)*1.3*sc,m.z+Math.cos(a)*1.3*sc,1.7*sc+.3);
  if(type===3)C(tx,tz,m.boss?5.6:1.7*sc+.5);
  if(type===4){m.w.len=m.boss?18:9;m.w.wd=m.boss?2.5:.85*sc;m.w.a=a;m.dec.push(decal(m.x,m.z,m.w.wd,red,d,'line',a,m.w.len));}
  if(type===6){const r=RNG(m.seed+m.k*31);C(tx,tz,3);for(let i=0;i<7;i++){const b=r()*TAU,q=4+r()*9;C(tx+Math.cos(b)*q,tz+Math.sin(b)*q,2.7);}}
}
function strike(m){const w=m.w;m.w=null;m.dec=null;const dmg=m.sp.atk,big=m.boss;let hit=false;
  if(w.c)for(const[x,z,r]of w.c){const y=heightAt(x,z);if(hyp(me.x-x,me.z-z)<r+.25&&me.y<y+(big?2.6:1.5))hit=true;ring(x,y,z,m.o.c,r,.4);burst(x,y+.2,z,m.o.c,big?16:7,5,.18,3);if(w.type===6)pillar(x,y,z,m.o.c,2.2,.5);}
  if(w.type===3)m.leap={t:0,d:.22,fx:m.x,fz:m.z,tx:w.tx,tz:w.tz};
  if(w.type===4){const fx=Math.sin(w.a),fz=Math.cos(w.a),dx=me.x-m.x,dz=me.z-m.z,f=dx*fx+dz*fz,s=Math.abs(dx*fz-dz*fx);if(f>-.5&&f<w.len+.5&&s<w.wd+.35&&me.y<heightAt(me.x,me.z)+(big?2.4:1.4))hit=true;m.leap={t:0,d:.26,fx:m.x,fz:m.z,tx:m.x+fx*w.len*.92,tz:m.z+fz*w.len*.92};}
  if(w.type===2||w.type===5){const y=m.y+1.5*m.sp.sc,a=Math.atan2(w.tx-m.x,w.tz-m.z),n=w.type===5?18:big?5:1;for(let i=0;i<n;i++){const b=w.type===5?i/n*TAU:a+(i-(n-1)/2)*.22,sp=w.type===5?9:12;const hy=w.type===5?0:(heightAt(w.tx,w.tz)+1-y)/Math.max(.3,hyp(w.tx-m.x,w.tz-m.z)/sp);shot({x:m.x,y:w.type===5?m.y+1.1:y,z:m.z,vx:Math.sin(b)*sp,vy:hy,vz:Math.cos(b)*sp,life:2.2,own:'mon',dmg:dmg*.9,r:.38,c:m.o.c});}sfx.play('orb');}
  const near=hyp(me.x-m.x,me.z-m.z);if(big&&near<30){shake=Math.max(shake,.5);sfx.play('boom');}
  if(hit)hurt(dmg);}
function pushOut(o,r){for(const c of W.col){const dx=o.x-c[0],dz=o.z-c[1],d=hyp(dx,dz),R=c[2]+r;if(d<R&&d>.001){o.x=c[0]+dx/d*R;o.z=c[1]+dz/d*R;}}const L=W.cfg.r-(W.cfg.flat?1.6:6),d=hyp(o.x,o.z);if(d>L){o.x*=L/d;o.z*=L/d;}}
let spawnT=0,bossT=0,bossGone=0;
function hostTick(dt){
  const P=[];if(!me.dead)P.push({x:me.x,z:me.z,busy:!!(modal||talkQ),q:ready(W.id)});for(const o of peers.values())if(o.hp>0)P.push({x:o.nx,z:o.nz,busy:o.busy,q:o.q});
  for(const o of peers.values()){const h=o.p.h,b=base[o.id]=base[o.id]||{};if(h&&typeof h==='object')for(const m of mons.values()){const v=num(h[m.id],0,1e7);if(v>(b[m.id]||0)){m.hp-=Math.min(v-(b[m.id]||0),4000);m.agg=now;b[m.id]=v;}}}
  for(const m of[...mons.values()])if(m.hp<=0){dead.push([m.id,now]);kill(m);if(m.boss)bossT=now+25;}
  if(!W.cfg.arena)return;const[ax,az,ar]=W.cfg.arena;
  // 首領：有資格的人走進場地就會出現
  const inA=P.filter(p=>p.q&&hyp(p.x-ax,p.z-az)<ar-1.5),boss=[...mons.values()].find(m=>m.boss);
  if(!boss&&inA.length&&now>bossT){const lv=W.cfg.lv[1],sp=monSpec(1,lv,W.id,true,inA.length),m=addMon('b'+Math.random().toString(36).slice(2,8),1,lv,true,ax,az,sp.hp);m.cd=2.4;bossGone=now;toast(sp.name+'出現了！',true);shake=.8;sfx.play('boom');}
  if(boss){if(inA.length)bossGone=now;else if(now-bossGone>7){rmMon(boss);bossT=now+3;}}
  // 隨機產生怪物
  spawnT-=dt;const cnt=[...mons.values()].filter(m=>!m.boss).length,want=W.cfg.r<50?6:Math.min(18,11+2*(P.length-1));
  if(spawnT<=0&&cnt<want){spawnT=cnt<want*.6?.15:2.2;const a=Math.random()*TAU,d=Math.sqrt(Math.random())*(W.cfg.r-12),x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(free(W.cfg,x,z,1.2,6)&&P.every(p=>hyp(p.x-x,p.z-z)>16)&&!W.pools.some(p=>hyp(x-p[0],z-p[1])<p[2]+1)){const[l0,l1]=W.cfg.lv,far=clamp((z+58)/110,0,1),lv=clamp(Math.round(lerp(l0,l1,W.cfg.r<50?Math.random():far*.75+Math.random()*.25)),l0,l1);addMon('m'+Math.random().toString(36).slice(2,8),1+Math.random()*1e9|0,lv,false,x,z);}}
  for(const m of mons.values()){
    if(m.w||m.leap)continue;m.cd-=dt;let t=null,bd=1e9;
    for(const p of P){if(p.busy)continue;if(m.boss&&(!p.q||hyp(p.x-ax,p.z-az)>ar+1))continue;if(!m.boss&&W.cfg.beacons.some(b=>hyp(p.x-b[0],p.z-b[1])<6))continue;const d=hyp(p.x-m.x,p.z-m.z);if(d<bd){bd=d;t=p;}}
    const aggro=m.boss?99:now-(m.agg||-99)<6?32:13;let gx,gz,sp=0;
    if(t&&bd<aggro){const rg=m.sp.rg,rngd=m.sp.types[0]===2&&!m.boss;
      if(bd<rg*.95&&m.cd<=0){const ty=m.sp.types,k=m.boss&&m.hp<m.mhp*.5&&Math.random()<.4?6:0,type=k||ty[Math.random()*ty.length|0];m.k++;m.cd=m.boss?lerp(1,1.9,m.hp/m.mhp):1.5+Math.random()*1.3;let tx=t.x,tz=t.z;if(type===3){const q=Math.min(1,(m.boss?16:9)/Math.max(.1,bd));tx=lerp(m.x,t.x,q);tz=lerp(m.z,t.z,q);}windup(m,type,tx,tz);continue;}
      if(rngd&&bd<6){gx=m.x*2-t.x;gz=m.z*2-t.z;sp=m.sp.sp*.8;}else if(bd>(rngd?9:Math.max(1.6,rg*.6))){gx=t.x;gz=t.z;sp=m.sp.sp;}
      m.ry=angLerp(m.ry,Math.atan2(t.x-m.x,t.z-m.z),Math.min(1,dt*7));
    }else{if(!m.boss&&hyp(m.wx-m.x,m.wz-m.z)<1.5&&Math.random()<dt*.4){const a=Math.random()*TAU;m.wx=clamp(m.x+Math.cos(a)*8,-70,70);m.wz=clamp(m.z+Math.sin(a)*8,-70,70);}if(m.boss){m.wx=ax;m.wz=az;}if(hyp(m.wx-m.x,m.wz-m.z)>1.5){gx=m.wx;gz=m.wz;sp=m.sp.sp*.4;m.ry=angLerp(m.ry,Math.atan2(gx-m.x,gz-m.z),Math.min(1,dt*4));}}
    if(sp){const dx=gx-m.x,dz=gz-m.z,d=hyp(dx,dz)||1;m.x+=dx/d*sp*dt;m.z+=dz/d*sp*dt;}m.v=sp;
    for(const n of mons.values())if(n!==m){const dx=m.x-n.x,dz=m.z-n.z,d=hyp(dx,dz),R=(m.rad+n.rad)*.9;if(d<R&&d>.01){m.x+=dx/d*(R-d)*.3;m.z+=dz/d*(R-d)*.3;}}
    pushOut(m,m.boss?1:.6);for(const b of W.cfg.beacons){const dx=m.x-b[0],dz=m.z-b[1],d=hyp(dx,dz);if(d<8){m.x=b[0]+dx/d*8;m.z=b[1]+dz/d*8;}}
    if(!m.boss){const dx=m.x-ax,dz=m.z-az,d=hyp(dx,dz);if(d<ar+4){m.x=ax+dx/d*(ar+4);m.z=az+dz/d*(ar+4);}}else{const dx=m.x-ax,dz=m.z-az,d=hyp(dx,dz);if(d>ar-2){m.x=ax+dx/d*(ar-2);m.z=az+dz/d*(ar-2);}}
  }}
function monTick(dt){Bl.tick(dt);for(const m of mons.values()){
    if(m.w){m.w.t+=dt;if(m.w.t>=m.w.d)strike(m);}
    if(m.leap){const l=m.leap;l.t+=dt;const k=Math.min(1,l.t/l.d);m.x=lerp(l.fx,l.tx,k);m.z=lerp(l.fz,l.tz,k);m.hop=Math.sin(k*Math.PI)*(m.at===3?2.4:.2);if(k>=1){m.leap=null;m.hop=0;m.nx=m.x;m.nz=m.z;m.wx=m.x;m.wz=m.z;pushOut(m,.6);}}
    else if(!amHost){const ox=m.x,oz=m.z,k=Math.min(1,dt*9);m.x=lerp(m.x,m.nx,k);m.z=lerp(m.z,m.nz,k);if(!m.w)m.ry=angLerp(m.ry,m.nr,k);m.v=lerp(m.v,hyp(m.x-ox,m.z-oz)/dt,.2);}
    if(m.kx){m.x+=m.kx*dt;m.z+=m.kz*dt;m.kx*=.86;m.kz*=.86;if(Math.abs(m.kx)<.05)m.kx=0;}
    m.y=lerp(m.y,heightAt(m.x,m.z),.4);const g=m.o.g,age=Math.min(1,(now-m.born)/.5);g.position.set(m.x,m.y+(m.hop||0),m.z);g.rotation.y=m.ry;g.scale.setScalar(m.sp.sc*(age<1?age*(2-age):1));
    animMonster(m.o,{t:now,dt,sp:m.v,wind:m.w?m.w.t/m.w.d:-1});}}

/* ---------- 戰鬥 ---------- */
function target(range){let b=null,bs=1e9;const fx=Math.sin(yaw),fz=Math.cos(yaw);for(const m of mons.values()){const dx=m.x-me.x,dz=m.z-me.z,d=hyp(dx,dz)-m.rad;if(d>range)continue;const f=(dx*fx+dz*fz)/(hyp(dx,dz)||1),s=d+(1-f)*range*.35;if(s<bs){bs=s;b=m;}}return b;}
function hitMon(m,mul,kb=0){if(!mons.has(m.id)||m.hp<=0)return;const s=stats(),cr=Math.random()*100<5+chip('crit'),d=Math.max(1,Math.round(s.atk*mul*(.9+Math.random()*.2)*(cr?1.8:1)));
  m.hitT=now;m.mine=true;m.agg=now;m.o.flash=.09;nums.push({x:m.x,y:m.y+m.o.h*m.sp.sc*.8,z:m.z,t:0,s:d,c:cr?'#ffd84a':'#fff',b:cr});burst(m.x,m.y+m.sp.sc,m.z,m.o.c,5,4,.12);
  if(amHost){m.hp-=d;}else{m.hp=Math.max(1,m.hp-d);led[m.id]=(led[m.id]||0)+d;}
  if(kb&&!m.boss&&amHost){const a=Math.atan2(m.x-me.x,m.z-me.z);m.kx=Math.sin(a)*kb;m.kz=Math.cos(a)*kb;}
  const le=chip('leech');if(le)me.hp=Math.min(me.mhp,me.hp+d*le/100);me.combat=now;sfx.play('hit');}
function shot(o){const g=new T.Group(),c=mk(new T.SphereGeometry(o.r*.6,8,6),glowMat('#fff'),0,0,0,g);c.castShadow=false;g.add(halo(o.c,o.r*5,.95));g.position.set(o.x,o.y,o.z);scene.add(g);shots.push(Object.assign(o,{g,t:0}));}
function shotTick(dt){for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt;let end=s.t>s.life;
    if(s.tg&&mons.has(s.tg.id)){const m=s.tg,dx=m.x-s.x,dy=m.y+m.sp.sc-s.y,dz=m.z-s.z,d=hyp(dx,dy,dz)||1,v=hyp(s.vx,s.vy,s.vz),k=Math.min(1,dt*9);s.vx=lerp(s.vx,dx/d*v,k);s.vy=lerp(s.vy,dy/d*v,k);s.vz=lerp(s.vz,dz/d*v,k);}
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.g.position.set(s.x,s.y,s.z);
    /* 法師的重力球：先跟著杖頭長大，法杖刺出去才離開，再接回真正的路線（打中的判定不變） */
    if(s.orb&&s.t<.38&&s.orb.bl&&s.orb.orb&&s.orb.g.parent){const u=clamp((s.t-.17)/.2,0,1);s.g.scale.setScalar(clamp(s.t/.17,.05,1));if(u<1)s.g.position.lerp(s.orb.orb.getWorldPosition(new T.Vector3()),1-u*u*(3-2*u));}
    if(s.y<heightAt(s.x,s.z)-.1)end=true;
    if(s.own!=='mon')for(const m of mons.values())if(hyp(m.x-s.x,m.z-s.z)<m.rad+s.r&&s.y<m.y+m.o.h*m.sp.sc+.6){if(s.own==='me'){if(s.aoe){for(const n of mons.values())if(hyp(n.x-s.x,n.z-s.z)<s.aoe+n.rad)hitMon(n,s.mul,3);}else hitMon(m,s.mul,2);}end=true;break;}
    if(s.own==='mon'&&!me.dead&&hyp(me.x-s.x,me.y+1-s.y,me.z-s.z)<s.r+.6){hurt(s.dmg);end=true;}
    if(end){if(s.aoe)ring(s.x,s.y-.6,s.z,s.c,s.aoe,.35);burst(s.x,s.y,s.z,s.c,6,3,.12,1);scene.remove(s.g);s.g.traverse(o=>o.isMesh&&o.geometry.dispose());shots.splice(i,1);}}}
/* 攻擊的畫面效果；自己放的（p===me）才會造成傷害 */
function atkFx(p,type,ry){const mine=p===me,cls=mine?S.cls:p.cls,c=mine?S.color:p.color,y=p.y,fx=Math.sin(ry),fz=Math.cos(ry),n=mine?me.atkN:p.a||0;p.ry=ry;if(!mine)p.nr=ry;
  const own=mine?'me':'peer',bul=(a,sp,o)=>shot({x:p.x+fx*.7,y:y+1.15,z:p.z+fz*.7,vx:Math.sin(a)*sp,vy:0,vz:Math.cos(a)*sp,life:.95,own,c,r:.3,...o});
  if(type===0){if(cls==='blade'){if(!(p.hero&&p.hero.bl))slash(p.x,y,p.z,ry,c,3.1,n%2?1:-1);if(mine)sfx.play('swing');}
    if(cls==='gun'){bul(ry,32,{mul:1,tg:mine?p.tg:null});if(mine)sfx.play('shoot');}
    if(cls==='mage'){bul(ry,20,{mul:1.15,aoe:2.4,r:.42,orb:p.hero,tg:mine?p.tg:null});if(mine)sfx.play('orb');}}
  if(type===1){if(cls==='blade'){slash(p.x,y-.2,p.z,ry,c,5,1,true);ring(p.x,y,p.z,c,5,.4);sfx.play('dash');}
    if(cls==='gun'){for(let i=0;i<7;i++)bul(ry+(i-3)*.13,30,{mul:.85});sfx.play('shoot');}
    if(cls==='mage'){ring(p.x+fx*7,y,p.z+fz*7,c,6.5,.7);pillar(p.x+fx*7,y,p.z+fz*7,c,1.4,.7,9);sfx.play('orb');}}
  if(type===2){if(cls==='blade'){ring(p.x,y,p.z,'#7fe3ff',3,.5);sfx.play('save');}
    if(cls==='mage'){ring(p.x,y,p.z,'#7dffb0',8,.8);burst(p.x,y+1,p.z,'#7dffb0',26,6,.16,3);sfx.play('save');}}}
function face(range){const t=target(range);me.tg=t;if(t)me.ry=Math.atan2(t.x-me.x,t.z-me.z);else me.ry=yaw;return t;}
function act(type){me.a=[me.a[0]+1,type,Math.round(me.ry*100)/100];me.atkN=me.a[0];me.hero.atk=S.cls==='blade'?.3:.24;me.hero.atkN=me.atkN;atkFx(me,type,me.ry);}
const canAct=()=>play&&!me.dead&&!modal&&!talkQ;
function attack(){if(!canAct()||(me.cd.a||0)>now)return;const c=CLASSES[S.cls];me.cd.a=now+c.cd;const t=face(S.cls==='blade'?c.range+2.5:c.range);act(0);
  if(S.cls==='blade'){if(t){const d=hyp(t.x-me.x,t.z-me.z)-t.rad;if(d>1.4){me.vx+=Math.sin(me.ry)*7;me.vz+=Math.cos(me.ry)*7;}}
    const third=me.atkN%3===0;for(const m of[...mons.values()]){const dx=m.x-me.x,dz=m.z-me.z,d=hyp(dx,dz);if(d-m.rad<c.range&&(d<m.rad+.8||(dx*Math.sin(me.ry)+dz*Math.cos(me.ry))/d>.25)&&Math.abs(m.y-me.y)<4)hitMon(m,third?1.5:1,third?8:3);}}}
function skill(i){if(!canAct())return;const k=CLASSES[S.cls]['s'+i];if((me.cd[i]||0)>now)return;if(me.en<k.en){toast('能量不夠');return;}
  if(i===2&&S.cls==='gun'&&!target(24)){toast('附近沒有目標');return;}
  me.en-=k.en;me.cd[i]=now+k.cd;const t=face(S.cls==='blade'?6:20);act(i);const all=(x,z,r,mul,kb)=>{for(const m of[...mons.values()])if(hyp(m.x-x,m.z-z)<r+m.rad)hitMon(m,mul,kb);};
  if(S.cls==='blade'){if(i===1)all(me.x,me.z,5,2.6,10);else me.shield=now+6;}
  if(S.cls==='gun'&&i===2){const x=t.x,z=t.z,w=W.id;decal(x,z,4.5,S.color,.7);setTimeout(()=>{if(!S||W.id!==w)return;pillar(x,heightAt(x,z),z,S.color,3.6,.7,40);ring(x,heightAt(x,z),z,S.color,5,.5);sfx.play('boom');shake=.4;all(x,z,4.8,4.2,6);},700);}
  if(S.cls==='mage'){if(i===1){const x=t?t.x:me.x+Math.sin(me.ry)*7,z=t?t.z:me.z+Math.cos(me.ry)*7;for(const m of mons.values())if(!m.boss&&amHost&&hyp(m.x-x,m.z-z)<8){m.kx=(x-m.x)*5;m.kz=(z-m.z)*5;}all(x,z,6.5,1.4,0);const w=W.id;setTimeout(()=>{if(S&&W.id===w){ring(x,heightAt(x,z),z,S.color,6,.4);all(x,z,6.5,1.4,0);}},420);}
    else{const a=Math.round(30+stats().atk*1.6);heal(a);me.hl=[me.hl[0]+1,a,Math.round(me.x),Math.round(me.z)];}}
  hud();}
function heal(n){me.hp=Math.min(me.mhp,me.hp+n);nums.push({x:me.x,y:me.y+2.2,z:me.z,t:0,s:'+'+Math.round(n),c:'#7dffb0'});}
function potion(){if(!canAct()||(me.cd.q||0)>now)return;if(S.pot<1){toast('補給用完了，到紀錄點可以補滿');return;}if(me.hp>=me.mhp){toast('生命已經是滿的');return;}S.pot--;me.cd.q=now+6;heal(me.mhp*.45);burst(me.x,me.y+1,me.z,'#7dffb0',18,4,.14,3);sfx.play('save');hud();}
function dash(){if(!canAct()||(me.cd.d||0)>now)return;me.cd.d=now+1.1;me.dash=.2;me.inv=Math.max(me.inv,now+.34);const v=hyp(me.vx,me.vz),a=v>.8?Math.atan2(me.vx,me.vz):me.ry;me.dx=Math.sin(a);me.dz=Math.cos(a);burst(me.x,me.y+.6,me.z,S.color,9,3,.15,1);sfx.play('dash');}
function jump(){if(!canAct()||!me.ground)return;me.vy=8.6;me.ground=false;sfx.play('jump');}
function hurt(d){if(me.dead||now<me.inv||modal||talkQ||!play)return;const s=stats();d=d*60/(60+s.def)*(.9+Math.random()*.2)*(me.shield>now?.3:1);d=Math.max(1,Math.round(d));me.hp-=d;me.inv=now+.5;me.combat=now;shake=Math.max(shake,.35);sfx.play('hurt');$('#hurt').style.opacity=.9;nums.push({x:me.x,y:me.y+2.2,z:me.z,t:0,s:'-'+d,c:'#ff7a66'});
  if(me.hp<=0){me.hp=0;me.dead=now;burst(me.x,me.y+1,me.z,S.color,40,7);toast('你倒下了，正在送你回紀錄點',true);setTimeout(()=>{if(!S)return;const c=S.cp.z===W.id?S.cp.b:0;goZone(W.id,c);},2300);}hud();}

/* ---------- 寶箱與問答 ---------- */
function chest(x,z,big=false,min=0){const o=makeChest(big);const p={x,z};pushOut(p,.8);const y=heightAt(p.x,p.z);o.g.position.set(p.x,y,p.z);o.g.rotation.y=Math.atan2(-p.x,-p.z);scene.add(o.g);chests.push({...o,x:p.x,z:p.z,y,big,min,t0:now,lock:0});}
let chestT=0;
function chestTick(dt){chestT-=dt;if(W.cfg.arena&&chestT<=0){chestT=4;if(chests.filter(c=>!c.big&&!c.open).length<(W.cfg.r<50?3:7))for(let t=0;t<20;t++){const a=Math.random()*TAU,d=Math.sqrt(Math.random())*(W.cfg.r-14),x=Math.cos(a)*d,z=Math.sin(a)*d;if(free(W.cfg,x,z,1.2,3)&&!W.pools.some(p=>hyp(x-p[0],z-p[1])<p[2]+1.5)&&chests.every(c=>hyp(c.x-x,c.z-z)>12)){chest(x,z);chestT=.1;break;}}}
  for(let i=chests.length-1;i>=0;i--){const c=chests[i];c.q.position.y=2.1+Math.sin(now*2.4+i)*.14;c.q.visible=!c.open;if(c.open){c.lid.rotation.x=lerp(c.lid.rotation.x,-1.9,Math.min(1,dt*8));if(now-c.open>3.5){disposeObj(c.g);chests.splice(i,1);}}}}
function pickQ(){const L={e:[1],j:[1,2],h:[2,3]}[S.grade],z=W.id;let best=[],bs=-1;QUESTIONS.forEach((q,i)=>{if(!L.includes(q.l)||(q.z!=='all'&&q.z!==z)||i===pickQ.last)return;const seen=S.seen['q'+i];const s=(seen===2?0:seen===1?2:3)+(q.z===z?.9:.4)+(q.l===Math.max(...L)?.2:0)+Math.random()*1.2;best.push([s,i]);});best.sort((a,b)=>b[0]-a[0]);return pickQ.last=best[0][1];}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function openQuiz(c){if(c.lock>now){toast('寶箱正在重新上鎖，等 '+Math.ceil(c.lock-now)+' 秒');return;}
  const qi=pickQ(),q=QUESTIONS[qi],opts=shuffle(q.a.map((t,i)=>({t,ok:i===0}))),b=openModal('quiz');
  b.append(el('div','dim',(c.big?'首領與菁英的寶箱':'知識寶箱')+'　連續答對 '+S.streak+' 題'),el('h2','',q.q));const A=el('div','ans');b.append(A);
  opts.forEach((o,i)=>{const t=el('button');t.append(el('kbd','',i+1),el('span','',o.t));t.onclick=()=>done(o,t);A.append(t);});
  modal.key=k=>{const i='1234'.indexOf(k);if(k&&i>=0&&A.children[i]&&!A.children[i].disabled)A.children[i].click();};
  function done(o,t){[...A.children].forEach((x,i)=>{x.disabled=true;if(opts[i].ok)x.classList.add('y');});const e=el('div','exp');
    if(o.ok){S.right++;S.streak++;S.seen['q'+qi]=2;c.open=now;sfx.play('ok');const z=W.id,Q=S.q[z]=S.q[z]||{k:0,s:0,b:0};Q.s++;
      const p=Math.random(),st=Math.min(S.streak,10);let r=p<.03+st*.012?3:p<.14+st*.03?2:p<.5+st*.03?1:0;r=Math.max(r,c.min);const it=makeItem(z,clamp(Math.round(lerp(W.cfg.lv[0],W.cfg.lv[1],.3+Math.random()*.7)),1,S.lv+3),r,S.cls);addItem(it);if(S.pot<5&&Math.random()<.4)S.pot++;
      e.append(el('b','','答對了！'),q.e);b.append(e,itemRow(it,()=>{}));const B=el('button','main','收下寶物');B.onclick=closeModal;b.append(B);modal.key=k=>{if(k==='Enter'||k==='e')closeModal();};
      gainXp(18+W.cfg.lv[0]*7+(q.l-1)*6);if(Q.s===need(z).shards)toast('知識碎片集滿了！');checkReady(z);
    }else{t.classList.add('n');S.wrong++;S.streak=0;S.seen['q'+qi]=1;c.lock=now+6;sfx.play('no');gainXp(4);e.append(el('b','','差一點，正確答案是「'+q.a[0]+'」'),q.e);const B=el('button','main','我記住了');B.onclick=closeModal;b.append(e,B);modal.key=k=>{if(k==='Enter'||k==='e')closeModal();};}
    Save.touch();hud();b.scrollTop=1e4;}}
function itemRow(it,re,bag){const cur=S.eq[it.s],on=cur&&cur.i===it.i,d=el('div','it'),R=RAR[it.r];d.style.setProperty('--rc',R.c);d.append(el('b','',it.n+'　'+R.n+SLOT[it.s]));
  const diff=itemPow(it)-itemPow(cur),s=el('span','',itemText(it));if(!on&&cur&&(it.s!=='c'||cur.k===it.k)){const u=el('span',diff>=0?'up':'dn',diff>=0?'　比現在強':'　比現在弱');s.append(u);}d.append(s);const a=el('div');d.append(a);
  if(on)a.append(el('span','up','使用中'));else{const b=el('button','sec','裝備');b.type='button';b.onclick=()=>{S.inv=S.inv.filter(x=>x.i!==it.i);if(S.eq[it.s])S.inv.push(S.eq[it.s]);S.eq[it.s]=it;const p=me.hp/me.mhp;me.mhp=stats().mhp;me.hp=me.mhp*p;sfx.play('ui');Save.touch();hud();if(bag)re();else{b.replaceWith(el('span','up','已裝備'));}};a.append(b);if(bag){const x=el('button','sec','分解');x.onclick=()=>{S.inv=S.inv.filter(v=>v.i!==it.i);gainXp(6+it.l*2*(1+it.r));Save.touch();re();};a.append(x);}}return d;}

/* ---------- 視窗 ---------- */
function openModal(id){closeModal(true);modal={id};if(document.pointerLockElement)document.exitPointerLock();const b=$('#box');b.replaceChildren();b.scrollTop=0;$('#modal').hidden=false;for(const k in keys)keys[k]=false;return b;}
function closeModal(quiet){if(!modal)return;modal=null;$('#modal').hidden=true;me.inv=now+1;if(quiet!==true)lock();}
const closeBtn=t=>{const b=el('button','main',t||'回到遊戲');b.onclick=closeModal;return b;};
function bagUI(){const b=openModal('bag'),s=stats();b.append(el('h2','','背包'),el('p','dim',`攻擊 ${Math.round(s.atk)}　防禦 ${s.def}　生命 ${s.mhp}　補給 ${S.pot}`));
  for(const k in SLOT)if(S.eq[k])b.append(itemRow(S.eq[k],bagUI,true));const L=[...S.inv].sort((x,y)=>itemPow(y)*(1+y.r)-itemPow(x)*(1+x.r));if(L.length)b.append(el('p','','還沒裝備的（'+L.length+' / 24）'));L.forEach(i=>b.append(itemRow(i,bagUI,true)));if(!L.length&&!Object.keys(S.eq).length)b.append(el('p','','還沒有寶物。找到寶箱、答對問題就會拿到。'));b.append(closeBtn());}
const PL={hub:'radial-gradient(circle at 35% 30%,#fff,#9aa3c4)',mars:'radial-gradient(circle at 35% 30%,#f0a070,#8a3b22)',europa:'radial-gradient(circle at 35% 30%,#fff,#6fa6cc)',io:'radial-gradient(circle at 35% 30%,#ffe98a,#c46a1e)',hole:'radial-gradient(circle,#000 38%,#ff9a4a 44%,#5a1f5a 70%)'};
function mapUI(){const b=openModal('map');b.append(el('h2','','星圖'),el('p','dim','選一個已經啟用的紀錄點出發。'));const Z=el('div','zones');b.append(Z);
  for(const z of['hub',...ZORDER]){const c=ZONES[z],ok=unlocked(z),d=el('div','zn'+(ok?'':' lock')),p=el('div','pl');p.style.background=PL[z];const t=el('b','',c.name);t.append(el('small','',c.sub+(quest(z).b?'　已打敗首領':'')));const r=el('div','row');d.append(p,t,r);
    if(!ok)r.append(el('span','dim',z==='hole'?'集滿三顆星核才能前往':'先打敗前一顆星球的首領'));else(c.bn||['集合點']).forEach((n,i)=>{if(i&&!(S.on[z]||[]).includes(i))return;const x=el('button','sec',n);x.onclick=()=>{if(now-me.combat<4){closeModal();toast('戰鬥中不能傳送，先離開怪物');return;}closeModal();goZone(z,i);};r.append(x);});Z.append(d);}
  const f=closeBtn();f.style.marginTop='14px';b.append(f);}
function sayUI(){const b=openModal('say');b.append(el('h2','','說一句話'),el('p','dim','同一顆星球上的人都看得到。'));const g=el('div','say');b.append(g);SAY.forEach((t,i)=>{const x=el('button','sec',t);x.onclick=()=>{me.e=[me.e[0]+1,i];me.say=t;me.sayT=now+4;closeModal();};g.append(x);});modal.key=k=>{const i='12345678'.indexOf(k);if(k&&i>=0)g.children[i].click();};const f=closeBtn();f.style.marginTop='14px';b.append(f);}
const cloudText=()=>({off:'進度存在這台裝置的瀏覽器裡。這個頁面目前沒有連上雲端存檔，換裝置接不回來。',on:'雲端存檔已連上，到紀錄點存檔就會同步。',ok:'雲端存檔已同步。換裝置時輸入接續碼就能接回進度。',fail:'雲端存檔沒有成功，進度先存在這台裝置。'})[Save.cloud];
/* 操作說明：遊戲選單和標題畫面共用，改按鍵時要一起改這裡 */
function controls(){const c=S&&CLASSES[S.cls],s1=c?c.s1.name:'職業技能一',s2=c?c.s2.name:'職業技能二';
  const G=touch?[['觸控操作',[['左下搖桿','走路'],['滑動右邊畫面','轉鏡頭'],['攻擊','按住可以連續攻擊'],['畫面中間的提示','存檔、開寶箱、說話'],['技能按鈕','補給、兩個技能、衝刺、跳']]]]
    :[['鍵盤',[['W A S D','走路'],['空白鍵','跳'],['Shift','衝刺閃避'],['E','存檔、開寶箱、說話'],['1',s1],['2',s2],['Q','用補給回復生命'],['J','攻擊，和滑鼠左鍵一樣'],['← →','轉鏡頭'],['M','星圖'],['B','背包'],['T','說一句話'],['Esc','打開或關掉選單']]],
      ['滑鼠',[['點一下畫面','開始用滑鼠轉鏡頭'],['移動','轉鏡頭'],['左鍵','攻擊，按住可以連續攻擊'],['右鍵',s1],['滾輪','拉近或拉遠'],['Esc','放開滑鼠，再按一次打開選單']]]];
  const w=el('div','ctl');for(const[t,L]of G){const d=el('div'),l=el('dl');for(const[k,v]of L)l.append(el('dt','',k),el('dd','',v));d.append(el('h3','',t),l);w.append(d);}return w;}
function helpUI(){const b=openModal('help');b.append(el('h2','','操作說明'),controls(),closeBtn(play?'':'知道了'));}
function menuUI(){const b=openModal('menu');b.append(el('h2','',S.nick+' 的存檔'));const code=self.SITE?SITE.code():Save.code;if(code)b.append(el('p','dim','這是你的接續碼，請抄下來。拿到它的人就能用你的存檔，不要給別人。'),el('div','codeb',fmtCode(code)));b.append(el('p','',self.SITE?SITE.note():cloudText()));
  const r=el('div','row');r.style.margin='14px 0';const cp=el('button','sec','複製接續碼');cp.hidden=!code;cp.onclick=()=>{navigator.clipboard.writeText(fmtCode(code)).then(()=>cp.textContent='已複製',()=>cp.textContent='請手動抄下來');};const so=el('button','sec',sfx.on?'關掉聲音':'打開聲音');so.onclick=()=>{sfx.toggle();show();};const mu=el('button','sec',music.on?'關掉音樂':'打開音樂');mu.onclick=()=>{if(!sfx.on){sfx.toggle();if(!music.on)music.toggle();}else music.toggle();show();};const show=()=>{so.textContent=sfx.on?'關掉聲音':'打開聲音';mu.textContent=music.on&&sfx.on?'關掉音樂':'打開音樂';musBtn();};const ex=el('button','sec','存檔並回到標題');ex.onclick=()=>{Save.touch(true);closeModal(true);toTitle();};r.append(cp,so,mu,ex);show();b.append(r);
  b.append(el('p','dim',`打倒 ${S.kills} 隻怪物，答對 ${S.right} 題，答錯 ${S.wrong} 題。連線狀態：${Net.mode==='online'?'多人連線中':Net.mode==='tabs'?'同一台電腦的分頁連線':'單人'}。`),el('h2','','操作說明'),controls(),closeBtn());
  if(self.claude){const h=el('div','row');h.style.marginTop='10px';h.append(document.createElement('claude-people'),document.createElement('claude-comment'),document.createElement('claude-share'));b.append(h);}}
function talk(who,lines,after){talkQ={who,lines:[...lines],after};if(document.pointerLockElement)document.exitPointerLock();for(const k in keys)keys[k]=false;$('#talk').hidden=false;nextTalk();}
function nextTalk(){if(!talkQ)return;if(!talkQ.lines.length){const a=talkQ.after;talkQ=null;$('#talk').hidden=true;me.inv=now+1;if(a)a();return;}$('#talkN').textContent=talkQ.who;{const f=STAR_IMG['face-'+talkQ.who],p=$('#talkP');p.hidden=!f;if(f&&p.getAttribute('src')!==f)p.src=f;$('#talk').classList.toggle('face',!!f);}$('#talkT').textContent=talkQ.lines.shift();$('#talkB').textContent=talkQ.lines.length?'繼續':'知道了';sfx.play('ui');}
$('#talkB').onclick=()=>{nextTalk();if(!talkQ)lock();};

/* ---------- 換場景 ---------- */
let going=false;
function wipeActors(){for(const m of[...mons.values()])rmMon(m);for(const o of peers.values())disposeObj(o.hero.g);peers.clear();chests.splice(0).forEach(c=>disposeObj(c.g));shots.splice(0).forEach(s=>scene.remove(s.g));nums.length=0;fxClear();led={};base={};dead=[];spawnT=0;bossT=0;chestT=0;amHost=true;}
function placeAt(z,b){const c=ZONES[z],B=c.beacons[b]||c.beacons[0];const to=Math.atan2(-B[0],-B[1])||0;me.x=B[0]+Math.sin(to)*2.4+Math.cos(to)*4.6;me.z=B[1]+Math.cos(to)*2.4-Math.sin(to)*4.6;me.y=heightAt(me.x,me.z);me.vx=me.vz=me.vy=0;me.ry=yaw=to;if(z==='hub'){me.x=0;me.z=7;me.ry=yaw=Math.PI;}pitch=.24;}
function goZone(z,b=0){if(going)return;going=true;$('#fadeT').textContent=ZONES[z].name;$('#fade').classList.add('on');
  setTimeout(()=>{if(!S){going=false;return;}wipeActors();$('#toast').replaceChildren();buildWorld(z);placeAt(z,b);const s=stats();me.mhp=s.mhp;me.hp=s.mhp;me.en=100;me.dead=0;me.combat=-99;me.shield=0;if(S.pot<3)S.pot=3;wasReady=ready(z);if(W.shield)W.shield.visible=!wasReady;
    Net.enter(z);sayHello();const first=ZORDER.includes(z)&&!S.q[z];if(ZORDER.includes(z)){S.q[z]=S.q[z]||{k:0,s:0,b:0};S.on[z]=[...new Set([...(S.on[z]||[]),0])];}S.cp={z,b};Save.touch();hud();
    setTimeout(()=>{$('#fade').classList.remove('on');going=false;if(first)talk('艦長海拉',W.cfg.intro);else if(z==='hub'&&!S.story){S.story=1;Save.touch();talk('艦長海拉',STORY.start,menuUI);}},350);},380);}
function begin(code,data){sfx.start();S=data;Save.begin(code,data);document.body.classList.remove('title');play=true;if(me.hero)disposeObj(me.hero.g);me.hero=makeHero(S.cls,S.color);scene.add(me.hero.g);me.e=[0,0];me.a=[0,0,0];me.cd={};goZone(S.cp.z,S.cp.b);
  $('#skills').children[1].children[1].textContent=CLASSES[S.cls].s1.name;$('#skills').children[2].children[1].textContent=CLASSES[S.cls].s2.name;setTimeout(()=>{$('#help').hidden=true;},45000);$('#help').hidden=false;lock();}

/* ---------- 操作 ---------- */
let near=null;
function interact(){if(talkQ){nextTalk();return;}if(!canAct()||!near)return;const n=near;
  if(n.k==='chest')openQuiz(n.o);
  if(n.k==='beacon'){S.cp={z:W.id,b:n.o.i};if(W.id!=='hub')S.on[W.id]=[...new Set([...(S.on[W.id]||[]),n.o.i])];S.pot=Math.max(S.pot,3);me.hp=me.mhp;me.en=100;const ok=Save.touch(true);pillar(n.o.x,n.o.y,n.o.z,'#59d8ff',2,1,20);sfx.play('save');toast(ok?'已存檔，生命和補給都補滿了':'這個瀏覽器不能存檔，請記得下次要用接續碼',true);hud();}
  if(n.k==='pad')mapUI();if(n.k==='npc')talk('艦長海拉',S.end?['圖書館的燈亮起來了。這都是你們一題一題換來的。',...STORY.hub]:STORY.hub);}
function findNear(){near=null;if(!canAct())return;let b=3;for(const c of chests){const d=hyp(c.x-me.x,c.z-me.z);if(!c.open&&d<b){b=d;near={k:'chest',o:c,t:'回答問題，打開寶箱'};}}
  if(!near)for(const c of W.beacons)if(hyp(c.x-me.x,c.z-me.z)<3.6)near={k:'beacon',o:c,t:'在紀錄點存檔'};
  if(!near&&W.id==='hub'){if(hyp(W.pad[0]-me.x,W.pad[1]-me.z)<6)near={k:'pad',t:'打開星圖，選擇目的地'};if(hyp(W.npc.x-me.x,W.npc.z-me.z)<3)near={k:'npc',t:'和艦長海拉說話'};}}
let touch=matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('touch');
function lock(){if(touch||!play||modal||talkQ)return;try{const p=$('#gl').requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
const locked=()=>document.pointerLockElement===$('#gl');
function press(k){sfx.start();if(modal){if(k==='Escape')closeModal();else if(modal.key)modal.key(k);return;}if(!play)return;if(talkQ){if([' ','Enter','e'].includes(k))nextTalk();return;}
  if(k==='e')interact();if(k===' ')jump();if(k==='Shift')dash();if(k==='1')skill(1);if(k==='2')skill(2);if(k==='q')potion();if(k==='j')attack();if(me.dead)return;if(k==='m')mapUI();if(k==='b')bagUI();if(k==='t')sayUI();if(k==='Escape')menuUI();}
const kn=e=>e.key.length===1?({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e',KeyQ:'q',KeyM:'m',KeyB:'b',KeyT:'t',KeyJ:'j'}[e.code]||e.key.toLowerCase()):e.key; // 用按鍵位置判斷，注音輸入法開著也能玩
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=kn(e);if(play&&([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)||(k==='Enter'&&(modal||talkQ))))e.preventDefault();if(e.ctrlKey||e.metaKey||e.altKey)return;keys[k]=true;if(!e.repeat)press(k);});
addEventListener('keyup',e=>{keys[kn(e)]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;held=false;});
let held=false,drag=null;const gl=$('#gl');
gl.addEventListener('contextmenu',e=>e.preventDefault());
gl.addEventListener('mousedown',e=>{if(!play||touch)return;sfx.start();if(locked()){if(e.button===0)held=true;if(e.button===2)skill(1);}else drag={m:0,b:e.button};});
addEventListener('mouseup',()=>{held=false;if(drag){if(drag.m<6&&drag.b===0){attack();lock();}drag=null;}});
addEventListener('mousemove',e=>{if(!play||modal||talkQ)return;if(locked()||drag){const dx=clamp(e.movementX,-120,120),dy=clamp(e.movementY,-120,120);if(drag)drag.m+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.0027;pitch=clamp(pitch+dy*.002,-.12,1.2);}});
addEventListener('wheel',e=>{if(play&&!modal)cdist=clamp(cdist+Math.sign(e.deltaY)*.7,5,14);},{passive:true});
/* 觸控：左邊搖桿走路，右邊空白處滑動轉鏡頭 */
const st=$('#stick'),joy={id:null,x:0,y:0};let look=null;
gl.addEventListener('touchstart',e=>{if(!touch){touch=true;document.body.classList.add('touch');}if(!play)return;e.preventDefault();sfx.start();for(const t of e.changedTouches){if(t.clientX<innerWidth*.42&&t.clientY>innerHeight*.35&&joy.id===null){joy.id=t.identifier;joy.ox=t.clientX;joy.oy=t.clientY;}else if(!look)look={id:t.identifier,x:t.clientX,y:t.clientY};}},{passive:false});
addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){let dx=(t.clientX-joy.ox)/48,dy=(t.clientY-joy.oy)/48;const l=hyp(dx,dy);if(l>1){dx/=l;dy/=l;}joy.x=dx;joy.y=dy;st.firstElementChild.style.transform=`translate(${dx*38}px,${dy*38}px)`;}if(look&&t.identifier===look.id&&!modal&&!talkQ){yaw-=(t.clientX-look.x)*.006;pitch=clamp(pitch+(t.clientY-look.y)*.004,-.12,1.2);look.x=t.clientX;look.y=t.clientY;}}},{passive:true});
const tend=e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;st.firstElementChild.style.transform='';}if(look&&t.identifier===look.id)look=null;}};addEventListener('touchend',tend);addEventListener('touchcancel',tend);
document.querySelectorAll('#hud [data-k]').forEach(b=>{b.tabIndex=-1;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();const k=b.dataset.k;press(k);if(k==='j')held=true;});['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,()=>{if(b.dataset.k==='j')held=false;}));});
$('#prompt').addEventListener('pointerdown',e=>{e.preventDefault();interact();});

/* ---------- 自己的移動 ---------- */
function meTick(dt){const s=stats(),ok=canAct();let ix=0,iz=0;if(ok){ix=(keys.d?1:0)-(keys.a?1:0)+joy.x;iz=(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0)-joy.y;yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*2.3*dt;}
  const l=hyp(ix,iz);if(l>1){ix/=l;iz/=l;}const f=[Math.sin(yaw),Math.cos(yaw)],r=[-f[1],f[0]],slow=me.hero.atk>0&&S.cls!=='gun'?.45:1,tx=(f[0]*iz+r[0]*ix)*s.spd*slow,tz=(f[1]*iz+r[1]*ix)*s.spd*slow,k=Math.min(1,dt*(me.ground?13:5));
  me.vx=lerp(me.vx,tx,k);me.vz=lerp(me.vz,tz,k);let vx=me.vx,vz=me.vz;if(me.dash>0){me.dash-=dt;vx=me.dx*24;vz=me.dz*24;}
  if(!me.dead){me.x+=vx*dt;me.z+=vz*dt;}pushOut(me,.42);
  if(W.shield&&W.shield.visible){const[ax,az,ar]=W.cfg.arena,dx=me.x-ax,dz=me.z-az,d=hyp(dx,dz);if(d<ar+2.6){me.x=ax+dx/d*(ar+2.6);me.z=az+dz/d*(ar+2.6);if(now-(me.shT||-9)>5){me.shT=now;toast('防護罩還沒打開：先完成任務');}}}
  const g=heightAt(me.x,me.z);if(me.ground&&me.vy<=0&&me.y-g<.6)me.y=g;else{me.vy-=24*W.cfg.g*dt;me.y+=me.vy*dt;me.ground=false;if(me.y<=g){me.y=g;me.vy=0;me.ground=true;}}
  if(l>.1&&me.hero.atk<=0&&!me.dead)me.ry=angLerp(me.ry,Math.atan2(tx,tz),Math.min(1,dt*14));
  me.en=Math.min(100,me.en+dt*7*(1+chip('regen')/100));if(now-me.combat>6&&!me.dead)me.hp=Math.min(me.mhp,me.hp+me.mhp*.03*dt);
  for(const p of W.pools)if(hyp(me.x-p[0],me.z-p[1])<p[2]&&me.ground){if(now>me.inv){hurt(14+W.cfg.lv[0]*2);me.vy=7;me.ground=false;}}
  if(ok&&(held||keys.j))attack();
  const h=me.hero;h.g.position.set(me.x,me.y,me.z);h.g.rotation.set(me.dead?-1.4*Math.min(1,(now-me.dead)*3):0,me.ry,0);h.bub.visible=me.shield>now||!!modal;Mo.tick(h,{speed:me.dead?0:hyp(me.vx,me.vz),air:!me.ground,t:now,dt,dash:me.dash>0});
  if(me.ground&&hyp(me.vx,me.vz)>5&&Math.random()<dt*9&&!W.cfg.flat)burst(me.x,me.y+.1,me.z,W.cfg.ground[1],1,1.2,.13,1);}
function peerTick(dt){for(const o of peers.values()){const k=Math.min(1,dt*11);o.x=lerp(o.x,o.nx,k);o.y=lerp(o.y,o.ny,k);o.z=lerp(o.z,o.nz,k);o.ry=angLerp(o.ry,o.nr,k);const h=o.hero;h.g.position.set(o.x,o.y,o.z);h.g.rotation.set(o.hp<=0?-1.4:0,o.ry,0);h.bub.visible=o.sh||o.busy;Mo.tick(h,{speed:o.sp,air:o.air,t:now,dt});}}
let camX=0,camD=8.6;
function camTick(dt){shake=Math.max(0,shake-dt*2.2);let far=0;for(const m of mons.values())if(m.boss&&hyp(m.x-me.x,m.z-me.z)<24)far=5.5;camX=lerp(camX,far,Math.min(1,dt*2));const cp=Math.cos(pitch),tx=me.x,ty=me.y+1.75,tz=me.z;let d=cdist+camX;
  for(let q=2;q<d;q+=.6){const px=tx-Math.sin(yaw)*cp*q,pz=tz-Math.cos(yaw)*cp*q,py=ty+Math.sin(pitch)*q;if(W.col.some(c=>c[2]>1.4&&hyp(px-c[0],pz-c[1])<c[2]+.35&&py<heightAt(c[0],c[1])+c[2]*1.35)){d=q-.5;break;}}camD=lerp(camD,d,d<camD?Math.min(1,dt*14):Math.min(1,dt*4));d=camD;let x=tx-Math.sin(yaw)*cp*d,y=ty+Math.sin(pitch)*d,z=tz-Math.cos(yaw)*cp*d;y=Math.max(y,heightAt(x,z)+.7);
  camera.position.set(x+(Math.random()-.5)*shake*.5,y+(Math.random()-.5)*shake*.5,z+(Math.random()-.5)*shake*.5);camera.lookAt(tx,ty+.25,tz);}

/* ---------- 畫面上的字 ---------- */
let VW=1,VH=1,DPR=1;
function label(x,y,t,c,sz,b){ox.font=`${b?900:700} ${sz}px "Chiron GoRound TC","Microsoft JhengHei",sans-serif`;ox.lineWidth=sz*.26;ox.strokeStyle='rgba(16,18,40,.75)';ox.strokeText(t,x,y);ox.fillStyle=c;ox.fillText(t,x,y);}
function hbar(x,y,w,k,c){ox.fillStyle='rgba(16,18,40,.7)';ox.fillRect(x-w/2-1.5,y-1.5,w+3,8);ox.fillStyle=c;ox.fillRect(x-w/2,y,w*clamp(k,0,1),5);}
function overlay(dt){ox.setTransform(DPR,0,0,DPR,0,0);ox.clearRect(0,0,VW,VH);if(!play)return;ox.textAlign='center';ox.lineJoin='round';
  for(const m of mons.values()){if(m.boss){$('#bossN').textContent=m.sp.name;$('#bossI').style.transform=`scaleX(${clamp(m.hp/m.mhp,0,1)})`;continue;}const p=toScreen(m.x,m.y+(m.hop||0)+m.o.h*m.sp.sc+.35,m.z,VW,VH);if(!p||p[2]>30)continue;const hot=now-(m.hitT||-9)<5||p[2]<15;if(hot){hbar(p[0],p[1],m.sp.elite?72:50,m.hp/m.mhp,m.sp.elite?'#ffb03b':'#ff5a45');label(p[0],p[1]-7,'Lv.'+m.lv+' '+m.sp.name,m.sp.elite?'#ffd27a':'#fff',m.sp.elite?15:13);}}
  const talkers=[...peers.values()];for(const o of talkers){const p=toScreen(o.x,o.y+2.55,o.z,VW,VH);if(!p||p[2]>70)continue;label(p[0],p[1],'Lv.'+o.lv+' '+o.name+(o.busy?'（答題中）':''),o.color,15,true);hbar(p[0],p[1]+5,46,o.hp/o.mhp,'#6fe39a');if(o.sayT>now)bubble(p[0],p[1]-24,o.say);}
  if(me.sayT>now){const p=toScreen(me.x,me.y+2.6,me.z,VW,VH);if(p)bubble(p[0],p[1],me.say);}
  if(W.id==='hub'){const p=toScreen(W.npc.x,2.7,W.npc.z,VW,VH);if(p)label(p[0],p[1],'艦長海拉','#ffd27a',15,true);const q=toScreen(W.pad[0],8.5,W.pad[1],VW,VH);if(q)label(q[0],q[1],'發射台','#a8f0ff',17,true);}
  for(const b of W.beacons){const p=toScreen(b.x,b.y+5,b.z,VW,VH);if(p&&p[2]<45)label(p[0],p[1],W.cfg.bn?W.cfg.bn[b.i]:'紀錄點','#a8f0ff',14);}
  for(let i=nums.length-1;i>=0;i--){const n=nums[i];n.t+=dt;if(n.t>.9){nums.splice(i,1);continue;}const p=toScreen(n.x,n.y+n.t*1.6,n.z,VW,VH);if(p){ox.globalAlpha=n.t>.6?(.9-n.t)/.3:1;label(p[0],p[1],n.s,n.c,(n.b?30:21)*(n.t<.1?.7+n.t*3:1),true);ox.globalAlpha=1;}}}
function bubble(x,y,t){ox.font='700 16px "Chiron GoRound TC",sans-serif';const w=ox.measureText(t).width+24;ox.fillStyle='#f6f2ea';ox.beginPath();ox.roundRect(x-w/2,y-30,w,30,10);ox.fill();ox.beginPath();ox.moveTo(x-6,y-1);ox.lineTo(x+6,y-1);ox.lineTo(x,y+7);ox.fill();ox.fillStyle='#1d2440';ox.fillText(t,x,y-9);}
function minimap(){const c=mini,R=150,s=R/44,sn=Math.sin(yaw),cs=Math.cos(yaw),P=(x,z)=>{const dx=x-me.x,dz=z-me.z;return[R+(-dx*cs+dz*sn)*s,R-(dx*sn+dz*cs)*s];};c.clearRect(0,0,300,300);c.save();c.beginPath();c.arc(R,R,R,0,TAU);c.clip();c.fillStyle='#0b1030';c.fillRect(0,0,300,300);
  let o=P(0,0);c.fillStyle=W.cfg.ground[0];c.beginPath();c.arc(o[0],o[1],(W.cfg.r-(W.cfg.flat?0:5))*s,0,TAU);c.fill();
  const dot=(x,z,r,cl,edge)=>{let[a,b]=P(x,z);const d=hyp(a-R,b-R);if(d>R-10){if(!edge)return;a=R+(a-R)/d*(R-13);b=R+(b-R)/d*(R-13);}c.fillStyle=cl;c.strokeStyle='#1d2440';c.lineWidth=3;c.beginPath();c.arc(a,b,r,0,TAU);c.fill();c.stroke();};
  c.fillStyle='#ff7a1f';for(const p of W.pools){o=P(p[0],p[1]);c.beginPath();c.arc(o[0],o[1],p[2]*s,0,TAU);c.fill();}
  if(W.cfg.arena){o=P(W.cfg.arena[0],W.cfg.arena[1]);c.strokeStyle=W.cfg.boss.g;c.lineWidth=5;c.beginPath();c.arc(o[0],o[1],W.cfg.arena[2]*s,0,TAU);c.stroke();if(wasReady)dot(W.cfg.arena[0],W.cfg.arena[1],11,W.cfg.boss.g,true);}
  if(W.pad)if(W.id==='hub')dot(W.pad[0],W.pad[1],11,'#ff6b3a',true);
  for(const b of W.beacons)dot(b.x,b.z,8,'#59d8ff');for(const m of mons.values())dot(m.x,m.z,m.boss?13:8,'#e8301f');
  let nc=null,nd=1e9;for(const k of chests){if(k.open)continue;const d=hyp(k.x-me.x,k.z-me.z);if(d<nd){nd=d;nc=k;}dot(k.x,k.z,8,k.big?'#ffae3a':'#ffe04a');}if(nc)dot(nc.x,nc.z,8,nc.big?'#ffae3a':'#ffe04a',true);
  for(const p of peers.values())dot(p.x,p.z,8,p.color,true);
  c.translate(R,R);const a=yaw-me.ry;c.rotate(a);c.fillStyle='#fff';c.strokeStyle='#1d2440';c.lineWidth=3;c.beginPath();c.moveTo(0,-13);c.lineTo(9,10);c.lineTo(0,5);c.lineTo(-9,10);c.closePath();c.fill();c.stroke();c.restore();}
function hud(){if(!S||!play)return;$('#lv').textContent=S.lv;$('#nm').textContent=S.nick+'・'+CLASSES[S.cls].name;$('#xpI').style.transform=`scaleX(${S.lv>=MAXLV?1:S.xp/xpNeed(S.lv)})`;$('#potN').textContent=S.pot;
  const q=$('#quest'),z=W.id;q.replaceChildren();if(z==='hub'){q.append(el('b','','曙光號星港'),el('span','',S.q.mars?'到發射台選擇目的地':'走到發射台，前往火星'));}else if(W.cfg&&W.cfg.arena){const k=quest(z),n=need(z);q.append(el('b','',k.b?'自由探索':'尋找'+W.cfg.core));const row=(t,a,b)=>{const s=el('span',a>=b?'ok':'',t);s.append(el('em','',a>=b?'完成':a+' / '+b));q.append(s);};row('打散遺忘體',k.k,n.kills);row('答題開寶箱',k.s,n.shards);row('打敗'+W.cfg.boss.name,Math.min(1,k.b),1);if(ready(z)&&!k.b)q.append(el('p','','首領在地圖上的光圈裡'));}}
let hudT=0,lastP='';
function hudTick(dt){$('#hpI').style.transform=`scaleX(${clamp(me.hp/me.mhp,0,1)})`;$('#enI').style.transform=`scaleX(${me.en/100})`;const o=+$('#hurt').style.opacity;if(o>0)$('#hurt').style.opacity=Math.max(me.hp<me.mhp*.25&&!me.dead?.35:0,o-dt*2.4);
  hudT-=dt;if(hudT>0)return;hudT=.1;$('#hpT').textContent=Math.ceil(me.hp)+' / '+me.mhp;findNear();const p=$('#prompt');p.hidden=!near;if(near&&p.dataset.t!==near.t){p.dataset.t=near.t;p.replaceChildren(el('kbd','','E'),near.t);}
  const K=$('#skills').children,C=CLASSES[S.cls],cd=(b,k,d,low)=>{b.lastElementChild.style.transform=`scaleY(${clamp(((me.cd[k]||0)-now)/d,0,1)})`;b.classList.toggle('low',!!low);};cd(K[0],'q',6,S.pot<1);cd(K[1],1,C.s1.cd,me.en<C.s1.en);cd(K[2],2,C.s2.cd,me.en<C.s2.en);cd(K[3],'d',1.1);
  minimap();const L=[...peers.values()].slice(0,5),sig=L.map(o=>o.id+o.name+o.lv+Math.round(o.hp/o.mhp*20)).join();if(sig!==lastP){lastP=sig;$('#party').replaceChildren(...L.map(o=>{const d=el('div','','Lv.'+o.lv+' '+o.name),b=el('div','bar hp'),i=el('i');b.style.padding='0';i.style.transform=`scaleX(${clamp(o.hp/o.mhp,0,1)})`;b.append(i);d.append(b);return d;}));}}

/* ---------- 主迴圈 ---------- */
let last=0,ql=0,qs=0,qn=0;
function size(){VW=innerWidth;VH=innerHeight;DPR=Math.min(devicePixelRatio||1,2);const pr=[Math.min(DPR,2),1,.7][ql];renderer.setPixelRatio(pr);renderer.setSize(VW,VH,false);ov.width=VW*DPR;ov.height=VH*DPR;camera.aspect=VW/VH;camera.fov=VW<VH?70:58;camera.updateProjectionMatrix();}
addEventListener('resize',size);
function step(dt){now+=dt;
  if(play&&S){readPeers();meTick(dt);if(amHost)hostTick(dt);monTick(dt);peerTick(dt);shotTick(dt);chestTick(dt);broadcast(dt);}
  else titleTick(dt);
  W.anim.forEach(f=>f(now,dt));fxTick(dt);}
function draw(dt){if(play){camTick(dt);hudTick(dt);}else titleCam();const c=play?me:hero0.g.position;sun.position.set(c.x+W.sunDir.x,(c.y||0)+W.sunDir.y,c.z+W.sunDir.z);sun.target.position.set(c.x,c.y||0,c.z);W.dome.position.copy(camera.position);W.sky.position.set(camera.position.x,0,camera.position.z);renderer.render(scene,camera);overlay(dt);}
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;if(self.PAUSE)return;let dt=clamp(raw,.001,.25);
  if(play&&!document.hidden&&raw<.3&&ql<2){qs+=raw;if(++qn>=80){if(qs/qn>.038){ql++;if(ql===2){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}size();}qs=qn=0;}}
  for(let r=dt;r>.0005;r-=.05)step(Math.min(r,.05));draw(dt);music.duck(modal||talkQ);}
/* 分頁在背景時還是要告訴別人「我沒在看」，讓別人接手控制怪物 */
document.addEventListener('visibilitychange',()=>{if(play&&S){Net.send({v:document.hidden?0:1});if(document.hidden)Save.touch(true);}});

/* ---------- 標題畫面 ---------- */
const pick={cls:'blade',color:COLORS[0],grade:null};let hero0=null,t0mon=[];
function hero(){const y=hero0?hero0.g.rotation.y:0;if(hero0)disposeObj(hero0.g);hero0=makeHero(pick.cls,pick.color);hero0.g.position.set(6,heightAt(6,-46),-46);hero0.g.rotation.y=y;scene.add(hero0.g);}
function titleTick(dt){Mo.tick(hero0,{speed:0,air:false,t:now,dt});hero0.g.rotation.y=Math.PI+.35+Math.sin(now*.5)*.18;t0mon.forEach((m,i)=>animMonster(m,{t:now+i,dt,sp:.5,wind:-1}));}
function titleCam(){const p=hero0.g.position,wide=VW>820;if(wide){camera.position.set(p.x-.6+Math.sin(now*.2)*.25,p.y+1.5,p.z-5.6);camera.lookAt(p.x-1.7,p.y+1.75,p.z);}else{camera.position.set(p.x,p.y+1.7,p.z-7.5);camera.lookAt(p.x,p.y-1.2,p.z);}}
function toTitle(){play=false;S=null;Save.cur=null;Net.enter(null);wipeActors();if(me.hero)disposeObj(me.hero.g);me.hero=null;document.body.classList.add('title');$('#talk').hidden=true;talkQ=null;buildWorld('mars');if(W.shield)W.shield.visible=true;hero();
  t0mon.forEach(m=>disposeObj(m.g));t0mon=[[9.4,-39.5,21],[2.2,-37,5],[13,-33,48],[5.6,-31,1234]].map(([x,z,s])=>{const o=makeMonster(s,'mars',monSpec(s,2,'mars'));o.g.position.set(x,heightAt(x,z),z);o.g.rotation.y=Math.PI+.2;scene.add(o.g);return o;});showLast();}
function showLast(){const c=Save.last(),b=$('#contBox');b.hidden=!c;if(c){const s=fixSave(Save.all()[c]);$('#contBtn').textContent=`繼續：${s.nick}（${s.lv} 級）`;$('#contBtn').onclick=()=>enter(c,s);}}
function enter(c,s){t0mon.forEach(m=>disposeObj(m.g));t0mon=[];disposeObj(hero0.g);begin(c,s);}
function group(box,list,key,make){const d=$(box);d.replaceChildren(...list.map(v=>{const b=el('button');b.type='button';make(b,v);b.setAttribute('aria-pressed',pick[key]===v.id);b.onclick=()=>{pick[key]=v.id;[...d.children].forEach(x=>x.setAttribute('aria-pressed',x===b));if(key!=='grade')hero();sfx.start();sfx.play('ui');};return b;}));}
group('#clsPick',Object.keys(CLASSES).map(id=>({id})),'cls',(b,v)=>{const c=CLASSES[v.id];b.append(el('b','',c.name),el('i','',c.tag),el('span','',c.desc));});
group('#colPick',COLORS.map(id=>({id})),'color',(b,v)=>{b.style.background=v.id;b.setAttribute('aria-label','顏色 '+(COLORS.indexOf(v.id)+1));});
group('#grPick',GRADES.map(g=>({id:g[0],n:g[1]})),'grade',(b,v)=>b.textContent=v.n);
/* 模型下載完，標題畫面馬上換；已經在遊戲裡就重新整理場景上的角色 */
function restyle(){if(!play){toTitle();return;}disposeObj(me.hero.g);me.hero=makeHero(S.cls,S.color);scene.add(me.hero.g);goZone(W.id,S.cp.z===W.id?S.cp.b||0:0);}
/* 標題畫面的音樂開關 */
function musBtn(){$('#musBtn').textContent=music.on&&sfx.on?'關掉音樂':'打開音樂';}
$('#musBtn').onclick=()=>{const was=music.on&&sfx.on;if(!sfx.on)sfx.toggle();if(music.on===was)music.toggle();sfx.start();musBtn();};musBtn();
$('#lookPick').replaceChildren(...STYLES.map(v=>{const b=el('button');b.type='button';b.dataset.id=v.id;b.disabled=!v.img;b.append(el('b','',v.name),el('i','',v.img?v.desc:'準備中'));b.setAttribute('aria-pressed',Style.cur===v.id);
  b.onclick=()=>{if(Style.cur===v.id)return;Style.set(v.id);Style.save();dropTex();Art.drop();Bl.drop();Style.load(restyle);Bl.start(restyle);music.sync();[...$('#lookPick').children].forEach(x=>x.setAttribute('aria-pressed',x===b));toTitle();sfx.start();sfx.play('ui');};return b;}));
const tab=n=>{$('#tabNew').setAttribute('aria-pressed',n);$('#tabCode').setAttribute('aria-pressed',!n);$('#newForm').hidden=!n;$('#codeForm').hidden=n;};
$('#howBtn').onclick=helpUI;$('#tabNew').onclick=()=>tab(true);$('#tabCode').onclick=()=>tab(false);
$('#newForm').onsubmit=e=>{e.preventDefault();const n=cleanNick($('#nick').value),m=$('#newMsg');if([...n].length<2){m.textContent='暱稱要 2 到 8 個字';return;}if(!pick.grade){m.textContent='選一下你現在讀國小、國中還是高中以上，題目會配合難度';return;}m.textContent='';document.activeElement.blur();enter(Save.newCode(),newSave(n,pick.cls,pick.color,pick.grade));};
let foundS=null;
$('#code').oninput=()=>{foundS=null;$('#found').hidden=true;$('#codeBtn').textContent='找出我的存檔';$('#codeMsg').textContent='';};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const c=normCode($('#code').value),m=$('#codeMsg'),b=$('#codeBtn');if(c.length!==6){m.textContent='接續碼是 6 個英文或數字';return;}
  if(foundS){document.activeElement.blur();enter(c,foundS);return;}b.disabled=true;b.textContent='尋找中…';const r=await Save.find(c);b.disabled=false;
  if(!r.save){b.textContent='找出我的存檔';m.textContent=r.err?'雲端存檔現在連不上，等一下再試':r.cloud?'找不到這組接續碼，請檢查有沒有抄錯':'這台裝置上沒有這組接續碼，這個頁面也沒有連上雲端存檔';return;}
  foundS=r.save;const f=$('#found');f.hidden=false;f.textContent=`${foundS.nick}，${CLASSES[foundS.cls].name} ${foundS.lv} 級，在${ZONES[foundS.cp.z].name}。是你嗎？`;b.textContent='是我，繼續冒險';};
$('#help').innerHTML=touch?'':'<kbd>W A S D</kbd> 走路　<kbd>空白</kbd> 跳<br><kbd>滑鼠</kbd> 轉鏡頭　<kbd>左鍵</kbd> 攻擊<br><kbd>E</kbd> 互動　<kbd>Esc</kbd> 放開滑鼠<br>再按一次 <kbd>Esc</kbd> 看完整操作';
Save.onState=()=>{};Save.init();Net.init(()=>{});
Style.load(restyle);Bl.start(restyle);size();toTitle();requestAnimationFrame(t=>{last=t;frame(t);});
