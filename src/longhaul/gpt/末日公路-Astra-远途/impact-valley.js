// World-space wisps below the horizon, separated from the sky. Opaque
// rocks, grass and buildings occlude them. They never pass across the rider.
import {smooth,mix} from './world-route.js';
export function makeImpactValley(T,scene,world,low){
 const count=low?9:18,g=new T.BufferGeometry(),vertices=[],idx=[],v=new Float32Array(count*16);
 for(let j=0;j<count;j++){let k=j*4;vertices.push(-1,-1,0,1,-1,0,1,1,0,-1,1,0);idx.push(k,k+1,k+2,k,k+2,k+3);}
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);
 const data=new T.BufferAttribute(v,4);data.setUsage(T.DynamicDrawUsage);g.setAttribute('bank',data);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,toneMapped:false,
 uniforms:{flow:{value:0},presence:{value:0},salt:{value:0}},
 vertexShader:`attribute vec4 bank;uniform float flow;varying vec2 ab;varying float z,phase;
 void main(){phase=bank.w*.176;ab=position.xy;vec4 eye=viewMatrix*vec4(bank.xyz,1.);eye.xy+=position.xy*bank.w*vec2(1.36,.64);
 z=length(eye.xyz);gl_Position=projectionMatrix*eye;}`,
 fragmentShader:`varying vec2 ab;varying float z,phase;uniform float flow,presence;
 float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+31.32);return fract((a.x+a.y)*a.z);}
 float v(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);}
 void main(){vec2 x=ab;float billow=.59*v(4.2*x+phase)+.28*v(9.2*x-phase*.55)+.13*v(18.1*x+phase*.71);
 float d=length(x)+.44*(billow-.53);float m=(1.-smoothstep(.40,.99,d))*smoothstep(45.,110.,z)*(1.-smoothstep(900.,1430.,z));
 if(m<.009)discard;
 float l=smoothstep(-.59,.38,x.y+.62*(billow-.43)+.18*x.x);
 vec3 c=mix(vec3(.59,.712,.869),vec3(.99,.975,.907),l);
 gl_FragColor=vec4(c,presence*m*.34);}`});
 const mesh=new T.Mesh(g,m);mesh.name='world-fixed valley condensation';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=62;scene.add(mesh);
 return {update({zone,s,origin,time,input}){
  const local=s-zone.t0,active=zone.id==='upland'?smooth(5100,6590,local)*(1.-smooth(106900,107950,local)):0;
  const gain=input*.91*active;
  mesh.visible=gain>.02;if(!mesh.visible)return;
  m.uniforms.presence.value=gain;m.uniforms.flow.value=time;
  const step=308,c=Math.floor(s/step);let written=0;
  for(let i=0;i<count;i++){
   const n=i%6,section=c+2-Math.floor(i/6),p=section*step+42*Math.sin(section*1.437+n*2.21)+n*25;
   const at=world.pose(p),x=(n<3?-1:1)*(162+n%3*38+19*Math.sin(section*.87+n));
   const y=world.groundHeight(p,x,at)+10+15*Math.sin(section*1.93+n*.73);
   const r=28+(n%3)*11+12*(.5+.5*Math.cos(section*1.718+n));
   const slow=7.6*Math.cos(time*.024+section*.91);
   for(let k=0;k<4;k++){v[written++]=at.x+x-origin.x+slow;v[written++]=y-origin.y;v[written++]=-p-origin.z;v[written++]=r;}
  }
  data.needsUpdate=true;
 },hide(){mesh.visible=false;}};
}
