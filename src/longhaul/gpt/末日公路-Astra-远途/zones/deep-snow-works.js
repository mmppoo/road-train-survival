// Avalanche works, in local engineering metres. One batch shared with the
// existing wayfinding posts. Every footing is sunk into the rendered surface.
import {shade,sign,random} from './upland.js';
const steel=[.227,.291,.335],nickel=[.547,.625,.688],slate=[.342,.385,.431],
  ochre=[.847,.354,.173],cedar=[.465,.305,.216],pine=[.335,.216,.169],glass=[.178,.292,.36],
  glow=[1.06,.739,.39],frost=[.855,.911,.958],ice=[.543,.725,.868],dark=[.129,.167,.207];
export function* buildGallery(T,a,group,u,road,ground,widthAt,low,mark){
 const {title,j}=mark,south=j===8,n=south?12:10,step=south?4.08:4.89;
 const rng=random(south?75836:7953),enamel=south?ochre:steel;
 for(let i=0;i<=n;i++){
  const s=u+step*i,F=(x,y,z=0)=>road(s+z,x,y),X=widthAt(s)+1.52;
  const cap=(x,z=0)=>F(x,6.24-.061*x,z);
  for(const side of [-1,1]){
   const x=side*X,q=ground(s,x,-.71);
   a.beam(q,F(x,1.16),.88,.78,slate);
   a.beam(F(x,.86),cap(x),.36,.52,enamel,5);
   for(const z of [-.26,.26])a.beam(F(x,.81,z),cap(x,z),.56,.064,nickel,5);
   for(const y of [.92,1.31,3.69,5.32])a.box(F(x,y),.604,.12,.627,steel,5);
   for(let k=0;k<4;k++)a.box(F(x,.27+k*.203,-.41),.82,.195,.038,k%2?ochre:frost,5);
   const knee=F(x,3.49);
   a.beam(knee,cap(side*3.16),.239,.297,enamel,5);
   a.beam(F(x,4.59),cap(side*4.23),.175,.13,nickel,5);
   for(let k=0;k<3;k++)a.box(F(x+side*(.12-k*.12),3.73,-.299),.064,.064,.082,nickel,5);
  }
  for(const h of [-.18,.17])a.beam(F(-7.1,6.66+h),F(7.1,5.819+h),.53,.068,steel,5);
  a.beam(cap(-7.1),cap(7.1),.13,.341,enamel,5);
  if(i<n){
   // Split corrugated skin, boxed ice dam and purlins follow road grade.
   for(let k=0;k<6;k++){
    const x=-7.1+k*14.2/6,b=x+14.2/6;
    a.quad(cap(x),cap(x,step),cap(b,step),cap(b),shade(slate,.85+.16*rng()),5);
    a.beam(F(x,6.113-.061*x),F(x,6.113-.061*x,step),.15,.23,steel,5);
    const snow=(v,z)=>F(v,6.73-.061*v+.112*Math.sin((i*step+z)*.541+v),z);
    a.quad(snow(x,0),snow(b,0),snow(b,step),snow(x,step),frost,4);
    if(i===0||i===n-1){
     const t=i===0?0:step;
     a.quad(cap(x,t),cap(b,t),snow(b,t),snow(x,t),nickel,5);
    }
   }
   for(const x of [-7.08,7.08]){
    a.beam(F(x,6.47-.061*x),F(x,6.47-.061*x,step),.219,.573,nickel,5);
    a.beam(F(x,6.8-.061*x),F(x,6.8-.061*x,step),.35,.126,frost,4);
   }
   const x=-X-.2;
   a.quad(ground(s,x,-.49),ground(s+step,x,-.49),F(x,6.59,step),F(x,6.59),slate);
   for(let k=0;k<(low?5:10);k++){
    const z=step*(k+.5)/(low?5:10);
    a.beam(F(x+.12,1.8,z),F(x+.12,5.53,z+.19),low?.33:.19,.17,shade(cedar,.7+.42*rng()),1);
   }
   for(const y of [1.52,3.47,5.37])a.beam(F(x+.22,y),F(x+.22,y,step),.116,.109,steel,5);
   // Open right facade: light shafts through a double rail, bar grating and diagonal stiffeners.
   for(const y of [.66,1.04,1.42])a.beam(F(X,y),F(X,y,step),.079,.092,nickel,5);
   for(let k=1;k<5;k++)a.beam(F(X,.18,k*step/5),F(X,1.46,k*step/5),.045,.046,steel,5);
   if((i+1)%3===0)a.beam(F(X,1.47),F(X,5.81,step),.147,.153,enamel,5);
   for(const x of [-3.7,2.9]){
    const y=5.83-.061*x;
    a.beam(F(x,y,.73),F(x,y,step-.73),.256,.167,steel,5);
    a.beam(F(x,y-.10,.81),F(x,y-.10,step-.81),.166,.065,glow,6);
   }
  }
  if(!i){
   sign(T,group,F(0,5.36,-.425),[title,'AVALANCHE  GALLERY'],4.38,1.05,0,['#263443','#ebdab0','#d49c45']);
   for(const x of [-1.78,1.78])a.beam(F(x,5.46,-.36),F(x,6.42,-.36),.1,.1,steel,5);
   for(let j=0;j<48;j++){
    const x=-6.98+j*.291,y=6.42-x*.061,w=.036+.091*rng(),h=.25+.769*rng()**2;
    const tip=F(x,y-h,-.14);
    for(let k=0;k<5;k++){
     const q=t=>F(x+w*Math.sin(t*1.256637),y,-.125+w*Math.cos(t*1.256637));
     a.tri(q(k),q(k+1),tip,ice,4);
    }
   }
  }
  yield;
 }
}

export function* buildDepot(T,a,group,road,ground,u,low,sh){
 const origin=road(u,-16.15),r=random(55046);
 // Skew the slab to the centreline but keep the service deck level.
 const dx=(road(u+10).x-road(u-10).x)/20;
 const F=(x,y,z)=>a.vec(origin.x+x-dx*z,origin.y+2.74+y,origin.z+z);
 const W=5.94,L=10.45,H=5.98;
 const cover=(x,z,h=0)=>F(x,H+2.91-Math.abs(x)*.419+h,z);
 const slab=(x1,x2,z1,z2,y,c,k=0)=>a.quad(F(x1,y,z1),F(x2,y,z1),F(x2,y,z2),F(x1,y,z2),c,k);
 for(const x of [-W,W]){
  for(let j=0;j<8;j++){
   const z=L-j*2*L/7;
   a.beam(ground(u-z,x-16.15,-.84),F(x,.28,z),.593,.617,slate);
   a.beam(F(x,0,z),F(x,H,z),.282,.272,steel,5);
   a.beam(F(x*.75,H-1.44,z),cover(x,z),.193,.169,cedar,1);
   if(j===7)continue;
   const t=z-2*L/7;
   a.quad(F(x,0,z),F(x,0,t),F(x,H,t),F(x,H,z),pine,1);
   for(let k=0;k<8;k++){
    const d=z-(k+.5)*2*L/56;
    a.beam(F(x+.07,0,d),F(x+.07,3.61,d),.125,.306,shade(ochre,.59+.36*r()),5);
   }
   for(let k=0;k<3;k++){
    const d=z-(k+.5)*2*L/21;
    a.box(F(x+.104,4.54,d),.111,1.44,.89,r()<.39?glass:shade(glow,.58+.37*r()),6);
    a.box(F(x+.19,4.54,d),.092,.064,.934,steel,5);
   }
   for(const h of [.19,3.69,5.34])a.beam(F(x+.18,h,z),F(x+.18,h,t),.19,.17,nickel,5);
  }
  yield;
 }
 slab(-W,W,-L,L,0,slate);
 for(const z of [-L,L]){
  const wall=(l,b,r,h)=>a.quad(F(l,b,z),F(r,b,z),F(r,h,z),F(l,h,z),cedar,1);
  if(z<0)wall(-W,-.16,W,H);
  else {
   wall(-W,-.16,.39,H);wall(4.83,-.16,W,H);wall(.39,4.31,4.83,H);
   loadingBay(a,F,L,r,low);
   for(const x of [-5.53,-.153,5.49]){
    a.beam(F(x,-.19,z+.32),F(x,5.25,z+.32),.407,.409,pine,1);
    for(const y of [.22,4.33,4.97])a.box(F(x,y,z+.32),.47,.142,.472,nickel,5);
    a.beam(F(x,3.49,z+.32),F(x,5.11,z+2.04),.249,.277,cedar,1);
    a.beam(F(x,5.106,z-.23),F(x,5.106,z+2.39),.278,.312,pine,1);
   }
   const roof=(x,d,h)=>F(x,5.514-.182*d+h,z+d);
   for(let j=0;j<32;j++){
    const x=-5.937+j*.371;
    a.quad(roof(x,.067,0),roof(x+.371,.067,0),roof(x+.371,2.284,0),roof(x,2.284,0),pine,1);
    a.beam(roof(x,.074,.122),roof(x,2.284,.149),.38,.243,shade(frost,.93+.067*r()),4);
   }
   a.beam(roof(-6.11,2.284,-.071),roof(6.11,2.284,-.071),.24,.251,cedar,1);
   a.beam(roof(-5.87,2.18,-.226),roof(5.87,2.18,-.226),.122,.104,glow,6);
  }
  a.tri(F(-W,H-.31,z),cover(0,z),F(W,H-.31,z),pine,1);
  for(let k=-7;k<=7;k++){
   const x=k*.727;
   a.beam(F(x,H-.22,z+.07),cover(x,z+.07),.083,.081,shade(cedar,.8+.32*r()),1);
  }
  for(const x of [-2.61,2.61]){
   if(z>0&&x>0)continue;
   a.box(F(x,2.24,z+.16),4.76,4.64,.22,dark,5);
   for(let k=0;k<16;k++){
    const y=.129+.268*k;
    if(k===10||k===11){
     for(let j=-2;j<=2;j++)a.box(F(x+.871*j,y,z+.239),.78,.231,.104,j===2?glass:glow,6);
    }else a.box(F(x,y,z+.258),4.26,.251,.11,shade(nickel,.66+.223*r()),5);
   }
   for(const t of [-1,1])a.beam(F(x+t*2.22,0,z+.343),F(x+t*2.22,4.39,z+.343),.142,.154,ochre,5);
   a.box(F(x,4.79,z+.452),1.69,.086,.29,glow,6);
  }
 }
 depotCrown(a,F,cover,r);yield;
 sign(T,group,F(0,6.42,L+.41),['雪压仓库','SNOW  SERVICE  •  55'],4.66,.96,0,['#243443','#fff1db','#df793d']);
 for(const dir of [-1,1]){
  for(let j=0;j<26;j++){
   const z=-11.32+j*22.64/26,t=z+22.64/26;
   a.beam(cover(0,z,-.116),cover(dir*6.87,z,-.116),.167,.278,steel,5);
   for(let i=0;i<4;i++){
    const x=dir*i*1.717,b=x+dir*1.717;
    const snow=(x,z)=>cover(x,z,.27+.083*Math.sin(z*1.43+x*.49)+.074*Math.sin(1.86*x+z*.51));
    a.quad(snow(x,z),snow(x,t),snow(b,t),snow(b,z),frost,4);
    a.quad(cover(x,z),cover(b,z),cover(b,t),cover(x,t),slate,5);
   }
  }
  for(const z of [-11.32,11.32])a.beam(cover(0,z),cover(dir*6.87,z),.242,.589,nickel,5);
  a.beam(cover(dir*6.87,-11.32),cover(dir*6.87,11.32),.217,.483,steel,5);
  yield;
 }
 // Steel inspection stair and cantilevered gallery with individual treads.
 slab(W,7.53,-10,4.27,3.51,slate,5);
 for(let i=0;i<12;i++){
  const z=4.21-i*1.29;
  a.beam(F(W,2.45,z),F(7.49,3.49,z),.088,.093,nickel,5);
  a.beam(F(7.46,3.45,z),F(7.46,4.58,z),.071,.072,steel,5);
 }
 for(const y of [3.47,4.01,4.56])a.beam(F(7.46,y,-10),F(7.46,y,4.27),.083,.085,ochre,5);
 for(let i=0;i<24;i++){
  const z=4.36+i*.298,y=3.48-i*.23;
  a.box(F(6.78,y,z),1.34,.071,.289,nickel,5);
  if(i%3===0)a.beam(F(7.43,y,z),F(7.43,y+1.02,z),.069,.072,steel,5);
 }
 for(const h of [-.12,1.02])a.beam(F(7.43,3.48+h,4.36),F(7.43,-1.81+h,11.214),.099,.108,ochre,5);
 for(let i=0;i<15;i++)a.beam(F(-6,.025,L+i*.29),F(5.73,.025,L+i*.29),.279,.21,shade(cedar,.81+.29*r()),1);
 for(const x of [-5.83,-1.12,4.76])a.beam(ground(u-14.27,x-16.15,-1),F(x,0,14.27),.41,.403,slate);
 // The dock has a solid stone front, not four isolated spindle supports.
 for(let j=0;j<14;j++){
  const x=-6+.839*j,X=x+.834;
  const base=ground(u-L-4.16,x-16.15,-1.57);
  const B=t=>F(t,base.y-origin.y-2.74,L+4.16);
  a.quad(B(x),B(X),F(X,-.019,L+4.16),F(x,-.019,L+4.16),shade(slate,.81+.27*r()));
  a.box(F(x+.416,-.169,L+4.16),.824,.267,.341,shade(nickel,.72+.24*r()));
 }
 sh.push([u,-16.15,7.4,12.1,.58,-.13]);
}

// A three-dimensional bay: a set-back shutter, deep head and side reveals,
// axle blocks, side chains and an open rack carrying the old snow tractor.
// Nothing in this opening is painted on the facade.
function loadingBay(a,F,L,r,low){
 const P=(x,h,d)=>F(2.61+x,h,L+d);
 for(const side of [-1,1]){
  const x=2.22*side;
  a.quad(P(x,-.09,0),P(x,4.31,0),P(x,4.31,-5.38),P(x,-.09,-5.38),pine,1);
  for(let i=0;i<4;i++)a.beam(P(x,0,-1.7*i),P(x,4.31,-1.7*i),.155,.183,cedar,1);
  for(const y of [.27,1.62,3.47])a.beam(P(x,y,0),P(x,y,-5.38),.115,.084,nickel,5);
  a.beam(P(x,-.05,.23),P(x,4.53,.23),.21,.281,ochre,5);
  for(let j=0;j<6;j++)a.box(P(x,.26+j*.71,.404),.11,.098,.091,nickel,5);
 }
 a.quad(P(-2.22,4.31,0),P(2.22,4.31,0),P(2.22,4.31,-5.38),P(-2.22,4.31,-5.38),dark,5);
 a.quad(P(-2.22,0,-5.38),P(2.22,0,-5.38),P(2.22,4.33,-5.38),P(-2.22,4.33,-5.38),dark,5);
 for(const d of [-3.54,-1.24])a.beam(P(-1.51,4.22,d),P(1.51,4.22,d),.19,.115,glow,6);
 for(let j=0;j<4;j++)a.box(P(0,4.29-.193*j,-.12),4.45,.181,.182,shade(nickel,.7+.27*r()),5);
 a.box(P(0,3.57,-.12),4.63,.131,.265,dark,5);
 // Warm ochre glazed cab with a raked windscreen above the crawler belts.
 const paint=[.975,.356,.111];
 for(const sign of [-1,1]){
  const x=sign*1.29;
  a.beam(P(x,.49,.66),P(x,.49,-3.05),.634,.89,dark,5);
  const count=low?8:17;
  for(let n=0;n<count;n++){
   const d=.58-n*3.54/(count-1);
   a.beam(P(x-.388,.954,d),P(x+.388,.954,d),.102,.092,steel,5);
   a.beam(P(x+sign*.316,.07,d),P(x+sign*.316,.928,d+.13),.093,.074,steel,5);
  }
  a.beam(P(x-.359,.216,.682),P(x+.359,.216,.682),.127,.098,slate);
  a.beam(P(x-.359,.53,.682),P(x+.359,.53,.682),.127,.098,slate);
  a.beam(P(x*.72,1.69,.47),P(x*.72,2.89,.92),.12,.115,paint,5);
  a.box(P(x*.63,1.28,.622),.39,.247,.151,glow,6);
  a.beam(P(x*.51,.81,.15),P(x*.743,.47,1.39),.16,.207,ochre,5);
  a.beam(P(0,.6,1.43),P(sign*1.96,.6,1.117),.38,.753,paint,5);
  a.beam(P(0,.243,1.48),P(sign*1.96,.243,1.17),.45,.147,steel,5);
  a.beam(P(x*.63,2.671,.877),P(x*.16,1.82,.537),.04,.045,dark,5);
 }
 a.box(P(0,1.137,-1.24),2.31,1,3.71,paint,5);
 a.quad(P(-.927,1.65,.46),P(.927,1.65,.46),P(.927,2.88,.911),P(-.927,2.88,.911),glass,5);
 a.beam(P(0,1.66,.49),P(0,2.87,.942),.075,.077,blackRubber,5);
 for(let i=0;i<6;i++)a.box(P(0,1.09+.079*i,.661),.893,.046,.039,dark,5);
 a.box(P(0,2.21,-.63),1.82,1.48,1.97,dark,5);
 a.box(P(0,2.93,-.33),2.24,.153,2.69,paint,5);
 a.box(P(.54,3.098,.306),.241,.194,.235,glow,6);
}
const blackRubber=[.118,.131,.143];

function depotCrown(a,F,cover,r){
 // Central timber lookout on the snow ridge, copper hipped cap, small
 // glazed apertures and a cross-braced radio mast.
 const C=(x,h,z)=>F(x,h,5.32+z);
 for(let i=0;i<4;i++){
  const q=(x,h,z)=>{
   const t=i*Math.PI*.5;
   return C(x*Math.cos(t)-z*Math.sin(t),h,x*Math.sin(t)+z*Math.cos(t));
  };
  const k=1.58;
  a.quad(q(-k,7.84,k),q(k,7.84,k),q(k,9.46,k),q(-k,9.46,k),pine,1);
  for(let j=0;j<4;j++){
   const x=-1.53+j*.77;
   a.quad(q(x,9.44,1.469),q(x+.76,9.44,1.469),q(x+.76,10.84,1.469),q(x,10.84,1.469),j%3?shade(glow,.85):glass,6);
   a.beam(q(x,9.41,k),q(x,10.913,k),.11,.14,pine,1);
   a.beam(q(x,10.391,k),q(x+.773,10.391,k),.071,.066,pine,1);
   for(let l=0;l<3;l++)a.beam(q(x,8.771+.256*l,k),q(x+.775,8.771+.256*l,k),.118,.131,cedar,1);
  }
  for(const h of [9.41,10.85])a.beam(q(-1.71,h,k),q(1.71,h,k),.243,.193,ochre,5);
  a.beam(q(-2,10.92,2),q(2,10.92,2),.21,.22,steel,5);
  a.tri(q(-2,10.92,2),q(2,10.92,2),C(0,12.84,0),[.372,.436,.419],5);
  a.tri(q(-2,11.04,2),q(2,11.04,2),C(0,12.99,0),frost,4);
  a.beam(q(-1.55,9.39,k),q(-1.55,10.87,k),.167,.176,cedar,1);
 }
 a.beam(C(0,12.5,0),C(0,15.09,0),.109,.111,steel,5);
 for(let j=0;j<3;j++)a.beam(C(-.97+.13*j,13.72+.5*j,0),C(.97-.13*j,13.72+.5*j,0),.075,.075,nickel,5);
 a.box(C(0,15.199,0),.181,.219,.186,glow,6);
 // Gutters follow the rake of this pitched roof and return to the slab.
 for(const dir of [-1,1]){
  const x=dir*6.96;
  for(const off of [-.161,.161])a.beam(cover(x+off,-11.34,-.13),cover(x+off,11.34,-.13),.096,.293,nickel,5);
  a.beam(cover(x,-11.36,-.208),cover(x,11.36,-.208),.344,.128,dark,5);
  const J=(y,z)=>F(dir*6.221,y,z);
  for(const z of [-9.81,9.54]){
   a.beam(cover(x,z,-.107),J(5.69,z),.174,.168,nickel,5);
   a.beam(J(5.69,z),J(-.26,z),.17,.169,steel,5);
   a.beam(J(-.26,z),F(dir*6.73,-.49,z+.31),.176,.17,nickel,5);
   for(let j=0;j<5;j++)a.box(J(.29+1.218*j,z),.252,.078,.242,nickel,5);
  }
  for(let j=0;j<50;j++){
   const z=11.32-r()*22.64,w=.029+.08*r();
   const tip=cover(x,z,-.229-r()**2*.96),K=5;
   for(let n=0;n<K;n++){
    const top=m=>cover(x+w*Math.sin(m*1.256637),z+w*Math.cos(m*1.256637),-.213);
    a.tri(top(n),top(n+1),tip,ice,4);
   }
  }
 }
}
