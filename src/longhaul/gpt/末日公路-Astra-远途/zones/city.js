import {civilLayers} from './city-tidehall.js';
import {canalHill,canalShape,isCanal,drawCanal} from './city-canal.js';
export const roadShape=canalShape;
export const keepAtlasLegacy=({start})=>!isCanal(start);
import {lightEastBay} from './deep-city-light.js';
import {tenement,gallery as endStair,ivy,shopfront} from './deep-city-blocks.js';
import {planeTrees,streets,retrofitBridge} from './deep-city-avenue.js';
import {buildCinematicCity,usesCinematicCity,cityFrontageLightPaths as entryLightPaths} from './cinematic-city-frontage.js';
export const lightPaths=entryLightPaths;
import {kit,driftingDust,setBreeze,freightLink} from './city-mines-kit.js';
import {hash,smooth,noise,random} from '../world-route.js';

export const spec={
  id:'city',label:'空城黎明',subtitle:'东湾都市圈 · 旧城区至绿带',length:108000,seed:59073381,
  halfWidth:5.65,curvature:.52,elevation:.17,baseElevation:8,wetness:.15,keyLight:[.145,.156,-.974],sun:0xffcb97,fogDensity:.00265,
  palette:{sky:0x586d94,horizon:0xf0bc90,fog:0xbcaa9d,ground:0x7d7b6f,shoulder:0x786d5f,asphalt:0x4c5155,lane:0xd9c79f},
  landmarks:[
    {at:7600,label:'东湾旧港'},{at:15695,label:'东湾旧修造路',waypointOnly:true},
    {at:24824,label:'中央总站'},{at:31522,label:'石拱市集',waypointOnly:true},{at:39120,label:'三号环线断桥'},
    {at:47300,label:'东湾有轨街区',waypointOnly:true},{at:60420,label:'旧城西二街',waypointOnly:true},
    {at:63700,label:'荒城绿带'},{at:83032,label:'环线检修段',waypointOnly:true},
    {at:92300,label:'新湾车站'},{at:103700,label:'西站复绿街区',waypointOnly:true},
    {at:107858,label:'西湾货运支线',waypointOnly:true}
  ]
};

const districts=[
  // Density, facade and landmark styles for industrial inlet, suburbs, center, and greenbelt.
  {key:'feeder',dense:.34,tall:18,tone:[0x876e52,0xae9170,0x98a08a],tree:0x71814c,shoulder:0x958673},
  {key:'dock',dense:.70,tall:22,tone:[0x976752,0x906f57,0x788982,0x9e7d62],tree:0x7a8052,shoulder:0x887c63},
  {key:'market',dense:.79,tall:39,tone:[0xaa846b,0xaaa590,0x8b7964,0xb39775],tree:0x787e50,shoulder:0x8c8170},
  {key:'tower',dense:.94,tall:87,tone:[0x869397,0x929684,0xb7a890,0x899da2],tree:0x77814c,shoulder:0x8b8275},
  {key:'station',dense:.89,tall:54,tone:[0xa29d88,0xae8870,0xb4a396,0x898a89],tree:0x79894d,shoulder:0x938474},
  {key:'green',dense:.46,tall:27,tone:[0xa89c7d,0x8a927f,0x917868],tree:0x7d914e,shoulder:0x8f8867},
  {key:'depot',dense:.69,tall:31,tone:[0x8d816e,0x977357,0x8d9b91],tree:0x858748,shoulder:0x8b7f70},
  {key:'ruin',dense:.73,tall:72,tone:[0x8a8175,0x9a7962,0x797c71],tree:0x788156,shoulder:0x84786a}
];
const chapters=[
  [0,2],[539,0],[2300,2],[4500,6],[7030,1],[11100,0],[13400,2],[17900,3],[21000,4],
  [25100,3],[28900,2],[33300,6],[37100,7],[43100,5],[48600,0],[52000,1],[54700,2],
  [58800,7],[61700,5],[67240,0],[69760,6],[72100,2],[75140,3],[78900,1],[82900,6],
  [85900,5],[88870,4],[94100,3],[97800,2],[100700,5],[104400,0]
];
export function districtAt(s){
  let i=chapters.length-1;
  while(i>0&&s<chapters[i][0])i--;
  return districts[chapters[i][1]];
}
export function terrainHeight({s,x,edge,noise}){
  const d=districtAt(s),r=s+x*.46;
  let apron=0;
  if(s>49348&&s<49762&&edge>1.9){
    const w=smooth(49348,49470,s)*(1.-smooth(49630,49762,s)), sign=Math.sign(x);
    const near=edge-(sign<0?4.71:5.23)-.415*Math.sin((s-49501)*.048);
    const ridge=edge-(sign<0?18.18:23.24)-.93*Math.sin((s-49501)*.017);
    const basin=edge-(sign<0?27.34:31.77);
    const fore=-.254*Math.exp(-near*near/2.83);
    const fill=(.69+.24*Math.sin((s-49531)*.028+sign*.75))*Math.exp(-ridge*ridge/110.9);
    const soil=.311*Math.sin((s-49500)*.043+edge*.247+sign)*Math.exp(-basin*basin/293.12);
    apron=w*smooth(1.9,6.8,edge)*(fore+fill+soil)*(1.-smooth(38.94,66.24,edge));
  }
  return canalHill(s,x,edge)-.07+.18*noise(r,43,44)*smooth(1,18,edge)+
    smooth(29,99,edge)*(noise(r,512,182)*(d.key==='tower'?2.1:6.2)+3.1*noise(s-x*.21,137,323))+
    smooth(117,295,edge)*(14.1*noise(s+x,1700,715)+8.4*noise(r,244,2195))+apron;
}

export function* buildSection({THREE:T,group,index,start,globalStart,length,low,seed,rand,road,ground,widthAt,zone,atlasStock,atlasUniforms}){
  const K=kit(T,group,'city');
  lightEastBay(K,group,atlasStock,atlasUniforms??group.userData.reliefUniforms);
  planeTrees(K,road,widthAt);
  const {quad,tri,box,beam,tree,shrub,shade,shadeGrid,add,arr}=K;
  const N=length, W=zone.halfWidth, mode=districtAt(start+N*.5), r=rand;
  const between=(a,b)=>a+(b-a)*r();
  const choose=a=>a[Math.floor(r()*a.length)],rng=between;
  const st=(s,x,h=0)=>arr(ground(s,x,h));
  const rt=(s,x,h=0)=>arr(road(s,x,h));
  const yaw=s=>{const p=road(s-1),q=road(s+1);return Math.atan2(p.x-q.x,p.z-q.z);};
  const local=(p,y,S)=>{
    const c=Math.cos(S),s=Math.sin(S);
    return (x,z)=>[p[0]+x*c+z*s,p[1]+y,p[2]+z*c-x*s];
  };
  function* pad(s,span,x,d,col,type=9){
    let slice=0;
    for(let j=s;j<s+span-.001;j+=3.7){
      let t=Math.min(j+3.7,s+span);
      quad(st(j,x,.145),st(t,x,.145),st(t,x+d,.145),st(j,x+d,.145),col,type,t-j,Math.abs(d),0,Math.abs(j)*.08);
      if(++slice%16===0)yield;
    }
  }
  function* edging(side,a,b){
    if(b-a<1)return;
    yield* pad(a,b-a,side*(W+.53),side*(mode.dense>.6?9.74:5.2),mode.shoulder);
    if(mode.dense>.62)yield* pad(a,b-a,side*(W+10.26),side*28,0x777161,9);
    let slice=0;
    for(let s=a;s<b-.001;s+=2.4){
      const t=Math.min(s+2.34,b),x=side*(W+.615);
      const c=choose([0x96836b,0x887e6d,0xa19980,0x8c8374]);
      const h=r()<.10?.184:.215;
      quad(st(s,x,.023),st(t,x,.023),st(t,x,.215),st(s,x,h),c,3,t-s,.203);
      quad(st(s,x,h),st(t,x,.215),st(t,x+side*.19,.217),st(s,x+side*.19,.214),c,3,t-s,.193);
      if(++slice%12===0)yield;
    }
  }
  function zcross(s,side){
    const L=side*(W+.53);
    if(s>5&&s<N-5){
      for(let i=0;i<5;i++){
        const z=s+(i-2)*.93;
        quad(st(z,L+.1*side,.016),st(z+.49,L+.1*side,.016),st(z+.49,L+2.2*side,.016),st(z,L+2.2*side,.016),0x8e8c79,0,.49,2.1);
      }
    }
    const z=s+4.95, p=st(z,L+.49*side);
    box(p,.164,.47,.19,0x626258,4);
    const up=add(p,[0,5.89,0]),end=rt(z,side*1.21,5.82);
    beam(p,up,.073,0x595a51,4);beam(up,end,.069,0x5c6159,4);
    beam(add(p,[0,5.09,0]),rt(z,side*3.28,5.84),.049,0x6f6655,4);
    const A=add(end,[0,-.89,0]);
    box(A,.59,1.01,.285,0x383a38,4);
    for(let i=0;i<3;i++)box(add(A,[0,.126+i*.294,.173]),.245,.16,.089,i===1?0xd6a571:0x555048,i===1?8:0);
  }
  function streetlamp(s,side){
    const p=st(s,side*(W+1.26),.16),lean=r()<.14?between(.62,1.49)*side:0;
    box(p,.46,.527,.42,0x726753,3);
    let A=add(p,[.1+lean,5.91,0]),B=add(p,[0,.41,0]),C=add(A,[-side*2.41,.43,.033]);
    beam(A,B,.069,0x5e6767,4);beam(A,C,.063,0x595c57,4);
    beam(add(p,[lean*.862,4.81,0]),add(C,[side*.65,-.11,0]),.033,0x636058,4);
    box(C,.72,.128,.374,0x615d50,4);
    box(add(C,[0,-.042,.015]),.595,.057,.28,0xdec69a,8);
  }
  function podium(P,y,d,w,s,style,c,land){
    const S=yaw(s),sign=Math.sign(land), P0=local(P,-.21,S);
    const F=(u,h,v,width,hh,depth,col,type=0,key=0)=>box(add(P0(sign*(u-w*.5),v),[0,h,0]),width,hh,depth,col,type,S,style,key);
    const K0=style===1?3:2, bay=Math.max(2,Math.round(d/(style===1?5.3:4.21))), D=d/bay;
    const trim=mode.key==='station'?0xaca288:0x88775d;
    const key=between(.2,242);
    F((w+1.81)*.5,0,0,w-1.81,y,d,0x65574b,K0,key);
    F(.72,3.19,0,2.25,1.11,d+.29,trim,K0,key);
    F(.35,.075,0,1.63,.271,d+.2,0x766957,3,key);
    for(let j=0;j<bay;j++){
      const z=(j+.5)*D-d*.5;
      F(.421,.24,z-D*.475,1.21,3.20,.529,c,K0,key+j);
      if(j===bay-1)F(.421,.24,z+D*.475,1.21,3.20,.529,c,K0,key+j+3);
      if((j+style)%3===1){
        // Some roller doors remain half raised; the dark recess is a separate backing plane.
        const suspended=(j+Math.floor(key))%6<2;
        if(suspended){
          F(1.47,.334,z,.17,2.795,D-.71,0x404840,10,key+j);
          F(.681,1.841,z,.174,1.307,D-.649,0x786e5d,7,key+j);
          F(.556,1.808,z,.223,.091,D-.651,0x8a7660,4,key+j);
          const Y=.395+D*.139;
          F(1.17,.36,z-D*.172,.477,Math.min(1.09,Y),.825,0x816d59,7,key+j);
        }else F(.68,.288,z,.147,2.861,D-.63,0x766b59,7,key+j);
        for(const f of [-1,1])F(.525,.31,z+f*(D*.5-.292),.147,2.79,.127,0x756958,4,key);
      }else{
        const pos=-.2+D*.059;
        const opened=(j+Math.floor(key*2))%7===1;
        F(.82,.641,z-pos,.149,2.396,D*.64,opened?0x43554f:0x4b5b59,10,key+j);
        F(.48,.585,z-pos,.371,.117,D*.642,trim,3,key+j);
        F(opened?1.34:.56,.271,z+D*.30,.159,2.83,.891,0x414a46,10,key+j);
        F(.469,.32,z+D*.30,.391,.129,1.047,trim,3,key+j);
        if(opened){
          F(.427,.354,z+D*.30-.461,.191,2.667,.116,0x79705e,4,key);
          F(.427,.354,z+D*.30+.461,.191,2.667,.116,0x79705e,4,key);
        }
        for(const a of [-1,1]){
          F(.736,.23,z+a*(D*.313),.168,2.971,.088,0x685747,4,key);
          F(.654,1.81+a*.31,z,.097,.077,D*.66,0x5c5848,4,key);
        }
      }
      if(j%3!==2||mode.key==='station'){
        const p=P0(sign*-.64-sign*w*.5,z), A=add(p,[0,3.165,0]);
        F(-.45,3.26,z,1.39,.204,D-.205,style%2===0?0x63746f:0x836752,4,key+j);
        if((j+Math.floor(key))%13===0){
          F(-.78,3.187,z,.281,.087,.462,0xe0b983,8,key);
          F(-.75,3.291,z,.462,.13,.561,0x8d775f,4,key);
        }
        if(!low)for(const a of [-1,1]){
          const q=P0(sign*(1.52-w*.5),z+a*D*.399);
          beam(add(q,[0,3.46,0]),add(A,[sign*-.13,.149,(z+a*D*.399)-z]),.043,0x6b5f4b,4);
        }
      }
    }
  }
  function fabricTower(s,x,b,w,d,h,style,id,tint,near,form){
    // Deterministic construction eras (not patch colours): beveled curtain
    // wall, stepped residential pair, and municipal archive stone ribs.
    const S=yaw(s),side=Math.sign(x),T0=local(b,0,S),f=(u,v,y)=>add(T0(side*u,v),[0,y,0]);
    const B=(a,z,y,W,D,H,col,k=1,profile=style,bias=0)=>box(f(a,z,y),W,H,D,col,k,S,profile,id+bias);
    const Y=(t)=>h*t, cap=0x8f8778, stone=0xaa9c87, forIron=0x74706a;
    if(!near){
      const lowY=Math.min(...[-1,1].flatMap(k=>[-1,1].map(j=>st(s+k*d*.443,x+j*w*.445,-.231)[1])));
      const ledge=Math.max(.23,b[1]-lowY+.236);
      B(0,0,-ledge,w*.907,d*.891,ledge+.062,0x8b8173,3);
    }
    function skirt(a,z,y,W,D,H,bevel,col,k=1,bias=0){
      const radius=Math.min(bevel,W*.32,D*.31);
      const X=W*.5,Z=D*.5,v=[
        [-X,-Z+radius],[-X+radius,-Z],[X-radius,-Z],[X,-Z+radius],
        [X,Z-radius],[X-radius,Z],[-X+radius,Z],[-X,Z-radius]];
      const p=(i,y0)=>f(a+v[i%8][0],z+v[i%8][1],y+y0);
      for(let i=0;i<8;i++){
        const j=(i+1)%8,w=Math.hypot(v[j][0]-v[i][0],v[j][1]-v[i][1]);
        quad(p(i,0),p(j,0),p(j,H),p(i,H),i%2===0&&k===1?0x728481:col,k,w,H,style,id+bias+9.71*i);
      }
      if(H<=.75||y+H>=h*.7)for(let i=0;i<8;i++){
        tri(p(i,H),p(i+1,H),f(a,z,y+H),col,k===1?3:k,W*.39,D*.29,id+bias);
      }
    }
    // A distant footprint still changes its skyline, but it does not carry
    // the near-plot window sills or stair rails that are too small to resolve.
    if(!near){
      if(form===0){
        const step=h*.354;
        skirt(0,0,0,w,d,step,w*.148,tint,1,2.8);
        skirt(w*.071,d*.074,step,w*.819,d*.801,h-step,w*.142,0x859593,1,41.3);
        B(w*.093,d*.055,h,w*.576,d*.649,.872,cap,3);
      }else if(form===1){
        B(0,-d*.232,0,w*.94,d*.536,h*.835,0x9c9683,1,1,7.12);
        B(w*.083,d*.248,0,w*.827,d*.512,h,0x979786,1,1,61.1);
        B(w*.137,d*.263,h,w*.584,d*.422,1.75,0x837b68,3);
      }else{
        B(0,0,0,w,d,h*.317,0xa69982,1,2,24.2);
        B(w*.173,d*.055,h*.308,w*.681,d*.843,h*.431,0x98917d,1,2,55.32);
        B(w*.173,d*.055,h*.732,w*.651,d*.682,h*.271,0x928c7a,1,2,71.2);
        B(w*.237,-d*.141,h,w*.442,d*.503,2.142,0xa29781,3);
      }
      return;
    }
    if(form===0){
      const step=.34+.082*(id%2.5), W2=w*.84,D2=d*.77, a=w*.086,z=d*(id%2>1?.087:-.095);
      skirt(0,0,0,w,d,Y(step),w*.149,tint,1,3.2);
      skirt(0,0,Y(step),w+.52,d+.47,.51,w*.16,cap,3,3.2);
      skirt(a,z,Y(step)+.43,W2,D2,h-Y(step)-.43,w*.142,0x839492,1,37.);
      skirt(a,z,h,W2+.46,D2+.46,.435,w*.142,cap,3,37.);
      const A=near?7:4, pitch=(D2*.685)/A;
      for(let j=0;j<=A;j++){
        const Z=z-D2*.342+j*pitch,K=a-W2*.505+.057*(j%3);
        beam(f(K,Z,Y(step)+.38),f(K,Z,h+.258),j%3===1?.119:.093,forIron,4);
        if(near&&j%3===2){
          const mid=Y(.68)+.51, D=pitch*.72;
          B(K-.063,Z,mid,.189,D,.129,0x8f8774,4);
          B(K-.028,Z,mid-D*.144,.201,D*.698,.091,0x797770,4);
        }
      }
      const A0=a+w*.089,X=W2*.372,Z=D2*.61;
      skirt(A0,z,h+.43,X,Z,2.77,w*.068,0x797f7d,7,90.);
      B(A0,z,h+3.190,X+.44,Z+.24,.198,cap,3);
      if(near||h>45){
        const Y=h+3.373, A=f(a+w*.13,z+D2*.14,Y),Q=f(a+w*.13,z+D2*.14,Y+Math.min(7.24,h*.141));
        beam(A,Q,.093,0x7c7c70,4);
        beam(f(A0+.43,z-D2*.19,Y),f(a+w*.13,z+D2*.14,Y+Math.min(5.49,h*.10)),.043,0x6d6d63,4);
      }
    }else if(form===1){
      const H=h*(id%2>1?.84:.90),Z=d*.321,W=w*.85,A=w*.083,T2=d*.472;
      B(.10,-d*.223,0,w*.941,Z*1.88,H,0x9b9584,1,1,9.2);
      B(A,d*.253,0,W,T2,h,0x929783,1,1,61.2);
      B(A,d*.183,Y(.19),W*.81,d*.402,H*.48,0x9b9280,1,1,32.4);
      for(const [X,Y1,z1,D1,WQ] of [[A,h,d*.253,T2,W],[-.04,H,-d*.223,Z*1.89,w*.949]]){
        B(X,z1,Y1,WQ+.39,D1+.37,.376,0xa29275,3);
        B(X+w*.171,z1+T2*.11,Y1+.373,WQ*.52,D1*.598,2.11,0x8d8c79,3);
        for(const j of [-1,1])B(X+w*.15,z1+D1*.29*j,Y1+2.477,WQ*.40,.55,1.02,0x786d61,4);
        if(!near)continue;
        // Individual open balcony slabs sway in depth; projections are never
        // over the main road. Keeping ~4 levels is enough for the moving view.
        const edge=X-WQ*.5;
        for(let i=0;i<(low?2:4);i++){
          const q=.18+i*(low?.365:.193),Y=Y1*q+1.07, D=D1*.549,W0=1.69+.24*(i%3);
          B(edge-W0*.37,z1,Y,W0,D,.159,0x9b8b75,3);
          beam(f(edge-W0*.84,z1-D*.50,Y+1.035),f(edge-W0*.845,z1+D*.5,Y+1.041),.029,0x81735d,4);
          for(let j=0;j<(low?3:4);j++){
            const U=j/(low?2:3), Z=z1+(U-.5)*D;
            beam(f(edge-W0*.844,Z,Y+.167),f(edge-W0*.849,Z,Y+1.054),.019,forIron,4);
          }
        }
      }
      // Service spine, stairs and roof parapet maintain a distinct split
      // silhouette instead of scale-copying a single white window box.
      const V=h*.82;
      B(w*.209,d*.031,0,w*.41,d*.136,V,0xa3947f,3);
      B(w*.209,d*.031,V,w*.44,d*.176,.382,0x9a8c77,3);
      for(const j of [-1,1]){
        const z=j*d*.444,Y=near?1.15:1.42,X=-.327*w;
        B(X,z+(.016*j),Y,.685,.441,V*.731,0x999384,3);
        const n=near?5:3;
        for(let r=0;r<n;r++){
          const y=Y+(r+1)*V*.621/(n+1);
          B(X-w*.076,z+.066*j,y,w*.201,.39,.163,0xa29780,3);
        }
      }
      for(const j of [-1,0,1])B(w*.085,d*.042+j*.641,h*.34,.18,.224,h*.412,0x6d7368,7);
    }else{
      const U=h*.278,T=h*.692,X=w*.607,Z=d*.844,g=.187*w, t0=near?.152:.116;
      B(.043,0,0,w,d,U,0xa49b87,1,2,26.6);
      B(.043,0,U,w+.39,d+.34,.465,0xb1a288,3);
      // Archive plan uses a two-wing podium with a stone core and necked
      // upper plates. Continuous stone fins cast shadows from morning light.
      skirt(g,0,U+.458,X,Z,T-U-.456,w*.104,0x928c79,1,13.6);
      B(g,0,T,X+.45,Z+.41,.469,0xb4a386,3);
      B(.207*w,-d*.194,U+.426,X*.47,Z*.48,h-U-.44,0x998b75,near?16:3,2,8.2);
      B(.207*w,-d*.194,h,X*.499,Z*.504,.352,0xaa9c81,3);
      B(g,d*.05,T+.464,X*.92,Z*.71,h-T-.43,0x8e8e7d,1,2,61.1);
      B(g,d*.05,h,X*.958,Z*.752,.371,0xb1a386,3);
      const archFace=g-X*.51,lateral=w*.49;
      const courses=4;
      // Cut-back wall planes and weathered stone eyebrows run over the
      // archive glazing, keeping it different from the smooth curtain walls.
      for(let j=0;j<courses;j++){
        const y=U+1.49+j*(T-U-1.77)/courses, width=j%3===0?.661:.406;
        B(archFace-.04,0,y,width,Z*.819,j%3===0?.403:.238,
          j%3===0?0xb0a087:0xa89981,3);
        if(near&&j%3===2){
          B(archFace+.24,Z*.225,y+.402,.322,Z*.312,.599,0xa19079,16);
          B(archFace+.24,-Z*.212,y+.398,.326,Z*.23,.601,0xa2937b,16);
        }
      }
      if(near){
        const A=-lateral-.16;
        B(A,0,U-1.151,.751,d*.94,.321,0xa29279,3);
        B(A-.31,0,U-1.047,.377,d*.91,.212,0xa59680,3);
        for(let j=0;j<4;j++){
          const z=d*(-.355+j*.224),H=U*.63;
          B(A+.174,z,H,.673,d*.072,U-H-1.09,0xaba089,16);
          B(A+.045,z,H+.15,.315,d*.054,.287,0xa3947d,3);
        }
      }
      for(let j=0;j<(near?6:4);j++){
        const D=Z*.63, z=-D*.5+j*D/(near?5:3), H=T-U-.10, ox=g-X*.505;
        B(ox,z,U+.46,.44,.28,H,0x9b8e76,3);
        B(ox-.17,z,U+H+.233,.344,.36,.318,0xa69984,3);
        if(near&&(j%3!==1)){
          const lower=w*.5, A=-lower-.063;
          B(A,z,0,.462,.338,U+.276,0xa99b83,3);
          B(A-.127,z,U-.58,.501,.634,.172,0xa19785,3);
        }
      }
      const Wq=w*.598,Dq=d*.52,Hq=Math.min(2.38,h*.108),Xq=.192*w;
      B(Xq,0,h+.37,Wq,Dq,Hq,0x838173,7);
      B(Xq,0,h+Hq+.357,Wq+.99,Dq+.71,.375,0x9e8d73,3);
      for(const j of [-1,1]){
        const a=f(Xq+j*Wq*.32,-Dq*.31,h+Hq+.74),q=f(Xq+j*Wq*.32,Dq*.26,h+Hq+.74);
        beam(a,q,.076,0x7e7460,4);
      }
      if(near)B(-w*.46,d*.18,U-1.018,1.167,2.16,.118,0x7c7769,4);
    }
    if(near){
      const edge=x-side*w*.50;
      shadeGrid((u,v)=>st(s+v*d*.55-1.12,edge+u*1.98+side*.104,.166),.52,3,4);
    }
  }
  function lot(s,x,w,d,h,near,force){
    const S=yaw(s), P=st(s,x,-.15), style=choose([0,1,2]), sign=Math.sign(x);
    const tint=choose(mode.tone), id=between(.015,126), base=near?4.3:0,
      topple=force==='breach'||(near&&mode.key==='ruin'&&r()<.61);

    const b=add(P,[0,base,0]);
    const fabricMode=(mode.key==='station'||mode.key==='tower')&&!topple;
    const paintZone=start+s, varied=(hash(Math.floor(paintZone*7.71)^seed^Math.floor(x*5.39))>>>0);
    if(near&&(!fabricMode||h<26||varied%11>=3)){
      r(); // former threshold key
      tenement(K,P,w,d,h,S,sign,varied,mode.key,low);
      if(topple){
        r(); // former bite and beam choices
        for(let i=0;i<Math.floor((h-.56*h)/3.11)*6;i++)r();
      }else if(h>31)r();
      return;
    }
    if(near)podium(P,base,d,w,s,style,tint,x);
    if(near||(fabricMode&&h>=47&&varied%11<5)){
      const dateMode=(hash(Math.floor(paintZone/158.7)^(x<0?0x7921:0x9a25))>>>0)%5;
      const form=mode.key==='station'?[2,2,1,2,1][dateMode]:[0,1,2,0,1][dateMode];
      fabricTower(s,x,b,w,d,h,style,id,tint,near,varied%5===1?(form+1)%3:form);
      // Consume the original antenna coin only, preserving the neighboring
      // buildings, lamp history and abandoned parked cars at identical metres.
      if(h>31)r();
      return;
    }
    // Distant fabric still has a folded or stepped silhouette; avoid
    // reverting to five identical flat sides on the far side of a street.
    fabricTower(s,x,b,w,d,h,style,id,tint,false,varied%3);
    if(h>31)r();
  }
  function vehicle(s,x,kind=0){
    const P=st(s,x,.091), A=yaw(s)+(r()<.5?Math.PI:0)+between(-.11,.13), F=local(P,0,A);
    const w=kind?2.15:1.79,d=kind?6.05:4.61,h=kind?2.35:1.31,c=choose([0x777a66,0x5e7a77,0x8a6554,0x9b8460]);
    shade(st(s,x,mode.dense>.55?.161:.025),w*.81,d*.67,.61,A);
    const q=(u,y,z)=>add(F(u,z),[0,y,0]);
    // Rolled steel fenders around a tapered sill, not a full-width solid
    // planted through the tire contact patches. Rear deck sits above hood.
    const loop=(Y,W,D)=>[[-W+.15,D], [W-.15,D],[W,D-.18],[W,-D+.17],
      [W-.16,-D],[-W+.16,-D],[-W,-D+.18],[-W,D-.17]].map(([u,z])=>q(u,Y,z));
    const shell=[loop(.205,w*.425,d*.466),loop(.391,w*.5,d*.501),loop(.657,w*.491,d*.493),loop(.754,w*.459,d*.468)];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(let k=0;k<3;k++){
        const m=shell[k],n=shell[k+1];
        quad(m[i],m[j],n[j],n[i],k===0?0x393938:c,4,.4,.2);
      }
      tri(shell[3][i],shell[3][j],q(0,.754,0),c,4);
    }
    for(const j of [-1,1]){
      const bump=q(0,.283,j*d*.499);
      box(bump,w*.91,.103,.128,0x4e4f47,4,A);
      box(q(0,.452,j*d*.503),w*.504,.174,.041,0x30383b,4,A);
      if(j>0)for(let m=0;m<3;m++)beam(q(-w*.23,.47+m*.055,j*d*.513),q(w*.23,.47+m*.055,j*d*.513),.011,0x91978c,4);
      else box(q(0,.471,j*d*.512),.391,.123,.028,0xb59968,8,A);
      for(const k of [-1,1]){
        box(q(k*w*.34,.494,j*d*.497),.333,.121,.12,j>0?0xe5bd76:0x9a372a,8,A);
        const radius=kind?.368:.317,y=radius+.017;
        // Deep inset hub and sidewall; bottoms actually meet the sidewalk.
        const E=(f,u,r)=>q(k*(w*.463+u),y+r*Math.sin(f),j*d*.301+r*Math.cos(f));
        const n=low?8:12;
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n,t=(i+1)*Math.PI*2/n;
          quad(E(a,-.092,radius),E(a,.132,radius),E(t,.132,radius),E(t,-.092,radius),0x292823,0,.2,.18);
          quad(E(a,.132,radius),E(t,.132,radius),E(t,.136,radius*.54),E(a,.136,radius*.54),0x262421,0,.17,.13);
          tri(E(a,.137,radius*.54),E(t,.137,radius*.54),E(0,.149,0),i%2?0x786855:0x494638,4);
        }
      }
    }
    const rw=w*.369,a=d*(kind?.441:.29),b=d*(kind?.388:.181),H=h-.034;
    quad(q(-rw,H,-b),q(rw,H,-b),q(rw,H,b),q(-rw,H,b),c,4,w*.68,d*.39);
    for(const f of [-1,1]){
      beam(q(f*w*.493,.609,-d*.401),q(f*w*.493,.609,d*.401),.021,0x433d34,4);
      beam(q(f*rw,H,-b),q(f*rw,H,b),.041,c,4);
      beam(q(-rw,H,f*b),q(rw,H,f*b),.043,c,4);
      for(const z of [-a*.43,a*.32])box(q(f*w*.494,.671,z),.052,.048,.201,0x504537,4,A);
      quad(q(-rw*1.21,.758,f*a),q(rw*1.21,.758,f*a),q(rw,H,f*b),q(-rw,H,f*b),0x526460,10,w*.71,.71);
      quad(q(f*rw*1.24,.756,-a),q(f*rw*1.24,.756,a),q(f*rw,H,b),q(f*rw,H,-b),0x485a56,10,d*.56,.63);
      for(let i=0;i<3;i++){
        const t=i-1;beam(q(f*rw*1.24,.755,t*a),q(f*rw,H,t*b),.036,c,4);
      }
    }
  }
  function bridge(s,broken){
    const shadowAt=s-35.26;
    shadeGrid((u,v)=>{
      const z=shadowAt+v*5.81, x=streetWidth(z)*u;
      return rt(z,x,surf(z,x)+.021);
    },broken?.122:.293,6,8);
    const center=rt(s,0,6.87),cb=(x,y,z)=>[center[0]+x,center[1]+y,center[2]+z];
    retrofitBridge(K,cb,broken,low);
    for(const side of [-1,1]){
      const base=st(s,side*(W+3.42)),top=cb(side*(W+3.42),.31,0);
      box(base,1.57,top[1]-base[1],3.21,0x928375,3);
      box(add(top,[0,-.44,0]),2.69,.781,3.86,0x8c8070,3);
      for(const f of [-1,1]){
        const z=f*1.65;
        beam(cb(side*(W+3.42),-3.45,z),cb(side*(W-.08),.35,z),.281,0x736854,3);
      }
      const edge=broken?side*(3.08+(side>0?1.11:0)):side*.01, far=side*39.5;
      const L=Math.abs(far-edge),X=(far+edge)*.5;
      box(cb(X,0,0),L,.383,5.13,0x8b8176,3);
      for(const f of [-1,1]){
        const z=f*2.06;
        box(cb(X,.33,z),L,.197,.23,0x72624f,4);
        box(cb(X,2.69,z),L,.18,.254,0x756552,4);
        for(let k=0;k<=Math.ceil(L/2.8)-1;k++){
          const p=edge+(L/Math.ceil(L/2.8))*side*k;
          beam(cb(p,.45,z),cb(p,2.69,z),.081,0x7e6850,4);
          beam(cb(p,.45,z),cb(p+2.77*side,2.71,z),.114,0x796149,4);
        }
        if(broken)for(let i=0;i<7;i++){
          const d=between(.3,1.94), q=cb(edge-side*d,.12-between(.19,1.07),z-between(0,1.22)*f);
          beam(cb(edge,.19+i*.11,z+f*.052*i),q,.038,0x75513b,4);
          if(i%2===0)beam(q,add(q,[-side*.43,-.496,-.103*f]),.027,0x806048,4);
        }
      }
      if(broken)for(let i=0;i<12;i++){
        const a=i*.389,b=i*.399, t=cb(edge-side*between(0.11,.68),-.42-between(.05,.61),-2.35+a);
        tri(cb(edge,.37,-2.4+a),cb(edge,.37,-2.4+b+.388),t,0x97836a,3);
      }
    }
  }




  function warehouse(s,x,w,d,doors=4){
    const side=Math.sign(x),A=yaw(s),source=st(s,x,-.19);
    const f=local(source,0,A),P=(u,y,z)=>add(f(side*u,z),[0,y,0]),
      B=(u,y,v,w,h,d,c,k=0)=>box(P(u,y,v),w,h,d,c,k,A);
    const wall=choose([0xa28a70,0x9b8267,0x928c7b,0x9c7f68]),
      metal=choose([0x5e7778,0x77746c,0x82765f]),edge=-w*.5,Z=d*.5,h=rng(4.5,7.1);
    B(0,0,0,w+.28,.511,d+.73,0x837660,3);
    B(1.19,.489,0,w-2.38,h-.49,d,wall,2);
    B(edge+.722,h-.62,0,1.782,.711,d+.473,0x9f8971,2);
    const bay=d/doors,bw=bay*.84;
    for(let j=0;j<doors;j++){
      const s=(j+.50-doors*.5)*bay,open=(j+doors+Math.floor(start/155))%3===1;
      B(edge+.612,.52,s-bay*.47,1.28,h-.701,.554,wall,2);
      B(edge+.628,4.16,s,1.29,Math.max(.49,h-4.76),bw+.23,wall,2);
      if(j===doors-1)B(edge+.619,.52,s+bay*.466,1.26,h-.701,.54,wall,2);
      B(edge+.89,open?2.91:.56,s,.18,open?1.23:3.617,bw,metal,7);
      B(edge+1.193,.62,s,.091,2.87,bw-(open?1.19:.0),0x41413b,10);
      for(const f of [-1,1]){
        B(edge+.286,.421,s+f*bw*.501,.249,3.703,.126,0x776652,4);
        B(edge-1.21,.539,s+f*bw*.498,.248,.758,.179,0x907150,4);
      }
      B(edge-.79,.243,s,2.068,.259,bw-.19,0x8f806b,3);
      const U=edge+.59,V=edge-1.417;
      quad(P(U,3.87,s-bay*.475),P(U,3.87,s+bay*.475),P(V,3.491,s+bay*.475),P(V,3.528,s-bay*.475),0x776956,7,bay*.95,2.02);
      beam(P(V,3.531,s-bay*.477),P(V,3.501,s+bay*.476),.043,0x66594d,4);
      for(const z of [-bay*.417,bay*.407])beam(P(U,3.241,s+z),P(V,3.515,s+z),.055,0x715e49,4);
      if(open&&j%2){
        for(let k=0;k<4;k++)B(edge-1.37,.53+(k%2)*.491,s+(k%2)*.23+k*.231,.631,.481,.597,0x9d8265,7);
      }
    }
    for(const side of [-1,1]){
      quad(P(0,h+.971,-Z-.41),P(0,h+.971,Z+.41),P(side*(w*.514),h-.139,Z+.41),P(side*(w*.514),h-.139,-Z-.41),metal,7,d+.82,w*.53);
      tri(P(-w*.5,h-.12,side*Z),P(w*.5,h-.12,side*Z),P(0,h+.941,side*Z),wall,2,w,.98);
    }
    const crown=-w*.231;
    for(let j=0;j<3;j++)B(crown,h+.429,(j-1)*d*.274,w*.19,.714,d*.171,0x718780,10);
    if(!low)for(let i=0;i<Math.ceil(d/1.13);i++){
      const z=(i/Math.ceil(d/1.13)-.5)*d;
      beam(P(edge-.092,h-.129,z),P(0,h+.994,z),.025,0x7d7061,4);
      beam(P(0,h+.992,z),P(w*.511,h-.125,z),.019,0x7e7463,4);
    }
    shade(st(s,x-side*(w*.5+.58),.165),3.58,d*.71,.63,A);
  }
  function containers(s,side,startBay=0){
    const yaw0=yaw(s)+.033*side,D=between(5.9,7.12);
    const P0=st(s,side*(W+8.18+startBay),.181),f=local(P0,0,yaw0);
    const p=(x,y,z)=>add(f(side*x,z),[0,y,0]);
    for(let j=0;j<3;j++){
      const x=j*2.66,z=j%2===0?.36:-.46;
      const Q=p(x,0,z),c=choose([0x8e694f,0x807662,0x617771,0x997f67]),H=j===1?2:1;
      for(let n=0;n<H;n++){
        const y=n*2.34;
        box(p(x,y,z),2.341,2.343,D,c,7,yaw0);
        for(const f of [-1,1])for(const k of [-1,1])beam(p(x+f*1.168,y+.13,z+k*D*.5),p(x+f*1.168,y+2.29,z+k*D*.5),.053,0x82735d,4);
        for(const g of [-1,1]){
          box(p(x,y+g*.048+.119,z),2.424,.089,D+.104,0x82745e,4,yaw0);
          beam(p(x-.96,y+1.035,z+g*(D*.502)),p(x+.96,y+1.035,z+g*(D*.502)),.035,0x826a53,4);
        }
        for(let k=0;k<(low?10:17);k++){
          const t=z+(k/(low?9:16)-.5)*D*.924;
          box(p(x-1.166,y+.114,t),.062,2.103,.043,0x796e5c,4,yaw0);
        }
        for(const S of [-1,1])box(p(x+S*.478,y+.348,z+D*.499),.072,1.601,.106,0x665a4d,4,yaw0);
      }
      shade(st(s,side*(W+8.18+startBay+x),.16),1.94,D*.69,.64,yaw0);
    }
  }
  function gantry(s,side,rail=false,inset=null) {
    const center=side*(W+(inset??(rail?15.68:20.13))),S=yaw(s);
    const P0=st(s,center,.041), f=local(P0,0,S), p=(x,y,z)=>add(f(side*x,z),[0,y,0]);
    const a=rail?4.41:7.31,b=rail?7.6:11.72,h=rail?7.52:11.41;
    const steel=rail?0x6e7775:0x92755c, dark=0x615e54;
    for(const X of [-a,a])for(const Z of [-b,b]){
      box(p(X,-.204,Z),1.141,.602,1.71,0x8a7e68,3,S);
      beam(p(X,.28,Z),p(X*.82,h-.28,Z*.94),.174,steel,4);
      beam(p(X+side*.24,.56,Z-.73),p(X*.85,h-1.11,Z*.86),.091,dark,4);
    }
    for(const Z of [-b,b]){
      beam(p(-a*.84,h-.19,Z*.94),p(a*.84,h-.19,Z*.94),.178,steel,4);
      beam(p(-a*.88,h+.91,Z*.94),p(a*.88,h+.91,Z*.94),.126,steel,4);
      for(let k=0;k<7;k++){
        const X=a*.84*(k/7*2-1),L=2*a*.84/7;
        beam(p(X,h-.16,Z*.95),p(X+L,h+.91,Z*.95),.084,steel,4);
        beam(p(X,h-.16,Z*.95),p(X,h+.91,Z*.95),.062,dark,4);
      }
      for(const X of [-a,a])beam(p(X,.73,Z),p(X*.82,h-1.48,-Z*.86),.107,dark,4);
    }
    for(const X of [-a*.72,0,a*.72])box(p(X,h+.35,0),.314,.656,b*2.05,steel,4,S);
    if(!rail){
      box(p(-a*.16,h-.38,-1.78),1.749,.87,2.496,0x877864,4,S);
      for(const d of [-1,1])beam(p(-a*.17+d*.187,h-.44,-1.78),p(-a*.17+d*.071,h-3.19,-1.89),.025,0x5f5449,4);
      box(p(-a*.17,h-3.24,-1.89),.811,.221,1.023,0x75644f,4,S);
      beam(p(a*.77,h-1.73,b*.97),p(a*1.45,h+.42,b*.76),.164,steel,4);
      box(p(a*.95,h-1.56,b*.76),1.601,1.521,2.316,0x856f58,4,S);
      box(p(a*1.478,h-1.381,b*.76),.105,.956,1.775,0x465b58,10,S);
    }else{
      const platform=(X,z)=>p(X,.119,z);
      for(const X of [-a*.73,a*.39])for(let j=-12;j<12;j++){
        const z=j*1.16;
        beam(platform(X-.041,z),platform(X-.041,z+1.16),.049,steel,4);
        box(p(X,.019,z),1.81,.132,.147,0x82755d,7,S);
      }
      const v=p(-a*.73,.136,1.4),c=0x786e59;
      box(v,2.591,.51,13.46,c,4,S);
      box(add(v,[0,.44,0]),2.71,2.269,13.19,0xa29477,7,S);
      box(add(v,[0,2.71,0]),2.701,.226,12.91,0x726559,4,S);
      for(let j=-4;j<=4;j++)box(p(-a*.73-1.383,1.68,j*1.295+1.4),.171,1.02,1.011,0x4e645f,10,S);
    }
    shade(st(s,center,.174),a*1.26,b*.95,.37,S);
  }

  function* terraceBlock(s,side,depth,width,height,variant,civic=false,repair=false,plan=null){
    const difference=variant%4,defaultEdge=W+rng(7.61,9.27)+(civic?1.16:0),edge=plan?.edge??defaultEdge;
    const x=side*(edge+width*.5), base=st(s,x,-.213),theta=yaw(s),point=local(base,0,theta);
    const p=(x,y,z)=>add(point(side*(x-width*.50),z),[0,y,0]);
    const B=(x,y,z,w,h,d,c,k=0)=>box(p(x,y,z),w,h,d,c,k,theta);
    const Z=depth*.5, gallery=civic?2.77:1.92, h0=civic?4.9:4.23;
    const stone=choose([0xb0a387,0xa5977f,0xb8a98d,0xa79782]);
    const clay=choose([0xa17b63,0xb18c70,0x94735b,0xac8665,0xa18370]);
    const tint=choose([0x9e9483,0x9b8c74,0xafa189,0x9e927e]),shut=choose([0x6c7768,0x7c7c69,0x766452,0x667266]);
    const cool=0x414f50, iron=0x7a6854;
    if(plan?.far&&low){
      // Same distinct overall stepped masonry silhouette in portrait.
      // Model the near-facing thresholds and sill courses, but do not
      // populate each distant balcony with microscopic rails and shutters.
      const pitch=civic?3.51:3.05,floors=plan.floors??2,top=h0+.382+floors*pitch;
      B(width*.52,.139,0,width*.969,top,depth+.071,civic?stone:clay,civic?3:2);
      const bays=3+(depth>18?1:0),D=depth/bays;
      for(let j=0;j<bays;j++){
        const z=(j+.5)*D-Z;
        B(.081,.634,z,.132,2.51,D*.61,cool,10);
        B(.191,.411,z,.391,.221,D*.76,stone,3);
        for(let f=0;f<floors;f++){
          const y=h0+.359+f*pitch;
          B(.069,y+.614,z,.159,1.72,D*.583,(j+f+variant)%5===0?0x41413a:cool,10);
          B(-.057,y+.481,z,.408,.139,D*.718,stone,3);
        }
      }
      B(width*.52,top,0,width+.52,.297,depth+.709,stone,3);
      if(difference===1||civic){
        B(width*.66,top+.30,0,width*.667,2.99,depth*.808,tint,1);
        B(width*.66,top+3.29,0,width*.728,.216,depth*.867,stone,3);
      }else for(const t of [-1,1]){
        const v=width*.50+t*width*.536,y=top+.3,roof=variant%2?0x7a7263:0x8a7460;
        quad(p(width*.5,y+1.91,-Z-.31),p(width*.5,y+1.91,Z+.31),p(v,y,Z+.31),p(v,y,-Z-.31),roof,7,depth+.62,width*.56);
        tri(p(0,y,t*Z),p(width,y,t*Z),p(width*.5,y+1.91,t*Z),clay,2,width,1.91);
      }
      shadeGrid((u,v)=>st(s+v*depth*.64,x-side*(width*.53+u*2.71),.162),.511,4,6);
      return;
    }
    // The longitudinal shell stops at the back of the recessed shop wall.
    B(gallery+(width-gallery)*.5,.137,0,width-gallery,h0,depth,civic?stone:clay,civic?3:2);
    B(gallery*.49,.141,0,gallery+.46,.231,depth+.37,0x8b806d,9);
    B(gallery*.38,h0-.49,0,gallery*1.31,.541,depth+.58,civic?stone:clay,civic?3:2);
    const N=Math.max(civic?4:3,Math.floor(depth/(civic?4.82:4.35))),cell=depth/N;
    for(let j=0;j<N;j++){
      const z=(j+.5)*cell-Z, recess=(j+variant)%4===1,
        rear=gallery-(recess?.039:.48), opening=cell-(recess?.43:.58);
      B(.493,.352,z-cell*.475,.94,3.61,.378,clay,civic?3:2);
      B(.29,.268,z-cell*.475,1.19,.284,.561,stone,3);
      if(j===N-1){B(.49,.352,z+cell*.475,.95,3.62,.39,clay,civic?3:2);B(.29,.261,z+cell*.475,1.19,.287,.59,stone,3);}
      if(recess){
        B(rear,.39,z,.10,2.65,opening-.24,0x39413d,10);
        for(const k of [-1,1]){
          B(rear-.35,.37,z+k*opening*.41,.11,2.88,.19,0x6a6c58,4);
          B(rear+.031,.418,z+k*opening*.32,.076,2.53,.56,0x63574b,7);
        }
        if(j%2){
          const q=p(-.89,.324,z+opening*.23);
          box(q,.583,.314,.531,0x8a785e,7,theta+.29);
          box(add(q,[.17,.15,.482]),.429,.382,.692,0x827362,7,theta-.21);
        }
      }else if((j+variant)%3===0||(repair&&j%3===2)){
        B(rear-.61,.391,z,.168,2.942,opening-.12,shut,7);
        if(repair&&(j+variant)%2===0){
          const x=rear-.739;
          // Individual boards were screwed onto the old grille, leaving the top exposed.
          for(let k=0;k<3;k++){
            const y=.843+.418*k,span=opening*(.69+.079*(k%2)),P=p(x,y,z-span*.50),Q=p(x-.044,y+(k%2?.201:-.157),z+span*.50);
            const A=add(P,[-side*.018,.086,0]),C=add(Q,[-side*.011,.075,0]);
            quad(P,Q,C,A,k%2?0xa08364:0x887058,6,span,.14);
            B(x-.048,y+.027,z-span*.392,.033,.045,.051,0x514f46,4);
            B(x-.048,y+.023+(k%2?.176:-.134),z+span*.371,.033,.05,.048,0x534f44,4);
          }
          if(j===0)B(x-.261,3.094,z,.296,.09,.443,0xdab37b,8);
        }
      }else {
        const w0=opening*.592,w1=opening*.902,wz=z-opening*.131,door=z+opening*.333;
        B(rear-.03,.326,wz,.329,.581,w0+.06,stone,3);
        B(rear-.186,.94,wz,.108,2.295,w0,cool,10);
        B(rear-.218,.911,wz,.212,.133,w0+.154,clay,3);
        B(rear+.061,.371,door,.11,2.868,.82,cool,10);
        for(const k of [-1,1])B(rear-.25,.928,wz+k*w0*.501,.159,2.35,.12,iron,4);
        B(rear-.248,2.302,wz,.124,.091,w0,iron,4);
        B(rear-.208,.801,door-.456,.091,2.426,.107,iron,4);
        if((j+variant)%5===2)
          beam(p(rear-.271,1.013,z-opening*.48),p(rear-.288,2.21,z+opening*.336),.042,0x896c4f,6);
      }
      if(civic){
        const arc=(a,d=0)=>p(-.19,2.91+Math.sin(a)*(.801+d),z+Math.cos(a)*(.43*cell+d));
        for(let k=0;k<10;k++){
          const a=k*Math.PI/10,b=(k+1)*Math.PI/10;
          quad(arc(a),arc(b),arc(b,.189),arc(a,.189),stone,3,.495,.189);
          beam(arc(a),arc(b),.038,0x827461,3);
        }
        B(-.161,2.41,z-cell*.423,.442,.386,.272,0xb39562,8);
      }else if((j+variant)%4!==0){
        const u=-.19,v=-1.79, lo=z-cell*.451,hi=z+cell*.451;
        const rotted=(j+variant)%5===3;
        const c=(j%3===1)?0x67736a:0x896d58;
        quad(p(u,3.66,lo),p(u,3.66,hi),p(v,3.255,hi),p(v,rotted?2.896:3.264,lo),c,7,cell*.902,1.75);
        beam(p(v,rotted?2.896:3.264,lo),p(v,3.256,hi),.047,iron,4);
        if(!low)for(const k of [-1,1])beam(p(.25,3.02,z+k*.433*cell),p(v,3.26,z+k*.443*cell),.038,iron,4);
      }
    }
    yield;
    B(width*.52,h0,0,width*.936,.374,depth+.58,stone,3);
    const floors=plan?.floors??(height>15.8?3:2), pitch=civic?3.51:3.05;
    const rear=width*.57;
    // Infill, negative space and sill ledges are separate, so window shadows
    // survive even in low quality. Tall faces do not continue the glass-box style.
    B(rear,h0+.378,0,width*.848,floors*pitch,depth+.004,repair||difference===1?tint:clay,repair||difference===1?3:2);
    for(let f=0;f<floors;f++){
      const Y=h0+.382+f*pitch, bays=N+(civic?0:1), D=depth/bays;
      B(.24,Y,0,.629,.536,depth+.059,stone,civic?3:2);
      B(.229,Y+2.635,0,.674,.425,depth+.09,clay,2);
      for(let j=0;j<bays;j++){
        const z=(j+.5)*D-Z,A=D*(j%3===0?.64:.56), bad=(j+variant+f)%7===0;
        B(.278,Y+.523,z-D*.505,.718,2.19,D-A,clay,2);
        if(j===bays-1)B(.289,Y+.51,z+D*.517,.731,2.21,D-A,clay,2);
        B(bad?.428:.349,Y+.583,z,.107,1.981,A,bad?0x2d3837:cool,bad?0:10);
        if(bad&&!low){
          const K=.185,Z=z-A*.48;
          tri(p(K,Y+.672,Z),p(K,Y+1.403,Z),p(K,Y+.887,Z+A*.309),0x526560,10,.39,1.13);
          tri(p(K,Y+2.572,z+A*.47),p(K,Y+1.927,z+A*.47),p(K,Y+2.476,z+A*.22),0x57675f,10,.37,.74);
        }
        for(const d of [-1,1]){
          B(.081,Y+.582,z+d*A*.512,.427,1.998,.10,stone,3);
          if(!civic&&(j+f+variant)%3===0)B(-.071,Y+.614,z+d*A*.649,.146,1.884,.406,shut,7);
        }
        B(-.024,Y+.492,z,.563,.202,A+.38,stone,3);
        B(.069,Y+2.575,z,.464,.19,A+.35,stone,3);
        B(.22,Y+1.403,z,.149,.071,A,iron,4);
        if((j+2*f+variant)%4===0){
          B(-.669,Y+.278,z,1.58,.161,A+1.04,stone,3);
          beam(p(-1.44,Y+1.17,z-(A+.99)*.5),p(-1.44,Y+1.17,z+(A+.99)*.5),.031,iron,4);
          const bars=low?3:plan?.far?4:6;
          for(let k=0;k<bars;k++){
            const Z0=z+(k/(bars-1)-.5)*(A+.953);
            beam(p(-1.419,Y+.438,Z0),p(-1.422,Y+1.187,Z0),.021,iron,4);
          }
          if(j%2===0)shrub(p(-1.02,Y+.452,z),.93,r,mode.tree,low?3:6);
        }
      }
    }
    yield;
    const total=h0+.382+floors*pitch;
    B(width*.52,total,0,width+.54,.301,depth+.71,stone,3);
    if(difference===1||civic){
      B(width*.66,total+.302,0,width*.667,2.99,depth*.81,tint,1);
      B(width*.66,total+3.29,0,width*.728,.216,depth*.869,stone,3);
    }else{
      const Y=total+.301, ya=1.46+rng(0,1.421),c=choose([0x92725d,0x7b6e62,0x81786c]);
      for(const d of [-1,1]){
        const X=width*.50+d*(width*.53);
        quad(p(width*.50,Y+ya,-Z-.33),p(width*.50,Y+ya,Z+.33),p(X,Y,Z+.33),p(X,Y,-Z-.33),c,7,depth+.66,width*.56);
        tri(p(0,Y,d*Z),p(width,Y,d*Z),p(width*.50,Y+ya,d*Z),clay,2,width,ya);
      }
      B(width*.68,Y+ya*.58,Z*.57,.521,1.38,.606,clay,2);
    }
    if(!plan?.far){
      const R=random(hash(Math.round((start+s)*51)^seed));
      const End=(t,y,r)=>p(t,y,Z-r);
      // End-wall fire doors and six-pane lights recessed behind proud
      // jambs; keep the outer landings connected to the apartments.
      for(let f=0;f<floors;f++){
        const y=h0+.427+f*pitch;
        for(const t of [width*.329,width*.655]){
          const l=t-.99,h=t+.99;
          quad(End(l,y,-.045),End(h,y,-.045),End(h,y+2.36,-.045),End(l,y+2.36,-.045),cool,19,1,1,0,t+y);
          for(const x of [l,h])beam(End(x,y,-.12),End(x,y+2.47,-.12),.128,stone,3);
          beam(End(l-.18,y+2.47,-.12),End(h+.18,y+2.47,-.12),.14,stone,3);
        }
      }
      endStair(K,End,width*.52,width*.31,h0+.52,Math.min(3,floors),R,low);
      if(variant!==2)shopfront(K,End,width*.48,width*.72,3.74,hash(Math.floor(start+s)),low);
      ivy(K,End,width*.397,total,-.49,width*.83,R,low);
      if(!low&&variant!==1)ivy(K,(t,y,r)=>p(r,y,t),Z*.57,total,-.41,5.47,R,low);
    }
    const border=x-side*(width*.50+.7);
    if((variant===2||variant===3)&&!civic){
      const z=Z-.70,L=variant===2?3.72:5.49;
      const stems=low?1:plan?.far?1:3;
      for(let j=0;j<stems;j++){
        const c0=choose([0x6e7c4a,0x778153,0x838a52,0x647858]),d=z-1.23+.58*j;
        let tail=p(-.349,.34,d);
        for(let k=1;k<=4;k++){
          const q=p(-.369+(k-2)*.147,k*L*.235,d-.32*k+.44*Math.sin(k+j*.77));
          beam(tail,q,.019,0x746749,6);
          if(k<3||!low)shrub(q,.559+.101*(k%2),r,c0,low||plan?.far?2:4);
          tail=q;
        }
      }
    }
    shadeGrid((u,v)=>st(s+v*depth*.682,border+u*2.89,.170),.62,5,9);
  }

  function* tramTracks(a,b,side){
    const x=side*(W+4.51);
    let slice=0;
    for(let s=a;s<b-.0001;s+=3.2){
      const t=Math.min(s+3.2,b);
      quad(st(s,x-1.57,.154),st(t,x-1.57,.154),st(t,x+1.57,.153),st(s,x+1.57,.153),0x7a7060,9,t-s,3.14);
      for(const f of [-1,1]){
        const X=x+f*.713;
        beam(st(s,X,.214),st(t,X,.214),.039,0x736553,4);
      }
      for(let k=0;k<2;k++){
        const u=s+k*1.51+.13;
        if(u<b)box(st(u,x,.156),1.891,.051,.187,0x87705a,6,yaw(u));
      }
      if(++slice%11===0)yield;
    }
  }
  function tramPole(s,side){
    const x=side*(W+6.62), y=5.33, P=st(s,x,.151), Q=st(s,x,y);
    box(P,.426,.402,.512,0x857563,3,yaw(s));
    beam(add(P,[0,.381,0]),Q,.069,0x726758,4);
    const C=st(s,side*(W+4.49),y-.18);
    beam(Q,C,.064,0x77705f,4);
    beam(st(s,x,y-.91),st(s,side*(W+4.83),y-.18),.032,0x786a56,4);
    box(C,.158,.171,.148,0x9d8463,4,yaw(s));
  }
  function tramCar(s,side){
    const x=side*(W+4.51),o=st(s,x,.252),A=yaw(s),q=local(o,0,A);
    const P=(u,y,z)=>add(q(u,z),[0,y,0]),length=11.24,r=1.213;
    const paint=choose([0x6b8277,0x968366,0x6c7f78]),cream=0xc0a584;
    box(P(0,.207,0),2.322,.362,length-.49,0x64554a,4,A);
    box(P(0,.481,0),2.461,.812,length,paint,7,A);
    box(P(0,1.29,0),2.472,.127,length+.033,cream,7,A);
    box(P(0,2.49,0),2.388,.15,length,paint,4,A);
    box(P(0,2.635,0),2.202,.173,length-.18,0x817965,4,A);
    box(P(0,2.793,0),2.031,.136,length-.47,0x8c8170,7,A);
    for(const side of [-1,1]){
      const x=side*1.21;
      for(let j=-4;j<=4;j++){
        const z=j*1.182;
        box(P(x,1.441,z),.161,1.065,1.14,cream,4,A);
        box(P(x+side*.088,1.517,z),.067,.911,1.001,0x465955,10,A);
        if(j%3!==1)box(P(x+side*.135,1.507,z),.035,.922,.071,0x87806d,4,A);
        if(j===-3||j===3)box(P(x+side*.088,.651,z),.134,1.79,1.038,paint,7,A);
      }
      for(const w of [-1,1])box(P(x*.82,.112,w*3.63),.49,.446,1.517,0x4c4c46,4,A);
    }
    for(const d of [-1,1]){
      const z=d*length*.5;
      box(P(0,.53,z),2.19,.701,.167,paint,7,A);
      box(P(0,1.539,z),2.131,.871,.131,0x4d5d57,10,A);
      for(const x of [-1,0,1])box(P(x*.96,1.48,z+d*.09),.098,1.023,.093,cream,4,A);
      for(const x of [-1,1])box(P(x*.665,.781,z+d*.107),.262,.227,.09,0xa58459,8,A);
    }
    beam(P(0,2.91,-.831),P(-.13,3.42,.135),.042,0x6d6457,4);beam(P(-.13,3.42,.135),P(.169,3.719,-.87),.041,0x776a57,4);
    shadeGrid((u,v)=>st(s+v*8.17,x+u*1.89,.173),.62,5,10);
  }
  function tramStop(s,side,late=false){
    const x=side*(W+7.21),o=st(s,x,.161),A=yaw(s),f=local(o,0,A);
    const P=(u,y,z)=>add(f(side*u,z),[0,y,0]),depth=16.1,height=3.45;
    box(P(.281,.031,0),3.21,.527,depth,0x9e8b73,3,A);
    box(P(.134,.56,0),3.29,.097,depth+.19,0xa2947b,9,A);
    box(P(-1.401,.57,0),.343,.101,depth+.211,0xa08a68,3,A);
    for(let j=-2;j<=2;j++){
      const z=3.41*j;
      box(P(1.03,.649,z),.275,.214,.325,0x8f7e66,3,A);
      beam(P(1.032,.811,z),P(1.025,height,z),.058,0x767064,4);
      beam(P(1.03,height,z),P(-1.23,height-.426,z),.065,0x6f6758,4);
      beam(P(1.031,height-.72,z),P(-.95,height-.416,z),.033,0x776958,4);
      if(j%2===0)box(P(.127,height-.242,z),.208,.121,.35,0xe0b46e,8,A);
    }
    quad(P(1.194,height+.055,-7.44),P(1.194,height+.055,7.44),P(-1.441,height-.371,7.44),P(-1.441,height-.371,-7.44),late?0x746c5e:0x597472,7,14.88,2.61);
    beam(P(-1.444,height-.372,-7.46),P(-1.444,height-.372,7.46),.079,0x72675c,4);
    for(const z of [-5.8,.33,4.31]){
      box(P(.57,.951,z),.47,.132,2.29,0x8e7960,6,A);
      box(P(.778,1.251,z),.074,.439,2.31,0x826e55,7,A);
      for(const f of [-1,1])box(P(.531,.664,z+f*.91),.301,.287,.101,0x7e7564,4,A);
    }
    for(let k=0;k<4;k++)box(P(.645,.178,-7.61-k*.524),2.51,.163*(4-k),.681,0x9d8a73,3,A);
    const sideSign=late?'西站复绿街区':'东湾有轨街区';
    streetSign(s-17.8,sideSign,late?'WEST TRAM / 04':'EAST BAY TRAM / 03');
    tramCar(s+1.91,side);
  }
  function* greenNeighborhood(){
    const ordinal=Math.floor((start+N*.50)/9643), late=start+N*.50>97500;
    const railSide=late?1:-1, hop=late?96:106,skip=late?51:39;
    const list=[];
    for(let j=Math.ceil((start-skip)/hop);skip+j*hop<start+N-6;j++){
      const u=skip+j*hop-start;
      if(u>6)list.push(u);
    }
    const stations=[47325,63717,103723];
    const onPlatform=(u,r=12)=>stations.some(v=>Math.abs(v-(start+u))<r);
    for(const side of [-1,1]){
      let prev=0;
      for(const u of list){
        yield* edging(side,prev,u-5.61);yield* sideStreet(u,side);
        if(side!==railSide||Math.abs(u-177)>22)zcross(u,side);
        if(side===-1)stripeCross(u);
        prev=u+6.31;yield;
      }
      yield* edging(side,prev,N);
      // Beyond the front line the greens survive as actual gardens and back alleys.
      yield* pad(0,N,side*(W+9.84),side*26.31,0x787758,13);
      let count=0;
      for(let j=Math.ceil((start-(side<0?4.51:15.6))/25.8);;j++){
        const u=j*25.8+(side<0?4.51:15.6)-start;
        if(u>N+0.003)break;
        const local=j+31*ordinal+17*side, seed0=hash(local^0x51ca4d),style=seed0%4;
        if(u<1.8||u>N-1.9||list.some(z=>Math.abs(z-u)<14.42))continue;
        if(onPlatform(u,side===railSide?18:11)&&side===railSide)continue;
        const garden=(seed0%12===4)&&!onPlatform(u,45),w=rng(10.14,14.82),h=(late?12.1:11.32)+style*2.1;
        if(garden){
          park(u,side,true);
          box(st(u,side*(W+13.4),.102),.319,.72,15.21,0x918064,3,yaw(u));
          if(!low)marketStall(u+5.4,side);
        }else{
          yield* terraceBlock(u,side,rng(18.81,22.4),w,h,style,onPlatform(u,38)&&style%2===0);
          if(++count%3===1)lot(u+3.77,side*(W+rng(42.1,49.7)),rng(10.1,16.7),rng(15.53,21.83),rng(12.1,25.3),false);
        }
        yield;
      }
      for(let j=0,s=9+side*2;s<N-6;s+=23.81,j++){
        if(list.some(u=>Math.abs(s-u)<8.4))continue;
        streetlamp(s,side);
        const x=side*(W+(side===railSide?2.32:3.79)),q=st(s+4.41,x,.163);
        if(j%3!==1&&!onPlatform(s,side===railSide?13:8)){
          box(add(q,[0,-.039,0]),1.361,.078,1.87,0x84795f,3,yaw(s));
          tree(q,rng(side===railSide?4.32:5.14,side===railSide?5.58:7.5),r,choose([0x728255,0x78825a,0x859354,0x8b8959]),low||(!onPlatform(s,54)&&j%3!==0),side===railSide?.61:.79);
          shadeGrid((u,v)=>st(s+4.41+v*1.41,x+u*1.21,.174),.49,4,4);
        }
        if(j%4===1&&side!==railSide&&!onPlatform(s,14))vehicle(s+6.88,side*(W+2.3),0);
        if(!low&&j%4===2)shrub(st(s-2.35,x,.152),.71,r,mode.tree,7);
        yield;
      }
      yield* K.finish();
    }
    yield* tramTracks(0,N,railSide);
    let j0=Math.ceil(start/27.25)*27.25-start;
    for(let s=j0;s<N;s+=27.25)if(!list.some(u=>Math.abs(u-s)<6.4)){tramPole(s,railSide);yield;}
    for(const Z of stations){
      const u=Z-start;
      if(u>=0&&u<N){tramStop(u,railSide,Z>97500);yield;}
    }
  }

  function tyrePile(s,x){
    const p=st(s,x,.15),yaw0=yaw(s),D=low?9:13;
    const f=local(p,0,yaw0);
    for(let j=0;j<3;j++){
      const u=(j===2?.11:.02), z=(j===1?.06:-.03),Y=.179*j,d=.319-.021*j;
      const P=(a,r,h)=>add(f(u+r*Math.cos(a),z+r*Math.sin(a)),[0,Y+h,0]);
      for(let i=0;i<D;i++){
        const a=2*Math.PI*i/D,b=2*Math.PI*(i+1)/D;
        quad(P(a,d,0),P(b,d,0),P(b,d,.153),P(a,d,.153),0x47443f,7,.19,.16);
        quad(P(a,d,.153),P(b,d,.153),P(b,d*.63,.163),P(a,d*.63,.163),0x5a5045,6,.19,.101);
        quad(P(a,d*.63,.163),P(b,d*.63,.163),P(b,d*.61,.051),P(a,d*.61,.051),0x33332f,0,.17,.101);
      }
    }
    shadeGrid((u,v)=>st(s+v*.71,x+u*.69,.167),.59,4,4);
  }
  function workshopPlaque(s,side){
    if(typeof document==='undefined')return;
    const angle=yaw(s),p=st(s,side*(W+4.76),2.01);
    box(add(p,[0,-1.853,0]),.211,3.42,.263,0x7d7062,4,angle);
    box(add(p,[0,-.126,0]),2.518,.956,.166,0x817160,4,angle);
    box(add(p,[0,.811,.004]),2.578,.12,.32,0x746953,4,angle);
    box(add(p,[0,.756,.094]),1.27,.061,.102,0xe8c889,8,angle);
    const c=document.createElement('canvas');c.width=612;c.height=218;
    const g=c.getContext('2d');
    g.fillStyle='#634c37';g.fillRect(0,0,612,218);
    g.strokeStyle='#c1a875';g.lineWidth=6;g.strokeRect(13,13,586,193);
    g.fillStyle='#e5c78e';g.font='bold 86px PingFang SC,sans-serif';g.fillText('旧修造社',48,113);
    g.font='bold 38px sans-serif';g.fillText('WORKSHOP / 01',51,173);
    g.fillStyle='#39271c55';for(let i=0;i<719;i++){const h=hash(seed^i^0x3f827);g.fillRect(h%612,(h>>>9)%218,h%13+.5,h%5+.1);}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(2.415,.861),new T.MeshBasicMaterial({map:tex}));
    mesh.rotation.y=angle;mesh.position.set(p[0]+.10*Math.sin(angle),p[1]+.336,p[2]+.10*Math.cos(angle));group.add(mesh);
  }
  function repairWard(s,side){
    const x=side*(W+13.23),theta=yaw(s),o=st(s,x,-.14),p0=local(o,0,theta);
    const P=(u,y,z)=>add(p0(side*u,z),[0,y,0]);
    const b=(x,y,z,w,h,d,c,k=0)=>box(P(x,y,z),w,h,d,c,k,theta);
    // Recessed garages and overhang survived after their doors failed.
    b(.86,.12,.14,14.52,.239,24.31,0x827669,9);
    b(4.57,.359,.0,7.28,5.13,21.63,0xa19a87,3);
    b(.749,4.391,.0,5.641,1.37,22.19,0x9c8f79,3);
    b(.514,5.76,-.14,8.17,.351,22.24,0x98907c,3);
    b(.571,6.111,0,6.87,.849,22.11,0x817769,3);
    for(let j=-1;j<=1;j++){
      const z=j*7.08;
      b(-1.87,.349,z-3.423,1.39,4.171,.781,0xa29988,3);
      b(-1.91,.34,z-3.431,1.49,.329,.932,0x827663,3);
      if(j===1)b(-1.86,.37,z+3.49,1.42,4.141,.786,0x9a917f,3);
      b(-1.15,j===0?2.69:.366,z,.208,j===0?1.71:3.91,6.37,j===0?0x757670:0x6f726a,7);
      if(j===0){
        // The open middle door has a dark inner wall, a worktable and a remaining light.
        b(.688,.34,z,.128,2.79,6.33,0x444943,0);
        b(-.491,.338,z-1.87,1.418,.125,2.14,0x887364,4);
        for(const f of [-1,1])
          beam(P(-1.061,.364,z-1.87+f*.89),P(-1.062,1.309,z-1.87+f*.89),.058,0x746959,4);
        b(-.973,1.258,z-1.87,.862,.152,2.318,0x978268,6);
        for(let k=0;k<3;k++)b(-.951,1.427,z-1.52-k*.384,.292,.115,.217,0x8e806a,4);
        b(-1.152,3.029,z-1.67,.185,.083,.641,0xf1ca85,8);
        b(-.952,3.097,z-1.69,.357,.153,.677,0x826b57,4);
      }else{
        b(-1.647,.741,z+.21,.241,.713,1.47,0x82705b,7);
        for(const f of [-1,1])b(-1.171,.54,z+f*3.308,.195,3.782,.079,0x7e7569,4);
      }
    }
    // Concrete eyebrow canopy, broken soffit and rusted struts stop short of the road.
    const K=-6.31,H=5.71,z0=-10.19,z1=10.72;
    b(K-.061,4.974,.29,7.31,.396,21.41,0x898676,3);
    b(K-.121,5.351,.29,7.41,.158,21.47,0x806e5c,4);
    b(K+3.571,5.49,.33,.125,.439,21.37,0x986d50,4);
    for(const z of [-8.49,8.86]){
      const x=K-2.499;
      b(x,.142,z,.731,.429,.711,0x857662,3);
      beam(P(x,.571,z),P(x,5.121,z),.133,0x786d5e,4);
      beam(P(x,3.489,z),P(x+2.38,5.173,z),.077,0x837566,4);
    }
    for(let j=-2;j<=2;j++){
      const z=j*4.109;
      beam(P(K-3.611,4.957,z),P(K+3.518,4.973,z+.113),.081,0x857664,4);
      if(j%3===0)b(K-.879,4.833,z,.29,.11,.593,0xe1b77a,8);
    }
    // Three separate wheel carcasses, a parked stripped vehicle, and service bollards.
    for(const d of [-1,1]){
      tyrePile(s+d*5.26,side*(W+7.13));
      tyrePile(s+d*6.02,side*(W+7.72));
      b(-8.79,.191,d*6.95,.237,.793,.265,0x967354,4);
    }
    vehicle(s+10.16,side*(W+4.61),0);
    workshopPlaque(s-12.33,side);
    shadeGrid((u,v)=>st(s+v*13.7,side*(W+8.04)+u*4.44,.187),.416,6,9);
  }

  function* ruinedCorner(s,side,variant){
    const origin=st(s,side*(W+13.98),-.36), theta=yaw(s),X=local(origin,0,theta);
    const P=(u,y,z)=>add(X(side*u,z),[0,y,0]),B=(u,y,z,w,h,d,c,k=0)=>box(P(u,y,z),w,h,d,c,k,theta);
    const face=-6.91,back=6.14,Z=variant===0?14.6:12.71,slab=3.19,T=variant===0?5:4;
    const shell=variant===0?0x9f9584:0xa18e79, stone=0x9b8a75,iron=0x846247,shadow=0x534f46;
    // Longitudinal rear rooms and two retained end walls form a true volume.
    B(5.6,.33,0,4.46,T*slab+.59,Z*2,shell,1);
    B(.09,.31,-Z+.985,13.21,T*slab+.61,1.98,shell,3);
    const approach=Z-1.12;
    B(4.43,.29,approach,4.92,(T-1)*slab+.79,2.22,shell,3);
    B(-5.95,.29,approach,.969,slab*2.12,2.08,shell,3);
    for(let j=0;j<T-1;j++){
      const y=.89+j*slab, toe=-4.94-(j%2)*.61,right=2.89;
      B(.534,y,approach,7.91,1.02,2.21,stone,3);
      B(right+.841,y+1.023,approach,1.71,2.141,2.13,shell,3);
      if(j%3!==1){
        const c=choose([0x928878,0x95826b,0xa3937e]);
        quad(P(toe,y,approach+1.113),P(toe+2.78,y,approach+1.12),P(toe+1.88,y+1.93,approach+1.09),P(toe+.15,y+2.469,approach+1.092),c,3,2.96,2.59);
        tri(P(toe+1.88,y+1.93,approach+1.09),P(toe+3.14,y+.96,approach+1.11),P(toe+2.78,y,approach+1.12),c,3,2.17,1.94);
      }
      for(let k=0;k<3;k++){
        const x=toe+1.08+k*.829;
        if((j+k)%3!==1)beam(P(x,y+.96,approach+1.19),P(x+.155,y+1.691,approach+1.31),.024,iron,4);
      }
    }
    B(2.88,.32,0,8.11,.542,Z*2+.49,0x90816e,3);
    for(let floor=0;floor<=T;floor++){
      const y=.87+floor*slab,n=low?6:9,D=Z*2/n;
      const tip=(j,off=0)=>{
        const z=(j/n-.5)*Z*2;
        return P(face+.69+(j%3)*.399+rng(-.31,1.51)*(.56+.44*Math.sin(floor*.84+j*.47)**2),y+off,z);
      };
      const first=[];
      for(let j=0;j<=n;j++)first.push(tip(j,.059));
      for(let j=0;j<n;j++){
        const A=first[j],Q=first[j+1],z=(j/n-.5)*Z*2;
        const open=floor===2&&j>=2&&j<5||floor===4&&j%3===1;
        const far=open?.31:back;
        const C=P(far,y,z+D),D0=P(far,y,z);
        if(open){
          const E=add(A,[side*rng(.72,2.49),-.14,-.13]);
          tri(E,C,D0,stone,3,4.59,5.);
          if(j%2)beam(A,add(A,[side*rng(.31,.53),-.653,.899]),.034,iron,4);
        }else quad(A,Q,C,D0,stone,3,D,12.15);
        const drop=(R,k)=>add(R,[side*k,-.243,.03]);
        if(!open){
          const E=drop(A,.232), F=drop(Q,-.158);
          quad(A,Q,F,E,0x8f8170,3,D,.31);
          if(j%3!==0){
            const L=add(A,[side*rng(-.28,.69),-.421-rng(.04,.602),rng(.14,.71)]);
            tri(A,Q,L,0xaf9d81,3,D,.92);
            if(j%3===2){
              beam(add(L,[side*.604,.012,-.32]),add(L,[-side*.436,-.748,.422]),.032,iron,4);
              beam(add(Q,[side*.304,-.13,0]),add(Q,[-side*.74,-.599,.19]),.027,iron,4);
            }
          }
        }
      }
      if(floor===T)break;
      for(let j=-2;j<=2;j++){
        const z=j*Z*.364;
        if((floor+2*j+variant)%7!==2){
          const x=face+1.08+j*.037;
          B(x,y,z,.658,slab+.176,.592,stone,3);
          B(x,y+slab-.44,z,1.061,.44,.801,0x948779,3);
          if(floor===1&&j%2===0){
            const A=P(x+.166,y+.32,z-.21),Q=P(x-.177,y+2.737,z+.88);
            beam(A,Q,.056,0x8b6952,4);
          }
        }else{
          const x=face+.78;
          B(x,y,z,.571,1.29,.66,stone,3);
          for(let k=0;k<3;k++)beam(P(x+(k-1)*.221,y+1.24,z+.15),P(x+(k-1)*.28-.36,y+1.82+.05*k,z+.211),.021,iron,4);
        }
        if(floor===0&&j===-1){
          B(face+.96,y-.131,z,1.151,2.82,.715,shadow,10);
          B(face+.83,y-.143,z,1.372,.184,1.067,0x816e5e,3);
        }
      }
      if(floor===1||floor===3){
        B(3.14,y+.12,Z*.22,5.46,slab-.27,.246,0x6b6960,3);
        B(3.14,y+.12,-Z*.25,5.46,slab-.27,.246,0x625b4f,3);
        for(const z of [-Z*.189,Z*.109])B(2.83,y+.219,z,.28,2.6,1.002,0x69685c,7);
      }
      if(!low&&floor%2!==1){
        let z=rng(-Z*.65,Z*.70),q=face+rng(.91,2.31);
        shrub(P(q,y+.15,z),rng(.8,1.54),r,choose([0x788150,0x828857,0x6e7952]),6);
      }
      yield;
    }
    // Partial outside wall and bent escape cage, never over the lane.
    for(let j=0;j<5;j++){
      const z=-Z+2.04+j*1.01,h=4.84+j*.708;
      B(face-.061,.152,z,.469,h,.841,shell,3);
      tri(P(face-.299,h,z-.419),P(face-.309,h+.58,z-.051),P(face-.299,h,z+.418),stone,3,.839,.66);
    }
    if(variant===0){
      const z=Z*.218;
      for(let j=0;j<3;j++){
        const Y=1.21+j*4.12;
        B(face-.59,Y,z,1.67,.143,2.138,0x75634e,4);
        for(const a of [-1,1]){
          const X=face-1.34+a*.023, S0=z+a*1.08;
          beam(P(X,Y+.09,S0),P(X-.149*j,Y+.963,S0+.12),.032,iron,4);
        }
        beam(P(face-1.34-.15*j,Y+.96,z-1.07),P(face-1.34-.15*j,Y+.961,z+1.122),.035,iron,4);
        for(let k=0;k<10;k++){
          const a=k/9;
          B(face-.516-1.11*a,Y+1.82*a,z+1.023+a*.421,.583,.062,.162,0x7c674f,4);
        }
      }
    }
    const safe=side*(W+4.8),amount=low?17:28;
    for(let j=0;j<amount;j++){
      const x=safe+side*rng(.29,4.41),z=s+rng(-Z-2.7,Z+.62),p=st(z,x,.142);
      const h=rng(.13,.5),w=rng(.12,.78),a=rng(.22,.91);
      const A=add(p,[-w,-.009,-.79*a]),C=add(p,[w*.75,.016,-a]),D=add(p,[w*.93,.039,a*.53]),E=add(p,[-.51*w,.018,a]),Q=add(p,[-.14*w,h,.12*a]);
      const col=choose([0x9a8b74,0x9a8369,0x8d7b65,0x9f907a]);
      tri(A,C,Q,col,3,w*2,h);tri(C,D,Q,col,3,w*2,h);tri(D,E,Q,col,3,w*2,h);tri(E,A,Q,col,3,w*2,h);
      if(j%7===0)beam(Q,add(Q,[side*.13,.4,.16]),.021,iron,4);
    }
    const x=side*(W+3.71);
    for(const v of [-1,1]){
      const z=s+v*Z*.78;
      box(st(z,x,.147),.499,.271,.38,0x80735f,3,yaw(z));
      beam(st(z,x,.376),st(z,x,.991),.047,0x8b7152,4);
    }
    beam(st(s-Z*.78,x,.958),st(s,x,.728),.025,0x9d8159,4);
    beam(st(s,x,.728),st(s+Z*.78,x,.958),.025,0x9d8159,4);
    shadeGrid((u,v)=>st(s+v*(Z+1.93),safe+side*2.36+u*3.82,.177),.59,6,9);
    yield;
  }
  function* repairNeighborhood(){
    // Roadside service district: a measured approach, work bay reveal,
    // then an increasingly quiet sequence of boarded homes and service lanes.
    const focus=15717, period=91.8,offset=12.3,assy=[];
    for(let j=Math.ceil((start-offset)/period);j*period+offset<start+N-6;j++){
      const u=j*period+offset-start;
      if(u>5.8&&Math.abs(u+start-focus)>19)assy.push(u);
    }
    for(const side of [-1,1]){
      let last=0;
      for(const s of assy){yield* edging(side,last,s-5.1);yield* sideStreet(s,side);zcross(s,side);if(side===-1)stripeCross(s);last=s+6.1;yield;}
      yield* edging(side,last,N);
      yield* pad(0,N,side*(W+10.3),side*23.5,0x817865,9);
      for(let j=Math.ceil((start-side*8)/28.91);;j++){
        const u=j*28.91+side*8-start;
        if(u>N-.7)break;
        if(u<2.1||assy.some(x=>Math.abs(x-u)<13.9))continue;
        const s0=start+u,d=Math.abs(s0-focus),variant=hash(j^seed)%4;
        if(side===1&&d<25)continue;
        yield* terraceBlock(u,side,rng(19.11,25.6),rng(11.6,17.92),rng(11.2,18.7),variant,false,true);
        if(j%3===0)lot(u+6.3,side*rng(45.55,61.04),rng(17.79,25.17),rng(16.28,22.73),rng(24.33,41.87),false);
        if(j%7===3)tyrePile(u-3.83,side*(W+3.26));
        yield;
      }
      for(let j=0,u=13.3+side*3.1;u<N-7;u+=23.56,j++){
        if(assy.some(x=>Math.abs(x-u)<11))continue;
        const d=Math.abs(start+u-focus);
        streetlamp(u,side);
        if(j%3!==1&&d>19){
          const x=side*(W+3.81),p=st(u+4.36,x,.152);
          tree(p,rng(4.41,7.01),r,mode.tree,low||j%2===0,.72);
          shadeGrid((a,v)=>st(u+4.36+v*1.48,x+a*1.17,.17),.43,4,4);
        }
        if(j%5===1&&d>17)vehicle(u+5.32,side*(W+2.86),0);
        if(j%3===2)shadeGrid((b,v)=>{
          const d0=u+v*3.83, x=side*(streetWidth(d0)-.84+.49*b-.31*v);
          return rt(d0,x,surf(d0,x)+.021);
        },.223,5,7);
        yield;
      }
      if(side===1&&focus>=start&&focus<start+N){repairWard(focus-start,side);yield;}
      yield* K.finish();
    }
    if(focus-32>=start&&focus-32<start+N)streetSign(focus-start-32,'东湾旧修造路','REPAIR ROW / EAST BAY');
  }
  function* brickExchange(s,side,variant,depth=23.5,width=12.7){
    // The two sides of this older quarter do not share one facade type: street
    // arcade with sills and roller doors, or an inward-facing courtyard demo block.
    const dx=side*(W+4.07),P=st(s,dx,-.198),T0=yaw(s),fp=local(P,0,T0);
    const Z=depth*.5,p=(x,y,z)=>add(fp(side*x,z),[0,y,0]);
    const B=(x,y,z,w,h,d,c,k=0,tint=0)=>box(p(x,y,z),w,h,d,c,k,T0,tint,s*.79+z);
    const aged=[0xa17660,0xac846b,0x938273,0x916853][variant%4],
      cap=[0xbeaa8b,0xb0a18a,0xab9c81,0xb19a78][variant%4],
      stain=[0x756e5d,0x766b60,0x687675,0x816b50][variant%4],
      grate=variant===2?0x67736c:0x726655, bays=variant===2?3:Math.max(4,Math.floor(depth/4.23)), D=depth/bays;
    const spring=variant===2?2.14:2.42, arcade=variant===2?1.49:2.87, cornice=variant===2?3.59:4.38;
    B((width+arcade)*.5,-.24,0,width-arcade,4.75,depth,aged,16);
    B(arcade*.55,.055,0,arcade+1.51,.236,depth+.36,0x8f7f69,9);
    B(arcade*.46,cornice-.152,0,arcade+1.68,.361,depth+.50,cap,3);
    B(arcade*.19,cornice+.199,0,arcade*.59,.091,depth+.35,stain,4);
    for(let b=0;b<bays;b++){
      const z=(b+.5)*D-Z,half=D*.391,H=variant===2?.532:.87;
      const remains=(b+variant)%6!==4;
      for(const f of b===bays-1?[-1,1]:[-1]){
        const v=z+f*D*.499;
        B(.061,.26,v,1.02,spring-.26,Math.max(.32,D*.132),aged,16);
        B(.043,.212,v,1.203,.286,.609,cap,3);
        B(.013,spring-.092,v,1.127,.158,.559,cap,3);
      }
      const A=(a,h)=>p(-.393,spring+Math.sin(a)*(H+h),z+Math.cos(a)*(half+h*.78));
      for(let k=0;k<(low?6:10);k++){
        const n=low?6:10,a0=k*Math.PI/n,a1=(k+.965)*Math.PI/n;
        const outer=.29+(k%2===0?.014:.006), col=k===Math.floor(n/2)?cap:(b%2?0xad9279:0xb09a80);
        quad(A(a0,0),A(a1,0),A(a1,outer),A(a0,outer),col,3,.49,.27);
        quad(A(a0,outer),A(a1,outer),p(-.393,cornice-.103,z+Math.cos(a1)*(half+outer*.78)),p(-.393,cornice-.103,z+Math.cos(a0)*(half+outer*.78)),aged,16,.49,1.1);
        const R=x=>{let q=A(x,0);return add(q,[side*1.168,0,0]);};
        quad(A(a0,0),R(a0),R(a1),A(a1,0),stain,2,1.17,.54);
      }
      if((b+variant)%3===0){
        const back=arcade-.22;
        B(back,.308,z,.211,2.834,D*.674,grate,7);
        B(back-.177,2.594,z,.291,.315,D*.728,0x5c5c53,4);
        if(remains)for(let j=0;j<3;j++)B(back-.227,.762+j*.444,z+(j-1)*.102,.077,.182,D*.623,0x8a735a,6);
      }else {
        const back=arcade-.74, amber=(b+variant)%5===2;
        B(back,.312,z,.141,2.942,D*.705,0x414d4b,10);
        B(back-.13,.321,z-D*.181,.195,2.916,D*.32,grate,7);
        B(back-.18,.972,z+D*.121,.359,.114,D*.384,cap,3);
        B(back-.15,2.572,z+D*.121,.164,.149,D*.415,stain,4);
        if(amber)B(back-.17,2.494,z+D*.12,.091,.077,D*.273,0xe4b275,8);
        if(!remains){
          beam(p(back-.162,.631,z-D*.35),p(back-.181,1.946,z+D*.298),.067,0x9d7859,6);
          beam(p(back-.148,.91,z+D*.31),p(back-.213,1.713,z-D*.337),.071,0x8a7157,6);
        }
      }
      if(!low&&(b%2===variant%2)){
        B(1.33,.29,z-D*.384,.416,.474,.662,0x887254,6);
        B(1.29,.776,z-D*.37,.459,.082,.612,0x7b6c57,4);
      }
    }
    yield;
    const floors=variant===2?1:2+Number(variant===1),pitch=variant===1?2.81:3.01,lower=cornice+.39;
    const setback=variant===2?.2:.63;
    B((width+setback)*.5+1.09,lower,0,width-setback-2.18,floors*pitch,depth*.978,aged,16);
    for(let f=0;f<floors;f++){
      const Y=lower+f*pitch;
      B(.65+setback,Y,0,1.37,.538,depth,cap,3);
      B(.69+setback,Y+2.374,0,1.47,pitch-2.369,depth,aged,16);
      for(let b=0;b<=bays;b++){
        const z=b*D-Z,G=D*((variant+f)%2?.56:.63);
        B(.72+setback,Y+.537,z,1.50,1.86,D-G,aged,16);
        if(b===bays)continue;
        const k=(b+2*f+variant)%6;
        const x=.62+setback,v=z+D*.5;
        B(x+.61,Y+.58,v,.101,1.753,G+.013,k===4?0x35413f:0x596765,k===4?0:10);
        B(x+.02,Y+.49,v,.553,.24,G+.33,cap,3);
        B(x+.186,Y+2.214,v,.39,.168,G+.122,stain,3);
        if(k!==4){
          B(x+.31,Y+.704,v,.211,1.46,.078,grate,4);
          B(x+.28,Y+1.578,v,.263,.065,G,grate,4);
        }else if(!low){
          tri(p(x+.51,Y+.65,v-G*.42),p(x+.19,Y+.85,v-G*.02),p(x+.46,Y+1.222,v-G*.446),0x5d6e65,10,.44,.72);
          tri(p(x+.52,Y+2.24,v+G*.44),p(x+.34,Y+1.824,v+G*.46),p(x+.49,Y+1.827,v+G*.28),0x566963,10,.34,.44);
        }
        if(variant===1&&k===1){
          B(.019,Y+.24,v,1.66,.183,G+1.11,cap,3);
          beam(p(-.78,Y+1.14,v-G*.61),p(-.78,Y+1.14,v+G*.61),.033,stain,4);
          for(const f of [-1,-.33,.33,1])beam(p(-.76,Y+.413,v+f*G*.59),p(-.76,Y+1.15,v+f*G*.59),.028,stain,4);
          if(!low)shrub(p(-.19,Y+.492,v+G*.42),.752,r,mode.tree,5);
        }
      }
    }
    yield;
    const Y=lower+floors*pitch;
    B(width*.50,Y,0,width+.164,.302,depth+.315,cap,3);
    // Put an actual return shaft and two bricked-up rooms on each exposed
    // end cap. Copper rain pipe continues from roof to its broken downspout.
    for(const end of [-1,1]){
      const z=end*(Z+.033), a=width*.53;
      B(a,.131,z,width*.88,.525,.246,stain,3);
      for(let j=0;j<2;j++){
        const X=width*(.35+.37*j), opening=variant===2?1.17:1.33;
        if(j===1&&end===1){
          B(X,.511,z,width*.185,2.40,.091,grate,7);
          B(X,2.87,z+end*.03,width*.208,.192,.27,cap,3);
        }else {
          B(X,1.48,z,width*.132,opening,.097,0x505d55,10);
          B(X,1.38,z+end*.12,width*.167,.145,.389,cap,3);
          B(X,1.51+opening,z+end*.136,width*.168,.177,.348,cap,3);
          for(const t of [-1,1])B(X+t*width*.073,1.52,z+end*.094,.146,opening,.153,stain,4);
        }
        for(let d=0;d<floors;d++){
          const ny=lower+pitch*d+.70, broken=(d+j+variant)%5===0;
          B(X,ny,z,width*.106,1.568,.114,broken?0x3b4543:0x556766,broken?0:10);
          B(X,ny-.111,z+end*.137,width*.149,.164,.433,cap,3);
          if(!broken)B(X,ny+.92,z+end*.103,width*.103,.071,.119,stain,4);
        }
      }
      const X=width*(end>0?.89:.18);
      beam(p(X,Y+.018,z+end*.173),p(X,Y-.423,z+end*.248),.075,0x75694e,4);
      beam(p(X,Y-.423,z+end*.248),p(X,.81,z+end*.194),.057,0x6b6150,4);
      beam(p(X,.82,z+end*.195),p(X,.549,z+end*.686),.071,0x777050,4);
      if(!low)for(let d=0;d<4;d++)B(X,1.24+d*(Y-1.5)/4,z+end*.137,.181,.063,.293,stain,4);
    }
    if(variant===1){
      B(width*.72,Y+.30,-Z*.24,width*.53,2.312,depth*.42,0x797870,2);
      B(width*.72,Y+2.61,-Z*.24,width*.58,.271,depth*.46,0x878070,4);
    }else{
      const H=variant===2?2.83:1.96,ridge=width*.54,roof=variant===2?0x5c696b:0x856a58;
      for(const f of [-1,1]){
        const e=ridge+f*width*.531;
        quad(p(ridge,Y+H,-Z-.37),p(ridge,Y+H,Z+.37),p(e,Y+.24,Z+.40),p(e,Y+.24,-Z-.40),roof,7,depth+.76,width*.565);
        tri(p(.056,Y+.252,f*Z),p(width,Y+.252,f*Z),p(ridge,Y+H,f*Z),aged,16,width,H);
        beam(p(e,Y+.23,-Z-.45),p(e,Y+.23,Z+.45),.077,stain,4);
      }
      B(ridge*.91,Y+H*.71,Z*.45,.733,1.98,.884,aged,16);
      for(const f of [-1,1])B(ridge*.91,Y+H*.71+1.98+f*.080,Z*.45,.962,.092,1.074,cap,3);
    }
    shadeGrid((u,v)=>st(s+v*(Z+.65),dx+side*(.26+u*3.88),.174),.59,6,7);
  }

  function* courtyardGarden(s,side,kind=0){
    // Shallow sloping stone wing, broken ring tank and retaining wall are
    // structures, not painted scenery. Leave access through two opened bays.
    const x=side*(W+7.96),a=kind===1?13.83:10.94,b=kind===1?13.34:10.16;
    const soil=kind===1?0x817758:0x715f48,stone=kind===1?0xb19778:0xa4957b;
    const P=(t,f,h)=>st(s+Math.cos(t)*a*f,x+side*Math.sin(t)*b*f+side*b*.56,h);
    const c=st(s,x+side*b*.56,.158),count=low?12:19;
    for(let j=0;j<count;j++){
      const t=j*Math.PI*2/count,v=(j+1)*Math.PI*2/count;
      tri(c,P(v,1,.159),P(t,1,.159),0x877c6a,9,a*.98,b);
      quad(P(t,.669,.178),P(v,.669,.178),P(v,.934,.178),P(t,.934,.178),soil,13,3.29,3.67);
      if(Math.sin(t)>.48||kind===1&&Math.cos(t)<-.64){
        const H=.42+.319*Math.cos(t*.43);
        quad(P(t,.977,.16),P(v,.977,.16),P(v,.977,.16+H),P(t,.977,.16+H),stone,3,3.4,H);
        quad(P(t,.935,.14+H),P(v,.935,.14+H),P(v,1.002,.14+H),P(t,1.002,.14+H),0x9d8d76,3,3.4,.48);
      }
    }
    yield;
    // Empty, cracked ceremonial trough with its coping and darker internal drain.
    const X=x+side*b*.73;
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6,v=(j+.95)*Math.PI/6;
      const q=(a,R,h)=>st(s+3.19*R*Math.cos(a),X+R*2.43*Math.sin(a),h);
      quad(q(t,.95,.165),q(v,.95,.165),q(v,.95,.67),q(t,.95,.666),0xa3967c,3,1.6,.49);
      quad(q(t,.82,.643),q(v,.82,.643),q(v,1,.673),q(t,1,.677),0xada288,3,1.6,.345);
      tri(st(s,X,.17),q(v,.86,.174),q(t,.86,.174),0x645d4b,9,2.9,2.7);
    }
    box(st(s+2.6,X-side*1.77,.188),.44,.061,.54,0x625a4d,4,yaw(s));
    const bench=(q,y)=>{
      const A=yaw(q),Q=st(q,y,.153),F=local(Q,0,A);
      const V=(u,h,v)=>add(F(u*side,v),[0,h,0]);
      for(const d of [-1,1]){
        const q=d*.88;
        box(V(0,.037,q),.803,.391,.179,0x8f806a,3,A);
        box(V(.357,.405,q),.09,.497,.115,0x746854,4,A);
      }
      for(let j=0;j<4;j++){
        const p=-.326+j*.19;
        box(V(p,.423,0),.117,.066,2.41,0x907556,6,A);
        if(j!==2||kind===1)box(V(.393,.615+j*.106,0),.095,.056,2.28,0x907959,6,A);
      }
      shade(st(q,y,.160),.51,1.28,.35,A);
    };
    bench(s-5.83,X-side*3.8);bench(s+6.38,X+side*3.96);

    const things=kind===1?[-.401,1.04,1.83,3.14]:[-.84,.73,2.19];
    for(const t of things){
      const J=P(t,.763,.187),j=s+Math.cos(t)*a*.763,R=x+side*Math.sin(t)*b*.763+side*b*.56;
      tree(J,between(5.9,9.55),r,[0x7f8056,0x798653,0x927f51][(Math.floor(t+4))%3],low,.80);
      shadeGrid((u,v)=>st(j+v*3.83-1.32,R+u*2.51-.42,.189),.43,4,6);
      for(let k=0;k<(low?3:6);k++)shrub(st(j+between(-1.9,1.9),R+between(-1.3,1.3),.159),between(.32,.84),r,0x887d56,low?4:6);
    }
    // Behind the public apron, a former pump garden sits between road and
    // tower. Low translucent fences keep the service lane readable.
    const u=side*(b+W+13.79), lip=side*(b+W+17.45);
    yield* pad(s-a*.85,a*1.72,u,side*8.91,0x787653,13);
    for(const f of [-1,1]){
      const S=s+f*a*.72,A=yaw(S);
      box(st(S,lip,-.128),.75,1.26,.76,0x9c8870,3,A);
      box(st(S,lip,1.113),.93,.147,.91,0xb5a18e,3,A);
      for(let i=0;i<5;i++){
        const D=S-f*(i*.836+.283);
        beam(st(D,lip,.231),st(D,lip,1.17),.031,0x716c57,4);
        if(i>=1)beam(st(D,lip,1.17),st(D+f*.836,lip,1.18),.045,0x716c57,4);
      }
      const footing=st(S-f*2.39,u+side*1.41,.14);
      tree(footing,kind===1?7.73:6.24,r,0x798350,low,.91);
      shadeGrid((x,y)=>st(S-f*2.39+y*5.4-2.19,u+side*1.41+x*2.53,.145),.39,5,6);
      for(let i=0;i<(low?2:5);i++){
        const xx=u+i*.84*side, ss=S-f*(.54+.8*i);
        shrub(st(ss,xx,.176),between(.61,1.17),r,i%2?0x778657:0x927f5a,low?5:8);
      }
    }
    const theta=yaw(s);
    for(const f of [-1,1]){
      const D=s+f*a*.51, x0=x-side*2.79,p=st(D,x0,.14);
      box(p,.39,.772,.43,0x947b60,3,theta);
      box(add(p,[0,.775,0]),.565,.132,.61,0xa2967a,3,theta);
      box(add(p,[0,.516,0]),.437,.176,.466,0xc6a375,8,theta);
    }
  }

  function* exchangeSkyline(s,side,form=0){
    const x=side*(form===0?38.7:form===1?53.3:56.2),base=st(s,x,-.82),theta=yaw(s),F=local(base,0,theta);
    const P=(a,y,z)=>add(F(side*a,z),[0,y,0]);
    const B=(u,y,z,w,h,d,c,k=0,style=2)=>box(P(u,y,z),w,h,d,c,k,theta,style,40.71+((s+start)%134));
    if(form===0){
      // City water pressure tower: a tapered eight sided shaft, open shade
      // crown, enclosed dark tank and braced catwalk, all seen behind brick.
      const pts=(i,R,Y)=>P(Math.cos(i*Math.PI/4)*R,Y,Math.sin(i*Math.PI/4)*R);
      const color=0x9d8771, shadow=0x826b57, H=27.1;
      for(let i=0;i<8;i++){
        quad(pts(i,3.01,0),pts(i+1,3.01,0),pts(i+1,2.14,17.81),pts(i,2.14,17.81),i%2?color:0xa38e79,2,2.3,17.81);
        quad(pts(i,2.14,17.81),pts(i+1,2.14,17.81),pts(i+1,4.51,21.28),pts(i,4.51,21.28),shadow,3,3.2,4.1);
        quad(pts(i,4.57,21.42),pts(i+1,4.57,21.42),pts(i+1,4.57,H-1.47),pts(i,4.57,H-1.47),i%2?0x626a67:0x686c65,7,3.7,4.21);
        quad(pts(i,4.63,H-1.44),pts(i+1,4.63,H-1.44),pts(i+1,2.81,H),pts(i,2.81,H),0x69675d,4,3.2,1.52);
        tri(pts(i,2.81,H),pts(i+1,2.81,H),P(0,H+.81,0),0x69695d,4,2.2,2.9);
        beam(pts(i,4.57,21.40),pts(i+1,4.57,21.40),.101,0x776b58,4);
        beam(pts(i,4.55,H-1.49),pts(i+1,4.55,H-1.49),.079,0x6a6556,4);
        for(const L of [0,1]){
          const Y=20.79+L*.936;
          beam(pts(i,4.96,Y),pts(i+1,4.96,Y),.052,0x736856,4);
        }
        beam(pts(i,4.96,20.75),pts(i,4.96,21.76),.054,0x736856,4);
        if(i%2===1){
          const b=17.34,m=pts(i+.5,2.26,b),H=3.48;
          box(add(m,[0,-H,.018]),.384,H,.347,0x615b4e,4,theta);
          for(let j=0;j<4;j++)beam(add(m,[-.206,-.64*j,0]),add(m,[.206,-.64*j,0]),.035,0x827866,4);
        }

      }
      for(const f of [-1,1])beam(P(-2.94,.85,f*.41),P(-2.22,21.17,f*.41),.042,0x6e6657,4);
      if(!low)for(let j=0;j<27;j++)beam(P(-2.88+j*.028,.91+j*.741,-.462),P(-2.88+j*.028,.91+j*.741,.46),.034,0x776d60,4);
    }else{
      // Setback corner of the old municipal records stack; cool glazing
      // between warm stone ribs, two offset service cores and no flat roof plane.
      const H=form===1?30.15:40.83, d=form===1?23.61:16.84, w=form===1?17.52:20.36;
      const chalk=form===1?0x938d83:0x929395,metal=0x69726f;
      B(.32,0,0,w+.71,4.14,d+.81,0x938677,2);
      for(let k=0;k<3;k++){
        const D=d-k*2.14,W0=w-k*2.51,A=k*1.01,Y=4.11+k*(H/3-.93),h=H/3+.11,z=k*(form===1?1.34:-1.09);
        B(A,Y,z,W0,h,D,form===1?0x687b7d:0x797f7b,1,form===1?2:0);
        B(A,Y+h,z,W0+.48,.319,D+.49,chalk,3);
        for(let j=0;j<Math.ceil(D/2.82);j++){
          const Z=z-D*.49+j*2.82;
          B(A-W0*.508,Y,Z,.31,h,.164,chalk,3);
          if((j+k)%3===0&&!low)B(A-W0*.552,Y+h*.10,Z,.24,h*.81,.098,metal,4);
        }
      }
      B(w*.31,H-4.01,-d*.329,w*.443,7.11,d*.30,chalk,2);
      B(w*.31,H+3.00,-d*.329,w*.472,.416,d*.329,metal,4);
      beam(P(w*.42,H+3.41,-d*.329),P(w*.48,H+6.94,-d*.329),.071,metal,4);
      for(const j of [-1,1])B(w*.32,H-4.52,j*d*.34,w*.30,2.34,d*.216,0x696d63,7);
    }
    yield;
  }

  function* marketServiceEdge(){
    // Alley chainage surveyed against the left market apron; utilities are
    // attached to a contiguous floor plan, not detached scenery ornaments.
    const side=-1, alley=31466.72, lead=31441.10, end=31497.22;
    const l=lead-start,t=end-start,z0=alley-start;
    const b=Math.max(0,l),e=Math.min(N,t);
    if(e<=b)return;
    const top=.165;
    const cross=(u,x,h=0)=>st(u,side*(W+x),h);
    const offset=x=>.082*x+.0031*x*x;
    const width=x=>5.28-.021*Math.min(44,x);
    const lane=(x,f,h=top)=>cross(z0+offset(x)+f*width(x)*.5,x,.054+(h-.054)*smooth(.18,1.77,x));
    if(z0>=0&&z0<N){
      const mouth=Math.max(.274,(widthAt(z0)??W)-W+.10);
      for(let x=mouth;x<49.8;x+=2.72){
        const X=Math.min(49.8,x+2.72);
        quad(lane(x,-1),lane(X,-1),lane(X,1),lane(x,1),0x656a62,0,X-x,width(x),0,6.8);
        for(const f of [-1,1]){
          const C=(x,h)=>cross(z0+offset(x)+f*(width(x)*.5+.09),x,h);
          quad(C(x,top),C(X,top),C(X,top+.169),C(x,top+.165),0x998a72,3,X-x,.167,0,32.+x);
          const E=(x,h)=>cross(z0+offset(x)+f*(width(x)*.5+.242),x,h);
          quad(C(x,top+.165),C(X,top+.169),E(X,top+.171),E(x,top+.168),0xa19278,9,X-x,.245,0,32.+x);
        }
        if(x<25&&Math.floor(x)%5===2)
          quad(lane(x,-.093,.183),lane(X,-.093,.183),lane(X,.09,.183),lane(x,.09,.183),0x8f8a78,9,X-x,.122);
        yield;
      }
    }
    // The apron presents a near, middle and far edge from the riding eye.
    // Low paired stone courses at the inside turn lead onto the planted
    // service floor instead of filling the foreground with furniture.
    const A0=Math.max(start,31456.48),A1=Math.min(start+N,31464.03);
    const section=(G,v,Y)=>cross(G-start,5.83+.172*(G-31456.48)+v,Y);
    for(let G=A0;G<A1-.001;G+=2.48){
      const H=Math.min(G+2.48,A1);
      if(H-G<.064)continue;
      const cap=0xc0a681,col=G<31459?0xa48b6d:0x99836f;
      const top=.584+.032*Math.sin(G*.394);
      quad(section(G,.0,.177),section(H,.0,.177),section(H,.0,top),section(G,.0,top),col,3,H-G,top-.177,0,18.7);
      quad(section(G,-.10,top),section(H,-.10,top),section(H,.414,top),section(G,.414,top),cap,3,H-G,.515,0,12.9);
      quad(section(G,.416,.196),section(H,.416,.201),section(H,.416,top),section(G,.416,top),0x877562,3,H-G,top-.19,0,9.74);
      quad(section(G,-.891,.163),section(H,-.941,.166),section(H,-.611,.17),section(G,-.612,.173),0x9b8c75,9,H-G,.325,0,25.37);
    }
    if(31462.74>=start&&31462.74<start+N){
      const G=31462.74,u=G-start,S=yaw(u),p=section(G,.129,.166);
      box(p,.411,.663,.452,0x98816b,3,S);
      box(add(p,[0,.671,0]),.485,.123,.527,0xa8977c,3,S);
    }
    // Paving follows the sampled ground with a shallow physical step, so
    // the old public walk, return apron and side lane read separately.
    for(let u=b;u<e-.001;u+=2.79){
      const n=Math.min(e,u+2.79), a=start+u, c=start+n;
      if(Math.abs(a-alley)<4.03||Math.abs(c-alley)<3.73)continue;
      const w=z=>z<alley?13.81+.55*Math.sin((z-lead)*.141):11.49+.53*Math.sin((z-alley)*.167);
      const f=4.98+.27*Math.sin((a-lead)*.133);
      const tint=a<alley?0x8a8070:0x8a8173;
      quad(cross(u,f,.168),cross(n,f,.168),cross(n,w(c),.175),cross(u,w(a),.174),tint,9,n-u,8.51,0,33.09);
      if(Math.floor((u-l)*.3)%4!==0){
        quad(cross(u,f+.311,.178),cross(n,f+.311,.178),cross(n,f+.478,.179),cross(u,f+.474,.179),0xa29883,9,n-u,.164,0,11.57);
      }
      if(Math.floor((u-l)*.3)%5===2)yield;
    }
    // Lower forecourt wall and broad entry steps distinguish a real
    // outside apron from the paired passage through the municipal blocks.
    for(let G=Math.max(start,31474.10);G<Math.min(start+N,31491.2)-.001;G+=2.74){
      const H=Math.min(start+N,31491.2,G+2.74),u=G-start,v=H-start;
      if(G>=31479&&G<31483.9)continue;
      const f=8.97+.19*Math.sin((G-31477)*.37),j=8.97+.19*Math.sin((H-31477)*.37);
      quad(cross(u,f,.169),cross(v,j,.169),cross(v,j,.721),cross(u,f,.721),0x968870,3,H-G,.54);
      quad(cross(u,f-.093,.722),cross(v,j-.088,.723),cross(v,j+.491,.724),cross(u,f+.495,.726),0xad9b7e,9,H-G,.589);
      quad(cross(u,f+.481,.214),cross(v,j+.477,.214),cross(v,j+.492,.724),cross(u,f+.495,.726),0x857863,3,H-G,.51);
    }
    if(31481.8>=start&&31481.8<start+N){
      const u=31481.8-start,slope=yaw(u);
      for(let j=0;j<3;j++){
        const x=8.9+j*.363,c=cross(u,x,.113+.132*j);
        box(c,1.243,.158,4.161-.052*j,0x9a8c75,3,slope);
        box(add(c,[0,.146,0]),1.273,.071,4.248-.082*j,0xa99a81,9,slope);
      }
      for(const h of [-1,1]){
        const t=u+2.39*h, f=cross(t,9.628,.314);
        box(f,.366,.553,.359,0x978075,3,slope);
      }
      yield;
    }
    function lintelWard(G,nominal,early){
      const u=G-start;
      const A=yaw(u),B=st(u,side*(W+nominal),-.19),F=local(B,0,A);
      const q=(x,y,z)=>add(F(side*x,z),[0,y,0]);
      const boxAt=(x,y,z,w,h,d,c,k=3)=>box(q(x,y,z),w,h,d,c,k,A);
      const clay=early?0x947763:0x8e7c69, rock=0xa3967b,
        length=early?12.91:10.06,Z=length*.5, H=early?3.66:4.31, W0=early?7.86:11.12;
      boxAt(.51,.04,0,W0+.57,.381,length+.29,0x9a8a72,3);
      boxAt(1.56,.366,0,W0-1.76,H,length,clay,16);
      // Right-angled side-service return with accessible doors facing the
      // lane, not closed blind mass. The roadside eave remains free.
      for(const d of [-1,1]){
        const z=Z*d;
        boxAt(-W0*.27,.594,z+d*.064,1.76,1.45,.111,0x546766,10);
        boxAt(-W0*.27,.563,z+d*.154,1.994,.127,.422,rock,3);
        boxAt(W0*.05,.414,z+d*.031,1.75,2.62,.184,0x706f5c,7);
        boxAt(W0*.05,2.949,z+d*.13,2.01,.144,.235,rock,3);
      }
      boxAt(-W0*.474,.408,0,.761,H*.782,Z*.565,0x8b7a66,3);
      const door=-W0*.351, T=H+.38;
      for(const z of [-Z*.55,.141,Z*.63]){
        boxAt(door,.679,z,.116,2.51,1.721,0x4f625f,10);
        boxAt(door-.173,3.128,z,.434,.231,1.881,rock,3);
        boxAt(door-.22,.410,z,.474,.181,1.946,0xa0967e,3);
      }
      for(const sgn of [-1,1]){
        const d0=sgn*W0*.56;
        quad(q(0,T+1.49,-Z-.52),q(d0,T+.07,-Z-.49),q(d0,T+.05,Z+.46),q(0,T+1.49,Z+.52),sgn===-1?0x726e60:0x8b7c6b,7,W0*.608,length+1.04);
        beam(q(d0,T+.046,-Z-.51),q(d0,T+.041,Z+.49),.068,0x6c6354,4);
        for(const z of [-Z,Z])tri(q(0,T+1.46,z),q(d0,T+.011,z),q(0,T+.018,z),clay,16,W0*.55,1.41);
      }
      if(early){
        const E=-W0*.522,U=-W0*.718;
        quad(q(E,3.54,-Z*.91),q(E,3.54,Z*.87),q(U,3.03,Z*.871),q(U,3.091,-Z*.90),0x7d7060,7,length*.89,1.57);
        for(const z of [-Z*.88,Z*.834]){
          beam(q(U,.33,z),q(U,3.09,z),.071,0x786854,4);
          beam(q(U,2.86,z),q(E,3.45,z),.049,0x786854,4);
        }
        boxAt(E-1.22,.387,-Z*.57,.693,.112,2.61,0x927f66,6);
      }
      shadeGrid((v,t)=>st(u+t*(Z+.59),side*(W+nominal)+v*(W0*.698),.177),.59,5,7);
    }
    for(const [G,X,early] of [[31454.9,19.50,true],[31493.81,24.78,false]]){
      const u=G-start;if(u>=0&&u<N){lintelWard(G,X,early);yield;}
    }
    for(const i of [0,1]){
      const G=i===0?31449.11:31480.69, u=G-start, X=i===0?10.7:15.23;
      if(u<0||u>=N)continue;
      const p=cross(u,X,.141),S=yaw(u);
      const H=i===0?.54:.65,d=i===0?11.19:10.78,w=i===0?2.11:4.34;
      box(p,w,H,d,0x948066,3,S);
      box(add(p,[0,H,0]),w+.18,.156,d+.20,0xa09377,3,S);
      box(add(p,[0,H+.160,0]),w*.813,.037,d*.912,0x7b7359,13,S);
      const rr=random(seed^Math.imul(i+971,0x12798a2b));
      for(const f of [-1,1]){
        const u0=u+f*d*.258,T=cross(u0,X,H+.33);
        tree(T,i===1?7.19:5.67,rr,i===1?0x79814d:0x7e7e52,low,.86);
        shadeGrid((v,t)=>cross(u0+t*2.38-1.1,X+v*1.57,.173),.467,4,6);
        for(let j=0;j<(low?3:5);j++)
          shrub(cross(u0+(j-2)*.731,X+(j%2-.5)*w*.31,H+.27),.496+.132*(j%3),rr,0x838451,low?4:6);
      }
      yield;
    }
  }
  function* exchangeNeighborhood(){
    const mark=31521, node=31548, period=99.4, off=9.8;
    const crossing=[];
    for(let j=Math.ceil((start-off)/period);;j++){
      const s=j*period+off-start;
      if(s>N-6)break;
      if(s>6.2&&Math.abs(start+s-mark)>59)crossing.push(s);
    }
    if(node-start>6.2&&node-start<N-6)crossing.push(node-start);
    crossing.sort((a,b)=>a-b);
    const parks=[31434,31522,31633],nearRight=[false,true,false];
    for(const side of [-1,1]){
      let last=0;
      const paved=crossing.map(u=>({u,service:false})),service=31466.72-start;
      if(side===-1&&service>4&&service<N-4)paved.push({u:service,service:true});
      paved.sort((a,b)=>a.u-b.u);
      for(const split of paved){
        const s=split.u;
        if(split.service){
          yield* edging(side,last,s-2.92);
          last=s+3.12;yield;continue;
        }
        yield* edging(side,last,s-5.16);
        yield* sideStreet(s,side);
        if(side===-1)stripeCross(s);
        if(Math.abs(s+start-node)>1||side===-1)zcross(s,side);
        last=s+6.057;yield;
      }
      yield* edging(side,last,N);
      // Continuous building plots with a regular back lane. Use spaced
      // courtyard scars, not one continuous flat facade or sidewalk gash.
      const propPeriod=31.36, offset=side>0?14.07:1.83;
      for(let j=Math.ceil((start-offset)/propPeriod);;j++){
        const s=j*propPeriod+offset-start;
        if(s>N-8.8)break;
        if(s<8.8||crossing.some(u=>Math.abs(s-u)<17.9))continue;
        const G=start+s,localPark=parks.some((x,i)=>nearRight[i]===(side>0)&&Math.abs(G-x)<24.6);
        if(!localPark){
          const f=(hash(j^seed^((side+1)*301))>>>0)%4;
          yield* brickExchange(s,side,f,between(18.1,23.6),between(11.51,15.31));
          if((j+side)%4===0&&!parks.some(x=>Math.abs(G-x)<24.1))
            yield* exchangeSkyline(s+5.1,side,j%3===0?0:1+j%2);
          else if((j-side)%3===0)lowHouse(s+5.83,side*(W+31.23),10.14,12.43,true);
        }
        if(!low&&(j+2*side)%4===1&&!parks.some(x=>Math.abs(G-x)<28)){
          const x=rng(79,101),w=rng(19.84,27.68),d=rng(18.3,24.5),h=rng(36.4,65.2);
          const returnBlock=side===-1&&G>31574&&G<31594;
          lot(s-8.4,side*(returnBlock?x*.827:x),returnBlock?w*1.171:w,d,returnBlock?Math.max(32.21,h*.704):h,false);
        }
        yield;
      }
      for(let q=0;q<parks.length;q++){
        const u=parks[q]-start;
        if(nearRight[q]!== (side>0)||u<0||u>=N)continue;
        yield* courtyardGarden(u,side,q===1?1:0);
        yield* exchangeSkyline(u+15.4,side,q===1?0:1+q%2);
        yield* exchangeSkyline(u+28.1,side,q===1?2:0);
        if(q===1)yield* brickExchange(u+7.84,side,2,18.3,10.25);
      }
      for(let j=0,u=13.16+side*2.93;u<N-8;u+=26.83,j++){
        if(crossing.some(s=>Math.abs(s-u)<10))continue;
        const G=start+u,x=side*(W+2.32),close=parks.some((v,i)=>nearRight[i]===(side>0)&&Math.abs(v-G)<16.8);
        if(!close){
          if(j%2===0)streetlamp(u,side);
          if(j%5===2)vehicle(u-6.13,side*(W+1.65),0);
          if(j%3===2){
            tree(st(u+3.26,side*(W+2.83),.151),between(4.41,6.87),r,mode.tree,low,.74);
            shadeGrid((a,v)=>st(u+3.26+v*2.48,x+a*1.31,.164),.42,5,5);
          }
        }
        const bx=side*(W+1.04);
        const shrubU=side<0&&Math.abs(start+u-31466.72)<6.7?u-6.2:u;
        for(let t=0;t<2;t++)shrub(st(shrubU+t*2.61,bx+side*.286*t,.136),between(.24,.489),r,0x898058,low?4:7);
        if(j%3===0&&!close){
          const C=st(u-4.39,x,.151),A=yaw(u-4.39);
          box(C,.918,.258,.477,0x87775e,3,A);
          box(add(C,[0,.252,0]),.936,.121,.505,0x9a8361,3,A);
        }
        yield;
      }
      if(side===-1)yield* marketServiceEdge();
      yield* K.finish();
    }
    const u=31448-start;
    if(u>=0&&u<N){streetSign(u,'石拱市集','OLD EXCHANGE / WATER COURT',.86);yield;}
  }
  function* verge(side,a,b){
    const G=side*(W+1.02),D=side*4.14;
    let slice=0;
    for(let s=a;s<b-.001;s+=5.2){
      const u=Math.min(s+5.2,b),J=side*.501*Math.sin((start+s)*.067),H=side*.501*Math.sin((start+u)*.067);
      const sa=smooth(6,134,zone.length-start-s),sb=smooth(6,134,zone.length-start-u);
      const c=(Math.round(135-2*sa)<<16)|(Math.round(113+17*sa)<<8)|Math.round(98-8*sa);
      if(sa>0.01||sb>0.01)quad(st(s,G+J,.09*sa),st(u,G+H,.09*sb),st(u,G+H+D*sb,.091*sb),st(s,G+J+D*sa,.091*sa),c,13,5.2,4.12);
      if(++slice%16===0)yield;
    }
    for(let s=a+9.18;s<b-6;s+=rng(10.4,18.7)){
      const x=side*(W+2.33+rng(0,2.87));
      for(let j=0;j<(low?2:4);j++)shrub(st(s+rng(-1.78,1.79),x+rng(-.43,.45),.105),rng(.37,.94),r,choose([0x7b7d53,0x948860,0x72835c]),low?4:5);
      if(++slice%8===0)yield;
    }
  }
  function feederUtility(s,x,w,d,form,distant=false){
    // Utility buildings are grouped real low roof shapes, not scaled office
    // cubes. Service apron and stepped footing face the local access road.
    const side=Math.sign(x),S=yaw(s)+(form===2?.107:form===1?-.064:.039),P=st(s,x,-.303),R=local(P,0,S);
    const q=(a,y,z)=>add(R(side*a,z),[0,y,0]);
    const B=(a,y,z,W,H,D,c,k=3)=>box(q(a,y,z),W,H,D,c,k,S);
    const Z=d*.5,E=w*.5,H=distant?5.51:4.85,t=distant?1.92:1.64;
    const brick=form===0?0x9a806b:form===1?0x987a63:0x8f8879;
    const stone=form===1?0xb09b7f:0xa29883,metal=form===1?0x796e5d:0x6f7467;
    const roof=form===1?0x8c7867:0x707d73, glass=0x536763;
    B(.307,0,0,w+.60,.663,d+.62,0x8f806b,3);
    B(w*.078,.649,0,w*.871,H,d,brick,16);
    B(-E*.422,.653,0,w*.282,.39,d+.49,stone,3);
    for(const u of [.087,.871]){
      const x=w*(u-.5),h=H+.55;
      B(x,h,0,.452,.21,d+.427,0xa09275,3);
      for(const y of [1.89,3.73])B(x,y,0,.224,.146,d-.52,0x9b8c76,3);
    }
    const n=Math.max(2,Math.min(distant?5:4,Math.round(d/4.82))),D=d/n,face=-E*.72;
    for(let k=0;k<n;k++){
      const z=(k+.5)*D-Z,near=!(distant&&(k+form)%2===1);
      B(face-.084,.801,z-D*.474,.442,H-.46,.318,stone,3);
      if(!near)continue;
      if((k+form)%3===1){
        B(face-.14,.995,z,.19,H*.64,D*.582,form===1?0x877567:0x64766c,7);
        B(face-.231,.958,z,.374,.151,D*.712,stone,3);
        B(face-.218,.975+H*.64,z,.321,.203,D*.722,stone,3);
        if(!low)beam(q(face-.284,1.51,z-.23*D),q(face-.278,1.85,z+.253*D),.045,0x88775c,6);
      }else{
        B(face-.168,1.82,z,.128,1.748,D*.688,glass,10);
        B(face-.244,1.695,z,.411,.169,D*.767,stone,3);
        B(face-.279,3.254,z,.164,.133,D*.688,metal,4);
        if(!low||!distant)B(face-.261,1.899,z,.179,1.631,.083,metal,4);
      }
    }
    for(const z of [-Z,Z]){
      const side=Math.sign(z);
      B(-w*.160,1.76,z+side*.082,w*.284,1.92,.115,glass,10);
      B(-w*.16,1.64,z+side*.142,w*.311,.163,.409,stone,3);
      B(w*.234,.843,z+side*.115,w*.188,2.63,.203,metal,7);
      B(w*.234,3.371,z+side*.185,w*.226,.17,.254,stone,3);
      B(-w*.30,.803,z+side*.138,w*.101,3.91,.098,stone,3);
    }
    const Y=H+.652, h0=t*(form===1?1.38:1),B0=E+.542,C=w*.137;
    for(const f of [-1,1]){
      const x=f*(B0+.128),H0=f<0?.101:.339;
      quad(q(C,Y+h0,-Z-.524),q(x,Y+H0,-Z-.582),q(x,Y+H0,Z+.591),q(C,Y+h0,Z+.502),roof,7,d+1.15,w*.64);
      beam(q(x,Y+H0,-Z-.58),q(x,Y+H0,Z+.59),.069,metal,4);
      for(const e of [-1,1])tri(q(C,Y+h0,Z*e),q(x,Y+H0,Z*e),q(C,Y+.036,Z*e),brick,16,w*.5,t);
    }
    if(distant){
      B(w*.211,Y+.309,d*.261,w*.493,1.04,d*.287,brick,3);
      B(w*.211,Y+1.349,d*.261,w*.543,.202,d*.337,stone,3);
    }else{
      // Near silhouette: a visibly canted half roof remains attached to the
      // higher interior building. Its yard, posts and shadow share grade.
      const lo=Z*.91,U=face-.02,V=face-2.98,L=3.95;
      quad(q(U,L,-lo),q(U,L,lo),q(V,L-.608,lo),q(V+.21,L-.617,-lo),roof,7,d*.91,3.09);
      beam(q(V+.206,L-.609,-lo),q(V,L-.61,lo),.109,metal,4);
      for(const f of [-1,1]){
        const z=f*lo*.83;
        B(V+.111,.726,z,.514,.389,.472,stone,3);
        beam(q(V+.105,1.071,z),q(V+.108,L-.576,z),.082,metal,4);
        beam(q(V+.096,L-.762,z),q(U-.25,L-.114,z),.052,metal,4);
      }
      B(U-1.15,.58,0,2.17,.143,d*.92,stone,9);
      shadeGrid((a,v)=>st(s+v*Z,x+side*(face-1.52+a*1.75),.198),.49,5,7);
      if(form===1){
        const z=.33*Z;
        B(U-.246,1.138,z,.573,.499,1.97,0x7b7767,4);
        for(let j=0;j<5;j++)beam(q(U-.53,1.235+.071*j,z-.932),q(U-.53,1.236+.071*j,z+.935),.021,metal,4);
      }
    }
  }

  function* feederPlotLanes(){
    // Each pair has a quieter outer plot, an occupied middle yard, and a
    // low public-edge threshold. It is industrial edge land, not downtown.
    const sites=[
      {s:49520.72,side:-1,from:49486.21,to:49572.17,foot:49552.52,x:16.94,width:11.25,depth:16.15,form:1,stone:0xa08c72},
      {s:49545.41,side:1,from:49519.37,to:49595.65,foot:49576.27,x:15.41,width:12.43,depth:15.73,form:2,stone:0x9b8e79}
    ];
    for(const info of sites){
      const side=info.side,A=Math.max(start,info.from),B=Math.min(start+N,info.to);
      if(B<=A)continue;
      const p=(G,x,h=0)=>st(G-start,side*(W+x),h);
      const drift=x=>.291*x+.0045*x*x, mouth=info.s;
      const center=x=>mouth+drift(x),slope0=x=>.042+.104*smooth(.45,3.47,x),
        W0=x=>5.07-.024*Math.min(27,x);
      if(mouth>start&&mouth<start+N){
        for(let x=.43;x<27.9;x+=2.18){
          const y=Math.min(27.9,x+2.18);
          const R=(v,f,h=slope0(v))=>p(center(v)+W0(v)*.5*f,v,h);
          quad(R(x,-1),R(y,-1),R(y,1),R(x,1),0x797d73,9,y-x,W0(x));
          if(x>3.4&&x<22.9)for(const f of [-1,1]){
            const T=(v,h)=>p(center(v)+f*(W0(v)*.5+.231),v,h);
            quad(T(x,slope0(x)),T(y,slope0(y)),T(y,.324),T(x,.32),info.stone,3,y-x,.186);
          }
          if(x>6&&x<15.5&&Math.floor(x)%4!==0)quad(R(x,-.015,.155),R(y,-.017,.157),R(y,.031,.157),R(x,.029,.156),0x9b9580,9,y-x,.198);
        }
        for(const f of [-1,1]){
          const G=mouth+.98+f*3.23,x=3.71,theta=yaw(G-start),t=p(G,x,.083);
          box(t,.381,.557,.434,info.stone,3,theta);
          box(add(t,[0,.556,0]),.483,.099,.536,0xad9e85,3,theta);
        }
        yield;
      }
      let m=0;
      for(let S=A;S<B-.001;S+=3.17){
        const T=Math.min(S+3.17,B),type=info.form===1?0x8b8272:0x8a8171,
          line=s=>side<0?13.62+2.83*Math.sin((s-mouth)*.027):15.1+3.16*Math.sin((s-mouth)*.033);
        const t=(G,x,h)=>p(G,x,h);
        if(Math.abs(center(8.1)-S)>3.5&&Math.abs(center(8.1)-T)>3.5){
          const H=.173+.083*Math.sin((S-info.from)*.082),I=.171+.082*Math.sin((T-info.from)*.082);
          quad(t(S,4.49,.117),t(T,4.48,.117),t(T,line(T),I),t(S,line(S),H),type,9,T-S,9.53);
          quad(t(S,4.58,.151),t(T,4.58,.151),t(T,4.84,.154),t(S,4.83,.154),0x9f927d,9,T-S,.26);
        }
        if(m++%6===0)yield;
      }
      // A narrow weathered turf wash follows the cut around the service
      // plots. It stays outside the driving shoulder and gives the empty
      // side of the view a legible field edge instead of blank grey clearing.
      const edgeShape=G=>{
        const h=smooth(info.from,info.from+18,G)*(1.-smooth(info.to-23,info.to,G));
        const x=15.76+(side<0?1.82:3.66)*Math.sin((G-mouth)*.051);
        return [x,x+1.36+h*(side<0?10.94:8.49)];
      };
      for(let G=A;G<B-.001;G+=3.801){
        const H=Math.min(G+3.801,B),[x,y]=edgeShape(G),[X,Y]=edgeShape(H);
        if(Math.abs(G-center((x+y)*.5))<5.34||Math.abs(H-center((X+Y)*.5))<5.34)continue;
        const c=side<0?0x7e7a61:0x817963;
        quad(p(G,x,.084),p(H,X,.085),p(H,Y,.083),p(G,y,.085),c,13,H-G,y-x,0,36.12);
        if(Math.floor((G-info.from)*.41)%3===1){
          const l=p(G,x-.11,.092),h=p(H,X-.09,.095),q=p(H,X+.36,.095),v=p(G,x+.36,.091);
          quad(l,h,q,v,0x8d826a,13,H-G,.45,0,11.21);
        }
      }
      // A graded stone threshing wall presents a close silhouette, not a
      // random roadside prop. Two separate openings lead to the same tiers.
      const wA=side<0?49498.92:49561.3,wB=side<0?49517.39:49586.63;
      for(let s=Math.max(start,wA);s<Math.min(start+N,wB)-.001;s+=2.73){
        const e=Math.min(Math.min(start+N,wB),s+2.73);
        const q=(G,dx,h)=>p(G,(side<0?5.54:6.96)+.051*(G-wA)+dx,h);
        const H=(side<0?.731:.505)+.136*Math.sin((s-wA)*.194);
        if(s>wA+7.4&&s<wA+10.52)continue;
        quad(q(s,0,.109),q(e,0,.113),q(e,0,H),q(s,0,H),0x9e8970,3,e-s,H-.11);
        quad(q(s,-.07,H),q(e,-.07,H),q(e,.473,H+.026),q(s,.48,H+.022),0xb0a087,9,e-s,.56);
        quad(q(s,.453,.165),q(e,.457,.165),q(e,.474,H+.021),q(s,.48,H+.024),0x847763,3,e-s,H-.16);
        if(s>wA+10.9&&s<wA+15.9){
          for(let a=0;a<2;a++){
            const G=s+.44+a*.243,d0=side<0?5.31:6.70;
            box(p(G,d0,.194+a*.111),.765,.13,2.32,0x9b8c74,3,yaw(G-start));
          }
        }
      }
      for(const [j,G,x,g] of [[0,info.foot-9.61,info.x-5.51,.9],[1,info.foot+5.67,info.x+1.5,1.0],[2,info.foot+16.61,info.x+9.53,.70]]){
        if(G<start||G>=start+N||low&&j===2)continue;
        const seed0=random(seed^Math.imul(87+j+(side+1)*5,0x632f77b1)),P=p(G,x,.127);
        tree(P,5.29+j*.82,seed0,side<0?0x77824f:0x7e7b51,low||j===2,g);
        shadeGrid((b,v)=>p(G+v*4.11-1.03,x+b*2.34,.161),.43,4,5);
        for(let k=0;k<(low?2:4);k++)shrub(p(G+(k-1)*1.24,x+(k%2)*.606,.141),.46+(k%3)*.123,seed0,0x847d53,low?4:5);
        yield;
      }
      if(info.foot>=start&&info.foot<start+N){
        feederUtility(info.foot-start,side*(W+info.x),info.width,info.depth,info.form);
        yield;
      }
    }
  }
  function lowHouse(s,x,w,d,rebuild=false,turn=0){
    const yaw0=yaw(s)+turn,sign=Math.sign(x),p=st(s,x,-.213),f=local(p,0,yaw0);
    const q=(u,y,z)=>add(f(sign*u,z),[0,y,0]);
    const B=(u,y,z,W,H,D,c,k=0)=>box(q(u,y,z),W,H,D,c,k,yaw0);
    const h=between(3.16,5.22), tinted=choose([0xa59272,0xa3856e,0xb4a58e,0x958572]),
      roof=choose([0x87715e,0x9a6b52,0x72665a,0x6e7a6e]);
    const A=w*.5,Z=d*.5, rise=between(1.39,2.51);
    B(0,0,0,w+.42,.358,d+.49,0x88755d,3);
    B(.21,.351,0,w-.42,h,d,tinted,rebuild?3:2);
    const Y=.351+h;
    for(const k of [-1,1]){
      quad(q(0,Y+rise,-Z-.31),q(k*(A+.5),Y-.131,-Z-.37),q(k*(A+.5),Y-.131,Z+.37),q(0,Y+rise,Z+.31),roof,7,A+1,d+.69);
      tri(q(-A,Y,k*Z),q(A,Y,k*Z),q(0,Y+rise,k*Z),tinted,2,w,rise);
      beam(q(k*(A+.49),Y-.15,-Z-.37),q(k*(A+.49),Y-.15,Z+.37),.048,0x745d48,4);
      if(!low&&Math.abs(turn)<.48)for(let i=0;i<Math.ceil(d/.391);i++){
        const z=-Z+i*.391;
        if(i%3!==1)beam(q(k*(A+.44),Y-.117,z),q(0,Y+rise-.024,z),.021,roof,4);
      }
    }
    // Stoop at the road-facing eave, shallow inset doorway and real shutter leaves.
    const D=between(-1.42,1.42),G=-A-.058;
    for(let i=0;i<3;i++)B(G-.33*(2-i),.271,D,1.07,.107*(i+1),2.09,0x91806a,3);
    B(G,.517,D,.195,2.56,1.026,0x5b5a51,7);
    B(G-.211,3.03,D,.435,.219,1.27,0x908070,3);
    for(const u of [-1,1]){B(G-.114,.54,D+u*.519,.354,2.543,.092,0xa18a6d,3);}
    for(let i=-1;i<=1;i++){
      const z=d*.31*i;
      if(Math.abs(z-D)<1.36)continue;
      B(G,.82,z,.102,1.32,1.54,0x4b605a,10);
      B(G-.135,.74,z,.379,.152,1.78,0x998068,3);
      for(const side of [-1,1])B(G-.14,.813,z+side*.913,.153,1.339,.49,0x69706a,7);
      beam(q(G-.16,1.48,z-.77),q(G-.16,1.48,z+.77),.026,0x8a836d,4);
    }
    B(A*.44,Y+rise*.489,.231*d,.69,1.514,.77,0x897764,2);
    B(A*.44,Y+rise*.489+1.45,.231*d,.89,.126,.94,0x9a866e,3);
    if(r()<.81){
      const z=Z+between(2,4.9),start=s-z+2.88;
      for(let i=0;i<8;i++)B(-A-2.16,.182,z-i*.598,.147,.85+(i%2)*.126,.082,0x8e7b60,4);
      for(const h of [.306,.782])beam(q(-A-2.16,h,z+.11),q(-A-2.16,h,z-4.31),.031,0x7c715b,4);
      shrub(st(start,x-sign*(A+1.62),.131),1.10,r,mode.tree,6);
    }
    shade(st(s,x-sign*(A+.43),.157),2.79,d*.78,.52,yaw0);
  }
  function marketStall(s,side){
    const x=side*(W+3.94),A=yaw(s),P=st(s,x,.153),f=local(P,0,A),v=(u,y,z)=>add(f(u,z),[0,y,0]);
    const color=choose([0x776b51,0x8b6f56,0x667975,0x87684e]);
    const d=between(2.31,3.51), torn=r()<.38;
    for(const z of [-1,1])for(const u of [-1,1])beam(v(u*.891,0,z*d*.473),v(u*.914,2.72+u*.13,z*d*.473),.034,0x695b4c,4);
    for(let j=0;j<7;j++){
      if(torn&&j===3)continue;
      const a=(j/7-.5)*d,b=(j/7+.138-.5)*d,fade=j%3?color:0x9a8c72;
      quad(v(-1.021,2.63,a),v(-1.021,2.63,b),v(.002,2.93,b),v(.002,2.93,a),fade,7,1.12,b-a);
      quad(v(.002,2.93,a),v(.002,2.93,b),v(1.069,2.768,b),v(1.069,2.748,a),fade,7,1.10,b-a);
    }
    box(v(-side*.47,.872,0),1.021,.113,d*.916,0x85735b,9,A);
    for(const z of [-1,1]){
      const q=v(-side*.47,.133,z*d*.32);
      beam(q,add(q,[0,.743,0]),.049,0x876d54,6);
      for(let j=0;j<3;j++)box(v(side*.48,.15+.18*j,z*d*.34),.467,.159,.412,0x8e7455,7,A+.13*j);
    }
    shade(st(s,x,.171),1.98,d*.84,.62,A);
  }
  function forecourt(s,side){
    const W0=4.4,Z=10.67,x=side*(W+3.16),P=st(s,x,.18),A=yaw(s);
    if(r()<.54)park(s+3.31,side,false);
    box(add(P,[side*1.8,.05,0]),2.33,.344,7.37,0x7c7363,3,A);
    const v=(u,y,z)=>add(P,[side*u,y,z]);
    for(const z of [-1,1]){
      const p=v(.21,.028,z*2.431);
      box(p,.668,.54,.42,0x8b785f,4,A);
      beam(add(p,[0,.54,0]),add(p,[side*.11,1.5,0]),.046,0x8f795b,4);
    }
    beam(v(.3,1.51,-2.4),v(.3,1.51,2.4),.051,0x847458,4);
    for(let i=0;i<4;i++){
      const z=between(-Z*.2,Z*.2);
      box(v(2.14,0,z),between(.3,.64),between(.2,1.14),between(.32,.91),0x797264,4,A+between(-.4,.4));
    }
    shade(st(s,x,.155),W0*.71,5.2,.44,A);
  }
  function terminal(s,side){
    const a=yaw(s),Q=st(s,side*(W+15.1),-.093),F=local(Q,0,a),P=(x,y,z)=>add(F(side*x,z),[0,y,0]);
    const d=34.71;
    box(P(.23,0,0),12.28,.417,d+.64,0x8c7966,3,a);
    box(P(2.46,.417,0),8.57,4.991,d,0x93826c,2,a);
    box(P(2.71,5.408,0),8.19,8.921,d-.392,0xa18a72,1,a,0,42.11);
    box(P(2.35,14.31,0),8.67,.517,d+.021,0xa89073,3,a);
    box(P(2.92,14.828,0),7.99,4.811,21.49,0x9d9075,1,a,1,41.7);
    box(P(2.34,19.59,0),8.42,.416,22.4,0xa89275,3,a);
    const cell=5.41;
    for(let j=-3;j<=3;j++){
      const z=j*cell,n=14;
      if(j!==3){
        // Open arches and receded doors: the visible depth is geometry.
        box(P(-1.889,.34,z+2.71),.115,3.918,cell-1.0,0x586762,10,a);
        for(const f of [-1,1])beam(P(-1.98,.42,z+2.71+f*1.35),P(-1.98,3.92,z+2.71+f*1.35),.046,0x776952,4);
        const q=(theta,r=.03)=>P(-5.62,3.09+(1.79+r)*Math.sin(theta),z+cell*.5-(2.14+r)*Math.cos(theta));
        for(let k=0;k<n;k++){
          const t=k*Math.PI/n,u=(k+1)*Math.PI/n;
          quad(q(t),q(u),q(u,.235),q(t,.235),0xaa947a,3,.47,.211);
          beam(q(t),q(u),.063,0x9d8469,3);
        }
        box(P(-4.59,.402,z+2.71),2.096,.159,cell-.73,0x97836b,9,a);
      }
      box(P(-5.59,.367,z),.79,3.541,.538,0xb0987c,3,a);
      box(P(-5.59,.338,z),.944,.284,.78,0xa48a6d,3,a);
      box(P(-5.59,2.99,z),.84,.235,.85,0xa79176,3,a);
      if(j%2===0)box(P(-6.1,2.85,z),.209,.266,.241,0xdbac69,8,a);
    }
    box(P(-4.68,4.422,0),2.98,.187,d+.61,0xa48d6e,3,a);
    for(let j=0;j<3;j++)box(P(-6.09-j*.527,.154,.03),.66,.155*(3-j),19.64,0x9c886f,3,a);
    for(const z of [-10.42,10.42]){
      beam(P(-8.81,.31,z),P(-8.81,.952,z),.035,0x6f624e,4);
      beam(P(-8.81,.952,z),P(-6.25,1.316,z),.045,0x79654d,4);
    }
    shade(st(s,side*(W+9.53),.167),4.2,d*.69,.58,a);
  }
  function streetSign(s,label,street='EAST BAY',size=1){
    if(typeof document==='undefined')return;
    const p=rt(s,-1.61,6.22),dir=yaw(s);
    box(p,5.72*size,1.32*size,.184,0x635e51,4,dir);
    const A=st(s,-(W+1.06)),B=add(A,[0,7.71,0]),C=rt(s,1.38,7.52);
    beam(A,B,.095,0x777064,4);beam(B,C,.114,0x6b695f,4);
    beam(add(A,[0,6.14,-.286]),add(rt(s,-2.72,7.51),[0,0,-.286]),.079,0x5d5d56,4);
    const c=document.createElement('canvas');c.width=672;c.height=174;const g=c.getContext('2d');
    g.fillStyle='#2b5a5b';g.fillRect(0,0,c.width,c.height);
    g.strokeStyle='#d8c08d';g.lineWidth=4;g.strokeRect(7,7,658,160);
    g.fillStyle='#ecd8a7';g.font='bold 66px PingFang SC,sans-serif';g.fillText(label,48,81);
    g.font='bold 27px sans-serif';g.fillText(street,48,133);
    g.strokeStyle='#edd09a';g.lineWidth=15;g.beginPath();g.moveTo(599,130);g.lineTo(599,47);g.moveTo(565,81);g.lineTo(599,46);g.lineTo(632,81);g.stroke();
    g.fillStyle='#34342e66';for(let i=0;i<860;i++){const a=hash(seed^(i*93))>>>0;g.fillRect(a%c.width,(a>>>10)%c.height,(a%81)*.071+.3,(a%59)*.049+.4);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(5.51*size,1.24*size),new T.MeshBasicMaterial({map:t}));
    m.position.set(p[0]+.109*Math.sin(dir),p[1]+.68*size,p[2]+.109*Math.cos(dir));m.rotation.y=dir;group.add(m);
  }
  function* civicLanding(u,side,variant,dim){
    // Street/court hierarchy: existing cross street stays unblocked; the
    // forecourt grows from sidewalk behind its opposite turning radii.
    const X=side*dim.front,p=st(u,X,.144);
    const localR=random(seed^Math.imul(Math.floor(u*19.36)+variant,0x15fa74f9)), flags=variant%3, width=dim.width,depth=flags===1?14.17:9.76;
    const Y=yaw(u),L=local(p,0,Y),P=(a,h,b)=>add(L(side*a,b),[0,h,0]);
    const B=(a,h,z,w,d,y,c,k=3)=>box(P(a,h,z),w,y,d,c,k,Y);
    const cap=flags===0?0xb09c7e:0x9b8c75,brick=flags===0?0x8d7962:0x8d8370,metal=0x756b59;
    // Slabs follow the main grade rather than face-level floating steps.
    yield* pad(u-depth*.54,depth*1.12,X-side*2.75,side*(width+2.67),0x969077,9);
    B(width*.42,.016,0,width-.71,depth-.77,.255,brick);
    B(width*.43,.266,0,width-.68,depth-.75,.06,0x6d6554,13);
    for(const sign of [-1,1]){
      const z=sign*(depth*.5-.44),H=flags===2?.621:.52;
      B(width*.51,.151,z,width*.89,.39,H,brick);
      B(width*.51,H+.145,z,width*.931,.591,.103,cap);
      const x=.52;
      B(x,.04,z,.74,.71,.36,brick);
      B(x,.394,z,.86,.87,.099,cap);
      B(width*.62,.295,z-sign*.78,2.01,.43,.16,0x8a775b,6);
    }
    B(width*.888,.152,0,.425,depth-.61,.72,brick);
    B(width*.888,.863,0,.567,depth-.49,.118,cap);
    for(const k of [-1,1]){
      const sgn=(flags%2===1?-1:1)*k,z=sgn*(depth*.215),x=width*(k===1?.51:.72);
      tree(P(x,.304,z),flags===1?5.63+1.03*k:7.01+.62*k,localR,flags===0?0x797a50:0x728357,low||k<0,.88);
      shadeGrid((g,t)=>st(u-z+t*4.22-1.37,X+side*x+g*2.11,.351),.42,4,5);
      for(let j=0;j<(low?2:4);j++)shrub(P(x+(j%4-1.5)*.83,.316,z+(j%2-.5)*1.08),.54+.106*(j%4),localR,j%2?0x7b8456:0x89875a,low?3:5);
      yield;
    }
    // Bus court version has a broken half canopy and a non-glowing apron.
    if(flags===1){
      const z=1.93,l=5.7,away=1.76;
      for(const i of [-1,1]){
        const q=z+i*.43*l;
        beam(P(-1.7,.01,q),P(-1.7,2.74,q),.066,metal,4);
        beam(P(-1.72,2.72,q),P(away,3.015,q),.065,metal,4);
        if(i<0)beam(P(away,.215,q),P(away,2.98,q),.067,metal,4);
      }
      quad(P(-1.78,2.79,z-l*.55),P(-1.78,2.81,z+l*.19),P(away,3.04,z+l*.31),P(away,3.02,z-l*.55),0x68746b,7,l*.86,3.45);
      tri(P(-1.78,2.81,z+l*.19),P(-.83,2.91,z+l*.43),P(away,3.04,z+l*.31),0x656e62,7,l*.36,2.39);
      B(-.94,.263,z,1.22,3.71,.143,metal,6);
      B(-.68,.225,z-1.12,.221,.221,.39,brick);
      B(-.68,.225,z+1.22,.221,.221,.39,brick);
      shadeGrid((u0,v)=>st(u-z+v*3.17,X+u0*1.48,.165),.49,5,6);
    }else{
      // Low masonry seating and shallow wayfinding stump, readable on both
      // road bends without putting another road-crossing silhouette overhead.
      const t=-depth*.175;
      for(const k of [-1,1]){
        const z=t+k*.91;
        B(-1.15,.009,z,.76,.29,.423,brick);
        B(-.80,.40,z,.142,.017,.65,0x796857,4);
      }
      B(-1.22,.451,t,.861,2.48,.089,0x8c7558,6);
      for(let j=0;j<3;j++)B(-.81,.652+j*.083,t,.109,2.40,.058,0x85735a,6);
      const z=t+depth*.412;
      B(-1.55,.01,z,.599,.603,.906,brick);
      B(-1.57,.915,z,.659,.691,.129,cap);
      if(flags===2)B(-1.909,.624,z,.044,.277,.118,0xcab084,8);
    }
  }
  function* sideStreet(s,side){
    let X=side*(W+.5), end=side*(W+63);
    yield* pad(s-5.16,11.25,X,end-X,0x6f6d65,0);
    for(let k=0;k<5;k++){
      const u=s-2.1+k*.997;
      quad(st(u,X+.49*side,.157),st(u+.58,X+.49*side,.157),st(u+.55,X+2.66*side,.154),st(u,X+2.66*side,.154),0xada18b,0,.55,2.17);
    }
    for(const f of [-1,1])for(let j=0;j<8;j++){
      const a=X+side*(2.51*j+2.11),b=a+side*2.47;
      quad(st(s+f*5.64,a,.146),st(s+f*5.64,b,.146),st(s+f*5.64,b,.322),st(s+f*5.64,a,.331),0x897865,3,2.49,.174);
    }
  }
  function park(s,side,large=false){
    const x=side*(W+(large?8.76:4.21)),p=st(s,x,.149),H=large?.66:.49,A=yaw(s);
    const w=large?3.48:1.55,d=large?10.4:3.73;
    box(p,w,H,d,0x8e7b5e,3,A);
    box(add(p,[0,H,0]),w+.22,.13,d+.26,0xa18c74,9,A);
    box(add(p,[0,H+.136,0]),w*.845,.036,d*.886,0x655444,9,A);
    const f=local(p,0,A);
    const Sz=(u,z)=>add(f(u,z),[0,H+.18,0]);
    if(large)for(const j of [-1,1])tree(Sz(0,j*d*.292),rng(4.81,8.86),r,mode.tree,low);
    for(let j=0;j<(large?13:6);j++)shrub(Sz(rng(-w*.396,w*.39),rng(-d*.434,d*.425)),rng(.43,.91),r,mode.tree,low?4:8);
    shade(st(s,x,.159),w*.94,d*.74,.48,A);
  }
  function shelter(s,side) {
    const p=st(s,side*(W+2.99),.165), yaw0=yaw(s),s0=local(p,0,yaw0);
    const v=(u,h,z)=>add(s0(u,z),[0,h,0]), d=2.89,a=side*.93,b=-side*.82;
    for(const z of [-d,d]){
      beam(v(a,0,z),v(a,2.82,z),.052,0x6d6b60,4);
      beam(v(a,2.82,z),v(b,2.58,z),.039,0x645d50,4);
      quad(v(a*.941,.725,z),v(b*.243,.725,z),v(b*.283,2.338,z),v(a*.941,2.338,z),0x576e65,10,1.19,1.66);
    }
    quad(v(a*1.12,2.84,-d-.11),v(a*1.12,2.84,d+.19),v(b*1.14,2.59,d+.19),v(b*1.14,2.59,-d-.11),0x817868,4,5.81,2.14);
    beam(v(b*1.14,2.59,-d-.11),v(b*1.14,2.59,d+.19),.061,0x79715c,4);
    for(let i=0;i<5;i++)beam(v(a*(.91-i*.17),.533,-2.07),v(a*(.91-i*.17),.533,2.04),.041,0x967c63,6);
    for(const z of [-2.01,1.97])box(v(a*.54,0,z),.524,.491,.137,0x796552,3,yaw0);
    shade(st(s,side*(W+2.99),.175),2.16,3.56,.59,yaw0);
  }
  // The remaining low tram neighborhood becomes a shared street district,
  // not a series of isolated plots spawned beside each chunk. Axes and
  // occupied/vacant yards are fixed to one road-chainage plan across seams.
  function* tramGardensDistrict(){
    const a0=67200,b0=69888,hop=112.7,j0=17.83,endOfRail=67429.46;
    const localS=G=>G-start;
    const grade=(G,side,reach,h=0)=>st(localS(G),side*(streetWidth(localS(G))+reach),h);
    const parcel=(G,side)=>{
      const key=(hash(zone.seed^Math.imul(1+Math.round((G-a0)/28.175),0x476afd3d)^(side<0?99221:470631))>>>0);
      const late=smooth(68640,69522,G),arrival=1.-smooth(67230,67690,G);
      const baseToe=3.72+late*1.46+.79*Math.sin((G-67361)*.0241+side*.87)+.43*Math.sin((G-67401)*.055);
      const tram=side<0?1.-smooth(endOfRail-4,endOfRail+27,G):0;
      return {key,late,arrival,street:(key%77)/77, tram,
        toe:baseToe+(Math.min(2.81,baseToe)-baseToe)*tram,
        green:key%7===1||(late<.2&&side<0&&key%13===10)};
    };
    const crossings=[];
    for(let j=Math.floor((start-a0-j0)/hop)-1;;j++){
      const G=a0+j*hop+j0+.661*Math.sin(j*.61);
      if(G>start+N+60)break;
      if(G>a0+10&&G<b0-10)crossings.push([G,j]);
    }
    const junction=(G,d=10)=>crossings.some(([z])=>Math.abs(G-z)<d);
    const open=(G,side,Garden)=>{
      if(G<a0+14||G>b0-16)return true;
      return crossings.some(([z])=>{
        const m=side>0?.7:-.7;
        return Math.abs(G-z-m)<(Garden?11.9:6.09);
      });
    };

    // A floor beneath the frontage. Near concrete paths, strips of planted
    // soil and road-facing wall footings share a surveyed, broken edge.
    for(const side of [-1,1]){
      const lengthStep=low?5.2:3.61;
      let j=0;
      for(let G=start;G<start+N-.001;G+=lengthStep,j++){
        const H=Math.min(start+N,G+lengthStep),p=parcel(G,side),q=parcel(H,side);
        if(junction((G+H)*.5,4.41))continue;
        const tint=p.late>.56?0x827966:p.key%7===2?0x948873:0x8b826f;
        const Y=.143,capStart=.68,capEnd=.87;
        const lip=t=>.188-.041*smooth(.921,.999,Math.sin((t-67200)*.119+side*.69));
        quad(grade(G,side,capStart,.034),grade(H,side,capStart,.034),grade(H,side,capStart,lip(H)),grade(G,side,capStart,lip(G)),0x8d8271,3,H-G,.155);
        quad(grade(G,side,capStart,lip(G)),grade(H,side,capStart,lip(H)),grade(H,side,capEnd,.175),grade(G,side,capEnd,.175),0xa09480,3,H-G,.204);
        quad(grade(G,side,capEnd,Y),grade(H,side,capEnd,Y),grade(H,side,q.toe,Y),grade(G,side,p.toe,Y),tint,9,H-G,Math.max(2.1,(p.toe+q.toe)*.5-.87));
        quad(grade(G,side,p.toe,Y-.012),grade(H,side,q.toe,Y-.012),grade(H,side,q.toe+2.18,.079),grade(G,side,p.toe+2.18,.079),p.green?0x787951:0x7e795c,13,H-G,2.16);
        if(j%8===0)yield;
      }
    }
    function* gardenSpur(G,j,side){
      const q=parcel(G,side),bend=(j%2===0?1:-1)*side*.103;
      const depth=36.8+q.late*12.3, lane=2.43+q.late*.38;
      for(let u=.51,k=0;u<depth-.001;u+=4.03,k++){
        const v=Math.min(u+4.03,depth);
        const point=(z,d,h)=>grade(G+z+bend*d,side,d,h);
        const near=u<4?.058:.102;
        quad(point(-lane,u,near),point(lane,u,near),point(lane,v,.104),point(-lane,v,.104),j%3===1?0x78766d:0x7a776c,9,lane*2.,v-u);
        for(const f of [-1,1]){
          quad(point(f*lane,u,.108),point(f*lane,v,.108),point(f*(lane+.61),v,.196),point(f*(lane+.61),u,.192),0x8e8170,3,v-u,.61);
        }
        if(k%7===0)yield;
      }
      const u=localS(G), x=2.14+q.late*.72, sign=side;
      shadeGrid((r,v)=>grade(G+v*(lane+1.2),sign,x+r*.93,.123),.19,4,5);
      if((j%4===2||q.arrival>.84)&&!low)streetlamp(u+4.92,sign);
      if(q.late>.62&&((j%3===1&&side<0)||(j%4===0&&side>0))){
        // Former delivery track reuses the spur's own bend. It starts
        // outside the sidewalk and ends at the rear workshop platform.
        const P=(z,d,h)=>grade(G+z+bend*d,side,d,h);
        const lead=side<0?7.42:11.46;
        for(let i=0,d=lead;d<32;d+=2.91,i++){
          const t=Math.min(32,d+2.91);
          quad(P(-1.13,d,.112),P(1.32,d,.111),P(1.361,t,.112),P(-1.15,t,.112),0x777061,9,2.42,t-d);
          for(const f of [-1,1])beam(P(.721*f,d,.159),P(.728*f,t,.159),.038,0x85745e,4);
          const m=(d+t)*.5, y=P(0,m,.116);
          if(i%2===0)box(y,2.02,.046,.159,0x82745c,6,yaw(u)+Math.PI*.5);
        }
        const center=G+9.91,uC=localS(center),X=27.34;
        gantry(uC,side,true,X);
        const rail=grade(center,side,X+2.32,.091),A=yaw(uC);
        box(rail,3.87,.376,10.21,0x8d806f,3,A);
        box(add(rail,[0,.371,0]),4.01,.097,10.38,0xa19075,3,A);
        if(side<0){
          // A disused worker stop sits before the delivery opening. Its
          // silhouette is linked by the footpath to the rail platform.
          shelter(u+10.41,side);
          shadeGrid((r,v)=>grade(G+10.41+v*4.7-2.1,side,7.44+r*3.84,.135),.254,4,6);
        }
        const treeP=grade(center+11.3,side,X+8.61,.107);
        tree(treeP,6.21,random(q.key^0x32d5119b),0x7a8155,true,.81);
        yield;
      }
    }

    function* boundaryWall(a,b,side,end,style){
      const base=style===1?0x8c7964:style===2?0x8e8676:0x817866;
      for(let G=Math.max(a,start), k=0;G<Math.min(b,start+N)-.001;G+=3.6,k++){
        const H=Math.min(G+3.6,b,start+N),A=parcel(G,side),B=parcel(H,side);
        const wallAt=p=>p.toe+.51+end+p.tram*Math.max(0,7.18-p.toe-.51-end);
        const near=wallAt(A),far=wallAt(B);
        const damaged=(k+style*3)%11===6,h=damaged?.425:style===2?.81:.677,h0=damaged?.375:h-.035;
        const tint=damaged?0x82755e:base;
        quad(grade(G,side,near,.102),grade(H,side,far,.106),grade(H,side,far,h),grade(G,side,near,h0),tint,16,H-G,h-.1);
        quad(grade(G,side,near,h0),grade(H,side,far,h),grade(H,side,far+.49,h+.023),grade(G,side,near+.49,h0+.023),0x9b8c73,3,H-G,.49);
        quad(grade(G,side,near+.49,h0+.023),grade(H,side,far+.49,h+.023),grade(H,side,far+.49,.105),grade(G,side,near+.49,.101),tint,3,H-G,h-.075);
        if(k%5===1&&H-G>1.52){
          const u=localS((G+H)*.5), p=grade((G+H)*.5,side,(near+far)*.5+.17,.106);
          box(p,.576,h+.13,.544,base,3,yaw(u));
          box(add(p,[0,h+.13,0]),.683,.101,.681,0xa29379,3,yaw(u));
        }
        if(k%8===0)yield;
      }
    }
    for(const side of [-1,1]){
      for(const [G,j] of crossings)if(G>=start&&G<start+N)yield* gardenSpur(G,j,side);
      const D=hop;
      for(const [C,j] of crossings){
        const q=parcel(C+D*.52,side),core=q.late<.61&&q.arrival<.74, early=q.arrival>.47;
        const frontage=core?(j%3===0?8.44:7.25):early?7.94:9.69;
        const wallA=C+7.26, wallB=Math.min(C+D-9.63,b0-16.82), entry=C+(j%3===0?.46:.62)*D+side*3.4;
        const frontShift=core?0:1.48+1.2*q.late;
        const release=(q.green&&side>0)?8.73:((j+side)%5===2?3.59:0);
        yield* boundaryWall(wallA+release,entry-3.39,side,frontShift,j%3);
        yield* boundaryWall(entry+3.39,wallB-(q.green&&side<0?5.74:0),side,frontShift,(j+1)%3);
        if(entry>=start&&entry<start+N&&q.arrival<.72){
          // Asymmetric masonry returns make the landing an actual enclosed
          // threshold before the court, rather than striped geometry by a lawn.
          const G=entry+(side>0?3.62:-3.62), toe=parcel(G,side).toe+.57+frontShift;
          const end=Math.max(toe+1.23,frontage-.37), h=(j+side)%3===1?.78:.619;
          quad(grade(G,side,toe,.105),grade(G,side,end,.102),grade(G,side,end,h+.137),grade(G,side,toe,h),0x8b7d65,2,end-toe,h);
          quad(grade(G,side,toe,h),grade(G,side,end,h+.137),grade(G+.31,side,end,h+.14),grade(G+.31,side,toe,h+.003),0xa0937a,3,end-toe,.31);
        }
        if(entry>=start&&entry<start+N&&entry+6.1<b0){
          // The gate is physically connected to the recessed entrance, not a
          // bench or decoration stranded in the roadway.
          const toe=parcel(entry,side).toe,reach=frontage+2.95;
          for(let f=0;f<2;f++){
            const u=toe+(reach-toe)*f*.5,v=toe+(reach-toe)*(f+1)*.5;
            quad(grade(entry-3.48,side,u,.156),grade(entry+3.49,side,u,.156),grade(entry+2.91,side,v,.164),grade(entry-2.91,side,v,.164),0x98907d,9,6.3,v-u);
          }
          if(j%4===2)vehicle(localS(entry)+1.42,side*(streetWidth(localS(entry))+frontage+1.4),q.late>.6?1:0);
        }
        const plots=[
          [C+24.7+1.81*side+1.39*Math.sin(j*.97),0],
          [entry+(j%3===0?6.27:-14.3),1],
          [C+D-28.05-1.39*side+1.51*Math.sin(j*.73),2]
        ].sort((a,b)=>a[0]-b[0]);
        for(const [G,k] of plots){
          if(G<start||G>=start+N||open(G,side,true)||(side>0&&q.green&&k===0&&j%3!==2))continue;
          const u=localS(G), key=(q.key+17*k+31*j)>>>0, step=key%3;
          if(k===1&&q.green){
            // Occupied walls frame a wet allotment/grove, leaving the view
            // through to the next returned building instead of cutting it off.
            const R=streetWidth(u)+frontage+3.69,S=yaw(u);
            const treeP=grade(G,side,R-streetWidth(u)+.9,.118);
            if(core||early)tree(treeP,5.9+step*.69,random(key^0x53117),0x75824f,low||step!==1,.79);
            for(const f of [-1,1]){
              const p=grade(G+f*4.81,side,frontage+3.63,.121);
              box(p,2.46,.308,5.22,0x827960,3,S);
              box(add(p,[0,.302,0]),2.56,.047,5.42,0x776b52,9,S);
            }
            shadeGrid((r,v)=>grade(G+v*4.14-1.42,side,frontage+3.71+r*2.66,.121),.49,4,6);
          }else if(q.late>.62&&k!==0){
            const X=streetWidth(u)+frontage+6.71+(k===2?1.7:0);
            feederUtility(u,side*X,11.7+step*1.15,14.21+q.street*3.15,step,k===2);
          }else if(core&&k===0&&j%3!==1){
            yield* terraceBlock(u,side,18.7+step*1.51,10.36+q.street*1.51,12.19,step,
              ((j+side)%4===1),false,{edge:streetWidth(u)+frontage+(side>0?.78:0),floors:1});
          }else{
            const X=streetWidth(u)+frontage+5.53+(k===2?1.94:0);
            lowHouse(u,side*X,9.06+step*.65,12.13+(key%4)*1.15,false);
          }
          // Residential wings step up behind a side return. Their widths and
          // stair courts follow occupied lots, not independent skyline plots.
          if(k===0&&core&&(j+side)%3!==0&&((j%2===0)!==(side<0)||j%5===1)){
            const retreat=frontage+14.33+q.street*3.12;
            const z=G+6.21*side;
            for(let i=0;i<3;i++){
              const x=frontage+8.42+i*(retreat-frontage-2.09)*.333,y=frontage+8.42+(i+1)*(retreat-frontage-2.09)*.333;
              quad(grade(z-3.31,side,x,.132),grade(z+3.26,side,x,.132),grade(z+3.35,side,y,.133),grade(z-3.49,side,y,.131),0x8a8373,9,6.57,y-x);
            }
            lowHouse(u+5.61*side,side*(streetWidth(u)+retreat+2.06),8.82,10.17,false,side*(.49+.13*step));
          }
          if(k===2&&((q.late>.49)||(core&&(j+side)%5!==2)||j%3!==0)){
            const R=streetWidth(u)+frontage+(core?16.74:20.27)+q.street*4.81;
            const mass=core&&((j+side)%3===0||j%4===(side>0?0:2));
            if(core){
              const floors=mass&&j%5!==1?3:2;
              const curb=R-(mass?2.6:1.01);
              const offset=mass?side*3.81:side*2.16;
              yield* terraceBlock(u+offset,side,16.12+step*1.53,11.13+q.street*1.24,floors===3?19:14.8,(step+1)%4,mass&&j%4===1,false,{edge:curb,floors,far:true});
              shadeGrid((r,v)=>grade(G+offset+v*9.15-3.17,side,frontage+17.51+r*4.01,.139),.395,4,7);
            }else if(q.late>.49){
              warehouse(u+2.16,side*(R+2.31),12.68+step*1.67,16.02,3);
              if(!low&&j%4===1){
                const p=grade(G+12.74,side,frontage+15.03,.109);
                tree(p,6.21,random(key^0x2bd3718),0x737c54,true,.73);
              }
            }else{
              lowHouse(u+4.12,side*R,11.18,14.37,false,side*.184);
              if(q.arrival>.49&&side<0&&j%3===1)
                yield* terraceBlock(u-12.11,side,16.13,11.52,16.23,2,false,false,{edge:R+6.61,floors:2,far:true});
            }
          }
          if(core&&k===2&&q.street>.43){
            const p=grade(G+3.84*side,side,frontage+9.89,.109);
            tree(p,7.48,random(key^0x671fd1a),0x787b4f,low||q.green,.82);
            shadeGrid((r,v)=>grade(G+3.84*side-2.92+v*4.13,side,frontage+9.89+r*2.18,.135),.31,4,6);
          }
          yield;
        }
        if(C+4.58>=start&&C+4.58<start+N&&j%3===1){
          const g=C+4.58,u=localS(g),p=parcel(g,side);
          if(side>0||p.arrival<.78){
            const x=streetWidth(u)+p.toe+.2;
            shadeGrid((r,v)=>grade(g+v*2.80-1.7,side,x-streetWidth(u)+r*1.343,.172),.31,3,5);
            for(let j=0;j<(low?2:4);j++)
              shrub(grade(g+j*.94,side,x-streetWidth(u)+.43*Math.sin(j*.71),.15),.514+.098*j,random(p.key^j^0x78241),0x7c8456,low?3:6);
          }
        }
        yield;
      }
    }
    // The greenbelt's actual gutter rails continue across the seam, then
    // terminate at the old turning pocket without reaching the drive lane.
    const from=Math.max(start,a0),through=Math.min(endOfRail,start+N);
    if(from<through){
      yield* tramTracks(localS(from),localS(through),-1);
      const G0=Math.ceil(from/26.68)*26.68;
      for(let G=G0;G<through-2;G+=26.68)if(!junction(G,6.93)){tramPole(localS(G),-1);yield;}
    }
    if(endOfRail>=start&&endOfRail<start+N){
      const s=localS(endOfRail),side=-1,x=side*(W+4.51);
      for(const f of [-1,1])
        beam(st(s-.19,x+.696*f,.193),st(s+.91,x+.681*f,.851),.114,0x83715a,4);
      box(st(s+.852,x,.329),2.09,.526,.284,0x8b765d,4,yaw(s));
      box(st(s+.883,x,.796),2.24,.167,.312,0xa08b6d,3,yaw(s));
      shadeGrid((u,v)=>st(s+.88+v*2.29,x+u*1.23,.179),.46,4,5);
      yield;
    }
  }

  // Deterministically spaced intersections and parcels retain their identity at boundaries.
  const junctions=[];
  const streetWidth=u=>widthAt?.(u)??(zone.halfWidth+.24*noise(globalStart+u,917,zone.seed^5327)+.065*noise(globalStart+u,109,zone.seed^3521));
  const surf=(u,x)=>{
    const g=globalStart+u,w=streetWidth(u);
    return .035+.082*(1-Math.min(1,Math.abs(x/w))**2)*(1+.11*noise(g,97,8311));
  };
  function stripeCross(s){
    for(const f of [-1,1])for(let i=-5;i<=5;i++){
      if(r()<.12)continue;
      const x=i*streetWidth(s)*.1625, a=s+f*4.91,b=s+f*6.71;
      const at=(s,v)=>rt(s,v,surf(s,v)+.017);
      // Two strips match the mesh's metre-scale crown and contain little missing ends.
      for(let k=0;k<3;k++){
        if(k===2&&r()<.12)continue;
        const t=(b-a)*k/3,u=t+(b-a)/3;
        quad(at(a+t,x-.286),at(a+t,x+.263),at(a+u,x+.273),at(a+u,x-.281),0xa6a191,9,.546,.63);
      }
    }
  }
  yield* civilLayers(K,{road,ground,widthAt,start,length,low});
  if(isCanal(start)){
    yield* drawCanal(K,{road,ground,widthAt,start,length,low,seed,fabricTower,streetlamp,vehicle,lot,streetSign});
    yield* K.finish();return;
  }
  yield* streets(K,{road,ground,widthAt,start,length,low,seed},mode);
  if(usesCinematicCity(start)){
    if(index===0)streetSign(36,'东湾旧城','EAST BAY / 07');
    yield* buildCinematicCity({THREE:T,group,start,length,low,zone,road,ground,widthAt,batch:K});
    // Real stepped silhouettes behind the historic entry frontage. The two
    // sets of foundations stay out of one another's footprints.
    const skyline=[[54,-42.3,15.9,20.8,25.4,2],[91,-45.7,18.6,21.2,18.9,1],[114,-64.1,17.2,23.6,28.4,2],[151,-80.7,23.6,36.3,48.6,0],[222,-69.1,18.4,26.3,42.7,1],[96,42.1,16.3,22.6,28.9,1],[133,51.4,13.5,23.8,35.6,0],
      [180,-46.7,17.6,22.2,31.9,2],[221,48.2,16.4,24.1,33.5,1],[279,-51.8,15.1,20.6,36.3,0],
      [331,42.9,17.1,21.3,25.4,2],[411,45.1,15.4,20.1,29.1,0],[445,-48.5,15.7,23.4,33.3,2],
      [503,48.6,16.6,23.4,25.65,1],[555,-42.7,14.4,15.3,30.05,2],[655,43.7,14.8,20.4,23.2,1],
      [70030,44.1,16.1,24.6,28.4,2],[70090,-46.6,18.8,23.3,35.2,1],[70143,52.7,15.8,21.4,29.4,0],
      [70340,-45.1,17.9,22.8,26.9,1],[70436,47.9,14.1,20.2,31.4,2],[70679,47.5,14.9,21.7,33.5,0],
      [70903,-49.3,17.5,24.2,29.3,2]];
    for(const [g,x,w,d,h,i] of skyline){
      const u=g-start;if(u<0||u>=N)continue;
      fabricTower(u,x,st(u,x,-.19),w,d,h,i,g*.931,[0x809191,0xa0947e,0xa59a84][i],false,i);
      yield;
    }
    for(const [g,side,type] of [[45,1,'lamp'],[61,-1,'park'],[99,-1,'cross'],[102,1,'cross'],[117,1,'lamp'],
      [163,1,'car'],[187,-1,'lamp'],[220,1,'cross'],[241,-1,'lamp'],[272,1,'park'],[331,-1,'car'],
      [391,1,'lamp'],[435,1,'cross'],[476,-1,'park'],[537,1,'car'],[584,-1,'lamp'],[613,1,'park'],[681,-1,'lamp'],
      [70017,-1,'car'],[70033,1,'cross'],[70080,-1,'lamp'],[70155,1,'cross'],[70156,-1,'park'],[70281,1,'car'],
      [70391,1,'cross'],[70528,-1,'lamp'],[70577,1,'park'],[70688,1,'cross'],[70790,-1,'park'],[70831,1,'car']]){
      const u=g-start;if(u<6||u>N-5)continue;
      if(type==='lamp')streetlamp(u,side);
      else if(type==='car')vehicle(u,side*(widthAt(u)+2.63),0);
      else if(type==='park')park(u,side,false);
      else{zcross(u,side);if(side===1)stripeCross(u);}
      yield;
    }
    yield* K.finish();
    return;
  }
  if(mode.key==='market'&&start+N*.5>=30525&&start+N*.5<32070){
    yield* exchangeNeighborhood();
    yield* K.finish();
    return;
  }
  if(mode.key==='market'&&start+N*.5>=15340&&start+N*.5<16204){
    yield* repairNeighborhood();
    yield* K.finish();
    return;
  }
  if(mode.key==='feeder'&&start>=67200&&start<69888){
    yield* tramGardensDistrict();
    yield* K.finish();
    return;
  }
  if(mode.key==='green'){
    yield* greenNeighborhood();
    yield* K.finish();
    return;
  }
  if(index===0)streetSign(36,'东湾旧城','EAST BAY / 07');
  const period=mode.key==='tower'||mode.key==='station'?90:mode.key==='dock'?126:112;
  let bias=13+hash(seed^3158)%28;
  for(let s=bias;s<N-11;s+=period)if(s>12)junctions.push(s);
  if(mode.dense>.55){
    for(const s of junctions){stripeCross(s);yield;}
    for(const side of [-1,1]){
      let last=0;
      for(const s of junctions){yield* edging(side,last,s-5.15);yield* sideStreet(s,side);zcross(s,side);last=s+6.06;yield;}
      yield* edging(side,last,N);
    }
  }
  const fitCivic=mode.key==='tower'||mode.key==='station';
  const plots=fitCivic?[]:null,parked=fitCivic?[]:null;
  for(const side of [-1,1]){
    if(mode.key==='feeder')yield* verge(side,0,N);
    let prev=12;
    const it=mode.dense>.65?between(28,36):between(39,58);
    for(let s=10+between(0,12);s<N-12;s+=it+between(-5.2,5.2)){
      if(junctions.some(z=>Math.abs(z-s)<15))continue;
      const front=(index===0||mode.key==='feeder'||r()<mode.dense), width=between(12,27), depth=Math.min(it-5.4,between(15,27));
      const homely=mode.key==='feeder'||mode.key==='green';
      const wilt=mode.key==='ruin'&&((side<0&&Math.abs(start+s-60456)<30)||(side>0&&Math.abs(start+s-60518)<32));
      const toEnd=zone.length-start-s,exitGap=mode.key==='feeder'&&(toEnd<138||(side===-1&&toEnd<185&&toEnd>148));
      const industrialGap=wilt||exitGap||((mode.key==='dock'||mode.key==='depot')&&s>(mode.key==='depot'?74:97)&&s<161&&side===(index%2?-1:1));
      if(!industrialGap&&(front||homely&&r()<.61)&&s-prev>.32*it){
        const x=side*(W+8.9+width*.50+between(0,4.13)+(mode.dense<.60?0.9:0));
        if(fitCivic)plots.push({center:s,half:depth*.5+1.01,side,front:Math.abs(x)-width*.5-1.48});
        if(homely&&(mode.key==='feeder'||r()<.85)){
          lowHouse(s,x-side*(mode.key==='feeder'?3.92:0),Math.min(width,12.4),Math.min(depth,14.61),mode.key==='green');
          if(mode.key==='feeder'&&r()<.64)lowHouse(s-13.7,x+side*between(-1.27,6.05),between(6.61,9.4),between(7.52,11.44),true);
        }
        else if((mode.key==='dock'||mode.key==='depot')&&r()<.65)warehouse(s,x,Math.min(width,17.4),Math.min(depth,25.1),mode.key==='dock'?4:3);
        else lot(s,x,width,depth,between(mode.dense>.80?17:7,mode.key==='market'?mode.tall*.63:mode.tall),true,mode.key==='ruin'?'breach':null);
        yield;
        shade(st(s,x-side*width*.49,.159),4.1,depth*.71,.58,yaw(s));
        prev=s;
      }
      if(front||r()<.34){
        const w=between(17,36), d=between(14,29);
        if(mode.key==='feeder'&&r()<.82)lowHouse(s+between(-3,3),side*(W+21+w*.4+between(0,30)),Math.min(w,12.4),Math.min(d,16.1),true);
        else {
          const G=s+between(-3,3),x=side*(W+35+w*.4+between(0,54)),h=between(14,mode.tall*1.64+8.91);
          if(mode.key==='feeder'&&start+G>49490&&start+G<49728){
            // Preserve the neighboring houses' legacy random stream while
            // replacing isolated high far shells with clustered workshops.
            r();r();r();if(h>31)r();
            const finalX=side*(Math.abs(x)*.347+(side<0?29.81:31.23));
            feederUtility(G,finalX,Math.min(20.23,w*.662),Math.min(19.61,d*.81),side<0?1:0,true);
          }else lot(G,x,w,d,h,false);
        }
      }
      if(!low&&mode.dense>.75&&r()<.59)
        lot(s+between(-7,7),side*between(81,159),between(23,55),between(20,36),between(44,mode.tall*1.7+32),false);
      yield;
    }
    for(let s=17+between(0,16);s<N-16;s+=between(24,39)){
      if(junctions.some(z=>Math.abs(z-s)<10))continue;
      if(mode.dense>.55)streetlamp(s,side);
      const x=side*(W+between(3.29,5.9)), q=st(s+3.31,x,.157);
      if(r()<.55||mode.key==='green'){
        if(mode.dense>.6)box(add(q,[0,-.061,0]),1.56,.09,1.78,0x786e55,3);
        const h=between(4.4,8.71);
        tree(q,h,r,mode.tree,low);
        const Y=mode.dense>.55?.167:.122;
        shadeGrid((u,v)=>st(s+3.31+v*1.44,x+u*1.19,Y),.55,4,4);
        if(!low&&mode.dense>.55)shadeGrid((u,v)=>st(s-1.58+v*4.71,x-.63+u*1.94,Y-.003),.12,4,6);
      }
      if(r()<(mode.dense>.69?.44:.18)){
        const vx=side*(W+between(3.14,4.52));
        vehicle(s-5.06,vx,mode.key==='dock'?1:0);
        if(fitCivic)parked.push({center:s-5.06,side,outer:Math.abs(vx)+1.11});
      }
      yield;
    }
    const assetsAt=75+hash(seed^(31*side))%37;
    if(mode.key==='market')for(let s=144+side*13.3;s<N-13;s+=rng(39.7,63.82)){
      if(junctions.some(z=>Math.abs(z-s)<9))continue;
      marketStall(s,side);if(r()<.69)marketStall(s+5.1,side);yield;
    }
    if(N>206&&!junctions.some(z=>Math.abs(z-assetsAt)<10)){
      if(mode.key==='green')park(assetsAt,side,true);
      else if(mode.key==='market'){marketStall(assetsAt,side);marketStall(assetsAt+7.37,side);}
      else if(mode.key==='station')forecourt(assetsAt,side);
      else if(mode.key==='dock'||mode.key==='depot')containers(assetsAt,side);
      else if(mode.dense>.67)shelter(assetsAt,side);
      else park(assetsAt,side,false);
    }
    let weeds=0;
    for(let s=8;s<N-4;s+=between(8.3,19.4)){
      if(junctions.some(z=>Math.abs(z-s)<9))continue;
      const x=side*(W+between(.78,mode.key==='green'?7.41:2.94));
      shrub(st(s,x,.172),between(.26,.93),r,mode.tree,low?5:8);
      if(++weeds%6===0)yield;
    }
  }
  if(fitCivic){
    for(const j of junctions){
      const k=(hash(seed^Math.trunc(j*13.43))>>>0);
      if(k%4===1)continue;
      const u=j+(k%2===0?1:-1)*12.73;
      if(u<10||u>N-10)continue;
      const nearSide=k%7<3?-1:1,variant=k%3,h=variant===1?7.25:5.31;
      for(const side of [nearSide,-nearSide]){
        const initial=streetWidth(u)+4.71;
        let front=initial,limit=streetWidth(u)+(variant===2?14.67:13.69);
        // Clip the court to actual empty frontage and skip rather than
        // embedding a bench in an existing parking position or shop wing.
        for(const p of plots)if(p.side===side&&Math.abs(u-p.center)<p.half+h)limit=Math.min(limit,p.front);
        for(const p of parked)if(p.side===side&&Math.abs(u-p.center)<h+2.78)front=Math.max(front,p.outer+2.13);
        const width=Math.min(variant===2?8.14:7.49,(limit-front-.47)/.905);
        if(width<3.53)continue;
        yield* civicLanding(u,side,variant,{front,width});
        break;
      }
    }
  }
  if((mode.key==='dock'||mode.key==='depot')&&N>248){
    const side=index%2?-1:1, u=121+hash(seed^92035)%20;
    gantry(u,side,mode.key==='depot');yield;
    containers(u+19.59,side,1.19);yield;
    warehouse(u+47.11,side*(W+18.68),13.28,18.43,3);yield;
    if(index%4===0)streetSign(u-32,mode.key==='dock'?'东湾临港区':'环线检修段',mode.key==='dock'?'DOCKSIDE / TRANSFER':'DEPOT / SERVICE');
  }
  if(mode.key==='feeder'&&start<49596&&start+N>49486)
    yield* feederPlotLanes();
  if(zone.length-start-N<233){
    const zero=start-zone.length;
    yield* freightLink({K,ground,road,widthAt,from:Math.max(-233,zero),to:Math.min(0,zero+N),zero,low});
    const owned=d=>d>=zero&&d<zero+N;
    if(owned(-142)){streetSign(-142-zero,'西湾货运支线','WEST BAY / FREIGHT');yield;}
    if(owned(-113)){
      const u=-113-zero,x=-21.44;
      warehouse(u,x,11.71,15.81,3);gantry(u+8.91,-1,true);yield;
    }
    if(owned(-63)){
      const u=-63-zero,x=17.8,p=st(u,x,-.17),theta=yaw(u);
      box(p,8.36,.37,11.09,0x898171,3,theta);
      box(add(p,[0,.365,0]),7.91,4.18,10.73,0x9a876d,3,theta);
      box(add(p,[0,4.535,0]),8.71,.261,11.58,0x827461,4,theta);
      box(add(p,[-4.011,1.761,.19]),.149,1.031,3.133,0x50625d,10,theta);
      box(add(p,[-3.998,4.059,-.32]),.29,.194,.622,0xe0b77e,8,theta);
      shadeGrid((u0,v)=>st(u+v*7.1,x+u0*5.9,.049),.57,4,6);yield;
    }
    if(owned(-25)){
      const u=-25-zero,p=st(u,-13.31,.11);
      box(p,2.29,1.643,2.47,0x8e7c64,7,yaw(u));
      box(add(p,[0,1.631,0]),2.37,.148,2.58,0x8b806d,4,yaw(u));
      box(add(p,[.96,.872,-.039]),.137,.506,.909,0x546560,10,yaw(u));
      yield;
    }
  }
  if(mode.key==='ruin'){
    const center=60456-start, second=60518-start, warn=60404-start;
    if(warn>=0&&warn<N){streetSign(warn,'旧城西二街','OLD TOWN / WEST 02');yield;}
    if(center>=0&&center<N)yield* ruinedCorner(center,-1,0);
    if(second>=0&&second<N)yield* ruinedCorner(second,1,1);
  }
  for(const mark of spec.landmarks){
    if(mark.waypointOnly)continue;
    const u=mark.at-start;
    if(u>15&&u<N-15){
      const localmark=mark.label;
      streetSign(u-(localmark.includes('断桥')?12.3:1.25),localmark,localmark.includes('绿')?'EAST BAY GREENBELT':'EAST BAY / DISTRICT');
      if(localmark.includes('断桥')){bridge(u,true);yield;}
      else{
        if(localmark.includes('车站')||localmark.includes('总站')){bridge(u+10.6,false);yield;}
        const side=-1, station=st(u,side*17.9,.04);
        box(station,14.8,.153,21.65,0x978975,9,yaw(u));
        if(mode.key==='green'){park(u-7,side,true);park(u+13,side,true);}
        else if(localmark.includes('车站')||localmark.includes('总站'))terminal(u-4,side);
        else if(localmark.includes('港')){
          containers(u-19.4,side,1.96);yield;gantry(u+6.31,side,false);yield;
          warehouse(u+32.6,-26.94,14.37,23.11,4);
        }else {shelter(u-7,side);lot(u,-29.2,20,21.2,21,true);}
      }
    }
  }
  // Nearby source structures do not copy a fixed chunk interval, and landmark
  // topology is authored rather than random.
  if(mode.key==='station'&&index%9===4&&N>220)bridge(212,false);
  if(mode.key==='ruin'&&index%8===2&&N>202)bridge(179,true);
  yield* K.finish();
}

export function createEnvironment({THREE:T,scene,low,zone}){
  const shift=driftingDust(T,scene,low,zone.seed^0x42331,'city');
  function reveal(cameraZ,weight){
    // City material's exp² haze has <0.014% residual contrast by 1120m.
    // Drop only fully obscured prop batches; surface, signs and silhouettes
    // are untouched. Atmosphere transitions retain all neighboring props.
    for(const group of scene.children){
      if(!group.name.startsWith('section/city/'))continue;
      for(const mesh of group.children){
        if(mesh.name!=='city architecture and terrain props')continue;
        const bounds=mesh.geometry.boundingSphere;
        mesh.visible=!bounds||weight<.9995||Math.abs(group.position.z+bounds.center.z-cameraZ)-bounds.radius<1120;
      }
    }
  }
  return {update({s,time,rider,camera,weight}){
    const mode=districtAt(s);
    const dust=mode.key==='ruin'?.381:mode.key==='dock'?.296:mode.key==='depot'?.286:mode.key==='green'?.126:.201;
    setBreeze(time);shift(time,rider.position.y-.18,dust*weight);
    reveal(camera.position.z,weight);
  },dispose(){reveal(0,0);}};
}

