// Ice-carved cols. Positive roll: exposed west valley, high eastern strata.
// Relief is evaluated on the road's continuous metric field (not in tile UVs).
import {smooth,noise} from '../world-route.js';
import {wind,each} from './waterside-kit.js';
import {finish} from './deep-night-massif.js';
const {abs,sin,cos,min,max}=Math;
export function flank(s){
 let r=1.34*sin(.00179*s-1.18)+.67*cos(s*.00409+.6)+.39*cos(.00904*s+.81);
 const east=smooth(46665,47185,s)*(1-smooth(47880,48625,s));
 const west=1-smooth(440,1040,s)+smooth(102175,102879,s)*(1-smooth(103581,104109,s));
 return max(-1,min(1,r*(1-west-east)+east-west));
}
export function col(s,e,f,base,n,apron){
 if(e<1.6)return base;
 const gate=smooth(0,120,s)*(1-smooth(107320,107935,s));
 if(!gate)return base;
 const w=flank(s)*f;
 const exposure=smooth(-.06,.81,-w),escarpment=smooth(.08,.85,w);
 const lip=2.08+.49*cos(.039*s+f);
 const bank=(12+3.1*sin(s*.029+f)+1.5*sin(s*.096))*smooth(lip+1,18,e)+
      (19+7.4*sin(s*.013+f))*smooth(10,59,e);
 const moraine=(26+14*n(s+f*240,136,54))*smooth(46,97,e);
 const far=smooth(83,194,e-22*sin(s*.018+f));
 const toe=smooth(lip,lip+7.5,e)*(6.1+1.2*sin(.076*s));
 const hollow=-toe-bank-moraine;
 const hill=(6.7+4.9*n(s+f*71,57,163)+2.6*sin(s*.066+f))*smooth(3.3,14,e)+
   (8.4+6.2*sin(.031*s+f))*smooth(10,47,e);
 const basin=exposure*(1-far),cliff=escarpment*(1-smooth(48,163,e));
 const steep=(basin*hollow+cliff*hill-(.94*basin+.48*cliff)*base)*(1-apron*(1-smooth(17,32,e)));
 // A low intermediate saddle then an offset saw-edged headwall, with 
 // snow tracing the converging ridges. Deliberately not a cylindrical sky.
 const ridge=smooth(59,169,e)*(1-smooth(192,325,e))*(31+21*n(s-f*108-e*.38,116,171)+15*sin(s*.021-e*.032));
 const summit=smooth(159,342,e)*(1-smooth(407,740,e))*(103+52*n(s+f*161+e*.34,175,415)
    -31*abs(sin(s*.023+e*.014))+19*n(s-e*.68,48,16));
 return base+gate*(steep+ridge+summit);
}

// Local x/z coordinates are projected onto the actual hewn strata.  A blind
// diagonal fracture enters each prism with an overbite, a dark rebate and a
// physically displaced frost lip. All prisms share a batched indexed mesh.
export function* cuttings(ctx,b,snap,occupied,creek){
 const {start,length,road,widthAt,low,THREE:T,group}=ctx;
 const pos=[],uv=[],colors=[],ids=[];
 function face(a,b,c,d,col,k){
  const n=pos.length/3;
  for(const p of [a,b,c,d]){
   pos.push(p.x,p.y,p.z);uv.push((p.z+p.x*.38)*.315,(p.y+p.x*.28-p.z*.12)*.315);
   colors.push(col[0]*k,col[1]*k,col[2]*k);
  }
  ids.push(n,n+1,n+2,n+2,n+3,n);
 }
 const edge=[.93,1,1],frost=[1.41,1.67,1.87],wet=[.32,.48,.58];
 // The walkable ledge is never filled with masonry. Tall spurs get setbacks
 // and thin out at the mouths of gullies, so that the cut reveals its depth.
 each(start,length,9.38,3.6,(u,k,s)=>{
  const a=flank(s),f=a>0?1:-1,w=abs(a);
  if(s<17||s>107862||w<.22||occupied(s,f,12,8)||creek(s,f)||noise(s,79,177)<-.54)return;
  const main=wind(k,28),tall=(3.2+7.9*main)*(.48+.52*w),toe=3.5+3.1*wind(k,3);
  const panels=low?2:4;
  for(let j=0;j<panels;j++){
   const seed=k*7+j,z=u+(j+.5-panels*.5)*9.38/panels+wind(seed,32)*.42;
   const size=9.38/panels*(.86+.66*wind(seed,24)),x=toe+1.81*wind(seed,42);
   const p=snap(z,f*(widthAt(z)+x),-.5),v=road(z),H=tall*(.68+.48*wind(seed,33));
   const Y=min(v.y+1,p.y)-2.77;
   const height=max(p.y+H*.55,v.y+H)-Y,lean=.9+.9*wind(seed,19);
   const split=.19+.42*wind(seed,49),dip=(wind(k,74)-.51)*1.6;
   const levels=[[0,-.32,.61],[.12,0,.82],[split,.10,.9],[split+.013,.28,.41],[split+.05,-.04,1.11],
       [.80,.03,.87],[.925,.25,1.1],[1,.65,1.2]];
   let prev;
   for(let l=0;l<levels.length;l++){
    const [r,notch,dark]=levels[l],row=[];
    const shear=(wind(seed,55)-.5)*1.37*r;
    for(let h=0;h<5;h++){
     const z0=z+[-.48,-.5,-.31,.36,.53][h]*size+shear;
     const d=x+lean*r+notch+[6.32,.79,0,.12,4.87][h]+.19*wind(seed+7*h,l);
     const q=road(z0,f*(widthAt(z0)+d));
     q.y=Y+height*r+dip*(z0-z)*.44+.18*wind(seed+h,11+l)+[.91,.03,-.12,.18,.94][h]*r;
     row.push(q);
     if(prev&&h)face(prev[h-1],prev[h],row[h],row[h-1],l===3?wet:l===4||l===7?frost:edge,
       dark*(.73+.28*wind(seed*9+h,81)+.16*wind(seed,l)));
    }
    prev=row;
   }
   face(prev[1],prev[2],prev[3],prev[4],frost,.92);face(prev[0],prev[1],prev[4],prev[4].clone().add(new T.Vector3(0,-.15,.03)),edge,.92);
  }
 });
 // Continuous terminal moraine: anchors above and BELOW each rendered
 // triangle instead of gluing far-away individual debris to a steep bank.
 for(const f of [-1,1]){
  let prev;
  const rows=Math.ceil(length/(low?6:3.2));
  for(let j=0;j<=rows;j++){
   const u=length*j/rows,s=start+u;
   const cut=smooth(.43,.83,-f*flank(s))*smooth(36,178,s)*(1-smooth(107400,107810,s));
   const place=smooth(-.42,.22,noise(s,105,1675));
   const amt=place*cut;
   const toe=112+19*sin(s*.018+f)+7*sin(s*.081+f);
   const irreg=sin(s*.651)*.81+cos(s*.119)*1.8;
   const H=amt*(15+6*cos(s*.039)+1.76*irreg);
   const row=[];
   const base=snap(u,f*toe).y-1.72;
   for(const [dx,h] of [[-11,-.73],[-6,-.06],[-2,.28],[-.1,.31],[-.7,.43],[1,.71],[4,.96],[9,1],[18,.34],[27,-.78]]){
    const x=f*(toe+dx+irreg*(.57+h*.34));
    const p=snap(u,x,-2.1);
    if(h<0)p.y-=8;else p.y+=amt*(base+h*H-p.y);
    row.push(p);
    const i=row.length-1;
    if(prev&&i)face(prev[i-1],prev[i],row[i],row[i-1],i===3||i===7?frost:i===4?wet:edge,.94+.19*sin(s*.23));
   }
   prev=row;
  }
 }
 if(ids.length){
  const g=new T.BufferGeometry();for(const [a,v,d]of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(a,new T.Float32BufferAttribute(v,d));
  g.setIndex(ids);g.computeVertexNormals();g.computeBoundingSphere();
  const src=finish(ctx,'cliff'),m=src.clone();m.vertexColors=true;m.userData.keepAcrossChunks=false;
  m.color.set(0xe1e6e9);m.emissive.set(0x819eac);m.emissiveIntensity=.39;
  m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=()=> 'night-split-stone-1';
  const mesh=new T.Mesh(g,m);mesh.name='boreal / split slate';group.add(mesh);
 }
 yield;
 // Lower terrace settlement with distinct copper ridges, eaves, illuminated
 // casements and cellar walls dug into the hill. The dropped ledge is open
 // above them; these lights read as architecture, not marker particles.
 each(start,length,61.5,17,(u,k,s)=>{
  if(s<47||s>107394||u<9||u>length-10)return;
  const f=flank(s)>0?-1:1;
  if(abs(flank(s))<.66||noise(s,477,229)<-.18&&abs(s-47538)>301&&abs(s-103192)>331&&s>550)return;
  for(let j=0;j<(low?2:4);j++){
   const t=k*11+j,q=u+(wind(t,91)-.5)*14,x=f*(39+j*16+wind(t,64)*11);
   const p=snap(q,x),W=3.63+wind(t,103)*1.94,L=5.7+wind(t,44)*4.2,H=3.1+wind(t,5)*4.6;
   if(p.y+H>road(q).y+1)continue;
   const A=(x,y,z)=>new T.Vector3(p.x+x,p.y+y,p.z-z);
   b.box(A(0,H*.5-4,0),2*W,H+8,L,0x8d7860);
   for(const r of [-1,1]){
    b.box(A(r*W*.51,H+1.17,0),W*1.18,.38,L+1.32,r<0?0xa5bcbe:0x748c96,[0,0,-r*.44]);
    b.box(A(-f*(W+.04),H*.59,r*L*.21),.14,.89,1.38,0xffb971,null,1);
    b.box(A(r*W*.49,H*.61,-L*.5-.061),1.27,1.13,.17,r===1?0xffd390:0xd99452,null,1);
   }
   b.box(A(-W*.51,H+2.42,L*.27),.62,2.44,.79,0x887564);
   b.glow(A(-f*(W+.17),H*.61,-L*.46),4.7,0xffac61,.43,.72);
   // This settlement is directly below the riding eye. Close the former
   // open gable and take stepped stone piers down to the true slope.
   const populated=Math.abs(s-123)<261||Math.abs(s-47482)<218||Math.abs(s-103177)<276;
   if(populated){
    const timber=0x755338;
    for(const r of [-1,1]){
     const z=r*(L*.5+.10);
     for(let j=-4;j<=4;j++){
      const x0=j*W*.213,dh=Math.max(.14,W*.464*(1-Math.abs(x0)/W));
      b.box(A(x0,H+dh*.5-.065,z),W*.228,dh+.17,.227,j%2===0?0x9e7962:0x896042);
     }
     b.line(A(-W*1.07,H+.16,z+r*.091),A(0,H+W*.482+.17,z+r*.091),.204,0xb7cac8);
     b.line(A(W*1.07,H+.16,z+r*.091),A(0,H+W*.482+.17,z+r*.091),.204,0xb7cac8);
     const wallX=r*W*.49,h=H*.61,z0=-L*.5-.193;
     b.box(A(wallX,h,z0),.079,1.19,.09,timber);
     for(const h1 of [-.609,.606])b.box(A(wallX,h+h1,z0),1.54,.136,.139,timber);
     const xx=r*(W-.24);
     for(const zz of [-L*.46,L*.46]){
      const top=A(xx,H*.84,zz),off=top.x-road(-top.z).x;
      const bottom=snap(-top.z,off,-.74);if(top.y-bottom.y>.05)b.line(bottom,top,.60,0x646057);
     }
     b.line(A(xx,H+.03,-L*.5-.45),A(xx,H+.03,L*.5+.45),.17,0xbac9d4);
    }
    b.box(A(0,H+W*.475+.21,0),.37,.23,L+1.69,0xa7c6ce);
   }

  }
 });
}

// Electric maintenance tram. Cut stone abutments on opposing slopes, welded
// steel box girders, true open arch ribs, cantilever service walk and insulator
// brackets. No repeat module is laid over the highway or in a turn pocket.
const trestles=[[1254,-1,181,10.2],[19211,-1,141,12.6],[47492,-1,167,9.8],[80411,1,238,9.7]];
export function trestle(ctx,b,snap){
 const {start,length,road,THREE:T,low}=ctx;
 for(const [s,f,span,h] of trestles){
  if(s<start||s>=start+length)continue;
  const u=s-start,p=road(u),A=(x,y,z)=>new T.Vector3(p.x+f*x,p.y+h+y,p.z-z);
  const steel=0x527484,bronze=0xb6784c,paint=0xab5636,stone=0x887c70,ice=0xbacfd1;
  const line=(x,y,z,X,Y,Z,t,c)=>b.line(A(x,y,z),A(X,Y,Z),t,c);
  const box=(x,y,z,w,H,d,c,lit=0)=>b.box(A(x,y,z),w,H,d,c,null,lit);
  const origin=-34,end=span,m=(origin+end)*.5,L=end-origin;
  box(m,.03,0,L,.43,5.9,0x889594);
  for(const r of [-1,1]){
   box(m,-.71,2.37*r,L,1.13,.39,paint);
   box(m,-1.26,2.37*r,L,.14,.78,bronze);
   box(m,.38,1.1*r,L,.18,.13,steel);
   box(m,1.37,2.89*r,L,.11,.11,ice);
   box(m,.79,2.89*r,L,.068,.068,steel);
   box(m,-.13,3*r,L,.19,.18,ice);
  }
  for(let x=origin;x<end;x+=2.32){
   for(const r of [-1,1])box(x,.83,r*2.89,.11,1.24,.14,steel);
   box(x,.28,0,.26,.117,3.32,0x534338);
   box(x,-.63,-2.66,.16,1.06,.13,bronze);
  }
  // Hollow double cell arch: ratio varies from tram crossing to crossing.
  const a=13.7,c=s===80411?145:span-28,N=low?14:30;
  const depth=s===19211?18:21;
  const R=(t,z)=>A(a+(c-a)*t,-2.37-depth*(2*t-1)**2,z);
  for(const z of [-2.21,2.21]){
   for(let j=0;j<N;j++){
    const t=j/N,q=(j+1)/N;
    b.line(R(t,z),R(q,z),.99,paint);
    b.line(R(t,z).add(new T.Vector3(0,-.68,0)),R(q,z).add(new T.Vector3(0,-.68,0)),.48,bronze);
    if(j%2===0){
     const x=a+(c-a)*t;
     b.line(R(t,z),A(x,-.75,z),.4,steel);
     b.line(R(t,z),R(t,-z),.29,steel);
     if(abs(t-.5)>.15)b.line(R(t,z),A(x+(c-a)*2/N,-.75,z),.31,bronze);
    }
   }
  }
  for(const x of [-12,a,c,span-9]){
   for(const z of [-2.18,2.18]){
    const local=u+z,off=A(x,0,z).x-road(local).x;
    const foot=snap(local,off,-2.3).y-(p.y+h),cap=-1.17;
    if(foot>=cap)continue;
    box(x,(cap+foot)*.5,z,2.56,cap-foot,2.36,stone);
    box(x,-1.84,z,3.85,1.09,3.05,steel);
    box(x,-2.55,z,3.41,.39,2.91,ice);
    for(let y=-6;y>foot;y-=6)box(x,y,z,2.68,.26,2.65,0x6a645b);
   }
  }
  const count=Math.ceil(L/24);
  for(let j=0;j<=count;j++){
   const x=origin+j*L/count;
   box(x,2.79,-2.76,.19,5.54,.19,steel);
   box(x,5.34,-.92,.18,.16,4.65,steel);
   line(x,3.87,-2.76,x,5.34,-.42,.13,steel);
   for(const z of [-.09,.72])box(x,5.12,z,.17,.47,.21,ice);
   box(x,2.65,-2.96,.91,.39,.86,bronze);
   box(x,2.49,-3.34,.75,.27,.31,0xffd093,1);
   b.glow(A(x,2.38,-3.59),4.51,0xff9843,.89,.79);
   if(j<count)for(const z of [-.09,.72])line(x,4.93,z,x+L/count,4.93,z,.063,0x476075);
  }
  // Hard work lights beneath the steel deck, not floating street furniture.
  for(const x of [-4.2,4.2]){
   box(x,-1.06,-1.97,2.92,.29,.61,0x395561);
   box(x,-1.22,-2.04,2.58,.21,.42,0xffcc81,1);
   b.glow(A(x,-1.41,-2.46),4.68,0xffab63,.78,.54);
  }
 }
}
