// Shore fossils are a helical gallery rather than more of the same
// horizontal rock. Each screw expands in local boulder volume, with a
// resorbed inner lip, a cut mouth, radial seams, and short bowed flutes.
const {sin,cos,PI,min}=Math, TAU=PI*2;
const pigment=[
  [0x49334e,0x895463,0xba806e,0xe0a883,0xffcd99,0xffe2bd,0x729696],
  [0x362a48,0x79465d,0x9c6e7c,0xdf9d93,0xf4c58f,0xffecd1,0x79aaa4],
  [0x283454,0x405b79,0x648996,0xa3c9c2,0xefd1ae,0xffebd8,0x9cc1b9],
  [0x3b2753,0x64496b,0x866081,0xc395b0,0xecab8e,0xffdfb6,0x94b7ba]
];
const camera=new Map([[128,55],[56317,56207],[90561,90438]]);
// Geometry remains anchored to the road's local frame. Every stipe is
// surveyed across the foot, not translated up from a uniform sea level.
function carina(b,ctx,snap,u,side,x,R,ph,bed,slot){
 const d=ctx.low,base=ctx.road(u,side*x);
 const centreY=base.y+R*(.37+.125*cos(ph))-(slot===1?1.22:0);
 const angle=side*(.28+.27*sin(ph)+[.03,-.69,.74,-.27][slot]);
 const C=cos(angle),S=sin(angle);
 const local=(xx,yy,zz)=>{
  const off=side*(xx*C-zz*S),z=xx*S+zz*C;
  return [base.x+off,centreY+yy,base.z+z];
 };
 const pitch=ph*.143-.20+[.05,-.77,.65,-.38][slot];
 const seam=(q,t,r0=1)=>{
  const a=pitch-1.54+q*TAU*[1.74,1.42,1.89,1.58][slot];
  const rise=.057+.812*q**1.65,w=.07+.168*q;
  const ridges=.904+.092*cos(q*PI*43+.27*cos(3*t+ph))+.052*sin(4*t+5*q);
  const minor=r0*w*ridges;
  const r=rise+cos(t)*minor;
  const v=sin(t)*minor*(1.26-.18*q);
  return local(R*(r*cos(a)+.092*sin(2*a)*q),R*(r*sin(a)+.09*r*cos(a)),
    R*(v+.18*(1-q)+.083*q*cos(a+.32)));
 };
 const ringCount=d?39:77,shellN=d?8:14;
 b.loft(ringCount,shellN,(i,k,a,put)=>{
  const q=i/(ringCount-1),p=seam(q,a);
  const shell=cos(a)<-.39?1:sin(a)<-.28?2:cos(a)>.72?4:3;
  const v=.92+.074*sin(a+q*5.8)+.063*cos(q*PI*43);
  put(...p,bed[shell],v,.44+.19*sin(a)**2);
 });
 // Detached cutting-edge sections with a dark mouth. Deep ribs face
 // the observer; the heel of every ridge intersects the shell face.
 const n=d?8:15;
 for(let k=0;k<n;k++){
  const t=.31+(.66*k)/(n-1),L=d?7:12;
  b.loft(4,L,(j,m,a,put)=>{
   const q=t+.0053*(j-1.5)+.0032*sin(a+ph),
    roll=[.88,1.06,1.07,.91][j];
   put(...seam(q,a,roll),bed[sin(a)<-.19?2:j===2?5:4],.91+.05*sin(t*11.3),.51);
  });
 }
 b.loft(5,shellN,(i,k,a,put)=>{
  put(...seam([.992,1,1.004,1,.967][i],a,[.98,1.19,1.13,.87,.41][i]),bed[[3,4,5,2,0][i]],.91,i>2?.16:.51);
 });
 const seaLine=base.y-(ctx.start+u<390?11.92:5.94);
 for(let k=-1;k<=1;k++){
  const D=(k===0?.244:.195)*R,Z=R*k*.32;
  // Windswept keels are merged at the shell base. Their insertion
  // follows actual triangle elevation around the entire perimeter.
  const N=d?7:11,H=d?5:9;
  b.loft(H,N,(i,j,a,put)=>{
   const t=i===0?0:(i-1)/(H-2);
   const q=D*(1.42-.61*t+.28*cos(3*a+ph+t*2.33)+.28*sin(t*PI*3.4+ph));
   const lean=R*(.27*sin(t*PI+ph*.35)+.34*k*(1.-t)**2);
   const shift=side*(.24*k*R+lean+.061*R*sin(ph+t*PI)+cos(a)*q);
   const v=u-Z*(1.52-.70*t)-sin(a)*q*.82,xx=side*x+shift;
   const p=ctx.road(v,xx);
   const floorY=snap(v,xx,-.18).y-.078*R;
   const up=centreY+R*(.065-.12*k*k)+.037*R*cos(2*a);
   const seat=min(up-.17*R,Math.max(seaLine-.65*R,floorY));
   const y=i===0?floorY:seat+(up-seat)*t;
   put(p.x,y,p.z,bed[i<1?0:i===H-2?3:1+(j%2)],.911+.08*cos(a),.18);
  });
 }
}
// Scutes in the shallows: real grooves down the crown of each of five
// flared, overlapping scales. Every shell is curved in both directions.
function ledge(b,ctx,snap,u,side,x,r,ph,bed,shadows){
 const L=ctx.low?4:6,steps=ctx.low?8:15;
 for(let tier=0;tier<L;tier++){
  const uu=u+tier*r*.34+.26*r*sin(tier*1.33+ph),xx=side*(x+.31*r*tier+.33*r*sin(ph+tier*.97));
  const r0=r*(.61+.39*cos((tier/(L-1)-.4)*PI*.69));
  const y0=snap(uu,xx).y;
  const helix=.31*cos(ph)+.17*tier,h=r*(.42+.126*tier);
  b.loft(9,steps,(i,j,a,put)=>{
   const [t,d,shade]=[[-.6,.41,0],[0,.62,1],[.47,.72,2],[.67,.94,3],[.74,1.0,5],[.81,.934,4],[.91,.76,3],[.96,.45,4],[1,.025,2]][i];
   const m=r0*d*(.92+.086*sin(3*a+helix)+.034*cos(7*a+ph));
   const v=uu+.82*m*sin(a)+.41*t*r,
     dx=xx+side*(m*cos(a)*.84+.13*t*r);
   const P=ctx.road(v,dx),f=snap(v,dx,-.08).y;
   const y=t<=0?min(f,y0)+t*r:y0+t*h+.18*m*cos(a)+.076*m*sin(2*a+ph);
   put(P.x,y,P.z,bed[shade],.89+.086*sin(tier*1.1+a)+.035*cos(a*4+.3),i>2?.48:.17);
  });
 }
 shadows.push([u+.58*r,x*side,r*.91,r*1.69,r*.83,.38]);
}
export function* coilingReef(b,ctx,snap,sites,shadows){
 const {start,length,low}=ctx;
 const inside=s=>s>=start&&s<start+length;
 for(const [index,site] of sites.entries()){
  const origin=camera.get(site.at)??site.at-101,sign=site.side;
  if(origin>start+length||origin+355<start)continue;
  const bed=pigment[site.at<22400?0:site.at<44600?1:site.at<82800?2:3];
  const ph=.62+.83*index;
  // The traffic-side reefs are staggered in plan instead of forming
  // parallel walls. There is an open diagonal view across the lagoon.
  for(const [delta,s,x,r] of [[11,1,7.5,.93],[14,1,8.86,1.34],[19.5,1,10.14,1.78],
      [20.7,-1,7.92,1.18],[29,-1,8.84,1.39],[43,1,8.33,1.15],
      [59,-1,9.22,1.67],[77,1,10.8,1.74]]){
   if(!inside(origin+delta))continue;
   const u=origin+delta-start;
   ledge(b,ctx,snap,u,s*sign,x,r*(.94+.13*cos(index*1.86+delta)),ph+.35*delta,bed,shadows);
  }
  yield;
  for(const [slot,dist,x,r] of [[0,29,14.6,4.38],[1,53,39.4,6.3],[2,91,29.9,10.66],[3,235,63,25.6]]){
   const ss=origin+dist+(slot===0?1.5*sin(ph):4.2*cos(ph));
   if(!inside(ss))continue;
   const size=r*(.86+.13*cos(ph*.89+slot*1.37));
   carina(b,ctx,snap,ss-start,-sign,x+1.42*sin(ph*2.3),size,ph*(slot+.71),bed,slot);
   yield;
  }
 }
}
