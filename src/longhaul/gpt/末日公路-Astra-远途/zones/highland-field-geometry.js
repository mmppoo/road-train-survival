import {hash,random,smooth} from '../world-route.js';
import {highlandWeight,streamAcross,streamDepth} from '../highland-field-fit.js';
import {terrainContact,rockFoot} from './terrain-contact.js';
import {fieldStock} from './highland-field-material.js';

const {sin,cos,PI,exp,hypot}=Math,TAU=PI*2;
const cuts=[
 [43,1,15.5,1.37,1.01,.32],[67,1,12.4,1.61,1.38,.37],[87,1,16.8,1.38,1.29,.63],
 [107,1,20.6,1.91,1.56,.22],[132,1,24.4,1.91,1.73,.13],[157,1,32.1,2.02,1.34,-.57],
 [194,-1,15.8,1.08,1.31,.25],[217,-1,18.5,1.31,1.19,.04],[265,1,14.5,1.60,1.22,-.32],
 [295,1,17.4,1.70,1.72,.58],[321,1,23.2,1.92,1.68,1.02],[348,1,28.6,1.65,1.24,-.81],
 [406,-1,19.7,2.03,1.59,-.36],[445,-1,19.3,1.29,1.41,.18],[481,-1,14.5,1.35,1.2,.57],
 [553,1,16.1,2.02,1.26,-.12],[589,1,14.1,1.76,1.45,.29],[655,-1,18.3,1.29,1.71,1.3],
 [693,-1,13.5,1.66,1.61,.02],[727,-1,15.3,1.57,1.37,.24],[772,1,20.4,1.67,1.65,-.15],
 [806,1,13.9,1.45,1.22,.47],[842,1,14.2,1.36,1.11,.19],[887,1,25.3,2.55,2.22,-.37],
 [958,-1,18.9,1.54,1.05,.15],[1017,-1,13.9,1.59,1.21,.63],[1118,1,21.4,1.48,1.23,-.63],
 [1232,1,18.5,1.61,1.11,.28],[1283,1,29.8,1.25,.81,.54],[1361,-1,28.1,.96,.70,-.61]
];
const buildings=[
 {s:105,x:-11.1,yaw:-.51,w:5.36,d:6.8,h:2.65,variant:0},
 {s:154,x:-21.9,yaw:-.13,w:3.72,d:4.85,h:2.09,variant:1},
 {s:211,x:-29.1,yaw:.63,w:4.95,d:5.49,h:2.52,variant:2},
 {s:489,x:17.4,yaw:.14,w:4.5,d:5.68,h:2.43,variant:1},
 {s:535,x:23.4,yaw:.16,w:3.42,d:4.25,h:2.18,variant:2},
 {s:823,x:-20.9,yaw:.11,w:4.78,d:5.06,h:2.62,variant:0},
 {s:957,x:20.5,yaw:-.04,w:4.41,d:4.49,h:2.35,variant:1},
 {s:1247,x:-24.4,yaw:.32,w:4.3,d:5.7,h:2.66,variant:2}
];
const stands=[
 [31,-10.7,8.8],[52,-7.7,10.2],[76,-14.5,12.5],[105,-15.7,9.3],
 [131,-43,13.5],[136,-49,12.2],[142,-60,10.7],[145,-50,14.8],[166,-51,11.9],[175,-54,12.9],
 [195,26.1,10.8],[208,29.3,14.0],[232,32.4,12.9],[254,-12.6,12.8],[265,-16.8,9.4],
 [306,-46.1,13.9],[309,-51.4,16.4],[313,-58.4,17.9],[325,-67.6,13.6],[344,-46.8,11.3],
 [402,17.4,12.1],[417,11.2,10.7],[425,15.4,13.8],[472,-13.3,10.4],
 [556,-14.8,12.2],[585,-17.1,14.5],[609,-20.2,15.7],[653,10.3,11.5],
 [703,10.1,12.1],[728,13.5,13.2],[785,14.1,11.3],[812,16.8,10.9],
 [864,-33.9,14.4],[912,-14.1,11.0],[940,-18.6,13.4],[966,13.9,8.3],
 [1033,15.7,13.2],[1081,29.2,10.1],[1166,-22.4,12.8],[1198,-40.8,14.2],
 [1224,25.7,12.2],[1310,-11.7,10.8],[1378,-20.9,10.6],[1428,-32.8,10.1]
];
const small=(n,min,max)=>Math.max(min,Math.min(max,n));

function assembler(T){
 const V=[],U=[],I=[];
 function polygon(points,uv){
  const i=V.length/3;
  for(let k=0;k<points.length;k++){const p=points[k];V.push(p.x,p.y,p.z);U.push(...uv[k]);}
  for(let k=1;k<points.length-1;k++)I.push(i,i+k,i+k+1);
 }
 const quad=(a,b,c,d,uv)=>{
  const w=a.distanceTo(b),h=b.distanceTo(c);return polygon([a,b,c,d],uv??[[0,0],[w,0],[w,h],[0,h]]);
 };
 const tri=(a,b,c,uv)=>polygon([a,b,c],uv??[[0,0],[a.distanceTo(b),0],[0,a.distanceTo(c)]]);
 function block(a,b,w,h,k=1){
  const axis=b.clone().sub(a);
  if(axis.lengthSq()<.000001)return;
  axis.normalize();
  const r=new T.Vector3().crossVectors(axis,new T.Vector3(0,Math.abs(axis.y)>.92?0:1,Math.abs(axis.y)>.92?1:0)).normalize(),n=new T.Vector3().crossVectors(r,axis).normalize();
  const box=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.clone().addScaledVector(r,x*w*.5).addScaledVector(n,y*h*.5));
  const p=box(a),q=box(b);
  for(let j=0;j<4;j++){
   const t=(j+1)%4,UV=[[j*.25,.0],[(j+1)*.25,.0],[(j+1)*.25,a.distanceTo(b)*k],[j*.25,a.distanceTo(b)*k]];
   quad(p[j],p[t],q[t],q[j],UV);
  }
  quad(p[3],p[2],p[1],p[0]);quad(q[0],q[1],q[2],q[3]);
 }
 function stick(p,q,r0,r1,N,sp=.3){
  const axis=q.clone().sub(p).normalize(),X=new T.Vector3().crossVectors(axis,new T.Vector3(0,Math.abs(axis.y)>.89?0:1,Math.abs(axis.y)>.89?1:0)).normalize(),
        Z=new T.Vector3().crossVectors(X,axis).normalize();
  const ring=(a,r)=>Array.from({length:N},(_,j)=>a.clone().addScaledVector(X,r*cos(j*TAU/N)).addScaledVector(Z,r*sin(j*TAU/N)));
  const a=ring(p,r0),b=ring(q,r1),d=p.distanceTo(q)/sp;
  for(let j=0;j<N;j++){const k=(j+1)%N;quad(a[j],a[k],b[k],b[j],[[j/N,0],[(j+1)/N,0],[(j+1)/N,d],[j/N,d]]);}
 }
 function build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 return {tri,quad,block,stick,build,get count(){return I.length/3}};
}
function trees(T,P,kind,low){
 const code=kind+':'+low;P.trees??=new Map();if(P.trees.has(code))return P.trees.get(code);
 const W=assembler(T),C=assembler(T),r=random(hash(89371711+kind*38191)),v=(x,y,z)=>new T.Vector3(x,y,z);
 const curve=t=>v(.093*sin(t*7.2+kind)*t*t,t,.029*t*sin(t*10.63+kind));
 for(let i=0;i<10;i++){
  const t=i*.099,next=t+.108;
  W.stick(curve(t),curve(next),.0255*(1.-.91*t)**1.36,.0255*(1.-.92*next)**1.36,low?5:8,.185);
 }
 for(let j=0;j<5;j++){
   const a=j*TAU/5+r()*.3;
   W.stick(v(.071*cos(a),-.009,.065*sin(a)),curve(.074),.008,.018,5,.11);
 }
 let branches=low?19:33;
 for(let j=0;j<branches;j++){
  const t=.17+(j/branches)*.76,az=kind*.97+j*2.397+r()*.48,rad=(.235-.151*t)*(.64+.64*r())*(kind===1?1.19:1);
  const root=curve(t),tip=root.clone().add(v(cos(az)*rad,.06+.28*rad,sin(az)*rad));
  const elbow=root.clone().lerp(tip,.48).add(v(0,-.044*(1-t),0));
  W.stick(root,elbow,.0092*(1-t),.0057*(1-t),5,.14);
  W.stick(elbow,tip,.0057*(1-t),.0016,4,.14);
  for(let idx=0;idx<(low?2:4);idx++){
   const offset=(idx+.24)/(low?2:4),d=rad*(.41-.16*offset)*(.78+.28*r());
   const m=elbow.clone().lerp(tip,offset),e=az+(idx%2?1:-1)*(1.01-.24*offset+r()*.52);
   const q=m.clone().add(v(cos(e)*d,.030+d*.43,sin(e)*d));
   W.stick(m,q,.0028*(1-t),.0012,4,.12);
   for(let k=0;k<(low?2:3);k++){
    const rot=.98*k+(r()-.48)*.46;
    const X=v(-sin(e)*cos(rot),sin(rot),cos(e)*cos(rot)),h=.051*(1-.43*t)*(.67+.66*r()),L=d*(1.39+.21*r());
    const end=q.clone().add(v(cos(e)*L,.018+L*.22,sin(e)*L)),s=m.clone().addScaledVector(X,-h*.8),b=m.clone().addScaledVector(X,h*.8);
    C.quad(s,b,end.clone().addScaledVector(X,h*.65),end.clone().addScaledVector(X,-h*.65),[[0,0],[0,1],[1,1],[1,0]]);
   }
  }
 }
 const wood=W.build(),crown=C.build();
 for(const o of [wood,crown])o.userData.keepAcrossChunks=true;
 P.trees.set(code,[wood,crown]);return [wood,crown];
}
function put(T,group,g,mat,locs,name,needles=false){
 if(!locs.length)return;
 const mesh=new T.InstancedMesh(g,mat,locs.length),d=new T.Object3D(),tone=new T.Color();
 for(const [i,[p,yaw,x,y,z,light,pitch=0,bend=0]] of locs.entries()){
  d.position.copy(p);d.rotation.set(pitch,yaw,bend);d.scale.set(x,y,z);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
  if(light){tone.setRGB(light,Math.min(1,light*1.032),Math.min(1,light*.924));mesh.setColorAt(i,tone);}
 }
 mesh.name=name;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
 if(needles)mesh.userData.fieldAlphaCaster=true;
 group.add(mesh);return mesh;
}
function house(ctx,Q,b,r,material){
 const {THREE:T,road}=ctx,{snap}=Q,{s,x,yaw,w,d,h,variant}=b,u=s-ctx.start;
 const sides=[-1,1],root=road(u,x),C=cos(yaw),S=sin(yaw);
 const layers={wall:assembler(T),roof:assembler(T),wood:assembler(T),mortar:assembler(T),shutter:assembler(T),'deep-glass':assembler(T)};
 function raw(xx,zz){
   const p=root.clone();p.x+=xx*C+zz*S;p.z+=-xx*S+zz*C;return p;
 }
 const probes=sides.flatMap(s=>sides.map(k=>{const p=raw(s*w*.5,k*d*.5),t=-p.z,off=p.x-road(t).x;return snap(t,off).y;}));
 const bottom=Math.min(...probes)-.5;root.y=Math.max(...probes)+.07;
 const q=(xx,yy,zz)=>{const p=raw(xx,zz);p.y+=yy;return p;};
 const y0=bottom-root.y,e=.09+r()*.06,half=w*.5,length=d*.5,realRoof=.97+w*.227;
 const G=layers.wall,R=layers.roof,W=layers.wood,M=layers.mortar,H=layers.shutter,GL=layers['deep-glass'];
 const frontDoor=variant!==2?[-.81,.34,1.95]:[-.68,.43,2.03];
 function wall(X0,Z0,X1,Z1,front=false,end=false){
  const len=hypot(X1-X0,Z1-Z0),r0=(variant===1?.225:.284),rows=Math.ceil((h-y0)/r0);
  const sdir=new T.Vector2(X1-X0,Z1-Z0).normalize(),n=new T.Vector2(-sdir.y,sdir.x);
  const at=(t,k,p=0)=>q(X0+t*(X1-X0)+p*n.x,k,Z0+t*(Z1-Z0)+p*n.y);
  const backing=(a,b,b0,t)=>M.quad(at(a,b0,-.092),at(b,b0,-.092),at(b,t,-.092),at(a,t,-.092));
  if(front) {
    const a=(frontDoor[0]+half)/w,b=(frontDoor[1]+half)/w;
    backing(0,a,y0,h);backing(b,1,y0,h);backing(a,b,frontDoor[2],h);
  }else if(end){
    backing(0,.41,y0,h);backing(.62,1,y0,h);backing(.41,.62,y0,1.1);backing(.41,.62,2.15,h);
  }else backing(0,1,y0,h);
  for(let i=0;i<rows;i++){
   const L=y0+(h-y0)*i/rows,H=y0+(h-y0)*(i+1)/rows;
   let t=-.17*r();
   while(t<1){
    let end0=Math.min(1,t+(.32+.54*r())/len),a=Math.max(0,t),b=end0;
    const off=-.051+.089*r(),cap=Math.min(.106,A(H-L)); 
    function A(x){return x*.30;}
    if(front&&L<frontDoor[2]&&H>.10){
     const a0=(frontDoor[0]+half)/w,a1=(frontDoor[1]+half)/w;
     if(a>=a0&&b<=a1){t=end0+e*.098/len;continue;}
     if(a<a0&&b>a0)b=a0;
     else if(a<a1&&b>a1)a=a1;
    }
    if(end&&L>1.10&&H<2.15){
     const a0=.41,a1=.62;
     if(a>=a0&&b<=a1){t=end0+e*.106/len;continue;}
     if(a<a0&&b>a0)b=a0;
     else if(a<a1&&b>a1)a=a1;
    }
    if(b-a>.006){
     const ve=(r()-.49)*.090;
     const v1=at(a,L+.014+ve,off),v2=at(b,L+.016-ve*.5,off),v3=at(b,H-.023+ve*.43,off+cap),v4=at(a,H-.022-ve*.33,off+cap);
     const w1=at(a,L-.01,-.075),w2=at(b,L-.012,-.075),w3=at(b,H+.004,-.075),w4=at(a,H+.001,-.075);
     const tx=r(),ty=r(),m0=(b-a)*len*.85,hy=(H-L)*1.07;
     G.quad(v1,v2,v3,v4,[[tx,ty],[tx+m0,ty],[tx+m0,ty+hy],[tx,ty+hy]]);
     G.quad(w1,v1,v4,w4);G.quad(v2,w2,w3,v3);G.quad(v4,v3,w3,w4);
    }
    t=end0+.017/len;
   }
  }
  if(end){
   for(let j=0;j<4;j++){const x=.41+(j+.035)*.21/4,t=.41+(j+.96)*.21/4;GL.quad(at(x,1.14,.061),at(t,1.14,.061),at(t,2.05,.07),at(x,2.05,.07));if(j>0)W.block(at(x,1.16,.092),at(x,2.06,.092),.039,.045);}
   W.block(at(.36,1.12,.11),at(.64,1.12,.11),.116,.13);
   W.block(at(.36,2.04,.11),at(.64,2.04,.11),.12,.08);
   for(const [a,b] of [[.337,.408],[.625,.686]]){
    H.quad(at(a,1.21,.12),at(b,1.21,.175),at(b,2.04,.18),at(a,2.04,.138));
    H.block(at(a,1.47,.18),at(b,1.47,.22),.045,.047);
   }
  }
 }
 wall(-half,length,half,length,true,false);wall(half,length,half,-length,false,true);
 wall(half,-length,-half,-length);wall(-half,-length,-half,length,false,true);
 for(const side of sides){
  const top=h+realRoof;G.tri(q(-half,h,side*length),q(half,h,side*length),q(.11,top,side*length));
  W.block(q(-half-.16,h-.056,side*(length+.24)),q(.09,top-.06,side*(length+.24)),.112,.143);
  W.block(q(.09,top-.06,side*(length+.24)),q(half+.17,h-.065,side*(length+.24)),.114,.14);
  W.block(q(side*(half+.19),h-.03,-length-.32),q(side*(half+.19),h-.03,length+.40),.101,.138);
  const n=Math.ceil((half+.24)/.24),l=Math.ceil(d/.53);
  for(let j=0;j<n;j++){
   for(let i=0;i<l;i++){
    const f0=(j+.02)/n,f1=(j+1.19)/n,z0=-length-.32+i*(d+.64)/l+(j%2)*.085,z1=z0+(d+.64)/l-.016;
    const y=h+realRoof*(1.-f0)+.028*r(),y1=h+realRoof*(1.-f1)+.018*r(),x=side*f0*(half+.25),x1=side*f1*(half+.25);
    R.quad(q(x,y,z0),q(x1,y1,z0),q(x1,y1,z1),q(x,y,z1),[[r()*.15,0],[.47,.02],[.47,.81],[.02,.82]]);
    R.quad(q(x1,y1,z0),q(x1,y1-.043,z0),q(x1,y1-.042,z1),q(x1,y1,z1));
   }
  }
 }
 for(const side of [frontDoor[0]-.055,frontDoor[1]+.065])W.block(q(side,0,length+.085),q(side,frontDoor[2]+.11,length+.085),.123,.171);
 W.block(q(frontDoor[0]-.12,frontDoor[2]+.11,length+.09),q(frontDoor[1]+.14,frontDoor[2]+.11,length+.09),.125,.074);
 GL.quad(q(frontDoor[0],.08,length+.075),q(frontDoor[1],.08,length+.075),q(frontDoor[1],frontDoor[2],length+.075),q(frontDoor[0],frontDoor[2],length+.075));
 for(let j=0;j<4;j++){
  const x=frontDoor[0]+.31+j*.11;
  W.block(q(x,.13,length+.101),q(x,frontDoor[2]-.101,length+.105),.068,.025);
 }
 const stack=variant===1?.71:-.84;
 for(let j=0;j<6;j++){
  const p0=h+realRoof*.58+j*.155;
  G.block(q(stack,p0,-1.35),q(stack,p0+.143,-1.34),.708-.021*j,.584-.028*j);
 }
 G.block(q(stack,h+realRoof*.58+.97,-1.35),q(stack,h+realRoof*.58+1.096,-1.35),.76,.71);
 for(const [kind,B] of Object.entries(layers))if(B.count){
  const o=new T.Mesh(B.build(),fieldStock(T,material,kind));o.name='fitted highland croft / '+kind;ctx.group.add(o);
 }
 return {q,half,length};
}
function dryWall(ctx,Q,r,p){
 const {THREE:T,start,length,road,widthAt,group}=ctx,{snap}=Q, bins=[[],[],[]];
 const ranges=[[92,218,-1,1.8],[224,289,-1,2.5],[286,363,1,2.4],[397,441,-1,3.2],
   [462,518,1,2.4],[551,643,1,3.8],[660,736,-1,2.6],[797,869,-1,2.4],[972,1038,1,2.6],[1183,1287,-1,2.8]];
 for(const [begin,end,side,off] of ranges){
   let s=Math.max(start+2,begin);if(s>=start+length-2||s>=end)continue;
   while(s<Math.min(start+length-2,end)){
    const d=.45+.65*r(),at=s-start,x=side*(widthAt(at)+off+.37*sin(s*.041));
    const gap=Math.sin(s*.022+side)*Math.sin(s*.067+.52);
    if(gap<-.54){s+=d*(1.6+r());continue;}
    const p0=snap(at,x,-.033),p1=snap(at+d*.92,x+side*.04*(r()-.22),-.075);
    const height=(.42+.59*r())*(.86+.17*Math.sin(s*.029));
    for(let j=0;j<(ctx.low?2:3);j++){
     const a=p0.clone().lerp(p1,.30+.30*r());
     a.y+=j*height*.195-.086+(r()-.5)*.084;
     a.x+=(r()-.52)*(.18+.06*j);
     const scale=d*(.32+.23*r())*(1-.128*j),type=Math.floor(r()*3);
     bins[type].push([a,r()*TAU,.76*scale,scale*(.52+.42*r()),scale,.86+.119*r(),(r()-.5)*.25,(r()-.5)*.23]);
    }
    s+=d;
   }
 }
 for(let i=0;i<3;i++)put(T,group,p.meshes.boulder_lod,fieldStock(T,p,'boulder'),bins[i],'scanned stones / dry-fitted field wall');
}
function river(ctx,Q,look){
 const {THREE:T,start,length,road,group}=ctx,{snap}=Q;
 if(start>988)return;
 const from=Math.max(38,start),end=Math.min(988,start+length);if(end-from<8)return;
 const P=[],UV=[],I=[];
 for(let j=0;j<=Math.ceil((end-from)/2.5);j++){
  const u=from-start+(end-from)*j/Math.ceil((end-from)/2.5),s=start+u,x=streamAcross(s);
  for(let i=0;i<5;i++){
   const q=i/4-.5,h=smooth(37,77,s)*(1-smooth(830,985,s));
   const a=road(u,x+q*(5.9+.97*sin(s*.042))*h),bed=snap(u,x).y;
   a.y=bed+.372-.022*cos(q*PI);
   P.push(a.x,a.y,a.z);UV.push(q,s);if(j&&i){const k=j*5+i;I.push(k-6,k-5,k,k-6,k,k-1);}
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(I);
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,uniforms:look.uniforms,
 vertexShader:`varying vec3 p;varying vec2 t;void main(){p=(modelMatrix*vec4(position,1.)).xyz;t=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;varying vec2 t;uniform float stamp;uniform vec3 lightDir,haze;
 void main(){float q=sin(18.*t.y+90.*t.x-3.7*stamp)*cos(37.*t.x-2.3*stamp)+.51*sin(7.2*t.y-63.*t.x-2.4*stamp);
 vec3 n=normalize(vec3(.031*q,1.,.042*cos(12.1*t.y+87.*t.x-2.2*stamp))),v=normalize(cameraPosition-p);
 float res=pow(1.-max(0.,dot(v,n)),2.1),sh=pow(max(0.,dot(n,normalize(v+lightDir))),43.);
 vec3 c=mix(vec3(.14,.225,.212),vec3(.64,.74,.77),.214+.619*res)+vec3(.98,.93,.78)*sh*.18;
 float foam=smoothstep(.27,.49,abs(t.x))*(.19+.50*sin(7.1*t.y+q)**2);
 c=mix(c,vec3(.79,.81,.74),foam*.36);float d=length(v);
 gl_FragColor=vec4(mix(c,haze,smoothstep(73.,890.,distance(cameraPosition,p))),.59+.31*res);}
 `.replace('sin(7.1*t.y+q)**2','pow(abs(sin(7.1*t.y+q)),2.)')});
 m.name='Highland stream / flowing surface';const o=new T.Mesh(g,m);o.renderOrder=3;group.add(o);
}
export function* buildFieldSection(ctx,field,look){
 const {THREE:T,group,start,length,widthAt,ground,road,low,seed}=ctx,P=field.stock,Q=terrainContact(group,ground),{snap}=Q,r=random(hash(seed^0x61cea193));
 const floor=(u,x,m,h)=>rockFoot(snap,u,x,m,h,.16);
 const slabs=[],lods=group.userData.fieldLod=[];
 for(const [s,side,delta,rScale,h,yaw] of cuts){
  const u=s-start;if(u<2||u>=length-2||side<0)continue;
  const f=highlandWeight(s),x=side*(widthAt(u)+delta-1.59),p=floor(u,x,3.8*rScale,5.1*rScale);
  const step=side*(widthAt(u)+Math.max(3.5,delta-8.42*rScale));
  const verge=snap(u,step,-.9).y;
  p.y=Math.min(p.y-.52,verge)-(side<0?1.67:.28);
  p.z+=.75;
  const shrink=s===67||s===87?.95:.63+.22*r();
  slabs.push([p,(side>0?-PI*.49:PI*.53)+yaw,rScale*f,h*f*shrink,(.72+.14*r())*rScale*f,.91+.085*r(),(r()-.5)*.075,side*(side<0?.23:.082)]);
 }
 if(slabs.length){
  const a=put(T,group,P.meshes.cliff,fieldStock(T,P,'cliff'),slabs,'full-depth photogrammetric mountain walls');
  const b=put(T,group,P.meshes.cliff_lod,fieldStock(T,P,'cliff'),slabs,'distance mesh / scanned rock walls');b.visible=false;lods.push([a,b]);
 }
 yield;
 const rockNames=Object.keys(P.meshes).filter(x=>x.startsWith('moss_')),grass=Object.keys(P.meshes).filter(x=>x.startsWith('grass_')),bins=Object.fromEntries([...rockNames,...grass,'boulder'].map(n=>[n,[]]));
 for(let j=0;j<(low?45:84);j++){
  const u=5+r()*(length-10),side=r()<.55?1:-1,s=start+u;
  const W=highlandWeight(s),x=side*(widthAt(u)+1.24+(.79*r()+.21*r()**2)*17.6);
  const scale=W*(.29+1.01*r()**1.5)*(j%12===0?2.46:1.0),h=(.72+.48*r())*scale;
  if(Math.abs(x)-widthAt(u)<scale*1.59+.64||W<.13)continue;
  const p=floor(u,x,scale,scale*1.26);
  const key=j%3===0?'boulder':rockNames[Math.floor(r()*rockNames.length)];
  const check=key==='boulder'?1:.57;
  bins[key].push([p,r()*TAU,scale*check,h*check,scale*check,.82+.17*r(),(r()-.5)*.22,(r()-.5)*.18]);
  if(j%13===0)yield;
 }
 // Short tufts follow natural damp tongues and verges, taller stems are
 // interrupted on stone, and the other slope stays a distinctly different height.
 const N=low?284:842;
 const tuft=assembler(T),point=(x,y,z)=>new T.Vector3(x,y,z);
 for(let j=0;j<N;j++){
  if(j%40===0)yield;
  const u=4+r()*(length-8),s=start+u,W=highlandWeight(s);if(W<.09)continue;
  const side=r()<.47?1:-1,a=sin(s*.053+side*.98)*.5+.5;
  const offset=.46+(r()**3.18)*(3.66+5.2*r()),x=side*(widthAt(u)+offset);
  if(a*r()<.11||(offset>4.1&&side===1&&sin(s*.071)>.49))continue;
  const type=grass[(j+(side>0?2:0))%grass.length];
  const v=(.97+1.46*r())*(.58+.60*W)*(j%4===1?1.49:1.0);
  if(Math.abs(x)-widthAt(u)<.40+v*.24)continue;
  const p=snap(u,x,-.012),scale=v*(.82+.35*r());
  bins[type].push([p,r()*TAU,v,scale,v,.79+.205*r(),(r()-.5)*.22,(r()-.5)*.19]);
  if((j%((low?4:3))===0)&&offset<1.82&&W>.52){
   const steps=low?4:7;
   for(let k=0;k<steps;k++){
    const az=k*2.399+r()*.43,ht=.18+(.14+.31*r())*(.52+.67*a),rs=.011+.016*r(),lean=ht*(.29+.57*r());
    const X=cos(az),Z=sin(az),U=sin(az)*rs,Y=-cos(az)*rs;
    const base=p.clone().add(point((r()-.54)*.27,-.003,(r()-.50)*.316));
    const mid=base.clone().add(point(X*lean*.34,ht*.62,Z*lean*.34)),tip=base.clone().add(point(X*lean,ht*.827,Z*lean));
    tuft.quad(base.clone().add(point(-U,0,-Y)),base.clone().add(point(U,0,Y)),mid.clone().add(point(U*.57,0,Y*.57)),mid.clone().add(point(-U*.57,0,-Y*.57)),[[.48,.03],[.54,.03],[.54,.55],[.48,.55]]);
    tuft.tri(mid.clone().add(point(-U*.57,0,-Y*.57)),mid.clone().add(point(U*.57,0,Y*.57)),tip,[[.48,.55],[.56,.55],[.50,.90]]);
   }
  }
 }
 if(tuft.count){const m=new T.Mesh(tuft.build(),fieldStock(T,P,'reed'));m.name='rooted live shoulder fescues';m.userData.terrainOnlyDetail=true;group.add(m);}
 for(const n of Object.keys(bins)){
  const type=n.startsWith('grass')?'meadow':n==='boulder'?'boulder':'moss';
  const mesh=put(T,group,P.meshes[n],fieldStock(T,P,type),bins[n],'scan ground cover / '+n);
  if(n==='boulder'&&mesh){
   const lowMesh=put(T,group,P.meshes.boulder_lod,fieldStock(T,P,type),bins[n],'distance mesh / scanned boulders');lowMesh.visible=false;lods.push([mesh,lowMesh]);
  }
  if(n.startsWith('grass')&&mesh){
   // At long range true blades are already subpixel. Pair with a small
   // empty instance node to keep far sections from spending on grass.
   const off=new T.Group();off.name='grass beyond silhouette detail';off.visible=false;group.add(off);lods.push([mesh,off]);
  }
 }
 yield;
 const pools=[[],[],[]];
 for(const [s,x,h]of stands){
  const u=s-start;if(u<3||u>=length-3)continue;
  const W=highlandWeight(s);if(W<.2)continue;
  const sc=h*(.53+.47*W),p=snap(u,x,-.21),bag=pools[Math.round((s+x)*7.1)%3];
  bag.push([p,TAU*r(),sc*.69,sc,sc*.74,.73+.21*r(),(r()-.5)*.058,(r()-.5)*.068]);
 }
 const near=low?12:23;
 for(let i=0;i<near;i++){
   const m=18+r()*(length-33),s=start+m,W=highlandWeight(s);if(W<.25)continue;
   const side=r()<.65?-1:1,x=side*(22.7+75.0*r()**1.29);
   if(side===-1&&Math.abs(x-streamAcross(s))<8.7)continue;
   const h=W*(5.65+9.3*r()),p=snap(m,x,-.52);
   pools[i%3].push([p,TAU*r(),h*.78,h,h*.76,.76+.19*r(),(r()-.5)*.075,(r()-.5)*.071]);
 }
 for(let i=0;i<pools.length;i++){
  if(!pools[i].length)continue;
  const [bark,crown]=trees(T,P,i,low);
  put(T,group,bark,fieldStock(T,P,'bark'),pools[i],'normalized tapered stem and limbs');
  put(T,group,crown,fieldStock(T,P,'needle'),pools[i],'individually forked needle atlas sprays',true);
  yield;
 }
 for(const mark of buildings)if(mark.s>start+12&&mark.s<start+length-12){
  house(ctx,Q,mark,r,P);yield;
 }
 dryWall(ctx,Q,r,P);river(ctx,Q,look);
}

// The long-route fells reuse the field study's stone courses, scanned
// conifer fans and metric UVs. The opening and its placements stay intact.
export {assembler as fieldAssembler,trees as fieldTrees,put as fieldPut,house as fieldCroft};
