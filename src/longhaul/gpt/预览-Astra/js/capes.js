import * as THREE from '../../../../../vendor/three/three.module.min.js';
import {origin,grid,random,sin,cos,roll,noise,horizon} from './world.js';

// Long basalt islands offshore. Each is a closed profile with a sheer
// wave-cut foot, terraces, a grassy shoulder and a winding ridge line.
const headland=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  vertexShader:`varying vec3 wp,n; varying vec2 st;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      st=uv;n=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:`${noise} ${horizon}
    varying vec3 wp,n; varying vec2 st;
    void main(){
      vec3 delta=wp-cameraPosition;
      float r=length(delta);
      if(r>3600.) discard;
      float cut=grain(st*vec2(.083,.015));
      float ridge=noiseAt(st*vec2(.047,.31));
      float light=smoothstep(-.4,.88,dot(normalize(n),vec3(.71,.53,-.48))+.44*(cut-.44));
      vec3 base=mix(vec3(.09,.135,.344),vec3(.504,.484,.509),light*(.36+.79*cut));
      vec3 green=mix(vec3(.094,.203,.208),vec3(.553,.604,.217),light);
      base=mix(base,green,smoothstep(.44,.8,abs(n.y)+.31*ridge));
      base+=vec3(.19,.223,.268)*(1.-smoothstep(.0,8.,wp.y));
      float haze=.337+.663*smoothstep(620.,3450.,r);
      haze=mix(haze,1.,.36*(1.-smoothstep(0.,64.,wp.y)));
      base+=vec3(.22,.16,.088)*smoothstep(.48,.74,cut)*light;
      gl_FragColor=vec4(mix(base,delta.y<0.?oceanHaze(delta/r):skyColor(delta/r),haze),1.);
    }`
});
const length=810;
function island(i){
  const rnd=random(18313*i+9923);
  const x=i===1?603:i===2?439:1200+rnd()*1031;
  const along=i===1?564:rnd()*243+351;
  const w=81+rnd()*131,h=(i===2?.57:1)*(56+rnd()*86),b=162+rnd()*169;
  const twist=rnd()*4.5;
  const rings=[[1,-.12],[1,.045],[.96,.092],[.92,.105],[.86,.473],[.71,.58],[.69,.68],[.59,.73],[.48,.8],[.36,.87],[.23,.94],[.094,.99],[0,1]];
  const geo=grid(128,rings.length-1,(u,v)=>{
    const [t,level]=rings[Math.round(v*(rings.length-1))];
    const a=u*6.283185307;
    const r=t*(1+.174*sin(5*a+twist)+.073*cos(12*a)+.057*sin(39*a+v*2.)+.044*cos(17*a-v*5.));
    const d=r*cos(a), offset=r*sin(a);
    const east=x+w*(offset+.42*d+.166*sin(d*5+twist));
    const chain=along+b*d;
    const erosion=roll(chain+east*.38,24,i+452)+.4*roll(chain,8,i*823);
    const peak=.88+.25*cos(7*d+twist)+.14*sin(d*14.+offset*4.)+.097*erosion;
    return [east,h*level*peak,-chain,chain+east*.39,h*level*peak];
  });
  return new THREE.Mesh(geo,headland);
}
export function capes(scene){
  const live=new Map();
  return distance=>{
    const j=Math.floor(distance/length);
    for(const [i,mesh] of live){
      if(i>=j-5 && i<=j+5)continue;
      scene.remove(mesh);mesh.geometry.dispose();live.delete(i);
    }
    for(let i=j-5;i<=j+5;i++){
      if(!live.has(i)){
        const mesh=island(i);mesh.layers.enable(1);
        live.set(i,mesh); scene.add(mesh);
      }
      live.get(i).position.z=origin.value-i*length;
    }
  };
}
