// East Bay. Each surveyed basin has its own local mean-water reference.
// The road is the upper terrace; sections, walls and sky frames are in metres.
import {random,hash,smooth} from '../world-route.js';
import {tramFoundry} from './city-foundry.js';
const {sin,cos,PI,abs}=Math;
const cream=0xe6cfa5,rock=0x9b8467,bronze=0x547d71,steel=0x394448,rust=0x963d23,red=0xd25924;
const ink=[0xb3ae9e,0xa47555,0x7e9c9e,0xcdb699,0x9b9993,0xa38067];
const basins=[[101,39061,1]];
const basin=s=>basins.find(([index])=>s>=index*384&&s<(index+2)*384);
export const isCanal=s=>!!basin(s);
export function canalHill(s,x,e){
 const h=basin(s);if(!h)return 0;
 const [i,C,sign]=h,dt=s-i*384;
 const fall=smooth(0,114,dt)*(1-smooth(624,768,dt));
 return fall*(x*sign>0?(-10.7*smooth(.5,5.8,e)*(1-smooth(55,79,e))-2.1*smooth(32,84,e))* (1-smooth(161,241,e)) : (2.8*smooth(28,49,e)+13*smooth(46,122,e))*(1-smooth(158,229,e)));
}
export function canalShape({s,nominal}){
 const b=basin(s);if(!b)return nominal;
 let [i,C,side]=b;const p=s-i*384,cut=smooth(0,171,p)*(1-smooth(598,768,p));
 const wave=s-C;
 return {...nominal,y:nominal.y+cut*(6.5-10.3*smooth(-12,136,wave)+1.35*sin(wave*.012+2.6)),
 x:nominal.x+cut*side*(-14.5*smooth(17,165,wave)+19.2*smooth(180,321,wave)),w:nominal.w-.95*cut};
}
function* southRail(K,road,ground,s,side,low){
 const {quad,tri,beam,box,add,arr}=K,c=arr(road(s,0)),N=low?16:32;
 const p=(x,y,d)=>[c[0]+side*x,c[1]+y,c[2]+.42*x+d];
 // The missing central deck is deliberately staggered. The rearmost
 // buckled end never drops into the riding envelope.
 for(const sign of [-1,1]){
  const offset=sign===1?4.45:1.23, end=sign===1?87:62;
  const P=(t,y,z)=>p(t*sign,y,z);
  for(let side0 of [-1,1]){
   const f=side0;
   for(let x=offset;x<end-.01;x+=3.6){
    const nx=Math.min(end,x+3.6);
    quad(P(x,10.61,-3.61),P(nx,10.61,-3.61),P(nx,10.61,3.61),P(x,10.61,3.61),0x5d5451,9,3.6,7.22);
    quad(P(x,9.47,-3.61),P(nx,9.47,-3.61),P(nx,9.47,3.61),P(x,9.47,3.61),0x675c4d,3,3.6,7.2);
    quad(P(x,9.47,f*3.61),P(nx,9.47,f*3.61),P(nx,10.61,f*3.61),P(x,10.61,f*3.61),rock,3,3.6,1.14);
    for(let y of [9.57,10.46,11.86])beam(P(x,y,f*3.64),P(nx,y,f*3.64),.118,y<11?red:steel,4);
    for(let j=0;j<2;j++){
     const X=x+j*(nx-x)/2;beam(P(X,10.42,f*3.54),P(X,11.89,f*3.54),.067,steel,4);
     if(!low)beam(P(X,9.41,f*3.65),P(X,10.53,f*3.65),.07,rust,4);
    }
   }
   if(f>0)for(let j=0;j<12;j++){
    const z=-3.6+.6*j,Y=9.41+.55*sin(j*3.11+j*.42);
    const t=P(offset-.56-.58*cos(j*1.7),Y,z+.39);
    tri(P(offset,10.61,z),P(offset,10.61,z+.6),t,j%2?0xc6a57f:rock,3);
    beam(P(offset+.38,10.46,z),P(offset-1.16-.21*sin(j*4.81),Y-.82,z+.19),.048,rust,4);
   }
  }
  for(let x of sign===1?[13.8,57.6,84.7]:[13.8,38.5,59]){
   // Each abutment continues to actual grade, including the lower canal.
   const Q=P(x,0,0),u=-Q[2],dx=Q[0]-road(u).x,base=ground(u,dx,-1.81);
   const h=9.31+c[1]-base.y;
   box(base,3.33,h,5.19,0xb09872,3);
   box(P(x,8.45,0),4.58,.67,5.72,cream,3);
   box(P(x,9.11,0),5.58,.39,6.58,rock,3);
   for(let f of [-1,1])beam(P(x,3.16,f*2.21),P(x+f*6.26,9.26,f*2.21),.44,red,4);
  }
  yield;
 }
 // A riveted steel bow rises across the navigable gap on one bank only.
 const arch=(t,y,z)=>p(13.65+t*44.14,10.53+15.2*4*t*(1-t)+y,z);
 for(const f of [-1,1]){
  for(let j=0;j<N;j++){
   const a=j/N,b=(j+1)/N,M=t=>f*2.92;
   for(const y of [0,2.16]){
    beam(arch(a,y,M(a)),arch(b,y,M(b)),.317,rust,4);
    beam(arch(a,y+.28,M(a)),arch(b,y+.28,M(b)),.094,red,4);
   }
   beam(arch(a,j%2?0:2.16,M(a)),arch(b,j%2?2.16:0,M(b)),.166,red,4);
   if(j%2===0){
    const x=13.65+44.14*a;beam(p(x,10.58,f*2.92),arch(a,2.16,f*2.92),.094,steel,4);
    beam(arch(a,1.8,2.94),arch(a,1.8,-2.94),.166,red,4);
    beam(arch(a,1.92,2.94),arch(b,1.92,-2.94),.117,rust,4);
    box(arch(a,-.23,f*3.03),.65,.87,.40,rust,4);
   }
  }
  yield;
 }
}
// A tide wall cradles the deck; coarse rails are battered into stone blocks.
// The stair landing, rail, and water are separate layers, not a ground tint.
export function* drawCanal(K,{start,length,road,ground,widthAt,low,seed,fabricTower,streetlamp,vehicle,lot,streetSign}){
 const [index,C,side]=basin(start);const first=start===index*384;
 const {box,quad,beam,tri,tree,shrub,shadeGrid,arr,add}=K;
 const R=random(hash(seed^28443)),N=length,U=C-start;
 const A=(t,x,y=0)=>arr(road(t,side*x,y)),G=(t,x,y=0)=>arr(ground(t,side*x,y));
 const plate=(u,d,y)=>A(u,widthAt(u)+d,y), profile=(u,d,y)=>A(u,-widthAt(u)-d,y);
 const water=road(U).y-13.2;
 for(let i=0;i<N;i+=3){
  const j=Math.min(N,i+3);
  for(const [F,span] of [[plate,1.9],[profile,5.16]]){
   const q=F===plate;
   quad(F(i,.12,.11),F(j,.12,.11),F(j,span,.11),F(i,span,.11),q?0xc1a57e:0xb29d82,9,3,span);
   quad(F(i,.12,-.11),F(j,.12,-.11),F(j,.12,.15),F(i,.12,.15),cream,3,3,.2);
   if(q){
    quad(F(i,span,-15),F(j,span,-15),F(j,span,.16),F(i,span,.16),rock,2,3,15);
    const steep=R()<.35;
    if(i%9===0){
     box(F(i,1.47,.07),.48,1.19,.59,rock,3);
     box(F(i,1.47,1.24),.64,.17,.68,cream,3);
    }
    for(const y of [.44,1.08])beam(F(i,1.47,y),F(j,1.47,y),y<1?.046:.078,bronze,4);
    beam(F(i,1.47,.05),F(i,1.47,1.16),.058,bronze,4);
    if(steep)shrub(F(i,.90,.085),.44+R()*.47,R,0x8a9342,low?4:8);
   }
  }
  const here=start+i;
  if(here>index*384+33&&here<index*384+739){
   const P=(s,x)=>{const J=A(s,x);J[1]=water;return J;};
   quad(P(i,7),P(j,7),P(j,72),P(i,72),0x618481,24,3,65);
  }
  if(i%36===0)yield;
 }
 // A retained bank, stepped apartments and painted service gantries beyond
 // the waterline, separated by 3 different degrees of atmospheric attenuation.
 for(let k=0;k<9;k++){
  const t=k*42+24,d=17+R()*9,x=side*(73+R()*15),h=9+R()*24;
  const p=G(t,Math.abs(x),-1.91);
  fabricTower(t,x,p,16+R()*6,d,h,k%3,342+k*45,ink[k%6],false,(k+1)%3);
  fabricTower(t+16,x*1.73,G(t+16,Math.abs(x)*1.73,-5.2),27+(k%3)*4,34,39+R()*63,(k+2)%3,3214+k*67,ink[(k+3)%6],false,k%3);
  if(k%2===0)yield;
 }
 for(let k=0;k<11;k++){
  const t=k*33+21;
  const d=first?t-U:365+t,x=-(18+R()*4);
  if(!first||d<-27||d>88)lot(t,side*x,12.8,19,9+R()*15,true);
  if(!first||d<-12||d>71)fabricTower(t,side*(-50-R()*3),G(t,-52,-3.4),18,25,19+R()*31,(k+2)%3,3987+k*83,ink[k%6],false,k%3);
  for(let j=0;j<3;j++){
   const v=t+j*6-7;const S=j===2?1:-1;
   if(!first||d<-9||d>71||S>0){
    const x0=S>0?11.1+R()*6:-8.31-R()*1.54;
    const p=S<0?profile(v,4.28,-.21):G(v,x0,-.62);
    tree(p,5.9+R()*6.4,R,0x67794d,low,.71);
   }
  }
  if(!first||abs(d)>43)streetlamp(t,-side);
  yield;
 }
 if(first){
  // Terraced garden catches the embankment below the station's steps.
  // Every stone tread is supported; the exposed face returns at the ends.
  const court=(v,d,h)=>A(U+v,-d,h);
  for(let i=0;i<12;i++){
   const t=-34+i*3.5,F=(x,y,z=0)=>court(t+z,x,y);
   for(let step=0;step<4;step++){
    const x=10+step*1.21, y=.17+step*.216;
    quad(F(x,-.86),F(x,y),F(x,y,3.5),F(x,-.86,3.5),rock,3,3.5,1.2);
    quad(F(x,y),F(x+1.21,y),F(x+1.21,y,3.5),F(x,y,3.5),0xaf997a,9,3.5,1.21);
    beam(F(x,y+.01),F(x,y+.01,3.5),.044,cream,3);
   }
   const h=1.44+.59*sin(i*.593);
   for(const x of [14.81,23.67]){
    quad(F(x,-1.4),F(x,h),F(x,h,3.5),F(x,-1.4,3.5),0x9c7857,16,3.5,h+1.4);
    beam(F(x,h),F(x,h,3.5),.185,cream,3);
   }
   quad(F(14.8,h-.14),F(23.7,h-.14),F(23.7,h-.14,3.5),F(14.8,h-.14,3.5),0x797850,0,3.5,8.9);
   for(let f of [0,3.5])quad(F(14.8,-1.4,f),F(23.7,-1.4,f),F(23.7,h,f),F(14.8,h,f),rock,3,8.9,h+1.4);
   if(i%3===0)tree(F(19,h-.34,1.8),8.6+R()*5.7,R,0x768544,low,.94);
   if(i%4===3)tree(F(28,-.13,1.4),14+R()*7,R,0x6a834c,low,1.11);
   for(let v=0;v<3;v++)shrub(F(15.54+R()*1.9,h-.08,v+.36),.9+R()*.61,R,v===0?0x927336:0x748543,low?5:10);
   if(i%3===1){
     beam(F(10.7,.13,1.23),F(10.7,1.17,1.23),.066,steel,4);
     beam(F(10.7,1.17,1.23),F(14.77,1.93,1.23),.069,bronze,4);
   }
   if(i%3===2)yield;
  }
  // Behind the garden: arched retaining arcade and its delivery lane.
  for(let i=0;i<6;i++){
   const t=-32+i*7.01,F=(x,y,z)=>court(t+z,x,y);
   box(F(35,-3.8,0),6.48,8.31,7.21,0xa67755,16);
   box(F(35,4.41,0),6.9,.32,7.31,cream,3);
   box(F(31.53,-.14,0),.53,3.22,5.63,0x423e36,7);
   for(let v of [-1,1])box(F(31.46,-.23,v*3.16),1.16,4.63,.83,rock,3);
   for(let j=0;j<10;j++){
    const arc=(a,r)=>F(30.93,1.79+r*.69*sin(a*PI/10),r*cos(a*PI/10));
    tri(arc(j,2.76),arc(j+1,2.76),F(30.93,1.79,0),0x2b3332,7);
    quad(arc(j,2.76),arc(j+1,2.76),arc(j+1,3.37),arc(j,3.37),j%2?rock:cream,3,.85,.51);
   }
   if(i%2===0)yield;
  }
  const X=-14.64;yield* tramFoundry(K,A(U+21.2,X,-.83),low,side);
  // Remnant granite curbs, steel hoops and cable hangers surround the engine house.
  for(let i=0;i<6;i++){
   const t=U+9.36+i*3.79;
   box(profile(t,3.78,.07),.24,.72,.24,steel,4);
   if(i%2===1)shrub(profile(t,3.14,.11),.94,R,0x88a751,10);
  }
  for(let j=0;j<3;j++){
   const t=U+31+j*3.46;
   box(A(t,-10.14,-1.42),7.41,1.5+j*.25,3.41,rock,3);
   for(let v=0;v<3;v++)box(A(t+1.52-v*.33,-10.14,.03+j*.26+.091*v),7.44,.091,.34,cream,3);
  }
  yield;
  // Ground contact under the depot and between its doorways and the street.
  for(let k=0;k<6;k++){
   const m=U+8+4*k;
   quad(A(m,-9.94,.13),A(m+4,-9.94,.13),A(m+4,-14.81,.15),A(m,-14.81,.15),0xa89378,9,4,4.87);
   shadeGrid((x,z)=>A(m+2+2*z,-12.31+2.31*x,.163),.52,5,4);
   if(k>0&&k%2===0){
    box(A(m,-11.17,.16),1.1,.72,2.11,rock,3);
    box(A(m,-11.17,.84),1.19,.15,2.19,cream,3);
    shrub(A(m,-11.17,.96),.94,R,0x687c36,11);
   }
  }
  // A canopy on the left occludes only the near corner. From the opposite
  // bank, the outline of the arch can be read through gaps in the trees.
  for(const [a,b,h] of [[8,-7.2,8.2],[39,-11.5,11.5],[45,-16.4,14.5],[52,-36,9.8],[2,11.4,8.2],[76,-12.4,13.1],[88,-9.6,6.7]]){
   const u=U+a;tree(G(u,b,-.09),h,R,0x9b9847,low,.76);
  }
  yield* southRail(K,road,ground,U+59,side,low);
  // Tall civic marker, cool faience body and a copper lantern on its top.
  const L=U+106,X0=-23.2,T=G(L,X0,-.67),S=(x,y,z)=>add(T,[side*x,y,z]);
  for(const [w,y,h,c] of [[19.71,0,8.7,0xaf8767],[15.16,8.66,23.41,0xdfb780],[11.63,32,6.24,0xceb27e],[8.22,38.21,4.7,0x658581]]){
   box(S(0,y,0),w,h,w,c,1,0,2,y);
   for(const f of [-1,1])for(const j of [-1,1])box(S(f*(w*.5-.22),y,j*(w*.5-.26)),1.03,h+.93,1.05,cream,3);
   box(S(0,y+h-.14,0),w+.75,.46,w+.74,cream,3);
  }
  for(let j=0;j<12;j++){
   const lo=(o,r,h)=>S(r*cos(o*PI/6),h,r*sin(o*PI/6));
   tri(lo(j,5.77,42.89),lo(j+1,5.77,42.89),S(0,49.11,0),bronze,21,3.5,5.8);
  }
  beam(S(0,47.2,0),S(0,53.7,0),.19,steel,4);
  yield;
 }
}
