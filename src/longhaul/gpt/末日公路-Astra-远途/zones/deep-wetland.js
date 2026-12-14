import {smooth,blendTint as mix} from './waterside-kit.js';
import {terrainContact} from './terrain-contact.js';
import {fenWorks,worksBuffer} from './deep-wetland-works.js';
import {fenGrowth} from './deep-wetland-growth.js';
const {abs,sin,cos,max,min}=Math;

// Alluvial compartments: creek width, levee height, rear lagoon, mature timber
// cover and seed-head colour. A bank may dry out while the other is still in
// flood. Each channel has its own station, not a per-section phase.
const districts=[
 [0,10,1.7, .80,.70,0xbfaa76], [8240,6,3.3,.36,.98,0x96a76c],
 [16230,15,1.2,.97,.32,0xc6af71], [25420,8,2.3,.40,.81,0xacb577],
 [35980,5,3.5,.54,.93,0xc89158], [44570,11,2.7,.62,.69,0xb5b277],
 [52860,17,1.8,1,.27,0xdabe80], [60315,8,1.8,.58,.60,0x9fba73],
 [68700,7,3.1,.35,.85,0xb4b773], [76216,13,1.4,.84,.31,0xd7a761],
 [85400,6,3.8,.43,.98,0xad9e63], [96400,14,1.7,.92,.53,0xd3a367],
 [106710,8,3.5,.56,.83,0x9cab71]
];
const profiles=new Map();
export function profile(s,f) {
 const k=s*2+(f<0?.392:0);
 const old=profiles.get(k);if(old!==undefined)return old;
 if(profiles.size>3072)profiles.clear();
 let j=0;while(j+1<districts.length&&s>districts[j+1][0])j++;
 const a=districts[j],b=districts[min(j+1,districts.length-1)],m=smooth(b[0]-1060,b[0],s);
 const v=i=>a[i]+(b[i]-a[i])*m;
 const water=.5+.32*sin(s*.0031+f*1.62)+.18*cos(s*.0094+f*2.63);
 const bend=.6*sin(s*.015+f*1.94)+.4*cos(s*.026+f*2.3);
 const span=v(1)*(.77+.6*water+.2*cos(s*.022-f));
 const axis=12+span*.67+5.2*bend+11*(1-water)**2;
 const back=59+17*sin(s*.0043+f*1.39)+8.5*bend;
 const width=(12+12*v(3))*(.87+.24*sin(s*.011+f*1.9));
 const surge=v(2)*(.69+.29*cos(s*.0053+f*2.3));
 const q={axis,span,back,width,surge,flood:v(3),woods:v(4),tint:mix(a[5],b[5],m),water};
 profiles.set(k,q);return q;
}
function depth(q,e){
 const fore=abs(e-q.axis)/q.span, ox=abs(e-q.back)/q.width;
 return min(fore,ox);
}
export function floodCut(s,e,f,base,old) {
 if(e<1.8)return old;
 const q=profile(s,f);
 let out=old+base;
 if(e<132){
  // Two meanders split and recombine. The nearly level capillary ledge
  // below the dune is only exposed in the lee of an inside bend.
  const ribs=.15*sin(s*.117+e*.76)+.11*sin(s*.18-e*.39);
  const d=depth(q,e)+ribs*.21;
  const step=smooth(.42,.98,d),marsh=smooth(.81,1.19,d);
  const bed=-2.53+2.51*step+.67*marsh+q.surge*smooth(1.11,1.82,d)+ribs;
  const mask=smooth(1.8,6.5,e)*(1-smooth(83,132,e));
  const blend=mask*(1-.58*smooth(1.02,1.87,d));
  out+=(bed-out)*blend;
  // Water-control basins, wet all the way below the pilings. They fade
  // into the existing ferry cuts without changing the global water datum.
  const basin=f===1?max(1-smooth(48,102,abs(s-102)),1-smooth(62,112,abs(s-102183))):
                     1-smooth(62,137,abs(s-56376));
  const apron=smooth(2.5,7.5,e)*(1-smooth(32,51,e))*basin;
  out+=(min(-2.41+.42*ribs,out)-out)*apron;
 }else{
  // Layered valley wall behind the still-water shelf, leaving gaps to
  // the sky in the broad basins. Broad enough for the distant mesh spacing.
  const ridge=312+74*cos(s*.0021+f*1.2);
  const folds=.56+.23*sin(s*.0067+e*.0273)+.21*cos(s*.0179-e*.013+f);
  const outer=.57+.24*sin(s*.00432+f*1.43)+.19*cos(s*.00901+e*.021);
  out+=smooth(132,226,e)*((11+33*q.woods)*folds*(1-smooth(4,160,abs(e-ridge)))+
       (48+58*q.woods)*outer*smooth(350,606,e)*(1-smooth(652,873,e)));
 }
 return out-base;
}
export function floodTint(s,e,f,c){
 const q=profile(s,f),d=depth(q,e),grain=.52+.24*cos(s*.11+e*.42)+.24*sin(s*.243-e*.81);
 const mud=mix(0x49443b,0x84705a,grain);
 const cap=mix(0x545c3c,mix(0x90945c,q.tint,.24),grain);
 const alluvial=mix(mud,cap,smooth(.67,1.46,d));
 return mix(c,alluvial,smooth(.46,4,e)*(1-smooth(89,153,e))*.84);
}
export function* fenRestoration(ctx){
 const contact=terrainContact(ctx.group,ctx.ground);
 // Sample the player's actual triangle instead of the (finer) analytic field.
 const root=(u,x,h=0)=>{
  const p=ctx.road(u,x),y=contact.sampleLocal(p.x,p.z,x<0?-1:1);
  if(!Number.isFinite(y))return ctx.ground(u,x,h);
  p.y=y+h;return p;
 };
 yield* fenGrowth(ctx,root,profile,worksBuffer);
 yield* fenWorks(ctx,root);
}
