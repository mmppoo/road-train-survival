// Shaped terrain shoulders independent of road physics. Each profile has a
// different strike/dip/stand-off, including flat water and built-up districts.
// Inputs are zone-local station and true horizontal metres (not chunk UVs).
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,t)=>{const q=sat((t-a)/(b-a));return q*q*(3.-2.*q);};
const {abs,exp,sin,cos}=Math;
// Upthrown shoulder / facing valley / ridge interval / roll scale / setback / entry shoulder flank.
const P={
  night:[8.3,3.6,190,1.17,5.1,-1],snow:[10.1,5.2,201,1.25,4.7,-1],
  rain:[2.4,.67,205,.74,21.6,1],wasteland:[9.8,3.8,154,1.33,4.3,-1],
  city:[.55,.36,192,.72,32.5,1],mines:[8.7,4.1,178,1.22,4.4,1],
  volcanic:[9.9,3.44,174,1.29,4.9,1],salt:[2.46,.56,147,.88,9.3,-1],
  wetland:[2.18,1.33,197,.97,8.2,-1],forest:[10.91,5.8,217,1.17,4.5,-1],
  upland:[12.4,7.24,248,1.02,4.2,1],cyberpunk:[.88,.48,214,.87,51.2,1],
  alien:[10.1,3.59,201,1.23,7.6,-1],otherworld:[12.9,8.71,223,1.11,5.2,-1]
};
export function spatialFormation(zone,s,x,e){
 const q=P[zone.id];
 if(!q||e<q[4]||e>332)return 0;
 const [amp,valley,period,slope,from,entry]=q,side=x<0?-1:1;
 const seed=zone.seed*.000001913;
 const f0=sin(s/(period*.77)+seed),f1=cos(s/(period*1.61)+seed*.73);
 const roll=.60*f0+.40*f1, flank=.54*roll+.27*sin(s/420+seed*.22);
 const arrive=smooth(-54,17,s)*(1.-smooth(390,714,s));
 // Avoid twice-staged mound ramps near join boundaries. The older biome
 // height blend remains the continuous reference at s=0 exactly.
 const gate=(.79+.21*sin(s/118+seed)**2)*(1.-.82*smooth(zone.length-565,zone.length-81,s));
 const f=(1.-arrive)*flank+arrive*entry*.87;
 const strike=e-from-(3.2+1.8*f1)*sin(s*.0167*slope+seed+side*.84)-
                 (3.1+row(f0))*sin(s*.0082+side*.34)*smooth(2.,23.,e-from);
 const face=smooth(.5,9.7,strike),broad=(1.-smooth(28.,89.,strike)),tail=smooth(32,68,e)*(1.-smooth(164,332,e));
 const g=.57+.30*sin(s*.0143+slope*x*.038+side*.71)+.13*cos(s*.038-x*.191);
 const bluff=face*broad*(.86+.22*g)*(.70+.30*smooth(6.,47.,e));
 const lip=(smooth(7.2,11.5,strike)-smooth(13.3,26.0,strike))*(.47+.53*g);
 const cross=.51+.49*side*f;
 const crest=amp*((cross*bluff+.31*cross*lip)-(.70-cross)*.23*face*broad);
 const gorge=-valley*(.55-.48*side*f)*smooth(5,23,e-from)*(1.-smooth(38,89,e-from));
 const separate=amp*tail*(.72+.23*cos(s*.0073+x*.024))*sin(1.11+s/(period*.63)-x*.0121+slope);
 const texture=amp*.07*face*broad*(sin(s*.411+x*.71+seed)*sin(x*.589-s*.072)+.40*cos(s*.281-x*.66));
 const w=vistas[zone.id];let reveal=0;
 if(w&&s>-8&&s<670){
   const [rise,distance,hollow,wallSide]=w;
   const reveal0=smooth(-8,47,s)*(1.-smooth(172,391,s));
   const wFront=disturb(s,seed),top0=(wallSide===side?1:.19)*rise;
   const wedge=(e-from)-wFront;
   const brow=smooth(.8,7.8,wedge)*(1.-smooth(17.,39.,wedge));
   const ramp=smooth(28,103,e)*(1.-smooth(158,332,e))*(.84+.16*cos(.00621*s+side*1.17));
   const away=(reveal0+.19*smooth(87,211,s)*(1.-smooth(322,604,s)));
   const gutter=smooth(7.6,24,e)*(1.-smooth(39,87,e))*.86;
   reveal=away*(top0*brow+(wallSide===side?.71:.23)*distance*ramp-(wallSide===side?0:hollow)*gutter);
 }
 return gate*(crest+gorge+separate+texture)+reveal;
}
const row=x=>1.+x;
const disturb=(s,seed)=>.72+3.25*sin(s*.017-seed)+1.65*cos(s*.039+seed*.22);
const vistas={
 // Entry cut height, true backslope and downvalley opening, in metres.
 night:[2.7,21,5.1,-1],snow:[4.9,21,5.9,-1],wasteland:[4.6,17,6.1,1],
 mines:[3.7,16,5.8,-1],volcanic:[4.8,18,3.8,1],forest:[6.5,30,10.8,-1],
 upland:[6.1,34,11.1,1],alien:[5.5,31,6.4,-1],otherworld:[6.9,38,13.4,-1]
};
// Artistic weather, by physical surface. [bare-rock crease, vegetation,
// water-darkened pores, mineral bedding].
export const surfaces={
  coast:[0,0,0,0],night:[.61,.24,.55,.61],snow:[.48,.04,.66,.72],rain:[.49,.19,.98,.53],
  wasteland:[.98,.10,.22,.91],city:[.55,.09,.62,.44],mines:[.93,.18,.51,1.0],
  volcanic:[1.0,.028,.53,.86],salt:[.74,.014,.58,.83],wetland:[.35,.72,.91,.25],
  forest:[.40,.99,.64,.59],upland:[.52,.94,.27,.54],cyberpunk:[.55,.08,1.,.44],
  alien:[.94,.015,.43,.98],otherworld:[.48,.98,.34,.73]
};

// Deliberate gentle alignment through the natural opening. This preserves the
// long route's station metric, asphalt width, and geometric tie-ins, but moves
// the sight line through the bluff instead of ending on a straight vanishing
// dot. Bridges, cities, salt flats and the exact Coast Atlas are excluded.
const openingRoad={
  night:[-7.8,.82],snow:[9.7,1.16],wasteland:[9.54,-1.15],
  mines:[6.2,1.22],volcanic:[-7.75,.93],forest:[10.38,-1.9],
  upland:[-12.8,2.52],alien:[-8.9,1.17],otherworld:[9.47,-2.23]
};
export function shapedArrival(id,s,xyz){
 const q=openingRoad[id];
 if(!q||s<14||s>456)return xyz;
 const step=smooth(14,163,s)*(1.-smooth(186,456,s));
 const retreat=smooth(29,171,s)*(1.-smooth(187,439,s));
 return {x:xyz.x+q[0]*step,y:xyz.y+q[1]*retreat,w:xyz.w};
}
