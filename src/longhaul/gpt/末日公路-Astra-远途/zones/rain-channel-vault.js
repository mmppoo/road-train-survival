// Steel bows above the storm gates and boat-transfer stops. Surveyed along
// the road, tangents, piles and bearings use the same local height datum as
// the actual deck. The sections are closed solids, never flat sky cutouts.
const oxide=0xb44b2d, copper=0xc97544, light=0xe9c591, navy=0x213946,
 steel=0x506977, pewter=0x82979c, silver=0xbdc9c7, ash=0x6f8488;
const {sin,cos,PI}=Math;
const spans=[
 [56062,128,28.3,1],[56222,84,17.9,2],
 [10392,96,19.7,2],[21405,70,15.6,2],[31820,104,24.8,1],
 [44414,109,23.3,2],[66269,118,23.1,1],[91369,159,34.7,3],[101798,127,23.9,1]
];
function* arch(ctx,b,g,at,L,H,kind){
 const {road,start,low,zone,anchor}=ctx,sea=zone.waterLevel-anchor.y;
 const N=low?24:40;
 // Dissimilar structural sections: the lower channel is a twin-flange
 // shallow bow, the lower estuary has a single larger exterior rib.
 const bronze=kind===1,cyan=kind===3;
 const skin=bronze?0xc55932:cyan?0x477c8b:0x859a9d;
 const trim=bronze?0xf0aa61:cyan?0xcd8850:0xd3cfbd;
 const shade=bronze?0x803824:cyan?0x315267:0x466273;
 const tint=[navy,shade,skin,trim,skin,shade,navy,shade];
 const p=(s,f,x,h)=>road(at-start+s*L,f*x,h);
 const shape=t=>4*t*(1-t),arm=t=>9.73-(kind===2?1.26:2.89)*shape(t);
 const rise=t=>.24+H*shape(t);
 const ring=(t,f)=>{
  const y=rise(t),x=arm(t),w=.94-.33*shape(t),h=1.2-.43*shape(t);
  return [[-w*.80,-h],[-w,-h*.72],[-w,h*.75],[-w*.78,h],[w*.74,h],[w,h*.59],[w,-h*.73],[w*.85,-h]].map(([dx,v])=>p(t,f,x+dx,y+v));
 };
 for(const f of [-1,1]){
  for(const t of [0,1]){
   const pos=p(t,f,9.7,-.23),toe=pos.clone();toe.y=sea-3.6;
   const cap=g.ring(pos,5.04,6.25,.92);g.loft(g.ring(toe,5.41,7.88,1.07),cap,[0x718891,0x8a9999,0x718188],0,.41);g.cap(cap,silver);
   const bearing=p(t,f,9.72,.68);
   const top=g.ring(bearing,2.6,3.72,.23);
   g.loft(g.ring(pos,3.18,4.17,.35),top,[navy,steel,copper],0,.52);g.cap(top,steel);
   for(const dz of [-.013,.013])for(const dx of [-1.15,1.15]){
    const pt=p(t+dz,f,9.68+dx,.68);b.rod(pt,.28,.38,.28,pewter);
   }
  }
  let prev=ring(0,f);g.cap(prev,steel);
  for(let k=1;k<=N;k++){
   const t=k/N,v=(k-1)/N,q=ring(t,f);
   g.loft(prev,q,tint,k*.46,.77);
   // Raised rain seams and two narrow cord lips catch reflected skylight.
   b.line(prev[2],q[2],.144,trim);
   b.line(prev[1],q[1],.165,shade);
   if(k%4===0&&k<N){
    const belt=[0,1,2,3,4,5,6,7,0];
    for(let j=1;j<belt.length;j++)b.line(q[belt[j-1]],q[belt[j]],.125,steel);
   }
   // A separate lower girder follows the bridge exactly around bends.
   const B=p(t,f,7.5,-.19),A=p(v,f,7.5,-.19);
   b.line(A,B,.56,steel);
   if(!low)b.line(p(v,f,7.3,.112),p(t,f,7.3,.112),.097,silver);
   if(k%2===0&&k<N){
    const q0=p(t,f,arm(t),rise(t)-.54),q1=p(t,f,7.52,.14);
    b.line(q0,q1,.127,navy,'rod');
    if(!low){
     b.line(p(t,f,arm(t)+.35,rise(t)-.49),p(t,f,7.86,.07),.098,pewter,'rod');
     b.line(q1,q1.clone().lerp(q0,.053),.296,copper,'rod');
    }
    b.line(p(t,f,5.62,-.54),p(t,f,7.86,-.39),.43,steel);
    b.line(p(t,f,5.49,-1.38),p(t,f,7.72,-.27),.30,pewter);
    b.box(p(t,f,7.56,.24),.75,.52,.62,shade);
    if(k%4===2)b.box(p(t,f,7.43,.56),.26,.086,.22,0xffb767,null,1);
   }
   prev=q;
  }
  g.cap(prev,steel);yield;
 }
 const ties=kind===2?[.26,.46,.68]:[.18,.35,.5,.65,.82];
 for(const t of ties){
  const x=arm(t),h=rise(t);
  for(const off of [-.44,.44])b.line(p(t,-1,x,h+off),p(t,1,x,h+off),.29,shade);
  for(let j=0;j<11;j++){
   const xx=-x+2*x*j/11,X=-x+2*x*(j+1)/11;
   b.line(p(t,1,xx,h+(j%2?-.44:.44)),p(t,1,X,h+(j%2?.44:-.44)),.148,trim);
  }
  for(const f of [-1,1]){
   const a=p(t,f,x-.24,h-1.01),c=p(t,f,x-2.07,h-.42);
   b.line(a,c,.38,shade);
   if(t===ties[0]||t===ties[2]){
    const lens=p(t,f,x-2.63,h-.79);
    b.box(lens,1.09,.26,.42,navy);
    lens.y-=.15;b.box(lens,.88,.092,.30,0xffc07a,null,1);
    b.glow(lens,2.46,0xffaa46,.56,.47);
   }
  }
 }
}
// Lower landing for the work launches. Rolled end posts, a scalloped rain
// canopy and its recessed pilot windows have separate visible edges in motion.
const landings=[
 [72,-1,0],[168,1,1],[5050,-1,1],[10249,1,0],[21197,-1,2],[31957,1,1],
 [44347,1,0],[56053,1,2],[56202,-1,1],[66358,-1,1],[78304,1,0],
 [91158,-1,1],[91251,1,0],[101501,-1,0]
];
function boatStop(ctx,b,g,s,f,kind){
 const {start,road,low,anchor,zone}=ctx;
 const z=s-start,sea=zone.waterLevel-anchor.y;
 const q=(x,y,d)=>road(z+d,f*x,y);
 const B=(x,y,d,w,h,l,c,m=0)=>b.box(q(x,y,d),w,h,l,c,null,m);
 const L=(x,h,d,y,a,e,w,c,m='box')=>b.line(q(x,h,d),q(y,a,e),w,c,m);
 const length=kind===2?7.2:8.8,left=-length*.5,right=length*.5;
 const shade=[0x3e6571,0x3c626c,0x994932][kind],face=[0x679ba1,0x84a9a8,0xc76a47][kind];
 for(const a of [left+.82,right-.82]){
  const half=q(10.58,.02,a),foot=half.clone();foot.y=sea-2.78;
  g.lathe(foot,[[0,1.29],[2.88,1.32,0x536877],[3.51,.95,pewter],[Math.max(3.69,half.y-foot.y),.79,ash]],low?10:16);
  L(6.04,-1.27,a,9.22,-.42,a,.37,navy);
  L(6.33,-.28,a,11.97,-.32,a,.47,steel);
 }
 const base=d=>[[6.61,-.18],[6.71,.21],[12.91,.21],[13.26,-.052],[13.26,-.48],[11.66,-.76],[7.28,-.49]].map(([x,h])=>q(x,h,d));
 const A=base(left-.47),C=base(right+.47);g.loft(A,C,[steel,ash,pewter,navy,shade,navy,ash]);g.cap(A,pewter);g.cap(C,pewter);
 const vault=(d,r=0)=>Array.from({length:low?11:17},(_,i)=>{
  const t=i/(low?10:16),a=t*PI;
  return q(10.11+(2.92+r)*cos(a),3.69+(1.58+r)*sin(a),d);
 });
 const roof=d=>[...vault(d,.108),...vault(d,-.039).reverse()];
 const r0=roof(left),r1=roof(right);g.loft(r0,r1,face,0,.82);
 // Closed rather than fan-capped curved skins, with separate drip trim.
 for(const d of [left,right]){
  const outer=vault(d,.13),inner=vault(d,-.12);
  for(let j=1;j<outer.length;j++){
   g.quad(outer[j-1],outer[j],inner[j],inner[j-1],silver);
   b.line(inner[j-1],inner[j],.137,shade);
  }
 }
 for(let k=0;k<5;k++){
  const d=left+k*length*.25,arc=vault(d,.147);
  if(!low)for(let i=1;i<arc.length;i++)b.line(arc[i-1],arc[i],.072,steel,'rod');
  for(const x of [7.67,12.48]){
   B(x,2.03,d,.17,3.68,.19,shade);B(x,.49,d,.36,.57,.40,pewter);
   L(x,2.89,d,10.1,4.75,d,.148,steel);
  }
  L(7.38,3.62,d,12.84,3.62,d,.187,navy);
  if(k===4)continue;
  const mid=d+length*.125;
  B(12.31,1.61,mid,.19,2.83,length*.25-.09,0x395963);
  if(k===0||k===3){
   const width=length*.25-.075;
   B(7.78,.84,mid,.27,1.24,width,shade);
   B(7.77,3.15,mid,.31,.72,width,face);
   B(7.98,2.14,mid,.085,1.47,width,0x46737e,2);
   for(const u of [-.29,.29])B(7.81,2.14,mid+u,.083,1.46,.06,silver);
   for(const h of [1.38,2.87])B(7.75,h,mid,.51,.098,width,silver);
  }else{
   const lamp=q(10.3,3.49,mid);
   B(10.3,3.43,mid,1.83,.105,.37,0xffce80,1);
   b.glow(lamp,2.49,0xffb259,.346,.7);
   B(10.01,.87,mid,1.91,1.38,length*.25-.12,steel);
   B(10.01,1.59,mid,2.04,.118,length*.25-.08,face);
   for(let j=0;j<4;j++)B(9.027,.649+j*.181,mid,.081,.066,length*.23-.08,navy);
  }
 }
 for(const d of [left,right]){
  const k=d<0?-.06:.06;
  for(const x of [7.27,8.84,10.39,11.62,12.9])B(x,.81,d+k,.076,1.22,.069,silver);
  for(const y of [.8,1.38])L(7.26,y,d+k,12.93,y,d+k,.071,oxide,'rod');
  // Front arc fascia with an offset panel above the open vestibule.
  const rim=d+k*1.33;
  B(10.1,3.23,rim,5.23,.83,.17,shade);
  B(10.1,2.81,rim,5.32,.105,.35,copper);
  for(let i=0;i<3;i++){
   const x=8.27+i*1.78;
   B(x,3.23,rim+k*1.73,1.43,.35,.057,i===0?0xffcb74:0xbfc8bd,1);
   for(const t of [-.47,0,.47])B(x+t,3.23,rim+k*2.7,.045,.37,.06,steel);
  }
 }
 for(const x of [7.18,13.03]){
  L(x,3.66,left-.11,x,3.66,right+.11,.143,copper,'rod');
 }
 // A pair of open cable reels under the leading end of the arch.
 for(const d of [left+.57,right-.62]){
  const P=(t,r,x)=>q(x,1.01+r*sin(t),d+r*cos(t));
  const n=low?8:14;
  for(let j=0;j<n;j++){
   const a=2*PI*j/n,c=2*PI*(j+1)/n;
   b.line(P(a,.426,7.11),P(c,.426,7.11),.094,j%4?copper:light,'rod');
   if(j%3===0)b.line(P(a,.07,7.11),P(a,.42,7.11),.065,navy);
  }
  L(6.93,1.01,d,7.72,1.01,d,.225,steel,'rod');
 }
}
export function* channelVaults(ctx,b,g){
 const present=s=>s>=ctx.start&&s<ctx.start+ctx.length;
 for(const [s,l,h,k] of spans){
  if(present(s))yield* arch(ctx,b,g,s,l,h,k);
 }
 for(const [s,f,k] of landings){
  if(!present(s))continue;
  boatStop(ctx,b,g,s,f,k);yield;
 }
}
