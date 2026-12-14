// Cast marine concrete: adjoined sections, not overlapping Euler-rotated cubes.
// A single material/mesh owns all panels in a streamed section. Texture space
// is measured in metres and fixed to each casting, never to the moving camera.
import {wind,blendTint} from './waterside-kit.js';
const finishes=new WeakMap();
function casting(T,stock){
 const key=stock||T;
 if(finishes.has(key))return finishes.get(key);
 const n=256,data=new Uint8Array(4*n*n);
 // Baked running salts, thin aggregate and wet streaks. Alpha is unused.
 let state=896427;
 const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 const stains=Array.from({length:n},()=>rnd()**7),cloud=Array.from({length:n*n},rnd);
 function noise(x,y,step){
  const i=Math.floor(x/step),j=Math.floor(y/step),dx=x/step-i,dy=y/step-j,m=n/step;
  const a=(i,j)=>cloud[(i%m)+(j%m)*n];
  return (a(i,j)*(1-dx)+a(i+1,j)*dx)*(1-dy)+(a(i,j+1)*(1-dx)+a(i+1,j+1)*dx)*dy;
 }
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++){
  const s=(stains[x]+stains[(x+1)%n]*.63+stains[(x+2)%n]*.23)*noise(x*2,y,64);
  const v=Math.min(255,155+44*noise(x,y,32)+31*noise(x,y,8)+37*rnd()-69*s-42*rnd()**22);
  data[i++]=v;data[i++]=v*(1-.096*s);data[i++]=v*(1-.19*s);data[i++]=255;
 }
 const map=new T.DataTexture(data,n,n);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;
 map.userData.keepAcrossChunks=true;
 const mat=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.59,metalness:.08,
  normalMap:stock?.files?.['wall-n']||null,normalScale:new T.Vector2(.23,.23)});
 mat.name='marine castings · salt and exposed aggregate';mat.userData.keepAcrossChunks=true;
 finishes.set(key,mat);return mat;
}
export function fabric({THREE:T,group,atlasStock}){
 const v=[],uv=[],colors=[],index=[],tint=new T.Color();
 function quad(a,b,c,d,color,u=0,w=1,t=0,h=1,shade=1){
  const i=v.length/3;
  v.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);
  index.push(i,i+1,i+2,i,i+2,i+3);
  uv.push(u,t,u+w,t,u+w,t+h,u,t+h);
  tint.set(color);const {r,g,b:blue}=tint;
  colors.push(r*shade,g*shade,blue*shade,r*shade,g*shade,blue*shade,r,g,blue,r,g,blue);
 }
 function loft(lower,upper,tint,offset=0,shade=.81){
  for(let i=0;i<lower.length;i++){
   const j=(i+1)%lower.length,p=lower[i],q=lower[j],r=upper[j],s=upper[i];
   const w=p.distanceTo(q)/3.4;
   quad(p,q,r,s,Array.isArray(tint)?tint[i%tint.length]:tint,offset,w,p.y/4.7,p.distanceTo(s)/4.7,shade);
   offset+=w;
  }
 }
 function cap(loop,c){
  const n=loop.length,mid=loop.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(1/n);
  const k=v.length/3;tint.set(c);
  for(const p of [mid,...loop]){
   v.push(p.x,p.y,p.z);colors.push(tint.r,tint.g,tint.b);uv.push(p.x*.28,p.z*.28);
  }
  for(let i=0;i<n;i++)index.push(k,k+i+1,k+1+(i+1)%n);
 }
 function ring(p,w,d,cut=.19){
  const a=w*.5,b=d*.5,r=Math.min(a*.84,b*.84,cut);
  return [[-a+r,b],[a-r,b],[a,b-r],[a,-b+r],[a-r,-b],[-a+r,-b],[-a,-b+r],[-a,b-r]]
   .map(([x,z])=>new T.Vector3(p.x+x,p.y,p.z+z));
 }
 function lathe(p,profile,n){
  let prev;
  for(const [y,r,color] of profile){
   const loop=[];
   for(let k=0;k<n;k++){
    const a=2*Math.PI*k/n;loop.push(new T.Vector3(p.x+r*Math.cos(a),p.y+y,p.z+r*Math.sin(a)));
   }
   if(prev)loft(prev,loop,color,.23,.89);prev=loop;
  }
  return prev;
 }
 function finish(){
  if(!v.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);
  g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,casting(T,atlasStock));mesh.name='estuary / folded girders, castings and caissons';group.add(mesh);
 }
 return {quad,loft,ring,cap,lathe,finish};
}

// A chamfered, undercut curb and an external steel box girder with a drip edge.
// Matching the same path coordinates at either end also closes tight bends.
export function deckBay(ctx,b,g,u,k,f,bank){
 const {road,low}=ctx,{line,box}=b;
 const a=u-3.65,z=u+3.65,x=5.96;
 const p=(s,i,h)=>road(s,f*i,h);
 const ledge=bank?.292:.418;
 const profile=[[5.61,-.34],[5.61,.123],[5.76,ledge-.037],[5.81,ledge],[6.19,ledge],
  [6.28,.23],[6.28,-.055],[6.62,-.055],[6.62,-.31],[6.06,-.42],[5.81,-1.66],[5.24,-1.66],[5.24,-.34]];
 const ends=s=>profile.map(([i,y])=>p(s,i,y));
 const l=ends(a),r=ends(z);
 const salt=blendTint(0x839399,0xabb6b2,wind(k,f));
 const ink=[0x516671,salt,0xb9c8c4,0xd1d3c4,salt,0x435764,0x7f9393,0x536873,0x3c4d57,0x617881,0x475967,0x34454f];
 for(let j=0;j<ink.length;j++){
  const width=l[j].distanceTo(l[j+1]);
  g.quad(l[j],r[j],r[j+1],l[j+1],ink[j],k*.9,1.9,j*.18,width*.48,.81);
 }
 if(!low){
  line(p(a,5.63,-1.63),p(z,5.63,-1.63),.185,0x4c5a63);
  line(p(a,6.35,-.51),p(z,6.35,-.51),.21,0x7e9293,'rod');
  line(p(u,5.67,-1.63),p(u,6.51,-.29),.147,0x7c9096);
 }
 // Drain cut and expansion seam are recessed behind the rider-facing lip.
 box(p(u,5.623,.102),.075,.123,.649,0x23353f);
 if(!low)for(const d of [-.194,0,.194])box(p(u+d,5.605,.108),.061,.123,.028,0x809499);
 if(bank){
  if(k%2===0){
   box(p(u,x,.634),.154,.768,.17,0x56696b);
   box(p(u-.093,x,.92),.135,.084,.045,0xffd694,null,1);
   line(p(u,x,.74),p(u+14.6,x,.74),.069,0x7a8a8b,'rod');
  }
 }else{
  line(p(a,x,1.049),p(z,x,1.049),.13,0xc4d0cd,'rod');
  line(p(a,x,.721),p(z,x,.721),.084,0x8da3ae);
  line(p(u,6.109,.403),p(u,x,1.074),.139,0x495f6b);
  box(p(u,6.036,.462),.31,.092,.292,0x839698);
  line(p(u-.155,x,1.049),p(u+.156,x,1.049),.162,0x647985,'rod');
  if(!low){
   line(p(a,6.048,.572),p(z,6.048,.572),.042,0x566973,'rod');
   box(p(u,5.96,.782),.104,.463,.089,0x90a5a9);
  }
  if(k%3===0){
   box(p(u,5.866,.889),.143,.201,.128,0x22383b);
   box(p(u-.076,5.867,.883),.109,.099,.036,0xffd281,null,1);
  }
 }
 if(k%9!==0||bank)return;
 const c=p(u,4.45,-1.68),bottom=ctx.zone.waterLevel-ctx.anchor.y;
 const toe=c.clone();toe.y=Math.min(bottom-1.92,c.y-1);
 const head=g.ring(c,3.16,2.48,.43);
 g.loft(g.ring(toe,2.22,2.74,.53),head,0x788b91);
 g.cap(head,0x81949c);
 const c0=c.clone();c0.y=Math.min(bottom+.61,c.y-.38);
 const foot=g.ring(c0,3.72,4.05,.81);
 g.loft(g.ring(toe,4.03,4.32,.86),foot,0x4e666a);g.cap(foot,0x768a8a);
 box(p(u,4.41,-1.49),3.69,.53,2.65,0x61737c);
}

export function tower(ctx,b,g,u,k,spans){
 const {road,low,anchor,zone,THREE:T}=ctx,{box,rod,line,glow}=b;
 const style=k%4,h=[32,38,25,34][style],tip=[6.12,4.28,8.44,5.06][style];
 const metal=0x425765,rust=0xb76e44,lip=0xb8c8c8,stone=[0xa3b7b9,0xafbbb8,0x8ca2ab,0x9bafb4][style];
 const base=road(u),centre=y=>8.96-(8.96-tip)*y/h,sea=zone.waterLevel-anchor.y-base.y;
 for(const f of [-1,1]){
  // One planar mast, not a chain of road-relative ladder fragments.
  const p=(y,z=0,x=0)=>new T.Vector3(base.x+f*(centre(y)+x),base.y+y,base.z-z);
  const skin=(y,w=0)=>g.ring(p(y),3.05-1.04*y/h+w,3.19-.53*y/h+w,.39);
  const heel=g.ring(p(sea-2.6),6.12,8.52,1.77),foot=g.ring(p(sea+.94),5.78,8.22,1.65);
  g.loft(heel,foot,0x596e71);g.cap(foot,0x88999a);
  g.loft(skin(sea-.36,1.83),skin(-.45,.89),0x73878d);
  const collar=skin(.66,.79);
  g.loft(skin(-.48,.96),collar,0x9ba69e);g.cap(collar,0xacbcbd);
  let prev=skin(.63);
  const n=Math.ceil(h/3.8);
  for(let j=1;j<=n;j++){
   const y=.63+(h-.63)*j/n,next=skin(y);
   const cast=blendTint(stone,0xcbd4cc,.26*wind(k,j*7+f));
   g.loft(prev,next,[cast,0x85999e,0x8ca2ab,cast,cast,0x8fa4a8,cast,0xb6c6c6],j*.47,.72);prev=next;
   if(j<n)g.loft(skin(y-.075,.036),skin(y,.036),0x465e68);
  }
  g.cap(prev,stone);
  // Heavy recessed utility chase, inspection ladder and cage, service landings.
  const face=(y,x=0,d=.042)=>p(y,-(1.595-.265*y/h+d),x);
  line(face(.67,.16),face(h-.43,.16),.22,metal);
  line(face(.67,.175,.173),face(h-.41,.175,.173),.131,rust,'rod');
  if(!low){
   for(const a of [-.68,-.19])line(face(.74,a,.161),face(12.13,a,.161),.055,0xcbd2ca,'rod');
   for(let y=.91;y<12.2;y+=.397)line(face(y,-.68,.161),face(y,-.19,.161),.041,lip);
   for(let y=3.3;y<11.89;y+=1.39){
    for(const a of [-.81,-.06])line(face(y,a,.04),face(y,a,.59),.048,0x70868e);
    line(face(y,-.81,.59),face(y,-.06,.59),.06,0x8ca8b3);
   }
   for(const a of [-.81,-.06])line(face(3.3,a,.59),face(11.65,a,.59),.036,metal);
  }
  for(const y of [1.12,1.58,2.04]){
   box(face(y,0,.024),2.21,.224,.077,metal);
   for(const dx of [-.77,.77])box(face(y,dx,.08),.49,.21,.05,0xeea349);
  }
  for(const y of [11.89,h-.11]){
   box(p(y,-.92),3.72,.169,3.61,metal);
   for(const a of [-1.72,-.58,.58,1.72])box(p(y+.591,-2.67,a),.063,1.134,.072,rust);
   for(const dy of [.603,1.113])box(p(y+dy,-2.67,dy*(8.96-tip)/h),3.55,.062,.075,0xc68956);
   for(const a of [-1.12,1.12])line(p(y-1.15,-1.12,a),p(y,-2.55,a),.14,0x688089);
  }
  box(p(h),2.77,.36,2.93,metal);
  rod(p(h+.74),.51,1.24,.51,metal);
  rod(p(h+1.42),.36,.224,.36,0xff503b,null,1);glow(p(h+1.42,-.14),2.09,0xff5334,.98);
  for(const d of [-1,1]){
   // Keep the longest stay clear of both a neighbouring fan and the swept
   // shoulder. Anchor and crown advance in the SAME order, so no X-shaped
   // stays or buried hangers, even on the reverse bend out of the snow.
   let reach=Math.min([85,104,61,94][style],spans[d<0?0:1]*.47);
   const socket=L=>road(u+d*L,f*6.61,.64);
   const crown=p(h-2,d*1.24);
   function strikes(L){
    const z=socket(L);
    for(let i=1;i<15;i++){
     const t=i/15,at=u+d*(1.24+(L-1.24)*t);
     if(f*(crown.x+(z.x-crown.x)*t-road(at).x)<5.94)return true;
    }
    return false;
   }
   while(reach>26&&strikes(reach))reach*=.87;
   function shoe(z,a,diam){
    const dir=a.clone().sub(z).normalize(),to=t=>z.clone().addScaledVector(dir,t);
    box(z.clone().add(new T.Vector3(0,-.48,0)),1.04,.94,1.42,0x536773);
    box(z.clone().add(new T.Vector3(0,-.783,0)),1.48,.34,1.85,0x819395);
    box(z,.67,.535,.91,0x6c8790);
    line(z,to(2.04),diam*2.34,metal,'rod');
    line(to(.15),to(.32),diam*3.64,0x8ea5aa,'rod');
    line(to(1.77),to(2.13),diam*2.68,0xc6844a,'rod');
    if(!low){
     line(to(2.13),to(2.46),diam*1.67,0x82979b,'rod');
     for(const dx of [-.27,.27])rod(z.clone().add(new T.Vector3(dx,.305,0)),.085,.109,.085,lip);
    }
   }
   if(style===2){
    const count=low?9:15,top=p(h-2,d*1.35),end=socket(reach);
    let prior=top;
    for(let j=1;j<=count;j++){
     const t=j/count,at=u+d*(1.35+(reach-1.35)*t),p1=top.clone().lerp(end,t);
     p1.y-=10.3*t*(1-t);
     line(prior,p1,.297,0xc7d4d2,'rod');
     if(j<count){
      const pin=road(at,f*6.42,.153);
      line(pin,p1,.084,lip,'rod');box(pin,.43,.37,.52,metal);
      box(p1,.41,.39,.29,rust);
     }else shoe(end,prior,.19);
     prior=p1;
    }
    continue;
   }
   const count=Math.max(4,Math.min(low?7:10,Math.floor(reach/6.8)));
   for(let j=0;j<count;j++){
    const t=j/(count-1),y=h*(.519+.41*t),L=reach*(.21+.79*t);
    const a=p(y,d*(1.56-.246*y/h)),z=socket(L),diam=j===count-1?.17:.132;
    line(a,z,diam,0xc4d5d6,'rod');
    box(a,.68,.78,.484,metal);
    line(a,a.clone().lerp(z,1.23/a.distanceTo(z)),.302,0xb8906e,'rod');
    shoe(z,a,diam);
   }
  }
 }
 // The truss has a hollow web: diagonal gussets, twin flange plates and a
 // handrail instead of the old undifferentiated solid crossbar.
 for(const y of style===3?[8.63,15.51,h-3.5]:[11.74,h-5.39]){
  const r=centre(y),at=(x,dy,z)=>new T.Vector3(base.x+x,base.y+y+dy,base.z-z);
  for(const dy of [-.78,.78])box(at(0,dy,0),2*r,.245,2.38,0x9bb0b6);
  const bays=Math.max(6,Math.round(r/1.73)*2);
  for(let j=0;j<bays;j++){
   const x=-r+2*r*j/bays,q=x+2*r/bays,sign=j%2?-1:1;
   for(const z of [-.96,.96])line(at(x,sign*.75,z),at(q,-sign*.75,z),.223,0x7894a0);
   box(at(x,0,-.929),.122,1.54,.207,metal);
   box(at(x,sign*.65,-1.084),.39,.371,.071,0xa38b76);
   if(!low)box(at(x,1.37,-1.125),.067,.983,.068,rust);
  }
  if(!low)for(const dy of [1.36,1.81])box(at(0,dy,-1.13),2*r,.062,.071,0xd4975c);
  for(const f of [-1,1]){
   for(const z of [-.82,.82])line(at(f*(r-.42),-3.87,z),at(f*(r-3.94),-.75,z),.475,0x728e9a);
   box(at(f*1.99,-.88,-1.04),1.51,.215,.46,metal);
   box(at(f*1.99,-.992,-1.04),1.29,.071,.39,0xffdfaa,null,1);
   glow(at(f*1.99,-1.03,-1.26),1.96,0xffb464,.79,.58);
  }
 }
}
