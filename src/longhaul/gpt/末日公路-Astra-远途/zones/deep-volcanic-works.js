// Fieldwork footprints in absolute road metres: flash separators, exposed
// silica vents, and a mothballed steam collection line near the last cone.
import {random,hash} from '../world-route.js';
import {frame,mixGround} from './arid-models.js';
const {sin,cos,max,min,PI}=Math;
export const leases=[
 [192,1,1],[1243,-1,0],[3510,1,1],[8043,-1,2],[13371,-1,1],[18567,1,2],
 [20944,1,1],[22340,-1,1],[23688,1,1],[25156,1,1],[28890,-1,1],[30224,1,1],
 [34822,1,2],[39232,1,1],[43150,-1,2],[45024,1,0],[46789,-1,1],[50832,-1,2],
 [54503,1,1],[56309,-1,1],[58865,-1,1],[62912,1,1],[64622,-1,1],[68022,1,0],
 [68718,-1,0],[69435,1,2],[70205,-1,0],[71385,1,0],[71992,1,2],[72625,-1,0],
 [73700,1,0],[74800,1,2],[75902,-1,0],[76825,1,0],[77733,-1,2],[78528,1,0],
 [79123,1,1],[80326,1,1],[81052,-1,1],[81567,1,1],[82620,-1,1],[83166,-1,1],
 [84208,1,1],[85281,1,1],[85834,1,1],[86825,1,1],[88214,-1,1],[90011,1,1],
 [91322,-1,2],[92422,1,2],[94208,-1,1],[95564,-1,2],[96535,1,2],[97166,1,1],
 [98348,-1,2],[98428,-1,0],[99392,1,2],[100365,-1,2],[101123,-1,1],[103412,-1,2],[106623,-1,1]
];
function* terrace(ctx,u,e,R){
 const {snap,B,nozzles,low}=ctx;
 // Terraced bowls with a dark throat, mineral crust and an open air column.
 for(let j=0;j<6;j++){
  const r=1.94+R()*3.06,h=.51+r*(j===2?.81:.33+.41*R()),ph=R()*PI;
  const x=e*(j===2?13.2:11.5+r+.55*j+R()*7),s=u+j*8.4-23+4*R(),pos=snap(s,x);
  const n=low?12:23,rings=[[1.23,-.56],[1,.12],[.85,.32],[.65,.41],[.57,.59],[.45,.63],[.387,.91],[.25,1],[.15,.90],[.08,.56]];
  const tones=[0x74635c,0xb28b5d,0xc9b495,0xa87539,0xdcbb79,0xddd0ae,0xeee0bc,0xc6893e,0x563323];
  let line;
  for(let i=0;i<=n;i++){
   const t=i*2*PI/n,w=1+.13*sin(t*4+ph)+.073*cos(9*t),step=sin(t*3+ph);
   const band=rings.map(([d,y],k)=>{
    const z=s+r*d*w*sin(t),dx=x+r*d*w*cos(t),a=snap(z,dx);
    a.y=min(1,d*.79)*a.y+max(0,1-d*.79)*pos.y+h*(y+.073*step+.039*cos(7*t+k))-(k===0?1:0);return a;
   });
   if(line)for(let k=0;k<band.length-1;k++)B.quad(line[k],line[k+1],band[k+1],band[k],mixGround(tones[k],0xdcb460,.19+.15*step),'evaporite');
   line=band;
  }
  const p=pos.clone();p.y+=h*.92;
  nozzles.push({p,lift:j===2?26:3.2+R()*10,style:j<3?0:1,field:[.63*e,-.58,.63,ph]});
  yield;
 }
}
function* plant(ctx,u,e,retired,R){
 const {T,B,snap,road,nozzles,low}=ctx;
 const iron=retired?0x7d4935:0x625b58,jacket=retired?0x9a7960:0xbabab5,rust=0xb96338,
  primer=0xc9813f,metal=0x6e716f,old=0x504237;
 // Follow the *actual* graded slope at each bent. Parallel insulated lines
 // separate to offset a thermal expansion loop, each with its own couplings.
 const spans=retired?11:15,x=retired?10.1:12.85,at=i=>u+(i-spans*.5)*6.1;
 let prev,bent;
 for(let j=0;j<=spans;j++){
  const d=at(j),a=snap(d,x*e),top=max(a.y+2.75,road(d).y+3.2)+.17*sin(j*.43);
  const f=frame(T,a),ht=top-a.y;
  for(const side of [-1,1]){
   const L=1.04*side,y=snap(d,e*x+L).y-a.y;
   B.box(f,L,y-.26,0,.83,1.32,.97,0x958275,'concrete');
   B.box(f,L,(ht+y)*.5,0,.15,ht-y,.17,iron,'oxide');
   B.beam(f(L,.31+y,0),f(-L,ht-.21,0),.059,iron,'oxide',4);
  }
  B.box(f,0,ht-.12,0,2.6,.22,.31,old,'oxide');
  // The disused line still carries a Warren truss, its expansion joints
  // and a narrow walkboard. End caps and bolted flanges close the open ends.
  if(retired){
   const near=f(-e*1.17,ht-.13,0),far=f(e*1.17,ht-.13,0);
   const upper=near.clone();upper.y+=1.72;
   B.beam(near,upper,.064,iron,'oxide',5);
   if(bent){
    for(const [a,b,r] of [[near,bent.near,.18],[far,bent.far,.18],[upper,bent.upper,.071]])B.beam(a,b,r,old,'oxide',4);
    for(let t=0;t<4;t++){
     const A=(t%2?upper:near).clone().lerp(t%2?bent.upper:bent.near,t*.25);
     const C=(t%2?near:upper).clone().lerp(t%2?bent.near:bent.upper,(t+1)*.25);
     B.beam(A,C,.066,iron,'oxide',4);
     B.beam(A.clone().addScalar(.063),A.clone().addScalar(-.063),.093,metal,'oxide',6,true);
    }
    B.wire(near,bent.near,.71,.023,old,'oxide',5);
   }
   bent={near,far,upper};
   if(j===0||j===spans){
    const dz=j===0?1:-1;
    for(const [side,r] of [[1,.424],[-1,.286]]){
     const x=side*.55*e,y=ht+r;
     B.beam(f(x,y,0),f(x,y,dz*.12),r+.103,rust,'oxide',14,true);
     B.beam(f(x,y,dz*.12),f(x,y,dz*.16),r*.85,metal,'sheet',14,true);
     for(let l=0;l<8;l++)B.box(f,x+r*cos(l*PI/4),y+r*sin(l*PI/4),dz*.13,.066,.066,.11,old,'oxide');
    }
   }
  }
  const row=[];
  for(const side of [-1,1]){
   const v=(side+1)*.5,lift=!retired&&(j===5||j===6)?2.32:0;
   const r=side===1?.424:.286,t=f(e*side*.55,ht+r+lift,0);row.push(t);
   if(prev&&!(retired&&side===1&&(j===3||j===8))){
    const from=prev[v],coating=retired&&j%4===1?iron:jacket;
    B.beam(from,t,r,coating,'sheet',low?7:13,true);
    for(const m of (low?[.94]:[.08,.48,.94])){
     const short=t.clone().lerp(from,m);
     B.beam(short,t.clone().lerp(from,m+.024),r+.061,m===.48?metal:rust,'oxide',10,true);
    }
   }
  }
  prev=row;
  if(j%3===0)yield;
 }
 if(retired)return;
 // Service deck and vertically banded pressure vessels. Both feet of each
 // support sample the rendered mesh; the gallery is on a common datum.
 const p=snap(u,e*20);p.y=max(p.y,road(u).y+1);
 const F=frame(T,p),P=(x,y,z)=>F(e*x,y,z),box=(x,y,z,w,h,d,c)=>B.box(F,e*x,y,z,w,h,d,c,'oxide');
 const post=(a,b,r,c,n=6)=>B.beam(a,b,r,c,'oxide',n,true);
 const h=9.1+R()*5.2;
 for(let i=-1;i<=1;i++){
  const z=i*5.7,H=h+i*.52;
  for(const x of [-1.16,1.16])for(const t of [-1,1]){
   const q=P(x,0,z+t),base=snap(-q.z,q.x-road(-q.z).x,-.76);
   post(base,P(x,2,z+t),.19,iron);
   post(P(x,.12,z+t),P(-x,2,z+t),.07,old,4);
  }
  const tube=(a,b,r,c,d=r)=>B.beam(P(0,a,z),P(0,b,z),r,c,'sheet',low?10:19,true,d);
  tube(1.34,2.31,.63,iron,1.97);tube(2.31,H,1.97,jacket);tube(H,H+.68,1.97,metal,.83);
  for(let y=2.36;y<=H;y+=1.68)tube(y,y+.14,2.025,iron);
  tube(H+.65,H+2.12,.48,old);tube(H+1.92,H+2.18,.64,primer);
  post(P(0,3.61,z),P(-5.5,3.61,z),.36,jacket,11);
  const junction=snap(u-z,e*x);junction.y=max(junction.y+2.75,road(u-z).y+3.2)+.33;
  post(P(-5.5,3.61,z),junction,.36,iron,11);
  for(const t of [-1,1])post(P(-2.1,1.1,z+t*.29),P(-2.1,H+.62,z+t*.29),.048,iron);
  for(let k=1.33;k<H+.67;k+=.37)box(-2.1,k,z,.072,.071,.63,primer);
  if(i===1||R()<.5)nozzles.push({p:P(0,H+2.2,z),style:1,lift:16+R()*19,field:[e*.52,-.91,.43,R()*PI]});
  yield;
 }
 box(-3.04,h-.93,0,1.55,.23,16.43,metal);
 for(let i=-4;i<=4;i++){
  box(-3.77,h-.39,2*i,.069,1.16,.076,primer);
  if(i%2===0)post(P(-3.71,h-1.04,i*2),P(-1.31,h-3.27,i*1.54),.096,old,4);
 }
 for(let y of [-.44,.19])box(-3.77,h+y,0,.075,.059,16.06,primer);
 yield* gallery(ctx,u,e,h,P,box,post);
}
export function* steamWorks(ctx){
 const {start,length}=ctx;
 for(const [s,e,type] of leases)if(s>=start&&s<start+length){
  const R=random(hash(s*17041));
  if(type===1)yield* terrace(ctx,s-start,e,R);else yield* plant(ctx,s-start,e,type===2,R);
 }
}

// A walkable industrial scale between the roadside and the caldera: a
// switchback gallery, slotted pump shed, conduits, cables and inspection lights.
// z+ faces the approaching camera; the deck sits on individually seated piers.
function* gallery(ctx,u,e,h,P,box,post){
 const {B,road,snap,low}=ctx,iron=0x594035,galv=0xb5b5a3,brass=0xfab15c,slate=0x374249;
 const datum=P(0,0,0).y,deck=h-.8,Z=9.42;
 const beam=(x,y,z,X,Y,D,r,c)=>post(P(x,y,z),P(X,Y,D),r,c,4);
 const light=(x,y,z,dx,dy,dz,c)=>B.box((x,y,z)=>P(x,y,z),x,y,z,dx,dy,dz,c,'light');
 for(const x of [-4.24,1.82])for(const z of [8.42,13.6,-8.53]){
  const q=P(x,0,z),foot=snap(-q.z,q.x-road(-q.z).x).y-datum;
  box(x,(foot+deck)*.5-.18,z,.244,deck-foot+.36,.224,iron);
  box(x,foot-.39,z,1.14,1.82,1.05,0x9a8b7a);
  for(let j=0;j<3;j++){
   const y=(deck+1)*j/3;
   if(z===8.42)beam(x,y,z,x,y+deck/3,13.6,.096,slate);
   if(z===13.6)beam(x,y,z,x,y+deck/3,8.42,.096,slate);
  }
 }
 for(let i=0;i<=4;i++){
  const y=1.34+(deck-1.34)*i/4,sign=i%2?1:-1,x=sign>0?-2.95:.62;
  box(x,y,11.13,1.92,.168,4.87,slate);
  for(let z of [8.7,13.4])box(x,y-.095,z,2.13,.29,.18,iron);
  for(let z of [8.8,10.42,11.95,13.42])box(x+sign*.83,y+.51,z,.068,1.1,.068,brass);
  for(let v of [.56,1.05])box(x+sign*.83,y+v,11.11,.078,.076,4.78,brass);
  if(!i)continue;
  const A=i%2?-2: -.33,D=i%2?-.33:-2,run=3.48,d=(deck-1.34)/4;
  // Two runs offset in plan, with stair stringers and handrails.
  const z=i%2?12.37:9.89;
  for(const t of [-.65,.65]){
   beam(A,y-d,z+t,D,y,z+t,.123,iron);
   beam(A,y-d+1,z+t,D,y+1,z+t,.054,brass);
   beam((A+D)*.5,y-d*.5,z+t,(A+D)*.5,y-d*.5+1,z+t,.04,brass);
  }
  const steps=low?6:11;
  for(let j=1;j<=steps;j++)box(A+(D-A)*j/steps,y-d+d*j/steps,z,run/steps,.071,1.39,galv);
  if(i%2){
   box(-4.27,y+1.42,13.58,.57,.22,.37,iron);
   light(-4.27,y+1.36,13.69,.47,.12,.22,0xffdd9f);
  }
  yield;
 }
 // Screened service pod mounted above the feed lines, glass sat back under
 // a cantilever. Deliberately staggered louvers and external steel mullions.
 const base=max(5.53,deck*.57);
 box(-3.19,base,-3.38,4.29,.35,8.43,slate);
 box(-3.19,base+1.14,-3.38,4.04,2.04,8.13,0xb9a183);
 box(-3.32,base+2.24,-3.38,4.87,.25,8.87,iron);
 for(let j=0;j<6;j++){
  const z=-6.69+1.31*j;
  box(-5.24,base+1.28,z,.12,1.09,1.21,slate);
  light(-5.32,base+1.28,z,.036,.79,1.04,j===2?0x594b40:j===3?0xc88239:0xffc575);
  for(const v of [-.29,0,.29])box(-5.38,base+1.28+v,z,.08,.044,1.12,iron);
  box(-5.34,base+.12,z,.13,.62,.19,iron);
  if(!(j%2))beam(-5.31,base-.08,z,-1.97,base-2.3,z,.145,slate);
 }
 for(const x of [-3.2,.9]){
  box(x,deck+.6,-8.53,.136,3.49,.136,galv);
  light(x,deck+2.48,-8.53,.17,.31,.17,0xff6234);
  B.wire(P(x,deck+2.22,-8.53),P(x,deck+1.67,13.57),1.27,.025,slate);
 }
 // Two delivery risers, return elbows, collars and hand wheels on the
 // exposed outer face, with a sectional overhead instrument header.
 for(const x of [-4.05,-3.31]){
  const z=7.61;
  post(P(x,1.72,z),P(x,deck+1.52,z),.162,galv,9);
  post(P(x,deck+1.52,z),P(x,deck+1.52,-7.26),.162,galv,9);
  for(let y=2.2;y<deck;y+=1.72)post(P(x,y,z),P(x,y+.139,z),.226,iron,8);
  if(!low)for(let j=0;j<12;j++){
   const a=PI*j/6,b=PI*(j+1)/6;
   beam(x+.31*cos(a),4.57+.31*sin(a),z+.32,x+.31*cos(b),4.57+.31*sin(b),z+.32,.041,0xc4582e);
  }
 }
}
