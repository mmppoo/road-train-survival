import {smooth} from '../world-route.js';

// Two atmospheres in one opaque sky. The inherited palette remains visible
// even at zero ownership, where the engine has already hidden the base quad.
export function alienSky({THREE:T,scene,zone,low}){
  const parent=scene.children.find(o=>o.name==='continuous-zone-skydome')?.material?.uniforms;
  const own=k=>({value:new T.Color(zone.palette[k]).convertLinearToSRGB()});
  const u={rot:{value:new T.Matrix3()},eye:{value:new T.Vector3()},age:{value:0},
    inSky:parent?.sky??own('sky'),inRim:parent?.horizon??own('horizon'),inFog:parent?.haze??own('fog'),
    alpha:{value:0},stage:{value:0},quality:{value:low?0:1}};
  const mat=new T.ShaderMaterial({uniforms:u,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:`uniform mat3 rot;varying vec3 ray;
      void main(){ray=rot*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        gl_Position=vec4(position.xy,.999999,1.);}`,
    fragmentShader:`varying vec3 ray;uniform vec3 eye,inSky,inRim,inFog;
      uniform float age,stage,quality,alpha;
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.0973,.1099));q+=dot(q,q.yzx+31.61);return fract((q.x+q.y)*q.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float f(vec2 p){float a=.535*n(p)+.257*n(mat2(1.9,1.27,-1.27,1.9)*p)+.124*n(p*4.63+4.6);
        return a+.066*n(p*9.61-11.8)+quality*.031*n(p*19.42);}
      // A lit sphere, with overlapping impact basins and raised bright rims.
      // Spherical coordinates rather than a filled graphic avoid a flat disc.
      float impact(vec2 p,vec2 at,float r){float d=length(p-at)/r;
        return -.29*(1.-smoothstep(.54,.95,d))+.21*(smoothstep(.72,.95,d)-smoothstep(.97,1.13,d));}
      vec3 body(vec3 col,vec3 d,vec3 axis,float radius,vec3 sun,float secondary){
        vec3 e=normalize(cross(axis,vec3(0.,1.,0.))),up=normalize(cross(e,axis));
        float ecc=dot(d,axis);
        if(ecc<cos(radius*1.64))return col;
        vec2 p=vec2(dot(-d,e),dot(d,up))/sin(radius);
        float rr=length(p),aa=max(.008,length(fwidth(p))*.75);
        float z=sqrt(max(0.,1.-rr*rr));
        vec3 norm=-e*p.x+up*p.y-axis*z;
        vec3 halfv=normalize(norm+sun*.77);
        vec2 tex=p+vec2(z*.37,-z*.17);
        float maria=f(tex*2.25+4.47),grit=f(tex*12.6-1.2);
        float basins=impact(tex,vec2(-.48,.17),.17)+impact(tex,vec2(.11,-.24),.095)
          +impact(tex,vec2(.53,.25),.106)+impact(tex,vec2(.35,.64),.079)
          +impact(tex,vec2(-.24,-.68),.16)+impact(tex,vec2(.65,-.54),.10)
          +impact(tex,vec2(.06,.17),.096)+impact(tex,vec2(-.06,.47),.078);
        float terrain=.47+maria*.53+grit*.115+basins;
        float diffuse=clamp(dot(norm,sun),0.,1.);
        vec3 clay=mix(vec3(.243,.281,.425),vec3(.98,.857,.671),smoothstep(.02,.77,diffuse));
        clay=mix(clay,mix(vec3(.351,.403,.57),vec3(.74,.877,.857),diffuse),secondary*.75);
        vec3 sphere=clay*(terrain*.61+.37)+vec3(.072,.061,.040)*pow(max(0.,dot(halfv,-axis)),9.)*diffuse;
        sphere+=vec3(.126,.116,.130)*pow(1.-z,3.)*smoothstep(-.6,.4,dot(norm,sun));
        float thin=.13*exp(-abs(rr-1.)*35.)*(1.-secondary*.58)*(1.-smoothstep(1.25,1.47,rr));
        col+=vec3(.57,.52,.58)*thin;
        return mix(col,sphere,(1.-smoothstep(1.-min(aa,.09),1.+min(aa,.09),rr))*(.93-.13*secondary));
      }
      // Intersect a tilted dusty ring plane, including the shadow cast by
      // the planet and the front arc between the eye and cloud surface.
      vec3 giant(vec3 sky,vec3 rayD,vec3 axis,float R,vec3 sun,float weight){
        vec3 u=normalize(cross(axis,vec3(0.,1.,0.))),v=cross(u,axis);
        vec2 st=vec2(dot(rayD,u),dot(rayD,v))/R;
        float radius=length(st);
        if(radius>2.72||dot(axis,rayD)<.8||weight<.002)return sky;
        float rim=max(.005,fwidth(radius));
        vec2 a=mat2(.949,-.315,.315,.949)*st;
        float z=sqrt(max(0.,1.-radius*radius));
        vec3 normalD=normalize(u*st.x+v*st.y-axis*z);
        float lamp=smoothstep(-.27,.81,dot(normalD,sun));
        vec2 cloud=vec2(a.x-.65*z,a.y+.27*z);
        float vorticity=f(cloud*vec2(2.4,6.5)+3.21);
        float latitude=cloud.y+(vorticity-.46)*.22;
        float grain=f(vec2(cloud.x*2.7,latitude*31.1));
        vec3 vapor=mix(vec3(.52,.55,.73),vec3(.96,.80,.75),smoothstep(.20,.80,grain));
        vapor+=.06*cos(latitude*43.+3.*grain)+.045*sin(latitude*87.);
        vec3 bodyTint=mix(vec3(.27,.29,.48),vapor,lamp);
        bodyTint+=vec3(.32,.28,.29)*pow(1.-z,3.4);
        vec3 result=mix(sky,bodyTint,(1.-smoothstep(1.-rim,1.+rim,radius))*.98);
        float t=length(vec2(a.x,a.y/.273)),dr=max(.006,fwidth(t));
        float density=smoothstep(1.23-dr,1.48+dr,t)*(1.-smoothstep(2.31-dr,2.46+dr,t));
        density*=.37+.28*smoothstep(1.52,1.59,t)+.18*sin(42.*t)/(1.+dr*13.)+.17*sin(151.*t)/(1.+dr*63.);
        density*=mix(.12,1.,smoothstep(.020,.049+dr,abs(t-1.89)));
        float front=smoothstep(-.064,.064,-a.y);
        density*=mix(smoothstep(1.-rim,1.+rim,radius),1.,front);
        float shadow=1.-.60*(1.-smoothstep(.61,1.,abs(a.y)*3.22))*smoothstep(.34,1.,a.x);
        result=mix(result,vec3(.95,.819,.657)*shadow,density);
        return mix(sky,result,weight);
      }
      // Orthogonal cloud transects, in kilometres. The horizontal strata
      // have separate wind velocities and optical depths; sunlight travels
      // sideways through actual density, not across a background gradient.
      float dustField(vec2 x){
        float a=n(x),b=n(mat2(1.91,.72,-.72,1.91)*x+5.);
        return .66*a+.24*b+.10*n(x*4.4+7.31);
      }
      float ash(vec2 uv,vec2 wind,float t){
        vec2 a=mat2(.975,.222,-.222,.975)*uv+wind;
        float billow=dustField(a*vec2(1.19,1.84));
        float curl=dustField(a*vec2(1.08,2.69)+vec2(1.2*billow,-.63*billow));
        float torn=n(a*vec2(2.3,7.1)+vec2(.3,1.)*curl);
        return smoothstep(.43,.73,billow*.58+curl*.38+torn*.14+.028*sin(t*3.142));
      }
      vec3 optical(vec3 dst,vec3 d,vec3 sun,float y,float solar,vec2 v,float phase){
        vec2 wind=vec2(age*-.00014,age*.000083);
        float s0=clamp(y+.23,.11,1.);
        vec2 flow=v*vec2(.12,.025);
        // Upper micrometeor stream: streaks bend in the high shear, and are
        // back-scattered by the pale sunward haze on the west side of the cut.
        vec2 hp=vec2(.03,-.33)+(d.xz/s0)*vec2(.92,1.64)+wind*.46+flow*.49;
        float trail=f(hp*vec2(.57,1.8)+vec2(1.65*phase,1.16));
        float vapour=f(hp*vec2(1.19,2.31)+vec2(.57,-.28)*trail);
        float yaw=atan(d.x,-d.z);
        // The front curls away from the star windows in a diagonal shear.
        // Cyan and ochre appear where differently lit strata overlap.
        float twist=y-.287-yaw*.21-.036*sin(13.*yaw+2.67*phase);
        float arc=exp(-abs(twist)*19.);
        float open=1.-smoothstep(.07,.43,abs(yaw+.027+.15*phase));
        float envelope=.23+.77*max(arc,.63*open);
        float veil=smoothstep(.425,.805,.69*trail+.36*vapour+.125*arc)*envelope*
                   smoothstep(.062,.153,y)*(1.-smoothstep(.30,.58,y));
        vec3 frost=mix(vec3(.382,.504,.656),vec3(.964,.786,.620),pow(solar,5.2));
        dst=mix(dst,frost,veil*.69);
        if(y<.008)return dst;
        float opticalDepth=0.;
        vec3 scatter=vec3(0.);
        for(int i=0;i<5;i++){
          if(quality<.5&&i==4)break;
          float t=float(i)*.25,alt=mix(1.11,2.24,t);
          float reach=alt/(y+.177);
          vec2 p=vec2(yaw*4.3,y*5.8)*.96+(v*.047+.13*d.xz*reach)+
                 vec2(phase*3.9-.72*t,-2.7+.34*t); 
          vec2 toSun=sun.xz*vec2(.47,.72);
          float depth=ash(p,wind,t);
          float blocker=ash(p+toSun,wind,t+.13);
          float penumbra=exp(-1.9*blocker);
          float face=clamp(.51+(depth-blocker)*.83,0.,1.);
          float silver=pow(solar,7.)*(1.-depth)*.65;
          vec3 dust=mix(vec3(.235,.256,.422),vec3(.430,.426,.548),.24+phase*.5);
          vec3 warm=mix(vec3(.703,.753,.821),vec3(1.,.839,.650),pow(solar,3.8)*.88);
          vec3 light=mix(dust,warm,clamp(.238+penumbra*.67*face+silver,0.,1.));
          float cell=smoothstep(.33,.81,dustField(vec2(yaw*4.4,y*6.8)+vec2(2.4*phase,1.6*t)));
          float cover=1.-exp(-depth*(.09+.19*sin(t*3.14))*(.88-y*.49));
          cover*=smoothstep(.044,.114,y)*(1.-smoothstep(.34,.72,y))*
                 (.35+.65*max(arc,cell));
          cover*=1.-.63*exp(-pow((yaw+.07)/.13,2.)-pow((y-.205)/.096,2.));
          scatter+=light*cover*(1.-opticalDepth);
          opticalDepth+=cover*(1.-opticalDepth);
        }
        return dst*(1.-opticalDepth)+scatter;
      }
      void main(){
        vec3 d=normalize(ray),sun=normalize(vec3(-.54,.385,-.735));
        float y=d.y,solar=max(dot(sun,d),0.),yaw=atan(d.x,-d.z);
        vec3 rim=mix(vec3(.878,.677,.633),vec3(.667,.593,.689),stage*.76);
        vec3 zen=mix(vec3(.283,.377,.552),vec3(.141,.254,.422),stage);
        vec3 c=mix(rim,zen,smoothstep(-.055,.36,y));
        float glow=pow(solar,6.)*exp(-abs(y-.095)*4.5);
        c+=vec3(.234,.170,.113)*glow;
        c=mix(c,vec3(.135,.231,.339),smoothstep(.38,.97,y)*.79);
        float transit=smoothstep(.27,.51,stage)*(1.-smoothstep(.70,.89,stage));
        vec3 moon=normalize(vec3(-.139+stage*.275,.172-stage*.026,-.98));
        vec3 moonSun=normalize(vec3(-.82,.44,.28));
        vec2 grain=vec2(yaw,y)*vec2(233.,261.);
        vec2 gi=floor(grain),j=vec2(hash(gi+12.9),hash(gi-4.83));
        float stars=step(.997,hash(gi))*(1.-smoothstep(.04,.28,length(fract(grain)-mix(vec2(.28),vec2(.72),j))));
        c+=vec3(.38,.47,.59)*stars*smoothstep(.11,.42,y)*(1.-.62*glow);
        c=mix(c,body(c,d,moon,.049+stage*.014,moonSun,0.),1.-transit);
        c=giant(c,d,normalize(vec3(-.097+.138*stage,.163,-.971)),.073,moonSun,transit);
        c=body(c,d,normalize(vec3(.249-.49*stage,.262+.045*transit,-.927)),.013+.013*stage,moonSun,1.);
        // A distant back-lit salt plume stays below the crisper ash strata.
        float slot=dustField(vec2(yaw*11.1,y*35.)+vec2(-stage*3.5,-age*.0012));
        c=mix(c,vec3(.928,.739,.637),smoothstep(.34,.79,slot)*exp(-abs(y-.042)*21.)*.48);
        c=optical(c,d,sun,y,solar,vec2(eye.x,eye.z)*.001,stage);
        c+=vec3(1.,.738,.511)*(.085*pow(solar,24.)+.137*pow(solar,187.));
        c=mix(c,vec3(1.,.893,.728),smoothstep(.99964,.99986,solar)*.93);
        vec3 approach=mix(inRim,inSky,smoothstep(-.04,.52,y));
        approach=mix(inFog,approach,smoothstep(-.06,.102,y));
        gl_FragColor=vec4(mix(approach,clamp(c,0.,1.),alpha),1.);
      }`});
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  sky.name='Nacre Exosphere / lamps and layered ash';sky.renderOrder=-95;
  sky.frustumCulled=false;scene.add(sky);
  return {overrideSky:true,update({s,time,camera,origin,weight=1}){
    u.rot.value.setFromMatrix4(camera.matrixWorld);
    u.eye.value.copy(camera.position).add(origin);
    u.age.value=time-zone.t0/21;
    u.stage.value=.65*smooth(4900,42600,s)+.35*smooth(69200,104900,s);
    u.alpha.value=smooth(.004,.184,weight);
  }};
}
