// Stone tables, hanging cities and their spillways. A table is built on an
// eroded, jointed ledge, not scaled from one pointed solid. The rock beds,
// outlet, foundations and curtain walls share a surveyed lip at height zero.
import {random,hash,mix} from '../world-route.js';
import {shade,addAt} from './upland.js';
const {sin,cos,PI,abs,max,min,sqrt,round,floor}=Math, tau=2*PI;
const ash=[.64,.597,.49],pale=[.84,.79,.66],occlusion=[.215,.235,.232],bronze=[.706,.5,.246],reed=[.35,.49,.282],green=[.27,.46,.428],roof=[.281,.336,.383];

// A true soffit, tapering piers and filled spandrels between the voussoirs
// and the deck keep full depth through the arch from either side.
export function arcade(K,F,x0,y,z,n,w,h,rise,d,r,parapet=true){
 const {T,B,low,cuboid}=K,m=low?9:14,rad=w*.415,thick=w*.063;
 const block=(x,y,z,w,h,d,c)=>cuboid(B,F,x,y,z,w,h,d,c);
 for(let j=0;j<=n;j++){
  const x=x0+j*w,pw=w*.183;
  block(x,y+h*.49,z,pw,h*1.07,d*1.12,shade(ash,.94+.1*r()));
  block(x,y+.105*h,z,pw*1.45,h*.27,d*1.43,ash);
  block(x,y+h-.09,z,pw*1.35,.29+thick*.32,d*1.37,pale);
  if(j===n)continue;
  const cx=x+w*.5,top=y+h+rise+thick;
  const P=(a,t,q)=>F(cx+(rad+t)*cos(a),y+h+(rise+t)*sin(a),z+q);
  for(let k=0;k<m;k++){
   const a=k*PI/m,b=(k+1)*PI/m,c=shade(pale,.80+r()*.21),depth=d*(.52+r()*.035);
   for(const side of [-1,1]){
    const q=depth*side,v=.49*d*side;
    B.quad(P(a,0,q),P(b,0,q),P(b,thick,q),P(a,thick,q),c,0);
    B.quad(P(a,thick,v),P(b,thick,v),F(cx+(rad+thick)*cos(b),top,z+v),F(cx+(rad+thick)*cos(a),top,z+v),shade(ash,.96),0);
    B.quad(P(a,thick,q),P(b,thick,q),P(b,thick,v),P(a,thick,v),ash);
   }
   B.quad(P(a,0,-depth),P(a,0,depth),P(b,0,depth),P(b,0,-depth),shade(ash,.61));
  }
  block(cx,top+.02,z,w+.017,thick*.53+.21,d*1.25,pale);
  if(parapet)for(const side of [-1,1]){
   block(cx,top+.56,z+side*d*.57,w,.78,.24,ash);
   block(cx,top+1,z+side*d*.57,w,.16,.41,pale);
   block(x,top+.74,z+side*d*.57,.66,1.28,.7,ash);
  }
 }
}
function fall(K,lip,height,w,r,wind=1){
 const {T,R,low,softCloud}=K;
 // Water accelerates over the edge before splitting around exposed ribs.
 // Trajectories are ballistic in the direction of flow; the lower spray is
 // pulled sideways by the same crosswind as the cloud below it.
 for(let i=0;i<(low?3:6);i++){
  const offset=i===0?0:(r()-.5)*w,wd=w*(i===0?.96:.14+.30*r()),rows=[];
  const dx=wind*(1+r()*2),z=3.1+2.37*r(),shear=(r()-.5)*1.5,tail=height*(.89+r()*.21);
  for(let j=0;j<=13;j++){
   const t=j/13,a=wd*(.82-.29*t+.63*t*t);
   rows.push(Array.from({length:6},(_,k)=>{
    const u=k/5-.5,bend=sin(8*t+i)*t*.46;
    return addAt(T,lip,offset+dx*t*t+u*a+bend+shear*t,-tail*t*t+.18*sin(6*u)*t+.08*i,z*t+u*.46+cos(t*11+u*4)*.19+i*.075);
   }));
  }
  R.patch(rows,0,i===0?1.12:.72);
 }
 softCloud(T,R,addAt(T,lip,wind*3.2,-height*.84,4.8),w*3.5,w*1.81,height*.29,.84,r()*10,low);
}
function table(K,p,W,D,H,r,mode=0,spill=0,worked=false){
 const {T,B,low,frame}=K,theta=(r()-.5)*.41,F=frame(T,p,theta);
 const N=low?43:79,phase=r()*tau,skew=.13+r()*.19,drift=(r()-.5)*.65;
 const corners=Array.from({length:N},(_,i)=>{
  const a=i*tau/N,t=cos(a),u=sin(a),e=.74+.2*r();
  const w=.98+.106*cos(a*3+phase)+.09*sin(a*5-1.2*phase)+.057*sin(9*a+phase)+.076*(r()-.5);
  return [Math.sign(t)*abs(t)**e*w,Math.sign(u)*abs(u)**e*w, .53+.18*sin(a*4+phase)+r()*.27,r()*.17];
 });
 const layers=[[-.98,.19],[-.88,.445],[-.62,.69],[-.56,.72],[-.32,.79],[-.29,.91],[-.083,1.05],[-.025,1],[0,.97],[.004,.69]];
 const tones=[[.31,.327,.326],[.386,.39,.373],[.489,.482,.431],[.454,.427,.397],[.531,.511,.464],[.533,.504,.444],[.396,.438,.315],[.395,.492,.298],[.526,.563,.373]];
 let prev,lip;
 for(let j=0;j<layers.length;j++){
  const [y,rad]=layers[j],ring=corners.map(([x,z,cut,t],i)=>{
   const q=rad+(t-.08)*min(.8,-y*2.5)+.042*sin(i*3+j)*min(1,-y*3);
   return F(W*(x*q-y*skew),H*(y*(.68+cut*.46)+x*y*drift*.48)+min(1,-y*47)*H*(.037*sin(i*.34+phase)+.017*sin(i*1.9+phase)),D*(z*q+y*drift));
  });
  for(let i=0;i<N;i++){
   const k=(i+1)%N;
   if(!j)B.tri(F(W*skew*.68,-H*.87,-D*drift*.56),ring[i],ring[k],shade(tones[0],.74+.11*r()),6);
   else B.quad(prev[i],prev[k],ring[k],ring[i],shade(tones[j-1],.87+r()*.18),j>7?3:6,.92);
   if(j===layers.length-1)B.tri(F(0,.13,0),ring[k],ring[i],reed,3);
  }
  if(j===7)lip=ring;
  prev=ring;
 }
 // Run contiguous tilted sandstone beds along the eroded margin. Correlated
 // weathering keeps the cliff reading as one body, not a row of posts.
 const beds=low?4:8,skin=[];
 for(let j=0;j<=beds;j++){
  const row=j/beds,t=worked?row+.032*sin(j*2.13)*sin(row*PI):row;
  const edges=corners.map(([x,z,c,slip],i)=>{
   const t0=(i%N)*tau/N;
   const relief=(.08+.102*sin(t0*5+phase)+.126*cos(t0*3-phase)+.091*slip)*t;
   const y=.012+t*(.63+.26*c)+.029*sin(t0*3+j*.32)+.017*sin(t0*7+phase)-.013*cos(t0*9+phase);
   const fold=worked?(max(0,cos(3.0*t0+phase-.8*t))*max(0,cos(8.0*t0+.92*t))*.161-.125*max(0,sin(2.3*t0+1.7*t)))*sin(PI*t):0;
   const scale=1.016-.21*t-.47*t*t+relief+.017*cos(i*1.9+phase)+fold;
   const shelf=.013+.026*(1+cos(t0*4+j*.67))*.5+(worked?.045*max(0,sin(j*1.426))*max(0,sin(t0*3+j*.16)):0);
   const points=(s,h)=>F(W*(x*s+y*skew),-H*(h+.034),D*(z*s-y*drift));
   return [points(scale,y),points(scale+shelf,y+.009),points(scale+shelf-.006,y+.027)];
  });
  if(j>0){
   const last=skin[j-1];
   for(let i=0;i<N;i++){
    const k=(i+1)%N;
    const tone=shade([.606,.578,.513],.77+.196*sin(i*.64+phase)+.116*cos(j*5)+r()*.09);
    B.quad(last[i][2],last[k][2],edges[k][0],edges[i][0],tone,6);
    B.quad(edges[i][0],edges[k][0],edges[k][1],edges[i][1],shade(tone,1.19),6);
    B.quad(edges[i][1],edges[k][1],edges[k][2],edges[i][2],shade(tone,.694),6);
    if(j===beds)B.tri(edges[i][2],edges[k][2],F(W*skew*.68,-H*.87,-D*drift*.56),shade(tone,.64),6);
   }
  }else for(let i=0;i<N;i++){
   const k=(i+1)%N;B.quad(lip[i],lip[k],edges[k][2],edges[i][2],shade(reed,.76+r()*.36),3);
  }
  skin.push(edges);
 }
 if(worked){
  // Differential weathering: freckles lichen near the spill channel, while
  // recesses on one face break into shale plates with stepped sharp edges.
  // Project directly from the parent surface so talus never floats.
  const rr=random(hash(round(W*28789+D*15311+H*1613))),J=low?68:155,outer=p0=>new T.Vector3(p0.x-p.x,0,p0.z-p.z).normalize();
  const P=(q,i,x,v,k)=>skin[q][i][k].clone().lerp(skin[q][(i+1)%N][k],x)
   .lerp(skin[q+1][i][k].clone().lerp(skin[q+1][(i+1)%N][k],x),v);
  for(let j=0;j<J;j++){
   const a=floor(rr()*N),b=floor(rr()*(beds-1)),isPale=rr()<.47,ie=.24+.51*rr(),je=.14+.68*rr(),d=rr()*.27+.03,e=rr()*.23+.05;
   const G=(u,v,off)=>{const q=P(b,a,min(.99,max(0,ie+u*d)),min(.929,max(.103,je+v*e)),2);return q.addScaledVector(outer(q),off);};
   const sz=min(W,D),anchor=G(0,0,0),height=(.010+.024*rr())*sz;
   const points=Array.from({length:7},(_,k)=>{const a=k*tau/7+.19*rr();return G(cos(a),sin(a),.018*sz);});
   const top=anchor.clone().addScaledVector(outer(anchor),height);
   const tone=isPale?[.647,.611,.483]:[.388,.417,.36];
   for(let k=0;k<7;k++){
    const z=(k+1)%7;B.tri(points[k],points[z],top,shade(tone,.766+.463*rr()),6);
    B.quad(points[k],points[z],points[z].clone().addScaledVector(outer(points[z]),-.024*sz),
      points[k].clone().addScaledVector(outer(points[k]),-.024*sz),shade(tone,.77),6);
   }
  }
 }
 const growth=low?8:19;
 for(let j=0;j<growth;j++){
  const i=Math.floor((j+.22)*N/growth),q=lip[i],ht=min(W*.146,8.1)*(.54+r()*.68);
  const points=Array.from({length:7},(_,l)=>addAt(T,q,cos(l*6.28/7)*ht*.31,ht*.44,sin(l*6.28/7)*ht*.35));
  for(let l=0;l<7;l++){
   B.tri(points[l],points[(l+1)%7],addAt(T,q,.1,ht*1.18,0),shade(reed,.77+r()*.47),3);
   B.tri(points[l],points[(l+1)%7],addAt(T,q,0,-ht*.13,0),shade(reed,.68+r()*.15),3);
  }
 }
 // Fault-bounded columns shear apart at different heights. Their top ends
 // meet the 3D cap; the exposed cut uses a single rock family throughout.
 for(let j=0;j<(low?9:17);j++){
  const i=round(N*(j+.23)/(low?9:17))%N,[x,z,cut,t]=corners[i],q=lip[i],v=H*(cut+.12)*(.49+r()*.33);
  const R=min(W,D)*(.131+.145*r()),a=r()*tau,mid=addAt(T,q,-x*R*.38,-.08*H,-z*R*.38);
  let prev;
  for(const [y,b] of [[0,1],[-.39,.96],[-.52,.78],[-1,.26]]){
   const t=Array.from({length:6},(_,i)=>{
    const A=tau*i/6+a;
    return addAt(T,mid,R*b*cos(A)+y*W*(x*.375-skew*.68),y*v+R*.17*sin(A*2),R*b*sin(A)+y*D*(z*.375+drift*.68));
   });
   if(prev)for(let k=0;k<6;k++)B.quad(prev[k],prev[(k+1)%6],t[(k+1)%6],t[k],shade(tones[3],.83+y*.23+r()*.16),6);
   else for(let k=1;k<5;k++)B.tri(t[0],t[k],t[k+1],reed,3);
   prev=t;
  }
  for(let k=1;k<5;k++)B.tri(prev[0],prev[k],prev[k+1],occlusion,6);
  if(j%2===0)for(let s=0;s<(low?2:5);s++){
   const d=(r()-.5)*R,a=addAt(T,q,d,1.34,.33),b=addAt(T,q,d-.14,-H*(.14+r()*.24),.72);
   B.beam(a,b,.21+r()*.41,.27,shade(reed,.68+r()*.35),3);
  }
 }
 if(spill){
  const i=round(N*.25),q=lip[i],top=q.clone().setY(p.y+.24);
  const river=F(corners[i][0]*W*.83,.16,corners[i][1]*D*.72);
  B.beam(river,top,spill*.89,.25,[.424,.641,.663],5);
  fall(K,top,max(22,p.y-K.road(-top.z).y+11),spill,r,mode===1?-1:1);
 }
 return F;
}
function rotunda(K,F,r){
 const {T,B,cuboid,frame,low}=K,n=low?24:40;
 const at=(i,y,r)=>F(r*cos(i*tau/n),y,r*sin(i*tau/n));
 function band(y,b,y2,d,c,k=0){
  for(let i=0;i<n;i++)B.quad(at(i,y,b),at(i+1,y,b),at(i+1,y2,d),at(i,y2,d),shade(c,.91+.105*r()),k);
 }
 // Raised circular stacks, recessed clerestories, two ring galleries and
 // meridional ribs on an oxidised copper dome. Windows sit behind the piers.
 band(-1.6,31,3.4,30.6,ash);
 for(const [y,rad,h] of [[3.4,29,9],[12.4,22,10],[22.4,16,5.8]]){
  band(y-.4,rad+1.5,y+.24,rad+1.7,pale);
  band(y+.24,rad+1.7,y+.37,rad-1.4,ash);
  band(y,rad-1.38,y+h,rad-1.38,occlusion);
  for(let i=0;i<n;i++){
   const W=rad*tau/n,s=frame(T,at(i,y,rad),tau*i/n-PI*.5);
   cuboid(B,s,0,h*.5,0,W*.30,h,1.4,pale);
   cuboid(B,s,0,h-.74,0,W*.63,1.36,1.7,ash);
   cuboid(B,s,W*.51,h*.47,-1.11,.205,h-.7,.2,bronze,5);
   if(i%2===0)B.beam(s(0,.2,1.36),s(0,h*.43,.6),W*.34,1.24,ash);
  }
  band(y+h-.76,rad+.84,y+h+.14,rad+1.42,pale);
  band(y+h+.14,rad+1.42,y+h+.32,rad-6,green,2);
 }
 for(let j=0;j<11;j++){
  const a=1.48*j/11,b=1.48*(j+1)/11,Y=a=>28.2+19.4*sin(a),W=a=>17.78*cos(a);
  band(Y(a),W(a),Y(b),W(b),green,2);
  for(let i=0;i<n;i+=2)B.beam(at(i,Y(a),W(a)),at(i,Y(b),W(b)),.31,.45,bronze,5);
 }
 band(46.9,3.1,50.8,2.4,pale);band(50.8,3.2,56.2,.24,bronze,2);
 B.beam(F(0,55,0),F(0,61,0),.31,.31,bronze,5);
}
function citadel(K,F,r,w,style=0){
 const {T,B,frame,cuboid,tower,low}=K,theme=style===1?bronze:style===2?green:roof;
 const block=(F,x,y,z,w,h,d,c,k)=>cuboid(B,F,x,y,z,w,h,d,c,k);
 const k=w/47;
 // West bailey and east curtain do not share a footprint or a roof line.
 for(let j=0;j<5;j++){
  const x=(j-2)*w*.253,z=sin(1.13*j+style)*w*.16,base=.25,ht=k*(6.7+r()*7.4+4*(j===2)),a=k*(7.9+2.6*r()),b=k*(7+6*r()),G=frame(T,F(x,base,z),.12-.22*r());
  block(G,0,ht*.46,0,a,ht*1.1,b,shade(pale,.81+r()*.14));
  block(G,0,ht*.97,0,a+1,.6,b+1,occlusion);
  for(const m of [-1,1]){
   B.quad(G(m*(a*.5+.7),ht,-b*.53),G(m*(a*.5+.7),ht,b*.53),G(0,ht+a*.55,b*.43),G(0,ht+a*.55,-b*.43),theme,2);
   B.tri(G(-a*.56,ht,m*b*.53),G(a*.56,ht,m*b*.53),G(0,ht+a*.55,m*b*.43),theme,2);
  }
  for(let i=-1;i<=1;i++)block(G,i*a*.28,ht*.61,b*.504,a*.13,ht*.32,.2,occlusion,1);
  block(G,0,ht+a*.54,0,.35,.47,b*.88,pale);
 }
 tower(T,B,F(-w*.246,.06,-w*.19),w*(style===1?.47:.38),w*.092,r,style,false);
 tower(T,B,F(w*.35,.19,w*.19),w*.323,w*.071,r,style,false);
 const front=frame(T,F(0,0,w*.324),.025);
 block(front,0,2*k,0,1.36*w,4.7*k,2.84*k,ash);
 block(front,0,4.37*k,0,1.4*w,.56*k,3.27*k,pale);
 for(let i=-12;i<=12;i++)block(front,i*w*.054,4.96*k,1.13*k,w*.028,k,.56*k,pale);
}
export function aerie(K,kind,u,r,side=1){
 const {T,B,road,low,softCloud,R,frame,tower}=K;
 function clouds(s,x,y,w,h){
  softCloud(T,R,road(u+s,x,y),w,w*.32,h,.66,r()*11,low);
 }
 if(kind==='gate'){
  // One broad monastery across the valley and two uninhabited outliers.
  const p=road(u+127,84,37),F=table(K,p,59,35,40,r,0,11.3);
  citadel(K,F,r,54,0);
  table(K,road(u+249,171,56),16,12,18,r);
  table(K,road(u+417,-117,81),36,23,26,r);
  clouds(178,86,8,175,24);clouds(387,-73,25,227,25);
 }else if(kind==='skybridge'){
  const a=road(u+85,-116,42),b=road(u+129,85,42);b.y=a.y;
  const A=table(K,a,78,43,35,r,1,13,true),C=table(K,b,58,39,41,r,2,9,true);
  citadel(K,A,r,62,1);citadel(K,C,r,41,2);
  // A two-storey aqueduct, not a stack of stone spans hanging in space.
  const P=a.clone().lerp(b,.19),Q=a.clone().lerp(b,.845),V=Q.clone().sub(P),F=frame(T,P,Math.atan2(V.z,V.x)),d=V.length();
  // One load-bearing arch between the two cut lips. No low chord
  // across the sky, no terminating piers with no ground beneath them.
  arcade(K,F,0,-36,0,1,d,6.16,29.84-.063*d,6.7,r,false);
  arcade(K,F,0,0,0,12,d/12,2.97,3.45,4.1,r);
  const shoulder=road(u-39,53,13),perch=table(K,shoulder,16,11,35,r,3,3.4,true);
  tower(T,B,perch(0,.02,0),12,2.87,r,1,true);
  const shard=table(K,road(u+292,183,67),55,42,52,r,1,8.7);
  citadel(K,shard,r,37,1);
  clouds(-35,72,-17,185,25);clouds(88,-97,14,160,21);clouds(138,89,12,97,26);clouds(324,-31,6,251,30);
 }else if(kind==='library'){
  const p=road(u+98,70,36),F=table(K,p,64,45,42,r,3,7.62);
  rotunda(K,F,r);
  for(const side of [-1,1]){
   const q=F(side*41,.09,-3);tower(T,B,q,15.3,3.7,r,2,false);
   const G=frame(T,F(side*32,0,5),.05);
   arcade(K,G,-8,0,0,4,4,3.9,1.7,2.8,r);
  }
  const q=road(u+203,-103,66);table(K,q,22,16,24,r,3,5);
  clouds(156,-6,11,152,20);clouds(217,-96,33,114,16);
 }else{
  const w=21+26*r(),d=w*(.5+r()*.26),h=w*(.39+.37*r()),Y=h+28+r()*27;
  const F=table(K,road(u,side*(91+r()*111),Y),w,d,h,r,0,kind==='falls'?w*.19:0);
  if(kind==='keep')citadel(K,F,r,w*.89,Math.floor(3*r()));
  else if(kind==='spire')tower(T,B,F(0,0,0),w*.56,w*.1,r,0,false);
  clouds(17,side*110,Y-.83*h,104,19);
 }
}
export function palaceTable(K,p,w,d,drop,r,style,spill){
 const F=table(K,p,w,d,drop,r,style,spill);
 if(style===0)citadel(K,F,r,w,style);
}
