import {tiltedShelf} from './wasteland-strike.js';
import {ravine,mouth} from './wasteland-basin.js';
import {saltLineGeology} from './deep-wasteland.js';
import {roadsideWorks} from './deep-wasteland-works.js';
import {spatialFormation} from '../spatial-formation.js';
import {splitInterchange,aridSky,windReach,weatherClock,scatteringSlots,deckShade,giveAridLight,fallbackShafts,ordinaryRelief} from './arid-cinema.js';
import {clamp,lerp,ease,mixGround,part,varying,frame,meshBatch,profileRock,textureSigns,signPanel,weatheredFence,parkedTruck,railTower,alertPost,fitShoulder} from './arid-models.js';
export const spec={id:'wasteland',label:'赤沙废土',subtitle:'盐湖旧道 · 从断垣峡谷开进无人的盐原',length:108000,seed:8837291,halfWidth:4.73,curvature:.98,elevation:.77,baseElevation:61,wetness:.02,keyLight:[.24,.133,-.962],sun:0xffd19f,daylight:3.19,fogDensity:.00141,
 palette:{sky:0x686178,horizon:0xed9c62,fog:0xc4a79f,ground:0xad805e,shoulder:0xa98262,asphalt:0x4d4447,lane:0xe6bf83}};
const TAU=Math.PI*2;
export const regions=[
 [0,'红门谷',1.21,0,1800],[9200,'断轨货栈',.76,.12,1800],[20600,'干河谷',1.43,.07,1700],[32300,'镜盐原',.19,1,2800],[44100,'页岩阶地',.85,.33,2420],
 [55500,'末班汽车旅馆',.58,.1,1980],[64800,'旧采石场',.94,.03,2300],[75800,'裂风山口',1.53,.05,1550],[87400,'扇丘荒地',.78,.19,1960],[98200,'西侧中继站',.63,.27,2200]
];
const sandstones=[
 [0x9f5948,0xa86b54,0x9f5c4a,0xab745a,0xa26146,0x94604d,0xa56c55,0x94604d,0xa46752],
 [0x7e6457,0x9d795e,0xb08a65,0xa1816d,0x90706a,0xa28068,0x947159],
 [0x9a553a,0xb17355,0xaa7054,0xa66b53,0x8a625c,0xc38562,0xa4644c,0xb07a68],
 [0xb6a18a,0xb7a28d,0xaf9c83,0xb9ab95,0xb1a08f,0xbbad83],
 [0x906f63,0x927263,0xa28374,0x927368,0xa28370,0x9f8171,0x978477]
];
// Two genuine grade breaks. Both profiles and their first derivatives
// close before the chapter joins. The yard apron below takes out the
// vertical curvature under the service buildings (not under the traffic).
function mineGrade(s){
 if(s>65080&&s<66800)return 9*ease(65080,65724,s)-24*ease(65722,66060,s)+15*ease(66060,66800,s);
 if(s>95100&&s<96900)return 8*ease(95100,95862,s)-19*ease(95860,96182,s)+11*ease(96182,96900,s);
 return 0;
}
export function roadShape({s,nominal}){
 const y=mineGrade(s);
 return y===0?nominal:{...nominal,y:nominal.y+y};
}
const foldEnvelope=s=>ease(23940,24450,s)*(1-ease(25640,26820,s));
const westernLip=s=>ease(73640,74391,s)*(1-ease(75240,76782,s));
const saltRoadway=s=>ease(32610,35020,s)*(1-ease(41650,44420,s));
const redWash=s=>ease(83090,83777,s)*(1-ease(85280,86405,s));
// Traces of the low river below the old elevated road. The river's bend
// is independent of the lane's bend; the cut broadens onto the old fan.
const riverCut=s=>ease(91830,92635,s)*(1-ease(94565,95220,s));
const innerBank=s=>13.03+3.4*Math.sin(s*.00426+1.9)+1.97*Math.sin(s*.0165+.84);
const riverBreadth=s=>29.6+6.18*Math.sin(s*.00527-1.24)+4.39*Math.sin(s*.0103-.73);
function riverSection(s,x,scale){
 const bank=innerBank(s),span=riverBreadth(s),dx=(x-bank)/span;
 const inner=ease(0.,.34,dx),outer=1-ease(.65,1.13,dx);
 const shear=.84+.16*Math.sin(s*.051+.28*dx);
 const bench=(ease(.09,.171,dx)*(1-ease(.203,.291,dx))+.73*ease(.71,.783,dx)*(1-ease(.819,.906,dx)))*1.42;
 const rake=1.12*Math.sin(s*.091+6.7*dx)+.58*Math.sin(s*.146-8.1*dx);
 return scale*ease(7.24,13.,x)*((bench+rake*ease(.08,.43,dx)*(1-ease(.59,1.,dx)))-(10.65+1.89*shear+2.61*Math.sin(s*.00631+.59))*inner*outer);
}
// Between the shale cut and the motel, tilted hard layers overlie
// the soft apron. Restrict the ledges to a natural right-hand strike.
const slateReach=s=>ease(52210,52670,s)*(1-ease(54520,55160,s));
const slateStrike=(s,x)=>.55*Math.sin(s*.0243-.24*x+.6*Math.sin(s*.0091))+
 .31*Math.cos(s*.047+.316*x)+.14*Math.sin(s*.097-.32*x);
function slateApron(s,x,edge){
 if(s<52210||s>55160||x<8||x>94)return 0;
 const r=slateReach(s),e=12.5+3.9*Math.sin(s*.0117)+2.1*Math.cos(s*.021);
 const rib=slateStrike(s,x),flat=ease(e-8,e+8,edge)*(1-ease(e+22,e+62,edge));
 const wash=ease(.47,.87,rib)*ease(7,15.5,edge)*(1-ease(26,67,edge));
 const terrace=1.1+.52*Math.sin(s*.017+edge*.146)+.4*Math.cos(s*.013-edge*.11);
 return r*ease(8.,14.9,x)*(flat*(2.43+1.36*terrace+1.04*rib)-1.55*wash);
}
// Shallow, expired settling beds form one downstream process line
// behind the two old tanks. Keep the mineral crust and low open horizon.
const saltProcessBeds=[
 {at:39120,x:-45.0,along:46.2,wide:14.1,depth:.88,skew:-.15,damage:.63},
 {at:39239,x:-49.7,along:62.8,wide:17.9,depth:1.13,skew:-.27,damage:.74},
 {at:39377,x:-55.2,along:59.8,wide:17.2,depth:1.27,skew:-.32,damage:1.0},
 {at:39546,x:-62.4,along:71.7,wide:18.7,depth:1.02,skew:.19,damage:.59}
];
function saltProcess(s,x){
 let sunk=0,wall=0;
 for(const p of saltProcessBeds){
  const u=(s-p.at)/p.along;if(Math.abs(u)>1.25)continue;
  const b=(x-p.x)/p.wide+p.skew*u;
  if(Math.abs(b)>1.22)continue;
  const tile=(u**4+b**4)**.25,w=ease(.73,.98,tile)*(1-ease(1.04,1.19,tile));
  const chipped=.57+.43*ease(-.4,.5,Math.sin(s*.133+x*.211)+.24*Math.sin(s*.339-x*.19));
  wall+=w*chipped*(.69+.39*p.damage);
  sunk+=p.depth*(1-ease(.67,.991,tile));
 }
 const far=ease(25.6,30.8,-x);
 return {sunk:sunk*far,wall:wall*far};
}
export function terrainColor({s,x,edge,defaultColor}){
 if(s>39055&&s<39635&&x< -25.6&&x> -91.0){
  const {sunk,wall}=saltProcess(s,x);
  if(sunk+wall>.002)return mixGround(mixGround(defaultColor,0xa39b8e,ease(.07,1.18,sunk)*.47),0x897963,wall*.37);
 }
 if(s>=52210&&s<=55160&&x>8&&x<94){
  const r=slateReach(s),w=slateStrike(s,x);
  const shelf=ease(7.8,16.2,edge)*(1-ease(48,83,edge));
  const stain=ease(.38,.8,w),dust=ease(-.59,.13,w);
  return mixGround(mixGround(defaultColor,0x9f8072,r*shelf*(.21+.32*stain)),0xb8a88d,r*shelf*dust*.32);
 }
 if(edge>7&&mouth(s,Math.sign(x))>.001)return mixGround(defaultColor,edge<26?0xb97759:edge<76?0x805c5a:0x968481,ease(7,27,edge)*mouth(s,Math.sign(x))*.8);
 if(x<7||x>64||s<91830||s>95220)return undefined;
 const w=riverCut(s),d=(x-innerBank(s))/riverBreadth(s);
 const face=ease(.039,.18,d)*(1-ease(.244,.40,d))+ease(.75,.85,d)*(1-ease(.91,1.071,d));
 const ribbon=ease(.17,.30,d)*(1-ease(.70,.84,d)),stain=.46+.54*Math.sin(s*.028+13.8*d)**2;
 const bed=.79+.21*Math.sin(s*.084-11.*d)**2;
 return mixGround(mixGround(defaultColor,0x986751,w*face*stain*.78),0xa88769,w*ribbon*bed*.64);
}
export function terrainHeight({s,x,edge,noise,zone}){
 const r=part(regions,s),p=varying(r,2),salt=varying(r,3),a=Math.abs(x),side=Math.sign(x);
 const up=noise(s+.81*x,510,317),roll=noise(s+1.33*x,128,8391);
 const cut=noise(s-side*53+1.12*x,927,51353),trench=noise(s+x*.43,433,6023);
 const fan=(roll*5.8+noise(s+.97*x,57,111)*3.47)*ease(6,47,edge);
 const apron=ease(17,162,edge)*(5.1+17*up+11.7*cut);
 const base=apron+fan+ease(83,268,edge)*(51*cut+28*up+12*trench)+ease(10,310,edge)*Math.min(35,.101*edge);
 const eroded=-1.4*Math.exp(-((edge-9*lerp(.71,1.28,.5+trench*.5))**2/33))+.14*noise(s+.6*x,7.5,3040);
 const basin=ease(5,61,edge)*(-6.7+2.8*noise(s+.43*x,353,9023))+ease(105,320,edge)*Math.max(0,up)*34;
 const fan2=ease(4.1,11.8,edge)*(1-ease(43,100,edge))*(1-salt);
 const ca=(s+.198*x*x*Math.sign(x))*.031+.19*noise(s+.63*x,86,53112)+.17*noise(s+1.09*x,28,611);
 const slit=Math.exp(-Math.pow(ca-Math.round(ca),2)*52)*(.23+.87*ease(-.53,.36,trench));
 const patch=Math.abs(noise(s+x*.912,49,5700)); 
 let h=lerp(base*p,basin,salt)+eroded+fan2*(2.71*patch-1.63*slit+.66*noise(s+x*.87,26,4735));
 const L=foldEnvelope(s),R=westernLip(s);
 h+=ease(6,21,edge)*(1-ease(46,100,edge))*(side<0?L*(4.1+2.71*roll):R*(3.61+4.21*up));
 const saltRoad=saltRoadway(s);
 if(saltRoad>.001){
  const wash=noise(s+x*.83,57,4173),settle=.65+.19*wash+.11*noise(s+side*21.13,96,4417);
  const d=edge-2.86-.84*wash,bs=edge-5.52-1.28*roll;
  h+=saltRoad*(.56*settle*Math.exp(-bs*bs/9.31)-.61*settle*Math.exp(-d*d/3.37)+.19*wash*ease(4,11.7,edge)*(1-ease(22,41,edge)));
 }
 const lateCut=redWash(s);
 if(lateCut>.0001){
  const windbank=(.63+.31*noise(s+x*.43,93,771))+(.24*noise(s-x*.51,49,9211));
  const gutter=edge-(4.48+1.17*trench);
  const outlet=(.45+.55*ease(4.1,13,edge))*(1-ease(38,82,edge));
  h+=lateCut*(.31+(.69*(side>0?1:.11)))*(
    (2.71+3.16*windbank)*ease(8.8,33,edge)*(1-ease(63,130,edge))
    -1.9*Math.exp(-gutter*gutter/(3.7+1.56*windbank))*(.65+.36*cut)
    -.95*slit*outlet);
 }
 if(x>7.1&&x<68&&s>=91830&&s<=95220)h+=riverSection(s,x,riverCut(s));
 h+=slateApron(s,x,edge);
 h=ravine(s,x,edge,h,zone);
 for(const site of milestones){
  if(!['stop','freight','salt','relay'].includes(site.kind)||Math.abs(site.at-s)>85||site.side!==side)continue;
  const d=1-ease(20,80,Math.abs(site.at-s));
  const yard=site.kind==='stop'||site.kind==='freight';
  const pull=yard?(1-ease(32,82,Math.abs(site.at-s)))*(1-ease(42,74,edge)):d*(1-ease(35,82,edge));
  // Service platforms interrupt the common shoulder relief rather than
  // letting the underlying mound float a forecourt above the road.
  const datum=yard?-.18+.062*roll-(zone?spatialFormation(zone,s,x,edge):0):(.35*roll-.81)*ease(3,18,edge);
  h=lerp(h,datum,pull);
  if(site.at===65770||site.at===95980){
   const face=ease(2.3,8.04,edge)*(1-ease(31,48,edge));
   const offset=s-site.at;
   const cut=1-ease(16,49,Math.abs(offset));
   h+=face*cut*(mineGrade(site.at)-mineGrade(s));
  }
 }
 if(s>39055&&s<39635&&x< -25.6&&x> -91.0){
  const cut=saltProcess(s,x);h+=cut.wall-cut.sunk;
 }
 return h;
}
const milestones=[
 {at:726,kind:'stop',side:1,name:'LAST FUEL',caption:'RED GATE · 00.7 KM',hero:true},
 {at:1087,kind:'arch',side:-1,name:'RED GATE',caption:'SALT LINE / 108 KM'},
 {at:1738,kind:'broken',side:1,name:'SALT LINE',caption:'DETOUR KEEP STRAIGHT'},
 {at:3560,kind:'relay',side:-1,name:'RELAY 01',caption:'MAIN LINE 04 KM'},
 {at:7685,kind:'wash',side:1,name:'CAMEL WASH',caption:'LOW WATER CROSSING'},
 {at:10600,kind:'freight',side:-1,name:'LINE 8 FREIGHT',caption:'WEIGH STATION'},
 {at:14370,kind:'freight',side:1,name:'OLD DEPOT',caption:'NO THROUGH TRAFFIC'},
 {at:18348,kind:'broken',side:-1,name:'OLD EIGHT',caption:'OVERPASS CLOSED'},
 {at:22240,kind:'wash',side:1,name:'DRY SEASON',caption:'WASH NO. 04'},
 {at:27350,kind:'relay',side:-1,name:'WASH WATCH',caption:'SIGNAL 09'},
 {at:30189,kind:'stop',side:-1,name:'WEST FIELD',caption:'WATER & AIR',hero:false},
 {at:33240,kind:'salt',side:1,name:'WHITE BASIN',caption:'MIRROR SALT FLAT'},
 {at:39420,kind:'salt',side:-1,name:'BRINE WORKS',caption:'ACCESS CLOSED',approachKm:39.290},
 {at:42483,kind:'relay',side:1,name:'PAN WEST',caption:'SALT LINE 42 KM'},
 {at:46050,kind:'freight',side:1,name:'SHALE SPUR',caption:'MATERIALS TERMINAL'},
 {at:49790,kind:'arch',side:-1,name:'SHALE CUT',caption:'BEWARE FALLING ROCK'},
 {at:55820,kind:'stop',side:1,name:'LAST BUS MOTEL',caption:'TV / VACANCY',hero:true},
 {at:60550,kind:'wash',side:-1,name:'DRY RIVER',caption:'BRIDGE CLOSED AHEAD'},
 {at:62210,kind:'broken',side:1,name:'FIGUEROA',caption:'VIADUCT NO. 36'},
 {at:65770,kind:'freight',side:1,name:'RIM QUARRY',caption:'AGGREGATE SCREENING'},
 {at:70220,kind:'freight',side:-1,name:'STONE WORKS',caption:'WATCH STEEP GRADE'},
 {at:74600,kind:'relay',side:1,name:'RIDGE 04',caption:'HIGH CLEARANCE'},
 {at:78950,kind:'arch',side:-1,name:'WIND GAP',caption:'CHECK FOR CROSSWINDS'},
 {at:82350,kind:'broken',side:1,name:'CINDER FORK',caption:'KEEP TO MAIN ROAD'},
 {at:87130,kind:'wash',side:-1,name:'FAN WASH',caption:'CULVERT NO. 12'},
 {at:91150,kind:'salt',side:-1,name:'FOSSIL PAN',caption:'SALT / IRON'},
 {at:95980,kind:'stop',side:1,name:'WAYFARER 76',caption:'LAST SERVICE',hero:true},
 {at:100500,kind:'relay',side:-1,name:'WESTERN RELAY',caption:'TURNAROUND CLOSED'},
 {at:104840,kind:'broken',side:1,name:'WEST INTERCHANGE',caption:'EXIT RAMP CLOSED'},
 {at:107510,kind:'arch',side:-1,name:'ASH COUNTRY',caption:'SALT LINE ENDS'}
];
export const landmarks=milestones;
const display={stop:'废弃加油站',arch:'旧路标架',broken:'断裂高架',relay:'电塔中继站',wash:'干河涵洞',freight:'废弃货栈',salt:'盐原工事'};
spec.landmarks=[
 ...milestones.map(x=>({km:x.at/1000,title:display[x.kind]+' · '+x.name,...(x.approachKm===undefined?{}:{approachKm:x.approachKm})})),
 {km:25.421,title:'干河谷 · 风蚀砂岩拱'},
 {km:38.02,title:'镜盐原 · 干盐硬壳路肩'},
 {km:53.684,title:'页岩阶地 · 斜露的薄层页岩'},
 {km:75.05,title:'裂风山口 · 红色冲积台地'},
 {km:84.096,title:'裂风山口 · 旧道泄洪涵洞'},
 {km:93.389,title:'扇丘荒地 · 枯河量水遗迹'}
].sort((x,y)=>x.km-y.km);
function rubble(ctx,u,x,r){
 const {T,B,ground,R,low}=ctx,idx=Math.floor(R()*5),h=sandstones[idx],a=ground(u,x,-.14*r);
 profileRock(T,B,a,r,r*(.49+R()*.64),r*(.64+R()*.74),R,{type:'shale',hues:h,edges:low?5:7,yaw:R()*TAU});
}
function postSign(ctx,u,side,dist,site,w=4.34,h=1.36,height=4.21,red=false){
 const {T,B,ground,signs,R}=ctx,f=frame(T,ground(u,side*dist,-.04),-.05-.16*side,(R()-.5)*.165);
 for(const x of [-w*.23,w*.23]){
  B.box(f,x,height*.443,0,.166,height*1.18,.176,0x654638,'oxide');
  B.box(f,x,.047,0,.42,.406,.475,0x938272,'concrete');
 }
 signPanel(T,B,signs,f,0,height,.102,w,h,red?'#77412d':'#30524d',site.name,site.caption);
}
function gate(ctx,u,site){
 const {T,B,road,ground,signs,R}=ctx;
 const f=frame(T,road(u,0,.04),.018,(R()-.5)*.07);
 const color=0x6e635b,off=7.08;
 for(const e of [-1,1]){
  B.box(f,e*off,.052,0,1.08,2.22,1.88,0x8e8174,'concrete');
  for(const z of [-.46,.46])B.beam(f(e*off,-1.32,z),f(e*off,8.44,z),.117,color,'oxide',6);
  for(let j=0;j<9;j++)B.beam(f(e*off,j*.93,-.46),f(e*off,(j+1)*.93,.46),.052,0x554740);
  for(const z of [-.48,.48]){
   B.beam(f(-off,6.75,z),f(off,6.75,z),.116,color);
   B.beam(f(-off,8.26,z),f(off,8.26,z),.112,color);
   for(let j=0;j<13;j++)B.beam(f(-off+j*1.09,j%2?6.75:8.24,z),f(-off+(j+1)*1.09,j%2?8.24:6.75,z),.055,0x6d5549);
  }
 }
 signPanel(T,B,signs,f,-.87,7.71,.615,7.5,1.98,'#325452',site.name,site.caption);
 const a=frame(T,f(4.99,6.83,.52),.087,-.23);
 signPanel(T,B,signs,a,0,0,.139,2.71,1.03,'#c59851','OLD 87','NEXT RIGHT',true);
 B.beam(f(5.83,8.1,.19),a(1.11,.44,0),.036,0x544338);
}

function roofPanel(B,F,x,breadth,y,z0,z1,c,worn=0,low=false){
 const n=low?7:13,edge=[],back=[];
 for(let j=0;j<=n;j++){
  const f=j/n,u=x+breadth*(f-.5);
  const crest=.048*Math.sin(f*TAU*2.0)+(worn?.071*Math.sin(f*TAU*1.36+worn*.46):0);
  const fold=.02*Math.sin(f*11+worn)+(worn?.16*Math.sin(f*7.51+worn)*Math.sin(f*Math.PI):0);
  edge.push(F(u,y+crest+fold,z0+worn*(.046+.128*f)));
  back.push(F(u+.012*worn,y+crest*.74,z1+.075*worn*Math.sin(f*9.8)));
 }
 for(let i=0;i<n;i++)B.quad(edge[i],edge[i+1],back[i+1],back[i],c,'sheet');
 if(worn)for(let i=0;i<n;i++){
  const a=edge[i],b=edge[i+1],d=a.clone(),c=b.clone();d.y-=.034;c.y-=.051;
  B.quad(d,c,b,a,0x7c6151,'oxide');
 }
}
function* canopy(ctx,u,site){
 const {T,B,R,ground,low,signs}=ctx,side=site.side,heavy=site.hero;
 const f=frame(T,ctx.snap(u,side*(heavy?20.8:20.2),.16),-.49*side,-.009*side);
 const b=(x,y,z,a,c,d,h,k='concrete')=>B.box(f,x,y,z,a,c,d,h,k);
 const plaster=site.at>50000?0xa89375:0xa99886,con=0x918071,pipe=0x584d4b,oxide=site.at>50000?0x69534a:0x8b5443,iron=0x715b52,dark=0x302b2a,cloth=0xb0a18b;
 const width=heavy?19.3:16.1,half=width*.5;
 for(let i=0;i<7;i++)for(let j=0;j<5;j++){
  const a=frame(T,f(-10.18+i*3.18,-.17+(R()-.5)*.155,-6.56+j*2.93),-.49*side+(R()-.5)*.024,(R()-.5)*.046);
  B.box(a,0,-.35,0,3.13,.68,2.86,j%3?con:0x857767,'concrete');
  if(i%3===j%3){const c=a(-1.2,.023,.26),d=a(-.1,.023,.73);B.beam(c,d,.015,dark,'oxide',3);B.beam(d,a(1.27,.023,1.11),.015,dark,'oxide',3);}
 }
 for(const x of [-half+.25,half-.25,-1.17]){
  b(x,1.82,-4.77,.45,4.91,7.04,plaster);
  b(x,1.79,-1.33,.71,5.01,.54,plaster);
 }
 b(0,1.77,-8.13,width,4.91,.412,plaster);
 for(const x of [-half+.28,-1.16]){
  for(let j=0;j<8;j++)b(x+(j%2?.06:-.04),j*.223+.112,-1.053,.78,.17,.133,0x936650,'oxide');
  b(x,1.94,-1.04,.118,4.05,.128,0x8a6b5b,'oxide');
 }
 yield;
 const garage=(-half-1.17)*.5,gwidth=half-1.45;
 b(garage,3.82,-1.36,gwidth+.22,.743,.68,plaster);
 b(garage,-.044,-4.73,gwidth,.159,6.23,con);
 b(garage,.055,-4.61,1.35,.028,2.64,dark,'oxide');
 for(const x of [-.68,.68])b(garage+x,.1,-4.61,.085,.085,2.74,pipe,'oxide');
 for(let i=0;i<(heavy?9:15);i++)b(garage,3.42-i*.119,-1.435,gwidth-.251,.11,.143,i%4?iron:pipe,'oxide');
 b(garage-1.1,.475,-7.71,1.7,.18,.78,cloth);
 b(garage-1.81,.263,-7.71,.115,.521,.671,pipe,'oxide');
 for(let i=0;i<4;i++)b(garage+i*.46,.42,-7.23,.38,.71,.5,i%2?dark:0x787670,'oxide');
 b(half*.46,.255,-1.387,half-1.55,.96,.51,plaster);
 b(half*.46,3.17,-1.387,half+.61,1.56,.59,plaster);
 b(half*.53,1.77,-2.11,half-.34,1.93,.092,dark,'oxide');
 for(let j=0;j<(heavy?11:8);j++){
  const ax=.98+j*(half-1.11)/(heavy?11:8);
  b(ax,1.78,-1.331,.077,2.12,.123,0x74837e,'oxide');
  if(j%4===0||j===7)B.quad(f(ax+.03,2.74,-1.38),f(ax+.57,2.74,-1.38),f(ax+.41,1.76,-1.405),f(ax+.03,2.09,-1.39),0x506767,'glass');
  else if(heavy&&j%3===2)B.beam(f(ax+.03,1.04,-1.271),f(ax+.61,2.77,-1.27),.054,0x6e5a48);
 }
 b(half*.5,1.13,-1.244,half-.74,.137,.42,con);
 b(half*.5,2.59,-1.292,half-.74,.088,.109,pipe,'oxide');
 b(.02,1.3,-2.51,1.37,2.41,.14,0x515853,'oxide');b(.45,1.29,-2.424,.155,.106,.031,cloth,'oxide');
 b(.033,-.043,-.87,1.9,.22,1.21,con);
 for(let n=0;n<18;n++){
  if(n>0&&n%6===0)yield;
  const x=-half+.32+n*(width-.52)/18,y=4.14+(R()-.5)*.18;
  if(!heavy||(n>6||n<4)&&n!==14)roofPanel(B,f,x,(width-.58)/18,y,-1.115,-8.58,n%3===0?0x918177:0x8b7668,heavy?(n%6===1?2:n%6===3?1:0):0,low);
  B.beam(f(x,3.977,-1.1),f(x,4.07,-8.63),.059,pipe,'oxide',4);
  if(n===4||n===6){
   const spare=frame(T,f(x,3.89,-3.44),-.48*side,.45*(n===4?-1:1));
   roofPanel(B,spare,0,.892,-.211,2.81,-2.81,0x947a69,2,low);
  }
 }
 for(const z of [-2.54,-5.95,-8.14])B.beam(f(-half,4.007,z),f(half,4.05,z),.113,con,'concrete',4);
 B.beam(f(half*.8,4.14,-6.1),f(half*.8,5.38,-6.1),.22,iron,'oxide',11,true);
 b(half*.8,5.4,-6.1,.62,.167,.62,pipe,'oxide');
 signPanel(T,B,signs,f,half*.36,3.59,-1.016,half*.81,1.08,'#674231',heavy?'SERVICE':'ROAD SERVICE','OIL / TIRE / WATER');
 yield;
 // Pump islands with separate meter registers and weathered cyan glass.
 for(const x of [-6.63,-2.56,2.23,6.11]){
  const h=4.63-Math.max(0,x-1.6)*.063;
  b(x,.042,3.02,2.54,.308,2.02,con);b(x,.73,3.58,.439,1.23,.582,oxide,'oxide');
  B.beam(f(x,1,3.61),f(x+(x>5?.216:0.),h,3.61),.145,cloth,'oxide',4);
 }
 for(const x of [-5.47,-3.46,1.08,4.44]){
  b(x,.7,3.21,.84,1.42,.68,oxide,'oxide');b(x,1.497,3.21,.923,.49,.73,cloth,'oxide');
  b(x,1.456,3.591,.684,.251,.063,pipe,'oxide');
  for(let j=0;j<3;j++)b(x+.18*(j-1),1.474,3.629,.138,.081,.021,0xafa18d,'concrete');
  B.wire(f(x+.44,1.521,3.173),f(x+.58,.66,3.51),.47,.034,0x332a26);
  B.beam(f(x+.58,.66,3.51),f(x+.654,.78,3.535),.065,pipe);
 }
 for(let j=0;j<20;j++){
  if(j>0&&j%6===0)yield;
  const x=-7.58+j*.785,h=4.63-Math.max(0,x-1.6)*.061;
  B.beam(f(x,h,1.14),f(x,h,5.68),.054,pipe,'oxide',4);
  if(!heavy||j%6<4)roofPanel(B,f,x,.768,h+.113,5.63,1.12,j%4?0xb2a087:0x8e8879,j%6===3?2:0,low);
  if(j<11||j>15)b(x,h-.061,5.61,.758,.45,.131,oxide,'oxide');
 }
 for(const e of [-1,1])B.beam(f(-7.88,4.57,3.39+2.288*e),f(7.59,4.28,3.39+2.288*e),.12,oxide,'oxide',4);
 if(heavy){
  const a=frame(T,f(-.81,4.55,5.766),-.49*side,0);
  signPanel(T,B,signs,a,0,0,.135,3.48,.84,'#8f6343','FUEL / OIL','ICE / ROAD MAPS');
 }
 for(let j=0;j<6;j++){
  const v=f((R()-.5)*width,.32+(R()-.5)*.12,-5.4+(R()-.5)*8.4);
  B.beam(v.clone().add(new T.Vector3(0,-.28,0)),v.clone().add(new T.Vector3(0,.3,0)),.253,j%2?0x7b5842:0x65493e,'oxide',10,true);
  B.beam(v.clone().add(new T.Vector3(0,.11,0)),v.clone().add(new T.Vector3(0,.16,0)),.274,pipe,'oxide',10);
 }
 yield;
 // The enamel marquee stands upstream. The older board further into the
 // property is wired to the two fixed roof cartridges, not a second gate.
 const plate=frame(T,f(.4,5.93,-2.63),-.49*side,-.039);
 for(const dx of [-2.03,2.03])B.beam(f(.4+dx,3.84,-2.63),plate(dx,.61,0),.095,pipe,'oxide',6,true);
 signPanel(T,B,signs,plate,0,0,.16,site.name.length>12?6.28:5.75,1.48,'#6d483a',site.name,site.caption);
 for(const dx of [-2.03,0,2.03]){
  B.beam(plate(dx,.54,0),plate(dx,.92,.65),.047,pipe,'oxide',5);
  B.beam(plate(dx,.92,.65),plate(dx,.75,.65),.082,iron,'oxide',9,true,.21);
 }
 B.wire(plate(2.03,-.38,.01),f(6.2,4.14,-4.11),.47,.031,dark);
 if(heavy)postSign(ctx,u+7,side,9.55,{name:'GARAGE',caption:'VACANCY  ×'},3.14,1.11,3.68,true);
 for(let k=0;k<(heavy?2:1);k++)parkedTruck(T,B,ctx.snap(u+21+k*11,side*(11.64+R()*7),-.055),R()*2.2-.83,[0x76554c,0x536264,0xad885f,0x64433f][k],R);
}
function ruinBridge(ctx,u,site){
 const {T,B,R,road,ground}=ctx,origin=road(u,0,.043),lean=(site.side<0?1:-1)*.045;
 const f=frame(T,origin,.31*site.side,lean),m=0x8a776a,con=0x85786e,rebar=0x563c32;
 const off=.16*site.side,across=54+14*R();
 for(const side of [-1,1]){
  const x=side*5.7,dest=side*across;
  const a=[[-5.6,4.93],[-4.97,4.91],[-4.15,4.88],[-3.58,5.46],[-2.87,5.3],[-2.03,6.58],[-1.61,6.23],[-.89,8.06],[.5,7.23],[.941,6.18],[1.64,6.42],[2.6,5.16],[3.38,4.63],[4.9,4.68],[5.6,4.72]];
  const h=(x)=>8.38+x*.009+off;
  for(let i=1;i<a.length;i++){
   const [az,ax]=a[i-1],[bz,bx]=a[i],x1=ax*side,x2=bx*side;
   const t1=f(x1,h(x1)+.23*(R()-.5),az),t2=f(x2,h(x2)+.23*(R()-.5),bz),b1=f(x1+.62*side,h(x1)-1.13,az),b2=f(x2+.34*side,h(x2)-1.26,bz);
   B.quad(t1,t2,f(dest,h(dest),bz),f(dest,h(dest),az),con,'concrete');
   const mid1=t1.clone().lerp(b1,.44),mid2=t2.clone().lerp(b2,.42);
   B.quad(t1,t2,mid2,mid1,m,'concrete');B.quad(mid1,mid2,b2,b1,0x72645b,'concrete');
   B.quad(b1,b2,f(dest,h(dest)-1.2,bz),f(dest,h(dest)-1.2,az),con,'concrete');
   for(const j of [.28,.65]){
    const p=t2.clone().lerp(b2,j),q=p.clone().add(new T.Vector3(-side*(.49+R()),-.17-R()*.61,.01+R()*.2)),r=q.clone().add(new T.Vector3(-side*(.11+R()*.53),-.2-R()*.57,(R()-.5)*.87));
    B.beam(p,q,.037,rebar);B.beam(q,r,.035,rebar);
   }
  }
  for(const z of [-4.96,4.96]){
   const faceX=side*(z>0?4.56:4.85);
   B.quad(f(faceX,h(faceX),z),f(dest,h(dest),z),f(dest,h(dest)-1.2,z),f(faceX,h(faceX)-1.2,z),m,'concrete');
   for(const k of [.3,.64]){
    B.beam(f(faceX,h(faceX)+k,z),f(dest,h(dest)+k,z),.047,rebar);
    B.beam(f(faceX,h(faceX)+k,z),f(faceX-side*1.04,h(faceX)+k-.23,z+.22),.045,rebar);
   }
   for(let i=0;i<Math.floor((across-5)/2.31);i++){
    const x0=side*(5.33+i*2.31);
    B.box(f,x0,h(x0)+.29,z,.075,.79,.063,0x655751,'oxide');
   }
  }
  for(let k=0;k<3;k++){
   const cx=side*(13.3+k*13),uy=u+side*(k*.83+4.1),groundY=ground(uy,cx).y;
   const root=groundY-origin.y-1.6;
   for(const z of [-3.81,3.81]){
    const sky=h(cx)-1.61;
    if(sky<root+.12)continue;
    B.box(f,cx,(sky+root)*.5,z,2.03,sky-root,1.47,con,'concrete');
    B.box(f,cx,sky-.35,z,2.59,.72,1.83,0x807268,'concrete');
    for(const e of [-1,1])B.beam(f(cx+e*.883,root,.82+z),f(cx+e*.883,sky-.73,.82+z),.022,rebar);
   }
   B.box(f,cx,h(cx)-1.39,0,2.66,.55,9.53,0x766960,'concrete');
  }
  for(let i=0;i<14;i++)rubble(ctx,u+(R()-.42)*38,side*(8.2+R()*17),.52+R()*1.47);
 }
 postSign(ctx,u-45,site.side,8.7,site,4.63,1.41,3.14,true);
}
function* freight(ctx,u,site){
 const {T,B,R,low,ground,signs}=ctx,e=site.side,isQuarry=site.at>=64000&&site.at<=73500;
 const f=frame(T,ctx.snap(u,e*(isQuarry?29.2:28.4),.16),-.39*e,-.011*e);
 const beam=0x604e45,wall=0x948476,steel=0x776453,iron=0x5e5148,brick=0x7e554b,roof=0x6e625a;
 const b=(x,y,z,a,c,d,col,k='concrete')=>B.box(f,x,y,z,a,c,d,col,k);
 b(0,-.63,-1.6,35.2,1.84,19.1,0x867762);b(0,1.93,-12.91,30.77,4.61,.58,brick);
 for(const x of [-14.7,-6.82,.98,8.83,14.7]){
  B.beam(f(x,-1,4.54),f(x,6.01,4.54),.194,steel,'oxide',4);
  B.beam(f(x,4.72,4.54),f(x+1.71,5.99,4.54),.089,beam);
  B.beam(f(x,-1,-12.5),f(x,6.15,-12.5),.209,steel,'oxide',4);
  B.beam(f(x,6.02,4.65),f(x,7.81,-4.62),.135,beam);
  B.beam(f(x,7.81,-4.62),f(x,6.17,-12.8),.155,beam);
  B.beam(f(x,6.02,4.65),f(x,6.17,-12.8),.161,steel);
  for(let z=-9;z<=3;z+=3)B.beam(f(x,6.07,z-1.2),f(x,6.9,z),.061,beam);
 }
 for(let j=0;j<15;j++){
  const x=-14.5+j*2.07;if(j%4!==2){
   B.quad(f(x,6.04,4.73),f(x+2.06,6.04,4.73),f(x+2.06,7.85,-4.62),f(x,7.85,-4.62),roof,'oxide');
   B.quad(f(x,7.85,-4.62),f(x+2.06,7.85,-4.62),f(x+2.06,6.14,-12.89),f(x,6.14,-12.89),j%3?roof:0x867162,'oxide');
  }
  if(j%7===2){const a=frame(T,f(x,.66,-2.41),-.5*e,(R()-.46)*.53);B.box(a,0,0,0,1.98,.1,6.31,roof,'oxide');}
 }
 for(let k=0;k<18;k++){
  const x=-14.91+1.68*k;if(k<8||k>11)b(x,1.83,-11.61,1.658,3.86,.266,k%3===1?0x9c8b72:wall);
 }
 for(const x of [-10.45,-2.27,6.05]){
  b(x,.258,-1.68,4.12,.56,5.71,wall);b(x,.42,.98,4.11,.367,.128,steel,'oxide');
  // Chocked stacks of hollow culvert liners. Rims, straps and the dark
  // internal wall remain readable through the broken front of the shed.
  for(const z of [-3.81,.12])b(x,.603,z,3.48,.156,.21,iron,'oxide');
  for(const dx of [-1.22,1.22])b(x+dx,.784,.12,.21,.32,.23,steel,'oxide');
  const N=low?8:13;
  for(let n=0;n<5;n++){
   const a=x+(n<3?n-1:n-3.5)*.89,h=n<3?1.12:1.88,lip=.66+.67*R();
   const p=(j,r,z)=>f(a+r*Math.sin(TAU*j/N),h+r*Math.cos(TAU*j/N),z);
   for(let j=0;j<N;j++){
    B.quad(p(j,.43,lip),p(j+1,.43,lip),p(j+1,.43,-4.36),p(j,.43,-4.36),n%2?0xa78769:steel,'oxide');
    B.quad(p(j,.348,lip),p(j+1,.348,lip),p(j+1,.43,lip),p(j,.43,lip),0xbf9676,'oxide');
    B.quad(p(j,.348,lip),p(j+1,.348,lip),p(j+1,.348,-4.36),p(j,.348,-4.36),0x302d2a,'oxide');
   }
   B.beam(f(a,h,.19),f(a,h,.29),.442,beam,'oxide',N);
  }
  yield;
 }
 // Riveted loading fascia, recessed lintel and warm task lighting.
 for(let i=0;i<16;i++){
  const x=-14.63+i*1.91;
  if(i!==3&&i!==12){
   b(x,5.57,4.69,1.89,.81,.078,i%4?0x628383:0x9c553f,'sheet');
   b(x-.91,5.57,4.75,.076,.89,.086,0xaab5a9,'sheet');
  }
  b(x,4.94,4.62,1.91,.16,.23,0x72533e,'oxide');
  if(i%4===1){
   b(x,4.86,4.66,1.21,.127,.41,0x40352e,'oxide');
   b(x,4.79,4.77,.96,.065,.15,i===5?0x675847:0xffcc81,i===5?'oxide':'light');
  }
 }
 for(const x of [-14.7,-6.82,.98,8.83,14.7]){
  b(x,.82,4.56,.61,.96,.69,0xad8b70);
  for(const h of [1.4,1.83,2.26])b(x,h,4.56,.31,.185,.31,0xe3af55,'sheet');
  b(x,4.74,4.56,.62,.39,.43,0x756456,'oxide');
 }
 for(const z of [-9,-5,-1,3])b(0,6.05,z,30.67,.114,.24,steel,'oxide');
 yield;
 for(const p of [-1,1])b(p*12.82,.9,4.48,.394,2.14,.411,wall);
 signPanel(T,B,signs,f,1.5,5.63,4.8,9.8,1.48,'#6a523d',site.name,site.caption);
 postSign(ctx,u-41,e,9.3,{name:isQuarry?'QUARRY RD':'FREIGHT SPUR',caption:'ROADWAY CLOSED'},3.02,1.14,3.12,true);
 if(isQuarry){
  const a=frame(T,ground(u+28,e*41,.2),.42*e,.13*e);
  for(const z of [-1.88,1.88]){
   B.beam(a(-11,3.42,z),a(14.9,12.55,z),.151,steel);
   B.beam(a(-10.89,1.7,z),a(14.65,10.83,z),.138,beam);
   for(let j=0;j<13;j++){
    const x=-10.77+1.98*j,y=1.69+(.69*j);
    B.beam(a(x,y,z),a(x+1.98,y+.69+1.7,z),.07,beam);
   }
   for(const x of [-9.1,4.1,14.09]){
    const y=2.44+(x+10)*.36;B.beam(a(x,-2.8,z*1.72),a(x,y,z),.2,steel);
    B.beam(a(x+1.89,-1,z*1.63),a(x,y,z),.11,beam);
   }
  }
  // A two-stage crusher dish, exposed rollers and the torn return belt.
  for(let j=0;j<14;j++){
   const x=-11+j*1.84,y=3.42+j*.653;
   B.beam(a(x,y,-1.78),a(x,y,1.78),.214,iron,'oxide',9,true);
   if(j!==8&&j!==9)B.quad(a(x,y+.22,-1.68),a(x+1.84,y+.873,-1.68),a(x+1.84,y+.873,1.68),a(x,y+.22,1.68),0x3e3835,'sheet');
  }
  B.beam(a(14.76,7.77,0),a(14.76,10.15,0),.48,brick,'oxide',13,false,2.42);
  B.beam(a(14.76,10.15,0),a(14.76,12.41,0),2.42,steel,'sheet',13);
  for(const y of [10.15,11.89,12.4])B.beam(a(14.76,y,0),a(14.76,y+.139,0),2.5,beam,'oxide',13);
  yield;
  for(let j=0;j<14;j++)rubble(ctx,u+65+R()*35,e*(19+R()*25),.8+R()*3.2);
 }
 for(let j=0;j<2;j++)parkedTruck(T,B,ctx.snap(u-23+j*13,e*(11+R()*3),-.05),R()*.9-.48,[0x9f7257,0x645d52,0x7c8382,0x755149][j],R);
}
function wash(ctx,u,site){
 const {T,B,R,road,ground}=ctx;
 for(const side of [-1,1]){
  const f=frame(T,ground(u,side*8.14,.07),.09*side,-.064*side);
  B.box(f,0,-.18,0,3.97,.741,7.45,0x8f8578,'concrete');
  B.box(f,0,-.21,3.51,4.21,.691,.31,0x9b8e7d,'concrete');
  for(const x of [-1.38,1.38]){
   B.box(f,x,.02,.181,.284,.501,6.71,0xa19380,'concrete');
   for(let j=0;j<7;j++)B.beam(f(x-.095,.063,-2.41+j*.82),f(x+.09,.064,-2.41+j*.82),.05,0x5e5148,'oxide',4);
  }
  for(let i=0;i<12;i++)rubble(ctx,u+3.4+(R()-.6)*12,side*(8.3+R()*11.72),.32+R()*.5);
  for(const each of [u-9,u+9])alertPost(T,B,ground(each,side*6.31,.021),.12*(R()-.5));
 }
 postSign(ctx,u-27,site.side,8.73,site,4.72,1.31,3.29,true);
}
function* brineWorks(ctx,u,site){
 const {T,B,ground,R,low,signs}=ctx;
 const stark=0x7f7167,zinc=0xa69b8c,body=0x938879,rust=0x6b4c40,shadow=0x433a39,con=0xa19882;
 const tall=frame(T,ground(u+10.95,-27.83,.01),.23,-.087),r=2.71,N=low?16:29;
 B.box(tall,0,-.29,0,6.84,.77,6.47,con,'concrete');
 B.box(tall,.15,.081,.02,6.13,.152,5.93,0x8c8375,'concrete');
 for(const e of [-1,1])B.box(tall,e*1.66,.288,0,.69,.581,5.31,0x857365,'concrete');
 yield;
 const layer=[[.52,.89],[.74,1.0],[1.35,1.015],[2.04,.997],[3.27,.992],[4.21,.958],[4.48,.95],[4.72,.719],[4.82,.46]],rings=[];
 const tones=[0x867466,0xb4a897,0xa3978a,0xa38e80,0xb1a394,0x968373,0xb5a797,0xac9e90];
 for(let a=0;a<layer.length;a++){
  if(a&&a%3===0)yield;
  const [h,f]=layer[a],thisRing=[];
  for(let j=0;j<N;j++){
   const ang=j*TAU/N,jag=1.+.028*Math.cos(j*.971+.4*h)+.021*Math.sin(j*.57);
   thisRing.push(tall(r*f*Math.cos(ang)*jag,h+.04*Math.sin(ang*3+a),r*f*Math.sin(ang)*jag));
  }
  if(a)for(let j=0;j<N;j++){
   const old=rings[a-1],k=(j+1)%N,col=a===2&&j%9===4?rust:tones[a-1];
   B.quad(old[k],old[j],thisRing[j],thisRing[k],col,'oxide');
  }
  rings.push(thisRing);
 }
 for(let j=0;j<N;j++)B.tri(tall(.008,4.83,0),rings.at(-1)[j],rings.at(-1)[(j+1)%N],j%7===1?rust:zinc,'oxide');
 yield;
 for(const [h,r] of [[.73,2.768],[2.017,2.764],[3.312,2.735],[4.283,2.631]]){
  B.beam(tall(0,h-.045,0),tall(0,h+.045,0),r,h===2.017?rust:stark,'oxide',N);
 }
 yield;
 for(const x of [-.28,.28])B.beam(tall(x,.11,2.69),tall(x,5.00,2.59),.039,stark,'oxide',5);
 for(let j=0;j<13;j++)B.beam(tall(-.28,.29+j*.342,2.695),tall(.28,.29+j*.342,2.678),.024,j%4?stark:rust,'oxide',5);
 for(const x of [-.31,.27])B.beam(tall(x,4.91,2.58),tall(x,5.31,2.26),.045,stark,'oxide',5);
 B.beam(tall(.84,4.62,.04),tall(.86,5.16,.04),.34,rust,'oxide',9,true);
 B.box(tall,-.42,4.98,-.18,1.71,.093,.78,shadow,'oxide');
 const patch=frame(T,tall(.73,2.96,2.67),.34,.11);
 B.box(patch,0,0,0,.81,.76,.05,0xa99a84,'oxide');
 yield;
 // Low second Vessel on crumbling saddles; it fed the downhill beds.
 const f=frame(T,ground(u+19.95,-40.64,.125),-.607,.033);
 for(const i of [-2.87,2.19]){
  B.box(f,i,-.13,0,.82,.72,2.39,con,'concrete');
  B.box(f,i,.378,.07,.671,.556,1.84,0x857969,'oxide');
 }
 const vy=1.83,a=f(-4.23,vy,0),b=f(4.23,vy,.058);
 B.beam(a,b,1.35,zinc,'oxide',N,true,1.24);
 B.beam(f(4.19,vy,.05),f(4.54,vy,.044),1.24,body,'oxide',N,true,.96);
 B.beam(f(-4.52,vy,0),f(-4.22,vy,.013),.99,body,'oxide',N,true,1.35);
 for(const x of [-3.37,-1.09,1.16,3.69])B.beam(f(x-.047,vy,.04),f(x+.047,vy,.04),1.386,x>3?stark:rust,'oxide',N);
 B.beam(f(.41,3.07,.01),f(.41,3.68,.01),.266,body,'oxide',8,true);
 B.beam(f(.44,3.66,.01),f(.442,3.73,.01),.36,stark,'oxide',8,true);
 const pump=frame(T,ground(u+20.52,-22.1,.11),-.71,.021);
 B.box(pump,0,-.1,0,3.02,.48,2.47,con,'concrete');
 B.box(pump,.114,.29,.037,1.91,.48,1.38,shadow,'oxide');
 B.beam(pump(-1.02,.72,0),pump(.58,.72,0),.42,zinc,'oxide',10,true);
 B.beam(pump(.5,.71,0),pump(1.49,.7,0),.167,rust,'oxide',8,true);
 B.beam(pump(1.44,.69,0),pump(1.44,1.36,.02),.157,stark,'oxide',8,true);
 for(let j=0;j<8;j++)B.box(pump,-.672,.70,-.429+j*.123,.88,.534,.042,0x827265,'oxide');
 yield;
 const taps=[
   tall(2.46,1.08,.6),ground(u+15.41,-24.1,.78),pump(-.91,.75,-.31),
   ground(u+22.94,-32.4,.64),f(-4.17,vy,.07)];
 for(let i=1;i<taps.length;i++)B.beam(taps[i-1],taps[i],.117,i%2?rust:stark,'oxide',7,true);
 const feed=[f(4.48,1.41,.08),ground(u+33.9,-42.4,.52),ground(u+45.81,-46.3,.41),ground(u+59.6,-48.9,.45)];
 for(let i=1;i<feed.length;i++){
  B.beam(feed[i-1],feed[i],.178,i===3?rust:stark,'oxide',8,true);
  const g=frame(T,feed[i],-.35,.024);B.box(g,0,-.39,0,.62,.77,.86,con,'concrete');
 }
 // A disconnected pipe exits onto the old discharge bed, no fence by the lane.
 for(let j=0;j<(low?4:7);j++){
  const t=u+62+j*4.69,x=-49.3-j*.41,root=ground(t,x,.087);
  B.beam(root,ground(t+1.33,x-.81,.024),.095+R()*.057,rust,'oxide',6,true);
 }
 postSign(ctx,u-36,site.side,7.84,site,5.14,1.41,3.93);
}
function* saltLeveeRemnants(ctx){
 const {T,B,ground,low,start,length}=ctx,end=start+length;
 if(end<=39050||start>=39640)return;
 const colors=[0xa69580,0xb2a48d,0x91826c,0xa69b83];
 for(const p of saltProcessBeds){
  if(start>p.at+p.along+9||end<p.at-p.along-9)continue;
  // Follow the inside of the north berm in world station coordinates;
  // collapsed lengths disappear into the same ground at each side.
  const n=Math.ceil(length/(low?9.2:5.73)),du=length/n;
  const first=Math.max(0,Math.floor((p.at-p.along-start)/du)),final=Math.min(n,Math.ceil((p.at+p.along-start)/du));
  let last=null;
  for(let i=first;i<=final;i++){
   if(i!==first&&(i-first)%7===0)yield;
   const u=i/n*length,s=start+u,ds=(s-p.at)/p.along,env=1-ease(.78,.987,Math.abs(ds));
   if(env<=0){last=null;continue;}
   const k=(1-Math.min(.999,ds**4))**.25,stamped=.59+.41*ease(-.52,.67,Math.sin(s*.147+p.skew)+.32*Math.cos(s*.178));
   const x=p.x+p.wide*(.982*k-p.skew*ds),ridge=env*stamped*(.34+.32*p.damage);
   const row=[
    ground(u,x-1.29,-.12),ground(u,x-.86,ridge*.56),
    ground(u,x-.15,ridge),ground(u,x+.46,ridge*.54),ground(u,x+.97,-.14)
   ];
   if(last)for(let j=0;j<row.length-1;j++)B.quad(last[j],last[j+1],row[j+1],row[j],colors[j],'stone');
   last=row;
  }
 }
}

function saltPlate(ctx,u,site){
 const {T,B,R,ground}=ctx,side=site.side;
 const f=frame(T,ground(u,side*29,.21),-.19*side,.025*side),brown=0x756d5e;
 for(let j=0;j<4;j++){
  const f1=frame(T,f(-5.5+j*3.6,.05,-.63+(R()-.5)*2.04),-.41*side,R()*.077);
  B.beam(f1(0,-.2,0),f1(0,2.68,0),1.29,[0x8d8270,0x948777,0x9f9883,0x8b8577][j],'oxide',14,true,1.19);
  for(const h of [.25,1.38,2.56])B.beam(f1(0,h-.04,0),f1(0,h+.04,0),1.32,brown,'oxide',14);
  B.beam(f1(-.34,2.68,0),f1(-.34,3.12,0),.21,0x736e60,'oxide',7,true);
  B.beam(f1(.52,.56,1.11),f1(.72,.381,2.13),.12,brown,'oxide',7,true);
  B.beam(f1(.72,.381,2.13),f1(3.26,.381,2.13),.122,brown,'oxide',7,true);
 }
 postSign(ctx,u-36,side,7.84,site,5.14,1.41,3.93);
 for(let i=0;i<14;i++)rubble(ctx,u+(R()-.5)*135,side*(41+R()*34),.12+R()*.39);
}
function relay(ctx,u,site){
 const {T,B,R,ground}=ctx,e=site.side;
 for(let i=0;i<3;i++)railTower(T,B,ground(u+11+i*38,e*(24+R()*11),-.015),R()*.37,(i===1?-1:1)*.078*R(),17+i*2.7);
 const f=frame(T,ground(u+25,e*16,.11),-.38*e),slab=0x958b7c;
 B.box(f,0,1.05,0,5.62,2.65,3.73,slab,'concrete');
 B.box(f,0,2.32,0,5.88,.21,4.02,0x71665d,'oxide');
 B.box(f,-1.03,1.13,1.89,1.42,1.98,.103,0x655951,'oxide');
 for(let i=0;i<6;i++)B.box(f,1.33,.88+i*.198,1.884,1.28,.102,.093,0x4e514b,'oxide');
 for(let i=0;i<3;i++)B.box(f,-.9,-.13+.087*i,2.84-i*.178,1.9,.21+.091*i,.43,slab,'concrete');
 postSign(ctx,u-31,e,8.9,site,4.27,1.27,3.27);
}
function* buildSalt(ctx){
 const {T,B,ground,R,low,length}=ctx;
 for(const e of [-1,1]){
  // Crust plates track each capillary edge; moderate size keeps them on the
  // sampled ground even through the rolling transitions into this subregion.
  for(let j=0;j<(low?58:161);j++){
   if(j>0&&j%29===0)yield;
   const u=3+R()*Math.max(1,length-7),x=e*(28+R()*87),r=.41+R()*2.76,a=R()*TAU;
   const cap=ground(u,x,.189+R()*.048),p=[];
   const c=[0xc0b09a,0xbfb599,0xb6ae96,0xb8ab8d,0xc6bca5][Math.floor(R()*5)];
   for(let k=0;k<6;k++){
    const f=a+TAU*k/6;
    p.push(ground(u+Math.cos(f)*r,x+Math.sin(f)*r*(.4+R()*.48),.121+R()*.047));
   }
   for(let k=0;k<6;k++)B.tri(cap,p[k],p[(k+1)%6],c,'concrete');
  }
 }
}
function saltgrass(ctx,u,x,scale){
 const {T,B,ground,R,low}=ctx,o=ground(u,x,-.065),f=frame(T,o,R()*TAU,(R()-.5)*.61);
 for(let j=0;j<(low?6:11);j++){
  const a=j*TAU/11+R()*.55,dx=Math.cos(a)*scale,dz=Math.sin(a)*scale,h=scale*(.45+R()*.98);
  const base=f((R()-.5)*.1,-.14,(R()-.5)*.1),k=f(dx*.24,h*.39,dz*.23),tip=f(dx*(.71+R()*.21),h,dz*(.77+R()*.19));
  B.beam(base,k,.013,0x746148,'vegetation',3,false,.009);B.beam(k,tip,.009,0xa6885a,'vegetation',3,false,.003);
  const m=k.clone().lerp(tip,.46);
  B.tri(m,f(dx*.63,h*.82,dz*.46),f(dx*.56,h*.55,dz*.95),j%3?0x9b8357:0xb4a06b,'vegetation');
 }
}


function saltHash(i,j,s){
 let n=(Math.imul(i|0,0x9e3779b1)^Math.imul(j|0,0x6fc1d345)^s)|0;
 n=Math.imul(n^(n>>>15),0x77c52297);n=Math.imul(n^(n>>>13),0x5c883169);
 return ((n^(n>>>15))>>>0)/4294967296;
}
// Dry hardpan is one connected *bed*, not scattered white stones: clipped
// neighboring cells leave capillary cracks and folded salt-clay crust lips.
// Exact route metres seed the tiling, even when a cell crosses a stream seam.
function* polygonSaltBed(ctx){
 const {B,T,ground,low,start,length}=ctx,end=start+length;
 if(Math.max(saltRoadway(start),saltRoadway(.5*(start+end)),saltRoadway(end))<.001)return;
 const period=low?7.9:5.63,stepX=low?5.03:3.8,n=low?3:4,edge=6.68;
 const bin=(s)=>Math.floor(s/period);
 const L0=bin(start)-2,L1=bin(end)+2;
 const saltHue=[0xe8dcc7,0xd6c9b0,0xe0d1bc,0xe4dbc8,0xdacdb9,0xd4c5b0];
 const under=[0x9f8d74,0xa8916f,0xa79376,0xb09f85];
 const locality=(s,x,e)=>.62+.27*Math.sin(s*.017+.13*x+2.91*e+.67*Math.sin(s*.0034))+.166*Math.cos(s*.042+x*.11);
 for(const e of [-1,1]){
  const seed=e<0?932047:132937;
  const seedPoint=(i,j)=>{
   const h=saltHash(i,j,seed);
   const s=period*(i+.15+.63*h)+2.04*Math.sin(j*2.31);
   const ridge=.70*Math.sin(s*.0152+e*.86)+.44*Math.sin(s*.0339+e*2.8);
   return {s,x:edge+stepX*(j+.19+.59*saltHash(i,j,seed+331))+ridge};
  };
  for(let i=L0;i<=L1;i++){
   if(i>L0&&(i-L0)%3===0)yield;
   for(let j=0;j<n;j++){
    const root=seedPoint(i,j),s=root.s,x=root.x,p=saltRoadway(s);
    if(s<start||s>=end||p<.016)continue;
    const cover=locality(s,x,e)*p,ease01=ease(.263,.648,cover+(n-j)*.033);
    if(ease01<.127)continue;
    const inner=edge+.96*Math.sin(s*.0217+e*.84)+.54*Math.sin(s*.048+e*2.13);
    const outer=23.88+2.1*Math.sin(s*.0287-.15*e);
    let shape=[[s-period,inner],[s+period,inner],[s+period,outer],[s-period,outer]];
    for(let ix=-1;ix<=1&&shape.length>=3;ix++)for(let jx=-1;jx<=1&&shape.length>=3;jx++){
     if(ix===0&&jx===0)continue;
     const q=seedPoint(i+ix,j+jx),nx=q.s-s,ny=q.x-x,midS=(q.s+s)*.5,midX=(q.x+x)*.5,newShape=[];
     function width(pt){return (pt[0]-midS)*nx+(pt[1]-midX)*ny;}
     let a=shape.at(-1),wa=width(a);
     for(const b of shape){
      const wb=width(b),i0=wa<=0,i1=wb<=0;
      if(i0!==i1){const f=wa/(wa-wb);newShape.push([lerp(a[0],b[0],f),lerp(a[1],b[1],f)]);}
      if(i1)newShape.push(b);a=b;wa=wb;
     }
     shape=newShape;
    }
    if(shape.length<3)continue;
    const seedR=saltHash(i,j,seed+771),rimH=(.016+p*.033+seedR*.049)*ease01,old=shape.length;
    const rise=.031+.046*ease01,rib=.041+.076*seedR;
    const fc=shape.reduce((q,t)=>[q[0]+t[0]/old,q[1]+t[1]/old],[0,0]);
    const bedTaper=y=>.13+.87*ease(0.,1.89,y-inner);
    const ctr=ground(fc[0]-start,e*fc[1],(rise+rimH*.43)*bedTaper(fc[1]));
    const crown=[],keel=[],cap=[];
    const style=Math.floor(saltHash(i,j,seed+5927)*saltHue.length);
    for(let k=0;k<old;k++){
     const a=shape[k],ds=a[0]-fc[0],dx=a[1]-fc[1],rr=Math.hypot(ds,dx),ps=saltHash(i*19+k,j,seed+441);
     const t=Math.max(.59,1-rib/Math.max(rr,.38)),h=rimH*(.7+.51*ps);
     const ls=fc[0]+ds*t,lx=fc[1]+dx*t;
     crown.push(ground(ls-start,e*lx,(h+rise)*bedTaper(lx)));
     keel.push(ground(a[0]-start,e*a[1],.008));
     const cx=fc[1]+dx*t*.61;
     cap.push(ground(fc[0]+ds*t*.61-start,e*cx,(rise+.53*h)*bedTaper(cx)));
    }
    const flat=saltHue[style],rim=saltHue[(style+1)%saltHue.length],dry=under[style%under.length];
    for(let k=0;k<old;k++){
     const n=(k+1)%old;
     const roadward=shape[n][1]<inner+.21&&shape[k][1]<inner+.21;
     if(!roadward)B.quad(keel[n],keel[k],crown[k],crown[n],dry,'concrete');
     B.quad(crown[n],crown[k],cap[k],cap[n],rim,'evaporite');
     B.tri(ctr,cap[n],cap[k],flat,'evaporite');
    }
   }
  }
 }
}

function* dryLedges(ctx){
 const {T,B,R,ground,road,low,length,start}=ctx;
 for(const e of [-1,1]){
  const at=s=>(e<0?foldEnvelope(s):westernLip(s));
  if(Math.max(at(start),at(start+length*.5),at(start+length))<.007)continue;
  const rows=Math.ceil(length/(low?12.8:7.6));
  const palette=e<0?[0x987965,0xab795a,0xa5674c,0xbc8a68,0xc29772,0x9f7661]:[0x8d715f,0x9d7154,0xb87e57,0xa48262,0xc39a72,0x9d7b63];
  let prev=null;
  for(let j=0;j<=rows;j++){
   if(j>0&&j%12===0)yield;
   const u=length*j/rows,s=start+u,w=at(s);
   const q=Math.sin(s*.033+e*.51),d=Math.sin(s*.018+e*2.1),k=Math.sin(s*.071+d*.95),drift=e*(11+3.77*d+1.14*q);
   const rise=(2.3+1.73*d+1.36*k+1.5*q)*w;
   // Shoulder, undercut foot, narrow iron-rich layers, reedier top and talus
   // backward into the procedural toe, no upright box side or floating plate.
   const c=[[-1.8,-.28],[-.94,.07],[0,.26],[1.03,.44],[1.91,.67],[3.62,.94],[6.51,.91],[10.91,.61],[16.83,.24],[20.16,-.26]];
   const P=c.map(([d,h],i)=>ground(u,e*Math.max(6.36,e*drift+d+(i>=4?1.91:1.14)*Math.sin(s*.068+i*.78)),h*Math.max(0,rise)-.1*(1-w)));
   if(prev&&w>.001)for(let i=0;i<P.length-1;i++){
    const color=palette[Math.min(5,i===1?0:i<3?1:i<6?i-1:5)];
    B.quad(prev[i],prev[i+1],P[i+1],P[i],color,'stone');
   }
   prev=P;
  }
  for(let i=0;i<(low?21:41);i++){
   if(i>0&&i%11===0)yield;
   const u=R()*length,s=start+u,amp=at(s),d=7.31+R()**1.69*10.2,r=.12+R()**2.38*(.25+amp*.93);
   rubble(ctx,u,e*(d+r*.69),r);
   if(R()<.35)saltgrass(ctx,u+1.01,e*(d+.62),.24+R()*.42);
  }
 }
 const beacons=[{at:25660,e:-1,x:85,h:77,r:29,shade:sandstones[2]},{at:75660,e:1,x:87,h:72,r:27,shade:sandstones[4]}];
 for(const f of beacons.filter(f=>f.at>=start&&f.at<start+length)){
  const u=f.at-start,x=f.e*f.x;
  for(let i=0;i<3;i++){
   const h=f.h*(1-.15*i),ux=u+i*38,x2=x+f.e*(i%2)*14;
   profileRock(T,B,ground(ux,x2,-h*.22),f.r*(1-.12*i),h,38.4+i*2.7,R,{type:'spire',clearOf:road,seatGround:ground,hues:f.shade,edges:low?18:35,yaw:.24*f.e+i*.26,lean:.31*f.e});yield;
  }
 }
}


function* windArch(ctx){
 const {T,B,R,road,ground,low,start,length}=ctx;
 const at=25421;if(at<start||at>=start+length)return;
 const u=at-start,e=-1,base=ground(u,e*51,-.1),f=frame(T,base,-.328,.015);
 const n=low?16:27,m=low?7:11,strata=[0xa87358,0xb18a6c,0x8f6658,0x93674f,0xad7c60,0x917163,0xb28365,0x9d6a58];
 const points=[];
 for(let i=0;i<=n;i++){
  if(i>0&&i%7===0)yield;
  const t=i/n,theta=t*Math.PI;
  const x=27*Math.cos(theta)+2.01*Math.sin(theta*3.23),y=35.19*Math.sin(theta)+1.35*Math.sin(theta*5.0)-.43;
  const layers=4.7+8.0*Math.pow(1-Math.sin(theta),3)+1.17*Math.sin(theta*7)+2.4*Math.pow(Math.sin(theta),3);
  const curve=.09+.15*Math.cos(theta*4.7),w=3.34+2.16*Math.sin(theta)+3.17*Math.pow(1-Math.sin(theta),2);
  const row=[];
  const dY=Math.cos(theta),dX=Math.sin(theta);
  for(let j=0;j<m;j++){
   const b=j*TAU/m,r=.93+.14*Math.cos(i*.42+b*2.04)+.09*Math.sin(b*5+theta*2.4)+(R()-.5)*.13;
   const p=f(x+layers*dY*Math.cos(b)*r,y+layers*dX*Math.cos(b)*r,w*Math.sin(b)+curve*layers+2.79*Math.sin(theta*2));
   if(i<=1||i>=n-1){
    const s=-p.z,lat=p.x-road(s,0).x;p.y=Math.min(p.y,ground(s,lat).y+(i===0||i===n?-.55:1.3));
   }
   row.push(p);
  }
  if(i){
   const prev=points[i-1];
   for(let j=0;j<m;j++){
    const k=(j+1)%m;
    B.quad(prev[k],prev[j],row[j],row[k],strata[(j+i%3)%strata.length],'stone');
   }
  }
  points.push(row);
 }
 for(const k of [0,1]){
  const off=k===0?-74:-26;
  for(let i=0;i<6;i++)rubble(ctx,u+(R()-.5)*24.61,off+(R()-.5)*10.27,.33+R()*2.12);
 }
}


function roadsideCulvert(ctx,u){
 const {T,B,ground,road,signs,low}=ctx,side=1;
 const f=frame(T,ground(u,11.89,.29),-.69,.016),concrete=0x958574,keel=0x807262,oxide=0x6c5042;
 const n=low?9:15,z=1.08;
 // A real open roof in section, with a shallow, dark barrel inside the
 // concrete headwall rather than a black square painted on a closed block.
 const inside=[],outside=[],tunnel=[],top=[];
 const neck=1.56;
 for(let j=0;j<=n;j++){
  const t=Math.PI*j/n,x=1.17*Math.cos(t),y=.14+1.26*Math.sin(t);
  inside.push(f(x,y,z));
  outside.push(f((1.43+.035*Math.sin(j*2.13))*Math.cos(t),.14+1.53*Math.sin(t),z+.05));
  tunnel.push(f(x*.93,y-.04,-2.82));
  top.push(f(1.43*Math.cos(t),2.12+.07*Math.sin(j*.36),z-.12));
 }
 for(let j=0;j<n;j++){
  B.quad(inside[j],inside[j+1],outside[j+1],outside[j],j%4===1?keel:concrete,'concrete');
  B.quad(inside[j+1],inside[j],tunnel[j],tunnel[j+1],j%3?0x564b42:0x655851,'concrete');
  B.quad(outside[j+1],outside[j],top[j],top[j+1],j%5===1?0x8b7865:concrete,'concrete');
  const gap=inside[j].clone().lerp(outside[j],.29);B.beam(gap,outside[j].clone().lerp(top[j],.18),.018,0x635947,'oxide',4);
 }
 B.box(f,0,.83,-2.77,2.81,1.61,.19,0x35302e,'concrete');
 for(const x of [-1.77,1.77])B.box(f,x,.94,.691,.73,2.39,.73,concrete,'concrete');
 B.box(f,0,2.15,.684,4.26,.179,1.281,0xa59682,'concrete');
 B.box(f,0,-.47,-.32,4.81,.82,4.39,keel,'concrete');
 B.quad(f(-1.07,.128,z+.041),f(1.07,.128,z+.041),f(1.17,.071,-2.89),f(-1.17,.071,-2.89),0x49413b,'concrete');
 for(const e of [-1,1]){
  B.quad(f(e*2.09,1.74,1.07),f(e*3.88,.36,3.37),f(e*3.88,-.73,3.37),f(e*2.09,-.91,1.07),keel,'concrete');
  B.beam(f(e*2.1,1.755,1.075),f(e*3.88,.39,3.37),.078,concrete,'concrete',4);
 }
 for(let k=0;k<4;k++){
  const a=f(-.935+k*.626,.351+(k%2)*.327,1.161);
  const b=f(-.84+k*.604,1.08+(k%2)*.115,.39);
  B.beam(a,b,.035,oxide,'oxide',5);
 }
 // One corroded barrier marks the hazardous bank, not the driving lane.
 const p=frame(T,ground(u-4.46,8.11,.03),.058,.071);
 for(const x of [-.73,.83])B.box(p,x,.31,0,.102,1.06,.097,oxide,'oxide');
 signPanel(T,B,signs,p,.051,.91,.063,2.21,.735,'#b69b65','DRAIN 14','SERV. TRACK CLOSED',true);
 for(let k=0;k<6;k++){
  const u0=u-.92-k*2.51,x=11.13+Math.sin(k*.49)*1.12;
  const a=ground(u0,x-.88,.028),b=ground(u0,x+1.02,.03),c=ground(u0-2.76,x+1.07,.028),d=ground(u0-2.76,x-.67,.015);
  B.quad(a,d,c,b,k%3?0x886454:0x795849,'talus');
 }
}
function* sandstoneToe(ctx,seed){
 const {T,B,road,ground,start,length,low}=ctx,e=1,end=start+length;
 if(Math.max(redWash(start),redWash(start+length*.5),redWash(end))<.014)return;
 let rng=seed^0x2d2b6291;
 const R=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296);
 const steps=Math.ceil(length/(low?12.8:7.4));
 const shelves=[[0,-.14],[1.31,.07],[2.66,.23],[3.69,.42],[4.67,.60],[6.07,.858],[8.53,.81],[11.19,.99],[16.16,.73],[22.15,.46],[30.43,.25],[44.63,.10],[54.39,-.28]];
 const hue=[0x9b7f6c,0xa9836c,0xa77366,0xa7705e,0xa37462,0xb28469,0x9d6e61,0xb2846b,0xaa7b69,0xb48872,0xa97661,0xb08872];
 let prev=null;
 for(let j=0;j<=steps;j++){
  if(j>0&&j%10===0)yield;
  const u=length*j/steps,s=start+u,field=redWash(s),a=Math.sin(s*.0183),b=Math.cos(s*.0361-.32*a),c=Math.sin(s*.077+1.08*a);
  const flow=ease(-.72,.54,.58*a+.57*b+.26*c);
  const bedding=.58+.42*Math.sin(s*.041+a*.73);
  const culvertRelief=1.-ease(5.2,14.9,Math.abs(s-84096));
  const rise=field*(.88+5.48*flow+.96*bedding)*(1.-culvertRelief*.77);
  const foot=12.38+2.71*Math.sin(s*.011+a*.97)+2.19*c+(1.-flow)*3.31+2.8*culvertRelief;
  const row=shelves.map(([x,y],i)=>{
   // The drainage slots widen downslope. Slip planes turn with each curve,
   // instead of keeping all twelve layers parallel to the driving line.
   const drainage=Math.sin(s*.0866-.06*x+.65*Math.sin(s*.0124));
   const neck=1.-ease(.032,.31,Math.abs(drainage));
   const swash=.95*Math.sin(s*.031+i*.493)+(.66+.138*x)*Math.sin(s*.056+i*.491)+.34*Math.cos(s*.101+i*.83);
   const dx=Math.max(7.25,foot+swash+x*(.80+.35*flow));
   const slice=field*(.17+.83*ease(6.8,15.2,dx));
   const erosion=(-.38-1.23*neck)*ease(1.18,5.43,x)*(1.-ease(15.1,53.,x));
   const buckle=.36*Math.sin(s*.061-.37*x)*ease(1.25,7.1,x)*(1.-ease(21.7,50.,x));
   return ground(u+slice*(a*.62+.82*b)*x*.058,dx,y*rise*(.36+.64*slice)+field*(erosion+buckle)-(1-field)*1.13);
  });
  if(prev&&field>.014)for(let i=0;i<row.length-1;i++){
   const out=prev[i],up=prev[i+1],near=row[i],far=row[i+1];
   const selected=hue[Math.min(hue.length-1,i+(bedding>.8&&i>1?1:0))];
   B.quad(out,near,far,up,selected,i>2&&i<8?'stone':'talus');
  }
  prev=row;
 }
 // Toe blocks have slid out of the layers, crossing the small runoff
 // channels rather than forming rows; their bases stay on the ground.
 for(const set of [[84032,15.1,7.1],[84080,19.2,5.8],[84135,12.9,6.1],[84219,18.7,5.2],[84345,14.3,6.6],[84511,20.3,5.4],[85038,14.8,6.3]]){
  const [s,x,spread]=set;
  if(s<start||s>=end)continue;
  yield;
  const u=s-start;
  for(let j=0;j<(low?4:8);j++){
   const size=.33+(1.-j/8)*R()**1.73*1.19,w=x+(R()-.4)*spread;
   profileRock(T,B,ground(u+(R()-.5)*17.31,w,-.19),size*(1.31+R()*.58),size*(1.+R()*.72),size*(1.33+R()*.71),R,
    {type:'shale',hues:sandstones[j%3],edges:low?6:8,yaw:(R()-.5)*1.78,lean:(R()-.5)*.39});
  }
 }
 const extra=low?13:32;
 for(let i=0;i<extra;i++){
  if(i>0&&i%11===0)yield;
  const u=length*(.04+.92*R()),s=start+u,drain=redWash(s);
  if(drain<.21)continue;
  const x=8.05+5.83*R()**1.58+3.19*Math.sin(s*.013+s*.007),size=.089+.77*R()**2.41;
  rubble({...ctx,R},u,Math.max(7.43,x+size),size);
 }
 const at=84096;if(at>=start&&at<end)roadsideCulvert({...ctx,R},at-start);
}

function* paleoriver(ctx,seed){
 const {T,B,ground,road,start,length,low,signs}=ctx,end=start+length;
 if(end<91830||start>95220)return;
 const at=93389,n=at-start;
 let state=seed^0x33e21d09;
 const R=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 // Stone at the channel rather than sprayed across the plain: fractured
 // beds tumble from the outer side and settle in the bends.
 for(let j=0;j<(low?19:43);j++){
  if(j&&j%10===0)yield;
  const u=4+R()*Math.max(1,length-8),s=start+u,w=riverCut(s);
  if(w<.17)continue;
  const f=j%3===0?.2+.18*R():.63+.23*R();
  const x=innerBank(s)+riverBreadth(s)*f,weight=w*(.8+.6*R()),size=(.20+R()**1.91*1.13)*weight;
  const foot=ground(u,Math.max(12.,x),-.20*size),tones=j%4===1?sandstones[1]:sandstones[2];
  profileRock(T,B,foot,size*(1.35+R()*.92),size*(.61+R()),size*(1.47+R()*.84),R,
    {type:'shale',hues:tones,edges:low?5:8,yaw:.22+.89*R(),lean:(R()-.5)*.37});
 }
 if(at<start||at>=end)return;
 // A pre-abandonment gauge at the head of a dry channel, kept outside the
 // sweep of the old asphalt. The cable and gauge terminate at real footings.
 const seat=Math.max(11.95,Math.min(16.2,innerBank(at)+1.98));
 const rim=ground(n,seat,.24),lip=frame(T,rim,-.39,.024);
 const dark=0x574943,rust=0x83614b,alloy=0x92877e,con=0xa39583,plaster=0xa5957f;
 const y=[.31,1.06,1.76,2.56,3.43,4.19],w=2.88;
 for(const e of [-1,1]){
  const x=seat+e*.92,s=n+(e*.81),p=ground(s,x,-.24);
  const af=frame(T,p,-.39,.026);
  B.box(af,0,.06,0,1.01,.88,1.01,con,'concrete');
  for(const dz of [-.58,.58])B.beam(lip(e*w*.44,-1.18,dz),lip(e*w*.39,4.19,dz*.83),.073,dark,'oxide',6,true);
  for(let j=0;j<y.length-1;j++){
   B.beam(lip(e*w*.41,y[j],-.57),lip(e*w*.40,y[j+1],.57),.036,rust,'oxide',5);
   B.beam(lip(e*w*.40,y[j],.57),lip(e*w*.39,y[j],-.57),.046,dark,'oxide',5);
  }
  B.beam(lip(e*w*.42,4.12,0),lip(e*w*.37,5.01,0),.043,alloy,'oxide',5);
 }
 for(const rz of [-.65,.654])B.beam(lip(-1.42,4.175,rz),lip(1.42,4.175,rz),.063,dark,'oxide');
 for(let j=0;j<9;j++)if(j!==4)B.box(lip,-1.13+j*.265,4.141,.02,.238,.089,1.37,j%3?rust:dark,'sheet');
 const hut=frame(T,lip(.36,4.21,-.15),-.39,.013);
 B.box(hut,0,.34,0,.9,.681,.61,plaster,'concrete');
 B.box(hut,-.03,.42,.309,.7,.089,.012,dark,'glass');
 B.box(hut,.04,.713,-.014,1.052,.085,.804,alloy,'sheet');
 // The old flood staff sits on the face of the service foot, separate
 // from the nearby utility line. Plate, channel rung and retaining toes
 // were physically different parts, each traps rust at different heights.
 const pole=frame(T,ground(n+2.8,seat+1.95,-.155),-.49,-.087);
 B.box(pole,0,1.726,0,.289,3.86,.26,alloy,'oxide');
 B.box(pole,.005,1.69,.171,.37,3.21,.067,0xc6b79c,'concrete');
 for(let j=0;j<19;j++){
  const wide=j%5===0||j%5===1,d=wide?.24:.102;
  B.box(pole,-.134+d*.5,.19+j*.161,.216,d,wide?.031:.021,.022,j%5===0?0x866057:0x685d59,'oxide');
 }
 B.beam(pole(-.181,.43,.08),pole(.79,-.68,-.51),.062,dark,'oxide',5,true);
 B.beam(pole(.12,2.79,.08),lip(1.24,3.54,.16),.042,rust,'oxide',5,true);
 B.box(pole,0,-.22,0,.87,.57,.833,plaster,'concrete');
 const toe=ground(n+12.1,innerBank(at+12.1)+riverBreadth(at+12.1)*.7,.030),bottom=frame(T,toe,-.36,.019);
 for(let j=0;j<5;j++)B.box(bottom,0,.19+j*.20,j*.597,.77+j*.156,.412+j*.397,1.01,con,'concrete');
 B.beam(bottom(.33,-.12,.19),bottom(.31,2.92,2.10),.064,rust,'oxide',6,true);
 B.wire(lip(1.36,3.89,.1),bottom(.31,2.88,2.10),1.51,.024,dark,'oxide',12);
 const marker=frame(T,ground(n-13.57,8.88,.024),-.108,.043);
 B.box(marker,0,.66,0,.113,1.86,.132,dark,'oxide');
 signPanel(T,B,signs,marker,.08,1.43,.10,2.26,.71,'#baa681','RED TRACE','WATER GAUGE 06',true);
 yield;
 // Fallen narrow pipes emerge where the old contour meets the scoured bank.
 for(let j=0;j<(low?6:11);j++){
  const us=n-16.8-j*4.21,x=innerBank(start+us)+2.+R()*5.5;
  const a=ground(us,x,.18+R()*.55),b=ground(us-2.3-R()*1.1,x+.7+R()*1.59,.064);
  B.beam(a,b,.073+R()*.049,j%2?rust:dark,'oxide',6,true);
 }
}

function layeredSlate(T,B,road,ground,u,x,wide,long,rise,R,low,depth){
 const n=low?8:13,rows=[],roll=.157+.138*R(),yaw=.33+R()*.58;
 const soil=ground(u,x,-.32),f=frame(T,soil,yaw,roll);
 const shape=Array.from({length:n},(_,i)=>.8+.31*R()+.23*Math.sin(i*.697));
 // Hard cream cap over rusty grey laminations and an undercut socket.
 // These slabs carry the same dip within a neighbour group, not rotated rocks.
 const rings=[[-.64,1.21],[-.07,1.04],[.184,.973],[.313,.909],[.356,.996],[.48,.871],[.532,.831],[.653,.865],[.748,.761],[.877,.73],[.94,.766],[1,.691]];
 const clay=[0x8f7565,0x8d796b,0x9a7b68,0x786762,0xac8d78,0x8a7268,0x7a6867,0x9c8676,0x998477,0xb69b82,0xad9984];
 for(let j=0;j<rings.length;j++){
  const [e,r]=rings[j],row=[];
  for(let i=0;i<n;i++){
   const a=i*TAU/n,rr=shape[i],d=wide*(r*rr*Math.cos(a)-.47*e),z=long*(r*rr*Math.sin(a)+.19*e);
   const h=rise*(e+.084*Math.cos(a+1.79)*Math.max(.18,j*.07))
    +.19*Math.sin(i*.77+j*.42)-.07*Math.cos(j*.81),p=f(d,h,z);
   if(j<2){
    const st=-p.z,L=p.x-road(st,0).x,q=ground(st,L,-.34+.18*j);
    p.y=Math.min(p.y,q.y);
   }
   row.push(p);
  }
  if(j){
   const q=rows[j-1],face=clay[j-1];
   for(let i=0;i<n;i++){const k=(i+1)%n;B.quad(q[k],q[i],row[i],row[k],
    depth>0&&j<5&&i%3===1?0x7e6e66:face,'stone');}
  }
  rows.push(row);
 }
 const top=rows.at(-1),q=f(-.34*wide,rise*1.036,-.02*long);
 for(let i=0;i<n;i++){const j=(i+1)%n;B.tri(q,top[i],top[j],i%3===0?0xa9917b:0xbba48c,'stone');}
}
function* slateEscarpments(ctx,seed){
 const {T,B,ground,road,start,length,low}=ctx,end=start+length;
 if(end<52210||start>55160)return;
 const sites=[[52694,31.8,56.0,.82],[53045,24.2,47.1,.86],[53684,19.8,72.7,1.03],[54041,27.9,51.3,.75],[54485,24.5,42.1,.73]];
 let m=seed^0x10f97a61;const R=()=>((m=(Math.imul(1664525,m)+1013904223)>>>0)/4294967296);
 for(const [at,x,run,stretch] of sites){
  if(at<start||at>=end)continue;
  const u=at-start,count=low?7:12;
  for(let j=0;j<count;j++){
   if(j&&j%4===0)yield;
   const t=j/(count-1),rise=stretch*(.9+3.81*Math.sin(Math.PI*t)**.83)*(1+.32*R());
   const us=u+run*(t-.19)+(R()-.5)*3.9,w=stretch*(1.62+4.0*R()**.86),usLong=stretch*(2.66+4.91*R());
   const p=Math.max(12.7+w*1.24,x+5.91*t+3.51*Math.cos(t*3.9+.93)+(R()-.5)*4.39);
   layeredSlate(T,B,road,ground,us,p,w,usLong,rise,R,low,j%4);
   if(j%2===0)rubble({...ctx,R},us-3.8,p-2.45,.37+R()*.44);
  }
  yield;
 }
}

function* scree(ctx,kind){
 const {T,B,ground,R,low,length}=ctx;
 for(const side of [-1,1]){
  for(let j=0;j<(low?20:53);j++){
   if(j>0&&j%11===0)yield;
   const u=7+R()*Math.max(1,length-14),offset=6.75+R()**2.4*30,r=.09+R()**3*(kind===3?.48:1.18);
   rubble(ctx,u,side*(offset+r*1.27),r);
   if(j%3===2&&kind!==3)saltgrass(ctx,u+1.71,side*(offset+R()*1.67),.22+R()*.69);
  }
 }
}
export function* buildSection({THREE:T,group,index,start,globalStart,length,low,seed,rand,road,ground,widthAt,zone,anchor,atlasStock,atlasShade}){
 const R=rand,B=meshBatch(T,group,anchor,zone?.t0??globalStart-start),signs=[],ctx={T,B,R,low,road,ground,length,start,signs,group,seed,widthAt,atlasStock,atlasShade};
 const mid=start+length*.5,reg=part(regions,mid),kind=reg.index,salt=varying(reg,3);
 const sites=milestones.filter(a=>a.at>=start&&a.at<start+length);
 const roadsAcross=sites.some(x=>x.kind==='broken'||x.kind==='arch');
 yield* saltLineGeology(ctx,kind,milestones);
 yield* roadsideWorks(ctx);
 yield* tiltedShelf(ctx);
 for(const side of [-1,1]){
  if(!roadsAcross&&!sites.some(s=>s.side===side)&&R()>.34&&length>80){
   weatheredFence(T,B,ground,14+R()*37,side,7.25,Math.min(length-69,31+R()*139),R,0x625448);
  }
  for(let j=0;j<2;j++){
   const u=length*(.25+j*.47)+(R()-.5)*24;
   alertPost(T,B,ground(u,side*(6.31+R()*.39),.01),(R()-.5)*.43,.594+R()*.25);
  }
 }
 if(salt>.47)yield* buildSalt(ctx);
 yield* polygonSaltBed(ctx);
 yield* dryLedges(ctx);yield* windArch(ctx);
 yield* sandstoneToe(ctx,seed);
 yield* paleoriver(ctx,seed);
 yield* slateEscarpments(ctx,seed);
 yield* scree(ctx,kind);
 for(const site of sites){
  const u=site.at-start;
  if(site.kind==='arch')gate(ctx,u,site);
  else if(site.kind==='stop')yield* canopy(ctx,u,site);
  else if(site.kind==='broken'){
   if(site.at===104840){yield* splitInterchange(ctx,u);scatteringSlots(ctx,u,false);postSign(ctx,u-69,site.side,8.63,site,5.88,1.49,3.26,true);}
   else ruinBridge(ctx,u,site);
  }
  else if(site.kind==='wash')wash(ctx,u,site);
  else if(site.kind==='freight')yield* freight(ctx,u,site);
  else if(site.kind==='salt'&&site.at!==39420)saltPlate(ctx,u,site);
  else if(site.kind==='relay')relay(ctx,u,site);
  yield;
 }
 if(!sites.length&&length>80){
  if(start>399&&R()<(kind===3?.055:.13)){
   const u=length*(.19+R()*.7),side=R()<.54?-1:1;
   parkedTruck(T,B,ground(u,side*(8.4+R()*4.68),.023),R()*1.12-.65,[0x79584a,0x788281,0x624742,0xa18765][kind%4],R);
  }
  if(start>399&&kind!==3&&R()>.56&&length>111){
   const side=R()>.45?1:-1;let prior;
   const us=4+R()*61;
   for(let j=0;j<Math.min(5,1+Math.floor((length-us)/42));j++){
    const u=us+j*39.53,x=side*(8.52+R()*.72),base=ground(u,x,-.018),F=frame(T,base,side*.096,(R()-.5)*.19),hq=5.3+R()*2.57;
    B.beam(F(0,-1.16,0),F(0,hq,0),.129,0x605247,'oxide',5);
    B.box(F,0,hq-.232,.04,2.37,.136,.148,0x5e5148,'oxide');
    const c=[F(-.94,hq-.002,.041),F(.92,hq+.04,.042)];
    for(let e=0;e<2;e++){B.beam(c[e],c[e].clone().add(new T.Vector3(0,.166,0)),.090,0x7c7765,'concrete',6,true);if(prior)B.wire(prior[e],c[e],1.19+R()*.71,.026,0x433d3a,'oxide',8);}
    prior=c;
   }
  }
  if(start>399&&R()<(kind===3?.05:.12))railTower(T,B,ground(length*(.3+R()*.41),(R()<.5?-1:1)*(25+R()*22),.002),R()*.5,(R()-.5)*.24,15.3+R()*9.2);
 }
 yield;
 yield* ordinaryRelief(ctx,0);
 yield* B.finish('Salt Line / '+regions[kind][1]);
 for(const mesh of group.children)if(mesh.name.startsWith('Salt Line / '))atlasShade?.(mesh.material,.76);
 if(start+length>39050&&start<39640){
  // Keep the process plot outside the large salt-bed batch. Phased builds
  // must not extend the existing fixed-cost dry crust upload slice.
  const works=meshBatch(T,group,anchor,zone?.t0??globalStart-start),wc={...ctx,B:works};
  yield* saltLeveeRemnants(wc);
  const mark=sites.find(x=>x.at===39420);
  if(mark)yield* brineWorks(wc,mark.at-start,mark);
  yield* works.finish('Brine process plot');
 }
 yield* fitShoulder({THREE:T,group,ground,widthAt,length,start,zone,low},'sandstone');
 yield;
 textureSigns(T,group,signs);
 if(start<104863&&start+length>104725)deckShade(ctx,104840-start);
 yield* windReach(ctx,0);
}
export const lightPaths=ctx=>{if(!ctx.low)giveAridLight(ctx,false);};
export function createEnvironment({THREE:T,scene,renderer,low,zone}){
 // Reference the chapter once, not a repeating clock or moving renderer origin.
 const artSky=aridSky({THREE:T,scene,low,zone},false);
 const windEpoch=Math.floor((zone?.t0??0)/42000)*2000;
 const data=[],n=low?175:430;
 for(let i=0;i<n;i++){
  const k=(q)=>{const j=Math.sin(i*72.662+q*51.717)*49672.56;return j-Math.floor(j)};
  data.push(k(1)*51,k(2)*9,k(3)*108);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));
 const uniforms={elapsed:{value:0},station:{value:0},height:{value:1},weight:{value:0},amount:{value:.7}};
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float elapsed,station,height,weight,amount;varying vec2 sw;
    void main(){
     float z=mod(position.z+station,108.)-101.;
     float x=mod(position.x+elapsed*(.43+.053*position.y),51.)-25.5;
     float y=position.y-3.1+.41*sin(position.z+elapsed*.67);
     vec3 p=cameraPosition+vec3(x,y,z);
     vec4 mv=viewMatrix*vec4(p,1.);
     float d=max(-mv.z,.12);
     sw=vec2(smoothstep(-101.,-74.,z)*(1.-smoothstep(-11.,-6.,z))*
       (1.-smoothstep(19.,25.,abs(x)))*weight*amount,position.y);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp((.046+.046*sin(position.z*17.3))*height/d,1.,3.7);
    }`,
   fragmentShader:`varying vec2 sw;
    void main(){float a=1.-smoothstep(.16,.5,length(gl_PointCoord-.5));
     gl_FragColor=vec4(mix(vec3(.96,.65,.34),vec3(.93,.78,.63),sw.y/8.9),a*sw.x*.39);
    }`
 });
 const way=new T.Points(g,m);way.name='Low wind sand drift';way.frustumCulled=false;way.renderOrder=4;scene.add(way);

 // Ground-height dust curtains. The opacity envelope disappears at both ends,
 // so they can roll through the canyon without a screen-locked opaque layer.
 const ribbonP=[],ribbonUV=[],ribbonId=[],ix=[];
 for(let j=0;j<(low?5:9);j++){
  const a=ribbonP.length/3;
  ribbonP.push(-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0);
  ribbonUV.push(0,0,1,0,1,1,0,1);
  ribbonId.push(j+1,j+1,j+1,j+1);
  ix.push(a,a+1,a+2,a,a+2,a+3);
 }
 const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(ribbonP,3));
 g2.setAttribute('uv',new T.Float32BufferAttribute(ribbonUV,2));
 g2.setAttribute('veil',new T.Float32BufferAttribute(ribbonId,1));g2.setIndex(ix);
 uniforms.vel={value:new T.Vector3()};uniforms.chX={value:0};uniforms.veilTravel={value:0};
 const m2=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,transparent:true,uniforms,
  vertexShader:`attribute float veil;uniform float veilTravel,elapsed,chX;uniform vec3 vel;varying vec3 q;varying vec2 cell;
   void main(){
    float s=mod(veilTravel+veil*61.37,438.)-410.;
    float w=37.+16.9*sin(veil*41.162),sc=.74+.21*sin(veil*7.11+elapsed*.18);
    float y=.19+sin(veil*9.15+s*.02)*.88,drift=(18.47+3.*veil)*sin(elapsed*.16+veil*25.123);
    vec3 p=vel+vec3(position.x*w+drift,y+(position.y+.2)*(2.1+2.*sc),s+position.x*14.*sin(veil*27.));
    q=vec3(veil,abs(s),(1.-smoothstep(289.,407.,-s))*smoothstep(6.,23.,-s));
    cell=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 q;varying vec2 cell;uniform float elapsed,weight,chX;
   float h(vec2 f){vec3 p=fract(f.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float n(vec2 p){vec2 f=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(h(f),h(f+vec2(1.,0.)),u.x),mix(h(f+vec2(0.,1.)),h(f+1.),u.x),u.y);}
   void main(){
    vec2 f=vec2(cell.x*7.03-elapsed*.54+q.x*4.1+chX*.09,cell.y*5.61-q.x*.574);
    float cloud=.546*n(f)+.261*n(f*2.13)+.135*n(f*4.22)+.059*n(f*8.88);
    float v=pow(max(0.,sin(cell.x*3.141592)),1.6)*pow(max(0.,sin(cell.y*3.141592)),2.9);
    float pulse=.39+.61*smoothstep(-.49,.62,sin(elapsed*.37+q.x*1.84+cell.x));
    float alpha=.229*smoothstep(.37,.79,cloud)*pulse*v*weight*q.z;
    vec3 c=mix(vec3(.76,.549,.366),vec3(.973,.781,.551),smoothstep(.33,.82,cloud));
    gl_FragColor=vec4(c,alpha);
   }`
 });
 const veil=new T.Mesh(g2,m2);veil.name='Shallow trailing canyon wind veils';veil.frustumCulled=false;veil.renderOrder=3;scene.add(veil);
 const height=new T.Vector2();
 return {overrideSky:true,update({s,worldS,time,weight=1,rider,origin,camera,sharedLightPaths=false}){
  fallbackShafts.wasteland.value=low||!sharedLightPaths?weight:0;
  artSky.update({camera,origin,time,weight});weatherClock.value=time-windEpoch;
  uniforms.elapsed.value=time-windEpoch;uniforms.station.value=worldS%108;
  uniforms.height.value=renderer.getDrawingBufferSize(height).y;
  uniforms.vel.value.copy(rider.position);uniforms.chX.value=rider.position.x+origin.x;uniforms.veilTravel.value=worldS%438;
  uniforms.weight.value=weight;uniforms.amount.value=.48+.37*(1-varying(part(regions,s),3));
 }};
}


