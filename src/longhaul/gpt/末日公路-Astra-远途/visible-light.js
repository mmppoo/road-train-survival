// Authorable main-pass volumetric light. A limited number of depth-tested
// view-aligned layers sample one *world-space* finite tube. Solid snow banks,
// bike and buildings occlude layers naturally; there is no full-screen
// overlay, second rendering of the scene, or magic exposure adjustment.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const shader=`
uniform vec3 lightA,lightAxis,lightColor,artAnchor;
uniform vec2 lightRadius;
uniform float lightLength,lightDensity,stepLength,stamp,aspect;
varying vec3 wp;
float lightN(vec3 x){
  vec3 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);
  vec3 b=vec3(1.,57.,113.);float n=dot(i,b);
  float r0=mix(fract(sin(n)*43758.54),fract(sin(n+1.)*43758.54),u.x);
  float r1=mix(fract(sin(n+57.)*43758.54),fract(sin(n+58.)*43758.54),u.x);
  float r2=mix(fract(sin(n+113.)*43758.54),fract(sin(n+114.)*43758.54),u.x);
  float r3=mix(fract(sin(n+170.)*43758.54),fract(sin(n+171.)*43758.54),u.x);
  return mix(mix(r0,r1,u.y),mix(r2,r3,u.y),u.z);
}
void main(){
  vec3 q=wp-lightA;
  float t=dot(q,lightAxis)/lightLength;
  if(t<=0.||t>=1.)discard;
  vec3 tilt=normalize(cross(lightAxis,abs(lightAxis.y)<.94?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  vec3 rise=cross(tilt,lightAxis);
  float r=mix(lightRadius.x,lightRadius.y,t);
  float edge=length(vec2(dot(q,tilt),dot(q,rise)/aspect))/max(.034,r);
  if(edge>=1.)discard;
  float physicalProfile=(1.-smoothstep(.34,1.,edge))*smoothstep(.0,.114,t)*(1.-smoothstep(.70,1.,t));
  float gust=lightN((wp+artAnchor)*.27-vec3(.27*stamp,.012*stamp,.08*stamp));
  float granule=lightN((wp+artAnchor)*.67+vec3(-.37*stamp,0.,.095*stamp));
  float medium=(.59+.37*gust+.12*granule)*physicalProfile;
  float theta=dot(normalize(cameraPosition-wp),lightAxis);
  // Mild anisotropy still reads from the real chase view behind the source.
  float scatter=.31+.61*pow(max(theta,.0),3.)+.08*abs(theta);
  float clearing=smoothstep(.33,1.38,length(cameraPosition-wp));
  float a=1.-exp(-min(.13,lightDensity*.093*stepLength*medium*scatter*clearing));
  if(a<.0011)discard;
  gl_FragColor=vec4(lightColor,a);
}`;

export function createVisibleLight(THREE,scene,low=false){
  const max=low?1:2,planes=low?9:17;
  const meshGeo=new THREE.PlaneGeometry(2,2);
  const key=()=>new THREE.Vector3();
  const tmp=new THREE.Object3D(),ctr=key(),axis=key(),forward=key(),a=key(),b=key(),facing=key();
  const bank=[];
  for(let j=0;j<max;j++){
    const mat=new THREE.ShaderMaterial({
      depthTest:true,depthWrite:false,transparent:true,side:THREE.DoubleSide,forceSinglePass:true,
      blending:THREE.AdditiveBlending,toneMapped:false,
      uniforms:{
        lightA:{value:key()},lightAxis:{value:key()},lightColor:{value:key()},artAnchor:{value:key()},
        lightRadius:{value:new THREE.Vector2()},lightLength:{value:1},lightDensity:{value:0},stepLength:{value:1},
        stamp:{value:0},aspect:{value:1}
      },
      vertexShader:`varying vec3 wp;void main(){
        wp=(instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
      fragmentShader:shader
    });
    const m=new THREE.InstancedMesh(meshGeo,mat,planes);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.renderOrder=9;
    m.name='local-authored-light-volume';m.visible=false;scene.add(m);bank.push(m);
  }
  function load(dest,v){
    if(v?.isVector3)return dest.copy(v);
    if(Array.isArray(v)&&v.length===3)return dest.fromArray(v);
    return dest.set(NaN,NaN,NaN);
  }
  const hide=()=>{for(const m of bank)m.visible=false;};
  let count=0,activeCamera,activeOrigin,activeT;
  function begin(camera,origin,time){
    hide();count=0;activeCamera=camera;activeOrigin=origin;activeT=time;
    camera.getWorldDirection(forward);tmp.quaternion.copy(camera.quaternion);
  }
  function emit(path){
    if(!path||count>=max)return false;
    load(a,path.from).sub(activeOrigin);load(b,path.to).sub(activeOrigin);
    axis.copy(b).sub(a);const length=axis.length();
    const radii=path.radius??[.065,1.], rgb=path.color??[.93,.87,.74];
    if(!Array.isArray(rgb)||rgb.length!==3||rgb.some(x=>!Number.isFinite(x)||x<0||x>1.25)||
      !Array.isArray(radii)||radii.length!==2||
      ![a.x,a.y,a.z,b.x,b.y,b.z,radii[0],radii[1],path.density,path.aspect??1].every(Number.isFinite)||
      length<.35||length>280||path.density<.006||Math.min(...radii)<.025||Math.max(...radii)>28)return false;
    const R=Math.max(...radii), aspect=Math.max(.43,Math.min(1.62,path.aspect??1));
    ctr.copy(a).addScaledVector(axis,.5);
    // Project the entire bounded cylinder along the view axis. Slices with
    // center rays physically outside the cone discard in the fragment.
    const radius=R*Math.max(1,aspect);
    const viewHalf=Math.abs(axis.dot(forward))*.5+radius;
    const transverse=Math.sqrt(Math.max(0,length*length*.25-(axis.dot(forward)*.5)**2))+radius;
    const d=ctr.distanceTo(activeCamera.position);
    const far=length<45?115:440;
    const range=1-smooth(far*.62,far,d);
    if(range<.005)return false;
    if(facing.copy(ctr).sub(activeCamera.position).dot(forward)<-viewHalf)return false;
    const M=bank[count++],u=M.material.uniforms;
    u.lightA.value.copy(a);u.lightAxis.value.copy(axis).normalize();
    u.lightLength.value=length;u.lightRadius.value.set(radii[0],radii[1]);u.stamp.value=activeT;u.aspect.value=aspect;
    u.lightDensity.value=Math.min(.55,path.density)*range;u.artAnchor.value.copy(activeOrigin);
    u.lightColor.value.fromArray(rgb);u.stepLength.value=2*viewHalf/planes;
    tmp.scale.set(transverse*1.027,transverse*1.027,1);
    for(let i=0;i<planes;i++){
      // Fixed stratified offsets soften the low preset's near parallel
      // planes without reseeding from frame index, position, or time.
      const pat=.167*Math.sin((i+2)*2.39996322973+count*.396);
      const q=((i+.5+pat)/planes-.5)*(-2.0)*viewHalf;
      tmp.position.copy(ctr).addScaledVector(forward,q);
      tmp.updateMatrix();M.setMatrixAt(i,tmp.matrix);
    }
    M.instanceMatrix.needsUpdate=true;M.visible=true;
    return true;
  }
  return {begin,emit,hide,count:()=>count,bank,dispose(){for(const m of bank){m.removeFromParent();m.dispose();m.material.dispose();}meshGeo.dispose();}};
}
