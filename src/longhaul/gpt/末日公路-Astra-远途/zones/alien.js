import {scarpIntake} from './alien-relief.js';
import {relief,fault} from './alien-rift.js';
import {mineralWorld} from './deep-alien.js';
import {shadowGLSL} from '../scene-shadow.js';
export const keepAtlasLegacy=()=>false;
import {clamp,mix,random,smooth} from '../world-route.js';
import {terrainContact,rockFoot} from './terrain-contact.js';
import {alienSky} from './alien-sky.js';

export const spec={id:'alien',label:'外星 · 珍珠裂谷',subtitle:'潮汐盐岸、月蚀拱台与琉璃遗址',
  length:108000,seed:62980124,halfWidth:4.33,baseElevation:194,curvature:.83,elevation:.58,wetness:.14,
  stoneDarkness:.19,terrainLight:1.10,roadStyle:[.24,.95,.69,.77],keyLight:[-.54,.415,-.735],sun:0xffdeb9,
  daylight:2.46,riderTint:[.95,.91,1.],fogDensity:.00085,
  palette:{sky:0x686793,horizon:0xd5a9b2,fog:0xaa92b4,ground:0xa47885,shoulder:0xa17e86,asphalt:0x534e61,lane:0xffdca9}};

const tau=2*Math.PI;
const sites=[
  {at:128,side:1,x:23,r:12.4,y:20.8,code:'潮汐天文台',angle:-.19,kind:0},
  {at:4368,side:-1,x:27,r:11.2,y:16.9,code:'鸣砂测站',angle:.22,kind:1},
  {at:14103,side:1,x:37,r:15.3,y:26.8,code:'母岩破口',angle:-.10,kind:2},
  {at:24546,side:-1,x:23,r:13.1,y:24.2,code:'月蚀拱台',angle:.27,kind:0},
  {at:34612,side:1,x:31,r:11.7,y:22.7,code:'冰盐听室',angle:-.17,kind:1},
  {at:47514,side:-1,x:29,r:13.5,y:25.4,code:'硅化螺壳',angle:.40,kind:2},
  {at:56317,side:1,x:26,r:13.4,y:25.8,code:'双潮听器',angle:-.34,kind:1},
  {at:65342,side:-1,x:32,r:14,y:27.3,code:'灰晶侧翼',angle:.28,kind:0},
  {at:77444,side:1,x:35,r:16,y:29.2,code:'盲海起源层',angle:-.37,kind:2},
  {at:90561,side:-1,x:27,r:14.5,y:24.1,code:'琉璃遗址',angle:.28,kind:2},
  {at:100820,side:1,x:31,r:17.6,y:28.2,code:'远端矿化翼',angle:-.22,kind:0},
  {at:106603,side:-1,x:29,r:11.2,y:19.1,code:'最后潮痕',angle:.28,kind:2}
];
export const landmarks=sites.map(v=>({at:v.at,name:v.code,label:v.code,kind:'alien-observatory'}));
const strata=[
  [0xa57376,0xbd8a83,0x866878,0xdbb09c,0xedc1ae,0xc68f94,0xaa7983],
  [0x876f83,0xaa8798,0x6f647d,0xd1aeb2,0xd9b8c6,0x988094,0x856e85],
  [0x867c8f,0xa094a8,0x6a687e,0xd8babc,0xe5cfc1,0xb9a0af,0x908397],
  [0x746d83,0x8a8399,0x596077,0xaf9bad,0xc8b5bc,0xa194a9,0x7b768c]
];
const shell=[0x9b7384,0xc6a293,0xe8c9ad,0xd6b6a9,0xffe2bf,0xe3bfae,0x755870,0x514b6b];
const stone=[0x675870,0x826780,0xb1909d,0xc2a1a2,0xd5b29c,0x926d85];
const frost=[0x587987,0x76959f,0xbad3c9,0x95b8b6,0xe0e2cb,0x4a6578];
const ember=[0x916970,0x9b7c8b,0xd0a8a1,0xf5c1a2,0xffdec0,0x956e87];
const stageAt=s=>s<22400?0:s<44600?1:s<82800?2:3;

export function roadShape({s,nominal}){
  // Raise directional composition over arbitrary micro-slalom: the opening
  // survey causeway has a gentle engineered entry; long routes retain noise.
  // Endpoint fades keep existing 648m district transition derivatives smooth.
  const shelf=smooth(4,140,s)*(1-smooth(520,1780,s));
  const x=nominal.x+shelf*(8.55*Math.sin(s*.0079)-.26*nominal.x);
  return {...nominal,x};
}
const terrace=t=>{
  const k=Math.floor(t),f=t-k;
  return k+smooth(.29,.77,f);
};
export function terrainHeight({s,x,edge,noise:N}){
  const side=Math.sign(x);
  const lead=smooth(1,165,edge),open=.45+.55*N(s,3317,631);
  const lobes=13.9*N(s-.73*x,239,7631)+19.5*N(s+.19*x,653,9421)+39*N(s+1.12*x,1661,912);
  const heave=(1.44+1.94*open)*terrace(lobes/(1.44+1.94*open));
  const gulch=-(5.1+6.7*smooth(.12,.78,N(s+x*.12,1217,691)))*Math.exp(-(((edge-(31+18*N(s,897,117)))/24)**2));
  const crease=2.98*N(s+1.11*x,32,63)+1.35*N(s-.39*x,12.8,18);
  const skree=lead*(heave+5.4*N(s+1.31*x,77,913));
  const shelf=(.29+side*.071)*Math.min(edge,25)*Math.exp(-edge*.039);
  const far=108*smooth(83,425,edge)*Math.pow(smooth(-.22,.96,N(s-1.66*x,600,6810)),1.39);
  const fans=37*smooth(135,720,edge)*smooth(-.25,.88,N(s+.95*x,159,3831));
  const opener=(1-smooth(220,670,s))*smooth(33,105,edge)*11.4*
    Math.exp(-(((x+112)/67)**2))*Math.exp(-(((s-187)/224)**2));
  const fracture=smooth(.04,.71,N(s+side*337,419,8817));
  const notch=12.5+13.1*(.5+.5*N(s+.76*x,127,7757));
  const bank=fracture*(10.1*smooth(notch-3,notch+2.3,edge)+9.8*smooth(notch+7,notch+10,edge))*(1-smooth(40,103,edge));
  const flint=terrace((N(s-x*.51,131,3842)*8+N(s+.71*x,53,349)*4)*.29)*2.55;
  // Eroded side berm: the first metre is flush with the paved strip.
  // groundHeight already fades the actual displacement in over 7.2 m.
  const swash=(.61+.33*Math.sin(.35*s+side*2)+.18*Math.sin(.73*s+x*.37))*
    smooth(.8,2.42,edge)*(1-smooth(2.6,5.1,edge));
  return relief(s,x,edge,N,swash+gulch*.60+skree*.79+crease*smooth(.3,16.5,edge)*.86-shelf*.55+far+fans+opener+
    smooth(238,811,s)*(bank+flint*smooth(11,51,edge)));
}
const lerpHex=(a,b,t)=>{
  const v=k=>clamp(Math.round(mix((a>>>k)&255,(b>>>k)&255,t)),0,255);
  return (v(16)<<16)|(v(8)<<8)|v(0);
};
export function terrainColor({s,x,base,edge}){
  const overlay=.45*Math.sin(.074*s+.159*x)+.24*Math.sin(.33*s-.38*x)+
    .19*Math.cos(.82*s+.243*x)+.09*Math.cos(2.71*s-.943*x);
  const runoff=Math.sin(.032*s+x*.093+1.3*Math.sin(.012*s-x*.044)+base*.29);
  const stage=stageAt(s),next=stageAt(s+1800);
  const tone=p=>{
    const rim=smooth(.11,.75,overlay),dry=smooth(.03,.84,Math.cos(x*.077+s*.034)+.23*overlay);
    const bed=lerpHex(strata[p][0],strata[p][1],.27+.68*dry);
    const grain=lerpHex(bed,strata[p][2],smooth(.47,.98,runoff)*smooth(3.4,35,edge)*.47);
    const outer=lerpHex(grain,strata[p][3],rim*.68);
    const carbonate=smooth(.42,.82,overlay)*smooth(.43,.9,runoff+.21*overlay);
    const surface=lerpHex(outer,0x91a8ad,carbonate*(.32+.115*p));
    const drift=Math.sin(s*.17+x*.48)+.6*Math.sin(s*.57-x*.61);
    const wash=smooth(.35,2.4,edge+.42*drift)*(1-smooth(3.1,6.1,edge+.67*drift));
    const border=lerpHex(0x6b6073,strata[p][1],.31+.18*drift);
    return lerpHex(lerpHex(surface,border,(1-smooth(.03,2.1,edge))*.74),strata[p][3],wash*(.13+.071*drift));
  };
  const ground=stage===next?tone(stage):lerpHex(tone(stage),tone(next),smooth(0,1800,s+1800-[0,22400,44600,82800][next]));
  return lerpHex(ground,0x535068,smooth(2.5,11,edge)*smooth(.03,.69,-Math.sign(x)*fault(s)));
}

// Batched, flat-bevelled mineral faces. Positional dust and compression
// lines use the surface itself as the domain, not a screen overlay.
const paletteEntry=hex=>[(hex>>>16)/255,((hex>>>8)&255)/255,(hex&255)/255];
function batch(originX=0,originZ=0){
  const pos=[],N=[],C=[],G=[],uv=[];
  function face(a,b,c,hex,luster=0,v=1){
    const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2];
    const x=aby*acz-abz*acy,y=abz*acx-abx*acz,z=abx*acy-aby*acx,d=Math.hypot(x,y,z);
    if(d<.000009)return;
    const n=[x/d,y/d,z/d],color=paletteEntry(hex).map(x=>Math.min(1,x*v));
    for(const p of [a,b,c]){pos.push(...p);N.push(...n);C.push(...color);G.push(luster);uv.push(p[0]+originX,p[2]+originZ);}
  }
  function quad(a,b,c,d,hex,g=0,shade=1){
    face(a,b,c,hex,g,shade);face(a,c,d,hex,g,shade);
  }
  return {face,quad,finish(T,group,mat,name){
    if(!pos.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    geo.setAttribute('pigment',new T.Float32BufferAttribute(C,3));
    geo.setAttribute('luster',new T.Float32BufferAttribute(G,1));
    geo.setAttribute('grainUV',new T.Float32BufferAttribute(uv,2));
    geo.computeBoundingSphere();
    const m=new T.Mesh(geo,mat);m.name=name;group.add(m);
  }};
}
const materials=new WeakMap();
function material(T,ctx){
  const key=ctx.atlasUniforms??T;
  const field=ctx.atlasStock?.files;
  let m=materials.get(key);
  if(m)return m;
  m=new T.ShaderMaterial({
    defines:field?{NACRE_SCAN:1}:{},
    side:T.DoubleSide,depthWrite:true,uniforms:{...ctx.atlasUniforms,
      rockA:{value:field?.['cliff-d']??null},rockN:{value:field?.['cliff-n']??null},fogTint:{value:new T.Color(spec.palette.fog).convertLinearToSRGB()},
      solar:{value:new T.Vector3(...spec.keyLight).normalize()}},toneMapped:false,
    vertexShader:`attribute vec3 pigment;attribute float luster;attribute vec2 grainUV;
      varying vec3 p,n,c,q;varying float l;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);
        c=pigment;l=luster;q=vec3(grainUV.x,position.y,grainUV.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`${shadowGLSL}
      uniform sampler2D rockA,rockN;
      varying vec3 p,n,c,q;varying float l;uniform vec3 fogTint,solar;uniform float stamp;
      float h(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
      float n2(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
      float f(vec2 x){return .60*n2(x)+.27*n2(x*2.15-1.1)+.125*n2(x*5.29+1.7);}
      void main(){
        vec3 vn=gl_FrontFacing?normalize(n):-normalize(n),v=normalize(cameraPosition-p),halfvec=normalize(solar+v);
        float self=rideSun(p,vn,solar);
        float distanceM=length(p-cameraPosition);
        if(l<-.5){
          vec2 uv=q.xz,stream=uv*vec2(.29,1.12)+stamp*vec2(-.121,.217);
          float reef=f(uv*.122),warp=f(stream*.35+reef*.79);
          float glints=f(stream*vec2(2.14,3.72)+vec2(1.39,2.13)*warp);
          float fres=pow(1.-clamp(v.y,0.,1.),3.);
          vec3 reflection=reflect(-v,normalize(vec3(.021*(reef-.5),1.,.117*(glints-.46)+.067*(warp-.49))));
          // Trace the reflected ray to the upthrown bank. Tighter wave
          // creases break up its long silhouette; the direct glint follows
          // the same solar direction as the nacre rim.
          float run=72./max(.14,abs(reflection.x));
          vec2 shore=uv+reflection.xz*run;
          float shelf=9.+24.*f(shore*.026)+6.*f(shore*.105);
          float beyond=smoothstep(-4.,4.,reflection.y*run-shelf);
          vec3 shallow=mix(vec3(.105,.21,.285),vec3(.18,.41,.444),smoothstep(.16,.79,reef));
          vec3 crag=mix(vec3(.108,.118,.196),vec3(.286,.216,.28),warp);
          vec3 sk=mix(vec3(.673,.568,.625),vec3(.333,.49,.598),smoothstep(.03,.39,reflection.y));
          vec3 lagoon=mix(shallow,mix(crag,sk,beyond),.18+.65*fres);
          float solarPath=pow(max(dot(solar,reflection),0.),42.);
          lagoon+=vec3(.56,.47,.28)*solarPath*(.38+smoothstep(.48,.69,glints));
          float detail=1.-smoothstep(.15,.87,length(fwidth(stream)));
          lagoon+=((glints-.47)*vec3(.14,.17,.21)+smoothstep(.622,.786,glints)*vec3(.15,.18,.17))*(.37+.63*detail);
          lagoon*=.81+.19*self;
          gl_FragColor=vec4(mix(lagoon,fogTint,1.-exp(-.0024*distanceM)),1.);
          return;
        }
        float baked=1.;
        #ifdef NACRE_SCAN
          vec3 ratio=pow(abs(vn),vec3(3.));ratio/=max(.001,dot(ratio,vec3(1.)));
          vec3 st=q*.173;
          vec3 tint=texture2D(rockA,st.zy).rgb*ratio.x+texture2D(rockA,st.xz).rgb*ratio.y+texture2D(rockA,st.xy).rgb*ratio.z;
          baked=clamp(.53+dot(tint,vec3(.40,.47,.41)),.56,1.31);
          vec2 da=texture2D(rockN,st.zy).xy-.5,db=texture2D(rockN,st.xz).xy-.5,dc=texture2D(rockN,st.xy).xy-.5;
          vec3 slope=ratio.x*vec3(0.,da.y,da.x)+ratio.y*vec3(db.x,0.,db.y)+ratio.z*vec3(dc,0.);
          vn=normalize(vn+slope*(1.61-1.35*l)*(1.-smoothstep(77.,247.,distanceM)));
        #endif
        float lamp=max(dot(vn,solar),0.)*self,sky=smoothstep(-.65,.98,vn.y);
        vec2 tex=vec2(q.x*.63+q.z*.37,q.y*.73+q.z*.33);
        float fine=1.-smoothstep(.33,2.4,length(fwidth(tex))),broad=f(tex*.51+q.z*.027);
        float seams=f(vec2(tex.x*.77,tex.y*2.12+broad*.29));
        float pores=f(tex*6.12+q.xy*.097);
        float fissure=smoothstep(.58,.79,seams)*.139*(1.-sky*.49);
        float rough=(broad-.45)*.19+(pores-.49)*.13*fine-fissure;
        vec3 shadow=mix(vec3(.491,.454,.580),vec3(.710,.687,.785),sky);
        vec3 sunlight=vec3(1.175,1.075,1.046);
        float belt=q.y*.65+q.x*.064+q.z*.043+2.8*broad+.27*seams;
        float wear=1.-smoothstep(.025,.32,fwidth(belt));
        float marks=smoothstep(.62,.94,cos(belt*6.283))*.098+smoothstep(.76,.94,sin(belt*2.75))*.087;
        vec3 clay=c*mix(baked,1.,.73*l);
        clay=mix(clay,vec3(.95,.75,.61),marks*wear*(1.-l));
        vec3 col=clay*mix(shadow,sunlight,pow(lamp,.62))*(1.+rough)*(.79+.21*self);
        float highlight=pow(max(dot(vn,halfvec),0.),mix(9.,29.,l));
        float specular=highlight*(.022+l*.156)*self;
        col+=vec3(.84,.89,.82)*specular;
        float edge=pow(1.-abs(dot(vn,v)),2.3);
        col+=vec3(.126,.189,.183)*edge*l*(.32+.68*lamp);
        col=mix(col,c*1.15,step(.985,l)*.71);
        col+=vec3(.017,.053,.065)*smoothstep(.23,.96,-vn.y)*(.6+.4*broad);
        float r=distanceM,fog=1.-exp(-r*.00172-r*r*.00000231);
        col=mix(col,fogTint,fog*.94);
        gl_FragColor=vec4(clamp(col,0.,1.),1.);
      }`});
  m.userData.keepAcrossChunks=true;
  materials.set(key,m);return m;
}
const vec=(x,y,z)=>[x,y,z];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const lng=a=>Math.hypot(...a);
const mul=(a,x)=>a.map(k=>k*x);
const norm=a=>mul(a,1/Math.max(.00001,lng(a)));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rock(b,p,R,D,H,N,tones,n,{lean=0,tilt=0,shear=0,polish=.03,blade=false}={}){
  const turn=n()*tau,off=Array.from({length:N},()=>.77+.42*n());
  const lifts=Array.from({length:N},()=>.38+.92*n());
  const freq=blade?[[0,.77],[.09,.97],[.21,1.03],[.79,.73],[.91,.62],[1.,.44]]
                  :[[0,.88],[.16,1.],[.25,.97],[.41,.88],[.48,.93],[.61,.76],[.69,.69],[.88,.60],[1.,.40]];
  const rows=freq.map(([f,m],k)=>Array.from({length:N},(_,i)=>{
    const a=i*tau/N+turn,stair=off[i]*(m+.14*(n()-.5)),lx=Math.cos(a)*R*stair,s=Math.sin(a)*D*stair;
    const erosion=(k===freq.length-1?lifts[i]*.12:lifts[i]*.054)*H;
    return vec(p[0]+lx+f*lean+shear*f*s,p[1]+H*f+.16*tilt*lx+erosion,p[2]+s+f*tilt*.34*R);
  }));
  for(let k=0;k<rows.length-1;k++)for(let j=0;j<N;j++){
    const i=(j+1)%N;
    const tile=tones[(k+Math.floor(n()*1.75))%tones.length];
    const la=(k%3===2?.78:.94)+.135*n();
    b.quad(rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i],tile,polish,la);
  }
  const apex=vec(p[0]+lean*.97,p[1]+H*(1.015+.088*n()),p[2]+tilt*.31*R);
  rows.at(-1).forEach((p,i,a)=>b.face(apex,a[(i+1)%N],p,tones[(4+Math.floor(n()*2))%tones.length],polish,.96+.083*n()));
}
function shard(b,p,w,d,h,lean,n,tones){
  const phase=n()*tau,D=5+Math.floor(n()*2);
  const peak=vec(p[0]+lean*w,p[1]+h*1.16,p[2]+(n()-.5)*d);
  const upper=[],base=[],root=[];
  for(let k=0;k<D;k++){
    const a=k*tau/D+phase,r=.86+.24*n();
    const x=r*Math.cos(a)*w,z=r*Math.sin(a)*d;
    root.push(add(p,vec(x*.61,-.16*w,z*.67)));
    base.push(add(p,vec(x,.17*h,z)));
    upper.push(add(p,vec(x*.68+lean*w*.77,h*(.73+(n()-.5)*.16),z*.68)));
  }
  for(let i=0;i<D;i++){
    const j=(i+1)%D;
    const c=tones[i%tones.length],top=tones[(i+2)%tones.length];
    b.quad(root[j],root[i],base[i],base[j],c,.22,.80);
    b.quad(base[j],base[i],upper[i],upper[j],c,.78,.96);
    b.face(upper[j],upper[i],peak,top,.86,1.02);
    // Narrow quartz growth bands interrupt long facets, with no neon wash.
    if(i%2===0){
      const P=mixV(base[i],upper[i],.33),Q=mixV(base[j],upper[j],.33),R=mixV(base[j],upper[j],.367),S=mixV(base[i],upper[i],.367);
      const bump=mul(norm(cross(sub(Q,P),sub(S,P))),-.013*w);
      b.quad(add(Q,bump),add(P,bump),add(S,bump),add(R,bump),tones[4],.72,.92);
    }
  }
}
const mixV=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function tube(b,centres,rx,rz,angles,faces,tones,n,shine=.16){
  const basis=centres.map((p,i)=>{
    const tangent=norm(sub(centres[Math.min(i+1,centres.length-1)],centres[Math.max(i-1,0)]));
    const ref=Math.abs(tangent[2])>.82?[0,1,0]:[0,0,1],v=norm(cross(tangent,ref));
    return [v,norm(cross(v,tangent))];
  });
  const rings=centres.map((p,i)=>Array.from({length:faces},(_,j)=>{
    const a=j*tau/faces+angles[i];
    return add(p,add(mul(basis[i][0],Math.cos(a)*rx[i]),mul(basis[i][1],Math.sin(a)*rz[i])));
  }));
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<faces;j++){
    const k=(j+1)%faces,v=(j+i)%tones.length;
    b.quad(rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j],tones[v],shine,.90+.18*n());
  }
  return rings;
}

// Fossilized pressure shells: an open architectural silhouette, not a
// sphere. The two submerged feet, nested shell, culvert neck, apertures,
// radial fins and ceramic ribs are all real silhouette-forming geometry.
const lensAt=v=>[v.at-6.3,v.side*(v.x+v.r*.06),v.y*.843];
const catchAt=v=>[v.at-40.3,v.side*Math.max(9.4,v.x-v.r*.60),.42];
function shellFrame(b,site,ctx,snap,n){
  const {start,low}=ctx,U=site.at-start,rootX=site.side*site.x;
  const P=snap(U,rootX,0).toArray(),A=site.angle;
  const X=vec(Math.cos(A),0,Math.sin(A)),F=vec(-Math.sin(A),0,Math.cos(A));
  const world=(x,y,z)=>add(P,add(mul(X,x),add(vec(0,y,0),mul(F,z))));
  const field=p=>snap(-p[2],p[0]-ctx.road(-p[2],0,0).x,0).y;
  const portal=(run,rise,forward,crop=0)=>{
    const left=world(-run,0,forward),right=world(run,0,forward);
    const ey=[field(left)-P[1]-1.45,field(right)-P[1]-1.45];
    const point=(a,offset,depth)=>{
      const s=Math.sin(a),c=Math.cos(a),t=.5+.5*c;
      const y=mix(ey[0],ey[1],t)+Math.pow(Math.max(0,s),1.12)*rise+s*offset;
      const drift=1.21*s*Math.pow(c,2)-.92*s;
      return world((run+offset)*c+site.side*drift+crop*s*s,y,forward+depth+.73*c*s+.77*s*s);
    };
    return point;
  };
  const build=(run,rise,forward,Th,Depth,crop)=>{
    const point=portal(run,rise,forward,crop);
    const Fins=low?12:18,arcs=low?3:4;
    const fit=(a,k)=>{
      const st=Math.sin(a),wh=Th*(1.17-.42*st+.09*Math.sin(7*a+site.kind));
      const dr=Depth*(1.23-.36*st+.11*Math.cos(9*a));
      const q=[[-1.28,-.92],[-1.01,.13],[-.89,.74],[-.38,1.01],[.35,.84],[.97,.36],[1.13,-.32],[.84,-1.08],[-.14,-1.17],[-1.28,-.92]][k];
      return point(a,q[0]*wh,q[1]*dr);
    };
    for(let j=0;j<Fins;j++){
      const a=.022+j*Math.PI/Fins,span=Math.PI/Fins,gap=span*((j===7||j===10||j===12)?.205:.083);
      for(let r=0;r<arcs;r++){
        const a0=a+(span-gap)*r/arcs,a1=a+(span-gap)*(r+1)/arcs;
        for(let k=0;k<9;k++){
          let pigment=shell[[6,3,4,5,2,1,3,0,7][k]];
          if(site.kind===1&&j%4===2&&k>=2&&k<=4)pigment=frost[k%frost.length];
          if(site.kind===2&&j%3===1&&k>=2&&k<=5)pigment=ember[k%ember.length];
          b.quad(fit(a0,k),fit(a1,k),fit(a1,k+1),fit(a0,k+1),pigment,.14+.061*k,.91+.12*n());
        }
      }
      for(let k=1;k<8;k++){
        const c=point(a-.028,0,0),d=point(a+span-gap+.02,0,0);
        b.face(c,fit(a,k),fit(a,k+1),shell[(k+6)%shell.length],.27,.80);
        b.face(d,fit(a+span-gap,k+1),fit(a+span-gap,k),shell[(k+6)%shell.length],.26,.83);
      }
    }
    // Separate ridges continue through the expansion gaps; honest depth on
    // the arches is visible as the bike goes past their far face.
    for(const v of [{r:-.92,d:.48,w:.14},{r:-.50,d:.92,w:.20},{r:.53,d:.75,w:.22},{r:.87,d:-.57,w:.15}]){
      const ct=[],r0=[],r1=[],tw=[];
      for(let j=0;j<=Fins*2;j++){
        const a=Math.PI*j/(Fins*2);
        ct.push(point(a,v.r*Th,v.d*Depth));r0.push(v.w*(1.43-.44*Math.sin(a)));
        r1.push(v.w*.9);tw.push(a*.12);
      }
      tube(b,ct,r0,r1,tw,low?4:5,[shell[2],shell[4],shell[5],shell[6]],n,.43);
    }
    for(let j=1;j<Fins-1;j+=2){
      const a=(j+.31)*Math.PI/Fins;
      if(site.kind===2&&j%3===1&&a>1.2&&a<2.33)continue;
      const rib=[],r0=[],r1=[],tw=[];
      const goal=(2.3+Math.sin(a)*1.34)*(site.kind===2?1.21:1.);
      for(let k=0;k<=6;k++){
        const v=k/6,h=Math.sin(v*Math.PI*.88);
        rib.push(point(a+(v-.4)*.041,h*goal+.34,mix(-Depth*1.28,Depth*1.12,v)+.9*h));
        r0.push(.241-.10*h);r1.push(.217-.12*h);tw.push(a+v*.49);
      }
      tube(b,rib,r0,r1,tw,low?4:5,[shell[4],shell[3],shell[6],shell[5]],n,.23);
    }
    return point;
  };
  const broad=build(site.r,site.y,-.5,site.kind===1?1.12:1.47,site.kind===2?2.63:2.97,site.kind===1?-2.5:1.2);
  const thin=build(site.r*.786,site.y*.804,-5.,.61,1.55,site.kind===1?1.75:-.40);
  for(let j=0;j<7;j++){
    const a=.21+(j+.5)*2.8/7,web=[],r0=[],r1=[],rot=[];
    for(let k=0;k<=5;k++){
      const t=k/5;
      web.push(add(mixV(broad(a,-.85,-1.6),thin(a,.38,1.03),t),vec(Math.sin(t*Math.PI)*.47,0,0)));
      r0.push(.19+.07*Math.cos(t*tau));r1.push(.26+.10*t);rot.push(.4*t);
    }
    tube(b,web,r0,r1,rot,5,[shell[1],shell[6],shell[5],shell[3]],n);
  }
  for(const side of [-1,1]){
    const pivot=world(side*site.r*.96,0,-1.68);
    pivot[1]=field(pivot)-.75;
    rock(b,pivot,site.r*.235,site.r*.48,2.31+n()*1.12,low?6:8,shell,n,{tilt:.24,lean:-side*.31});
    for(let j=0;j<(low?3:6);j++){
      const u=U+3.5+j*3.85+3.1*n(),rr=1.03+n()*1.9,x=rootX+side*site.r*(.79+n()*.42);
      const q=rockFoot(snap,u,x,rr,rr*1.99,.24).toArray();
      rock(b,q,rr,rr*1.69,.83+n()*2.22,7,stone,n,{lean:side*.72,polish:.141});
    }
  }
  installAperture(b,site,ctx,snap,n,side=>thin(Math.PI*.5+side*.37,.29,1.08));
}
function installAperture(b,site,ctx,snap,n,anchors){
  const {low,start}=ctx;
  const [s,x,h]=lensAt(site);
  // Analytic ground is deliberate here: this absolutely positions the crystal
  // aperture so the volume and not a nearby rock starts in its narrow slit.
  const lens=ctx.ground(s-start,x,h).toArray();
  const lampT=site.kind===1?frost:site.kind===2?ember:[0xb28b8c,0x946d80,0xffddbc,0xd9b6a8,0xffeacb,0x594e68];
  const receiver=catchAt(site);
  const to=ctx.ground(receiver[0]-start,receiver[1],receiver[2]).toArray(),dir=norm(sub(to,lens));
  const localX=norm(cross(dir,vec(0,1,0))),localY=norm(cross(localX,dir));
  const Aim=(x,y,z)=>add(lens,add(mul(localX,x),add(mul(localY,y),mul(dir,z))));
  // A ring with an actual recessed emitting face occludes its own neck.
  function aperture(ra,rb,depth,baseY,gloss){
    const Q=low?8:12;
    for(let i=0;i<Q;i++){
      const l=i*tau/Q,r=(i+1)*tau/Q,c=i%lampT.length;
      const pos=(a,w,Y,z)=>Aim(w*Math.cos(a),baseY+Y*Math.sin(a),z);
      const R=ra*(.80+.20*Math.sin(l*2.0+.90)**2),T=ra*(.80+.20*Math.sin(r*2.0+.90)**2);
      b.quad(pos(l,R,ra*.67,.32),pos(r,T,ra*.67,.32),pos(r,rb,rb*.63,depth),pos(l,rb,rb*.63,depth),lampT[c],gloss,.96);
      b.quad(pos(r,T,ra*.67,.32),pos(l,R,ra*.67,.32),pos(l,R*.71,ra*.54,-.72),pos(r,T*.71,ra*.54,-.72),lampT[(c+2)%lampT.length],.247,.87);
      b.face(Aim(0,baseY,depth-.03),pos(l,rb,rb*.63,depth-.03),pos(r,rb,rb*.63,depth-.03),
        lampT[4],1,.96);
    }
  }
  aperture(1.51,.62,.91,0,.69);
  aperture(.64,.26,1.28,-1.18,.64);
  for(const side of [-1,1]){
    const support=Array.from({length:9},(_,j)=>{
      const t=j/8;
      return add(mixV(anchors(side),Aim(side*.68,-.26,-.43),t),vec(side*Math.sin(t*Math.PI)*.61,-Math.sin(t*Math.PI)*.74,0));
    });
    tube(b,support,support.map((_,j)=>.34-j*.021),support.map((_,j)=>.68-j*.049),support.map((_,j)=>j*.13),6,shell,n,.22);
  }
  // Ground receiver: three shallow scalloped spits at the lit surface are
  // visible even with volumetrics disabled, naturally soaked into terrain.
  for(let j=0;j<(low?4:8);j++){
    const u=receiver[0]-start+1.61*n()-2.15*j,x=receiver[1]+site.side*(.3+j*.64+n()*.8);
    const r=.74+.71*n(),q=snap(u,x,-.095).toArray();
    rock(b,q,r,1.2*r,.08+.16*n(),7,lampT,n,{polish:.57,tilt:.1});
  }
}

// Second architectural species: seven separate curved nacre fins tuned
// toward one horizon. Each is a tapered double skin with a bowed
// honeycombed spine. None joins another across the skyline.
function tidalArray(b,site,ctx,snap,n){
  const u=site.at-ctx.start,P=snap(u,site.side*site.x,-.39).toArray();
  const flip=site.side,theta=site.angle*.66,si=Math.sin(theta),co=Math.cos(theta);
  const W=(x,y,z)=>add(P,vec(flip*(co*x-si*z),y,si*x+co*z));
  const field=p=>snap(-p[2],p[0]-ctx.road(-p[2],0,0).x,0).y-P[1];
  const Q=ctx.low?6:9,fins=ctx.low?6:8,frames=[];
  for(let j=0;j<fins;j++){
    const f=j/(fins-1),kx=mix(-.83,.94,f)*site.r,z0=-.78*site.r*Math.cos(Math.PI*f);
    const foot=W(kx,0,z0),y0=field(foot)-.95;
    const H=site.y*(.46+.62*Math.pow(Math.sin(Math.PI*(f*.79+.08)),.78));
    const stemR=site.r*(.115+.053*Math.sin(Math.PI*f));
    const heel=(t)=>[kx+Math.pow(t,1.54)*(2.04+6.21*f),y0+t*H,z0+.971*t*t*site.r-2.9*t];
    const centre=t=>{
      const [x,y,z]=heel(t);
      return W(x,y,z);
    };
    const ring=(t,a)=>{
      const [x,y,z]=heel(t);
      const radius=stemR*(.88-.26*t+.65*Math.sin(Math.PI*t)**1.41);
      const thickness=.73*(.96-.64*t+.39*Math.sin(Math.PI*t));
      return W(x+Math.cos(a)*radius,y+.36*Math.sin(a)*t,z+Math.sin(a)*thickness);
    };
    const rockbase=foot.slice();rockbase[1]=foot[1]+y0-.31;
    rock(b,rockbase,stemR*1.72,stemR*1.65,1.36+.63*n(),ctx.low?5:7,strata[2],n,{lean:1.33,tilt:.32,polish:.092});
    for(let k=0;k<Q;k++){
      const t0=k/Q,t1=(k+1)/Q;
      for(let m=0;m<8;m++){
        const a0=m*tau/8,a1=(m+1)*tau/8;
        const c=k%4===2?frost[(m+2)%frost.length]:[shell[6],frost[1],shell[2],shell[4],frost[3],shell[5],frost[5],shell[0]][m];
        b.quad(ring(t0,a0),ring(t0,a1),ring(t1,a1),ring(t1,a0),c,.32+.14*(m%3),.84+.22*n());
      }
    }
    for(let m=0;m<8;m++){
      const tip=centre(1.06),ta=m*tau/8,tb=(m+1)*tau/8;
      b.face(ring(1,ta),ring(1,tb),tip,frost[(m+2)%frost.length],.52,.83+.26*n());
    }
    for(const v of [-1,1]){
      const rib=[],radius=[],depth=[],rot=[];
      for(let k=0;k<=Q+2;k++){
        const t=.04+k*.95/(Q+2);rib.push(ring(t,v>0?.63:2.52));
        radius.push(.246-.10*t);depth.push(.18-.073*t);rot.push(t*.9*j);
      }
      tube(b,rib,radius,depth,rot,5,v>0?frost:shell,n,.34);
    }
    // Terminating striplets run along the curving front instead of turning
    // the blades into featureless flat signs. Slots remain open end-to-end.
    for(let k=0;k<(ctx.low?4:8);k++){
      const t=.24+.069*k,t1=t+.020;
      b.quad(ring(t,.14),ring(t,.67),ring(t1,.68),ring(t1,.13),frost[(k+3)%frost.length],.63,1.04);
    }
    frames.push(centre);
  }
  // Transverse bracing stays below the wing tips and preserves open gaps.
  for(let j=0;j<frames.length-1;j++){
    const A=frames[j](.57+.067*Math.sin(j)),B=frames[j+1](.55+.08*Math.sin(j+.4));
    const c=Array.from({length:7},(_,i)=>add(mixV(A,B,i/6),vec(0,-.48*Math.sin(i*Math.PI/6),.69*Math.sin(i*Math.PI/6))));
    tube(b,c,c.map((_,i)=>.39-.12*Math.sin(i*Math.PI/6)),c.map(()=>.29),c.map((_,i)=>i*.23),5,[frost[0],shell[1],shell[4],frost[3]],n,.18);
  }
  installAperture(b,site,ctx,snap,n,side=>frames[side===1?fins-2:Math.floor(fins*.35)](.74));
}

// Third species: an eroded mineralized sail. It split down its seam rather
// than leaving an intact arch. Tilted tabular slabs and needle ends reveal
// the laminae as the rider goes by.
function splitSail(b,site,ctx,snap,n){
  const u=site.at-ctx.start,P=snap(u,site.side*site.x,-.49).toArray();
  const angle=site.angle*1.37,side=site.side,co=Math.cos(angle),si=Math.sin(angle);
  const W=(x,y,z)=>add(P,vec(side*(x*co-z*si),y,x*si+z*co));
  const field=p=>snap(-p[2],p[0]-ctx.road(-p[2],0,0).x,0).y-P[1];
  const Q=ctx.low?4:6,orig=site.y;
  const pigments=[0x62536e,0xb08aa0,0xb99aa9,0xe4beae,0x9b87a8,0xc5aac2,0xeab7a4,0xa17d92];
  const stems=[];
  const shards=[
    [-.56,2.8,.63,.73,-2.7,5.7],[.06,-1.8,1.10,.92,-.3,7.5],[.43,-6.7,1.34,.80,6.0,3.08],
    [.73,-11.6,.90,.51,9.3,-4.36],[.94,-4.3,.55,.51,7.9,4.87]];
  for(let index=0;index<shards.length;index++){
    const [kx,kz,ht,w,fan,sweep]=shards[index],base=W(kx*site.r,0,kz);
    const y0=field(base)-1.21,tip=orig*ht,roots=[];
    // Offset mantle sheets leave gaps between floors and break unevenly at
    // their tips. The broad faces are creased all the way to the bedrock.
    for(let layer=0;layer<(ctx.low?2:3);layer++){
      const trim=layer*.059,xx=(.48-layer*.418)*site.r*w;
      const point=(t,j)=>{
        const rasp=Math.sin(index*3.3+7.7*t+layer*1.69),curve=Math.sin(1.9*t);
        const width=site.r*w*(.362+.12*Math.sin(Math.PI*t)-.308*t*t)*(1.-trim);
        const camber=[[-.84,-.81],[-1.,-.04],[-.64,.48],[-.12,1.],[.37,.64],[.87,.19],[.93,-.38],[.52,-.79],[-.12,-.87]];
        const [lx,lz]=camber[j],zoff=layer*2.4-2.48;
        return W(kx*site.r+xx*(.82-.49*t)+fan*curve+lx*width+rasp*.36,
          y0+tip*t*(1.-trim)+(.37+.46*t)*Math.sin(j*.83+index),
          kz+sweep*Math.pow(t,1.42)+zoff+lz*(1.33-.44*t)*w+lx*width*.275);
      };
      for(let k=0;k<Q;k++){
        const t0=k/Q,t1=(k+1)/Q;
        for(let j=0;j<9;j++){
          const l=(j+1)%9;
          const rockTone=pigments[(j+k+layer+2*index)%pigments.length];
          b.quad(point(t0,j),point(t0,l),point(t1,l),point(t1,j),rockTone,.12+.059*j,.84+.21*n());
        }
      }
      const end=add(point(1,3),vec(.34*side,.40+n()*1.56,-.53));
      for(let j=0;j<9;j++)b.face(end,point(1,j),point(1,(j+1)%9),pigments[(j+3)%pigments.length],.48,.89);
      for(const rib of [2,4]){
        const trace=Array.from({length:Q+3},(_,i)=>point(.22+i*.75/(Q+2),rib));
        tube(b,trace,trace.map((_,i)=>.162-.061*i/(Q+2)),trace.map(()=>.12),trace.map((_,i)=>i*.17),5,
          [shell[6],shell[5],shell[4],shell[2],frost[2]],n,.43);
      }
      roots.push(point(.62,3));
    }
    stems.push(roots[1]??roots[0]);
    const r=site.r*.24*w;
    rock(b,add(base,vec(0,y0-.27,.22)),r,r*1.62,2.86,w>.7?7:5,pigments,n,{lean:side*Math.abs(fan)*.19,tilt:.31,blade:true});
  }
  // Detached broken sheets accumulated below the breach in the long axis.
  for(let k=0;k<(ctx.low?6:10);k++){
    const x=site.side*(site.x+site.r*(.38+n()*.84)),U=u+1.4*k+2.51*n();
    const r=1.55+n()*3.37,d=r*(1.17+1.26*n());
    const p=rockFoot(snap,U,x,r,d,.28).toArray();
    rock(b,p,r,d,1.34+r*.52,6,pigments,n,{lean:site.side*r*.47,tilt:-.86,blade:true,polish:.21});
  }
  installAperture(b,site,ctx,snap,n,side=>stems[side===1?2:1]);
}

// Crust polygon bedding and visible terminations concentrate visual detail
// within the first 20 metres; the distant spires use only a few surfaces.
function saltCrust(b,ctx,snap,u,x,r,n,tones){
  const N=5+Math.floor(n()*3),ang=n()*tau,dx=r*(.54+n()*.32),a=[];
  for(let j=0;j<N;j++){
    const t=ang+tau*j/N,rz=(.37+n()*.55);
    const du=Math.sin(t)*r*rz,v=Math.cos(t)*dx*rz;
    a.push([u+du,x+v]);
  }
  const p=snap(u,x,.031).toArray(),rim=a.map(([u,x])=>snap(u,x,.044).toArray());
  rim.forEach((q,i)=>{
    const R=rim[(i+1)%N],pick=tones[Math.floor(n()*tones.length)];
    b.face(p,q,R,pick,.31,.79+.133*n());
    if(n()<.44){
      const k=mixV(q,R,.19),m=mixV(q,R,.72),s=mixV(k,p,.19),t=mixV(m,p,.15);
      k[1]+=.018;m[1]+=.018;s[1]+=.025;t[1]+=.025;
      b.quad(k,m,t,s,tones.at(-2),.36,.87);
    }
  });
}

const foregrounds={
  56317:{vein:frost,deposits:[
    [-105,-11.7,1.77,4.3,2.45,-.97],[-72,-16.1,3.24,8.2,2.6,-.77],
    [-66,-23,4.23,11.72,4.6,-2.0],[-52,-33.5,6.82,14.23,7.85,-3.89],
    [-31,-52.5,7.47,20.7,10.6,-3.63],[-1,-69.9,12.69,23.5,17.73,-5.3],
    [-56,12.39,1.31,3.9,1.81,.61],[-35,14.2,2.63,4.47,2.59,.92],
    [36,55.9,8.63,12.1,10.44,2.84],[61,70.7,12.5,16.7,15.9,4.45]
  ],fans:[[-67,-12.2,11],[-46,10.1,9],[-19,-15.9,8]],stone:[0x778091,0xa2a4ae,0x8292a3,0xcfbbc1,0xe6cfc5,0xa6a2ad]},
  90561:{vein:[0x655b81,0x947fa5,0xb6a4c0,0x9c85ad,0xe6ccd5,0x705979],deposits:[
    [-108,10.1,1.36,3.83,1.30,.5],[-72,14.1,2.72,6.7,5.06,1.71],
    [-63,20.36,3.67,8.39,9.12,2.19],[-40,31.35,6.25,14.5,14.4,6.1],
    [-14,50.5,7.95,18.1,21.45,8.03],[12,75.2,12.35,25.3,23.27,7.68],
    [-59,-10.82,1.31,3.51,3.23,-1.22],[-35,-13.7,2.12,5.82,4.35,-1.74],
    [29,-56.2,8.31,12.4,13.98,-4.44],[53,-79.2,10.28,18.4,17.47,-5.88]
  ],fans:[[-65,11.9,9],[-48,-10.24,10],[-37,14.7,8]],stone:[0x685971,0x917992,0x6f6e88,0xc9a6b5,0xd8b4bc,0x9f829c]}
};
function siteForeground(b,site,ctx,snap,n,shadows){
  const f=foregrounds[site.at];if(!f)return;
  const U=site.at-ctx.start,late=site.kind===2;
  for(const [d,x,r,depth,h,lean] of f.deposits){
    const u=U+d;

    if(ctx.low&&Math.abs(x)>24)continue;
    // Small detached plates hold a natural scale transition to these ledges.
    for(let j=0;j<3;j++){
      const z=u+r*.21*j-1.85*n(),xr=x+Math.sign(x)*(r*.73+j*r*.51);
      const R=r*(.15+.14*n());
      const q=rockFoot(snap,z,xr,R,R*1.85,.24).toArray();
      rock(b,q,R,R*1.32,R*(.72+.83*n()),6,f.stone,n,{lean:lean*.29,tilt:.54,blade:true});
    }
  }
  for(const [d,x,count] of f.fans)for(let j=0;j<(ctx.low?Math.ceil(count*.61):count);j++){
    const z=U+d+j*1.42-1.63*n(),xr=x+Math.sign(x)*(n()*3.67+j*.52);
    const h=(1.25+1.49*n())*(.74+.27*Math.sin(j*.73))*(late?.91:1.07);
    const R=.14+.29*h,q=snap(z,xr,-.21).toArray();
    shard(b,q,R,R*.68,h,Math.sign(x)*(.32+.89*n()),n,f.vein);
  }
}
const shades=new WeakMap();
function groundShade(T,group,snap,length,widthAt,sites,low){
  const vertices=[],opacity=[],sides=low?7:10;
  for(const [u,x,r,d,h,op] of sites){
    // Project the short contact penumbra downsun; survey terraces cast to
    // the lower right, while the shadow under each foot stays anchored.
    const swing=Math.min(h*.68,6.8),run=Math.min(h*.96,9.9);
    const locate=(u,x)=>{
      const step=clamp(u,.005,length-.005);
      const offset=Math.sign(x)*Math.max(widthAt(step)+.92,Math.abs(x));
      return snap(step,offset,.038);
    };
    const c=locate(u-run*.28,x+swing*.28),rim=[];
    for(let j=0;j<sides;j++){
      const a=tau*j/sides,f=.60+.40*Math.cos(a-.98)**2;
      const du=Math.sin(a)*(d+run*.58)*f,dv=Math.cos(a)*(r+swing*.61)*f;
      rim.push(locate(u-run*.33+du,x+swing*.35+dv));
    }
    for(let j=0;j<sides;j++){
      vertices.push(...c.toArray(),...rim[j].toArray(),...rim[(j+1)%sides].toArray());
      opacity.push(op,0,0);
    }
  }
  if(!vertices.length)return;
  let shader=shades.get(T);
  if(!shader){
    shader=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3,
      vertexShader:`attribute float strength;varying float c;void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);c=strength*(1.-smoothstep(46.,159.,-v.z));
        gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying float c;void main(){float a=pow(c,1.035);
        if(a<.009)discard;gl_FragColor=vec4(.135,.131,.211,a);}`});
    shader.userData.keepAcrossChunks=true;shades.set(T,shader);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('strength',new T.Float32BufferAttribute(opacity,1));
  const o=new T.Mesh(geo,shader);o.name='Nacre contact penumbras';o.renderOrder=2;group.add(o);
}

// Small break-offs below the shelf. Each fragment has a sunk base, a split
// edge and a canted upper face. Clusters follow the meandering wave run-up.
function* swashChips(b,ctx,snap,shadows){
  const {length,start,seed,low,widthAt}=ctx,N=random(seed^0x2ab0469);
  for(const side of [-1,1]){
    let k=0;
    for(let along=3+N()*3;along<length-1;along+=4.5+7.8*N()){
      const s=start+along,span=.67+1.89*N(),layer=strata[stageAt(s)];
      const radial=1.23+2.14*N()+.32*Math.sin(s*.45);
      const count=3+Math.floor(5*N());
      const width=widthAt(along);
      for(let j=0;j<count;j++){
        const u=clamp(along+(N()-.49)*span*2,0,length),size=(.08+.52*N()**2)*(j===0?1:.62);
        const x=side*(width+Math.max(.97+size*1.71,radial+1.42*N()-.58)),h=size*(.34+.63*N());
        const a=N()*tau,n=5+Math.floor(N()*2),p=snap(u,x).toArray(),rim=[],top=[];
        const hue=layer[Math.floor(N()*layer.length)];
        const D=.84+.63*N();
        for(let i=0;i<n;i++){
          const t=a+i*tau/n,l=size*(.77+.21*N());
          const dx=l*Math.cos(t),dz=l*Math.sin(t)*D;
          rim.push([p[0]+dx,p[1]-size*.49,p[2]+dz]);
          top.push([p[0]+dx*.74+.10*size,p[1]+h*(.58+.30*Math.sin(t+.64)+.23*N()),p[2]+dz*.82]);
        }
        if(low&&j>2)continue;
        for(let i=0;i<n;i++){
          const next=(i+1)%n;
          b.quad(rim[i],rim[next],top[next],top[i],hue,.16,.81);
          if(i>0&&i<n-1)b.face(top[0],top[i],top[next],hue,.22,.98);
        }
        if(size>.29)shadows.push([u,x,size*1.49,size*D*1.39,h,.54]);
      }
      if(++k%13===0)yield;
    }
  }
}

function* tidalLagoon(ctx,mat){
  const b=batch(ctx.anchor.x,-ctx.start),{THREE:T,group,length,start}=ctx;
  for(const side of [-1,1]){
    const steps=Math.ceil(length/5);
    let last;
    for(let i=0;i<=steps;i++){
      const u=i*length/steps,s=start+u;
      const subsidence=smooth(.06,.72,-side*fault(s));
      const elevation=-5.9-71*(1-subsidence)-7.4*(1-smooth(-70,390,s))-71*smooth(107200,107980,s);
      const row=[6.9,101].map(x=>ctx.road(u,side*x,elevation).toArray());
      if(last&&elevation>-55){
        b.quad(last[0],row[0],row[1],last[1],0x5aa6c3,-1);
      }
      last=row;
    }
  }
  b.finish(T,group,mat,'Alien / tidal water basin');
}
export function* buildSection(ctx){
  const {THREE:T,group,length,start,index,seed,low,widthAt}=ctx;
  const snap=terrainContact(group,ctx.ground).snap,n=random(seed^1712811);
  const stage=stageAt(start+.5*length),tones=strata[stage],ore=stage===0?frost:stage===1?ember:stage===2?frost:stone;
  const mat=material(T,ctx),detail=batch(),shadows=[];
  yield* mineralWorld(ctx,snap,mat,sites,shadows);
  yield* tidalLagoon(ctx,mat);
  const chips=batch();
  yield* swashChips(chips,ctx,snap,shadows);
  chips.finish(T,group,mat,'Alien / bank spalls');
  (group.userData.fieldLod??=[]).push([group.children.at(-1),{visible:false}]);
  const dense=start<1150?1.12:1.;
  for(let j=0;j<(low?24:48)*dense;j++){
    const u=mix(.4,Math.max(.4,length-.4),n()),side=n()<.5?-1:1,eye=widthAt(u);
    if(length<9)break;
    const r=(.20+2.99*n()**2.76)*(.65+.51*n()),x=(eye+1.14+r*1.46+14.8*n()**1.47)*side;
    const dz=r*(.66+n()*1.17),joint=n()>.88;
    if(joint){
      const p=rockFoot(snap,u,x,r,dz,.26).toArray();
      const h=r*(.54+n()*.71);
      rock(detail,p,r,dz,h,low?5:6,tones,n,{lean:(n()-.5)*.8,tilt:n()-.5,polish:.085});
      if(r>.48)shadows.push([u,x,r*1.35,dz*1.29,h,.31]);
    }else saltCrust(detail,ctx,snap,u,x,r,n,n()<.23?ore:tones);
    if(j%14===13)yield;
  }
  const patches=low?4:7;
  for(let j=0;j<patches;j++){
    if(length<12)break;
    const u=mix(2,length-2,(j+.17+.67*n())/patches),side=n()<.5?-1:1;
    const x=side*(widthAt(u)+3.65+n()*18.3),R=.27+.83*n();
    for(let k=0;k<(low?3:5);k++){
      const U=clamp(u+(k-1.1)*(1.11+.85*n()),0,length),v=x+side*k*(.33+n()*.57);
      const w=R*(.83-.11*k+.37*n());
      const p=snap(U,v,-w*.14).toArray();
      shard(detail,p,w,.81*w,w*(2.02+n()*1.91),side*(.38+n()*.61),n,ore);
    }
  }
  if(index===0){
    // Slender blade terminal at the outside of the first highway curve.
    // Its companions are all grounded to the rendered mesh, not placed in
    // a perfectly straight sequence along a coordinate axis.
    for(let j=0;j<(low?8:15);j++){
      const u=84+j*2.84+1.7*n(),x=-11.3-n()*5.7-.46*j+1.3*Math.sin(j*.85);
      const h=(1.6+1.86*n())*Math.pow(Math.sin(Math.PI*(j+2)/19),.72);
      const R=.18+.23*h,p=snap(u,x,-.23).toArray();
      shard(detail,p,R,R*.74,h,-.35-.68*n(),n,j%4===0?ember:frost);
    }
  }
  detail.finish(T,group,mat,'Alien / broken mineral pavement and crystalline termini');

  yield;
  for(const site of sites){
    if(site.at<start||site.at>=start+length)continue;
    const artist=batch(),rr=random(seed^6631813);
    if(site.kind===0)shellFrame(artist,site,ctx,snap,rr);
    else if(site.kind===1)tidalArray(artist,site,ctx,snap,rr);
    else splitSail(artist,site,ctx,snap,rr);
    scarpIntake(artist,site,ctx,snap,rock,tube,shadows);
    siteForeground(artist,site,ctx,snap,rr,shadows);
    artist.finish(T,group,mat,'Alien / '+site.code+' / '+['vaulted shell','tidal array','fractured sail'][site.kind]);
    for (const d of [-1,1])shadows.push([site.at-start,site.side*site.x+d*site.r,site.r*.33,6.31,6.4,.48]);
    yield;
  }
  groundShade(T,group,snap,length,widthAt,shadows,low);
}
export const createEnvironment=alienSky;

export function lightPaths({s,low,artLighting,road,ground,emit}){
  let closest=null,nearest=Infinity;
  for(const v of sites){
    const advance=v.at-s;
    if(advance>173||advance<-27)continue;
    const delta=Math.abs(advance-48);
    if(delta<nearest){nearest=delta;closest=v;}
  }
  if(!closest)return;
  const from=ground(...lensAt(closest)),to=ground(...catchAt(closest));
  const strength=smooth(closest.at-173,closest.at-116,s)*(1-smooth(closest.at+3,closest.at+27,s));
  const start=from.clone().lerp(to,.075);
  const tint=closest.kind===1?[.781,.979,.989]:closest.kind===2?[.988,.727,.522]:[.995,.874,.733];
  emit({from:start,to,radius:[.66,4.49],aspect:.70,density:strength*(.105+(artLighting?.overcast??.35)*.07),color:tint});
  if(!low&&closest.kind!==2){
    const foot=to.clone().lerp(ground(closest.at-19,closest.side*(closest.x+7.7),.35),.75);
    const smaller=from.clone().lerp(foot,.08);
    smaller.y-=1.09;smaller.z+=.83;
    emit({from:smaller,to:foot,radius:[.36,2.94],aspect:.61,density:strength*.058,color:tint});
  }
}
