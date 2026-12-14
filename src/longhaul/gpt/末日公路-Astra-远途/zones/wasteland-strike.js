// The dry road runs along the edge of an older tilted sandstone shelf.
// Cut faces, debris, distant remnants and the old valley railway all share
// road-chainage coordinates. The road itself is never moved to frame a view.
import {hash,random} from '../world-route.js';
import {frame,mixGround} from './arid-models.js';
import {scanBatch} from './deep-wasteland.js';
const {sin,cos,abs,PI,max,min,pow}=Math;
const TAU=2*PI;
const rocks=[
 [0x854336,0xa55940,0xbb6741,0xda8b55,0xbf6642,0x904837,0xecad6d],
 [0x70443d,0x995a49,0xaa6b51,0xc88a65,0xbb7851,0x884835,0xe6ac72],
 [0x624449,0x91564b,0xa7604e,0xcb7e55,0xb77154,0x824e43,0xdfa071]
];
// Each toe is tucked below the terrain triangle (not the analytic centre).
// Negative edge chips line up through multiple ledges, while individual
// weak layers spall inwards. No alpha textures or solid planes in the gaps.
const ledges=[
 [-.2,1.19,0],[.016,1.08,1],[.166,.93,1],[.232,.88,2],[.27,.83,5],
 [.29,.79,0],[.318,.84,3],[.366,.816,2],[.414,.74,4],[.494,.735,2],
 [.532,.693,5],[.558,.60,0],[.586,.62,2],[.615,.65,3],[.708,.592,1],
 [.782,.58,2],[.841,.553,5],[.88,.547,1],[.894,.50,0],[.916,.58,4],
 [.932,.605,6],[.975,.596,3],[1,.512,3]
];
const short=[[-.63,1.19,1],[.0,1.1,1],[.33,1.05,4],[.42,.93,0],[.51,.971,2],[.88,.86,4],[1,.627,3]];
function* spine(ctx,s,x,rx,rz,crest,style=0,chip=false){
 const {B,T,low,road,snap,start}=ctx,u=s-start,base=snap(u,x);
 const R=random(hash((s*171+x*343)|0)),C=rocks[style];
 const n=chip?(low?7:11):(low?16:30),P=chip?short:ledges;
 const phi=R()*TAU,lean=(R()-.52)*.40,slant=(R()-.47)*.18;
 const seam=[],h=chip?crest:max(5,road(u).y+crest-base.y),rings=[];
 for(let j=0;j<n;j++){
  const a=j*TAU/n,fracture=.24*(pow(max(0,sin(a*4+phi)),9)+.73*pow(max(0,sin(a*9+phi*.91)),16));
  seam.push([.93+.109*cos(3*a+phi)+.075*sin(a*6-phi)+.115*R()-fracture,.51-R(),a+(R()-.5)*.63*TAU/n]);
 }
 const e=Math.sign(x);
 for(let i=0;i<P.length;i++){
  const [y,r,tint]=P[i],row=[];
  for(let j=0;j<n;j++){
   const [f,o,a]=seam[j],split=.041*cos(a*5+phi+1.4*y)+.024*sin(11*a+phi*2-1.3*y);
   const val=(r*max(.45,f+split)+.019*sin(a*3.0-y*14.7));
   const dx=rx*(val*cos(a)+y*lean),dz=rz*(val*sin(a)+.076*cos(phi+.9*y));
   const U=u-dz,rel=base.x+dx-road(U).x,X=e*max(6.23,e*rel);
   const v=road(U,X);
   v.y=base.y+h*(y+slant*cos(a)*.30+.028*sin(2*a+.65*y+phi)+o*.026+.012*sin(a*7+phi));
   if(i<2){
    const floor=snap(U,X).y;
    v.y=min(v.y,floor+(i===0?-(chip?.46:1.64):.12));
   }
   row.push(v);
  }
  if(i>0){
   const prev=rings.at(-1);
   for(let j=0;j<n;j++){
    const k=(j+1)%n,rebate=seam[j][0];
    const shade=mixGround(C[tint],rebate<.78?0x562f31:0xfcd595,rebate<.78?.23:.035);
    B.quad(prev[k],prev[j],row[j],row[k],shade,chip?'talus':'stone');
   }
  }
  rings.push(row);if(i%9===8)yield;
 }
 const rim=rings.at(-1),pole=new T.Vector3();for(const p of rim)pole.add(p);
 pole.multiplyScalar(1/n);pole.y+=.007*h;
 for(let j=0;j<n;j++)B.tri(rim[(j+1)%n],rim[j],pole,C[3],chip?'talus':'stone');
}
// Bedding fractures from a single strike across a fan, not scattered props.
function* fan(ctx,s,e,profile,style){
 const {low,road,B,start,snap}=ctx,R=random(hash(s^18917)),survey=scanBatch(ctx);
 let count=0;
 for(const [d,x,size,ratio] of profile){
  if(ctx.atlasStock){
   const kind=!low&&size>1.1&&count++<2?'boulder':'chip';
   survey.place(kind,s+d-start,e,x,TAU*R(),size*1.32,size*(1.02+.55*R()),size*ratio*1.09,.82+.45*R(),(R()-.5)*.45);
  }else yield* spine(ctx,s+d,e*x,size,size*ratio,size*(1.14+.36*R()),style,true);
  const n=low?4:9;
  for(let i=0;i<n;i++){
   const a=R()*TAU,t=size*(.14+.30*R()**2),at=s+d+sin(a)*(size*ratio*1.6+2*R());
   const foot=max(6.43+.5*t,x+cos(a)*size*1.56);
   if(i===0&&ctx.atlasStock)survey.place('chip',at-start,e,foot,R()*TAU,t*1.32,t*(.93+R()*.61),t*1.13,1.17,(R()-.5)*.31);
   else yield* spine(ctx,at,e*foot,t,t*(.7+R()),t*(.52+R()*.6),style,true);
  }
  yield;
 }
 survey.finish();
}
// Asymmetrical fossil bridge. Cross sections are cut by a real hole;
// layers are wound at variable thickness with an exposed pale caprock.
function* windowRock(ctx,s,x,scale,style){
 const {B,low,road,start,snap}=ctx,q=s-start,N=low?36:72,M=low?16:29;
 const C=rocks[style];
 let prev;
 for(let i=0;i<=N;i++){
  const row=[],t=i/N,a=PI*t,arch=sin(a);
  const run=-22*cos(a)-3.6*sin(2*a)+1.9*sin(3*a);
  const lift=-10+48*pow(arch,.67)+3.6*sin(2*a)+1.46*cos(3*a)+.61*sin(14*a)+.37*sin(23*a+.3);
  const rd=4.27+10.5*pow(1-arch,1.53)+2.95*pow(cos(a+.38),4)+.38*cos(31*a);
  for(let j=0;j<M;j++){
   const b=j*TAU/M,dr=rd*(1+.083*cos(4*b+a*3)+.10*sin(3*b-2*a)+.14*sin(5*a+cos(b))+.063*cos(a*17+b));
   const dx=dr*cos(b)*cos(a),dy=-dr*cos(b)*arch;
   const dz=(.89*dr+2.17)*sin(b)+run*.46+1.98*sin(2*a)+1.21*cos(3*a+b);
   const joint=(lift+dy)*.61+.62*sin(run*.33)+.22*sin(3*b+a*8);
   const breakOff=.21*sin(7*b+33*a)+.38*sin(36*a+sin(3*b))+.59*pow(max(0,cos(joint*1.79)),5);
   const u=q+(dz+breakOff*sin(b))*scale,X=x+scale*(run+dx+.84*cos(a*11+b)+breakOff*cos(b)),v=road(u,X,(lift+dy-.23*breakOff)*scale);
   if(i===0||i===N)v.y=min(v.y,snap(u,X,-2.4).y);
   row.push(v);
  }
  if(prev)for(let j=0;j<M;j++){
   const k=(j+1)%M,outer=cos(TAU*(j+.5)/M);
   const bed=row[j].y+.064*row[j].x+.027*row[j].z+.23*sin(5*a+j*TAU/M);
   const vein=sin(1.53*bed+.70*sin(.24*bed));
   const c=outer>.57?C[0]:vein<-.82?C[1]:vein>.83?C[3]:vein<.16?C[2]:C[4];
   B.quad(prev[j],row[j],row[k],prev[k],c,'stone');
  }
  prev=row;if(i%9===7)yield;
 }
}
// A nine-span masonry rail embankment fans out into the western wash.
// Each springer has a transverse barrel, tapered piers, stone voussoirs,
// two rails and a service ledge. Its trajectory departs from the road.
function* railway(ctx,s,e,style){
 const {road,snap,start,T,B,low}=ctx,u=s-start;
 const N=9,n=low?11:21,cornice=0xc7a276,pier=0x967461,throat=0x61483d,steel=0x493933;
 const span=16.47,rise=8.9,depth=2.61,grade=road(u).y+5.43;
 const P=(t,y,z)=>{
  const v=u+8.14*t+z*.86,x=e*(13.5+span*t-.40*t*t)+z*.48;
  const p=road(v,x);p.y=grade+y+.84*t-.044*t*t;return p;
 };
 for(let i=0;i<=N;i++){
  const plate=P(i,0,0);
  for(const side of [-1,1]){
   const f=side*depth,g=i===0||i===N?.151:.096;
   const toe=(a,b)=>{
    const p=P(i+a,-10,b),U=-p.z,X=p.x-road(U).x;
    return snap(U,X,-2.2);
   };
   const A=P(i-g,-rise-1.05,f),D=P(i+g,-rise-1.05,f),Q=toe(-g*1.36,f*1.25),R=toe(g*1.36,f*1.25);
   B.quad(A,D,R,Q,pier,'concrete');
   if(!low){
    for(let j=1;j<25;j++){
      const h=1.41*j;
      if(h>=min(A.y-Q.y,D.y-R.y))break;
      const l=A.clone().lerp(Q,h/(A.y-Q.y)),r=D.clone().lerp(R,h/(D.y-R.y));
      B.beam(l,r,.051,j%4?0x765b4d:0xd1af84,'concrete',4);
      if(j%4===0)B.beam(l.clone().lerp(r,.28),l.clone().lerp(r,.28).add(new T.Vector3(0,1.35,0)),.042,0x674f43,'concrete',4);
    }
   }
   B.quad(A,Q,toe(-g*1.36,-f*1.25),P(i-g,-rise-1.05,-f),throat,'concrete');
   B.quad(P(i-g*.98,.14,f),P(i+g*.98,.14,f),D,A,pier,'concrete');
   B.beam(P(i-g,-rise-1.03,f),P(i+g,-rise-1.03,f),.28,cornice,'concrete',5,true);
   if(i===N)continue;
   const arc=(j,r,z)=>{
    const a=PI*j/n;
    return P(i+.5-(.405+r*.05)*cos(a),-rise-1.05+(rise+.69*r)*sin(a),z);
   };
   for(let j=0;j<n;j++){
    const A=arc(j,0,f),B1=arc(j+1,0,f),C=arc(j+1,1,f),D=arc(j,1,f);
    B.quad(A,B1,C,D,j%5===2?0xb6906b:j%3===0?0xe4be8d:cornice,'concrete');
    const cap=k=>P(i+.5-.455*cos(PI*k/n),-.02,f);
    B.quad(D,C,cap(j+1),cap(j),j%3?pier:0x947061,'concrete');
    if(side===-1)B.quad(A,arc(j,0,-f),arc(j+1,0,-f),B1,throat,'concrete');
    if(!low&&j%2===0)B.beam(A,D,.042,0x56362e,'oxide',4);
   }
   B.beam(P(i,.1,f),P(i+1,.1,f),.24,cornice,'concrete',6,true);
   B.beam(P(i,.65,.82*side),P(i+1,.65,.82*side),.116,steel,'oxide',5,true);
   B.beam(P(i,1.59,f),P(i+1,1.59,f),.071,steel,'oxide',4);
  }
  if(i<N){
   B.quad(P(i,0,-depth),P(i,0,depth),P(i+1,0,depth),P(i+1,0,-depth),pier,'concrete');
   for(let l=0;l<7;l++){
    const t=i+l/7;
    B.beam(P(t,.36,-1.94),P(t,.36,1.94),.137,0x654d40,'oxide',4,true);
    if(l%2===0)for(const z of [-depth,depth])B.beam(P(t,.049,z),P(t,1.59,z),.067,steel,'oxide',4);
   }
  }
  yield;
 }
 // Broad retaining approach seated into the bank at the first springer.
 for(const z of [-depth,depth]){
  const A=P(0,.32,z),G=P(-.33,-5.23,z),base=p=>snap(-p.z,p.x-road(-p.z).x,-1.83);
  const heel=base(G);
  G.y=heel.y+1.79;
  B.beam(A,G,.228,cornice,'concrete',6,true);
  B.beam(P(0,1.56,z),G.clone().add(new T.Vector3(0,.41,0)),.072,steel,'oxide',5);
  B.quad(A,G,base(G),base(A),pier,'concrete');
  if(z<0){
   const other=P(-.33,0,-z);other.y=base(other).y+1.79;
   B.quad(A,P(0,.32,-z),other,G,cornice,'concrete');
  }
 }
}
const banks=[
 [80,1,0],[7181,1,0],[14644,-1,1],[19087,-1,0],[24289,1,0],[28350,1,2],
 [46726,1,1],[51212,-1,0],[54141,1,2],[59191,-1,0],[65791,-1,1],[71521,-1,0],
 [74341,1,0],[77047,1,2],[84029,-1,0],[89291,1,2],[93567,-1,0],[95974,-1,1],[101443,1,2],[106301,-1,1]
];
const breaks=[
 [134,1,23,3.4,7.3,12,0],[182,1,41.5,7.7,12,25,0],[200,1,73,9,17,34,0],
 [181,1,35.8,8.73,9.4,27.1,0],[208,1,76,7.97,12,30.86,0],
 [289,-1,37,9,12,12,0],[372,1,101,22,35,44,2],[573,1,148,27,34,76,2],
 [65799,-1,19,4.63,6.48,2.8,1],[65878,1,23,7.74,12.7,12,1],
 [65897,1,36,9.92,12.4,17,1],[65921,1,48,10.1,19,23,1],
 [66015,-1,56,10.2,15.4,33,0],[66053,-1,72,13.7,19,47,0],
 [66102,1,83,20.04,25,46,1],[66188,1,113,18.7,29,58,2],
 [66251,-1,84,11,20,43,2],[66291,-1,98,19,26,67,2],
 [95996,-1,15.64,4.5,6,2.1,1],[96089,1,46.4,9,15,17,1],
 [96204,-1,68,10,14,35,0],[96217,-1,81,9.4,14.1,43,0],
 [96287,1,78.4,20.5,23,47,1],[96382,-1,154,29,29,72,2]
];
export function* tiltedShelf(ctx){
 const {start,length}=ctx,inside=s=>s>=start&&s<start+length;
 for(const [s,e,k] of banks){
  if(inside(s))yield* fan(ctx,s,e,[[-15,7.4,.53,1.36],[-11,8.25,1.16,1.62],[-8,9.01,1.42,1.2],[-3,8.31,.89,1.4],[9,7.44,.75,1.61],[12,8.05,1.28,1.37],[24,9.6,1.45,1.86]],k);
  if(s===80||s===65791||s===95974)continue;
  for(let j=0;j<3;j++){
   const at=s+96+j*37;if(!inside(at))continue;
   yield* spine(ctx,at,e*(28+15*j),6.5+3.22*j,12+5.91*j,13+8.4*j,k);
  }
 }
 for(const [s,e,x,w,d,h,k] of breaks)if(inside(s))yield* spine(ctx,s,e*x,w,d,h,k);
 if(inside(187))yield* windowRock(ctx,187,57,1,0);
 if(inside(96019))yield* railway(ctx,96019,-1,1);
}
