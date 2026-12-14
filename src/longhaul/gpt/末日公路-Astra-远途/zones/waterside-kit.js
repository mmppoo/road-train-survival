import {noise as routeNoise} from '../world-route.js';
// Authoring helpers for night / estuary / salt / wetland. All prop positions
// are local to one deterministic chunk; render resources belong to its group.
export const clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a));
export const smooth=(l,h,a)=>{const t=clamp((a-l)/(h-l));return t*t*(3-2*t)};
export function blendTint(a,b,p){
  p=clamp(p);
  const ch=(s)=>Math.round((a>>>s&255)*(1-p)+(b>>>s&255)*p);
  return ch(16)<<16|ch(8)<<8|ch(0);
}
export const fract=x=>x-Math.floor(x);
export const wind=(s,k=0)=>fract(Math.sin(s*12.98986+k*54.312)*43758.5453);
export const choose=(r,list)=>list[Math.min(list.length-1,Math.floor(r*list.length))];
export const each=(start,length,step,offset,emit)=>{
  let q=Math.ceil((start-offset)/step);
  for(let at=offset+q*step;at<start+length;q++,at=offset+q*step)
    emit(at-start,q,at);
};
export function markers(start,length,step,offset,jitter,salt,emit){
  let q=Math.floor((start-offset)/step)-1;
  for(;;q++){
    const at=q*step+offset+jitter*(wind(q,salt)*2-1);
    if(at<start)continue;
    if(at>=start+length)break;
    emit(at-start,q,at);
  }
}
const libraries=new WeakMap();
function resources(T){
  let store=libraries.get(T);
  if(!store){store={shape:new Map(),pigment:new Map(),plants:new Map(),maps:new Map()};libraries.set(T,store);}
  return store;
}
function pigment(T,c){
  if(c?.isColor)return c;
  const cache=resources(T).pigment;
  let color=cache.get(c);
  if(!color){color=new T.Color(c);if(cache.size<256)cache.set(c,color);}
  return color;
}
function haloProgram(T){
  const store=resources(T);
  if(store.halo)return store.halo;
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 source,tone;
      attribute vec3 falloff;
      varying vec2 uv0;varying vec3 dye;
      void main(){
        vec4 at=modelViewMatrix*vec4(source,1.);
        float d=length(at.xyz);
        float fog=smoothstep(220.,520.,d);
        float fade=smoothstep(1.2,3.2,d)*(1.-fog);
        uv0=position.xy;
        at.xy+=uv0*falloff.x*vec2(1.,falloff.z);
        at.z+=.046;
        dye=tone*falloff.y*fade;
        gl_Position=projectionMatrix*at;
      }`,fragmentShader:`
      varying vec2 uv0;varying vec3 dye;
      void main(){
        float q=dot(uv0,uv0);
        float h=(exp(-5.5*q)*.30+exp(-28.0*q)*.58+exp(-147.*q)*.62)*(1.-smoothstep(.78,1.,q));
        gl_FragColor=vec4(dye*h,1.);
      }`});
  mat.userData.keepAcrossChunks=true;store.halo=mat;return mat;
}
export function batch({THREE:T,group,low}){
  const bags=new Map(),temps=new T.Object3D(),up=new T.Vector3(0,1,0);
  const glowAt=[],glowTone=[],glowFall=[];
  function glow(p,size,c,power=.51,h=1){
    glowAt.push(p.x,p.y,p.z);
    const a=pigment(T,c);
    glowTone.push(a.r,a.g,a.b);
    glowFall.push(size,power,h);
  }
  function add(type,at,x,y,z,c,r=null,k=0){
    if(x<1e-5||y<1e-5||z<1e-5)return;
    const name=type+':'+k, bag=bags.get(name)??[];
    temps.position.copy(at);temps.scale.set(x,y,z);
    if(r?.isQuaternion)temps.quaternion.copy(r);
    else if(r)temps.rotation.set(...r);
    else temps.rotation.set(0,0,0);
    temps.updateMatrix();
    const color=pigment(T,c);
    bag.push([temps.matrix.clone(),color]);bags.set(name,bag);
  }
  const box=(p,x,y,z,c,r=null,k=0)=>add('box',p,x,y,z,c,r,k);
  const poly=(p,x,y,z,c,r=null,k=0)=>add('poly',p,x,y,z,c,r,k);
  const rod=(p,x,y,z,c,r=null,k=0)=>add('rod',p,x,y,z,c,r,k);
  const tip=(p,x,y,z,c,r=null,k=0)=>add('tip',p,x,y,z,c,r,k);
  function line(a,b,w,c,type='box',k=0){
    const d=b.clone().sub(a),l=d.length();
    if(l<1e-4)return;
    add(type,a.clone().lerp(b,.5),w,l,w,c,new T.Quaternion().setFromUnitVectors(up,d.normalize()),k);
  }
  function custom(name,geo,mat,list){
    if(!list.length){if(!geo.userData.keepAcrossChunks)geo.dispose();if(!mat.userData.keepAcrossChunks)mat.dispose();return;}
    const m=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)});
    m.instanceMatrix.needsUpdate=true;
    m.instanceColor.needsUpdate=true;
    m.name=name;
    group.add(m);
    return m;
  }
  function finish(){
    for(const [name,bag] of bags){
      const [kind,material]=name.split(':'),mode=Number(material);
      const catalog=resources(T).shape,key=name+':'+low;
      const prior=catalog.get(key);
      if(prior){custom(name,prior.geo,prior.mat,bag);continue;}
      let geo;
      if(kind==='box')geo=new T.BoxGeometry(1,1,1);
      else if(kind==='poly')geo=new T.DodecahedronGeometry(.55,0);
      else if(kind==='ledge'){
        geo=new T.IcosahedronGeometry(.515,low?0:1);
        const points=geo.attributes.position;
        for(let j=0;j<points.count;j++){
          const a=points.getX(j),y=points.getY(j),z=points.getZ(j);
          const f=.974+.22*Math.sin(a*31.1+z*19.3)*Math.cos(y*18.78+a*17.2);
          points.setXYZ(j,a*f+.179*y+.044*Math.sin(z*7.2),y*f-.160*a+.026*Math.sin(a*26.2)*Math.cos(z*27.7),z*f-.127*y);
        }
        geo.computeVertexNormals();
      }
      else if(kind==='rod')geo=new T.CylinderGeometry(.485,.5,1,low?5:8);
      else if(kind==='tip')geo=new T.CylinderGeometry(.035,.5,1,low?5:7);
      else if(kind==='crystal'){
        // Hexagonal long prisms actually end in a point, not cone piles.
        const vertices=[],ids=[],sides=6;
        for(let j=0;j<4;j++)for(let k=0;k<sides;k++){
          const a=2*Math.PI*k/sides;
          const r=[.30,.49,.48,.007][j];
          vertices.push(Math.cos(a)*r,[-.5,-.31,.24,.5][j],Math.sin(a)*r);
          if(j){const i=j*sides+k,b=j*sides+(k+1)%sides;
            ids.push(i,i-sides,b,b,i-sides,b-sides);
          }
        }
        const shape=new T.BufferGeometry();
        shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));shape.setIndex(ids);
        geo=shape.toNonIndexed();geo.computeVertexNormals();shape.dispose();
      }
      let mat;
      if(mode===1)mat=new T.MeshBasicMaterial({color:0xffffff});
      else mat=new T.MeshPhongMaterial({color:0xffffff,specular:mode===2?0x696b65:0x101b1d,
        shininess:mode===2?49:15,side:kind==='crystal'?T.DoubleSide:T.FrontSide});
      geo.userData.keepAcrossChunks=true;
      mat.userData.keepAcrossChunks=true;
      catalog.set(key,{geo,mat});
      custom(name,geo,mat,bag);
    }
    bags.clear();
    if(glowAt.length){
      const geo=new T.InstancedBufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
      geo.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(glowAt),3));
      geo.setAttribute('tone',new T.InstancedBufferAttribute(new Float32Array(glowTone),3));
      geo.setAttribute('falloff',new T.InstancedBufferAttribute(new Float32Array(glowFall),3));geo.instanceCount=glowAt.length/3;
      geo.boundingSphere=new T.Sphere(new T.Vector3(0,4,-192),224);
      const m=new T.Mesh(geo,haloProgram(T));m.renderOrder=2;
      group.add(m);
    }
  }
  return {add,box,poly,rod,tip,line,glow,custom,finish};
}
export function leafAtlas(THREE,kind){
  const maps=resources(THREE).maps;
  if(maps.has(kind))return maps.get(kind);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const cx=canvas.getContext('2d');
  if(kind==='rush'){
    // Individual upright reed stems, paired broad lanceolate leaves and
    // translucent sunlit panicles. Geometry is a crossed volume, not a single
    // camera billboard; the foliage material is in the same world lighting.
    for(let i=0;i<23;i++){
      const x=13+i*4.39,b=51+wind(i,8)*23,h=14+wind(i,4)*42,lean=wind(i,51)*11-6;
      const c=169+Math.round(wind(i,71)*59);
      cx.lineWidth=.87+wind(i,7)*.93;cx.strokeStyle='rgb('+c+','+(c+5)+','+Math.round(c*.72)+')';
      cx.beginPath();cx.moveTo(b,129);cx.quadraticCurveTo((x+b)*.54+lean,68,x,h);cx.stroke();
      for(let j=1;j<7;j++){
        const p=j/7, s=j%2===0?-1:1, y=129+(h-129)*p;
        const a=b+(x-b)*p+lean*(1-p)*p;
        const tip=a+s*(14.2+22.7*wind(i,j))*(.75+.25*p),ly=y-(11+25*wind(j,i))*p;
        cx.beginPath();cx.moveTo(a,y);
        cx.quadraticCurveTo((a+tip)*.5,y-8.1,tip,ly);
        cx.quadraticCurveTo((a+tip)*.5,y-1.73,a,y);cx.fillStyle='rgb('+(c-23)+','+(c-7)+','+Math.round(c*.582)+')';cx.fill();
      }
      if(i%2===0||i%5===1){
        const r=3.04+wind(i,71)*2.21,l=8.91+wind(i,47)*9.23;
        cx.beginPath();cx.ellipse(x-2,h-4,r*.49,l*.44,.63+lean*.066,0,Math.PI*2);
        cx.fillStyle='rgba(199,158,97,.97)';cx.fill();
        cx.beginPath();cx.ellipse(x-.23,h-3,r*.62,l*.37,.42+lean*.068,0,Math.PI*2);
        cx.fillStyle='rgba(233,195,128,.86)';cx.fill();
        for(let k=0;k<16;k++){
          const a=x+(wind(i,k+2)-.5)*r*1.68;
          const z=h-(wind(k,i)+.15)*l*.79;
          cx.fillStyle='rgba(244,210,144,.72)';
          cx.fillRect(a,z,1.08,.8);
        }
      }
    }
  }else if(kind==='willow'){
    function stem(x,y,a,b,w,c){
      cx.lineWidth=w;cx.strokeStyle=c;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y);
      cx.quadraticCurveTo((x+a)*.63,y+(b-y)*.19,a,b);cx.stroke();
    }
    for(let i=0;i<22;i++){
      const angle=wind(i,278),x=9+i*5.1,y=43+wind(i,864)*71;
      const topX=46+wind(i,67)*29,topY=124-wind(i,190)*14;
      stem(topX,topY,x,128-y,1.6,'#898989');
      for(let j=1;j<11;j++){
        const f=j/11,x0=topX+(x-topX)*f,y0=topY-(topY-128+y)*f;
        const sg=j%2?1:-1,q=angle*7.5+6.3;
        const a=sg*(7.2+wind(i,j)*7.72),d=2.23+wind(j,i)*6.22;
        cx.beginPath();cx.moveTo(x0,y0);cx.quadraticCurveTo(x0+a*.53,y0+d+q*.26,x0+a,y0+d+q);
        cx.quadraticCurveTo(x0+a*.46,y0+d-q*.11,x0,y0);
        const c=Math.round(148+wind(i,j+67)*101);
        cx.fillStyle='rgb('+c+','+c+','+c+')';cx.fill();
      }
    }
  }else if(kind==='reed'){
    function stem(x,y,a,b,w,c){
      cx.lineWidth=w;cx.strokeStyle=c;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y);cx.quadraticCurveTo(a*.37+x*.63,y+(b-y)*.57,a,b);cx.stroke();
    }
    for(let i=0;i<34;i++){
      const h=wind(i,91),a=wind(i,189),b=wind(i,77);
      stem(54+a*21,127,11+i*3.17,29+h*61,2.0+2.05*b,'rgb('+Math.round(141+a*98)+','+Math.round(141+a*98)+','+Math.round(141+a*98)+')');
      if(i%5===0){
        const y=13+h*20, x=29+i*2.34;
        stem(58+a*13,128,x,y,1.8,'#b9b9b9');
        stem(x,y+8,x+2,y-11,4,'#959595');
      }
    }
  }else{
    const branch=(x,y,a,b,w,g)=>{
      cx.strokeStyle='rgb('+g+','+g+','+g+')';cx.lineWidth=w;cx.lineCap='round';
      cx.beginPath();cx.moveTo(x,y);cx.lineTo(a,b);cx.stroke();
    };
    branch(0,64,126,64,3,158);
    for(let i=0;i<31;i++){
      const x=4+i*3.74,b=127-x, f=i%2===0?1:-1;
      const dx=(4+21*wind(i,102))*b/127, dz=f*(8+23*wind(i,17))*Math.sqrt(b/127);
      branch(x,64,x+dx,64+dz,2,186);
      for(let j=0;j<15;j++){
        const q=j/15,r=2+8*wind(i,j);
        branch(x+dx*q,64+dz*q,x+dx*q+r,64+dz*q+5*f*wind(i,j+190),1.3,Math.floor(140+110*wind(i+7,j)));
      }
    }
  }
  const tx=new THREE.CanvasTexture(canvas);
  tx.userData.keepAcrossChunks=true;
  maps.set(kind,tx);
  return tx;
}
export function plants(ctx,B,kind,rows,rootMotion=false){
  const {THREE:T,low}=ctx;
  if(!rows.length)return;
  const catalog=resources(T).plants,key=kind+':'+low;
  let prior=catalog.get(key);
  if(!prior){
  const map=kind==='sedge'?null:leafAtlas(T,kind);
  const vert=[],ids=[],uv=[],vertexTint=[];
  if(kind==='sedge'){
    const color=new T.Color();
    const count=low?13:23;
    for(let j=0;j<count;j++){
      const a=j*2.399+wind(j,55)*.91,v=wind(j,91);
      const ca=Math.cos(a),sa=Math.sin(a),ha=.31+wind(j,21)*.71,r0=.12+wind(j,87)*.16,sweep=.22+wind(j,103)*.52;
      for(let k=0;k<4;k++){
        const t=k/3, i=vert.length/3, y=ha*t*(1-.21*(sweep+.17)*t*t);
        const aim=(r0+sweep*t*t),w=.029*(.81+.51*v)*(1.-.99*Math.pow(t,.87)),twist=a+Math.PI*.5+t*.82;
        vert.push(ca*aim-Math.cos(twist)*w,y,sa*aim-Math.sin(twist)*w,
          ca*aim+Math.cos(twist)*w,y,sa*aim+Math.sin(twist)*w);
        color.setRGB(.54+.22*t,.56+.31*t,.298+.21*t);
        vertexTint.push(color.r,color.g,color.b,color.r*.85,color.g*.85,color.b*.85);
        uv.push(0,t,1,t);
        if(k)ids.push(i-2,i,i+1,i-2,i+1,i-1);
      }
      if(j%4===0){
        const x0=ca*r0*.71,z0=sa*r0*.71,h=.86+wind(j,726)*.183,k=vert.length/3;
        vert.push(x0-.003,0,z0,x0+.005,0,z0,x0+ca*.24-.012,h*.74,z0+sa*.24,x0+ca*.241+.016,h*.74,z0+sa*.241,
          x0+ca*.299-.019,h,z0+sa*.296,x0+ca*.31+.022,h,z0+sa*.306);
        vertexTint.push(.48,.43,.24,.47,.45,.28,.49,.43,.248,.48,.44,.253,.55,.478,.285,.615,.522,.341);
        uv.push(.0,.0,1,0,0,.77,1,.77,0,1,1,1);
        ids.push(k,k+2,k+3,k,k+3,k+1,k+2,k+4,k+5,k+2,k+5,k+3);
      }
    }
  }else if(kind!=='fir'){
    for(let i=0;i<3;i++){
      const a=i*2.095;
      const x=Math.cos(a),z=Math.sin(a);
      const k=i*4;
      vert.push(-x*.55,0,-z*.55, x*.55,0,z*.55,x*.56,1,z*.56,-x*.56,1,-z*.56);
      uv.push(0,0,1,0,1,1,0,1);ids.push(k,k+1,k+2,k,k+2,k+3);
    }
  }else{
    const count=low?31:44;
    for(let j=0;j<count;j++){
      const q=j/count,a=j*2.399+wind(j,77)*.83;
      const w=(.25-.235*q**1.09)*(.71+.53*wind(j,17));
      const y=.134+.86*q-.021+.042*wind(j,437);
      const dx=w*Math.cos(a),dz=w*Math.sin(a);
      const droop=(.63-.99*q)*w;
      const v=w*(.64+.356*wind(j,93)),k=vert.length/3;
      const rx=v*Math.cos(a+Math.PI/2),rz=v*Math.sin(a+Math.PI/2);
      vert.push(-rx,y-w*.53,-rz,0,y,0,rx,y-w*.53,rz,dx-rx,y-droop-w*.37,dz-rz,dx,y-droop,dz,dx+rx,y-droop-w*.37,dz+rz);
      uv.push(0,0,0,.5,0,1,1,0,1,.5,1,1);
      ids.push(k,k+1,k+3,k+3,k+1,k+4,k+1,k+2,k+4,k+4,k+2,k+5);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vert,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals();
  if(vertexTint.length)geo.setAttribute('color',new T.Float32BufferAttribute(vertexTint,3));
  const mat=new T.MeshPhongMaterial({color:0xffffff,map,vertexColors:vertexTint.length>0,alphaTest:kind==='sedge'?0:low?.235:.309,side:T.DoubleSide,
    specular:0x101918,shininess:8,
    emissive:kind==='rush'?0x373b23:kind!=='fir'?0x28301d:0x152326,
    emissiveIntensity:kind==='rush'?.79:kind!=='fir'?.62:.39});
  geo.userData.keepAcrossChunks=true;
  mat.userData.keepAcrossChunks=true;
  prior={geo,mat};catalog.set(key,prior);
  }
  const temp=new T.Object3D(),list=[];
  const positions=rootMotion?rows.slice().sort((a,b)=>b[0].z-a[0].z):rows;
  for(const [p,h,w,a,c,t=.012] of positions){
    temp.position.copy(p);temp.scale.set(w,h,w);temp.rotation.set(t*Math.cos(a),a,t*Math.sin(a));
    temp.updateMatrix();list.push([temp.matrix.clone(),pigment(T,c)]);
  }
  const clumps=B.custom(kind,prior.geo,prior.mat,list);
  if(rootMotion)addPlantWind(ctx,clumps,positions,kind);
}
// Near banks keep the same instanced material and draw calls. Only the top
// vectors of a bounded slice of instance matrices bend; column 3 (the root)
// is never written. The same matrices go through the mirror and main passes.
function windEntries(T){
  const library=resources(T);
  return library.windEntries??=(new Set());
}
function plantUpload(attribute,lo,hi){
  let from=lo*16,to=hi*16;
  for(const range of attribute.updateRanges){
    from=Math.min(from,range.start);to=Math.max(to,range.start+range.count);
  }
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(from,to-from);
  attribute.needsUpdate=true;
}
function plantWindow(stations,value){
  let lo=0,hi=stations.length;
  while(lo<hi){
    const m=(lo+hi)>>>1;
    if(stations[m]<value)lo=m+1;else hi=m;
  }
  return lo;
}
function addPlantWind(ctx,mesh,rows,kind){
  const {THREE:T,start,anchor}=ctx;
  const stations=new Float64Array(rows.length),base=new Float32Array(rows.length*2),
    response=new Float32Array(rows.length*3),data=mesh.instanceMatrix.array,
    registry=windEntries(T),gain=kind==='rush'?.89:kind==='sedge'?1.13:.94;
  for(let i=0;i<rows.length;i++){
    stations[i]=start-rows[i][0].z;
    base[i*2]=data[i*16+4];base[i*2+1]=data[i*16+6];
    response[i*3]=rows[i][1]*gain;
    response[i*3+1]=6.2831*wind(stations[i],533);
    response[i*3+2]=.73+.46*wind(stations[i],685);
  }
  const entry={mesh,mode:ctx.zone.id,anchorX:anchor.x,stations,base,response,lo:0,hi:0,pad:false};
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.rootedWind=entry;
  registry.add(entry);
  mesh.addEventListener('dispose',()=>{
    registry.delete(entry);
    delete mesh.rootedWind;
  });
}
export function nearPlantWind({THREE:T,scene,low},mode){
  const global=windEntries(T),drawn=new Set(),previous=new Set(),calm={amount:0,cross:0,offset:0};
  let lastT=-Infinity,lastS=NaN,lastX=NaN,lastWeight=NaN;
  let updated=0,candidates=0,peak=0;
  const reset=(e)=>{
    const a=e.mesh.instanceMatrix, data=a.array;
    if(e.hi>e.lo){
      for(let i=e.lo;i<e.hi;i++){
        data[i*16+4]=e.base[i*2];data[i*16+6]=e.base[i*2+1];
      }
      plantUpload(a,e.lo,e.hi);
    }
    e.lo=0;e.hi=0;
  };
  function clear(){
    for(const e of drawn)if(global.has(e))reset(e);
    drawn.clear();
  }
  const field={x:0,z:0};
  return {
    update(frame,storm){
      const {s,time,camera,origin}=frame, weight=frame.weight??1;
      if(weight<.0001){if(drawn.size)clear();lastWeight=0;return;}
      const wx=camera.position.x+origin.x;
      if(time===lastT&&s===lastS&&wx===lastX&&weight===lastWeight)return;
      lastT=time;lastS=s;lastX=wx;lastWeight=weight;
      const rain=mode==='rain',id=rain?'storm':'fen',distance=low?52:68,cap=low?76:112;
      const cfg=storm??calm;
      previous.clear();for(const e of drawn)previous.add(e);drawn.clear();updated=0;candidates=0;
      for(const e of global){
        const {mesh,stations}=e;
        if(e.mode!==mode||mesh.parent?.parent!==scene||stations[0]>s+distance||stations.at(-1)<s-10)continue;
        if(!e.pad&&mesh.boundingSphere){mesh.boundingSphere.radius+=.72;e.pad=true;}
        const lo=plantWindow(stations,s-10), hi=Math.min(plantWindow(stations,s+distance),lo+cap);
        const from=e.hi>e.lo?Math.min(e.lo,lo):lo,to=Math.max(e.hi,hi),attribute=mesh.instanceMatrix,data=attribute.array;
        let first=to,last=from;
        for(let i=from;i<to;i++){
          if(i>=lo&&i<hi)candidates++;
          const d=stations[i]-s, k=i*16, rootDistance=Math.abs(e.anchorX+data[k+12]-wx);
          const active=i>=lo&&i<hi&&rootDistance<(low?26:32);
          let x=e.base[i*2],z=e.base[i*2+1];
          if(active){
            const near=weight*(1-smooth(distance*.54,distance,d))*(1-smooth(14,low?26:32,rootDistance))
              *smooth(-10,-5.5,d);
            const h=e.response[i*3]*e.response[i*3+2]*near;
            rootedWindVector(id,stations[i],time,e.response[i*3+1],cfg,field);
            x+=h*field.x;z+=h*field.z;
          }
          const rest=x===e.base[i*2]&&z===e.base[i*2+1];
          if(rest?data[k+4]===x&&data[k+6]===z:Math.abs(data[k+4]-x)+Math.abs(data[k+6]-z)<.00018)continue;
          data[k+4]=x;data[k+6]=z;first=Math.min(first,i);last=i+1;updated++;
        }
        if(last>first)plantUpload(attribute,first,last);
        e.lo=lo;e.hi=hi;drawn.add(e);previous.delete(e);
      }
      for(const e of previous)if(global.has(e))reset(e);
      peak=Math.max(peak,updated);
    },
    get stats(){return {registered:[...global].filter(x=>x.mode===mode).length,active:drawn.size,candidates,updated,peak};},
    dispose(){clear();}
  };
}
// A much faster, stronger storm pulse runs down the bank. Per-plant flutter
// decorrelates only a small fraction; the broad gust has a shared direction.
// Stable metre coordinates prevent either from restarting on a chunk seam.
export function rootedWindVector(mode,m,time,phase,weather,out){
  if(mode==='storm'){
    const gust=smooth(-.26,.76,Math.sin(m*.094-time*4.93)+.295*Math.sin(m*.043-time*1.15));
    const amplitude=(.075+.209*weather.amount)*(.39+.95*gust);
    const sideways=clamp(weather.cross/3.69,-1.,1.);
    out.x=amplitude*(sideways*.74+.26+.14*Math.sin(time*6.8+phase+m*.13));
    out.z=amplitude*(.46+weather.offset*.047+.11*Math.cos(time*4.73+phase-m*.08));
  }else{
    const tide=Math.sin(m*.079-time*1.77),local=Math.sin(m*.246+phase+time*2.42),
      angle=m*.0031+.54*Math.sin(time*.39+m*.0014);
    const amplitude=.033+.061*smooth(-.72,.82,tide)+.009*local;
    out.x=amplitude*(.74+.23*Math.cos(angle));
    out.z=amplitude*(.24+.45*Math.sin(angle))+.012*local;
  }
  return out;
}

export function segmented({THREE:T,group},sample,span,steps,widthSteps,material){
  const pos=[],idx=[],uv=[];
  for(let j=0;j<=steps;j++)for(let i=0;i<=widthSteps;i++){
    const p=sample(i/widthSteps,j/steps*span,i,j),k=j*(widthSteps+1)+i;
    pos.push(p.x,p.y,p.z);uv.push(i/widthSteps,j/steps);
    if(i&&j)idx.push(k-widthSteps-2,k-widthSteps-1,k,k-widthSteps-2,k,k-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();group.add(new T.Mesh(g,material));
}
export function sign({THREE:T,group},pos,title,note,w,h,color='#e6dab8',bg='#2e3e43',backwards=false){
  const c=document.createElement('canvas');c.width=384;c.height=128;
  const p=c.getContext('2d');
  p.fillStyle=bg;p.fillRect(0,0,c.width,c.height);p.strokeStyle=color;p.lineWidth=5;p.strokeRect(8,8,368,112);
  p.fillStyle=color;p.textAlign='center';p.font='bold 55px Georgia';p.fillText(title,192,66,351);
  p.font='bold 25px Arial';p.fillText(note,192,101,345);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:tex});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),material);
  m.position.copy(pos);if(backwards)m.rotation.y=Math.PI;group.add(m);
}

const nGLSL=`
float hash(vec2 p){vec3 t=fract(p.xyx*vec3(.1031,.1030,.0973));t+=dot(t,t.yzx+19.19);return fract((t.x+t.y)*t.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
// The absolute journey exceeds a million metres. Wrap the fine-grain
// coordinate before multiplying so GPU float precision cannot turn aggregate
// into longitudinal stripes. A page-specific offset shifts each pattern.
vec2 localGrain(vec2 p){
  float page=floor(p.y/1024.);
  return vec2(p.x+hash(vec2(page,18.2))*19.37,mod(p.y,1024.)+hash(vec2(page,7.26))*44.87);
}
vec2 exactGrain(vec2 local,vec2 offset){
  float page=floor((local.y+offset.y)/1024.);
  float z=mod(local.y+mod(offset.y,1024.),1024.);
  return vec2(local.x+offset.x+hash(vec2(page,18.2))*19.37,z+hash(vec2(page,7.26))*44.87);
}
float fb(vec2 p){return .63*n(p)+.26*n(mat2(1.73,1.08,-1.08,1.73)*p)+.11*n(p*7.4);}
`;
// Independent oblique planar cameras with frozen projection between captures.
// World-space weather and planar geometry are omitted from the mirror pass.
export function floodEnvironment({THREE:T,scene,renderer,low,zone,boundaryX=0},opts={}){
  const ctx={disposed:false,needsView:true,tick:0,oldOrigin:new T.Vector3(Infinity,0,0)};
  const height=zone.waterLevel??0, hasRoad=!!opts.road;
  const viewData=[];
  function mirror(size){
    const target=new T.WebGLRenderTarget(size,Math.round(size*.62),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:false,depthBuffer:true});
    target.texture.generateMipmaps=false;
    const obj={size,target,camera:new T.PerspectiveCamera(),matrix:new T.Matrix4(),aspect:0,lastS:-Infinity,lastCam:new T.Vector3(),pixel:new T.Vector2()};
    viewData.push(obj);
    return obj;
  }
  const sea=mirror(low?252:424),asphalt=hasRoad?mirror(low?304:544):null;
  const toScreen=c=>new T.Color(c).convertLinearToSRGB();
  const uniform={...T.UniformsUtils.clone(T.UniformsLib.fog),
    clock:{value:0},absolute:{value:new T.Vector3()},from:{value:zone.t0??0},zoneSpan:{value:zone.length},inletX:{value:boundaryX},
    surfaceColor:{value:toScreen(opts.tint??0x456369)},skyReflect:{value:toScreen(opts.skyReflect??zone.palette.sky)},
    thunder:{value:0},waves:{value:opts.roughness??.55},
    brackishAt:{value:opts.brackish==='entry'?0:opts.brackish==='exit'?zone.length:-1e8},seaTex:{value:sea.target.texture},seaVP:{value:sea.matrix},seaPx:{value:sea.pixel},
    roadTex:{value:asphalt?.target.texture??null},roadVP:{value:asphalt?.matrix??new T.Matrix4()},roadPx:{value:asphalt?.pixel??new T.Vector2()},
    mineral:{value:opts.mineral??0},stormTint:{value:toScreen(0xc6dfef)},riderAt:{value:new T.Vector3()},bikePresent:{value:1},flow:{value:0},raining:{value:0},wetLoad:{value:1},windShape:{value:new T.Vector2()},tangent:{value:new T.Vector3(0,0,-1)}
  };
  const vertex=`
    varying vec3 p;
    varying vec2 localUV;
    #include <fog_pars_vertex>
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;
      localUV=uv;
      vec4 mvPosition=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`;
  const waterMat=new T.ShaderMaterial({uniforms:uniform,fog:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:nGLSL+`
    uniform vec3 absolute,surfaceColor,skyReflect;
    uniform float from,zoneSpan,clock,thunder,waves,mineral,brackishAt${opts.saltInlet?',inletX':''};
    uniform sampler2D seaTex;
    uniform mat4 seaVP;
    uniform vec2 seaPx;
    varying vec3 p;
    #include <fog_pars_fragment>
    void main(){
      vec2 at=(p+absolute).xz;
      float s=-at.y-from;
      if(s< -1090.||s>zoneSpan+1090.)discard;${opts.keepIncoming?`
      // Snow owns everything before the signed boundary. This opaque
      // world-anchored contour fills the scallops geographically, not by
      // changing opacity when the camera switches environment.
      if(s<=0.)discard;
      if(s<142.){
        vec2 joinCell=exactGrain(p.xz,absolute.xz)*vec2(.067,.043);
        float cove=fb(joinCell+vec2(2.93,7.11));
        float narrow=fb(joinCell*2.33+vec2(5.21,3.70));
        float brook=.077+.736*cove+.159*narrow;
        if(smoothstep(0.,142.,s)<brook)discard;
      }`:''}${opts.saltInlet?`
      // The earlier ash shelf remains dry. Only this receiving cove's
      // naturally submerged right fringe can wear a narrow salt-water
      // skin before the nominal boundary. Terrain depth shapes the bank.
      if(s<=-252.)discard;
      if(s<105.){
        vec2 joinCell=exactGrain(p.xz,absolute.xz)*vec2(.042,.031);
        float pocket=.058+.72*fb(joinCell+vec2(8.15,1.93))+.17*fb(joinCell*2.26+vec2(1.1,6.3));
        float rightCove=smoothstep(18.,69.,at.x-inletX);
        float signedLateral=mix(rightCove,1.,smoothstep(5.,105.,s));
        if(smoothstep(-252.,-64.,s)*signedLateral<pocket)discard;
      }`:''}
      // The salt estuary loses its brine gradually where watercourses meet the
      // wetland. Both planar materials converge on the same brackish tint at
      // the legal join, without replacing geometry or the mirrored skies.
      float estuary=1.-smoothstep(14.,410.,abs(s-brackishAt));
      float surfaceWaves=mix(waves,.365,estuary);
      float stain=mineral*(1.-estuary);
      vec3 waterBody=mix(surfaceColor,vec3(.409,.514,.471),estuary);
      vec3 horizonReflection=mix(skyReflect,vec3(.616,.662,.628),estuary);
      vec4 q=seaVP*vec4(p,1.);
      vec2 t=q.xy/max(q.w,.0001)*.5+.5;
      vec2 f=exactGrain(p.xz,absolute.xz)*vec2(.63,1.92)+vec2(-clock*.14,clock*.257);
      float tiny=fb(f*.60+1.39*n(f*.49)),side=fb(f*vec2(.49,.88)-clock*.325);
      float swell=fb(f*.21);
      float h=.5+.5*dot(vec2(surfaceWaves,swell),vec2(.65,.48));
      t+=vec2(.010*(tiny-.48)+.005*(side-.62),.028*(side-.5)+.021*(tiny-.48))*h*surfaceWaves;
      float edge=min(min(t.x,t.y),min(1.-t.x,1.-t.y));
      vec3 view=cameraPosition-p;
      float glancing=pow(1.-clamp(abs(view.y)/max(length(view),.00001),0.,1.),1.61);
      float plume=smoothstep(.34,.69,fb(at*.033+vec2(.68,9.3))*.68+.32*fb(at*.00192));
      vec3 base=waterBody*(.67+.49*swell+.33*tiny+.11*thunder);
      base=mix(base,vec3(.70,.469,.513)*(.84+.22*swell),plume*stain);
      base=mix(base,base*vec3(.853,.985,.845),max(0.,-stain)*(.4+.6*plume));
      vec3 c=mix(base,horizonReflection,.23*glancing);
      if(q.w>.0&&edge>0.){
        vec2 a=seaPx*vec2(.71+1.2*surfaceWaves,1.17+2.1*surfaceWaves);
        vec3 shot=texture2D(seaTex,t).rgb*.44+
          texture2D(seaTex,t+a*vec2(-.62,.78)).rgb*.28+texture2D(seaTex,t+a*vec2(.89,-.66)).rgb*.28;
        vec3 lim=mix(vec3(.787,.93,.988),vec3(.798,.869,.818),max(0.,-stain));
        c=mix(c,shot*lim+base*.18,glancing*smoothstep(.0,.055,edge)*.91);
      }
      c+=pow(max(0.,tiny+.067*swell),6.)*vec3(.16,.206,.236)*surfaceWaves;
      c=mix(c,vec3(.708,.511,.539),stain>0.?plume*stain*(.46-.34*glancing):0.);
      c=mix(c,base*.91,abs(stain)*(.48-.31*glancing));
      gl_FragColor=vec4(c,1.);
      #include <fog_fragment>
    }`});
  const water=new T.Mesh(new T.PlaneGeometry(7600,7600).rotateX(-Math.PI/2),waterMat);
  water.name='planarWater';water.frustumCulled=false;
  scene.add(water);
  const roadMaterial=hasRoad?new T.ShaderMaterial({uniforms:uniform,fog:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:nGLSL+`
    uniform vec3 absolute,riderAt;
    uniform float clock,thunder,from,zoneSpan,bikePresent,raining,wetLoad;
    uniform sampler2D roadTex;
    uniform mat4 roadVP;
    uniform vec2 roadPx;
    varying vec3 p;
    varying vec2 localUV;
    #include <fog_pars_fragment>
    void main(){
      vec2 at=(p+absolute).xz;
      float x=localUV.x;
      float field=fb(at*vec2(2.8,.68));
      vec2 precise=exactGrain(p.xz,absolute.xz);
      vec2 gritAt=precise*vec2(41.,37.);
      float fade=1.-smoothstep(.52,3.24,length(fwidth(gritAt)));
      float grit=mix(.52,n(gritAt),fade);
      float treads=exp(-pow((abs(x-.5)-.192)*11.3,2.));
      float pools=smoothstep(.25,.65,field-.086*treads+.098*grit);
      float film=(.14+.64*pools)*(.67+.33*wetLoad);
      float cell=hash(floor(precise*1.7));
      float ripple=0.;
      if(length(p-cameraPosition)<33.){
        float age=fract(clock*1.29+cell*16.);
        float ring=length(fract(precise*1.7)-.5-.21*vec2(sin(cell*37.),cos(cell*71.)));
        ripple=(1.-smoothstep(.008,.034+fwidth(ring),abs(ring-age*.373)))*(1.-age)*.197*raining;
      }
      vec3 d=cameraPosition-p;
      float glance=pow(1.-clamp(abs(d.y)/max(length(d),.0001),0.,1.),2.25);
      vec3 c=mix(vec3(.066,.10,.132),vec3(.221,.28,.312),field*.74+grit*.26)+(.12*thunder+ripple*.23);
      float head=smoothstep(.0,1.8,riderAt.z-p.z)*(1.-smoothstep(10.,28.,riderAt.z-p.z));
      head*=1.-smoothstep(.18,.97+.105*abs(riderAt.z-p.z),abs(p.x-riderAt.x));
      c+=head*(.11+.093*pools)*vec3(1.,.953,.85)*bikePresent;
      vec4 q=roadVP*vec4(p,1.);
      vec2 t=q.xy/max(q.w,.0001)*.5+.5+vec2(.012*(grit-.45),.009*(.52-field)+ripple*.013);
      float e=min(min(t.x,t.y),min(1.-t.x,1.-t.y));
      if(q.w>0.&&e>0.){
        vec2 a=roadPx*(1.+.7*(1.-film));
        vec3 shot=texture2D(roadTex,t).rgb*.53+texture2D(roadTex,t+a*vec2(-.73,.88)).rgb*.24+
          texture2D(roadTex,t+a*vec2(.93,-.68)).rgb*.23;
        float border=1.-smoothstep(.39,.51,abs(x-.5));
        c=mix(c,shot*vec3(.79,.856,.94)+c*.31,glance*border*clamp(.26+film*.81,0.,1.)*smoothstep(.0,.055,e));
      }
      float f=riderAt.z-p.z,l=riderAt.x-p.x;
      float z=-at.y-from;
      float nearLight=abs(mod(z-12.+14.5,29.)-14.5);
      float xMeters=(x-.5)*10.08;
      float fixture=abs(abs(xMeters)-3.81);
      float pool=exp(-.069*(fixture*fixture+nearLight*nearLight));
      float rise=6.59/max(d.y,1.11);
      float imageZ=z+max(.0,d.z)*rise;
      float shift=abs(mod(imageZ-12.+14.5,29.)-14.5);
      float glint=exp(-abs(abs(xMeters-d.x*rise+(grit-.53)*.39)-3.81)*1.51)*(.14+.86*exp(-shift*.28));
      c+=vec3(.81,.461,.133)*(pool*.34+glint*.89*film)*(.59+.37*grit);
      c+=vec3(.41,.218,.075)*pool*(.18+.58*film);
      // Flow lines catch the lamps only in the side gutter, not down the
      // centre paint where the road crown sends the sheet outwards.
      float flank=sign(x-.5);
      float stem=(x-.5)*19.7+sin(at.y*.43+at.x*.29)*.131;
      float seep=n(vec2(stem*3.9-flank*clock*.184,precise.y*4.7-clock*.42));
      float runoff=smoothstep(.70,.982,2.*abs(x-.5))*smoothstep(.56,.88,seep);
      c+=vec3(.102,.135,.146)*wetLoad*runoff*(.31+.69*glance);
      c+=vec3(.32,.018,.003)*exp(-8.*abs(l)-.92*abs(f+2.1))*poolDim(pools)*bikePresent;
      if(z<162.){
        // Meltwater inherits the last snowplough's feathered icy shoulders,
        // instead of a sharp blue-to-black line across the road.
        float powder=smoothstep(.48,.78,fb(vec2(xMeters*2.7,z*.137)));
        float shoulders=smoothstep(.55,.95,2.*abs(x-.5));
        float glaze=.21+.52*pools+.23*grit;
        vec3 thawed=mix(vec3(.364,.479,.601),vec3(.765,.841,.914),
          .108+.51*shoulders+.17*powder)+.052*(glaze-.53);
        float transfer=smoothstep(-1.,79.+25.*fb(vec2(xMeters*.13,3.42)),z);
        c=mix(thawed,c,transfer);
      }else if(z>zoneSpan-152.){
        float dry=smoothstep(zoneSpan-149.3,zoneSpan+1.14,z);
        vec3 deckTint=vec3(.319,.271,.262)*(.87+.28*field)+.032*grit;
        c=mix(c,deckTint,dry*.94);
      }
      gl_FragColor=vec4(c,1.);
      #include <fog_fragment>
    }`.replace('poolDim(pools)','(.36+.64*pools)')}):null;
  if(roadMaterial)roadMaterial.userData.keepAcrossChunks=true;
  const bypass=[water],procedural=[];
  if(opts.rain){
    const count=low?1420:3350;
    const drops=new T.InstancedBufferGeometry();
    drops.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));drops.setIndex([0,1,2,0,2,3]);
    const field=new Float32Array(count*4);
    for(let i=0;i<field.length;i++)field[i]=wind(i,67);
    drops.setAttribute('seed',new T.InstancedBufferAttribute(field,4));drops.instanceCount=count;
    const dm=new T.ShaderMaterial({uniforms:uniform,transparent:true,side:T.DoubleSide,depthWrite:false,
      blending:T.AdditiveBlending,vertexShader:`
        attribute vec4 seed;
        uniform float clock,flow,raining,thunder;uniform vec2 windShape;uniform vec3 absolute;
        varying vec2 xy;varying float power;
        void main(){
          vec3 vel=vec3(-4.,-14.-9.*seed.w,2.);
          vec3 v=vel+vec3(windShape.x,-2.1*raining,.62*windShape.x);
          vec3 span=vec3(42.,15.,42.);
          // Local particles wrap in a world-anchored cell. Keep phases small
          // over the 100km journey and unchanged at floating-origin shifts.
          vec3 travel=mod(vec3(clock),span/abs(vel))*vel;
          vec3 shift=mod(absolute,span);
          vec3 offset=mod(span*seed.xyz+travel+vec3(windShape.y,.07*windShape.y,.33*windShape.y)-cameraPosition-shift,span)-vec3(21.,4.,41.);
          vec4 mv=viewMatrix*vec4(cameraPosition+offset,1.);
          float d=-mv.z;
          float fg=smoothstep(1.7,3.4,d)*(1.-smoothstep(14.,36.,d));
          power=raining*(.201+.15*thunder)*fg;
          mv.xyz+=(mat3(viewMatrix)*(v+vec3(.0,.0,flow)))*position.y*(.011+.005*seed.x);
          mv.x+=position.x*(.009+.0004*max(.0,d));xy=position.xy;
          gl_Position=projectionMatrix*mv;
        }`,fragmentShader:`
        uniform vec3 stormTint;
        varying vec2 xy;varying float power;
        void main(){gl_FragColor=vec4(stormTint,power*(1.-xy.x*xy.x)*(1.-xy.y*xy.y));}
      `});
    const drizzle=new T.Mesh(drops,dm);drizzle.frustumCulled=false;drizzle.renderOrder=5;
    scene.add(drizzle);bypass.push(drizzle);procedural.push(drizzle);
    if(hasRoad) {
      // One shallow spray ribbon comes off the rear tyre contact, a shorter
      // one off the front. World rain and water on the same road control both.
      // Small droplets fade down shortly after leaving the tyre.
      const burst=new T.InstancedBufferGeometry(),n=low?44:92;
      burst.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));burst.setIndex([0,1,2,0,2,3]);
      const arr=new Float32Array(n*4);
      for(let i=0;i<arr.length;i++)arr[i]=wind(i+1,603);
      burst.setAttribute('seed',new T.InstancedBufferAttribute(arr,4));burst.instanceCount=n;
      const sprayMat=new T.ShaderMaterial({uniforms:uniform,transparent:true,side:T.DoubleSide,depthWrite:false,
        blending:T.AdditiveBlending,vertexShader:nGLSL+`
          attribute vec4 seed;
          uniform vec3 tangent,riderAt,absolute;
          uniform float clock,flow,wetLoad,raining,bikePresent;
          uniform vec2 windShape;
          varying vec2 fineUv;varying float grain;
          void main(){
            float alive=smoothstep(3.7,13.8,flow)*bikePresent;
            float life=.34+.28*seed.x;
            float a=fract(clock/life+seed.z+seed.w*.88);
            float age=a*life;
            vec3 dir=normalize(tangent);
            vec3 side=normalize(vec3(-dir.z,0.,dir.x));
            float front=step(.86,seed.w),sx=seed.y>.5?1.:-1.;
            vec3 point=riderAt+dir*mix(-.735,.73,front)+vec3(0.,.071,0.);
            vec2 surface=(point+absolute).xz;
            float gathers=fb(surface*vec2(2.8,.68));
            float depth=smoothstep(.32,.66,gathers)*(.68+.32*wetLoad);
            point-=dir*age*(.31+flow*(.24+seed.x*.292))*(1.-.36*front);
            point+=side*(sx*(.032+age*(.23+flow*.053))*(.55+seed.z*.81)+windShape.x*age*age*.061);
            point.y+=max(.016,age*(.76+seed.y*.71+flow*.035)-3.72*age*age)*(.9-.26*front);
            vec4 mv=viewMatrix*vec4(point,1.);
            float radius=(.031+.141*a)*(1.-.43*front)*(.61+seed.x*.52);
            fineUv=position.xy;mv.xy+=position.xy*radius*vec2(1.,.66+.11*seed.z);
            grain=alive*wetLoad*(1.-a)*(.12+.23*depth)*(.59+.41*raining)*(1.-.49*front);
            gl_Position=projectionMatrix*mv;
          }`,fragmentShader:`
          uniform vec3 stormTint;
          varying vec2 fineUv;varying float grain;
          void main(){
            float cloud=dot(fineUv,fineUv);
            float fade=(1.-smoothstep(.004,1.01,cloud))*(1.-.49*cloud);
            gl_FragColor=vec4(stormTint*.71,grain*max(0.,fade));
          }`});
      const volume=new T.Mesh(burst,sprayMat);
      volume.name='rear and front wheel spray';volume.renderOrder=6;volume.frustumCulled=false;
      scene.add(volume);bypass.push(volume);procedural.push(volume);
    }
  }
  const normal=new T.Vector3(0,1,0),point=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3(),clipPlane=new T.Plane();
  const q=new T.Vector4(),cp=new T.Vector4(),viewport=new T.Vector4(),scissor=new T.Vector4();
  function shot(info,camera,pos,slope){
    normal.set(0,1,slope).normalize();
    if(camera.aspect!==info.aspect){
      info.aspect=camera.aspect;
      info.target.setSize(info.size,Math.round(info.size/clamp(camera.aspect,.74,2.25)));
      info.pixel.set(1/info.target.width,1/info.target.height);
    }
    const dst=info.camera;
    dst.position.copy(camera.position).sub(pos).reflect(normal).add(pos);
    dst.up.copy(up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal));
    camera.getWorldDirection(forward);forward.reflect(normal).add(dst.position);
    dst.lookAt(forward);dst.updateMatrixWorld();
    dst.projectionMatrix.copy(camera.projectionMatrix);
    dst.near=camera.near;dst.far=camera.far;
    clipPlane.setFromNormalAndCoplanarPoint(normal,pos).applyMatrix4(dst.matrixWorldInverse);
    cp.set(clipPlane.normal.x,clipPlane.normal.y,clipPlane.normal.z,clipPlane.constant);
    const a=dst.projectionMatrix.elements;
    q.set((Math.sign(cp.x)+a[8])/a[0],(Math.sign(cp.y)+a[9])/a[5],-1,(1+a[10])/a[14]);
    cp.multiplyScalar(2/cp.dot(q));
    a[2]=cp.x;a[6]=cp.y;a[10]=cp.z+1.-.001;a[14]=cp.w;
    dst.projectionMatrixInverse.copy(dst.projectionMatrix).invert();
    info.matrix.multiplyMatrices(dst.projectionMatrix,dst.matrixWorldInverse);
    renderer.setRenderTarget(info.target);renderer.clear(true,true,false);
    renderer.render(scene,dst);
  }
  return {roadMaterial,geographicNodes:opts.keepIncoming||opts.saltInlet?[water]:undefined,
    update({s,time,dt,camera,rider,origin,speed,weight=1},weather=null){
      uniform.clock.value=time;uniform.absolute.value.copy(origin);
      const strain=weather?.amount??(.69+.31*Math.sin(s*.00066)), fade=smooth(0,.75,weight);
      uniform.thunder.value=opts.rain?(weather?.sheet??0)*smooth(0,.72,weight):0;
      uniform.raining.value=opts.rain?strain*fade:0;
      uniform.wetLoad.value=opts.rain?(.28+.72*strain)*(.54+.46*fade):1.;
      if(opts.rain){
        uniform.windShape.value.set(weather?.cross??0,weather?.offset??0);
        uniform.waves.value=(opts.roughness??.55)*(.69+.31*strain);
      }
      uniform.flow.value=Math.min(44,Math.max(0,speed||0));
      if(rider?.position){
        uniform.riderAt.value.copy(rider.position);
        const az=rider.rotation?.y??0,pitch=rider.rotation?.x??0;
        uniform.tangent.value.set(-Math.sin(az),Math.tan(pitch),-Math.cos(az)).normalize();
      }
      uniform.bikePresent.value=rider?.visible===false?0:1;
      water.position.set(camera.position.x,height-origin.y,camera.position.z);
      const waterActive=water.position.y<camera.position.y-.14;
      water.visible=waterActive;
      if(!renderer||ctx.disposed)return;
      const rebase=!ctx.oldOrigin.equals(origin);
      ctx.oldOrigin.copy(origin);
      const moved=(pass,d,max)=>rebase||time===0||dt===0||s<pass.lastS||s-pass.lastS>d||pass.aspect!==camera.aspect||
        pass.lastCam.distanceToSquared(camera.position)>max;
      const takeRoad=asphalt&&(moved(asphalt,2.8,8.1)||ctx.tick%(low?2:1)===0);
      const takeSea=waterActive&&(moved(sea,5.8,28.)||ctx.tick%(low?6:3)===0);
      ctx.tick++;
      if(!takeRoad&&!takeSea)return;
      const omit=new Set(bypass);
      // The neighbor's captured plane can be attached to the main scene
      // while this reflector is still preparing its own target. A mirror
      // sees the geometry and sky, never a reflected water plane from any
      // district. These root meshes are restored before the main pass.
      for(const o of scene.children)if(o.name==='planarWater')omit.add(o);
      if(takeRoad&&roadMaterial){
        scene.traverse(o=>{if(o.visible&&(o.material===roadMaterial||o.name==='riderShadow'))omit.add(o)});
      }
      const skip=[...omit],states=skip.map(o=>o.visible);
      const target=renderer.getRenderTarget(),autoClear=renderer.autoClear,scissorTest=renderer.getScissorTest();
      renderer.getViewport(viewport);renderer.getScissor(scissor);
      renderer.setScissorTest(false);renderer.autoClear=false;
      skip.forEach(o=>{o.visible=false;});
      try{
        if(takeRoad){
          if(rider?.position){
            const b=rider.position, pitch=rider.rotation?.x??0;
            shot(asphalt,camera,point.set(b.x,b.y+.02,b.z),Math.tan(pitch));
            asphalt.lastS=s;asphalt.lastCam.copy(camera.position);
          }else{
            shot(asphalt,camera,point.set(camera.position.x,camera.position.y-2.6,camera.position.z),0);
            asphalt.lastS=s;asphalt.lastCam.copy(camera.position);
          }
        }
        if(takeSea){
          shot(sea,camera,point.set(0,height-origin.y,0),0);
          sea.lastS=s;sea.lastCam.copy(camera.position);
        }
      }finally{
        skip.forEach((o,i)=>{o.visible=states[i]});
        renderer.setRenderTarget(target);renderer.setViewport(viewport);renderer.setScissor(scissor);
        renderer.setScissorTest(scissorTest);renderer.autoClear=autoClear;
      }
    },
    dispose(){
      if(ctx.disposed)return;ctx.disposed=true;
      [water,...procedural].forEach(o=>{o.removeFromParent();o.geometry.dispose();o.material.dispose();});
      viewData.forEach(m=>m.target.dispose());roadMaterial?.dispose();
    }
  };
}

export function skyLayer({THREE:T,scene,zone,low},mode){
  const raw=n=>new T.Color(n).convertLinearToSRGB();
  const weight={value:1},clock={value:0},storm={value:0},district={value:.65};
  const inherited=scene.children.find(o=>o.name==='continuous-zone-skydome')?.material?.uniforms;
  const palette=zone.palette;
  const uniforms={weight,clock,storm,district,
    sharedSky:inherited?.sky??{value:raw(palette.sky)},sharedFog:inherited?.haze??{value:raw(palette.fog)},
    sharedHorizon:inherited?.horizon??{value:raw(palette.horizon)}};
  const modes={night:0,storm:1,salt:2,wetland:3};
  const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader:'#define SCENE_MODE '+modes[mode]+'\n'+nGLSL+`
      varying vec3 ray;uniform float weight,clock,storm,district;uniform vec3 sharedSky,sharedFog,sharedHorizon;
      float ridge(float x,float k){
        float province=fb(vec2(x*.2,77.71+13.2*k));
        float scan=fb(vec2(x*.77,4.32+k*51.31));
        float spur=abs(n(vec2(x*1.539,2.17+k*3.31))-.5);
        float crags=n(vec2(x*5.44+k*5.1,.58))*.65+.35*n(vec2(x*14.31,49.7));
        float saddle=sin(x*1.36+4.8*k)*sin(x*.71+1.26);
        return -.024-.004*k+pow(max(0.,province),1.7)*.17+.101*scan+.055*saddle+.091*spur+.037*crags;
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 a=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
        float y=a.y;
        vec3 base=mix(sharedHorizon,sharedSky,smoothstep(-.04,.43,y));
        base=mix(sharedFog,base,smoothstep(-.065,.076,y));
        vec3 c=base;
        #if SCENE_MODE == 0
          vec3 moon=normalize(vec3(.355,.240,-1.));
          float r=length(d-moon),gap=.246+.061*sin(a.x*4.25+clock*.093)+.022*sin(a.x*11.-clock*.055);
          float y0=a.y-gap,north=n(vec2(a.x*12.12-clock*.097,1.18+.14*y0));
          float curtain=north*.51+.31*n(vec2(a.x*84.-clock*.119,y0*2.31))+.18*n(vec2(a.x*208.,y0*2.1));
          c=mix(vec3(.278,.341,.51),vec3(.036,.093,.229),smoothstep(.014,.217,y));
          c=mix(c,vec3(.008,.028,.108),smoothstep(.22,.56,y));
          float gleam=exp(-abs(y0+.043*(curtain-.51))*9.3)*smoothstep(-.11,.024,y0);
          gleam*=smoothstep(-.02,.155,y)*(.66+.34*sin(a.x*4.11+1.82));
          c+=mix(vec3(.034,.592,.428),vec3(.217,.089,.379),smoothstep(.043,.21,y0))*gleam*curtain;
          vec2 st=a*136.,cell=floor(st);
          vec2 xy=fract(st)-.18-.62*vec2(hash(cell+4.2),hash(cell+1.1));
          c+=vec3(.76,.81,.94)*(1.-smoothstep(.037,.094+length(fwidth(st))*.15,length(xy)))*smoothstep(.901,.999,hash(cell))*smoothstep(.042,.119,y);
          c+=vec3(.47,.628,.799)*(.35*exp(-r*11.1)+.51*exp(-r*44.3));
          c=mix(c,vec3(.852,.901,.965)*(.77+.25*fb(a*133.)),1.-smoothstep(.032,.034,r));
          float haze=fb(vec2(a.x*5.27+clock*.006,y*16.43)+.46*n(a*6.));
          c=mix(c,vec3(.208,.278,.412),.52*smoothstep(.47,.79,haze)*(1.-smoothstep(.009,.22,y)));
          for(int i=0;i<3;i++){
            float k=float(i),x=a.x*(8.37+k*3.91)+k*37.9;
            float h=ridge(x,k)+.017*(1.-k);
            float slope=-dFdx(h)/max(.00035,abs(dFdx(x)));
            float lee=fb(vec2((28.+k*3.)*a.x-a.y*7.1,a.y*37.1));
            float drift=fb(vec2(a.x*61.3+lee*3.4,a.y*53.3+lee));
            float rocks=lee*.75+drift*.25;
            vec3 shade=mix(vec3(.259,.335,.482),vec3(.071,.138,.251),k*.5);
            float moonward=smoothstep(-.38,.31,slope+.22*(drift-.44));
            vec3 face=shade*(.78+.26*moonward)+vec3(.023,.051,.072)*rocks;
            float snow=smoothstep(.081,.154,a.y+.073*(rocks-.46)+slope*.062)*smoothstep(.24,.73,rocks);
            vec3 ice=mix(vec3(.273,.399,.572),vec3(.548,.672,.838),moonward*.77+rocks*.23);
            vec3 shade2=mix(face,ice,snow*(.861-.165*k));
            c=mix(c,shade2,1.-smoothstep(h-.0024,h+.0027,y));
          }
        #elif SCENE_MODE == 1
          // Two squall lines crossing at different altitude, with a notch of
          // warm horizon light behind the distant buildings.
          float glow=exp(-pow((a.x+.32)*2.8,2.)-12.*abs(y-.056));
          vec2 p=vec2(a.x*2.81+clock*.011,y*6.19);
          float front=fb(p),roll=fb(p*1.71+vec2(front*.91,front+3.6));
          float rush=fb(p*4.84+vec2(-clock*.018,5.1));
          float cover=smoothstep(.20,.75,front*.44+roll*.44+rush*.14+y*.83-.44*glow+.19*(district-.69));
          vec3 under=vec3(.61,.72,.775)+.32*glow*vec3(1.,.579,.242);
          c=mix(under,vec3(.063,.124,.181),cover);
          float silver=smoothstep(.271,.604,roll)*(1.-smoothstep(.604,.85,roll));
          c+=vec3(.18,.196,.205)*silver*(.23+.77*glow);
          float shaft=fb(vec2(a.x*16.9+y*8.15+clock*.08,.54));
          c=mix(c,vec3(.38,.52,.58),(.51+.22*district)*smoothstep(.21,.79,shaft)*(1.-smoothstep(.021,.275,y)));
          c=mix(c,sharedFog,.96*(1.-smoothstep(-.017,.064,y)));
          c+=storm*vec3(.349,.47,.57)*exp(-3.38*pow(a.x-.32,2.))*(.52+.42*roll);
        #elif SCENE_MODE == 2
          // A light hot mirage above the brine; green and gold are suppressed
          // enough that warm crust and iron oxide parts read in the foreground.
          float rim=exp(-abs(y-.032)*17.);
          float sun=length(d-normalize(vec3(-.38,.24,-1.)));
          float ca=fb(vec2(a.x*4.51+clock*.002,y*14.));
          float ribbon=fb(vec2(a.x*2.7+clock*.003,y*32.));
          c=mix(vec3(.84,.839,.738),vec3(.35,.593,.691),smoothstep(-.075,.40,y));
          c+=vec3(.36,.303,.205)*exp(-sun*9.2);
          c+=vec3(.15,.109,.12)*rim*(.45+.55*ribbon);
          c=mix(c,vec3(.89,.858,.769),smoothstep(.50,.75,ca)*smoothstep(.07,.19,y)*.52);
          c=mix(c,vec3(.99,.954,.826),1.-smoothstep(.030,.034,sun));
        #else
          // Muted golden afternoon in the wetlands, with long streams of thin
          // high cloud rather than a repeated midday sun disc over the center.
          float sun=length(d-normalize(vec3(.59,.132,-1.)));
          float air=exp(-(a.x-.50)*(a.x-.5)*1.51-12.15*max(0.,y));
          float bars=fb(vec2(a.x*5.21+clock*.013,y*13.28));
          float rush=fb(vec2(a.x*8.4-clock*.004,y*20.51)+.44*bars);
          c=mix(vec3(.73,.764,.625)+air*vec3(.21,.141,.036),vec3(.329,.562,.576),smoothstep(-.05,.49,y));
          c=mix(c,vec3(.69,.705,.612)+.14*rush,smoothstep(.39,.69,bars*.64+rush*.36)*smoothstep(.026,.185,y)*.71);
          c+=vec3(.28,.25,.11)*exp(-sun*10.5);
          c=mix(c,vec3(.963,.917,.724),1.-smoothstep(.024,.027,sun));
        #endif
        gl_FragColor=vec4(mix(base,c,smoothstep(.27,.91,weight)),1.);
      }`});
  const node=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  node.name=mode+' sky';node.frustumCulled=false;node.renderOrder=-101;
  scene.add(node);
  return {update(frame,flash=0,severity=.65){clock.value=frame.time;weight.value=frame.weight??1;storm.value=flash;district.value=severity},
    dispose(){node.removeFromParent();node.geometry.dispose();mat.dispose()}};
}

export function nightRoad({THREE:T,zone},sites=[]){
  const uniforms={absolute:{value:new T.Vector3()},bike:{value:new T.Vector3()},facing:{value:new T.Vector2(0,-1)},
    from:{value:zone.t0??0},span:{value:zone.length},haze:{value:new T.Color(zone.palette.fog).convertLinearToSRGB()},
    lampGain:{value:1},lit:{value:1},
    precinct:{value:Array.from({length:4},()=>new T.Vector4(-900,0,0,5))}};
  const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec2 routeXY;
      attribute float worldS;
      varying vec3 wp;varying vec2 track;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;track=vec2(routeXY.x,worldS);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:nGLSL+`
      uniform vec3 absolute,bike,haze;
      uniform vec2 facing;
      uniform float from,span,lampGain,lit;uniform vec4 precinct[4];
      varying vec3 wp;varying vec2 track;
      void main(){
        float d=distance(cameraPosition,wp),s=track.y-from,x=track.x;
        vec2 spot=exactGrain(wp.xz,absolute.xz)*48.7;
        float grain=mix(.49,n(spot),1.-smoothstep(.53,3.12,length(fwidth(spot)))),nearFade=1.-smoothstep(56.,111.,d);
        float base=fb(track*vec2(1.34,.233));
        float rut=1.-smoothstep(.16,.67,abs(abs(x)-1.625+.231*base));
        vec3 c=mix(vec3(.085,.109,.166),vec3(.194,.238,.307),base*.73+grain*.27)*(1.-.22*rut);
        c+=.037*nearFade*(grain-.45);
        float lamp=mod(s-9.+29.,58.)-29.;
        float sign=mod(floor((s-9.+29.)/58.),2.)>.5?1.:-1.;
        vec2 q=vec2((x-sign*3.61)*.745,lamp*.81);
        c+=vec3(.987,.598,.294)*exp(-.041*dot(q,q))*(.46+.54*base)*lampGain;
        // The canopy and glazed room shine toward the highway. Each warm
        // patch follows a surveyed lamp in the modeled stop, not the rider.
        for(int i=0;i<4;i++){
          vec4 lampSite=precinct[i];
          if(lampSite.z>.002){
            float zTo=s-lampSite.x,xTo=x-lampSite.y;
            vec2 apronAxis=vec2(xTo*.327,zTo/max(4.,lampSite.w));
            float spine=dot(apronAxis,apronAxis);
            float apron=exp(-spine*.44)/(1.+spine*.39);
            float streak=exp(-abs(xTo)*1.07-abs(zTo)*.168);
            float treadShade=(.83+.18*base)*(1.-.15*rut);
            c+=vec3(.877,.449,.167)*lampSite.z*(apron*treadShade+.49*streak)*(.79+.21*grain);
          }
        }
        vec2 r=wp.xz-bike.xz;
        float f=dot(r,facing),edge=abs(dot(r,vec2(facing.y,-facing.x)));
        float ahead=max(0.,f), lens=.29+.076*ahead;
        float offAxis=edge/max(.08,lens);
        float feather=exp(-.42*offAxis*offAxis);
        float physicalThrow=smoothstep(.68,2.87,f)*(1.-smoothstep(14.5,38.5,f))/
          (1.+.0125*ahead+.00134*ahead*ahead);
        // Let asphalt grain and the amber highway pools stay legible
        // underneath the headlight; retain a soft, readable path ahead.
        c+=vec3(.386,.442,.481)*feather*physicalThrow*(.56+.30*base+.14*grain)*lit;
        c+=vec3(.308,.029,.009)*exp(-dot(r,r)*.721)*(1.-smoothstep(-.86,0.,f))*lit;
        float arriving=smoothstep(0.,114.+21.*base,s);
        vec3 old=vec3(.367,.315,.271)*(.87+.31*base)+.037*grain;
        c=mix(old,c,arriving);
        float fallingSnow=smoothstep(span-147.,span+.21,s);
        float shoulders=smoothstep(3.12,4.7,abs(x));
        vec3 lower=mix(vec3(.448,.560,.688),vec3(.752,.837,.921),.23+.55*shoulders+.13*base)+.032*grain;
        c=mix(c,lower,fallingSnow*.92);
        gl_FragColor=vec4(mix(c,haze,1.-exp(-pow(d*.0019,1.69))),1.);
      }
    `});
  material.userData.keepAcrossChunks=true;
  return {material,update({rider,origin,s}){
    uniforms.absolute.value.copy(origin);
    if(rider?.position){
      uniforms.bike.value.copy(rider.position);
      const a=rider.rotation?.y??0;
      uniforms.facing.value.set(-Math.sin(a),-Math.cos(a));
    }
    uniforms.lampGain.value=.79+.11*Math.sin(s*.017);
    let n=0;
    for(const lamp of sites){
      if(Math.abs(lamp[0]-s)>115)continue;
      uniforms.precinct.value[n++].set(...lamp);
      if(n>=4)break;
    }
    while(n<4)uniforms.precinct.value[n++].set(-900,0,0,5);
    uniforms.lit.value=rider?.visible===false?0:1;
  },dispose(){material.dispose()}};
}

// Discrete low curling fog bands. Each billboard is anchored in absolute
// coordinates before converting to the current floating origin. Rebuilding a
// chunk or shifting the origin cannot make the smoke move with the camera.
export function channelMist({THREE:T,scene,low,zone},opts={}){
  const count=low?34:63, span=1337;
  const ins=new T.InstancedBufferGeometry();
  ins.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));ins.setIndex([0,1,2,0,2,3]);
  const points=new Float32Array(count*4);
  for(let j=0;j<count;j++){
    points[j*4]=wind(j,28);points[j*4+1]=wind(j,73);points[j*4+2]=wind(j,33);points[j*4+3]=wind(j,71);
  }
  ins.setAttribute('seed',new T.InstancedBufferAttribute(points,4));ins.instanceCount=count;
  const uni={
    origin:{value:new T.Vector3()},clock:{value:0},level:{value:(zone.waterLevel??0)+.61},
    opacity:{value:opts.amount??.68}, hue:{value:new T.Color(opts.hue??0xa9bcab).convertLinearToSRGB()},
    stretch:{value:span},zoneFrom:{value:zone.t0??0},zoneLen:{value:zone.length},depthHint:{value:opts.depth??69}
  };
  const mat=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 seed;
      uniform vec3 origin;uniform float clock,level,stretch,zoneFrom,zoneLen,depthHint;
      varying vec3 p;varying vec2 uv0;varying float alpha,key;
      void main(){
        vec3 eye=cameraPosition+origin;
        float x=eye.x+mod(seed.x*stretch+.36*clock-eye.x,stretch)-stretch*.5;
        float z=eye.z+mod(seed.z*stretch-.16*clock-eye.z,stretch)-stretch*.96;
        float y=level+(seed.y-.45)*(1.4+.62*sin(seed.w*19.1));
        vec4 mv=viewMatrix*vec4(vec3(x,y,z)-origin,1.);
        float d=-mv.z;
        float rx=77.+171.*seed.w,ry=1.2+3.63*seed.y+d*.0038;
        uv0=position.xy;key=seed.w;
        float s=-z-zoneFrom;
        alpha=smoothstep(depthHint,depthHint+67.,d)*(1.-smoothstep(490.,1010.,d))*
          smoothstep(-490.,70.,s)*(1.-smoothstep(zoneLen-10.,zoneLen+590.,s));
        mv.xy+=vec2(position.x*rx,position.y*ry+(.31*sin(position.x*7.7+seed.y*27.1))*ry);
        p=vec3(x,y,z);gl_Position=projectionMatrix*mv;
      }`,fragmentShader:nGLSL+`
      uniform float clock,opacity;uniform vec3 hue;
      varying vec3 p;varying vec2 uv0;varying float alpha,key;
      void main(){
        if(alpha<.006)discard;
        float soft=(1.-smoothstep(.35,1.,abs(uv0.x)))*(1.-smoothstep(.17,1.,abs(uv0.y)));
        float curl=fb(vec2(uv0.x*2.89-clock*.027+key*2.31,uv0.y*1.18+key));
        float mist=soft*alpha*opacity*.111*(.23+.77*smoothstep(.2,.78,curl));
        gl_FragColor=vec4(hue*(.9+.1*curl),mist);
      }`});
  const model=new T.Mesh(ins,mat);model.frustumCulled=false;model.renderOrder=5;
  scene.add(model);model.name='localized lingering estuary fog';
  return {update(frame){
    uni.origin.value.copy(frame.origin);uni.clock.value=frame.time;
    uni.opacity.value=(opts.amount??.68)*(.76+.24*Math.sin(frame.s*.00139+Math.sin(frame.time*.014)));
  },dispose(){model.removeFromParent();ins.dispose();mat.dispose()}};
}

// Find both sides of any channel in the cross-section, rather than guessing
// that the first water crossing is the only bank. Rooted details stay onshore.
export function shorePoints(ground,u,y,f,x0=9.4,x1=60,step=5.1){
  const out=[];let x=x0,a=ground(u,f*x).y-y;
  for(let z=x+step;z<=x1;z+=step){
    const b=ground(u,f*z).y-y;
    if(a*b<0){
      let l=x,h=z,left=a;
      for(let k=0;k<6;k++){
        const m=(l+h)*.5,c=ground(u,f*m).y-y;
        if(c*left>=0){l=m;left=c;}else h=m;
      }
      out.push({x:f*(l+h)*.5,land:a>0?-f:f});
    }
    x=z;a=b;
  }
  return out;
}

// Water birds are real 3D silhouettes with tapered jointed swept wings. A
// flock belongs to a world locality; it never rides on the viewing frustum.
export function marshFlock({THREE:T,scene,low,zone}){
  const count=low?10:18;
  const geo=new T.InstancedBufferGeometry();
  // centre of chest, neck/head, tail, then two sets of wing root/wrist/wingtip
  const coords=[
    0,.02,-.26, .0,.066,-.58, .0,.082,-.72, 0,-.034,.38,
    -.112,.015,-.17, -.112,-.034,.248, .112,.015,-.17, .112,-.034,.248,
    -.43,.02,-.267,-.52,.008,.091,-1.10,.008,-.041,
    .43,.02,-.267,.52,.008,.091,1.10,.008,-.041,
    0,-.068,.19,0,.074,.284
  ];
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setIndex([0,1,4,0,6,1,1,2,4,1,6,2,0,4,14,0,14,6,4,5,14,6,14,7,5,3,14,7,14,3,5,15,3,7,3,15,
    4,8,9,4,9,5,9,8,10,6,12,11,6,7,12,12,13,11]);
  const arr=new Float32Array(count*4);
  for(let i=0;i<count;i++)for(let j=0;j<4;j++)arr[i*4+j]=wind(i,j+446);
  geo.setAttribute('seed',new T.InstancedBufferAttribute(arr,4));geo.instanceCount=count;
  const u={anchor:{value:new T.Vector3()},clock:{value:0},tint:{value:new T.Color(0xc8c4a3).convertLinearToSRGB()},strength:{value:0},turn:{value:0}};
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`
    attribute vec4 seed;
    uniform vec3 anchor;
    uniform float clock,turn;
    varying vec3 pos;varying vec2 wing;
    void main(){
      vec3 q=position*(.69+.47*seed.x);
      float angle=4.6*clock+seed.y*13.8+seed.w*2.;
      float hinge=sin(angle)*abs(q.x)*.72;
      q.y+=hinge*(.81+.16*cos(clock*.49+seed.w*12.));
      q.z+=q.x*q.x*.21*max(.0,cos(angle));
      wing=vec2(hinge,abs(position.x));
      float a=turn+sin(clock*.27+seed.x*3.)*.52+(seed.w-.51)*.19;
      q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
      float flap=.89*sin(clock*.74+seed.z*6.63),drift=.86*sin(seed.z*4.31+clock*.29);
      vec3 offset=vec3((seed.x-.5)*31.+flap,(seed.w-.5)*5.6+.21*drift,(seed.z-.5)*20.+flap*1.27);
      pos=anchor+q+offset;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,fragmentShader:`
    uniform vec3 tint;
    uniform float strength;
    varying vec3 pos;varying vec2 wing;
    void main(){
      float d=distance(pos,cameraPosition);
      float dissolve=fract(sin(dot(gl_FragCoord.xy,vec2(25.12,37.33)))*9182.129);
      if(dissolve>strength)discard;
      vec3 c=mix(vec3(.084,.128,.131),tint,clamp(.56-.31*wing.y+.71*wing.x,.08,.72));
      c=mix(c,vec3(.525,.615,.583),smoothstep(88.,356.,d));
      gl_FragColor=vec4(c,1.);
    }`});
  const group=new T.Mesh(geo,mat);group.frustumCulled=false;group.name='reeding waterbird flock';
  scene.add(group);let token=Number.NaN,wx=0,wz=0,wy=0;
  return {update({origin,s,time}){
    const step=1163,k=Math.floor(s/step),focus=k*step+474+(wind(k,34)-.5)*137,delta=focus-s;
    if(k!==token){
      token=k;
      const course=wind(k,19)>.47?-1:1, world=(zone.t0??0)+focus;
      const noise=(w,salt)=>routeNoise(world,w,zone.seed^salt);
      const x=(zone.curvature??1)*(104*noise(2837,11137)+37*noise(687,9127)+10.1*noise(187,6193)+2.4*noise(69,7003));
      const pose=zone.module?.roadShape?.({s:focus,nominal:{x,y:0,w:zone.halfWidth},zone});
      wx=(pose?.x??x)+course*(36+wind(k,22)*74);
      wy=(zone.waterLevel??0)+12+wind(k,65)*13.61;
      wz=-world;
    }
    const d=Math.sin(time*.048+wind(k,15)*6.28)*18.9;
    const attack=3.3+wind(k,578)*3.08;
    u.clock.value=time;
    u.turn.value=attack;
    u.anchor.value.set(wx-origin.x+Math.sin(attack)*d*2.27,wy-origin.y+.29*d,wz-origin.z-Math.cos(attack)*d*2.27);
    u.strength.value=smooth(36,85,delta)*(1-smooth(572,650,delta));
    group.visible=u.strength.value>.002&&wind(k,894)>.25;
  },dispose(){group.removeFromParent();geo.dispose();mat.dispose()}};
}

export function saltPavement({THREE:T,zone}){
  const uniforms={haze:{value:new T.Color(zone.palette.fog).convertLinearToSRGB()},fromZ:{value:0},
    roadTint:{value:new T.Color(zone.palette.asphalt).convertLinearToSRGB()},from:{value:zone.t0??0},span:{value:zone.length}};
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute float worldS;attribute vec2 routeXY;
      varying vec3 wp;varying vec2 loc;varying float vEdge;
      void main(){loc=vec2(routeXY.x,worldS);vEdge=uv.x;
        wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
    `,fragmentShader:nGLSL+`
      uniform vec3 haze,roadTint;uniform float fromZ,from,span;
      varying vec3 wp;varying vec2 loc;varying float vEdge;
      void main(){
        float d=length(wp-cameraPosition);
        float far=1.-smoothstep(20.,101.,d);
        float mass=fb(loc*vec2(2.61,.44));
        vec2 spot=exactGrain(vec2(loc.x,-wp.z),vec2(.0,fromZ))*vec2(28.1,34.7);
        float fade=1.-smoothstep(.39,2.77,length(fwidth(spot)));
        float fine=n(spot), grit=mix(.52,fine,fade);
        float tread=exp(-pow((abs(loc.x)-2.19+mass*.13)*2.31,2.));
        float film=.82+.187*mass+(grit-.55)*far*.33;
        vec3 slate=roadTint*film*(1.-.136*tread);
        vec2 block=loc*vec2(.43,.12);
        float variance=hash(floor(block)+42.8);
        vec2 r=abs(fract(block)-.5);
        float fix=max(r.x-.035,r.y);
        slate*=1.-smoothstep(.638,.957,variance)*far*(.137*(1.-smoothstep(.35,.43,fix))+.18*(1.-smoothstep(.015,.036,abs(fix-.41))));
        float wisps=fb(loc*vec2(1.91,1.51));
        float shore=2.*abs(vEdge-.5);
        float chalk=smoothstep(.813,.97,shore+.093*mass+.059*n(loc*.34))*smoothstep(.302,.712,wisps);
        float spill=smoothstep(.57,.786,mass)*smoothstep(.86,.994,shore)*(.42+.58*grit);
        vec3 salt=mix(vec3(.683,.643,.589),vec3(.914,.879,.827),tread*.13+wisps*.51+grit*.36);
        vec3 c=mix(slate,salt,clamp(chalk*.64+spill*.58,0.,.94));
        float along=loc.y-from;
        float fadeIn=smoothstep(1.,122.+26.*mass,along);
        vec3 darkPave=vec3(.302,.286,.277)*(.91+.31*mass)+.034*grit;
        c=mix(darkPave,c,fadeIn);
        float outfade=smoothstep(span-148.,span+.04,along);
        vec3 grassy=vec3(.356,.369,.337)*(.86+.25*mass)+.052*grit;
        c=mix(c,grassy,outfade);
        gl_FragColor=vec4(mix(c,haze,1.-exp(-pow(d*.0011,1.62))),1.);
      }`});
  mat.userData.keepAcrossChunks=true;
  return {material:mat,update({origin}){uniforms.fromZ.value=-origin.z;},dispose(){mat.dispose()}};
}
