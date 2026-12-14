// Saltern landmarks and scattered extraction works. Rigid machinery lives
// in the tangent frame of its footings; only earthworks follow the road.
import {wind,markers,blendTint} from './waterside-kit.js';
const {PI,sin,cos,abs,max}=Math;
const steel=0x607376,iron=0x413f3d,oxide=0xb35e39,rust=0x874735,
  linen=0xead6a9,salt=0xece4d7,beam=0x7c6351,brass=0xc39861,blue=0x47767e;
const signs=[177,10075,20138,26554,32244,44178,57151,67222,79112,91095,103112];

export function* saltWorks(ctx,b,skin) {
 const {road,ground,anchor,start,length,low}=ctx,{point,join}=skin,{box,line,rod}=b;
 const level=-anchor.y;
 const here=s=>s>=start&&s<start+length;
 function at(s,x,h){
   const a=road(s-start,x);a.y=level+h;return a;
 }
 function shop(s,x) {
   const o=at(s,x,0),f=x>0?1:-1;
   const p=(a,h,z)=>o.clone().set(o.x+f*a,o.y+h,o.z-z);
   const B=(a,h,z,w,y,d,c,r)=>box(p(a,h,z),w,y,d,c,r);
   const L=(a,d,t,c=iron,mode='box')=>line(p(...a),p(...d),t,c,mode);
   // A shallow catenary with actual cylindrical hanging junctions.
   function stay(a,d,droop,w,c){
     const A=p(...a),D=p(...d),n=low?4:8;
     let prev=A;
     for(let j=1;j<=n;j++){
       const k=j/n,m=A.clone().lerp(D,k);m.y-=droop*4*k*(1-k);
       line(prev,m,w,c);prev=m;
     }
   }
   return {p,B,L,stay};
 }
 function rail(p,a,d,n,h=.91) {
   const A=p(...a),D=p(...d);
   for(let i=0;i<=n;i++){
     const foot=A.clone().lerp(D,i/n);
     line(foot,foot.clone().setY(foot.y+h),.063,brass);
   }
   for(const r of [.46,1])line(A.clone().setY(A.y+h*r),D.clone().setY(D.y+h*r),.054,r===1?linen:brass);
 }
 function port(s,x) {
   const {p,B,L}=shop(s,x);
   for(const f of [-1,1]){
     B(f*1.14,.15,0,.42,2.58,1.83,0xb9ac98);
     B(f*1.14,1.51,0,.54,.17,1.91,salt);
     B(f*.95,1.58,-.11,.151,3.42,.21,steel);
   }
   B(0,3.27,-.11,2.52,.22,.34,rust);
   B(0,1.03,-.09,1.88,1.29,.19,blue);
   for(let i=0;i<4;i++)B(0,.48+i*.35,-.22,1.91,.062,.12,steel);
   L([0,1.64,-.11],[0,3.83,-.11],.097,brass,'rod');
   const ring=(a)=>[.42*sin(a),3.64,.42*cos(a)-.11];
   for(let j=0;j<12;j++){
     L(ring(j*PI/6),ring((j+1)*PI/6),.056,oxide);
     if(j%3===0)L([0,3.64,-.11],ring(j*PI/6),.05,oxide);
   }
 }

 // Independent cut pans, divided by white-capped tapering earth dikes.
 // Each bank dips through the ground/sea; no freestanding rectangular rafts.
 function pan(s,f,near,span,width,count,seed){
   const height=.62+.26*wind(seed,9);
   function berm(x,z,dx,dz,n) {
     const a=at(s+z,x*f,0),d=at(s+z+dz,(x+dx)*f,0);
     let old;
     for(let j=0;j<=n;j++){
       const t=j/n,Q=a.clone().lerp(d,t),h=height+.068*wind(j,seed+17);
       const row=[];
       for(const [w,y,c] of [[-1.47,-2.26,0x947465],[-.66,.75*h,0xaf9077],[-.47,h,salt],
          [.49,h,0xe0d5c3],[.67,h*.78,0xb8a186],[1.5,-2.26,0x8b7262]]){
         const P=Q.clone();if(dx)P.z+=w;else P.x+=w;
         P.y+=y;row.push(point(P,c,.84+.27*wind(j,seed)));
       }
       if(old)for(let k=1;k<row.length;k++)join(old[k-1],row[k-1],row[k],old[k]);
       old=row;
     }
   }
   for(let j=0;j<=count;j++)berm(near+j*width,-span,0,span*2,low?7:15);
   for(const z of [-span,0,span])berm(near,z,count*width,0,low?6:11);
   port(s-span,f*near);
   for(const z of [-span,0,span]){
     for(let k=1;k<=count;k++){
       const x=near+k*width;
       const a=at(s+z,x*f,0);
       rod(a,.246,4.12,.246,beam);
       box(at(s+z,x*f,1.82),.28,.22,.29,oxide);
     }
   }
 }

 // Timber wind-driven lift. The double supporting frame is tapered in both
 // axes. Each canvas is a twisted cut sail with a sagging, salt-eaten edge.
 function mill(s,x,scale,phase,count){
   const {p:P,B,L,stay}=shop(s,x),h=9.76*scale;
   const top=.69*scale;
   for(const a of [-1,1])for(const d of [-1,1]){
     const leg=t=>[a*(2.38-1.77*t)*scale,t*h,d*(2.31-1.72*t)*scale];
     L([a*2.38*scale,-2.4,d*2.31*scale],leg(1),.27*scale,beam);
     B(a*2.38*scale,-.06,d*2.31*scale,.69,3.66,.69,0xb19e88);
     for(let k=0;k<4;k++){
       const A=leg(k/4),D=leg((k+1)/4);
       L(A,[-D[0],D[1],D[2]],.116*scale,k%2?beam:rust);
       L(A,[D[0],D[1],-D[2]],.11*scale,beam);
       if(a>0)L(D,[-D[0],D[1],D[2]],.147,0xc79769);
       if(d>0)L(A,[A[0],A[1],-A[2]],.124,steel);
     }
   }
   B(0,h*.69,0,4.25*scale,.24,3.6*scale,beam);
   B(0,h*.69+.14,0,4.43*scale,.08,3.78*scale,linen);
   rail(P,[-2.02*scale,h*.69,-1.76*scale],[-2.02*scale,h*.69,1.76*scale],4);
   rail(P,[-2.02*scale,h*.69,-1.76*scale],[2.02*scale,h*.69,-1.76*scale],5);
   for(const dx of [-.31,.31])L([dx,.9,2.57*scale],[dx,h*.76,1.82*scale],.09,brass);
   for(let j=0;j<17;j++){
     const z=(2.57-.75*j/17)*scale;
     B(0,.93+(h*.76-.93)*j/17,z,.74,.056,.093,brass);
   }
   B(0,h-.32,0,2.18*scale,.93,1.74*scale,0x596964);
   B(0,h+.22,0,2.45*scale,.16,2*scale,linen);
   L([0,h,-2.89*scale],[0,h,2.15*scale],.43*scale,steel,'rod');
   rod(P(0,h,-2.63*scale),1.26*scale,.79*scale,1.26*scale,rust,[PI*.5,0,0]);
   rod(P(0,h,-3.08*scale),.59*scale,.24*scale,.59*scale,brass,[PI*.5,0,0]);
   for(let j=0;j<count;j++){
     const theta=phase+2*PI*j/count;
     const C=(r,w=0,z=0)=>[scale*(cos(theta)*r-sin(theta)*w),
       h+scale*(sin(theta)*r+cos(theta)*w),(-2.66+z)*scale];
     const end=5.79+.28*wind(s,j);
     const tip=5.48-.21*wind(j,s);
     L(C(.26),C(end),.161*scale,0xad7851);
     L(C(.91),C(2.4,1.18,-.13),.091*scale,brass);
     L(C(end),C(tip,1.91,-.43),.068*scale,brass);
     const prev=theta-2*PI/count;
     L(C(3.61,0,.12),[3.61*scale*cos(prev),h+3.61*scale*sin(prev),-2.54*scale],.07,steel);
     const hue=(j===2||j===5)?0xc47a4c:blendTint(0xe1bc87,0xfff4d2,wind(j,2));
     let old;
     const n=low?4:8;
     for(let k=0;k<=n;k++){
       const t=k/n,r=1.13+t*(tip-1.13),tear=j===1||j===4;
       const width=(.21+t*1.59)*(1-(tear?.47:.09)*wind(k+7,j+s));
       const row=[];
       for(let i=0;i<=3;i++){
         const v=i/3,w=width*v;
         const a=C(r-.18*v,w,-.10-v*t*.46-.38*sin(v*PI)*sin(t*PI));
         row.push(point(P(...a),i===3?0xcda978:hue,.93+.13*cos(k*3.13+i*.51)));
       }
       if(old)for(let i=1;i<4;i++)join(old[i-1],old[i],row[i],row[i-1]);
       old=row;
     }
   }
   L([0,h-1.03,0],[0,-.72,0],.47,blue,'rod');
   B(0,.93,0,5.96*scale,.43,5.81*scale,0xa37b53);
   for(const a of [-1,1]){
     const foot=a>0?6.9:-5.7;
     stay([top*a,h*.83,.58],[foot,1,5],.23,.052,iron);
     B(foot,-.31,5,.32,3.63,.32,beam);
   }
   // Boardwalk to shore, pipe, piers, gauge posts and a single rail.
   const reach=abs(x)-8.9;
   const d=Math.ceil(reach/.36);
   for(let j=0;j<d;j++)B(-reach*(j+.5)/d,1.26,.02,reach/d*.964,.14,1.85,
     blendTint(beam,brass,wind(j,s)));
   for(const a of [-.72,.72]){
     L([-reach,1.15,a],[0,1.15,a],.19,beam);
     for(let j=0;j<=reach;j+=2.48)B(-j,-.13,a,.2,4.67,.18,beam);
   }
   rail(P,[-reach,1.32,.81],[0,1.32,.81],Math.ceil(reach/2.32));
   L([.1,1.38,-1.13],[-reach,1.38,-1.13],.36,blue,'rod');
   L([-reach,1.38,-1.13],[-reach,-.74,-1.13],.35,blue,'rod');
 }
 if(here(98))mill(98,20.7,1.19,.33,8);
 if(here(174))mill(174,38.8,1.15,.17,6);
 if(here(258))mill(258,53,.67,-.38,6);
 if(here(177))pan(177,1,25,103,19,5,4);
 if(here(10075))pan(10075,1,17.3,59,28.8,3,7);
 if(here(20138)){mill(20138,-17.8,.84,.17,7);port(20109,-12.4);}
 if(here(32244))pan(32244,-1,21.8,67,16.8,4,9);
 if(here(44178)){
   pan(44178,1,15.6,58,21.8,5,10);
   mill(44214,26,.7,.03,9);
 }
 yield;
 // A long-travel belt stacker. The high head, drive shed and cable stays
 // sit on a distinct trussed portal rather than two solid generic silos.
 function stacker(s,x,scale,run){
   const {B,L,p,stay}=shop(s,x),h=11.3*scale;
   for(const k of [-1,1]){
     for(const d of [-1,1]){
       const leg=t=>[k*(2.34-.77*t),.4+t*(h-1.22),d*(2.59-1.34*t)];
       B(k*2.36,-.35,d*2.59,1.13,2.49,1.28,0x978470);
       L(leg(0),leg(1),.328,blue);
       for(let j=0;j<3;j++){
         const a=leg(j/3),r=leg((j+1)/3);
         L(a,[-r[0],r[1],r[2]],.149,steel);
         L(a,[r[0],r[1],-r[2]],.148,steel);
         if(k>0)L(r,[-r[0],r[1],r[2]],.245,oxide);
         if(d>0)L(r,[r[0],r[1],-r[2]],.205,oxide);
       }
     }
     L([.19,1.87,1.57*k],[.22,h+6.25,.27*k],.32,rust);
     L([-.24,h,1.16*k],[.22,h+6.25,.27*k],.19,oxide);
     stay([.19,h+6.17,.29*k],[-6.53,h+1.24,.93*k],.19,.07,iron);
     stay([.19,h+6.17,.29*k],[run*.73,h*.32+1.94,.93*k],.37,.074,iron);
     stay([.19,h+6.17,.29*k],[run*.34,h*.66+1.79,.93*k],.24,.069,iron);
   }
   B(.18,h+6.19,0,.83,.56,1.1,brass);
   B(-.21,h-.75,0,5.32,.51,5.43,blue);
   B(-.21,h-.52,0,5.5,.086,5.61,salt);
   rail(p,[-2.89,h-.47,-2.72],[2.54,h-.47,-2.72],6);
   rail(p,[-2.89,h-.47,2.72],[2.54,h-.47,2.72],6);
   const A=(u,k,y=0)=>[u,h+Math.max(0,u)/run*(1.7-h)+y,k];
   for(const [a,d,n] of [[-7.36,0,4],[0,run,low?10:17]]){
     for(const k of [-1.02,1.02]){
       for(const y of [0,1.27,2.15])L(A(a,k,y),A(d,k,y),y>1.9?.061:.211,y===0?blue:oxide);
       for(let j=0;j<n;j++){
         const m=a+(d-a)*j/n,l=a+(d-a)*(j+1)/n;
         L(A(m,k,j%2?1.27:0),A(l,k,j%2?0:1.27),.135,brass);
         L(A(m,k),A(m,k,2.16),.087,steel);
         if(k>0)L(A(m,-k,.13),A(m,k,.13),.23,steel);
       }
     }
     for(const k of [-.71,-.35,0,.35,.71])L(A(a,k,.16),A(d,k,.16),.36,iron);
   }
   for(const t of [.59,.91]){
     for(const d of [-1,1]){
       L([run*t,-.9,d*1.91],A(run*t,d),.27,blue);
       L([run*t,1,d*1.73],A(run*t,-d),.109,rust);
     }
   }
   // Winch drum, suspended dust chute and segmented nacelle glazing.
   rod(p(-7.22,h+.21,0),1.39,2.32,1.39,steel,[PI*.5,0,0]);
   rod(p(-7.22,h+.21,-1.19),.81,.17,.81,brass,[PI*.5,0,0]);
   for(let j=0;j<7;j++) {
     const r=1.81-.098*j;
     rod(p(-6.88,h-.65-.396*j,0),r,.49,r,j%2?0x795445:oxide);
   }
   B(-1.04,h+.28,-1.93,2.44,1.49,1.62,0xbd7445);
   B(-1.04,h+1.71,-1.93,2.51,1.34,1.68,0x3e5b65);
   B(-1.04,h+2.45,-1.93,2.94,.183,2.09,linen);
   for(let j=0;j<=4;j++)B(-2.29+.628*j,h+1.66,-2.811,.091,1.41,.122,0xc68659);
   for(let j=0;j<=3;j++)B(-2.309,h+1.66,-2.75+j*.54,.118,1.38,.085,0xb6754e);
   for(let j=0;j<=7;j++)B(-2.18+.33*j,h+.28,-2.759,.036,1.28,.051,brass);
   for(const a of [-.45,.45])L([-3.18,-.4,a],[-2.69,h+1.04,a],.092,brass);
   for(let i=0;i<31;i++)B(-3.18+i*.015,(h+.97)*i/31,0,.079,.073,.98,brass);
   for(let j=0;j<6;j++){
     const y=1.85+j*(h-1.99)/6;
     const pos=a=>[-3.03-.61*sin(a)+j*.071,y,.61*cos(a)];
     for(let k=0;k<6;k++)L(pos(k*PI/6),pos((k+1)*PI/6),.052,oxide);
   }
 }
 if(here(57141))stacker(57141,18.53,1.12,32.8);
 if(here(79128))stacker(79128,-21.08,.72,23.5);
 if(here(103082))stacker(103082,28.61,.86,40.2);
 yield;

 // A grounded lighter. The boat lists seaward, with real curved plating
 // down into the mirror, exposed frames, a wheelhouse and collapsed davit.
 function lighter(s,x){
   const {B,L,p,stay}=shop(s,x);
   const N=low?15:27;
   function hull(t,k,rank){
     const z=t*29.3-14.7;
     const shear=.36*(1-t)+1.17*(1-t)**6+.67*t**8;
     const width=3.54*(1-.949*(1-t)**4-.43*t**9);
     const r=[.38,.69,.94,.985,.99,1,1.024,.91][rank]*width;
     const h=[-1.41,-.118,.26,.83,.985,2.79,3.06,3.05][rank];
     return [r*k+.149*h,h-((rank<3)?0.02:0)+shear*(rank<=2?0:1)-.149*r*k*(rank<3?0:1),z];
   }
   const colours=[0x17282d,0x133a3a,0x53493d,0xcc7f4a,0x346371,0x779494,0xe4c59a,0x624437];
   for(const k of [-1,1]){
     let old;
     for(let i=0;i<=N;i++){
       const t=i/N,row=[];
       for(let j=0;j<8;j++)row.push(point(p(...hull(t,k,j)),colours[j],.74+.37*wind(i,62+j)));
       if(old)for(let j=1;j<8;j++)join(old[j-1],old[j],row[j],row[j-1]);
       if(i===0||i===N){
         for(let j=1;j<8;j++)join(row[j-1],row[j],
           point(p(...hull(t,-k,j)),colours[j]),point(p(...hull(t,-k,j-1)),colours[j-1]));
       }
       if(i%2===0&&i>0){
         L(hull(t,k,2),hull(t,k,6),.107,rust);
         const a=hull(t,k,6),d=hull((i-2)/N,k,6);
         const bar=q=>[q[0]+.11,q[1]+.85,q[2]];
         if(t>.48||t<.33){
           L(a,bar(a),.086,beam);
           L(bar(a),bar(d),.061,brass);
         }
       }
       if(i>0)for(const j of [3,6,7])L(hull(t,k,j),hull((i-1)/N,k,j),j===6?.135:.066,j===6?brass:steel);
       old=row;
     }
   }
   // A salt-bound, water-darkened rubbing strake follows both flanks.
   for(const k of [-1,1])for(let i=0;i<N;i++){
      const waterline=t=>{let [r,h,z]=hull(t,k,2);return [r*1.007,.12+.029*cos(42*t),z]};
      L(waterline(i/N),waterline((i+1)/N),.145,0xd9d2b6);
   }
   const lean=[0,0,.149];
   B(.34,2.88,1,5.09,.31,22.8,0x695349,lean);
   B(.42,4.22,5.7,4.58,2.41,6.9,0xc4ae8d,lean);
   B(.68,5.46,5.7,5.37,.27,7.76,0x865b46,lean);
   B(.93,6.07,4.71,3.59,1.33,3.66,0xcec7ab,lean);
   B(1.12,7.32,4.71,3.64,1.31,3.78,0x28505a,lean);
   B(1.24,8.08,4.71,4.32,.29,4.37,linen,lean);
   for(let i=0;i<6;i++)B(-.65+.71*i,7.59-.106*i,2.78,.107,1.39,.13,linen,lean);
   for(let i=0;i<5;i++){
     B(-.716,7.55,2.89+.915*i,.113,1.37,.11,linen,lean);
     B(-1.93,4.75,2.92+1.34*i,.13,.74,.86,blue,lean);
   }
   for(let i=0;i<3;i++){
     const z=3.08+i*2.29;
     rod(p(-3.43,2.2,z),1.07,.41,1.07,iron,[0,0,PI/2]);
     rod(p(-3.65,2.2,z),.55,.056,.55,0x8c6b55,[0,0,PI/2]);
     L([-3.48,2.47,z],[-3.19,3.82,z+.2],.052,beam);
   }
   L([.36,3.01,-6.13],[1.81,13.2,-6.71],.221,rust,'rod');
   L([.14,11.13,-6.58],[3.12,10.67,-6.58],.13,brass);
   L([.41,3.54,-6.21],[-.49,7.89,-12.31],.225,oxide);
   stay([1.81,13.1,-6.72],[-.49,7.89,-12.31],.38,.066,steel);
   stay([1.81,13.1,-6.72],[1.24,8.08,4.71],.61,.077,iron);
   stay([-.49,7.89,-12.31],[.33,4.53,-14.57],.37,.066,beam);
   stay([1.81,13.1,-6.72],[-2.76,3.61,-1.29],.11,.049,iron);
   L([1.3,8.21,5.04],[1.72,11.2,5.49],.091,iron);
   L([1.69,10.64,5.42],[-.11,10.91,5.42],.079,iron);
   L([.51,4.17,8.49],[1.12,8.33,8.68],.91,oxide,'rod');
   L([1.12,8.31,8.68],[1.22,8.96,8.71],1.05,iron,'rod');
   stay([.31,4.44,-14.52],[-6.19,2.1,-20.78],1.24,.09,beam);
   for(let j=0;j<5;j++){
     const z=-20.78+7.31*j;
     rod(p(-6.19,.42,z),.48,3.53,.48,beam);
     rod(p(-6.19,1.99,z),.54,.22,.54,brass);
   }
 }
 if(here(91056))lighter(91049,-16.72);
 yield;
 // Stacked shoreline benches. Lobed cut edges, salt-capped overhangs and
 // ochre bands reveal successive water levels. No circular stock cones.
 function bench(s,x,width,depth,height,seed,count) {
   const {p}=shop(s,x);
   const N=low?25:58;
   const tau=2*PI;
   const perimeter=a=>.84+.094*sin(a*3+seed)+.094*cos(5*a+seed*.32)+.058*sin(9*a+seed*.11)+.032*cos(13*a);
   const floor=(a,r)=>Math.min(.22,height*.12)*sin(a*3.0+seed+r*2.2);
   const strata=(a,j)=>j+.21*sin(j*2.64+.47*seed+a)+.23*cos(2*a+1.91*j)+.091*sin(a*9+seed);
   const along=a=>.79+.21*sin(a+seed)+.09*cos(3*a+seed*.42);
   let prev;
   for(let j=0;j<count;j++){
     const k=j/count;
     // Keep a full talus slope at the foot. Upper colour bands pinch out
     // at alternating angles, so broken crust never runs in parallel rings.
     for(const [rise,dr,c] of [[0,0,0x96796b],[.31,.21,0xc6a287],
       [.54,.48,0xc7b295],[.65,.52,0x907468],[.84,.44,0xe1c7a9],[1,.76,0xefe6d8]]){
       const rim=[];
       for(let i=0;i<N;i++){
         const a=tau*i/N,xi=wind(seed*3.53+i,j),yi=wind(i,seed);
         const lip=.72+.22*sin(3*a+j+seed)+.13*cos(7*a-j)+.18*xi;
         const r=perimeter(a)*(1-.784*k-dr*lip/count)+.049*sin(4*a+k*12)+.043*(xi-.56)
           +.059*sin(a*7+1.8*k)+.025*yi;
         const step=strata(a,j)*(1-rise)+strata(a,j+1)*rise;
         const high=height/count*step*along(a)+floor(a,r);
         const h=high+.31*(yi-.43)+.18*(xi-.47)-(j===0&&rise===0?1.5:0);
         const q=p(width*(r*cos(a)+k*.278),h,depth*(r*sin(a)+k*.244));
         rim.push(point(q,c,.61+.42*yi+.17*xi+.18*sin(a*7+j)));
         // Broken evaporite blocks at the cliff toe and along faults. They
         // carry the cap colour into the scree, at two different scales.
         if(rise===.84&&xi>(low?.88:.68)){
           const footR=r+.009+.037*wind(i,j+219)/count;
           const dx=width*(footR*cos(a)+k*.278),dz=depth*(footR*sin(a)+k*.244);
           const scatter=p(dx,h-.05*height/count,dz);
           const levelHere=ground(-scatter.z,scatter.x-road(-scatter.z).x).y;
           scatter.y=Math.max(levelHere-.023,scatter.y);
           const r0=.16+Math.min(.94,width*.083)*wind(i*3,j+seed)**2;
           b.poly(scatter,r0*1.76,r0*(.4+.42*yi),r0*(.97+.88*wind(i,29)),
             blendTint(0xa28771,0xf2e6d1,yi),[yi-.53,a+xi*1.56,xi-.69]);
         }
       }
       if(prev)for(let i=0;i<N;i++){
         const n=(i+1)%N;join(prev[i],prev[n],rim[n],rim[i]);
       }
       prev=rim;
     }
   }
   const cap=point(p(width*.278,height*.97,depth*.244),0xe5d2b7);
   for(let i=0;i<N;i++)skin.tri(prev[i],prev[(i+1)%N],cap);
 }
 // Ordinary stretches have their own alternation of old extraction basins,
 // working shores and quieter dry salt, not a copy of a landmark per tile.
 markers(start,length,694,504,221,536,(u,k,s)=>{
   if(s<620||s>107500||signs.some(a=>abs(a-s)<228))return;
   const f=wind(k,312)>.5?1:-1,w=wind(k,187),saltSide=f*(16.78+w*7.03);
   const y=ground(u,saltSide).y-level;
   const kind=wind(k,897);
   if(kind<.25&&y<.44)pan(s,f,21.4+5.33*w,31+29*w,13.88+13.71*wind(k,711),2+Math.floor(3*w),k);
   else if(kind<.61&&y>-.24)bench(s,saltSide,4.51+w*4.96,6.32+8.37*wind(k,297),1.36+2.88*wind(k,74),k,3);
   else if(kind>.91&&y<.39)mill(s,saltSide,.63+.19*w,w*1.57,6+Math.floor(w*4));
   else if(y<.34){
     port(s,saltSide);
     const {p,B,L}=shop(s,saltSide);
     const reach=abs(saltSide)-8;
     for(let j=0;j<reach;j+=2.79)B(-j,.04,0,.24,3.27,.24,beam);
     L([-reach,1.42,0],[0,1.42,0],.51,blue,'rod');
     L([-reach,1.42,0],[-reach,-.39,0],.52,blue,'rod');
     rail(p,[-reach,1.42,.08],[0,1.42,.08],Math.ceil(reach/3));
   }
 });
 yield;
 // Partly inundated salt gauge fences follow only the wet side. Pairs of
 // broken rails and ropes open up intermittently into bare mirror.
 markers(start,length,132,45,33,251,(u,k,s)=>{
   const f=wind(k,16)>.51?1:-1;
   if(s<29||signs.some(a=>abs(a-s)<65)||abs(s-91043)<72||abs(s-94)<24)return;
   const x=11.42+wind(k,77)*3.44;
   if(ground(u,f*x).y>level+.42)return;
   let last;
   for(let j=0;j<4+wind(k,3)*4;j++){
     const z=s+3.86*j,r=f*(x+.23*sin(j));
     const h=.96+wind(k,j+71)*1.32,tip=at(z,r,h);
     line(at(z,r+.22*wind(k,j),-1.49),tip,.164,beam);
     rod(at(z,r,h-.24),.197,.22,.197,j===0?oxide:salt);
     if(last&&wind(j,k)<.81){
       const q=tip.clone().lerp(last,.5);q.y-=.46;
       line(tip,q,.048,beam);line(q,last,.048,beam);
     }
     last=tip;
   }
 });
}
