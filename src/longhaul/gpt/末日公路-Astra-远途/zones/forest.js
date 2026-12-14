import {tracedRunnels} from './forest-runnels.js';
import {opening,uplifts,sideValley} from './cinema-forest.js';
import {cutBanks,soil,watershed,nearOnly} from './deep-forest-basin.js';
import {crossingGap} from './deep-forest-timber.js';
// The valley has its own understory, surveyed crags and graded crossings.
export const keepAtlasLegacy=()=>false;
import {glenArcs,glenStage,glenTerrain,keepGlenLight,dressGlen,glenLightPaths} from './cinematic-forest-glen.js';
import {terrainContact,rockFoot} from './terrain-contact.js';
import {customGround,smooth,clamp,random,hash,builder,worldMaterial,mount,repeat,boulder,trunk,sign,softShadows,TAU,shade,addAt,elevationArt,seq,terrainBands} from './upland.js';

export const spec={
  id:'forest',label:'雾杉长谷',subtitle:'巨杉之间，晨雾沿着河床往下走',
  length:108000,seed:15146731,baseElevation:46,halfWidth:4.38,curvature:1.37,elevation:1.28,wetness:.37,
  keyLight:[.448,.304,-.821],fogDensity:.00129,daylight:1.52,sun:0xffd392,
  palette:{sky:0x657f81,horizon:0xe2cc9b,fog:0x94a99e,ground:0x4f684c,shoulder:0x685c41,asphalt:0x484b48,lane:0xe2ca89},
  landmarks:[{km:.159,title:'巨杉之门'},{km:8.733,title:'撞倒的红杉'},
    {km:18.429,title:'苔径步桥'},{km:27.864,title:'瀑布栈台'},{km:37.294,title:'废弃护林站'},
    {km:45.719,title:'火痕林间'},{km:55.543,title:'层岩渡口'},{km:65.137,title:'蕨沟岩窝'},
    {km:75.957,title:'低雾水湾'},{km:84.416,title:'旧木场'},{km:94.671,title:'双根塔'},
    {km:106.893,title:'林海尽头'}]
};
const ravineCenter=s=>49+12*Math.sin(s/273)+10*Math.sin(s/479+.31);
const skirt=s=>.62+.235*Math.sin(s/1730+.7)+.117*Math.sin(s/699);
const mistBay={s:75951,x:16.9,run:25.1,span:8.25,level:82.88};
// A long second-growth bench in the watershed. Cell anchors use absolute
// district chainage, not the streamed tile or camera, so groups don't slip
// at a chunk edge. Old growth and open shoulders still alternate.
const benchStrength=s=>smooth(52350,53080,s)*(1-smooth(58940,59730,s));
const benchCell=s=>Math.floor(s/53);
const benchEvent=(cell,side)=>{
  const rnd=random(hash((cell*374761393)^(side<0?0x27373b:0x18c839)));
  return {s:cell*53+11+32*rnd(),deep:.19+.81*rnd(),quiet:rnd(),phase:TAU*rnd()};
};
export function terrainHeight({s,x,edge,base,noise}){
  const side=Math.sign(x),n=(a,b,c)=>noise(s+a,b,c);
  const gorge=smooth(3.6,62,edge),deep=skirt(s);
  const cliff=smooth(10,37,edge)*(side<0?1:0);
  const crease=Math.exp(-(((x-ravineCenter(s))/16.9)**2));
  const floor=-24.6*crease*deep;
  const stairs=terrainBands(s,x)*smooth(1.8,24,edge);
  const shoulder=(.21+.81*n(x*1.31,94,9539))*Math.min(11.5,edge*.63);
  const stone=cliff*(5.1+9.9*n(x*.47,77,192894)+4.23*n(x*.96,31,307));
  let h=shoulder+floor+stone+stairs+gorge*(17*n(x*.75,289,253)+16*n(x*.48,777,443)+20*n(x*.82,3107,86982))+
    smooth(43,385,edge)*(18*n(x*1.11,1039,579)+39*n(x*.52,4081,5178));
  // A single actual shallow pool, on the far side of the verge. Feather the
  // clay bank below its rim without changing any road or rider geometry.
  if(x>7.8&&Math.abs(s-mistBay.s)<34){
    const r=Math.hypot((s-mistBay.s)/mistBay.run,(x-mistBay.x)/mistBay.span);
    const into=(1-smooth(.93,1.24,r))*smooth(3.4,6.1,edge);
    const clay=mistBay.level-base-.78+1.56*smooth(.56,1.02,r)+.133*n(x*.71,21,4823);
    h+=into*(clay-h);
  }
  return uplifts(s,x,edge,h+cutBanks(s,x,edge,noise)+glenTerrain({s,x,edge,noise,current:h}),ravineCenter(s),noise);
}

const bark=[.383,.235,.173],burnt=[.25,.211,.191],broom=[.247,.397,.259],
      moss=[.408,.511,.279],lichen=[.437,.541,.31],stone=[.379,.402,.346],
      cedar=[.261,.223,.168],log=[.558,.375,.239],bank=[.462,.425,.321];

function cloudLobe(T,b,p,a,h,z,rand,c){
  const N=6,layers=[],rot=rand()*TAU;
  for(let i=0;i<5;i++){
    const y=[-.32,.06,.39,.66,.87][i],e=[.24,.66,.91,.7,.19][i];
    layers[i]=Array.from({length:N},(_,k)=>{
      const t=rot+TAU*(k/N+i*.031),f=e*(.91+.25*rand());
      return addAt(T,p,a*f*Math.cos(t)+a*.088*i,h*(y+.149*(rand()-.5)),z*f*Math.sin(t));
    });
  }
  for(let i=0;i<4;i++)for(let k=0;k<N;k++){
    const q=(k+1)%N,leaf=shade(c,.794+.34*rand());
    b.tri(layers[i][k],layers[i+1][k],layers[i][q],leaf,2);
    b.tri(layers[i][q],layers[i+1][k],layers[i+1][q],shade(leaf,.962),2);
  }
}

// Study at three scales: trunk and taper, individual fans, then a crown
// that holds volume rather than one plate per tier. Each fan closes around
// several uneven overlapping sprays; they are not camera-facing billboards.
let forestArt=null;
function paintBoughs(){
  if(forestArt)return forestArt;
  const cv=document.createElement('canvas');cv.width=768;cv.height=768;
  const c=cv.getContext('2d'),r=random(6046231);
  const palettes=[
    ['#2d4935','#416044','#4f6a48','#5b7450','#6b7c50','#7a8457'],
    ['#354c3e','#42624b','#516b51','#5f7751','#687c55','#728657'],
    ['#2f4736','#405c43','#506d4d','#607851','#727f4d','#7f8857'],
    ['#4a5237','#53683f','#60734b','#69794d','#788355','#878b50']
  ];
  const line=(a,b,w,ink)=>{
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+b[0])*.5+2.2,(a[1]+b[1])*.5-1.8,b[0],b[1]);c.stroke();
  };
  const leaflet=(x,y,a,len,wide,col,mid)=>{
    const u=Math.cos(a),v=Math.sin(a);
    const ex=x+u*len,ey=y+v*len,px=-v*len*wide,py=u*len*wide;
    c.fillStyle=col;c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+u*len*.13+px,y+v*len*.13+py,x+u*len*.64+px*.69,y+v*len*.64+py*.69,ex,ey);
    c.bezierCurveTo(x+u*len*.73-px*.46,y+v*len*.73-py*.46,x+u*len*.20-px*.71,y+v*len*.20-py*.71,x,y);
    c.fill();
    if(mid){
      c.globalAlpha=.195;
      line([x,y],[x+u*len*.912,y+v*len*.912],Math.max(.591,len*.059),'#bcad74');
      c.globalAlpha=1;
    }
  };
  for(let k=0;k<4;k++){
    c.save();c.translate(k%2*384,k>1?384:0);
    c.beginPath();c.rect(4,4,375,375);c.clip();c.lineCap='round';
    const colors=palettes[k],cat=k===3?'broad':'needle';
    const hook=x=>193-7.8*Math.sin(x*.014+.3*k)+.047*x;
    line([9,hook(9)],[372,hook(372)],cat==='broad'?5.8:3.19,'#595039');
    const n=cat==='broad'?11:19;
    for(let j=0;j<n;j++){
      const t=(j+.32)/n,x=21+338*t,y=hook(x)+(r()-.5)*9.1,env=Math.sin(Math.PI*(.074+.9*t))**.95;
      for(let side of [-1,1]){
        if(j>12&&(j+k)%7===2&&side<0)continue;
        const spread=(.47+.68*r())*(.61+.49*Math.sin(t*3.1+k));
        const dx=(cat==='broad'?45:32)+63*env*spread,dy=side*(29+107*env*spread)+9*(r()-.5);
        line([x,y],[x+dx,y+dy],(cat==='broad'?1.7:2.61)*(1.-.59*t),'#514e35');
        const m=cat==='broad'?15:23;
        for(let w=0;w<m;w++){
          const f=(w+.2)/m,xx=x+dx*f,yy=y+dy*f;
          const fader=.73+.39*Math.sin(Math.PI*f)*env;
          const leafSize=(3.9+(cat==='broad'?18.7:8.5)*r())*fader;
          for(let q of [-1,1]){
            const a=Math.atan2(dy,dx)+q*(.63+.79*r());
            const pick=Math.min(5,Math.floor(r()*4.73+f*.68));
            leaflet(xx,yy,a,leafSize*(.72+.49*r()),cat==='broad'?.41:.212,colors[pick],cat==='broad'||(w+q)%5===0);
          }
          if(cat==='needle'&&w%4===2&&w<20){
            const dir=Math.atan2(dy,dx)+side*.98,step=leafSize*.631;
            const ax=xx+step*Math.cos(dir),ay=yy+step*Math.sin(dir);
            line([xx,yy],[ax,ay],1.14,colors[0]);
            for(let b=0;b<5;b++)leaflet(ax+(b*.43)*Math.cos(dir),ay+(b*.67)*Math.sin(dir),dir+(b-2)*.37,3.43+r()*5.21,.215,colors[1+b%4],false);
          }
        }
      }
    }
    c.restore();
  }
  forestArt=cv;return cv;
}
function crownMat(T){
  const tex=new T.CanvasTexture(paintBoughs());
  tex.anisotropy=4;
  return new T.ShaderMaterial({side:T.DoubleSide,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),art:{value:tex},stamp:flowClock},
    vertexShader:`varying vec2 atlas;varying vec3 p,local;varying vec2 canopy;
      attribute vec2 shade;uniform float stamp;
      #include <fog_pars_vertex>
      void main(){
        atlas=uv;canopy=shade;
        vec3 q=position;
        float drag=clamp(max(q.y,0.),0.,1.);
        q.x+=.009*drag*drag*sin(stamp*.772+instanceMatrix[3].x*.183+q.z*23.1);
        q.z+=.006*drag*drag*cos(stamp*.622+instanceMatrix[3].z*.134+q.x*15.);
        local=(instanceMatrix*vec4(q,1.)).xyz;
        p=(modelMatrix*vec4(local,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D art;varying vec2 atlas;varying vec3 p,local;varying vec2 canopy;
      #include <fog_pars_fragment>
      void main(){
        vec4 c=texture2D(art,atlas);
        float atlasMip=length(fwidth(atlas))*768.;
        if(c.a<.359-.105*smoothstep(2.1,7.6,atlasMip))discard;
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 sun=normalize(vec3(.448,.304,-.821)),eye=normalize(cameraPosition-p);
        if(dot(n,eye)<0.)n=-n;
        float face=smoothstep(-.09,.781,dot(n,sun));
        float transmission=smoothstep(.04,.873,-dot(n,sun))*.529*pow(max(dot(-eye,sun),0.),2.7);
        float fray=1.-smoothstep(.373,.896,c.a);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),2.7);
        float loft=canopy.y;
        // Lean rim highlights on sun-facing fine leaves; deep green
        // translucency rather than overlit faces in lower foliage.
        vec3 cool=mix(vec3(.677,.801,.826),vec3(.831,.901,.851),loft);
        vec3 warm=mix(vec3(.952,1.03,.858),vec3(1.325,1.246,.985),loft);
        vec3 color=c.rgb*canopy.x*mix(cool,warm,face*(.53+.41*loft));
        color+=vec3(.314,.246,.093)*transmission*(.63+.43*fray);
        color+=edge*fray*(.017+.055*loft)*vec3(.75,.81,.46)*face;
        #ifdef USE_FOG
          vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
          float q=clamp(1.-exp(-pow(vFogDepth*fogDensity,1.59)) + smoothstep(25.,317.,vFogDepth)*.094,0.,1.);
          color=mix(color,h,smoothstep(.01,1.,q));
        #endif
        gl_FragColor=vec4(color,1.);
      }`});
}
function taperedLimb(T,b,points,rad,ink,rand,cheap=false){
  const rows=[],N=cheap?5:7;
  const axis=new T.Vector3(),U=new T.Vector3(0,1,0),Q=new T.Vector3(),V=new T.Vector3();
  for(let j=0;j<points.length;j++){
    const p=points[j],u=points[Math.max(0,j-1)],v=points[Math.min(points.length-1,j+1)];
    axis.copy(v).sub(u).normalize();
    Q.crossVectors(Math.abs(axis.y)>.86?V.set(1,0,0):U,axis).normalize();
    V.crossVectors(axis,Q).normalize();
    const t=j/(points.length-1),r=rad*(.078+.922*(1-t)**.786);
    const ring=[];
    for(let i=0;i<N;i++){
      const phi=i*TAU/N+.39*t,pinch=r*(.88+.13*Math.sin(i*3.1+t*.772));
      ring.push(p.clone().addScaledVector(Q,pinch*Math.cos(phi)).addScaledVector(V,pinch*Math.sin(phi)));
    }
    rows.push(ring);
    if(j)for(let i=0;i<N;i++){
      const k=(i+1)%N;
      b.quad(rows[j-1][i],ring[i],ring[k],rows[j-1][k],shade(ink,.881+.233*rand()),1);
    }
  }
}
function fanBaker(T){
  const pos=[],uv=[],shadeVal=[],ind=[];
  const Y=new T.Vector3(0,1,0),H=new T.Vector3(),V=new T.Vector3(),F=new T.Vector3();
  function fan(a,b,w,curve,twist,k,light,loft,div=3,cols=2){
    F.copy(b).sub(a).normalize();
    H.crossVectors(Y,F).normalize();
    if(H.lengthSq()<.7)H.set(.809,0,.588);
    V.crossVectors(F,H).normalize();
    // Each half of the fan cups and twists, never a planar square.
    const s0=pos.length/3;
    for(let j=0;j<=div;j++){
      const t=j/div,m=Math.sin(Math.PI*(.036+t*.928));
      const belly=(.239+.853*m**.6),tilt=twist*(.559+t*.69);
      const center=a.clone().lerp(b,t).addScaledVector(V,curve*m);
      for(let c=0;c<=cols;c++){
        const f=c/cols,r=(f-.5)*w*belly;
        const y=r*tilt-.219*Math.abs(r)*m;
        const p=center.clone().addScaledVector(H,r).addScaledVector(V,y);
        pos.push(p.x,p.y,p.z);
        uv.push((k%2)*.5+.008+.483*t,.008+(1-Math.floor(k/2))*.5+.484*f);
        shadeVal.push(light*(.921+.08*t+.032*Math.cos(5.3*f)),loft);
        if(j&&c){
          const q=pos.length/3-1,N=cols+1;
          ind.push(q-N-1,q-N,q,q-N-1,q,q-1);
        }
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('shade',new T.Float32BufferAttribute(shadeVal,2));
    g.setIndex(ind);return g;
  }
  return {fan,finish};
}
// Broken-leader redwood. Its foot and instance remain at the same surveyed
// anchor; asymmetric buttresses tuck beneath the soil. One swept replacement
// leader forks off the older stem and reuses the lower crown's existing fans.
function scarletStem(T,b,center,seed,far,low){
  const N=far||low?7:9,phase=TAU*seed,ink=bark,r=.034;
  const rng=random(hash((seed*0xffffffff)>>>0)^702579841);
  const ridges=Array.from({length:N},(_,i)=>.93+.18*Math.sin(i*2.38+phase)+.11*rng());
  const footingAxis=phase+.81,arcAxis=phase-1.38;
  const get=t=>{
    const p=center(t),fade=smooth(.069,.27,t);
    const tip=.037*fade*(1-.61*smooth(.36,.91,t));
    const lower=.023*fade*(1-.72*smooth(.22,.63,t));
    p.x+=tip*Math.cos(arcAxis)+lower*Math.sin(t*9.11)*Math.cos(footingAxis);
    p.z+=tip*Math.sin(arcAxis)+lower*Math.sin(t*9.11)*Math.sin(footingAxis);
    return p;
  };
  const tiers=[[-.033,1.63],[.049,1.48],[.093,1.27],[.154,1.06],
               [.265,.851],[.417,.682],[.605,.514],[.819,.342],[.994,.078]];
  let prev=null;
  for(let j=0;j<tiers.length;j++){
    const [t,k]=tiers[j],p=get(t);const ring=[];
    for(let i=0;i<N;i++){
      const f=TAU*(i/N)+phase+.345*t+.081*Math.sin(i*6.37+t*4.9);
      const ridge=ridges[i]+.037*Math.sin(t*26.7+i*3.19);
      const flare=(1-smooth(.07,.184,t))*.31*Math.max(0,Math.cos(f*3+footingAxis))**1.51;
      const width=r*(k*ridge+flare);
      const dip=(t<.154?(1-t/.155)*.014:.0037)*Math.sin(f*2+phase);
      ring.push(addAt(T,p,width*Math.cos(f),dip,width*Math.sin(f)));
    }
    if(prev)for(let i=0;i<N;i++){
      const k=(i+1)%N;
      const stain=.822+.159*ridges[i]+.102*Math.sin(i*2.3+phase);
      b.quad(prev[i],ring[i],ring[k],prev[k],shade(ink,stain),1);
    }
    prev=ring;
  }
  const a=phase+2.64,x=Math.cos(a),z=Math.sin(a);
  const take=(t,off,twist)=>addAt(T,get(t),x*off-z*twist,0,z*off+x*twist);
  const lead=[take(.211,.003,0),take(.274,.031,.006),take(.346,.061,.013),
              take(.443,.093,-.007),take(.557,.103,-.016),take(.613,.102,-.009)];
  taperedLimb(T,b,far?[lead[0],lead[1],lead[3],lead[5]]:lead,.022,shade(ink,1.03),rng,far||low);
  const scar=take(.163,-.002,0);
  const stub=[scar,addAt(T,scar,-.029*x,.045,-.029*z),addAt(T,scar,-.056*x,.108,-.056*z)];
  taperedLimb(T,b,stub,.0122,shade(ink,.818),rng,true);
  const path=far?[lead[0],lead[1],lead[3],lead[5]]:lead;
  const leader=t=>{
    for(let i=1;i<path.length;i++)if(t<=path[i].y){
      const f=Math.max(0,(t-path[i-1].y)/(path[i].y-path[i-1].y));
      return path[i-1].clone().lerp(path[i],f);
    }
    return path.at(-1).clone();
  };
  return {get,leader,az:a};
}
function* redwood(T,rand,type,far,low){
  const b=builder(T),split=type===2;
  // Keep the original position/random stream and basal anchor, without
  // retaining the old stem polygons for this one family.
  const oldGet=trunk(T,split?{quad(){}}:b,b.vec(),1,type===1?.05:.034,rand,type===1?[.395,.244,.163]:bark,0,.124,8);
  if(!far)for(let j=0;j<15;j++)rand();
  const basis=rand();
  // Reserve previous random draws, so the root, nurse logs and positions are
  // bit-for-bit independent of this silhouette change.
  const reserved=(far?6:low?7:10)*(far?3:low?4:5)*(far?9:12);
  for(let j=0;j<reserved;j++)rand();
  const rng=random(hash((basis*0xffffffff)>>>0)),phase=basis*TAU;
  const splitStem=split?scarletStem(T,b,oldGet,basis,far,low):null, get=splitStem?.get??oldGet;
  const crown=fanBaker(T),top=far?5:low?7:9,spokes=far?3:4;
  const lift=type===1?.316:.379;
  const col=type===1?[.379,.248,.173]:[.35,.218,.155];
  const swirl=phase+.554*type;
  for(let j=0;j<top;j++)for(let i=0;i<spokes;i++){
    if(i===0&&j&&j%2===0)yield;
    const h0=j/top,t=lift+(.624-.061*type)*h0+.048*(rng()-.5);
    const stockAngle=swirl+TAU*i/spokes+j*2.398+.611*(rng()-.5);
    const forkFan=split&&j<4&&(i+j)%3===0;
    const angle=forkFan?splitStem.az+.44*Math.sin(j*2.12+phase):stockAngle;
    if((i===0&&j===1&&type===0)||(i===3&&j===2&&type===1)||(i===1&&j<3&&type===2))continue;
    const r=(.315-.246*h0**1.19)*(.67+.56*rng());
    const root=forkFan?splitStem.leader(t):get(t),up=split&&j<4?.201*Math.sin(i*2.15+j*1.51+phase)+.156:0;
    const along=(k,f=0,dy=0)=>addAt(T,root,
      r*k*Math.cos(angle+f),
      r*(.087*Math.sin(k*Math.PI*.986)+.304*k*k+up*k+dy),
      r*k*Math.sin(angle+f));
    const samples=[root,along(.24,-.043),along(.53,.036),along(.784,.149),along(1,.221)];
    const trunkWeight=(1-h0*.67)*(.0074+.0045*rng());
    if(!far||j<4)taperedLimb(T,b,far?[samples[0],samples[2],samples[4]]:samples,trunkWeight,col,rng,far||low);
    const dense=!far&&i%3!==2;
    const loft=Math.min(.96,.21+.78*h0+.18*rng());
    const dark=.749+.19*loft+.18*rng();
    const q0=along(.774,.124,-.067),q1=along(1.29,.229,.261),q2=along(1.21,.18,.445);
    crown.fan(q0,q1,r*(.514+rng()*.227),.097*r,(rng()-.5)*.87,i%3,dark,loft,far?2:3,1);
    if(!far||j>=4)crown.fan(q0,q2,r*.434,.128*r,(i%2===0?1:-1)*.69,i%3,dark*.954,loft,3,1);
    for(let k=0;k<(far?2:3);k++){
      const f=.41+k*.186,right=(k+i+j)%2===0?1:-1;
      const base=along(f,.078+.087*k,-.009);
      const a=angle+right*(.715+.374*rng()+.139*k),klen=r*(.47+.1*rng())*(1-.109*k);
      const end=addAt(T,base,klen*Math.cos(a),r*(.041+.224*rng())*(1+.193*k),klen*Math.sin(a));
      const fork=base.clone().lerp(end,.422).add(new T.Vector3(0,r*.058,0));
      if(!far&&k!==0)taperedLimb(T,b,[base,fork,end],trunkWeight*(.28+.073*k),shade(col,.891),rng,true);
      const pat=Math.floor(rng()*3),bright=dark*(.911+.217*rng());
      crown.fan(base,end,r*(.379+.239*rng()),-.081*r,(rng()-.5)*1.42,pat,bright,loft,far?2:3,1);
      if(dense && (k===1||j%3===2)){
        const secondary=addAt(T,fork,klen*.374*Math.cos(a+right*.36),r*.183,klen*.368*Math.sin(a+right*.36));
        crown.fan(fork,secondary,r*.383,.114*r,right*.88,pat,bright*.902,loft*.911,3,1);
      }
    }
  }
  // The crown terminates in several narrow, steeply swept sails at
  // different elevations, leaving gaps between adjacent old trees.
  for(let i=0;i<(far?4:6);i++){
    const a=i*2.399+phase,base=get(.792+i*.0265),r=.089-.0069*i;
    const tip=addAt(T,base,r*Math.cos(a),.108-i*.0061,r*Math.sin(a));
    crown.fan(base,tip,.076-i*.0035,.017,.48*(i%2===0?1:-1),i%3,.962,.95,3,1);
  }
  return [b.geometry(),crown.finish()];
}
function fern(T,rand,k){
  const b=builder(T),leaf=k===2?shade(broom,.803):k===3?[.514,.473,.269]:[.376,.56,.265];
  for(let i=0;i<6;i++){
    const a=TAU*i/6+rand()*.52,sz=.42+.48*rand(),base=b.vec((rand()-.5)*.21,0,(rand()-.5)*.21);
    const dot=t=>addAt(T,base,sz*t*Math.cos(a),.16*t+sz*Math.sin(t*2.693)*.578,sz*t*Math.sin(a));
    for(let j=0;j<7;j++){
      const t=(j+1)*.129,bend=.049+.144*Math.sin(t*Math.PI)*(1-.27*t);
      const p=dot(t),q=dot(t-.092),next=dot(t+.08);
      const dx=Math.cos(a),dz=Math.sin(a);
      b.tri(q,p,addAt(T,p,.021*dz,.01,-.021*dx),shade(lichen,.743),2);
      for(let f of [-1,1]){
        const blade=addAt(T,p,f*bend*dz+dx*.039,.022+.047*t,-f*bend*dx+dz*.039);
        const rib=addAt(T,p,f*bend*.48*dz,.006,-f*bend*.48*dx);
        b.tri(p,rib,blade,leaf,2);
        b.tri(rib,next,blade,shade(leaf,.716+.29*rand()),2);
      }
    }
  }
  return b.geometry();
}
function nurse(T,b,p,length,r,angle,rand){
  const n=11,rows=9,cut=length*.56,f=(u,x,y)=>addAt(T,p,u*Math.sin(angle)+x*Math.cos(angle),y,-u*Math.cos(angle)+x*Math.sin(angle));
  const point=(i,j)=>{
    const a=j*TAU/n,t=i/rows;
    const R=r*(.98-.43*t)*(.91+.16*Math.sin(j*2.76));
    return f(length*t-cut,R*Math.cos(a),R*Math.sin(a)+.16*r);
  };
  for(let i=1;i<=rows;i++)for(let j=0;j<n;j++){
    b.quad(point(i-1,j),point(i-1,j+1),point(i,j+1),point(i,j),shade(bark,.729+.36*rand()),1);
  }
  for(let j=0;j<n;j++){
    b.tri(f(-cut-.08,0,r*.18),point(0,j),point(0,j+1),shade(log,.87+.18*rand()),0);
    b.tri(f(length-cut,0,r*.187),point(rows,j+1),point(rows,j),shade(log,.83+.23*rand()),0);
  }
  for(let i=0;i<18;i++){
    const u=length*(rand()-.56);
    boulder(T,b,f(u,(rand()-.5)*r*.84,r*.73),.36+.26*rand(),.23+.15*rand(),.46+.21*rand(),moss,rand);
  }
}
const flowClock={value:0};
function stream(T,group,start,length,ground,mat){
  const g=new T.BufferGeometry(),pts=[],values=[],idx=[];
  const s0=start,step=length/Math.ceil(length/4);
  for(let i=0;i<=Math.ceil(length/4);i++){
    const u=Math.min(length,i*step),s=s0+u,x=ravineCenter(s),w=4.4+1.9*Math.sin(s/207)+5.8*opening(s);
    const p=ground(u,x,.16+1.14*opening(s));
    for(let j=0;j<=4;j++){
      const f=(j/4-.5)*2,v=ground(u,x+w*f,-.02);
      pts.push(v.x,p.y+.043*f*f,v.z); values.push(f,s%16384);
      if(i&&j){const k=pts.length/3-1;idx.push(k-6,k-5,k,k-6,k,k-1);}
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(values,2));g.setIndex(idx);
  const sheen=new T.ShaderMaterial({side:T.DoubleSide,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stamp:flowClock},
    vertexShader:`
      varying vec2 tc;varying vec3 p;
      #include <fog_pars_vertex>
      void main(){p=position;tc=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      ${elevationArt}
      varying vec2 tc;varying vec3 p;uniform float stamp;
      #include <fog_pars_fragment>
      void main(){
        vec2 delta=vec2(tc.x*4.1,tc.y*.47-stamp*.62);
        float flow=fb(delta),side=abs(tc.x);
        float skim=clamp(1.-abs(dFdx(p.y))+abs(dFdy(p.y))*.24,0.,1.);
        vec3 c=mix(vec3(.168,.258,.213),vec3(.426,.58,.501),flow);
        float chop=smoothstep(.1,.23,abs(fract(flow*1.91+tc.y*.122+side*.51)-.5));
        c=mix(c,vec3(.65,.736,.677),smoothstep(.49,.93,flow)*skim*chop*.66);
        c-=smoothstep(.72,1.,side)*.039;
        gl_FragColor=vec4(c,1.);
        #ifdef USE_FOG
        vec3 rgbaFog=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
        float mistDepth=0.;
        #ifdef FOG_EXP2
          mistDepth=1.-exp(-pow(vFogDepth*fogDensity,1.64));
        #else
          mistDepth=smoothstep(fogNear,fogFar,vFogDepth);
        #endif
        gl_FragColor.rgb=mix(gl_FragColor.rgb,rgbaFog,smoothstep(.01,1.,mistDepth));
        #endif
      }`});
  group.add(new T.Mesh(g,sheen));
}
function clouds(T,group,patches,soft,stamp=flowClock) {
  if(!patches.length)return;
  const p=[],q=[],uv=[],ids=[];
  for(let i=0;i<patches.length;i++){
    const [v,w,h,o,seed]=patches[i];
    const b=p.length/3;
    for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(v.x,v.y,v.z);uv.push(x,y);q.push(w,h,o,seed)
    }
    ids.push(b,b+1,b+2,b,b+2,b+3);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('shape',new T.Float32BufferAttribute(q,4));g.setIndex(ids);
  const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{stamp},
     vertexShader:`attribute vec4 shape;uniform float stamp;varying vec4 props;varying vec2 tc;
       void main(){
         vec4 p=modelViewMatrix*vec4(position,1.);props=shape;
         props.z*=smoothstep(7.,23.,-p.z)*(1.-smoothstep(156.,791.,-p.z));
         p.xy+=uv*shape.xy+vec2(.916*sin(stamp*.5+shape.w),.2*cos(stamp*.56+shape.w));
         tc=uv;gl_Position=projectionMatrix*p;
       }`,
     fragmentShader:`${elevationArt}
       varying vec4 props;varying vec2 tc;uniform float stamp;
       void main(){float r=length(tc);float a=(1.-smoothstep(.08,1.,r))*props.z*
          smoothstep(.19,.79,fb(tc*vec2(3.17,1.86)+props.w+vec2(stamp*.06,0.)));
          gl_FragColor=vec4(${soft?'vec3(.603,.711,.64)':'vec3(.81,.806,.614)'},a);
       }`});
  const o=new T.Mesh(g,m);o.frustumCulled=false;group.add(o);
}
function rays(T,group,starts) {
  if(!starts.length)return;
  const g=new T.BufferGeometry(),p=[],uv=[],i=[];
  for(const [a,h,wx] of starts){
    for(let j=0;j<2;j++){
      const r=p.length/3,c=new T.Vector3(wx*(j===0?1:.327),0,wx*(j===0?.66:1));
      const z=addAt(T,a,-h*.41,h,+h*.18);
      for(const [v,x,y] of [[z.clone().addScaledVector(c,-.47),-1,0],[z.clone().addScaledVector(c,.47),1,0],[a.clone().addScaledVector(c,1.11),1,1],[a.clone().addScaledVector(c,-1.11),-1,1]]){
        p.push(v.x,v.y,v.z);uv.push(x,y)
      }
      i.push(r,r+1,r+2,r,r+2,r+3);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{stamp:flowClock},
    vertexShader:`varying vec2 t;varying float d;void main(){t=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`${elevationArt}
      varying vec2 t;varying float d;uniform float stamp;
      void main(){float a=(1.-smoothstep(.009,1.,abs(t.x)))*smoothstep(.11,.490,t.y)*(1.-smoothstep(.768,1.,t.y));
        a*=.176*smoothstep(7.,27.,d)*(1.-smoothstep(150.,331.,d))*(.559+.51*fb(t*vec2(3.,7.)+vec2(.034*stamp,0.)));
        gl_FragColor=vec4(.754,.713,.441,a);
      }`});
  group.add(new T.Mesh(g,mat));
}
export function createEnvironment(){
  return {update({time}){flowClock.value=time;}};
}
export const lightPaths=glenLightPaths;

export function* buildSection(ctx) {
  let {THREE:T,group,index,start,length,low,seed,rand,road,ground,widthAt,zone,anchor}=ctx;
  customGround(T,group,'forest');
  const contact=terrainContact(group,ground);ground=contact.snap;
  const a=builder(T),mat=worldMaterial(T,'forest'),canopyMat=crownMat(T),decal=[],stand=[[],[],[],[],[],[]],brush=[[],[],[],[]],roots=[];
  soil(ctx,mat);
  const district=Math.max(0,Math.min(11,Math.floor(start/9000)));
  const fire=district===5||district===9;
  const minU=17,maxU=Math.max(18,length-11);
  const shadePatches=[],lightRays=[],toeRoots=[],opened=[0,0,0,0,0,0];
  // Some sections cast a tight roof of gigantic trunks, others open the river
  // side. Sparse standing snags from old fire districts are not reused snow trees.
  const count=low?43:63;
  for(let j=0;j<count;j++){
    const u=minU+(maxU-minU)*rand(),side=rand()<.51?-1:1,close=j<(low?8:12);
    const toe=zone.halfWidth+2.71;
    const off=close?toe+12.4*rand()**1.75:toe+17+116*rand()**1.93;
    const x=off*side,s=start+u;
    if(Math.abs(x-ravineCenter(s))<(fire?13.3:8.1))continue;
    if(!close&&rand()>(fire?.75:.98))continue;
    const ht=(13.4+(close?24.4:36.2)*rand()**1.22)*(fire?.82:1);
    const p=ground(u,x,-.067*ht);
    if(fire&&rand()<.62){
      if(crossingGap(s,x)||x>0&&opening(s)>.29)continue;
      const kill=ht*(.46+.41*rand()),radius=kill*(.036+.026*rand());
      const fork=trunk(T,a,p,kill,radius,rand,burnt,0,ht*.19);
      for(let j=0;j<12;j++)rand();
      if(close)roots.push([u,x,kill,radius,seed*.004115+u*.13,true]);
      for(let j=0;j<5;j++){
        const t=.64+j*.059,origin=fork(t);
        const a0=rand()*TAU, r=1.31+3.42*rand();
        a.beam(origin,addAt(T,origin,r*Math.sin(a0),r*.311,r*Math.cos(a0)),radius*.35,radius*.28,burnt,1);
      }
    }else{
      const kind=(close?0:3)+Math.floor(rand()*3);
      const d=ht*(.814+rand()*.39);
      const yaw=rand()*TAU,lean=(rand()-.5)*.082;
      if((x>0&&off<93&&opening(s)>.26)||keepGlenLight(s,x,ht)||crossingGap(s,x)){opened[kind]++;continue;}
      stand[kind].push([p,d,ht,d,yaw,lean]);
      if(!close&&kind%3===2&&ht>25&&Math.abs(x)<32&&s>55431&&s<55942)
        toeRoots.push([u,x,ht,d*.039,yaw,false]);
      if(close)roots.push([u,x,ht,d*(kind%3===1?.05:.034),yaw,false]);
    }
    if(close){
      decal.push([u,x,ht*.099,ht*.106,.61,-.44]);
      for(let j=1;j<=3;j++)decal.push([u-j*ht*.27,x+j*.22*ht,ht*(.051+j*.014),
            ht*.238,.119+.092*j,.47]);
    }
  }
  if(index%11===0 || index%23===2){
    for(let side of [-1,1]){
      const u=33+rand()*35,x=side*(zone.halfWidth+6.8+rand()*6.1);
      const h=42+11*rand(),p=ground(u,x,-.17);
      const d=.862*h;
      const yaw=rand()*TAU;
      if(x>0&&opening(start+u)>.29)continue;
      stand[1].push([p,d,h,d,yaw,0]);roots.push([u,x,h,d*.05,yaw,false]);decal.push([u,x,5.4,7.1,.697,-.49]);
    }
  }
  if(start===0){
    // Stage the entry with real redwood crowns and tapered root geometry,
    // matching the deeper forest rather than adding generic cone evergreens.
    const f=random(hash(seed^0x171cc93));
    for(const [u,side,off,h] of [[52,-1,5.94,14.8],[73,-1,6.94,12.9],[144,-1,7.96,18.4]]){
      const x=side*(widthAt(u)+off),d=h*(.83+.16*f()),yaw=f()*TAU;
      stand[1].push([ground(u,x,-.15),d,h,d,yaw,(f()-.52)*.092]);
      roots.push([u,x,h,d*.05,yaw,false]);decal.push([u,x,2.3,3.6,.59,-.45]);
    }
  }
  for(let k=0;k<6;k++)if(stand[k].length||opened[k]){
    yield;
    const [trunkGeo,crownGeo]=yield* redwood(T,rand,k%3,k>=3,low);
    repeat(T,group,trunkGeo,mat,stand[k]);repeat(T,group,crownGeo,canopyMat,stand[k]);
    // Preserve each tree's position, volume and crown colour. Beyond the
    // detail band keep scaffold limbs but no individual twig geometry.
    if(k<3&&stand[k].length){
      const [nearStem,nearCrown]=group.children.slice(-2);
      const [stem,leaves]=yield* redwood(T,random(hash(seed^k^917)),k,true,true);
      repeat(T,group,stem,mat,stand[k]);repeat(T,group,leaves,canopyMat,stand[k]);
      const [farStem,farCrown]=group.children.slice(-2);
      farStem.visible=farCrown.visible=false;
      (group.userData.fieldLod??=[]).push([nearStem,farStem],[nearCrown,farCrown]);
    }
  }

  for(let j=0;j<(low?101:174);j++){
    const u=rand()*length,side=rand()<.62?-1:1;
    const x=side*(zone.halfWidth+.81+(8+22*rand())*rand()**3.51);
    const W=.44+1.17*rand()**1.92;
    const field=Math.sin(u*.049+start*.013+x*.29);
    if(rand()>.69+.21*field)continue;
    const type=fire&&rand()>.39?3:Math.floor(rand()*3);
    const X=side*Math.max(Math.abs(x),widthAt(u)+.36+1.33*W);
    brush[type].push([ground(u,X,-.052),W,W*.82,W,rand()*TAU,(rand()-.5)*.311]);
    if(W>.74&&Math.abs(x)<14&&j%2===0)decal.push([u,X,W*.7,W*.81,.26,.7]);
  }
  for(let i=0;i<4;i++)if(brush[i].length){
    yield;repeat(T,group,fern(T,rand,i),mat,brush[i]);nearOnly(group,group.children.at(-1));
  }
  yield;
  for(let i=0;i<(low?46:98);i++){
    if(i&&i%27===0)yield;
    const u=rand()*length,s=rand()<.59?-1:1;let x=(zone.halfWidth+.69+72*rand()**2.51)*s;
    if(s===1&&Math.abs(ravineCenter(start+u)-x)<6.9)continue;
    const r=.18+1.72*rand()**2.4;
    x=s*Math.max(Math.abs(x),widthAt(u)+.58+r*1.14);
    boulder(T,a,rockFoot(ground,u,x,r,r*.98,.236),r,r*(.61+.54*rand()),r*(.72+.72*rand()),shade(stone,.8+.39*rand()),rand,
         rand()>.29?[.422,.54,.303,.8]:null);
    if(r>.58&&Math.abs(x)<25)decal.push([u,x,r*1.22,r*1.35,.469,-.48]);
  }
  yield;
  // Dark mushroom and shelf-fungus groups concentrate along damp roots.
  for(let j=0;j<(low?12:25);j++){
    const u=rand()*length,x=(zone.halfWidth+1.03+5.4*rand()**2.2)*(rand()>.45?-1:1);
    for(let k=0;k<3;k++){
      const h=.117+.2*rand(),p=ground(u+(rand()-.5)*.89,x+(rand()-.5)*.58,-.001);
      a.beam(p,addAt(T,p,.026,h,0),h*.12,h*.177,bank,2);
      boulder(T,a,addAt(T,p,.027,h,0),h*.62,h*.269,h*.67,[.583,.337,.211],rand);
    }
  }
  yield;
  const landmarks=spec.landmarks.map(({km,title},j)=>({u:km*1000-start,title,j})).filter(x=>x.u>=0&&x.u<length);
  if(landmarks.length||index%13===4){
    const {u,title,j}=landmarks[0]||{j:Math.floor(rand()*12),u:length*(.27+.49*rand()),title:''};
    const s=j%2===0?1:-1;
    const bld=(x,y,z)=>ground(u+z,x*s,y);
    const spot=ground(u,(zone.halfWidth+7.1)*s,-.18);
    if(j===0||j===10){
      const h=47,trees=[];
      for(let t of [-1,1]){
        const root=ground(u+t*8,t*10.7,-.21),radius=49+t*3;
        const yaw=rand()*TAU;
        trees.push([root,radius,h+t*2,radius,yaw,t*.019]);
        roots.push([u+t*8,t*10.7,h+t*2,radius*.05,yaw,false]);
        decal.push([u+t*8,t*10.37,4.85,5.5,.742,-.54]);
      }
      const [wood,needles]=yield* redwood(T,rand,1,false,low);
      repeat(T,group,wood,mat,trees);repeat(T,group,needles,canopyMat,trees);
    }else if(j===1||j===9){
      nurse(T,a,spot,19.4+3*rand(),1.43,Math.PI*.137*s,rand);
      for(let i=0;i<4;i++){
        const p=bld(zone.halfWidth+6.5,.24,i*2.5-5);
        nurse(T,a,p,11.7+.92*i,.6+.21*i,Math.PI*.203,rand);
      }
    }else if(j===2||j===3||j===6){
      const x=ravineCenter(start+u),far=Math.max(8,Math.min(39,x*.7));
      if(j===3)gorgeFall(T,group,a,rand,ground,u,start,Math.min(x-3,far+8));
      // The inland observation landing follows the higher bank rather
      // than disappearing under the distant rim of the ravine.
      let lowDeck=ground(u,11,.65).y;
      for(let x=11;x<=far+8;x+=2)lowDeck=Math.max(lowDeck,ground(u,x,.48).y);
      const at=(i,y,k)=>{
        const p=ground(u+k,i,.0);p.y=lowDeck+y;return p;
      };
      for(let i=11;i<far+8;i+=.39){
        a.beam(at(i,0,-2.65),at(i,0,2.65),.38,.118,cedar,1);
        if(i%3.88<.42){
          for(let d of [-2.59,2.59]){
            const p=at(i,.83,d);
            a.beam(ground(u+d,i,-.8),p,.177,.178,cedar,1);
          }
        }
      }
      for(let q of [-2.56,2.56]){
        a.beam(at(10.87,.82,q),at(far+7.92,.82,q),.103,.14,cedar,1);
        a.beam(at(10.87,.432,q),at(far+7.92,.432,q),.096,.124,cedar,1);
      }
    }else if(j===4){
      forestryOutpost(T,group,a,rand,ground,u,s*12.114,zone,title);
      decal.push([u-4.51,s*11.7,5.11,6.162,.511,.24]);
    }else if(j===8){
      yield* backwater(T,group,a,ground,road,start,anchor.y,widthAt,random(hash(seed^49174921)),low,decal);
    }else if(j===11){
      const at=(x,y,z)=>addAt(T,spot,x,y,z);
      a.box(at(0,.53,0),6.58,1.21,5.35,stone,0);
      a.box(at(0,2.08,0),6.25,2.5,5.21,cedar,1);
      for(let z of [-2.62,2.62])a.tri(at(-3.16,3.27,z),at(0,4.89,z),at(3.16,3.27,z),cedar,1);
      for(let t of [-1,1]){
        a.quad(at(0,5.016,-3.133),at(0,5.016,3.133),at(3.64*t,3.07,3.133),at(3.64*t,3.07,-3.133),[.405,.455,.319],5);
        for(let v=-3.067;v<=3.05;v+=.29)a.beam(at(0,5.029,v),at(3.63*t,3.10,v),.067,.067,moss,1);
      }
      for(let t=0;t<17;t++)a.beam(at(-3.17,1.03+t*.13,2.65),at(3.17,1.03+t*.13,2.65),.077,.081,cedar,1);
      for(let t of [-1.64,1.62]){
        a.box(at(t,2.11,2.71),1.28,.997,.124,[.261,.376,.352],5);
        a.box(at(t,2.09,2.801),.097,1.02,.105,cedar,1);
        a.box(at(t,2.09,2.801),1.32,.097,.105,cedar,1);
      }
      a.box(at(0,1.82,2.711),1.1,1.73,.155,bank,1);
      a.box(at(0,.87,2.92),1.73,.282,.55,cedar,1);
    }else if(j===5){
      for(let i=0;i<18;i++){
        const p=bld(12+rand()*24,-.08,(rand()-.5)*43),ht=2.11+8.63*rand();
        trunk(T,a,p,ht,.31+.44*rand(),rand,burnt,3,2.18,6);
      }
    }else{
      for(let i=0;i<18;i++){
        const q=bld(11.7+14*rand(),-.23,5.7+rand()*16);
        const r=.8+3.28*rand()**1.52;
        boulder(T,a,q,r,r*(.7+.25*rand()),r*.62,stone,rand,[.344,.453,.285,.514]);
      }
    }
    if(title){
      const p=bld(zone.halfWidth+1.73,1.81,-8);
      a.beam(addAt(T,p,0,-1.95,-.023),p,.189,.208,cedar,1);
      sign(T,group,p,[title,'MIST VALLEY / '+((u+start)/1000).toFixed(1)+' KM'],2.18,.88,s*.052,['#323e31','#ebdfba','#97865e']);
    }
  }
  yield;
  yield* understory(T,group,a,mat,seed,start,length,ground,widthAt,decal,low);
  yield* coppiceBerms(T,a,ground,widthAt,start,length,seed,roots,decal,low);
  yield* sideValley({...ctx,ground},mat,decal);
  yield* tracedRunnels({...ctx,ground},mat,canopyMat,fanBaker,flowClock);
  yield* watershed({...ctx,ground},mat,canopyMat,fanBaker,decal,roots);
  yield* rootPass(T,group,ground,widthAt,toeRoots.length?[...roots,...toeRoots]:roots,seed,mat,low);
  yield* subCanopy(T,group,mat,canopyMat,ground,widthAt,start,length,roots,seed,low);
  yield;
  yield* groundLight(T,group,stand,road,start,length,low);
  timberCulvert(T,group,a,ground,zone,random(hash(seed^2718321)),start,length,index,decal);
  yield;
  yield* dampVerge(T,group,a,random(hash(seed^12582172)),ground,widthAt,start,length,low,decal);
  if(index%3!==1||!low)stream(T,group,start,length,ground,mat);
  yield;
  if(start+length>glenArcs[0]&&start<glenArcs[1])
    yield* dressGlen({THREE:T,group,b:a,fit:ground,widthAt,start,length,low,seed,shadows:decal,clock:flowClock});
  if(decal.length)softShadows(T,group,decal,ground,[.126,.164,.112]);
  yield;
  const deck=mount(T,group,a,mat);
  if(deck&&group.userData.glenCedarTriangles)deck.name="forest floor and nurse log";
  yield;
  for(let i=0;i<(low?8:14);i++){
    const u=rand()*length,s=start+u;
    const x=rand()>.36?(ravineCenter(s)+(rand()-.5)*26):(rand()-.5)*39;
    if(i%2&&opening(s)>.18){
      const d=102+69*Math.sin(i*2.51+s*.013)*.34;
      const fog=ground(u,d,8.5+5.7*Math.cos(i*1.32));
      shadePatches.push([fog,38+16*Math.sin(i),9.2+6.1*Math.cos(i*.72),.51,i*45.22+start]);
    }
    const p=ground(u,x,.9+rand()*4.61);
    shadePatches.push([p,9+26*rand(),2.72+7.3*rand(),.286+.279*rand(),rand()*124.]);
    if(i<(low?2:4)&&index%6!==3){
      const u1=u+(rand()-.5)*33, x1=x*(rand()>.55?.39:.81);
      const ray=[ground(u1,x1,1.94),21+19*rand(),2.51+3.61*rand()];
      if(!(start+u1>55748&&start+u1<55951&&x1>7.4))lightRays.push(ray);
    }
  }
  clouds(T,group,shadePatches,true);
  rays(T,group,lightRays);
}

function* understory(T,group,a,mat,seed,start,length,ground,widthAt,decal,low){
  const rng=random(hash(seed^67239731)),dry=rng();
  const pods=[],fernGeo=fern(T,rng,2);
  const constellations=Math.floor(length/(low?19.6:13.2));
  for(let i=0;i<constellations;i++){
    if(i&&i%9===0)yield;
    const u=8+(i+rng()*.81)*length/constellations;
    const side=rng()<.57?-1:1,edge=widthAt(u)+.5;
    const crowd=3+Math.floor(rng()*4),depth=.87+4.3*rng();
    for(let j=0;j<crowd;j++){
      const v=u+(rng()-.53)*4.58,x=side*(edge+depth*(.46+.7*rng()));
      const c=.33+.94*rng(),X=side*Math.max(Math.abs(x),widthAt(v)+.357+1.35*c),p=ground(v,X,-.048);
      const pod=[p,c*(1+.2*rng()),c*.84,c,rng()*TAU,(rng()-.5)*.3];
      // Give the opaque foliage layers a single owner where the modeled
      // bracken bank overlaps this generic undergrowth constellation.
      if(!onBenchTongue(start+v,side,X,widthAt(v)))pods.push(pod);
    }
    const v=u+(rng()-.5)*3;
    const x=side*(edge+2.7+2.23*rng());
    const r=(.43+1.32*rng()**1.99)*(dry>.79?.7:1),p=rockFoot(ground,v,x,r,r,.179);
    if(i%3===1){
      boulder(T,a,p,r,r*(.641+.47*rng()),r*(.79+.41*rng()),shade(stone,.797+.3*rng()),rng,[.373,.492,.249,.851]);
      if(r>.59)decal.push([v,x-.04,r*1.26,r*1.23,.507,-.391]);
    }
    if(i%7===3&&dry<.82){
      const q=ground(v,side*(edge+4.91+3.13*rng()),.09);
      nurse(T,a,q,3.45+4.4*rng(),.271+.417*rng(),(rng()-.5)*.861,rng);
    }
  }
  repeat(T,group,fernGeo,mat,pods);if(pods.length)nearOnly(group,group.children.at(-1));
}

function duffMound(T,b,fit,u,x,ru,rx,ht,phase,rng){
  const rings=[],N=9,earth=[.332,.292,.204],green=[.343,.438,.248];
  // Both rings follow the rendered triangles. The outside perimeter is
  // buried; only the low, root-lifted skin rises above the grassy toe.
  for(let j=0;j<3;j++){
    const k=[1,.674,.247][j],lift=[-.096,ht*.44,ht*.83][j],ring=[];
    for(let i=0;i<N;i++){
      const t=i*TAU/N,r=(.84+.14*Math.cos(t*3+phase)+.11*Math.sin(5*t-phase))*k;
      const du=Math.cos(t)*r*ru,xz=Math.sin(t)*r*rx;
      const y=lift+(j?ht*.189*Math.cos(t*.98+phase)*k:0);
      ring.push(fit(u+du,x+xz+du*.131,y));
    }
    rings.push(ring);
  }
  for(let j=0;j<2;j++)for(let i=0;i<N;i++){
    const k=(i+1)%N,wet=.83+.22*rng(),c=shade(j===0&&i%3!==1?earth:green,wet);
    b.quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],c,j===0?0:2);
  }
  const tip=fit(u+ru*.076,x-rx*.048,ht);
  for(let i=0;i<N;i++)b.tri(rings[2][i],tip,rings[2][(i+1)%N],shade(green,.86+.22*rng()),2);
}
function benchTongue(cell){
  const side=cell%2?1:-1,e=benchEvent(cell,side);
  const centre=cell*57+(side<0?66:11.5)+17.5*e.deep;
  return {side,e,centre,f:benchStrength(centre)};
}
function onBenchTongue(s,side,lateral,w){
  if(benchStrength(s)<=.11)return false;
  const cell=Math.floor(s/57);
  for(let i=cell-2;i<=cell;i++){
    const t=benchTongue(i),{e,f,centre}=t;
    if(t.side===side&&f>.11&&e.quiet<=.81+.11*f&&Math.abs(s-centre)<6.47&&
       Math.abs(Math.abs(lateral)-w-2.94-1.27*e.deep)<2.68)return true;
  }
  return false;
}
function brackenRake(T,b,p,h,phase,rand,low){
  const leaf=[.367,.478,.262],inner=[.292,.394,.229],rachis=[.376,.376,.224];
  for(let i=0;i<(low?3:4);i++){
    const t=phase+i*2.39996+rand()*.33;
    const U=[Math.cos(t),Math.sin(t)],V=[-U[1],U[0]],len=h*(.761+.52*rand());
    const at=(f,g=0,y=0)=>addAt(T,p,U[0]*len*f+V[0]*g,
      len*(.12*f+Math.sin(f*2.79)*.637)+y,U[1]*len*f+V[1]*g);
    let prev=at(0);
    for(let k=1;k<=4;k++){
      const f=k*.217,q=at(f),r=at(f,-.028*(1.-.7*f));
      b.tri(prev,q,r,shade(rachis,.91+.1*Math.sin(k+i)),2);
      const wide=len*(.162+.197*Math.sin(3.55*f+.1))*(1-.518*f);
      if(k<=3)for(const side of [-1,1]){
        const tip=at(f+.129,side*wide,.019+h*.026*k);
        const spine=at(f+.072,side*wide*.47,h*.066*(1.-.48*f));
        const gutter=at(f-.084,side*wide*.43,-h*.026);
        b.tri(q,spine,tip,shade(leaf,.85+.171*rand()),2);
        b.tri(q,gutter,tip,shade(inner,.83+.198*rand()),2);
      }
      prev=q;
    }
    b.tri(at(.81),at(.94,.035*h,.033*h),at(1.079,-.012*h),leaf,2);
  }
}
function* coppiceBerms(T,b,fit,widthAt,start,length,seed,roots,decal,low){
  if(start+length<52350||start>59730)return;
  const step=57;
  for(let cell=Math.floor(start/step)-2;cell<=Math.floor((start+length)/step);cell++){
    if(cell%2===1)yield;
    const {side,e,centre,f}=benchTongue(cell),rn=random(hash(cell^14062237)),u=centre-start;
    if(u<8||u>length-9||f<.07||e.quiet>.81+.11*f)continue;
    let x=side*(widthAt(u)+2.94+1.27*e.deep);
    if(roots.some(([v,r])=>Math.abs(u-v)<4.8&&Math.abs(r-x)<2.42))x+=side*.64;
    const relief=fit(u,x+.87).y-fit(u,x-.87).y;
    if(Math.abs(relief)>1.52)continue;
    // The uphill side has a broader windthrow pan; the lower side a narrow
    // frond-covered tongue. Both spread into, rather than up from, the bank.
    const isPan=side<0,ru=(isPan?2.92+1.52*rn():4.42+1.72*rn())*(.61+.39*f);
    const rx=(isPan?1.93:1.48)+.65*rn(),rise=(.478+.511*e.deep)*(.55+.45*f);
    const fittedBank=(v,z,h)=>fit(v,side*Math.max(Math.abs(z),widthAt(v)+.44),h);
    duffMound(T,b,fittedBank,u,x,ru,rx,rise,e.phase,rn);
    // Two interlaced limbs lying in the duff run. The split grain lifted at
    // the broken end is visible at road scale, unlike speckle in a color map.
    const a=fit(u-ru*.77,x+side*.48,-.04),c=fit(u+ru*.59,x+side*1.11,-.064);
    const m=fit(u+ru*.023,x+side*.29,rise*.627),pr=.244+.261*e.deep;
    taperedLimb(T,b,[a,m,c],pr,shade(bark,.768),rn,true);
    const q=fit(u+ru*.344,x+side*1.07,.132),twig=fit(u+ru*.62,x+side*2.05,-.045);
    taperedLimb(T,b,[m,q,twig],pr*.547,shade(cedar,.986),rn,true);
    for(let k=0;k<3;k++){
      const t=(k-1)*.162;
      b.tri(addAt(T,a,.28+t,.021,-.051),addAt(T,a,.304+t,.212+k*.043,-.022),
        addAt(T,a,.36+t,.083,.117),shade(log,1.02-.097*k),1);
    }
    for(let j=0;j<(low?3:5);j++){
      const v=u+(j/(low?2:4)-.5)*ru*1.87+(rn()-.5)*.934;
      const sideShift=(rn()-.61)*(isPan?3.67:2.52),h=(.878+.819*rn())*(.63+.37*f);
      const toe=side*Math.max(widthAt(v)+Math.max(2.15,.54+1.59*h),Math.abs(x)+sideShift);
      const lift=rise*.53*(1-smooth(.21,.97,Math.hypot((v-u)/ru,(toe-x)/rx)));
      const p=fit(v,toe,-.057+lift);
      brackenRake(T,b,p,h,e.phase+j*.773,rn,low);
    }
    // Defining the dark contact under a single group is enough; the small
    // fern blades are deliberately not separate shadow-draw emitters.
    decal.push([u,x,rx*1.12,ru*.83,.322+.074*f,.13*side]);
  }
}

function* backwater(T,group,b,ground,road,start,anchorY,widthAt,rand,low,decal){
  const u=mistBay.s-start,cx=mistBay.x,flat=mistBay.level-anchorY,pts=[],uv=[],faces=[];
  const g=new T.BufferGeometry(),n=low?18:28,cols=low?7:11;
  for(let i=0;i<=n;i++){
    const t=2*i/n-1,z=u+t*mistBay.run*.962;
    const rim=Math.sqrt(Math.max(.002,1-t*t))*.92;
    for(let j=0;j<=cols;j++){
      const x=(2*j/cols-1)*rim,p=road(z,cx+x*mistBay.span,0);
      pts.push(p.x,flat,p.z);uv.push(x,t);
      if(i&&j){const k=pts.length/3-1;faces.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);}
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);
  const m=new T.ShaderMaterial({fog:true,side:T.DoubleSide,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stamp:flowClock},
    vertexShader:`varying vec2 at;varying vec3 p;
      #include <fog_pars_vertex>
      void main(){
        at=uv; p=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`${elevationArt}
      uniform float stamp; varying vec2 at; varying vec3 p;
      #include <fog_pars_fragment>
      void main(){
        float rim=smoothstep(.52,.96,length(at));
        float rip=fb(at*vec2(13.,47.)+vec2(stamp*.103,-stamp*.24));
        float gust=fb(at*vec2(7.2,11.3)-vec2(stamp*.087,.03*stamp));
        vec3 N=normalize(vec3((rip-.5)*(.032+.043*gust),1.,(gust-.5)*.058));
        vec3 eye=normalize(cameraPosition-p);
        float fres=pow(1.-max(0.,dot(N,eye)),3.6);
        vec3 c=mix(vec3(.185,.276,.232),vec3(.393,.555,.49),(.489+.511*gust)*fres*.85);
        c=mix(c,vec3(.295,.323,.232),rim*.42+smoothstep(.688,.92,gust)*.132);
        c+=vec3(.49,.583,.51)*smoothstep(.64,.97,rip)*fres*.193;
        gl_FragColor=vec4(c,1.);
        #ifdef USE_FOG
          vec3 f=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.4167))*1.055-.055);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,f,1.-exp(-pow(vFogDepth*fogDensity,1.49)));
        #endif
      }`});
  const pool=new T.Mesh(g,m);pool.name='still-backwater';group.add(pool);
  const stoneTint=[.304,.352,.29],wetCedar=[.313,.258,.181],rail=[.317,.36,.294],float=[.699,.554,.294];
  // A short observation boardwalk. Its lead end rests on the high bank and
  // the lower ends stand on individual posts seated in the clay.
  const deckU=u+2.9,deckH=flat+.76;
  const a=(du,x,dy)=>{const p=road(deckU+du,x,0);p.y=deckH+dy;return p;};
  for(let i=0;i<22;i++){
    const x=8.82+i*.258;
    if(i===17||i===18)continue;
    b.beam(a(-1.04,x,0),a(1.08,x,.011*(i%3)),.231,.112,shade(wetCedar,.75+.31*rand()),1);
  }
  for(let j of [-.89,.87]){
    b.beam(a(j,8.78,-.143),a(j,14.53,-.146),.167,.205,shade(wetCedar,.762),1);
    for(let x of [9.5,11.3,13.47,14.47]){
      const at=ground(deckU+j,x,-.173);
      b.beam(at,a(j,x,x>13?1.269:.854),.147,.143,wetc(j,x),1);
    }
    if(j<0) b.beam(a(j,9.47,.85),a(j,13.48,1.272),.104,.121,rail,5);
    else b.beam(a(j,9.46,.85),a(j,11.29,.854),.089,.093,rail,5);
  }
  b.beam(a(-.89,13.49,.54),a(.87,14.45,1.27),.072,.108,shade(rail,.73),1);
  const near=ground(deckU,8.32,.0),step0=a(0,8.85,0);
  for(let j=0;j<3;j++){
    const p=near.clone().lerp(step0,(j+.2)/3.1);
    b.box(p,.278,.145,1.661,shade(wetCedar,.765+.042*j),1);
  }
  // Old survey gauge against the still water and moss line.
  const gaugeU=u+8.82,gaugeX=16.9,gaugeFoot=ground(gaugeU,gaugeX,-.17);
  const ga=(x,y,z)=>addAt(T,gaugeFoot,x,y,z),top=3.06+Math.max(0,flat-gaugeFoot.y)*.31;
  b.beam(gaugeFoot,ga(.021,top,.014),.142,.107,rail,5);
  b.box(ga(.026,top-.73,.083),.196,1.38,.112,[.729,.69,.51],5);
  for(let j=0;j<9;j++){
    const y=top-1.28+.13*j;
    b.box(ga(.017,y,.147),j%2===0?.184:.116,.033,.033,[.322,.389,.334],5);
  }
  b.box(ga(.021,top+.04,.018),.227,.12,.234,float,5);
  const s=u-36.7,off=widthAt(s)+2.87,way=ground(s,off,.0),wa=(x,y,z)=>addAt(T,way,x,y,z);
  for(const x of [-.65,.65]){
    const toe=ground(s,off+x,-.16);
    b.beam(toe,wa(x,2.186,.02),.105,.111,rail,5);
  }
  b.box(wa(0,1.886,.04),1.73,.588,.109,wetCedar,1);
  sign(T,group,wa(0,1.903,.102),['低雾水湾 →','BACKWATER'],1.69,.59,.0,['#364842','#d9cfab','#a19469']);
  decal.push([deckU,10.58,2.396,1.237,.421,-.18]);
  for(let i=0;i<(low?20:34);i++){
    if(i&&i%16===0)yield;
    const q=i*TAU*.618034,du=Math.cos(q)*(mistBay.run*.92+.81*rand()),
      x=cx+Math.sin(q)*(mistBay.span*.9+1.1*rand());
    const p=ground(u+du,x,-.109);
    if(i%4===0){
      const r=.47+.44*rand();
      boulder(T,b,p,r,r*.48,r*.725,stoneTint,rand,[.397,.492,.29,.63]);continue;
    }
    for(let j=0;j<4;j++){
      const h=.17+.71*rand(),dx=(rand()-.5)*.46,dz=(rand()-.5)*.41;
      const E=addAt(T,p,dx+.095+.131*rand(),h,dz+.157);
      b.beam(addAt(T,p,dx,0,dz),E,.034+.025*rand(),.031,shade(moss,.82+.35*rand()),2);
      if(j===0)b.beam(E,addAt(T,E,.01,.222,.043),.081,.077,shade(wetCedar,1.15),1);
    }
  }
  function wetc(j,x){return shade(wetCedar,.83+.078*Math.cos(x*1.49+j));}
}

function gorgeFall(T,group,b,rand,ground,u,start,x){
  const base=ground(u+18,x,.04),crest=ground(u+47,x+3.921,.03);
  const lip=Math.min(4.8,Math.max(2.8,crest.y-base.y));
  const dTop=10.7+lip,head=addAt(T,base,3.11,dTop,-5.36);
  const color=[.278,.349,.321];
  for(let j=0;j<15;j++){
    const k=j/14,side=j%2===0?-1:1;
    const p=addAt(T,base,k*3.03+(rand()-.5)*1.6,k*dTop-1.6,-k*5.38+side*(2.4+rand()*2.2));
    const r=2.2+1.96*rand();
    boulder(T,b,p,r,3.2+2.2*rand(),r*(.812+.48*rand()),color,rand,[.438,.506,.283,.48]);
  }
  const vals=[],uv=[],idx=[],rows=22;
  for(let j=0;j<=rows;j++)for(let k=0;k<=6;k++){
    const t=j/rows,f=k/6*2-1,w=1.03+t*.63;
    const p=head.clone().lerp(addAt(T,base,-.29,.39,.43),t*t*.19+t*.81);
    p.z+=f*w;p.x-=.54*Math.sin(t*Math.PI)*f*f;
    vals.push(p.x,p.y,p.z);uv.push(f,t);
    if(j&&k){const e=vals.length/3-1;idx.push(e-8,e-7,e,e-8,e,e-1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vals,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{stamp:flowClock},
     vertexShader:`varying vec2 t;varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;t=uv;gl_Position=projectionMatrix*p;}`,
     fragmentShader:`${elevationArt}
       uniform float stamp;varying vec2 t;varying float d;
       void main(){
         float wave=fb(vec2(t.x*9.8,t.y*7.1-2.1*stamp));
         float split=smoothstep(.36,.79,fb(vec2(t.x*13.97,t.y*2.1-1.39*stamp)));
         vec3 c=mix(vec3(.373,.521,.518),vec3(.768,.833,.814),wave*.67+split*.48);
         float twist=.724+.279*n(vec2(t.y*10.,-.32*stamp));
         float a=(1.-smoothstep(.758*twist,1.,abs(t.x)))*(.63+.345*split);
         gl_FragColor=vec4(c,a*(1.-smoothstep(205.,545.,d)));
       }`});
  group.add(new T.Mesh(g,mat));
  clouds(T,group,[[base,4.85,2.9,.443,4.61],[addAt(T,base,-1.3,.81,1.1),3.9,2.15,.311,6.7]],true);
}


function forestryOutpost(T,group,a,rand,ground,u,x,zone,title){
  const p=ground(u+1.6,x,-.399),at=(i,j,k)=>addAt(T,p,i,j,k);
  const cedar=[.362,.273,.203],dark=[.214,.189,.147],concrete=[.394,.412,.404],
        edge=[.441,.481,.392],iron=[.386,.424,.419],glass=[.249,.427,.425],
        oldred=[.498,.277,.204];
  // Sheared roof half, flashed over exposed rafters. Loose shelves are
  // visible through translucent missing boards, rather than a solid box.
  a.box(at(0,.028,0),7.05,1.111,5.75,concrete,0);
  a.box(at(0,.571,0),6.75,.196,5.44,shade(iron,.92),5);
  for(let [i,k] of [[-3.04,-2.51],[-3.03,2.5],[3.05,2.5],[3.05,-2.49]]){
    a.beam(at(i,.631,k),at(i,3.65,k),.244,.228,dark,1);
  }
  for(let f of [-1,1]){
    for(let i=0;i<19;i++){
      const y=.68+.145*i;
      a.beam(at(f*3.055,y,-2.53),at(f*3.054,y,2.509),.06,.131,shade(cedar,.721+.44*rand()),1);
      a.beam(at(-3.025,y,f*-2.49),at(3.033,y,f*-2.49),.066,.128,shade(cedar,.82+.291*rand()),1);
    }
  }
  for(let i=0;i<19;i++){
    const y=.674+.145*i;
    for(let [L,R] of [[-3.071,-2.229],[-1.111,-.559],[.59,1.23],[2.39,3.098]]){
      if(rand()>.043)a.beam(at(L,y,2.543),at(R,y,2.549),.076,.126,shade(cedar,.714+.31*rand()),1);
    }
    if(y>2.51||y<1.307){
      a.beam(at(-2.19,y,2.56),at(-1.126,y,2.552),.08,.121,shade(cedar,.814+.284*rand()),1);
      a.beam(at(1.21,y,2.547),at(2.401,y,2.548),.08,.121,shade(cedar,.748+.28*rand()),1);
    }
    if(y>2.597)a.beam(at(-.563,y,2.55),at(.619,y,2.55),.071,.115,shade(cedar,.766+.27*rand()),1);
  }
  // Window frame, clouded glass shards and a door hung open (station disused).
  for(let x of [-1.67,1.814]){
    for(let i of [-1,1]){
      a.box(at(x+i*.566,1.925,2.599),.121,1.339,.146,dark,1);
      a.box(at(x,1.925+i*.642,2.599),1.281,.132,.123,iron,5);
    }
    a.box(at(x-.053,1.94,2.614),.073,1.24,.092,iron,5);
    a.tri(at(x-.52,1.325,2.606),at(x-.48,2.37,2.605),at(x-.09,1.4,2.606),glass,5);
    if(x>0)a.box(at(x+.31,1.915,2.602),.482,1.128,.061,shade(glass,.822),5);
  }
  for(let i=0;i<6;i++){
    const d=i*.193;
    a.beam(at(-.557+d*.764,.743,2.601+d*.659),at(-.553+d*.779,2.62,2.595+d*.658),.185,.127,shade(cedar,.756+.2*rand()),1);
  }
  for(let i=0;i<4;i++)a.box(at(-.09, .19-i*.138,2.998+i*.209),1.52+i*.146,.281,.602,shade(concrete,.76+.1*i),0);
  const slats=(y,k)=>at(0,y,k);
  for(let i=0;i<=12;i++){
    const k=-2.811+i*.461;
    a.beam(at(-3.57,3.427,k),at(-.53,5.213,k),.167,.142,dark,1);
    a.beam(at(-.53,5.218,k),at(3.58,3.355,k),.146,.154,dark,1);
    if(i%3!==0){
      const f=k+.451;
      a.quad(at(-3.58,3.571,k),at(-.53,5.349,k),at(-.53,5.349,f),at(-3.58,3.571,f),shade(edge,.819+.36*rand()),5);
    }
    if(i<4||i>7){
      const f=k+.451;
      a.quad(at(-.53,5.331,k),at(3.59,3.510,k),at(3.59,3.510,f),at(-.53,5.331,f),shade(iron,.811+.29*rand()),5);
    }
  }
  a.beam(at(-.56,5.237,-3.2),at(-.56,5.237,3.3),.11,.132,iron,5);
  a.box(at(-1.77,.741,1.492),1.85,.41,.531,dark,1);
  a.box(at(-1.74,1.118,1.511),1.882,.138,.591,shade(cedar,.915),1);
  for(let i=0;i<3;i++){
    a.box(at(3.71,.38+i*.26,-.81),1.28,.221,.771,shade(cedar,.64+.11*i),1);
    a.box(at(3.71,1.142,-.804),1.10,.141,.632,edge,5);
  }
  const post=[.424,.476,.434];
  for(let i=0;i<4;i++){
    const pt=ground(u-4.4+i*2.3,x-3.92,-.067);
    const q=addAt(T,pt,.12*(rand()-.5),.83+.171*rand(),.04);
    a.beam(pt,q,.086,.088,post,5);
    if(i<3){
      const f=ground(u-2.1+i*2.3,x-3.92,0);
      a.beam(addAt(T,pt,0,.49,0),addAt(T,f,0,.73,0),.019,.024,oldred,5);
    }
  }
  const P=at(.112,3.201,2.587);
  sign(T,group,P,['37 林班 · 停用','FORESTRY FIELD OFFICE'],2.879,.624,0,['#463c2e','#f2dfb5','#9a8366']);
  return p;
}

function* dampVerge(T,group,a,rand,ground,widthAt,start,length,low,decal){
  const g=new T.BufferGeometry(),points=[],uv=[],indices=[],N=Math.ceil(length/(low?2.89:1.61)),W=8;
  for(const side of [-1,1]){
    const offset=points.length/3;
    for(let j=0;j<=N;j++){
      const u=j*length/N,s=start+u,w=widthAt(u);
      const depth=2.589+.491*Math.sin(s*.113+side)+.391*Math.sin(s*.042+side*.623);
      for(let k=0;k<=W;k++){
        const f=k/W, x=side*(w+.032+f*depth);
        const p=ground(u,x,.049+.058*Math.sin(Math.PI*f));
        points.push(p.x,p.y,p.z);uv.push(f*side,s);
        if(j&&k){const e=offset+j*(W+1)+k;indices.push(e-W-2,e-W-1,e,e-W-2,e,e-1);}
      }
      if(j&&j%33===0)yield;
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.ShaderMaterial({fog:true,side:T.DoubleSide,depthWrite:false,transparent:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stamp:flowClock},
    vertexShader:`
      varying vec2 field;varying vec3 p,base;attribute vec3 normal;
      #include <fog_pars_vertex>
      void main(){field=uv;base=normal;p=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`.replace('attribute vec3 normal;',''),
    fragmentShader:`${elevationArt}
      varying vec2 field;varying vec3 p,base;uniform float stamp;
      #include <fog_pars_fragment>
      void main(){
        vec2 t=field;float from=abs(t.x),u=t.y;
        float broad=fb(vec2(from*4.1,u*.072)),rim=fb(t*vec2(31.7,1.119));
        float pebbles=n(t*vec2(78.3,35.71)),scale=1.-smoothstep(.026,.184,length(fwidth(t)));
        float dregs=smoothstep(.3,.696,.59*rim+.55*broad);
        float pool=smoothstep(.491,.811,rim*.46+broad*.57)*(1.-smoothstep(.559,.919,from));
        vec3 normal=normalize(base);if(normal.y<0.)normal=-normal;
        vec3 eye=normalize(cameraPosition-p);
        vec3 sky=mix(vec3(.268,.348,.311),vec3(.689,.726,.523),fb(vec2(.22*t.x,.019*u)));
        float g=pow(max(dot(reflect(-eye,normal),vec3(.454,.364,-.815)),0.),72.);
        float fres=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
        vec3 wat=vec3(.183,.204,.149)*(.849+.241*rim)+pool*(sky*fres*.431+g*vec3(.551,.43,.228)*.651);
        vec3 litter=mix(vec3(.262,.227,.132),vec3(.596,.443,.233),pebbles)*(.572+.321*scale);
        vec3 c=mix(wat,litter,scale*dregs*.634);c*=.691+.324*normal.y;
        float fade=smoothstep(.015,.103,from)*(1.-smoothstep(.46+.14*rim,.98,from));
        fade*=.48+.48*max(broad,dregs);
        #ifdef USE_FOG
          vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
          float q=1.-exp(-pow(vFogDepth*fogDensity,1.64));
          c=mix(c,h,smoothstep(.01,1.,q));fade*=1.-q*.86;
        #endif
        gl_FragColor=vec4(c,fade);
      }`});
  const o=new T.Mesh(g,m);o.renderOrder=3;group.add(o);
  for(let j=0;j<(low?79:132);j++){
    if(j&&j%39===0)yield;
    const u=rand()*length,S=rand()>.49?1:-1,r=.119+.413*rand()**1.17;
    const x=S*(widthAt(u)+.557+r*.551+1.18*rand()),p=ground(u,x,.103);
    const k=rand()*TAU,radx=r*Math.cos(k),radz=r*Math.sin(k);
    a.beam(addAt(T,p,-radx*.79,-.014,-radz*.79),addAt(T,p,radx,.047,radz),r*.081,r*.059,shade(cedar,.7+.36*rand()),1);
    if(j%3===0){
      const c=[.537,.383,.177],d=shade(c,.71+.24*rand());
      a.tri(addAt(T,p,.059,0,.034),addAt(T,p,-.112,-.01,-.05),addAt(T,p,.015,.026,-.116),d,2);
    }
  }
}


function rootPlate(T,b,fit,widthAt,record,rand,contacts,low){
  const [u,x,ht,r,phase,char]=record,rootColor=char?[.28,.229,.183]:[.379,.264,.190];
  const side=x<0?-1:1,count=(ht>39?8:low?4:6);
  const clip=(d,q)=>side*Math.max(Math.abs(q),widthAt(d)+.623);
  for(let i=0;i<count;i++){
    const t=phase+TAU*i/count+(rand()-.5)*.363;
    const dy=Math.sin(t),dx=Math.cos(t);
    const span=r*(1.49+1.72*rand()),fat=r*(.221+.21*rand());
    const sway=rand()-.5,rows=[],path=low?4:6;
    for(let j=0;j<=path;j++){
      const f=j/path, distance=span*(.521+.84*f), drift=span*.72*sway*Math.sin(f*Math.PI);
      const U=u-distance*dy+drift*dx, X=x+distance*dx+drift*dy;
      const thickness=fat*(.148+.852*(1-f)**1.08),rise=r*(.461+.141*sway)*(1-f)**1.493;
      const texture=.067*fat*Math.cos(TAU*f*2.47+t);
      const lift=(1-f)*.049+rise+texture;
      const row=[];
      for(let k=0;k<5;k++){
        const z=(k-2)*.5,off=thickness*z;
        const dd=U+dx*off*.953,xx=clip(dd,X+dy*off);
        const fade=Math.cos(z*Math.PI*.5)**.87,below=(Math.abs(z)>.93?.102:.043)+(.018*r);
        const tipDistance=j===path?-.074:fade*lift-below;
        const p=fit(dd,xx,tipDistance);
        row.push(p);
        if(j===path&&k===2)contacts.push([p.x,p.y,p.z,side]);
      }
      rows.push(row);
      if(j){
        const p=rows[j-1],q=rows[j];
        for(let k=0;k<4;k++){
          const col=shade(rootColor,.799+.269*rand()+(k===2?.032:0));
          b.quad(p[k],q[k],q[k+1],p[k+1],col,1,.884+.174*rand());
        }
      }
    }
  }
}
function* rootPass(T,group,fit,widthAt,records,seed,material,low){
  if(!records.length)return;
  const b=builder(T),rand=random(hash(seed^88173155)),tests=[];
  for(let i=0;i<records.length;i++){
    if(i&&i%4===0)yield;
    rootPlate(T,b,fit,widthAt,records[i],rand,tests,low);
  }
  const mesh=mount(T,group,b,material);
  if(mesh){nearOnly(group,mesh);mesh.name='root-flares-on-rendered-slope';mesh.userData.soilContacts=tests;}
}

function timberCulvert(T,group,a,fit,zone,rand,start,length,index,shadow){
  if(index%17!==8||length<201)return;
  const u=Math.min(length-29,132+17*rand()),side=index%2===0?-1:1;
  const x=side*(zone.halfWidth+3.31),mouth=fit(u,x,-.025);
  const at=(X,Y,Z)=>addAt(T,mouth,X,Y,Z),aged=[.399,.419,.35],mossHead=[.39,.449,.28],ink=[.135,.161,.133];
  const h=.69+rand()*.16,half=.591;
  const face=(A,hH,t)=>at(A,hH,t);
  for(let i=0;i<12;i++){
    const a0=i/12*Math.PI,a1=(i+1)/12*Math.PI;
    const make=(t,s,depth)=>face(Math.cos(t)*half*s,Math.sin(t)*h*s-.091,depth);
    a.quad(make(a0,.96,.075),make(a1,.96,.075),make(a1,1.48,.091),make(a0,1.48,.091),
           shade(aged,.788+.28*rand()),0);
    a.quad(make(a0,.95,.074),make(a1,.95,.074),make(a1,.68,-.611),make(a0,.68,-.611),
           shade(aged,.689+.191*rand()),0);
    a.tri(at(0,-.111,-.623),make(a0,.691,-.61),make(a1,.691,-.61),ink,5);
  }
  for(let x2 of [-1,1]){
    for(let i=0;i<9;i++){
      const f=(i+.3)/9,dz=.521+f*1.21;
      const p=fit(u-dz,x+x2*(.87+f*.511),-.039);
      const w=.227+.211*rand();
      boulder(T,a,p,w,.188+(1-f)*.359,w*.649,shade(aged,.83+.211*rand()),rand,[.374,.428,.302,.417]);
    }
  }
  a.box(at(0,1.049,.031),1.35,.142,.361,shade(mossHead,.85),0);
  a.beam(at(-.55,-.167,1.828),at(.64,-.059,.759),.128,.1,cedar,1);
  shadow.push([u-.531,x,.982,1.99,.331,.191]);
}


function* youngCrown(T,rng,seed,type,low){
  const wood=builder(T),fans=fanBaker(T),mid=type===1?[.361,.302,.218]:[.354,.259,.191];
  const phase=rng()*TAU,base=wood.vec(0,-.046,0);
  const m=(x,y,z)=>addAt(T,base,x,y,z);
  const arc=t=>m(-.084*t*t,t+.03*Math.sin(t*4.3),.06*t*t);
  taperedLimb(T,wood,[arc(0),arc(.29),arc(.53),arc(.78),arc(.98)],.0255,mid,rng,true);
  for(let i=0;i<(low?9:14);i++){
    if(i===6)yield;
    const b=(i+.43)/(low?9:14),a=i*2.39+phase+.51*rng();
    const root=arc(.221+.713*b),L=(.429-.29*b)*(.719+.44*rng());
    const tip=addAt(T,root,L*Math.cos(a),.042+.24*L,L*Math.sin(a));
    const half=root.clone().lerp(tip,.457).add(wood.vec(0,L*.245,0));
    taperedLimb(T,wood,[root,half,tip],.0093*(1-.65*b),shade(mid,.821),rng,true);
    const y=(rng()-.5)*.9,L1=.403+.56*rng();
    fans.fan(root.clone().lerp(half,.59),tip,L*.799,-L*.131,y,type===0?3:i%3,.841+.22*rng(),.35+.19*b,3,1);
    for(let j=0;j<2;j++){
      const ang=a+(j===0?-1:1)*(.76+.3*rng());
      const q=addAt(T,half,L*L1*.771*Math.cos(ang),L*(.31+.26*rng()),L*L1*.771*Math.sin(ang));
      const z=type===0?3:Math.floor(rng()*3);
      fans.fan(half,q,L*(.757+.22*rng()),L*.144,(j===0?-1:1)*.69,z,.81+.23*rng(),.398+.18*b,3,1);
    }
  }
  return [wood.geometry(),fans.finish()];
}
function* subCanopy(T,group,m,crownMat,ground,widthAt,start,length,roots,seed,low){
  const cover=[[],[]],rng=random(hash(seed^5793264));
  const n=low?12:21;
  for(let k=0;k<n;k++){
    const raw=10+(k+rng()*.82)*(length-23)/n;
    const side=rng()<.54?-1:1,f=benchStrength(start+raw);
    const e=f>0?benchEvent(benchCell(start+raw),side):{s:0,deep:0,quiet:1,phase:0},bench=f*(e.quiet<.76?1:.16);
    // Move the regular middle-story budget into uneven family groups
    // in the sheltered bench,
    // with a wider opening between groups and a few on the actual slope.
    const gather=bench*(.21+.5*e.deep);
    const u=clamp(raw+gather*clamp(e.s-start-raw,-21.,21.),8,length-8);
    const gap=.53+.47*Math.sin((start+u)*.0366+side*.812)*Math.sin((start+u)*.0131-side*1.18);
    if(rng()>.67+.32*gap)continue;
    const pick=rng()**1.71,lowOff=2.06+(.91+gap)*6.1*pick;
    const rises=bench*(.65+.35*Math.cos(k*2.733+e.phase));
    const off=lowOff+(e.deep*9.4+pick*1.7)*rises,x=side*(widthAt(u)+off);
    if(roots.some(([d,z])=>Math.abs(u-d)<5.7&&Math.abs(x-z)<3.39))continue;
    if(side>0&&Math.abs(x-ravineCenter(start+u))<11.7)continue;
    const ht=(1.49+3.49*rng()**1.57)*(.84+.3*gap)*(1.+rises*(.51+.13*e.deep));
    const spread=ht*(.771+.36*rng())*(1.+.137*bench);
    const X=side*Math.max(Math.abs(x),widthAt(u)+.421+.691*spread+.16*ht);
    const p=ground(u,X,-.126-.036*bench),kind=rng()>.56?1:0;
    const yaw=rng()*TAU,tilt=(rng()-.5)*.13;
    if(side<0||opening(start+u)<.39)cover[kind].push([p,spread,ht,spread,yaw,tilt]);
  }
  if(start+length>52350&&start<59730)for(let cell=Math.floor(start/57)-2;cell<=Math.floor((start+length)/57);cell++){
    // A few of the same existing crowns form broad recesses behind rooted beds.
    // Move a smaller obscured neighbour into that pocket, not a third draw batch.
    if(cell%3!==1)continue;
    const {side,e,centre,f}=benchTongue(cell),t=centre-start+12.7;
    if(t<9||t>length-12||f<.47||e.quiet>.89)continue;
    const h=(6.3+1.4*e.deep)*f,off=widthAt(t)+6.18+3.14*e.deep,x=side*off;
    if(roots.some(([d,z])=>Math.abs(t-d)<4.9&&Math.abs(x-z)<3.05)||
       side>0&&Math.abs(x-ravineCenter(start+t))<11.2)continue;
    const p=ground(t,x,-.147),spread=h*(1.037+.08*e.deep);
    let best=36,which=-1,entry=-1;
    for(let k=0;k<2;k++)for(let i=0;i<cover[k].length;i++){
      const a=cover[k][i];
      if(a[2]>5.12)continue;
      const d=Math.abs(a[0].z-p.z)+1.5*Math.abs(a[0].x-p.x);
      if(d<best){best=d;which=k;entry=i;}
    }
    if(which<0)continue;
    const newShape=[p,spread,h,spread,e.phase+.55,-.033+.07*e.deep];
    if(which===1&&cover[0].length>0&&cover[1].length>1){cover[1].splice(entry,1);cover[0].push(newShape);}
    else cover[which][entry]=newShape;
  }
  for(let k=0;k<2;k++)if(cover[k].length){
    yield;
    const [b,trees]=yield* youngCrown(T,rng,seed,k,low);
    repeat(T,group,b,m,cover[k]);repeat(T,group,trees,crownMat,cover[k]);
  }
}


function* groundLight(T,group,Trees,road,start,length,low){
  const asphalt=group.children.find(o=>o.name==='route-asphalt');
  if(!asphalt)return;
  const src=asphalt.geometry,main=src.attributes.position,a=src.attributes.uv;
  const shade=[],sources=[];
  for(const trees of Trees){
    for(const [p,w,height] of trees){
      if(height<12)continue;
      const h=.625*height;
      const x=p.x-h*(.448/.304),z=p.z+h*(.821/.304);
      const rx=height*.205,rz=height*.551;
      const source=[x,z,rx,rz,1./(rx*rx),1./(rz*rz)];
      if(z-rz>12||z+rz<-length-12)continue;
      const midpoint=road(Math.min(Math.max(-z,0),length),0);
      if(Math.abs(midpoint.x-x)>rx+11.8)continue;
      sources.push(source);
    }
  }
  for(let i=0;i<main.count;i++){
    if(i&&i%381===0)yield;
    const x=main.getX(i),z=main.getZ(i),d=a.getY(i),w=a.getX(i);
    let occlusion=.0;
    for(const [px,pz,rx,rz,ix,iz] of sources){
      const dx=x-px,dz=z-pz;if(Math.abs(dx)>rx||Math.abs(dz)>rz)continue;
      const f=dx*dx*ix+dz*dz*iz;
      if(f<1)occlusion=Math.max(occlusion,Math.pow(1-f,1.729));
    }
    const border=smooth(0,30,d)*(1-smooth(length-30,length,d));
    shade.push(occlusion*border,w);
  }
  const g=new T.BufferGeometry();g.setIndex(src.index);
  g.setAttribute('position',main);g.setAttribute('routeXY',src.attributes.routeXY);
  g.setAttribute('open',new T.Float32BufferAttribute(shade,2));
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1.8,
    polygonOffsetUnits:-1,uniforms:{stamp:flowClock},
    vertexShader:`
      attribute vec2 open,routeXY;varying vec2 at,w;
      varying float d;
      void main(){
        at=routeXY;w=open;vec3 p=position;p.y+=.009;
        vec4 q=modelViewMatrix*vec4(p,1.);
        d=-q.z;gl_Position=projectionMatrix*q;
      }
    `,
    fragmentShader:`${elevationArt}
      uniform float stamp;varying vec2 at,w;varying float d;
      void main(){
        float aperture=fb(at*vec2(.288,.163)+vec2(.171*sin(stamp*.552),.061*cos(stamp*.41)));
        float sub=fb(at*vec2(2.09,.872)+1.281*aperture);
        float light=smoothstep(.52,.721,.654*aperture+.346*sub);
        light*=.302+.698*fb(at*vec2(.572,.085));
        float edge=smoothstep(.007,.07,w.y)*(1.-smoothstep(.93,.993,w.y));
        float alpha=(.149*light*(1.-.741*w.x)+.022*w.x)*(1.-smoothstep(55.,181.,d))*edge;
        vec3 c=mix(vec3(.221,.244,.217),vec3(.81,.713,.451),smoothstep(.18,.781,light));
        gl_FragColor=vec4(c,alpha);
      }
    `});
  const o=new T.Mesh(g,mat);o.name='under-crown-late-light';o.renderOrder=2;group.add(o);
}

