// Mine-only cutaway work for the survey. Stations, dip and gallery toes in metres.
// All new details enter the existing triplanar mine batch; no always-on second draw.
import {smooth,noise,hash} from '../world-route.js';
import {terrainContact} from './terrain-contact.js';
const tau=Math.PI*2;
const tint=(v,f)=>[16,8,0].reduce((n,b)=>n*256+Math.max(0,Math.min(255,Math.round(((v>>b)&255)*f))),0);
const {abs,sin,cos,min,max}=Math;
const faces=[
 // close benches seated behind the mine siding, with a clear gap by the existing bore
 [111,-1,14.7,33,15.8,0],[80,1,23,21,10.7,2],
 [61799,-1,12.85,29,8.1,1],[61875,-1,20.3,43,17.5,2],
 [97837,-1,14.4,39,13.8,1],[97907,-1,19.8,32,11.1,2],
 [11896,-1,34.1,69,19.5,0],[25028,1,44,57,22.6,1],
 [42000,1,23,38,9.6,2],[49989,1,39,63,16.9,2],
 [74978,-1,43,71,13.7,1],[82166,-1,43,54,19.9,0],[94591,-1,36,68,21.4,1]
];
const profiles=[
 [0x493d36,0x796250,0xb89970,0x66544b,0x937151,0xc1a581],
 [0x37393a,0x554e45,0x98846c,0x433d37,0x7d7062,0xb09779],
 [0x664a3a,0x80614c,0xc89667,0x70503d,0xaa7753,0xd2ab79]
];
const steel=0x4f4841,blue=0x4f7377,rust=0x985235,copper=0xc6884a,cement=0x8d7f6d;
export function* buildMineEdges(ctx,K){
 const {start,length,road,ground,group,low,widthAt,anchor}=ctx;
 const end=start+length,owns=s=>s>=start&&s<end;
 const selected=faces.filter(([s])=>owns(s));
 // Additional intervals use the non-survey bank at the larger excavations.
 for(const [s,side] of [[3870,1],[13660,-1],[28860,1],[37210,-1],[54520,-1],[67620,1],[81100,1],[100913,-1],[104620,1]]){
  const at=s+23;if(owns(at))selected.push([at,side,12.3+hash(at)%3,31+(at%16),6.86+(s%8)*.43,s%3]);
 }
 if(!selected.length&&!owns(61853)&&!owns(97821)&&!owns(70.8)&&!owns(61829)&&!owns(101))return;
 const {snap}=terrainContact(group,ground);
 const {arr,add,quad,tri,beam,box,shadeGrid}=K;
 const R=(s,x,y=0)=>arr(road(s-start,x,y)),G=(s,x,y=0)=>arr(snap(s-start,x,y));
 const yaw=s=>Math.atan2(R(s-1,0)[0]-R(s+1,0)[0],2);
 // The horizontal bands actually step back in depth. A lighter broken lip
 // sits above thinner black seams, with weathered corners and a talus apron.
 function* cut([c,side,x,L,H,which]){
  const palette=profiles[which],n=low?22:42,key=hash(c),soak=.83;
  let before;
  const layers=[ [0,-1.6,0],[.112,-.86,1],[.21,.73,1],[.237,.31,0],
   [.266,.30,2],[.28,1.83,2],[.39,1.83,3],[.414,1.64,0],[.47,1.25,1],[.52,1.84,2],
   [.527,3.88,2],[.635,5.03,1],[.657,4.8,0],[.681,4.33,2],[.72,4.69,4],
   [.761,5.44,5],[.766,7.74,2],[.838,8.06,3],[.947,8.85,4],[.974,8.37,5],[1,10.45,2],[.92,16.56,4],[.63,21.71,1],[0,27.25,3]];
  for(let i=0;i<=n;i++){
   const a=2*i/n-1,s=c+a*L,k=1-smooth(.63,1,abs(a));
   const span=(.82+.14*noise(s,14,key)+.12*noise(s,4.25,key^37))*k;
   const fall=.95*noise(s,12,key^393)+.37*noise(s,2.29,key^471);
   // Do not plant rock through the vaulted ore gallery. Set the whole
   // face back behind its real chamber and feather into the spoil bank.
   const notch=c===97837?7.24*(1-smooth(3.17,10.53,abs(s-97821))):
     c===111?3.22*(1-smooth(3.22,9.13,abs(s-101))):
     c===61799?4.78*(1-smooth(3.39,10.57,abs(s-61829))):0;
   const toe=max(11.98,x+1.29*noise(s,14,key^326)+.37*noise(s,2,key^901))+notch;
   const level=G(s,side*toe)[1],row=[];
   for(let j=0;j<layers.length;j++){
    const [f,dx,col]=layers[j],fault=.51*noise(s+f*4.55,3.12,key^4)+.42*noise(s+f*8.92,8.77,key^j);
    const xx=max(10.19,toe+dx+fall*.5+fault*.56);
    const here=G(s,side*xx);
    const seat=here[1]-soak-max(1.21,abs(here[1]-level)*.24);
    const bump=f*(H*span+1.25*fall+.72*fault);
    here[1]=(j===0||j===layers.length-1)?seat:seat*(1-k)+(level+bump)*k;
    row.push(here);
    if(before&&j){
     const geom=j===3||j===7||j===12||j===17?17:11;
     const base=tint(palette[col],.96+.09*noise(s,7,key^j)+.14*fault);
     quad(before[j-1],row[j-1],here,before[j],base,geom,2*L/n,max(.1,Math.hypot(here[1]-row[j-1][1],here[0]-row[j-1][0])),geom===17?anchor.y+.155*anchor.x:0,geom===17?start:0);
    }
   }
   if(i%7===3)yield;
   before=row;
  }
  // Split slabs and detached toe fragments: inlaid, never floating.
  const count=low?7:17;
  for(let j=0;j<count;j++){
   const v=j/count,seed=hash(key+j),s=c+(.88-v*1.71)*L+sin(seed)*.37;
   if(c===97837&&abs(s-97821)<5.96||c===111&&abs(s-101)<5.11||c===61799&&abs(s-61829)<4.52)continue;
   const at=side*max(9.35,x-1.8+1.56*cos(j*42.4));
   const d=.56+.7*((seed>>4)&7)*.14,w=d*(.59+.44*abs(cos(seed))),h=d*(.48+.43*abs(sin(seed)));
   const P=(a,r,y)=>G(s+d*cos(a)*r,at+w*sin(a)*r,y),N=low?4:6;
   const peak=P(.51,.092,h);
   for(let q=0;q<N;q++){
    const a=q*tau/N,b=(q+1)*tau/N;
    const A=P(a,.86+.14*cos(3*a),.49*h),B=P(b,.86+.14*cos(3*b),.49*h);
    quad(P(a,1.02,-.45),P(b,1.02,-.45),B,A,palette[(j+1)%6],11,d,h);
    tri(A,B,peak,palette[(j+4)%6],11,d,w);
   }
  }
  yield;
 }
 // A brick-lined inspection adit with stepped voussoirs, a real chamber,
 // an inset dark gate, concrete foundations, two bank retaining wings and
 // a high, handrailed drainage walk. No tunnel painted onto a flat wall.
 function* gallery(c,x,stoop,scale){
  const base=G(c,-x)[1]+stoop,side=-1;
  const p=(z,t,y)=>{
   const a=R(c+z*scale,side*(x+t*scale));
   a[1]=base+y*scale;return a;
  };
  const lift=2.48,rad=2.36,thick=.69,N=low?13:25;
  const arch=(j,d,k)=>p(cos(Math.PI*j/N)*(rad+d),k,lift+sin(Math.PI*j/N)*(rad+d));

  for(let i=0;i<N;i++){
   const t=.1*sin(i*8.4);
   const edge=thick+(i===Math.floor(N*.5)?.16:0)+.036*t;
   const a=arch(i,0,-.04),b=arch(i+1,0,-.04),u=arch(i+1,edge,-.05),v=arch(i,edge,-.05);
   const stone=tint(0xbca585,.92+t);
   quad(a,b,u,v,stone,3,.53,.69);
   quad(a,b,arch(i+1,0,4.2),arch(i,0,4.2),0x594f47,11,.58,4.2);
   quad(v,u,arch(i+1,edge,1.48),arch(i,edge,1.48),cement,3,.58,1.48);
   tri(arch(i,0,4.16),arch(i+1,0,4.16),p(0,4.16,lift),0x211e1c,12,.87,1.81);
   quad(v,u,p(cos(Math.PI*(i+1)/N)*(rad+edge),.13,5.95),p(cos(Math.PI*i/N)*(rad+edge),.13,5.95),0x867969,16,.48,2.4);
   if(i%5===0)yield;
  }
  for(const f of [-1,1]){
   const z=f*rad;
   quad(p(z,0,-.66),p(z,4.18,-.66),p(z,4.18,lift),p(z,0,lift),0x564d45,3,4.2,3.14);
   for(let j=0;j<5;j++){
    const y=j*.59-.40;
    quad(p(z,0,y),p(z+f*thick,0,y),p(z+f*thick,0,y+.58),p(z,0,y+.58),j%2?cement:0xa8997e,3,.69,.58);
   }
   for(let j=0;j<4;j++){
    const z0=f*(rad+thick+j*2.23),z1=z0+f*2.23,h0=5.95-j*.95,h1=h0-.95;
    const X=j*.75+.05,Y=X+.75;
    const a=p(z0,X,-2.74),b=p(z1,Y,-2.74),c=p(z1,Y,h1),d=p(z0,X,h0);
    quad(a,b,c,d,0x8d7b65,16,2.42,h0+1.6);
    quad(d,c,p(z1,Y+3.87,h1-.45),p(z0,X+3.87,h0-.45),0x9d8d7c,3,2.41,3.87);
    beam(add(d,[0,.13,0]),add(c,[0,.13,0]),.17,0xad9c82,3);
    beam(a,d,.229,cement,3);
   }
  }
  quad(p(-rad,4.17,-1),p(rad,4.17,-1),p(rad,4.17,lift),p(-rad,4.17,lift),0x211e1c,12,rad*2,lift+1);
  quad(p(-2.62,-1.53,-.08),p(2.62,-1.53,-.08),p(2.62,4.11,-.08),p(-2.62,4.11,-.08),0x726555,3,5.2,5.8);
  // Timber and steel safety shutter, recessed on a second door jamb.
  // Keep its slit open above the sill even at the raised end of the siding.
  for(let i=-9;i<=9;i++){
   const z=.237*i, dz=.115;
   const top=lift+Math.sqrt(rad*rad-(abs(z)+dz)**2)-.06;
   const t=.94+.029*sin(10*i),edge=i>=0&&i<=1;
   quad(p(z-dz,t,.23),p(z+dz,t,.23),p(z+dz,t,top),p(z-dz,t,top),edge?0x242320:i%3?0x423930:0x544335,edge?12:6,.229,top-.23);
   if(i%4===1)beam(p(z,t-.065,.22),p(z,t-.065,top),.043,steel,4);
  }
  for(const j of [1.82,3.21])beam(p(-2.16,.83,j),p(2.16,.83,j),.084,steel,4);
  for(const i of [-1,1]){
   beam(p(i*1.9,.78,1.88),p(i*.14,.78,3.2),.063,rust,4);
   box(p(i*.21,.78,2.12),.11,.41,.064,0xb7986b,4);
  }
  for(let j=-4;j<=4;j++){
   const z=j*.49,y=lift+Math.sqrt(rad*rad-z*z);
   beam(p(z,2.66,-.38),p(z,2.66,y),.044,steel,4);
   if(j%2===0)beam(p(z,-.14,5.92),p(z,-.14,7.26),.051,rust,4);
  }
  for(const h of [6.56,7.21])beam(p(-3.01,-.12,h),p(3.01,-.12,h),.051,copper,4);
  for(const z of [-.74,.74])beam(p(z,-2.12,.035),p(z,4.1,.035),.057,rust,4);
  // Canopy and access traverses below the top of the arch.
  quad(p(-3.16,-.64,5.97),p(3.16,-.64,5.97),p(3.16,3.84,5.97),p(-3.16,3.84,5.97),0xb19d83,3,6.32,4.48);
  beam(p(-3.16,-.64,5.97),p(3.16,-.64,5.97),.15,cement,3);
  for(const z of [-2.76,2.76]){
   beam(p(z,-.17,2.12),p(z,-.91,2.12),.099,steel,4);
   box(p(z,-.745,1.87),.33,.193,.281,0xf9ac46,8);
   box(p(z,-.745,2.067),.415,.11,.368,steel,4);
  }
  yield;
 }
 // Tangent-side hoisting stage; sheaves have a separate web, two flanges,
 // hubs, axle and double cable running down behind the pit embankment.
 function* headFrame(s,x){
  const base=R(s,0,1.8),F=(z,t,h)=>[base[0]+t+x,base[1]+h,base[2]-z];
  const H=16.5;
  for(const k of [-1,1])for(const f of [-1,1]){
   const z=k*3.54,t=f*2.99,B=F(z,t,-13),P=G(s+z,B[0]-R(s+z,0)[0],-.75);
   const y=P[1]-base[1],tip=F(k*1.46,f*1.69,H);
   box(P,1.86,2.47,2.28,cement,3);
   beam(P,tip,.357,steel,4);
   const point=(k,f,h)=>F(k*(3.54-2.08*h),f*(2.99-1.30*h),y+(H-y)*h);
   for(let j=0;j<7;j++){
    const a=j/7,b=(j+1)/7;
    if(k<0){beam(point(k,f,a),point(-k,f,a),.178,steel,4);beam(point(k,f,a),point(-k,f,b),.138,rust,4);}
    if(f>0){beam(point(k,f,a),point(k,-f,a),.162,steel,4);beam(point(k,f,b),point(k,-f,a),.119,rust,4);}
   }
   yield;
  }
  const a=2.07,dt=low?18:34;
  box(F(0,0,H-.5),5.46,.43,5.9,steel,4);
  for(const t of [-1.12,1.12]){
   const hub=F(0,t,H+2.34),C=(i,r,v=0)=>F(cos(tau*i/dt)*r,t+v,H+2.34+sin(tau*i/dt)*r);
   for(let j=0;j<dt;j++){
    for(const v of [-.18,.18])quad(C(j,a,v),C(j+1,a,v),C(j+1,a-.24,v),C(j,a-.24,v),copper,4,.58,.24);
    quad(C(j,a,-.18),C(j+1,a,-.18),C(j+1,a,.18),C(j,a,.18),0x655043,4,.58,.36);
    if(j%2===0)beam(hub,C(j,a-.18),.074,rust,4);
   }
   const A=F(-2.38,t,H),B=F(2.38,t,H);beam(A,hub,.229,rust,4);beam(B,hub,.229,rust,4);
   const cableEnd=F(16.8,t+3.73,-.6);
   beam(C(.1,a),F(a,t,-12.5),.052,steel,4);beam(C(dt*.17,a),cableEnd,.067,steel,4);
   const toe=G(s+16.8,cableEnd[0]-R(s+16.8,0)[0],-.8);beam(cableEnd,toe,.174,steel,4);
  }
  beam(F(0,-1.92,H+2.34),F(0,1.92,H+2.34),.28,steel,4);
  for(const k of [-1,1]){
   beam(F(k*2.82,-2.57,H+1.02),F(k*2.82,2.57,H+1.02),.068,copper,4);
   for(const dx of [-2.59,0,2.59])beam(F(k*2.82,dx,H-.05),F(k*2.82,dx,H+1.02),.061,steel,4);
  }
  yield;
 }
 function* equalizer(s,x){
  const roadH=R(s,x)[1],P=(t,y,z=0)=>{const f=R(s+z,x+t);f[1]=roadH+y;return f;};
  const q=(a,r,t=.27)=>P(t,1.94+cos(a)*r,sin(a)*r);
  const im=low?11:21;
  const column=(x,z,y,y2,r,col)=>{
   const ring=(i,h)=>P(x+cos(i*tau/im)*r,h,z+sin(i*tau/im)*r);
   for(let i=0;i<im;i++){
    quad(ring(i,y),ring(i+1,y),ring(i+1,y2),ring(i,y2),col,4,r*tau/im,y2-y);
    tri(ring(i,y2),ring(i+1,y2),P(x,y2,z),col,4,.23,.2);
   }
  };
  const foot=G(s,x+.98,-1.71),y=foot[1]-roadH;
  box(foot,1.63,2.27-y,1.86,cement,3,yaw(s));
  column(.73,0,1.33,2.86,.321,blue);
  for(const a of [1.39,1.57,2.32,2.65])column(.73,0,a,a+.094,.406,rust);
  beam(P(.73,1.39),P(0,1.31),.183,blue,4);
  beam(P(.27,1.94),P(.77,1.94),.091,copper,4);
  for(let j=0;j<im;j++){
   const a=j*tau/im,b=(j+1)*tau/im;
   quad(q(a,.34),q(b,.34),q(b,.279),q(a,.279),0xc26d39,4,.12,.061);
   quad(q(a,.34),q(b,.34),q(b,.34,.194),q(a,.34,.194),rust,4,.11,.076);
   if(j%3===0)beam(P(.27,1.94),q(a,.294),.021,rust,4);
  }
  for(const f of [-1,1]){
   column(1.31,f*.55,2.13,3.01,.044,copper);
   beam(P(1.31,3.01,f*.55),P(1.31,3.01,.12*f),.046,steel,4);
  }
  yield;
 }
 for(const p of selected)yield* cut(p);
 if(owns(101))yield* gallery(101,10.57,.061,.94);
 if(owns(61829))yield* gallery(61829,10.24,.16,1.08);
 if(owns(97821))yield* gallery(97821,13.16,-.61,1.18);
 if(owns(61853))yield* headFrame(61853,44.71);
 if(owns(70.8))yield* equalizer(70.8,6.21);
}
