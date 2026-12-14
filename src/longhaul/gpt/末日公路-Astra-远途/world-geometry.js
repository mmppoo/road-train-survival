import {futureWorks} from './future-transit.js';
import {addShorelineCraft} from './tactile-shoreline.js';
import {masonryReveal} from './impact-masonry.js';
import {vergeGeometry} from './impact-verges.js';
import {makeHorizon} from './scenic-horizon.js';
import {atlasUniforms,atlasGround,atlasRoad,setAtlasRecipe,shadeAtlasMaterial} from './atlas-material.js';
import {customGround as legacyUplandGround} from './zones/upland.js';
import {buildFieldSection} from './zones/highland-field-geometry.js';
import {FIELD_END} from './highland-field-fit.js';
import * as THREE from '../../../../vendor/three/three.module.min.js';
import {CHUNK,clamp,mix,smooth,random} from './world-route.js';
import {surfaces} from './spatial-formation.js';
import {shadowGLSL} from './scene-shadow.js';
import {spatialStructures} from './zones/spatial-structures.js';
import {spatialSurface,spatialDetail} from './zones/spatial-detail.js';
import {landscapeDepth} from './zones/landscape-depth.js';
export {THREE};
const srgb=c=>new THREE.Color(c).convertLinearToSRGB();
// [terrain daylight, saturation in shadow, exposed mineral texture, spark flecks].
// The ground only uses this response; road/props/sky keep the biome's own grade.
const groundStyles={
  coast:[1,.78,.64,.27],night:[.48,.84,.61,.11],snow:[.97,.68,.79,.19],rain:[.68,.71,.48,.09],
  wasteland:[1.04,.85,.95,.18],city:[.79,.68,.38,.06],mines:[.88,.71,.87,.14],
  volcanic:[.72,.65,1.18,.13],salt:[.95,.62,.44,.21],wetland:[.77,.94,.39,.09],
  forest:[.81,1.04,.54,.11],upland:[.99,.96,.75,.24],
  cyberpunk:[.74,.78,.54,.09],alien:[.93,.78,1.17,.29],otherworld:[.97,.98,.81,.24]
};

const noise=`
float grainHash(vec2 q){
 vec3 p=fract(vec3(q.x,q.y,q.x)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float grainNoise(vec2 c){
 vec2 x=floor(c),v=fract(c);v=v*v*(3.-2.*v);
 return mix(mix(grainHash(x),grainHash(x+vec2(1.,0.)),v.x),mix(grainHash(x+vec2(0.,1.)),grainHash(x+1.),v.x),v.y);
}
float grainLevels(vec2 p){
 return .55*grainNoise(p)+.254*grainNoise(p*2.11+.39)+.128*grainNoise(p*4.34-1.2)+.068*grainNoise(p*8.47+.512);
}
`;
const terrainVertex=`
varying vec3 p,n,albedo;varying vec2 at;varying float terrainY;
attribute vec2 routeXY;attribute float worldS,worldHeight;
void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normal;albedo=color;at=vec2(routeXY.x,worldS);terrainY=worldHeight;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
`;
export function worldLook(stock=null,atlasEnabled=true){
  const uniforms={...atlasUniforms(THREE,stock),
    haze:{value:srgb(0x9daac1)},sky:{value:srgb(0x507bc9)},horizon:{value:srgb(0xd8b39c)},
    lightDir:{value:new THREE.Vector3(.42,.51,-.69).normalize()},sun:{value:srgb(0xffdf9a)},stamp:{value:0},
    weather:{value:new THREE.Vector2()},impactMix:{value:new THREE.Vector4()},reliefDepth:{value:null},reliefMatrix:{value:new THREE.Matrix4()},reliefState:{value:new THREE.Vector2(0,1/1024)},bridgeSky:{value:0},surfaceRelief:{value:new THREE.Vector4(0,0,0,0)},terrainResponse:{value:new THREE.Vector4(1,1,1,1)},stretch:{value:544},cameraWorldHeight:{value:0},camFog:{value:.00054}
  };
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    side:THREE.DoubleSide,depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;
      void main(){vec2 f=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);ray=vec3(position.xy/f,-1.)*mat3(viewMatrix);gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader:`${noise}
    uniform vec3 haze,sky,horizon,sun,lightDir;uniform vec2 weather;uniform float stamp,bridgeSky;varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float h=d.y;
      vec3 c=mix(horizon,sky,smoothstep(-.04,.42,h));
      c=mix(haze,c,smoothstep(-.065,.071,h));
      float glow=max(dot(d,lightDir),0.);
      c+=sun*(.203*pow(glow,10.)+.586*smoothstep(.99964,.99987,glow));
      float openness=1.-weather.x*.5;
      vec2 plane=d.xz/max(.096,h+.125);
      float bed=grainLevels(plane*vec2(2.2,3.43)+vec2(.021*stamp,-.004*stamp));
      float plume=grainLevels(plane*vec2(3.88,4.82)+vec2(.39*bed,-.10+stamp*.013));
      float clouds=smoothstep(.46-.103*weather.x,.706,bed*.62+plume*.38)*smoothstep(-.012,.14,h);
      vec3 tops=mix(vec3(.43,.464,.571),vec3(.982,.941,.905),smoothstep(.41,.81,plume));
      tops=mix(tops,horizon,mix(.23,.45,weather.x));
      c=mix(c,tops,clouds*(.58+weather.x*.21)*openness);
      vec3 bridge=mix(horizon,sky,smoothstep(-.04,.43,h));
      bridge=mix(haze,bridge,smoothstep(-.065,.076,h));
      gl_FragColor=vec4(mix(c,bridge,bridgeSky),1.);
    }`
  }));
  sky.name='continuous-zone-skydome';sky.frustumCulled=false;sky.renderOrder=-100;
  const fog=new THREE.FogExp2(0x8097ba,.00055);
  const light=new THREE.DirectionalLight(0xffe1ab,2.2), bounce=new THREE.HemisphereLight(0xc3d7ff,0xb49c67,1.14);
  function sceneLook(scene){scene.fog=fog;scene.add(sky,light,bounce);}
  function change(world,d,time,arrival=null){
    // A chapter opened from the route selector introduces its own light
    // immediately. Continuous driving keeps the old geographical blend.
    const [a,b,t]=arrival?[arrival,arrival,0]:world.blends(d);
    const color=(name,p=a.palette,q=b.palette)=>srgb(p[name]).lerp(srgb(q[name]),t);
    uniforms.haze.value.copy(color('fog'));
    uniforms.sky.value.copy(color('sky'));
    uniforms.horizon.value.copy(color('horizon'));
    uniforms.bridgeSky.value=a===b?0:1-smooth(.0,.54,Math.abs(t-.5)*2);
    const key=(z)=>z.keyLight??(z.id==='night'?[-.29,.43,-.83]:[.40,.31,-.83]);
    const va=key(a),vb=key(b);
    uniforms.lightDir.value.set(mix(va[0],vb[0],t),mix(va[1],vb[1],t),mix(va[2],vb[2],t)).normalize();
    uniforms.sun.value.copy(srgb(a.sun??0xffdbb0).lerp(srgb(b.sun??0xffdbb0),t));
    uniforms.weather.value.set(mix(a.wetness??0,b.wetness??0,t),mix(a.stoneDarkness??0,b.stoneDarkness??0,t));
    const land=z=>{
      const q=groundStyles[z.id]??groundStyles.upland;
      return [z.terrainLight??q[0],q[1],q[2],q[3]];
    };
    const l0=land(a),l1=land(b);
    uniforms.terrainResponse.value.set(...l0.map((v,i)=>mix(v,l1[i],t)));
    const f0=surfaces[a.id]??surfaces.upland,f1=surfaces[b.id]??surfaces.upland;
    uniforms.surfaceRelief.value.set(...f0.map((v,i)=>mix(v,f1[i],t)));
    setAtlasRecipe(uniforms,a,b,t,stock,atlasEnabled);
    uniforms.camFog.value=mix(a.fogDensity??.00051,b.fogDensity??.00051,t);
    uniforms.stamp.value=time;
    fog.color.copy(uniforms.haze.value).convertSRGBToLinear();fog.density=uniforms.camFog.value;
    // Normally only artists adding standard props need direct lights; custom
    // materials use the shared physically fixed direction and palette.
    light.color.copy(uniforms.sun.value).convertSRGBToLinear();
    light.intensity=mix(a.daylight??(a.id==='night'?.49:2.41),b.daylight??(b.id==='night'?.49:2.41),t);
    light.position.copy(uniforms.lightDir.value).multiplyScalar(124);
    bounce.color.copy(uniforms.sky.value).lerp(uniforms.horizon.value,.50).convertSRGBToLinear();
    bounce.groundColor.setHex(0xb49c67);
  }
  const ground=new THREE.ShaderMaterial({
    uniforms,vertexColors:true,side:THREE.DoubleSide,vertexShader:terrainVertex,
    fragmentShader:`${noise}
    ${shadowGLSL}
    varying vec3 p,n,albedo;varying vec2 at;varying float terrainY;
    uniform vec3 haze,lightDir;uniform float camFog;uniform vec2 weather;uniform vec4 terrainResponse,surfaceRelief,impactMix;
    uniform float cameraWorldHeight;
    ${atlasGround}
    void main(){
      float r=distance(cameraPosition,p);
      vec3 normal=normalize(n);
      // Feed actual triangle shading with a second, filtered height field.
      // Derivatives project this metric field onto the true geometry normal.
      vec2 coords=vec2(at.x+.192*terrainY,at.y*.858+.412*terrainY);
      float nearBump=1.-smoothstep(.042,.49,length(fwidth(coords)));
      float pebbles=grainNoise(coords*7.5),crust=grainNoise(coords*18.2);
      float thread=grainNoise(coords*vec2(5.3,1.74)+vec2(terrainY*.725,0.));
      float skin=(grainNoise(coords*.83)*.061+.014*pebbles+.007*crust+
                  .023*surfaceRelief.x*thread)*nearBump;
      vec3 vx=dFdx(p),vy=dFdy(p),crossX=cross(vy,normal),crossY=cross(normal,vx);
      float denom=dot(vx,crossX);
      vec3 grad=(dFdx(skin)*crossX+dFdy(skin)*crossY)*sign(denom)/max(abs(denom),.0001);
      normal=normalize(normal-grad*vec3(.63,.50,.63));
      float sun=clamp(.27+.86*dot(normal,lightDir),.0,1.);
      float shadow=rideSun(p,normal,lightDir);
      sun*=.34+.66*shadow;
      float shelf=clamp(1.12-normal.y,0.,1.);
      float fold=grainLevels(vec2(at.x,terrainY*.62)+vec2(at.y*.32,at.y*.044)*.14);
      // Ground details are continuous in zone coordinates; the terrain itself
      // joins the adjacent chunk at exactly the same cross section.
      float dust=grainLevels(vec2(at.x*.29,at.y*.167));
      float fleck=grainNoise(vec2(at.x*2.4,at.y*2.6));
      float fine=1.-smoothstep(.10,1.73,length(fwidth(at)));
      float crack=smoothstep(.62,.85,fold+.18*shelf);
      vec3 shade=mix(vec3(.402,.428,.547),vec3(.502,.626,.799),terrainResponse.y*.48);
      vec3 face=albedo*mix(shade,vec3(1.245,1.130,.963),sun*terrainResponse.x);
      float weathering=grainLevels(vec2(.109*at.x+.022*at.y,.074*at.y-terrainY*.19));
      float bedding=fract(terrainY*.183+.023*at.x+.63*weathering+.316*fold);
      float stratum=(1.-smoothstep(.026,.108,bedding))*shelf*terrainResponse.z;
      float cover=smoothstep(.41,.68,.53*dust+.47*weathering)*(1.-smoothstep(.27,.58,shelf));
      face*=.766+.265*fold+.234*dust+fine*.226*(fleck-.49);
      face=mix(face,face*vec3(.597,.637,.714)+vec3(.029,.035,.049)*terrainResponse.x,crack*shelf*.73*terrainResponse.z);
      face*=1.-.226*stratum;
      face+=albedo*mix(vec3(.098,.138,.057),vec3(.027,.042,.031),weather.x)*cover;
      face+=vec3(.12,.084,.032)*fine*smoothstep(.49,.8,fleck)*sun*terrainResponse.w;
      float cluster=grainLevels(coords*.21+vec2(4.2,9.9));
      float micro=smoothstep(.40,.77,cluster*.55+grainNoise(coords*vec2(2.19,1.16))*.45);
      float fault=smoothstep(.022,.217,abs(sin(terrainY*6.4+.106*at.x+.045*at.y+fold*3.87)));
      float bedDark=(1.-fault)*shelf*surfaceRelief.w;
      float ice=surfaceRelief.z*smoothstep(.39,.83,.6*pebbles+.42*crust);
      float grow=surfaceRelief.y*smoothstep(.45,.70,cluster+.12*dust)*(1.-smoothstep(.21,.42,shelf));
      face*=.72+.20*terrainResponse.x+.18*micro-.24*bedDark;
      face=mix(face,face*vec3(.72,1.15,.56)+vec3(.021,.052,.013),grow*.59);
      face+=vec3(.085,.079,.062)*nearBump*ice*sun*.22;
      face*=1.-nearBump*.086*surfaceRelief.x*(1.-crust);
      // Air density increases low in the ravine, not at a focus plane.
      // Near silhouettes stay crisp while distant ridge faces lose contrast.
      float heightAtten=exp(-abs(cameraWorldHeight-terrainY)*.009);
      float airBasin=smoothstep(96.,553.,r)*(1.-smoothstep(680.,2180.,r))*heightAtten;
      face*=mix(vec3(1.),vec3(.91,.946,1.01),airBasin*.45);
      float fog=1.-exp(-pow(r*camFog,1.63));
      face=atlasBed(p,normal,face,at,terrainY,lightDir,shadow,r);
      float matteLit=clamp(.12+.89*dot(normal,lightDir),0.,1.)*shadow;
      vec3 soilTone=mix(vec3(.83,.925,1.11),vec3(1.54,1.39,.981),matteLit);
      float turf=impactMix.y*(1.-smoothstep(.14,.52,shelf));
      float tile=grainLevels(coords*.43+vec2(12.66,-22.7));
      vec3 fieldGold=mix(vec3(.98,1.36,.60),vec3(1.42,1.41,.704),smoothstep(.27,.76,tile));
      vec3 newFace=face*soilTone;
      newFace=mix(newFace,newFace*fieldGold+vec3(.014,.021,.005)*matteLit,turf*.83);
      face=mix(face,newFace,impactMix.x*.78);
      face*=mix(vec3(.53,.63,.78),vec3(1.),shadow);
      gl_FragColor=vec4(mix(face,haze,smoothstep(.01,1.,fog)+airBasin*.132*(1.-fog)),1.);
    }`
  });
  const road=new THREE.ShaderMaterial({
    uniforms,vertexColors:true,side:THREE.DoubleSide,
    vertexShader:terrainVertex.replace('varying vec2 at;','varying vec2 at,path;attribute vec4 roadStyle;attribute vec3 shoulderHue;varying vec4 paving;varying vec3 edgeHue;')
      .replace('terrainY=worldHeight;','terrainY=worldHeight;path=uv;paving=roadStyle;edgeHue=shoulderHue;'),
    fragmentShader:`${noise}
    ${shadowGLSL}
    varying vec3 p,n,albedo,edgeHue;varying vec2 at,path;varying vec4 paving;
    uniform vec3 haze,lightDir;
    uniform vec4 impactMix;
    uniform float camFog;uniform vec2 weather;
    ${atlasRoad}
    void main(){
      float r=distance(cameraPosition,p),detail=1.-smoothstep(46.,164.,r);
      float fd=length(fwidth(at)),near=1.-smoothstep(.030,.158,fd);
      vec2 fineUV=vec2(at.x,path.y);
      float washes=grainLevels(at*vec2(1.173,.219)),clump=grainLevels(at*vec2(2.8,.97));
      float particulate=grainNoise(fineUV*vec2(17.,25.)),bits=grainNoise(fineUV*vec2(32.1,41.2));
      float shoulder=abs(path.x-.5)*2.;
      float verge=smoothstep(.68,.98,shoulder+.218*(clump-.46)+.095*(particulate-.47));
      float rut=abs(shoulder-.487+.131*(washes-.48)+.056*(clump-.48));
      float tread=(1.-smoothstep(.021,.182,rut));
      float light=clamp(dot(normalize(n),lightDir)*1.52,.0,1.);
      vec3 c=albedo*(.73+.29*washes+near*.221*(particulate-.38)-.13*tread);
      float shadow=rideSun(p,normalize(n),lightDir);
      // Patches are irregular flush repairs, with a short shallow lip on the
      // sunlit edge. They break up old pavement but don't recolour the sky.
      vec2 block=at/vec2(2.04,7.67)+.11*vec2(clump,washes);
      vec2 cell=floor(block),part=abs(fract(block)-.5);
      float border=max(part.x,part.y);
      float repair=smoothstep(.59,.92,grainHash(cell+41.7))*paving.z;
      float seams=(1.-smoothstep(.017,.052+fwidth(border),abs(border-.383)))*repair;
      c*=1.-detail*(.19*repair*(1.-smoothstep(.31,.408,border))+.218*seams);
      c+=detail*repair*vec3(.056,.049,.040)*smoothstep(.36,.394,border)*(1.-smoothstep(.414,.472,border))*light;
      // Dry trail families, broad ochre twin wheel-worn strips, and the fine
      // dark grit at a verge. Forest and highland use dirt, city retains asphalt.
      float meander=grainLevels(vec2(at.x*.58+at.y*.029,at.y*.278));
      float axle=1.-smoothstep(.007,.29,rut+.114*(clump-.5)+.13*(meander-.55));
      float weeds=smoothstep(.42,.72,washes*.47+clump*.29+meander*.29+verge*.34-.44*axle);
      vec3 compact=mix(edgeHue*vec3(.55,.515,.431),edgeHue*vec3(1.14,.99,.821),
                         .39*washes+.31*clump+.34*meander+.12*light);
      compact*=.72+.333*axle+.252*near*(particulate-.44);
      compact=mix(compact,vec3(.30,.369,.105)*(.76+.312*washes),min(.81,weeds*.83+paving.x*.117*verge)*paving.x);
      c=mix(c,compact,paving.x*(.82+.18*verge));
      c=mix(c,edgeHue*(.645+.43*washes+.089*bits),verge*(.247+.23*paving.y)*(.41+.52*paving.x));
      // Angled pieces of stone with their own near-side recess and light face.
      vec2 grid=fineUV*vec2(14.6,12.7);
      vec2 bed=floor(grid),chip=fract(grid)-.5+.45*(vec2(grainHash(bed+7.2),grainHash(bed+3.91))-.5);
      float gate=smoothstep(.54-.19*verge,.79,grainHash(bed+56.31));
      float dist=length(chip*vec2(1.17,.79)+.042*particulate)-(.084+.292*grainHash(bed+41.89));
      float aa=clamp(fwidth(dist),.026,.19);
      float grit=1.-smoothstep(-aa,aa*.71,dist);
      float nearby=1.-smoothstep(-aa,aa,dist+.32*chip.x-.13*chip.y);
      c*=1.-detail*near*gate*nearby*(1.-grit)*.26*paving.y;
      c=mix(c,mix(albedo,edgeHue,.28+.59*verge)*(.91+.68*chip.x+.211*particulate),
          grit*gate*near*detail*paving.y*(.23+.29*verge));
      float shine=clamp(weather.x*.43+near*.067,0.,1.);
      c+=vec3(.161,.149,.129)*light*(.21-.11*paving.x);
      c+=vec3(.307,.391,.477)*pow(max(0.,dot(reflect(normalize(p-cameraPosition),normalize(n)),lightDir)),11.)*shine;
      float fog=1.-exp(-pow(r*camFog,1.64));
      c=atlasPavement(p,normalize(n),c,at,path,lightDir,shadow,r,paving);
      float gritPlus=grainLevels(vec2(at.x*5.31,at.y*6.63)+n.xz*.37);
      float sunDust=impactMix.x*impactMix.y*(1.-weather.x)*paving.x*(1.-smoothstep(15.,138.,r));
      float sunRake=smoothstep(.19,.88,dot(normalize(n),lightDir))*shadow;
      vec3 loam=c*mix(vec3(1.04,1.015,.919),vec3(1.37,1.25,1.011),sunRake);
      c=mix(c,loam+(.019+.032*sunRake)*vec3(1.0,.78,.49)*(gritPlus-.22),sunDust*.84);
      c*=mix(vec3(.49,.58,.69),vec3(1.),shadow);
      gl_FragColor=vec4(mix(c,haze,smoothstep(.01,1.,fog)),1.);
    }`
  });
  const lane=new THREE.ShaderMaterial({
    uniforms,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,side:THREE.DoubleSide,
    vertexShader:terrainVertex.replace('varying vec2 at;','varying vec2 at,path;attribute vec4 roadStyle;varying float paint;')
      .replace('terrainY=worldHeight;','terrainY=worldHeight;path=uv;paint=roadStyle.w;'),
    fragmentShader:`${noise}
      varying vec3 p,n,albedo;varying vec2 at,path;varying float paint;uniform vec3 haze;uniform float camFog;
      void main(){
        float grit=grainNoise(vec2(path.x*6.,at.y*26.));
        float wear=grainNoise(vec2(path.x*3.,at.y*.74));
        float rubble=grainLevels(vec2(at.x*.41,at.y*.138));
        if(abs(at.x)<.3 && fract(at.y/13.6+.028*grit)>.46)discard;
        float fog=1.-exp(-pow(distance(cameraPosition,p)*camFog,1.67));
        float edge=1.-smoothstep(.326,.50,abs(path.x-.5)+.136*(grit-.48));
        gl_FragColor=vec4(mix(albedo*(.72+.27*grit+.09*wear),haze,fog),edge*mix(smoothstep(.22,.428,grit+.158*wear),.89,smoothstep(.032,.17,fwidth(at.y)))*(1.-fog)
          *smoothstep(.19,.89,paint+.27*rubble)*(.29+.71*paint));
      }`
  });
  const verge=new THREE.ShaderMaterial({
    uniforms,vertexColors:true,side:THREE.DoubleSide,
    vertexShader:`varying vec3 w,dye;uniform float stamp;attribute float flex;
      void main(){w=(modelMatrix*vec4(position,1.)).xyz;
        w.x+=flex*(.123*sin(stamp*2.31+position.x*.67-position.z*.34)+.033*sin(stamp*3.79+position.z*.83));
        w.z+=flex*.086*cos(stamp*2.16-position.z*.19);
        dye=color;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`${noise} varying vec3 w,dye;uniform vec3 haze,lightDir;uniform float camFog;
      void main(){
        float r=distance(cameraPosition,w);
        if(smoothstep(70.,137.,r)>grainHash(gl_FragCoord.xy))discard;
        vec3 n=normalize(cross(dFdx(w),dFdy(w)));
        float l=smoothstep(-.36,.70,dot(n,lightDir));
        vec3 lit=dye*mix(vec3(.76,.82,.93),vec3(1.17,1.07,.86),l);
        gl_FragColor=vec4(mix(lit,haze,1.-exp(-r*camFog)),1.);
      }`
  });
  const spatial=spatialSurface(THREE,{uniforms});
  return {sceneLook,sceneFog:fog,change,sky,ground,road,lane,verge,spatial,light,bounce,uniforms,set:new Set([ground,road,lane,verge,spatial])};
}

function colorCache(world){
  const cache=new Map();
  return (d,key,x=0,p=world.pose(d))=>{
    const [a,b,t]=world.blends(d);
    const get=z=>{
      const id=z.id+'/'+key;
      if(!cache.has(id))cache.set(id,srgb(z.palette[key]));
      if(key==='ground'&&typeof z.module.terrainColor==='function'){
        const out=z.module.terrainColor({s:d-z.t0,x,edge:Math.max(0,Math.abs(x)-p.w),base:p.y,defaultColor:z.palette.ground,zone:z});
        if(Number.isFinite(out))return srgb(out);
        if(out?.isColor)return out.clone().convertLinearToSRGB();
      }
      return cache.get(id);
    };
    return get(a).clone().lerp(get(b),t);
  };
}
function* meshShape(world,sec,anchor,rows,columns,coords,key,mat,look){
  const pos=[],uv=[],routeS=[],worldS=[],worldHeight=[],routeXY=[],colors=[],hue=[],profile=[],normals=[],idx=[];
  // Disconnected strips share row samples and a single indexed draw, without bridging the gaps.
  const strips=Array.isArray(coords)?coords:[coords], stride=(columns+1)*strips.length;
  function h(d,x,wp,profile){
    if(key==='asphalt'||key==='lane')return wp.y+world.crown(x,d,wp.w,profile)+(key==='lane'?.014:0);
    return world.groundHeight(d,x,wp);
  }
  for(let j=0;j<=rows;j++){
    const d=j===rows?sec.globalStart+sec.length:sec.globalStart+sec.length*j/rows;
    const u=d-sec.globalStart,wp=world.pose(d),s=d-sec.zone.t0;
    const back=world.pose(d-.7),front=world.pose(d+.7);
    const [z0,z1]=world.blends(d);
    const dynamic=key==='ground'&&(z0.module.terrainColor||z1.module.terrainColor);
    const tone=dynamic?null:look(d,key,0,wp);
    const styled=key==='asphalt'||key==='lane',paving=styled?world.pavement(d):null,edgeColor=styled?look(d,'shoulder',0,wp):null;
    const backStyle=styled?world.pavement(d-.7):null,frontStyle=styled?world.pavement(d+.7):null;
    for(const sample of strips)for(let i=0;i<=columns;i++){
      const f=i/columns,x=sample(f,wp,u,d,paving),variation=key==='ground'?1+.094*Math.sin(d*.0081+x*.029)+.075*Math.cos(d*.026-x*.11):1;
      const y=h(d,x,wp,paving);
      pos.push(wp.x+x-anchor.x,y-anchor.y,-u);
      uv.push(f,u);routeS.push(s);worldS.push(d);worldHeight.push(y);routeXY.push(x,s);
      const palette=tone??look(d,key,x,wp);
      colors.push(palette.r*variation,palette.g*variation,palette.b*variation);
      if(styled){profile.push(...paving);hue.push(edgeColor.r,edgeColor.g,edgeColor.b);}
      // Both incident meshes query the same absolute derivative, so their
      // lighting stays continuous even at a floating-origin shift.
      const atX=(h(d,x+.35,wp,paving)-h(d,x-.35,wp,paving))/.70;
      const atZ=(h(d+.7,x,front,frontStyle)-h(d-.7,x,back,backStyle)-atX*(front.x-back.x))/1.4;
      const k=1/Math.hypot(atX,1,atZ);
      normals.push(-atX*k,k,atZ*k);
      if(j&&i){
        const a=pos.length/3-1;
        idx.push(a-stride-1,a-stride,a,a,a-1,a-stride-1);
      }
    }
    if(j>0&&j%Math.max(2,Math.floor(124/stride))===0)yield;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('routeS',new THREE.Float32BufferAttribute(routeS,1));
  g.setAttribute('worldS',new THREE.Float32BufferAttribute(worldS,1));
  g.setAttribute('worldHeight',new THREE.Float32BufferAttribute(worldHeight,1));
  g.setAttribute('routeXY',new THREE.Float32BufferAttribute(routeXY,2));
  if(profile.length){g.setAttribute('roadStyle',new THREE.Float32BufferAttribute(profile,4));g.setAttribute('shoulderHue',new THREE.Float32BufferAttribute(hue,3));}
  g.setIndex(idx);
  const mesh=new THREE.Mesh(g,mat);mesh.name='route-'+key;return mesh;
}
// Small true geometry interrupts grazing silhouettes on the dirt families.
// The hero stretches keep their existing larger artist-made foliage. Each
// independent verge seed is tied to its section, never respawned on approach.
function* vergeModel(world,sec,anchor,low,look,hero){
  const {zone,seed,length,globalStart}=sec;
  if(zone.id==='coast'||!['forest','upland','mines','wasteland','volcanic'].includes(zone.id))return null;
  const leafy=zone.id==='forest'||zone.id==='upland',bits=[],colors=[],flex=[],ix=[];
  const rng=random(seed^0x2a9143b7);
  const sage=[.385,.434,.155],oat=[.689,.617,.248],moss=[.291,.326,.109],
    stone=srgb(zone.palette.shoulder).multiplyScalar(1.05).toArray();
  const put=(p,c,w)=>{
    const i=flex.length;bits.push(...p);colors.push(...c);flex.push(w);return i;
  };
  const tri=(a,b,c,col,t0=0,t1=0,t2=0)=>{
    const j=put(a,col,t0);put(b,col,t1);put(c,col,t2);ix.push(j,j+1,j+2);
  };
  const area=length/384,count=Math.floor(area*(leafy?(low?219:437):(low?104:222))*(1+hero*.14));
  for(let i=0;i<count;i++){
    if(i&&i%23===0)yield;
    const u=rng()*length,d=globalStart+u,road=world.pose(d),side=rng()<.5?-1:1;
    const margin=world.edgeWidth(d,side,road.w)+.091+(leafy?1.44:1.19)*rng()**1.44;
    const x=side*margin;
    const foot=[road.x+x-anchor.x,world.groundHeight(d,x,road)-anchor.y-.027,-u];
    if(leafy){
      const colour=rng()<.4?oat:rng()<.61?sage:moss;
      const blades=low?3:5,base=.12+.373*rng()**1.5;
      for(let j=0;j<blades;j++){
        const a=.9*j+rng()*6.28,height=base*(.56+.76*rng()),w=.035+.041*rng(),turn=height*(.33+.46*rng());
        const q=(t,x)=>[foot[0]+sinFn(a)*w*x+cosFn(a)*turn*t*t,foot[1]+height*t,foot[2]-cosFn(a)*w*x+sinFn(a)*turn*t*t];
        tri(q(0,-.48),q(0,.48),q(.57,-.26),colour,0,0,.32);
        tri(q(0,.48),q(.57,.26),q(.57,-.26),colour,0,.32,.32);
        tri(q(.57,-.26),q(.57,.26),q(1,0),colour,.32,.32,.84);
      }
    }else{
      const s=.046+rng()**1.17*.25,h=.075+rng()*.32;
      const p=(i,r,y)=>[foot[0]+r*cosFn(i*1.256),foot[1]+y,foot[2]+r*sinFn(i*1.256)];
      const dye=stone.map(c=>c*(.60+.56*rng()));
      for(let k=0;k<5;k++){
        tri(p(k,s,0),p(k+1,s*.89,0),p(k+1,s*.59,s*h),dye);
        tri(p(k,s,0),p(k+1,s*.59,s*h),p(k,s*.55,s*h),dye);
        tri(p(k,s*.55,s*h),p(k+1,s*.59,s*h),p(2,s*.2,s*h*1.17),dye);
      }
    }
  }
  if(!bits.length)return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(bits,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('flex', new THREE.Float32BufferAttribute(flex,1));
  g.setIndex(ix);
  return new THREE.Mesh(g,look.verge);
}
const cosFn=Math.cos,sinFn=Math.sin;
export function chunkBuilder(world,look,low,photoField=null,tactileKit=null,orbitalPod=null){
  const palette=colorCache(world);
  function draft(sec){
    const {zone,index,length,globalStart,start,seed}=sec;
    const from=world.pose(globalStart),anchor=new THREE.Vector3(from.x,from.y,-globalStart);
    const group=new THREE.Group();
    group.name='section/'+zone.id+'/'+index;
    group.userData.reliefUniforms=look.uniforms;
    const road=(u,x=0,h=0)=>{
      const d=globalStart+u,wp=world.pose(d);
      return new THREE.Vector3(wp.x-anchor.x+x,wp.y-anchor.y+h,-u);
    };
    const ground=(u,x=0,h=0)=>{
      const d=globalStart+u,wp=world.pose(d);
      return new THREE.Vector3(wp.x-anchor.x+x,world.groundHeight(d,x,wp)-anchor.y+h,-u);
    };
    const widthAt=u=>world.pose(globalStart+u).w;
    const localMid=start+.5*length;
    const nearest=(zone.landmarks??[]).map(x=>Number.isFinite(x.at)?x.at:x.km*1000)
       .reduce((best,d)=>Math.min(best,Math.abs(localMid-d)),Infinity);
    const hero=1-smooth(104,526,nearest);
    const legacy=zone.module.keepAtlasLegacy?.({start,length,index,hero})??true;
    const art={THREE,group,index,start,globalStart,length,low,seed,rand:random(seed),road,ground,widthAt,zone,anchor,hero,
      from:start,to:start+length,tactileKit,orbitalPod,atlasStock:photoField?.stock??null,atlasUniforms:look.uniforms,atlasShade:(m,gain)=>shadeAtlasMaterial(m,look.uniforms,gain)};
    const field=!!photoField&&zone.id==='upland'&&start>=0&&start<FIELD_END,fieldFade=field&&start+length>=FIELD_END;
    const phase={part:'road'};
    const work=function* (){
      const roadRows=Math.ceil(length/2.9);
      const asphalt=yield* meshShape(world,sec,anchor,roadRows,low?8:12,(f,p,u,d,paving)=>mix(-world.edgeWidth(d,-1,p.w,paving),world.edgeWidth(d,1,p.w,paving),f),'asphalt',field&&!fieldFade?photoField.road:look.road,palette);
      group.add(asphalt);yield;
      for(const side of [-1,1]){
        phase.part=side<0?'terrain-left':'terrain-right';
        const edge=yield* meshShape(world,sec,anchor,Math.ceil(length/(field?(low?4.3:2.36):(low?6.4:4.1))),field?(low?25:49):(low?19:36),
          (f,p)=>side*(p.w-.19+3.2*f+18.6*f*f+(low?849:871)*f**5),'ground',field&&!fieldFade?photoField.terrain:look.ground,palette);
        group.add(edge);yield;
      }
      if(!field){
        phase.part='distant-geography';
        const horizon=makeHorizon(THREE,world,sec,anchor,look,low);
        if(horizon)group.add(horizon);yield;
      }
      phase.part='paint';
      if(zone.lanePaint!==false&&!field){
        const laneStrips=[f=>(f-.5)*.108,...[-1,1].map(side=>(f,p)=>side*(p.w-.21)+(f-.5)*.068)];
        group.add(yield* meshShape(world,sec,anchor,roadRows,1,laneStrips,'lane',look.lane,palette));
      }
      yield;
      phase.part='road-verge';
      const stems=field||!legacy?null:yield* vergeModel(world,sec,anchor,low,look,hero);
      if(stems)group.add(stems);
      yield;
      if(!field&&look.impactEnabled){phase.part='botanical-near';yield* vergeGeometry(art);}
      if(!field&&look.impactEnabled){phase.part='chiseled-stone-near';yield* masonryReveal(art);}
      if(!field&&tactileKit){phase.part='authored-near-stonework';addShorelineCraft(art);yield;}
      if(orbitalPod&&zone.id==='cyberpunk'){phase.part='3d orbital transit';yield* futureWorks(art);}
      phase.part='biome-props';
      if(field){
        if(fieldFade){
          legacyUplandGround(THREE,group,'upland');
          for(const [base,mat] of [[asphalt,photoField.fadeRoad],...group.children.filter(o=>o.name==='route-ground').map(o=>[o,photoField.fadeTerrain])]){
            const layer=new THREE.Mesh(base.geometry,mat);
            layer.name='physical field surface transition';layer.renderOrder=1;group.add(layer);
          }
        }
        phase.part='field-models';
        yield* buildFieldSection(art,photoField,look);
        return {...sec,anchor,group,asphalt,field,fieldFade};
      }
      if(index>=0&&index<zone.count&&zone.module.buildSection){
        const pass=zone.module.buildSection(art);
        if(pass&&typeof pass.next==='function')yield* pass;
      }
      if(legacy&&index>=0&&index<zone.count){
        phase.part='roadside-depth';
        yield* landscapeDepth(art);
        phase.part='near-middle-articulated-surfaces';
        yield* spatialDetail(art,look.spatial);
        yield* spatialStructures(art,look.spatial);
      }
      return {...sec,anchor,group,asphalt};
    }();
    return {group,anchor,desc:sec,work,phase};
  }
  const build=desc=>{
    const job=draft(desc);
    let part;
    do part=job.work.next();while(!part.done);
    return part.value;
  };
  build.draft=draft;
  return build;
}
export function tearDown(group,protectedSet=new Set()){
  const g=new Set(),m=new Set(),t=new Set();
  group.traverse(o=>{
    if(o.isInstancedMesh)o.dispose?.();
    if(o.geometry)g.add(o.geometry);
    for(const mat of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
      if(m.has(mat)||protectedSet.has(mat)||mat.userData?.keepAcrossChunks)continue;
      m.add(mat);
      for(const a of Object.values(mat))if(a?.isTexture&&!a.userData?.keepAcrossChunks)t.add(a);
      for(const a of Object.values(mat.uniforms||{})){
        if(a?.value?.isTexture&&!a.value.userData?.keepAcrossChunks)t.add(a.value);
      }
    }
  });
  for(const a of g)if(!a.userData?.keepAcrossChunks)a.dispose();
  for(const a of m)a.dispose();
  for(const a of t)a.dispose();
  group.removeFromParent();
}
