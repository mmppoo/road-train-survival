import {wind,markers} from './waterside-kit.js';
import {terrainContact} from './terrain-contact.js';
import {fieldStock} from './highland-field-material.js';

const dark=0x354b58,steel=0x658290,trim=0xb3c3be,amber=0xc27c4e,iron=0x455d68;
const district=s=>s<35200?0:s<71900?1:2;

// Shared plumb datum across each cabin. Two trussed outriggers tie the
// gallery into the girder and the shelter roof cantilevers over the walkway.
export function gallery(ctx,b,g,u,f,k){
 const {THREE:T,road,low,start}=ctx,{box,line,glow,rod}=b;
 const area=district(start+u),length=[11,15.4,8.8][area],bays=Math.round(length/2.2);
 const root=road(u),slope=(road(u+5).x-road(u-5).x)/10;
 const p=(x,y,z=0)=>new T.Vector3(root.x+f*x+slope*z,root.y+y,root.z-z);
 const B=(x,y,z,w,h,d,c,r=null,m=0)=>box(p(x,y,z),w,h,d,c,r,m);
 const L=(x,h,z,X,H,Z,w,c,type)=>line(p(x,h,z),p(X,H,Z),w,c,type);
 const edge=length/2,roof=[3.91,5.12,3.36][area],beam=[0xbf7650,0x77a1aa,0xd3974c][area];
 const section=z=>[[6.34,-.27],[6.34,.123],[12.4,.123],[12.52,.01],[12.52,-.34],[8.46,-.34],[7.43,-.81],[6.34,-.81]].map(([x,y])=>p(x,y,z));
 g.loft(section(-edge-.89),section(edge+.89),0x8d9b9e);
 for(const d of [-1,1]){
  g.cap(section(d*(edge+.89)),0x8d9b9e);
  for(const dy of [.71,1.19])L(6.68,dy,d*(edge+.74),12.3,dy,d*(edge+.74),.071,beam,'rod');
  for(let x=6.72;x<12.43;x+=1.37)B(x,.681,d*(edge+.74),.061,1.14,.067,iron);
  L(12.23,-.21,d*edge,12.23,roof+.64,d*edge,.156,steel,'rod');
  L(12.23,-.21,d*edge,12.71,-.67,d*edge,.156,steel,'rod');
 }
 for(let i=0;i<=bays;i++){
  const z=-edge+2.2*i;
  L(6.02,-1.41,z,11.85,-.34,z,.269,iron);
  L(6.24,-.39,z,12.4,-.36,z,.21,steel);
  for(const x of [8.22,11.84]){
   const y=x<10?roof:roof+.55;
   B(x,y*.5,z,.195,y,.252,iron);
   B(x,.344,z,.418,.504,.407,steel);
   for(const dx of [-.12,.12])B(x+dx,y*.5,z,.068,y,.307,0x7ba0aa);
  }
  L(7.19,roof-.157,z,12.4,roof+.63,z,.171,trim);
  L(8.22,roof-1.04,z,7.19,roof-.157,z,.154,beam);
  L(8.22,roof-1.31,z,9.82,roof+.19,z,.13,iron);
  if(i===bays)continue;
  const d=z+1.10,occupied=i===1||i===bays-1;
  const roofSheet=t=>[p(7.08,roof-.077,t),p(12.52,roof+.736,t),p(12.52,roof+.861,t),p(7.08,roof+.048,t)];
  const a=roofSheet(z-.09),c=roofSheet(z+2.29);
  g.loft(a,c,i%2?0x879ba4:0x9aacae);g.cap(a,0xa6b8bc);g.cap(c,0xa6b8bc);
  B(7.113,roof-.13,d,.153,.264,2.34,beam,[0,-Math.atan(slope),0]);
  B(11.952,roof*.49,d,.122,roof*.96,2.26,0x506270,[0,-Math.atan(slope),0]);
  if(occupied){
   B(8.24,.72,d,.21,1.24,2.13,steel);
   B(8.24,(roof+2.78)*.5,d,.21,roof-2.78,2.2,0x84969b);
   B(8.61,2.07,d,.07,1.46,2.08,0x2e4b58,null,2);
   for(const off of [-.67,0,.67])B(8.19,2.07,d+off,.108,1.49,.051,trim);
   for(const y of [1.35,2.75])B(8.385,y,d,.73,.084,2.14,trim);
   for(let j=0;j<4;j++)B(8.08,roof-.32-.106*j,d,.11,.06,1.32,iron);
  }else{
   const h=area===1?1.63:1.21;
   B(10.22,.335,d,2.25,.47,1.89,0x52646b);
   for(const dx of [-.55,.55]){
    B(10.21+dx,h*.52,d,.18,h,.86,beam);
    L(10.11+dx,h,d,10.28+dx,h,d,1.291,iron,'rod');
   }
   L(9.72,h,d,10.74,h,d,.943,0x839596,'rod');
   L(9.28,h,d,11.16,h,d,.295,beam,'rod');
   if(!low)for(let j=0;j<5;j++)L(9.81+j*.17,h,d,9.88+j*.17,h,d,1.014,0x535f61,'rod');
  }
  if(i%2===0){
   B(8.85,roof-.294,d,.4,.211,1.57,dark);
   B(8.81,roof-.426,d,.41,.062,1.43,0xffd599,null,1);glow(p(8.68,roof-.45,d),1.91,0xffbb75,.41,.61);
  }
 }
 for(const x of [7.2,11.94])L(x,.19,-edge-.54,x,.19,edge+.54,.089,iron);
 const mastX=11.49,mastZ=edge-1.05;
 rod(p(mastX,roof+2.59,mastZ),.149,4.69,.149,steel);
 for(const d of [-1,1])L(mastX,roof+3.61,mastZ,8.22,roof,d*edge,.047,iron,'rod');
 B(mastX,roof+4.41,mastZ,1.49,.084,.14,trim);
 B(mastX,roof+4.98,mastZ,.22,.156,.21,0xfd673e,null,1);
}

// Upper estuary: elevator headhouse on an open lattice frame; service spine,
// sloped conveyor, hopper battery with separate conical caps and tank straps.
function elevator(b,g,p,low,k){
 const {rod,box,line}=b,h=18+17*wind(k,12),r=4.21;
 box(p(0,1.04,0),19,3.36,35,0x63757a);
 for(const d of [-10,0,10]){
  rod(p(1,2.47+h*.5,d),r*2,h,r*2,0x9aa9a9);
  for(const y of [.21,.86,.97])rod(p(1,2.47+h*y,d),r*2+.29,.42,r*2+.29,iron);
  g.lathe(p(1,2.47,d),[[h,r],[h+2.17,.89,0x748f98]],low?8:12);
  if(!low)for(const a of [-.61,0,.61])line(p(1-r*Math.cos(a),2.46,d+r*Math.sin(a)),p(1-r*Math.cos(a),h+2.5,d+r*Math.sin(a)),.192,trim);
 }
 line(p(1,h+5.07,-12),p(1,h+5.07,12),1.61,0x6c8292);
 for(const a of [-7,-4])for(const d of [-12.6,-9.4])line(p(a,2,d),p(a,h+8,d),.47,iron);
 for(let y=2.64;y<h+4;y+=3.83)line(p(-7,y,-12.6),p(-7,y+3.8,-9.4),.279,amber);
 box(p(-5.53,h+7.21,-11),6.52,5.2,6.1,0x788d93);
 box(p(-5.53,h+9.88,-11),7.49,.42,6.84,trim);
 box(p(-8.85,h+7.21,-11),.14,.823,5.77,0xc1986a,null,1);
 line(p(-5.51,h+5.61,-11),p(1,h+4.87,-11),1.62,steel);
 const a=p(-5.51,h+5.21,-11),z=p(-5.51,5.21,23),a1=p(-5.51,h+6.37,-11),z1=p(-5.51,6.37,23);
 line(a,z,1.17,iron);line(a1,z1,.55,amber);
 for(let i=0;i<10;i++)line(a.clone().lerp(z,.1*i),a1.clone().lerp(z1,.1*i+.1),.17,trim);
 for(const j of [5,10])line(a.clone().lerp(z,j*.1),p(-5.51,-4,-11+3.4*j),.912,steel);
}

// Industrial tide basin: hollow flared shells on ring-beams with raking legs.
// The mouth reads as a hole against the changing sky.
function cooling(b,g,p,low,k){
 const h=32+22*wind(k,24),r=h*.337,n=low?10:16;
 const course=[[0,r],[h*.17,r*.77,0x809098],[h*.41,r*.608,0x859399],[h*.61,r*.551,0x9caaaa],
  [h*.75,r*.56,0x9ca6a5],[h*.91,r*.63,0x9eabab],[h*.96,r*.651,0x9f6851],[h,r*.693,0xb6c0ba],[h,r*.64,0x63757d],[h*.82,r*.54,0x465965]];
 g.lathe(p(0,6.35,0),course,n);
 const ring=(a,y,r0)=>p(r0*Math.cos(a),y,r0*Math.sin(a));
 for(let j=0;j<n;j++){
  const a=j*2*Math.PI/n;
  for(const d of [-1,1])b.line(ring(a,-3,r*1.16),ring(a+d*Math.PI/n,6.58,r),.617,steel);
 }
 b.rod(p(0,.96,0),r*2.29,2.91,r*2.29,iron);
 b.rod(p(0,6.28,0),r*2.03,.78,r*2.03,0x718391);
}
// Outer coast: decommissioned wind machines. Spanwise sweep, airfoil
// thickness and twist survive the silhouette, even out beyond the caissons.
function rotor(b,g,p,low,k){
 const hub=39+19*wind(k,9),r=hub*.572;
 g.lathe(p(0,0,0),[[-3,4.55],[2.3,4.55,iron],[3.4,2.15,0xa6855e],[7,2.05,0xc6884c],[hub,1.11,0xadbabc]],low?8:12);
 b.box(p(0,hub,0),3.41,3.05,7.42,0x7b9399);
 b.box(p(0,hub+1.69,1.83),3.51,.41,3.91,trim);
 b.box(p(0,hub+2.24,2.88),.29,.73,.36,0xfa5c43,null,1);
 b.line(p(0,hub,-2.81),p(0,hub,-5.94),2.68,trim,'rod');
 for(let j=0;j<3;j++){
  const a=2.094395*j+wind(k,44)*5.01,x=Math.cos(a),y=Math.sin(a);
  let prev;
  for(const [t,w,bend,z] of [[.026,.53,0,0],[.18,1.18,0,.14],[.41,.93,.23,.27],[.78,.53,.85,.16],[.89,.36,1.34,.12],[1,.043,2.02,.086]]){
   const row=[[-w,z],[0,.39],[w,-z],[0,-.29]].map(([h,d])=>p(x*t*r-y*(h+bend),hub+y*t*r+x*(h+bend),-4.81+d));
   if(prev)g.loft(prev,row,t===.89?0xc77957:0xc8d1d0);prev=row;
  }
 }
}

// Curved turning basin: caissons use the actual sea datum, while scoured
// stone keys follow the rendered triangles rather than the analytical coast.
function breakwater(ctx,b,g,p,k,rock){
 const {low}=ctx;
 for(let i=-3;i<=3;i++){
  const x=.278*i*i,z=i*5.06,h=1.84+.32*wind(k,i+9);
  const toe=g.ring(p(x,-2.35,z),5.32,5.33,.6),lip=g.ring(p(x,h,z),4.23,5.06,.47);
  g.loft(toe,lip,0x586c6f,.091*i,.52);g.cap(lip,0x879796);
  b.box(p(x+.44,h+.2,z),2.87,.43,5.02,0x8c9a9b);
  b.line(p(x-2.21,-.36,z),p(x-2.21,h+.15,z),.6,0x364e55,'rod');
  if(i%2===0)b.rod(p(x-.47,h+.75,z),.44,.77,.44,iron);
  for(let j=0;j<(low?2:5);j++){
   const l=2.23+2*wind(i+k,j+2);
   const q=p(x-l,.21+wind(i+k,j)*.36,z+wind(i+j,k)*3-1.5);
   q.y-=.74;
   if(j===0)rock(q,1.72+wind(k,i),k+i);
   else b.add('ledge',q,3.41,2.53,3.18,0x627879,[wind(k,i)*2,j*2.38,.48]);
  }
 }
 // Sector beacon: steel flared taper with an open guard balcony.
 const q=p(2.51,2.11,-15.18);
 g.lathe(q,[[0,1.48],[.7,1.48,iron],[3.83,1.1,trim],[5.04,1,0xb44c3c],[6.65,.93,trim],[7,1.49,iron]],low?8:12);
 b.rod(p(2.51,9.16,-15.18),3.11,.283,3.11,iron);
 b.rod(p(2.51,9.92,-15.18),1.21,1.29,1.21,0xff8052,null,1);
 b.glow(p(2.51,9.92,-15),2.61,0xff713e,.83);
 b.tip(p(2.51,10.93,-15.18),2.1,.91,2.1,0x954c40);
 const rr=a=>p(2.51+1.36*Math.cos(a),10.15,-15.18+1.36*Math.sin(a));
 for(let j=0;j<8;j++){
  const q=rr(j*Math.PI/4),v=q.clone();v.y-=1.05;
  b.line(q,v,.068,trim);b.line(q,rr((j+1)*Math.PI/4),.081,trim);
 }
}

const basins=[[147,1,28],[474,-1,37],[10266,-1,35],[21249,1,42],[31958,1,33],
 [44406,-1,37],[56135,1,31],[66314,-1,35],[78255,1,36],[91138,-1,31],[102287,1,32]];
export function* harbour(ctx,b,g,shore){
 const {THREE:T,start,length,road,ground,zone,anchor,low,atlasStock,group}=ctx;
 const {snap}=terrainContact(group,ground),sea=zone.waterLevel-anchor.y,rocks=[];
 function rock(p,d,k){
  const yaw=wind(k,42)*6.283;
  if(!atlasStock?.meshes?.boulder_lod){
   const q=p.clone();q.y+=.44*d;b.add('ledge',q,d*1.3,d,1.51*d,0x536764,[.27,yaw,.09]);return;
  }
  const rot=new T.Quaternion().setFromEuler(new T.Euler(.093,yaw,.17));
  const scale=new T.Vector3(d,d*.87,d*.93),t=.59+.37*wind(k,59);
  rocks.push([new T.Matrix4().compose(p,rot,scale),new T.Color(.77*t,.89*t,t)]);
 }
 function at(u,f,x,y){
  const a=road(u,f*x);a.y=y;
  return (i,h,z)=>new T.Vector3(a.x+f*i,y+h,a.z-z);
 }
 for(const [s,f,x] of basins)if(s>=start&&s<start+length)breakwater(ctx,b,g,at(s-start,f,x,sea),s,rock);
 // Site rhythm belongs to contiguous stretches of coast. Different layers
 // deliberately leave broad channels of open sea between industrial groups.
 for(const f of [-1,1]){
  markers(start,length,225,f<0?96:186,37,741+f,(u,k,s)=>{
   const area=district(s),r=wind(k,f+57);
   if(s>520&&r<.36)return;
   if(s>52800&&s<60900&&f<0)return;
   const x=106+107*wind(k,41+f),datum=Math.max(sea,snap(u,f*x).y-.39);
   const p=at(u,f,x,datum);
   [elevator,cooling,rotor][area](b,g,p,low,k+40*f);
   if(area===2&&r>.62){
    const q=at(u,f,x+86,Math.max(sea,snap(u,f*(x+86)).y-.23));
    rotor(b,g,q,true,k+10*f);
   }
  });
  yield;
 }
 // Bank-side revetments and battered spillway fins near the rider. Anchor
 // each stone below its own visible surface; never use a water-height card.
 markers(start,length,186,72,37,849,(u,k,s)=>{
  const f=shore(s,1)>shore(s,-1)?1:-1;
  if(shore(s,f)<.41||u<14||u>length-14)return;
  for(let j=-3;j<=3;j++){
   const z=u+j*3.41,x=9.23+3.74*wind(k,j);
   const a=snap(z,f*x,-.32),d=1.26+1.13*wind(k,j+11);
   if(j%2===0)rock(a,d,k+j);
   else b.add('ledge',a,3.61,2.23,4.67,0x687b7c,[.63,j*2.1,.28]);
   if(j%3===0){
    const q=snap(z,16.2*f,-.51),r=snap(z,12.13*f,.58);
    b.line(q,r,.92,0x889797);b.line(r,snap(z,9.11*f,-.71),.731,0x68787a);
   }
  }
 });
 if(rocks.length)b.custom('granite revetment / scan',atlasStock.meshes.boulder_lod,fieldStock(T,atlasStock,'boulder'),rocks);
}

export function quayDetail(ctx,b,g,p,span,k){
 const {line,box,rod}=b;
 // Fender piles and paired mooring bollards. A gantry bridges each pair of
 // shell rails and carries an exposed trolley, counterweight and sheaves.
 for(let z=-.42*span;z<.45*span;z+=10.71){
  rod(p(.71,3.71,z),.37,.86,.37,dark);
  rod(p(.71,4.17,z),.56,.15,.56,iron);
  line(p(-.82,-1.51,z),p(-.82,3.92,z),.623,0x283e46,'rod');
  line(p(-.82,2.67,z),p(-.82,3.13,z),.658,amber,'rod');
 }
 for(const offset of [-.3,.27]){
  const z=span*offset;
  for(const d of [-1,1]){
   const A=p(-26,27.69,z+9+.99*d),B=p(11,23.99,z-2+.99*d);
   const C=p(-26,29.21,z+9+.99*d),D=p(11,25.52,z-2+.99*d);
   line(A,B,.292,amber);line(C,D,.31,0xc7916c);
   for(let i=0;i<12;i++){
    const a=i/12,t=(i+1)/12;
    line(A.clone().lerp(B,a),C.clone().lerp(D,t),.141,0xb99771);
    if(!ctx.low)line(A.clone().lerp(B,a),C.clone().lerp(D,a),.118,iron);
   }
   line(p(1.83,34.42,z+d*.64),p(-18,28.36,z+6.62+d*.97),.107,0x899daa,'rod');
   line(p(1.83,34.42,z+d*.64),p(10,25.36,z-2+d*.97),.101,trim,'rod');
   line(p(1.83,34.42,z+d*.64),p(1.83,25,z+d*.64),.387,amber);
   line(p(-26,27.46,z+9+d*.51),p(-26,5.21,z+9+d*.51),.078,0x445563,'rod');
   line(p(-.91,3.38,z+3.12*d),p(2.96,24.66,z+1.41*d),.246,0x996b58);
   box(p(-.79,3.91,z+3.12*d),1.4,1.16,2.47,iron);
  }
  box(p(9.22,23.21,z-1.65),4.11,2.82,3.34,0x516877);
  box(p(1.83,34.4,z),1.22,.57,1.97,0x9b6652);
  box(p(1.83,34.92,z),.35,.48,.31,0xf8593d,null,1);
  box(p(2.12,25.94,z+2.21),2.97,.76,.167,0x324955,null,2);
  line(p(-26,27.51,z+8.35),p(-26,27.51,z+9.65),1.25,iron,'rod');
 }
}

