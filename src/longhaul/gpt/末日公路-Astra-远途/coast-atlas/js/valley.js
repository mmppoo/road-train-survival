import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import {air,noise,clock,origin,sin,cos,random,valley,center,altitude,span} from './world.js';

// A grove shares vertices between its shadowed skirt and sunlit crowns.
// Each branch cluster gets a separate profile and a continuous normal.
const canopy=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,vertexColors:true,uniforms:{origin},
  vertexShader:`
    varying vec3 pigment,wp,n;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      n=normal; pigment=color;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:`${air} ${noise}
    uniform float origin;
    varying vec3 pigment,wp,n;
    void main(){
      float r=distance(wp,cameraPosition);
      if(smoothstep(990.,1340.,r)>stipple())discard;
      vec2 st=vec2(wp.x+.63*(wp.z-origin),wp.y-.41*(wp.z-origin));
      float leaves=noiseAt(st*2.81)+.47*noiseAt(st*8.2);
      float light=smoothstep(-.28,.89,dot(normalize(n),vec3(.72,.68,-.39))+.54*(leaves-.74));
      vec3 c=mix(vec3(.049,.102,.171)+.18*pigment,pigment,light);
      c+=vec3(.195,.151,.071)*smoothstep(.87,1.28,leaves)*light;
      gl_FragColor=vec4(atmosphere(c,r),1.);
    }`
});
export function woodland(start,low){
  const p=[],c=[],ids=[],rand=random(start*2473+268);
  function cluster(x,y,d,w,h,leaf,tilt){
    const N=low?6:8,phase=rand()*6.28;
    const rows=[[-.89,.36,.38],[-.25,1,.53],[.32,.97,.86],[.71,.62,1],[.88,.037,1.05]];
    for(let row=0;row<rows.length;row++){
      const [t,r,s]=rows[row],base=p.length/3;
      for(let j=0;j<N;j++){
        const a=j*6.283185/N;
        const dist=w*r*(.96+.144*sin(a*3+phase)+.172*(rand()-.5));
        p.push(x+dist*cos(a)+tilt*t,y+h*(t+.137*r*sin(5*a+phase)),start-d+dist*sin(a)*.89);
        const tint=s*(.91+rand()*.17);
        c.push(leaf[0]*tint,leaf[1]*tint,leaf[2]*tint);
        if(row){
          const u=base+j,v=base+(j+1)%N;
          ids.push(u-N,u,v,v,v-N,u-N);
        }
      }
    }
  }
  return {
    tree(x,d,w,h){
      const y=valley(x,d),t=rand();
      const leaf=[.19+.155*t,.34+.14*t,.091+.038*t];
      cluster(x,y+h*.34,d,1.11*w,h*.92,leaf,.25);
      const a=rand()*6.28;
      cluster(x+cos(a)*.83*w,y+.53*h,d+sin(a)*w*.8,w*.62,h*.61,leaf,.26);
    },
    mesh(){
      if(!p.length)return null;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
      g.setIndex(ids);g.computeVertexNormals();
      return new THREE.Mesh(g,canopy);
    }
  };
}

// A small flock glides in the updraft on selected ridges. The entry and
// exit are tied to world distance; no wrapping birds cross the camera.
const flight=new THREE.ShaderMaterial({
  uniforms:{elapsed:clock},vertexColors:true,side:THREE.DoubleSide,
  vertexShader:`
    uniform float elapsed;
    attribute vec4 nest;
    varying vec3 tint;
    void main(){
      float phase=nest.w+elapsed*.27;
      vec3 o=nest.xyz+vec3(21.*sin(phase),3.6*sin(phase*1.6),16.*cos(phase));
      float stroke=sin(elapsed*8.+nest.w*4.)*smoothstep(.52,.96,sin(phase*2.));
      vec3 v=position;
      v.y+=abs(v.x)*.39*stroke+v.x*.22*sin(phase);
      v.xz=mat2(sin(phase),cos(phase),-cos(phase),sin(phase))*v.xz;
      vec4 world=modelMatrix*vec4(o,1.);
      float r=distance(world.xyz,cameraPosition);
      world.xyz+=v*(1.-smoothstep(170.,278.,r))*smoothstep(5.,15.,r);
      tint=color;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:'varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}'
});
export function gulls(index){
  const start=span*index,rnd=random(700057+index*26833);
  const p=[],c=[],nest=[],white=[.96,.945,.843],blue=[.185,.242,.378];
  const d=index===0?64:start+104,x=center(d)+21,y=altitude(d)+5;
  for(let j=0;j<6;j++){
    const o=[x+rnd()*15,y+rnd()*5,start-d+rnd()*22,.29*j+index*2.14];
    function tri(a,b,f,dye){
      for(const v of [a,b,f]){p.push(...v);c.push(...dye);nest.push(...o);}
    }
    for(const s of [-1,1]){
      const a=[0,0,-.16],b=[0,0,.16],elbow=[s*.45,.177,-.16],back=[s*.46,.12,.066],tip=[s*.97,.052,.14];
      tri(a,b,elbow,white);tri(b,elbow,back,white);
      tri(elbow,back,[s*.812,.087,.066],white);
      tri([s*.812,.087,.066],back,tip,blue);
      tri([0,.06,-.26],[s*.075,-.08,.02],[0,.028,.356],white);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setAttribute('nest',new THREE.Float32BufferAttribute(nest,4));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,y,start-d),58);
  return new THREE.Mesh(g,flight);
}
