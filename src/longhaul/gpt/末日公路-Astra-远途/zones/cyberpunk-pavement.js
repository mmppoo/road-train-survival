import {intervals} from './deep-cyberpunk-transit.js';
import {stalls} from './cyber-city-section.js';
import {shadowGLSL} from '../scene-shadow.js';
// Thin water film goes on the existing asphalt vertex positions. The
// reflected apertures are plane-ray queries in route coordinates, not
// a screen overlay, fake copy of the scene or second full-world draw.
export const runwayLamps=[
  {at:80.8,x:6.91,h:4.02,t:0},{at:101.2,x:-7.57,h:4.92,t:1},
  {at:41612,x:-7.17,h:4.10,t:1},{at:41641,x:7.78,h:5.12,t:0},
  {at:103576,x:7.17,h:4.36,t:1},{at:103599,x:-7.80,h:5.04,t:0}
];
export function wetRunway({THREE:T,scene}){
 const base=scene.getObjectByName('continuous-zone-skydome')?.material.uniforms;
 if(!base)return null;
 const clock={value:0},m=new T.ShaderMaterial({
   vertexColors:true,uniforms:{...base,wetClock:clock},
   vertexShader:`
   attribute vec2 routeXY;attribute float routeS;
   varying vec3 p,n,c;varying vec2 st;
   void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;n=normal;c=color;st=vec2(routeXY.x,routeS);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   ${shadowGLSL}
   varying vec3 p,n,c;varying vec2 st;
   uniform vec3 haze,sky,horizon,lightDir;uniform float wetClock,camFog;
   float nHash(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+29.75);return fract((q.x+q.y)*q.z);
   }
   float nois(vec2 p){
     vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(nHash(a),nHash(a+vec2(1.,0.)),f.x),mix(nHash(a+vec2(0.,1.)),nHash(a+1.),f.x),f.y);
   }
   float practical(vec2 hit,vec2 source,vec2 w){
     vec2 r=(hit-source)/w;
     return exp(-dot(r,r)*1.38);
   }
   // Reflect into the near elevation, preserving lateral parallax. The
   // enamel pendant and counter are different projections in the wet film.
   vec3 marketLight(vec3 R,float x,float d,float hand,float freight,float bay,vec2 chop){
     float rX=hand*R.x;
     if(rX<.036||R.y<=.001)return vec3(0.);
     float t=(8.43-hand*x)/rX;
     vec2 hit=vec2(d-R.z*t,t*R.y)+chop*vec2(1.17,.41);
     float spill=1.-smoothstep(bay*.86,bay+1.91,abs(hit.x));
     float h=hit.y-.19*freight;
     vec3 lamp=mix(vec3(.88,.362,.134),vec3(.118,.44,.424),freight);
     vec3 banner=mix(vec3(.16,.035,.015),vec3(.030,.16,.17),freight);
     float warm=exp(-pow(abs(h-2.99)*1.42,2.));
     float repeated=1.-smoothstep(.06,.48,abs(fract(hit.x/(bay*.436)+.5)-.5));
     float rim=exp(-pow(abs(h-3.9)*2.64,2.));
     float bleed=exp(-pow(abs(h-2.84)*.57,2.));
     float ledge=exp(-pow(abs(t*R.y-1.23)*1.69,2.));
     vec3 col=lamp*(warm*(.47+1.05*repeated)+rim*.33+ledge*.31)+banner*bleed;
     return col*spill*smoothstep(.03,.12,rX);
   }
   void main(){
     float dis=length(p-cameraPosition),x=st.x,s=st.y;
     vec3 N=normalize(n), D=normalize(p-cameraPosition);
     float grit=nois(st*vec2(28.,24.)),filmA=nois(st*vec2(.86,.192));
     float filmB=nois(st*vec2(1.77,.342)+13.24);
     float grooves=exp(-pow(abs(abs(x)-2.27+.32*filmB)*.99,2.));
     float edge=smoothstep(3.3,5.26,abs(x));
     float waterMask=smoothstep(.28,.69,.58*filmA+.21*filmB+.293*grooves+.15*edge);
     float fine=1.-smoothstep(.021,.237,length(fwidth(st)));
     float seep=.31+.69*waterMask;
     vec2 micro=vec2(nois(st*vec2(3.7,6.8)+.35*wetClock),nois(st*vec2(5.3,3.7)+.28*wetClock))-.5;
     vec3 R=reflect(D,normalize(N+vec3(micro.x*.022,.0,micro.y*.018)*waterMask));
     float fresnel=.14+.86*pow(1.-max(0.,dot(-D,N)),3.8);
     vec3 air=mix(horizon,sky,smoothstep(-.02,.36,R.y));
     vec3 albedo=c*(.76+.19*filmB-.43*waterMask+.15*fine*(grit-.35));
     albedo*=mix(vec3(.68,.75,.87),vec3(1.),rideSun(p,N,lightDir));
     albedo=mix(albedo,air*(.54+.14*filmB),fresnel*seep*.91);
     albedo+=vec3(.12,.18,.23)*pow(max(0.,dot(R,lightDir)),17.)*waterMask;
     // Line-of-sight through the mirror direction hits the applicable
     // lamp projection plane. Spilling the specular lobe spreads its
     // beam over cut up puddles; bare aggregate breaks it back apart.
     vec2 ray=vec2(R.x,-R.z)/max(.046,R.y);
     vec2 A=st+ray*6.28;
     float m0=floor((A.y-76.5)/53.6+.5),at=76.5+53.6*m0;
     float side=at<100.?-1.:(mod(m0,2.)>.5?-1.:1.);
     if(at>100.&&at<160.)side=1.;
     float street=practical(A,vec2(side*4.2,at-.35),vec2(.654,9.45))*(at<139.||at>230.?1.:.0);
     vec3 lamps=vec3(.92,.63,.33)*street*.44;
     ${runwayLamps.map(q=>`if(abs(s-${q.at.toFixed(2)})<167.)
        lamps+=vec3(${q.t?'1.0,.24,.48':'.23,.72,1.0'})*
          practical(st+ray*${q.h.toFixed(2)},vec2(${q.x.toFixed(2)},${q.at.toFixed(2)}),vec2(1.86,12.7))*1.43;`).join('\n')}
     ${stalls.map(({at,side,style})=>`if(abs(s-${at}.0)<67.)lamps+=marketLight(R,x,s-${at}.0,${side}.0,${style==='freight'?'1.':'0.'},${style==='hello'?'5.35':'6.6'},micro);`).join('\n')}
     if(s>52678.&&s<52816.){
       lamps+=marketLight(R,x,s-52717.5,1.,0.,4.2,micro)*.47;
       lamps+=marketLight(R,x,s-52722.,-1.,0.,5.6,micro)*.40;
       lamps+=marketLight(R,x,s-52769.,1.,0.,5.2,micro)*.38;
     }
     // Station soffit strips: mirror hit in the two actual 7.49 m lamp
     // planes and rough puddle lobes. The white edge fragments off-axis.
     vec2 soffit=st+ray*7.49;
     ${intervals.map(([at,form])=>`if(abs(s-${at}.0)<148.){
         float atDeck=${at}.0;
         vec3 a=${form==='freight'?'vec3(1.,.30,.033)':form==='vault'?'vec3(1.,.08,.41)':'vec3(.19,1.,.74)'};
         vec3 b=${form==='freight'||form==='gallery'?'vec3(1.,.72,.27)':'vec3(.04,.78,1.)'};
         lamps+=2.7*(a*practical(soffit,vec2(-4.24,atDeck),vec2(1.38,16.46))+
                b*practical(soffit,vec2(4.24,atDeck),vec2(1.38,16.46)));
         lamps+=.79*mix(a,b,smoothstep(-2.,2.,x))*exp(-pow(abs(abs(x)-3.73)*.84,2.)-pow(abs(s-atDeck+2.)*.125,2.));
       }`).join('\n')}
     float pulse=sin(st.y*52.3+st.x*127.4+wetClock*7.3);
     float interrupted=(.61+.39*filmB)*(.82+.18*pulse*fine);
     albedo+=lamps*interrupted*(.29+.71*waterMask)*(.29+.78*fresnel);
     float drops=(1.-smoothstep(.040,.168,abs(fract(wetClock*.92+grit*9.31)-.5)))*fine;
     albedo+=air*drops*.095*waterMask;
     float distanceFog=1.-exp(-pow(dis*camFog,1.54));
     gl_FragColor=vec4(mix(albedo,haze,distanceFog),1.);
   }`
 });
 m.name='cyberpunk / puddled asphalt with reflected practical sources';
 return {material:m,update(t){clock.value=t;}};
}
