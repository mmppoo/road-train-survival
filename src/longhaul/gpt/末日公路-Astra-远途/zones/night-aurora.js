// Moonlit pass. The atmospheric bands sit at fixed altitudes in world metres;
// rebasing the streaming scene must move the observer, not the clouds.
import {skyLayer} from './waterside-kit.js';

const atmosphere=`
 uniform vec3 eyeInWorld;
 uniform float weatherPhase;
 vec3 polarMoon(){return normalize(vec3(.319,.188,-1.));}
 vec3 skyStars(vec2 a,float y){
  vec2 tile=a*vec2(121.,97.),id=floor(tile),p=fract(tile)-.5;
  float seed=hash(id+82.51);
  p-=.37*(vec2(hash(id+7.34),hash(id-91.27))-.5);
  float r=length(p),size=mix(.016,.068,pow(seed,8.));
  float pixel=max(.001,length(fwidth(tile))*.46);
  float spark=1.-smoothstep(size*.49,size+pixel,r);
  float dust=smoothstep(.795,.988,seed)*(1.-smoothstep(.03,.16+pixel,r));
  vec3 temperature=mix(vec3(.81,.88,1.),vec3(1.,.953,.84),hash(id*31.61));
  float veil=.72+.28*fb(vec2(7.*a.x-y*18.,y*5.9));
  return temperature*(.57*spark*smoothstep(.75,.986,seed)+.088*dust)*veil*smoothstep(.054,.325,y);
 }
 vec2 cloudProjection(vec3 d,float height,float limit,vec2 drift){
  float t=max(1.,height-eyeInWorld.y)/max(d.y,.012);
  return (eyeInWorld.xz+d.xz*min(t,limit)+drift);
 }
 float cloudDensity(vec2 p){
  float mass=fb(p);
  float skirt=fb(p*2.41+vec2(.41,-4.6)+.57*mass);
  return .69*mass+.31*skirt;
 }
 vec3 cover(vec3 c,vec3 d,vec2 a,float r,float h,bool upper){
  float fade=smoothstep(upper?.054:.018,upper?.174:.082,d.y);
  vec2 speed=upper?vec2(2.7,-1.8):vec2(-1.27,.47);
  vec2 w=cloudProjection(d,h,upper?46000.:26000.,clock*speed);
  vec2 v=upper?w*vec2(.00178,.00285):w*vec2(.00191,.00338);
  v.y+=.27*sin(v.x*2.19+.82)+.11*sin(v.x*5.91+1.81);
  float source=cloudDensity(v+vec2(upper?4.22:5.91,weatherPhase));
  float threshold=upper?.556:.488;
  float density=smoothstep(threshold,threshold+(upper?.168:.193),source)*fade;
  float moonward=max(0.0,(cloudDensity(v-vec2(.098,.063))-source)*9.4);
  float rim=1.-smoothstep(.004,.085,abs(source-(threshold+.047)));
  float cone=exp(-r*(upper?3.8:5.6));
  vec3 cool=upper?vec3(.071,.123,.216):vec3(.119,.187,.263);
  vec3 pewter=upper?vec3(.326,.415,.521):vec3(.442,.540,.608);
  vec3 face=mix(cool,pewter, (.14+.86*cone)*(.26+.74*clamp(moonward+.22*rim,0.,1.)));
  c=mix(c,face,density*(upper?.58:.92));
  c+=vec3(.070,.091,.12)*rim*fade*cone*(upper?.23:.44)*smoothstep(threshold-.011,threshold+.056,source);
  return c;
 }
 vec3 arc(float x,float y,float mid,float width,float k){
  float traveling=clock*.017+weatherPhase*.23;
  float center=mid+.058*cos(x*(2.28+.37*k)-.22+1.39*k)
      +.031*sin(x*(5.7-.35*k)+1.22*k)+.013*sin(x*13.7+.73*k+traveling);
  center-=.047*exp(-3.6*pow(x-.30,2.));
  float curl=(x-.45*y)*18.5+2.96*sin(4.1*x+y*5.72)+k*2.81;
  float curtain=fb(vec2(curl,y*2.46+k*88.))*.78+fb(vec2(curl*2.21,y*2.32+k*6.9))*.22;
  float dy=y-center-.023*(curtain-.50),strand=pow(max(.0,curtain),2.07);
  float ribbon=exp(-abs(dy)*width*(dy>0.?1.02:2.3));
  float threads=exp(-max(0.,dy)*12.4)*smoothstep(-.011,.042,dy)*strand;
  float ends=smoothstep(-1.9,-.47,x)*(1.-smoothstep(.33,1.83,x));
  vec3 teal=mix(vec3(.095,.53,.385),vec3(.067,.235,.328),smoothstep(.016,.108,dy));
  return (ribbon*(.15+.66*strand)*teal+threads*vec3(.065,.36,.23)*.61)*ends;
 }
 vec3 polarSky(vec3 d,vec2 a,vec3 fading){
  float y=a.y;
  float r=length(d-polarMoon());
  vec3 color=mix(vec3(.158,.258,.345),vec3(.022,.066,.133),smoothstep(-.057,.323,y));
  color=mix(color,vec3(.010,.026,.065),smoothstep(.25,.79,y));
  color=mix(fading,color,smoothstep(-.067,.054,y));
  color+=skyStars(a,y);
  color+=arc(a.x,y,.100,28.,0.)*1.45;
  color+=arc(a.x,y,.220,36.,1.)*.63;
  color+=vec3(.137,.215,.291)*(exp(-r*10.6)*.70+exp(-r*38.3)*.47);
  float disc=1.-smoothstep(.023,.0249,r);
  vec2 lunar=(a-vec2(.309,.177))*vec2(104.,108.);
  float seas=fb(lunar+fb(lunar*2.05)*.52);
  float lit=.77+.18*smoothstep(.28,.65,seas)+.065*fb(lunar*7.);
  color=mix(color,lit*vec3(.91,.944,.961),disc);
  color=cover(color,d,a,r,2310.,true);
  color=cover(color,d,a,r,388.,false);
  // The 3D geography owns readable shape and edges. This optical-depth
  // silhouette only fills the longest axial sightlines behind the pass.
  for(int i=0;i<2;i++){
    float k=float(i),x=a.x*(5.10+k*2.17)+k*9.316;
    float h=(ridge(x,k)*.66-.030)-.030*k;
    float dust=fb(vec2(a.x*12.9+y*11.8,y*34.4+61.*k));
    float limb=smoothstep(.048,.174,y+.022*(dust-.4));
    vec3 tint=mix(vec3(.132,.263,.359),vec3(.264,.362,.423),limb*.47+.18*dust);
    color=mix(color,tint,(.42+.23*k)*(1.-smoothstep(h-.009,h+.006,y)));
  }
  return color;
 }
`;

export function alpineAurora(env){
 const core=skyLayer(env,'night'),dome=env.scene.children.findLast(o=>o.name==='night sky')?.material;
 if(!dome?.isShaderMaterial)throw new Error('Night sky not mounted');
 dome.uniforms.eyeInWorld={value:new env.THREE.Vector3()};
 dome.uniforms.weatherPhase={value:.73};
 const s=dome.fragmentShader,begin=s.indexOf('        #if SCENE_MODE == 0'),end=s.lastIndexOf('        #endif');
 if(begin<0||end<=begin)throw new Error('Night sky source changed');
 dome.fragmentShader=(s.slice(0,begin)+'          c=polarSky(d,a,base);\n'+s.slice(end+'        #endif'.length))
    .replace('      void main(){',atmosphere+'      void main(){');
 return {
  update(frame){
   const eye=dome.uniforms.eyeInWorld.value.set(0,0,0);
   if(frame.origin)eye.copy(frame.origin);
   if(frame.camera?.position)eye.add(frame.camera.position);
   else if(frame.rider?.position)eye.add(frame.rider.position);
   const s=frame.s??0;
   dome.uniforms.weatherPhase.value=.73+.48*Math.sin(s*.000991-.12);
   core.update(frame);
  },
  dispose(){core.dispose();}
 };
}
