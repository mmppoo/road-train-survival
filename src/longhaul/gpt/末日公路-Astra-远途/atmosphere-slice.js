// Isolated art candidate. Every deck is derived from world-fixed projection
// and moving deformation, not a screen tint or noise over the entire image.
// Snow and upland only; keep the baseline material elsewhere.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const clouds=`
uniform vec3 artOrigin; // absolute camera in metres; immune to tile rebases
uniform vec4 artState;  // profile, blend, cloud cover, sun opening
uniform float artFlow;  // monotonic actual ride time, never wall clock
float artHash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float artField(vec2 p){
  vec2 a=floor(p),v=fract(p);v=v*v*(3.-2.*v);
  return mix(mix(artHash(a),artHash(a+vec2(1.,0.)),v.x),
             mix(artHash(a+vec2(0.,1.)),artHash(a+vec2(1.)),v.x),v.y);
}
float artBillow(vec2 p){
  vec2 v=p;
  float y=.57*artField(v);
  v=mat2(1.96,-.71,.71,1.96)*v+vec2(4.71,11.32);
  y+=.28*artField(v);
  v=mat2(1.76,-.91,.91,1.76)*v;
  return y+.15*artField(v+17.20);
}
vec2 artWind(vec2 p,float shear){
  const mat2 axis=mat2(.91,-.414,.414,.91);
  return axis*p+artFlow*vec2(.0067*shear,-.0028*shear);
}
vec2 artPoint(vec3 d,float altitude,float scale,float minimum){
  // Use an actual camera-to-layer intersection until the far hemisphere
  // saturates. This keeps the horizon from degenerating to a hard noise line.
  float y=max(abs(d.y),minimum);
  float reach=abs(altitude-artOrigin.y)/y;
  return (artOrigin.xz+d.xz*reach)*scale;
}
uniform vec4 archBody[12];
uniform vec3 archSize[12];
// Optical length through an oriented, bounded world ellipsoid. The density
// is softly eroded *in* 3D, not printed onto a distant horizontal plane.
vec4 artMass(vec3 rayDir,vec3 center,vec3 extent,vec3 solar,vec3 cold,vec3 pearl,float upland){
  vec3 inv=1./extent;
  vec3 ro=(artOrigin-center)*inv, rd=rayDir*inv;
  float aa=dot(rd,rd),bb=dot(ro,rd),cc=dot(ro,ro)-1.;
  float crossSub=bb*bb-aa*cc;
  if(crossSub<=0.)return vec4(0.);
  float span=sqrt(crossSub)/aa;
  float mid=-bb/aa;
  if(mid+span<0.||mid>5650.)return vec4(0.);
  float n=max(145.,mid-span*.76);
  vec3 q=(artOrigin+rayDir*n-center)*inv;
  vec3 core=normalize(q*inv);
  float erosion=artBillow(q.xz*2.7+q.y*vec2(2.3,-1.4))*.66+
       artField(q.yx*3.6+q.z*vec2(-2.1,.81))*.34;
  float optics=clamp(span*3.05/length(extent),.0,1.87);
  float edge=smoothstep(.039,.42,optics+(erosion-.52)*.43);
  float sunFacet=max(0.,dot(core,solar));
  float corona=pow(max(dot(rayDir,solar),.0),20.);
  float form=smoothstep(-.15,.85,core.y)*.44+sunFacet*.49+.20*corona;
  float hazing=smoothstep(990.,5420.,mid);
  float inLight=clamp(.25+form+.31*(erosion-.53),.0,.98);
  vec3 paint=mix(cold,pearl,inLight);
  paint=mix(paint,haze,hazing*.36);
  float attenuation=exp(-optics*(.82+.31*erosion));
  // A near cloud may intersect the camera's volume. Feather its
  // contribution instead of creating a straight slab at mid==140 m.
  float localEntry=smoothstep(138.,419.,mid);
  float coverage=edge*(1.-attenuation)*localEntry*(1.-smoothstep(4820.,5650.,mid));
  return vec4(paint,coverage*(1.-.24*hazing));
}
vec3 artSkydome(vec3 d){
  float upland=artState.x,cover=artState.z,opening=artState.w;
  vec3 solar=normalize(lightDir);
  vec3 heading=normalize(cross(vec3(0.,1.,0.),solar));
  float h=d.y, facing=dot(d,solar), polar=max(facing,0.);
  float lateral=dot(d,heading);
  float mist=1.-smoothstep(-.058,.198,h);
  vec3 rich=mix(vec3(.135,.275,.493),vec3(.188,.402,.636),upland);
  vec3 atmosphere=mix(mix(haze,vec3(.766,.809,.884),.30-upland*.14),
                      rich,smoothstep(-.085,.55,h));
  vec3 nearWhite=mix(vec3(.965,.926,.823),vec3(1.0,.841,.647),upland);
  vec3 coldLight=mix(vec3(.671,.773,.924),vec3(.706,.841,1.),upland);
  float scatter=pow(polar,6.3)*(.45+.55*mist);
  atmosphere=mix(atmosphere,nearWhite,scatter*(.216+.188*opening));
  atmosphere=mix(atmosphere,haze,mist*.32);

  // High, fast ice filaments. Narrow ridges in a deformed directional
  // field survive, smooth-edged from the asphalt rather than random specks.
  vec2 farPoint=artWind(artPoint(d,4900.,.00051,.094),1.57);
  vec2 fiber=farPoint*vec2(1.35,3.55);
  float fiberBreak=artField(farPoint*.67+6.32);
  float weave=artField(fiber+vec2(.66,-1.06)*fiberBreak);
  float fine=artBillow(fiber*vec2(.75,1.60)+weave*.73);
  float cirrus=smoothstep(.58,.80,.61*fine+.39*fiberBreak)*
       smoothstep(.092,.235,h)*(.31-upland*.09);
  vec3 farDye=mix(coldLight,nearWhite,.17+.45*polar);
  atmosphere=mix(atmosphere,farDye,cirrus);

  // A single opening gathers the light on the facing rim. The absence of
  // cloud through the rim is a geometric envelope, not a pasted sun glow.
  float a=dot(d,normalize(cross(solar,heading)));
  vec2 eye=vec2(lateral/(.263+upland*.04),a/(.117+upland*.038));
  float curl=artField(eye*1.31+10.64)-.5;
  float aperture=length(vec2(eye.x+.23*curl,(eye.y-.16*curl)*(.94+.29*curl)));
  float sunGap=(1.-smoothstep(.44,1.46,aperture))*smoothstep(.51,.91,polar);
  float gap=opening*sunGap;
  float unequalWindow=pow(clamp(sunGap,0.,1.),1.17);
  atmosphere=mix(atmosphere,nearWhite,unequalWindow*(.20+.25*opening)+.12*pow(polar,42.)*gap);

  // Finite drawn-down cloud bodies. Front silhouettes switch off at
  // the valley opening, but the sky isn't physically stretched into slats.
  vec3 col=atmosphere;
  vec3 slate=mix(vec3(.160,.266,.440),vec3(.364,.535,.695),upland);
  vec3 pearl=mix(vec3(.771,.836,.941),nearWhite,.33+.31*polar);
  float outLight=0.;
  vec3 caught=vec3(0.);
  float enough=0.;
  for(int k=0;k<12;k++){
    vec4 l=archBody[k];
    if(l.w<.001)continue;
    vec4 r=artMass(d,l.xyz,archSize[k],solar,slate,pearl,upland);
    float strength=r.a*l.w*(1.-.77*unequalWindow);
    caught+=r.rgb*strength;
    enough+=strength;
    outLight=1.-(1.-outLight)*(1.-strength);
  }
  col=mix(col,caught/max(.001,enough),outLight);
  // A smooth distant lightning-free blue haze over the ground-cloud sea.
  // Rounded banks are actual low cloud bodies, not a horizon noise texture.
  float valley=smoothstep(-.087,-.040,h)*(1.-smoothstep(.004,.109,h));
  col=mix(col,mix(haze,coldLight,.41),valley*mix(.10,.21,upland)*(1.-outLight));
  return clamp(col,0.,1.);
}
`;

export function createSliceAtmosphere(THREE,look,scene){
  const sky=look.sky,old=sky.material,oldOrder=sky.renderOrder;
  // Read the same lights that are reset by look.change each frame, before
  // biome environments add their own lamps. Never retint local warm pools.
  const key=scene.children.find(x=>x.isDirectionalLight);
  const values={...old.uniforms,artOrigin:{value:new THREE.Vector3()},
      artState:{value:new THREE.Vector4()},artFlow:{value:0},
      artPhoto:{value:null},artPhotoTurn:{value:0},artPhotoAmount:{value:0},
      archBody:{value:Array.from({length:12},()=>new THREE.Vector4())},
      archSize:{value:Array.from({length:12},()=>new THREE.Vector3(1,1,1))}};
  const fragment=old.fragmentShader.replace(/void main\s*\(\s*\)/,'void originalSkyMain()');
  const mat=new THREE.ShaderMaterial({
    uniforms:values,side:THREE.DoubleSide,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:old.vertexShader.replace(',.999,1.',',.999999,1.'),
    fragmentShader:fragment+clouds+`
      uniform sampler2D artPhoto;
      uniform float artPhotoTurn,artPhotoAmount;
      void main(){
        vec3 d=normalize(ray);
        vec3 r=artSkydome(d);
        if(artPhotoAmount>0.){
          vec2 uv=vec2(atan(d.x,-d.z)/6.28318530718+.5+artPhotoTurn,asin(clamp(d.y,-1.,1.))/3.14159265359+.5);
          vec3 ph=texture2D(artPhoto,uv).rgb;
          r=mix(r,ph,artPhotoAmount*smoothstep(-.035,.082,d.y));
        }
        if(artState.y<.999){originalSkyMain();r=mix(gl_FragColor.rgb,r,artState.y);}
        gl_FragColor=vec4(r,1.);
      }`
  });
  const artLighting={kind:null,weight:0,overcast:0,open:0,ambient:1,keyDir:old.uniforms.lightDir.value};
  function reset(){
    if(sky.material!==old){sky.material=old;sky.renderOrder=oldOrder;}
    artLighting.kind=null;artLighting.weight=0;
  }
  function update({left,right,blend,s,time,cameraWorld,fieldSky=null}){
    const choose=v=>v.id==='snow'?0:v.id==='upland'?1:-1;
    const A=choose(left),B=choose(right);
    if(A<0&&B<0){reset();return null;}
    const w=A===B?1:A>=0?1-blend:blend,k=A>=0?A:B,zone=A>=0?left:right;
    // The owning environment switches at the half-blend. Reach zero
    // by that point even when a neighbor owns its sky.
    const amount=smooth(.50,.864,w);
    if(!sky.visible||amount<.001){reset();return null;}
    // Broad meteorological district identities survive across a 108km scene.
    // This is deliberately slow. Actual flakes and glare are authored by snow.js.
    const leg=s-zone.t0;
    const lowBand=.5+.5*Math.sin(leg*.00063+.8);
    const v=.5+.5*Math.cos(leg*.00107-1.27);
    const crest=smooth(155,338,leg)*(1-smooth(437,524,leg));
    const lee=smooth(405,524,leg)*(1-smooth(589,672,leg));
    const closing=smooth(579,722,leg)*(1-smooth(805,1010,leg));
    const overcast=k===0?clamp(.55+.17*lowBand+.09*v+.11*crest+.08*closing-.105*lee,.47,.91):.31+.25*lowBand+.09*v;
    const open=k===0?clamp(.78-.24*overcast-.07*crest-.05*closing+.20*lee,.46,.88):.88-.22*overcast;
    const sectorSpan=2780,sector=Math.floor(leg/sectorSpan)+0;
    for(let j=0;j<12;j++){
      const r=Math.floor(j/3)+sector-1,l=j%3,from=r*sectorSpan;
      const phase=Math.sin(13.791*r+7.26*l+k*5.293);
      const anchor=time-(zone.t0+from)/21;
      const drift=132*Math.sin(.015*anchor+.73*l);
      const centerZ=-(zone.t0+from+(l===2?2260:1570)+phase*154+drift*.47);
      if(k===0){
        const x=(l===0?-603:l===1?-276:1185)+phase*78+drift;
        const y=(l===0?801:l===1?901:761)+phase*81;
        const weight=(l===2?.38:l===1?.71:.91)*(.77+.38*overcast);
        values.archBody.value[j].set(x,y,centerZ,Math.min(.995,weight));
        values.archSize.value[j].set(l===2?710:740,l===0?291:225,l===2?515:540);
      }else{
        const x=(l===0?-640:l===1?-298:860)+phase*85+drift;
        const y=(l===0?181:l===1?371:844)+phase*(l===2?81:37);
        const weight=(l===2?.61:l===1?.72:.90)*(.77+.44*overcast);
        values.archBody.value[j].set(x,y,centerZ,Math.min(.995,weight));
        values.archSize.value[j].set(l===2?765:890,l===0?155:l===1?170:225,l===2?520:735);
      }
    }
    values.artOrigin.value.copy(cameraWorld);
    values.artFlow.value=time; // does not depend on origin or browser wall clock
    values.artState.value.set(k,amount,overcast,open);
    const fieldBlend=k===1&&fieldSky?.actualSky.value?.image?smooth(1510,1990,leg)*(1-smooth(106580,107420,leg)):0;
    values.artPhoto.value=fieldSky?.actualSky.value??null;
    values.artPhotoTurn.value=fieldSky?.sphereTurn.value??0;
    values.artPhotoAmount.value=.57*fieldBlend;
    sky.material=mat;sky.renderOrder=500;
    artLighting.kind=k===0?'snow':'upland';
    artLighting.weight=amount;artLighting.overcast=overcast;artLighting.open=open;
    artLighting.ambient=1-amount*(.08+.09*overcast);
    // Only the standard daylight prop light, not custom scene color or lamps.
    if(key)key.intensity*=1+amount*(.13*open-.17*overcast);
    return artLighting;
  }
  return {update,reset};
}
