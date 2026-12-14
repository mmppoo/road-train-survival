import {channelVaults} from './rain-channel-vault.js';
import {headlands} from './rain-headlands.js';
import {pumpCasing,refuges,portal} from './rain-dockworks.js';
import {terrainContact} from './terrain-contact.js';
import {fabric,deckBay,tower} from './deep-rain-fabric.js';
import {gallery,harbour,quayDetail} from './deep-rain-harbour.js';
import {rainCues} from './waterside-light-cues.js';
import {deepenForecourts} from './waterside-forecourts.js';
import {squallSky} from './rain-squall-sky.js';
import {blendTint,batch,markers,each,smooth,wind,choose,segmented,sign,plants,floodEnvironment,channelMist,shorePoints,nearPlantWind} from './waterside-kit.js';

export const spec={id:'rain',label:'暴雨大桥',subtitle:'海堤、航道与风暴眼',length:108000,seed:850139,
  halfWidth:5.04,curvature:.38,elevation:.083,baseElevation:6.4,wetness:.90,waterLevel:0,terrainLight:.71,fogDensity:.00198,daylight:1.82,sun:0xc5d9e8,
  palette:{sky:0x223b50,horizon:0x8c9da6,fog:0x738a9a,ground:0x738990,shoulder:0x657878,asphalt:0x263845,lane:0xe6d49e},
  // Distances are the modeled features; approachKm leaves room to see them from the standard riding camera.
  landmarks:[
    {km:.084,approachKm:.031,title:'第一航道'}, {km:10.314,approachKm:10.201,title:'弃港拖船'},
    {km:21.279,approachKm:21.187,title:'礁门索桥'}, {km:31.940,approachKm:31.810,title:'断电堆场'},
    {km:44.401,approachKm:44.287,title:'锚地外滩'}, {km:56.175,approachKm:56.031,title:'潮门'},
    {km:66.517,approachKm:66.416,title:'深水跨线'}, {km:78.546,approachKm:78.446,title:'汊口索塔'},
    {km:91.204,approachKm:91.126,title:'弃泊外海'}, {km:101.546,approachKm:101.459,title:'双塔外堤'}
  ]
};
function shoreSector(s,f){
  const width=f<0?.24:.04;
  let p=smooth(.32,.76,Math.sin(s*.00092+.92*f)+.55*Math.sin(s*.000312+f*2.81)-width);
  // Keep the three fully authored tidal inlets clear of land.
  for(const hero of [225,1100,10328,21189,31940,44401,56170,66280,78273,91311,102312]){
    if(Math.abs(s-hero)<450)p*=smooth(180,450,Math.abs(s-hero));
  }
  return p;
}
function dockNear(s,f){
  return (f===-1?-1:1)*Math.sin(s*.00067+f*Math.sin(s*.00023+1.1));
}
export function terrainHeight({s,x,edge:e,base,noise:n}){
  const f=x<0?-1:1;
  const where=dockNear(s,f);
  const farBank=smooth(52,229,e)*(smooth(-.08,.70,where)*(8.98+10.4*n(s+x*.54,783,15))-4.4);
  const embank=-4.6*smooth(.85,12.8,e)*(1-smooth(20.,62.,e));
  const bathy=-6.45-4.86*smooth(9,115,e);
  const marsh=8.3*smooth(50,142,e)*smooth(.08,.94,where);
  const shallow=shoreSector(s,f);
  const shelf=shallow*(16.93+2.90*smooth(10,80,e)+3.91*n(s+x*.70,361,227));
  return .54*(1-smooth(.7,4.9,e))+smooth(1.05,17.,e)*
    (embank+bathy+marsh+farBank+shelf+(4.4*n(s+x*.61,247,71))*smooth(18,100,e)-base);
}
export function roadShape({s,nominal}){
  if(s<0)return nominal;
  const a=.5*(shoreSector(s,1)+shoreSector(s,-1));
  const blend=smooth(368,1720,s);
  return {...nominal,x:nominal.x+blend*a*(25*Math.sin(s*.00393)+9.8*Math.sin(s*.0121))};
}
const tidehouse={s:56038,f:-1,casting:[7.135,4.464,3.03]};
const portStarts=[168,5070,10328,21189,31940,44401,56170,66280,78273,91311,102312];
export function terrainColor({s,x,edge:e}){
  const f=x<0?-1:1, land=shoreSector(s,f);
  const crumbs=.56+.21*Math.sin(s*.0243+x*.28)+.23*Math.cos(s*.0484-x*.36);
  const wet=blendTint(0x344945,0x718578,crumbs);
  const sea=blendTint(0x435b66,0x55696b,crumbs);
  return blendTint(sea,wet,land*smooth(2.6,9.91,e));
}
// The decorative joint rides the actual paved triangles, not the analytical
// road centreline. At the crown, and in the Snow approach where the deck
// narrows, the two are centimetres apart. Bind this once per owning section.
function bridgeDeck(geometry,length){
  const a=geometry.attributes.position.array;
  let stride=1;
  while(stride*3<a.length&&a[stride*3+2]===a[2])stride++;
  const rows=a.length/(stride*3)-1, cols=stride-1;
  const bound=(x,l,h)=>Math.max(l,Math.min(h,x));
  function slice(u){
    const j=bound(Math.floor(u*rows/length),0,rows-1),p=j*stride*3,q=p+stride*3;
    const v=bound((-u-a[p+2])/(a[q+2]-a[p+2]),0,1);
    const left=a[p]+v*(a[q]-a[p]),k=cols*3,right=a[p+k]+v*(a[q+k]-a[p+k]);
    return {p,q,v,left,right};
  }
  function height({p,q,v,left,right},x){
    x=bound(x,left,right);
    const i=3*bound(Math.floor(cols*(x-left)/(right-left)),0,cols-1);
    const L=p+i,R=L+3,M=q+i,N=M+3;
    const dx=a[L]+v*(a[N]-a[L]),dy=a[L+1]+v*(a[N+1]-a[L+1]);
    const x0=a[L]+v*(a[M]-a[L]),y0=a[L+1]+v*(a[M+1]-a[L+1]);
    const x1=a[R]+v*(a[N]-a[R]),y1=a[R+1]+v*(a[N+1]-a[R+1]);
    return x<=dx?y0+(dy-y0)*bound((x-x0)/Math.max(1e-7,dx-x0),0,1)
           :dy+(y1-dy)*bound((x-dx)/Math.max(1e-7,x1-dx),0,1);
  }
  return {slice,height};
}
function expansionJoint(T,box,deck,h,low){
  const here=deck.slice(h),before=deck.slice(h-.133),after=deck.slice(h+.133);
  const left=Math.max(here.left,before.left,after.left),right=Math.min(here.right,before.right,after.right);
  const cut=.012,span=right-left-2*cut,mid=(left+right)*.5;
  const axisX=new T.Vector3(),axisY=new T.Vector3(),axisZ=new T.Vector3(),basis=new T.Matrix4(),rot=new T.Quaternion();
  // Existing instanced steel and dark seal. Thin top faces follow the
  // underlying facets; the rest is buried so the 9cm rail-shaped step is gone.
  function strip(x,u,w,depth,top,thick,tint){
    const m=deck.slice(u),a=deck.slice(u-depth*.5),b=deck.slice(u+depth*.5),y=deck.height(m,x);
    const dx=(deck.height(m,x+w*.5)-deck.height(m,x-w*.5))/w;
    const dz=(deck.height(a,x)-deck.height(b,x))/depth;
    axisX.set(1,dx,0).normalize();axisY.set(-dx,1,-dz).normalize();
    axisZ.crossVectors(axisX,axisY).normalize();
    rot.setFromRotationMatrix(basis.makeBasis(axisX,axisY,axisZ));
    const at=new T.Vector3(x,y+top,-u).addScaledVector(axisY,-.5*thick);
    box(at,w/axisX.x,thick,depth/axisZ.z,tint,rot);
  }
  const n=low?8:12,unit=span/n;
  for(let i=0;i<n;i++){
    const x=left+cut+(i+.5)*unit;
    strip(x,h,unit+.006,.255,.0026,.019,0x212d38);
    strip(x,h,unit-.002,.093,.0045,.018,0x4b6b7a);
  }
  if(!low){
    // Keep the original two staggered rows of low bolt heads. Distribute
    // them over the narrowed approach deck without a shoulder overhang.
    for(let i=-spec.halfWidth+.081;i<spec.halfWidth;i+=.155){
      const f=i/spec.halfWidth,uu=h+.040*(Math.round(i/.155)%2);
      strip(mid+f*(span*.5-.024),uu,.105,.132,.0067,.009,0x90a0a8);
    }
  }
}

// An actual steel catwalk and service grille at the main tide house. Cast
// skins carry drip marks, the grating has open diamonds, and hems catch
// light separately from the painted steel in each recess.
function tidehouseClose(ctx,b,g,u,f){
  const {road,low,THREE:T}=ctx;
  const root=road(u),slope=(road(u+5).x-road(u-5).x)*.1;
  const rail=0x647e85,cut=0x263943,iron=0x394e57,coat=0xcc8957,zinc=0xafbcb5;
  const q=(x,y,z)=>new T.Vector3(root.x+f*x+slope*z,root.y+y,root.z-z);
  const r=[0,-Math.atan(slope),0];
  const box=(x,y,z,W,h,d,c,k=0)=>b.box(q(x,y,z),W,h,d,c,r,k);
  const L=(x,y,z,a,h,d,w,c,k)=>b.line(q(x,y,z),q(a,h,d),w,c,k);
  function sweep(profile,a,z,ink){
    const A=profile.map(([x,y])=>q(x,y,a)),Z=profile.map(([x,y])=>q(x,y,z));
    g.loft(A,Z,ink,0,.77);
    g.cap(A,ink[0]);g.cap(Z,ink[0]);
  }
  // Perimeter of the concrete gallery, raised above a narrow drainage
  // slot. Outer chamfer overhangs the lower face and forms a real shadow.
  sweep([[6.58,-.355],[6.57,-.248],[6.844,-.158],[7.09,-.158],
    [7.17,-.246],[7.115,-.321],[6.84,-.336]],-8.91,8.91,
    [cut,iron,rail,zinc,rail,0x4c5e60,cut]);
  for(let j=0;j<15;j++){
    const z=-8.47+j*1.207;
    box(6.885,.023,z,.347,.098,1.17,iron);
    box(6.939,.081,z,.2,.025,1.16,rail);
    for(const x of [6.77,7.04]){
      box(x,.087,z-.465,.079,.019,.077,zinc);
      box(x,.087,z+.456,.079,.019,.077,zinc);
    }
    if(j%2===0){
      // Each base plate falls back to two mechanical fixings.
      box(6.807,.16,z,.37,.095,.313,rail);
      box(6.804,.54,z,.113,.683,.127,iron);
      L(6.81,.273,z,7.105,.102,z,.078,cut);
      if(!low)for(const d of [-.103,.103])b.rod(q(6.78,.225,z+d),.063,.086,.063,zinc);
    }
  }
  sweep([[6.72,.831],[6.72,.89],[6.756,.926],[6.911,.926],[6.946,.888],
    [6.946,.831],[6.903,.793],[6.775,.793]],-8.68,8.52,
    [rail,rail,zinc,rail,rail,iron,cut,iron]);
  for(const z of [-6.19,-1.47,3.41,7.01]){
    const p1=z-.67,p2=z+.67,high=.777,bottom=.207,x=6.842;
    for(const d of [p1,p2])L(x,bottom,d,x,high,d,.048,iron);
    for(const y of [bottom,high])L(x,y,p1,x,y,p2,.052,iron);
    if(low)continue;
    // Woven rods cut to the inside of the steel frame, never floating.
    const dn=high-bottom;
    for(const d of [-1,1])for(let a=p1-dn;a<p2+1e-3;a+=.116){
      const z0=Math.max(p1,a),z1=Math.min(p2,a+dn);
      if(z1-z0<.012)continue;
      const Y=z=>d>0?bottom+(z-a):high-(z-a),X=x+.012*d;
      L(X,Y(z0),z0,X,Y(z1),z1,.0125,0x71858a,'rod');
    }
  }
  // Fixed ventilator skin behind the most visible folded louvres. Multiple
  // angled faces expose unpainted hem, deep cavity, and rain-darkened underside.
  for(const z of [-6.6,0,4.4]){
    box(7.126,2.53,z,.145,2.291,1.77,cut);
    for(let j=0;j<12;j++){
      if(low&&j%2===1)continue;
      const y=1.48+j*.183,rib=.159+wind(j+z,31)*.043;
      sweep([[7.177,y+.064],[6.986,y-.030],[6.973,y-.087],
        [7.012,y-.102],[7.036,y-.061],[7.181,y+.019]],z-.88,z+.88,
        [0x657b83,rail,zinc,iron,cut,0x465c60]);
      if(!low)box(6.985,y-.086,z-.801,.04,.056,.06+(rib-.159),iron);
    }
    for(const d of [-.923,.923]){
      box(7.11,2.53,z+d,.316,2.378,.094,rail);
      if(!low)for(const y of [1.42,2.31,3.63])b.rod(q(6.944,y,z+d),.066,.058,.066,zinc,[0,0,-Math.PI/2]);
    }
    box(7.079,3.73,z,.37,.097,1.978,coat);
  }
  // Facing down under the eave: avoids an unexplained uniform wall glow.
  box(7.16,4.56,3.03,.231,.169,.613,iron);
  box(...tidehouse.casting,.159,.051,.497,0xffc796,1);
  b.glow(q(7.07,4.442,2.95),1.43,0xffb26e,.31,.68);
}

export function* buildSection(ctx){
  const {THREE:T,group,length,start,anchor,low,road,ground,rand}=ctx;
  const W=spec.halfWidth, b=batch(ctx),{box,line,rod,glow}=b;
  // The first tile also receives the engine's depth-biased Snow melt
  // overlay. The joint tops stay physically flush; only their local steel
  // and rubber decide the tie when the wet sheet is rendered over the deck.
  const inletJoints=start===0?[]:null,jointScale=new T.Vector3();
  const addJoint=inletJoints?(p,x,y,z,dye,rot)=>{
    const m=new T.Matrix4().compose(p,rot,jointScale.set(x,y,z));
    inletJoints.push([m,new T.Color(dye)]);
  }:box;
  const foot=spec.waterLevel-anchor.y;
  function fixed(u,x,h){const p=road(u,x);p.y=foot+h;return p;}
  const g=fabric(ctx);
  each(start,length,7.3,1.65,(u,k,s)=>{
    const t=road(u+3.65).sub(road(u-3.65)),rz=[Math.atan2(t.y,-t.z),-Math.atan2(t.x,-t.z),0];
    box(road(u,0,-.819),10.88,1.31,t.length()+.123,0x4f616b,rz);
    for(const f of [-1,1])deckBay(ctx,b,g,u,k,f,shoreSector(s,f)>.76);
  });
  yield;
  each(start,length,29,12,(u,k,s)=>{
    const keep=wind(Math.floor(k/8),19);
    for(const f of [-1,1]){
      if(keep>.59&&k%2===0&&f===-1)continue;
      const x=f*(W+.81), tip=f*(W-1.23);
      line(road(u,x,.39),road(u,x,6.18),.144,0x536f81,'rod');
      line(road(u,x,6.08),road(u,tip,6.72),.094,0x76959e,'rod');
      line(road(u,x,5.19),road(u,(x+tip)*.5,6.4),.072,0x879fac,'rod');
      box(road(u,x,.85),.247,.91,.262,0x496373);
      box(road(u,x,1.31),.264,.107,.283,0xb68a5d);
      box(road(u,tip,6.69),.678,.133,.389,0x354b57);
      box(road(u,tip,6.588),.644,.119,.375,0xffd785,null,1);
      glow(road(u-.12,tip,6.524),1.44,0xffb94c,.83,.78);
      if(!low)glow(road(u-.12,tip,5.54),1.83,0xffb85d,.098,1.61);
    }
  });
  const crossings=[84,247];
  for(const km of [2.2,4.2,7.01,10.3,14.9,18.5,21.15,25.17,28.7,32.12,36.9,41.07,44.45,48.61,52.08,56.37,60.41,63.07,66.47,70.85,74.23,78.52,82.74,86.31,91.13,96.02,101.37,105.97]){
    const seed=km*97,at=km*1000;
    crossings.push(at+189*wind(seed,75));
    if(wind(seed,44)>.46)crossings.push(at+215+298*wind(seed,17));
    if(wind(seed,17)>.81)crossings.push(at+640+129*wind(seed,21));
  }
  let jointDeck;
  crossings.forEach((s,k)=>{
    if((s<start-6.9||s>=start+length+6.9)||(k>=2&&(shoreSector(s,-1)>=.36||shoreSector(s,1)>=.45)))return;
    if(s>=start&&s<start+length){
      tower(ctx,b,g,s-start,k,[s-(crossings[k-1]??0),(crossings[k+1]??spec.length)-s]);
      portal(ctx,b,g,s-start,k);
    }
    for(const side of [-6.9,6.9]){
      const h=s-start+side;
      if(h<0||h>=length)continue;
      jointDeck??=bridgeDeck(group.getObjectByName('route-asphalt').geometry,length);
      expansionJoint(T,addJoint,jointDeck,h,low);
    }
  });
  // Do not place access buildings through fan stays or lock machinery.
  const stations=[[368,1],[15153,1],[tidehouse.s,tidehouse.f],[91002,1]];
  const free=s=>stations.every(([t])=>Math.abs(s-t)>39)&&crossings.every(t=>Math.abs(s-t)>125)&&portStarts.every(t=>Math.abs(s-t)>94)
    && Math.abs(s-15189)>41;
  refuges(ctx,b,g,crossings,free);
  const station=(u,f,k)=>{gallery(ctx,b,g,u,f,k);pumpCasing(ctx,b,g,u,f);if(start+u===tidehouse.s)tidehouseClose(ctx,b,g,u,f);};
  markers(start,length,782,317,224,871,(u,k,s)=>{
    if(free(s))station(u,k%3===0?-1:1,k);
  });
  for(const [s,f] of stations){
    if(s>=start&&s<start+length)station(s-start,f,Math.floor(s));
  }
  yield;
  yield* channelVaults(ctx,b,g);
  yield;
  yield* headlands(ctx,b,g,shoreSector);
  yield;
  yield* harbour(ctx,b,g,shoreSector);
  yield;
  const freight=[0xa07053,0x6c807e,0x789097,0x996257,0x79807a,0x7f8b86];
  portStarts.forEach((s,k)=>{
    // Each quay is owned by its longitudinal anchor section, even where it
    // extends into the neighboring section. No duplicated hulls on joins.
    if(s<start||s>=start+length)return;
    const u=s-start, f=k%2?1:-1,dx=44+10*wind(k,93), span=75+30*wind(k,32);
    const origin=fixed(u,f*dx,0);
    const p=(x,y,z)=>origin.clone().add(new T.Vector3(f*x,y,-z));
    function B(x,y,z,a,b,c,col){box(p(x,y,z),a,b,c,col);}
    quayDetail(ctx,b,g,p,span,k);
    B(16,1.24,0,32,3.77,span,0x647782);
    B(16,3.13,0,32.38,.348,span+.442,0x87999e);
    for(let z=-span*.46;z<span*.49;z+=3.86){
      B(-.32,1.99,z,.486,1.67,3.809,0x56717e);
      B(-.58,-.17,z,.673,5.05,.7,0x546675);
    }
    for(let z=-span*.433;z<=span*.433;z+=7.16)for(let x=3;x<16;x+=3.14){
      if(wind(z*x,k)<.27)continue;
      const levels=wind(z,k)>.57?2:1;
      for(let j=0;j<levels;j++){
        const y=4.589+j*2.36, c=choose(wind(z+j,k),freight);
        B(x,y,z,2.51,2.31,6.43,c);
        if(!low){
          for(let n=-3;n<=3;n++)B(x-.5*f*2.51,y,z+n*.78,.086,2.271,.136,c);
        }
      }
    }
    for(const off of [-.3,.27]){
      const z=span*off,nose=p(-26,27.7,z+9),hinge=p(2,26,z),tail=p(11,24,z-2);
      const high=p(2,29.7,z),heel=p(-25.94,29.1,z+9.1);
      for(const a of [-1,1])for(const c of [-1,1]){
        line(p(a*2.82,3.41,z+c*3.12),p(a*.9,24.89,z+c*1.45),.56,0x987e6b);
      }
      line(nose,tail,.434,0xb08962);line(high,heel,.29,0xb08962);
      for(let i=0;i<8;i++)line(hinge.clone().lerp(nose,i*.125),high.clone().lerp(heel,(i+1)*.125),.117,0xa28569);
      B(2.12,25.6,z+1.12,3.52,1.99,4.08,0x9a7a60);
      line(nose,p(-26,5.31,z+9),.051,0x536676,'rod');
      B(-26,5.38,z+9,1.45,.36,1.52,0x7f8174);
      box(high.clone().add(new T.Vector3(0,.67,0)),.21,.124,.213,0xff765b,null,1);
    }
    // Pale tugboat, deck machinery, and stack towards the bow on alternating docks.
    if(k%2===0){
      const origin=p(-14,0,-14);
      // Hold ship, lights and glazing in the vessel's own rigid frame.
      const aboard=(z,x,y)=>origin.clone().add(new T.Vector3(x,y,-z));
      const hull=new T.MeshPhongMaterial({color:0x8b6c66,side:T.DoubleSide,shininess:26,specular:0x48616d});
      segmented(ctx,(a,d)=>{
        const q=d/55;
        const nx=(.29+.71*smooth(0,.17,q))*(.19+.81*(1-smooth(.70,1.,q)));
        const r=Math.PI*2*a;
        return aboard(d-25,11.8*.5*nx*Math.sin(r),1.92-2.67*Math.cos(r));
      },55,low?16:28,low?10:16,hull);
      box(aboard(1.2,0,4.42),10.71,.2,38,0x8a9393);
      box(aboard(-11,0,6.41),7.22,3.68,10.71,0xa8b3ae);
      box(aboard(-11,0,8.31),7.46,.391,11.01,0x7d8989);
      for(let i=-3;i<4;i++){
        box(aboard(-16.39,i*.974,7.32),.732,.506,.113,0x769098);
      }
      for(const side of [-1,1]){
        for(let j=-17;j<=16;j+=3)box(aboard(j,side*5.12,4.99),.073,1.08,.069,0xa5b6b7);
        line(aboard(-17.4,side*5.12,5.45),aboard(16,side*5.12,5.45),.071,0xb2beb8);
        for(let d=-14;d<=-8;d+=1.21)box(aboard(d,side*3.64,7.34),.12,.67,.932,0x334853,null,2);
        for(let d=-13;d<=14;d+=5.4)line(aboard(d,5.51*side,2.37),aboard(d,6.24*side,2.37),1.61,0x293e48,'rod');
        for(const x of [1.81,2.92])line(aboard(-12,0,10.91),aboard(-14,side*x,8.39),.053,0x829399,'rod');
        rod(aboard(-.12,side*2.32,6.54),1.31,4.17,1.31,0xab674b);
        rod(aboard(-.12,side*2.32,8.31),1.36,.78,1.36,0x283e4a);
        box(aboard(-16.41,side*2.88,7.37),.71,.405,.13,0xffbe71,null,1);
      }
      line(aboard(-12,-2.5,10.18),aboard(-12,2.51,10.18),.11,0xd2c8b8,'rod');
      rod(aboard(-12,0,9.54),.167,3.96,.167,0x78909e);
      box(aboard(-12,0,11.295),.313,.258,.193,0xff8865,null,1);
    }
  });
  yield;
  const hanging=[],{snap}=terrainContact(group,ground);
  // Where the causeway returns to land, storm debris and willow-flanked
  // drains replace the tall barrier; the coast remains visible on the other side.
  for(let i=0;i<(low?23:51);i++){
    const u=rand()*length,f=rand()>.5?-1:1,sh=shoreSector(start+u,f);
    if(sh<.50)continue;
    const x=f*((i%3===0?12.83:9.28)+rand()**1.47*21.72), p=snap(u,x,-.056),q=.19+rand()**2*1.9;
    b.poly(p.clone().add(new T.Vector3(0,q*.24,0)),q*2.03,q*.67,q*1.88,choose(rand(),[0x607873,0x647979,0x6e8484,0x5f6975]),[rand()*.51,rand()*6.28,rand()*.54]);
    if(i%3===0&&p.y>foot+.14){
      const h=2.76+rand()*4.29,o=p.clone().add(new T.Vector3((rand()-.5)*1.11,h*.788,.62));
      line(p,o,.127+rand()*.18,0x677672,'rod');
      for(let j=0;j<(low?3:5);j++){
        const size=1.3+rand()*1.37,t=j*2.39+.71*rand();
        const a=o.clone().add(new T.Vector3(Math.cos(t)*size,.314+rand()*1.64,Math.sin(t)*size));
        line(p.clone().lerp(o,.55),a,.066,0x677672,'rod');
        if(!low){
          const q=a.clone().add(new T.Vector3(.73*Math.sin(t),-.82,.59*Math.cos(t)));
          line(a,q,.046,0x59634e,'rod');
          hanging.push([q,1.46*size,1.24*size,t+.36,0x92a17b,.08]);
        }
        hanging.push([a.clone().add(new T.Vector3(0,-size*.98,0)),size*1.69,size*2.71,t,choose(rand(),[0x708473,0x697f74,0x708883]),rand()*.29]);
      }
    }
  }
  plants(ctx,b,'willow',hanging);
  yield;
  // Ruined support frames around the old lock are an entire shore district.
  // Retain a few intact towers as scale references; expose irregular floors,
  // support shafts and submerged terminal foundations on both banks.
  const silhouetteCount=[0,0];

  if(start+length>52700&&start<61010)for(let j=0;j<(low?20:38);j++){
    const s=rand()*length,f=rand()>.54?1:-1,m=start+s,factor=dockNear(m,f);
    if(f>0&&m>55850&&m<56450)continue;
    if(factor<.42||rand()>.22+Math.abs(factor)*.63)continue;
    const x=f*(100+rand()*278),xw=11+rand()*20,z=9+rand()*26,h=14+rand()*61;
    const region=smooth(52700,54470,m)*(1-smooth(58700,61010,m)),
      near=smooth(333,252,Math.abs(x)),bay=f<0?0:1;
    if(region*near>.24&&silhouetteCount[bay]<(low?3:5)&&wind(Math.floor(start/384)+j,77)>.095){
      silhouetteCount[bay]++;
      const seed=Math.floor(m*37)+j*107,grain=wind(seed,146),cut=wind(seed,33),flip=wind(seed,52)>.5?-1:1;
      let tx=x,score=-Infinity;
      for(const shift of [0,-11,11,-24,24,-38,38]){
        const x2=x+f*shift;
        if(Math.abs(x2)<92)continue;
        const y=ground(s,x2).y-foot;
        const value=1.59*Math.min(1.0,y)-Math.abs(shift)*.091;
        if(value>score){tx=x2;score=value;}
      }
      const shelter=[[-.38,-.397],[.39,-.39],[-.39,.39],[.39,.39]];
      const levels=shelter.map(([a,b])=>ground(s+b*z,tx+a*xw).y-foot),
        lowGround=Math.min(...levels),highGround=Math.max(...levels),dry=lowGround>.04;
      const slabY=dry?highGround+.22:.92+.46*wind(seed,139);
      const P=(a,y,d)=>fixed(s+d,tx+a,y);
      const B=(a,y,d,w,l,dep,col)=>box(P(a,y,d),w,l,dep,col);
      const pad=dry?Math.max(.47,slabY-lowGround+.19):.77;
      B(0,slabY-pad*.49,0,xw*1.052,pad,z*1.14,0x758488);
      for(let k=0;k<shelter.length;k++){
        const [a,b]=shelter[k],footing=levels[k]-.41;
        if(footing<slabY-.16){
          // The low terrain mesh spans wider triangles. Bury only the lower
          // end a little farther without lifting deck, silhouette or roof.
          const foundation=footing-(low?.18:0);
          const wide=dry?1.93:1.32+.53*grain,height=slabY-foundation;
          B(a*xw,foundation+height*.5,b*z,wide,height,wide*.94,0x677a82);
        }
      }
      const frame=[[0x667681,0x8d9da4,0x4f616b],[0x6a7d86,0x99a5a9,0x51676f],[0x6c7d80,0x9a9e90,0x55666f]][j%3];
      const [structure,edge,interior]=frame,body=h*(.28+.19*cut),base=slabY+body,shift=flip*xw*(.118+.067*grain);
      const coreOff=-flip*xw*.245, coreW=xw*(.29+.074*grain), tall=h*(.56+.43*wind(seed,732)),
        shaftDepth=z*(.54+.18*cut);
      B(-shift*.22,slabY+body*.5,0,xw*(.76+.19*grain),body,z*.86,structure);
      B(shift*.52,slabY+body*.23,-z*.42,xw*.44,body*.43,z*.29,interior);
      B(coreOff,slabY+tall*.5,z*.06,coreW,tall,shaftDepth,structure);
      B(coreOff+flip*coreW*.357,slabY+tall*.49,-shaftDepth*.477,coreW*.133,tall*.932,1.59,0x5c7079);
      B(coreOff+flip*coreW*.28,slabY+tall*.985,z*.054,coreW*.49,h*.057,shaftDepth*.75,edge);
      const floors=low?3:(grain>.43?5:4),spacing=h*(.079+.022*grain);
      for(let l=0;l<floors;l++){
        const yy=base+spacing*(l+.07),remaining=.88-l*(.077+.028*cut);
        const reach=xw*remaining,lip=.54+.37*wind(seed,l+48);
        const localX=shift*(.38+.19*l)-flip*xw*.04*wind(seed,l+98);
        B(localX,yy,-z*.101,reach,lip,z*(.78-.045*l),edge);
        if(l>0&&wind(seed,l+105)<.88){
          const w0=Math.max(2.5,reach*(.23+.18*wind(seed,52+l)));
          const dep=z*(.21+.10*wind(seed,72+l));
          B(localX-flip*reach*.284,yy-spacing*.43,z*.17,w0,spacing*.67,dep,interior);
        }
        // Every remaining post really touches a deck. The torn seaward
        // corners are open, creating a through-gap instead of dark fake glass.
        const postY=yy+spacing*.49,posts=l===floors-1?1:low?2:3;
        for(let k=0;k<posts;k++){
          const x3=localX+flip*reach*(.35-.26*k),z3=-z*(k===1?.065:.371);
          const width=Math.max(.58,xw*.046);
          const postH=spacing*(l===floors-1?.37:.99);
          B(x3,l===floors-1?yy+postH*.5:postY,z3,width,postH,width*.91,structure);
        }
        if(l%2===0){
          B(localX+flip*reach*.287,yy+lip*.78,-z*.375,reach*.42,.71,.42,0x817f6f);
        }
      }
      if(!low){
        const y0=base+spacing*1.97,y1=base+spacing*2.999;
        line(P(shift+flip*xw*.29,y0,-z*.332),P(shift-flip*xw*.094,y1,-z*.332),.481,0x64777c);
      }
      if(j%4===0){
        rod(P(coreOff,slabY+tall+2.74,z*.09),.185,5.49,.19,0x7d8990);
        B(coreOff,slabY+tall+5.39,z*.09,.38,.25,.31,0x99755e);
      }
    }
  }
  yield;
  // Open structures of the tidal lock: at a distance the gate is a block,
  // but close to the causeway the lifting yoke, box beams and ladder read.
  for(const [at,k]of [[1127,0],[56175,1],[91204,2]]){
    if(at<start||at>=start+length)continue;
    const u=at-start,f=k%2?-1:1,dx=24.5+k*2.78;
    const p=(x,h,z)=>fixed(u+z,f*(dx+x),h);
    const old=[0x83979d,0x889c9b,0x748f9b];
    for(const z of [-20,21]){
      box(p(5,2.23,z),23.5,5.92,4.2,0x819698);
      box(p(5,5.26,z),23.91,.21,4.61,0x9eaeac);
      for(const x of [-4.61,14.76]){
        const top=19.01+4.31*k;
        for(const z2 of [-1.48,1.48]){
          line(p(x-.58,-1.21,z+z2),p(x-.21,top,z+z2*.65),.695,old[k]);
          line(p(x+.58,-1.21,z+z2),p(x+.21,top,z+z2*.65),.695,old[k]);
          for(let j=1;j<10;j++){
            const y=2.82+j*1.73;
            line(p(x-.48,y,z+z2),p(x+.5,y+1.63,z+z2),.133,0x688890);
          }
        }
        box(p(x,top,z),1.79,1.34,2.78,0x667d89);
        rod(p(x,top+1.12,z),.128,1.08,.128,0x798c95);
        box(p(x,top+1.632,z),.32,.231,.241,0xff7956,null,1);
        box(p(x+(x<0?-1:1)*.99,top-2.614,z+1.14),1.36,1.26,1.21,0x8e9c9c);
        box(p(x+(x<0?-1:1)*.99,top-2.43,z-.526),1.062,.35,.095,0xffd686,null,1);
      }
      box(p(5.112,18.39+k*4.3,z),20.7,.42,2.8,0x788f9b);
      box(p(5.112,17.09+k*4.3,z),20.7,.41,2.64,0x788f9b);
      for(let j=-2;j<12;j++){
        const x=j*1.17;
        for(const off of [-1.25,1.25]){
          line(p(x,17.02+k*4.3,z+off),p(x+1.17,18.41+k*4.3,z+off),.125,0x94a5aa);
          line(p(x,17.02+k*4.3,z+off),p(x,18.41+k*4.3,z+off),.093,0x84979c);
        }
      }
      const gate=4.22+5.16*wind(k,27+z);
      for(let j=-4;j<=11;j++){
        const x=j*1.17;
        box(p(x,gate,z),1.124,8.46,.4,choose(wind(j,k),old));
        box(p(x-.565,gate,z-0.295),.108,8.43,.227,0x687f89);
        if(j%4===0){
          line(p(x,gate+4.22,z),p(x,17.4+k*4.3,z),.062,0x5b7888,'rod');
        }
      }
      for(const y of [gate-3.59,gate-.9,gate+2.095]){
        box(p(4.46,y,z-.363),18.3,.24,.174,0x7e949b);
      }
    }
    for(let j=0;j<10;j++)box(p(-10.4,3.1+j*.131,-24.11+j*.51),9.41,.23,.48,0x829698);
    box(p(-11.55,3.945,-20.4),9.68,.3,3.23,0x8a9998);
    box(p(-7.51,4.381,-21.64),1.17,1.03,.447,0x829594);
    const q=p(-6.81,5.04,-20.817);
    box(q,2.5,.62,.182,0x5e7584);q.z+=.102;
    sign(ctx,q,'TIDAL GATE','WEST INTAKE - '+(k+1),2.41,.57,'#d5caaa','#476777');
  }
  const coastalGrass=[];
  each(start,length,low?16.5:10.71,8.97,(u,k)=>{
    for (const f of [-1,1])for(const hit of shorePoints(ground,u,foot,f,10.9,69.1,5.81)){
      const t=wind(k,89+f*7);
      if(t<.25)continue;
      const pv=ground(u,hit.x+hit.land*.61),a=ground(u+1.56,hit.x+hit.land*1.04);
      const h=.19+t*.47;
      const root=ground(u,hit.x+hit.land*.61,-.021);
      if(Math.abs(hit.x)<32&&root.y>foot+.006&&t>.39){
        const tint=choose(wind(k,574+f),[0x536756,0x657757,0x7a7e62,0x627153]);
        const stem=.61+.83*wind(k,f+39),yaw=wind(k,f+75)*6.283;
        coastalGrass.push([root,stem,1.14+.79*t,yaw,tint,t*.14]);
        if(!low&&t>.70){
          const p=ground(u-.96,hit.x+hit.land*1.11,-.018);
          if(p.y>foot+.016)coastalGrass.push([p,stem*.81,.98+.63*t,yaw+.91,tint,t*.12]);
        }
      }
      b.poly(pv.clone().add(new T.Vector3(0,h*.27,0)),h*4.81,h*.814,h*3.51,
        choose(t,[0x4b6260,0x667978,0x788783,0x657777]),[.34,t*6.28,.16]);
      b.poly(a.clone().add(new T.Vector3(0,h*.39,0)),h*3.51,h*1.04,h*2.71,0x738c82,[.325,t*9.61,.1]);
    }
  });
  // Only where the seawall really joins sufficiently high land, rooted
  // coarse grass also reaches the dry crest above the camera-facing barrier.
  // The long exposed spans and the actual driving shoulder stay clear.
  each(start,length,low?13.53:9.1,2.82,(u,k,s)=>{
    for(const f of [-1,1]){
      const shore=shoreSector(s,f),seed=wind(k,187+f*13);
      if(shore<.67||seed<.28)continue;
      const x=f*(W+1.75+1.34*wind(k,73+f)),root=ground(u,x,-.034);
      if(root.y<foot+.61||root.y<road(u).y-.52)continue;
      const h=.72+.63*wind(k,101+f)+.19*shore,yaw=wind(k,139+f)*6.283;
      const col=choose(wind(k,91+f),[0x62735d,0x76806a,0x61775a,0x879074]);
      coastalGrass.push([root,h,1.05+.37*seed,yaw,col,seed*.11]);
      if(!low&&seed>.69){
        const p=ground(u+1.42,x+f*.72,-.033);
        if(p.y>=root.y-.30)coastalGrass.push([p,h*.77,.83+.56*seed,yaw+.62,col,seed*.13]);
      }
    }
  });
  plants(ctx,b,'reed',coastalGrass,true);
  yield;
  deepenForecourts(ctx,b,'rain');
  yield;
  g.finish();
  b.finish();
  if(inletJoints?.length){
    const fixedDeck=group.getObjectByName('box:0');
    const finish=fixedDeck.material.clone();
    finish.userData.keepAcrossChunks=false;
    finish.polygonOffset=true;finish.polygonOffsetFactor=-3;finish.polygonOffsetUnits=-2;
    b.custom('rain-joint-flush',fixedDeck.geometry,finish,inletJoints);
  }
}
// Storm fronts and shelter belong to districts. The storm progresses like
// weather: broad roughly kilometre bands, smooth deck-side wind, isolated
// sheet lightning rather than independent flashes at random frames.
export function stormDistrict(s,t){
  const off=Math.max(0,s);
  const sky=.52+.27*Math.sin(off*.00078+1.53)+.15*Math.cos(off*.00219-.66)+.15*Math.sin(off*.00037);
  const bank=Math.max(shoreSector(off,-1),shoreSector(off,1));
  const shelter=smooth(.22,.74,bank)*.33;
  const surge=(.55+.45*Math.sin(t*.119+off*.00029))*.14;
  const front=.10+.153*smooth(.23,.74,sky+.21*Math.sin(off*.001149+1.27))+
    .102*smooth(.19,.71,Math.cos(off*.000855-1.03));
  const amount=Math.max(.27,Math.min(1.14,.24+.84*smooth(.25,.92,sky)-shelter+surge+front));
  const sheet=Math.exp(-Math.pow((t+3.87)%16.21-8.78,2)*3.39)*smooth(.64,.99,amount)*.91;
  const cross=1.34+2.87*Math.sin(off*.00119-.71)+.61*Math.cos(t*.089-off*.00067);
  const offset=4.6*Math.sin(off*.00104-.91)+2.1*Math.cos(t*.083+off*.00044);
  return {amount,cross,offset,sheet};
}
export function lightPaths(ctx){
  const storm=stormDistrict(ctx.s,ctx.time);
  const u=tidehouse.s, [x,h,z]=tidehouse.casting, {s,road,emit,low}=ctx;
  const visible=smooth(-5.2,7,u+z-s)*(1-smooth(34,58,u+z-s));
  const thick=smooth(.37,1.06,storm.amount);
  if(!low&&visible*thick>.024){
    const base=road(u,tidehouse.f*x,h-.015),a=road(u-5),b=road(u+5);
    base.x+=(b.x-a.x)*z*.1;base.z-=z;
    emit({from:base,to:road(u+z+2.19,tidehouse.f*6.79,.17),
      radius:[.094,1.11],aspect:.61,color:[1.,.715,.476],density:(.087+.097*thick)*visible});
  }
  rainCues(ctx,storm);
}
export function createEnvironment(env){
  const sky=squallSky(env);
  const mist=channelMist(env,{amount:.86,hue:0x9faeb5,depth:47}),windOnBanks=nearPlantWind(env,'rain');
  const water=floodEnvironment(env,{road:true,rain:true,keepIncoming:true,tint:0x364d57,roughness:.84,skyReflect:0x6d8899});
  return {overrideSky:true,roadMaterial:water.roadMaterial,geographicNodes:water.geographicNodes,update(frame){
    const wet=stormDistrict(frame.s,frame.time);
    sky.update(frame,wet);mist.update(frame);windOnBanks.update(frame,wet);water.update(frame,wet);
  },dispose(){sky.dispose();water.dispose();mist.dispose();windOnBanks.dispose()}};
}
