// Weathered spines of the flooded tuff basin. Distances are route metres;
// each ring is embedded in the drawn bank, including the low-detail bank.
import {random,hash,smooth} from '../world-route.js';
import {mixGround} from './arid-models.js';
const {cos,sin,PI,min,max,abs}=Math;
const TAU=2*PI;
const sites=[
 // camera station, outer bank, mode (thermal gate / lower canyon / fanned sill)
 [55,1,0],[4957,-1,1],[11622,1,2],[17945,-1,0],[23735,-1,2],[28235,1,1],
 [34876,-1,0],[39320,1,2],[48418,1,1],[53931,-1,0],[58032,1,1],[61462,-1,2],
 [68692,1,1],[74901,1,2],[79594,-1,0],[82814,1,2],[88942,-1,1],[92345,1,0],
 [98296,-1,2],[103698,1,2],[106492,-1,0]
];
// Distinct strikes, with a break between the exposed foreshore and the main
// neck. Angles of the silhouette vary with the rising/falling road grade.
// [down route, lateral distance, radial spread, axial depth, crest, shear]
const outcrops=[
 [[26,10.4,2.4,3.4,2.8,.42],[37,14.6,3.7,4.8,3.5,.32],[58,17,3.2,4.7,3.3,-.61],
  [118,47,10,13,20,-1.8],[129,54,8.7,11,26,-1.4],[150,55,9.2,15,11,-1.1],
  [205,86,21,29,35,2],[233,102,16,19,33,5],[269,124,31,43,36,7],
  [355,80,20,31,42,5],[375,94,24,23,61,6],[419,112,23,47,55,7]],
 [[23,10,2.5,3.5,2.4,-.34],[32,11,3.2,4.3,3.2,-.27],[47,14,3.8,5.4,3.8,-.68],
  [80,46,11,17,8,-2.4],[106,52,8.1,10.9,19,-2.1],[117,57,7.1,15.1,23,-1.8],
  [178,47,13,16,12.1,2.1],[196,56,16,17,20,2.8],[209,72,17,25,16.7,2.9],
  [296,133,28,42,39,-6.4],[341,151,26,31,52,-4.8],[389,130,19,44,53,1.6]],
 [[21,8.3,1.6,2.4,1.45,.18],[29,8.8,1.65,2.9,1.92,.33],[35,9.9,1.8,3,1.88,.48],
  [96,46,8,10,18,1.5],[113,56,10,14,24,2.8],[124,62,11,16,19,2.6],
  [163,40,9,12,14,-2.3],[182,47,10,14,23,-1.8],[212,55,13,20,19,-1.3],
  [268,92,20,31,43,-1.3],[315,109,23,27,77,-4.5],[348,126,20,29,66,-5.6]]
];
const ashes=[
 [0x494853,0x625951,0x8c6d57,0xa88767,0x68534c,0xb59578],
 [0x4b4957,0x6a5d5a,0x93685a,0xab8d6d,0x665559,0xc8a577],
 [0x4b4545,0x664e47,0x876251,0xab8765,0x5d5152,0xc2a583]
];
// Interrupted cooling beds: bands fold into a rind, an undercut and a thin
// shale stratum, then end on a lopsided cap with a rounded spall lip.
function* neck(c,a,s,side,kind,index,t){
 const {road,start,snap,low}=c,u=s-start;
 const [ds,d,w,l,H,shear]=t;
 const small=w<5,far=w>18;
 const rng=random(hash((s*251+index*2971)^0x593abc));
 const N=low?(small?12:21):(small?25:far?49:39);
 const hue=ashes[kind],phase=TAU*rng(),ph=TAU*rng(),faceDip=(rng()-.5)*.27;
 const split=.41+.13*rng(),extra=.19+.075*rng();
 let level=[
   [0,1.04,0,.56],[.13,1.08,1,.63],[.26,1.026,0,.8],[split-.091,.939,1,.84],
   [split-.057,.93,2,.87],[split-.022,.86,0,.51],[split,.92,2,1.02],
   [split+.074,.908,1,.91],[split+extra-.04,.783,0,.68],[split+extra,.871,4,.96],
   [.827,.805,1,1],[.877,.769,2,1],[.902,.707,1,.78],[.938,.762,3,1.18],
   [.963,.675,2,1.07],[.985,.578,3,1.11],[1,.402,5,1.06],[1.012,.13,2,.98]
 ];
 if(low)level=level.filter((v,i)=>![2,4,7,11,15].includes(i));
 const center=road(u,side*d),seat=snap(u,side*d);
 // Ground-referenced toe, road-referenced backdrop and peak. If the wider
 // terrain is raised, the whole stack moves up rather than hanging mid-air.
 const neutral=min(center.y,seat.y),rise=H+.68*max(0,seat.y-center.y);
 const core=small?seat.y:(min(neutral,center.y-H*.19)-min(H*.24,4));
 const apex=small?seat.y+H:max(center.y+rise,seat.y+.46*H);
 const relief=apex-core,hi=apex+relief*.029;
 const peak=road(u-.16*l,side*(d+shear));peak.y=hi;
 const head=a.v(peak,hue[5],1.08,peak.x,peak.z);
 let prev=null;
 const irregularity=small?.72:1;
 for(let j=0;j<=N;j++){
  if(j!==0&&j%12===0)yield;
  const f=(j%N)/N,t=f*TAU;
  const dilation=.976+.123*sin(3*t+phase)+.074*cos(5*t+ph)+.049*cos(9*t+ph)+.019*sin(19*t+phase);
  const scallop=.87*sin(3*t+ph)+.52*cos(6*t+phase)+.18*cos(14*t+ph);
  const seam=abs(cos(6*t+ph+.31*cos(t*3+phase)));
  const notch=1-smooth(.041,.32,seam);
  const warm=clamp01(.41+.39*cos(3*t+ph)+.11*sin(9*t+ph));
  const row=[];
  let last;
  for(const [i,[b,r,k,gain]] of level.entries()){
   const angle=t+.071*b+.042*sin(b*6+phase);
   const fracture=abs(sin(9*t+.67*cos(3*t+ph)+phase+.37*sin(5*b+ph)));
   const abrade=.29*(1-smooth(.011,.32,fracture));
   const twist=1+(cos(t*12+.76*sin(11*b+ph))*.045+sin(19*t+b*13+ph)*.041-.118*notch-.27*abrade)*irregularity;
   const rad=r*dilation*twist;
   const sx=w*rad*cos(angle)+shear*b,sz=l*rad*sin(angle)-b*.16*l;
   const lateral=side*max(6.19,d+sx);
   const p=road(u+sz,lateral);
   const tilt=faceDip*(sx/w)*.57+.041*sz/l+.019*scallop+.008*sin(11*t+b*16+ph)+.009*cos(6*t+b*8);
   const lift=relief*b;
   p.y=core+lift+tilt*relief*smooth(.06,.42,b)*(1-.46*smooth(.92,1.02,b))-.029*notch*lift;
   if(!i)p.y=min(p.y,snap(u+sz,lateral).y)-min(3,.37*H)-.35;
   else if(i===1)p.y=min(p.y,snap(u+sz,lateral).y+.13*H);
   if(last&&i>2)p.y=max(last+.012,p.y);
   last=p.y;
   const tone=mixGround(hue[k],0x9c8875,.19*warm+(far?.16:.0));
   const shade=(gain+.12*warm)*(.68+.34*seam+.138*cos(t*9+ph)-.16*notch-.67*abrade+.07*sin(t*21+b*38+ph));
   row.push(a.v(p,tone,shade,p.x*.55+p.z,p.y+.37*p.z-.65*p.x));
   if(i&&prev)a.quad(prev[i-1],row[i-1],row[i],prev[i],side<0);
  }
  if(prev){if(side>0)a.tri(prev.at(-1),row.at(-1),head);else a.tri(prev.at(-1),head,row.at(-1));}
  prev=row;
 }
}
const clamp01=t=>max(0,min(1,t));
export function* volcanicLamellae(ctx,a){
 const {start,length,low}=ctx;
 for(const [origin,side,k] of sites){
  if(origin>=start+length||origin+470<start)continue;
  const hero=origin===55||origin===68692||origin===98296;
  const set=outcrops[k];
  for(const [i,part] of set.entries()){
   const s=origin+part[0];if(s<start||s>=start+length)continue;
   if(!hero&&(i===2||i===5||i===7||i===9))continue;
   if(low&&i===2)continue;
   yield* neck(ctx,a,s,side,k,i,part);
   // Smaller vertical splinters cooled at the face of the main flow;
   // each has its own burial, diameter, roof pitch and mineral layers.
   if(hero&&i>=3&&i<11){
    const [ds,x,w,l,h,dip]=part;
    const limbs=low?2:(i===4||i===7?5:3);
    for(let j=0;j<limbs;j++){
     const q=(j+.37)/limbs,r=hash(s+j*31)/4294967296;
     const rock=[0,max(7.7,x-w*(.67+.29*r)),w*(.114+.29*r),l*(.2+.16*r),h*(.24+.54*r),dip*(.45+.48*r)];
     yield* neck(ctx,a,s+(.4+q*-1.24)*l,side,k,i*17+j,rock);
    }
   }
   yield;
  }
 }
}
