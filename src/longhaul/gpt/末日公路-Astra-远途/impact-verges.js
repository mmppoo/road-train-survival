// Near-field silhouettes are actual bent grass / flowering stems, not cards
// printed onto a road texture. Sparse on cliffs or bare patches.
import {hash,random,smooth} from './world-route.js';
const treatment={upland:1,wetland:.71,forest:.61};
const stock=new WeakMap();
function finish(T){
 if(!stock.has(T)){
 const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.9,metalness:0});
 m.name='botanical three-dimensional blades';m.userData.keepAcrossChunks=true;stock.set(T,m);
 }
 return stock.get(T);
}
export function* vergeGeometry(ctx){
 const {THREE:T,zone,group,index,start,length,low,seed,road,ground,widthAt}=ctx;
 const amount=treatment[zone.id];if(!amount||(zone.id==='upland'&&start<1536))return;
 const featured=zone.id==='upland'&&Math.abs(start+length*.5-7510)<520;
 const freq=low?3.0:featured?.79:1.78;
 const rng=random(hash(seed^711432)),R=()=>rng(),pos=[],idx=[],pig=[];
 const col=new T.Color();
 let count=0;
 function leaf(x,y,z,h,w,theta,lean,hue,sat,light){
   const ax=Math.cos(theta),az=Math.sin(theta),dx=Math.sin(theta+.3)*lean,dz=Math.cos(theta+.3)*lean;
   const off=pos.length/3;
   for(let j=0;j<=3;j++){
    const q=j/3,y0=y+q*h;
    const ww=w*(j===3?.02:Math.pow(1.-q,.86));
    const xx=x+q*q*dx,zz=z+q*q*dz;
    col.setHSL(hue,sat,light*(.51+.49*Math.sqrt(q+0.000001)),T.SRGBColorSpace);
    pos.push(xx-ww*ax,y0,zz-ww*az,xx+ww*ax,y0+.008,zz+ww*az);
    pig.push(col.r,col.g,col.b,col.r,col.g,col.b);
    if(j){const q0=off+2*j;idx.push(q0-2,q0-1,q0,q0,q0-1,q0+1);}
   }
 }
 function floret(x,y,z,r,hue){
   const base=pos.length/3;
   col.setHSL(hue,.65,.57,T.SRGBColorSpace);
   pos.push(x,y+.026,z);pig.push(col.r,col.g,col.b);
   for(let j=0;j<10;j++){
    const a=j*Math.PI*.2,sz=r*(j%2?.52:1.);
    pos.push(x+Math.cos(a)*sz,y+(j%2?.025:0),z+Math.sin(a)*sz);pig.push(col.r,col.g,col.b);
    idx.push(base,base+1+j,base+1+(j+1)%10);
   }
 }
 for(const side of [-1,1]){
   for(let k=0;k<Math.floor(length/freq*amount);k++){
    const u=Math.min(length-.15,k*length/Math.max(1,Math.floor(length/freq*amount))+1.5*R());
    if(R()<.23)continue;
    const edge=widthAt(u), stripe=Math.pow(R(),1.62);
    const x=side*(edge+1.19+3.3*stripe+1.35*Math.pow(R(),5)),f=ground(u,x),rise=ground(u,x+.31).y-f.y;
    if(Math.abs(rise)>.36||f.y<road(u).y-4.9)continue;
    const blades=low?3:6+Math.floor(R()*5),h0=.17+(featured?.63:.42)*R(),leaves=zone.id==='wetland'?.175:.19;
    for(let j=0;j<blades;j++){
      const xx=f.x+(R()-.5)*.41,zz=f.z+(R()-.5)*.45,yy=f.y-.026+(R()-.5)*.056;
      const color=.146+.124*R(),sun=.285+.275*R();
      leaf(xx,yy,zz,h0*(.44+R()*.89),.017+R()*.019,Math.PI*2*R(),leaves*R(),color,.39+.30*R(),sun);
    }
    if(!low&&R()<.23&&stripe<.76){
      const h=h0*(1.01+R()*.6),xx=f.x+.06*R(),z=f.z+.142*(R()-.5);
      leaf(xx,f.y-.021,z,h,.017,R()*Math.PI*2,.038,.223,.291,.37);
      floret(xx,ycoord(f,h),z+.033,.041+.034*R(),R()<.55?.125:.738);
    }
    if(++count%71===0)yield;
   }
 }
 if(!pos.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(pig,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,finish(T));m.name='irregular threaded botanical foreground';group.add(m);
}
const ycoord=(p,h)=>p.y+h-.02;
