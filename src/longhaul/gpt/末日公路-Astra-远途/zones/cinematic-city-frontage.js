import {gallery,ivy,shopfront,tornFloor} from './deep-city-blocks.js';
import {kit} from './city-mines-kit.js';
import {terrainContact} from './terrain-contact.js';
import {hash,random} from '../world-route.js';
const end=768,serviceBegin=69888,serviceEnd=71040;
const plans=[
 // Banks of attached parcels leave cross streets and indoor voids, not
 // alleys painted onto a box. The old cooperative and warehouse differ.
 {s:48,side:-1,e:7.55,w:13.8,d:38.1,f:3,t:0,rot:.05,door:-.214},
 {s:80,side:1,e:9.62,w:14.5,d:31.2,f:2,t:1,rot:-.105,door:.123},
 {s:134,side:-1,e:6.84,w:15.8,d:43.5,f:4,t:2,rot:.014,door:-.111},
 {s:151,side:1,e:7.37,w:17.3,d:49.2,f:3,t:0,rot:-.034,door:.183},
 {s:198,side:-1,e:10.24,w:13.8,d:37.2,f:2,t:1,rot:.106,door:-.021},
 {s:248,side:1,e:8.71,w:17.3,d:51.5,f:4,t:2,rot:-.025,door:.118},
 {s:282,side:-1,e:7.42,w:15.8,d:46.9,f:3,t:0,rot:.033,door:.101},
 {s:326,side:1,e:12.65,w:14.4,d:36.7,f:2,t:1,rot:.133,door:.062},
 {s:371,side:-1,e:9.22,w:14.8,d:38.6,f:3,t:1,rot:.094,door:-.152},
 {s:408,side:1,e:13.72,w:12.3,d:31.9,f:2,t:0,rot:-.073,door:.157},
 {s:461,side:-1,e:10.66,w:18.1,d:47.6,f:3,t:2,rot:.011,door:.021},
 {s:481,side:1,e:8.35,w:14.5,d:36.1,f:2,t:1,rot:.081,door:.151},
 {s:535,side:1,e:9.64,w:16.5,d:42.9,f:3,t:0,rot:-.044,door:.091},
 {s:560,side:-1,e:8.44,w:16.3,d:36.75,f:3,t:0,rot:.027,door:-.163},
 {s:628,side:1,e:10.94,w:14.4,d:40.5,f:2,t:1,rot:-.131,door:.107},
 {s:655,side:-1,e:14.25,w:14.4,d:42.6,f:2,t:1,rot:.098,door:.173},
 {s:716,side:1,e:15.74,w:17.4,d:41.5,f:2,t:1,rot:.033,door:-.13},
 {s:723,side:-1,e:13.13,w:16.2,d:36.1,f:2,t:2,rot:.076,door:.109},
];
const junctions=[
 {s:102,side:1,w:8.1},{s:98,side:-1,w:7.4},{s:220,side:1,w:11.5},{s:242,side:-1,w:8.1},
 {s:347,side:1,w:8.2},{s:339,side:-1,w:9.7},{s:438,side:1,w:8.3},{s:425,side:-1,w:10.1},
 {s:587,side:1,w:9.1},{s:600,side:-1,w:10.1},{s:684,side:1,w:10.25},{s:688,side:-1,w:8.1},
];
const servicePlans=[
 // The former postal and service railway has short low court wings and
 // two nearly continuous sheds; taller structures belong only to the
 // shared background, not individual front lots on the old lawn.
 {s:69936,side:-1,e:8.28,w:12.6,d:38.5,f:2,t:1,rot:.055,door:-.143},
 {s:69975,side:1,e:10.76,w:17.6,d:44.3,f:2,t:3,rot:-.073,door:.164},
 {s:70032,side:-1,e:6.82,w:15.1,d:48.1,f:3,t:2,rot:.019,door:.042},
 {s:70091,side:1,e:11.93,w:18.1,d:54.2,f:2,t:3,rot:-.09,door:.123},
 {s:70131,side:-1,e:9.92,w:14.8,d:34.6,f:2,t:1,rot:.079,door:-.081},
 {s:70212,side:1,e:8.78,w:16.5,d:43.15,f:3,t:0,rot:.027,door:.092},
 {s:70243,side:-1,e:10.62,w:15.3,d:43.4,f:2,t:3,rot:.054,door:.066},
 {s:70308,side:1,e:14.1,w:17.9,d:47.3,f:2,t:3,rot:-.119,door:-.093},
 {s:70366,side:-1,e:9.18,w:15.11,d:45.4,f:3,t:2,rot:.071,door:.096},
 {s:70431,side:1,e:12.4,w:14.1,d:43.04,f:2,t:3,rot:-.11,door:.041},
 {s:70472,side:-1,e:7.56,w:15.3,d:43.12,f:3,t:0,rot:-.035,door:-.132},
 {s:70523,side:1,e:10.73,w:17.3,d:49.9,f:2,t:3,rot:-.082,door:.169},
 {s:70585,side:-1,e:11.7,w:16.4,d:41.2,f:3,t:3,rot:.063,door:-.167},
 {s:70623,side:1,e:10.24,w:12.1,d:39.5,f:2,t:1,rot:-.115,door:.091},
 {s:70691,side:-1,e:6.82,w:14.7,d:41.2,f:2,t:0,rot:.013,door:-.122},
 {s:70744,side:1,e:11.81,w:16.44,d:46.5,f:2,t:3,rot:-.068,door:.126},
 {s:70818,side:-1,e:12.4,w:15.3,d:38.8,f:2,t:1,rot:.108,door:-.171},
 {s:70892,side:1,e:10.83,w:16.7,d:41.2,f:3,t:2,rot:-.042,door:.087},
 {s:70943,side:-1,e:12.96,w:17.8,d:45.22,f:2,t:3,rot:.146,door:.131},
 {s:70991,side:1,e:14.8,w:15.4,d:34.2,f:2,t:1,rot:-.129,door:-.079},
];
const serviceCrossings=[
 {s:69987,side:-1,w:7.2},{s:70031,side:1,w:8.2},{s:70088,side:-1,w:9.3},{s:70156,side:1,w:11.4},
 {s:70201,side:-1,w:8.9},{s:70267,side:1,w:7.6},{s:70302,side:-1,w:9.3},{s:70392,side:1,w:7.4},
 {s:70413,side:-1,w:9.1},{s:70485,side:1,w:10.1},{s:70527,side:-1,w:8.1},{s:70574,side:1,w:9.1},
 {s:70640,side:-1,w:7.2},{s:70688,side:1,w:8.1},{s:70751,side:-1,w:10.3},{s:70823,side:1,w:8.9},
 {s:70876,side:-1,w:7.8},{s:70942,side:1,w:9.1},{s:70989,side:-1,w:7.3}
];
const c={
 stone:0xa69a85,pale:0xb7a88d,soot:0x68594e,dark:0x3b4949,wood:0x605548,
 brick:0x9d765e,patch:0xb59478,iron:0x5e6159,oxide:0x977759,green:0x607770,
 slate:0x737267,roof:0x7d7d70,glass:0x506760,copper:0xa08062,star:0xceaa75,
};
const shade=(n,q)=>[n>>16,n>>8&255,n&255].map(v=>Math.min(255,Math.round(v*q))).reduce((a,x)=>a*256+x,0);
const clip=(f,a,b)=>Math.max(a,Math.min(b,f));
// The former municipal tram stop fits the otherwise bare triangle before
// the first left junction. Its exposed lamp leads the eye to the quiet gap.
const tramShelter={at:88.15,x:-12.58,y:3.18};
const tramSocket=(road,at)=>road(at,tramShelter.x,tramShelter.y);
function* entranceTramStop(K,road,ground,u,low){
 const {quad,box,beam,shadeGrid}=K;
 const w=tramShelter.x;
 const floor=Math.max(...[-6.2,-2.8,.9,4.2].flatMap(d=>[w-4,w-1].map(x=>ground(u+d,x).y)))+.103;
 const A=(z,x,h)=>[road(u+z,x).x,floor+h,road(u+z,x).z];
 const P=(z,x,h=0)=>road(u+z,x,h);
 const slate=0x748078, stone=0xaca28f, bronze=0x7d6b56, dark=0x574f48, paint=0x658281;
 // Stepped stone plinth and separate join to the sidewalk, water-scarred.
 box(A(-2.4,w-2.25,-.322),4.65,.44,13.6,stone,3);
 for(let j=0;j<8;j++){
  const s=-8.97+j*1.73;
  quad(A(s,w-4.53,.121),A(s+.004,w-.04,.121),A(s+1.69,w-.088,.121),A(s+1.69,w-4.45,.121),j===5?0xb6a48b:0x968f7f,9,4.51,1.69);
 }
 for(const z of [-7.75,-2.68,2.17]){
  for(const x of [w-3.88,w-.49]){
   const g=ground(u+z,x,-.168);
   box(g,.535,Math.max(.22,floor-g.y+.26),.564,stone,3);
   beam(A(z,x,.197),A(z,x,3.13),.105,slate,4);
   beam(A(z,x,2.64),A(z+.443,x,3.10),.06,bronze,4);
  }
  box(A(z,w-3.96,.18),.155,.49,.64,dark,4);
 }
 // Copper-framed canopy, panes and partial visible framework behind them.
 for(let j=0;j<9;j++){
  const s=-8.03+j*1.22, t=s+1.22;
  quad(A(s,w-4.20,3.06),A(t,w-4.18,3.06),A(t,w-.22,3.31),A(s,w-.19,3.30),
       j===1||j===6?0x788b82:0x677d7d,10,1.22,3.98);
  beam(A(s,w-4.21,3.076),A(s,w-.17,3.32),.052,slate,4);
  if(!low)beam(A(s+.063,w-4.08,3.046),A(s+.134,w-.29,3.285),.025,bronze,4);
 }
 beam(A(-8.16,w-.17,3.29),A(3.35,w-.17,3.31),.091,slate,4);
 beam(A(-8.14,w-4.22,3.044),A(3.38,w-4.22,3.08),.098,slate,4);
 // Bench slats, timetable face, and the corroded indicator over the curb.
 for(let j=0;j<5;j++){
  const x=w-3.69+j*.101;
  beam(A(-7.5,x,.56),A(-4.21,x,.564),.047,j%2?bronze:0x88785d,4);
  beam(A(-7.47,w-3.87,.75+j*.088),A(-4.23,w-3.87,.75+j*.088),.038,bronze,4);
 }
 box(A(-.72,w-3.62,.74),.13,1.65,1.01,slate,4);
 quad(A(-1.18,w-3.542,.99),A(-.266,w-3.537,.99),A(-.266,w-3.537,2.25),A(-1.18,w-3.541,2.25),0xc5b897,9,.91,1.26);
 for(let j=0;j<7;j++){
  const y=1.04+.155*j;
  beam(A(-1.082,w-3.531,y),A(-.39-.085*Math.sin(j),w-3.531,y),.009,0x74654f,3);
 }
 const lamp=tramSocket(road,u);
 beam(A(.83,w-.45,3.154),P(0,w-.048,tramShelter.y+.11),.071,slate,4);
 box(P(0,w-.039,tramShelter.y+.052),.529,.211,.661,dark,4);
 box(lamp,.331,.047,.46,0xf1c285,8);
 for(const z of [-7.92,3.65]){
  const y=ground(u+z,w-.34).y;
  beam(P(z,w-.34).setY(y-.17),P(z,w-.34).setY(y+.61),.091,paint,4);
 }
 shadeGrid((u0,v)=>ground(u-2.1+v*7.05,w-2.5+u0*2.46,.055),.39,6,8);
 yield;
}
export const cinematicCityStarts=Object.freeze([.018,.095,.197,.408]);
export const usesCinematicCity=start=>start>=0&&start<end||start>=serviceBegin&&start<serviceEnd;
function blockFrame(road,ground,p,u,w){
 const x=p.side*(w+p.e+p.w*.5),O=ground(u,x),R=road(u-1),S=road(u+1);
 const yaw=Math.atan2(R.x-S.x,R.z-S.z)+p.rot,C=Math.cos(yaw),Q=Math.sin(yaw);
 const P=(u,y,z)=>[O.x+u*C+z*Q,O.y+y,O.z+z*C-u*Q];
 const Y=(u,z)=>{const [x,y,Z]=P(u,0,z),s=-Z;return ground(s,x-road(s).x).y-y;};
 const top=[];
 for(const x of [-p.w*.5,0,p.w*.5])for(const z of [-p.d*.5,0,p.d*.5])top.push(Y(x,z));
 top.sort((a,b)=>a-b);return {P,Y,yaw,base:top[5]+.125,O};
}
function quadrangle(P,a,b,c,d,along,y,s){return [P(a,y,along),P(b,y,along),P(c,y,s),P(d,y,s)];}
function* sidewalk(batch,ground,widthAt,start,length,low){
 const {quad,shadeGrid}=batch,cap=low?4.81:3.21;
 for(const side of [-1,1]){
  const joints=(start>=serviceBegin?serviceCrossings:junctions).filter(j=>j.side===side&&j.s>start-8&&j.s<start+length+8);
  const near=s=>widthAt(s),G=(s,x,y)=>ground(s,side*(near(s)+x),y);
  const curb=(g)=>.174-.039*Math.max(0,Math.sin(g*.196+side*.91)-.51)/.49;
  const outer=g=>4.87+.67*Math.sin(g*.061+side*.79)+.39*Math.cos(g*.109);
  for(let u=0,j=0;u<length-.001;u+=cap,j++){
   const v=Math.min(length,u+cap),a=start+u,b=start+v,z=(a+b)*.5;
   if(joints.some(j=>Math.abs(z-j.s)<j.w*.47))continue;
   const C=0x8c8170,g0=outer(a),g1=outer(b);
   quad(G(u,.63,.031),G(v,.63,.031),G(v,.63,curb(b)),G(u,.63,curb(a)),0x9b8f78,3,v-u,.168);
   quad(G(u,.63,curb(a)),G(v,.63,curb(b)),G(v,.86,.154),G(u,.86,.154),0xa5987f,3,v-u,.23);
   quad(G(u,.86,.121),G(v,.86,.121),G(v,g1,.138),G(u,g0,.138),shade(C,.94+.06*Math.sin(z*.039+side)),9,v-u,(g0+g1)*.5-.86);
   quad(G(u,g0,.138),G(v,g1,.138),G(v,g1+1.14,.083),G(u,g0+1.13,.083),0x7c7562,13,v-u,1.16);
   if(j%18===4)shadeGrid((t,b)=>G(u+b*2.63,1.07+t*.43,.131),.19,3,4);
   if(j%9===0)yield;
  }
  for(const j of joints){
   const u=j.s-start;if(u<0||u>=length)continue;
   const bend=.14*side*Math.sin(j.s*.0176),shift=(d,z,h)=>G(u+d+bend*z,z,h);
   for(let x=.50;x<36.04;x+=3.17){
    const y=Math.min(36.04,x+3.17),w=j.w*.49;
    quad(shift(-w,x,.078),shift(w,x,.078),shift(w,y,.101),shift(-w,y,.101),0x716b60,9,j.w,y-x);
    for(const f of [-1,1])quad(shift(f*w,x,.082),shift(f*w,y,.103),shift(f*(w+.52),y,.166),shift(f*(w+.54),x,.154),0x9a8976,3,y-x,.52);
   }
   yield;
  }
 }
}
function opening(batch,Q,lo,hi,y0,y1,d,kind,shade0,low){
 const {quad,beam}=batch,deep=kind===2?d*.91:d,c0=lo+.083,c1=hi-.081,A=y0+.08,B=y1-.071,z=deep;
 quad(Q(lo,y0,0),Q(lo,y1,0),Q(lo,y1,z),Q(lo,y0,z),shade(shade0,.68),3,deep,y1-y0);
 quad(Q(hi,y0,z),Q(hi,y1,z),Q(hi,y1,0),Q(hi,y0,0),shade(shade0,.73),3,deep,y1-y0);
 quad(Q(lo,y1,0),Q(hi,y1,0),Q(hi,y1,z),Q(lo,y1,z),shade(shade0,.593),3,hi-lo,deep);
 quad(Q(lo,y0,z),Q(hi,y0,z),Q(hi,y0,0),Q(lo,y0,0),shade0,3,hi-lo,deep);
 const col=kind===2?c.green:kind===1?c.oxide:c.glass,k=kind===2?7:kind===1?8:10;
 quad(Q(c0,A,z+.006),Q(c1,A,z+.006),Q(c1,B,z+.006),Q(c0,B,z+.006),col,kind===0?19:k,1,1,0,lo+7.32*y0);
 if(low){
  // Small portrait spans preserve all actual reveals. The tiny iron
  // frames are planar on their real inset plane, not each a full beam.
  const trim=(a,b,y,z)=>quad(Q(a,y,deep-.042),Q(b,y,deep-.042),Q(b,z,deep-.042),Q(a,z,deep-.042),c.iron,4,b-a,z-y);
  for(const t of [c0,c1,(hi+lo)*.5])trim(t-.033,t+.031,A,B);
  for(const q of [A,B,lerp(A,B,.625)])trim(c0,c1,q-.026,q+.025);
  quad(Q(lo-.091,y0-.035,-.193),Q(hi+.083,y0-.035,-.193),Q(hi+.084,y0-.034,.01),Q(lo-.091,y0-.031,.012),shade(shade0,1.049),3,hi-lo+.168,.204);
 }else{
  for(const t of [c0,c1])beam(Q(t,A,z-.036),Q(t,B,z-.036),.04,c.iron,4);
  for(const q of [A,B,lerp(A,B,.625)])beam(Q(c0,q,z-.054),Q(c1,q,z-.054),.029,c.iron,4);
  beam(Q((hi+lo)*.5,A,z-.048),Q((hi+lo)*.5,B,z-.048),.037,c.iron,4);
  beam(Q(lo-.09,y0-.029,-.137),Q(hi+.088,y0-.029,-.131),.108,shade(shade0,1.079),3);
 }
 if(kind===2&&!low)beam(Q(c0,A+.19,z-.071),Q(c1,B-.191,z-.072),.031,c.wood,6);
}
const lerp=(a,b,t)=>a+(b-a)*t;
function* makeBlock(K,ground,road,widthAt,p,u,low){
 const {quad,tri,box,beam,shadeGrid}=K,seed=hash(Math.round(p.s*137.19+14277*p.side)),R=random(seed);
 const o=blockFrame(road,ground,p,u,widthAt(u)),{P,Y,yaw,base}=o,A=p.w*.5,D=p.d*.5,B=base+.33,H=3.62+.39*(p.t!==1);
 const mat=p.t===0?c.brick:p.t===1?shade(c.brick,1.045):p.t===3?0x9a8d7b:c.pale;
 const kind=p.t===2?2:p.t===3?7:16,point=(side,t,y,inset=0)=>P(side*(A-inset),B+y,t);
 const F=(s,t,y,inset=0)=>P(t,B+y,s*(D-inset));
 const near=-p.side,head=p.t===0?.84:p.t===2?1.27:.47;
 for(const side of [-1,1]){
  for(let z=-D;z<D-.001;z+=low?3.15:2.19){
   const v=Math.min(D,z+(low?3.15:2.19)),x=side*(A+.103);
   const h=B+.105,l=Y(x,z)-.123,q=Y(x,v)-.128,C=shade(c.stone,.856+.137*R());
   quad(P(x,l,z),P(x,q,v),P(x,h,v),P(x,h,z),C,2,v-z,.94);
   if(h-Math.max(l,q)>.45){
    const h0=lerp(Math.max(l,q),h,.54);
    beam(P(x+side*.019,h0,z+.016),P(x+side*.022,h0,v-.014),.031,c.soot,3);
   }
  }
  const z=side*(D+.104);
  for(let x=-A;x<A-.001;x+=2.74){
   const t=Math.min(A,x+2.74);
   quad(P(x,Y(x,z)-.19,z),P(t,Y(t,z)-.2,z),P(t,B+.11,z),P(x,B+.11,z),shade(c.stone,.88+.153*R()),2,t-x,1.02);
  }
 }
 const bays=clip(Math.round(p.d/(p.t===0?5.29:p.t===2?4.73:4.41)),4,9),delta=p.d/bays;
 // Far wall, ceiling slab, and threshold floor are physically behind the
 // open arcade; the closest cladding is not another full boxed façade.
 box(P(-near*head*.691,B+.08,0),p.w-head*1.416,H-.088,p.d-.711,c.soot,3,yaw);
 const Q0=(t,y,r)=>point(near,t,y,r);
 const Q=Q0;
 // Projecting east-facing shop wings read in silhouette from the bike, not
 // just in an orthographic facade inspection. Front stoops remain clear.
 const Street=(t,y,r)=>F(1,t,y,r);
 if(p.t!==3)shopfront(K,Q0,D*.54,delta*1.68,3.44,seed,low);
 if(p.t===1||p.t===2||p.s===48){
  gallery(K,Street,-p.side*A*.33,A*.412,H+.34,Math.min(3,p.f),R,low);
 }else if(p.t===0)shopfront(K,Street,-p.side*A*.36,A*.79,3.33,seed+14,low);
 ivy(K,Q0,D*.79,H+2.94,-.25,3.66,R,low);
 if(!low)ivy(K,Street,p.side*A*.31,H+p.f*3.10,-.36,5.36,R,low);
 if(p.t===1){
  const q=(x,y,z)=>Q0(x,y,z-.07);
  tornFloor(K,q,-D*.63,-D*.16,H+.31,1.52,R,low);
 }
 yield;
 quad(Q(-D,.096,-.498),Q(D,.096,-.498),Q(D,.094,head+.42),Q(-D,.092,head+.42),c.stone,9,p.d,head+.91);
 for(let j=0;j<bays;j++){
  const t=-D+(j+.50)*delta,lo=t-delta*.5,hi=t+delta*.5,xw=delta*.34,door=Math.abs(t-p.door*p.d)<delta*.51;
  if(p.t===0){
   const bot=2.37,archX=xw*.993,R0=.811,N=low?7:11;
   for(const f of [-1,1]){
    const a=Math.min(t+f*archX,t+f*delta*.5),b=Math.max(t+f*archX,t+f*delta*.5);
    quad(Q(a,.04,0),Q(b,.04,0),Q(b,H,0),Q(a,H,0),shade(c.brick,.94+.09*R()),16,b-a,H);
   }
   for(let k=0;k<N;k++){
    const v=k*Math.PI/N,z=(k+1)*Math.PI/N,tx=t+archX*Math.cos(v),sx=t+archX*Math.cos(z),ty=bot+R0*Math.sin(v),sy=bot+R0*Math.sin(z);
    quad(Q(tx,ty,-.063),Q(sx,sy,-.063),Q(sx,sy+.19,-.063),Q(tx,ty+.189,-.063),shade(c.stone,.889+.201*R()),3,.51,.215);
    quad(Q(tx,ty+.189,.006),Q(sx,sy+.19,.005),Q(sx,H,.005),Q(tx,H,.005),mat,16,.57,H-ty);
    quad(Q(tx,ty,-.061),Q(sx,sy,-.06),Q(sx,sy,head+.436),Q(tx,ty,head+.436),c.soot,3,.51,head+.49);
   }
   for(const f of [-1,1])beam(Q(t+f*archX,.057,-.051),Q(t+f*archX,bot-.013,-.049),.115,c.stone,3);
   opening(K,(t,y,r)=>Q(t,y,head+r*.51),t-xw*.741,t+xw*.733,.335,2.43,.381,door?2:0,c.soot,low);
  }else{
   const h=door?2.79:2.38,Y=door?.092:.593;
   quad(Q(lo,.06,0),Q(t-xw,.06,0),Q(t-xw,H,0),Q(lo,H,0),mat,kind,xw,H);
   quad(Q(t+xw,.06,0),Q(hi,.06,0),Q(hi,H,0),Q(t+xw,H,0),mat,kind,xw,H);
   if(Y>.13)quad(Q(t-xw,.057,0),Q(t+xw,.057,0),Q(t+xw,Y,0),Q(t-xw,Y,0),mat,kind,xw*2,Y);
   quad(Q(t-xw,h,0),Q(t+xw,h,0),Q(t+xw,H,0),Q(t-xw,H,0),mat,kind,xw*2,H-h);
   opening(K,Q,t-xw,t+xw,Y,h,head,door||j%3===2?2:0,c.stone,low);
  }
  if(door){
   for(let k=0;k<3;k++){
    const r0=-.39-.301*k,r1=r0-.37,yy=.063-.106*k;
    quad(Q(t-xw,yy,r0),Q(t+xw,yy,r0),Q(t+xw,yy,r1),Q(t-xw,yy,r1),c.stone,3,xw*2,.38);
    quad(Q(t-xw,yy,r1),Q(t+xw,yy,r1),Q(t+xw,yy-.102,r1),Q(t-xw,yy-.099,r1),c.stone,3,xw*2,.102);
   }
   if(p.t!==0)quad(Q(t-xw-.17,2.93,-.028),Q(t+xw+.17,2.93,-.028),Q(t+xw+.203,2.63,-1.27),Q(t-xw-.201,2.63,-1.27),p.t===1?c.green:c.oxide,7,xw*2+.41,1.38);
   beam(Q(t-.263,2.95,.11),Q(t+.316,2.95,.11),.067,c.star,8);
  }
  if(p.s<207&&((j===1&&p.t!==2)||door)){
   // Asymmetric surviving rain hood, shadow return, rolled gutter and
   // rusty triangular supports create a footprint, not a painted awning.
   const span=xw*(door?1.09:.89),q0=t-span,q1=t+span,rim=-1.54+(p.t===1?.165:0),
     roofY=2.89+(p.t===0?.27:0),stoneF=p.side===1?0x647683:0x8d735e;
   const parts=low?4:9;
   for(let strip=0;strip<parts;strip++){
    const a=lerp(q0,q1,strip/parts),b=lerp(q0,q1,(strip+1)/parts);
    const broke=(strip===parts-1&&p.t===1)?.194:0;
    quad(Q(a,roofY+.15,-.036),Q(b,roofY+.15,-.036),Q(b,roofY-.32,rim+broke),Q(a,roofY-.32,rim+broke),
      strip%3===0?shade(stoneF,.815):stoneF,7,b-a,-rim);
    if(!low)beam(Q(a,roofY+.158,-.031),Q(a,roofY-.31,rim+broke),.019,c.iron,4);
   }
   beam(Q(q0-.056,roofY-.33,rim),Q(q1+.07,roofY-.334,rim),.055,c.oxide,4);
   for(const z of [q0+.19,q1-.14]){
    beam(Q(z,roofY-.284,rim+.131),Q(z,roofY-.96,-.112),.048,c.iron,4);
    beam(Q(z,roofY-.99,-.086),Q(z,roofY+.092,-.073),.039,c.iron,4);
   }
   // Deeper loading step with joints, threshold plate, old pot and cables.
   const slabY=-.052;
   quad(Q(q0,slabY,-1.27),Q(q1,slabY,-1.27),Q(q1,slabY+.02,-.877),Q(q0,slabY+.02,-.877),c.stone,3,q1-q0,.41);
   beam(Q(q0,slabY+.021,-1.28),Q(q1,slabY+.022,-1.28),.052,c.stone,3);
   if(!low){
    beam(Q(q1+.117,roofY-.338,-.088),Q(q1+.119,1.022,-.09),.035,c.soot,4);
    quad(Q(q1+.058,1.026,-.125),Q(q1+.242,1.026,-.125),Q(q1+.244,1.24,-.125),Q(q1+.061,1.241,-.125),c.oxide,8,.19,.214);
   }
  }
  if(j%3===1)yield;
 }
 for(const side of [-1,1]){
  const Qe=(t,y,r)=>F(side,t,y,r),m=A*.36,u0=-A*.707,u1=-A*.207,v0=A*.136,v1=A*.663;
  for(const [x,j] of [[-A,u0],[u1,v0],[v1,A]])quad(Qe(x,.072,0),Qe(j,.073,0),Qe(j,H,0),Qe(x,H,0),mat,kind,j-x,H);
  for(const [x,j] of [[u0,u1],[v0,v1]]){
   quad(Qe(x,.07,0),Qe(j,.072,0),Qe(j,.67,0),Qe(x,.67,0),mat,kind,j-x,.6);
   quad(Qe(x,2.52,0),Qe(j,2.52,0),Qe(j,H,0),Qe(x,H,0),mat,kind,j-x,H-2.52);
   opening(K,Qe,x,j,.671,2.519,.27,p.t===1?2:0,c.stone,low);
  }
 }
 for(let f=0;f<p.f;f++){
  const Y=H+f*3.10,h=3.10,major=p.t===2&&f>=2,minor=p.t===1&&f===p.f-1;
  const shrink=major?.823:minor?.924:1,recess=major?1.263:minor?.958:0;
  const Q=(t,y,r=0)=>Q0(t*shrink+(major?-D*.023:0),y,r+recess);
  box(P(-near*(.22+.51*recess),B+Y+.026,major?-D*.023:0),p.w-.62-recess*.9,h-.021,p.d*shrink-.68,shade(mat,.914+.127*R()),kind,yaw);
  if(recess>0&&(f===2||minor)){
   quad(Q0(-D,Y-.115,-.287),Q0(D,Y-.115,-.287),Q(D,Y-.104,.023),Q(-D,Y-.104,.019),c.stone,3,p.d,recess+.44);
   for(const q0 of [-D*.911,D*.899])beam(Q0(q0,Y-.04,-.178),Q(q0,Y-.041,.039),.087,c.stone,3);
  }
  quad(Q(-D,Y,-.12),Q(D,Y,-.12),Q(D,Y+.42,-.12),Q(-D,Y+.42,-.12),c.stone,3,p.d,.42);
  for(let j=0;j<bays;j++){
   const lo=-D+j*delta,t=lo+delta*.5,U=delta*(p.t===2?.345:.302),w0=t-U,w1=t+U;
   // Upper columns and lintels project ahead of the rear window plane.
   quad(Q(lo,Y+.422,0),Q(w0,Y+.422,0),Q(w0,Y+2.58,0),Q(lo,Y+2.58,0),shade(mat,.89+.19*R()),kind,w0-lo,2.16);
   quad(Q(w1,Y+.423,0),Q(lo+delta,Y+.423,0),Q(lo+delta,Y+2.58,0),Q(w1,Y+2.58,0),shade(mat,.91+.137*R()),kind,lo+delta-w1,2.16);
   quad(Q(w0,Y+2.58,-.002),Q(w1,Y+2.58,-.002),Q(w1,Y+h,-.002),Q(w0,Y+h,-.002),mat,kind,U*2,h-2.58);
   const closed=(j+f+p.t)%7===1;
   opening(K,Q,w0,w1,Y+.42,Y+2.581,.242,closed?2:0,c.stone,low);
   if((j+f*2+p.t)%4===0){
    const u0=t-delta*.417,u1=t+delta*.417,z=-.894;
    quad(Q(u0,Y+.236,-.07),Q(u1,Y+.236,-.07),Q(u1,Y+.236,z),Q(u0,Y+.236,z),c.stone,3,u1-u0,.83);
    beam(Q(u0,Y+1.127,z),Q(u1,Y+1.127,z),.036,c.iron,4);
    for(let i=0;i<(low?3:5);i++){const t=lerp(u0,u1,i/(low?2:4));beam(Q(t,Y+.242,z),Q(t,Y+1.124,z),.023,c.iron,4);}
   }
  }
  for(const sg of [-1,1]){
   const d0=A*(f%2?.37:.291),J=(t,y,z)=>F(sg,t*(major?.96:1),y,z+D*(1-shrink)),x=-d0-.89,l=-d0+.89,r=d0-.89,j=d0+.89;
   for(const [u,v] of [[-A,x],[l,r],[j,A]])quad(J(u,Y,0),J(v,Y,0),J(v,Y+h,0),J(u,Y+h,0),mat,kind,v-u,h);
   for(const [u,v] of [[x,l],[r,j]]){
    quad(J(u,Y,0),J(v,Y,0),J(v,Y+.621,0),J(u,Y+.621,0),mat,kind,v-u,.621);
    quad(J(u,Y+2.32,0),J(v,Y+2.32,0),J(v,Y+h,0),J(u,Y+h,0),mat,kind,v-u,h-2.32);
    opening(K,J,u,v,Y+.621,Y+2.32,.197,f%4===2&&sg>0?2:0,c.stone,low);
   }
  }
  yield;
 }
 const top=H+p.f*3.10,z0=p.t===1?D*.887:D*.89,cut=p.t===2&&p.f>2?1.27:p.t===1?.96:0;
 box(P(-near*.52*cut,B+top-.031,p.t===2&&p.f>2?-D*.028:0),p.w+.46-cut,.261,p.d*(p.t===2&&p.f>2?.826:1)+.57,c.stone,3,yaw);
 if(p.t===3){
  // Two attached railway workshop sheds meet at a real common gutter.
  // Their tall north-light ventilators break the less useful box skyline.
  for(const f of [-1,1]){
   const x0=f<0?-A-.65:.04,x1=f<0?-.07:A+.58,x=(x0+x1)*.5,y=B+top+.20;
   for(const h of [-1,1]){
    const u=h<0?x0:x1;
    quad(P(x,y+1.799,-z0),P(u,y,-z0-.17),P(u,y,z0+.24),P(x,y+1.803,z0),c.roof,7,Math.abs(u-x),z0*2);
    tri(P(x0,y,h*z0),P(x1,y,h*z0),P(x,y+1.799,h*z0),mat,7,x1-x0,1.80);
   }
   beam(P(x,y+1.799,-z0),P(x,y+1.8,z0),.089,c.iron,4);
  }
  beam(P(.002,B+top+.187,-z0),P(.002,B+top+.182,z0),.101,c.iron,4);
 }else if(p.t===1){
  for(const side of [-1,1]){
   const Qx=side*(A+.43),C=shade(c.roof,.92+.15*R());
   quad(P(0,B+top+2.314,-z0),P(Qx,B+top+.27,-z0-.18),P(Qx,B+top+.25,z0+.26),P(0,B+top+2.314,z0),C,7,p.w*.59,z0*2);
   tri(P(-A,B+top+.227,side*z0),P(A,B+top+.227,side*z0),P(0,B+top+2.314,side*z0),mat,16,p.w,2.1);
  }
 }else{
  const d=p.d*.85,w=p.w*.67;
  box(P(-near*1.13,B+top+.219,-D*.115),w,.83,d,c.slate,3,yaw);
  for(const x of [-w*.48,w*.48])beam(P(x,B+top+1.125,-d*.57),P(x,B+top+1.125,d*.51),.112,c.stone,3);
  if(p.t===2){
   box(P(-near*(A*.334),B+top+.599,-D*.31),p.w*.43,1.51,p.d*.32,c.brick,16,yaw);
   box(P(-near*(A*.334),B+top+2.033,-D*.31),p.w*.48,.237,p.d*.35,c.stone,3,yaw);
  }
 }
 // Side landings are joined to the actual sidewalk; narrow dark ground
 // gradation behind each colonnade provides depth when rounding the curb.
 if(p.t===2&&p.s<150){
  const X=near*(A-.11),Z=D*.758,dx=1.541,dz=2.17;
  const shell=(j,y)=>{
   const a=j*Math.PI*.25;
   const x=X+dx*Math.cos(a)*(y>H?.98:1.0),z=Z+dz*Math.sin(a);
   return P(x,B+y,z);
  };
  for(let j=0;j<8;j++){
   const top=H+p.f*3.10-1.283,base0=.45;
   quad(shell(j,base0),shell(j+1,base0),shell(j+1,top),shell(j,top),shade(c.pale,.88+.095*R()),2,1.78,top-base0);
   for(let y=H+.28;y<top-.6;y+=3.10)beam(shell(j,y),shell(j+1,y+.01),.107,c.stone,3);
   tri(shell(j,top),shell(j+1,top),P(X+.098,B+top+.894,Z-.034),c.slate,7,1.82,1.41);
  }
 }
 // In the rail quarter, projecting loader eaves physically break the
 // outer plaster plane. Former protective green paint is still preserved
 // beneath the drip, and coarse bottom boards are lighter where exposed.
 if(p.t===3){
  const A0=p.d*(p.s%3>1?-.12:-.058),B0=clip(p.d*.18,5.4,8.75),R0=2.19;
  const l=A0-B0,r=A0+B0;
  quad(Q(l,3.47,-.026),Q(r,3.48,-.026),Q(r,2.88,-R0),Q(l,2.91,-R0-.073),0x737b6c,7,r-l,R0);
  beam(Q(l,2.895,-R0-.073),Q(r,2.879,-R0),.065,0x60594b,4);
  for(const t of [l+.11,A0+r*.10,r-.18]){
   const p0=Q(t,.02,-R0+.127),u0=-p0[2],x=p0[0]-road(u0).x;
   const root=ground(u0,x,-.169);
   box(root,.366,.423,.397,0x8d806b,3,yaw);
   beam(ground(u0,x,.21),Q(t,2.83,-R0+.127),.063,0x625e4e,4);
   beam(Q(t,2.053,-R0+.132),Q(t,3.34,-.41),.046,0x6f6857,4);
  }
  for(let j=0;j<4;j++){
   const a=lerp(l+.4,r-.39,(j+.13)/4),b=lerp(l+.4,r-.39,(j+.88)/4),top=2.927+.054*R();
   quad(Q(a,top-.173,-.041),Q(b,top-.172,-.041),Q(b,top,-.042),Q(a,top,-.041),j===1?0x67766a:0x92886f,7,b-a,.174);
  }
 }
 const nearX=near*A,front=p.side*(widthAt(u)+p.e-.94),doorS=u-p.door*p.d;
 shadeGrid((v,t)=>ground(doorS-1.93+t*3.8,front+v*1.61,.078),.43,4,6);
 if(p.t===0)shadeGrid((v,t)=>ground(u+t*p.d*.435,p.side*(widthAt(u)+p.e-.75)+v*1.9,.127),.35,4,low?7:12);
 for(let k=0;k<6;k++){
  const a=widthAt(doorS)+3.21+(p.e-3.3)*k/6,b=widthAt(doorS)+3.21+(p.e-3.3)*(k+1)/6;
  const G=(d,x,h)=>ground(doorS+d,p.side*x,h);
  quad(G(-1.47,a,.128),G(-1.41,b,.143),G(1.46,b,.143),G(1.51,a,.127),c.stone,9,b-a,2.95);
 }
 yield;
}
function rearCluster(K,ground,road,u,p){
 if(p.f<3||p.s%4>2)return;
 const {box,beam,quad}=K,x=p.side*(p.e+p.w+15.8),b=ground(u+3.21,x,-.46),z0=b.z,Z=12.3,W=9.93;const q=(x,h,z)=>[b.x+x,b.y+h,z0+z];
 box(b,W,8.7,Z*1.72,0x9b8c78,16,0);
 box(q(0,8.572,0),W+.28,.247,Z*1.77,c.stone,3,0);
 box(q(-p.side*.81,8.73,-3.59),W*.634,5.163,Z*.88,0x908a78,3,0);
 for(const q0 of [-2.1,1.94])box(q(p.side*(-4.61),5.34,q0),.172,2.06,2.41,c.glass,10,0);
 box(q(0,13.846,-3.55),W*.72,.283,Z*.94,c.stone,3,0);
}
export function* buildCinematicCity({THREE:T,group,start,length,low,zone,road,ground,widthAt,batch}){
 if(!usesCinematicCity(start))return;
 const K=batch||kit(T,group,'city'),snap=terrainContact(group,ground).snap,W=u=>widthAt?.(u)??zone.halfWidth;
 yield* sidewalk(K,snap,W,start,length,low);
 const stop=tramShelter.at-start;
 if(stop>9&&stop<length-8)yield* entranceTramStop(K,road,snap,stop,low);
 for(const p of (start>=serviceBegin?servicePlans:plans)){
  const u=p.s-start;
  if(u<0||u>=length)continue;
  yield* makeBlock(K,snap,road,W,p,u,low);

  yield;
 }
 if(!batch)yield* K.finish();
}

// Light through the surveyed gap between the first two right-side blocks.
// The shaft stops outside the arcade cliff and never crosses the road.
export function cityFrontageLightPaths({s,low,road,artLighting,zone,emit}){
 if(typeof emit!=='function')return;
 const delta=tramShelter.at-s;
 if(delta>7&&delta<53&&(!low||delta>29)){
  const t=Math.max(0,Math.min(1,(delta-7)/11)), f=t*t*(3-2*t);
  const u=Math.max(0,Math.min(1,(53-delta)/13)), fade=f*u*u*(3-2*u);
  const from=tramSocket(road,tramShelter.at),to=road(tramShelter.at+14.75,-9.44,.89);
  if(emit({from,to,radius:[.185,3.15],color:[.968,.711,.431],density:.394*fade,aspect:.81})&&low)return;
 }
 const ordinary=s>70077&&s<70220;
 if(!ordinary&&(s<12||s>123))return;
 const w=zone.halfWidth,key=artLighting?.keyDir;
 const from=ordinary?road(70169.43,w+12.13,7.82):road(117.84,w+9.16,8.84);
 const d=low?15.97:18.13;
 const to=from.clone();
 if(key?.isVector3)to.addScaledVector(key,-d);
 else if(Array.isArray(key))to.set(from.x-key[0]*d,from.y-key[1]*d,from.z-key[2]*d);
 else to.addScaledVector(from.clone().set(.147,.191,-.969).normalize(),-d);
 const stop=road(ordinary?70154:98,w+4.6,.3);
 if(to.y<stop.y+2.15||to.x<stop.x)return;
 emit({from,to,radius:low?[.713,1.73]:[.85,1.97],color:[.991,.796,.563],density:.164});
}
