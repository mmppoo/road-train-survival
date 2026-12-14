import {tideLandings} from './wetland-tidelands.js';
import {shallows} from './wetland-silt.js';
import {embankment,escarpment,terraceColor} from './wetland-relief.js';
import {floodCut,floodTint,fenRestoration} from './deep-wetland.js';
import {placeFenVeils} from './fen-local-veil.js';
import {wetlandCues} from './waterside-light-cues.js';
import {deepenForecourts} from './waterside-forecourts.js';
import {deepClimateSky} from './waterside-deep-sky.js';
import {blendTint,batch,each,markers,wind,choose,smooth,segmented,sign,floodEnvironment,channelMist,marshFlock} from './waterside-kit.js';

export const spec={id:'wetland',label:'芦海湿地',subtitle:'退水线与断开的木栈桥',length:108000,seed:1064219,
  halfWidth:4.54,curvature:.79,elevation:.083,baseElevation:3.23,roadStyle:[.46,.83,.54,.49],wetness:.55,waterLevel:0,terrainLight:1.09,fogDensity:.00126,sun:0xffe1ad,daylight:3.14,
  palette:{sky:0x91a5a4,horizon:0xd0c6a8,fog:0xacbcaf,ground:0x79873c,shoulder:0x998453,asphalt:0x756953,lane:0xe7cb7b},
  // Distances are the modeled features; approachKm leaves room to see them from the standard riding camera.
  landmarks:[
    {km:0,title:'芦海入口'}, {km:11.102,approachKm:10.968,title:'钟楼水巷'},
    {km:22.133,approachKm:22.051,title:'渡船断桥'}, {km:33.281,approachKm:33.213,title:'乌桕浅湾'},
    {km:45.271,approachKm:45.164,title:'水文测站'}, {km:56.375,approachKm:56.287,title:'弯岛鸟滩'},
    {km:68.228,approachKm:68.154,title:'潮水木屋'}, {km:79.218,approachKm:79.141,title:'无灯桩线'},
    {km:91.152,approachKm:91.032,title:'旧水车湾'}, {km:102.211,approachKm:102.139,title:'水鸟暮归'}
  ]
};
export function roadShape({s,nominal}){
  const scale=smooth(220,1750,s)*(.71+.29*Math.sin(s*.00171));
  return {...nominal,y:nominal.y+embankment(s),x:nominal.x+scale*(15.7*Math.sin(s*.00571)+12.4*Math.sin(s*.00845+.837))};
}
const stops=[118,11093,22130,33281,45236,56375,68228,79218,91124,102211];
const abs=Math.abs;
function verge(s,f){
  // A minor ditch meanders independently of the distant watercourse. Each
  // side has its own elevation and faded closures where the shoulder drains.
  const phase=f<0?2.6:-.74;
  const mid=10.55+1.68*Math.sin(s*.023+phase)+1.32*Math.cos(s*.052+phase*.51)+1.61*Math.sin(s*.0069+phase*.79);
  const span=2.91+.79*Math.sin(s*.041+phase)+.83*Math.cos(s*.0137-phase);
  const flow=.60+.24*Math.sin(s*.0218+phase*1.419)+.16*Math.cos(s*.0077+phase*.942);
  const wet=smooth(.28,.71,flow);
  return {mid,span,wet,phase};
}
const fenMemo=new Map();
function fenIsland(s,f){
  const key=3*s+(f+1)*.213;
  const known=fenMemo.get(key);
  if(known!==undefined)return known;
  if(fenMemo.size>1648)fenMemo.clear();
  let island=null;
  const offset=f>0?64.7:193.8,period=f>0?247.7:221.9;
  const i=Math.floor((s+offset)/period);
  for(let k=i-1;k<=i+1;k++){
    const at=k*period-offset+91.7*(wind(k,891+f*41)-.5);
    const r=65+71*wind(k,619+f*14),d=(s-at)/r;
    if(abs(d)>=1.0||wind(k,37+f*52)<.17)continue;
    const envelope=(1-smooth(.39,1.,abs(d)))*(.819+.31*Math.sin(d*2.94+f*1.31));
    const mid=64.8+52.7*wind(k,431+f*.71)+14.3*Math.sin(s*.0119+f*2.63);
    const span=(22.7+17*wind(k,76+f*48))*(.59+.41*(1.-d*d));
    const height=2.18+4.84*wind(k,17+f*61);
    if(!island||envelope>island.envelope)island={mid,span,height,envelope,seed:k};
  }
  fenMemo.set(key,island);
  return island;
}
function islandLedge(s,e,f){
  if(e<29||e>180)return 0;
  const isl=fenIsland(s,f);
  if(!isl)return 0;
  const d=abs(e-isl.mid)/isl.span;
  const tier=1-smooth(.47,1.29,d);
  const upper=1-smooth(.07,.658,d);
  const breech=.58+.42*Math.sin(s*.0321+f*1.69)**2;
  return isl.envelope*isl.height*(.60*tier+.40*upper)*breech;
}
// Floodplain shelves in one district, not a repeated object belt. The two
// banks fan out at different stations; open channels still reach the mirror.
const floodShelves=[
  [55296,-1,44,192,17,2.34,  1.6],
  [55583, 1,54,182,18,1.71, -2.2],
  [56018,-1,36,166,15,2.25,  2.7],
  [56112,-1,72,230,16,1.39, -2.1],
  [56082, 1,53,207,17,2.68, -1.3],
  [56570, 1,42,185,16,2.19,  1.9],
  [57034,-1,49,222,20,2.37, -2.9]
];
function floodShelf(s,edge,f){
  if(s<55035||s>57348||edge<20.8||edge>107)return null;
  let pick=null;
  for(let i=0;i<floodShelves.length;i++){
    const [at,side,center,reach,width,crest,swing]=floodShelves[i];
    if(side!==f||abs(s-at)>1.42*reach)continue;
    const t=(s-at)/reach,w=width*(.79+.21*(1-.63*Math.min(1.,t*t)));
    const axis=center+swing*(3.4*Math.sin(1.8*t)+1.3*Math.sin(4.8*t))+
      1.21*Math.sin(s*.0218+side*1.21);
    const signed=(edge-axis)/w;
    const r=Math.hypot(t*(t<0?.93:1.07),signed*(signed<0?1.09:.91));
    if(r>=1.40)continue;
    const feather=(1-smooth(.81,1.40,r))*smooth(20.8,26.5,edge);
    if(feather<.005)continue;
    // The toes are saturated silt at water level. Offset wet microcuts
    // lead around the rising peat tier, then around a genuinely dry cap.
    const scallop=Math.sin(s*.137+side*1.8)*.64+.36*Math.cos(s*.069-edge*.28+side*.61);
    const toe=.84*(1-smooth(.87,1.19,r));
    const berm=.91*(1-smooth(.52,.889,r));
    const crown=crest*(1-smooth(.17,.68,r));
    const notch=(.20+.059*scallop)*smooth(.68,.92,Math.abs(signed))*smooth(-.32,.81,scallop);
    const y=-.49+toe+berm+crown-notch;
    if(!pick)pick={site:i,feather,y,r,axis,signed,bend:scallop,weight:feather};
    else{
      const first=pick.weight,sum=first+feather;
      pick.y=(pick.y*first+y*feather)/sum;
      pick.bend=(pick.bend*first+scallop*feather)/sum;
      pick.feather=1-(1-pick.feather)*(1-feather);
      pick.weight=sum;
    }
  }
  return pick;
}
// Long tidal connections do not merely paint the generic ditch. Each lobe
// scoops the actual silt down to the same world water datum, with shallow
// reed benches and one open angle from the road. Kept away from 55.9/103.78
// holdouts and all cross-biome material/terrain transitions.
const ferryFens=[
  [1175,-1,150.,23.,19.3,.83], [1268,1,116.,36.,19.9,.36],
  [3785,1,139.,28.,20.1,.84], [11096,1,118.,33.,21.7,-.42],
  [47510,-1,126.,33.,18.3,.39], [68622,1,140.,40.,24.1,-.61]
];
function fenGlade(s,e,f){
  if(e<7.85||e>82)return null;
  let found=null;
  for(const [at,side,span,center,half,bend] of ferryFens){
    if(f!==side||Math.abs(s-at)>span*1.26)continue;
    const t=(s-at)/span;
    const far=center+(11.41*Math.sin(t*2.03)+5.33*Math.sin(t*4.39))*bend;
    const bar=.973-.23*Math.min(1.,t*t)+.09*Math.cos(t*3.23);
    const cross=(e-far)/(half*bar);
    const pinch=Math.hypot(t*(t<0?.883:1.07),cross*(cross>0?1.0:1.123));
    const foliation=.053*Math.sin(s*.103+e*.249)+.031*Math.cos(s*.079-e*.711);
    const along=1-smooth(.82,1.24,Math.abs(t));
    const rim=1-smooth(72.5,82,e);
    const weight=(1-smooth(.72,1.18,pinch+foliation))*smooth(7.85,13.52,e)*along*rim;
    if(weight<=.000001||found&&found.weight>weight)continue;
    // Crossings between pools are still shallow. A few flat dark submerged
    // bars make the water open to the oxbow instead of dropping into a trench.
    const mud=-.49-.39*(1-smooth(.24,.90,Math.abs(cross)))+
      .27*smooth(.43,.89,pinch)+.12*Math.sin(s*.076+e*.294);
    found={weight,mud,bank:smooth(.59,.98,pinch),cross};
  }
  return found;
}
export function terrainHeight({s,x,edge:e,base,noise:n}){
  const f=x<0?-1:1;
  const macro=n(s+f*199,778,77), n1=n(s+x*.44,196,71), n2=n(s-f*223+x*.273,411,229);
  const bank=Math.sin(s*.0031+f*1.56);
  const channelCenter=36.+20.5*macro+15*bank;
  const channel=(1-smooth(2.8,14+4*macro,Math.abs(e-channelCenter)));
  const fen=1.63+1.67*n(s+x*.81,214,88)+2.02*n(s+x*.909,425,170);
  const tussocks=(.54*n(s+x*1.26,18.3,395)+.36*n(s-x*.866,12.67,71))*(1-.52*channel);
  const distant=5.7*smooth(66,414,e)*smooth(.09,.56,n(s+x*.631,1171,78));
  const inner=1-smooth(15,38,e);
  const farLagoon=smooth(55,142,e)*smooth(-.49,.66,n(s+x*.58,331,339));
  const bar=66.+25*n(s+f*441,799,227)+21*Math.sin(s*.00167+f*1.58);
  const meanderBerm=(1-smooth(7.8,22.4,Math.abs(e-bar)))*smooth(-.44,.70,n(s+f*228,351,118))*2.91;
  const farIsles=2.92*smooth(49,141,e)*smooth(-.59,.41,n(s+x*.441,889,84))+
    1.34*smooth(40,89,e)*(1-smooth(133,228,e))*smooth(-.71,.38,n(s+x*1.15,238,670))+meanderBerm;
  const isle=islandLedge(s,e,f);
  const mean=fen+1.13*n1+1.99*n2-4.83*channel+tussocks+distant-.52*inner-2.6*farLagoon+farIsles+isle;
  const weir=1.01-smooth(4.76,19+4*macro,e);
  const ferryPocket=(f<0?1:0)*Math.max(1-smooth(13,68,Math.abs(s-22133)),1-smooth(12,57,Math.abs(s-62503)));
  const berth=(1-smooth(4.1,8.8,Math.abs(Math.abs(x)-18.9)))*ferryPocket;
  const v=verge(s,f);
  const bedCut=(1-smooth(v.span*.54,v.span+2.15,abs(e-v.mid)))*v.wet;
  const cradle=(.41+.31*n(s+x*.59,47.39,331))*smooth(1.4,3.22,e)*(1-smooth(3.61,7.74,e));
  const natural=.34*weir+(1-weir)*(mean-base)-.54*cradle;
  const viewingShelf=v.wet*smooth(2.9,7.61,e)*(1-smooth(v.mid-2.3,v.mid+.50,e));
  const bankShelf=natural*(1-viewingShelf)+(.59+.44*n(s+x*.81,79,688)-base)*viewingShelf;
  const bed=-.87-.72*v.wet+.24*n(s+f*86,63,255)-base;
  let cut=bankShelf*(1-bedCut)+bed*bedCut;
  const washed=floodShelf(s,e,f);
  if(washed){
    const incised=washed.y+.18*n(s+x*.127,18.42,552)+.09*n(s-x*.672,8.17,852);
    cut=cut*(1-washed.feather)+(incised-base)*washed.feather;
  }
  if(f>0&&s>55982&&s<56314&&e>22.2&&e<55.4){
    const along=smooth(55982,56047,s)*(1-smooth(56243,56314,s));
    const bend=36.84+5.09*Math.sin((s-56015)*.0128)+1.38*Math.sin(s*.043);
    const runnel=(1-smooth(3.12,9.11,abs(e-bend)))*along;
    cut=cut*(1-runnel)+(-.68+.11*n(s+x*.67,26.5,592)-base)*runnel;
  }
  const braid=fenGlade(s,e,f);
  if(braid)cut=cut*(1-braid.weight)+(braid.mud-base)*braid.weight;
  return escarpment(s,e,f,base,floodCut(s,e,f,base,cut))*(1-berth)+(-1.94-base)*berth;
}
export function terrainColor({s,x,edge:e}){
  const fen=.45+.30*Math.sin(s*.0192+x*.312)+.25*Math.cos(s*.00917-x*.329);
  const pale=.54+.29*Math.sin(s*.0091+x*.117)+.17*Math.sin(s*.039+x*.714);
  const moss=blendTint(0x566449,0x86925e,fen);
  const f=x<0?-1:1,m=verge(s,f);
  const damp=blendTint(0x565542,0x777661,pale);
  const gravel=blendTint(0x777469,0x92917a,pale);
  const ditch=(1-smooth(m.span*.54,m.span+2.78,Math.abs(e-m.mid)))*m.wet;
  const base=blendTint(gravel,blendTint(damp,moss,smooth(.21,.79,fen)),smooth(.5,5.6,e));
  const tide=islandLedge(s,e,f);
  const isle=smooth(.19,2.58,tide)*(.56+.44*fen);
  const grass=blendTint(0x58694f,0x7a9059,pale);
  const slope=blendTint(0x7e785d,grass,smooth(.49,2.8,tide));
  let colour=blendTint(blendTint(base,blendTint(0x534c42,0x777461,pale),ditch*.84),slope,isle);
  const bank=floodShelf(s,e,f);
  if(bank){
    const grain=.53+.24*Math.sin(s*.084+x*.31)+.23*Math.sin(x*.741-s*.019);
    const moisture=smooth(.11,1.35,bank.y+.09*bank.bend);
    const peat=blendTint(0x574d3d,0x887a5c,grain);
    const newGrass=blendTint(0x657452,0x879364,pale);
    const crust=blendTint(0x79735e,0xa49672,grain*.64+.36*fen);
    colour=blendTint(colour,blendTint(blendTint(peat,crust,moisture),newGrass,smooth(.62,2.56,bank.y)),bank.feather*.94);
  }
  const braid=fenGlade(s,e,f);
  if(braid){
    const sheen=.42+.30*Math.sin(s*.113+x*.71)+.19*Math.cos(s*.054-x*.81);
    const mud=blendTint(0x4d5347,0x7c765d,sheen);
    const silt=blendTint(0x66735b,0x9a8c67,.24+.60*pale);
    colour=blendTint(colour,blendTint(mud,silt,braid.bank),braid.weight*.82);
  }
  return terraceColor(s,e,f,floodTint(s,e,f,colour));
}
// The old blanket ground clutter obscured the banks and placed shrubs on the
// new jetties. This chapter supplies both its own verge and mid-distance layers.
export const keepAtlasLegacy=()=>false;
export function* buildSection(ctx){
  const {THREE:T,start,length,road,ground,anchor,low}=ctx,b=batch(ctx),{box,rod,line}=b;
  const water=-anchor.y,W=spec.halfWidth;
  shallows(ctx);yield;
  yield* fenRestoration(ctx);
  yield* tideLandings(ctx);
  const post=[0x8e7b63,0x776b5c,0x77725f,0xa09173,0x5c625b];
  function at(u,x,y){const p=road(u,x);p.y=water+y;return p}
  each(start,length,19,12,(u,k,s)=>{
    const f=k%6===0?1:-1,x=f*(W+.659);
    const p=ground(u,x,.449),r=[.07*Math.sin(s*.137),0,.09*Math.cos(s*.36)];
    box(p,.135,.893,.132,choose(wind(k,13),post),r);
    const v=p.clone().add(new T.Vector3(0,.324,.069));
    box(v,.137,.155,.061,0xbe9e61,r);
    if(k%6===1){
      for(let j=0;j<5;j++)box(p.clone().add(new T.Vector3(0,-.25+j*.119,.08)),.103,.032,.033,j%2===0?0x9f6f4c:0xada185,r);
    }
    if(wind(Math.floor(k/8),13)>.69&&k%8!==7){
      const end=ground(u+19,x,.559);line(p.clone().add(new T.Vector3(0,.17,0)),end,.08,0x85755d);
      for(let j=0;j<4;j++)box(p.clone().lerp(end,(j+1)/5).add(new T.Vector3(0,.088,0)),.083,.17,.069,0xa39372);
    }
  });
  function dock(u,f,k,tiller){
    const x0=W+3.45;const p=(x,y,z)=>at(u+z,f*(x0+x),y);
    const end=12+14*wind(k,26),a=wind(k,73),height=1.27+.62*a,zShift=a*4.18;
    const slant=(x)=>-x*(.239+.13*a);
    for(let x=.5;x<end;x+=.375){
      if(x>end*.61&&wind(Math.floor(x*20),k)<.17)continue;
      const z=slant(x);
      box(p(x,height,z),.345,.115,2.33+.25*wind(x,k),choose(wind(x,k),post),[.07*wind(x,k),.18,-.06*wind(x,k)]);
    }
    for(let x=.5;x<end;x+=2.63){
      const y=x/end>.70&&tiller?.948:height;
      for(const side of [-1,1]){
        const z=slant(x)+side*1.075;
        line(p(x,-1.49,z),p(x,y+.74,z),.18,choose(wind(x,k),post),'rod');
        if(x<end*.74&&wind(x,k)>.25){
          line(p(x,y+.65,z),p(x+2.38,y+.61,slant(x+2.38)+side*1.075),.074,0x9a8c70);
        }
      }
      line(p(x,height-.14,slant(x)-1.24),p(x,height-.14,slant(x)+1.21),.179,0x685c4c);
    }
    for(const side of [-1,1]){
      line(p(0,height-.24,side*.969),p(end-.54,height-.25,slant(end-.54)+side*.969),.179,0x685c4c);
    }
    for(let j=0;j<7;j++){
      const x=end+1.26+j*.398,z=slant(x)+j*.121;
      const y=-.14+.212*wind(j,k);
      box(p(x,y,z),.25,.109,2.72,choose(wind(j,k),post),[.22*wind(j,7),j*.08,.24*wind(j,10)]);
    }
    const lamp=p(end*.573,height+.994,slant(end*.573)-1.12);
    box(lamp,.154,.271,.14,0x74766a);
    box(lamp.clone().add(new T.Vector3(0,-.048,.063)),.129,.093,.072,0xdca16c,null,1);
  }
  function house(u,f,k){
    const dx=19.6+wind(k,7)*16.17;
    const p=(x,h,z)=>at(u+z,f*(dx+x),h);
    const ww=6.73,d=8.61+(k%3)*.92,h=1.77+wind(k,18)*.83,c=[0x877d67,0x877861,0x956c58][k%3];
    for(const x of [-3.08,3.08])for(const z of [-4.21,-1.39,1.39,4.21]){
      line(p(x,-1.35,z),p(x,h,z),.237,0x685d4c,'rod');
      if(z<4.2)line(p(x,.391,z),p(x,h-.086,z+2.32),.127,0x726a5c);
    }
    box(p(0,h,0),ww+.71,.186,d+.72,0x938877);
    const ruin=k%5===4;
    if(!ruin)box(p(0,h+1.55,0),ww,3.1,d,c);
    else{
      box(p(0,h+.377,0),ww,.715,d,c);
      box(p(0,h+1.61,d*.415),ww,2.36,.54,c);
      for(const x of [-3.1,3.1])for(const z of [-4.14,-1.42,1.344,4.29]){
        const rise=z>1.2?3.13:1.98+wind(z,k)*.93;
        line(p(x,h-.08,z),p(x+.17,h+rise,z-.21),.191,0x817769);
        if(z>1.2)box(p(x,h+2.44,z),.184,.14,2.61,0x9c907d);
      }
    }
    for(const t of [-1,1]){
      for(let y=.121;y<3.11;y+=.251){
        const width=ruin&&y>.9?d*.47:d+.118;
        box(p(t*(ww*.5+.061),h+y,ruin&&y>.9?d*.26:0),.105,.199,width,choose(wind(y,k),post));
      }
      const angle=.36;
      box(p(t*1.909,h+3.92,ruin?d*.251:0),4.071,.149,ruin?d*.56:d+.95,0x718279,[0,0,-f*t*angle]);
      for(let z=-d*.53;z<d*.525;z+=low?1.18:.773){
        if(!ruin||z>-.58)box(p(t*1.909,h+4.02,z),4.071,.061,.077,0x98a28e,[0,0,-f*t*angle]);
      }
      for(const z of (ruin?[2.49]:[-2.49,2.49])){
        box(p(t*(ww*.5+.153),h+1.644,z),.103,1.1,1.26,0x635e56);
        box(p(t*(ww*.5+.221),h+1.644,z),.045,.941,1.09,k%2===0?0xae9263:0x959e86,null,k%2===0?1:0);
        box(p(t*(ww*.5+.255),h+1.644,z),.056,.051,1.124,0x544f43);
        box(p(t*(ww*.5+.265),h+1.644,z),.056,1.03,.064,0x544f43);
      }
    }
    box(p(0,h+1.272,-d*.511),.988,2.24,.096,0x616451);
    box(p(1.87,h+4.6,-2.56),.573,1.28,.486,0x877a68);
    box(p(1.87,h+5.231,-2.56),.646,.139,.578,0x988d7a);
    for(let j=0;j<9;j++){
      const y=h-.19-j*.18,z=-d*.52-.4-j*.284;
      box(p(0,y,z),1.29,.123,.272,0x887d67);
    }
  }
  for(const [k,s]of stops.entries()){
    if(s<start||s>=start+length)continue;
    const u=s-start,f=k%2?1:-1;
    dock(u,f,k,k%2===0);if(k%3!==2)house(u+7.12,f,k);
    const xyz=ground(u-18,f*(W+.81),1.02);
    box(xyz,.148,1.9,.156,0x817661);xyz.y+=.59;xyz.z+=.084;
    box(xyz,1.551,.57,.164,0x7d7f60);xyz.z+=.09;
    sign(ctx,xyz,'FLOOD LINE','MOOR '+(k+1),1.49,.535,'#ddd2a3','#656c55');
  }
  markers(start,length,3793,445,620,56,(u,k)=>{
    if(k>=0&&wind(k,192)>.54)house(u,k%2?-1:1,k);
  });
  yield;
  // A water-control mill and the abandoned bell tower stand across wooded
  // channels. Their base is submerged, while the upper geometry stays light.
  for(const [s,k]of [[11102,0],[45271,1],[91152,2]]){
    if(s<start||s>=start+length)continue;
    const u=s-start,f=k%2?-1:1,dx=21.51+6.77*wind(k,88);
    const p=(x,y,z)=>at(u+z,f*(dx+x),y);
    const B=(x,y,z,a,b,c,t,r=null,glow=0)=>box(p(x,y,z),a,b,c,t,r,glow);
    B(0,.79,0,12.16,1.29,13.83,0x888b6f);
    const width=k===0?5.6:7.81,L=k===0?5.97:10.79,h=k===0?10.66:4.91;
    B(0,.278+h*.5,0,width,h,L,k===0?0x93887a:0x898267);
    for(const side of [-1,1]){
      for(let y=.71;y<h+.097;y+=(low?.63:.43)){
        const tint=choose(wind(y,k),[0x939179,0x8b8a74,0x9a8e71,0x9d9278]);
        B(side*(width*.503),y,0,.103,.07,L+.049,tint);
        B(0,y,side*(L*.502),width+.021,.071,.102,tint);
      }
      const stroke=side*(width*.461);
      B(stroke,1.99,-L*.503,.224,3.71,.171,0x978d71);
      B(stroke,1.99,L*.504,.224,3.71,.171,0x978d71);
      const angle=k===0?.534:.383;
      B(side*(width*.251),h+1.36,0,width*.61,.191,L+.48,0x6a7769,[0,0,-f*side*angle]);
      for(let j=-L*.51;j<L*.51;j+=.464){
        B(side*(width*.251),h+1.47,j,width*.621,.061,.093,0x86957a,[0,0,-f*side*angle]);
      }
      if(k===0){
        B(side*1.474,h-1.6,-L*.501,1.09,2.67,.127,0x5d6153);
        B(side*1.474,h-1.6,-L*.522,.975,.21,.121,0x968b72);
        B(side*(width*.509),h-1.68,side*1.208,.102,2.72,1.089,0x596254);
      }else{
        B(side*(width*.51),2.67,.916,.17,1.481,1.71,0x68786a);
        B(side*(width*.524),2.67,.916,.071,1.278,1.512,0xab9d71,null,1);
        B(side*(width*.535),2.67,.916,.077,.071,1.512,0x717b61);
        B(side*(width*.535),2.67,.916,.082,1.278,.082,0x717b61);
      }
    }
    if(k===0){
      rod(p(0,13.857,-.042),.166,4.26,.166,0x70796b);
      const bracket=p(0,10.71,-L*.617);
      line(bracket.clone().add(new T.Vector3(-2.71,0,0)),bracket.clone().add(new T.Vector3(2.71,0,0)),.22,0x707a69);
      const bell=bracket.clone().add(new T.Vector3(0,-1.07,.05));
      b.add('tip',bell,1.25,1.39,1.25,0xa98e5c);
    }else{
      const center=p(-width*.5-.193,2.53,-1.71), D=5.35+(k===2?1.48:0);
      // Two physically separated wheel rings, blades and wet track on each.
      for(const side of [-1,1]){
        const a=center.clone().add(new T.Vector3(side*.5,0,0)),pos=(d,r)=>a.clone().add(new T.Vector3(0,Math.sin(d)*r,Math.cos(d)*r));
        const N=low?14:23;
        for(let j=0;j<N;j++){
          const r=D*.5,d=Math.PI*2*j/N,dd=Math.PI*2*(j+1)/N;
          line(pos(d,r),pos(dd,r),.142,0x8a795d,'rod');
          if(j%3===0)line(a,pos(d,r),.132,0x756b51);
          box(pos(d*.998,r+.051).add(new T.Vector3(-side*.48,0,0)),1.03,.108,.39,0x8b7658,[d,0,0]);
        }
      }
      line(center.clone().add(new T.Vector3(-1.11,0,0)),center.clone().add(new T.Vector3(1.91,0,0)),.33,0x737e65,'rod');
    }
  }
  yield;
  // A grounded river ferry with tapered timber hull, weathered inset glass,
  // benches and a tilted canopy hull. Mooring line lands on real quay piles.
  for(const [p0,k]of [[22133,0],[62503,1]]){
    if(p0<start||p0>=start+length)continue;
    const u=p0-start,x=-18.9,L=14.42,W2=3.18,rot=.149*(k%2===0?-1:1);
    const center=at(u,x,.415);
    const v=(x,y,z)=>center.clone().add(new T.Vector3(x*Math.cos(rot)+z*Math.sin(rot),y,-z*Math.cos(rot)+x*Math.sin(rot)));
    const C=(a,y,z,w,h,l,c)=>box(v(a,y,z),w,h,l,c,[0,rot,.031]);
    const beam=(a,b,c,d,e,f,g,col,type='box')=>line(v(a,b,c),v(d,e,f),g,col,type);
    const hull=new T.MeshPhongMaterial({color:0x938568,side:T.DoubleSide,shininess:18,specular:0x424746});
    segmented(ctx,(a,step)=>{
      const n=(step/L-.5)*2, q=Math.PI*a, fore=(1-smooth(.51,1,n))*(1-.45*smooth(.63,1,-n));
      return v(Math.cos(q)*W2*fore,.692-.881*Math.sin(q)+.162*Math.abs(n),n*L*.5);
    },L,low?17:25,low?12:18,hull);
    // Weathered deck runs from transom to tapered receiving end.
    for(let z=-6.39;z<5.63;z+=.327){
      const fore=1-smooth(3.56,7.34,z);
      C(0,.709,z,5.97*fore,.129,.315,choose(wind(z,k),post));
    }
    C(0,.24,-7.064,3.43,.684,.127,0x716650);
    for(const side of [-1,1]){
      beam(side*2.25,.842,-6.37,side*3.18,.842,-.9,.124,0x8d8267);
      beam(side*3.18,.842,-.91,side*2.57,.824,4.1,.124,0x9a8c6e);
      beam(side*2.56,.824,4.1,side*.51,1.04,6.89,.109,0x9a8c6e);
      for(const j of [-4.22,-1.6,1.12,3.26]){
        const x1=side*(Math.abs(j)>3?2.65:2.94);
        C(x1,1.20,j,.094,.891,.103,0xa19677);
        if(j===-1.6 || j===1.12)C(x1*.69,1.014,j,1.51,.125,.571,0x8d7e60);
      }
      beam(side*2.65,1.65,-4.27,side*2.65,1.65,3.31,.067,0xa5967e,'rod');
    }
    for(const xx of [-1.27,1.27])for(const zz of [-3.43,-.07]){
      C(xx,1.889,zz,.123,2.23,.143,0x757a62);
    }
    C(0,3.029,-1.69,3.119,.18,4.31,0x7d8e76);
    for(let j=-3;j<=3;j++)C(j*.44,3.128,-1.69,.055,.055,4.35,0x9eaa91);
    C(-1.11,2.06,-3.48,.791,1.63,.24,0x716d54);
    C(-1.06,2.431,-3.621,.622,.569,.07,0x8b9b86);
    C(-.93,1.516,-3.86,1.149,.796,.361,0x8d8265);
    rod(v(-1.08,2.027,-4.108),.102,.347,.106,0x8d8e70);
    const a=v(1.21,.963,5.01),b=at(u-5.57,x+7.89,1.527),mid=a.clone().lerp(b,.51);mid.y-=.28;
    line(a,mid,.041,0x696650,'rod');line(mid,b,.041,0x696650,'rod');
    line(at(u-5.57,x+7.89,-1.34),b,.241,0x80745e,'rod');
  }
  yield;
  deepenForecourts(ctx,b,'wetland');
  placeFenVeils(ctx);
  yield;
  b.finish();
}
export function lightPaths(ctx){wetlandCues(ctx);}
export function createEnvironment(env){
  const sky=deepClimateSky(env,'wetland');
  const birds=marshFlock(env);
  const mist=channelMist(env,{amount:1.13,hue:0xb9c6aa,depth:43});
  const water=floodEnvironment(env,{road:false,rain:false,brackish:"entry",tint:0x386e70,roughness:.37,mineral:-.31,skyReflect:0x9dbfd0});
  return {overrideSky:true,roadMaterial:water.roadMaterial,update(frame){
    sky.update(frame);birds.update(frame);mist.update(frame);water.update(frame);
  },dispose(){sky.dispose();water.dispose();mist.dispose();birds.dispose();}};
}
