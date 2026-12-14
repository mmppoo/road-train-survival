// Rain shelf with a moonlit break and a separate low layer lit by the city.
export function rainShelf({THREE:T,scene,zone,low}){
 const inherited=scene.getObjectByName('continuous-zone-skydome')?.material.uniforms;
 const own=k=>({value:new T.Color(zone.palette[k]).convertLinearToSRGB()});
 const u={strength:{value:0},age:{value:0},region:{value:0},
  inSky:inherited?.sky??own('sky'),inRim:inherited?.horizon??own('horizon'),inFog:inherited?.haze??own('fog')};
 const material=new T.ShaderMaterial({
  uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide,
  vertexShader:`varying vec3 ray;
  void main(){vec2 f=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);ray=vec3(position.xy/f,-1.)*mat3(viewMatrix);
    gl_Position=vec4(position.xy,.9999,1.);}`,
  fragmentShader:`uniform float strength,age,region;
  uniform vec3 inSky,inRim,inFog;varying vec3 ray;
  float cloudHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+31.75);return fract((q.x+q.y)*q.z);}
  float cloudNoise(vec2 q){vec2 k=floor(q),f=fract(q);f=f*f*(3.-2.*f);
   return mix(mix(cloudHash(k),cloudHash(k+vec2(1.,0.)),f.x),mix(cloudHash(k+vec2(0.,1.)),cloudHash(k+1.),f.x),f.y);}
  float cloudF(vec2 q){
   const mat2 r=mat2(1.76,1.02,-1.02,1.76);
   float v=.524*cloudNoise(q);q=r*q+vec2(8.14,14.71);
   v+=.256*cloudNoise(q);q=r*q+vec2(-13.,5.1);
   v+=.128*cloudNoise(q);q=r*q+vec2(.8,-6.);
   v+=.064*cloudNoise(q);
   ${low?'':'v+=.028*cloudNoise(r*q+9.7);'}
   return v;
  }
  float bulk(vec2 q){
   vec2 curl=vec2(cloudNoise(q*.71+4.2),cloudNoise(q*.66-6.4));
   return .72*cloudF(q*vec2(1.,1.46)+curl*.97)+.28*cloudNoise(q*.57+5.3);
  }
  void main(){
   vec3 d=normalize(ray);float y=d.y;
   float yaw=atan(d.x,-d.z);
   vec3 moon=normalize(vec3(-.347+.045*region,.218+.013*region,-.98));
   float phase=max(dot(moon,d),0.);
   float toward=pow(phase,9.);
   float moonR=acos(clamp(phase,0.,1.));
   float gap=exp(-pow((yaw+.35-.049*region)/.278,2.)-pow((y-.194-.015*region)/.102,2.));
   vec3 c=mix(vec3(.427,.327,.315),vec3(.099,.184,.312),smoothstep(-.036,.231,y));
   c=mix(c,vec3(.053,.092,.169),smoothstep(.232,.705,y)*.46);
   c=mix(inFog,c,smoothstep(-.075,.065,y));
   c+=vec3(.076,.158,.216)*toward*exp(-abs(y-.148)*3.8);
   c+=vec3(.30,.447,.53)*exp(-moonR*15.3)*(.57+.43*gap);
   vec3 tangent=normalize(cross(moon,vec3(0.,1.,0.))),up=cross(tangent,moon);
   vec2 dotMoon=vec2(dot(d,tangent),dot(d,up))/.0106;
   float moonSq=dot(dotMoon,dotMoon);
   if(moonSq<1.19){
     float Z=sqrt(max(0.,1.-moonSq));
     float craters=cloudF(dotMoon*5.32+Z*.61+4.4);
     float softSide=smoothstep(-.65,.3,dotMoon.x+Z*.73);
     vec3 stone=mix(vec3(.42,.52,.64),vec3(.875,.929,.94),.30+.65*softSide);
     stone*=.725+craters*.30;
     float aa=min(.16,fwidth(moonSq));
     c=mix(c,stone,1.-smoothstep(1.-aa,1.+aa,moonSq));
   }
   vec2 wind=vec2(.0034*age,-.0017*age);
   // Thin, far spindrift curled into the clear break, behind the two shelves.
   vec2 upper=d.xz*(2.74/max(.099,y+.153))+vec2(3.13,-6.33)+wind*.37;
   float wisp=cloudF(upper*vec2(.66,1.15));
   float silk=cloudF(upper*vec2(1.28,2.57)+vec2(-.81,1.14)*wisp);
   float drift=smoothstep(.39,.69,wisp*.68+silk*.41)*smoothstep(.082,.24,y);
   vec3 distant=mix(vec3(.247,.327,.464),vec3(.611,.690,.761),pow(toward,2.1));
   c=mix(c,distant,drift*.56*(1.-.44*gap));
   // Sloping near storm shelf; offset layers mask one another in perspective.
   for(int j=0;j<3;j++){
     float layer=float(j), h=max(.063,y+.129);
     vec2 field=(d.xz/h)*(1.62-layer*.315)+wind*(.67+layer*.28)+vec2(8.6+layer*2.63,2.8-region*.79);
     float overhead=smoothstep(.15,.34,y+.073*sin(yaw*5.9)-.037*layer);
     float shore=bulk(field),edge=bulk(field+vec2(-.143,.242)),face=.5+2.17*(shore-edge);
     float opening=.14*gap+.055*pow(toward,3.1);
     float filament=cloudNoise(field*vec2(7.56,9.27)+vec2(1.34,-4.51));
     float density=smoothstep(.393+opening,.711+opening,shore+.19*overhead+.053*filament);
     float scud=smoothstep(.14,.49,shore+.08*overhead)-smoothstep(.37,.72,shore+.08*overhead);
     float lining=smoothstep(.24,.84,face)*scud*(.34+.74*toward);
     float underside=(1.-smoothstep(.018,.31,y))*pow(max(0.,sin(yaw*2.8+1.7)*.37+.62),1.3);
     vec3 shade=mix(vec3(.086,.125,.201),vec3(.186,.143,.168),underside*.78);
     vec3 bronze=mix(vec3(.556,.390,.308),vec3(.432,.517,.645),toward*.87);
     float scallop=smoothstep(.37,.65,shore+.075*overhead)*(1.-smoothstep(.53,.78,shore));
     vec3 vapor=shade+bronze*(lining*.82+.20*face*density);
     vapor+=vec3(.155,.224,.325)*scallop*pow(toward,3.)*filament*.51;
     vapor+=vec3(.201,.155,.142)*underside*.17;
     c=mix(c,vapor,density*(.59+.10*layer)*smoothstep(-.01,.09,y));
   }
   // The very low undercloud scatters the warm industrial horizon; dark
   // skyline silhouettes stop this air glow at their own physical depth.
   float farCloud=bulk(vec2(yaw*10.7+4.8,y*38.3-4.1)+wind*.23);
   float floorGlow=exp(-abs(y-.032)*24.)*smoothstep(-.046,.029,y);
   c+=vec3(.162,.097,.060)*floorGlow*(.19+farCloud*.86);
   vec3 prior=mix(inRim,inSky,smoothstep(-.04,.42,y));
   prior=mix(inFog,prior,smoothstep(-.065,.071,y));
   gl_FragColor=vec4(mix(prior,clamp(c,0.,1.),strength),1.);
  }`
 });
 const geometry=new T.PlaneGeometry(2,2),mesh=new T.Mesh(geometry,material);
 mesh.name='cyberpunk / broken moonlit rain shelf';mesh.renderOrder=-96;mesh.frustumCulled=false;scene.add(mesh);
 return {update({s,time,weight}){u.strength.value=weight;u.age.value=time;u.region.value=Math.sin(s*.000158+.37);},
  dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}

