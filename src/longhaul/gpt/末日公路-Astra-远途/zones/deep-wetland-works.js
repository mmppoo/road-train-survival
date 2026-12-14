import {channelLight,floodMachine} from './wetland-signal.js';
import {birdCrossing,surveyHide} from './wetland-arch.js';
import {wind as r,blendTint as mix} from './waterside-kit.js';
import {fieldStock} from './highland-field-material.js';
const {sin,cos,abs,max,min}=Math;
// Chainage, bank, function, setting-out distance from the riding line, bays.
// Towers, short blinds, fish weirs and the two surviving viaducts each have
// their own working footprint. No road-spanning element.
const works=[
 [82,1,'lookout',14.4,7],[4913,-1,'weir',13,2],[9227,1,'blind',14,4],
 [14321,1,'quay',12,6],[18514,-1,'blind',14,4],[24591,1,'weir',16,3],
 [28403,-1,'quay',13,8],[34723,-1,'lookout',15,4],[39570,1,'blind',13,6],
 [42246,-1,'weir',13,2],[48315,-1,'quay',14,5],[51969,1,'blind',15,5],
 [56349,-1,'viaduct',20.4,4],[56353,1,'survey',23.6,1],[59270,1,'quay',13,5],[64477,1,'blind',13,4],
 [70809,-1,'weir',15,3],[74071,1,'lookout',14,5],[81333,-1,'quay',14,8],
 [84296,1,'viaduct',22,3],[87321,-1,'blind',12,5],[93262,1,'quay',14,6],
 [97464,1,'blind',14,4],[102168,1,'weir',12.7,4],[105492,-1,'quay',13,4]
];
export const worksBuffer=(s,f)=>works.some(([at,side,kind])=>side===f&&abs(at-s)<(kind==='viaduct'?65:kind==='weir'?37:32));
const iron=0x535957,edge=0x8c826d,oxide=0x98583d,rail=0x77503d,white=0xd8c6a3;
const oak=0xd4b097,wood=0xf6cf9c,crete=0xd2c3a7,wet=0x807a63;
function kit(ctx){
 const {THREE:T,atlasStock:stock,group}=ctx;
 const q=new T.Object3D(),up=new T.Vector3(0,1,0),bags={};
 function piece(key,p,w,h,d,color,rot){
  if(w<=0||h<=0||d<=0)return;
  q.position.copy(p);q.scale.set(w,h,d);
  if(rot?.isQuaternion)q.quaternion.copy(rot);else q.rotation.set(...(rot??[0,0,0]));
  q.updateMatrix();(bags[key]??=[]).push([q.matrix.clone(),color]);
 }
 function beam(a,b,w,col,kind='iron',depth=w){
  const dif=b.clone().sub(a),n=dif.length();
  if(n<.00001)return;
  piece(kind,a.clone().lerp(b,.5),w,n+.011,depth,col,new T.Quaternion().setFromUnitVectors(up,dif.normalize()));
 }
 function finish(){
  const C=new T.Color();
  for(const [key,items]of Object.entries(bags)){
   const channel={timber:'bark',stone:'boulder',ashlar:'boulder',patina:'roof',pile:'bark'}[key],cylinder=key==='pipe'||key==='pile';
   let m;
   if(stock&&channel){
    m=fieldStock(T,stock,channel).clone();m.userData.keepAcrossChunks=false;
    m.color.setHex(0xffffff);m.roughness=key==='patina'?.74:.95;
    m.normalScale?.setScalar(key==='stone'?.43:.25);
    m.emissive.setHex(key==='stone'?0x736c5a:0x7e5740);m.emissiveIntensity=.38;
   }else m=new T.MeshStandardMaterial({metalness:channel?0:.19,roughness:channel?.94:.66});
   // Scoured oxide, mottling below the eaves and rolled edges on steel.
   if(key==='optic'){m.emissive.setHex(0xffb944);m.emissiveIntensity=2.2;}
   if(key==='iron'||key==='pipe'){
    m.emissive.setHex(0x503927);m.emissiveIntensity=.19;
    m.onBeforeCompile=s=>{
     s.vertexShader='varying vec3 fenP; varying vec3 fenV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     fenP=(instanceMatrix*vec4(position,1.)).xyz; fenV=position;`);
     s.fragmentShader='varying vec3 fenP; varying vec3 fenV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float p=sin(fenP.x*22.1+fenP.z*7.2+fenP.y*1.74)*sin(dot(fenP,vec3(5.,3.1,11.6)));
      float edge=max(abs(fenV.x*fenV.y),max(abs(fenV.y*fenV.z),abs(fenV.x*fenV.z)));
      diffuseColor.rgb*=.96+.22*p+.35*smoothstep(.222,.25,edge);
      diffuseColor.rgb+=vec3(.082,.046,.016)*smoothstep(.48,.96,p);
     `);
    };
    m.customProgramCacheKey=()=>'fen-oxidised-rail-1';
   }
   ctx.atlasShade?.(m,.86);
   const g=key==='cap'?new T.CylinderGeometry(.054,.5,1,24):
   key==='drum'||key==='optic'?new T.CylinderGeometry(.5,.5,1,36):
   key==='taper'?new T.CylinderGeometry(.479,.5,1,36):key==='ashlar'?new T.CylinderGeometry(.48,.5,1,24):cylinder?new T.CylinderGeometry(.48,.50,1,10):new T.BoxGeometry(1,1,1);
   const o=new T.InstancedMesh(g,m,items.length);o.name='fen / '+key;
   for(let j=0;j<items.length;j++){o.setMatrixAt(j,items[j][0]);o.setColorAt(j,C.setHex(items[j][1]));}
   group.add(o);
  }
 }
 return {piece,beam,finish};
}
function site(ctx,root,b,record){
 const [station,f,kind,x0,n]=record,{road,anchor,start,low,THREE:T}=ctx;
 const u=station-start,sea=-anchor.y;
 // Rigid local datum for the pump house or tower. Long decks are set out
 // by stations so the foundations follow changes of direction in the cut.
 const mid=road(u,x0*f);
 const P=(x,y,z)=>{
  const p=kind==='viaduct'||kind==='quay'?road(u+z,f*(x0+x)):mid.clone();
  if(kind!=='viaduct'&&kind!=='quay'){p.x+=f*x;p.z-=z;}
  p.y=sea+y;return p;
 };
 const toe=(x,z)=>{
  const X=P(x,0,z).x-road(u+z).x;
  return min(-.91,root(u+z,X).y-sea-.52);
 };
 const B=(k,x,y,z,w,h,d,c,rot)=>b.piece(k,P(x,y,z),w,h,d,c,rot);
 const L=(k,x,y,z,X,Y,Z,w,c,d)=>b.beam(P(x,y,z),P(X,Y,Z),w,c,k,d);
 const tube=(...a)=>L('pipe',...a),stick=(...a)=>L('timber',...a),ironwork=(...a)=>L('iron',...a);
 const soil=root(u,f*x0).y-sea;
 const deck=max(1.82,Math.min(4.8,road(u).y-sea-.32),min(5.9,soil+.24));
 function pile(x,z,top,w){
  const base=toe(x,z);
  L('pile',x,base,z,x,top,z,w,oak);
  L('pile',x,base,z,x,.42,z,w*1.07,wet);
  for(const h of [top-.23,top-.34])B('pipe',x,h,z,w*1.11,.069,w*1.11,iron);
 }
 // Wooden crossheads, caps, drift braces, longitudinal bearers, open
 // risers to the abutment, and a catenary carried by the outer row only.
 function quay(z0,span,count,Y,xc){
  const step=span/count,W=1.14;
  for(let j=0;j<=count;j++){
   const z=z0+j*step;
   for(const a of [-1,1]){
    const x=xc+a*W;
    pile(x,z,Y+.91,.215);
    if(j===count)continue;
    stick(x,Y-.207,z,x,Y-.207,z+step,.179,wood,.258);
    stick(x, .09,z,x,Y-.18,z+step,.141,oak);
    if(a===1&&r(j,station)>.12){
     for(let i=0;i<5;i++){
      const v=i/5,t=(i+1)/5;
      tube(x,Y+.77-.64*v*(1-v),z+v*step,x,Y+.77-.64*t*(1-t),z+t*step,.039,edge);
     }
    }
   }
   B('timber',xc,Y-.332,z,2.88,.18,.242,oak);
   if(j===count)continue;
   const pitch=step/(low?10:16);
   for(let i=0;i<(low?10:16);i++){
    const noise=r(j*53+i,station);
    if(kind==='quay'&&j===count-1&&noise>.68)continue;
    B('timber',xc,Y-.051,z+pitch*(i+.5),2.49+.099*noise,.112,pitch-.012,mix(oak,0xf4d9ab,noise),[.006*noise,0,.011*noise]);
   }
  }
 }
 function tower(){
  const blind=kind==='blind',rise=blind?1.32:6.16,Y=deck+rise,H=Y+2.61;
  quay(-n*2,4*n,n,deck,-3.45);
  for(const a of [-1,1])for(const t of [-1,1]){
   const x=1.97*a,z=2.35*t;
   pile(x,z,H,.342);
   if(!blind){
    stick(x,deck+.15,z,-x,Y-.19,z,.177,oak);
    stick(x,deck+.19,z,x,Y-.18,-z,.165,wood);
   }
   const post=Y-.144;
   stick(x,post,z,x+t*.08,post-.02,-z,.251,wood);
   B('timber',a*2.02,H-.108,z,1.39,.21,.215,oak);
  }
  for(const height of [deck,Y]){
   for(const a of [-1,1])B('timber',a*1.82,height-.24,0,.22,.39,6.83,wood);
   for(let j=-3;j<=3;j++)B('timber',0,height-.144,j*.95,5.92,.209,.194,oak);
   for(let i=0;i<23;i++)B('timber',0,height,(i-11)*.283,5.77,.135,.27,mix(oak,wood,r(i,123)));
  }
  // Open viewing slits under deep eaves, dark inside skin, offset battens.
  for(const a of [-1,1]){
   B('timber',0,Y+.58,a*2.39,4.11,.98,.11,wet);
   B('timber',a*2,Y+.58,0,.095,.98,4.77,wet);
   for(let j=0;j<13;j++){
    const y=Y+.166+j*.187;if(j>5&&j<11)continue;
    B('timber',0,y,a*2.479,4.29,.167,.113,mix(oak,wood,r(j,72)));
    B('timber',a*2.086,y,0,.129,.166,4.82,mix(oak,wood,r(j,64)));
   }
   for(let i=-1;i<=1;i++){
    B('timber',a*2.17,Y+1.31,i*1.66,.114,2.55,.15,wood);
    B('timber',i*1.55,Y+1.31,a*2.55,.113,2.55,.124,wood);
   }
   // Collared gable and sheeted verdigris roof with folded seams.
   const pitch=.412,rot=[0,0,-f*a*pitch];
   B('patina',1.56*a,H+.56,0,3.53,.153,6.88,0x988c71,rot);
   for(let j=-6;j<=6;j++)B('iron',1.56*a,H+.67,j*.555,3.56,.058,.049,edge,rot);
   for(const k of [-1,1]){
    stick(0,H+1.18,3.29*k,a*3.16,H-.204,3.29*k,.162,oak);
    B('timber',0,H-.12,3.29*k,6.35,.15,.187,wood);
    B('timber',0,H+.45,3.29*k,.151,1.27,.149,oak);
   }
   tube(a*2.74,Y+1.11,-3.06,a*2.74,Y+1.11,3.06,.076,white);
   tube(-2.73,Y+1.11,a*3.06,2.73,Y+1.11,a*3.06,.076,white);
   for(let i=-2;i<=2;i++){
    tube(a*2.74,Y,1.521*i,a*2.74,Y+1.11,1.521*i,.069,iron);
    tube(1.355*i,Y,a*3.06,1.355*i,Y+1.11,a*3.06,.069,iron);
   }
   tube(-2.75,deck,a*.39,-2.75,Y+1.09,a*.39,.084,iron);
  }
  for(let i=1;i<rise/.32;i++)tube(-2.75,deck+.32*i,-.39,-2.75,deck+.32*i,.39,.059,edge);
  B('iron',0,H+1.307,0,.226,.172,7.07,rail);
  if(blind)return;
  // Old signal mast: halyard, crossbar, amber aviation lens and wind arrow.
  tube(0,H+1,.81,0,H+4.64,.81,.096,iron);
  tube(-1.42,H+3.3,.81,1.42,H+3.3,.81,.087,rail);
  for(const a of [-1,1]){
   tube(0,H+4.15,.81,a*2.4,H+.42,2.35*a,.029,iron);
   tube(a*1.28,H+3.3,.81,a*1.28,H+1.01,.81,.019,rail);
  }
  B('pipe',0,H+4.54,.81,.28,.39,.28,0xd48241);
  B('pipe',0,H+4.79,.81,.39,.09,.39,iron);
 }
 function viaduct(){
  const width=2.89,bays=n,bay=18,z0=-bay*bays*.5,Y=deck+.89;
  // Each trestle has its own footing, tidal staining, bearing plinths
  // and cross girders. The old machine road tails into a failed span.
  for(let j=0;j<=bays;j++){
   const z=z0+bay*j;
   for(const a of [-1,1]){
    const x=width*a,y=toe(x,z);
    B('stone',x,(Y+y)/2-.36,z,1.39,Y-y-.63,1.93,crete);
    B('stone',x,(.47+y)*.5,z,1.64,.47-y,2.29,wet);
    B('stone',x,Y-.92,z,1.93,.49,2.43,crete);
    B('iron',x,Y-.42,z,.74,.42,1.23,iron);
   }
   B('stone',0,Y-1.2,z,7.34,.66,1.6,crete);
   B('iron',0,Y-.22,z,7.02,.42,.39,oxide);
   if(j===bays)continue;
   const summit=k=>Y+3.6+(j===0?2.49:4.8)*sin(k*Math.PI/6);
   for(const t of [-1,1]){
    const x=t*width;
    ironwork(x,Y,z,x,Y,z+bay,.46,oxide);
    ironwork(x,Y-.261,z,x,Y-.261,z+bay,.125,rail,.62);
    ironwork(t*1.09,Y+.162,z,t*1.09,Y+.162,z+bay,.122,iron);
   }
   for(let k=0;k<6;k++){
    const Z=z+k*bay/6,A=summit(k),A1=summit(k+1),next=Z+bay/6;
    for(const t of [-1,1]){
     const x=t*width;
     ironwork(x,Y,Z,x,A,Z,.208,rail);
     ironwork(x,A,Z,x,A1,next,.36,oxide);
     ironwork(x,Y+(k%2?0:A-Y),Z,x,Y+(k%2?A1-Y:0),next,.161,oxide);
     ironwork(x,A-.23,Z,x,A1-.23,next,.079,iron);
     for(const h of [A,Y+.14]){
      B('iron',x,h,Z,.41,.67,.59,rail);
      if(!low)for(const a of [-1,1])for(const v of [-1,1])
       B('pipe',x-.229,h+.19*a,Z+v*.17,.077,.083,.077,edge,[0,0,1.57]);
     }
    }
    ironwork(-width,A,Z,width,A,Z,.247,rail);
    ironwork(-width,A,Z,width,A1,next,.123,iron);
    ironwork(width,A,Z,-width,A1,next,.123,iron);
    for(let t=0;t<4;t++){
     if(r(k*4+t,j)<.17)continue;
     B('timber',0,Y+.009,Z+t*.75,6.24,.159,.36,mix(oak,wet,r(t,k)));
    }
   }
  }
  // Downstream twisted rails extend only into the submerged work zone.
  const end=-z0;
  for(const a of [-1,1]){
   ironwork(a*width,Y,end,a*width,Y+3.6,end,.27,rail);
   ironwork(a*width,Y,end,1.26*a*width,-.74,end+9,.38,oxide);
   ironwork(a*width,Y+3.6,end,a*width*1.3,.8,end+7,.206,rail);
  }
  ironwork(-width,Y+3.61,end,width,Y+3.61,end,.24,oxide);
 }
 function weir(){
  const span=6.82,Y=deck+3.82,H=Y+3.62;
  for(let j=0;j<=n;j++){
   const x=j*span,bed=toe(x,0);
   B('stone',x,(Y+bed)*.5,0,1.85,Y-bed,4.82,crete);
   B('stone',x,(bed+.71)*.5,0,2.18,.71-bed,5.34,wet);
   for(const a of [-1,1]){
    B('stone',x,Y*.5,a*2.33,1.39,Y,1.39,0xcdc0a5,[0,.785,0]);
    B('stone',x,Y-.22,a*2.22,2.42,.51,1.58,crete);
    B('iron',x,H-1.78,a*1.3,.29,3.78,.39,oxide);
    B('iron',x,H,a*1.31,.83,.57,.61,iron);
    ironwork(x,Y,a*1.31,x,H,-a*1.31,.18,rail);
   }
   B('stone',x,Y-.09,0,2.49,.37,5.91,crete);
   B('iron',x,H+.14,0,.45,.49,3.92,oxide);
   if(j===n)continue;
   const c=x+span*.5,shut=Y-(1.25+2.83*r(j,station));
   for(const a of [-1,1]){
    B('iron',c,H,a*1.31,span,.57,.38,oxide);
    B('iron',c,H+.313,a*1.31,span,.091,.5,edge);
    B('iron',c,H-.319,a*1.31,span,.094,.49,rail);
    B('iron',x+.995,Y*.5,a*.46,.195,Y,.26,iron);
    B('iron',x+span-.995,Y*.5,a*.46,.195,Y,.26,iron);
    B('timber',c,Y,a*2.23,span,.203,1.57,wood);
    for(let k=0;k<=4;k++)tube(x+k*span/4,Y,a*2.94,x+k*span/4,Y+1.1,a*2.94,.064,iron);
    for(const hh of [.57,1.1])tube(x,Y+hh,a*2.94,x+span,Y+hh,a*2.94,.075,0xc49a5c);
    // Hoist guide, wheel cheeks, drive shafts, lifting cables.
    const ax=c+a*1.48;
    tube(ax,H-.26,0,ax,shut,0,.076,iron);
    tube(ax,H,0,ax,shut,.079,.044,rail);
    B('pipe',ax,H+.18,0,1.19,.77,1.19,iron,[0,0,1.571]);
    for(const t of [-1,1])B('pipe',ax+t*.38,H+.18,0,1.43,.092,1.43,oxide,[0,0,1.571]);
   }
   tube(c-2.03,H+.18,0,c+2.03,H+.18,0,.29,rail);
   B('patina',c,shut-2.09,0,4.85,4.24,.44,0x809b94);
   for(let k=0;k<=6;k++)B('iron',c,shut-k*.69,-.27,4.89,.149,.16,0x6b7e6f);
   for(let k=-2;k<=2;k++)B('iron',c+k*.9,shut-2,-.33,.13,4.41,.129,iron);
   // Corrugated open canopy above the hoist mechanism.
   for(const a of [-1,1]){
    const rot=[a*.27,0,0];
    B('patina',c,H+1.74,1.14*a,span+.24,.142,2.49,0xb89679,rot);
    for(let k=0;k<12;k++)B('iron',x+k*span/12,H+1.84,a*1.14,.055,.042,2.49,rail,rot);
    B('iron',x,H+1.11,a*1.41,.153,1.7,.163,oxide);
    if(j===n-1)B('iron',x+span,H+1.11,a*1.41,.153,1.7,.163,oxide);
   }
  }
  for(const z of [-.52,.52])tube(-1.33,.42,z,-1.33,Y+1.4,z,.097,oxide);
  for(let k=.49;k<Y+1.4;k+=.359)tube(-1.33,k,-.52,-1.33,k,.52,.064,iron);
  B('iron',0,Y*.46,-3.43,.41,Y*.86,.097,white);
  for(let k=.3;k<Y-.5;k+=.341)B('iron',0,k,-3.51,.34,.123,.081,oxide);
  quay(-23,20,5,deck,-1.28);
 }
 if(station===82)channelLight({P,B,L,toe,deck,quay});
 else if(kind==='lookout'||kind==='blind')tower();
 if(station===102168)floodMachine({P,B,L,deck,ctx});
 if(kind==='quay')quay(-n*2,4*n,n,deck,0);
 if(kind==='viaduct'&&station===56349)birdCrossing({P,B,L,toe,low});
 else if(kind==='viaduct')viaduct();
 if(kind==='survey')surveyHide({P,B,L,toe,low,ctx});
 if(kind==='weir')weir();
}
export function* fenWorks(ctx,root){
 const b=kit(ctx);
 for(const record of works){
  if(record[0]<ctx.start||record[0]>=ctx.start+ctx.length)continue;
  site(ctx,root,b,record);yield;
 }
 b.finish();
}
