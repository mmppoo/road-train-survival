// Upland works: individually sited structures. Static masonry, slate and
// the painted detail batch share the same local metre frame and sun.
import {random,hash} from '../world-route.js';
import {inlet} from './deep-upland-land.js';
const {sin,cos,PI,abs,min,max}=Math,TAU=2*PI;
const lead=[.278,.329,.343],iron=[.374,.412,.418],milk=[.847,.807,.685],brass=[.776,.581,.286],
 rust=[.607,.288,.177],timber=[.374,.269,.204],glass=[.162,.235,.293],lamp=[.963,.739,.415],slate=[.357,.374,.363];
const tint=(c,k)=>c.map(v=>v*k);
const plus=(q,x,y,z)=>q.clone().add({x,y,z});
function frame(ctx,s,x,w,d,yaw=0,lift=.1){
 const {road,ground:G,start}=ctx,u=s-start,base=road(u,x),C=cos(yaw),S=sin(yaw);
 const p=(a,y,b)=>plus(base,a*C+b*S,y,-a*S+b*C);
 const at=(a,b,h=0)=>{const z=p(a,0,b),t=-z.z;return G(t,z.x-road(t).x,h);};
 const test=[-w,0,w].flatMap(i=>[-d,0,d].map(j=>at(i,j).y));
 base.y=max(...test)+lift;
 return {p,at,foot:min(...test)-base.y-.45};
}
function drum(a,p,y,R,h,r,col,k=5,n=16){
 const at=(i,y,r)=>p(r*cos(TAU*i/n),y,r*sin(TAU*i/n));
 for(let i=0;i<n;i++){
  const b=at(i,y,R),c=at(i+1,y,R),d=at(i+1,y+h,r),e=at(i,y+h,r);
  a.quad(b,c,d,e,col,k);a.tri(e,d,p(0,y+h,0),col,k);
 }
}
function gallery(a,p,R,h,n,gate=false){
 for(let j=0;j<n;j++){
   const point=(k,t)=>p(R*cos(TAU*k/n),h+t,R*sin(TAU*k/n));
   a.beam(point(j,-.03),point(j,1.09),.056,.056,iron,5);
   if(gate&&j===2)continue;
   for(const t of [.46,1.05])a.beam(point(j,t),point(j+1,t),.043,.047,t===.46?lead:brass,5);
 }
}
function station(ctx,stone,roof,s,x,small=false){
 const {a}=ctx,{p,at,foot}=frame(ctx,s,x,3.41,3.41,-.34,.28),n=small?10:16;
 const H=small?4.73:8.89,R=small?1.96:3.28;
 const ring=(i,r,y)=>p(r*cos(TAU*i/n),y,r*sin(TAU*i/n));
 for(let i=0;i<n;i++){
   const F=(y,r,layer=stone)=>[ring(i,r,y),ring(i+1,r,y)];
   function band(y,t,r,R,layer){const [a,b]=F(y,r),[c,d]=F(t,R);layer.quad(a,b,d,c);}
   band(foot,.51,R+.28,R+.18,stone);band(.51,H-1.92,R,R-.38,stone);
   band(H-1.92,H-1.52,R-.38,R+.43,roof);
   band(H-1.52,H-.18,R-.46,R-.45,roof);
   const a0=ring(i,R-.43,H-1.42),a1=ring(i+1,R-.43,H-1.42);
   a.quad(a0,a1,ring(i+1,R-.43,H-.27),ring(i,R-.43,H-.27),i%6===1?lamp:tint(glass,1.07+.2*sin(i*2)),i%6===1?6:5);
   a.beam(a0,ring(i,R-.43,H-.13),.109,.108,milk,5);
   if(i%2===0){
    a.beam(ring(i,R-.22,H-2.72),ring(i,R+.41,H-1.57),.146,.116,lead,5);
    const q=(y)=>ring(i,R-.04,y);
    a.beam(q(.66),q(H-2.13),.111,.105,iron,5);
   }
 }
 drum(a,p,H-1.66,R+.51,.159,R+.51,iron,5,n);gallery(a,p,R+.43,H-1.54,n);
 drum(a,p,H-.17,R+.21,.19,R+.19,milk,5,n);drum(a,p,H,R+.22,.49,R-.46,lead,5,n);
 // Radome: five latitude courses socket into the observation drum.
 // Narrow rolled seams arch between white enamel panels.
 const D=R-.69;
 for(let j=0;j<6;j++){
  const t=PI*j/12,v=PI*(j+1)/12;
  const point=(i,t,dr=0)=>ring(i,(D+dr)*cos(t),H+.49+D*sin(t));
  for(let i=0;i<n;i++){
   a.quad(point(i,t),point(i+1,t),point(i+1,v),point(i,v),tint(milk,.985+.029*cos(i*3.1+j*2)),5);
   if(i%2===0)a.beam(point(i,t,.027),point(i,v,.027),.037,.036,iron,5);
  }
 }
 a.beam(p(0,H+D,0),p(0,H+D+2.7,0),.075,.075,lead,5);
 a.box(p(0,H+D+2.72,0),.17,.16,.17,rust,5);
 const l=(x,y)=>p(x,y,R+.25);
 for(const x of [-.29,.29])a.beam(l(x,.01),l(x,H-.53),.068,.063,lead,5);
 for(let j=0;j<(H-1.35)/.31;j++)a.beam(l(-.29,.17+j*.31),l(.29,.17+j*.31),.049,.045,iron,5);
 for(let i=-1;i<=1;i++){
   a.beam(at(1.41+i*.5,3.98,-.23),p(1.41+i*.5,.51,2.96),.114,.106,timber,1);
 }
}
// Open-web maintenance frame with raked legs, duplex catwalks, wrap rails,
// marker bands, cable rack and a bolted metal equipment skid.
function service(ctx,W,R,s,x,H,hub){
 const {a,low}=ctx,{p,at,foot}=frame(ctx,s,x,2.5,2.5,.25,.46);
 const level=(i,t)=>{const theta=i*PI*.5+.31,r=2.37*(1.-t*.78);return p(r*cos(theta),t*H,r*sin(theta));};
 const steps=Math.ceil(H/1.86);
 for(let i=0;i<4;i++){
  const A=level(i,0);W.block(plus(A,0,foot,0),plus(A,0,.31,0),.97,.96);
  a.beam(A,level(i,1),.18,.18,iron,5);
  for(let j=0;j<steps;j++){
   const k=j/steps,q=(j+1)/steps,stripe=j%5<2?rust:milk;
   a.beam(level(i,k),level(i+1,k),.115,.106,stripe,5);
   a.beam(level(i,j%2?k:q),level(i+1,j%2?q:k),.076,.064,iron,5);
   if(!low)a.beam(level(i,j%2?q:k),level(i+1,j%2?k:q),.051,.057,lead,5);
  }
 }
 for(const y of [.51*H,H]){
   drum(a,p,y,1.57,.19,1.58,lead,5,10);gallery(a,p,1.54,y+.16,10,true);
 }
 for(const x of [-.23,.23])a.beam(p(x,.23,1.91),p(x,H+.94,.62),.067,.058,iron,5);
 for(let j=0;j<H/.37;j++)a.beam(p(-.23,j*.37,1.91-j*.37*1.29/H),p(.23,j*.37,1.91-j*.37*1.29/H),.054,.047,milk,5);
 a.beam(p(0,H-.1,0),p(0,H+3.71,0),.16,.16,rust,5);
 a.beam(p(-2.47,H+2.39,.04),p(2.47,H+2.39,.04),.115,.099,iron,5);
 for(const i of [-1,1]){
   const c=(x,y,z)=>p(i*2.31+x,H+2.39+y,z);
   drum(a,c,0,.081,.69,.06,lead,5,7);
   for(let k=0;k<3;k++){
    const u=k*TAU/3,q=c(.44*cos(u),.69,.44*sin(u));
    a.beam(c(0,.69,0),q,.047,.051,lead,5);a.box(q,.145,.156,.2,brass,5);
   }
 }
 if(!hub)return;
 const A=frame(ctx,s+13,x-1,4.31,3.74,.28,.3),q=A.p;
 W.block(q(0,A.foot,0),q(0,.38,0),8.45,7.27);
 for(let i=0;i<3;i++){
  const x=-2.61+2.61*i;
  a.box(q(x,1.75,0),2.16,2.79,4.7,iron,5);
  a.box(q(x,3.17,0),2.34,.11,4.87,lead,5);
  for(let k=0;k<10;k++){
    const v=x-.9+k*.20;
    a.box(q(v,1.65,2.47),.088,2.27,.24,tint(lead,.88+.19*sin(k*.63)),5);
  }
  for(const z of [-1.38,1.49]){
   const t=(v,y,w)=>q(x+v,y,z+w);
   drum(a,t,3.18,.187,.91,.12,milk,5,8);
   for(let j=0;j<4;j++)drum(a,t,3.24+j*.22,.245,.073,.19,glass,5,8);
   a.beam(t(0,4.,0),t(0,4.56,0),.103,.093,brass,5);
   if(i<2)a.beam(t(0,4.53,0),t(2.61,4.53,0),.061,.062,brass,5);
  }
 }
 for(const z of [-3.21,3.21]){
   for(let j=0;j<5;j++)a.beam(q(-4+j*2,.31,z),q(-4+j*2,2.16,z),.087,.077,rust,5);
   for(let j=0;j<5;j++)a.beam(q(-4,.62+j*.37,z),q(4,.62+j*.37,z),.028,.029,iron,5);
 }
}
// A ring of masonry voussoirs surrounds a real void. The haunches are
// separately backed, so the arch remains open viewed from the road or lake.
function arch(a,W,R,p,r,spring,wall,half,depth,broken=false){
 const at=(angle,k,z)=>p(k*cos(angle),spring+k*sin(angle),z);
 const N=15;
 for(const f of [-1,1]){
  for(const i of [-1,1]){
   const z=depth*f;
   W.quad(p(i*r,wall,z),p(i*half,wall,z),p(i*half,spring,z),p(i*r,spring,z));
   W.quad(p(i*half,spring,z),p(i*half,spring+r+.79,z),p(i*(r+.42),spring+r+.79,z),p(i*(r+.42),spring,z));
  }
  for(let i=0;i<N;i++){
   if(broken&&i>10&&i<14)continue;
   const t=PI*i/N,u=PI*(i+1)/N,z=f*depth,front=z+.111*f;
   const k=r+(i===7?.54:.428);
   W.quad(at(t,k,z),at(u,k,z),p(k*cos(u),spring+r+.79,z),p(k*cos(t),spring+r+.79,z));
   R.quad(at(t+.004,r,front),at(u-.004,r,front),at(u-.004,k,front),at(t+.004,k,front));
   if(f===1)W.quad(at(t,r,-depth-.11),at(u,r,-depth-.11),at(u,r,depth+.11),at(t,r,depth+.11));
  }
  W.quad(p(f*r,wall,-depth),p(f*r,wall,depth),p(f*r,spring,depth),p(f*r,spring,-depth));
  W.quad(p(f*half,wall,-depth),p(f*half,wall,depth),p(f*half,spring+r+.79,depth),p(f*half,spring+r+.79,-depth));
 }
 if(!broken)R.block(p(-half,spring+r+.84,0),p(half,spring+r+.84,0),2*depth+.19,.159);
}
function inn(ctx,W,R,s,x){
 const {a}=ctx,{p,at,foot}=frame(ctx,s,x,4.31,3.13,-.47,.11);
 arch(a,W,R,p,2.24,3.08,foot,3.82,2.71);
 const q=(x,y,z)=>p(x,y+6.16,z);
 for(const side of [-1,1]){
  W.quad(q(-3.8,-.13,2.67*side),q(3.8,-.13,2.67*side),q(3.8,2.46,2.67*side),q(-3.8,2.46,2.67*side));
  W.quad(q(3.8*side,-.13,-2.67),q(3.8*side,-.13,2.67),q(3.8*side,2.46,2.67),q(3.8*side,2.46,-2.67));
  W.tri(q(-3.8,2.46,2.67*side),q(3.8,2.46,2.67*side),q(0,4.79,2.67*side));
  for(let j=0;j<12;j++){
   const x1=4.26*side*j/12,x2=4.26*side*(j+1.18)/12,y=4.86-.621*abs(x1),y1=4.86-.621*abs(x2);
   R.quad(q(x1,y,-3.16),q(x2,y1,-3.16),q(x2,y1,3.16),q(x1,y,3.16));
   a.beam(q(x2,y1+.016,-3.16),q(x2,y1+.016,3.16),.055,.049,lead,5);
  }
  a.beam(q(0,4.87,side*3.14),q(side*4.21,2.22,side*3.14),.17,.14,timber,1);
  for(let j=0;j<3;j++){
   const t=-2.27+2.27*j,z=side*2.734;
   a.box(q(t,1.15,z),1.16,1.47,.096,j===1?lamp:glass,j===1?6:5);
   for(let k=-1;k<=1;k++)a.beam(q(t+k*.575,.39,z+.091*side),q(t+k*.575,1.91,z+.091*side),.083,.095,timber,1);
   for(const y of [.42,1.21,1.92])a.beam(q(t-.65,y,z+.09*side),q(t+.65,y,z+.09*side),.092,.081,timber,1);
  }
 }
 for(let j=0;j<=9;j++){
  const t=-3.6+j*.8;
  a.beam(q(t,-.19,2.46),q(t,-.21,4.19),.148,.174,timber,1);
  a.beam(q(t,-.16,4.04),q(t,.91,4.04),.087,.092,timber,1);
 }
 for(let i=0;i<7;i++)a.beam(q(-3.84,-.061,2.72+i*.221),q(3.84,-.061,2.72+i*.221),.215,.105,timber,1);
 for(const h of [.52,.89])a.beam(q(-3.6,h,4.02),q(3.6,h,4.02),.09,.097,timber,1);
 W.block(q(2.31,3.14,-1.31),q(2.31,5.48,-1.31),.74,.86);
 R.block(q(2.31,5.4,-1.31),q(2.31,5.63,-1.31),.94,1.06);
 const top=(x,y,z)=>q(x,y+4.8,z);
 for(let i of [-1,1])for(let j of [-1,1]){
  a.beam(top(.75*i,-.65,.74*j),top(.75*i,1.79,.74*j),.136,.134,timber,1);
 }
 drum(a,top,1.79,1.56,1.37,.087,lead,5,4);drum(a,top,.37,.52,.79,.21,brass,5,12);
 a.beam(top(0,1.16,0),top(0,1.83,0),.079,.073,lead,5);
 a.beam(top(0,2.36,0),top(0,4.09,0),.072,.079,lead,5);
 a.tri(top(0,4.01,0),top(1.38,3.8,.095),top(.04,3.56,0),rust,1);
}
function* sluice(ctx,W,R,s,h,count){
 const {a,road,ground:G,anchor,start}=ctx,w=4.13,base=road(s-start,20.5),floor=h-anchor.y;
 const dx=road(s-start+10,20.5).x-road(s-start-10,20.5).x;
 const skew=dx/20+.061;
 // Sluice crest follows a level datum even when the road rises/runs away.
 const q=(x,y,z)=>{const v=plus(base,z+x*skew,0,-x+skew*z);v.y=floor+y;return v;};
 for(let k=0;k<count;k++){
   const d=(k-(count-1)*.5)*2*w,p=(x,y,z)=>q(x+d,y,z);
   arch(a,W,R,p,3.14,2.9,-7.46,w,1.26);
   for(const j of [-1,1]){
    const z=j*1.17;
    for(const n of [-w,0])a.beam(p(n,6.92,z),p(n,8.07,z),.087,.083,iron,5);
    for(const y of [7.48,8.04])a.beam(p(-w,y,z),p(w,y,z),.074,.064,tint(iron,1.08),5);
   }
   if(k===0||k===count-1){
    W.block(p(0,-6.2,0),p(0,8.87,0),3.56,4.08);
    a.box(p(0,9.89,0),3.92,2.15,4.49,tint(slate,1.27),0);
    for(const j of [-1,1]){
      R.quad(p(-2.28,10.83,2.57*j),p(2.28,10.83,2.57*j),p(2.28,12.21,0),p(-2.28,12.21,0));
      a.tri(p(2.12*j,10.86,-2.34),p(2.12*j,10.86,2.34),p(2.12*j,12.17,0),timber,1);
    }
    for(let i=-1;i<2;i++)a.box(p(i*1.13,10.04,-2.29),.91,.88,.056,glass,5);
   }
   yield;
 }
 // The valve hall is reachable from shore. Abutment piles meet the bed,
 // diagonal bracing supports the transition to the level loch gallery.
 const toe=-(count-1)*w,dist=s-start+toe-(h===68?21:14);
 const landing=G(dist,7.42,.21),joint=q(toe+2.63,7.08,-1.91);
 const orientation=joint.clone().sub(landing);orientation.y=0;orientation.normalize();
 const end=(t,z,y=0)=>plus(landing.clone().lerp(joint,t),-orientation.z*z,y,orientation.x*z);
 const steps=Math.ceil(landing.distanceTo(joint)/.309);
 for(let j=0;j<steps;j++){
  const f=j/steps,m=(j+.954)/steps;
  a.quad(end(f,-1.21),end(m,-1.21),end(m,1.21),end(f,1.21),tint(timber,1.+.18*cos(j*2.31)),1);
 }
 for(const i of [-1,1]){
  const offset=i*1.08;
  R.block(end(0,offset,-.14),end(1,offset,-.14),.25,.31);
  a.beam(end(0,offset,.96),end(1,offset,.96),.136,.117,timber,1);
  a.beam(end(0,offset,.54),end(1,offset,.54),.078,.061,iron,5);
  for(let j=0;j<=7;j++){
   const u=j/7,P=end(u,offset),t=-P.z;
   const ground=G(t,P.x-road(t).x,-.57);
   a.beam(ground,end(u,offset,1.024),.19,.16,timber,1);
   a.box(end(u,offset,.87),.23,.119,.221,i<0?milk:brass,5);
   if(j&&j<7)a.beam(end(u,offset,-1.89),end((j+1)/7,offset,-.214),.167,.143,iron,5);
  }
 }
 const p=(x,y,z)=>q(x,7.01+y,z);
 for(const z of [-.37,.37]){
   for(let j=-2;j<=2;j++)a.beam(p(j*2.81,.12,z),p(j*2.81,2.97,z),.13,.125,rust,5);
   a.beam(p(-6.64,2.91,z),p(6.64,2.91,z),.26,.28,rust,5);
 }
 for(const x of [-3.62,3.62]){
   const f=(u,y,v)=>p(u+x,y,v);drum(a,f,2.85,.43,.77,.41,lead,5,8);
   a.beam(f(0,.12,0),f(0,4.19,0),.116,.109,brass,5);
   for(let j=0;j<12;j++){const t=TAU*j/12,v=TAU*(j+1)/12;
    a.beam(f(.82*cos(t),4.17,.82*sin(t)),f(.82*cos(v),4.17,.82*sin(v)),.088,.081,rust,5);}
 }
}
function* dyke(ctx,W,R,s0,s1,side,off,stagger,ruin=false){
 const {a,ground:G,start,length,low}=ctx;
 const r=random(hash(Math.floor(s0)^0xf34747)),gap=(s1-s0)*.51+s0;
 const lo=max(start,s0),hi=min(s1,start+length);if(lo>=hi)return;
 const point=(s,x,y)=>G(s-start,side*(off+x+stagger*sin(.061*s+.4)+.17*cos(.146*s)),y);
 // Use the same cross-course function on both faces. Each line of backing
 // sits inside the joints, leaving a shadow at every bevel and gate pier.
 const height=s=>(ruin?.71+.35*sin(.19*s)+.13*cos(.44*s):.96+.084*cos(.16*s)+.061*sin(.81*s));
 let n=0;
 for(let s=lo;s<hi;){
   const e=min(hi,s+1.47+r()*.98);
   if(s0===7409&&s<7453.45&&e>7450.55||abs((s+e)*.5-gap)<2.24||height(s)<.37){s=e;continue;}
   const h=height(s),k=height(e),u=e-.03;
   for(const i of [-1,1]){
    W.quad(point(s,.278*i,-.27),point(e,.278*i,-.27),point(e,.238*i,k-.071),point(s,.238*i,h-.071));
   }
   // Stepped, offset dry courses face the lane. Breaks run independently
   // of coping joints; clumps of heath root against the lower crevices.
   if(ctx.hero>.18){
    const rows=low?2:3;
    for(let j=0;j<rows;j++){
     const num=j===1?3:2;
     for(let i=0;i<num;i++){
       const t=s+(u-s)*i/num+.011,z=s+(u-s)*(i+1)/num-.014;
       const L=j/rows,F=(j+1)/rows,sag=.033*sin(t*1.9+j);
       const dz=-(.297+.067*r()),Y=(k,f)=>f*(height(k)-.105)+sag;
       const A=point(t,dz,Y(t,L)),B=point(z,dz,Y(z,L)-.016);
       const C=point(z-.028,dz+.027,Y(z,F)-.028),D=point(t+.037,dz+.017,Y(t,F)-.041);
       W.quad(A,B,C,D);W.quad(C,D,point(t,-.231,Y(t,F)),point(z,-.231,Y(z,F)));
       W.quad(A,D,point(t,-.24,Y(t,F)),point(t,-.24,Y(t,L)));
     }
    }
   }
   if(r()>.18){
     const x=-.63-.19*r();
     const scale=(ruin?.62:.83)+.76*r();
     for(let i=0;i<(low?1:3);i++){
       const p=point(s+(u-s)*r(),x-.175*r(),-.041);
       const reach=abs(p.x-ctx.road(-p.z).x)-ctx.widthAt(-p.z);
       const k=min(scale,max(.23,(reach-.29)/1.15));
       ctx.wallTurf[i%2].push([p,k*.92,k*(.7+.6*r()),k*(.86+.31*r()),r()*TAU,-.17*r()]);
     }
   }
   for(let i=0;i<(low?1:2);i++){
    const t=i?(.51*s+.49*u):s,z=i||low?u:t+.49*(u-t)-.013;
    const y=height(t),b=height(z);
    const p=point(t,-.309,y),q=point(z,-.31,b),v=point(z,.318,b+.007),w=point(t,.326,y+.013);
    const tone=tint(sin(t*.136)>.48?[.582,.568,.456]:[.475,.478,.421],.79+.39*r());
    p.y+=.065*r();q.y-=.04*r();v.y+=.076*r();w.y-=.064*r();
    a.quad(p,q,v,w,tone,0);
    a.quad(p,q,plus(q,0,-.173,0),plus(p,0,-.173,0),tint(tone,.78),0);
    a.quad(p,w,plus(w,0,-.142,0),plus(p,0,-.173,0),tint(tone,.81),0);
    if(r()<.16){
      for(let j=0;j<(low?3:7);j++){
       const X=p.clone().lerp(q,r()),dx=.18*(r()-.5),h=.13+.18*r();
       a.tri(plus(X,0,-.041,0),plus(X,0,-.043,.108),plus(X,-side*.13+dx,h,-.14*r()),[.494,.516,.287],2);
      }
    }
   }
   if(++n%10===0)yield;
   s=e;
 }
 if(gap>=start&&gap<start+length){
   for(const i of [-1,1]){
     const S=gap+2.45*i;W.block(point(S,0,-.36),point(S,0,1.53),.85,.81);
     a.beam(point(S,0,1.53),point(S,0,1.72),.92,.96,slate,0);
   }
   const begin=gap-2.13,end=gap+1.89;
   for(let k=0;k<5;k++){const y=.22+k*.22;a.beam(point(begin,-.11,y),point(end,-.11,y),.081,.126,timber,1);}
   for(const s of [begin,end])a.beam(point(s,-.11,.12),point(s,-.11,1.32),.136,.128,lead,5);
   a.beam(point(begin,-.23,.17),point(end,-.23,1.21),.082,.087,timber,1);
 }
}
export function* buildYards(ctx,W,R){
 const {a,ground:G,start,length,seed,hero,low}=ctx,end=start+length;
 const has=s=>s>=start&&s<end,r=random(hash(seed^0x1f775b8));
 if(has(7489)){station(ctx,W,R,7489,-15);yield;service(ctx,W,R,7499,-21,17.2,false);yield;}
 if(has(16342)){yield* sluice(ctx,W,R,16342,42,7);}
 if(has(35422)){const q=frame(ctx,35422,13.2,3.96,1.71,-.68);arch(a,W,R,q.p,2.43,2.5,q.foot,3.87,1.37,true);yield;}
 if(has(54957)){service(ctx,W,R,54957,-13,16.81,true);yield;}
 if(has(55046)){yield* sluice(ctx,W,R,55046,68,9);}
 if(has(74051)){station(ctx,W,R,74051,-14.6,true);yield;}
 if(has(86309)){service(ctx,W,R,86309,12.4,12.31,false);yield;}
 if(has(97679)){yield* sluice(ctx,W,R,97679,44,5);}
 if(has(98951)){inn(ctx,W,R,98951,14.8);yield;}
 if(has(107660)){station(ctx,W,R,107660,-13,true);yield;}
 const spans=[
  [7409,7547,-1,7.38,.45],[16279,16419,-1,7.2,.31],[25903,26011,-1,8.34,1.21,true],
  [35314,35500,1,7.27,.54],[44713,44871,1,8.11,.97,true],[54910,55015,-1,7.21,.46],
  [64121,64211,1,7.53,.45],[74005,74153,-1,7.41,.63],
  [86214,86391,1,7.46,.63],[97577,97719,1,6.57,.28],[98861,99039,1,7.13,.31],
  [98892,98978,-1,6.83,.38,true],[107534,107738,-1,7.27,.43]
 ];
 for(const x of spans)if(x[0]<end&&x[1]>start)yield* dyke(ctx,W,R,...x);
 if(hero<.21&&length>311){
   const st=start+43+80*r(),side=inlet(st)||r()<.49?-1:1;
   const wet=inlet(st);
   if(wet||r()<.51)yield* dyke(ctx,W,R,st,st+57+r()*118,wet?1:side,wet?6.54:7.81,wet?.19:.82,r()<.51);
   if(!wet&&r()<.052){
     const s=st+53.8,x=-side*13.3;
     if(abs(G(s-start,x-2).y-G(s-start,x+2).y)<2.1)service(ctx,W,R,s,x,8.3+5*r(),false);
   }
 }
}
