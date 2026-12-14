import {markers,wind} from './waterside-kit.js';
const red=0xdf5b27,gold=0xebb056,limestone=0xced7d0,slate=0x293d49,edge=0x718991;
const TAU=2*Math.PI;

// Each ring is a real annulus with four bands, held on the landward face
// of a framed bracket. Open centres reveal the mesh behind.
function lifering(p,b,g,low){
 const n=low?16:28;
 const section=a=>{
  const r=Math.sin(a),t=Math.cos(a);
  return [[-.069,.423],[-.103,.354],[-.064,.267],[.038,.266],[.074,.363],[.04,.421]].map(
   ([x,R])=>p(x,r*R,t*R));
 };
 for(let i=0;i<n;i++){
  const a=i*TAU/n,z=(i+1)*TAU/n;
  g.loft(section(a),section(z),i%(n/4)<n/14?0xfff5dd:0xff571d);
  if(!low)b.line(p(.012,.473*Math.sin(a),.473*Math.cos(a)),p(.012,.473*Math.sin(z),.473*Math.cos(z)),.033,limestone);
 }
 for(const d of [-.19,.19])b.box(p(.039,.322,d),.156,.103,.068,slate);
}

// Fixed storm gallery: hoods overshoot an open rack so its depth is readable
// past the near end; conduits dog-leg around each projecting louvred box.
export function pumpCasing(ctx,b,g,u,f){
 const {THREE:T,road,low,start}=ctx,root=road(u),slope=(road(u+5).x-road(u-5).x)*.1;
 const p=(x,y,z)=>new T.Vector3(root.x+f*x+slope*z,root.y+y,root.z-z);
 const B=(x,y,z,w,h,d,c,m=0)=>b.box(p(x,y,z),w,h,d,c,[0,-Math.atan(slope),0],m);
 const L=(x,y,z,X,Y,Z,w,c,kind)=>b.line(p(x,y,z),p(X,Y,Z),w,c,kind);
 const site=start+u,step=site<35200?0:site<71900?1:2;
 const half=[5.5,7.7,4.4][step],h=[3.91,5.12,3.36][step],trim=[0xb76843,0xd58445,0xbf9a53][step];
 const cap=t=>[[7.12,h-.26],[6.66,h-.26],[6.57,h-.115],[6.57,h+.06],[6.69,h+.119],[7.19,h+.119]].map(([a,y])=>p(a,y,t));
 const lip=half+.26;
 g.loft(cap(-lip),cap(lip),[0x46515a,0x7b6559,trim,0xdb9c68,0xa8a898]);
 for(const t of [-lip,lip])g.cap(cap(t),trim);
 const pipes=(x,y,a,z,r,c)=>L(x,y,a,x,y,z,r,c,'rod');
 for(const d of [-1,1]){
  const z=d*half;
  L(6.8,h-.14,z,6.79,.31,z,.191,edge,'rod');
  L(6.79,.31,z,7.82,.13,z,.196,slate,'rod');
  for(let y=.37;y<h-.34;y+=.96){
   L(6.72,y,z,6.72,y,z+.11,.267,trim,'rod');
   L(6.81,y,z,8.28,y,z,.066,slate);
  }
 }
 // Open pipe tray under the eave, with insulated bands and paired feeds.
 for(const [x,y,d,col] of [[7.36,h-.43,.26,red],[7.5,h-.78,.188,0xa5c8c9],[7.22,h-.95,.092,slate]]){
  pipes(x,y,-half,half,d,col);
  for(let j=-half;j<=half+.01;j+=2.2)pipes(x,y,j-.074,j+.069,d*1.23,slate);
 }
 for(let j=0;j<Math.round(half/1.1);j++){
  const centre=-half+(j+.5)*2.2;
  const active=j===1||j===Math.round(half/1.1)-2;
  L(7.08,h-.24,centre-1.1,7.08,h-1.08,centre-1.1,.069,limestone);
  L(7.08,h-1.08,centre-1.1,8.21,h-1.08,centre-1.1,.071,limestone);
  if(active){
   // Technical glazing recessed behind the projecting mullions.
   for(let i=-1;i<=1;i++)B(8.57,2.12,centre+.662*i,.069,1.24,.597,i?0xffc575:0xffddaf,1);
   B(8.078,1.86,centre,.079,.086,2.01,slate);
   B(8.171,2.81,centre,.77,.161,2.14,trim);
   continue;
  }
  if(j%3===2)continue;
  const y1=h-1.23;
  B(7.68,(.33+y1)/2,centre,.68,y1-.33,1.88,slate);
  B(7.31,.78,centre,.105,.91,1.72,trim);
  for(const d of [-.91,.91]){
   B(7.29,(.27+y1)/2,centre+d,.237,y1-.27,.099,edge);
   B(7.17,.52,centre+d,.15,.25,.192,0xa1b1b0);
  }
  B(7.32,y1+.04,centre,.68,.116,1.99,limestone);
  for(let y=1.36;y<y1-.035;y+=low?.266:.171){
   L(7.26,y,centre-.88,7.26,y,centre+.88,.105,y>y1-.25?trim:0x94a8aa);
   if(!low)L(7.21,y-.047,centre-.88,7.21,y-.047,centre+.88,.048,0xc5c7b7);
  }
  if(j===3||j===0)lifering((x,y,z)=>p(x+7.109,y+1.43,z+centre),b,g,low);
  else B(7.214,.85,centre,.035,.11,1.19,gold);
 }
}

// Cast shoulder pods: hood, fluted end cheeks, step risers, bollard socket,
// exposed cap screws. Kept beyond the load-bearing rail and within the bay.
function refuge(ctx,b,g,u,f,k){
 const {road,low}=ctx;
 const p=(x,y,z)=>road(u+z,x*f,y);
 const length=4.38+wind(k,95)*1.3;
 const profile=z=>[[6.37,-.44],[6.36,.69],[6.53,1.27],[6.57,1.33],[6.86,1.33],[6.94,1.21],[7.11,-.38]].map(([x,y])=>p(x,y,z));
 const ahead=profile(length),back=profile(-length);
 g.loft(back,ahead,[0x566973,0xa4b1b5,0x809495,0xc6cec8,0x93a2a1,0x58666b,0x46515b]);
 g.cap(back,0x8c9e9e);g.cap(ahead,0x819493);
 for(const d of [-1,0,1]){
  const z=d*(length-.52);
  b.line(p(5.8,-1.27,z),p(7.01,-.16,z),.324,slate);
  b.line(p(6,-.23,z),p(7.06,-.17,z),.28,edge);
  b.box(p(6.54,1.07,z),.201,.344,.57,slate);
  b.box(p(6.433,1.05,z),.042,.179,.411,gold);
 }
 const h=1.87;
 b.box(p(6.68,h,.1),.39,1.24,1.46,slate);
 b.box(p(6.457,h,.1),.112,1.153,1.345,0x96aab0);
 b.box(p(6.681,h+.69,.1),.71,.14,1.62,0xd6864e);
 b.box(p(6.374,h+.401,.63),.137,.112,.136,0xffcf70,null,1);
 lifering((x,y,z)=>p(6.296+x,h+y,.1+z),b,g,low);
}
export function refuges(ctx,b,g,crossings,free){
 markers(ctx.start,ctx.length,182,64,37,293,(u,k,s)=>{
  if(s<320||s>ctx.zone.length-100||!free(s)||crossings.some(t=>Math.abs(s-t)<115))return;
  refuge(ctx,b,g,u,k%3===1?-1:1,k);
 });
}

// Tapered compression shoes, rain shields and an articulated steel arch
// under the first portal tie. Keystone clearance is above the traffic box.
export function portal(ctx,b,g,u,k){
 const {road,low}=ctx;
 const style=k%4,h=[32,38,25,34][style],tip=[6.12,4.28,8.44,5.06][style];
 const level=style===3?8.63:11.74,span=8.96-(8.96-tip)*level/h,base=road(u);
 const p=(x,y,z)=>base.clone().add(new ctx.THREE.Vector3(x,y,-z));
 for(const f of [-1,1]){
  const face=(x,y,z)=>p(f*(8.96-(8.96-tip)*y/h+x),y,z);
  for(const dx of [-1.03,.92]){
   const shell=(y,w,z)=>[[dx-w,-1.28],[dx+w,-1.28],[dx+w,-z+.14],[dx+w-.119,-z],[dx-w+.119,-z],[dx-w,-z+.14]].map(([x,z])=>face(x,y,z));
   const knee=shell(2.96,.351,2.14),top=shell(7.16,.218,1.66);
   g.loft(shell(.55,.539,2.72),knee,0x8b9897,.23,.48);
   g.loft(knee,top,[0xa8b8b5,0x617681,0x8c9ea2,0xc1cbc4,0x8fa3ad,0x657b87]);
   g.cap(top,edge);
   for(const y of [.97,1.56,2.15]){
    const z=2.72-.24*(y-.55);
    b.box(face(dx,y,-z-.013),.649,.379,.142,slate);
    b.box(face(dx,y,-z-.085),.576,.195,.091,0xff9b3c);
   }
   b.line(face(dx,3,-2.13),face(dx,7.09,-1.66),.18,0xc75937,'rod');
   for(let i=0;i<4;i++){
    const y=3.19+1.17*i;
    b.box(face(dx,y,-2.167+.115*(y-3)),.487,.143,.25,slate);
    if(!low)for(const d of [-.144,.144])b.box(face(dx+d,y,-2.297+.115*(y-3)),.074,.084,.071,limestone);
   }
  }
  // Bracket's lip has an open web, with a raking timber-scale edge.
  const A=face(-.61,level-5.2,-1.34),B=p(f*(span-2.64),level-1.17,-1.34),C=p(f*(span-5.37),level-.83,-1.34);
  b.line(A,B,.493,0x9e6a48);b.line(B,C,.41,0xc68450);
  for(const [a,z] of [[A,B],[B,C]]){
   const n=low?3:6;
   for(let i=0;i<n;i++){
    const q=a.clone().lerp(z,(i+.31)/n),r=q.clone();
    r.y=base.y+level-.74;
    b.line(q,r,.143,0x899b9c);
    if(!low)b.box(q,.221,.246,.594,0x586b73);
   }
  }
 }
}
