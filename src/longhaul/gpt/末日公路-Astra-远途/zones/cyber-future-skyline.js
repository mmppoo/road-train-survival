// Transit backbone under, rather than over, the rain district's identity.
// A station's public stairs, exoskeleton and tower envelopes share the
// same dimensional model. None of its urban level spans the road.
const steel=0x658a94, old=0x394d59, bone=0x9bb3b7, glass=0x37606c;
const blue=0x85d1da, warm=0xe9b98b, dark=0x213741;
const stations=[
 [158,-1,.79],[7328,1,.88],[18342,1,.75],[29427,-1,.99],[41718,1,1.02],
 [52861,-1,1.13],[64269,1,.83],[75623,-1,.97],[87503,1,.85],[96306,1,.87],[103686,-1,.94]
];
const {PI,sin,cos,abs}=Math;
function shellKit(ctx){
 const {THREE:T,group,atlasShade}=ctx;
 const polys=new Map();
 function face(kind,a,b,c,d,uv0=[0,0,1,1],flip=false){
  const bag=polys.get(kind)||{v:[],uv:[]},q=[a,b,c,d],
  [l,h,r,t]=uv0,st=[[l,h],[r,h],[r,t],[l,t]];
  for(const i of flip?[0,2,1,0,3,2]:[0,1,2,0,2,3]){
   const p=q[i];bag.v.push(p.x,p.y,p.z);bag.uv.push(...st[i]);
  }
  polys.set(kind,bag);
 }
 function finish(){
  for(const [kind,o] of polys){
   const reflective=kind==='switch glass';
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(o.v,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));g.setIndex(Array.from({length:o.v.length/3},(_,i)=>i));g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.MeshPhongMaterial({color:reflective?0x4a717c:0x718791,
    side:T.DoubleSide,shininess:reflective?87:30,specular:reflective?0x78939a:0x4b626c});
   m.onBeforeCompile=q=>{
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 deckBays; varying vec3 lookAngle;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ndeckBays=uv;lookAngle=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
     varying vec2 deckBays; varying vec3 lookAngle;
     float deckRand(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1097,.1013));q+=dot(q,q.yzx+28.13);return fract((q.x+q.y)*q.z);}
    `).replace('#include <color_fragment>',`#include <color_fragment>
     vec2 bay=deckBays,st=fract(bay),pix=fwidth(bay);
     vec2 border=min(st,1.-st);
     float seat=smoothstep(.042,.111+pix.x*.3,border.x)*smoothstep(.06,.155+pix.y*.3,border.y);
     float row=deckRand(vec2(3.13,floor(bay.y))),room=deckRand(floor(bay));
     vec3 dir=normalize(lookAngle),normalW=normalize(cross(dFdx(lookAngle),dFdy(lookAngle)));
     float shine=pow(1.-abs(dot(dir,normalW)),2.);
     float paneW=pow(max(0.,.21+dir.y),2.);
     diffuseColor.rgb*=.66+.31*seat+.17*room;
     diffuseColor.rgb+=vec3(.069,.122,.153)*(shine*.67+paneW*.42)*seat;
     `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     ${reflective?`float activity=smoothstep(.71,.95,room)*smoothstep(.25,.65,row);\n    float louver=(.48+.52*exp(-abs(st.y+.22*dir.y-.74)*8.));\n    totalEmissiveRadiance+=(vec3(.142,.29,.33)*louver+vec3(.274,.167,.096)*activity)*seat*(.42+activity);\n    totalEmissiveRadiance+=vec3(.064,.111,.127)*shine*seat;`:''}
    `);
   };
   m.customProgramCacheKey=()=>reflective?'astra future deep pane':'astra future oxidized panel';
   atlasShade?.(m,.64);const mesh=new T.Mesh(g,m);mesh.name='cyberpunk / '+kind;group.add(mesh);
  }
 }
 return {face,finish};
}
function pose(ctx,ground,u,side,x){
 const {road,THREE:T}=ctx,A=road(u);
 const p=(dx=0,y=0,z=0)=>new T.Vector3(A.x+side*(x+dx),A.y+y,A.z+z);
 const foot=(dx,z)=>ground.snap(u-z,p(dx,0,z).x-road(u-z).x).y-A.y-.72;
 return {p,foot};
}
function loft(ctx,b,S,p,foot,H,W,D,variant){
 const {bar,pipe,unit}=b,n=ctx.low?12:20,flanks=variant===2?7:8;
 const hue=variant===1?warm:blue,base=Math.min(...[-13,0,13].map(z=>foot(0,z)));
 const nodes=[
  [8,0,1,1,.04],[.24*H,-.10*W,.96,1.02,.08],[.47*H,-.21*W,.86,.86,.15],
  [.68*H,-.20*W,.73,.76,.31],[.83*H,-.04*W,.64,.67,.38],[.98*H,.21*W,.43,.54,.47]
 ];
 if(variant===1){nodes[1][1]=.14*W;nodes[2][1]=.28*W;nodes[4][1]=.24*W;nodes[5][1]=-.09*W;}
 const point=(i,j,k=1,up=0)=>{
   const [y,x,w,d,turn]=nodes[i],a=j*2*PI/n+turn; 
   return p(x+W*k*w*cos(a),y+up,D*k*d*sin(a));
 };
 const stemWidth=W*1.44;
 unit(p(0,(base+6.6)*.5),stemWidth,6.6-base,D*1.5,old,'wetconcrete');
 for(let j=0;j<n;j++){
  for(let i=1;i<nodes.length;i++){
   const v=nodes[i][0]/3.34,v0=nodes[i-1][0]/3.34;
   const a=point(i-1,j),q=point(i-1,j+1),c=point(i,j+1),d=point(i,j);
   S.face('switch glass',a,q,c,d,[j*1.22,v0,(j+1)*1.22,v]);
   if(j%2===0){bar(a,d,.155,steel,'clad',.242);}
   if(j%5===1){
    bar(point(i-1,j,1.12),point(i,j,1.12),.54,steel,'folded',.845);
    if(i%2===0)bar(point(i-1,j,1.153),point(i,j,1.153,.2),.090,hue,'lens');
   }
  }
  for(let i=0;i<nodes.length;i++){
    bar(point(i,j,1.033,-.21),point(i,j+1,1.032,-.21),i%3===0?.45:.182,bone,'folded',.49);
    if(i>=2&&i%2===0&&j%3!==1)bar(point(i,j,1.054,-.24),point(i,j+1,1.054,-.24),.084,hue,'lens');
  }
 }
 // Tapered full-height exterior maintenance fins bend with the envelope.
 // A branching crown is motor plant and escape stair, not a neon tube.
 for(let j=0;j<flanks;j++){
   const a=j*n/flanks,offset=.18*Math.sin(a);
   for(let i=1;i<nodes.length;i++){
      const lo=point(i-1,a,1.17),hi=point(i,a+.26,1.18);
      bar(lo,hi,(i===nodes.length-1?.35:.68)*W*.069,steel,'folded',W*.075);
      if(i<4&&j%2===0)bar(lo,point(i,a+2.0,1.076),.35,bone,'folded',.54);
      if(i===3&&j%3!==1)bar(hi,point(i,a+2.3,1.08),.33,old,'clad');
      if(i===5&&j%2===0)bar(hi,p((W*.22)+W*.37*cos(a+offset),H+2.74+i%3,1.41*D*sin(a)*.56),.40,steel,'clad');
   }
 }
 const crown=variant===1?-.13*W:.23*W;
 unit(p(crown,H+1.11),W*.66,2.61,D*.70,old,'folded');
 unit(p(crown,H+2.68),W*.51,.94,D*.54,steel,'folded');
 for(const side of [-1,1]){
   const x=crown+side*W*.245,y=H+6.8+side*1.93;
   unit(p(x,H+2.91),W*.126,.87,D*.59,steel,'folded');
   bar(p(x,H+2.96),p(x+side*.79,y,side*.6),.23,bone,'folded');
   unit(p(x+side*.79,y,side*.6),.55,.73,.55,warm,'lens');
 }
}
function highSpine(ctx,b,haze,S,ground,u,x,scale){
 const {bar,unit}=b,{p,foot}=pose(ctx,ground,u,1,x);
 const a=scale,far=[-16,-7,4,15,23],H=23.7*a;
 const point=(side,path,z)=>p(side*(path===0?8.92:path===1?10.11:path===2?6.79:3.28)*a,
   (path===0?8.9:path===1?17.13:path===2?H:26.7)*a,z*a);
 // Lift hall: two open sides, four raked legs, laminated panels along
 // the outer rim, the inner web intentionally leaves a clean void.
 for(const side of [-1,1]){
   for(const z of [-14.7,14.7]){
    const q=point(side,0,z),r=point(side,1,z);
    const groundY=foot(side*8.92*a,z*a);
    unit(p(side*8.92*a,(groundY+8.99*a)*.5,z*a),2.36*a,8.99*a-groundY,2.34*a,old,'wetconcrete');
    bar(q,r,.84*a,bone,'folded',1.16*a);
    bar(r,point(side,2,z),.69*a,steel,'folded',.79*a);
    bar(point(side,2,z),point(side,3,z),.46*a,bone,'folded',.69*a);
   }
   for(let j=1;j<far.length;j++){
    const z=far[j],y=far[j-1],A=point(side,2,z),B=point(side,2,y);
    const C=point(side,3,y),D=point(side,3,z);
    S.face('perforated canopy',A,B,C,D,[j,0,j+1,2],side===-1);
    bar(A,B,.177*a,steel,'folded');bar(C,D,.121*a,bone,'folded');
    bar(A,C,.263*a,old,'clad');bar(B,D,.142*a,bone,'folded');
    bar(A.clone().addScaledVector(C.clone().sub(A),.31),B.clone().addScaledVector(D.clone().sub(B),.31),.071*a,blue,'lens');
   }
 }
 for(const y of [-10,11]){
  const A=point(-1,3,y),B=point(1,3,y);
  bar(A,B,.25*a,steel,'folded',.33*a);
  bar(A,point(1,2,y),.19*a,bone,'clad');
 }
}
export function* futureArchitecture(ctx,ground,b,haze){
 const {start,length}=ctx,inside=s=>s>=start&&s<start+length;
 const S=shellKit(ctx);
 for(const [at,side,a] of stations){
   const hero=at===52861; 
   const hulls=hero?[
     [52982,1,46,89,15.5,12.4,0],
     [53011,1,67,109,16.2,11.8,1],
     [52965,-1,41,67,13.4,11.4,2],
     [53070,-1,58,101,12.4,9.9,1],
   ]:[
     [at+115,side,42,69,13.9,12.8,0],[at+131,side,62,88,14.8,12.4,1],
     [at+139,-side,55,64,12.6,13.2,2]
   ];
   for(const [s,s2,x,h,w,d,k] of hulls){
      if(!inside(s))continue;
      const {p,foot}=pose(ctx,ground,s-start,s2,x);
      loft(ctx,b,S,p,foot,h*a,w*a,d*a,k);yield;
   }
   if(hero&&inside(52798)){highSpine(ctx,b,haze,S,ground,52798-start,0,1.10);yield;}
   // A recessed link gallery ties the split blades together without
   // putting another low beam in front of the road.
   const mark=hero?52997:at+123;
   if(inside(mark)){
     const {p}=pose(ctx,ground,mark-start,hero?1:side,52);
     const L=28.6*a,y=(hero?61:43)*a;
     for(const z of [-3.3,3.3]){
       const P=(x,h,zz=0)=>p(x*a,y+h*a,z*a+zz);
       for(let j=-3;j<3;j++){
         const l=j*L/6,r=(j+1)*L/6,yl=.19*l,yr=.19*r;
         S.face('switch glass',P(l,yl),P(r,yr),P(r,yr+3.17),P(l,yl+3.17),[j,15,j+1,16],z<0);
         b.bar(P(l,yl-.14),P(r,yr-.14),.25*a,steel,'folded');
         b.bar(P(l,yl+3.27),P(r,yr+3.27),.18*a,bone,'folded');
         b.bar(P(l,yl),P(r,yr+3.17),.126*a,bone,'folded');
       }
       b.unit(P(0,.025),L+.6,.233,6.54*a,old,'folded',[0,0,.176]);
     }
     yield;
   }
 }
 S.finish();
}

