// East Bay. Unwrapped metre coordinates stay fixed across floating-origin
// shifts. Kinds 19..27 are used only by the city; the mine keeps its material.
import {shadowGLSL} from '../scene-shadow.js';
const paint=`
varying vec3 W,C,K,L;
varying vec2 st;
uniform vec3 sunVector;
#include <fog_pars_fragment>
#ifdef CITY_SCANS
 uniform sampler2D brickColor,brickDetail,brickOcc,pavingScan;
#endif
float dice(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.101,.113,.092));
 q+=dot(q,q.yzx+26.51);return fract((q.x+q.y)*q.z);
}
float field(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(dice(a),dice(a+vec2(1.,0.)),b.x),mix(dice(a+vec2(0.,1.)),dice(a+1.),b.x),b.y);
}
float cloud(vec2 p){return .59*field(p)+.28*field(p*2.13+1.84)+.13*field(p*5.19+5.93);}
float band(float d,float r,float blur){return 1.-smoothstep(r-blur,r+blur,d);}
vec3 panes(vec2 uv,vec2 aa,vec3 N,vec3 V,float id,float lit,float frame){
 vec2 edge=min(uv,1.-uv);
 float edgeAO=smoothstep(.01,.21,min(edge.x,edge.y));
 float f=1.-abs(dot(N,V));
 vec3 refl=reflect(-V,N);
 vec3 sky=mix(vec3(.112,.152,.177),vec3(.858,.664,.471),smoothstep(.05,.68,refl.y));
 sky=mix(sky,vec3(.39,.49,.59),smoothstep(.52,1.,refl.y));
 float strips=field(vec2(floor(id*13.),floor(uv.y*10.)));
 vec3 room=mix(vec3(.060,.075,.086),vec3(.24,.315,.346),id);
 room+=vec3(.148,.102,.058)*step(.82,id)*(.49+.51*strips);
 float crash=step(id,.135);
 vec3 pane=mix(room,sky,.147+.66*pow(f,3.)+.066*lit);
 pane*=.69+.35*edgeAO;
 pane+=vec3(.57,.359,.17)*pow(max(0.,dot(sunVector,refl)),31.)*(.31+.69*id);
 pane=mix(pane,vec3(.052,.059,.065),crash*step(.63*uv.x+.41*uv.y,.73)*.96);
 float trim=max(band(abs(uv.x-.5),.021,aa.x),band(abs(uv.y-.69),.026,aa.y));
 return mix(pane,vec3(.087,.104,.113),trim*frame*.87);
}
void main(){
 vec3 N=normalize(cross(dFdx(W),dFdy(W))+vec3(0.,1e-9,0.)),V=normalize(cameraPosition-W);
 float dist=distance(W,cameraPosition),q=K.x;
 vec2 f=abs(N.y)>.62?L.xz:vec2(abs(N.x)>.68?L.z:L.x,L.y);
 vec2 df=max(fwidth(f),vec2(.001)),ds=max(fwidth(st),vec2(.004));
 float shade=rideSun(W,N,sunVector);
 float dry=cloud(f*.56+.3),scrub=field(f*vec2(3.3,.179)+.3);
 vec3 c=C;
 float shine=0.;
 if(q<.5){
   c*=.79+.32*dry;
 }else if(q<1.5){
   vec2 tile=vec2(K.y<.5?2.18:K.y<1.5?3.12:2.66,K.y>1.5?3.57:3.25);
   vec2 room=st/tile,uv=fract(room),aa=ds/tile*.62,m=K.y<.5?vec2(.346,.321):K.y<1.5?vec2(.4,.333):vec2(.447,.38);
   float id=dice(floor(room)+K.z);
   vec2 rim=1.-smoothstep(m-aa,m+aa,abs(uv-.5));shine=rim.x*rim.y;
   float wear=smoothstep(.34,.86,scrub);
   c*=.80+.26*dry-.18*wear;
   c=mix(c,panes((uv-.5)/m*.5+.5,aa,N,V,id,shade,1.),shine);
 }else if(q<2.5||abs(q-16.)<.5||abs(q-20.)<.5){
   vec2 a=f/vec2(.356,.129);
   a.x+=.5*mod(floor(a.y),2.);
   vec2 edge=abs(fract(a)-.5),blur=df/vec2(.356,.129)*.56;
   vec2 seam=smoothstep(.452-blur,.49+blur,edge);
   float joint=mix(max(seam.x,seam.y),.125,smoothstep(.043,.166,df.y));
   vec3 brick=c*(.76+.31*dice(floor(a))+.19*dry);
   brick=mix(brick,vec3(.58,.534,.478),joint*.59);
   float repair=smoothstep(.449,.638,dry+.084*field(f*4.1));
   vec3 stucco=mix(C,vec3(.735,.672,.533),.43);
   c=mix(brick,stucco,q>19.5?.53+.39*repair:q>15.5?.29*repair:.04);
   #ifdef CITY_SCANS
     vec2 mapUV=f*vec2(.185,.221);
     vec3 albedo=texture2D(brickColor,mapUV).rgb;
     vec2 detail=texture2D(brickDetail,mapUV).xy*2.-1.;
     vec3 rma=texture2D(brickOcc,mapUV).rgb;
     vec3 r=abs(N.x)>.68?vec3(0.,detail.y,detail.x):vec3(detail.xy,0.);
     N=normalize(N+r*.54);
     c=mix(c,albedo*(C+.36),q<2.5?.77:q>19.5?.19:.31);
     c*=.78+.22*rma.r;
   #endif
   c*=1.05-.271*smoothstep(.53,.84,scrub+.092*dry)-.116*(1.-dry);
   float freckles=field(f*10.34);
   c=mix(c,vec3(.27,.302,.152),smoothstep(.79,.937,.45*scrub+.48*dry+.16*freckles)*.67);
 }else if(q<3.5){
   float form=band(abs(fract(f.y/.744)-.5),.016,.01+df.y);
   c*=.821+.33*dry+.12*field(f*13.53)-.13*form-.242*smoothstep(.55,.80,scrub);
   #ifdef CITY_SCANS
     c*=.78+.56*texture2D(pavingScan,f*.40).rgb;
   #endif
 }else if(q<4.5||abs(q-7.)<.5||abs(q-21.)<.5){
   float rust=smoothstep(.592,.816,dry*.75+.28*field(f*4.4)+.08*scrub);
   c=mix(c*(.81+.26*dry),vec3(.472,.235,.107),rust*(q>20.5?.32:.80));
   if(abs(q-7.)<.5)c*=.93+.07*cos(f.x*44.)*(1.-smoothstep(.018,.098,df.x));
 }else if(abs(q-8.)<.5){
   c*=.82+.24*dry;shine=.67;
 }else if(abs(q-9.)<.5||abs(q-13.)<.5){
   vec2 tile=f*vec2(.92,.71);
   vec2 a=abs(fract(tile)-.5);
   float joint=smoothstep(.465-min(.12,df.x),.495+min(.12,df.x),max(a.x,a.y));
   c*=.69+.23*dry+.21*dice(floor(tile))+.113*field(f*11.5)-.224*joint;
   #ifdef CITY_SCANS
     c=mix(c,c*(texture2D(pavingScan,f*.241).rgb+.56),.68);
   #endif
   c=mix(c,vec3(.324,.33,.177),.49*smoothstep(.52,.81,dry));
 }else if(abs(q-10.)<.5||abs(q-19.)<.5){
   float id=dice(vec2(K.z,K.z+.27));
   if(q<11.)id=.52;
   c=panes(st,ds*.51,N,V,id,shade,q>18.5?1.:0.);
   c*=.93+.13*scrub;shine=.95;
 }else if(abs(q-25.)<.5){
   // Individual recessed panes. Fine cooled glass catches the far sky;
   // warmer reflections are tightly confined, never a screen-space haze.
   float id=dice(vec2(K.z*.24,K.z+.27));
   vec3 normal=normalize(N+vec3(.021*field(f*.77),.012*field(f*1.19),.014*scrub));
   vec3 refl=reflect(-V,normal);
   float grazing=pow(1.-abs(dot(N,V)),4.8),ref=field(refl.xz*7.14+.211);
   float wipe=smoothstep(.39,.86,.7*cloud(f*vec2(.41,4.51))+.3*field(f*6.2));
   float glint=pow(max(dot(refl,sunVector),0.),25.);
   c=C*(.37+.45*id)+vec3(.177,.245,.259)*grazing*(.62+.38*ref)+vec3(.516,.365,.167)*glint;
   c*=.82+.25*field(f*.49)-.24*wipe;
   shine=.82;
 }else if(abs(q-26.)<.5){
   float powder=field(f*61.),grit=field(f*16.),vein=field(f*vec2(.91,7.84)+3.91);
   float scale=1.-smoothstep(.024,.096,max(df.x,df.y));
   c*=.88+.17*dry+.085*vein+.12*(grit-.5)+.073*scale*(powder-.5);
   c=mix(c,vec3(.46,.421,.319),.39*smoothstep(.67,.94,.654*scrub+.346*dry));
 }else if(abs(q-27.)<.5){
   float pin=field(f*28.), verdigris=cloud(f*vec2(.21,1.73));
   c=mix(c*(.74+.24*dry),vec3(.345,.567,.473),smoothstep(.376,.811,verdigris)*.59);
   c*=.954+.092*pin;
   shine=.11+.093*smoothstep(.64,.99,verdigris);
 }else if(abs(q-24.)<.5){
   vec2 river=f+vec2(.16*field(f*.29),.62*field(f*.22));
   float streak=field(river*vec2(.47,1.53)+.11)*.68+.32*field(river*vec2(.13,.63));
   float silk=field(river*vec2(1.44,6.87));
   float ray=pow(max(0.,dot(normalize(-V.xz),normalize(sunVector.xz))),80.);
   float glint=smoothstep(.434,.86,.69*streak+.31*silk);
   float facing=pow(1.-abs(V.y),3.);
   float sunrise=pow(max(dot(normalize(vec3(-V.x,V.y,-V.z)),sunVector),0.),7.);
   c=mix(vec3(.096,.237,.251),vec3(.487,.574,.61),.39*facing+.32*streak+.09*silk);
   c+=vec3(.91,.585,.32)*sunrise*(.147+.853*ray)*(.097+.71*glint);
   c*=.87+.13*shade;
   shine=.95;
 }else if(abs(q-15.)<.5||q>21.5){
   if(q>22.5){
    vec2 leaf=vec2(L.x+.76*L.z,L.y-.34*L.z)+K.z;
    float cluster=cloud(leaf*3.67), leaves=field(leaf*13.1);
    float radius=st.x+.63*st.y;
    float hole=.54*cluster+.46*leaves;
    if(hole<.245+.441*smoothstep(.25,1.,radius))discard;
    c*=.64+.35*cluster+.25*leaves;
   }else c*=.784+.4*dry+.14*field(f*15.);
   c+=vec3(.084,.061,.027)*smoothstep(.35,.993,dot(-V,sunVector))*shade;
 }else{
   c*=.72+.44*dry;
 }
 float face=max(0.,dot(N,sunVector));
 vec3 cold=vec3(.634,.709,.824)*(.904+.109*N.y+.082*N.x);
 vec3 direct=vec3(1.03,.672,.285)*(.06+.96*face);
 vec3 light=cold*(.79+.21*shade)+direct*shade;
 light=mix(light,vec3(.96,.961,.97),shine*.76);
 if(abs(q-23.)<.5)light=vec3(.746,.804,.705)+vec3(.328,.216,.087)*shade*dry;
 c*=light;
 c+=vec3(.081,.041,.014)*pow(max(0.,dot(-V,sunVector)),11.)*smoothstep(27.,213.,dist);
 gl_FragColor=vec4(c,1.);
 #include <fog_fragment>
}`;

// Reuse the chunk's one indexed architecture batch and existing depth pass.
// No extra textures or per-frame allocations: all maps are the loaded stock.
export function lightEastBay(K,group,stock,uniforms){
 const finish=K.finish;
 K.finish=function*(){
  const from=group.children.length;
  yield* finish();
  for(let i=from;i<group.children.length;i++){
   const mesh=group.children[i];
   if(mesh.name!=='city architecture and terrain props')continue;
   const m=mesh.material;
   m.name='East Bay / weathered stone, morning glass and courtyard shade';
   const shadow=uniforms?.reliefDepth;
   if(shadow){
    for(const key of ['reliefDepth','reliefState','reliefMatrix'])m.uniforms[key]=uniforms[key];
    m.uniforms.sunVector=uniforms.lightDir;
   }
   const maps=stock?.files;
   if(maps?.['wall-d']&&maps['wall-n']&&maps['wall-a']&&maps['track-d']){
    m.defines.CITY_SCANS=1;
    for(const [u,k] of Object.entries({brickColor:'wall-d',brickDetail:'wall-n',brickOcc:'wall-a',pavingScan:'track-d'}))
     m.uniforms[u]={value:maps[k]};
   }
   m.fragmentShader=(shadow?shadowGLSL:'float rideSun(vec3 p,vec3 n,vec3 d){return 1.;}\n')+paint;
  }
 };
}
