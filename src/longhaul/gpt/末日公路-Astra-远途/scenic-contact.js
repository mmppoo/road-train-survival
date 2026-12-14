// Metric contact & aerial separation from the same geometry buffer used to
// draw the view. Only the high profile resolves AO; no fake focus blur.
const vertex=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragment=`
uniform sampler2D painting,worldDepth;
uniform mat4 invProjection,invView;
uniform vec2 pixel,sensor;
uniform vec3 distanceColor,nearTint,middleTint,farTint;
uniform float gain,air,nearPlane,farPlane,depthStudy,depthPalette;
varying vec2 uv0;
vec3 worldView(vec2 uv,float d){
 vec4 p=invProjection*vec4(2.*uv-1.,2.*d-1.,1.);return p.xyz/p.w;
}
float viewDist(float d){return nearPlane*farPlane/(farPlane-(farPlane-nearPlane)*d);}
float atDepth(vec2 u){return texture2D(worldDepth,clamp(u,2.*pixel,1.-2.*pixel)).r;}
void main(){
 vec3 color=texture2D(painting,uv0).rgb;
 float d=atDepth(uv0), dist=viewDist(d);
 if(depthStudy>.5){
  float linearDepth=log2(1.+min(3500.,dist))/log2(3501.);
  gl_FragColor=d>=.999998?vec4(1.,0.,1.,1.):vec4(linearDepth,linearDepth,linearDepth,1.);return;
 }
 if(d<.999998&&dist<175.&&dist>.18&&gain>.001){
  vec3 loc=worldView(uv0,d);
  vec2 ex=vec2(pixel.x,0.),ey=vec2(0.,pixel.y);
  vec3 L=loc-worldView(uv0-ex,atDepth(uv0-ex)),R=worldView(uv0+ex,atDepth(uv0+ex))-loc;
  vec3 D=loc-worldView(uv0-ey,atDepth(uv0-ey)),U=worldView(uv0+ey,atDepth(uv0+ey))-loc;
  vec3 T=abs(L.z)<abs(R.z)?L:R,B=abs(D.z)<abs(U.z)?D:U;
  vec3 C=cross(T,B),N=dot(C,C)>.000000001?normalize(C):vec3(0.,0.,1.);
  N*=N.z<0.?-1.:1.;
  float scalar=mix(.83,2.8,smoothstep(14.,93.,dist));
  // Two fixed rings avoid crawling noise, while deprojected positions
  // restrict occlusion to solid geometry within metres of the receiver.
  vec2 spread=min(vec2(.075),max(3.*pixel,sensor*.5*scalar/dist));
  float occ=0.,ws=0.;
  for(int i=0;i<12;i++){
   float a=float(i)*2.3999632+.39;
   vec2 q=uv0+vec2(cos(a),sin(a))*spread*(.36+.058*float(i));
   if(any(greaterThan(q,1.-pixel))||any(lessThan(q,pixel)))continue;
   float z=atDepth(q);
   if(z>=.999998)continue;
   vec3 o=worldView(q,z)-loc;float len=length(o);
   if(len<.042||len>scalar*1.39)continue;
   float w=1.-smoothstep(.13,scalar*1.37,len);
   float n=dot(N,o)/len;
   float edge=smoothstep(.11,.65,n)*smoothstep(.025,.21,dot(N,o));
   occ+=edge*w;ws+=1.;
  }
  float shade=clamp(occ/8.3,0.,.48)*gain*(1.-smoothstep(51.,171.,dist));
  color*=1.-shade;
 }
 // The separation is a property of depth, not a color overlay. It leaves
 // stars/sky alone and does not monochrome a scene's natural distinct palette.
 if(d<.999998&&depthPalette>.001){
   float here=(1.-smoothstep(8.,53.,dist))*depthPalette;
   float middle=smoothstep(18.,78.,dist)*(1.-smoothstep(145.,352.,dist))*depthPalette;
   float far=smoothstep(78.,410.,dist)*depthPalette;
   float luma=dot(color,vec3(.214,.709,.077));
   vec3 detailed=mix(vec3(luma),color,1.+.115*here);
   detailed*=mix(vec3(1.),nearTint,here*.76)*mix(vec3(1.),middleTint,middle*.58);
   vec3 lost=mix(vec3(luma),detailed,1.-.29*far)*mix(vec3(1.),farTint,far*.84);
   color=mix(detailed,lost,smoothstep(29.,295.,dist));
 }
 if(d<.999998&&air>0.){
  float path=max(0.,dist-27.),fold=1.-exp(-path*.00195);
  float separation=fold*air*smoothstep(28.,114.,dist);
  color=mix(color,distanceColor,separation);
 }
 gl_FragColor=vec4(color,1.);
}`;
const recipe={
 coast:[0,0], night:[.74,.11],snow:[.88,.07],rain:[.80,.064],
 wasteland:[.88,.19],city:[.91,.13],mines:[.95,.14],volcanic:[.81,.11],
 salt:[.63,.20],wetland:[.83,.15],forest:[.92,.145],upland:[.85,.23],
 cyberpunk:[.82,.10],alien:[.88,.142],otherworld:[.85,.185]
};
const band={
 coast:[[1,1,1],[1,1,1],[1,1,1],0],
 night:[[1.11,1.01,.884],[.959,1.026,1.051],[.91,1.036,1.119],.53],
 snow:[[1.062,1.018,.943],[.973,1.018,1.053],[.901,1.008,1.131],.56],
 rain:[[1.079,1.019,.923],[.959,1.030,1.059],[.921,1.035,1.124],.56],
 wasteland:[[1.103,1.026,.89],[1.044,1.002,.95],[.956,1.019,1.129],.69],
 city:[[1.102,1.044,.92],[1.047,1.007,.958],[.907,.99,1.143],.72],
 mines:[[1.086,1.013,.91],[1.071,1.019,.962],[.925,1.028,1.12],.66],
 volcanic:[[1.147,1.005,.896],[1.018,.986,.961],[.952,1.038,1.139],.67],
 salt:[[1.05,1.016,.942],[.969,1.021,1.061],[.885,1.041,1.117],.61],
 wetland:[[1.119,1.041,.879],[.966,1.041,1.012],[.918,1.026,1.115],.74],
 forest:[[1.105,1.062,.886],[.97,1.028,1.035],[.882,1.013,1.149],.76],
 upland:[[1.110,1.047,.89],[.979,1.028,1.049],[.902,1.023,1.139],.78],
 cyberpunk:[[1.093,1.009,.901],[.977,1.024,1.041],[.908,1.012,1.104],.65],
 alien:[[1.077,1.013,.949],[1.008,1.009,1.046],[.94,1.024,1.122],.62],
 otherworld:[[1.105,1.049,.882],[.978,1.037,1.021],[.908,1.012,1.141],.73]
};
export function createScenicContact(T,renderer,low,depthStudy=false){
 if(low||!renderer.capabilities.isWebGL2)return null;
 const size=new T.Vector2();
 // This packaged Three revision selects the display transfer for render
 // targets tagged as display-output. Internal RGBA8 stores those already
 // encoded values unchanged, so handcrafted shaders and standard PBR keep
 // the same brightness they had when drawn straight to the canvas.
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
 depth.minFilter=depth.magFilter=T.NearestFilter;
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:depth,depthBuffer:true,stencilBuffer:false,
  colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8',samples:2});
 target.isXRRenderTarget=true;
 target.resolveDepthBuffer=true;
 const u={painting:{value:target.texture},worldDepth:{value:depth},invProjection:{value:new T.Matrix4()},invView:{value:new T.Matrix4()},pixel:{value:new T.Vector2(1,1)},sensor:{value:new T.Vector2()},distanceColor:{value:new T.Color()},nearTint:{value:new T.Vector3()},middleTint:{value:new T.Vector3()},farTint:{value:new T.Vector3()},depthPalette:{value:0},gain:{value:0},air:{value:0},depthStudy:{value:+depthStudy},nearPlane:{value:.12},farPlane:{value:3600}};
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:vertex,
  fragmentShader:fragment,depthTest:false,depthWrite:false,toneMapped:false}));
 quad.frustumCulled=false;
 const viewport=new T.Scene(),eye=new T.Camera();
 viewport.add(quad);
 let w=0,h=0,traces=null;
 function fit(){
  renderer.getDrawingBufferSize(size);
  if(w!==size.x||h!==size.y){w=size.x;h=size.y;target.setSize(w,h);u.pixel.value.set(1/w,1/h);}
 }
 return {draw(scene,camera,foreground,left,right,blend){
  const a=recipe[left.id]??recipe.upland,b=recipe[right.id]??recipe.upland;
  const gain=(a[0]+(b[0]-a[0])*blend)*foreground.fade,air=(a[1]+(b[1]-a[1])*blend)*foreground.fade;
  if(!depthStudy&&Math.max(gain,air)<.018){renderer.setRenderTarget(null);renderer.render(scene,camera);return null;}
  fit();
  u.distanceColor.value.copy(foreground.haze);
  u.gain.value=gain;u.air.value=air;
  const l=band[left.id]??band.upland, r=band[right.id]??band.upland;
  for(const [i,p] of [u.nearTint,u.middleTint,u.farTint].entries())
    p.value.set(...l[i].map((x,j)=>x+(r[i][j]-x)*blend));
  u.depthPalette.value=(l[3]+(r[3]-l[3])*blend)*foreground.fade;

  u.invProjection.value.copy(camera.projectionMatrixInverse);
  u.invView.value.copy(camera.matrixWorld);
  u.sensor.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
  u.nearPlane.value=camera.near;u.farPlane.value=camera.far;
  renderer.setRenderTarget(target);renderer.render(scene,camera);
  traces={...renderer.info.render};
  renderer.setRenderTarget(null);renderer.render(viewport,eye);
  return traces;
 }};
}
