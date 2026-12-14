// Late lighthouse only. Use stable world-coordinate cloud bodies rather
// than elongated texture bands on a plane; preserve the original prologue.
const rise=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export const headlandWeather=s=>rise(106250,106490,s)*(1-rise(106940,107170,s));
export const headlandGLSL=/* glsl */`
  uniform float headlandBlend, atlasOffset;
  vec4 capPuff(vec3 eye,vec3 view,vec3 C,vec3 scale,vec3 sunDir,float seed){
    vec3 o=(eye-C)/scale;
    vec3 v=view/scale;
    float A=dot(v,v), B=dot(v,o);
    float discr=B*B-A*(dot(o,o)-1.33);
    if(discr<=0.) return vec4(0.);
    float reach=sqrt(discr);
    float a=max(0.,(-B-reach)/A), b=(-B+reach)/A;
    if(b<=a) return vec4(0.);
    float transmit=1.;
    vec3 sum=vec3(0.);
    // Four analytic, bounded samples inside each eroded cloud lobe; the
    // far body is drawn first, and the surface remains irregular in motion.
    for(int i=0;i<4;i++){
      float t=mix(a,b,(float(i)+.45)*.25);
      vec3 p=o+t*v;
      float lowF=grain(p.xz*vec2(2.9,3.4)+p.y*vec2(1.67,-2.11)+seed);
      float highF=grain(p.yx*vec2(9.,8.)+vec2(-2.6*p.z,5.7*p.z)-seed);
      float distanceToEdge=length(p)+(.55-lowF)*.62+(.49-highF)*.16;
      float body=1.-smoothstep(.58,1.02,distanceToEdge);
      float rim=dot(normalize(p+vec3(.007,0.,.005)),sunDir);
      float top=smoothstep(-.43,.67,p.y+.37*rim+.28*(lowF-.5));
      vec3 blue=vec3(.39,.49,.72), pearl=vec3(.92,.91,.89), cream=vec3(1.,.948,.815);
      vec3 color=mix(blue,pearl,top);
      color=mix(color,cream,smoothstep(.34,.73,rim)*smoothstep(.1,.8,top)*.77);
      float a0=1.-exp(-body*.59*clamp((b-a)/137.,.21,1.67));
      sum+=color*a0*transmit;
      transmit*=1.-a0;
    }
    float alpha=1.-transmit;
    return vec4(alpha>0.?sum/alpha:vec3(0.),alpha);
  }
  vec3 lighthouseSky(vec3 direction,vec3 original){
    vec3 lightDir=normalize(vec3(22.,26.,-14.));
    vec3 eye=cameraPosition-vec3(0.,0.,atlasOffset);
    float h=direction.y;
    vec3 blue=mix(vec3(.936,.756,.705),vec3(.276,.464,.868),smoothstep(-.024,.132,h));
    blue=mix(blue,vec3(.100,.219,.574),smoothstep(.068,.46,h));
    float sunward=max(0.,dot(direction,lightDir));
    blue+=vec3(.13,.094,.063)*pow(sunward,7.);
    vec3 sky=mix(original,blue,.82*smoothstep(.030,.182,h));
    vec4 c;
    c=capPuff(eye,direction,vec3(-875.,412.,-109012.),vec3(383.,96.,176.),lightDir,15.73);
    sky=mix(sky,c.rgb,c.a*.64);
    c=capPuff(eye,direction,vec3(484.,353.,-108783.),vec3(413.,117.,262.),lightDir,64.11);
    sky=mix(sky,c.rgb,c.a*.71);
    c=capPuff(eye,direction,vec3(-463.,412.,-108154.),vec3(162.,84.,188.),lightDir,7.21);
    sky=mix(sky,c.rgb,c.a*.87);
    c=capPuff(eye,direction,vec3(-360.,455.,-108069.),vec3(112.,113.,138.),lightDir,32.62);
    sky=mix(sky,c.rgb,c.a*.81);
    c=capPuff(eye,direction,vec3(-333.,383.,-108045.),vec3(188.,66.,133.),lightDir,119.29);
    sky=mix(sky,c.rgb,c.a*.83);
    c=capPuff(eye,direction,vec3(43.,325.,-107637.),vec3(154.,73.,151.),lightDir,39.25);
    sky=mix(sky,c.rgb,c.a*.83);
    return sky;
  }`;
