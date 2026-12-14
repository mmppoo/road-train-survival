import {terrainContact,rockFoot} from './terrain-contact.js';
import {hash,random,smooth} from '../world-route.js';
import {shadowGLSL} from '../scene-shadow.js';
import {surfaces} from '../spatial-formation.js';

const {sin,cos,PI,ceil,hypot}=Math,TAU=PI*2;
const P={
 night:{b:[0x62617c,0x74758c,0xa8aec1],leaf:[0x4a5b55,0x63806c,0x9aac86],fl:[0xc4936a,0x92a985],plants:'heath',a:.76},
 snow:{b:[0x819097,0xb6c8d5,0xf0f1ed],leaf:[0x607c79,0x708b88,0xbdcdce],fl:[0xefcdaa,0xd1d2b8],plants:'heath',a:.77},
 rain:{b:[0x495a65,0x617682,0x859395],leaf:[0x425d59,0x697f66,0x9ea47d],fl:[0xa9a783,0xbec5a0],plants:'reed',a:.68},
 wasteland:{b:[0x765047,0xaa7357,0xcf9e74],leaf:[0x83835d,0x9e9562,0xbbb184],fl:[0xceae6d,0xdec598],plants:'sedge',a:1.13},
 city:{b:[0x706965,0x8a8576,0xb5a48c],leaf:[0x4c6454,0x6f8057,0x9b9f70],fl:[0xa69677,0xcbba88],plants:'reed',a:.60},
 mines:{b:[0x5c5752,0x8a7865,0xb5a88d],leaf:[0x697550,0x87915c,0xa09e69],fl:[0xc6bc92,0xb1a57b],plants:'heath',a:1.10},
 volcanic:{b:[0x50465a,0x6e697c,0x9c8892],leaf:[0x685d5c,0x8a7571,0x9e8a7c],fl:[0xa58c83,0xb19b92],plants:'sedge',a:1.20},
 salt:{b:[0x8b8980,0xc5b7a7,0xe8dbcc],leaf:[0xa59883,0xbdb198,0xe2d8bb],fl:[0xdcc3aa,0xe7dfd2],plants:'salt',a:.72},
 wetland:{b:[0x566764,0x78857a,0xa2a790],leaf:[0x3c5752,0x668062,0xa5ac6e],fl:[0x9f865f,0xbfb080],plants:'reed',a:.62},
 forest:{b:[0x555747,0x79806b,0x989b75],leaf:[0x345441,0x597855,0x9ba361],fl:[0xd5c895,0xa79e79],plants:'fern',a:.95},
 upland:{b:[0x666e61,0x869277,0xb4a784],leaf:[0x4a7052,0x7b965b,0xb1b978],fl:[0xd3b6c8,0xf0d887],plants:'heath',a:.92},
 cyberpunk:{b:[0x47585f,0x62747b,0x899998],leaf:[0x48615b,0x6f7f70,0x94a092],fl:[0x9fa99f,0xd4b592],plants:'sedge',a:.61},
 alien:{b:[0x78687c,0xae8ca5,0xe1b9c4],leaf:[0x6d7488,0xa0a0b5,0xc8bbc7],fl:[0xb7a7b2,0xdebdbb],plants:'salt',a:1.16},
 otherworld:{b:[0x666b57,0x8a9073,0xb5ac85],leaf:[0x3f7151,0x6d945a,0xb4be74],fl:[0xe6b1c1,0xf1d591,0xf2e5af],plants:'fern',a:1.05}
};
const n2=`
float h(vec2 xy){vec3 q=fract(vec3(xy.xyx)*vec3(.1031,.109,.117));q+=dot(q,q.yzx+31.3);return fract((q.x+q.y)*q.z);}
float gn(vec2 q){vec2 a=floor(q),o=fract(q);o=o*o*(3.-2.*o);return mix(mix(h(a),h(a+vec2(1.,0.)),o.x),mix(h(a+vec2(0.,1.)),h(a+vec2(1.,1.)),o.x),o.y);}
`;
export function spatialSurface(T,look){
 return new T.ShaderMaterial({
  name:'Layered rock cut and leaf relief',vertexColors:true,side:T.DoubleSide,
  uniforms:look.uniforms,
  vertexShader:`varying vec3 wp,vTone,q;varying float stage;attribute float layerKind;
  void main(){wp=(modelMatrix*vec4(position,1.)).xyz;q=position;vTone=color;stage=layerKind;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`
  ${shadowGLSL}
  ${n2}
  varying vec3 wp,vTone,q;varying float stage;
  uniform vec3 haze,lightDir;uniform float camFog;
  void main(){
   vec3 normal=normalize(cross(dFdx(wp),dFdy(wp)));
   if((stage<1.5&&normal.y<-.29)||(stage>1.5&&!gl_FrontFacing))normal=-normal;
   float dist=distance(wp,cameraPosition), facing=smoothstep(-.36,.81,dot(normal,lightDir));
   float data=1.-smoothstep(.036,.42,length(fwidth(q)));
   vec2 uv=vec2(.78*q.x+.39*q.z,q.y+.13*q.z-.096*q.x);
   float cell=.58*gn(uv*.831)+.27*gn(uv*2.81)+.15*gn(uv*8.1);
   float shade=rideSun(wp,normal,lightDir);
   vec3 grade=mix(vec3(.50,.58,.71),vec3(1.16,1.09,.91),facing*.82+.11);
   vec3 c=vTone*grade*(.879+.21*cell);
   if(stage<1.5){
    float slices=abs(sin(uv.y*8.55+uv.x*.317+cell*6.7));
    float line=1.-smoothstep(.073,.38,slices);
    float fiss=1.-smoothstep(.041,.217,abs(sin(9.96*uv.x+uv.y*.51+5.75*gn(uv*.39))));
    c*=.84+.225*cell-.227*line-.122*fiss*data;
    c+=vec3(.491,.366,.253)*gn(uv*53.5)*.16*data*facing;
   }else if(stage<2.5){
    float lines=gn(vec2(uv.x*10.3+uv.y*.21,uv.y*49.2));
    c*=.762+.31*cell+.198*data*lines;
    c+=vTone*.13*pow(1.-abs(dot(normal,normalize(cameraPosition-wp))),2.)*facing;
   }else{
    c=mix(c,c*1.18+.036,gn(uv*14.)*.68);
   }
   c*=mix(vec3(.65,.72,.83),vec3(1.),shade);
   float f=1.-exp(-pow(dist*camFog,1.61));
   gl_FragColor=vec4(mix(c,haze,smoothstep(.02,1.,f)),1.);
  }`
 });
}
const ink=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
const choose=(r,a)=>a[Math.floor(r()*a.length)];
function mound(b,p,r,w,h,z,A,low,k=0){
 const n=low?6:9, layers=low?4:6,phase=r()*TAU,a=[];
 const rx=(r()-.5)*.66*w,rz=(r()-.5)*.76*z;
 const irregular=Array.from({length:n},()=>.74+.31*r());
 for(let i=0;i<=layers;i++){
  const v=i/layers,profile=i===layers?.14:(.94-.55*v+.16*sin(7.3*v+k));
  a.push(Array.from({length:n},(_,j)=>{
   const t=phase+j*TAU/n+.065*sin(v*12+k),scale=profile*irregular[j]*(.93+.14*r());
   const y=h*(v-.14+.107*sin(j*2.54+phase)*sin(PI*v)+.087*(r()-.47));
   return [p.x+cos(t)*scale*w+rx*v,p.y+y,p.z+sin(t)*scale*z+rz*v];
  }));
 }
 for(let i=0;i<layers;i++){
  for(let j=0;j<n;j++){
   const c=(i%3===1&&j%4!==2)?A[0]:i===layers-1?A[2]:A[(j+i+Math.floor(r()*4))%3],t=(j+1)%n;
   b.quad(a[i][j],a[i][t],a[i+1][t],a[i+1][j],c,.74+.22*r()+.06*i/layers,1);
  }
 }
 for(let j=1;j<n-1;j++)b.tri(a[layers][0],a[layers][j],a[layers][j+1],A[2],.96,1);
}
function brush(b,origin,r,w,bias,P,low){
 const type=P.plants, n=low?3:7, speed=.22+.73*r();
 const tip=(p,az,len,g)=>[p[0]+cos(az)*len,p[1]+g,p[2]+sin(az)*len];
 for(let j=0;j<n;j++){
  const angle=bias+j*2.40+r()*.69, h=w*(.46+.57*r()), reach=h*(type==='fern'?.92:type==='reed'?.31:.58);
  const p=[origin.x+(r()-.5)*.19*w,origin.y,origin.z+(r()-.5)*.18*w];
  const mid=tip(p,angle,.41*reach,.69*h),top=tip(p,angle,reach,(.86+.14*r())*h);
  const width=h*(type==='reed'?.055:.079)*(.56+.66*r());
  const L=tip(p,angle+PI/2,width,0),R=tip(p,angle-PI/2,width,0),M=tip(mid,angle+PI/2,.58*width,0),N=tip(mid,angle-PI/2,.58*width,0);
  b.quad(L,R,N,M,P.leaf[j%3],.80+.16*r(),2);
  b.tri(M,N,top,P.leaf[(j+1)%3],.86+.16*r(),2);
  if(type==='fern'){
   const K=low?4:7;
   for(let k=0;k<K;k++){
    const t=.31+k*.57/K, stem=tip(p,angle,reach*t*t,h*t*(1.34-.31*t));
    for(const dir of [-1,1]){
     const a=angle+dir*(1.11-.43*t),len=w*(.19+.19*r())*(1.-.49*t),q=tip(stem,a,len,.045*h);
     const m=tip(stem,a,len*.55,.033*h);
     b.quad(stem,tip(m,a+.88*dir,.14*len,.01*w),q,tip(m,a-.75*dir,.18*len,.01*w),
       P.leaf[(k+j+1)%3],.75+.27*r(),2);
    }
   }
  }else if(type==='reed'||type==='heath'){
   if(j%2===0){
    const i=type==='reed'?.16:.069, a=tip(top,angle,.022*w,w*i),b0=tip(top,angle+PI/2,.023*w,0),d=tip(top,angle-PI/2,.028*w,0);
    b.quad(b0,d,tip(a,angle-PI/2,.023*w,0),tip(a,angle+PI/2,.014*w,0),choose(r,P.fl),.91+.07*r(),3);
   }else if(type==='heath'){
    for(let k=0;k<3;k++){
     const f=tip(mid,angle+speed*2.5+2.34*k,.25*h,.106*h);
     b.tri(tip(mid,angle-.47,.054*h,-.061*h),tip(mid,angle+.47,.061*h,-.026*h),f,choose(r,P.leaf),.89,2);
    }
   }
  }
 }
}
function crystal(b,p,w,d,angle,r,A){
 const v=[],c=[];
 for(let j=0;j<6;j++){
  const a=angle+j*TAU/6,k=.84+.23*r();
  v.push([p.x+cos(a)*w*k,p.y-.08*d,p.z+sin(a)*w*k]);
  c.push([p.x+cos(a)*w*k+d*.24,p.y+d*(.77+.12*r()),p.z+sin(a)*w*k-d*.11]);
 }
 const top=[p.x+d*.34,p.y+d,p.z-.14*d];
 for(let j=0;j<6;j++){const t=(j+1)%6;b.quad(v[j],v[t],c[t],c[j],A[j%3],.76+r()*.17,1);b.tri(c[j],c[t],top,A[2],.89+.08*r(),3);}
}
function batch(T,g,material){
 const data=[],pigment=[],kinds=[],C=new Map();
 const value=x=>{if(!C.has(x))C.set(x,ink(x));return C.get(x)};
 const tri=(a,b,c,key,weight=1,code=0)=>{
  const col=value(key);
  for(const p of [a,b,c]){data.push(...p);pigment.push(col[0]*weight,col[1]*weight,col[2]*weight);kinds.push(code);}
 };
 return {tri,quad(a,b,c,d,q,w,k){tri(a,b,c,q,w,k);tri(a,c,d,q,w,k);},finish(){
  if(!data.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  geo.setAttribute('layerKind',new T.Float32BufferAttribute(kinds,1));
  geo.computeBoundingSphere();
  const m=new T.Mesh(geo,material);m.name='true layered near-field flora and strata';g.add(m);
 }};
}
// Mid-scale grouping is a deliberate visual layer. Each cluster uses verge,
// foot and break-out radii, not a random carpet; continuity does not depend
// on the camera or elapsed time. Dense landmark bends get a second group.
export function* spatialDetail(ctx,material){
 const {THREE:T,zone,length,seed,start,low,group,anchor,ground,widthAt,hero}=ctx;
 const S=surfaces[zone.id],Q=P[zone.id];
 if(!S||!Q)return;
 if((zone.id==='rain'||zone.id==='city'||zone.id==='cyberpunk')&&start>1200&&hero<.22)return;
 const rand=random(hash(seed^0x197ccf)),b=batch(T,group,material),{snap}=terrainContact(group,ground);
 const ready=(u,x,spread=0)=>{
  if(u<6||u>length-6||Math.abs(x)<widthAt(u)+.94+spread)return false;
  return !Number.isFinite(zone.waterLevel)||snap(u,x).y+anchor.y>zone.waterLevel+.22;
 };
 const fine=start<780||hero>.50, first=start===0;
 const intervals=first?[31,49,83,102,142,170,219,262,304,348]:
  Array.from({length:fine?(low?3:7):(low?2:4)},(_,i)=>34+i*length/(fine?(low?3:7):(low?2:4))+(rand()-.52)*27);
 for(const [k,station] of intervals.entries()){
  const flank=(first?((k+zone.index)%5<3?-1:1):(rand()>.53?1:-1));
  const u0=station+(rand()-.5)*9.2;
  const topography=(zone.id==='rain'||zone.id==='city'||zone.id==='cyberpunk')?4.8:0;
  const x0=flank*(widthAt(u0)+topography+2.15+rand()*2.71);
  const natural=Q.plants!=='salt' && (S[1]>.16||k%3===1);
  if(natural){
   const rows=low?5:13, dense=Q.plants==='fern'||Q.plants==='heath';
   for(let j=0;j<rows;j++){
    const u=u0+(rand()-.51)*(dense?9.8:6.8),x=x0+flank*(rand()-.39)*(1.93+.51*rand());
    const w=Q.a*(.29+rand()**.93*(dense?.95:.81));
    if(ready(u,x,w*.70))brush(b,snap(u,x,-.017),rand,w,rand()*TAU,Q,low);
   }
  }
  if(S[0]>.51&&(k%3!==1||!natural)){
   const n=low?3:6;
   for(let j=0;j<n;j++){
    const w=Q.a*(.26+1.5*rand()**1.78)*(j===1&&fine?1.76:1),d=w*(.70+.45*rand());
    const u=u0+(rand()-.52)*10.6,x=x0+flank*(1.26+(rand()-.33)*(3.2+w));
    if(!ready(u,x,w))continue;
    const foot=rockFoot(snap,u,x,w,d,.23);
    mound(b,foot,rand,w,w*(.49+.49*rand()),d,Q.b,low,k);
    if(Q.plants==='salt'&&(zone.id==='alien'||rand()<.46))for(let c=0;c<(low?2:4);c++){
     const v=u+(rand()-.52)*2.7*w,z=x+flank*(rand()-.24)*w*.99;
     if(ready(v,z,.45*w))crystal(b,snap(v,z,-.062),.17+.27*w*rand(),.29+w*.63*rand(),TAU*rand(),rand,Q.b);
    }
   }
  }
  // The second scale is a staggered, physically raised receiver above the
  // heel of the slope. It remains visually distinct after the foreground exits.
  if(fine&&k%3===2&&zone.id!=='city'&&zone.id!=='cyberpunk'){
   const x=x0+flank*(6.3+9.2*rand()),u=u0+2.8+(rand()-.34)*10.06;
   const w=Q.a*(1.39+2.87*rand()),d=w*(1.11+rand()*.52);
   if(ready(u,x,w+1))mound(b,rockFoot(snap,u,x,w,d,.29),rand,w,w*(.71+.38*rand()),d,Q.b,low,k);
  }
  yield;
 }
 b.finish();
}
