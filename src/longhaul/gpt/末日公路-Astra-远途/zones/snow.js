import {cirqueDepth} from './snow-cirques.js';
export {roadShape,keepAtlasLegacy} from './cinema-snow.js';
import {valleyHeight,gorge,alpineWorks} from './cinema-snow.js';
import {snowGeology} from './deep-snow.js';
import {buildDepot,buildGallery} from './deep-snow-works.js';
import {buildSettlement,settlementKeepClear,settlementLightPaths} from './cinematic-snow-settlement.js';
import {stormFlakes,stormAscent,ascentMaskGLSL,leeSnowRows,weatheredOutcrop} from './cinematic-snow-weather.js';
import {terrainContact,rockFoot} from './terrain-contact.js';
import {customGround,smooth,clamp,random,hash,builder,worldMaterial,mount,repeat,boulder,trunk,sign,softShadows,TAU,shade,addAt,elevationArt,seq,terrainBands} from './upland.js';

export const spec={
  id:'snow',label:'雪岭',subtitle:'风过冰川横切面，望哨还留着一盏灯',
  length:108000,seed:36433113,baseElevation:132,halfWidth:4.13,curvature:1.38,elevation:1.49,wetness:.26,
  keyLight:[.39,.272,-.88],daylight:1.85,sun:0xffd7a2,fogDensity:.00086,
  palette:{sky:0x567ab2,horizon:0xf5cba3,fog:0xa8c1dd,ground:0xd6e0ed,shoulder:0xadbcd3,asphalt:0x7993ac,lane:0xe1bc70},
  landmarks:[{km:.215,title:'雪线望哨'},{km:7.953,title:'北坡防雪廊'},
    {km:17.21,title:'碎冰测站'},{km:26.833,title:'旧接驳站'},{km:36.02,title:'冻松线'},
    {km:45.888,title:'三叠岩切面'},{km:55.046,title:'雪压仓库'},{km:65.605,title:'无人风标'},
    {km:75.836,title:'南坡防雪廊'},{km:85.241,title:'悬冰壁'},{km:95.427,title:'回风雪脊'},
    {km:105.876,title:'高处的最后一灯'}]
};
const lodgeSet=spec.landmarks.filter((_,i)=>i===0||i===3||i===6||i===11);
const periodic=(s,p,seed)=>Math.sin(s/p+seed);
export function terrainHeight({s,x,edge,noise}){
  const t=edge,side=Math.sign(x),n=(v,f,k)=>noise(s+v,f,k);
  const cold=n(x*.38,2410,312),step=n(x*1.17,112,555);
  const pass=n(0,5810,3129),lobe=.53+pass*.38;
  const alpine=(side<0?.9:.59)+.38*n(side*1977,7016,173);
  const shoulder=.21*Math.min(t,7.1)*n(x*.97,83,733);
  const bank=smooth(2.1,9,t)*Math.exp(-(((t-7.6)/6.7)**2))*(.82+.52*n(x*.12,46,827));
  const soft=terrainBands(s,x)*1.78*smooth(0,19,t);
  const scree=smooth(8,48,t)*(9.2*n(x*.44,251,696)+3.47*n(x*1.28,79,373));
  const cliff=smooth(31,135,t)*(n(x*.19,316,7954)*32+8*step+13*n(x*.82,1207,12471));
  const slope=smooth(20,138,t)*Math.min(114,t*.286)*alpine;
  const expose=side>0?smooth(.18,.86,n(0,7720,5302)):smooth(.38,.95,n(0,5637,1112));
  const valley=expose*smooth(18,141,t)*-89;
  const massif=smooth(91,480,t)*(56+52*cold+21*n(x*.3,616,993)+17*n(x*1.1,275,816))*alpine;
  const ridges=smooth(142,333,t)*Math.pow(1-Math.abs(n(x*.94,728,1417)),2.4)*(36+84*lobe);
  let h=shoulder+bank+soft+scree+cliff+slope+valley+massif+ridges;
  if(t<28&&side<0)for(const {km} of lodgeSet) {
    if(Math.abs(s-km*1000)>16)continue;
    const cut=(1-smooth(4.25,13.7,Math.abs(s-km*1000+1.8)))*smooth(2.9,5.7,t)*(1-smooth(11,18,t));
    h=h+(plusPad(s,x)-h)*cut;
  }
  return x>0?valleyHeight(s,t,h):h;
}
const plusPad=(s,x)=>.36+.063*(Math.abs(x)-5)+.04*Math.sin(.43*s+x);

const slate=[.38,.438,.501],ice=[.553,.747,.867],snow=[.916,.954,.972],crested=[.926,.956,.99,.81],
      resin=[.357,.25,.188],shingles=[.213,.3,.374],rust=[.702,.264,.167],
      warm=[.97,.579,.253],glow=[1.13,.657,.182],iron=[.294,.342,.395];

let branchCanvas=null;
function firCanvas(){
  if(branchCanvas)return branchCanvas;
  const cv=document.createElement('canvas');cv.width=512;cv.height=256;
  const ctx=cv.getContext('2d');
  const roll=random(34523);
  for(let k=0;k<4;k++){
    ctx.save();ctx.translate(k%2*256,k>1?128:0);ctx.beginPath();ctx.rect(3,3,250,122);ctx.clip();
    const at=x=>64+2.7*Math.sin(x*.022)+.029*x;
    const pine=k%2===0?'#334f52':'#334739';
    const light=k%2===0?'#728f8d':'#607d61';
    ctx.lineCap='round';
    const line=(x,y,z,t,w,c)=>{
      ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(z,t);ctx.stroke();
    };
    line(11,at(11),244,at(244),4.65,'#423932');
    const snowCols=k!==3;
    for(let i=0;i<13;i++){
      const x=12+i*18,y=at(x),s=Math.sin(i/13*Math.PI*.94)**.75;
      for(let n of [-1,1]){
        const ex=x+13+s*(23+19*roll()),ey=y+n*s*(35+17*roll());
        line(x,y,ex,ey,2.9*(1-i*.046),pine);
        for(let j=0;j<16;j++){
          const q=(j+.47)/16,t=x+(ex-x)*q,u=y+(ey-y)*q;
          const w=.53+1.12*roll(),z=(3+10*roll())*(1-q*.4);
          line(t,u,t+z*(.54+roll()*.85),u+n*z*(.48+roll()*1.1),w,j%5===0?light:pine);
          line(t,u,t+z*(.85+roll()*.99),u-n*z*.35,w,j%6===2?light:pine);
        }
        if(snowCols&&i<12){
          const u=y+(ey-y)*(.28+.38*roll()),t=x+(ex-x)*(.28+.2*roll());
          const a=8+16*s,b=4+6*s;
          const g=ctx.createLinearGradient(t,u-b,t+1,u+b);
          g.addColorStop(0,'#f4f6f9');g.addColorStop(.51,k===1?'#dce6f4':'#e4ebf6');g.addColorStop(1,'#9cb0cd');
          ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(t-a,u);
          ctx.bezierCurveTo(t-a*.41,u-b*1.11,t+a*.57,u-b*1.26,t+a,u);
          ctx.bezierCurveTo(t+a*.41,u+b*.96,t-a*.53,u+b*.83,t-a,u);ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  branchCanvas=cv;return cv;
}
function firMat(T){
  const needle=new T.CanvasTexture(firCanvas());
  return new T.ShaderMaterial({side:T.DoubleSide,fog:true,alphaTest:.35,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),needle:{value:needle},stormDepth},
    vertexShader:`varying vec2 art;varying vec3 p;varying float light;attribute float ton;
      #include <fog_pars_vertex>
      void main(){
        art=uv; p=(instanceMatrix*vec4(position,1.)).xyz;
        light=ton; vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform sampler2D needle;uniform float stormDepth;varying vec2 art;varying vec3 p;varying float light;
      #include <fog_pars_fragment>
      void main(){
        vec4 c=texture2D(needle,art);if(c.a<.371)discard;
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(n.y<0.)n=-n;
        float l=smoothstep(-.28,.838,dot(n,vec3(.68,.57,-.441)));
        gl_FragColor=vec4(c.rgb*light*mix(vec3(.532,.711,.932),vec3(1.072,1.,.95),l),1.);
        #ifdef USE_FOG
        vec3 rgbaFog=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
        float mistDepth=0.;
        #ifdef FOG_EXP2
          mistDepth=1.-exp(-pow(vFogDepth*fogDensity,1.64));
        #else
          mistDepth=smoothstep(fogNear,fogFar,vFogDepth);
        #endif
        gl_FragColor.rgb=mix(gl_FragColor.rgb,rgbaFog,smoothstep(.01,1.,mistDepth));
        float flank=stormDepth*smoothstep(38.,248.,vFogDepth)*.55;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.66,.731,.796),flank);
        #endif
      }`});
}
function boughs(T,rand,old,far,low) {
  const vertices=[],uv=[],ton=[],inds=[];
  const levels=far?46:low?69:96,segments=far?2:3,widths=far?1:2;
  const phase=rand()*TAU;
  for(let i=0;i<levels;i++){
    const q=i/levels,y=(old?.159:.082)+q*(old?.838:.915)+.031*(rand()-.5);
    const a=phase+i*2.399+.31*(rand()-.5),r=(.016+(old?.219:.258)*(1-q)**.732)*(.73+.45*rand());
    const w=r*(.918+.447*rand()),fall=(.067+.046*rand())*(1-q*.78);
    const tint=.76+.191*rand()+.162*q;
    let k=Math.floor(rand()*3);
    if(old&&rand()<.35)k=3;
    for(let j=0;j<=segments;j++){
      const f=j/segments;const t=a+.297*Math.sin(f*1.81);
      for(let m=0;m<=widths;m++){
        const v=m/widths,s=(v-.5)*w*(.51+.49*Math.sin(f*2.49));
        vertices.push(Math.cos(t)*f*r-Math.sin(t)*s-.009*q, y+fall*(.36*Math.sin(f*Math.PI*2)-.73*f)-Math.abs(s)*.357+s*.327*Math.cos(a*1.77),
          Math.sin(t)*f*r+Math.cos(t)*s);
        uv.push(.003+k%2*.5+.494*f,.003+(k<2?.5:0)+.492*v);
        ton.push(tint);
        if(j&&m){const b=vertices.length/3-1,l=widths+1;inds.push(b-l-1,b-l,b,b-l-1,b,b-1);}
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('ton',new T.Float32BufferAttribute(ton,1));g.setIndex(inds);return g;
}

function* polishBank(T,group,zone,start,length,widthAt,ground,mat,low){
  const g=new T.BufferGeometry(),pos=[],uv=[],idx=[];
  const fin=low?1.26:.639,steps=Math.ceil(length/fin),cols=[.051,.18,.31,.46,.62,.77,.93,1.11,1.31,1.57,1.89,2.34];
  const height=[0,.01,.042,.133,.41,.75,.87,.71,.434,.193,.088,0];
  for(let side of [-1,1]){
    const wave=side===-1?1.31:.72,offset=pos.length/3;
    for(let j=0;j<=steps;j++)for(let k=0;k<cols.length;k++){
      if(k===0&&j&&j%31===0)yield;
      const u=j*length/steps,s=start+u,across=cols[k],x=side*(widthAt(u)+across+.017*Math.sin(s*1.78)*k/cols.length);
      const blade=.491+.153*Math.sin(s*.153+wave)+.147*Math.sin(s*.051+wave*3.1)+.045*Math.sin(s*.643+side);
      const dip=smooth(.41,.91,Math.sin(s*.041)+.137*Math.sin(s*.097+wave));
      const weather=stormAscent(s),deposit=weather.route*(side===1?.57:.32);
      const comb=.41+.59*Math.sin(.031*s+.83*side+.31*Math.sin(s*.216))**2;
      const curl=(.08+.32*comb)*deposit*smooth(.37,.72,across)*(1-smooth(1.34,2.33,across));
      const v=ground(u,x,height[k]*(blade+wave*.117)*(1-.72*dip)+curl-.018);
      // Keep detail length in continuous district metres. Wrapping it on
      // the bank vertices aliased one whole plough row near the camera.
      pos.push(v.x,v.y,v.z);uv.push(across,s);
      if(j&&k){const e=offset+j*cols.length+k;idx.push(e-cols.length-1,e-cols.length,e,e-cols.length-1,e,e-1)}
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new T.ShaderMaterial({side:T.DoubleSide,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog)},
    vertexShader:`varying vec3 N;varying vec2 land;
    #include <fog_pars_vertex>
    void main(){N=normal;land=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
    fragmentShader:`${elevationArt}
    varying vec3 N;varying vec2 land;
    #include <fog_pars_fragment>
    void main(){
      vec3 N1=normalize(N);if(N1.y<0.)N1=-N1;
      float day=smoothstep(-.291,.88,dot(N1,vec3(.754,.512,-.41)));
      float j=fb(land*vec2(5.56,1.64)),m=fb(land*vec2(2.86,.49));
      float mud=smoothstep(.471,.862,j+.44*(m-.5))*(1.-smoothstep(.49,1.3,land.x));
      vec3 c=mix(vec3(.39,.52,.706),vec3(.972,.919,.821),day);
      c*=.854+.16*m+.126*j;
      c=mix(c,vec3(.369,.444,.539)*(.63+.35*day),mud*.43);
      c+=.095*(n(land*63.)-.5)*(1.-smoothstep(.017,.181,length(fwidth(land))));
      gl_FragColor=vec4(c,1.);
      #ifdef USE_FOG
        vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
        float a=1.-exp(-pow(vFogDepth*fogDensity,1.64));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,h,smoothstep(.01,1.,a));
      #endif
    }`});
  const mesh=new T.Mesh(g,m);mesh.name='snow-plough-bank';group.add(mesh);
  return {mesh,steps,cols:cols.length};
}

function* ridgeEnd(T,group,index,low,road,seed,remaining=Infinity){
  // Separate broad, rooted valley ridges. Their peaks are not projected
  // sprites: cross-sections and background obsidian faces persist on revisit.
  if(remaining<395||(seq(index,4)!==0&&seq(index,4)!==2))return;
  const rng=random(hash(seed^7213289)),sides=seq(index,4)===0?[-1,1]:[1];
  const allPos=[],uv=[],indices=[];
  for(const side of sides){
    const X=low?41:78,Z=low?49:89;const u0=112,u1=Math.min(1510,remaining-9);
    const ox=80+80*rng(),scale=.89+.28*rng(),hues=rng(),base=allPos.length/3;
    const anchors=[];
    for(let i=0;i<11;i++){
      const u=u0+(u1-u0)*(.2+.71*i/11)+(rng()-.5)*247;
      const x=(side<0?365:319)+331*rng()**.78;
      const ht=(side<0?171:159)+84*rng()+124*Math.sin(i*.311)*(.65+.35*rng());
      anchors.push([u,x,ht,1.07+rng()*.61]);
    }
    for(let j=0;j<=Z;j++)for(let i=0;i<=X;i++){
      if(i===0&&j&&j%4===0)yield;
      const u=u0+(u1-u0)*j/Z+4.3*(rng()-.5);
      const x=174+705*i/X+4.3*(rng()-.5);
      const fract=.046*Math.sin(x*.021+u*.037)+.053*Math.sin(x*.041-u*.027)+.037*Math.cos(x*.017+u*.133);
      let h=0;
      for(const [su,sx,H,slope] of anchors){
        const a=Math.atan2(u-su,x-sx);
        const rib=.963+.113*Math.sin(a*5.1+hues)+.085*Math.cos(a*9.24-2.*hues)+.051*Math.sin(a*15.3+fract*7.);
        const fall=slope*Math.hypot((x-sx)*.95,(u-su)*.77)*rib;
        h=Math.max(h,H-fall);
      }
      const skirt=smooth(174,318,x)*(1-smooth(763,879,x))*smooth(113,395,u)*(1-smooth(1310,1507,u))*(1-smooth(remaining-620,remaining-65,u));
      const y=(h*(.92+fract)+17*Math.abs(Math.cos(.038*x+.049*u))+
             8.73*Math.sin(u*.089+x*.059)+8.43*Math.cos(u*.013-x*.091))*skirt*scale-
             96*(1-skirt);
      const p=road(u,side*x,y);
      allPos.push(p.x,p.y,p.z);uv.push(side*x,u);
      if(j&&i){const b=base+j*(X+1)+i;indices.push(b-X-2,b-X-1,b,b-X-2,b,b-1)}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(allPos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.ShaderMaterial({side:T.DoubleSide,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stormDepth},
    vertexShader:`varying vec3 p,N; varying vec2 land; 
    #include <fog_pars_vertex>
    void main(){p=position;N=normal;land=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,fragmentShader:`${elevationArt}
    varying vec3 p,N;varying vec2 land;uniform float stormDepth;
    #include <fog_pars_fragment>
    void main(){
      vec3 n=normalize(N),f=normalize(cross(dFdx(p),dFdy(p)));if(n.y<0.)n=-n;if(f.y<0.)f=-f;n=normalize(mix(n,f,.262));
      float day=smoothstep(.052,.769,dot(vec3(.696,.451,-.451),n));
      float vein=fb(vec2(p.x+p.z*.332,p.y*.74+p.z*.116)*vec2(.173,.087));
      float comb=fb(vec2(p.x*.171+p.z*.057,p.y*.271+.071*p.z)+vein*.51);
      float windCut=.59*(comb-.5)+.16*cos(p.y*.217+p.x*.117+vein*4.26);
      float stone=1.-smoothstep(.362,.738,n.y+.48*(vein-.5)+windCut);
      float cut=fb(vec2(p.y*.312+p.z*.143,p.x*.089+p.z*.062));
      vec3 frost=mix(vec3(.483,.648,.814),vec3(1.083,.971,.823),day)*( .874+.21*vein);
      vec3 slate=mix(vec3(.144,.251,.412),vec3(.565,.449,.488),day)*(.711+.34*cut+.159*vein);
      vec3 c=mix(frost,slate,stone);
      vec3 horizon=mix(vec3(.58,.701,.855),vec3(.949,.788,.69),smoothstep(-85.,477.,land.x));
      float foot=.204+.31*(1.-smoothstep(61.,209.,p.y+vein*26.));
      #ifdef USE_FOG
        foot=min(.927,foot+.211*smoothstep(693.,3010.,vFogDepth));
        // Back slopes lose their blue texture before the close firs
        // and silhouetted crest. Never a fullscreen veil.
        float cloudDepth=stormDepth*smoothstep(138.,936.,vFogDepth);
        c=mix(c,vec3(.583,.647,.715),cloudDepth*(.61-.19*stone));
        horizon=mix(horizon,vec3(.687,.739,.793),cloudDepth*.56);
      #endif
      gl_FragColor=vec4(mix(c,horizon,foot),1.);
    }`});
  group.add(new T.Mesh(g,m));
}
function snowStation(T,b,at,rand,mode){
  const slab=[.407,.423,.431],dark=[.297,.195,.153],pane=[1.1,.628,.175],W=mode===3?3.75:2.68,H=2.99,B=3.31;
  b.box(at(0,.09,0),W*2+.36,1.39,B*2+.07,slab,0);
  b.box(at(0,1.65,0),W*2,2.82,B*2,resin,1);
  for(let z of [-B,B])b.tri(at(-W,H,z),at(0,H+1.69,z),at(W,H,z),resin,1);
  for(let j=0;j<16;j++){
    const y=.387+j*.161;
    for(let f of [-1,1]){
      b.beam(at(-W,y,f*(B+.054)),at(W,y,f*(B+.054)),.055,.071,shade(resin,.713+.34*rand()),1);
      b.beam(at(f*(W+.051),y,-B),at(f*(W+.051),y,B),.058,.064,shade(resin,.674+.291*rand()),1);
    }
  }
  for(let f of [-1,1]){
    for(let t of [-1,1]){
      b.beam(at(f*(W+.119),.21,t*B),at(f*(W+.119),H,t*B),.182,.171,dark,1);
    }
    const band=(u,z)=>at(f*(W+.551)*u,H+1.818-1.911*u+
      .116*Math.sin(z*2.43+u*4.9)*Math.sin(u*4.3)+.12*u*u,z);
    for(let j=0;j<14;j++){
      const x=-B-.51+j*(B*2+1.02)/14,q=x+(B*2+1.02)/14;
      for(let k=0;k<6;k++)b.quad(band(k/6,x),band(k/6,q),band((k+1)/6,q),band((k+1)/6,x),shade(snow,.905+.143*rand()),4);
      if(rand()<.81){
        const tip=band(1,x),w=.024+.055*rand(),h=.076+.283*rand()**1.88;
        b.tri(tip, tip.clone().add(b.vec(w,0,-.006)),tip.clone().add(b.vec(.11*w,-h,.01)),ice,4);
        b.tri(tip, tip.clone().add(b.vec(0,0,w)),tip.clone().add(b.vec(.11*w,-h,.01)),shade(ice,1.08),4);
      }
    }
    b.beam(at(f*(W+.48),H-.073,-B-.51),at(f*(W+.48),H-.073,B+.51),.242,.17,dark,1);
    for(let j=-B+.77;j<=B-.26;j+=1.27){
      const p=at(f*(W+.112),1.93,j);
      b.box(p,.152,.89,.83,mode===6?shingles:warm,mode===6?5:6);
      b.box(addAt(T,p,f*.081,0,0),.108,.97,.087,dark,1);
      b.box(addAt(T,p,f*.073,0,0),.098,.083,.94,dark,1);
      b.box(addAt(T,p,f*.096,-.47,0),.309,.103,1.01,snow,4);
    }
    b.box(at(f*1.39,1.98,B+.099),1.14,.928,.128,mode===6?shingles:pane,mode===6?5:6);
    b.box(at(f*1.39,1.98,B+.166),.084,.998,.095,dark,1);
    b.box(at(f*1.39,1.98,B+.165),1.2,.089,.095,dark,1);
  }
  b.box(at(0,1.278,B+.108),.973,1.692,.192,dark,1);
  for(let j=0;j<3;j++)b.box(at(0,.35-.176*j,B+.36+j*.25),1.42+j*.11,.203,.63,slab,0);
  b.box(at(1.21,4.33,-1.31),.64,1.92,.513,slab,0);
  b.box(at(1.21,5.26,-1.31),.81,.167,.659,snow,4);
  b.beam(at(-1.91,4.018,-1.91),at(-1.91,6.72,-1.91),.071,.074,iron,5);
  b.beam(at(-2.54,6.49,-1.91),at(-1.19,6.49,-1.91),.065,.067,iron,5);
  for(let i=0;i<5;i++)b.beam(at(-2.54+i*.32,6.49,-2.29),at(-2.54+i*.32,6.49,-1.56),.058,.049,iron,5);
}

export function* buildSection(ctx) {
  let {THREE:T,group,index,start,length,low,seed,rand,road,ground,widthAt,zone,anchor}=ctx;
  customGround(T,group,'snow');
  const contact=terrainContact(group,ground);ground=contact.snap;
  const a=builder(T),m=worldMaterial(T,'snow'),sm=firMat(T),sh=[],stands=[[],[],[],[]];
  sm.map=sm.uniforms.needle.value;
  const district=clamp(Math.floor(start/7500),0,14),glacier=district===2||district===6||district===11||district===12;
  const peaks=district===3||district===5||district===10||district===11;
  const marks=spec.landmarks.map(({km,title},j)=>({u:km*1000-start,title,j})).filter(o=>o.u>=0&&o.u<length);
  const lodgeHere=marks.find(q=>[0,3,6,11].includes(q.j));
  const nearLodge=(u,x)=>lodgeHere&&x<0&&x>-20&&Math.abs(u-lodgeHere.u)<12;
  const sheltered=marks.find(q=>q.j===1||q.j===8);
  const inGallery=u=>sheltered&&u>sheltered.u-3&&u<sheltered.u+52;
  const W=zone.halfWidth,hiddenTrees=[0,0,0,0];
  const berm=yield* polishBank(T,group,zone,start,length,widthAt,ground,m,low);
  contact.install(berm.mesh,berm.steps,berm.cols);
  group.userData.windFloor=windFloor(contact,group.children.find(o=>o.name==='route-asphalt'));
  yield;
  yield* ridgeEnd(T,group,index,low,road,seed,zone.length-start);
  const blocked=yield* snowGeology({...ctx,ground});
  yield* cirqueDepth({...ctx,ground},stands,sh);
  const planting=(u,x,w)=>blocked(u,x,w)||nearLodge(u,x)||inGallery(u)&&Math.abs(x)<11;
  for(let i=0;i<(low?49:88);i++){
    const u=rand()*length,t=rand()<.53?-1:1,near=i<(low?11:18);
    const x=t*(W+1.66+(near?13.8:88.4)*rand()**(near?1.2:.98)+(near?1.3:11.5));
    if(nearLodge(u,x)||inGallery(u)&&Math.abs(x)<10||glacier&&rand()>.61||peaks&&t>0&&x<34)continue;
    const d=.68+.34*Math.cos((start+u)*.018+x*.073);
    const ht=(5.28+12.41*rand()**1.5)*(glacier?.77:1)*(d*.35+.72);
    const p=ground(u,x,-.11),kind=(near?0:2)+Math.floor(rand()*2);
    const s=ht*(.83+.27*rand());
    const yaw=rand()*TAU,lean=(rand()-.5)*.239;
    if(planting(u,x,.17*ht)||Math.abs(x)-widthAt(u)<s*.335+.57){
      hiddenTrees[kind]++;continue;
    }
    stands[kind].push([p,s,ht,s,yaw,lean]);
    if(near){
      sh.push([u,x,ht*.15,ht*.179,.63,-.34]);
      sh.push([u-ht*.381,x-ht*.27,ht*.203,ht*.51,.5,-.46]);
    }
  }
  // A sheltered nursery grows outward from individual parent trees.
  // Sample the rendered triangle at every root; do not scatter on cliffs.
  const grow=random(hash(seed^0x2477c6));
  const clusters=low?5:10;
  for(let i=0;i<clusters;i++){
    const high=i%4!==0,side=grow()<.54?-1:1;
    const center=length*(i+.2+grow()*.6)/clusters;
    const distance=high?26+91*grow():10+13*grow();
    const rootScale=glacier?.71:1;
    for(let j=0;j<(high?10:5);j++){
      const u=center+(grow()-.5)*(high?51:18);
      const x=side*(distance+(grow()-.5)*(high?31:9));
      const h=(j?3.64+grow()**1.24*11.2:12+5.12*grow())*rootScale;
      const w=h*(.74+.39*grow());
      if(u<2||u>length-2||planting(u,x,h*.18)||Math.abs(x)-widthAt(u)<.35*w+1.6)continue;
      const q=ground(u,x,-.18),grade=ground(u,x+1.4).y-ground(u,x-1.4).y;
      if(Math.abs(grade)>2.33)continue;
      const k=(high||j>2?2:0)+((i+j)%2);
      stands[k].push([q,w,h,w,grow()*TAU,(grow()-.5)*.087]);
      if(!high)sh.push([u,x,w*.26,h*.217,.51,-.23]);
    }
    if(i%3===0)yield;
  }
  for(let k=0;k<4;k++)if(stands[k].length||hiddenTrees[k]){
    yield;repeat(T,group,boughs(T,rand,k%2===1,k>=2,low),sm,stands[k]);
    if(stands[k].length){
      const tree=group.children.at(-1);tree.name='snow / drooping subalpine fir';
      tree.userData.fieldAlphaCaster=true;
    }
  }
  const trunks=builder(T);trunk(T,trunks,trunks.vec(),1,.017,rand,resin,5,.025,6);
  repeat(T,group,trunks.geometry(),m,stands.flat());
  // Snow grit at the edge grades into large uplifted blocks farther out.
  const deposit=[],hiddenRock={tri(){},vec:a.vec};
  for(let i=0;i<(low?81:132);i++){
    if(i&&i%31===0)yield;
    const u=rand()*length,side=rand()<.57?-1:1;let x=side*(W+.7+83*rand()**2.4);
    if(nearLodge(u,x)||inGallery(u)&&Math.abs(x)<6.7)continue;
    const rad=(.09+2.43*rand()**1.98)*(Math.abs(x)<W+2? .51:1)*(peaks?1.23:1);
    x=side*Math.max(Math.abs(x),widthAt(u)+.58+rad*1.13);
    const p=rockFoot(ground,u,x,rad,rad*.871,.18);
    const stone=glacier&&rand()>.47?ice:slate;
    const rise=rad*(.51+rand()*.85),depth=rad*(.63+rand()*.8),dye=shade(stone,.81+.41*rand()),cap=rand()>.128?crested:null;
    const cleared=blocked(u,x,Math.max(rad,depth));
    const rebuild=!cleared&&rad>.46&&Math.abs(x)-widthAt(u)<18.4;
    boulder(T,cleared||rebuild?hiddenRock:a,p,rad,rise,depth,dye,rand,cap);
    if(cleared)continue;
    if(rebuild)weatheredOutcrop(T,a,p,rad,rise,depth,seed^Math.floor(u*173+x*13),low);
    if(u>9.2&&u<length-9.2&&rad>.44&&Math.abs(x)<23)
      deposit.push({u,x,radius:rad,depth,side,weather:stormAscent(start+u)});
    if(Math.abs(x)<29&&rad>.41){
      sh.push([u,x,rad*.925,rad*.734,.569,-.39]);
      sh.push([u-1.09*rad,x-.61*rad,rad*1.16,rad*1.67,.431,-.39]);
    }
  }
  if(deposit.length){yield;leeSnowRows(T,group,ground,widthAt,deposit,low,start,anchor);}
  if(peaks||index%7===2||glacier&&index%3===0){
    const x=(rand()>.36?-1:1)*((peaks?12:26)+17*rand());
    const u=length*(.22+.58*rand());
    for(let q=0;q<(low?9:19);q++){
      const r=1.4+4.7*rand()**1.39,d=u+(rand()-.5)*87,z=x+(rand()-.5)*13;
      if(nearLodge(d,z)||inGallery(d)&&Math.abs(z)<15)continue;
      const removed=blocked(d,z,r*1.39)||Math.abs(z)-widthAt(d)<2*r+1;
      boulder(T,removed?hiddenRock:a,rockFoot(ground,d,z,r,r*.961,.173),r,r*(.81+.83*rand()),r*(.61+.49*rand()),shade(glacier?ice:slate,.83+.211*rand()),rand,crested);
      if(!removed&&Math.abs(z)<32)sh.push([d-.069*r,z,r*.932,r*.871,.487,-.40]);
    }
  }
  for(let side of [-1,1]){
    for(let i=0;i<9;i++){
      const u=(i+.41)*length/9;
      if(inGallery(u))continue;
      const x=side*(widthAt(u)+.923);
      const p=ground(u,x,-.11),q=addAt(T,p,0,2.346,0);
      a.beam(p,q,.083,.079,[.911,.901,.867],4);
      for(let j=0;j<3;j++){
        const y=.931+j*.417;
        a.beam(addAt(T,p,0,y,0),addAt(T,p,0,y+.214,0),.09,.086,rust,5);
      }
      a.box(q,.133,.11,.141,[.962,.667,.291],6);
      if(side===1&&(start<900||gorge(start+u)<.35)&&(district%3!==0||index%4!==1)){
        const e=road(u,0);
        const end=Math.min(length,u+length/9*.86);
        const px=widthAt(u)+.63,ax=widthAt(end)+.63;
        for(let j=0;j<4;j++){
          const f=(u+(end-u)*j/4),g=(u+(end-u)*(j+1)/4);
          if(inGallery(f))continue;
          const p=ground(f,widthAt(f)+.62,0),q=ground(g,widthAt(g)+.62,0);
          a.beam(addAt(T,p,0,-.43,0),addAt(T,p,0,.67,0),.132,.136,iron,5);
          a.beam(addAt(T,p,0,.699,0),addAt(T,q,0,.699,0),.114,.227,[.499,.571,.664],5);
          a.beam(addAt(T,p,0,.808,0),addAt(T,q,0,.808,0),.154,.071,snow,4);
        }
      }
    }
  }
  yield;
  const primary=marks[0];
  if(sheltered){
    yield* buildGallery(T,a,group,sheltered.u,road,ground,widthAt,low,sheltered);
    if(sheltered.j===1)tunnelBench(T,a,group,ground,sheltered.u+32.3,widthAt(sheltered.u+32.3));
  }else if(lodgeHere?.j===6){
    yield* buildDepot(T,a,group,road,ground,lodgeHere.u,low,sh);
  }else if(lodgeHere||(!primary&&index%28===13)){
    const {u,j}=lodgeHere||{u:117+80*rand(),j:Math.floor(rand()*10)};
    const x=-10.62-Math.min(5,j)*.209,p=ground(u,x,.01);
    const at=(x,y,z)=>addAt(T,p,x,y,z);
    // Retain the legacy random stream and .215 route sign; only replace
    // its old single weather hut. The authored buildings supply shadows.
    if(lodgeHere||!blocked(u,x,4.5))snowStation(T,j===0?builder(T):a,at,rand,j);
    if(j!==0&&(lodgeHere||!blocked(u,x,4.5)))sh.push([u-1.61,x-1.51,5.28,7.44,.534,-.44]);
  }else if(primary){
    const {u,j}=primary;
    const side=j%2===0?1:-1,x=side*(W+8.65+rand()*4),p=ground(u,x,-.29);
    if(j===2||j===10){
      fieldStation(T,group,a,ground,road,u,zone,rand,j,sh);
    }else if([5,9].includes(j)){
      for(let i=0;i<3;i++){
        const v=ground(u+i*2.6,-widthAt(u+i*2.6)-2.18,0);
        a.beam(v,addAt(T,v,.21,3.51,0),.1,.109,iron,5);
        a.box(addAt(T,v,.24,2.98,0),.5,.31,.27,glow,6);
      }
    }else{
      for(let i=0;i<4;i++){
        const pt=ground(u+5.8*i,x+2.23*rand(),-.15);
        const h=6.9+i*.7;const at=(x,y,z)=>addAt(T,pt,x,y,z);
        a.beam(at(0,-.32,0),at(0,h,0),.108,.108,iron,5);
        a.beam(at(-1.1,h-.53,0),at(1.36,h-.53,0),.107,.109,iron,5);
        a.tri(at(.09,h-.49,.021),at(1.28,h-.49,.021),at(1.25,h-1.138,.184),rust,5);
        a.beam(at(.11,h-.32,.062),at(1.36,h-.32,.06),.073,.081,snow,4);
      }
    }
  }
  if(start<790&&start+length>83)yield* buildSettlement({THREE:T,group,start,length,low,widthAt,zone,road,ground,batch:a,shadows:sh});
  if(primary&&!sheltered){
    const u=primary.u-7,p=ground(u,primary.j===0?-W-1.91:W+2.3,1.81);
    a.beam(addAt(T,p,-.56,-2.18,0),addAt(T,p,-.56,.088,0),.092,.113,iron,5);
    a.beam(addAt(T,p,.56,-2.18,0),addAt(T,p,.56,.088,0),.092,.113,iron,5);
    sign(T,group,p,[primary.title,'ALPINE WAY  '+((start+primary.u)/1000).toFixed(1)+' KM'],2.24,.869,0,['#213344','#f4e8c9','#e3b869']);
  }
  yield;
  yield* alpineWorks({...ctx,ground},a);
  mount(T,group,a,m).name="snow / tramway and works";
  softShadows(T,group,sh,ground,[.155,.22,.34]);
}


let lookoutPath=null,lookoutAt=NaN;
export function lightPaths(args){
  lookoutPath=null;lookoutAt=args.s;
  settlementLightPaths({...args,emit(beam){lookoutPath=beam;args.emit(beam);}});
}
const winterTime={value:0};
const winterProjection={value:576};
const snowPresence={value:1},ascentDrift={value:0},stormDepth={value:0};
const windState={value:null},snowCamCell={value:null},weatherPlace={value:null},snowSpray={value:null};
const winterBandCenters=[4216,12300,21310,30750,49580,54277,62143,72601,83292,91521,103870];
const leeStations=[215,7953,17210,26833,55046,75836,95427,105876];
const coverGLSL=`
  float underRoof(float s){
    return smoothstep(7951.,7955.,s)*(1.-smoothstep(7996.,8000.,s))+
           smoothstep(75834.,75838.,s)*(1.-smoothstep(75879.,75883.,s));
  }`;
function windField(s,time) {
  let fierce=0,lee=0;
  for(let i=0;i<winterBandCenters.length;i++){
    const center=winterBandCenters[i],extent=755+i%3*191;
    fierce=Math.max(fierce,1-smooth(extent*.29,extent,Math.abs(s-center)));
  }
  for(const x of leeStations)lee=Math.max(lee,1-smooth(27,141,Math.abs(s-x)));
  const base=.275+.185*Math.sin(s*.00077+.732)+.08*Math.sin(s*.0064);
  const veil=Math.min(1,base+.72*fierce)*(1-.84*lee);
  const gust=(.57+.43*Math.sin(time*.733+s*.00171))*(.79+.21*Math.sin(time*.329-s*.0011));
  const roof=(s>7951&&s<8000)||(s>75834&&s<75883);
  return [(veil*(.733+.267*gust)),gust,roof?1:0,.58+.37*Math.sin(s*.00247),fierce,lee];
}
function roadIce(T){
  return new T.ShaderMaterial({fog:true,side:T.DoubleSide,
   uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stamp:winterTime,storm:windState},
   vertexShader:`
    attribute vec2 routeXY;
    varying vec2 at;varying vec3 p,microNormal;varying float u;
    #include <fog_pars_vertex>
    void main(){
      at=routeXY;u=uv.x;
      p=(modelMatrix*vec4(position,1.)).xyz;
      microNormal=normalize(mat3(modelMatrix)*normal);
      vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
   fragmentShader:`${elevationArt}
    ${coverGLSL}
    ${ascentMaskGLSL}
    varying vec2 at;varying vec3 p,microNormal;varying float u;
    uniform float stamp;uniform vec4 storm;
    #include <fog_pars_fragment>
    void main(){
      vec2 t=at;
      vec3 N=normalize(microNormal);
      // z points backward: a negative road-Z normal is a descent in travel direction.
      float downhill=smoothstep(.008,.096,-N.z);
      float grade=smoothstep(.009,.14,abs(N.z));
      float cover=underRoof(at.y);
      float bank=fb(t*vec2(.681,.097)),streak=fb(t*vec2(1.19,.144));
      float frost=fb(t*vec2(3.42,1.12)+.671*bank);
      float coarse=fb(t*vec2(7.43,3.83));
      float scale=1.-smoothstep(.029,.209,length(fwidth(t)));
      float grain=n(t*vec2(19.1,26.81)),salt=n(t*vec2(61.,29.3));
      float w=abs(at.x)+(bank-.5)*.61;
      float trail=1.-smoothstep(.076,.348,abs(abs(w-1.932)-.842)+.151*(streak-.5));
      float edge=smoothstep(.237,.487,abs(u-.5));
      float pooled=smoothstep(.48,.82,.59*bank+.24*coarse+.28*trail);
      float glaze=clamp(.26+.61*downhill+.25*trail-.26*streak,0.,1.)*(1.-.801*edge);
      float powder=smoothstep(.446,.789,.61*bank+.23*frost+.20*streak+.227*edge-.237*trail);
      powder*=1.-.52*glaze;powder*=1.-.61*cover;
      vec3 c=mix(vec3(.248,.354,.458),vec3(.589,.697,.796),.427*frost+.149*streak);
      c=mix(c,vec3(.388,.497,.628)*(1.02-.19*trail),glaze*.69+pooled*.13);
      c+=scale*((grain-.46)*.111+(salt-.39)*.072);
      c+=.05*scale*smoothstep(.681,.881,salt)*(1.-glaze)*vec3(.81,.91,1.);
      vec3 eye=normalize(cameraPosition-p);
      vec3 I=normalize(N+vec3(.034*(frost-.5),0.,.028*(coarse-.5)));
      float rim=pow(1.-clamp(dot(eye,I),0.,1.),4.);
      vec3 reflection=reflect(-eye,I);
      vec3 key=normalize(vec3(.39,.272,-.88));
      float dir=max(dot(reflection,key),0.);
      float gleam=pow(dir,mix(62.,181.,glaze))*(.46+.54*streak);
      c+=rim*(.036+.182*glaze)*vec3(.41,.623,.811)*(1.-.59*cover);
      c+=gleam*(.24+.83*glaze)*vec3(.984,.701,.456)*(1.-.95*cover);
      // Snowplough feathers capture salt and small patches of road paint.
      c=mix(c,vec3(.788,.862,.934)*(.915+.137*streak+.126*coarse),min(.924,.71*powder+.329*edge));
      c*=1.-.321*cover;
      c+=cover*vec3(.181,.113,.052)*smoothstep(.695,.91,.4+.6*sin(at.y*1.188))*(.111+.433*pooled);
      float fresh=snowAscent(at.y)*(1.-cover);
      if(fresh>.001){
        float crossGrain=fb(vec2(at.x*.643+at.y*.036,at.y*.153-at.x*.491));
        float gritPocket=fb(vec2(at.x*5.7-at.y*.512,at.y*1.25+at.x*.311));
        float rut=1.-smoothstep(.167,.56,abs(abs(at.x)-1.61)+.174*(crossGrain-.48));
        float sideFan=smoothstep(.21,.487,abs(u-.5))*(.58+.42*crossGrain);
        float slip=smoothstep(.474,.752,crossGrain*.66+.29*gritPocket+.29*sideFan-.33*rut);
        float thin=smoothstep(.31,.721,.55*frost+.45*coarse);
        vec3 stoneCold=mix(vec3(.192,.266,.345),vec3(.343,.421,.488),thin);
        vec3 hardIce=mix(vec3(.226,.316,.425),vec3(.495,.588,.671),.47+.34*thin);
        vec3 dust=mix(vec3(.635,.751,.845),vec3(.899,.926,.93),crossGrain);
        hardIce+=rim*(.064+.106*thin)*vec3(.31,.52,.74);
        hardIce+=min(.24,gleam*(.52+.23*thin))*vec3(1.,.856,.62);
        stoneCold+=scale*(.062*(grain-.5)+.033*(salt-.5));
        vec3 road=mix(mix(stoneCold,hardIce, .41+.48*rut),dust,.81*slip+.18*sideFan);
        road+=scale*smoothstep(.85,.995,salt)*.045*(.71+.29*thin);
        c=mix(c,road,.92*fresh);
      }
      gl_FragColor=vec4(c,1.);
      #ifdef USE_FOG
        vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
        float q=1.-exp(-pow(vFogDepth*fogDensity,1.64));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,h,smoothstep(.01,1.,q));
      #endif
    }`
  });
}
function planeSnow(T,scene,rand,low) {
  const g=new T.BufferGeometry(),p=[],a=[];
  for(let i=0;i<(low?3071:5842);i++){
    p.push(rand()*58,rand()*24,rand()*72);a.push(rand(),rand(),rand(),rand());
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('shape',new T.Float32BufferAttribute(a,4));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{stamp:winterTime,px:winterProjection,storm:windState,center:snowCamCell,place:weatherPlace,presence:snowPresence},
    vertexShader:`${coverGLSL}
      attribute vec4 shape;uniform float stamp,px;uniform vec4 storm,place;uniform vec3 center;
      varying vec3 fog;
      void main(){
        float coarse=1.-smoothstep(.46,.86,shape.z);
        vec3 walk=vec3((1.39+shape.w*2.43)*stamp +2.19*sin(stamp*.628+shape.x*71.),
          -stamp*(.91+1.59*shape.w)+.391*cos(stamp*.72+shape.z*22.77),stamp*(.49+shape.y*.196));
        vec3 bias=vec3(29.,8.1,66.);
        vec3 q=mod(position+walk-center+bias,vec3(58.,24.,72.))-bias;
        float drift=smoothstep(.66,.981,shape.y)*(1.-coarse)*smoothstep(.345,.89,storm.x);
        q.x+=.69*storm.y*sin(shape.w*17.5+stamp*.83)+storm.w*.48*sin(stamp*2.01+q.z*.18+shape.x*3.);
        q.y=mix(q.y,-1.64+q.y*.197,drift*.68);
        float fade=smoothstep(.61,3.41,-q.z)*(1.-smoothstep(39.,68.,-q.z))*
          (1.-smoothstep(23.,28.7,abs(q.x)))*(1.-smoothstep(7.8,9.99,abs(q.y)));
        float s=place.x-q.z-place.w;
        float cover=underRoof(s)*(1.-smoothstep(4.5,6.6,abs(q.x+place.y)));
        fade*=1.-.988*cover;
        vec3 r=mat3(viewMatrix)*q;
        float z=-r.z;
        fog=vec3(fade*(.31+.63*shape.z)*(.16+.84*storm.x),1.+1.45*coarse+.556*storm.x,drift);
        gl_Position=projectionMatrix*vec4(r,1.);
        gl_PointSize=clamp(px*(.019+.062*shape.z+.039*drift)/max(.95,z),1.15,9.35);
      }`,
    fragmentShader:`varying vec3 fog; uniform float presence;
      void main(){
        vec2 x=gl_PointCoord-.5;
        float r=length(vec2(.76*x.x-.649*x.y,.649*x.x+.76*x.y)*vec2(fog.y,1.));
        gl_FragColor=vec4(.949-fog.z*.091,.976-fog.z*.061,1.,presence*fog.x*(1.-smoothstep(.084,.49,r)));
      }`});
  const o=new T.Points(g,material);o.name='route-anchored-spindrift';o.frustumCulled=false;o.renderOrder=13;scene.add(o);
}
function powderSpray(T,scene,rand,low){
  const p=[],sh=[],g=new T.BufferGeometry(),car={value:new T.Vector3()},rotate={value:new T.Matrix3()};
  for(let i=0;i<(low?81:153);i++){
    p.push(rand()-.5,rand(),rand());
    sh.push(rand(),rand(),rand());
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('param',new T.Float32BufferAttribute(sh,3));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{stamp:winterTime,px:winterProjection,drive:snowSpray,car,rotate},
    vertexShader:`attribute vec3 param;uniform float stamp,px;uniform vec3 car,drive;uniform mat3 rotate;varying vec2 life;
      void main(){
        float age=fract(param.x+stamp*(1.3+param.y*.82)),fan=1.-exp(-age*4.61);
        vec3 drift=vec3(position.x*(.154+fan*param.y*.93), .099+sin(3.1416*age)*(.067+.224*param.y),.91+age*drive.x*(.17+.31*param.z));
        vec3 p=rotate*drift+car;
        vec4 q=viewMatrix*vec4(p,1.);
        life=vec2(drive.y*drive.z*(1.-age)*(1.-age)*(.17+.46*param.z),age);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(px*(.017+age*.041)*(.661+.49*position.y)/max(.6,-q.z),1.15,14.);
      }`,
    fragmentShader:`varying vec2 life;void main(){
      vec2 uv=(gl_PointCoord-.5)*vec2(.84,1.15);float r=length(uv);
      gl_FragColor=vec4(.716,.794,.901,life.x*(1.-smoothstep(.112,.475,r)));
    }`});
  const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=12;scene.add(o);
  return {car,rotate};
}
export function createEnvironment({THREE:T,scene,renderer,low,zone}){
  const rand=random(844421);
  // Each environment owns before rendering its ten resident chunks.
  windState.value=new T.Vector4();snowCamCell.value=new T.Vector3();weatherPlace.value=new T.Vector4();
  snowSpray.value=new T.Vector3();
  planeSnow(T,scene,rand,low);
  const crystals=stormFlakes(T,scene,low);
  const powder=spindrift(T,scene,rand,low);
  const spray=powderSpray(T,scene,rand,low),rot=new T.Matrix4(),roadMaterial=roadIce(T);
  const mod=(n,m)=>((n%m)+m)%m;
  return {roadMaterial,update({s,time,camera,origin,rider,speed,weight=1,headLamp,artLighting}){
    winterTime.value=time;
    winterProjection.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5;
    const wind=windField(s,time),weather=stormAscent(s,time);
    // Existing spatial fierce bands get the proven depth, not a new
    // whiteout schedule. Gallery and station lee remain locally dry.
    const exposed=s>1200?smooth(.19,.97,wind[4])*(1-.94*wind[5])*(1-wind[2]):0;
    const early=weather.force,regular=exposed*(.56+.44*wind[0]);
    if(regular>weather.force){weather.force=regular;weather.ridge=exposed*(.37+.34*wind[0]);}
    const burst=weather.force;
    ascentDrift.value=Math.min(1.,Math.max(early+.36*weather.second*weather.route,regular*.76));
    stormDepth.value=weather.ridge;
    if(weather.route>.001){
      wind[0]=Math.min(.995,wind[0]+weather.route*(.164+.548*burst)*(1-.82*weather.lee));
      wind[1]=wind[1]*(1-.57*weather.route)+.57*weather.route*weather.beat;
    }
    // Keep a real gust separate from coverage: even calm snow has flakes,
    // but they (and the wheel wake) must fully vanish at either handoff.
    const presence=clamp(weight,0,1);
    snowPresence.value=presence;
    windState.value.set(wind[0],wind[1],wind[2],wind[3]);
    snowCamCell.value.set(mod(camera.position.x+origin.x,58),mod(camera.position.y+origin.y,24),mod(camera.position.z+origin.z,72));
    weatherPlace.value.set(s,camera.position.x-rider.position.x,0,camera.position.z-rider.position.z);
    crystals({s,time,camera,origin,zone,presence,weather,headLamp,artLighting,speed,lookout:artLighting&&Math.abs(s-lookoutAt)<3?lookoutPath:null,projection:winterProjection.value});
    powder({s,time,camera,origin,rider,wind,presence});
    spray.car.value.copy(rider.position);rotationFor(rider,rot,spray.rotate.value);
    snowSpray.value.set(Math.min(speed,28),rider.visible?presence*(.52+.44*wind[0])*(1-.86*wind[2]):0,smooth(3,15,speed));
  }};
}
function rotationFor(o,a,b){a.makeRotationFromQuaternion(o.quaternion);b.setFromMatrix4(a);}


function fieldStation(T,group,a,ground,road,u,zone,rand,mode,sh){
  const width=zone.halfWidth;
  if(mode===2){
    // Guyed weather mast, wind profiler and a closed calibration cabinet.
    const x=-width-7.46,p=ground(u+1.6,x,-.21),at=(x,y,z)=>addAt(T,p,x,y,z);
    const oxidized=[.391,.435,.458],enamel=[.677,.682,.589],dark=[.262,.309,.375],mark=[.739,.353,.217];
    a.box(at(0,.194,0),4.37,.644,3.87,shade(iron,.93),0);
    a.box(at(0,.56,0),4.47,.16,4.13,snow,4);
    for(const [x,z] of [[-.83,.423],[.83,.423],[.83,-.413],[-.83,-.413]]){
      a.beam(at(x,.58,z),at(x*.313,8.89,z*.312),.092,.092,oxidized,5);
    }
    for(let y=.8,i=0;y<8.31;y+=.807,i++)for(const z of [-.413,.423]){
      const K=(1-.077*y),N=(1-.077*(y+.807));
      a.beam(at(-.83*K,y,z*K),at(.83*K,y,z*K),.086,.068,shade(oxidized,.8+.211*rand()),5);
      a.beam(at(i%2===1?.83*K:-.83*K,y,z*K),at(i%2===1?-.83*N:.83*N,y+.807,z*N),.065,.07,dark,5);
    }
    a.box(at(.11,9.031,.079),.513,.399,.479,mark,5);
    a.box(at(.11,9.667,.078),.227,.551,.259,[.986,.42,.217],6);
    a.beam(at(0,8.54,0),at(2.06,8.51,.086),.074,.075,oxidized,5);
    a.box(at(2.061,8.43,.078),.49,.334,.566,dark,5);
    for(let n=0;n<5;n++)a.beam(at(2.054,8.501+n*.061,-.14),at(2.066,8.501+n*.061,.299),.048,.048,enamel,5);
    for(let i=0;i<3;i++){
      const a0=(i+.27)*TAU/3,dx=Math.cos(a0)*5.4,dz=Math.sin(a0)*5.4;
      const q=ground(u+1.6-dz,x+dx,-.112);
      a.box(addAt(T,q,0,.097,0),.431,.314,.431,shade(oxidized,.68),0);
      a.beam(addAt(T,q,0,.29,0),at(0,6.21,0),.021,.031,dark,5);
    }
    a.box(at(2.24,1.201,2.1),1.437,1.552,.731,dark,5);
    a.box(at(2.24,1.238,2.471),1.362,1.482,.109,enamel,5);
    a.box(at(2.42,1.33,2.534),.362,.068,.077,mark,5);
    a.box(at(2.24,2.024,2.1),1.624,.169,.963,snow,4);
    for(let i=0;i<8;i++)a.beam(at(1.78,.733+i*.08,2.537),at(2.37,.733+i*.08,2.537),.026,.028,dark,5);
    for(let i=0;i<3;i++){
      a.box(at(3.677,.132+i*.231,3.28),1.071,.213,.83,shade(resin,.871),1);
      a.box(at(3.677,.244+i*.231,3.28),1.143,.056,.871,shade(snow,.892),4);
    }
    sign(T,group,at(2.23,1.655,2.548),['雪岭测候','LAST LOG / 17.21'],.991,.364,0,['#293540','#efdfb7','#b08956']);
    sh.push([u,x,3.3,4.41,.489,-.3]);
    sh.push([u-4.3,x-2.9,1.493,6.28,.397,-.49]);
  }else{
    // The barrier was swung clear before abandonment. Its gate rests along
    // the verge, never across the drivable width under either hinge.
    const x=width+2.89,p=ground(u+2.65,x,-.099),at=(x,y,z)=>addAt(T,p,x,y,z);
    const steel=[.343,.398,.453],paint=[.783,.303,.183],white=[.896,.901,.869],caution=[.973,.644,.294];
    a.box(at(0,-.28,0),1.39,.721,1.82,steel,0);
    a.box(at(0,.722,0),1.143,1.514,1.312,steel,5);
    a.box(at(0,.746,.669),1.021,1.331,.098,shade(steel,.738),5);
    a.box(at(0,1.482,0),1.423,.142,1.551,snow,4);
    a.box(at(.32,1.034,.743),.063,.293,.086,paint,5);
    for(let n=0;n<5;n++)a.box(at(-.141,.412+n*.079,.756),.449,.031,.046,shade(steel,.638),5);
    a.beam(at(.391,.24,0),at(.391,2.27,0),.157,.166,shade(steel,.938),5);
    a.box(at(.391,1.94,.009),.321,.331,.288,steel,5);
    a.box(at(.391,2.272,.009),.234,.262,.239,caution,6);
    // A raised, parked arm is still visible over the highway rail. It points
    // down the shoulder and has its own support foot; it never sweeps the lane.
    a.box(at(.15,1.43,.313),.461,.429,.496,steel,5);
    a.beam(at(.15,1.47,.313),at(.513,1.353,-6.31),.141,.153,steel,5);
    for(let n=0;n<=12;n++){
      const z=.265-n*.503,t=(.265-z)/6.44;
      a.beam(at(.15+t*.357,1.47-t*.116,z),at(.15+t*.357,1.47-t*.116,z-.491),
         .162,.154,n%2===0?white:paint,5);
    }
    const brace=ground(u+8.07,x+1.03,-.226);
    a.beam(brace,at(.66,1.385,-5.43),.101,.132,steel,5);
    // The lower warning gate reads at close range. In front of it, a stained
    // reflector panel gives the rider a physical landmark before the crest.
    const leadU=u-36,leadX=width+2.55,mark=ground(leadU,leadX,.0);
    const la=(side,y,z)=>addAt(T,mark,side,y,z);
    for(let side of [-1,1]){
      const q=ground(leadU,leadX+side*.54,-.19);
      a.beam(q,la(side*.54,3.061,.09),.101,.104,steel,5);
      a.box(la(side*.54,1.346,.099),.117,.411,.115,paint,5);
    }
    a.box(la(0,2.807,.065),1.823,1.051,.135,steel,5);
    a.quad(la(-.853,2.334,.14),la(.853,2.334,.14),la(.853,3.278,.14),la(-.853,3.278,.14),[.875,.628,.27],5);
    for(let j=-1;j<=1;j++){
      const x=j*.472;
      a.quad(la(x-.148,2.454,.144),la(x+.065,2.454,.144),la(x+.333,3.147,.144),la(x+.12,3.147,.144),[.27,.273,.263],5);
    }
    a.beam(la(-.85,3.308,.11),la(.86,3.308,.11),.146,.089,snow,4);
    // A split timber snowbreak sits off the gate line and catches scoured
    // snow on its windward cap, not across the high-visibility sign.
    for(const [du,dx] of [[-1.8,0],[1.35,.93],[5.17,2.42]]){
      const r0=ground(u+du,width+6.88+dx,-.189),r1=ground(u+du+2.84,width+7.79+dx,-.206);
      a.beam(r0,addAt(T,r0,0,2.61,0),.166,.152,shade(iron,.714),5);
      a.beam(r1,addAt(T,r1,0,2.56,0),.166,.152,shade(iron,.714),5);
      a.beam(addAt(T,r0,0,.57,0),addAt(T,r1,0,2.46,0),.109,.111,shade(resin,.774),1);
      for(let k=0;k<7;k++){
        const h=.646+k*.285;
        a.beam(addAt(T,r0,0,h,0),addAt(T,r1,0,h,0),.126,.148,shade(resin,.71+.077*((k*5)%4)),1);
      }
      a.beam(addAt(T,r0,0,2.484,0),addAt(T,r1,0,2.484,0),.144,.074,snow,4);
      sh.push([u+du+1.4,width+7.32+dx,1.13,2.05,.481,-.28]);
    }
    sh.push([leadU,leadX,.77,.68,.365,-.29]);
    for(let n=0;n<3;n++){
      const q=ground(u-4.98+n*1.14,x+(n%2===0?1.51:2.42),-.116);
      boulder(T,a,q,1.01,1.187,1.3,shade(slate,.84+.27*rand()),rand,crested);
    }
    const P=ground(u-3.9,x+.58,2.681);
    a.beam(addAt(T,P,-.541,-2.88,-.022),addAt(T,P,-.541,.131,-.022),.098,.092,steel,5);
    a.beam(addAt(T,P,.541,-2.88,-.022),addAt(T,P,.541,.131,-.022),.098,.092,steel,5);
    sign(T,group,P,['雪崩警戒','GATE OUT OF SERVICE'],2.463,1.011,0,['#51372c','#f8e7bd','#dcad51']);
    sh.push([u,x,.879,2.815,.518,-.31]);
  }
}


// Query the existing rendered banks and road mesh. The cached per-tile
// closure owns no new terrain mesh or shading and becomes free with the tile.
function windFloor(ground,asphalt){
  const a=asphalt?.geometry.attributes.position.array;
  if(!a)return null;
  let cols=1;
  while(cols*3<a.length&&a[cols*3+2]===a[2])cols++;
  const stride=cols*3,last=a.length/stride-1,step=-a[stride+2]-(-a[2]);
  return (x,z)=>{
    const u=-z,raw=(u+a[2])/step;
    if(raw<-.001||raw>last+.001)return null;
    const row=Math.min(last-1,Math.max(0,Math.floor(raw)));
    const f=clamp(raw-row,0,1),A=row*stride,B=A+stride;
    const blend=(i)=>a[A+i]+(a[B+i]-a[A+i])*f;
    const L=blend(0),R=blend(stride-3),middle=(L+R)*.5;
    const off=x-middle;
    let y=ground.sampleLocal(x,z,off<0?-1:1);
    if(x>=L-1e-4&&x<=R+1e-4){
      const cell=clamp((x-L)/(R-L)*(cols-1),0,cols-1);
      const c=Math.min(cols-2,Math.floor(cell));
      const k=3*c+1,across=cell-c;
      // Identical diagonal as compiled asphalt. The coarse no-paint road
      // shape is already crowned in these vertices.
      const floor=across<f
        ? a[A+k]+(a[B+k]-a[A+k])*f+(a[B+k+3]-a[B+k])*across
        : a[A+k]+(a[B+k+3]-a[A+k+3])*f+(a[A+k+3]-a[A+k])*across;
      y=Math.max(y,floor);
    }
    return Number.isFinite(y)?[y,off]:null;
  };
}

function spindrift(T,scene,rand,low){
  const g=new T.BufferGeometry(),attrs=[],uv=[],ids=[],seeds=[],dust=low?20:44,cols=3;
  const position=new Float32Array(dust*cols*6),cover=new Float32Array(dust*cols*2);
  const positionBuffer=new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage);
  const coverBuffer=new T.BufferAttribute(cover,1).setUsage(T.DynamicDrawUsage);
  const mod=(v,n)=>((v%n)+n)%n;
  for(let i=0;i<dust;i++){
    // Preserve original seeded draws: airborne flakes and tyre-spray stay
    // exact, including their distribution and useful quiet contrast.
    const a=rand()*74,b=rand()*65,h=rand(),r=rand(),span=2.31+3.516*rand(),height=.171+.249*rand();
    seeds.push({a,b,h,r,span,height});
    for(let j=0;j<cols;j++){
      const x=2*j/(cols-1)-1,k=i*cols*2+j*2;
      for(const y of [-1,1]){uv.push(x,y);attrs.push(r,span,height,h);}
      if(j)ids.push(k-2,k,k+1,k-2,k+1,k-1);
    }
  }
  g.setAttribute('position',positionBuffer);g.setAttribute('cover',coverBuffer);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('shape',new T.Float32BufferAttribute(attrs,4));g.setIndex(ids);
  const m=new T.ShaderMaterial({depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{stamp:winterTime,storm:windState,presence:snowPresence,ascent:ascentDrift},
    vertexShader:`
      attribute vec4 shape;attribute float cover;uniform float stamp,ascent;uniform vec4 storm;
      varying vec2 tc; varying vec3 air;
      void main(){
        vec3 p=position;
        p.y+=(.102+.22*ascent)*sin(stamp*1.48+shape.x*43.+uv.x*2.67)*(.67+.33*(1.-abs(uv.x)));
        vec4 r=viewMatrix*vec4(p,1.);
        float range=smoothstep(3.6,10.,-r.z)*(1.-smoothstep(37.,57.,-r.z));
        float speed=clamp(storm.x*.71+storm.y*.49,0.,1.);
        tc=uv;air=vec3(range*smoothstep(.39,.91,storm.x)*(1.-cover),shape.x,speed);
        gl_Position=projectionMatrix*r;
      }`,
    fragmentShader:`${elevationArt}
      varying vec2 tc; varying vec3 air;uniform float stamp,presence,ascent;
      void main(){
        float lean=tc.y-.225*sin(tc.x*2.9-stamp*.73+air.y*18.);
        float breakup=fb(vec2(tc.x*2.52-stamp*.593,lean*2.74)+vec2(air.y*54.,air.y*39.));
        float silhouette=(1.-smoothstep(.123,1.12,length(vec2(tc.x*.91,lean*1.39))));
        // A strand thins at both extent edges and splits into moving
        // tufts instead of reading as a straight stripe painted across ice.
        float ends=(1.-smoothstep(.58,1.,abs(tc.x)))*(1.-smoothstep(.58,1.,abs(tc.y)));
        float gaps=n(vec2(tc.x*3.68-stamp*.414,lean*1.88)+vec2(air.y*87.,air.y*21.));
        float filament=smoothstep(.323,.714,breakup)*(.42+.58*smoothstep(.296,.644,gaps));
        float a=air.x*silhouette*filament*ends*(.226+.315*air.z+.328*ascent);
        gl_FragColor=vec4(.917,.954,1.,presence*a);
      }`});
  const o=new T.Mesh(g,m);o.name='surface-spindrift-strips';o.frustumCulled=false;
  o.renderOrder=11;o.visible=false;scene.add(o);
  const tiles=[];
  const sample=(x,z)=>{
    for(const node of tiles){
      const u=z-node.position.z;
      if(u<=.027&&u>=-384.028) {
        const q=node.userData.windFloor(x-node.position.x,u);
        if(q)return [q[0]+node.position.y,q[1]];
      }
    }
    return null;
  };
  const mask=(d,x)=>{
    const cover=(smooth(7951,7955,d)*(1-smooth(7996,8000,d))+
                 smooth(75834,75838,d)*(1-smooth(75879,75883,d)));
    return .993*cover*(1-smooth(3.85,7.01,Math.abs(x)));
  };
  return ({s,time,camera,origin,rider,wind,presence})=>{
    o.visible=presence>.002&&wind[0]>.39;
    if(!o.visible){tiles.length=0;return;}
    const cx=camera.position.x,cz=camera.position.z,wx=cx+origin.x,wz=cz+origin.z;
    const localZero=s+rider.position.z,timeStep=time,windX=.845+.155*wind[1]+.18*ascentDrift.value;
    tiles.length=0;
    for(const n of scene.children){
      const diff=n.position.z-cz;
      if(diff>=-68&&diff<=399&&n.userData.windFloor)tiles.push(n);
    }
    if(!tiles.length){o.visible=false;return;}
    for(let i=0;i<dust;i++){
      const a=seeds[i];
      // A strip wraps only its own 74x65m period; neither the camera nor a
      // rebased origin may cause a simultaneous unrelated phase jump.
      const x=cx+mod(a.a+timeStep*(2.9+1.59*a.r)-wx,74)-37;
      const z=cz+mod(a.b+timeStep*(.41+.327*a.r)-wz,65)-59;
      const fade=(1-smooth(21,34,Math.abs(x-cx)))*smooth(1.5,8,cz-z)*(1-smooth(46,57,cz-z));
      const adv=(.096+.063*a.r)*a.span;
      let last=null;
      for(let j=0;j<cols;j++){
        const t=2*j/(cols-1)-1,xx=x+t*a.span*windX,zz=z+t*adv*.72;
        const p=(fade>.005)?sample(xx,zz):null;
        const floor=p?.[0]??last?.[0]??camera.position.y-1.1;
        last=p;
        const q=2*(i*cols+j),above=.122+.339*a.h+.125*(1-t*t)+.207*ascentDrift.value;
        const fadeY=(.154+.602*wind[1]+.74*ascentDrift.value)*a.height;
        const shelter=p?mask(localZero-zz,p[1]):1;
        for(let k=0;k<2;k++){
          const v=(q+k)*3;
          position[v]=xx;
          position[v+1]=floor+above+(k===0?-fadeY:fadeY);
          position[v+2]=zz+.115*(k-.5);
          cover[q+k]=1-fade*(1-shelter);
        }
      }
    }
    positionBuffer.needsUpdate=true;coverBuffer.needsUpdate=true;
  };
}


function tunnelBench(T,a,group,ground,u,w){
  // Shelf stored beside the inner wall, never projected over the edge line.
  const p=ground(u,-w-.972,-.064),at=(x,y,z)=>addAt(T,p,x,y,z);
  const c=[.356,.391,.421],rubber=[.249,.269,.291],rusty=[.59,.298,.196],oldwhite=[.699,.695,.634];
  a.box(at(0,.401,.021),.429,.817,1.74,c,5);
  a.box(at(0,.819,.018),.452,.092,1.89,shade(c,.79),5);
  for(let i=0;i<2;i++){
    a.box(at(.238,.492-i*.282,.049),.048,.202,1.188,shade(c,.861),5);
    a.box(at(.27,.484-i*.279,.048),.046,.066,.24,rubber,5);
  }
  a.box(at(-.038,1.029,-.608),.325,.315,.447,rusty,5);
  a.beam(at(-.016,1.181,-.75),at(-.016,1.181,-.481),.038,.048,rubber,5);
  a.box(at(-.025,1.012,.452),.311,.239,.477,oldwhite,5);
  a.box(at(.153,1.027,.454),.031,.071,.304,shade(oldwhite,.78),5);
  for(let i=0;i<3;i++){
    const p=ground(u+2.55+i*.42,-w-1.654,-.191);
    a.beam(p,addAt(T,p,.03,.701+i*.093,-.018),.067,.066,c,5);
    a.box(addAt(T,p,.032,.637+i*.094,-.017),.076,.173,.077,shade(rusty,.85),5);
  }
  const q=at(.024,1.541,1.079);
  sign(T,group,q,['防雪廊检修','SERVICE ONLY'],.711,.308,0,['#373e43','#e5dfbc','#ae905d']);
}

