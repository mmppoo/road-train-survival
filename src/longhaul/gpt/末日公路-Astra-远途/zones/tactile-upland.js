// Weather-side post cottage. Metres throughout; no hull or decal covering
// the keyed joints. Tile lips, apertures, foundation, and runoff all seat.
import {fieldAssembler} from './highland-field-geometry.js';
import {random,hash} from '../world-route.js';
const {min,max,sin,cos,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const heroMats=new WeakMap();
function tinted(ctx,stock){
 if(heroMats.has(stock))return heroMats.get(stock);
 const specs={
   wood:[0xa68260,0xcaa881,.78],
   shutter:[0x7f9c91,0x9cbeab,.61],
   roof:[0xbd643c,0xc38354,.46]
 };
 const out={...stock};
 for(const [kind,[color,fill,power]] of Object.entries(specs)){
   const m=stock[kind].clone();
   m.color.setHex(color);m.emissive.setHex(fill);m.emissiveIntensity=power;
   m.emissiveMap=m.map;m.side=ctx.THREE.DoubleSide;
   if(kind==='roof')m.vertexColors=true;
   out[kind]=ctx.atlasShade?ctx.atlasShade(m,.847):m;
 }
 heroMats.set(stock,out);
 return out;
}

export function* croft7460(ctx,stock){
 const {THREE:T,start,length:L,road,ground:G,group,low,a}=ctx,u=7460-start;
 if(u<0||u>=L)return;
 stock=tinted(ctx,stock);
 const w=5.88,d=7.36,h=3.18,A=w*.5,B=d*.5,roof=1.99;
 const yaw=.674,C=cos(yaw),S=sin(yaw),r=random(hash(7460)),o=road(u,-14.5);
 const p=(x,y,z)=>a.vec(o.x+C*x+S*z,o.y+y,o.z-S*x+C*z);
 const g=(x,z,h=0)=>{const P=p(x,0,z),u=-P.z;return G(u,P.x-road(u).x,h);};
 const bed=[[-A,-B],[A,-B],[A,B],[-A,B]].map(([x,z])=>g(x,z).y);
 o.y=max(...bed)+.21;const foot=min(...bed)-o.y-.485;
 const stone=fieldAssembler(T),mortar=fieldAssembler(T),pine=fieldAssembler(T),washed=fieldAssembler(T),tiles=fieldAssembler(T);
 const steel=[.36,.401,.415],oldBrass=[.709,.575,.274],pitch=[.225,.224,.192],amber=[.284,.411,.463];
 const paint=[];
 const faces=[
  {n:2*B,M:(s,y,k)=>p(A+k,y,B-s),door:null,windows:[[.87,2.14,1.0,2.13],[4.64,5.96,1.12,2.26]]},
  {n:2*A,M:(s,y,k)=>p(s-A,y,B+k),door:[2.18,3.52,.033,2.13],windows:[[.48,1.69,1.08,2.17],[4.12,5.32,1.08,2.17]]},
  {n:2*B,M:(s,y,k)=>p(-A-k,y,s-B),door:null,windows:[[2.95,4.31,1.06,2.17]]},
  {n:2*A,M:(s,y,k)=>p(A-s,y,-B-k),door:null,windows:[[2.16,3.35,1.28,2.23]]},
 ];
 function camber(M,s,x,y,w,t){
   const V=(l,h,k)=>M(s+l,y+h,k);
   a.quad(V(-x,0,-.099),V(x,0,-.099),V(x,w,-.099),V(-x,w,-.099),t,5);
 }
 function quoins(M,span,L,H,j){
   const N=[0,2,3,5,6,7], col=j%3===0?[.599,.575,.529]:[.514,.497,.444];
   for(const t of [0,span-.48]){
     const b=.28+.14*r();
     const P=[M(t,L+.036,.036),M(t+b-.032,L+.019,.045),M(t+b,L+.047,.055),M(t+b,H-.036,.084),M(t+b-.059,H-.032,.093),M(t,H-.038,.049)];
     for(let k=1;k<N.length-1;k++)a.tri(P[0],P[k],P[k+1],col,0,.79+.2*r());
   }
 }
 function stoneCourse(M,x0,x1,y0,y1,idx){
   for(let t=x0;t<x1-.019;){
    const q=min(x1,t+(idx<2?.49:.37)+r()*(idx<2?.55:.49)),n=r();
    if(q-t<.06)break;
    const left=t+.012+r()*.017,right=q-.014-r()*.024,bottom=y0+.026+r()*.026,up=y1-.019-r()*.029;
    const u0=.022+.072*r(),u1=.033+.07*r(),p0=.017+.035*r();
    const inset=min((right-left)*.26,.058+.045*r());
    const P=[M(left+inset,bottom,.016+u0),M(right-inset,bottom-.005,.019+u1),M(right,bottom+.051,.015+u0),M(right,up-.032,.027+u1),M(right-inset,up,.014+u0),M(left+inset,up+.004,.028+u1),M(left,up-.037,.022+u0),M(left,bottom+.032,.021+u1)];
    const mid=M(mix(left,right,.39+.19*r()),mix(bottom,up,.41+.13*r()),.105+max(u0,u1));
    const back=[M(left,bottom,-.085),M(right,bottom,-.085),M(right,up,-.085),M(left,up,-.085)];
    const tu=2.31*r(),tv=2.19*r(),m=[tu+(right-left)*.51,tv+(up-bottom)*.4];
    const uv=[[.10,0],[.84,0],[1,.18],[1,.86],[.87,1],[.12,1],[0,.86],[0,.16]].map(([x,y])=>[tu+x*(right-left),tv+y*(up-bottom)]);
    for(let i=0;i<8;i++){const j=(i+1)%8;stone.tri(P[i],P[j],mid,[uv[i],uv[j],m]);}
    stone.quad(P[0],P[7],back[3],back[0]);stone.quad(P[3],P[4],back[3],back[2]);stone.quad(P[3],P[2],back[1],back[2]);
    if(idx<3&&n<.32){
     const col=n<.17?[.425,.426,.267]:[.538,.526,.373];
     a.tri(M(left+inset,bottom+.018,p0+u0),mid,M(t+.177,bottom+.045,p0+u0),col,0);
    }
    t=q;
   }
 }
 for(const {n,M,door,windows} of faces){
   const holes=[...windows,...(door?[door]:[])],y=[foot,-.31,.105,.46,.77,.98,1.16,1.43,1.69,1.98,2.21,2.42,2.68,2.9,h].sort((a,b)=>a-b);
   const breaks=[...new Set(y.concat(holes.flatMap(h=>[h[2],h[3]])))].sort((a,b)=>a-b);
   for(let i=1;i<breaks.length;i++){
     const lo=breaks[i-1],hi=breaks[i],level=(lo+hi)*.5;
     if(hi-lo<.043)continue;
     let current=0;
     for(const [x0,x1,v0,v1] of holes.filter(q=>level>=q[2]&&level<=q[3]).sort((a,b)=>a[0]-b[0])){
        patch(current,x0);current=x1;
     }
     patch(current,n);
     function patch(a,b){if(b-a<.06)return;
       mortar.quad(M(a,lo,-.088),M(b,lo,-.088),M(b,hi,-.088),M(a,hi,-.088));
       stoneCourse(M,a,b,lo,hi,i);
     }
     if(i%3===0&&lo>.04)quoins(M,n,lo,hi,i);
   }
   for(const [x0,x1,y0,y1] of holes){
     const doorish=y0<.16,k=.25,right=x1-.1;
     for(const x of [x0,x1])stone.quad(M(x,y0,.105),M(x,y1,.105),M(x,y1,-k),M(x,y0,-k));
     for(const y of [y0,y1])stone.quad(M(x0,y,.106),M(x1,y,.106),M(x1,y,-k),M(x0,y,-k));
     const at=(x,y,d=-.21)=>M(x,y,d);
     for(const X of [x0-.025,x1+.024]){
       pine.block(at(X,y0-.062,.08),at(X,y1+.043,.08),.128,.15,1.4);
       washed.block(at(X,y0,-.17),at(X,y1,-.17),.091,.095);
     }
     stone.block(at(x0-.17,y1+.073,.06),at(x1+.19,y1+.073,.06),.21,.259);
     if(doorish){
       a.quad(at(x0,y0,-.384),at(x1,y0,-.384),at(x1,y1,-.384),at(x0,y1,-.384),pitch,5);
       for(let j=0;j<7;j++){
         const P=mix(x0+.095,x1-.095,j/6);
         pine.block(at(P,y0+.052,-.346),at(P,y1-.084,-.346),.166-.012*r(),.057,.9);
       }
       for(const Y of [.32,1.59])washed.block(at(x0+.05,Y,-.294),at(x1-.04,Y,-.294),.116,.053);
       for(const Y of [.38,1.57]){
         a.beam(at(x0+.012,Y,-.25),at(x0+.477,Y,-.25),.046,.086,steel,5);
         for(const X of [x0+.077,x0+.363])a.box(at(X,Y,-.201),.035,.031,.033,oldBrass,5);
       }
       a.box(at(right-.17,1.039,-.266),.133,.243,.059,steel,5);
       a.beam(at(right-.22,1.082,-.19),at(right-.039,1.073,-.19),.061,.061,oldBrass,5);
       a.box(at((x0+x1)*.5,y1-.211,-.227),.166,.104,.039,[.744,.658,.494],5);
       a.box(at(right-.165,.984,-.231),.034,.056,.018,pitch,5);
       for(let j=0;j<3;j++){
         const z=.15+j*.25,low=y0-.147-j*.075;
         stone.block(at(x0-.24,low,z),at(x1+.31,low,z),.373,.156);
       }
     }else{
       const m=(x0+x1)*.5,y=(y0+y1)*.5;
       for(const Y of [y0+.048,y,y1-.035])pine.block(at(x0+.03,Y,-.162),at(x1-.04,Y,-.162),.08,.071);
       pine.block(at(m,y0,-.151),at(m,y1,-.151),.066,.059);
       for(const [l,q,f] of [[x0+.05,m-.041,1],[m+.04,x1-.05,.8]])for(const Y of [y0,y]){
         const t=Y+(y1-y0)*.5;
         a.quad(at(l,Y+.05,-.214),at(q,Y+.05,-.214),at(q,t-.05,-.214),at(l,t-.05,-.214),amber.map(v=>v*f),5);
         a.quad(at(l+.041,Y+.26,-.203),at(q-.05,t-.12,-.203),at(q-.05,t-.051,-.203),at(l+.041,Y+.32,-.203),[.474,.564,.548],5);
       }
       stone.block(at(x0-.19,y0+.016,.08),at(x1+.174,y0+.016,.08),.46,.12);
       for(const d of [-1,1]){
        const R=d<0?x0:x1;
        for(let j=0;j<4;j++){
         const z=.137+(j*.04),X=R+d*(.083+j*.122);
         washed.block(at(X,y0+.076,z),at(X,y1-.057,z+.041),.118,.047);
        }
        for(const Y of [y0+.249,y1-.241]){
         a.beam(at(R+d*.088,Y,.151),at(R+d*.51,Y,.351),.054,.056,steel,5);
         for(const E of [.101,.39])a.box(at(R+d*E,Y,.19+.37*E),.036,.037,.029,steel,5);
        }
        a.beam(at(R+d*.13,y0+.49,.19),at(R+d*.235,y0+.49,.192),.045,.061,oldBrass,5);
       }
     }
   }
   for(const T of [1,3])if(faces[T].M===M){
     // Lapped gable boards with sawn end grain and a recessed triangular attic vent.
     for(let j=0;j<12;j++){
       const f=j/12,y=h+roof*f,v=h+roof*(j+1)/12,r=A*(1-f),q=A*(1-(j+1)/12);
       pine.quad(M(A-r,y,.042),M(A+r,y,.042),M(A+q,v,.018),M(A-q,v,.018),[[0,0],[2*r,0],[2*r,.19],[0,.19]]);
       pine.quad(M(A-r,y,.042),M(A+r,y,.042),M(A+r,y-.037,.019),M(A-r,y-.037,.019));
     }
     camber(M,A,h+.298,.423,.615,pitch);
     a.box(M(A,h+.594,.047),.901,.632,.089,pitch,5);
     washed.block(M(A-.443,h+.25,.116),M(A+.443,h+.25,.116),.086,.065);
     for(let j=0;j<5;j++)washed.block(M(A-.423,h+.339+.1*j,.105),M(A+.423,h+.339+.1*j,.122),.067,.053);
   }
   yield;
 }

 // Tile laps step downslope by 165 mm. Three profile stations and cambered
 // side locks keep discrete terracotta lips in the oblique road-level view.
 for(const side of [-1,1]){
   const X=A+.344,Z=B+.423, roofAt=(x,z,b=0)=>p(side*x,h+roof*(1-x/(A+.09))+b,z);
   const ns=low?15:19,nr=low?22:30;
   for(let i=0;i<ns;i++){
     const x=X*(i-.053)/ns,dx=X*1.49/ns;
     for(let row=-1;row<nr;row++){
       const k=mix(-Z,Z,(row+(i%2)*.5)/nr),span=2*Z/nr;
       const L=max(-Z,k+.015),R=min(Z,k+span-.013),tip=min(X+.026,x+dx);
       if(R-L<.08)continue;
       const mid=(L+R)*.5,H=.036+.017*r(),fall=r()>.977?-.019*r():0,uvx=r()*.58,uvy=r()*.53;
       function tileP(t,z,d=0){
         const ring=min(1,Math.abs(z-mid)/(span*.53));
         const lap=.067*min(1,max(0,(t-x)/(tip-x)));
         return roofAt(t,z,H*(1-ring*ring)-.023*ring+lap+fall+d);
       }
       const n=min(tip,x+dx*.54),b=tip-.035*r();
       const A=tileP(x,L),B=tileP(x,mid),C=tileP(x,R),D=tileP(n,L),E=tileP(n,mid),F=tileP(n,R);
       const G=tileP(tip,L+.015),Hh=tileP(b,mid),I=tileP(tip,R-.015);
       const uv=(u,v)=>[uvx+u*.48,uvy+v*.33];
       tiles.quad(A,B,E,D,[uv(0,0),uv(.5,0),uv(.5,.56),uv(0,.56)]);
       tiles.quad(B,C,F,E,[uv(.5,0),uv(1,0),uv(1,.56),uv(.5,.56)]);
       tiles.quad(D,E,Hh,G,[uv(0,.56),uv(.5,.56),uv(.5,1),uv(0,1)]);
       tiles.quad(E,F,I,Hh,[uv(.5,.56),uv(1,.56),uv(1,1),uv(.5,1)]);
       tiles.quad(G,Hh,tileP(b,mid,-.036),tileP(tip,L+.015,-.047));
       tiles.quad(Hh,I,tileP(tip,R-.015,-.043),tileP(b,mid,-.036));
       const temp=.79+.21*r(),dry=r()>.89;
       for(let v=0;v<24;v++){
         const k=(v>=16?.71:1)*temp*(v%4===1?.95:1);
         paint.push(k*(dry?.9:1),k*(dry?.98:.91),k*(dry?1.:.83));
       }
     }
     if(i%6===0)yield;
   }
   for(const z of [-Z,Z]){
     pine.block(roofAt(0,z,-.123),roofAt(X+.034,z,-.135),.078,.281);
     washed.block(roofAt(.02,z*1.009,-.205),roofAt(X+.06,z*1.009,-.207),.083,.063);
     for(let j=0;j<11;j++)a.box(roofAt(j*.29,z*1.013,-.216),.049,.038,.05,steel,5);
   }
   pine.block(roofAt(X,-Z,-.148),roofAt(X,Z,-.148),.143,.242);
   for(let j=0;j<16;j++){
     const z=mix(-Z+.11,Z-.13,j/15);
     pine.block(roofAt(X-.62,z,-.134),roofAt(X+.032,z,-.152),.115,.168);
   }
   // Shape a narrow open rain channel with five sides and zinc straps.
   function gutter(z,az,R=.128){return roofAt(X+.117+R*sin(az),z,-.192-R*cos(az)+(z+Z)*.006);}
   for(let j=0;j<6;j++){const q=mix(-1.43,1.43,j/6),f=mix(-1.43,1.43,(j+1)/6);
      a.quad(gutter(-Z,q),gutter(Z,q),gutter(Z,f),gutter(-Z,f),steel,5);
   }
   for(let j=0;j<9;j++){
     const z=mix(-Z+.11,Z-.11,j/8);
     for(let k=0;k<5;k++)a.beam(gutter(z,k*.568-1.42,.138),gutter(z,k*.568-.852,.138),.038,.022,pitch,5);
   }
   const t=roofAt(X+.17,-Z,-.216),b=p(side*(A+.126),2.38,-B+.082),m=t.clone().lerp(b,.56);
   a.beam(t,m,.116,.109,steel,5);a.beam(m,b,.116,.107,steel,5);
   a.beam(b,p(side*(A+.126),.32,-B+.082),.107,.111,steel,5);
   for(const y of [.74,1.39,2.1])a.beam(p(side*A,y,-B+.082),p(side*(A+.198),y,-B+.083),.103,.056,pitch,5);
   a.beam(p(side*(A+.124),.41,-B+.083),p(side*(A+.347),.152,-B+.079),.121,.108,steel,5);
 }
 // Rounded half-barrel ridge, brick smoke shaft and stone flashing.
 for(let j=0;j<22;j++){
   const z=mix(-B-.46,B+.46,j/22),e=min(B+.48,z+.419);
   for(let i=0;i<7;i++){
    const at=(i,z)=>p(.205*cos(i*PI/7),h+roof+.051+.144*sin(i*PI/7),z);
    tiles.quad(at(i,z),at(i+1,z),at(i+1,e),at(i,e));
    tiles.quad(at(i,e),at(i+1,e),p(.148*cos((i+1)*PI/7),h+roof+.051+.10*sin((i+1)*PI/7),e),p(.148*cos(i*PI/7),h+roof+.051+.10*sin(i*PI/7),e));
    for(let v=0;v<8;v++)paint.push(.87,.75,.67);
   }
 }
 const chx=-.94,chz=-1.7,yc=h+roof*.62;
 for(let j=0;j<9;j++){
   const y=yc+j*.142,d=.62-(j%2)*.025,tx=(j%2)*.025; 
   stone.block(p(chx+tx,y,chz),p(chx+tx,y+.127,chz),d,.548);
 }
 washed.block(p(chx,yc+1.258,chz),p(chx,yc+1.37,chz),.806,.729);
 for(const e of [-1,1]){
  washed.block(p(chx+e*.323,yc+1.36,chz),p(chx+e*.323,yc+1.576,chz),.11,.611);
  washed.block(p(chx,yc+1.36,chz+e*.271),p(chx,yc+1.576,chz+e*.271),.68,.1);
 }
 a.box(p(chx,yc+1.42,chz),.447,.031,.449,pitch,5);

 // Seed one drying apron and a realistic drainage cut from the gate to the
 // near eave, keeping the actual lane exclusion self evident.
 const origin=p(-.115,0,B+.74),s0=-origin.z,y0=origin.x-road(s0).x;
 const path=t=>{
   const u=mix(s0,7452-start,t),x=mix(y0,-7.18,t)-.14*sin(t*PI);
   return [u,x];
 };
 for(let i=0;i<11;i++){
  const t=i/10,[u,x]=path(t);
  for(let j=-1;j<2;j++){
   if(j===-1&&r()<.25)continue;
   const off=j*(.523+.07*r()),du=(r()-.5)*.3,w=.51+r()*.17,d=.34+r()*.08;
   const V=(a,b,h)=>G(u+du+a*d,x+off+b*w,h);
   const p=[V(-.49,-.36,.074),V(-.55,.31,.052),V(-.33,.54,.046),V(.33,.47,.086),V(.51,.23,.088),V(.45,-.44,.058)];
   const v=V(0,0,.099);
   for(let j=0;j<p.length;j++){
     const k=(j+1)%p.length;
     stone.tri(p[j],p[k],v);stone.quad(p[j],p[k],p[k].clone().add({x:0,y:-.16,z:0}),p[j].clone().add({x:0,y:-.16,z:0}));
   }
  }
 }
 const gutterCut=[[B+1.12,-A-.58],[B+1.29,-A*.44],[B+1.49,A*.3],[B+1.64,A+.67]];
 for(let i=1;i<gutterCut.length;i++){
   const [x,z]=gutterCut[i-1],[t,s]=gutterCut[i]; 
   const A=g(z,x),B=g(s,t),W=.112;
   const pt=(u,k,b)=>A.clone().lerp(B,u).add({x:0,y:k,z:b});
   a.quad(pt(0,.009,-W),pt(1,.009,-W),pt(1,.015,W),pt(0,.015,W),pitch,5);
   for(let j=0;j<9;j++){
     const t=j/9;
     a.beam(pt(t,.035,-W*1.06),pt(t,.036,W*1.07),.024,.029,steel,5);
   }
 }
 function add(b,k,name){
   const g=b.build();
   if(k==='roof')g.setAttribute('color',new T.Float32BufferAttribute(paint,3));
   const m=new T.Mesh(g,stock[k]);
   m.name='fell / tactile cottage '+name;group.add(m);
 }
 add(mortar,'mortar','recessed joints');
 add(stone,'wall','chipped blockwork');
 add(pine,'wood','sawn timber');
 add(washed,'shutter','oiled finish');
 add(tiles,'roof','lapped terracotta');
}
