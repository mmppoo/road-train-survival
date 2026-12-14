// Re-project just the flooded triangles of the actual player ground onto
// the water datum. Bathymetry is then exact at every muddy shoreline, even
// where several channels split. Do not replace the native mirror pass.
export function shallows(ctx){
 const {group,THREE:T,atlasUniforms,anchor}=ctx;
 const pts=[],depth=[],st=[],idx=[];
 for(const o of group.children){
  if(o.name!=='route-ground')continue;
  const a=o.geometry.attributes,g=o.geometry.index.array;
  const index=new Map();
  function add(i){
   let j=index.get(i);
   if(j===undefined){
    j=pts.length/3;index.set(i,j);
    const x=a.position.getX(i);
    pts.push(x,.027-anchor.y,a.position.getZ(i));
    depth.push(-a.worldHeight.getX(i));
    st.push(x+anchor.x,a.routeS.getX(i));
   }
   idx.push(j);
  }
  for(let i=0;i<g.length;i+=3){
   const m=g[i],n=g[i+1],p=g[i+2];
   if(Math.abs(a.routeXY.getX(m))>151)continue;
   const x=a.worldHeight.getX(m),y=a.worldHeight.getX(n),z=a.worldHeight.getX(p);
   if(Math.min(x,y,z)>.03||Math.max(x,y,z)<-2.21)continue;
   add(m);add(n);add(p);
  }
 }
 if(!idx.length)return;
 const g=new T.BufferGeometry();
 for(const [name,data,n] of [['position',pts,3],['bed',depth,1],['st',st,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.setIndex(idx);
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{clock:atlasUniforms?.stamp??{value:0}},
  vertexShader:`varying vec2 q; varying float h; varying float range;
   attribute vec2 st; attribute float bed;
   void main(){
    q=st;h=bed;
    vec4 v=modelViewMatrix*vec4(position,1.);
    range=-v.z;gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`varying vec2 q; varying float h; varying float range;
   uniform float clock;
   void main(){
    if(h<0.||h>2.2||range>195.)discard;
    float run=sin(q.x*2.74+.3*q.y)*cos(q.y*2.53)-.43*cos(2.71*q.x-2.34*q.y);
    float tide=.5+.5*sin(7.4*q.y+q.x*1.7+run*2.7+clock*1.8);
    float silt=.49+.32*sin(.39*q.x+.17*q.y+run*.26)+.19*cos(.68*q.x-.31*q.y);
    vec3 wet=mix(vec3(.24,.24,.124),vec3(.644,.535,.296),silt);
    vec3 reeds=mix(vec3(.245,.328,.194),vec3(.351,.496,.398),silt);
    vec3 col=mix(wet,reeds,smoothstep(.07,.81,h+run*.19));
    float rim=1.-smoothstep(.02,.117,abs(h-.13+.036*tide));
    col+=rim*(.18+.25*tide)+tide*.057;
    float alpha=(1.-smoothstep(.14,2.1,h+.26*run))*(.78-.2*tide)*(1.-smoothstep(77.,195.,range));
    alpha*=smoothstep(.0,29.,q.y)*(1.-smoothstep(107908.,108000.,q.y));
    gl_FragColor=vec4(col,alpha);
   }`
 });
 const mesh=new T.Mesh(g,mat);mesh.name='fen / silty littoral';mesh.renderOrder=2;
 group.add(mesh);
}
