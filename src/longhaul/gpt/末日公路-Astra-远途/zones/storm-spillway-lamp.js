import {smooth} from './waterside-kit.js';

// A single abandoned pump apron where the deep squall first opens up at
// 15.15 km. The same coordinates describe masonry, lamp and visible air.
const site={at:15189.6, side:-1, socketX:11.42, lampY:5.05, footX:14.8, pitch:.21, poleBack:1.63,
  receiverS:17.55, receiverX:8.18, receiverH:.75};
export const rainSpillwayStation=site.at;
export function rainSpillwayGlint({s,road,emit},storm){
 const lead=site.at-s, w=smooth(6,17,lead)*(1-smooth(53,79,lead))*smooth(.46,.98,storm.amount);
 if(w<.016)return false;
 const from=road(site.at,site.side*site.socketX,site.lampY);
 const to=road(site.at+site.receiverS,site.side*site.receiverX,site.receiverH);
 // A warm lamp is placed against the dark flood apron; keep its optical
 // path outside the traffic lane and off of the already bright wet asphalt.
 return emit({from,to,radius:[.278,3.63],aspect:.84,color:[.957,.745,.487],
  density:(.422+.101*storm.amount)*w});
}
export function buildRainSpillway(ctx,b){
 const {start,length,road,ground,widthAt,low,anchor}=ctx,d=site.at-start,f=site.side;
 if(d<23||d>length-25)return false;
 const {box,line,glow}=b;
 const p=(z,x,h=0)=>road(d+z,f*x,h);
 const foot=(z,x)=>ground(d+z,f*x,0);
 const g=(z,x)=>Math.max(-anchor.y-.10,foot(z,x).y);
 const centreX=20.75;
 // Do not put architecture on a curve's road shoulder.
 if([-.5,0,8,13.2].some(s=>widthAt(d+s)>7.04))return false;
 const set=(v,y)=>{v.y=y;return v;};
 const base=Math.max(...[2.4,6.1,10.9].flatMap(s=>[18.3,23.1].map(x=>g(s,x))))+.24;
 const at=(z,x,y)=>set(p(z,x),base+y);
 const coat=0x62717a, iron=0x39464c, rust=0x93604b, deck=0x535f61, enamel=0x607d89;
 // Layered concrete sill and tapered toes seated in the actual muddy bank.
 box(at(7.45,centreX,-.137),6.29,.32,10.78,deck);
 for(const s of [2.8,7.25,12.25]) for(const x of [18.25,23.09]){
  const a=foot(s,x), z=at(s,x,.15);
  a.y=Math.min(z.y-.28,a.y-.18);line(a,z,.43,coat,'rod');
  box(set(a.clone(),a.y+.14),.68,.26,.71,coat);
 }
 box(at(7.45,23.42,1.26),.28,2.55,10.04,enamel);
 box(at(12.45,20.81,1.26),5.33,2.55,.24,coat);
 // Open deck face and visible machinery instead of a painted front wall.
 for(const s of [2.65,6.91,12.15]){
  line(at(s,18.20,.061),at(s,18.20,3.09),.21,iron,'rod');
  line(at(s,18.20,2.43),at(s+.72,19.12,2.98),.114,iron,'rod');
 }
 for(const s of [3.75,6.22,9.22,11.31]){
  box(at(s,22.77,1.38),.91,.82,1.26,s===6.22?rust:coat);
  line(at(s,22.45,1.45),at(s,20.37,1.45),.25,iron,'rod');
  line(at(s,20.37,1.45),at(s+.53,20.17,.25),.21,iron,'rod');
  if(!low)box(at(s+.26,22.34,1.45),.052,.22,.54,0xb5b3a2);
 }
 box(at(7.42,20.91,3.03),6.01,.13,10.81,coat,[0,0,f*.10]);
 for(let s=2.21;s<12.67;s+=low?.82:.43)
  box(at(s,20.94,3.104),5.93,.021,.043,enamel,[0,0,f*.10]);
 line(at(2.05,17.98,2.78),at(12.81,17.98,2.86),.065,iron,'rod');
 line(at(12.81,17.98,2.86),at(12.81,17.98,.08),.082,iron,'rod');
 // The mast footing is buried. Socket and glass lens share exact road-space
 // coordinates with the independent world volume, even in rebased chunks.
 const ls=site.poleBack,xx=site.footX;
 const toe=foot(ls,xx), arm=p(ls,xx,site.lampY+.41);
 toe.y=Math.min(toe.y-.12,arm.y-.71);
 box(set(toe.clone(),toe.y+.18),.91,.33,.89,deck);
 line(toe,arm,.18,iron,'rod');
 line(arm,p(0,site.socketX,site.lampY+.13),.123,coat,'rod');
 const tilt=[site.pitch,0,-f*.13];
 box(p(0,site.socketX,site.lampY+.128),.62,.212,.56,iron,tilt);
 box(p(0,site.socketX,site.lampY+.055),.49,.049,.41,0xf7d5a4,tilt,1);
 glow(p(0,site.socketX,site.lampY+.025),1.29,0xffb765,.44,.69);
 for(let k=0;k<6;k++){
  const z=6.41+.61*k, x=18.12-.62*k, bottom=foot(z,x);
  const y=Math.max(bottom.y+.06,base-.123-.15*k);
  box(set(p(z,x),y),.65,.098,1.39,k%3?coat:deck);
  if(!low&&k%2===0)line(set(bottom.clone(),bottom.y-.13),set(bottom.clone(),y),.11,iron,'rod');
 }
 return true;
}
