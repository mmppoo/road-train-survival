
// Route distances are shared with the wet-pavement aperture sampler. Every
// receiver is linked to a real fixture, including the two long truss wings.
export const intervals=[
 [89,'vault','07'],[7249,'pressure','04'],[18258,'freight','11'],
 [29388,'gallery','09'],[41608,'vault','09'],[52678,'gallery','08'],
 [64168,'pressure','06'],[75518,'pressure','31'],[87348,'gallery','17'],
 [96238,'freight','21'],[103578,'freight','N']
];
const steel=0x648091, dark=0x203144, white=0xa3b9c3, copper=0xb46236;
export function transit(ctx,ground,b,haze,local,style,tag){
 const {road,THREE:T,low}=ctx,{bar,unit,pipe}=b,at=road(local);
 const lift=style==='gallery',crane=style==='freight',pipes=style==='pressure',arch=style==='vault';
 const tint=crane?0xffaa67:pipes?0x9cfbcb:lift?0x8ac9c3:0xbd6474;
 const cool=crane?0xffe5ab:lift?0xe4bc8a:0x90c7d1;
 const p=(x,h,z=0)=>new T.Vector3(at.x+x,at.y+h,at.z+z);
 const S=crane?9.8:8.63;
 // Paired steel pylons with split service columns. No floor or downstand
 // crosses the road below 7 m; the offset is set by the driveable surface.
 for(const f of [-1,1]){
   const x=f*S, top=crane?(f<0?21:15.3):lift?(f>0?18.4:14.2):arch?10.1:15.5;
   const bottom=Math.min(...[-3.5,0,3.5].map(j=>ground.snap(local+j,x).y))-at.y-1;
   const accent=f<0?tint:cool;
   unit(p(x,bottom*.5+.36),2.23,.73-bottom,8.39,steel);
   for(const z of [-3.1,3.1]){
     unit(p(x,top*.5,z),crane?1.18:.83,top,1.22,crane?copper:steel,'clad');
     unit(p(x,top*.48,z+.71),.38,top*.95,.24,dark,'clad');
     unit(p(x,4.74,z+.9),.15,6.7,.17,accent,'lens');
     unit(p(x,1.19,z),1.56,1.44,1.87,dark,'clad');
     for(let j=0;j<3;j++)unit(p(x,1+j*.42,z+.98),1.39,.13,.12,j?white:accent,j?'clad':'lens');
     bar(p(x,5.29,z),p(f*5.6,8.31,z),.48,crane?copper:steel,'clad');
     bar(p(x-f*.36,6.22,z+.22),p(f*5.73,8.35,z+.22),.11,accent,'lens');
   }
   unit(p(x,top-.21),1.37,.58,7.62,dark,'clad');
   for(let j=0;j<4;j++){
     bar(p(x,1+j*2.63,j%2?-3:3),p(x,3.63+j*2.63,j%2?3:-3),.27,crane?copper:white,'clad');
   }
   const plateY=crane?5.6:5.12;
   if(f===(lift?1:-1)){
     unit(p(x,plateY,4.19),1.26,1.62,.27,dark,'folded');
     for(let j=0;j<3;j++)unit(p(x,plateY+.21-j*.24,4.342),1.13,.053,.051,j?ironTone:accent,j?'wire':'clad');
   }
   const xx=f*4.24;
   unit(p(f*6.03,8.26),4.7,.53,7.48,dark,'clad');
   unit(p(xx,7.83),.67,.51,7.51,steel,'clad');
   unit(p(xx,7.49),.59,.17,7.44,accent,'lens');
   haze.glow(p(xx,7.56,3.82),2.85,accent,.75,.63);
   // Suspended boarding canopies and parallel utility runs up each approach.
   const reach=arch?18:crane?24:15;
   for(const z of [5,reach]){
     pipe(p(x,0,z),p(x,6.63,z),.31,steel);
     bar(p(x,4.44,z),p(x+f*3.34,6.94,z),.19,white);
     const floor=ground.snap(local-z,x).y-at.y-.34;
     unit(p(x,(.23+floor)*.5,z),.72,.46-floor,.79,dark);
   }
   unit(p(x+f*1.88,6.77,reach*.5),4.14,.28,reach,dark,'clad',[0,0,f*.12]);
   for(let j=0;j<2;j++)pipe(p(x+f*j*.53,6.81+j*.4),p(x+f*j*.53,6.81+j*.4,reach),.33,j?steel:dark);
   unit(p(x-f*.21,6.45,reach*.5),.13,.12,reach,accent,'lens');
   for(let z=5;z<reach+.1;z+=3.04)unit(p(x+f*1.83,6.39,z),3.74,.16,.17,white,'clad',[0,0,f*.12]);
 }
 if(arch){
   // A broad, shallow station vault with independent inner light and
   // outer compression ribs. Glazed crown leaves the skyline visible.
   const n=low?13:22;
   const point=(j,z,off=0)=>p((8.7+off)*Math.cos(Math.PI*j/n),8.21+(5.7+off)*Math.sin(Math.PI*j/n),z);
   for(let j=0;j<n;j++){
     const tint0=j<n*.5?cool:tint;
     for(const z of [-3.1,3.1,9.59]){
       bar(point(j,z),point(j+1,z),.43,steel,'clad',.61);
       bar(point(j,z+.34,-.31),point(j+1,z+.34,-.31),.172,tint0,'lens');
     }
     bar(point(j,-3.25),point(j,9.8),.24,white,'clad');
     if(j%2===0)bar(point(j,9.61,.05),point(j+1,3.1,.05),.14,steel);
     if(j%4===0)haze.glow(point(j,10.06,-.31),1.94,tint0,.47,1.02);
   }
   for(const f of [-1,1]){
     unit(p(f*8.63,7.94,3.2),.74,.62,14.6,steel,'clad');
     for(const z of [9.63,15.1])bar(p(f*8.63,6.45,z),p(f*8.63,8.21,9.63),.29,steel,'clad');
   }
 }else if(lift){
   // Inclined cross-street passenger tube: elliptical bulkheads and an
   // articulated pair of transfer cars climbing between offset landings.
   const pt=(x,theta,r=1)=>p(x,11.52+x*.199+2.55*Math.sin(theta)*r,3.53*Math.cos(theta)*r);
   const n=low?10:16;
   for(let i=0;i<n;i++){
     const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n;
     const accent=i<n*.5?cool:tint;
     for(const x of [-10,-6,0,6,10]){
       bar(pt(x,a),pt(x,c),.32,white,'clad');
       if(i===0||i===n/2)bar(pt(x,a,1.065),pt(x,c,1.065),.21,accent,'lens');
     }
     bar(pt(-13,a),pt(13,a),i%4?.14:.34,steel,'clad');
     if(i===0||i===n-1||i===1)bar(pt(-12,a,1.05),pt(12,a,1.05),.157,accent,'lens');
   }
   for(let j=0;j<3;j++){
     const x=(j-1)*6.44,y=11.52+x*.199,rot=[0,0,.196];
     unit(p(x,y,0),6.26,3.17,5.31,j===1?0xb37d52:0x90a7b1,'clad',rot);
     unit(p(x,y+.34,2.74),5.76,1.67,.19,dark,'glass',rot);
     for(let k=-2;k<=2;k++){
       unit(p(x+k*1.08,y+.31+k*.214,2.89),.83,1.32,.16,k===1?0x638e99:k===0?0xbb7841:0x76472a,'lens',rot);
       unit(p(x+k*1.08,y+.79+k*.214,3.02),.74,.12,.09,cool,'lens',rot);
     }
     unit(p(x,y-1.21,2.78),6.29,.24,.19,tint,'lens',rot);
   }
   for(const f of [-1,1]){
     const y=f*2.22+11.52;
     unit(p(f*12.45,y,0),3.84,6.28,9.55,dark,'clad');
     for(let j=0;j<4;j++)unit(p(f*12.45,y-2+j*1.3,4.87),3.54,.27,.29,j===3?tint:white,j===3?'lens':'clad');
     bar(p(f*8.6,y+4.5,3.14),p(f*2.41,y+1.47,3.14),.23,white,'clad');
   }
 }else if(crane){
   // Dual lattice beams, reeved trolley, suspended shipping container.
   for(const z of [-3.1,3.1]){
     for(const y of [11.4,14.3])unit(p(-1.49,y,z),31,.66,.92,copper,'clad');
     for(let j=0;j<12;j++){
       const x=-17+j*2.58;
       bar(p(x,j%2?14.3:11.4,z),p(x+2.58,j%2?11.4:14.3,z),.31,white,'clad');
     }
     bar(p(-9.8,20.21,z),p(10,14.57,z),.2,ironTone,'clad');
     bar(p(-9.8,20.21,z),p(-16.6,14.57,z),.26,ironTone,'clad');
     unit(p(0,11.12,z+.42),21,.16,.16,tint,'lens');
   }
   unit(p(-3.64,11.47),6.81,1.35,7.93,steel,'clad');
   unit(p(-3.64,8.96),6.06,2.42,2.97,0xa74a23,'clad');
   for(let i=0;i<16;i++)unit(p(-6.48+i*.38,8.96,1.53),.16,2.29,.2,0xd18043,'clad');
   for(const x of [-6.55,-.73])for(const z of [-1.38,1.38]){
     pipe(p(x,9.64,z),p(x,11.53,z),.1,white);
     unit(p(x,7.81,z),.28,.27,.34,tint,'lens');
   }
   unit(p(-9.8,17.03,3.96),3.74,2.91,3.45,copper,'clad');
   unit(p(-9.8,17.37,5.76),3.53,1.55,.24,dark,'glass');
   unit(p(-9.8,17.82,5.94),3.24,.13,.13,cool,'lens');
 }else{
   for(let j=0;j<4;j++){
     const z=-2.4+1.56*j,h=9.21+1.44*j;
     pipe(p(-12,h,z),p(12,h,z),1.54,j%2?steel:copper);
     for(let i=-3;i<=3;i++)pipe(p(i*3-.19,h,z),p(i*3+.19,h,z),1.83,i%2?white:dark);
     unit(p(0,h-.47,z+.61),18,.13,.16,tint,'lens');
     if(j>0)for(const f of [-1,1])bar(p(f*6,h,z),p(f*6,h-1.44,z-1.56),.22,dark);
   }
 }
}
const ironTone=0x8f9897;
