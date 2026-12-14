// A stacked city constructed in metres. Each low quarter has a real change
// of level: the upper road, enclosed market, low railway and spillways at
// different elevations are proper sightline breaks, not card scenery.
import {smooth,hash,random} from '../world-route.js';
const {sin,cos,PI,abs}=Math;
const dark=0x152336,iron=0x476075,pale=0xa6bbc8, copper=0xd5724a, mint=0x60edee,honey=0xffbf66,hot=0xff6450, ivory=0xffeacd;
export const ledges=[[0,-1,59],[7200,1,48],[18230,-1,46],[29350,1,72],[41590,1,50],[52650,-1,74],[64130,-1,65],[75510,1,55],[87330,1,67],[96208,1,64],[103569,-1,49]];
export const stalls=ledges.map(([s,drop],i)=>({
 at:i===0?68:i===5?52647:i===9?96206:s-6,side:-drop,style:i===0?'hello':i===9||i===2?'freight':'trade'
}));
export function districtDepth(s,side){
 let strength=0;
 for(const [pos,hill,size] of ledges){
   const dx=abs(pos-s);if(side===hill&&dx<584)strength=Math.max(strength,size*(1-smooth(133,584,dx)));
 }
 // Longer carved, alternating escarpments away from the named stops.
 const c=side*(sin(s*.00102+2.1)+.52*sin(s*.00262+1.9)+.13*sin(s*.00513));
 return Math.max(strength,43*smooth(.06,.89,c)*smooth(780,1580,s)*(1-smooth(105150,107300,s)));
}
// A bowed railway on dual crossheads descends before the high rail station.
// Cutouts between the decks reveal the towers and arcades behind them.
function skyrail(ctx,ground,b,haze,center,side,width,theme){
 const {THREE:T,road,low}=ctx,{unit,bar,pipe}=b,base=road(center);
 const head=(s,x,y)=>road(center+s,side*(x+18+width*(.5-.5*cos(s*.023+.43))),y-5.34+sin(s*.017+.44)*4.84);
 const lamp=theme%3===1?0xa58167:theme%3===2?0x9e815d:0x79a39e;
 const n=low?12:20;
 for(let j=0;j<n;j++){
   const s=-113+j*251/n,e=s+251/n;
   function chord(x,y,w,h,tint,kind){
    const A=head(s,x,y),C=head(e,x,y),amount=C.distanceTo(A);
    const pitch=Math.atan2(C.y-A.y,Math.hypot(C.z-A.z,C.x-A.x));
    unit(A.clone().lerp(C,.5),w,h,amount+.37,tint,kind,[pitch,-Math.atan2(C.x-A.x,-C.z+A.z),0,'YXZ']);
   }
   chord(0,0,5.02,.79,0x37495d,'clad');
   chord(0,-.71,3.97,.71,0x738899,'clad');
   for(const x of [-2.31,2.31]){
     chord(x,.52,.28,.33,0x8a98ae,'clad');
     if(j%4>1)chord(x,1.02,.12,.09,iron,'wire');
     if(j%4===1||j%4===2)chord(x-.18,.49,.09,.081,lamp,'lens');
     chord(x-.14,.25,.12,.14,0x1e3444,'wire');
   }
   if(j%2===0){
    const p=head(s,0,-1.28),f=ground.snap(center+s,p.x-road(center+s).x),bottom=f.y-.61;
    if(bottom<p.y-.11){
      unit(new T.Vector3(p.x,(p.y+bottom)*.5,p.z),2.58,p.y-bottom,2.13,iron);
      for(const f of [-1,1])bar(p.clone().add(new T.Vector3(0,-5.3,0)),p.clone().add(new T.Vector3(f*2.59,0,0)),.9,pale,'clad');
    }
    const a=head(s,2.43,1.4),top=head(s,2.43,5.8);
    bar(a,top,.15,iron);bar(top,head(s,-1.92,5.8),.15,pale);
    unit(top,.31,.31,.32,hot,'lens');
   }
   if(j>=Math.floor(n*.49)&&j<Math.floor(n*.84)){
     chord(0,2.78,3.49,3.08,0x263645,'clad');
     chord(0,1.08,2.77,.6,0x344554,'clad');
     chord(-1.74,1.63,.17,.46,0xa7b7b6,'clad');
     chord(-1.74,3.96,.21,.31,0xb06443,'clad');
     if(j===Math.floor(n*.49)){
       const t=head(s,0,2.41),v=head(s+1,0,2.41).sub(t),turn=-Math.atan2(v.x,-v.z);
       unit(t,3.49,2.35,2.08,0xb3ab90,'clad',[0,turn,0]);
       unit(t.clone().addScaledVector(v,-.74).add(new T.Vector3(0,.94,0)),3.26,1.29,1.06,0x182935,'glass',[.29,turn,0,'YXZ']);
       for(const sign of [-1,1]){
         const lp=t.clone().addScaledVector(v,-1.09).add(new T.Vector3(1.2*sign*cos(turn),-.3,-1.2*sign*sin(turn)));
         unit(lp,.61,.17,.18,ivory,'lens',[0,turn,0]);haze.glow(lp,1.56,ivory,.59,.55);
       }
     }
     chord(0,4.39,3.06,.39,pale,'clad');
     chord(-1.75,1.93,.15,.24,lamp,'lens');
     const W=low?4:7;
     for(let k=0;k<W;k++){
       const x=s+(e-s)*(k+.5)/W;
       const a=head(x,-1.8,3.06),v=head(x+.3,-1.8,3.06).sub(a);
       unit(a,.13,1.05,(e-s)*.69/W,k%4===2?0x705447:k%5===3?0xaa7952:0xb59d81,'lens',[0,-Math.atan2(v.x,-v.z),0]);
     }
   }
 }
}
function dropEdge(ctx,b,ground,side,u){
 const {road,widthAt,low}=ctx,{unit,bar}=b;const k=widthAt(u)+1.46;
 const A=road(u-7.99,side*k,.17),B=road(u+7.99,side*k,.17);
 const rot=[Math.atan2(B.y-A.y,16),-Math.atan2(B.x-A.x,16),0,'YXZ'];
 const q=A.clone().lerp(B,.5);
 unit(q,.33,.34,A.distanceTo(B)+.09,0x748292,'clad',rot);
 for(const y of (Math.floor((u+ctx.start)/16)%3?[.76]:[.43,.76])){const p=q.clone();p.y+=y;unit(p,.083,.084,A.distanceTo(B)+.09,y>.7?pale:iron,'clad',rot);}
 for(let j=0;j<4;j++){
  const p=A.clone().lerp(B,j/4);p.y+=.43;
  unit(p,.14,.89,.14,iron,'clad');
  if(j%2===0){p.y+=.27;p.z+=.104;unit(p,.21,.108,.069,j===0?honey:ivory,'lens');}
 }
}
export function* citySteps(ctx,ground,b,haze){
 const {start,length,road}=ctx,end=start+length,has=a=>a>=start&&a<end;
 for(let i=0;i<ledges.length;i++){
  const [s,side]=ledges[i];
  const center=i===0?69:s+12;
  if(has(center)){skyrail(ctx,ground,b,haze,center-start,side,i%3?16:30,i);yield;}

 }
 yield;
 for(let s=Math.ceil((start-8)/16)*16+8;s<end;s+=16)for(const side of [-1,1]){
  if(s<6||s>107840||districtDepth(s,side)<16||(side<0&&[52708,52740,52797].some(at=>abs(s-at)<8))||stalls.some(x=>side===-x.side&&abs(s-(x.at+16))<8))continue;
  dropEdge(ctx,b,ground,side,s-start);
 }
 yield;
 // Alternating sky-market stair landings and decommissioned commuter spurs.
 for(let k=Math.floor(start/236);k*236<end;k++){
  const rng=random(hash(k+51411)),s=k*236+16+rng()*195;
  if(!has(s)||s<489||s>107690||ledges.some(([m])=>abs(s-m)<182))continue;
  const side=districtDepth(s,1)>18?-1:districtDepth(s,-1)>18?1:rng()>.44?-1:1;
  if(districtDepth(s,-side)>30){
   if(k%3===0)skyrail(ctx,ground,b,haze,s-start,-side,18+rng()*18,k);
  }
  yield;
 }
}
