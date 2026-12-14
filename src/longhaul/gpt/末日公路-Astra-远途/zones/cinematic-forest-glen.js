import {TAU,hash,random,smooth,clamp,shade,elevationArt} from './upland.js';

const bed=(s,a,b,c,d)=>smooth(a,b,s)*(1-smooth(c,d,s));
const barks=[[.218,.148,.101],[.341,.229,.150],[.364,.254,.169]];
const wet=[.297,.392,.200],tip=[.428,.506,.235],root=[.258,.198,.130],sap=[.625,.382,.198];
export const glenArcs=Object.freeze([55385,56250]);
export function glenStage(s){return bed(s,55394,55592,55938,56242);}
const opening=s=>bed(s,55742,55796,55932,56028);
export function glenTerrain({s,x,edge,noise,current=0}){
  if(s<55385||s>56250||edge<1.64||Math.abs(x)<6.1)return 0;
  if(x<0){
    // The first old-growth trunks keep the left wall and actual skyline.
    // A low knuckled heel at their roots adds near parallax, no cleared bank.
    const roll=(.44+.32*Math.sin(s*.0288+x*.43)+.19*noise(s+x*.89,47,3711))
      *Math.exp(-(((x+10.5)/4.21)**2));
    return glenStage(s)*smooth(1.64,3.32,edge)*roll;
  }
  if(x>51)return 0;
  const f=opening(s)*smooth(2.21,6.08,edge)*(1-smooth(36,51,x));
  const flat=Math.exp(-(((x-15.56)/10.29)**2));
  const undulate=.28+.89*Math.sin(s*.0361+x*.12)+.64*noise(s+x*.71,89,6579);
  const seat=-.31+.083*(x-8)+undulate;
  return f*flat*(seat-current)*.55;
}
// Preserve the close boles and left canopy. A few taller trees in the
// naturally descending right ravine yield an actual light window.
export function keepGlenLight(s,x,h){
  return x>15.1&&x<44.25&&h>22.1&&opening(s)*
    smooth(15.1,19.4,x)*(1-smooth(31.1,44.25,x))*(.78+.22*Math.sin(s*.112+x*.89))>.53;
}

const earth=[.272,.232,.143];
function fallenCedar(T,b,fit,widthAt,u,side,seed,low,shadows){
  const r=random(hash(seed)),span=24.9,H=low?12:19,N=low?11:18;
  const rows=[],axis=[];
  for(let j=0;j<=H;j++){
    const t=j/H,d=u+span*t,late=side*(12.36+10.17*t+2.12*Math.sin(t*2.31));
    const x=side*Math.max(widthAt(d)+3.83,Math.abs(late));
    const p=fit(d,x,0),radius=(1.48-.77*t)*(.95+.092*Math.sin(t*12.44));
    p.y+=radius*(.56+.20*Math.sin(Math.PI*t))-.16;
    axis.push(p);
    const A=new T.Vector3(.891,.05+Math.sin(t*11.64)*.04,-.454),ring=[];
    for(let k=0;k<N;k++){
      const a=k*TAU/N+.148*t,rib=.86+.16*Math.sin(k*3.1+t*3.)+.094*r();
      const bend=radius*rib,drop=(j===0?.26*Math.sin(k*2.16):j===H?.158*Math.cos(k*3.15):.06*Math.sin(k*7.6+t*8.));
      ring.push(b.vec(p.x+bend*Math.cos(a)*A.x,p.y+bend*Math.sin(a),p.z+bend*Math.cos(a)*A.z+drop));
    }
    if(j)for(let k=0;k<N;k++){
      const m=(k+1)%N,sun=(rows[j-1][k].y+ring[k].y)*.5-p.y;
      const mossy=sun>radius*.3&&r()<.42;
      const c=shade(mossy?wet:barks[k%3],.86+.18*Math.sin(j*.73+k*1.6)+.19*r());
      b.quad(rows[j-1][k],ring[k],ring[m],rows[j-1][m],c,mossy?2:1,.89+.142*r());
      if(!low&&j>2&&j<H&&k%4===2&&sun>0){
        const a=rows[j-1][k].clone().lerp(rows[j-1][m],.46),d=ring[k].clone().lerp(ring[m],.42);
        a.y+=.018;d.y+=.024;
        b.beam(a,d,.032,.034,shade(barks[0],.84+.39*r()),1);
      }
    }
    rows.push(ring);
    if(j%4===0)shadows.push([d,x,radius*1.11,radius*1.76,.37,.21]);
  }
  for(const at of [0,H]){
    const P=rows[at],C=axis[at].clone(),J=low?4:6;
    C.z-=at===0?.14:-.12;
    let prev=P;
    for(let k=1;k<=J;k++){
      const t=1-k/(J+1),ring=P.map((q,i)=>{
        const v=C.clone().lerp(q,t);
        v.z+=(Math.sin(i*4.84+k*.89)*.105+.042*k)*(at===0?-1:1);
        return v;
      });
      for(let i=0;i<N;i++){
        const j=(i+1)%N,col=k%2?shade(sap,.67+.19*r()):shade(barks[2],.81+.24*r());
        b.quad(prev[i],ring[i],ring[j],prev[j],col,1);
      }
      prev=ring;
    }
    for(let i=0;i<N;i++)b.tri(prev[i],C,prev[(i+1)%N],sap,1);
  }
  for(let i=1;i<=3;i++){
    const at=Math.min(H-1,Math.round(H*(.23+.158*i))),p=axis[at],ang=.91+i*1.91+r()*.5;
    const q=b.vec(p.x+Math.cos(ang)*(1.71+i*.56),p.y+.94+i*.29,p.z+Math.sin(ang)*(2.21+i*.38));
    const v=p.clone().lerp(q,.53);v.y+=.41;
    b.beam(p,v,.71-.13*i,.602-.10*i,barks[1],1);
    b.beam(v,q,.49-.10*i,.411-.092*i,barks[0],1);
  }
}
function rothumock(T,b,fit,widthAt,u,x,rng,low){
  const base=fit(u,x,-.05),n=low?4:6,a0=rng()*TAU;
  for(let j=0;j<n;j++){
    const a=a0+j*TAU/n+.29*rng(),R=.62+1.24*rng(),Y=.63+.94*rng();
    let prev=null;
    for(let k=0;k<=5;k++){
      const f=k/5,s=R*f,uk=u+Math.sin(a)*s,xk=x+Math.cos(a)*s;
      const mid=fit(uk,Math.sign(x)*Math.max(widthAt(uk)+.92,Math.abs(xk)),0);
      const mound=(.067+.39*Math.sin(Math.PI*f))*(1.-.64*f);
      const X=b.vec(mid.x-.19*Math.sin(a)*(1-.58*f),mid.y+mound,mid.z+.19*Math.cos(a)*(1-.58*f));
      const W=b.vec(mid.x+.21*Math.sin(a)*(1-.58*f),mid.y+.23*mound,mid.z-.19*Math.cos(a)*(1-.58*f));
      if(prev)b.quad(prev[0],X,W,prev[1],shade(wet,.76+.3*rng()),2);
      prev=[X,W];
      if(k===1||k===3){
        const P=mid.clone();P.y+=.08;
        for(let i=0;i<(low?3:5);i++){
          const angle=a+i*1.86+.47*rng(),t=.53+.53*rng(),len=Y*t;
          const tipAt=b.vec(P.x+len*Math.cos(angle),P.y+.23+.28*t,P.z+len*Math.sin(angle));
          const half=P.clone().lerp(tipAt,.55);half.y+=.28*len;
          const width=(.091+.06*rng())*len;
          for(let q=1;q<=4;q++){
            const f=q*.17,V=P.clone().lerp(half,f*1.16),W=half.clone().lerp(tipAt,f*.5),T=V.clone().lerp(W,.45);
            b.tri(V,T,b.vec(T.x-Math.sin(angle)*width,T.y+.043,T.z+Math.cos(angle)*width),shade(wet,.85+.41*rng()),2);
            b.tri(V,b.vec(T.x+Math.sin(angle)*width,T.y+.061,T.z-Math.cos(angle)*width),T,shade(tip,.76+.33*rng()),2);
          }
        }
      }
    }
  }
}
export function* dressGlen({THREE:T,group,b,fit,widthAt,start,length,low,seed,shadows,clock}){
  if(start+length<glenArcs[0]||start>glenArcs[1])return;
  const u=55831.46-start,rand=random(hash(seed^44516730));
  if(u>2&&u<length-32){
    const first=b.count;
    fallenCedar(T,b,fit,widthAt,u,+1,seed^3845383,low,shadows);
    group.userData.glenCedar=[start+u,start+u+24.9];
    group.userData.glenCedarTriangles=[first,b.count];
    yield;
  }
  // Irregular broken floor composition: clusters follow the outboard
  // soil contour and nurse-log line rather than dotting the lane.
  const coords=[
    [55494,-9.51],[55509,-14.47],[55574,-12.65],[55602,-13.25],
    [55661,-16.67],[55682,-8.31],[55690,-18.5],[55710,-15.8],
    [55769,8.17],[55783,9.62],[55794,12.64],[55804,9.04],
    [55814,7.12],[55825,8.98],[55830,14.15],[55837,8.81],
    [55841,11.18],[55849,15.86],[55855,8.34],[55863,9.95],
    [55872,12.42],[55881,18.1],[55899,9.64],[55909,12.63],
    [55935,11.54],[55977,-11.23],[56032,11.17],[56065,-13.74]
  ];
  for(const [s,x] of coords)if(s-start>1.98&&s-start<length-2.9){
    rothumock(T,b,fit,widthAt,s-start,x,rand,low);yield;
  }
  const cut=[
    [55796.03,9.22,1.57,.64],[55811.71,10.56,2.1,.78],
    [55825.11,7.88,1.17,.551],[55876.29,10.75,1.65,.76],
  ];
  for(const [s,x,r,h] of cut)if(s-start>4&&s-start<length-4){
    chipSlate(T,b,fit,widthAt,s-start,x,r,h,rand,low);
    shadows.push([s-start,x,r*1.19,r*1.32,.321,.23]);yield;
  }
  glenFogFabric(T,group,fit,start,length,low,clock);
}
function chipSlate(T,b,fit,widthAt,u,x,r,h,rng,low){
  const n=low?7:11,rows=[],a0=rng()*TAU;
  const shape=Array.from({length:n},(_,i)=>.66+.41*rng()+.12*Math.sin(i*1.83));
  for(let j=0;j<5;j++){
    const ring=[],L=[.63,1.,1.08,.791,.463][j];
    for(let k=0;k<n;k++){
      const a=a0+k*TAU/n+.081*j,r0=shape[k]*L*r;
      const S=u+.81*r0*Math.cos(a),X=Math.max(widthAt(S)+.93,x+r0*Math.sin(a));
      const y=[-.18,.08,.38,.72,1.09][j]*h+.059*Math.cos(k*2.7);
      ring.push(fit(S,X,y));
    }
    rows.push(ring);
    if(j)for(let k=0;k<n;k++){
      const l=(k+1)%n,c=shade(j>2&&k%3!==0?[.319,.386,.262]:[.323,.334,.303],.80+.307*rng());
      b.quad(rows[j-1][k],rows[j][k],rows[j][l],rows[j-1][l],c,j>2?2:0);
    }
  }
  const top=rows.at(-1),C=fit(u+.05,x+.05,h*1.11);
  for(let k=0;k<n;k++)b.tri(top[k],C,top[(k+1)%n],shade([.347,.416,.274],.84+.27*rng()),2);
}
function glenFogFabric(T,group,fit,start,length,low,clock){
  const land=[[55584,-19.72,19.7,5.4],[55655,-19.43,21.9,6.6],
   [55752,14.12,25.6,6.2],[55798,13.41,21.9,6.1],[55828,12.4,27.81,8.6],
   [55875,17.33,27.6,8.9],[55932,24.8,29.3,9.4],[55991,20.4,29.2,8.8],
   [56037,24.6,21.4,7.8],[56099,-21.4,25.5,9.7]];
  const G=new T.BufferGeometry(),p=[],uv=[],meta=[],idx=[];
  for(let i=0;i<land.length;i++){
    const [s,x,span,w]=land[i],u=s-start;
    if(u<0||u>=length)continue;
    for(let b=0;b<(low?1:2);b++){
      const n=low?4:6,base=p.length/3;
      for(let j=0;j<=n;j++){
        const f=j/n,k=2*f-1,v=u+k*span*.5,side=x+(b-.38)*2.36+.173*k*w,lo=fit(v,side,.27);
        for(const t of [0,1]){
          const h=.08+(.9+.34*b)*t+Math.sin(f*Math.PI)*.54;
          p.push(lo.x+.71*t-.31*k,lo.y+h,lo.z);
          uv.push(f,t);meta.push(s+i*68.91,.56+.13*b);
        }
        if(j){const o=base+j*2;idx.push(o-2,o,o+1,o-2,o+1,o-1);}
      }
    }
  }
  if(!idx.length)return;
  G.setAttribute('position',new T.Float32BufferAttribute(p,3));
  G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setAttribute('meta',new T.Float32BufferAttribute(meta,2));G.setIndex(idx);
  const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,uniforms:{stamp:clock},
    vertexShader:`attribute vec2 meta;uniform float stamp;varying vec2 tc,loc;varying float depth;
      void main(){vec3 p=position;float phase=meta.x*.184;tc=uv;loc=meta;
        p.x+=1.3*sin(stamp*.196+phase)+.43*sin(stamp*.278+phase+uv.x*9.);
        p.y+=.29*sin(stamp*.341+phase+uv.x*6.);
        vec4 r=modelViewMatrix*vec4(p,1.);depth=-r.z;gl_Position=projectionMatrix*r;}`,
    fragmentShader:`${elevationArt}
      uniform float stamp;varying vec2 tc,loc;varying float depth;
      void main(){
        vec2 uv=vec2(tc.x,tc.y-.09*sin(stamp*.348+tc.x*5.+loc.x*.3));
        float e=length((uv-.5)*vec2(1.19,2.04));
        float grain=fb(vec2(uv.x*5.78-.17*stamp,uv.y*1.94+.5*cos(loc.x)));
        float a=(1.-smoothstep(.083,1.01,e))*smoothstep(.177,.731,grain)*loc.y;
        a*=smoothstep(4.,11.,depth)*(1.-smoothstep(75.,151.,depth));
        gl_FragColor=vec4(.635,.741,.701,a*.47);
      }`});
  const o=new T.Mesh(G,m);o.name='runoff glade ground mist';o.renderOrder=9;group.add(o);
}
// These openings are picked alongside real lowered canopy zones. The
// shared renderer creates the paths; the forest supplies their 3D geometry.
export function glenLightPaths({s,ground,artLighting,low,emit}){
  if(s<55497||s>56095)return;
  const slots=[[55823,10.41,32.1,2.98,.263],[55893,14.02,44.6,3.97,.283],[55944,18.11,35.1,3.14,.176]];
  const ready=slots.filter(a=>a[0]>s-5&&a[0]<s+154).slice(0,low?1:2);
  for(const [at,x,len,r,base] of ready){
    const to=ground(at,x,1.48),from=to.clone();
    const key=artLighting?.keyDir;
    const K=key?.isVector3?key.clone().normalize():from.clone().set(.448,.304,-.821);
    from.addScaledVector(K,len);
    const a=base*smooth(at-139,at-90,s)*(1-smooth(at+1,at+12,s));
    if(a>.005)emit({from,to,radius:[.49,r],color:[1,.847,.593],density:a,aspect:.81});
  }
}
