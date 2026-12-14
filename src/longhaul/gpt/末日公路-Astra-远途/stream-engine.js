import {makeImpactValley} from './impact-valley.js';
import {makeImpactDaylight} from './impact-daylight.js';
import {createScenicContact} from './scenic-contact.js';
import {sceneryCamera,coastSpill} from './scenic-camera.js';
import {buildFieldMaterials} from './zones/highland-field-material.js';
import {highlandWeight} from './highland-field-fit.js';
import {THREE,worldLook,chunkBuilder,tearDown} from './world-geometry.js';
import {makeReliefDepth} from './scene-shadow.js';
import {createSliceAtmosphere} from './atmosphere-slice.js';
import {createVisibleLight} from './visible-light.js';
import {CHUNK,TRANSITION,clamp,mix,smooth} from './world-route.js';
import {motorcycle} from '../预览-Astra/js/motorcycle.js';
import {clock} from '../预览-Astra/js/world.js';

const snap=CHUNK*4;
const CHUNK_BEFORE=2,CHUNK_AHEAD=8,STAGING_LOOKAHEAD=2;
const scenicVistas={upland:.94,city:.83,forest:.49,wetland:.62,salt:.63,snow:.48,wasteland:.46,mines:.41,volcanic:.42,otherworld:.71};
const impactVista=id=>scenicVistas[id]??0;
function diagnostics(renderer,active,origin,pos,look,envError,ndc,main=null){
  const p=v=>({x:v.x,y:v.y,z:v.z});
  return {chunkKeys:[...active.keys()].sort(),chunks:active.size,origin:p(origin),
    worldPosition:p(pos),cameraWorldPosition:p(look),envError,anchorNdcY:ndc,
    geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0,
    drawCalls:(main??renderer.info.render).calls,triangles:(main??renderer.info.render).triangles};
}
function tyreShadow(){
  const plane=new THREE.PlaneGeometry(1,1,7,13);
  plane.attributes.position.setUsage(THREE.DynamicDrawUsage);
  return new THREE.Mesh(plane,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,
    uniforms:{rear:{value:new THREE.Vector2()},front:{value:new THREE.Vector2()},sunProjection:{value:new THREE.Vector2()},
      opacity:{value:.48}},
    vertexShader:'varying vec2 wp;void main(){wp=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 wp;uniform vec2 rear,front,sunProjection;uniform float opacity;
      void main(){
        vec2 a=wp-rear,b=wp-front;
        float tyres=.57*max(exp(-79.*dot(a,a)),exp(-82.*dot(b,b)));
        vec2 m=mix(rear,front,.49),axis=normalize(front-rear);
        float body=0.;
        for(int i=0;i<4;i++){
          float j=float(i)/3.;
          vec2 v=wp-m-sunProjection*(.11+.91*j);
          body=max(body,(1.-j*.40)*exp(-7.8*dot(v,v)-1.63*abs(dot(v,axis))));
        }
        float shade=clamp(tyres+body*.61,0.,1.);
        if(shade<.007)discard;
        gl_FragColor=vec4(.023,.029,.048,shade*opacity);
      }`
  }));
}
function gradeSample(world,d){
  return(world.pose(d-7).y+4*world.pose(d-3.5).y+6*world.pose(d).y+4*world.pose(d+3.5).y+world.pose(d+7).y)/16;
}
// An ice edge or a puddle field fades on the *ground* in physical metres,
// not over time or screen pixels. Keep the district's reflective material
// live, underneath the same camera, while patchy transparent edges expose
// the shared driveable substrate rather than cutting across it like a ruler.
const MATERIAL_JOIN=176;
function makeJoiningRoad(source,zone,count){
  if(!source?.isShaderMaterial||source.isRawShaderMaterial)return null;
  const enter=zone.index>0,exit=zone.index+1<count;
  if(!enter&&!exit)return null;
  const main=/void\s+main\s*\(\s*\)/;
  if(!main.test(source.vertexShader)||!main.test(source.fragmentShader))return null;
  const material=new THREE.ShaderMaterial({
    defines:{...source.defines}, fog:source.fog, vertexColors:source.vertexColors,
    lights:source.lights, clipping:source.clipping, extensions:{...source.extensions},
    glslVersion:source.glslVersion, side:source.side, toneMapped:source.toneMapped,
    depthTest:source.depthTest, depthFunc:source.depthFunc, premultipliedAlpha:source.premultipliedAlpha,
    uniforms:{...source.uniforms,joinSpan:{value:zone.length},joinEdges:{value:new THREE.Vector2(+enter,+exit)}}
  });
  let attr='';
  if(!/attribute\s+float\s+routeS\b/.test(source.vertexShader))attr+='attribute float routeS;\n';
  if(!/attribute\s+vec2\s+routeXY\b/.test(source.vertexShader))attr+='attribute vec2 routeXY;\n';
  material.vertexShader=attr+'varying vec2 vergeJoin;\n'+source.vertexShader.replace(main,'void joinRoadVertex()')+
     '\nvoid main(){vergeJoin=vec2(routeXY.x,routeS);joinRoadVertex();}';
  material.fragmentShader='varying vec2 vergeJoin;\n'+source.fragmentShader.replace(main,'void joinRoadFragment()')+`
    uniform float joinSpan;
    uniform vec2 joinEdges;
    float joinSeed(vec2 f){
      vec3 q=fract(vec3(f.x,f.y,f.x)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    float joinNoise(vec2 p){
      vec2 i=floor(p),r=fract(p);r=r*r*(3.-2.*r);
      return mix(mix(joinSeed(i),joinSeed(i+vec2(1.,0.)),r.x),mix(joinSeed(i+vec2(0.,1.)),joinSeed(i+1.),r.x),r.y);
    }
    void main(){
      joinRoadFragment();
      float station=vergeJoin.y,x=vergeJoin.x;
      float distanceToFade=mix(390.,station,joinEdges.x);
      distanceToFade=min(distanceToFade,mix(390.,joinSpan-station,joinEdges.y));
      float seep=joinNoise(vec2(x*.31,distanceToFade*.039));
      float grains=joinNoise(vec2(x*1.8,distanceToFade*.127));
      float dry=joinNoise(vec2(x*.76,distanceToFade*.077)+1.8*seep);
      // A little moisture arrives in the wheel grooves ahead of the field;
      // broken islands retreat at the edges or merge around low hollows.
      float groove=1.-smoothstep(.26,1.31,abs(abs(x)-1.91));
      float head=9.+(1.-groove)*13.8+(seep-.5)*14.2;
      float along=smoothstep(head,132.+(dry-.5)*19.,distanceToFade);
      float breakout=smoothstep(.27,.81,seep*.56+grains*.21+dry*.34+.34*groove);
      float mixed=along+(breakout-.46)*along*(1.-along)*1.18;
      float film=mix(0.,clamp(mixed,0.,1.),smoothstep(.0,11.,distanceToFade));
      gl_FragColor.a*=film;
    }`;
  material.transparent=true;material.depthWrite=false;material.forceSinglePass=true;
  material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
  material.userData.keepAcrossChunks=true;
  return material;
}
export function makeStream(host,world,low,observe=false,prewarm=true,gpuPrewarm=false,artSky=true,lightPaths=true,photos=null,atlasEnabled=true,scenicGrade=true,contactGrade=true,impactGrade=true,tactileKit=null,orbitalPod=null,embed=null){
  // 游戏接入：embed={sizeHost,fullRes}。按游戏窗口的大小出图，按设备原生像素出图，不降清晰度。
  const renderer=new THREE.WebGLRenderer({powerPreference:'high-performance',antialias:embed?.fullRes?true:!low,alpha:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  renderer.domElement.setAttribute('aria-label','末日公路远途驾驶画面');
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),look=worldLook(photos,atlasEnabled),field=photos?buildFieldMaterials(THREE,look,photos):null;
  if(field){for(const m of [field.terrain,field.road,field.fadeTerrain,field.fadeRoad])look.set.add(m);}
  look.impactEnabled=impactGrade;
  const daylight=impactGrade?makeImpactDaylight(THREE,look,low,photos):null;
  const mist=impactGrade?makeImpactValley(THREE,scene,world,low):null;
  const build=chunkBuilder(world,look,low,field,tactileKit,orbitalPod);
  const contact=contactGrade?createScenicContact(THREE,renderer,low,contactGrade==='metric'):null;
  const relief=makeReliefDepth(THREE,renderer,look,low);
  const shadow=tyreShadow();shadow.frustumCulled=false;shadow.name='riderShadow';
  const bike=motorcycle(scene);
  const tint={value:new THREE.Vector3(1,1,1)},used=new Set();
  bike.body.traverse(o=>{
    const m=o.material;
    if(!m?.isShaderMaterial||used.has(m))return;
    used.add(m);
    m.uniforms.rideTint=tint;
    m.fragmentShader='uniform vec3 rideTint;\n'+m.fragmentShader.replace(/gl_FragColor\s*=\s*vec4\((base|shade),/g,(_,$1)=>
      'gl_FragColor=vec4('+$1+'*rideTint,');
  });
  scene.add(shadow);look.sceneLook(scene);
  const atmosphere=artSky?createSliceAtmosphere(THREE,look,scene):null;
  const volumes=artSky&&lightPaths?createVisibleLight(THREE,scene,low):null;
  const headLamp={from:new THREE.Vector3(),to:new THREE.Vector3(),axis:new THREE.Vector3(),radius:[.075,.96],
    aspect:.63,color:[.91,.928,.854],density:0};
  const headLocal=new THREE.Vector3(0,.93,-.737);
  const pathVec=new THREE.Vector3(),pathBase=new THREE.Vector3(),pathTop=new THREE.Vector3();
  const camera=new THREE.PerspectiveCamera(58,1,.12,3600);
  const origin=new THREE.Vector3(),physical=new THREE.Vector3(),cameraWorld=new THREE.Vector3(),forwardAim=new THREE.Vector3(),head=new THREE.Vector3();
  const active=new Map(),staging=new Map();
  const chunkPerf={steps:0,frames:0,lastMS:0,peakMS:0,peakSliceMS:0,peakLiveSliceMS:0,started:0,prewarmed:0,forced:0,
    deferred:0,discarded:0,peakStaged:0,artistSpikes:[]};
  const stagedSample=observe?[]:null;
  const gpuWarm=gpuPrewarm&&prewarm?{parallel:renderer.extensions.has('KHR_parallel_shader_compile'),
    passes:0,failures:0,peak:0,history:[],linear:null,signatures:new WeakMap()}:null;
  function artShaderKey(o){
    const g=o.geometry;
    return (o.isInstancedMesh?'i':'-')+(o.isSkinnedMesh?'s':'-')+(o.instanceColor?'c':'-')+
      (o.isPoints?'p':o.isSprite?'q':o.isLine?'l':'m')+'|'+Object.keys(g?.attributes??{}).sort().join(',');
  }
  function prepareTilePrograms(job){
    if(!gpuWarm?.parallel||job.gpuEntries)return;
    const objects=[];
    job.tile.group.traverse(o=>{if(o.geometry&&o.material)objects.push(o);});
    job.gpuEntries=objects;
    job.gpuPos=0;
  }
  function warmGpuPrograms(zone){
    if(!gpuWarm?.parallel)return;
    const needLinear=zone.id==='rain'||zone.id==='salt'||zone.id==='wetland';
    const possible=[...staging.values()].filter(j=>j.tile&&j.gpuEntries&&j.gpuPos<j.gpuEntries.length)
      .sort((a,b)=>a.desc.globalStart-b.desc.globalStart);
    // The geometry is complete but not on screen. Compile one new object
    // variant per frame. No target of a planar reflection is bound or sampled.
    for(const job of possible){
      while(job.gpuPos<job.gpuEntries.length){
        const o=job.gpuEntries[job.gpuPos],shape=artShaderKey(o);
        const mats=Array.isArray(o.material)?o.material:[o.material];
        const tag=shape+'|'+zone.id;
        const variants=needLinear?['main','linear']:['main'];
        const variant=variants.find(v=>mats.some(m=>!gpuWarm.signatures.get(m)?.has(tag+'|'+v)));
        if(!variant){job.gpuPos++;continue;}
        const at=performance.now();
        const prior=renderer.getRenderTarget();
        try{
          if(variant==='linear'){
            gpuWarm.linear??=new THREE.WebGLRenderTarget(1,1);
            renderer.setRenderTarget(gpuWarm.linear);
          }else renderer.setRenderTarget(null);
          // KHR starts linking in parallel; an unbound object inherits the
          // actual scene's light/fog state. Never poll synchronously here.
          renderer.compile(o,camera,scene);
        }catch(err){
          gpuWarm.failures++;
          if(gpuWarm.failures===1)console.warn('Deferred graphics preparation unavailable:',err);
        }finally{
          if(renderer.getRenderTarget()!==prior)renderer.setRenderTarget(prior);
        }
        for(const mat of mats){
          let seen=gpuWarm.signatures.get(mat);
          if(!seen){seen=new Set();gpuWarm.signatures.set(mat,seen);}
          seen.add(tag+'|'+variant);
        }
        const ms=performance.now()-at;
        gpuWarm.passes++;
        gpuWarm.peak=Math.max(gpuWarm.peak,ms);
        if(observe){
          gpuWarm.history.push({key:job.desc.key,ms:+ms.toFixed(3),variant,programs:renderer.info.programs?.length??0});
          if(gpuWarm.history.length>90)gpuWarm.history.shift();
        }
        return;
      }
    }
  }
  let originS=NaN,quality=1,portrait=false,envZone=null,envError=null,envPrewarmed=0,seen=0,streamBuilds=0,disposals=0,latest=null,drawn=0;
  const envSlots=new Map();
  function resize(){
    const box=embed?.sizeHost?.getBoundingClientRect();
    const w=Math.max(1,box?Math.round(box.width):innerWidth),h=Math.max(1,box?Math.round(box.height):innerHeight);
    portrait=w<h;camera.aspect=w/h;
    renderer.setPixelRatio(embed?.fullRes?Math.min(devicePixelRatio||1,3):Math.min(devicePixelRatio,low?1.1:1.4,Math.sqrt(1640000/(w*h)))*quality);
    renderer.setSize(w,h,false);camera.updateProjectionMatrix();
  }
  resize();
  const initialFog=scene.fog;
  function releaseEnv(record){
    const {api,nodes}=record;
    try{api?.dispose?.()}catch(err){console.error('Environment dispose:',err);}
    if(api?.roadMaterial&&!api.roadMaterial.userData?.keepAcrossChunks)api.roadMaterial.dispose();
    record.joining?.dispose();
    for(const node of nodes)if(node.parent||node.children.length>0||node.geometry)tearDown(node,look.set);
  }
  function buildEnv(zone,detached){
    if(!zone.module.createEnvironment)return {zone,api:null,nodes:[],failure:null};
    const prior=new Set(scene.children),state={background:scene.background,environment:scene.environment,fog:scene.fog};
    let api=null,failure=null;
    try{
      api=zone.module.createEnvironment({THREE,scene,renderer,low,zone,boundaryX:zone.id==='salt'?world.pose(zone.t0).x:0})||{};
    }catch(err){
      failure=String(err?.message||err);console.error(zone.id+' environment:',err);
    }
    const nodes=scene.children.filter(o=>!prior.has(o));
    const geographic=Array.isArray(api?.geographicNodes)?api.geographicNodes.filter(node=>nodes.includes(node)):[];
    const globals={background:scene.background===state.background?undefined:scene.background,
      environment:scene.environment===state.environment?undefined:scene.environment,
      fog:scene.fog===state.fog?undefined:scene.fog};
    if(detached){
      for(const node of nodes)node.removeFromParent();
      scene.background=state.background;scene.environment=state.environment;scene.fog=state.fog;
    }
    return {zone,api,nodes,geographic,failure,globals,joining:makeJoiningRoad(api?.roadMaterial,zone,world.zones.length)};
  }
  function bindRoad(c,record=envSlots.get(c.zone.id)){
    if(c.field&&field){c.asphalt.material=c.fieldFade?look.road:field.road;return;}
    const z=c.zone,m=record?.api?.roadMaterial;
    const fade=record?.joining&&((z.index>0&&c.start<MATERIAL_JOIN)||(z.index+1<world.zones.length&&c.start+c.length>z.length-MATERIAL_JOIN));
    if(fade){
      c.asphalt.material=look.road;
      if(!c.borderRoad||c.borderRoad.material!==record.joining){
        c.borderRoad?.removeFromParent();
        c.borderRoad=new THREE.Mesh(c.asphalt.geometry,record.joining);
        c.borderRoad.name='road-border-mix';
        c.borderRoad.renderOrder=-2;
        c.group.add(c.borderRoad);
      }
    }else{
      if(c.borderRoad){c.borderRoad.removeFromParent();c.borderRoad=null;}
      c.asphalt.material=m??look.road;
    }
  }
  function bindRoads(){
    // This remains geographical even when two district materials are both
    // visible. The only extra pass is a narrow physical join band.
    for(const c of active.values())bindRoad(c);
  }
  function attachEnv(zone){
    if(envZone===zone)return;
    if(envZone)for(const o of envSlots.get(envZone.id)?.nodes??[])o.removeFromParent();
    const cached=envSlots.get(zone.id);
    scene.background=null;scene.environment=null;scene.fog=initialFog;look.sky.visible=true;
    const record=cached??buildEnv(zone,false);
    if(!cached)envSlots.set(zone.id,record);
    if(cached)for(const node of record.nodes)if(node.parent!==scene)scene.add(node);
    for(const k of ['background','environment','fog'])if(record.globals?.[k]!==undefined)scene[k]=record.globals[k];
    look.sky.visible=!record.api?.overrideSky;
    envZone=zone;envError=record.failure;
    bindRoads();
  }
  function stageEnvironment(s,zone,full){
    const next=world.zones[zone.index+1],prior=world.zones[zone.index-1];
    const wanted=new Set([zone.id]);
    // The distant upcoming strip may become visible before the climate
    // boundary. Prepare its material beyond normal visibility and keep its
    // sky and local effects detached until physically entering that zone.
    const waterInlet=(zone.id==='snow'&&next?.id==='rain')||(zone.id==='volcanic'&&next?.id==='salt');
    // Start staging the incoming inlet before its nearest permitted water
    // fragments can reach the 3.6km far plane. No other reflector may overlap.
    if(next&&zone.t1-s<(waterInlet?3740:3350)&&next.module.createEnvironment)wanted.add(next.id);
    if(prior&&s-zone.t0<186&&prior.module.createEnvironment)wanted.add(prior.id);
    attachEnv(zone);
    let changed=false;
    for(const [key,record] of envSlots)if(!wanted.has(key)){
      for(const c of active.values())if(c.zone.id===key)bindRoad(c,{});
      releaseEnv(record);envSlots.delete(key);changed=true;
    }
    if(prewarm||full){
      const candidate=[next,prior].filter(x=>x&&wanted.has(x.id)&&!envSlots.has(x.id));
      const geometryBusy=[...staging.values()].some(job=>!job.tile);
      if(candidate.length&&(full||!geometryBusy)){
        for(const z of candidate){
          envSlots.set(z.id,buildEnv(z,true));envPrewarmed++;changed=true;
        }
      }
    }
    for(const record of envSlots.values()){
      const allowed=record.zone===zone||(waterInlet&&record.zone===next);
      for(const node of record.geographic??[]){
        if(allowed&&node.parent!==scene)scene.add(node);
        else if(!allowed&&node.parent===scene)node.removeFromParent();
      }
    }
    if(changed)bindRoads();
  }
  function positionChunk(c){
    c.group.position.copy(c.anchor).sub(origin);
  }
  function activate(tile){
    positionChunk(tile);
    bindRoad(tile);
    active.set(tile.key,tile);scene.add(tile.group);
    staging.delete(tile.key);streamBuilds++;
  }
  function cancel(key,j){
    if(!j.tile)j.work.return?.();
    tearDown(j.group,look.set);
    staging.delete(key);chunkPerf.discarded++;
  }
  function slice(job,force){
    if(job.tile)return;
    const from=performance.now(),piece=job.work.next(),spent=performance.now()-from;
    job.ms+=spent;chunkPerf.steps++;
    chunkPerf.peakSliceMS=Math.max(chunkPerf.peakSliceMS,spent);
    if(!force)chunkPerf.peakLiveSliceMS=Math.max(chunkPerf.peakLiveSliceMS,spent);
    if(spent>7){
      const log=chunkPerf.artistSpikes;
      log.push({key:job.desc.key,zone:job.desc.zone.id,index:job.desc.index,part:job.phase.part,ms:+spent.toFixed(2),forced:force});
      if(log.length>20)log.shift();
    }
    if(piece.done){job.tile=piece.value;if(!force){chunkPerf.prewarmed++;prepareTilePrograms(job);}}
  }
  function getJob(desc){
    let j=staging.get(desc.key);
    if(!j){
      j={...build.draft(desc),tile:null,ms:0};staging.set(desc.key,j);
      chunkPerf.started++;
      chunkPerf.peakStaged=Math.max(chunkPerf.peakStaged,staging.size);
    }
    return j;
  }
  function streaming(s,full){
    const started=performance.now(),base=Math.floor(s/snap)*snap;
    if(base!==originS){
      originS=base;
      const p=world.pose(base);
      origin.set(p.x,p.y,-base);
      for(const ch of active.values())positionChunk(ch);
    }
    const desired=world.windowFor(s,CHUNK_BEFORE,CHUNK_AHEAD),keys=new Set(desired.map(c=>c.key));
    const ahead=[];
    let scan=desired.at(-1);
    for(let i=0;i<STAGING_LOOKAHEAD;i++){
      scan=world.neighbour(scan,1);ahead.push(scan);
    }
    const allowed=new Set([...keys,...ahead.map(d=>d.key)]);
    for(const [key,job] of staging)if(!allowed.has(key))cancel(key,job);
    for(const [key,c] of active){
      if(keys.has(key))continue;
      c.asphalt.material=look.road;
      tearDown(c.group,look.set);active.delete(key);disposals++;
    }
    const missing=desired.filter(c=>!active.has(c.key)).sort((a,b)=>
       Math.abs(a.globalStart+a.length*.49-s)-Math.abs(b.globalStart+b.length*.49-s));
    for(const d of missing){
      const cached=staging.get(d.key);
      if(cached?.tile){activate(cached.tile);continue;}
      // Direct seeks/first frame are allowed to fully allocate behind the
      // curtain. Live playback can only force a truly nearby chunk if an
      // exceptional jump outruns all prefetching.
      if(full||!prewarm||Math.abs(d.globalStart+d.length*.5-s)<d.length*.8){
        const j=getJob(d);chunkPerf.forced++;
        while(!j.tile)slice(j,true);
        activate(j.tile);continue;
      }
      chunkPerf.deferred++;
    }
    if(!full&&prewarm){
      const work=[...missing,...ahead].filter(d=>!active.has(d.key));
      const deadline=started+(low?1.70:2.5);
      while(work.length&&performance.now()<deadline){
        const d=work[0],j=getJob(d);
        slice(j,false);
        if(j.tile){
          work.shift();
          if(keys.has(d.key))activate(j.tile);
        }
      }
    }
    seen=Math.max(seen,active.size);
    if(observe){
      chunkPerf.lastMS=+(performance.now()-started).toFixed(3);
      chunkPerf.peakMS=Math.max(chunkPerf.lastMS,chunkPerf.peakMS);
      chunkPerf.frames++;
      if(stagedSample){
        stagedSample.push(chunkPerf.lastMS);
        if(stagedSample.length>480)stagedSample.shift();
      }
    }
  }
  function shadowAt(s,offset){
    const source=look.uniforms.lightDir.value,scale=clamp(.74/Math.max(.25,source.y),.45,1.81);
    const u=shadow.material.uniforms,lightX=-source.x*scale,lightZ=-source.z*scale;
    const a=world.pose(s-.68),b=world.pose(s+.71);
    u.rear.value.set(a.x+offset-origin.x,-(s-.68)-origin.z);
    u.front.value.set(b.x+offset-origin.x,-(s+.71)-origin.z);
    u.sunProjection.value.set(lightX,lightZ);
    u.opacity.value=.53-.31*look.uniforms.weather.value.x;
    const p=shadow.geometry.attributes.position;
    for(let j=0;j<=13;j++){
      const d=s-mix(Math.min(-1.31,lightZ-.5),Math.max(1.42,lightZ+.72),j/13),g=world.pose(d);
      for(let i=0;i<=7;i++){
        const x=clamp(offset+mix(Math.min(-.71,lightX-.5),Math.max(.72,lightX+.5),i/7),-g.w+.011,g.w-.011);
        p.setXYZ(j*8+i,g.x+x-origin.x,g.y+world.crown(x,d,g.w)+.022-origin.y,-d-origin.z);
      }
    }
    p.needsUpdate=true;
  }
  function suspend(){
    relief.reset();
    atmosphere?.reset();volumes?.hide();mist?.hide();
    renderer.setRenderTarget(null);
    for(const c of active.values()){
      c.asphalt.material=look.road;
      tearDown(c.group,look.set);disposals++;
    }
    for(const [key,j] of staging)cancel(key,j);
    active.clear();
    for(const record of envSlots.values())releaseEnv(record);
    envSlots.clear();envZone=null;envError=null;latest=null;originS=NaN;
    scene.background=null;scene.environment=null;scene.fog=initialFog;look.sky.visible=true;
    renderer.renderLists.dispose();
    if(gpuWarm){gpuWarm.linear?.dispose();gpuWarm.linear=null;gpuWarm.signatures=new WeakMap();}
  }
  return {
    renderer,scene,camera,rider:bike.body,get origin(){return origin;},
    resize,suspend,quality(x){quality=clamp(x,.65,1);resize();},
    get stats(){return latest;},
    get assets(){return {geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0};},
    draw({distance:s,time,dt,speed,offset,steer,scenic,full=false,entryLook=null}){
      const zone=world.locate(s);
      const visualArrival=entryLook===zone.id&&s-zone.t0<TRANSITION?zone:null;
      const [al,ar,ab]=world.blends(s);
      const fieldAmount=zone.id!=='upland'?0:visualArrival||al===ar?1:ar===zone?ab:1-ab;
      stageEnvironment(s,zone,full);streaming(s,full);drawn++;
      if(!full)warmGpuPrograms(zone);
      look.change(world,s,time,visualArrival);
      if(field)field.update(s-zone.t0,fieldAmount);
      daylight?.grade({left:visualArrival??al,right:visualArrival??ar,blend:visualArrival?0:ab,s});
      clock.value=time;
      const at=world.pose(s),ahead=world.pose(s+1.85),behind=world.pose(s-1.85);
      const grade=(ahead.y-behind.y)/3.7,turn=(ahead.x-behind.x)/3.7;
      const curve=(ahead.x+behind.x-2*at.x)/3.4225;
      const expectedBody=(d)=>{
        const p=world.pose(d);return p.y+world.crown(offset,d,p.w);
      };
      const y=.5*(expectedBody(s-.70)+expectedBody(s+.70))+.015;
      physical.set(at.x+offset,y,-s);
      bike.body.position.copy(physical).sub(origin);
      bike.body.rotation.set(Math.atan(grade/Math.hypot(1,turn)),-Math.atan(turn)-steer*.044,-steer*.18-2.24*curve,'YXZ');
      bike.body.visible=!scenic;bike.spin(s,steer+curve*4.6);
      const [left,right,blend]=world.blends(s);
      for(const c of active.values()){
        const siblings=c.group.userData.fieldLod;
        if(!siblings?.length)continue;
        const gap=Math.max(c.globalStart-s,s-c.globalStart-c.length,0);
        // Match model detail to the feature being simplified: distant forest
        // keeps the full canopy envelope, while nearer rock scans retain relief.
        const [detailIn,detailOut]=c.zone.id==='forest'?[105,145]:c.zone.id==='upland'?[150,185]:[190,225];
        const isFar=gap>(c.group.userData.fieldFar?detailIn:detailOut);
        c.group.userData.fieldFar=isFar;
        for(const [near,far] of siblings){near.visible=!isFar;far.visible=isFar;}
      }
      relief.set(visualArrival??left,visualArrival??right,visualArrival?0:blend,s,at,origin,active.values(),full);
      const tone=p=>p.riderTint??(p.id==='night'?[.38,.55,.74]:p.id==='rain'?[.73,.79,.92]:[.96,.91,.88]);
      const a=tone(left),b=tone(right);
      tint.value.set(mix(a[0],b[0],blend),mix(a[1],b[1],blend),mix(a[2],b[2],blend));
      shadow.visible=!scenic;
      if(shadow.visible)shadowAt(s,offset);
      const localS=s-zone.t0,profileBlend=scenicGrade?coastSpill(zone,localS):0;
      const [b0,height,drift,base,frameShift]=sceneryCamera(left,right,blend,localS,profileBlend,portrait);
      const fieldFrame=fieldAmount*highlandWeight(s-zone.t0);
      const sweep=.5+.5*Math.sin(s*.0124+1.9),pull=(b0+.74*sweep)*(portrait?.79:1);
      const d=s-pull,behindRoad=world.pose(d),roadAhead=world.pose(s+5.2);
      const sideReveal=zone.id==='cyberpunk'?smooth(52616,52696,localS)*(1-smooth(52745,52917,localS))*(portrait?.43:1):0;
      cameraWorld.set(behindRoad.x+offset*.76+(drift*.75+.19*Math.sin(s*.030)-.40*fieldFrame)*(portrait?.53:1)-.36*sideReveal,
        gradeSample(world,d)+height+(portrait?.13:0)+.145*sweep+.31*fieldFrame+.17*sideReveal,-d);
      camera.position.copy(cameraWorld).sub(origin);
      const impactWeight=look.uniforms.impactMix.value.x;
      const vista=visualArrival?impactVista(visualArrival.id):mix(impactVista(left.id),impactVista(right.id),blend);
      const orbitalLook=orbitalPod&&zone.id==='cyberpunk'?smooth(52628,52708,localS)*(1-smooth(52906,52989,localS))*(portrait?.58:1):0;
      const lens=base+(portrait?13:0)+.053*(speed-21)-1.8*fieldFrame+impactWeight*vista*(portrait?3.2:9.5)+4.2*orbitalLook;
      if(Math.abs(camera.fov-lens)>.0001){camera.fov=lens;camera.updateProjectionMatrix();}
      const dx=roadAhead.x+offset*.52-cameraWorld.x+.31*sideReveal,dz=-s-5.2-cameraWorld.z,m=Math.hypot(dx,dz);
      head.set(physical.x-origin.x,physical.y+1.03-origin.y,physical.z-origin.z);
      const depth=Math.max(.3,((head.x-camera.position.x)*dx+(head.z-camera.position.z)*dz)/m);
      const aimPitch=Math.atan2(head.y-camera.position.y,depth)+Math.atan(Math.tan(lens*Math.PI/360)*(portrait?.230:.244))+.025*frameShift+impactWeight*vista*(portrait?.038:.099)+.081*orbitalLook+(embed?.pitchBias?.()??0);   // 游戏接入：全屏竖屏时镜头略往下看，车在画面中部，下方留给信息层
      forwardAim.set(camera.position.x+dx/m,camera.position.y+Math.tan(aimPitch),camera.position.z+dz/m);
      camera.lookAt(forwardAim);camera.rotateZ(-.018*steer-2.23*curve);
      camera.updateMatrixWorld(true);
      embed?.beforeRender?.(camera,dt);   // 游戏接入：路边遭遇、车战接管镜头
      look.uniforms.cameraWorldHeight.value=cameraWorld.y;
      const artLighting=fieldAmount>.01&&highlandWeight(s-zone.t0)>.015?null:atmosphere?.update({left:visualArrival??left,right:visualArrival??right,
        blend:visualArrival?0:blend,s,time,cameraWorld,fieldSky:zone.id==='upland'?field?.skyMaterial.uniforms:null})??null;
      daylight?.sky({left:visualArrival??left,right:visualArrival??right,blend:visualArrival?0:blend,s,time,cameraWorld});
      mist?.hide();
      // Lamp fork mounting point in the original model's local coordinates.
      // Disabled outside weather that gives a physical scattering medium.
      const snowExposure=zone.id==='snow'
        ?smooth(50,173,localS)*(1-smooth(921,1130,localS)):0;
      const lampDensity=volumes&&bike.body.visible?snowExposure*(.17+.22*(artLighting?.overcast??.64)):0;
      headLamp.density=lampDensity;
      if(lampDensity>.006){
        headLamp.from.copy(headLocal).applyQuaternion(bike.body.quaternion).add(physical);
        headLamp.axis.set(0,-.054,-1).normalize().applyQuaternion(bike.body.quaternion);
        headLamp.to.copy(headLamp.from).addScaledVector(headLamp.axis,18.9);
      }
      volumes?.hide(); // reflections retain their ordinary scene, never recurse a shaft.
      const joined=[];
      for(const c of active.values())if(c.borderRoad?.visible){joined.push(c.borderRoad);c.borderRoad.visible=false;}
      try{
        const current=envSlots.get(zone.id);
        const presence=zone===left?1-blend:blend;
        // At a boundary the grade and visual base already interpolate. The
        // district's own clouds, dust and weather fade down before attachment
        // changes, while visible other-zonal reflective strips stay valid.
        const weight=visualArrival||left===right?1:smooth(.50,1.,presence);
        for(const [id,neighbor] of envSlots){
          if(id===zone.id||!neighbor.api?.roadMaterial)continue;
          const close=Math.abs(s-(neighbor.zone.t0>zone.t0?zone.t1:zone.t0))<245;
          if(full||drawn%(close?4:18)===0)neighbor.api.update?.({s:s-neighbor.zone.t0,worldS:s,time,dt,camera,
            rider:bike.body,origin,speed,zone:neighbor.zone,weight:0});
        }
        current?.api?.update?.({s:localS,worldS:s,time,dt,camera,rider:bike.body,origin,speed,zone,weight,artLighting,
          headLamp:lampDensity>.006?headLamp:null,sharedLightPaths:!!volumes&&typeof zone.module.lightPaths==='function'});
      }catch(err){
        envError=String(err?.message||err);
        console.error(zone.id+' environment update:',err);
      }finally{for(const overlay of joined)overlay.visible=true;}
      let uplandLanding=0;
      if(volumes){
        volumes.begin(camera,origin,time);
        const alt=(u,x=0,h=0,atGround=false)=>{
          const at=zone.t0+u,k=world.pose(at);
          return new THREE.Vector3(k.x+x,(atGround?world.groundHeight(at,x,k):k.y)+h,-at);
        };
        // The module supplies motivated light apertures, not a second screen
        // overlay. Whole road/pose data is only read, never modified.
        if(typeof zone.module.lightPaths==='function')zone.module.lightPaths({s:localS,worldS:s,time,low,zone,artLighting,
          headLamp:lampDensity>.006?headLamp:null,road:alt,ground:(u,x,h)=>alt(u,x,h,true),emit:volumes.emit});
        if(lampDensity>.006)volumes.emit(headLamp);
        if(zone.id==='upland'&&localS>103541&&localS<103769&&artLighting){
          // 103.774 reef notch right of lane: analytic sightline scan selected
          // this real ridge receiver over the hidden, low left hollow from V2.
          const u=103774,side=24,sd=zone.t0+u,q=world.pose(sd);
          pathBase.set(q.x+side,world.groundHeight(sd,side,q)+.75,-sd);
          pathVec.copy(look.uniforms.lightDir.value);
          pathTop.copy(pathBase).addScaledVector(pathVec,177);
          const strength=smooth(103541,103608,localS)*(1-smooth(103717,103769,localS));
          if(volumes.emit({from:pathTop,to:pathBase,radius:[1.92,10.8],aspect:.78,color:[.991,.86,.687],
             density:(.086+.022*artLighting.overcast)*strength*artLighting.open}))
            uplandLanding=strength*artLighting.open*.94;
        }
      }
      for(const k of active.values())k.group.userData.futureTransitTick?.(s,time);
      zone.module.setLightReceiver?.(THREE,uplandLanding);
      mist?.update({zone,s,time,origin,input:look.uniforms.impactMix.value.z});
      let mainRender=null;
      if(contact){mainRender=contact.draw(scene,camera,{fade:coastSpill(zone,localS),haze:look.uniforms.haze.value},visualArrival??left,visualArrival??right,visualArrival?0:blend);}
      else{renderer.setRenderTarget(null);renderer.render(scene,camera);}
      if(observe){
        latest={...diagnostics(renderer,active,origin,physical,cameraWorld,envError,head.project(camera).y,mainRender),
          fieldStudy:fieldAmount>0&&s-zone.t0<1536,reliefDepth:relief.stats(),artLightPaths:volumes?.count()??0,built:streamBuilds,disposed:disposals,peakChunks:seen,gpuWarm:gpuWarm?{parallel:gpuWarm.parallel,passes:gpuWarm.passes,peak:gpuWarm.peak,failures:gpuWarm.failures,history:gpuWarm.history.slice(-25)}:null,envPrewarmed,adjacentEnvironments:[...envSlots.keys()].filter(k=>k!==zone.id),prefetch:{...chunkPerf,staged:staging.size,
            ready:[...staging.values()].filter(s=>s.tile).length,recent:stagedSample?.slice(-64)}};
      }
    }
  };
}
