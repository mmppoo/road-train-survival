import {buildBrineTransferSlip} from './brine-transfer-slip.js';
import {buildRainSpillway} from './storm-spillway-lamp.js';
import {wind,choose,smooth} from './waterside-kit.js';
import {terrainContact} from './terrain-contact.js';

const nm=[0x62717a,0x7b6e67,0x505e69],brown=[0x676054,0x786f5c,0x6d6858,0x8b826a];

// The station already has an access apron and real retaining walls. This
// facade kit only rebuilds the hierarchy in front of the existing back wall.
export function stationWindows(ctx,b,u,side,k,cx,depth){
  const {THREE:T,road,widthAt,low}=ctx,style=k%3;
  const {box,line,rod,glow}=b;
  const origin=road(u,side*cx),x0=-3.34;
  const at=(x,y,z)=>origin.clone().add(new T.Vector3(side*x,y,-z));
  const bc=nm[style],steel=style===1?0x8d9b9f:style===2?0x7a929e:0x8c786c;
  const B=(x,y,z,a,h,d,c,r=null,m=0)=>box(at(x,y,z),a,h,d,c,r,m);
  const board=(z,j)=>B(x0-.196,.64-j*.089,z,.095,.079,depth+.07,
    choose(wind(k,j+231),[0x5c625f,0x706962,0x76716a,0x687374]));
  for(let j=0;j<(low?3:5);j++)board(0,j);
  B(x0-.32,.402,0,.38,.171,depth+.63,0x555860);
  B(x0-.253,2.976,0,.39,.149,depth+.23,bc);
  B(x0-.277,3.087,0,.31,.057,depth+.24,steel);
  B(x0-.24,3.529,0,.31,.11,depth+.84,0x414f5e);
  // Gutter and visible downspouts are close to the support apron, not floating
  // wall decals. The nearest angle catches their matte edging.
  for(const q of [-1,1]){
    const sideZ=q*(depth*.5-.17);
    line(at(x0-.35,3.53,sideZ),at(x0-.35,.36,sideZ+.10*q),.086,0x899393,'rod');
    line(at(x0-.35,.36,sideZ+.10*q),at(x0-.68,.227,sideZ+.16*q),.073,0x718292,'rod');
    B(x0-.265,1.66,sideZ,.242,2.37,.27,bc);
    line(at(x0+.26,2.957,sideZ-.61*q),at(x0-.21,2.314,sideZ-.61*q),.111,steel);
  }
  const bays=Math.ceil(depth/1.90),width=depth/bays;
  // Very dark pane on one or two shuttered bays; depth remains on the lit
  // ones. Mullions and sill face are modeled at different distances.
  for(let j=0;j<bays;j++){
    const z=-depth*.5+(j+.5)*width,seed=wind(k+j*.71,58);
    const warm=choose(seed,[0x936746,0xda9b61,0xe4b977,0xffc783,0xebaa77,0xa37d62]);
    const unlit=seed<.16||j===bays-1&&style===2;
    const inner=unlit?0x25353c:warm;
    B(x0+.912,1.19,z,.092,.57,width*.92,unlit?0x464b4b:0x807461);
    B(x0+.893,2.441,z,.083,.59,width*.92,inner,null,unlit?0:1);
    if(!unlit){
      B(x0+.853,2.467,z+.11*width,.046,.133,width*.51,0xffe1ad,null,1);
      if(!low&&j%3!==1){
        B(x0+.245,2.55,z-.06*width,.15,.068,width*.59,0xefbe83,null,1);
        B(x0-.067,2.322,z-.29*width,.028,.23,.12,0xab8d6c);
      }
    }
    B(x0-.067,1.528,z,.043,.057,width*.91,steel);
    B(x0-.099,2.384,z,.076,.06,width*.93,steel);
    for(const sideZ of [-.44,.44])B(x0-.075,1.897,z+sideZ*width,.119,1.783,.062,steel);
    B(x0-.1,1.898,z+.17*width,.19,1.81,.064,bc);
    if(!low){
      B(x0+.067,1.948,z-.16*width,.064,1.06,width*.252,unlit?0x3b4e56:0x53534d,null,2);
      B(x0-.111,.993,z,.116,.042,width*.90,0x969187);
    }
    if(j%3===1&&!unlit){
      B(x0-.106,2.87,z,.22,.123,.52,0x586c74);
      B(x0-.233,2.837,z,.069,.074,.317,0xf4c88a,null,1);
      glow(at(x0-.295,2.833,z),.71,0xffad64,.35,.67);
    }
  }
  // Frame the old island roof as an actual attached warren truss, with a
  // hanging junction box and pipe feeding the window side, not neon paint.
  const fore=6.92-cx, y=3.277;
  // Housing and arm share the exact sunken-Waylight source coordinates used
  // by the zone-authored air path. Not a glow detached from any fixture.
  const ls=-7.22,lp=(m,h)=>road(u+ls+m,side*7.6,h);
  line(lp(-.33,0),lp(-.33,4.31),.104,0x74848a,'rod');
  line(lp(-.33,4.31),lp(0,4.379),.075,0x7e8f94,'rod');
  box(lp(0,4.357),.63,.168,.361,0x3d4e56,[.14,0,-side*.14]);
  box(lp(0,4.281),.53,.054,.27,0xffcf96,[.14,0,-side*.14],1);
  glow(lp(0,4.265),1.36,0xffb36a,.58,.81);
  const edge=Math.max(...[-4.63,-2.20,0,2.2,4.29].map(z=>side*(road(u+z).x-origin.x)+widthAt(u+z)))+.37;
  const west=Math.max(edge,fore-1.84);
  B(west,y,-.17,.136,.223,8.92,0x71828b);
  B(fore+1.61,y,-.17,.136,.223,8.92,0x647985);
  for(const f of [-1,1]){
    const a=at(west,y,f*2.81),v=at(fore+.91,y-.42,f*2.81);
    line(a,v,.089,0x8594a0);
    line(at(fore+1.72,.84,f*2.78),at(fore+1.72,3.22,f*2.81),.061,0x4b626e,'rod');
    B(fore+1.79,1.87,f*2.78,.174,.29,.239,0x93988d);
  }
}

// Draw near buildings as piles, lower wall, depth pieces and a roof, with
// exact sampled toe contacts. The pad never alters the ground or route.
function place(ctx,b,station,side,offset,width,depth,kind){
  const {THREE:T,road,ground,anchor,group,length,low,start}=ctx;
  const u=station-start,c=road(u,side*offset),T0=terrainContact(group,ground);
  const pos=(x,z)=>c.clone().add(new T.Vector3(side*x,0,-z));
  const source=(x,z,h=0)=>{
    const p=pos(x,z),lat=p.x-road(u+z).x,pav=T0.sampleLocal(p.x,p.z,Math.sign(lat));
    return (Number.isFinite(pav)?pav:ground(u+z,lat).y)+h;
  };
  const q=[[-.42,-.40],[.42,-.40],[.42,.40],[-.42,.40],[0,0]];
  const levels=q.map(([x,z])=>source(x*width,z*depth));
  const surface=Math.max(...levels),water=-anchor.y;
  const base=Math.max(water+(kind==='rain'?1.68:kind==='wetland'?1.02:0.29),surface+(kind==='rain'?.41:kind==='wetland'?.36:.21));
  const p=(x,y,z)=>{const v=pos(x,z);v.y=base+y;return v;};
  const B=(x,y,z,w,h,d,col,r=null,m=0)=>b.box(p(x,y,z),w,h,d,col,r,m);
  const R=(x,y,z,w,h,d,col,r=null,m=0)=>b.rod(p(x,y,z),w,h,d,col,r,m);
  const rod=(a,c,w,col)=>b.line(p(...a),p(...c),w,col,'rod');
  const support=(x,z,w,colour,level=0)=>{
    const top=base+level,bottom=Math.min(top-.08,source(x,z,low?-.21:-.17)), a=p(x,0,z),e=p(x,level,z);
    a.y=bottom; b.line(a,e,w,colour);
    if(bottom>water-.12){const heel=a.clone();heel.y=bottom+.105;b.box(heel,1.56*w,.28,1.31*w,colour);}
  };
  q.forEach(([i,j])=>support(i*width,j*depth,kind==='rain'?.77:kind==='wetland'?.335:.38,
    kind==='rain'?0x596970:kind==='wetland'?0x66604f:0xa2a09a));
  roofFootShade(ctx,kind,width,depth,side,u,p,source,water,base);
  return {p,B,R,rod,source,support,water,base,width,depth,u,ctx};
}
// Project a soft local contact shape onto the real dry ground. No full-screen
// grade and no artificial black deck over the water/road. Uses a single
// short-lived mesh on only the authored building's owning chunk.
function roofFootShade(ctx,kind,W,D,side,u,p,groundAt,water,base){
  const {THREE:T,low,group,road,widthAt}=ctx,N=low?6:10,M=low?7:12;
  const verts=[],alpha=[],index=[];
  const xx=kind==='salt'?-.43*side:kind==='wetland'?-.54*side:-.37*side;
  const length=(kind==='salt'?1.23:kind==='wetland'?.83:.61)*W;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
    const a=i/N-.5,b=j/M-.5,zz=b*(D+length)+length*.23;
    const x=a*(W+length*.92)+xx*length*.55, v=p(x,0,zz),y=groundAt(x,zz);
    v.y=y+.026+.006*Math.sin(i+j);
    const away=smooth(widthAt(u+zz)+.11,widthAt(u+zz)+.62,Math.abs(v.x-road(u+zz).x));
    const spread=(1-smooth(.38,.54,Math.abs(a-.109*xx)))*(1-smooth(.38,.55,Math.abs(b)));
    const under=(1-smooth(W*.36,W*.59,Math.abs(x)))*(1-smooth(D*.425,D*.58,Math.abs(zz)));
    const waterMask=smooth(water+.021,water+.145,y);
    const faded=smooth(.03,.52,base-y)*(kind==='salt'?.77:.61)+.14;
    verts.push(v.x,v.y,v.z);alpha.push((.198*spread+.218*under)*away*waterMask*faded);
    if(i&&j){const k=j*(N+1)+i;index.push(k-N-2,k-N-1,k,k,k-1,k-N-2);}
  }
  const geo=new T.BufferGeometry(),mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide,
    vertexShader:`
      attribute float footprint; varying float w,fade;
      void main(){vec4 pos=modelViewMatrix*vec4(position,1.); w=footprint;
      fade=1.-smoothstep(62.,121.,-pos.z); gl_Position=projectionMatrix*pos;}
    `,fragmentShader:`
      varying float w,fade;
      void main(){float a=w*fade;if(a<.003)discard; gl_FragColor=vec4(.095,.116,.100,a);}
    `});
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('footprint',new T.Float32BufferAttribute(alpha,1));geo.setIndex(index);
  const m=new T.Mesh(geo,mat);m.name='built footing: short soft ground contact';m.renderOrder=1;group.add(m);
}
const stormPlaces=[
  [413,1,17.85,0],[1048,-1,19.82,1],[2274,1,22.64,0],
  [10359,1,19.55,1],[37285,-1,19.83,0],[56231,1,19.86,0],[78315,-1,22.54,1],[91314,-1,21.30,0]
];
function rainShed(ctx,b,s,side,x,k){
  const W=9.63-k*.81,D=22.14-k*7.12;
  const f=place(ctx,b,s,side,x,W,D,'rain'),{B,R,p,rod,support,base,source}=f,{low}=ctx;
  const h=5.74+k*.78,front=-W*.5, far=W*.5, z0=-D*.5, trim=k?0x657981:0x718d99;
  const slope=k?.19:.12;
  B(0,-.21,0,W+.82,.47,D+1.06,0x6f8190);
  B(0,-.019,0,W+.64,.096,D+.85,0x6d7e84);
  // Pump intake tower has a distinct narrow shape with crane lifting bracket
  // and tied roof structure; the front bay opens into a deep machine shadow.
  const roofAt=x=>h+Math.tan(slope)*(x-.19);
  const farH=roofAt(far-.11)+.018;
  B(far-.11,farH*.5,0,.228,farH,D,0x748992);
  B(-W*.177,h*.47,D*.43,W*.631,h*.94,D*.15,0x52636f);
  for(const t of [-1,1]){
    B(W*.13,h*.47,t*(D*.5-.10),W*.77,h*.94,.232,0x7c8a8b);
    for(let j=0;j<(low?4:8);j++){
      const px=-W*.39+(j+.5)*W*.88/(low?4:8),cap=roofAt(px);
      B(px,(h*.897+cap)*.5,t*(D*.5-.102),W*.88/(low?4:8)+.013,Math.max(.044,cap-h*.877),.192,j%3?0x7e8c91:0x899999);
      B(px,h*.364,t*(D*.5+.045),.097,h*.72,.116,trim);
    }
    for(let j=-1;j<=1;j++){
      if(t===1&&j===1)continue;
      const xx=W*.19+(j*.227*W);
      B(xx,h*.653,t*(D*.5+.035),W*.163,1.28,.19,0x858c83);
      B(xx,h*.658,t*(D*.5+.138),W*.149,1.11,.055,0x526b77,null,2);
      if(j===-1||j===1&&k)B(xx,h*.758,t*(D*.5+.163),W*.144,.105,.044,0xb9aa82,null,1);
      if(!low)B(xx,h*.647,t*(D*.5+.172),.055,1.097,.031,0x899899);
    }
  }
  for(let j=0;j<6;j++){
    const z=z0+D*(j+.5)/6,a=D/6;
    const deepBay=j===1||j===2;
    B(front+.069,h*.45,z+a*.43,.375,h*.94,.231,0x61737d);
    B(front+.136,h*.824,z,.38,.27,a+.024,0x829496);
    B(front+.257,h*.69,z,.18,1.21,a-.41,0x425963,null,2);
    const tint=choose(wind(s,j+79),[0x779095,0x839391,0x7f8d92,0x647b83,0x90a1a4]);
    if(!deepBay){
      B(front+.173,1.11,z,.173,2.21,a-.244,tint);
      for(let i=0;i<(low?3:7);i++)B(front+.071,.38+i*.263,z,.055,.039,a-.280,0x617985);
    }else{
      B(front+1.07,1.032,z,.275,1.99,a-.448,0x4b5f68);
      B(front+2.43,1.346,z-.24,.553,1.92,a*.77,0x465e65);
      B(front+.67,2.90,z-.26,.62,.115,1.15,0xe3ba77,null,1);
      b.glow(p(front+.68,2.84,z-.29),1.68,0xffac66,.64,.42);
    }
    B(front+.044,2.823,z,.20,.11,a+.011,0x788f98);
    if(j%2===0){
      support(front-.13,z,.401,0x566975,-.035);
      rod([front+.9,.11,z-a*.37],[front-1.51,-.465,z-a*.37],.14,0x6b8188);
    }
  }
  const tone=k?0x788990:0x8697a0;
  B(.19,h,0,W+.92,.186,D+1.05,tone,[0,0,side*slope]);
  B(front-1.41,3.39,-D*.119,3.21,.206,D*.76,0x677d86,[0,0,side*.061]);
  B(front-2.92,3.37,-D*.119,.112,.137,D*.79,0x8b9b9d);
  for(let z=-D*.5;z<D*.5;z+=low?.95:.53)
    B(.19,h+.117,z,W+.88,.053,.054,0x99a6a6,[0,0,side*slope]);
  for(const z of [-D*.34,D*.259]){
    const xx=front-1.66;
    rod([xx,0,z],[xx,3.293,z],.218,0x6f828e);
    rod([xx,2.57,z],[front-.70,3.29,z],.111,0x849a9e);
    R(far-1.91,h+.866,z,.488,1.72,.498,0x68808a);
    R(far-1.91,h+1.685,z,.61,.145,.605,0x84979c);
  }
  const boom=far-.93,top=h+2.64;
  B(boom,top,2.88,2.78,.36,5.82,0x778a92);
  B(boom,h+1.38,1.82,1.51,2.643,2.37,0x61747d);
  B(boom-.771,h+1.74,1.52,.087,.771,1.42,0x819ba8,null,2);
  rod([boom+1.02,h+.05,4.11],[boom+1.02,top,4.11],.071,0x758f97);
  B(boom+.28,top+.23,4.12,.226,.153,.212,0xd58173,null,1);
  // Intake pipe descends below its footing and passes through proper cradles.
  const p0=p(far-1.6,.12,-D*.19),p1=p(far-1.6,-.164,-D*.60),p2=p(far-1.6,-.80,-D*.91);
  p2.y=Math.min(p2.y,source(far-1.60,-D*.91)-.12);
  b.line(p0,p1,.383,0x687d86,'rod');b.line(p1,p2,.398,0x61757d,'rod');
  R(far-1.6,-.167,-D*.596,.61,.29,.61,0x6c858d,[Math.PI*.5,0,0]);
}

const saltPlaces=[
 [883,-1,12.51,0],[4554,1,13.82,1],[20206,-1,14.54,0],
 [26601,1,15.37,1],[44411,-1,15.5,0],[81041,1,15.15,1],[102343,-1,13.6,0]
];
function saltSurvey(ctx,b,s,side,x,k){
 const W=5.88+k*.68,D=10.14-k*.69,h=3.10+.42*k,{low}=ctx;
 const f=place(ctx,b,s,side,x,W,D,'salt'),{B,R,p,rod,support,source,base}=f;
 const front=-W*.5,far=W*.5,z0=-D*.5,trim=0x8b9290;
 const roofAt=x=>h+.071+Math.tan(.146)*(x-.052);
 B(0,-.13,0,W+.45,.25,D+.55,0xbcb9ac);
 const rim=roofAt(far-.05);
 B(far-.05,rim*.5,0,.11,rim,D,0xc1b9aa);
 for(const sideZ of [-1,1]){
  const z=sideZ*(D*.5-.089);
  // Corrugated end runs all the way up to the sloping rake so there is no
  // floating gap above the survey hut. Door jamb and salt apron are actual depth.
  const n=low?8:16;
  for(let i=0;i<n;i++){
   const x0=-W*.5+(i+.5)*W/n,top=roofAt(x0),skin=choose(wind(i,s+sideZ),[0xcec8b8,0xc6c2b3,0xd8d2c1,0xbbb7aa]);
   B(x0,top*.5,z,W/n+.011,top+.018,.211,skin);
   if(i%2===0||!low)B(x0,top*.501,z+sideZ*.119,.047,top*.982,.095,0xd5cfc0);
   if(i%4===1)B(x0,.15,z+sideZ*.121,W/n+.014,.207,.067,0xe9e5d6);
  }
  const rail=[sideZ<0?0x939b91:0xa1a59b,0xb3b1a1];
  B(W*.081,1.177,z+sideZ*.128,W*.358,2.38,.219,rail[0]);
  B(W*.079,1.271,z+sideZ*.251,W*.294,2.09,.053,0xa8b1a5);
  B(W*.155,1.148,z+sideZ*.287,.081,.36,.066,0x79786b);
  B(W*.081,2.337,z+sideZ*.285,W*.347,.112,.122,rail[1]);
  B(front+.447,h*.72,z+sideZ*.209,.66,.56,.085,0x798f93,null,2);
  B(front+.445,h*.777,z+sideZ*.145,.677,.081,.056,0x919e9b);
 }
 for(let i=0;i<6;i++){
  const z=z0+(i+.5)*D/6,m=D/6;
  const vent=i===1||i===4;
  B(front+.142,1.36,z+m*.45,.247,2.734,.113,0x9ca3a0);
  B(front+.121,2.473,z,.246,.168,m,trim);
  B(front+.166,.896,z,.121,1.761,m-.08,choose(wind(s,i+52),[0xcac3b2,0xd5cebd,0xaeaca3]));
  B(front+.297,1.785,z,.131,1.048,m-.146,vent?0x394e56:0x8d9c9b,null,2);
  if(vent)for(let j=0;j<4;j++)B(front+.232,1.532+j*.143,z,.091,.063,m-.193,0x848d83);
  else B(front+.187,1.832,z,.073,.86,.075,0xa4aaa1);
  if(i===0)B(front+.17,1.205,z,.131,.633,.605,0x8e7d68);
 }
 B(.052,h+.071,0,W+.57,.159,D+.68,0xb6bbba,[0,0,side*.146]);
 for(let z=-D*.5;z<D*.51;z+=low?.83:.43)B(.052,h+.182,z,W+.55,.051,.050,0xd1cfbf,[0,0,side*.146]);
 B(front-.94,2.71,-D*.099,2.17,.14,D*.71,0xa9b4b0);
 B(front-1.985,2.717,-D*.099,.116,.136,D*.735,0xc0c5c0);
 for(const z of [-D*.39,D*.23]){
  support(front-1.66,z,.23,0xa0a7a0);
  rod([front-1.662,0,z],[front-1.662,2.72,z],.208,0x929c98);
 }
 B(front-.418,.405,-D*.309,.909,.406,1.035,0xb5ab98);
 for(let j=0;j<4;j++){
  const q=front-.93-j*.218,a=p(q,.329-j*.069,-D*.309);
  if(a.y>source(q,-D*.309)+.049)b.box(a,.224,.115,1.044,0xc7c0ae);
 }
 R(far-.851,.763,2.65,.994,1.41,.96,0xb2ad9f);
 R(far-.851,1.47,2.65,.84,.138,.84,0xadb2a8);
 rod([far+.29,.212,2.65],[far+.29,-.52,-5.03],.215,0x878f8b);
 const A=far+.71;
 rod([A,.08,1.12],[A,h+1.288,1.12],.074,0x9b9e92);
 rod([A,h+1.11,.541],[A,h+1.13,1.73],.063,0xaca895);
 B(A,h+1.43,1.03,.167,.266,.104,0x949992);
 const near=front-1.69, ridge=[0xe7e2d6,0xdbd5ca,0xc7c4ba,0xeae6d9];
 for(let j=0;j<(low?12:26);j++){
  const xp=near+1.35*(wind(s,j+10)-.43),z=D*(wind(s,j+720)-.50),a=p(xp,0,z);
  a.y=source(xp,z);
  if(a.y<(-ctx.anchor.y)+.029)continue;
  const r=.11+.19*wind(s,j+81),h2=r*(.93+.73*wind(s,j+181));
  a.y+=h2*.32;
  b.add('crystal',a,r*.55,h2,r*.54,choose(wind(s,j),ridge),[.27,wind(s,j+91)*6.28,.258],2);
 }
}

const fenPlaces=[
 [1126,1,14.35,0],[3691,-1,14.54,1],[11036,-1,16.12,0],
 [22889,1,15.40,1],[47254,1,15.5,0],[68418,-1,15.13,1],[91742,1,15.79,0]
];
function fenBoathouse(ctx,b,s,side,x,k){
 const W=6.13+k*.73,D=12.63-k*1.34,h=3.54+.177*k,{low}=ctx;
 const f=place(ctx,b,s,side,x,W,D,'wetland'),{B,R,p,rod,support,base,source}=f;
 const trim=k?0x88958b:0x89978a,wood=k?0x8b8068:0x7c826f;
 const front=-W*.5,far=W*.5,z0=-D*.5;
 B(0,-.082,0,W+.31,.198,D+.66,0x766a53);
 B(0,.043,0,W+.16,.089,D+.383,wood);
 B(far-.101,h*.461,0,.172,h*.89,D,0x797965);
 for(const sign of [-1,1]){
  const z=sign*(D*.5-.115),r=sign<0?.17:-.14;
  B(W*.11,h*.455,z,W*.77,h*.89,.194,wood);
  for(let j=0;j<(low?6:12);j++){
   const y=.28+j*(low?.47:.245);
   B(W*.103,y,z+.111*sign,W*.75,.071,.081,choose(wind(s,j+sign),brown));
  }
  B(W*.023,h*.595,z+.097*sign,W*.34,1.29,.183,0x6b6e60);
  B(W*.019,h*.593,z+.195*sign,W*.292,1.14,.088,0x596f6a,null,2);
  B(W*.021,h*.619,z+.237*sign,.067,1.17,.050,trim);
  B(W*.023,h*.796,z+.208*sign,W*.36,.118,.124,0x999782);
 }
 for(let j=0;j<5;j++){
  const z=z0+(j+.5)*D/5,a=D/5,open=k===1?j===1||j===3:j===1;
  B(front+.087,1.63,z+a*.47,.236,3.13,.149,0x777863);
  B(front+.158,h-.349,z,.252,.21,a+.023,wood);
  B(front+.072,.504,z,.183,.98,a-.09,wood);
  if(!open){
   B(front+.187,1.771,z,.076,1.409,a-.222,0x697a6d,null,2);
   B(front+.118,2.124,z,.112,.076,a-.14,trim);
   B(front+.113,1.745,z+.237,.194,1.428,.058,trim);
   if(!low)B(front+.077,1.104,z,.151,.095,a-.112,0x9c9d84);
  }else{
   B(front+1.602,1.18,z,.133,2.31,a-.129,0x5b6153);
   B(front+1.07,2.52,z,.39,.07,.601,0xe0be85,null,1);
   b.glow(p(front+.95,2.45,z),.79,0xffbd76,.42,.61);
   B(front+.548,.746,z-.207,.928,.691,.660,0x887a59);
  }
  if(j%2===0){
   support(front-.211,z,.336,0x706650);
   support(far-.27,z,.365,0x6d614e);
  }
 }
 for(const f0 of [-1,1]){
  const rise=.97,run=W*.5+.426,len=Math.hypot(run,rise);
  const xx=f0*run*.5,y=h+rise*.46,R0=[0,0,-side*f0*Math.atan2(rise,run)];
  B(xx,y,0,len+.081,.122,D+.601,k?0x758983:0x65796f,R0);
  B(xx,y-.075,-D*.5-.251,len+.111,.198,.131,0x9d967f,R0);
  for(let j=0;j<(low?6:13);j++){
   const z=-D*.5+D*(j+.5)/(low?6:13);
   B(xx,y+.071,z,len,.055,.061,choose(wind(s,j+f0),[0x879689,0x97a68b,0x73897d]),R0);
  }
 }
 B(-.112,h+.993,0,.216,.133,D+.63,0x849488);
 // Side rakes close the actual end shape, retaining only natural ventilator gaps.
 for(const sgn of [-1,1]){
  const z=sgn*(D*.5-.14);
  for(let j=0;j<(low?6:10);j++){
   const n=low?6:10,x=-W*.5+(j+.5)*W/n;
   const roof=h+.97*(1.-Math.abs(x)/(W*.5+.426)),d0=h*.873;
   if((j===Math.floor(n*.47)||j===Math.floor(n*.53))&&sgn<0)continue;
   B(x,.5*(d0+roof),z,W/n+.011,Math.max(.05,roof-d0),.156,j%3===0?0x95927a:0x777b69);
  }
  B(-W*.055,h+.291,z+sgn*.089,W*.291,.293,.113,0x6c6f62);
  for(let j=0;j<4;j++)B(-W*.055,h+.208+j*.047,z+sgn*.157,W*.276,.032,.053,0x958d75);
 }
 // Low bench and plank causeway:
 const left=front-2.33;
 B(front-1.,-.032,0,2.11,.121,D*.83,0x82755a);
 for(let z=-D*.42;z<D*.41;z+=low?.51:.31)
  B(front-1.01,.057,z,2.10,.093,low?.492:.296,choose(wind(s,z),brown));
 for(const z of [-D*.40,.93,D*.39]){
  support(left+.25,z,.271,0x655f4e);
  rod([left+.25,.02,z],[left+.25,1.07,z],.141,0x706a54);
 }
 for(const z of [-D*.40,.93])
  rod([left+.25,.876,z],[left+.25,.866,z+3.19],.103,0x928567);
 // Cut access walk slants towards the road rather than a floating porch.
 for(let i=0;i<10;i++){
  const t=i/9,x0=left-.29-i*.297,z=-2.34-i*.239,v=p(x0,.119,z);
  const ground=source(x0,z)+.059;
  v.y=(base+.096)*(1.-t)+ground*t;
  b.box(v,.429,.117,1.51,choose(wind(s,i+83),brown),[.047,side*.532,.01]);
  if(i%3===0&&v.y-.05>ground){
   const toe=v.clone();toe.y=ground-.14;
   b.line(toe,v,.153,0x686454,'rod');
  }
 }
 const gauge=far+1.05, gz=-1.27;
 support(gauge,gz,.337,0x635c47);
 rod([gauge,.05,gz],[gauge,3.1,gz],.231,0x81775d);
 B(gauge-.167,1.677,gz,.123,2.787,.31,0xb7ae8b);
 for(let k=0;k<7;k++)B(gauge-.236,.61+k*.287,gz,.034,.054,.251,k%2?0x8f6856:0x676d5f);
}

export function deepenForecourts(ctx,b,kind){
 if(kind==='rain')buildRainSpillway(ctx,b);
 if(kind==='salt')buildBrineTransferSlip(ctx,b);
 const sites=kind==='rain'?stormPlaces:kind==='salt'?saltPlaces:fenPlaces;
 for(const [s,side,x,v] of sites){
  if(s<ctx.start||s>=ctx.start+ctx.length)continue;
  if(kind==='rain')rainShed(ctx,b,s,side,x,v);
  if(kind==='salt')saltSurvey(ctx,b,s,side,x,v);
  if(kind==='wetland')fenBoathouse(ctx,b,s,side,x,v);
 }
}
