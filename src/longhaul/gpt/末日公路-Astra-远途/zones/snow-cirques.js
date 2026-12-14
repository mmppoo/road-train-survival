// The relief is measured in road metres. Snow never paints the road ribbon:
// the opposite side of the cirque is a separate closed-back rock field and
// both the snow fences and the stands below the tree line have sampled roots.
import {builder,mount,worldMaterial,random,hash,smooth,elevationArt,shade} from './upland.js';

const {max,min,abs,sin,cos,pow,PI}=Math;
// Along, run, setback, shoulder width, crest over local pass, aspect, kind.
// The nearest shelf is deliberately split, exposing the valley floor through
// the slot. The far spur shoulders both that gap and the contour of the pass.
const fields=[
 [137,142,68,23,11,.88,0],[227,199,111,42,44,2.15,0],
 [389,242,170,56,81,1.2,1],[406,143,61,19,12,4.8,0],
 [55149,118,56,21,3.2,.34,0],[55256,181,89,27,24,2.99,1],
 [55317,218,153,46,71,1.79,0],[55483,225,172,39,49,4.23,0],
 [85376,137,69,23,9.8,3.25,1],[85485,211,108,46,55,1.97,1],
 [85586,236,179,55,98,4.12,0],[85613,154,64,24,19,4.54,0]
];
for(const [place,phase] of [[7929,.23],[17189,.51],[26803,.92],[35973,1.24],[45833,1.54],[65578,2.54],[75807,3.43],[95390,4.91],[105847,5.93]]){
 fields.push([place+138,157,61+9*cos(phase),21,15+6*cos(phase*3),phase,phase>3?1:0]);
 fields.push([place+274,231,134+16*sin(phase),42,51+16*cos(phase*5),2+phase,phase<2?0:1]);
}
// Asymmetric buttresses on the traverse between narrated locations.
for(let i=0;i<73;i++){
 const s=1178+i*1443+372*sin(i*1.49);
 if(fields.some(v=>abs(v[0]-s)<488))continue;
 const rng=random(hash(11294463^i));fields.push([s,119+141*rng(),88+61*rng(),32+12*rng(),27+39*rng(),rng()*PI*2,i%5===3?1:0]);
}
const blade=[
 // lateral, vertical, snow holding, occlusion. Underhangs double back.
 [-1.04,-.26,.17,.77],[-.8,.04,.57,.71],[-.66,.28,.78,1],[-.58,.31,.37,.59],
 [-.61,.37,.12,.74],[-.52,.53,.04,.82],[-.55,.57,.72,.88],[-.47,.585,.97,1],
 [-.38,.61,.38,.53],[-.343,.66,.06,.73],[-.268,.795,.14,.82],[-.285,.81,.87,.95],
 [-.23,.824,.91,1],[-.16,.842,.19,.61],[-.1,.94,.07,.77],[-.11,.961,.79,.78],
 [-.106,.979,.97,.9],[-.052,.994,.98,.99],[.006,1,.95,1],[.14,.974,.951,.96],
 [.29,.892,.8,.89],[.51,.69,.58,.86],[.72,.28,.80,.93],[.98,-.31,.22,.81]
];
function surface(T,U){
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...(U?{keyDir:U.lightDir}:{keyDir:{value:new T.Vector3(.39,.272,-.88)}})},
  vertexShader:`
   attribute vec3 strata;varying vec3 localRock,site;varying vec2 passUV;
   #include <fog_pars_vertex>
   void main(){
    localRock=position;site=strata;passUV=uv;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`${elevationArt}
   varying vec3 localRock,site;varying vec2 passUV;uniform vec3 keyDir;
   #include <fog_pars_fragment>
   void main(){
    vec3 face=normalize(cross(dFdx(localRock),dFdy(localRock)));
    vec2 p=passUV;
    float shear=fb(p*vec2(.062,.122)+1.67),slip=fb(p*vec2(.32,.61)+shear*1.25);
    float grain=fb(vec2(p.x*1.61,p.y*2.43)+slip*.53);
    float fold=sin(p.y*2.537+1.34*sin(p.x*.239)+shear*2.48+slip*2.91);
    float cracks=1.-smoothstep(.013,.23,abs(fold));
    float streaks=fb(vec2(.171*p.x+.032*p.y,.056*p.y)+shear);
    float catchLight=smoothstep(.27,.94,face.y);
    float naturalCap=site.x*.36+catchLight*.425+.138+.91*(shear-.5)+.68*(streaks-.5)+.343*(grain-.5)+.49*(slip-.5);
    float clean=clamp(naturalCap,0.,1.);
    float powder=smoothstep(.341,.727,clean);
    float ice=site.z*smoothstep(.245,.75,slip+.31*shear-.084);
    vec3 oldRock=mix(vec3(.23,.29,.358),vec3(.413,.42,.442),shear);
    vec3 glacial=mix(vec3(.186,.351,.463),vec3(.476,.658,.768),slip);
    vec3 core=mix(oldRock,glacial,ice);
    core*=.747+.34*grain+.119*slip-.154*cracks;
    vec3 albedo=mix(core,vec3(.764,.838,.927)*(.854+.195*grain),powder);
    vec3 sun=normalize(keyDir+vec3(-.143,.18,.05));
    float light=smoothstep(-.38,.8,dot(face,sun));
    float bounce=smoothstep(-.74,.94,face.y);
    vec3 sky=mix(vec3(.46,.587,.741),vec3(.81,.896,.981),bounce);
    vec3 c=albedo*mix(sky,vec3(1.09,1.019,.956),light)*site.y;
    c+=powder*vec3(.033,.036,.044)*bounce;
    #ifdef USE_FOG
     float depth=max(.0,vFogDepth);
     vec3 air=mix(vec3(.582,.71,.868),vec3(.898,.773,.698),.12+.16*light);
     float mist=.21*smoothstep(49.,234.,depth)+.29*smoothstep(180.,509.,depth);
     c=mix(c,air,clamp(mist+.51*(1.-exp(-pow(depth*fogDensity,1.64))),0.,1.));
    #endif
    gl_FragColor=vec4(c,1.);
   }`
 });
 m.name='snow / layered ice, blue shade and crystalline schist';return m;
}
function* flanks(ctx,stands){
 const {start,length,low,THREE:T,road,ground,group}=ctx;
 const positions=[],uv=[],strata=[],indices=[];
 for(const [at,run,x,w,height,phase,ice] of fields){
  const left=at-run*.5,right=at+run*.5;
  if(right<=start||left>=start+length)continue;
  const begin=max(left,start),end=min(start+length,right),count=Math.ceil((end-begin)/(low?4.12:1.84));
  const lane=blade.length,base=positions.length/3;
  for(let i=0;i<=count;i++){
   const s=begin+(end-begin)*i/count,u=s-start,q=(s-left)/run;
   const axis=road(u),t=(s-at)/w;
   const top01=smooth(0,.21,q)*(1-smooth(.8,1,q));
   const area=pow(max(0,sin(PI*q)),.67);
   const az=phase+s*.053,arc=.5+.5*cos(az*1.36+sin(az)*.8);
   const fissure=.19*pow(abs(sin(.092*s+phase)),.51)+.043*sin(.37*s+phase)+.027*cos(.689*s-phase);
   const azimuth=sin(t*1.16+phase)*.27+cos(s*.114+phase*.89)*.132+sin(s*.26+phase)*.04;
   const center=x+w*azimuth;
   const toe=min(-36,ground(u,center).y-axis.y-2.1);
   const summit=height*(.756+.15*sin(t*1.64+phase)+.19*arc+fissure);
   const peak=-5+area*(summit+5);
   const path=s*.084-phase;
   for(let b=0;b<blade.length;b++){
    const [radius,v,catchment,shade]=blade[b];
    const sliver=.032*sin(s*.36+v*5.42+phase)+.019*cos(s*.72-v*4.56+phase);
    const fracture=(.155*sin(path+v*4.9)+.061*cos(s*.32-v*5.16))*sin(PI*v);
    const across=max(17,center+w*(radius+sliver+fracture));
    const ridge=p=>sin(.142*s+3.34*p)+.32*cos(.173*s-phase-2.78*p);
    const layer=(v+.052*ridge(v)*sin(v*PI))*(peak-toe);
    const edge=top01*(1-smooth(.77,.976,abs(radius)));
    const under=ground(u,across).y-axis.y-3.4;
    const y=axis.y+min(under, -10)*(1-edge)+edge*(toe+layer);
    positions.push(axis.x+across,y,axis.z);
    uv.push(s-left+across*.39,y+ctx.anchor.y+(.24+.06*ice)*(s-left)+.08*across);
    strata.push(catchment,shade,ice);
    if(i&&b){const k=base+i*lane+b;indices.push(k-lane-1,k-lane,k,k-lane-1,k,k-1);}
   }
   // Trees anchored directly to the generated white shelf (not to the
   // buried analytic terrain). Occupy sheltered slots, not bare ice walls.
   if(!ice&&height<42&&i%(low?5:4)===1&&area>.65&&top01>.87){
    const rng=random(hash(at^Math.floor(s*11)));
    const k=(base+i*lane+7)*3,x=positions[k],y=positions[k+1],z=positions[k+2];
    if(y>=ground(u,x-axis.x).y-.3){
     const h=4.1+5.13*rng();
     stands[2+i%2].push([new T.Vector3(x,y-.47,z),h*.96,h,h,6.28*rng(),.062*(rng()-.5)]);
    }
   }
   if(i%13===0)yield;
  }
 }
 if(!indices.length)return;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('strata',new T.Float32BufferAttribute(strata,3));
 geo.setIndex(indices);geo.computeBoundingSphere();
 const mesh=new T.Mesh(geo,surface(T,group.userData.reliefUniforms));mesh.name='snow / transverse arêtes and rooted snow tongues';
 group.add(mesh);
}
// Hand-laid porous wind fences. Tilt and drop each trestle in the normal
// of its own snowbank. Snow caps, beams, joints and openings are solids.
function fence(ctx,a,s0,N,step,side,x,rng){
 const {start,ground,low}=ctx;
 const wood=[.438,.294,.183],grain=[.315,.203,.135],ash=[.459,.354,.263],cap=[.903,.941,.998],iron=[.237,.303,.378];
 const post=(i,h,offset=0)=>{
  const u=s0-start+i*step;
  const pos=ground(u,side*(x+.39*sin(i*.53+s0*.04)),-.32);
  pos.x+=side*(.18*h+offset);pos.y+=h;return pos;
 };
 for(let i=0;i<=N;i++){
  const hi=2.35+.16*sin(i*.63);
  const A=post(i,-.36),B=post(i,hi);
  a.beam(A,B,.167,.18,grain,1);
  a.box(B,.203,.077,.227,cap,4);
  const root=ground(s0-start+i*step,side*(x+1.301),-.48);
  a.beam(root,post(i,hi-.21),.121,.131,ash,1);
  if(i===N)continue;
  for(let j=0;j<6;j++){
   const h=.659+.269*j+.022*rng();
   const left=post(i,h,-.102),right=post(i+1,h,-.102);
   a.beam(left,right,.078,.161,shade(wood,.807+.31*rng()),1);
   if(j===5||j%2===0&&!low){
    left.y+=.099;right.y+=.096;
    a.beam(left,right,.099,.043,cap,4);
   }
   if((!low&&j%2===0)||j===5){
    const pin=post(i,h,-.154);
    a.box(pin,.043,.055,.051,iron,5);
   }
  }
 }
}
export function* cirqueDepth(ctx,stands,sh){
 const {start,length,ground,THREE:T,group,low}=ctx;
 yield* flanks(ctx,stands);
 const inside=s=>s>=start&&s<start+length;
 const a=builder(T);
 for(const [s,n,step,side,x] of [[74,6,2.83,1,8.22],[192,5,2.59,1,11.2],
 [55080,6,3.0,1,7.20],[55128,5,2.82,1,7.43],[85314,7,2.5,1,7.12],[85369,4,2.98,1,7.62],
 [17128,5,3.15,1,7.04],[45839,6,3.39,1,7.06],[65715,6,2.98,1,7.21],[95399,7,2.74,1,7.42]]){
  if(inside(s))fence(ctx,a,s,n,step,side,x,random(hash(s*49)));
 }
 for(const [s,x,h,n] of [[68,13.8,11.6,6],[132,17.9,13.1,5],[161,28.2,10.8,8],
 [55025,10.02,14.3,4],[55094,14.2,13.3,7],[55143,11.6,15.9,9],[55211,9.51,9.8,5],
 [85282,10.38,11.42,5],[85351,10.9,14.2,8],[85398,12.5,14.7,8],
 [36008,10.55,14.1,7],[75895,12.11,13.5,6],[95423,10.49,10.3,9]]){
  const rng=random(hash(s^885834));
  for(let i=0;i<n;i++){
   const at=s+(i?1.43+i*2.75+3.92*rng():0),u=at-start;
   const height=h*(i?.54+.37*rng():1),side=x+(i?3.82*rng():0);
   if(!inside(at)||low&&i%2)continue;
   const width=min((side-5.516)*2.65,height*(.761+.26*rng()));
   const base=ground(u,side,-.42);
   stands[i%2].push([base,width,height,width,6.28*rng(),.058*(rng()-.49)]);
   sh.push([u,side,width*.186,height*.23,.47,-.42]);
  }
 }
 if(a.count)mount(T,group,a,worldMaterial(T,'snow')).name='snow / porous drift control and trestles';
}
