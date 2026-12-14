// Valley survey. A pavilion, ferry davit and a celestial instrument sit on
// masonry ledges cut round the lip of the terrain; the distant flying reefs
// are open sandstone windows, not meshes enlarged from a single rock.
import {hash,random} from '../world-route.js';
import {shade} from './upland.js';
const {PI,sin,cos,abs,min,max}=Math,tau=PI*2;
const ash=[.689,.648,.528],rim=[.855,.808,.683],red=[.616,.228,.14],oak=[.385,.272,.151],
 shadow=[.199,.204,.176],copper=[.789,.539,.239],bronze=[.58,.402,.21],slate=[.216,.396,.41],moss=[.32,.461,.245];
const marked=[[73,0],[54085,1],[97712,2],[16776,2],[46126,1],[63275,0],[89203,1]];
const reefs=[[189,61,16.4,11.25,10.2,17.1,.31],[54234,36,8,16.5,9.5,20.1,.72],[97834,44,13,18.1,12.6,22,.25],
 [16798,-61,14,19,14,11,.24],[46183,46,19,15,10,15,.54],[63425,-92,39,21,14,20,.1],[89353,73,12,14,11,13,.81]];
// Tuned in real longitudinal/vertical metres. Cantilever rubble, reveals and
// individual arch stones are explicit surfaces. Colour is the old chapter's
// shaded stone and pine, with separate ridge and timber grain treatments.
function terrace(K,ctx,u,mode,r){
 const {B,T,snap,road,low}=K;
 const x=mode===0?9.55:mode===1?8.83:9.12;
 const d=mode===1?5.5:4.24,w=mode===1?2.39:2.17;
 const prop=road(u,x),height=max(...[-d*.81,0,d*.81].map(z=>snap(u-z,x-w).y))+.25;
 const F=(s,y,z)=>new T.Vector3(prop.x+s,height+y,prop.z+z);
 const foot=(s,z)=>snap(u-z,prop.x+s-road(u-z).x).y-height;
 const beam=(a,b,wd,h,c=oak,k=1)=>B.beam(F(...a),F(...b),wd,h,c,k);
 const post=(x,z,y,h,R,c=ash)=>beam([x,y,z],[x,h,z],R,R,c,0);
 const panel=(a,b,c,d,col,k=0)=>B.quad(F(...a),F(...b),F(...c),F(...d),col,k);
 // Three-ring curve cut into the cliff, short return to the verge and a
 // sill that actually touches the sampled triangles at all pile locations.
 const verts=[[-w,-d], [.57*w,-d],[w,-.61*d],[w,.61*d],[.66*w,d],[-w,d]];
 for(let i=0;i<6;i++){
  const [a,b]=verts[i],[c,z]=verts[(i+1)%6],a0=foot(a,b)-.27,c0=foot(c,z)-.27;
  panel([a,a0,b],[c,c0,z],[c,-.134,z],[a,-.134,b],shade(ash,.76+.13*r()));
  B.tri(F(...[a,0,b]),F(c,0,z),F(0,0,0),shade(rim,.86+.085*r()),0);
  const L=Math.hypot(a-c,b-z),n=Math.ceil(L/(low?1.85:1.1));
  for(let j=0;j<n;j++){
   const t=(j+.014)/n,v=(j+.984)/n;
   beam([a+(c-a)*t,-.053,b+(z-b)*t],[a+(c-a)*v,-.053,b+(z-b)*v],.396,.23,shade(rim,.89+.18*r()),0);
  }
  if(i!==5){
   post(a,b,a0,.82,.31);
   post(a,b,.76,.922,.433,rim);
   beam([a,.657,b],[c,.657,z],.132,.134,bronze,1);
   if(!low)beam([a,.335,b],[c,.335,z],.079,.083,bronze,1);
  }
 }
 for(let j=0;j<9;j++){
  const z=(j-4)*d*.211;
  post(w*.91,z,min(foot(w*.91,z)-.21,-.24),-.10,.218,shade(ash,.807+.21*r()));
  if(j%2===0)beam([-.65*w,foot(-.65*w,z)-.35,z],[w*.91,-.20,z],.31,.38,ash,0);
 }
 // Sloped stone gutter on the road side, stepped to the actual turf.
 for(let i=-2;i<=2;i++){
  const z=.69*i;
  panel([-w-1.03,foot(-w-1.03,z)+.021,z],[-w,0,z],[-w,0,z+.657],[-w-1.03,foot(-w-1.03,z+.657)+.021,z+.657],shade(ash,.81+.13*r()));
 }
 const ring=(n,R,y,j,phi=0)=>[R*cos(phi+j*tau/n),y,R*sin(phi+j*tau/n)];
 function turn(H,R,base,outer,c,k=0,N=low?12:24){
  for(let j=0;j<N;j++)panel(ring(N,R,H,j),ring(N,R,H,j+1),ring(N,outer,base,j+1),ring(N,outer,base,j),shade(c,.922+.11*r()),k);
 }
 function shaft(y,H,R){
  turn(y,R,y+.147,R*.916,rim);turn(y+.147,R*.916,y+.25,R*.69,ash);
  turn(y+.25,R*.69,H-.142,R*.548,ash);turn(H-.142,R*.548,H,R*.84,rim);
  turn(H,R*.84,H+.09,.015,bronze);
 }
 if(mode===0){
  // Open belvedere: a glazed-tile umbrella vaulted on a ring of cut stone.
  // The eye can see light through the colonnade all the way over the valley.
  for(let j=0;j<8;j++){
   const p=ring(8,1.76,0,j,.18),q=ring(8,1.76,0,j+1,.18);
   post(p[0],p[2],0,.4,.43,rim);post(p[0],p[2],.4,3.51,.27);post(p[0],p[2],3.39,3.74,.39,rim);
   const arc=t=>[p[0]+(q[0]-p[0])*t,2.67+.72*sin(t*PI)**.64,p[2]+(q[2]-p[2])*t];
   for(let k=0;k<7;k++){const a=arc(k/7),b=arc((k+1)/7);beam(a,b,.228,.215,shade(ash,.98+r()*.14),0);}
   beam([p[0],3.62,p[2]],[q[0],3.62,q[2]],.39,.24,rim,0);
  }
  turn(3.74,2.31,3.85,2.4,bronze,5);
  for(let j=0;j<6;j++){
   const a=PI*.5*j/6,b=PI*.5*(j+1)/6;
   const roof=(u,t)=>ring(18,2.41*cos(t),3.859+1.637*sin(t),u);
   turn(3.85+1.637*sin(a),2.41*cos(a),3.85+1.637*sin(b),max(.023,2.41*cos(b)),shade(slate,.94+.17*r()),2);
   for(let k=0;k<18;k++)beam(roof(k,a),roof(k,b),.05,.062,copper,5);
  }
  beam([0,5.33,0],[0,6.52,0],.107,.12,copper,5);
  shaft(.004,1.17,.84);
 }else if(mode===1){
  // Counterweight ferry: timber bracing, twin axle, sheaves, braided hangers
  // and an airy gondola with a sloped shingled hood beyond the pier head.
  const x1=4.31;
  for(const s of [-1,1]){
   const z=s*1.33;
   post(-.42,z,.04,.57,.74);
   beam([-.42,.41,z],[.1,4.54,z],.365,.28);
   beam([-1.39,.57,z],[.1,3.91,z],.184,.178,oak);
   beam([-.57,1.48,z],[2.18,4.25,z],.209,.267);
   beam([-1.34,4.09,z],[x1+.41,4.45,z],.302,.328);
   for(const cx of [-.7,x1]){
    for(let j=0;j<16;j++){
     const axle=t=>[cx+.355*cos(t),4.477+.355*sin(t),z];
     beam(axle(j*tau/16),axle((j+1)*tau/16),.16,.11,bronze,5);
     if(j%4===0)beam([cx,4.477,z],axle(j*tau/16),.095,.082,oak);
    }
   }
   beam([-.68,4.84,z],[x1,4.84,z],.063,.063,bronze);
   for(const dx of [-1,1]){
    beam([x1,4.54,z],[x1+dx*.986,1.197,z],.054,.068,oak);
    beam([x1+dx*.986,1.24,z],[x1+dx*.986,-.96,z],.107,.107,oak);
    for(const y of [-.91,-.326,1.11])beam([x1+dx*.986,y,z],[x1-dx*.986,y,z],.132,.13,oak);
    beam([x1+dx*.986,-.73,z],[x1+dx*.986,-.73,-z],.151,.37,oak);
    panel([x1,1.661,z],[x1+dx*1.22,1.122,z],[x1+dx*1.22,1.122,0],[x1,1.661,0],red,2);
   }
   beam([0,4.38,z],[0,4.38,0],.33,.32,oak);
   beam([x1,4.39,z],[x1,4.39,0],.27,.22,bronze,5);
  }
  for(let j=0;j<10;j++){
   const z=(j-4.5)*.294;
   beam([x1-1.17,-1.01,z],[x1+1.17,-1.01,z],.277,.13,shade(oak,.884+.16*r()));
  }
 }else{
  // Library meridian instrument: three intersecting brass orbits with
  // raised divisions and a charcoal cylindrical journal, all real geometry.
  shaft(0,1.586,1.37);
  const centre=3.047;
  for(let j=0;j<3;j++){
   const n=low?31:55,R=1.73-.184*j;
   const phi=[0,.79,-.47][j],psi=[.26,-.72,1.11][j];
   const pt=(k,t=1)=>{const a=k*tau/n,x=R*cos(a)*t,y=R*sin(a)*t;return [x*cos(phi)-y*sin(psi)*sin(phi),centre+y*cos(psi),x*sin(phi)+y*sin(psi)*cos(phi)]};
   for(let i=0;i<n;i++){
    beam(pt(i),pt(i+1),.11,.094,j===2?slate:copper,5);
    if(j===0&&i%3===0)beam(pt(i,.906),pt(i,1.039),.066,.16,bronze,5);
   }
  }
  beam([-.81,1.42,-.177],[.86,4.817,.21],.107,.094,copper,5);
  for(let j=0;j<9;j++){
   const y=i=>centre-.54*cos(PI*i/9),R=i=>max(.02,.54*sin(PI*i/9));
   turn(y(j),R(j),y(j+1),R(j+1),shade(slate,.84+.26*r()),2);
  }
 }
}
function reef(K,s,x,y,w,d,drop,phase){
 const {B,T,road,frame,low}=K;
 const F=frame(T,road(s,x,y),phase*.34),N=low?20:30,bands=low?5:8;
 // The ledge really is perforated: separate bridge/rim, two cliff legs
 // and a dark underside on either side of an asymmetric opening.
 const face=(i,j,z)=>{
  const t=i/N,v=j/bands,p=2*t-1,offset=.13*sin(t*9+phase)+.043*sin(t*21-phase);
  const shelf=drop*(.073*sin(5.5*t+phase)+.026*cos(19*t+phase));
  const arch=drop*(.16+.73*abs(p)**1.39+.062*sin(t*8.8+phase));
  const slope=sin(v*PI)*(.083*sin(i*.58+phase)+.059*cos(i*1.19-j*.91));
  const depth=d*(.45+.5*sin(t*PI))*(.93-.31*v+.096*sin(14*t+2*phase)+slope);
  return F(w*(p+.12*v*(p+.3)+offset*.36),shelf-arch*v,z*depth+w*(.067*v-.032*t+offset*.14));
 };
 for(let i=0;i<N;i++)for(let j=0;j<bands;j++){
  for(const side of [-1,1]){
   const col=shade([.542,.512,.425],(.889+.082*sin(.74*i+phase)+.12*cos(j*1.13))*(j===0?.89:1));
   B.quad(face(i,j,side),face(i+1,j,side),face(i+1,j+1,side),face(i,j+1,side),j===0?moss:col, j===0?3:6);
   if(j===bands-1&&side===1)B.quad(face(i,j+1,side),face(i+1,j+1,side),face(i+1,j+1,-side),face(i,j+1,-side),shadow,6);
   if(j===0&&side===1)B.quad(face(i,j,side),face(i+1,j,side),face(i+1,j,-side),face(i,j,-side),shade(moss,.786+.19*cos(i*.431)),3);
  }
  if(i===0||i===N-1){const k=i===0?0:N;B.quad(face(k,j,1),face(k,j+1,1),face(k,j+1,-1),face(k,j,-1),ash,6);}
 }
 for(const t of [.11,.19,.36,.77,.88]){
  const a=face(Math.round(N*t),0,1);const h=.52+1.59*abs(sin(16*t+phase));
  B.beam(a,a.clone().add(new T.Vector3(-.24,h*2.11,.166)),.121,.119,oak,1);
  for(let i=0;i<8;i++){
   const v=i*tau/8,l=h*.35,at=t=>a.clone().add(new T.Vector3(l*cos(t),h*.86,l*sin(t)));
   B.tri(at(v),at(v+tau/8),a.clone().add(new T.Vector3(-.24,h*2.51,.14)),moss,3);
  }
 }
}
export function* skyPilgrims(ctx,K){
 const here=a=>a>=ctx.start&&a<ctx.start+ctx.length;
 for(const [at,mode] of marked)if(here(at)){
  terrace(K,ctx,at-ctx.start,mode,random(hash(2877281^at)));yield;
 }
 for(const [at,x,y,w,d,h,phase] of reefs)if(here(at)){reef(K,at-ctx.start,x,y,w,d,h,phase);yield;}
}
