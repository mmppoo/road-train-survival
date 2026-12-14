// Frost line, broken cirques, creek woodlands and exposed skerries.
// All coordinates are chapter metres; generation does not depend on the rider.
import {hash,random,smooth,noise} from '../world-route.js';
import {fieldStock} from './highland-field-material.js';
import {rockFoot} from './terrain-contact.js';
const {sin,cos,PI}=Math,turn=2*PI;
// start, rock flank (+ right), tree cover, wind shear, height of cliff, rime.
// Interpolate independently of the world tile grid.
const belts=[
 [0,1,.94,.26,.81,.52],[3240,-1,1,.21,.58,.28],[8940,1,.47,.75,1.21,.74],
 [14500,-1,.89,.35,.61,.48],[19142,1,1,.23,.85,.32],[23740,-1,.49,.86,1.32,.72],
 [31248,1,.42,.58,1.13,.76],[38480,1,.87,.29,.78,.47],[43120,-1,.37,1,1.14,.84],
 [47450,1,.58,.53,1.29,.69],[55486,1,.65,.47,1.04,.62],[61570,-1,.95,.35,.72,.49],
 [68551,-1,.71,.57,.93,.91],[76200,1,.92,.25,.64,.35],[80492,-1,.33,.91,1.27,.73],
 [87200,1,.88,.39,.71,.48],[92948,-1,.53,.87,1.14,.8],[98400,-1,.81,.34,.69,.57],
 [103097,1,.87,.47,.85,.65],[108000,-1,.48,.69,1.09,.93]
];
function climate(s){
 const k=belts.findIndex(a=>s<a[0]),a=belts[Math.max(0,k-1)],b=belts[k]??belts.at(-1);
 if(k<1)return k===0?belts[0]:b;
 const m=smooth(a[0],b[0],s);return a.map((t,i)=>t+(b[i]-t)*m);
}
// The stock textures are shared across chapters. Night uses an independent
// weak cache per world so its icy upper surfaces never tint other scenes.
const finishes=new WeakMap();
export function finish(ctx,key){
 const {THREE:T,atlasStock:P,group}=ctx;
 const cacheKey=group.userData.reliefUniforms??group;
 let library=finishes.get(cacheKey);
 if(!library){library=new Map();finishes.set(cacheKey,library);}
 if(library.has(key))return library.get(key);
 const rock=key==='cliff'||key==='boulder',needle=key==='needle';
 const m=P?fieldStock(T,P,key).clone():new T.MeshStandardMaterial({color:0x889ba1});
 if(key==='wood')m.normalScale.set(1.17,1.45);
 if(key==='wall')m.normalScale.set(.87,1.22);
 m.name='boreal '+key;m.userData.keepAcrossChunks=true;
 m.side=T.DoubleSide;m.vertexColors=needle;if(needle)m.alphaTest=.29;
 m.color.set(needle?0xb1cbd5:rock?0x9cadc2:key==='wall'?0xa69e96:key==='roof'?0x576573:0xae917c);
 m.emissive.set(needle?0x658696:rock?0x596f8d:0x554e4d);
 m.emissiveIntensity=needle?.24:rock?.34:.22;m.emissiveMap=m.map;
 if(rock||needle){
  // Tangent-space normals on true fractured rock; the upward parts of
  // crevices retain snow. Branch hoods use their own radial vertex masks.
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',needle?`
    float hoar=clamp(vColor.b-vColor.r*.67,0.,1.);
    outgoingLight+=vec3(.104,.159,.212)*hoar*(.47+.96*diffuseColor.g);
    #include <opaque_fragment>`:`
    float facetY=inverseTransformDirection(normal,viewMatrix).y;
    float crust=smoothstep(.41,.86,facetY+.43*diffuseColor.r);
    outgoingLight+=vec3(.081,.117,.159)*crust*(.49+1.28*diffuseColor.g);
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>key+'-needle-crust-v2';
 }else if(key==='wood'||key==='wall'){
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 carved;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ncarved=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 carved;
    float carvingNoise(vec2 x){
     vec3 f=fract(vec3(x.xyx)*vec3(.10315,.1234,.19067));
     f+=dot(f,f.yzx+vec3(33.87,29.81,22.65));return fract((f.x+f.y)*f.z);
    }
   `).replace('#include <color_fragment>',`#include <color_fragment>
    vec3 side=normalize(abs(cross(dFdx(carved),dFdy(carved))));
    float h=carved.x*side.z+carved.z*side.x;
    float y=carved.y;
    float local=1.-smoothstep(.022,.133,length(fwidth(carved)));
    ${key==='wood'?`
      float board=floor(h*3.93+.173);
      float wave=sin(y*3.6+board*.632)*.316+sin(y*8.4+board*.941)*.138;
      float fibre=sin((h*51.9+wave)*(1.+.05*carvingNoise(vec2(board,6.91))));
      float seam=1.-smoothstep(.016,.082,abs(fract(h*3.93+.173)-.5));
      float edge=1.-smoothstep(.021,.064,abs(fract(h*3.93+.213)-.47));
      float heart=carvingNoise(vec2(board,4.68));
      diffuseColor.rgb*=.83+.28*heart-.27*seam+.12*edge+.055*fibre*local;
      diffuseColor.rgb*=mix(vec3(.93,.99,1.08),vec3(1.18,1.05,.88),heart*.91);
    `:`
      float row=floor(y*2.71),j=h*1.19+mod(row,2.)*.49;
      float mortar=(1.-smoothstep(.026,.074,abs(fract(y*2.71)-.49)))
         +(1.-smoothstep(.025,.077,abs(fract(j)-.5)))*.77;
      float oxide=carvingNoise(vec2(floor(j),row));
      diffuseColor.rgb*=.81+.30*oxide-.25*min(1.,mortar);
      diffuseColor.rgb*=mix(vec3(.98,1.,1.05),vec3(1.07,1.,.93),oxide);
    `}
   `);
  };
  m.customProgramCacheKey=()=>key+'-night-carved-v1';
 }
 ctx.atlasShade?.(m,.85);library.set(key,m);return m;
}
function forestPrototype(T,shape,detail){
 const cache=trees.get(T)??new Map();trees.set(T,cache);
 const id=shape*10+detail;if(cache.has(id))return cache.get(id);
 const r=random(hash(912331+shape*527)),v=(x,y,z)=>new T.Vector3(x,y,z);
 const stem=[],bark=[],wood=[],sprigs=[],tex=[],tint=[],crown=[];
 const hurt=shape===1,tip=shape===2?.036:.016;
 const spine=t=>v(t*t*(tip+.024*sin(6*t+shape)),t,.012*sin(t*5+shape)*t);
 function limb(a,b,ra,rb,N){
  const axis=b.clone().sub(a).normalize(),X=v(0,0,0).crossVectors(axis,Math.abs(axis.y)>.92?v(1,0,0):v(0,1,0)).normalize(),Z=v(0,0,0).crossVectors(axis,X);
  let k=stem.length/3;
  for(let j=0;j<=N;j++){
   const f=j*turn/N,q=X.clone().multiplyScalar(cos(f)).addScaledVector(Z,sin(f));
   stem.push(...a.clone().addScaledVector(q,ra).toArray(),...b.clone().addScaledVector(q,rb).toArray());
   bark.push(j/N,0,j/N,a.distanceTo(b)*8);
   if(j)wood.push(k-2,k,k-1,k,k+1,k-1);
   k+=2;
  }
 }
 function plume(a,b,az,rad,bank,frost){
  const tangent=v(-sin(az)*cos(bank),sin(bank),cos(az)*cos(bank)).multiplyScalar(rad);
  const i=sprigs.length/3;
  for(const [pt,q,c] of [[a,-.8,.21],[a,.8,.27],[b,.66,1],[b,-.66,.88]]){
   sprigs.push(...pt.clone().addScaledVector(tangent,q).toArray());
   tint.push(.52+.47*c,.69+.29*c,.29+frost*c);
  }
  tex.push(0,0,0,1,1,1,1,0);crown.push(i,i+1,i+2,i,i+2,i+3);
 }
 const n=detail===2?8:detail===1?5:3;
 for(let j=0;j<n;j++)limb(spine(j/n),spine((j+1)/n),.017*(1-j/n)+.001,.017*(1-(j+1)/n)+.001,detail===2?7:4);
 // Whorls share the same elbow and tips in each LOD. Only the forked
 // secondary shoots and hard wood at those elbows drop out on the horizon.
 for(let j=0;j<54;j++){
  const y=.105+.865*j/54,az=j*2.39996+r()*.74,span=(.214-.158*y)*(.78+.49*r())*(shape===0?1.12:.92);
  const raw=spine(y),fang=v(cos(az),0,sin(az)),elbow=raw.clone().addScaledVector(fang,span*.49);
  elbow.y-=.047*(1-y);
  const end=raw.clone().addScaledVector(fang,span);end.y+=(.79*y-.38)*span+.017;
  const bare=y<(hurt?.25:.14)||r()<.05;
  if(detail===2||(detail&&j%3===0)){
   limb(raw,elbow,.0056*(1-y)+.001,.0036*(1-y)+.0008,4);
   if(detail===2)limb(elbow,end,.0036*(1-y)+.0008,.0007,3);
  }
  if(bare||!detail&&j%3===0)continue;
  const frost=.37+.55*y+.23*cos(az);
  plume(raw,end,az,.112*(1.09-.54*y)*(detail?1:1.48),.37+.55*cos(az),frost);
  if(detail)plume(elbow,end.clone().addScaledVector(fang,span*.2),az,.078*(1.17-.54*y),1.39,frost+.13);
  if(detail===2)for(const side of [-1,1]){
    const a=az+side*.81,t=end.clone().add(v(cos(a)*span*.51,.015+span*.09,sin(a)*span*.51));
    plume(elbow,t,a,.055*(1.17-.59*y),side*.35,frost+.19);
  }
 }
 for(let j=0;j<3;j++)plume(spine(.91),spine(1.046),j*PI/3,.043,0,.95);
 function geometry(positions,uv,ids,c){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(c)g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(ids);g.computeVertexNormals();g.computeBoundingSphere();g.userData.keepAcrossChunks=true;return g;
 }
 const out=[geometry(stem,bark,wood),geometry(sprigs,tex,crown,tint)];cache.set(id,out);return out;
}
const trees=new WeakMap();
function instances(ctx,geo,mat,rows,name){
 const {THREE:T,group}=ctx,o=new T.InstancedMesh(geo,mat,rows.length),p=new T.Object3D(),c=new T.Color();
 for(let i=0;i<rows.length;i++){
  const [at,a,x,y,z,brightness,zTilt=0,frost=0]=rows[i];
  p.position.copy(at);p.rotation.set(0,a,zTilt,'ZYX');p.scale.set(x,y,z);p.updateMatrix();o.setMatrixAt(i,p.matrix);
  c.setRGB(brightness*.95,brightness,brightness*(.78+.52*frost));o.setColorAt(i,c);
 }
 o.name='boreal '+name;o.computeBoundingSphere();
 if(mat.alphaTest>0)o.userData.fieldAlphaCaster=true;
 group.add(o);return o;
}
export function* massif(ctx,snap,occupied,creek,flank){
 const {THREE:T,atlasStock:P,start,length,seed,group,road,low,widthAt}=ctx;
 const center=start+length*.5,[,tilt,cover,winds,rise,rime]=climate(center);
 const r=random(hash(seed^0x69a94e33)),pairs=group.userData.fieldLod??=[];
 function pair(near,far){far.visible=false;pairs.push([near,far]);}
 const pools=[[],[],[]],old=[],walls=[],ridges=[],stones=[],shards=[];
 const isWet=(s,f,x,d)=>{const n=creek(s,f);return n&&Math.abs(x-n.mid)<d+n.half;};
 // Position a cut only on one flank at a time; the opposite side opens
 // into the basin. A sliver of rock in the far field is not a second wall.
 const back=tilt+.8*noise(center,401,3424)<0?-1:1;
 const count=Math.ceil(length/101);
 for(let j=0;j<count;j++){
  const u=(j+.21+.52*r())*length/count,f=start===0&&j===0?1:r()<.17?-back:back;
  const q=start===0&&j===0?82:u,base=9.3+r()*5.4;
  const cluster=low?2:3+Math.floor(r()*2);
  for(let i=0;i<cluster;i++){
   const v=q+(i-1)*9.8+.9*r(),s=start+v;
   const sc=(1.01+.84*r())*(i===1?1.09:.88),h=(.82+r()*.94)*rise;
   const x=f*(widthAt(v)+base+sc*.9+Math.abs(i-1)*2.8);
   if(v<4||v>length-4||occupied(s,f,x,12)||isWet(s,f,x,5))continue;
   const a=-f*PI*.5+.32*(r()-.5),p=rockFoot(snap,v,x,2.9*sc,4.2*sc,.24);
   const foot=snap(v,x-f*sc*1.89).y;
   p.y=Math.min(p.y,foot-.36)-.92;
   const row=[p,a,sc,h,sc*(.72+r()*.23),.71+.29*r(),-f*.081,rime];
   (i===1&&walls.length<(low?1:2)?walls:ridges).push(row);
   for(let k=0;k<2;k++){
    const vt=v+(r()-.5)*12,xt=f*(widthAt(vt)+3.65+r()*4.46),m=.65+r()*1.46;
    if(occupied(start+vt,f,xt,2)||isWet(start+vt,f,xt,1))continue;
    const b=rockFoot(snap,vt,xt,m*.72,m,.29);
    (stones.length<(low?0:1)?stones:shards).push([b,turn*r(),m,m*(.65+r()),m,.7+.29*r(),f*.17,rime]);
   }
  }
 }
 // Crests in the second depth plane, not a decorative strip beside pavement.
 for(let j=0;j<(low?3:7);j++){
  const u=r()*length,f=r()<.68?back:-back,sc=2.2+2.9*r(),x=f*(54+r()*117);
  const p=rockFoot(snap,u,x,sc*3,sc*4,.21);p.y-=sc*.77;
  if(f*flank(start+u)<-.3)continue;
  ridges.push([p,-f*1.57+(r()-.5)*1.21,sc,(1.1+r()*2.21)*rise,sc*.83,.64+.32*r(),f*.14,rime]);
 }
 if(P)for(const [rows,key,full,label] of [[walls,'cliff',true,'split tor'],[ridges,'cliff',false,'middle buttress'],[stones,'boulder',true,'talus'],[shards,'boulder',false,'erratics']]){
  if(!rows.length)continue;
  const m=finish(ctx,key),far=P.meshes[key+'_lod'];
  if(full&&!low)pair(instances(ctx,P.meshes[key],m,rows,label),instances(ctx,far,m,rows,label+' horizon'));
  else if(key==='boulder'){
   const near=instances(ctx,far,m,rows,label);
   // From 225 metres a 1m toe fragment is ~2 screen pixels. Preserve
   // position and silhouette with a low-facet proxy instead of hiding it.
   const proxy=new T.IcosahedronGeometry(1,0).scale(.69,.51,.91).translate(0,.46,0);
   pair(near,instances(ctx,proxy,m,rows,label+' horizon'));
  }else instances(ctx,far,m,rows,label);
 }
 yield;
 // Patches are stable in ground space. Exposed ridgelines have bare tips,
 // inland stands are taller, wave-like lee pockets have a second age class.
 const goal=Math.round(length/384*(low?87:172)*(.55+.56*cover));
 for(let j=0;j<goal;j++){
  const u=r()*length,s=start+u,f=r()<.49?1:-1;
  const patch=noise(s+95*f,69,34312),x=f*(widthAt(u)+3.31+Math.pow(r(),1.63)*(j%4===2?142:47));
  if(occupied(s,f,x,3)||isWet(s,f,x,1)||patch<-.57&&Math.abs(x)<18)continue;
  const h=(6.8+9.7*r())*(.88+.19*patch)*(1-.31*winds);
  if(Math.abs(x)<widthAt(u)+h*.325+1.16)continue;
  const p=snap(u,x,-.31);
  if(p.y+1.18*h<road(u).y-1.2)continue;
  const shape=(j+winds*4|0)%3,dx=.69+.39*r(),age=.76+.22*r();
  const row=[p,turn*r(),h*dx,h,h*(dx+.034),age,(r()-.48)*.096+f*winds*.061,rime];
  if(Math.abs(x)<24&&pools[shape].length<(low?7:12))pools[shape].push(row);else old.push(row);
 }
 // The far slope is not barren. Thickets follow the terrace instead
 // of obeying the old road-level cull that clipped the valley to hard green.
 for(let j=0;j<(low?42:102);j++){
  const u=r()*length,s=start+u,f=flank(s)>0?-1:1;
  if(absRoll(s)<.32)continue;
  const x=f*(24+139*r()),h=(7.9+10.9*r())*(.89+.31*sin(s*.063+x*.041));
  if(noise(s+x*.53,47,323)<-.38||occupied(s,f,x,2))continue;
  const p=snap(u,x,-1.3);
  old.push([p,turn*r(),h*1.32,h,h*1.27,.94,(r()-.51)*.085,.91]);
 }
 // Where the open valley used to meet the guardrail in a bare triangle,
 // project the same forked rime fir from its true lee terrace. Pocket spacing
 // is deliberately uneven: a short clump, a gap, then one old windward stem.
 for(const [pos,side] of [[55,1],[1207,-1],[9068,1],[19194,-1],[31225,1],
   [43267,-1],[47412,1],[55513,1],[68721,1],[80445,-1],[92817,1],[103056,1]]){
  const pocketSeed=hash(pos*23+8871);
  for(let j=0;j<(low?9:16);j++){
   const v=pos+[17,20,32,41,57,83,94,127,146,151,170,201,218,236,269,298][j],u=v-start;
   if(u<0||u>=length)continue;
   const a=(j*1.53+pocketSeed)*.891,shelf=j<4?3.82+2.47*sin(a)**2:6+7.4*sin(a)**2;
   const hx=side*(widthAt(u)+shelf);
   if(occupied(v,side,hx,1.65)||isWet(v,side,hx,1.08))continue;
   const p=snap(u,hx,-.23),k=road(u).y-p.y;
   const h=Math.min(18.1,5.73+2.78*sin(a*.74)**2+Math.max(0,k)*.69);
   if(p.y+h<road(u).y-7.5||p.y>road(u).y+10.9)continue;
   const span=Math.min(h*1.29,shelf*2.1);
   const row=[p,a,span,h,span*.99,1.08,.034*sin(a),1.22];
   (j<6?pools[j%3]:old).push(row);
  }
 }
 function absRoll(s){return Math.abs(flank(s));}
 for(let k=0;k<4;k++){
  const rows=k===3?old:pools[k];if(!rows.length)continue;
  const shape=k===3?0:k,near=forestPrototype(T,shape,k===3?0:low||k===1?1:2);
  const far=k<3?forestPrototype(T,shape,0):null;
  for(let i=0;i<2;i++){
   const m=finish(ctx,i?'needle':'bark'),label=(i?'frosted spruce fans':'cambium and forks')+' '+k;
   const a=instances(ctx,near[i],m,rows,label);
   if(far)pair(a,instances(ctx,far[i],m,rows,label+' horizon'));
  }
  yield;
 }
}
