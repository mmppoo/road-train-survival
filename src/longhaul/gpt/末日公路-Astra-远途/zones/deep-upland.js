import {croft7460} from './tactile-upland.js';
import {moraine,lakeside} from './cinema-upland.js';
import {random,hash,smooth} from '../world-route.js';
import {fieldStock} from './highland-field-material.js';
import {fieldAssembler,fieldTrees,fieldPut,fieldCroft} from './highland-field-geometry.js';
import {rockFoot} from './terrain-contact.js';
import {inlet,fell} from './deep-upland-land.js';
import {buildYards} from './deep-upland-yards.js';

const {abs,min,max,sin,cos,PI}=Math, TAU=2*PI;
const retained=new WeakMap();
function stonework(ctx){
 const {THREE:T,atlasStock:P,atlasShade,atlasUniforms}=ctx;
 const key=atlasUniforms??P;
 if(retained.has(key))return retained.get(key);
 const map={};
 for(const kind of ['cliff','moss','boulder','meadow','needle','bark','wood','wall','roof','deep-glass','mortar','shutter']){
  const m=fieldStock(T,P,kind).clone();
  m.userData.keepAcrossChunks=true;
  if(kind==='cliff')m.color.set(0xe6d5b2);
  if(kind==='roof')m.color.set(0xc2562b);
  if(kind==='needle'){m.color.set(0xc0ecb5);m.emissiveMap=m.map;m.emissive.set(0x79b056);m.emissiveIntensity=.41;}
  if(kind==='wall')m.color.set(0xf4efda);
  if(['wall','roof','mortar','bark','wood','cliff','moss'].includes(kind)){
   m.emissiveMap=m.map;m.emissive.set(kind==='roof'?0xf27034:0xf5e2ba);m.emissiveIntensity=kind==='wall'?.81:kind==='roof'?.79:.37;
  }
  map[kind]=atlasShade?atlasShade(m,.89):m;
 }
 retained.set(key,map);
 return map;
}

const reserves=[
 [7481,78,-1],[16355,92,-1],[25988,61,-1],[35424,81,1],
 [44803,63,1],[54969,75,-1],[64221,56,-1],[74065,90,-1],[86338,80,1],
 [98954,105,1],[98926,74,-1],[103750,45,-1],[107653,65,-1]
];
function occupied(s,side){
 for(const [x,w,i] of reserves)if(i===side&&abs(s-x)<w)return true;
 return false;
}
const water=(s,side)=>{const l=inlet(s);return side>0&&!!l&&abs(s-l.s)<1.04*l.d;};
function* flora(ctx,stock){
 const {THREE:T,group,atlasStock:P,start,length,low,ground:G,road,widthAt,seed}=ctx;
 const rng=random(hash(seed^0xfbe65cb)),bands={tall:[],ridge:[],scree:[],low:[],sod:[],reed:[],fine:[],pine:[],fir:[]};
 const put=(n,geo,k,rows,alpha=false)=>fieldPut(T,group,P.meshes[geo]??geo,stock[k],rows,'fell / '+n,alpha);
 // Pick the strike before seating a scan. The swept road edges, not the
 // centreline at the object origin, define a safe volume through a bend.
 function face(u,side,size,height,offset,turn,bg=false){
   const s=start+u;if(occupied(s,side)||water(s,side)||s>7410&&s<7590&&side>0)return;
   const yaw=-side*PI*.5+turn;
   const A=5.18*size,B=2.73*size*(bg?1.08:.86);
   const sx=abs(cos(yaw))*A+abs(sin(yaw))*B,sz=abs(sin(yaw))*A+abs(cos(yaw))*B;
   const base=road(u).x;
   let verge=0;
   for(let i=-2;i<=2;i++){const q=u+sz*i*.5;verge=max(verge,widthAt(q)+side*(road(q).x-base));}
   const x=side*(sx+verge+offset+.69),p=G(u,x);
   const lip=G(u,x-side*.82*sx).y,centre=p.y;
   p.y=min(centre,lip)-height*2.11-.5;
   const h=max(height,(centre-p.y+2.91)/10.52);
   const rows=bg||bands.tall.length>=(low?2:5)?bands.ridge:bands.tall;
   rows.push([p,yaw,size,h,size*(bg?1.08:.86),.78+.22*rng()]);
 }
 // Granite occurs in staggered, partially buried runs, not lone identical
 // cliffs at a fixed interval. The loch margin stays open to the water.
 for(const [s,side,size,h,d,turn] of [
   [7433,1,1.28,.75,.47,.14],[7452,1,1.89,1.18,.67,-.22],
   [7463,1,1.49,1.57,.66,.19],[7479,1,2.24,1.79,.51,-.14],[7494,1,1.76,1.48,1.93,.29],
   [7507,1,1.29,1.56,.9,-.24],[7521,1,1.21,.91,1.41,.21],
   [16299,-1,1.71,.96,.47,.26],[54915,-1,1.22,.68,.27,.14],
   [98895,-1,1.58,1.12,1.16,.06],[98908,-1,1.43,.85,1.33,.21],
   [103702,1,1.42,.89,.87,.28],[103727,1,1.21,.91,1.97,.02]
 ])if(s>=start&&s<start+length)face(s-start,side,size,h,d,turn);
 const step=91;
 for(let k=Math.floor(start/step)-1;k<=Math.ceil((start+length)/step);k++){
  const r=random(hash(k^0x94102a43)),s=k*step+19+r()*45;
  const bank=fell(s,-1)>fell(s,1)?-1:1;
  const f=fell(s,bank),saddle=sin(s*.0064-.14)+.38*cos(s*.021);
  const side=water(s,bank)||occupied(s,bank)?-bank:bank;
  const open=abs(saddle)<.33&&f<.69;
  const count=open?1:2+Math.floor(f*2.02+.41*r());
  let z=s-17,heading=.42*(r()-.5);
  for(let j=0;j<count;j++){
   const u=z-start,sz=(.81+1.14*r())*(.78+.46*f);
   const h=(.51+.73*r())*(open?.62:1.06);
   const y=heading+.43*(r()-.5),setback=open?6+r()*12:1.45+r()*5.64;
   if(u>0&&u<length)face(u,side,sz,h,setback,y);
   z+=sz*(6.93+2.53*r());
  }
  if(s>=start&&s<start+length&&f>.36)face(s-start,side,2.2+2.5*r(),1.03+1.52*r(),22+22*r(),heading+.45,true);
  yield;
 }
 if(bands.tall.length){
   const near=put('tor fronts','cliff','cliff',bands.tall);
   const far=put('tor fronts LOD','cliff_lod','cliff',bands.tall);
   far.visible=false;(group.userData.fieldLod??=[]).push([near,far]);
 }
 put('outlying granite','cliff_lod','cliff',bands.ridge);
 // Small deposits migrate down the exposed side, with a second lichen
 // belt at the base and an asymmetric grass edge on the opposite turf.
 const n=low?32:52;
 for(let j=0;j<n;j++){
   const u=2+(length-4)*(j+rng())/n,s=start+u;
   const side=(rng()<.47?-1:1),m=fell(s,side);
   if(occupied(s,side)&&rng()>.31)continue;
   const sz=(.22+1.42*rng()**1.6)*(.63+.75*m),depth=.66+sz*1.69+12.1*rng()**2;
   const x=side*(widthAt(u)+depth),b=rockFoot(G,u,x,sz,sz*1.35,.24);
   const moss=j%4===1&&sz>.35;
   (moss?bands.scree:bands.low).push([b,rng()*TAU,sz*(moss?.69:1.19),sz*(moss?.74:1)*(.54+.61*rng()),sz*(moss?.58:1),.75+.25*rng(),rng()*.21-.1,rng()*.18-.09]);
   if(j%12===11)yield;
 }
 put('moraines','boulder_lod','boulder',bands.low);
 put('lichen','moss_4','moss',bands.scree);
 const edges=low?88:180;
 for(let i=0;i<edges;i++){
   const u=2+(length-4)*(i+rng())/edges,side=rng()>.46?1:-1,s=start+u;
   const flush=.5+.5*sin(s*.052+side*2.61),base=widthAt(u)+.81+6*rng()**3.2;
   const y=.93+1.76*rng();
   for(let j=0;j<1+flush*(low?1.4:3.7);j++){
     const t=u+(rng()-.5)*3.78,x=side*max(widthAt(t)+.98,base+1.5*(rng()-.52));
     const kind=j===0&&i%3===1?'sod':j%2?'reed':'fine';
     const size=y*(.47+.71*rng())*(kind==='fine'?1.65:1.11);
     bands[kind].push([G(t,x,-.016),rng()*TAU,size,size*(.82+.3*rng()),size,.71+.29*rng(),.14*rng(),-.23-.27*rng()]);
   }
   if(i%24===23)yield;
 }
 for(const [k,i] of [['sod',1],['reed',3],['fine',4]])put('tuft '+i,'grass_'+i,'meadow',bands[k]);
 // Windswept shelter belts gather at sheepfolds, exposed stations and the
 // old post inn. Their fans are cut out again in the sun depth pass.
 function pine(u,x,h,kind){
   if(u<.1||u>=length||abs(x)<widthAt(u)+h*.39+1.)return;
   const p=G(u,x,-.25);
   bands[kind].push([p,rng()*TAU,h*(.93+.23*rng()),h,h,.72+.26*rng(),.06*(rng()-.5),-.034-.101*rng()]);
 }
 const groveR=random(hash(seed^0x37b82f));
 for(let j=0;j<3;j++){
   const side=groveR()>.5?1:-1,z=(.17+.33*j)*length,s=start+z;
   const shelter=cos(.00131*s+.56)+.69*sin(.009*s);
   if(shelter<-.34||occupied(s,side)||water(s,side))continue;
   const mean=11+13.7*groveR();
   for(let i=0;i<2+3.5*shelter;i++){
     const u=z+10.1*(i-2.37)+groveR()*10.8;
     pine(u,side*(mean+11.4*groveR()),5+groveR()*8.9,i%3===0?'pine':'fir');
   }
 }
 for(const [s,x,h] of [
  [7440,-10,9],[7469,-28,15],[7506,-19,10],[7531,-11,8],[16328,-24,14],[16376,-16,13],
  [35366,13,9],[35451,15,10],[44810,-14,7],[54946,-21,7.6],[54978,-32,11],
  [98879,-12,11.2],[98909,10.8,9],[98920,28,13.5],[98946,26,14],[98965,-14,10.8],[98980,-9,8.7],
  [99002,12,9.2],[99021,23,14.3],[99026,35,15.1],[107625,-19,8],[107673,-26,10]
 ])pine(s-start,x,h,h>10?'fir':'pine');
 const canopy=[[],[]];
 yield* moraine({...ctx,grove:(u,x,h,k)=>{
    if(abs(x)<21)return pine(u,x,h,k);
    const L=canopy[k==='fir'?1:0],p=G(u,x,-.33);
    L.push([p,groveR()*TAU,h*(.91+.21*groveR()),h,h,.78+.21*groveR(),.03*(groveR()-.5),-.032-.094*groveR()]);
 }});
 for(const [i,rows] of canopy.entries())if(rows.length){
   const [wood,crown]=fieldTrees(T,P,i,true);
   put('distant trunks',wood,'bark',rows);
   put('distant fronds',crown,'needle',rows,true);yield;
 }
 for(const [i,k] of ['pine','fir'].entries())if(bands[k].length){
   const [wood,crown]=fieldTrees(T,P,i,low);
   put(k+' branches',wood,'bark',bands[k]);
   put(k+' fronds',crown,'needle',bands[k],true);yield;
 }
}
const hamlets=[
 [7519,-14,.11,6.2,4.6,2.4,1],
 [16372,-14,.31,7.1,5.2,3.6,1],[35395,16,-.59,7.1,8.3,3.6,0],
 [35439,22,-.18,5.7,4.5,2.7,2],[64254,-14,.41,5.5,6.1,2.72,2],
 [98931,24.6,-.88,7.4,8.8,3.59,0],[98949,-13.2,.37,5.7,6.9,2.89,1],
 [98969,22,-.41,8.2,9.3,4.13,1],[98993,14,-.61,5.1,6.2,2.47,2],
 [107637,-14,.61,6.1,7.4,2.92,0]
];
function* houses(ctx,stock){
 const {start,length,seed,ground,group}=ctx,r=random(hash(seed^0xf196b4d4));
 const list=hamlets.filter(([s])=>s>=start&&s<start+length);
 // A ruined croft in an otherwise empty lee. Reject ledges with large
 // changes of elevation instead of suspending the house over a ravine.
 if(!list.length&&length>=360&&r()<.124&&ctx.hero<.2){
   const u=72+r()*212,s=start+u,f=fell(s,1)>.4?-1:1,x=f*(12.9+r()*6.6);
   const q=[-4,4].flatMap(k=>[-4,4].map(b=>ground(u+k,x+b).y));
   if(max(...q)-min(...q)<1.97&&!water(s,f)&&!occupied(s,f))
    list.push([s,x,-.71*f*r(),4.7+1.2*r(),5.6+2.1*r(),2.56+.69*r(),r()>.52?2:1]);
 }
 for(const [s,x,yaw,w,d,h,variant] of list){
   const c=group.children.length;
   const {q,half,length:front}=fieldCroft(ctx,{snap:ground},{s,x,yaw,w,d,h,variant},r,ctx.atlasStock);
   const a=ctx.a,oak=[.39,.276,.191],pearl=[.844,.757,.548],dark=[.179,.243,.281],metal=[.308,.331,.335];
   for(const side of [-1,1]){
     const cx=side*half*.666,z=front+.185,ww=Math.min(.53,half*.233);
     const win=(x,y,d=0)=>q(cx+x,y,z+d);
     const glow=side>0&&variant!==2;
     a.quad(win(-ww,.94),win(ww,.94),win(ww,2.13),win(-ww,2.13),glow?[.836,.632,.366]:dark,glow?6:5);
     for(const y of [.91,1.62,2.16])a.beam(win(-ww-.089,y,.047),win(ww+.089,y,.047),.082,.083,pearl,1);
     for(const j of [-1,0,1])a.beam(win(j*ww,.88,.052),win(j*ww,2.21,.052),.083,.091,oak,1);
     a.beam(win(-ww-.143,.84,.08),win(ww+.143,.84,.08),.229,.094,metal,5);
     const t=side*(ww+.26);
     for(let i=0;i<4;i++)a.beam(win(t-.154+i*.097,.99,.031),win(t-.154+i*.097,2.1,.091),.087,.066,metal,1);
     for(const y of [1.17,1.91])a.beam(win(t-.216,y,.14),win(t+.207,y,.14),.055,.084,oak,1);
   }
   // Stone sill baskets, painted slats and high gable vents break up the bare stone.
   const top=h+.97+w*.227,z=front+.28;
   const beam=(X,Y,E,B,d,l,c,k=1)=>a.beam(q(X,Y,z),q(E,B,z),d,l,c,k);
   for(const side of [-1,1]){
     beam(.06,top-.16,side*(half+.21),h-.17,.168,.127,oak);
     beam(half*.59*side,h-.08,0,h+.85,.096,.093,oak);
     const cx=side*half*.666;
     for(const y of [.62,.73,.85])a.beam(q(cx-.75,y,z+.36),q(cx+.75,y,z+.36),.103,.09,oak,1);
     for(const e of [-1,1])a.beam(q(cx+.71*e,.73,z-.09),q(cx+.71*e,.73,z+.36),.106,.338,oak,1);
     for(let v=0;v<15;v++){
       const x=cx-.65+r()*1.3,L=.051+.064*r(),y=.89+.24*r(),Z=z+.15+r()*.24;
       a.tri(q(x-.059,.77,Z),q(x+.073,.77,Z),q(x+.014,y,Z),[.188,.336,.126],3);
       const col=v%4?[.96,.201,.141]:[.993,.875,.72];
       for(let j=0;j<4;j++)a.tri(q(x,y,Z),q(x+L*cos(j*1.57),y+L*sin(j*1.57),Z+.061),
          q(x+L*cos((j+1)*1.57),y+L*sin((j+1)*1.57),Z+.061),col,4);
     }
   }
   beam(-half-.18,h-.09,half+.18,h-.09,.141,.141,oak);
   beam(.02,h-.09,.02,top-.21,.156,.136,oak);
   a.box(q(0,h+.91,z+.086),.79,.81,.098,dark,5);
   for(let j=0;j<6;j++)a.beam(q(-.47,h+.526+.145*j,z+.18),q(.46,h+.526+.145*j,z+.18),.093,.076,pearl,1);
   for(const i of [-1,1]){
     const x=-.19+.93*i,z=front+.98;
     a.beam(q(x,-.28,z),q(x,2.23,z),.117,.139,oak,1);
     a.beam(q(x,1.64,z),q(x,2.36,front+.12),.081,.079,oak,1);
     a.beam(q(x,2.22,z+.17),q(x,2.46,front-.12),.12,.103,metal,5);
   }
   for(let j=0;j<7;j++){
     const x=-1.36+.34*j;
     a.quad(q(x,2.49,front),q(x+.339,2.49,front),q(x+.339,2.19,front+1.32),q(x,2.19,front+1.32),metal.map(c=>c*(.84+.26*r())),5);
   }
   a.beam(q(-1.36,2.17,front+1.32),q(1.04,2.17,front+1.32),.131,.115,oak,1);
   for(let i=c;i<group.children.length;i++){
    const o=group.children[i],kind=o.name.split(' / ')[1];
    o.name='fell / post house '+kind;o.material=stock[kind];
   }
   yield;
 }
}
export function* highMoor(ctx){
 if(!ctx.atlasStock||ctx.start<1536)return;
 const stock=stonework(ctx);
 yield* flora(ctx,stock);
 yield* houses(ctx,stock);
 yield* croft7460(ctx,stock);
 yield* lakeside(ctx,inlet);

 const stone=fieldAssembler(ctx.THREE),slate=fieldAssembler(ctx.THREE);
 yield* buildYards(ctx,stone,slate);
 for(const [a,k] of [[stone,'wall'],[slate,'roof']])if(a.count){
  const m=new ctx.THREE.Mesh(a.build(),stock[k]);
  m.name='fell / fitted '+k;
  ctx.group.add(m);
 }
}
