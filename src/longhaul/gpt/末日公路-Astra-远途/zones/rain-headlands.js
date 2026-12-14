// Headlands measured from the bridge chainage. Alpha cutouts are not used:
// from the reverse side of a tower the lee faces, skerries and gaps still exist.
import {wind,markers,blendTint} from './waterside-kit.js';
import {fieldStock} from './highland-field-material.js';

const rocks=new WeakMap();
function stone(T,stock){
 const owner=stock||T;
 if(!rocks.has(owner)){
  const m=stock?fieldStock(T,stock,'cliff').clone():new T.MeshStandardMaterial({color:0x7c8585});
  m.vertexColors=true;m.side=T.DoubleSide;// Do not use the scan's packed AO as roughness: its dark crevices would
  // turn into white mirror shards under the lightning. The diffuse bounce is
  // from the broad reflected sky on the seaward slope.
  m.roughnessMap=null;m.roughness=.89;m.metalness=.012;
  m.normalScale.set(.52,.52);
  m.emissive.setHex(0x394c56);m.emissiveIntensity=.55;
  if(stock){m.emissiveMap=m.map; m.emissive.setHex(0x748b96);m.emissiveIntensity=.64;
   m.color.multiplyScalar(1.65);}
  m.name='raincast / wet, split greywacke';
  m.userData.keepAcrossChunks=true;rocks.set(owner,m);
 }
 return rocks.get(owner);
}
const TAU=2*Math.PI,red=0xd45635,chalk=0xe5e5cf,slate=0x304856,brass=0xcf9155;
function watchLight(b,g,p,low){
 // Battered plinth let through the crown of the rock, tapered masonry,
 // two galleries and a recessed Fresnel cage. Units in metres.
 const q=p(0,0,0),n=low?12:22;
 const rim=g.lathe(q,[[-7,6.2],[-.65,5.08,0x63707a],[0,5.17,0x839095],
  [.36,5.17,0xb7b5aa],[.56,4.75,0x8a9290],[.56,4.1,0x93969a],[1,4.1,0x4b5455],
  [1.12,3.88,0xa7a9a6],[3.35,3.41,0xc8c9ba],[3.49,3.58,0x627580],[3.67,3.59,chalk],
  [3.78,3.34,chalk],[7.03,3.04,chalk],[11.8,2.62,red],[16.43,2.32,chalk],
  [19.17,2.15,red],[19.27,2.35,slate],[19.57,2.42,chalk],[20.36,3.26,0x93a2a6],
  [20.44,3.56,slate],[20.70,3.56,0xc9d4cf],[20.71,1.99,0x6c7271],
  [22.56,1.96,red],[22.61,2.13,slate],[22.84,2.13,chalk],
  [22.84,1.62,slate]],n);g.cap(rim,slate);
 const rad=(a,y,r)=>p(Math.cos(a)*r,y,r*Math.sin(a));
 for(let j=0;j<n;j++){
  const a=TAU*j/n,t=TAU*(j+1)/n;
  b.line(rad(a,20.65,3.38),rad(a,21.95,3.38),.093,slate);
  for(const h of [21.33,21.95])b.line(rad(a,h,3.38),rad(t,h,3.38),.085,slate);
  if(j%2===0){
   b.line(rad(a,19.1,2.19),rad(a,20.44,3.34),.18,slate);
   b.line(rad(a,22.8,1.62),rad(a,25.41,1.62),.142,slate);
  }
 }
 for(const y of [5.53,9.43,14.11,17.69]){
  const r=3.65-.081*y;
  for(const f of [-1,1]){
   b.box(p(0,y,r*f),.96,1.82,.46,slate);
   b.box(p(0,y,(r+.24)*f),.61,1.4,.073,0xffd492,null,1);
   b.box(p(0,y,(r+.29)*f),.71,.121,.083,slate);
  }
 }
 b.rod(p(0,24.07,0),2.13,2.58,2.13,0xffedbb,null,1);
 b.glow(p(0,24.11,-1.61),13.2,0xffbb66,.89,.71);
 b.glow(p(0,24.11,-1.77),6.38,0xfff6cf,1.32,.91);
 const cap=g.lathe(q,[[25.35,1.63],[25.35,2.11,slate],[25.57,2.11,slate],
  [26.44,1.41,red],[27.05,.36,0xab4931]],n);
 g.cap(cap,slate);b.rod(p(0,28.26,0),.12,2.55,.12,slate);
 b.rod(p(0,27.17,0),.57,.51,.57,brass);
 b.box(p(0,29.21,0),1.68,.115,.09,slate);
}

const surveys=[
 // station, side, off-axis distance, half widths, height, navigation light
 [141,1,49,16,16,7.1,true],[180,1,152,31,54,21],[281,1,186,42,62,31],[326,-1,151,48,64,53],
 // Broken lee shelves interrupt the old straight snow-bank edge. Each
 // cluster is separated laterally from the previous one: motion reveals
 // the incised notches, while the channel itself stays uncluttered.
 [128,-1,81,26,24,13],[226,-1,118,36,29,27],[374,1,123,34,45,44],
 [15240,1,81,34,37,32],[15315,1,165,70,46,58],
 [56098,1,46,21,20,9.07,true],[56151,1,137,37,49,21],[56215,1,166,39,58,33],
 [56293,1,197,62,72,49],[56248,-1,125,48,54,38],
 [56327,-1,96,32,50,47],[56435,-1,183,57,71,74],
 [91177,-1,53,18,14,4.75],[91256,-1,120,31,32,11],[91374,1,187,53,71,24],
 [91303,-1,151,29,36,34],[91463,1,137,39,42,42],[91588,-1,175,43,62,57]
];
export function* headlands(ctx,b,g,shore){
 const {THREE:T,road,zone,anchor,start,length,low,atlasStock,group}=ctx;
 const sea=zone.waterLevel-anchor.y;
 const position=[],tex=[],rgb=[],id=[],tint=new T.Color(),scan=[];
 function patch(a,b,c,d,ink,shade,offset){
  const k=position.length/3;tint.set(ink);
  for(const v of [a,b,c,d]){
   position.push(v.x,v.y,v.z);
   tex.push(offset+.104*(v.x+.53*v.z),.102*(v.y+.49*v.z-.18*v.x));
   const q=(v===a||v===b)?shade:1;
   rgb.push(tint.r*q,tint.g*q,tint.b*q);
  }
  id.push(k,k+1,k+2);if(c!==d)id.push(k,k+2,k+3);
 }
 function reef(s,f,x,R,D,H,light=false){
  if(s<start||s>=start+length)return;
  const o=road(s-start,f*x);o.y=sea;
  const p=(i,y,z)=>new T.Vector3(o.x+f*i,sea+y,o.z-z);
  const w=(j,h)=>wind(s+j*5.96,h),tilt=w(1,33)*.7-.35;
  function spur(dx,dz,rx,rz,h,count,seed,cap){
   let prev;
   const n=low?Math.ceil(count*.66):count;
   const saw=Array.from({length:n},(_,i)=>.84+.26*w(i,seed)+.11*Math.sin(i*TAU/n*3.0+.71));
   const levels=[[-3.2,1.17],[.23,1.06],[h*.22,.93],[h*.43,.76],[h*.46,.66],[h*.71,.62],[h*.84,.46],[h,.29],[h*(cap?1:1.09),.049]];
   for(let j=0;j<levels.length;j++){
    const [height,r]=levels[j],rim=[],t=j/8;
    for(let i=0;i<n;i++){
     const a=(TAU/n)*(i+.24*w(i,183+seed)+.08*w(i,j));
     const off=r*(saw[i]+.15*(w(i*17+j,seed)-.5)),ridge=Math.sin(a*3.0+seed)*.084+.13*(w(i,seed*17)-.45);
     const X=rx*(Math.cos(a)*off+tilt*t*(cap?.11:.57)),Z=rz*Math.sin(a)*off;
     const y=height+(j<2?0:h*(ridge+.093*(w(i,seed+j)-.54))*(cap?1-t:.83));
     rim.push(p(dx+X,y,dz+Z));
    }
    if(prev)for(let i=0;i<n;i++){
     const q=(i+1)%n;
     const tone=j<3?0x92a7ae:(j===4||j===7)?0xc3c3b2:0xd6dada;
     const ink=blendTint(0x70838d,tone,.34+.32*w(i,seed)+.31*w(i,seed+j));
     patch(prev[i],prev[q],rim[q],rim[i],ink,j===5?.31:.69,seed);
    }
    prev=rim;
   }
   const head=p(dx+rx*tilt*(cap?.11:.57),h*(cap?1:1.16),dz);
   for(let i=0;i<n;i++)patch(prev[i],prev[(i+1)%n],head,head,0x98a49c,.84,seed);
  }
  spur(0,0,R,D,H,low?24:34,9,light);
  // Seaward buttresses overlap the lower rock, but leave long slits between
  // the tops. Each meets the water independently rather than sitting on a card.
  for(let i=0;i<(low?6:10);i++){
   const a=i*2.4,edge=.64+.38*w(i,6);
   spur(Math.cos(a)*R*edge,Math.sin(a)*D*edge,R*(.17+.27*w(i,4)),D*(.1+.28*w(i,3)),
    H*(.19+.72*w(i,22)),10+i%4,i+47,false);
  }
  for(let i=0;i<(low?4:(x>95?6:13));i++){
   const a=i*2.4,d=1.02+.31*w(i,32),r=(.051+.112*w(i,49))*R;
   const pt=p(Math.cos(a)*R*d,-r*.43,Math.sin(a)*D*d);
   if(atlasStock?.meshes?.boulder_lod){
    const rot=new T.Quaternion().setFromEuler(new T.Euler(.08,TAU*w(i,33),.18));
    scan.push([new T.Matrix4().compose(pt,rot,new T.Vector3(r*1.7,r,r*1.32)),new T.Color(.55,.68,.79)]);
   }else b.add('ledge',pt,r*1.78,r*1.67,r*1.46,0x6f8085,[0,a,.25]);
  }
  if(light)watchLight(b,g,(i,y,z)=>p(i,H+y,z),low);
 }
 for(const site of surveys)reef(...site);
 offshore(ctx,b,g);
 yield;
 // Alternate the horizon and the lateral exposure. Near groups are a solid
 // nose, ragged apron and a separate distant island, not evenly spaced posts.
 markers(start,length,486,351,155,390,(u,k,s)=>{
  if(s<590||s>zone.length-360||surveys.some(([t])=>Math.abs(t-s)<200))return;
  const f=wind(Math.floor(k/3),122)>.49?1:-1,wet=shore(s,f)<.4;
  const far=wind(k,38)>.54,rx=far?38:21,dx=far?119:64;
  reef(s,f,dx,rx,rx*1.3,(far?33:14)*(1+.78*wind(k,78)),wet&&k%17===4);
 });
 if(position.length){
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geom.setIndex(id);geom.computeVertexNormals();geom.computeBoundingSphere();
  const m=new T.Mesh(geom,stone(T,atlasStock));m.name='raincast / incised sea cliffs';group.add(m);
 }
 if(scan.length)b.custom('raincast / skerries',atlasStock.meshes.boulder_lod,fieldStock(T,atlasStock,'boulder'),scan);
}

// Flooded foundations of the old wind farm. The closest machine has a
// battered gallery, twin caged ladders and a bolted nacelle. Far machines
// share the blade sections but face the prevailing wind at different yaw.
function offshore({THREE:T,road,anchor,zone,start,length,low},b,g){
 const sea=zone.waterLevel-anchor.y;
 const stations=[
  [91199,-64,31,15.5,-.72,.30],[91317,-60,49,24.5,1.27,-.19],
  [91424,-112,64,34,2.06,.41],[91440,76,57,28,-1.22,-.46],
  [91531,182,69,33,2.51,.3],[91598,-105,77,39,1.02,-.15]
 ];
 markers(start,length,1506,1032,393,407,(u,k,s)=>{
  if((s>79800&&s<90500||s>93200&&s<107475)&&wind(k,3)>.27){
   const H=32+wind(k,99)*16;
   stations.push([s,(k%2?1:-1)*(58+wind(k,33)*37),H,H*.49,wind(k,19)*6.28,wind(k,2)-.5]);
  }
 });
 for(const [s,x,H,l,phase,yaw] of stations){
  if(s<start||s>=start+length)continue;
  const base=road(s-start,x),si=Math.sin(yaw),co=Math.cos(yaw);
  const p=(i,h,z)=>new T.Vector3(base.x+co*i+si*z,sea+h,base.z-z*co+i*si);
  const mast=g.lathe(p(0,0,0),[[-3.6,4.9],[2.23,4.73,0x58676a],[2.68,3.31,0x8d9c98],
   [2.68,2.58,0x475965],[6.64,2.52,goldTint],[6.86,3.3,slate],[7.03,3.3,brass],
   [7.03,1.94,slate],[H*.62,1.41,chalk],[H*.64,1.36,0x99aeb3],[H,1.14,chalk]],low?10:16);
  g.cap(mast,slate);
  if(!low&&H<46){
   for(let i=0;i<14;i++){
    const r=a=>p(3.1*Math.cos(a*TAU/14),8.16,3.1*Math.sin(a*TAU/14));
    const q=r(i),z=q.clone();z.y-=1.18;
    b.line(q,z,.112,slate);b.line(q,r(i+1),.101,brass);
   }
   for(let j=0;j<20;j++){
    const y=1+j*.289;
    b.line(p(-.37,y,-2.71),p(.37,y,-2.71),.072,slate);
   }
   for(const i of [-.37,.37])b.line(p(i,1,-2.71),p(i,7.06,-2.71),.101,slate);
  }
  const nose=(z,x,y)=>p(x,H+y,z);
  const loop=(z,r)=>Array.from({length:12},(_,i)=>nose(z,r*Math.cos(i*TAU/12),r*Math.sin(i*TAU/12)));
  let old=loop(4.95,.76);
  g.cap(old,slate);
  for(const [z,r,c] of [[4.12,1.49,slate],[3.35,1.77,0xc5c5be],[-1.71,1.71,chalk],[-2.09,1.37,slate],[-3.27,1.34,chalk],[-3.79,1.02,red],[-4.27,.17,chalk]]){
   const next=loop(z,r);g.loft(old,next,c);old=next;
  }
  g.cap(old,chalk);
  b.line(p(0,H+1.24,2.43),p(0,H+2.47,2.43),.169,slate);
  b.box(p(0,H+2.47,2.43),.36,.325,.361,0xff5237,null,1);
  b.glow(p(0,H+2.58,2.43),2.25,0xff6337,.96,.81);
  for(let i=0;i<3;i++){
   const angle=phase+TAU*i/3,dx=Math.cos(angle),dy=Math.sin(angle);
   let prior=null;
   for(const [t,w,sweep,depth,col] of [[.04,.58,0,.53,chalk],[.14,.63,.03,.46,slate],[.24,1.09,.071,.41,chalk],
     [.36,1.01,.112,.34,chalk],[.73,.619,.44,.24,chalk],[.82,.51,.66,.21,red],[.91,.37,.92,.17,chalk],[1,.116,1.36,.07,red]]){
    const rim=[[-w,0],[-w*.18,-depth],[w*.96,.034],[0,depth*.76]].map(([i,z])=>nose(-2.78+z,dx*t*l-dy*(i+sweep),dy*t*l+dx*(i+sweep)));
    if(prior)g.loft(prior,rim,col);prior=rim;
   }
   g.cap(prior,red);
  }
 }
}
const goldTint=0xebaa4d;
