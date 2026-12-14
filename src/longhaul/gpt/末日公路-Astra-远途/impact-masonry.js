// Field-built rock shelves and a hand-opened stone drain. No collision
// shared with the road, not a copied prop row. Foreground stones use the
// native scanned material and different profiles, mid-range is joined rock.
import {hash,random,smooth} from './world-route.js';
import {fieldStock} from './zones/highland-field-material.js';
const {sin,cos,abs,PI}=Math;
export function* masonryReveal(art){
 const {THREE:T,stock,atlasStock,zone,start,group,low,seed,ground,widthAt,length}=art;
 if(zone.id!=='upland'||!atlasStock||start+length<7150||start>8300)return;
 const R=random(hash(seed^0xb942781)),P=[],I=[],C=[],U=[];
 const tone=new T.Color(),blue=new T.Color(0x626d71),moss=new T.Color(0x8b9560),warm=new T.Color(0xbb9b71);
 function stone(s,x,dx,dz,h,k,sea=0){
  const u=s-start,q=ground(u,x);
  const level=[[-.48,.93],[.08,1.0],[.40,.84],[.74,.79],[1.0,.43]],o=P.length/3,edges=7,twist=.44+.1*sin(s*.037+x);
  const twistX=(R()-.5)*.77,twistZ=(R()-.5)*.48;
  for(let j=0;j<level.length;j++){
   const [r0,e]=level[j];
   for(let i=0;i<edges;i++){
    const a=i*Math.PI*2/edges+.088*sin(j*1.8+i*17.2)+twist;
    const v=e*(.73+.25*R()),xx=cos(a)*dx*v,zz=sin(a)*dz*v;
    const yy=q.y+h*r0+.10*h*sin(i*2.3+j*1.9)+h*.010*(zz*twistZ+xx*twistX);
    P.push(q.x+xx+twistX*j*.2,yy,q.z+zz+twistZ*j*.24);
    U.push((q.x+xx)*.616+(q.z+zz)*.292,yy*.677+(q.z+zz)*.035);
    tone.copy(warm).lerp(blue,k+.18*(j%2)).lerp(moss,.075+(j===level.length-1?.35:.07)*(1-k));
    tone.multiplyScalar(.79+.28*R());
    C.push(tone.r,tone.g,tone.b);
    if(j>0){const a0=o+(j-1)*edges+i,n=o+(j-1)*edges+(i+1)%edges,b0=a0+edges,t=n+edges;I.push(a0,b0,n,b0,t,n);}
   }
  }
  const cap=o+(level.length-1)*edges;for(let i=1;i<edges-1;i++)I.push(cap,cap+i,cap+i+1);
 }
 // Purposeful road-edge drainage stones, broken where grass can colonize and
 // aligned to the flow rather than seeded along the center of the route.
 for(let s=Math.ceil(Math.max(start,7355)/1.45)*1.45;s<Math.min(start+length,7499);s+=1.45){
   if(.5+.5*sin(s*.16+1.7)<.34||R()<.28)continue; const u=s-start;
   const x=widthAt(u)+2.00+sin(s*.084)*.64+.24*R();
   stone(s,x,.31+.22*R(),.40+R()*.70,.16+.23*R(),.14+R()*.36);
   if(R()>.48)stone(s+.43,x+.56,.22+.26*R(),.34+.25*R(),.14+.26*R(),.35+R()*.31);
 }
 if(!P.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const base=fieldStock(T,atlasStock,'boulder'), mat=base.clone();mat.vertexColors=true;mat.roughness=.855;mat.color.setHex(0xfbf6eb);mat.side=T.DoubleSide;art.atlasShade(mat,.79);
 const mesh=new T.Mesh(g,mat);mesh.name='hand-hewn glacial terrace and stone drain';group.add(mesh);
}
