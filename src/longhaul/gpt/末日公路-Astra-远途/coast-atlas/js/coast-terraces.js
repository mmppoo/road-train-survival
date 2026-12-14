// Three surveyed pockets on the coastal hiking route. All positions are in
// the old atlas's absolute land metres, not the camera's changing coordinates.
import {center,surface,random,width} from './world.js';
const {PI,sin,cos,min,max}=Math, tau=2*PI;
const lime=[.902,.801,.624],chalk=[.965,.885,.717],rock=[.578,.534,.481],
 iron=[.222,.234,.238],oak=[.407,.246,.133],rust=[.599,.306,.148],
 copper=[.254,.429,.394],ochre=[.964,.637,.194],hatch=[.131,.171,.179];
const tint=(c,a)=>c.map(v=>v*a);
export function coastTerraces(ctx){
 const {mark,low,land,quad,tri,rail,box,shift,v,vertex,ids}=ctx;
 const s=mark.km*1000;
 if(s<7000||![9400,39700,95800].includes(s))return;
 const r=random(s*25639+977);
 const anchor=(x,d)=>land(x,d-s);
 const foot=p=>surface(p.x-center(s-p.z),s-p.z);
 const cap=(a,b,c,d,pal,k,shade)=>quad(a,b,c,d,pal,k,shade);
 // Annular rings use their own deterministic bearing; no effects on the
 // random state used by the existing coastline or by the original opening.
 function lathe(p,levels,n,c,k=0){
   let prev;
   for(const [h,w] of levels){
     const row=[];
     for(let i=0;i<n;i++){
       const a=tau*i/n;
       row.push(vertex(shift(p,w*cos(a),h,w*sin(a)),c,k,.92+.11*cos(a+.7)));
     }
     if(prev)for(let i=0;i<n;i++){
       const j=(i+1)%n;
       ids.push(prev[i],row[i],row[j],row[j],prev[j],prev[i]);
     }
     prev=row;
   }
 }
 function bell(p,z){
   const n=low?10:18;
   lathe(p,[[0,.4*z],[.062*z,.404*z],[.14*z,.336*z],[.23*z,.31*z],[.43*z,.251*z],[.59*z,.209*z],[.68*z,.099*z],[.7*z,0]],n,[.657,.411,.17],0);
   lathe(p,[[.064*z,.409*z],[.097*z,.39*z],[.12*z,.366*z]],n,ochre);
   lathe(p,[[-.099*z,.05*z],[.026*z,.073*z],[.207*z,.054*z]],9,iron);
   rail(shift(p,0,.64*z,0),shift(p,0,.89*z,0),.065*z,iron);
 }
 function headHouse(x,d,y,w,H,belfry=false){
   const p=anchor(x,d),q=(a,y,c)=>shift(p,a,y-p.y,c);
   const floor=min(...[-1,1].flatMap(a=>[-1,1].map(b=>foot(q(.65*a*w,y,.65*b*w)))))-.88;
   const groundY=min(y-1.34,floor),f=y+H;
   // Iron tie rods and stone reveals cast their own shadows on lime render.
   box(q(0,groundY,0),w*1.1,y-groundY,w*1.1,rock,6);
   box(q(0,y-.33,0),w*1.20,.5,w*1.20,lime,6);
   box(q(0,y+.12,0),w,H-.12,w,lime,6);
   const scale=belfry?1.21:.81;
   for(let side=0;side<4;side++){
     const ang=side*PI/2;
     const X=(u,h,z)=>q(u*cos(ang)+z*sin(ang),h,z*cos(ang)-u*sin(ang));
     const F=(u,h,z=0)=>X(u,h,.5*w+z);
     for(const ep of [-1,1]){
       const bays=low?4:9;
       for(let j=0;j<bays;j++){
         const h=H/bays;
         const z=j%2===0?.18:.32, u=ep*(w/2-z+.035);
         box(F(u,y+h*j,.023),side%2===0?2*z:.18,h-.021,side%2===0?.18:2*z, tint(chalk,.85+.13*r()),6);
       }
     }
     const cY=y+H*.59,ww=.52*scale,hh=.87*scale;
     const arch=(i,rad,z)=>F(rad*cos(i*PI/13),cY+rad*sin(i*PI/13),z);
     quad(F(-ww,cY-hh,.021),F(ww,cY-hh,.021),F(ww,cY,.021),F(-ww,cY,.021),hatch);
     for(let i=0;i<13;i++){
       const rim=ww+.177*scale;
       tri(F(0,cY,.017),arch(i,ww,.017),arch(i+1,ww,.017),hatch);
       quad(arch(i,ww,.151),arch(i+1,ww,.151),arch(i+1,rim,.151),arch(i,rim,.151),chalk,0,.87+.19*r());
       quad(arch(i,ww,.151),arch(i+1,ww,.151),arch(i+1,ww,.017),arch(i,ww,.017),rock,0,.84);
     }
     for(const sign of [-1,1]){
       const u=sign*(ww+.079*scale);
       rail(F(u,cY-hh,.11),F(u,cY+.026,.11),.09*scale,chalk);
       rail(F(sign*.142,cY-hh,.058),F(sign*.142,cY+ww-.049,.058),.029,copper);
     }
     rail(F(-ww-.224,cY-hh-.066,.145),F(ww+.224,cY-hh-.066,.145),.086,chalk);
     rail(F(-.5*w,f-.17,.1),F(.5*w,f-.17,.1),.091,oak);
     if(belfry){
       // Four massive piers open the bell chamber all the way through.
       const post=F(.415*w,f+.15,-.085*w);
       box(post,.177*w,2.34*scale,.177*w,rock,6);
       box(shift(post,0,2.22*scale,0),.222*w,.24,.222*w,chalk,6);
       rail(F(-.35*w,f+1.69*scale,-.085*w),F(-.17*w,f+2.26*scale,-.085*w),.09,oak);
       rail(F(.35*w,f+1.69*scale,-.085*w),F(.17*w,f+2.26*scale,-.085*w),.09,oak);
     }
     const roof=f+(belfry?2.41*scale:0), ridge=roof+.47*w;
     const A=F(-.627*w,roof,.127*w), B=F(.627*w,roof,.127*w),C=q(0,ridge,0);
     tri(A,B,C,[.747,.259,.119],2,.98);
     rail(A,B,.097,oak);rail(A,C,.103,rust);
     if(!low)for(let j=1;j<14;j++){
       const a=A.clone().lerp(B,j/14);a.y+=.017;
       rail(a,C,.023,tint(rust,.87+r()*.31));
     }
   }
   box(q(0,f-.13,0),w*1.13,.29,w*1.13,chalk,6);
   if(belfry){
     rail(q(-w*.4,f+2.04*scale,0),q(w*.4,f+2.04*scale,0),.157,oak);
     bell(q(0,f+1.15*scale,0),scale);
     const apex=f+2.41*scale+.47*w;
     lathe(q(0,apex,0),[[-.03,.18],[.1,.17],[.24,.115],[.31,.073],[1.08,.012]],12,copper);
     rail(q(-.69,apex+.73,0),q(.6,apex+.73,0),.027,oak);
     tri(q(-.56,apex+.73,0),q(-.97,apex+.92,0),q(-.97,apex+.58,0),ochre);
   }
 }
 // A scalloped walk on the exposed face. Sagging rope, separate rope
 // ferrules and scarf-jointed deck planks follow the real curved trail.
 function deck(a,b,x,rise,sea){
   const n=Math.round((b-a)/2.14),side=Math.sign(x),W=sea?1.31:.84;
   const at=(i,t,y=0)=>{
     const d=a+(b-a)*i/n,p=anchor(x+t*W,d);
     p.y=surface(x-side*.72,d)+rise+y;
     return p;
   };
   // Each end returns over the bank; the landward end is keyed into a
   // surveyed stone saddle, the seaward edge carried by a continuous brace.
   for(const sign of [-1,1]){
     const end=sign<0?0:n;
     const k0=sign<0?a:b;
     const on=(f,t)=>{
       const y=at(end,f).y+.023;
       const q=anchor(x+f*W-side*t*(sea?.7:1.08),k0+sign*t*(sea?4.9:3.2));
       const h=surface(x+f*W-side*(sea?.7:1.08),k0+sign*(sea?4.9:3.2));
       q.y=y*(1-t)+(h-.04)*t;
       return q;
     };
     const tail=on(0,1),footY=min(foot(on(-1,1)),foot(on(1,1)),tail.y)-.59;
     box(shift(tail,0,footY-tail.y,0),2.04*W,tail.y-footY,.37,rock,6);
     for(const f of [-1,1])rail(shift(on(f,0),0,-.139,0),shift(on(f,1),0,-.139,0),.11,oak);
     for(let j=0;j<11;j++){
       const a0=j/11,b0=(j+.955)/11;
       quad(on(-1,a0),on(1,a0),on(1,b0),on(-1,b0),tint([.58,.386,.239],.81+.137*sin(j)),4);
     }
     const L=on(side,0),R=on(side,1);
     rail(R,shift(R,0,.76,0),.059,oak);
     rail(shift(L,0,.91,0),shift(R,0,.76,0),.026,lime);
   }
   for(let i=0;i<n;i++){
     const A=at(i,side),B=at(i+1,side);
     if(i%2===0)for(const f of [-1,1]){
       const p=at(i,f),o=foot(p)-.68;
       if(p.y>o){
         box(shift(p,0,o-p.y,0),.257,p.y-o,.278,oak,4);
         if(!low)rail(shift(p,0,-.91,0),at(i+.55,f,-.19),.071,oak);
       }
     }
     for(const f of [-1,1])rail(at(i,f,-.151),at(i+1,f,-.151),.149,oak);
     const N=low?5:9;
     for(let j=0;j<N;j++){
       const start=i+j/N,end=i+(j+.96)/N;
       const top=(t,f)=>at(t,f*1.094,.026);
       cap(top(start,-1),top(start,1),top(end,1),top(end,-1),tint([.58,.386,.239],.77+.28*r()),4,1);
       quad(top(end,-1),top(end,1),at(end,1.094,-.057),at(end,-1.094,-.057),oak,4);
     }
     const post=i=>{
       const p=at(i,side,-.071);
       lathe(p,[[-.019,.083],[.95,.082],[1,.114],[1.13,.121],[1.172,.04]],low?6:9,oak,4);
       lathe(p,[[.819,.086],[.882,.091]],8,iron);
     };
     post(i);if(i===n-1)post(i+1);
     for(const h of [.49,.91]){
       const point=t=>A.clone().lerp(B,t).add(v(0,h-.117*sin(t*PI),0));
       for(let j=0;j<5;j++)rail(point(j/5),point((j+1)/5),.022,lime);
     }
   }
 }
 // Riven faces are sampled longitudinally and cut at different depths.
 // Each bed maintains a separate vertical break, bevel and weathering cap.
 function riven(x,d,len,h,n,side){
   const m=low?8:17,beds=low?5:9,rad=side*.86,drop=.18+.03*r();
   const adj=(f,k,vtx)=>{
    const station=d+len*f,sh=sin(PI*f)**.66;
    const off=.19*sin(f*11+k*.061)+.081*cos(24*f+.5)+.076*sin(f*37+k*.38);
    const q=x+side*(off+.46*k+vtx-.148*cos(17*f+k*.617));
    const p=anchor(q,station);
    const y=surface(x,station);
    p.y=(k<-.01?min(y,p.y)-1.37:y-.78+sh*(h*(.3+.74*k)+.27*sin(f*12.91+k*.69)+drop*sin(f*6.73+k*1.73))-.66*(1-sh));
    return p;
   };
   for(let j=0;j<beds;j++){
    const base=j/beds,top=(j+1)/beds;
    const col=tint([.599,.541,.424],.79+.32*r());
    let prev;
    const diag=r()*.214,edge=-.41-.28*r();
    for(let i=0;i<=m;i++){
     const f=i/m,t=i===0?0:i===m?1:f+.023*sin(f*13.56+j);
     const chip=.58*r()+.27*sin(t*21+j*.52),a=edge+.096*chip+diag;
     const row=[adj(t,j===0?-.1:base-.03,a+.18),adj(t,base+.021,a-.077),
       adj(t,top-.026,a-.12*chip),adj(t,top-.002,a+.108),adj(t,top+.041,.76+chip)];
     if(prev)for(let q=0;q<4;q++){
      const shade=[.595,.918+.116*r(),1.067,.944][q];
      const root=q===3&&j===beds-1?[.428,.455,.161]:col;
      quad(prev[q],prev[q+1],row[q+1],row[q],root,5,shade);
     }
     prev=row;
    }
   }
 }
 if(s===9400){
   deck(9209.5,9223.35,5.44,.98,false);
   headHouse(-11.14,9252.66,194.15,3.26,3.62);
   riven(5.81,9247,14.5,3.23,7,1);
 }
 if(s===39700){
   deck(39610.94,39628.12,6.47,1.84,true);
   headHouse(9.52,39697.23,288.88,5.31,7.39,true);
   // The field shelter and shore gallery share one stair at the uphill end.
   riven(-5.38,39691.46,14.88,4.06,11,-1);
 }
 if(s===95800){
   riven(-4.35,95711.62,14.77,4.56,9,-1);
   riven(-5.23,95718.8,19.33,5.13,8,-1);
   riven(6.27,95740.2,7.85,3.48,8,1);
   headHouse(-9.81,95782.17,299.16,3.75,5.53,true);
 }
}
