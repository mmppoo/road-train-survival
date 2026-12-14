// Weather-station hamlet. A small, authored look-out sequence, not generator
// repetitions. Site data are zone metres; positive lateral is rider-right.
import {builder,worldMaterial,mount,softShadows,random,hash} from './upland.js';

const plans=Object.freeze([
 {key:'windbreak',s:114.6,side:1,x:16.9,w:7.18,d:10.6,y:2.82,r:1.58,turn:-.146,role:1,roof:1,door:0.76},
 {key:'lookout',s:215.25,side:-1,x:16.02,w:10.88,d:17.8,y:3.68,r:2.68,turn:.098,role:0,roof:0,door:1.10},
 {key:'bunkhouse',s:229.71,side:-1,x:28.82,w:7.86,d:11.64,y:2.93,r:2.13,turn:.109,role:2,roof:0,door:-1.04},
 {key:'instrument',s:341.42,side:1,x:20.66,w:9.7,d:14.92,y:3.71,r:2.14,turn:-.159,role:3,roof:2,door:-1.81},
 {key:'snow-shed',s:358.8,side:1,x:28.19,w:6.91,d:10.3,y:2.57,r:1.4,turn:-.312,role:1,roof:1,door:.3},
 {key:'timber-store',s:517.1,side:-1,x:16.4,w:7.9,d:12.74,y:3.08,r:2.56,turn:.204,role:1,roof:0,door:1.09},
 {key:'last-lamp',s:728.7,side:1,x:16.36,w:9.06,d:12.97,y:3.07,r:2.35,turn:-.185,role:2,roof:0,door:-1.31},
 {key:'upper-coop',s:748.2,side:1,x:27.11,w:7.82,d:9.66,y:3.08,r:1.92,turn:.164,role:2,roof:1,door:-.24},
]);
const palette={
 cedar:[.42,.292,.213], dark:[.246,.191,.162], wood:[.514,.386,.279], plaster:[.72,.662,.552],
 stone:[.448,.462,.47], seam:[.36,.369,.385], moss:[.424,.443,.414],
 blue:[.31,.386,.427], iron:[.256,.312,.355], black:[.138,.177,.206],
 snow:[.917,.948,.974], glaze:[.742,.848,.936], ice:[.61,.775,.866],
 glass:[.183,.28,.347], glassTop:[.256,.382,.469], gold:[.901,.614,.338], ether:[.92,.746,.507],
 roofRed:[.373,.301,.293], roofBlue:[.263,.349,.397], roofGray:[.302,.327,.342],
};
const scale=(c,x)=>c.map(v=>v*x);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ID='snow settlement / weather station';
export const settlementSpan=Object.freeze([98,770]);
export function settlementKeepClear({s,x,radius=0}){
 if(s<83-radius||s>788+radius)return false;
 for(const p of plans){
  const S=Math.abs(s-p.s),X=Math.abs(x-p.side*p.x),sx=p.w*.50,sz=p.d*.50;
  const dw=1.2+Math.abs(Math.sin(p.turn))*sz+sx,dd=1.4+Math.abs(Math.sin(p.turn))*sx+sz;
  if(S<dd+radius+1.12&&X<dw+radius+1.48)return true;
  if((p.role===0||p.role===3||p.key==='last-lamp')&&Math.abs(s-p.s+5.1)<5.1+radius
      &&p.side*x>6.6-radius&&p.side*x<p.x+sx*.19+radius)return true;
 }
 return false;
}
function frame(T,road,snap,u,x,turn){
 const O=snap(u,x),a=road(u-1),b=road(u+1),zero=-O.z-u,theta=Math.atan2(a.x-b.x,a.z-b.z)+turn,c=Math.cos(theta),s=Math.sin(theta);
 const xy=(u,v)=>[O.x+u*c+v*s,O.z+v*c-u*s];
 function floor(u,v){const [x,z]=xy(u,v),S=-z-zero,r=road(S);return snap(S,x-r.x).y-O.y;}
 const P=(u,y,v)=>{const [x,z]=xy(u,v);return O.clone().set(x,O.y+y,z);};
 return {P,floor,O,theta};
}
function shield(a,P,x0,x1,y0,y1,z0,z1,col,k=0){
 if(x1-x0<.002||y1-y0<.002||z1-z0<.002)return;
 const A=P(x0,y0,z0),B=P(x1,y0,z0),C=P(x1,y0,z1),D=P(x0,y0,z1);
 const E=P(x0,y1,z0),F=P(x1,y1,z0),G=P(x1,y1,z1),H=P(x0,y1,z1);
 a.quad(A,B,F,E,col,k);a.quad(B,C,G,F,col,k);a.quad(C,D,H,G,col,k);a.quad(D,A,E,H,col,k);a.quad(E,F,G,H,col,k);
}
function deckOf(F,p){
 const pad=[],wind=[];
 for(const x of [-p.w*.5,0,p.w*.5])for(const z of [-p.d*.5,0,p.d*.5]){
  const v=F.floor(x,z);pad.push(v);if(z>0)wind.push(v);
 }
 if(p.role!==0)return Math.max(...pad)+.17;
 // Windward door is at the foot of the approach, so set the main
 // level there. The upper rear of the lodge is cut into the bank.
 wind.sort((a,b)=>a-b);pad.sort((a,b)=>a-b);
 return Math.min(pad[4]+.225,wind[1]+.359);
}
function foot(a,F,p,deck,rng,low){
 const {P,floor}=F,A=p.w*.5,B=p.d*.5,WW=A+.22,ZZ=B+.23;
 for(const [coord,n,d] of [[0,WW,ZZ],[1,ZZ,WW]]){
  for(const f of [-1,1])for(let s=-d;s<d-.001;s+=(low?1.23:.77)){
   const t=Math.min(d,s+(low?1.23:.77)),m=(s+t)*.5;
   const xy=(v,y,r=0)=>coord===0?P(f*(n-r),y,v):P(v,y,f*(n-r));
   const ground=v=>coord===0?floor(f*n,v):floor(v,f*n);
   const l=ground(s)-.38,h=ground(t)-.38,c=scale(mix(palette.stone,palette.moss,.09+.37*rng()),.85+.23*rng());
   if(p.role===0){
    const z0=Math.max(deck-1.26,Math.min(l,h));
    a.quad(xy(s,l,.038),xy(t,h,.037),xy(t,z0+.16,.037),xy(s,z0+.16,.038),mix(c,[.331,.302,.254],.36),0);
    const top=deck+.054;
    for(let i=0;i<3;i++){
     const q=lerp(z0+.14,top,i/3),v=lerp(z0+.14,top,(i+1)/3),d0=(i%2)*.03;
     if(v-q<.041)continue;
     a.quad(xy(s,q,-d0),xy(t,v>.265?q+.018:q,-d0),xy(t,v,-d0),xy(s,v+.015,-d0),mix(c,[.427,.381,.308],.62+.11*rng()),0);
     if(v-q>.17)a.beam(xy(s+.011,v-.013,-d0-.017),xy(t-.013,v-.018,-d0-.017),.018,.018,palette.seam,5);
    }
   }else a.quad(xy(s,l),xy(t,h),xy(t,deck),xy(s,deck),c,0);
   if(p.role!==0&&!low&&(Math.abs(deck-(l+h)*.5)>1||rng()<.70)){
    const top=deck-(.17+.041*Math.sin(m*3.47)),from=s+.03,to=t-.04;
    a.quad(xy(from,top-.03,-.019),xy(to,top-.021,-.013),xy(to,top+.012,-.013),xy(from,top+.009,-.019),palette.seam,5);
   }
   if((f===-p.side?1:0)+(rng()<.51?1:0)===2){
    const y0=ground(s)+.07,y1=ground(t)+.065;
    a.quad(xy(s,y0,-.51),xy(t,y1,-.47),xy(t,y1+.17,-.021),xy(s,y0+.14,-.023),palette.glaze,4);
   }
  }
 }
 shield(a,P,-WW,WW,deck-.045,deck+.215,-ZZ,ZZ,palette.stone,0);
 shield(a,P,-WW-.083,WW+.083,deck+.185,deck+.278,-ZZ-.064,ZZ+.064,scale(palette.seam,1.13),5);
}
function casing(a,Q,t,y,w,h,r,col,k=5){
 a.beam(Q(t-w*.5,y,r),Q(t-w*.5,y+h,r),.071,.086,col,k);
 a.beam(Q(t+w*.5,y,r),Q(t+w*.5,y+h,r),.071,.086,col,k);
 for(const z of [y,y+h])a.beam(Q(t-w*.5-.035,z,r),Q(t+w*.5+.035,z,r),.061,.077,col,k);
}
function detailedOpening(a,Q,o,coat,rng,low){
 const {t,w,y,h,ty}=o,x0=t-w*.5,x1=t+w*.5,e=y+h,r=ty==='door'?.37:.45;
 // Four real reveals surround the hole; glass is substantially behind the
 // cladding, and the door/window is a separate physical plane.
 a.quad(Q(x0,y,0),Q(x0,e,0),Q(x0,e,r),Q(x0,y,r),scale(coat,.56),5);
 a.quad(Q(x1,y,r),Q(x1,e,r),Q(x1,e,0),Q(x1,y,0),scale(coat,.65),5);
 a.quad(Q(x0,e,0),Q(x1,e,0),Q(x1,e,r),Q(x0,e,r),scale(palette.dark,.85),5);
 a.quad(Q(x0,y,r),Q(x1,y,r),Q(x1,y,0),Q(x0,y,0),scale(coat,.77),5);
 const frame=ty==='door'?palette.wood:mix(coat,palette.iron,.37);
 casing(a,Q,t,y,w,h,-.035,frame);
 casing(a,Q,t,y+.074,w-.155,h-.14,r-.04,palette.black);
 const lo=y+.104,hi=e-.094,A=x0+.102,B=x1-.102;
 if(ty==='door'||ty==='shutter'){
  a.quad(Q(A,lo,r),Q(B,lo,r),Q(B,hi,r),Q(A,hi,r),ty==='door'?palette.blue:scale(palette.cedar,.78),1);
  const N=ty==='door'?5:4;
  for(let i=1;i<N;i++){
   const q=lerp(A,B,i/N);a.beam(Q(q,lo+.003,r-.012),Q(q,hi-.021,r-.012),.032,.024,scale(palette.dark,.83),1);
  }
  a.beam(Q(A+.014,hi-.31,r-.043),Q(B-.012,hi-.31,r-.043),.046,.095,palette.wood,5);
  if(ty==='door'){
   a.beam(Q(B-.185,lo+1.02,r-.068),Q(B-.185,lo+1.08,r-.123),.074,.073,palette.iron,5);
   const a0=t-.29,b0=t+.29;
   a.quad(Q(a0,hi-.68,r-.021),Q(b0,hi-.68,r-.021),Q(b0,hi-.245,r-.021),Q(a0,hi-.245,r-.021),palette.glass,5);
  }else a.beam(Q(A,lo+.11,r-.062),Q(B,hi-.19,r-.067),.071,.105,palette.cedar,1);
 }else{
  const paneW=(B-A)*.5;
  for(let j=0;j<2;j++){
   const x=A+j*paneW+.025,v=A+(j+1)*paneW-.023,lit=ty==='warm';
   const c=lit?mix(palette.gold,palette.ether,.15+.39*rng()):scale(j===0?palette.glass:palette.glassTop,.9+.11*rng());
   a.quad(Q(x,lo,r),Q(v,lo,r),Q(v,hi,r),Q(x,hi,r),c,lit?6:5);
   if(!low){
    const t0=lit?.24:.68;
    a.quad(Q(x+.012,lerp(lo,hi,t0),r-.011),Q(v-.018,lerp(lo,hi,t0+.11),r-.011),Q(v-.025,lerp(lo,hi,t0+.25),r-.011),Q(x+.012,lerp(lo,hi,t0+.12),r-.011),lit?scale(c,1.105):palette.glassTop,lit?6:5);
   }
  }
  a.beam(Q(t,lo-.017,r-.057),Q(t,hi+.016,r-.057),.055,.062,frame,5);
  a.beam(Q(x0-.147,y-.068,-.131),Q(x1+.151,y-.068,-.132),.203,.111,palette.wood,1);
  if(ty==='warm')a.beam(Q(x0+.17,y+.032,r*.49),Q(x1-.15,y+.032,r*.49),.042,.038,scale(palette.ether,.78),5);
 }
}
function wallFace(a,Q,span,H,ops,pal,mode,seed,low){
 const rng=random(hash(seed));
 const min=-span*.5,max=span*.5;
 ops=ops.map(o=>({...o,t:o.t*span,y:o.y})).sort((x,y)=>x.t-y.t);
 const bounds=[min,...ops.flatMap(o=>[o.t-o.w*.5,o.t+o.w*.5]),max];
 for(let i=0;i<bounds.length-1;i++){
  const l=bounds[i],r=bounds[i+1],o=i%2?ops[(i-1)/2]:null;
  const ranges=o?[[0,o.y],[o.y+o.h,H]]:[[0,H]];
  for(const [y,z] of ranges){
   if(z-y<.015)continue;
   const height=mode==='plaster'? .68 : low?.47:.246;
   const split=mode==='plaster'?1:1+Math.floor((r-l)/4.1);
   for(let c=0;c<split;c++)for(let k=y;k<z-.001;k+=height){
    const A=lerp(l,r,c/split),B=lerp(l,r,(c+1)/split),top=Math.min(z,k+height);
    const tint=scale(pal,.896+.172*rng());
    if(mode==='plaster')a.quad(Q(A,k,0),Q(B,k,0),Q(B,top,0),Q(A,top,0),tint,5);
    else {
     const g=top-k>.084?.018:0;
     a.quad(Q(A,k,.025),Q(B,k,.025),Q(B,k+g,.001),Q(A,k+g,.001),scale(tint,.62),1);
     a.quad(Q(A,k+g,.001),Q(B,k+g,.001),Q(B,top,0),Q(A,top,0),tint,1);
    }
   }
  }
 }
 for(const o of ops)detailedOpening(a,Q,o,pal,rng,low);
 for(const t of [min+.10,max-.10])a.beam(Q(t,.037,-.032),Q(t,H-.002,-.032),.186,.181,scale(palette.wood,.84),1);
 a.beam(Q(min,Math.min(.313,H-.12),-.027),Q(max,Math.min(.313,H-.12),-.027),.104,.106,palette.dark,1);
}
const opening=(t,w,y,h,ty='cool')=>({t,w,y,h,ty});
function envelope(a,F,deck,p,seed,low){
 const {P}=F,W=p.w*.50,D=p.d*.50,H=p.y,side=p.side,mode=p.role===3?'plaster':'wood';
 const main=p.role===3?palette.plaster:p.role===1?palette.blue:p.role===2?scale(palette.cedar,1.075):palette.cedar;
 let front,arrive,back;
 if(p.role===0){
  front=[opening(-.349,1.65,1.12,1.32),opening(-.148,1.73,1.11,1.35,'warm'),opening(.077,1.48,.06,2.39,'door'),opening(.322,1.97,1.03,1.53,'warm')];
  arrive=[opening(-.321,1.44,1.12,1.32),opening(-.025,1.31,.071,2.21,'door'),opening(.253,1.59,.957,1.42,'warm')];
  back=[opening(-.2,1.38,1.06,1.29,'shutter'),opening(.21,1.36,1.21,1.26)];
 }else if(p.role===3){
  front=[opening(-.28,1.51,.949,1.68),opening(-.068,1.39,.038,2.19,'door'),opening(.231,1.79,1.08,1.49)];
  arrive=[opening(-.26,1.52,1.03,1.53),opening(.23,1.52,1.03,1.53)];
  back=[opening(0,1.19,1.07,1.25,'shutter')];
 }else {
  front=[opening(-.275,1.29,1.05,1.15,p.role===1?'shutter':'cool'),opening(p.door/p.d,1.07,.052,2.19,'door'),opening(.297,1.28,1.07,1.17,p.key==='last-lamp'?'warm':'cool')];
  arrive=[opening(.07,1.58,1.0,1.08,p.key==='last-lamp'?'warm':'shutter')];
  back=[opening(.17,1,.871,1.2,'shutter')];
 }
 for(const f of [-1,1]){
  const near=f===-side,Q=(t,y,r)=>P(f*(W-r),deck+y,t);
  wallFace(a,Q,p.d,H,near?front:back,near?main:scale(main,.94),mode,seed^(f+238),low);
  const zQ=(t,y,r)=>P(t,deck+y,f*(D-r));
  wallFace(a,zQ,p.w,H,f>0?arrive:back,scale(main,f>0?1.065:.938),mode,seed^(f+916),low);
 }
}
function roof(a,F,deck,p,rng,low){
 const {P}=F,A=p.w*.5,D=p.d*.5,E=deck+p.y;
 const H=p.r,eA=p.role===0?.84:p.role===3?.67:.55,eZ=p.role===0?.77:.51;
 const ridge=p.role===3?-.77:p.role===1?.32:-.12,colors=[palette.roofRed,palette.roofBlue,palette.roofGray],col=colors[p.roof];
 const rise=(x,f)=>E+H*(1.-Math.abs(x-ridge)/(A-f*ridge));
 const surface=(side,t,z,top=0)=>{const x=lerp(ridge,side*(A+eA),t);return P(x,rise(x,side)+top,z);};
 for(const f of [-1,1]){
  const x=f*A,edge=surface(f,1,-D-eZ),edge2=surface(f,1,D+eZ);
  a.quad(surface(f,0,-D-eZ),edge,edge2,surface(f,0,D+eZ),col,5);
  a.quad(surface(f,0,-D-eZ,-.183),surface(f,0,D+eZ,-.183),surface(f,1,D+eZ,-.183),surface(f,1,-D-eZ,-.183),palette.dark,1);
  a.beam(edge,edge2,.114,.223,scale(col,.84),5);
  a.beam(surface(f,1,-D-eZ-.012,-.146),surface(f,1,D+eZ+.012,-.146),.125,.106,palette.iron,5);
  for(const dir of [-1,1]){
   const z=dir*D,tip=surface(f,0,z);
   a.tri(P(x,E,z),P(ridge,E,z),tip,p.role===3?palette.plaster:palette.cedar,p.role===3?5:1);
   a.beam(surface(f,0,dir*(D+eZ),-.058),surface(f,1,dir*(D+eZ),-.057),.182,.242,palette.wood,1);
  }
  // Exposed fasteners/tile rolls only in the actual wind-scoured eave.
  const n=low?12:24,scope=D+eZ;
  for(let j=0;j<n;j++){
   let z=-scope+(j+.36)*2*scope/n;
   if(j%5!==2)a.beam(surface(f,.77,z,.016),surface(f,1,z+.026,.013),.037,.034,scale(col,.81+.31*rng()),5);
  }
  const S=low?9:15,z0=-D-eZ+.035,z1=D+eZ-.035;
  const knots=Array.from({length:S+1},(_,i)=>lerp(z0,z1,i/S));
  const window=(p.role===3&&f===-p.side)?{a:-2.7,b:.17,u:.31,v:.59}:null;
  if(window)knots.push(window.a,window.b);
  knots.sort((x,y)=>x-y);
  const rows=[0,.19,.31,.59,.71,1];
  const ws=z=>.861+.056*Math.sin(z*.64+p.s*.082)+.035*Math.sin(z*1.87+f*1.14)+(f===-p.side?.05:-.025);
  const depth=(z,v)=>.087+.122*(1.-v)+.111*(.5+.5*Math.sin(z*.86+p.s*.159+v*5.7))*(.66+.34*Math.sin(v*2.1))+
    (f===-p.side?.075:-.004)*Math.pow(v,.7);
  const slab=(v,z,hh=0)=>surface(f,clamp(v*ws(z),0,1),z,depth(z,v)+hh);
  for(let j=0;j<knots.length-1;j++){
   const A=knots[j],B=knots[j+1];if(B-A<.008)continue;
   for(let k=0;k<rows.length-1;k++){
    const u=rows[k],v=rows[k+1];
    if(window&&A>=window.a-.001&&B<=window.b+.001&&u>=window.u&&v<=window.v)continue;
    const C=scale(palette.snow,.968+.031*Math.sin(j*1.34+k*.86)+.018*rng());
    a.quad(slab(u,A),slab(v,A),slab(v,B),slab(u,B),C,4);
   }
   a.quad(slab(1,A),surface(f,ws(A)+.022,A,.019),surface(f,ws(B)+.024,B,.018),slab(1,B),scale(palette.glaze,.991+.085*rng()),4);
  }
  for(const z of [knots[0],knots.at(-1)])for(let k=0;k<rows.length-1;k++){
   const u=rows[k],v=rows[k+1];
   a.quad(slab(u,z),slab(v,z),surface(f,v*ws(z),z,.01),surface(f,u*ws(z),z,.011),palette.glaze,4);
  }
  if(window){
   const {a:b0,b:b1,u,v}=window,Q=(t,z,y)=>slab(t,z,y),top=.084;
   a.quad(Q(u,b0,top),Q(v,b0,top),Q(v,b1,top),Q(u,b1,top),palette.glass,5);
   for(const t of [u,v,lerp(u,v,.51)])a.beam(Q(t,b0-.074,top+.061),Q(t,b1+.064,top+.066),.086,.091,palette.black,5);
   for(const z of [b0,b1])a.beam(Q(u,z,top+.065),Q(v,z,top+.071),.089,.104,palette.iron,5);
  }
  if(f===-p.side){
   const q=low?4:15;
   for(let i=0;i<q;i++){
    const z=lerp(-scope*.84,scope*.74,(i+.41+.43*rng())/q),r=.027+.026*rng(),h=.069+.294*rng()**1.76;
    const C=surface(f,1,z,-.09),V=C.clone().add(new C.constructor(f*.064,-h,-.052));
    a.tri(C.clone().setZ(C.z-r),C.clone().setZ(C.z+r),V,palette.ice,4);
    a.tri(C.clone().setX(C.x-r*.77),C.clone().setX(C.x+r*.77),V,scale(palette.ice,1.096),4);
   }
  }
 }
 // Ridge snow is joined by a narrow actual capping strip; no bare zipper.
 for(let j=0;j<9;j++){
  const s=lerp(-D-.62,D+.61,j/9),t=lerp(-D-.62,D+.61,(j+1)/9);
  const y=z=>E+H+.228+.022*Math.sin(z*.81+p.s*.017);
  a.quad(P(ridge-.154,y(s),s),P(ridge+.144,y(s)+.008,s),P(ridge+.133,y(t)+.008,t),P(ridge-.158,y(t),t),palette.snow,4);
 }
 function flue(x,z,w,d,h){
  const C=rise(x,Math.sign(x-ridge))+.011,T=C+h;
  shield(a,P,x-w*.5,x+w*.5,C-.32,T-.14,z-d*.5,z+d*.5,palette.stone,0);
  const A=x-w*.37,B=x+w*.37,L=z-d*.37,R=z+d*.37;
  for(const f of [-1,1]){
   const xx=x+f*w*.61,zz=z+f*d*.61;
   shield(a,P,Math.min(xx,f<0?A:B),Math.max(xx,f<0?A:B),T-.165,T+.084,z-d*.61,z+d*.61,palette.seam,0);
   shield(a,P,A,B,T-.166,T+.078,Math.min(zz,f<0?L:R),Math.max(zz,f<0?L:R),palette.seam,0);
  }
  a.quad(P(A,T-.116,L),P(B,T-.116,L),P(B,T-.116,R),P(A,T-.116,R),palette.black,5);
  for(const f of [-1,1]){
   const xx=x+f*w*.39;
   a.beam(P(xx,T-.081,z-d*.36),P(xx,T+.293,z-d*.36),.055,.057,palette.iron,5);
   a.beam(P(xx,T-.081,z+d*.36),P(xx,T+.293,z+d*.36),.054,.053,palette.iron,5);
  }
  a.quad(P(x-w*.65,T+.293,z-d*.61),P(x+w*.65,T+.293,z-d*.61),P(x+w*.63,T+.37,z+d*.58),P(x-w*.64,T+.37,z+d*.58),palette.iron,5);
  a.quad(P(x-w*.58,T+.36,z-d*.568),P(x+w*.4,T+.356,z-d*.547),P(x+w*.48,T+.426,z+d*.46),P(x-w*.57,T+.427,z+d*.49),palette.snow,4);
  for(let y=C+.249;y<T-.24;y+=.227){
   for(const f of [-1,1])a.beam(P(x+f*w*.503,y,z-d*.487),P(x+f*w*.504,y,z+d*.486),.012,.022,palette.seam,5);
  }
 }
 if(p.role!==1||p.key==='windbreak')flue(A*(p.side*.43),-D*.52,p.role===0?.83:.63,p.role===0?1.17:.73,p.role===0?1.79:1.21);
 if(p.role===0)flue(-A*.39,D*.44,.61,.66,1.11);
}
function terrace(a,F,deck,p,rng,low){
 const {P,floor}=F,W=p.w*.5,D=p.d*.5,n=-p.side;
 const main=p.role===0||p.role===3||p.key==='last-lamp',center=p.role===0?p.d*.077:p.role===3?-p.d*.068:p.door;
 const sW=main?2.65:1.83,pad=main?2.51:1.38,front=n*(W+.24),outside=n*(W+pad);
 const q=(d,y,z)=>P(front+n*d,y,z);
 const floor0=deck+.29,y0=floor0+.024;
 shield(a,q,0,pad-.23,y0-.18,y0,center-sW*.5,center+sW*.5,palette.wood,1);
 const run=main?1.88:1.39;
 const lowY=floor(outside+n*run,center)+.041;
 const count=Math.min(12,Math.max(2,Math.ceil((y0-lowY)/.165)));
 for(let i=0;i<count;i++){
  const d=pad-.23+i*run/count,t=pad-.23+(i+1)*run/count,y=lerp(y0,lowY,i/count);
  const A=center-sW*.44,B=center+sW*.44,sole=Math.min(floor(front+n*d,A),floor(front+n*t,B))-.071;
  shield(a,q,d,t,Math.min(sole,y-.103),y,A,B,scale(palette.stone,.922+.078*rng()),0);
  a.quad(q(d+.012,y+.019,A+.015),q(t-.024,y+.018,A+.017),q(t-.029,y+.017,A+.212),q(d+.01,y+.019,A+.204),palette.glaze,4);
 }
 for(const f of [-1,1]){
  const at=center+f*sW*.487,c=palette.wood;
  const anchor=outside+n*(run-.02);
  if(main){
   for(const d of [pad-.26,pad+run-.31]){
    const qx=front+n*d,g=floor(qx,at);
    const yl= d>pad?lowY+.73:y0+.822;
    a.beam(P(qx,g-.11,at),P(qx,yl+.061,at),.102,.124,c,1);
   }
   a.beam(q(pad-.23,y0+.834,at),P(anchor,lowY+.771,at),.087,.095,palette.iron,5);
  }
  if(p.role===0||p.role===3){
   const d=pad-.33,z=center+f*(sW*.50-.12),v=y0+2.505;
   a.beam(q(d,y0-.205,z),q(d,v,z),.168,.163,scale(c,.882),1);
   a.beam(q(d,y0+1.682,z),q(d-.602,v- .088,z),.119,.116,palette.cedar,1);
  }
 }
 if(p.role===0||p.role===3){
  const A=center-sW*.619,B=center+sW*.638,c=pad+.119,h=y0+2.97,i=y0+2.48;
  a.quad(q(-.31,h,A),q(-.31,h,B),q(c,i,B),q(c,i,A),palette.roofGray,5);
  a.quad(q(-.27,h+.138,A+.022),q(-.26,h+.15,B-.01),q(c-.166,i+.135,B+.049),q(c-.243,i+.121,A-.016),palette.snow,4);
  a.beam(q(c,i,A),q(c,i,B),.106,.11,palette.iron,5);
  a.beam(q(.337,y0+2.304,center-.238),q(.337,y0+2.306,center+.239),.179,.106,scale(palette.ether,.81),6);
 }
}
function frontLanternPorch(a,F,p,deck,low){
 const {P,floor}=F,D=p.d*.5,W=p.w*.5,x=-p.w*.025,C=deck+.323;
 const Q=(x,y,z)=>P(x,y,D+z),wide=1.72,landing=1.40;
 const toe=floor(x,D+3.29)+.048,levels=clamp(Math.ceil((C-toe)/.154),2,8);
 for(let k=0;k<levels;k++){
  const a0=landing+(2.94-landing)*k/levels,b0=landing+(2.94-landing)*(k+1)/levels;
  const step=lerp(C,toe,k/levels);
  const g=Math.min(floor(x-wide*.62,D+a0),floor(x+wide*.58,D+b0))-.19;
  shield(a,Q,x-wide*.70,x+wide*.69,Math.min(step-.09,g),step,a0,b0,mix(palette.stone,[.399,.377,.334],.66),0);
  a.quad(Q(x-wide*.677,step+.013,a0+.023),Q(x-wide*.674,step+.021,b0-.028),Q(x-wide*.418,step+.022,b0-.036),Q(x-wide*.41,step+.013,a0+.021),palette.glaze,4);
 }
 shield(a,Q,x-wide,x+wide,C-.208,C+.006,-.03,landing+.053,palette.wood,1);
 for(const f of [-1,1]){
  const a0=x+f*wide*.877,z=landing+.029;
  const floorAt=floor(a0,D+z);
  shield(a,Q,a0-.157,a0+.14,floorAt-.061,C+.102,z-.23,z+.209,palette.stone,0);
  a.beam(Q(a0,C+.091,z),Q(a0,C+2.67,z),.172,.189,palette.wood,1);
  a.beam(Q(a0,C+1.98,z),Q(a0-f*.56,C+2.633,z),.111,.104,palette.wood,1);
  a.beam(Q(a0,C+2.657,z),Q(a0,C+2.91,-.136),.112,.109,palette.wood,1);
 }
 a.quad(Q(x-wide-.18,C+2.95,-.23),Q(x+wide+.18,C+2.951,-.23),Q(x+wide+.27,C+2.61,1.93),Q(x-wide-.28,C+2.612,1.93),palette.roofBlue,5);
 a.quad(Q(x-wide-.12,C+3.105,-.22),Q(x+wide+.17,C+3.09,-.19),Q(x+wide+.22,C+2.738,1.752),Q(x-wide-.13,C+2.78,1.699),palette.snow,4);
 a.beam(Q(x-wide-.27,C+2.608,1.922),Q(x+wide+.27,C+2.611,1.921),.111,.125,palette.wood,1);
 shield(a,Q,x-.139,x+.144,C+2.478,C+2.558,.583,.912,palette.ether,6);
}
function* walkingPath(a,ground,road,widthAt,u,p,low){
 if(p.role!==0&&p.role!==3&&p.key!=='last-lamp')return;
 const target=Math.abs(p.x)-p.w*.5-3.39,start=widthAt(u)+1.38,dir=p.side;
 if(target<start+.74)return;
 const segments=low?4:8,point=(t,f,y)=>ground(u+lerp(-4.7,-1.01,t)+f*(.68+.41*t),dir*lerp(start,target,t),y);
 for(let i=0;i<segments;i++){
  const A=i/segments,B=(i+1)/segments;
  a.quad(point(A,-1,.031),point(B,-1,.042),point(B,1,.041),point(A,1,.029),i%3===0?[.704,.796,.856]:[.751,.825,.883],4);
  for(const f of [-1,1]){
   a.quad(point(A,f,.04),point(B,f,.04),point(B,f*1.19,.136),point(A,f*1.18,.128),palette.glaze,4);
  }
 }
 yield;
}
function instrumentLens(F,D,p){
 const x=-p.side*(p.w*.5+.61), y=D+.275+2.61, z=p.d*.306;
 return {x,y,z,from:F.P(x-p.side*.094,y,z),to:F.P(x-p.side*6.58,y-1.83,z+12.32)};
}
function mountInstrumentLens(a,F,deck,p,low){
 const {x,y,z}=instrumentLens(F,deck,p), P=F.P, toward=-p.side;
 const M=(q,h,d)=>P(x+toward*q,y+h,z+d);
 // A shuttered work light bolted to the observatory wall and fed by a
 // metal conduit, not a glowing object suspended over the snow.
 for(const f of [-1,1]){
  a.beam(M(-.622,-.443,f*.216),M(-.038,.085,f*.216),.073,.08,palette.iron,5);
  a.box(M(-.637,-.453,f*.216),.129,.167,.143,palette.iron,5);
 }
 shield(a,M,-.39,.119,-.095,.127,-.254,.254,palette.iron,5);
 shield(a,M,.095,.124,-.071,.043,-.212,.212,palette.ether,6);
 shield(a,M,-.424,.201,.129,.173,-.297,.297,palette.roofBlue,5);
 a.quad(M(-.396,.182,-.279),M(.175,.182,-.277),M(.175,.184,.267),M(-.39,.185,.273),palette.snow,4);
 for(const n of low?[-.18,.18]:[-.18,-.085,.085,.18])
  a.beam(M(.133,-.072,n),M(.133,.061,n),.017,.02,palette.iron,5);
 a.beam(M(-.617,-.414,-.217),M(-.647,-1.06,-.217),.031,.033,palette.iron,5);
}
function* instrumentDeck(a,F,deck,low,seed){
 const {P,floor}=F,x=1.72,z=-3.66,base=floor(x,z);
 // Two load-bearing lattice braces and a directional anemometer above a
 // short actual instrument balcony, not a decorative unsupported antenna.
 const t=P(x,deck+7.93,z);
 a.beam(P(x,deck+2.93,z),t,.073,.078,palette.iron,5);
 for(const f of [-1,1])a.beam(P(x+f*.68,deck+3.59,z+f*.41),P(x,deck+6.78,z),.059,.063,palette.iron,5);
 a.beam(P(x-.61,deck+7.85,z),P(x+.641,deck+7.85,z),.045,.041,palette.iron,5);
 for(const f of [-1,1]){a.beam(P(x+f*.579,deck+7.841,z-.14),P(x+f*.58,deck+7.849,z+.128),.163,.141,palette.iron,5);}
 const rail=P(-.71,base+.018,-8.29);
 for(const f of [-1,1]){
  const b=P(f*1.76,floor(f*1.76,-8.31)-.17,-8.31);
  a.beam(b,P(f*1.76,rail.y-F.O.y+1.54,-8.31),.102,.105,palette.iron,5);
 }
 a.beam(P(-1.69,base+1.36,-8.31),P(1.73,base+1.36,-8.31),.073,.074,palette.iron,5);
 yield;
}
export function* buildSettlement({THREE:T,group,start,length,low,widthAt,zone,road,ground,batch,shadows}){
 if(start>=settlementSpan[1]+9||start+length<=settlementSpan[0]-9)return;
 const owns=plans.filter(p=>p.s>=start&&p.s<start+length);
 if(!owns.length)return;
 const a=batch||builder(T),shadeSites=shadows||[];
 for(const [i,p] of owns.entries()){
  const u=p.s-start,seed=hash((zone?.seed??36433113)^Math.round(p.s*113.7)),rng=random(seed),F=frame(T,road,ground,u,p.side*p.x,p.turn);
  const deck=deckOf(F,p);
  foot(a,F,p,deck,rng,low);yield;
  envelope(a,F,deck+.275,p,seed,low);yield;
  roof(a,F,deck+.275,p,rng,low);yield;
  terrace(a,F,deck,p,rng,low);
  if(p.role===0)frontLanternPorch(a,F,p,deck,low);
  yield* walkingPath(a,ground,road,widthAt,u,p,low);
  if(p.role===3){mountInstrumentLens(a,F,deck,p,low);yield* instrumentDeck(a,F,deck,low,seed);}
  shadeSites.push([u-2.81,p.side*p.x-.71,p.w*.62,p.d*.59,.44,-p.turn],
    [u-3.37,p.side*(p.x-p.w*.335),p.w*.26,p.d*.369,.31,-p.turn]);
  yield;
 }
 if(!batch){const m=worldMaterial(T,'snow'),mesh=mount(T,group,a,m);if(mesh)mesh.name=ID;else m.dispose();}
 if(!shadows)softShadows(T,group,shadeSites,ground,[.164,.228,.351]);
}

// Exact physical shared beam origins. Runtime functions supply zone-local
// chainage and absolute world XYZ; frame uses a common derived Z origin.
export function settlementLightPaths({s,road,ground,low,emit}){
 if(typeof emit!=='function')return;
 const shed=plans.find(p=>p.role===3);
 if(shed&&s>shed.s-99&&s<shed.s-6){
  const ease=(a,b)=>{const u=clamp((s-a)/(b-a));return u*u*(3-2*u);};
  const fade=ease(shed.s-99,shed.s-59)*(1-ease(shed.s-21,shed.s-6));
  if(fade>.055){
    const F=frame(null,road,ground,shed.s,shed.side*shed.x,shed.turn),D=deckOf(F,shed);
    const {from,to}=instrumentLens(F,D,shed);
    emit({from,to,radius:[.141,3.14],color:[.989,.749,.482],density:.448*fade,aspect:.81});
    return;
  }
 }
 const p=plans.find(p=>(p.role===0||p.key==='last-lamp')&&s>p.s-96&&s<p.s+19);
 if(!p||typeof emit!=='function')return;
 const F=frame(null,road,ground,p.s,p.side*p.x,p.turn),D=deckOf(F,p),a=-p.side,A=p.w*.5,Z=p.d*(p.role===0?.322:.297);
 const y=D+.275+(p.role===0?1.72:1.62);
 const from=F.P(a*(A+.092),y,Z),to=F.P(a*(A+(p.role===0?3.72:3.09)),y-.58,Z+.82);
 emit({from,to,radius:p.role===0?[.242,.894]:[.175,.754],color:[.95,.646,.355],density:p.role===0?.168:.113});
}
