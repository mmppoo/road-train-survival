import {kit} from './city-mines-kit.js';
import {terrainContact} from './terrain-contact.js';
import {hash,random} from '../world-route.js';
const sites=[
 {s:58.45,side:-1,x:24.33,w:10.81,d:16.2,form:2,turn:.117},
 {s:126.87,side:1,x:24.71,w:15.9,d:26.47,form:0,turn:-.079},
 {s:178.23,side:-1,x:23.7,w:11.6,d:20.12,form:1,turn:.062},
 {s:351.59,side:1,x:25.53,w:14.48,d:24.61,form:1,turn:-.149},
 {s:486.17,side:-1,x:22.29,w:13.18,d:24.7,form:0,turn:.064},
 {s:579.61,side:1,x:21.14,w:10.4,d:19.3,form:2,turn:-.119},
 {s:718.4,side:-1,x:26.73,w:13.11,d:22.6,form:1,turn:.084},
];
const inspection={s:114.31,side:1,x:11.72,w:4.17,d:5.81,form:2,turn:-.03};
const sortingPost={s:24472.91,side:-1,x:12.83,w:4.41,d:7.23,form:2,turn:.069};
const cableWorks=[
 {s:24239.6,side:-1,x:23.12,w:10.9,d:19.41,form:2,turn:.087},
 {s:24309.75,side:1,x:25.67,w:14.61,d:27.1,form:1,turn:-.081},
 {s:24393.71,side:-1,x:22.37,w:12.47,d:22.63,form:3,turn:.061},
 {s:24491.2,side:1,x:27.66,w:16.07,d:25.22,form:3,turn:-.137},
 {s:24513.88,side:-1,x:23.44,w:12.4,d:21.22,form:1,turn:.094},
 {s:24607.55,side:-1,x:26.16,w:13.9,d:22.54,form:0,turn:.051},
 {s:24703.61,side:1,x:25.47,w:13.44,d:22.83,form:1,turn:-.083},
 {s:24792.98,side:-1,x:23.37,w:11.31,d:20.1,form:2,turn:.091},
 {s:24864.35,side:1,x:27.11,w:15.02,d:25.73,form:3,turn:-.092},
];
const chainageFolds=[[24280.74,-1,44.61],[24319.11,1,49.33],[24408.2,-1,52.2],[24490.71,1,47.2],
 [24577.5,1,42.82],[24631.76,-1,49.26],[24795.63,1,43.31],[24840.22,-1,42.05],[24921.24,1,39.1]];
export const usesCinematicMine=s=>s>=0&&s<768||s>=24192&&s<24960;
const folds=[[107.4,-1,37.5],[141.81,1,46.7],[185.17,-1,51.6],[364.18,1,46.2],[489.2,-1,44.35],[568.23,1,37.11],[697.4,1,27.42]];
const c={base:0x918576,slate:0x766e64,sand:0x9a8a74,dark:0x4a4d46,steel:0x72776e,oxide:0x9a7866,
 rust:0x855b48,glass:0x59706e,hot:0xc89e64,iron:0x585b55,cream:0xab9f87,roof:0x827c6b,wall:0x9a8d79};
const lerp=(a,b,t)=>a+(b-a)*t;
const scale=(n,q)=>[n>>16,n>>8&255,n&255].map(v=>Math.min(255,Math.round(v*q))).reduce((a,v)=>a*256+v,0);
const cap=(a,b,c)=>Math.max(a,Math.min(b,c));
export const cinematicMineStarts=Object.freeze([.025,.094,.325,.445]);
export function mineYardKeepClear({s,x,radius=0}){
 return (s>23860?cableWorks:sites).some(p=>p.side*x>5&&Math.abs(s-p.s)<p.d*.65+12+radius&&Math.abs(x-p.side*p.x)<p.w*.54+5.6+radius);
}
function frame(road,ground,u,p){
 const O=ground(u,p.side*p.x),a=road(u-1),b=road(u+1),yaw=Math.atan2(a.x-b.x,a.z-b.z)+p.turn,C=Math.cos(yaw),D=Math.sin(yaw),origin=-O.z-u;
 const P=(x,y,z)=>[O.x+x*C+z*D,O.y+y,O.z+z*C-x*D];
 const Y=(x,z)=>{const Q=P(x,0,z),S=-Q[2]-origin;return ground(S,Q[0]-road(S).x).y-O.y;};
 const nine=[-p.w*.5,0,p.w*.5].flatMap(x=>[-p.d*.5,0,p.d*.5].map(z=>Y(x,z)));
 nine.sort((a,b)=>a-b);return {P,Y,yaw,O,base:(p.s>24000?nine[5]:nine[8])+.24};
}
function* stockpile(K,ground,u,side,x,low,seed){
 // Low diagonal shales rooted in the working bench, not point-shaped
 // fragments sitting on top of it. Different beds break at the same fault.
 const {quad,tri,shadeGrid}=K,r=random(seed),Z=low?12:20;
 const x0=x-10.4,d=21.3+r()*7.9,L=[0,1.33,3.02,4.63,7.77,10.51,13.1,16.4],H=[-.48,.32,1.55,2.11,3.97,3.71,2.08,-.85];
 const P=(f,i)=>{const s=u+(f-.5)*d+Math.sin(f*6.1+i*.417)*1.02,m=x0+L[i]+Math.sin(f*7.4+i*.61)*.881;
  const w=Math.pow(Math.max(0,Math.sin(Math.PI*f)),.8);
  return ground(s,side*m,H[i]*w+(i===0?-.06:.25)*Math.sin(s*.111+i*.62)*w);
 };
 for(let j=0;j<Z;j++){
  const a=j/Z,b=(j+1)/Z;
  for(let k=0;k<L.length-1;k++){
   const C=[0x897960,0x927f67,0x987c60,0x82776a,0x958574,0x716b60,0x8c795e][k];
   quad(P(a,k),P(b,k),P(b,k+1),P(a,k+1),C,5,d/Z,L[k+1]-L[k],0,k*.53);
  }
  if(j%5===0)yield;
 }
 shadeGrid((a,b)=>ground(u+b*d*.522,side*(x0+.3+a*1.64),.052),.31,4,8);yield;
}
function* platforms(K,ground,road,p,u,low){
 const f=frame(road,ground,u,p),{P,Y,yaw,base}=f,{quad,tri,box,beam,shadeGrid}=K,A=p.w*.5,D=p.d*.5,S=p.side,F=base+.18;
 const form=p.form,H=form===0?8.71:form===1?7.16:form===3?6.94:4.03;
 const M=form===1?c.wall:form===2?c.sand:form===3?0x8d8980:c.oxide,near=-S,R=random(hash(Math.trunc(623.13*p.s)));
 const q=(t,y,r)=>P(near*(A-r),F+y,t);
 function bay(Q,t,y,width,height,recess,closed,panes=4){
  const L=t-width*.5,R=t+width*.5,x0=L+.105,x1=R-.112,Y=y+.106,Z=y+height-.089;
  const V=recess*.943;
  quad(Q(L,y,0),Q(L,y+height,0),Q(L,y+height,V),Q(L,y,V),scale(c.base,.701),3,V,height);
  quad(Q(R,y,V),Q(R,y+height,V),Q(R,y+height,0),Q(R,y,0),scale(c.base,.746),3,V,height);
  quad(Q(L,y+height,V),Q(L,y+height,0),Q(R,y+height,0),Q(R,y+height,V),c.dark,4,width,V);
  quad(Q(L,y,V),Q(R,y,V),Q(R,y,0),Q(L,y,0),c.base,3,width,V);
  for(const x of [x0,x1])beam(Q(x,Y,V-.045),Q(x,Z,V-.055),.057,c.iron,4);
  for(const h of [Y,Z])beam(Q(x0,h,V-.055),Q(x1,h,V-.056),.049,c.iron,4);
  if(closed){
   quad(Q(x0,Y,V),Q(x1,Y,V),Q(x1,Z,V),Q(x0,Z,V),c.steel,7,width,height);
   for(let i=1;i<(low?4:8);i++){
    const h=lerp(Y,Z,i/(low?4:8));beam(Q(x0,h,V-.018),Q(x1,h,V-.018),.017,c.iron,4);
   }
  }else{
   for(let i=0;i<panes;i++){
    const l=lerp(x0,x1,i/panes),r=lerp(x0,x1,(i+1)/panes),C=scale(c.glass,.86+.075*(i%4));
    quad(Q(l+.019,Y,V+.011),Q(r-.019,Y,V+.012),Q(r-.019,Z,V+.012),Q(l+.018,Z,V+.014),C,10,r-l,Z-Y);
    if(i)beam(Q(l,Y,V-.037),Q(l,Z,V-.035),.037,c.iron,4);
   }
   beam(Q(x0,lerp(Y,Z,.57),V-.033),Q(x1,lerp(Y,Z,.57),V-.036),.035,c.iron,4);
  }
  beam(Q(L-.04,y-.054,-.169),Q(R+.04,y-.054,-.171),.081,c.base,3);
 }
 for(const s of [-1,1]){
  const X=s*(A+.202),z=s*(D+.245);
  for(let j=-D-.202;j<D+.151;j+=2.43){
   const y=Math.min(j+2.43,D+.204);
   quad(P(X,Y(X,j)-.157,j),P(X,Y(X,y)-.161,y),P(X,F+.19,y),P(X,F+.19,j),scale(c.base,.90+.168*R()),3,y-j,.741);
  }
  for(let j=-A-.18;j<A+.14;j+=2.62){
   const X=Math.min(j+2.62,A+.195);
   quad(P(j,Y(j,z)-.156,z),P(X,Y(X,z)-.164,z),P(X,F+.191,z),P(j,F+.194,z),scale(c.base,.89+.181*R()),3,X-j,.75);
  }
 }
 box(P(near*-.38,F+.135,0),p.w-.91,H-.19,p.d-.72,scale(c.slate,.872),3,yaw);
 const n=form===0?6:form===1?5:4, d=p.d/n;
 const skin=(l,r,y,h)=>{
  const phase=Math.sin((l+r)*.173+p.s*.0347),paint=form===3&&h<4.42&&phase>.05?0x787c6c:form===1&&phase>.69?0x9f9280:M;
  const M0=scale(paint,.861+.171*R());
  quad(q(l,y,0),q(r,y,0),q(r,h,0),q(l,h,0),M0,7,r-l,h-y);
  if(h-y<1.03)return;
  if(form===3&&h-y>1.4){
   const t=y+.19+(.5+.5*phase)*.23;
   beam(q(l+.04,t,-.031),q(r-.021,t-.039,-.032),.048,0x6f6557,4);
  }
  const step=low?.69:.415;
  for(let t=l+.27;t<r-.18;t+=step)beam(q(t,y+.037,-.018),q(t,h-.038,-.019),.024,scale(M0,.742+.27*R()),4);
 };
 for(let i=0;i<n;i++){
  const t=-D+(i+.5)*d,L=t-d*.5,R=t+d*.5,w=d*.31;
  const open=i%3===1||form===2;
  const y=open?1.58:.19,h=open?3.31:3.89;
  skin(L,t-w,.14,H);skin(t+w,R,.14,H);if(form===2)skin(t-w,t+w,h,H);
  if(open)skin(t-w,t+w,.13,y);
  bay(q,t,y,w*2,h-y,.34,!open&&i%2===0,i%2?3:5);
  if(form!==2){
   const A1=form===0?5.48:4.75,B1=form===0?7.64:6.39,w0=w*.869;
   skin(t-w,t+w,h,A1);skin(t-w,t+w,B1,H);
   skin(t-w,t-w0,A1,B1);skin(t+w0,t+w,A1,B1);bay(q,t,A1,w0*2,B1-A1,.33,i%5===2,4);
   beam(q(L+.007,.19,-.091),q(L+.012,H+.071,-.091),.093,c.steel,4);
  }
  if(i%3===0){
   const Q=q(t,3.64,-.87);
   beam(q(t,3.37,-.01),Q,.066,c.iron,4);
   box(Q,.208,.134,.392,c.hot,8,yaw);
  }
  if(i%2===1)yield;
 }
 for(const ss of [-1,1]){
  const Q=(t,y,r)=>P(t,F+y,ss*(D-r)),w=A*.46;
  const w0=form===2?w*.84:w*1.21,y=.218,h=form===2?2.73:4.23;
  quad(Q(-A,y,0),Q(-w0,y,0),Q(-w0,H,0),Q(-A,H,0),M,7,A-w0,H);
  quad(Q(w0,y,0),Q(A,y,0),Q(A,H,0),Q(w0,H,0),M,7,A-w0,H);
  quad(Q(-w0,h,0),Q(w0,h,0),Q(w0,H,0),Q(-w0,H,0),M,7,w0*2,H-h);
  bay(Q,0,y,w0*2,h-y,.29,ss<0||form!==0,4);
 }
 for(const jj of [-1,1]){
  const Z=jj*(D+.25),y=F+H+.106;
  beam(P(-A-.22,y,Z),P(A+.22,y,Z),.128,c.iron,4);
 }
 // North light saws have glass on the actual short riser, not painted on
 // the solid roof. Lower workshops use continuous metal gables.
 const peak=form===0?2.48:form===1?1.79:1.5;
 if(form===0){
  for(let i=0;i<3;i++){
   const z=-D+i*p.d/3,zz=z+p.d/3,h=F+H+.243,y=h+peak;
   quad(P(-A-.42,h,z-.22),P(A+.42,h,z-.22),P(A+.42,y,zz-.199),P(-A-.42,y,zz-.199),c.roof,7,p.w+.84,zz-z);
   quad(P(-A-.266,h,zz+.036),P(A+.266,h,zz+.036),P(A+.266,y,zz-.197),P(-A-.266,y,zz-.197),c.glass,10,p.w+.53,peak);
   for(let j=0;j<=7;j++){
    const x=lerp(-A-.261,A+.262,j/7);
    beam(P(x,h,zz+.046),P(x,y+.075,zz-.222),.063,c.iron,4);
   }
   beam(P(-A-.34,y,zz-.194),P(A+.34,y,zz-.194),.093,c.steel,4);
  }
 }else for(const s of [-1,1]){
  quad(P(0,F+H+peak,-D-.34),P(s*(A+.57),F+H+.02,-D-.46),P(s*(A+.57),F+H+.02,D+.475),P(0,F+H+peak,D+.33),c.roof,7,A+.64,p.d+.76);
  tri(P(-A,F+H+.046,s*D),P(A,F+H+.046,s*D),P(0,F+H+peak,s*D),M,7,p.w,peak);
  beam(P(s*(A+.58),F+H-.018,-D-.51),P(s*(A+.58),F+H-.021,D+.48),.078,c.iron,4);
 }
 // A tiered steel loading dock branches from structural piers. Its lower
 // braces are buried in the real slope and its upper bridge is yard-only.
 const out=-S, dock=-(out)*.71,outX=out*(A+2.42),deck=F+(form===0?4.71:form===1?3.07:.79),d0=1.19*(-S);
 if(form!==2){
  for(const t of [-D*.67,D*.32,D*.702]){
   const g=Y(outX,t);
   box(P(outX,g-.26,t),1.28,.591,1.27,c.base,3,yaw);
   beam(P(outX,g+.32,t),P(outX,deck+.05,t),.181,c.iron,4);
   beam(P(outX,g+.42,t),P(out*(A+.16),deck-.31,t),.105,c.rust,4);
   beam(P(outX,deck-.28,t),P(out*(A+.114),deck-.275,t),.118,c.steel,4);
  }
  const L=-D*.73,R=D*.739;
  quad(P(out*(A+.03),deck,L),P(outX,deck,L),P(outX,deck,R),P(out*(A+.031),deck,R),c.iron,4,p.d*.739,2.39);
  for(const H of [.081,.921])beam(P(outX,deck+H,L),P(outX,deck+H,R),.041,c.steel,4);
  for(let i=0;i<=7;i++){
   const t=lerp(L,R,i/7);beam(P(outX,deck+.003,t),P(outX,deck+.941,t),.037,c.iron,4);
  }
 }
 if(form===0){
  // Mine roof collector: two rectangular riveted ventilation runs
  // leave the siding for the old quarry duct. Real return piers and
  // brackets join every branch to the façade; nothing balances in air.
  for(const [j,z] of [-D*.55,-D*.31].entries()){
   const x=near*(A+3.19+.65*j),root=Y(x,z),h=F+H+1.04+j*.44,mid=out*(A+.451);
   box(P(x,root-.29,z),.934,.68,1.194,c.base,3,yaw);
   beam(P(x,root+.309,z),P(x,h,z),j?.341:.451,j?.514:.55,j?c.iron:c.steel,4);
   beam(P(x,h,z),P(mid,h+.096,z),.486,.398,j?c.iron:c.steel,4);
   beam(P(mid,h+.091,z),P(out*(A-.423),h-.992,z),.472,.399,c.steel,4);
   for(let l=0;l<4;l++){
    const q=lerp(F+1.46,h-.231,l/3);
    box(P(x,q,z),.481,.114,.595,scale(c.iron,.88+.108*R()),4,yaw);
    beam(P(x,q+.034,z-.31),P(mid,q+.039,z-.283),.044,c.rust,4);
   }
   beam(P(x,F+2.14,z),P(mid,F+4.39,z),.078,c.iron,4);
  }
  // An angled line of access stairs turns off the bench and ends at the
  // platform beam, so the elevated catwalk has a clear visible purpose.
  const x=out*(A+2.335),z1=D*.641,z0=z1+5.998,landing=Y(x,z0)+.082;
  const q=(f,y,z)=>P(x+f,y,z),count=low?10:17;
  for(let l=0;l<count;l++){
   const t=l/count,t1=(l+1)/count,y=lerp(landing,deck,t1),a=lerp(z0,z1,t),b=lerp(z0,z1,t1);
   quad(q(-.646,y,a),q(.662,y,a),q(.658,y,b),q(-.646,y,b),l%3===2?c.oxide:c.iron,4,1.30,Math.abs(a-b));
   quad(q(-.647,y-.076,a),q(.661,y-.079,a),q(.661,y,a),q(-.647,y,a),c.steel,4,1.30,.078);
  }
  for(const k of [-1,1]){
   const x0=k*.683;
   beam(q(x0,landing+.154,z0),q(x0,deck-.17,z1),.067,c.iron,4);
   beam(q(x0,landing+.88,z0),q(x0,deck+.913,z1),.034,c.iron,4);
   for(let l=0;l<=3;l++){
    const t=l/3,z=lerp(z0,z1,t),y=lerp(landing,deck,t);
    beam(q(x0,y+.015,z),q(x0,y+.911,z),.027,c.steel,4);
   }
  }
  yield;
 }
 if(form===3){
  // A sharply sloped cable sorting bridge, but only over its own
  // feeder yard. Piers step across the exposed cut instead of clipping
  // with a hill, and the actual belt casing lines up with the chute.
  const z0=-D*.58,z1=-D*.39,L=S*(A-.02),E=S*(A+8.11),H0=F+H+.911,H1=F+3.01;
  for(const f of [-1,1]){
   const z=f*.991+z0;
   beam(P(L,H0,z),P(E,H1,z),.124,c.iron,4);
   beam(P(L,H0+.89,z),P(E,H1+.89,z),.085,c.steel,4);
   for(let j=0;j<7;j++){
    const t=j/7,m=(j+1)/7;
    beam(P(lerp(L,E,t),lerp(H0,H1,t),z),P(lerp(L,E,m),lerp(H0,H1,m)+.89,z),.071,c.rust,4);
   }
  }
  quad(P(L,H0+.56,z0-.94),P(E,H1+.60,z0-.94),P(E,H1+.60,z0+.94),P(L,H0+.56,z0+.94),c.roof,7,8.15,1.86);
  for(const d of [-1,1]){
   const z=z0+d*.823,v=Y(E,z);
   box(P(E,v-.234,z),1.262,.419,1.32,c.base,2,yaw);
   beam(P(E,v+.218,z),P(E,H1+.716,z),.119,c.steel,4);
   beam(P(E,v+.263,z),P(S*(A+5.1),H1+.81,z),.094,c.iron,4);
  }
  yield;
 }
 const d1=p.form===2?1.31:1.62;
 for(const z of [-D*.61,D*.61]){
  const x=S*(A+.91),y=Y(x,z);
  beam(P(x,y+.027,z),P(x,F+H+d1,z),.116,c.steel,4);
  beam(P(x,F+H+d1,z),P(S*(A-.924),F+H+d1,z),.112,c.iron,4);
 }
 for(const e of [-.11,.103])beam(P(S*(A+.91),F+H+d1+e,-D*.61),P(S*(A+.91),F+H+d1+e,D*.61),.089,c.steel,4);
 shadeGrid((v,t)=>ground(u+t*p.d*.52-1.2,p.side*(p.x-p.w*.47)+v*2.82,.061),.42,low?4:6,8);
 yield;
}
function* loadingLead(K,snap,u,p,widthAt,low){
 if(p.form===2)return;
 const {quad,beam,box}=K,S=p.side,x0=p.x-p.w*.5-4.81,R=low?12:17,r=widthAt(u);
 if(x0<r+2.9)return;
 const P=(s,x,h)=>snap(u+s,S*x,h);
 for(let i=0;i<R;i++){
  const a=-p.d*.98+p.d*1.75*i/R,b=-p.d*.98+p.d*1.75*(i+1)/R,x=x0+.29*Math.sin(i*.219);
  quad(P(a,x-1.64,.087),P(b,x-1.64,.086),P(b,x+1.64,.086),P(a,x+1.63,.087),0x7c7061,9,3.28,b-a);
  for(const k of [-1,1])beam(P(a,x+k*.687,.145),P(b,x+k*.687,.145),.041,c.iron,4);
  box(P((a+b)*.5,x,.104),1.96,.071,.176,c.slate,7);
  if(i%7===6)yield;
 }
}
function* inspectionAwning(K,road,ground,u,low,p=inspection){
 const F=frame(road,ground,u,p),{yaw,base}=F,{quad,beam,box,shadeGrid}=K,W=p.w*.5,D=p.d*.5,A=base+.13;
 const P=(x,y,z)=>F.P(p.side*x,y,z),Y=(x,z)=>F.Y(p.side*x,z);
 const lamp=P(-W-.551,A+3.46,D*.73);
 for(const z of [-D*.82,D*.89]){
  const x=-W-.48, g=Y(x,z);
  box(P(x,g-.28,z),.575,.527,.618,c.base,3,yaw);
  beam(P(x,g+.194,z),P(x,A+3.641,z),.134,c.iron,4);
  beam(P(x,A+2.731,z),P(x+.797,A+3.564,z),.063,c.rust,4);
 }
 const x1=W+.218,x0=-W-.733,z0=-D-.88,z1=D+.419;
 quad(P(x0,A+3.58,z0),P(x1,A+3.96,z0),P(x1,A+3.971,z1),P(x0,A+3.59,z1),c.roof,7,x1-x0,z1-z0);
 beam(P(x0,A+3.58,z0),P(x0,A+3.59,z1),.097,c.iron,4);
 beam(P(x1,A+3.95,z0),P(x1,A+3.96,z1),.089,c.steel,4);
 box(P(W*.732,A+.174,0),.584,2.893,5.119,c.iron,7,yaw);
 for(let i=0;i<5;i++){
  const z=lerp(z0+.24,z1-.31,i/4);
  beam(P(x0+.107,A+3.448,z),P(x1-.094,A+3.899,z),.054,c.steel,4);
 }
 for(const s of [-1,1]){
  const offset=s*.735,edge=s>0?D*.881:-D*.82,h=A+.261;
  quad(P(-W-.48,Y(-W-.48,edge)-.108,edge),P(W,Y(W,edge)-.093,edge),P(W,h,edge),P(-W-.481,h,edge),c.base,2,W*2+.49,.621);
  beam(P(W*.49,A+.266,edge),P(W*.49,A+3.80,edge),.077,c.iron,4);
 }
 quad(P(-W-.482,A+.26,-D*.849),P(W*.983,A+.261,-D*.849),P(W*.983,A+.261,D*.906),P(-W-.482,A+.26,D*.906),c.slate,9,W*2+.488,p.d*.877);
 box(P(-W-.515,A+3.43,D*.733),.392,.113,.657,c.hot,8,yaw);
 const at=(u,d,h)=>ground(u,p.side*d,h),x0P=p.x-p.w*.477;
 shadeGrid((s,t)=>at(u-t*3.5-.52,x0P+s*1.97,.051),.39,4,7);
 yield;
}
export function* buildCinematicMine({THREE:T,group,start,length,low,zone,road,ground,widthAt,batch}){
 if(!usesCinematicMine(start))return;
 const late=start>=24192,K=batch||kit(T,group,'mine'),snap=terrainContact(group,ground).snap;
 const target=late?sortingPost:inspection,entry=target.s-start;
 if(entry>=0&&entry<length)yield* inspectionAwning(K,road,snap,entry,low,target);
 for(const p of (late?cableWorks:sites)){
  const u=p.s-start;if(u<0||u>=length)continue;
  yield* platforms(K,snap,road,p,u,low);yield* loadingLead(K,snap,u,p,widthAt,low);
 }
 for(const [S,side,x] of (late?chainageFolds:folds)){
  const u=S-start;if(u<0||u>=length)continue;
  yield* stockpile(K,snap,u,side,x,low,hash(Math.round(719.4*S)));
 }
 if(!batch)yield* K.finish();
}

// A surviving service fixture is modeled on the right mill's side wall.
// Its small cone falls through dust toward the tracks, not into the road.
export function mineWorksLightPaths({s,road,ground,emit}){
 if(typeof emit!=='function')return;
 const p=s>24402&&s<24478?sortingPost:s>=49&&s<=121?inspection:null;if(!p)return;
 const F=frame(road,ground,p.s,p),A=p.w*.5,z=p.d*.365;
 const y=F.base+.13+3.417;
 const from=F.P(p.side*(-A-.652),y,z),to=F.P(p.side*(-A-2.46),y-1.59,z+9.08);
 emit({from,to,radius:[.268,1.37],color:[.978,.747,.479],density:.223});
}
