// All coordinates here belong to the survey marker, not to the camera.
// Walls are seated on the surveyed slope, with a course below the lowest
// corner; branches, balconies and stone stairs all continue round the back.
import {random,surface,center} from './world.js';
const tau=2*Math.PI,{cos,sin}=Math;
const bone=[.872,.774,.616], stone=[.587,.548,.489], iron=[.177,.161,.185],
  tile=[.743,.239,.105], wood=[.36,.202,.114], glass=[.132,.183,.257], ochre=[.949,.628,.221];
const tint=(a,f)=>a.map(c=>c*f);
export function cliffParish(ctx){
  const {mark,low,land,shift,tri,quad,rail,box,ring}=ctx;
  const s=mark.km*1000;
  const ground=p=>surface(p.x-center(s-p.z),s-p.z);
  const at=(x,d)=>land(x,d-s);
  const rand=random(8437*s+1289);
  function cypress(x,d,h,lean=.084){
    const p=at(x,d),r=random(Math.floor(8523*d+x*27)),bend=.041+r()*.063;
    const q=(u,y,z)=>shift(p,h*(u+lean*y),h*y,h*(z+bend*y*y));
    rail(q(0,-.097,0),q(0,.87,0),.019*h,wood);
    for(let j=0;j<9;j++){
      const y=.175+j*.084, k=.118*(1-y*y*.84), a=j*2.39+r();
      const g=tint([.188,.327,.144],.613+.38*y+.31*r());
      const root=q(.34*k*cos(a),y,.34*k*sin(a));
      ring(root,[[-h*.072,h*k*.25],[0,h*k],[h*.074,h*k*.81],[h*.199,.002,h*lean*.199]],g,0,low?6:9,.208);
      if(!low)for(let t=0;t<6;t++){
        const az=a+t*1.047, w=k*(.79+r()*.6);
        const tip=q(w*cos(az),y+.06+.056*r(),w*sin(az));
        tri(root,q(w*cos(az+.34),y-.018,w*sin(az+.34)),tip,g,0,1.12);
        tri(root,tip,q(w*cos(az-.34),y-.018,w*sin(az-.34)),g,0,.79);
      }
    }
  }
  // Curved and folded cloth, each piece rolled round its own horizontal beam.
  function pennant(p,w,h){
    const q=(u,y,z)=>shift(p,w*u,y*h,z*w);
    rail(q(-.72,0,0),q(.72,0,0),.042,wood);
    const dye=[.664,.133,.079];
    const b=(u,t)=>q(u-.146*t*t,-t*(.954-.21*Math.abs(u*2)),.064+.084*sin(9*u+t*3)+.31*t*t);
    for(let j=0;j<8;j++)for(let k=0;k<6;k++){
      const a=j/8-.5,l=k/6;
      quad(b(a,l),b(a+.125,l),b(a+.125,l+1/6),b(a,l+1/6),j===0||j===7||k===5?ochre:dye,0,.914+.105*cos(j));
    }
  }
  // A shelter in lime plaster over a battered stone podium. Four fascia
  // planes, hipped roof, separate ridge, purlins, soffit, lantern and shutters.
  function lodge(x,d,w,l,h,guard=false){
    const p=at(x,d), q=(a,y,b)=>shift(p,a,y,b);
    const floor=Math.min(-.51,...[-1,1].flatMap(a=>[-1,1].map(b=>ground(q(a*.57*w,0,b*.58*l))-p.y-.61)));
    const plinth=guard?4.35:1.12, eave=plinth+h;
    const W=.5*w,L=.5*l, pitch=w*(guard?.54:.418);
    const dye=guard?bone:[.878,.742,.533];
    box(q(0,floor,0),w*1.08,plinth-floor,l*1.08,stone,6);
    box(q(0,plinth-.3,0),w*1.124,.32,l*1.124,bone,6);
    box(q(0,plinth,0),w,h,l,dye);
    box(q(0,eave-.172,0),w+.51,.2,l+.51,wood,4);
    const peak=Math.max(.11,L-.72*W);
    for(const k of [-1,1]){
      const top=q(0,eave+pitch,peak*k);
      const a=q(k*(W+.49),eave,L+.49),b=q(k*(W+.49),eave,-L-.49);
      quad(a,b,q(0,eave+pitch,-peak),q(0,eave+pitch,peak),tile,2);
      tri(q(-W-.49,eave,k*(L+.49)),q(W+.49,eave,k*(L+.49)),top,tile,2);
      rail(a,b,.089,wood);rail(q(-W-.49,eave,k*(L+.49)),q(W+.49,eave,k*(L+.49)),.092,wood);
      for(const v of [-1,1])rail(q(v*(W+.49),eave,k*(L+.49)),top,.083,tile);
      if(!low)for(let j=0;j<=16;j++){
        const v=j/8-1;
        rail(q(k*(W+.49),eave+.019,v*(L+.49)),q(0,eave+pitch+.026,v*peak),.027,tint(tile,.81+.23*rand()));
      }
      rail(q(k*(W+.021),plinth,0),q(k*(W+.021),eave,0),.083,wood);
      rail(q(k*(W+.021),plinth+.13,-L),q(k*(W+.021),plinth+.13,L),.076,wood);
      for(const v of [-1,1]){
        rail(q(k*W,plinth,v*L),q(k*W,eave,v*L),.107,wood);
        rail(q(k*(W+.08),eave-.81,v*(L-.12)),q(k*(W+.08),eave,v*(L-.89)),.068,wood);
        const win=(a,y,z)=>q(k*(W+.028+z),plinth+h*y,L*v*.514+a);
        quad(win(-.396,.239,0),win(.396,.239,0),win(.396,.691,0),win(-.396,.691,0),glass);
        rail(win(-.48,.231,.06),win(.48,.231,.06),.069,bone);
        rail(win(0,.238,.025),win(0,.691,.025),.032,bone);
        rail(win(-.397,.478,.025),win(.397,.478,.025),.025,bone);
        for(const j of [-1,1])box(win(j*.552,.24,.047),.069,h*.455,.282,[.156,.289,.256],4);
      }
      const front=(a,y,z)=>q(a,plinth+y*h,k*(L+z));
      box(front(0,.05,.048),1.24,h*.709,.125,wood,4);
      for(const v of [-1,1]){
        rail(front(v*.74,0,.11),front(v*.74,.77,.11),.099,wood);
        rail(front(v*.77,.76,.11),front(v*(W-.091),.99,.11),.08,wood);
        for(let j=0;j<4;j++)rail(front(v*(.05+.15*j),.055,.123),front(v*(.05+.15*j),.69,.123),.013,iron);
      }
      rail(front(-W,.747,.066),front(W,.747,.066),.074,wood);
      if(guard&&k===1)pennant(front(0,.687,.179),1.08,h*.531);
    }
    rail(q(0,eave+pitch,-peak),q(0,eave+pitch,peak),.122,tile);
    if(!guard){
      box(q(-w*.224,eave+.15,-l*.154),.581,pitch,.62,bone,6);
      box(q(-w*.224,eave+pitch+.09,-l*.154),.73,.196,.76,tile,2);
      return;
    }
    // Balcony and oak braces tied into the tower. A double lancet at the
    // lower level is deeply inset behind its projecting stone archivolt.
    box(q(0,plinth-.124,L+.46),w+.38,.18,1.12,wood,4);
    for(let j=0;j<=10;j++){
      const a=w*(j/10-.5);
      rail(q(a,plinth,L+.989),q(a,plinth+.86,L+.989),.042,wood);
      if(j%2===0)rail(q(a,plinth-1.06,L+.049),q(a,plinth-.105,L+.94),.082,wood);
    }
    rail(q(-W-.1,plinth+.89,L+.989),q(W+.1,plinth+.89,L+.989),.072,wood);
    for(const v of [-1,1]){
      const b=(u,y,z)=>q(u+v*.803,plinth-2.08+y,L*1.08+z);
      quad(b(-.402,-1.4,.015),b(.402,-1.4,.015),b(.402,0,.015),b(-.402,0,.015),glass);
      for(const t of [-1,1])rail(b(t*.519,-1.4,.082),b(t*.519,0,.082),.115,bone);
      for(let j=0;j<9;j++){
        const u=(i,r,z)=>b(r*cos(i*Math.PI/9),r*sin(i*Math.PI/9),z);
        tri(b(0,0,.015),u(j,.417,.015),u(j+1,.417,.015),glass);
        quad(u(j,.406,.206),u(j+1,.406,.206),u(j+1,.643,.206),u(j,.643,.206),bone,0,.78+.26*rand());
        quad(u(j,.406,.206),u(j+1,.406,.206),u(j+1,.406,.01),u(j,.406,.01),stone);
      }
      rail(b(-.641,-1.422,.081),b(.641,-1.422,.081),.122,bone);
    }
    const y=eave+pitch;
    rail(q(0,y,0),q(0,y+2.18,0),.042,iron);
    ring(q(0,y+2.18,0),[[-.05,.05],[0,.124],[.09,.09],[.29,.001]],ochre,0,7,.011);
    for(let j=0;j<7;j++){
      const f=(i,t)=>q(-i*.342,y+2.04-.087*i-.91*t*(1-.084*i),.293*sin(i*1.67)+t*.152);
      quad(f(j,0),f(j+1,0),f(j+1,1),f(j,1),j===1?ochre:[.786,.144,.058]);
    }
  }
  // An offshore limestone window, not a texture or a continuous torus.
  // Two fissured roots flare independently into an asymmetrical lintel.
  // The outer return, dark soffit and near lip are the same continuous cut.
  function windowRock(){
    const p=at(11.44,95730.42), sides=low?23:43;
    const path=[
      [-5.82,-3.79,2.58,2.9],[-5.6,.84,2.18,2.83],[-5.21,2.57,1.69,2.54],
      [-4.86,4.37,1.93,2.71],[-4.62,5.13,1.72,2.55],[-4.34,6.39,1.86,2.24],
      [-3.88,7.74,1.99,2.45],[-3.17,8.37,1.69,2.12],[-2.11,8.82,1.45,2.03],
      [-1.38,9.13,1.41,1.99],[-.54,9.23,1.17,1.79],[.56,9.24,1.39,1.84],
      [1.69,9.17,1.14,1.64],[2.35,8.77,1.34,1.88],[3.01,8.37,1.62,1.89],
      [3.81,7.14,1.91,2.16],[4.14,5.98,1.74,2.32],[4.52,4.89,1.73,2.49],
      [4.72,3.44,1.67,2.83],[4.52,2.46,1.47,2.91],[4.91,.36,1.87,3.05],
      [5.51,-2.13,2.26,3.35],[5.84,-4.39,2.47,3.51],[6.13,-7.14,2.91,3.88],
      [6.3,-12.3,3.4,4.41]];
    let prev;
    for(let j=0;j<path.length;j++){
      const [x,y,a,b]=path[j],before=path[Math.max(0,j-1)],after=path[Math.min(path.length-1,j+1)];
      const angle=Math.atan2(after[1]-before[1],after[0]-before[0]);
      const row=[];
      for(let i=0;i<sides;i++){
        const t=tau*i/sides, cut=.914+.084*sin(t*5+.29*j)+.073*sin(t*9-.19*j)+.082*rand();
        const u=a*cos(t)*cut, v=b*sin(t)*cut;
        let q=shift(p,x-u*sin(angle)+.177*v,y+u*cos(angle)+.103*sin(i*.98+j*.39),v-.3*x+.2*sin(.55*j));
        const d=s-q.z;
        q.x=Math.max(q.x,center(d)+3.47);
        if(j===0||j===path.length-1)q.y=Math.min(ground(q)-.92,q.y);
        const shade=(.75+.223*rand())*(1+.217*cos(t));
        const col=y>7.36&&cos(t)>.56?[.491,.51,.272]:[.631,.568,.504];
        row.push(ctx.vertex(q,col,5,shade));
      }
      if(prev)for(let i=0;i<sides;i++){
        const k=(i+1)%sides;
        ctx.ids.push(prev[i],row[i],row[k],row[k],prev[k],prev[i]);
      }
      prev=row;
    }
  }
  if(mark.shape==='stone'){
    windowRock();
    cypress(7.77,95718.63,6.38,-.153); cypress(8.51,95720.8,5.84,-.138);
    cypress(9.23,95749.36,7.21,-.18); cypress(7.82,95751.63,6.27,-.14);
    cypress(-8.23,95745.54,8.83,-.061);
    lodge(9.86,95766.91,5.63,6.63,3.53);
  }
  if(mark.shape==='falls'){
    // An open headrace turns into a return chute over a suspended water
    // wheel; two bent frames transfer the shaft into the lower retaining wall.
    const p=at(-10.91,9214.37);p.y=193.28;
    const q=(x,y,z)=>shift(p,x,y,z);
    const f=(x,a,r)=>q(x,r*cos(a),r*sin(a));
    const n=low?16:28;
    for(let j=0;j<n;j++){
      const a=tau*j/n,b=tau*(j+1)/n;
      for(const t of [-1,1]){
        const x=t*.64;
        rail(f(x,a,1.88),f(x,b,1.88),.093,wood);
        rail(f(x,a,1.61),f(x,b,1.61),.074,wood);
        if(j%2===0)rail(q(x,0,0),f(x,a,1.85),.065,wood);
      }
      quad(f(-.77,a,1.62),f(-.77,a,2.11),f(.77,a,2.11),f(.77,a,1.62),wood,4);
      rail(f(-.77,a,2.02),f(.77,a,2.02),.044,bone);
    }
    rail(q(-1.54,0,0),q(1.64,0,0),.121,iron);
    for(const side of [-1,1]){
      const x=side*1.23;
      const y=Math.min(ground(q(x,0,-1.43)),ground(q(x,0,1.44)))-.54-p.y;
      box(q(x,y,0),.72,-1.62-y,2.89,stone,6);
      for(const t of [-1,1])rail(q(x,-1.68,t*1.22),q(x,.32,0),.141,wood);
      box(q(x,-.17,0),.46,.39,.691,wood,4);
    }
    lodge(11.23,9229.46,4.64,6.21,3.25);cypress(8.92,9224.7,6.29,-.044);
    cypress(13.48,9224.19,6.87,-.05);
    cypress(7.27,9236.53,6.86,-.043);
  }
  if(mark.shape==='walls'){
    lodge(-10.9,39622.64,4.67,4.72,3.21,true);
    lodge(9.74,39645.64,4.68,4.91,3.29);
    lodge(13.89,39654.47,5.43,7.18,4.17);
    lodge(8.53,39677.15,5.17,6.73,3.39);
    for(const a of [[6.74,39634,5.18],[11.76,39636,8.74],[12.83,39639,7.76],[5.83,39650,6.26],
        [10.6,39664.8,8.16],[-6.52,39625.47,5.63],[-7.38,39617.44,6.06],[-6.36,39669.47,8.74],
        [-8.17,39672.47,7.13],[-10.12,39673.76,8.83]])cypress(...a);
    for(let i=0;i<6;i++){
      const d=39626+6.43*i,y=297.1-.013*(d-39626);
      const m=at(-9.17,d);m.y=y;
      const p=(x,t,z)=>shift(m,x,t,z);
      for(const v of [-1,1]){
        const a=p(.25,-.32,.57*v), b=p(.65,-3.13,.67*v);
        quad(p(.03,-.32,.57*v),a,b,p(.05,-3.13,.67*v),bone,6);
        quad(b,p(.77,-3.63,.73*v),p(.09,-3.63,.73*v),p(.05,-3.13,.67*v),stone,6);
      }
      quad(p(.25,-.32,-.57),p(.25,-.32,.57),p(.65,-3.13,.67),p(.65,-3.13,-.67),bone,6);
      const feet=Math.min(-4.13,ground(p(.83,0,0))-y-.42);
      box(p(.332,feet,0),1.04,-3.13-feet,1.467,stone,6);
      box(p(.332,-3.49,0),1.16,.37,1.58,bone,6);
      if(i!==5){
        for(let j=0;j<5;j++){
          if((i===2&&j>2)||(i===3&&j===0))continue;
          const along=d+j*1.286, a=at(-9.34,along);
          a.y=y+.26-.013*j*1.286;
          const h=.47+.259*rand();
          box(a,.46,h,.84,bone,6);
          box(shift(a,0,h,0),.526,.11,.92,stone,6);
        }
      }
    }
  }
}
