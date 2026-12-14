// A socket is a surveyed station, not a decoration spawned by the camera.
// Each works has its own reservation. In particular 11 910 and 82 174 lie
// within a few metres of a streaming seam; structures belong to one tile
// only, while both neighbours reserve the entire excavation.
import {hash,random,mix} from '../world-route.js';
const stations=[
 [81.22,'screen',1],[11910,'wind',-1],[25021,'rope',1],
 [49990,'wind',-1],[61782,'truss',-1],[74970,'wind',1],
 [82141,'rope',-1],[97857,'wash',1]
];
const fixed=stations.map(([s,key,side])=>({s,key,side,hero:true}));
export function minesPlan({index,start,length,zone}){
 const sites=fixed.filter(v=>v.s>=start-85&&v.s<start+length+85);
 for(let i=Math.max(3,index-1);i<=index+1&&i<zone.count-1;i++){
  // Widely spaced haulage stations alternate with open natural cuts.
  const k=hash(0x430be11^Math.floor(i/4)),u=i*384;
  if(i%4!==k%4||i%7===3||u>23800&&u<25100||u>85000&&u<86600)continue;
  const s=u+113+hash(k+59)%142;
  if(zone.landmarks.some(m=>Math.abs(m.at-s)<548))continue;
  sites.push({s,key:['wind','screen','rope','wash','truss','wind'][(k>>>13)%6],side:(k&256)?-1:1,hero:false});
 }
 return sites;
}
const iron=0x514a43,oxide=0x985635,orange=0xbc763c,lead=0x565b59,haze=0xa5a495,cream=0xb8a886,
 dark=0x373632,steel=0x756657,cement=0x988c78,slate=0x575551,black=0x272925;
const signs=[-1,1];
export function* erectWorks(ctx,K,snap,sites){
 const {road,start,length,low,group}=ctx,{quad,box,beam,add,shadeGrid}=K;
 for(const {s,key,hero,side} of sites){
  const u=s-start;if(u<0||u>=length)continue;
  const r=random(hash(Math.floor(s*8))),seed=r()*10;
  const O=road(u),a=road(u-1),b=road(u+1);
  const yaw=Math.atan2(a.x-b.x,a.z-b.z)+(key==='rope'?.26:key==='truss'?-.165:.052);
  const C=Math.cos(yaw),S=Math.sin(yaw);
  const p=(x,h,z)=>[O.x+C*x+S*z,O.y+h,-u+C*z-S*x];
  const ground=(x,z,h=0)=>{
   const [X,,Z]=p(x,0,z);return snap(-Z,X-road(-Z).x,h);
  };
  const Y=(x,z)=>ground(x,z).y-O.y;
  const block=(x,y,z,w,h,d,col=iron,k=4)=>box(p(x,y,z),w,h,d,col,k,yaw,0,seed);
  const bar=(A,B,r,c=iron,k=4)=>beam(p(...A),p(...B),r,c,k);
  const post=(x,z,y,t,w,c)=>block(x,y,z,w,t-y,w,c);
  function pad(x,z,w,d,y){
   const base=Math.min(...signs.flatMap(i=>signs.map(j=>Y(x+i*w*.5,z+j*d*.5))),Y(x,z))-.83;
   block(x,base,z,w+.53,Math.max(.14,y-base),d+.53,cement,3);
   block(x,y,z,w+.73,.29,d+.73,haze,3);block(x,y+.29,z,w+.07,.096,d+.07,iron);
   shadeGrid((i,j)=>ground(x+i*(w*.71+.99),z+j*(d*.71+.99),.042),.53,4,5);
  }
  // A common trestle bent: proper foundations, four corner standards,
  // bearing plates, diagonals that terminate at the changing cap width.
  function bent(x,z,top,w,d,batter=.43){
   const floor=Math.min(top-1.3,Math.max(...signs.flatMap(i=>signs.map(j=>Y(x+i*w/2,z+j*d/2))))+.23);
   const rows=Math.max(1,Math.ceil((top-floor)/4.72));
   const node=(i,j,k)=>[x+i*(w*.5+batter*(1-k/rows)),mix(floor+.34,top,k/rows),z+j*(d*.5+batter*(1-k/rows))];
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
   for(let j=0;j<4;j++){
    const l=corners[j],n=corners[(j+1)%4],[X,,Z]=node(...l,0);
    pad(X,Z,.95,1.04,floor);bar(node(...l,0),node(...l,rows),.25,oxide);
    for(let k=0;k<rows;k++){
     const A=node(...l,k),B=node(...n,k),D=node(...l,k+1),E=node(...n,k+1);
     bar(D,E,.144,iron);bar(k%2?B:A,k%2?D:E,.126,steel);
     if(!low&&hero)bar(k%2?A:B,k%2?E:D,.082,lead);
     block(D[0],D[1]-.28,D[2],.56,.46,.52,steel);
    }
   }
   block(x,top-.18,z,w+.92,.41,d+.87,iron);
   for(const j of signs)block(x,top+.23,z+j*d*.414,w+.36,.21,.43,lead);
  }
  // Tapered bins, roof cones and cylindrical courses share true radii.
  function ring(x,z,y,t,r0,r1,c,k=4,n=low?10:18){
   const v=(i,d,h)=>p(x+d*Math.cos(i*Math.PI*2/n),h,z+d*Math.sin(i*Math.PI*2/n));
   for(let i=0;i<n;i++)quad(v(i,r0,y),v(i+1,r0,y),v(i+1,r1,t),v(i,r1,t),c,k,
    Math.PI*(r0+r1)/n,Math.hypot(t-y,r1-r0),0,seed+i*.08);
  }
  function cage(x,z,base,top,dir){
   const Y=base+.41;
   for(let j=0;j<2;j++)post(x,z+(j-.5)*.71,Y,top+1.16,.064,cream);
   for(let j=Y;j<top+.39;j+=low?.68:.34)bar([x,j,z-.36],[x,j,z+.36],.031,orange);
   if(low)return;
   for(let j=Y+2.2;j<top+1.28;j+=1.13)for(let i=0;i<6;i++){
    const at=k=>[x+dir*.66*Math.sin(k*Math.PI/6),j,z+.47*Math.cos(k*Math.PI/6)];
    bar(at(i),at(i+1),.027,orange);
   }
  }
  function* hoist(x,z,t,h){
   const w=4.6,d=5.3,y=t+.45,sign=Math.sign(x);
   bent(x,z,t,w,d,1.25);
   // A-frame sheave support and counterbrace, attached at a separate shoe.
   const anchorX=x+sign*9.8,g=Y(anchorX,z)+.32;
   pad(anchorX,z,1.84,5.6,g);
   for(const f of signs){
    const Z=z+f*2.16;
    bar([anchorX,g+.33,Z],[x,y+h,Z],.39,oxide);
    bar([x-sign*2.07,y,Z],[x,y+h,Z],.31,iron);
    bar([x+sign*2.07,y,Z],[x,y+h,Z],.24,steel);
    for(let i=0;i<=3;i++){
     const k=i/4;
     bar([mix(anchorX,x,k),mix(g+.33,y+h,k),Z],[mix(x+sign*2.07,x,(i+1)/4),y+h*(i+1)/4,Z],.116,lead);
    }
   }
   block(x,y+h-.24,z,3.8,.43,5.4,oxide);
   block(x,y+h+.19,z,.57,.65,5.12,slate);
   bar([x,y+h+1.16,z-2.22],[x,y+h+1.16,z+2.22],.34,cream);
   for(const f of signs){
    const Z=z+f*1.27,N=low?14:24,H=y+h+1.16;
    const A=(i,R,b=0)=>[x+Math.cos(i*Math.PI*2/N)*R,H+Math.sin(i*Math.PI*2/N)*R,Z+b];
    for(let i=0;i<N;i++){
     for(const j of signs)bar(A(i,1.78,j*.18),A(i+1,1.78,j*.18),.12,orange);
     quad(p(...A(i,1.78,-.18)),p(...A(i+1,1.78,-.18)),p(...A(i+1,1.78,.18)),p(...A(i,1.78,.18)),dark,4,.49,.36);
     if(i%2===0)bar([x,H,Z],A(i,1.72),.086,iron);
    }
    bar([x-1.76,H,Z],[x-1.76,t+.47,Z],.059,dark);
    yield;
   }
   cage(x-sign*2.62,z,Y(x,z),t,-sign);
  }
  const gap=key==='screen'?15.5:key==='wash'?17.7:18.3;
  const height=key==='rope'?20: key==='truss'?14.7:key==='wash'?13.6:11.3;
  const grade=key==='truss'?-.101:key==='screen'?.078:.036;
  const level=x=>height+grade*x;
  const sign=side;
  function* span(){
   const H=key==='truss'?4.54:3.52,D=key==='truss'?2.22:1.84;
   const G=(x,y,z)=>[x,level(x)+y,z];
   const N=key==='truss'?10:8;
   for(const f of signs){
    const z=f*D;
    // Paired flanges on both chords. Leave the web open over the traffic
    // lane; sheet only the gallery returns so strong backlight reads.
    for(const y of [-.43,H]){
     for(const off of [-.2,.2])bar(G(-gap,y+off,z),G(gap,y+off,z),.137,oxide);
     quad(p(...G(-gap,y-.19,z)),p(...G(gap,y-.19,z)),p(...G(gap,y+.19,z)),p(...G(-gap,y+.19,z)),iron,4,2*gap,.38);
    }
    for(let i=0;i<N;i++){
     const x=mix(-gap,gap,i/N),t=mix(-gap,gap,(i+1)/N),j=i%2;
     bar(G(x,j?H:-.39,z),G(t,j?-.39:H,z),.205,oxide);
     bar(G(x,-.42,z),G(x,H,z),.124,steel);
     if(f===1){
      bar(G(x,-.32,-D),G(x,-.32,D),.232,iron);
      bar(G(x,H,-D),G(x,H,D),.111,lead);
      bar(G(x,-.39,-D),G(t,-.39,D),.103,steel);
      if(!low)bar(G(x,H+.18,0),G(t,H,D),.089,slate);
     }
     if((i<2||i>N-3)&&key!=='truss'){
      quad(p(...G(x,.23,z+.04*f)),p(...G(t,.23,z+.04*f)),p(...G(t,H-1.09,z+.04*f)),p(...G(x,H-1.09,z+.04*f)),i%2?slate:steel,7,t-x,H-1.32);
      for(let l=0;l<5;l++){
       const X=mix(x,t,l*.2);bar(G(X,.23,z+.08*f),G(X,H-1.08,z+.08*f),.037,lead);
      }
     }
     for(const y of [-.39,H]){
      block(x,level(x)+y-.32,z+f*.133,.67,.64,.09,steel);
      if(!low&&hero)for(const j of signs)block(x+j*.217,level(x)+y+.14,z+f*.206,.079,.078,.061,haze);
     }
     for(const y of [.55,1.05])bar(G(x,y,z-.34*f),G(t,y,z-.34*f),.043,orange);
     bar(G(x,0,z-.34*f),G(x,1.05,z-.34*f),.057,orange);
    }
    bar(G(gap,-.39,z),G(gap,H,z),.172,iron);
    quad(p(...G(-gap,H+.63,0)),p(...G(gap,H+.63,0)),p(...G(gap,H+.16,z+f*.22)),p(...G(-gap,H+.16,z+f*.22)),lead,7,gap*2,D);
    for(const z of [.76,1.37])bar(G(-gap,.04,z*f),G(gap,.04,z*f),.122,slate);
    yield;
   }
   quad(p(...G(-gap,.28,-.91)),p(...G(gap,.28,-.91)),p(...G(gap,.28,.91)),p(...G(-gap,.28,.91)),black,6,gap*2,1.82);
   for(let i=0;i<=N;i++){
    const x=mix(-gap,gap,i/N);
    bar(G(x,H,-D),G(x,H+.63,0),.129,steel);bar(G(x,H+.63,0),G(x,H,D),.129,steel);
    if(i%2===0)block(x,level(x)-.84,D-.36,.59,.26,.31,0xf2b467,8);
   }
  }
  function* binYard(x){
   const base=Math.max(Y(x,0),Y(x,6),Y(x,-6))+.32,t=level(x),w=3.16;
   pad(x,0,7.21,22.3,base);
   for(let i=-1;i<=1;i++){
    const z=i*7.18,H=t+9.1-(i===1?1.4:0),c=i===0?0x948776:0xad9f89;
    for(const f of signs)for(const d of signs)post(x+f*2.08,z+d*2.08,base+.38,base+7.23,.61,lead);
    ring(x,z,base+3.37,base+6.92,.52,w,iron);
    ring(x,z,base+6.92,H,w,w,c,3);
    ring(x,z,H,H+2.07,w,.31,steel,7);
    ring(x,z,H+2.07,t+11.91,.35,.35,slate);
    // Stanchions bear on the reinforced upper rim, not the sheet roof.
    for(const j of signs){
     bar([x+j*3.16,H-.1,z],[x+j*1.15,t+11.91,z],.158,oxide);
     bar([x+j*1.15,t+11.86,z],[x+j*3.16,H-1.52,z],.086,lead);
     block(x+j*3.16,H-.16,z,.61,.36,.62,iron);
    }
    block(x,t+11.65,z,2.97,.25,.34,iron);
    for(let y=base+6.92;y<H;y+=3.25)ring(x,z,y,y+.216,w+.082,w+.082,oxide);
    for(let k=0;k<12;k++){
     const a=k*Math.PI/6;post(x+w*Math.cos(a),z+w*Math.sin(a),base+6.93,H,.14,steel);
    }
    block(x,base+3.16,z,1.48,.46,1.31,lead);yield;
   }
   const y=t+11.86;
   block(x,y,0,2.78,.39,19.8,iron);
   for(const i of signs)for(const H of [.97,1.49])bar([x+i*1.29,y+H,-9.86],[x+i*1.29,y+H,9.86],.061,orange);
   for(let z=-9.86;z<10;z+=1.97)for(const i of signs)post(x+i*1.29,z,y+.38,y+1.49,.084,orange);
   cage(x-sign*w-.28,0,base,y,-sign);
  }
  if(key==='wind'){
   yield* hoist(sign*18.8,0,hero?14.68:10+r()*4,hero?10.6:7.3);
  }else if(key==='rope'){
   const w=gap+1.48,t=height+3.4;
   for(const d of signs){
    const x=d*w;
    bent(x,0,t-.42,4.26,6.44,1.66);
    for(const j of signs){
     block(x,t,j*1.97,4.4,.63,.54,lead);block(x,t+.63,j*1.97,2.19,.45,.74,orange);
    }
    block(x,t+1.05,0,1.26,2.13,5,iron);block(x,t+3.18,0,2.83,.31,5.96,oxide);
    cage(x-d*2.79,0,Y(x,0),t,-d);yield;
   }
   for(const j of signs){
    const c=(x,h=0)=>[x,t+1.04-5.91*(1-x*x/(w*w))+h,j*1.97];
    for(let i=0;i<20;i++){
     const X=mix(-w,w,i/20),V=mix(-w,w,(i+1)/20);
     for(const H of [0,.37])bar(c(X,H),c(V,H),.073,black);
    }
    for(const x of j<0?[-11,6.1]:[-3.77,12.63]){
     const [,y,z]=c(x);
     for(const f of signs){
      bar([x,y,z],[x,y-2.71,z+f*.93],.081,iron);
      bar([x-1.54,y-2.61,z+f*.92],[x+1.54,y-2.61,z+f*.92],.113,orange);
      quad(p(x-1.54,y-2.67,z+f*.91),p(x+1.54,y-2.67,z+f*.91),p(x+.99,y-4.26,z+f*.69),p(x-.99,y-4.26,z+f*.69),oxide,4,2.88,1.72);
      quad(p(x+f*1.54,y-2.67,z+.91),p(x+f*1.54,y-2.67,z-.91),p(x+f*.99,y-4.26,z-.69),p(x+f*.99,y-4.26,z+.69),steel,4,1.82,1.72);
     }
     block(x,y-4.34,z,2.03,.17,1.41,iron);block(x,y-.23,z,1.22,.68,.56,steel);
    }
    yield;
   }
  }else{
   if(s!==97857)yield* span();
   for(const f of signs){
    if(s===97857&&f!==sign)continue;
    const x=f*gap,t=level(x);
    if(key==='wash'&&f===sign){yield* binYard(x);continue;}
    bent(x,0,t-1.14,4.2,4.04,.74);
    block(x,t-.79,0,5.9,.48,5.21,iron);
    if(f===sign||key==='wash'){
     // Clerestory screenhouse at the high end, with vent cowls, ribs,
     // open catwalk and access ladder on the traffic-facing side.
     const h=key==='truss'?5.92:7.57;
     block(x,t-.31,0,5.6,h,5.02,steel,7);
     block(x,t+h-.31,0,6.23,.32,5.72,oxide);
     block(x,t+h,.28,2.6,1.14,2.38,lead);
     block(x,t+h+1.13,.28,3,.21,2.9,iron);
     for(const d of signs){
      block(x,t+h-2.71,d*2.534,5.31,1.68,.14,0x485d60,10);
      for(let i=-3;i<=3;i++)post(x+i*.827,d*2.637,t-.31,t+h-.31,.112,oxide);
      for(const v of [h-2.78,h-1.75,h-1.04])block(x,t+v,d*2.65,5.71,.106,.135,iron);
      block(x,t+2.23,d*2.96,6.72,.19,.91,lead);
      for(const v of [2.95,3.46])block(x,t+v,d*3.37,6.72,.073,.076,orange);
      for(let i=-2;i<=2;i++)post(x+i*1.59,d*3.37,t+2.38,t+3.46,.077,orange);
     }
     cage(x,3.49,Y(x,3.49),t+2.23,1);
    }else{
     ring(x,0,t-4.16,t-.23,.59,2.21,oxide);
     ring(x,0,t-.23,t+2.87,2.21,2.21,steel,7);
     ring(x,0,t+2.87,t+3.96,2.21,.41,lead);
    }
    yield;
   }
  }
  (group.userData.mineWorks??=[]).push({s,key});
 }
}
