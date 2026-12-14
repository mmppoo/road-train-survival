import {terrainContact,rockFoot} from './terrain-contact.js';
import {hash,random,smooth} from '../world-route.js';

const TAU=Math.PI*2;
// Palette and silhouettes are chapter-specific; only the camera-facing
// arrangement is shared with the first coast. Each entry uses a broken
// foreground rhythm, one legible middle anchor, and open distance beyond.
const profiles={
 night:{plant:'needles',leaf:[0x304e51,0x486467,0x6e7c70],stone:[0x4b535d,0x5b6570,0x728290],mix:.53,size:.76},
 snow:{plant:'needles',leaf:[0x42606b,0x537a86,0xa7c5d7],stone:[0xabbcc9,0xc9dbe6,0xe3e9ea],mix:.36,size:.72},
 rain:{plant:'reed',leaf:[0x3c5651,0x5a7260,0x858672],stone:[0x566970,0x718791,0x819197],mix:.65,size:.67},
 wasteland:{plant:'brittle',leaf:[0x928258,0xab8d5e,0xc1a671],stone:[0x956950,0xad7852,0xc49666],mix:.26,size:1.03},
 city:{plant:'brittle',leaf:[0x6a785b,0x7b846a,0x959259],stone:[0x74766a,0x8a7a67,0xa0957d],mix:.40,size:.74},
 mines:{plant:'brittle',leaf:[0x7d775c,0x99916a,0xa89768],stone:[0x6a6051,0x91816a,0xa8987d],mix:.23,size:1.04},
 volcanic:{plant:'brittle',leaf:[0x6a615e,0x82756e,0x9c8a7b],stone:[0x494651,0x625766,0x817081],mix:.09,size:1.12},
 salt:{plant:'salt',leaf:[0xb6a995,0xcebc9f,0xe7dfd0],stone:[0xbdae9a,0xd4c2af,0xf0e2cb],mix:.23,size:.56},
 wetland:{plant:'reed',leaf:[0x405f57,0x577f68,0xa39f63],stone:[0x536a63,0x75877a,0xa09a78],mix:.82,size:.71},
 forest:{plant:'fern',leaf:[0x335640,0x50794d,0x86a064],stone:[0x59594f,0x6c6e57,0x8c9170],mix:.79,size:.84},
 upland:{plant:'heath',leaf:[0x537158,0x799457,0xb3ac67],stone:[0x6e7365,0x89917b,0xa9aa8a],mix:.76,size:.83}
};
const landmarks={
 night:[[158,1,10,'grove'],[229,-1,21,'ledge']],
 snow:[[78,-1,8,'snowBank'],[162,1,10,'grove'],[228,1,22,'snowBank']],
 rain:[[115,1,16,'riprap'],[249,-1,19,'reedBed']],
 wasteland:[[70,-1,9,'ledge'],[140,1,8,'ledge'],[225,-1,22,'ledge']],
 city:[[61,-1,7,'planter'],[83,1,10,'planter'],[196,-1,12,'planter']],
 mines:[[83,-1,8,'tailings'],[169,-1,10,'tailings'],[262,1,12,'tailings']],
 volcanic:[[61,1,8,'basalt'],[128,-1,11,'basalt'],[216,1,15,'basalt']],
 salt:[[79,-1,10,'saltBank'],[138,1,14,'saltBank'],[218,-1,22,'saltBank']],
 wetland:[[67,-1,9,'reedBed'],[149,1,11,'reedBed'],[243,-1,21,'reedBed']],
 forest:[[63,1,7,'grove'],[111,-1,9,'grove'],[212,1,17,'grove']],
 upland:[[78,1,9,'heather'],[156,-1,10,'heather'],[253,1,21,'heather']]
};
const cap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function batch(T,group){
 const v=[],c=[],colors=new Map();
 const rgb=(n)=>{let x=colors.get(n);if(!x){x=new T.Color(n);colors.set(n,x);}return x;};
 let tint=rgb(0xb9b7a3);
 function tri(a,b,d,n,k=1){
  tint=rgb(n);
  for(const p of [a,b,d]){v.push(p.x??p[0],p.y??p[1],p.z??p[2]);c.push(tint.r*k,tint.g*k,tint.b*k);}
 }
 const quad=(a,b,d,e,n,k)=>{tri(a,b,d,n,k);tri(a,d,e,n,k);};
 return {tri,quad,finish(){
  if(!v.length)return null;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0,side:T.DoubleSide});
  const o=new T.Mesh(g,m);o.name='chapter roadside terrain relief';group.add(o);return o;
 }};
}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
function chippedStone(b,p,w,h,d,palette,r,kind,low=false){
 const n=low?5:7,bottom=[],body=[],cap=[],lean=(r()-.5)*w*.44,spin=r()*TAU;
 for(let j=0;j<n;j++){
  const a=j*TAU/n+spin, x=Math.cos(a)*w,z=Math.sin(a)*d, k=.71+.29*r(),cut=.52+.33*r();
  bottom.push([p.x+x*k,p.y-.15*h,p.z+z*k]);
  body.push([p.x+x*cut+lean*.25,p.y+h*(.33+.30*r()),p.z+z*cut]);
  cap.push([p.x+x*(.28+.26*r())+lean,p.y+h*(.70+.28*r()),p.z+z*(.26+.21*r())]);
 }
 const apex=[p.x+lean*.75,p.y+h*.93,p.z-(r()-.5)*d*.44];
 for(let i=0;i<n;i++){
  const j=(i+1)%n,st=pick(r,palette);
  b.quad(bottom[i],bottom[j],body[j],body[i],st,.69+.22*r());
  b.quad(body[i],body[j],cap[j],cap[i],pick(r,palette),.79+.27*r());
  b.tri(cap[i],cap[j],apex,palette[2],.85+.16*r());
  if(kind==='salt'||kind==='ledge'||kind==='basalt'||kind==='snowBank'){
   const z=(kind==='basalt'?.37:.49)+r()*.18;
   const between=(a,d,t)=>a.map((x,i)=>x+(d[i]-x)*t);
   b.quad(between(body[i],cap[i],z),between(body[j],cap[j],z),between(body[j],cap[j],z+.13),
    between(body[i],cap[i],z+.13),palette[kind==='basalt'?0:2],.91);
  }
 }
}
function stalk(b,p,h,w,zrot,r,palette,kind,low){
 const n=low?4:7;
 for(let k=0;k<n;k++){
  const a=zrot+k*2.399+r()*.82,v=(r()-.48)*.23,h0=h*(.51+.58*r()),R=.025+.20*r();
  const x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R,w0=w*(.66+.55*r());
  const flare=(kind==='fern'?1.15:kind==='reed'?.32:.66)*h0;
  const middle=[x+Math.sin(a)*flare*.37,p.y+.59*h0,z+Math.cos(a)*flare*.42];
  const top=[x+Math.sin(a)*flare+v*h0,p.y+h0*.86,z+Math.cos(a)*flare];
  const l=[x-Math.cos(a)*w0,p.y,z+Math.sin(a)*w0],q=[x+Math.cos(a)*w0,p.y,z-Math.sin(a)*w0];
  b.tri(l,q,middle,pick(r,palette),.83+.15*r());b.tri(middle,q,top,palette[k%3],.98+.13*r());
  if((kind==='fern'||kind==='heath')&&k%2===1){
    const a0=[middle[0]+w0*2.22,middle[1]+.012,middle[2]-.16*h0];
    b.tri(middle,a0,top,palette[k%3],1.04);
  }
  if((kind==='reed'||kind==='heath')&&k%3===1){ 
    const wt=.021+h0*.029,hh=h0*.155;
    b.tri([top[0]-wt,top[1]-hh,top[2]],[top[0]+wt,top[1]-hh,top[2]],[top[0],top[1]+hh,top[2]+wt*.42],palette[2],.93);
  }
 }
}
function youngConifer(b,p,h,r,P,snow,low){
 const n=low?5:7, q=.096*h,lean=(r()-.5)*.17*h;
 const ring=(y,d)=>Array.from({length:n},(_,j)=>[p.x+lean*y+Math.cos(j*TAU/n)*d,p.y+h*y,p.z+Math.sin(j*TAU/n)*d]);
 const base=ring(-.025,q*.56),bark=ring(.69,q*.23);
 for(let i=0;i<n;i++)b.quad(base[i],base[(i+1)%n],bark[(i+1)%n],bark[i],snow?0x6a6252:0x544c43,.83+.14*r());
 for(let j=0;j<(low?4:6);j++){
  const y=.21+j*(low?.185:.122),w=h*(.22-.14*y),a=ring(y,w*.94),z=ring(y+.21,w*.28);
  for(let i=0;i<n;i++){
   const next=(i+1)%n,k=(snow&&i%3===1)?0xbacbd0:P.leaf[(j+i)%3];
   b.quad(a[i],a[next],z[next],z[i],k,.62+.35*r());
  }
 }
}
function plasterBed(b,p,wide,deep,col,r){
 const vertices=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[p.x+x*wide,p.y-.13,p.z+z*deep]);
 const top=vertices.map(([x,_,z],i)=>[x+(r()-.5)*.16,p.y+.19+(i===2?-.067:0),z]);
 for(let i=0;i<4;i++)b.quad(vertices[i],vertices[(i+1)%4],top[(i+1)%4],top[i],col,.66+.32*r());
 b.quad(top[0],top[1],top[2],top[3],col,1.07);
}
const vergeSoil={
 night:[0x546256,0x788065,.285],snow:[0xc2d3df,0xe3e9eb,.385],wasteland:[0x926649,0xbc9063,.405],
 mines:[0x756b56,0xa09171,.315],volcanic:[0x504959,0x786e79,.344],salt:[0xc8b49e,0xe7dac4,.171],
 wetland:[0x684e49,0x7a8060,.215],forest:[0x545d49,0x698c55,.464],upland:[0x737349,0x899d5d,.391]
};
// The slanted flow is a small set of real terrain shells that pinch out
// at both ends, always beside the traversable paved width. The exact old
// terrain triangles remain the physics and streamer source of truth.
function cutBank(b,snap,widthAt,q,side,span,inner,outer,height,colors,seed,low){
 const rows=low?4:6,columns=4,pts=[];
 for(let i=0;i<=rows;i++){
  const t=i/rows;
  const u=q+span*(t-.5),fan=Math.sin(t*Math.PI)**.77, wave=.71+.29*Math.sin(seed+i*.61);
  for(let j=0;j<=columns;j++){
   const f=j/columns,rough=.74+.26*Math.cos(seed*1.33+i*.66+j*.78);
   const x=side*(widthAt(u)+inner+f*outer+.12*Math.sin(seed+i*.82)*fan);
   const h=fan*height*Math.sin(f*Math.PI)**.89*rough*wave;
   pts.push(snap(u,x,h+.025*fan));
  }
 }
 for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
  const a=i*(columns+1)+j,d=a+columns+1;
  b.quad(pts[a],pts[a+1],pts[d+1],pts[d],colors[(j===1||j===2)?1:0],.82+.20*Math.sin(seed+i*.55+j*.77)**2);
 }
}
function contactShadows(T,group,snap,slots,low){
 if(!slots.length)return;
 const v=[],w=[],seg=low?6:9;
 for(const [u,x,W,D,op] of slots){
  const center=snap(u,x,.027);const pts=[];
  for(let i=0;i<seg;i++){const a=i*TAU/seg;pts.push(snap(u+D*Math.sin(a),x+W*Math.cos(a),.027));}
  for(let i=0;i<seg;i++){
   const a=pts[i],b=pts[(i+1)%seg];v.push(center.x,center.y,center.z,a.x,a.y,a.z,b.x,b.y,b.z);w.push(op,0,0);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('shade',new T.Float32BufferAttribute(w,1));
 const m=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3,vertexShader:`
   attribute float shade;varying float fade;void main(){vec4 x=modelViewMatrix*vec4(position,1.);
   fade=shade*(1.-smoothstep(39.,136.,-x.z));gl_Position=projectionMatrix*x;}`,
  fragmentShader:`varying float fade;void main(){if(fade<.006)discard;gl_FragColor=vec4(.092,.112,.142,fade);}`});
 const o=new T.Mesh(g,m);o.renderOrder=2;o.name='verge contact and planted shadows';group.add(o);
}

// Three particularly open entries need a full-scale middle-distance landmark,
// not an increase in identical little stones. Work in road coordinates so
// the structure follows the bank and stays put across floating-origin shifts.
function dressEntry(id,b,snap,free,widthAt,r,sh,low,P,T){
 const pt=(p,h=0)=>[p.x,p.y+h,p.z],at=(u,x,y=0)=>pt(snap(u,x),y);
 const elevate=(p,y)=>[p[0],p[1]+y,p[2]];
 const beam=(a,d,w,h,ink)=>{
   const Q=new T.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]).normalize();
   const X=new T.Vector3().crossVectors(Q,Math.abs(Q.y)>.87?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize().multiplyScalar(w*.5);
   const Y=new T.Vector3().crossVectors(Q,X).normalize().multiplyScalar(h*.5);
   const V=p=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,y])=>[p[0]+X.x*x+Y.x*y,p[1]+X.y*x+Y.y*y,p[2]+X.z*x+Y.z*y]);
   const l=V(a),f=V(d);
   for(let i=0;i<4;i++)b.quad(l[i],l[(i+1)%4],f[(i+1)%4],f[i],ink,[.83,.97,.94,.81][i]);
   b.quad(...l,ink,.90);b.quad(...f,ink,.87);
 };
 if(id==='salt'){
   // Pink clay terraces, rough salt clinker and two split-timber sluice frames.
   // This is a small operating footprint on the high side, not scenery on the
   // road or an artificial horizon that would spoil the saltpan's openness.
   for(const [u,sg,off,w,h] of [[68,-1,3.4,2.15,.93],[85,1,5.6,2.83,1.20],[111,-1,5.8,3.85,1.59],[136,-1,10.7,5,2.07],[169,1,15,5.62,2.23]]){
    const x=sg*(widthAt(u)+off);
    if(Math.abs(x)<widthAt(u)+w+.62)continue;
    for(let j=0;j<(low?3:6);j++){
     const U=u+(r()-.4)*8.1,X=x+sg*(r()-.24)*2.8;
     if(Math.abs(X)<widthAt(U)+w*.68+.60)continue;
     const W=w*(.42+.54*r()),H=h*(.36+.49*r());
     const K=r()<.38?[0xb6988c,0xc9a996,0xe3ccbc]:[0xaeb5ae,0xc8c9bc,0xe7e4d2];
     const root=rockFoot(snap,U,X,W,W*.71,.21);
     chippedStone(b,root,W,H*(j<2?1.71:1.17),W*.71,K,r,'salt',low);
     sh.push([U,X,W*1.17,W*.85,.29]);
    }
   }
   for(const [u,sg,off,h] of [[114,-1,9.8,3.6],[181,1,15,4.3]]){
    const x=sg*(widthAt(u)+off);
    if(!free(u,x,4.45))continue;
    const l=at(u,x-1.9),d=at(u,x+1.9),a=elevate(l,h),y=elevate(d,h-.07);
    beam(l,a,.30,.32,0x776258);beam(d,y,.31,.33,0x9b8170);
    beam(elevate(a,-.13),elevate(y,-.13),.27,.34,0xb59987);
    for(const [f,g] of [[l,a],[d,y]])beam(elevate(f,.42),elevate(g,-.40),.138,.13,0x9e7d66);
    const deck=elevate(l,.54),dst=elevate(d,.47);
    beam(deck,dst,.48,.25,0x766257);
    for(let j=0;j<6;j++){
     const x1=x-1.42+j*.55,p=at(u+.36,x1,.26);beam(p,elevate(p,1.65+.06*j),.29,.081,j%3===1?0xb1a899:0x97877a);
    }
   }
   // Entry brine weir with a real boarded lookout, flared stone piers and
   // red oxidized wicket; it sits on timber stilts above the shallow pool.
   const u=107,sg=-1,x=sg*(widthAt(u)+8.6),L=4.57,W=2.59;
   const ps=[[u-L,x-W],[u-L,x+W],[u+L,x+W],[u+L,x-W]].map(([U,X])=>at(U,X,-.41));
   const tm=Math.max(...ps.map(p=>p[1]))+2.11;
   const deck=ps.map(p=>[p[0],tm,p[2]]);
   const cap=deck.map((p,i)=>[p[0]+(i%2===0?-.03:.03),tm+3.31+(i===1||i===2?.27:0),p[2]]);
   for(let j=0;j<4;j++){
    const n=(j+1)%4;beam(ps[j],cap[j],.27,.28,0x776763);
    beam(elevate(deck[j],-.18),elevate(deck[n],-.18),.18,.28,0x866e5d);
    beam(elevate(deck[j],.88),elevate(deck[n],.88),.085,.093,0xab9981);
    if(j!==1)beam(elevate(ps[j],.4),elevate(deck[n],-.11),.13,.17,0x877364);
    for(let k=1;k<6;k++){
      const t=k/6,p=deck[j].map((v,i)=>v+(deck[n][i]-v)*t);beam(p,elevate(p,.88),.062,.071,0xa0947d);
    }
   }
   b.quad(...deck,0xb19678,.94);
   const ridge=[cap[0].map((v,i)=>(v+cap[1][i])*.5),cap[3].map((v,i)=>(v+cap[2][i])*.5)];
   ridge[0][1]+=.58;ridge[1][1]+=.58;
   b.quad(cap[0],cap[3],ridge[1],ridge[0],0x945d55,.92);
   b.quad(ridge[0],ridge[1],cap[2],cap[1],0xa97465,.91);
   for(let k=0;k<8;k++){
    const v=(k+.2)/8,p=deck[0].map((n,i)=>n+(deck[3][i]-n)*v),q=deck[1].map((n,i)=>n+(deck[2][i]-n)*v);
    beam(elevate(p,.037),elevate(q,.037),.09,.024,0x8c7864);
   }
   for(let j=0;j<9;j++){
    const u1=u-L-3.3+j*.61;
    const p=at(u1,x+.33,-.08),q=at(u1,x+1.87,-.08);
    p[1]=q[1]=tm-1.77+(j+.19)*.20;
    beam(p,q,.39,.10,0xb29b85);
   }
   sh.push([u,x,W*1.38,L*1.20,.41]);

 }
 if(id==='upland'){
  const stone=[0x78735d,0x958967,0xb4aa81],heather=[0x63764c,0x8d8059,0xbba06d];
  for(const [base,sg,off,len] of [[63,1,1.42,28],[99,-1,1.64,35],[158,1,7.37,36],[207,-1,13.1,27]]){
   for(let j=0;j<len;j+=low?1.18:.86){
    if(Math.sin(j*.62+base*.77)<-.78)continue;
    const U=base+j,R=.49+.10*r(),x=sg*(widthAt(U)+off+j*.119+.23*Math.sin(j*.24));
    if(!free(U,x,1.31))continue;
    const p=rockFoot(snap,U,x,R,R*.96,.17);
    chippedStone(b,p,R,.36+.17*r(),R*.96,stone,r,'ledge',low);
    if(j%3!==2)chippedStone(b,{x:p.x+.075,y:p.y+.22,z:p.z},R*.93,.29+.16*r(),R*.85,stone,r,'ledge',low);
    if(j%5===0){sh.push([U,x,.64,.61,.31]);stalk(b,snap(U,x+sg*.72,.02),.28+r()*.51,.079,r()*TAU,r,heather,'heath',low);}
   }
  }
  // Dry-stone shepherd hut with a slate gable, recessed dark door, and timber lintel.
  const hut=(u,sg,off,w,z,h)=>{
   const x=sg*(widthAt(u)+off);
   if(!free(u,x,w+1.1))return;
   const f=[[u-z,x-w],[u-z,x+w],[u+z,x+w],[u+z,x-w]];
   const H=Math.max(...f.map(([s,a])=>snap(s,a).y))+h;
   const l=f.map(([s,a])=>at(s,a,-.20)),a=f.map(([s,a])=>{const p=at(s,a);p[1]=H;return p;});
   const ridge=(v)=>{const p=at(v,x);p[1]=H+.62*w;return p;};
   const g=ridge(u-z-.24),d=ridge(u+z+.24);
   for(let j=0;j<4;j++){
    b.quad(l[j],l[(j+1)%4],a[(j+1)%4],a[j],stone[j%3],.92);
    const K=j%2===0?11:8;
    for(let k=0;k<K;k++){
     const L=(k+.49)/K,F=(k+1.03)/K;
     for(let v=0;v<(low?3:5);v++){
      const q1=[L,F].map(t=>l[j].map((n,i)=>n+(l[(j+1)%4][i]-n)*t));
      const B=(.21+v*.45+.055*r()), ink=stone[Math.floor(r()*3)];
      q1.forEach(p=>{p[1]+=B;if(j%2===0)p[2]+=(j===0?1:-1)*.053;else p[0]+=(j===1?1:-1)*.053;});
      b.quad(q1[0],q1[1],elevate(q1[1],.35),elevate(q1[0],.35),ink,.83+.27*r());
     }
    }
   }
   b.tri(a[0],g,a[1],stone[0],.96);b.tri(a[3],d,a[2],stone[1],.88);
   b.quad(a[0],a[3],d,g,0x736760,.94);b.quad(g,d,a[2],a[1],0x8b7868,.93);
   for(let i=0;i<5;i++){
    const f=.13+i*.15,A=a[0].map((n,j)=>n+(g[j]-n)*f),B=a[3].map((n,j)=>n+(d[j]-n)*f);
    A[1]+=.035;B[1]+=.035;beam(A,B,.071,.042,0x5c5554);
   }
   const door=at(u-z-.061,x+.45,.15);
   b.quad([door[0]-.51,door[1],door[2]],[door[0]+.51,door[1],door[2]],[door[0]+.51,door[1]+1.81,door[2]],[door[0]-.51,door[1]+1.81,door[2]],0x4b453d,.91);
   sh.push([u,x,w*1.44,z*1.4,.44]);
  };
  hut(89,-1,9.78,3.06,4.1,2.89);hut(171,1,16.7,2.55,3.37,2.34);
 }
 if(id==='forest'){
  const bark=[0x4d4540,0x675646,0x766253];
  for(const [u,sg,off,h]of [[59,-1,3.4,7.9],[71,-1,5.4,10.8],[78,1,4.7,9.2],[103,1,7.7,13.3],[142,-1,6.9,12.2]]){
   const x=sg*(widthAt(u)+off);
   if(!free(u,x,2.95))continue;
   sh.push([u,x,Math.min(2.95,off*.65),3.14,.43]);
   for(let j=0;j<(low?4:9);j++){
     const f=u+(r()-.43)*5.51,z=x+sg*(r()-.43)*3.5;
     if(free(f,z,1.46))stalk(b,snap(f,z,.067),.44+.77*r(),.075+r()*.081,r()*TAU,r,P.leaf,'fern',low);
   }
  }
  for(const [u,sg,off]of [[61,1,2.4],[94,-1,3.8],[126,1,5.4]]){
   const x=sg*(widthAt(u)+off),half=2.7+2.8*r();
   if(!free(u,x,2.1))continue;
   const a=at(u-half,x,.57),q=at(u+half,x+sg*1.51,.37);
   beam(a,q,.67,.62,bark[0]);beam(elevate(a,.22),elevate(q,.20),.49,.11,0x557052);
   for(let j=0;j<(low?3:7);j++){
    const f=u+(r()-.4)*4.91,z=x+sg*(r()-.28)*2.71;
    if(free(f,z,1.61))stalk(b,snap(f,z,.12),.43+.49*r(),.072+r()*.081,r()*TAU,r,P.leaf,'fern',low);
   }
   sh.push([u,x,.91,half*.85,.37]);
  }
 }
}

export function* landscapeDepth({THREE:T,group,start,length,low,seed,zone,road,ground,widthAt,anchor,hero}){
 const P=profiles[zone.id];if(!P)return;
 // Places are exact authored chainage and seeded between nearby landmarks.
 // Broader roads and embankments retain protected verge/rail clearance.
 const opening=start<760, km=Math.floor(start/1000);
 const lane=(hash(seed^0x68b51)%11)===0;
 if(!opening&&hero<.34&&!lane)return;
 const r=random(hash(seed^0x32af6b57)),b=batch(T,group),snap=terrainContact(group,ground).snap,sh=[];
 const hasWater=Number.isFinite(zone.waterLevel),water=zone.waterLevel??(-Infinity);
 const free=(u,x,margin=1.18)=>{
   if(u<5||u>length-5||Math.abs(x)<widthAt(u)+margin)return false;
   const p=snap(u,x);
   if(hasWater&&p.y+anchor.y<water+.13)return false;
   if(zone.id==='rain'&&Math.abs(x)<13&&Math.abs(p.y-road(u,x).y)>1.38)return false;
   return Number.isFinite(p.y);
 };
 const near=low?23:40, m=opening?near:Math.floor(near*.42);
 for(let j=0;j<m;j++){
  const u=10+r()*(Math.min(365,length-18)),side=(j%3===0?-1:1)*(km%2===0?1:-1);
  const off=zone.id==='city'?5.40+r()*3.4:zone.id==='rain'?1.76+r()*3.9:1.18+3.67*r()**1.42;
  const x=side*(widthAt(u)+off); if(!free(u,x))continue;
  const p=snap(u,x,.001),shrub=r()<P.mix;
  if(shrub&&P.plant!=='salt'){
   const h=(P.plant==='reed'?.31:P.plant==='fern'?.26:.20)+P.size*(.34+r()*.52);
   stalk(b,p,h,.032+r()*.076,side*.89+r()*TAU,r,P.leaf,P.plant,low);
   if(j%3===1&&free(u+.28,x+.47*side))stalk(b,snap(u+.28,x+.47*side),h*.72,.071,r()*TAU,r,P.leaf,P.plant,low);
  }else{
   const w=(.065+r()**2*.49)*P.size,d=w*(.56+r()*.65);
   chippedStone(b,rockFoot(snap,u,x,w,d,.19),w,w*(.33+r()*.58),d,P.stone,r,zone.id==='salt'?'salt':'shingle',low);
   if(w>.23)sh.push([u,x,w*1.22,d*1.21,.19]);
  }
  if(j%9===8)yield;
 }
 // The coast reads by grouped coverage: dense at the foot of a cut,
 // with quieter gaps where the distant ridgeline needs room to breathe.
 // Place close layers in staggered clumps, not evenly spaced props.
 if(opening){
   const flavor=vergeSoil[zone.id],capA=Math.min(length-12,365),step=low?6.9:4.55;
   if(flavor)for(let u=10,k=0;u<capA-5;u+=step,k++){
    const phase=Math.sin(u*.073+zone.index*.78)*.58+.42*Math.cos(u*.181+seed%71);
    const side=k%6<4?-1:1;
    const useStone=zone.id==='snow'||zone.id==='wasteland'||zone.id==='volcanic'||zone.id==='salt'||zone.id==='mines';
    const sw=Math.sin(u*.011+seed%47);
    if(phase<-.36||(side===1&&sw<-.54))continue;
    const at=u+(r()-.5)*1.46;
    const x=side*(widthAt(at)+1.07+1.54*r());
    if(!free(at,x,.99))continue;
    if(k%3===1&&at>11&&at+9<length){
      cutBank(b,snap,widthAt,at,side,5.83+r()*4.82,.97,2.27+r()*1.35,flavor[2]*(.73+.6*r()),flavor,at*.18+side,low);
    }
    for(let j=0;j<(low?2:5);j++){
      const d=(r()-.49)*2.33,xj=x+side*(r()-.32)*1.84,a=at+d;
      if(!free(a,xj,.91))continue;
      if(useStone){
        const scale=(.17+.46*r()**1.54)*P.size,bottom=rockFoot(snap,a,xj,scale,scale*.89,.24);
        chippedStone(b,bottom,scale,scale*(zone.id==='snow'?.49:zone.id==='volcanic'?.94:.62),scale*.89,P.stone,r,zone.id==='snow'?'snowBank':zone.id==='volcanic'?'basalt':'ledge',low);
      } else {
        const h=.23+(.46+r()*.47)*(zone.id==='wetland'?1.47:1.0);
        stalk(b,snap(a,xj,.041),h,.041+r()*.063,r()*TAU,r,P.leaf,P.plant,low);
      }
    }
    if(k%6===3)yield;
   }
 }
 if(start===0){dressEntry(zone.id,b,snap,free,widthAt,r,sh,low,P,T);yield;}
 for(const [at,side,off,kind] of landmarks[zone.id]){
  const u=at-start;if(u<12||u>length-12)continue;
  const x=side*(widthAt(u)+off);
  if(!free(u,x,2.6))continue;
  if(kind==='planter'){
   const p=snap(u,x,.04);plasterBed(b,p,1.12,3.05,P.stone[1],r);
   for(let i=0;i<(low?6:11);i++){
    const d=(r()-.5)*4.84,z=x+(r()-.5)*1.39,Y=snap(u+d,z,.17);
    stalk(b,Y,.33+r()*.43,.071,r()*TAU,r,P.leaf,'brittle',low);
   }
   sh.push([u,x,1.23,3.11,.29]);yield;continue;
  }
  if(kind==='grove'&&zone.id!=='forest'){
   const n=low?3:5;
   for(let j=0;j<n;j++){
    const d=(-.42+r())*10.2,x0=x+side*(2.8+8.1*r());
    if(!free(u+d,x0))continue;
    const p=snap(u+d,x0,-.04),h=1.68+3.64*r();
    youngConifer(b,p,h,r,P,zone.id==='snow',low);sh.push([u+d,x0,h*.43,h*.31,.29]);
   }
  }
  const n=low?6:13;
  for(let j=0;j<n;j++){
   const d=(r()-.5)*13.7, extra=(r()-.32)*6.14, x0=x+side*extra;
   if(!free(u+d,x0,2.8))continue;
   if(kind==='reedBed'||kind==='heather'||kind==='grove'){
    stalk(b,snap(u+d,x0),.43+r()*(kind==='reedBed'?1.13:.46),.08+r()*.027,r()*TAU,r,P.leaf,kind==='reedBed'?'reed':P.plant,low);
    if(j%4===0)sh.push([u+d,x0,.61,.52,.18]);
    if(j%3!==0)continue;
   }
   const w=(.35+.99*r()**1.13)*P.size,d0=w*(.78+.57*r()),h=w*(kind==='basalt'?1.39:kind==='ledge'?1.13:.57)*(.66+.55*r());
   chippedStone(b,rockFoot(snap,u+d,x0,w,d0,.24),w,h,d0,P.stone,r,kind,low);
   sh.push([u+d,x0,w*1.28,d0*1.33,.27]);
  }
  yield;
 }
 if(b.finish())contactShadows(T,group,snap,sh,low);
}
