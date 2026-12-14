// Geography on the absolute atlas metre, deliberately independent of
// rendering sections. The short original coastline is a literal plateau
// in these curves: no edits can bleed through its visible horizon.
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const t=clamp(v);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
// Belt centers. Facies: mountain uplift, folded-world amplitude, valley
// population, deep woodland, water discharge, sheer-rock meander.
const profiles=[
 [0,      0,1,  1,   1,   .96, 0],
 [3800,   0,1,  1,   1,   .96, 0],
 [6800,  26,1.18,.38,.94,.71,-22], // rain-fed valley and falls
 [11200, 35,1.11,.22,.96,.76,-18],
 [17300,-69,.65,.73,.58,.23, 29], // harbour
 [20700,-76,.48,.61,.71,.21, 36],
 [27500,-85,.42,.12,.36,.08, 69], // salt sheds and flats
 [31600,-69,.42,.12,.38,.08, 75],
 [36700, 12,1.28,.22,.67,.31,-27], // dry slate walls
 [40900, 42,1.18,.15,.83,.34,-43],
 [45800,  4,.83,.30,.63,.23, -6],
 [50500,-33,.57,.34,.54,.14, 38], // oats, windmills, terrace breaks
 [55800, 10,.94,.19,.58,.30, -5],
 [60700, 51,1.15,.10,.52,.26,-37], // lighthouse headland
 [65300, 26,1.18,.15,.68,.31,-18],
 [72300,-58,.72,.12,.46,.17, 52], // wave-cut arch and dry bluff
 [76100,-26,.79,.11,.42,.15, 37],
 [80200,-40,.71,.26,.73,.27, 33],
 [85500,-49,.62,.89,1.05,.23, 31], // vineyards and red roof port
 [89700,-30,.78,.53,.87,.28, 16],
 [95400, 45,1.17,.11,.53,.38,-48], // black cliffs, some thin trickles
 [98900, 51,1.24,.09,.49,.39,-44],
 [103100,31,1.06,.14,.64,.35,-15],
 [106800,38,1.04,.19,.59,.25,-18],
 [110000,38,1.04,.19,.59,.25,-18]
];
export function coastStyle(distance,field){
  if(distance<=3800)return profiles[0][field];
  for(let i=2;i<profiles.length;i++){
    const a=profiles[i-1],b=profiles[i];
    if(distance<=b[0])return lerp(a[field],b[field],ease((distance-a[0])/(b[0]-a[0])));
  }
  return profiles.at(-1)[field];
}
function hash(n){
  n=Math.imul(n^(n>>>16),0x21f0aaad);
  n=Math.imul(n^(n>>>15),0x735a2d97);
  return ((n^(n>>>15))>>>0)/4294967296;
}
const bell=(d,p,w)=>Math.exp(-(((d-p)/w)**2));
export function settlement(distance){
  const p=coastStyle(distance,3),cell=1283,i=Math.floor(distance/cell);
  let hub=0;
  for(let k=i-1;k<=i+1;k++){
    const centre=k*cell+(hash(k+3261)*.68+.16)*cell;
    const width=57+222*hash(k*77-2582),mass=.47+hash(k*4121+532)*.49;
    hub=Math.max(hub,mass*bell(distance,centre,width));
  }
  // Unlike a strip of uniform suburbs, dense groups are associated with
  // the two actual ports and small alternating hill-side hamlets.
  const port=Math.max(.83*bell(distance,18600,531),.91*bell(distance,84900,671));
  const old=1-ease((distance-3800)/1900);
  return lerp(Math.max(.041+.117*p+(.26+.50*p)*hub,port),1,old);
}
export function drainages(lo,hi){
  const items=[];
  const add=(d,w,key)=>{if(d>lo&&d<hi)items.push({d,w,key});};
  for(let i=Math.floor(lo/931)-1;i<=Math.floor(hi/931)+1;i++){
    const d=i*931+95+690*hash(i*3137+43);
    const discharge=coastStyle(d,5);
    if(d<4135||(d>9160&&d<9660)||hash(i*541+981)>discharge*.99)continue;
    const big=hash(i*3811+974)>1-discharge*.84;
    const w=big?12.2+19.3*hash(i*18+57):2.3+9.7*hash(i*59-67);
    add(d,w,i);
    if(big){
      add(d-(19.2+19*hash(i*2461+197)),3.1+w*.28,i*3+881);
      if(hash(i*191+768)>.47)add(d+35.1+18*hash(i-122),3.8+w*.18,i*3+882);
    }
  }
  for(const [d,w] of [
    [9314,7],[9336,15],[9360,11],[9384,31],[9411,22],[9440,12],[9464,6],
    // A single bedrock drainage beside the western light, not a repeat
    // of the seven-fall amphitheatre in the early valley.
    [106957,4.2],[106984,19.5],[107015,6.7]
  ])add(d,w,Math.floor(d));
  return items.sort((a,b)=>a.d-b.d);
}
