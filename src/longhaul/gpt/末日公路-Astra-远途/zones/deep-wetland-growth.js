import {sedge} from './wetland-herbs.js';
import {shores} from './wetland-relief.js';
import {wind as r,smooth,blendTint as mix,markers} from './waterside-kit.js';
import {fieldStock} from './highland-field-material.js';
const {sin,cos,abs,min,max}=Math;
const stores=new WeakMap();
function remember(o){o.userData.keepAcrossChunks=true;return o;}

// The open willow canopy is broken up into independently tilted branch fans.
// Paint their fine twigs once; trunks, buttresses, branch forks, seed stems,
// sunlit culms and the foreground blades are actual tapered 3-D geometry.
function canopy(T,grass) {
 const d=document.createElement('canvas');d.width=d.height=512;
 const c=d.getContext('2d');
 const stroke=(x,y,X,Y,w,color)=>{
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 };
 if(grass){
  for(let j=0;j<102;j++){
   const x=88+r(j,18)*336,tilt=1.5*(x-256)/256;
   const y=491-(211+r(j,11)*220)*(1-.12*abs(tilt)),u=27*r(j,9)+tilt*41;
   stroke(x,512,x+u,y,1.75+r(j,67)*1.4,'#c7bd93');
   if(r(j,61)>.55)stroke(x+u,y,x+u+u*.18+4,y-28,4.7,'#fff6dd');
   for(let k=0;k<5;k++){
    const t=.27+.14*k,a=x+u*t,h=510+(y-510)*t,b=(k%2?1:-1)*(22+r(j,k+9)*31);
    c.fillStyle=['#fff8d5','#e0e1bf','#ced4ac','#a4a682'][Math.floor(r(j,k+21)*4)];
    c.beginPath();c.moveTo(a,h);c.quadraticCurveTo(a+b*.6,h-63,a+b,h-46);
    c.quadraticCurveTo(a+b*.67,h-44,a,h+12);c.fill();
   }
  }
 }else{
  for(let j=0;j<56;j++){
   const x=48+394*r(j,10),a=(x-251)/194,y=27+124*a*a+r(j,51)*153;
   const bend=(.45+.55*r(j,81))*a*30+9;
   const fall=(.37+.63*r(j,71))*(478-y-116*a*a);
   const root=iv=>[x+iv*bend+4*sin(iv*8+j),y+iv*fall];
   stroke(255,200,x,y,2.6,'#857b5f');
   for(let k=0;k<23;k++){
    const [u,v]=root(k/23),[p,q]=root((k+1)/23);
    stroke(u,v,p,q,2.9-.061*k,'#a09562');
    const side=k%2===1?-1:1,d=side*(11+r(k,j+16)*21),h=7+r(j,k+32)*31;
    c.fillStyle=['#9ca272','#bdbb7f','#eef1b0','#d6db93','#b6c782','#edebb8'][Math.floor(r(j,k+89)*6)];
    c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+1.2*d,v-4,u+d,v+h);
    c.quadraticCurveTo(u+.42*d,v+h*.68,u,v);c.fill();
   }
  }
 }
 const t=new T.CanvasTexture(d);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return remember(t);
}
function shape(T){
 const pos=[],uv=[],color=[],idx=[],v=new T.Color();
 function vertex(x,y,z,a,b,col,light=1){
  const n=pos.length/3;pos.push(x,y,z);uv.push(a,b);v.setHex(col).multiplyScalar(light);
  color.push(v.r,v.g,v.b);return n;
 }
 const quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
 function panel(x,y,z,w,h,a,b,shade){
  const X=cos(a)*w*.5,Z=sin(a)*w*.5,d=sin(b)*h,V=cos(b)*h;
  const l=vertex(x-X,y,z-Z,0,0,0xffffff,shade*.53);
  vertex(x+X,y,z+Z,1,0,0xffffff,shade*.57);
  vertex(x+X+d*sin(a),y+V,z+Z-d*cos(a),1,1,0xffffff,shade);
  vertex(x-X+d*sin(a),y+V,z-Z-d*cos(a),0,1,0xffffff,shade*.98);quad(l,l+1,l+2,l+3);
 }
 function branch(a,b,R,r,light){
  const sides=6,dir=b.clone().sub(a).normalize(),u=new T.Vector3(0,0,1).cross(dir).normalize(),v=u.clone().cross(dir);
  for(let j=0;j<=sides;j++){
   const t=j/sides*6.2832,q=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t));
   const A=a.clone().addScaledVector(q,R),B=b.clone().addScaledVector(q,r);
   const l=vertex(A.x,A.y,A.z,j/sides,0,0xffffff,.73*light);
   vertex(B.x,B.y,B.z,j/sides,.63,0xffffff,light);
   if(j>0)quad(l-2,l,l+1,l-1);
  }
 }
 function done(){
  const g=new T.BufferGeometry();
  for(const [key,data,size]of [['position',pos,3],['uv',uv,2],['color',color,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return remember(g);
 }
 return {vertex,quad,panel,branch,done};
}
function reedBlade(T){
 const g=shape(T);
 for(let j=0;j<18;j++){
  const a=2.399*j,jitter=r(j,174),u=cos(a),v=sin(a);
  const rad=.24*r(j,73),x=u*rad,z=v*rad,h=.28+.64*r(j,68);
  const stem=j%5===0,bend=stem?.08:.19+.19*jitter;
  const hue=stem?0xffe3ac:j%3===1?0xc2c579:0xf0eeaf;
  for(let k=0;k<=3;k++){
   const t=k/3,s=t*t*bend,w=stem?.0078:.025*[.64,1,.67,.013][k];
   const X=x+u*s+.12*t*t,Y=(stem?.85+.20*jitter:h)*t-(stem?0:.37*t*t*t*jitter),Z=z+v*s;
   const n=g.vertex(X-v*w,Y,Z+u*w,0,t,hue,.31+t*.81);
   g.vertex(X+v*w,Y,Z-u*w,1,t,hue,.44+t*.69);
   if(k)g.quad(n-2,n-1,n+1,n);
   if(k===3&&stem){
    for(let b=0;b<2;b++){
     const D=cos(a+b*1.57),F=sin(a+b*1.57),H=.11+jitter*.074;
     for(let l=0;l<=3;l++){
      const w=[.006,.024,.016,.002][l],p=l/3;
      const i=g.vertex(X+.054*p-w*D,Y+p*H,Z-w*F,0,p,0xffecd2,1.4+p);
      g.vertex(X+.054*p+w*D,Y+p*H,Z+w*F,1,p,0xfff7dd,1.5+p);
      if(l)g.quad(i-2,i-1,i+1,i);
     }
    }
   }
  }
 }
 return g.done();
}
function copse(T){
 const trunk=shape(T),leaves=shape(T),simple=shape(T),P=(...a)=>new T.Vector3(...a);
 const foot=P(0,-.056,0),fork=P(.054,.245,-.037);
 trunk.branch(foot,fork,.052,.035,1);
 for(let i=0;i<6;i++)trunk.branch(P(.011,.096,-.009),P(.104*cos(i),-.072,.11*sin(i)),.022,.009,.82);
 for(let j=0;j<8;j++){
  const a=j*2.399,b=.094+.28*r(j,71),u=cos(a),v=sin(a);
  const joint=P(.055+.088*u,.427+.111*r(j,17),v*.092);
  trunk.branch(fork,joint,.024,.014,.96);
  const end=P(.025+b*u,.927-1.21*b+.188*r(j,46),b*v);
  trunk.branch(joint,end,.014,.005,1.19);
  for(let k=0;k<7;k++){
   const yaw=a+2.39*k,off=k===0?0:.057+.083*r(k,j+67);
   const H=.23+.302*r(j,k+312),strength=.79+.44*r(j,k+112);
   const ribbon=k>3,xt=end.x+off*cos(yaw),zt=end.z+off*sin(yaw);
   const bottom=end.y-H*(ribbon?.88:.57)+r(j,k+32)*.069;
   const roll=.99*r(k,j+12)-.49;
   leaves.panel(xt,bottom,zt,ribbon?.122+.12*r(k,j+9):.29+.153*r(j,k+90),H,yaw,roll,strength);
   if(k===2||k===4)trunk.branch(end,P(xt,bottom+.64*H,zt),.006,.002,.98);

  }
  simple.panel(.033+b*.76*u,.126+.263*r(j,72),b*.75*v,.41+.28*r(j,46),.46+.34*r(j,72),a,.52*sin(a),.92);
  if(!(j%2))simple.panel(.24*u,.06+.09*r(j,94),.21*v,.53,.49,a+.97,.25*cos(a),.69);
 }
 return [trunk.done(),leaves.done(),simple.done()];
}
function cached(ctx){
 const T=ctx.THREE;
 if(stores.has(T))return stores.get(T);
 const grass=shape(T);
 for(let j=0;j<3;j++)grass.panel(.21*cos(j*2.09),-.025,.21*sin(j*2.09),1.31,1.04-j*.083,j*2.09,.13,1);
 const [trunk,leaves,simple]=copse(T);
 const set={sedge:sedge(shape,T,false),purple:sedge(shape,T,true),blade:reedBlade(T),spray:grass.done(),trunk,leaves,simple,willow:canopy(T,false),swale:canopy(T,true)};
 stores.set(T,set);return set;
}
function organic(ctx,map,intensity,wave){
 const T=ctx.THREE;
 const m=new T.MeshPhongMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:map ? .395 : 0,shininess:4,specular:0x0e1009});
 m.onBeforeCompile=s=>{
  s.uniforms.fenTime=ctx.atlasUniforms?.stamp??{value:0};
  s.vertexShader='uniform float fenTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float gust=sin(fenTime*1.49+instanceMatrix[3].z*.14+instanceMatrix[3].x*.29);
   transformed.x+=${wave}*gust*max(0.,position.y)*max(0.,position.y);
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight=outgoingLight*.87+diffuseColor.rgb*${intensity};
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'fen-organic-'+wave+'-'+intensity;
 return ctx.atlasShade?.(m,.63)??m;
}
export function* fenGrowth(ctx,root,profile,buffer){
 const {THREE:T,start,length,anchor,group,low,atlasStock:stock,widthAt}=ctx;
 const assets=cached(ctx),sea=-anchor.y,trees=[],forest=[],tall=[],bloom=[],reeds=[],grass=[],stones=[];
 const temp=new T.Object3D();
 function add(b,p,x,y,z,a,tint){
  temp.position.copy(p);temp.rotation.set(0,a,0);temp.scale.set(x,y,z);temp.updateMatrix();
  b.push([temp.matrix.clone(),tint]);
 }
 function draw(name,geo,mat,data,cast=true){
  if(!data.length){mat.dispose();return null;}
  const o=new T.InstancedMesh(geo,mat,data.length),C=new T.Color();
  for(let i=0;i<data.length;i++){o.setMatrixAt(i,data[i][0]);o.setColorAt(i,C.setHex(data[i][1]));}
  o.name='fen / '+name;o.userData.fieldAlphaCaster=!!mat.map&&mat.alphaTest>0&&cast;
  group.add(o);return o;
 }
 function pair(a,b){if(a&&b){b.visible=false;(group.userData.fieldLod??=[]).push([a,b]);}}
 for(const f of [-1,1]){
  // Sunlit hummocks on the very lip of the levee, before the bank falls
  // away. Flower colonies favour the inner arc; the opposite bank stays low.
  markers(start,length,low?1.71:1.09,.31*f,.28,543+f,(u,i,s)=>{
   const W=widthAt(u),q=shores(s,f);
   const patch=.47+.21*sin(s*.29+f)+.16*sin(s*.087-f*.67)+.16*cos(s*.53+f*2.22);
   const edge=.86+r(i,f+73)*.42;
   const p=root(u,f*(W+edge),-.064);
   if(p.y<sea-.12||patch<.05)return;
   const high=(.47+.64*patch)*(.56+.44*r(i,62));
   const wide=.83+.34*r(i,72);
   const blossom=patch>.37&&r(i,63)<.13+.27*sin(s*.24+f*1.16)+.16*q.front;
   const shade=blossom?0xfffbfc:mix(0xffde9b,0xd5f99d,.41+.39*cos(.082*s-f));
   add(blossom?bloom:tall,p,wide,high*(blossom?1.04:.77),1.1,6.28*r(i,76),shade);
   if(q.front>.01&&!low&&r(i,42)<.44*q.front){
    const v=root(u,f*(W+1.42),-.056);
    add(tall,v,1.27,high*1.06,1.14,6.27*r(i,15),mix(0xc8f6b3,0xffdb8c,r(i,87)));
   }
  });
  const spread=low?2.71:1.87;
  markers(start,length,spread,3+f*.42,spread*.48,363+f,(u,i,s)=>{
   const q=profile(s,f),W=widthAt(u),patch=.51+.27*sin(s*.107+f*1.41)+.22*cos(s*.32+f);
   const zone=buffer(s,f);
   for(const j of [0,1,2,3]){
    const e=[2.36+1.7*r(i,28),4.32+2.61*r(i,57),q.axis+q.span*(.75+.58*r(i,8)),q.back-q.width+.71+6*r(i,300)][j];
    if(e<2.1||zone&&e>3&&e<35||j===3&&low||r(i,j+f*39)>.29+.79*patch)continue;
    const p=root(u,f*(W+e),-.083),y=p.y-sea;
    if(y<-.62)continue;
    const mat=mix(0x7d904f,q.tint,.22+.75*r(i,j+213));
    const wet=1-smooth(.47,2.8,y),t=(.55+.56*patch+.89*wet)*(.54+.62*r(i,j+71));
    const w=j>1?2.03+1.6*patch:1.09+.64*patch;
    if(e>8)add(grass,p,w,t,w,4.83*r(i,33),mat);
    if(j<2&&r(i,j)<(low?.33:.51))add(reeds,p,w,t*1.24,w,6.26*r(i,j+11),mat);
   }
  });
  // Reed fringe at the exposed contour of the rendered bed; search from
  // land to water and bisect in X on this row. No roots on the mirror.
  markers(start,length,low?6.1:3.62,5.6*f,1.78,46+f,(u,i,s)=>{
   const W=widthAt(u),q=profile(s,f);
   let x=W+1.45,p=root(u,f*x),seen=0;
   const pause=buffer(s,f);
   for(let X=x+3.91;X<87&&seen<4;X+=3.91){
    const next=root(u,f*X);
    if((p.y-sea)*(next.y-sea)<0&&(!pause||X>42||X<15)){
     let a=p.y>sea?x:X,b=p.y>sea?X:x;
     for(let j=0;j<5;j++){const m=(a+b)/2;if(root(u,m*f).y>sea)a=m;else b=m;}
     const h=.91+.8*r(i,111+seen)+.34*sin(s*.078+f);
     const t=mix(0x849554,q.tint,r(i,64+seen));
     const v=root(u,a*f,-.08),width=1.66+1.27*r(i,44+seen);
     if(a>21&&r(i,93+seen)<.83)add(grass,v,width,h,width,r(i,45)*6,t);
     if(a<21&&r(i,85)<.79)add(reeds,v,1.94,h*1.35,1.97,r(i,2)*6.25,mix(t,0xf7cf7c,.46));
     seen++;
    }
    x=X;p=next;
   }
  });
  yield;
  // Poplar galleries stand on unflooded islands. Only selected long bends
  // get a close specimen, keeping broad views across the tidal pools.
  function tree(u,x,H,far,seed){
   const p=root(u,x,-.112);if(p.y<sea-.025)return;
   const width=min(H*(.68+.56*r(seed,99)),(abs(x)-widthAt(u)-1.5)*1.33);
   if(width<2)return;
   const hue=mix(0x398474,0xb5b34c,.06+.77*r(seed,51));
   add(far?forest:trees,p,width,H,width*.89,6.28*r(seed,2),hue);
  }
  markers(start,length,25,4+f*6,11.1,39+f,(u,i,s)=>{
   const q=profile(s,f);
   if(buffer(s,f)||r(i,f+11)>q.woods*.77)return;
   const x=widthAt(u)+3.7+6*r(i,16);
   if(root(u,f*x).y>sea+.08)tree(u,f*x,5.8+7.5*r(i,58),false,i+f*15);
  });
  for(const [s,F,x,h] of [[72,-1,10.8,11.7],[92,-1,13.6,9.6],[56325,1,11.7,9.8],[56343,1,13.8,11.4],[102157,-1,11.2,13],[102169,-1,10.6,8.3]]){
   if(s>=start&&s<start+length&&F===f)tree(s-start,F*x,h,false,s);
  }
  markers(start,length,low?39:25,11*f,11,24+f,(u,i,s)=>{
   const q=profile(s,f);
   if(r(i,91+f)>q.woods+.24)return;
   for(let j=0;j<(low?2:4);j++){
    const z=u+(r(i,511+j)-.5)*22,x=35+49*r(i,51)+15*r(i,j+35);
    if(z<0||z>=length||x<53&&buffer(s,f))continue;
    tree(z,f*x,5+10*r(i,491+j),x>59,i*5+j);
   }
  });
  for(const band of [0,1,2]){
   markers(start,length,(low?13:8)+band*1.1,9.6+f*3,4,16+f+band,(u,i,s)=>{
    const q=profile(s,f);
    const place=.47+.27*sin(s*.018+f*2.7+band)+.26*sin(s*.058+band);
    if(place<.29-q.woods*.24)return;
    const x=92+band*56+24*sin(s*.007+band+f*2.5)+23*r(i,band+91);
    tree(u,f*x,(4+7*place+12*r(i,band+15))*(band===2?1.35:1),true,i+f*11+band);
    if(!low&&band===0&&place>.37)tree(u,f*(x-11.9-r(i,277)*14),3.9+7*r(i,328),true,i*1.13+f*13);
   });
  }
  // Low eroded revetments alternate with reed beds. Sink each scanned
  // outcrop below the toe, rather than dressing the bank with ellipsoids.
  if(stock)markers(start,length,low?23:14.7,4.1,6.8,83+f,(u,i,s)=>{
   if(sin(s*.032+f*2.43)<-.04)return;
   const x=widthAt(u)+2.76+r(i,61)*1.5,p=root(u,f*x,-.32);
   add(stones,p,.38+r(i,19)*.33,.19+.22*r(i,22),.38+.46*r(i,76),r(i,13)*6,0xb2a78e);
  });
  yield;
 }
 const swale=organic(ctx,assets.swale,.39,.033);
 draw('reed marsh',assets.spray,swale,grass);
 pair(draw('sedge fans',assets.sedge,organic(ctx,null,.59,.064),tall),
      draw('sedge meadow',assets.spray,swale,tall,false));
 pair(draw('loosestrife',assets.purple,organic(ctx,null,.68,.054),bloom),
      draw('flower bank',assets.spray,swale,bloom,false));
 pair(draw('seed-heads',assets.blade,organic(ctx,null,.46,.067),reeds),
      draw('distant stems',assets.spray,swale,reeds,false));
 yield;
 const bark=stock?fieldStock(T,stock,'bark').clone():new T.MeshPhongMaterial({color:0x857863});
 bark.vertexColors=true;bark.side=T.DoubleSide;bark.userData.keepAcrossChunks=false;
 if(stock){
  bark.color.setHex(0xe5cead);bark.emissive.setHex(0x4a3826);
  bark.emissiveIntensity=.41;
 }
 ctx.atlasShade?.(bark);
 draw('pollards',assets.trunk,bark,trees.map(([m])=>[m,0xeee5d5]));
 const willow=organic(ctx,assets.willow,.5,.022);
 pair(draw('split willow crown',assets.leaves,willow,trees),
      draw('distant willow crown',assets.simple,willow,trees,false));
 draw('tree line',assets.simple,willow,forest,false);
 // A separate lean trunk under every distant crown.
 const pole=rememberPole(T,assets);
 draw('distant trunks',pole,new T.MeshPhongMaterial({color:0x837e68}),forest.map(([m])=>[m,0xebe1c7]));
 if(stock&&stones.length){
  const m=fieldStock(T,stock,'boulder').clone();m.userData.keepAcrossChunks=false;ctx.atlasShade?.(m);
  draw('eroded revetment',stock.meshes.boulder_lod,m,stones);
 }
 yield;
}
function rememberPole(T,assets){
 return assets.pole??=remember(new T.CylinderGeometry(.013,.031,.62,5,1,true).translate(0,.24,0));
}
