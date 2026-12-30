window.expedition=(()=>{
const group=(p=scene)=>{let g=new T.Group();p.add(g);return g};
const box=(p,c,...args)=>part(p,cube,c,...args),oval=(p,c,...args)=>part(p,orb,c,...args);
const pipe=(p,c,a,b,r)=>tube(p,c,a,b,r);
const white=0xe6eced,navy=0x192637,amber=0xff6118,teal=0x11c5b1,alloy=0xa4b1bc,rubber=0x151a21;
const root=group(),chassis=[group(root),group(root),group(root)],wheels=[],legs=[];
const [cycle,ski,luge]=chassis;

const ice=0x74fff0,ink=0x101a31,coral=0xff4414,acid=0xdbff39,pearl=0xf2f6ff;
const hoop=new T.TorusGeometry(.318,.055,14,52);
// Cross sections from nose to tail, or waist to collar
function shell(parent,color,rows,upright=false,n=12){
 const points=[],idx=[];
 rows.forEach(([l,w,h,c],j)=>{
 for(let k=0;k<n;k++){
 const a=(k+.5)*2*PI/n,x=w*cos(a),y=c+h*sin(a);
 points.push(...(upright?[x,l,-y]:[x,y,l]));
 if(j){const p=(j-1)*n+k,q=(j-1)*n+(k+1)%n;idx.push(p,q,p+n,q,q+n,p+n)}
 }});
 const last=(rows.length-1)*n;
 for(let k=1;k<n-1;k++)idx.push(0,k+1,k,last,last+k,last+k+1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();
 const m=M(color).clone();m.roughness=upright?.68:.29;
 return mesh(g,m,parent)
}
function lightStrip(parent,a,b,r,color=0xff2133){
 const strip=tube(parent,color,a,b,r);strip.material=M(color).clone();strip.material.emissive.setHex(color);strip.material.emissiveIntensity=1.7
}

for(const z of [-.65,.65]){
let wheel=group(cycle);wheel.position.set(0,.37,z);wheels.push(wheel);

mesh(hoop,M(rubber),wheel).rotation.y=PI/2;
const tread=new T.InstancedMesh(cube,M(0x232833),96),pad=new T.Object3D();
for(let j=0;j<96;j++){
 let a=j*PI/48,s=j%2?1:-1;pad.position.set(s*.024,.371*cos(a),.371*sin(a));pad.rotation.set(a,s*.42,s*-.23);pad.scale.set(.06,.014,.035);pad.updateMatrix();tread.setMatrixAt(j,pad.matrix)
}
wheel.add(tread);
for(let side of [-1,1]){
let stripe=mesh(new T.TorusGeometry(.303,.005,5,48),M(acid),wheel);stripe.rotation.y=PI/2;stripe.position.x=side*.054;
}
let rotor=mesh(new T.TorusGeometry(.096,.012,6,24),M(alloy),wheel);rotor.position.x=-.065;rotor.rotation.y=PI/2;

mesh(new T.TorusGeometry(.273,.012,6,32),M(alloy),wheel).rotation.y=PI/2;
for(let j=0;j<9;j++){let a=j*PI/9;pipe(wheel,metal,[0,.27*cos(a),.27*sin(a)],[0,-.27*cos(a),-.27*sin(a)],.004)}
pipe(wheel,metal,[-.09,0,0],[.09,0,0],.048);
}
for(let s of [-1,1]){
let rear=[s*.079,.37,.65],hub=[0,.38,.05];
pipe(cycle,teal,rear,hub,.026);pipe(cycle,teal,rear,[0,.85,.19],.022);
pipe(cycle,black,[s*.078,.37,-.65],[s*.078,.93,-.48],.035);
pipe(cycle,gold,[s*.078,.6,-.58],[s*.078,1.04,-.46],.025);
pipe(cycle,teal,hub,[0,1.02,-.46],.046);
pipe(cycle,teal,[0,.85,.19],[0,1.02,-.46],.034);
pipe(cycle,black,hub,[0,1,.22],.032);
for(let [o,c,l] of [[ski,amber,.46],[luge,blue,.33]]){
rod(o,rubber,.059,[s*l,.075,.94],[s*l,.075,0],[s*l,.08,-1.02],[s*l,.22,-1.26]);
rod(o,c,.043,[s*l,.118,.94],[s*l,.118,0],[s*l,.12,-1.02],[s*l,.26,-1.26]);
for(let z of [-.68,.52])pipe(o,alloy,[s*l,.12,z],[s*.16,.42,z*.85],.033);
}

tube(cycle,acid,[s*.08,.37,.65],[s*.085,.66,.39],.022,.032);
tube(cycle,ink,[s*.08,.65,.39],[s*.07,.84,.19],.039,.024);
if(s>0)pipe(cycle,alloy,[.092,.42,.65],[.092,.487,.05],.009);
if(s>0)pipe(cycle,alloy,[.092,.32,.65],[.092,.275,.05],.009);
let fair=shell(ski,coral,[[-1.19,.035,.04,.55],[-.73,.22,.29,.61],[-.26,.17,.21,.55],[.28,.085,.095,.43]],false,8);fair.position.x=s*.276;
box(ski,alloy,s*.31,.38,.18,.15,.07,1.02);
for(let j=0;j<4;j++)box(ski,ink,s*.445,.65,-.74+j*.085,.035,.17,.037).rotation.x=.36;
let fin=shell(luge,0x0743cc,[[-1.2,.02,.03,.24],[-.7,.094,.144,.28],[.25,.124,.213,.34],[.83,.111,.18,.39],[1.11,.054,.097,.48]],false,8);fin.position.x=s*.31;
rod(luge,ice,.023,[s*.37,.38,-.72],[s*.38,.528,.25],[s*.38,.557,.86],[s*.34,.564,1.1]);
lightStrip(luge,[s*.29,.45,1.116],[s*.35,.525,1.116],.018,ice);
}
oval(cycle,rubber,0,.985,.22,.125,.054,.195);
lightStrip(cycle,[-.06,.958,.367],[.06,.958,.367],.021);
tube(cycle,ink,[0,.38,.05],[0,.954,-.4],.056,.074);
tube(cycle,acid,[0,.56,-.09],[0,.85,-.32],.069,.079);
for(let [z,y,r] of [[.65,.37,.05],[.05,.38,.106]])tube(cycle,metal,[.078,y,z],[.104,y,z],r);
box(ski,rubber,0,.207,.24,.46,.32,1.54);
for(let j=0;j<6;j++)box(ski,metal,0,.085+j*.051,1.02,.46,.022,.044);
shell(ski,ink,[[-1.19,.12,.09,.47],[-.65,.404,.33,.55],[.34,.37,.24,.53],[1.09,.245,.097,.55]],false,8);
shell(ski,coral,[[.14,.33,.105,.55],[.76,.397,.156,.612],[1.14,.315,.09,.67]],false,8);
shell(ski,0x212536,[[-.49,.125,.08,.82],[0,.25,.132,.78],[.56,.228,.113,.778],[.85,.157,.065,.777]]);
shell(ski,0x17364e,[[-.96,.27,.03,.817],[-.69,.377,.117,.99],[-.57,.323,.036,1.154]],false,8);
for(let s of [-1,1]){
 lightStrip(ski,[s*.02,.649,1.15],[s*.25,.706,1.15],.024);
 pipe(ski,ink,[s*.33,.54,.48],[s*.28,.5,1.13],.036);
 tube(ski,alloy,[s*.25,.49,.84],[s*.25,.488,1.162],.068);
 tube(ski,black,[s*.25,.488,1.16],[s*.25,.488,1.173],.049);
}
shell(luge,0x0e2557,[[-1.32,.075,.042,.34],[-.88,.38,.128,.26],[.42,.39,.122,.26],[1.14,.27,.092,.308]]);
shell(luge,pearl,[[.46,.26,.042,.329],[.98,.32,.074,.38],[1.17,.265,.053,.422]],false,8);
lightStrip(luge,[-.186,.418,1.178],[.186,.418,1.178],.013);

for(let s of [-1,1]){
  rod(luge,ink,.017,[s*.16,.39,.61],[s*.17,.454,.98],[s*.16,.469,1.17]);
  rod(ski,ink,.02,[s*.182,.717,.9],[s*.158,.747,1.058],[s*.141,.75,1.135]);
}
for(let k=0;k<4;k++){
 box(luge,ink,0,.443+k*.01,.89+k*.074,.206-k*.022,.016,.036).rotation.x=-.12;
}
const body=group(root),torso=group(body),helmet=group(torso);
helmet.position.set(0,.54,-.025);

const racingSuit=shell(torso,coral,[[.034,.161,.122,0],[.15,.166,.126,0],[.3,.203,.143,.008],[.42,.247,.137,.014],[.48,.21,.122,.019],[.524,.101,.091,.018]],true,20);
shell(torso,ink,[[-.064,.143,.112,0],[.02,.197,.153,0],[.132,.173,.136,0],[.18,.171,.134,0]],true,20);
shell(torso,pearl,[[.164,.176,.14,0],[.186,.178,.14,0]],true,20);
tube(torso,ink,[0,.484,-.02],[0,.623,-.029],.109,.089);
const tex=document.createElement('canvas');tex.width=384;tex.height=384;
let ctx=tex.getContext('2d');ctx.fillStyle='#101b31';ctx.fillRect(0,0,384,384);
ctx.textAlign='center';ctx.fillStyle='#caff35';ctx.font='bold 48px Arial';ctx.fillText('A L T A',192,63);
ctx.fillStyle='#fff';ctx.font='italic 1000 270px Arial';ctx.fillText('07',184,304);
ctx.fillStyle='#caff35';ctx.fillRect(34,334,316,17);
let bibTex=new T.CanvasTexture(tex);bibTex.colorSpace=T.SRGBColorSpace;bibTex.anisotropy=4;
let bib=mesh(new T.CylinderGeometry(.239,.202,.261,24,1,true,-.713,1.426),new T.MeshStandardMaterial({map:bibTex}),torso);
bib.scale.z=.654;bib.position.set(0,.329,.001);
shell(helmet,pearl,[[.543,.113,.143,.041],[.594,.153,.171,.042],[.72,.17,.195,.048],[.79,.142,.153,.047],[.83,.073,.093,.042],[.842,.025,.03,.041]],true,24);
shell(helmet,ink,[[.588,.158,.18,.042],[.635,.166,.19,.043]],true,24);
oval(helmet,0x02688a,0,.674,-.137,.176,.081,.151);
for(let s of [-1,1]){
 oval(torso,ink,s*.198,.406,-.032,.088,.081,.105);
 oval(torso,pearl,s*.202,.436,-.031,.087,.067,.098);
 oval(helmet,ink,s*.155,.647,-.025,.027,.059,.059);
 oval(helmet,acid,s*.177,.647,-.025,.009,.033,.033);
 rod(helmet,ink,.015,[s*.047,.716,.142],[s*.051,.79,.101],[s*.054,.834,.018],[s*.056,.824,-.13]);
 rod(helmet,coral,.018,[s*.118,.705,.093],[s*.105,.777,.059],[s*.09,.808,-.061],[s*.09,.779,-.149]);
}
lightStrip(helmet,[-.046,.61,.139],[.046,.61,.139],.011);

function link(o,c,r){let b=part(o,cyl,c,0,0,0,r,1,r);if(c===coral)b.material=racingSuit.material;return(a,z)=>{let u=new V(...a),w=new V(...z).sub(u);b.position.copy(u.addScaledVector(w,.5));b.scale.y=w.length();b.quaternion.setFromUnitVectors(new V(0,1,0),w.normalize())}}
for(let s of [-1,1]){
const upper=link(body,coral,.073),fore=link(body,ink,.059),thigh=link(body,navy,.093),shin=link(body,0x253954,.068),pedal=link(cycle,metal,.018);
let elbow=oval(body,amber,0,0,0,.078),hand=oval(body,black,0,0,0,.072),knee=oval(body,black,0,0,0,.097),foot=oval(body,black,0,0,0,.084,.064,.148);
for(let i=0;i<3;i++){
let o=chassis[i],height=[1.09,1.04,.58][i],depth=[-.48,-.48,-.34][i];
pipe(o,rubber,[0,height,depth],[s*.42,height,depth+.033],.029);
pipe(o,metal,[0,height,depth],[0,height-.39,depth+.03],.044)
}
let cuff=link(body,pearl,.065),ankle=link(body,acid,.07);
box(foot,pearl,0,-.68,0,1.7,.35,1.78);
legs.push((i,angle)=>{
let h=[s*.366,[1.09,1.04,.58][i]-body.position.y,i===2?-.31:-.447],shoulder=new V(s*.187,.414,-.064).applyMatrix4(torso.matrix).toArray();
let e=[s*.34+(shoulder[0]-s*.187)*.56,.255+(shoulder[1]-.317)*.6,-.266];
cuff(e.map((v,j)=>v*.33+h[j]*.67),e.map((v,j)=>v*.15+h[j]*.85));upper(shoulder,e);fore(e,h);hand.position.set(...h);elbow.position.set(...e);
let f=i===0?[s*.15,.38+s*.159*sin(angle)-body.position.y,.05+s*.159*cos(angle)]:i===1?[s*.305,.45-body.position.y,-.137]:[s*.22,-.175,-.8];
let k=[s*(i===1?.29:.174),i===2?.135:(f[1]+.6)*.46-.14,i===2?-.33:f[2]*.42-.187];
k[0]+=torso.position.x*.45;knee.position.set(...k);foot.position.set(f[0],f[1],f[2]-.025);
thigh([s*.105+torso.position.x,.016,.16],k);shin(k,f);ankle(k.map((v,j)=>v*.27+f[j]*.73),k.map((v,j)=>v*.19+f[j]*.81));
if(!i)pedal([0,.38,.05],[f[0],f[1]+body.position.y,f[2]])
})
}
let shadow=mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x080b15,transparent:true,depthWrite:false,opacity:.38}));
let third=get('-chase')===true;
function label(){$('#view').textContent=third?'切回第一人稱':'切到第三人稱'}
function switchCam(){third=!third;label();dirty=true;try{localStorage.setItem(slug+'-chase',JSON.stringify(third))}catch{}}
label();$('#view').onclick=switchCam;
addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='SELECT')switchCam()});
function chase(d){
let follow=third||dynamics.forced();bars.visible=!follow;root.visible=shadow.visible=follow;
if(!follow)return;
const i=ride.selectedIndex,angle=along(d)*2.69;
chassis.forEach((g,j)=>g.visible=i===j);racingSuit.material.color.setHex([coral,acid,0x1197ff][i]);
let heading=Math.atan((route(d+1)-route(d-1))/2);
let dy=dynamics.report(),y=surface(d,x)+.058;
root.position.set(route(d)+x,y+systems.lift()+air,-d);
root.rotation.set(Math.atan(slope(d))+pitch,-dy.yaw-dy.drift*.32,dy.bank,'YXZ');
let pivot=new V(0,(air||dy.wreck)?[.82,.74,.44][i]:[.085,.18,.086][i],0);root.position.add(pivot).sub(pivot.applyQuaternion(root.quaternion));
if(dy.wreck){let edge=H(route(d)+x,d)-surface(d,x);root.position.y+=edge-(i===0?.30:i===1?.20:.01)*abs(sin(dy.bank));shadow.position.y+=edge;}
shadow.position.set(route(d)+x+.09,y-.005+(dy.wreck?H(route(d)+x,d)-surface(d,x):0),-d);
shadow.rotation.set(Math.atan(slope(d))-PI/2,-heading,0,'YXZ');
shadow.scale.set(i?.5:.32,1.26,1);shadow.material.opacity=.38/(1+air);
body.position.y=[.98,.83,.393][i]+spring*.36+(i===0?(dy.pedalRate?.012*sin(dy.crank*2):0):.008*sin(angle*2));
torso.position.set(-dy.riderRoll*[.10,.29,.14][i],0,.16);
torso.rotation.set(i===2?-.23:-.56,0,dy.riderRoll,'ZXY');
helmet.rotation.z=cl(-.58*(dy.bank+dy.riderRoll),-.29,.29);
torso.updateMatrix();
wheels.forEach((w,i)=>w.rotation.set(-angle,i===0?-turn*.33:0,0,"YXZ"));legs.forEach(fn=>fn(i,dy.crank));
let back=cam.aspect<1?4.68:3.86,b=d-back;
cam.position.set(route(b)+x*(dy.wreck?.43:.74),alt(b)+2.13+(dy.wreck?1.12:0)+air*.71+.04*sin(d*.7),-b);
cam.lookAt(route(d+3.6)+x*.65,alt(d+3.6)+[1.72,1.51,1.19][i]+(dy.wreck?.52:0)+air*.95,-d-3.6);
cam.rotateZ(-turn*.035)
}
const cards=[
['山頂天文台','高山上方的空氣較少，有些山頂也較乾燥。水氣較少，能讓更多紅外線穿過大氣抵達望遠鏡。'],
['電波望遠鏡','巨大的碟面把來自太空的無線電波聚到接收器。天文學家能用它研究人眼看不見的宇宙。'],
['月球登陸艙','1969 年，阿波羅 11 號的鷹號登陸艙降落在月球靜海。離開時只有上升段載著太空人升空。'],
['雷射反射陣列','阿波羅 11 號留下 100 個角反射器。地球上的觀測站測量雷射往返時間，乘上光速再除以二，就能估算距離。'],
['毅力號探測車','毅力號在火星傑澤羅隕石坑探索古代湖泊與河流留下的岩層，尋找過去可能存在微生物的跡象。'],
['機智號直升機','2021 年，機智號在火星完成首次地球以外的動力受控飛行。火星空氣稀薄，它需要非常快速地轉動旋翼才能升空。']
];
let locations=[],rotor;
for(let i=0;i<6;i++){
let o=group(),id=floor(i/2),side=i%2?-1:1,best=Infinity,station;
for(let k=i%2?810:260;k<(i%2?950:400);k+=2){
let m=0;
for(let step of [0,2,-2])m+=abs(H(route(k,id)+side*5.7,k+step,id)-alt(k,id));
let curve=(route(k,id)-route(k-20,id))/20-(route(k-20,id)-route(k-28,id))/8;
m+=abs(curve+side*.17)*20;
if(m<best){best=m;station=k}
}
let d=station;
o.position.set(route(d,id)+side*5.75,alt(d,id)+.77,-d);
o.rotation.y=-side*.57;if(i===4)o.rotation.y=-1.02;
locations.push({o,d,i,id,side});
part(o,cyl,navy,0,-1.62,0,1.86,3.24,1.86);
part(o,cyl,0x27bdb3,0,-.135,0,1.9,.105,1.9);
part(o,cyl,metal,0,-.035,0,1.91,.07,1.91);
if(i===0){
part(o,cyl,white,0,.95,0,1.57,1.9,1.57);
part(o,cyl,navy,0,1.91,0,1.64,.22,1.64);
oval(o,white,0,2,0,1.59,1.61,1.59);
oval(o,navy,0,2.03,0,.48,1.62,1.61);
tube(o,alloy,[0,2.25,0],[0,3.31,1.79],.31,.41);
tube(o,black,[0,3.31,1.78],[0,3.36,1.87],.33,.33);
box(o,metal,0,.61,1.54,.76,1.22,.09)
}else if(i===1){
part(o,cyl,alloy,0,1.37,0,.31,2.74,.31);
let dish=group(o);dish.position.y=2.89;dish.rotation.x=.88;
let bowl=mesh(new T.LatheGeometry(Array.from({length:16},(_,j)=>new T.Vector2(.16*j,.004*j*j)),40),new T.MeshStandardMaterial({color:0xf5f5fa,side:T.DoubleSide}),dish);
for(let a=0;a<6.2;a+=PI/2)pipe(dish,metal,[2.38*cos(a),.89,2.38*sin(a)],[0,2.17,0],.036);
part(dish,cyl,black,0,2.18,0,.18,.27,.18)
}else if(i===2){
part(o,cyl,gold,0,1.17,0,1.18,1.13,1.18);
box(o,white,0,2.24,0,1.78,1.16,1.44);
part(o,cyl,alloy,0,2.92,0,.92,.32,.92);
for(let s of [-1,1]){
box(o,black,s*.42,2.41,.75,.46,.34,.06);
oval(o,alloy,s*.97,2.26,0,.41,.58,.59);
for(let k of [-1,1]){
let q=[s*1.28,.08,k*1.25];pipe(o,gold,[s*.83,1.64,k*.73],q,.064);pipe(o,metal,[s*.4,.87,k*.61],q,.05);
part(o,cyl,gold,...q,.245,.1,.245)
}}
pipe(o,white,[0,3,0],[0,3.95,0],.033);oval(o,white,0,3.83,.01,.41,.38,.11)
}else if(i===3){
let rack=group(o);rack.position.y=1.5;rack.rotation.x=-.55;
box(rack,alloy,0,0,0,2.59,2.59,.18);
let beads=new T.InstancedMesh(cyl,M(0x70dbff),100),a=new T.Object3D();
for(let j=0;j<100;j++){a.position.set((j%10-4.5)*.244,(floor(j/10)-4.5)*.244,.12);a.rotation.x=PI/2;a.scale.set(.104,.096,.104);a.updateMatrix();beads.setMatrixAt(j,a.matrix)}rack.add(beads);
for(let s of [-1,1])pipe(o,metal,[s,.03,-.84],[s,1.64,0],.078)
}else if(i===4){
box(o,white,0,.94,0,1.68,.58,2.41);
box(o,gold,0,1.27,-.09,1.43,.17,2);
for(let s of [-1,1])for(let z of [-1,0,1]){
tube(o,rubber,[s*.94,.368,z],[s*1.31,.368,z],.371);
tube(o,alloy,[s*1.31,.368,z],[s*1.34,.368,z],.17);pipe(o,metal,[s*.79,1,0],[s*1.06,.368,z],.075)}
pipe(o,white,[.41,1,.74],[.41,2.31,.74],.082);box(o,white,.41,2.26,.74,.82,.38,.48);
for(let x of [.2,.62])tube(o,black,[x,2.26,.97],[x,2.26,1.07],.111);
part(o,cyl,white,-.37,1.53,-.56,.43,.14,.43);
pipe(o,metal,[-.48,.84,1.09],[-.84,1.35,1.38],.1);pipe(o,alloy,[-.84,1.35,1.38],[-.22,.64,1.68],.088)
}else{
box(o,gold,0,.83,0,.78,.61,.71);
for(let s of [-1,1])for(let j of [-1,1])pipe(o,black,[s*.24,.81,j*.2],[s*.9,.015,j*.8],.034);
pipe(o,metal,[0,.98,0],[0,2.36,0],.058);
box(o,0x263653,0,2.37,0,.97,.055,.74);
rotor=group(o);for(let s of [-1,1])box(rotor,black,0,1.81+s*.23,0,3.37,.054,.153).rotation.y=s*.75
}
}
for(let side of [-1,1]){

for(let j=0;j<8;j++)box(ski,0x363d41,side*.198,.08+j*.042,1.042,.047,.017,.05);
}

helmet.children.forEach(mesh=>mesh.position.sub(helmet.position));
const journalBox=$('#journal'),signal=$('#signal');
let found=new Set(get('-discoveries')||[]),flashUntil=0,recent=null;
function journal(){
journalBox.querySelector('summary').textContent='天文探索手冊　'+found.size+' / 6　｜　展開閱讀';
journalBox.querySelector('ol').innerHTML=cards.map(([name,fact],i)=>'<li><strong>'+names[floor(i/2)]+'　'+(found.has(i)?name:'尚未探索')+'</strong><br>'+(found.has(i)?fact:'沿路騎到約 '+Math.round(paths[floor(i/2)][locations[i].d])+' 公尺解鎖')+'</li>').join('')
}
// Clear only decorative hillside rocks around the exhibit pads.
function clearPads(){
for(let [batch,arr] of stoneBatches){
arr.forEach((m,i)=>{
const a=m.elements,d=-a[14],u=a[12]-route(d,0);
if(abs(u)>4&&locations.some(p=>p.id===world.value&&abs(p.d-d)<8&&abs(u-p.side*5.75)<4))batch.setMatrixAt(i,hiddenMatrix)
});batch.instanceMatrix.needsUpdate=true
}
}
const hiddenMatrix=new T.Matrix4().makeTranslation(0,-5000,0);
const nearBatches=scene.children.filter(o=>o.isInstancedMesh&&!stoneBatches.some(([b])=>b===o)).map(batch=>{
let matrices=Array.from({length:batch.count},(_,i)=>{let m=new T.Matrix4();batch.getMatrixAt(i,m);return m});
return {batch,matrices,base:matrices.map(m=>m.clone()),missing:new Set()}
});
function clearView(d){
for(let {batch,matrices,missing} of nearBatches){
matrices.forEach((m,i)=>{
let gap=d+m.elements[14],hide=(third||dynamics.forced())&&gap>.46&&gap<6;
if(hide===missing.has(i))return;
batch.setMatrixAt(i,hide?hiddenMatrix:m);batch.instanceMatrix.needsUpdate=true;
if(hide)missing.add(i);else missing.delete(i)
})
}
}
function reset(){
for(let {batch,base,matrices,missing} of nearBatches){
missing.clear();base.forEach((original,i)=>{let m=matrices[i].copy(original),a=m.elements,d=-a[14];a[12]+=route(d)-route(d,0);a[13]+=alt(d)-alt(d,0);batch.setMatrixAt(i,m)});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere()}
clearPads();signal.hidden=true;recent=null;flashUntil=0;journalBox.open=false;journal()}
function cross(old,d){
for(let p of locations)if(p.id===world.value&&old<p.d&&d>=p.d){
recent=p;flashUntil=time+2.3;
found.add(p.i);try{localStorage.setItem(slug+'-discoveries',JSON.stringify([...found]))}catch{}
}
}
function camera(d){
chase(d);clearView(d);
let next;
for(let p of locations){
let gap=p.d-d;
p.o.visible=world.value===p.id&&gap>-12&&gap<154;
if(p.o.visible&&gap>0&&gap<91)next=p
}
rotor.rotation.y=time*7;
signal.hidden=!(next||recent&&time<flashUntil);
if(next)signal.textContent=(next.side===1?'右側　':'左側　')+cards[next.i][0]+' · '+Math.ceil(along(next.d)-along(d))+' m';
else if(!signal.hidden)signal.textContent='✓ '+cards[recent.i][0]+'　'+found.size+'/6'
}
reset();dirty=true;
return {camera,cross,reset,journal,locations}
})();
