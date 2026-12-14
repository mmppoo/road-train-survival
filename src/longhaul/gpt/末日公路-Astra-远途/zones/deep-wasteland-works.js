// Road works on the old salt tramway. All fittings live in the same
// material batches as the rest of the site. Grounded legs are independent
// even where the abandoned maintenance platforms are no longer level.
import {frame,signPanel} from './arid-models.js';
const {cos,sin,PI,max,min}=Math,TAU=2*PI;
const pipe=0x62554c,iron=0x423b39,rust=0x99533b,zinc=0xa99885,hot=0xbf7347,brick=0x773f30,ink=0x292323;
function planted({snap,road},p,under=.36){
 const u=-p.z;
 return snap(u,p.x-road(u).x,-under);
}
function* pump(ctx,s,e,x,h,r,missing){
 const {T,B,start,low,snap,road}=ctx,u=s-start,g=snap(u,e*x),datum=road(u);
 const hub=max(g.y+h,datum.y+9.4)-g.y,F=frame(T,g,-.26*e,.012*e);
 const n=low?5:7;
 const feet=(j,k,f)=>F(j*(1.64-1.29*f),hub*f-1.13,k*(1.39-1.13*f));
 for(const i of [-1,1])for(const k of [-1,1]){
  const end=feet(i,k,1),ground=planted(ctx,feet(i,k,0),.64);
  B.beam(ground,end,.108,pipe,'oxide',5,true,.057);
  B.box(frame(T,ground,-.26*e),0,.39,0,.71,1.04,.62,0x8b7664,'concrete');
  for(let j=0;j<n;j++){
   const f=j/n,next=(j+1)/n;
   const a=feet(i,k,f),b=feet(i,k,next);
   B.beam(a,i===k?feet(-i,k,next):feet(i,-k,next),.036,rust,'oxide',4);
   B.beam(b,i===k?feet(-i,k,next):feet(i,-k,next),.052,pipe,'oxide',4);
  }
 }
 const y=hub-1.4;
 B.beam(F(0,-.76,0),F(0,hub+.08,0),.104,zinc,'oxide',9);
 for(const x of [-.26,.26])B.beam(F(x,-.75,1.59),F(x,y,.43),.037,iron);
 for(let j=0;j<(low?15:31);j++){
  const t=j/(low?15:31),z=1.59-1.16*t;
  B.beam(F(-.26,t*y,z),F(.26,t*y,z),.027,j%4?rust:zinc,'oxide',4);
 }
 for(let j=0;j<7;j++)if(j!==2)B.box(F,-.81+.27*j,y,.08,.251,.086,1.69,pipe,'sheet');
 B.beam(F(0,y,0),F(0,hub,.07),.256,iron,'oxide',9,true,.179);
 B.beam(F(0,hub,-.56),F(0,hub,.81),.319,rust,'oxide',12,true,.223);
 for(const z of [.48,.75])B.beam(F(0,hub,z),F(0,hub,z+.081),.409,pipe,'oxide',12,true);
 // The wind wheel has dished, twisted blades. Missing vanes expose the
 // supporting hoops, radial spokes and the rear-facing brake arm.
 yield;
 const H=(a,l,z)=>F(cos(a)*l,hub+sin(a)*l,z);
 const count=18;
 for(let j=0;j<count;j++){
  const a=j*TAU/count+.129,b=a+TAU/count;
  for(const q of [.52,.91])B.beam(H(a,r*q,.67),H(b,r*q,.67),.041,pipe,'oxide',4);
  if(j%3===0){
   B.beam(H(a,.22,.42),H(a,.91*r,.67),.052,iron);
   B.beam(H(a,.11,.81),H(a,.52*r,.67),.034,zinc);
  }
  if(missing.includes(j))continue;
  const warped=j===10?.61:0;
  const bands=low?2:4;
  for(let k=0;k<bands;k++){
   const point=(f,w)=>H(a+.038+.048*f+w*(.102+.13*f),
    (.43+f*.57)*r,.68+.119*sin(w*PI)+w*(.1+.13*f)+warped*f*f);
   const lo=k/bands,hi=(k+1)/bands;
   B.quad(point(lo,0),point(hi,0),point(hi,1),point(lo,1),j%5===0?rust:j%3?zinc:0x978476,'sheet');
   if(k===bands-1)B.quad(point(.96,0),point(1,0),point(1,1),point(.96,1),brick,'oxide');
  }
 }
 // Brake and wind-direction tail, welded to twin tubes on the spindle.
 const tail=(x,y)=>F(-e*x,hub+y,-x*.77-.41);
 for(const z of [-.68,.68])B.beam(tail(0,0),tail(4.8,z),.054,iron);
 B.quad(tail(3,-.52),tail(5.66,-1.09),tail(5.54,1.19),tail(3,.63),rust,'sheet');
 B.beam(tail(3,.02),tail(5.58,.05),.053,pipe);
 B.beam(F(0,.4,0),F(e*3.4,.4,0),.161,rust,'oxide',9,true);
 B.beam(F(3.4*e,.4,0),planted(ctx,F(3.4*e,.4,0)),.173,pipe,'oxide',9);
 for(const a of [.27,.49,1.93,3.18])B.beam(F(a*e,.4,0),F((a+.106)*e,.4,0),.246,iron,'oxide',10,true);
 yield;
}
function* hopper(ctx,s,e,x,scale,shaft){
 const {T,B,low,start,snap,signs}=ctx,u=s-start;
 const site=snap(u,e*x),G=frame(T,site,-e*.33,e*.011);
 const F=(a,b,c)=>G(a*scale,b*scale,c*scale);
 const side=(i,j,t)=>F(i*(2.13-.22*t),t*8.28,j*(2.05-.25*t));
 for(const i of [-1,1])for(const j of [-1,1]){
  const a=side(i,j,0),base=planted(ctx,a,.68);
  B.box(frame(T,base),0,.43,0,1.12,1.45,1.08,0x9f876d,'concrete');
  B.beam(base,side(i,j,1),.163*scale,iron,'oxide',5,true,.121*scale);
  for(const [a,b] of [[0,.31],[.31,.61],[.61,1]]){
   const end=i===j?side(-i,j,b):side(i,-j,b);
   B.beam(side(i,j,a),end,.059*scale,rust,'oxide',4);
   B.beam(side(i,j,b),end,.093*scale,pipe,'oxide',4);
  }
 }
 const rings=[[2.03,.34],[2.47,.41],[2.59,.35],[5.06,2.12],[5.29,2.18],[9.74,2.16],[10.03,2.10],[10.86,.63]];
 const P=(j,y,r)=>F(r*cos(j),y,r*sin(j));
 const N=low?13:26;
 for(let i=1;i<rings.length;i++){
  const [y,r]=rings[i],[z,w]=rings[i-1];
  for(let j=0;j<N;j++){
   const a=j*TAU/N,b=(j+1)*TAU/N;
   if(i===7&&j%9===2)continue;
   B.quad(P(a,z,w),P(b,z,w),P(b,y,r),P(a,y,r),i===3||i===6?rust:j%7===1?pipe:j%4?0xac8b6b:zinc,'sheet');
   if(j%3===0&&i===5)B.beam(P(a,z,w+.03),P(a,y,r+.03),.046,iron,'oxide',4);
  }
  if(i===4||i===6)yield;
 }
 for(const [h,r] of [[2.13,.42],[5.16,2.23],[6.59,2.25],[8.36,2.23],[9.91,2.22],[10.83,.69]]){
  B.beam(F(0,h-.067,0),F(0,h+.067,0),r*scale,pipe,'oxide',N);
 }
 for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N;
  B.quad(P(a,9.7,2.14),P(b,9.7,2.14),P(b,9.7,2.82),P(a,9.7,2.82),pipe,'oxide');
  if(j%2===0)B.beam(P(a,9.69,2.77),P(a,10.58,2.77),.039,iron);
  if(j>1)B.beam(P(a,10.57,2.77),P(b,10.57,2.77),.036,rust,'oxide',4);
 }
 for(const i of [-1,1])B.beam(F(i*.34,0,2.48),F(i*.34,10.55,2.48),.047,iron);
 for(let j=0;j<(low?17:30);j++){
  const y=.25+10*j/(low?17:30);B.beam(F(-.34,y,2.48),F(.34,y,2.48),.035,zinc,'oxide',4);
 }
 signPanel(T,B,signs,G,0,7.47*scale,2.29*scale,3.09*scale,1.12*scale,'#773c2b',shaft?'ORE  06':'SALT  08','MAX  8.5 T');
 yield;
 // Inclined feed bridge ends at the drum inlet, not in free space.
 const rail=(j,k,z)=>F(e*(.11+j*1.16),11.53-j*.695+k,-j*1.14+z);
 for(const z of [-.62,.62]){
  for(let i=0;i<10;i++){
   B.beam(rail(i,0,z),rail(i+1,0,z),.081,iron);
   B.beam(rail(i,1.11,z),rail(i+1,1.11,z),.059,pipe);
   B.beam(rail(i,i%2?1.11:0,z),rail(i+1,i%2?0:1.11,z),.044,rust);
   if(i%4===2)B.beam(rail(i,0,z),planted(ctx,rail(i,0,z),1.03),.131,pipe,'oxide',5);
   if(z<0&&i!==8){
    B.quad(rail(i,.16,z),rail(i+1,.16,z),rail(i+1,.16,-z),rail(i,.16,-z),ink,'sheet');
    B.beam(rail(i,.07,z),rail(i,.07,-z),.145,iron,'oxide',8,true);
   }
  }
 }
 yield;
}
function* pylon(ctx,s,e,x,title,caption){
 const {T,B,signs,start,low,snap}=ctx,u=s-start,F=frame(T,snap(u,x*e),-e*.24,-e*.047);
 for(const sign of [-1,1]){
  const a=F(sign*.41,0,0);
  B.box(frame(T,planted(ctx,a,.59)),0,.31,0,.93,1.03,.96,0x917b67,'concrete');
  B.beam(planted(ctx,a),F(sign*.41,10.26,0),.194,brick,'oxide',8,true,.107);
  for(const h of [1.1,3.29,6.15,7.84])B.beam(F(sign*.41,h,0),F(sign*.41,h+.16,0),.217,zinc,'oxide',8);
 }
 const oval=(a,z,w=1)=>F(cos(a)*3.51*w,8.78+sin(a)*1.78*w,z);
 const n=low?20:38;
 for(let j=0;j<n;j++){
  const a=j*TAU/n,b=(j+1)*TAU/n;
  B.quad(oval(a,-.33),oval(b,-.33),oval(b,.35),oval(a,.35),brick,'sheet');
  B.tri(F(0,8.78,.35),oval(a,.35),oval(b,.35),rust,'oxide');
  B.tri(F(0,8.78,-.33),oval(a,-.33),oval(b,-.33),pipe,'sheet');
  B.beam(oval(a,.37),oval(b,.37),.067,zinc,'oxide',5);
  if(j%8!==2)B.beam(oval(a,.38,.90),oval(a,.48,.90),.065,j%9?0xfdc880:pipe,j%9?'light':'oxide',6,true);
 }
 signPanel(T,B,signs,F,0,8.81,.49,5.72,1.68,'#7b3323',title,caption);
 // Torn, separately suspended rate board and wraparound metal conduits.
 const lowBoard=frame(T,F(.11,5.48,.16),-.24*e,e*.129);
 signPanel(T,B,signs,lowBoard,0,0,.19,4.01,1.21,'#ac8051',title==='VACANCY'?'ROOMS':'DIESEL','CASH ONLY',true);
 for(const i of [-1,1]){
  B.beam(F(1.52*i,7.54,.18),lowBoard(1.57*i,.67,.13),.047,iron);
  B.beam(F(i*.38,10.18,0),F(i*1.72,10.21,1.18),.055,iron);
  B.beam(F(i*1.72,10.21,1.18),F(i*1.72,9.91,1.18),.074,zinc,'oxide',8,true,.29);
 }
 B.wire(F(.55,7.79,.11),F(.55,3.3,.21),1.55,.031,ink);
 yield;
}
export function* roadsideWorks(ctx){
 const {start,length}=ctx,inTile=s=>s>=start&&s<start+length;
 if(inTile(212))yield* trestle(ctx);
 for(const [s,e,x] of [[957,1,23.4],[10641,-1,36],[55810,1,44],[95991,1,40.4]])if(inTile(s))yield* cistern(ctx,s,e,x);
 for(const [s,e] of [[65822,1],[70289,-1]])if(inTile(s))yield* incline(ctx,s,e);
 for(const [s,e,n] of [[762,1,3],[30233,-1,4],[55862,1,7],[96019,1,5]])if(inTile(s))yield* motorcourt(ctx,s,e,n);
 for(const a of [[118,-1,10.9,15.6,3.46,[2,8,9,16]],[7658,-1,15.3,12,3,[0,2,11,14]],
   [27302,1,18.3,13,3.1,[1,2,4]],[33203,-1,20,12.3,2.91,[7,8,9]],[39391,1,14.8,13,3.2,[1,2,5,14]],
   [60496,1,14.3,12.5,2.71,[2,4,6,7,9]],[87169,1,17,12,2.84,[3,10,15]],[100463,-1,15.6,14.3,3.6,[1,4,5,16]]]){
  if(inTile(a[0]))yield* pump(ctx,...a);
 }
 for(const a of [[10566,-1,17.6,1.14,false],[14409,1,18,1,false],[46017,1,16,1.08,false],
    [53650,-1,16.2,.87,true],[65736,1,15.3,1.24,true],[70188,-1,17.2,1.19,true]]){
  if(inTile(a[0]))yield* hopper(ctx,...a);
 }
 for(const a of [[698,1,11.63,'LAST FUEL','OPEN  24 H'],[30164,-1,11.9,'WEST','WATER & AIR'],
       [55781,1,12.8,'VACANCY','LAST BUS MOTEL'],[95938,1,11.7,'WAYFARER','GAS  •  76']]){
  if(inTile(a[0]))yield* pylon(ctx,...a);
 }
}


// Collapsed salt-line trestle across the first incision. Paired bent feet
// follow four independent seats on the scree instead of a flat plinth.
function* trestle(ctx){
 const {B,T,low,road,start}=ctx,origin=road(212-start,-17,5.6);
 const span=14.6,n=8;
 const at=(i,h,z=0)=>new T.Vector3(origin.x-i*span+z*.41,origin.y+h+i*.18,origin.z+6.0*i+z);
 const bar=(a,b,r,c=iron)=>B.beam(a,b,r,c,'oxide',4);
 for(let i=0;i<=n;i++){
  for(const z of [-1.61,1.61]){
   const A=at(i,-.39,z),foot=planted(ctx,A,1.22);
   const stages=max(1,Math.ceil((A.y-foot.y)/6.4));
   const leg=(sign,t)=>at(i+sign*(.045+.124*t),-.39-(A.y-foot.y)*t,z*(1+.53*t));
   for(const sign of [-1,1]){
    const heel=planted(ctx,leg(sign,1),1.08);
    B.box(frame(T,heel,.39),0,.47,0,1.87,2.58,1.89,0xa4927c,'concrete');
    bar(heel,leg(sign,0),.269,iron);
    for(let j=0;j<stages;j++){
     const t=j/stages;
     bar(leg(sign,t),leg(-sign,(j+1)/stages),.096,rust);
     if(sign<0)bar(leg(sign,t),leg(-sign,t),.18);
    }
   }
   if(z<0)for(let j=0;j<stages;j++){
    const a=leg(-1,j/stages),b=leg(-1,(j+1)/stages);
    b.z-=2*z*(1+.53*(j+1)/stages);bar(a,b,.112,zinc);
   }
   if(i>=n)continue;
   if(i===4){
    // A splintered bay survives on the east girder.
    bar(at(i,0,z),at(i+.38,-3.8,z),.26);
    bar(at(i,0,z),at(i+.31,-5.1,z),.16,rust);
    B.wire(at(i,.53,z),at(i+1,.53,z),7.83,.076,pipe);continue;
   }
   bar(at(i,0,z),at(i+1,0,z),.32,brick);
   bar(at(i,-2.63,z),at(i+1,-2.63,z),.19);
   for(let j=0;j<5;j++){
    const a=i+j*.2;bar(at(a,0,z),at(a,-2.63,z),.112);
    bar(at(a,j%2?0:-2.63,z),at(a+.2,j%2?-2.63:0,z),.11,rust);
   }
   if(i===0||i===3||i===5||i===7)bar(at(i,0,z),at(i,3.8,z),.097);
   if(i<3||i>4)bar(at(i,.57,z*.66),at(i+1,.57,z*.66),.085,pipe);
  }
  if(i<n&&i!==4)for(let j=0;j<(low?9:16);j++){
   const f=i+j/(low?9:16);
   bar(at(f,.28,-2.04),at(f,.28,2.04),.18,j%5?pipe:rust);
  }
  bar(at(i,-.35,-2.38),at(i,-.35,2.38),.29,iron);
  yield;
 }
}

// Abandoned ore transfer cable. The drum house and the receiving tower
// are set out on different levels, across a diagonal cut in the limestone.
function* incline(ctx,s,e){
 const {T,B,road,low,start,signs}=ctx;
 const a=road(s-start,e*17.2,16.8),b=road(s+26-start,-e*16.9,11.7);
 const L=Math.hypot(b.x-a.x,b.z-a.z),x=(b.x-a.x)/L,z=(b.z-a.z)/L;
 const v=(d,h,r)=>new T.Vector3(a.x+x*d+z*r,a.y+(b.y-a.y)*d/L+h,a.z+z*d-x*r);
 const beam=(u,v,r,c=iron,n=4)=>B.beam(u,v,r,c,'oxide',n);
 const enamel=0x649598,cream=0xe3cba0;
 for(const [o,q,f] of [[a,1,3.4],[b,-1,2.58]]){
  const F=frame(T,o,-e*.31),box=(x,y,z,w,h,d,c,k='sheet')=>B.box(F,x,y,z,w,h,d,c,k);
  for(const j of [-1,1])for(const k of [-1,1]){
   const tip=F(j*f,0,k*f),base=planted(ctx,tip,1.15);
   const n=max(2,Math.ceil((tip.y-base.y)/4.73));
   const leg=(l,h,t)=>F(l*f,(base.y-tip.y)*t,h*f);
   B.box(frame(T,base,-e*.31),0,.64,0,1.72,2.28,1.72,0xb79d88,'concrete');
   beam(base,tip,.29,pipe);
   for(let i=0;i<n;i++){
    const m=i/n,at=leg(j,k,m),end=j===k?leg(-j,k,m):leg(j,-k,m);
    beam(at,end,.201,rust);beam(end,leg(j,k,(i+1)/n),.134);
    if(!low)beam(at,j===k?leg(-j,k,(i+1)/n):leg(j,-k,(i+1)/n),.093,hot);
   }
  }
  yield;
  box(0,.06,0,2*f+1.37,.49,2*f+1.74,pipe,'oxide');
  box(0,2.11,0,2*f,3.63,2*f,ink,'oxide');
  for(const j of [-1,1]){
   box(j*f,2.02,0,.16,3.9,2*f,j>0?0xb0a18d:enamel);
   for(let i=0;i<6;i++){
    const dx=f*(-1+(2*i+1)/6);
    box(dx,1.01,j*f,f/3-.025,1.62,.14,(i+q)%4===0?rust:enamel);
    box(dx,3.68,j*f,f/3-.025,.42,.19,cream);
    box(dx-f/6,2.7,j*f,.095,1.93,.27,zinc,'oxide');
    if((i+q)%3)box(dx,2.63,j*f,f/3-.11,1.55,.105,i===2?0xfcc471:0x537379,i===2?'light':'glass');
   }
   beam(F(j*f,4.07,f+.25),F(0,5.23,f+.25),.13,cream);
   B.quad(F(j*(f+.49),3.89,f+.61),F(0,5.23,f+.61),F(0,5.23,-f-.61),F(j*(f+.49),3.89,-f-.61),j<0?rust:zinc,'sheet');
   for(const i of [0,.44,.96])beam(F(-f-.54,.3+i,j*(f+.74)),F(f+.54,.3+i,j*(f+.74)),.054,hot);
   for(let i=0;i<=5;i++)beam(F((f+.48)*(i*.4-1),.18,j*(f+.74)),F((f+.48)*(i*.4-1),1.25,j*(f+.74)),.061,pipe);
  }
  box(0,4.41,0,.41,1.31,2*f+.83,brick,'oxide');
  signPanel(T,B,signs,F,0,1.16,f+.17,f*1.69,1.03,'#753729',q>0?'SCREEN  03':'RIM  06','TRANSFER');
  for(const h of [-1,0,1])beam(F(.62*h,5.15,0),F(.62*h,6.8+.7*h,0),.157,pipe,8);
  yield;
 }
 const n=low?11:17;
 for(let j=0;j<n;j++){
  const d=L*j/n,w=L*(j+1)/n;
  for(const r of [-1.35,1.35]){
   for(const h of [-1.87,.21,1.37])beam(v(d,h,r),v(w,h,r),h>1?.069:.187,h>0?hot:iron);
   beam(v(d,-1.87,r),v(d,1.38,r),.102,rust);
   beam(v(d,j%2?-1.87:.21,r),v(w,j%2?.21:-1.87,r),.14);
   if(j>1&&j<n-2&&j%7!==4)B.quad(v(d,-1.37,r),v(w,-1.37,r),v(w,-.26,r),v(d,-.26,r),j%3?enamel:zinc,'sheet');
  }
  beam(v(d,-.32,-1.57),v(d,-.32,1.57),.157,pipe,7);
  B.quad(v(d,0,-1.31),v(w,0,-1.31),v(w,0,1.31),v(d,0,1.31),ink,'sheet');
  if(j%5===0)yield;
 }
 for(const r of [-1.9,1.9])B.wire(v(0,1,r),v(L,1,r),3.15,.072,pipe,'oxide',17);
}

function* motorcourt(ctx,s,e,rooms){
 const {T,B,low,snap,start,signs}=ctx,U=s-start;
 const F=frame(T,snap(U,e*21.05,.21),-1.31*e);
 const box=(x,y,z,w,h,d,c,k='concrete')=>B.box(F,x,y,z,w,h,d,c,k);
 const blue=0x508a91,bone=0xe2cf9d,terra=0xb95337;
 const half=2.31*rooms;
 // Stepped foundations follow the old cut. The outer wall is broken by
 // recessed doors, louvres and metal AC baskets, not drawn-on window rows.
 for(let i=0;i<rooms;i++){
  const x=(i+.5)*4.62-half;
  const base=planted(ctx,F(x,0,0),2.78),floor=F(x,0,0);
  const d=max(2.2,floor.y-base.y);
  box(x,.24-d*.5,0,4.65,d,7.24,0x917969);
  box(x,.21,.8,4.62,.34,8.96,0xb19579);
  box(x,1.98,-.24,4.62,3.23,6.57,i%2?0xb57c55:0xc1956e);
  box(x,3.62,.71,4.67,.26,8.69,terra,'sheet');
  box(x,3.74,5.14,4.64,.39,.24,blue,'sheet');
  box(x,3.93,5.14,4.64,.081,.25,bone,'sheet');
  box(x+1.32,1.44,3.09,1.17,2.22,.15,ink,'oxide');
  if(i%3!==2)box(x+1.32,1.44,3.18,.97,2.18,.084,blue,'sheet');
  box(x+1.67,1.33,3.25,.11,.11,.081,zinc,'oxide');
  box(x-.89,1.96,3.12,2.06,1.43,.24,0x2b332f,'oxide');
  for(let j=0;j<3;j++){
   const u=x-1.56+.67*j;
   if((i+j)%4!==2)box(u,1.96,3.25,.62,1.37,.063,i===1&&j!==2?0xf1b275:0x567474,i===1&&j!==2?'light':'glass');
   box(u+.31,1.96,3.29,.053,1.44,.052,bone,'sheet');
  }
  box(x-.89,1.23,3.33,2.21,.139,.35,bone);
  box(x-.76,.9,3.46,.99,.47,.49,pipe,'oxide');
  for(let j=0;j<(low?3:6);j++)box(x-.76,.71+j*(low?.14:.068),3.73,.91,.024,.045,zinc,'sheet');
  box(x-2.19,1.95,4.81,.18,3.2,.18,bone,'sheet');
  box(x-2.19,.71,4.81,.33,1.03,.34,terra);
  box(x+1.31,2.94,3.23,.44,.21,.28,i===2?0x504337:0xffc67e,i===2?'oxide':'light');
  if(i%2===1)box(x+.91,4.29,-.89,1.25,1.03,1.48,zinc,'sheet');
  yield;
 }
 // Fan-shaped neon blade with alternating cream ribs, facing arrivals.
 const P=frame(T,F(e*half,0,3.18),-.23*e),H=(x,y,z)=>P(x,y,z);
 for(const dx of [-.74,.74])B.beam(H(dx,-2.32,0),H(dx,9.09,0),.114,iron,'oxide',7);
 for(const z of [-.18,.18])B.quad(H(-2.86,4.96,z),H(2.34,4.72,z),H(3.24,9.14,z),H(-3.77,8.24,z),blue,'sheet');
 for(const h of [5.19,5.38,7.97])B.beam(H(-2.95,h,.19),H(2.41,h,.19),.053,bone,'light');
 signPanel(T,B,signs,P,0,6.72,.29,5.56,2.25,'#983e29',s===96019?'MOTEL':'ROOMS','NO VACANCY');
 B.wire(H(.62,7.82,0),F(-half,3.79,0),1.67,.036,pipe);yield;
}

// Gravity-fed water tank behind the forecourt. Wooden staves, a crimped
// zinc roof, hoop bands, a maintenance landing and overflow pipe.
function* cistern(ctx,s,e,x){
 const {T,B,snap,low,start}=ctx,F=frame(T,snap(s-start,e*x),-.28);
 const A=(j,h,r)=>F(r*cos(j),h,r*sin(j));
 const N=low?16:32,bars=low?4:6;
 for(let k=0;k<4;k++){
  const a=TAU*k/4+.785,b=a+TAU/4;
  const foot=planted(ctx,A(a,0,3.8),1.06);
  B.box(frame(T,foot),0,.57,0,1.48,2.04,1.48,0xb99876,'concrete');
  B.beam(foot,A(a,11.1,2.91),.231,pipe,'oxide',6,true,.156);
  for(let j=0;j<3;j++){
   const leg=(t,l)=>A(t,11.1*l/3,3.8-l*.2967);
   B.beam(leg(a,j),leg(b,j),.123,iron,'oxide',4);
   B.beam(leg(a,j),leg(b,j+1),.082,rust,'oxide',4);
   B.beam(leg(b,j),leg(a,j+1),.067,iron,'oxide',4);
  }
 }
 yield;
 for(let i=0;i<N;i++){
  const a=i*TAU/N,b=(i+1)*TAU/N;
  B.quad(A(a,10.7,3.85),A(b,10.7,3.85),A(b,10.7,2.37),A(a,10.7,2.37),pipe,'oxide');
  B.quad(A(a,10.69,3.22),A(b,10.69,3.22),A(b,16.12,3.22),A(a,16.12,3.22),[0x98624c,0xae7954,0xbd855a,0xb78668,0xa27253][i%5],'sheet');
  if(i!==2&&i!==3)B.tri(A(a,16.12,3.7),A(b,16.12,3.7),F(.08,17.68,0),i%5?0x789999:zinc,'sheet');
  if(i%3===0)B.beam(A(a,10.61,3.78),A(a,11.76,3.78),.052,pipe,'oxide',4);
  if(i>2)B.beam(A(a,11.73,3.78),A(b,11.73,3.78),.063,iron,'oxide',4);
  B.beam(A(a,16.08,3.73),A(b,16.08,3.73),.094,zinc,'oxide',4);
 }
 B.beam(F(0,10.39,0),F(0,10.77,0),3.89,iron,'oxide',N,true);
 for(let j=0;j<bars;j++)B.beam(F(0,10.92+4.9*j/(bars-1),0),F(0,11.03+4.9*j/(bars-1),0),3.26,pipe,'oxide',N);
 B.beam(F(0,17.56,0),F(0,18.33,0),.37,pipe,'oxide',9,true);
 B.beam(planted(ctx,F(0,0,0)),F(0,10.74,0),.29,rust,'oxide',9);
 for(const x of [-.31,.31])B.beam(planted(ctx,F(x,0,3.84)),F(x,11.77,3.84),.061,rust,'oxide',5);
 for(let i=0;i<(low?16:30);i++){
  const h=11.62*i/(low?16:30);
  B.beam(F(-.32,h,3.84),F(.32,h,3.84),.039,zinc,'oxide',4);
 }
 yield;
}
