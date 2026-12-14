import {saltSluices} from './salt-sluices.js';
import {playa,playaColor,surfaces,patina,beds} from './deep-salt-basin.js';
import {saltCutworks,brineBasins} from './salt-cutworks.js';
import {saltWorks} from './deep-salt-works.js';
import {saltCues} from './waterside-light-cues.js';
import {deepenForecourts} from './waterside-forecourts.js';
import {deepClimateSky} from './waterside-deep-sky.js';
import {blendTint,batch,each,markers,wind,choose,smooth,segmented,sign,floodEnvironment,channelMist,saltPavement} from './waterside-kit.js';

export const spec={id:'salt',label:'白盐平原',subtitle:'浅镜滩与废弃盐田',length:108000,seed:558143,
  halfWidth:4.55,curvature:.31,elevation:.046,baseElevation:2.21,wetness:.32,waterLevel:0,terrainLight:1.02,fogDensity:.00117,sun:0xffefd4,daylight:2.77,
  palette:{sky:0x79a4bb,horizon:0xd6d6c8,fog:0xc3d1cb,ground:0xd9cfc8,shoulder:0xd6c7b8,asphalt:0x7c7774,lane:0xffe3ab},
  // Distances are the modeled features; approachKm leaves room to see them from the standard riding camera.
  landmarks:[
    {km:.177,approachKm:.113,title:'一号结晶池'}, {km:10.075,approachKm:9.995,title:'粉色浅镜滩'},
    {km:20.138,approachKm:20.053,title:'旧水泵站'}, {km:26.554,approachKm:26.525,title:'卤水转运棚'},
    {km:32.244,approachKm:32.164,title:'白脊盐桥'}, {km:44.178,approachKm:44.094,title:'方格蒸发场'},
    {km:57.187,approachKm:57.104,title:'干涸支线'}, {km:67.222,approachKm:67.149,title:'浮盐坡'},
    {km:79.207,approachKm:79.156,title:'弃置分拣场'}, {km:91.095,approachKm:91.008,title:'皱褶露台'},
    {km:103.231,approachKm:103.173,title:'盐雾边界'}
  ]
};
const stops=[177,10075,20138,32244,44178,57151,67222,79112,91095,103112];
export const keepAtlasLegacy=()=>false;
export function terrainHeight({s,x,edge:e,base,noise:n,zone}){
  const f=x<0?-1:1;
  const waterBank=.92+.94*Math.sin(s*.00069+f*1.57)+1.07*n(s+f*293,2836,284);
  const edgeV=1-smooth(250,1080,Math.abs(s-191.));
  const bank=1.38*edgeV*(f>0?-.69:1.);
  const shelf=waterBank+bank+.71*n(s+f*173+x*.43,683,17)+.56*n(s+x*.46,208,193);
  const broad=-.28+.84*n(s+f*272,3320,283); 
  const ridge=(.16+.42*smooth(-.14,.7,n(s+x*.104,2843,89)))*smooth(72,390,e);
  const wash=smooth(-.28,.7,n(s+x*.321,1247,47));
  const range=15.1*ridge*wash+41*ridge*smooth(142,621,e)*smooth(.21,.72,n(s+x*.741,1517,11));
  const crust=.131*n(s+x*1.8,21.1,675)+.15*n(s+x*.95,38.4,722);
  const shore=smooth(3.29,26+7*n(s+f*171,317,55),e);
  const prior=-(base-(shelf+broad+range+crust))*shore + .22*(1-smooth(3.1,6.3,e));
  return zone?playa(s,x,e,base,zone,prior):prior;
}
export function terrainColor({s,x,edge:e}){
  const silt=.52+.26*Math.sin(s*.029+x*.369)+.22*Math.cos(s*.082+x*.437);
  const minerals=.46+.28*Math.cos(s*.00483+x*.19)+.26*Math.sin(s*.017-x*.184);
  const dry=blendTint(0xdad5c8,0xeae4db,silt);
  const brine=blendTint(0xc8b5a6,0xdcbfb7,minerals);
  return playaColor(s,x,e,blendTint(dry,brine,smooth(.32,.82,minerals)*smooth(5.8,31,e)*.74));
}
// Local panel UVs preserve the mineral staining over floating origin shifts.
// Physical welded ribs supply silhouettes, not global color grading.
function saltSheet(T,c){
  const m=new T.MeshStandardMaterial({color:c,roughness:.86,metalness:.23});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 sheetAt,sheetDir;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsheetAt=position;sheetDir=normal;');
    sh.fragmentShader='varying vec3 sheetAt,sheetDir;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float yy=sheetAt.y;
      float u=abs(sheetDir.x)>.6?sheetAt.z:sheetAt.x;
      float grooves=.5+.5*sin(u*9.17+sin(u*2.73)*1.294);
      float wet=1.-smoothstep(-.58,.91,yy+.16*sin(u*2.13)+.22*cos(u*5.19));
      float trickle=smoothstep(.03,.78,grooves*.56+.56*abs(sin(u*12.4-yy*.823)));
      float mottled=sin(u*3.25+yy*.841)*sin(yy*4.22-u*1.93);
      float mote=fract(sin(dot(floor(vec2(u,yy)*49.1),vec2(11.578,68.66)))*43758.3);
      float flake=clamp(.078+.38*wet*trickle+.088*mottled+.08*mote,0.,.62)*(1.-.83*abs(sheetDir.y));
      vec3 faded=vec3(.493,.508,.473)*(.707+.239*mote);
      vec3 oxide=vec3(.212,.177,.128);
      vec3 c=diffuseColor.rgb*(.649+.243*trickle+.191*mote);
      c=mix(c,oxide,smoothstep(.43,.87,abs(mottled))*.32);
      diffuseColor.rgb=mix(c,faded,flake);
    `);
  };
  m.emissive.setHex(0x303433);
  return m;
}
function saltContact(ctx,u,x,w,l,alpha=.34,stretch=0){
  const {THREE:T,ground,low}=ctx;
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{power:{value:alpha}},vertexShader:`
      varying vec2 t; varying float nearby;
      void main(){
        t=uv;vec4 v=modelViewMatrix*vec4(position,1.);
        nearby=1.-smoothstep(66.,144.,length(v.xyz));gl_Position=projectionMatrix*v;
      }`,fragmentShader:`
      uniform float power;varying vec2 t;varying float nearby;
      void main(){
        vec2 d=(t-.5)*vec2(2.,2.);
        float o=(1.-smoothstep(.37,1.,abs(d.x)))*(1.-smoothstep(.61,1.,abs(d.y)));
        float edge=.95+.05*sin(t.x*83.+t.y*684.);
        gl_FragColor=vec4(.071,.079,.074,o*power*nearby*edge);
      }`});
  segmented(ctx,(p,z)=>{
    return ground(u+z-l*.5,x+(p-.5)*w+stretch*(.27+.73*Math.sin(p*Math.PI)),.045);
  },l,Math.ceil(l/(low?4.7:2.36)),low?3:5,material);
}
export function* buildSection(ctx){
  const {road,ground,anchor,length,start,low,THREE:T}=ctx,b=batch(ctx),
    {box,add,poly,rod,line}=b,level=-anchor.y,W=spec.halfWidth;
  const skin=surfaces(ctx),crystals=[0xedeedd,0xd9d7d1,0xe7ded9,0xd4c3c4,0xf0e6db,0xe4dddb];
  yield* beds(ctx,skin,b);
  yield* saltWorks(ctx,b,skin);
  yield* saltCutworks(ctx,b,skin);
  yield* saltSluices(ctx,b,skin);
  skin.finish();
  yield;
  each(start,length,49,20,(u,k,s)=>{
    const f=k%2===0?-1:1,x=f*(W+.86);
    box(ground(u,x,.397),.112,.817,.153,0xb0ada0);
    box(ground(u-.083,x,.687),.107,.12,.034,0xd77f5f);
  });
  yield;
  for(const [idx,s]of stops.entries()){
    if(s<start||s>=start+length)continue;
    const u=s-start,f=idx%2?1:-1;
    const y=ground(u-17,f*(W+1.48),.722);
    box(y,.134,1.47,.149,0xa39d91);y.y+=.58;y.z+=.105;
    box(y,1.432,.686,.139,0x685f58);y.z+=.08;
    sign(ctx,y,'SALT WORKS','PAN No. '+(idx+1),1.39,.649,'#e2d6b4','#685a5b');
  }
  yield;
  // An unpowered salt train with cast wheelsets and shuttered driving cab.
  for(const [at,k]of [[57187,0],[79207,1],[103231,2]]){
    if(at<start||at>=start+length)continue;
    const u=at-start,f=k%2?-1:1,x=17.5+1.9*wind(k,89),bed=1.44+1.1*wind(k,46);
    const p=(x0,y,z)=>atPoint(z,x0,y);
    function atPoint(z,x0,y){const point=road(u+z,f*(x+x0));point.y=level+bed+y;return point}
    function panel(x0,y,z,w,h,l,c){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,l),saltSheet(T,c));
      mesh.position.copy(atPoint(z,x0,y));mesh.name='mineral-stained locomotive panel';ctx.group.add(mesh);
    }
    saltContact(ctx,u+1.9,f*x,7.8,53.9,.37,2.2);
    // A raised cambered ballast prism ties the rail head to the actual playa
    // ground instead of leaving a flat trestle sheet over wet or uneven clay.
    const ballast=new T.MeshPhongMaterial({color:0xa99b88,side:T.DoubleSide,
      flatShading:true,specular:0x383b35,shininess:7});
    ballast.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 ballastAt;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nballastAt=position;');
      sh.fragmentShader='varying vec3 ballastAt;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 gr=floor(ballastAt.xz*18.);
        float chips=fract(sin(dot(gr,vec2(41.61,81.3)))*43758.51);
        float coarse=.58+.42*sin(ballastAt.x*4.49+ballastAt.z*.77)*cos(ballastAt.z*2.53-ballastAt.x*.29);
        float wash=.836+.153*sin(ballastAt.xz.y*.93+ballastAt.x*3.72);
        diffuseColor.rgb*=wash*(.71+.16*coarse+.24*chips);
      `);
    };
    segmented(ctx,(a,q)=>{
      const r=(a-.5)*6.89,z=-42+q,Y=.55*Math.sin(q/94.8*Math.PI);
      const yTop=bed-.237+.063*Y;
      const P=atPoint(z,r,yTop-bed);
      const B=ground(u+z,f*(x+r),.048);
      const edge=smooth(1.19,3.46,Math.abs(r));
      P.y=P.y*(1.-edge)+B.y*edge;
      return P;
    },94.3,Math.ceil(94.3/(low?4.9:2.88)),low?5:9,ballast);
    const gl=choose(wind(k,63),[0xb2a08c,0x9f9281,0xb59e83]);
    for(let j=0;j<(low?31:87);j++){
      const dz=-42+94.8*wind(j,17+k),sg=wind(j,63)>.49?1:-1,r=sg*(1.26+wind(j,187)*1.67);
      const y=ground(u+dz,f*(x+r)),v=atPoint(dz,r,-.217);
      v.y=v.y*(1.-smooth(1.19,3.46,Math.abs(r)))+y.y*smooth(1.19,3.46,Math.abs(r));
      const z=.05+.155*wind(j,51);
      poly(v,z*2.25,z*.77,z*1.62,gl,[.31,wind(j,89)*6.28,.13]);
      if(j%5===1&&Math.abs(r)>1.57){
        const a=.061+.103*wind(j,83);
        add('crystal',v.clone().add(new T.Vector3(.052*wind(j,92),a*.45,.043)),a*.73,1.45*a,a*.69,
          choose(wind(j,99),[0xd2c7ba,0xd9d5ca,0xebe4d7,0xccbdad]),[.32,wind(j,147)*6.28,.62*wind(j,68)],2);
      }
    }
    for(let i=-31;i<=39;i++){
      const z=i*1.35;
      line(p(0,-.413,z-.675),p(0,-.413,z+.685),1.42,0xc0a79c);
      box(p(0,-.008,z),2.561,.17,.194,0x928371);
      for(const x0 of [-.779,.779]){
        line(p(x0,.132,z-.675),p(x0,.132,z+.691),.088,0x8c7a67);
        if(!low)box(p(x0,.108,z),.187,.091,.139,0xa29d91);
      }
    }
    for(let j=0;j<4;j++){
      const s=(j-1)*12.3,engine=j===0,w=2.26,h=engine?2.26:1.48, carLen=engine?9.76:10.13;
      const shades=engine?[0x758486,0x6f8081,0x778597]:[0x828985,0x89948d,0x87908d];
      const c=shades[(j+k)%3];
      box(p(0,.912,s),w+.21,.31,carLen+.34,0x5d6157);
      panel(0,1.38+h*.42,s+(engine?1.81:0),w,h,engine?6.22:carLen,c);
      box(p(0,2.09+h*.37,s+(engine?1.81:0)),w+.098,.168,engine?6.37:carLen+.087,0xb3a28f);
      if(engine){
        panel(0,2.68,s-2.88,w,3.02,3.41,c);
        box(p(0,4.23,s-2.88),w+.239,.169,3.64,0xb0a69a);
        for(const side of [-1,1]){
          box(p(side*(w*.528),1.458,s+1.50),.128,.107,5.521,0xb9b6a0);
          box(p(side*(w*.511),3.498,s-2.58),.092,.595,1.77,0x809b9c);
          box(p(side*(w*.55),3.45,s-2.61),.053,.674,.077,0x64655b);
          box(p(side*(w*.54),2.016,s-3.88),.216,.819,.128,0x998c7b);
          box(p(side*(w*.67),1.31,s-3.89),.343,.109,.559,0xa08d76);
          box(p(side*.543,3.445,s-4.618),.764,.581,.097,0x869f9e);
          box(p(side*.753,1.69,s-4.941),.251,.201,.118,0xc1ad79);
        }
        rod(p(0,2.951,s+.4),.299,.831,.299,0x737770);
        box(p(0,3.399,s+.4),.391,.084,.408,0x899182);
        for(const sg of [-1,1]){
          const frame=sg*(w*.514);
          // Ribbed radiator inset, recessed hatch frame, step and handrails
          // split the large oxide faces into visible mechanically plausible parts.
          box(p(frame,1.91,s+3.28),.130,.816,2.27,0x706b60);
          box(p(frame+sg*.077,1.91,s+3.28),.057,.668,2.103,0x4c5653);
          for(let l=0;l<(low?7:13);l++){
            const dz=s+2.326+l*(low?.284:.154);
            box(p(frame+sg*.104,1.91,dz),.039,.647,.043,0x929583);
          }
          for(let h=0;h<3;h++)box(p(frame+sg*.107,1.69+h*.22,s+3.28),.047,.041,2.111,0x7f8070);
          box(p(frame,1.98,s+.31),.106,.866,1.86,0x8f7762);
          for(const dz of [-.94,1.57])box(p(frame+sg*.063,1.99,s+dz),.079,.891,.072,0x776959);
          for(let l=0;l<6;l++){
            const zz=s-3.74+l*1.7;
            box(p(frame+sg*.112,1.173,zz),.197,.117,.132,0xac987d);
            line(p(frame+sg*.239,1.206,zz),p(frame+sg*.219,1.881,zz),.073,0xa09482,'rod');
            if(l<5)line(p(frame+sg*.219,1.881,zz),p(frame+sg*.219,1.881,zz+1.7),.054,0x9f9684,'rod');
          }
          for(let h=0;h<4;h++){
            box(p(frame+sg*.212,.822+h*.146,s-4.294),.379,.079,.516,0x968c79);
          }
          const door=s-2.53;
          box(p(frame+sg*.086,2.605,door),.103,2.68,1.71,0x7e7162);
          box(p(frame+sg*.142,3.437,door),.041,.608,1.30,0x879a91);
          for(const e of [-1,1])box(p(frame+sg*.167,3.443,door+e*.643),.044,.622,.062,0xa49f8d);
          box(p(frame+sg*.169,2.781,door+.623),.059,.083,.104,0xb5a587);
          box(p(sg*.591,1.532,s-5.061),.267,.178,.1,0xb1a380);
          rod(p(sg*.639,1.411,s-5.167),.171,.413,.171,0x74756c,[Math.PI*.5,0,0]);
        }
      }else{
        // Interior salt pile visible between rim braces.
        poly(p(0,2.131,s),w*.82,1.044,carLen*.740,0xe1d5c5,[0,.014*k,0]);
        poly(p(.083,2.221,s-2.03),w*.59,.744,carLen*.39,0xe5d9ce);
        for(const f2 of [-1,1])for(let z=-carLen*.47;z<carLen*.49;z+=1.084){
          const a=p(f2*(w*.52),1.166,s+z),b=p(f2*(w*.52),2.707,s+z+.41);
          line(a,b,.112,0xa79a8b);
          box(p(f2*(w*.524),2.14,s+z+.386),.109,.153,.151,0xbbb0a0);
        }
      }
      for(const side of [-1,1])for(const z of [-3.12,-2.13,2.71,3.59]){
        const pt=p(side*.832,.513,s+z);
        rod(pt,.833,.176,.833,0x676b63,[0,0,Math.PI*.5]);
        rod(p(side*.962,.513,s+z),.363,.101,.363,0xa2917e,[0,0,Math.PI*.5]);
        box(p(side*.881,.622,s+z),.249,.276,.41,0x746b5d);
        for(let l=0;l<(low?2:4);l++)box(p(side*.856,.791+l*.066,s+z),.219,.041,.418-.039*l,0x8e8270);
      }
      if(j<3)line(p(0,.602,s+5.114),p(0,.602,s+7.069),.118,0x746c63,'rod');
    }
    const t=ground(u-18,f*(W+1.55),1.06);
    box(t,.145,2.02,.134,0x93816f);t.y+=.53;t.z+=.101;
    box(t,1.62,.618,.119,0x77675c);t.z+=.067;
    sign(ctx,t,'SALT SIDING','TRACK OUT OF SERVICE',1.54,.574,'#e0d1b4','#79655a');
  }
  // Small isolated brine transfer rigs interrupt ordinary stretches, never
  // resembling the red, dense industrial mine complexes. Their material
  // grades from cool sheet metal to white salt at the waterline.
  markers(start,length,1733,473,329,491,(u,k,s)=>{
    if(wind(k,247)<.365||stops.some(x=>Math.abs(x-s)<155))return;
    const f=wind(k,13)>.48?1:-1,dx=W+4.7+7.43*wind(k,57);
    const zOff=2.1*(wind(k,231)-.5),base=ground(u,f*dx,.08),kind=Math.abs(k)%3;
    if(base.y<level-.27&&kind===2)return;
    const x0=base.x,y0=Math.max(base.y,level+.41),z0=base.z+zOff;
    const p=(x,h,z)=>new T.Vector3(x0+f*x,y0+h,z0-z);
    function face(x,y,z,w,h,l,colour){
      const m=new T.Mesh(new T.BoxGeometry(w,h,l),saltSheet(T,colour));
      m.position.copy(p(x,y,z));m.name='salt-limed corrugated brine siding';ctx.group.add(m);
    }
    const WW=4.87+1.01*wind(k,949),LL=6.68+2.23*wind(k,11),H=2.88+.83*wind(k,17);
    saltContact(ctx,u,f*dx,WW*1.88,LL*1.61,.397,2.04);
    box(p(0,.12,0),WW+.53,.29,LL+.66,0x9d9f8f);
    for(const xx of [-1,1])for(const zz of [-1,1]){
      const x=f*(dx+xx*WW*.414),s2=u+zz*LL*.405-zOff;
      const foot=ground(s2,x,-.069),join=p(xx*WW*.414,.20,zz*LL*.405);
      line(foot,join,.719,0x979986);
      box(join,.896,.269,.897,0xaba895);
    }
    if(kind!==1){
      const color=kind===2?0x87958e:0x798e97;
      face(0,.19+H*.5,0,WW,H,LL,color);
      for(const w of [-1,1]){
        const elev=.23+H;
        box(p(w*WW*.251,elev+.18,0),WW*.55,.19,LL+.62,0x979e9d,[0,0,-w*f*.118]);
        for(let z=-LL*.488;z<LL*.493;z+=low?.421:.262){
          box(p(w*(WW*.504),.215+H*.5,z),.068,H*.98,.139,
            choose(wind(z+19,k),[0x8e9b98,0x94a29e,0x9aaba6]));
          box(p(w*(WW*.53),.217,z),.083,.204,.091,0xaeb3a3);
          box(p(w*WW*.251,elev+.285,z),WW*.56,.043,.051,0xb8beb6,[0,0,-w*f*.118]);
        }
        for(const zz of [-1,1]){
          box(p(w*WW*.472,H*.56,zz*LL*.497),.21,H+.091,.241,0xb8bbaa);
          box(p(w*.929,H*.27,zz*LL*.504),.77,.17,.121,0xa5b6a4);
        }
      }
      box(p(-WW*.512,H*.52,1.48),.234,H*.89,1.25,0x687b7c);
      box(p(-WW*.647,H*.607,1.48),.189,.062,1.268,0xa8ada0);
      box(p(-WW*.66,H*.577,1.94),.149,.077,.117,0xa8ac9a);
      box(p(-WW*.557,H*.651,-1.51),.207,H*.367,1.79,0xc0c7bc);
      box(p(-WW*.594,H*.651,-1.51),.089,H*.32,1.619,0x637d80);
      box(p(-WW*.649,H*.651,-1.51),.071,.063,1.643,0xb2b9ad);
      box(p(-WW*.649,H*.651,-1.51),.071,H*.349,.069,0x99a99d);
      const hatch=p(WW*.19,H*.89,-LL*.514);
      box(hatch,1.123,.287,.102,0xa7b6af);
      for(let t=0;t<6;t++)box(hatch.clone().add(new T.Vector3((t-2.5)*.169,.007,.072)),.063,.244,.034,0x6e8889);
    }else{
      for(const z of [-1.33,1.33]){
        rod(p(0,1.32,z),1.87,2.68,1.87,0x849598);
        add('tip',p(0,2.88,z),1.84,.492,1.84,0xa9b6ad);
        rod(p(0,1.34,z),1.907,.074,1.907,0xa2b0a6);
        rod(p(0,2.29,z),1.907,.084,1.907,0xaab0a3);
        for(const xx of [-.82,.82])line(p(xx,-.139,z+xx*.397),p(xx,2.82,z+xx*.397),.069,0x7d9289,'rod');
      }
      line(p(0,2.77,-1.31),p(0,2.78,1.33),.199,0xa6aca2,'rod');
    }
    const path=[[WW*.54,1.28,-.57],[WW*.77,1.31,-.55],[WW*.88,1.92,-.52],[WW*.422+7.17,1.91,-2.84],[WW*.43+9.86,.119,-3.82]];
    for(let j=1;j<path.length;j++){
      const [a,b]=[path[j-1],path[j]],A=p(...a),B=p(...b),dir=B.clone().sub(A).normalize();
      line(A,B,j===path.length-1?.2:.281,0x899993,'rod');
      line(B.clone().addScaledVector(dir,-.076),B.clone().addScaledVector(dir,.076),.36,0xacb1a1,'rod');
      const point=A.clone().lerp(B,.42),z=-point.z-u;
      const foot=ground(u+z,point.x-road(u+z).x,.014);
      if(point.y-foot.y>.24)line(foot,point,.156,0x8d9f93,'rod');
    }
    if(!low){
      box(p(-1.31,.66,-LL*.542),.58,.554,.175,0xabb3a3);
      box(p(-1.31,.754,-LL*.557),.216,.168,.052,0x96917b);
      for(let j=0;j<4;j++){
        const p0=p(-WW*.64,0,LL*.55+j*.421),r=.19+wind(k,j)*.38;
        p0.y=Math.max(p0.y-.06,level+.12);poly(p0,r*1.82,r*.73,r*1.1,choose(wind(k,j+67),crystals),[.3,wind(k,j+2)*6.28,.31]);
      }
    }
  });
  // Broken polygonal crust on the exposed banks, without painting polygons
  // across the road or flooded mirrors. Fine fractures use stable cell coords
  // (not million-metre floats) and blend out before aliasing.
  for(const f of [-1,1]){
    const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1, uniforms:{
        startMod:{value:(start%2048+2048)%2048},span:{value:length},lift:{value:anchor.y},salt:{value:f+.37}
      },vertexShader:`
        varying vec3 p;varying vec2 q;varying float altitude;
        uniform float lift;
        void main(){
          p=(modelMatrix*vec4(position,1.)).xyz;altitude=position.y+lift;q=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 p;varying vec2 q;varying float altitude;
        uniform float startMod,span,salt;
        float ix(vec2 p){vec3 t=fract(p.xyx*vec3(.1031,.103,.0973));t+=dot(t,t.yzx+19.91);return fract((t.x+t.y)*t.z);}
        float val(vec2 p){
          vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
          return mix(mix(ix(a),ix(a+vec2(1.,0.)),b.x),mix(ix(a+vec2(0.,1.)),ix(a+1.),b.x),b.y);
        }
        vec3 frost(vec2 p){
          vec2 id=floor(p),f=fract(p);
          float a=9.,b=9.,h=0.;
          for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
            vec2 k=vec2(float(x),float(y));
            vec2 o=vec2(ix(id+k+113.),ix(id+k+59.))*.73+.137;
            float r=length(k+o-f);
            if(r<a){b=a;a=r;h=ix(id+k+6.8);}else b=min(b,r);
          }
          return vec3(a,b,h);
        }
        void main(){
          if(altitude<.015)discard;
          vec2 c=vec2(q.x*17.21,startMod+q.y*span);
          float d=distance(p,cameraPosition),tide=smoothstep(.071,.96,altitude);
          float hush=(1.-smoothstep(29.,98.,d))*smoothstep(.0,.089,q.x)*(1.-smoothstep(.62,1.,q.x));
          if(hush<.007)discard;
          float bed=val(c*vec2(.291,.591)+salt),grit=val(c*vec2(36.4,42.3));
          vec3 a=frost(c*vec2(1.1,1.24)+salt*.51+bed*.3);
          float gap=a.y-a.x,alias=fwidth(gap)*.91;
          float angular=1.-smoothstep(.24,1.23,length(fwidth(c)));
          float fissure=(1.-smoothstep(.005,.024+alias*.66,gap))*smoothstep(.36,.79,bed+(a.z-.5)*.29)*angular;
          float edge=exp(-abs(gap-.045)*18.)*(1.-smoothstep(.16,.51,a.x));
          vec3 dry=mix(vec3(.733,.686,.626),vec3(.947,.895,.827),.31+.40*a.z+.27*grit);
          vec3 wet=mix(vec3(.56,.456,.436),vec3(.751,.657,.592),.38+.34*a.z+.25*grit);
          vec3 col=mix(wet,dry,tide)*(.891+.136*edge-.33*fissure);
          gl_FragColor=vec4(col,hush*(.23+.26*tide+.18*fissure));
        }`});
    segmented(ctx,(a,u)=>{
      const s=start+u,x=f*(W+.67+a*(20.02+3.01*Math.sin(s*.021+f)+2.80*Math.cos(s*.0289))+
        .93*Math.sin(s*.157+f*2.1)*a*(1.-a));
      return ground(u,x,.073);
    },length,Math.ceil(length/(low?6.8:4.44)),low?6:9,material);
  }
  yield;
  deepenForecourts(ctx,b,'salt');
  yield;
  const first=ctx.group.children.length;
  b.finish();
  for(const child of ctx.group.children.slice(first)){
    if(!child.material?.isMeshPhongMaterial)continue;
    const m=child.material.clone();delete m.userData.keepAcrossChunks;
    patina(m);ctx.atlasShade?.(m,.73);child.material=m;
    child.name='saltern / timber, fittings and rigging '+child.name;
  }
}
export function lightPaths(ctx){saltCues(ctx);}
export function createEnvironment(env){
  const sky=deepClimateSky(env,'salt');
  const chalk=saltPavement(env);
  const mist=channelMist(env,{amount:.53,hue:0xe4cec2,depth:82});
  const water=floodEnvironment(env,{road:false,rain:false,brackish:"exit",saltInlet:true,tint:0x438e9e,roughness:.13,mineral:.41,skyReflect:0x8fbac5});
  brineBasins(water.geographicNodes[0].material);
  return {overrideSky:true,roadMaterial:chalk.material,geographicNodes:water.geographicNodes,update(frame){
    sky.update(frame);chalk.update(frame);mist.update(frame);water.update(frame);
  },dispose(){sky.dispose();water.dispose();mist.dispose();chalk.dispose()}};
}
