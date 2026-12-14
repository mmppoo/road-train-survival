// The King's Road runs through a vineyard, an irrigation district, hanging
// towns, and finally the terraces of the Scriptorium. All placement uses the
// ride's longitudinal coordinate, never camera position or elapsed time.
import {random,hash,mix,smooth} from '../world-route.js';
import {shade,addAt} from './upland.js';
import {fieldStock} from './highland-field-material.js';
import {fieldPut} from './highland-field-geometry.js';
import {aerie,arcade} from './deep-otherworld-aerie.js';

const {sin,cos,abs,PI,min,max,floor,exp}=Math;
const buff=[.738,.687,.552],limestone=[.846,.799,.66],earth=[.424,.393,.305],lichen=[.323,.411,.261],wood=[.347,.241,.151],tile=[.522,.288,.206],teal=[.241,.403,.425];
export function realmLand(s,x,e,noise){
 const i=x<0?-1:1,across=e+sin(s*.0185+i)*2.9+noise(s,97,177)*4.3,
  crop=sin(s*.00042+1.3)+.61*cos(s*.00177-.24),
  west=smooth(-.28,.42,-crop*i),open=1-smooth(320,860,s),
  cut=smooth(1,14,across)*(1-smooth(28,61,across)),
  belts=2.16*smooth(10,13,across)+3.4*smooth(25,30,across)+7.7*smooth(46,55,across),
  strath=1-smooth(142,425,abs(s-54169)),library=1-smooth(122,440,abs(s-97808));
 // Faulted amphitheatre: one side a hanging valley with headlands, the
 // other a stepped ridge with locally independent strike and bedding.
 const brink=smooth(12,58,across)*(1-smooth(98,386,across));
 const horn=smooth(42,154,e)*(1-smooth(212,513,e))*max(0,.43+.62*noise(s+x*.57,154,3633)+.47*noise(s-x*.38,101,451));
 const drama=(.33+.67*west)*horn*(46+33*noise(s+x*.6,218,543));
 const dale=(.56+.44*cos(s*.00532+i*.76))*brink*(1-west)*21;
 const exposed=(belts*(.21+.79*west)+cut*(.85*noise(s,19,197)+.58*noise(s+x*.92,8,198)))*(1-smooth(85,248,e));
 const sweep=(i>0?open*35:open*6)+strath*(i>0?26:18)+library*(i<0?20:11);
 return (drama-dale+exposed)*(1-.76*max(open,strath,library))-sweep*brink;
}
const pool=new WeakMap();
function surfaces(ctx){
 const {THREE:T,atlasStock:S,atlasUniforms,atlasShade}=ctx,key=atlasUniforms??S;
 if(pool.has(key))return pool.get(key);
 const result={};
 for(const [kind,col] of [['cliff',0xf8f5e5],['boulder',0xdadcc1],['meadow',0xc0bd84]]){
  const m=fieldStock(T,S,kind).clone();m.color.set(col);
  // A small warm bounce from the limestone banks keeps shadow-side
  // photogrammetry legible against the brighter diffuse masonry material.
  if(kind!=='meadow'){
   m.side=T.DoubleSide;m.emissiveMap=null;
   m.emissive.setRGB(.085,.09,.069);
   m.normalScale.set(.63,.63);
  }
  m.userData.keepAcrossChunks=true;result[kind]=atlasShade?atlasShade(m,.72):m;
 }
 pool.set(key,result);return result;
}
function mount(ctx,scan){
 const {THREE:T,atlasStock:S,group,low}=ctx;
 if(!S)return;
 const mats=surfaces(ctx),put=(id,key,kind,a)=>fieldPut(T,group,S.meshes[key],mats[kind],a,'realm-'+id);
 put('fractured-foreground','boulder_lod','boulder',scan.moss);
 put('eroded-basins','cliff_lod','cliff',scan.beds);
 for(const near of [put('grass-rush','grass_3','meadow',scan.rush),put('grass-seeds','grass_4','meadow',scan.tuft)]){
  if(!near)continue;
  const far=new T.Group();far.name='realm-far-subpixel-meadow';far.visible=false;group.add(far);
  (group.userData.fieldLod??=[]).push([near,far]);
 }
 if(scan.bank.length){
  const far=put('terrace-cut-distant','cliff_lod','cliff',scan.bank);
  if(!low){
   const near=put('terrace-cut','cliff','cliff',scan.bank);
   far.visible=false;(group.userData.fieldLod??=[]).push([near,far]);
  }
 }
}
// Every shaft has a spreading base, a capital, tapered drum and impost block.
// The outer court is a roofless ruin, not an identical line of whole columns.
function colonnade(K,u,side,n,r,grand){
 const {T,B,road,snap,shadows,frame,cuboid,low}=K,w=grand?4.37:3.54,x=side*(grand?10.58:9.35),h=grand?9.87:5.39;
 let prev=null;
 for(let j=0;j<n;j++){
  const s=u+w*j,p=snap(s,x,-.48),F=frame(T,p,.13),ruin=!grand&&r()<.35,k=ruin?.21+.43*r():1,rad=grand?.67:.47;
  const at=(i,y,a)=>F(cos(i)*rad*a,y,sin(i)*rad*a);
  const m=low?9:14;
  const ring=(y,y2,a,b,c)=>{
   for(let i=0;i<m;i++){
    const A=i*2*PI/m,C=(i+1)*2*PI/m;
    B.quad(at(A,y,a),at(C,y,a),at(C,y2,b),at(A,y2,b),shade(c,.96+.053*r()));
   }
  };
  cuboid(B,F,0,.46,0,rad*3.79,.99,rad*3.79,buff);
  ring(.91,1.22,1.7,1.48,limestone);
  ring(1.22,1.39,1.41,1.14,buff);
  for(let a=0;a<4;a++){
   const l=max(.8,k*h-1.39);
   ring(1.39+l*a/4,1.39+l*(a+1)/4,1.12-.069*a,1.036-.069*a,shade(limestone,.82+r()*.13));
  }
  if(!ruin){
   ring(h-.05,h+.53,.94,1.66,limestone);
   cuboid(B,F,0,h+.64,0,rad*3.47,.31,rad*3.47,buff);
   const top=F(0,h+1.03,0);
   if(prev){
    B.beam(prev,top,rad*3.26,.58,buff);B.beam(addAt(T,prev,0,.41,0),F(0,h+1.44,0),rad*3.78,.28,limestone);
   }
   if(j%3===1){
    const A=F(-side*.5,h-.45,0),Q=F(-side*.5,h-.45,side*1.56);
    B.beam(A,Q,.086,.09,wood,1);
    const pt=(a,b)=>F(-side*(.56+.19*sin(3.31*a+b)+.36*b),h-.48-b*h*.43-.39*sin(a*PI)*b,side*(.08+a*1.36-b*.38));
    for(let l=0;l<6;l++)for(let j=0;j<4;j++)B.quad(pt(l/6,j/4),pt((l+1)/6,j/4),pt((l+1)/6,(j+1)/4),pt(l/6,(j+1)/4),j===3?buff:grand?teal:tile,2);
   }
   prev=top;
  }else{
   const y=1.39+max(.8,k*h-1.39);
   for(let j=0;j<m;j++)B.tri(F(0,y,0),at(j*2*PI/m,y,.85),at((j+1)*2*PI/m,y,.85),buff);
   prev=null;
  }
  shadows.push([s,x,1.68,1.73,.29]);
 }
}
function portico(K,u,side,n,r,high=false){
 const {T,B,frame,cuboid,snap,road,shadows}=K,w=high?5.3:4.42,x=side*(high?11.8:9.7),
  p=snap(u,x,-1.56),d=road(u+7).x-road(u-7).x,F=frame(T,p,Math.atan2(-14,d)),
  h=high?4.7:3.9,rise=w*.387,top=h+rise+w*.063;
 arcade(K,F,-n*w/2,0,0,n,w,h,rise,high?2.21:1.37,r);
 for(let i=0;i<=n;i++){
  const t=(i-n/2)*w;
  cuboid(B,F,t,-1,0,1.52,4.51,high?3.26:2.51,buff);
  if(i===0||i===n)cuboid(B,F,t,top+.94,0,1.41,2.13,high?3.11:2.4,buff);
  if(i%2===0)for(let j=0;j<8;j++){
   const height=.55+2.94*r(),q=F(t+(r()-.5)*1.37,top+.88,-side*(high?1.4:.911));
   B.beam(q,addAt(T,q,-side*.21,-height,.16),.11+r()*.16,.19,shade(lichen,.61+r()*.51),3);
  }
 }
 shadows.push([u,x,2.48,n*w*.57,.28]);
}
// Laid by chainage, alternating joints and battered coping. The low valley
// parapets track ground height around bends rather than cutting a chord.
function wall(K,u,len,side,x,r,high){
 const {T,B,snap,low,shadows}=K,ht=high?1.52:.99;
 const line=(t,y)=>snap(t,side*(x+.24*sin(t*.181)+y*.118),y);
 for(let j=0;j<3;j++){
  let p=u;
  while(p<u+len-.19){
   const q=min(u+len,p+(low?1.87:1.16)+r()*.74),c=shade(j===2?limestone:buff,.79+r()*.23);
   const y=j===2?ht-.12:(ht-.2)*(.5+j)/2-.08;
   B.beam(line(p,y),line(q-.017,y),j===2?.88:.74,j===2?.24:ht*.51,c);
   if(j===0&&r()>.5)shadows.push([p,side*x,1.06,2.15,.21]);
   p=q;
  }
 }
 for(let t=u+1;t<u+len;t+=5.56){
  const p=line(t,ht*.5);
  B.box(p,.914,ht+.66,.95,buff);B.box(line(t,ht+.35),1.04,.21,1.13,limestone);
 }
}
function market(K,u,side,r){
 const {T,B,snap,frame,cuboid,shadows}=K,p=snap(u,side*9.32,-.39),F=frame(T,p,side*.064);
 const roof=(a,b)=>F(side*(1.2-b*3.3),4.54-b*1.09-.29*sin(b*PI)+.048*sin(a*PI*13),-3.14+6.28*a);
 for(const i of [-1,1]){
  for(const x of [1.27,-2.08])B.beam(F(side*x,-1.33,i*3),F(side*x,4.14+x*.32,i*3),.169,.17,wood,1);
  B.beam(F(side*1.38,4.52,i*3),F(-side*2.21,3.43,i*3),.18,.19,wood,1);
 }
 for(let i=0;i<12;i++){
  const a=i/12,b=(i+1)/12,c=i%2?tile:limestone;
  for(let j=0;j<5;j++)B.quad(roof(a,j/5),roof(b,j/5),roof(b,(j+1)/5),roof(a,(j+1)/5),c,2);
  B.quad(roof(a,1),roof(b,1),addAt(T,roof(b,1),0,-.3,0),addAt(T,roof(a,1),0,-.3,0),c,2);
 }
 cuboid(B,F,-side*.66,.45,0,1.2,2.15,5.17,wood,1);
 for(let i=0;i<7;i++){
  cuboid(B,F,-side*.71,1.59,(i-3)*.72,1.14,.23,.676,shade(wood,1.21),1);
  for(let j=0;j<7;j++)B.box(F(-side*.75+(r()-.5)*.9,1.76+r()*.12,(i-3)*.72+(r()-.5)*.47),.16,.15,.17,i%2?tile:lichen,3);
 }
 shadows.push([u,side*9.32,3.65,4.1,.29]);
}
function escarpment(K,s,x,w,h,r,near){
 const {snap,scans,shadows}=K,side=Math.sign(x);
 if(!scans)return;
 const p=snap(s,x),yaw=-side*PI*.5+(r()-.5)*.45;
 p.y=min(p.y,snap(s,x-side*w*.2).y)-h*.36-.67;
 scans[near?'bank':'beds'].push([p,yaw,w/10.2,h/10.62,w/9.95,.87+r()*.128,0,side*.11]);
 if(near)shadows.push([s,x,w*.42,w*.61,.32]);
}
export function* deepRealm(ctx,K){
 const {T,B,snap,scan,shadows,houseOn,tree,low,road}=K;
 const {start:S,length:L,index,seed,atlasStock,widthAt}=ctx;
 const r=random(hash(seed^0x1af03c4)),zone=floor(S/13500),
  scans=K.scans=atlasStock?{bank:[],beds:[],moss:[],tuft:[],rush:[]}:null;
 const site=(s)=>s>=S&&s<S+L;
 if(site(55)){
  // Staggered town wall, occupied upper terrace, vendor and valley overlook.
  portico(K,105,-1,4,r,true);market(K,87,-1,r);
  for(const [s,x,w,h] of [[48,-12.4,15,11],[61,-14.7,17,13],[115,-18,14,12],[160,-17,17,16],[105,54,39,15],[142,65,43,19],[181,97,48,26],[221,132,39,31]])escarpment(K,s,x,w,h,r,abs(x)<19);
  for(const [s,x] of [[76,-19.7],[88,-26.3],[100,-23.2],[113,-17.9],[123,-32],[139,-22],[148,-31.7]])houseOn(T,B,snap,s,x,r,{w:5.6,d:7.6,h:4.81+2*r(),theme:r()>.51?1:0,yaw:-.25-.23*r(),detail:!low},shadows);
  for(const [s,x,h] of [[65,10.26,6.97],[76,12.11,7.21],[89,13.57,6.2],[82,-16.21,9],[103,-15.54,8.17],[156,-12.5,7.5]])tree(T,B,snap(s,x,-.29),r,h,'cypress',true);
  yield;
  aerie(K,'gate',124,r);yield;
 }
 if(site(54040)){
  const u=54040-S;
  // The detailed weigh-house occupies the bridge approach in otherworld-craft.
  for(let i=0;i<6;i++)escarpment(K,u-6+i*14,-17.6-2*r(),12+6*r(),6.5+3*r(),r,i%2===0);
  for(let i=0;i<5;i++)escarpment(K,u+36+i*13,55+i*2.2,24+r()*7,17+r()*22,r,false);
  yield;
 }
 if(site(54186)){aerie(K,'skybridge',54186-S,r);yield;}
 if(site(97691)){
  const u=97691-S;
  portico(K,u+51,-1,3,r);
  wall(K,u-39,26,1,6.65,r,false);
  for(let j=0;j<7;j++){
   const s=u+8+j*8.42,x=15.4+sin(j)*2.4;
   if(j===6)houseOn(T,B,snap,s,-15.5,r,{w:5.8,d:7.2,h:4.7,theme:1,yaw:-.31},shadows);
   if(j%2===1)tree(T,B,snap(s+1.9,-15.66,-.23),r,9.29+r()*3.2,'cypress',true);
  }
  for(let i=0;i<7;i++)escarpment(K,u+20+i*14,24+5*r(),18+8*r(),9+6*r(),r,i===1);
  yield;
 }
 if(site(97855)){aerie(K,'library',97855-S,r);yield;}
 if(site(107088)){colonnade(K,107088-S-4,1,7,r,true);yield;}
 const special=index===0||[54040,54186,97691,97855,107088,107278].some(site);
 if(L>=110&&!special){
  // Basins change from occupied orchard terraces to bridge ruins, steep
  // cuttings and an avenue of study courts. Choice uses an independent
  // district seed, so fine terrain settings cannot rearrange the world.
  const rhythm=(1+sin((S+L*.49)/617+zone))* .5,key=r(),side=sin(S*.0041+1.71*zone)>0?1:-1;
  const within=ctx.hero>.53;
  if(!within){
   const s=L*(.239+.53*r()),n=3+floor(3.9*r());
   if(zone===0||zone===3||zone===6){
    if(key<.49){
     for(let j=0;j<n;j++)houseOn(T,B,snap,s+(j-2)*12.15,side*(15.72+10.25*r()),r,{w:4.2+2*r(),d:5.2+1.8*r(),h:3.54+2*r(),theme:zone===3?1:0,yaw:side*(.14+.55*r()),detail:false},shadows);
     if(rhythm>.43)market(K,s-7,side,r);
    }else if(key<.84)wall(K,s-25,37+36*r(),-side,6.82,r,false);
   }else if(zone===1||zone===4){
    if(key<.42)portico(K,s,side,n,r,key<.18);
    else if(key<.72)colonnade(K,s-12,side,n,r,false);
   }else if(zone===2||zone===5){
    for(let j=0;j<5+rhythm*5;j++){
     const a=s+j*(4+r()*2.15),x=side*((j%4===2?15.22:10.45)+8.25*r());tree(T,B,snap(a,x,-.21),r,6+6*r(),j%4===2?'amber':'cypress',true);
    }
    if(key<.34)wall(K,s-28,52,-side,7.36,r,true);
   }else if(key<.61)colonnade(K,s-11,side,n+2,r,key<.29);
   if(rhythm>.67&&key>.47&&r()>.37){
    const k=r();aerie(K,k<.25?'keep':k<.48?'spire':k<.76?'falls':'drift',s,r,-side);
   }
  }
  yield;
  for(let i=0;i<5;i++){
   const u=L*(i+.25+.55*r())/5,sgn=r()>.71?-side:side;
   if(!within&&i%2===1)escarpment(K,u,sgn*(14.7+r()*5),10.1+7.8*r(),8.9+12*r()*rhythm,r,true);
   const q=sgn*(43+67*r()),w=21+25*r(),h=18+24*r()+rhythm*11;
   escarpment(K,u,q,w,h,r,false);
   if(r()>.4)escarpment(K,u+w*.52,q+sgn*6.51,w*.72,h*.74,r,false);
  }
 }
 if(scans){
  const count=Math.ceil((low?.21:.42)*L);
  for(let i=0;i<count;i++){
   const s=(i+r())*L/count,side=i%2?1:-1,x=side*(widthAt(s)+.66+3.29*r()**2);
   const ht=.94+r()*1.48;
   scans.rush.push([snap(s,x,-.028),r()*PI,2.35+r()*1.8,ht*1.82,2.57,.71+.29*r()]);
   for(let j=0;j<(low?1:3);j++){
    const u=s+r()*1.24,off=x+side*r()*.7;
    scans.tuft.push([snap(u,off,-.018),r()*PI,3.5,ht*(1.68+1.65*r()),3.64,.78+.22*r()]);
   }
   if(i%17===0){
    const w=.42+r()*.59,m=side*(widthAt(s)+1.74+w*1.62+r()*3.3);
    scans.moss.push([snap(s,m,-.31*w),r()*PI,w*1.22,w*.94,w*1.29,.84+.16*r()]);
    shadows.push([s,m,1.28*w,1.22*w,.24]);
   }
  }
  mount(ctx,scans);
 }
 yield;
}
