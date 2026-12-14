// Passenger lift on the lee flank: the head house and lower deck are pinned
// to the rendered triangles.  The source line and car hangers share the
// same parabolic sag, not a second hand-placed silhouette.
import {wind} from './waterside-kit.js';
const ice=0xc1d3dd,rail=0x718890,steel=0x415563,cedar=0xa47450,
      lamp=0xffc882,bronze=0xbe6547;
const banks=[
  [116,1,19.5,143,62,6.92],
  [43177,-1,23,155,52,7.10],[68321,-1,21,161,71,7.62],
  [103129,1,17.4,153,81,7.67]];
export function* passLift(ctx,b,snap){
 const {THREE:T,start,length,road,low,widthAt}=ctx;
 for(const [s,f,x,ext,dz,rise] of banks){
  if(s<start||s>=start+length)continue;
  const u=s-start,v=u+dz,origin=road(u,f*x,rise),end=snap(v,f*ext,14.1);
  // Only a physically open saddle can carry the lift. No lines through rock.
  if(snap(u,f*x).y>origin.y-4.24)continue;
  end.y=Math.max(end.y,origin.y+3.75);const entry=origin.clone();
  const point=(p,a=0,h=0,z=0)=>new T.Vector3(p.x+f*a,p.y+h,p.z-z);
  const A=(a=0,h=0,z=0)=>point(origin,a,h,z);
  const foot=(q,d=-.63)=>snap(-q.z,q.x-road(-q.z).x,d);
  const B=(x,h,z,w,a,d,c,k=0)=>b.box(A(x,h,z),w,a,d,c,null,k);
  const L=(x,h,z,X,H,Z,w,c)=>b.line(A(x,h,z),A(X,H,Z),w,c);
  const near=(p,h)=>p.clone().add(new T.Vector3(0,h,0));
  const wires=(t,z=0)=>{
   const p=entry.clone().lerp(end,t); p.z-=z;p.y-=5.85*t*(1-t);return p;
  };
  // Lift motor house: visible lower truss, walk-through opening, skylit
  // gable and individual window reveals on the side approaching traffic.
  const floor=-rise+.31,roof=-.13;
  for(const [x1,x2] of [[-3.65,3.65],[-2.94,2.94]])for(const z of [-3.56,3.56]){
   const a=A(x1,floor,z),p=foot(a),c=A(x2,floor,z),q=foot(c);
   for(const [top,foot0] of [[a,p],[c,q]]){
    b.line(foot0,top,.67,steel);b.box(foot0,1.45,1.62,1.41,0x6e7984);
   }
   if(x1<-3){
    b.line(a,c,.52,rail);b.line(a,q,.26,rail);b.line(c,p,.26,rail);
    b.line(near(a,-1.01),near(c,-1.01),.26,bronze);
   }
  }
  B(0,floor,0,8.5,.48,8.7,rail);
  B(0,floor+.31,0,8.65,.14,8.91,ice);
  for(const r of [-1,1]){
   const z=3.83*r;
   B(0,floor+1.26,z,7.71,1.69,.52,cedar);
   B(0,floor+2.19,z,7.79,.22,.68,rail);
   B(0,floor+3.29,z,7.59,1.93,.13,0xd59a5d,1);
   for(let j=-3;j<=3;j++){
    const t=j*1.044;
    B(t,floor+3.30,z+.21*r,.113,2.10,.212,steel);
    if(!low)B(t+.49,floor+3.59,z+.19*r,.78,.041,.105,rail);
   }
   for(const y of [floor+2.27,floor+3.07,floor+4.28])
    B(0,y,z+.22*r,7.83,.11,.24,steel);
   B(0,floor+4.48,z,8.01,.34,.4,bronze);
   for(const j of [-1,1]){
    const X=3.62*j;
    B(X,floor+2.43,z+.18*r,.33,4.64,.41,steel);
    L(X,floor+4.47,z,0,roof+.42,z,.33,cedar);
    L(X*.79,floor+4.47,z,0,roof+.3,z,.195,rail);
    L(X,floor+3.05,z+.23*r,X*.69,floor+4.51,z+.23*r,.178,bronze);
   }
   b.glow(A(0,floor+3.01,4.12*r),3.3,0xf7ab59,.55,.7);
   const w=4.9,angle=Math.atan2(roof+.76-(floor+4.31),4.5);
   b.box(A(r*2.23,(floor+4.31+roof+.76)*.5,0),w/Math.cos(angle),.254,9.17,steel,[0,0,-f*r*angle]);
   b.box(A(r*2.23,(floor+4.31+roof+.76)*.5+.19,0),w/Math.cos(angle),.202,9.4,ice,[0,0,-f*r*angle]);
   if(!low)for(const j of [-3,-1.5,0,1.5,3]){
    B(3.82*r,floor+2.37,j,.177,3.9,.17,rail);
    B(3.69*r,floor+2.41,j,.115,3.65,1.42,0x77523b);
   }
  }
  B(0,.64,0,.41,.42,9.67,bronze);
  for(const z of [-1.46,1.46]){
   const N=low?13:24;
   for(let i=0;i<N;i++)b.line(wires(i/N,z),wires((i+1)/N,z),.093,0x3b4e59,'rod');
  }
  for(const [j,t] of [.248,.588,.805].entries()){
   const p=wires(t,j===1?-1.46:1.46),P=(x,y,z)=>point(p,x,y,z);
   b.line(P(0,.09,0),P(0,-2.28,0),.19,steel);
   b.line(P(0,-.77,0),P(1.06,-2.16,0),.114,rail);
   b.box(P(0,-.07,0),1.53,.28,.41,steel);
   b.box(P(0,-2.24,0),3.79,.32,2.61,ice);
   b.box(P(0,-3.18,0),3.37,1.51,2.21,j===1?0x8faaae:0xffc982,null,j===1?0:1);
   b.box(P(0,-4.12,0),3.61,.68,2.35,bronze);
   b.box(P(0,-4.58,0),3.39,.18,2.06,steel);
   for(const r of [-1,1])for(const x of [-1.65,-.54,.54,1.65])
    b.box(P(x,-3.18,1.16*r),.097,1.72,.133,steel);
  }
  // A buried foundation at the far mountain face. Bracing is independent
  // of the near trestle, so the sightline stays open behind the cars.
  for(const r of [-1,1]){
   const Q=(x,h,z)=>point(end,x,h,z),boot=Q(1.49*r,-.28,1.86*r),toe=foot(boot,-1.2);
   if(toe.y<boot.y){b.line(boot,toe,.94,rail);b.line(Q(-1.49*r,-.28,-1.86*r),toe,.36,steel);}
  }
  b.box(end,5.4,.73,6.5,steel);b.box(near(end,.43),5.48,.19,6.63,ice);
  yield;
 }
}
// Two coupled carriages seated on the cross-valley maintenance trestle.
// The abutments carry vertical load; there is no support in the roadway.
export function railCoach(ctx,b){
 const {THREE:T,start,length,road,low}=ctx;
 for(const [s,f,h] of [[47492,-1,9.8],[80411,1,9.7],[19211,-1,12.6]]){
  if(s<start||s>=start+length)continue;
  const root=road(s-start);
  for(const [i,x0] of [22.3,38.9,55.5].entries()){
   const A=(x,y,z)=>new T.Vector3(root.x+f*(x0+x),root.y+h+y,root.z-z);
   const B=(x,y,z,w,H,d,c,k=0)=>b.box(A(x,y,z),w,H,d,c,null,k);
   B(0,1.15,0,15.74,.46,2.83,steel);B(0,1.57,0,15.6,.57,2.83,bronze);
   B(0,2.44,0,15.47,1.29,2.61,0xc8a06a,1);B(0,3.14,0,15.66,.28,2.76,cedar);
   B(0,3.36,0,15.89,.23,2.98,ice);
   for(const side of [-1,1]){
    for(let k=-6;k<=6;k++){
     const x=k*1.23;
     B(x,2.44,side*1.366,.111,1.53,.15,steel);
     if(wind(k+i*12,411)<.27)B(x+.37,2.36,side*1.344,.57,1,.07,0x51606b);
    }
    B(side*7.7,2.32,0,.18,1.84,2.73,0x744237);
    for(const z of [-1,1])b.rod(A(side*5.17,.64,z),.74,.27,.74,0x2e3541,[Math.PI*.5,0,0]);
    B(side*5.17,.90,0,2.31,.42,2.46,steel);
    if(!low){B(side*3.01,3.64,0,2.87,.49,1.26,rail);B(side*3.01,3.86,0,2.06,.14,1.33,ice);}
   }
   if(i>0)B(-8.32,1.17,0,1.37,.42,.74,steel);
  }
 }
}
