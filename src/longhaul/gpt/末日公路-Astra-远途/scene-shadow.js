// Bounded world-space sun occlusion for the chase-camera corridor. The proxy
// render never changes game-scene visibility or loads reflection/weather passes.
// Opaque geometry is reused; no extra copies of per-district buffers are made.
export const shadowGLSL=`
uniform sampler2D reliefDepth;
uniform mat4 reliefMatrix;
uniform vec2 reliefState;
float rideSun(vec3 point,vec3 normal,vec3 direction){
  if(reliefState.x<.005)return 1.;
  vec3 q=(reliefMatrix*vec4(point+normal*.067,1.)).xyz*.5+.5;
  vec2 edge=min(q.xy,1.-q.xy);
  float bound=smoothstep(.025,.14,min(edge.x,edge.y))*smoothstep(.002,.067,q.z)*(1.-smoothstep(.93,.997,q.z));
  if(bound<.001)return 1.;
  float limit=q.z-(.00127+.00125*(1.-abs(dot(normal,direction))));
  float stepM=reliefState.y;
  float w=.30*step(limit,texture2D(reliefDepth,q.xy).r);
  w+=.175*step(limit,texture2D(reliefDepth,q.xy+vec2(1.7,.42)*stepM).r);
  w+=.175*step(limit,texture2D(reliefDepth,q.xy+vec2(-1.7,-.42)*stepM).r);
  w+=.175*step(limit,texture2D(reliefDepth,q.xy+vec2(-.38,1.61)*stepM).r);
  w+=.175*step(limit,texture2D(reliefDepth,q.xy+vec2(.38,-1.61)*stepM).r);
  return 1.-(1.-w)*reliefState.x*bound;
}`;

const strength={coast:0,night:.58,snow:.72,rain:.29,wasteland:.87,city:.71,mines:.88,volcanic:.65,salt:.70,wetland:.64,forest:.91,upland:.93,cyberpunk:.47,alien:.81,otherworld:.88};
export function makeReliefDepth(T,renderer,look,low){
  const size=low?512:1024,source=new T.Scene(),view=new T.OrthographicCamera(-49,49,43,-43,.5,237);
  const frame=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,
    generateMipmaps:false,depthBuffer:true,stencilBuffer:false});
  frame.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
  frame.depthTexture.minFilter=frame.depthTexture.magFilter=T.NearestFilter;
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide});
  const cache=new WeakMap(),leafDepth=new WeakMap(),lookAt=new T.Vector3(),dir=new T.Vector3(),oldDir=new T.Vector3();
  const texel=98/size;
  let priorBasis=NaN,last=NaN,renders=0,casterCount=0;
  look.uniforms.reliefDepth.value=frame.depthTexture;
  function set(a,b,t,s,pivot,origin,tiles,force){
    const span=(strength[a.id]??.7)*(1-t)+(strength[b.id]??.7)*t;
    look.uniforms.reliefState.value.set(span,1/size);
    if(span<.004)return;
    dir.copy(look.uniforms.lightDir.value);
    if(dir.y<.27)dir.set(dir.x,.27,dir.z).normalize();
    if(!force&&Math.abs(last-s)<(low?2.45:1.45)&&priorBasis===origin.z&&dir.distanceToSquared(oldDir)<.00018)return;
    last=s;priorBasis=origin.z;oldDir.copy(dir);
    const center=lookAt.set(pivot.x-origin.x,pivot.y-origin.y,-s-17-origin.z);
    view.position.copy(center).addScaledVector(dir,94);
    view.lookAt(center);view.updateMatrixWorld(true);
    // Snap the light's cross-section to a slightly undersampled position
    // in light space, keeping grounded silhouettes from shimmering.
    const right=new T.Vector3().setFromMatrixColumn(view.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(view.matrixWorld,1);
    const qx=right.dot(view.position),qy=up.dot(view.position),dX=Math.round(qx/texel)*texel-qx,dY=Math.round(qy/texel)*texel-qy;
    view.position.addScaledVector(right,dX).addScaledVector(up,dY);
    view.updateMatrixWorld(true);
    look.uniforms.reliefMatrix.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    source.clear();casterCount=0;
    for(const tile of tiles){
      if(tile.globalStart+tile.length<s-113||tile.globalStart>s+161||tile.zone.id==='coast')continue;
      tile.group.updateMatrixWorld(true);
      tile.group.traverse(o=>{
        if(!o.isMesh||!o.visible||!o.geometry?.attributes.position||!o.material||Array.isArray(o.material))return;
        const m=o.material,n=(o.name+' '+m.name).toLowerCase();
        if(m.transparent||!m.depthWrite||/(?:route-lane|skydome|streak|mist|spray|volume|smoke|water|wet reflection|ground-contact|contact shadow|shadow patch|riderfoot)/.test(n))return;
        // Thin materials with a real atlas cutout use the underlying solid
        // trunks/frames, rather than projecting a rectangular card.
        if((m.alphaTest>0&&!o.userData.fieldAlphaCaster)||m.uniforms?.art||m.uniforms?.atlas||o.geometry.attributes.flex)return;
        if(o.geometry.attributes.position.count<8)return;
        let proxy=cache.get(o);
        if(!proxy){
          let cast=depth;
          if(o.userData.fieldAlphaCaster&&m.map){
            if(!leafDepth.has(m))leafDepth.set(m,new T.MeshDepthMaterial({side:T.DoubleSide,map:m.map,alphaTest:m.alphaTest}));
            cast=leafDepth.get(m);
          }
          proxy=o.isInstancedMesh?new T.InstancedMesh(o.geometry,cast,o.count):new T.Mesh(o.geometry,cast);
          if(o.isInstancedMesh){proxy.instanceMatrix=o.instanceMatrix;proxy.boundingSphere=o.boundingSphere;proxy.boundingBox=o.boundingBox;}
          proxy.matrixAutoUpdate=false;proxy.frustumCulled=o.frustumCulled;cache.set(o,proxy);
        }
        proxy.matrix.copy(o.matrixWorld);proxy.matrixWorldNeedsUpdate=true;source.add(proxy);casterCount++;
      });
    }
    const target=renderer.getRenderTarget();
    renderer.setRenderTarget(frame);renderer.clear();renderer.render(source,view);renderer.setRenderTarget(target);
    // The live scene owns these meshes. Drop proxy references before geometry
    // eviction; the weak map does not make discarded chunk records live longer.
    source.clear();renders++;
  }
  return {set,stats:()=>({renders,casters:casterCount}),reset(){last=NaN;look.uniforms.reliefState.value.x=0;}};
}
