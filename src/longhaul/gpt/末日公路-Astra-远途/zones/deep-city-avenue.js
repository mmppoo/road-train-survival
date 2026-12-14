import {random,hash} from '../world-route.js';
import {tornFloor} from './deep-city-blocks.js';

const patina=0x35645e,cornice=0xcbaf84,iron=0x424441,oxide=0x844325;
const tau=Math.PI*2;

// The old exchange clock looks up both streets. Chamfered piers, two
// stepped cornices, a copper skirt and an open belfry, not an image card.
function* clockHouse(K,ground,u,x,low){
 const {quad,tri,beam,box,arr,add}=K,base=arr(ground(u,x,-1.25));
 const p=(x,y,z)=>add(base,[x,y,z]);
 const rings=[[-4,-5],[4,-5],[5,-4],[5,4],[4,5],[-4,5],[-5,4],[-5,-4]];
 const R=(i,y,r)=>p(rings[i%8][0]*r,y,rings[i%8][1]*r);
 const courses=[[0,1.16],[1.79,1.16],[2.14,1],[13.84,1],[14.27,1.13],[14.73,1.13],[15.11,.956],[22.94,.956],[23.48,1.1],[23.86,1.1],[25.87,.64]];
 for(let i=0;i<8;i++){
  for(let k=1;k<courses.length;k++){
   const [y0,a]=courses[k-1],[y1,b]=courses[k],m=k===3||k===7;
   quad(R(i,y0,a),R(i+1,y0,a),R(i+1,y1,b),R(i,y1,b),m?0xa55f42:k===10?patina:cornice,m?16:k===10?21:2,i%2?1.413:8,y1-y0);
  }
  beam(R(i,2.17,1.01),R(i,13.83,1.01),.21,cornice,3);
  const foot=R(i,25.87,.56);
  beam(foot,R(i,29.71,.56),.19,patina,21);
  quad(R(i,29.65,.72),R(i+1,29.65,.72),R(i+1,30.06,.72),R(i,30.06,.72),cornice,3,5,.41);
  for(const [y0,y1,r0,r1] of [[30.06,31.02,.72,.44],[31.02,34.66,.44,.137],[34.66,35.23,.137,.08]]){
   quad(R(i,y0,r0),R(i+1,y0,r0),R(i+1,y1,r1),R(i,y1,r1),patina,21,2,y1-y0);
   beam(R(i,y0,r0),R(i,y1,r1),.059,0x77907b,21);
  }
 }
 beam(p(0,35.23,0),p(0,37.56,0),.111,oxide,4);
 for(const dir of [0,Math.sign(x)]){
  const F=(t,y,d=0)=>dir?p(-dir*(4.85+d),y,t):p(t,y,4.85+d);
  for(const t of [-2.34,0,2.34]){
   quad(F(t-.73,3,.19),F(t+.73,3,.19),F(t+.73,12.62,.19),F(t-.73,12.62,.19),0x394148,19,1,1,0,t+13);
   for(const s of [-.76,.76])beam(F(t+s,2.92,.24),F(t+s,12.94,.24),.116,cornice,3);
   for(let j=0;j<4;j++)beam(F(t-.83,3.25+j*3.11,.24),F(t+.83,3.25+j*3.11,.24),.12,cornice,3);
  }
  const n=low?24:48,C=(a,r,z)=>F(Math.sin(a)*r,19.01+Math.cos(a)*r,z);
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=a+tau/n;
   quad(C(a,3.43,.02),C(b,3.43,.02),C(b,3.02,.38),C(a,3.02,.38),i%3?cornice:0xac895a,3,.41,.38);
   quad(C(a,3.03,.386),C(b,3.03,.386),C(b,2.72,.39),C(a,2.72,.39),iron,4,.41,.38);
   tri(F(0,19.01,.34),C(a,2.75,.34),C(b,2.75,.34),0xf2cb80,8);
  }
  for(let j=0;j<12;j++)beam(C(j*tau/12,2.62,.41),C(j*tau/12,2.16,.41),.107,iron,4);
  for(const [a,r] of [[.34,2.26],[4.43,1.83]])beam(C(a,-.31,.48),C(a,r,.48),.125,iron,4);
  yield;
 }
}

// Half-abandoned covered central tram hall. Separate riveted parallel ribs,
// variable gaps in the glazing and a hanging peak vent frame the public road.
// The lowest springing over asphalt is >8m even on a grade.
function* stationVault(K,road,ground,center,low){
 const {beam,quad,box}=K,n=low?12:22,spans=4;
 const P=(i,j,o=0)=>{
  const theta=Math.PI*i/n, s=center+(j-2)*9.21;
  return road(s,(9.02+o)*Math.cos(theta),8.14+(6.64+o)*Math.sin(theta));
 };
 for(let j=0;j<=spans;j++){
  const u=center+(j-2)*9.21;
  for(const side of [-1,1]){
   const x=side*9.02;
   const root=ground(u,x,-.27);
   box(root,1.54,1.63,1.65,0x8d725c,2);
   for(const d of [-.26,.26])beam(ground(u,x+d,1.29),road(u,x+d,8.24),.138,patina,21);
   beam(road(u,x,5.65),road(u,x*.71,12.6),.122,patina,21);
   box(road(u,x,7.63),1.23,.64,1.24,cornice,2);
  }
  for(let i=0;i<n;i++){
   beam(P(i,j),P(i+1,j),.161,patina,21);
   beam(P(i,j,.91),P(i+1,j,.91),.118,iron,4);
   beam(P(i,j),P(i+1,j,.91),.082,oxide,4);
   beam(P(i,j,.91),P(i+1,j),.056,patina,21);
   if(j<spans){
    beam(P(i,j,.94),P(i,j+1,.94),.094,iron,4);
    if((i+j*3)%7===0||Math.abs(i-n*.5)<2)continue;
    if(i<n*.28||i>n*.72||j%2===0)
     quad(P(i,j,.90),P(i+1,j,.90),P(i+1,j+1,.90),P(i,j+1,.90),(i+j)%3===0?0x68897c:0x35545a,21,1.37,9.2);
   }
  }
  for(const side of [-1,1]){
   const x=side*4.86;
   beam(road(u,x,13.4),road(u,x,10.54),.039,iron,4);
   box(road(u,x,10.51),1.32,.21,.43,iron,4);
   box(road(u,x,10.414),1.11,.113,.26,0xf7ad55,8);
  }
  yield;
 }
}

// A local broken span has a concrete haunch under the lightweight truss.
// Hooks and sheared lengths stay above and outside the playable envelope.
export function retrofitBridge(K,cb,broken,low){
 const {beam,quad}=K;
 for(const side of [-1,1]){
  const edge=broken?(side<0?3.08:4.19):.01;
  const point=(t,y,z)=>cb(side*t,y,z);
  for(const z of [-2.41,2.41]){
   for(let j=0;j<8;j++){
    const p=i=>edge+(9.02-edge)*i/8;
    const h=i=>-.31-.86*(i/8)**3;
    quad(point(p(j),0,z),point(p(j+1),0,z),point(p(j+1),h(j+1),z),point(p(j),h(j),z),0xa18768,3,p(j+1)-p(j),-h(j+1));
    beam(point(p(j),h(j),z),point(p(j+1),h(j+1),z),.099,oxide,4);
   }
   for(const t of [9.34,12,15,18.4]){
    beam(point(t,-.46,z),point(t+3,-.46,z),.28,0x827469,3);
    beam(point(t,-.39,z),point(t-1.05,0,z),.116,iron,4);
   }
  }
  if(broken){
   const Q=(t,y,z)=>point(edge+z,y,t);
   tornFloor(K,Q,-2.36,2.36,.013,.89,random(side+57),low);
  }
 }
}

// A single sagging catenary run referenced to surveyed pole stations.
function* line(K,road,ground,a,b,side,low,transverse=false){
 const {beam,box}=K,count=Math.max(2,Math.ceil((b-a)/32)),step=(b-a)/count;
 const mast=(j,x,h)=>road(a+j*step,side*x,h);
 for(let j=0;j<=count;j++){
  const top=7.19+.37*Math.sin(j*1.477);
  const pp=ground(a+j*step,side*7.45,-.19);
  box(pp,.491,.86,.53,0x8c8370,3);
  beam(pp,mast(j,7.45,top+.29),.114,iron,4);
  beam(mast(j,6.64,top),mast(j,8.52,top),.076,oxide,4);
  for(const x of [6.88,8.18]){
   beam(mast(j,x,top),mast(j,x,top+.19),.079,0x8c9483,3);
   if(j===0)continue;
   const n=low?5:9;
   const q=l=>{
    const t=l/n,m=j-1+t;
    return mast(m,x+.19*Math.sin(Math.PI*t),7.38+.37*((1-t)*Math.sin((j-1)*1.477)+t*Math.sin(j*1.477))-.76*4*t*(1-t));
   };
   for(let i=0;i<n;i++)beam(q(i),q(i+1),.028,iron,4);
  }
  if(transverse){
   const p=l=>mast(j,7.45-14.9*l/12,top-.07-.75*Math.sin(l*Math.PI/12));
   for(let i=0;i<12;i++)beam(p(i),p(i+1),.036,iron,4);
  }
  if(j%3===1)yield;
 }
}

export function* streets(K,{road,ground,widthAt,start,length,low,seed},mode){
 const R=random(hash(seed^39281)),{shadeGrid,shrub,tree}=K;
 const owned=s=>s>=start&&s<start+length;
 for(const [s,x] of [[102,-25.47],[482,29.07],[24806,41.4],[47272,36.1],[70058,-36.71],[92302,-36.3]]){
  if(owned(s))yield* clockHouse(K,ground,s-start,x,low);
 }
 for(const s of [24774,92261])if(owned(s)){
   yield* stationVault(K,road,ground,s-start,low);
   yield* stationMouth(K,road,ground,s-start-18.42,low,s>50000);
 }
 if(start===0){
  yield* flowerQuay(K,road,ground,start,low,seed,1,71.61,5);
  yield* flowerQuay(K,road,ground,start,low,seed,-1,139.36,3);
 }
 const garden=mode.key==='green',first=start<768,works=mode.key==='dock'||mode.key==='depot';
 const poles=first||works||garden||mode.key==='market'||mode.key==='ruin';
 if(poles&&length>130){
  const side=seed%2===0?-1:1,full=first||garden;
  const a=first?14:17+R()*42,b=length-(first?9:21+R()*71);
  yield* line(K,road,ground,a,b,side,low,full);
  if(full)yield* line(K,road,ground,a,b,-side,low);
 }
 // Broken bridge embankments: abutment segments and demolished sleepers
 // continue into the void between the old crossing and the edge of town.
 if(owned(39120))for(const side of [-1,1]){
  const u=39120-start;
  for(let j=0;j<7;j++){
   const x=side*(16.32+j*5.46),a=ground(u,x,-.54);
   K.box(a,5.31,5.65,4.5,0x8b7963,2);
   K.box(ground(u,x,5.09),5.51,.53,4.82,0xb69772,3);
   if(low&&j>3)continue;
   for(let i=0;i<5;i++){
    const s=u-3.44-R()*5.6,v=x+R()*3.17;
    const F=(y,z,h)=>ground(s+z,v+y,h);
    const top=F(.53,1.26,.34+R()*1.95);
    const lip=[F(-1.5,-.73,-.14),F(1.63,-1.41,-.16),F(1.81,1.13,-.2),F(-1.45,1.32,-.11)];
    for(let k=0;k<4;k++)K.tri(lip[k],lip[(k+1)%4],top,k%2?0x786249:0x938775,3,2.55,1.27);
    if(i%2===0)shrub(F(.61,-1.26,0),1.44,R,0x747338,5);
   }
  }
  yield;
 }
 // Discontinuous broken paving and rooted growth rather than even rows.
 const sites=first?[ [18,1],[31,-1],[67,1],[73,-1],[106,1],[123,-1],[162,-1],[188,1],[209,-1],[256,1],[303,-1],[352,1] ]:[];
 if(first)for(const [s,side] of sites){
  const x=side*(widthAt(s)+3.68),p=ground(s,x,.12);
  tree(p,5.9+R()*4.74,R,side>0?0x879539:0x76863b,low,.8);
  shadeGrid((u,v)=>ground(s+v*2.74,x+u*1.69,.166),.71,4,5);
  yield;
 }
 const n=low?12:first?35:garden?23:20;
 for(let i=0;i<n;i++){
  const s=(i+.05+R()*.9)*length/n,side=R()>.5?-1:1;
  const x=side*(widthAt(s)+1.19+R()*.62),h=mode.key==='feeder'?.038:.159;
  for(let j=0;j<(low?2:4);j++){
   const u=s+R()*2.5-.81;
   shrub(ground(u,x+.25*side*R(),h),.22+.69*R(),R,j%2?0xb19243:0x758236,low?3:5);
  }
  if(i%5===2)yield;
 }
}


// Wind-shaped planes: rounded clumps in actual volume, then small outlying
// sprays that leave air between adjacent crowns at the skyline. Keep the
// section's old random stream intact for all subsequent historical props.
export function planeTrees(K,road,widthAt){
 const {beam,add,arr,tri}=K;
 K.tree=(point,H,r,color,low,spread=1)=>{
  const origin=arr(point),seed=Math.floor(r()*4294967295),R=random(seed);
  // Ease road-facing lower branches back toward the planting strip,
  // leaving the rider and top of a vehicle clear even on the inside bend.
  const chain=-origin[2], axis=road(chain), flip=Math.sign(origin[0]-axis.x);
  const slope=(road(chain+2).x-road(chain-2).x)*.25, edge=widthAt(chain)+.54;
  const safe=p=>{
   const dx=axis.x-(p[2]-origin[2])*slope;
   if(p[1]<axis.y+5.4&&flip*(p[0]-dx)<edge)p[0]=dx+flip*edge;
   return p;
  };
  const n=low?5:7;
  for(let i=0;i<n;i++){
   const used=2+(i%5!==1?1+(low?6:10)*3:0)+(low?0:18);
   for(let j=0;j<used;j++)r();
  }
  const at=(a,b,c)=>add(origin,[a*H,b*H,c*H]);
  const trunk=at(.069*R()-.04,.373,.03),high=at(.082*R()-.04,.796,.044);
  beam(at(.008,-.052,0),trunk,.025*H,0x574432,6);
  beam(trunk,high,.013*H,0x554735,6);
  const ink=[0x53633a,0x667345,0x394933,0x777539,0x475c39,0x686537];
  // Each terminal spray is a pair of intersecting cupped rosettes. The
  // vertex radius drives a ragged sunlit edge rather than a closed cone.
  const puff=(p,r,c)=>{
   const J=low?7:9,turn=R()*tau;
   for(let l=0;l<2;l++){
    const axis=turn+l*1.61,ca=Math.cos(axis),sa=Math.sin(axis);
    const C=safe(add(p,[ca*r*.16,r*R()*.26,sa*r*.16])),ring=[];
    for(let i=0;i<J;i++){
     const t=tau*i/J,w=r*(.84+.39*R()),x=w*Math.cos(t),y=w*Math.sin(t),z=-r*(.19+.42*R());
     ring.push(safe(add(C,[ca*x-sa*z,y*.82+.11*z,sa*x+ca*z])));
    }
    for(let i=0;i<J;i++)tri(C,ring[i],ring[(i+1)%J],l?c:ink[(i+4)%6],23,1,1,turn+l);
   }
  };
  for(let i=0;i<n;i++){
   const a=i*2.399+seed%12,w=(.171+R()*.136)*spread,x=Math.cos(a)*w,z=Math.sin(a)*w;
   const h=.54+.357*i/n+R()*.071;
   const knee=safe(at(x*.54,h-.138,z*.53)),tip=safe(at(x,h,z));
   beam(trunk,knee,H*.013,0x655035,6);beam(knee,tip,H*.008,0x725c42,6);
   puff(tip,H*spread*(.135+R()*.098),ink[i%6]);
   if(!low){
    const fork=safe(at(x*.63+.075*Math.sin(a),h+.099,z*.71-.097*Math.cos(a)));
    beam(knee,fork,H*.004,0x594837,6);
    puff(fork,H*.152*spread,ink[(i+2)%6]);
    if(i%2===0)puff(at(x*1.08,h-.058,z*1.03),H*.109*spread,ink[(i+4)%6]);
   }
  }
  puff(high,H*.201*spread,ink[1]);
 };
}

// The station's street facade follows the spring line of its own glazing.
// Return surfaces make the three archivolts read even when travelling under
// the eaves. A cast-iron oculus is suspended from the innermost lining.
function* stationMouth(K,road,ground,s,low,isWest){
 const {box,beam,quad,tri,shadeGrid}=K;
 const rose=isWest?0xa46845:0x865d45;
 const n=low?22:40;
 const p=(x,y,z)=>road(s-z,x,y);
 const arc=(a,d,z)=>p(Math.cos(a*Math.PI/n)*(8.63+d),8.14+Math.sin(a*Math.PI/n)*(6.37+d),z);
 for(let j=0;j<n;j++){
  for(const [d,r,z,h] of [[0,.41,1.61,2.29],[.4,1.49,1.35,1.97],[1.48,1.91,1.63,2.33]]){
   const c=d===.4?(j%4?rose:0xac7852):j%3===1?0xbf9a79:0xe5cba4;
   quad(arc(j,d,h),arc(j+1,d,h),arc(j+1,r,h),arc(j,r,h),c,d===.4?16:3,.81,r-d);
   quad(arc(j,d,h),arc(j+1,d,h),arc(j+1,d,-.82),arc(j,d,-.82),d===.4?rose:0x987d64,3,.81,h+.82);
   quad(arc(j,r,h),arc(j+1,r,h),arc(j+1,r,z-.97),arc(j,r,z-.97),c,3,.81,h-z+.97);
   quad(arc(j,r,z-.97),arc(j+1,r,z-.97),arc(j+1,d,z-.97),arc(j,d,z-.97),c,3,.81,r-d);
   if(!low&&d===.4)beam(arc(j,d,h+.03),arc(j,r,h+.03),.048,0xc79664,3);
  }
  if(j%9===0)yield;
 }
 const center=12.71;
 const ring=(a,r,z)=>p(r*Math.cos(a*tau/n),center+r*Math.sin(a*tau/n),z);
 for(let j=0;j<n;j++){
  tri(p(0,center,.89),ring(j,1.61,.89),ring(j+1,1.61,.89),0xe4b05e,8);
  quad(ring(j,1.52,1.19),ring(j+1,1.52,1.19),ring(j+1,1.84,1.19),ring(j,1.84,1.19),patina,21,.27,.34);
  quad(ring(j,1.84,1.19),ring(j+1,1.84,1.19),ring(j+1,1.84,.43),ring(j,1.84,.43),iron,4,.27,.76);
  if(j%2===0)beam(ring(j,.54,1.23),ring(j,1.54,1.23),.052,iron,4);
  beam(ring(j,.55,1.21),ring(j+1,.55,1.21),.092,patina,21);
 }
 beam(p(-8.77,9.1,.96),p(8.77,9.1,.96),.21,patina,21);
 for(const f of [-1,1]){
  const F=(x,y,z)=>p(x*f,y,z);
  for(const [w,d,h,y,c,k] of [[3.51,4.96,2.1,-.74,0x897464,3],[2.96,4.52,6.69,1.33,rose,16],[3.47,4.93,.36,7.83,cornice,3],[3.63,5.17,.31,8.18,0xe4c99d,3],[2.47,3.82,3.91,8.47,rose,16],[2.88,4.07,.43,12.34,cornice,3]]){
   box(F(10.33,y,.95),w,h,d,c,k);
  }
  for(let j=0;j<3;j++){
   const x=9.12+j*1.19;
   box(F(x,1.37,3.21),.34,6.42,.63,cornice,3);
   for(const y of [1.5,2.01,7.42])box(F(x,y,3.23),.56,.29,.87,0xe6c294,3);
  }
  const seed=F(10.33,15.12,.95);
  for(const z of [-1,1]){
   tri(F(8.94,12.74,.95+z*1.97),F(11.72,12.74,.95+z*1.97),seed,patina,21);
   tri(F(10.33+z*1.39,12.74,-1.02),F(10.33+z*1.39,12.74,2.92),seed,patina,21);
  }
  beam(seed,F(10.33,16.71,.95),.1,iron,4);
  for(let j=1;j<8;j++){
   const t=j/8;
   const top=8.14+6.27*Math.sqrt(1-t*t);
   beam(F(8.42*t,9.1,.92),F(8.42*t,top,.92),.077,patina,21);
  }
  beam(F(0,10.91,1.01),F(2.31,9.11,1.01),.122,patina,21);
  shadeGrid((u,v)=>ground(s+v*3.35-.95,f*(9.93+2.6*u),.178),.64,4,5);
  yield;
 }
}

// Staggered open-air flower stalls face the tram shelter. Curved striped
// tarpaulin, slatted crates and frames are modelled at street scale.
function* flowerQuay(K,road,ground,start,low,seed,side,from,count){
 const R=random(hash(seed^290817)),{beam,quad,box,shadeGrid,shrub}=K;
 for(let m=0;m<count;m++){
  const s=from-start+m*5.28;
  if(s<4||s>380)continue;
  const F=(x,y,z)=>road(s-z,side*(7.99+x),y);
  const stripe=m%2?0x426d63:0xae512c;
  for(const f of [-1,1])for(const end of [-1,1]){
   box(F(1.52+f*1.43,.13,end*2.13),.127,3.45+.34*f,.13,iron,4);
   beam(F(1.52+f*1.43,2.44,end*2.13),F(1.52+f*.51,3.89,end*2.13),.07,oxide,4);
   beam(F(.09,3.18,end*2.13),F(2.93,3.87,end*2.13),.124,iron,4);
  }
  for(let j=0;j<9;j++){
   const z=(j-4.5)*.528;
   const v=j%2?0xedcf9c:stripe;
   for(let i=0;i<4;i++){
    const G=(t,k)=>F(-.45+.98*t,2.98+.34*t+.25*Math.sin(t*Math.PI*.25),z+k*.528);
    quad(G(i,0),G(i,1),G(i+1,1),G(i+1,0),v,0,.53,1.03);
   }
   quad(F(-.45,2.978,z),F(-.45,2.978,z+.528),F(-.45,2.647,z+.528),F(-.45,2.647,z),v,0,.53,.33);
  }
  for(let j=0;j<3;j++){
   const z=(j-1)*1.37,H=.42+R()*.33;
   box(F(.62,.164,z),1.42,H,1.26,0x896044,4);
   for(let i=0;i<3;i++)box(F(-.092,.23+i*.178,z),.08,.116,1.27,0xc38b50,4);
   shrub(F(.72,H+.18,z),.91,R,0x60792b,low?5:9);
   if(!low)shrub(F(.56,H+.66,z),.34,R,j===0?0xffba55:0xe39558,6);
  }
  shadeGrid((x,z)=>F(1.39+1.96*x,.187,2.65*z),.72,4,6);
  yield;
 }
}
