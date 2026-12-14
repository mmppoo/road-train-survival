// Windthrows, broken veterans and timberworks of the cedar valley.
import {TAU,random,hash,clamp,shade,addAt,builder,mount,repeat} from './upland.js';
const fir=[.528,.324,.203],broken=[.677,.493,.301],rot=[.35,.24,.139],green=[.279,.315,.16];
const crossings=[
 // chainage, span, railbed clearance, width, depth of truss, longitudinal skew
 [18405,18.2,7.17,1.86,1.19,.209],
 [27845,19.5,8.23,2.35,1.44,-.263],
 [55488,20.6,8.43,3.09,1.97,.177],
 [84361,24.2,9.27,3.81,1.58,-.092]
];
export const crossingGap=(s,x)=>crossings.some(([S,a,,,,k])=>Math.abs(x)<=a+1&&Math.abs(s-S-x*k)<3.95);

// Transport a non-circular section down an arbitrary axis. The grooves stay
// on the same fibre from the flared root to the split top. Cut faces have
// receding cambium, sapwood and a dark, eccentric, rotted heart.
function logShell(T,b,points,widths,r,ink,sides,cap=0,cover=0){
 let cross=null,last;
 const rows=[],count=points.length,phase=r()*TAU;
 const ribs=Array.from({length:sides},(_,i)=>.915+.12*r()+.077*Math.cos(i*3.144));
 for(let j=0;j<count;j++){
  const p=points[j],t=j/(count-1),w=widths[j];
  const along=points[Math.min(count-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize();
  if(!cross)cross=Math.abs(along.y)<.86?b.vec(0,1,0):b.vec(0,0,1);
  cross.addScaledVector(along,-cross.dot(along)).normalize();
  const up=b.vec().crossVectors(along,cross);
  const ring=[];
  for(let i=0;i<sides;i++){
   const a=phase+TAU*i/sides+t*.111,edge=w*(ribs[i]+.063*Math.sin(t*6+i*1.187));
   const q=p.clone().addScaledVector(cross,edge*Math.cos(a)).addScaledVector(up,edge*Math.sin(a));
   if(cap&&(j===0||j===count-1))q.addScaledVector(along,(j===0?-1:1)*w*(r()-.43)*(cap===2?.79:.18));
   ring.push(q);
  }
  if(last)for(let i=0;i<sides;i++){
   const n=(i+1)%sides,lit=Math.abs(ribs[i]-1.1)*3.28;
   const wet=cover&&ring[i].y>p.y+w*.27&&r()<cover&&Math.abs(along.y)<.67;
   const col=shade(wet?green:ink,.61+.31*lit+.19*r());
   b.quad(last[i],last[n],ring[n],ring[i],col,wet?2:1);
   if(w>.49&&i%3===1&&j%3!==0){
    const a=ring[i].clone().lerp(ring[n],.15),d=last[i].clone().lerp(last[n],.08);
    a.lerp(p,-.08);d.lerp(points[j-1],-.04);
    b.quad(last[i],d,a,ring[i],shade(wet?green:fir,.91+.29*r()),wet?2:1);
   }
  }
  rows.push(ring);last=ring;
 }
 if(cap)for(let j of [0,count-1]){
  const p=points[j],axis=points[j===0?1:j-1].clone().sub(p).normalize();
  const center=p.clone().lerp(rows[j][2],.086).addScaledVector(axis,widths[j]*(cap===2?.31:.038));
  let old=rows[j];
  for(const w of [.89,.82,.73,.71,.58,.55,.35,.3,.085]){
   const row=rows[j].map(v=>center.clone().lerp(v,w));
   const tone=w===.89?ink:w===.085&&cap===2?rot:shade(broken,[.73,.58,.35].includes(w)?.69:.92);
   for(let i=0;i<sides;i++){
    const k=(i+1)%sides;
    b.quad(old[i],row[i],row[k],old[k],shade(tone,.87+.18*r()),5);
    if(w===.085)b.tri(row[i],row[k],center,rot,5);
   }
   old=row;
  }
 }
 return rows;
}
function droop(T,b,p,r,len){
 const u=r()-.5,z=r()-.5;
 let q=p;
 for(let j=1;j<=5;j++){
  const t=j/5,k=addAt(T,p,u*t+.08*Math.sin(6*t+z),-len*t,z*t);
  const w=(1.1-t)*(.061+.136*r());
  b.quad(q,k,addAt(T,k,w*.45,.03,w),addAt(T,q,w,-.016,w*.5),shade(green,.61+.31*r()),2);q=k;
 }
}
function blowdown(c,b,u,side,off,length,width,r,decals,cut=false){
 const {THREE:T,ground,widthAt,low}=c,pts=[],ws=[],tilt=.21+.26*r();
 const bore=t=>{
  const d=u+length*t,x=side*(widthAt(d)+off+t*tilt*length);
  return [d,x,ground(d,x)];
 };
 const [a,x,p]=bore(0),[d,z,q]=bore(1);
 p.y+=width*.68;q.y+=width*.34;
 for(let i=0;i<=8;i++){
  const t=i/8,[v,w,k]=bore(t);
  k.y=p.y*(1-t)+q.y*t+.136*Math.sin(t*5.82);
  pts.push(k);ws.push(width*(1-.41*t));
  if(i%2===0)decals.push([v,w,width*1.37,width*1.83,.37,-side*.49]);
 }
 const rows=logShell(T,b,pts,ws,r,fir,low?9:14,cut?1:2,.72);
 for(let j=1;j<8;j+=2){
  const p=pts[j],bough=addAt(T,p,side*.67*width,width*(1.37+r()*.45),-.38);
  logShell(T,b,[p,bough,addAt(T,bough,side*r()*.83,.22,-.47)],[width*.28,width*.16,width*.054],r,fir,5);
  if(!low)droop(T,b,bough,r,width*.91);
 }
 // Exposed woody fan of torn roots at the butt of a windfall.
 if(!cut&&width>.76)for(let i=0;i<rows[0].length;i+=2){
  const q=rows[0][i],v=q.clone().sub(p);v.y=Math.abs(v.y);
  v.x=side*Math.max(-.61*width,v.x*side);
  const tip=p.clone().addScaledVector(v,1.69+.5*r());tip.z+=.38+.41*r();
  const elbow=q.clone().lerp(tip,.43);elbow.z+=.58;
  logShell(T,b,[q,elbow,tip,addAt(T,tip,side*(r()-.5),-.13,.61)],[.24*width,.173*width,.091*width,.013],r,rot,6);
 }
}
function veteran(c,b,f,side,u,off,height,radius,r,roots,decals,snag=false){
 const {THREE:T,ground,widthAt,low}=c,x=side*(widthAt(u)+off),base=ground(u,x,-.29);
 const lean=.47+.84*r(),twist=1.16*r();
 const point=t=>addAt(T,base,-side*lean*t+.3*Math.sin(6*t),height*t,twist*t+.31*Math.sin(9*t));
 const tiers=snag?[-.22,.025,.175,.42,.81,1]:[-.08,.012,.038,.087,.19,.32,.45,.59,.74,.87,.97,1];
 const sizes=snag?[1.35,1.32,1.22,.96,.88,.76]:[1.27,1.37,1.26,1.08,.93,.86,.71,.57,.48,.29,.125,.035];
 const rows=logShell(T,b,tiers.map(point),sizes.map(v=>v*radius),r,snag?rot:fir,low?13:22,snag?2:0,.18);
 roots.push([u,x,height,radius,r()*TAU,snag]);decals.push([u,x,2.18*radius,2.68*radius,.61,-.57]);
 for(let i=0;i<(low?6:10);i++){
  const a=i*2.4+r()*.41,dx=Math.cos(a)*radius,dz=Math.sin(a)*radius;
  const p=point(snag?.41:.137),q=addAt(T,base,dx*1.11,1.24*radius,dz*1.11);
  const v=u-1.91*dz,X=side*Math.max(widthAt(v)+.96,side*(x+1.91*dx)),j=ground(v,X,.17);
  const tip=ground(v-dz*.87,side*Math.max(widthAt(v-dz*.87)+.76,(X+dx*.77)*side),-.09);
  logShell(T,b,[p,q,j,tip],[.38*radius,.39*radius,.22*radius,.034],r,fir,7,0,.42);
 }
 if(snag){
  for(let i=0;i<rows.at(-1).length;i+=2){
   const a=rows.at(-1)[i],q=rows.at(-1)[(i+1)%rows.at(-1).length];
   b.tri(a,q,addAt(T,a,.126,.32+1.44*r(),.07),shade(broken,.51+.31*r()),1);
  }
  return;
 }
 for(let i=0;i<(low?20:31);i++){
  const t=.213+.739*i/(low?20:31),a=2.398*i+twist,dx=Math.cos(a),dz=Math.sin(a);
  const span=(.12+.10*r())*(1-.623*t)*height;
  const p=point(t),joint=addAt(T,p,dx*span*.48,span*.14,dz*span*.48);
  const q=addAt(T,p,dx*span,span*(.21+.22*r()),dz*span);
  const rad=radius*(.19-.13*t);
  logShell(T,b,[p,joint,q],[rad,rad*.69,.018],r,fir,6);
  if(i%3===1)droop(T,b,joint,r,.58+2.14*r());
  for(let k=0;k<6;k++){
   const pos=joint.clone().lerp(q,k/6),angle=a+((k%2)*2-1)*(.64+.69*r()),l=span*(.36+.3*r());
   const end=addAt(T,pos,l*Math.cos(angle),l*(.17+.46*r()),l*Math.sin(angle));
   f.fan(pos,end,l*1.03,.25,.62*(k%2-.5),k%3,.8+.27*r(),t,3,1);
   if(!low&&k%2===0&&i<21){
    // The low old branches have wood under the sprays, with an upturned
    // leader and two reflexed side shoots, not floating pine fronds.
    const mid=pos.clone().lerp(end,.58);mid.y-=.124*l;
    const twigs=random(hash(i*713+k*517+c.seed));
    logShell(T,b,[pos,mid,end],[rad*.327,rad*.171,.013],twigs,fir,4);
    for(const sign of [-1,1]){
     const dir=angle+sign*.98,tip=addAt(T,mid,.48*l*Math.cos(dir),l*(.14+.26*twigs()),.48*l*Math.sin(dir));
     f.fan(mid,tip,.51*l,.17,sign*.48,k%3,.97+.22*twigs(),t,2,1);
    }
   }
  }
 }
}
function fallenSpan(c,b,u,r){
 const {THREE:T,road,ground}=c;
 // A cedar wedged between the forks of two older giants. Its lowest bark
 // stands well above the camera; the base is lodged in the high right cut.
 const pts=[],radius=[];
 for(let j=0;j<=18;j++){
  const t=j/18,x=-13.4+27.8*t;
  const q=road(u-.24*x,x,7.85+2.42*t+.27*Math.sin(6*t));
  pts.push(q);radius.push(.51+.81*t);
 }
 const rows=logShell(T,b,pts,radius,r,fir,19,2,.82);
 for(let i=2;i<=16;i++){
  const a=rows[i].reduce((p,q)=>q.y>p.y?q:p);
  if(i%2===0){
   const p=addAt(T,a,-.41,.71+r(),r()-.51);
   logShell(T,b,[a,p,addAt(T,p,-.81,.52,r()*.91)],[.18,.13,.032],r,fir,7);
  }
  const v=rows[i].reduce((p,q)=>q.z>p.z?q:p);
  droop(T,b,v,r,.49+1.52*r());droop(T,b,v,r,.34+.83*r());
 }
}
export function* oldGrowth(c,m,canopy,fanBaker,decals,roots,basin,reserve){
 const {THREE:T,group,start,length,seed,low}=c,b=builder(T),f=fanBaker(T),r=random(hash(seed^0x3a8910));
 const inside=s=>s>=start&&s<start+length;
 for(let [s,side,off,h,radius] of [
  [85,-1,5.28,43,2.16],[118,-1,4.5,35,1.81],
  [55512,-1,5.7,39,1.95],
  [94592,-1,4.81,8.42,1.47],[94605,1,5.1,45,2.26],[94609.5,-1,5.03,48,2.4]
 ]){
  if(!inside(s))continue;
  veteran(c,b,f,side,s-start,off,h,radius,r,roots,decals,h<10);yield;
 }
 if(inside(94607))fallenSpan(c,b,94607-start,r);
 for(const [s,side,off,len,w] of [[8702,-1,3.72,16.2,1.27],[55457,-1,3.66,12.21,.89]]){
  if(inside(s))blowdown(c,b,s-start,side,off,len,w,r,decals);
 }
 for(let i=0,n=Math.floor(length/54);i<n;i++){
  const u=(i+.14+.48*r())*length/n,s=start+u,side=r()<.536?-1:1;
  const [district,density,,,fall]=basin(s);
  if(reserve(s,side)>.17||crossingGap(s,side*9)||[72,8702,55480,94607].some(a=>Math.abs(a-s)<35))continue;
  if(r()<fall+.21){
   blowdown(c,b,u,side,3.18+2.76*r(),4.3+8.2*r(),.49+.65*r(),r,decals,district===9);
  }else if(r()<.74){
   const snag=district===5||district===9||r()>.4*density;
   veteran(c,b,f,side,u,4.74+3.69*r(),snag?1.94+6.4*r():22+16*r(),snag?.64+.73*r():1.23+.71*r(),r,roots,decals,snag);
  }
  yield;
 }
 const wood=mount(T,group,b,m);
 if(wood)wood.name='valley / fluted cedar and broken windfall';
 const fan=f.finish();
 if(fan.index.count){
  repeat(T,group,fan,canopy,[[b.vec(),1,1,1,0]]);group.children.at(-1).name='valley / veteran crowns';
 }else fan.dispose();
}

// River survey and mill trestles. This deck is level in local world height,
// supported by surveyed bents to either side of the asphalt, not the water.
export function* trestles(c,m){
 const {THREE:T,group,start,length,ground,road,seed}=c;
 const wood=[.457,.32,.204],iron=[.277,.272,.232],oak=[.638,.438,.293];
 for(const [s,a,h,w,depth,k] of crossings){
  const u=s-start;if(u<0||u>=length)continue;
  const r=random(hash(seed^0x7581)),b=builder(T),deck=road(u,0,h),q=(x,y,z)=>addAt(T,deck,x,y,-z-x*k);
  const beam=(x,y,z,X,Y,Z,d,t,C=wood,f=1)=>b.beam(q(x,y,z),q(X,Y,Z),d,t,C,f);
  const foot=(x,z)=>{
   const U=u+z+x*k,p=q(x,0,z),x0=p.x-road(U).x;
   return ground(U,x0,-.83);
  };
  const edge=w*.5,core=s===55488||s===84361;
  for(let side of [-1,1]){
   const z=side*edge;
   for(const x of [-a,-12,-7.47,7.47,12,a]){
    const toe=foot(x,z),top=q(x,-.37,z);
    if(toe.y<top.y){
     b.beam(toe,top,.633,.582,wood,1);
     const H=top.y-toe.y;
     for(let i=0;i<4&&i*.51+1.05<H;i++){
      const w=1.73-i*.18;
      b.box(addAt(T,toe,0,.4+i*.51,0),w,.55,w*.92,shade([.579,.547,.471],.91+.18*r()),0);
     }
     if(H>2.94)b.box(addAt(T,toe,0,2.26,0),.779,.249,.74,iron,5);
    }
    const dx=x<0?-1:1;
    beam(x+dx*2.07,-.54,z,x,-2.73,z,.354,.371);
    beam(x-dx*1.49,-.53,z,x,-2.14,z,.305,.347);
    for(const y of [-1.92,-2.66]){
     b.box(q(x,y,z+side*.316),.533,.377,.062,iron,5);
     b.box(q(x,y,z+side*.361),.159,.159,.083,shade(iron,1.57),5);
    }
    beam(x,-.69,-edge-.39,x,-.69,edge+.39,.52,.38,oak);
    if(Math.abs(x)<=8){
     beam(x,-2.01,-edge-.18,x,-2.01,edge+.18,.22,.28,wood);
     beam(x,-4.13,-edge,x,-2.09,edge,.21,.22,wood);
     beam(x,-4.13,edge,x,-2.09,-edge,.21,.22,wood);
    }
   }
   beam(-a,-.43,z,a,-.43,z,.581,.687,wood);
   beam(-a,-.832,z,a,-.832,z,.62,.153,oak);
   for(const dir of [-1,1]){
    for(const [l,h] of [[7.47,12],[12,a]]){
     const y=-3.82-(l>9?1.27:0);
     beam(dir*l,y,z,dir*h,-.63,z,.382,.412,wood);
     beam(dir*l,-.63,z+.188,dir*h,y,z+.188,.322,.428,oak);
     beam(dir*l,y,z,dir*h,y,z,.292,.314,wood);
    }
   }
   beam(-a,.16,z,a,.16,z,.19,.23,oak);
   const n=Math.floor(a*1.27);
   for(let i=0;i<n;i++){
    const x=-a+i*2*a/n,X=x+2*a/n,top=1.17+depth*.31;
    beam(x,.13,z,x,top+.09,z,.212,.209,wood);
    beam(x,top,z,X,top,z,.237,.208,oak);
    beam(x,.52,z,X,.52,z,.091,.116,wood);
    if(core){
     beam(x,.23,z,X,top-.13,z,.165,.169,wood);
     beam(x,top-.13,z+.138,X,.23,z+.138,.151,.154,oak);
    }
    b.box(q(x,-.35,z+side*.232),.24,.364,.027,iron,5);
    b.box(q(x,-.364,z+side*.271),.081,.085,.079,shade(iron,1.62),5);
    if(side<0&&r()<.55)droop(T,b,q(x,-.21,z-.2),r,.34+r()*1.25);
   }
   if(core){
    beam(-8.1,-1.83,z,8.1,-1.83,z,.381,.416,wood);
    for(let i=0;i<8;i++){
     const x=-8.1+i*2.025;
     beam(x,-.51,z,x+1.01,-1.8,z,.176,.18,oak);
     beam(x+1.01,-1.8,z,x+2.025,-.51,z,.176,.18,wood);
    }
   }
  }
  yield;
  for(let x=-a;x<a;x+=.347)beam(x,r()*.024,-edge-.237,x,.0,edge+.25,.341,.282,shade(oak,.69+.34*r()));
  for(let z of [-.58,0,.58])beam(-a,-.39,z,a,-.39,z,.332,.437,wood);
  // The mill crossing continues all the way across the deep eastern arm.
  // Solve each bent to its own footing; don't terminate the deck in air.
  if(s===55488){
   const far=131,n=10;
   for(let side of [-1,1]){
    const z=side*edge;
    beam(a,-.42,z,far,-.42,z,.6,.81,wood);
    beam(a,1.67,z,far,1.67,z,.24,.26,oak);
    for(let i=1;i<=n;i++){
     const x=a+(far-a)*i/n,X=a+(far-a)*(i-1)/n,base=foot(x,z),top=q(x,-.44,z);
     if(top.y>base.y){
      b.beam(base,top,.67,.731,wood,1);
      b.box(addAt(T,base,0,.91,0),1.88,2.53,1.62,[.59,.567,.472]);
      beam(x,-.66,-edge-.75,x,-.66,edge+.75,.72,.64,oak);
      for(let y=-1.3;y>base.y-deck.y;y-=6.8){
       beam(x,y,z,x,y,-z,.441,.498,wood);
       beam(x,y,z,x,y-6.8,-z,.443,.498,wood);
       beam(x,y,z,X,y-6.8,z,.365,.43,wood);
       beam(x,y-6.8,z,X,y,z,.316,.385,oak);
      }
     }
     for(let j=0;j<6;j++){
      const x1=x+(X-x)*j/6,x2=x+(X-x)*(j+1)/6;
      beam(x1,.08,z,x1,1.7,z,.223,.241,wood);
      beam(x1,.08,z,x2,1.67,z,.17,.167,oak);
     }
    }
   }
   beam(a,0,0,far,0,0,2*edge+.31,.296,oak);
  }
  for(let t of [-1,1]){
   let prev;
   for(let i=0;i<=27;i++){
    const v=i/27,x=(a-.84)*(2*v-1),z=t*(edge+.088);
    const here=q(x,4.06-2.31*4*v*(1-v),z);
    if(prev)b.beam(prev,here,.054,.062,iron,5);
    if(i===0||i===27)beam(x,0,z,x,4.31,z,.165,.176,wood);
    if(i%3===0)b.beam(q(x,1.28,z),here,.029,.032,iron,5);
    prev=here;
   }
  }
  const o=mount(T,group,b,m);o.name='valley / timber truss '+s;
 }
}
