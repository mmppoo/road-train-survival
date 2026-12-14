// All dimensions are metres. Facade coordinates: t along frontage, h above
// threshold, r into the building. Two genuinely open elevations meet at a
// corner; neither a solid with superimposed windows nor a skyline impostor.
import {hash,random} from '../world-route.js';
const lime=0xc4ac89,shadow=0x443f39,iron=0x434d4b,bronze=0x795741,jade=0x457570;
const v=(a,b,t)=>a+(b-a)*t;

export function ivy(K,Q,t,y,r,span,R,low){
 const {beam,tri}=K;
 for(let j=0;j<(low?3:6);j++){
  const left=t+span*(R()-.5),drop=.54+R()*2.91,n=low?5:9;
  let a=Q(left,y,r);
  const col=[0x6a772e,0x969137,0x8d9336,0x526632,0x708334][Math.floor(5*R())];
  for(let i=1;i<=n;i++){
   const x=left+.182*Math.sin(i*.84+j),h=y-drop*i/n,b=Q(x,h,r-.04);
   const size=(.17+.21*R())*(1.07-.46*i/n),dir=(i%2?1:-1);
   if(i<=2)beam(a,b,.023,0x585026,6);
   const p=Q(x+size*dir,h-.073,r-.17),q=Q(x-size*dir*.87,h+.13,r-.037);
   tri(a,q,b,col,22);tri(a,p,b,i%2===0?0x748033:col,22);
   a=b;
  }
 }
}

// Sun-bleached canvas rolled over a steel frame. A pulled-out seam leaves
// a drooping return, exposed bar ends and alternating mineral pigment.
export function shopfront(K,Q,t,width,h,seed,low){
 const {quad,beam,tri}=K,R=random(seed),shade=[0xaa5136,0x307069,0xb0803e,0x486069][seed%4];
 const a=t-width*.5,b=t+width*.5,n=low?5:11,reach=1.53+R()*.83;
 const lip=i=>Q(v(a,b,i/n),h-.47-.088*Math.sin(i*Math.PI/n),-reach);
 for(let i=0;i<n;i++){
  const x=v(a,b,i/n),z=v(a,b,(i+1)/n),m=v(x,z,.53),ink=i%3===2?0xd4b282:shade;
  if(i===n-2&&seed%3===1){
   tri(Q(x,h,-.06),Q(z,h,-.06),Q(m,h-.98,-.72),shade,6);continue;
  }
  quad(Q(x,h,-.06),Q(z,h,-.06),lip(i+1),lip(i),ink,6,z-x,reach);
  const Y=h-.68-.13*R();
  quad(lip(i),lip(i+1),Q(z,Y,-reach-.043),Q(x,Y-.06*R(),-reach+.032),ink,6,z-x,.26);
 }
 beam(lip(0),lip(n),.055,iron,4);
 for(const s of [a+.13,b-.13]){
  beam(Q(s,h-.47,-reach+.06),Q(s,h-1.47,-.13),.048,iron,4);
  beam(Q(s,h-.47,-reach+.06),Q(s,h,-.09),.039,iron,4);
 }
}

// This is a torn floor, not an opaque texture. The projected lip has a
// non-convex contour, exposed soffit, alternating blades of hanging rebar.
export function tornFloor(K,Q,a,b,y,reach,R,low){
 const {quad,tri,beam}=K,n=low?5:10;
 const edge=Array.from({length:n+1},(_,i)=>[v(a,b,i/n),y-.11*R(),-(.28+.72*R())*reach]);
 const at=(i,h=0)=>Q(edge[i][0],edge[i][1]+h,edge[i][2]);
 for(let i=0;i<n;i++){
  const x=edge[i][0],z=edge[i+1][0];
  quad(Q(x,y,.02),Q(z,y,.02),at(i+1),at(i),0xb8a181,3,z-x,reach);
  quad(Q(x,y-.29,.02),Q(z,y-.29,.02),at(i+1,-.29),at(i,-.29),0x514a42,3,z-x,reach);
  quad(at(i),at(i+1),at(i+1,-.29),at(i,-.29),0x80715d,2,z-x,.29);
  if(i%3===1)tri(at(i,-.24),at(i+1,-.24),Q(x+.12,y-.69,edge[i][2]+.03),0x9d927f,3);
  if(i%2===0)beam(at(i,-.2),Q(x+.27,y-.45-R()*.89,edge[i][2]-.4),.032,bronze,4);
 }
}

// Facing a cross street: galleries with rusted strap iron, braced ends,
// nested horizontal rails, and a zig-zag stair flight inside the rails.
export function gallery(K,Q,t,a,y,levels,R,low){
 const {quad,beam}=K,l=t-a,b=t+a,depth=-1.38;
 for(let j=0;j<levels;j++){
  let Y=y+j*3.10;
  quad(Q(l,Y,.1),Q(b,Y,.1),Q(b,Y,depth),Q(l,Y,depth),0x564d40,4,2*a,-depth);
  for(const h of [0,.58,1.07])beam(Q(l,Y+h,depth),Q(b,Y+h,depth),h===0?.086:.047,iron,4);
  for(const u of [l,l+a,b]){
   beam(Q(u,Y,depth),Q(u,Y+1.06,depth),.049,bronze,4);
   if(u!==l+a){
    beam(Q(u,Y+1.06,depth),Q(u,Y+1.06,0),.052,iron,4);
    beam(Q(u,Y-.95,0),Q(u,Y,depth+.12),.079,iron,4);
   }
  }
  if(j===levels-1)continue;
  const start=j%2?l+.22:b-.22,end=j%2?b-.22:l+.22;
  for(const r of [-.31,-1.21]){
   beam(Q(start,Y,r),Q(end,Y+3.1,r),.091,bronze,4);
   beam(Q(start,Y+.96,r),Q(end,Y+4.06,r),.037,iron,4);
  }
  const count=low?8:15;
  for(let i=0;i<count;i++){
   const x=v(start,end,i/count),z=v(start,end,(i+1)/count),h=Y+3.1*i/count;
   quad(Q(x,h,-.25),Q(z,h,-.25),Q(z,h,-1.23),Q(x,h,-1.23),0x746a52,4,1,.29);
  }
 }
 if(!low)ivy(K,Q,t-.18,y+(levels-1)*3.10,depth-.05,1.86,R,low);
}

export function tenement(K,P,w,d,h,yaw,side,key,mode,low){
 const {quad,beam,box}=K,R=random(key),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const A=w*.5,D=d*.5,ruin=mode==='ruin',work=mode==='depot'||mode==='dock';
 const pale=[0xc9ad83,0xb6a589,0xd3c1a3,0x9c9581,0xba7f5b][key%5];
 const brick=[0xa45638,0x974328,0xad6846,0xb17a56][(key>>>4)%4];
 const place=(x,y,z)=>[P[0]+side*(x-A)*cs+(D-z)*sn,P[1]+y,P[2]+(D-z)*cs-side*(x-A)*sn];
 const count=Math.max(1,Math.min(low?3:4,Math.round(h/3.12)));
 const head=4.19,top=head+count*3.1,gap=ruin?3.71:.85;
 const apron=(x,y,z,W,H,D,c,k=3)=>box(place(x,y,z),W,H,D,c,k,yaw,0,key%79);
 apron(A,-.75,D,w+.23,1.161,d+.23,0x8d826d,2);
 // Interior and closed rear elevations, both behind the deep openings.
 apron(A+gap*.5,.32,D+gap*.5,w-gap,top-.35,d-gap,0x36312f,3);
 for(let face=0;face<2;face++){
  const Q=face?(x,y,r=0)=>place(x,y,r):(x,y,r=0)=>place(r,y,x);
  const width=face?w:d,bays=Math.max(3,Math.min(low?4:6,Math.round(width/(work?5.47:4.36))));
  const dx=width/bays,paint=work?brick:face?brick:pale,kind=work||face?16:20;
  const rect=(a,b,h,H,r,c,k=3)=>quad(Q(a,h,r),Q(b,h,r),Q(b,H,r),Q(a,H,r),c,k,b-a,H-h);
  const injury=ruin?1+key%(bays-2):-1;
  for(let j=0;j<=count;j++){
   let floor=j?head+3.10*(j-1):.36,hi=j?floor+3.1:head;
   const sill=j?floor+.669:floor+.075,lintel=j?hi-.582:hi-.90;
   const depth=j?.32:.74;
   rect(0,width,floor,floor+.21,-.066,lime);
   if(j)rect(0,width,floor+.207,sill,0,paint,kind);
   rect(0,width,lintel,hi,0,paint,kind);
   for(let i=0;i<bays;i++){
    const a=i*dx,b=a+dx,t=(a+b)*.5,H=lintel-sill;
    const f=j?(.241+.052*(key%3)):.344,l=t-dx*f,u=t+dx*f;
    if(i===injury&&j>0){
     // Empty rooms, descending pipes and a torn slab at the breach.
     const X=(x,y,r)=>Q(x,y,r+gap);
     tornFloor(K,X,a,b,sill-.04,gap+.97,R,low);
     beam(Q(a+.12,sill,.25),Q(a+.51,lintel,.45),.132,0x8d8174,3);
     beam(Q(b-.03,sill,.34),Q(a+.22,lintel,.44),.081,bronze,4);
     continue;
    }
    rect(a,l,sill,lintel,0,paint,kind);rect(u,b,sill,lintel,0,paint,kind);
    for(const x of [l,u])quad(Q(x,sill),Q(x,sill,depth),Q(x,lintel,depth),Q(x,lintel),shadow,3,depth,H);
    quad(Q(l,lintel),Q(u,lintel),Q(u,lintel,depth),Q(l,lintel,depth),shadow,3,u-l,depth);
    quad(Q(l,sill,-.12),Q(u,sill,-.12),Q(u,sill,depth),Q(l,sill,depth),lime,3,u-l,depth+.12);
    quad(Q(l,sill,depth),Q(u,sill,depth),Q(u,lintel,depth),Q(l,lintel,depth),iron,19,1,1,0,R()*94);
    if(j<2&&!low){
     rect(l-.15,u+.15,sill-.125,sill,-.121,lime);
     rect(t-.046,t+.046,sill,lintel,depth-.078,iron,4);
     rect(l,u,lintel-H*.33,lintel-H*.33+.078,depth-.079,iron,4);
    }
    if((i===1&&j===0)||(j<2&&R()<(ruin?.43:.105))){
     for(let k=0;k<3;k++){
      const Y=sill+.18+H*.25*k,tip=.7*(R()-.5);
      quad(Q(l-.08,Y,-.09),Q(u+.112,Y+tip,-.09),Q(u+.118,Y+tip+.24,-.07),Q(l-.1,Y+.23,-.075),k===1?0x765032:0x8d7655,6,u-l,.23);
     }
    }
   }
  }
  for(const t of [.176,width-.17]){
   beam(Q(t,.36,-.034),Q(t,top,-.034),.164,lime,3);
   if(t<1)beam(Q(t+.21,.38,-.13),Q(t+.21,top,-.13),.074,bronze,4);
  }
  if(!face){
   shopfront(K,Q,dx*.97,dx*1.72,3.71,key,low);
   if(!low||ruin)gallery(K,Q,width-dx*.86,dx*.735,head+.33,Math.min(3,count),R,low);
  }else if(ruin||R()>.38)ivy(K,Q,width*.51,top,-.29,4.1,R,low);
 }
 apron(A,top-.083,D,w+.51,.34,d+.54,0x997e62);
 const H=h+head-top;
 if(H>1.2){
  // Upper massing can be stepped back at a party line. At this distance
  // the window bays use the same material grammar rather than tiny frames.
  let z=d*.405,rise=ruin?.73:1;
  apron(A+w*.082,top+.21,D,w*.828,H*rise,z*2,pale,1);
  apron(A+w*.082,top+.21+H*rise,D,w*.84,.576,z*2+.45,lime);
  if(ruin){
   const n=low?2:4;
   for(let j=0;j<n;j++){
    const y=top+.78+H*rise+j*3.12;
    if(y>h+head+1.1)break;
    const X=(t,y,x)=>place(A+w*.17+x,y,D+t);
    tornFloor(K,X,-z*.76,z*.84,y,w*.43,R,low);
    beam(X(-z*.67,y,0),X(-z*.67,y+3.12,0),.203,0x82796b,3);
    beam(X(z*.69,y,0),X(z*.69,y+3.12,0),.203,0x82796b,3);
   }
  }else apron(A+w*.104,top+.746+H,D+.136*d,w*.51,2.78,d*.39,brick,16);
 }else{
  const step=work?3.9:2.24;
  apron(.63*w,top+.24,D*.81,w*.46,step,d*.42,brick,16);
  apron(.63*w,top+.24+step,D*.81,w*.47,.22,d*.445,0x806e55);
 }
}
