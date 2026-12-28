// Entry flight of one craft: point mass over a round turning Earth. Air: US Standard Atmosphere 1976, extended above 86 km.
const G0=9.80665,MU=3.986004e14,RE=6371008.8;
const LAY=[[0,288.15,-6.5e-3,101325],[11e3,216.65,0,22632.06],[20e3,216.65,1e-3,5474.889],[32e3,228.65,2.8e-3,868.0187],[47e3,270.65,0,110.9063],[51e3,270.65,-2.8e-3,66.93887],[71e3,214.65,-2e-3,3.95642]];
const HI=[[86,6.958e-6,186.9],[90,3.416e-6,186.9],[95,1.393e-6,188.4],[100,5.604e-7,195.1],[105,2.325e-7,208.8],[110,9.708e-8,240],[115,4.289e-8,300],[120,2.222e-8,360],[130,8.152e-9,469],[140,3.831e-9,560],[160,1.233e-9,696]];
export function air(z){const h=z/1000;if(h<86){const H=6356766*z/(6356766+z);let L=LAY[0];for(const l of LAY)if(H>=l[0])L=l;const[b,T,a,P]=L,t=T+a*(H-b),p=a?P*Math.pow(T/t,.0341632/a):P*Math.exp(-.0341632*(H-b)/T);return{r:p/287.053/t,T:t}}
  let i=0;while(i<HI.length-2&&HI[i+1][0]<h)i++;const A=HI[i],B=HI[i+1],k=(h-A[0])/(B[0]-A[0]);return{r:A[1]*Math.pow(B[1]/A[1],k),T:A[2]+(B[2]-A[2])*Math.min(1,k)}}
const at=(P,x)=>{if(typeof P==='number')return P;if(x<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(x<=P[i][0]){const a=P[i-1],b=P[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return P[P.length-1][1]};
// convective (Sutton-Graves) plus, for returns from deep space, radiative heating (Tauber-Sutton); W/m2
const FV=[[9000,1.5],[9250,4.3],[9500,9.7],[9750,19.5],[10000,35],[10250,55],[10500,81],[10750,115],[11000,151],[11500,238],[12000,359],[12500,495],[13000,660],[13500,850]];
export function heat(r,V,Rn){const c=1.7415e-4*Math.sqrt(r/Rn)*V**3;let q=0;if(V>9000&&r>1e-7){const a=Math.min(1,1.072e6*Math.pow(V,-1.88)*Math.pow(r,-.325));q=4.736e4*Math.pow(Rn,a)*Math.pow(r,1.22)*at(FV,V)*1e4}return[c,q]}
// c: m kg, S m2, cd (number or [[km/s,cd]...]), ld, u (share of lift pointing up against speed km/s) or drag (m/s2 wanted against speed), v0 m/s over the ground, g0 deg, h0 m, W: m/s the air turns with the Earth along the track, end km
export function fly(c,out=.5){let V=c.v0,g=-c.g0*Math.PI/180,h=c.h0,s=0,t=0,q=0;const dt=.05,O=[],W=c.W??0,n=Math.round(out/dt);let I=0,ub=1;
  const D=(V,g,h)=>{const A=air(h),k=V/1000,d=.5*A.r*V*V*c.S/c.m*at(c.cd,k),r=RE+h,ld=at(c.ld||0,k);if(c.drag){const w=at(c.drag,k);const hd=V*Math.sin(g);const tgt=c.gt?at(c.gt,k):0;ub=Math.min(c.umax??1,Math.max(c.umin??-.3,(c.kb??.5)+ (w-d)*(-(c.kd??.08))+ -hd*(c.kh??.006)-tgt))}else ub=at(c.u??1,k);
    const G=MU/r/r,U=V+W;return[-d-G*Math.sin(g),(d*ld*ub-(G-U*U/r)*Math.cos(g))/Math.max(V,1),V*Math.sin(g),V*Math.cos(g)*RE/r,d,d*Math.hypot(1,ld),A]};
  for(let i=0;;i++){const a=D(V,g,h);if(i%n===0){const[qc,qr]=heat(a[6].r,V,c.Rn);O.push([t,h/1000,V/1000,g*180/Math.PI,s/1000,a[5]/G0,qc/1e4,qr/1e4,V/Math.sqrt(1.4*287.05*a[6].T),ub])}
    if(h<c.end*1000||t>4000||(c.endV&&V<c.endV&&h<(c.endH??1e9)))break;const b=D(V+a[0]*dt/2,g+a[1]*dt/2,h+a[2]*dt/2);V+=b[0]*dt;g+=b[1]*dt;h+=b[2]*dt;s+=b[3]*dt;t+=dt;if(h>4e5||!Number.isFinite(V))break}
  return O}
export const summary=O=>{const m=(k)=>O.reduce((a,b)=>b[k]>a[k]?b:a),G=m(5);let Q=O.reduce((a,b)=>b[6]+b[7]>a[6]+a[7]?b:a),J=0;for(const o of O)J+=(o[6]+o[7])*(O[1][0]-O[0][0]);const e=O[O.length-1];return{g:+G[5].toFixed(2),gh:+G[1].toFixed(1),gt:G[0],q:Math.round(Q[6]+Q[7]),qc:Math.round(Q[6]),qh:+Q[1].toFixed(1),T:Math.round(Math.pow((Q[6]+Q[7])*1e4/(.85*5.67e-8),.25)-273),J:Math.round(J),range:Math.round(e[4]),t:Math.round(e[0]),vend:Math.round(e[2]*1000),hend:+e[1].toFixed(1),hmin:0}};
