import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import { clock } from './world.js';

export function lens(renderer,scene,camera) {
  const film = new THREE.WebGLRenderTarget(1,1);
  film.depthTexture = new THREE.DepthTexture(1,1);
  const rider = new THREE.WebGLRenderTarget(1,1);
  const matte = new THREE.MeshBasicMaterial({color:0xffffff});
  const screen = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms = {
    frame:{value:film.texture}, depthMap:{value:film.depthTexture}, mask:{value:rider.texture},
    elapsed:clock, motion:{value:1}, focus:{value:new THREE.Vector2()},
  };
  const shader = new THREE.ShaderMaterial({
    uniforms,
    vertexShader:'varying vec2 pixel; void main(){pixel=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D frame, depthMap, mask; uniform float elapsed, motion; uniform vec2 focus;
      varying vec2 pixel;
      void main(){
        vec2 axis = pixel-.5;
        float radius = dot(axis,axis);
        vec2 sampleAt = .5 + axis*(.929+.139*radius);
        float inverseDepth = (1.-texture2D(depthMap,sampleAt).r)/.15;
        float hold = texture2D(mask,sampleAt).r;
        vec2 velocity = (sampleAt-focus)*min(.019,inverseDepth*.081)*motion*(1.-hold);
        vec3 original=texture2D(frame,sampleAt).rgb;
        vec3 color=original;
        if(dot(velocity,velocity)>.000001){
          float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          for(int index=0;index<10;index++){
            float offset = (float(index)+jitter)/10.-.5;
            vec2 tap=sampleAt+offset*velocity;
            color += mix(texture2D(frame,tap).rgb,original,texture2D(mask,tap).r);
          }
          color /= 11.;
        }
        // Resolve high contrast stair steps along the edge, preserving thin
        // blades and small roof highlights away from silhouettes.
        vec2 tapSize=1./vec2(textureSize(frame,0));
        vec3 nw=texture2D(frame,sampleAt+vec2(-.78,.78)*tapSize).rgb;
        vec3 se=texture2D(frame,sampleAt+vec2(.78,-.78)*tapSize).rgb;
        vec3 ne=texture2D(frame,sampleAt+.78*tapSize).rgb;
        vec3 sw=texture2D(frame,sampleAt-.78*tapSize).rgb;
        vec3 fringe=.25*(nw+ne+se+sw);
        const vec3 weights=vec3(.264,.641,.095);
        vec2 grad=vec2(dot(nw+ne-sw-se,weights),dot(nw+sw-ne-se,weights));
        float contrast=length(grad);
        if(contrast>.142){
          vec2 along=1.26*grad*tapSize/contrast;
          vec3 pair=(texture2D(frame,sampleAt+along).rgb+texture2D(frame,sampleAt-along).rgb)*.5;
          color=mix(color,pair,.48*smoothstep(.142,.64,contrast));
        }
        color=mix(color,fringe,.136+.148*smoothstep(.121,.363,abs(dot(fringe-original,weights))));
        // Low scattering around sunlit spray, glints and the horizon.
        vec2 offset=tapSize*max(2.4,.0056/tapSize.y);
        vec3 scatter=.25*(texture2D(frame,sampleAt+offset).rgb+texture2D(frame,sampleAt-offset).rgb+
          texture2D(frame,sampleAt+offset*vec2(1.,-1.)).rgb+texture2D(frame,sampleAt+offset*vec2(-1.,1.)).rgb);
        float halo=smoothstep(.624,.967,dot(scatter,weights));
        color+=vec3(.122,.088,.056)*halo*(1.-color*.61);
        // Short symmetric depth taps shade concave contacts without painting a
        // dark outline across the silhouette against the distant sky.
        if(inverseDepth>.005){
          float cavity=0.;
          for(int i=0;i<3;i++){
            float a=float(i)*1.0472;
            vec2 q=tapSize*vec2(cos(a),sin(a))*2.42;
            vec2 sides=(1.-vec2(texture2D(depthMap,sampleAt+q).r,texture2D(depthMap,sampleAt-q).r))/.15;
            vec2 gap=sides/max(inverseDepth,.0001)-1.;
            float strength=smoothstep(.006,.053,gap.x+gap.y)*(1.-smoothstep(.08,.37,max(abs(gap.x),abs(gap.y))));
            cavity+=strength;
          }
          color*=1.-cavity*vec3(.078,.073,.051);
        }
        float luma=dot(color,vec3(.2126,.7152,.0722));
        color=mix(vec3(luma),color,.95);
        color*=mix(vec3(.925,.983,1.059),vec3(1.052,1.008,.928),smoothstep(.15,.8,luma));
        color=(color-.46)*1.063+.46;
        vec3 high=max(vec3(0.),color-.812);
        color=color-high+high/(1.+1.62*high);
        color+=vec3(.012,.008,.049)*(1.-smoothstep(.07,.47,luma));
        color*=1.-.18*smoothstep(.17,.56,radius);
        color+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+fract(elapsed)*.01))-.5)*.008;
        gl_FragColor=vec4(color,1.);
      }`,
  });
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),shader));
  const projection = new THREE.Vector3();
  return {
    resize(width,height) {
      film.setSize(width,height);
      rider.setSize(width>>1,height>>1);
    },
    draw(direction,speed) {
      renderer.setRenderTarget(film);
      renderer.render(scene,camera);
      camera.layers.set(2);
      scene.overrideMaterial = matte;
      renderer.setRenderTarget(rider);
      renderer.render(scene,camera);
      scene.overrideMaterial = null;
      camera.layers.set(0);
      projection.copy(direction).multiplyScalar(100).add(camera.position).project(camera);
      uniforms.focus.value.set(projection.x*.5+.5,projection.y*.5+.5);
      uniforms.motion.value = speed/21;
      renderer.setRenderTarget(null);
      renderer.render(screen,flat);
    },
  };
}
