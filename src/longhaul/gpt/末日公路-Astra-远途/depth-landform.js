// Actual mid-distance landform, evaluated in station/lateral metres. It passes
// underneath all ground-sampled meshes. The road, road verges, old opening
// and the limiting water level are never altered here. Transverse tiers are
// softer on the grass maps, which already have strong depth of their own.
const sCurve=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const {sin,cos,max,min,abs,PI}=Math;
const zonePlan={
 // foot band, scarp centre, cut, crest, back range, dip, longitudinal grouping, land species
 coast:[65,125,4.9,13.9,22, .19,681,3],
 night:[33,70,6.1,15.6,31,-.17,553,2],
 snow:[39,91,7.2,19.4,32,.25,816,2],
 rain:[47,83,2.2, 7.2,17,-.17,444,3],
 wasteland:[30,76,6.2,21,23,.19,567,0],
 city:[94,122,2.5,5.1,7.2,-.11,709,4],
 mines:[27,76,7.7,18.8,26,-.21,489,0],
 volcanic:[31,75,8.1,23.6,34,.19,709,1],
 salt:[82,129,1.1,5.8,13,.11,687,4],
 wetland:[67,113,1.7,3.3,7,-.12,653,4],
 forest:[41,90,3.6,8.7,15,.27,773,2],
 upland:[51,116,2.6,10.1,20,-.19,997,2],
 cyberpunk:[96,130,1.5,3.3,9.1,.11,726,4],
 alien:[37,89,9.8,17.6,30,.38,658,1],
 otherworld:[53,108,4.6,12.4,23,-.29,805,2],
};
const softWave=(u,k)=>.61*sin(u)+.27*cos(u*1.47+k)+.12*sin(u*2.13-k*.23);
const bump=(a,b,c,d,v)=>sCurve(a,b,v)*(1-sCurve(c,d,v));
export function depthLandform(z,s,x,e,base,raw){
 const q=zonePlan[z.id];
 if(!q||e<q[0]||e>=732||s<0||s>=z.length||(z.id==='coast'&&s<=2440))return 0;
 const [start,centre,gouge,crest,ridge,dip,period,type]=q;
 const sd=x<0?-1:1,phase=(z.seed%6769)*.003053+sd*.77,
   u=(s/period)*2*PI+phase,
   trend=softWave(u,phase),
   seam=sd*e;
 const gate=sCurve(0,235,s)*(1-sCurve(z.length-520,z.length-20,s));
 const coastLock=z.id==='coast'?sCurve(2440,3250,s):1;
 const reach=sCurve(start,start+13.7,e);
 // The inner drainage and shoulder crest shift in plan. An overlapping
 // second higher land mass has a different bearing and a sliced saddle.
 // On real metre grids these curves move at different rates while riding.
 const twist=sd*(.11*sin(u*.57+sd*.9)*e+dip*.575*seam),
   shift=16.2*trend+7.6*sin(u*2.31+sd*.95)+twist;
 const cp=e-centre-shift,
   shallow=bump(-46,-34,-19,-3,cp),
   crown=bump(-21,-6,19,65,cp);
 const saddle=sCurve(.13,.74,softWave(u*.88+e*.012+2.2,-phase)+.21);
 const folded=softWave(u*.71-e*.011,phase*.78);
 const spaced=bump(69,113,215,366,cp)*(0.47+.53*saddle);
 const uphill=(.49+.51*sCurve(-.85,.72,.66*trend+.32*cos(u*1.16+sd*1.18)));
 const striae=.63*sin(s*.0552+seam*.174+phase*2.7)+.23*cos(s*.033-seam*.079)+.14*cos(s*.080+seam*.21);
 let dipCut,edge,far;
 switch(type){
  case 0: // sedimentary scarps, genuinely stepped with weathered risers
   dipCut=shallow*gouge*(.76+.20*cos(u*.76+e*.021));
   edge=crest*uphill*(crown*(.66+.21*bump(-3,2,10,17,cp))+.18*bump(16,20,32,45,cp));
   far=ridge*spaced*(.78+.24*folded)+1.08*striae*crown;
   break;
  case 1: // transverse lava/skree lobes with a broken crown
   dipCut=shallow*gouge*(.66+.32*sin(u*.57+sd*1.36)**2);
   edge=crest*uphill*crown*(.81+.19*striae);
   far=ridge*spaced*(.77+.23*folded)+2.3*crown*striae;
   break;
  case 2: // glacial drift / rounded hills behind the shoulder
   dipCut=shallow*gouge*(.71+.26*uphill);
   edge=crest*crown*(.52+.48*uphill);
   far=ridge*spaced*(.70+.26*folded);
   break;
  default: // water-facing ledges and distant low spoil
   dipCut=.76*gouge*shallow;
   edge=crest*crown*(.54+.46*uphill);
   far=ridge*spaced*(.57+.31*folded);
 }
 const absolute=base+raw;
 const water=z.id==='coast'||z.id==='rain'?sCurve(2.7,13.4,absolute):
   z.id==='wetland'||z.id==='salt'?sCurve(.65,4.8,absolute):
   z.id==='upland'?sCurve(-1.6,5.3,raw):1;
 const cap=(1-sCurve(407,700,e))*water*reach*gate*coastLock;
 return cap*(edge+far-dipCut);
}
