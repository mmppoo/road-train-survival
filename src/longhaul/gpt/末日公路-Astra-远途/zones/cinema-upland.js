// At a plateau break the road should not rise into the horizon like a runway.
// Slopes are compactly supported; the photographed pass, flat-water basins,
// transition zones and underlying odometer stay in exactly the same frame.
import {smooth,hash,random} from '../world-route.js';
const {sin,cos,abs,min,max,exp,PI}=Math, TAU=PI*2,sg=(x,a,b,f)=>smooth(a-f,a,x)*(1-smooth(b,b+f,x));
const crests=[
 [7435,32.1,9.9],[16304,9.8,-5.4],[25872,22.6,12.4],[35377,21.3,-10.8],[44755,26.4,7],
 [54926,14.8,-10],[64178,27.5,-8.3],[74027,11.6,-8.3],[86287,24.2,8.9],[98914,34.6,-12.3],[103710,20.4,8.7]
];
function shelf(s){
  let a=0,b=0;
  for(const [c,h,turn] of crests){
    const d=s-c;if(d< -477||d>320)continue;
    const descent=(c===86287||c===44755)?248:155; // Broaden the approach on two steep mid-route cuts.
    a+=h*smooth(-475,-38,d)*(1-smooth(-38,descent,d));
    b+=turn*smooth(-19,114,d)*(1-smooth(114,319,d));
  }
  return [a,b];
}
export function roadShape({s,nominal}){
  if(s<1536||s>107360)return nominal;
  const roll=sg(s,2000,106880,455),[h,b]=shelf(s);
  const w=2.66+.17*cos(s*.0107)+.11*sin(s*.021);
  return {x:nominal.x+b,y:nominal.y+h,w:nominal.w+(w-nominal.w)*roll};
}
const plateau=(s)=>sg(s,7310,7900,210);
export function carveClover(s,e,x,h,base,N){
  const open=plateau(s);
  if(open){
    const a=x<0?-1:1, d=s-7435;
    const valley=smooth(4,70,e), margin=smooth(24,41,e);
    const r=sin(.029*s+.018*x)+.48*sin(.056*s+.143*x)+.19*sin(.19*s-.26*x);
    const roll=valley*(3.4*r+6.4*N(s+x*.62,51,518));
    const distance=smooth(72,247,e);
    const low= -min(27.,max(0.,base-17.))*(a>0?.88:.51);
    const notch=smooth(0.,28.,e)*(1.-smooth(76.,146.,e));
    const flanks=a>0?-14.6*notch:1.8*smooth(2.,7.,e)+9.3*smooth(12.,56.,e);
    const crown=low*valley+roll+flanks+distance*(14+38*N(s+x*.23,311,4151)+12*sin(x*.03+s*.018));
    const ext=1.-smooth(213,394,e), w=open*ext*(a>0?smooth(.4,7.,e):margin);
    h+=(crown-h)*w;
    if(a>0)h+=open*(1.-smooth(6.,16.,e))*(.42+.18*sin(.15*s))*smooth(.15,2.,e);
  }
  // Beyond the cultivated shelf the folds climb out of the valley. The
  // second and third ridges are actual geometry, not painted horizon strips.
  if(e>158){
    const a=smooth(158,432,e),b=smooth(300,827,e);
    const spine=sin(.00518*s+.003*x)*.53+.47*N(s+.66*x,300,7513);
    const jaws=sin(.017*s+.0051*x)+.56*sin(.032*s-.0072*x)+.21*sin(.113*s+.026*x);
    h+=sg(s,2110,106700,564)*(a*(31+18*spine+7.2*jaws)+b*(90+62*spine+7*jaws));
  }
  return h;
}
const bark=[.303,.217,.147],flint=[.651,.625,.542],lime=[.963,.875,.69],cream=[.943,.846,.659],tile=[.732,.259,.115],iron=[.235,.287,.303],ink=[.154,.169,.211],amber=[.991,.773,.38];
const C=(c,t)=>c.map(v=>v*t);
function lodge(ctx,s,x,rot,w,d,H,n,k=1,spire=false){
 const {a,road,ground,start,low}=ctx,u=s-start;
 const o=ground(u,x),c=cos(rot),r=sin(rot),X=w*.5,Z=d*.5;
 const p=(x,y,z)=>a.vec(o.x+c*x+r*z,o.y+y,o.z-r*x+c*z);
 const base=[];
 for(const l of [-1,1])for(const v of [-1,1]){
   let b=p(l*X,0,v*Z),t=-b.z; base.push(ground(t,b.x-road(t).x).y);
 }
 o.y=Math.min(Math.max(...base),o.y+2.8);
 const lo=Math.min(...base)-o.y-1.7;
 const tone=C(cream,.75+k*.30),cap=spire?[.258,.475,.424]:C(tile,.6+.59*k);
 const ridge=H+X*(spire?2.6:.7);
 for(const e of [-1,1]){
  const wall=(x,z)=>p(x,H,z);
  a.quad(p(-X,lo,e*Z),p(X,lo,e*Z),wall(X,e*Z),wall(-X,e*Z),tone,5);
  a.quad(p(e*X,lo,-Z),p(e*X,lo,Z),wall(e*X,Z),wall(e*X,-Z),C(tone,.91),5);
  if(spire){
   a.tri(p(-X-.3,H,e*(Z+.3)),p(X+.3,H,e*(Z+.3)),p(0,ridge,0),cap,5);
   a.tri(p(e*(X+.3),H,Z+.3),p(e*(X+.3),H,-Z-.3),p(0,ridge,0),C(cap,.81),5);
   for(let j=-1;j<=1;j++)a.quad(p(j*.79-.245,H-3.1,e*(Z+.02)),p(j*.79+.245,H-3.1,e*(Z+.02)),p(j*.79+.245,H-.48,e*(Z+.01)),p(j*.79-.245,H-.48,e*(Z+.01)),ink,5);
   a.beam(p(-X-.21,H-.3,e*(Z+.15)),p(X+.21,H-.3,e*(Z+.15)),.33,.35,lime,5);
  }else{
   a.tri(wall(-X,e*Z),wall(X,e*Z),p(.05,ridge,e*Z),tone,5);
   a.quad(p(e*(X+.32),H-.08,-Z-.28),p(.05,ridge+.16,-Z-.28),p(.05,ridge+.16,Z+.28),p(e*(X+.32),H-.08,Z+.28),cap,5);
   if(n>0)a.beam(p(e*(X+.35),H-.18,-Z-.27),p(e*(X+.35),H-.18,Z+.31),.18,.16,bark,1);
  }
  if(!n&&e<0)continue;
  for(let j=0;j<3;j++){
   const x=(j-1)*X*.59;
   for(let level=0;level<(n===2&&H>5?2:1);level++){
    const y=(spire?H-4.9:H-1.91)-level*2.61;
    const pt=(q,yy,v=.052)=>p(x+q,y+yy,e*(Z+v));
    a.quad(pt(-.38,0),pt(.38,0),pt(.38,1.08),pt(-.38,1.08),j===1&&k>.71?amber:ink,5);
    if(n>1&&!low){
     for(const dx of [-.4,0,.4])a.beam(pt(dx,-.03,.094),pt(dx,1.08,.094),.065,.062,bark,1);
     for(const t of [-.05,.54,1.12])a.beam(pt(-.46,t,.11),pt(.46,t,.11),.083,.078,bark,1);
     for(const i of [-1,1])a.quad(pt(.47*i,0,.102),pt(.79*i,0,.23),pt(.79*i,1.13,.23),pt(.47*i,1.13,.102),[.177,.396,.343],5);
    }
   }
  }
 }
 if(spire){a.beam(p(0,ridge-.78,0),p(0,ridge+1.72,0),.121,.141,amber,5);return;}
 a.beam(p(X*.51,H-.36,-.96),p(X*.51,ridge+.73,-.96),.71,.57,lime,5);
 if(n>0){
  a.beam(p(X*.51,ridge+.61,-.96),p(X*.51,ridge+.89,-.96),.88,.76,flint,5);
  for(const y of [.24,H-.12])a.beam(p(-X-.083,y,Z+.11),p(X+.083,y,Z+.11),.18,.18,bark,1);
  for(const e of [-1,1])a.beam(p(e*(X+.04),.12,Z+.08),p(e*(X+.04),H+.01,Z+.08),.173,.16,bark,1);
 }
}
// Use the photographed cutout needles on curved branches; keep their
// silhouette right down to the smaller, lower-poly grove in the distance.
function copse(ctx,u,d,h,r){
 if(u<0||u>ctx.length||Math.abs(d)<ctx.widthAt(u)+.48*h+1)return;
 if(Math.abs(d)>35&&r()<.49)return;
 ctx.grove(u,d,h*(.88+.18*r()),r()<.43?'fir':'pine');
}
export function* moraine(ctx){
 const {start:S,length:L,ground:G,road,a,low,widthAt,seed}=ctx,owns=s=>s>=S&&s<S+L,r=random(hash(seed^0x9dfbd81));
 // Distinct descending hamlets. Eaves turn to the main light, and foundations
 // run below the lowest of their four real, swept terrain contact samples.
 const bands=[[7590,1,37,7],[7670,-1,73,8],[7798,1,65,8],[7778,-1,103,12],[7954,1,133,14],
 [16480,-1,52,8],[26042,-1,53,5],[35470,1,48,7],[44960,-1,33,5],[55096,-1,54,8],[55310,1,235,6],
 [64330,1,37,6],[74190,-1,49,8],[86461,1,41,5],[99054,-1,51,10],[99200,-1,76,14],[99357,1,71,8]];
 for(const [s,f,x,n] of bands)if(owns(s)){
    for(let j=0;j<n;j++){
     const u=s-S+j*11.31+(r()-.5)*5,b=f*(x+sin(j*.83)*12+r()*8);
     const w=5.4+3*r(),d=5.7+4*r(),H=3.8+3.5*r(),t=-f*(.23+.79*r());
     lodge(ctx,S+u,b,t,w,d,H,0,r());
     if(j===3)lodge(ctx,S+u+7.1,b+13*f,t,5.23,5.15,10+3*r(),1,.74,true);
     copse(ctx,u,b+f*8,8+r()*6,r);
     if(j%3===2)yield;
    }
 }
 for(const [s,x,w,d,H,rot,spire] of [[7482,-24,10.1,8.2,6.2,.58,false],[7501,-33,5.8,5.5,10.9,.26,true],[7511,-31,9.5,7.3,5.4,.47,false],[7528,-22,8.5,9.3,7.1,.29,false],
 [54976,-24,7.2,12.7,5.9,.31,false],[55003,-31,5.8,5.9,12.6,.31,true],[98942,-22,8.1,6.1,7.1,.68,false],[98978,-28,5.3,6.,11.,.22,true]])if(owns(s)){lodge(ctx,s,x,rot,w,d,H,2,.88,spire);yield;}
 const groves= [[7440,1,9,2],[7456,1,16,2],[7487,1,41,5],[7567,-1,21,9],[7605,1,25,7],[7621,-1,40,14],[7690,1,98,12],[7750,-1,45,14],[7588,-1,84,16],[7825,1,121,14],
 [54932,-1,11,2],[54982,-1,20,6],[55088,-1,38,14],[55246,-1,58,12],[98915,-1,12,2],[98992,-1,26,7],[99053,-1,36,11],[99127,1,60,10]];
 for(const [s,f,x,n] of groves)if(owns(s)){
  for(let i=0;i<n;i++){const u=s-S+(r()-.28)*n*3.79,t=f*(x+(r()-.32)*x*.78);if(u<0||u>L)continue;copse(ctx,u,t,5.+6*r(),r);}
  yield;
 }
}

// Front-edge drifts are individual bent stems and calyces, not a repetition
// of the hedge mesh. Leave gaps at gates and between the lee-side drifts.
export function* herbarium(ctx,builder,repeat){
 const {THREE:T,group,start:S,length:L,seed,low,ground:G,widthAt,mat}=ctx;
 const r=random(hash(seed^0x9e61024));
 const colors=[[1,.765,.13],[.64,.461,.886],[1,.965,.823]];
 const rows=[[],[],[]],posts=[.03,.027,.016];
 for(const side of [-1,1]){
  for(let i=0;i<L;i+=11.4+11*r()){
    const radius=2.+4.9*r(),depth=.6+2.1*r()**1.5;
    const type=r()<.47?0:r()<.76?1:2;
    for(let j=0;j<(low?5:10);j++){
      const at=i+radius*(r()+r()-1),x=side*(widthAt(at)+max(.88,depth+(r()-.47)*1.65));
      if(at<0||at>L)continue;
      const k=j%6===4?(type+1)%3:type,b=.74+.63*r();
      rows[k].push([G(at,x,-.035),b,.72+.47*r(),b,TAU*r(),-.22+.24*r()]);
    }
  }
 }
 for(let k=0;k<3;k++)if(rows[k].length){
   const m=builder(T),c=colors[k],w=posts[k];
   for(let j=0;j<(low?4:7);j++){
     const az=2.39*j+.33*r(),X=cos(az)*(.07+.28*r()),Z=sin(az)*(.06+.29*r());
     const h=(k===1?.39:.25)+.154*r(),p=(x,y,z)=>m.vec(X+x+.082*y,y,Z+z);
     const green=C([.375,.519,.163],.67+.48*r());
     m.tri(p(-.029,-.05,0),p(.025,-.05,.015),p(0,h+.048,0),green,2);
     for(const e of [-1,1])m.tri(p(0,.017,0),p(e*.08,.137,-.035),p(e*.173,h*.68,.07*sin(az)),green,2);
     if(k===1){
       for(let i=0;i<4;i++){
        const y=h-i*.048,l=(.036+i*.008)*(i%2?1:-1);
        m.tri(p(-l,y-.015,0),p(l,y,-.026),p(0,y+.09,.021),C(c,.85+.27*r()),4);
        m.tri(p(0,y-.015,-l),p(0,y,l),p(.025,y+.079,.012),C(c,.92+.24*r()),4);
       }
     }else {
       for(let j=0;j<5;j++){
        const t=az+j*1.2566,b=t+1.162,k=w*2.6;
        m.tri(p(0,h,0),p(k*cos(t),h+.034,k*sin(t)),p(k*cos(b),h+.047,k*sin(b)),C(c,.89+.21*r()),4);
       }
       m.tri(p(-.023,h+.024,-.019),p(.031,h+.024,0),p(0,h+.055,.014),[.773,.396,.083],4);
     }
   }
   repeat(T,group,m.geometry(),mat,rows[k]);
   group.children.at(-1).name='fell / alpine bloom '+k;
   yield;
 }
}

// Low slate outcrops on the natural break of slope. Upper cap, fractured
// face and damp lower face are fitted to the actual visible mesh.
function schist(ctx,u,x,rad,len,H,r){
 const {ground:G,a}=ctx, p=G(u,x,-.12*H),n=6;
 const base=[],top=[],rim=[],t=r()*2.31;
 const c=C(r()>.42?[.56,.548,.514]:[.464,.477,.437],.81+.39*r());
 for(let i=0;i<n;i++){
   const angle=t+i*TAU/n+.32*r(),k=.81+.33*r();
   const X=cos(angle)*rad*k,Z=sin(angle)*len*k,Y=H*(.61+.34*r())-.24*X;
   const b=G(u-Z,x+X,-.52*H);
   b.y=min(p.y-.46*H,b.y);
   base.push(b);
   rim.push(a.vec(p.x+X,p.y+Y*.6,p.z+Z));
   top.push(a.vec(p.x+X*.74,p.y+Y,p.z+Z*.78));
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  a.quad(base[i],base[j],rim[j],rim[i],C(c,.72),0);
  a.quad(rim[i],rim[j],top[j],top[i],C(c,.91),0);
  if(i>0&&j)a.tri(top[0],top[i],top[j],C(c,1.12),0);
 }
}
export function* lakeside(ctx,inlet){
 const {ground:G,start:S,length:L,seed,low,widthAt,a}=ctx;
 const r=random(hash(seed^0xef05a61));
 if(!inlet(S+L*.5)&&!inlet(S)&&!inlet(S+L))return;
 for(let t=0;t<L;t+=1.7+3.1*r()){
  const s=t+S,l=inlet(s);if(!l||abs(l.s-s)>l.d*.93)continue;
  const k=.5+.38*sin(s*.184)+.19*cos(s*.814);
  if(k<.28)continue;
  const d=1.5+r()*1.7;
  for(let i=0;i<(low?2:4);i++){
    const u=t+2.88*r(),x=widthAt(u)+d+1.49*r();
    const R=i===0?.48+r()*.43:.13+r()*.34;
    schist(ctx,u,x,R,R*(.96+.78*r()),R*(.68+.73*r()),r);
  }
  // Lower ledges follow the isohypse, rather than the arc of the road.
  const water=l.h-ctx.anchor.y;
  if(G(t,6.).y>water+1.2&&G(t,32.).y<water){
    let x0=6,x1=32;
    for(let j=0;j<6;j++){
     const m=(x0+x1)*.5;if(G(t,m).y>water)x0=m;else x1=m;
    }
    schist(ctx,t,x0-.38,1.39,1.03+r()*1.54,1.05+r()*.79,r);
  }
  if(k>.6)yield;
 }
 // Bay overlook: a dry hand-hewn oak rail with pegged feet, no stone wall
 // in the drop below it. Shoulders remain open between the three stretches.
 const wood=[.468,.336,.223],zinc=[.382,.412,.413];
 for(const [s0,s1] of [[16311,16353],[54906,54968],[54976,55018],[55079,55105],[74012,74042],[97611,97668],[97804,97843]]){
  let last=null;
  for(let s=s0;s<=s1;s+=3.29){
    const u=s-S;if(u<0||u>=L)continue;
    const x=widthAt(u)+1.48+.16*cos(s*.11);
    const q=(y,d=0)=>G(u,x+d,y);
    const h=.86+.09*r();
    a.beam(q(-.51),q(h+.1,-.064),.173,.156,C(wood,.83+.27*r()),1);
    a.beam(q(.061),q(.208),.22,.184,zinc,5);
    a.beam(q(h+.061,-.064),q(h+.119,-.064),.184,.182,zinc,5);
    for(const d of [.29,.74])a.box(q(d,-.148),.062,.062,.066,iron,5);
    if(last)for(const d of [.29,.74])a.beam(last(d,-.118),q(d,-.118),.081,.128,C(wood,.88+.28*r()),1);
    last=q;
  }
 }
}
