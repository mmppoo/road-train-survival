import {cliffParish} from './cliff-parish.js';
// Late atlas only. One indexed batch with the rest of the named cape;
// positions are built in chainage space, including the feet of every pier.
import {center, surface, random, sin, cos} from './world.js';
const tau=2*Math.PI;
const lime=[.86,.77,.586],chalk=[.977,.88,.69],slate=[.52,.48,.414],
      oxide=[.742,.248,.119],oak=[.344,.212,.13],sea=[.16,.32,.338],iron=[.19,.19,.235];
const tint=(c,l)=>[c[0]*l,c[1]*l,c[2]*l];

export function seaWorks(ctx){
  const {mark,low,land,v,shift,vertex,ids,quad,tri,rail,box,ring}=ctx;
  const s=mark.km*1000;
  const point=(x,y,d)=>v(center(d)+x,y,s-d);
  const base=p=>surface(p.x-center(s-p.z),s-p.z);
  const rand=random(3147137+s);
  cliffParish(ctx);
  // Separate lifted bedding planes, sea-weathered skirts, iron staining
  // in recesses, out-of-plane cracks and a broken apron of displaced chips.
  // No cylinder or common pinnacle. The far leg of each slice is buried.
  function scar(x,d,w,len,h,az,seed,pale=false){
    const r=random(seed), bend=(r()-.72)*.49, pitch=(r()-.5)*.47;
    const near=h>1.84&&d>95683&&d<95756;
    const n=near?(low?16:31):(low?10:16), count=h>2?5+seed%3:h>1?3:1;
    const y0=surface(x,d)-.13, strata=[], theta=r()*tau;
    // Correlated, non-uniform bedding. A joint can pinch out on one face
    // and open into a pocket on the other, with plants in the sheltered cuts.
    const crack=(t,u,z)=>t+.059*sin(t*Math.PI)*sin(theta+4.7*t+u*1.67+z*.594);
    const tone=pale?[.621,.584,.521]:[[.50,.485,.469],[.54,.526,.482],[.49,.485,.494]][seed%3];
    const shape=[];
    for(let i=0;i<n;i++){
      const a=tau*(i+.22*r())/n;
      const rough=1+.14*sin(a*3+theta)+.083*sin(a*5+theta*.42)+.07*r();
      const u=Math.sign(cos(a))*Math.abs(cos(a))**.72*rough, z=Math.sign(sin(a))*Math.abs(sin(a))**.72*rough;
      shape.push([u,z, .947+.078*r()-.22*(Math.max(0,cos(3*a+theta))**5), r()-.5]);
    }
    function course(t,radial,exposure,j,cap=false){
      const row=[];
      for(const [u,z,shade,grain] of shape){
        const local=crack(t,u,z);
        const chipped=radial*(1+.088*sin(j*.98+u*4.7+z*2.1)+.084*grain-.19*Math.max(0,cos(z*5.9+theta+u*1.71+.42*j))**8);
        const dx=w*(u*chipped+bend*t+.071*sin(t*5.7+theta));
        const ds=len*(z*chipped+.14*t*cos(theta)+.072*sin(4.4*t+theta));
        const along=d+ds*cos(az)+dx*sin(az);
        const edge=x+dx*cos(az)-ds*sin(az);
        // A near crest cuts at an oblique angle beneath the next course.
        // The recessed fissures travel through the adjoining courses, so
        // profiles taper out into the verge rather than ending in a stack.
        const joint=near?.43*Math.max(0,sin(13*z+t*4.2+theta))**6+.35*Math.max(0,cos(6*z-t*4.1+theta))**9:0;
        const front=edge-joint;
        const side=front< -4.25?front:-4.25+.915*Math.tanh((front+4.25)/.915)-joint*.41;
        const facet=(pitch*u+.079*z+.079*grain+.038*sin(5*z+theta+t*3))*Math.min(w,1.5);
        const y=t<0?Math.min(surface(side,along)-.55,y0-.7):y0+h*local+facet+(near?.36*z-.11*grain+.081*sin(7*z+theta+t*5.2):0);
        const col=cap&&grain>.04?[.532,.548,.296]:tone;
        row.push(vertex(point(side,y,along),col,5,exposure*shade*(1-.41*joint)));
      }
      if(strata.length){
        const prev=strata.at(-1);
        for(let i=0;i<n;i++){
          const a=(i+1)%n;
          ids.push(prev[i],row[i],row[a],row[a],prev[a],prev[i]);
        }
      }
      strata.push(row);
    }
    course(-.02,1.15,.55,0);
    for(let b=0;b<count;b++){
      const t=b/count,cap=(b+1)/count;
      const spread=1.06-.48*t*t+.098*sin(b*1.91+theta);
      const variation=.018+r()*.045;
      if(h>2.1&&b>0&&b%2===seed%2){
        const g=random(seed*233+b*17), site=strata.at(-1);
        const ix=site[Math.floor(site.length*g())]*3;
        const root=v(ctx.pos[ix],ctx.pos[ix+1]-.065,ctx.pos[ix+2]);
        for(let k=0;k<(low?5:13);k++){
          const a=tau*g(), span=.088+.19*g(), w=.033+.047*g(), tip=.06+g()*.224;
          const p=(t,q)=>shift(root,span*t*cos(a)-w*q*sin(a),t*tip,span*t*sin(a)+w*q*cos(a));
          tri(p(-.36,0),p(.54,1),p(1,0),[.49,.572,.173]);
          tri(p(-.36,0),p(.54,-1),p(1,0),[.337,.476,.129]);
        }
      }
      course(t+.008/count,spread-.078,.59,b);
      course(t+.114/count,spread+variation,.895,b);
      if(!low)course(t+.68/count,spread+.014,1,b+.4);
      course(cap-.109/count,spread-.014,1.04,b+.8);
      course(cap,spread-(b===count-1?.24:.102),1.19,b+1,b===count-1);
    }
    if(near){
      const r=random(379*seed);
      for(let j=0;j<(low?5:14);j++){
        const row=strata[Math.floor(1+r()*(strata.length-2))],i=row[Math.floor(r()*row.length)]*3;
        const root=v(ctx.pos[i],ctx.pos[i+1]-.022,ctx.pos[i+2]);
        const size=.22+.53*r(),scale=.71+r()*.39;
        for(let k=0;k<(low?6:14);k++){
          const a=k*2.399,rad=size*(.51+r()*.53);
          const leaf=(u,t)=>shift(root,rad*(u*cos(a)-t*sin(a)),rad*(1.23*u-.98*u*u+.18*t),rad*(u*sin(a)+t*cos(a)));
          tri(root,leaf(.57,.14),leaf(1,0),[.466,.544,.154],0,scale);
          tri(root,leaf(1,0),leaf(.57,-.14),[.327,.465,.112],0,scale);
        }
      }
    }
    const peak=vertex(point(x+w*bend,y0+h+.04,d),tone,5,1.15);
    const crown=strata.at(-1);
    for(let i=0;i<n;i++)ids.push(crown[i],crown[(i+1)%n],peak);
  }
  if(mark.shape==='stone'){
    // A single fault line. Long exposed beds are offset by shorter spurs,
    // not a field of isolated identical needle-shaped rocks.
    for(let i=0;i<23;i++){
      const d=95683+i*8.38+1.9*rand(),x=-8.32-1.91*sin(i*.77)-rand();
      const h=3.2+4.1*rand(), w=2.45+.66*rand(), len=3.85+2.43*rand();
      scar(x,d,w,len,h,-.18+.33*rand(),8573+i);
      scar(x+1.73,d-.96,w*.69,len*.78,h*.53,-.24,7257+i,true);
    }
    for(const [x,d,w,l,h,a,key] of [
      [-6.13,95707.7,1.65,2.35,5.28,-.03,7254],[-5.25,95709.9,1.31,1.39,3.13,.18,7218],
      [-6.54,95716.3,1.99,3.44,3.36,.24,7341],[-5.73,95733.5,1.52,3.133,3.16,-.16,7492]
    ])scar(x,d,w,l,h,a,key);
    for(let i=0;i<(low?42:97);i++){
      const d=95684+rand()*188, x=-4.07-2.42*rand(), w=.22+.64*rand();
      scar(x,d,w,1.36*w,.28+.65*w,rand()-.5,1749+i,true);
    }
  }
  // A watercourse carved into a pierced stone gallery. Construct the
  // intrados, outer course, individual keystones and the back of each arch.
  // Unlike a texture on a wall the openings remain open from either side.
  function gallery(side,start,bays,L,deck,fall,depth,openWater){
    const at=(a,y,z)=>point(side+z,deck+fall*a+y,start+a);
    const panel=(l,r,y0,y1,deep,c,k=6)=>{
      const p=(a,z,y)=>at(a,y,z*deep);
      for(const f of [-1,1]){
        quad(p(l,f,y0),p(r,f,y0),p(r,f,y1),p(l,f,y1),c,k);
        const a=f<0?l:r;
        quad(p(a,-1,y0),p(a,1,y0),p(a,1,y1),p(a,-1,y1),c,k,.83);
      }
      quad(p(l,-1,y1),p(r,-1,y1),p(r,1,y1),p(l,1,y1),c,k,1.09);
    };
    const R=L*.401,thick=.37, spring=-R-.95;
    for(let i=0;i<=bays;i++){
      const a=i*L, half=L*.5-R;
      const ground=Math.min(...[-1,1].flatMap(t=>[-1,1].map(f=>base(at(a+t*half,0,f*depth)))))-deck-fall*a-.56;
      panel(a-half,a+half,Math.min(ground,spring-1),spring+.08,depth,lime);
      panel(a-half-.14,a+half+.14,spring-.27,spring+.027,depth+.17,chalk);
      panel(a-half-.18,a+half+.18,Math.min(ground-.2,spring-1.3),spring-.63,depth+.24,slate);
      panel(a-half,a+half,spring,-.48,depth,lime);
      if(i===bays){ panel(a-half,a+half,-.5,0,depth+.12,chalk); break; }
      const m=a+L*.5,N=low?9:15;
      for(let j=0;j<N;j++){
        const step=(idx,r,z)=>at(m-r*cos(Math.PI*idx/N),spring+r*sin(Math.PI*idx/N),z);
        const light=.88+.196*rand(), key=j===(N-1)/2;
        for(const f of [-1,1]){
          const face=(k,r)=>step(k,r,f*(depth+.071+(key?.09:0)));
          const e=R+thick+(key?.084:0);
          quad(face(j,R),face(j+1,R),face(j+1,e),face(j,e),chalk,0,key?1.16:light);
          const outer=(k,r)=>step(k,r,f*depth);
          quad(outer(j,R),outer(j+1,R),at(m-R*cos(Math.PI*(j+1)/N),-.48,f*depth),at(m-R*cos(Math.PI*j/N),-.48,f*depth),lime,6,.92);
          quad(face(j,R),face(j+1,R),outer(j+1,R),outer(j,R),slate);
        }
        quad(step(j,R,-depth),step(j+1,R,-depth),step(j+1,R,depth),step(j,R,depth),slate,6,.71);
      }
      panel(a-half,a+L-half,-.51,-.28,depth+.12,slate);
      panel(a-half,a+L-half,-.28,0,depth+.22,chalk);
      for(const f of [-1,1]){
        const q=(u,y,z=0)=>at(u,y,(depth+.08+z)*f);
        quad(q(a-half,0),q(a+L-half,0),q(a+L-half,.32),q(a-half,.32),lime,6);
        rail(q(a-half,.32),q(a+L-half,.32),.127,slate);
      }
      if(openWater)quad(at(a-half,.16,-depth),at(a+L-half,.16,-depth),at(a+L-half,.16,depth),at(a-half,.16,depth),[.253,.59,.643]);
    }
  }
  // The head of the gallery terminates in a sluice, not an open trough.
  if(mark.shape==='falls'){
    const p=point(-10.9,195.8,9214.4);
    box(shift(p,0,-.28,0),2.47,.74,.34,slate,6);
    for(const f of [-1,1]){
      box(shift(p,f*.88,.24,0),.28,1.33,.37,oak,4);
      rail(shift(p,f*.85,1.54,0),shift(p,f*.76,.28,-1.12),.089,oak);
    }
    rail(shift(p,-1.18,1.56,0),shift(p,1.18,1.56,0),.114,oak);
    rail(shift(p,0,.26,.18),shift(p,0,1.77,.18),.041,iron);
  }
  if(mark.shape==='falls')gallery(-10.9,9215,6,5.9,195.8,-.041,.81,true);
  if(mark.shape==='walls')gallery(-10.7,39626,5,6.43,297.1,-.013,1.31,false);
  if(mark.shape==='bridge')gallery(-12.19,72191,4,5.3,18.7,.018,.91,false);

  // Square seaward towers with battered foot, exposed quoins, genuine open
  // belfry, timber bell frame and a hip roof. The hill must meet all four feet.
  function tower(x,d,w,h,roofed){
    const p=land(x,d-s), q=(a,b,c)=>shift(p,w*a,b,w*c);
    const bottom=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>base(q(a*.69,0,b*.69)))))-p.y-1.26;
    const body=roofed?h*.72:h*.89;
    const rim=(size,y,height,col,k=0)=>box(q(0,y,0),w*size,height,w*size,col,k);
    rim(1,bottom,body-bottom,lime,6);
    for(let i=0;i<4;i++){
      const a=tau*i/4,face=(u,y,z)=>q(u*cos(a)+z*sin(a),y,z*cos(a)-u*sin(a));
      quad(face(-.675,bottom,.675),face(.675,bottom,.675),face(.509,1.74,.509),face(-.509,1.74,.509),slate,6);
      for(let j=0;j<Math.floor(body/.526);j++){
        const y=j*.526, z=.513;
        quad(face(-z,y,z),face(j%2?-.347:-.404,y,z),face(j%2?-.347:-.404,y+.495,z),face(-z,y+.495,z),chalk,0,.871+rand()*.166);
      }
      for(const u of [-.193,.193]){
        for(const y of [.37*body,.72*body]){
          const W=w*.084;
          quad(face(u-.052,y,.506),face(u+.052,y,.506),face(u+.052,y+W*2.42,.506),face(u-.052,y+W*2.42,.506),iron,0,.56);
          rail(face(u-.097,y,.531),face(u+.097,y,.531),.093,chalk);
          rail(face(u-.073,y+W*2.42,.515),face(u+.073,y+W*2.42,.515),.062,oak);
        }
      }
      for(const u of [-.37,0,.37]){
        box(face(u,body-.62,.522),w*.124,.72,w*.119,slate,6);
        if(!roofed)box(face(u,body+.32,.501),w*.169,.765,w*.157,lime,6);
      }
      if(roofed){
        box(face(-.416,body+.28,.416),w*.173,h-body-.21,w*.173,chalk,6);
        rail(face(-.401,body+.39,.444),face(.406,body+.39,.444),.097,sea);
        rail(face(-.46,h-.12,.46),face(.46,h-.12,.46),.128,oak);
        for(const side of [-1,1])rail(face(.408*side,h-.98,.44),face(.19*side,h-.12,.44),.081,oak);
        tri(face(-.654,h,.654),face(.654,h,.654),q(0,h+w*.42,0),oxide,2);
        rail(face(-.654,h,.654),face(.654,h,.654),.095,oak);
        rail(face(-.654,h,.654),q(0,h+w*.42,0),.069,oxide);
      }
    }
    rim(1.17,body-.11,.235,slate,6);rim(1.19,body+.125,.23,chalk);
    if(roofed){
      box(q(0,h-.31,0),w*.18,.22,w*.94,oak);
      ring(q(0,h-.29,0),[[-1.53,.67],[-1.43,.67],[-1.29,.53],[-.53,.36],[-.28,.17],[0,.14]],[.533,.356,.157],0,14,0);
      ring(q(0,h+w*.41,0),[[0,.19],[.23,.16],[.67,.02]],iron,0,9,0);
    }
  }
  if(mark.shape==='lighthouse'){
    // Mooring shed and davit. The crane transfers crates directly from a
    // steep seaward ramp. The roof and timbers are visible from underneath.
    const p=land(mark.km>100?10.73:11.81,-47);
    const q=(x,y,z)=>shift(p,x,y,z);
    const feet=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>base(q(a*1.7,0,b*2.6)))))-p.y-.49;
    box(q(0,feet,0),3.66,.98-feet,5.51,slate,6);
    for(const f of [-1,1]){
      for(const z of [-2.45,0,2.45]){
        rail(q(f*1.6,.91,z),q(f*1.6,3.91,z),.114,oak);
        rail(q(f*1.64,3.78,z),q(0,4.66,z),.091,oak);
        rail(q(f*1.6,2.82,z),q(f*.82,3.83,z),.077,oak);
      }
      rail(q(f*1.68,3.82,-2.9),q(f*1.68,3.82,2.9),.122,oak);
      quad(q(0,4.85,-3),q(f*2.14,3.72,-3),q(f*2.14,3.72,3),q(0,4.85,3),oxide,2);
    }
    for(const x of [-.8,.41])for(const z of [-1.68,-.38,1.05]){
      box(q(x,.98,z),.96,.82,1.02,oak,4);
      rail(q(x-.45,1.02,z+.533),q(x+.45,1.78,z+.533),.049,lime);
    }
    rail(q(1.21,.91,2.31),q(1.21,6.39,2.31),.148,oak);
    rail(q(1.21,4.32,2.31),q(4.44,5.51,2.31),.106,oak);
    rail(q(1.21,6.32,2.31),q(4.44,5.55,2.31),.036,iron);
    rail(q(4.35,5.51,2.31),q(4.35,3.96,2.31),.032,iron);
    ring(q(4.35,3.89,2.31),[[-.13,.09],[0,.18],[.17,.096]],oak,4,8,0);
  }
  if(mark.shape==='walls')tower(-10.7,39661.2,5.2,11.7,false);
  if(mark.shape==='farms')tower(-21.9,50733,4.72,10.55,true);
  if(mark.shape==='harbour'){
    if(mark.km<50)tower(18.2,18532,5.64,11.42,false);
    else tower(19.31,84839,4.62,8.2,true);
  }
  if(mark.shape==='mills')tower(-20.2,29153,4.47,7.87,false);
}
