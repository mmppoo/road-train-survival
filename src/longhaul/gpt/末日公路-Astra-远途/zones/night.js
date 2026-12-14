import {passLift,railCoach} from './night-cableway.js';
import {col,flank,cuttings,trestle} from './night-cuttings.js';
import {nightCues} from './waterside-light-cues.js';
import {cutSite,buildWorks} from './deep-night-works.js';
import {massif} from './deep-night-massif.js';
import {alpineAurora} from './night-aurora.js';
import {blendTint,batch,each,wind,choose,plants,sign,segmented,smooth,nightRoad} from './waterside-kit.js';

export const spec={id:'night',label:'极光山口',subtitle:'冰斗、松林与最后的维修站',length:108000,seed:718275,
  keyLight:[.319,.201,-1.],halfWidth:4.68,curvature:.98,elevation:.76,baseElevation:30,wetness:.14,terrainLight:.76,fogDensity:.00164,daylight:1.39,sun:0xc6e7f3,
  palette:{sky:0x142653,horizon:0x5896a5,fog:0x345e72,ground:0x354759,shoulder:0x505361,asphalt:0x2d3548,lane:0xe8c98d},
  // Distances are the modeled features; approachKm leaves room to see them from the standard riding camera.
  landmarks:[
    {km:0,title:'极光山口入口'}, {km:1.216,approachKm:1.160,title:'北坡维修站'},
    {km:9.030,approachKm:8.972,title:'鹰窝旧道'}, {km:19.142,approachKm:19.089,title:'冰斗林缘'},
    {km:31.248,approachKm:31.195,title:'鹿角石门'}, {km:43.120,approachKm:43.067,title:'断电驿道'},
    {km:55.486,approachKm:55.429,title:'蓝岭山墙'}, {km:68.551,approachKm:68.500,title:'冻河谷'},
    {km:80.492,approachKm:80.386,title:'天文哨台'}, {km:92.948,approachKm:92.899,title:'十二道坡'},
    {km:103.097,approachKm:103.056,title:'黎明之前'}
  ]
};
export function roadShape({s,nominal}){
  const t=smooth(360,2120,s);
  const a=s-47356,b=s-103056,h=smooth(665,1645,s)*(1-smooth(106680,107310,s));
  const A=Math.exp(-(a*a)/101800),B=Math.exp(-(b*b)/119000);
  const bend=9.4*Math.sin(.00902*s+1.24)+5.7*Math.cos(.01441*s+2.61);
  const drop=8.7*Math.sin(.0057*s)+4.6*Math.cos(.00883*s+1.07);
  return {...nominal,x:nominal.x+t*(14.3*Math.sin(s*.00712+.31)+13.2*Math.sin(s*.00191+1.87))
    +h*(bend*(1-A-B)-A*17.4*Math.cos((a-6)*.015)+B*19.1*Math.cos((b-4)*.0142)),
    y:nominal.y+h*(drop*(1-A-B)-A*13.9*Math.sin(a*.0082)-B*13.6*Math.sin(b*.0078))};
}
const stations=[78,1216,9030,19060,31310,43120,55643,68662,80341,92721,103097];
function pocket(s,f){
  let k=0;
  for(let i=0;i<stations.length;i++){if((i%2?1:-1)!==f)continue;
    k=Math.max(k,1-smooth(18,73,Math.abs(stations[i]-s)));
  }
  return k;
}
const bends=[[19142,-1,162],[68551,1,286],[103247,-1,210]];
function creekAt(s,f){
  for(const [at,side,radius] of bends){
    if(f!==side||Math.abs(s-at)>radius)continue;
    const q=(s-at)/radius,fade=1-smooth(.71,1.,Math.abs(q));
    return {mid:f*(15.79+4.13*Math.sin(s*.048)+2.51*Math.cos(s*.131)),half:(2.42+Math.sin(s*.062)*.99)*fade,fade};
  }
  return null;
}
function slateEnvelope(s,f){
  if(f>0)return smooth(47082,47192,s)*(1-smooth(47409,47526,s));
  return smooth(47317,47409,s)*(1-smooth(47623,47763,s));
}
function slateForm(s,e,f){
  if(s<47082||s>47763||e<4.08||e>25.9)return null;
  const strength=slateEnvelope(s,f);
  if(strength<.001)return null;
  const turn=f>0?47319:47453,along=s-turn;
  const breakAt=(f>0?8.73:9.62)+1.28*Math.sin(along*.0219+f*.94)+.62*Math.cos(along*.066-f*.32);
  const q=e-breakAt;
  // The road faces a narrow low toe and a flattened first shelf. The
  // original climbing hillside resumes uphill of a ragged upper break.
  const bench=smooth(-1.3,1.40,q)*(1-smooth(4.20,8.15,q));
  const lip=smooth(-.64,.56,q)*(1-smooth(1.03,2.19,q));
  const fracture=.58*Math.sin(along*.141+e*.331)+.42*Math.sin(along*.067-e*.448+f*2.18);
  const lee=smooth(-.18,.66,fracture+.12*Math.sin(e*.82))*smooth(-4.35,-2.07,q)*(1-smooth(-.98,.61,q));
  const crest=smooth(3.51,5.51,q)*(1-smooth(7.28,10.87,q))*(.65+.35*Math.cos(along*.055-f));
  return {strength,breakAt,q,bench,lip,lee,crest,fracture};
}
function rawNightBank(s,x,e,f,n,k){
  const z=s+x*.22, sw=n(z+f*88,937,11), climate=n(s+f*26,3837,99);
  const trap=7+2.4*n(s,97,45)+3*n(s+f*79,337,84);
  const fold=smooth(trap,trap+9,e)*(5.8+6*n(s+f*143,167,24))*smooth(-.39,.43,sw);
  const fell=smooth(8,56,e)*(16*sw+13*n(z,323,43))*(.74+.43*climate);
  const range=smooth(35,310,e)*(74*n(s+f*75,2419,54)+30*n(z,940,91)+19*climate);
  const needle=3.9*n(s+x*.621,54,522)+2.0*n(s-x*.47,23,547)+.8*n(s+x*.729,12,667);
  return (fold+fell+needle*smooth(2.3,26,e))*(1-k)+range-.19*k*e;
}
export function terrainHeight({s,x,edge:e,noise:n}){
  const f=x<0?-1:1,k=pocket(s,f);
  let base=rawNightBank(s,x,e,f,n,k);
  const form=slateForm(s,e,f);
  if(form){
    const w=form.strength,ledge=form.breakAt-.61;
    if(form.bench>.002){
      const lower=rawNightBank(s,f*(spec.halfWidth+ledge),ledge,f,n,k);
      const shelf=lower+(f>0?2.34:2.15)+.12*form.q+.62*form.fracture;
      const t=form.bench*w*.865;
      base=base*(1-t)+shelf*t;
    }
    base+=w*(.73*form.lee-.33*form.lip+1.07*form.crest);
  }
  base=col(s,e,f,base,n,k);
  const water=creekAt(s,f);
  if(!water)return base;
  const d=Math.abs(x-water.mid),carve=(1-smooth(water.half,water.half+2.4,d))*water.fade;
  return base*(1-carve)+(-3.51+.38*Math.sin(s*.044))*carve;
}
export function terrainColor({s,x,edge:e}){
  const f=x<0?-1:1;
  const quartz=.52+.27*Math.sin(s*.0092+f*2.42)+.21*Math.cos(s*.043+x*.41);
  const boreal=.53+.26*Math.cos(s*.021+x*.226)+.21*Math.sin(s*.071-x*.609);
  const ledge=smooth(6,19,e)*(.73+.27*Math.cos(s*.026+f*.247));
  let c=blendTint(0x4d5966,0x647079,quartz);
  c=blendTint(c,blendTint(0x283943,0x495e5b,boreal),.81*smooth(.31,.78,boreal)*(1-ledge*.398));
  c=blendTint(c,0x5c6672,.33*smooth(0,8,e)*(1-smooth(8,36,e)));
  if(pocket(s,f)>.1)c=blendTint(c,0x6b6872,pocket(s,f)*.71);
  const form=slateForm(s,e,f);
  if(form){
    const grain=.55+.27*Math.sin(s*.185+x*.292)+.18*Math.sin(x*.719-s*.139);
    const rock=blendTint(0x3b4b5b,0x798895,grain*.76+.24*quartz);
    const seam=blendTint(0x273541,0x586373,grain);
    const drift=blendTint(0x637886,0x9ba5b0,grain*.65+.35*boreal);
    c=blendTint(c,rock,form.strength*(.68*form.bench+.42*form.crest));
    c=blendTint(c,seam,form.strength*form.lip*.82);
    c=blendTint(c,drift,form.strength*form.lee*.81);
  }
  const frost=smooth(27,217,e)*(.43+.22*Math.sin(s*.022-x*.026)+.16*Math.cos(s*.107+x*.23));
  c=blendTint(c,0xc4dadc,frost);
  return c;
}
// The night crew owns the road verge too. Do not overbuild our service
// yards with the old global opening grove or duplicate a mixed-biome verge.
export const keepAtlasLegacy=()=>false;
export function* buildSection(ctx){
  const {THREE:T,road,start,length,low,rand,widthAt}=ctx;
  const {sites,snap:ground,occupied}=cutSite(ctx,stations);
  const slateRoot=start<47763&&start+length>47082?ground:null;
  const b=batch(ctx),{box,poly,rod,line,glow}=b,W=spec.halfWidth;
  // At chapter ingress the geography still blends with the coast; lift the
  // granite out of the inherited ochre only after the exact shared join.
  if(start<648)for(const obj of ctx.group.children){
    if(obj.name!=='route-ground')continue;
    const {color,routeXY,position}=obj.geometry.attributes;
    for(let i=0;i<color.count;i++){
      const s=start-position.getZ(i),x=routeXY.getX(i),m=smooth(0,47,s)*(1-smooth(280,648,s))*.91;
      if(m<=0)continue;
      const value=terrainColor({s,x,edge:Math.max(0,Math.abs(x)-W)});
      color.setXYZ(i,color.getX(i)*(1-m)+(value>>16&255)/255*m,color.getY(i)*(1-m)+(value>>8&255)/255*m,color.getZ(i)*(1-m)+(value&255)/255*m);
    }
  }
  trestle(ctx,b,ground);
  railCoach(ctx,b);yield* passLift(ctx,b,ground);
  yield* cuttings(ctx,b,ground,occupied,creekAt);
  yield* massif(ctx,ground,(s,f,x,r)=>occupied(s,f,x,r)||flank(s)*f<-.35&&Math.abs(x)<36,creekAt,flank);
  // The ordinary 38-km basin is exposed on the uphill side, with a
  // sheltered stand tucked into the opposite bank. No plaza or landmark;
  // the improvement is intermediate scale and the natural near silhouette.
  const hollow=[38353,38682],lichen=[];
  const h0=Math.max(start,hollow[0]),h1=Math.min(start+length,hollow[1]);
  const whiteBark=[0x66727f,0x7f8288,0x87909b,0x6b7886];
  if(h1>h0){
    each(h0,h1-h0,low?12.17:8.61,1.87,(v,k,s)=>{
      const u=s-start,f=wind(k,47)>.77?1:-1;
      const patch=Math.pow(Math.sin((s-hollow[0])*.018),2);
      const near=W+2.97+4.01*wind(k,86),x=f*(near+(wind(k,15)>.73?patch*8.2:0));
      const base=ground(u,x,-.132),h=4.21+5.4*wind(k,38);
      const clr=choose(wind(k,17),[0x405c64,0x4c6c73,0x37616b,0x536f77,0x446570]);

      rod(base.clone().add(new T.Vector3(0,h*.39,0)),h*.031,h*.79,h*.032,0x565651);
      for(let j=0;j<(low?2:3);j++){
        const z=u+2.02*(wind(k,j+1)-.5),xx=x+f*(.98+2.9*wind(k,j+14));
        const p=ground(z,xx,-.037),h0=.36+.91*wind(k,j+82);
        lichen.push([p,h0,.91+.31*wind(k,j+67),wind(k,j+81)*6.28,choose(wind(k,j),[0x687867,0x617363,0x586c66,0x63796b]),.13]);
      }
      if(k%3===1){
        const z=u+wind(k,91)*3.2,loc=-f*(W+3.88+4.94*wind(k,141));
        const p=ground(z,loc,-.066),long=4.62+2.81*wind(k,43);
        const trunk=choose(wind(k,88),whiteBark),bend=f*(.29+.62*wind(k,81));
        const tip=p.clone().add(new T.Vector3(bend,long,-.78+.71*wind(k,13)));
        const fork=p.clone().lerp(tip,.573).add(new T.Vector3(f*.21,0,.24));
        line(p,fork,.173,trunk,'rod');line(fork,tip,.089,trunk,'rod');
        for(let j=0;j<(low?3:6);j++){
          const phi=j*2.399+wind(k,j+7),root=p.clone().lerp(tip,.38+.09*j);
          const z0=1.03+.59*wind(k,j+55),a=root.clone().add(new T.Vector3(Math.cos(phi)*z0,.55+wind(k,j+11)*1.14,Math.sin(phi)*z0));
          line(root,a,.056,trunk,'rod');
          if(!low&&j%2===0)line(a,a.clone().add(new T.Vector3(Math.cos(phi+.6)*.49,.73,Math.sin(phi+.6)*.62)),.031,0x798694,'rod');
        }
        const a=ground(z-2.17,loc+.44*f,.168),c=ground(z+3.57,loc+2.52*f,.187);
        line(a,c,.276,0x5b5d54,'rod');
        line(a,a.clone().lerp(c,.029),.293,0x8b8070,'rod');
        line(a.clone().lerp(c,.38),a.clone().lerp(c,.38).add(new T.Vector3(f*.381,.545,.37)),.082,0x655f54,'rod');
      }
      if(k%2===0){
        const x=-f*(W+1.85+3.61*wind(k,57)),z=u+3.64*wind(k,22);
        const q=ground(z,x,0),radius=.46+.98*wind(k,12);
        if(q.y<road(z).y+2.3)b.add('ledge',q.clone().add(new T.Vector3(0,radius*.24,.13)),
          2.56*radius,radius*.88,1.58*radius,choose(wind(k,28),[0x617383,0x748283,0x596d83]),[.32,wind(k,3)*6.28,.15+wind(k,73)*.51]);
      }
    });
  }
  plants(ctx,b,'reed',lichen);
  yield;

  const rocks=[0x5d6779,0x69747e,0x606979,0x7a827c,0x728189];
  function rubble(s,f,x,g){
    const p=ground(s,f*x);if(Math.abs(p.y-road(s).y)>2.9)return;
    const params=[p.clone().add(new T.Vector3(0,g*.13,0)),g*(1.91+.61*rand()),g*(.78+.7*rand()),g*(1.15+.97*rand()),choose(rand(),rocks),
      [.31+rand()*.45,rand()*6.28,rand()*.28]];
    if(g>.72)b.add('ledge',...params);else poly(...params);
  }
  for(let i=0;i<(low?43:96);i++){
    const s=rand()*length,f=rand()>.51?1:-1,w=W+1.31+rand()**1.7*25;
    if(!occupied(start+s,f,w,.91))rubble(s,f,Math.max(widthAt(s)+1.21,w),.13+rand()**2.4*.71);
  }
  // Shrub pockets and exposed roots catch enough cool light to lift the
  // shadowed roadside. Deadfall is anchored at both terrain contact points.
  const tangles=[];
  for(let i=0;i<(low?29:68);i++){
    const u=rand()*length,f=rand()>.5?-1:1,x=f*(W+1.31+rand()**1.61*22);
    if(occupied(start+u,f,x,2.7))continue;
    const size=.463+rand()**1.79*1.32,p=ground(u,x,-.051);
    tangles.push([p,size*(.69+.45*rand()),size*(.81+.73*rand()),rand()*6.28,choose(rand(),[0x405b57,0x506b68,0x566361,0x405a59]),.27*rand()]);
    if(i%9===1){
      const x1=x+f*(1.2+rand()*3.71),u1=u+1.2+rand()*4.11;
      const a=ground(u,x,.144),c=ground(u1,x1,.172),d=.169+.119*rand();
      line(a,c,d,0x716451,'rod');
      line(a,c.clone().lerp(a,.77),d*.26,0x948068,'rod');
      if(!low){
        for(let k=1;k<6;k++){
          const br=a.clone().lerp(c,k*.15);
          line(br,br.clone().add(new T.Vector3((rand()-.48)*.846,.29+rand()*.63,(rand()-.51)*.571)),.061,0x6f6254,'rod');
        }
      }
    }
  }
  plants(ctx,b,'reed',tangles);
  yield;
  // Occasional broken scree lies at the foot of the shale, far smaller
  // than the continuous bank behind it. Do not wallpaper the hillside.
  if(slateRoot){
    each(start,length,low?19.2:14.7,4.12,(u,k,s)=>{
      for(const f of [-1,1]){
        const form=slateForm(s,9.45,f),r=wind(k,189+f*17);
        if(!form||form.strength<.27||r<.34)continue;
        const e=form.breakAt-.91+2.30*wind(k,302+f),x=f*(W+e);
        const p=slateRoot(u,x,-.116),h=.34+.359*wind(k,568);
        const shard=p.clone().add(new T.Vector3(0,h*.22,0));
        const tone=choose(wind(k,71),[0x596b79,0x687682,0x62747f,0x75838e]);
        poly(shard,.96+1.18*r,h,1.47+1.43*wind(k,918),tone,[.26,f*.28+r*.4,f*.18]);
        if(r>.64&&wind(k,311+f)>.38){
          const x2=f*(W+form.breakAt-2.92),base=slateRoot(u,x2,-.104);
          b.add('ledge',base.clone().add(new T.Vector3(0,.145,0)),1.93+.33*r,.39,2.71+.78*r,
            choose(wind(k,117),[0x7c8f9d,0x899aa6,0x8394a0]),[.13,f*.24,.107]);
        }
      }
    });
  }
  yield;
  each(start,length,11,4,(u,k,s)=>{
    const f=k%9<5?1:-1;
    for(const r of [-1,1])if(r*flank(s)<-.48&&s>6&&s<107764&&!occupied(s,r,W,6)){
      const P=(v,h,d=.66)=>road(v,r*(widthAt(v)+d),h);
      for(let j=0;j<3;j++){
        const v=u+j*11/3,q=v+11/3;
        line(P(v,-.16),P(v,.84),.137,0x617886);
        line(P(v,.68),P(q,.68),.163,0x8ea3ae);
        line(P(v,.81),P(q,.81),.049,0xc6d4cf);
        line(P(v,.36),P(q,.36),.094,0x526a79);
        box(P(v,.113),.31,.22,.38,0x727c83);
        if(j===1)box(P(v,.72,.566),.06,.11,.34,0xffb65f,null,1);
      }
    }
    for(const side of [-1,1]){
      if(occupied(s,side,W,3))continue;
      const x=side*(widthAt(u)+.52);
      box(ground(u,x,.43),.169,.86,.115,0xadb7bf);
      box(ground(u-.067,x,.684),.10,.08,.031,side<0?0xfff5d3:0xff755b,null,1);
      if(side===f&&wind(Math.floor(k/9),3)>.28&&side*flank(s)>-.48){
        line(road(u,x+.01*side,.55),road(u+11,x+.01*side,.55),.073,0xa6b0b7);
        line(road(u,x-.039*side,.403),road(u+11,x-.039*side,.403),.054,0x606b79);
      }
    }
  });
  function lamppost(u,f,h,mark){
    const x=f*(widthAt(u)+.88);
    line(ground(u,x,0),road(u,x,h),.16,0x5c7483,'rod');
    line(road(u,x,h-.17),road(u,f*(W-1.07),h+.34),.098,0x677981,'rod');
    box(road(u,f*(W-1.07),h+.31),.61,.194,.386,0x405361);
    box(road(u,f*(W-1.07),h+.181),.511,.081,.299,0xffcf8c,null,1);
    glow(road(u-.107,f*(W-1.07),h+.131),1.48,0xffa945,.88,.76);
    if(mark){
      const light=new T.PointLight(0xffb75a,68,17,2);
      light.position.copy(road(u,f*(W-1.07),h+.08));ctx.group.add(light);
    }
  }
  each(start,length,58,9,(u,k,s)=>{
    if(wind(Math.floor(k/16),856)<.44&&stations.every(n=>Math.abs(n-s)>58))return;
    if(!occupied(s,k%2?1:-1,W,1))lamppost(u,k%2?1:-1,6.18,false);
  });
  yield;
  for(const site of sites)if(site.u>=0&&site.u<length){
    buildWorks(ctx,b,site,ground);yield;
  }
  // Observatory on its own shelf. In silhouette this is readable well before
  // the rider reaches the interpretive sign at the shoulder.
  for(const [station,f]of [[80492,1],[55486,-1]]){
    if(station<start||station>=start+length)continue;
    const u=station-start,x=f*17.93,origin=ground(u,x,-.09);
    const sight=road(u).y+4.57;
    if(origin.y<sight){
      const fill=sight-origin.y;
      poly(origin.clone().add(new T.Vector3(f*.86,fill*.33,-.91)),14.2,fill*1.72,16.37,0x566576,[.22,.49,.131]);
      origin.y=sight;
    }
    const v=(a,b,c)=>origin.clone().add(new T.Vector3(f*a,b,-c));
    const xz=[-3.32,3.32];
    box(v(0,.153,.93),10.87,.408,12.14,0x717a85);
    for(const a of xz)for(const c of xz){
      line(v(a,.082,c),v(a*.73,4.6,c*.73),.6,0x6f7a86);
      line(v(a,.706,c),v(-a*.71,4.58,c*.73),.226,0x687b85);
      box(v(a,.162,c),1.66,.402,1.77,0x878d91);
    }
    box(v(0,4.46,0),7.26,.61,7.13,0x707f8a);
    box(v(0,4.86,0),7.56,.19,7.45,0x87949a);
    rod(v(0,6.2,0),2.43,3.21,2.43,0x8798a4);
    box(v(-.99,5.63,-.95),.6,1.42,.61,0x667783);
    rod(v(0,8.02,0),.83,.85,.83,0x667988);
    const center=v(.19,9.88,.62),normal=new T.Vector3(-f*.55,.803,.233).normalize();
    const A=new T.Vector3(0,1,0).cross(normal).normalize(),B=normal.clone().cross(A).normalize();
    const radius=6.11,tilt=(r,a,h=-.83+r*r*.049)=>center.clone().addScaledVector(A,r*Math.cos(a)).addScaledVector(B,r*Math.sin(a)).addScaledVector(normal,h);
    const mat=new T.MeshPhongMaterial({color:0x7e9099,side:T.DoubleSide,specular:0x607188,shininess:35,flatShading:true});
    segmented(ctx,(a,r)=>tilt(r,a*Math.PI*2),radius,low?6:11,low?18:29,mat);
    for(let a=0;a<12;a++){
      const turn=Math.PI*a/6;
      for(let r=0;r<radius-1;r+=1.07){
        const p=tilt(r,turn).addScaledVector(normal,-.067),q=tilt(r+1.07,turn).addScaledVector(normal,-.067);
        line(p,q,.081,0x4b6576);
      }
      line(tilt(radius,turn),tilt(radius,turn+Math.PI/6),.114,0x98a6ac,'rod');
      if(a%4===0)line(tilt(radius*.84,turn),center.clone().addScaledVector(normal,3.13),.082,0x82969d,'rod');
    }
    const feed=center.clone().addScaledVector(normal,3.11);
    poly(feed,.49,.43,.51,0xa5aba8);
    box(feed.clone().addScaledVector(normal,.21),.20,.22,.24,0xdd7860,null,1);
    glow(feed.clone().addScaledVector(normal,.242),1.08,0xff623d,.84);
    const tower=v(4.32,9.31,5.97);
    rod(tower,.167,7.23,.174,0x8a95a0);
    box(tower.clone().add(new T.Vector3(0,3.56,0)),.39,.213,.219,0xe76a48,null,1);
    glow(tower.clone().add(new T.Vector3(0,3.58,.117)),1.63,0xff6b47,.83);
    box(v(1,1.468,-5.76),5.7,2.76,3.9,0x465a63);
    box(v(1,2.878,-5.76),5.9,.18,4.13,0x889195);
    box(v(1,1.82,-7.76),3.42,.79,.097,0xa27f57,null,1);
    const frame=ground(u-14,f*(widthAt(u-14)+1.89),1.32);
    box(frame,.132,2.52,.132,0x788692);frame.y+=.62;frame.z+=.053;
    box(frame,2.48,.679,.114,0x57636a);frame.z+=.067;
    sign(ctx,frame,'RIDGE ARRAY','OBSERVATORY · KEEP CLEAR',2.43,.647,'#dbd3af','#455260');
  }
  yield;
  // Older ranges contain two weathered cut-through tors over the highway.
  // Cross section is sculpted rather than a tiled torus: thickness, arch
  // radius and creases all change across the rock, with planted abutments.
  for(const [at,k]of [[31248,0],[92948,1]]){
    if(at<start||at>=start+length)continue;
    const u=at-start,r=13.79+k*1.74,d=8.84+k*.67;
    const fixed=road(u);
    const left=ground(u,-r,0),right=ground(u,r,0);
    const color=new T.MeshPhongMaterial({color:0x88959f,side:T.DoubleSide,
      flatShading:true,specular:0x2b3741,shininess:11});
    color.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 archP;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\narchP=position;');
      sh.fragmentShader='varying vec3 archP;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float stone=archP.y*1.39+archP.x*.141+archP.z*.128+
          .346*sin(archP.x*.473+archP.z*.139)+.167*sin(archP.x*3.24+archP.y*.337);
        float strata=smoothstep(.129,.387,fract(stone))*(1.-smoothstep(.79,.94,fract(stone)));
        float sparks=.72+sin(archP.x*6.36+archP.z*10.15)*cos(archP.y*15.11+archP.z*7.88)*.281;
        float crack=1.-smoothstep(.031,.075,abs(fract(archP.x*.393+archP.y*.124+.14*sin(archP.z*.812+archP.y*.598))-.46));
        diffuseColor.rgb*=.66+.29*strata+.14*sparks-.245*crack;
      `);
    };
    segmented(ctx,(a,q,j,row)=>{
      const t=q*Math.PI,tube=(a-.5)*Math.PI*2;
      const f=.69+.39*Math.sin(t*2.43+k*.71)+.21*Math.cos(t*5.48)+.057*Math.sin(row*.89);
      const thick=1.31+1.01*f+.39*Math.sin(t*12.83+1.37);
      const baseHeight=right.y*(.5+.5*Math.cos(t))+left.y*(.5-.5*Math.cos(t));
      const y=fixed.y+(baseHeight-fixed.y)*(1-Math.sin(t)**.76)+Math.sin(t)*d;
      const dip=.231*Math.sin(row*1.61+j*1.71)+.229*Math.cos(j*2.86+t*7.85);
      const x=Math.cos(t)*(r+thick*Math.cos(tube))+dip+1.83*Math.sin(t*1.61);
      const ly=y+(thick+.31*Math.sin(tube*3.71))*Math.sin(t)*Math.cos(tube)+dip*.3;
      const z=3.34*Math.sin(tube)*(1.1+.162*Math.sin(t*6.9))+.68*Math.cos(t*2.41)+dip*.82;
      return new T.Vector3(fixed.x+x,ly,fixed.z+z);
    },1,low?34:52,low?9:17,color);
    for(const f of [-1,1]){
      for(let j=0;j<19;j++){
        const x=f*(8.76+wind(j+k,187)*7.9),z=u+(wind(j+k,51)-.5)*29.4;
        const size=.54+wind(j,k+29)*1.78;
        b.add('ledge',ground(z,x,size*.3),size*1.8,size*1.18,size*1.63,choose(wind(j,k+97),rocks),
          [.23+wind(j,k+15)*.47,wind(j,k)*6.28,.11+wind(j,k+27)*.62]);
      }
    }
  }
  // A creek actually occupies a recessed ribbon between two snow-crusted
  // banks; some spans reflect moonlight, while others are visibly glazed ice.
  for(const [at,f,radius] of bends){
    const l=Math.max(start,at-radius+.2),r=Math.min(start+length,at+radius-.2);
    if(r-l<.16)continue;
    const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{startAt:{value:l},span:{value:r-l}},
      vertexShader:`
      varying vec3 p;varying vec2 w;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;w=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`
      varying vec3 p;varying vec2 w;
      uniform float startAt,span;
      float n(vec2 p){return fract(sin(dot(p,vec2(54.37,27.31)))*43758.574);}
      float fb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1.,0.)),f.x),mix(n(i+vec2(0.,1.)),n(i+1.),f.x),f.y);}
      void main(){
        vec3 eye=normalize(cameraPosition-p);
        float d=distance(cameraPosition,p),along=w.y*span+startAt;
        float edge=2.*abs(w.x-.5), ripple=fb(vec2(w.x*8.29,along*.413)),h=fb(vec2(w.x*29.1,along*.82));
        float ice=smoothstep(.59,.75,h+.315*edge)+.74*smoothstep(.65,.93,edge);
        vec3 c=mix(vec3(.057,.143,.247),vec3(.263,.395,.531),.33+.39*ripple+.14*h);
        float glance=pow(1.-clamp(eye.y,.0,1.),3.5);
        c=mix(c,vec3(.326,.478,.679)+.14*h,.51*glance);
        c=mix(c,vec3(.538,.643,.764)*(.69+.31*h),min(1.,ice)*.78);
        gl_FragColor=vec4(mix(c,vec3(.17,.239,.364),1.-exp(-pow(d*.00219,1.69))),1.);
      }`});
    segmented(ctx,(a,q)=>{
      const s=l+q,n=creekAt(s,f),u=s-start;
      return road(u,n.mid+(a-.5)*2*n.half,-3.05+.38*Math.sin(s*.044));
    },r-l,Math.max(4,Math.ceil((r-l)/(low?5.5:3.18))),low?5:8,mat);
    // Drift snow and slate cap scattered along the actual meander.
    each(l,r-l,low?11.4:7.61,1.93,(q,k,s)=>{
      const u=s-start,n=creekAt(s,f),sign=wind(k,348)<.5?-1:1;
      const width=.8+wind(k,36)*1.7,x=n.mid+sign*(n.half+width*.84);
      const p=ground(u,x,.109);
      if(n.half>.89&&Math.abs(x)>widthAt(u)+1.22*width+.37&&!occupied(s,f,x,1.3)){
        b.add('ledge',p,width*1.43,.43+wind(k,39)*.66,width*1.28,choose(wind(k,86),[0x647381,0x7b8898,0x72849d]),[.36,wind(k,31)*6.28,.381]);
      }
    });
  }
  yield;
  b.finish();
  // Receive the same actual terrain/architecture shadows on solid hardware.
  if(ctx.atlasShade)for(const obj of ctx.group.children){
    if(!obj.isInstancedMesh||!obj.material?.isMeshPhongMaterial||obj.name.startsWith('boreal '))continue;
    const mat=obj.material.clone();mat.userData.keepAcrossChunks=false;
    obj.material=ctx.atlasShade(mat,.77);
  }
}

export function lightPaths(ctx){nightCues(ctx,stations);}
export function createEnvironment(env){
  const sky=alpineAurora(env);
  const lamps=stations.flatMap((at,k)=>{
    const f=k%2?1:-1,side=(k%3===1)?.49:.61;
    return [[at-2.75,f*6.1,side,8.6],[at+2.75,f*5.83,side*.76,7.6]];
  });
  for(const at of [1254,19211,47492,80411])for(const side of [-1,1])lamps.push([at,side*3.96,.49,7.45]);
  const pavement=nightRoad(env,lamps);
  return {overrideSky:true,roadMaterial:pavement.material,
    update(frame){sky.update(frame);pavement.update(frame);},
    dispose(){sky.dispose();pavement.dispose()}};
}
