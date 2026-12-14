import {rainSpillwayGlint} from './storm-spillway-lamp.js';
import {smooth,wind} from './waterside-kit.js';

// All positions use the shared zone world's absolute road or terrain. Nothing
// follows the viewing ray. The renderer gives these cues a bounded depth pass.
function slant(ctx,spot,span,dir,l,w,rgb,opacity){
 const {emit,ground,s}=ctx,{at,side}=spot;
 const d=at-s,env=smooth(span[0],span[1],d)*(1-smooth(span[2],span[3],d));
 if(env<.01)return 0;
 const to=ground(at,side,.24),[dx,dy,dz]=dir;
 if(Number.isFinite(spot.floor))to.y=Math.max(spot.floor,to.y);
 const from=to.clone();
 const m=l/Math.hypot(dx,dy,dz);
 from.x+=dx*m;from.y+=dy*m;from.z+=dz*m;
 emit({from,to,radius:w,color:rgb,density:opacity*env});
 return env;
}
export function nightCues(ctx,sites){
 const {s,road,emit,low,zone}=ctx;
 const entries=sites.map((at,k)=>[at-s,at,k]).filter(([d,at])=>d>3.0&&d<48.1)
  .sort((a,b)=>Math.abs(a[0]-23)-Math.abs(b[0]-23));
 if(entries.length){
   const [d,s0,k]=entries[0],side=k%2?1:-1,af=smooth(3.4,10.0,d)*(1-smooth(28.,47.4,d))*smooth(8.,189.,s);
   // A real eave floodlight designed to throw across the cold traffic
   // edge toward the forecourt. The glazing recess remains a separate,
   // diffuse pool, so a black-blue background frames the visible air.
   const a=s0-7.22,wide=zone.halfWidth??4.72;
   emit({from:road(a,side*7.60,4.281),to:road(a+12.01,side*(wide-.27),.12),
     radius:[.17,2.92],color:[.998,.736,.479],density:.227*af});
   if(!low){
    const j=s0+2.75,from=road(s0,side*7.34,3.271);
    from.z-=2.75;
    emit({from,to:road(j+5.22,side*7.19,-.036),
      radius:[.13,1.74],color:[1.,.694,.392],density:.22*af});
   }
   return;
 }
 const gaps=[{at:1640,side:27},{at:47611,side:-31},{at:68397,side:-27},{at:80474,side:23},{at:103437,side:-23}];
 for(const gap of gaps)if(slant(ctx,gap,[15,38,102,152],[.355,.240,-1.],57,[.85,2.53],[.53,.69,.91],.115))break;
}
export function rainCues(ctx,squall){
 const {s,zone,road,emit,low}=ctx;
 const physicalSpillway=rainSpillwayGlint(ctx,squall);
 const wet=smooth(.39,1.09,squall.amount),boundary=smooth(18,243,s)*(1-smooth(zone.length-307,zone.length-46,s));
 if(wet<.12||boundary<.027)return;
 const candidates=[];
 for(let k=Math.ceil((s+3.8-12)/29);k*29+12<s+44;k++){
  const u=k*29+12,d=u-s,keep=wind(Math.floor(k/8),19);
  for(const side of [-1,1]){
   if(keep>.59&&k%2===0&&side===-1)continue;
   const facing=side*((k%2)*2-1);
   candidates.push({u,d,side,score:Math.abs(d-18.7)+(facing>0?0:.97)});
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const {u,d,side} of candidates.slice(0,(low?1:2)-(physicalSpillway?1:0))){
  const edge=(zone.halfWidth??5.04)-1.23;
  const from=road(u-.12,side*edge,6.525),to=road(u+10.89,side*(edge-2.17)+squall.cross*.108,.076);
  const patch=smooth(3.9,10.2,d)*(1-smooth(27.,43.9,d));
  // Long lens throw along traffic, not a vertical cone above a bright pool.
  // The endpoint remains on the crown, within the lamp's native road bay.
  emit({from,to,radius:[.199,3.11],color:[1.,.714,.425],density:.317*(.37+.63*wet)*patch*boundary});
 }
}
export function saltCues(ctx){
 const sites=[{at:867,side:16.8},{at:4542,side:20.6},{at:20185,side:-21.2},
  {at:60296,side:17.7},{at:102321,side:-18.4}];
 for(const spot of sites)if(slant(ctx,spot,[16,43,104,161],[-.38,.211,-1.],73.,spot.at===867?[1.83,3.49]:[1.52,2.83],[.887,.789,.677],spot.at===867?.163:.115))break;
}
export function wetlandCues(ctx){
 const spots=[{at:1121,side:-16.3,floor:.126},{at:3673,side:-18.56,floor:.126},{at:11018,side:-15.72,floor:.126},
  {at:47238,side:13.6,floor:.126},{at:68404,side:-17.85,floor:.126},{at:91736,side:17.1,floor:.126}];
 for(const cue of spots){
  const a=slant(ctx,cue,[12,39,86,133],[.54,.139,-1.],65,[.68,3.0],[.98,.802,.582],.169);
  if(!a)continue;
  if(!ctx.low)slant(ctx,{at:cue.at+12.1,side:cue.side*1.39,floor:cue.floor},[16,43,87,149],[.54,.139,-1.],58,[.46,2.24],[.88,.753,.591],.102*a);
  break;
 }
}
