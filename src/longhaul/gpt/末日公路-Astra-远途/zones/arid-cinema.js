import {frame,ease,lerp,mixGround,profileRock} from './arid-models.js';
const TAU=Math.PI*2;
const stereo=(k)=>{const f=Math.sin(k*64.569+12.114)*46256.713;return f-Math.floor(f)};

// Fractured, hollow interchange decks. No low geometry crosses the road.
// Bearings, girder webs and exposed cavities remain visible while moving.
export function* splitInterchange(ctx,u){
 const {T,B,ground,road,low}=ctx,spot=road(u,0),f=frame(T,spot,.36,-.012);
 const shoe=0x776762,split=0x615652,ox=0x613e34,ochre=0xaf8660,under=0x38343a;
 const patch=[0xa19183,0x86786e,0x9b8b7f,0x82766d,0xbaa692];
 for(const e of [-1,1]){
  const left=e<0,far=left?79:65,z0=left?-2.22:1.48,deck0=left?11.8:9.11;
  const y=(x)=>deck0+(.014+.00027*(x-13))*(x-14);
  const edge=left?[10.5,9.36,10.03,7.78,8.58,7.13,9.77,12.91,10.27,10.55,12.7,12.12,13.04]:
   [16.92,14.31,13.18,15.72,10.63,12.37,10.11,11.63,11.39,15.69,15.02,16.72,17.53];
  const z=k=>z0-6.24+k*1.04;
  const broken=(x,k,h=0)=>f(e*x,y(x)+h+(.12*stereo(k+37*e)-.08),z(k));
  for(let j=0;j<edge.length-1;j++){
   const a=edge[j],c=edge[j+1],p=broken(a,j),q=broken(c,j+1);
   B.quad(p,q,broken(far,j+1),broken(far,j),patch[j%5],'concrete');
   B.quad(p,broken(a+1.13,j,-.38),broken(c+.68,j+1,-.47),q,patch[(j+2)%5],'concrete');
   if(j%3!==1) B.quad(broken(a+1.13,j,-.38),broken(a+1.33,j,-.81),broken(c+1.1,j+1,-.77),
    broken(c+.68,j+1,-.47),split,'concrete');
   // Rebar exposed only on the jagged break, angled away from road.
   if(!low||j%2===0)for(const k of [0.2,.7]){
    const b0=p.clone().lerp(q,k);b0.y-=.28+k*.18;
    const b1=b0.clone().add(new T.Vector3(-e*(.51+.66*stereo(j+e+k)),-.64-.18*k,.23-.5*k));
    const b2=b1.clone().add(new T.Vector3(e*.36,-.36,.41*k)); B.beam(b0,b1,.041,ox,'oxide',5);B.beam(b1,b2,.037,ox,'oxide',5);
   }
  }
  yield;
  for(const [k,v] of [.9,2.7,5.1,7.49,9.64,11.06].entries()){
   const d=z(v),front=(left?13.0:18.7)+2.34*stereo(k+10*e);
   const cf=frame(T,f(0,0,d),.36,-.012),b=(x,h,z,w,l,t,c)=>B.box(cf,e*x,h,z,w,l,t,c,'concrete');
   const span=far-front,h=y((far+front)*.5)-.84;
   b((front+far)*.5,h-.22,0,span,.40,.82,under);
   b((front+far)*.5,h+.61,0,span,.26,.77,shoe);
   const webNear=f(e*front,y(front)-1.77,d),webFar=f(e*far,y(far)-1.77,d);
   B.quad(webNear,webFar,f(e*far,y(far)-.57,d),f(e*front,y(front)-.57,d),split,'concrete');
   for(let t=0;t<8;t++){
    const x=front+(t+.5)*(far-front)/8;
    b(x,y(x)-1.08,.12,.22,1.22,.30,patch[(t+k)%5]);
   }
  }
  // Multiple setback piers use tapered stems, webs with actual holes and end bearings.
  for(const [k,x] of (left?[22,43,65]:[25,49]).entries()){
   const sh=f(e*x,y(x)-1.30,z0),footHeight=ground(u-(sh.z-spot.z),sh.x-road(u-(sh.z-spot.z)).x).y;
   const r=footHeight-spot.y-1.12,upper=y(x)-1.89;
   if(upper<r+.3)continue;
   for(const d of [-4.09,4.09]){
    const zz=z0+d,root=f(e*x,r,zz),top=f(e*x,upper,zz);
    B.beam(root,top,1.38,shoe,'concrete',6,true,.91);
    B.box(f,e*x,r+.8,zz,4.12,2.6,3.52,split,'concrete');
    B.box(f,e*x,upper-.27,zz,3.34,.97,3.1,patch[k+1],'concrete');
    B.box(f,e*x,upper+.41,zz,1.64,.53,1.86,under,'oxide');
    const mid=r+(upper-r)*.59;
    B.beam(f(e*x,.6*mid+.4*r,zz),f(e*x,mid,zz*.44+z0*.56),.35,shoe,'concrete',4);
    // Sloughed concrete exposes vertical rusted rebar only on one dry side.
    for(let m=0;m<4;m++)B.beam(f(e*x-1.15+m*.29,mid-.43,zz+.982),f(e*x-1.18+m*.3,mid+1.17,zz+.944),.022,ox,'oxide',4);
   }
   B.box(f,e*x,upper+.86,z0,3.52,.78,11.47,shoe,'concrete');
  }
  for(const d of [z(1),z(11)]){
   for(let k=0;k<14;k++){
    const x=16.8+3.5*k;if(k%7<2||x>far-1)continue;
    B.beam(f(e*x,y(x),d),f(e*(x+.071),y(x)+.98,d+.14),.072,ox,'oxide',5);
    if(k!==6&&k!==8)B.beam(f(e*x,y(x)+.89,d),f(e*(x+3.49),y(x+3.49)+.89,d+.05),.067,shoe,'oxide',5);
   }
  }
  for(let k=0;k<(low?7:14);k++){
   const rr=stereo(k+53.7*e),ss=stereo(k-3.1*e),pu=u+ss*38-14,x=e*(10.+rr*24.);
   const a=ground(pu,x,-.045),frag=frame(T,a,rr*TAU,.18-.5*ss);
   const rim=[[-.77,-.53],[-.36,-.88],[.43,-.76],[.91,-.29],[.72,.54],[.16,.81],[-.68,.51]];
   const face=[],foot=[],h=.17+.72*rr,center=frag(.13,h*.68,.061);
   for(const [j,[x,z]] of rim.entries()){
    const sx=x*(.72+rr*.91),sz=z*(.63+ss*1.29);
    foot.push(frag(sx*1.1,-.23,sz*1.04));
    face.push(frag(.128+sx*(.66+rr*.17),h*(.73+.51*stereo(j+k))+.23*z,sz*.86-.13));
   }
   for(let j=0;j<rim.length;j++){
    const n=(j+1)%rim.length;
    B.quad(foot[n],foot[j],face[j],face[n],patch[(j+k)%5],'concrete');
    B.tri(face[n],face[j],center,patch[(k+2)%5],'concrete');
   }
   if(k%3===0)B.beam(frag(0,.48,.03),frag(.68,.69,.21),.041,ox,'oxide',5);
  }
  yield;
 }
 // Obsolete weighing hut, real open bays and angled roof sections; parked
 // away from both highway shoulder and the visible bridge pier cluster.
 const g=frame(T,ground(u-47.8,19.38,.02),-.62,.008),B0=(x,y,z,w,h,d,c,k='concrete')=>B.box(g,x,y,z,w,h,d,c,k);
 B0(0,-.56,0,13.21,1.26,9.06,shoe);
 B0(0,1.85,-3.3,11.4,4.31,.66,patch[1]);
 for(const a of [-5.47,5.47]){B0(a,1.36,.22,.57,3.36,6.73,patch[3]);B0(a,.61,3.1,2.18,1.78,.59,ochre);}
 for(const x of [-4.98,-1.18,4.9]){
  B.beam(g(x,-.54,3.17),g(x,4.23,3.17),.127,ox,'oxide',5);
  B.beam(g(x,3.17,3.17),g(x+1.66,4.21,3.17),.076,ox,'oxide',5);
 }
 for(let j=0;j<7;j++){
  if(j===2||j===4)continue;
  const x=-5.5+j*1.57,d=j===6?1.7:3.16;
  B.quad(g(x,4.26,-3.59),g(x+1.55,4.26,-3.59),g(x+1.55,3.99,d),g(x,3.99,d),patch[j%5],'sheet');
  B.beam(g(x,4.12,-3.56),g(x+.08,4.03,d),.041,ox,'oxide',5);
 }
 B0(1.7,1.16,-1.46,3.51,2.32,1.83,under,'sheet');
 yield;
}

// Broken cinder shields, not upright duplicated cones. Aggraded tephra has
// discontinuous translated bands while welded flow keeps a continuous dip.
// The broad inner face is smooth; cracks are actual inset rings.
const black=[0x58515f,0x443e4b,0x615865,0x524751,0x766978,0x4b454f,0x6c6170,0x393543,0x665d68];
export function* riftShield(ctx,o,dx,dy,dz,R,big=false){
 const {T,B,ground,road,low}=ctx;
 const count=big?(low?18:33):(low?15:26),jitter=[];
 const phase=R()*TAU;
 for(let j=0;j<count;j++)jitter.push(R()-.5); // unchanged release sequence
 const n=low?22:big?32:38,side=Math.sign(o.x-road(-o.z).x),rings=[];
 const strata=[[-.27,1.24],[.014,1.08],[.092,1.03],[.17,.97],[.222,.939],[.263,.89],[.28,.843],[.359,.78],[.414,.748],[.431,.682],[.474,.699],[.544,.641],
  [.595,.605],[.604,.544],[.668,.554],[.734,.528],[.774,.451],[.843,.416],[.879,.393],[.902,.339],[.95,.312],[.975,.224],[1.,.182]];
 const anchor=(x,y,z)=>new T.Vector3(x,y,z);
 for(const [m,[h,r]] of strata.entries()){
  const row=[];
  for(let j=0;j<n;j++){
   const a=TAU*j/n,ss=Math.sin(a),cs=Math.cos(a),main=Math.sin(a*1.97+phase);
   const eroded=Math.max(0,Math.cos(a*4+phase+.61*h))**7;
   const fold=.103*main+.159*Math.cos(a*3-phase)+.057*Math.sin(a*8.1+phase-.66*h);
   const crack=.112+(.229+.17*stereo(phase+j))*eroded;
   const shift=(.074+.08*Math.cos(phase))*dy*h;
   const radius=r*(1+fold-crack*.66+Math.sin(17.6*a-h*7.)*.024+jitter[j%count]*.056);
   const off=(.103*cs-.038*ss+.047*Math.cos(3*a+phase))*h-.029*Math.sin(7.28*a+h*.58)*r;
   let x=o.x+dx*radius*cs+side*shift,z=o.z+dz*radius*ss+shift*(.81-.23*side),y=o.y+dy*(h+off);
   const u=-z,roadX=road(u).x;x=roadX+side*(13.8+4.*Math.log1p(Math.exp(((x-roadX)*side-13.8)/4.)));
   if(m<2)y=Math.min(y,ground(u,x-roadX).y+(m===0?-.71:.29));
   row.push(anchor(x,y,z));
  }
  rings.push(row);
  if(m%5===4)yield;
 }
 const normal=rings.map((row,k)=>row.map((v,j)=>rings[Math.min(rings.length-1,k+1)][j].clone().sub(rings[Math.max(0,k-1)][j])
  .cross(row[(j+1)%n].clone().sub(row[(j+n-1)%n])).normalize()));
 for(let k=1;k<rings.length;k++){
  const hard=k===5||k===9||k===13||k===18||k===21;
  if(k%4===0)yield;
  const now=rings[k],before=rings[k-1],nb=normal[k-1],na=normal[k];
  for(let j=0;j<n;j++){
   const jj=(j+1)%n,domain=.5+.5*Math.sin(TAU*j/n*5.0 + phase+.77*k);
   const iron=mixGround(black[Math.floor(phase)%black.length],0x514955,.68);
   const slate=mixGround(iron,0x786b76,.095+.30*domain+.135*(.5+.5*Math.sin(.43*k-phase)));
   const c=mixGround(slate,hard?0x716070:0x4f4a55,hard?.32:.13+domain*.12);
   B.quad(before[jj],before[j],now[j],now[jj],c,'basalt',hard?null:[nb[jj],nb[j],na[j],na[jj]]);
  }
 }
 const top=rings.at(-1),pit=o.clone().add(new T.Vector3(side*.092*dy,.814*dy,.081*dy));
 for(let j=0;j<n;j++)B.tri(top[(j+1)%n],top[j],pit,black[2],'basalt');
}

// Directional sky, independent of screen position and rider. Deferred behind
// real geometry via far-depth clipping; adjoining zones feather over the old
// dome instead of leaving a black horizon at a waypoint.
export function aridSky({THREE:T,scene,low,zone},volcanic){
 const inherited=scene.children.find(o=>o.name==='continuous-zone-skydome')?.material?.uniforms;
 const fallback=k=>({value:new T.Color(k).convertLinearToSRGB()});
 const g=new T.PlaneGeometry(2,2),U={arrivalSky:inherited?.sky??fallback(zone.palette.sky),
  arrivalRim:inherited?.horizon??fallback(zone.palette.horizon),arrivalMist:inherited?.haze??fallback(zone.palette.fog),rotation:{value:new T.Matrix3()},eye:{value:new T.Vector3()},t:{value:0},
  weight:{value:0},mode:{value:+volcanic},lite:{value:+low},sunAxis:{value:new T.Vector3(...(volcanic?[.42,.22,-.88]:[.24,.133,-.962])).normalize()}};
 const m=new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:true,transparent:false,toneMapped:false,
 vertexShader:`uniform mat3 rotation;varying vec3 v;
  void main(){v=rotation*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    gl_Position=vec4(position.xy,.999999,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 eye,sunAxis,arrivalSky,arrivalRim,arrivalMist;uniform float t,weight,mode,lite;
 float h(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.0973,.1099));q+=dot(q,q.yzx+29.71);return fract((q.x+q.y)*q.z);
 }
 float n(vec2 q){
  vec2 u=fract(q),i=floor(q);u=u*u*(3.-2.*u);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);
 }
 float fb(vec2 p){
  float v=.51*n(p)+.27*n(mat2(1.66,1.41,-1.41,1.66)*p)+.143*n(p*4.19+6.82);
  if(lite<.5)v+=.064*n(p*9.83-9.19)+.028*n(p*18.9);
  else v+=.064*n(p*7.93);
  return v;
 }
 void main(){
  vec3 d=normalize(v);float y=d.y,light=max(dot(d,sunAxis),0.);
  vec3 land=mix(vec3(.87,.534,.329),vec3(.509,.391,.469),mode);
  vec3 zenith=mix(vec3(.256,.267,.370),vec3(.157,.190,.279),mode);
  vec3 edge=mix(vec3(.994,.691,.422),vec3(.738,.512,.544),mode);
  float bloom=exp(-abs(y-.037)*(9.+4.*mode));
  vec3 c=mix(land,zenith,smoothstep(-.025,.51+.17*mode,y));
  c+=edge*bloom*(.19+.19*pow(light,8.4));
  c=mix(c,vec3(.233,.244,.326),mode*smoothstep(.44,.88,y)*.27);
  float yy=max(.036,y+(.095-.033*mode));
  vec2 broad=(eye.xz+(1080.+520.*mode)*d.xz/yy)*.00081;
  vec2 fine=(eye.xz+(2650.+830.*mode)*d.xz/(yy+.07))*.00063;
  broad+=vec2(t*(.00033-.00061*mode),t*.00011);
  fine+=vec2(t*(-.00018+.00041*mode),t*.00017);
  vec2 warp=vec2(n(broad*.67+.9),n(broad*.57-11.4));
  fine+=vec2(n(fine*.412+6.7)-.5,n(fine*.41-1.2)-.5)*.924*mode;
  float large=fb(broad*mix(vec2(.73,.412),vec2(.613,.667),mode)+warp*.76);
  float high=fb(fine*vec2(.532,1.07)+large*.68);
  float rim=fb(broad*mix(vec2(.73,.412),vec2(.613,.667),mode)+warp*.76+vec2(-sunAxis.x,.5)*.14);
  float field=smoothstep(.39-.043*mode,.684-.081*mode,large);
  float basis=smoothstep(.022,.195,y)*(1.-.21*smoothstep(.65,1.,y));
  float small=smoothstep(.42,.75,high)*smoothstep(.047,.47,y);
  float lit=clamp((large-rim)*9.+.31*pow(light,11.)+.13,0.,1.);
  vec3 shade=mix(vec3(.34,.288,.337),vec3(.206,.218,.316),mode);
  vec3 halo=mix(vec3(.849,.545,.376),vec3(.557,.472,.559),mode);
  c=mix(c,mix(shade,halo,lit),field*basis*(.66+.213*mode));
  c=mix(c,mix(shade,halo,.39+.36*pow(light,5.)),small*(.31-.11*mode));
  float wave=fb(vec2(d.x/(yy+.18)*2.,y*43.)+vec2(t*.004,eye.z*.00091));
  float gust=exp(-abs(y-.047)*19.)*smoothstep(.34,.72,wave);
  c=mix(c,mix(vec3(.759,.468,.326),vec3(.518,.422,.513),mode),gust*(.43-.16*mode));
  float sl=1.-light,disc=1.-smoothstep(.00024,.00048,sl);
  float gap=exp(-sl*(21.+9.*mode)),ray=exp(-sl*207.);
  c+=(gap*.072+ray*.115)*edge;
  c=mix(c,mix(vec3(1.,.831,.528),vec3(.881,.789,.751),mode),disc*(.72-field*basis*.47));
  // Overrides hide the common sky. Blend colours against the live
  // adjoining-zone palette, never against a transparent black canvas.
  vec3 approach=mix(arrivalRim,arrivalSky,smoothstep(-.04,.51,y));
  approach=mix(arrivalMist,approach,smoothstep(-.051,.095,y));
  gl_FragColor=vec4(mix(approach,clamp(c,0.,1.),weight),1.);
 }`});
 const sky=new T.Mesh(g,m);sky.name=volcanic?'Cinder sky / iron clouds':'Red Gate sky / ochre dust';sky.frustumCulled=false;sky.renderOrder=-96;scene.add(sky);
 return {update({camera,origin,time,weight=1}){
  U.rotation.value.setFromMatrix4(camera.matrixWorld);
  U.eye.value.copy(camera.position).add(origin);
  U.t.value=time-(zone?.t0??0)/21;
  U.weight.value=ease(.025,.68,weight);
 }};
}

// Porous dust/condensate wind slabs, riveted to real ground and section metres.
// Each slice is depth tested against the rocks instead of pasted over the rider.
export function* windReach(ctx,kind){
 const {T,group,ground,low,start,length}=ctx;
 const red=kind===0;
 const periods=red?[[3760,5150,.40],[24080,25880,.50],[47410,48870,.40],[77840,79610,.58],[90650,91770,.45],[103430,105434,.98]]:
  [[11980,12680,.37],[32000,33030,.52],[43200,44540,.29],[57602,59332,.86],[74810,76040,.47],[104020,105672,.39]];
 const window=periods.find(([a,b])=>start+length>=a&&start<=b);if(!window)return;
 const [a,b,intensity]=window;
 const vertices=[],uv=[],seed=[],indices=[];
 const e=red?.48:-.36,n=low?3:5;
 for(let i=0;i<n;i++){
  const cu=length*(.10+.79*i/(n-1)),s=start+cu;if(s<a||s>b)continue;
  if(i===3)yield;
  const side=(i%3===0?-1:1),x0=side*(8.+19.*stereo(s*.041)),spread=(red?56:49)+36*stereo(s*.03);
  const rows=3,cols=8,ib=vertices.length/3;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const q=k/cols,y=j/rows,d=(q-.5)*spread,depth=(q-.5)*18+2.33*Math.sin(q*11.7);
   const u=cu+e*d+depth+3.23*y,x=x0+d,level=y*(red?4.48:2.12)*(1.+.38*Math.sin(i+.25))+ .11;
   const p=ground(u,x,level);
   vertices.push(p.x,p.y,p.z);uv.push(q,y);seed.push((s*.00128)%221.);
   if(j&&k){const g=ib+j*(cols+1)+k;indices.push(g-1,g,g-cols-1,g-1,g-cols-1,g-cols-2);}
  }
 }
 if(!indices.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('sliceSeed',new T.Float32BufferAttribute(seed,1));g.setIndex(indices);
 const m=new T.ShaderMaterial({uniforms:{phase:weatherClock,mode:{value:kind},intensity:{value:intensity}},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute float sliceSeed;uniform float phase,mode;varying vec2 f;varying float cell,range;
  void main(){
    f=uv;cell=sliceSeed;vec3 p=position;
    float tide=sin(phase*.79+cell*15.6+uv.x*7.9);
    p.y+=(.27+.024*mode)*sin(phase*.551+cell*12.+uv.x*9.7)*sin(uv.y*3.141592);
    p.z+=tide*.643*sin(uv.y*3.141592);
    vec4 q=modelViewMatrix*vec4(p,1.);
    range=-q.z;gl_Position=projectionMatrix*q;
  }`,
 fragmentShader:`uniform float phase,mode,intensity;varying vec2 f;varying float cell,range;
  float h(vec2 p){return fract(sin(dot(p,vec2(38.381,90.317)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
    return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
  void main(){
   vec2 g=vec2(f.x*8.91-phase*(.47-.16*mode)+cell*11.4,f.y*4.76+cell*.71);
   float q=.61*n(g)+.27*n(g*2.37+6.)+.14*n(g*4.7-3.);
   float tail=pow(sin(f.x*3.141592),1.6)*(1.-smoothstep(.13,.98,f.y))*smoothstep(.0,.151,f.y);
   float s=smoothstep(.34,.74,q)*(1.-smoothstep(254.,483.,range))*smoothstep(4.,16.,range)*tail;
   vec3 c=mix(vec3(.81,.556,.353),vec3(.543,.524,.577),mode);
   gl_FragColor=vec4(c,s*intensity*(.44-.17*mode)*(.52+.48*sin(.52*phase+cell*11.+f.y)*sin(.52*phase+cell*11.+f.y)));
  }`});
 const slab=new T.Mesh(g,m);slab.name=red?'Sirocco cut / suspended layered dust':'Cinder floor / lee condensate';slab.renderOrder=2;group.add(slab);
}
export const weatherClock={value:0};

export function heatSinter(ctx,u,x,key){
 const {T,group,ground,low}=ctx,vertices=[],uv=[],idx=[],n=low?14:22;
 for(let j=0;j<=4;j++)for(let i=0;i<n;i++){
   const a=i/n*TAU,r=(.49+j*.71)*(1.+.19*Math.sin(a*3.+key)+.12*Math.cos(a*5.4-key));
   const q=ground(u+.51+r*1.31*Math.cos(a),x+r*Math.sin(a),.051+.019*Math.sin(a*3.7));
   vertices.push(q.x,q.y,q.z);uv.push(j/4,i/n);
   if(j){const k=n*j+i,h=n*j+(i+1)%n;idx.push(k,k-n,h,h,k-n,h-n);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 uniforms:{t:weatherClock,key:{value:key}},
 vertexShader:`varying vec2 q;varying float d;void main(){q=uv;vec4 z=modelViewMatrix*vec4(position,1.);d=-z.z;gl_Position=projectionMatrix*z;}`,
 fragmentShader:`varying vec2 q;varying float d;uniform float t,key;
  void main(){
   float a=6.283185*q.y;
   float crack=sin(11.*a+3.91*sin(a*3.+key)+q.x*8.17)+.63*sin(32.*a-q.x*14.91+key);
   float v=smoothstep(.92,1.54,crack)*(1.-smoothstep(.26,.91,q.x))*smoothstep(.02,.17,q.x);
   float blink=.78+.18*sin(t*.49+key)+.04*sin(t*2.71+8.*a);
   gl_FragColor=vec4(vec3(.99,.37,.119)*blink,v*.56*(1.-smoothstep(64.,151.,d)));}
 `});
 const glow=new T.Mesh(g,m);glow.name='Weak mineral heat under the active cone';glow.renderOrder=3;group.add(glow);
}

// Local light beams cut by actual bridge openings or a vent's rock gap. The
// start vectors are author-selected using the model apertures; the travel
// vector is the same sun-axis as sky/light, divided by captured bridge depth.
// Fragment depth testing leaves any nearer steel/rock opaque.
export function scatteringSlots(ctx,u,volcanic,ventPoints=[]){
 const {T,group,road,ground,low}=ctx;
 const raw=volcanic?[.42,.22,-.88]:[.24,.133,-.962],sun=new T.Vector3(...raw).normalize();
 const airborne=volcanic&&low?ventPoints.slice().sort((a,b)=>a.p.z-b.p.z).slice(0,2).map((vent,k)=>{
   // The thinner portrait cone sees further up the field rather than the
   // near side shaft. Place it through real drifting vent steam in 3D.
   const p=vent.p.clone(), v=vent.field??[0,0,1], len=40+4*k;
   p.y+=Math.min(14.5,Math.max(7.8,vent.lift*.685));
   p.x+=v[0]*4.23;p.z+=v[1]*4.23;
   p.addScaledVector(sun,len*.57);
   return {p,w:2.68-.38*k,str:.83-.12*k,len};
 }):[];
 const reveals=airborne.length?airborne:volcanic?
  [{s:-24,x:-19.8,h:11.63,w:1.64,len:34,str:.85},{s:2,x:-25.2,h:13.40,w:2.21,len:39,str:.72},
   {s:22,x:-18.9,h:11.8,w:1.22,len:34,str:.39}]:
  [{s:2.,x:-13.9,h:8.39,w:1.04,len:48,str:.86},{s:4.7,x:13.92,h:8.09,w:1.17,len:46,str:.67},
   {s:-2.86,x:-11.6,h:7.41,w:.92,len:47,str:.79},{s:7.77,x:17.4,h:7.3,w:1.14,len:37,str:.57}];
 const positions=[],uv=[],ids=[],indices=[];
 for(const [j,a] of reveals.entries()){
  const p=a.p??(volcanic?ground(u+a.s,a.x,a.h):road(u+a.s,a.x,a.h));
  const lens=low?3:5,lines=low?4:8;
  for(let h=0;h<lens;h++){
   const shift=(h-.5*(lens-1))/(lens-1),w=a.w*(.91-.30*Math.abs(shift));
   const axis=p.clone().add(new T.Vector3(shift*a.w*.31,shift*w*.89,shift*a.w*.45));
   const base=positions.length/3;
   for(let k=0;k<=lines;k++){
    const d=k/lines,edge=w*(.68+d*1.26);
    for(const q of [-1,1]){
     const g=axis.clone().addScaledVector(sun,-a.len*d);
     g.x+=q*edge;g.y+=q*.3*edge;g.z+=q*.36*edge;
     positions.push(g.x,g.y,g.z);uv.push((q+1)/2,d);
     ids.push(a.str/lens,j*1.12+h*.19);
    }
    if(k){const n=base+k*2;indices.push(n-2,n-1,n+1,n-2,n+1,n);}
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('lightSlot',new T.Float32BufferAttribute(ids,2));g.setIndex(indices);
 const m=new T.ShaderMaterial({uniforms:{t:weatherClock,cold:{value:+volcanic},fallback:fallbackShafts[volcanic?'volcanic':'wasteland']},depthWrite:false,
  transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`attribute vec2 lightSlot;varying vec2 p;varying vec3 k;
  void main(){p=uv;vec4 q=modelViewMatrix*vec4(position,1.);k=vec3(lightSlot,-q.z);gl_Position=projectionMatrix*q;}`,
 fragmentShader:`uniform float t,cold,fallback;varying vec2 p;varying vec3 k;
  void main(){
   float side=pow(max(0.,sin(p.x*3.141592)),2.02);
   float age=1.-smoothstep(.49,1.,p.y);
   float nose=smoothstep(.0,.07,p.y),w=.59+.26*sin(k.y*7.+t*.72+8.2*p.y-7.*p.x)+.15*sin(t*.89-p.y*18.+5.*p.x);
   float dist=(1.-smoothstep(197.,397.,k.z))*smoothstep(1.8,8.,k.z);
   vec3 c=mix(vec3(.947,.646,.381),vec3(.519,.655,.894),cold);
   gl_FragColor=vec4(c,k.x*side*age*nose*w*dist*(.82-.238*cold)*fallback);
  }`});
 const shaft=new T.Mesh(g,m);shaft.name=volcanic?'Vapor slit / blue-hour scattering':'West Interchange / real aperture backscatter';
 shaft.renderOrder=3;group.add(shaft);
}


// Receiver geometry is copied from the actual already-built terrain triangles,
// not a second independently sampled approximation of the physical floor.
// A triangular mesh with a different longitudinal lattice used to turn the
// shadow into cut/fractured black silhouettes on steep shoulders.
export function deckShade(ctx,u){
 const {T,group,road}=ctx,os=road(u,0),f=frame(T,os,.36,-.012);
 const p=[],axis=new T.Vector2(-.24,.962).normalize();
 const bases=[[-24,-6.58,9.6,2.42],[-23.8,1.72,9.5,2.42],[24.7,-2.60,7.53,2.38],
  [24.7,5.45,7.52,2.38],[-18,-2.13,10.09,10.9],[21.5,1.44,7.63,9.65]];
 const corridors=bases.map(([x,z,h,w])=>{const v=f(x,0,z);return new T.Vector4(v.x,v.z,Math.hypot(.24,.962)*h/.133,w);});
 for(const recv of group.children.filter(o=>o.name==='route-ground')){
  const geo=recv.geometry,pos=geo.attributes.position,idx=geo.index.array;
  for(let i=0;i<idx.length;i+=3){
   const x=[pos.getX(idx[i]),pos.getX(idx[i+1]),pos.getX(idx[i+2])];
   const z=[pos.getZ(idx[i]),pos.getZ(idx[i+1]),pos.getZ(idx[i+2])];
   if(Math.min(...z)>os.z+111||Math.max(...z)<os.z-14||Math.min(...x)>os.x+62||Math.max(...x)<os.x-68)continue;
   for(let k=0;k<3;k++)p.push(x[k],pos.getY(idx[i+k])+.018,z[k]);
  }
 }
 if(!p.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1.2,polygonOffsetUnits:-1.,
  uniforms:{span:{value:corridors},drift:{value:axis}},
  vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec4 span[6];uniform vec2 drift;varying vec2 q;
  void main(){
   float shade=0.;
   for(int i=0;i<6;i++){
    vec4 k=span[i];vec2 rel=q-k.xy;
    float d=dot(rel,drift),t=d/k.z;
    float w=k.w*(.55+.65*clamp(t,0.,1.));
    float x=abs(dot(rel,vec2(-drift.y,drift.x)));
    float e=1.-smoothstep(w*.12,w,x);
    float tail=smoothstep(-.018,.098,t)*(1.-smoothstep(.45,1.01,t));
    shade=max(shade,e*tail*(i<4?.33:.17));
   }
   gl_FragColor=vec4(.064,.047,.066,shade);
  }`});
 const mesh=new T.Mesh(g,mat);mesh.name='Penumbra received by exact terrain triangles';mesh.renderOrder=1;group.add(mesh);
}

// One per environment: an incoming sky must not change departing rock occlusion.
export const fallbackShafts={wasteland:{value:1},volcanic:{value:1}};
export function giveAridLight(ctx,volcanic){
 const {s,low,road,ground,emit}=ctx;if(typeof emit!=='function')return;
 const marker=volcanic?58800:104840;
 const visible=volcanic?Math.abs(s-(marker-44))<118:Math.abs(s-(marker-37))<118;
 if(!visible)return;
 const rays=volcanic?
  [{d:-20,x:-18.9,h:11.63,w:[.67,1.88],len:34,a:.129},{d:2,x:-25.2,h:13.40,w:[.74,2.37],len:39,a:.105}]:
  [{d:2.0,x:-13.9,h:8.39,w:[.62,1.76],len:43,a:.184},{d:4.7,x:13.92,h:8.09,w:[.79,2.25],len:43,a:.154}];
 const raw=volcanic?[.42,.22,-.88]:[.24,.133,-.962],axis=Math.hypot(...raw),sample=volcanic?ground:road;
 for(const a of rays.slice(0,low?1:2)){
  const from=sample(marker+a.d,a.x,a.h);
  const to=from.clone();
  to.x-=raw[0]*a.len/axis;to.y-=raw[1]*a.len/axis;to.z-=raw[2]*a.len/axis;
  emit({from,to,radius:a.w,color:volcanic?[.537,.659,.874]:[.934,.651,.427],density:a.a});
 }
}

// Contiguous exposed shelves give ordinary runs actual geologic succession:
// red washes cut into flat sediment lenses; the cold lava reaches are lower,
// darker breakaways with one main cleft along the old flow. Shapes run over
// section boundaries at exact shared endpoint coordinates.
const ordinaryShelves=[
 [[3740,4890,-1,15.7,12.1,5.4],[47640,48740,1,17.3,14.2,5.7],[90410,91580,-1,21.8,15.37,3.86]],
 [[12040,12820,-1,19.8,15.31,6.4],[43060,44475,1,14.72,15.6,3.36],[104290,105290,1,18.2,13.71,4.91]]
];
export function* ordinaryRelief(ctx,kind){
 const {B,ground,start,length,low}=ctx;
 const groups=ordinaryShelves[kind].filter(v=>v[1]>start&&v[0]<start+length);
 const col=kind===0?[0xb1896e,0xa57462,0x93695b,0x965e4e,0xae7d64,0x8e665a,0xaf8d73]:
  [0x686274,0x514b5c,0x494954,0x443f48,0x656172,0x565464,0x777581];
 const rows=Math.ceil(length/(low?11.2:5.23));
 const shape=[[-.33,-.43],[-.17,-.03],[.08,.33],[.20,.53],[.29,.63],[.37,.81],[.58,.87],[.79,.57],[1.13,-.31]];
 for(const [a,b,e,dist,span,h] of groups){
  let prior=null;
  for(let j=0;j<=rows;j++){
   if(j&&j%12===0)yield;
   const u=length*j/rows,s=start+u;
   const head=ease(a,a+(b-a)*.19,s)*(1.-ease(b-(b-a)*.23,b,s));
   if(head<.0001&&!prior)continue;
   const curve=Math.sin(s*.0137+e)*2.23+1.36*Math.sin(s*.0311+3.31*e);
   const offset=dist+curve+1.82*Math.sin(s*.0083);
   const layer=(.73+.41*Math.sin(.017*s+.23*e)+.24*Math.cos(s*.053))*h*head;
   const row=shape.map(([x,y],k)=>{
    const joint=ease(.27,.79,Math.abs(Math.sin(s*(kind===0?.046:.066)+x*(kind===0?4.86:8.81))));
    const scale=kind===0?.937+.075*Math.sin(s*.061+k*.96):.85+.162*Math.sin(s*.0641+k*1.16);
    const F=offset+span*x*scale;
    const height=y*layer+head*(.148+.085*k)*Math.cos(s*.191+x*9.4)
      -(1.-joint)*ease(.03,.56,x)*(1-ease(.59,1.,x))*(kind===0?.73:1.55)*head;
    return ground(u,e*Math.max(8.35,F),height-.44*(1-head));
   });
   if(prior){
    for(let k=0;k<shape.length-1;k++){
     const v=ease(-.73,.81,Math.sin(.027*s+k*.68));
     const t=mixGround(col[k%col.length],col[(k+2)%col.length],.125+.23*v);
     const kindName=kind===0?'stone':'basalt';
     if(e>0)B.quad(prior[k],row[k],row[k+1],prior[k+1],t,kindName);
     else B.quad(prior[k+1],row[k+1],row[k],prior[k],t,kindName);
    }
   }
   prior=head>.0001?row:null;
  }
 }
}
