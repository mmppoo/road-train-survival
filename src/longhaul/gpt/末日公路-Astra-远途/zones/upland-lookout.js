// High moor late waystop: local curated geological/roadside cut, not a
// recurring prefab. Existing rendered terrain is the anchor for every foot.
const tau=Math.PI*2, mix=(a,b,t)=>a+(b-a)*t;
export function* uplandLookout({T,group,a,mat,ground,road,widthAt,start,length,low,regions,hash,random,builder,boulder,repeat,leeHeath}){
  const station=103753, span=station-start;
  if(span<39||span+79>length)return;
  const F=random(hash(0x13b1d970)),g=(v,x,h=0)=>ground(span+v,x,h);
  const qt=(p,x,y,z)=>new T.Vector3(p.x+x,p.y+y,p.z+z);
  const stony=[.334,.336,.312],dense=[.476,.402,.327],fossil=[.653,.572,.418],lichen=[.460,.491,.293];
  const oak=[.405,.292,.174],patina=[.305,.321,.306],verdigris=[.388,.477,.428];
  const tint=(c,s)=>c.map(x=>x*s);
  // Left spur slowly climbs out of the turf; the cambered pieces are
  // triangulated from actual curbside terrain rather than floating steps.
  const way=j=>{const f=j/16;return [-30.5+53.3*f,-8.4-14.7*f+.93*Math.sin(5.7*f)];};
  for(let j=0;j<17;j++){
    if(j===7)yield;
    if(j<5||j===7||j===10||j===11||j===14)continue;
    const [d,x0]=way(j),x=x0+.64*(F()-.5),edge=widthAt(span+d);
    if(Math.abs(x)<edge+2.15)continue;
    const h=-.018+.056*F(),s=F()-.5,dx=.31+.35*F(),dz=.24+.28*F();
    const foot=[g(d-dz,x-dx,h),g(d-dz*.91,x+dx,h),g(d+dz*(.71+s),x+.91*dx,h),g(d+dz,x-dx*.91,h)];
    const c=tint(j%6===1?lichen:(j%3===0?stony:dense),.88+.19*F());
    a.quad(...foot,c,0);
    for(let i=0;i<4;i++){
      const p=foot[i],q=foot[(i+1)%4];
      a.quad(q,p,qt(p,0,-.16,0),qt(q,0,-.18,0),tint(c,.714),0);
    }
  }
  // Broken-height locally sourced slate wall. Real offset courses expose
  // darker interior at the gaps; no plastered rectangular facing.
  const [last,lastX]=way(16);
  const wallCount=low?18:24;
  for(let i=0;i<wallCount;i++){
    if(i%8===7)yield;
    const s=i/(wallCount-1),d=last-4.2+13.2*s,x=lastX-2.35-3.6*Math.sin(s*2.13);
    if(i===3||i===15)continue;
    const r=.33+.57*F(),h=.54+.24*Math.cos(s*4.2)+.17*F();
    const q=g(d,x,-.21),sel=F();
    const c=sel>.71?dense:sel>.4?stony:tint(stony,.815);
    boulder(T,a,q,r,h,.52+.39*F(),tint(c,.84+.33*F()),F,null,.42+.53*F());
    const top=g(d+.018,x-.07,.31+.029*F());
    if(i>1&&i<wallCount-3&&F()>.23)boulder(T,a,top,r*.78,.23+.20*F(),.36+.25*F(),fossil,F, i%4===1?lichen:null);
  }
  // A low bent guard and a survey plate under an actual lee wall. It is
  // visually a stop built for the high weather, not a landmark theme park.
  const p=g(last+.7,lastX-.69,-.11);
  const L=g(last-1.25,lastX-.96,-.18),R=g(last+1.31,lastX-1.19,-.18);
  a.beam(L,qt(p,-.14,.89,1.22),.142,.139,oak,1);
  a.beam(R,qt(p,-.22,.79,-1.17),.154,.129,tint(oak,.88),1);
  a.beam(qt(p,-.22,.76,-1.19),qt(p,-.12,.88,1.27),.193,.189,tint(oak,.91),1);
  for(let i=0;i<3;i++)a.beam(qt(p,-.01,.511,-1.05+i*.997),qt(p,-.44,.57,-1.12+i*.997),.16,.053,tint(oak,.92+i*.053),1);
  a.beam(qt(p,1.01,.05,-.94),qt(p,1.02,1.82,-.93),.114,.096,patina,5);
  a.box(qt(p,1.02,1.69,-.894),.544,.379,.074,verdigris,5);
  for(let i=0;i<3;i++)a.beam(qt(p,.806,1.58+i*.079,-.846),qt(p,1.229,1.58+i*.073,-.846),.020,.015,fossil,5);
  yield;
  // Root the smaller sheared toes on the low side of the slope. Reverse
  // slanted cuts can expose a little broken edge, not a sequence of large
  // planar faces pasted over the existing dark rock.
  for(let k=0;k<3;k++){
    const base=-22.4+k*14.4;
    for(let j=0;j<(low?4:6);j++){
      const v=base+(j-2)*2.97+(F()-.5)*1.77,w=widthAt(span+v),side=w+3.5+1.7*k+F()*1.6;
      const r=.29+.68*F()**1.67;
      const A=g(v-1.2,side),B=g(v+1.2,side),L=g(v,side-.6),R=g(v,side+.6);
      const cut=Math.min(A.y,B.y,L.y,R.y);
      const foot=g(v,side,-.16);foot.y=Math.min(foot.y,cut-r*.025);
      boulder(T,a,foot,r,.18+.41*r,.36+.52*r,tint(stony,.894+.21*F()),F,j%4===2?lichen:null,.46+.74*F());
      if(j%3===0){const q=g(v+.31,side+.48,-.27);boulder(T,a,q,r*.62,r*.139,.52*r,tint(dense,.78+.18*F()),F,null,.39);}
    }
    yield;
  }
  // Wind-tilted low flowers cluster in sheltered fracture margins only.
  const petals=[[],[]];
  for(let i=0;i<(low?23:39);i++){
    const lane=F()<.52?-1:1,d=-28+57.9*F(),x=lane<0?-8.6-.26*(d+28)-2.91*F():widthAt(span+d)+3.7+4.1*F();
    const root=g(d,x,-.087),h=.53+.75*F()**1.61;
    petals[i%2].push([root,h*.9,h,h*.79, F()*tau,-.23+F()*.18]);
  }
  for(let i=0;i<2;i++)repeat(T,group,leeHeath(T,F,i===0,low),mat,petals[i]);
  regions.push([span+last-.6,lastX-2.71,2.8,6.9,.31,-.39]);
}
