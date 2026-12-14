// The open pits have independent survey datums. A single contact line
// connects a cut-off haul road, stepped seams and the undisturbed ridge.
// Survey metres, not chunk indices, own the bench positions and geology.
import {mix,smooth,noise} from '../world-route.js';
import {spatialFormation} from '../spatial-formation.js';
import {terrainContact} from './terrain-contact.js';

const pits=[
 // centre, low side, vertical scale, lateral scale, exposed beds, stage
 [3870,-1,.76,1.12,5,0],[13660,1,.88,.79,7,1],[28860,-1,.62,1.19,4,2],
 [37210,1,1.15,.98,7,0],[54520,1,.73,1.24,6,2],[61715,1,1,1,8,3],
 [67620,-1,.96,.82,6,1],[81100,-1,1.03,1.31,8,0],[100913,1,.79,1,5,1],
 [104620,-1,.67,.9,5,2]
];
const pocket=s=>pits.find(p=>s>p[0]-467&&s<p[0]+724);
const easing=v=>smooth(-467,-237,v)*(1-smooth(428,724,v));
export function keepSurvey(s,d){
 const p=pocket(s);
 return !!(p&&(d===p[1]||Math.abs(s-p[0]-27)<331));
}
export function mineGrade({s,nominal}){
 const p=pocket(s);
 if(p){
  const [c,d,f]=p,v=s-c;
  const hump=smooth(-400,-15,v)-smooth(-15,287,v);
  const sweep=smooth(-218,15,v)-smooth(15,221,v);
  return {x:nominal.x+d*(c===61715?31:17)*sweep,
    y:nominal.y+f*((c===61715?16:11)*hump-4*(smooth(34,285,v)-smooth(315,676,v))),w:nominal.w};
 }
 return nominal;
}
export function pitField(zone,s,x,edge,base){
 const p=pocket(s);if(!p)return base;
 const [c,d,f,r]=p,v=s-c;
 const burn=easing(v),t=spatialFormation(zone,s,x,edge);
 if(x*d<0)return mix(base,-.57*smooth(1,10,edge)-t,burn*(1-smooth(20,53,edge)));
 const rise=smooth(134*r,249*r,edge);
 const floor=-f*(13*smooth(2.9,8.3,edge)+28*smooth(7,38,edge)+28*smooth(30,66,edge));
 return mix(base,floor-t,burn*(1-rise));
}
const iron=0x453a34,rust=0x88482d,grey=0x786d5d,amber=0xd09446,
 paint=0x496568,lip=0xbaa889,black=0x2e2a26,signs=[-1,1];
const tint=(c,k)=>[0,8,16].reduce((v,i)=>v|(Math.min(255,Math.floor((c>>i&255)*k))<<i),0);
export function* makeSurvey(ctx,K){
 const {road,start,length,low,widthAt,group,ground}=ctx,{box,beam,quad,arr,shadeGrid,add}=K;
 const {snap}=terrainContact(group,ground);
 const to=start+length,owns=s=>s>=start&&s<to;
 const R=(s,x,y=0)=>arr(road(s-start,x,y)),G=(s,x,h=0)=>arr(snap(s-start,x,h));
 const yaw=s=>Math.atan2(R(s-1,0)[0]-R(s+1,0)[0],2);
 function* quarry(p,a,b){
  const [c,d,f,r,N,kind]=p;
  const key=c%271,ore=kind===1?0xa3633f:0x625445;
  // A track leads diagonally up the wall. The saw cut advances in
  // faulted steps behind it. Each course has toe spoil, a lean undercut,
  // pale broken lip and room to haul on its tread.
  const palette=kind===1?[0xe4b586,0x9f704c,0xecc497,0xb1704c]:
    kind===2?[0xbfc2b8,0xb3a794,0xcfc7aa,0x897d70]:[0xf3d5a8,0xb09678,0xd1b896,0xe0bf95];
  const step=low?6:3;
  for(const side of [d,-d]){
   const lowbank=side===d;
   let prev=null,s0=0;
   for(let s=a,i=0;;i++,s=Math.min(b,s+step)){
    const v=s-c,vis=easing(v),row=[],y=R(s,0)[1];
    const coarse=noise(s,39,key),fault=noise(s,12,key+14),hack=noise(s,4,key+43);
    const mouth=smooth(44,121,v)*(1-smooth(169,286,v));
    const toe=lowbank?r*(88+18*coarse+5*fault+57*mouth-31*smooth(189,341,v)):
       17+3.2*coarse+1.71*fault+5.4*(1-smooth(47,95,Math.abs(v)));
    const Y=(x,h,clr,light=.9,material=11)=>{
     const P=R(s,side*x),groundY=vis<1?G(s,side*x,-2.15)[1]:0;
     P[1]=mix(groundY,y+h,vis);
     row.push({P,clr,light,material});
    };
    const bed=(j,k)=>palette[(j+k+key)%4];
    if(lowbank){
     Y(6.15,-1,ore);
     Y(7.07,.02,0xb4a383,1);
     Y(7.52,-1.9,0x948063,.64);
     for(let j=0;j<3;j++){
      const x=8+j*11*r+.45*fault*(j+1)+(kind===3&&j>0?21:0),z=-f*[7.1,20,33][j];
      Y(x+1.8,z+.43*hack,bed(j,2),.54);
      Y(x+4.1,z+.56*fault,ore,.85);
      Y(x+9.4*r+(kind===3&&j===0?19.4:0),z+.37*fault,bed(j,1),1.04);
     }
     Y(toe-6,-36*f,0x72614d,.66);
    }else Y(toe-5,-3.1,ore,.72);
    const T=lowbank?N:3+(kind%2);
    let h=lowbank?-36*f:-.5;
    const shelf=smooth(29,83,v)*(1-smooth(132,241,v));
    for(let j=0;j<T;j++){
     const dip=1.72*noise(s,54,key+j*641)+.75*noise(s,12,key+j*101);
     const broken=noise(s,5,key+213*j);
     const advance=(lowbank?13.7*r:7.8)+1.4*Math.sin(j*3.37);
     const scarp=noise(s,33,key+j*97);
     const x=toe+j*(lowbank?13.7*r:7.8)+dip+broken*1.17+
           (lowbank?5.4*scarp+4.7*Math.sin(j*2.41):1.4*scarp);
     const slice=lowbank?(1-shelf*(j<2?.08:j<4?.58:.96))*(1-.7*mouth*smooth(1,5,j)):
          1-.88*smooth(57,103,v)*(1-smooth(185,287,v));
     const lift=f*(lowbank?15.1+3.36*coarse+4.77*Math.sin(j*4.29)+3.7*scarp:
        9.17+3.77*coarse+1.72*fault+2.91*scarp)*slice;
     const rake=(lowbank?2.4:1.36)*broken;
     const y0=h+.4*dip,top=h+lift+dip;
     Y(x,y0,bed(j,0),.60);
     Y(x+2.5+.5*rake,y0+.24*lift,bed(j,2),.83);
     if(!low)Y(x+2.2+rake,y0+.40*lift,j%3===0?ore:bed(j,2),.72);
     Y(x+2.37+rake,top-.63,bed(j,1),.94);
     Y(x+2.25+.86*rake,top+.89*hack,bed(j,0),1.11);
     Y(x+3.42+.77*rake,top+.21,bed(j,2),1.04);
     if(lowbank&&j===2){
      Y(x+advance-1.47,top+.58,0xc0a57b,.88);
      Y(x+advance-.8,top+.76,0x988360,.95);
     }
     h+=lift;
    }
    const back=toe+T*(lowbank?13.7*r:7.8)+5;
    Y(back,h+2.5*fault+3*hack,bed(2,0),.93);
    Y(back+13,h*.42,bed(2,1),.74);
    row.push({P:G(s,side*(back+31),-3.8),clr:bed(1,0),light:.7,material:11});
    if(prev)for(let j=1;j<row.length;j++){
     const A=prev[j-1],B=row[j-1],C=row[j],D=prev[j];
     quad(A.P,B.P,C.P,D.P,tint(C.clr,1+.08*hack+.074*fault),C.material,s-s0,Math.abs(B.P[1]-C.P[1]),[A.light,B.light,C.light,D.light],31);
    }
    prev=row;s0=s;
    if(i%13===0)yield;
    if(s>=b)break;
   }
  }
  // Low, broken concrete blocks leave views down into the cut. The shoulder
  // remains clear and the wheel stops are set back from the road edge.
  for(let s=Math.ceil(Math.max(a,c-218)/4)*4;s<Math.min(b,c+442);s+=4){
   const x=d*6.19,m=G(s,x,-.55),k=yaw(s);
   box(m,.54,.94,3.78,0x847562,3,k);
   box(add(m,[0,.94,0]),.62,.123,3.81,0xb5a183,3,k);
   if(s%12===0){
    box(add(m,[0,1.07,0]),.112,.43,.114,iron,4,k);
    box(add(m,[0,1.29,0]),.197,.166,.141,0xfacc75,8,k);
   }
   if(s%64===0)yield;
  }
 }
 function* trestle(A,B,height=3.25,w=1.83,far=false){
  const D=B[2]-A[2],X=B[0]-A[0],run=Math.hypot(X,D);
  const n=Math.ceil(run/(far?6.98:4.48)),yaw=Math.atan2(-D,X);
  const J=(t,x,h)=>[mix(A[0],B[0],t)+x*D/run,mix(A[1],B[1],t)+h,mix(A[2],B[2],t)-x*X/run];
  for(const d of signs){
   const o=d*w;
   for(const h of [0,height]){
    beam(J(0,o,h),J(1,o,h),.227,iron,4);
    beam(J(0,o,h+.17),J(1,o,h+.17),.097,rust,4);
   }
   quad(J(0,o,.1),J(1,o,.1),J(1,o,.48),J(0,o,.48),grey,7,run,.4);
   quad(J(0,0,height+.67),J(1,0,height+.67),J(1,o*1.2,height+.23),J(0,o*1.2,height+.23),paint,7,run,w);
   beam(J(0,o*1.2,height+.23),J(1,o*1.2,height+.23),.111,lip,4);
   for(let i=0;i<n;i++){
    let t=i/n,u=(i+1)/n;
    beam(J(t,o,0),J(t,o,height),.154,rust,4);
    beam(J(t,o,i%2?height:0),J(u,o,i%2?0:height),.176,rust,4);
    if(!far||i%4===0)for(const h of [0,height]){
     box(J(t,o,h-.323),.741,.643,.44,grey,4,yaw);
     if(!far&&!low)for(const k of [-.17,.17])
      box(J(t,o+d*.247,h+k-.045),.131,.117,.109,lip,4,yaw);
    }
    if(d>0)beam(J(t,-w,0),J(t,w,0),.221,black,4);
    if(i%9===0)yield;
   }
   for(const h of [.95,1.41])beam(J(0,o*.87,h),J(1,o*.87,h),.051,amber,4);
  }
  quad(J(0,-w*.93,.29),J(1,-w*.93,.29),J(1,w*.93,.29),J(0,w*.93,.29),black,6,run,2*w);
 }
 function* pier(P,w,hue=rust,near=false){
  const [x,y,z]=P;
  const Q=(i,j,h)=>[x+i*w,y+h,z+j*w];
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let k=0;k<4;k++){
   const [i,j]=corners[k],[a,b]=corners[(k+1)%4];
   const U=Q(i,j,0),s=start-U[2],g=G(s,U[0]-R(s,0)[0])[1];
   const foot=Math.min(y-1.66,g+.79),Z=foot-y,levels=Math.ceil(-Z/5.6);
   box(Q(i,j,Z-6),1.67,6,1.67,0x827867,3);
   box(Q(i,j,Z-.08),1.81,.22,1.81,lip,3);
   box(Q(i,j,Z+.13),1.15,.37,1.15,iron,4);
   beam(Q(i,j,Z),U,.409,hue,4);
   for(let m=0;m<levels;m++){
    const v=Z*m/levels,H=Z*(m+1)/levels;
    beam(Q(i,j,v),Q(a,b,v),.207,iron,4);
    beam(Q(i,j,m%2?v:H),Q(a,b,m%2?H:v),.174,grey,4);
    if(near)beam(Q(i,j,m%2?H:v),Q(a,b,m%2?v:H),.129,grey,4);
    box(Q(i,j,v-.52),.85,.73,.83,iron,4);
    if(near&&!low)for(const dh of [-.33,.04])for(const l of [-.24,.24])
     box(Q(i+l/w,j+j*.45/w,v+dh),.118,.114,.123,lip,4);
   }
   yield;
  }
  box(Q(0,0,-.43),2*w+2.16,.58,2*w+2.16,iron,4);
  box(Q(0,0,.14),2*w+2.24,.17,2*w+2.24,grey,4);
  box(Q(0,0,.31),2*w+.34,4.38,2*w+.34,hue,7);
  box(Q(0,0,3.16),2*w+.51,1.16,2*w+.51,0x465e66,10);
  box(Q(0,0,4.68),2*w+1.65,.38,2*w+1.65,iron,4);
  for(const i of signs){
   for(let k=-3;k<=3;k++)box(Q(k/3,i*(1+.32/w),.31),.147,4.39,.158,hue,4);
   for(const h of [.93,1.52])beam(Q(-1-.83/w,i*(1+.83/w),h),Q(1+.83/w,i*(1+.83/w),h),.052,amber,4);
   for(let k=-2;k<=2;k++)box(Q(k*.5,i*(1+.83/w),.29),.077,1.27,.088,amber,4);
  }
 }
 // Runs of ceramic-insulated process pipe with elbow rings, saddle feet,
 // collar bolts and leakage stains. Use actual pipe radii rather than
 // diamond-section girders for the approach a player can get close to.
 function barrel(a,b,r,c,n=low?7:11){
  const v=b.map((q,i)=>q-a[i]),l=Math.hypot(...v),m=Math.hypot(v[0],v[2]);
  const U=m<.0001?[1,0,0]:[-v[2]/m,0,v[0]/m];
  const V=m<.0001?[0,0,1]:[-v[0]*v[1]/l/m,m/l,-v[2]*v[1]/l/m];
  const P=(a,i)=>add(add(a,U,r*Math.cos(i*6.2831853/n)),V,r*Math.sin(i*6.2831853/n));
  for(let i=0;i<n;i++)quad(P(a,i),P(b,i),P(b,i+1),P(a,i+1),c,4,l,6.28*r/n);
 }
 function* mains(a,b,x,Y){
  for(let s=a;s<b;s+=6){
   const t=Math.min(s+6,b),Q=(s,x1,y)=>R(s,x+x1,Y+y),k=yaw(s);
   for(let j=0;j<2;j++){
    const r=j?.109:.253,h=j?.553:0;
    barrel(Q(s,0,h),Q(t,0,h),r,j?0x99704d:paint);
    barrel(Q(s-.089,0,h),Q(s+.089,0,h),r+.095,iron);
    barrel(Q(s-.047,0,h),Q(s+.047,0,h),r+.109,rust);
   }
   const g=G(s,x,-1.8);
   box(g,.57,Math.max(.13,Q(s,0,0)[1]-g[1]-.36),.58,0x817669,3,k);
   box(Q(s,0,-.37),.80,.24,.57,iron,4,k);
   for(const d of signs){
    box(Q(s,d*.359,-.16),.092,.41,.241,grey,4,k);
    if(!low)box(Q(s,d*.36,-.06),.128,.134,.296,lip,4,k);
   }
   if((s-a)%24===0)yield;
  }
 }
 function* oreLine(c){
  const P=(s,x=0,y=0)=>R(c+s,32+2.19*Math.sin(.021*s)+x,-6.38+y);
  for(let i=-21;i<297;i+=3){
   const a=P(i,-2.21),b=P(i,2.21),u=P(i+3,-2.21),v=P(i+3,2.21);
   quad(a,b,v,u,0x7a6555,13,4.42,3);
   for(const j of signs){
    beam(P(i,j*.82,.19),P(i+3,j*.82,.19),.085,iron,4);
    quad(P(i,j*2.21),P(i+3,j*2.21),P(i+3,j*2.8,-1.8),P(i,j*2.8,-1.8),0x987e66,11,3,1.8);
   }
   for(const off of [0,1.5])box(P(i+off,0,-.01),2.74,.159,.32,0x604e3e,6,yaw(c+i));
   if(i%24===0)yield;
  }
  for(let s=49;s<195;s+=16.51){
   const Q=(i,x,h)=>P(s+i,x,h);
   box(Q(0,0,.421),3.46,.45,13.91,iron,4,yaw(c+s));
   for(const i of signs){
    quad(Q(-6.86,i*1.3,.86),Q(6.86,i*1.3,.86),Q(6.86,i*1.86,3.91),Q(-6.86,i*1.86,3.91),s<115?0x985337:paint,7,13.72,3.05);
    quad(Q(i*6.86,-1.31,.86),Q(i*6.86,1.31,.86),Q(i*6.86,1.86,3.91),Q(i*6.86,-1.86,3.91),grey,7,3.52,3.05);
    for(let n=-6.81;n<6.91;n+=2.27)beam(Q(n,i*1.33,.75),Q(n,i*1.89,3.98),.087,iron,4);
    beam(Q(-6.86,i*1.86,3.91),Q(6.86,i*1.86,3.91),.13,lip,4);
   }
   quad(Q(-6.86,-1.85,3.53),Q(6.86,-1.85,3.53),Q(6.86,1.85,3.53),Q(-6.86,1.85,3.53),black,12,13,3);
   yield;
  }
 }
 function* sorting(s,d,late,n){
  const x=d*(late?12.1:10.04),L=late?6.41:5.61,w=late?4.04:3.84;
  const h=late?8.93:5.94;
  const P=(i,j,y)=>R(s+i,x+d*j,y),steel=late?0x54645f:0x795041;
  const post=(i,j,H)=>{
   const B=G(s+i,x+d*j,-1.43),A=P(i,j,H);
   box(B,.41,Math.max(.15,A[1]-B[1]),.47,steel,4,yaw(s+i));
   box(B,.93,1.97,1.11,0x8b7c69,3,yaw(s+i));
   box(P(i,j,.46),.66,.24,.82,iron,4,yaw(s+i));
   box(P(i,j,H-.61),.74,.47,.71,grey,4,yaw(s+i));
   if(!low)for(const k of signs)box(P(i-.26,j+k*.123,H-.5),.074,.093,.229,lip,4);
  };
  const brace=(a,b,t,col=iron)=>beam(P(...a),P(...b),t,col,4);
  const panel=(a,b,c,e,col,k=7,width=L,height=w)=>quad(P(...a),P(...b),P(...c),P(...e),col,k,width,height);
  for(let i=0;i<=n;i++){
   const a=L*i,b=L*(i+1);
   for(const j of signs){
    const X=w*j;
    post(a,X,h);
    brace([a,X,h-2.12],[a,X*.36,h-.11],.152,steel);
    brace([a,0,h+2.4],[a,X*1.19,h+1.19],.146,iron);
    brace([a,X,h],[a,X,h+1.38],.141,steel);
    if(i===n)continue;
    brace([a,X,h],[b,X,h],.239,iron);
    for(const t of [.72,1.22])brace([a,X*1.14,h+t],[b,X*1.14,h+t],.058,amber);
    for(let m=0;m<3;m++)brace([a+m*L/3,X*1.14,h-.09],[a+m*L/3,X*1.14,h+1.22],.058,amber);
    panel([a,0,h+2.43],[b,0,h+2.43],[b,X*1.26,h+1.21],[a,X*1.26,h+1.21],late?0x798e8a:0x714032);
    brace([a,X*1.26,h+1.21],[b,X*1.26,h+1.21],.126,iron);
    if(late||j>0){
     brace([a,X,h-2.01],[b,X,.64],.137,iron);
     brace([a,X,.64],[b,X,h-2.01],.137,steel);
    }
    if(late){
     panel([a,X*.82,3.72],[b,X*.82,3.72],[b,X*.82,h],[a,X*.82,h],i===1?0x994933:0x796353,7,L,h-3.72);
     panel([a,X*.83,h-1.86],[b,X*.83,h-1.86],[b,X*.83,h-.41],[a,X*.83,h-.41],0x415460,10,L,1.45);
     for(let q=1;q<5;q++)brace([a+q*L/5,X*.84,h-1.86],[a+q*L/5,X*.84,h-.4],.075,grey);
    }
   }
   brace([a,-w*1.19,h],[a,w*1.19,h],.268,iron);
   if(i<n){
    panel([a,-w*1.15,h],[b,-w*1.15,h],[b,w*1.15,h],[a,w*1.15,h],0x4a4239,4,L,2.3*w);
    for(const j of signs){
     const o=(a+b)*.5;
     box(P(o,j*2.37,h-.34),.64,.271,.79,iron,4);
     box(P(o,j*2.37,h-.45),.52,.129,.59,0xfabd67,8);
    }
    if(late)for(const j of signs){
     panel([a+.61,j*3.24,3.72],[b-.61,j*3.24,3.72],[b-2,j*.58,1.62],[a+2,j*.58,1.62],0x705343,4,L,3.57);
     panel([a+(j<0?.61:L-.61),-3.24,3.72],[a+(j<0?.61:L-.61),3.24,3.72],[a+(j<0?2:L-2),.58,1.62],[a+(j<0?2:L-2),-.58,1.62],0x67523c,4,6.48,3.57);
    }
   }
   yield;
  }
  if(late){
   const a=0,b=-8.5;
   for(let j=0;j<25;j++){
    const q=j/25;
    box(P(b*(1-q),0,h*q),2.19,.175,.47,0x9d8f78,4,yaw(s+b*(1-q)));
    if(j%4===0)for(const d of signs)brace([b*(1-q),d,h*q],[b*(1-q),d,h*q+1.19],.069,amber);
   }
   for(const j of signs){
    brace([b,j,-.176],[a,j,h-.12],.189,iron);
    brace([b,j,1.19],[a,j,h+1.19],.082,amber);
   }
   const A=P(n*L,0,h+.37),B=R(97857,17.7,19.84);
   yield* trestle(A,B,2.91,1.71);
  }
 }
 if(owns(13)){
  yield* sorting(41,-1,false,6);
  yield* mains(8,129,6.21,1.07);
 }
 if(owns(97798)){
  yield* sorting(97804,1,true,5);
  yield* mains(97768,97875,6.38,.88);
 }
 if(owns(61748)){
  yield* oreLine(61715);
  yield* mains(61696,61849,-6.91,.81);
 }
 for(const p of pits){
  const [c,d,f,r,N,kind]=p,a=Math.max(start,c-467),b=Math.min(to,c+724);
  if(a>=b)continue;
  yield* quarry(p,a,b);
  if(kind===3&&owns(c+33)){
   const A=R(c+33,-d*11.87,11.6),B=R(c+116,d*49,14.2),C=R(c+222,d*134,25.7);
   yield* pier(A,3.16,paint,true);yield* pier(B,2.94);yield* pier(C,3.02);
   yield* trestle(A,B,3.75,2.13);yield* trestle(B,C,3.02,1.73,true);
   (group.userData.mineWorks??=[]).push({s:61782,key:'truss'});
  }
 }
}
