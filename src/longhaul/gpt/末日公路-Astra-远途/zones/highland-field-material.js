import {GLTFLoader} from '../../../../../vendor/three/addons/loaders/GLTFLoader.js';
import {shadowGLSL} from '../scene-shadow.js';
import {highlandWeight} from '../highland-field-fit.js';

const photos=[
 'cliff-d','cliff-n','cliff-a','boulder-d','boulder-n','boulder-a','moss-d','moss-n','moss-a',
 'meadow-d','meadow-n','meadow-a','heather-d','heather-n','heather-a','track-d','track-n','track-a',
 'wall-d','wall-n','wall-a','pine-bark','pine-normal','pine-fan','natural-sky',
 'asphalt-d','asphalt-n','asphalt-a','mud-d','mud-n','mud-a','basalt-d','basalt-n','basalt-a'
];
const root=new URL('../assets/field-pass/',import.meta.url);
const once=new WeakMap();
export function loadPhotoField(T) {
 if(once.has(T))return once.get(T);
 const ready=(async()=>{
  const l=new T.TextureLoader(),files=Object.fromEntries(await Promise.all(photos.map(async key=>[key,await l.loadAsync(new URL(key+'.webp',root).href)])));
  for(const [key,t] of Object.entries(files)){
   t.wrapS=T.RepeatWrapping;t.wrapT=key==='natural-sky'?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=8;
   t.colorSpace=T.NoColorSpace;t.userData.keepAcrossChunks=true;
  }
  const [rocks,fit]=await Promise.all([new GLTFLoader().loadAsync(new URL('scans.glb',root).href),
    fetch(new URL('sun-fit.json',root)).then(r=>{if(!r.ok)throw Error('缺少日照坐标');return r.json();})]);
  const meshes={};
  rocks.scene.traverse(o=>{if(o.isMesh){o.geometry.userData.keepAcrossChunks=true;meshes[o.name]=o.geometry;}});
  if(!Object.keys(meshes).some(n=>n==='cliff')||Object.keys(meshes).length!==18)throw Error('缺少外景扫描模型');
  return {files,fit,meshes,sceneCache:new WeakMap()};
 })();once.set(T,ready);return ready;
}
function setPermanent(o){
 o.userData.keepAcrossChunks=true;return o;
}
const imageCache=new WeakMap();
function tintMap(T,tex){
 if(!imageCache.has(tex)){
  const q=tex.clone();q.colorSpace=T.SRGBColorSpace;q.needsUpdate=true;q.userData.keepAcrossChunks=true;
  imageCache.set(tex,q);
 }
 return imageCache.get(tex);
}
export function fieldStock(T,p,kind){
 const f=p.files;
 p.stocks??={};
 if(p.stocks[kind])return p.stocks[kind];
 let args;
 if(kind==='needle')args={map:tintMap(T,f['pine-fan']),alphaTest:.51,side:T.DoubleSide,color:0xd0dbc3,roughness:.93,depthWrite:true,emissive:0x59724a,emissiveMap:tintMap(T,f['pine-fan']),emissiveIntensity:.30};
 else if(kind==='bark')args={map:tintMap(T,f['pine-bark']),normalMap:f['pine-normal'],roughness:.92,color:0xc0a895};
 else if(kind==='roof')args={map:tintMap(T,f['boulder-d']),normalMap:f['boulder-n'],color:0x697d8f,roughness:.74};
 else if(kind==='wood')args={map:tintMap(T,f['pine-bark']),normalMap:f['pine-normal'],color:0x9a7254,roughness:.81};
 else if(kind==='reed')args={color:0x788748,roughness:.93,metalness:0,side:T.DoubleSide,emissive:0x374222,emissiveIntensity:.43};
 else if(kind==='deep-glass')args={color:0x233127,metalness:.17,roughness:.31};
 else if(kind==='mortar')args={map:tintMap(T,f['wall-d']),roughness:.90,color:0xa39888,side:T.DoubleSide};
 else if(kind==='shutter')args={map:tintMap(T,f['pine-bark']),normalMap:f['pine-normal'],roughness:.83,color:0x819389};
 else{
  args={map:tintMap(T,f[kind+'-d']),normalMap:f[kind+'-n'],normalScale:new T.Vector2(.85,.85),roughness:.96,color:kind==='meadow'?0xd9e3ba:0xf1eee8};
  if(kind==='meadow'){args.side=T.DoubleSide;args.emissive=0x546243;args.emissiveMap=tintMap(T,f['meadow-d']);args.emissiveIntensity=.21;}
  if(kind==='wall'||kind==='cliff'||kind==='boulder')args.roughnessMap=f[kind+'-a'];
 }
 if(kind==='wall'||kind==='roof'||kind==='wood')args.side=T.DoubleSide;
 const m=new T.MeshStandardMaterial(args);m.name='photogrammetry / '+kind;
 p.stocks[kind]=setPermanent(m);return m;
}
const n2=`
float h(vec2 xy){vec3 q=fract(vec3(xy.xyx)*vec3(.1031,.109,.117));q+=dot(q,q.yzx+31.3);return fract((q.x+q.y)*q.z);}
float gn(vec2 q){vec2 a=floor(q),o=fract(q);o=o*o*(3.-2.*o);return mix(mix(h(a),h(a+vec2(1.,0.)),o.x),mix(h(a+vec2(0.,1.)),h(a+vec2(1.,1.)),o.x),o.y);}
float fb(vec2 q){return .59*gn(q)+.27*gn(q*2.19+1.29)+.14*gn(q*5.41-2.10);}
vec3 plane(sampler2D q,vec3 P,vec3 n,float k){
 vec3 w=pow(max(abs(n),vec3(.0001)),vec3(4.5));w/=max(.0001,w.x+w.y+w.z);
 return w.x*texture2D(q,P.zy*k).rgb+w.y*texture2D(q,P.xz*k).rgb+w.z*texture2D(q,P.xy*k).rgb;
}
vec3 mappedN(sampler2D q,vec2 uv,vec3 n,vec3 p,float strength){
 vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);
 vec3 T=cross(b,n)*c.x+cross(n,a)*d.x,B=cross(b,n)*c.y+cross(n,a)*d.y;
 float k=inversesqrt(max(.000001,max(dot(T,T),dot(B,B))));
 vec3 m=texture2D(q,uv).rgb*2.-1.;m.xy*=strength;
 return normalize(mat3(T*k,B*k,n)*m);
}`;
function buildGround(T,look,p,road,fade=false){
 const f=p.files;
 return setPermanent(new T.ShaderMaterial({
  name:road?'highland PBR aggregate and worn wheel lines':'highland PBR terrain, macro foliage and mica beds',
  vertexColors:true,side:T.DoubleSide,transparent:fade,depthWrite:!fade,polygonOffset:fade,polygonOffsetFactor:-1,polygonOffsetUnits:-5,
  uniforms:{...look.uniforms,...Object.fromEntries(Object.entries({'meadowA':f['heather-d'],'meadowN':f['heather-n'],'meadowP':f['heather-a'],'gritA':f['track-d'],'gritN':f['track-n'],'gritP':f['track-a'],'rackA':f['cliff-d'],'rackN':f['cliff-n']}).map(([k,v])=>[k,{value:v}]))},
  vertexShader:`
    attribute vec2 routeXY;attribute float worldHeight;
    varying vec3 wp,N,M,c;varying vec2 wedge;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz;N=normal;M=vec3(routeXY.x+position.x*.305,worldHeight,routeXY.y);c=color;wedge=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
  `,
  fragmentShader:`
  ${n2}
  ${shadowGLSL}
  varying vec3 wp,N,M,c;varying vec2 wedge;
  uniform sampler2D meadowA,meadowN,meadowP,gritA,gritN,gritP,rackA,rackN;
  uniform vec3 haze,lightDir;uniform float camFog,cameraWorldHeight;
  void main(){
   float dist=distance(wp,cameraPosition);vec3 n=normalize(N);if(n.y<.0)n=-n;
   float relief=rideSun(wp,n,lightDir),sf=1.-smoothstep(70.,213.,dist);
   vec2 st=M.xz,wind=vec2(.153,.79);float env=fb(st*vec2(.062,.048));
   float brush=fb(st*.276+11.7),salt=gn(st*.127);
   vec3 A,R;float rough,ao;
   ${road?`
   // Wheel paths are narrower than the shoulders, with exposed compacted
   // aggregate and naturally ragged borders that neither follow tile seams.
   float ex=abs(wedge.x-.5)*2.;float outer=smoothstep(.67,.965,ex+(brush-.49)*.278);
   vec2 S=st*.61+vec2(st.y*.037,-st.x*.101),K=st*1.02+wind*2.9;
   vec4 p=texture2D(gritP,S),b=texture2D(meadowP,K*.465);
   A=texture2D(gritA,S).rgb;R=texture2D(meadowA,K*.465).rgb;
   float wheel=abs(ex-.515+(brush-.49)*.209+.062*sin(st.y*.251+.61*env));
   float wear=.32+.68*(1.-smoothstep(.030,.249,wheel));
   float blend=smoothstep(.51,.84,.56*env+.30*brush+.42*outer);
   A=mix(A*mix(vec3(.80,.761,.70),vec3(1.036,1.018,.968),wear),R,blend*.70);
   float rut=1.-.20*exp(-pow((ex-.527+(salt-.5)*.059)*16.,2.))*outer;
   A*=rut*(.92+.15*brush);
   rough=mix(p.g,b.g,blend*.87);ao=mix(p.r,b.r,blend*.67);
   n=normalize(mix(mappedN(gritN,S,n,wp,.77),mappedN(meadowN,K*.465,n,wp,.66),blend*.78*sf));
   `:`
   float rock=(1.-smoothstep(.484,.81,n.y+.165*(env-.47)))*.95;
   float apron=smoothstep(5.2,11.8,abs(M.x));
   float dirt=smoothstep(.58,.83,env*.55+brush*.33+(1.-apron)*.39);
   vec2 S=st*.365+vec2(st.y*.019,st.x*.037),D=st*.485+vec2(.94,1.09);
   vec3 B=texture2D(meadowA,S).rgb, C=texture2D(meadowA,st*.070+1.03).rgb;
   A=mix(B,C,.19+.27*(1.-sf));
   R=plane(rackA,M+vec3(1.1,0.,3.2),n,.24);
   R=mix(R,plane(rackA,M*.95+vec3(1.61,-1.8,5.73),n,.69),.45+.13*env);
   float seams=smoothstep(.31,.74,fb(vec2(.08*M.z+.22*M.x,M.y*.42)+.59*brush));
   float bedding=abs(sin(M.y*1.81+.24*M.x+.044*M.z+env*3.56));
   R*=.87+.27*seams-.17*(1.-smoothstep(.046,.25,bedding))*rock;
   R=mix(R,B*vec3(.76,.831,.68),seams*.27*(1.-smoothstep(.17,.58,1.-n.y)));
   A=mix(A*vec3(.84,.959,.811),R*.90,rock);
   A=mix(A,texture2D(gritA,D).rgb*(.82+.17*brush),dirt*.79*(1.-rock*.75));
   float abrupt=(1.-smoothstep(3.19+.21*sin(M.z*.19),4.39+.52*brush,abs(M.x)));
   vec2 border=st*.61+vec2(st.y*.037,-st.x*.101);
   A=mix(A,texture2D(gritA,border).rgb*(.86+.12*brush),abrupt*.91);
   float birth=smoothstep(.39,.72,env*.58+.50*gn(st*.128))*(1.-rock)*apron;
   A=mix(A,A*vec3(.89,1.066,.89)+vec3(.014,.025,.009),birth*.67);
   vec4 t=texture2D(meadowP,S);
   rough=mix(t.g,.89,rock);ao=mix(t.r,.68,rock*.52);
   vec3 bump=mappedN(meadowN,S,n,wp,.66),escarp=mappedN(rackN,vec2(M.x+M.z*.56,M.y)*.51,n,wp,.52);
   n=normalize(mix(n,mix(bump,escarp,rock),.95*sf));
   `}
   float lit=max(0.,dot(n,lightDir));
   float contact=.71+.29*ao;
   vec3 ambient=mix(vec3(.47,.57,.69),vec3(.74,.77,.71),smoothstep(-.06,1.,n.y)*.72);
   vec3 linear=pow(max(vec3(.004),A),vec3(2.05))*(ambient*.74+vec3(1.34,1.23,.970)*lit*(.17+.83*relief))*contact;
   vec3 V=normalize(cameraPosition-wp),H=normalize(V+lightDir);
   float gloss=pow(max(0.,dot(n,H)),mix(66.,16.,rough))*.043*(1.-rough)*lit*relief;
   linear+=vec3(.95,.84,.68)*gloss;
   vec3 col=pow(max(linear,vec3(0.)),vec3(.492));
   float z=1.-exp(-pow(dist*(.000755+camFog*.263),1.63));
   float basin=exp(-abs(cameraWorldHeight-M.y-15.)*.014)*smoothstep(90.,432.,dist)*(1.-smoothstep(670.,1470.,dist));
   float ends=smoothstep(1359.,1536.,M.z);
   col=mix(col,c*(.67+.283*lit+.09*brush),ends*.94);
   gl_FragColor=vec4(mix(col,haze,z+basin*.128*(1.-z)),${fade?'1.-smoothstep(1152.,1535.,M.z)':'1.'});
  }`
 }));
}
export function buildFieldMaterials(T,look,p){
 const skyMaterial=new T.ShaderMaterial({name:'photographic pure sky · Poly Haven',side:T.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{...look.uniforms,actualSky:{value:p.files['natural-sky']},sphereTurn:{value:p.fit.sunU-.5},strength:{value:0}},
  vertexShader:`varying vec3 ray;void main(){vec2 f=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);ray=vec3(position.xy/f,-1.)*mat3(viewMatrix);gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec3 ray;uniform sampler2D actualSky;uniform vec3 horizon,sky,haze;uniform float sphereTurn,strength;
  void main(){vec3 a=normalize(ray);float y=max(-1.,min(1.,a.y));float s=atan(a.x,-a.z)/6.28318530718+.5+sphereTurn;float t=asin(y)/3.14159265359+.5;
   vec3 ph=texture2D(actualSky,vec2(s,t)).rgb;ph=mix(haze,ph,smoothstep(-.12,.051,y));
   vec3 old=mix(horizon,sky,smoothstep(-.1,.4,y));old=mix(haze,old,smoothstep(-.075,.015,y));
   gl_FragColor=vec4(mix(old,ph,strength),1.);
  }`});
 const keep=look.sky.material;
 const turn=1.98; // photographed sun to the left of the riding direction.
 skyMaterial.uniforms.sphereTurn.value=p.fit.sunU-.5-turn/(Math.PI*2);
 const altitude=Math.PI*(.5-p.fit.sunV),sun=new T.Vector3(Math.sin(turn)*Math.cos(altitude),Math.sin(altitude),-Math.cos(turn)*Math.cos(altitude));
 const terrain=buildGround(T,look,p,false),road=buildGround(T,look,p,true);
 const fadeTerrain=buildGround(T,look,p,false,true),fadeRoad=buildGround(T,look,p,true,true);
 return {terrain,road,fadeTerrain,fadeRoad,skyMaterial,stock:p,update(local,influence){
   const w=highlandWeight(local)*influence;
   look.bounce.intensity=1.14+.390*w;
   if(w>.004){
    look.uniforms.lightDir.value.lerp(sun,w).normalize();look.light.position.copy(look.uniforms.lightDir.value).multiplyScalar(124);
    look.light.intensity=look.light.intensity*(1.-w)+2.61*w;
    look.sky.material=skyMaterial;look.sky.renderOrder=-103;look.sky.visible=true;
    skyMaterial.uniforms.strength.value=w;
   }else if(look.sky.material===skyMaterial){look.sky.material=keep;look.sky.renderOrder=-100;}
 }};
}
