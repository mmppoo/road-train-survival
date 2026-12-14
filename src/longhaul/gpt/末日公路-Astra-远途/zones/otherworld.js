import {skyPilgrims} from './otherworld-orrery.js';
// The orchard realm. Land, masonry and mist all use the same metre/world-space
// references; only the moving water/mist changes with time or floating origin.
import {alignment,orchards,palisadeLand} from './otherworld-orchards.js';
export const roadShape=alignment;
import {deepRealm,realmLand} from './deep-otherworld.js';
import {palaceTable} from './deep-otherworld-aerie.js';
import {shadowGLSL} from '../scene-shadow.js';
export const keepAtlasLegacy=()=>false;
import {smooth,mix,clamp,random,hash} from '../world-route.js';
import {builder,addAt,boulder,softShadows,shade} from './upland.js';
import {terrainContact,rockFoot} from './terrain-contact.js';

const TAU=Math.PI*2, {sin,cos,abs,min,max,exp,floor,hypot}=Math;
const sites=[
  {at:124,view:55,side:1,kind:'gate',title:'白榆门 · 悬岛初现'},
  {at:8492,view:8384,side:-1,kind:'hamlet',title:'风梨果园 · 蓝瓦村'},
  {at:16864,view:16714,side:1,kind:'abbey',title:'悬钟修院'},
  {at:27638,view:27489,side:-1,kind:'aqueduct',title:'翡翠引水桥'},
  {at:35937,view:35812,side:1,kind:'grove',title:'七株月桂古树'},
  {at:46152,view:46037,side:-1,kind:'hamlet',title:'红穗山集'},
  {at:54186,view:54040,side:1,kind:'skybridge',title:'两座浮城 · 云渡'},
  {at:63355,view:63235,side:-1,kind:'abbey',title:'夕照台 · 金顶修院'},
  {at:71410,view:71291,side:1,kind:'aqueduct',title:'银阶水渠'},
  {at:80706,view:80539,side:-1,kind:'grove',title:'榛色云林'},
  {at:89234,view:89106,side:1,kind:'hamlet',title:'栎崖集市'},
  {at:97855,view:97691,side:-1,kind:'skybridge',title:'浮岛藏书阁'},
  {at:107278,view:107088,side:1,kind:'palace',title:'朝辉王庭 · 最后一座悬宫'}
];
export const spec={
  id:'otherworld',label:'异世界 · 云境王道',subtitle:'穿过梯田、云上石桥和日照下的悬浮古城',length:108000,seed:0xc4a168b3,
  halfWidth:3.78,curvature:.95,elevation:.85,baseElevation:184,wetness:.08,daylight:2.26,terrainLight:.98,
  roadStyle:[.97,.74,.19,.035],keyLight:[.452,.492,-.744],sun:0xffe0a6,fogDensity:.00055,
  palette:{sky:0x538fc7,horizon:0xffd9a9,fog:0xa8bac4,ground:0x869e50,shoulder:0xaa9868,asphalt:0x766751,lane:0xe7d6a3},
  landmarks:sites.map(({at,view,title})=>({at,km:at*.001,approachKm:view*.001,title}))
};
const blendHex=(a,b,t)=>{
  t=clamp(t,0,1);const c=k=>Math.round(mix((a>>k)&255,(b>>k)&255,t));
  return (c(16)<<16)|(c(8)<<8)|c(0);
};
// Multiple gentle longitudinal terrace risers, rather than a face parallel to
// the camera. First basin is composed by hand; subsequent ridges change strike.
function basin(s){return .67*sin(s*.000222+.89)+.33*cos(s*.000405-.87);}
function terrace(s,x,e){
  const q=e+4.7*sin(s*.009+x*.014)+2.04*sin(s*.021-x*.071);
  return q;
}
export function terrainHeight({s,x,edge:e,noise}){
  const side=x<0?-1:1,field=basin(s);
  const p=terrace(s,x,e),opening=1-smooth(445,1150,s);
  const folds=smooth(2.9,8.2,p)*.79+smooth(16.0,22.7,p)*2.73+smooth(34,44.0,p)*3.48+smooth(65,85,p)*5.1;
  const basinSide=-side*(.40+.59*field),fall=mix(basinSide,side===1?-.58:.45,opening);
  const shoulder=smooth(.72,10.5,e)*(.9*noise(s+.41*x,57,1523)+.43*noise(s-.82*x,21,1749));
  const terraceSide=mix(1.10+fall*.68,side<0?1.2:.52,opening);
  const slope=(fall*e*.235)*exp(-e*.0074);
  const outer=smooth(68,230,e)*(37*noise(s-.44*x,197,5481)+38*noise(s+1.04*x,443,1623));
  const hills=smooth(95,650,e)*(43+53*noise(s+x*.37,1091,29431)+83*max(0,noise(s+.83*x,1043,7351)));
  let h=shoulder+slope+terraceSide*folds+outer+hills;
  const openingCreeks=(2+1.6*sin(s*.012-1.1))*exp(-((e-31+3.5*sin(s*.011))**2)/50);
  h-=side>0?opening*openingCreeks:0;
  return h+realmLand(s,x,e,noise)+palisadeLand(s,x,e,noise);
}
export function terrainColor({s,x,edge:e,defaultColor}){
  if(e<2.4)return blendHex(defaultColor,0xa39161,1-smooth(.10,2.34,e));
  const k=.49*sin(s*.027+.217*x)+.31*sin(s*.067-.379*x)+.20*sin(s*.136+.561*x);
  const back=smooth(77,517,e);
  const scrub=blendHex(0x566d46,0x8c985b,smooth(-.65,.75,k));
  const gold=smooth(.2,.85,sin(s*.013-x*.093))*smooth(5,18,e)*(1-smooth(27,62,e));
  const green=blendHex(scrub,0xb2a377,gold*.54);
  const riser=exp(-((terrace(s,x,e)-20.4)**2)/13.0)*.24+exp(-((terrace(s,x,e)-40.3)**2)/20)*.29;
  const late=smooth(101300,106620,s);
  const finalLawn=blendHex(green,blendHex(0x819658,0xa4a367,smooth(-.41,.70,k)),.53*late);
  return blendHex(blendHex(finalLawn,0x8b846a,riser),0x647f69,back*.76);
}

const tint=(hex)=>[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];
const tints=(...hex)=>hex.map(tint);
const cream=tints(0xbab491,0xb0aa8e,0xbfb596,0xc5bda0,0x9c9d84,0xada68b,0xcbc1a1);
const slate=tints(0x48666a,0x597b77,0x546a73,0x6e8377,0x40575f);
const rose=tints(0x8e5446,0x955d4c,0x9f634d,0x80584e,0xac7256);
const gold=tints(0x9a7d4f,0xac9362,0x886e51,0xb99359);
const rock=tints(0x6c7461,0x878575,0x94947e,0x717d6e,0x777566,0x8a806b);
const ivy=tints(0x5b7f49,0x527546,0x698f4c,0x728e47,0x3f6240,0x84944b);
const leaf=tints(0x3d704c,0x4a7c4a,0x69964e,0x7b9a50,0x56824e,0x89a259,0x3d6251);
const amberLeaf=tints(0x967952,0xa68b52,0xc8a161,0xb8a15f,0x80764d,0xa68b69,0xb29259);
const groveLeaf=tints(0x728851,0x8a9656,0xa3a363,0x819568,0x667e63,0xb4a361);
const blossom=tints(0xe7d09d,0xcbaaac,0xa18ac3,0xc9afd6,0xeddfb3,0xd3cb93);
const grain=tints(0x849d53,0x718e48,0x9fae60,0xaeb665,0x678d4e);
const bark=tints(0x685b43,0x554e3f,0x746450,0x827456);
const colorMap={plaster:tint(0xd1c7a7),timber:tint(0x614d3a),roofTrim:tint(0x514d44),frame:tint(0x7a684b),dark:tint(0x303b38),glow:tint(0xeab368),cap:tint(0xd0c4a6),brass:tint(0xb08e55)};
const pick=(r,a)=>a[Math.min(a.length-1,floor(r()*a.length))];
const A=(T,p,x,y,z)=>addAt(T,p,x,y,z);

const mats=new WeakMap();
const timers=new WeakMap();
function materials(T,ctx){
  const key=ctx?.atlasUniforms??T;
  if(mats.has(key))return mats.get(key);
  if(!timers.has(T))timers.set(T,{value:0.});
  const stamp=timers.get(T),U=ctx?.atlasUniforms,files=ctx?.atlasStock?.files;
  const relief=U?.reliefDepth&&U?.reliefMatrix&&U?.reliefState;
  const atlas=files?{terrace:{value:files['wall-d']},strataP:{value:files['cliff-d']},grainP:{value:files['pine-bark']},chisel:{value:files['cliff-n']}}:{};
  const ns=`
    float h(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1137,.0913));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  `;
  const model=new T.ShaderMaterial({side:T.DoubleSide,fog:true,toneMapped:false,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...atlas,...(relief?{reliefDepth:U.reliefDepth,reliefMatrix:U.reliefMatrix,reliefState:U.reliefState}:{})},vertexShader:`
      attribute vec3 pigment; attribute float kind;
      varying vec3 vLocal,vWorld,dye; varying float type;
      #include <fog_pars_vertex>
      void main(){
        vLocal=position; vWorld=(modelMatrix*vec4(position,1.)).xyz;dye=pigment;type=kind;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      ${ns}
      ${relief?shadowGLSL:''}
      ${files?'uniform sampler2D terrace,strataP,grainP,chisel;':''}
      varying vec3 vLocal,vWorld,dye;varying float type;
      #include <fog_pars_fragment>
      void main(){
        vec3 p=vLocal;
        vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        if(type<5.5)n.y=abs(n.y);
        vec3 sun=normalize(vec3(.452,.492,-.744));
        float l=smoothstep(-.49,.79,dot(n,sun));
        float detail=1.-smoothstep(.066,.56,length(fwidth(p)));
        vec2 uv=vec2(p.x+.593*p.z,p.y+.068*p.z);
        float grit=ns(uv*(type>1.8&&type<3.2?vec2(7.,4.):vec2(1.9,3.6)));
        vec3 c=dye*mix(vec3(.70,.78,.87),vec3(1.105,1.063,.936),l);
        if(type<.5){
          float strata=smoothstep(.074,.28,abs(sin(uv.y*4.2+ns(uv*.713)*2.6)));
          c*=.795+.235*grit+.098*strata+detail*.096*ns(uv*36.);
        }else if(type<1.5){
          c*=.775+.233*ns(uv*vec2(18.,1.58))+.11*grit;
        }else if(type<2.5){
          c*=.913+.128*grit+.11*detail*ns(uv*48.);
        }else if(type<3.5){
          c=dye*mix(vec3(.716,.82,.86),vec3(1.107,1.082,.916),l)*(.895+.156*grit);
        }else if(type<4.5){
          c=dye*(.88+.144*l+.060*grit);
        }else{
          c=dye*mix(.86,1.039,l);
        }
        ${files?`
        vec2 st=abs(n.x)>abs(n.z)?p.zy:p.xy;
        if(abs(n.y)>.74)st=p.xz;
        if(type<.5||type>5.5){
          vec3 sc=type>5.5?texture2D(strataP,st*.126).rgb:texture2D(terrace,st*vec2(.275,.32)).rgb;
          vec3 chiselled=texture2D(chisel,st*.442).xyz*2.-1.;
          float lum=dot(sc,vec3(.271,.64,.089));
          c*=clamp(.57+.89*lum+.14*detail*(chiselled.x-chiselled.y),.57,1.22);
          if(type>5.5)c*=.83+.27*ns(vec2(.14*st.x,.71*p.y+.08*st.x));
        }else if(type<1.5){
          c*=.69+.68*texture2D(grainP,st*vec2(.69,.23)).g;
        }
        `:''}
        ${relief?'c*=mix(vec3(.64,.685,.756),vec3(1.),rideSun(vWorld,n,sun));':''}
        #ifdef USE_FOG
          vec3 fc=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
          float f=1.-exp(-pow(vFogDepth*fogDensity,1.37));
          c=mix(c,fc,max(smoothstep(.018,1.,f),.55*smoothstep(48.,740.,vFogDepth)));
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  });
  model.name='Cloud Realm | carved stone, foliage, fired tile and plaster';
  const veil=new T.ShaderMaterial({
    uniforms:{stamp},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    vertexShader:`
      attribute vec4 ribbon;varying vec4 ink;varying vec3 p;
      void main(){ink=ribbon;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`
      ${ns} uniform float stamp;varying vec4 ink;varying vec3 p;
      void main(){
        vec2 uv=ink.xy;
        float t=stamp;
        float stm=ns(vec2(uv.x*7.+uv.y*2.2,uv.y*14.7-t*1.93));
        float feather=pow(max(0.,sin(uv.x*3.14159265)),1.1);
        float a;vec3 tint;
        if(ink.z<.5){
          float comb=pow(ns(vec2(uv.x*16.3+.46*stm,uv.y*.77-.112*t)),1.85);
          a=ink.w*feather*(.25+.51*stm+.61*comb)*(1.-smoothstep(.73,1.,uv.y));
          tint=mix(vec3(.65,.80,.85),vec3(.98,.955,.882),clamp(.35+comb*.83,0.,1.));
        }else{
          float wisps=ns(vec2(uv.x*5.5+t*.029,uv.y*2.8+uv.x*1.2))*.71+ns(uv*14.+t*.032)*.29;
          float edge=max(0.,1.-dot((uv-.5)*vec2(1.98,1.97),(uv-.5)*vec2(1.98,1.97)));
          a=ink.w*pow(edge,1.9)*smoothstep(.18,.75,wisps);
          tint=mix(vec3(.74,.82,.87),vec3(.97,.94,.836),wisps);
        }
        a*=1.-smoothstep(780.,1700.,distance(cameraPosition,p));
        if(a<.006)discard;
        gl_FragColor=vec4(tint,a);
      }`
  });
  veil.name='Cloud Realm | moving water and floating vapor';
  for(const m of [model,veil])m.userData.keepAcrossChunks=true;
  const m={model,veil,stamp};mats.set(key,m);return m;
}
export function createEnvironment({THREE}){
  const {stamp}=materials(THREE);
  return {update({time}){stamp.value=time;},dispose(){}};
}
function ribbons(T){
  const positions=[],attr=[],ids=[];
  function patch(lines,mode,alpha){
    const from=positions.length/3,cols=lines[0].length,rows=lines.length;
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
      const p=lines[j][k];positions.push(p.x,p.y,p.z);attr.push(k/(cols-1),j/(rows-1),mode,alpha);
      if(j&&k){const at=from+j*cols+k;ids.push(at-cols-1,at-cols,at,at,at-1,at-cols-1);}
    }
  }
  function mount(g,m){
    if(!ids.length)return;
    const o=new T.BufferGeometry();
    o.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    o.setAttribute('ribbon',new T.Float32BufferAttribute(attr,4));o.setIndex(ids);
    const mesh=new T.Mesh(o,m);mesh.renderOrder=3;
    mesh.name='realm-waterfall-and-cloud';g.add(mesh);
  }
  return {patch,mount};
}
function frame(T,p,yaw=0){
  const c=cos(yaw),s=sin(yaw);
  return (x=0,y=0,z=0)=>A(T,p,c*x-s*z,y,s*x+c*z);
}
function cuboid(B,F,x,y,z,w,h,d,c,k=0){
  const a=F(x-w/2,y-h/2,z-d/2),b=F(x+w/2,y-h/2,z-d/2),
    c0=F(x+w/2,y-h/2,z+d/2),d0=F(x-w/2,y-h/2,z+d/2),
    e=F(x-w/2,y+h/2,z-d/2),f=F(x+w/2,y+h/2,z-d/2),
    g=F(x+w/2,y+h/2,z+d/2),h0=F(x-w/2,y+h/2,z+d/2);
  B.quad(a,b,f,e,c,k);B.quad(b,c0,g,f,c,k,.9);B.quad(c0,d0,h0,g,c,k,.96);
  B.quad(d0,a,e,h0,c,k,.92);B.quad(e,f,g,h0,shade(c,1.04),k);
}
function blob(T,B,p,r,h,d,C,rng,lean=0,rough=.18,levels=4){
  const N=9,rings=[],yaw=rng()*TAU,shift=rng()*TAU,rt=[.41,1,.88,.55,.18];
  const set=Array.from({length:N},()=>1+(rng()-.5)*rough*1.7);
  for(let j=0;j<=levels;j++){
    const f=j/levels,a=rt[Math.round(f*4)];
    rings.push(set.map((s,i)=>{
      const k=yaw+i*TAU/N+.35*j;
      return A(T,p,cos(k)*r*a*s+(cos(shift)*lean*f*f),(f-.32)*h+sin(k*3+yaw)*.115*h,sin(k)*d*a*s+sin(shift)*lean*f*f);
    }));
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<N;i++){
    const l=(i+1)%N,c=shade(pick(rng,C),mix(.76,1.04,j/levels));
    B.quad(rings[j-1][i],rings[j-1][l],rings[j][l],rings[j][i],c,3);
  }
  const last=rings.at(-1);
  for(let j=1;j<N-1;j++)B.tri(last[0],last[j],last[j+1],pick(rng,C),3);
}
function tree(T,B,p,rng,ht,form='oak',low=false){
  const tall=form==='cypress',ancient=form==='ancient',C=form==='amber'?amberLeaf:ancient?groveLeaf:leaf;
  const skew=(rng()-.5)*ht*.20, crown=tall?ht*.145:ht*(ancient?.62:.40), thick=ht*(ancient?.071:.039);
  const spray=(q,az,W,rng0)=>{
    const H=new T.Vector3(cos(az),0,sin(az));
    const j0=q.clone().addScaledVector(H,-W*.34),j1=q.clone().addScaledVector(H,W*.49);
    j1.y+=W*.25;
    const u=ht*.0115;
    B.beam(j0,j1,u,u*.75,shade(pick(rng0,bark),.83),1);
    const N=low?4:8;
    for(let k=0;k<N;k++){
      const t=(k+.5)/N;
      const s0=j0.clone().lerp(j1,t);
      for(const sign of [-1,1]){
        const theta=az+sign*(.66+.29*rng0()),v0=W*(.18+.26*rng0())*sin(Math.PI*(.1+.81*t));
        const b0=A(T,s0,cos(theta)*v0*.38,v0*.22,sin(theta)*v0*.38),
         tip=A(T,s0,cos(theta)*v0,v0*(.21+.40*rng0()),sin(theta)*v0);
        const w1=sign*v0*(.29+.19*rng0()),X=sin(theta)*w1,Z=-cos(theta)*w1;
        const m=A(T,b0,X,v0*.058,Z),n=A(T,b0,-X,-v0*.063,-Z);
        B.tri(s0,m,tip,shade(pick(rng0,C),.94),3);
        B.tri(s0,tip,n,shade(pick(rng0,C),1.12),3);
      }
    }
  };
  const f=(x,y,z)=>A(T,p,x,y,z);
  const trunk=pick(rng,bark),a=f(-skew*.14,-ht*.027,0),b=f(skew*.4,ht*.36,-ht*.051),c=f(skew,ht*.73,.02*ht);
  B.beam(a,b,thick*1.9,thick*1.71,trunk,1);
  B.beam(b,c,thick*1.44,thick*1.34,shade(trunk,.93),1);
  if(tall){
    for(let i=0;i<(low?3:4);i++){
      const t=i*.107;
      blob(T,B,f(skew*(.61+t),ht*(.59+t),.01*ht),crown*(1-i*.14),ht*(.51-i*.075),crown*.90,C,rng,skew*.20,.27,low?2:3);
    }
    return;
  }
  const branches=ancient?(low?5:9):(low?3:5);
  for(let j=0;j<branches;j++){
    const turn=j*2.399+rng()*.28,spread=crown*(.49+.34*rng())*(j===0?.3:1);
    const q=f(skew+cos(turn)*spread,ht*(.66+.18*rng())+(j===0?ht*.10:0),sin(turn)*spread*.91);
    B.beam(b,q,thick*(.45+.21*rng()),thick*.50,trunk,1);
    const w=crown*(.63+.47*rng());
    blob(T,B,q,w*.89,w*(.88+.16*rng()),w*(.75+.19*rng()),C,rng,w*.19,.27,low?2:3);
    if(!low&&(ancient||j<2)){
      const end=A(T,q,cos(turn)*w*.62,w*.18,sin(turn)*w*.52);
      blob(T,B,end,w*.42,w*.49,w*.39,C,rng,w*.13,.23,2);
    }
    // Physical forked leaf sprays around the crown, not oversized sheets
    // or foliage card billboards. Their hollow fringes silhouette against
    // the distant cloud islands and cast layered leaf shadows.
    const rr=random(hash(Math.round((p.x+69)*6997+p.z*890113+j*2000903)));
    for(let k=0;k<(low?3:9);k++){
      const a0=turn+k*2.396+rr()*.92,d0=w*(.53+rr()*.32);
      const S=A(T,q,cos(a0)*d0,w*(.05+.54*rr()),sin(a0)*d0);
      spray(S,a0,w*(.632+.36*rr()),rr);
    }
  }
  if(ancient)for(let i=0;i<5;i++){
    const q=i*TAU/5+.4;
    B.beam(f(0,.56,0),f(cos(q)*thick*4.7,-.16,sin(q)*thick*4.7),thick*.76,thick*.68,shade(trunk,.93),1);
  }
}
function blooms(T,B,p,rng,hero=false,flowers=false){
  const blades=flowers?(hero?6:4):4,k=.45+rng()*.88;
  for(let j=0;j<blades;j++){
    const f=rng()*TAU,lean=.21+rng()*.48,ht=(.13+.38*rng())*k,
      base=A(T,p,(rng()-.5)*.26,-.035,(rng()-.5)*.24),
      mid=A(T,base,cos(f)*lean*ht*.49,ht*.63,sin(f)*lean*ht*.49),
      top=A(T,base,cos(f)*lean*ht,ht,sin(f)*lean*ht),
      dx=sin(f)*(.047+rng()*.041)*k,dz=-cos(f)*(.046+rng()*.044)*k,c=pick(rng,grain);
    B.quad(A(T,base,-dx,0,-dz),A(T,base,dx,0,dz),top,mid,c,3);
    if(flowers&&j%2===0){
      const r=(.057+.043*rng())*k,g=pick(rng,blossom);
      for(let n=0;n<5;n++){
        const a=f+n*TAU/5;
        B.tri(top,A(T,top,cos(a-.38)*r,r*.30,sin(a-.38)*r),
         A(T,top,cos(a+.38)*r,r*.57,sin(a+.38)*r),g,4);
      }
    }
  }
}

function gable(T,B,F,w,d,h,r,palette,rng,detail){
  const e=w*.536,b=d*.575, y=h-.05;
  for(const side of [-1,1]){
    const cuts=[0,.18,.43,.66,.86,1];
    const ry=f=>y+r*(1-f)**1.27-.13*f;
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],q=cuts[i+1],L=detail?Math.ceil(d/.60):3;
      for(let j=0;j<L;j++){
        const z0=mix(-b,b,j/L),z1=mix(-b,b,(j+1)/L),c=pick(rng,palette);
        const squint=detail?.018*((j+i)%3):0;
        B.quad(F(side*a*e,ry(a)+squint,z0),F(side*q*e,ry(q)+squint,z0),
          F(side*q*e,ry(q)+squint,z1),F(side*a*e,ry(a)+squint,z1),c,2,.95);
        if(detail){
          B.quad(F(side*q*e,ry(q)-.036,z0),F(side*q*e,ry(q)+squint,z0),
            F(side*q*e,ry(q)+squint,z1),F(side*q*e,ry(q)-.036,z1),shade(c,.78),2);
        }
      }
      B.beam(F(side*a*e,ry(a)-.037,-b),F(side*q*e,ry(q)-.037,-b),.115,.096,colorMap.roofTrim,1);
      B.beam(F(side*a*e,ry(a)-.037,b),F(side*q*e,ry(q)-.037,b),.115,.096,colorMap.roofTrim,1);
    }
    B.beam(F(side*e,ry(1)-.05,-b),F(side*e,ry(1)-.05,b),.14,.122,colorMap.roofTrim,1);
  }
  B.beam(F(0,y+r,-b-.09),F(0,y+r,b+.09),.19,.15,shade(pick(rng,palette),1.13),2);
}
function window(B,F,x,y,z,w,h,turn=1,lit=true){
  const at=(a,b,c=0)=>F(a,y+b,z+c*turn);
  B.quad(at(x-w*.5,-h*.51),at(x+w*.5,-h*.51),at(x+w*.5,h*.5),at(x-w*.5,h*.5),colorMap.dark,5);
  if(lit)B.quad(at(x-w*.41,-h*.41,.012),at(x+w*.41,-h*.41,.012),at(x+w*.41,h*.402,.012),at(x-w*.41,h*.402,.012),colorMap.glow,5,.89);
  for(const side of [-1,1]){
    const k=x+side*w*.48;
    B.beam(at(k,-h*.49,.02),at(k,h*.48,.02),w*.09,w*.08,colorMap.frame,1);
    B.quad(at(k,h*.47,.065),at(k+side*w*.32,h*.43,.10),at(k+side*w*.32,-h*.47,.10),at(k,-h*.50,.065),shade(slate[1],1.06),1);
  }
  B.beam(at(x-w*.49,0,.027),at(x+w*.49,0,.027),h*.073,h*.075,colorMap.frame,1);
  B.beam(at(x,-h*.49,.026),at(x,h*.49,.026),w*.071,w*.071,colorMap.frame,1);
  B.beam(at(x-w*.58,-h*.52,.074),at(x+w*.58,-h*.52,.074),h*.091,w*.19,colorMap.cap,2);
}
function cottage(T,B,p,rng,{w=4.35,d=6.1,h=3.1,yaw=.0,theme=0,detail=true,foundation=.78}={}){
  const F=frame(T,p,yaw),R=theme===1?rose:theme===2?gold:slate, foundationR=cream,
    e=.43+rng()*.31,rr=w*(.51+.18*rng());
  cuboid(B,F,0,-foundation*.48,0,w*1.065,foundation*1.16,d*1.035,pick(rng,foundationR));
  cuboid(B,F,0,h*.47,0,w,h*.97,d,shade(colorMap.plaster,.93+.14*rng()),2);
  for(const z of [-d/2,d/2]){
    B.tri(F(-w/2,h*.946,z),F(w/2,h*.946,z),F(0,h+rr*.96,z),colorMap.plaster,2);
    B.beam(F(-w/2,0,z),F(-w/2,h,z),.144,.106,colorMap.timber,1);
    B.beam(F(w/2,0,z),F(w/2,h,z),.144,.106,colorMap.timber,1);
    B.beam(F(-w/2,h*.617,z),F(w/2,h*.617,z),.13,.09,colorMap.timber,1);
    B.beam(F(-w/2,h*.946,z),F(w/2,h*.946,z),.14,.11,colorMap.timber,1);
    B.beam(F(0,h*.64,z),F(0,h+rr*.91,z),.151,.09,colorMap.timber,1);
    for(const j of [-1,1]){
      const turn=Math.sign(z), off=z+.017*turn;
      B.beam(F(j*w*.485,h*.91,z),F(j*w*.165,h*.634,z),.108,.08,colorMap.timber,1);
      B.beam(F(j*w*.481,h*.966,z),F(0,h+rr*.94,z),.098,.105,colorMap.timber,1);
      if(detail||z>0)window(B,F,j*w*.291,h*.76,off,w*.139,h*.254,turn,rng()>.22);
    }
    if(z>0){
      const x=w*.112,door=w*.217, zd=z+.036;
      B.quad(F(x-door/2,.04,zd),F(x+door/2,.04,zd),F(x+door/2,h*.563,zd),F(x-door/2,h*.563,zd),shade(colorMap.timber,.84),1);
      for(let j=-2;j<=2;j++)B.beam(F(x+door*j*.190,.051,zd+.018),F(x+door*j*.190,h*.55,zd+.018),.052,.03,shade(colorMap.timber,1.04+.037*j),1);
      cuboid(B,F,x,-.11,zd+e*.34,door*1.49,.19,e*.74,cream[0],0);
      window(B,F,-w*.224,h*.34,zd,w*.102,h*.23,1,true);
      cuboid(B,F,-w*.224,h*.19,zd+.096,w*.245,.20,.19,shade(colorMap.timber,1.06),1);
      for(let j=0;j<3;j++)blooms(T,B,F(-w*.31+w*.071*j,h*.28,zd+.115),rng,true,true);
    }
  }
  gable(T,B,F,w,d,h,rr,R,rng,detail);
  const chimX=w*.24,chimY=h+rr*.64,chimZ=-d*.26;
  cuboid(B,F,chimX,chimY,chimZ,.52,.94,.49,pick(rng,cream),0);
  cuboid(B,F,chimX,chimY+.434,chimZ,.66,.148,.65,pick(rng,cream),0);
  if(detail){
    for(const side of [-1,1]){
      const K=(x,y,z=0)=>F(side*(w*.501+z),y,x);
      for(let j=0;j<3;j++){
        const x=(j-1)*d*.27;
        B.beam(K(x,.05),K(x,h*.933),.14,.11,colorMap.timber,1);
      }
      B.beam(K(-d*.50,h*.58),K(d*.50,h*.58),.129,.087,colorMap.timber,1);
      if(rng()>.24)window(B,K,d*.119,h*.32,.015,.58,.83,1,rng()>.24);
    }
  }
}
function masonry(B,F,x,y,z,w,h,d,rng,rows=5,blocks=3){
  for(let j=0;j<rows;j++){
    const a=h/rows,dN=blocks+(j%2);
    for(let k=0;k<dN;k++){
      const b=w/dN,shift=(rng()-.5)*.086*b;
      cuboid(B,F,x-w*.5+(k+.5)*b+shift,y+(j+.5)*a,z,b*(.93+.052*rng()),a*(.93+.04*rng()),
        d*(.944+.104*rng()),pick(rng,cream),0);
    }
  }
}
function aperture(T,B,F,cx,cy,cz,span,rise,thick,depth,rng,detail){
  const N=detail?19:12;
  const ring=(q,k,z)=>F(cx+span*cos(q)*(1+k*thick/span),cy+(rise+k*thick*.79)*sin(q),cz+z);
  for(let j=0;j<N;j++){
    const a=j*Math.PI/N+.011,b=(j+1)*Math.PI/N-.011,c=pick(rng,cream),d=depth*.5*(.93+.12*rng());
    const f=[ring(a,0,-d),ring(a,1,-d),ring(b,1,-d),ring(b,0,-d)],
      g=[ring(a,0,d),ring(a,1,d),ring(b,1,d),ring(b,0,d)];
    B.quad(...f,c,0);B.quad(...g,c,0);
    B.quad(f[0],f[3],g[3],g[0],shade(c,.81),0);
    B.quad(f[1],f[2],g[2],g[1],shade(c,1.033),0);
    B.quad(f[0],f[1],g[1],g[0],shade(c,.91),0);
    B.quad(f[3],f[2],g[2],g[3],shade(c,.91),0);
  }
}
function gate(T,B,road,safe,u,rng,shadows,low){
  const p=road(u),dy=road(u+2).x-road(u-2).x,yaw=-Math.atan2(dy,4),F=frame(T,p,yaw);
  const span=7.45,rise=5.75,spring=5.25;
  aperture(T,B,F,0,spring,0,span,rise,.93,2.37,rng,!low);
  for(const side of [-1,1]){
    const x=side*8.23,y=safe(u,x).y-p.y-.56,h=spring-y+.20;
    masonry(B,F,x,y,0,2.70,h,3.27,rng,low?5:8,2);
    masonry(B,F,x,y-1.16,0,3.67,1.55,4.10,rng,2,2);
    cuboid(B,F,x,spring-.17,0,3.12,.36,3.65,cream[3]);
    for(let i=0;i<(side<0?4:6);i++){
      const xx=x-.9+.68*(i%3),hh=.37+rng()*1.10,z=-.70+.95*floor(i/3);
      cuboid(B,F,xx,spring+hh*.25,z,.58,hh,.77,pick(rng,cream));
      blob(T,B,F(xx,spring+hh*.62,z+.43),.44+.36*rng(),.22+.58*rng(),.53,ivy,rng,.11,.16,2);
    }
    for(let j=0;j<5;j++){
      const k=j*.59,xx=x+side*(1.57+.29*rng());
      if(j<2)B.beam(F(xx,y+k,-1.8),F(xx-side*.19,y+k+1.2,-1.16),.09,.09,bark[0],1);
      blob(T,B,F(xx,y+.76+k,-1.70+.43*rng()),.47+.39*rng(),.51+.28*rng(),.38,ivy,rng,.07,.24,2);
    }
    shadows.push([u,x,3.44,3.17,.26]);
  }
  // Damaged crown: pieces are irregular and leave the original arch legible.
  for(let i=0;i<12;i++){
    const q=(i+.7)*Math.PI/13,ht=.14+rng()*.44, x=(span+1.03)*cos(q),y=spring+(rise+.86)*sin(q);
    cuboid(B,F,x,y+.12+ht*.29,.02,.39+.54*rng(),ht,.46+.31*rng(),pick(rng,cream));
    if(i%2===1)blob(T,B,F(x,y+.27,-.06),.54,.33,.47,ivy,rng,.08,.22,2);
  }
}
function tower(T,B,p,ht,r,rng,theme=0,detail=true){
  const N=8,C=theme===1?rose:theme===2?gold:slate,yaw=rng()*.7,F=frame(T,p,yaw),
      xx=(i,y,k=1)=>F(cos(TAU*i/N)*r*k,y,sin(TAU*i/N)*r*k);
  const rows=detail?14:7;
  for(let j=0;j<rows;j++){
    const a=j*ht/rows,b=(j+1)*ht/rows,ra=mix(1.16,.97,j/rows),rb=mix(1.16,.97,(j+1)/rows);
    for(let i=0;i<N;i++){
      const w=i+.024,v=i+1-.024,c=pick(rng,cream);
      B.quad(xx(w,a,ra),xx(v,a,ra),xx(v,b-.033,rb),xx(w,b-.033,rb),c);
      if(j===floor(rows*.59)&&i%2===0){
        const q=(i+.5)*TAU/N, s=sin(q),c0=cos(q),ww=r*.167,P=F(c0*r*.983,b*.884,s*r*.983);
        const win=frame(T,P,yaw+q-Math.PI*.5);
        window(B,win,0,0,.007,ww*1.27,ht*.151,1,detail);
      }
    }
  }
  for(const [iy,k,t] of [[.08,1.18,.093],[.78,1.03,.050],[.99,1.11,.067]]){
    for(let i=0;i<N;i++){
      B.quad(xx(i,ht*(iy-t*.5),k),xx(i+1,ht*(iy-t*.5),k),xx(i+1,ht*(iy+t*.5),k),xx(i,ht*(iy+t*.5),k),cream[(i+2)%cream.length]);
    }
  }
  const layers=[1.14,.83,.59,.31,.062];
  for(let j=0;j<4;j++)for(let i=0;i<N;i++){
    const a=j/4,b=(j+1)/4,g=f=>ht*(1+.487*f),w=layers[j],v=layers[j+1];
    B.quad(xx(i,g(a),w),xx(i+1,g(a),w),xx(i+1,g(b),v),xx(i,g(b),v),pick(rng,C),2);
  }
  B.beam(F(0,ht*1.46,0),F(0,ht*1.622,0),r*.082,r*.082,colorMap.brass,5);
}
function spanBridge(T,B,p,q,deckY,rng,low,grounded=false){
  const flat=q.clone().sub(p).setY(0),dist=flat.length();
  const yaw=Math.atan2(flat.z,flat.x),F=frame(T,p.clone().setY(deckY),yaw);
  const count=Math.max(1,Math.round(dist/(grounded?9.7:15.4))),L=dist/count,d=grounded?1.71:2.9;
  for(let j=0;j<count;j++){
    const mid=(j+.5)*L,span=L*.445,rise=min(L*.39,grounded?5.1:6.9);
    aperture(T,B,F,mid,-rise-.75,0,span,rise,.71,d,rng,!low);
    const depth=grounded?6.2:7.5;
    masonry(B,F,L*j,-rise-depth,0,.18*L,depth+.19,d*1.16,rng,low?4:7,2);
    if(j===count-1)masonry(B,F,L*(j+1),-rise-depth,0,.17*L,depth+.19,d*1.16,rng,low?4:7,2);
    cuboid(B,F,mid,-.53,0,L*.998,.41,d*1.4,pick(rng,cream));
    B.quad(F(mid-L*.50,-.31,-d*.66),F(mid+L*.50,-.31,-d*.66),F(mid+L*.50,-.31,d*.66),F(mid-L*.50,-.31,d*.66),slate[1],2);
    for(const si of [-1,1]){
      const z=si*d*.61;
      cuboid(B,F,mid,-.13,z,L*.992,.58,.23,pick(rng,cream));
      cuboid(B,F,mid,.22,z,L*.992,.11,.36,cream[3]);
      for(let j=0;j<3;j++)cuboid(B,F,mid+L*(j-1)*.32,.36,z,.38,.32,.35,pick(rng,cream));
    }
  }
}
function stoneLine(T,B,snap,start,from,to,side,lateral,rng,low,broken=false){
  for(let s=from;s<to-1.1;){
    const len=(low?3.3:2.3)+2.09*rng(),u=s-start;
    const x=side*(lateral+.62*sin(s*.029)+.39*sin(s*.099+.4));
    if(!broken||rng()>.09){
      const p=snap(u,x,-.095),q=snap(u+len,x+.11*side,-.095);
      const ht=.49+.31*rng(),C=pick(rng,cream);
      const e=A(T,p,0,ht*.40,0),f=A(T,q,0,ht*.40,0);
      B.beam(e,f,.62+.17*rng(),ht*.91,C,0);
      const N=low?2:4;
      for(let k=0;k<N;k++){
        const t=(k+.49)/N,mid=p.clone().lerp(q,t);
        B.box(A(T,mid,(rng()-.5)*.11,ht*.89,0),.56+.19*rng(),.14+.13*rng(),len/N*(.86+.08*rng()),pick(rng,cream));
        if(k%3===1&&rng()>.40)blob(T,B,A(T,mid,side*.23,ht*.81,.1),.34,.15,.34,ivy,rng,.05,.16,2);
      }
    }
    s+=len+.035;
  }
}
function pearlPool(T,B,snap,at,x,w,d,rng){
  const p=snap(at,x,.15),F=frame(T,p,.24),N=14;
  const e=(a,r,y)=>F(cos(a)*w*r,y,sin(a)*d*r);
  const palette=tints(0x517b71,0x689184,0x78a394,0xa3b7a0,0x7ca494);
  for(let i=0;i<N;i++){
    const a=i*TAU/N,b=(i+1)*TAU/N,c=pick(rng,palette);
    B.tri(p,e(a,.95,0),e(b,.95,0),c,5);
    B.quad(e(a,.95,.02),e(b,.95,.02),e(b,1.09,.10),e(a,1.09,.1),pick(rng,rock),0);
    if(i%3===0)blooms(T,B,e(a,1.06,.06),rng,true,true);
  }
  for(let j=0;j<4;j++){
    const a=(rng()-.5)*d*1.47,q=(rng()-.5)*w*1.06,k=(.24+.71*rng())*w;
    B.quad(F(q-k,.014,a-.061),F(q+k,.014,a-.041),F(q+k*.86,.014,a+.037),F(q-k*.73,.014,a+.045),pick(rng,palette.slice(2)),5);
  }
}

function houseOn(T,B,snap,u,x,rng,opts,shadows){
  const yaw=opts.yaw??(rng()-.5)*.7,p=snap(u,x,.27);
  const foot=Math.min(snap(u-2,x).y,snap(u+2,x).y,snap(u,x-2).y,snap(u,x+2).y,p.y);
  cottage(T,B,p,rng,{...opts,yaw,foundation:max(.74,p.y-foot+.43)});
  shadows.push([u,x,(opts.w??4.35)*.68,(opts.d??6.1)*.62,.25]);
}
function village(T,B,snap,u,side,rng,shadows,low,theme=0){
  const N=low?5:8;
  for(let j=0;j<N;j++){
    const row=j%3,uu=u+(j-3.9)*9.65+(rng()-.5)*4.2,
      x=side*(18.7+row*10.0+((j-2.9)*1.32)+rng()*3.5),
      w=3.9+rng()*1.55,d=5.2+rng()*2.48;
    houseOn(T,B,snap,uu,x,rng,{w,d,h:2.67+rng()*1.2,yaw:side*(.05+.79*rng()),theme:(theme+(rng()>.81?1:0))%3,detail:!low},shadows);
  }
  const p=snap(u+14,side*45.6,-.37);
  tower(T,B,p,11.4,2.78,rng,theme,!low);
  const lay=u+25;
  for(let j=0;j<3;j++){
    const x=side*(15.2+j*10.2);
    const q=snap(lay+j*5.9,x,.07),F=frame(T,q,side*.24);
    for(let k=0;k<6;k++){
      const t=-7.3+2.94*k;
      B.beam(F(t,-.58,0),F(t,1.13,0),.17,.17,bark[0],1);
      if(k>0)B.beam(F(t-2.94,.74,0),F(t,.65,0),.099,.13,bark[1],1);
      if(k%2===0)blooms(T,B,F(t,.01,.22),rng,!low,true);
    }
  }
  for(let j=0;j<(low?6:9);j++){
    const x=side*(27+(j%3)*9+rng()*1.7),s=u+36+floor(j/3)*11+rng()*2.7;
    tree(T,B,snap(s,x,-.09),rng,3.7+rng()*1.45,'oak',low);
  }
}
function abbey(T,B,snap,u,side,rng,low,theme,shadows){
  const p=snap(u+13,side*23.5,-.54),F=frame(T,p,side*.19);
  tower(T,B,F(-5,0,1.5),14.5,2.89,rng,theme,!low);
  tower(T,B,F(6.2,.4,-8.1),17.9,2.94,rng,theme,!low);
  cottage(T,B,F(0,.07,-3.6),rng,{w:10.9,d:12.6,h:6.26,yaw:side*.13,theme,detail:!low,foundation:1.50});
  masonry(B,F,0,-1.75,6.86,13.0,2.06,3.14,rng,4,8);
  for(let j=0;j<3;j++){
    const x=-4.7+j*4.7;
    aperture(T,B,F,x,1.65,6.6,1.92,2.47,.48,1.0,rng,!low);
    masonry(B,F,x-1.95,-.25,6.6,.79,2.07,1.15,rng,5,2);
    if(j===2)masonry(B,F,x+1.95,-.25,6.6,.79,2.07,1.15,rng,5,2);
  }
  for(let j=0;j<7;j++){
    const x=-5+j*1.68;
    cuboid(B,F,x,-.6,10.2,.98,.69,1.0,pick(rng,cream));
    if(j%2===0)blooms(T,B,F(x,-.24,10.4),rng,true,true);
  }
  shadows.push([u+13,side*23.5,11.8,10.4,.22]);
}
function blossomGrove(T,B,snap,u,side,rng,low,shadows){
  for(let i=0;i<7;i++){
    const angle=.66+i*TAU/7,x=side*(34+22*cos(angle)),s=u+19+34*sin(angle),p=snap(s,x,-.24);
    const h=10.4+rng()*8.5;
    tree(T,B,p,rng,h,'ancient',low);
    shadows.push([s,x,h*.53,h*.49,.17]);
  }
  const p=snap(u+24,side*34,.17),F=frame(T,p,.9);
  for(let i=0;i<14;i++){
    const a=i*TAU/14,b=a+.35;
    const old=F(4.67*cos(a),-.16,4.28*sin(a)),next=F(4.67*cos(b),-.16,4.28*sin(b));
    if(i!==2&&i!==3)B.beam(old,next,.62,.57,pick(rng,cream),0);
    if(i%3===0)blooms(T,B,A(T,old,0,.43,.12),rng,true,true);
  }
  pearlPool(T,B,snap,u+24,side*34,4.32,4.05,rng);
}
// On the approach to the sky bridge, valley growers borrow this side of
// the road for herbs and fruit. The layered retaining courses and rows are
// independent of the island geometry and continue after either bend.
function gardenTerrace(T,B,snap,u,side,rng,low,amber=false){
  for(let row=0;row<(low?2:3);row++){
    const C=amber?amberLeaf:ivy,across=11.5+row*6.2,reach=29+row*5.4;
    const wallX=j=>side*(across+.68*sin(j*.15+row*.89)+j*.019);
    for(let j=0;j<reach;j+=(low?3.1:2.5)){
      const next=j+(low?3.1:2.5),A0=snap(u+j,wallX(j),-.11),Q=snap(u+next,wallX(next),-.11);
      for(let k=0;k<2;k++){
        const y=.18+k*.295;
        B.beam(A(T,A0,0,y,0),A(T,Q,0,y+.02,0),.63+k*.13,.33,pick(rng,cream),0);
      }
      if(!low){
        const mid=A0.clone().lerp(Q,.63);
        B.box(A(T,mid,0,.50,0),.81,.21,.87,pick(rng,cream));
      }
      if(rng()>.34){
        const at=u+j+.42,x=wallX(j)+side*(1.13+.62*rng()),p=snap(at,x,-.036);
        blob(T,B,p,.57+.54*rng(),.44+.37*rng(),.55+.31*rng(),C,rng,.14,.26,2);
        if(j%2<1.26)for(let k=0;k<(low?2:4);k++)blooms(T,B,A(T,p,0,.04,k*.23),rng,!low,true);
      }
    }
  }
}
function gardenWater(T,B,snap,u,x,rng,low){
  const p=snap(u,x,.04),F=frame(T,p,.16),C=tints(0x668d81,0x7ba291,0x719b8e,0x92ad9c);
  const points=[[-3.1,-4.2],[2.9,-4.1],[4.6,-2.52],[4.12,2.91],[2.24,4.67],[-3.11,4.24],[-4.57,2.47],[-4.44,-2.57]];
  for(let j=0;j<points.length;j++){
    const [x,z]=points[j],[nx,nz]=points[(j+1)%points.length];
    const a=F(x,.013,z),b=F(nx,.012,nz),c=F(x*1.11,.19,z*1.10),d=F(nx*1.11,.19,nz*1.10);
    B.tri(p,a,b,pick(rng,C),5); B.quad(a,b,d,c,pick(rng,cream));
    B.beam(c,d,.48,.206,pick(rng,cream),0);
    if(j%2===0)blob(T,B,c,.52,.67,.74,ivy,rng,.04,.14,2);
  }
  for(let j=0;j<(low?3:6);j++){
    const x=(rng()-.5)*5.66,z=(rng()-.5)*7.08,w=.42+rng()*1.62;
    B.quad(F(x-w,.027,z),F(x+w,.027,z+.012),F(x+w*.66,.027,z+.081),F(x-w*.71,.027,z+.079),C[j%C.length],5);
  }
}
function orchardArch(T,B,snap,u,x,low,rng,shadows,grand=false){
  const p=snap(u,x,-.13),F=frame(T,p,x<0?-.27:.32);
  const span=grand?4.95:2.58,h=grand?4.13:2.17,rise=grand?3.95:1.96,depth=grand?1.24:.97;
  aperture(T,B,F,0,h,0,span,rise,grand?.73:.53,depth,rng,!low);
  for(const i of [-1,1]){
    const x=i*(span+(grand?.53:.42));
    masonry(B,F,x,-1.0,0,grand?1.42:1.04,h+1.13,depth*1.32,rng,grand?7:5,2);
    cuboid(B,F,x,h*.93,0,grand?1.64:1.19,.24,depth*1.50,cream[3]);
    for(let j=0;j<(grand?6:3);j++)blob(T,B,F(x+i*(.57+.18*rng()),h*(j*.175+.09),.31),.38+.31*rng(),.51+.35*rng(),.59,ivy,rng,.1,.16,2);
  }
  if(grand)for(const sx of [-8.1,7.13]){
    const hh=2.74+rng()*1.99;
    masonry(B,F,sx,-1.2,-1.19,1.95,hh+1.1,1.54,rng,8,2);
    for(let j=0;j<2;j++)cuboid(B,F,sx+(j-.5)*.69,hh-.02,-1.29,.62,.29+rng()*.38,1.43,pick(rng,cream));
  }
  shadows.push([u,x,span*1.45,3.87,.25]);
}
function approachGarden(T,B,snap,u,r,low,shadows,court){
  if(court){
    // A paved orchard court below the last palace: warm late-season crowns
    // and two-height ruins read against the cool rock high above.
    gardenTerrace(T,B,snap,u-7,1,r,low,true);
    stoneLine(T,B,snap,0,u-13,u+27,-1,7.37,r,low,true);
    orchardArch(T,B,snap,u+28,-18.1,low,r,shadows,true);
    houseOn(T,B,snap,u+47,23.9,r,{w:6.6,d:8.2,h:4.05,yaw:.28,theme:2,detail:!low},shadows);
    houseOn(T,B,snap,u+64,32.5,r,{w:5.5,d:6.6,h:3.65,yaw:.41,theme:1,detail:!low},shadows);
    gardenWater(T,B,snap,u+45,-23.3,r,low);
    for(const [d,x,h] of [[14,15.3,8.1],[25,28.2,10.6],[20,-32.3,8.7],[48,33.4,7.0],[67,-33.8,10.1]]){
      tree(T,B,snap(u+d,x,-.19),r,h,'amber',low);shadows.push([u+d,x,h*.43,h*.47,.22]);
    }
  }else{
    gardenTerrace(T,B,snap,u-7,-1,r,low);
    stoneLine(T,B,snap,0,u-12,u+24,1,7.35,r,low,true);
    gardenWater(T,B,snap,u+26,19.5,r,low);
    orchardArch(T,B,snap,u+42,20.3,low,r,shadows);
    houseOn(T,B,snap,u+61,-26.6,r,{w:5.7,d:6.8,h:3.56,yaw:-.33,theme:0,detail:!low},shadows);
    houseOn(T,B,snap,u+70,27.8,r,{w:5.1,d:7.4,h:3.75,yaw:.33,theme:0,detail:!low},shadows);
    for(const [d,x,h,type] of [[15,-23.4,6.6,'oak'],[37,-25.5,8.1,'oak'],[25,27.6,7.2,'cypress'],
      [50,38.6,7.9,'ancient'],[54,-39.2,7.7,'oak'],[7,10.7,4.3,'oak']]){
      tree(T,B,snap(u+d,x,-.16),r,h,type,low);shadows.push([u+d,x,h*.51,h*.44,.17]);
    }
  }
}
function softCloud(T,R,p,w,d,h,strength,seed,low){
  // Wide, gently layered vapour fills the basin behind the trees. The
  // original falls and clouds glued to each island remain separate layers.
  for(let i=0;i<(low?2:3);i++){
    const rows=[],k=i*.27+seed;
    for(let y=0;y<=5;y++)rows.push(Array.from({length:11},(_,x)=>{
      const u=x/10-.5,v=y/5-.5,pitch=sin(u*7+k)*.15;
      return A(T,p,u*w+i*w*.10,v*h+pitch*h+i*h*.15,d*(u*.22+sin(u*6+k)*.11+v*.29+i*.34));
    }));
    R.patch(rows,1,strength*(.95-i*.12));
  }
}
function palaceKeep(T,B,p,r,low){
  const F=frame(T,p,.05);
  masonry(B,F,0,3.20,5.57,26.1,7.33,11.0,r,7,10);
  cottage(T,B,F(0,9.66,4.53),r,{w:10.2,d:21.8,h:8.05,yaw:Math.PI*.50,theme:2,detail:!low,foundation:1.54});
  for(const side of [-1,1]){
    tower(T,B,F(side*12.1,5.37,7.81),17.5,3.58,r,2,!low);
    const fx=side*16.24;
    masonry(B,F,fx,2.5,7.5,5.22,5.27,6.12,r,5,3);
    cuboid(B,F,fx,7.61,10.09,5.67,.76,.82,cream[3]);
    for(let i=0;i<4;i++)cuboid(B,F,fx+(i-1.5)*1.27,8.2,10.09,.56,.78,.71,pick(r,cream));
  }
  for(let i=0;i<4;i++){
    const x=-8.9+i*5.7;
    aperture(T,B,F,x,6.57,12.08,1.8,2.46,.39,.85,r,!low);
    masonry(B,F,x-1.87,3.9,12.08,.62,2.87,.92,r,4,2);
    if(i===3)masonry(B,F,x+1.87,3.9,12.08,.62,2.87,.92,r,4,2);
  }
}
export function* buildSection(ctx){
  const {THREE:T,group,index,start,length,low,seed,rand,road,ground,widthAt}=ctx;
  const B=builder(T),R=ribbons(T),{snap}=terrainContact(group,ground),{model,veil}=materials(T,ctx),shadows=[];
  const K={T,B,R,road,snap,low,shadows,frame,cuboid,houseOn,tree,tower,softCloud};
  yield* deepRealm(ctx,K);
  yield* orchards(ctx,K);
  yield* skyPilgrims(ctx,K);
  const opening=index===0;
  const near=index===0||index===1;
  const onSite=sites.filter(({at})=>at>=start&&at<start+length);
  const nearSite=sites.filter(({at})=>at>start-98&&at<start+length+128);
  const mount=(b,name)=>{
    if(!b.count)return;
    const mesh=new T.Mesh(b.geometry(),model);mesh.name=name;group.add(mesh);
  };

  // The first 180 m is composed rather than seeded into a generic geometry
  // pass. Leads, landing, orchard buildings, arch and islands are read in order.
  if(opening){
    stoneLine(T,B,snap,start,22,49,-1,7.30,rand,low,true);
    stoneLine(T,B,snap,start,87,137,1,12.90,rand,low,true);
    houseOn(T,B,snap,94,-14.7,rand,{w:5.5,d:6.7,h:3.75,yaw:-.34,theme:0,detail:!low},shadows);
    houseOn(T,B,snap,119,-23.8,rand,{w:5.1,d:7.1,h:3.40,yaw:-.65,theme:0,detail:!low},shadows);
    houseOn(T,B,snap,141,-31.7,rand,{w:4.4,d:5.7,h:3.02,yaw:-.82,theme:1,detail:!low},shadows);


    tower(T,B,snap(168,-33.9,-.65),11.1,2.77,rand,0,!low);
    pearlPool(T,B,snap,112,32.3,3.52,5.72,rand);
    for(let j=0;j<5;j++){
      const s=82+j*4.1,x=14.4+.29*j;
      tree(T,B,snap(s,x,-.13),rand,4.8+rand()*1.6,j===4?'cypress':'oak',low);
      if(j%2===0)shadows.push([s,x,3.2,3.35,.16]);
    }
    for(const [s,x,h,f] of [[54,13.8,6.7,'cypress'],[66,-12.9,6.4,'oak'],
      [109,-41.9,12.7,'ancient'],[116,47,9.4,'cypress'],[155,38,6.8,'oak'],[183,-47,9.8,'ancient']]){
      tree(T,B,snap(s,x,-.1),rand,h,f,low);shadows.push([s,x,h*.42,h*.38,.17]);
    }
    yield;
  }
  for(const at of [107088]){
    if(at<start||at>=start+length)continue;
    const u=at-start,r=random(hash(floor(at*1927)^spec.seed));
    approachGarden(T,B,snap,u,r,low,shadows,at===107088);
    yield;
  }
  for(const {at,side,kind} of onSite){
    const u=at-start,r=random(hash(seed^floor(at*157)));
    if(kind==='gate')gate(T,B,road,snap,u,r,shadows,low);
    else if(kind==='hamlet')village(T,B,snap,u,side,r,shadows,low,at>40000?1:0);
    else if(kind==='abbey')abbey(T,B,snap,u,side,r,low,at>50000?2:0,shadows);
    else if(kind==='grove')blossomGrove(T,B,snap,u,side,r,low,shadows);
    else if(kind==='aqueduct'){
      const A0=snap(u-34,side*24.1,-.35),Q=snap(u+62,side*59.0,-.45);
      spanBridge(T,B,A0,Q,Math.min(A0.y,Q.y)+5.7,r,low,true);
      pearlPool(T,B,snap,u+86,side*46.2,7.75,10.40,r);
      houseOn(T,B,snap,u-6,-side*17.9,r,{w:5.15,d:7.25,h:3.50,theme:0,detail:!low},shadows);
    }
    else if(kind==='palace'){
      const P=road(u+77,24,64);
      palaceTable(K,P,55,43,41,r,2,7.3);
      tower(T,B,A(T,P,1,4,-9),37,6.7,r,2,!low);
      palaceKeep(T,B,P,r,low);
      softCloud(T,R,road(u+136,-18,35),112,71,19,.56,4.27,low);
      softCloud(T,R,road(u+233,88,42),128,74,18,.54,2.36,low);
      abbey(T,B,snap,u-28,side,r,low,2,shadows);
      yield;
      const Q=road(u+166,-98,63);
      palaceTable(K,Q,39,33,33,r,0,6);
      spanBridge(T,B,P.clone().lerp(Q,.14),P.clone().lerp(Q,.79),P.y+5.31,r,low);
      palaceTable(K,road(u+388,125,145),32,24,26,r,2,0);
    }
    yield;
  }

  // Ordinary stretches still have rooted trees and a foreground. Station and
  // lateral jitter do not move with the player's speed or optics. Different
  // forest rhythms, stonework and species accompany each major basin.
  const draw=new Set(nearSite.map(p=>p.at));
  const trees=low?13:20;
  for(let j=0;j<trees;j++){
    const u=mix(7,length-7,(j+.08+.83*rand())/trees),side=rand()>.49?1:-1;
    const between=opening&&u<192,mid=between?49:side*(37+11*basin(start+u));
    if(between||abs(start+u-54040)<128||abs(start+u-97691)<129||[...draw].some(a=>abs(start+u-a)<24))continue;
    const x=side*(10.3+(rand()**1.39)*136+abs(mid)*.014);
    const ht=3.54+(x*side>60?11.6:7.0)*rand();
    tree(T,B,snap(u,x,-.124),rand,ht,rand()>.69?'cypress':'oak',low||abs(x)>47);
    if(abs(x)<39)shadows.push([u,x,ht*.51,ht*.47,.16]);
    if(j%7===6)yield;
  }
  const baser=abs(basin(start+length*.5));
  for(let j=0;j<(low?10:17);j++){
    const u=6+(length-12)*rand(),sgn=j%2?-1:1,nearVerge=j<(low?4:6);
    const x=sgn*(widthAt(u)+(nearVerge?1.7+2.96*rand():6.5+27*rand()));
    if(opening&&u>38&&u<108&&sgn<0)continue;
    const f=(nearVerge?.21:1.02)+rand()*(nearVerge?.44:1.28),d=f*(.68+.48*rand());
    const p=rockFoot(snap,u,x,f,d,.16);
    boulder(T,B,p,f,f*(.65+.43*rand()),d,pick(rand,rock),rand,[...pick(rand,ivy),.59]);
    if(!nearVerge&&j%3===0)blob(T,B,A(T,p,-.26,1.08*f,.22),f*.81,f*.48,d*.56,ivy,rand,.15,.27,low?2:3);
  }
  if(!opening&&onSite.length===0&&index%9===5&&length>165){
    const u=length*(.41+.19*rand()),side=(index%2)*2-1;
    houseOn(T,B,snap,u,side*(19.2+8.71*rand()),rand,{w:4.15,d:5.45,h:3.29,theme:floor(rand()*3),detail:!low},shadows);
    const x=side*(26.8+6.37*rand());
    tree(T,B,snap(u+8.4,x,-.13),rand,8.4,'oak',low);
  }
  if(!near&&index%5===3&&length>=200){
    const s=start+46,side=baser>.68?-1:1;
    stoneLine(T,B,snap,start,s,s+min(53,length*.38),side,8.55+baser*2.2,rand,low,true);
  }
  mount(B,'realm-buildings-landforms-and-trees');
  R.mount(group,veil);
  if(shadows.length)softShadows(T,group,shadows,snap,[.088,.118,.100]);
  yield;
  const G=builder(T),strips=low?74:132;
  for(let k=0;k<strips;k++){
    const side=k%2===0?-1:1, station=floor(k/2)/(strips/2),r=rand();
    const u=(station+(rand()-.5)*.011)*length;
    const w=widthAt(u),x=side*(w+1.02+6.49*r*r+.34*sin((u+start)*.044));
    const heroFlower=opening&&u>36&&u<179;
    const flower=heroFlower?rand()>.22:(sin((start+u)*.041+side*.32)>.44&&rand()>.29);
    const n=heroFlower&&!low?3:(rand()>.71&&!low?2:1);
    for(let j=0;j<n;j++){
      const U=clamp(u+(rand()-.5)*1.84,.05,length-.05);
      const X=side*max(widthAt(U)+1.01,abs(x)+.73*(rand()-.5));
      blooms(T,G,snap(U,X,.014),rand,heroFlower&&!low,flower);
    }
    if(k%60===59)yield;
  }
  mount(G,'realm-short-grass-and-meadow-flowers');
}

// Only the sun-facing opening/path below each stone arch receives the ray.
// The volume is a soft bounded world-space sample and cannot alter exposure.
export function lightPaths({s,low,road,emit}){
  if(typeof emit!=='function')return;
  const near=sites.find(p=>(p.kind==='gate'||p.kind==='abbey'||p.kind==='palace')&&s>p.at-171&&s<p.at+26);
  if(!near)return;
  const gate=near.kind==='gate',x=gate?3.65:near.side*18.75,n=hypot(...spec.keyLight);
  const rays=low?1:2;
  for(let j=0;j<rays;j++){
    const from=road(near.at+(gate?-.8:13.5)+j*1.85,x+j*(gate?1.57:2.5),gate?8.64+j*.47:12.6+j*1.47);
    const len=gate?28.7-j*2.71:33.5-j*2.85,to=from.clone();
    for(const [i,k] of ['x','y','z'].entries())to[k]-=spec.keyLight[i]*len/n;
    emit({from,to,radius:gate?[.53+j*.093,1.78+j*.15]:[.58,2.22],color:[1,.848,.575],
      density:gate?.195-j*.037:.141-j*.025,aspect:gate?.83:.88});
  }
}
