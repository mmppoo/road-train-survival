import {buildMineEdges} from './mines-edge-cuts.js';
import {terrainContact} from './terrain-contact.js';
import {mineGrade,pitField,makeSurvey,keepSurvey} from './scenic-mines.js';
export const roadShape=mineGrade;
import {buildCinematicMine,mineWorksLightPaths} from './cinematic-mine-works.js';
import {buildQuarry,dressQuarry} from './deep-mines.js';

import {kit,driftingDust,setBreeze,freightLink} from './city-mines-kit.js';
import {CHUNK,hash,smooth,noise} from '../world-route.js';

export const spec={
  id:'mines',label:'矿脉之下',subtitle:'旧矿谷 · 沉默的采石铁路',length:108000,seed:0x71342da1,
  halfWidth:4.37,curvature:1.29,elevation:.94,baseElevation:38,wetness:.09,keyLight:[.48,.34,-.69],sun:0xffdeac,fogDensity:.00132,
  palette:{sky:0x59778e,horizon:0xd8bb96,fog:0xb2ac9c,ground:0x8e7860,shoulder:0x807262,asphalt:0x53524e,lane:0xcdbd94},
  landmarks:[{at:196,label:'第一矿门'},{at:11910,label:'铁锈采坑'},{at:25021,label:'旧索道廊'},{at:42067,label:'黑云母隧道'},{at:50000,label:'旧矿沉降谷'},{at:61782,label:'乌金高架'},{at:75000,label:'黑页岩断层'},{at:82174,label:'七号深坑'},{at:94547,label:'旧煤层切面'},{at:97857,label:'三井洗煤场'}]
};
// These are the mouths of the two named adits, not roadside cones
// detached from architecture. Hardware and optics share the same socket.
const gateLightStations=[148,42019];
const gateSocket=(road,at,side)=>road(at-.78,side*4.23,3.36);
const gateLightsAt=s=>gateLightStations.find(at=>s>at-98&&s<at+1.);
export function lightPaths(ctx){
 const {s,road,low,emit}=ctx,at=gateLightsAt(s);
 if(at===undefined){mineWorksLightPaths(ctx);return;}
 const fade=smooth(at-98,at-55,s)*(1-smooth(at-8,at+1,s));
 let joined=0;
 for(const side of low?[-1]:[-1,1]){
   const from=gateSocket(road,at,side);
   const to=road(at-22.4,side*(side<0?6.92:7.18),.93);
   if(emit({from,to,radius:[.23,side<0?3.52:3.02],aspect:.78,color:[.988,.739,.444],
     density:(side<0?.452:.351)*fade}))joined++;
 }
 if(joined<(low?1:2))mineWorksLightPaths(ctx);
}

const lithology=[
  {key:'entry',rock:[0x816d58,0x958068,0xa48c6e],iron:0x775944,ampl:1.13,steep:1.1},
  {key:'stone',rock:[0x8d7c68,0xa5957b,0xb2a187],iron:0x735843,ampl:1.17,steep:1.1},
  {key:'coal',rock:[0x68645a,0x7b7567,0x77706a],iron:0x6e5546,ampl:.88,steep:1.25},
  {key:'oxide',rock:[0x9d7154,0xa78660,0x795b4b],iron:0x8b5839,ampl:1.26,steep:1.13},
  {key:'alluvial',rock:[0x8b8067,0xae9c78,0x8a816b],iron:0x806149,ampl:.64,steep:.8},
  {key:'rail',rock:[0x887a65,0xa38c73,0x76705f],iron:0x745741,ampl:.94,steep:.96},
  {key:'basalt',rock:[0x756d65,0x696963,0x878176],iron:0x755b48,ampl:1.18,steep:1.17},
  {key:'tailings',rock:[0x8e8772,0x978a6f,0x89816a],iron:0x7d644b,ampl:.59,steep:.68},
];
const strata=[
  [0,0],[2400,1],[5960,4],[9230,3],[13070,5],[17160,2],[21540,1],[24655,5],[29400,4],[31870,6],
  [36710,3],[40855,6],[44440,2],[48230,7],[52145,4],[56613,3],[60441,5],[64300,1],[68575,2],
  [72185,6],[76173,4],[80653,3],[84350,1],[88500,6],[92131,2],[95350,7],[96890,5],[99319,1],[102050,4],[105405,0]
];
function formation(s){
  let i=strata.length-1;
  while(i>0&&s<strata[i][0])i--;
  return lithology[strata[i][1]];
}
function adits(index,start,N,seed){
  const F=formation(start+N*.5), sites=[];
  for(const mark of spec.landmarks){
    const u=mark.at-start;
    if(u<23||u>N-23)continue;
    if(mark.label.includes('隧道')||mark.label.includes('矿门'))sites.push([Math.max(13,u-48),Math.min(97,N-u+39)]);
  }
  if(index>0&&(F.key==='basalt'||F.key==='coal')&&index%7===3&&N>229)sites.push([141+hash(seed^32723)%29,92]);
  sites.sort((a,b)=>a[0]-b[0]);
  return sites.slice(0,1);
}
export function terrainHeight({s,x,edge,noise,zone:region}) {
  let C=strata.length-1;
  while(C>0&&s<strata[C][0])C--;
  let left=lithology[strata[C][1]], right=left,t=0;
  if(C>0&&s<strata[C][0]+106){
    left=lithology[strata[C-1][1]];
    t=smooth(strata[C][0]-106,strata[C][0]+106,s);
  }else if(C+1<strata.length&&s>strata[C+1][0]-106){
    right=lithology[strata[C+1][1]];
    t=smooth(strata[C+1][0]-106,strata[C+1][0]+106,s);
  }
  const side=Math.sign(x),o=side*123.97;
  const rib=noise(s+o+x*.11,801,1315),roll=noise(s+x*.81+o,211,25191);
  const zone=left.ampl+(right.ampl-left.ampl)*t;
  const gorge=noise(s*.83+o,2157,1054);
  const bank=smooth(12,44,edge)*(10.1+11.9*rib+19.5*gorge)*zone;
  const ledge=smooth(44,132,edge)*(23.7+24.5*rib+30.7*roll)*zone;
  const backs=smooth(118,288,edge)*(24.2+62.1*noise(s+x*.96+o,1479,153)+30.0*noise(s-x*.35,445,1344))*zone;
  const sink=(left.key==='tailings'?1-t:0)+(right.key==='tailings'?t:0);
  const basin=x>0&&sink>0?-sink*smooth(2,21,edge)*(15.7+4.4*noise(s+x*.42,227,78231))*(1.-.46*smooth(70,127,edge)):0;
  const industry=x>0?smooth(11833,11885,s)*(1.-smooth(11991,12039,s))*smooth(4,23,edge):0;
  const reveal=-industry*(5.73+Math.max(0,bank)*.69+Math.max(0,ledge)*.38);
  return pitField(region,s,x,edge,reveal+basin+bank+ledge+backs+Math.min(edge*.273,7.1)*(noise(s+x*.64,55,3241)+.37*noise(s-x*1.2,17,953)));
}
export function* buildSection(ctx){
  const {THREE:T,group,index,start,globalStart,length,low,seed,rand,road,ground,widthAt,zone,anchor}=ctx;
  const K=kit(T,group,'mine'),{quad,tri,box,beam,add,arr,shrub,shade,shadeGrid}=K;
  const N=length,r=rand,F=formation(start+N*.5),W=zone.halfWidth, color=F.rock;
  const rng=(a,b)=>a+(b-a)*r(),choose=a=>a[Math.floor(r()*a.length)];
  const rd=(s,x=0,h=0)=>arr(road(s,x,h)), gd=(s,x,h=0)=>arr(ground(s,x,h));
  const roadW=u=>widthAt?.(u)??W;
  const roadTop=(u,x)=>.035+.082*(1-Math.min(1,Math.abs(x/roadW(u)))**2)*(1+.11*noise(globalStart+u,97,8311));
  const yaw=s=>{const p=road(s-1),q=road(s+1);return Math.atan2(p.x-q.x,p.z-q.z);};
  const steel=F.iron;
  function barrier(a,b,side){
    let p=null,q=null,u=null;
    for(let s=a;s<=b;s+=7.4){
      const x=side*(W+.81), g=gd(s,x,.007), m=gd(s,x,.647),t=gd(s,x,.854);
      box(g,.083,.884,.142,0x7f776a,4,yaw(s));
      if(p){quad(p,m,t,q,0x998776,4,7.4,.208);beam(add(p,[0,.017,0]),add(m,[0,.017,0]),.034,steel,4);}
      p=m;q=t;
      if(r()<.35){
        box(add(t,[side*-.049,-.104,-.026]),.128,.123,.083,r()<.43?0xa66b43:0xba9465,8,yaw(s));
      }
    }
  }
  function portalName(u,rise,caption){
    if(typeof document==='undefined')return;
    const p=rd(u,0,rise+1.41),angle=yaw(u);
    box(add(p,[0,-.2,0]),4.20,.77,.238,0x87775c,4,angle);
    const c=document.createElement('canvas');c.width=672;c.height=125;
    const g=c.getContext('2d');
    g.fillStyle='#464631';g.fillRect(0,0,c.width,c.height);
    g.strokeStyle='#a4946f';g.lineWidth=5;g.strokeRect(9,9,654,107);
    g.fillStyle='#deca97';g.font='bold 62px PingFang SC,sans-serif';g.fillText(caption,37,83);
    g.font='bold 39px sans-serif';g.fillText('T / 01',503,78);
    g.fillStyle='#251f1b48';for(let i=0;i<1000;i++){const h=hash(i+seed);g.fillRect(h%c.width,(h>>>9)%c.height,h%10+.31,h%4+.18);}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const plane=new T.Mesh(new T.PlaneGeometry(4.09,.66),new T.MeshBasicMaterial({map:tex}));
    const f=.133;
    plane.position.set(p[0]+f*Math.sin(angle),p[1]+.176,p[2]+f*Math.cos(angle));plane.rotation.y=angle;group.add(plane);
  }

  function* tunnelShade(s,len){
    const width=u=>widthAt?.(u)??W;
    const pos=[], coords=[], levels=[], ix=[];
    const subdivisions=Math.ceil(N/2.9), cols=low?8:12;
    const lo=Math.max(0,Math.floor(s/N*subdivisions)-1),hi=Math.min(subdivisions,Math.ceil((s+len)/N*subdivisions)+1);
    for(let j=lo;j<=hi;j++){
      const u=N*j/subdivisions,w=width(u),occ=Math.max(0,Math.min(u-s,s+len-u))/18.1;
      for(let i=0;i<=cols;i++){
        const norm=i*2/cols-1,x=w*norm;
        const crown=.035+.082*(1-norm*norm)*(1+.11*noise(globalStart+u,97,8311));
        pos.push(...rd(u,x,crown+.021));
        coords.push(norm,u-s);levels.push(Math.min(1,occ));
        if(j>lo&&i>0){
          const k=(j-lo)*(cols+1)+i;
          ix.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
        }
      }
      if(j%6===5)yield;
    }
    const rows=Math.ceil(N/(low?6.4:4.8)),landCols=low?19:32,keep=low?4:6,
      jl=Math.max(0,Math.floor(s/N*rows)-1),jh=Math.min(rows,Math.ceil((s+len)/N*rows)+1);
    for(const side of [-1,1]){
      for(let j=jl;j<=jh;j++){
        const u=N*j/rows,w=width(u),cover=Math.max(0,Math.min(u-s,s+len-u))/18.1;
        for(let i=0;i<=keep;i++){
          const f=i/landCols,x=side*(w-.038+3.2*f+18.6*f*f+(low?849:871)*f**5);
          const k=pos.length/3;
          pos.push(...gd(u,x,.024));
          coords.push(x/w,u-s);levels.push(Math.min(1,cover));
          if(j>jl&&i>0)ix.push(k-keep-2,k-keep-1,k,k-keep-2,k,k-1);
        }
        if(j%5===4)yield;
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('pixelUV',new T.Float32BufferAttribute(coords,2));
    g.setAttribute('coverage',new T.Float32BufferAttribute(levels,1));g.setIndex(ix);
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,
      blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
      blendEquationAlpha:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      vertexShader:`attribute vec2 pixelUV;attribute float coverage;varying vec2 st;varying float amount;
        void main(){st=pixelUV;amount=coverage;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;varying float amount;
        float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+21.7);return fract((q.x+q.y)*q.z);}
        void main(){
          float a=smoothstep(.025,.94,amount);
          float t=(st.y-11.7)/14.04;
          float d=14.04*(fract(t+.5)-.5),side=(-1.+2.*mod(floor(t+.5),2.));
          float e=(st.x-side*.79)*3.5;
          float light=exp(-d*d*.12-e*e*.72);
          vec3 film=mix(vec3(1.),vec3(.367,.421,.487)+light*vec3(.319,.201,.108),a);
          float grit=.079*(h(floor(st*vec2(187.,21.21)))-.5)*a*(1.-smoothstep(.027,.14,length(fwidth(st))));
          gl_FragColor=vec4(film+vec3(grit),1.);
        }`
    });
    const mesh=new T.Mesh(g,m);mesh.renderOrder=8;mesh.name='soft tunnel sky occlusion';group.add(mesh);
  }
  function* tunnel(s,len){
    // The arch is a shell, not a blocking cylinder. Every vertex follows
    // the local road, so the bore stays safely clear across pitches and bends.
    const rr=W+1.12,straight=1.24,rise=rr*.83,N=low?12:18,outer=.78;
    const mask=u=>Math.max(0,Math.min(1,Math.min(u-s,s+len-u)/19.7));
    yield* tunnelShade(s,len);
    for(let u=s+11.7,k=0;u<s+len-6.8;u+=14.04,k++){
      const side=k%2?1:-1,x=side*(rr-.131);
      const A=rd(u,x,2.09),B=rd(u,x,2.788),P=rd(u,x-side*.18,2.56);
      beam(A,B,.029,0x6d6151,4);
      box(P,.397,.193,.587,0x695f52,4,yaw(u));
      box(add(P,[-side*.130,-.037,0]),.11,.091,.443,0xe5b974,8,yaw(u));
      box(rd(u+2.52,side*(rr-.11),1.101),.097,.283,.315,0x817358,4,yaw(u+2.52));
    }
    const pt=(u,i,d=0)=>{
      const a=(-i/N)*Math.PI;
      return rd(u,(rr+d)*Math.cos(a), straight-(rise+d)*Math.sin(a));
    };
    const floor=(u,side,d)=>rd(u,side*(rr+d),-.175);
    for(let a=s;a<s+len-.01;a+=low?5.4:3.3){
      const b=Math.min(s+len,a+(low?5.4:3.3));
      for(let i=0;i<N;i++){
        const P=pt(a,i),Q=pt(b,i),R=pt(b,i+1),S=pt(a,i+1);
        quad(P,Q,R,S,0x777668,14,b-a,(rr*Math.PI)/N,[mask(a),mask(b),mask(b),mask(a)],s);
        quad(pt(a,i,outer),pt(b,i,outer),pt(b,i+1,outer),pt(a,i+1,outer),0x7e7261,5,b-a,(rr*Math.PI)/N,0,i*1.3);
        const cadence=Math.floor((a-s)/(low?5.4:3.3)+(low?.011:.016));
        if(cadence%5===4){
          beam(P,S,.051,0x71736b,14,mask(a)*.90,s);
        }
      }
      for(const side of [-1,1]){
        const i=side===1?0:N;
        quad(floor(a,side,0),floor(b,side,0),pt(b,i),pt(a,i),0x716f63,14,b-a,straight,[mask(a),mask(b),mask(b),mask(a)],s);
        for(const y of [.62,.788])beam(rd(a,side*(rr-.102),y),rd(b,side*(rr-.102),y+.009),.027,0x8d806c,14,[mask(a),mask(a),mask(b),mask(b)],s);
        quad(floor(a,side,outer),floor(b,side,outer),pt(b,i,outer),pt(a,i,outer),0x7d6e5d,5,b-a,straight);

      }
    }
    portalName(s-.082,rise,index===0?'第一矿门':'矿谷隧道');
    if(gateLightStations.some(at=>Math.abs(at-(start+s))<.02)){
      for(const side of [-1,1]){
        const P=(u,x,h)=>rd(s+u,side*x,h), A=gateSocket(rd,s,side), heading=yaw(s);
        // Anchored two-arm shock mount, ceramic lens and ribbed cap.
        for(const h of [3.15,3.59]){
          box(P(-.163,4.46,h),.22,.19,.17,0x6e645a,4,heading);
          beam(P(-.22,4.43,h),P(-.683,4.23,h),.058,0x494642,4);
        }
        box(add(A,[0,.108,-.012]),.53,.28,.35,0x5d5348,4,heading);
        box(add(A,[0,.212,.034]),.642,.083,.436,0x51534e,7,heading);
        box(add(A,[0,.017,.177]),.424,.116,.061,0xe9b476,8,heading);
        for(const x of [-.173,-.086,0,.086,.173])if(!low||Math.abs(x)>.1){
          const a=add(A,[x,.087,.221]),b=add(A,[x,-.041,.221]);
          beam(a,b,.02,0x423b31,4);
        }
        beam(P(-.17,4.60,3.55),P(-.141,4.62,4.18),.039,0x696158,4);
        box(P(-.134,4.61,4.246),.173,.219,.187,0x756959,4,heading);
      }
    }
    for(const u of [s,s+len]){
      const fl=u===s?-.031:.031;
      for(let i=0;i<N;i++){
        const d=outer+.319;
        quad(pt(u+fl,i,-.058),pt(u+fl,i+1,-.058),pt(u+fl,i+1,d),pt(u+fl,i,d),0xa5947c,3,(rr*Math.PI)/N,d+.058,0,i*.47);
        const A=pt(u+fl,i,d),B=pt(u+fl,i+1,d),Y=rd(u+fl,0,rise+3.22)[1];
        quad(A,B,[B[0],Y,B[2]],[A[0],Y,A[2]],0x8e7b65,5,(rr*Math.PI)/N,2.01);
      }
      for(const side of [-1,1]){
        const p=rd(u,side*(rr+.45),-.16),h=straight+1.83;
        box(p,1.55,h,3.595,0x8c7d66,3,yaw(u));
        for(let j=0;j<5;j++)box(add(p,[-side*.607,.74+j*.205,fl>0?1.745:-1.745]),.245,.108,.088,j%2===0?0xa58b5b:0x645e4c,4);
        const k=u===s?-1:1;
        for(let j=0;j<4;j++){
          const Z=u+k*(j+.5)*2.28,X=side*(rr+1.43+j*.65);
          box(rd(Z,X,-.309),1.01,3.62-j*.484,2.48,0x95846c,3,yaw(Z));
        }
      }
    }
  }

  function* railYard(a,b,side,x){
    const strong=start+a>97720&&start+a<97820;
    const follow=strong?terrainContact(group,ground).snap:null;
    // A cut-and-fill rail bed replaces the wagons hanging off the old bank.
    const railTop=(s,f,y=0)=>{
      if(!strong)return gd(s,side*x+f*.41,y);
      const p=rd(s,side*x+f*.41,.81+y);
      return p;
    };
    const rail=(s,f,y=0)=>railTop(s,f,.22+y);
    if(strong){
     for(let c=a;c<b-.05;c+=1.75){
      const d=Math.min(b,c+1.75);
      for(const f of [-1,1]){
       const foot=q=>arr(follow(q,side*x+f*1.28,-.67));
       const top=q=>railTop(q,f*2.53,.084);
       quad(foot(c),foot(d),top(d),top(c),0x79675a,3,d-c,1.24);
      }
      quad(railTop(c,-2.53,.084),railTop(d,-2.53,.084),railTop(d,2.53,.084),railTop(c,2.53,.084),0x8c7963,13,d-c,2.073);
     }
    }
    let slice=0;
    for(let i=a;i<b-3;i+=2.81){
      const z=Math.min(i+2.81,b);
      for(const f of [-1,1])beam(rail(i,f,.09),rail(z,f,.09),.041,steel,4);
      box(railTop(i,0,.14),1.33,.08,.245,0x766147,6,yaw(i));
      if(i%5<1.6)shrub(gd(i,side*x-.46,.04),rng(.34,.67),r,0x8f825b,6);
      if(++slice%5===0)yield;
    }
    for(let i=0;i<3;i++){
      const s=a+8.91+i*3.55,p=railTop(s,0,.29),A=yaw(s),c=choose([0x82654f,0x94765b,0x6c6458]);
      // Narrow-gauge ore tipper: align the chassis and wheels with the
      // track, then open the hopper at the top rather than piling boxes.
      const q=(u,h,z)=>add(p,[u*Math.cos(A)+z*Math.sin(A),h,z*Math.cos(A)-u*Math.sin(A)]);
      box(q(0,.23,0),1.32,.23,2.97,0x48413a,4,A);
      box(q(0,1.08,0),1.48,.067,2.68,0x3e3931,12,A);
      for(const f of [-1,1]){
       const U=(j,h,w,d)=>q(f*w,h,j*d);
       quad(U(-1,.46,.52,1.06),U(1,.46,.52,1.06),U(1,1.17,.79,1.42),U(-1,1.17,.79,1.42),c,4,2.71,.78);
       quad(q(-.52,.46,f*1.06),q(.52,.46,f*1.06),q(.79,1.17,f*1.42),q(-.79,1.17,f*1.42),c,4,1.42,.86);
       box(q(.79*f,1.15,0),.093,.089,2.93,0x5e5447,4,A);
       box(q(0,1.15,f*1.42),1.58,.089,.096,0x5e5447,4,A);
       for(let j=-1;j<=1;j++){
        beam(U(j,.43,.542,1.06),U(j,1.17,.815,1.42),.058,0x675441,4);
        if(!j)continue;
        const W=k=>q(f*.47,.235+.21*Math.sin(k*Math.PI/5),j*.88+.21*Math.cos(k*Math.PI/5));
        for(let k=0;k<10;k++)tri(q(f*.47,.235,j*.88),W(k),W(k+1),0x363735,4);
       }
      }
      shade(gd(s,side*x,.046),1.09,1.77,.57,A);
    }
  }
  // Railway survey chainage outside the rider corridor. The same function is
  // evaluated on either side of a chunk join to preserve the surveyed terraces.
  const surveyA=94312,surveyB=94845;
  const benchVisibility=s=>smooth(surveyA,surveyA+83,s)*(1.-smooth(surveyB-95,surveyB,s));
  const pitFace=s=>{
    const k=s-94450;
    return W+10.58+1.18*Math.sin(k*.024)+.73*Math.sin(k*.058)+.95*Math.cos(k*.013);
  };
  function* oldTramApproach(a,b,zero){
    const side=-1;
    const x0=s=>side*(W+7.48+1.81*Math.sin((s-61628)*.026)+.62*Math.sin((s-61641)*.051));
    const footing=(s,x)=>gd(s-zero,x,-.117);
    const ballast=0x807361, oldIron=0x826b51, frameHeight=(anchor?.y??0)+.155*(anchor?.x??0);
    const rail=(s,v,h=0)=>{
      const u=s-zero, x=x0(s)+v, P=gd(u,x,h);
      const a=gd(u-2.26,x,0)[1],c=gd(u+2.26,x,0)[1],k=.32, Y=P[1]+k*(.5*(a+c)+h-P[1]);
      return [P[0],Y,P[2]];
    };
    for(let s=a;s<b-.001;s+=3.87){
      const t=Math.min(s+3.87,b);
      const g=.92+.29*Math.sin((s-61633)*.007), key=(s-61591)*.037;
      quad(rail(s,-1.73,.137),rail(t,-1.73,.137),rail(t,1.71,.132),rail(s,1.71,.138),ballast,13,t-s,3.45,0,key);
      for(const n of [-1,1]){
        quad(rail(s,1.73*n,.11),rail(t,1.73*n,.11),footing(t,x0(t)+n*(2.33+.11*g)),footing(s,x0(s)+n*(2.33+.11*g)),0x8a7e6c,13,t-s,.74,0,key);
        const last=s+15>b;
        if((n===-1||((s-61591)%100)<88)&&(!last||n===-1||Math.floor(s)%3!==1)){
          const tip=last?Math.min(t,b-1.77):t;
          if(tip>s+.2)beam(rail(s,n*.662,.221),rail(tip,n*.662,last?.164:.221),.043,oldIron,4);
        }
      }
      for(let i=0;i<3;i++){
        const p=s+.218+i*1.282;if(p>=t)continue;
        const L=rail(p,0,.129),a=yaw(p-zero)+.043*Math.sin(p*.192);
        box(L,2.017,.084,.197,0x78654f,6,a);
        if(!low&&i===1)for(const d of [-1,1])
          box(rail(p,.661*d,.196),.233,.038,.208,0x756b58,4,a);
      }
      if(Math.floor((s-a)/3.87)%10===2)yield;
    }
    const layoff=(s,k)=>{
      const u=s-zero,t=(s-61666)*.021,A=1.238*Math.sin(t)+.677*Math.sin(t*3.42)+.229*Math.cos(t*8.1),
        f=smooth(61568,61617,s)*(1.-smooth(61736,61786,s));
      const positions=[15.81,17.6,20.77,24.82,27.21,29.07,32.91,38.77];
      const H=[-.29,.54,2.35,3.14,5.16,4.93,7.37,4.82];
      return gd(u,side*(positions[k]+(k<3?.451:1.06)*A),H[k]*f+(k%2*.089)*A);
    };
    const palette=[0x8d8171,0x8b7c70,0x987c65,0x786f62,0xaba18e,0x7e7467,0x858372];
    for(let s=a;s<b-.001;s+=low?5.1:3.69){
      const next=Math.min(s+(low?5.1:3.69),b);
      for(let k=0;k<7;k++){
        const A=layoff(s,k),B=layoff(next,k),C=layoff(next,k+1),D=layoff(s,k+1);
        const h=Math.hypot(C[0]-B[0],C[1]-B[1]),K=k%3===0?17:11;
        quad(A,B,C,D,palette[k],K,next-s,h,K===17?frameHeight:0,K===17?zero:0);
      }
      if(Math.floor((s-a)*.35)%4===2)yield;
    }

    // Quiet structure at the rail nose: existing hillside acts as retained
    // back, only the remains of one loading grate and drain are modeled.
    const G=61739.63, u=G-zero;
    if(G>=a&&G<b){
      const X=x0(G)-1.62, P=gd(u,X,-.151), A=yaw(u);
      const c=0x8b7965, dark=0x665748;
      const B=(s,x,h=0)=>gd(u+s,X+x,h);
      box(P,2.03,.73,5.93,c,3,A);
      box(gd(u,X,.52),2.11,.16,6.02,0x9b896e,3,A);
      for(const v of [-1,1]){
        const a=v*2.54;
        box(B(a,-.87,.51),.42,1.02,.47,c,3,A);
        beam(B(a,-.93,.58),B(a,-.91,2.04),.072,dark,4);
        beam(B(a,-.92,2.04),B(a,.32,2.33),.051,0x7e6954,4);
      }
      const f=(s,x,h=0)=>B(s,x,h);
      quad(f(-2.76,-.88,2.06),f(1.18,-.88,2.11),f(2.39,.33,2.31),f(-2.64,.34,2.32),0x777467,7,5.11,1.39);
      beam(B(-2.72,-.88,2.06),B(1.22,-.89,2.11),.045,0x85735b,4);
      box(B(-3.28,.233,.059),.71,.34,1.14,0x655f53,7,A);
      shadeGrid((s,q)=>gd(u+q*4.1,X+s*2.22,.044),.497,4,6);
    }
    // Empty drainage side on the opposite bank; the earth remains dominant,
    // but the road shoulder no longer ends in a continuous featureless field.
    for(let s=Math.max(a,61640);s<Math.min(b,61742)-.001;s+=5.16){
      const H=Math.min(Math.min(b,61742),s+5.16),p=(q,f,v)=>gd(q-zero,W+3.356+f+.412*Math.sin((q-61644)*.06),v);
      quad(p(s,-.4,.041),p(H,-.4,.041),p(H,.499,.041),p(s,.492,.041),0x83786a,13,H-s,.91);
      if(Math.floor(s/5.16)%4!==1)
        quad(p(s,-.087,.061),p(H,-.09,.061),p(H,.146,.062),p(s,.147,.062),0x6a6458,12,H-s,.234);
      if(Math.floor(s/5.16)%13===4)yield;
    }
  }
  // Quarry faces share strata with the hillside. This right-hand family is
  // a coherent exposed section, not another arrangement of detached peaks.
  const obliqueA=85421,obliqueB=85820;
  const obliqueFade=G=>smooth(obliqueA,obliqueA+70,G)*(1.-smooth(obliqueB-81,obliqueB,G));
  function* obliqueBeds(a,b){
    const frameHeight=(anchor?.y??0)+.155*(anchor?.x??0);
    const toe=G=>{
      const q=G-85547;
      return W+7.18+1.59*Math.sin(q*.0307)+.82*Math.sin(q*.069+.71)+.773*Math.cos(q*.0112);
    };
    const C=[
      [0,-.32],[.87,.028],[1.72,.56],[2.43,1.62],[3.42,2.23],[4.92,2.48],
      [5.95,3.34],[6.53,4.51],[8.82,4.78],[11.21,4.62],[14.48,6.53],
      [17.42,7.89],[21.64,7.47],[27.21,4.82],[33.72,-.441]
    ];
    const stratum=[0x877a6b,0x8c8070,0x97897b,0x908276,0xa38a74,0x9f907e,0x8b8277,
      0x797365,0x8b8174,0x988c7e,0x837a6d,0x776f64,0x8c8272,0x928675];
    // Fault traces skew uphill and undercut the two resistant beds rather
    // than repeating a whole face from toe to crest. Continuous in metres.
    const gully=(G,k)=>{
      const v=C[k][0],bend=.36*v+.0208*v*v;
      const A=(G-85528.8-bend)*.100, B=(G-85671.2+bend*.67)*.103;
      const ledge=(1.-smooth(13,14,k))*smooth(.4,3.7,k);
      return ledge*(Math.exp(-A*A)*(A<0?.87:1.)+.92*Math.exp(-B*B)*(B>0?.89:1.));
    };
    const path=(G,k)=>{
      const w=obliqueFade(G),face=toe(G),u=G-start,q=G-85579, f=C[k];
      const chip=.353*Math.sin(q*.157+k*.61)+.193*Math.sin(q*.377+k*.73)+.101*Math.cos(q*.67+k*.48);
      const phase=smooth(85586,85639,G),dip=(.43-.81*phase)*Math.sin(q*.083+(.24-.041*phase)*k)
        +(.155-.316*phase)*Math.cos(q*.041+k*.22);
      const cut=gully(G,k),rib=Math.exp(-(((G-85608.5+f[0]*.52)*.084)**2))
        +.89*Math.exp(-(((G-85716.2-f[0]*.33)*.081)**2));
      const fault=.99*(smooth(85579,85594,G)-smooth(85612,85640,G))-.64*(smooth(85686,85702,G)-smooth(85737,85758,G));
      const shelf=smooth(0,5,k)*(1.-smooth(11,14,k));
      const x=face+f[0]+w*(chip*(.833+(k%3)*.29)+fault*shelf+1.37*cut-.36*rib*shelf);
      const s=u+w*(.76*chip+(k%3===1?.694:0)*fault+dip*k*.22+.77*cut*shelf);
      const sideShift=gd(s,x),fringe=1.-smooth(12,14,k);
      const resistant=k<7?.834:k===9?.334:1.13;
      const h=w*(f[1]+(.151+k*.094)*dip+chip*(k<2?.205:.431)+fault*shelf*.663
        -cut*(.6+2.07*shelf)*resistant+(1.46+resistant*.5)*rib*shelf)*(.97+.024*fringe);
      return add(sideShift,[0,h,0]);
    };
    const rockDye=(G,k)=>{
      const clr=stratum[k],cut=gully(G,k),verge=1.-smooth(0,3.8,k);
      const oxide=(.5+.5*Math.sin((G-85500)*.081+k*.844))*cut;
      const a=.987-.114*cut+.024*Math.sin(G*.102+k*.97);
      const blend=(channel,warm,weight)=>Math.max(0,Math.min(255,Math.round(channel*a*(1.-weight)+warm*weight)));
      return (blend(clr>>16,133,.20*verge+.09*oxide)<<16)
        |(blend((clr>>8)&255,112,.20*verge+.09*oxide)<<8)|blend(clr&255,93,.20*verge+.09*oxide);
    };
    const dx=low?4.61:3.29;
    let row=0;
    for(let G=a;G<b-.001;G+=dx){
      const H=Math.min(G+dx,b),f=obliqueFade(G),end=obliqueFade(H);
      if(f<.12&&end<.12)continue;
      for(let k=0;k<C.length-1;k++){
        const A=path(G,k),B=path(H,k),C=path(H,k+1),D=path(G,k+1),c=rockDye((G+H)*.5,k),
          breadth=Math.max(.233,Math.hypot(C[0]-B[0],C[1]-B[1]));
        // Adjacent facets keep the same bedding coordinates. Only a few
        // breaks get a genuine raised fracture rather than a noisy stencil.
        if(!low&&f>.52&&(k===2||k===6||k===10)&&row%3===1){
          const s=.429+.111*Math.sin((G-85527)*.14),M=A.map((v,j)=>v*(1-s)+C[j]*s);
          M[0]-=.242+.087*Math.sin((G-85522)*.193);M[1]+=.102+.14*Math.cos(G*.233);
          tri(A,B,M,c,17,H-G,breadth*.51,start,frameHeight);tri(B,C,M,c,17,H-G,breadth*.53,start,frameHeight);
          tri(A,M,D,c,17,H-G,breadth*.484,start,frameHeight);tri(D,M,C,c,17,H-G,breadth*.563,start,frameHeight);
        }else quad(A,B,C,D,c,17,H-G,breadth,frameHeight,start);
      }
      if(++row%4===0)yield;
    }
    // Contact goes to the terrain, not to the road. The alpha is the same
    // existing diffuse-contact material; no added lights or shadow pass.
    for(let G=Math.ceil((a+4.4)/9.62)*9.62;G<b-3.97;G+=9.62){
      const w=obliqueFade(G);
      if(w<.18)continue;
      const p=(u,v)=>{
        const H=G+v*6.2, X=toe(H)-.72+u*(1.34+.27*w);
        return gd(H-start,X,.048);
      };
      shadeGrid(p,w*.397,low?3:5,low?4:6);
      if(Math.floor(G/9.62)%5===0)yield;
    }
    for(const G of [85492.8,85549.3,85689.9,85737.55]){
      if(G<a||G>=b)continue;
      // Individual slabs that fell from the same ridge, not more sharp
      // towers; half buried, with original clay visible at their base.
      const u=G-start,x=toe(G)-.32,j=(G-85500)*.013;
      const P=gd(u-2.06,x-.83,-.09),Q=gd(u+.368,x-1.01,.012),
        R=gd(u+1.413,x+1.51,.196),S=gd(u-.764,x+2.20,.321),
        U=gd(u-.309,x+.654,.768+.311*Math.sin(j)),T=gd(u+.606,x+.721,.597+.279*Math.cos(j));
      tri(P,Q,U,0x807665,17,2.46,.86,start,frameHeight);
      tri(P,U,S,0x8c8274,17,2.68,.89,start,frameHeight);
      tri(Q,R,T,0x8b8478,17,2.92,.91,start,frameHeight);
      tri(Q,T,U,0x837d70,17,2.33,.91,start,frameHeight);
      quad(S,U,T,R,0x9b8b79,17,2.35,1.07,frameHeight,start);
    }
  }
  function* coalBench(a,b){
    if(b<=a)return;
    const frameOrigin=(anchor?.y??0)+.155*(anchor?.x??0);
    const colors=[0x77736a,0x8d867b,0x7f7971,0x877b6a,0x4d4b42,0x615f59,0x898277,0x797167,0x82796d,0x66655d,0x7a756a,0x6e6961,0x787063,0x6a685e];
    const floor=[[0,-.9],[1.3,.1],[2.6,3.9],[4.6,4.41],[5.37,5.13],[5.86,6.13],
      [7.01,7.88],[13.39,8.09],[14.83,10.18],[16.94,11.53],[20.90,11.83],[23.62,15.44],
      [31.51,16.32],[36.83,19.08],[45.97,16.21]];
    const narrow=k=>Math.sin(k*.127)*.51-.16*Math.sin(k*.263);
    const q=(G,j,base=0)=>{
      const v=floor[j],p=benchVisibility(G),dx=pitFace(G),k=G-94514;
      const frost=Math.sin(k*.067+j*.91)*.63+Math.sin(k*.163+j*.89)*.29+Math.cos(k*.321+j*.458)*.118;
      const fall=Math.sin(k*.022)*.49+Math.sin(k*.051)*.56;
      const swale=(j<2?.45:j<7?2.31:3.39)*smooth(.04,.9,p)*(.5+.5*Math.sin(k*.062+.42*j));
      const px=dx+v[0]+frost*p*(j%4===1?.73:1.41)+base+swale,local=G-start;
      const rr=gd(local,px), begin=gd(local,dx);
      const seam=j===5?1.04*narrow(k):j===4?-.48*narrow(k):0;
      const h=begin[1]+(v[1]+seam)*(.12+.88*p)+frost*(j<2?.22:.521)*p+fall*(.15+j*.2)*p;
      return [rr[0],rr[1]+(h-rr[1])*p+.086*p,rr[2]];
    };
    let total=0;
    const stride=low?3.91:2.62;
    for(let G=a;G<b-.001;G+=stride){
      const H=Math.min(G+stride,b),key=.511*(1+Math.sin((G-94330)*.09));
      for(let k=0;k<floor.length-1;k++){
        const A=q(G,k),B=q(H,k),C=q(H,k+1),D=q(G,k+1),top=k===6||k===9||k===11;
        const col=colors[k],kind=k===4?18:17,slope=Math.max(.38,Math.hypot(C[0]-B[0],C[1]-B[1]));
        if(!low&&!top&&(k===1||k===4||k===7||k===10)&&benchVisibility(G)>.31){
          const f=.41+.17*key,M=A.map((v,j)=>v*(1-f)+C[j]*f);
          M[0]-=.17+key*.153;
          tri(A,B,M,col,kind,H-G,slope*.54,start,frameOrigin);
          tri(B,C,M,col,kind,H-G,slope*.54,start,frameOrigin);
          tri(A,M,D,col,kind,H-G,slope*.61,start,frameOrigin);
          tri(D,M,C,col,kind,H-G,slope*.62,start,frameOrigin);
        }else quad(A,B,C,D,col,kind,H-G,slope,frameOrigin,start);
      }
      if(benchVisibility(G)>.4&&total%2===0){
        const local=G-start,x=pitFace(G)-1.21,k=rng(.59,1.13),
          A=gd(local-1.42,x-rng(.53,1.34),.03),B=gd(local+1.61,x-rng(.71,1.77),.061),
          C=gd(local+1.38,x+rng(.37,.94),k*.29),D=gd(local-.41,x+rng(.39,.73),k*.42),
          P=gd(local-.19,x-rng(.19,.63),k);
        tri(A,B,P,0x77746b,17,3.11,1.17,start,frameOrigin);tri(B,C,P,0x66665c,17,2.4,1.27,start,frameOrigin);
        tri(C,D,P,0x7c776b,17,2.1,1.00,start,frameOrigin);tri(D,A,P,0x827d70,17,1.9,1.1,start,frameOrigin);
        if(!low&&total%5===0){
          const H=gd(local+.13,x+1.09,2.61+1.29*key),R=gd(local-.36,x+.272,1.82+1.09*key);
          const V=gd(local-1.55,x+.89,.481),T=gd(local+.738,x+.921,1.14),U=gd(local+.418,x+.272,1.14);
          tri(V,T,R,0x6e695e,17,1.7,2.2,start,frameOrigin);tri(T,H,R,0x7b7267,17,1.3,2.1,start,frameOrigin);
          tri(V,R,U,0x82776d,17,1.7,1.62,start,frameOrigin);
        }
      }
      if(++total%5===0)yield;
    }
    const stream=(G,edge,h=0)=>{
      const u=G-start, x=W+4.8+.69*Math.sin((G-94481)*.024)+edge;
      return gd(u,x,h);
    };
    for(let G=a;G<b-.003;G+=4.421){
      const H=Math.min(G+4.421,b);
      if(benchVisibility(G)>.12){
        // A grounded runoff channel and untidy strips of spent black fines.
        quad(stream(G,-.94,.053),stream(H,-.94,.053),stream(H,.85,.059),stream(G,.85,.053),0x68645a,13,4.42,1.79);
        if(total%9!==4)quad(stream(G,-.225,.074),stream(H,-.231,.074),stream(H,.218,.071),stream(G,.275,.072),0x514f46,12,4.42,.506);
      }
      if(++total%15===0)yield;
    }
  }

  function* skipRelay(s,alternate=false){
    // The ore skips were supported by low retaining piers and an inclined
    // loading apron, not a second tall A-frame seen on other rail chapters.
    const x=W+5.89,A=yaw(s),m=0x706151,pale=0x967a5c,slab=0x8b8070,press=0x645950;
    const U=(u,v,h=0)=>gd(s+u,x+v,h);
    function beamTo(a,b,r,c=m){beam(U(...a),U(...b),r,c,4);}
    const N=alternate?5:8;
    for(let j=0;j<N;j++){
      const u=(j-(N-1)*.5)*2.725, z=u+.966, k=j*2.31;
      const xa=3.34+k*.055, xb=6.18+k*.104, h=1.33+k*.153;
      const Q=U(u,xa,-.39);
      box(Q,1.281,h+.402,1.259,slab,3,A);
      box(add(Q,[0,h+.39,0]),1.63,.299,1.61,0x9a8b77,3,A);
      if(j%3!==1)box(U(u,xb,-.26),.855,h+.17,1.103,slab,3,A);
      for(const t of [xa+.35,xb-.18]){
        beamTo([u,t,h+.31],[z+1.74,t,h+.66],.109);
        beamTo([u,t,h+.33],[u,t,h+1.42],.041,pale);
        beamTo([u,t,h+1.37],[z+1.73,t,h+1.71],.038,pale);
        if(!alternate)beamTo([u+.18,t,h+.36],[z+1.45,t,h+1.66],.040,press);
      }
      if(j+1<N){
        const floor=[0x797161,0x887561,0x71695c][j%3];
        quad(U(u,xa,h+.34),U(z+1.76,xa,h+.755),U(z+1.76,xb,h+.755),U(u,xb,h+.34),floor,7,2.73,xb-xa);
        if(!low&&j%4!==2){
          for(let k=0;k<4;k++){const v=u+.37+k*.56;beamTo([v,xa,h+.39+k*.11],[v,xb,h+.39+k*.11],.067,press);}
        }
      }
      if(j===1||j===N-3){
        const gate=xb-1.67,Y=h+.794,Z=u+.20;
        box(U(Z,gate,Y),1.78,1.61,2.16,0x7b6c5a,7,A);
        box(U(Z,gate,Y+1.601),1.991,.157,2.31,0x82786a,4,A);
        box(U(Z,gate-1.014,Y+.62),.146,.63,.725,0x4c5651,10,A);
        box(U(Z,gate-1.208,Y+.603),.219,.055,.858,0x87775e,4,A);
        if(!alternate)box(U(Z-.3,gate-1.11,Y+.52),.09,.088,.163,0xd5ab72,8,A);
      }
      if((j+1)%3===0)yield;
    }
    const end=(N-1)*1.3625;
    const V=U(end+.64,4.18,2.38+end*.296);
    box(V,2.16,.851,2.62,0x756856,7,A);
    for(const b of [0,1])beamTo([end+.76,3.53+b*1.16,2.37+end*.30],[end+6.95,4.11+b*.495,.129],.048,pale);
    for(const d of [-1,1]){
      const G=end+d*1.13;
      beamTo([G,4.78,2.64+end*.30],[G,4.78,4.13+end*.30],.052,pale);
    }
    // Two separated stone stair risers back to the apron with a broken
    // piece of trolley rail and broad dirt spanning the drainage strip.
    for(let j=0;j<8;j++){
      const z=-(N-1)*1.3625-3.26+j*.563;
      box(U(z,2.87,.16+j*.061),1.33,.149,.648,0x91846d,3,A);
    }
    for(const f of [-1,1]){
      const c=s-f*(N*.86+7.8);
      const S=gd(c,x+1.83,.09),B=yaw(c);
      box(S,1.67,.286,2.63,0x726451,4,B);
      box(add(S,[0,.277,0]),1.79,.49,2.27,0x7c6e5c,4,B);
      box(add(S,[0,.775,0]),1.67,.074,2.18,0x55554c,12,B);
      for(const u of [-1,1])for(const z of [-1,1])box(add(S,[u*.696,.052,z*.77]),.377,.319,.423,0x5f5c50,4,B);
    }
    if(!alternate){
      const z=-3.39, xx=2.78,d=P=>U(P,xx,.078), L=U(z,xx,3.33),R=U(z+4.38,xx,3.53);
      for(const t of [z,z+4.38]){
        beam(d(t),U(t,xx,3.58),.087,0x897762,4);
        box(U(t,xx,.076),.493,.494,.479,0x8e8071,3,A);
      }
      beam(L,R,.087,0x7c6c58,4);
      const M=L.map((v,i)=>(v+R[i])*.5);
      box(add(M,[0,-.253,0]),.237,.081,2.09,0xa48660,4,A);
      box(add(M,[0,-.293,0]),.124,.048,1.64,0xd3a966,8,A);
      for(const f of [-1,1])beam(U(z+2.16,xx,3.55),U(z+2.16+f*.69,xx+1.19,3.83),.049,pale,4);
    }
    shadeGrid((a,b)=>gd(s+2.3+b*(end+2.87),x+4.64+a*3.81,.056),.54,5,9);
  }
  function* tailings(a,b,side){
    // Old settling beds sit below the road in this formation, not in a generic canyon.
    const Nrows=Math.ceil((b-a)/3.3);
    for(let j=0;j<Nrows;j++){
      const u=a+j/Nrows*(b-a),v=a+(j+1)/Nrows*(b-a),k=.53+.35*Math.sin(u*.077);
      for(let i=0;i<8;i++){
        const x=side*(W+1.91+i*7.4),y=x+side*7.4;
        quad(gd(u,x,.157),gd(v,x,.157),gd(v,y,.158),gd(u,y,.158),i>5?0xa49272:i>1?0xa39a7a:0x847763,13,v-u,7.4,0,k);
      }
      if(j%3===2)yield;
    }
    barrier(a,Math.min(b,a+115),side);
    const dx=side*(W+13.3),z=a+(b-a)*.62;
    // A concrete water-treatment race sits in the dry bed, with three settling bays.
    for(let j=-1;j<=1;j++){
      const s=z+j*14.04,p=gd(s,dx,.161),A=yaw(s);
      box(p,5.37,.43,12.29,0x96866e,3,A);
      box(add(p,[0,.43,0]),5.5,.18,12.38,0xa18d6c,3,A);
      box(add(p,[0,.61,0]),4.63,.036,11.81,0x776b58,13,A);
      for(const k of [-1,1])box(add(p,[k*2.33,.533,0]),.33,.28,12.27,0x8f7d63,3,A);
      if(j===1)for(let k=0;k<4;k++)box(add(p,[0,.59,-2.19+k*1.52]),4.61,.41,.31,0x9b896e,3,A);
    }
    if(!low)for(let j=0;j<12;j++){
      const v=a+((b-a)/12)*(j+.53),x=side*(W+10.4+17.3*Math.sin(j*.887)**2);
      shrub(gd(v,x,.165),rng(.34,1.39),r,choose([0x81764d,0x938c62,0x797654]),6);
    }
  }
  function* orePlant(s,side){
    const x=side*(W+22.17),S=yaw(s),origin=gd(s,x,-.39);
    const P=(u,y,z)=>{const c=Math.cos(S),v=Math.sin(S);return add(origin,[c*side*u+v*z,y,c*z-v*side*u]);};
    const F=(x,y,z,w,h,d,c,k=0)=>box(P(x,y,z),w,h,d,c,k,S);
    const B=(U,V,r,c=steel,k=4)=>beam(P(...U),P(...V),r,c,k);
    const h=18.74,deep=17.1,wide=9.32,base=1.02,old=0x8a7d66,metal=0x8c6245,shadeLayer=0x5d5446;
    // Rock-cut housing, left standing on staggered foundations at quarry floor.
    F(2.61,.13,0,16.59,.533,26.12,0x85745f,3);
    for(let j=0;j<7;j++){
      const z=-12.62+j*4.21,A=P(-5.64,.344,z),Q=P(-5.64,.348,z+4.22),
        C=gd(s-z-4.22,side*(W+16.53),-.21),D=gd(s-z,side*(W+16.53),-.21);
      quad(A,Q,C,D,0x877761,3,4.22,Math.max(.62,Math.abs(A[1]-D[1])));
    }
    F(3.97,.33,0,13.79,6.83,18.41,0x8c735d,7);
    F(3.77,7.13,0,14.13,.429,19.17,0x74614f,4);
    const roof0=(x,y,z)=>P(x,y,z);
    for(const f of [-1,1]){
      quad(roof0(3.971,8.74,-9.95),roof0(3.971,8.74,9.95),roof0(3.971+f*7.23,7.499,9.95),roof0(3.971+f*7.23,7.499,-9.95),0x7a6451,7,19.9,7.38);
      tri(roof0(-3.09,7.47,f*9.15),roof0(10.98,7.51,f*9.15),roof0(3.96,8.669,f*9.15),0x84715e,7,14.07,1.25);
    }
    for(let j=-2;j<=2;j++){
      F(-2.989,2.48,j*3.55,.182,1.601,2.526,0x474843,10);
      F(-3.119,2.413,j*3.55,.264,.133,2.56,0x766754,4);
      for(const e of [-1,1])F(-3.084,2.449,j*3.55+e*1.24,.264,1.651,.113,0x84715d,4);
    }
    for(const a of [-1,1])for(const b of [-1,1]){
      const U=a*wide*.48,V=b*deep*.39;
      const G=gd(s-V,side*(W+22.17+U),-.1),J=P(U,0,V);
      const y=G[1]-J[1];
      F(U,y,V,2.4,Math.max(.44,base-y),2.7,0x8f7f69,3);
      B([U,base,V],[U*.747,h,V*.78],.251,metal);
      B([U+side*.341,base+.413,V+.293],[U*.75,h-.56,V*.74],.083,0x8e7157);
      F(U,base-.167,V,1.28,.438,1.39,0x88745d,4);
      for(let j=1;j<4;j++){
        const T0=h*(j/4), X=U*(1.-.245*j/4),Z=V*(1.-.221*j/4);
        B([X,T0,Z],[-X,T0,Z],.141,metal);
        if(b*a<0) B([X,T0,Z],[X*.902,T0+4.2,-Z*.88],.139,0x80674f);
        B([X,T0,Z],[-X*.91,T0+4.14,Z*.94],.119,0x897059);
      }
    }
    yield;
    F(0,h-.28,0,wide*.88,.481,deep*.71,0x80705c,4);
    F(.079,h+.151,-.612,wide*.71,1.719,8.12,0x848374,7);
    F(.079,h+1.88,-.612,wide*.758,.261,8.55,0x6e5a47,4);
    for(const f of [-1,1]){
      F(-wide*.368,h+.413,f*2.08,.177,.899,2.318,0x536560,10);
      F(-wide*.381,h+.386,f*2.08,.172,.113,2.419,0x82705e,4);
    }
    // Riveted iron screening hopper, real side plates above the outlet.
    const fall0=[[-4.79,9.29,-4.43],[-4.79,9.29,4.41],[2.37,9.29,4.4],[2.37,9.29,-4.42]];
    const fall1=[[-2.83,5.43,-1.79],[-2.83,5.43,1.79],[.82,5.43,1.78],[.82,5.43,-1.81]];
    for(let i=0;i<4;i++){
      const a=fall0[i],b=fall0[(i+1)%4],c=fall1[(i+1)%4],d=fall1[i];
      quad(P(...a),P(...b),P(...c),P(...d),0x8d7259,7,Math.hypot(a[0]-b[0],a[2]-b[2]),4.65);
      B(a,d,.112,0x81634d);B(a,b,.104,0x987d61);
      for(let j=0;j<4;j++){
        const z=(j+.28)/4.31,p0=a.map((x,k)=>x*(1-z)+b[k]*z),p1=d.map((x,k)=>x*(1-z)+c[k]*z);
        B(p0,p1,.062,metal);
        F(p0[0],p0[1]-.21,p0[2],.32,.273,.18,0xa68a70,4);
      }
    }
    F(-1.13,4.51,0,3.31,.96,3.72,0x7b614a,7);
    // Spoked cable wheels and a visible drive pair, suspended under gantry roof.
    function wheel(u,y,z,radius,C,M){
      const A=(a,d,k)=>P(u+k,y+Math.sin(a)*d,z+Math.cos(a)*d);
      for(let j=0;j<M;j++){
        const a=j*2*Math.PI/M,b=(j+1)*2*Math.PI/M;
        for(const f of [-1,1])quad(A(a,radius,f*.188),A(b,radius,f*.188),A(b,radius*.841,f*.189),A(a,radius*.841,f*.189),C,4,.9,.236);
        quad(A(a,radius,-.189),A(a,radius,.189),A(b,radius,.189),A(b,radius,-.189),shadeLayer,4,.378,.81);
        if(j%2===0)beam(A(a,radius*.891,0),P(u,y,z),.069,C,4);
      }
      beam(P(u-.298,y,z),P(u+.316,y,z),.252,old,4);
    }
    wheel(-4.91,14.34,-2.28,2.207,0xb18e64,low?14:21);
    wheel(-4.86,13.879,2.725,.981,0xa48969,low?11:15);
    B([-4.891,15.92,-.675],[-4.865,14.393,3.519],.092,0x5a4b3b);
    B([-4.901,12.16,-2.621],[-4.865,13.159,2.06],.071,0x544b3d);
    B([-4.69,11.442,-2.36],[-4.78,6.771,-2.31],.035,0x706155);
    yield;
    // Switchback inspection stair and grated perimeter walk, off the drivable shoulder.
    for(const j of [0,1,2]){
      const x=-5.1-.31*j,y=3.1+3.99*j,zTop=(j%2?1:-1)*5.88,zBot=-zTop;
      F(x,y,zBot,2.14,.171,2.21,old,4);
      for(let d=0;d<17;d++){
        const t=d/16,z=zBot+(zTop-zBot)*t;
        F(x,y+3.7*t,z,1.295,.066,.638,0x837057,4);
      }
      for(const a of [-1,1]){
        B([x+a*.712,y+.15,zBot],[x+a*.712,y+3.828,zTop],.064,metal);
        B([x+a*.712,y+1.069,zBot],[x+a*.709,y+4.73,zTop],.028,0x8d7258);
        for(let j=0;j<7;j++){
          const t=j/6,z=zBot+(zTop-zBot)*t;
          B([x+a*.71,y+3.7*t+.122,z],[x+a*.71,y+3.7*t+1.069,z],.024,metal);
        }
      }
    }
    for(const z of [-8.44,8.441])B([-4.701,9.12,z],[-4.69,13.1,z],.113,old);
    F(-4.459,12.917,0,1.602,.169,19.11,0x746658,4);
    for(let j=-6;j<=6;j++){
      const Z=j*1.49;
      B([-5.199,13.09,Z],[-5.208,14.13,Z],.023,0x8d765d);
      if(j<6)B([-5.209,14.093,Z],[-5.210,14.089,Z+1.493],.027,0x9b805f);
    }
    // Grounded shadows and old stockpile piled against surviving retaining stones.
    shadeGrid((u,v)=>gd(s+4.2+v*15.92,x+u*8.73,.048),.63,6,10);
    shadeGrid((u,v)=>gd(s-7.41+v*12.23,x-side*5.38+u*6.71,.038),.41,6,10);
    for(const f of [-1,1])for(let j=0;j<4;j++){
      const z=s+f*(13.04+j*2.43);
      const X=side*(W+12.1+rng(.22,2.43));
      box(gd(z,X,-.07),1.94,.869,2.37,0x9a7e63,3,yaw(z));
    }
    yield;
  }
  // One ordinary old cut. Imprint a small diffuse contact term into existing
  // terrain vertices, after interpolating rock contours against the *visible*
  // ground triangles. No new draw, receiver surface or persistent map.
  function* oldCutContact(){
    const L=86030,H=86250;
    if(start+N<=L||start>=H)return;
    const views=group.children.filter(m=>m.name==='route-ground').map(m=>{
      const g=m.geometry,p=g.attributes.position.array,c=g.attributes.color,uv=g.attributes.uv;
      let D=1;while(D<uv.count&&uv.getX(D)>0)D++;
      const rows=g.attributes.position.count/D-1;
      return {g,p,c,D,rows,sign:Math.sign(p[0]-rd(0)[0])};
    });
    if(views.length!==2||views.some(v=>!v.sign||!Number.isInteger(v.rows)))return;
    const rock=group.children.find(m=>m.name==='mine terrain props')?.geometry;
    const p=rock?.attributes.position?.array,k=rock?.attributes.kind?.array,ix=rock?.index?.array;
    if(!p||!k||!ix)return;
    const grids=Object.fromEntries(views.map(v=>[v.sign,v]));
    const bins=new Map(),span=8.4,left=grids[-1],right=grids[1];
    const sampleRow=u=>Math.max(0,Math.min(right.rows-1.e-9,u*right.rows/N));
    const add=(side,A,B,height)=>{
      const radius=2.66+Math.min(2.51,height*.37);
      const reach=radius*1.27+1.81;
      const a=Math.floor((Math.min(A[2],B[2])-reach)/span),b=Math.floor((Math.max(A[2],B[2])+reach)/span);
      const object={A,B,radius,power:.55+Math.min(.45,height*.095)};
      for(let j=a;j<=b;j++){
        const key=side*(j+97);
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(object);
      }
    };
    const floor=(x,u,v)=>{
      const t=sampleRow(u),j=Math.floor(t),q=t-j,f=1.-q;
      const P=v.p,j0=j*v.D*3,j1=j0+v.D*3,dir=v.sign;
      let a=0,b=v.D-1;
      while(a+1<b){const m=(a+b)>>1,n=m*3;if(dir*x>dir*(P[j0+n]*f+P[j1+n]*q))a=m;else b=m;}
      const A=j0+a*3,B=A+3,C=j1+a*3,D=C+3;
      const dx=P[A]*f+P[D]*q,dy=P[A+1]*f+P[D+1]*q;
      const near=dir*x<dir*dx,I=near?A:B,J=near?C:D;
      const X=P[I]*f+P[J]*q,Y=P[I+1]*f+P[J+1]*q;
      return Math.abs(X-dx)<1.e-9?dy:dy+(Y-dy)*Math.max(0,Math.min(1,(x-dx)/(X-dx)));
    };
    const steps=new Float64Array(p.length/3).fill(NaN);
    const sample=(id,v)=>{
      const n=id*3;
      if(!Number.isFinite(steps[id]))steps[id]=p[n+1]-floor(p[n],-p[n+2],v);
      return steps[id];
    };
    const point=(i,j,v,fa,fb)=>{
      const a=i*3,b=j*3,ax=p[a],az=-p[a+2],dx=p[b]-ax,dz=-p[b+2]-az,dy=p[b+1]-p[a+1];
      let l=0,h=1,f=fa,g=fb;
      // Against the same triangle the secant is already exact; rebracket
      // for the rare edge that crosses a terrain-cell diagonal.
      for(let step=0;step<3;step++){
        const t=l+(h-l)*f/(f-g),x=ax+dx*t,u=az+dz*t,Y=floor(x,u,v);
        const d=p[a+1]+dy*t-Y;
        if(Math.abs(d)<.006||step===2)return [x,Y,u];
        if((d>0)===(f>0)){l=t;f=d;}else{h=t;g=d;}
      }
    };
    for(let i=0;i<ix.length;i+=3){
      if(i%1176===0)yield;
      const a=ix[i],b=ix[i+1],c=ix[i+2],kind=k[a*3];
      if(kind!==5&&kind!==11)continue;
      const u=-(p[a*3+2]+p[b*3+2]+p[c*3+2])/3,G=start+u;
      if(G<L-16||G>H+16)continue;
      const t=sampleRow(u),j=Math.floor(t),k0=t-j,j0=j*right.D*3,j1=j0+right.D*3;
      const edgeA=left.p[j0]+(left.p[j1]-left.p[j0])*k0,edgeB=right.p[j0]+(right.p[j1]-right.p[j0])*k0;
      const x=(p[a*3]+p[b*3]+p[c*3])/3;
      const v=x>(edgeA+edgeB)*.5?right:left,edge=(v.sign>0?x-edgeB:edgeA-x)-.19;
      if(edge<1.12||edge>30.7)continue;
      const fa=sample(a,v),fb=sample(b,v),fc=sample(c,v),top=Math.max(fa,fb,fc);
      if(top<.207||Math.min(fa,fb,fc)>.001)continue;
      const hits=[];
      if((fa>0)!==(fb>0))hits.push(point(a,b,v,fa,fb));
      if((fb>0)!==(fc>0))hits.push(point(b,c,v,fb,fc));
      if((fc>0)!==(fa>0))hits.push(point(c,a,v,fc,fa));
      if(hits.length===2&&Math.abs(hits[0][2]-hits[1][2])+Math.abs(hits[0][0]-hits[1][0])>.026)
        add(v.sign,hits[0],hits[1],top);
    }
    for(const v of views){
      const P=v.p,C=v.c.array,R=v.g.attributes.routeXY.array;
      for(let j=0;j<P.length;j+=3){
        if(j%315===0)yield;
        const x=P[j],y=P[j+1],s=-P[j+2],G=s+start;
        if(G<=L||G>=H)continue;
        const i=j/3,rx=R[i*2],edge=Math.abs(rx)-Math.abs(R[(i-i%v.D)*2])-.19;
        if(edge<1.31||edge>34.11)continue;
        const list=bins.get(v.sign*(Math.floor(s/span)+97));
        if(!list)continue;
        let cover=0,slip=0;
        // Directional first centimetres of occlusion and loose mineral soil.
        // The broader foot resumes its own daylight instead of forming a
        // uniform band towards the lane. S moves opposite world Z.
        const px=x+.51,q=s+1.03;
        for(const {A,B,radius,power} of list){
          const vx=B[0]-A[0],vz=(B[2]-A[2])*.84;
          const t=Math.max(0,Math.min(1,((px-A[0])*vx+(q-A[2])*.84*vz)/(vx*vx+vz*vz+.0001)));
          const dx=px-A[0]-vx*t,dy=y-(A[1]+(B[1]-A[1])*t),dz=(q-A[2])*.84-vz*t;
          if(Math.abs(dx)>radius+1.4||Math.abs(dz)>radius+1.4)continue;
          const d=Math.hypot(dx,dz,.73*dy);
          cover=Math.max(cover,(1.-smooth(.32,radius,d))*power);
          slip=Math.max(slip,smooth(1.4,2.72,d)*(1.-smooth(radius*.76,radius+1.3,d))*power);
        }
        const w=smooth(L,L+22,G)*(1.-smooth(H-23,H,G))*smooth(1.31,2.23,edge);
        if(w<.00001||cover+slip<.00002)continue;
        const grain=.88+.12*noise(G+rx*.417,7.38,28431);
        const a=w*cover*grain,b=w*slip*(1.-.66*cover);
        C[j]*=1.-.325*a;C[j+1]*=1.-.292*a;C[j+2]*=1.-.263*a;
        C[j]+=.017*b;C[j+1]+=.010*b;C[j+2]+=.0048*b;
      }
      v.c.needsUpdate=true;
    }
  }

  const tunnelSites=adits(index,start,N,seed);
  for(const [s,len] of tunnelSites)yield* tunnel(s,len);
  const clear=(s,A=9)=>!tunnelSites.some(([u,L])=>s>u-A&&s<u+L+A);
  yield* buildQuarry(ctx,K,F,tunnelSites);
  // Industrial and natural silhouettes share the valley, with long bare cuts.
  const obliquePresent=start<obliqueB&&start+N>obliqueA;
  for(const side of [-1,1]){
    const pool=F.key==='tailings'&&side>0;
    if(pool&&N>78)yield* tailings(Math.min(6,N*.11),N-4,side);
    for(let s=23+rng(0,15);s<N-15;s+=rng(39.7,73.1)){
      if(keepSurvey(start+s,side))continue;
      if(clear(s,8)&&r()<.65)barrier(s,s+rng(8.1,25.7),side);
      const x=side*(roadW(s)+rng(2.47,6.85)),p=gd(s,x,.041);
      if(r()<.61){shrub(p,rng(.58,1.72),r,choose([0x8a875d,0x968861,0x6f7355]),low?6:9);}
      if(!low&&r()<.37){
        const q=gd(s+1.77,x+side*.97,.041);shrub(q,rng(.63,1.66),r,0x8c7e58,9);
      }
      yield;
    }
  }
  if(start<61776&&start+N>61567){
    yield* oldTramApproach(Math.max(start,61567),Math.min(start+N,61776),start);
  }
  if(obliquePresent)yield* obliqueBeds(Math.max(start,obliqueA),Math.min(start+N,obliqueB));
  if(start<surveyB&&start+N>surveyA){
    yield* coalBench(Math.max(start,surveyA),Math.min(start+N,surveyB));
    for(const anchor of [94443,94544,94708]){
      const u=anchor-start;
      if(u<=0||u>=N||!clear(u,17))continue;
      yield* skipRelay(u,anchor!==94544);
    }
  }
  if(index===0){
    yield* freightLink({K,ground,road,widthAt,from:0,to:Math.min(N,132),zero:0,low});
  }else if(F.key==='rail'&&N>214){
    const s=71+hash(seed^367)%95;
    if(index%3!==1&&!keepSurvey(start+s,1)&&!keepSurvey(start+s,-1)){
      const side=index%2?-1:1;
      if(clear(s,62))yield* railYard(s-35,s+65,side,W+7.28);
    }
  }
  const wash=11952-start;
  if(wash>=0&&wash<N){
    yield* orePlant(wash,1);
    yield* railYard(Math.max(-12,wash-47),Math.min(N+14,wash+53),1,W+6.88);
  }
  for(const mark of spec.landmarks){
    const u=mark.at-start;
    if(u<23||u>N-24)continue;
    if(mark.at===97857)yield* railYard(u-65,u+33,-1,W+6.9);
  }
  yield* buildCinematicMine({THREE:T,group,start,length,low,zone,road,ground,widthAt,batch:K});
  yield* makeSurvey(ctx,K);
  yield* buildMineEdges(ctx,K);
  yield* K.finish();
  dressQuarry(ctx);
  if(start<86250&&start+N>86030)yield* oldCutContact();
}

export function createEnvironment({THREE:T,scene,low,zone}){
  const shift=driftingDust(T,scene,low,zone.seed^0x71891,'mine');
  let cached=-1,bore=null;
  return {update({s,time,rider,weight}){
    const F=formation(s);
    const amount=F.key==='tailings'?.358:F.key==='oxide'?.331:F.key==='alluvial'?.25:.211;
    const i=Math.max(0,Math.floor(s/CHUNK)),start=i*CHUNK;
    if(cached!==i){
      cached=i;
      const r=hash(zone.seed^Math.imul(i,0x51ed2705)^Math.imul(zone.index+1,0x165667b1));
      bore=adits(i,start,Math.min(CHUNK,zone.length-start),r)[0]??null;
    }
    const u=s-start, intro=bore?smooth(bore[0]-5,bore[0]+11,u)*(1.-smooth(bore[0]+bore[1]-14,bore[0]+bore[1]+6,u)):0;
    const letThrough=.8+.2*Math.sin(s*.001243);
    setBreeze(time);shift(time,rider.position.y-.12,amount*weight*letThrough*(1.-.85*intro));
  }};
}

