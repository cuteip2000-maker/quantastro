/* 多人連線。每個人只廣播「自己現在的樣子」，每個房號是一個房間。做法和太空派對闖關相同，三種線路：
   1. claude.ai 頁面：平台的即時房間
   2. 自己架的轉發伺服器：設定 window.ESCAPE_WS='wss://…'
   3. 都沒有：同一台電腦的不同分頁互相看得到（方便測試） */
const Net={line:null,mode:'solo',state:{},room:null,onMode(){},ready:null,
  init(){return this.ready=(async()=>{const c=self.claude;
    if(self.ESCAPE_WS)this.line=new WsLine(self.ESCAPE_WS);
    else if(c&&c.use){const r=await c.use('room').catch(()=>null);if(r){this.line=new RoomLine(r);this.mode='online';r.onConnection(k=>{this.mode=k?'online':'solo';this.onMode();},()=>{this.mode='solo';this.onMode();});}}
    else if(self.BroadcastChannel){this.line=new TabLine();this.mode='tabs';}
    this.onMode();if(this.line&&this.room)this.line.enter(this.room);})();},
  enter(z){this.room=z;if(this.line)this.line.enter(z);},
  send(p){Object.assign(this.state,p);if(this.line&&this.room)this.line.send();},
  peers(){return this.line&&this.room?this.line.peers():[];},
  id(){return this.line?this.line.id():'me';}};
class RoomLine{
  constructor(r){this.lobby=r;this.r=null;this.n=0;}
  id(){const m=this.lobby.peers().find(p=>p.sameTab);return m?m.peer:'~';}
  async enter(z){const n=++this.n,old=this.r;this.r=null;if(old)old.leave().catch(()=>{});if(!z)return;
    try{const q=await this.lobby.join('escape-'+z);if(n!==this.n){q.leave().catch(()=>{});return;}this.r=q;this.send();}
    catch(e){if(n===this.n){Net.mode='solo';Net.onMode();setTimeout(()=>{if(n===this.n)this.enter(z);},4000);}return;}
    Net.mode='online';Net.onMode();}
  send(){if(this.r)this.r.presence({...Net.state}).catch(()=>{});}
  peers(){return this.r?this.r.peers().filter(p=>!p.sameTab&&p.kind!=='agent'&&p.presence&&p.presence.n).map(p=>({id:p.peer,p:p.presence})):[];}}
class StateLine{
  constructor(){this.me=Math.random().toString(36).slice(2,12);this.map=new Map();setInterval(()=>{const t=Date.now();for(const[k,v]of this.map)if(t-v.t>5000)this.map.delete(k);if(this.z)this.send();},1000);addEventListener('pagehide',()=>this.bye());}
  id(){return this.me;}
  got(m){if(!m||typeof m!=='object'||m.i===this.me||typeof m.i!=='string'||(m.z!==(this.key||this.z)&&!m.x))return;if(m.x)this.map.delete(m.i);else if(m.p&&typeof m.p==='object')this.map.set(m.i,{t:Date.now(),p:m.p});}
  peers(){return[...this.map].filter(([,v])=>v.p.n).map(([id,v])=>({id,p:v.p}));}
  send(){this.out({i:this.me,z:this.key||this.z,p:Net.state});}bye(){if(this.z)this.out({i:this.me,z:this.z,x:1});}}
class TabLine extends StateLine{constructor(){super();this.ch=new BroadcastChannel('space-escape');this.ch.onmessage=e=>this.got(e.data);}
  enter(z){this.bye();this.map.clear();this.z=z;if(z)this.send();}out(m){this.ch.postMessage(m);}}
class WsLine extends StateLine{constructor(u){super();this.u=u;this.try=0;this.key='escape';}
  bye(){if(this.w){this.w.onclose=null;this.w.close();this.w=null;}}
  enter(z){this.bye();clearTimeout(this.tm);this.map.clear();this.z=z;this.try=0;if(z)this.open();}
  on(m){if(Net.mode!==m){Net.mode=m;Net.onMode();}}
  open(){const w=this.w=new WebSocket(`${this.u}?z=escape&n=${this.z}`);w.onmessage=e=>{try{const m=JSON.parse(e.data);if(m&&Array.isArray(m.b))m.b.forEach(x=>this.got(x));else this.got(m);}catch(_){}};w.onopen=()=>{this.last='';this.send();setTimeout(()=>{if(this.w===w){this.try=0;this.on('online');}},400);};
    w.onclose=e=>{this.w=null;this.map.clear();const full=e.code===4001;this.on(full?'full':'solo');this.tm=setTimeout(()=>{if(this.z)this.open();},full?8000:Math.min(30000,1500*2**this.try++));};}
  /* 沒有變化就一秒只送一次，省流量 */
  out(m){if(!this.w||this.w.readyState!==1)return;const s=JSON.stringify(m),t=Date.now();if(s===this.last&&t-this.at<950)return;this.last=s;this.at=t;this.w.send(s);}}
