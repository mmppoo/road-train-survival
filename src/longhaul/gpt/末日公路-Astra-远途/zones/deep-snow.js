// Snow line: continuous station-space geology, independent of chunk residency.
// [start, end, bank, setback from road edge, relief, proportion of blue ice].
// Talus, overturned beds and a buried back close each section; the white lip
// hooks back over the rock, so a passing rider can see underneath the cornice.
import {builder,mount,shade,random,hash,smooth,elevationArt,TAU} from './upland.js';
import {gorge,glacialRelief} from './cinema-snow.js';
import {shadowGLSL} from '../scene-shadow.js';
import {settlementKeepClear} from './cinematic-snow-settlement.js';
import {rockFoot} from './terrain-contact.js';

const named=[
 [24,184,-1,5.6,12,.45], [278,485,-1,10,23,.67],
 [445,633,1,8,12,.28], [618,869,-1,12,26,.42],
 [7820,8069,-1,6.6,19,.13], [17128,17333,-1,8.1,19,.72],
 [26839,26964,-1,12.5,15,.34], [45780,46008,-1,7.1,29,.08],
 [55019,55174,-1,27,27,.15],
 [75754,75974,-1,6.1,24,.55], [85124,85390,-1,6.6,30,.97],
 [95409,95557,-1,11,18,.35],
 [105866,106151,-1,18,25,.35]
];
const stone=[.375,.384,.409],blue=[.382,.530,.653],rime=[.91,.939,.97];
const {sin,cos,abs,pow,max,min}=Math;
function runs(start,length,zone){
 const out=[],end=start+length;
 for(const a of named)if(a[1]>start&&a[0]<end)out.push(a);
 // Regime length and aspect differ from 384-m engine sections. Leave open
 // amphitheatres between spurs, rather than making a perpetual rock tunnel.
 for(let i=Math.floor(start/326)-1;i<=Math.floor(end/326);i++){
  const r=random(hash(zone.seed^Math.imul(15737,i))),s=326*i+42+r()*113;
  const glacial=.5+.31*sin(s*.00092-.3)+.23*cos(s*.00036+.28);
  const n=s+77+183*r(),side=r()<.46?1:-1;
  if(s<920||n>zone.length-124||n<=start||s>=end||r()<.138)continue;
  if(zone.landmarks.some(o=>o.km*1000>s-145&&o.km*1000<n+176))continue;
  if(side===1&&max(gorge(s),gorge((s+n)*.5),gorge(n))>.29)continue;
  out.push([s,n,side,5.8+16*r()**1.52,5.5+glacial*6+16*r()**1.8,.025+glacial*.62*r()]);
 }
 return out;
}
const wave=(v,p)=>sin(v*.064+p)+.56*sin(v*.198-1.4*p)+.31*cos(v*.386+2*p)+.2*sin(v*.768-p);
function spur(ctx,a,cut) {
 const {ground,widthAt,start,length,low}=ctx;
 const [s,e,side,D,H,ice]=cut,p=s*.148;
 const count=Math.ceil((e-s)/(low?3.75:1.89)),ds=(e-s)/count;
 const next=(i)=>s+i*ds;
 // Clip a shared row exactly to each chunk edge. No reseed at a seam.
 const first=Math.floor((max(start,s)-s)/ds)+1,last=Math.ceil((min(start+length,e)-s)/ds);
 let prev=null;
 const shelf=[0,.08,.16,.27,.29,.32,.47,.5,.54,.61,.75,.78,.82,.93,1];
 const depth=[-1.2,-.9,-.28,.84,.65,.14,.85,1.03,.42,.63,.97,1.2,.78,1.15,1.29];
 function section(S){
  const f=(S-s)/(e-s),u=S-start,env=smooth(0,.19,f)*smooth(0,.21,1-f);
  const crest=env*H*(.87+.13*wave(S*.51,p)+.08*wave(S+.87,p+.48));
  const D1=D+max(-1.4,1.5*wave(S*.79,p+4.1))+(1-env)*8;
  const x=widthAt(u)+D1;
  const Q=(d,y)=>{const q=ground(u,side*(x+d));q.y=y;return q;};
  const foot=ground(u,side*x).y,top=foot+crest-(1-env)*2.35;
  const scale=min(1.67,.22+.09*crest),roll=wave(S*1.81,p);
  const row=[],points=[];
  for(let j=0;j<shelf.length;j++){
   const t=shelf[j],bend=t+.12*sin(t*3.14159)*sin(S*.056+4*p+t*3.6);
   const offset=(depth[j]+.24*wave(S*1.493+t*4,p+t))*scale+.11*t*crest;
   const z=foot+(top-foot)*bend-(j===0?3.5:.24*(1-t));
   points.push([offset,z]);row.push(Q(offset,z));
  }
  const [x0,y0]=points.at(-1),lip=scale*(.93+.25*roll);
  for(const [dx,dy] of [[-.53,-.02],[-1.04,.01],[-1.26,.16],[-1.31,.38],[-1.21,.57],[-.83,.73],[.11,.81],[1.78,.97],[4.1,.79]])
   row.push(Q(x0+dx*lip,y0+dy*scale));
  const back=x0+max(12,crest*.69);
  row.push(ground(u,side*(x+back),-3.3));
  if(env<.15)for(const v of row){
   const dx=abs(v.x-ground(u,side*x).x);
   v.y-= (1-smooth(0,.15,env))*(dx*.68+3);
  }
  return row;
 }
 function* skin(){
  for(let i=first-1;i<=last;i++){
   const S=i===first-1?max(s,start):i===last?min(e,start+length):next(i);
   const current=section(S),r=random(hash(Math.floor(s*73)^i*87239));
   if(prev){
    const iceWidth=ice+.18*wave(next(i)*.74,p+1.9);
    for(let j=0;j<current.length-1;j++){
     const ledge=j===4||j===7||j===11;
     const frost=j>=14||ledge&&sin(next(i)*.2+j*.96+p)>.32;
     // Dark moraine at the toe. Let silt dilute the ice at the edge of a
     // lens instead of cutting a turquoise rectangle out of one whole bed.
     const lens=smooth(.29,.64,iceWidth-.14*sin(j*.49+next(i)*.073+p))*smooth(0,2,j);
     const glass=!frost&&lens>.16;
     const col=frost?rime:glass?stone.map((v,k)=>v+(blue[k]-v)*lens):stone;
     const ao=j===14?.59:j===15?.72:ledge?.7:j>=16?.99:.95+.086*sin(j*1.49+p);
     a.quad(prev[j],prev[j+1],current[j+1],current[j],shade(col,ao*(.92+.119*r())),frost?2:glass?1:0,.987);
    }
    // Bundled flutes have a deep root under the lip, a translucent throat,
    // and a narrow chipped tip. No planar crosses in the silhouette.
    if(iceWidth>.39&&r()<.58&&current[16].y-current[1].y>3.2){
     const len=.32+min(7.4,.34*(current[16].y-current[1].y))*r();
     for(let k=0,N=low?2:3+Math.floor(r()*4);k<N;k++){
      const q=prev[16].clone().lerp(current[16],(k+.17+r()*.61)/N);
      q.y+=.27;const h=len*(.45+.54*r()),w=.053+.15*r(),K=low?4:6;
      const tip=a.vec(q.x-side*w,q.y-h,q.z+.21*w);
      let A,B;
      for(let l=0;l<=K;l++){
       const t=TAU*l/K,x=cos(t)*w,z=sin(t)*w;
       const A1=a.vec(q.x+x,q.y,q.z+z),B1=a.vec(q.x+x*.68-side*w*.67,q.y-h*.59,q.z+z*.76);
       if(l){a.quad(A,B,B1,A1,[.57,.811,.918],1);a.tri(B,tip,B1,[.7,.85,.95],1);}
       A=A1;B=B1;
      }
     }
    }
   }
   prev=current;
   if(i%11===0)yield;
  }
 }
 return skin();
}

// Both the scanned talus and the cut banks receive the moving local terrain
// shadow. Snow collects on inclined scan faces using their real normals.
function iceMaterial(T,group,stock,scan){
 const f=stock?.files,U=group.userData.reliefUniforms;
 const tex=scan&&f?.[scan+'-d'];
 const mat=new T.ShaderMaterial({fog:true,side:T.DoubleSide,uniforms:{
   ...T.UniformsUtils.clone(T.UniformsLib.fog),
   ...(U?{reliefDepth:U.reliefDepth,reliefState:U.reliefState,reliefMatrix:U.reliefMatrix,key:U.lightDir}:{}),
   ...(tex?{photo:{value:tex},grain:{value:f[scan+'-n']},occlusion:{value:f[scan+'-a']}}:{})},
  vertexShader:`
   varying vec3 wp,loc,tone,norm;varying float mode;varying vec2 tc;
   #ifndef USE_INSTANCING
    attribute vec3 pigment;attribute float kind;
   #endif
   #include <fog_pars_vertex>
   void main(){
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
     mat3 m=mat3(instanceMatrix);
     norm=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
     p=instanceMatrix*p;tone=vec3(.4);mode=0.;
    #else
     norm=vec3(0.);tone=pigment;mode=kind;
    #endif
    loc=p.xyz;tc=uv;
    wp=(modelMatrix*p).xyz;vec4 mvPosition=viewMatrix*vec4(wp,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`${elevationArt}
   ${U?shadowGLSL+'uniform vec3 key;':'const vec3 key=vec3(.39,.272,-.88);'}
   varying vec3 wp,loc,tone,norm;varying float mode;varying vec2 tc;
   ${tex?'uniform sampler2D photo,grain,occlusion;':''}
   #include <fog_pars_fragment>
   void main(){
    vec3 N=normalize(cross(dFdx(loc),dFdy(loc))),base=tone;
    vec3 V=normalize(cameraPosition-wp);
    vec2 q=vec2(loc.z+loc.x*.37,loc.y+.22*loc.z);
    float footprint=length(fwidth(q)),fine=1.-smoothstep(.071,.41,footprint);
    float v=fb(q*vec2(.51,1.48)),j=fb(q*vec2(2.23,7.41)+v*.9);
    float ice=smoothstep(.3,.6,mode)*(1.-smoothstep(1.1,1.6,mode));
    float cap=smoothstep(1.2,1.8,mode);
    ${tex?`
     vec3 rock=texture2D(photo,tc).rgb;
     vec3 bump=texture2D(grain,tc).rgb*2.-1.;
     float ao=texture2D(occlusion,tc).r;
     N=normalize(norm+vec3(bump.x,bump.y,.0)*.31);
     base=mix(rock,vec3(dot(rock,vec3(.22,.64,.14))),.36)*vec3(.89,.969,1.068)*(.81+.26*ao);
     cap=smoothstep(.33,.69,N.y+(v-.5)*.96+(j-.5)*.58);
     base=mix(base,vec3(.91,.946,.978),cap);
    `:`
     float fold=sin(6.9*q.y+4.7*v+1.6*j);
     float seam=1.-smoothstep(.027,.228,abs(fold));
     float crust=1.-smoothstep(.01,.24,abs(sin(q.x*8.4+v*5.21+j*1.24)));
     float pressure=smoothstep(.47,.86,v*.71+j*.39);
     base*=mix(vec3(1.),vec3(.964,.94,.921)+vec3(-.04,.076,.119)*pressure,ice);
     base*=mix(.71+.421*v+fine*(.23*j-.255*seam),.945+.066*v,cap);
     base+=ice*vec3(.046,.058,.065)*crust*fine*pressure;
    `}
    float shadow=${U?'rideSun(wp,N,key)':'1.'};
    float sun=smoothstep(-.26,.73,dot(N,key))*shadow;
    vec3 skylight=mix(vec3(.447,.553,.731),vec3(.692,.813,.958),smoothstep(-.41,.97,N.y));
    vec3 col=base*mix(skylight,vec3(1.18,1.038,.902),sun);
    float glint=pow(max(0.,dot(normalize(V+key),N)),31.);
    col+=vec3(1.,.893,.729)*glint*(ice*.17+.022)*shadow;
    col+=ice*vec3(.042,.062,.071)*pow(1.-clamp(dot(N,V),0.,1.),2.);
    col+=cap*.051*(n(q*72.)-.5)*fine;
    #ifdef USE_FOG
     vec3 sky=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
     col=mix(col,sky,1.-exp(-pow(max(0.,vFogDepth*fogDensity),1.64)));
    #endif
    gl_FragColor=vec4(col,1.);
   }`});
 mat.name='snow / layered gneiss and glacial firn '+(scan||'');
 return mat;
}

export function* snowGeology(ctx){
 const {THREE:T,group,start,length,zone,ground,widthAt,atlasStock:P,low,seed}=ctx;
 const cuts=runs(start,length,zone),b=builder(T);
 for(const cut of cuts)yield* spur(ctx,b,cut);
 yield* glacialRelief(ctx,b);
 if(b.count)mount(T,group,b,iceMaterial(T,group)).name='snow / cut fault and overhanging cornice';
 const closed=(u,x,w=0)=>{
  const s=start+u;
  if(x>5.4-w&&s>810&&gorge(s)>.39&&x<39+w)return true;
  if(s<17||s>zone.length-62||settlementKeepClear({s,x,radius:w}))return true;
  if((abs(s-55046)<23&&x<0&&x>-29)||(abs(s-105876)<16&&x<0&&x>-19))return true;
  return cuts.some(([l,r,side,d])=>s>=l-w&&s<=r+w&&x*side>=d+2.5-w&&x*side<d+24+w);
 };
 if(!P?.meshes?.cliff||!P?.files?.['cliff-d'])return closed;
 const rng=random(hash(seed^0xa144569)),slabs=[],stones=[];
 for(const [l,r,side,d,h] of cuts){
  for(let s=l+19;s<r-15;s+=41){
   const u=s-start;if(u<5||u>length-6)continue;
   const scale=.78+1.47*rng(),x=side*(widthAt(u)+max(d+3.3,10+scale*4.3));
   if(settlementKeepClear({s,x,radius:scale*5.6}))continue;
   const p=rockFoot(ground,u,x,scale*2.6,scale*5,.52);
   slabs.push([p,scale,(h*.65+4+7*rng())*.104,scale,-side*Math.PI*.5+.37*(rng()-.5)]);
  }
 }
 for(let i=0;i<(low?14:26);i++){
  const u=6+(length-12)*rng(),k=i%2?1:-1,scale=.38+2.24*rng()**1.6;
  const x=k*(widthAt(u)+2.25+1.42*scale+rng()**1.64*15.4);
  if(closed(u,x,scale)||zone.landmarks.some(v=>abs(v.km*1000-start-u)<13))continue;
  stones.push([rockFoot(ground,u,x,scale*.71,scale*.88,.23),scale,scale*(.73+.36*rng()),scale,rng()*TAU]);
  if(stones.length>=(low?4:8))break;
 }
 for(const [kind,list] of [['cliff',slabs],['boulder',stones]]){
  if(!list.length||!P.meshes[kind])continue;
  const mat=iceMaterial(T,group,P,kind);
  const place=(key)=>{
   const o=new T.InstancedMesh(P.meshes[key],mat,list.length),d=new T.Object3D();
   list.forEach(([p,w,h,l,y],i)=>{d.position.copy(p);d.scale.set(w,h,l);d.rotation.y=y;d.updateMatrix();o.setMatrixAt(i,d.matrix);});
   o.name='snow / frost-bound scan '+key;o.computeBoundingSphere();group.add(o);return o;
  };
  if(low||!P.meshes[kind+'_lod'])place(P.meshes[kind+'_lod']?kind+'_lod':kind);
  else {
   const near=place(kind),far=place(kind+'_lod');far.visible=false;
   (group.userData.fieldLod??=[]).push([near,far]);
  }
  yield;
 }
 return closed;
}
