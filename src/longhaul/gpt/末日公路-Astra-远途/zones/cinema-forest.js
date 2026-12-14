// A trunk stream draining beneath the highway.  All geographic signals are
// continuous in station, including across the floating-origin chunk seams.
import {smooth,hash,random,clamp,TAU,shade,builder,addAt,mount,repeat} from './upland.js';
const {sin,cos,abs,max,min}=Math;
const notch=(v,a,b)=>1-smooth(a,b,abs(v));
export function opening(s){
 const basin=sin(.0057*s+1.22)+.64*cos(.0125*s-1.21)+.48*sin(.021*s+.47);
 const flood=max(notch(s-165,143,336),notch(s-55520,91,200),notch(s-94670,114,211));
 // The spring-fed backwater and the waterfall amphitheatre have their own
 // surveyed retaining banks. Meet them with a tangent, not a vertical cut.
 const keep=max(notch(s-75951,41,110),notch(s-55849,130,189),notch(s-27864,33,95));
 return (1-keep)*max(flood,smooth(-.59,.91,basin))*smooth(-225,1,s)*(1-smooth(107664,108263,s));
}
export function uplifts(s,x,e,old,center,noise){
 if(e<2)return old;
 const d=abs(x),eastern=x>0;
 let h=old;
 if(eastern&&d<154){
  const a=opening(s)*smooth(2,8,e)*(1-smooth(87,154,d));
  if(a){
   const channel=18.2+6.87*sin(.0041*s+.2)+3.18*cos(.013*s);
   const fall=smooth(4.6,center*.89,d),clay=.91*noise(s+d*.59,17,7311);
   const basin=-channel*fall-3.2*notch(d-center,4,12)+clay*(1-.87*fall);
   const rise=1.07*channel*smooth(center+4,center+52+12*cos(s*.017),d);
   const shelf=5.2*smooth(center+17,center+27,d)*noise(s-d*.4,37,2031);
   h+=a*(basin+rise+shelf-old);
  }
 }
 if(d<56)return h;
 const k=eastern?1:-1,u=s+310*k;
 const first=144+32*sin(.007*u)+16*cos(.024*u);
 const r=d-first;
 const ribs=1-abs(noise(u+.21*d,74,921)),fans=noise(u-.16*d,36,1733);
 // A dark, broken shoulder in front of a high granodiorite headwall and an
 // independent downrange skyline. The gashes are oblique to the road.
 const spur=(17+17.4*noise(u,183,671)+7.8*ribs+4*fans)*notch(r,4,64);
 const ramp=d-259-40*sin(.009*u)-28*cos(.0047*u);
 const rake=u+d*.51+32*noise(u,107,2723);
 const high=(61+38*noise(rake,177,718)+26*ribs+12*fans+17*noise(u,296,221))*notch(ramp,6,117);
 const skyline=d-488+82*cos(.003*u);
 const crest=(164+89*noise(u+d*.11,249,717)+39*ribs+29*fans)*notch(skyline,7,190);
 return h+smooth(56,112,d)*(spur*.53+high*(.81+.19*sin(s*.007))+crest);
}

// A broken-edged sapwood silhouette at the very back of the valley. The
// radial scallops are separate whorls with light-catching turned tips.
function fir(T,v){
 const b=builder(T),r=random(9001+v*107);
 const tip=t=>b.vec(.041*t*t,t,.034*sin(6*t));
 const crown=v?[.364,.457,.369]:[.489,.519,.278];
 // The upper site is a spray of needle fans. The other is a mountain
 // alder with a shallow, knuckled dome. Each cluster has a dark belly.
 const n=v?11:7;
 b.beam(tip(-.12),tip(.79),.037,.042,[.229,.201,.162],1);
 for(let j=0;j<n;j++){
  const t=v?.28+.059*j:.49+.049*j,phi=j*2.394;
  const span=v?(.179-.108*j/n)*(.63+.58*r()):.148+.109*r();
  const center=addAt(T,tip(t),cos(phi)*span*.57,.019,sin(phi)*span*.57);
  const edge=v?4:6,peak=addAt(T,center,-.031,.139+.04*r(),.018);
  const base=addAt(T,center,0,-.116,0),row=[];
  for(let i=0;i<edge;i++){
   const a=TAU*i/edge+phi,d=span*(.79+.54*r());
   row.push(addAt(T,center,cos(a)*d,-.091+.148*r(),sin(a)*d));
  }
  for(let i=0;i<edge;i++){
   const a=row[i],z=row[(i+1)%edge];
   b.tri(a,z,base,shade(crown,.61+.13*r()),2);
   b.tri(a,z,peak,shade(crown,.817+.17*r()+.16*j/n),2);
  }
 }
 return b.geometry();
}
function* flanks(c,mat){
 const {THREE:T,ground,start,length,group,seed,low}=c;
 const r=random(hash(seed^23194712)),stands=[[],[]];
 for(let k=0;k<(low?33:49);k++){
  const u=r()*length,s=start+u,side=r()>.18?1:-1;
  const x=side*(54+197*r()**1.4),h=10+19*r(),alders=r()>.57;
  for(let n=0;n<6;n++){
   const t=clamp(u+(r()-.5)*35,.21,length-.21),d=x+36*(r()-.5);
   if(d>0&&d<84&&opening(s)>.22)continue;
   const H=(.63+.67*r())*h*(alders?.73:1),W=H*(.79+.76*r());
   stands[alders?0:1].push([ground(t,d,-H*.136),W,H,W,r()*TAU,.063*(r()-.5)]);
  }
  if(k%15===0)yield;
 }
 for(let [i,list] of stands.entries())if(list.length){
  repeat(T,group,fir(T,i),mat,list);
  group.children.at(-1).name='valley / watershed canopy '+i;
 }
}

// A hand-hewn barrier, not a strip: pegs, raised end grain, separate
// overlapping rails, and a foot buried to the surface of each cut bank.
function* barrier(c,b,decals){
 const {THREE:T,start,length,ground,widthAt}=c;
 const post=[.49,.339,.202],sap=[.68,.51,.323],iron=[.31,.31,.292];
 const span=3.2;
 const stake=s=>{
  const u=s-start,x=widthAt(u)+1.61+.078*sin(s*.077);
  return ground(u,x,.057);
 };
 const enabled=i=>{
  const s=(i+.5)*span;
  return opening(s)>.57&&sin(.031*s+.1)+.63*cos(.007*s+.52)>-.64&&
   ![159,18405,18429,27845,55488,55543,84361,94607,94671].some(v=>abs(s-v)<7);
 };
 const one=p=>addAt(T,p,-.11,.676,0);
 for(let i=Math.ceil(start/span);i*span<start+length;i++){
  if(!enabled(i))continue;
  const s=i*span,u=s-start,p=stake(s),q=stake(s+span);
  const a=one(p),z=one(q),r=random(hash(i^0x71831));
  const tint=shade(post,.89+.27*r());
  const pin=(v,off)=>{
   const h=.91+.066*r();
   b.beam(addAt(T,v,0,-.48,0),addAt(T,v,.028,h,0),.21,.217,tint,1);
   b.box(addAt(T,v,.028,h+.011,0),.21,.022,.217,sap,1);
   b.box(addAt(T,v,-.195,.678,0),.04,.087,.092,iron,0);
   if(i%5===0)b.box(addAt(T,v,-.115,.843,0),.038,.093,.169,[1,.755,.23],6);
   decals.push([off,widthAt(off)+1.62,.39,.48,.61,.05]);
  };
  pin(p,u);if(!enabled(i+1))pin(q,u+span);
  b.beam(a,z,.139,.215,tint,1);
  b.beam(addAt(T,a,0,.116,0),addAt(T,z,0,.116,0),.14,.024,sap,1);
  b.beam(addAt(T,a,.021,-.35,0),addAt(T,z,.021,-.35,0),.084,.122,shade(post,.81),1);
  if((i&31)===0)yield;
 }
}
export function* sideValley(c,mat,decals){
 yield* flanks(c,mat);
 yield* fireweed(c,mat);
 const b=builder(c.THREE);
 yield* barrier(c,b,decals);
 const rail=mount(c.THREE,c.group,b,mat);
 if(rail)rail.name='valley / hewn edge';
}

// A living transition from gravel to soil: recurved leaves, the reddish
// peduncle and an asymmetric flowering raceme. Collapses into the verge
// beyond the existing 190/225 m streaming hysteresis.
function* fireweed(c,mat){
 const {THREE:T,group,seed,start,length,low,widthAt,ground}=c;
 const b=builder(T),r=random(30893),plants=[];
 for(let j=0;j<17;j++){
  const a=TAU*r(),u=.22+.61*r(),h=.28+.54*r(),ink=shade([.523,.634,.254],.77+.49*r());
  const w=.035+.063*r(),x=.311*cos(a),z=.31*sin(a);
  const at=(t,d)=>b.vec(x*(.31+u*t*t*2)-d*w*sin(a),-.07+h*(1.54*t-.72*t*t),z*(.31+u*t*t*2)+d*w*cos(a));
  b.quad(at(0,-.71),at(0,.71),at(.53,.77),at(.53,-.77),shade(ink,.73),2);
  b.tri(at(.53,-.77),at(.53,.77),at(1,0),ink,4);
 }
 for(let k=0;k<2;k++){
  const x=(r()-.5)*.84,z=(r()-.5)*.81,h=.71+.45*r(),tint=k?[.91,.618,.205]:[.94,.77,.343];
  const p=t=>b.vec(x+.1*t*t,h*t,z-.071*t);
  b.tri(p(0),addAt(T,p(0),.026,0,0),p(1),[.462,.483,.211],2);
  for(let j=0;j<7;j++){
   const a=2.413*j,t=.616+.056*j,w=.084-j*.005;
   const q=p(t),z=addAt(T,q,cos(a)*w,.034,sin(a)*w);
   b.tri(q,addAt(T,z,-.053*sin(a),.051,.053*cos(a)),addAt(T,z,.053*sin(a),.064,-.053*cos(a)),tint,4);
  }
 }
 const rand=random(hash(seed^0x514327));
 for(let side of [-1,1])for(let j=0,n=Math.ceil(length/(low?7.6:4.7));j<n;j++){
  const t=(j+rand())*length/n,s=start+t;
  const height=.56+.33*sin(s*.087+side)+.11*cos(s*.17);
  const verge=side<0||opening(s)>.37;
  if(!verge&&rand()<.55||height<.23)continue;
  const edge=1.23+.94*rand();
  for(let i=0;i<3;i++){
   const u=clamp(t+(rand()-.5)*4,.05,length-.05),h=(.79+.77*rand())*height;
   const d=max(edge+1.56*(rand()-.34),.35+.78*h);
   plants.push([ground(u,side*(widthAt(u)+d),-.034),h,h*(.83+.38*rand()),h,rand()*TAU,.12*(rand()-.5)]);
  }
  if(j%36===0)yield;
 }
 if(!plants.length)return;
 repeat(T,group,b.geometry(),mat,plants);
 const o=group.children.at(-1);o.name='valley / fireweed';
 (group.userData.fieldLod??=[]).push([o,{visible:false}]);
}
