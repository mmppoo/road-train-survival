import {keepSurvey} from './scenic-mines.js';
// Bedrock is excavated in courses. Stable survey coordinates let us place
// haulage cuts, blasted joint faces and angle-of-repose deposits independently.
import {hash,random,mix,smooth,noise} from '../world-route.js';
import {fieldStock} from './highland-field-material.js';
import {rockFoot,terrainContact} from './terrain-contact.js';
import {shadowGLSL} from '../scene-shadow.js';
import {erectWorks,minesPlan} from './deep-mines-works.js';

const sides=[-1,1];
const tint=(c,k)=>{
 const v=n=>Math.max(0,Math.min(255,Math.round(n*k)));
 return (v(c>>16)<<16)|(v(c>>8&255)<<8)|v(c&255);
};
const cuts={
 // near crest, crest increment, benches, talus, set-back per bench
 entry:[17,10,4,.93,3.2],stone:[13,11,4,.89,4.2],
 coal:[8,8,4,.66,5.22],oxide:[16,12,4,.91,4.77],
 alluvial:[6,7,2,.55,7.8],rail:[8,10,3,.63,5.8],
 basalt:[18,11,5,1.11,2.87],tailings:[7,6,3,.62,6.45]
};
export function* buildQuarry(ctx,K,F,tunnels){
 const {THREE:T,group,road,ground,widthAt,start,index,seed,low,length,atlasStock:stock}=ctx;
 const {beam,box,quad,arr,shadeGrid}=K;
 const {snap}=terrainContact(group,ground),sites=minesPlan(ctx);
 const [H,rise,levels,rubble,setback]=cuts[F.key];
 const r=random(hash(seed^0x4c3617)),lerp=(a,b)=>mix(a,b,r());
 const mineral=F.rock,rows={cliff:[],boulder:[]};
 const keep=(u,side)=>{
  const s=start+u;
  return keepSurvey(s,side)||s<750||(s>24130&&s<25000)||
   (side>0&&(F.key==='tailings'||s>11812&&s<12072||s>85360&&s<85880||s>94278&&s<94887))||
   (side<0&&s>61506&&s<61789)||tunnels.some(([a,n])=>u>a-13&&u<a+n+13)||
   sites.some(p=>Math.abs(s-p.s)<51);
 };
 function scatter(type,u,x,scale,yaw){
  if(!stock?.meshes?.[type]||!stock.meshes[type+'_lod'])return;
  const isCliff=type==='cliff',a=Math.abs(Math.sin(yaw)),b=Math.abs(Math.cos(yaw));
  const dx=(isCliff?5.12:.65)*scale[0],dz=(isCliff?2.66:.924)*scale[2];
  const w=dx*b+dz*a,d=dx*a+dz*b;
  // Test the OBB's conservative longitudinal envelope against the actual
  // curving carriageway. Reject any placement without a dry shoulder.
  for(let j=-2;j<=2;j++){
   const v=u+j*d*.5;
   if(Math.abs(road(u).x+x-road(v).x)<w+widthAt(v)+1.15)return;
  }
  const at=rockFoot(snap,u,x,w,d,isCliff?.36:.24);
  const mat=new T.Matrix4().makeRotationY(yaw);
  mat.scale(new T.Vector3(...scale)).setPosition(at);rows[type].push(mat);
  shadeGrid((i,j)=>snap(u+j*d*1.14,x+i*w*1.12,.038),isCliff?.53:.46,3,4);
 }
 function upload(){
  for(const [key,mats] of Object.entries(rows)){
   if(!mats.length)continue;
   const put=name=>{
    const mesh=new T.InstancedMesh(stock.meshes[name],fieldStock(T,stock,key),mats.length);
    mesh.name='mine / embedded '+name;
    for(let i=0;i<mats.length;i++)mesh.setMatrixAt(i,mats[i]);
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
    return mesh;
   };
   if(low)put(key+'_lod');
   else{
    const n=put(key),f=put(key+'_lod');f.visible=false;
    (group.userData.fieldLod??=[]).push([n,f]);
   }
  }
 }
 // Massif over the tunnel. Base profile is a negative of the portal:
 // crown on the masonry, both haunches buried below grade. The front rake
 // is not mirrored by the rear fault plane or the profile on top.
 function* crown(a,len){
  const dark=F.key==='basalt',M=low?30:52;
  const P=[0,.13,.31,.35,.51,.54,.70,.93,1,1,.92,.73,.54,.45,.28,.13,0];
  const stations=[0,.02,.061,.13,.16,.23,.30,.40,.48,.63,.72,.79,.83,.91,.95,.982,1];
  let prev=null;
  for(let i=0;i<=M;i++){
   const x=(i/M-.5)*118,e=Math.abs(x);
   const cover=1-smooth(22,59,e);
   const top=(dark?52:40)+10*noise(x,16,seed)+4.78*noise(x,5,seed+49);
   const row=[];
   for(let j=0;j<P.length;j++){
    const split=noise(x+4*j,9,seed+14);
    const g=smooth(6.95,12.44,e);
    const reach=g*(6+7*noise(x,23,seed+32));
    const v=a+stations[j]*len+mix(-reach,reach,stations[j])+(P[j]>.1?2.31*split:0)*smooth(.02,.48,P[j]);
    const X=x+P[j]*(2.74*split+lerp(-.58,.58));
    const base=snap(v,X,-3.4).y-road(v).y;
    const plinth=mix(7.16,base,smooth(6.62,8.80,e));
    let h=mix(plinth,top,P[j])+P[j]*(lerp(-1.3,1.3)+4.23*split);
    h=mix(base,h,cover);
    if(Math.abs(X)<7.12)h=Math.max(h,7.16);
    row.push(arr(road(v,X,h)));
   }
   if(prev)for(let j=1;j<row.length;j++){
    const c=tint(mineral[Math.floor(j/3)%3],lerp(.81,1.14));
    quad(prev[j-1],row[j-1],row[j],prev[j],c,11,118/M,Math.max(1,Math.abs(row[j][1]-row[j-1][1])));
   }
   prev=row;if(i%6===0)yield;
  }
  // Arch stones, seam course, ribbed runoff collector and projecting
  // retaining abutments. The old lamp mount and letterboard remain clear.
  for(const [v,dir] of [[a,-1],[a+len,1]]){
   const R=5.49,N=low?18:32;
   const point=(i,b,z)=>{
    const phi=i*Math.PI/N;return arr(road(v+z*dir,(R+b)*Math.cos(phi),1.24+(R*.83+b)*Math.sin(phi)));
   };
   for(let i=0;i<N;i++){
    const h=(i===N/2||i===N/2-1)?.94:.73;
    const A=point(i+.02,.07,.25),B=point(i+.98,.07,.25),C=point(i+.98,h,.25),D=point(i+.02,h,.25);
    quad(A,B,C,D,tint(0xa79b86,lerp(.81,1.07)),3,.63,h);
    quad(A,B,point(i+.98,.07,.025),point(i+.02,.07,.025),0x6c655a,3,.63,.25);
    quad(D,C,point(i+.98,h,.026),point(i+.02,h,.026),0x8c846e,3,.63,.25);
   }
   for(const d of sides){
    const at=(x,y,z)=>road(v+dir*z,d*x,y);
    for(let j=0;j<5;j++){
     const x=6.94+j*1.88,Y=6.98-j*.81;
     const g=snap(v+dir*.25,d*x);
     const y=Math.min(-.55,g.y-road(v).y-1.23);
     box(at(x,y,.42),1.90,Y-y,1.17,0x847662,3);
     box(at(x,Y,.42),2.02,.21,1.33,0xada08c,3);
     box(at(x-.51,y,1.05),.38,Y-y,.55,0x756b5b,3);
     for(let k=1;k<Y;k+=1.32)box(at(x+.33,k,1.03),.16,.156,.137,0x383837,4);
    }
    const A=at(6.93,.12,1.23),B=at(6.93,6.51,1.23);
    beam(A,B,.147,0x584237,4);
    for(let h=.55;h<6.42;h+=1.14)box(at(6.93,h,1.23),.33,.12,.34,0x777065,4);
   }
   yield;
  }
 }
 // Build each blast face as one continuous folded cross-section. Chipped
 // overhangs change plane at a broken lip and then run into a flatter haul
 // shelf. The final slope turns back into the *sampled* terrain, so there
 // are no open backs looking uphill or unsupported spires at tile ends.
 function* scar(a,b,d,toe,tiers,far){
  const tag=hash(seed^Math.floor(a*29)^d),n=Math.ceil((b-a)/(far?(low?9.1:5.8):(low?4.4:2.31)));
  const bias=noise(start+a,421,0x7f22+d),step=setback*(far?1.77:1);
  let prev=null;
  for(let i=0;i<=n;i++){
   const u=a+(b-a)*i/n,s=start+u;
   const taper=smooth(0,far?47:18,Math.min(u-a,b-u)),zig=noise(s,13,tag),fold=noise(s,38,tag+1);
   const X=toe+(far?8.77:2.42)*fold+(far?3.3:1.23)*zig;
   const floor=snap(u,X*d),row=[];
   let y=0;
   const place=(x,h,shear,ao)=>{
    const v=u+shear*taper;
    const q=snap(v,d*x);
    row.push([q.x,mix(q.y-2.2,floor.y+h,taper),q.z,ao]);
   };
   place(X,-3.7,0,.55);
   for(let j=0;j<tiers;j++){
    const rake=.74*noise(s+j*5,6,tag+2)+.43*noise(s-j*3,2.81,tag+3);
    const lift=(j===0?H:rise)*(far?1.27:1)*(.90+.34*fold+.17*zig+.14*bias+.11*rake);
    const edge=X+j*step*1.57+.7*rake;
    const slip=(far?2.5:.93)*rake,rough=(far?1.38:.54);
    if(!far&&!low)place(edge+.36+rough*rake,y+lift*.26,slip,.84);
    place(edge+.69+rough*rake,y+lift*.77,slip*.81,.91);
    place(edge+.35+rough*rake,y+lift+lerp(-.51,.79),slip*.68,1.11);
    place(edge+.99+rough*rake,y+lift+.41,slip*.49,1.06);
    y+=lift+.66;
    place(edge+step*1.44,y,.37*slip,.75);
   }
   const xback=X+tiers*step*1.57;
   place(xback+6.6,y+fold*4.3+zig*3.5,.4,.93);
   place(xback+18.2,y*.52,0,.87);
   const land=snap(u,d*(xback+27.6),-3.7);row.push([land.x,land.y,land.z,.79]);
   if(prev)for(let j=1;j<row.length;j++){
    const c=mineral[Math.floor(j/((!far&&!low)?5:4))%mineral.length];
    const A=prev[j-1],B=row[j-1],C=row[j],D=prev[j];
    quad(A,B,C,D,tint(c,lerp(.88,1.10)),11,(b-a)/n,Math.max(.1,Math.abs(B[1]-C[1])),[A[3],B[3],C[3],D[3]],31);
   }
   prev=row;if(i%10===0)yield;
  }
 }
 for(const [u,len] of tunnels)yield* crown(u,len);
 for(const d of sides){
  const near=d===((hash(seed+11)&1)?1:-1);
  const reserved=sites.length||tunnels.length||keep(length*.51,d);
  // Different districts have different void ratios. In a settling basin
  // the toe is behind the water, not on the surface of the pool.
  const pool=(d>0&&F.key==='tailings'),farX=pool?110:reserved?lerp(48,62):lerp(47,81);
  if(!keepSurvey(start+length*.5,d)&&!keepSurvey(start,d)&&!keepSurvey(start+length,d)&&length>70&&(!near||reserved||F.key==='basalt'||r()<.55))
   yield* scar(1.4,length-1.4,d,farX,levels,true);
  if(!pool){
   let begin=-1;
   const bend=(near?14.3:23.8)+lerp(-1.46,3.3);
   for(let u=4;u<length+8;u+=8){
    const keepOpen=u>=length-6||keep(u,d)||
      noise(start+u,73,0x5970+d)<(near?-.45:.21);
    if(!keepOpen&&begin<0)begin=u;
    if(keepOpen&&begin>=0){
     if(u-begin>=40)yield* scar(begin,Math.min(length-1,u-5),d,bend,near?levels:Math.max(2,levels-1),false);
     begin=-1;
    }
   }
   for(let j=0;j<(index===0?3:2);j++){
    let u=length*(j+.45)/2+lerp(-26,26);
    if(index===0)u=d<0?[20,127.7,259][j]:[44.1,94.7,268][j];
    if(u<10||u>length-10||keep(u,d)&&index!==0)continue;
    const x=index===0?(j===0?(d<0?17.9:13.42):j===1?15.3:13.6):bend-.46;
    // The scan is an open wall capture, not a naturally upright boulder.
    // Use it as the exposed toe of bedding, never a free-standing pillar.
    const run=lerp(1.26,1.79),lift=lerp(1.05,1.85)*rubble,thick=lerp(.88,1.41);
    const angle=-d*Math.PI*.5+lerp(-.29,.29);
    const seated=index===0||noise(start+u,73,0x5970+d)<(near?-.37:.31);
    scatter('cliff',u,d*x,[run,seated?.31+.068*lift:.62*lift,thick],angle);
   }
   const count=index===0?6:3;
   for(let j=0;j<count;j++){
    const u=(j+r()*.67+.14)*length/count;if(keep(u,d)&&index!==0)continue;
    if(index===0&&u<132&&d===-1)continue;
    const size=lerp(.73,1.92)*rubble;
    scatter('boulder',u,d*(widthAt(u)+lerp(2.82,6.66)),[size,lerp(.71,1.18)*size,size],r()*6.28);
   }
  }
 }
 if(index===0){
  // The railway is cut into the apron of scree coming off the portal.
  // Fold the scree into the excavated wall, leaving the rail ballast clear.
  let prev=null;
  for(let i=0;i<=20;i++){
   const u=97+i*2.7,cover=smooth(97,117,u)*(1.-smooth(141,151,u));
   const row=[];
   for(const [j,[x,h]] of [[12.4,-.4],[14.7,2.16],[18.7,4.26],[23,5.71],[29.6,6.04],[43.4,3.86],[55,-1.84]].entries()){
    const k=noise(u+j*3.1,4.86,3211);
    row.push(arr(snap(u,-x-k*.71,mix(-1.22,h+k*1.18,cover))));
   }
   if(prev)for(let j=1;j<row.length;j++)
    quad(prev[j-1],row[j-1],row[j],prev[j],mineral[j%3],11,2.7,3.19);
   prev=row;
  }
 }
 upload();yield;
 yield* erectWorks(ctx,K,snap,sites.filter(q=>q.s!==61782));
}

// The shared city batch stays untouched. Only the material owned by this
// particular mine tile receives the strata mapping and contact lighting.
export function dressQuarry({group,atlasStock,atlasUniforms,anchor}){
 const m=group.children.find(o=>o.name==='mine terrain props')?.material;
 if(!m||!atlasUniforms?.lightDir||!atlasUniforms.reliefMatrix)return;
 const f=atlasStock?.files,src=atlasUniforms;
 Object.assign(m.uniforms,{
  mineStone:{value:f?.['cliff-d']??null},mineBump:{value:f?.['cliff-n']??null},
  mineDebris:{value:f?.['track-d']??null},hasScan:{value:f?1:0},
  mineBase:{value:anchor},sunVector:src.lightDir,reliefDepth:src.reliefDepth,
  reliefMatrix:src.reliefMatrix,reliefState:src.reliefState
 });
 // Depth belongs to the scene, never to a retired terrain batch.
 if(src.reliefDepth.value?.userData)src.reliefDepth.value.userData.keepAcrossChunks=true;
 m.fragmentShader=shadowGLSL+`
 uniform sampler2D mineStone,mineBump,mineDebris;
 uniform vec3 mineBase;
 uniform float hasScan;
 `+m.fragmentShader.replace('  c*=mix(coldLight,warmLight,',`
  float occlusion=rideSun(W,normal,sunVector);
  if(abs(K.x-11.)<.45||abs(K.x-5.)<.45||K.x>=16.9){
   vec3 p=L+mineBase;
   vec3 w=pow(max(abs(normal),vec3(.001)),vec3(3.8));w/=dot(w,vec3(1.));
   vec2 uv=vec2(p.x*.79+p.z*.57,p.y*.91+.14*p.x+.074*p.z);
   float dip=uv.y+.69*n(uv*.13)+.27*grain(uv*1.19);
   float seam=smoothstep(.62,.84,grain(vec2(.088*uv.x,3.17*dip)));
   float seep=smoothstep(.53,.74,grain(uv*vec2(1.73,.21)));
   if(hasScan>.5){
    vec3 q=p*vec3(.134,.152,.134);
    vec3 t=w.x*texture2D(mineStone,q.zy).rgb+w.y*texture2D(mineDebris,q.xz).rgb+w.z*texture2D(mineStone,q.xy).rgb;
    vec3 grit=texture2D(mineDebris,uv*.51).rgb;
    vec2 bump=texture2D(mineBump,uv*.24).xy*2.-1.;
    vec3 N=normalize(normal+vec3(bump.x,bump.y,.68*bump.x)*.52);
    sun=max(0.,dot(N,sunVector));
    c*=clamp(.38+1.27*t+.48*grit,vec3(.45),vec3(1.59));
   }
   c*=1.06-.36*seam-.22*seep;
   if(K.z==31.)c*=mix(.69,1.08,smoothstep(.55,1.1,K.y));
   c+=vec3(.09,.041,.012)*smoothstep(.48,.83,seep)*(.48+.52*sun);
  }else if(abs(K.x-4.)<.45||abs(K.x-7.)<.45){
   vec3 p=L+mineBase;
   vec2 v=vec2(p.x+p.z,p.y);
   float scar=grain(v*vec2(2.16,.43));
   float edge=pow(1.-abs(dot(normal,normalize(cameraPosition-W))),3.);
   c*=.82+.32*scar;
   c=mix(c,vec3(.52,.251,.119),.42*smoothstep(.53,.79,scar));
   c+=vec3(.16,.155,.148)*edge*(.36+.64*sun);
  }
  if(abs(K.x-8.)>.49){sun*=occlusion;c*=mix(vec3(.81,.85,.9),vec3(1.),occlusion);}
  c*=mix(coldLight,warmLight,`);
}
