/* 多人連線。每個人只廣播「自己現在的樣子」，每顆星球是一個房間。
   三種線路，外面用起來都一樣：
   1. claude.ai 頁面：用平台的即時房間
   2. 自己架的伺服器：設定 window.STAR_WS='wss://…'（只負責在同一個房間內轉發，格式見 WsLine）
   3. 都沒有：同一台電腦的不同分頁互相看得到（方便測試） */
const Net={line:null,mode:'solo',me:'',state:{},room:null,zone:null,
  async init(onMode){
    this.onMode=onMode;const c=self.claude;
    if(self.STAR_WS)this.set(new WsLine(self.STAR_WS),'solo');
    else if(c&&c.use){const r=await c.use('room').catch(()=>null);if(r){const l=new RoomLine(r);this.set(l,'online');r.onConnection&&r.onConnection(k=>{this.mode=k?'online':'solo';onMode(this.mode);},()=>{this.mode='solo';onMode('solo');});}}
    else if(self.BroadcastChannel)this.set(new TabLine(),'tabs');
    onMode(this.mode);},
  set(l,m){this.line=l;this.mode=m;if(this.zone)l.enter(this.zone,this.state);},
  enter(z){this.zone=z;this.state={};if(this.line)this.line.enter(z,this.state);},
  send(p){Object.assign(this.state,p);if(this.line)this.line.send(p,this.state);},
  /* 同一顆星球上的其他人：[{id,p}] */
  peers(){return this.line?this.line.peers(this.zone):[];},
  myId(){return this.line?this.line.id():'me';}};

class RoomLine{
  constructor(r){this.lobby=r;this.r=r;this.n=0;}
  id(){const m=this.r.peers().find(p=>p.sameTab);return m?m.peer:'~';}
  async enter(z,st){const n=++this.n,old=this.r;
    if(old!==this.lobby&&old.leave)old.leave().catch(()=>{});this.r=this.lobby;this.wipe();if(!z)return;
    try{const q=await this.lobby.join('star-'+z);if(n!==this.n){q.leave().catch(()=>{});return;}this.wipe();this.r=q;this.r.presence({...Net.state,z}).catch(()=>{});}
    catch(e){if(n===this.n)this.lobby.presence({...Net.state,z}).catch(()=>{});}}
  wipe(){const p=this.lobby.peers().find(q=>q.sameTab);if(!p)return;const o={};for(const k in p.presence)o[k]=null;if(Object.keys(o).length)this.lobby.presence(o).catch(()=>{});}
  send(p){this.r.presence({...p,z:Net.zone}).catch(()=>{});}
  peers(z){return this.r.peers().filter(p=>!p.sameTab&&p.kind!=='agent'&&p.presence&&p.presence.z===z&&p.presence.c).map(p=>({id:p.peer,p:p.presence}));}
}
/* 收發完整狀態的共用部分 */
class StateLine{
  constructor(){this.me=Math.random().toString(36).slice(2,12);this.map=new Map();setInterval(()=>{const t=Date.now();for(const[k,v]of this.map)if(t-v.t>4000)this.map.delete(k);if(Net.zone)this.post();},1000);}
  id(){return this.me;}
  enter(){this.post();}
  send(p,st){this.st=st;this.post();}
  post(){this.out({i:this.me,z:Net.zone,p:Net.state});}
  got(m){if(!m||typeof m!=='object'||m.i===this.me||typeof m.i!=='string')return;if(m.x){this.map.delete(m.i);return;}if(m.p&&typeof m.p==='object')this.map.set(m.i,{t:Date.now(),z:m.z,p:m.p});}
  peers(z){const o=[];for(const[id,v]of this.map)if(v.z===z&&v.p.c)o.push({id,p:v.p});return o;}
}
class TabLine extends StateLine{constructor(){super();this.ch=new BroadcastChannel('star-core');this.ch.onmessage=e=>this.got(e.data);addEventListener('pagehide',()=>this.ch.postMessage({i:this.me,x:1}));}out(m){this.ch.postMessage(m);}}
/* 連線伺服器：每顆星球一個房間，滿了就換下一間（?z=星球&n=第幾間）。一秒最多送 8 次 */
class WsLine extends StateLine{constructor(u){super();this.u=u;this.n=1;this.try=0;addEventListener('pagehide',()=>this.w&&this.w.close());}
  enter(z){if(z===this.z){this.post();return;}this.z=z;this.n=1;this.try=0;this.map.clear();this.shut();if(z)this.open();}
  shut(){clearTimeout(this.tm);const w=this.w;this.w=null;if(w){w.onclose=w.onmessage=w.onopen=null;w.close();}}
  on(m){if(Net.mode!==m){Net.mode=m;Net.onMode(m);}}
  open(){const w=this.w=new WebSocket(`${this.u}?z=${this.z}&n=${this.n}`);
    w.onmessage=e=>{try{this.got(JSON.parse(e.data));}catch(_){}};w.onopen=()=>{this.on('online');this.post();};
    w.onclose=e=>{this.w=null;this.map.clear();const full=e.code===4001&&this.n<9;if(full)this.n++;else{this.on('solo');this.try++;}this.tm=setTimeout(()=>{if(this.z)this.open();},full?50:Math.min(30000,1500*2**this.try));if(e.code===1000)this.try=0;};}
  post(){if(this.wait)return;const d=125-(Date.now()-(this.at||0));if(d>0){this.wait=setTimeout(()=>{this.wait=0;this.post();},d);return;}this.at=Date.now();if(Net.zone)this.out({i:this.me,z:Net.zone,p:Net.state});}
  out(m){if(this.w&&this.w.readyState===1)this.w.send(JSON.stringify(m));}}

/* 存檔：先存在這台裝置；頁面有雲端資料庫時，再用接續碼的雜湊值存一份，換裝置可以接回 */
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const normCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fmtCode=c=>c.slice(0,3)+'-'+c.slice(3);
const Save={db:null,ready:null,cloud:'off',cur:null,code:null,tm:0,onState(){},
  init(){this.ready=(async()=>{const c=self.claude;if(!(c&&c.use))return;const d=await c.use('db').catch(()=>null);if(d){this.db=d;this.cloud='on';this.onState();}})();},
  all(){try{const o=JSON.parse(localStorage.getItem('star-core-saves'));return o&&typeof o==='object'?o:{};}catch(e){return{};}},
  put(o){try{localStorage.setItem('star-core-saves',JSON.stringify(o));return true;}catch(e){return false;}},
  last(){try{const c=localStorage.getItem('star-core-last');return c&&this.all()[c]?c:null;}catch(e){return null;}},
  newCode(){const a=new Uint32Array(6);crypto.getRandomValues(a);return[...a].map(v=>ABC[v%ABC.length]).join('');},
  async key(code){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('star-core:'+code));return[...new Uint8Array(b)].slice(0,16).map(v=>v.toString(16).padStart(2,'0')).join('');},
  begin(code,data){this.code=code;this.cur=data;try{localStorage.setItem('star-core-last',code);}catch(e){}this.local();},
  local(){if(!this.cur)return false;this.cur.t=Date.now();const o=this.all();o[this.code]=this.cur;return this.put(o);},
  /* 一次只寫一份，連續存檔會合併 */
  touch(now){const ok=this.local();if(!this.db)return ok;clearTimeout(this.tm);this.tm=setTimeout(()=>this.push(),now?50:4000);return ok;},
  async push(){if(this.busy){this.again=true;return;}this.busy=true;try{await this.db.doc('saves/'+await this.key(this.code)).set(JSON.parse(JSON.stringify(this.cur)));this.cloud='ok';}catch(e){this.cloud='fail';}this.busy=false;this.onState();if(this.again){this.again=false;this.push();}},
  async find(code){const a=this.all()[code]||null;let b=null,err=false;
    if(this.ready)await Promise.race([this.ready,new Promise(r=>setTimeout(r,6000))]);
    if(this.db){try{const s=await Promise.race([this.db.doc('saves/'+await this.key(code)).get(),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),8000))]);if(s.exists)b=JSON.parse(JSON.stringify(s.data()));}catch(e){err=true;}}
    const s=a&&b?(a.t>=b.t?a:b):a||b;return{save:s?fixSave(s):null,err,cloud:!!this.db};}};
/* 讀進來的存檔都先檢查一遍 */
function newSave(nick,cls,color,grade){return{v:1,nick,cls,color,grade,lv:1,xp:0,eq:{},inv:[],q:{},cp:{z:'hub',b:0},on:{},seen:{},right:0,wrong:0,streak:0,pot:3,kills:0,story:0,end:0,t:0};}
function fixItem(i){if(!i||!has(SLOT,i.s))return null;const o={s:i.s,r:num(i.r,0,3)|0,l:num(i.l,1,30,1)|0,i:String(i.i||Math.random()).slice(0,12),n:String(i.n||SLOT[i.s]).slice(0,16)};if(i.s==='w')o.atk=num(i.atk,0,200);if(i.s==='a'){o.def=num(i.def,0,200);o.hp=num(i.hp,0,900);}if(i.s==='c'){o.k=has(CHIPS,i.k)?i.k:'crit';o.v=num(i.v,0,150);}return o;}
function fixSave(s){const n=newSave(cleanNick(s.nick)||'旅人',has(CLASSES,s.cls)?s.cls:'blade',COLORS.includes(s.color)?s.color:COLORS[0],GRADES.some(g=>g[0]===s.grade)?s.grade:'j');
  n.lv=num(s.lv,1,MAXLV,1)|0;n.xp=num(s.xp,0,1e6)|0;['right','wrong','streak','kills'].forEach(k=>n[k]=num(s[k],0,1e6)|0);n.pot=num(s.pot,0,9)|0;n.story=num(s.story,0,1);n.end=num(s.end,0,1);n.t=num(s.t,0,1e14);
  if(Array.isArray(s.inv))n.inv=s.inv.map(fixItem).filter(Boolean).slice(0,24);for(const k in SLOT){const i=fixItem((s.eq||{})[k]);if(i&&i.s===k)n.eq[k]=i;}
  for(const z of ZORDER){const q=(s.q||{})[z];if(q)n.q[z]={k:num(q.k,0,1e5)|0,s:num(q.s,0,1e5)|0,b:num(q.b,0,1e5)|0};const o=(s.on||{})[z];if(Array.isArray(o))n.on[z]=o.map(v=>num(v,0,2)|0);}
  if(s.cp&&has(ZONES,s.cp.z))n.cp={z:s.cp.z,b:num(s.cp.b,0,ZONES[s.cp.z].beacons.length-1)|0};
  for(const k in(s.seen||{}))if(/^q\d{1,3}$/.test(k))n.seen[k]=num(s.seen[k],0,2)|0;return n;}
const cleanNick=s=>[...String(s||'').normalize('NFKC').replace(/[\p{C}\p{Z}<>&"'`\\]/gu,'')].slice(0,8).join('');
