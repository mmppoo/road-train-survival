// Salt Line: the wash cuts across the road rather than following a tile.
// Gates are absolute survey stations, including the old river and pan bypasses.
import {smooth} from '../world-route.js';
import {spatialFormation} from '../spatial-formation.js';
const {sin,cos,abs,max}=Math;
// start, crest, lip, end, direction, max depth, stand-off
const washes=[
 [0,61,445,808,-1,43,8],[1280,1700,2690,3400,1,35,13],
 [4350,5540,7270,8370,-1,47,14],[8650,9680,10790,12200,1,29,12],
 [13250,14160,16520,17510,-1,43,10],[17830,18690,21150,22040,1,62,9],
 [22830,23570,25000,25840,1,36,15],[27000,27810,31590,32800,-1,27,16],
 [43900,45270,47880,48300,-1,32,11],[48900,49600,51450,52200,1,61,8],
 [52500,53370,56300,57470,-1,54,12],[58900,60020,62230,62900,1,46,14],
 [63400,64830,67670,69200,-1,65,8],[69500,70160,71520,72240,1,41,13],
 [72800,73300,75590,76000,-1,68,11],[76280,77500,78550,78800,1,51,12],
 [79540,80420,84570,85200,-1,52,10],[85600,86300,88420,88910,1,36,14],
 [89300,90100,90900,91330,-1,28,10],[91570,92260,93900,94800,-1,28,12],
 [95100,95560,97190,98300,-1,50,9],[98500,99130,101050,102440,1,52,10],
 [103230,104100,106040,107190,-1,47,14]
];
const spans=new Array(109).fill(0).map((_,i)=>washes.filter(v=>v[0]<(i+1)*1000&&v[3]>i*1000));
function entry(s,e){
 const list=spans[Math.floor(s*.001)];
 if(list)for(let i=0;i<list.length;i++){
  const r=list[i];if(r[4]===e&&s>r[0]&&s<r[3])return r;
 }
}
export function mouth(s,e){
 const w=entry(s,e);
 return w?smooth(w[0],w[1],s)*(1-smooth(w[2],w[3],s)):0;
}
export function ravine(s,x,edge,h,zone){
 const e=x<0?-1:1,w=entry(s,e);
 if(!w||edge<2.8||edge>563)return h;
 const shear=sin(s*.0157+e),ebb=cos(s*.0073-1.5),fan=sin(s*.038+e*3);
 const lip=w[6]+2.32*shear+1.59*fan+.98*ebb;
 const d=edge-lip,wash=smooth(w[0],w[1],s)*(1-smooth(w[2],w[3],s));
 const channel=88+32*ebb-16*shear+40*sin(.0032*s+.34*e),delta=d-channel;
 const A=smooth(-3,10,d),B=smooth(13,42+8*shear,d),C=smooth(41,87+9*fan,d);
 const amp=w[5]*(.88+.17*ebb-.08*fan);
 const foot=-amp*(.24*A+.29*B+.23*C+.18*smooth(0,44,d)*(1-smooth(4,45,abs(delta))));
 const floor=foot+smooth(27,260,delta)*(amp*.86+31*shear)+smooth(9,100,d)*(4.3*sin(.071*d-.016*s)+3.7*fan+7*ebb);
 const mix=wash*smooth(2.8,lip+6,edge)*(1-smooth(225,560,edge));
 return h+mix*(floor-h-(zone?spatialFormation(zone,s,x,edge):0));
}
