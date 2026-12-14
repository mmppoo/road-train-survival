// Geometry batches for the rain city only. Atelier surfaces are tinted at
// actual metre scale, so a 100 m tower doesn't inherit a stretched UV seam.
const cache=new WeakMap();
const grades={
  stone:[0x182631,13],tilework:[0x36413d,26],wetconcrete:[0x283530,12],clad:[0x34535b,36],glass:[0x567c87,83],wire:[0x1a2d32,22],lens:null
};
const names={stone:'cast concrete',tilework:'aged glazed tiles',wetconcrete:'rough concrete with iron runoff',clad:'oxidized panels',glass:'deep glazing',wire:'service steel',lens:'practical apertures'};
function skin(T,kind){
  let all=cache.get(T);
  if(!all){all=new Map();cache.set(T,all);}
  if(all.has(kind))return all.get(kind);
  const grade=grades[kind];
  const m=grade?new T.MeshPhongMaterial({color:0xffffff,specular:grade[0],shininess:grade[1]})
    :new T.MeshBasicMaterial({color:0xffffff});
  if(kind!=='lens'&&kind!=='wire'){
    const num={stone:0,clad:1,glass:2,tilework:3,wetconcrete:4}[kind];
    m.onBeforeCompile=q=>{
      q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 construction;')
       .replace('#include <begin_vertex>',`#include <begin_vertex>
          construction=(instanceMatrix*vec4(position,1.)).xyz;`);
      q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 construction;
        float cHash(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float cNoise(vec2 p){
          vec2 q=floor(p),r=fract(p);r=r*r*(3.-2.*r);
          return mix(mix(cHash(q),cHash(q+vec2(1.,0.)),r.x),
                     mix(cHash(q+vec2(0.,1.)),cHash(q+1.),r.x),r.y);
        }`).replace('#include <color_fragment>',`#include <color_fragment>
        vec3 q=construction;
        vec2 v=vec2(q.x+q.z*.791,q.y+.12*q.z-.03*q.x);
        float near=1.-smoothstep(.07,.38,length(fwidth(v)));
        float pockets=cNoise(v*vec2(.48,.21));
        float runoff=cNoise(v*vec2(2.25,.109))*cNoise(v*vec2(.29,.174)+8.2);
        ${num===0?`
          float pores=cNoise(v*19.9);
          float pits=smoothstep(.69,.93,pores)*near;
          diffuseColor.rgb*=.87+.30*pockets-.21*runoff-.27*pits;
          diffuseColor.rgb+=vec3(.019,.015,.008)*runoff;`:num===1?`
          float coat=cNoise(v*vec2(4.73,.43));
          float patina=smoothstep(.27,.69,runoff)*(.32+.68*coat);
          float scratches=smoothstep(.50,.93,cNoise(v*vec2(6.2,.18)+21.3))*near;
          diffuseColor.rgb*=.85+.26*pockets-.11*scratches;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.24,.82,.59)+vec3(.02,.006,0.),patina*.46);`:(num===3||num===4)?`
          vec3 planes=normalize(abs(cross(dFdx(q),dFdy(q)))+vec3(.00001));
          vec2 wall=vec2(q.x+q.z,q.y);
          if(planes.y>.73) wall=q.xz;
          vec2 t=wall*vec2(3.38,4.91);
          float border=min(min(fract(t.x),1.-fract(t.x)),min(fract(t.y),1.-fract(t.y)));
          float aa=clamp(length(fwidth(t))*.32,.009,.3);
          float joints=(1.-smoothstep(.022,.072+aa,border))*(1.-smoothstep(.093,.31,aa));
          float variations=cHash(floor(t));
          float longFlow=cNoise(wall*vec2(7.4,.292));
          float grime=pow(cNoise(wall*vec2(.49,.23)+2.8)*.41+longFlow*.59,1.34);
          if(${num}.==3.){
             diffuseColor.rgb*=.82+.188*pockets+.254*variations-.30*grime-.30*joints;
             diffuseColor.rgb+=vec3(.016,.018,.011)*joints;
          }else{
             vec2 hm=wall*vec2(.85,.67);
             float grit=cNoise(hm*31.2);
             float flake=smoothstep(.588,.73,cNoise(hm*4.9+5.6)-grime*.13);
             diffuseColor.rgb*=.84+.276*pockets-.34*grime-.189*flake-(.39-.39*grit)*near;
             diffuseColor.rgb+=vec3(.058,.025,.012)*grime*pow(longFlow,2.1);
          }
        `:`
          float ripple=cNoise(v*vec2(.39,1.73));
          float mist=1.-smoothstep(.20,.85,fract(q.y*.211));
          diffuseColor.rgb*=.81+.105*ripple+.11*pockets+.06*runoff;
          diffuseColor.rgb+=vec3(.012,.019,.025)*mist*(.55+.45*pockets);
        `}`);
    };
    m.customProgramCacheKey=()=>`astra-cyberpunk-surface-${num}-v1`;
  }
  m.userData.keepAcrossChunks=true; all.set(kind,m);return m;
}
const boxes=new WeakMap(),tubes=new WeakMap(),plainTubes=new WeakMap(),folded=new WeakMap();
// A closed set of six panels, twelve folded edge strips and eight corner
// facets. Stock extrusion rather than merely drawing light at the edges.
function foldedBox(T){
  let g=folded.get(T);
  if(g)return g;
  const pos=[], idx=[],edge=.5,flat=.414;
  function face(vertices,normal){
    const [a,b,c]=vertices.map(v=>new T.Vector3(...v));
    if(b.sub(a).cross(c.sub(a)).dot(new T.Vector3(...normal))<0)vertices.reverse();
    for(let k=2;k<vertices.length;k++){
      const i=pos.length/3;pos.push(...vertices[0],...vertices[k-1],...vertices[k]);idx.push(i,i+1,i+2);
    }
  }
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    const j=(i+1)%3,k=(i+2)%3,n=[0,0,0];n[i]=s;
    const v=[[flat,flat],[-flat,flat],[-flat,-flat],[flat,-flat]];
    face(v.map(([x,y])=>{const p=[];p[i]=edge*s;p[j]=x;p[k]=y;return p;}),n);
    for(const t of [-1,1]){
      const n2=n.slice();n2[j]=t;
      face([[edge,flat,flat],[edge,flat,-flat],[flat,edge,-flat],[flat,edge,flat]].map(([x,y,z])=>{
        const p=[];p[i]=x*s;p[j]=y*t;p[k]=z;return p;}),n2);
    }
  }
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    face([[edge*x,flat*y,flat*z],[flat*x,edge*y,flat*z],[flat*x,flat*y,edge*z]],[x,y,z]);
  }
  g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  g.userData.keepAcrossChunks=true;folded.set(T,g);return g;
}
export function fabrication({THREE:T,group,atlasShade}){
  let geometry=boxes.get(T);
  if(!geometry){
    geometry=new T.BoxGeometry(1,1,1);geometry.userData.keepAcrossChunks=true;boxes.set(T,geometry);
  }
  const forms=new Map(),colors=new Map(),obj=new T.Object3D(),Y=new T.Vector3(0,1,0);
  function unit(p,w,h,d,col,kind='stone',rot=null){
    if(w<=.003||h<=.003||d<=.003)return;
    const bag=forms.get(kind)??[];
    obj.position.copy(p);obj.scale.set(w,h,d);
    if(rot?.isQuaternion)obj.quaternion.copy(rot);
    else if(rot)obj.rotation.set(...rot);
    else obj.rotation.set(0,0,0);
    obj.updateMatrix();
    if(!colors.has(col))colors.set(col,new T.Color(col));
    bag.push([obj.matrix.clone(),colors.get(col)]);
    forms.set(kind,bag);
  }
  function bar(a,b,w,col,kind='wire',depth=w){
    const v=b.clone().sub(a),len=v.length();
    if(len>.004)unit(a.clone().lerp(b,.5),w,len,depth,col,kind,new T.Quaternion().setFromUnitVectors(Y,v.divideScalar(len)));
  }
  function pipe(a,c,w,col,kind='tube'){
    const v=c.clone().sub(a),len=v.length();
    if(len>.004)unit(a.clone().lerp(c,.5),w,len,w,col,kind,new T.Quaternion().setFromUnitVectors(Y,v.divideScalar(len)));
  }
  function finish(){
    for(const [kind,list] of forms){
      const simple=kind==='tubePlain',pipe=kind==='tube'||kind==='tubeLight'||simple;
      if(pipe&&!tubes.has(T)){
        const g=new T.CylinderGeometry(.5,.5,1,16);g.userData.keepAcrossChunks=true;tubes.set(T,g);
      }
      if(simple&&!plainTubes.has(T)){
        const g=new T.CylinderGeometry(.5,.5,1,8);g.userData.keepAcrossChunks=true;plainTubes.set(T,g);
      }
      const folds=kind==='folded'||kind==='foldedGlass';
      const surface=folds?(kind==='foldedGlass'?'glass':'clad'):pipe?(kind==='tubeLight'?'lens':'clad'):kind;
      const mat=skin(T,surface);
      if(surface!=='lens')atlasShade?.(mat,.84);
      const m=new T.InstancedMesh(folds?foldedBox(T):pipe?(simple?plainTubes.get(T):tubes.get(T)):geometry,mat,list.length);
      list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c);});
      m.name='cyberpunk / '+(folds?'folded sheet-metal corners':pipe?(kind==='tubeLight'?'lit collars':simple?'distant tanks':'pressure vessels'):names[kind]);m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();
      group.add(m);
    }
    forms.clear();
  }
  return {unit,bar,pipe,finish};
}

// Seven-row steel mask, not a texture overlay: sign cutouts are recessed
// pixels extending from their own enamel backplate. Works without DOM/atlas.
const mask={
 '0':['01110','11011','11011','11011','11011','11011','01110'],
 '1':['00100','01100','00100','00100','00100','00100','01110'],
 '2':['01110','11011','00011','00110','01100','11000','11111'],
 '3':['11110','00011','00011','01110','00011','00011','11110'],
 '4':['00110','01110','11010','11010','11111','00010','00010'],
 '5':['11110','11000','11000','11110','00011','00011','11110'],
 '6':['01110','11000','11000','11110','11011','11011','01110'],
 '7':['11111','00011','00110','00110','01100','01100','01100'],
 '8':['01110','11011','11011','01110','11011','11011','01110'],
 '9':['01110','11011','11011','01111','00011','00011','01110'],
 'A':['01110','11011','11011','11111','11011','11011','11011'],
 'C':['01111','11000','11000','11000','11000','11000','01111'],
 'D':['11110','11011','11011','11011','11011','11011','11110'],
 'E':['11111','11000','11000','11110','11000','11000','11111'],
 'F':['11111','11000','11000','11110','11000','11000','11000'],
 'G':['01111','11000','11000','11011','11011','11011','01111'],
 'I':['01110','00100','00100','00100','00100','00100','01110'],
 'K':['11011','11010','11100','11100','11010','11011','11011'],
 'L':['11000','11000','11000','11000','11000','11000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],
 'N':['10001','11001','11001','10101','10011','10011','10001'],
 'O':['01110','11011','11011','11011','11011','11011','01110'],
 'P':['11110','11011','11011','11110','11000','11000','11000'],
 'R':['11110','11011','11011','11110','11100','11010','11011'],
 'S':['01111','11000','11000','01110','00011','00011','11110'],
 'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['11011','11011','11011','11011','11011','11011','01110'],
 'Y':['11011','11011','01110','00100','00100','00100','00100'],
 '-':['00000','00000','00000','11111','00000','00000','00000']
};
export function enamel(unit,p,label,x,y,z,size,col,sideFace=false,lit=true){
 const px=size/7,span=px*(label.length*6-1);
 if(sideFace)unit(p(x,y,z),.17,size+.36,span+.52,0x23383f,'clad');
 else unit(p(x,y,z),span+.52,size+.36,.17,0x23383f,'clad');
 for(let j=0;j<label.length;j++){
   const g=mask[label[j]];
   if(!g)continue;
   for(let row=0;row<7;row++){
     for(let a=0;a<5;){
       if(g[row][a]!=='1'){a++;continue;}
       let e=a+1;while(e<5&&g[row][e]==='1')e++;
       const run=(e-a)*px-.09*px,h=px*.92,w0=-span*.5+(6*j+(a+e)*.5)*px;
       if(sideFace)unit(p(x-.094,y+(3-row)*px,z-w0),.03,h,run,col,lit?'lens':'clad');
       else unit(p(x+w0,y+(3-row)*px,z+.095),run,h,.034,col,lit?'lens':'clad');
       a=e;
     }
   }
 }
}
