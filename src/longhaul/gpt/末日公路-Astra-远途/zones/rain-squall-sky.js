import {skyLayer} from './waterside-kit.js';

// Fully periodic 3-D density, generated once on the CPU. The same shader
// is used for the direct view and both mirrored views. No camera-space
// images, cards or fixed horizon stripes are needed.
let bytes;
function volume(T){
 const N=40;
 if(!bytes){
  const wrap=(a,n)=>(a%n+n)%n;
  const cubic=t=>t*t*(3-2*t);
  function kernel(x,y,z,n,seed){
   const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),a=cubic(x-i),b=cubic(y-j),c=cubic(z-k);
   let r=0;
   for(let K=0;K<2;K++)for(let J=0;J<2;J++)for(let I=0;I<2;I++){
    let h=Math.imul(wrap(i+I,n)+1,187615813) ^ Math.imul(wrap(j+J,n)+11,374267981) ^
       Math.imul(wrap(k+K,n)+23,54441963) ^ (seed*127361);
    h=Math.imul(h^(h>>>13),1274126177);h=(h^(h>>>16))>>>0;
    r+=h*(I?a:1-a)*(J?b:1-b)*(K?c:1-c)/4294967295;
   }
   return r;
  }
  bytes=new Uint8Array(N*N*N*4);
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const X=x/N,Y=y/N,Z=z/N;
   bytes[i++]=255*kernel(X*4,Y*4,Z*4,4,13);
   bytes[i++]=255*kernel(X*8,Y*8,Z*8,8,53);
   bytes[i++]=255*kernel(X*15,Y*15,Z*15,15,223);
   bytes[i++]=255*kernel(X*25,Y*25,Z*25,25,71);
  }
 }
 const t=new T.Data3DTexture(bytes,N,N,N);
 t.format=T.RGBAFormat;t.type=T.UnsignedByteType;
 t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;
 t.needsUpdate=true;return t;
}
const helpers=`
      uniform highp sampler3D rainVolume;
      uniform vec4 rainFront; // phase, strength, shear, season
      vec3 radialDir(float az,float h){
        return vec3(sin(az)*cos(h),sin(h),-cos(az)*cos(h));
      }
      float sqRain(float a){return a*a;}
      float rainCover(vec3 p, float moist, float arch){
        vec4 cell=texture(rainVolume,p);
        float broil=dot(cell,vec4(.502,.274,.147,.077));
        return max(0.,smoothstep(.372,.756,broil+.14*moist+.19*arch)-.126);
      }
      vec3 rainCloudLayer(vec3 prior,vec3 d,float y,float west,float lamp,
          float plane,float thickness,float separation,int steps){
        float elevation=max(.064,d.y+.092-separation*.018);
        vec2 slope=d.xz/elevation;
        vec2 drift=vec2(.029*rainFront.x+.19*rainFront.z, rainFront.w*.113-.018*rainFront.x);
        vec2 q=slope*(.221+plane*.172)+vec2(d.z*.25,d.x*.12);
        q*=vec2(.75+.33*plane,1.06);
        q+=drift*(.62+separation*.28)+vec2(plane*.41,separation*.67);
        vec4 body=texture(rainVolume,vec3(q*.49,.24+plane));
        float pressure=dot(body,vec4(.51,.263,.15,.077));
        float ragged=fb(vec2(5.08*west+.066*rainFront.x,1.51+plane))+
          .33*n(vec2(12.8*west-.121*rainFront.x,.208+plane));
        float serration=.059*(body.b-.53)+.134*(body.r-.52)+.129*(ragged-.665);
        float low=.086+.031*separation+.04*rainFront.y+serration;
        // The low-angled bright opening is an actual gap through the deck
        // with scattered rain crossing the forward edge, not a uniform grade.
        low+=.147*exp(-sqRain(west*3.16))-.063*exp(-sqRain((west-.61)*2.57));
        float brink=smoothstep(low-.031,low+.055,y+.075*(pressure-.48));
        float cloud=clamp((y-low)*2.14+.09,0.,.79);
        float bend=fb(vec2(3.23*west+1.66*y+.12*rainFront.x,9.53*y+2.6*west+plane));
        float scallop=fb(vec2(6.9*west+.81*rainFront.z,17.2*y-2.94*west+3.12*bend+.2*plane));
        // Transverse turbulence catches the lit rim, while eroded leeward
        // rolls retain broken cold-blue shadows through the storm.
        float roll=smoothstep(.38,.67,scallop*.61+bend*.39);
        float fold=exp(-6.8*abs(y-low-.079-.09*scallop))*(.20+.80*roll);
        float ruffle=n(vec2(13.9*west-9.55*y+.14*rainFront.x+scallop,6.99*y+plane));
        brink*=mix(.68,1.,smoothstep(low-.057,low+.091,y+.038*(ruffle-.42)));
        vec3 c=vec3(0.);
        float T=1., layerFade=1.-smoothstep(.51,.88,y)*.24;
        for(int j=0;j<6;j++){
          if(j>=steps)break;
          float f=(float(j)+.38)/float(steps);
          vec3 p=vec3(q*(1.+thickness*f),.15+plane*.81+f*.16+rainFront.z*.077);
          float core=rainCover(p,rainFront.y,cloud);
          float outward=rainCover(p+vec3(-.059,-.026,.119),rainFront.y,cloud);
          float shadow=clamp(core*.74+outward*.54,0.,1.);
          float light=clamp(.30+4.48*(core-outward),.04,.95);
          float silver=exp(-5.3*abs(core-.27))*(.25+.75*light);
          vec3 black=mix(vec3(.073,.113,.159),vec3(.152,.216,.275),separation*.57);
          vec3 dark=black+vec3(.112,.134,.152)*(1.-shadow);
          vec3 shell=dark+vec3(.217,.255,.312)*silver;
          shell+=vec3(.198,.235,.269)*roll*(.14+.86*light);
          shell+=vec3(.286,.275,.251)*fold*(.29+.71*lamp);
          shell+=vec3(.404,.332,.213)*silver*lamp*(.57+.43*light);
          float alpha=(1.-exp(-core*(2.5-1.03*f)*layerFade))*brink;
          c+=T*alpha*shell;
          T*=1.-alpha;
        }
        vec3 outCloud=c+T*prior;
        // Broken optically thin filaments below the slab catch the dawn
        // first and cast small soft shadows down through the rain curtain.
        float filament=exp(-sqRain((y-low+.042+.061*(scallop-.37))/.047));
        float thread=smoothstep(.37,.78,ruffle*.63+roll*.37);
        outCloud=mix(outCloud,mix(vec3(.397,.514,.626),vec3(.739,.736,.687),.71*lamp),.47*filament*thread);
        return outCloud;
      }
`;
const shading=`
          float dawn=-.43+.155*rainFront.w;
          float west=atan(sin(a.x-dawn),cos(a.x-dawn));
          float lightY=.081+.029*rainFront.w;
          vec3 illuminant=radialDir(dawn,lightY);
          float sun=length(d-illuminant);
          float pool=exp(-6.9*sun*sun);
          float blaze=exp(-14.5*sun);
          float gentle=exp(-9.3*sqRain(y-.084))*pool;
          float bluish=smoothstep(-.016,.52,y);
          c=mix(vec3(.571,.678,.736),vec3(.242,.428,.613),bluish);
          c+=gentle*vec3(.223,.126,.064);
          c+=blaze*vec3(.431,.356,.246);
          c=mix(c,vec3(1.0,.935,.769),.27*(1.-smoothstep(.004,.035,sun)));
          // Higher wisps drift across the opening in a separate direction.
          vec2 far=d.xz/max(.181,d.y+.223)*vec2(1.19,.83);
          vec4 veil=texture(rainVolume,vec3(far*.221+vec2(-rainFront.x*.009,.177),.766+.13*d.y+rainFront.z*.101));
          float fray=dot(veil,vec4(.50,.287,.128,.085));
          float fringe=smoothstep(.44,.76,fray)*smoothstep(.016,.098,y);
          c=mix(c,mix(vec3(.462,.548,.647),vec3(.839,.756,.653),pool),fringe*.62);
          c=rainCloudLayer(c,d,y,west,pool,.61,.27,.88,RAIN_WALK_HIGH);
          c=rainCloudLayer(c,d,y,west,pool,.17,.32,.04,RAIN_WALK_LOW);
          // Moving shears at the base of the storm stop before they erase
          // the far geometry. The perspective is in metres in the rain
          // sim; here the overlying rain curtain is ray and time dependent.
          vec2 fall=vec2(2.32*a.x+.91*y+.046*rainFront.x,1.61*y+.277*rainFront.z);
          vec4 gust=texture(rainVolume,vec3(fall,.347));
          float shaft=smoothstep(.43,.78,dot(gust,vec4(.37,.32,.22,.09)));
          float stream=fb(vec2(11.8*a.x+2.82*y+.029*rainFront.x+gust.r*.41,5.08*y+.19*rainFront.z));
          shaft*=.31+.91*smoothstep(.39,.79,stream);
          shaft*=(1.-smoothstep(.014,.206+.054*pool,y))*smoothstep(-.031,.028,y)*rainFront.y;
          c=mix(c,vec3(.308,.447,.565),shaft*.56);
          float shore=exp(-28.*abs(y+.011));
          c=mix(c,sharedFog,shore*.74);
          c+=storm*vec3(.41,.49,.58)*(.4+.60*gust.b)*exp(-2.3*sqRain(west-.87))*smoothstep(-.033,.145,y);
`;

export function squallSky(env){
 const api=skyLayer(env,'storm'),mesh=env.scene.children.findLast(x=>x.name==='storm sky');
 const m=mesh.material,tex=volume(env.THREE),src=m.fragmentShader;
 const a=src.indexOf('          // Two squall lines'),b=src.indexOf('#elif SCENE_MODE == 2',a);
 if(a<0||b<=a)throw new Error('rain sky hooks moved');
 m.uniforms.rainVolume={value:tex};
 m.uniforms.rainFront={value:new env.THREE.Vector4(0,.64,0,0)};
 const count=env.low?2:4;
 m.fragmentShader=('#define RAIN_WALK_LOW '+count+'\n#define RAIN_WALK_HIGH '+(count-1)+'\n'+src.slice(0,a)+shading+src.slice(b))
  .replace('      float ridge(float x,float k){',helpers+'      float ridge(float x,float k){');
 return {update(frame,weather){
  const s=frame.s;
  m.uniforms.rainFront.value.set(frame.time*.559,weather.amount,Math.sin(s*.00037+.62)+.12*weather.cross,
   .75*Math.sin(s*.000213-.309)+.25*Math.sin(s*.000741+.37));
  api.update(frame,weather.sheet,weather.amount);
 },dispose(){api.dispose();tex.dispose();}};
}
