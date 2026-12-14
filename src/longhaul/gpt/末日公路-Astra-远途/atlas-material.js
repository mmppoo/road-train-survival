import {shadowGLSL as shadowCode} from './scene-shadow.js';
// Long-haul atlas surfaces. The high-resolution shading samples are from
// locally bundled, CC0 photographic captures, separated into actual normal,
// albedo and roughness. The terrain and road ribbons are still real geometry.
// No camera blur, flat grading overlay, or dependence on external assets.
const recipes={
 // exposed stone, foliage, diffuse pattern, near-normal amplitude
 coast:[0,0,0,0],night:[.52,.27,.32,.42],snow:[.48,.015,.23,.42],
 rain:[.57,.08,.29,.39],wasteland:[.88,.01,.62,.72],city:[.47,.061,.37,.46],
 mines:[.93,.12,.62,.73],volcanic:[.94,.01,.63,.73],salt:[.71,.0,.38,.51],
 wetland:[.35,.69,.38,.45],forest:[.41,.82,.43,.54],upland:[.61,.69,.53,.61],
 cyberpunk:[.65,.045,.33,.54],alien:[.83,.024,.60,.72],otherworld:[.45,.82,.47,.56]
};
const secondary={night:'basalt',wasteland:'basalt',volcanic:'basalt',alien:'basalt',mines:'basalt',wetland:'mud',forest:'mud'};
export function atlasUniforms(T,stock){
 const f=stock?.files;
 const v=(key)=>({value:f?.[key]??null});
 const buffer=new T.Vector4();
 return {atlasStone:v('cliff-d'),atlasStoneN:v('cliff-n'),atlasStoneR:v('cliff-a'),atlasLoam:v('heather-d'),atlasLoamN:v('heather-n'),atlasLoamR:v('heather-a'),atlasAggregate:v('track-d'),atlasAggregateN:v('track-n'),atlasAggregateR:v('track-a'),atlasAsphalt:v('asphalt-d'),atlasAsphaltN:v('asphalt-n'),atlasAsphaltR:v('asphalt-a'),atlasAlt:v('cliff-d'),atlasAltN:v('cliff-n'),atlasAltR:v('cliff-a'),atlasAltGain:{value:0},atlasSurface:{value:buffer}};
}
export function setAtlasRecipe(uniforms,left,right,t,stock,enabled){
 const target=uniforms.atlasSurface.value;
 if(!stock||!enabled){target.set(0,0,0,0);uniforms.atlasAltGain.value=0;return;}
 const pick=secondary[(t<.50?left:right).id];
 const alt=pick&&stock.files[pick+'-d'];
 if(alt){
   uniforms.atlasAlt.value=alt;uniforms.atlasAltN.value=stock.files[pick+'-n'];uniforms.atlasAltR.value=stock.files[pick+'-a'];
 }
 // Replacing a sampler inside the chapter blend cannot produce a sharp
 // pavement/waterside color swap: the extra layer falls away at the join.
 const allowance=secondary[left.id]===secondary[right.id]?1:Math.min(1,Math.abs(t-.50)*3.55);
 uniforms.atlasAltGain.value=alt?allowance:0;
 const a=recipes[left.id]??recipes.upland,b=recipes[right.id]??recipes.upland;
 target.set(...a.map((n,i)=>n+(b[i]-n)*t));
}

const common=`
uniform sampler2D atlasStone,atlasStoneN,atlasStoneR,atlasLoam,atlasLoamN,atlasLoamR,atlasAggregate,atlasAggregateN,atlasAggregateR;
uniform vec4 atlasSurface;
uniform sampler2D atlasAsphalt,atlasAsphaltN,atlasAsphaltR,atlasAlt,atlasAltN,atlasAltR;
uniform float atlasAltGain;
float atlasL(vec3 c){return dot(c,vec3(.236,.675,.089));}
vec3 atlasWeights(vec3 n){
 vec3 w=pow(max(abs(n),vec3(.001)),vec3(4.0));
 return w/max(.0001,dot(w,vec3(1.)));
}
vec3 atlasTri(sampler2D tex,vec3 q,vec3 w,float density){
  vec3 uv=q*density;
  return w.x*texture2D(tex,uv.zy).rgb+w.y*texture2D(tex,uv.xz).rgb+w.z*texture2D(tex,uv.xy).rgb;
}
vec3 atlasNormal(sampler2D tex,vec2 uv,vec3 p,vec3 n,float power){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec2 ux=dFdx(uv),uy=dFdy(uv);
  vec3 v=cross(dy,n),w=cross(n,dx),u=v*ux.x+w*uy.x,b=v*ux.y+w*uy.y;
  float l=inversesqrt(max(.0001,max(dot(u,u),dot(b,b))));
  vec3 d=texture2D(tex,uv).xyz*2.-1.;
  d.xy*=power;d.z=max(.22,d.z);
  return normalize(mat3(u*l,b*l,n)*d);
}
`;

export const atlasGround=common+`
vec3 atlasBed(vec3 p,vec3 n,vec3 c,vec2 at,float height,vec3 light,float shadow,float d){
  if(atlasSurface.z<.001)return c;
  // Real texture metric: two independent scales, swizzled far sample and
  // a broad half-tone settle the tile without hiding real fractures.
  float fade=1.-smoothstep(160.,800.,d),fine=1.-smoothstep(29.,112.,d);
  float wet=clamp(weather.x,0.,1.);
  vec3 uv=vec3(.87*at.x+.37*height,height,.84*at.y+.166*at.x);
  vec3 m=atlasWeights(n);
  float edge=smoothstep(.127,.51,1.-n.y);
  float pattern=grainLevels(vec2(at.x*.061+at.y*.013,at.y*.077-height*.083));
  float scree=smoothstep(.43,.74,pattern+.29*edge)*atlasSurface.x;
  float sod=atlasSurface.y*(1.-edge)*smoothstep(.36,.66,pattern+.03);
  vec3 S=atlasTri(atlasStone,uv,m,.34),L=atlasTri(atlasLoam,uv,m,.19);
  vec3 far=atlasTri(atlasStone,uv.yzx+vec3(1.7,8.4,.19),m,.078);
  float dyed=mix(atlasL(S),atlasL(L),sod);
  float overlay=atlasAltGain*smoothstep(.24,.71,pattern+.18*edge)*(.77+.23*sod);
  if(overlay>.001)dyed=mix(dyed,atlasL(atlasTri(atlasAlt,uv+vec3(.76,1.7,4.6),m,.50)),overlay*.71);
  float mult=clamp(.57+.82*dyed+.29*atlasL(far),.65,1.43);
  vec2 D=vec2(uv.x+.47*uv.z,uv.y*.86+uv.z*.409)*.49;
  vec2 G=vec2(uv.x+.039*uv.z,uv.z-.23*uv.x)*.41;
  vec3 crease=atlasNormal(atlasStoneN,D,p,n,atlasSurface.w*.91);
  vec3 mat=atlasNormal(atlasLoamN,G,p,n,atlasSurface.w*.56);
  vec3 bend=normalize(mix(crease,mat,sod));
  if(overlay>.001)bend=normalize(mix(bend,atlasNormal(atlasAltN,mix(D,G,sod)*1.28,p,n,atlasSurface.w*.68),overlay*.63));
  float relief=(dot(light,bend)-dot(light,n))*(.29+.54*shadow);
  float fieldAO=mix(texture2D(atlasStoneR,D*.84).r,texture2D(atlasLoamR,G*.62).r,sod);
  if(overlay>.001)fieldAO=mix(fieldAO,texture2D(atlasAltR,G*.97).r,overlay*.64);
  float bed=max(.24,1.+relief*.81*fade*fine);
  vec3 outc=c*mix(.93+.14*pattern,mult*bed*(.82+.22*fieldAO),fade*atlasSurface.z);
  vec3 hues=mix(vec3(.977,.931,.862),vec3(.938,1.031,.884),sod);
  outc=mix(outc,outc*hues,fade*(scree*.20+sod*.25));
  outc*=1.-wet*.09*fade*(1.-sod);
  return outc;
}
`;

export const atlasRoad=common+`
vec3 atlasPavement(vec3 p,vec3 n,vec3 c,vec2 at,vec2 local,vec3 light,float shadow,float d,vec4 paving){
  if(atlasSurface.w<.001)return c;
  float base=1.-smoothstep(26.,151.,d);
  float foil=1.-smoothstep(.018,.172,length(fwidth(at)));
  float mixCell=grainLevels(vec2(at.x*.59+at.y*.017,at.y*.083));
  vec2 q=vec2(at.x*.61+.038*at.y,at.y*.507+.053*at.x);
  float tar=(1.-smoothstep(.10,.73,paving.x))*.92;
  vec2 ar=vec2(q.x*.76+q.y*.12,q.y*.72-q.x*.065);
  vec3 D=mix(texture2D(atlasAggregate,q).rgb,texture2D(atlasAsphalt,ar).rgb,tar),R=mix(texture2D(atlasAggregateR,q).rgb,texture2D(atlasAsphaltR,ar).rgb,tar);
  float near=min(1.,base*(.18+.82*foil));
  vec3 bump=normalize(mix(atlasNormal(atlasAggregateN,q,p,n,atlasSurface.w*(.42+.38*paving.x)),atlasNormal(atlasAsphaltN,ar,p,n,atlasSurface.w*.63),tar));
  float bright=max(.38,1.+(.82*dot(light,bump)-.82*dot(light,n))*(.38+.62*shadow));
  float shown=near*atlasSurface.z*(.58+.42*paving.y);
  float g=atlasL(D);
  float shoulder=smoothstep(.70,.994,abs(local.x-.5)*2.);
  float range=(g*.72+mixCell*.27+R.r*.21+.47);
  c*=mix(1.,range*bright,shown);
  c+=mix(vec3(.044,.038,.030),vec3(.105,.085,.058),paving.x)*shown*shoulder*smoothstep(.41,.74,g);
  return c;
}
`;

// Opt-in on actual per-zone standard/phong materials, not on cards or sky.
// Reuses the existing geometric sun-occlusion depth map. Streaming object
// transforms are respected, and no extra light/camera pass is rendered.
const received=new WeakMap();
export function shadeAtlasMaterial(m,uniforms,gain=.63){
 if(!m||(!m.isMeshStandardMaterial&&!m.isMeshPhongMaterial&&!m.isMeshPhysicalMaterial)||received.has(m))return m;
 const base=m.onBeforeCompile,key0=m.customProgramCacheKey();
 received.set(m,true);
 m.onBeforeCompile=(s,renderer)=>{
  base.call(m,s,renderer);
  s.uniforms.reliefDepth=uniforms.reliefDepth;s.uniforms.reliefMatrix=uniforms.reliefMatrix;
  s.uniforms.reliefState=uniforms.reliefState;s.uniforms.atlasSun=uniforms.lightDir;
  s.uniforms.atlasReceiveGain={value:gain};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAtlasPosition;')
   .replace('#include <project_vertex>',`#include <project_vertex>
    vec4 atlasLocal=vec4(transformed,1.);
    #ifdef USE_BATCHING
     atlasLocal=batchingMatrix*atlasLocal;
    #endif
    #ifdef USE_INSTANCING
     atlasLocal=instanceMatrix*atlasLocal;
    #endif
    vAtlasPosition=(modelMatrix*atlasLocal).xyz;
 `);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     varying vec3 vAtlasPosition;
     uniform float atlasReceiveGain;uniform vec3 atlasSun;
     ${shadowCode}
   `).replace('#include <opaque_fragment>',`
    vec3 atlasFaceN=normalize(cross(dFdx(vAtlasPosition),dFdy(vAtlasPosition)));
    if(dot(atlasFaceN,atlasSun)<0.)atlasFaceN=-atlasFaceN;
    float atlasSunStrength=rideSun(vAtlasPosition,atlasFaceN,atlasSun);
    outgoingLight*=mix(vec3(.56,.64,.75),vec3(1.),1.-atlasReceiveGain*(1.-atlasSunStrength));
    #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>key0+'|atlas-receiver-1';
 m.needsUpdate=true;return m;
}
