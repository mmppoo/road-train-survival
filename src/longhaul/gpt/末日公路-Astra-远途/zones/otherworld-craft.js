// Bridge customs house and carpenters' details. All pieces use real metre
// dimensions and occlude each other. Nothing is authored in camera space.
import {shade,addAt} from './upland.js';
const {PI,sin,cos,min,max,floor,ceil}=Math,tau=2*PI;
const earth=[.412,.369,.285],chalk=[.693,.663,.578],iron=[.214,.206,.169],
 oak=[.344,.193,.083],end=[.468,.262,.112],linen=[.718,.503,.267],copper=[.592,.427,.214];
const lerp=(a,b,t)=>a+(b-a)*t;
// An octagonal perimeter cuts the four corners. Inset fronts produce a real
// bevel and mortar lines remain behind individual wedges, not painted on.
function ashlar(B,F,W,H,d,c,r,low=false){
 const bevel=min(W,H)*(.115+.075*r()),a=W*.5,b=H*.5;
 const corners=[[-a+bevel,-b],[a-bevel,-b],[a,-b+bevel],[a,b-bevel],[a-bevel,b],[-a+bevel,b],[-a,b-bevel],[-a,-b+bevel]];
 const skew=(r()-.5)*min(W,H)*.15;
 const point=(j,k,back)=>{
  const [x,y]=corners[j],s=back?1.06:k?.925:1;
  return F(s*x+s*y*skew,s*y,back?-d*.5:d*.5-(k?0:.81*bevel)+.039*sin(j*2.399+skew));
 };
 const front=F(-.19*skew,.061*H,d*.543),back=F(0,0,-d*.5);
 for(let i=0;i<8;i++){
  const j=(i+1)%8,e=point(i,1,false),f=point(j,1,false),p=point(i,0,false),q=point(j,0,false);
  const tone=shade(c,.882+.22*r());
  B.tri(front,e,f,tone,0);
  B.quad(e,f,q,p,shade(tone,i===3||i===4?1.15:.88),0);
  B.quad(p,q,point(j,0,true),point(i,0,true),shade(tone,.85),0);
  if(!low)B.tri(back,point(i,0,true),point(j,0,true),tone,0);
 }
}
function rib(K,F,x,y,z,W,H,t,d,r){
 const {B,low}=K,N=low?13:23;
 for(let k=0;k<N;k++){
  const a=PI*(k+.008+.016*r())/N,b=PI*(k+.982-.014*r())/N,j=k===floor(N/2);
  const jolt=(r()-.5)*.068,grow=t*(j?1.31:.89+.26*r()),fore=d*(.485+.063*r());
  const at=(f,l,v)=>F(x+(W+l*grow)*cos(lerp(a,b,f)+.02*l*jolt),y+(H+l*grow)*sin(lerp(a,b,f))+jolt*l,z+v);
  const mort=at(.5,.5,fore+.014);
  const bounds=[[0,.15],[.11,0],[.86,0],[1,.12],[1,.86],[.90,1],[.12,1],[0,.85]];
  const front=bounds.map(([f,l])=>at(lerp(.035,.965,f),lerp(.103,.897,l),fore));
  const shoulder=bounds.map(([f,l],i)=>at(f,l,fore-(.056+.087*r())));
  const back=bounds.map(([f,l])=>at(f,l,-d*.53));
  const c=shade(chalk,j?1.14:.79+.26*r());
  for(let i=0;i<8;i++){
   const q=(i+1)%8;
   B.tri(mort,front[i],front[q],shade(c,.92+.11*r()),0);
   B.quad(front[i],front[q],shoulder[q],shoulder[i],shade(c,i>=4?1.16:.812),0);
   B.quad(shoulder[i],shoulder[q],back[q],back[i],shade(c,i<4?.64:.935),0);
   if(!low)B.tri(at(.5,.5,-d*.53),back[q],back[i],c,0);
  }
 }
}
function pitched(K,F,w,d,y,h,r){
 const {T,B,low}=K,W=w*.5,D=d*.5,p=(f,t,dy)=>F(W*f,y+h*(1-abs(f))-.19*(1-cos(t*PI))+.061*sin(t*PI*3)+dy,D*t);
 const abs=Math.abs,rows=low?8:14,cols=ceil(d/(low?.66:.416));
 for(const s of [-1,1]){
  B.quad(p(0,-1,-.023),p(0,1,-.023),p(s,1,-.023),p(s,-1,-.023),oak,1);
  B.beam(p(s,-1,-.111),p(s,1,-.111),.168,.226,oak,1);
  for(let j=0;j<cols;j++){
   const t=-1+(j+.33)*2/cols;
   if(j%2===0)B.beam(p(s*.47,t,-.175),p(s*1.035,t,-.176),.168,.178,oak,1);
  }
  for(let j=0;j<rows;j++){
   const a=j/rows,b=(j+1.19)/rows;
   for(let k=-1;k<cols;k++){
    const t=min(1,max(-1,-1+(k+.48*(j%2))*2/cols)),q=min(1,max(-1,-1+(k+1+.48*(j%2))*2/cols));
    if(q-t<.008)continue;
    const twist=(r()-.5)*.057,c=shade(r()<.12?[.454,.337,.238]:[.48,.271,.172],.77+.37*r());
    const p0=p(s*a,t,.035+twist),p1=p(s*a,q,.035),p2=p(s*b,q-.005,.029+twist),p3=p(s*b,t+.005,.038),c0=p(s*b,(t+q)/2,.098+.031*r());
    const v=p(s*a,(t+q)/2,.089);
    B.quad(p0,v,c0,p3,c,2);B.quad(v,p1,p2,c0,shade(c,.862),2);
    B.quad(p3,c0,addAt(T,c0,0,-.081,0),addAt(T,p3,0,-.077,0),shade(c,.79),2);
    B.quad(c0,p2,addAt(T,p2,0,-.071,0),addAt(T,c0,0,-.081,0),shade(c,.72),2);
   }
  }
 }
 for(let j=0;j<cols;j++){
  const a=-1+2*j/cols,b=-1+2*(j+1.02)/cols;
  for(const s of [-1,1])B.quad(p(0,a,.177),p(0,b,.181),p(s*.068,b,.078),p(s*.068,a,.069),shade([.525,.267,.148],.87+.29*r()),2);
 }
}
function rope(K,F,points,width,c,k=1){
 const {B}=K;
 for(let j=1;j<points.length;j++)B.beam(F(...points[j-1]),F(...points[j]),width,width,c,k);
}
function hardware(K,F,x,y,z,span,r){
 const {B,cuboid}=K,box=(x,y,z,w,h,d,c=iron)=>cuboid(B,F,x,y,z,w,h,d,c,5);
 for(const Y of [y-.727,y+.77]){
  for(let j=0;j<7;j++){
   const t=j/7,a=x+t*span,b=x+(j+1)*span/7,h=(.20-.132*t)+.045*sin(t*PI);
   B.quad(F(a,Y-h*.5,z),F(b,Y-h*.49,z+.003),F(b,Y+h*.48,z+.003),F(a,Y+h*.5,z),iron,5);
   if(j%2===1)box(a,Y,z+.025,.062,.067,.049,copper);
  }
  box(x,Y,z+.031,.12,.292,.143);
  box(x,Y+.123,z+.044,.155,.05,.151);
 }
 const rad=.113,x1=x+span*.84,y1=y+.22,z1=z+.078;
 box(x1,y1,z,.231,.276,.063);
 const ring=Array.from({length:13},(_,j)=>[x1+rad*cos(tau*j/12),y1-rad+rad*sin(tau*j/12),z1+.075*(1-sin(tau*j/12))]);
 rope(K,F,ring,.039,copper,5);
}
export function weighHouse(K,u,r){
 const {T,B,frame,cuboid,snap,road,low,shadows}=K;
 const lateral=-8.96,a=road(u+4).x-road(u-4).x;
 const p=snap(u,lateral),F=frame(T,p,Math.atan2(-8,a)+.234),w=9.86,d=4.83;
 p.y=max(p.y-.692,snap(u,-5.94).y+.438);
 const box=(x,y,z,w,h,d,c=chalk,k=0)=>cuboid(B,F,x,y,z,w,h,d,c,k);
 const rock=(x,y,z,w,h,d,c)=>ashlar(B,(X,Y,Z)=>F(x+X,y+Y,z+Z),w,h,d,c,r,low);
 const endcap=(s)=>(x,y,z)=>F(s*(w*.5+z),y,-s*x);
 const wall=(G,lo,hi,jmax,jdep,z)=>{
  for(let j=0;j<jmax;j++){
   const y=lo+(hi-lo)*(j+.49)/jmax,ch=(hi-lo)/jmax;
   let x=-z*.5;
   while(x<z*.5-.155){
    const d=min(z*.5-x,(.48+.79*r())*(j%7===0?1.2:1)),X=x+.5*d;
    ashlar(B,(a,b,c)=>G(X+a,y+b,c),d-.023,ch-.027,jdep,shade(chalk,.68+.31*r()),r,low);
    x+=d;
   }
  }
 };
 // Set the underside into the surveyed bank. Beam and brick entrance slab
 // are independent at the downhill side, to avoid a floating landing.
 box(0,-1.78,-.15,10.49,3.61,5.36,earth);
 box(0,-.073,.036,10.44,.179,5.88,earth);
 for(let j=0;j<14;j++){
  rock((j-6.5)*.731,.021,2.04,.718,.182,2.83,shade(chalk,.89+.13*r()));
  if(j>2&&j<10)rock((j-6.5)*.731,-.166,3.58,.716,.246,.57,shade(chalk,.92));
 }
 // True millstone opening left of the counter. One layered arch, two wide
 // jambs, a deep setback and separate black hinge straps on the split doors.
 const x=-2.62,z=2.33;
 for(const s of [-1,1])for(let j=0;j<8;j++){
  rock(x+s*1.435,.188+j*.336,z,.688+j*.013,.309,.83,shade(chalk,.77+.29*r()));
 }
 rib(K,F,x,2.71,z,1.105,1.49,.416,.85,r);
 for(let j=0;j<9;j++){
  const xu=x+(j-4)*.232,y2=2.61+1.388*Math.sqrt(1-((j-4)*.232/1.13)**2);
  const f=(a,b)=>F(xu+a,b,.996+.043*cos(j*.91+a*7+b*.41));
  B.quad(f(-.108,.196),f(.105,.196),f(.107,y2),f(-.108,y2-.029),shade(oak,1.04+r()*.5),1);
 }
 hardware(K,F,x-.985,1.27,1.065,1.40,r);
 hardware(K,F,x+.983,1.89,1.065,-.93,r);
 B.beam(F(x+.021,.17,1.086),F(x-.036,4.02,1.086),.052,.081,shade(oak,.78),1);
 // Bay's open interior, back inventory on timber racks and second, unlit
 // arch set halfway back. Irregular dark stone physically layers the upper wall.
 rib(K,F,1.30,2.68,z,1.523,1.26,.39,.84,r);
 for(const [X,W] of [[4.36,1.16],[-.62,.95]])for(let j=0;j<9;j++)
  rock(X,.18+j*.294,z,W+.031*r(),.272,.83,shade(chalk,.79+.27*r()));
 box(1.38,.61,1.69,2.76,.954,1.17,oak,1);
 for(let j=0;j<12;j++)box(.114+j*.234,.594,2.265,.213,.901,.089,shade(oak,.79+.63*r()),1);
 for(let j=0;j<6;j++)box(1.39,1.166,1.12+j*.199,2.97,.106,.183,shade(end,.81+.21*r()),1);
 for(const side of [-1,1]){
  wall(endcap(side),-.16,4.91,12,.65,d);
  rock(side*4.84,4.92,z,.341,.266,.951,chalk);
 }
 wall((x,y,z)=>F(x,y,2.18+z),4.22,4.99,3,.69,w);
 wall((x,y,z)=>F(x,y,-2.21+z),-.11,4.97,14,.786,w);
 for(let j=0;j<4;j++){
  const t=j*.42+.46;
  box(3.12,t,-1.27,1.37,.13,1.01,end,1);
  for(let p=0;p<4;p++)box(2.67+p*.31,t+.136+r()*.135,-1.39,.276,.27,.424,shade(copper,.62+r()*.37),2);
 }
 for(const z of [-2.43,2.43]){B.tri(F(-5.01,4.94,z),F(5.02,4.94,z),F(0,6.95,z),shade(earth,.94),0);}
 pitched(K,F,10.83,5.62,5.04,2.14,r);
 // Smoke-blackened capstones offset above the slate chimney's flue.
 const chX=1.84,chZ=-.73;
 box(chX,6.17,chZ,.84,1.14,.84,earth);
 for(let j=0;j<5;j++)rock(chX+.028*sin(j*1.8),6.57+j*.193,chZ,.78-.014*j,.172,.78,shade(chalk,.76+.13*r()));
 rock(chX,7.49,chZ,.973,.207,.981,shade(earth,.93));
 for(const a of [-1,1])box(chX+.295*a,7.626,chZ,.161,.122,.674,shade(earth,.78));
 for(const a of [-1,1])box(chX,7.626,chZ+.293*a,.633,.122,.14,shade(earth,.84));
 // Hanging flax awning on two adjustable stays. Tubular curved tie-offs,
 // a visible woven edge and handworked repeated little diamonds.
 const xl=.02,xr=3.08,fabric=[.459,.209,.121];
 const A=(a,b)=>[lerp(xl,xr,a),3.54-.91*b-.271*sin(PI*b)+.073*sin(PI*a*4.1)*sin(PI*b),2.68+1.21*b];
 const C=(a,b)=>F(...A(a,b));
 const E=(a,b)=>{const [x,y,z]=A(a,1);return F(x,y-b*(.21+.131*sin(PI*4.9*a)**2),z+.04*b*sin(a*31));};
 for(let i=0;i<28;i++){
  const a=i/28,b=(i+1)/28,c=shade(fabric,.83+.19*sin((i+.5)*2.37));
  for(let k=0;k<8;k++)B.quad(C(a,k/8),C(b,k/8),C(b,(k+1)/8),C(a,(k+1)/8),i%8===1?linen:c,2);
  for(let k=0;k<5;k++){
   const col=k===4||((i%7===3||i%7===4)&&k===2)||(i%7===2&&k===1)?linen:c;
   B.quad(E(a,k/5),E(b,k/5),E(b,(k+1)/5),E(a,(k+1)/5),col,2);
  }
 }
 for(const x of [xl,xr]){
  B.beam(F(x,.095,3.15),F(x,2.71,3.88),.12,.131,oak,1);
  const x0=x===xl?xl-.12:xr+.12;
  const points=Array.from({length:11},(_,j)=>{const t=j/10;return [lerp(x0,x,t),lerp(4.06,2.62,t)-.21*sin(PI*t),lerp(2.58,3.895,t)];});
  rope(K,F,points,.047,linen);
  rope(K,F,Array.from({length:23},(_,j)=>{const a=tau*j/8;return [x+.093*sin(a),2.62-j*.009,3.87+.087*cos(a)];}),.043,shade(linen,.84));
 }
 // A real iron lantern on a shaped cantilever above the threshold.
 const X=-.67,Y=3.09;
 rope(K,F,[[X,3.72,2.79],[X,3.75,3.24],[X,3.62,3.55],[X,3.49,3.57]],.081,iron,5);
 box(X,Y+.29,3.56,.397,.123,.397,iron,5);box(X,Y-.217,3.56,.371,.112,.371,iron,5);
 box(X,Y+.035,3.56,.26,.465,.267,[.968,.645,.281],4);
 for(const s of [-1,1])for(const t of [-1,1])box(X+s*.165,Y+.032,3.56+t*.165,.052,.521,.055,iron,5);
 shadows.push([u,lateral,4.69,6.01,.37]);
}
