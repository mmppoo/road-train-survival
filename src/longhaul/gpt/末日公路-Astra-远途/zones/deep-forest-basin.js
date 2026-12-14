import {opening} from './cinema-forest.js';
// Chainage is in metres. Neighbourhoods are independent of tile size and quality.
// Exposure, side-bank fracture, epiphyte cover, windthrow and understory height.
import {smooth,clamp,TAU,random,hash,addAt,builder,repeat} from './upland.js';
import {fieldStock} from './highland-field-material.js';
import {oldGrowth,trestles,crossingGap} from './deep-forest-timber.js';

const watersheds=[
 [0,      .89, .89, .86, .26,1.02], // coast redwoods
 [5110,   .77, .40, .66, .97, .74], // windfall
 [13600,  .44, .32, .91, .31,1.27], // alder flats
 [23210,  .72,1.18, .93, .21, .88], // cascade
 [32200,  .63, .29, .51, .35, .67], // thinning
 [41980,  .23, .68, .18, .72, .34], // old burn
 [50350,  .76, .98, .78, .32, .91], // rock ferry
 [60100,  .66, .65, .98, .49,1.30], // fern hollow
 [70600,  .49, .23, .89, .36,1.12], // drowned grove
 [80200,  .34, .49, .43, .86, .58], // cut-over lots
 [88900, 1.00, .67, .78, .40, .91], // old growth
 [100900, .57, .32, .46, .27, .73]  // tree line
];
function reach(s){
 let i=0;while(i<11&&s>=watersheds[i+1][0])i++;
 return i;
}
function basin(s){
 const i=reach(s+430),a=watersheds[Math.max(0,i-1)],b=watersheds[i];
 const t=smooth(-430,430,s-b[0]);
 return b.map((v,k)=>k===0?i:a[k]+t*(v-a[k]));
}
const fade=(s,u,inner,outer)=>1-smooth(inner,outer,Math.abs(s-u));
const reserve=(s,side)=>side>0?Math.max(opening(s),fade(s,75951,33,50),fade(s,55870,119,177)):0;
export function cutBanks(s,x,e,noise){
 if(e<1.05||e>45)return 0;
 const side=x<0?-1:1,clearance=1-reserve(s,side);
 if(clearance<=0)return 0;
 const k=reach(s+430),left=watersheds[Math.max(0,k-1)][2],right=watersheds[k][2];
 const rock=left+(right-left)*smooth(-430,430,s-watersheds[k][0]);
 const spool=s*.058+side*3.91;
 const toe=3.2+.89*Math.sin(spool*1.83)+.53*Math.cos(spool*.77);
 const ridge=8+2.3*Math.sin(spool*.63)+3.1*noise(s+x*1.1,43,5958);
 const sink=Math.max(0,1-Math.abs(e-toe)*.55);
 const bench=Math.max(0,1-Math.abs(e-ridge)*.18);
 const fracture=noise(s+side*e*.71,13,1095)+.42*noise(s-e*1.36,6.7,776);
 const relief=(1.47+.92*noise(s+e*1.75,60,5543))*bench*bench;
 const wash=.96+.94*Math.sin(.61*spool)*Math.cos(1.49*spool);
 const bank=rock*(relief*1.77+fracture*smooth(1,6,e)*2.05)-sink*sink*wash;
 return bank*clearance*smooth(1.05,2.77,e)*(1-smooth(19,45,e))*(1-smooth(107775,107970,s));
}

// Keep the receiving geometry and original moving shadows. The old forest
// shader, unlike the shared ground shader, never sampled the scanned soil.
export function soil({group,atlasStock},trunk){
 if(!atlasStock?.files)return;
 const f=atlasStock.files,m=group.children.find(o=>o.name==='route-ground')?.material;
 if(!m||!m.fragmentShader.includes('vec3 groundArt('))return;
 for(const [uniform,name] of Object.entries({leafBed:'heather-d',scree:'cliff-d',duffN:'heather-n',loose:'track-d',wallN:'cliff-n'}))m.uniforms[uniform]={value:f[name]};
 m.fragmentShader='uniform sampler2D leafBed,scree,duffN,loose,wallN;\n'+m.fragmentShader.replace(
 'vec3 baseline=diffuse',`
   vec2 bed=vec2(tc.x+.089*tc.y,tc.y-.089*tc.x);
   vec2 fault=vec2(tc.y+.46*tc.x,alt-.34*tc.x)*.37;
   vec3 litter=texture2D(leafBed,bed*.352).rgb;
   vec3 gritL=texture2D(loose,bed*.542).rgb;
   vec3 slab=texture2D(scree,fault).rgb;
   float wall=smoothstep(.11,.37,1.-normal.y+.18*(skein-.45));
   float loam=smoothstep(.37,.78,.33*root+.35*coarse+.33*skein+.16*skirt);
   vec3 textureC=mix(mix(litter*vec3(.80,.97,.74),gritL*vec3(.785,.694,.55),loam),slab*vec3(.72,.813,.771),wall);
   vec3 normals=mix(texture2D(duffN,bed*.352).xyz,texture2D(wallN,fault).xyz,wall)*2.-1.;
   float rib=clamp(1.+dot(normals.xy,vec2(.33,.38))*nearField,.67,1.19);
   float stain=.79+.29*root+.12*skein;
   vec3 matte=(.53*col+.47*textureC*(.63+.42*l))*stain*rib;
   col=mix(col,matte*vec3(.93,.984,.961),1.-smoothstep(149.,565.,d));
   float roche=smoothstep(.12,.49,1.-normal.y+.35*(skein-.5))*smoothstep(36.,91.,abs(tc.x));
   float grade=.74+.238*rings+.128*skein+.219*l;
   float fiss=smoothstep(.46,.87,fb(vec2(tc.y*.084+alt*.026,alt*.32)+rings));
   col=mix(col,mix(vec3(.268,.31,.338),vec3(.73,.653,.512),.31+.46*l+.22*fiss)*grade*(.85+.29*root),roche*.91);
   col=mix(col,vec3(.612,.671,.692),.31*smoothstep(95.,246.,d)*smoothstep(61.,166.,abs(tc.x)));
   vec3 baseline=diffuse`);
 trunk.uniforms.firBark={value:f['pine-bark']};trunk.uniforms.firBump={value:f['pine-normal']};
 trunk.fragmentShader='uniform sampler2D firBark,firBump;\n'+trunk.fragmentShader.replace('vec3(-.431,.804,-.412)','vec3(.448,.304,-.821)').replace(
 'q*=.792+.355*grain-.271*crevasse;',`
  vec2 barkUV=vec2(mix(p.x,p.z,smoothstep(.38,.83,abs(N.x))),p.y)*vec2(.39,.247);
  vec3 elm=texture2D(firBark,barkUV).rgb;
  vec3 barkNormal=texture2D(firBump,barkUV).xyz*2.-1.;
  float fiber=dot(elm,vec3(.291,.593,.116));
  q*=.68+.257*grain-.19*crevasse;
  q=mix(q,q*(.528+1.48*fiber+.369*barkNormal.x),detail);
  q+=vec3(.031,.043,.028)*smoothstep(.57,.77,knots+.22*grain);
 `);
}

// Small tapered western hemlocks nested in the hollows. Each tier is a
// cluster of separately drooping boughs; no line of cones or tree planes.
function hemlock(T,fanBaker,variant,small){
 const b=builder(T),f=fanBaker(T),r=random(971+variant*98719),tiers=small?5:8;
 const p=(t)=>b.vec(.031*t*t,t,.021*t*t*Math.cos(variant));
 for(let j=0;j<4;j++){
  const a=j*.25,c=(j+1)*.25;
  for(let k=0;k<5;k++){
   const v=(t,i)=>addAt(T,p(t),(.014-.013*t)*Math.cos(i*TAU/5),0,(.014-.013*t)*Math.sin(i*TAU/5));
   b.quad(v(a,k),v(c,k),v(c,k+1),v(a,k+1),[.29,.205,.136],1);
  }
 }
 for(let j=0;j<tiers;j++){
  const a=j/tiers,t=.109+.868*a,h=p(t),n=small?4:6;
  for(let i=0;i<n;i++){
   const dir=TAU*i/n+j*2.391+r()*.53,dx=Math.cos(dir),dz=Math.sin(dir);
   const w=(.166-.107*a)*(.73+r()*.68),o=.012+.06*(1-a);
   const d=addAt(T,h,dx*w,-o*(r()+.36)+.067*a,dz*w),c=h.clone().lerp(d,.57);c.y+=.047;
   if(!small&&j<5){b.tri(h,addAt(T,h,0,.005,0),c,[.339,.25,.167],1);b.tri(c,d,addAt(T,c,0,.003,0),[.23,.2,.131],1);}
   const light=.65+.198*a+.18*r();
   f.fan(h,d,w*1.23,.031,(r()-.5)*.83,(j+i+variant)%3,light,a,2,1);
   if(!small)for(let sign of [-1,1]){
    const tip=addAt(T,d,-.28*w*dx-sign*dz*w*.48,-.047*(1-a)+.011*sign,-.28*w*dz+sign*dx*w*.48);
    f.fan(c,tip,w*.93,.018,sign*.57,(j+variant)%3,light*.883,a,2,1);
   }
  }
 }
 return [b.geometry(),f.finish()];
}
function* succession(c,m,canopy,fanBaker){
 const {THREE:T,group,start,length,low,seed,widthAt,ground}=c;
 const rnd=random(hash(seed^1096731)),small=[],large=[];
 for(let side of [-1,1])for(let i=0,n=Math.ceil(length/19);i<n;i++){
  const a=(i+.1+.73*rnd())*length/n,s=start+a,[,density,,, ,height]=basin(s);
  if(rnd()>density*.93+.13||reserve(s,side)>.4)continue;
  const off=4.1+25*rnd()**1.53,count=2+Math.round(density*2.67*rnd());
  for(let j=0;j<count;j++){
   const u=clamp(a+15*(rnd()-.5),.3,length-.3),d=off+(j===0?0:1.3+8*rnd()),x=side*(widthAt(u)+d);
   if(crossingGap(start+u,x)||reserve(start+u,side)>.39)continue;
   const h=(2.39+Math.min(22,d*1.07)*(.43+.57*rnd()))*height;
   const p=ground(u,x,-.23-.041*h);
   const w=h*(.68+.52*rnd()),turn=rnd()*TAU;
   (d<15&&j<2?large:small).push([p,w,h,w,turn,.108*(rnd()-.5)]);
  }
 }
 for(const [i,list] of [small,large].entries()){
  if(!list.length)continue;
  yield;
  const [stem,needles]=hemlock(T,fanBaker,i,i===0||low);
  const simplified=i&&!low?hemlock(T,fanBaker,i,true):null;
  for(let [g,mat] of [[stem,m],[needles,canopy]]){
   repeat(T,group,g,mat,list);
   const full=group.children.at(-1);full.name='valley / second growth '+i;
   if(simplified){
    repeat(T,group,simplified[g===stem?0:1],mat,list);
    const far=group.children.at(-1);far.name=full.name+' distant';far.visible=false;
    (group.userData.fieldLod??=[]).push([full,far]);
   }
  }
 }
}

// Tiny understory and scree are fully occluded by canopy or subpixel
// beyond the streamer's 190/225m hysteresis band.
export function nearOnly(group,object){
 if(!object)return;
 (group.userData.fieldLod??=[]).push([object,{visible:false}]);
}
function scan(c,kind,key,list,farKey){
 if(!list.length||!c.atlasStock?.meshes[key])return;
 const {THREE:T,group,atlasStock,atlasShade}=c;
 const mat=fieldStock(T,atlasStock,kind).clone();
 mat.userData.keepAcrossChunks=false;
 // These are partial scans. The moss lips and overhangs are also seen from
 // underneath; keep their scanned albedo in the cool light of the canopy.
 mat.side=T.DoubleSide;
 mat.color.setHex(kind==='cliff'?0xb7bda9:0xd7e3b8);
 mat.emissiveMap=mat.map;mat.emissive.setHex(0xb1bcaa);
 mat.emissiveIntensity=.58;
 // The unscanned reverse faces have zero albedo. Give just the moss
 // pillows a diffuse skylight floor rather than sampling that black texel.
 if(kind==='moss'){
  mat.emissiveMap=null;mat.emissive.setHex(0x3e462e);mat.emissiveIntensity=.78;
 }
 mat.normalScale.set(.72,.72);
 atlasShade?.(mat,.81);
 function place(tag){
  const o=new T.InstancedMesh(atlasStock.meshes[tag],mat,list.length),v=new T.Object3D();
  list.forEach(([p,x,y,z,turn,c],i)=>{
   v.position.copy(p);v.rotation.set(0,turn,0);v.scale.set(x,y,z);v.updateMatrix();o.setMatrixAt(i,v.matrix);
   o.setColorAt(i,new T.Color(c,c*1.05,c*.93));
  });
  o.name='valley / '+tag;o.computeBoundingSphere();group.add(o);return o;
 }
 const a=place(key);
 if(farKey){const b=place(farKey);b.visible=false;(group.userData.fieldLod??=[]).push([a,b]);}
 else if(kind==='boulder') nearOnly(group,a);
}
function* shelves(c,decals){
 const {start,length,ground,widthAt,seed,low}=c,r=random(hash(seed^0x3588ab)),ridges=[],scree=[],pillows=[];
 const crag=(u,side,offset,h,span,depth,turn=0)=>{
  const angle=-side*1.571+turn;
  const x=side*(widthAt(u)+Math.max(offset,3.4*depth+span*5.3*(.46+Math.abs(turn))+1.14));
  const p=ground(u,x,-h*(offset>64?5.1:3.33));
  p.y=Math.min(p.y,ground(u,x-side*depth*1.64,-.64).y);
  ridges.push([p,span,h,depth,angle,offset>64?1.02+.34*r():.6+.4*r()]);
 };
 const bed=(u,side,d,size,aspect,large)=>{
  const a=r()*TAU;
  const clear=large?2.65:1.48;
  const x=side*(widthAt(u)+Math.max(d,clear*size+.56)),p=ground(u,x,-size*(.23+aspect*.14));
  const stone=[p,size,size*aspect,size*(.71+.47*r()),a,.54+.43*r()];
  if(large&&side<0&&Math.abs(start+u-55465)<24)return;
  (large?pillows:scree).push(stone);
  if(size>.91)decals.push([u,x,1.32*size,1.21*size,.43,.13]);
 };
 for(let i=0,n=Math.ceil(length/(low?39:25));i<n;i++){
  const u=(i+.18+.52*r())*length/n,side=r()<.62?-1:1;
  const [, ,rock,moss]=basin(u+start);
  if(reserve(u+start,side)>.3||crossingGap(u+start,10*side))continue;
  if(r()<rock*.53)crag(u,side,6.8+r()*7,.23+rock*.65*r(),.54+.74*r(),.54+.58*r(),.47*(r()-.5));
  const q=2.1+5.4*r(),sz=.54+1.43*rock*r();
  if(r()<moss+.09)bed(u,side,q,sz,.54+.76*r(),true);
  for(let j=0;j<(low?2:4);j++){
   const v=clamp(u+(r()-.5)*13,.14,length-.14);
   bed(v,side,q*(.43+.6*r()),(.17+.78*r())*sz,.47+.87*r(),false);
  }
  if(i%6===3)yield;
 }
 if(start===0){
  for(const [u,d,h,w] of [[66,8.1,1.11,1.27],[74,9,1.46,1.08],[81,9.3,1.18,1.35],[102,10,.83,.91]])
   crag(u,-1,d,h,w,.99,-.115);
  for(const [u,d,h] of [[61,4.8,1.22],[65,4.1,1.15],[69,5.6,1.74],[75,4.8,1.05],[86,3.8,.88],[92,3.8,.65]])bed(u,-1,d,h,.79,true);
 }
 for(const [s,side] of [[94596,-1],[94626,-1]]){
  const u=s-start;
  if(u>0&&u<length)bed(u,side,3.95+r()*2,.94+r()*.88,.77+r()*.46,true);
 }
 for(let u=8;u<length-7;u+=17+28*r()){
  if(opening(start+u)<.13)continue;
  // Climb in offset bands. The elongated cliff scans meet the measured
  // valley floor; only their broken upper lip stands proud of the slope.
  const spine=94+22*r()+13*Math.cos((start+u)*.041);
  for(let j=0;j<2;j++){
   const a=clamp(u+24*(r()-.5),.1,length-.1),d=spine+12*j+13*r();
   const h=j?1.17+1.32*r():2.31+1.79*r(),w=j?1.4+1.88*r():3.41+2.16*r();
   crag(a,1,d,h,w,2.41+1.68*r(),.43*(r()-.5));
  }
 }
 scan(c,'cliff','cliff_lod',ridges);
 scan(c,'boulder','boulder_lod',scree);
 scan(c,'moss','moss_1',pillows,'wall_1');
}
export function* watershed(c,m,canopy,fanBaker,decals,roots){
 yield* shelves(c,decals);
 yield* succession(c,m,canopy,fanBaker);
 const {THREE:T,group,start,widthAt,ground,length,seed}=c;
 const foliage=[],spray=fanBaker(T),r=random(hash(seed^5331876));
 for(let j=0;j<11;j++){
  const a=j*2.391,d=.47+.38*r(),base=new T.Vector3(0,0,0);
  const tip=addAt(T,base,d*Math.cos(a),.24+.25*r(),d*Math.sin(a));
  spray.fan(base,tip,d*.73,.234,(r()-.5)*.86,j%4,.89+.18*r(),.45,4,1);
 }
 for(let side of [-1,1])for(let i=0;i<Math.ceil(length/10.8);i++){
  const u=(i+.1+.8*r())*length/Math.ceil(length/10.8),s=start+u,wet=basin(s)[3];
  if(r()>wet+.12||reserve(s,side)>.2)continue;
  for(let k=0;k<4;k++){
   const d=clamp(u+4.3*(r()-.5),.15,length-.15),h=.43+.74*r(),x=side*(widthAt(d)+1.45+2.34*r());
   const p=ground(d,x,-.056);
   foliage.push([p,h,h*(.84+.72*r()),h,TAU*r(),.19*(r()-.5)]);
  }
 }
 if(foliage.length){
  repeat(T,group,spray.finish(),canopy,foliage);
  const near=group.children.at(-1);near.name='valley / ground fern sprays';nearOnly(group,near);
 }
 yield* oldGrowth(c,m,canopy,fanBaker,decals,roots,basin,reserve);
 yield* trestles(c,m);
}
