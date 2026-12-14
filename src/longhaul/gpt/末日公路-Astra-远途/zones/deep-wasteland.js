import {mouth} from './wasteland-basin.js';
// Salt Line. Rock events have world chainage, not a chunk-local repeating row.
// One continuous indexed skin per tile, including its undercuts and back slopes.
// The photogrammetry is confined to the roots of the most exposed sections.
import {hash,random,smooth} from '../world-route.js';
import {terrainContact,rockFoot} from './terrain-contact.js';
import {fieldStock} from './highland-field-material.js';
const {sin,cos,abs,PI,min,max,floor}=Math;
const TAU=PI*2;
// core / bleached ledge / reduced iron / scree, dip, scarp height, reach
const beds=[
 [0xc97c59,0xe7b680,0x864d42,0xba8463,.058,33,92],
 [0xb58c6e,0xe4bb88,0x7e6255,0xb08c72,-.026,16,133],
 [0xc86847,0xf2a266,0x8b4438,0xbf7b57,.134,39,75],
 [0xbaac99,0xeee4cd,0x988476,0xc9b79f,.012,6,167],
 [0xab7564,0xe0b893,0x655461,0xb89678,-.19,23,120],
 [0xc5845a,0xe5bc82,0x994c37,0xc2906e,.026,16,127],
 [0xb58066,0xdca57a,0x78594d,0xc09977,-.046,27,104],
 [0xb25f45,0xe2a86a,0x793e39,0xb4815e,.17,44,86],
 [0xcb835f,0xeac597,0x935644,0xc1906c,.065,19,134],
 [0xb28161,0xe3b985,0x754f46,0xbb976e,-.066,24,101]
];
// centre, side, nearest toe, half extent, height above grade, backset, bed.
// Cliff lines retreat behind the service yards; the sky opens over the pans.
const exposures=[
 [85,1,8.8,58,13,9,0],[107,1,16,37,22,12,0],[161,1,29,47,15,16,0],
 [201,-1,20,38,23,14,0],[281,1,27,62,11,19,0],
 [239,-1,65,46,56,26,0],[274,-1,73,27,69,17,0],
 [302,-1,101,79,51,22,0],[379,-1,162,91,86,31,0],
 [469,-1,75,70,21,29,0],[515,-1,109,92,62,36,0],[627,-1,161,41,87,23,0],
 [541,1,25,66,11,8,0],
 [735,-1,10,98,25,12,0],[1048,1,9,75,29,14,0],
 [10591,1,12,113,18,19,1],[14362,-1,11,88,21,14,1],
 [22316,-1,10,79,22,10,2],[25260,1,12,78,30,12,2],[25488,-1,24,96,39,17,2],
 [46115,-1,14,94,23,17,4],[53614,1,7.9,59,15,10,4],[53692,1,12.8,63,12,9,4],
 [53786,-1,20,74,31,19,4],[55863,-1,12,76,19,12,5],
 [65921,-1,69,53,31,26,6],[65975,-1,47,71,11,31,6],
 [65938,-1,101,88,72,31,6],[65978,-1,92,49,84,18,6],[66059,-1,138,65,102,44,6],[65988,1,43,86,36,26,6],[70284,1,13,124,31,22,6],
 [78893,-1,9.1,87,37,13,7],[78994,1,12,64,49,17,7],
 [84060,-1,9,62,25,12,7],[93428,-1,11,77,18,14,8],
 [95996,-1,38,46,21,26,8],[96081,-1,50,59,10,34,8],[96115,1,78,66,34,22,8],
 [96017,-1,68,39,66,17,8],[96071,-1,83,64,41,25,8],[96146,1,38,56,19,19,8],[96188,-1,140,85,83,36,8],
 [100472,1,9,82,29,13,9],[107430,1,16,108,23,15,9]
];
// One mineral response across the actual scan and the sculpted outcrop.
// Variations are sampled in stable metre space AFTER each scan transform.
// Dust lodges in creases, ledges and low pockets instead of uniformly tinting
// every chip. Broad drainage, veinlets and tilted beds interrupt one another.
function ferricSurface(m,kind){
 const scan=kind!=='beds';
 m.customProgramCacheKey=()=>'SaltLine/diagenesis.5/'+kind;
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 saltRockP;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 localSalt=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    localSalt=instanceMatrix*localSalt;
   #endif
   saltRockP=localSalt.xyz;
  `);
  s.fragmentShader=`varying vec3 saltRockP;
   float saltHash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1021,.1273,.1131));
    q+=dot(q,q.yxz+33.63);return fract((q.x+q.y)*q.z);
   }
   float saltNoise(vec2 p){
    vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
    return mix(mix(saltHash(i),saltHash(i+vec2(1.,0.)),t.x),
               mix(saltHash(i+vec2(0.,1.)),saltHash(i+vec2(1.)),t.x),t.y);
   }\n`+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 mineral=saltRockP;
    vec2 plane=vec2(mineral.z+.58*mineral.x,mineral.y+.086*mineral.z-.03*mineral.x);
    vec2 joints=vec2(mineral.x-.63*mineral.z,mineral.y-.13*mineral.x);
    float sub=saltNoise(plane*.081);
    float slate=saltNoise(plane*.481+.71*sub);
    float fissure=saltNoise(joints*vec2(.34,.069)+slate*.32);
    float wetFace=smoothstep(.30,.74,fissure+.35*slate-.17);
    float fault=plane.y+sub*3.8+.63*slate+.21*saltNoise(plane*.92);
    float foil=saltNoise(vec2(plane.x*.109,fault*1.53));
    float rib=saltNoise(vec2(plane.x*.21,fault*.37));
    float quartz=smoothstep(.57,.83,foil*.54+rib*.31+sub*.27);
    float joint=smoothstep(.57,.82,wetFace*.41+slate*.41+.22*sub);
    float grain=smoothstep(.21,.79,slate*.37+fissure*.21+rib*.42);
    float soft=1.-smoothstep(.22,1.6,length(fwidth(plane)));
    ${scan?`
     // Compress black cavities but retain an iron-coloured dry high point.
     float value=dot(diffuseColor.rgb,vec3(.52,.36,.12));
     vec3 lut=mix(vec3(.097,.042,.028),vec3(.61,.275,.133),smoothstep(.031,.48,value));
     diffuseColor.rgb=mix(max(diffuseColor.rgb,vec3(0.)),lut,.57)+vec3(.054,.022,.017);
    `:`
     // The Rocky Trail source is linear-data, not an sRGB display map.
     vec3 source=texture2D(map,vMapUv).rgb;
     vec3 broken=texture2D(map,vMapUv*vec2(.37,.56)+vec2(.28,.53)).rgb;
     float sedimentVal=clamp(1.+(source.r-.47)*1.75+(broken.g-.41)*.83,.48,1.46);
     diffuseColor.rgb*=mix(.87,sedimentVal,.71);
    `}
    float scale=.73+grain*.41+.32*(foil-.48)*soft+.22*(slate-.5)-.29*joint;
    diffuseColor.rgb*=vec3(.99,1.01,1.09)*max(.36,scale);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.81,1.03)+vec3(.022,.016,.013),wetFace*.54);
    diffuseColor.rgb+=vec3(.116,.077,.047)*quartz*(.44+.56*soft);
    diffuseColor.rgb+=vec3(.015,.01,.009)*smoothstep(.21,.62,sub);
   `);
  if(!scan)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','');
 };
}
const materials=new WeakMap();
function stoneMaterial({T,atlasStock:stock,atlasShade,group},kind){
 const key=group.userData.reliefUniforms??group;
 let set=materials.get(key);if(!set)materials.set(key,set=new Map());
 const id=kind+!!stock;if(set.has(id))return set.get(id);
 let m;
 if(kind==='beds'){
  m=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide});
  if(stock){
   // Rocky Trail is the repeating, unwrapped field sample. Mountainside is
   // a UV atlas and must only be used with its own original scanned mesh.
   m.map=stock.files['track-d'];m.normalMap=stock.files['track-n'];m.normalScale.set(.72,.85);
  }
  m.emissive.setHex(0x341b16);m.emissiveIntensity=.21;
 }else{
  m=fieldStock(T,stock,kind).clone();
  m.color.setRGB(1.6,1.01,.73);m.normalScale.set(.78,.81);m.roughness=1.;
  m.emissive.setHex(0x51352e);m.emissiveIntensity=.23;
  m.side=T.DoubleSide;
 }
 if(stock)ferricSurface(m,kind);
 m.name='Red Gate / '+kind;m.userData.keepAcrossChunks=true;atlasShade?.(m,.83);set.set(id,m);return m;
}
// x is a transverse survey profile, not a revolved radius. The cap is a
// near-horizontal plane cut by vertical joints; talus continues past the
// footprint of the cap and beds emerge independently along the ends.
const profile=[
 [-.21,-.22,3,.47],[0,.015,3,.67],[.14,.064,3,.98],[.31,.127,3,.87],
 [.53,.22,0,.89],[.56,.245,2,.74],[.548,.267,0,.93],[.60,.279,1,.91],
 [.69,.39,3,.87],[.754,.411,2,.60],[.728,.423,0,.81],[.729,.467,0,.94],
 [.763,.48,1,1],[.792,.498,0,.87],[.824,.54,2,.67],[.843,.565,2,.54],
 [.808,.581,0,.72],[.816,.626,0,.99],[.839,.656,0,.93],[.833,.678,0,.96],
 [.851,.762,0,.95],[.858,.846,0,.96],[.866,.851,1,.87],[.879,.908,0,.83],
 [.893,.924,2,.63],[.88,.937,0,.76],[.845,.953,0,.89],[.842,.988,0,1.04],
 [.869,1,1,1.24],[.975,1.001,1,1],[1.16,.999,1,.95],[1.36,.962,0,.94],
 [1.47,.59,0,.77],[1.66,.29,3,.97],[2.08,.092,3,.87],[2.21,-.31,3,.71]
];
const mid=profile.filter((_,i)=>![3,6,9,11,13,17,19,21,24,27,29,32].includes(i));
const distant=profile.filter((_,i)=>[0,2,4,7,9,11,12,15,16,21,24,26,28,30,32,34,35].includes(i));
function skin(ctx){
 const {T,group,low,snap,start,road}=ctx;
 const p=[],col=[],uv=[],ix=[];
 function* scarp([at,side,toe,half,h,setback,k],focus=false){
  const u=at-start,center=road(u),R=random(hash((at*31)|0)^hash(side*73737)),phase=TAU*R(),rake=R()-.5;
  const [rock,chalk,dark,marl,dip]=beds[k],palette=[rock,chalk,dark,marl].map(c=>new T.Color(c));
  const hero=focus&&toe<68,dyList=hero?(low?mid:profile):(low||toe>108?distant:mid);
  const n=hero?(low?63:124):toe<110?(low?34:64):(low?26:44);
  const dy=dyList.length;
  const broad=.36+.37*R(),crop=.1+.24*R(),lean=(.08+.18*R())*rake;
  const root=snap(u,side*(toe+.48*setback)).y;
  const summit=max(root+h,center.y+h*.68),shoulder=side>0?.89:1.13;
  for(let j=0;j<=n;j++){
   if(j&&j%12===0)yield;
   const t=j/n,q=(2*t-1)*half,st=u+q,axis=road(st),a=q/half;
   const cut=.6*sin(4*a+phase)+.27*cos(13*a-phase)+.14*sin(34*a+phase);
   const split=abs(sin(8.4*a+phase+.68*cut)),bore=1-smooth(.05,.44,split);
   const fiss=1-smooth(.013,.32,abs(cos(26.9*a+.6*cut+phase)));
   const hood=abs(a+lean+.07*cut);
   const bench=smooth(broad,broad+crop,hood),bench2=smooth(.73,.91,hood+.05*cut);
   const gate=smooth(0,.186,t)*(1-smooth(.803,1,t));
   const edge=max(7.22,toe+setback*(.22+.17*cut+.28*a*rake+.13*bore+.41*hood*hood));
   const foot=snap(st,side*edge),base=p.length/3;
   const rise=max(.48,summit-foot.y+.34*dip*q);
   const relief=rise*gate,slip=sin(2.7*a+phase)*.041+.018*cut-.029*fiss;
   const level=1.015+slip-.096*bore-.37*bench-.31*bench2;
   const arch=sin(a*4.1+phase)*.021+cut*.021;
   for(let i=0;i<dy;i++){
    const [d,b,c,v]=dyList[i],r=max(0,b),slope=smooth(.05,.36,r);
    const shoulderFault=sin(8.4*a+phase+.68*cut+r*(.17+.32*cut));
    const joint=1-smooth(.025,.29,abs(shoulderFault));
    const crack=1-smooth(.003,.275,abs(cos(26.9*a+.6*cut+phase+.69*r)));
    const scuff=.017*sin(43*a+5*b+phase)+.012*cos(91*a-4*b)+.01*sin(30*a+23*r);
    const slipped=smooth(17,57,h)*smooth(12,60,toe);
    // The upper wall separates into leaning blocks along cross joints.
    // Fallen material fans out onto the clay below the hard middle bed.
    const shift=slipped*(.085*sin(11*a+phase+2*r)+.04*sin(18*a+phase+6*r)+.027*cos(36*a+15*r)
      +.18*r*cut+.112*smooth(.42,.65,r)-.225*(1-smooth(.24,.5,r)));
    const buttress=.21*joint+.087*crack+.055*cut+.10*bench+.06*bench2+lean*r+shift;
    const dx=max(7.14,edge+setback*(d+slope*buttress+scuff));
    const bedding=r+arch*slope+.006*sin(28*a+3.7*r)+.003*cos(89*a+r);
    const ledge=min(level,bedding)+.074*max(0,bedding-level);
    let y=foot.y+relief*ledge;
    if(i===0||i===dy-1||!j||j===n)y=min(foot.y,snap(st,side*dx).y)-max(3,.34*h);
    const t0=palette[c],grain=v*shoulder*(1.03+.071*sin(a*19+phase)+.086*cos(a*6+phase+2*r))*(1-(.36*joint+.29*crack)*slope);
    p.push(axis.x+side*dx,y,-st);
    col.push(t0.r*grain,t0.g*grain,t0.b*grain);
    uv.push((q+.29*side*dx)*.21,(y-center.y+.40*dx-.17*dip*q)*.22);
    if(i&&j){
      const b1=base+i,a1=b1-dy;
      if(side<0)ix.push(a1-1,b1-1,b1,a1-1,b1,a1);
      else ix.push(a1-1,b1,b1-1,a1-1,a1,b1);
    }
   }
  }
 }
 function finish(){
  if(!ix.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,stoneMaterial(ctx,'beds'));mesh.name='Red Gate / sedimentary escarpment, runnels and fault planes';group.add(mesh);
 }
 return {scarp,finish};
}
export function scanBatch(ctx){
 const {T,group,road,snap,atlasStock:stock,widthAt,low}=ctx,cliff=[],rocks=[],outliers=[],scree=[];
 if(!stock)return {place(){},finish(){}};
 // Project the full bounding box of each oriented scan against the curve,
 // not just its origin: neither a tower nor its distant mesh may clip asphalt.
 function place(kind,u,side,near,yaw,sx,sy,sz,tint,bank=0){
  const tall=kind==='cliff'||kind==='spur',a=tall?5.13:.65,b=tall?2.66:.93;
  const ax=abs(cos(yaw))*a*sx+abs(sin(yaw))*b*sz;
  const az=abs(sin(yaw))*a*sx+abs(cos(yaw))*b*sz;
  const length=(tall?10.57:1.01)*sy*abs(bank);
  const center=road(u),spread=az+length;
  let inset=near;
  for(const off of [-spread,0,spread]){
   const lateral=side*(road(u+off).x-center.x);
   inset=max(inset,widthAt(u+off)+1.39+ax+length+lateral);
  }
  const x=side*inset,p=rockFoot(snap,u,x,ax,az,.18);
  if(tall)p.y=min(p.y,snap(u,x-side*.71*ax).y,center.y)-.58-min(sy*1.07,1.93);
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(bank*.42,yaw,bank,'YXZ'));
  m.scale(new T.Vector3(sx,sy,sz)).setPosition(p);
  (kind==='spur'?outliers:kind==='chip'?scree:tall?cliff:rocks).push([m,tint]);
 }
 function finish(){
  for(const [kind,list,lodOnly] of [['cliff',cliff,false],['boulder',rocks,false],['cliff',outliers,true],['boulder',scree,true]]){
   if(!list.length)continue;
   const pair=[];
   for(const suffix of lodOnly?['_lod']:['','_lod']){
    const mesh=new T.InstancedMesh(stock.meshes[kind+suffix],stoneMaterial(ctx,kind),list.length);
    for(const [k,[mx,lum]] of list.entries()){mesh.setMatrixAt(k,mx);mesh.setColorAt(k,new T.Color(lum,.91*lum,.83*lum));}
    mesh.computeBoundingSphere();mesh.visible=lodOnly||!suffix;mesh.name='Red Gate / anchored '+kind+suffix;group.add(mesh);pair.push(mesh);
   }
   if(!lodOnly)(group.userData.fieldLod??=[]).push(pair);
  }
 }
 return {place,finish};
}
export function* saltLineGeology(ctx,k,sites){
 const {start,length,seed,low}=ctx,end=start+length;
 ctx.snap=terrainContact(ctx.group,ctx.ground).snap;
 const R=random(hash(seed^0x5716f067)),[,,,,,h,reach]=beds[k];
 const out=skin(ctx),scan=scanBatch(ctx),events=[];
 
 const clear=(at,e,r)=>!sites.some(p=>abs(p.at-at)<r+77&&e===p.side)&&
     !exposures.some(([s,d,,l])=>e===d&&abs(s-at)<.63*r+l);
 for(const side of [-1,1]){
  // Back ridges break apart above the wash and leave a salt skyline to the east.
  const w=reach*(.84+.68*R());
  const far=start+length*(.17+.64*R());
  const directed=start<768||abs(start-65750)<511||abs(start-95940)<512;
  if(!directed&&(k!==3||R()>.42))yield* out.scarp([far,side,175+R()*133,w*1.19,h*(1.68+2.14*R()),49+R()*54,k]);
  const lead=start+length*(.18+.59*R());
  if(!directed&&k!==3){
   const channel=mouth(lead,side),toe=44+R()*54+channel*48,rise=h*(.86+R()*1.47),span=21+R()*26;
   if(channel<.58||R()<.44)yield* out.scarp([lead,side,toe,w*(.53+R()*.48),rise,span,k]);
  }
  if(directed)continue;
  if(length<150||start<380||k===3)continue;
  const q=start+length*(.16+.67*R()),l=reach*(.43+.35*R());
  if(mouth(q,side)>.21||!clear(q,side,l)||(side>0&&q>91600&&q<95500))continue;
  const near=R()<(k===1||k===5||k===8?.35:.72);
  const event=[q,side,near?8+R()*9:23+R()*28,l,h*(.46+R()*.72),8+11*R(),k];
  yield* out.scarp(event,near);
  if(near)events.push(event);
 }
 for(const e of exposures){
  if(e[0]<start||e[0]>=end)continue;
  yield* out.scarp(e,true);if(e[2]<27)events.push(e);
 }
 out.finish();yield;
 // Scan axes run approximately along the deposit, with the fractured face
 // exposed to the lane. A second, partial fall of smaller rocks diverges
 // from the same strike and stops at the bottom of the drainage channels.
 for(const [s,side,toe,half,rise,span] of events){
  const number=s===103||s===53614||s===95914?3:(low?1:2);
  const scree=random(hash(floor(s*97)^0x17d5f8));
  for(let j=0;j<number;j++){
   const u=s-start+half*(-.64+j*.98/number)+2*R(),w=1.06+R()*.82;
   
   // The high-resolution cuts are buried to their actual heel. A run of
   // fallen chips obscures the contact and descends toward the drainage dip.
   const hero=toe<13&&number>2;
   const close=hero||(!low&&j===0&&rise>18&&toe<17);
   for(let m=0;m<(low?4:9);m++){
    const f=scree(),a=.19+f**1.49*1.61;
    const along=u+(scree()-.5)*16,away=6.6+(toe-6.6)*.69*f+.78*f+scree()*1.04;
    scan.place('chip',along,side,away,scree()*TAU,a,a*(.43+scree()*.75),a*.92,.88+.46*scree(),(scree()-.5)*.31);
   }
   for(let b=0;b<(low?1:2);b++){
    const scale=.47+R()*1.43;
    scan.place(close&&b===0?'boulder':'chip',u+(R()-.5)*14,side,7.8+.17*span+R()*2.1,TAU*R(),scale,scale*(.49+R()*.76),scale*1.33,.78+.55*R(),(R()-.5)*.31);
   }
  }
  yield;
 }
 for(let j=0;j<(low?2:4);j++){
  const u=length*(.05+.88*R()),e=R()>.5?1:-1;
  if(k===3||sites.some(o=>o.side===e&&abs(o.at-start-u)<52))continue;
  const a=.3+R()**1.14*1.33;
  scan.place(j===0&&!low?'boulder':'chip',u,e,7.8+R()*3.3,TAU*R(),a,a*(.57+R()*.7),a*1.22,.86+.45*R());
 }
 scan.finish();
}
