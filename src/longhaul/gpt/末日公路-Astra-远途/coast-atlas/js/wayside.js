import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import { center, surface, farmland, random, sin, cos, roll, air, noise, clock, origin } from './world.js';

// One indexed mesh per stretch. Keep the silhouette and even the smallest details
// together: passing an LOD boundary must never replace a tree with another tree.
const material = new THREE.ShaderMaterial({
  vertexColors:true, side:THREE.DoubleSide, uniforms:{elapsed:clock,origin},
  vertexShader:`
    varying vec3 dye,p,soft;
    varying float type;
    attribute float kind;
    attribute vec2 hub;
    uniform float elapsed,origin;
    void main(){
      type=kind; p=(modelMatrix*vec4(position,1.)).xyz; dye=color; soft=normal;
      if(kind>7.5){
        float a=.41*elapsed+hub.x*.147;
        p.xy=hub+mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy-hub);
      }
      if(kind==1.) p.x+=.045*sin((p.z-origin)*.78+elapsed*2.+p.y)*sin(p.y*1.3+elapsed);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`${air} ${noise}
    varying vec3 dye,p,soft; varying float type; uniform float origin;
    void main(){
      float range=distance(cameraPosition,p);
      if(type>5.5 && type<6.5 && range>64. && smoothstep(64.,98.,range)>hash(floor(gl_FragCoord.xy))) discard;
      if(range>295. && smoothstep(295.,412.,range)>hash(floor(gl_FragCoord.xy))) discard;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      if(type>.5 && type<2.5){
        vec3 avg=normalize(soft+vec3(.00001));
        n=normalize(mix(n,avg*sign(dot(n,avg)),type<1.5?.937:.73));
      }
      vec2 uv=vec2(p.x+.54*(p.z-origin),p.y+(p.z-origin)*.24);
      float wash=noiseAt(uv*3.)*.62+.38*noiseAt(uv*13.);
      float lit=dot(n,vec3(.72,.62,-.31))+.48*(wash-.46);
      float light=.4*smoothstep(-.3,.27,lit)+.6*smoothstep(.16,.31,lit);
      vec3 tint=mix(dye*vec3(.33,.37,.56)+vec3(.043,.061,.162),dye*vec3(1.08,1.,.88),light);
      if(type>.5 && type<1.5){
        vec2 st=vec2(p.x-.52*p.y+(p.z-origin)*.22,p.y-(p.z-origin)*.67)*vec2(4.2,5.9);
        float clump=noiseAt(st*.51+wash*.49);
        float leaf=noiseAt(st*2.72+clump*2.);
        float fidelity=1.-smoothstep(.68,2.76,length(fwidth(st)));
        float dapples=(clump-.5)*.65+(wash-.46)*.75+(leaf-.5)*.57*fidelity;
        float luminous=dot(n,normalize(vec3(.73,.71,-.34)))+.32*n.y+dapples;
        vec3 under=vec3(.057,.113,.155)+dye*vec3(.145,.148,.265);
        vec3 litLeaf=dye*vec3(1.09,1.12,.727)+vec3(.138,.073,.016);
        tint=mix(under,dye*vec3(.51,.68,.66)+vec3(.026,.043,.069),smoothstep(-.48,.35,luminous));
        tint=mix(tint,litLeaf,smoothstep(.24,.92,luminous));
        tint+=vec3(.226,.18,.068)*smoothstep(.79,1.26,luminous)*smoothstep(.28,.82,leaf);
        tint*=.89+.19*clump+.23*(leaf-.43)*fidelity;
        tint+=vec3(.17,.134,.051)*smoothstep(.54,.87,leaf)*smoothstep(.19,.89,n.x)*fidelity;
      }else if(type>5.5 && type<6.5){
        // New leaves catch the sun even on the unlit side of the crown.
        tint=dye*mix(vec3(.64,.76,.79),vec3(1.16,1.04,.78),light)+vec3(.03,.032,.043);
      }else if(type>6.5 && type<7.5){
        vec2 q=vec2(p.x+.43*(p.z-origin),p.y);
        float stone=grain(q*vec2(7.,26.));
        float faceLight=smoothstep(-.6,.8,lit+.4*(stone-.53));
        tint=mix(dye*vec3(.385,.407,.574),dye*vec3(1.23,1.151,1.013),faceLight);
        tint*=.727+.478*stone+.13*wash;
        float moss=smoothstep(.59,.79,stone*.55+wash*.45+.18*max(n.y,0.));
        tint=mix(tint,vec3(.382,.482,.107)*(.41+.71*faceLight),moss);
      }else if(type>7.5){
        tint=mix(tint,dye,.45);
      }else if(type>4.5){
        tint=dye*(.83+.34*light);
      }else if(type==4.){
        // Shutter slats, flaking limewash and the shadow below a projecting eave.
        tint*=.864+.18*wash+.059*sin(uv.y*59.);
      }else if(type==2.){
        vec2 q=vec2(p.x*.72+(p.z-origin)*.83,p.y);
        float grainy=grain(q*vec2(6.,18.));
        float vein=fract(q.y*4.62+q.x*.876+grainy*.73);
        float rockLight=smoothstep(-.6,1.,lit+.5*(grainy-.5));
        tint=mix(vec3(.156,.167,.252),dye*vec3(1.26,1.16,1.09),rockLight);
        tint*=.696+.506*grainy-.143*(1.-smoothstep(.0,.115,vein));
        float lichens=smoothstep(.51,.81,grainy+.37*n.y+.24*(wash-.5));
        tint=mix(tint,mix(vec3(.149,.218,.103),vec3(.66,.67,.248),rockLight),lichens*.81);
      }else if(type==3.){
        vec2 roof=vec2(p.x+.87*(p.z-origin),p.y)*vec2(5.7,6.3);
        roof.x+=.5*mod(floor(roof.y),2.);
        float seam=min(fract(roof.x),fract(roof.y));
        float level=1.-smoothstep(.64,2.6,length(fwidth(roof)));
        tint*=(.832+.268*wash)*(1.+level*(.15*sin(6.28*roof.x)-.27*(1.-smoothstep(.0,.11,seam))));
      }
      gl_FragColor=vec4(atmosphere(tint,range),1.);
    }`
});
const ground=(x,d)=>[center(d)+x,surface(x,d),-d];
const shift=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const bark=[.40,.258,.154], cream=[.98,.858,.623], blue=[.13,.18,.33];
const brass=[.95,.633,.19], slate=[.545,.499,.438];

// Share the placement plan between the ground lighting and the mesh builder.
// Neither the positions nor the species depend on the mobile detail setting.
function grovePlan(index){
  const start=index*48, rnd=random(13289+index*761981);
  const field=farmland(start+24), side=roll(start+24,93,99)>0?1:-1;
  const grove=roll(start+24,125,45);
  const plan=[];
  const put=(x,d,h,kind,r)=>plan.push({x,d,h,kind,r});
  if(field>.51 || grove>.07){
    const edge=side*(8+rnd()*6);
    for(let j=0;j<4+field*7;j++){
      const d=start+rnd()*48,x=edge+side*rnd()*12,h=3.2+rnd()*6;
      if((d>14 || d< -25) && surface(x,d)>1)put(x,d,h,grove>.19?'pine':'oak',h*(grove>.19?.29:.51));
    }
  }
  if(field>.86 && rnd()<.68){
    for(let j=0;j<3;j++){
      const x=-side*(11+rnd()*6),d=start+8+j*14;
      put(x,d,1.8+rnd()*.91,'cottage',4.1);
      put(x-side*3.9,d+3.4,4.7+rnd()*3,'cypress',1.53);
      if(j!==1)put(x-side*5.6,d+2.3,3.9+rnd()*2,'cypress',1.43);
    }
  }
  // Small groups of wind-shaped shrubs on the seaward flank and tall pines on
  // the sheltered side. Leave gaps for unobstructed glimpses of the bay.
  const belt=roll(start,98,777);
  if(belt>-.5 || index===0){
    const b=index===0?-1:(rnd()<.61?-1:1);
    const focus=start+8+rnd()*31;
    for(let j=0;j<6;j++){
      const x=b*(6.7+rnd()*7.1),d=focus-4+rnd()*11,h=2.22+rnd()*2.9;
      if(d>19 || d< -25)put(x,d,h,'oak',h*.5);
    }
  }
  for(let j=0;j<7;j++){
    const d=start+2+rnd()*44,x=(rnd()<.5?1:-1)*(3+rnd()*6.4);
    const h=.4+rnd()**1.65*Math.min(1.73,Math.abs(x)-2.52);
    put(x,d,h,'stone',h*1.48);
  }
  return plan;
}
export function groundLight(index,geometry){
  const {position,uv}=geometry.attributes;
  const shade=new Float32Array(position.count).fill(1);
  const rowSize=65;
  for(const tile of [index-1,index,index+1])for(const obj of grovePlan(tile)){
    const radius=obj.r,offset=Math.min(obj.h*.52,radius);
    const east=center(obj.d)+obj.x-offset;
    const along=obj.d-offset*.59;
    const first=Math.max(0,Math.floor(along-2*radius-index*48));
    const end=Math.min(48,Math.ceil(along+2*radius-index*48));
    for(let j=first*rowSize;j<(end+1)*rowSize;j++){
      const x=(position.getX(j)-east)/radius,d=(uv.getY(j)-along)/radius;
      const shadeAt=Math.max(0,1-(x*x*.72+d*d-.41*x*d)*.69);
      shade[j]=Math.min(shade[j],1-shadeAt*shadeAt*.65);
    }
  }
  geometry.setAttribute('occlusion',new THREE.BufferAttribute(shade,1));
}

export function* wayside(index,low){
  const start=index*48, rng=random(758835+index*9211), foliage=random(index*7241+557);
  const pos=[],colors=[],types=[],indices=[],fineIndices=[];
  // Ornament uses its own stream; it must never move an existing roadside tree.
  const detail=random(118189+index*84481);
  let sails=null;
  function vert(p,c,k,tone=1){
    const j=types.length;
    pos.push(p[0],p[1],p[2]+start);types.push(k);colors.push(c[0]*tone,c[1]*tone,c[2]*tone);
    return j;
  }
  function quad(a,b,c,d,col,k=0) {
    const i=vert(a,col,k);vert(b,col,k);vert(c,col,k);vert(d,col,k);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Uneven cross sections give each boulder, crown and trunk its own outline.
  function rings(o,profile,n,col,k,rough=.08,aspect=1,tilt=0) {
    const seed=rng()*6.28;
    for(let j=0;j<profile.length;j++){
      const [h,r,dx=0]=profile[j], base=types.length;
      for(let i=0;i<n;i++){
        const a=i*6.2831853/n+tilt*j;
        const size=r*(1+rough*(.57*sin(3*a+seed)+rng()-.5));
        vert(shift(o,dx+size*cos(a),h+r*rough*(rng()-.5),size*aspect*sin(a)),col,k,
          (k===1?.55+.55*j/(profile.length-1):1)*(.94+.12*rng()));
        if(j){
          const l=base+i,b=base+(i+1)%n;
          indices.push(l-n,l,b,b,b-n,l-n);
        }
      }
    }
  }
  function pole(a,b,r,c=bark){
    const v=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=new THREE.Vector3().crossVectors(v,Math.abs(v.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize();
    const w=new THREE.Vector3().crossVectors(u,v),base=types.length;
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3,x=r*cos(t),y=r*sin(t);
      for(const p of [a,b])vert(shift(p,u.x*x+w.x*y,u.y*x+w.y*y,u.z*x+w.z*y),c,0);
      let j=base+i*2,l=base+(i+1)%6*2;
      indices.push(j,j+1,l+1,l+1,l,j);
    }
  }
  // Hand-laid shale, split along bedding planes. Bevels catch the low light;
  // each wedge has an independent amount of erosion at its four corners.
  function shale(o,a,b,h,az,lean,col,k=7){
    const face=[[-.79,-1],[.77,-1],[1,-.64],[1,.69],[.72,1],[-.75,1],[-1,.68],[-1,-.67]];
    const seed=face.map(()=>detail());
    const layer=[[.85,-.58,.68],[1,-.27,.88],[.97,.29,1],[.78,.49,1.13]];
    let base=types.length;
    for(let j=0;j<4;j++){
      const [s,y,tone]=layer[j],row=types.length;
      for(let i=0;i<8;i++){
        const size=s*(.904+.113*seed[i]+.067*detail());
        const [u,v]=face[i],x=a*(size*u+lean*y),z=b*v*size;
        const dy=h*(y+.108*(seed[i]-.5)+.078*(detail()-.5)+.073*u);
        vert(shift(o,cos(az)*x-sin(az)*z,dy,sin(az)*x+cos(az)*z),col,k,tone*(.97+.078*detail()));
        if(j){
          const ix=row+i, next=row+(i+1)%8;
          indices.push(ix-8,ix,next,next,next-8,ix-8);
        }
      }
    }
    for(let i=1;i<7;i++)indices.push(base+24,base+24+i+1,base+24+i);
  }
  // A few individual twigs around a solid shaded core read as fine foliage
  // at grazing angles. Their silhouette remains stable over the entire tile.
  function sprig(o,a,r,rise,col,n=5){
    const at=(u,v,y)=>shift(o,r*(u*cos(a)-v*sin(a)),r*y,r*(u*sin(a)+v*cos(a)));
    const stem=types.length;
    for(const p of [at(-.15,-.026,-.15*rise),at(-.15,.021,-.15*rise),at(.954,.008,.954*rise),at(.954,-.008,.954*rise)])vert(p,col,6);
    fineIndices.push(stem,stem+1,stem+2,stem,stem+2,stem+3);
    for(let j=0;j<n;j++){
      const t=(j+1)/n, k=j%2===0?1:-1;
      const width=.167+.129*detail(),base=at(t*.68,0,rise*t*.68),end=at(t+.12,k*width,rise*t+.066*detail());
      const mid=at(t*.79+.09,k*width*.714,rise*t+.063);
      const row=types.length;
      vert(base,col,6,.69);vert(mid,col,6,.93);vert(end,col,6,1.17);
      vert(at(.76*t+.13,k*width*.28,rise*t-.008),col,6,.87);
      fineIndices.push(row,row+1,row+2,row,row+2,row+3);
    }
  }
  function rock(o,s){
    const w=s*(.76+rng()*.59);
    // Windworn, low outcrops, with parallel smaller flakes near the soil.
    const pitch=foliage()*.38-.19;
    if(s>.62){
      const a=detail()*3.14;
      for(let j=0;j<4;j++){
        const r=(.52+.25*detail())*w;
        const axis=a+(j-1)*.39;
        const off=shift(o,(.75+.18*detail())*w*cos(axis),s*(.09+j*.027),.85*w*sin(axis));
        shale(off,r*.59,r*.82,s*(.27+.27*detail()),a,.37,[.567,.532,.481],2);
      }
    }
    rings(o,[[-s,w*.82],[0,w],[s*.22,w*.91,s*pitch],
      [s*.42,w*.73,s*.08],[s*.61,w*.53,s*.19],[s*.69,w*.38,s*.24],[s*.72,.003,s*.27]],
      11,slate,2,.244,.66+rng()*.67,.117);
    for(let i=0;i<3;i++){
      const a=foliage()*6.28, r=w*(.26+.26*foliage());
      const pt=shift(o,w*.81*cos(a),-.04,w*.76*sin(a));
      rings(pt,[[-s,r],[r*.14,r],[r*.63,r*.79],[r*.85,r*.31],[r*.9,0]],7,slate,2,.26,.73,.072);
    }
  }
  // Clusters of tipped leaves break up the outline. The normal of each
  // small spray is bent outwards along the branch rather than up the trunk.
  function spray(o,r,h,col,count){
    const spin=foliage()*6.28;
    for(let i=0;i<count;i++){
      const a=spin+2.39996*i, y=foliage()*1.41-.49;
      const k=Math.sqrt(1-y*y),x=cos(a),z=sin(a);
      const m=shift(o,k*r*x,y*h,k*r*z), size=(.131+foliage()*.236)*r;
      const at=(u,v,w)=>shift(m,size*(u*z+w*x),size*v,size*(w*z-u*x));
      const tint=col.map(c=>c*(.92+.29*foliage()+y*.12));
      const origin=at(0,-.41,-.6),top=at(.04,.68,.23);
      for(const side of [-1,1]){
        const mid=at(.39*side,.19,.38);
        quad(origin,at(.75*side,-.09,-.19),at(.91*side,.34,.32),mid,tint,1);
        quad(origin,mid,at(.31*side,.38,.98),top,tint,1);
      }
    }
  }
  function crown(o,r,h,col){
    rings(o,[[-h*.61,0],[-h*.34,r*.71],[0,r],[h*.35,r*.78,r*.1],[h*.62,0,r*.2]],10,col,1,.265,.89,.18);
    if(r>.27)spray(o,r*.92,h*.535,col,low?9:17);
  }
  function tree(o,h,kind){
    const drift=h*(rng()-.21)*.137;
    rings(o,[[-h*.4,h*.071],[h*.19,h*.036,drift*.32],[h*.52,h*.022,drift],[h*.94,.01,drift*1.26]],7,bark,0,.26);
    if(h>3.2){
      // Roots and low limbs disappear into the soil, not into a flat cut.
      for(let j=0;j<5;j++){
        const az=j*1.256+.31*detail();
        pole(shift(o,0,h*.143,0),shift(o,.103*h*cos(az),-.13*h,.103*h*sin(az)),h*.026,[.327,.205,.119]);
      }
    }
    if(kind==='cypress'){
      for(let i=0;i<(low?18:34);i++){
        const a=i*2.4,t=.22+.736*detail(),r=.29+.29*sin((t-.16)*3.31);
        sprig(shift(o,.28*t+r*cos(a),h*t,r*sin(a)),a,.23+.19*detail(),1.06,[.237,.381,.136],4);
      }
      rings(o,[[h*.1,0],[h*.22,.51],[h*.5,.71,.06],[h*.82,.41,.17],[h,.01,.32]],10,[.142,.281,.103],1,.23,.96,.46);
      return;
    }
    if(kind==='pine'){
      const width=h*(.152+rng()*.096);
      // Slender core with individually drooping, staggered whorls of needles.
      rings(o,[[h*.23,0],[h*.33,width*.68,drift*.41],[h*.7,width*.43,drift],[h*1.05,0,drift*1.3]],9,[.131,.253,.128],1,.33);
      for(let i=0;i<(low?23:38);i++){
        const t=i/(low?23:38), a=i*2.4+.34*rng(), r=width*(1.05-.82*t)*(.69+rng()*.45);
        const base=shift(o,drift*(.53+.77*t),h*(.249+.728*t),0);
        const tinge=[.098+.137*t,.224+.165*t,.126+.025*t];
        const pt=(u,v,b)=>shift(base,r*(u*cos(a)-v*sin(a)),r*(b-.3*u+.127*sin(u*6)),r*(u*sin(a)+v*cos(a)));
        const l=pt(.58,-.31,0),right=pt(.51,.31,0),high=pt(.51,.012,.35),tip=pt(1.09,0,.024),root=pt(0,0,.104);
        quad(root,l,tip,high,tinge,1);quad(root,high,tip,right,tinge,1);
        if(!low || i%2===0){
          for(const side of [-1,1]){
            const b=pt(.82,.181*side,-.17);
            sprig(b,a+side*.67,r*.48,-.14,[.233+.13*t,.411+.08*t,.161],6);
          }
        }
        for(const f of [-1,1])quad(pt(.22,.15*f,.042),pt(.58,.43*f,-.114),pt(.91,.21*f,-.096),high,tinge,1);
      }
    }else{
      const col=[.192+rng()*.157,.334+rng()*.134,.078+rng()*.061];
      for(let i=0;i<6;i++){
        const a=i*2.399,r=h*(.15+rng()*.077);
        const end=shift(o,drift+cos(a)*r,h*(.46+i*.065),sin(a)*r);
        const joint=shift(o,drift*.73+cos(a)*r*.63,h*(.34+i*.059),sin(a)*r*.48);
        pole(shift(o,drift*.5,h*(.226+.055*i),0),joint,h*.022);
        pole(joint,end,h*.014);
        crown(end,1.14*r,1.64*r,col);
        const lobes=low?3:6;
        for(let j=0;j<lobes;j++){
          const u=j*6.283/lobes+a;
          const b=shift(end,.84*r*cos(u),r*(rng()*.72-.16),.7*r*sin(u));
          rings(b,[[-r*.45,0],[0,r*.55],[r*.36,r*.48],[r*.57,r*.27],[r*.65,.01]],7,[col[0]+.056,col[1]+.056,col[2]],1,.27,.91,.16);
          spray(b,r*.49,r*.58,col,low?3:6);
          const toward=u+(detail()-.5)*.83;
          const leaf=[col[0]+.12,col[1]+.14,col[2]+.042];
          for(let k=0;k<(low?1:3);k++){
            const az=toward+(k-1)*.984;
            sprig(shift(b,r*.26*cos(az),r*(.081+.21*detail()),r*.26*sin(az)),az,r*(.25+.18*detail()),detail()*.71,leaf);
          }
        }
      }
    }
  }
  function cottage(o,s){
    const angle=(rng()-.5)*.81;
    const family=start<4080?0:1+Math.abs(Math.floor(o[0]*47-o[2]*13))%4;
    // No random draws from the grove stream: roof changes must not move
    // the trees, fences, field lighting or hero bike on an adjacent tile.
    const pt=(x,y,z)=>shift(o,s*(x*cos(angle)-z*sin(angle)),s*y,s*(z*cos(angle)+x*sin(angle)));
    // Site the front door relative to the terrain at the step, not at the
    // foundation centre. The uphill edge used to bury the lower door.
    const doorstep=pt(0,0,1.32),d0=-doorstep[2];
    const arrival=surface(doorstep[0]-center(d0),d0);
    o[1]+=Math.max(.078,Math.min(s*.52,arrival-o[1]+.045));
    const shutter=rng()<.5?[.18,.37,.365]:[.33,.367,.51];
    const tile=[.69+rng()*.23,.245+rng()*.13,.109];
    for(const f of [-1,1]){
      for(let i=0;i<=8;i++){
        const v=-1+i*.25;
        pole(pt(f*1.13,.94,v),pt(f*.78,.83,v),s*.024,bark);
      }
      quad(pt(-1,-1.9,f),pt(1,-1.9,f),pt(1,1,f),pt(-1,1,f),cream);
      quad(pt(-1,1,f),pt(1,1,f),pt(0,1.69,f),pt(0,1.69,f),cream);
      quad(pt(f,-1.9,-1),pt(f,-1.9,1),pt(f,1,1),pt(f,1,-1),cream);
      quad(pt(0,1.72,-1.14),pt(f*1.14,.94,-1.14),pt(f*1.14,.94,1.14),pt(0,1.72,1.14),tile,3);
      quad(pt(f*1.14,.94,-1.14),pt(f*1.14,.94,1.14),pt(f*1.14,.86,1.14),pt(f*1.14,.86,-1.14),bark);
      quad(pt(-1,-1.64,f*1.009),pt(1,-1.64,f*1.009),pt(1,.231,f*1.009),pt(-1,.231,f*1.009),slate,2);
      pole(pt(f*1.14,.92,1.14),pt(0,1.71,1.14),s*.039,bark);
      for(const x of [-.61,.61]){
        quad(pt(x-.12,.35,1.01),pt(x+.12,.35,1.01),pt(x+.12,.74,1.01),pt(x-.12,.74,1.01),blue);
        quad(pt(f*1.01,.35,x-.12),pt(f*1.01,.35,x+.12),pt(f*1.01,.74,x+.12),pt(f*1.01,.74,x-.12),blue);
        for(const e of [-1,1]){
          quad(pt(x+e*.132,.335,1.02),pt(x+e*.235,.335,1.02),pt(x+e*.235,.748,1.02),pt(x+e*.132,.748,1.02),shutter);
          pole(pt(f*1.022,.35,x+e*.14),pt(f*1.022,.76,x+e*.14),s*.022,bark);
        }
        pole(pt(x,.35,1.024),pt(x,.73,1.024),s*.012,cream);
        pole(pt(x-.128,.613,1.024),pt(x+.128,.613,1.024),s*.014,cream);
        pole(pt(x-.17,.33,1.03),pt(x+.17,.33,1.03),.05,cream);
      }
    }
    pole(pt(0,1.71,1.15),pt(0,1.71,-1.15),.062,tile);
    // Projecting doorstep, porch supports and window boxes.
    for(const f of [-1,1]){
      const x=f*.601;
      quad(pt(x-.23,.222,1.134),pt(x+.23,.222,1.134),pt(x+.23,.338,1.134),pt(x-.23,.338,1.134),bark);
      for(let j=0;j<6;j++){
        const pos=pt(x-.19+j*.071,.34,1.092);
        crown(pos,.123,.184,[.261,.46,.136]);
        rings(shift(pos,0,.085,.024),[[-.041,.013],[0,.056],[.036,0]],5,j%2===0?[.966,.36,.19]:[1,.769,.23],5);
      }
    }
    quad(pt(-.17,-.55,1.02),pt(.17,-.55,1.02),pt(.17,.74,1.02),pt(-.17,.74,1.02),bark);
    for(const side of [-1,1]){
      pole(pt(side,-.5,1.01),pt(side,1,1.01),s*.042,bark);
      pole(pt(side*1.12,.912,-1.14),pt(side*1.12,.912,1.14),s*.044,bark);
      pole(pt(side*.235,-.45,1.38),pt(side*.235,.78,1.38),s*.023,bark);
    }
    quad(pt(-.37,.91,1),pt(.37,.91,1),pt(.37,.761,1.47),pt(-.37,.761,1.47),tile,3);
    rings(pt(0,1.254,1.029),[[0,s*.087],[.12*s,s*.087]],8,blue,0,0);
    rings(pt(.54,1,-.39),[[0,s*.144],[s*.84,s*.144],[.85*s,s*.194],[.97*s,s*.194]],4,cream,0,0);
    const trim=[.927,.777,.524],oak=[.348,.203,.104];
    if(family){
      const f=o[0]>center(-o[2])?-1:1;
      const side=(u,y,z)=>pt(f*u,y,z);
      if(family===1||family===4){
        // Timber loggia, full wraparound fascia, fired-tile canopy and
        // stepped stone footing. The outside posts sample individual feet.
        const front=family===4?1.18:.84;
        quad(side(.94,.871,-1.07),side(.94,.871,front),side(1.714,.656,front),side(1.714,.656,-1.07),tile,3);
        pole(side(1.669,.633,-1.103),side(1.669,.633,front+.03),.083,oak);
        for(const z of [-.96,-.36,.25,front-.055]){
          const a=side(1.606,.642,z),d=-a[2];
          const y=Math.min(a[1]-.56,surface(a[0]-center(d),d)-.23);
          pole([a[0],y,a[2]],a,.084,oak);
          pole(side(1.608,.384,z),side(1.278,.721,z),.052,oak);
        }
        for(let j=0;j<8;j++){
          const z=-.986+(front+.886)*j/7;
          pole(side(.98,.836,z),side(1.693,.629,z),.037,trim);
        }
      }else{
        // Twin gabled dormers live on the slope rather than flat decals.
        for(const z of (family===3?[-.58,.42]:[.31])){
          const q=(u,y,d)=>side(u,y,z+d);
          for(const a of [-1,1]){
            quad(q(.763,1.174,a*.226),q(.763,1.491,a*.226),q(.24,1.491,a*.226),q(.24,1.474,a*.226),cream);
            quad(q(.11,1.656,0),q(.826,1.656,0),q(.826,1.46,a*.286),q(.11,1.46,a*.286),tile,3);
            pole(q(.83,1.66,0),q(.83,1.46,a*.286),.038,oak);
          }
          quad(q(.765,1.157,-.226),q(.765,1.157,.226),q(.765,1.489,.226),q(.765,1.489,-.226),cream);
          quad(q(.777,1.204,-.131),q(.777,1.204,.131),q(.777,1.436,.131),q(.777,1.436,-.131),blue);
          quad(q(.766,1.483,-.226),q(.766,1.483,.226),q(.766,1.652,0),q(.766,1.652,0),cream);
          pole(q(.782,1.179,0),q(.782,1.454,0),.03,trim);
        }
      }
    }
    // Continuous skirt and arched gable vent, undercut bargeboards and
    // projecting timber ends. Tile courses are physical at the ridgeline.
    for(const side of [-1,1]){
      const u=side*1.013;
      quad(pt(u,-1.5,-1),pt(u,-1.5,1),pt(u,.19,1),pt(u,.19,-1),slate,7);
      pole(pt(.024*side,1.629,1.036),pt(.936*side,.987,1.036),.045,oak);
      pole(pt(.998*side,.971,1.052),pt(0,.971,1.052),.038,oak);
      pole(pt(.326*side,.973,1.061),pt(.326*side,1.416,1.061),.034,oak);
      pole(pt(1.04*side,.974,1.098),pt(0,1.694,1.098),.031,trim);
      for(const x of [-.61,.61]){
        quad(pt(side*1.024,.33,x-.242),pt(side*1.024,.33,x-.152),pt(side*1.024,.749,x-.152),pt(side*1.024,.749,x-.242),shutter,4);
        pole(pt(1.037*side,.365,x),pt(1.037*side,.742,x),.022,trim);
        pole(pt(1.037*side,.571,x-.135),pt(1.037*side,.571,x+.135),.027,trim);
      }
      for(let i=0;i<6;i++){
        const t=i*Math.PI/6,u=(i+1)*Math.PI/6;
        const ring=(a,r)=>pt(.115*r*cos(a)*side,1.249+.132*r*sin(a)*side,1.048);
        quad(ring(t,1),ring(u,1),ring(u,1.24),ring(t,1.24),trim);
        quad(ring(t,1),ring(u,1),ring(0,0),ring(0,0),shutter,4);
      }
    }
    for(let i=0;i<11;i++){
      const z=-1.134+i*.206, shade=.86+.22*detail();
      pole(pt(0,1.724,z),pt(0,1.724,z+.212),.091,tile.map(c=>c*shade));
    }
    for(let i=0;i<3;i++){
      const height=.765+.136*i;
      pole(pt(-.29,height,1.067),pt(.29,height,1.067),.038,oak);
    }
    pole(pt(-.184,0,1.048),pt(-.184,.742,1.048),.048,trim);
    pole(pt(.184,0,1.048),pt(.184,.742,1.048),.048,trim);
    quad(pt(-.112,.349,1.046),pt(.112,.349,1.046),pt(.112,.612,1.046),pt(-.112,.612,1.046),[.973,.779,.359],5);
    pole(pt(0,.342,1.056),pt(0,.613,1.056),.022,bark);
    pole(pt(-.118,.493,1.056),pt(.118,.493,1.056),.022,bark);
    for(const dx of [-.074,.074]){
      const base=pt(.54+dx,1.94,-.39);
      pole(base,shift(base,0,s*.207,0),s*.063,[.569,.203,.098]);
      pole(shift(base,0,s*.16,0),shift(base,0,s*.225,0),s*.083,tile);
    }
    for(let step=0;step<4;step++){
      const z=1.11+step*.156;
      shale(pt(0,-.044-step*.063,z),s*(.29+.028*step),s*.125,s*.148,angle,.06,[.664,.594,.535]);
    }
    for(const side of [-1,1]){
      for(let j=0;j<8;j++){
        // Low flowering hedges, with open centre and a climbing end shoot.
        const x=side*(.438+.095*j),z=1.19+.115*detail(),pos=pt(x,0,z);
        const d=-pos[2];
        pos[1]=surface(pos[0]-center(d),d)+.117;
        const r=.29+.189*detail(),leaves=[.292,.451,.11];
        for(let k=0;k<8;k++){
          const az=k*.785, bud=shift(pos,r*.46*cos(az),r*.052,r*.46*sin(az));
          sprig(bud,az,r*.727,.862,leaves,4);
          if(k%3===0){
            const tip=shift(bud,r*.256*cos(az),r*.496,r*.256*sin(az));
            const rose=j%3?[.93,.26,.103]:[1,.742,.182];
            quad(shift(tip,-.056,0,0),shift(tip,0,.069,0),shift(tip,.062,0,0),shift(tip,0,-.058,0),rose,5);
          }
        }
      }
    }
  }
  // Small groups of slate shelves emerge, with fine sprigs growing between
  // joints. Waterfall and harbour sight lines stay open over the low skyline.
  if(index===0 || (index!==-1 && detail()>.27)){
    const f=index===0?-1:detail()<.52?-1:1;
    const focus=index===0?21:start+6+35*detail();
    const x0=index===0?5.1:5.2+3.8*detail();
    for(let j=0;j<8;j++){
      const d=focus-3.5+j*.94,x=f*(x0+1.04*sin(j*.62)+.71*detail()),o=ground(x,d);
      const h=.42+detail()*.65,az=-.49+detail()*.22;
      for(let t=0;t<3;t++){
        const w=h*(.82-.133*t);
        const base=shift(o,t*.087,h*(.22*t-.17),t*.094);
        shale(base,w,w*1.33,h*(t?.42:1.57),az,.46,[.592,.557,.472],2);
      }
      for(let k=0;k<6;k++)sprig(shift(o,(detail()-.5)*h,h*.494,(detail()-.5)*h),k*1.047,.237+.17*detail(),.83,[.491,.552,.124],4);
    }
    yield;
  }
  const field=farmland(start+24);
  const side=roll(start+24,93,99)>0?1:-1;
  for(const {x,d,h,kind} of grovePlan(index)){
    yield;
    const o=ground(x,d);
    if(kind==='cottage') cottage(o,h);
    else if(kind==='stone'){
      rock(o,h);
      for(let k=0;k<5;k++){
        const root=ground(x+rng()-.5,d+.5+rng()*2);
        if(k<2)rock(root,h*(.23+rng()*.41));
        else crown(shift(root,0,.18,0),.32+rng()*.57,.48+rng()*.82,[.273,.409,.117]);
      }
    }else tree(o,h,kind);
  }
  // Wooded contours follow the hillside rather than a rectangular planting grid.
  const far=random(index*3517+7218);
  for(let group=0;group<5;group++){
    yield;
    const mid=(far()<.5?1:-1)*(16+far()*33), along=start+far()*48;
    const count=low?10:18;
    for(let j=0;j<count;j++){
      const x=mid+far()*13-6.5, d=along+far()*24-12;
      const root=ground(x,d);
      if((d<29 && d> -21) || root[1]<8 || Math.abs(surface(x+1,d)-surface(x-1,d))>5.4)continue;
      const size=1.4+far()*2.47;
      const leaf=[.131+far()*.138,.273+far()*.083,.111];
      rings(root,[[-size,0],[size*.31,size*.82],[size*.86,size],[size*1.34,size*.74],
        [size*1.56,size*.45],[size*1.69,.024]],9,leaf,1,.235,.91,.159);
      for(let t=0;t<3;t++){
        const a=foliage()*6.28,q=size*(.4+.29*foliage());
        const b=shift(root,cos(a)*size*.68,size*(.72+.62*foliage()),sin(a)*size*.68);
        // Root the sprays on a lobe rather than floating them on an
        // approximate sphere. Their axes remain inside the lobe envelope.
        if(!low || j%3===0){
          for(let k=0;k<3;k++){
            const az=a+(k-1)*1.04;
            sprig(shift(b,.57*q*cos(az),q*.43,.57*q*sin(az)),az,q*(.48+.35*detail()),.39,[leaf[0]+.085,leaf[1]+.12,.132],6);
          }
        }
        rings(b,[[-q*.85,0],[0,q],[q*.68,q*.76],[q,.03]],6,leaf,1,.24,.91,.1);
      }
    }
  }
  // Broken lengths of hand-set sheep walls, with offset joints and coping stones.
  if((roll(start,132,218)>.13 && field>.54)||index===0){
    const f=index===0?-1:side;
    const wallStart=index===0?-1.9:3,length=index===0?15:29;
    const offset=t=>f*((index===0?3.16:3.32)+.23*sin(t*.31));
    for(let row=0;row<4;row++){
      let along=wallStart+.134*row;
      const cap=row===3;
      while(along<length){
        // A breech in the lower wall, collapsed coping and two exposed ends.
        if(index===0 && along>2.82-row*.31 && along<4.28+row*.31)along=4.28+row*.31;
        const len=cap?.216+detail()*.198:.366+detail()*.481;
        const d=start+along+len*.5,x=offset(d);
        const delta=center(d+.5)+offset(d+.5)-center(d-.5)-offset(d-.5);
        const th=.18+.046*detail(), y=row*.17+.044+.045*sin(d*.88)+(cap?.031:0);
        const at=shift(ground(x,d),(detail()-.5)*.068,y,0);
        const dye=.71+.347*detail();
        const moss=[.676*dye,.608*dye,.478*dye];
        shale(at,(cap?.231+.047*detail():.257-.014*row),len*(cap?.498:.53)*Math.hypot(1,delta),cap?.18+.123*detail():(row===0?.36:th),Math.atan(delta),-.13+.19*detail(),moss);
        if(cap && detail()<.48){
          const leaves=[.297,.432,.094];
          for(let k=0;k<7;k++){
            const len=detail()*.245,pt=shift(at,-f*(.11+.171*detail()),.143-len,(detail()-.5)*.32);
            sprig(pt,1.49+detail()*3.5,.134+detail()*.123,.54-len*3.86,leaves);
          }
        }
        along+=len;
      }
      yield;
    }
  }
  // Kilometer stones have a weathered cap and a narrow amber ceramic inlay.
  for(const d of [start+8,start+32]){
    const p=ground(side*2.56,d);
    rings(p,[[-.27,.115],[.43,.105],[.57,.076],[.59,0]],7,cream,0,.029);
    rings(p,[[.315,.112],[.41,.112]],7,brass,0,.01);
  }
  if(field>.43 && roll(start,98,103)>.04){
    let last;
    for(let j=0;j<=13;j++){
      const d=start+2+j*3.33, p=ground(-side*(3.35+.3*sin(d*.16)),d);
      rings(p,[[-.24,.079],[.85,.072],[.89,0]],6,bark,0,.13);
      // Split rails are secured to weathered posts, with slanted stays.
      shale(shift(p,0,.075,0),.14,.15,.23,.42,.15,[.531,.485,.419]);
      if(last){
        for(const y of [.38,.73]){
          pole(shift(last,0,y,0),shift(p,0,y,0),.052);
          for(const y0 of [-.057,-.023,.019,.06]){
            const q=y+y0;
            quad(shift(p,-.078,q,.083),shift(p,.078,q+.015,.083),
              shift(p,.078,q+.032,.083),shift(p,-.078,q+.017,.083),[.792,.602,.333]);
          }
        }
        if(j%5===0) pole(shift(last,0,.21,0),shift(p,0,.70,0),.037);
      }
      last=p;
    }
  }
  // A few farms have a limewashed grain mill. All sail vertices pivot
  // about the same axle, integrated into the existing batch.
  if(index===8 || (field>.88 && index>13 && random(615*index)()<.119)){
    const pt=ground(side*25,start+26);
    const [x,y,z]=pt;
    rings(pt,[[-5,3.5],[0,3.29],[2,3.1],[6,2.58],[10.41,2.03],[10.54,2.29]],18,[.945,.862,.703],0,.029);
    rings(pt,[[10.33,2.55],[10.82,2.49],[12.42,1.06],[12.99,.026]],18,[.496,.178,.101],3,.011);
    for(const h of [1,5,8]){
      const r=3.33-h*.13;
      for(let i=0;i<9;i++){
        const a=i*.69813,w=h===1?.14:.092;
        const offset=(t,b)=>shift(pt,r*cos(a+t),h+b,r*sin(a+t));
        quad(offset(-w,0),offset(w,0),offset(w,1.16),offset(-w,1.16),blue);
      }
    }
    const o=shift(pt,0,9.38,3.69);
    pole(shift(pt,0,9.38,.72),o,.26,bark);
    sails={start:types.length,x,y:y+9.38};
    for(let f=0;f<4;f++){
      const a=f*1.57079633;
      const at=(t,v,d=0)=>shift(o,t*cos(a)-v*sin(a),t*sin(a)+v*cos(a),d);
      quad(at(0,-.101),at(7.2,-.101),at(7.2,.101),at(0,.101),bark,8);
      for(let j=0;j<9;j++){
        const r=1.9+j*.576;
        quad(at(r,.08),at(r+.57,.08),at(r+.57,1.04,-.27),at(r,1.04,-.27),cream,8);
        quad(at(r,-.19,.01),at(r+.06,-.19,.01),at(r+.06,1.09,-.23),at(r,1.09,-.23),bark,8);
      }
    }
  }
  yield;
  const geom=new THREE.BufferGeometry();
  const hub=new Float32Array(types.length*2);
  if(sails)for(let n=sails.start;n<types.length;n++){
    hub[n*2]=sails.x;hub[n*2+1]=sails.y;
  }
  geom.setAttribute('hub',new THREE.BufferAttribute(hub,2));

  geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  yield;
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geom.setAttribute('kind',new THREE.Float32BufferAttribute(types,1));
  yield;
  // Retain one batch; beyond the fade range the microfoliage tail is free.
  geom.setIndex(indices.concat(fineIndices));
  yield;
  geom.computeVertexNormals();
  const mesh=new THREE.Mesh(geom,material);
  mesh.userData.bodyIndexCount=indices.length;
  mesh.castShadow=true;
  return mesh;
}
