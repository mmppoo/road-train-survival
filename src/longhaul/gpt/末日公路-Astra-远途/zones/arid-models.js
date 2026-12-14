// Geometry and aged surfaces shared only by the two dry long-route regions.
// Nothing is fetched or copied per kilometre. Cluster shape, orientation and weathering are seeded.
const TAU=Math.PI*2;
const phases={stone:0,oxide:1,concrete:2,vegetation:3,glass:4,light:5,basalt:6,sheet:7,evaporite:8,talus:9};
const mats=[
 [.96,0],[.8,.24],[.91,0],[.97,0],[.245,.42],[.7,0],[.94,.075],[.79,.22],[.995,0],[.982,0]
];
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function mixGround(a,b,w){
 const r=Math.round(lerp(a>>16&255,b>>16&255,w)),g=Math.round(lerp(a>>8&255,b>>8&255,w)),bl=Math.round(lerp(a&255,b&255,w));
 return (r<<16)|(g<<8)|bl;
}
export const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const part=(ranges,s)=>{
 let index=0;while(index+1<ranges.length&&s>=ranges[index+1][0])index++;
 if(index===0)return {index,current:ranges[0],previous:ranges[0],blend:1};
 const r=ranges[index],p=ranges[index-1];
 return {index,current:r,previous:p,blend:ease(r[0],r[0]+(r[4]??2100),s)};
};
export const varying=(range,field)=>lerp(range.previous[field],range.current[field],range.blend);
export function frame(T,o,yaw=0,roll=0){
 const sa=Math.sin(yaw),ca=Math.cos(yaw),sr=Math.sin(roll),cr=Math.cos(roll);
 return (x,y,z)=>{const a=x*cr-y*sr,b=x*sr+y*cr;return new T.Vector3(o.x+a*ca+z*sa,o.y+b,o.z+z*ca-a*sa);};
}
function surface(T,k,anchor,groundOrigin){
 const [roughness,metalness]=mats[k],earth=k===0||k===6||k===8||k===9;
 const m=k===5?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide});
 if(k===8){m.emissive.setHex(0xaf9b78);m.emissiveIntensity=.12;}
 if(k>2&&k!==6&&k!==7&&k!==8&&k!==9)return m;
 m.customProgramCacheKey=()=>`arid-detail:${k}`;
 m.onBeforeCompile=shader=>{
  shader.uniforms.aridOrigin={value:anchor};
  if(earth)shader.uniforms.aridGroundOrigin={value:groundOrigin};
  shader.vertexShader='varying vec3 aridXYZ,aridUp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n aridXYZ=position; aridUp=normal;');
  shader.fragmentShader=`varying vec3 aridXYZ,aridUp;
  uniform vec3 aridOrigin;
  ${earth?"uniform vec3 aridGroundOrigin;":""}
  float aridH(vec3 p){vec3 s=fract(p*vec3(.1031,.1030,.0973));s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);}
  float aridN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(aridH(i),aridH(i+vec3(1.,0.,0.)),f.x),mix(aridH(i+vec3(0.,1.,0.)),aridH(i+vec3(1.,1.,0.)),f.x),f.y),
               mix(mix(aridH(i+vec3(0.,0.,1.)),aridH(i+vec3(1.,0.,1.)),f.x),mix(aridH(i+vec3(0.,1.,1.)),aridH(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 t=aridXYZ,nA=normalize(aridUp),worldA=t+aridOrigin;
 vec3 geo=${earth?'t+aridGroundOrigin':'t'};
 float z=length(fwidth(t)),aa=1.-smoothstep(.06,.4,z);
 float fine=aa*(aridN(geo*18.)-.5),slopeA=1.-abs(nA.y);
 float a=aridN(geo*${k===0?'.33':k===1?'1.15':k===6?'.59':'.84'}),b=aridN(worldA*.088+a*.43);
 ${k===0?`float run=aridN(vec3(worldA.x*.71,worldA.y*.067,worldA.z*.62));
 float bed=fract(worldA.y*.54+b*1.28+a*.32)+.018*fine;
 float smallBed=fract(worldA.y*1.91+b*.44+a*.39);
 float breakoff=smoothstep(.56,.79,run+.11*a)*slopeA;
 float bleed=(1.-smoothstep(.2,.46,smallBed))*smoothstep(.42,.67,b);
 diffuseColor.rgb*=.665+.16*smoothstep(.07,.23,bed)+.30*a+.14*b+.186*fine+.26*run-.10*breakoff-.11*bleed;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.734,.961,1.34),breakoff*.58);
 diffuseColor.rgb+=vec3(.039,.015,.006)*smoothstep(.41,.79,b)*slopeA;`:k===1?`float streak=aridN(vec3(worldA.x*3.8,t.y*.18,worldA.z*3.89));
 float fall=smoothstep(.35,.79,streak)*slopeA;
 float eaten=smoothstep(.42,.75,a+b*.36+fall*.15);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.29+vec3(.070,.019,.005),eaten*.81);
 diffuseColor.rgb*=.935+.21*fine-.13*fall;
 diffuseColor.rgb+=vec3(.125,.089,.068)*aa*smoothstep(.66,.83,aridN(t*8.31))*(1.-eaten)*.6;`:k===6?`vec3 shifted=geo+vec3(a*.64,b*.51,a*.13);
 float pores=aridN(shifted*vec3(5.13,8.2,6.5));
 float crisp=1.-smoothstep(.083,.42,z);
 float nacre=aridN(vec3(worldA.x*.71,worldA.y*.20,worldA.z*.77));
 float cells=pow(aridN(shifted*1.55),1.9);
 vec3 knot=geo+vec3(nacre*.32,a*.46,b*.63)+vec3(.11,.07,.19)*aridN(geo*1.65);
 float strike=fract(knot.x*.72+knot.z*.572+knot.y*.41);
 float slip=fract(knot.y*.67-knot.z*.51+knot.x*.23);
 float joint=min(strike,1.-strike),split=min(slip,1.-slip);
 float yawn=(1.-smoothstep(.011,.059+fwidth(joint)*.5,joint))*smoothstep(.38,.54,nacre+b*.12);
 yawn=max(yawn,(1.-smoothstep(.007,.042+fwidth(split)*.5,split))*smoothstep(.52,.72,pores*.31+b*.64));
 float ash=(1.-slopeA)*smoothstep(.32,.69,b*.71+a*.42)*(1.-.66*yawn);
 float plate=smoothstep(.45,.71,nacre)*(1.-ash);
 diffuseColor.rgb*=.66+.20*a+.24*nacre+.28*cells-.29*crisp*smoothstep(.63,.82,pores);
 diffuseColor.rgb*=1.-yawn*(.26+.35*slopeA);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.61,.735,.94)+vec3(.019,.022,.028),plate*.67);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.96+vec3(.065,.063,.075),ash*.68);
 diffuseColor.rgb+=vec3(.034,.027,.023)*(1.-smoothstep(.021,.063,abs(joint-.095)))*smoothstep(.54,.72,nacre)*crisp;
 `:k===7?`float weave=sin(28.1*(t.x+.114*t.z)+1.29*aridN(t*.38));
 float rub=aridN(vec3(t.x*4.66,t.y*.79,t.z*2.19));
 float rot=smoothstep(.47,.77,a+b*.23+.21*rub);
 vec3 zinc=diffuseColor.rgb*(.71+.29*weave)+vec3(.093,.091,.081)*(.2+.8*rub);
 vec3 rust=diffuseColor.rgb*.31+vec3(.085,.027,.011)+.13*fine;
 diffuseColor.rgb=mix(zinc,rust,rot*.83);
 diffuseColor.rgb*=.881+.27*aridN(t*8.6)+.27*fine;
 `:k===8?`float powder=aridN(vec3(worldA.x*.391,worldA.y*.49,worldA.z*.654));
 float intermix=aridN(vec3(geo.x*.62,geo.z*.41,geo.x*.17));
 float stress=abs(fract(worldA.x*1.14+geo.z*.37+powder*.36+a*.18)-.5);
 float trickle=aridN(geo*.93+b*.34);
 float split=(1.-smoothstep(.016,.044+fwidth(stress)*.32,stress))*smoothstep(.35,.78,intermix);
 float crystal=smoothstep(.52,.79,aridN(geo*12.41))*(1.-smoothstep(.09,.45,z));
 diffuseColor.rgb*=.99+.22*powder+.17*trickle-.13*split+.17*fine;
 diffuseColor.rgb+=vec3(.104,.092,.072)*crystal;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.83+vec3(.017,.010,.014),smoothstep(.384,.66,1.-powder)*.51);
 `:k===9?`float strata=aridN(vec3(worldA.x*.215,worldA.y*.35,worldA.z*.294));
 float rivulet=aridN(vec3(worldA.x*.88+worldA.y*.49,worldA.z*.68-worldA.y*.76,worldA.y*.061));
 float sand=aridN(geo*vec3(3.15,2.71,3.17));
 float gravel=aridN(geo*vec3(7.44,5.14,8.31));
 float clean=smoothstep(.49,.75,rivulet)*slopeA;
 diffuseColor.rgb*=.744+.29*strata+.24*sand+.182*fine-.161*clean;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,.65,.78)+vec3(.031,.017,.013),clean*.55);
 diffuseColor.rgb+=vec3(.064,.042,.028)*aa*smoothstep(.58,.81,gravel);
 `:`float mortar=aridN(vec3(worldA.x*2.13,worldA.y*.37,worldA.z*2.74));
 float stain=smoothstep(.46,.7,a*.49+b*.48+.21*mortar*slopeA);
 diffuseColor.rgb*=.81+a*.26+.17*fine;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.51+vec3(.019,.017,.014),stain*.58);`}

 }`);
 };
 return m;
}
// Outward face winding is kept so surface normal receives the world sun correctly.
export function meshBatch(T,group,anchor=new T.Vector3(),chapterStart=0){
 // Individual metal panels still have local wear. Continuous geological
 // faces use one static chapter reference, where Z is <108 km rather than
 // a million metres; neither a chunk nor a camera rebase can reset it.
 const groundOrigin=new T.Vector3(anchor.x,anchor.y,anchor.z+chapterStart);
 const buffers=mats.map(()=>({p:[],c:[],n:[]}));
 const normal=new T.Vector3(),edge=new T.Vector3();
 const color=new T.Color();
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 function tri(a,b,c,col,k='stone',forms=null){
  const h=buffers[phases[k]??0];color.setHex(col);
  h.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  for(let i=0;i<3;i++)h.c.push(color.r,color.g,color.b);
  if((phases[k]??0)===0||k==='basalt'){
   normal.copy(b).sub(a).cross(edge.copy(c).sub(a)).normalize();
   for(let i=0;i<3;i++){
    const n=forms?.[i];const w=n?.dot(normal)>.66?.49:0;
    h.n.push(lerp(normal.x,n?.x??0,w),lerp(normal.y,n?.y??0,w),lerp(normal.z,n?.z??0,w));
   }
  }
 }
 function quad(a,b,c,d,col,k,n){tri(a,b,c,col,k,n&&[n[0],n[1],n[2]]);tri(a,c,d,col,k,n&&[n[0],n[2],n[3]]);}
 function box(f,x,y,z,dx,dy,dz,col,k){
  const p=[];for(const i of [-1,1])for(const j of [-1,1])for(const l of [-1,1])p.push(f(x+i*dx*.5,y+j*dy*.5,z+l*dz*.5));
  for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[1,5,7,3],[0,2,6,4]])quad(p[a],p[b],p[c],p[d],col,k);
 }
 function beam(a,b,r,col,k='oxide',edges=5,cap=false,end=r){
  const e=b.clone().sub(a);if(e.lengthSq()<1e-8)return;e.normalize();
  const p=e.clone().cross(Math.abs(e.y)<.95?V(0,1,0):V(0,0,1)).normalize(),q=e.clone().cross(p);
  const H=(j,w)=>p.clone().multiplyScalar(Math.cos(j*TAU/edges)*w).addScaledVector(q,Math.sin(j*TAU/edges)*w);
  for(let i=0;i<edges;i++){
   const u=H(i,r).add(a),v=H(i+1,r).add(a),x=H(i,end).add(b),y=H(i+1,end).add(b);
   quad(u,v,y,x,col,k);if(cap){tri(a,v,u,col,k);tri(b,x,y,col,k);}
  }
 }
 function wire(a,b,drop,r,col,k='oxide',pieces=7){
  let v=a;for(let i=1;i<=pieces;i++){
   const u=i/pieces,x=a.clone().lerp(b,u);x.y-=drop*4*u*(1-u);beam(v,x,r,col,k,4);v=x;
  }
 }
 function* finish(prefix){
  for(let k=0;k<buffers.length;k++){
   const {p,c,n}=buffers[k];if(!p.length)continue;
   const material=surface(T,k,anchor,groundOrigin),block=99000;
   // Non-indexed batches have independent vertex normals, so splitting on
   // an exact triangle boundary is visually invariant and improves culling.
   for(let from=0;from<p.length;from+=block){
    const to=Math.min(from+block,p.length),whole=from===0&&to===p.length;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(whole?p:p.slice(from,to),3));
    g.setAttribute('color',new T.Float32BufferAttribute(whole?c:c.slice(from,to),3));
    if(n.length)g.setAttribute('normal',new T.Float32BufferAttribute(whole?n:n.slice(from,to),3));
    else g.computeVertexNormals();
    g.computeBoundingSphere();
    const obj=new T.Mesh(g,material);obj.name=prefix+':'+Object.keys(phases)[k];group.add(obj);
    yield;
   }
  }
 }
 return {tri,quad,box,beam,wire,finish};
}
export function profileRock(T,B,o,dx,dy,dz,rand,{type='mesa',hues,strength=1,edges=21,yaw=0,lean=.08,clearOf,seatGround,look='stone'}={}){
 const profiles={
  mesa:[[-.19,1.42],[.10,1.12],[.27,.91],[.396,.754],[.435,.66],[.493,.63],[.57,.585],[.614,.57],[.639,.518],[.75,.508],[.804,.429],[.819,.439],[.953,.357],[.979,.377],[1,.315]],
  spire:[[-.18,1.37],[.065,1.10],[.271,.63],[.44,.58],[.538,.45],[.742,.409],[.84,.29],[.916,.18],[.98,.13],[1,.04]],
  basalt:[[-.3,1.20],[.033,1.06],[.23,.93],[.43,.92],[.517,.85],[.74,.64],[.89,.69],[.971,.55],[1,.31]],
  cone:[[-.18,1.13],[.098,1.01],[.24,.855],[.425,.653],[.512,.552],[.614,.469],[.721,.362],[.84,.29],[.95,.233],[1,.218],[.954,.174],[.789,.139],[.702,.059]],
  shale:[[-.24,1.05],[.09,1.0],[.56,.74],[.78,.57],[1,.28]]
 }[type]??[[0,1],[.95,.4]];
 const f=frame(T,o,yaw,0),p=rand()*TAU;
 const side=clearOf?Math.sign(o.x-clearOf(-o.z,0).x):0;
 const setBack=a=>{
  if(!side||dx<8)return a;
  const center=clearOf(-a.z,0).x,edge=(a.x-center)*side,space=12.6;
  a.x=center+side*(space+4*Math.log1p(Math.exp((edge-space)/4)));
  return a;
 };
 const tint=hues??[0xae7656,0x885447,0x9b6450,0xbb8d6c,0xac795d,0x996553];
 const slope=[...Array(edges)].map(()=>rand()-.5),rings=[];
 for(let n=0;n<profiles.length;n++){
  const [y,r]=profiles[n],v=[];
  const h=type==='shale'?.09:type==='basalt'?.165:.12;
  for(let i=0;i<edges;i++){
   const a=i*TAU/edges,slot=Math.max(0,Math.cos(a*5.2+p+y*.87))**7;
   const lay=strength*(.067*Math.sin(a*8+y*1.2)+.08*Math.cos(a*3.16-y*1.2+p)+h*slope[i]-.23*slot+.049*Math.sin(a*15-y*6.1));
   const dir=a+strength*(.025*Math.sin(a*9+p)+.069*Math.sin(a*3+p)*y);
   const flat=(type==='cone'?.049:.092)*strength*(.52*Math.sin(a*2+p+y)+.33*Math.cos(a*7-p)+.17*Math.sin(a*14.4+y*2.94));
   const a3=setBack(f(dx*(r*(1+lay)*Math.cos(dir)+y*lean),dy*(y+flat*Math.min(1,.58+y)*r),dz*(r*(1+lay)*Math.sin(dir)-y*lean*.58)));
   if(seatGround&&clearOf&&dx>8&&n<2){
    const u=-a3.z,x=a3.x-clearOf(u,0).x,target=seatGround(u,x).y;
    a3.y=Math.min(a3.y,target+(n===0?-.93:dy*.052));
   }
   v.push(a3);
  }
  rings.push(v);
 }
 const grad=dx<8?null:rings.map((r,k)=>r.map((p,i)=>{
  const h=r[(i+1)%edges].clone().sub(r[(i+edges-1)%edges]);
  const v=rings[Math.min(k+1,rings.length-1)][i].clone().sub(rings[Math.max(k-1,0)][i]);
  return v.cross(h).normalize();
 }));
 for(let n=1;n<rings.length;n++){
  const v=rings[n],prev=rings[n-1],vn=grad?.[n],pn=grad?.[n-1];
  for(let i=0;i<edges;i++){
   const j=(i+1)%edges,hue=tint[(n+(i%5===1?1:0))%tint.length];
   B.quad(prev[j],prev[i],v[i],v[j],hue,look,dx>=8?[pn[j],pn[i],vn[i],vn[j]]:null);
  }
 }
 const cap=setBack(f(dx*lean,dy*(type==='cone'?.703:1.01),-dz*lean*.58)),prev=rings.at(-1);
 for(let i=0;i<edges;i++)B.tri(prev[(i+1)%edges],prev[i],cap,tint[Math.floor(tint.length*.67)],look);
}
export function textureSigns(T,group,out){
 if(!out.length)return null;
 const count=Math.min(20,out.length),h=128;
 const c=document.createElement('canvas');c.width=512;c.height=2**Math.ceil(Math.log2(count*h));
 const ctx=c.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
 const pos=[],uv=[],idx=[];
 out.slice(0,count).forEach(({points,title,subtitle,tint='#305653',hot=false},i)=>{
  ctx.save();ctx.translate(0,h*i);ctx.fillStyle=tint;ctx.fillRect(0,0,512,h);
  ctx.lineWidth=3.4;ctx.strokeStyle=hot?'#241d19':'#ddc8a8';ctx.strokeRect(6,6,500,h-12);
  ctx.fillStyle=hot?'#332619':'#efdfc3';ctx.font='900 '+(title.length>14?41:53)+'px Helvetica Neue,Arial,sans-serif';
  ctx.fillText(title,256,subtitle?52:63,480);
  if(subtitle){ctx.font='700 21px Helvetica Neue,Arial,sans-serif';ctx.fillText(subtitle,256,99,471);}
  const jitter=(n,k)=>((Math.sin(n*69.164+k*15.15+i*3.11)*11183.122)%1+1)%1;
  for(let j=0;j<1050;j++){ctx.fillStyle='rgba(37,22,18,'+(jitter(j,3)*.3)+')';ctx.fillRect(jitter(j,1)*512,jitter(j,2)*h,.4+2.*jitter(j,4),.6+2.8*jitter(j,5));}
  ctx.restore();
  const n=pos.length/3;for(const p of points)pos.push(p.x,p.y,p.z);
  const v=(i*h+1)/c.height,w=((i+1)*h-1)/c.height;
  uv.push(.002,1-w,.998,1-w,.998,1-v,.002,1-v);idx.push(n,n+1,n+2,n,n+2,n+3);
 });
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:false});
 const mesh=new T.Mesh(g,m);mesh.name='Painted aluminum and enamel lettering';group.add(mesh);return mesh;
}
export function signPanel(T,B,signs,f,x,y,z,w,h,tint,title,subtitle='',hot=false){
 B.box(f,x,y,z-.09,w+.1,h+.08,.162,0x665751,'oxide');
 signs.push({points:[f(x-w/2,y-h/2,z),f(x+w/2,y-h/2,z),f(x+w/2,y+h/2,z),f(x-w/2,y+h/2,z)],title,subtitle,tint,hot});
}
export function weatheredFence(T,B,ground,u,side,base,len,rand,color=0x635242){
 let past,sign=side<0?1:-1;
 for(let i=0;i<=Math.floor(len/5.4);i++){
  const s=u+5.4*i,d=side*(base+.35*rand()),p=ground(s,d,.002),h=.71+.6*rand();
  const f=frame(T,p,sign*.13+(rand()-.5)*.22,(rand()-.5)*.51);
  B.box(f,0,h*.36,0,.126,h*1.34,.131,color,'oxide');
  const now=[f(.028,h*.25,.024),f(.028,h*.67,.024),f(.028,h*.935,.024)];
  if(past&&rand()>.11)for(let k=0;k<3;k++)B.wire(past[k],now[k],.063+rand()*.117,.012,0x514844,'oxide',4);
  past=now;
 }
}
export function parkedTruck(T,B,base,yaw,color,rand){
 const f=frame(T,base,yaw,(rand()-.5)*.14),metal=0x61574d,grille=0x30302d;
 const b=(x,y,z,sx,sy,sz,c,k='oxide')=>B.box(f,x,y,z,sx,sy,sz,c,k);
 b(0,.51,.02,1.87,.31,4.49,0x4b4140);
 b(0,.813,-1.19,1.94,.56,2.24,color);b(0,.79,1.12,1.94,.42,2.24,color);
 b(0,1.44,-.65,1.88,.124,1.33,color);b(0,1.21,-.593,1.686,.401,1.1,0x445050,'glass');
 b(0,.78,-2.35,1.57,.232,.08,grille);
 for(let j=-5;j<=5;j++)b(j*.122,.78,-2.396,.044,.18,.028,metal);
 for(const e of [-1,1]){
  for(const z of [-1.29,-.009])B.beam(f(e*.93,.965,z),f(e*.93,1.458,z+.13),.068,color);
  b(e*.937,1.01,1.13,.129,.451,2.18,color);b(e*.957,1.105,-.32,.04,.035,.19,metal);
  for(const z of [-1.45,1.46]){
   B.beam(f(e*.771,.336,z),f(e*1.045,.336,z),.36,0x282626,'vegetation',12,true);
   B.beam(f(e*1.049,.336,z),f(e*1.073,.336,z),.213,metal,'oxide',10,true);
   B.beam(f(e*1.074,.336,z),f(e*1.095,.336,z),.065,grille,'oxide',8,true);
  }
  b(e*.77,.871,2.243,.29,.195,.039,0x932f23);b(e*.764,.868,-2.37,.34,.195,.024,0xb6a37b);
 }
 b(0,1.03,2.21,1.92,.61,.126,color);b(0,.511,2.26,2.07,.141,.146,metal);b(0,.495,-2.44,2.03,.125,.212,metal);
}
export function railTower(T,B,base,yaw,lean,height=19){
 const f=frame(T,base,yaw,lean),raw=0x5e524e,steel=0x4d4643;
 for(const x of [-1,1])for(const z of [-1,1]){
  const q=(u,v=x)=>f(v*(2.37-2*u),u*height,z*(2.11-1.76*u));
  B.beam(q(-.16),q(1),.11,raw);
  B.box(f,x*2.37,-.28,z*2.11,1.03,1.35,1.03,0x897762,'concrete');
  for(let i=0;i<7;i++){
   const u=i/7,v=(i+1)/7;
   B.beam(q(u),q(v,-x),.062,steel);
   B.beam(q(u),f(x*(2.37-2*v),v*height,-z*(2.11-1.76*v)),.06,steel);
   if(i%2===0)B.beam(q(u),q(u,-x),.074,raw);
  }
 }
 for(const y of [.6,.81])for(const x of [-1,1]){
  B.beam(f(0,height*y,0),f(x*4.97,height*y-.52,0),.119,raw);
  B.beam(f(0,height*y+1.76,0),f(x*4.97,height*y-.52,0),.068,steel);
  B.beam(f(x*4.78,height*y-.39,0),f(x*4.78,height*y-2.48,0),.026,steel);
  for(let i=0;i<5;i++)B.box(f,x*4.78,height*y-.65-i*.325,0,.304,.116,.327,0x7b7971,'concrete');
 }
}
export function alertPost(T,B,base,yaw,h=1.2){
 const f=frame(T,base,yaw,yaw*.2);
 B.box(f,0,h*.32,0,.163,h*1.46,.179,0xb5ab98,'concrete');
 B.box(f,0,h*.664,.094,.134,h*.26,.043,0x3f3a3a,'oxide');
 B.box(f,0,h*.724,.12,.1,.082,.023,0xfab35d,'light');
}

// Deteriorated pavement edge. Longitudinal samples meet at identical cumulative
// metre coordinates. The asphalt itself remains owned by the shared road mesh.
export function* fitShoulder({THREE:T,group,ground,widthAt,length,start,zone,low},kind){
 const pos=[],uv=[],idx=[],rows=Math.max(1,Math.ceil(length/(low?6.7:3.7)));
 const off=low?[-.09,.19,.47,.92,1.59,2.76]:[-.09,.09,.24,.39,.57,.86,1.24,1.66,2.22,2.76];
 const k=kind==='basalt',w=off.length,V=(x)=>Math.max(0,x);
 for(const e of [-1,1])for(let j=0;j<=rows;j++){
  if(j>0&&j%13===0)yield;
  const u=length*j/rows,s=start+u,wp=widthAt?.(u)??zone.halfWidth;
  for(let i=0;i<w;i++){
   let x=off[i];
   const rough=(.61*Math.sin(s*.313+e*.31)+.27*Math.sin(s*.873+2.1*e)+.27*Math.sin(s*1.302+e*.521)+.45*Math.sin(s*.094-e*3.27));
   x+=V(x)*.11*rough;
   const hump=.043*Math.exp(-((x-.51)**2/.105))*(.74+.21*Math.sin(s*.383+e*7.31));
   const blend=(1-ease(1.62,2.91,x))*ease(-.09,.23,x);
   const safe = ground(u,e*(wp+x),(.034+hump)*blend+(x>.071?.013:0.006));
   pos.push(safe.x,safe.y,safe.z);uv.push(x,s+.13*e);
   if(i&&j){
    const a=pos.length/3-1;
    if(e<0)idx.push(a-w-1,a,a-w,a-w-1,a-1,a);
    else idx.push(a-w-1,a-w,a,a-w-1,a,a-1);
   }
  }
 }
 yield;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.985,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
 m.customProgramCacheKey=()=>'worn-arid-shoulder:palette';
 // Geometry, roughness, alpha, and GLSL were identical: carry the two
 // road families' exact colors as uniforms instead of a second program.
 const colors=k?[[.111,.125,.157],[.199,.208,.238],[.055,.061,.079],[.91,.84,.84]]:
  [[.342,.231,.159],[.403,.280,.190],[.087,.072,.065],[.83,.73,.55]];
 const tint=colors.map(v=>new T.Vector3(...v));
 m.onBeforeCompile=shader=>{
  for(const [i,tag] of ['Sienna','Grit','Ash','Accent'].entries())shader.uniforms['aridShoulder'+tag]={value:tint[i]};
  shader.vertexShader='varying vec2 roadFill;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n roadFill=uv;');
  shader.fragmentShader=`varying vec2 roadFill;
   uniform vec3 aridShoulderSienna,aridShoulderGrit,aridShoulderAsh,aridShoulderAccent;
   float shH(vec2 f){vec3 p=fract(vec3(f.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float shN(vec2 p){vec2 j=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   return mix(mix(shH(j),shH(j+vec2(1.,0.)),t.x),mix(shH(j+vec2(0.,1.)),shH(j+1.),t.x),t.y);}
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 q=roadFill;float d=length(fwidth(q));float aa=1.-smoothstep(.09,.31,d);
   float rock=shN(q*vec2(13.9,17.43));float bed=shN(q*vec2(3.4,1.13));float salt=shN(q*vec2(2.72,.36));
   float tab=rock*.72+bed*.3;
   float ridge=shN(q*vec2(8.13,1.05)+.37*shN(q*vec2(2.3,1.54)));
   float a=1.-smoothstep(.10,.58,q.x+.16*(salt-.5)+.17*rock);
   float tie=smoothstep(.44,.89,shN(q*vec2(3.02,18.32)))*(1.-smoothstep(.157,.89,q.x));
   vec3 c=mix(aridShoulderSienna,aridShoulderGrit,smoothstep(.35,.79,salt*.64+ridge*.49));
   c=mix(c,aridShoulderAsh,a*.91);
   c*=.71+.26*bed+.22*ridge-.097*tie;
   c+=aridShoulderAccent*(smoothstep(.57,.73,tab)*.11-smoothstep(.52,.82,1.-rock)*.072)*aa;
   diffuseColor.rgb=c;
   // The outer crumbled verge feathers into the native terrain, rather than
   // covering it in an obvious second road ribbon.
   diffuseColor.a*=1.-smoothstep(.349,1.55,q.x+(tab-.44)*.49-(salt-.48)*.34);
   if(diffuseColor.a<.015)discard;}
  `);
 };
 const obj=new T.Mesh(g,m);obj.name=kind+' compacted-and-raveled pavement edges';group.add(obj);
}


