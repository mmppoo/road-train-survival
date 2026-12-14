import {coilingReef} from './alien-coiling-reef.js';
import {tectonics,fault} from './alien-rift.js';
// Erosional bodies grow on a continuous fault line. Tooling uses metres in
// the road frame. The same control rings define both LODs, including necks,
// undercuts, insertion lines, and broken crowns.
import {mix,random} from '../world-route.js';
const {sin,cos,PI,abs,pow}=Math,TAU=PI*2;
const beds=[
 [0x614658,0xa66d72,0xce907e,0xecd5b7,0x906177,0xffe2ca],
 [0x4c4760,0x856787,0xae8ba2,0xf3c9b2,0x967398,0xefe2c5],
 [0x343954,0x555474,0x87819e,0xaad8d8,0x6e7e91,0xffddc2],
 [0x353652,0x534c72,0x887599,0xe3a3aa,0x867da5,0xf9d7b2]
];
function surface(T,group,mat){
  const xyz=[],pig=[],shine=[],uv=[],ix=[],coarse=[];
  function point(x,y,z,tint,s,l=.05){
    xyz.push(x,y,z);
    pig.push((tint>>16)*s/255,((tint>>8)&255)*s/255,(tint&255)*s/255);
    shine.push(l);uv.push(x,z);
  }
  function loft(rows,count,draw,closed=false){
    const offset=xyz.length/3;
    for(let i=0;i<rows;i++)for(let j=0;j<count;j++)draw(i,j,TAU*j/count,point);
    for(let i=0;i<(closed?rows:rows-1);i++)for(let j=0;j<count;j++){
      const a=offset+i*count,b=offset+((i+1)%rows)*count,k=(j+1)%count;
      ix.push(a+j,b+j,b+k,b+k,a+k,a+j);
    }
    // Reuse positions and normals. A far cut never removes a whole plant
    // or exchanges the crown endpoints for a differently seeded asset.
    const radial=count<=6?count:count<13?5:Math.ceil(count*.61);
    const vertical=rows===12?[0,1,3,6,8,10,11]:
      Array.from({length:rows},(_,k)=>k).filter(k=>rows<14||k!==2&&k!==6&&k!==rows-4);
    for(let i=0;i<vertical.length-(closed?0:1);i++)for(let j=0;j<radial;j++){
      const a=offset+vertical[i]*count,b=offset+vertical[(i+1)%vertical.length]*count;
      const lo=Math.round(j*count/radial),hi=Math.round((j+1)*count/radial)%count;
      coarse.push(a+lo,b+lo,b+hi,b+hi,a+hi,a+lo);
    }
  }
  function finish(name){
    if(!ix.length)return;
    const g=new T.BufferGeometry();
    for(const [key,list,dim] of [['position',xyz,3],['pigment',pig,3],['luster',shine,1],['grainUV',uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(list,dim));
    g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
    const ob=new T.Mesh(g,mat);ob.name='Alien / '+name;group.add(ob);
    const decimated=new T.BufferGeometry();
    for(const [attr,data] of Object.entries(g.attributes))decimated.setAttribute(attr,data);
    decimated.setIndex(coarse);decimated.boundingSphere=g.boundingSphere;
    const far=new T.Mesh(decimated,mat);far.name=ob.name+' / distance';far.visible=false;
    group.add(far);(group.userData.fieldLod??=[]).push([ob,far]);
    return ob;
  }
  return {loft,finish};
}
function bract(b,ctx,snap,u,side,x,r,h,tilt,kind,phase,steps){
  const root=snap(u,x*side,-.23*r);
  const tones=beds[kind],pale=kind===2?0xb3e2dd:0xffcca2;
  const bend=sin(phase)*.88;
  const path=[[-.2,1.26],[.08,1.0],[.28,.49],[.58,.38],[.7,.57],[.78,.81],[.85,.9],[.89,.88],[.91,.80],[.95,.72],[1,.16],[1.003,.001]];
  b.loft(path.length,steps,(i,j,a,put)=>{
    const [t,s]=path[i],t0=Math.max(0,t);
    const R=r*s*(.89+.25*sin(a*3.0+t*2.41+phase));
    const depth=(.64+.32*sin(t*PI))*(1+.15*sin(6*a+3*t));
    const dx=R*cos(a+phase*.31)+side*tilt*t0**1.53;
    const dy=.15*R*sin(a+.8)*t0;
    const dz=R*depth*sin(a+phase*.31)+r*bend*t*t;
    const index=i<=2?1:i<6?2:i===7?5:4;
    put(root.x+dx,root.y+t*h+dy,root.z+dz,i===7||i===9?pale:tones[index],(.73+.18*t+.13*sin(3*a)),i>=7?.68:.18);
  });
}
// Half-inscribed research stations, derived from the cut of a nacre fossil.
// Each hoop has a basal heel, counter-spiral slotted ribs and a suspended
// egg supported on a keel. Cross section changes with load and cut angle.
function ossuary(b,ctx,snap,u,side,x,r,kind,phase,low){
  const root=snap(u,x*side,-.5),H=r*(1.08+.29*sin(phase)),pitch=phase*.34,bed=beds[kind];
  const N=low?24:44;
  const loc=(a,dr,z)=>{
    const w=sin(a),v=cos(a),skew=.22*w+.12*sin(2*a);
    const dx=(1.01+dr)*v+skew;
    return [root.x+side*r*(dx+.12*z),root.y+H*(1.21+w*(1.05+dr)+.266*v+.077*sin(a*2)),root.z+r*(z+v*.46+.12*sin(a*2+pitch))];
  };
  for(let pass=0;pass<3;pass++){
    const radius=pass===2?.067:pass===1?.135:.18;
    const start=pass===2?-.92:-.66,span=pass===2?4.71:pass===1?5.86:6.283;
    const closed=pass===0;
    b.loft(N+(closed?0:1),low?7:11,(i,j,k,put)=>{
      const a=start+i*span/N,q=i/N,g=.76+.21*sin(a*6+.45)+.19*cos(3*a);
      const frame=radius*g*(closed?1:Math.min(1,.07+q*20,.09+(1-q)*18));
      const p=loc(a,frame*cos(k)-.17*pass,(pass-1)*.211+sin(k)*frame*1.14+.051*sin(a*3));
      const c=cos(k)<-.56?1:sin(k)>.4?5:cos(k)>.21?3:2;
      put(...p,bed[c],.88+.095*sin(i*1.99),.54);
    },closed);
  }
  const spokes=low?12:19;
  for(let k=0;k<spokes;k++){
    const angle=-.47+5.8*(k+.5)/spokes;
    const radial=.275+.086*sin(angle*3.5);
    b.loft(8,low?4:6,(i,j,t,put)=>{
      const q=i/7,a=angle+.14*q+.027*cos(t);
      const p=loc(a,(-.61+.79*q)+.024*sin(t),.032*sin(t)+radial*sin(q*PI*1.6)-.057);
      put(...p,bed[i<2?1:j%3===0?4:5],.86,.39);
    });
  }
  // Oval occupied core with lens, aim rings and axially offset bulkheads.
  for(const [scale,offset,zShift] of [[.47,0,0],[.32,.14,.31],[.16,.21,.49]]){
    b.loft(low?10:15,low?12:22,(i,j,a,put)=>{
      const t=PI*(i/(low?9:14)-.5),s=scale*cos(t),z=zShift+scale*sin(t);
      const px=.85*s*cos(a)+offset,pz=z+.39*px+.05*s*cos(a*6);
      const c=scale<.2?0xffdca9:i%4===0?bed[5]:scale<.4?0x729aab:bed[1];
      put(root.x+side*r*px,root.y+H*(1.20+s*sin(a)),root.z+r*pz,c,.90+.07*sin(6*a),scale<.2?.997:.78);
    });
  }
  for(const k of [-1,1]){
    const top=loc(PI*1.5+k*.45,-.23,0);
    const dx=top[0]+side*k*r*.18,dz=top[2]-r*.06;
    const bottom=snap(-dz,dx-ctx.road(-dz).x,-.2*r).y;
    b.loft(7,low?7:12,(i,j,a,put)=>{
      const t=i/6,R=(.15+.16*(1-t)**2+.031*sin(i*4))*r;
      put(mix(dx,top[0],t)+R*cos(a),mix(bottom,top[1],t),mix(dz,top[2],t)+R*sin(a),bed[i===4?5:2],.83,.26);
    });
  }
}
export function* mineralWorld(ctx,snap,mat,sites,shadows){
  const {THREE:T,group,length,start,low,seed,index}=ctx;
  const b=surface(T,group,mat),n=random(seed^0x33678ad),q=random(seed^0x5d7aab1);
  const stage=s=>s<22400?0:s<44600?1:s<82800?2:3;
  const visible=(s,sign)=>sites.some(m=>m.side===sign&&s>m.at-119&&s<m.at+49);
  yield* tectonics(b,ctx,snap,sites,shadows);
  if(length>250&&!sites.some(v=>v.at>=start-96&&v.at<start+length+96)&&n()<.44){
    const u=90+n()*(length-163),s=start+u,sign=fault(s)>0?1:-1,r=8+6*n(),x=10.4+r*1.58;
    ossuary(b,ctx,snap,u,sign,x,r,stage(s),n()*TAU,low);
    shadows.push([u,sign*x,r*1.35,r,r*2,.57]);yield;
  }
  b.finish('Laminated ocean crust and pierced nacre headlands');
  const fossil=surface(T,group,mat);
  yield* coilingReef(fossil,ctx,snap,sites,shadows);
  fossil.finish('Helicoid reef, accreted tidal fossils and survey keels');
  // Coalesced benthos at the low-water line, with several scales of calyx.
  const detail=surface(T,group,mat),count=Math.round(length/16);
  for(let i=0;i<count;i++){
    const u=(i+.26+.46*q())*length/count,sign=fault(start+u)>0?1:-1;
    const x=ctx.widthAt(u)+3.41+q()*5.38,kind=stage(start+u),h=(.47+q()**2*1.8)*(visible(start+u,sign)?.50:1);
    const radius=.25+.21*h,phase=q()*TAU;
    const spread=2+Math.floor(q()*5.8);
    for(let k=0;k<spread;k++){
      const du=(k-1.36)*(1.2+.53*q()),size=k===0?1:.21+.61*q();
      const r=radius*size,off=x+1.34*sin(phase+.5*k)+.61*k;
      if(k>2&&low)continue;
      bract(detail,ctx,snap,u+du,sign,Math.max(ctx.widthAt(u)+1.7+2*r,off),r,h*size,r*(.41+1.33*sin(phase+2.8)**2),kind,phase+.51*k,low?6:k===0?12:8);
    }
    shadows.push([u,sign*x,radius*1.5,h*.83,h,.52]);
    if(i%7===5)yield;
  }
  detail.finish('Iridescent calyx vents and eroded salt runnels');
}
