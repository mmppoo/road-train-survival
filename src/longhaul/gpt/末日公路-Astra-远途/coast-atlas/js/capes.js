import * as THREE from '../../../../../../vendor/three/three.module.min.js';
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
// The inner shelf is close enough to read the joints on the shaded cliff.
// Reuse the distant material untouched for the first eight banks.
const breakwater=headland.clone();
breakwater.fragmentShader=headland.fragmentShader.replace("float haze=.337",`
      vec2 face=vec2(wp.x*.52+st.x*.78,wp.y);
      float fracture=grain(face*vec2(.142,.019));
      float bedding=.054*wp.y+.013*face.x+.61*cut+.27*fracture;
      float ledge=smoothstep(.62,.994,fract(bedding));
      float pocket=1.-smoothstep(.061,.213,fract(bedding));
      float eroded=.54*fracture+.46*grain(face*vec2(.032,.083));
      vec3 bluff=mix(vec3(.149,.187,.306),vec3(.531,.489,.422),.37*light+.62*eroded);
      bluff*=.76+.31*fracture+.19*ledge-.19*pocket;
      bluff+=vec3(.069,.063,.041)*smoothstep(.5,.8,eroded);
      base=mix(base,bluff,(1.-smoothstep(.24,.74,abs(n.y)))*.85);
      base=mix(base,vec3(.45,.62,.73),.66*(1.-smoothstep(0.,5.,wp.y)));
      float haze=.337`);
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
// A second, much nearer continental shelf. The long axis curls along
// the coast; the sea has undercut the western lip and left detached stacks.
// Keep the first eight banks empty: even at 1.6 km the island streamer
// (current bank + five ahead) never constructs these additional meshes.
function outerShelf(i){
  const r=random(44813*i+16832), phase=6.28*r();
  const bastion=i===49, chalk=i===118, shelf=bastion||chalk;
  if(!shelf && r()<.25)return null;
  const originX=shelf?(bastion?421:407):483+366*r();
  const center=shelf?(bastion?391:585):261+283*r();
  const width=shelf?114:84+107*r(),length=shelf?191:111+179*r();
  const h=shelf?(bastion?247:309):71+r()**1.25*191;
  // Ascending distance from the sea, including a shoal, shelves, cliff
  // profiles, broken cornice and grass. The face changes course at each spur.
  const rows=[[1.16,-.09],[1.11,.008],[1,.033],[.933,.047],[.91,.08],
    [.846,.119],[.839,.187],[.811,.214],[.79,.349],[.81,.38],
    [.776,.446],[.771,.568],[.737,.581],[.719,.592],[.71,.701],
    [.718,.74],[.656,.756],[.611,.773],[.556,.784],[.463,.842],
    [.372,.869],[.294,.913],[.182,.973],[.11,.989],[0,1]];
  function lobe(x,z,w,d,height,angle,scale){
    const mesh=new THREE.Mesh(grid(scale,rows.length-1,(a,b)=>{
      const [radius,level]=rows[Math.round(b*(rows.length-1))];
      const q=a*6.283185307179586;
      const facet=1+.135*sin(3*q+angle)+.069*sin(6*q+phase)+.048*sin(13*q+angle)+.019*cos(33*q-2*b)+.012*cos(46*q+phase);
      const u=radius*facet*cos(q),v=radius*facet*sin(q);
      const east=x+w*(u+.245*v+.22*sin(v*3.7+angle));
      const chain=z+d*v;
      const scour=.069*roll(east*.64+chain,31,438+i)+.025*roll(chain-east*.74,9,i*79);
      const rim=.837+.14*sin(5.94*v+angle)+.067*cos(7.18*u-4.3*v+phase)+.043*cos(16*v+3*u)+scour;
      const y=height*(level*rim+.012*radius*roll(chain,21,i*552));
      return [east,y,-chain,chain+.51*east,y];
    }),breakwater);
    mesh.layers.enable(1);
    return mesh;
  }
  const head=lobe(originX,center,width,length,h,phase,128);
  for(let j=0;j<(shelf?5:2);j++){
    const side=j%2?1:-1, a=phase+j*1.31, k=.118+r()*.241;
    head.add(lobe(originX-width*(.71+.72*r()),center+side*length*(.58+r()*.51),
        width*k,length*(.084+r()*.172),h*(.24+.576*r()),a,36));
  }
  return head;
}
export function capes(scene){
  const live=new Map();
  return distance=>{
    const j=Math.floor(distance/length);
    for(const [i,mesh] of live){
      if(i>=j-5 && i<=j+5)continue;
      scene.remove(mesh);mesh.traverse(o=>o.geometry.dispose());live.delete(i);
    }
    for(let i=j-5;i<=j+5;i++){
      if(!live.has(i)){
        const mesh=island(i);mesh.layers.enable(1);
        if(i>=8&&i<=131){const group=outerShelf(i);if(group)mesh.add(group);}
        live.set(i,mesh); scene.add(mesh);
      }
      live.get(i).position.z=origin.value-i*length;
    }
  };
}
