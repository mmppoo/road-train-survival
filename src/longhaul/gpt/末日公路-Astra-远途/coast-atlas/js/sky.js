import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import { noise, horizon, clock, random, sin, cos, origin } from './world.js';
import {headlandWeather,headlandGLSL} from './headland-weather.js';

const mist = new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, uniforms:{ elapsed: clock },
  vertexShader:`
    attribute vec4 puff;
    uniform float elapsed;
    varying vec2 local;
    varying float seed, fog;
    void main(){
      seed = puff.w;
      local = position.xy;
      vec3 center = puff.xyz;
      center.y += sin(seed*37.+elapsed*.82)*abs(position.z)*.062;
      vec4 eye = modelViewMatrix * vec4(center,1.);
      eye.xy += local*abs(position.z)*vec2(1.11,1.);
      fog = smoothstep(315.,1460.,length(eye.xyz));
      gl_Position = projectionMatrix*eye;
    }`,
  fragmentShader:`${noise}
    varying vec2 local; varying float seed, fog; uniform float elapsed;
    void main(){
      vec2 point = local;
      float cotton = grain(point*4.7+vec2(seed*126.,-elapsed*.13));
      float wisps=noiseAt(point*16.+seed*9.-elapsed*.087);
      float radius = length(point)+.51*(cotton-.46)+.084*(wisps-.5);
      float opacity = 1.-smoothstep(.51,.986,radius);
      if(opacity<.01) discard;
      float dome=sqrt(max(0.,1.-radius*radius));
      float lit = .414+dot(point,vec2(.255,.51))+.31*dome+.56*(cotton-.5)+seed*.08;
      vec3 tint = mix(vec3(.36,.405,.735),vec3(.89,.845,.96),smoothstep(.08,.55,lit));
      tint = mix(tint,vec3(1.,.977,.887),smoothstep(.51,.8,lit));
      gl_FragColor = vec4(mix(tint,vec3(.72,.81,1.),fog*.86),opacity*.67*(1.-smoothstep(.90,1.,fog)));
    }`,
});

export function clouds(group,east,height,depth,size,rng,spray) {
  const shape = new THREE.BufferGeometry(), points = [], puffs = [], indices = [];
  for (let index=0; index<(spray ? 13 : 21);index++) {
    const side = rng()-.5, radius = size*(.19+rng()*.51);
    const center = [east+side*size*2.38,height+(rng()*.67-Math.abs(side)*.73)*size,depth+(rng()-.5)*size*1.72,rng()];
    points.push(-1,-1,radius,1,-1,radius,1,1,radius,-1,1,radius);
    for(let corner=0;corner<4;corner++) puffs.push(...center);
    const start = index*4;
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  shape.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  shape.setAttribute('puff',new THREE.Float32BufferAttribute(puffs,4));
  shape.setIndex(indices);
  shape.boundingSphere = new THREE.Sphere(new THREE.Vector3(east,height,depth),size*2.6);
  group.add(new THREE.Mesh(shape,mist));
}

export function sky(scene, variant=true) {
  const headlandBlend={value:0},atlasOffset={value:0};
  const material = new THREE.ShaderMaterial({
    side:THREE.DoubleSide, depthWrite:false,depthTest:false,
    uniforms:{headlandBlend,atlasOffset},
    vertexShader:`varying vec3 ray;
      void main(){
        vec2 f=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        ray=vec3(position.xy/f,-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,.999,1.);
      }`,
    fragmentShader:`${noise} ${horizon} ${headlandGLSL}
      varying vec3 ray;
      void main(){
        vec3 direction = normalize(ray);
        vec3 color=skyColor(direction);
        if(headlandBlend>.002) color=mix(color,lighthouseSky(direction,color),headlandBlend);
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  sky.renderOrder = -20;
  sky.frustumCulled = false;
  sky.layers.enable(1);
  scene.add(sky);
  const bank = new THREE.Group(), rng = random(881);
  for (let index=0;index<16;index++) {
    const angle = index*.39;
    clouds(bank,1170*sin(angle),85+rng()*233,1170*cos(angle),55+rng()*145,rng,false);
  }
  bank.traverse(object=>object.layers.enable(1));
  scene.add(bank);
  return (camera,distance=0) => {
    headlandBlend.value=variant?headlandWeather(distance):0;
    atlasOffset.value=origin.value;
    sky.position.copy(camera.position);
    bank.position.copy(camera.position);
  };
}
