// East Bay's public works have different sections: two-sided ticket
// clerestory, continuous station colonnade, and a stepped quay with wet docks.
// All heights are taken from the same terrain and basin datum as the road.
const {PI,sin,cos,abs,sqrt}=Math;
const bronze=0x46766a, verdigris=0x5e8c7c, iron=0x303d3c, gold=0xddaa5e, cream=0xe9cf9e,
      ash=0xbca889, grey=0x877969, brick=0xb46847, dark=0x342a21,glass=0x67828b;
function civics(K,C,s,side,gap,variant){
 const {road,ground,widthAt,start,low}=C,{beam,quad,box,tri}=K;
 const u=s-start,x=side*(widthAt(u)+gap),at=road(u,x),base=ground(u,x,.204);
 const groundP=(v,d)=>ground(u-v,x+d*side,.18);
 const floor=Math.max(...[-1,1].flatMap(k=>[-1,1].map(i=>groundP(k*2.85,i*1.28).y)))+.06;
 const P=(a,h,b)=>[at.x+side*a,floor+h,at.z+b], B=(a,y,b,w,h,d,c,k=4)=>box(P(a,y,b),w,h,d,c,k);
 const station=variant===1, w=station?1.60:1.43, zL=station?6.20:3.27, span=station?4:3;
 const paint=station?0x2d524a:0x6a422d;
 const chosen=station?0x29554f:0xb3714e;
 const foot=Math.min(...[-1,1].flatMap(k=>[-1,1].map(i=>groundP(k*zL,i*w).y)))-floor-.37;
 B(0,foot,0,w*2+.18,.087-foot,zL*2+.46,grey,26);
 B(0,.075,0,w*2+.34,.15,zL*2+.58,ash,26);
 for(const z of [-zL,zL]){
  B(-w-.24,foot,z*.76,.28,.082-foot,1.69,grey,26);
  B(-w-.39,foot,z*.70,.35,.026-foot,1.94,ash,26);
 }
 const step=zL*2/span,spring=station?3.22:2.91;
 for(const a of [-w,w]){
  for(let j=0;j<=span;j++){
   const z=-zL+j*step;
   B(a,.192,z,.28,.39,.29,iron);
   for(const y of [.37,.52,spring-.28,spring-.17])B(a,y,z,.31,.076,.31,gold,27);
   B(a,.48,z,.143,spring-.4,.143,bronze,27);
   for(const dir of [-1,1]){
    if((j===0&&dir<0)||(j===span&&dir>0))continue;
    const corner=t=>P(a,spring-.094-.72*(1-sin(t)),z+dir*(.069+.81*(1-cos(t))));
    const n=low?4:7;
    for(let k=0;k<n;k++){
     const t=k/n*PI*.5,v=(k+1)/n*PI*.5;
     beam(corner(t),corner(v),.055,bronze,27);
     if(k%3===1)beam(corner(v),P(a,spring+.02,z+dir*(.07+.81*(1-cos(v)))),.02,bronze,27);
    }
   }
  }
  B(a,spring-.06,0,.207,.20,zL*2+.39,paint,27);
  B(a,spring+.081,0,.24,.087,zL*2+.57,gold,27);
 }
 // Real convex tin roof, sealed edge returns and bowed ribs.
 const roof=(i,z,h=0)=>{const t=(i/(low?10:18)-.5)*2.08;return P((w+.29)*sin(t)/sin(1.04),spring+.15+1.63*(cos(t)-cos(1.04))+h,z);};
 for(let j=0;j<(low?10:18);j++){
  const depth=zL+.405;
  quad(roof(j,depth),roof(j+1,depth),roof(j+1,-depth),roof(j,-depth),j%4===1?verdigris:bronze,27,.37,2*depth);
  for(const k of [-1,1]){
   const z=k*depth;quad(roof(j,z),roof(j+1,z),roof(j+1,z,-.117),roof(j,z,-.117),gold,27,.31,.117);
   beam(roof(j,z,-.141),roof(j+1,z,-.141),.064,iron,27);
  }
  for(let h=0;h<=span;h++)beam(roof(j,-zL+h*step,.024),roof(j+1,-zL+h*step,.024),.041,iron,27);
 }
 for(let k=0;k<span;k++){
  const z=-zL+step*(k+.5);
  if(!station&&k!==0||station&&k===2){
   B(.41,.22,z,1.7,.97,step-.19,paint,4);
   B(.48,1.15,z,1.88,.109,step-.128,gold,27);
   B(1.16,1.27,z,.171,1.61,step-.14,glass,25);
   B(1.05,2.74,z,.157,.19,step-.08,iron);
   for(const t of [-1,1]){
    B(.32,1.24,z+t*(step*.5-.106),1.79,1.69,.076,chosen,21);
    for(let j=0;j<3;j++)B(-.5+(.34*j),1.23,z+t*(step*.5-.137),.066,1.59,.069,gold,27);
   }
   for(let v=-1;v<=1;v++)B(-.12,1.27,z+v*step*.243,.56,.32+.04*v,.37,v===0?brick:ash,26);
   const span0=step*.55;
   B(-.48,2.56,z,.129,.37,step-.14,chosen,4);
   B(-.556,2.57,z,.052,.041,span0,cream,8);
   B(-.556,2.69,z,.052,.066,span0*1.26,cream,8);
  }else{
   // Unoccupied curved slat bench with corroded angle support.
   const a=.64;
   for(let j=0;j<6;j++)B(a-j*.126,.61+.014*(j%3),z,.112,.057,step*.76,0xa16a41,21);
   for(let j=0;j<5;j++)B(a+.086+j*.021,.70+j*.127,z,.069,.095,step*.76,0x95613f,21);
   for(const t of [-1,1]){
    const q=z+t*step*.291;
    beam(P(a+.16,1.36,q),P(a,.22,q),.049,iron);
    beam(P(a-.57,.61,q),P(a-.38,.22,q),.059,iron);
    beam(P(a+.06,.58,q),P(a-.61,.58,q),.055,iron);
   }
  }
  if(!low){
   const span1=.171;
   beam(P(-.74,spring+.35,z),P(-.74,spring-.41,z),.035,iron);
   B(-.74,spring-.64,z,.19,.245,.19,0xf9cd78,8);
   B(-.74,spring-.469,z,.34,.092,.34,bronze,27);
   B(-.74,spring-.647,z,.25,.038,.25,iron,27);
  }
 }
 // The lantern-shaped glazed clerestory doubles as rain shed and sign.
 if(!station){
  B(0,spring+.754,0,1.39,.255,3.12,bronze,27);
  B(0,spring+.964,0,1.21,.39,2.91,glass,25);
  for(let i=0;i<6;i++)B(0,spring+.952,-1.43+i*.572,1.31,.43,.065,iron);
  B(0,spring+1.358,0,1.48,.09,3.11,gold,27);
  B(0,spring+1.442,0,1.61,.09,3.23,bronze,27);
  for(const t of [-1,1]){
   const b=t*(zL+.41),Hub=P(0,2.91,b);
   for(let i=0;i<14;i++){
    const R=(j,v,d=0)=>P(v*cos(j*PI/7),2.96+v*sin(j*PI/7),b+d*t);
    tri(R(i,.421),R(i+1,.421),P(0,2.96,b),cream,26);
    beam(R(i,.433,.02),R(i+1,.433,.02),.061,paint,27);
   }
   beam(P(0,2.96,b+t*.04),P(.22,3.06,b+t*.04),.035,iron);
   beam(P(0,2.96,b+t*.04),P(-.09,2.61,b+t*.04),.031,iron);
   beam(P(-.52,3.22,b),P(-.15,3.11,b),.049,bronze,27);
  }
 }
}
function quay(K,C,s){
 const {box,quad,tri,beam}=K,{road,low,start}=C;
 const water=road(39061-start).y-13.2;
 const p=road(s-start,46.91),P=(x,h,z)=>[p.x+x,water+h,p.z+z];
 const B=(x,h,z,w,H,d,c,k=26)=>box(P(x,h,z),w,H,d,c,k);
 // A raised waterline promenade with deep masonry barge ports. The floor
 // is on piles, not a skyline box emerging through the reflected water.
 B(6,-12.1,0,17,14.78,62,grey,16);
 B(6,2.49,0,17.57,.41,62.54,cream);
 for(let k=-4;k<=4;k++){
  const z=k*6.71;
  B(-2.66,-1.84,z,.73,4.60,.71,ash);B(-2.66,2.71,z,.82,.33,.98,cream);
  if(k===4)continue;
  B(-2.55,-1.1,z+3.345,.22,3,5.89,dark,7);
  for(let q=0;q<8;q++){
   const r=(j,h)=>P(-2.90,h+.80*sin(j*PI/8),z+3.35+2.96*cos(j*PI/8));
   quad(r(q,1.25),r(q+1,1.25),r(q+1,1.81),r(q,1.81),ash,26,.77,.51);
  }
 }
 for(let g=0;g<3;g++){
  const z=(g-1)*18.32,H=[9.71,15.02,11.51][g],brick0=[0xa44c33,0xc78452,0x895037][g];
  B(8.3,2.9,z,10.17,H,17.41,brick0,16);
  B(8.2,2.9+H,z,10.77,.54,17.97,cream);
  const ridge=H+7.65+.76*(g===1);
  for(const x of [3,13.6]){
   tri(P(x,H+3.1,z-8.70),P(x,H+3.1,z+8.70),P(x,ridge,z),brick0,16,17.4,4.99);
   for(const t of [-1,1])beam(P(x-.11,H+3.24,z+t*8.91),P(x-.11,ridge+.16,z),.244,ash,26);
  }
  for(const t of [-1,1]){
   quad(P(2.52,H+3.13,z+t*9),P(14.31,H+3.13,z+t*9),P(14.31,ridge+.25,z),P(2.52,ridge+.25,z),bronze,27,12,10);
   for(let j=0;j<10;j++)beam(P(2.58+1.2*j,H+3.19,z+t*8.99),P(2.58+1.2*j,ridge+.30,z),.054,verdigris,27);
  }
  for(let i=-2;i<=2;i++){
   const u=z+i*3.42;
   B(2.94,2.90,u-1.66,.55,H+.36,.42,cream);
   for(let j=0;j<Math.floor(H/3.56);j++){
    const y=3.32+j*3.52;
    B(3.009,y,u,.49,3.01,2.2,dark,7);
    B(2.754,y+.15,u,.06,2.81,1.859,glass,25);
    B(2.644,y-.13,u,.63,.246,2.51,ash);
    B(2.65,y+.16,u,.189,2.78,.144,iron,27);
    B(2.65,y+1.79,u,.198,.16,2.026,iron,27);
   }
   B(2.88,H+2.21,u,.616,.25,2.68,cream);
  }
  const x=2.7;
  B(x,H+3.62,z,.98,2.73,2.33,dark,4);
  for(const a of [-1,1])B(x-.49,H+3.47,z+a*1.27,.54,2.99,.26,cream);
  B(x-.45,H+6.25,z,1.85,.24,3.06,cream);
  if(g===1){
   for(let i=0;i<2;i++){
    const X=9.61+i*2.25,Z=z+4.45;
    B(X,H+4.32,Z,1.64,10.08,1.61,brick0,16);
    B(X,H+13.87,Z,1.83,.61,1.89,cream,26);
   }
  }
 }
 // Mooring piles and patrol launch lying between the bridge dolphin
 // and the arcade. Cutting a hull from independent sections keeps a
 // proper waterline, flared bow and rounded gunwales from the bike.
 const po=road(39125-start,27.8);
 const F=(x,h,z)=>[po.x+x-.269*z,water+h,po.z+z+.269*x];
 const edges=[[-10,1.13],[-9.48,2.12],[-7.21,2.64],[-3,2.75],[3.81,2.62],[7.36,2.17],[9.33,1.63],[10.67,.8],[11.54,.06]];
 for(const t of [-1,1]){
  for(let i=0;i<edges.length-1;i++){
   const [a,aa]=edges[i],[b,bb]=edges[i+1];
   const q=(z,w,y)=>F(w*t*(y>0?1:.65),y+.34*Math.max(0,(z-6)/5),z);
   for(const [y1,y2,c] of [[-.86,.69,brick],[.69,1.33,0x284745],[1.33,1.51,cream]])quad(q(a,aa,y1),q(b,bb,y1),q(b,bb,y2),q(a,aa,y2),c,4,b-a,y2-y1);
   quad(q(a,aa,1.51),q(b,bb,1.51),F(0,1.51+.34*Math.max(0,(b-6)/5),b),F(0,1.51+.34*Math.max(0,(a-6)/5),a),ash,21,b-a,aa);
   beam(q(a,aa,1.89),q(b,bb,1.89),.049,cream,27);
   beam(q(a,aa,1.48),q(a,aa,1.9),.05,cream,27);
  }
 }
 const A=(x,h,z,w,H,d,c,k=4)=>box(F(x,h,z),w,H,d,c,k,-Math.atan(.269));
 A(0,1.48,-.4,3.76,1.17,9.11,cream);
 A(0,2.61,-.4,3.57,1.74,8.84,glass,25);
 for(const t of [-1,1])for(let j=-2;j<3;j++)A(1.81*t,2.62,j*2-.38,.159,1.74,.12,cream);
 A(0,4.34,-.4,4,.26,9.27,brick,21);A(.17,4.42,-.58,.54,2.32,.58,iron,4);
 for(const t of [-1,1])beam(F(0,6.71,-.58),F(1.71*t,4.56,2.94),.064,iron,27);
}
export function* civilLayers(K,C){
 for(const [s,side,gap,v] of [[70.3,1,4.12,0],[476.9,1,4.71,1],[70010.6,-1,4.66,0],[92221,-1,4.58,1],[92230,1,4.11,0],[92405,1,4.65,1]]){
  if(C.start<=s&&s<C.start+C.length){civics(K,C,s,side,gap,v);yield;}
 }
 if(C.start<=39181&&39181<C.start+C.length){quay(K,C,39181);yield;}
}
