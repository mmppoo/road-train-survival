// Hanging valleys, a cut across the glacier and the works tramway. Coordinates
// are metres along the snow district, not repeated in each streaming section.
import {smooth,noise,random,hash} from '../world-route.js';
import {shade} from './upland.js';
const {max,min,abs,sin,cos}=Math;
const visits=[115,7929,17189,26803,35973,45833,55014,65578,75807,85265,95390,105847];
const ramp=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
function nearest(s){
 if(s<3300)return 115;
 return visits[min(11,max(1,Math.round((s-7929)/9800)+1))];
}
export function gorge(s){
 if(s<=24||s>=107324)return 0;
 const pin=nearest(s),d=s-pin;
 // Valley floors stand back from the instrument huts in the first village.
 const named=pin===115?ramp(s,24,93,379,680):ramp(d,-371,-112,391,825);
 const shelf=ramp(s,881,1430,106745,107324)*smooth(-.24,.56,noise(s,1520,1151627)+.41*noise(s,496,36615));
 return max(named,shelf*.88);
}
export function roadShape({s,nominal}){
 let {x,y,w}=nominal;
 const d=s-55014,t=s-85265;
 // Compensate for the uphill stock centreline. Both the old and the new
 // tangents meet exactly at the two outside limits of each vertical curve.
 if(d>-107&&d<1230){
  y-=26.8*ramp(d,-107,182,252,1230);
  x+=14.3*ramp(d,-39,94,111,317)-15.9*ramp(d,120,360,405,677);
 }
 if(t>-47&&t<684){
  x+=14.2*ramp(t,-47,88,91,322);
  y-=8.8*ramp(t,-47,183,217,684);
 }
 return {x,y,w};
}
export function valleyHeight(s,e,h){
 const strength=gorge(s);
 if(!strength||e>354)return h;
 const blend=strength*(1-smooth(172,354,e));
 const village=s<810,lip=village?22+6*sin(.024*s):1.94;
 const throat=max(0,e-lip),plunge=smooth(0,12,throat);
 const fall=15*plunge+32*smooth(7,44,throat)+28*smooth(37,92,throat);
 const crease=6*sin(.018*s+e*.064)+2.4*sin(.046*s-e*.166)+1.33*sin(.136*s+.228*e);
 let depth=-fall*(.96+.17*sin(.00723*s))+crease*plunge+smooth(94,217,e)*(98+24*cos(.011*s+e*.013));
 // Eroded shoulders are part of the ground itself; the two summits
 // are separated both in chainage and in depth. Use the ground's natural
 // slope-dependent snow line, not a repeating jagged stripe per stratum.
 if(e>17){
  const q=s-nearest(s);
  const massif=(distance,radius)=>max(0,1-Math.abs(distance/radius)**1.78)**2;
  const near=49+10*sin(s*.0178)+4.7*sin(s*.0391);
  const ledge=117+9*cos(s*.0164)+18*sin(s*.0078);
  const aspect=5.6*noise(s+e*.3,33,59443)+2.1*noise(s-e*.2,16.22,7833);
  const rib=(-19+aspect+14*massif(q-256,114)+7*sin(.022*s))-Math.abs(e-near)**1.66*.107;
  const shoulder=(-11+aspect+27*massif(q-318,151)+18*massif(q-67,101)+8*sin(.041*s))-Math.abs(e-ledge)**1.51*.148;
  const over=max(depth,rib,shoulder);
  depth+=(over-depth)*smooth(17,34,e)*(1-smooth(142,190,e));
 }
 return h+blend*smooth(0,4.5,throat)*(depth-h);
}
export function keepAtlasLegacy({start,length}){
 return !(gorge(start+length*.5)>.62&&start>=768);
}
const schist=[.31,.36,.43],serac=[.504,.677,.763],snowCap=[.958,.966,1];
// Icefalls grow from a buried toe towards the shelf at the fissure head.
// Two unequal ledges, free-hanging flutes, half-fractured snow crowns.
function* spill(ctx,a){
 const {start,length,road,ground,low}=ctx;
 const falls=[[108,-1,10,8.4,7.65],[17228,-1,29,16,8.12],[45883,-1,25,14,8.47],
  [75887,-1,17,13.1,6.61],[85286,-1,16,14.8,7.18],[85320,-1,14,11,7.36],
  [85358,-1,28,21.3,8.81],[95465,-1,36,17.1,10.2]];
 for(const [s,side,width,H,X] of falls){
  if(s<start||s>=start+length)continue;
  const roll=random(hash(s)),n=Math.ceil(width/(low?1.34:.78));
  for(let i=0;i<n;i++){
   const t=i/n,u=s+width*(t-.5)-start,base=road(u),env=sin(Math.PI*t)**.4;
   const r=(.27+.53*roll()),h=H*(.41+.44*env+.25*roll()),w=width/n*(.56+.47*roll());
   const x=X+roll()*.71+.65*sin(.81*i)+.64*(1-env),bot=ground(u,side*x).y-base.y-1.65;
   const a0=roll()*6,cut=roll()>.29,cap=roll()*.74;
   const toe=bot+(.21+.29*roll())*h;
   const shape=[[toe,.063,.46],[toe+(h*.53-toe)*.37,.66,.41],[toe+(h*.53-toe)*.79,.761,.31],[h*.55,.97,.23],
    [h*.61,1.35,-.15],[h*.87,.97,.76],[h,1.19,1.5],[h+.18+cap,.74,1.83]];
   let prev;
   for(let j=0;j<shape.length;j++){
    const [height,q,off]=shape[j],ring=[],K=low?5:7;
    for(let m=0;m<K;m++){
     const ang=a0+m*6.283185307/K;
     ring.push(a.vec(base.x+side*max(5.69,x+off+cos(ang)*q*r),base.y+height+sin(ang*2)*r*.21,base.z+sin(ang)*w*q));
    }
    if(prev)for(let m=0;m<K;m++){
     const p=(m+1)%K,k=j===7?2:1;
     a.quad(prev[m],prev[p],ring[p],ring[m],shade(k===2?snowCap:serac,.87+.26*roll()),k);
     if(k===2)a.tri(ring[m],ring[p],a.vec(base.x+side*(x+off),base.y+height+.27,base.z),snowCap,2);
    }
    prev=ring;
   }
   if(cut){
    const lip=base.clone();lip.x+=side*(x-.47*r);lip.y+=h*.61;
    for(let j=0;j<4;j++){
     const tip=lip.clone();tip.y-=h*(.04+.28*roll());tip.z+=w*(j*.43-.58);
     for(let m=0;m<5;m++){
      const at=k=>a.vec(lip.x+.135*cos(1.256637*k),lip.y+.08,tip.z+.162*sin(1.256637*k));
      a.tri(at(m),at(m+1),tip,[.578,.825,.921],1);
     }
    }
   }
   if(i%9===0)yield;
  }
 }
}
export function* glacialRelief(ctx,a){
 yield* spill(ctx,a);
}

const steel=[.216,.284,.34],silver=[.529,.621,.684],red=[.91,.257,.096],
 gold=[1.06,.651,.223],black=[.103,.128,.166],windowGlass=[.178,.301,.361];
function* tramway(ctx,a,here){
 const {start,road,ground}=ctx,u=here-start;
 const foot=road(u,10.6,11.3),far=road(u+143,136.8,18.6);
 const line=far.clone().sub(foot);line.y=0;line.normalize();
 // Transform a cross-section in the local azimuth of the rope.
 const at=(p,x,y,z=0)=>a.vec(p.x-z*line.x-x*line.z,p.y+y,p.z-z*line.z+x*line.x);
 const rope=(t,x)=>at(foot.clone().lerp(far,t),x,-23.4*t*(1-t));
 for(const [origin,top] of [[foot,true],[far,false]]){
  const F=(...v)=>at(origin,...v),h=top?11:26,H=top?5:9;
  // Converging, cross-braced tower on four pads. The downhill tower
  // occupies a rock spur that falls right to the floor of the cut.
  const b=top?1.72:3.4;
  for(const side of [-1,1])for(const front of [-1,1]){
   const pos=F(side*b,-h,front*b*.78);
   const x=pos.x-road(-pos.z).x,g=ground(-pos.z,x,-1.9);
   a.beam(g,pos,top?.82:1.42,top?.84:1.39,[.41,.432,.463]);
   a.beam(pos,F(side*.93,0,front*.76),.224,.209,steel,5);
   for(let j=0;j<H;j++){
    const w=i=>b+(.93-b)*i/H,y=i=>h*(i/H-1);
    const J=(i,k,l)=>F(k*w(i),y(i),l*w(i)*.78);
    a.beam(J(j,side,front),J(j+1,-side,front),.083,.095,silver,5);
    a.beam(J(j,side,front),J(j+1,side,-front),.095,.081,silver,5);
    if(front===1)a.beam(J(j,side,1),J(j,side,-1),.184,.161,j%3?steel:red,5);
    if(side===1)a.beam(J(j,1,front),J(j,-1,front),.143,.151,j%3?steel:red,5);
   }
  }
  if(!top){
   for(let j=0;j<4;j++){
    const r=6+j*3.4,Y=[-23,-35,-54,-89],K=12;
    const S=(J,i)=>F((6+J*3.4)*cos(i*6.283185/K),Y[J]+1.8*sin(i*2.4+J*.5),(6+J*3.4)*sin(i*6.283185/K));
    for(let k=0;k<K;k++){
     if(!j)a.tri(S(j,k),S(j,k+1),F(0,-22),snowCap,4);
     if(j)a.quad(S(j-1,k),S(j,k),S(j,k+1),S(j-1,k+1),schist,0);
    }
   }
  }
  for(const x of [-3.22,3.22]){
   a.beam(F(x*.29,-3.16),F(x,-.46),.19,.2,red,5);
   a.beam(F(x,-.23,1.36),F(x,-.23,-1.36),.37,.29,steel,5);
   for(const z of [-1.04,-.37,.37,1.04])a.beam(F(x-.3,-.13,z),F(x+.3,-.13,z),.37,.364,black,5);
  }
  for(const z of [-.74,.74]){
   a.beam(F(-3.61,-.48,z),F(3.61,-.48,z),.267,.45,red,5);
   a.beam(F(-3.61,-.22,z),F(3.61,-.22,z),.31,.083,snowCap,4);
  }
  if(top){
   for(const x of [-.24,.24])a.beam(F(x,-11.9,1.63),F(x,.66,1.31),.047,.062,silver,5);
   for(let j=0;j<=38;j++)a.beam(F(-.24,.32*j-11.83,1.63-.32*j/38),F(.24,.32*j-11.83,1.63-.32*j/38),.044,.041,silver,5);
   a.beam(F(.87,-.15),F(.87,1.12),.07,.083,steel,5);
   a.box(F(.87,1.18),.18,.27,.19,gold,6);
  }
  yield;
 }
 for(const side of [-1,1]){
  const x=side*3.22;
  for(let i=0;i<27;i++)a.beam(rope(i/27,x),rope((i+1)/27,x),.127,.128,black,5);
  // The downhill bucket is closed against the storm. Rounded shoulders are
  // modelled with an octagonal perimeter; there is real depth behind the sash.
  const t=side===1?.233:.732,hub=rope(t,x),F=(X,Y,Z=0)=>at(hub,X*1.35,Y*1.29,Z*1.35);
  a.beam(F(0,-.12,-1.11),F(0,-.12,1.11),.27,.29,black,5);
  for(const z of [-.71,.71])a.beam(F(.18,-.08,z),F(.18,-1.51,z*.4),.14,.16,steel,5);
  const outline=[[-1.18,1.95],[1.18,1.95],[1.52,1.56],[1.52,-1.56],[1.18,-1.95],[-1.18,-1.95],[-1.52,-1.56],[-1.52,1.56]];
  for(let j=0;j<8;j++){
   const A=outline[j],B=outline[(j+1)%8];
   const Q=(s,y,k=1)=>F((A[0]+(B[0]-A[0])*s)*k,y,(A[1]+(B[1]-A[1])*s)*k);
   const pane=(y,Y,k,K,c,m=5)=>a.quad(Q(0,y,k),Q(1,y,k),Q(1,Y,K),Q(0,Y,K),c,m);
   pane(-4.36,-4.08,.83,1,black);pane(-4.08,-3.31,1,1,red);
   pane(-3.31,-3.17,1.02,1.02,snowCap,4);pane(-3.17,-1.79,.969,.969,j===0?gold:windowGlass,j===0?6:5);
   pane(-1.84,-1.54,1,1.038,red);pane(-1.54,-1.39,1.038,.941,snowCap,4);
   for(const q of j%2?[0]:[0,.5])a.beam(Q(q,-3.22),Q(q,-1.79),.115,.112,black,5);
   a.tri(Q(0,-1.39,.941),Q(1,-1.39,.941),F(0,-1.34),snowCap,4);
   a.tri(Q(0,-4.36,.83),Q(1,-4.36,.83),F(0,-4.36),black,5);
  }
  yield;
 }
}
export function* alpineWorks(ctx,a){
 const {start,length,road,widthAt,ground,low}=ctx;
 if(55058>=start&&55058<start+length)yield* tramway(ctx,a,55058);
 // Open the shoulder in the high country: drainage kerb, flanged posts,
 // two non-rigid lifelines and individual amber reflectors.
 const n=Math.ceil(length/(low?6:4));
 for(let i=0;i<n;i++){
  const u=length*i/n,V=length*(i+1)/n;
  if(start+u<900||gorge(start+(u+V)*.5)<.35)continue;
  const Q=(s,h,d=0)=>ground(s,widthAt(s)+1.216+d,h);
  a.beam(Q(u,-.47),Q(u,1.13),.114,.108,steel,5);
  a.beam(Q(u,.852),Q(u,1.139),.146,.153,red,5);
  a.box(Q(u,1.146),.183,.102,.193,snowCap,4);
  a.box(Q(u,.966),.167,.082,.175,gold,6);
  a.beam(Q(u,-.13),Q(V,-.13),.36,.45,schist);
  for(const h of [.439,.823]){
   const mid=Q((u+V)*.5,h-.094);
   a.beam(Q(u,h),mid,.057,.063,silver,5);a.beam(mid,Q(V,h),.057,.063,silver,5);
  }
  if(i%14===0)yield;
 }
}
