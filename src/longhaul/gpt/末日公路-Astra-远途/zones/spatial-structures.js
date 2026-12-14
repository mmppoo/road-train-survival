import {terrainContact} from './terrain-contact.js';
import {hash,random} from '../world-route.js';

// Small set-designed approaches. All placed in chainage, with a visibly
// separate face, detail layer, and skyline; these aren't screen overlays.
const locations={
 cyberpunk:[[103,'service'],[41642,'service'],[64220,'service'],[103609,'service']],
 city:[[89,'arcade'],[871,'arcade'],[42506,'arcade']],
 forest:[[92,'boardwalk'],[55841,'boardwalk'],[75925,'boardwalk']],
 upland:[[96,'croft'],[7437,'croft'],[103724,'croft']],
 salt:[[93,'sluice'],[772,'sluice'],[26548,'sluice']],
 alien:[[112,'louver'],[24478,'louver'],[56273,'louver'],[90513,'louver']],
 otherworld:[[104,'mill'],[8442,'mill'],[54106,'mill'],[107184,'mill']]
};
const color=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
function geometry(T,group,m){
 const pos=[],c=[],k=[],colors=new Map();
 const add=(v,ink,fade,type)=>{
  if(!colors.has(ink))colors.set(ink,color(ink));const h=colors.get(ink);
  pos.push(v.x,v.y,v.z);c.push(h[0]*fade,h[1]*fade,h[2]*fade);k.push(type);
 };
 const tri=(a,b,d,h,fade=1,type=1)=>{add(a,h,fade,type);add(b,h,fade,type);add(d,h,fade,type);};
 const quad=(a,b,d,e,h,f=1,k=1)=>{tri(a,b,d,h,f,k);tri(a,d,e,h,f,k);};
 function beam(a,b,w,h,ink,type=1){
  const d=b.clone().sub(a);if(d.lengthSq()<.00001)return;
  d.normalize();const side=new T.Vector3().crossVectors(d,new T.Vector3(0,Math.abs(d.y)>.92?0:1,Math.abs(d.y)>.92?1:0)).normalize();
  const top=new T.Vector3().crossVectors(side,d).normalize();
  const ring=v=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,y])=>v.clone().addScaledVector(side,w*.5*x).addScaledVector(top,h*.5*y));
  const u=ring(a),v=ring(b);
  for(let j=0;j<4;j++)quad(u[j],u[(j+1)%4],v[(j+1)%4],v[j],ink,.83+.048*j,type);
  quad(...u,ink,.85,type);quad(...v,ink,.93,type);
 }
 function pipe(a,b,r,ink,N=8){
  const d=b.clone().sub(a).normalize(),side=new T.Vector3().crossVectors(d,new T.Vector3(0,Math.abs(d.y)>.9?0:1,Math.abs(d.y)>.9?1:0)).normalize(),top=new T.Vector3().crossVectors(side,d);
  const ring=v=>Array.from({length:N},(_,i)=>v.clone().addScaledVector(side,r*Math.sin(i*Math.PI*2/N)).addScaledVector(top,r*Math.cos(i*Math.PI*2/N)));
  const u=ring(a),v=ring(b);
  for(let j=0;j<N;j++)quad(u[j],u[(j+1)%N],v[(j+1)%N],v[j],ink,.87+.12*Math.sin(j*Math.PI/N),1);
 }
 return {tri,quad,beam,pipe,finish(){
  if(!pos.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setAttribute('layerKind',new T.Float32BufferAttribute(k,1));g.computeBoundingSphere();
  const o=new T.Mesh(g,m);o.name='authored multilayer roadside structures';group.add(o);
 }};
}
function wetConcourse(B,F,earth,low){
 const steel=0x788b94,braces=0x4c5763,roof=0x485c69,white=0x94c9ce,oxide=0xad736d;
 const path=[[-14,-2.9],[-9,-2.6],[-4,-1.7],[2.8,-.34],[9,1.39],[14,2.54]];
 for(const [i,[x,z]] of path.entries()){
  const y=7.25+.055*x,high=y+2.03;
  if(i===0||i===path.length-1){
   for(const v of [-1,1]){
    const T=F(x,y+.33,z+v*1.57);
    B.beam(earth(x,z+v*1.57,-.22),T,.64,.69,braces);
    B.beam(earth(x,z+v*1.57+.38,.41),F(x+Math.sign(x)*-2.21,y-.88,z+v*1.37),.33,.37,steel);
   }
  }
  if(i===0)continue;
  const [p,z0]=path[i-1],q=7.25+.055*p,qTop=q+2.03;
  B.quad(F(p,q,z0-1.68),F(x,y,z-1.68),F(x,y,z+1.68),F(p,q,z0+1.68),braces,1,1);
  for(const side of [-1,1]){
   B.beam(F(p,q-.07,z0+side*1.71),F(x,y-.07,z+side*1.71),.21,.46,steel);
   B.beam(F(p,qTop,z0+side*1.69),F(x,high,z+side*1.69),.22,.22,roof);
   for(let j=0;j<(low?3:6);j++){
    const t=(j+.021)/(low?3:6),x0=p+(x-p)*t,Z=z0+(z-z0)*t+side*1.67,Y=q+(y-q)*t;
    B.beam(F(x0,Y+.11,Z),F(x0,Y+1.61,Z),.068,.088,steel);
    if(j%3===0)B.beam(F(x0,Y+.17,Z),F(x0+.48,Y+1.30,Z),.06,.075,side===1?oxide:steel);
   }
   B.beam(F(p,q+1.57,z0+side*1.67),F(x,y+1.57,z+side*1.67),.078,.094,steel);
   const sl=(side===1?white:oxide);
   B.beam(F(p+.2,q+.04,z0+side*1.79),F(x-.25,y+.04,z+side*1.79),.078,.069,sl,3);
  }
  B.quad(F(p,qTop,z0-1.78),F(x,high,z-1.78),F(x,high,z+1.78),F(p,qTop,z0+1.78),roof,1,1);
  for(let j=0;j<(low?4:9);j++){
   const t=(j+.24)/(low?4:9),x0=p+(x-p)*t,Z=z0+(z-z0)*t,Y=q+(y-q)*t;
   B.beam(F(x0,Y+2.086,Z-1.82),F(x0,Y+2.086,Z+1.82),.092,.074,steel);
  }
 }
 for(const [i,tint] of [0x657b88,0x9f7566,0x739196].entries()){
  const z=-4.03+.36*i,y=6.19+.36*i;
  B.pipe(F(-13.8,y-.31,z-1.7),F(-7.4,y,z-1.02),.134+i*.027,tint,low?6:9);
  B.pipe(F(-7.4,y,z-1.02),F(9.2,y+.06,z+1.3),.134+i*.027,tint,low?6:9);
  B.pipe(F(9.2,y+.06,z+1.3),F(13.8,y-.49,z+1.72),.134+i*.027,tint,low?6:9);
  for(let j=0;j<6;j++){
   const a=-8.2+j*3.54;B.beam(F(a,y+.08,z+a*.105),F(a,y+1.19,z+a*.105),.087,.095,steel);
  }
 }
}
function dryStone(B,F,A,shape,r,low){
 const tint=[0x99927b,0xb8a98d,0x798374,0xa8a089,0x6f756b],slate=[0x5b6978,0x677988,0x74858c,0x798883],oak=0x715a48;
 const {u,x,w,l,h}=shape;
 const wall=(X0,Z0,X1,Z1,Y)=>{
  const L=Math.hypot(X1-X0,Z1-Z0),N=Math.ceil(L/(low?.84:.58)),K=Math.ceil(Y/(low?.42:.28));
  for(let j=0;j<K;j++)for(let i=0;i<N;i++){
   const a=(i+.039+(j%2)*.13)/N,b=Math.min(1,(i+.948+(j%2)*.13)/N),y=(j+.06)*Y/K;
   if(y>.08&&shape.window&&Z0===-l&&Z1===-l&&i>N*.28&&i<N*.54&&j<K*.86)continue;
   const q=(t,h)=>F(X0+(X1-X0)*t,y+h,u+Z0+(Z1-Z0)*t);
   B.quad(q(a,0),q(b,0),q(b,Y/K-.027),q(a,Y/K-.022),tint[Math.floor(r()*5)],.75+.22*r(),1);
   if(!low&&i%3===1) B.beam(q(a,Y/K-.042),q(b,Y/K-.047),.05,.055,tint[1]);
  }
 };
 wall(x-w,-l,x+w,-l,h);wall(x+w,-l,x+w,l,h);wall(x+w,l,x-w,l,h);wall(x-w,l,x-w,-l,h);
 const R=h+Math.max(.65,w*.66);
 for(const [side,C] of [[-1,slate],[1,slate]]){
  const n=low?4:8,J=low?4:10;
  for(let v=0;v<n;v++)for(let j=0;j<J;j++){
   const e0=v/n,e1=(v+1)/n,z0=u-l-.26+j*(2*l+.52)/J,z1=z0+(2*l+.52)/J-.009;
   const a=F(x+side*e0*(w+.24),R-(R-h)*e0,z0),b=F(x+side*e1*(w+.24),R-(R-h)*e1,z0),
      d=F(x+side*e1*(w+.24),R-(R-h)*e1,z1),q=F(x+side*e0*(w+.24),R-(R-h)*e0,z1);
   B.quad(a,b,d,q,C[(j+v*3)%C.length],.84+r()*.14,1);
   if(!low&&j%3===0)B.beam(b,d,.05,.035,0x637283);
  }
  for(const z of [-l,l])B.tri(F(x+side*w,h,u+z),F(x,R,u+z),F(x,h,u+z),tint[1],.89,1);
  B.beam(F(x+side*(w+.24),h-.072,u-l-.31),F(x+side*(w+.24),h-.072,u+l+.31),.19,.16,oak);
 }
 B.beam(F(x,R,u-l-.28),F(x,R,u+l+.28),.17,.14,slate[3]);
 if(shape.window){
  B.quad(F(x-w*.59,.12,u-l+.04),F(x+w*.08,.12,u-l+.04),F(x+w*.08,h*.85,u-l+.04),F(x-w*.59,h*.85,u-l+.04),0x413c49,.85,3);
  B.beam(F(x-w*.62,h*.87,u-l-.055),F(x+w*.14,h*.87,u-l-.055),.21,.16,tint[2]);
  for(const p of [-.63,.15]) B.beam(F(x+p*w,.03,u-l-.064),F(x+p*w,h*.83,u-l-.047),.12,.14,oak);
 }
 for(const off of [-w,w])for(const z of [-l,l])B.beam(A(x+off,u+z,-1.8),F(x+off,.1,u+z),.38,.44,tint[2]);
 return R;
}
export function* spatialStructures(ctx,material){
 const holds=locations[ctx.zone.id]; if(!holds)return;
 const {THREE:T,group,low,zone,start,length,road,ground,widthAt,seed}=ctx;
 const selected=holds.filter(([u])=>u>start+17&&u<start+length-18);
 if(!selected.length)return;
 const r=random(hash(seed^0x541f9d)),{snap}=terrainContact(group,ground),B=geometry(T,group,material);
 for(const [chain,id] of selected){
  const startAt=chain-start,center=road(startAt),wing=zone.id==='forest'||id==='mill'?-1:1,floor=(x,z,h=0)=>snap(startAt+z,x,h);
  const F=(x,y,z)=>new T.Vector3(center.x+x,center.y+y,center.z-z);
  if(id==='service')wetConcourse(B,F,floor,low);
  if(id==='croft'||id==='mill'){
   const side=id==='mill'?-1:1, u=-4, x=side*(widthAt(startAt)+8.7),w=id==='mill'?2.52:2.72,l=3.21;
   const bottom=Math.max(...[-1,1].flatMap(s=>[-1,1].map(z=>floor(x+w*s,u+z*l).y)))-center.y+.16;
   const rooted=(a,y,z)=>F(a,bottom+y,z);
   const h=dryStone(B,rooted,floor,{u,x,w,l,h:id==='mill'?3.49:2.62,window:true},r,low);
   if(id==='mill'){
    const axis=rooted(x,3.13,u-l-.77),hub=axis.clone().add(new T.Vector3(0,0,.66));
    B.pipe(axis,hub,.248,0x82684d,low?7:12);
    for(let k=0;k<10;k++){
     const a=k*Math.PI/5,z=(k%2===0?1.23:1.08);
     const p=hub.clone().add(new T.Vector3(Math.sin(a)*z,Math.cos(a)*z,0));
     B.beam(hub,p,.12,.19,k%2?0xaa8e62:0x765e4a,2);
     for(let i=2;i<6;i++){
      const w=i*.19,w2=w+.16,a0=a+.08,a1=a+.30;
      const pt=(x,a)=>hub.clone().add(new T.Vector3(Math.sin(a)*x,Math.cos(a)*x,.05));
      B.quad(pt(w,a0),pt(w2,a0),pt(w2,a1),pt(w,a1),i%2?0xc3ac84:0x957c59,.91,2);
     }
    }
    B.beam(rooted(x+.78,h-.37,u+.53),rooted(x+.78,h+1.13,u+.53),.63,.51,0xab957c);
   }
  }
  if(id==='boardwalk'||id==='sluice'||id==='arcade'){
   const timber=id==='boardwalk', salt=id==='sluice',off=widthAt(startAt)+(timber?2.8:salt?7.8:2.79);
   const x0=(timber?1:salt?1:-1)*off,sx=Math.sign(x0),L=timber?12.5:salt?10.6:9.1;
   const y=Math.max(floor(x0,-L*.6).y,floor(x0,L*.6).y)-center.y+(timber?.41:salt?.67:.40);
   const box=(x,q,z)=>F(x,y+q,z);
   for(const [j,z]of [-L,-L/2,0,L/2,L].entries()){
    for(const x of [x0,x0+sx*2.5]){
     B.beam(floor(x,z,-.16),box(x,timber?1.24:salt?2.31:2.91,z),timber?.16:.42,timber?.23:.37,timber?0x7a6652:0x889283);
     if(j) B.beam(box(x,timber?.96:salt?1.22:2.52,z-L/2),box(x,timber?.96:salt?1.22:2.52,z),.12,.17,timber?0x9c7c58:0x9d9f86);
    }
    if(j&&id!=='boardwalk'){
     const peak=salt?2.18:2.92,seen=id==='arcade'?0xa69c87:0x9a8070;
     const M=low?6:11,half=L*.25;
     for(let i=0;i<M;i++){
      const C=(i+.02)*Math.PI/M,D=(i+.91)*Math.PI/M;
      const q=(t,o)=>box(x0,peak-.96+.96*Math.sin(t)*o,z-L*.25+Math.cos(t)*half*o);
      B.quad(q(C,.78),q(D,.78),q(D,1.02),q(C,1.02),seen,.87+.13*r(),1);
     }
    }
   }
   for(let j=0;j<(low?18:35);j++){
    const q=-L+j*2*L/(low?18:35),N=(low?18:35);
    B.beam(box(x0,-.025,q),box(x0+sx*2.45,-.025,q),2*L/N*.91,.066,timber?0xa3855e:salt?0xaaa28c:0xac9d85);
   }
  }
  if(id==='louver'){
   const sx=chain%3===0?1:-1,x=sx*(widthAt(startAt)+11.9);
   for(let j=0;j<(low?4:7);j++){
    const a=x+sx*(1.07*j),z=-3.13+j*.66,ht=2.76+(.38*j)+r()*.59;
    const p=floor(a,z,-.018),blade=p.clone().add(new T.Vector3(.46*sx,ht,-1.33)),v=p.clone().add(new T.Vector3(-.25*sx,ht*.31,1.14));
    const q=p.clone().add(new T.Vector3(1.06*sx,ht*.71,-.56)),n=blade.clone().add(new T.Vector3(.34*sx,-.26,.25));
    B.tri(p,v,blade,j%3===1?0x9e8aa6:0xaa899d,.82,1);
    B.tri(p,q,blade,0xc8a9bc,.92,1);
    B.quad(v,v.clone().add(new T.Vector3(.19*sx,-.14,.05)),n,blade,0xb8adc5,.93,1);
    for(let k=0;k<5;k++){
     const f=(k+.7)/6,s=v.clone().lerp(blade,f),d=p.clone().lerp(q,f);
     B.beam(s,d,.045+.011*k,.055,0xdfc8d2,3);
    }
   }
  }
  yield;
 }
 B.finish();
}
