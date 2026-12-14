// Small working commons. All dimensions in metres: the hurdled fold follows
// the actual ground triangle, masonry climbs the bank, the sailing hull cuts
// through the level of the same loch mesh (not the road's local height).
import {hash,random} from '../world-route.js';
const {abs,sin,cos,min,max,PI}=Math,TAU=PI*2;
const quartz=[.731,.692,.574],slate=[.441,.451,.422],lichen=[.546,.527,.382],
  timber=[.437,.291,.194],ash=[.626,.446,.274],rope=[.695,.599,.456],steel=[.293,.335,.339],
  tar=[.148,.190,.216],brass=[.802,.545,.257],tile=[.641,.282,.166],ivory=[.931,.889,.754];
const tint=(c,f)=>c.map(x=>x*f);
function up(p,h){const r=p.clone();r.y+=h;return r;}
function base(ctx,s,x,rot=0){
 const {road,ground,start}=ctx,A=ground(s-start,x),S=sin(rot),C=cos(rot);
 const point=(u,h,v)=>A.clone().add({x:C*u+S*v,y:h,z:-S*u+C*v});
 const foot=(u,v,h=0)=>{const p=point(u,0,v);return ground(-p.z,p.x-road(-p.z).x,h);};
 return {A,point,foot};
}
function dryWall(ctx,station,side,vals,depth=.43,seed=503){
 const {a,ground:G,start,low}=ctx,r=random(hash(station^seed));
 let prev;
 for(const [ds,x,high] of vals){
  const q=G(station+ds-start,side*x),now={q,high};
  if(prev){
   const {q:p,high:H}=prev;
   const axis=q.clone().sub(p);axis.y=0;const L=axis.length();
   const m=a.vec(-axis.z,0,axis.x).normalize();
   const get=(v,y,w)=>p.clone().lerp(q,v).addScaledVector(m,w).add({x:0,y:y*(H+(high-H)*v),z:0});
   const rows=low?2:3;
   for(let j=0;j<rows;j++){
    const slices=Math.ceil(L/(low?.88:.61));
    for(let k=0;k<slices;k++){
     const b=k===0?0:(k+(j%2?.28:0))/slices,d=min(1,(k+1+(j%2?.28:0))/slices);
     const h=j===0?-.33:j/rows-.018,t=(j+1)/rows+.028*r();
     const cap=depth*(.45+.064*r())*(1-.22*h),chip=.019/L;
     const col=tint(j===rows-1?(r()>.53?lichen:quartz):slate,.83+.34*r());
     for(const s of [-1,1]){
      const B=get(b,h,cap*s),C=get(d,h,cap*s),D=get(d-chip,t,.95*cap*s),E=get(b+chip,t,.95*cap*s);
      a.quad(B,C,D,E,col,0,.94);
     }
     if(j===rows-1)a.quad(get(b,t,-cap),get(d,t,-cap),get(d,t,cap),get(b,t,cap),tint(col,1.04),0);
     if(k===0||k===slices-1){const at=k===0?b:d;
       a.quad(get(at,h,-cap),get(at,h,cap),get(at,t,cap),get(at,t,-cap),col,0);}
    }
   }
  }
  prev=now;
 }
}
function round(a,q,rx,h,rz,col,n,k=0,yaw=0){
 const white=k===4;
 const vertex=(i,j)=>{
  const f=i*TAU/n,g=(j/5-.5)*PI,v=white?1+.068*sin(f*4+g*3)*cos(g):1;
  const u=v*rx*cos(f)*cos(g),z=v*rz*sin(f)*cos(g);
  return q.clone().add({x:u*cos(yaw)+z*sin(yaw),y:h*sin(g)*v,z:z*cos(yaw)-u*sin(yaw)});
 };
 for(let j=0;j<5;j++)for(let i=0;i<n;i++){
   const c=tint(col,.83+.063*j+.041*sin(i*2+j*3));
   a.quad(vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1),c,k);
 }
}
function fold(ctx,s,x,rot){
 const {a,low}=ctx,{foot:f,point:p}=base(ctx,s,x,rot);
 const fence=[[-3.55,1.71],[-3.55,3.34],[-2.09,4.5],[.11,4.9],[2.31,4.08],[3.22,2.32],[3.28,.55],[3.15,-1.73],[1.81,-3.68],[-.13,-4.42],[-2.56,-3.74],[-3.59,-2.22],[-3.63,-.41]];
 let last;
 for(const [dx,dz] of fence){
  const home=f(dx,dz);a.beam(up(home,-.24),up(home,1.14),.126,.137,timber,1);
  if(last)for(const h of [.32,.65,.97])a.beam(up(home,h),up(last,h),.071,.094,tint(ash,.83+h*.21),1);
  last=home;
 }
 const gate=(v,y)=>up(f(-3.63+.08*v,-.41+v*2.12),y);
 for(let k=0;k<=3;k++)a.beam(gate(.012,.17+.24*k),gate(.98,.17+.24*k),.094,.13,ash,1);
 a.beam(gate(.021,.18),gate(.98,.92),.09,.122,timber,1);
 for(const y of [.21,.92])a.beam(gate(-.05,y),gate(.18,y),.12,.059,steel,5);
 const herd=[[-1.27,1.31,.09,1],[-.39,2.67,1.1,.83],[.79,-1.44,.78,1.19],[1.68,.52,-.66,.82],[-1.25,-1.65,1.44,.94]];
 for(const [u,v,theta,k] of herd){
   const L=(x,z,y=0)=>up(f(u+k*(cos(theta)*x+sin(theta)*z),v+k*(cos(theta)*z-sin(theta)*x)),k*y);
   const body=L(0,0,.662);
   round(a,body,.34*k,.32*k,.573*k,tint(ivory,.94+.08*sin(x+u)),low?6:10,4,theta);
   for(const x of [-.19,.19])for(const z of [-.33,.28])a.beam(L(x,z,-.046),L(x,z,.58),.085,.092,tar,1);
   const head=L(0,.564,.51);
   round(a,head,.183*k,.172*k,.26*k,slate,low?5:8,0,theta);
   for(const d of [-1,1])a.beam(L(d*.087,.536,.621),L(d*.275,.477,.67),.088,.073,tar,1);
 }
}
function well(ctx,s,x,rot){
 const {a,low}=ctx,{A,foot,point:p}=base(ctx,s,x,rot);
 const n=low?14:22,r=random(hash(s));
 const q=(i,y,r)=>p(cos(i*TAU/n)*r,y,sin(i*TAU/n)*r);
 let bottom=0;
 for(let i=0;i<n;i++)bottom=min(bottom,foot(cos(i*TAU/n)*1.23,sin(i*TAU/n)*1.23).y-A.y);
 for(let j=0;j<5;j++){
  const top=.298+j*.219;
  for(let i=0;i<n;i++){
   const v=i+.5*(j%2),l=j===0?bottom-.34:top-.218,t=top-.009-.017*r();
   const R=j===4?1.25:1.119+.046*r(),I=.86,c=tint(j===4?quartz:lichen,.81+.34*r());
   a.quad(q(v,l,R),q(v+1,l,R),q(v+1,t,R-.017),q(v,t,R-.017),c,0);
   a.quad(q(v,l,I),q(v,t,I),q(v+1,t,I),q(v+1,l,I),tint(slate,.61),0);
   a.quad(q(v,t,I),q(v,t,R),q(v+1,t,R),q(v+1,t,I),c,0);
   if(j===0)a.tri(q(v,.287,I),q(v+1,.287,I),p(0,.287,0),tar,5);
  }
 }
 for(const d of [-1,1]){
   a.beam(p(d*1.04,bottom-.2,0),p(d*1.04,3.16,0),.214,.227,timber,1);
   a.beam(p(d*1.04,2.91,-1.19),p(d*1.04,2.91,1.19),.162,.17,ash,1);
   for(const e of [-1,1]){
    a.beam(p(d*1.04,2.28,0),p(d*1.04,2.94,e*.77),.122,.132,timber,1);
    a.beam(p(d*1.04,2.94,e*1.19),p(d*1.04,3.79,0),.16,.139,ash,1);
   }
   for(let k=0;k<6;k++){
    const edge=k/6*1.35;
    a.beam(p(-1.43,3.86-k*.156,d*edge),p(1.43,3.86-k*.156,d*edge),.332,.091,tint(tile,.78+.15*sin(k*2.01)),0);
    if(!low)for(let b=-4;b<=4;b++){
     const t=.297*b;
     a.beam(p(t,3.92-k*.156,d*edge),p(t,3.76-k*.156,d*(edge+.228)),.042,.059,tint(tile,1.14),0);
    }
   }
 }
 a.beam(p(-1.38,2.17,0),p(1.35,2.17,0),.187,.197,ash,1);
 for(let i=0;i<8;i++)a.beam(p(-.16+.04*i,2.17,-.057),p(-.16+.04*i,2.17,.057),.246,.047,rope,1);
 a.beam(p(0,2.16,.087),p(0,.72,.087),.026,.027,rope,1);
 a.beam(p(-1.3,2.17,0),p(-1.3,1.79,.27),.073,.077,steel,5);
 a.beam(p(-1.3,1.79,.27),p(-1.65,1.79,.27),.096,.092,brass,5);
 for(let i=0;i<8;i++){
   const t=.59+.75*i,dx=-1.92+.74*cos(t*.43),dz=t;
   a.box(foot(dx,dz,-.076),1.48+.19*r(),.203,.73,tint(quartz,.77+.21*r()),0);
 }
}
function cutter(ctx,s,x,h,angle,k){
 const {a,low,anchor}=ctx,{A,point}=base(ctx,s,x,angle);
 A.y=h-anchor.y;
 const p=(x,y,z)=>point(x*k,y*k,z*k);
 const n=low?11:20,vol=(phase,i)=>{
  const t=i/n,bulge=sin(t*PI)**.76;
  return p((.016+1.63*bulge)*phase,.33+.73*(1-bulge),12*(t-.5));
 };
 for(let j=0;j<n;j++){
  const f=j/n,t=(j+1)/n,aft=vol(-1,j),port=vol(1,j),fore=vol(-1,j+1),bow=vol(1,j+1);
  a.quad(aft,port,bow,fore,ash,1);
  for(const side of [-1,1]){
   const q=vol(side,j),w=vol(side,j+1);
   a.quad(q,w,p(0,-.92,11.7*(t-.5)),p(0,-.92,11.7*(f-.5)),tile,1);
   a.beam(q,w,.117,.124,ivory,5);
   if(!low&&j%3===1)a.beam(q,up(q,.57*k),.055,.066,steel,5);
   if(!low)a.beam(up(q,.56*k),up(w,.56*k),.039,.045,rope,1);
  }
 }
 a.box(p(0,1.02,1.45),2.071*k,1.36*k,2.83*k,timber,1);
 for(const d of [-1,1]){
  for(let i=0;i<3;i++)a.box(p(d*1.045,1.32,.49+.77*i),.034*k,.51*k,.58*k,tar,5);
  a.beam(p(d*1.22,1.62,-.16),p(d*1.22,1.62,3.16),.12*k,.139*k,ivory,5);
 }
 a.beam(p(0,.29,-1.15),p(0,13.55,-1.15),.17*k,.17*k,timber,1);
 a.beam(p(0,2.33,-1.15),p(.46,2.89,5.17),.13*k,.16*k,ash,1);
 for(const e of [-1,1])a.beam(p(0,12.12,-1.15),p(1.29*e,.61,1.86),.036*k,.036*k,steel,5);
 const rag=(s,t,d)=>{
  const big=d===1,reach=big?6.2:4.1;
  return p((d*reach*s*.079+1.06*sin(PI*s))*((1-t)**.98), (big?2.41:1.17)+t*(big?10.31:9.78)+s*(1.-t)*.61,-1.15+d*(.14+s*reach*(1.-t*.998)));
 };
 for(const d of [-1,1])for(let j=0;j<7;j++)for(let i=0;i<6;i++){
  const x=i/6,y=j/7,at=(u,v)=>rag(x+u/6,y+v/7,d);
  a.quad(at(0,0),at(1,0),at(1,1),at(0,1),tint(d===1?ivory:tile,.87+.088*sin(i*.88)+.03*sin(j*1.054)),4);
  if(!low&&i===4)a.beam(at(1,0),at(1,1),.041*k,.036*k,rope,1);
 }
 // Low faceted waterline, followed by ripples that vanish into the basin.
 for(let j=0;j<8;j++){
  const l=-5.1+j*.63;
  a.quad(p(-1.47-j*.10,.042,l),p(1.41+j*.13,.043,l+.07),
    p(1.24+j*.125,.047,l+.17),p(-1.31-j*.12,.049,l+.26),tint([.427,.578,.638],.85+.2*sin(j*4.3)),4);
 }
}
export function* uplandCommons(ctx){
 const {start,length}=ctx,own=s=>s>=start&&s<start+length;
 if(start<1536)return;
 if(own(7463)){
   fold(ctx,7463,11.44,-.19);
   dryWall(ctx,7474,1,[[0,9,1.04],[4,11.2,.97],[8,14,.8],[13,14.21,.66],[22,13.6,.54],[26,11.8,.28]]);
   yield;
 }
 if(own(98930)){well(ctx,98930,11.16,-.46);yield;}
 if(own(54971)){
   dryWall(ctx,54956,1,[[0,6.17,.33],[4,6.75,.75],[9,8.67,.941],[14,8.15,.73],[17.3,7.1,.43]],.51);
   cutter(ctx,54990,43.8,68,1.28,1.33);yield;
 }
 for(const [s,x,w,rot,k] of [[55074,96,68,-.87,.81],[16417,58,42,-1.02,.8],[74181,38,48,1.77,.92],[97790,74,44,.64,1.13]]){
   if(own(s)){cutter(ctx,s,x,w,rot,k);yield;}
 }
 for(const [s,side,dx] of [[16306,-1,10.7],[25963,-1,12],[35472,1,14.5],[44759,1,12.1],[64309,-1,13.5],[74160,-1,10.6],[86351,1,12.1],[97687,-1,9.7],[98995,-1,14.1]]){
  if(!own(s))continue;
  dryWall(ctx,s,side,[[0,dx,.19],[2.1,dx+.76,.71],[6.7,dx+2.44,.93],[11.3,dx+3.01,.88],[14.1,dx+5.31,.81],[20.4,dx+7.55,.59],[23,dx+8.41,.11]],.66);
  yield;
 }
}
