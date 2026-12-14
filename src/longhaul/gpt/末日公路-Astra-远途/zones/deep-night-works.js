// Alpine road crew's timber stores, inspection bays and fuel islands.
// All coordinates are in local tangent metres, independent of the viewer.
import {finish} from './deep-night-massif.js';
import {wind,markers,sign,smooth} from './waterside-kit.js';
import {terrainContact} from './terrain-contact.js';

const titles=['NORTH PASS','BIRCH & PINE','EAGLE NEST','GLACIER 19','ANTLER GAP','LAST LIGHT','BLUE RIDGE','ICE RIVER','ARRAY WEST','TWELVE BENDS','FIRST LIGHT'];
const yards=['rescue','workshop','weigh','workshop','rescue','dark','weigh','rescue','workshop','weigh','dark'];
const towers=[[55486,-1],[80492,1]];
const {abs,cos,sin}=Math;
export function cutSite(ctx,stations){
 const {group,road,start,length,widthAt,anchor}=ctx,sites=[];
 for(const [k,s] of stations.entries())if(s>=start-46&&s<start+length+46)
  sites.push({s,f:k%2?1:-1,k,kind:yards[k],big:true});
 markers(start-28,length+56,1573,719,450,145,(u,k,s)=>{
  if(s<40||s>=ctx.zone.length-30||wind(k,53)<.18||stations.some(m=>abs(s-m)<144)||towers.some(([m])=>abs(s-m)<79))return;
  sites.push({s,f:wind(k,17)<.49?-1:1,k,kind:['salt','garage','relay'][Math.abs(k)%3],big:false});
 });
 for(const a of sites){
  const {s,f,big}=a,u=s-start,p=road(u),slope=(road(u+6).x-road(u-6).x)/12,angle=Math.atan(slope),co=cos(angle),si=sin(angle);
  const h=p.y+(big?.22:.14);
  const at=(x,y,z)=>{const q=p.clone();q.x+=co*f*x+si*z;q.z+=si*f*x-co*z;q.y=h+y;return q;};
  Object.assign(a,{u,h,at,angle,width:widthAt(u)});
  // Cut the actual terrain, not driving physics or the common geographic
  // blend. Process both tiles when a precinct crosses a stream boundary.
  const ground=group.children.filter(o=>o.name==='route-ground')[f<0?0:1];
  if(!ground)continue;
  const {position:pos,routeXY:xy,worldHeight:wh,normal}=ground.geometry.attributes;
  const far=big?24:16,front=big?18:7;
  for(let i=0;i<pos.count;i++){
   const worldX=pos.getX(i)-p.x,worldZ=pos.getZ(i)-p.z;
   const x=f*(co*worldX+si*worldZ),z=si*worldX-co*worldZ;
   if(x>far+9||x<3.1||abs(z)>front+10)continue;
   const edge=abs(xy.getX(i))-widthAt(-pos.getZ(i));
   const mix=smooth(.12,Math.max(1.31,7.03-a.width),edge)*(1-smooth(far,far+9,x))*(1-smooth(front,front+10,abs(z)));
   if(!mix)continue;
   const y=pos.getY(i)*(1-mix)+mix*(h-.34);
   pos.setY(i,y);wh.setX(i,anchor.y+y);
   normal.setXYZ(i,normal.getX(i)*(1-mix),normal.getY(i)*(1-mix)+mix,normal.getZ(i)*(1-mix));
  }
 }
 const occupied=(s,f,x,r=0)=>sites.some(a=>a.f===f&&abs(s-a.s)<(a.big?21:9)+r&&abs(x)<(a.big?26:17)+r)
   ||towers.some(([t,g])=>g===f&&abs(s-t)<29+r&&abs(x)<36+r)
   ||(abs(s-31248)<13+r||abs(s-92948)<13+r)&&abs(x)<25+r;
 return {sites,occupied,snap:terrainContact(group,ctx.ground).snap};
}
export function buildWorks(ctx,b,site,snap){
 const {THREE:T,road,low,group,widthAt}=ctx;
 const {at:A,k,f,s,big,angle,kind}=site;
 const open=!['dark','salt','weigh'].includes(kind),style=k%3;
 const metal=style===0?0x768991:style===1?0x81959e:0x786d62;
 const timber=style===0?0x98734d:style===1?0x875f43:0x867361;
 const warm=open?0xffbc6c:0x6b7276,beam=0x594538,steel=0x48596a,ice=0x9db1be;
 const rot=bank=>new T.Quaternion().setFromEuler(new T.Euler(0,-angle,f*bank,'YXZ'));
 const B=(x,y,z,w,t,d,col,bank=0,lit=0)=>b.box(A(x,y,z),w,t,d,col,rot(bank),lit);
 const L=(x,y,z,X,Y,Z,d,col,bent='box')=>b.line(A(x,y,z),A(X,Y,Z),d,col,bent);
 const tapped=(p,offset=0)=>snap(-p.z,p.x-road(-p.z).x,offset);
 const bins=new Map();
 function plane(key,pts,scale=2.72){
  if(!bins.has(key))bins.set(key,{p:[],uv:[],i:[]});
  const {p,uv,i}=bins.get(key),n=p.length/3;
  const ax=pts[1].clone().sub(pts[0]).normalize(),normal=ax.clone().cross(pts[2].clone().sub(pts[0])).normalize(),ay=normal.cross(ax);
  const vertical=Math.abs(normal.y)<.32;for(const v of pts){p.push(v.x,v.y,v.z);const d=v.clone().sub(pts[0]);uv.push(ax.dot(d)/scale,key==='wood'&&vertical?v.y/scale:ay.dot(d)/scale);}
  i.push(n,n+1,n+2);if(pts.length===4)i.push(n,n+2,n+3);
 }
 const oak=[0x857154,0x8e6a4c,0x9b7c5d,0x725944],masonry=[0x677178,0x889293,0x73756c,0x757f85,0x555f61];
 const boardTone=n=>oak[n%oak.length];
 function slab(x,y,z,w,H,d,browser){
   B(x,y,z,w,H,d,browser);
 }
 function facingHeader(x0,x1,z,wall,q){
   if(!big)return;
   for(let j=0;j<3;j++){
    const size=(x1-x0)/(9+(j%2)),count=Math.floor((x1-x0)/size)-1;
    for(let n=0;n<count;n++){
      const m=(j*27+n*13)%27;
      const x=x0+(n+.5+(j%2)*.46)*size,w=size*(.89+.07*wind(m,42)),proj=.137+.116*wind(m,17);
      slab(x,.152+j*.227,z+q*.14,w,.182,proj,masonry[m%masonry.length]);
    }
   }
 }
 const span=big?15.6:5.8,X=big?15.72:11.48,W=big?4.54:2.47;
 const D=big?7.21+style*.64:3.36,wall=big?4.92+style*.42:3.19,peak=wall+(big?3.16:1.57),left=X-W,right=X+W;
 const pad=big?22.8:15.4,X0=big?7.17:7.74;
 // Rock-faced foundation follows the grade at the first site (10% downhill).
 const edge=z=>{
  const q=A(X0,0,z),a=-q.z;return snap(a,f*(widthAt(a)+.26),.023);
 };
 const foot=(p)=>{const q=tapped(p,-.19);q.y=Math.min(p.y-.12,q.y);return q;};
 function skirt(a,c){plane('wall',[a,c,foot(c),foot(a)]);}
 const bands=big?20:8;
 for(let j=0;j<bands;j++){
  const z=-span+2*span*j/bands,Z=z+2*span/bands;
  plane('roof',[edge(z),edge(Z),A(X0,0,Z),A(X0,0,z)],4.28);
  plane('roof',[A(X0,0,z),A(X0,0,Z),A(pad,0,Z),A(pad,0,z)],4.28);
  skirt(A(pad,0,z),A(pad,0,Z));
  if(j%3===0)B((X0+pad)*.5,.012,z,pad-X0,.018,.03,0x40474d);
 }
 for(const q of [-1,1]){
  const z=span*q;skirt(edge(z),A(X0,0,z));
  for(let j=0;j<9;j++)skirt(A(X0+(pad-X0)*j/9,0,z),A(X0+(pad-X0)*(j+1)/9,0,z));
 }
 // Sawn joists sit on dressed stone; independently recessed mullions.
 const apron=big?.58:.31;
 B(X,apron*.5,0,2*W,apron,2*D,0x787b7b);
 plane('wall',[A(left,0,-D),A(right,0,-D),A(right,apron,-D),A(left,apron,-D)]);
 plane('wood',[A(right,apron,-D),A(right,apron,D),A(right,wall,D),A(right,wall,-D)],1.63);
 for(const q of [-1,1]){
  const z=q*D;
  plane('wood',[A(left,apron,z),A(right,apron,z),A(right,wall,z),A(left,wall,z)],1.37);
  plane('wood',[A(left,wall,z),A(right,wall,z),A(X,peak,z)],1.55);
  facingHeader(left,right,z,wall,q);
  if(big)for(let j=0;j<17;j++){
   const n=j*19+k,xx=left+.31+j*.475;
   const cap=peak-(peak-wall)*abs(xx-X)/W-.163;
   B(xx,(wall+cap)*.5,z+q*(.041+.01*wind(n,11)),.425,cap-wall,.102,boardTone(j+k));
   if(j%4===1)for(const y of [wall+.27,wall+.50])B(xx+.119,y,z+q*.102,.027,.027,.028,0x60717a);
  }
  B(X,wall,z+q*.12,2*W+.24,.24,.29,timber);
  for(const side of [-1,1]){
   const xx=X+side*W;
   B(xx,wall*.5,z,.29,wall,.33,timber);
   if(big){
    B(xx,.74,z,.426,.32,.418,metal);
    for(const off of [-.080,.080])for(const y of [wall-.861,wall+.094])
      B(xx+off,y,z+q*.182,.046,.065,.043,ice);
    B(xx+side*.32,wall-.552,z+q*.219,.892,.158,.201,metal);
   }
   L(xx,wall,z+q*.18,X,peak,z+q*.18,.212,metal);
   L(xx,wall-1.18,z+q*.135,xx-side*1.23,wall,z+q*.135,.169,timber);
   L(X,wall,z+q*.18,X+side*W*.51,peak-(peak-wall)*.51,z+q*.18,.148,timber);
   if(big)for(let n=1;n<=5;n++)B(X+side*n*.69,wall*.54,z+q*.075,.082,wall*.91,.12,beam);
  }
  B(X,(wall+peak)*.5,z+q*.205,.186,peak-wall,.17,timber);
  if(q>0)continue;
  const zf=z-.174;
  for(let j=0;j<(big?2:1);j++){
   const xc=big?X+(j-.5)*4.14:X,w=big?3.45:3.31;
   B(xc,wall*.43,zf,w,wall*.78,.145,0x303c47);
   for(let n=0;n<(low?6:13);n++){
    const N=low?6:13,xx=xc-w*.46+w*.92*(n+.5)/N;
    B(xx,wall*.42,zf-.084,w*.89/N,wall*.74,.081,n%2?metal:steel);
   }
   B(xc,wall*.57,zf-.142,w*.91,wall*.168,.048,j?0xeea358:warm,0,+open);
   for(const a of [-1,0,1])B(xc+a*w*.307,wall*.57,zf-.175,.081,wall*.19,.086,steel);
   for(const a of [-1,1]){
    B(xc+a*w*.5,wall*.44,zf-.185,.152,wall*.87,.171,beam);
    L(xc+a*w*.479,.18,zf-.17,xc,wall*.412,zf-.17,.114,timber);
   }
   B(xc,wall*.86,zf-.29,w+.18,.123,.84,metal);
   B(xc,wall*.835,zf-.56,w*.63,.076,.156,warm,0,+open);
   if(open)b.glow(A(xc,wall*.812,zf-.56),1.95,0xffb669,.55,.58);
  }
 }
 const bays=big?6:3,step=2*D/bays;
 for(let j=0;j<bays;j++){
  const z=-D+(j+.5)*step;
  const lit=open?wind(j,k+17)>.16:j===bays-1;
  B(left,.81,z,.22,1.62,step,beam);
  if(big){
   for(let n=0;n<6;n++){
    const q=z+step*((n+.5)/6-.5),x=left-.133-.009*wind(n+j,44);
    B(x,.86,q,.071,1.48,step*.146,boardTone(n+j));
    if((j+n)%2===1)for(const y of [.29,1.37])B(x-.051,y,q,.029,.035,.029,steel);
   }
   B(left-.168,.185,z,.192,.251,step-.038,metal);
  }
  B(left,wall-.65,z,.22,1.31,step,metal);
  B(left-.04,wall*.5,z+.5*step,.32,wall,.206,timber);
  B(left-.12,1.57,z,.46,.146,step+.02,timber);
  B(left+.56,wall*.53,z,.16,wall*.756,step,lit?0xe2a367:0x293848,0,+lit);
  B(left-.048,wall*.541,z,.19,wall*.402,.086,steel);
  B(left-.043,wall*.608,z,.19,.086,step,steel);
  if(big){
   for(const g of [-1,1]){
    B(left-.029,wall*.524,z+g*.39*step,.072,wall*.43,.146,metal);
    B(left+.44,wall-.821,z+g*.39*step,.346,.137,.161,warm,0,+lit);
   }
   // Frost collects along believable drip edges, not the whole surface.
   for(let j=0;j<4;j++)if(wind(j+17*k+8,772)>.40){
    const drop=.112+.221*wind(j+j*7,21);
    b.tip(A(left-.48,1.63-drop*.5,z+step*(j/4-.37)),.087,drop,.074,0x809aa4);
   }
  }
  if(lit)for(const d of [-1,1])B(left+.168,wall*.525,z+d*.38*step,.11,wall*.507,.14,0x86644a);
  L(left-.12,wall-1.21,z+.44*step,left-.82,wall-.305,z+.44*step,.174,timber);
 }
 for(const q of [-1,1]){
  const eave=X+q*(W+.87),top=wall-.87*(peak-wall)/W;
  plane('roof',[A(X,peak,-D-.81),A(eave,top,-D-.81),A(eave,top,D+.81),A(X,peak,D+.81)],2.42);
  B(eave,top,0,.156,.192,2*D+1.79,ice);
  // Segmented zinc gutter and weather-worn rafter tails, with a leader at
  // the end of the shed instead of a bright uninterrupted rim strip.
  if(big)for(let z=-D-.72;z<D+.68;z+=.59){
   B(eave+q*.071,top-.117,z,.298,.142,.568,(Math.floor(z*13.13)&3)?0x71848c:0x8fa7ac);
   if(Math.floor(z*6.74)%2===0)B(eave-q*.173,top-.292,z,.56,.241,.225,boardTone(Math.abs(Math.floor(z*13))));
  }
  if(big)for(const z of [-D-.49,D+.49]){
   const x=eave+q*.148;
   L(x,top-.145,z,x+q*.124,top-.59,z+.05,.128,metal,'rod');
   L(x+q*.124,top-.59,z+.05,x+q*.124,.418,z+.05,.116,metal,'rod');
   for(const y of [1.21,2.77,4.08])B(x+q*.124,y,z+.05,.205,.061,.178,0x647885);
  }
  for(let j=-D-.81;j<=D+.82;j+=low?1.29:.79)L(X,peak+.035,j,eave,top+.035,j,.056,metal);
  for(const side of [-1,1]){
   const z=side*(D+.81);
   L(X,peak-.047,z,eave,top-.047,z,.221,ice);
   L(eave,top,z-.83*side,eave,.34,z-.83*side,.109,metal,'rod');
  }
  B(X+q*(W-.17),wall+.207,0,.084,.145,D*1.82,metal);
 }
 B(X,peak+.067,0,.228,.17,2*D+1.78,ice);
 B(X+1.58,peak-.04,D*.53,.87,2.86,.79,steel);
 B(X+1.58,peak+1.42,D*.53,1.06,.172,.98,metal);
 for(const q of [-1,1])b.rod(A(X+1.58+q*.21,peak+1.81,D*.53),.24,.65,.24,steel);
 if(big){
  // Original dispensers share an island. Swept hoses are segmented curves.
  const deck=4.31;
  B(8.88,deck,0,5.74,.249,10.62,steel);
  B(6.012,deck,0,.114,.279,10.72,metal);
  B(5.941,deck+.066,0,.041,.066,10.7,0x8dcfc7,0,+open);
  for(let n=-4;n<=4;n++)B(8.94,deck-.174,n*1.24,5.65,.173,.139,metal);
  for(const q of [-1,1]){
   const z=q*2.75;
   B(9.42,.19,z,.72,.38,.73,metal);
   B(9.42,deck*.5,z,.21,deck,.22,steel);
   L(9.42,deck-1.52,z,7.74,deck-.18,z,.153,metal);
   L(9.42,deck-1.03,z,10.74,deck-.18,z,.153,metal);
   B(7.67,.084,z,1.25,.17,2.27,metal);
   B(7.69,.72,z,.66,1.14,.71,style===1?0x4b8186:0xaf6047);
   B(7.69,1.421,z,.735,.52,.846,0xc8b9a3);
   B(7.311,1.451,z,.035,.192,.532,0x91b2b6,0,+open);
   B(7.69,1.692,z,.792,.088,.921,steel);
   for(let j=0;j<10;j++){
    const hose=a=>A(7.694-.351*a,.912-.63*sin(Math.PI*a)+.31*a,z+q*(.39+.37*sin(Math.PI*a)));
    b.line(hose(j/10),hose((j+1)/10),.056,0x262a2e,'rod');
   }
   B(7.6,deck-.34,z,1.57,.093,.32,warm,0,+open);
   if(open)b.glow(A(7.6,deck-.4,z),1.83,0xffbd72,.63,.57);
   for(const n of [-1,1])b.rod(A(7.6,.44,z+n*1.13),.12,.89,.12,0xb39055);
  }
  B(7.51,2.34,-11.67,.212,4.68,.206,steel);
  const board=A(7.51,3.63,-11.69);b.box(board,3.56,1.21,.21,metal);
  board.z+=.117;
  sign(ctx,board,titles[k],'SERVICE   ·   '+Math.floor(s/1000)+' KM',3.44,1.09,'#ffd394','#263c44');
  if(kind==='workshop'||kind==='rescue'){
   for(let j=0;j<4;j++){
    const z=D+1.2+j*1.53;
    B(15.45,1.91,z,7.1,3.79,1.52,j%2?steel:metal);
    B(11.89,2,z,.151,3.98,.139,timber);
    L(11.92,.36,z,11.92,3.83,z+1.37,.108,metal);
   }
   B(15.2,4.02,D+3.52,7.88,.18,6.98,metal,-.081);
   B(11.34,4.29,D+3.52,.142,.239,6.98,ice);
  }
  if(open&&!low){
   const light=new T.PointLight(0xffba73,68,16,2);light.position.copy(A(8.1,3.18,-3.95));group.add(light);
  }
 }
 if(s!==103097&&(kind==='relay'||kind==='weigh'||kind==='dark'||k===0)){
  const cx=big?18.2:13.94,z=big?12.97:4.15,H=big?15.6:8.54;
  const limb=(j,t)=>A(cx+(.87-.66*t)*cos(j*2.0944),t*H,z+(.87-.66*t)*sin(j*2.0944));
  for(let j=0;j<3;j++){
   b.line(limb(j,0),limb(j,1),.135,metal,'rod');
   for(let i=0;i<8;i++){
    b.line(limb(j,i/8),limb(j+1,(i+1)/8),.067,steel);
    b.line(limb(j,i/8),limb(j+1,i/8),.079,metal);
   }
  }
  b.rod(A(cx,H+.71,z),.16,1.87,.16,metal);
  B(cx,H+1.63,z,.24,.28,.24,0xe85b46,0,1);b.glow(A(cx,H+1.7,z),1.37,0xff6a45,.75);
 }
 // The last station was converted into a fire watch. An actual stacked
 // octagonal lantern, not a luminous roof primitive. The shutter panels,
 // balcony, ladder landings, weather vane and drip edge have independent
 // radial sections, so that the silhouette holds on the way past the site.
 if(big&&s===103097){
  const cx=17.19,cz=-12.03,floor=8.92,cap=floor+2.71,diag=2.16;
  const amber=0xffbf72,plank=0x916849,frame=0x65727c;
  B(cx,.18,cz,6.62,.36,6.37,frame);
  for(const q of [-1,1]){
   for(const r of [-1,1]){
    const x=cx+q*diag,z=cz+r*diag;
    B(x,.53,z,.91,.53,.93,0x81898a);
    B(x,4.72,z,.391,8.21,.411,plank);
    for(const y of [1.28,4.46,7.96]){
     B(x,y,z,.452,.241,.461,frame);
     B(x+q*.221,y,z+r*.14,.039,.108,.066,ice);
     B(x+q*.14,y,z+r*.221,.074,.084,.042,ice);
    }
    for(const y of [.73,4.65,8.51])B(x,y,z,.438,.251,.459,frame);
   }
   for(let n=0;n<2;n++){
    const y=.76+n*3.88,Y=y+3.81;
    B(cx,y,cz+q*diag,4.77,.234,.26,plank);
    B(cx+q*diag,y,cz,.26,.234,4.77,plank);
    for(const side of [-1,1]){
     L(cx+diag*side,y,cz+q*diag,cx-diag*side,Y,cz+q*diag,.175,plank);
     L(cx+diag*q,y,cz+side*diag,cx+diag*q,Y,cz-side*diag,.155,plank);
    }
   }
  }
  // Alternating staircase flights and their handrails behind the open truss.
  for(let n=0;n<4;n++){
   const x=cx+(n%2?1:-1)*.85,q=n%2?1:-1,y=.38+2.12*n;
   B(cx,y,cz+1.79*q,3.86,.14,.83,metal);
   for(let i=0;i<11;i++)B(x,y+(i+1)*2.12/11,cz+q*(1.48-3.02*i/10),1.51,.121,.32,metal);
   for(const a of [-1,1]){
    L(x+.71*a,y,cz+q*1.56,x+.71*a,y+2.11,cz-q*1.56,.151,beam);
    L(x+.71*a,y+.83,cz+q*1.56,x+.71*a,y+2.94,cz-q*1.56,.073,ice);
    L(x+.71*a,y,cz+q*1.56,x+.71*a,y+.83,cz+q*1.56,.079,ice);
   }
  }
  const ring=(j,r,y)=>A(cx+r*cos((j+.5)*Math.PI/4),y,cz+r*sin((j+.5)*Math.PI/4));
  const strip=(j,r,y,Y,d,col,lit=0)=>{
   const a=ring(j,r,(y+Y)*.5),c=ring(j+1,r,(y+Y)*.5),mid=a.clone().lerp(c,.5);
   const axis=c.clone().sub(a),yaw=Math.atan2(-axis.z,axis.x);
   b.box(mid,a.distanceTo(c)+.018,Y-y,d,col,[0,yaw,0],lit);
  };
  for(let i=0;i<8;i++){
   const rail=3.37;
   plane('wood',[A(cx,floor,cz),ring(i,rail,floor),ring(i+1,rail,floor)]);
   strip(i,rail,floor-.369,floor,.24,plank);
   for(const y of [.10,.57,1.04])strip(i,rail,floor+y,floor+y+.079,.092,ice);
   for(const delta of [0,.5])b.line(ring(i+delta,rail,floor),ring(i+delta,rail,floor+1.11),.091,frame);
   strip(i,2.41,floor,floor+.85,.217,plank);
   strip(i,2.21,floor+.85,cap-.38,.096,[1,4,7].includes(i)?0xc27c45:amber,1);
   strip(i,2.43,cap-.38,cap,.21,metal);
   for(const y of [floor+.84,cap-.38,cap-.73])strip(i,2.43,y-.067,y+.067,.214,plank);
   for(const delta of [0,.5])b.line(ring(i+delta,2.39,floor),ring(i+delta,2.39,cap),delta?.11:.19,beam);
   plane('roof',[ring(i,3.08,cap-.09),ring(i+1,3.08,cap-.09),A(cx,cap+1.63,cz)]);
   strip(i,3.08,cap-.24,cap-.07,.153,ice);
   b.line(ring(i,3.09,cap-.05),A(cx,cap+1.67,cz),.104,ice);
  }
  b.glow(A(cx,floor+1.65,cz-2.32),4.24,0xff9843,.49,.63);
  b.rod(A(cx,cap+2.06,cz),.095,2.73,.095,metal);
  L(cx-.92,cap+3.12,cz,cx+.91,cap+3.12,cz,.081,metal);
  B(cx+.73,cap+3.14,cz,.46,.453,.085,0xb86643);
  B(cx,cap+3.47,cz,.17,.17,.17,0xff563c,0,1);
  b.glow(A(cx,cap+3.49,cz),1.38,0xff5833,.83);
  if(!low){const light=new T.PointLight(0xff9d56,54,12,2);
   light.position.copy(A(cx,floor-.92,cz-2.31));group.add(light);}
 }
 for(const [key,{p,uv,i}] of bins){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,finish(ctx,key));mesh.name='boreal '+kind+' / '+key;group.add(mesh);
 }
}

