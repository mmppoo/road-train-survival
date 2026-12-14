// Actual orbital-district public transport geometry. The cabin only moves
// on a surveyed, supported curve in the stream, with no relationship to
// steering/collision state on the road below.
import {GLTFLoader} from '../../../../vendor/three/addons/loaders/GLTFLoader.js';
import {smooth} from './world-route.js';
const asset=new URL('./assets/craft/orbit-shuttle.glb',import.meta.url);
const loads=new WeakMap();
export function loadOrbitalPod(T){
 if(!loads.has(T))loads.set(T,new GLTFLoader().loadAsync(asset.href).then(g=>{
   const ship=g.scene;
   ship.traverse(o=>{if(o.isMesh){o.geometry.userData.keepAcrossChunks=true;
    if(o.material?.userData){
     o.material.userData.keepAcrossChunks=true;
     if(o.material.name.includes('ceramic satin silver')){
       o.material.emissive.setHex(0x4b6f81);o.material.emissiveIntensity=.29;
     }
    }
    o.geometry.computeBoundingBox();
   }});return ship;
 }));
 return loads.get(T);
}
const railA=52725,railB=52987,anchorS=52758;
const mats=new WeakMap();
const {sin,cos,PI}=Math;
const lift=(s)=>15.05+2.43*smooth(52734,52977,s)+.54*sin((s-52732)/67);
const lane=(s)=>-.45+1.48*smooth(52740,52980,s)+.64*sin((s-52725)/36);
function materials(T,owner){
 if(mats.has(owner))return mats.get(owner);
 const parts=[
  {color:0x597b86,roughness:.63,metalness:.31}, // structural zinc
  {color:0x32474e,roughness:.55,metalness:.51}, // iron roadbed casing
  {color:0x94a4a7,roughness:.51,metalness:.57}, // honed track insert
  {color:0x5e8690,metalness:.27,roughness:.39,emissive:0x32b7ce,emissiveIntensity:1.76}, // narrow service strip
  {color:0x1c282a,roughness:.68,metalness:.3}, // damping joint
  {color:0xdfac63,roughness:.68,emissive:0x6f310f,emissiveIntensity:.91}, // threshold lamp
  {color:0x202c36,roughness:.47,metalness:.32}, // terminal skin
  {color:0x607680,metalness:.21,roughness:.38,emissive:0x24545c,emissiveIntensity:.79}, // glazed busways
  {color:0xa5d5df,roughness:.48,emissive:0x64c5e1,emissiveIntensity:1.47}, // lit wayfinding
  {color:0xead6a5,roughness:.58,emissive:0xfbc76b,emissiveIntensity:.78}, // warm occupied windows
 ];
 const handles=parts.map(p=>{
   const m=new T.MeshStandardMaterial(p);m.userData.keepAcrossChunks=true;return m;
 });
 mats.set(owner,handles);return handles;
}
export function* futureWorks(art){
 const {THREE:T,group,zone,start,length,road,ground,low,orbitalPod}=art;
 if(!orbitalPod||zone.id!=='cyberpunk'||anchorS<start||anchorS>=start+length)return;
 const frame=new T.Group(),xs=(s,x=0,h=lift(s))=>road(s-start,lane(s)+x,h);
 frame.name='Orbital District · real elevated transit line and 2 moving pods';
 const steel=materials(T,zone),box=new T.BoxGeometry(1,1,1);
 box.userData.keepAcrossChunks=true;
 const axis=new T.Vector3(),center=new T.Vector3(),up=new T.Vector3(0,1,0);
 const args=steel.map(()=>[]);
 function strut(a,b,w,z,mat){
  axis.subVectors(b,a);const l=axis.length();if(l<.001)return;
  center.copy(a).add(b).multiplyScalar(.5);
  const q=new T.Quaternion().setFromUnitVectors(up,axis.normalize());
  args[mat].push(new T.Matrix4().compose(center,q,new T.Vector3(w,l,z)));
 }
 const span=9.25;
 for(let t=railA;t<railB; t+=span){
  const sn=Math.min(railB,t+span);
  strut(xs(t,-.94,lift(t)-.24),xs(sn,-.94,lift(sn)-.24),.27,.32,1);
  strut(xs(t,.94,lift(t)-.24),xs(sn,.94,lift(sn)-.24),.27,.32,1);
  strut(xs(t,-.70,lift(t)+.008),xs(sn,-.70,lift(sn)+.008),.11,.10,2);
  strut(xs(t,.70,lift(t)+.008),xs(sn,.70,lift(sn)+.008),.11,.10,2);
  strut(xs(t,-1.018,lift(t)-.281),xs(sn,-1.018,lift(sn)-.281),.079,.09,3);
  strut(xs(t,1.018,lift(t)-.281),xs(sn,1.018,lift(sn)-.281),.079,.09,3);
  for(let b=0;b<3;b++){
    const u=t+(b+.45)*span*.315;if(u>railB)break;
    strut(xs(u,-1.14,lift(u)-.38),xs(u,1.14,lift(u)-.38),.14,.27,(b%2?2:1));
  }
  if(((t-railA)/span)%4<.1)yield;
 }
 // Real open truss beams. They leave the skyline and lower lanes visible.
 const stations=[52731,52790,52848,52904,52961];
 for(const [i,s] of stations.entries()){
   const z=lift(s),side=i%2===0?-1:1,x=side*(i===2?12.4:9.15);
   const foot=ground(s-start,x,.12);
   const elbow=road(s-start,x*.72,z-2.01);
   const crown=xs(s,side*1.31,z-.18);
   strut(foot,elbow,1.0,1.15,0);strut(elbow,crown,.77,.98,0);
   strut(road(s-start,x,z-5.9),xs(s,side*.84,z-.44),.25,.41,2);
   strut(road(s-start,x*.79,z-1.93),xs(s,side*1.33,z-.21),.17,.21,3);
   const threshold=xs(s,side*1.08,z+.55);
   strut(xs(s,side*1.08,z-.15),threshold,.109,.113,5);
   if(!low){
    const upper=road(s-start,x*.54,z+1.16);
    strut(upper,crown,.19,.27,2);
    strut(elbow,upper,.19,.32,4);
   }
 }
 // Passenger mezzanine over the left service street: tapering roof, solid
 // floor and glazing. The opening frames, balconies and finned building
 // section are distinct solids when seen from the road.
 const stop=52894,stat=(u,x,h)=>road(stop+u-start,x,h);
 for(const x of [-16.0,-9.4]){
  for(const u of [-16,0,16]){
   const top=stat(u,x,9.6),bottom=ground(stop+u-start,x,.14);
   strut(bottom,top,.83,.90,0);
   strut(stat(u,x,7.45),stat(u+(u<0?4.7:-4.7),x,9.79),.34,.40,2);
  }
  strut(stat(-19,x,9.72),stat(19,x,9.72),.83,1.30,6);
 }
 for(let i=-4;i<=4;i++){
  const u=i*4.1,edge=11.65+.075*Math.abs(u);
  strut(stat(u,-18.0,10.22),stat(u,-8.45,10.22),3.88,.34,6);
  strut(stat(u,-8.83,10.3),stat(u,-8.83,edge),.162,.18,2);
  strut(stat(u-1.94,-8.86,10.67),stat(u+1.81,-8.86,10.67),.13,.115,8);
  const wing=12.95+1.55*Math.cos((i/4)*1.16);
  strut(stat(u,-18.7,wing),stat(u,-11.6,wing+.44),3.84,.43,6);
  strut(stat(u,-11.66,wing+.43),stat(u,-7.7,edge+.09),3.86,.33,7);
  strut(stat(u-1.95,-7.73,edge+.02),stat(u+1.93,-7.73,edge+.02),.116,.13,8);
  strut(stat(u,-9.10,10.55),stat(u,-9.10,edge-.10),3.72,.113,i%3===1?9:7);
  if(i<3&&i>-3){
   strut(stat(u-1.6,-9.17,10.85),stat(u+1.6,-9.17,10.85),.07,.14,9);
   for(const y of [10.95,11.39,11.91]){
    strut(stat(u+.62,-8.98,y),stat(u+.83,-8.98,y),.079,.08,9);
   }
  }
 }
 // Rounded sloped end caps and lit concourse entrance facing traffic.
 for(const sign of [-1,1]){
  const near=(x,h,u=0)=>stat(sign*(18.65+u),x,h);
  for(let i=0;i<5;i++){
   const x=-17.80+i*1.83;
   const y=13.53-1.69*Math.pow((i+.38)/4.6,1.42);
   strut(near(x,10.46),near(x+.49,y,-1.95),.20,.24,0);
   strut(near(x+.065,10.61,-.11),near(x+.50,y-.15,-2.04),1.62,.136,i===1||i===3?9:7);
   strut(near(x,y,-1.92),near(x+1.68,y-.24,-1.95),.154,.21,8);
  }
  strut(near(-17.9,10.44,.07),near(-8.95,10.44,.07),.20,.177,8);
  strut(near(-14.91,9.8,-1.96),near(-11.05,9.8,-1.96),.22,.24,9);
 }
 for(const [i,items] of args.entries()){
   if(!items.length)continue;
   const body=new T.InstancedMesh(box,steel[i],items.length);
   body.name='Calculated bearing structure '+i;
   for(const [j,m] of items.entries())body.setMatrixAt(j,m);
   body.instanceMatrix.needsUpdate=true;body.computeBoundingSphere();
   frame.add(body);
 }
 // Vehicles are aligned to the exact guide curve and kept away from the
 // road. Their slow approach/departure is tied to world time, not CPU speed.
 const captured=[],forward=new T.Vector3();
 for(let i=0;i<(low?1:2);i++){
  const p=orbitalPod.clone(true);p.name='Laminated passenger shuttle '+(i+1);
  p.scale.setScalar(i===1?.88:1.05);frame.add(p);captured.push(p);
  // Twin visible bogies maintain contact with the underside of the guide.
  for(const z of [-3.22,2.87]){
   const arm=new T.Mesh(box,steel[2]);arm.position.set(0,2.87,z);arm.scale.set(1.21,.50,.81);p.add(arm);
   const pickup=new T.Mesh(box,steel[4]);pickup.position.set(0,3.11,z);pickup.scale.set(1.71,.22,1.09);p.add(pickup);
  }
 }
 const tick=(d,time)=>{
  const cameraLeg=d-zone.t0;
  for(const [i,p] of captured.entries()){
   const station=i===0?52785:52944;
   const relative=station-(i===0?22:20)*Math.tanh((cameraLeg-station+48)/30);
   const aimed=relative+2.9*sin(time*.52+i*.92);
   const s=Math.max(railA+7,Math.min(railB-7,aimed));
   const hanger=(i===0?1.05:.88)*3.08;
   const al=xs(s,0,lift(s)-hanger),tr=xs(s+2.1,0,lift(s+2.1)-hanger);
   p.position.copy(al);forward.subVectors(tr,al);
   p.rotation.set(0,Math.atan2(-forward.x,-forward.z)+PI,0);
  }
 };
 group.add(frame);
 group.userData.futureTransitTick=tick;
 tick(zone.t0+52703,(zone.t0+52703)/21);
}
