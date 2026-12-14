// Sightline design along the drovers' ridge. Distances in real route metres.
// These are road-set controls rather than camera animation: the same alignment
// works if you stop or coast, and there are no targets following the rider.
import {smooth,random,hash} from '../world-route.js';
import {addAt,shade} from './upland.js';
import {fieldTrees,fieldPut} from './highland-field-geometry.js';
import {fieldStock} from './highland-field-material.js';
import {weighHouse} from './otherworld-craft.js';
const {abs,min,max,sin,cos,PI,exp,floor,ceil}=Math;
const tau=2*PI, hill=(t,w)=>exp(-((t/w)**2));
const honey=[.88,.73,.47],salt=[.81,.81,.68],green=[.37,.47,.19],umber=[.397,.244,.131],dusk=[.227,.303,.296];
// A controlled descent into cloud gaps; the last 600m remain untouched.
export function alignment({s,nominal:p}){
 const gate=smooth(400,1420,s)*(1-smooth(106540,107335,s));
 const a=s-54040,b=s-97691,k=1-max(hill(a,285),hill(b,290));
 const gentle=gate*k;
 const rise=(6.6*sin(.01017*s)+3.47*sin(.0197*s+.83)+1.74*sin(.027*s+.41));
 // Long radii, finite analytic derivatives throughout a slope and its reversals.
 const grade=4.8*sin(.01285*s+2.63)+2.8*sin(.02457*s+.22);
 const crown=t=>7.9*hill(t+46,83)-8.4*hill(t-102,90)+3.2*hill(t-245,102);
 const bend=t=>-10.4*hill(t-77,53)+10.9*hill(t-177,69);
 const opening=smooth(8,57,s)*(1-smooth(65,236,s));
 return {x:p.x+gentle*rise+bend(a)-.69*bend(b)+4.7*opening,
   y:p.y+.68*gentle*grade+crown(a)+.79*crown(b)-10.7*hill(s-163,88)*smooth(0,52,s),
   w:p.w-.68*gate-.51*opening};
}
export function palisadeLand(s,x,e,noise){
 const flank=x>0?1:-1,estate=1-smooth(200,490,abs(s-54078)),rotunda=1-smooth(205,410,abs(s-97772)),
   approach=1-smooth(226,588,s);
 const hillSide=smooth(-.25,.31,flank*(sin(s*.0029+.81)+.61*cos(s*.00171)));
 const open=max(estate*(flank===1?1:.05),rotunda*(flank<0?.24:1),approach*(flank>0?.93:0));
 const inherited=.55*hillSide*(1-max(estate,rotunda,approach));
 const gate=max(open,inherited),shelf=e+min(1,e*.062)*2*sin(s*.056+.8*flank);
 const canyon=smooth(4.2,17,shelf)*(1-smooth(103,311,e));
 const bench=4.8*smooth(3.6,10.4,shelf)+9.64*smooth(10.4,25.3,shelf)+14*smooth(27,37,shelf);
 const valley=(35+13*noise(s+x*.6,83,3456))*canyon;
 const ridge=75*smooth(160,328,e)*(1-smooth(388,689,e))*(.75+noise(s+x*.48,116,833)*.57+noise(s*.87-x*.52,57,112)*.26);
 return ridge-gate*(bench*(1-smooth(48,123,e))+valley);
}
function florets(T,B,p,r,R,c){
 const n=6,phase=r()*tau;
 for(let j=0;j<n;j++){
  const a=phase+j*tau/n,d=R*(.58+.41*r()),t=R*(.24+.75*r()),inner=addAt(T,p,.62*d*cos(a),t*.58,.62*d*sin(a));
  B.quad(p,addAt(T,inner,.39*R*sin(a),-.14*R,-.39*R*cos(a)),addAt(T,p,d*cos(a),t,d*sin(a)),addAt(T,inner,-.38*R*sin(a),0,.38*R*cos(a)),shade(c,.88+.29*r()),4);
 }
}
// Individual lances and four-tone blooms. Unlike the old narrow mat these
// spread from exposed cracks; tussocks gather behind stones and garden beds.
function verge(K,at,len,side,off,wide,r,rich){
 const {T,B,snap,low}=K,pal=[[.99,.64,.153],[.87,.308,.221],[.98,.885,.483],[.72,.555,.901],[.99,.842,.678]];
 const num=ceil(len*(rich?5.7:2.35)*(low?.58:1));
 for(let i=0;i<num;i++){
  const u=at+len*(i+.74*r())/num,t=.49+.27*sin((at+u)*.36+side)+.22*cos(u*.77+side),x=side*(off+r()*wide),p=snap(u,x,-.033),h=(rich?.56:.42)*(.53+t*.8)*(.65+r()*.8);
  let hue=pal[floor((.51+.48*cos(u*.28+side*1.54))*pal.length)];
  const az=tau*r(),c=[.325+r()*.24,.47+.21*r(),.139+.17*r()];
  for(let j=0;j<(low?5:9);j++){
   const a=az+2.4*j,co=cos(a),si=sin(a),w=.023+r()*.051,drift=h*(.28+.49*r()),v=h*(.4+r()*.6);
   const m=addAt(T,p,co*drift*.47,v*.63,si*drift*.47),tip=addAt(T,p,co*drift,v,si*drift);
   const q=addAt(T,p,si*w,-.013,-co*w),e=addAt(T,p,-si*w,-.012,co*w);
   const a0=addAt(T,m,si*w*.7,.025,-co*w*.7),a1=addAt(T,m,-si*w*.68,0,co*w*.68);
   B.quad(q,e,a1,a0,shade(c,.83),3);B.tri(a0,a1,tip,shade(c,1.25),3);
   if((j===1||j===4)&&r()<.19+.49*t)florets(T,B,tip,r,.056+r()*.096,hue);
  }
 }
}
// Virgin limestone base, weathered coursing with deeply recessed joints,
// overlapping coping, patches of creeping roses on the rider's side.
function ridgeWalk(K,start,len,side,X,r,h=.76){
 const {T,B,snap,low,shadows}=K;
 const F=(u,x,y)=>snap(u,side*(X+x+.081*sin(u*.27)),y);
 for(let j=0;j<4;j++){
  let a=start;
  while(a<start+len-.17){
   const cap=j===3,b=min(start+len,a+.69+1.02*r()),height=cap?.235:h*.39+.056,
    y=cap?h+.083:(j+.5)*h*.391-.18,wd=cap?.83:.665+.029*r();
   const p=F(a,0,y),q=F(b-.012,0,y),tone=cap?salt:[.672,.566,.428];
   B.beam(p,q,wd,height,shade(tone,.89+r()*.2),0);
   if(j===0&&r()<.4)shadows.push([a,side*X,1.12,1.89,.29]);
   if(cap&&r()<.35){
    const count=low?12:34;
    for(let i=0;i<count;i++){
     const k=r(),A=a+k*(b-a),d=sin(k*PI),fall=r()**2;
     const p=F(A,-.371-d*.11,h+.205-d*fall*.81);
     const angle=tau*r(),x=.09+.17*r(),C=shade(green,.69+.59*r());
     B.quad(p,addAt(T,p,x*cos(angle),.055,0),addAt(T,p,x*cos(angle)+x*.54,.22*x,x*sin(angle)),addAt(T,p,.092,-.062,.045),C,3);
     if(i%4===0)florets(T,B,addAt(T,p,-side*.048,.062,0),r,.088+r()*.06,i%3?[.994,.403,.28]:[.954,.867,.488]);
    }
   }
   a=b;
  }
 }
}
function orchard(K,pts,r){
 if(!K.conifers)return;
 for(const [u,x,h,diam] of pts){
  const p=K.snap(u,x,-.30);
  K.conifers.push([p,tau*r(),h*diam,h,h*diam,.77+.23*r(),(r()-.5)*.051,(r()-.5)*.08]);
  K.shadows.push([u,x,h*.17,h*.21,.21]);
  // Drooping side shoots contain solid leaflets so that distant alpha-tested
  // foliage does not reduce a living pine to a bare winter trunk.
  const rr=random(hash(floor((u+600)*3289.37))),N=K.low?23:46;
  const {T,B}=K;
  for(let j=0;j<N;j++){
   const t=.21+.75*j/N,a=2.399*j+.26*rr(),R=h*diam*(.294-.236*t)*(.7+.57*rr());
   const q=addAt(T,p,h*diam*.093*sin(t*7.2+2)*t*t,h*t,.029*h*diam*t*sin(t*10.63+2));
   const at=(l,dy,w)=>addAt(T,q,R*(cos(a)*l-sin(a)*w),h*dy,R*(sin(a)*l+cos(a)*w));
   const col=shade([.264+.15*t,.395+.136*t,.171+.057*t],.71+.45*rr());
   const m=at(.53,.033,0),tip=at(1.13,.012,0);
   for(const e of [-1,1]){
    B.tri(q,m,at(.36,-.022,.41*e),col,3);B.tri(m,at(.36,-.022,.41*e),tip,col,3);
    for(let k=0;k<5;k++){
     const L=k*.129+.2,w=.41-.032*k;
     B.tri(at(L,.024,0),at(L+.28,.018,.049*e),at(L+.42,-.037+.063*rr(),e*w),shade(col,.81+rr()*.42),3);
    }
   }
  }
 }
}
function grove(ctx,K,r){
 const {THREE:T,atlasStock:P,group,low}=ctx,p=K.conifers;
 if(!P||!p?.length)return;
 const [b,c]=fieldTrees(T,P,2,true);
 const put=(g,key,name,needle)=>fieldPut(T,group,g,fieldStock(T,P,key),p,'realm-'+name,needle);
 put(b,'bark','orchard-bark');put(c,'needle','orchard-fronds',true);
}
// A vaulted terrace with alternating bays, recessed thresholds, steps,
// a lantern gallery, pieced clay roof, wall niches and trailing flowers.
function terrace(K,u,side,n,r){
 const {T,B,snap,road,frame,cuboid,low,shadows}=K;
 const deck=road(u).y+.4, X=side*8.62, step=4.88,half=n*step*.5,
   turn=Math.atan2(-14,road(u+7).x-road(u-7).x);
 const F=frame(T,snap(u,X).setY(deck),turn);
 const chisel=[.756,.647,.49],acorn=[.525,.172,.114],reed=[.357,.521,.206];
 const slab=(x,y,z,w,h,d,c,k=0)=>cuboid(B,F,x,y,z,w,h,d,c,k);
 const brick=(x,y,z,w,h,d,c,k=0)=>slab(x,y,-side*z,w,h,d,c,k);
 for(let k=0;k<n;k++){
  const x=-half+step*(k+.5);
  const front=1.46,back=-1.94;
  brick(x,-2.19,0,step,4.4,3.35,chisel);
  brick(x,.076,.06,step,.18,3.7,salt);
  brick(x,3.08,back,step,6.32,.56,shade(chisel,.59));
  brick(x,1.49,back+.28,1.9,2.87,.35,[.165,.187,.169],1);
  for(let j=0;j<6;j++)brick(x+(j-2.5)*.312,1.43,back+.49,.292,2.59,.18,shade(umber,.71+r()*.32),1);
  for(const y of [.49,2.11])brick(x,y,back+.65,1.92,.12,.08,dusk,5);
  for(let j=0;j<3;j++)brick(x,-.19-j*.24,1.97+j*.29,step,.31,.45,shade(salt,.92),0);
  for(const end of k===n-1?[-1,1]:[-1]){
   const v=x+end*.5*step;
   brick(v,1.75,front,.86,3.51,.91,chisel);
   for(let j=0;j<7;j++)brick(v,.25+j*.46,front+.015,.89+.05*r(),.437,1.05,shade(salt,.85+r()*.18));
   brick(v,.26,front,1.33,.51,1.19,chisel);
   brick(v,3.47,front,1.26,.29,1.39,honey);
   brick(v,3.23,front,1,.24,1.2,salt);
   brick(v,5.2,front,1.05,3.47,.93,chisel);
  }
  const A=(t,d,q)=>F(x+(1.953+d)*cos(t),3.51+(1.73+d)*sin(t),-side*(front+q));
  const m=low?9:17;
  for(let j=0;j<m;j++){
   const a=PI*(j+.018)/m,b=PI*(j+.978)/m,d=j===floor(m*.5)?.705:.476,l=.508+.044*r();
   const tone=shade(salt,.80+.26*r());
   for(const f of [-1,1]){
    B.quad(A(a,0,f*l),A(a,d,f*l),A(b,d,f*l),A(b,0,f*l),tone);
    B.quad(A(a,d,f*.4),A(b,d,f*.4),F(x+(1.953+d)*cos(b),6.19,-side*(front+f*.4)),F(x+(1.953+d)*cos(a),6.19,-side*(front+f*.4)),chisel);
    B.quad(A(a,0,f*l),A(b,0,f*l),A(b,0,0),A(a,0,0),shade(chisel,.78));
   }
  }
  brick(x,6.12,front,step,.21,1.25,honey);
  brick(x,6.32,front,step,.19,1.33,salt);
  brick(x,6.32,0,step,.29,4.52,umber,1);
  for(let j=0;j<9;j++)brick(x+(j-4)*.527,6.04,2.046,.206,.205,.88,umber,1);
  for(const s of [-1,1]){
   const P=(a,t)=>F(x+a,7.91-1.44*t,-side*s*2.87*t);
   B.quad(P(-step*.5,0),P(step*.5,0),P(step*.5,1),P(-step*.5,1),acorn,2);
   for(let j=1;j<=(low?2:6);j++)B.beam(P(-step*.5,j/(low?2:6)),P(step*.5,j/(low?2:6)),.089,.097,shade(acorn,1+.46*r()),2);
   for(const a of [-1,1])B.tri(P(a*step*.5,0),P(a*step*.5,1),F(x+a*step*.5,6.47,0),chisel);
  }
  const x0=x-.09;
  B.beam(F(x0,5.1,-side*.9),F(x0,3.44,-side*.9),.04,.046,dusk,5);
  brick(x0,3.21,.9,.42,.57,.42,[1.,.689,.228],4);
  brick(x0,3.58,.9,.52,.13,.54,dusk,5);brick(x0,2.88,.9,.49,.09,.5,dusk,5);
  for(let j=0;j<(low?15:39);j++){
   const t=r(),z=r(),a=x-2.45+.76*t+.33*z,ht=6.46-z*(.26+1.71*sin(t*PI));const p=F(a,ht,-side*2.28);
   B.tri(p,addAt(T,p,-.26,.13,.09),addAt(T,p,.147,-.31,.17),shade(reed,.64+.53*r()),3);
   if(j%4===1)florets(T,B,p,r,.083+r()*.13,[.864,.26,.36]);
  }
 }
 shadows.push([u,X,2.81,half,.27]);
}
// Driftwood counters below three cloth awnings. Each bay has a separate
// surveyed sill; their decks drop with the road, not through one another.
function waymarket(K,u,side,r,variant){
 const {T,B,snap,frame,cuboid,road,low,shadows}=K;
 const x=side*(variant===0?7.05:7.82),w=variant===0?5.85:4.82,d=3.4;
 const p=snap(u,x),a=road(u+3).x-road(u-3).x;
 p.y=max(p.y,snap(u,side*5.64).y+.28);
 const plane=frame(T,p,Math.atan2(-6,a)),F=(x,y,z)=>plane(x,y,-side*z);
 const box=(x,y,z,w,h,d,c,k=0)=>cuboid(B,F,x,y,z,w,h,d,c,k);
 const dye=[[.693,.204,.096],[.175,.407,.408],[.921,.552,.175]][variant];
 const oak=[.55,.352,.195],gold=[.991,.791,.421],pale=[.96,.866,.657],shadow=[.198,.131,.089];
 box(0,-1.55,-.26,w,3.15,d+.25,[.575,.521,.418]);
 box(0,.009,-.236,w+.19,.164,d+.34,salt);
 for(let j=0;j<3;j++)box(0,-.12-.208*j,d*.5-.01+j*.21,w*.76,.26,.34,shade(salt,1-.092*j));
 for(const side of [-1,1]){
  const X=side*(w*.5-.105);
  for(const z of [-1.46,1.35]){
   box(X,1.66,z,.135,3.36,.141,umber,1);
   box(X,.242,z,.25,.42,.263,oak,1);
   B.beam(F(X,2.22,z),F(X-.55*side,2.86,z),.105,.112,umber,1);
  }
  B.beam(F(X,3.82,-1.46),F(X,2.85,1.55),.123,.152,oak,1);
  for(let j=0;j<5;j++)box(X, .37+.316*j,-.52,.131,.278,2.08,shade(oak,.74+.32*r()),1);
  box(X,2.48,1.35,.234,.33,.225,gold,4);
 }
 for(let j=0;j<13;j++)box((j-6)*w/13,1.69,-1.53,w/13-.012,3.56,.125,shade(oak,.63+.23*r()),1);
 for(const y of [.26,1.45,2.25,3.39])box(0,y,-1.398,w+.12,.11,.21,umber,1);
 for(let j=0;j<3;j++)box(0,.244+j*.26,.891,w-.64,.244,.153,shade(oak,.87+r()*.31),1);
 box(0,.996,.52,w-.44,.21,1.13,oak,1);
 const strips=variant===0?13:11;
 const roof=(s,t)=>F((w+.58)*(s-.5),3.91-1.04*t-.275*sin(t*PI)-.043*sin(s*strips*PI)**2,-2.19+t*4.08);
 for(let j=0;j<strips;j++){
  const a=j/strips,b=(j+1)/strips,c=j%2===0?dye:pale;
  for(let k=0;k<7;k++)B.quad(roof(a,k/7),roof(b,k/7),roof(b,(k+1)/7),roof(a,(k+1)/7),c,2);
  const edge=(i)=>addAt(T,roof(a+(b-a)*i,1),0,-.144-.186*sin(i*PI),0);
  for(let k=0;k<6;k++){
   const f=a+(b-a)*k/6,g=a+(b-a)*(k+1)/6;
   B.quad(roof(f,1),roof(g,1),edge((k+1)/6),edge(k/6),c,2);
  }
 }
 for(let i=0;i<5;i++){
  const W=(w-.76)/5,X=W*(i-2),crop=[[.903,.287,.117],[.65,.793,.263],[.891,.651,.178]][(i+variant)%3];
  box(X,1.175,.976,W*.969,.195,.108,shade(umber,1.21),1);
  for(const z of [-1,1])box(X+z*.47*W,1.13,.54,.082,.33,.92,oak,1);
  for(let k=0;k<(low?6:14);k++){
   const c=shade(crop,.73+.49*r()),q=F(X+(r()-.5)*W*.706,1.288+r()*.16,.52+(r()-.49)*.67),tr=addAt(T,q,0,.163,0);
   for(let j=0;j<6;j++)B.tri(addAt(T,q,.137*sin(j*PI/3),0,.137*cos(j*PI/3)),tr,addAt(T,q,.137*sin((j+1)*PI/3),0,.137*cos((j+1)*PI/3)),c,4);
  }
 }
 shadows.push([u,x,2.7,w*.79,.32]);
}
// Receding processional steps and bronze reading lamps before the library.
function readingWalk(K,u,side,r,num){
 const {T,B,snap,frame,cuboid,road,low,shadows}=K;
 for(let bay=0;bay<num;bay++){
  const s=u+bay*5.41,X=side*7.45,p=snap(s,X),d=road(s+3).x-road(s-3).x;
  p.y=max(p.y,snap(s,side*5.52).y+.43);
  const plane=frame(T,p,Math.atan2(-6,d)),F=(x,y,z)=>plane(x,y,-side*z);
  const box=(x,y,z,w,h,d,c,k=0)=>cuboid(B,F,x,y,z,w,h,d,c,k);
  const gray=[.644,.687,.639],coffee=[.396,.292,.171],brass=[.849,.648,.257],blue=[.157,.379,.369];
  box(0,-1.88,-1.45,5.47,4.15,4.83,gray);
  for(let j=0;j<4;j++)box(0,.146-.175*j,1+.283*j,5.51,.26,.457,shade(salt,.86+.14*r()));
  const high=1.03+.638*cos(bay*1.1);
  for(let j=0;j<4;j++)for(let b=0;b<5;b++)box((b-2)*1.08,.22+(j+.5)*high/4,.417,1.06,.247*high,.92,shade(gray,.78+r()*.29));
  box(0,high+.291,.42,5.49,.222,1.14,salt);
  const x=-2.3;
  for(const [y,w,h,c] of [[.751,1.28,1.55,gray],[1.48,1.44,.192,salt],[1.65,1.26,.146,honey],[1.95,1.12,.52,gray],[2.19,1.35,.194,salt]])box(x,y,.37,w,h,w,c);
  if(bay%2===0){
   box(x,3.883,.37,.168,3.52,.168,coffee,5);
   box(x,5.326,.42,.546,.217,.56,brass,5);
   box(x,5.734,.412,.419,.68,.408,[.999,.723,.252],4);
   for(const a of [-1,1])for(const b of [-1,1])box(x+.215*a,5.721,.42+.214*b,.05,.69,.063,coffee,5);
   box(x,6.107,.414,.692,.118,.684,brass,5);
   box(x+.781,5.066,.422,1.883,.092,.157,brass,5);
   const silk=(a,b)=>F(x+.19+1.45*a+.23*b*b,5.017-2.478*b-.25*sin(a*PI)*b*b,.42+.156*sin(8.33*a+b*4)+.48*b*b);
   for(let i=0;i<13;i++)for(let j=0;j<9;j++){
    const tone=i===0||i===12||j===8||abs(i-6)+abs(j-4)===2?brass:blue;
    B.quad(silk(i/13,j/9),silk((i+1)/13,j/9),silk((i+1)/13,(j+1)/9),silk(i/13,(j+1)/9),tone,2);
   }
  }
  shadows.push([s,X,2.39,3.56,.27]);
 }
}
export function* orchards(ctx,K){
 const {start:S,length:L,seed,widthAt,low}=ctx;
 const r=random(hash(seed^0x353ad772)),site=s=>s>=S&&s<S+L;
 K.conifers=[];
 for(const [s,sign] of [[55,-1],[54040,-1],[97691,-1],[107088,1]]){
  if(!site(s))continue;
  const u=s-S,h=widthAt(u);
  if(s!==107088){
   ridgeWalk(K,u-7,51,-sign,h+2.35,r,s===55?.58:.70);
   if(s===55)terrace(K,u+14.8,sign,5,r);
   if(s===54040){
    for(const [x,c] of [[6.91,0],[14.22,1],[25.85,2]])waymarket(K,u+x,sign,r,c);
    weighHouse(K,u+39.5,r);
   }
   if(s===97691)readingWalk(K,u+3.8,sign,r,7);
   orchard(K,[[-1,15.5,11,.9],[10,13.2,9,.84],[21,12.45,10,.75],[32,13.6,11.86,.83],[46,10.4,8,.75],[55,11.62,9.4,.89],[71,17.6,12,.91],[78,18.1,11.3,.84],[96,14,10,.91],[112,19.1,11.2,.79],[134,30.4,14,.84]].map(([a,b,c,d])=>[u+a,sign*b,c,d]),r);
  }
  for(const side of [-1,1]){
   verge(K,u-6,43,side,h+.93,1.08,r,true);
   verge(K,u+37,35,side,h+1.42,1.29,r,false);
  }
  yield;
 }
 // The nine other approaches keep their original major landmarks. Plant
 // and build only on the terrace side, leave an open view over the hollow.
 const approaches=[[8384,1,'mill'],[16714,1,'bell'],[27489,1,'steps'],[35812,1,'trees'],
   [46037,-1,'fair'],[63235,-1,'bell'],[71291,1,'steps'],[80539,-1,'trees'],[89106,-1,'fair']];
 for(const [s,side,kind] of approaches){
  if(!site(s))continue;
  const a=s-S,w=widthAt(a);
  if(kind==='fair'||kind==='mill'){
   waymarket(K,a+9.68,side,r,s===46037?0:1);
   if(kind==='fair')waymarket(K,a+19.62,side,r,s===46037?2:0);
  }else if(kind==='bell')terrace(K,a+15.6,side,s===63235?4:3,r);
  else if(kind==='steps')readingWalk(K,a+5.43,side,r,s===27489?4:6);
  const m=kind==='trees'?11:5;
  orchard(K,Array.from({length:m},(_,j)=>[a+j*5.49+1.77*r(),side*(11.4+4.8*r()),6.6+5.73*r(),.75+.34*r()]),r);
  if(kind!=='trees')ridgeWalk(K,a-2.6,27.6+r()*16,-side,w+2.53,r,.44+r()*.39);
  verge(K,a-3.9,42,-side,w+1.04,1.25,r,true);
  verge(K,a-3.9,38,side,w+1.09,1.57,r,true);
  yield;
 }
 // Pockets of flowers follow hedgerows, walls and individual stone patches
 // along every less developed part of the route. Do not add another city.
 if(L>98&&!ctx.hero){
  const side=sin(S*.0029+.81)+.61*cos(S*.00171)>0?1:-1;
  const a=24+(L-79)*r(),w=widthAt(a),length=18.1+20.2*r();
  verge(K,a,length,side,w+.93,2.09,r,false);
  if(r()<.38)ridgeWalk(K,a+.52,length*.93,side,w+3.22,r,.45+.33*r());
  else verge(K,L-a-17,length*.49,-side,widthAt(L-a)+1.11,1.43,r,false);
  yield;
 }
 grove(ctx,K,r);yield;
}
