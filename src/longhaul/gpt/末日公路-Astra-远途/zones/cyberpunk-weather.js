// Real world-stationary steam grilles and a very thin shower. No reflective
// scene render, fullscreen rain overlay, light collection, or network asset.
import {rainShelf} from './cyberpunk-storm.js';
import {wetRunway} from './cyberpunk-pavement.js';

const glsl=`
float h(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float n(vec2 q){
 vec2 k=floor(q),f=fract(q);f=f*f*(3.-2.*f);
 return mix(mix(h(k),h(k+vec2(1.,0.)),f.x),mix(h(k+vec2(0.,1.)),h(k+1.),f.x),f.y);
}
`;
function card(T,key,rows,stride){
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 g.setIndex([0,1,2,0,2,3]);
 g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(rows),stride));
 g.instanceCount=rows.length/stride;
 return g;
}
const fract=x=>x-Math.floor(x);
const rnd=(k,s)=>fract(Math.sin(k*43.981+s*8.713)*76431.9211);
export function rainCityEnvironment({THREE:T,scene,low,zone}){
 const runway=wetRunway({THREE:T,scene}),shelf=rainShelf({THREE:T,scene,zone,low});
 // Two recycled, finite-range lights, physically snapped to the nearest
 // working storefront's fixture. The walls, awning, clothes and sill
 // pick up reflected light without a tinted patch pasted over the image.
 const practical=[new T.PointLight(0xffbf8c,0,6.9,2),new T.PointLight(0xffc997,0,6.5,2)];
 for(const l of practical){l.name='cyberpunk / local repair lamp';scene.add(l);}
 const probe=new T.Vector3(),eye=new T.Vector3();
 let holders=[],sampleAt=-10,chosen=[];
 function refreshPractical({camera,time,weight}){
   if(!camera||weight<.012){for(const l of practical)l.intensity=0;return;}
   camera.getWorldPosition(eye);
   if(Math.abs(time-sampleAt)>.29||holders.some(q=>!q.parent?.parent)){
     sampleAt=time;chosen=[];
     scene.traverse(o=>{
        if(o.name!=='cyber craft light / working bay')return;
        o.getWorldPosition(probe);const dist=probe.distanceToSquared(eye);
        if(dist<52*52)chosen.push([dist,o]);
     });
     holders=chosen.sort((a,b)=>a[0]-b[0]).slice(0,2).map(x=>x[1]);
   }
   for(let i=0;i<practical.length;i++){
      const l=practical[i],o=holders[i];
      if(!o){l.intensity=0;continue;}
      o.getWorldPosition(probe);l.position.copy(probe);
      if(o.userData.concourse)l.color.setHex(0xffddb2);
      else l.color.setHex(i===0?0xffbf8c:0xffc997);
      l.intensity=weight*(o.userData.concourse?(i===0?27.6:21.8):i===0?10.9:8.7)*(1-Math.min(1,Math.max(0,probe.distanceTo(eye)-36)/15));
   }
 }
 const count=low?246:526,rows=[];
 for(let i=0;i<count;i++)rows.push(rnd(i,71),rnd(i,13),rnd(i,81),rnd(i,3));
 const g=card(T,'drop',rows,4),u={
   absolute:{value:new T.Vector3()},stamp:{value:0},load:{value:0},anchor:{value:zone.t0},zoneSpan:{value:zone.length}
 };
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
    attribute vec4 drop;
    uniform vec3 absolute;uniform float stamp,load,anchor,zoneSpan;
    varying vec2 st;varying float a;
    void main(){
      vec3 eye=cameraPosition+absolute;
      float storm=.61+.36*sin((-eye.z-anchor)*.00117+2.9);
      float drift=.62+.29*storm;
      float x=mod(drop.x*29.-mod(eye.x,29.)+.41*stamp,29.)-14.5;
      float y=mod(drop.y*17.-mod(eye.y,17.)-stamp*(4.90+2.45*drop.w),17.)-7.6;
      float z=mod(drop.z*48.-mod(eye.z,48.)+.114*stamp,48.)-44.1;
      vec3 center=cameraPosition+vec3(x,y,z);
      vec4 p=viewMatrix*vec4(center,1.);
      float d=-p.z,mix0=.42+.58*drop.w;
      float at=-eye.z-z-anchor;
      float shield=smoothstep(0.,8.,abs(x));
      a=load*mix0*smoothstep(1.35,3.9,d)*(1.-smoothstep(21.,42.,d))*
        smoothstep(-3.,19.,at)*(1.-smoothstep(zoneSpan-84.,zoneSpan-2.,at))*mix(.72,1.,shield);
      p.x+=position.x*(.0075+.007*mix0)+position.y*.023*drift;
      p.y+=position.y*(.102+.14*mix0);st=position.xy;
      gl_Position=projectionMatrix*p;
    }`,fragmentShader:`
    varying vec2 st;varying float a;
    void main(){
      float smear=exp(-st.x*st.x*4.6)*(1.-smoothstep(.09,1.,abs(st.y)));
      float dropAlpha=a*smear*.31;
      if(dropAlpha<.006)discard;
      gl_FragColor=vec4(.75,.86,.92,dropAlpha);
    }`});
 const mesh=new T.Mesh(g,m);mesh.name='cyberpunk / directional rain filaments';mesh.frustumCulled=false;mesh.renderOrder=7;scene.add(mesh);
 return {overrideSky:true,roadMaterial:runway?.material,update({time,s,origin,camera,weight=1}){
   shelf.update({time,s,weight});refreshPractical({camera,time,weight});
   u.absolute.value.copy(origin);u.stamp.value=time;runway?.update(time);
   u.load.value=weight*(.68+.25*Math.sin(.000907*s+1.66)+.05*Math.cos(.97*time+.0018*s));
 },dispose(){shelf.dispose();for(const l of practical)l.removeFromParent();mesh.removeFromParent();g.dispose();m.dispose();}};
}
const smokes=new WeakMap();
function steamMaterial(T){
 if(smokes.has(T))return smokes.get(T);
 const fog=T.UniformsUtils.clone(T.UniformsLib.fog);
 const m=new T.ShaderMaterial({
  uniforms:{...fog,clock:{value:0}},fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
    attribute vec4 vent;
    uniform float clock;
    varying vec2 st;varying float life,seed;
    #include <fog_pars_vertex>
    void main(){
      seed=vent.w;
      life=fract(clock*(.157+seed*.019)+seed*9.712);
      vec3 p=vent.xyz+vec3(life*(1.21+.18*sin(clock*.351+seed)),life*(2.83+.77*seed),-.96*life*life);
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
      mvPosition.xy+=position.xy*vec2(.44+.98*life,.33+.81*life);
      st=position.xy;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,fragmentShader:` ${glsl}
    uniform float clock;
    varying vec2 st;varying float life,seed;
    #include <fog_pars_fragment>
    void main(){
      float skew=.11*sin(st.y*7.3+clock*.4+seed*24.8);
      vec2 p=st+vec2(skew,0.);
      float envelope=exp(-dot(p,p)*4.0)*(1.-smoothstep(.36,.94,length(p)));
      float swirl=.65*n(p*2.95+vec2(seed*14.,-clock*.35))+.35*n(p*7.9+vec2(-clock*.191,seed*18.));
      float a=.118*envelope*smoothstep(0.,.16,life)*(1.-smoothstep(.41,.98,life))*(.41+.59*swirl);
      if(a<.006)discard;
      gl_FragColor=vec4(vec3(.60,.72,.75),a);
      #include <fog_fragment>
    }`});
 m.userData.keepAcrossChunks=true;smokes.set(T,m);return m;
}
export function curbSteam({THREE:T,group,low},positions){
 if(!positions.length)return;
 const rows=[];
 for(const [j,p] of positions.entries())for(let i=0;i<(low?5:10);i++)rows.push(p.x,p.y+.15,p.z,rnd(j*13+i,61));
 const g=card(T,'vent',rows,4),m=steamMaterial(T);
 const o=new T.Mesh(g,m);o.name='cyberpunk / steam at drainage grilles';o.renderOrder=6;
 // The positions live in the instance attribute, not at the unit quad.
 const points=positions.map(p=>p.clone());
 g.boundingSphere=new T.Sphere().setFromPoints(points);
 g.boundingSphere.radius+=5.6;
 o.onBeforeRender=(_r,scene)=>{m.uniforms.clock.value=scene.getObjectByName('continuous-zone-skydome')?.material?.uniforms?.stamp?.value??0;};
 group.add(o);
}
