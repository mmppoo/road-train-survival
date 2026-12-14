// Small street frontage, downhill service walks and concrete housing
// roofs. Every apartment and alley follows route distance, not camera.
import {podiumPlot} from './cyber-architectural-podium.js';
import {hash,random} from '../world-route.js';
const {abs,floor,ceil,PI,sin}=Math;
const steel=0x3b4546, iron=0x3a3730, voids=0x242b2d, rust=0x86634c, cool=0x86b2ac;
const plaster=[0x8a8c77,0xa28b6c,0x737975,0x858477,0x888574,0x81857e], tile=[0x6f8174,0x7b7463,0x5b7978,0x8c8971];
const choose=(r,l)=>l[floor(r()*l.length)];
function wired(b,a,c,fall=.4,diam=.027,segments=6){
 let from=a;
 for(let j=1;j<=segments;j++){
  const t=j/segments,q=a.clone().lerp(c,t);q.y-=sin(PI*t)*fall;
  b.bar(from,q,diam,iron);from=q;
 }
}
function pitch(ctx,ground,u,side,x,z0=0,height=null){
 const {road,THREE:T}=ctx,q=road(u),X=q.x+side*x,base=height===null?
   ground.snap(u-z0,X-road(u-z0).x).y+.13:q.y+height;
 const p=(x,y,z=0)=>new T.Vector3(X+x*side,base+y,q.z+z+z0);
 return {p,base,q};
}
function exhaust(b,p,x,y,z,wall=true,dirty=rust){
 const {unit,pipe}=b;
 const v=(dx,dy,dz)=>p(x+(wall?dx:dz),y+dy,z+(wall?dz:dx));
 const u=(a,h,d,shade,kind,dx=0,dy=0,dz=0)=>unit(v(dx,dy,dz),wall?d:a,h,wall?a:d,shade,kind);
 u(.96,.62,.34,dirty,'folded');
 u(.81,.49,.036,voids,'clad',-.192);
 for(let j=-2;j<=2;j++)u(.707,.019,.065,0x777f75,'wire',-.209,j*.076);
 for(const i of [-1,1]){
   const z0=i*.331;
   pipe(v(.16,-.297,z0),v(-.22,-.297,z0),.045,steel);
   pipe(v(.16,-.56,z0),v(-.21,-.302,z0),.035,steel);
 }
}
function waterTank({low},b,p,x,y,z,r=1.25,plain=false){
 const {unit,bar,pipe}=b;
 const at=(dx,dy,dz)=>p(x+dx,y+dy,z+dz);
 for(const a of [-1,1])for(const c of [-1,1]){
   const u=at(a*r*.66,0,c*r*.66),v=at(a*r*.66,.71,c*r*.66);
   bar(u,v,.1,steel);if(!plain)bar(u,at(a*r*.66,.68,-c*r*.66),.068,iron);
 }
 pipe(at(0,.7,0),at(0,r*1.91+.68,0),r*2,0x58645f,plain?'tubePlain':'tube');
 pipe(at(0,r*1.91+.68,0),at(0,r*1.91+.84,0),r*1.76,rust,plain?'tubePlain':'tube');
 for(const y of [.75,1.08,1.79,2.35].slice(0,plain?0:low?2:4))pipe(at(0,y,0),at(0,y+.049,0),r*2.014,0x666e60);
 pipe(at(0,r*1.91+.84,0),at(.28,r*1.91+.95,0),r*.91,rust);
 if(!plain)wired(b,at(r*.68,1.63,r*.72),at(r*.68,.20,r*1.1),.38,.063,4);
}
function person(ctx,b,p,x,y,z,color,flank=1,h=1.65){
 const {unit,pipe,bar}=b,at=(dx,dy,dz)=>p(x+dx,y+h*dy,z+dz*flank);
 unit(at(0,.553,0),.314,h*.26,.23,color,'folded',[.084,0,.025]);
 unit(at(0,.715,-.043),.239,h*.139,.214,color,'folded');
 pipe(at(0,.755,0),at(0,.881,.026),.171,0x93735f);
 pipe(at(0,.855,.014),at(0,.943,-.023),.225,0x3a3934);
 for(const side of [-1,1]){
   const left=side<0;
   bar(at(side*.087,.466,0),at(side*.109,.187,left?.116:-.074),.122,voids,'folded');
   bar(at(side*.109,.187,left?.116:-.074),at(side*.091,.039,left?.168:-.129),.105,iron);
   unit(at(side*.098,.04,left?.203:-.082),.134,.08,.28,0x3d3531,'folded');
   bar(at(side*.165,.657,0),at(side*.218,.522,left?.125:-.074),.114,color,'folded');
   bar(at(side*.218,.527,left?.125:-.074),at(side*.185,.458,left?.197:-.014),.095,color,'folded');
 }
}
// Hand-drawn raised enamel characters, not pixel letters or a floating HUD.
const wards={
 '雨':[[.1,.09,.9,.09],[.5,.09,.5,.97],[.12,.95,.12,.25,.88,.25,.88,.95,.73,.95],[.25,.44,.37,.53],[.25,.64,.37,.74],[.64,.44,.75,.53],[.64,.64,.75,.74]],
 '市':[[.42,.04,.55,.17],[.10,.23,.92,.23],[.50,.24,.50,.96],[.22,.83,.22,.42,.80,.42,.80,.83,.68,.83]],
 '電':[[.11,.09,.89,.09],[.5,.09,.5,.43],[.14,.42,.14,.22,.86,.22,.86,.42],[.27,.31,.38,.31],[.61,.31,.74,.31],[.18,.52,.82,.52,.82,.79,.18,.79,.18,.52],[.18,.66,.82,.66],[.5,.52,.5,.89,.56,.94,.86,.94,.92,.84]],
 '機':[[.08,.35,.41,.35],[.24,.12,.24,.95],[.22,.42,.09,.68],[.27,.49,.39,.58],[.5,.08,.39,.27,.55,.27,.43,.46,.6,.43],[.79,.09,.63,.29,.79,.29,.66,.46,.88,.44],[.39,.59,.93,.59],[.62,.10,.64,.64,.74,.84,.88,.93,.94,.80],[.49,.61,.46,.78,.36,.93],[.53,.72,.64,.76]]
};
function shopPlaque(b,haze,p,x,y,z,freight,side){
 const {unit,bar}=b,title=freight?'電機':'雨市',color=freight?0x95c8b9:0xe6b48a;
 unit(p(x,y,z),.72,1.61,.19,freight?0x465553:0x743e30,'folded');
 unit(p(x,y,z+.115),.66,1.49,.067,0x303733,'folded');
 for(const i of [-1,1]){
  bar(p(x,y+i*.636,z-.04),p(x+.69,y+i*.636,z-.45),.064,steel);
  unit(p(x,y+i*.721,z+.133),.603,.061,.039,0x9e8064,'folded');
 }
 for(let i=0;i<title.length;i++)for(const points of wards[title[i]]){
   const q=(j)=>p(x+side*.462*(points[j]-.5),y+(.5-points[j+1])*.448+(i===0?.274:-.313),z+.165);
   for(let j=2;j<points.length;j+=2)bar(q(j-2),q(j),.040,color,'lens');
 }
 haze.glow(p(x,y,z+.175),1.6,freight?cool:0xfe8c53,.28,1.34);
}
function dwelling(ctx,b,haze,{p},r,W,L,levels,variant,opt={}){
 const {unit,pipe,bar}=b,low=ctx.low||opt.quiet,H=3.02,levels0=levels,top=3.57+levels*H,front=L*.5;
 const baseWall=choose(r,plaster),baseTile=choose(r,tile);
 const rough=opt.transfer&&opt.side<0,glazed=opt.transfer&&opt.side>0;
 const wall=rough?0x747b78:glazed?0x84968b:baseWall,ceramic=rough?0x71716a:glazed?0x657f77:baseTile,trim=0x778071;
 const fac=(returning,s,h,n,w,t,d,c,kind='stone')=>{
   const pos=returning?p(s,h,front-n):p(n,h,s);
   if(rough&&kind==='tilework')kind='wetconcrete';
   if((ctx.low||opt.quiet)&&kind==='folded'&&Math.min(w,t,d)<.19)kind='clad';
   unit(pos,returning?w:d,t,returning?d:w,c,kind);
 };
 // Cast footings and patched concrete party walls. The lower front is
 // opened with actual side jambs, porch pillars and an overhung lintel.
 unit(p(W*.53,-.83),W+1.2,1.75,L+.51,voids);
 unit(p(W*.61,top*.5),W*.80,top,L-.58,wall,'tilework');
 unit(p(W*.39,1.57,-front+.22),W*.75,3.13,.53,ceramic,'tilework');
 unit(p(W*.5,3.31),W+.31,.49,L+.45,wall,'wetconcrete');
 unit(p(W*.61,1.56,front-.61),W*.71,3.12,.67,wall,'tilework');
 unit(p(W*.19,top*.5,front-.64),W*.15,top,.61,wall,'tilework');
 for(const returnFace of [false,true]){
  const width=returnFace?W:L,rows=returnFace?Math.ceil(W/3.7):Math.ceil(L/3.2);
  const get=(s,y,n)=>returnFace?p(s,y,front-n):p(n,y,s);
  const left=returnFace?.39:-front+.23,e=width/rows,a=(i)=>left+(i+.5)*e;
  for(let k=0;k<rows;k++){
   const sep=left+k*e,slot=a(k),doors=returnFace?k===0:k>0&&k<rows-1;
   fac(returnFace,sep,1.75,.23,.53,3.49,.54,ceramic,'tilework');
   fac(returnFace,slot,.225,.19,e-.38,.42,.42,ceramic,'tilework');
   if(!doors){
     fac(returnFace,slot,1.83,.18,e-.5,2.84,.42,k%2?ceramic:wall,'tilework');
     if(k===0&&returnFace===false)exhaust(b,p,-.19,2.12,slot,true,0x838a79);
   }else if((k+variant)%3===1&&!opt.occupied){
     fac(returnFace,slot,1.92,.31,e-.55,2.99,.30,0x343d3d,'clad');
     for(let z=0;z<(low?6:11);z++){
       const y=.62+z*(low?.43:.237);
       fac(returnFace,slot,y,.13,e-.61,.031,.092,z%2?0x63766b:0x566b63,'clad');
     }
     fac(returnFace,slot,3.35,.24,e-.46,.28,.45,0x443b30,'folded');
   }else{
     const warm=(variant+k)%2===0||opt.occupied;
     const show=opt.occupied&&!returnFace&&(k===rows-2||k===1);
     const setback=show?1.91:.92;
     fac(returnFace,slot,1.9,setback,e-.51,2.78,.17,0x252d2d,'clad');
     fac(returnFace,slot,2.56,setback-.144,e-.73,1.16,.065,warm?(show?0x8c5f40:0x946b52):0x527b73,show?'clad':'lens');
     if(show){
       fac(false,slot,3.16,1.083,e-.59,.074,1.72,0x686656,'tilework');
       // Amber strip, two side reveals and a shallow display case with a
       // real open area beside it, aluminium sash and shelf behind glass.
       fac(false,slot,.165,1.133,e-.64,.222,1.77,0x6b776f,'tilework');
       for(const i of [-1,1])fac(false,slot+i*(e*.5-.275),1.667,1.12,.117,2.96,1.82,0x796f54,'tilework');
       fac(false,slot,2.943,1.31,e*.57,.059,.095,0xffd3a4,'lens');
       fac(false,slot+.32,1.01,1.39,e*.66,1.55,.66,0x554e43,'folded');
       fac(false,slot+.26,1.84,1.19,e*.64,.074,.69,0x907c62,'foldedGlass');
       fac(false,slot+.26,1.47,.889,e*.63,.722,.042,0x3f4440,'foldedGlass');
       for(const i of [-1,1]){
         fac(false,slot+.26+i*e*.311,1.46,.848,.044,.75,.052,0x7f8981,'folded');
         fac(false,slot+.26,1.46+i*.35,.825,e*.63,.044,.05,0xa48866,'folded');
       }
       for(let i=0;i<4;i++){
         const u=slot-.267+i*.385;
         fac(false,u,2.31-i*.097,1.78,.271,.33,.29,[0x6f714f,0xa7835e,0x685b4a,0x8c684e][i],'folded');
         fac(false,u,2.12-i*.097,1.58,.42,.038,.68,0x6e705c,'folded');
       }
       const lamp=new ctx.THREE.Object3D();lamp.name='cyber craft light / working bay';
       lamp.position.copy(get(slot,2.67,.026));ctx.group.add(lamp);
     }
     for(const t of [-1,1])fac(returnFace,slot+t*(e*.22),1.885,.41,.09,2.77,.15,steel,'folded');
     fac(returnFace,slot,1.432,.18,e-.58,.113,.93,0x93806b,'folded');
     fac(returnFace,slot,1.19,.435,e-.64,.36,.224,0x5e4c3b,'folded');
     fac(returnFace,slot,3.11,.568,e-.82,.11,.115,glazed&&k===1?0x87b4aa:warm?0xffd3a2:0x96c6bd,'lens');
     if(!returnFace)haze.glow(get(slot,2.31,.11),1.77,warm?0xff9750:0x7fdbcf,opt.occupied?.43:.20,.77);
     if(!low)for(let z=-2;z<=2;z++){
       const V=slot+z*(e-.9)*.186;
       pipe(get(V,1.48,.58),get(V,1.75+.23*r(),.59),.09+r()*.09,choose(r,[0xc29868,0x73785c,0xb9895b,steel]));
     }
   }
  }
  fac(returnFace,left+width*.5,3.66,-.37,width+.72,.24,1.92,rust,'folded');
  fac(returnFace,left+width*.5,3.566,-1.36,width+.70,.26,.22,variant===1?steel:0x4b3830,'folded');
  fac(returnFace,left+width*.5,3.44,-.66,width+.61,.11,1.19,0x3b463c,'clad');
  for(let m=0;m<rows+1;m++){
    const z=left+e*m;
    bar(get(z,3.43,-1.29),get(z,2.98,.07),.078,steel);
    pipe(get(z-.051,3.55,-1.384),get(z+.051,3.55,-1.384),.152,0x717265);
  }
  for(let f=0;f<levels0;f++){
   const y=5.08+H*f,odd=f%2;
   fac(returnFace,left+width*.5,y-1.03,-.075,width+.13,.24,.54,wall,'wetconcrete');
   fac(returnFace,left+width*.5,y+.98,.115,width+.20,.67,.57,wall,'tilework');
   fac(returnFace,left+width*.5,y-.79,.112,width+.10,.62,.58,wall,'tilework');
   for(let k=0;k<rows;k++){
    const s=a(k),diff=(k+variant+f)%4;
    fac(returnFace,left+k*e,y+.31,.14,.56,2.33,.62,wall,'tilework');
    fac(returnFace,s,y+.05,.45,e-.63,1.63,.045,voids,'clad');
    const lit=diff===0||!odd&&diff===2;
    const fill=lit?(diff===2?0x7d9092:0xa98b63):(diff===2?0x3e5865:0x353f42);
    fac(returnFace,s,y+.10,.424,e-.77,1.44,.047,fill,lit?'lens':'foldedGlass');
    for(const side of [-1,1]){
     fac(returnFace,s+side*(e-.75)*.47,y+.04,.29,.053,1.56,.13,trim,'folded');
     if(!low)fac(returnFace,s+side*(e-.65)*.18,y+.05,.365,.047,1.47,.077,steel,'clad');
    }
    fac(returnFace,s,y-.805,-.03,e-.54,.139,.72,ceramic,'folded');
    if(diff===1||diff===2&&variant===0){
      fac(returnFace,s,y-.74,-.482,e-.33,.145,.94,wall,'folded');
      fac(returnFace,s,y-.339,-.959,e-.32,.058,.05,0x5d5850,'wire');
      for(const t of [-1,0,1])bar(get(s+t*(e-.40)*.41,y-.65,-.933),get(s+t*(e-.4)*.41,y-.327,-.933),.036,steel);
    }else if((!opt.quiet||f<2)&&(diff===0||diff===3&&f%2===0)){
      if(returnFace)exhaust(b,p,s,y-.12,front+.089,false,0x8e8b76);
      else exhaust(b,p,-.24,y-.15,s,true,choose(r,plaster));
    }
   }
  }
 }
 unit(p(W*.5,top+.061),W+.28,.24,L+.4,wall,'folded');
 for(const n of [-1,1])unit(p(W*.5,top+.53,n*(front-.019)),W+.31,.86,.33,ceramic,'tilework');
 unit(p(0,top+.53),.29,.86,L,wall,'tilework');
 const z=r()*L*.34;
 waterTank(ctx,b,p,W*.49,top+.18,z,1.14+variant*.098);
 unit(p(W*.68,top+1.34,-L*.29),W*.37,2.44,L*.26,wall,'tilework');
 unit(p(W*.68,top+2.63,-L*.29),W*.39,.24,L*.272,steel,'folded');
 for(const z of [-front+.31,front-.31]){
   pipe(p(-.37,top+.61,z),p(-.37,.40,z),.098,0x5f6255);
   for(let f=0;f<=levels0;f++)pipe(p(-.37,1.52+f*H,z),p(-.37,1.65+f*H,z),.139,0x9c9980);
   wired(b,p(-.1,top+.34,z),p(-.63,3.62,z*.67),.32,.034,4);
 }
 if(opt.occupied){
  // Retractable canvas and shop plaque above the single operating bay.
  // The seams are separate folded flaps, not stripes painted over a plane.
  shopPlaque(b,haze,p,-.79,4.58,front-.49,opt.freight,opt.side);
  const Z=front*.44;
  for(let j=-2;j<=2;j++){
    const A=p(-.24,3.697,Z+j*.583),B=p(-1.49,3.23,Z+j*.583);
    bar(A,B,.041,iron);
    unit(A.clone().lerp(B,.66),1.38,.066,.577,j%2?0xa78862:0x9b5e47,'folded',[0,0,.33*opt.side]);
    unit(B,.089,.214,.576,j%2?0x8e795a:0x8b5341,'folded');
  }
  unit(p(-.143,2.896,Z),.26,.104,2.39,0x514b3c,'folded');
  unit(p(-.274,2.861,Z),.049,.061,2.14,0xe7b987,'lens');
  for(let j=0;j<3;j++){
    const l=-front*.73+j*.61;
    unit(p(-.12,.252,l),.52,.474,.57,0x615b47,'folded');
    unit(p(-.16,.507,l),.61,.092,.60,0xa09876,'folded');
    for(const u of [-1,1])unit(p(-.12+u*.213,.284,l),.046,.051,.57,0x9c8367,'clad');
  }
  person(ctx,b,p,1.38,.06,front+1.35,0x706d5b,1,1.74);
  person(ctx,b,p,-.61,.04,front-2.69,0x806658,-1,1.67);
  waterTank(ctx,b,p,3.24,.02,front+1.38,.607);
  const f=front+2.4;
  unit(p(3.78,.46,f),.79,.78,1.14,0x59665c,'folded');unit(p(3.78,.86,f),.86,.115,1.18,steel,'folded');
 }
}
function serviceLane(ctx,ground,b,u,side,x,width,light){
 const {unit,bar,pipe}=b,{p}=pitch(ctx,ground,u,side,x,0,.04);
 const stair=ground.snap(u,side*(x+16)).y-ctx.road(u).y<-3.3;
 if(stair){
   const count=ctx.low?18:24,len=12.8,dy=7.63/count;
   for(let j=0;j<count;j++){
     unit(p(j*len/count,-j*dy-.148),len/count+.022,.323,width,j%4===1?0x72766f:0x697367,'wetconcrete');
     if(!ctx.low)unit(p(j*len/count-.18,-j*dy+.015),.039,.020,width-.15,0xabad96,'clad');
   }
   unit(p(13.51,-7.7),2.37,.46,width+.37,0x67746c,'wetconcrete');
   for(const z of [-1,1]){
     bar(p(.02,-.30,z*width*.31),p(13.76,-7.94,z*width*.31),.153,steel,'clad',.31);
     const A=p(13.38,-7.91,z*width*.34),F=ground.snap(u,A.x-ctx.road(u).x);
     const footing=A.y-F.y;
     if(footing>1.3)unit(A.clone().lerp(F,.5),.66,footing+.11,.69,0x5c6762,'wetconcrete');
     for(let i=0;i<5;i++)bar(p(i*3.2,-i*1.9,z*width*.48),p(i*3.2,.92-i*1.9,z*width*.48),.097,steel);
     bar(p(.03,.92,z*width*.48),p(12.76,-6.67,z*width*.48),.077,steel);
   }
   if(!ctx.low)person(ctx,b,p,3.3,-1.98,.31,0x6b6f60,1);
 }else{
   unit(p(7.41,-.143),15.24,.29,width,0x5f6b61,'tilework');
   for(const z of [-1,1])unit(p(6,-.03,z*width*.45),12.7,.13,.21,0x788272,'wetconcrete');
   for(let j=0;j<5;j++)unit(p(1.79+j*2.67,.012),.73,.028,width*.85,0x414a4a,'tilework');
   if(!ctx.low)person(ctx,b,p,5.4,.01,1.1,0x88735f,-1,1.7);
   const pole=p(14.1,0,width*.45);
   pipe(pole,p(14.1,3.48,width*.45),.111,steel);
   bar(p(14.1,3.41,width*.45),p(13.63,3.18,width*.14),.097,steel);
   unit(p(13.64,3.15,width*.16),.83,.131,.282,steel,'folded');
   unit(p(13.64,3.067,width*.16),.70,.05,.241,light,'lens');
   wired(b,p(2.31,5.12,-width*.5),p(14.1,3.21,width*.45),.68,.029,7);
 }
}
function lowAlley(ctx,ground,b,u,side){
 const {unit,bar,pipe}=b,{p}=pitch(ctx,ground,u,side,31,0,-17.22);
 // Two sloped, old lower lanes with bridge piers, a sheltered landing
 // and drains. They go sideways into the housing, below the railway.
 for(let i=0;i<5;i++){
   const x=i*8.3,y=-i*2.38;
   b.unit(p(x+3.83,y-.96,0),8.64,.68,5.69,0x657673,'wetconcrete',[0,0,-side*.277]);
   for(const z of [-1,1]){
     unit(p(x+3.83,y-.59,z*2.74),8.52,.29,.33,0x8b907c,'tilework',[0,0,-side*.277]);
     const a=p(x,y-.67,z*2.74),f=ground.snap(u-z*2.74,a.x-ctx.road(u-z*2.74).x),drop=a.y-f.y;
     if(drop>1)unit(a.clone().lerp(f,.5),.68,drop+.13,.94,0x586864,'wetconcrete');
     if(i%2===0)unit(p(x+2.64,y-.72,z*2.72),.38,.21,.56,0x535f59,'folded');
   }
   if(i%2===0){
    const x0=x+.627,y0=y-.03;
    pipe(p(x0,y0,2.51),p(x0,y0+3.572,2.51),.106,steel);
    bar(p(x0,y0+3.49,2.51),p(x0,y0+3.53,1.39),.081,steel);
    unit(p(x0,y0+3.48,1.36),.47,.117,1.03,steel,'folded');
    unit(p(x0,y0+3.41,1.36),.332,.045,.889,0xb49973,'lens');
   }
 }
 const X=33.30,Y=-11.05;
 unit(p(X,Y-.61),6.75,.34,7.16,0x758078,'tilework');
 for(const x of [X-2.66,X+2.71])for(const z of [-2.44,2.44])
   unit(p(x,Y+1.26,z),.443,3.51,.46,0x67705f,'wetconcrete');
 unit(p(X,Y+3.15),6.88,.32,6.12,0x4c5652,'folded');
 unit(p(X,Y+2.97,-.72),5.21,.064,.231,0xa79d7e,'lens');
 if(!ctx.low)person(ctx,b,p,X-.37,Y-.32,1.89,0x626354,-1,1.63);
}
export function urbanTower(ctx,b,p,w,d,h,lot,which,tone){
 const {unit,bar,pipe}=b,low=ctx.low,f=abs(lot+which*3)%6,front=d*.5,x=w*.5;
 const isYard=f===2,isSlab=f<=1,isTerrace=f===3||f===4,cement=tone;
 if(isYard){
  // Cooling and maintenance blocks under the freight distributor.
  h*=.58;
  unit(p(x,h*.5),w,h,d,cement,'wetconcrete');
  unit(p(x,h-.093,0),w+.36,.78,d+.37,0x465251,'clad');
  for(const v of [-1,1])for(let i=0;i<(which===0&&!low?3:2);i++){
   const z=front*(i*.64-.53);
   waterTank(ctx,b,p,x+w*.28*v,h+.22,z,1.47+Math.abs(z)*.008,true);
  }
 }else if(isSlab){
  // Long concrete apartment slab, roof laundry and projecting balcony bays.
  unit(p(x,h*.5),w,h,d,cement,'wetconcrete');
  const N=ceil(h/(low?5.44:4.13)),M=low?3:5;
  for(let i=0;i<N;i++){
   const y=(i+.51)*h/N;
   unit(p(x,y-h/N*.33,front+.43),w+.51,.27,1.31,0x65706d,'wetconcrete');
   if(which===0)unit(p(-.47,y-h/N*.33),1.09,.26,d,0x65706d,'wetconcrete');
   for(let j=0;j<M;j++){
    const xx=w*((j+.54)/M),zz=d*((j+.52)/M-.5);
    const tint=(j*7+i*3+lot)%9===0?0x9c8665:(i+j+lot)%5===0?0x758580:0x323e48;
    unit(p(xx,y,front+.09),w*.62/M,h/N*.58,.225,tint,tint===0x323e48?'clad':'lens');
    if(which===0||i%2===0)unit(p(-.113,y,zz),.273,h/N*.55,d*.68/M,tint,tint===0x323e48?'clad':'lens');
   }
  }
  unit(p(w*.35,h+.7,-d*.19),w*.37,1.46,d*.34,cement,'wetconcrete');
  unit(p(w*.36,h+1.57,-d*.16),w*.414,.39,d*.37,0x546463,'clad');
  waterTank(ctx,b,p,w*.69,h+.11,d*.25,1.67,which>0);
 }else if(isTerrace){
  // Mixed low/upper volumes leave continuous shadow breaks in the skyline.
  for(let j=0,y=0;j<3;j++){
   const rise=[.41,.36,.23][j]*h,depth=d*(1-.19*j),rx=w*(.184+j*.125),Z=(j%2-.5)*.19*d;
   b.wall(p,w-.5,depth,y,rise,j===0?.51:1.12,rx,Z,Math.max(1,Math.round(rise/4.03)),3.63,abs(lot%611)+j*7,cement,.11+.04*j);
   unit(p((rx+w)*.5,y+rise,Z),w-rx+.49,.62,depth+.55,0x4e5d5e,'wetconcrete');
   for(const z of [-1,1])unit(p((rx+w)*.5,y+rise+.51,Z+z*depth*.48),w-rx,.67,.18,0x78827b,'clad');
   y+=rise;
  }
  waterTank(ctx,b,p,w*.65,h+.28,d*.12,1.61,which>0);
 }else{
  // One darker narrow slab of reflective offices, only in the third type.
  b.wall(p,w*.67,d*.79,0,h,2.2,w*.15,0,Math.max(1,Math.round(h/4.6)),4.65,abs(lot%601),0x4b5f67,.17);
  for(const Z of [-1,1])unit(p(w*.48,h*.54,Z*d*.361),w*.062,h*1.07,d*.099,0x576666,'clad');
  unit(p(w*.47,h+.27),w*.61,.82,d*.80,0x66766c,'wetconcrete');
  unit(p(w*.39,h+2.93),w*.32,4.21,d*.49,0x525a53,'wetconcrete');
  bar(p(w*.35,h+4.33),p(w*.36,h+13.3),.26,steel);
  unit(p(w*.36,h+13.18),.305,.51,.31,0x995447,'lens');
 }
}
// Authored transfer and motor-repair block. It deliberately starts later
// than the approach shops at 52.647, so the rider first sees the broad
// railway vista, passes a stair landing, then enters a much denser street.
const worksPlots=[
 [52723,-1,9.05,10.15,12.0,3,0,true],
 [52721, 1,8.58,13.27,13.9,2,1,true],
 [52758,-1,9.84,14.32,17.3,4,2,false],
 [52771, 1,9.48,12.71,12.5,3,2,true],
 [52783,-1,13.22,14.25,16.6,3,1,false],
 [52803, 1,11.21,15.41,18.3,5,0,false],
 [52817,-1,10.42,14.3,17.9,3,0,false]
];
function* transferDistrict(ctx,ground,b,haze,has){
 const {start,road,widthAt,THREE:T,low}=ctx,{unit,pipe,bar}=b;
 for(const [at,side,initial,W,L,stories,form,busy] of worksPlots){
   if(!has(at))continue;
   const u=at-start,center=road(u),R=random(hash(at*37+4853));
   let x=initial;for(let s=-L*.5-1.7;s<L*.5+1.8;s+=1.8)
     x=Math.max(x,widthAt(u+s)+side*(road(u+s).x-center.x)+2.89);
   const place=pitch(ctx,ground,u,side,x,0,-.07),{p}=place;
   // Footings actually continue down the escarpment and anchor what used
   // to be freestanding boxes beside the railway.
   const feet=[p(0,0,-L*.45),p(0,0,L*.45),p(W,0,0)];
   const bottom=Math.min(...feet.map(f=>{
     const s=u-(f.z-center.z);return ground.snap(s,f.x-road(s).x).y-center.y;
   }))-.31;
   unit(p(W*.505,bottom*.5-.08),W+.11,-bottom+.20,L+.064,0x4b5653,'wetconcrete');
   unit(p(W*.47,.043),W+.43,.24,L+.31,0x768272,'tilework');
   dwelling(ctx,b,haze,place,R,W,L,stories,form,{occupied:busy,freight:side===1,quiet:!busy&&at>=52758,transfer:true,side});
   if(busy&&side>0){
      const front=L*.5;
      // Broad open motor-repair alcove cut under the side extension.
      // A hood, spooled cable, compressors, feet and a real desk show
      // that the light comes from a working place rather than a panel.
      const Q=(dx,y,dz)=>p(dx,y,front+dz);
      unit(Q(W*.36,.244,2.277),7.12,.46,4.62,0x747267,'tilework');
      unit(Q(W*.36,3.37,2.08),7.50,.33,4.95,0x77694f,'folded',[.09,0,0]);
      unit(Q(W*.36,3.18,4.68),7.43,.56,.25,0x4d5350,'folded');
      unit(Q(W*.36,3.24,.042),7.19,.53,.28,0x64685c,'folded');
      for(const xx of [.15,6.93]){
        unit(Q(xx,1.72,4.53),.41,3.23,.43,0x59635d,'folded');
        unit(Q(xx,.52,4.52),.519,.91,.56,0x79816f,'tilework');
        pipe(Q(xx-.23,3.36,4.71),Q(xx-.23,.35,4.71),.145,0x68706a);
        for(const y of [.74,1.86,2.62])pipe(Q(xx-.23,y,4.71),Q(xx-.23,y+.072,4.71),.174,0x93836c);
      }
      for(let i=0;i<4;i++){
         const x1=1.13+i*1.13;
         unit(Q(x1,3.01,2.56),.83,.119,.18,0x494c41,'folded');
         unit(Q(x1,2.969,2.56),.75,.039,.134,i%3?0xffca91:0xd0bf9d,'lens');
      }
      const lamp=new T.Object3D();lamp.name='cyber craft light / working bay';
      lamp.position.copy(Q(2.17,2.68,2.56));ctx.group.add(lamp);
      unit(Q(2.93,1.06,3.86),2.45,.22,.84,0x8a7859,'folded');
      for(const xx of [1.83,4.01])unit(Q(xx,.58,3.84),.128,.98,.76,0x5a6157,'folded');
      for(let j=0;j<5;j++)unit(Q(2.02+j*.363,1.24,3.83),.171,.12+j*.087,.25,[rust,0x697369,steel,0x9a8164,0x615b42][j],'folded');
      unit(Q(5.39,1.16,3.29),1.31,1.87,.93,0x765a44,'folded');
      for(let i=0;i<4;i++){
        unit(Q(5.39,1.03+i*.237,3.773),1.245,.198,.046,0x706747,'folded');
        unit(Q(5.2,1.03+i*.237,3.813),.54,.04,.045,0x9b9383,'folded');
      }
      pipe(Q(6.16,.432,2.08),Q(6.16,1.46,2.08),.621,0x828a79);
      pipe(Q(6.16,1.46,2.08),Q(6.16,1.57,2.08),.537,rust);
      wired(b,Q(6.16,1.49,2.08),Q(4.11,1.09,3.81),.41,.083);
      if(!low)person(ctx,b,(dx,y,z)=>Q(dx,y,z),4.31,.45,2.91,0x8f745a);
      shopPlaque(b,haze,p,-.63,4.61,front+4.47,true,side);
     }
   // Stepped apartment backs knit into the older frontage; rooftop tank
   // and vertical mechanical shaft break up successive roof edges.
   const top=3.57+stories*3.02,above=side<0?4.04+form*4.21:2.78+form*3.32;
   unit(p(W*.69,top+above*.475,-L*.18),W*.46,above,L*.54,0x616b67,'wetconcrete');
   unit(p(W*.69,top+above+.043,-L*.18),W*.51,.34,L*.57,0x54615e,'folded');
   const Z=L*.102;
   for(let j=-2;j<=2;j++){
    const x1=W*.68+j*W*.074;
    unit(p(x1,top+above*.52,Z),W*.05,Math.min(1.75,above*.44),.18,j===-1?0xc19c76:0x354645,j===-1?'lens':'foldedGlass');
    unit(p(x1,top+above*.185,Z+.104),W*.057,.137,.24,0x788775,'folded');
   }
   waterTank(ctx,b,p,W*.81,top+above+.26,-L*.13,1.35+form*.31);
   yield;
 }
 for(const [at,side] of [[52708,-1],[52740,-1],[52752,1],[52797,-1]]){
  if(!has(at))continue;
  const u=at-start,w=widthAt(u);
  serviceLane(ctx,ground,b,u,side,w+2.05,side<0?5.25:4.35,0xeac594);
  if(side<0){
    // Sideways line of sight under the train. A three-landing descent is
    // parallel to the first slope and terminates at the lower lane.
    const {p}=pitch(ctx,ground,u,side,w+13.6,0,-6.52);
    for(let i=0;i<13;i++){
      unit(p(.479*i,-.344*i,.018),.494,.332,4.86,0x646f69,'wetconcrete');
      if(!low)unit(p(.479*i-.196,-.344*i+.172,.08),.063,.024,4.65,0x969c86,'tilework');
    }
    for(const dz of [-2.29,2.29]){
      bar(p(0,.61,dz),p(6.03,-3.41,dz),.086,0x6f7465);
      for(let j=0;j<4;j++)bar(p(j*2.01,-j*1.45,dz),p(j*2.01,.62-j*1.45,dz),.086,steel);
    }
    const foot=ground.snap(u,side*(w+19.8)).y-road(u).y;
    const differ=-11.4-foot;
    if(differ>1)unit(p(6.41,-4.63-differ*.5),2.88,differ,4.57,0x4a5956,'wetconcrete');
    const reach=31-w-13.6-6.17;
    for(let i=0;i<16;i++)
      unit(p(6.18+(i+.5)*reach/16,-4.42-(i+.5)*6.39/16,0),reach/16+.034,.374,4.81,0x6c776d,'wetconcrete');
    for(const j of [-1,1]){
      const Q=p(6.16,-4.63,j*2.21),A=p(6.16+reach,-10.89,j*2.21);
      bar(Q,A,.138,steel);
      bar(Q.clone().add(new T.Vector3(0,1.03,0)),A.clone().add(new T.Vector3(0,1.03,0)),.077,0x7e8775);
      for(let i=0;i<4;i++){
       const r=Q.clone().lerp(A,i/3);bar(r,r.clone().add(new T.Vector3(0,1.,0)),.084,steel);
      }
    }
    lowAlley(ctx,ground,b,u,side);
  }
  yield;
 }
 // Dense three-height roofs behind the new street, instead of extra
 // gates. Buildings on opposite sides intentionally never line up.
 const towers=[
 [52741,-1,48,14,14,-33,33,3],[52758,-1,64,13,21,-38,49,4],[52772,-1,42,11,15,-35,30,6],
 [52788,-1,67,20,26,-38,61,4],[52812,-1,47,16,17,-33,41,3],[52829,-1,81,19,33,-39,68,5],
 [52755,1,32,13,16,-1.75,37,0],[52771,1,48,12,15,-2.09,48,4],[52814,1,27,15,21,-1.65,53,5]
 ];
 for(const [at,side,x,w,d,y,h,k] of towers){
  if(!has(at))continue;
  const {p}=pitch(ctx,ground,at-start,side,x,0,y);
  if(y<-4)unit(p(w*.5,-15),w,30,d,0x515e5a,'wetconcrete');
  urbanTower(ctx,b,p,w,d,h,k,0,plaster[k%plaster.length]);yield;
 }
}
export function* urbanGrain(ctx,ground,b,haze,stalls,depth){
 const {start,length,road,widthAt}=ctx,end=start+length,has=x=>x>=start&&x<end;
 yield* transferDistrict(ctx,ground,b,haze,has);
 const close=(mark,side,num)=> {
  const u=mark-start,r=random(hash(num*48179)),at=widthAt(u)+3.31;
  let s=at;
  for(let z=-14;z<=14;z+=2.6)s=Math.max(s,side*(road(u+z).x-road(u).x)+widthAt(u+z)+3.16);
  const L=num===1?10.71:12.57;
  dwelling(ctx,b,haze,pitch(ctx,ground,u,side,s,0,-.06),r,10.9+3.3*r(),L,1+num%3,num%3,{occupied:num===1||num===6||num===10,freight:num===10,side});
 };
 for(let i=0;i<stalls.length;i++){
   const {at,side}=stalls[i];if(has(at)&&!podiumPlot(at,side,14)){close(at,side,i+1);yield;}
   for(const [delta,x,w,L,H] of [[-41,33,17,18,18],[19,34,21,26,21],[65,50,22,18,34],[101,39,20,27,25]]){
     const a=at+delta;if(a<1||!has(a))continue;
     const {p}=pitch(ctx,ground,a-start,-side,x,0,delta===19?-24.8:delta===65?-39.4:delta===101?-30.8:-30.5);
     b.unit(p(w*.5,-21),w,42,L,0x4f5c59,'wetconcrete');
     urbanTower(ctx,b,p,w,L,H,i*6+ceil(delta/17),1,plaster[(i+3)%plaster.length]);yield;
   }
   // Along the side face of the cut the mid districts are deliberately
   // packed in staggered blocks so there is no empty gap to the horizon.
   for(const [ds,x,W,L,y,H] of [[25,54,15,20,-35,32],[47,70,22,30,-40,44],[85,53,17,19,-33,26],[107,74,24,28,-39,51],[161,106,22,36,-46,45],[210,81,16,29,-38,47]]){
    const when=at+ds;if(!has(when))continue;
    const {p}=pitch(ctx,ground,when-start,-side,x,0,y);
    b.unit(p(W*.5,-16.5),W,33,L,0x4e5954,'wetconcrete');
    urbanTower(ctx,b,p,W,L,H,i*6+floor(ds*.23),0,plaster[(i+floor(ds*.45))%6]);yield;
   }
   for(const delta of [32,88])if(has(at+delta))lowAlley(ctx,ground,b,at+delta-start,-side);
   if(has(at+16)){
     const pos=at+16-start,x=widthAt(pos)+2.12;
     serviceLane(ctx,ground,b,pos,side,x,4.3,0xd4ad80);
     serviceLane(ctx,ground,b,pos,-side,x,3.2,0xa6b6b2);
   }
 }
 for(let i=floor(start/162);162*i<end;i++){
  const r=random(hash(i*27871+992)),at=162*i+30+r()*99;
  if(at<221||at>107735||!has(at)||(at>52693&&at<52827)||stalls.some(s=>abs(s.at-at)<88))continue;
  const u=at-start,side=depth(at,1)>18?-1:depth(at,-1)>18?1:r()>.47?1:-1;
  if(podiumPlot(at,side,19))continue;
  close(at,side,i+120);
  if(i%3===0&&has(at+16))serviceLane(ctx,ground,b,u+16,side,widthAt(u+16)+2.15,3.6,0xc1a980);
  yield;
 }
}

