// East Bay electric tram works, 1912. Coordinates are vessel metres:
// x is measured in from the street wall, y from foundation, z along length.
// The cells are real cavities; closed volumes are never laid across a window.
import {hash} from '../world-route.js';
const {sin,cos,PI}=Math;
const brick=[0x925238,0x9f5836,0x90503a,0xa65e40,0x9b5847,0x9e5f49];
const lime=[0xe3c6a4,0xd3b38f,0xbca080,0xe8cdac,0xd8b99c];
const dark=0x273739,iron=0x343e3b,glass=0x3c5c67,lead=0x4b7269,zinc=0x789587,shale=0x8d7b6e;
const frac=(q,n)=>(hash(q*7229+n*1537)>>>0)/4294967295;
const swatch=(w,k,i=0)=>w[Math.min(w.length-1,Math.floor(w.length*frac(k,i)))];
const arch=(a,r)=>[cos(a)*r,sin(a)*r];

// A voussoir has a front chamfer and a separate radial inner return. Small
// open joints cast their own cross-light and let the dark mortar bed read.
function stoneArc(K,P,m,h,r0,r1,d0,d1,n,id,bevel=.045){
 const {quad}=K;
 const V=(t,r,d)=>{const [z,y]=arch(t,r);return P(d,h+y,m+z);};
 for(let i=0;i<n;i++){
  const gap=.006+.009*frac(i,id),a=i*PI/n+gap,b=(i+1)*PI/n-gap;
  const c=swatch(lime,i,id),cs=lime[(i+2)%lime.length];
  const A=(t,r)=>V(t,r,d0),B=(t,r)=>V(t,r,d0+bevel);
  quad(A(a,r0+bevel),A(b,r0+bevel),A(b,r1-bevel),A(a,r1-bevel),c,26,(b-a)*r1,r1-r0);
  quad(A(a,r0+bevel),A(b,r0+bevel),B(b,r0),B(a,r0),cs,26,(b-a)*r0,bevel*2);
  quad(A(a,r1-bevel),A(b,r1-bevel),B(b,r1),B(a,r1),0xc2a583,26,(b-a)*r1,bevel*2);
  for(const [t,j] of [[a,1],[b,-1]]){
   const o=t-j*gap*.22;
   quad(A(t,r0+bevel),A(t,r1-bevel),V(o,r1,d1),V(o,r0,d1),0x96816b,26,r1-r0,d1-d0);
  }
  quad(B(a,r0),B(b,r0),V(b,r0,d1),V(a,r0,d1),cs,26,(b-a)*r0,d1-d0);
  quad(B(a,r1),B(b,r1),V(b,r1,d1),V(a,r1,d1),c,26,(b-a)*r1,d1-d0);
 }
}
function railBow(K,P,m,h,r,d,col,beamSize,n){
 for(let j=0;j<n;j++){
  const A=t=>P(d,h+r*sin(t*PI/n),m+r*cos(t*PI/n));
  K.beam(A(j),A(j+1),beamSize,col,4);
 }
}
function lowRelief(K,P,d,y,z,id){
 const {beam,tri}=K;
 const C=(a,b,c=0)=>P(d+c,y+b,z+a), lime0=lime[id%5];
 for(let j=0;j<8;j++){
  const a=j*PI/4, b=(j+.5)*PI/4, c=(j+1)*PI/4, r=.174;
  const A=(t,R,d)=>C(cos(t)*R,sin(t)*R,d);
  tri(A(b,.015,-.061),A(a,.07,-.03),A(b,r,-.009),lime0,26);
  tri(A(b,.015,-.061),A(b,r,-.009),A(c,.07,-.03),0xc8a77c,26);
  beam(A(a,.199,-.011),A(c,.199,-.011),.019,lime0,26);
 }
}
function fasciaDrip(K,P,d1,d2,m,h,span){
 const {quad,beam}=K;
 const a=m-span/2,b=m+span/2;
 const C=(z,x,y)=>P(x,y,z);
 quad(C(a,d1,h),C(b,d1,h),C(b,d2,h+.21),C(a,d2,h+.21),0xb8967b,26,span,d2-d1);
 quad(C(a,d1,h),C(b,d1,h),C(b,d1,h-.17),C(a,d1,h-.17),0xd9bd99,26,span,.17);
 beam(C(a,d1,h-.164),C(b,d1,h-.164),.028,0x9b826e,26);
 for(const z of [a,b])quad(C(z,d1,h-.17),C(z,d1,h),C(z,d2,h+.21),C(z,d2,h-.13),0xb5977d,26,d2-d1,.17);
}
function curvedBrace(K,P,m){
 const {beam,quad}=K;
 const F=(t,n=0)=>P(-.94-t*2.65,4.07+t*.57+.37*sin(t*PI),m+n);
 beam(F(0),F(1),.075,iron,4);
 for(let i=0;i<7;i++){
  const t=i/7,u=(i+1)/7;
  const C=(v,n=0)=>P(-.94-v*2.65,4.07+v*.56+.52*sin(v*PI),m+n);
  beam(C(t),C(u),.079,0x41514a,4);
  if(i%2===0)beam(C(t),F(t),.041,iron,4);
 }
 for(const y of [4.01,4.34,4.72,5.01])for(const z of [-.104,.104]){
  const p=(a,b)=>P(-.991,y+b,m+z+a);
  quad(p(-.035,-.035),p(.035,-.035),p(.035,.035),p(-.035,.035),0xa78e61,8,.07,.07);
 }
}

export function* tramFoundry(K,origin,low,mirror){
 const {quad,tri,beam,box}=K;
 const P=(x,y,z)=>[origin[0]-mirror*x,origin[1]+y,origin[2]+z];
 const B=(x,y,z,w,h,d,c,k=26)=>box(P(x,y,z),w,h,d,c,k);
 const half=11.33,base=1.02,top=11.23;
 // Set back the mass of the workshop on both axes. In front, the two
 // independent walls below define the windows and deep end vestibules.
 B(6.08,-1.62,0,9.66,12.94,20.35,brick[0],16);
 B(5.7,-2.35,0,12.46,3.31,23.29,shale,26);
 for(let j=0;j<8;j++){
  const H=-.59+j*.197;
  B(-.543,H,0,.72+.13*(j<3),.121,23.21,swatch(lime,j,46),26);
 }
 for(let j=0;j<4;j++){
  const m=(j-1.5)*5.61,R=2.036,H=6.43,w=R+.625;
  const F=(x,y,z)=>P(x,y,z+m);
  // Brick piers, jamb returns down the actual depth, and individually
  // cut lintel segments between the semicircle and roof wall.
  for(const s of [-1,1]){
   B(.15,base,m+s*(R+.36),1.98,H-base,.76,brick[(j+2)%6],16);
   for(let i=0;i<14;i++){
    const y=base+.14+i*.373,k=i%3===0;
    B(-.891,y,m+s*(R+.245+(k?.065:0)),.28+.093*(i%2),.345,(k?.49:.36),swatch(lime,i,j+3),26);
    if(i%2===0)B(-.72,y-.025,m+s*(w+.32),.259,.086,1.17,brick[i%6],16);
   }
   B(-.95,H-.47,m+s*(R+.21),.48,.33,.83,lime[3],26);
   B(-1.04,H-.19,m+s*(R+.21),.68,.19,.91,lime[1],26);
   B(-1.02,base-.11,m+s*(R+.29),.79,.31,.84,lime[0],26);
   for(let i=0;i<5;i++)B(-.94,H-.53,m+s*(R+.23+.095*(i-2)),.44,.157,.057,lime[(i+2)%5],26);
  }
  const n=low?12:22;
  for(let i=0;i<n;i++){
   const p=i*PI/n,q=(i+1)*PI/n;
   const a=w*cos(p),b=w*cos(q),y=H+w*sin(p),v=H+w*sin(q);
   quad(F(-.80,y,a),F(-.80,v,b),F(-.80,top,b),F(-.80,top,a),brick[(j+i%3)%6],16,a-b,top-y);
  }
  B(-.823,H+.06,m-w-.116,.253,4.78,.243,brick[j],16);
  B(-.823,H+.06,m+w+.116,.253,4.78,.243,brick[j+1],16);
  // Nested stone mouldings; the blue pane is a metre further inward.
  stoneArc(K,P,m,H,R-.17,R+.107,-1.34,.13,n,j+42,.037);
  stoneArc(K,P,m,H,R+.096,R+.194,-1.47,-.76,n,j+13,.021);
  stoneArc(K,P,m,H,R+.187,R+.475,-1.31,-.715,n,j+93,.033);
  stoneArc(K,P,m,H,R+.46,R+.601,-1.11,-.738,n,j+54,.024);
  B(-1.245,H+R+.08,m,.63,.39,.428,lime[j],26);
  B(-1.37,H+R+.415,m,.52,.255,.61,lime[3],26);
  if(!low)lowRelief(K,P,-1.655,H+R+.278,m,j);
  for(const [c,r,d,col] of [[0,R-.198,.17,iron],[1,R-.305,.04,0x586757],[2,R*.531,.065,0x676d52]])railBow(K,P,m,H,r,d,col,c===0?.085:.043,n);
  const Rg=R-.19;
  const glassBow=i=>F(.21,H+Rg*sin(i*PI/n),Rg*cos(i*PI/n));
  for(let i=0;i<n;i++){
   tri(F(.212,H,0),glassBow(i),glassBow(i+1),glass,25,.43,1.1,109*j+34*i);
   if(i%2===0){
    const t=i*PI/n;beam(F(.062,H,.0),F(.065,H+Rg*sin(t),Rg*cos(t)),.028,iron,4);
   }
  }
  beam(F(-.095,H,-Rg),F(-.095,H,Rg),.099,iron,4);
  beam(F(-.164,H-.137,-Rg+.01),F(-.164,H-.137,Rg-.01),.044,0x756c57,4);
  const slots=5,x0=-Rg,step=2*Rg/slots;
  for(let i=0;i<slots;i++){
   const z=x0+i*step;
   for(const [a,b] of [[1.13,2.68],[2.73,4.72],[4.78,H-.135]]){
    const darkPane=(j+2*i)%7===1;
    quad(F(.187,a,z+.054),F(.187,a,z+step-.054),F(.189,b,z+step-.054),F(.189,b,z+.054),darkPane?0x283d42:glass,25,1.,1.,0,31*j+i*41+a*14);
    if(!low&&(j+i)%6===0&&a<=1.13){
     const D=(z,v)=>F(.139,a+v,z);
     tri(D(z+.079,.02),D(z+step-.056,.02),D(z+.42,.62),dark,25,.62,.62,25+i);
     beam(D(z+.088,.72),D(z+step-.057,.26),.013,0x688482,4);
    }
   }
   beam(F(.011,1.11,z),F(.011,H-.07,z),i%2===0?.068:.052,iron,4);
   if(!low)beam(F(-.068,1.19,z+.081),F(-.068,H-.123,z+.081),.023,0x718179,4);
  }
  beam(F(.011,1.11,Rg),F(.011,H-.07,Rg),.068,iron,4);
  for(const h of [1.11,2.70,4.75]){
   beam(F(-.062,h,-Rg),F(-.062,h,Rg),.073,iron,4);
   beam(F(-.124,h+.044,-Rg+.025),F(-.124,h+.044,Rg-.025),.026,0x65756f,4);
  }
  for(const f of [-1,1])quad(F(-1.13,base,f*R),F(.29,base,f*R),F(.29,H-.09,f*R),F(-1.13,H-.09,f*R),0x97826c,26,1.42,H-base);
  fasciaDrip(K,P,-1.54,.28,m,1.09,4.27);
  // Small cast louvres ventilate the clerestory tank while a separate
  // corbelled course picks up the gutter load.
  for(const shift of [-1.24,1.24]){
   const h=9.61,G=(x,y,t)=>F(x,y,t+shift);
   B(-.822,h,m+shift,.183,.68,1.34,dark,7);
   B(-.989,h-.135,m+shift,.48,.132,1.48,lime[2],26);
   B(-1.012,h+.647,m+shift,.49,.173,1.49,lime[1],26);
   for(const f of [-1,1])B(-.952,h,m+shift+f*.689,.402,.661,.121,lime[2],26);
   for(let l=0;l<5;l++){
    const y=h+.064+l*.116;
    quad(G(-1.012,y,-.61),G(-1.012,y,.61),G(-.892,y+.08,.61),G(-.892,y+.08,-.61),0x647267,27,1.22,.144);
    beam(G(-1.024,y,-.61),G(-1.024,y,.61),.029,0x49564c,4);
   }
   if(!low)for(const f of [-1,1])
    beam(G(-1.029,h+.07,f*.31),G(-1.029,h+.645,f*.31),.024,iron,4);
  }
  for(let u=0;u<6;u++){
    const z=m+(u-2.5)*.84,h=10.83;
    B(-.995,h-.13,z,.34,.242,.26,lime[(u+j)%5],26);
    B(-1.081,h+.09,z,.49,.164,.331,lime[(u+j+3)%5],26);
  }
  for(const z of [-1.57,1.57]){
   B(-.807,4.01,m+z,.34,1.185,.39,brick[2],16);
   curvedBrace(K,P,m+z);
  }
  // Standing-seam zinc canopy, hem and return on both tiny sides.
  const deck=(t,z)=>F(-.78-3.08*t,5.01-.404*t+.13*sin(t*PI),z);
  const N=low?5:10;
  for(let i=0;i<N;i++){
   const a=-2.13+i*4.26/N,b=-2.13+(i+1)*4.26/N;
   for(let j=0;j<3;j++)quad(deck(j/3,a),deck(j/3,b),deck((j+1)/3,b),deck((j+1)/3,a),i%3===1?zinc:lead,27,4.26/N,1.04);
   for(let j=0;j<3;j++)beam(deck(j/3,a),deck((j+1)/3,a),.033,0x82978a,27);
  }
  for(const z of [-2.132,2.132])beam(deck(.01,z),deck(.994,z),.073,lead,27);
  beam(deck(1,-2.15),deck(1,2.15),.117,lead,27);
  for(const z of [-1.62,0,1.62]){
   B(-3.872,4.51,m+z,.263,.083,.091,iron,4);
   box(F(-1.66,4.378,z),.274,.11,.35,iron,4);
   box(F(-1.66,4.335,z),.218,.053,.251,0xd3a96e,8);
  }
  yield;
 }
 fasciaDrip(K,P,-1.332,-.61,0,11.13,22.73);
 // End walls fold around real steel-framed sash. Corner quoin depth is
 // arranged in alternate long-and-short courses as in an Edwardian depot.
 for(const f of [-1,1]){
  const F=(x,y,z)=>P(x,y,f*(half+z));
  const V=(d,y,x)=>F(x,y,-d);
  const G=(x,y,z,w,h,d,c,k=26)=>box(F(x,y,z),w,h,d,c,k);
  const n=low?14:27;
  tri(F(-.31,top,0),F(11.18,top,0),F(5.47,15.75,0),brick[3],16,11.49,4.52);
  for(const q of [-.30,11.18]){
   beam(F(q,11.27,.24),F(5.47,15.79,.24),.219,0xdabb95,26);
   beam(F(q,11.41,.37),F(5.47,15.93,.32),.103,lead,27);
  }
  for(let j=0;j<3;j++){
   const mid=1.61+j*3.86,h=7.34,r=1.40;
   for(const a of [-1,1]){
    G(mid+a*1.572,1.09,-.116,.68,9.47,.821,brick[(j+2)%6],16);
    for(let t=0;t<18;t++){
     const y=1.17+t*.446;
     G(mid+a*(1.59+(t%2)*.113),y,.35,.454+(t%2)*.115,.401,.43,swatch(lime,t,j+233),26);
    }
    quad(F(mid+a*(r-.029),1.13,-.98),F(mid+a*(r-.029),1.13,.35),F(mid+a*(r-.029),h,.35),F(mid+a*(r-.029),h,-.98),shale,26,1.33,6.21);
   }
   for(let i=0;i<n;i++){
    const A=i*PI/n,D=(i+1)*PI/n;
    const p=r*cos(A),q=r*cos(D),y=h+r*sin(A),v=h+r*sin(D);
    quad(F(mid+p,y,.19),F(mid+q,v,.19),F(mid+q,top,.19),F(mid+p,top,.19),brick[(j+i%4)%6],16,p-q,top-y);
   }
   const G0=(d,y,z)=>V(d,y,z);
   stoneArc(K,G0,mid,h,r-.127,r+.224,-.655,-.13,n,j+9,.026);
   stoneArc(K,G0,mid,h,r+.209,r+.34,-.52,-.16,n,j+28,.023);
   const R=r-.171, arc=i=>F(mid+R*cos(i*PI/n),h+R*sin(i*PI/n),-.791);
   for(let i=0;i<n;i++){
    tri(arc(i),arc(i+1),F(mid,h,-.79),glass,25,.31,.77,4*j+63+i);
    beam(arc(i),arc(i+1),.047,iron,4);
    if(i%3===1)beam(F(mid,h,-.727),arc(i),.041,iron,4);
   }
   for(let k=0;k<3;k++){
    const a=mid-R+2*R*k/3,b=a+2*R/3;
    for(let t=0;t<3;t++){
     const y=1.22+t*2.031,h=y+1.976;
     quad(F(a+.043,y,-.792),F(b-.043,y,-.792),F(b-.043,h,-.792),F(a+.043,h,-.792),glass,25,1.,1.,0,17*j+t*43+k*71);
    }
    beam(F(a,1.18,-.68),F(a,7.34,-.68),.052,iron,4);
   }
   beam(F(mid+R,1.18,-.68),F(mid+R,7.34,-.68),.052,iron,4);
   for(const y of [1.18,3.27,5.28,7.34]){
    beam(F(mid-R,y,-.672),F(mid+R,y,-.672),.075,iron,4);
    beam(F(mid-R,y+.066,-.737),F(mid+R,y+.066,-.737),.029,0x7d8675,4);
   }
   fasciaDrip(K,G0,-.83,-.19,mid,1.07,3.11);
  }
  // Carved bracket corbels below the continuous cornice.
  for(const h of [9.56,10.12,10.61,11.16]){
   fasciaDrip(K,V,-.41-(h>10?.24:0),-.055,5.49,h,11.82);
  }
  for(let i=0;i<12;i++){
   const x=.09+i*.97;
   G(x,10.63,.281,.398,.48,.379,lime[(i+1)%5],26);
   if(i%3===1)lowRelief(K,V,-.491,10.85,x,i);
  }
  for(let i=0;i<23;i++){
   const y=1.21+i*.417;
   G(-.747,y,.12,.467,.382,i%2?.79:1.11,swatch(lime,i,68),26);
   G(10.985,y,.12,.361,.382,i%2?.72:1.,swatch(lime,i,71),26);
  }
  const A=(r,a,d)=>F(5.47+r*cos(a),13.03+r*sin(a),d);
  for(let i=0;i<n;i++){
   const a=i*2*PI/n,b=(i+1)*2*PI/n;
   tri(A(0,0,.493),A(1.093,a,.495),A(1.093,b,.495),0xdcbb82,26,.279,1.1);
   quad(A(1.105,a,.53),A(1.105,b,.53),A(1.32,b,.386),A(1.32,a,.386),swatch(lime,i,21),26,.34,.22);
   beam(A(1.10,a,.558),A(1.10,b,.558),.041,iron,4);
   if(i%2===0){
    const p=Math.round(i/(n/12))*2*PI/12;
    beam(A(.836,p,.521),A(1.017,p,.536),.028,iron,4);
   }
  }
  beam(A(0,0,.538),A(.62,2.28,.575),.034,iron,4);
  beam(A(0,0,.542),A(.81,1.01,.576),.027,iron,4);
  lowRelief(K,V,-.7,11.66,5.47,2);
  yield;
 }
 // Roof trays turn down into the hollow gutter before the lead corner.
 for(const x of [-.66,11.62]){
  const P0=(t,z)=>P(x+(5.48-x)*t,11.43+4.41*t,z);
  for(let i=0;i<23;i++){
   const a=-11.89+i*1.034,b=a+1.034;
   quad(P0(0,a),P0(0,b),P0(1,b),P0(1,a),i%5===0?zinc:lead,27,1.034,7.55);
   beam(P0(.015,a),P0(.998,a),.055,0x789083,27);
  }
  for(let i=0;i<14;i++){
   const a=-11.91+i*1.7,b=a+1.7;
   beam(P0(.038,a),P0(.038,b),.163,0x527067,27);
   beam(P0(.026,a),P0(.026,b),.081,0x887f69,27);
  }
  for(const z of [-11.87,11.87])beam(P0(.02,z),P0(1,z),.143,lead,27);
  yield;
 }
 // Milled copper flashings, tapered nozzle and cast feet at the gutters.
 const J=(x,y,z)=>P(x,y,z);
 for(const z of [-10.92,10.88]){
  const cistern=[[-.94,11.4],[-1.12,11.18],[-1.18,10.74],[-1.19,8.43],[-1.18,4.26],[-1.19,1.37],[-1.47,.98]];
  for(let i=0;i<cistern.length-1;i++){
   const [x,y]=cistern[i],[x1,y1]=cistern[i+1];
   beam(J(x,y,z),J(x1,y1,z),i===0?.123:.090,0x647467,27);
   B(x+.048,y-.12,z,.386,.09,.214,0x867858,4);
  }
 }
 B(9.44,12.53,-7.56,1.83,8.48,1.83,brick[2],16);
 for(let h of [13.45,16.91,18.99,20.75]){
  B(9.44,h,-7.56,2.07,.204,2.04,swatch(lime,Math.floor(h),17),26);
 }
 for(const f of [-1,1])B(9.44+f*.35,20.92,-7.56,.54,.72,.56,brick[f+1],2);
 beam(P(5.48,15.84,-11.88),P(5.48,15.84,11.88),.206,0x698076,27);
 yield;
}
