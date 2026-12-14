// Art-directed daylight prototype. The shore keeps its original renderer.
// Terrain shading, cloud brightness, light and aerial perspective share one
// physical direction; no application of a color filter to the finished scene.
import {mix,smooth} from './world-route.js';
const styles={
 upland:{strength:.93,key:[.57,.60,.38],iris:0x204bc0,low:0x558fe1,rim:0xffd7a1,air:0x8dade1,sun:0xffe0aa,top:2.86,sky:0xc6e0ff,soil:0xa89b6c,flora:1.0,bays:.95},
 city:{strength:.92,key:[.64,.34,-.58],iris:0x3d6bb7,low:0x9eb8e5,rim:0xffc19a,air:0xafb2cf,sun:0xffd2a8,top:2.54,sky:0xcbd8fa,soil:0xb4a395,flora:.57,bays:.23},
 forest:{strength:.68,key:[-.56,.58,.45],iris:0x5470a9,low:0xb2d1d9,rim:0xffe2b8,air:0xa2b7be,sun:0xffe3b5,top:2.33,sky:0xd3e6f1,soil:0x9a9072,flora:.68,bays:.75},
 wetland:{strength:.77,key:[.63,.47,-.34],iris:0x4e78b5,low:0xa2c2e5,rim:0xf9d6aa,air:0xa8c1d3,sun:0xffe0a8,top:2.42,sky:0xd7e8fb,soil:0xada084,flora:.73,bays:.37},
 snow:{strength:.78,key:[-.54,.57,.38],iris:0x3e69b4,low:0x94b2e3,rim:0xe5e8ff,air:0x9babd0,sun:0xffe9cd,top:2.57,sky:0xd8edff,soil:0xb8c6ce,flora:.06,bays:.30},
 wasteland:{strength:.84,key:[.58,.35,-.73],iris:0x967fa5,low:0xd4a296,rim:0xffc49a,air:0xddb5a2,sun:0xffce9b,top:2.49,sky:0xddbfbd,soil:0xd9a46b,flora:.02,bays:.16},
 mines:{strength:.82,key:[-.73,.46,.44],iris:0x4a6fae,low:0xb5bde3,rim:0xf4cf9c,air:0xb9b6c0,sun:0xffd3a0,top:2.61,sky:0xd7cfe0,soil:0xc9a579,flora:.17,bays:.13},
 salt:{strength:.85,key:[.58,.55,-.54],iris:0x3067ad,low:0x8dbbe2,rim:0xfadbad,air:0x9dbcd2,sun:0xffe5bf,top:2.68,sky:0xcde0fb,soil:0xcbbfae,flora:.02,bays:.05},
 volcanic:{strength:.76,key:[.74,.34,-.58],iris:0x695983,low:0x988193,rim:0xffae7b,air:0xaa8b89,sun:0xffcb86,top:2.33,sky:0xb8a9bc,soil:0xa2795a,flora:0,bays:.17},
 otherworld:{strength:.76,key:[-.46,.65,.47],iris:0x4079bf,low:0x91c2e4,rim:0xffd1a7,air:0x9fb8d5,sun:0xffe0a4,top:2.59,sky:0xcfeafa,soil:0xbfaa78,flora:.67,bays:.81}
};
const base={strength:0,key:[.59,.55,.38],iris:0x386dbb,low:0xaac5f3,rim:0xffd6a4,air:0xa1b6ce,sun:0xffdfb3,top:2.4,sky:0xcdddff,soil:0xaca079,flora:0,bays:0};
const shader=`
varying vec3 ray;
uniform vec3 dk,low,rim,ice,actualSun,eye;
uniform float styleGain,t,skyFade,photoTurn,photoGain;
uniform sampler2D skyPhoto;
uniform vec4 puffs[12];
uniform vec3 forms[12];
float hash(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+23.72);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fp(vec2 p){return .56*n2(p)+.28*n2(p*2.10+vec2(13.2,6.2))+.12*n2(p*4.08-10.3)+.04*n2(p*8.20+6.9);}
vec4 billow(vec3 rd,vec3 c,vec3 rr,vec3 key,float w,float bg){
 vec3 inv=1./rr,ro=(eye-c)*inv,dr=rd*inv;
 float a=dot(dr,dr),b=dot(ro,dr),q=dot(ro,ro)-1.3,j=b*b-a*q;
 if(j<=0.)return vec4(0.);
 float ctr=-b/a,arc=sqrt(j)/a;
 if(ctr+arc<45.||ctr-arc>7400.)return vec4(0.);
 vec3 front=(eye+rd*max(0.,ctr-arc*.72)-c)*inv;
 vec3 p=front, N=normalize(p/rr);
 float rough=fp(p.zx*3.3+p.y*vec2(1.41,-2.03)+c.xz*.00041);
 float pores=fp(p.xy*6.2+p.z*vec2(2.66,1.61)+c.zx*.00029);
 float l=clamp((arc/max(48.,length(rr))-.041)*3.06+(rough-.59)*1.12+(pores-.52)*.29,0.,2.2);
 float lap=1.-exp(-l*1.83);
 float sun0=dot(N,key);
 float exposed=.28+.46*smoothstep(-.20,.77,sun0)+.39*smoothstep(-.44,.82,p.y)+.24*(rough-.49);
 vec3 dye=mix(mix(vec3(.49,.59,.78),dk,.13),vec3(1.,.972,.886),smoothstep(.12,.93,exposed));
 dye=mix(dye,vec3(1.,.997,.953),smoothstep(.57,.92,exposed)*.51);
 dye=mix(dye,mix(low,vec3(.98,.95,.92),.42),bg*.28);
 float fade=(1.-smoothstep(5510.,7300.,ctr))*smoothstep(9.,120.,ctr);
 return vec4(dye,lap*w*fade);
}
void main(){
 vec3 v=normalize(ray),sun=normalize(actualSun);
 float y=v.y;float line=smoothstep(-.052,.24,y);
 vec3 bg=mix(rim,low,smoothstep(-.057,.196,y));
 bg=mix(bg,dk,smoothstep(.027,.39,y));
 vec2 plane=v.xz/max(.08,y+.047);
 float weave=fp(plane*vec2(2.0,6.3)+vec2(.004*t,1.3));
 float filament=smoothstep(.50,.78,weave)*smoothstep(.045,.115,y)*.28;
 bg=mix(bg,vec3(.98,.968,.947),filament);
 float star=max(dot(v,sun),0.);
 bg+=vec3(.217,.120,.068)*pow(star,13.);
 bg+=vec3(.54,.300,.106)*pow(star,380.);
 float corona=smoothstep(.99963,.99989,star);
 bg=mix(bg,vec3(1.,.979,.84),corona);
 bg=mix(mix(ice,low,.24),bg,smoothstep(-.075,.013,y));
 float t0=asin(clamp(y,0.,1.))/3.14159265359;
 float deck=.500+t0*1.12+.148*smoothstep(.005,.184,y);
 float compass=atan(v.x,-v.z)/6.28318530718+photoTurn;
 vec3 ph=texture2D(skyPhoto,vec2(fract(compass),clamp(deck,.501,.984))).rgb;
 float ph_luma=dot(ph,vec3(.2126,.7152,.0722));
 vec3 liquid=vec3(min(ph_luma*1.11,1.));
 vec3 lacquer=mix(liquid,ph,1.19);
 vec3 motif=mix(lacquer,vec3(1.,.976,.918)*min(1.,ph_luma*1.05),skyFade*smoothstep(.44,.86,ph_luma)*.24);
 bg=mix(bg,motif,photoGain*smoothstep(.019,.087,y)*(1.-.16*smoothstep(.8,1.,y)));

 // Packed world-space billows remain stationary with landscape and no hard
 // sky line when crossing the camera origin. Cirrus independent above.
 for(int i=0;i<12;i++){
   vec4 cloud=billow(v,puffs[i].xyz,forms[i],sun,puffs[i].w,float(i)/12.);
   bg=mix(bg,cloud.rgb,cloud.a*(1.-photoGain*.77));
 }
 gl_FragColor=vec4(clamp(bg,0.,1.),1.);
}`;
export function makeImpactDaylight(T,look,low,photoStock){
 const cfg=k=>styles[k.id]??base;
 const lin=new T.Color(),color=new T.Color(),mixcolor=(a,b,t)=>color.setHex(a).lerp(lin.setHex(b),t).convertLinearToSRGB();
 const u={...look.uniforms,dk:{value:new T.Color()},low:{value:new T.Color()},rim:{value:new T.Color()},ice:{value:new T.Color()},
 actualSun:{value:new T.Vector3()},eye:{value:new T.Vector3()},styleGain:{value:0},t:{value:0},skyFade:{value:0},
 skyPhoto:{value:photoStock?.files['natural-sky']??null},photoTurn:{value:.251},photoGain:{value:0},
 puffs:{value:Array.from({length:12},()=>new T.Vector4())},forms:{value:Array.from({length:12},()=>new T.Vector3())}};
 const mat=new T.ShaderMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,uniforms:u,
   vertexShader:`varying vec3 ray;void main(){vec2 f=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);ray=vec3(position.xy/f,-1.)*mat3(viewMatrix);gl_Position=vec4(position.xy,.999,1.);}`,fragmentShader:shader});
 const orig=look.sky.material,origR=look.sky.renderOrder;
 const k=new T.Vector3();
 let selected=false;
 function weights(a,b,t,s){
  const A=cfg(a),B=cfg(b);
  const gate=geo=>geo.id==='upland'?smooth(1580,2630,s-geo.t0):1;
  return {A,B,gain:mix(A.strength*gate(a),B.strength*gate(b),t)};
 }
 return {
   grade({left,right,blend,s}){
    const {A,B,gain}=weights(left,right,blend,s);
    look.uniforms.impactMix.value.set(gain,mix(A.flora,B.flora,blend),mix(A.bays,B.bays,blend),0.);
    if(gain<.004)return;
    k.set(...A.key.map((a,i)=>mix(a,B.key[i],blend))).normalize();
    look.uniforms.lightDir.value.lerp(k,gain*.92).normalize();
    look.light.position.copy(look.uniforms.lightDir.value).multiplyScalar(124);
    look.light.intensity=mix(look.light.intensity,mix(A.top,B.top,blend),gain);
    look.uniforms.sun.value.lerp(mixcolor(A.sun,B.sun,blend),gain);
    look.light.color.copy(look.uniforms.sun.value).convertSRGBToLinear();
    look.bounce.intensity=mix(look.bounce.intensity,1.35,gain*.71);
    look.bounce.color.lerp(mixcolor(A.sky,B.sky,blend).convertSRGBToLinear(),gain*.72);
    look.bounce.groundColor.lerp(mixcolor(A.soil,B.soil,blend).convertSRGBToLinear(),gain*.64);
    look.uniforms.haze.value.lerp(mixcolor(A.air,B.air,blend),gain*.70);
    look.uniforms.horizon.value.lerp(mixcolor(A.rim,B.rim,blend),gain*.81);
    const geom=look.sceneFog;if(geom)geom.color.copy(look.uniforms.haze.value).convertSRGBToLinear();
   },
   sky({left,right,blend,s,time,cameraWorld}){
    const {A,B,gain}=weights(left,right,blend,s);
    if(gain<.34||!look.sky.visible){if(selected&&look.sky.material===mat){look.sky.material=orig;look.sky.renderOrder=origR;}selected=false;return;}
    selected=true;look.sky.material=mat;look.sky.renderOrder=-111;
    u.dk.value.copy(mixcolor(A.iris,B.iris,blend));u.low.value.copy(mixcolor(A.low,B.low,blend));u.rim.value.copy(mixcolor(A.rim,B.rim,blend));u.ice.value.copy(look.uniforms.haze.value);
    u.eye.value.copy(cameraWorld);u.actualSun.value.copy(look.uniforms.lightDir.value);u.t.value=time;u.styleGain.value=gain;
    const mood=blend<.50?left.id:right.id;
    const dry=mood==='volcanic'||mood==='wasteland';
    const noon=['upland','forest','snow','salt','otherworld','wetland'].includes(mood);
    const az=Math.atan2(look.uniforms.lightDir.value.x,-look.uniforms.lightDir.value.z)/6.28318530718;
    u.photoTurn.value=.595-az+(noon?-.065:.094);
    u.photoGain.value=u.skyPhoto.value?(dry?.32:noon?.89:.63):0;
    u.skyFade.value=dry?.93:noon?.28:.8;

    // Four successive weather stations, each with three differently shaped
    // cloud lobes. Large open blue areas away from the layers are deliberate.
    const z=s-(right?.t0??0),step=3380,c=Math.floor(z/step);
    for(let j=0;j<12;j++){
     const g=c+1-Math.floor(j/3),n=j%3,station=g*step+(right?.t0??0);
     const stagger=Math.sin(g*7.371+1.37),side=Math.sin(g*5.633+.88);
     const x=(n===0?-1630:n===1?370:2310)+509*side+(n===1?108:-38)*stagger;
     const y=269+(n===0?145:n===1?345:232)+149*stagger;
     const d=station+2135+535*stagger+(n===0?0:n===1?782:164);
     u.puffs.value[j].set(x+68*Math.sin(time*.0034+g),y,-d,n===1?.92:.96);
     u.forms.value[j].set(n===0?1500:n===1?1450:1190,n===1?353:246,n===1?1150:900);
    }
   }
 };
}
