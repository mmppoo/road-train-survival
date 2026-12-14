// The islands and punts in these bends use the same waterline as the tidal
// mirror. All geometry is in road metres including changes of alignment.
import {batch,wind as rnd,blendTint as tint} from './waterside-kit.js';
import {terrainContact} from './terrain-contact.js';
const {sin,cos,PI,abs,exp,min,max}=Math;
const tau=PI*2;
const landings=[
 // survey station, bank, chainage run, offset, stepped deck height, distinct use
 [59,-1,30,10.8,1.25,0],[1224,-1,18,15.3,1.03,2],[3806,1,23,17.2,1.19,2],
 [11059,1,22,12.3,1.37,1],[22189,-1,19,13.4,1.47,2],
 [33204,1,22,15.7,1.23,1],[45198,-1,19,12.4,1.40,2],[47503,-1,21,17.3,1.17,1],
 [56309,1,30,20.6,3.92,1],[62296,-1,23,12.5,1.71,2],[68272,1,24,15.1,1.8,1],
 [79191,-1,26,14.3,1.46,2],[91069,1,24,13.4,1.61,1],[102141,-1,36,17.3,2.11,0]
];
const green=0x537247,iron=0x4e5347,wood=0xbb9263,wet=0x544430;
export function* tideLandings(ctx){
 const {THREE:T,group,road,start,length,low,anchor}=ctx;
 const list=landings.filter(([s])=>s>=start&&s<start+length);if(!list.length)return;
 const {snap}=terrainContact(group,ctx.ground);
 const geo=[],col=[],rgb=new T.Color(),b=batch(ctx);
 function tri(a,q,r,c,value=1){
  rgb.setHex(c);
  for(const v of [a,q,r]){
   geo.push(v.x,v.y,v.z);col.push(rgb.r*value,rgb.g*value,rgb.b*value);
  }
 }
 function quad(a,q,r,s,c,k){tri(a,q,r,c,k);tri(r,s,a,c,k);}
 for(const [s,f,L,offset,Y,which] of list){
  const u=s-start,water=-anchor.y;
  const point=(x,h,z)=>{const p=road(u+z,f*x);p.y=water+h;return p};
  const bed=(x,z)=>snap(u+z,f*x).y-water;
  // On the intervening minor backwaters the river sometimes contracts.
  // Don't draw a wharf through a dry headland; the three major outlets
  // are set out separately on surveyed open water.
  if(bed(offset,L*.5)>.05||bed(offset,3)>.55)continue;
  const rail=(a,q,w,c,style='rod')=>b.line(a,q,w,c,style);
  const timber=(a,q,w,c)=>rail(a,q,w,c,'box');
  const axis=z=>offset+1.33*sin(z*.14+which*.72)+.10*z+.22*cos(z*.27);
  const lift=z=>Y-.59*(1-cos(min(1,max(0,z/L))*PI))*.5;
  const deck=(x,h,z)=>point(axis(z)+x,lift(z)+h,z);
  const count=which===2?6:9,step=L/count;
  function pile(z,side){
   const xo=axis(z)+side*1.04;
   const foot=point(xo,min(-.7,bed(xo,z)-.52),z),top=deck(side*1.04,.94,z);
   rail(foot,top,.206,0x765338);
   rail(foot,point(xo,.19,z),.232,0x413526);
   for(const h of [.87,.78])b.rod(deck(side*1.04,h,z),.243,.069,.243,iron);
   if(!low)b.rod(deck(side*1.04,.966,z),.178,.035,.178,wood);
   // Thin, sagging woven lifelines mounted to the outer run, leaving
   // one side open to the boat and visible water through the railing.
   if(z>L-.01||side===1&&z<L*.61)return;
   for(let j=0;j<5;j++){
    const rope=t=>deck(side*1.04,.77-.76*t*(1-t),z+t*step);
    rail(rope(j*.2),rope((j+1)*.2),.044,0xddbf85);
   }
  }
  for(let k=0;k<=count;k++){
   const z=k*step;
   for(const a of [-1,1]){
    pile(z,a);
    if(k<count){
     timber(deck(a*.88,-.16,z),deck(a*.88,-.16,z+step),.194,0x614c39);
     if(k%2===0)timber(deck(a*1.04,-.16,z),point(axis(z+step)+a*1.04,.03,z+step),.113,0x835a3f);
    }
   }
   timber(deck(-1.16,-.29,z),deck(1.16,-.29,z),.166,wet);
  }
  // Individual floorboards use the same tangent frame as the two
  // stringers, so the bend is an actual curve and not paper-thin decals.
  const planks=low?60:105;
  for(let j=0;j<planks;j++){
   const z=(j+.50)*L/planks,dz=.465*L/planks;
   const v=rnd(j,351+s);
   const width=1.13+.024*sin(j*1.11)+.019*v;
   const a=deck(-width,0,z-dz),c=deck(width,0,z-dz),d=deck(width,0,z+dz),e=deck(-width,0,z+dz);
   const hue=tint(0x785b42,0xc7a875,v);
   quad(a,c,d,e,hue,.98);
   const B=p=>{const x=p.clone();x.y-=.147;return x};
   quad(a,e,B(e),B(a),hue,.61);quad(a,c,B(c),B(a),hue,.75);
   if(which===0&&j>planks*.49&&j<planks*.79&&j%4===0){
    const post=deck(.58,.71,z);b.box(post,.083,1.42,.083,0x84624a);
   }
  }
  if(which===0){
   for(const y of [.54,1.11])for(let k=0;k<5;k++)
    timber(deck(.58,y,L*(.49+k*.06)),deck(.58,y,L*(.55+k*.06)),.06,0x9b7851);
  }
  if(which!==2){
   // Low hand-sculling punt: an open clinker-built hull with a flared
   // bow, alternating strakes, ribs and solid gunwales. It floats directly
   // alongside the landing and leaves a clear gap below its mooring ropes.
   const zc=.34*L,boat=axis(zc)+3.24+which*.34,scale=which?1.18:1;
   const boatPoint=(u0,t,h)=>{
    const shape=.20+.8*(1-Math.pow(abs(t),2.72));
    return point(boat+u0*shape*scale+.21*t,.16+.205*t*t+h,zc+t*4.85*scale);
   };
   const seg=low?10:19;
   for(let i=0;i<seg;i++){
    const za=2*i/seg-1,zb=2*(i+1)/seg-1;
    for(const side of [-1,1]){
     for(let j=0;j<3;j++){
      const V=(t,k)=>boatPoint(side*(.57+.165*k),t,-.239+.273*k);
      quad(V(za,j),V(zb,j),V(zb,j+1),V(za,j+1),[0x514844,0x246673,0x478a87][j],.93+.055*sin(37*i));
     }
     timber(boatPoint(side*1.07,za,.59),boatPoint(side*1.07,zb,.59),.095,0xf3c281);
    }
    quad(boatPoint(-.66,za,.077),boatPoint(.66,za,.077),boatPoint(.66,zb,.077),boatPoint(-.66,zb,.077),0x704931);
    if(i%3===1&&abs(za)<.8)timber(boatPoint(-.96,za,.399),boatPoint(.96,za,.399),.195,0xd2a968);
   }
   for(const t of [-1,1]){
    quad(boatPoint(-1.06,t,.59),boatPoint(1.06,t,.59),boatPoint(.6,t,-.15),boatPoint(-.6,t,-.15),0x775535);
    const tie=boatPoint(-.98,t,.58),end=deck(1.04,.67,t<0?step:step*4);
    const mid=tie.clone().lerp(end,.5);mid.y-=.27;
    rail(tie,mid,.034,0x975e37);rail(mid,end,.034,0xab7e53);
   }
   timber(boatPoint(-.92,.71,.65),boatPoint(.63,-.58,.66),.069,wood);
  }
  // Channel edges. Broken reed flats have broad low gravel toes and wet
  // vertical faces. Shore clipping is tested before growing a new clump.
  function shoal(x0,z0,span,width,height,id){
   const C=t=>x0+width*(.49*sin(t*3.17+id)+t*.38+.14*cos(t*7.62+id*.619));
   const along=(t,a,h)=>{
    const d=t*t,fan=1-.965*d,bank=Math.max(0.,1.-d**5);
    const shear=.16*cos(t*14.6+id*.92+a)+.092*sin(t*24.4+id*.37-a);
    return point(C(t)+a*width*fan*(1+shear),-.18+(h+.18)*bank,z0+t*span+fan*1.38*a);
   };
   const segments=low?16:27;
   let previous;
   for(let j=0;j<=segments;j++){
    const t=j/segments*2-1,side=.85+.13*cos(t*6+id),y=.233+height*(1-t*t)+.081*sin(t*11.6);
    const ring=[[-1.15,-.48],[-side,.066],[-.63,y*.67],[-.13,y],[.40,y*.94],[side,.069],[1.14,-.46]].map(([a,h])=>along(t,a,h));
    if(previous)for(let i=1;i<ring.length;i++)
     quad(previous[i-1],ring[i-1],ring[i],previous[i],i===1||i===6?0x655438:i===2||i===5?0x879145:0x7a8b3f,.78+.19*rnd(j,236));
    previous=ring;
   }
   const masses=low?34:87;
   for(let j=0;j<masses;j++){
    const t=(rnd(j,id+457)-.5)*1.93,side=rnd(j,id+12)*2-1,y=.233+height*(1-t*t)+.081*sin(t*11.6),clump=.46+.81*rnd(j,932+id);
    const p=along(t,side*.88,-.114);
    const leaves=low?4:9;
    for(let a=0;a<leaves;a++){
     const an=a*2.399+j*.48,l=clump*(.5+.91*rnd(a,j+343));
     const h=(y*.72+l)*max(.32,1.-t**10),lean=(.12+.29*sin(a+3.41*j)**2);
     const X=Math.cos(an),Z=Math.sin(an);
     const ray=(r,v,w)=>p.clone().add(new T.Vector3(X*r*lean+w*Z+.13*v,h*v,Z*r*lean-X*w));
     const veg=tint(green,0xc5b457,.16+.82*rnd(j*13+a,id+1));
     quad(ray(0,0,-.035),ray(0,0,.035),ray(.47,.68,.05),ray(.47,.68,-.05),veg,.82);
     tri(ray(.47,.68,-.05),ray(.47,.68,.05),ray(1,1,0),veg,1);
     if(a===1&&!low){
      const v=ray(1,1,0),v1=v.clone();v1.y+=.23;
      rail(v,v1,.046,0xd6a978);
     }
    }
   }
  }
  if(which!==2){
   for(const [j,dx,hz,reach,w,r] of [[0,12.2,2,7.5,3.38,.53],[1,16.45,21,9.4,4.30,.43],
    [2,5.78,L+21,12,2.24,.32],[3,21.3,L+27,14.5,3.1,.80]]){
    const x=offset+dx+(s===56309&&j===2?5.6:0);
    if(bed(x,hz)<-.25)shoal(x,hz,reach,w,r,s+j*701);
   }
  }
  yield;
 }
 const idx=group.children.length;b.finish();
 for(const obj of group.children.slice(idx))obj.name='cutwater / '+obj.name;
 if(geo.length){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(geo,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.84,metalness:0,vertexColors:true});
  ctx.atlasShade?.(m,.67);
  const obj=new T.Mesh(g,m);obj.name='cutwater / reed flats, timber and clinker strakes';group.add(obj);
 }
}
