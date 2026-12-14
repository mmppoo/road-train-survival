import {districtDepth,citySteps,stalls} from './cyber-city-section.js';
import {architecturalPodiums,podiumPlot} from './cyber-architectural-podium.js';
import {futureArchitecture} from './cyber-future-skyline.js';
import {urbanGrain,urbanTower} from './cyber-urban-fabric.js';
import {intervals,transit} from './deep-cyberpunk-transit.js';
import {curtains,frontage} from './deep-cyberpunk.js';
import {hash,random,smooth} from '../world-route.js';
import {terrainContact} from './terrain-contact.js';
import {batch,blendTint} from './waterside-kit.js';
import {fabrication,enamel} from './cyberpunk-skin.js';
import {rainCityEnvironment,curbSteam} from './cyberpunk-weather.js';
import {runwayLamps} from './cyberpunk-pavement.js';

const gates=[
 {at:137,label:'七号雨线·跨街车站',form:'rail',sign:'RAIN LINE',w:24,level:10.4},
 {at:7310,label:'南堤压力闸',form:'utility',sign:'C-N 04',w:27,level:12.4},
 {at:18320,label:'铜雨转运港',form:'freight',sign:'CARGO 11',w:35,level:13.8},
 {at:29450,label:'第九层公寓带',form:'terrace',sign:'NINE',w:23,level:12.9},
 {at:41670,label:'双塔高架市集',form:'rail',sign:'MARKET 09',w:31,level:12.1},
 {at:52740,label:'东区换乘厅',form:'rail',sign:'RING 08',w:28,level:11.3},
 {at:64230,label:'黑潮机房 · 散热天廊',form:'utility',sign:'DELTA 06',w:34,level:17.1},
 {at:75580,label:'氧化铜泵房',form:'utility',sign:'PUMP 31',w:29,level:12.8},
 {at:87410,label:'废弃垂直住宅',form:'terrace',sign:'TIER 17',w:25,level:12.6},
 {at:96300,label:'失联货运站',form:'freight',sign:'CARGO 21',w:30,level:13.7},
 {at:103640,label:'北环封存口',form:'freight',sign:'N GATE',w:32,level:13.2}
];
export const spec={
  id:'cyberpunk',label:'霓雨环城',subtitle:'高架雨线与失联的多层街区',length:108000,seed:58091374,
  halfWidth:5.35,baseElevation:11.15,curvature:.47,elevation:.104,wetness:.83,keyLight:[-.36,.28,-.886],
  sun:0xc5dafa,daylight:1.46,terrainLight:.47,fogDensity:.00321,roadStyle:[.065,.84,.84,.81],
  riderTint:[.77,.83,.92],
  palette:{sky:0x1e3553,horizon:0x686879,fog:0x526578,ground:0x394659,shoulder:0x354365,asphalt:0x20293c,lane:0xd8e0cb},
  landmarks:gates.map(({at,label})=>({at,label,approachKm:(at-(at===137?82:105))/1000}))
};

// Opening city blocks are compressed and inhabited in plan, not merely tall.
// The following eleven plots switch density, footprint, profile and material.
const D={
  ring:{set:'terrace',h:57,density:.85,street:[0x667e87,0x7c8c8a,0x766e68,0x76888f],high:[0x677a86,0x567783,0x778889],accent:0xffcb95},
  freight:{set:'shed',h:46,density:.69,street:[0x846e63,0x627978,0x7c8279,0x596c73],high:[0x666f72,0x5e737e,0x7a7b74],accent:0xe6a46a},
  housing:{set:'terrace',h:87,density:.95,street:[0x778e8f,0x747d83,0x7c817c,0x817e7e],high:[0x6c8390,0x5f7585,0x778988],accent:0xffd5ac},
  market:{set:'arcade',h:63,density:.96,street:[0x666f76,0x816c68,0x738786,0x6c808b],high:[0x738492,0x677989,0x849296],accent:0xffca8e},
  server:{set:'rack',h:110,density:.90,street:[0x576b77,0x7b8b8e,0x62777e,0x5b6880],high:[0x5c748a,0x718b9c,0x728289],accent:0x9edfdf},
  works:{set:'rack',h:54,density:.72,street:[0x887b6e,0x747b75,0x6d8485,0x6d787d],high:[0x6d7e87,0x697780,0x83877d],accent:0xf9bd8f},
  quiet:{set:'shed',h:44,density:.57,street:[0x707881,0x687a7c,0x808985,0x5e747a],high:[0x778390,0x69778b,0x727e85],accent:0xbeeff0}
};
const chapters=[
 [0,'ring'],[1750,'works'],[4620,'quiet'],[6470,'ring'],[10300,'freight'],[16500,'freight'],[21000,'quiet'],
 [24700,'housing'],[32100,'ring'],[38000,'market'],[46300,'quiet'],[49100,'ring'],[54100,'housing'],[59800,'server'],
 [68700,'freight'],[72600,'works'],[78600,'quiet'],[82600,'housing'],[91700,'quiet'],[94900,'freight'],[100500,'quiet'],
 [102770,'ring'],[105100,'works'],[106300,'quiet']
];
function district(s){
  let i=chapters.length-1;
  while(i&&chapters[i][0]>s)i--;
  return D[chapters[i][1]];
}
const pick=(r,arr)=>arr[Math.floor(r()*arr.length)];
const seed=(n,k)=>random(hash(Math.imul(n,0x175f51a7)^Math.imul(k,0x25716683)));
export function terrainHeight({s,x,edge,noise:n}){
  // Cross city drainage street: very shallow grade at the road, level
  // excavated blocks, and a worn different level behind the city curtain.
  const bank=smooth(1.1,5.1,edge),blocks=smooth(48,132,edge);
  return -districtDepth(s,x<0?-1:1)*smooth(4.1,21.6,edge)+bank*(-1.22+.75*n(s+x*.31,239,41))+
    blocks*(2.6*n(s+x*.38,584,27)+3.2*n(s-x*.51,1219,13))+
    smooth(158,520,edge)*(5.1*n(s+x*.43,541,87)+12.4*n(s+x*.71,1930,53));
}
export function terrainColor({s,x,edge}){
  const a=.51+.21*Math.sin(s*.0493+x*.331)+.17*Math.cos(x*.317-s*.0186);
  const h=blendTint(0x526166,0x687e80,a);
  return blendTint(h,blendTint(0x516262,0x718384,a),smooth(38,110,edge));
}
export function roadShape({s,nominal}){
  // Straight doors intentionally open toward the rain-line span; parts of the
  // grid fan out later. Preserve nominal height and shared boundary blending.
  const skyStreet=smooth(384,1277,s);
  // Distribute the terminal rise over kilometres so the alien canyon
  // joins a roadway, not a hump at the section marker.
  const exit=165.9*smooth(98600,107300,s);
  return {...nominal,x:nominal.x*(.42+.58*skyStreet),y:nominal.y+exit};
}

function each(from,len,step,offset,f){
  for(let k=Math.ceil((from-offset)/step),s;k*step+offset<from+len;k++){
    s=k*step+offset;f(s-from,k,s);
  }
}
const amber=0xffcc9b,pearl=0xd9f0e8,cyan=0x95dadd,red=0xbd6459,gatePad=7.45;
const plasma=0x69ecff,violet=0xff5f93;
const smokeGlass=0x243d49;
function parcel(ctx,source,u,side,setback,w,d){
  const {THREE:T,road}=ctx,{snap}=source;
  const center=road(u),x0=side*setback;
  let lo=Infinity,hi=-Infinity;
  for(const x of [x0,x0+side*w*.94])for(const z of [0,-.46*d,.46*d]){
    const dx=center.x+x-road(u-z).x;
    const y=snap(u-z,dx).y;
    lo=Math.min(lo,y);hi=Math.max(hi,y);
  }
  const y=hi+.23;
  const p=(x,h,z=0)=>new T.Vector3(center.x+side*(setback+x),y+h,center.z+z);
  return {p,from:lo-y-.72};
}
function footing(b,p,from,w,d,tint){
  const h=-from+.16;
  b.unit(p(w*.5,from+h*.5,0),w+.25,h,d+.22,tint);
  b.unit(p(w*.5,.126,0),w+.29,.258,d+.31,blendTint(tint,0xabb2ad,.27));
}

function frontBuilding(ctx,source,b,haze,u,side,w,d,h,s,lot,options={}){
  const {low}=ctx,{unit,bar}=b,D=district(s),R=seed(lot,side+47);
  const style=options.style??D.set;
  let setback=options.setback??(11.28+R()*5.8);
  const centerX=ctx.road(u).x;
  for(let jj=-d*.5-10;jj<d*.5+10;jj+=2.6)
    setback=Math.max(setback,side*(ctx.road(u+jj).x-centerX)+ctx.widthAt(u+jj)+4.32);
  const p0=parcel(ctx,source,u,side,setback,w,d),p=p0.p;
  const concrete=options.tone??pick(R,D.street);
  footing(b,p,p0.from,w,d,blendTint(concrete,0x293d4a,.57));
  frontage(ctx,b,haze,p,side,w,d,h,lot,options,style,D,concrete,R);
}

function farTower(ctx,source,b,u,side,s,k,x,w,d,h,which){
  const R=seed(k,1309+side*3+which),{p,from}=parcel(ctx,source,u,side,x,w,d);
  const concrete=pick(R,district(s).high);
  footing(b,p,from,w,d,blendTint(concrete,0x354045,.48));
  urbanTower(ctx,b,p,w,d,h,k,which,concrete);
}

function mistVent(b,p,hue){
  const {unit}=b;
  unit(p(0,.055,0),1.52,.12,1.23,0x404e54,'clad');
  unit(p(0,.118,0),1.35,.035,1.06,0x243943,'clad');
  for(let j=-3;j<=3;j++)unit(p(j*.177,.148,0),.064,.055,1.05,hue,'wire');
}
const pots=(side,k)=>k%3===0||k%4===1&&side>0;
const vents=[
 {at:91.3,side:-1,x:9.42},{at:184.2,side:1,x:12.1},
 {at:18194,side:1,x:9.1},{at:41593,side:-1,x:9.2},{at:64211,side:1,x:10.2},
 {at:87318,side:-1,x:9.3},{at:103598,side:1,x:9.1}
];
function street(ctx,source,b,haze){
 const {start,length,low,road,widthAt}=ctx,{snap}=source,{unit,bar}=b,steam=[];
 // Short paving segments conform to the graded driving corridor. The brick
 // face and gutter are off the paved shoulder, not road obstructions.
 each(start,length,12.8,7.81,(u,k,s)=>{
   const q=district(s);
   for(const side of [-1,1]){
     const a=widthAt(u),x0=side*(a+1.04),x1=side*(a+2.43);
     const x2=side*(a+3.94),step=6.36;
     const A=road(u-step,x0,-.052),B=road(u+step,x0,-.052);
     const C=road(u-step,x1,-.203),E=road(u+step,x1,-.203);
     const P=snap(u,x2,-.036),span=B.distanceTo(A);
     const rz=[Math.atan2(B.y-A.y,span),-Math.atan2(B.x-A.x,span),0];
     const deck=blendTint(0x56676d,q.street[Math.abs(k)%4],.39),local=k%5;
     unit(A.clone().lerp(B,.5),.262,.34,span-.034,0x7d8c8d,'clad',rz);
     unit(C.clone().lerp(E,.5),2.46,.34,span-.038,deck,'stone',rz);
     unit(P,1.17,.21,span-.089,0x556b6b,'stone',rz);
     if(!low)for(let j=-2;j<=2;j++){
       unit(road(u+j*2.51,side*(a+1.31),-.019),.092,.121,.121,local===0?0x889ca1:0x3c535c,'clad');
     }
     if(pots(side,k)&&s>40){
       const p=snap(u+2.21,x2+.28*side);
       unit(p.clone().add(new ctx.THREE.Vector3(0,.36,0)),.77,.91,1.56,0x65787b);
       unit(p.clone().add(new ctx.THREE.Vector3(0,.855,0)),.85,.23,1.67,0x8c9694,'clad');
       unit(p.clone().add(new ctx.THREE.Vector3(0,1.009,0)),.56,.16,1.32,0x495954);
       if(local===0)unit(p.clone().add(new ctx.THREE.Vector3(0,1.067,0)),.16,.06,1.25,0x7c826e);
     }
     if(s<170&&s>49&&k%2===0||k%6===2){
       const postX=widthAt(u)+1.35;
       const v0=road(u,side*postX,.06),v1=road(u,side*postX,1.14);
       bar(v0,v1,.122,0x6d7c7c,'clad');
       unit(road(u,side*postX,1.11),.16,.16,.156,0x718b89,'clad');
       unit(road(u-.082,side*postX,.988),.081,.109,.033,q.accent,'lens');
     }
   }
 });
 for(const cue of vents)if(cue.at>=start&&cue.at<start+length){
   const u=cue.at-start,seat=snap(u,cue.x*cue.side),p=(x,y,z)=>seat.clone().add(new ctx.THREE.Vector3(x,y,z));
   mistVent(b,p,0x81908d);steam.push(seat);
 }
 curbSteam(ctx,steam);
}
function lampFrame(d,side){return {u:d-.35,x:side*4.20,y:6.28};}
function lampMast(ctx,b,haze,u,side){
  const {unit,bar}=b,{road,widthAt}=ctx;
  const curb=side*(widthAt(u)+1.59),lens=lampFrame(u,side);
  const at=road(lens.u,lens.x,lens.y);
  unit(road(u,curb,.33),.59,.67,.56,0x5e747b);
  bar(road(u,curb,.544),road(u,curb,6.42),.21,0x6d8791,'clad');
  bar(road(u,curb,6.42),road(u,side*5.10,6.58),.168,0x687881,'clad');
  bar(road(u,side*5.10,6.58),road(lens.u,lens.x,6.47),.12,0x657783,'clad');
  unit(road(lens.u,lens.x,lens.y+.116),.68,.226,.62,0x3e5157,'clad');
  unit(at,.47,.061,.39,amber,'lens');
  haze.glow(at.clone().add(new ctx.THREE.Vector3(0,-.014,.032)),.75,amber,.58,.48);
}
function coveredGate(ctx,source,b,haze,u,gate,k){
 const {THREE:T,road,low}=ctx,{snap}=source,{unit,bar}=b;
 const {form,level,w,sign}=gate,at=road(u),openBridge=gate.at===52740,d=openBridge?6.14:form==='utility'?9.2:form==='freight'?11.2:9.65;
 const floor=0x667984,frame=0x627e88,skin=0x5e747f,soffit=0x394d59,pale=0x8ca8ac;
 const bulk=form==='utility'?0x849294:0x788d96,cross=form==='rail'?0x849ba2:0x7f9596;
 const p=(x,h,z=0)=>new T.Vector3(at.x+x,at.y+h,at.z+z);
 const W=gatePad;
 if(openBridge){
  // The old maintenance crossing has a narrow walkway and real open
  // edges. The space above it is readable between the lattice members.
  unit(p(0,level+.754),w+.27,.28,2.76,frame,'clad');
  for(const z of [-1.39,1.39]){
   unit(p(0,level+.77,z),w+.23,.48,.24,soffit,'folded');
   unit(p(0,level+1.98,z),w+.22,.124,.119,pale,'wire');
   for(let j=0;j<(low?11:17);j++){
    const n=low?11:17,x=w*(j/n-.5),next=x+w/n;
    bar(p(x,level+1.02,z),p(next,level+1.94,z),.074,frame,'clad');
    bar(p(x,level+1.94,z),p(next,level+1.02,z),.064,pale);
   }
  }
  for(let j=-5;j<=5;j++)unit(p(j*w/11,level+.45),.204,.27,d*.99,0x53645c,'folded');
 }else{
  unit(p(0,level+.10),w,1.24,d,soffit,'clad');
  unit(p(0,level+.835,0),w+.69,.27,d+.48,frame,'clad');
 }
 for(const f of [-1,1]){
   const Z=f*d*.50;
   unit(p(0,level+.40,Z),w+.37,openBridge?.255:.735,.32,floor,'clad');
   unit(p(0,level-.343,Z-f*.56),w-.18,openBridge?.228:.647,.38,0x4e6673,'clad');
   unit(p(0,level+1.91,Z-f*.22),w-.13,.133,.159,pale,'clad');
   const m=low?8:14,run=w/m;
   for(let j=0;j<m;j++){
     const x=-w*.5+(j+.5)*run;
     unit(p(x,level+1.37,Z-f*.23),.122,1.08,.116,frame,'wire');
     if(!low)unit(p(x,level-1.03,Z-f*.41),.12,.65,.36,frame,'clad');
   }
   for(let i=0;i<7;i++){
     const x=(i-3)*w/7.6;
     if(i%2===0)bar(p(x-w/14,level+.91,Z-f*.33),p(x+w/14,level+1.91,Z-f*.30),.18,frame,'clad');
   }
   if(form==='rail'||form==='terrace'){
     unit(p(0,level+5.63,Z-f*.094),w+.83,.43,.39,pale,'clad');
     unit(p(0,level+5.77,Z-f*.29),w+.59,.205,.231,skin,'clad');
     for(let i=0;i<7;i++){
       const x=(i-3)*w/6.07;
       unit(p(x,level+3.52,Z-f*.296),.181,4.48,.211,cross,'clad');
       if(form==='rail'&&i%2===0)bar(p(x,level+5.64,Z-f*.220),p(x+w/6.18,level+1.46,Z-f*.220),.125,cross,'clad');
     }
   }
 }
 for(const side of [-1,1]){
   const sx=side*(W+1.32),face=d*.5+.16;
   const G=ctx.road(u),base=Math.min(snap(u,sx).y,snap(u+2,sx).y,snap(u-2,sx).y)-G.y-.48;
   unit(p(sx,base+.43,0),2.36,1.52,d+1.03,floor);
   if(openBridge){
     for(const side2 of [-1,1]){
       const z=side2*d*.422,back=-side2*d*.422,bot=Math.max(base,.24);
       unit(p(sx,bot*.5+base*.5,z),1.51,bot-base+.42,1.51,skin,'wetconcrete');
       unit(p(sx,level*.5+bot*.5,z),.69,level-bot,1.05,pale,'folded');
       for(let k=0;k<3;k++){
         const y=bot+(level-bot)*(k/3);
         bar(p(sx,y,z),p(sx,y+(level-bot)/3,back),.19,frame,'clad');
       }
     }
   }else unit(p(sx,(level+base)*.5,0),1.52,level-base,d-1.19,skin);
   unit(p(sx-side*.49,level*.48,d*.382),.26,level*.969,.168,pale,'clad');
   unit(p(sx-side*.551,level*.65,d*.425),.17,2.41,.116,side>0?cyan:amber,'lens');
   unit(p(sx,level-.44,0),2.41,.89,d+.14,frame,'clad');
   unit(p(sx,level+.958,-.24),2.59,1.79,d-.42,bulk);
   unit(p(sx,level+.519,face-.41),2.09,.33,.51,pale,'clad');
   unit(p(sx,level+1.0,face+.053),2.15,1.13,.081,smokeGlass,'glass');
   if(!low)for(const x of [-.69,.0,.69])unit(p(sx+x,level+.981,face+.105),.086,1.26,.077,pale,'wire');
   const x=side*(W+.058);
   unit(p(x,level-1.10,face-.71),.28,.42,.82,soffit,'clad');
   // An independent fixed catwalk sill and an diagonal V hanger carrying
   // the service load off the arch rib into shoulder columns.
   bar(p(sx,level-3.02,face-.78),p(x-side*3.1,level-.27,face-.74),.24,frame,'clad');
   unit(p(side*(W-1.9),level-.586,face-.802),3.62,.12,.25,side>0?pearl:amber,'lens');
   haze.glow(p(side*(W-1.9),level-.624,face-.793),1.58,side>0?pearl:amber,.48,.32);
   if(form!=='terrace'){
     unit(p(sx+side*2.11,level-.37,0),1.08,1.76,d+.52,floor);
     unit(p(sx+side*2.15,level-1.51,d*.356),.18,3.73,.427,0x597782,'clad');
   }
 }
 if(form==='rail'){
   // Empty two-car sky shuttle. Tapered cab with a black recessed window
   // wall; wet metal shell, flexible inter-car coupling, track in the deck.
   unit(p(0,level+.93,-1.41),w-.77,.24,.13,pale,'wire');
   unit(p(0,level+.936,1.84),w-.77,.23,.13,pale,'wire');
   const train=(x,span,tail)=>{
     unit(p(x,level+1.43,.49),span,.67,3.63,0x6a7778,'clad');
     unit(p(x,level+2.22,.49),span-.11,1.39,3.42,0x828d8c,'clad');
     unit(p(x,level+2.952,.49),span-.33,.335,3.33,0x8d9f9c,'clad');
     unit(p(x,level+1.83,2.246),span-.26,.10,.077,0xa67c65,'clad');
     unit(p(x,level+2.377,2.208),span-.78,1.05,.12,0x273f47,'glass');
     const n=low?4:7;
     for(let q=0;q<n;q++){
       const b=x+span*(q/(n-1)-.5)*.90;
       unit(p(b,level+2.313,2.275),q%3===1?.325:.138,1.178,.114,0x788d8d,'clad');
       if(q===n-2&&tail)unit(p(b+.319,level+2.64,2.287),.46,.073,.031,amber,'lens');
       if(!low&&q%2===0)unit(p(b,level+1.534,2.231),.94,.345,.162,0x747f7f,'clad');
     }
   };
   if(!openBridge){
     train(-w*.236,w*.38,true);
     train(w*.180,w*.409,false);
     unit(p(-w*.03,level+2.17,.49),.51,1.63,2.97,soffit,'clad');
   }
   for(let i=0;i<11;i++){
     const x=(i-5)*w/11;
     unit(p(x,level+5.76,0),openBridge?.232:w/11+.058,openBridge?.146:.315,d+.07,i%2===0?0x5c7480:0x6b8188,'clad',[.095,0,0]);
   }
 }else if(form==='freight'){
   for(let j=0;j<5;j++){
     const x=(j-2)*w*.163,top=2.61+(j%2)*.81;
     unit(p(x,level+.95+top*.5,-1.824),w*.154,top,4.32,j%2===0?0x7b736b:skin,'clad');
     for(let i=0;i<6;i++)unit(p(x+(i-2.5)*w*.022,level+.967+top*.5,.351),.104,top-.187,.119,cross,'wire');
   }
   for(const side of [-1,1]){
     const x=side*w*.332;
     unit(p(x,level+5.31,0),.85,8.66,1.14,cross,'clad');
     bar(p(x,level+9.08,0),p(-x*.76,level+8.26,0),.44,0x74867c,'clad');
     bar(p(x,level+9.08,0),p(x*.45,level+5.48,0),.24,0x81928a,'clad');
   }
 }else if(form==='utility'){
   for(let j=0;j<5;j++){
     const z=-d*.42+j*d*.194,h=level+1.64+.43*(j%2);
     unit(p(0,h,z),w+.4,.58,.69,j%2===0?0x719197:0x8b8c78,'clad');
     unit(p(0,h+.267,z),w+.5,.113,.41,pale,'clad');
   }
   for(const x of [-w*.39,-w*.14,w*.14,w*.39])unit(p(x,level+1.49,0),.911,1.3,d+.66,floor);
 }else{
   for(const side of [-1,1]){
     unit(p(side*w*.311,level+2.12,0),w*.36,2.71,d*.81,skin);
     unit(p(side*w*.309,level+2.14,d*.416),w*.281,1.84,.12,smokeGlass,'glass');
   }
   unit(p(0,level+5.64,0),w+.52,.49,d,frame);
 }
 const textSize=openBridge?.74:k===0?1.36:1.19,textWidth=(openBridge?4:sign.length)*textSize*.857,front=d*.5+.313;
 const neon=k===0?plasma:k===4?violet:k===10?amber:cyan;
 enamel(unit,p,sign.replace(/[0-9]+/g,'').trim(),.11,level+1.44,front,textSize*.77,0x9cacaa,false,false);
 unit(p(0,level+2.391,front+.051),textWidth+.73,.14,.223,soffit,'clad');
 unit(p(0,level+2.37,front+.185),textWidth+.66,.076,.062,k===0?violet:plasma,'lens');
 unit(p(0,level+.51,front+.012),textWidth+.78,.12,.263,soffit,'clad');
 unit(p(0,level+.51,front+.155),textWidth+.72,.067,.052,k===0?plasma:neon,'lens');
 for(const f of [-1,1]){
   const x=f*(textWidth*.5+.53);
   unit(p(x,level+1.443,front+.098),.116,1.94,.185,frame,'clad');
   unit(p(x,level+1.446,front+.211),.078,1.428,.066,k===0?plasma:neon,'lens');
 }
 // Split accents echo the colored route machinery in front; the roof
 // remains dull-wet galvanised steel rather than another panel of light.
 const top=form==='rail'?5.61:form==='freight'?5.98:3.14;
 const sx=k%2?-1:1,cap=sx*(w*.42);
 bar(p(cap,level-1.16,front-.26),p(cap,level+top,front-.28),1.02,0x567985,'clad');
 bar(p(cap,level+top,front-.28),p(cap-sx*w*.14,level+top+2.07,front-.27),.67,0x628590,'clad');
 bar(p(cap-sx*w*.14,level+top+2.07,front-.27),p(cap-sx*w*.23,level+top+2.07,front-.25),.55,0x6b838a,'clad');
 bar(p(cap,level+3.59,front+.22),p(cap,level+top,front+.22),.133,k%2?plasma:violet,'lens');

}

// Three fixed chapter signatures travel with their block, rather than with
// the camera: hydraulic separator, market power/transfer canopy, and relay
// spool for the terminal. Practical bars are also used by the wet-ray pass.
function apparatus(ctx,source,b,haze,u,lamp,k){
 const {road,THREE:T,low}=ctx,{snap}=source,{unit,bar}=b,near=road(u);
 const side=Math.sign(lamp.x),cyanSide=!lamp.t,tint=cyanSide?plasma:violet;
 const paint=cyanSide?0x486d78:0x705464,trim=cyanSide?0x7d9d9c:0x94868b,
       core=cyanSide?0x2e4958:0x453a49,black=0x272e3b;
 const p=(x,y,z)=>new T.Vector3(near.x+x,near.y+y,near.z+z);
 const X=side*(Math.abs(lamp.x)+2.58),J=side*(Math.abs(lamp.x)+4.39);
 const bottom=Math.min(snap(u,X).y,snap(u-2.8,X).y,snap(u+2.8,X).y)-near.y-.52;
 const tall=k===0?12.64:k===2?9.90:k===4?12.12:8.83,depth=k%2===0?4.31:2.98;
 // Plinth conforms to the street; the lamp is on a real overhanging
 // arm tied back into a pair of taller damp service conduits.
 unit(p(X,(bottom+.43)*.5,0),3.55,.43-bottom,depth+.93,0x596c76);
 unit(p(X,.69,0),3.28,.65,depth+.364,trim,'clad');
 unit(p(X,2.26,0),2.72,2.53,depth,paint,'clad');
 unit(p(X,3.63,0),3.14,.29,depth+.31,trim,'clad');
 const front=depth*.5+.03;
 unit(p(X,2.27,front),2.12,1.82,.167,core,'glass');
 for(let i=0;i<(low?4:8);i++){
   const j=(i/(low?3:7)-.5)*1.52;
   unit(p(X,2.24+j,front+.143),2.06,.086,.26,trim,'wire');
 }
 for(const z of [-.61,1.02]){
   const nJ=J-side*.33*z;
   bar(p(nJ,1.04,z),p(nJ,tall-1.03,z),.684,paint,'clad');
   bar(p(nJ,tall-1.03,z),p(nJ+side*1.56,tall+.42,z),.684,paint,'clad');
   bar(p(nJ+side*1.56,tall+.42,z),p(nJ+side*7.84,tall+.42,z),.711,paint,'clad');
   for(const y of [2.37,5.94,tall-1.76])
     unit(p(nJ,y,z),.876,.285,.871,trim,'clad');
   unit(p(nJ-side*.392,4.81,z+.05),.067,1.01,.093,tint,'lens');
 }
 for(const z of [-depth*.47,depth*.47]){
   bar(p(X,1.39,z),p(X,lamp.h+1.16,z),.319,trim,'clad');
   bar(p(X,lamp.h+1.16,z),p(lamp.x,lamp.h+.26,z*.31),.27,trim,'clad');
 }
 const lens=p(lamp.x,lamp.h,0);
 unit(p(lamp.x,lamp.h+.205,.031),.718,.395,2.51,black,'clad');
 unit(p(lamp.x,lamp.h+.088,.069),.722,.127,2.18,paint,'clad');
 unit(lens,.454,.059,2.04,tint,'lens');
 unit(p(lamp.x,lamp.h+.059,1.262),.439,.114,.074,tint,'lens');
 haze.glow(lens.clone().add(new T.Vector3(0,.021,.09)),1.47,tint,.78,.56);
 // Service window below the cantilever reflects the same damp color on
 // its inner sills, not an emissive rectangle pasted to the whole face.
 unit(p(X-side*1.415,2.49,-.337),.231,1.44,2.37,black,'clad');
 unit(p(X-side*1.533,2.58,-.337),.066,1.17,2.16,cyanSide?0x37636f:0x65434e,'glass');
 unit(p(X-side*1.588,3.041,-.337),.089,.065,1.987,tint,'lens');
 const halo=k===0||k===4;
 if(halo){
   const centerX=X+side*.67,centerY=k===0?7.64:6.58,centerZ=front-1.18,radius=k===0?1.91:1.51;
   for(let j=0;j<(low?10:16);j++){
     const a=j*Math.PI*2/(low?10:16),z=(j+1)*Math.PI*2/(low?10:16);
     const from=p(centerX+radius*Math.cos(a),centerY+radius*Math.sin(a),centerZ);
     const to=p(centerX+radius*Math.cos(z),centerY+radius*Math.sin(z),centerZ);
     bar(from,to,.294,trim,'clad',.391);
     if(j%4===0||j%4===1)
       bar(from.clone().add(new T.Vector3(0,0,.238)),to.clone().add(new T.Vector3(0,0,.238)),.107,tint,'lens');
   }
   const c=p(centerX,centerY,centerZ-.05);
   unit(c,.49,.46,.74,core,'clad');
   for(let j=0;j<5;j++){
     const a=j*Math.PI*2/5+.49;
     bar(p(centerX,centerY,centerZ-.13),p(centerX+(radius-.16)*Math.cos(a),centerY+(radius-.16)*Math.sin(a),centerZ-.17),.184,trim,'clad');
   }
   bar(p(X,4.0,centerZ),p(centerX-.59,centerY-radius*.689,centerZ),.438,trim,'clad');
 }else{
   const face=front+.059,y=lamp.h+1.77,w=k===2?3.48:2.65;
   unit(p(X,y,face-.41),w,2.31,.973,black,'clad');
   unit(p(X+side*w*.469,y,face+.126),.076,2.16,.097,tint,'lens');
   unit(p(X,y,face+.09),w*.61,.118,.069,0xa49473,'clad');
 }
 if(k===0){
   // Terrace the entry slope instead of putting modern glass over the soil.
   // Each bay is decked at the high edge of the actual previous-zone grade.
   for(let j=0;j<4;j++){
     const q=u-17.6+j*5.17,at=road(q),off=12.6+Math.abs(j-2)*.35;
     const l=snap(q,off-3.04).y,z=snap(q,off+3.04).y;
     const y=Math.min(l,z)-.52,top=Math.max(l,z)+.09;
     unit(new T.Vector3(at.x+off,(y+top)*.5,at.z),6.13,top-y,5.14,0x526673);
     unit(new T.Vector3(at.x+off,top+.068,at.z),6.25,.16,5.09,0x718d8e,'clad');
     unit(new T.Vector3(at.x+off-3.05,top+.39,at.z),.229,.52,5.08,0x607d82,'clad');
     if(j%2===1)unit(new T.Vector3(at.x+off-3.203,top+.474,at.z),.083,.104,3.21,plasma,'lens');
   }
 }
 if(k===2||k===5){
   // Tall maintenance arms support an asymmetrical segment suspended over
   // half the street. Nothing spans the lower six metres of traffic air.
   const y=k===2?11.92:12.84,d=k===2?4.71:2.82,x=side*2.25;
   unit(p(x,y,-2.74),Math.abs(X-x)*1.08,.653,d,core,'clad');
   unit(p(x,y+.47,-2.74),Math.abs(X-x)*1.08,.167,d+.229,trim,'clad');
   bar(p(J,y+4.38,-2.34),p(x-side*2.11,y+.41,-2.38),.253,trim,'clad');
   bar(p(J,y-3.52,-2.26),p(x-side*1.36,y-.264,-2.21),.42,paint,'clad');
   unit(p(x,y-.373,-2.74),Math.abs(X-x)*.69,.071,.158,tint,'lens');
 }
}

const opened=[
 [83,-1,11.65,18,27.4,18.9,'terrace','07'],[105,1,12.85,20,34.5,15.9,'arcade','RAIN'],
 [156,-1,16.6,22,34.0,26.1,'rack',null],[189,1,12.9,25,40.0,22.9,'terrace','RING'],
 [222,-1,11.72,22,34,17.4,'arcade','CAFE'],[255,1,24.7,34,44,36.3,'rack',null],
 [285,-1,14.4,22,40,28.7,'terrace',null],[325,1,17.2,21,39,22.1,'shed',null]
];
const openingTowers=[
 [124,-1,40,32,43,59.4],[172,1,57,28,37,70.2],[239,-1,47,36,43,83.9],
 [279,1,80,31,53,109.4],[339,-1,83,36,62,125.8],[366,1,42,28,33,59.6],
 [410,-1,48,38,35,62.4],[416,1,72,37,41,95.7],[505,-1,115,54,58,138.7],
 [524,1,125,58,61,151.2],[615,-1,64,39,53,109.3],[624,1,49,34,61,81.7],
 [706,1,100,42,62,164.2],[790,-1,104,49,66,124.9]
];
const lampStart=76.5,lampStep=53.6;
function specialLamps(s){return s<240?s===76.5?-1:s<135?1:0:Math.floor((s-lampStart)/lampStep)%2?-1:1;}
export function keepAtlasLegacy(){return false;}
export function* buildSection(ctx){
 const {start,length,low,group}=ctx;const ground=terrainContact(group,ctx.ground),b=fabrication(ctx),haze=batch(ctx),shell=curtains(ctx);b.wall=shell.wall;
 street(ctx,ground,b,haze);
 yield* urbanGrain(ctx,ground,b,haze,stalls,districtDepth);
 yield* architecturalPodiums(ctx,ground,b,haze);
 yield* futureArchitecture(ctx,ground,b,haze);
 yield* citySteps(ctx,ground,b,haze);
 each(start,length,lampStep,lampStart,(u,k,s)=>{
   const side=specialLamps(s);
   if(side)lampMast(ctx,b,haze,u,side);
 });
 yield;
 for(let k=0;k<runwayLamps.length;k++){
   const l=runwayLamps[k],u=l.at-start;
   if(u>=0&&u<length)apparatus(ctx,ground,b,haze,u,l,k);
 }
 yield;
 for(const [at,style,tag] of intervals){
   if(at>=start&&at<start+length)transit(ctx,ground,b,haze,at-start,style,tag);
 }
 yield;
 for(let k=0;k<gates.length;k++){
   const item=gates[k],u=item.at-start;
   if(u>=0&&u<length)coveredGate(ctx,ground,b,haze,u,item,k);
 }
 yield;
 if(start===0){
   for(let i=0;i<opened.length;i++){
     const [s,side,setback,w,d,h,style,sign]=opened[i],tone=[0x72878c,0x85716a,0x768991,0x718889,0x85766d,0x758894,0x74827c,0x7b8686][i];
     if(districtDepth(s,side)>15||podiumPlot(s,side,19)||stalls.some(x=>x.side===side&&Math.abs(s-x.at)<106))continue;
     frontBuilding(ctx,ground,b,haze,s,side,w,d,h,s,1033+i,{setback,style,sign,stairs:i===0||i===3||i===6,strong:i<5,tone,retail:i===1||i===4});
     yield;
   }
 }else for(const side of [-1,1]){
   const porchSpacing=low?76.8:58.7,offset=side===-1?24.5:51.7;
   each(start,length,porchSpacing,offset,(u,k,s)=>{
     if(s>107830||podiumPlot(s,side,23)||(s>=52698&&s<52825)||districtDepth(s,side)>15||stalls.some(x=>side===x.side&&Math.abs(s-x.at)<93))return;
     const q=district(s),R=seed(k,side+929),gate=gates.find(g=>Math.abs(s-g.at)<121);
     if(gate&&Math.abs(s-gate.at)<24||!gate&&R()>q.density)return;
     const w=13+R()*12,d=19+R()*(porchSpacing-39),typ=q.set;
     const style=R()<.14?'shed':typ,h=style==='shed'?8+R()*10:14+R()*(q.h*.52);
     const near=!!gate;
     const opts={style,retail:typ==='arcade'&&R()>.32,stairs:typ==='terrace'&&R()>.45,
         strong:near,setback:near?12.5+R()*2.2:11.54+R()*9.1};
     
     frontBuilding(ctx,ground,b,haze,u,side,w,d,h,s,k,opts);
   });
   yield;
 }
 for(let i=0;i<openingTowers.length;i++){
   const [at,side,x,w,d,h]=openingTowers[i];
   if(at>=start&&at<start+length)farTower(ctx,ground,b,at-start,side,at,1982+i,x,w,d,h*(districtDepth(at,side)>22?.51:1),i);
 }
 yield;
 for(const side of [-1,1])for(let layer=0;layer<(low?2:3);layer++){
   const pitch=(low?83:68)+(layer*31),offset=8.1+(side+1)*23.1+layer*29.7;
   each(start,length,pitch,offset,(u,k,s)=>{
     if(s<820||(s>=52713&&s<=52840&&layer===0))return;
     const q=district(s),R=seed(k,73+side*3+layer*17),fav=gates.some(g=>Math.abs(g.at-s)<336),
       skyline=q.h*(.61+layer*.285);
     if(R()>(fav?.94:q.density*.82))return;
     const x=layer===0?41+R()*13:layer===1?84+R()*21:149+R()*61;
     const w=16+6*layer+R()*21,d=20+7*layer+R()*28;
     let h=18+skyline*(.71+.98*R());
     if(fav&&R()>.71)h*=1.24;
     if(districtDepth(s,side)>17){if(layer===0)h*=.46;if(layer===1)h*=.59;}
     farTower(ctx,ground,b,u,side,s,k,x,w,d,h,layer);
   });
   yield;
 }
 b.finish();shell.finish();haze.finish();
}
export function lightPaths(ctx){
 const {emit,s,zone,road,low,artLighting}=ctx;
 const gate=gates.find(c=>c.at-s>3.75&&c.at-s<98);
 const boundary=smooth(14,71,s)*(1-smooth(zone.length-276,zone.length-30,s));
 if(boundary<=.001)return;
 const nearby=runwayLamps.filter(x=>x.at-s>7&&x.at-s<48).sort((a,b)=>Math.abs(a.at-s-24)-Math.abs(b.at-s-24));
 let used=0;
 for(const q of nearby.slice(0,low?1:2)){
   const d=q.at-s,fade=smooth(7.,16.,d)*(1-smooth(30.,48.,d));
   const col=q.t?[1.,.36,.64]:[.33,.81,.98],f=Math.sign(q.x);
   if(emit({from:road(q.at,q.x,q.h-.031),to:road(q.at+14.,f*2.44,.097),radius:[.22,2.91],
     density:.303*fade*boundary,color:col,aspect:.72})!==false)used++;
 }
 if(used>=(low?1:2))return;
 if(gate){
   const {at,level}=gate;
   const strength=smooth(3.75,17,at-s)*(1-smooth(73,98,at-s));
   for(const side of (low||used?[-1]:[-1,1])){
     const p=road(at,side*(gatePad-1.90),level-.652);
     p.z+=(gate.form==='utility'?9.2:gate.form==='freight'?11.2:9.65)*.5-.642;
     emit({from:p,to:road(at+16.7,side*1.22,.093),radius:[.31,3.36],
       color:side>0?[.57,.86,.91]:[.98,.74,.48],density:.178*boundary*strength,aspect:.77});
   }
   return;
 }
 if(used)return;
 const t=Math.ceil((s+4.8-lampStart)/lampStep)*lampStep+lampStart,d=t-s;
 const side=specialLamps(t),amp=smooth(4.8,11.3,d)*(1-smooth(43,52,d));
 if(!side||amp<.01)return;
 const lens=lampFrame(t,side);
 emit({from:road(lens.u,lens.x,lens.y-.034),to:road(t+12.1,side*2.04,.084),radius:[.134,2.98],
   color:[.99,.723,.438],density:(artLighting?.dusk ? .19 : .153)*amp*boundary,aspect:.83});
}
export function createEnvironment(env){
  return rainCityEnvironment(env);
}
