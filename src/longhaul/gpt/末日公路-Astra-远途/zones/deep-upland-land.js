import {carveClover} from './cinema-upland.js';
import {spatialFormation} from '../spatial-formation.js';
import {smooth,mix} from '../world-route.js';
import {shadowGLSL} from '../scene-shadow.js';

const {abs,sin,cos,exp,max,min}=Math;
export const lochs=[
  {s:16381,d:640,x:84,r:74,h:42,gold:.04},
  {s:55019,d:810,x:112,r:101,h:68,gold:.34},
  {s:74118,d:746,x:94,r:82,h:48,gold:.44},
  {s:97691,d:1162,x:112,r:101,h:44,gold:.21},
];
// Rock erratics, glaciated arêtes and farms occupy the same terrain, so
// stone cuts and glens carry across a stream boundary without any stamping.
export function fell(s,side){
  const fetch=sin(.00413*s+1.8)+.48*cos(.00912*s-side*.78);
  return smooth(-.28,.88,side*fetch+.32*sin(.0193*s+side));
}
export function inlet(s){
 for(const p of lochs)if(abs(p.s-s)<p.d*1.25)return p;
 return null;
}
// The building shelves have a shallow apron and a rough cut behind. Heights
// are local to the road; every shelter and each pier still samples triangles.
const shelves=[
 [7483,-1,53,21,1.13],[16357,-1,56,29,1.2],[25978,-1,47,22,1.47],
 [35421,1,78,29,.45],[44799,1,52,22,1.9],[54967,-1,61,30,.3],
 [64231,-1,47,25,.53],[74065,-1,71,24,1.38],[86325,1,52,17,.63],
 [98952,1,94,38,.42],[98960,-1,57,19,-.71],[107651,-1,53,24,.76],
];
export function fellHeight(zone,s,x,e,base,h,N){
 if(s<1536||s>107968||e<.3)return h;
 const side=x<0?-1:1,gate=smooth(1536,1776,s)*(1-smooth(107290,107968,s));
 const phase=.69*sin(s*.00367+side)+.31*sin(s*.0092-side*1.73);
 const g=fell(s,side),shelf=5.8+3.1*phase+1.37*sin(s*.048+side*2.87);
 const ledge=smooth(shelf-1.9,shelf+5.4,e)*(1-smooth(19.,56.,e));
 const rib=sin(.09*s+side*.42*x)+.8*N(s+1.13*x,16.7,7325);
 const headland=gate*(g*ledge*(3.5+3.3*phase+2.7*rib)
        +smooth(16.,53.,e)*(1-smooth(127.,213.,e))*(11*g-6.8+3.76*phase+7.7*N(s+.42*x,93,5103)));
 h+=headland;
 // The back wall has a different frequency and silhouette from the nearer
 // saddle. It remains behind the loch and breaks up the former grassy bowl.
 if(e>89){
   const spur=.5+.5*N(s*.76+x*.81,328,631);
   const dip=.5+.5*N(s*.61-x*.41,526,2078);
   h+=gate*smooth(89,271,e)*(13+46*spur+42*dip+
    6*N(s+x*.28,107,9112)+10*phase+11*cos(.006*s+.007*x));
 }
 h=carveClover(s,e,x,h,base,N);
 if(e<53){
   for(const [station,edge,half,depth,y] of shelves){
    const d=abs(s-station);if(side!==edge||d>=half+30||e>=depth+12)continue;
    const pad=(1-smooth(half,half+30,d))*(1-smooth(depth,depth+12,e))*smooth(1.,4.1,e);
    h=mix(h,y+.018*e+.08*rib-spatialFormation(zone,s,x,e),pad);
    break;
   }
 }
 if(x>5.2){
   const l=inlet(s);
   if(l&&x<l.x+l.r*1.34){
     const t=(s-l.s)/l.d,z=(x-l.x)/l.r,r=Math.hypot(t,z);
     // Shoreline follows the actual lake elevation. Counteract the common
     // hill formation once, not twice, or an entire loch vanishes behind grass.
     const lip=.5+.24*sin(.071*s+.45)+.16*cos(.162*s)+.076*sin(s*.363);
     const bank=.91+.018*sin(.042*s+x*.013)+.009*sin(s*.084+.171*x)-.054*lip;
     const fall=1-smooth(bank-.045,bank+.092,r);
     const bed=l.h-base+1.37-6.37*fall+.36*rib;
     const berm=max(0,1-r)*.28;
     const weight=(1-smooth(1.035,1.22,r))*smooth(2.68+2.24*lip,l.s===74118?21.5:10.5+9.2*lip,e);
     h=mix(h,bed-berm-spatialFormation(zone,s,x,e),weight);
   }
 }
 return h;
}

// Only the post-study upland calls these. The shared forest, snow and
// 1.536 km photo transition keep their existing shader source and uniforms.
export function fellSurface(ctx,mat){
 const {group,atlasStock:stock,atlasUniforms:U}=ctx;
 if(!stock||!U)return;
 const m=group.children.find(a=>a.name==='route-ground')?.material;
 if(!m?.isShaderMaterial)return;
 for(const [name,key] of Object.entries({moorTurf:'heather-d',moorGrass:'meadow-d',moorTurfN:'heather-n',moorTurfR:'heather-a',moorLedge:'cliff-d',moorLedgeN:'cliff-n',moorDirt:'track-d'}))m.uniforms[name]={value:stock.files[key]};
 m.fragmentShader=m.fragmentShader.replace('uniform float zonePhase;',`
 uniform float zonePhase;
 uniform sampler2D moorTurf,moorTurfN,moorTurfR,moorLedge,moorLedgeN,moorGrass,moorDirt;
 vec3 stratum(vec3 c,vec3 n,vec3 v,vec2 metre,float y,float d){
  vec2 b=metre*vec2(.74,1.)+vec2(y*.26,.017*metre.x);
  float slope=1.-smoothstep(.47,.845,n.y);
  float apron=1.-smoothstep(4.56,7.21,abs(metre.x));
  float wet=fb(b*.048+vec2(.67,.28)*y*.061);
  float heather=smoothstep(.32,.72,wet+.12*sin(.009*metre.y));
  float nearGain=1.-smoothstep(55.,240.,d);
  vec2 st=b*.346+vec2(.041*b.y,-.038*b.x);
  vec2 strata=vec2(.164*b.x+.34*b.y,.292*y-.083*b.x);
  vec3 loam=texture2D(moorTurf,st).rgb;
  vec3 meadow=texture2D(moorGrass,st*.58+.63).rgb;
  vec3 turf=mix(meadow*vec3(.99,.91,.84),loam*vec3(.98,1.05,.94),heather);
  vec3 rock=texture2D(moorLedge,strata).rgb;
  vec3 bloom=mix(vec3(1.),vec3(1.19,.785,.616),smoothstep(.62,.76,wet)*.79);
  vec3 albedo=mix(turf*bloom,rock*vec3(.92,1.,1.04),slope);
  albedo=mix(albedo,texture2D(moorDirt,st*1.5).rgb,apron*.71);
  vec3 detail=mix(texture2D(moorTurfN,st).rgb,texture2D(moorLedgeN,strata).rgb,slope)*2.-1.;
  vec3 t=abs(n.y)>.71?vec3(1.,0.,0.):vec3(.1,.08,1.);
  vec3 bit=normalize(cross(n,t));t=normalize(cross(bit,n));
  vec3 face=normalize(n+(t*detail.x+bit*detail.y)*(.56+.19*slope));
  float light=.77+.44*max(0.,dot(face,spaceSun));
  float ambient=.79+.24*texture2D(moorTurfR,st).r;
  vec3 image=albedo*(1.05+.21*wet)*light*ambient;
  vec3 litMeadow=mix(vec3(.293,.412,.154),vec3(.706,.746,.279),smoothstep(.22,.78,wet+.16*detail.y))*light;
  vec3 stone=mix(c*vec3(1.,1.11,.94),image,.43+.26*nearGain);
  stone=mix(stone,litMeadow*(.81+.37*wet),.54*(1.-slope));
  float snowline=smoothstep(146.,226.,y+36.*wet+8.*detail.x)*smoothstep(.21,.61,n.y);
  stone=mix(stone,vec3(.94,.969,1.)*light,snowline);
  float rolled=smoothstep(1536.,1710.,metre.y)*(1.-smoothstep(107359.,107973.,metre.y));
  vec3 farSlope=mix(vec3(.507,.565,.604),vec3(.719,.731,.714),smoothstep(240.,1090.,d));
  stone=mix(stone,farSlope,smoothstep(110.,940.,d)*.64);
  return mix(c,stone,rolled);
 }`).replace('gl_FragColor=vec4(groundArt(phase,normal,weld.y,footprint,d),1.);',
 'gl_FragColor=vec4(stratum(groundArt(phase,normal,weld.y,footprint,d),normal,vp,metres,weld.y,d),1.);');
 m.fragmentShader=m.fragmentShader.replace('vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);',
 'vec3 h=mix(vec3(.715,.764,.804),fogColor,.14);');
 m.name='Turf, gravel shoulders and folded granite / high moor';
 Object.assign(mat.uniforms,{reliefDepth:U.reliefDepth,reliefState:U.reliefState,reliefMatrix:U.reliefMatrix,moorDir:U.lightDir});
 mat.vertexShader='varying vec3 moorWP;\n'+mat.vertexShader.replace('local=p.xyz;','moorWP=(modelMatrix*p).xyz;local=p.xyz;');
 mat.fragmentShader=shadowGLSL+'\nuniform vec3 moorDir;varying vec3 moorWP;\n'+mat.fragmentShader
  .replace('vec3 sun=vec3(.357,.789,-.498);','vec3 sun=moorDir;')
  .replace(/gl_FragColor=vec4\(([^;]+)\);/,'gl_FragColor=vec4($1);gl_FragColor.rgb*=mix(vec3(.56,.64,.76),vec3(1.),rideSun(moorWP,N,moorDir));');
}
