// Bridge the analytic world field and the road player's coarse rendered mesh.
// Props need the height of the visible triangle, not a point on the higher
// frequency field that the browser never drew. No loader or world-state edits.
import {clamp,mix} from '../world-route.js';
const EPS=.00001;
function read(mesh,side,begin=0,rows=null,cols=null){
  const pos=mesh.geometry.attributes.position;
  if(!cols){
    cols=1;
    while(cols<pos.count&&Math.abs(pos.getZ(cols)-pos.getZ(0))<.000001)cols++;
    rows=pos.count/cols-1;
  }
  return {a:pos.array,cols,rows,side,begin};
}
function heightAt(m,x,z){
  if(!m||m.cols<2||m.rows<1)return NaN;
  const {a,cols,rows,side,begin}=m,K=begin*3;
  const s=-z,s0=-a[K+2],s1=-a[K+rows*cols*3+2];
  if(s<s0-EPS||s>s1+EPS)return NaN;
  const row=Math.min(rows-1,Math.max(0,Math.floor((s-s0)/Math.max(EPS,s1-s0)*rows)));
  const A=K+row*cols*3,B=A+cols*3;
  const f=clamp((z-a[A+2])/(a[B+2]-a[A+2]),0,1),X=x*side;
  const at=i=>side*mix(a[A+i*3],a[B+i*3],f);
  if(X<at(0)-EPS||X>at(cols-1)+EPS)return NaN;
  let l=0,r=cols-1;
  while(r-l>1){const i=(r+l)>>1;if(X<at(i))r=i;else l=i;}
  const lx=at(l),rx=at(r),mx=mix(a[A+l*3],a[B+r*3],f)*side;
  const ly=mix(a[A+l*3+1],a[B+l*3+1],f),ry=mix(a[A+r*3+1],a[B+r*3+1],f);
  const my=mix(a[A+l*3+1],a[B+r*3+1],f);
  return X<mx?mix(ly,my,clamp((X-lx)/Math.max(EPS,mx-lx),0,1)):
              mix(my,ry,clamp((X-mx)/Math.max(EPS,rx-mx),0,1));
}
export function terrainContact(group,ground){
  const sides=group.children.filter(o=>o.name==='route-ground');
  const layers=[[],[]];
  if(sides.length===2){layers[0].push(read(sides[0],-1));layers[1].push(read(sides[1],1));}
  function install(mesh,rows,cols){
    layers[0].push(read(mesh,-1,0,rows,cols));
    layers[1].push(read(mesh,1,(rows+1)*cols,rows,cols));
  }
  function sampleLocal(x,z,side){
    const set=layers[side<0?0:1];
    let y=-Infinity;
    for(const m of set){
      const q=heightAt(m,x,z);
      if(Number.isFinite(q))y=Math.max(y,q);
    }
    return y;
  }
  const snap=(u,x=0,h=0)=>{
    const p=ground(u,x,h),y=sampleLocal(p.x,p.z,x<0?-1:1);
    if(Number.isFinite(y))p.y=y+h;
    return p;
  };
  return {snap,install,sampleLocal};
}
// Keep the anchoring face of rock partially buried. A boulder is not
// vertically balanced on the analytic sample at its one center point.
export function rockFoot(surface,u,x,r,depth,soak=.22){
  const p=surface(u,x,0);
  const A=surface(u,x-r*.67).y,B=surface(u,x+r*.67).y;
  const L=surface(u-depth*.61,x).y,R=surface(u+depth*.61,x).y;
  const lowest=Math.min(p.y,A,B,L,R),pitch=p.y-lowest;
  p.y-=soak*r+Math.min(r*.57,pitch*.53);
  return p;
}

