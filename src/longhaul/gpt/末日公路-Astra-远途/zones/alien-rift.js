// The flooded flank alternates every few kilometres. Survey sites are
// deliberately on the footwall, facing the basin rather than buried in it.
import {mix,smooth} from '../world-route.js';
const {sin,cos,PI,abs,pow,max}=Math;
const TAU=PI*2;
const heights=[
  [0x352237,0x623f4a,0x996062,0xd98964,0xfbc28e,0xeee0ba],
  [0x24213e,0x5b3856,0x83536e,0xac8185,0xe9b293,0xeed8b7],
  [0x151c38,0x293559,0x48607a,0x728a9b,0xb4cccd,0xffd7b2],
  [0x251637,0x3f2d58,0x715079,0x9f7b8c,0xeaac97,0xffd7af]
];
const bearings=[128,-4368,14103,-24546,34612,-47514,56317,-65342,77444,-90561,100820,-106603];
export function fault(s){
  for(const a of bearings){
    if(s<abs(a)-960)break;
    if(s<abs(a)+1320){
      const t=s-abs(a),w=smooth(-960,-420,t)*(1-smooth(630,1320,t));
      return mix(sin(s*.00171+.36)+.34*cos(s*.004),Math.sign(a),w);
    }
  }
  return sin(s*.00171+.36)+.34*cos(s*.004);
}
const type=s=>s<22400?0:s<44600?1:s<82800?2:3;
export function relief(s,x,e,field,old){
  if(e<1.6)return old;
  const sign=Math.sign(x);
  const wall=smooth(-.45,.4,sign*fault(s)),eta=field(s+x*.49,362,145);
  const lip=4.9+1.51*sin(.065*s+sign)+.92*cos(.14*s);
  const basin=-8.2*smooth(1.65,lip+2.3,e)-11*smooth(lip+6,lip+10.5,e)
    -(12+6*eta)*smooth(lip+17,lip+22,e)-12*smooth(29,54,e);
  // Submerged shelf, two exhumed benches and an upthrown outer escarpment.
  const v=e-19*eta+13*field(s-x*.24,117,689);
  const escarp=(18*smooth(64,71,v)+27*smooth(83,98,v)+17*smooth(110,118,v)
    +(44+28*eta)*smooth(139,169,v)+46*smooth(201,234,v))*(1-smooth(255,450,e))*(1-.36*smooth(0,124,s)*(1-smooth(209,475,s)));
  const back=basin+escarp+field(s+1.94*x,83,9171)*smooth(64,143,e)*12;
  const wind=5.8+2.7*sin(.029*s+sign)+2.2*cos(.056*s);
  const bluff=(2.2*smooth(wind,wind+2,e)+4.7*smooth(wind+3,wind+7,e)+
    (18+10*eta)*smooth(34,41,e)+32*smooth(56,69,e)+21*smooth(92,102,e)+
    63*smooth(150,186,e))*(.63+.3*sin(s*.0123+x*.017)+.17*cos(s*.0437));
  const exposed=mix(back,bluff,wall);
  const t=smooth(1.6,8.1,e)*(1-smooth(245,406,e));
  return old*(1-t*(.96-.24*wall))+t*exposed;
}

// Scour cuts a slanted triangular port completely through a continuous body.
// The outer carapace is undercut at its leading lip. Very different erosion
// histories on either side of an aperture (no flipped or transparent caps).
const nacre=[
 [0,-.78,1],[.085,-.97,2],[.16,-1,3],[.18,-1.07,4],[.21,-.98,2],
 [.35,-.96,3],[.38,-.91,1],[.55,-1.00,3],[.66,-.87,2],[.77,-.81,3],
 [.86,-.76,4],[.94,-.64,5],[1,-.64,3],[1.03,-.39,2],[.96,-.27,0],
 [1.015,-.19,3],[1.02,.03,3],[.93,.12,1],[1,.25,4],[.96,.57,2],
 [.84,.91,2],[.62,.92,3],[.39,.94,4],[.26,.79,1],[.11,.89,2],
 [0,.71,3],[-.06,.61,4],[-.04,.42,3],[.053,.35,0],[-.08,.19,3],
 [-.1,-.37,2],[-.06,-.44,5],[.03,-.47,1],[-.04,-.62,3]
];
function arch(b,ctx,snap,u,side,x,r,h,d,skew,phase,kind,hero=false){
 const root=ctx.road(u,x*side),tones=heights[kind];
 const y=hero?root.y:snap(u,x*side).y;
 const rows=hero?ctx.low?57:97:ctx.low?27:42;
 const profile=hero&&!ctx.low?nacre:nacre.filter((a,i)=>[0,2,5,8,11,12,14,16,19,20,22,25,27,29,30,32].includes(i));
 const locate=(a,dist,z)=>{
   const c=cos(a),v=sin(a);
   const pits=.11*sin(3*a+phase)+.039*sin(9*a+.4*z)+.024*sin(15*a+.18*z);
   const inner=.47+.13*sin(a-.9)+.071*sin(2*a+phase)+.031*cos(5*a)+pits*.35;
   const outer=1.08+.12*cos(3*a)+.057*sin(7*a+.5*z)+pits*.73;
   const reach=mix(inner,outer,dist);
   const vx=c*reach,vy=v*reach;
   const off=x+r*(vx+skew*vy+(.13+.06*skew)*z+.12*sin(a*2+phase)*dist);
   const dz=d*(z*(1+.16*sin(4*a+phase))+.11*sin(a*3+phase))+r*.39*vx;
   const minX=6.2+.29*abs(dz);
   return [root.x+side*(max(minX,off)-x),y+h*(.47+vy+.23*vx-.045*z+.013*sin(11*a+z)),root.z+dz];
 };
 b.loft(rows,profile.length,(i,j,a,put)=>{
   const t=i*TAU/rows,[outer,z,ci]=profile[j];
   const shade=(.92+.084*sin(t*7+phase)+.051*sin(t*13+z))*(.81+.19*smooth(-.55,.28,sin(t)));
   put(...locate(t,outer,z),tones[ci],shade,ci===5?.39:.08);
 },true);
 // Calcite lamellae running radially out of the vent channel, each buried
 // at both ends, like a fossil ammonite rather than a machined ring.
 if(hero){
   const nr=ctx.low?19:37;
   for(let j=0;j<nr;j++){
     const t=PI*(j+.3+.16*sin(j*3.5))/nr-.53,base=.06+.16*sin(j*2.16)**2;
     const radius=.055+.11*sin(j*1.9)**2;
     b.loft(12,ctx.low?5:7,(i,k,a,put)=>{
       const q=i/11,z=.66-q*1.56,da=radius*sin(a)*.22*Math.max(.04,sin(q*PI));
       const tooth=.04-.13*sin(q*PI)+radius*cos(a)+.17*(1-2*q)**4;
       const p=locate(t+da+base*q,tooth,z);
       put(...p,tones[k%3?4:2],.72+.19*cos(a)+.15*sin(q*PI),.41);
     });
   }
 }
}

// Tilted stratigraphic blocks. Superelliptic plan, not a vertical vase.
// Parallel profiles of chert, sandstone, friable dark shale and salt seams.
const cuts=[
 [-.55,1.14,0],[0,1.07,1],[.12,.89,2],[.21,.85,3],[.23,.79,1],[.3,.82,1],
 [.34,.93,3],[.375,.94,4],[.408,.88,3],[.525,.81,2],[.54,.73,0],[.57,.76,1],
 [.61,.84,3],[.68,.81,2],[.74,.78,3],[.76,.71,1],[.80,.75,0],
 [.83,.87,3],[.885,.91,4],[.904,.88,5],[.92,.80,3],[.986,.74,3],[1,.61,4],[1.018,.28,3],[1,.001,3]
];
const sq=x=>Math.sign(x)*pow(abs(x),.59);
function block(b,ctx,snap,u,side,x,r,h,d,tilt,ph,kind,near=false,water=false){
  const p=snap(u,side*x),base=water?ctx.road(u).y-11:p.y,bed=heights[kind];
  const rows=near&&!ctx.low?cuts:cuts.filter((a,i)=>[0,1,3,5,7,10,13,16,18,19,22,23,24].includes(i));
  const count=near?ctx.low?13:24:ctx.low?9:16;
  const angle=ph*.16,ca=cos(angle),sa=sin(angle);
  const k=sin(ph),l=cos(ph);
  b.loft(rows.length,count,(i,j,a,put)=>{
    const [q,s,c]=rows[i],t=max(0,q);
    const v=q*.11+ph;
    const crack=.071*sin(5*a+v)+.09*sin(3*a+v)+.043*sin(9*a+v*2)+.047*sin(7*a-8*t+ph);
    const m=s*(1+crack+.025*cos(3*t+ph+7*a));
    const rx=m*sq(cos(a)),rz=m*sq(sin(a));
    const dx=rx*r*ca-rz*d*sa+tilt*r*t,dz=rx*r*sa+rz*d*ca+.15*k*d*t;
    const ht=q+.066*rx+.18*rz*k+.061*m*sin(2*a+v)+.026*m*cos(6*a+v)+.14*rx*l;
    const chip=.92+.08*sin(a*3+ph+.08*i)+.057*cos(a*9+ph);
    put(p.x+side*max(6.06+.29*abs(dz)-x,dx),base+ht*h,p.z+dz,bed[c],chip,c===5?.34:.06);
  });
}
export function* tectonics(b,ctx,snap,sites,shadows){
  const {start,length,low,rand:n}=ctx;
  const sight=sites.find(a=>a.at>=start-510&&a.at<start+length+248);
  const kind=type(start+length*.5),frequency=[.6,1.27,.86,1.56][kind];
  for(let j=0;j<12;j++){
    const u=(j+.15+.7*n())*length/12,s=start+u,side=fault(s)>0?1:-1;
    const gap=sight&&s>sight.at-159&&s<sight.at+289;
    const x=12+n()*18,r=4+8*n(),d=8+n()*13;
    const h=frequency*(4+r*1.04)*(.57+.53*sin(s*.028)**2);
    if(!gap){
      block(b,ctx,snap,u,side,x,r,h,d,n()-.64,n()*TAU,kind,true);
      block(b,ctx,snap,u+3,side,x+10,r*.9,h*1.44,d*1.21,.51,n()*TAU,kind);
      shadows.push([u,side*x,r*1.12,d,h,.47]);
      if(j===5&&n()<.6)arch(b,ctx,snap,u,side,39,20,27,7,.51,n()*TAU,kind);
    }
    const width=80+n()*103;
    if(!gap||j%3===0){
      const high=(31+n()*71)*(.5+.5*cos(s*.013)**2);
      block(b,ctx,snap,u,side,width,37,high,29+n()*33,.5,n()*TAU,kind);
      if(!gap&&j%2)block(b,ctx,snap,u,-side,width+52,30,high*.82,40,.29,n()*TAU,kind);
    }
    if(j%3===2)yield;
  }
  // Continuous elevated coral terrace on the escarpment, interrupted by
  // breaks aligned to the joints in the older bedrock.
  for(let j=0;j<21;j++){
    const u=(j+.18+.6*n())*length/21,s=start+u,side=fault(s)>0?1:-1;
    const x=9.8+n()*6,r=1.4+n()*3.7;
    if(sight&&s>sight.at-134&&s<sight.at+98)continue;
    block(b,ctx,snap,u,side,x,r,(.7+.72*n())*r,r*1.68,.37,n()*TAU,kind,true);
    if(j%6===2)yield;
  }
  // Inverted fragments and small scales stranded at the low tide mark.
  for(let j=0;j<17;j++){
    const u=(j+.19+.63*n())*length/17,s=start+u,side=fault(s)>0?-1:1;
    if(abs(fault(s))<.37||n()<.33)continue;
    const x=7.4+n()*.94,r=.47+n()**2*1.1,h=.38+.72*n();
    block(b,ctx,snap,u,side,x,r,h,r*2.5,-.23,n()*TAU,kind);
    block(b,ctx,snap,u+1.27*r,side,x+.15,r*.63,h*.61,r*.9,.19,n()*TAU,kind);
    if(j%4===1)yield;
  }
  // Each site has a different sequence of approach, reveal and far reprise.
  // Place by absolute station: a neighbouring chunk may own the far arch.
  for(const m of sites){
    if(m.at<start-610||m.at>start+length+167)continue;
    const side=m.side,K=type(m.at);
    const blockAt=(du,f,x,r,h,d,tilt,phase,water=false)=>{
      const u=m.at+du-start;if(u<0||u>=length)return;
      block(b,ctx,snap,u,f*side,x,r,h,d,tilt,phase,K,x<65,water);
      if(x<30)shadows.push([u,side*f*x,r,d,h,.45]);
    };
    const bore=(du,f,x,r,h,d,tilt,phase,hero=true)=>{
      const u=m.at+du-start;if(u<0||u>=length)return;
      arch(b,ctx,snap,u,f*side,x,r,h,d,tilt,phase,K,hero);
    };
    if(m.kind!==2){
    blockAt(-82,1,13,4,3.6,5,.13,.5);
    blockAt(-70,1,16,m.at===56317?4.1:7.4,m.at===56317?1.8:6.9,9.5,.04,.26);
    if(m.at!==56317)blockAt(-64,1,20,8.3,7.3,11.5,-.38,.45);
    if(m.at!==56317)blockAt(-52,1,24,12.2,8.2,13,.23,.1);
    blockAt(-37,1,26,10,m.at===56317?4.4:7.9,14,.51,.31);
    blockAt(-28,1,17,5.9,3.1,8,.12,.78);
    blockAt(-15,1,18,6.2,2.6,6,.12,1.41);
    }else{
      blockAt(-59,1,16,6.6,2.1,9,.28,1.7);
      blockAt(-69,1,25,10,3.6,17,.09,2.86);
      blockAt(-33,1,21,8,2.4,15,-.43,2.2);
    }
    for(let j=0;j<12;j++){
      const x=9.2+2.1*sin(j*.67)**2,r=1.6+.92*sin(j*2.6)**2;
      blockAt(-83+j*4.31,1,x,r,.52*r+.31*sin(j),r*1.44,.18,.8+.3*sin(j));
    }
    yield;
    if(m.kind===1){
      bore(54,-1,89,42,26,13,.57,2.1);
      blockAt(77,-1,107,36,24,26,.06,1.72,true);
      blockAt(34,-1,59,18,15,15,.31,1.8,true);
      blockAt(76,-1,117,36,51,25,.3,2.1,true);
      blockAt(136,-1,146,42,39,46,.37,1.24,true);
    }else if(m.kind===2){
      bore(148,-1,128,46,53,18,-.84,1.1);
      blockAt(15,-1,71,19,13,28,.16,.42,true);
      blockAt(54,-1,92,37,18,17,-.12,1.36,true);
      blockAt(134,-1,161,36,49,27,.11,.34,true);
    }else{
      bore(149,-1,134,58,34,19,.28,.39);
      blockAt(67,-1,116,38,31,31,.56,1.09,true);
      blockAt(151,-1,154,35,48,30,.51,1.31,true);
    }
    // The receding headlands overlap, exposing a thin band of backlight.
    blockAt(55,1,46,19,18,23,.57,1.46);
    blockAt(118,1,42,20,24,28,.21,.33);
    blockAt(162,1,83,46,40,43,.14,.3);
    blockAt(224,-1,49,24,27,31,.41,.91,true);
    blockAt(277,-1,63,32,35,41,.59,1.6,true);
    if(m.kind===0)bore(344,1,137,84,83,26,.41,2.4,false);
    blockAt(377,1,73,45,46,51,.18,.91);
    blockAt(465,-1,195,69,78,61,-.19,.46,true);
    yield;
  }
}
