import {wayside,groundLight} from "./wayside.js";
import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import { center, surface, roadProfile, width, random, grid, paint, clock, sin, cos, origin } from './world.js';

const wheel = {value:new THREE.Vector2()};
// The same world-anchored bands pass over the gravel, blades and flowers.
const meadowLight=`
  float opening(vec2 p,float time){
    vec2 q=p+time*vec2(.57,.19);
    float swale=.55*sin(.069*q.x+.137*q.y+sin(q.x*.36-q.y*.045))+
      .246*sin(.32*q.x+.28*q.y)+.43*cos(.103*q.x-.16*q.y);
    return smoothstep(-.82,.14,swale);
  }
  vec3 skylight(float sun){
    return mix(vec3(.482,.559,.754),vec3(1.08,1.022,.927),sun);
  }`;
const earth = paint(`
  float x=abs(coord.x);
  vec2 st=coord;
  float fleck=mix(noiseAt(st*vec2(62.,27.)),.5,smoothstep(.021,.085,length(fwidth(st))));
  float grit=grain(st*vec2(8.,5.));
  float clump=grain(st*vec2(2.9,1.15));
  float patchwork=grain(st*vec2(.39,.107));
  float light=smoothstep(-.26,.78,dot(normalize(facing),normalize(vec3(.83,.65,-.31))));
  float bars=noiseAt(st*vec2(17.,.58));
  float cloud=opening(vec2(place.x,-st.y),elapsed);
  float bounce=clamp(dot(normalize(facing),vec3(.72,.68,-.42)),0.,1.);
  float heather=grain(st*vec2(.154,.069)+.34*patchwork);
  float grainSize=length(fwidth(st));
  float smallStones=step(.775,fleck)*smoothstep(.21,.51,grit)*(1.-smoothstep(.06,.26,grainSize));
  float shade=grain(vec2(place.x,-coord.y)*.029);
  float edge=fwidth(coord.x)+.018;
  float verge=coord.x/(.974+.17*sin(st.y*.032)+.065*sin(st.y*.24));
  float track=abs(abs(verge+.04*(clump-.5))-.46);
  float worn=1.-smoothstep(.06,.32+edge,track);
  vec3 dirt=mix(vec3(.389,.212,.112),vec3(.958,.765,.514),grit*.59+clump*.26+fleck*.23);
  dirt+=.092*(bars-.5)+.082*worn-.095*smoothstep(.61,1.,abs(verge));
  dirt+=smallStones*vec3(.26,.23,.18);
  dirt=mix(dirt,vec3(.363,.216,.126),.32*smoothstep(.54,.94,bars)*worn);
  dirt*=.94+.094*patchwork+.06*clump;
  vec2 rake=vec2(st.x*24.+st.y*4.8,st.y*12.);
  float relief=noiseAt(rake+2.1*clump);
  float fine=1.-smoothstep(.02,.128,grainSize);
  float chips=smoothstep(.61,.79,relief);
  dirt+=fine*chips*vec3(.193,.183,.132)*(1.-.69*worn);
  dirt-=fine*smoothstep(.62,.8,noiseAt(rake+2.1*clump-vec2(.21,.17)))*(1.-chips)*.127;
  // Set small, irregular fragments into the darker material along either rut.
  // Their shaded lower edges face away from the same sun as the rock ledges.
  if(x<1.7 && grainSize<.136){
    vec2 shingle=st*vec2(11.,9.);
    shingle.x+=clump*.8;
    vec2 cell=floor(shingle);
    vec2 chip=fract(shingle)-.5+.34*(vec2(hash(cell),hash(cell+17.))-.5);
    float gate=smoothstep(.56,.82,hash(cell+3.)-.19*worn);
    float edge=length(chip*vec2(1.,1.44))-.19-.13*(grit-.5);
    float aa=clamp(fwidth(edge),.06,.27);
    gate*=1.-smoothstep(.032,.097,grainSize);
    float rock=1.-smoothstep(-aa,aa,edge);
    float recess=1.-smoothstep(-aa,aa+.068,edge+.32*chip.x-.12*chip.y);
    dirt+=gate*(vec3(.27,.25,.23)*rock*(.7+chip.x*3.)-.21*recess*(1.-rock));
  }
  float greens=smoothstep(.22,.67,patchwork*.78+clump*.24+.09*grit);
  float pasture=smoothstep(.15,.89,cos(st.y*.0099+2.62))*.63;
  vec3 gold=mix(vec3(.981,.807,.342),vec3(.624,.795,.233),pasture);
  vec3 grass=mix(vec3(.322,.417,.091),gold,greens);
  grass=mix(grass,vec3(.18,.333,.128),smoothstep(.44,.75,heather)*.73);
  grass*=mix(vec3(.379,.472,.69),vec3(1.12,1.05,.947),light);
  float sweep=noiseAt(st*vec2(3.3,.36)+.69*clump);
  grass+=vec3(.078,.074,.034)*(sweep-.45);
  // Narrow islands of new growth follow the folds between swaths of old hay.
  // The same texture continues under the blades, then tapers into the fields.
  vec2 swale=vec2(place.x,st.y)+vec2(1.1*heather,.43*patchwork);
  float seed=noiseAt(swale*vec2(1.03,.71)+clump*.49);
  float comb=noiseAt(swale*mat2(5.1,-1.3,2.2,2.3));
  float fringe=smoothstep(1.08,3.8,x)*(1.-smoothstep(18.,39.,x));
  grass*=1.+fringe*((seed-.5)*.186+(comb-.5)*.29*(1.-smoothstep(.1,.5,grainSize)));
  grass+=vec3(.154,.133,.051)*smoothstep(.63,.85,seed*.62+comb*.38)*fringe;
  vec2 plot=vec2(place.x+.38*st.y,st.y-.38*place.x)/vec2(23.,29.);
  plot+=.14*noiseAt(vec2(place.x,-coord.y)*.051);
  float crop=hash(floor(plot));
  float seam=max(abs(fract(plot.x)-.5),abs(fract(plot.y)-.5));
  vec3 field=mix(vec3(.256,.408,.141),vec3(.875,.686,.248),crop);
  field=mix(field,vec3(.118,.224,.113),smoothstep(.444,.498,seam));
  field+=.18*smoothstep(.49,.5,seam)+.086*patchwork+.025*sin(plot.x*108.);
  grass=mix(grass,field,smoothstep(8.,23.,x)*smoothstep(.75,.98,facing.y));
  float median=(1.-smoothstep(.0,.28+edge,x))*.54*smoothstep(.37,.64,clump);
  float border=smoothstep(.75-edge,1.17+edge,abs(verge)+.45*(clump-.5)+.26*(grit-.5));
  color=mix(dirt,grass,max(median,border));
  color*=.842+.17*shade+.084*grit;
  color*=skylight(.206+.623*cloud+.171*bounce);
  color=mix(color,vec3(.09,.14,.33)+vec3(.20,.18,.105)*clump,(1.-smoothstep(.35,.77,abs(facing.y)))*smoothstep(8.,27.,x));
  // Exposed bands of shale on the steep slopes. The bedding follows elevation.
  if(x>5.){
    vec2 layer=vec2(st.y*.38,place.y*.091+st.y*.026);
    float joint=grain(layer+heather*1.85);
    float cliff=smoothstep(.28,.68,1.-abs(facing.y)+.22*(joint-.42))*smoothstep(5.,16.,x);
    float bed=fract(layer.y*1.7+.7*joint);
    vec3 rock=mix(vec3(.104,.151,.269),vec3(.664,.579,.423),clamp(bounce*.91+joint*.63-.2,0.,1.));
    rock*=.82+.29*joint-.25*step(.922,bed);
    color=mix(color,rock,cliff);
    color=mix(color,vec3(.136,.256,.126),smoothstep(.49,.71,heather+.11*clump)*smoothstep(14.,31.,x)*.76);
  }
  color*=mix(vec3(.38,.493,.7),vec3(1.),groundAO);
  vec2 local=vec2(coord.x-wheel.x,place.z-wheel.y);
  color*=1.-.58*exp(-6.*local.x*local.x-1.62*local.y*local.y);
  color*=1.-.52*exp(-30.*local.x*local.x-14.*pow(abs(abs(local.y)-.69),2.));
`,{header:meadowLight+'uniform vec2 wheel; varying float groundAO;',vertexHeader:'attribute float occlusion;varying float groundAO;',vertexBody:'groundAO=occlusion;',uniforms:{wheel}});
const shadow = new THREE.ShadowMaterial({ color: 0x090f42, depthWrite:false, opacity:.63, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2 });
// Fade the moving orthographic shadow border, not the entire road lighting.
// Receivers span the full projection even as the next section streams in.
shadow.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec4 uvw=vDirectionalShadowCoord[0];
      vec2 edge=abs(uvw.xy/uvw.w-.5);
      gl_FragColor.a*=1.-smoothstep(.287,.485,max(edge.x,edge.y));
    #endif
    #include <tonemapping_fragment>`);
};
const blades = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { elapsed: clock, origin },
  vertexShader: `${meadowLight}
    attribute vec4 root, traits;
    varying vec3 pigment;
    uniform float elapsed,origin;
    void main(){
      float tip = position.y;
      vec3 point=(modelMatrix*vec4(root.xyz,1.)).xyz;
      float presence = 1.-smoothstep(14.,30.,distance(cameraPosition,point));
      float z=point.z-origin;
      float phase = root.x*.93 + z*.42;
      float gust = .43+.234*sin(phase-elapsed*2.1)+.15*sin(z*1.4-elapsed*3.+root.x);
      float bend=(gust+.36*traits.z)*tip*tip*root.w;
      float twist=traits.y*5.75+tip*.68;
      vec2 spread=vec2(cos(twist),sin(twist))*position.x*traits.x;
      point.xz += (spread+vec2(.71,.57)*bend+vec2(.41,-.55)*traits.z*root.w*tip)*presence;
      point.y+=root.w*presence*tip*(1.-.24*gust);
      float sun=opening(vec2(root.x,z),elapsed);
      float swath=.5+.25*sin(phase*.53)+.25*sin(z*1.13+.21*root.x);
      float pasture=smoothstep(.15,.89,cos(-z*.0099+2.62));
      vec3 stalk=mix(vec3(.189,.228,.061),vec3(.383,.454,.092),traits.y);
      vec3 head=mix(vec3(1.,.832,.313),vec3(.752,.844,.195),pasture*.78);
      head=mix(head,vec3(.436,.571,.123),swath*.52);
      pigment=mix(stalk,head,smoothstep(.051,.975,tip));
      float tassel=smoothstep(.793,1.,traits.y)*smoothstep(.78,.91,tip);
      pigment+=vec3(.296,.183,.091)*tassel;
      pigment*=skylight(.117+.81*sun)*(.736+.19*swath+.223*traits.y+.147*gust);
      pigment+=vec3(.117,.094,.047)*pow(tip,4.)*sun;
      gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
    }`,
  fragmentShader:'varying vec3 pigment; void main(){gl_FragColor=vec4(pigment,1.);}',
});

const wildflower=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,uniforms:{elapsed:clock,origin},
  vertexShader:`${meadowLight}
    attribute vec4 root,traits;
    attribute float part;
    varying vec3 dye;
    uniform float elapsed,origin;
    void main(){
      vec3 foot=(modelMatrix*vec4(root.xyz,1.)).xyz;
      float strength=1.-smoothstep(16.,30.,distance(foot,cameraPosition));
      float phase=foot.x*.93+(foot.z-origin)*.42;
      float gust=.47+.24*sin(phase-elapsed*3.)+.13*sin(phase*1.37-elapsed*4.27);
      float t=min(1.,position.y);
      vec3 pt=vec3(position.x,position.y*root.w,position.z);
      pt.xz*=mat2(traits.x,traits.y,-traits.y,traits.x);
      pt.xz*=traits.w;
      pt.xz+=root.w*t*t*vec2(gust*.49,.38*gust+traits.y*.21);
      pt.y-=root.w*gust*t*.13;
      pt.y-=.34*pt.z;
      vec3 petal=traits.z<.44?vec3(1.,.855,.212):traits.z<.83?vec3(1.,.992,.887):traits.z<.918?vec3(.623,.589,.989):vec3(.994,.321,.102);
      dye=part<.5?vec3(.219,.354,.061):part<1.5?petal:vec3(.95,.475,.025);
      dye*=skylight(.436+.564*opening(vec2(foot.x,foot.z-origin),elapsed))*(.913+.138*traits.w);
      gl_Position=projectionMatrix*viewMatrix*vec4(foot+pt*strength,1.);
    }`,
  fragmentShader:'varying vec3 dye;void main(){gl_FragColor=vec4(dye,1.);}'
});

// Folded petals, a raised disk and two narrow leaves. Instance whole plants in
// colonies rather than tinting the top of an arbitrary blade of grass.
function flowers(start,low,bounds){
  const pos=[],part=[],ids=[],roots=[],traits=[],rng=random(1725+start*1181);
  function leaf(a,b,c,d,layer){
    const i=part.length;
    for(const pt of [a,b,c,d]){pos.push(...pt);part.push(layer)}
    ids.push(i,i+1,i+2,i,i+2,i+3);
  }
  leaf([-.006,0,0],[.006,0,0],[.004,1,0],[-.004,1,0],0);
  for(const f of [-1,1])leaf([0,.45,0],[.036*f,.63,.023],[.123*f,.8,.016],[.053*f,.55,-.027],0);
  for(let j=0;j<6;j++){
    const a=j*1.047198,pt=(u,r,h)=>[r*cos(a+u),h,r*sin(a+u)];
    leaf(pt(0,.007,1),pt(-.58,.043,1.022),pt(0,.067,1.052),pt(.58,.043,1.036),1);
    leaf([0,1.047,0],pt(-.55,.019,1.019),pt(.55,.019,1.019),[0,1.047,0],2);
  }
  for(let i=0;i<(low?13:20);i++){
    const along=1+rng()*14, side=rng()<.5?-1:1, distance=1.48+3.5*rng()**1.54;
    const species=rng();
    for(let n=0;n<13;n++){
      const d=start+along+(rng()-.5)*2.75,x=side*Math.max(width(d)+.061,distance+rng()-.5);
      const theta=rng()*6.283;
      roots.push(center(d)+x,surface(x,d)-.039,start-d,.248+rng()*.363);
      traits.push(cos(theta),sin(theta),species,.39+rng()*.554);
    }
  }
  const shape=new THREE.InstancedBufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  shape.setAttribute('part',new THREE.Float32BufferAttribute(part,1));
  shape.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  shape.setAttribute('traits',new THREE.InstancedBufferAttribute(new Float32Array(traits),4));
  shape.instanceCount=roots.length/4;shape.setIndex(ids);shape.boundingSphere=bounds;
  return new THREE.Mesh(shape,wildflower);
}

// Tall racemes and wild oats. Each stem, folded leaf and bell is real geometry;
// a whole colony bends with the meadow gust, with no transparency overdraw.
const raceme=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,uniforms:{elapsed:clock,origin},
  vertexShader:`${meadowLight}
    attribute vec4 root,traits;
    attribute float part;
    varying vec3 dye;
    uniform float elapsed,origin;
    void main(){
      vec3 p=(modelMatrix*vec4(root.xyz,1.)).xyz;
      float strength=1.-smoothstep(17.,30.,distance(cameraPosition,p));
      float z=p.z-origin;
      float phase=p.x*.93+z*.42;
      float gust=.43+.234*sin(phase-elapsed*2.1)+.15*sin(z*1.4-elapsed*3.+p.x);
      float h=position.y, sun=opening(vec2(p.x,z),elapsed);
      float oats=step(.61,traits.z);
      vec3 leaf=mix(vec3(.123,.222,.042),vec3(.487,.592,.137),clamp(.44*h+.36*part+.23,0.,1.));
      vec3 bloom=traits.z<.38?vec3(.453,.331,.878):vec3(.823,.227,.392);
      bloom=mix(bloom,vec3(1.,.891,.873),smoothstep(.62,1.09,h)*.83);
      bloom=mix(bloom,mix(vec3(.852,.571,.152),vec3(1.,.932,.572),h),oats);
      dye=(part<1.5?leaf:bloom*(.86+.18*(part-2.)+.13*traits.x));
      dye*=skylight(.32+.68*sun)*(.84+.207*h+.153*traits.w);
      vec2 spread=mat2(traits.x,traits.y,-traits.y,traits.x)*position.xz;
      spread*=traits.w*mix(1.,.49,oats);
      vec2 bend=vec2(gust*.67+.173*traits.x,gust*.32+.166*traits.y);
      p.xz+=strength*(spread+root.w*h*h*bend);
      p.y+=strength*root.w*h*(1.-.17*gust);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:'varying vec3 dye;void main(){gl_FragColor=vec4(dye,1.);}'
});
function spikes(start,low,bounds){
  const pos=[],part=[],ids=[],roots=[],traits=[],rng=random(94213+start*7493);
  function facet(a,b,c,d,k){
    const j=part.length;
    for(const v of [a,b,c,d]){pos.push(...v);part.push(k)}
    ids.push(j,j+1,j+2,j,j+2,j+3);
  }
  for(let i=0;i<3;i++){
    const ht=i/3,r=.009-i*.0017;
    for(const [x,z] of [[r,0],[0,r]])facet([-x,ht,z],[x,ht,-z],[x,ht+1/3,-z],[-x,ht+1/3,z],0);
  }
  const at=(a,v,r,h)=>[r*cos(a)-v*sin(a),h,r*sin(a)+v*cos(a)];
  for(let i=0;i<5;i++){
    const a=i*2.4,h=.16+.087*i,r=.21-.02*i;
    facet(at(a,0,0,h),at(a,.044,r*.46,h+.08),at(a,.01,r,h+.19),at(a,-.035,r*.5,h+.14),1.);
  }
  const n=low?9:15;
  for(let i=0;i<n;i++){
    const a=i*2.4,t=i/n,h=.603+.392*t,r=.081-.049*t;
    const base=at(a,0,0,h),lhs=at(a,r*.57,r*.73,h-.027),rhs=at(a,-r*.57,r*.77,h-.024);
    const head=at(a,0,r,h+.031),tip=at(a,0,.48*r,h+.071);
    facet(base,lhs,head,tip,2);facet(base,tip,head,rhs,3);
    facet(lhs,at(a,0,r*1.1,h-.046),rhs,head,3.5);
  }
  for(let i=0;i<(low?9:15);i++){
    const along=start+1+rng()*14,sign=i%2?1:-1;
    const x0=width(along)+.49+2.58*rng()**1.43;
    const seed=i%3===0?rng()*.61:.87;
    const size=seed<.61?.887:.703;
    for(let j=0;j<(seed<.61?11:17);j++){
      const d=along+(rng()-.5)*2.73, x=sign*Math.max(width(d)+.26,x0+(rng()-.5)*1.2);
      const a=rng()*6.283;
      roots.push(center(d)+x,surface(x,d)-.064,start-d,size*(.64+rng()*.47));
      traits.push(cos(a),sin(a),seed,.59+.48*rng());
    }
  }
  const geom=new THREE.InstancedBufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geom.setAttribute('part',new THREE.Float32BufferAttribute(part,1));
  geom.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  geom.setAttribute('traits',new THREE.InstancedBufferAttribute(new Float32Array(traits),4));
  geom.setIndex(ids);geom.instanceCount=roots.length/4;geom.boundingSphere=bounds;
  return new THREE.Mesh(geom,raceme);
}
function* tuft(start, low) {
  const rng = random(1031+start*841);
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,-.39,.56,0,.39,.56,0,-.18,.91,0,.18,.91,0,0,1,0],3));
  shape.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);
  const roots = [], traits = [];
  for (let index=0; index<(low ? 7300 : 14500); index++) {
    if(index%1152===0)yield;
    const distance = start+rng()*16;
    const offset = (rng()<.5 ? -1 : 1) * (width(distance) + (rng()-.54)*.31 + 6.8*rng()**1.45);
    const patch = .5+.27*sin(distance*1.45+offset*3.5)+.23*cos(offset*6.48-distance);

    const length = (.13+rng()*.291)*(.595+patch*.91);
    roots.push(center(distance)+offset,surface(offset,distance)-.038,start-distance,length);
    traits.push((low?.047:.034)*(.55+rng()),rng(),rng()-.5,0);
  }
  shape.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  shape.setAttribute('traits',new THREE.InstancedBufferAttribute(new Float32Array(traits),4));
  shape.instanceCount = roots.length/4;
  const grass = new THREE.Mesh(shape,blades);
  // The base blade is at the origin. Bounds must include the displaced instances.
  const bounds = new THREE.Box3();
  const point = new THREE.Vector3();
  for(let i=0;i<roots.length;i+=4) bounds.expandByPoint(point.fromArray(roots,i));
  shape.boundingSphere=bounds.expandByScalar(1.6).getBoundingSphere(new THREE.Sphere());
  grass.add(flowers(start,low,shape.boundingSphere));
  yield;
  grass.add(spikes(start,low,shape.boundingSphere));
  return grass;
}

export function ridge(scene,low,audit) {
  const sections = new Map(), verge = new Map(), features = new Map();
  // Fill the next mesh in small steps while the current section is still in
  // view. A seek can finish work synchronously, never showing partial trees.
  function loader(create){
    let pending;
    const start=index=>({index,iterator:create(index)});
    return {
      take(index){
        const job=pending?.index===index?pending:start(index);
        if(job===pending)pending=null;
        while(!job.step?.done)job.step=job.iterator.next();
        return job.step.value;
      },
      advance(index){
        if(pending?.index!==index)pending=start(index);
        if(!pending.step?.done)pending.step=pending.iterator.next();
      }
    };
  }
  const trees=loader(index=>wayside(index,low));
  const grasses=loader(index=>tuft(index*16,low));
  const track=loader(road);
  let lastChecked = null;
  function maintain(collection, current, near, far, create, length=48) {
    for (const [index, mesh] of collection) {
      if (index>=current-near && index<=current+far) continue;
      scene.remove(mesh);
      for(const child of mesh.children)if(child.geometry!==mesh.geometry)child.geometry.dispose();
      mesh.geometry.dispose(); // shadow receiver shares this geometry
      collection.delete(index);
    }
    for (let index=current-near; index<=current+far; index++) {
      if (collection.has(index)) continue;
      const mesh = create(index);
      collection.set(index,mesh);
      scene.add(mesh);
    }
    for (const [index,mesh] of collection) mesh.position.z=origin.value-index*length;
  }
  function* road(index) {
    const rows=Array.from({length:49},(_,row)=>{
      const d=(index+row/48)*48;
      return {d,p:roadProfile(d)};
    });
    const shape = grid(64,48,(across,along) => {
      const {d:distance,p}=rows[Math.round(along*48)];
      const side = across*2-1, offset = side*5.5 + Math.pow(side,5)*43 + Math.pow(side,11)*119;
      const edge=Math.max(0,(Math.abs(offset)-48)/119);
      return [p.x+offset,surface(offset,distance,p)-edge*edge*460,-distance,offset,distance];
    },index*48);
    yield;
    // Give shared rows identical normals as well as identical positions, avoiding
    // narrow light seams at every tile edge.
    for(const row of [0,48]){
      const d=index*48+row,a=roadProfile(d-.5),b=roadProfile(d+.5),middle=rows[row].p;
      for(let col=0;col<=64;col++){
        const id=row*65+col,x=shape.attributes.uv.getX(id);
        const height=(o,z,p)=>surface(o,z,p)-460*(Math.max(0,(Math.abs(o)-48)/119))**2;
        const lateral=(height(x+.1,d,middle)-height(x-.1,d,middle))/.2;
        const dz=(height(x,d+.5,b)-height(x,d-.5,a))-lateral*(b.x-a.x);
        const len=Math.hypot(lateral,1,dz);
        shape.attributes.normal.setXYZ(id,-lateral/len,1/len,dz/len);
      }
    }
    groundLight(index,shape);
    yield;
    const mesh = new THREE.Mesh(shape,earth);
    const shade = new THREE.Mesh(shape,shadow);
    shade.receiveShadow = true;
    mesh.add(shade);
    return mesh;
  }
  return (distance,offset=0,scenery=false) => {
    wheel.value.set(scenery ? 1e4 : offset,origin.value-distance);
    const tile=Math.floor(distance/48);
    maintain(sections,tile,1,32,track.take);
    track.advance(tile+33);
    // Offset the three refill thresholds so normal driving never builds them all in one frame.
    const wooded=Math.floor((distance+18)/48), meadow=Math.floor((distance+6)/16);
    maintain(features,wooded,2,10,trees.take);
    maintain(verge,meadow,2,2,grasses.take,16);
    trees.advance(wooded+11);
    grasses.advance(meadow+3);
    if (audit && lastChecked!==Math.floor(distance/48)) {
      lastChecked = Math.floor(distance/48);
      for (let index=lastChecked;index<=lastChecked+32;index++) {
        const back = sections.get(index-1).geometry.attributes.position.array;
        const front = sections.get(index).geometry.attributes.position.array;
        for (let component=0;component<65*3;component++) {
          if (back[back.length-65*3+component]!==front[component]-(component%3===2?48:0)) audit.seamErrors++;
        }
        audit.seams++;
      }
    }
    for(const [index,mesh] of sections){
      mesh.visible=index*48-distance<1508;
      mesh.children[0].visible=Math.abs(index*48+24-distance)<84;
    }
    for(const [index,mesh] of features){
      const ahead=index*48-distance;
      mesh.visible=ahead<448;
      mesh.geometry.setDrawRange(0,ahead>124?mesh.userData.bodyIndexCount:Infinity);
    }
    for(const [index,mesh] of verge)mesh.visible=index*16-distance<33;
    return sections.size;
  };
}
