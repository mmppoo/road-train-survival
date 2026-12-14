import {volcanicLamellae} from './volcanic-lamellae.js';
import {graben,opening,spall} from './volcanic-rift.js';
// Reykjahraun. Deposits run in absolute route metres; opening the same cut
// from either direction restores the same cooling cells and collapsed rim.
import {random,hash,smooth as ease} from '../world-route.js';
import {terrainContact,rockFoot} from './terrain-contact.js';
import {fieldStock} from './highland-field-material.js';
import {mixGround} from './arid-models.js';
import {steamWorks,leases} from './deep-volcanic-works.js';
const {PI,sin,cos,min,max,abs,floor,sqrt}=Math,TAU=2*PI;
const beds=[
 // fresh fracture, weathered skin, rust, ash, relief, column spacing
 [0x454352,0x716669,0xb16545,0xb2a598,24,1.48],
 [0x373943,0x68606b,0x8c4b37,0x937f75,35,1.31],
 [0x59565a,0xa18d71,0xc58740,0xe1d3b0,12,2.06],
 [0x44414c,0x805e54,0xc16641,0xb38871,42,1.72],
 [0x53535c,0x867472,0xae7252,0xbdb3a1,13,2.34],
 [0x453d42,0x895448,0xb94624,0xb2826a,25,1.62],
 [0x464451,0x7a7678,0x9e694f,0xbdb7aa,13,2.03],
 [0x504e56,0x968872,0xc59842,0xd6c8a0,19,1.76],
 [0x3a3b46,0x6a5a58,0xa94121,0xab7a63,32,1.29],
 [0x606068,0x8f7e72,0xa17959,0xcebbb2,14,1.94]
];
export function ashPaint(s,x,defaultColor,range){
 const d=abs(x),t=ease(4,9,d)*(1-ease(107080,107800,s))*ease(-20,120,s);
 if(!t)return defaultColor;
 const a=beds[max(0,range.index-1)],b=beds[range.index];
 const drift=.61*sin(.031*s+.137*x+.84*sin(s*.056))+.36*cos(.207*x-.073*s)+.19*cos(.9*x+.37*s);
 const skin=(i)=>mixGround(a[i],b[i],range.blend);
 const warm=mixGround(skin(1),skin(2),.49*ease(.06,1.08,drift));
 const wash=mixGround(warm,skin(3),.73*ease(.37,1.1,-drift+.2*cos(d*.57)));
 return mixGround(defaultColor,mixGround(skin(0),wash,.42+.47*ease(6,26,d)),.87*t);
}
const cache=new WeakMap();
function material(ctx,id){
 const {T,group,atlasStock:stock,atlasShade}=ctx,token=group.userData.reliefUniforms??group;
 if(!cache.has(token))cache.set(token,new Map());
 const set=cache.get(token),key=id+!!stock;
 if(set.has(key))return set.get(key);
 let m;
 if(id==='crust'){
  m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.984,metalness:0});
  if(stock){
   m.map=stock.files['track-d'];m.normalMap=stock.files['track-n'];
   m.normalScale.set(.71,.76);
   m.customProgramCacheKey=()=>'volcanic.igneous.v3';
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     // The coarse upper rind follows the grain across several columns,
     // while small pits are individually resolved in each fracture face.
     vec2 uvR=vMapUv;
     vec3 grit=texture2D(map,uvR).rgb;
     vec3 coarse=texture2D(map,mat2(.21,-.071,.064,.25)*uvR).rgb;
     float glass=texture2D(map,uvR*vec2(.36,.064)+.096*coarse.r).r;
     float dust=smoothstep(.26,.68,coarse.r*.59+grit.g*.41);
     float oxide=smoothstep(.29,.58,glass+.24*(grit.g-.46));
     float chips=texture2D(map,uvR*2.71+coarse.gr*.33).g;
     float weather=smoothstep(.32,.59,.41*coarse.g+.41*grit.g+.18*chips);
     diffuseColor.rgb*=.42+.51*dust+.25*oxide+.28*grit.g+.44*weather;
     diffuseColor.rgb*=mix(vec3(.77,.89,1.07),vec3(1.10,1.06,1.02),oxide);
    `);
   };
  }
 }else{
  m=fieldStock(T,stock,id).clone();m.normalScale.set(.84,.93);
  m.color.setRGB(.76,.64,.66);m.roughness=.94;
 }
 m.name='Igneous / '+id;m.userData.keepAcrossChunks=true;atlasShade?.(m,.77);set.set(key,m);return m;
}
// Indexed skins. Only the rock boundaries split normals. The ash grades
// smoothly between rills; the adjacent faces of cooling cells never do.
function deposit(ctx){
 const {T,group}=ctx,positions=[],cols=[],uv=[],indices=[],c=new T.Color();
 function v(p,col,gain,x,y){
  const id=positions.length/3;c.setHex(col);positions.push(p.x,p.y,p.z);
  cols.push(c.r*gain,c.g*gain,c.b*gain);uv.push(x*.214,y*.214);return id;
 }
 function quad(a,b,c,d,flip=false){if(flip)indices.push(a,d,c,a,c,b);else indices.push(a,b,c,c,d,a);}
 function finish(){
  if(!indices.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,material(ctx,'crust'));m.name='Igneous / ash cones, lava beds and joints';group.add(m);
 }
 return {v,quad,finish,tri:(a,b,c)=>indices.push(a,b,c)};
}
// A breach is cut out of every summit ring, not a dark disk pasted onto
// a cone. The inner wall folds back into a real caldera below the lip.
// [chainage, side, centre setback, radius, height, breach depth, plume].
const vents=[
 [333,1,165,138,83,.96,40],[594,-1,152,122,92,.72,0],[1217,1,168,119,141,.51,16],
 [11351,1,122,103,79,.47,0],[21214,-1,85,61,43,.81,14],[34701,-1,117,99,127,.42,25],
 [46280,-1,199,159,62,.76,0],[54541,-1,69,55,43,.92,23],[54718,1,217,165,53,.39,0],
 [56880,1,104,89,101,.29,37],[58943,-1,171,142,129,.58,43],[62581,-1,114,96,121,.62,32],
 [62762,1,167,139,138,.28,28],[68488,-1,162,120,94,.56,19],[69045,1,223,170,104,.94,31],[84102,1,124,98,74,.68,21],
 [93371,1,147,111,126,.39,23],[98551,-1,201,141,91,.92,38],[98692,1,128,89,104,.31,11],
 [105678,1,154,107,59,.76,0]
];
const caldera=[
 [1.16,-.38,0],[1.042,.014,3],[.945,.085,3],[.864,.147,3],[.796,.208,1],[.728,.294,1],
 [.682,.376,1],[.646,.42,0],[.603,.492,1],[.571,.561,1],[.536,.603,2],[.524,.655,0],
 [.49,.712,1],[.465,.76,1],[.448,.777,0],[.447,.804,1],[.432,.843,3],[.41,.874,0],
 [.401,.918,1],[.371,.949,1],[.355,.994,3],[.336,1,1],[.303,.964,0],[.285,.91,2],
 [.282,.85,0],[.244,.782,1],[.174,.711,0],[.126,.692,2],[.065,.64,0],[.001,.62,0]
];
function* cone(ctx,a,[s,side,D,r,h,cut,steam],detail){
 const {start,snap,road,low,bed,nozzles}=ctx,u=s-start,phase=s*.01247;
 const base=road(u).y,spokes=detail?(low?74:149):(low?29:62);
 const rings=detail?caldera:caldera.filter((q,i)=>i<2||i%2||i===20);
 let prev=null,mouth;
 // Bedrock loft and breach are low-frequency; local erosion is in metres,
 // never a fraction of total peak height. No needle-shaped silhouettes.
 const throat=-2.25+sin(phase)*.29;
 h=min(h*(detail?.852:.63),r*.78);
 const ash=bed.map((c,i)=>i<4?mixGround(c,[0x494849,0x716866,0x8c6956,0xa99881][i],.68):c);
 for(let j=0;j<=spokes;j++){
  if(j&&j%12===0)yield;
  const t=TAU*(j%spokes)/spokes,row=[];
  const joint=.082*sin(t*3+phase)+.047*cos(7*t-phase)+.021*cos(13*t+phase);
  const broken=1-cut*.84*ease(.23,.992,cos(t-throat));
  const crown=(.98+.064*sin(t*3+phase)+.035*cos(t*6-phase)+.013*sin(t*29+phase))*broken;
  const rock=sin(t*5+phase)+.6*cos(t*2-phase);
  const slip=.052*sin(4*t+phase)+.021*cos(t*13+phase);
  for(const [i,[radius,f,kind]] of rings.entries()){
   const az=t+f*.041+.012*sin(t*7+f*7+phase);
   const chisel=1-ease(.02,.58,abs(sin(t*11+1.24*sin(t*6+phase)+f*1.46+.27*cos(t*17-f*7))));
   const chip=.61*sin(31*t+f*14+phase)+.36*sin(57*t-f*8)+.27*cos(t*71-i*1.61+phase);
   const wear=chisel*(.57+.3*rock)+.36*chip;
   const R=r*(radius+.146*ease(.11,.34,radius)*(1-ease(.42,.96,radius)))*(1+joint+.017*sin(t*23+f*8)+.036*f*rock)-min(3.2,.048*r)*wear;
   const z=u+R*sin(az)*1.12+h*.167*f;
   const x=side*max(18.4,D+cos(az)*R+.079*h*f),q=road(z,x);
   const oxide=ease(-.45,.83,sin(t*7+phase+f*1.4)+.54*cos(t*22-f*11));
   const uplift=h*(max(0,f)*(1+min(1,f*1.49)*(crown-1))+slip*sin(f*PI))+min(2.4,h*.045)*(chip-.93*chisel);
   q.y=base+uplift;
   if(i===0)q.y=min(base-.32*h,snap(z,x).y-3);
   if(i===1)q.y=min(q.y,snap(z,x).y+.041*h);
   if(i===rings.length-1){q.y=base+.18*h;q.z=-u;q.x=road(u,side*D).x;}
   const band=mixGround(ash[kind],ash[1],kind===1?.04:.46);
   const col=mixGround(band,ash[0],.36*chisel+.22*oxide);
   const ao=(1.04+.15*chip-.26*chisel)*(i>rings.length-6?.71:1);
   row.push(a.v(q,col,ao,q.x+.37*q.z,q.y+.73*q.z-.22*q.x));
   if(i===rings.length-4&&(!mouth||q.y<mouth.y))mouth=q;
   if(i&&prev)a.quad(prev[i-1],prev[i],row[i],row[i-1],side>0);
  }
  prev=row;
 }
 if(steam&&mouth)nozzles.push({p:mouth,style:1,lift:steam+.21*h,field:[.84,-.46,.86,phase%TAU]});
}
// The cooling polygons are true Voronoi sections of a jittered lattice.
// Neighbouring columns share the same edge before thermal contraction.
function fracture(nodes,i,j){
 const [x,y]=nodes[i][j];
 let shape=[[x-2,y-2],[x+2,y-2],[x+2,y+2],[x-2,y+2]];
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  if(a===i&&b===j)continue;
  const [X,Y]=nodes[a][b],nx=X-x,ny=Y-y,t=((x+X)*nx+(y+Y)*ny)*.5;
  let p=shape.at(-1),d=p[0]*nx+p[1]*ny-t;
  const next=[];
  for(const q of shape){
   const e=q[0]*nx+q[1]*ny-t;
   if((e<=0)!==(d<=0)){const mix=d/(d-e);next.push([p[0]+mix*(q[0]-p[0]),p[1]+mix*(q[1]-p[1])]);}
   if(e<=0)next.push(q);p=q;d=e;
  }
  shape=next;
 }
 return shape;
}
const named=[
 // chainage / side / closest joint / span / scarp height / inclination
 [114,-1,9,132,19,.25],[228,1,72,84,9,-.11],[519,1,9.1,167,26,.32],
 [11480,-1,12,98,31,.37],[15127,1,8.3,121,23,-.06],[20781,1,11,97,9,.27],
 [34609,1,8.6,142,36,.18],[37370,1,15,101,18,-.12],[47385,1,17,78,7,.34],
 [54627,-1,14,67,18,.41],[58784,1,12.8,128,19,.23],[61058,1,11.6,93,21,.51],
 [74939,-1,16,77,13,-.06],[80054,-1,10.2,86,18,.16],[87966,1,12.4,103,17,.16],
 [93310,1,8.4,138,31,.19],[98344,1,9.6,99,23,.3],[98504,1,14,94,37,.39],
 [103836,1,10,118,16,.14],[106593,1,10.4,83,9,-.1]
];
function* flow(ctx,a,[s,side,toe,L,H,lean],special){
 const {start,snap,low,bed,road}=ctx,R=random(hash(s*2679)),u=s-start,phase=TAU*R();
 const step=bed[5]*(low?1.51:1)*(special?1:1.23);
 const count=Math.ceil(L/step),N=low?1:special?3:2;
 // A buried entablature, undercut part way up the face. The shoulder fans
 // taper on both ends. Behind the lip the body returns below local ground.
 const section=[[-4.1,-.36,0],[-2.74,.019,1],[-1.2,.045,0],[.36,.098,1],[1.77,.16,0],
  [1.86,.44,0],[1.52,.55,2],[1.7,.65,1],[2.62,.89,0],[3.22,1,1],[5.1,1.05,3],
  [8.4,.94,1],[12,.8,1],[17,.42,0],[24,-.52,0]];
 const field=q=>{
  const t=q/L,k=t+.5;
  const flutes=.51*sin(q*.26+phase)+.37*sin(q*.58-phase)+.17*cos(q*1.27);
  const env=ease(0,.185,k)*(1-ease(.78,1,k));
  const knick=ease(.54,1,.65*cos(q*.09+phase)+.35*cos(q*.271+phase));
  const reach=toe+3.4+1.97*cos(t*9+phase)+1.12*flutes+4.7*(1-env)+2.52*knick;
  const head=H*env*(.84+.17*sin(t*11-phase)+.17*flutes-.42*knick+.084*sin(q*.46));
  return {reach,head,env,flutes};
 };
 const n=low?26:58;
 let prev;
 for(let j=0;j<=n;j++){
  if(j&&j%13===0)yield;
  const q=(j/n-.5)*L,z=u+q,row=[],f=field(q),p=road(z),base=min(p.y,snap(z,f.reach*side).y);
  for(const [i,[dx,h,c]] of section.entries()){
   const setback=max(7.1,f.reach+dx*(.66+.032*H)+lean*f.head*max(0,h)+.38*sin(q*.51+h*4));
   const x=side*setback,pos=p.clone();pos.x+=x;
   const wave=.059*sin(q*1.13+i*.64)*f.head;
   pos.y=base+h*f.head+wave-.38*(1-f.env);
   if(i===section.length-1||!i||!j||j===n)pos.y=min(pos.y,snap(z,x).y)-1.8;
   row.push(a.v(pos,bed[c],(.88+.14*f.flutes)*(i===5?.45:1),q+.21*x,pos.y+.58*setback));
   if(prev&&i)a.quad(prev[i-1],prev[i],row[i],row[i-1],side<0);
  }
  prev=row;
 }
 const debris=random(hash(s*1173));
 for(let i=0;i<(low?count:count*3);i++){
  if(i%18===0)yield;
  const q=L*(debris()-.5),f=field(q);
  if(f.env<.08)continue;
  const w=.31+1.11*debris()**1.55,x=max(6.25+1.59*w,f.reach-1.1-debris()*5.8);
  const z=u+q,p=snap(z,x*side,-.32*w);
  const broken=.79+1.11*debris()+.64*cos(q*.49);
  spall(ctx,a,p,debris,w,w*broken,w*(1.07+.79*debris()),.21*sin(q*.22),false,mixGround(bed[0],bed[1],debris()));
 }
 const nodes=Array.from({length:count+2},(_,i)=>Array.from({length:N+2},(_,j)=>
  [i-(count+1)*.5+.5*(j%2)+.31*(R()-.5),.873*(j-1)+.32*(R()-.5)]));
 for(let i=1;i<=count;i++){
  if(i%7===0)yield;
  for(let j=1;j<=N;j++){
   const [x,y]=nodes[i][j],q=x*step,z=u+q,f=field(q);
   if(f.head<.61||R()<(j===1?.17:.024))continue;
   const poly=fracture(nodes,i,j),angle=R()-.5,dip=R()-.5;
   const set=f.reach+y*step,foot=snap(z,side*set),root=min(foot.y,road(z).y)-1.93;
   const h=f.head*(.56+j*.135+.19*R())*(j===1&&R()<.53?.18+.51*R():1)+1.6;
   const col=mixGround(bed[0],bed[1],.15+.72*R()),cinder=mixGround(bed[1],bed[3],.26+.63*R());
   const split=.28+.47*R(),dh=min(.038,.082/h);
   const slices=low?[[0,1,.51],[.926,.962,.96],[1,.812,1.18]]:
    [[0,1.08,.41],[split-dh,.996,.88],[split,.81,.36],[split+dh,.968,1],[.91,.943,1],[.973,.86,.93],[1,.71,1.16]];
   const tilt=lean+.18*angle+.12*sin(q*.21+phase);
   const rims=slices.map(([t,r])=>poly.map(([px,py])=>{
    const dx=(px-x)*step*r,dy=(py-y)*step*r;
    const shift=h*t*(.139*dip+.058*sin(q*.28+phase)),offset=max(7.14,set+dy+tilt*h*t+.09*sin(t*4+phase+q*.3));
    const pos=road(z+dx+shift,side*offset);
    pos.y=root+t*h+t*(dx*angle+dy*dip)*1.18;return pos;
   }));
   const upper=rims.at(-1),centre=upper.reduce((p,v)=>p.add(v),new ctx.T.Vector3()).multiplyScalar(1/poly.length);
   const cap=a.v(centre,cinder,1.24,centre.z,centre.x);
   for(let k=0;k<poly.length;k++){
    const b=(k+1)%poly.length;
    const V=(p,level)=>a.v(p,level===rims.length-1?cinder:col,slices[level][2],p.z+.62*p.x,p.y+.07*p.x);
    let A=V(rims[0][k],0),B=V(rims[0][b],0);
    for(let l=1;l<rims.length;l++){
     const C=V(rims[l][k],l),D=V(rims[l][b],l);a.quad(A,B,D,C,side>0);A=C;B=D;
    }
    const C=upper[k],D=upper[b];
    const n1=a.v(C,cinder,1.07,C.z,C.x),n2=a.v(D,cinder,1.11,D.z,D.x);
    a.tri(cap,side>0?n2:n1,side>0?n1:n2);
   }
  }
 }
}
// Scanned outwash. Preserve the atlas UVs on their intended meshes; pairs
// share a transform so distant reductions cannot jump or slide uphill.
function scans(ctx){
 const {T,group,atlasStock:stock,snap,road,widthAt,low}=ctx,bins={cliff:[],boulder:[]};
 function add(id,u,side,offset,h,yaw,lum){
  if(!stock)return;
  const big=id==='cliff',sx=big?h*.105:h*1.19,sy=big?h*.095:h,sz=big?h*.106:h*.76;
  const A=(big?5.14:.66)*sx,Z=(big?2.67:.94)*sz;
  const dx=A*abs(cos(yaw))+Z*abs(sin(yaw)),dz=A*abs(sin(yaw))+Z*abs(cos(yaw));
  const base=road(u);
  for(let i=-3;i<=3;i++){
   const v=u+dz*i/3;offset=max(offset,side*(road(v).x-base.x)+dx+widthAt(v)+1.55);
  }
  const p=rockFoot(snap,u,side*offset,dx,dz,.27);
  if(big)p.y=min(p.y,base.y-.44);
  const m=new T.Matrix4().makeRotationY(yaw);m.scale(new T.Vector3(sx,sy,sz));m.setPosition(p);
  bins[id].push([m,lum]);
 }
 function finish(){
  for(const id of Object.keys(bins)){
   const list=bins[id];if(!list.length)continue;
   const pair=[];
   for(const suffix of (low?['_lod']:['','_lod'])){
    const obj=new T.InstancedMesh(stock.meshes[id+suffix],material(ctx,id),list.length);
    for(let j=0;j<list.length;j++){
     const [m,l]=list[j];obj.setMatrixAt(j,m);obj.setColorAt(j,new T.Color(l,.94*l,.98*l));
    }
    obj.name='Igneous / talus '+id+suffix;obj.visible=pair.length===0;
    obj.computeBoundingSphere();group.add(obj);pair.push(obj);
   }
   if(pair.length>1)(group.userData.fieldLod??=[]).push(pair);
  }
 }
 return {add,finish};
}
export function* lavaDistrict(ctx,k,landmarks){
 const {start,length,seed,group,ground,low}=ctx,end=start+length,owns=s=>s>=start&&s<end;
 const bed=beds[k],R=random(hash(seed^0x514bc2));
 ctx.snap=terrainContact(group,ground).snap;ctx.bed=bed;
 const a=deposit(ctx),scan=scans(ctx),avoid=(s,e,r)=>landmarks.some(o=>o.side===e&&abs(o.at-s)<r+70)||
  leases.some(([p,d])=>d===e&&abs(p-s)<r+60)||named.some(([p,d,,span])=>d===e&&abs(p-s)<r+span*.56);
 for(const c of vents)if(owns(c[0]))yield* cone(ctx,a,c,true);
 yield* graben(ctx,a);
 yield* volcanicLamellae(ctx,a);
 for(const e of [-1,1]){
  const s=start+length*(.18+.64*R()),r=88+91*R(),hot=k===5||k===8;
  const h=(k===4||k===2?42:hot?88:64)+R()*(hot?122:78);
  if(length>120&&start<106990&&R()>.38&&!vents.some(([x,d])=>abs(x-s)<300&&d===e))
   yield* cone(ctx,a,[s,e,r*1.54+69+R()*68,r,h,.41+.54*R(),hot&&R()>.71?22:0],false);
 }
 const events=named.filter(([s])=>owns(s));
 if(length>118&&start>=768&&start<107000){
  for(let i=0;i<3;i++){
   const s=floor(start+length*(.18+.65*R())),e=R()>.5?1:-1,l=53+87*R();
   if(avoid(s,e,l*.5)||events.length||opening(s,e)>.48)continue;
   if(R()<([.82,.97,.5,.97,.42,.73,.42,.66,.97,.44][k]))events.push([s,e,8.4+13*R()**2,l,bed[4]*(.46+.76*R()),R()*.44-.082]);
  }
 }
 for(const line of events){
  yield* flow(ctx,a,line,named.includes(line));
  const [s,e,D,L,H]=line;
  // The toe of a jointed wall peels off in successive falls. Heaviest
  // boulders rest at the outside of the road ditch, not in the lane.
  if(H>14&&R()>.35)scan.add('cliff',s-start+L*.35,e,D+2.42,H*.39,1.21+.69*R(),.93);
  for(let i=0;i<3;i++)scan.add('boulder',s-start+L*(R()-.5),e,D-1.83+R()*2.7,1.14+R()*2.53,R()*TAU,1.09+.36*R());
 }
 for(const e of [-1,1]){
  const u=length*(.17+.61*R());
  if(length>72&&!avoid(start+u,e,14))scan.add('boulder',u,e,8.2+R()*3.8,1.17+3*R(),R()*TAU,.96+R()*.46);
 }
 // Wind-sorted scree at the crowns of small runnels. Irregular angular
 // outwash interrupts the exposed roadside, especially on the lee bank.
 for(const e of [-1,1]){
  for(let j=0;j<5;j++){
   const u=length*(.084+.195*j+.078*R()),ox=8+8*R(),scale=.54+1.32*R();
   const n=low?5:14;
   for(let i=0;i<n;i++){
    const z=u+33*(R()-.5),r=scale*(.089+.71*R()**2.4),x=e*max(6.63+r,ox+(R()-.5)*6.3);
    const p=rockFoot(ctx.snap,z,x,r,r*.8,.13),f=R()*TAU;
    const sh=mixGround(bed[0],bed[3],R()*.58),h=(.48+.64*R())*r;
    const cap=p.clone();cap.y+=h;cap.z+=r*.21;
    const apex=a.v(cap,sh,1.31,cap.x,cap.z);
    let left,right,first;
    for(let k=0;k<=6;k++){
     const t=f+k*TAU/6,d=r*(.74+.42*R()),dx=cos(t)*d,dz=sin(t)*d*.86;
     const toe=p.clone(),face=p.clone();
     toe.x+=dx;toe.z+=dz;toe.y-=r*.38;
     face.x+=dx*.77+r*.11;face.z+=dz*.77;face.y+=h*(.52+R()*.42);
     if(!k)first=[toe,face];
     const [A,C]=k===6?first:[toe,face],L=a.v(A,sh,.46,A.x,A.z),U=a.v(C,sh,.7+.37*R(),C.x,C.z);
     if(k){a.quad(left,right,U,L);a.tri(right,apex,U);}
     left=L;right=U;
    }
   }
   yield;
  }
 }
 a.finish();scan.finish();yield;
 yield* steamWorks(ctx);
}
