import {riftHeight,sulphurSky} from './volcanic-rift.js';
import {ashPaint,lavaDistrict} from './deep-volcanic.js';
import {aridSky,windReach,weatherClock,heatSinter,scatteringSlots,fallbackShafts,ordinaryRelief} from './arid-cinema.js';
import {clamp,lerp,ease,mixGround,part,varying,frame,meshBatch,profileRock,textureSigns,signPanel,weatheredFence,parkedTruck,alertPost,fitShoulder} from './arid-models.js';
export const spec={id:'volcanic',label:'火山熔岭',subtitle:'黑玻璃山口 · 硫池、蒸汽台地与玄武岩断层',length:108000,seed:8722517,halfWidth:4.21,curvature:1.13,elevation:1.46,baseElevation:149,wetness:.08,stoneDarkness:.26,
 keyLight:[.42,.22,-.88],sun:0xffdfac,daylight:3.25,fogDensity:.00148,
 palette:{sky:0x45566c,horizon:0xc7a280,fog:0x92969b,ground:0x524e4c,shoulder:0x77675c,asphalt:0x414346,lane:0xe9bc78}};
const TAU=Math.PI*2;
export const regions=[
 [0,'烟脊门',.75,.27,1810],[10800,'黑玻璃谷',1.16,.71,2030],[20100,'白硫地岸',.48,.23,2380],[31900,'裂谷台阶',1.33,.82,1850],[44700,'冷灰原',.29,.42,2500],
 [55200,'火山锥群',1.67,.63,3400],[67800,'换热走廊',.7,.39,2440],[78900,'喷气孔谷',1.10,.56,1720],[91200,'旧熔流岸',.98,.91,2850],[101600,'枯烟丘',.52,.37,1700]
];
const rangeOf=s=>part(regions,s);
const curvatureWeight=(a,b)=>.64*a+.36*b;
const basalt=[
 [0x454b57,0x565a69,0x515563,0x584d5b,0x625c6a,0x555b6a,0x64687b,0x575962],
 [0x51515a,0x57575f,0x60575e,0x565460,0x55515c,0x645865,0x625763],
 [0x726c78,0x777581,0x716c7d,0x736c7c,0x796e7e,0x7a7284,0x696072],
 [0x78747e,0x837681,0x746b80,0x847783,0x806d82,0x79747d,0x797486]
];
const pool=(at,side,x,u,w,name,caption,v=0)=>({at,side,x:x*side,u,w,name,caption,v,kind:'pool'});
const steam=(at,side,name,caption)=>({at,side,name,caption,kind:'steam'});
const structures=[
 {at:341,side:1,kind:'survey',name:'THERMAL SURVEY',caption:'STATION NO. 01'},
 {at:2740,side:-1,kind:'pipe',name:'NORTH CYCLE',caption:'STEAM LINE / 04'},
 {at:6545,side:1,kind:'survey',name:'TREMOR ARRAY',caption:'MILE 06'},
 {at:11470,side:-1,kind:'rift',name:'OBSIDIAN CUT',caption:'WATCH FOR ROCK'},
 {at:16850,side:1,kind:'survey',name:'SHARD WATCH',caption:'OLD OBSERVATORY'},
 {at:27114,side:-1,kind:'pipe',name:'SILICA LOOP',caption:'PROCESS LINE / 09'},
 {at:34585,side:1,kind:'rift',name:'RIFT ROAD',caption:'FAULT CROSSING'},
 {at:39780,side:-1,kind:'survey',name:'CALDERA WATCH',caption:'ELEV. 413 M'},
 {at:46420,side:1,kind:'stream',name:'COLD ASH',caption:'CINDER BASIN'},
 {at:51100,side:1,kind:'survey',name:'ASH WEATHER',caption:'WIND SHARE 27'},
 {at:56820,side:1,kind:'cone',name:'OLD CINDER',caption:'SCENIC CUT 56'},
 {at:62435,side:-1,kind:'cone',name:'THE TWINS',caption:'ROAD GRADE 07%'},
 {at:68390,side:1,kind:'pipe',name:'THERMAL EXCHANGE',caption:'CLOCKWISE BYPASS'},
 {at:72820,side:-1,kind:'pipe',name:'BENT CONDUIT',caption:'SHUT-DOWN NOTICE'},
 {at:76240,side:1,kind:'survey',name:'WATER MONITOR',caption:'GEO. 76'},
 {at:84022,side:1,kind:'pipe',name:'VENT VALLEY',caption:'DECOMMISSIONED'},
 {at:90280,side:-1,kind:'rift',name:'LAVA DYKE',caption:'NO PASSING'},
 {at:93155,side:1,kind:'rift',name:'BLACK DIKE',caption:'WATCH CRUMBLING SHOULDER'},
 {at:98389,side:-1,kind:'cone',name:'CINDER END',caption:'LAST CRATER'},
 {at:105520,side:1,kind:'survey',name:'GRAY WATCH',caption:'NEXT STATION 38 KM'}
];
const pools=[
 pool(757,-1,29,33,15,'SILICA POOL','STEAM FIELD 00',1),pool(1879,1,38,37,11,'OLD BATHS','STAY ON ROAD',2),
 pool(8442,1,41,37,15,'GHOST POND','DEAD VENTS',0),pool(20839,-1,40,38,15,'WHITE SULFUR','THERMAL BASIN',2),pool(23425,1,36,52,14,'BLUE LAGOON','SILICA FIELD',0),
 pool(25233,-1,31,44,10,'GLASS POND','STAY ON PAVEMENT',1),pool(29445,1,41,40,19,'PALE BASIN','CARBON SPRINGS',2),pool(42289,1,39,31,11,'HOLLOW POOL','RIM VENTS',1),
 pool(47208,-1,42,39,16,'ASH PAN','COLD CRUST',2),pool(70310,1,31,33,12,'HEAT WORKS','STEAM RESERVOIR',0),pool(79410,-1,27,32,10,'SINTER BASIN','HIGH TEMPERATURE',1),
 pool(81813,1,48,46,20,'DARK BLUE POOL','SILICA RIM',0),pool(85981,-1,38,33,14,'COLLAPSED RIM','EVACUATION ROUTE',2),pool(88942,1,31,35,12,'WHITE WATER','VENTS ON BOTH SIDES',1),
 pool(94745,-1,42,31,17,'OBSIDIAN POOL','RESTRICTED ACCESS',0),pool(103827,-1,45,44,11,'WEST BASIN','CLOSED FOR SILT',2)
];
const vents=[steam(159,1,'FUMAROLE FIELD','STEAM AT RIGHT'),steam(463,-1,'FUMAROLE FIELD','KEEP WINDOWS SHUT'),steam(4725,1,'SULFUR VENTS','ROAD OPEN'),steam(12230,1,'RIFT VENT','BELOW THE ROAD'),
 steam(32425,-1,'FAULT VENTS','SULFUR'),steam(45220,1,'COOLING ASH','LOW VISIBILITY'),steam(58800,-1,'CINDER VENTS','RED ROAD'),
 steam(63730,1,'PYROCLASTIC FIELD','GEOTHERMAL AREA'),steam(80094,1,'WHITE VENTS','PARKING CLOSED'),steam(88033,-1,'STEAM VALLEY','ROAD OPEN'),steam(106525,-1,'LAST PLUME','ASH CROSSING')];
export const landmarks=[...pools,...vents,...structures].sort((a,b)=>a.at-b.at);
const basinLevel=(point,n)=>{
 const d=point.at;
 return spec.baseElevation+spec.elevation*(36*n(d,3407,1071)+16*n(d,1047,38083)+4.55*n(d,263,7217)+.68*n(d,91,33191))-1.11;
};
const ashValley=s=>ease(47020,48210,s)*(1-ease(51740,53120,s));
const cleftValley=s=>ease(73400,74230,s)*(1-ease(76450,77910,s));
const sinterRidge=s=>ease(23930,24570,s)*(1-ease(25630,26940,s));
const coldToes=s=>ease(46750,47145,s)*(1-ease(48320,49120,s));
const latePlates=s=>ease(101510,102690,s)*(1-ease(105820,106740,s));
const cinderToe=s=>ease(59955,60455,s)*(1-ease(61680,62525,s));
const fossilAsh=s=>ease(35480,36390,s)*(1-ease(38270,39020,s));
const ashBend=s=>25.1+8.8*Math.sin(s*.00653+.7)+5.2*Math.sin(s*.01247+1.04);
const rakeWave=(s,x)=>.62*Math.sin(s*.061+x*.13)+.38*Math.sin(s*.104+x*.408);
// Late ash plain. The small tuff rings on the left lie within the
// old flat apron; the highway coasts past, not over their eroded rims.
const collapsedAsh=[
 {at:53414,x:-43.1,long:35.7,wide:23.4,rise:3.54,deep:3.16,cut:.74},
 {at:54520,x:-42.7,long:56.6,wide:29.1,rise:8.86,deep:7.34,cut:1.0}
];
function ashNotch(c,s,x){
 if(c.cut<.9)return 0;
 const ds=s-c.at,cx=c.x-.469*ds+.71*Math.sin(ds*.0901);
 const reach=ease(-130.,-74.,ds)*(1-ease(-12.,13.,ds));
 const g=Math.exp(-((x-cx)**2/(121.+.38*Math.abs(ds))));
 return reach*ease(.09,.91,g)*ease(9.4,15.1,-x);
}
function rimShape(c,s,x){
 const a=(s-c.at)/c.long,b=(x-c.x)/c.wide-.16*a;
 const ang=Math.atan2(b,a),radius=Math.hypot(a,b);
 const d=radius/(.944+.083*Math.sin(ang*3.0-.79)+.049*Math.sin(ang*7.0+1.6));
 const notch=ease(.20,.81,b/Math.max(.01,radius))*(.81+.19*Math.sin(ang*2.16+.86));
 const hollow=1-ease(.46,.99,d);
 const wall=ease(.64,.963,d)*(1-ease(1.04,1.54,d));
 const jag=.64+.24*Math.sin(ang*4.7+1.31)+.12*Math.cos(ang*9.4-.69);
 const stratum=ease(.69,.94,d)*(1-ease(.97,1.2,d));
 return {hollow,wall,notch,jag,stratum,ang,d};
}
export function terrainColor({s,x,defaultColor}){
 defaultColor=ashPaint(s,x,defaultColor,rangeOf(s));
 if(s>53353&&s<54612&&x< -9.4&&x> -96){
  const c=Math.abs(s-53414)<65?collapsedAsh[0]:collapsedAsh[1];
  if(Math.abs(s-c.at)<c.long*1.62||(c.cut>.9&&s<c.at&&s>c.at-130)){
   const p=rimShape(c,s,x),lit=(1.-p.notch*.62)*(.63+.37*p.jag),foot=ease(9.4,16.2,-x);
   const breach=ashNotch(c,s,x),shoulder=p.wall*lit*(1.-.87*breach),dark=p.stratum*(.29+.34*p.jag);
   const core=Math.max(p.hollow*.61,breach*.44);
   const ash=mixGround(defaultColor,0x918891,foot*(shoulder*.54+core*.51));
   return mixGround(ash,0x4a4652,dark*foot*(1.-.49*breach));
  }
 }
 if(x>-10||x< -112||s<35480||s>39020)return defaultColor;
 const e=-x,w=fossilAsh(s),p=ashBend(s),rise=ease(p+1.2,p+20.4,e)*(1-ease(p+39,p+60,e));
 const scoured=ease(.43,.85,rakeWave(s,e))*(.44+.56*ease(p-5,p+10,e));
 const dust=ease(11,p+8,e)*(1-ease(p+39,p+72,e)),patch=.62+.38*Math.sin(s*.024+e*.19)**2;
 const glow=rise*.26+dust*patch*.47;
 return mixGround(mixGround(defaultColor,0x938c93,w*glow),0x4b4852,w*scoured*dust*.29);
}
export function terrainHeight({s,x,edge,base,noise:N,zone}){
 const p=rangeOf(s),crest=varying(p,2),fault=varying(p,3),e=Math.sign(x);
 const roll=N(s+x*.68,167,9247),ridge=N(s+e*79+x*.31,601,2970),field=N(s+x*.42,1920,5873);
 const jag=Math.abs(N(s+x*.85,97,8307))-.38;
 const cracks=Math.abs(N(s-x*1.47,69,5338))-.48;
 const fine=N(s+x*2.41,19,5881),fine2=N(s-x*4.32,31,6740);
 const dike=ease(14,101,edge)*fault*(16*jag+11*cracks+6*fine);
 const run=ease(21,178,edge)*(crest*(17*ridge+29*field+16*roll)+e*9.1*ridge)+ease(74,261,edge)*(24*ridge+47*field)*crest;
 const ash=ease(4,66,edge)*(3.2*roll+1.2*fine2+2.4*N(s+x*.623,91,3519));
 const shoulder=-.79*Math.exp(-((edge-3.7)**2/5.53))+.07*N(s+1.8*x,9,8937);
 // Loose apron outside the drainage ditch. Preserve the salina landing,
 // original rim depressions and the exact asphalt cross-section.
 const skirt=ease(1.8,9,edge)*(1-ease(24,66,edge))*(1-ease(106770,107620,s))*ease(-30,90,s);
 const rind=skirt*(.81*N(s+2.13*x,10,7331)+.43*N(s-x*2.8,8,4741)+.29*Math.sin(s*.18+x*.85));
 let y=ash+dike+run+shoulder+rind;
 // The ash field is a profile, not a region-ID switch. Use the same C1
 // incoming blend while leaving it, or a transverse step forms at km 55.2.
 const ashCover=lerp(p.previous===regions[4]?1:0,p.current===regions[4]?1:0,p.blend);
 y=lerp(y,ash*.47+ease(15,176,edge)*ridge*9,.76*ashCover);
 const A=ashValley(s),J=cleftValley(s),F=sinterRidge(s),asym=(e>0?A:J)+F*.34;
 const wash=N(s+x*1.83,51,6183)+.39*N(s-x*.728,31,2228);
 const rib=Math.abs(N(s+x*(e*.91+1.15),73,6221));
 const low=1-ease(34,104,edge),w=low*ease(4.3,21.2,edge);
 const fan=(.63+.19*N(s+x*.222,241,3275)+.14*wash)*10.7*asym*w;
 const flint=(.18+.82*rib)*w*(1.39+1.31*asym)*(1+fault*.31);
 y+=fan+flint+.83*wash*w-(A+J*.37)*ease(5.8,17,edge)*(1-ease(21,52,edge))*(e<0?A*1.45+.21:.08);
 const toe=coldToes(s),plate=latePlates(s);
 if(toe>.0004||plate>.0004){
  const curve=Math.sin(s*.029+1.73*e+.63*Math.sin(s*.0075+x*.17));
  const fast=N(s+1.87*x,46,7161);
  const settled=ease(4,12,edge)*(1-ease(18,43,edge));
  const ridgeE=e>0?plate:plate*.33;
  const depression=.71+N(s-x*.51,111,2731)*.66;
  y+=settled*(ridgeE*(2.8+2.76*curvatureWeight(curve,fast))+(e<0?toe*.93:toe*.44)*(1.3+1.17*fast+1.67*curve));
  y-=plate*.57*depression*Math.exp(-((edge-4.6)**2/3.73));
 }
 const midCinder=cinderToe(s);
 if(midCinder>.0001){
  const washShape=Math.exp(-((edge-5.26-1.06*wash)**2/5.0));
  const fanShape=ease(7.0,19.0,edge)*(1-ease(41.0,103.0,edge));
  const pulses=.61+.26*N(s+x*.414,128,16947)+.29*wash;
  y+=midCinder*((e<0?3.77:.96)*fanShape*pulses-(e<0?1.1:.33)*washShape);
 }
 if(x<-9.7&&x> -114&&s>35480&&s<39020){
  const w=fossilAsh(s),e=-x,p=ashBend(s),wind=rakeWave(s,e);
  const fan=ease(p-9,p+13,e)*(1-ease(p+39,p+72,e));
  const gully=ease(12,p-2.5,e)*(1-ease(p+6,p+27,e));
  const fall=ease(.31,.82,wind);
  const far=(3.75+1.86*Math.sin(s*.0121+.16*e))*fan;
  y+=w*(far-(1.47+1.44*fall)*gully-.63*fall*fan);
 }
 if(s>53353&&s<54612&&x<-9.4&&x> -96){
  for(const p of collapsedAsh){
   if(Math.abs(s-p.at)>p.long*1.62&&(p.cut<.9||s<p.at-130||s>p.at))continue;
   const r=rimShape(p,s,x),lit=(1.-.94*r.notch*p.cut),grain=1.17*N(s+x*.66,44,4239)*r.wall;
   const cut=p.deep*r.hollow*(.87+.13*Math.cos(r.ang*3.09+p.cut));
   const rise=p.rise*r.wall*(.53+.47*r.jag)*lit;
   const grade=rise-cut+grain,breach=ashNotch(p,s,x);
   y+=ease(9.4,16.2,-x)*lerp(grade,Math.min(grade,-p.deep*.974),breach);
  }
 }
 y=riftHeight(s,x,edge,y,zone);
 for(const site of pools){
  if(Math.abs(s-site.at)>site.u*1.37+8)continue;
  const ds=(s-site.at)/site.u,dx=(x-site.x)/site.w;
  const f=Math.max(0,Math.hypot(ds+.12*dx,dx)-.04*Math.sin(ds*16.2+dx*5.1));
  if(f>1.48)continue;
  const y2=basinLevel(site,N)-base-1.28+1.9*ease(.65,1.08,f)+.19*ease(.5,.9,f)*fine;
  y=lerp(y,y2,1-ease(.93,1.48,f));
 }
 return y;
}
const regionalWindAngle=s=>.41+.37*Math.sin(s*.00163)+.18*Math.sin(s*.00043-.9);
const plumeTime={value:0},plumePixels={value:540},plumeWind={value:{x:.9,y:.35}};
function steamPlumes(T,group,low,nozzles){
 if(!nozzles.length)return;
 const positions=[],state=[],fields=[];
 for(const {p,style,lift,field} of nozzles)for(let i=0;i<(low?20:38);i++){
  const u=(Math.sin((i+1)*71.917+p.x*26.341)*62725.151)%1+.5;
  const v=(Math.cos((i+1)*92.22+p.z*49.238)*68393.721)%1+.5;
  positions.push(p.x,p.y,p.z);
  state.push(i/(low?20:38),u,v,style+lift*.01);
  if(field)fields.push(field[0],field[1],field[2],.81+field[3]);
  else fields.push(0,0,0,0);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('smoke',new T.Float32BufferAttribute(state,4));
 g.setAttribute('ventField',new T.Float32BufferAttribute(fields,4));
 g.computeBoundingSphere();g.boundingSphere.radius+=42;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:plumeTime,pixels:plumePixels,windDir:plumeWind},
  vertexShader:`attribute vec4 smoke,ventField;uniform float clock,pixels;uniform vec2 windDir;
   varying vec4 v;varying vec2 ventShape;
   void main(){float style=floor(smoke.w),lift=100.*fract(smoke.w);
    float age=fract(smoke.x+clock*(.145+style*.019));
    float speed=pow(age,1.23);
    float gust=.91+.27*sin(clock*.62+position.z*.045)+.15*cos(clock*1.16+position.x*.074);
    vec2 breeze=windDir*gust*(1.12+lift*.43)*(speed*.55+age*age*age*.83);
    vec3 p=position+vec3(breeze.x+sin(8.*age+smoke.y*8.+clock*.51)*age*.82,
       speed*lift*(.82+.15*sin(clock*.52-smoke.x*3.1))+(smoke.z-.4)*age*1.13,
       breeze.y+cos(age*11.+smoke.z*10.+clock*.34)*age*1.22);
    float radius=.93+(4.4+lift*.08)*speed;
    ventShape=vec2(0.);
    if(ventField.w>.2){
     float open=ventField.z,phase=ventField.w-.81,beat=.82+.17*sin(clock*.65+phase*3.7);
     vec2 prevailing=vec2(cos(phase),-sin(phase));
     // Low vapor bends through the sheltered bed and rises as a narrow jet.
     // Farther up it couples to the wider flow and breaks into slower wisps.
     float cool=smoothstep(.13,.93,age),jet=pow(age,1.15);
     vec2 field=mix(ventField.xy,prevailing,.68*cool);
     float carry=(.65*jet+.52*age*age*age)*(1.1+lift*(.56+.14*open));
     vec2 shear=vec2(field.y,-field.x)*sin(age*9.2+smoke.y*6.283+clock*(.334+open*.052));
     vec2 drift=field*carry*beat+shear*(.21+lift*.041)*cool;
     float rise=lift*jet*(.87+.113*sin(clock*.47+phase*5.2+smoke.y*.93));
     float churn=(smoke.z-.48)*(.28+1.25*cool)*age;
     p=position+vec3(drift.x,rise+churn,drift.y);
     float neck=smoothstep(.015,.316,age),fan=smoothstep(.19,.99,age);
     radius=mix(.36,.96,neck)+(3.31+1.16*open+lift*.072)*jet+(.39+.46*open)*fan;
     ventShape=vec2(.68+.44*neck,.098*(1.-open)+.034*neck);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);float d=max(.1,-mv.z);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(radius*pixels*projectionMatrix[1][1]/d,1.,230.);
    v=vec4(age,smoke.y,smoke.z,style);
    v.w+=.1*smoothstep(302.,463.,d);
   }`,
  fragmentShader:`varying vec4 v;varying vec2 ventShape;
  void main(){vec2 q=(gl_PointCoord-.5)*2.;
    float r=length(q*(vec2(1.,.74-ventShape.y)));
    float b=sin(q.x*4.72+q.y*4.53+v.y*12.)*.11+sin(q.y*11.3-q.x*8.81+v.z*22.2)*.046;
    float e=sin(q.y*7.8+v.y*12.1+sin(q.x*8.1+v.x*17.5)*.76)*.18;
    float a=(1.-smoothstep(.01,.93,r+b+e))*(1.-smoothstep(.52,1.,v.x))*(.61+.39*smoothstep(0.,.12,v.x));
    a*=.72+.28*abs(sin(v.y*15.2+q.x*2.4));
    a*=1.-(fract(v.w)*9.999);
    vec3 feed=mix(vec3(.95,.874,.74),vec3(.804,.842,.898),step(.5,floor(v.w)));
    gl_FragColor=vec4(feed,a*.098*(ventShape.x>0.?ventShape.x:1.));
   }`
 });
 const clouds=new T.Points(g,m);clouds.name='Advected world-space fumarole plumes';clouds.renderOrder=4;group.add(clouds);
}
// This narrow real vent aperture uses its own depth-tested layers. The
// common cone would lie inside the opaque rim at ordinary chase height.
export function createEnvironment({THREE:T,renderer,scene,low,zone}){
 const size=new T.Vector2(),artSky=aridSky({THREE:T,scene,low,zone},true);
 sulphurSky(scene);
 plumeWind.value=new T.Vector2(.89,.28);
 return {overrideSky:true,update({s,time,camera,origin,weight=1,sharedLightPaths=false}){fallbackShafts.volcanic.value=weight;artSky.update({camera,origin,time,weight});weatherClock.value=time-(zone?.t0??0)/21;plumeTime.value=time;renderer.getDrawingBufferSize(size);plumePixels.value=size.y;
  const phi=regionalWindAngle(s);
  plumeWind.value.set(Math.cos(phi),-Math.sin(phi));
 }};
}
function poolMesh(ctx,site){
 const {T,group,B,R,start,ground,low,nozzles,basinMaps}=ctx;
 const u=site.at-start,x=site.x,center=ground(u,x,1.24);
 const N=low?27:55;
 const uniforms={t:plumeTime,rimProfile:{value:null},saltTone:{value:site.v}};
 basinMaps.push({center,uniforms});
 const ripples=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
  vertexShader:`varying vec2 v;varying vec3 p,q;void main(){v=uv;q=position;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 p,q;uniform float t,saltTone;uniform sampler2D rimProfile;
  float heatWave(vec2 u,vec2 axis,float wave,float rate){return sin(dot(u,axis)*wave+t*rate);}
  void main(){
   vec3 aim=normalize(cameraPosition-p);
   float dist=length(cameraPosition-p),r=length(v);
   float wakeA=heatWave(q.xz,vec2(.93,.37),3.48,.57);
   float wakeB=heatWave(q.xz,vec2(-.36,.93),1.95,-.96);
   float wakeC=heatWave(q.xz,vec2(.21,-.98),7.8,1.14);
   float wakeD=heatWave(q.xz,vec2(-.8,.6),11.55,-1.);
   float curl=.41*wakeA+.28*wakeB+.15*wakeC+.16*wakeD;
   float shallow=smoothstep(.39,.95,r+.048*curl);
   float ripple=1.-smoothstep(.035,.31,length(fwidth(q.xz)));
   float jitter=.43+.57*ripple;
   vec3 n=normalize(vec3(.008*wakeA+.014*wakeB+jitter*.007*wakeC,1.,.011*wakeB-.007*wakeA-jitter*.009*wakeD));
   vec3 refl=reflect(-aim,n);
   vec3 macroView=reflect(-aim,vec3(0.,1.,0.));
   float side=atan(macroView.z+n.z*.51,macroView.x+n.x*.51)*.159154943+.5;
   vec3 l=texture2D(rimProfile,vec2(fract(side),.5)).rgb*.54;
   l+=texture2D(rimProfile,vec2(fract(side-.008),.5)).rgb*.23;
   l+=texture2D(rimProfile,vec2(fract(side+.008),.5)).rgb*.23;
   float ang=macroView.y/max(.01,length(macroView.xz)),h=l.r*1.44-.21;
   float slopeBlur=.059+.043*shallow+.014*abs(curl);
   float revealed=smoothstep(h-slopeBlur,h+slopeBlur,ang);
   vec3 skyline=mix(vec3(.118,.142,.17),vec3(.424,.371,.361),l.g*.88+.12*shallow);
   skyline*=.85+.15*smoothstep(.2,.76,l.b+curl*.08);
   vec3 sky=mix(vec3(.847,.602,.506),vec3(.384,.421,.569),smoothstep(.02,.65,refl.y));
   sky+=vec3(.34,.261,.176)*pow(max(0.,dot(refl,normalize(vec3(.29,.26,-.92)))),38.);
   vec3 world=mix(skyline,sky,revealed);
   float uptake=.86+sin(q.x*2.17+q.z*.83+curl*.21+1.2*sin(q.z*.67-q.x*.19))*.039+cos(q.z*1.88-q.x*.55+sin(q.x*.84)*.69)*.028;
   vec3 deep=mix(vec3(.078,.252,.277),vec3(.132,.372,.385),step(.5,saltTone)*.71);
   vec3 silica=mix(vec3(.719,.631,.429),vec3(.704,.667,.539),step(1.5,saltTone));
   vec3 color=mix(deep,vec3(.28,.49,.47),shallow*.69)*uptake;
   float rim=smoothstep(.79,1.039,r+curl*.049)*.63;
   color=mix(color,silica,rim);
   float fresnel=pow(1.-clamp(dot(aim,n),0.,1.),4.9);
   color=mix(color,world,.12+.43*fresnel*(1.-.33*shallow));
   color+=vec3(.2,.197,.159)*pow(max(0.,dot(refl,normalize(vec3(.29,.26,-.92)))),67.)
    *(.39+.31*curl)*ripple;
   color+=vec3(.045,.063,.045)*ripple*shallow*smoothstep(.48,.89,wakeC*wakeD);
   color=mix(color,vec3(.61,.585,.612),smoothstep(120.,680.,dist)*.68);
   gl_FragColor=vec4(color,1.);
  }`
 });
 const p=[center.x,center.y,center.z],uv=[0,0],idx=[],rim=[[],[],[]];
 for(let i=0;i<N;i++){
  const a=TAU*i/N,si=Math.sin(a),co=Math.cos(a),rq=.96+.043*Math.sin(5*a)+.036*Math.cos(11*a-.32);
  const uu=u+co*site.u*rq+.12*si*site.u,xx=x+si*site.w*rq;
  const node=ground(uu,xx);
  p.push(node.x,center.y+(R()-.5)*.002,node.z);uv.push(rq*si,rq*co);
  rim[0].push(ground(u+(uu-u)*.86,x+(xx-x)*.86,.078));
  rim[1].push(ground(uu,xx,.119));
  rim[2].push(ground(u+(uu-u)*1.17,x+(xx-x)*1.17,.085));
  idx.push(0,i+1,(i+1)%N+1);
 }
 for(let i=0;i<N;i++){
  const j=(i+1)%N,t=.5+Math.sin(i*.5)*.44;
  B.quad(rim[0][i],rim[0][j],rim[1][j],rim[1][i],t>.5?0xc9a975:0xd4b67f,'concrete');
  B.quad(rim[1][i],rim[1][j],rim[2][j],rim[2][i],t>.5?0xa8a18c:0xb69e7a,'concrete');
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const m=new T.Mesh(g,ripples);m.name='Blue thermal water / '+site.name;group.add(m);
 for(let i=0;i<4;i++){
  const a=.41+i*1.62;
  const o=ground(u+site.u*Math.cos(a)*.76,x+site.w*Math.sin(a)*.86,1.16);
  o.y=Math.max(center.y+.11,o.y);
  nozzles.push({p:o,style:i%2,lift:7.6+R()*12.5});
 }
}

function* modelSkyline(ctx){
 const {T,group,low,road,ground,basinMaps}=ctx,N=low?128:256;
 const radius=[11,17,26,39,53,71,94,128,179,258,361];
 for(const {center,uniforms} of basinMaps){
  const max=new Float32Array(N).fill(-.21),tone=new Float32Array(N).fill(.25),near=new Float32Array(N).fill(.3);
  function see(bin,d,y,c){
   const slope=(y-center.y)/Math.max(5,d);
   if(slope>max[bin]){max[bin]=slope;tone[bin]=c;near[bin]=Math.min(1,d/290);}
  }
  // 360-degree silhouette is queried from the real terrain plus already-built
  // rock vertices. It's baked once for this basin, then sampled in world
  // direction per ripple; it cannot pop on a floating-origin shift.
  for(let i=0;i<N;i++){
   if(i>0&&i%11===0)yield;
   const a=(i+.5)*TAU/N-Math.PI,co=Math.cos(a),sn=Math.sin(a);
   for(const d of radius){
    const x=center.x+d*co,z=center.z+d*sn,s=-z;
    const g=ground(s,x-road(s,0).x);
    see(i,d,g.y,.35+.1*Math.sin(d*.074)+.18*Math.cos(a*2.41));
   }
  }
  const rocks=[];group.traverse(o=>{if(!o.isPoints&&(o.name.includes('Black Glass Road')||o.name.includes('Igneous / ash')))rocks.push(o);});
  for(const o of rocks){
   const p=o.geometry?.attributes?.position,col=o.geometry?.attributes?.color;
   if(!p||!col)continue;
   const step=low?3:2;
   for(let i=0;i<p.count;i+=step){
    if(i>0&&i%(step*1500)===0)yield;
    const dx=p.getX(i)-center.x,dz=p.getZ(i)-center.z,r=Math.hypot(dx,dz);
    if(r<7||r>810)continue;
    const y=p.getY(i),h=(y-center.y)/r;
    if(h<-.18)continue;
    let j=Math.floor((.5+Math.atan2(dz,dx)/TAU)*N);j=(j+N)%N;
    if(h<max[j]-.033)continue;
    const c=Math.sqrt(Math.max(0,.25*col.getX(i)+.49*col.getY(i)+.26*col.getZ(i)));
    see(j,r,y,c);if(r>38){see((j+1)%N,r,y-.056*r,c);see((j-1+N)%N,r,y-.056*r,c);}
   }
   yield;
  }
  const bytes=new Uint8Array(N*4);
  for(let i=0;i<N;i++){
   const j=(i+1)%N,k=(i+N-1)%N;
   const h=.78*max[i]+.11*(max[j]+max[k]);
   bytes[i*4]=Math.round(255*clamp((h+.21)/1.44,0,1));
   bytes[i*4+1]=Math.round(255*clamp(tone[i],0,1));bytes[i*4+2]=Math.round(255*near[i]);bytes[i*4+3]=255;
  }
  const tex=new T.DataTexture(bytes,N,1,T.RGBAFormat);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true;
  uniforms.rimProfile.value=tex;
 }
}
function warning(ctx,u,side,site,w=4.31,h=1.22,y=3.28){
 const {T,B,ground,R,signs}=ctx;
 const f=frame(T,ground(u,side*(8.1+R()*1.2),.012),side*-.15,(R()-.5)*.12);
 for(const x of [-w*.27,w*.27]){
  B.box(f,x,y*.36,0,.147,y*1.29,.161,0x5f5148,'oxide');
  B.box(f,x,.031,0,.41,.53,.461,0x84817d,'concrete');
 }
 signPanel(T,B,signs,f,0,y,.092,w,h,'#b79858',site.name,site.caption,true);
}
const CN={survey:'火山监测站',steam:'地热蒸汽柱',cone:'渣锥群',pool:'硅华热水池',pipe:'失效的热交换线',rift:'玄武岩裂谷',stream:'旧熔岩流'};
spec.landmarks=[
 ...landmarks.map(x=>({km:x.at/1000,title:CN[x.kind]+' · '+x.name})),
 {km:37.283,title:'裂谷台阶 · 火山灰中斜出岩脉'},
 {km:47.316,title:'冷灰原 · 凝固的绳状熔流'},
 {km:50,title:'冷灰谷 · 黑色熔流崖'},
 {km:54.520,title:'冷灰原 · 风蚀的火山灰塌口'},
 {km:60.956,title:'火山锥群 · 渣谷余热'},
 {km:75,title:'换热走廊 · 熔岩断层'},
 {km:103.718,title:'枯烟丘 · 裂隙玄武岩岸'}
].sort((a,b)=>a.km-b.km);
// At the Black Glass valley bend, the jointed cores stand in the same
// old lava flow. The dark toe rises from scree, exposes a thin buried scarp,
// then rolls into the far ash. Continuous support preserves the old road.
function* erodedFlowShelf(ctx,u,x,spread,high){
 const {B,ground,low,start}=ctx,run=spread+13.9,n=Math.ceil(run/(low?4.08:2.19));
 const sections=[[-3.41,-.34],[-2.17,-.07],[-1.11,.084],[-.08,.205],[.88,.349],
  [1.63,.68],[2.41,.824],[3.62,.94],[5.69,.658],[8.44,.369],[11.59,.091],[14.09,-.27]];
 const shades=[0x666471,0x726c76,0x695b66,0x766772,0x615761,0x5f5965,
  0x6b616d,0x756971,0x685f6a,0x746b78,0x665d6b];
 let previous=null;
 for(let j=0;j<=n;j++){
  if(j&&j%8===0)yield;
  const f=j/n,t=u+run*(f-.5),s=start+t,sideW=2.22*Math.sin(f*8.68+1.41)+1.28*Math.sin(s*.139+.41);
  const lengthFade=ease(0.,.18,f)*(1-ease(.821,1.,f));
  const runup=(.85+.49*Math.sin(f*11.3+.5)+.213*Math.cos(f*30.4+.7))*lengthFade;
  const baseH=(1.09+Math.min(high,7.315)*.301)*runup;
  const row=sections.map(([v,y],i)=>{
   const scarp=.52*Math.sin(s*.427-v*.68+i*.433)+.68*Math.cos(s*.163+v*.326+i*.87);
   const near=Math.max(8.41,x+sideW+v*(.95+.215*Math.cos(f*6.1))+scarp*.55);
   const cut=(1-ease(.18,.56,Math.abs(Math.sin(s*.108+1.03-v*.11))))*ease(0,2.77,v)*(1-ease(6.,12.3,v));
   const H=y*baseH-.28*(1-lengthFade)+lengthFade*(.148*scarp-.59*cut*runup);
   return ground(t+.13*v*Math.sin(s*.076+1.14),near,H);
  });
  if(previous)for(let i=0;i<row.length-1;i++){
   const ch=Math.sin(s*.236+1.382*i)>.74&&i>2&&i<8;
   const y=ch?shades[(i+2)%shades.length]:shades[i];
   B.quad(previous[i],row[i],row[i+1],previous[i+1],y,'basalt');
  }
  previous=row;
 }
}
// Roadside cinder flows are broad tilted exposures rather than cut rows of
// regular basalt pillars. Keep this family out of the signed cone/vent areas
// and off the separately authored younger welded fan around kilometre 61.
function cinderExposure(center,spread){
 if(center>=60555&&center<=61490)return false;
 return !landmarks.some(site=>Math.abs(site.at-center)<83+spread*.29);
}
function cinderScarp(s,center,span,side){
 const f=(s-center)/span+.5,phase=center*.0351+side*.73;
 const fade=ease(0,.199,f)*(1-ease(.814,1.,f));
 const turn=1.68*Math.sin(f*7.2+phase)+.68*Math.cos(s*.084+phase-.69);
 const run=fade*(.78+.21*Math.cos(f*6.51+phase)+.15*Math.sin(f*18.9-.31*phase));
 return {fade,turn,run};
}
function* cinderBed(ctx,u,x,spread,high,hues){
 const {B,ground,low,start}=ctx,e=Math.sign(x),span=spread+10.8,center=start+u;
 const rows=Math.ceil(span/(low?6.78:4.57));
 // Foot, convex ash ramp, buried scarp, fractured crown, and lee apron.
 const section=[[-5.63,-.33],[-3.62,-.02],[-2.15,.19],[-.11,.414],[1.34,.721],
  [2.22,.84],[3.68,.91],[5.84,.746],[8.74,.382],[11.79,-.26]];
 let prev=null;
 for(let i=0;i<=rows;i++){
  if(i&&i%6===0)yield;
  const q=i/rows,d=u+span*(q-.5),s=start+d,p=cinderScarp(s,center,span,e);
  const width=.98+.235*Math.cos(s*.07+center*.02);
  const grade=(.79+.54*high)*p.run,gap=Math.sin(13.3*q+center*.041+.19*Math.sin(q*51));
  const lip=1-ease(.069,.49,Math.abs(gap));
  const row=[];
  for(const [j,[v,y]] of section.entries()){
   const wear=.17*Math.sin(s*.18+j*.92)+.244*Math.cos(s*.092+j*.37+center*.02);
   const delta=v*width+p.turn+wear;
   const step=lip*(ease(-1.,2.5,v)*(1-ease(4.7,10.1,v)))*(.22+.137*high);
   const fY=y*grade+p.fade*(wear-step)-.47*(1-p.fade);
   row.push(ground(d+.183*v*Math.sin(center*.041+s*.018),e*Math.max(7.83,Math.abs(x)+delta),fY));
  }
  if(prev)for(let j=0;j<section.length-1;j++){
   const glaze=j<3?.56:.30,t=(gap>.55&&j>1&&j<7)?.32:glaze;
   const color=mixGround(hues[(j+1)%hues.length],j<3||j>6?0x746e77:0x49454d,t);
   if(e<0)B.quad(prev[j+1],row[j+1],row[j],prev[j],color,'basalt');
   else B.quad(prev[j],row[j],row[j+1],prev[j+1],color,'basalt');
  }
  prev=row;
 }
}
function cinderJoint(ctx,{u,x,spread,high,s,l,j,k,n,seat,az,tilt,d,points,heights,h,hues}){
 const {T,B,ground,start}=ctx,e=Math.sign(x),center=start+u,a=start+s;
 const p=cinderScarp(a,center,spread+10.8,e),q=(j+.5)/n;
 const tide=.53*Math.sin(a*.281+k*.94+center*.031)+.47*Math.cos(a*.115-k*.681+center*.014);
 if(tide<(k===0?.16:k===1?-.12:-.434)||p.fade<.13)return;
 const trough=.33*Math.sin(a*.081+k*.89+center*.027);
 const localX=Math.max(8.58,Math.abs(l)+p.turn*.57+tide*.86+trough);
 const baseHeight=(.79+.54*high)*p.run*(.49+.095*k);
 const o=ground(s+.46*tide,e*localX,seat+baseHeight-.07);
 const f=frame(T,o,az+.21*Math.sin(j*.81)+tide*.37,tilt+e*(.16+.083*tide));
 const prominence=(.67+.24*p.fade)*(.58+.36*ease(.13,.79,tide));
 const top=Math.min(high*.67,6.38,Math.max(1.13,h)*prominence+.31+(.18*k));
 const dip=(.58+.25*Math.cos(7.6*q+.333*k))*e;
 const base=[],cut=[],face=[];
 for(let i=0;i<6;i++){
  const a1=points[i]+.17*Math.sin(a*.192+i*1.13),r=d*(1.01+.173*Math.sin(center*.091+a*.34+i*3.19));
  const z=r*Math.sin(a1),x=r*Math.cos(a1);
  const sh=top*(.71+.19*heights[i]/Math.max(.47,h)+.143*Math.cos(a1-dip))+.18*Math.cos(i*1.39+a*.096);
  const sc=top*.47+(.2+.08*k)*Math.sin(a1+i*.81);
  base.push(f(x*1.17,-.58,z*1.17));
  cut.push(f(x*1.08+.11*sc*dip,sc,z*.98+.271*sc));
  face.push(f(x*.75+.36*sh*dip,sh,z*.826+.343*sh));
 }
 const cap=f(.22*top*dip,top*.95,.34*top);
 for(let i=0;i<6;i++){
  const j=(i+1)%6,h0=hues[(i+k)%hues.length],h1=hues[(i+k+2)%hues.length];
  const c=mixGround(h0,0x4a434b,.17+.092*(i%3)),l=mixGround(h1,0x7b727a,i%3===0?.26:.11);
  B.quad(base[j],base[i],cut[i],cut[j],c,'basalt');
  B.quad(cut[j],cut[i],face[i],face[j],h0,'basalt');
  B.tri(face[j],face[i],cap,l,'basalt');
 }
}
function* drawColumns(ctx,u,x,spread,high,variant,hues=basalt[0]){
 const {T,B,R,ground,low}=ctx,side=Math.sign(x);
 const n=low?Math.ceil(spread/2.9):Math.ceil(spread/1.76),width=low?2.14:1.52;
 const bed=side>0&&variant===1&&ctx.start===18048;
 const scoria=variant===5&&cinderExposure(ctx.start+u,spread);
 if(bed)yield* erodedFlowShelf(ctx,u,x,spread,high);
 if(scoria)yield* cinderBed(ctx,u,x,spread,high,hues);
 for(let j=0;j<n;j++)for(let k=0;k<(low?2:3);k++){
  if(j>0&&j%6===0&&k===0)yield;
  const s=u-spread*.5+spread*j/n+(R()-.5)*1.6;
  const l=x+side*(k*width*1.54+(j%2)*width*.7+(R()-.5)*width*.54);
  const h=Math.max(.47,high*(.29+.68*R())*(.68+k*.33)*(.74+.26*Math.sin(j*.78)));
  const seat=-.73-.41*R(),az=variant*.423+j*.066+R()*.18,tilt=side*(R()-.19)*.113;
  const points=[],heights=[];
  const d=width*(.44+.67*R()),twist=(R()-.5)*.27;
  for(let a=0;a<6;a++){points.push(a*TAU/6+twist);heights.push(h*(.91+.17*R()));}
  if(scoria){
   cinderJoint(ctx,{u,x,spread,high,s,l,j,k,n,seat,az,tilt,d,points,heights,h,hues});
   continue;
  }
  const t=ground(s,l,seat),f=frame(T,t,az,tilt);
  // Consume the same random sequence even for cracked-away cells; rock,
  // road posts, and flora beyond this one sheet retain their old seeds.
  if(bed){
   const a=s+(ctx.start??0),wobble=.57*Math.sin(a*.408+k*.745)+.43*Math.cos(a*.163-k*.73);
   const f0=(j+.5)/n,env=.18+.82*ease(0.,.27,f0)*(1-ease(.72,1.0,f0));
   if(wobble<(k===0?.24:k===1?-.32:-.7))continue;
   const base=ground(s+.267*Math.sin(a*.201+k), Math.max(8.54,l+.83*wobble+.27*k*Math.cos(a*.63)),seat+.19);
   const form=frame(T,base,az+.47*Math.sin(j*.9+k),tilt+.137+.14*wobble);
   const topH=Math.min(3.79,h)*(.36+.22*k+.19*wobble)*env+.33+.22*k;
   const qa=[],qm=[],qb=[];
   for(let j0=0;j0<6;j0++){
    const t=points[j0]+.104*Math.sin(a*.29+j0*.89+k),r=d*(.94+.21*Math.sin(a*.318+j0*3.21+k));
    const e1=Math.cos(t)*r,e2=Math.sin(t)*r,dip=.32+.35*Math.sin(a*.16+j0*.914+k*.93),top=topH*(.64+.36*heights[j0]/Math.max(.47,h))+.246*dip;
    qa.push(form(e1*1.19,-.51,e2*1.17));qm.push(form(e1*.973+.075*top,top*.53,e2*1.04+.11*top));
    qb.push(form(e1*.81+.327*top,top,e2*.83+.24*top));
   }
   const c=[0x52515f,0x625a68,0x6e6069,0x5d5562,0x6a6270,0x5e5864];
   const dome=form(.227*topH,topH*.86,.202*topH);
   for(let j0=0;j0<6;j0++){
    const j1=(j0+1)%6,k0=(j+j0+k)%c.length;
    B.quad(qa[j1],qa[j0],qm[j0],qm[j1],c[k0],'basalt');
    B.quad(qm[j1],qm[j0],qb[j0],qb[j1],c[(k0+1)%c.length],'basalt');
    B.tri(qb[j1],qb[j0],dome,c[(k0+3)%c.length],'basalt');
   }
   continue;
  }
  const colors=[hues[j%hues.length],hues[(j+1)%hues.length],hues[(j+3)%hues.length],hues[(j+5)%hues.length]];
  for(let a=0;a<6;a++){
   const b=(a+1)%6,s1=Math.sin(points[a])*d,c1=Math.cos(points[a])*d,s2=Math.sin(points[b])*d,c2=Math.cos(points[b])*d;
   const b1=f(c1,-.41,s1),b2=f(c2,-.41,s2),n1=f(c1*.95,heights[a]*.68,s1*.95),n2=f(c2*.95,heights[b]*.68,s2*.95);
   const t1=f(c1*.89,heights[a],s1*.89),t2=f(c2*.89,heights[b],s2*.89);
   B.quad(b2,b1,n1,n2,colors[(a+1)%4],'basalt');
   B.quad(n2,n1,t1,t2,colors[a%4],'basalt');
   B.tri(t2,t1,f(twist*.21,h*(1.02+.05*Math.sin(j*.83)),twist*.31),colors[2],'basalt');
  }
 }
}
function shingle(ctx,u,x,r,light=false){
 const {T,B,R,ground,low}=ctx,b=ground(u,x,-.15*r),hues=light?[0xb6a88c,0xbeb395,0xb5a68b,0xb8a686,0xbdb49e]:basalt[R()>.6?1:0];
 profileRock(T,B,b,r,r*(.3+R()*.66),r*(.53+R()*.82),R,{type:'shale',hues,edges:low?5:6,yaw:R()*TAU,strength:.78,look:light?'stone':'basalt'});
}
function surveyCamp(ctx,u,site){
 const {T,B,R,ground,signs,low}=ctx,e=site.side,idx=Math.floor(site.at/5100)%4;
 const f=frame(T,ground(u,e*(17+idx*2.4),.215),-.48*e,.014),oxide=0x615653,stone=0x857f7a,beige=0xb6a588,aqua=0x63817a;
 const b=(x,y,z,dx,dy,dz,c,k='concrete')=>B.box(f,x,y,z,dx,dy,dz,c,k);
 b(0,-.55,-.32,14,1.39,12.2,stone);
 const deck=-.03,tube=2.29;
 // Squared door hub with two barrel-vaulted welded wings, not another garage.
 b(-.92,1.37,-.29,2.77,2.94,4.83,beige);
 for(const d of [-1,1]){
  const o=f(d*4.41,deck,0),g=frame(T,o,-.48*e,-.034*d);
  for(let i=0;i<13;i++){
   if(i===2&&d<0&&idx!==1)continue;
   const a=TAU*.5*i/13,c=TAU*.5*(i+1)/13;
   const p=theta=>[Math.cos(theta)*tube,Math.sin(theta)*tube];
   const [ax,ay]=p(a),[bx,by]=p(c);
   B.quad(g(ax,ay,-3.65),g(bx,by,-3.65),g(bx,by,2.67),g(ax,ay,2.67),i%3?beige:0xa69b89,'oxide');
   if(i!==5)B.tri(g(ax,ay,2.671),g(bx,by,2.671),g(0,0,2.671),i%4?0xa79d8f:0x8e8479,'oxide');
   B.tri(g(bx,by,-3.651),g(ax,ay,-3.651),g(0,0,-3.651),stone,'concrete');
  }
  B.box(g,0,.96,2.754,1.23,1.66,.181,aqua,'oxide');
  B.box(g,-.005,1.41,2.86,.773,.421,.011,0x496465,'glass');
  B.box(g,.052,.748,2.883,.104,.075,.031,beige,'oxide');
  B.box(g,-.022,-.078,3.13,1.67,.178,.631,stone,'concrete');
 }
 b(-.87,1.02,2.17,1.14,2.1,.172,0x595652,'oxide');
 b(-.87,1.42,2.271,.843,.576,.023,aqua,'glass');
 for(let j=0;j<6;j++)b(0,.88+j*.213,-2.77,1.17,.105,.092,oxide,'oxide');
 signPanel(T,B,signs,f,-.56,3.28,2.61,5.33,1.02,'#4d6660',site.name,site.caption);
 const inF=frame(T,ground(u+9,e*(25+idx*1.9),.37),.42*e,.083*e);
 const h=6.1+1.47*idx;
 for(const d of [-1,1]){
  B.beam(inF(d*1.41,-.63,-.74),inF(d*.39,h,.11),.089,0x6a6665);
  B.beam(inF(d*1.11,-.59,.87),inF(d*.37,h,.11),.083,0x6a6665);
  for(let k=0;k<5;k++){
   const a=k/5,b=(k+1)/5;B.beam(inF(d*(1.41-a),h*a,-.74+a*.85),inF(-d*(1.41-b),h*b,-.74+b*.85),.051,oxide);
  }
 }
 B.beam(inF(0,h,-.02),inF(0,h+4.18,-.02),.047,oxide);
 for(let k=0;k<4;k++)B.beam(inF(-.61,h+.97+k*.63,.02),inF(.61,h+.97+k*.63,.02),.031,0x898582);
 const dish=frame(T,inF(0,h-.078,1.01),-.827,.41);
 let last=[];
 for(let j=0;j<6;j++){
  const vs=[],n=low?10:18,r=(j+.1)*.413;
  for(let k=0;k<n;k++){
   const a=k*TAU/n,p=dish(r*Math.cos(a),r*Math.sin(a),r*r*.118);vs.push(p);
  }
  if(j)for(let k=0;k<n;k++)B.quad(last[k],last[(k+1)%n],vs[(k+1)%n],vs[k],j%2?0xa19384:0xb9ae9d,'oxide');
  last=vs;
 }
 B.beam(dish(0,0,-.17),dish(0,0,1.03),.043,oxide);
 B.box(dish,0,0,1.109,.326,.274,.347,beige,'oxide');
 parkedTruck(T,B,ground(u+19,e*10.4,-.021),-.37*e,0x7b8274,R);
 warning(ctx,u-25,e,{name:'GEOTHERMAL',caption:'AREA / ROAD OPEN'},3.97,1.26,3.26);
}
function manifold(ctx,u,site){
 const {T,B,R,road,ground,signs}=ctx,e=site.side;
 const f=frame(T,ground(u,e*26,.36),-.22*e,-.035*e);
 const iron=0x625552,seg=0x97a39e,oxide=0x745147,old=0x8e8b82;
 for(let k=0;k<4;k++){
  const x=-7.9+5.21*k,g=frame(T,f(x,0,-1.71),-.27*e,.075*(k%2-.4));
  B.box(g,0,-.21,0,3.95,.68,6.11,0x776f69,'concrete');
  B.beam(g(0,1.65,0),g(0,5.73+.19*k,0),1.31,seg,'oxide',14,true,1.28);
  B.beam(g(0,1.24,0),g(0,1.65,0),1.08,old,'oxide',14,true,1.31);
  B.beam(g(0,5.73+.19*k,0),g(0,6.08+.19*k,0),1.28,old,'oxide',14,true,.81);
  for(const h of [1.75,2.82,4.23,5.72])B.beam(g(0,h-.041,0),g(0,h+.042,0),1.34,oxide,'oxide',13);
  for(const j of [-1,1])B.beam(g(j*.69,-.49,0),g(j*.69,1.56,0),.183,iron);
  for(let j=0;j<15;j++)B.box(g,-1.027,1.57+j*.287,.884,.348,.067,.08,iron,'oxide');
  B.beam(g(-1.19,1.29,.88),g(-1.19,5.93,.88),.052,iron);
  B.beam(g(-.84,1.29,.88),g(-.84,5.93,.88),.052,iron);
  B.beam(g(0,5.89+.19*k,.11),g(0,7.09+.19*k,.11),.29,old,'oxide',9,true);
  B.beam(g(0,7.066+.19*k,.11),g(-.77,7.066+.19*k,.11),.28,oxide,'oxide',9,true);
 }
 const l=frame(T,road(u+19,0,.041),-.36*e,.012);
 const h=7.6;
 for(const side of [-1,1]){
  for(const z of [-1.47,1.47]){
   B.box(l,side*9.73,.2,z,1.59,2.24,1.27,0x8a8274,'concrete');
   B.beam(l(side*9.73,-1.47,z),l(side*9.73,h,z),.169,old,'oxide',5);
   B.beam(l(side*9.73,4.05,z),l(side*7.59,h,z),.101,iron);
  }
  const near=side*2.9,dir=side*(14+R()*13);
  for(const z of [-.64,.64]){
   B.beam(l(dir,h-.3,z),l(near,h-.3,z),.343,seg,'oxide',12,true);
   B.beam(l(near,h-.3,z),l(near-side*1.6,h-.63,z+.11),.341,old,'oxide',12,true);
   for(let j=0;j<6;j++){const x=near+side*(1+j*2.2);
    B.beam(l(x-.051,h-.3,z),l(x+.051,h-.3,z),.397,oxide,'oxide',11);
   }
  }
 }
 B.beam(l(-11,h-.73,-1.41),l(11,h-.73,-1.41),.12,iron,'oxide',4);
 B.beam(l(-11,h-.73,1.41),l(-.58,h-.73,1.41),.12,iron,'oxide',4);
 B.beam(l(1.16,h-.68,1.41),l(11,h-.73,1.41),.12,iron,'oxide',4);
 signPanel(T,B,signs,f,1.39,3.77,2.98,6.81,1.3,'#52625d',site.name,site.caption);
 warning(ctx,u-29,e,{name:'STEAM LINE',caption:'NO SHOULDER'});
 parkedTruck(T,B,ground(u-4,e*13.2,.05),.51*e,0x5e6665,R);
}
// The point sources are seeded in the real crater mouth. Close to the
// surface the vapor bends down the local slope; once clear of the cut it
// mixes back toward the field's prevailing wind from immutable route metres.
function ventTerrainStream(road,ground,u,x,at){
 const theta=regionalWindAngle(at);
 const wx=Math.cos(theta),wz=-Math.sin(theta),rx=road(u).x,y=ground(u,x).y;
 const h=(dx,dz)=>ground(u-dz,x+dx+rx-road(u-dz).x).y-y;
 const gx=(h(7.,0)-h(-7.,0))/14.,gz=(h(0,7.)-h(0,-7.))/14.;
 const left=[-wz,wx],right=[wz,-wx],wall=(ax,az)=>Math.max(
  .71*h(11.0*ax,11.0*az),.42*h(24.0*ax,24.0*az),.31*h(40.0*ax,40.0*az),
  .19*h(76.0*ax,76.0*az),.13*h(119.0*ax,119.0*az)
 );
 const l=wall(...left),r=wall(...right),up=wall(-wx,-wz),lee=wall(wx,wz);
 const walls=[l,r].sort((a,b)=>b-a);
 const valley=ease(.45,3.67,walls[0])*.35+ease(.41,2.83,walls[1])*.25;
 const open=clamp(.984-valley-.275*ease(.341,3.62,up)-.14*ease(.42,3.7,lee),.33,1.);
 const drag=(.45+.46*open),veer=clamp((r-l)*.083,-.34,.34);
 const slope=.71+.34*(1-open);
 const sx=wx*drag-gx*slope+wz*veer,sz=wz*drag-gz*slope-wx*veer;
 return [sx,sz,open,theta];
}
function hotVents(ctx,u,site){
 const {T,B,R,road,ground,nozzles,low,start}=ctx,e=site.side;
 for(let j=0;j<5;j++){
  const s=u-26+j*11.3+(R()-.5)*8.14,x=e*(12+R()*13);
  const o=ground(s,x,-.13),wide=1.18+R()*2.35,high=1.19+R()*1.39,deep=1.3+R()*3.18,yaw=R()*TAU;
  profileRock(T,B,o,wide,high,deep,R,{type:'cone',hues:[0x988475,0xbba98a,0xb3a286,0xbca681,0xcfb47a],edges:low?8:14,yaw});
  const lift=7.1+R()*13.5,mouth=frame(T,o,yaw)(wide*.08,high*.703,-deep*.0464);
  // Keep the separate introduction and the hero pool blend unchanged.
  const ordinary=site.at>2000;
  nozzles.push({p:ordinary?mouth:ground(s,x,1.92),style:j%3===0?0:1,lift,field:ordinary?ventTerrainStream(road,ground,s,x,start+s):null});
  if((site.at===58800||site.at===63730||site.at===106525)&&j!==3)heatSinter(ctx,s,x,j+site.at*.012);
  for(let k=0;k<10;k++){const z=u+33*(R()-.5),r=.17+R()*.6,d=e*(7.6+R()*16);shingle(ctx,z,d,r,true);}
 }
 warning(ctx,u-38,e,site,5.01,1.42,3.16);
}
function* blackRift(ctx,u,site){
 const {R,low}=ctx,e=site.side;
 for(const side of [-1,1])yield* drawColumns(ctx,u+14+R()*14,side*(11.1+R()*3.53),39+R()*16,(side===e?13.9:10.83)+5.83*R(),4,basalt[0]);
 for(let j=0;j<(low?18:45);j++){
  if(j>0&&j%14===0)yield;
  shingle(ctx,u+(R()-.52)*97,e*(7.3+R()*15),.083+R()**2*.9);
 }
 warning(ctx,u-37,e,site,5.16,1.38,3.46);
}
function cinderView(ctx,u,site){
 const {T,B,R,road,ground,low}=ctx,e=site.side;
 for(const [s,x,r,h] of [[u+157,-e*239,123,51]]){
  profileRock(T,B,ground(s,x,-h*.16),r,h,r*1.47,R,{type:'cone',clearOf:road,seatGround:ground,look:'basalt',hues:basalt[R()>.58?2:1],edges:low?16:34,yaw:R()*TAU,lean:.132});
 }
 warning(ctx,u-47,e,site,4.77,1.42,3.47);
}

function* charredRibs(ctx){
 const {T,B,R,road,ground,low,start,length,nozzles}=ctx;
 for(const side of [-1,1]){
  const amp=s=>(side>0?Math.max(sinterRidge(s)*.72,ashValley(s)):Math.max(cleftValley(s),sinterRidge(s)*.34));
  const lo=amp(start),mi=amp(start+length*.5),hi=amp(start+length);
  if(Math.max(lo,mi,hi)<0.009)continue;
  // Lava lobes get a rough obsidian crumple at the toe, then ash deposited
  // across the lee side. These continuous mesh-ribs cover kilometres, while
  // necks, cracks and width are sampled in absolute stage metres.
  const count=Math.ceil(length/(low?9.7:5.11));
  const profile=[[-2.42,-.12],[-1.33,.08],[-.63,.2],[0,.48],[.7,.76],[1.72,.97],[3.61,1.0],[6.39,.86],[8.26,.91],[11.14,.66],[16.37,.53],[22.03,.22],[28.1,-.17]];
  const hues=[0x767180,0x494954,0x4a4c61,0x535465,0x54556b,0x625e6b,0x625a6a,0x656070,0x6f6373,0x82777e,0x817583,0x7f7987];
  let prev;
  for(let j=0;j<=count;j++){
   if(j>0&&j%12===0)yield;
   const u=j/count*length,s=start+u,w=amp(s),s1=Math.sin(s*.024+.159*side),s2=Math.cos(s*.013+s1*.41),s3=Math.sin(s*.072-.81*side);
   const form=(.55+.28*s1+.22*s2)*(.72+.28*Math.sin(s*.037+s2*.61));
   const at=13.67+3.83*s2+2.48*s1;
   const notch=.45+.55*ease(-.61,.49,Math.sin(s*.0172+side*2.17)*.663+.35*Math.sin(s*.063+4.23));
   const rise=(1.96+(8.2+Math.sin(s*.0099)*1.57)*form)*w*notch;
   const base=profile.map(([x,h],i)=>{
    const face=ease(1,5,i);
    const p=Math.max(6.33,at+(x+face*(2.13*s3+Math.sin(s*.089+i*.941)))*(.84+.29*s2));
    const chips=(.17+.095*i)*Math.sin(s*.37+2.31*i)*w;
    return ground(u,side*p,h*rise+.71*chips);
   });
   if(prev&&w>.002)for(let k=0;k<profile.length-1;k++){
    const top=k>=5;
    const eroded=.54*Math.sin(s*.092+k*1.41)+.38*Math.sin(s*.21-k*.96)+.08*Math.cos(s*.66+k*.9);
    const color=top&&eroded>.51?[0x817983,0x8f8284,0x82777e][k%3]:hues[k];
    B.quad(prev[k+1],prev[k],base[k],base[k+1],color,k===0||k>=9?'concrete':'basalt');
   }
   prev=base;
  }
  if(!low)for(let j=0;j<3;j++){
   const u=length*(.15+.28*j)+(R()-.5)*13.13,w=amp(start+u);
   if(w<.16)continue;
   yield* drawColumns(ctx,u,side*(12.62+R()*9.31),10.8+R()*15.3,1.5+R()*4.3,j,basalt[j%2]);
  }
  for(let j=0;j<(low?21:43);j++){
   if(j>0&&j%13===0)yield;
   const u=3+R()*(length-5),w=amp(start+u);
   if(w<.21)continue;
   const r=.092+R()**2.17*(.3+1.18*w);
   shingle(ctx,u,side*(6.81+R()**1.34*11.3+r*1.36),r,R()<.22);
  }
 }
 const lips=[{at:25460,e:1,h:69,r:49,kind:'spire'},{at:50527,e:1,h:92,r:41,kind:'spire'},{at:51372,e:-1,h:85,r:65,kind:'cone'},{at:75490,e:-1,h:89,r:48,kind:'spire'}];
 for(const lip of lips.filter(c=>c.at>=start&&c.at<start+length)){
  const u=lip.at-start,e=lip.e;
  for(let j=0;j<3;j++){
   const h=lip.h*(1-.18*j),x=e*(113+31*j),s=u+j*49;
   profileRock(T,B,ground(s,x,-.21*h),lip.r*(1-.124*j),h,57+R()*22,R,{type:lip.kind,look:'basalt',hues:basalt[(j+1)%3],clearOf:road,seatGround:ground,edges:low?18:28,yaw:.21+R()*.29});yield;
  }
  if(lip.at!==51372){
   const p=ground(u+38,e*(21+R()*13),.61);
   nozzles.push({p,style:1,lift:12.3+R()*10});
  }
 }
}


function clastPlate(ctx,u,x,r,age){
 const {T,B,ground,R}=ctx,e=Math.sign(x),n=5+Math.floor(R()*4),az=R()*TAU,ridge=R()-.5;
 const o=ground(u,x,.006),h=(.14+.49*R())*(.87+.43*age)*Math.min(1.4,Math.sqrt(r));
 const tint=age>.8?[0x5e586b,0x565461,0x716979,0x655e6f]:[0x5c6376,0x636981,0x6d6a76,0x555b6c];
 const top=[],faces=[],base=[];
 const core=ground(u+.2*r*ridge,e*Math.max(5.86,Math.abs(x)+r*(R()-.5)*.66),h*(.86+.19*ridge));
 for(let i=0;i<n;i++){
  const a=TAU*i/n+az,d=r*(.81+.32*R());
  const s=u+Math.sin(a)*d*(.52+age*.59),lx=e*Math.max(5.93,Math.abs(x)+Math.cos(a)*d);
  const rock=ground(s,lx,-.025),dy=h*(.56+.52*R());
  top.push(ground(s+.07*d*Math.sin(a),lx-.08*d*e*Math.cos(a),dy));
  faces.push(ground(s+.035*d*R(),lx,.46*dy));
  base.push(rock);
 }
 for(let j=0;j<n;j++){
  const k=(j+1)%n;
  B.quad(base[j],base[k],faces[k],faces[j],tint[(j+1)%4],'basalt');
  B.quad(faces[j],faces[k],top[k],top[j],tint[(j+2)%4],'basalt');
  B.tri(core,top[k],top[j],tint[j%4],j%5===4?'glass':'basalt');
 }
}
function* ropeExtrusion(ctx,u,x,L,W,h,skew){
 const {B,ground,low}=ctx,e=Math.sign(x),U=Math.abs(x),rows=low?18:31,rays=low?7:12,lowLip=.31+skew*.27;
 let past=null;
 for(let i=0;i<=rows;i++){
  if(i>0&&i%9===0)yield;
  const t=i/rows,shape=Math.sin(Math.PI*t)**.64,taper=.57+.43*shape;
  const realS=u+L*(t-.5),row=[];
  for(let j=0;j<=rays;j++){
   const a=j/rays,v=2*a-1,q=1-Math.abs(v)**2.1;
   const phlo=TAU*(t*3.2+skew*.13*Math.sin(9.6*t)+.38*v*v+.13*v);
   const rip=(.14+.55*(.5+.5*Math.sin(phlo))**3)*shape;
   const y=(h*(.29*shape+q*(rip+.31*shape))*(.72+.28*Math.sin(t*18+v*.71)))+lowLip*.15;
   const xs=U+W*v*taper+W*(.169*Math.sin(t*7.3+skew)+.091*Math.sin(t*22.2));
   row.push(ground(realS+L*.085*(v*v-.5)*shape,e*Math.max(5.91,xs),y*(.75+.25*q)-.07*(1-q)));
  }
  if(past)for(let j=0;j<rays;j++){
   const colors=[0x6c7082,0x565d70,0x575b69,0x666978,0x6f717b,0x51596a],tint=colors[(Math.floor(i*.28)+(j%3===1?0:1))%colors.length];
   B.quad(past[j+1],past[j],row[j],row[j+1],tint,'basalt');
  }
  past=row;
 }
}

function* cooledRopeFan(ctx,u,e){
 const {B,R,ground,low}=ctx,count=low?6:11,n=low?10:17;
 // Distinct lobes are fractured where their cooling ridges meet. Each crown
 // shares its own points with the vertical crust edge and shades with the
 // real world light, rather than painting a repeating wavy texture.
 for(let k=0;k<count;k++){
  if(k>0&&k%2===0)yield;
  const head=u+k*(low?2.33:1.65)+(R()-.5)*.52,hue=k%5,take=R();
  const verts=[];
  for(let i=0;i<=n;i++){
   const p=i/n,shape=Math.sin(Math.PI*p)**.69;
   const xs=7.36+22.2*p+1.94*Math.sin(4.54*p+.16*k)+k*.16;
   const a=head-5.85*shape+1.19*Math.sin(7.6*p+k*.447)+2.82*p*p;
   const h=(.31+shape*(.64+.97*take)+(1-p)*.52)*(1.02+.13*Math.cos(7.8*p+3*R()));
   const d=(.52+.40*R())*(.72+.28*shape),d2=d*(.98+.24*R());
   const xx=e*xs,bank=R()*.034;
   verts.push([
    ground(a-d2*1.05,xx,.02),ground(a-d2*.68,xx+e*.058,.18*h+bank),
    ground(a-d2*.321,xx+e*.07,.46*h+bank),
    ground(a+d*.238,xx,h+bank),
    ground(a+d*.62,xx-e*.061,.67*h+bank),
    ground(a+d*1.07,xx-e*.098,.29*h+bank),
    ground(a+d*1.32,xx-e*.091,.014)
   ]);
  }
  const shades=[0x4d515c,0x626979,0x6c788d,0x5c6579,0x3b4658,0x353c47];
  for(let i=1;i<verts.length;i++)for(let j=0;j<6;j++){
   const a=verts[i-1][j],b=verts[i-1][j+1],c=verts[i][j+1],d=verts[i][j],s=shades[(j+(hue===3?1:0))%shades.length];
   B.quad(a,b,c,d,s,j===2&&k%3===0?'glass':'basalt');
  }
 }
}

function* foothillFragments(ctx){
 const {T,B,ground,road,low,index,start,length,seed}=ctx,at=start+.5*length;
 const near=coldToes(at),late=latePlates(at);
 if(near<.003&&late<.003)return;
 let z=(seed^0xa6a1204d)>>>0;
 const R=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);
 const f={...ctx,R};
 const main=late>.15?1:-1;
 // One shore carries plate fields and broken columns; the other remains open
 // so the terrain is not a bisymmetrical passage repeated across kilometres.
 for(const side of [main,-main]){
  const major=side===main,amount=major?1:.37;
  for(let j=0;j<(low?12:37)*amount;j++){
   if(j>0&&j%10===0)yield;
   const s=length*(.07+.85*R()),e=side*(6.22+(R()**1.7)*10.56);
   const r=(.14+R()**1.68*(2.44*near+2.52*late))*(major?1.03:.83);
   clastPlate(f,s,e,r,late);
  }
  if(near>.06&&major){
   const x=side*(9.43+R()*2.47),w=2.57+R()*3.67;
   for(let j=0;j<(low?2:4);j++){
    const sk=R(),s=length*(.23+j*.19)+10*(R()-.5);
    yield* ropeExtrusion(f,s,x*near+(1-near)*x*1.16,28+R()*35,w*(.46+.54*near),(.39+.88*R())*(.37+.63*near),sk);
   }
  }
  if(late>.29&&major){
   const xs=side*(11.08+R()*3.19),s0=length*(.2+R()*.62),tall=3.2+R()*5.7;
   yield* drawColumns(f,s0,xs,(21.3+R()*24.35)*late,tall*late,index%5,basalt[index%2]);
   if(!low&&R()<.53){
    const u=Math.max(20,s0-31.49),x=side*(26.58+R()*12.7),h=5.5+11.2*R();
    profileRock(T,B,ground(u,x,-.16*h),11.77+R()*6.19,h,18.4+R()*22.26,R,{type:'basalt',hues:basalt[0],clearOf:road,seatGround:ground,look:'basalt',edges:19,yaw:.185*side,lean:.078*side});
    yield;
   }
  }
 }
 for(const lateS of [47316,47366,47402,47469,47885,48112]){
  if(lateS>=start&&lateS<start+length)yield* cooledRopeFan(f,lateS-start,-1);
 }
 const brokenFront=[{at:47317,x:-9.42,r:2.62,h:2.77,l:6.28},{at:47357,x:-14.1,r:5.75,h:3.21,l:12.47},{at:47377,x:-8.98,r:2.19,h:1.58,l:4.32}];
 for(const k of brokenFront)if(k.at>=start&&k.at<start+length){
  const u=k.at-start;
  profileRock(T,B,ground(u,k.x,-.082),k.r,k.h,k.l,R,{type:'basalt',look:'basalt',hues:basalt[0],edges:low?12:20,yaw:.081,lean:-.12});
  yield;
 }
 for(const uabs of [47286,47433,103718,103775,103926,104108]){
  if(uabs<start||uabs>=start+length)continue;
  const u=uabs-start;
  if(uabs<60000){
   yield* ropeExtrusion(f,u,-10.44,77.1,4.29,1.17,.62);
   yield* ropeExtrusion(f,u+33,-17.64,59.48,4.18,1.43,.29);
  }else{
   const e=uabs<103900?1:-1,x=e*10.85;
   yield* drawColumns(f,u,x,32.8+R()*11.35,6.9+R()*4.1,index%3,basalt[0]);
   for(let i=0;i<(low?13:26);i++){if(i>0&&i%9===0)yield;clastPlate(f,u+(R()-.5)*48.16,e*(6.25+R()*5.61),.28+R()**1.4*1.55,1);}
  }
 }
}


function* weldedCinderFans(ctx,seed){
 const {T,B,road,ground,start,length,low,nozzles}=ctx,end=start+length;
 if(Math.max(cinderToe(start),cinderToe(start+length*.5),cinderToe(end))<.01)return;
 let ng=seed^0x59f612bf;
 const R=()=>((ng=(Math.imul(ng,1664525)+1013904223)>>>0)/4294967296),senv={...ctx,R};
 const sediment=[0x84818b,0x787683,0x64636f,0x635867,0x706675,0x55505e,0x626477,0x6d707e,0x7b7e8a,0x828592,0x777984];
 const slope=[[-2.43,-.18],[-.7,.07],[0,.245],[1.61,.50],[2.58,.66],[3.66,.88],[5.23,.91],[8.11,.81],[13.3,.66],[20.8,.42],[30.9,.235],[42.33,-.22]];
 const steps=Math.ceil(length/(low?10.9:6.2));
 let prior=null;
 for(let j=0;j<=steps;j++){
  if(j>0&&j%9===0)yield;
  const u=length*j/steps,s=start+u,w=cinderToe(s);
  const d=Math.sin(s*.025+Math.sin(s*.0062)*1.97),t=Math.cos(s*.018+.41*d),dark=Math.sin(s*.068+1.1*t);
  const lobe=ease(-.37,.88,.44*d+.46*t+.32*dark);
  const thickness=w*(.53+3.99*lobe);
  const center=12.79+2.97*d+3.08*t+(1.-lobe)*3.94;
  const row=slope.map(([dx,h],i)=>{
   const f=Math.sin(s*.085-dx*.142+.51*Math.sin(s*.0157));
   const slot=.57*f+.28*Math.cos(s*.115-i*.712);
   const joint=1.-ease(.151,.596,Math.abs(f));
   const depth=joint*ease(.49,3.27,dx)*(1.-ease(15.57,32.3,dx));
   const x=Math.max(7.46,center+(dx+.79*slot)*(.82+.223*d+.12*lobe));
   return ground(u+(t*.28+dark*.33)*dx*w,-x,h*thickness+w*((.045*i+.31)*slot-1.35*depth)-.97*(1-w));
  });
  if(prior&&w>.012)for(let i=0;i<row.length-1;i++){
   const bg=sediment[i],oxide=Math.sin(s*.061+1.41*i)*.69+.31*Math.cos(s*.17+1.2*i);
   const color=i>=1&&i<=6&&oxide>.78?0x806f7a:bg,kind=i===0||i>7?'talus':'basalt';
   B.quad(prior[i],prior[i+1],row[i+1],row[i],color,kind);
  }
  prior=row;
 }
 // Exposed pieces from the same flow. A handful of triangular, low
 // scoured fans on the leeward side, their forms resolved against ash.
 const fans=[[60685,-13.77,7.03],[60771,-11.9,6.39],[60841,-13.17,7.13],[60895,-14.54,6.83],[61036,-12.86,7.26],[61209,-14.13,5.98],[61410,-15.28,8.11]];
 for(const [s,x,scatter] of fans){
  if(s<start||s>=end)continue;
  yield;
  for(let j=0;j<(low?4:9);j++){
   const size=.26+(1.-j/9)*R()**1.98*1.49,u=s-start+(R()-.5)*18.78,off=Math.min(-8.26-size,x+(R()-.5)*scatter);
   clastPlate(senv,u,off,size,.83);
  }
 }
 for(let j=0;j<(low?13:33);j++){
  if(j>0&&j%11===0)yield;
  const u=8+R()*Math.max(1,length-16),s=start+u,w=cinderToe(s);
  const scoria=.091+(R()**2.44)*1.1*w,d=7.42+3.73*Math.sin(s*.022)*R()+R()**1.35*19.7;
  if(w>.22)clastPlate(senv,u,-Math.max(7.43,d+scoria),scoria,.72);
 }
 // Tiny stranded vents on the lee side of the welded flow. They never form a
 // camera-space curtain. Warm shimmer stays behind the foreground fragments.
 const thermal=[{s:60956,x:-20.71,scale:1},{s:61143,x:-17.62,scale:.83},{s:61376,x:-25.8,scale:.69}];
 for(const site of thermal){
  if(site.s<start||site.s>=end)continue;
  const d=site.s-start,n=low?7:11;
  for(let j=0;j<3;j++){
   const s=d+(j-1)*(.91+R()*3.44),x=site.x+(j-1)*1.6,base=ground(s,x,-.12);
   profileRock(T,B,base,1.13+R()*1.69,site.scale*(.58+R()*.48),1.7+R()*2.23,R,
    {type:'cone',look:'basalt',hues:[0x736171,0x857d8e,0x6e6375,0x877785,0x918283],edges:n,yaw:R()*TAU,lean:(R()-.5)*.29});
   const p=ground(s,x,site.scale*.61);
   nozzles.push({p,style:j===1?0:1,lift:site.scale*(4.3+R()*4.9)});
  }
  yield;
 }
}

function* ashDykes(ctx,seed){
 const {T,B,start,length,low,ground}=ctx,end=start+length;
 if(end<35480||start>39020)return;
 let state=seed^0x166917a9;
 const R=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const deposits=[
  // The principal exposed dyke crosses the slope at an angle to the road.
  // The other exposures are shorter and lie farther up the same side.
  [35962,25.3,38.6,39.1,8.7,.16],[36523,21.8,50.1,47.7,10.26,.54],
  [37283,13.7,58.1,61.4,12.27,.82],[37966,23.3,55.7,44.01,11.17,.32],
  [38529,29.6,40.1,35.5,9.22,.68]];
 for(const [s,ex,spread,run,H,variance] of deposits){
  if(s<start||s>=end)continue;
  const u=s-start,n=Math.ceil(run/(low?4.1:2.51)),top=(k)=>Math.max(.1,
   .56*Math.sin(Math.PI*k)**.79+.44*ease(.03,.51,k))*(.73+.18*Math.sin(k*24.87+variance*2.35)+.13*Math.sin(k*59.43+variance*3.29));
  const layers=[0,.185,.42,.54,.715,.885,1.],hues=[0x625965,0x4e4c58,0x665e69,0x565260,0x494d59,0x625b69],crack=[0x7a686e,0x746779,0x615d68];
  let prev=null;
  for(let j=0;j<=n;j++){
   if(j&&j%7===0)yield;
   const k=j/n,side=2.24*Math.sin(k*7.93+variance);
   const ax=ex+spread*k+side,seg=u+run*(.65*k+.16*k*k-.12)+1.16*Math.sin(k*19.36+variance);
   const fault=ease(.35,.44,k)* (1-ease(.44,.59,k));
   const y=H*top(k)*(1-ease(.87,1.02,k)*.55)*(1.-.36*fault),th=.89+2.43*Math.sin(k*Math.PI)+.67*Math.cos(k*21.17+variance);
   // Use a cross-section normal to the trace, not along it. The old
   // surface is now a measurable rock body rather than a paper-thin blade.
   const l=ground(seg,-Math.max(11.14,ax),-.69-.37*Math.sin(j*.71)),r=ground(seg-1.15*th,-Math.max(11.68,ax+.71*th),-.62);
   const left=[],right=[];
   for(let i=0;i<layers.length;i++){
    const frac=layers[i],h=y*frac;
    const slip=frac**1.66*(.23+.28*Math.sin(k*6.8+variance))*h;
    const slant=(-.16+.18*Math.sin(7*k+variance))*h;
    const chip=(Math.sin(k*57.31+i*.994+variance)+.58*Math.cos(k*115.43+i*.817))*(.19+.69*frac)*.48;
    left.push(l.clone().add(new T.Vector3(-slip+chip*.4,h+chip,-slant+.48*chip)));
    right.push(r.clone().add(new T.Vector3(-slip*.73+chip*.27,h*.93+chip,-slant*.81-.19*chip)));
   }
   if(prev){
    for(let i=0;i<layers.length-1;i++){
     const stained=Math.sin(j*.748+i*.227+variance)>.72;
     const h=stained?crack[(i+j)%3]:hues[i];
     B.quad(prev.left[i],left[i],left[i+1],prev.left[i+1],h,'basalt');
     B.quad(prev.right[i],prev.right[i+1],right[i+1],right[i],hues[(i+2)%6],'basalt');
    }
    B.quad(prev.left.at(-1),left.at(-1),right.at(-1),prev.right.at(-1),j%4===2?0x78757e:0x5c5965,'basalt');
   }
   if(j===0||j===n)for(let i=0;i<layers.length-1;i++)B.quad(left[i],left[i+1],right[i+1],right[i],hues[3],'basalt');
   prev={left,right};
  }
  yield;
  // The exposed rind produces a small talus apron under the raised wall.
  // No randomly scattered structure: everything is tied to the dyke's foot.
  for(let j=0;j<(low?14:31);j++){
   if(j&&j%9===0)yield;
   const k=R()**1.48,ax=ex+spread*k-1.13-R()*6.33,seg=u+run*(.65*k+.16*k*k-.12)-(R()-.39)*6.08;
   const a=.17+1.27*R()**2.13,x=-Math.max(8.61+a,ax);
   clastPlate({...ctx,R},seg,x,a,.65+R()*.3);
  }
 }
}

function* tuffRims(ctx,seed){
 const {T,B,ground,road,start,length,low}=ctx;
 const end=start+length,sites=collapsedAsh.filter(p=>p.at>=start&&p.at<end);
 if(!sites.length)return;
 let a=seed^0x6cff9621;const R=()=>((a=(Math.imul(1664525,a)+1013904223)>>>0)/4294967296);
 for(const c of sites){
  const bands=[[2.225,3.46],[3.70,5.915]],hues=[0x6c636d,0x574f5b,0x837787,0x706470,0x635b66,0x71697a];
  for(const [from,to] of bands){
   let prev=null;
   const n=low?16:30;
   for(let j=0;j<=n;j++){
    if(j&&j%8===0)yield;
    const a=from+(to-from)*j/n;
    const irregular=.946+.083*Math.sin(a*3-.79)+.049*Math.sin(a*7+1.61);
    const row=[];
    for(const [i,k] of [.745,.839,.932,1.011,1.081,1.17,1.282].entries()){
     const v=k*irregular+.009*Math.sin(a*21.1+i),b=Math.sin(a)*v,u=Math.cos(a)*v*c.long+c.at-start;
     const x=c.x+c.wide*(b+.16*(u+start-c.at)/c.long);
     const ends=ease(0.,.13,j/n)*(1-ease(.874,1.,j/n));
     const cut=[-.19,.01,.22,.71,.44,.21,-.34][i];
     const H=ends*(cut*c.rise*.39*Math.max(.39,.62+.38*Math.sin(8*a+i*.42))+.22*Math.cos(a*12.6+i))-(1-ends)*.37;
     row.push(ground(u,x,H*(1.-.79*ashNotch(c,start+u,x))));
    }
    if(prev)for(let i=0;i<6;i++)B.quad(prev[i],row[i],row[i+1],prev[i+1],hues[i],'basalt');
    prev=row;
   }
   yield;
  }
  for(let j=0;j<(low?18:34);j++){
   if(j&&j%9===0)yield;
   const a=2.31+R()*3.28,v=.86+R()*.28,u=c.at-start+c.long*v*Math.cos(a);
   const x=c.x+c.wide*v*(Math.sin(a)+.16*Math.cos(a)),h=.35+R()**1.78*(c.rise*.233);
   clastPlate({...ctx,R},u,Math.min(-12.3-h,x),h,.8);
  }
 }
}

export const keepAtlasLegacy=({start})=>start>=107136;
export function* buildSection(art){
 const {THREE:T,group,index,start,globalStart,length,low,seed,rand,road,ground,widthAt,zone,anchor}=art;
 const R=rand,B=meshBatch(T,group,anchor,zone?.t0??globalStart-start),signs=[],nozzles=[],basinMaps=[],ctx={...art,T,B,R,signs,nozzles,basinMaps};
 const k=rangeOf(start+length*.51).index;
 const sites=landmarks.filter(s=>s.at>=start&&s.at<start+length);
 yield* lavaDistrict(ctx,k,landmarks);
 for(const e of [-1,1]){
  const lengthX=Math.max(length,1);
  for(let j=0;j<(low?23:68);j++){
   if(j>0&&j%12===0)yield;
   const u=4+R()*Math.max(1,lengthX-8),r=.086+1.09*R()**2.8;
   shingle(ctx,u,e*(6.12+R()**1.54*22+r*1.48),r,k===2||k===7&&R()>.51);
  }
  for(let j=0;j<3;j++){
   const u=lengthX*(.18+.31*j)+(R()-.5)*15.2;
   alertPost(T,B,ground(u,e*(5.84+R()*.32),.034),(R()-.5)*.29,.67+R()*.33);
  }
 }
 for(const site of sites){
  const u=site.at-start;
  if(site.kind==='pool'){poolMesh(ctx,site);warning(ctx,u-27,site.side,site,4.74,1.36,3.12);}
  else if(site.kind==='steam'){
   const before=ctx.nozzles.length;hotVents(ctx,u,site);
   if(site.at===58800)scatteringSlots(ctx,u,true,ctx.nozzles.slice(before));
 }
  else if(site.kind==='rift'||site.kind==='stream')yield* blackRift(ctx,u,site);
  else if(site.kind==='cone')cinderView(ctx,u,site);
  else if(site.kind==='survey')surveyCamp(ctx,u,site);
  else if(site.kind==='pipe')manifold(ctx,u,site);
  yield;
 }
 if(sites.length===0&&length>114&&R()<.21){
  const u=length*(.17+R()*.61),e=R()>.5?1:-1;
  weatheredFence(T,B,ground,u,e,6.63,Math.min(38,length-u-2),R,0x5c5554);
  if(R()<.18)parkedTruck(T,B,ground(u+19,e*(9.4+R()*3),.012),R()-.54,0x646464,R);
 }
 yield* charredRibs(ctx);
 yield* foothillFragments({...ctx,index,seed});
 yield* weldedCinderFans(ctx,seed);
 yield* ashDykes(ctx,seed);
 yield* tuffRims(ctx,seed);
 yield* ordinaryRelief(ctx,1);
 yield* B.finish('Black Glass Road / '+regions[k][1]);
 for(const o of group.children)if(o.name.startsWith('Black Glass Road')&&o.material?.isMeshStandardMaterial)art.atlasShade?.(o.material,.74);
 yield* modelSkyline(ctx);
 yield* fitShoulder({THREE:T,group,ground,widthAt,length,start,zone,low},'basalt');yield;textureSigns(T,group,signs);steamPlumes(T,group,low,nozzles);yield* windReach(ctx,1);
}


