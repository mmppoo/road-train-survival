import {highlandRoad,highlandLand} from './highland-field-fit.js';
import {spatialFormation,shapedArrival} from './spatial-formation.js';
import {depthLandform} from './depth-landform.js';
// Metres are the simulation unit. The path's longitudinal coordinate is -s,
// hence every section marked 108 km spans >=108 km of actual 3D travel.
export const CHUNK=384;
export const ZONE_METRES=108000;
export const TRANSITION=648;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{
  const t=clamp((x-a)/(b-a),0,1);
  return t*t*(3-2*t);
};
export function hash(x){
  x|=0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
  return (x^(x>>>16))>>>0;
}
export function seedText(id){
  let n=0x811c9dc5;
  for(let i=0;i<id.length;i++)n=Math.imul(n^id.charCodeAt(i),0x01000193);
  return hash(n);
}
export function random(s){
  let state=s|0;
  return ()=>{
    state=(state+0x9e3779b9)|0;
    return hash(state)/4294967296;
  };
}
export function noise(s,cell,seed){
  const u=s/cell,k=Math.floor(u),t=u-k,z=t*t*t*(t*(t*6-15)+10);
  const pair=j=>hash(Math.imul(j,0x9e3779b1)^seed)/2147483648-1;
  return mix(pair(k),pair(k+1),z);
}
// Field proportions change independently across dozens of kilometres; terrain
// and the road never reuse a saved chain or a tiled strip to acquire distance.
// [earth fraction, mineral/aggregate, tar weathering, lane-paint life].
// Stage overrides use a named family or a numeric array; geometry centre
// and width remain unchanged. Custom materials can ignore the color style.
const roadFamilies={
  shore:[.82,.67,.24,.24], hill:[.89,.67,.29,.34], forest:[.63,.92,.43,.53],
  basalt:[.26,1.13,.76,.71], quarry:[.48,1.03,.57,.69],
  urban:[.10,.71,.92,.91], desert:[.27,.83,.95,.72],
  salt:[.08,.57,.34,.75], snow:[.15,.60,.39,.70], wet:[.12,.69,.61,.83],
  night:[.13,.68,.64,.84]
};
const defaults={coast:'shore',upland:'hill',forest:'forest',volcanic:'basalt',mines:'quarry',
  city:'urban',wasteland:'desert',salt:'salt',snow:'snow',wetland:'wet',rain:'wet',night:'night'};
const surfaceStyle=z=>Array.isArray(z.roadStyle)?z.roadStyle:roadFamilies[z.roadStyle??defaults[z.id]]??roadFamilies.urban;
const defaultColor={sky:0x48699f,horizon:0xb9c3cf,fog:0x7e93ad,ground:0x83875f,shoulder:0x958874,asphalt:0x50545c,lane:0xdfcc9c};
export function worldFor(modules){
  let total=0;
  const zones=modules.map((m,i)=>{
    const spec=m.spec;
    if(!Number.isInteger(spec.length)||spec.length<100000)throw new Error('Each zone needs at least 100,000 metres: '+spec.id);
    const seed=Number.isFinite(spec.seed)?hash(spec.seed):seedText(spec.id);
    const zone={...spec,seed,index:i,t0:total,t1:total+spec.length,count:Math.ceil(spec.length/CHUNK),
      palette:{...defaultColor,...spec.palette},module:m};
    total=zone.t1;
    return zone;
  });
  const locate=d=>{
    if(d<0)return zones[0];
    if(d>=total)return zones.at(-1);
    let lo=0,hi=zones.length;
    while(lo+1<hi){
      const m=(lo+hi)>>1;
      if(d<zones[m].t0)hi=m;else lo=m;
    }
    return zones[lo];
  };
  function blends(d){
    const z=locate(d);
    if(z.index>0&&d<z.t0+TRANSITION)return [zones[z.index-1],z,smooth(z.t0-TRANSITION,z.t0+TRANSITION,d)];
    if(z.index+1<zones.length&&d>z.t1-TRANSITION)return [z,zones[z.index+1],smooth(z.t1-TRANSITION,z.t1+TRANSITION,d)];
    return [z,z,0];
  }
  function shape(d,z){
    const seed=z.seed,k=z.curvature??1,v=z.elevation??1;
    const n=(p,s)=>noise(d,p,seed^s);
    const x=k*(104*n(2837,11137)+37*n(687,9127)+10.1*n(187,6193)+2.4*n(69,7003));
    const y=(z.baseElevation??10)+v*(36*n(3407,1071)+16*n(1047,38083)+4.55*n(263,7217)+.68*n(91,33191));
    const w=(z.halfWidth??4.65)+.24*n(917,5327)+.065*n(109,3521);
    const nominal={x,y,w:clamp(w,2.05,12)};
    const s=d-z.t0;
    const native=z.module.roadShape?.({s,nominal,noise:n,zone:z})??nominal;
    const baseline=shapedArrival(z.id,s,native);
    return z.id==='upland'?highlandRoad(s,baseline):baseline;
  }
  // These engineered highway transitions begin well before the bridge /
  // mirror-facing basin. Keep horizontal and palette handoffs as originally
  // designed. A finite C1 cubic ties the two actual road tangents instead
  // of lowering the deck in the first few hundred metres of the next scene.
  function heightLink(fromId,toId,endsBefore){
    const old=zones.find(z=>z.id===fromId),next=zones.find(z=>z.id===toId);
    if(!old||!next||old.t1!==next.t0)return null;
    const boundary=next.t0,b=boundary-endsBefore;
    const get=(d,z)=>shape(d,z).y,tangent=(d,z)=>(get(d+.5,z)-get(d-.5,z));
    const end=get(b,next),dyEnd=tangent(b,next);
    let best;
    for(let startBefore=2450;startBefore<=3520;startBefore+=19){
      const a=boundary-startBefore,h=get(a,old),dy=tangent(a,old),run=b-a,ds=(end-h)/run;
      let worst=0;
      for(let j=0;j<=40;j++){
        const u=j/40;
        const slope=dy*(3*u*u-4*u+1)+ds*(6*u-6*u*u)+dyEnd*(3*u*u-2*u);
        worst=Math.max(worst,Math.abs(slope));
      }
      const score=worst+.000003*startBefore+.021*Math.max(0,dy);
      if(!best||score<best.score)best={a,b,h,end,dy,dyEnd,run,next,score,boundary,worst,from:fromId,to:toId};
    }
    return best;
  }
  const gradeLinks=[heightLink('snow','rain',132),heightLink('volcanic','salt',156),heightLink('forest','upland',-712)].filter(Boolean);
  function bridgeHeight(d,link){
    if(d>=link.b)return shape(d,link.next).y;
    const u=clamp((d-link.a)/link.run,0,1),u2=u*u,u3=u2*u;
    return (2*u3-3*u2+1)*link.h+(u3-2*u2+u)*link.dy*link.run+
      (-2*u3+3*u2)*link.end+(u3-u2)*link.dyEnd*link.run;
  }
  function pose(d){
    const [a,b,t]=blends(d),p=shape(d,a);
    if(a!==b){
      const q=shape(d,b);
      p.x=mix(p.x,q.x,t);p.y=mix(p.y,q.y,t);p.w=mix(p.w,q.w,t);
    }
    for(const link of gradeLinks)if(d>=link.a&&d<=Math.max(link.b,link.boundary+TRANSITION)){
      p.y=bridgeHeight(d,link);break;
    }
    return p;
  }
  function nativeTerrain(zone,d,x,base,w){
    const edge=Math.max(0,Math.abs(x)-w),seed=zone.seed;
    const s=d-zone.t0;
    const nd=(u,f,z=0)=>noise(u+zone.t0,f,seed^z);
    if(zone.module.terrainHeight){
      const raw=zone.module.terrainHeight({s,x,edge,base,noise:nd,zone});
      if(!Number.isFinite(raw))throw new Error('Invalid terrain height: '+zone.id+' at '+s);
      const baseField=raw+spatialFormation(zone,s,x,edge)+depthLandform(zone,s,x,edge,base,raw);
      return zone.id==='upland'?highlandLand(s,x,edge,base,baseField,nd):baseField;
    }
    // Default hill profile for uncustomized zones. Doesn't force every biome
    // into a valley; the sign & amplitude of the roadside plateau are seeded.
    const q=zone.terrainScale??1,sw=x<0?-1:1;
    const roll=nd(s+x*.420,176,2017),fall=nd(s-sw*113+x*.240,437,4217);
    const thigh=nd(s+x*.220,1967,9187);
    return q*(edge*(.41*fall-.11)*Math.exp(-edge*.006)+
      smooth(0,169,edge)*(21*roll+52*thigh+10*nd(s+x*.74,711,551))+
      Math.min(8,edge*.12)*(nd(s+x*.73,36,571)+.43*nd(s-x*1.23,18,151)))+spatialFormation(zone,s,x,edge);
  }
  function groundHeight(d,x,at=pose(d)){
    const [a,b,t]=blends(d),edge=Math.max(0,Math.abs(x)-at.w);
    if(edge<=0)return at.y-.031;
    const h=nativeTerrain(a,d,x,at.y,at.w);
    const out=a===b?h:mix(h,nativeTerrain(b,d,x,at.y,at.w),t);
    return at.y-.031+smooth(0,7.2,edge)*out;
  }
  function pavement(d){
    const [left,right,t]=blends(d),a=surfaceStyle(left),b=surfaceStyle(right);
    return a.map((v,i)=>mix(v,b[i],t));
  }
  const edgeWidth=(d,side,w,style)=>{
    const earth=(style??pavement(d))[0];
    const active=smooth(.19,.78,earth);
    const jagged=(.108*noise(d,24.1,side===1?8053:12637)+.048*noise(d,6.74,side===1?499:573))*active;
    return w+jagged;
  };
  const crown=(x,d,w,style)=>{
    const t=clamp(Math.abs(x/w),0,1),material=style??pavement(d);
    const rut=Math.exp(-((t-.50+.033*noise(d,49,15619))**2)/.016);
    const plough=.041+material[0]*.078;
    return .035+plough*(1-t*t)*(1+.11*noise(d,97,8311))-.034*material[0]*rut*(1-t);
  };
  function grade(d,span=1){
    const a=pose(d-span),b=pose(d+span);
    return {dx:(b.x-a.x)/(2*span),dy:(b.y-a.y)/(2*span)};
  }
  const nominalStep=(d,speed,dt)=>{
    const {dx,dy}=grade(d);
    return speed*dt/Math.hypot(1,dx,dy);
  };
  const section=(z,index)=>{
    const start=index*CHUNK,globalStart=z.t0+start,length=Math.min(CHUNK,z.length-start);
    const position=index>=z.count?z.length+(index-z.count)*CHUNK:start;
    const span=index<0||index>=z.count?CHUNK:length;
    return {key:z.index+":"+index,zone:z,index,start:position,globalStart:z.t0+position,length:span,
      seed:hash(z.seed^Math.imul(index,0x51ed2705)^Math.imul(z.index+1,0x165667b1))};
  };
  function chunkAt(d){
    const z=locate(d);
    if(d>=total)return section(z,z.count+Math.floor((d-total)/CHUNK));
    return section(z,Math.floor((d-z.t0)/CHUNK));
  }
  function neighbour(sec,sign){
    const {zone:z,index:i}=sec,n=i+sign;
    if(n<0&&z.index>0)return section(zones[z.index-1],zones[z.index-1].count-1);
    if(n>=z.count&&z.index+1<zones.length)return section(zones[z.index+1],0);
    const other=section(z,n);
    if(n>=z.count){
      // Continue the visual landscape beyond the destination. It is not
      // drivable nor counted, and the shortened final chunk ends exactly.
      other.start=z.length+(n-z.count)*CHUNK;
      other.globalStart=z.t0+other.start;
      other.length=CHUNK;
    }
    return other;
  }
  function windowFor(d,before=2,after=8){
    const current=chunkAt(clamp(d,0,total-.00001)),out=[current];
    let left=current,right=current;
    for(let i=0;i<before;i++){left=neighbour(left,-1);out.unshift(left);}
    for(let i=0;i<after;i++){right=neighbour(right,1);out.push(right);}
    return out;
  }
  return {zones,total,locate,blends,pose,groundHeight,crown,pavement,edgeWidth,gradeLinks,grade,section,chunkAt,neighbour,windowFor,nominalStep};
}
