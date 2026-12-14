// A downfaulted block is followed along the route, including across chunk
// seams. The strike changes side on the long arcs, not every new section.
import {spatialFormation} from '../spatial-formation.js';
import {smooth as ease,random,hash} from '../world-route.js';
import {mixGround} from './arid-models.js';
const {sin,cos,abs,min,max}=Math;
function strike(s){
 if(s<415)return 1;
 if(s>68340&&s<69120)return 1;
 if(s>98080&&s<98800)return -1;
 let f=.78*cos(s*.00207)+.57*sin(s*.00117)+.31*cos(s*.00574);
 const i=s<1000?ease(415,997,s):1;
 f=1+i*(f-1);
 if(s>67600&&s<69860)f+=(1-f)*ease(67600,68340,s)*(1-ease(69120,69860,s));
 if(s>97480&&s<99520)f-=(1+f)*ease(97480,98080,s)*(1-ease(98800,99520,s));
 return max(-1,min(1,f*1.72));
}
export function opening(s,side){
 return ease(-45,44,s)*(1-ease(106430,107510,s))*ease(.01,.9,side*strike(s));
}
const slump=s=>ease(.21,.86,.68*cos(s*.029)+.32*sin(s*.078));
// A breach goes through both the rock skin and the underlying heightfield;
// as the road swings toward it the second shoulder becomes visible.
function width(s){
 return 85+18*slump(s)+19*cos(s*.0087)+14*sin(s*.022+sin(s*.017))+3*cos(s*.131);
}
export function riftHeight(s,x,edge,y,zone){
 if(!zone||edge<=2.2)return y;
 const e=Math.sign(x),k=opening(s,e);
 if(!k)return y;
 const d=abs(x),g=width(s),rough=sin(s*.083+.157*d)+.47*cos(s*.162-.21*d);
 const near=ease(2.2,6,edge),far=1-ease(g+69,g+186,d),v=k*near*far;
 if(!v)return y;
 // A narrow scree berm steps down through two hanging benches. Keep the
 // far wall back from the rim; only the headlands interrupt its skyline.
 const old=y+spatialFormation(zone,s,x,edge);
 const tread=.23*rough-.65*ease(6,11,d)-3.7*ease(10,19,d)-10*ease(20,37,d)-5*ease(39,56,d);
 const tilt=(.27+.22*sin(s*.013-.77))*rough+min(5,abs(old)*.13);
 const level=tread+tilt*ease(9,32,d);
 const fault=ease(g-18,g+24,d)*(23+5*cos(s*.023)+5*sin(s*.05)+2.9*rough)+ease(g+28,g+86,d)*(12+16*cos(s*.0123)+10*sin(s*.0471));
 return y+v*(level+fault-old-14*slump(s)*ease(22,g,d));
}
export function* graben(ctx,a){
 const {start,road,snap,length,low,B,nozzles}=ctx;
 const n=Math.ceil(length/(low?5.7:2.5));
 for(const e of [-1,1]){
  yield* scar(ctx,a,e);
  let prev=null;
  for(let i=0;i<=n;i++){
   if(i%16===0)yield;
   const u=length*i/n,s=start+u,k=opening(s,e);
   if(!k&&!prev)continue;
   const z=road(u),g=width(s),j=.72*sin(s*.091)+.38*cos(s*.157)+.17*sin(s*.39);
   const ledge=7.1-16*slump(s)+3.4*sin(s*.025)+2.4*cos(s*.053)+2.2*j;
   const p=g-15.7+3*j,row=[];
   // Eroded shelf, baked clay/tephra, then a dark overhung caprock.
   const rim=[[-25,-27,0x322e2c],[-17,-13,0x584842],[-8,-9,0x84776b],[-6,-7.8,0xae8565],
     [-2,-6.1,0x64463a],[.3,-4,0x443c3c],[1,-2,0x776656],[1.3,-1.5,0x473731],[1.6,0,0x6b4936],
     [5,1.8,0x544440],[5.3,4.2,0x6f5a48],[4.8,6,0x3d3935],[6,6.6,0x726253],
     [9,7.2,0x998571],[16,6,0x665952],[34,-14,0x413c38]];
   for(let b=0;b<rim.length;b++){
    const [dx,h,c]=rim[b],x=e*(p+dx+.64*sin(b*.92+s*.34)),q=z.clone();q.x+=x;
    q.y+=h+ledge*(.1+.9*ease(1,12,b))-2.4+1.24*sin(s*.48+b*.09)+.85*cos(s*1.22-b*.51)-.38*abs(j)+.68*cos(b*.41+s*.071)+.41*sin(s*.417-b*.36)-35*(1-k);
    if(!b||b===rim.length-1||k<.89)q.y=min(q.y,snap(u,x).y-3+ease(.25,.89,k)*max(0,h+ledge+13)*(b&&b!==rim.length-1?1:0));
    row.push(a.v(q,mixGround(c,0x585451,.56),.92+.14*sin(b+s*.24)+.12*j,s+x*.28,q.y+.33*x));
    if(b&&prev)a.quad(prev[b-1],prev[b],row[b],row[b-1],e<0);
   }
   prev=k?row:null;
  }
  // Secondary fissures follow the actual visible triangles of the berm.
  // Thread-fine hot cores are broken by black shelves rather than lit stripes.
  const count=Math.ceil(length/84);
  for(let m=0;m<count;m++){
   const u=(m+.45)*length/count,s=start+u,k=opening(s,e),ph=s*.289;
   if(k<.86)continue;
   const x=8.6+.81*cos(ph)+.55*sin(.333*s),span=5+2.7*cos(ph*.73),N=low?15:31;
   let prev;
   for(let l=0;l<=N;l++){
    const f=l/N,d=u+span*(2*f-1),v=x+.56*sin(f*8+ph)+.27*cos(f*23+ph)+.19*cos(31*f);
    const r=(.1+.067*cos(f*14+ph))*sin(Math.PI*f),row=[];
    for(const [shift,H] of [[-3,-.07],[-1,.041],[-.62,.036],[.58,.034],[.94,.032],[3,-.083]]){
     row.push(snap(d,e*(v+shift*r),H));
    }
    if(prev)for(let b=0;b<row.length-1;b++){
     const hot=b===2&&sin(l*.81+ph)>-.78;
     const color=hot?mixGround(0xb13c16,0xffad43,.48+.48*cos(l*.57+ph)):b===0||b===4?0x4b3631:0x9a4325;
     B.quad(prev[b],prev[b+1],row[b+1],row[b],color,hot?'light':'basalt');
    }
    prev=row;
   }
   if(cos(s*.143)>.73){
    const p=snap(u,e*x,.054);
    nozzles.push({p,style:1,lift:5+3*sin(ph)**2,field:[e*.39,-.55,.76,ph%6.283]});
   }
  }
 }
}
// Keep the live bridge palette and cloud advection. Only the iron-cloud
// material in this zone is given a sulphur sky and an amber solar aureole.
export function sulphurSky(scene){
 const m=scene.children.find(o=>o.name==='Cinder sky / iron clouds')?.material;
 if(!m)return;
 m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(mix(approach',`
  float ash=dot(c,vec3(.24,.62,.14));
  vec3 overcast=vec3(.60,.74,.85)*ash+vec3(.029,.052,.078);
  vec3 backlight=vec3(1.04,.806,.58)*ash+vec3(.13,.066,.041);
  float lowSun=exp(-abs(y-.044)*4.22);
  c=mix(overcast,backlight,min(.91,.61*lowSun+.54*pow(light,10.)));
  c+=vec3(1.,.6,.22)*(.31*ray+.54*disc+.085*gap)*(1.-.36*field*basis);
  gl_FragColor=vec4(mix(approach`);
}

// A spall has two independent shear planes, not a cone or a boxed placard.
// The lower footprint sinks into bedrock; top stones preserve the bedding dip.
export function spall(ctx,a,p,R,w,h,d,dip,heat,shade=0x665f58){
 const N=5+Math.floor(R()*3),ph=R()*1.1,skew=(R()-.5)*.49;
 
 const top=p.clone();top.y+=h*1.01;
 const center=a.v(top,shade,1.27,top.x,top.z);
 const corners=[];
 for(let i=0;i<N;i++){
  const t=ph+6.283185307*i/N,r=.69+.36*R(),x=w*cos(t)*r,z=d*sin(t)*r;
  const y=h*(.77+.27*R()+dip*x/w+.16*z/d);
  const v=(k,r,dx)=>{let q=p.clone();q.x+=r*x+dx;q.z+=r*z+skew*d*k;q.y+=y*k;return q;};
  corners.push([v(-.31,1.14,0),v(.68,.93,skew*w*.57),v(1,.71,skew*w)]);
 }
 const vertex=(q,l)=>a.v(q,shade,l,q.x*.69+q.z,q.y+.34*q.x);
 for(let i=0;i<N;i++){
  const [A,B,C]=corners[i],[D,E,F]=corners[(i+1)%N],albedo=.68+.38*R();
  const b=vertex(B,albedo),e=vertex(E,albedo);
  a.quad(vertex(A,.41),b,e,vertex(D,.43));a.quad(b,vertex(C,albedo*1.13),vertex(F,albedo*1.1),e);
  a.tri(center,vertex(F,1.25),vertex(C,1.26));
  if(heat&&i%3!==0){
   const l=.49+.048*R(),w=.014+.023*R();
   const hot=(v,q,k)=>{const t=v.clone().lerp(q,k);t.x+=(t.x-p.x)*.012;t.z+=(t.z-p.z)*.012;return t;};
   ctx.B.quad(hot(A,B,l),hot(D,E,l+.022),hot(D,E,l+w+.019),hot(A,B,l+w),i%2?0xc65023:0x943219,'light');
  }
 }
}
function* scar(ctx,a,e){
 const {start,length,road,low,seed}=ctx,R=random(hash(seed^0x6df3)),n=Math.ceil(length/(low?7.1:3.83));
 for(let i=0;i<n;i++){
  if(i%9===0)yield;
  const u=length*(i+R())/n,s=start+u,k=opening(s,e);
  if(k<.63)continue;
  const j=.71*sin(s*.091)+.42*cos(s*.157)+.16*sin(s*.39);
  const lip=5.5-11*slump(s)+3.1*sin(s*.025)+2.1*cos(s*.053)+2.1*j;
  const g=width(s)-16+2.2*j,dip=.18*sin(s*.033);
  const colour=mixGround(0x464449,0x9c8f7b,.37+.27*cos(s*.074)+.15*j+.12*R());
  const worn=.5+.5*cos(s*.128+.76*sin(s*.22));
  // Exposed cliff buttresses. The back roots well into the old sill.
  for(let layer=0;layer<(low?2:3);layer++){
   const q=road(u,e*(g-10+layer*6.3+2.4*j),-13+layer*6.6+lip*layer*.21-21*(1-k)-7*slump(s));
   const corridor=(s<536&&e===1)||(s>68581&&s<69172&&e===1)||(s>98244&&s<98745&&e===-1);
   const notch=corridor?.23+.53*(.5+.5*cos(s*.063+e*.2)):1;
   const h=((layer===0?6:layer===1?9:11)+3.7*R()+3*worn)*notch;
   spall(ctx,a,q,R,5.4+R()*2.8,h,(low?9:4.7)+3.3*R(),dip,layer===1&&R()<.33&&!corridor,colour);
  }
  if(R()>.61&&k>.9){
   const q=road(u,e*(g-18+4*j),-13-6*R());
   spall(ctx,a,q,R,7,7.5,4.82,dip,false,colour);
  }
 }
}
