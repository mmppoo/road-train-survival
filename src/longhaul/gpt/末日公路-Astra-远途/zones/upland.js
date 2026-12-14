export {roadShape} from './cinema-upland.js';
import {herbarium} from './cinema-upland.js';
import {highMoor} from './deep-upland.js';
import {fellHeight,fellSurface,lochs as pools} from './deep-upland-land.js';
// Small batched, terrain-aligned models. Shared by the three highland zones;
// nothing is keyed to player-camera distance, so landmarks remain stable on revisit.
import {shadowGLSL} from '../scene-shadow.js';
import {smooth,clamp,random,hash} from '../world-route.js';
import {uplandLookout} from './upland-lookout.js';
import {uplandCommons} from './upland-commons.js';
export {smooth,clamp,random,hash};
export const V=(x=0,y=0,z=0)=>[x,y,z],TAU=Math.PI*2;
export const addAt=(T,p,x,y,z)=>new T.Vector3(p.x+x,p.y+y,p.z+z);
export const shade=(c,k)=>c.map(x=>x*k);
export const seq=(x,n)=>((x%n)+n)%n;
export const elevationArt=`
float hash(vec2 q){vec3 p=fract(vec3(q.xyx)*vec3(.1031,.1217,.0973));p+=dot(p,p.yzx+27.4);return fract((p.x+p.y)*p.z);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u*=u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){float f=.56*n(p);p=mat2(1.96,.51,-.51,1.96)*p;f+=.29*n(p+11.17);return f+.15*n(p*2.03-7.4);}
`;
export function builder(T){
  const points=[],tints=[],style=[],idx=[];
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const node=(p,c,k=0)=>{points.push(p.x||0,p.y||0,p.z||0);tints.push(...c);style.push(k);};
  function tri(a,b,c,col,k=0,l=.91){
    const i=points.length/3;node(a,col,k);node(b,shade(col,l),k);node(c,shade(col,.968),k);
    idx.push(i,i+1,i+2);
  }
  function quad(a,b,c,d,col,k=0,l=1){
    const i=points.length/3;node(a,col,k);node(b,shade(col,l),k);
    node(c,shade(col,l),k);node(d,shade(col,.98),k);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function beam(a,b,w,h,c,k=0){
    const u=b.clone().sub(a).normalize();
    if(u.lengthSq()<.5)return;
    const s=vec().crossVectors(u,Math.abs(u.y)<.88?vec(0,1,0):vec(0,0,1)).normalize();
    const t=vec().crossVectors(s,u).normalize();
    const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.clone().addScaledVector(s,x*w*.5).addScaledVector(t,y*h*.5));
    const p=ring(a),q=ring(b);
    for(let i=0;i<4;i++)quad(p[i],p[(i+1)%4],q[(i+1)%4],q[i],c,k);
    quad(...p,c,k);quad(...q,c,k);
  }
  const box=(p,w,h,d,c,k=0)=>beam(addAt(T,p,0,-h*.5,0),addAt(T,p,0,h*.5,0),w,d,c,k);
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('pigment',new T.Float32BufferAttribute(tints,3));
    g.setAttribute('kind',new T.Float32BufferAttribute(style,1));
    g.setIndex(idx); // Artist materials use face derivatives; unused vertex normals cost a chunk slice.
    return g;
  }
  return {vec,node,tri,quad,beam,box,geometry,get count(){return idx.length/3}};
}
export function worldMaterial(T,theme='moor',anchorS=0){
  const mode=theme==='snow'?1:theme==='forest'?2:0;
  return new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stamp:airClock,chainage:{value:anchorS}},
    vertexShader:`
      attribute vec3 pigment; attribute float kind; uniform float stamp,chainage;
      varying vec3 local,paint; varying float typ;
      #include <fog_pars_vertex>
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          ${mode===0?'             if(kind>1.5&&kind<4.5){float z=chainage-instanceMatrix[3].z;float base=position.y*length(instanceMatrix[1].xyz);float a=.233+.541*sin(.000413*z);float f=.54+.285*sin(.00127*z+.417)+.158*sin(.00421*z-1.83);float k=(.57+.24*sin(.622*stamp)+.17*sin(1.37*stamp-1.8));float shear=.332+f*.371*k+.189*sin(stamp*1.133+z*.167);p.x+=cos(a)*base*base*shear;p.z+=sin(a)*base*base*shear;p.y-=base*base*shear*.179;} ':''}
          
        #endif
        local=p.xyz;paint=pigment;typ=kind;
        vec4 mvPosition=modelViewMatrix*p;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      ${elevationArt}
      varying vec3 local,paint; varying float typ;
      #include <fog_pars_fragment>
      void main(){
        vec3 p=local;
        vec3 N=normalize(cross(dFdx(p),dFdy(p)));
        if(typ<1.49&&typ>.5){
          // Fine bark grain and thin flecks along deep weathered grooves.
          N.y=abs(N.y)*.723;
        }
        if(N.y<-.17&&typ>.5&&typ<1.49)N=-N;
        vec3 sun=${mode===1?'vec3(.761,.558,-.331)':mode===2?'vec3(-.431,.804,-.412)':'vec3(.357,.789,-.498)'};
        float lit=smoothstep(-.5,.744,dot(N,sun));
        vec3 cold=${mode===1?'vec3(.553,.68,.921)':mode===2?'vec3(.521,.637,.602)':'vec3(.645,.692,.831)'};
        vec3 warm=${mode===1?'vec3(1.06,1.,.955)':mode===2?'vec3(1.13,1.084,.927)':'vec3(1.114,1.035,.873)'};
        vec3 q=paint*mix(cold,warm,lit);
        float detail=1.-smoothstep(.041,.406,length(fwidth(p)));
        vec2 uv=vec2(p.x+.561*p.z,p.y+.11*p.z);
        if(typ<.5){
          float strat=fb(uv*vec2(.94,4.27));
          float grit=n(uv*83.);
          float fissure=1.-smoothstep(.013,.184,abs(sin(p.y*11.7+p.x*3.11+p.z*1.65+2.4*strat)));
          q*=.796+.297*strat+(.12*grit-.147*fissure)*detail;
        }else if(typ<1.5){
          float knots=fb(uv*vec2(2.51,.16));
          float grain=fb(uv*vec2(9.,.43)+knots);
          float crevasse=1.-smoothstep(.028,.173,abs(sin(uv.x*14.32+knots*6.87)));
          q*=.792+.355*grain-.271*crevasse;
        }else if(typ<2.5){
          q*=.77+.38*fb(uv*vec2(4.41,9.39))+.275*detail*n(uv*68.);
        }else if(typ<3.5){
          float a=(1.-smoothstep(.21,.489,abs(fract(p.z*.13+p.x*.299+fb(uv*4.)*.32)-.5)));
          q*=.86+.21*fb(uv*1.9)+.109*a;
        }else if(typ<4.5){
          q=paint*(.854+.17*lit+.098*fb(uv*19.));
        }else{
          q*=.825+.212*fb(uv*2.2);
        }
        if(typ>5.5)q=paint*.942;
        gl_FragColor=vec4(q,1.);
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
      }`
  });
}
export function mount(T,g,b,mat){
  if(!b.count)return null;
  const mesh=new T.Mesh(b.geometry(),mat);
  g.add(mesh);return mesh;
}
export function repeat(T,group,geom,mat,list) {
  if(!list.length){geom.dispose();return;}
  const o=new T.InstancedMesh(geom,mat,list.length),d=new T.Object3D();
  for(let i=0;i<list.length;i++){
    const [p,sx,sy,sz,yaw,lean=0]=list[i];
    d.position.copy(p);d.scale.set(sx,sy,sz);d.rotation.set(0,yaw,lean);
    d.updateMatrix();o.setMatrixAt(i,d.matrix);
  }
  o.computeBoundingSphere();group.add(o);
}
export function boulder(T,b,p,r,ht,d,col,rand,coat=null,angle=rand()*TAU){
  const N=7,levels=4,v=[];
  const a=TAU*rand(),crash=.94+.22*rand();
  for(let j=0;j<=levels;j++){
    const f=j/levels;
    const width=[.65,.99,1.02,.756,.31][j];
    v[j]=Array.from({length:N},(_,i)=>{
      const t=i*TAU/N+angle+.1*j;
      const lens=width*(.88+.19*Math.sin(a+t*3+j*.24)+.23*rand());
      const y=(f-.17+Math.cos(t+a)*.17*crash+.08*(rand()-.5))*ht;
      return addAt(T,p,Math.cos(t)*r*lens+f*ht*.08,y,Math.sin(t)*d*lens+f*ht*.14);
    });
  }
  for(let j=0;j<levels;j++)for(let i=0;i<N;i++){
    const k=(i+1)%N;
    const c=shade(col,.81+.32*rand());
    b.tri(v[j][i],v[j+1][i],v[j][k],c,0);
    b.tri(v[j][k],v[j+1][i],v[j+1][k],shade(c,.901+.17*rand()),0);
  }
  for(let i=1;i<N-1;i++)b.tri(v[4][0],v[4][i+1],v[4][i],shade(col,.91+.16*rand()),0);
  if(coat){
    const f=coat[3]??.64;
    const cap=v[4].map((pt)=>addAt(T,pt,0,ht*(.04+.1*rand()),0));
    const e=v[3].map((pt,i)=>pt.clone().lerp(v[4][i],f*.5+(rand()-.5)*.71).add(b.vec(0,ht*.077,0)));
    for(let i=0;i<N;i++){
      const k=(i+1)%N;
      if(f>.41||rand()>.22){b.tri(e[i],cap[i],e[k],shade(coat.slice(0,3),.85+.21*rand()),4);
        b.tri(e[k],cap[i],cap[k],shade(coat.slice(0,3),.851+.21*rand()),4);}
    }
    for(let i=1;i<N-1;i++)b.tri(cap[0],cap[i+1],cap[i],shade(coat.slice(0,3),.88+.141*rand()),4);
  }
}
export function trunk(T,b,p,ht,r,rand,c,roots=0,twist=0,levels=6){
  const N=lowSides(ht),rings=[],a=rand()*TAU,tx=(rand()-.5)*twist,tz=(rand()-.5)*twist;
  const flare=Array.from({length:N},()=>.77+rand()*.37);
  for(let j=0;j<=levels;j++){
    const t=(j/levels)**1.61;
    rings[j]=Array.from({length:N},(_,i)=>{
      const f=i/N*TAU+a+.212*t;
      const width=r*Math.pow(1-t*.948,.622)*(j===0?1.51:1);
      return addAt(T,p,tx*t*t+width*Math.cos(f)*flare[i],
        (t-(j===0?.027:0))*ht+Math.sin(f*3.17)*r*(1-t)*.04,tz*t*t+width*Math.sin(f)*flare[i]);
    });
  }
  for(let j=0;j<levels;j++)for(let i=0;i<N;i++){
    const k=(i+1)%N;
    b.quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],shade(c,.766+.31*flare[i]+.15*rand()),1);
  }
  for(let i=0;i<roots;i++){
    const t=a+i*TAU/roots+.31*rand(),d=(1.47+rand()*1.48)*r;
    const q=addAt(T,p,Math.cos(t)*d,.032,Math.sin(t)*d);
    const side=b.vec(-Math.sin(t)*r*.449,0,Math.cos(t)*r*.449);
    b.tri(addAt(T,p,0,ht*(.044+.024*rand()),0),p.clone().add(side),q,c,1);
    b.tri(addAt(T,p,0,ht*.049,0),q,p.clone().sub(side),shade(c,.71),1);
  }
  return (t)=>addAt(T,p,tx*t*t,t*ht,tz*t*t);
}
const lowSides=ht=>ht>13?10:7;
export function softShadows(T,group,regions,ground,tint=[.14,.19,.26]){
  if(!regions.length)return;
  const v=[],alpha=[],ids=[];
  for(const [u,x,rx,rz,w,angle=0] of regions){
    const around=10,radial=3,start=v.length/3;
    for(let j=0;j<=radial;j++)for(let k=0;k<=around;k++){
      const a=k/around*TAU,r=j/radial,dx=Math.cos(a)*rx*r,dz=Math.sin(a)*rz*r;
      const X=x+dx*Math.cos(angle)-dz*Math.sin(angle),U=u+dx*Math.sin(angle)+dz*Math.cos(angle);
      const p=ground(U,X,.066+.08*r);
      v.push(p.x,p.y,p.z);alpha.push(w*(1-r*r)**1.41);
      if(j&&k){const i=v.length/3-1;ids.push(i-around-2,i-around-1,i,i-around-2,i,i-1);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('a',new T.Float32BufferAttribute(alpha,1));g.setIndex(ids);
  const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{ink:{value:new T.Vector3(...tint)}},vertexShader:`
      attribute float a;varying float t;
      void main(){t=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,fragmentShader:`
      uniform vec3 ink;varying float t;
      void main(){gl_FragColor=vec4(ink,t);}
    `});
  group.add(new T.Mesh(g,m));
}

export function sign(T,group,p,lines,w,h,heading,colors=['#2a3036','#ece5bd','#bc8c4a']){
  const cv=document.createElement('canvas');cv.width=512;cv.height=Math.max(96,Math.round(512*h/w));
  const ctx=cv.getContext('2d'),a=cv.width,b=cv.height;
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,a,b);
  ctx.strokeStyle=colors[2];ctx.lineWidth=4;ctx.strokeRect(11,11,a-22,b-22);
  ctx.fillStyle=colors[1];ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='700 '+Math.round(b*.33)+'px system-ui';ctx.fillText(lines[0],a*.5,b*.407,a*.895);
  ctx.font='600 '+Math.round(b*.16)+'px monospace';ctx.fillText(lines[1]||'',a*.5,b*.731,a*.885);
  for(const x of [23,a-23])for(const y of [23,b-23]){
    ctx.fillStyle=colors[2];ctx.beginPath();ctx.arc(x,y,4,0,TAU);ctx.fill();
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const g=new T.PlaneGeometry(w,h),m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
  const o=new T.Mesh(g,m);o.position.copy(p);o.rotation.y=heading;group.add(o);return o;
}
export function terrainBands(u,x) {
  return Math.sin(u*.011+x*.31)*.13+Math.sin(u*.051-x*.882)*.12+Math.sin(u*.158+x*.49)*.048;
}

// Shared across this scene's terrain chunks. Engine supplies a sampled
// *world* daylight path landing; the usual custom ground is exact at zero.
const litCut={value:null};
export function setLightReceiver(T,strength=0,fromKm=103774,lateral=24){
  litCut.value??=new T.Vector4();
  litCut.value.set(strength,fromKm,lateral,0);
}
export function customGround(T,group,type){
  const mode=type==='snow'?0:type==='forest'?1:2;
  const users=group.children.filter(o=>o.name==='route-ground');
  if(!users.length)return;
  // Offset the seed from world chainage once, then use unbroken zone
  // metres for every point. Modding each vertex smeared a whole row, and
  // crossfading two per-pixel textures at the wrap cut the Mac frame rate.
  // One continuous sample does not slide, branch or depend on the origin.
  const source=users[0].geometry.attributes;
  const zonePhase=((source.worldS.getX(0)-source.routeXY.getY(0))%32768+32768)%32768;
  if(mode===2)litCut.value??=new T.Vector4();
  const receiver=group.userData.reliefUniforms;
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...(receiver?{reliefState:receiver.reliefState,reliefMatrix:receiver.reliefMatrix,reliefDepth:receiver.reliefDepth,spaceSun:receiver.lightDir}:{}),zonePhase:{value:zonePhase},...(mode===2?{litCut}:{})},
    vertexShader:`
      varying vec3 vp,normalHere,diffuse;varying vec2 metres,weld;
      attribute vec2 routeXY;attribute float worldHeight;
      #include <fog_pars_vertex>
      void main(){
        diffuse=color;normalHere=normalize(normal);metres=routeXY;weld=vec2(routeXY.y,worldHeight);
        vp=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(vp,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`${elevationArt}
      ${receiver?shadowGLSL+'uniform vec3 spaceSun;':''}
      varying vec3 vp,normalHere,diffuse;varying vec2 metres,weld;
      uniform float zonePhase;
      ${mode===2?'uniform vec4 litCut;':''}
      #include <fog_pars_fragment>
      vec3 groundArt(vec2 tc,vec3 normal,float alt,float footprint,float d){
        float f=1.-smoothstep(.043,.283,footprint);
        vec3 key=normalize(vec3(.523,.595,-.601));
        float l=clamp(.13+.87*dot(key,normal),0.,1.);
        float root=fb(tc*vec2(.45,.159)+normal.x*.357);
        float skein=fb(vec2(.1*tc.x+.067*tc.y,alt*.32+tc.x*.232));
        float coarse=fb(tc*vec2(2.7,2.14));
        float grit=n(tc*51.77);
        float nearField=1.-smoothstep(45.,167.,d);
        float micro=f*(grit-.5);
        vec3 col;
        ${mode===0?`
          // Fractures emerge on the real faces of ridges. Loose fresh snow
          // fills cutouts and spans successive slopes, not on every face.
          vec2 shape=vec2(tc.x+.461*tc.y,alt*.73-.261*tc.x);
          float fracture=fb(shape*vec2(.063,.451)+vec2(skein*1.8,0.));
          float field=fb(tc*vec2(.031,.041));
          float fall=1.-smoothstep(.41,.77,normal.y+(fracture-.47)*.42);
          float stripe=.08+.92*fb(vec2(fracture*2.89+tc.x*.041,alt*.139+.029*tc.y));
          vec3 powder=mix(vec3(.465,.588,.748),vec3(.970,.946,.907),l);
          vec3 slate=mix(vec3(.174,.234,.361),vec3(.63,.584,.546),l);
          col=mix(powder*(.91+.10*skein+.12*coarse),slate*(.68+.24*stripe+.20*fracture),fall*.974);
          col-=.049*root*nearField;col+=micro*.133;
          col+=f*smoothstep(.932,1.,grit)*vec3(.071,.071,.062)*l;
        `:mode===1?`
          float rings=fb(vec2(tc.x*.083,tc.y*.057));
          float tuft=fb(tc*vec2(1.21,.86)+rings*1.3);
          float skirt=1.-smoothstep(7.3+1.61*root,12.51+4.23*root,abs(tc.x));
          float mesa=smoothstep(.51,.775,skein+.04*tuft);
          vec3 turf=mix(vec3(.267,.349,.208),vec3(.527,.595,.326),l);
          vec3 duff=mix(vec3(.239,.23,.162),vec3(.518,.463,.282),l);
          vec3 shale=mix(vec3(.222,.273,.236),vec3(.408,.422,.326),l);
          float pebble=f*smoothstep(.64,.89,n(tc*17.))*(1.-smoothstep(.041,.053,footprint));
          col=mix(turf*(.73+.39*tuft+.197*rings),duff*(.81+.28*coarse),min(.95,skirt*.79+mesa*.492));
          col=mix(col,shale*(.86+.208*coarse),smoothstep(.134,.334,1.-normal.y)*skein*.81);
          col+=micro*.166+pebble*vec3(.183,.146,.077);
        `:`
          float fall=fb(vec2(tc.x*.034,tc.y*.042));
          float clay=fb(vec2(tc.x*.39+tc.y*.142,tc.y*.093));
          float feath=fb(tc*vec2(3.1,.79));
          float crest=1.-smoothstep(.532,.863,normal.y+.184*(feath-.44));
          vec3 olive=mix(vec3(.316,.365,.255),vec3(.684,.667,.327),l);
          vec3 chaff=mix(vec3(.344,.383,.253),vec3(.847,.72,.397),l);
          vec3 basalt=mix(vec3(.237,.262,.316),vec3(.624,.524,.447),l);
          float mica=fb(vec2(tc.y*.124+tc.x*.193,alt*1.51-.62*tc.x));
          float fracture=fb(vec2(tc.x*.822+tc.y*.33,alt*.355));
          float strata=smoothstep(.2,.72,mica)*(.84+.43*fracture);
          float fault=fb(vec2(tc.y*.171+tc.x*.113,alt*.241+tc.y*.021));
          float seam=(1.-smoothstep(.056,.341,abs(sin(alt*4.07-.491*tc.x+.037*tc.y+2.89*skein+2.136*fault))))*
               smoothstep(.237,.619,mica+.27*skein);
          basalt*=.582+.42*strata+.314*fracture-.161*seam;
          basalt*=.687+.35*fault+.141*root;
          basalt=mix(basalt,vec3(.635,.574,.457)*(.573+.458*l),smoothstep(.68,.859,mica)*.55);
          float bloom=smoothstep(.491,.828,fall*.81+.30*clay);
          vec3 moor=mix(olive,chaff,bloom*.91);
          float underbrush=smoothstep(.528,.826,fall*.397+clay*.411+root*.378)*(1.-.56*crest);
          moor=mix(moor,mix(vec3(.391,.28,.223),vec3(.691,.422,.398),l),underbrush*.36);
          moor=mix(moor,vec3(.578,.339,.398)*(.714+.462*l),smoothstep(.521,.817,clay)*root*.61);
          col=mix(moor*(.80+.268*feath+.13*coarse),basalt*(.849+.21*skein+.08*coarse),crest*.98);
          col+=micro*.143;
          col+=f*smoothstep(.728,.916,grit)*.094*vec3(.88,.6,.413);
        `}
        vec3 baseline=diffuse*(.63+.47*l)*(.89+.26*root);
        float start=smoothstep(150.,580.,weld.x)*(1.-smoothstep(107367.,107917.,weld.x));
        return mix(baseline,col,.74+.26*start);
      }
      void main(){
        vec3 normal=normalize(normalHere);if(normal.y<0.)normal=-normal;
        float d=length(vp-cameraPosition),footprint=length(fwidth(metres));
        vec2 phase=vec2(metres.x,metres.y+zonePhase);
        gl_FragColor=vec4(groundArt(phase,normal,weld.y,footprint,d),1.);
        ${receiver?`float shade=rideSun(vp,normal,spaceSun);
        gl_FragColor.rgb*=mix(vec3(.48,.58,.72),vec3(1.),shade);`:''}
        ${mode===2?`
        if(litCut.x>.0001){
          // Irradiance on the real sloping rock face, not an emissive
          // plane that would float over stones or persist after a fade.
          vec2 v=vec2(metres.x-litCut.z,metres.y-litCut.y);
          vec2 e=vec2(v.x+v.y*.19,v.y-v.x*.31)/vec2(6.4,12.8);
          float fall=1.-smoothstep(.29,1.18,length(e)+.24*(fb(v*.114)-.54));
          float receive=fall*(.39+.61*max(0.,dot(normal,normalize(vec3(.433,.263,-.861)))));
          gl_FragColor.rgb+=litCut.x*receive*vec3(.132,.105,.066);
        }` : ''}

        #ifdef USE_FOG
          vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
          float q=0.;
          #ifdef FOG_EXP2
            q=1.-exp(-pow(vFogDepth*fogDensity,1.64));
          #else
            q=smoothstep(fogNear,fogFar,vFogDepth);
          #endif
          gl_FragColor.rgb=mix(gl_FragColor.rgb,h,smoothstep(.01,1.,q));
        #endif
      }`
  });
  for(const o of users)o.material=m;
}

// Upland / long finale: subdued orange-gold heather above a cold blue loch,
// grassland opening from ravines, occasional traces of habitation on the crest.
export const spec={
  id:'upland',label:'天风高原',subtitle:'离开群峰之后，风把草坡吹向天空',
  length:108000,seed:6539932,halfWidth:4.18,curvature:1.6,elevation:1.62,baseElevation:80,keyLight:[.604,.71,.435],sun:0xffdda6,daylight:3.14,terrainLight:1.24,lanePaint:false,fogDensity:.00087,
  palette:{sky:0x507abb,horizon:0xf3c28b,fog:0xa7b8c5,ground:0x8f8b59,shoulder:0x9d9373,asphalt:0x504e47,lane:0xe5d3a6},
  wetness:.08,landmarks:[{km:.18,title:'旧风机阵列'},{km:7.518,title:'低云观测站'},{km:16.381,title:'青泥湖堤'},
    {km:25.982,title:'孤坟石阵'},{km:35.407,title:'高坡牧道'},{km:44.82,title:'红叶色坡'},
    {km:55.019,title:'风痕旷野'},{km:64.221,title:'六四风警站'},{km:74.118,title:'长石堤'},
    {km:86.339,title:'最后一次测风'},{km:98.99,title:'云下旧驿'},{km:107.68,title:'天尽头'}]
};


// Long belts of exposed bedrock alternate with denuded open summits and
// lee meadows. All weights are continuous; the 384 m stream grid is not
// an artistic boundary. The last five spans include the south escarpment.
const BELTS=[
  [0,10200,.48,.54,.37,.22],[9000,20200,.46,.38,.55,.38],
  [19000,29100,.63,.82,.18,.19],[28000,40300,.40,.22,.59,.33],
  [39000,42700,.55,.54,.37,.24],[41900,53600,.925,.81,.11,.68],
  [52900,62500,.15,.36,.55,.2],[62000,72800,.69,.11,.81,.52],
  [71800,84100,.47,.51,.44,.31],[83100,93300,.59,.72,.13,.44],
  [92600,99900,.395,.57,.65,.49],[98000,108380,.87,.18,.84,.75]
];
function moorFacies(s){
  let w=0,rock=0,west=0,east=0,recovery=0;
  for(const [a,b,k,l,r,g] of BELTS){
    if(s<a-283||s>b+533)continue;
    const blend=smooth(a-283,a+811,s)*(1-smooth(b-816,b+533,s));
    w+=blend;rock+=blend*k;west+=blend*l;east+=blend*r;recovery+=blend*g;
  }
  w=Math.max(w,.001);
  return [rock/w,west/w,east/w,recovery/w];
}
function moorShelter(s,side){
  const [rock,west,east,f] = moorFacies(s),a=side<0?west:east;
  const swale=.73+.199*Math.sin(s*.01041+side*.631)+.10*Math.sin(s*.0294-side*2.156);
  return [rock*a*swale,rock,f,a];
}
function moorCut({s,x,edge:ex,noise}){
  const side=x<0?-1:1,e=ex;
  const [cut,all,last,slope]=moorShelter(s,side);
  const slide=1.3*Math.sin(s*.02143+.511)+2.098*Math.sin(s*.00981+side*2.51);
  const wash= noise(s+1.52*x,22.7,11931),grit=noise(s+x*2.28,10.3,6894);
  const bite=1.34*Math.cos(s*.01003-side*.19)+1.496*noise(s+x*.81,76,3197) +
     (1.1*wash+.771*grit)*smooth(3.1,7.3,e);
  const toe=6.882+slide*.6+bite*.521;
  const slick=(smooth(toe-2.1,toe+1.9,e)*.53+
               smooth(toe+2.13,toe+4.59,e)*.293+smooth(toe+5.11,toe+10.77,e)*.177);
  const breeze=.479+.43*Math.sin(s*.00305+1.7*side)+.071*Math.sin(s*.0097);
  const height=cut*(14.25+12.6*last+5.4*breeze);
  // Thin exposed upturned beds below the turf cap.
  const out=(height*slick)*(1-.32*smooth(40.,200.,e))+.22*height*wash*smooth(4.3,10.3,e)*(1.-smooth(15.6,46.2,e));
  const steps=(Math.sin((e-toe)*1.51+slide*.76+1.31*wash)+.53*Math.cos((e-toe)*2.58+bite))*1.411*cut*slick*(1-smooth(14.,28.,e));
  const drain=(1.-slope)*all*(-24-19*last)*
       smooth(10.3,38.,e)*(1-.217*smooth(132.,266.,e));
  const beat=(.45+.55*Math.sin(s*.0076+side*3.2))**2;
  const saddle=(1.-smooth(26,42,Math.abs(e-31.0-slide*4.9)))*beat*(-2.9-8.71*last);
  const roll=2.16*all*Math.sin((e+slide)*.451+s*.00683)*smooth(4.31,10.5,e)*(1-smooth(74,169,e));
  const tor=height*.33*Math.exp(-(((e-(62+11.6*slide))/32)**2))*
      (.73+.22*Math.cos(s*.01215+side));
  return out+steps+drain+saddle+roll+tor+.438*height*wash*grit*(smooth(5.61,11.8,e)-smooth(19.92,36.7,e));
}

// The long south-facing scarp carries a second set of beds and the
// occasional turf apron. Width/pavement are not part of this field.
const benchBelt=s=>smooth(102395,102925,s)*(1-smooth(104492,105124,s));
const bedToe=s=>7.34+1.47*Math.sin(s*.02155+.938)+.79*Math.sin(s*.00871);
function lateScarp(s,e,n){
  const f=benchBelt(s);
  if(f===0||e<3.2||e>28)return 0;
  const toe=bedToe(s),motion=n(e*.54,43,7137);
  const worn=(.52+.48*Math.sin(s*.0439+.306)**2)*(.73+.47*n(e*1.22,123,5067));
  const rill=toe+3.76+1.87*Math.sin(s*.0284+.73)+.463*motion;
  const trough=Math.exp(-(((e-rill)/(1.79+.49*worn))**2));
  const toeLobe=Math.exp(-(((e-toe)/(2.17+.51*n(11,53,7953)))**2));
  const upperLip=Math.exp(-(((e-rill-4.63)/3.84)**2));
  const apron=smooth(3.24,5.31,e)*(1-smooth(15.,23.8,e));
  return f*apron*(.88*worn*toeLobe-1.13*trough*(.76+.41*worn)+.74*upperLip*worn);
}
export function terrainHeight({s,x,edge,base,noise,zone}){
  const side=Math.sign(x),e=edge; const F=(v,f,k)=>noise(s+v,f,k);
  const epoch=s+side*1676;
  const lowWave=F(x*.42,1410,8529),far=F(x*.78,3727,78117),bank=F(x*.82,666,25671);
  const loch=smooth(.28,.78,F(x*.32,7382,29078))*(side>0?1:.4);
  const turn=-4.2*Math.exp(-(((e-18)/22)**2))*smooth(.06,.65,F(-82,369,177));
  const uplift=smooth(0,135,e)*(19*lowWave+28*bank+36*far);
  const crown=smooth(13,188,e)*(-32*loch+18*F(x*1.3,1117,977));
  const sweep=Math.abs(F(x*1.5,2371,6517));
  const longHorizon=smooth(147,595,e)*(27*bank+92*F(x*.75,2837,6711)+37*F(510+x*.2,4021,870)+
    54*(1-sweep)**2.3*(.67+.45*F(x*.17,1181,1629)));
  const erosion=smooth(16,65,e)*(7.1*F(x*1.29,151,968)+3.46*F(x*.77,79,541));
  const rill=terrainBands(s,x)*smooth(2,19,e)+F(x*1.6,39,511)*1.8*smooth(6,43,e);
  let h=.37*Math.min(24,e)*F(0,871,161)+turn+uplift+crown+longHorizon+erosion+rill+
     .98*F(x*6,178,486)*smooth(47,282,e);
  h+=moorCut({s,x,edge:e,noise});
  if(side>0)h+=lateScarp(s,e,F);
  return zone?fellHeight(zone,s,x,e,base,h,noise):h;
}
const sienna=[.525,.384,.244],oak=[.361,.279,.214],ochre=[.616,.558,.301],
      straw=[.788,.654,.37],heather=[.55,.351,.349],moors=[.373,.434,.315],rock=[.454,.446,.369],
      wash=[.898,.867,.757],iron=[.309,.37,.416];
function blades(T,b,rand,dense,flower,k){
  const count=dense?14:9;
  for(let i=0;i<count;i++){
    const q=b.vec((rand()-.5)*.77,0,(rand()-.5)*.61);
    const rad=.26+.76*rand(),a=rand()*TAU,ht=.32+.99*rand(),w=.013+.042*rand();
    const side=b.vec(w*Math.sin(a),0,-w*Math.cos(a));
    const m=q.clone().add(b.vec(rad*Math.cos(a)*.34,ht*.69,rad*Math.sin(a)*.34));
    const e=q.clone().add(b.vec(rad*Math.cos(a),ht,rad*Math.sin(a)));
    const c=shade(k===0?straw:k===1?ochre:k===2?moors:heather,.61+.49*rand());
    b.quad(q,q.clone().add(side),m.clone().addScaledVector(side,.53),m,c,2);
    b.tri(m,m.clone().addScaledVector(side,.53),e,shade(c,1.09),2);
    if(flower&&i%3===0&&ht>.72){
      for(let j=0;j<5;j++){
        const s=TAU*j/5;
        const f=e.clone().add(b.vec(.082*Math.cos(s),.023*rand(),.082*Math.sin(s)));
        b.tri(e,f,f.clone().add(b.vec(.022,.093,.017)),shade(k===3?[.691,.449,.671]:[.934,.783,.329],.84+.21*rand()),4);
      }
    }
  }
}
function turbine(T,b,at,ht,rot,rand,abandoned){
  const R=.026*ht,bleach=abandoned?[.691,.633,.519]:wash,dark=[.329,.373,.398];
  for(let i=0;i<11;i++){
    const A=i*TAU/11,B=(i+1)*TAU/11;
    for(let j=0;j<4;j++){
      const a=(j/4),c=(j+1)/4;
      const p=(t,y)=>at(R*(1-y*.54)*Math.cos(t),ht*y,R*(1-y*.59)*Math.sin(t));
      b.quad(p(A,a),p(B,a),p(B,c),p(A,c),shade(bleach,.823+.26*rand()),5);
    }
  }
  b.box(at(0,-.19,0),ht*.105,1.3,ht*.125,rock,0);
  b.box(at(0,ht,0),ht*.061,ht*.044,ht*.153,bleach,5);
  b.box(at(0,ht,ht*.081),ht*.055,ht*.058,ht*.055,dark,5);
  b.box(at(0,1.17,ht*.023),.54,1.95,.35,dark,5);
}
function* stoneWall(T,b,rand,ground,u,x,run,height,ruin,shadeCol=rock){
  let k=0;
  for(let j=0;j<run;j+=.64+rand()*.313){
    if(++k%25===0)yield;
    if(ruin&&rand()<.15)continue;
    const t=u+j,z=x+Math.sin(j*.131)*.38,p=ground(t,z,-.043);
    const w=.421+.19*rand();
    boulder(T,b,p,w*1.15,height*(.474+.13*rand()),w*1.08,shadeCol,rand);
    if(!ruin||rand()>.355){
      const q=addAt(T,p,.14*(rand()-.5),height*.307,.13*(rand()-.5));
      boulder(T,b,q,w*.95,height*(.38+.181*rand()),w*.943,shadeCol,rand);
      if(rand()>.29)boulder(T,b,addAt(T,q,.05,height*.294,.09),w*.69,height*.23,w*.47,shadeCol,rand);
    }
  }
}
function* lochCoping(T,b,ground,widthAt,u,low,rand,shadeRegions){
  const wallX=t=>widthAt(t)+1.077+.082*Math.sin((t-u)*.54),core=[.353,.365,.322],
        shale=[.443,.447,.393],limes=[.57,.568,.479],ironGrey=[.301,.352,.344];
  // Broken-out flood stop in an otherwise continuous dry-laid wall. Each
  // wall stone follows the actual crest triangle (even in the low model).
  function course(t0,t1,y,h,c,step){
    const col=(dy,x,z)=>ground(z,wallX(z)+x,dy);
    for(let t=t0;t<t1;){
      const w=Math.min(step*(.722+.445*rand()),t1-t),e=t+w,bk=.392+.096*rand();
      if(w<.1)break;
      const c0=shade(c,.82+.28*rand()),h0=h*(.79+.32*rand()),dr=(rand()-.5)*.072;
      const A=col(y,-.29,t),B=col(y,-.29,e-.037),C=col(y,bk,e-.033),D=col(y,bk,t);
      const a=col(y+h0,-.235+dr,t+.051),b0=col(y+h0,-.235-dr,e-.075);
      const c1=col(y+h0,bk-.044,e-.065),d=col(y+h0,bk-.039,t+.053);
      b.quad(A,B,b0,a,c0,0);b.quad(B,C,c1,b0,shade(c0,.78),0);
      b.quad(C,D,d,c1,shade(c0,.82),0);b.quad(D,A,a,d,shade(c0,.923),0);
      b.quad(a,b0,c1,d,shade(c0,1.05),0);
      t=e;
    }
  }
  const period=low?18:13;
  for(const [start,end] of [[-64,-.81],[3.4,40.8]]){
    for(let s=start;s<end;s+=period){
      const t=Math.min(s+period,end);
      course(u+s,u+t,-.256,.50,core,1.46);
      course(u+s,u+t,.183,.39,shale,1.39);
      course(u+s,u+t,.534,.35,shale,1.09);
      course(u+s,u+t,.871,.24,limes,1.70);
      if(s>=-39&&s<32)shadeRegions.push([u+(s+t)*.5,wallX(u+(s+t)*.5),.66,(t-s)*.55,.391,.016]);
      yield;
    }
  }
  for(const v of [-1.24,3.81]){
    const t=u+v,x=wallX(t),g=ground(t,x,-.198);
    b.box(addAt(T,g,0,.57,0),.732,1.268,.82,core,0);
    b.box(addAt(T,g,0,1.221,0),.861,.212,.922,limes,0);
    for(let j=0;j<3;j++)
      b.box(addAt(T,g,-.373,.295+.301*j,0),.024,.021,.776,shade(core,.68),0);
  }
  const q=u+1.24,x=wallX(q)+.52,p=ground(q,x,-.331);
  const p0=addAt(T,p,0,.613,0),p1=addAt(T,p,0,2.323,0);
  b.box(p0,.462,1.255,.541,shale,0);
  b.beam(p0,p1,.105,.124,ironGrey,5);
  b.box(addAt(T,p,0,1.247,0),.39,.499,.521,shade(ironGrey,.877),5);
  b.beam(addAt(T,p,.031,2.262,-.318),addAt(T,p,.031,2.273,.248),.087,.085,ironGrey,5);
  for(let j=0;j<10;j++){
    const a=j*TAU/10,an=(j+1)*TAU/10;
    const A=addAt(T,p,-.059,1.84+Math.cos(a)*.309,.30+Math.sin(a)*.309);
    const B=addAt(T,p,-.059,1.84+Math.cos(an)*.309,.30+Math.sin(an)*.309);
    b.beam(A,B,.061,.055,shade(ironGrey,1.071),5);
    if(j%2===0)b.beam(addAt(T,p,-.061,1.84,.299),A,.038,.035,ironGrey,5);
  }
  for(let i=0;i<8;i++){
    const t=u-26+4.1*i,z=wallX(t)+.29;
    const g=ground(t,z,.9);
    if(i%3===1)b.box(addAt(T,g,-.464,.09,.03),.038,.081,.201,[.84,.677,.363],6);
    else b.beam(addAt(T,g,.016,.17,-.293),addAt(T,g,.01,.146,.303),.139,.054,[.461,.481,.319],1);
  }
}
function roofShed(T,b,ground,road,u,x,rand,variant){
  const p=ground(u,x,.02),at=(x,y,z)=>addAt(T,p,x,y,z);
  b.box(at(0,.53,0),6.61,1.12,4.81,shade(rock,.791),0);
  b.box(at(0,1.86,0),6.12,2.32,4.45,variant===0?oak:shade(rock,.88),variant===0?1:0);
  for(let t of [-1,1]){
    b.tri(at(-3.06,3,t*2.23),at(3.06,3,t*2.23),at(-.63,4.36,t*2.23),oak,1);
    b.quad(at(-.63,4.467,-2.78),at(-.63,4.467,2.82),at(t*3.47,2.69,2.82),at(t*3.47,2.69,-2.78),iron,5);
    for(let j=0;j<=19;j++){
      const s=-2.71+j*.279;b.beam(at(-.63,4.472,s),at(t*3.47,2.72,s),.078,.065,shade(iron,.908+.15*rand()),5);
    }
  }
  for(let i=0;i<18;i++){
    const y=1+i*.132;
    b.beam(at(-3.06,y,2.26),at(3.06,y,2.26),.079,.064,shade(oak,.658+.38*rand()),1);
  }
  b.box(at(-1.73,1.79,2.343),1.27,1.9,.143,iron,5);
  for(let x of [.31,1.81]){
    b.box(at(x,2.2,2.393),.96,.75,.12,[.456,.553,.589],5);
    b.box(at(x,2.2,2.48),.085,.8,.066,shade(oak,.63),1);
    b.box(at(x,2.2,2.48),1.03,.085,.066,shade(oak,.63),1);
  }
  b.beam(at(-2.6,3.1,-1.51),at(-2.56,6.77,-1.51),.106,.11,iron,5);
  b.beam(at(-3.88,6.54,-1.52),at(-.91,6.54,-1.52),.061,.073,iron,5);
  for(let i=0;i<7;i++)b.beam(at(-3.89+i*.43,6.54,-2.12),at(-3.89+i*.43,6.54,-.99),.039,.05,iron,5);
}
function relaySurface(raw,widthAt,visible,length,low){
  // The finish prop sits in the next visual-only section. Its footings use
  // the same right-bank triangle grid as that section, not an analytic guess.
  const stride=384/Math.ceil(384/(low?6.4:4.8)),cols=low?20:33;
  const lerp=(a,b,t)=>a+(b-a)*t;
  function column(u,i,side){
    const f=i/(cols-1);
    const x=widthAt(u)-.19+3.2*f+18.6*f*f+(low?849:871)*f**5;
    return raw(u,side*x,0);
  }
  return (u,x,h=0)=>{
    if(u<=length)return visible(u,x,h);
    const v=raw(u,x,h),base=length+stride*Math.floor((u-length)/stride),next=base+stride;
    const phase=(u-base)/stride,side=x<0?-1:1,goal=v.x*side;
    const X=i=>lerp(column(base,i,side).x,column(next,i,side).x,phase)*side;
    let l=0,r=cols-1;
    if(goal<X(l)||goal>X(r))return v;
    while(r-l>1){const i=(l+r)>>1;if(goal<X(i))r=i;else l=i;}
    const a=column(base,l,side),b=column(base,r,side),c=column(next,l,side),d=column(next,r,side);
    const L=lerp(a.x,c.x,phase)*side,R=lerp(b.x,d.x,phase)*side,M=lerp(a.x,d.x,phase)*side;
    const y0=lerp(a.y,c.y,phase),y1=lerp(b.y,d.y,phase),ym=lerp(a.y,d.y,phase);
    v.y=h+(goal<M?lerp(y0,ym,clamp((goal-L)/Math.max(.00001,M-L),0,1)):
                         lerp(ym,y1,clamp((goal-M)/Math.max(.00001,R-M),0,1)));
    return v;
  };
}

function* lastRelay(T,b,fit,road,widthAt,length,low){
  // The counted road ends here; this alone gives its final view a destination.
  // Geometry sits on the pre-existing visual-only apron beyond the odometer.
  const station=length+53.2,lateral=-10.4,pivot=fit(station,lateral,0);
  const grey=[.358,.386,.353],cold=[.298,.35,.365],worn=[.542,.522,.426],
        timber=[.332,.268,.197],rust=[.501,.31,.24],window=[1.073,.663,.264];
  const X=pivot.x,Z=pivot.z;
  const toe=(x,z,h=0)=>fit(station-z,lateral+x+pivot.x-road(station-z,lateral).x,h);
  let deck=toe(0,0).y;
  for(const x of [-3.57,3.53])for(const z of [-2.36,2.62])deck=Math.max(deck,toe(x,z).y);
  deck+=.373;
  const at=(x,y,z)=>new T.Vector3(X+x,deck+y,Z+z);
  // Thick uneven footings and two retaining sides. The concrete is seated
  // even on the coarser mobile terrain; never borrowed from the road crown.
  for(const x of [-3.07,0,3.06])for(const z of [-2.5,2.61]){
    const p=toe(x,z,-1.33),top=at(x,-.079,z);
    b.beam(p,top,x===0?.58:.816,.83,shade(grey,.91),0);
    b.box(at(x,-.105,z),.94,.19,.993,shade(grey,1.111),0);
  }
  for(const z of [-2.48,2.43]){
    b.beam(at(-3.82,-.041,z),at(3.79,-.04,z),.287,.397,timber,1);
    b.beam(toe(-3.07,z,.06),at(-.641,-.275,z),.141,.179,shade(timber,.82),1);
    b.beam(toe(.0,z,.09),at(-2.19,-.233,z),.141,.176,shade(timber,.898),1);
  }
  for(let j=0;j<24;j++){
    const x=-3.63+j*.313;
    b.beam(at(x,0,-2.98),at(x,.007,2.97),.301,.143,shade(timber,.823+.143*Math.sin(j*2.315)),1);
  }
  // A weathered lean-to with one wall lost and the warm lens room intact.
  // The far roof has genuine rafters, cutouts, edge caps and tile laps.
  for(const x of [-3.36,3.31])for(const z of [-2.69,2.53]){
    const top=2.37+.96*(x+3.4)/6.8;
    b.beam(at(x,.026,z),at(x,top,z),.233,.214,timber,1);
    b.beam(at(x,.82,z),at(x+Math.sign(-x)*.92,top-.264,z),.113,.133,shade(timber,.73),1);
  }
  const roofY=x=>2.499+.962*(x+3.42)/6.82;
  for(let j=0;j<11;j++){
    const d=-3.085+j*.607,x0=-3.78+.07*Math.sin(j*1.72),x1=3.71+.09*Math.cos(j*1.92);
    b.beam(at(x0,roofY(x0)-.114,d),at(x1,roofY(x1)-.114,d),.097,.127,shade(timber,1.049),1);
    if(j===2||j===5)continue;
    const st=j<4?x0+.81:x0;
    b.quad(at(st,roofY(st),d-.31),at(x1,roofY(x1),d-.31),at(x1,roofY(x1),d+.293),at(st,roofY(st),d+.293),
      shade(j===4||j===6?worn:cold,.97+.16*Math.sin(j*2.077)),5);
    b.beam(at(st,roofY(st)+.023,d+.174),at(x1,roofY(x1)+.024,d+.174),.061,.058,shade(cold,1.143),5);
  }
  for(const x of [-3.77,3.71])
    b.beam(at(x,roofY(x)+.04,-3.38),at(x,roofY(x)+.04,3.18),.113,.093,shade(cold,1.18),5);
  for(let j=0;j<13;j++){
    const y=.15+.156*j;
    b.beam(at(-3.54,y,-2.72),at(.86,y,-2.72),.087,.155,shade(timber,.756+.16*Math.cos(j*2.7)),1);
    if(j<5)b.beam(at(-3.62,y,2.5),at(-1.01,y,2.5),.079,.146,shade(timber,.79+.13*Math.sin(j*3.2)),1);
  }
  b.box(at(2.29,1.11,1.73),1.31,2.065,1.25,shade(grey,.80),0);
  b.box(at(2.29,2.21,1.73),1.41,.243,1.37,shade(cold,1.15),5);
  b.box(at(2.28,1.44,2.365),1.157,.742,.047,cold,5);
  for(let j=0;j<3;j++)b.box(at(1.901+j*.375,1.448,2.391),.312,.566,.024,
    shade(window,j===1?1.08:.92),6);
  b.beam(at(1.962,.891,2.405),at(2.613,.891,2.406),.091,.07,worn,1);
  for(const x of [-3.7,3.68]){
    for(const z of [-1.12,.51,2.40]){
      b.beam(at(x,.018,z),at(x,1.11,z),.1,.09,shade(timber,.792),1);
    }
    b.beam(at(x,1.05,-1.17),at(x,1.05,2.58),.108,.104,shade(timber,.873),1);
  }
  yield;
  // Three weathered legs and a moon-facing repeater silhouette on the
  // next shoulder, not a luminous arrow or a HUD reward.
  const mastU=station+16.9,mastX=lateral+.92,G=fit(mastU,mastX,0);
  const mh=(x,y,z)=>addAt(T,G,x,y,z),top=15.79;
  for(let k=0;k<3;k++){
    const a=k*TAU/3+.39,x=1.56*Math.cos(a),z=1.56*Math.sin(a);
    const foot=fit(mastU-z,mastX+x+G.x-road(mastU-z,mastX).x,-1.05);
    b.beam(foot,mh(x*.224,top-.57,z*.224),.121,.139,shade(cold,.88),5);
    b.box(addAt(T,foot,0,1.21,0),.56,.57,.56,grey,0);
    const brace=fit(mastU-z*1.99,mastX+x*1.99+G.x-road(mastU-z*1.99,mastX).x,-.294);
    b.box(addAt(T,brace,0,.253,0),.393,.474,.415,grey,0);
    b.beam(addAt(T,brace,0,.426,0),mh(x*.308,top*.696,z*.308),.043,.044,shade(cold,.682),5);
    for(let j=0;j<5;j++){
      const f=j*.169+.103,g=f+.174,t=k*TAU/3+TAU/3+.39,n=.92-.72*f,m=.92-.72*g;
      b.beam(mh(x*n,top*f,z*n),mh(Math.cos(t)*1.56*m,top*g,Math.sin(t)*1.56*m),.067,.074,shade(cold,1.075),5);
    }
  }
  b.box(mh(0,top-.51,0),.83,.27,.76,shade(cold,1.176),5);
  b.beam(mh(0,top-.48,0),mh(0,top+1.39,0),.115,.105,cold,5);
  b.box(mh(0,top+1.37,0),.24,.18,.23,window,6);
  const dish=(r,t,edge=0)=>mh(-.43+r*Math.cos(t)*.824,top-.27+r*Math.sin(t)*.88+r*Math.cos(t)*.20,.22-r*Math.cos(t)*.452+r*r*.225+edge);
  for(let k=0;k<12;k++){
    const a=k*TAU/12,c=a+TAU/12,z=dish(1.39,a),n=dish(1.39,c);
    b.beam(z,n,.066,.068,shade(worn,.914),5);
    if(k%4!==2)b.tri(dish(0,0),z,n,shade(cold,.86+.12*Math.cos(k*1.89)),5);
    b.beam(dish(.31,a),z,.043,.042,shade(cold,1.086),5);
  }
  b.beam(dish(.06,0,.06),dish(.43,-.24,.881),.095,.094,shade(rust,1.14),5);
  yield;
  // Dim paired reflector shoulders lead to the panorama without narrowing
  // the playable road. Low never drops the essential silhouettes.
  for(const d of [-51.5,-29.1,-7.2,14.4,33.7]){
    const u=length+d,x=-widthAt(u)-1.85,p=fit(u,x,-.19);
    b.box(addAt(T,p,0,.426,0),.273,.86,.274,shade(grey,.871),0);
    b.box(addAt(T,p,0,.839,.104),.239,.101,.091,[.798,.62,.323],5);
  }
}

export const keepAtlasLegacy=({start})=>start<1536;
export function* buildSection(ctx){
  let {THREE:T,group,index,start,length,low,seed,rand,road,ground,widthAt,anchor,zone}=ctx;
  customGround(T,group,'moor');
  const rawGround=ground;
  ground=fitToVisibleSlope(group,ground,length,road);
  lakeSurface(T,group,start,length,anchor,road,low);
  const a=builder(T),mat=worldMaterial(T,'moor',start),regions=[];
  const full=Boolean(ctx.atlasStock)&&start>=1536;
  if(start>=1536)yield* uplandCommons({...ctx,a,ground});
  if(full){
    fellSurface(ctx,mat);
    const wallTurf=[[],[]];
    yield* highMoor({...ctx,ground,a,mat,wallTurf});
    yield* herbarium({...ctx,ground,a,mat},builder,repeat);
    for(let i=0;i<wallTurf.length;i++)if(wallTurf[i].length){
      repeat(T,group,leeHeath(T,random(hash(seed^0x1c93011^i)),i===1,true),mat,wallTurf[i]);
      group.children.at(-1).name='fell / stone wall heather';
      yield;
    }
  }
  const climate=seq(Math.floor(start/7200),15),lichen=climate===3||climate===8,cut=climate===6||climate===1;
  const stands=[[],[],[],[]];
  for(let i=0;i<(full?(low?183:317):(low?397:645));i++){
    const u=rand()*length,s=rand()<.5?-1:1,f=rand();
    const depth=.42+(i%4!==0?11.3:60)*rand()**3.98;
    const x=s*(widthAt(u)+depth);
    const field=.32+.62*(.5+.5*Math.sin((start+u)*.027+x*.22))*f;
    if(rand()>.52+.44*field)continue;
    const kind=(lichen&&rand()>.58)?3:Math.floor(rand()*3);
    const y=Math.min(.673+.301*depth,(.28+.87*rand()**2.51)*(.71+.89*field));
    const sx=y*(.95+.65*rand()),sz=y*(.91+.34*rand()),angle=rand()*TAU,lean=(rand()-.52)*.51;
    // Full rendered sway stays in the verge at the maximum gust.
    const clearance=.234+Math.max(sx,sz)*.879+y*.287+y*y*.889;
    const root=s*(widthAt(u)+Math.max(depth,clearance));
    stands[kind].push([ground(u,root,-.049),sx,y,sz,angle,lean]);
  }
  for(let i=0;i<4;i++){
    yield;
    const b=builder(T);blades(T,b,rand,!low,lichen||i%2===0,i);
    repeat(T,group,b.geometry(),mat,stands[i]);
  }
  for(let i=0;i<(full?(low?21:37):(low?81:136));i++){
    if(i&&i%31===0)yield;
    const u=rand()*length,side=rand()<.43?-1:1,r2=rand();
    const rad=(.13+1.93*r2**2.19)*(cut?1.28:.92),k=.215+.89*rand();
    const x=side*(widthAt(u)+.91+rad*1.21+172*rand()**3.1);
    const p=ground(u,x,-rad*.242);
    boulder(T,a,p,rad,rad*k,rad*(.57+rand()*.86),shade(rock,.83+.3*rand()),rand,rand()>.62?[.568,.572,.31,.44]:null);
    if(rad>.45&&Math.abs(x)<43)regions.push([u+.43*rad,x-.2*rad,rad*1.2,rad*1.4,.467,-.24]);
  }
  if(!full)yield* moorWayside(T,group,a,mat,rand,ground,road,widthAt,start,length,index,low,zone);
  yield* dressOrdinaryCuts(T,group,a,mat,ground,widthAt,start,length,seed,low,regions);
  yield* exposedBeds(T,a,ground,widthAt,start,length,low,regions);
  yield* uplandLookout({T,group,a,mat,ground,road,widthAt,start,length,low,regions,hash,random,builder,boulder,repeat,leeHeath});
  const landmarks=spec.landmarks.map(({km,title},j)=>({u:km*1000-start,title,j})).filter(x=>x.u>=1&&x.u<length-1);
  const chance=rand();
  if(landmarks.length||!full&&chance>.925){
    const {u,title,j}=landmarks[0]||{u:length*(.36+.3*rand()),title:'无名观测点',j:Math.floor(rand()*12)};
    const s=j%2===0?1:-1;
    const off=((a,b,c)=>ground(u+a,b*s,c));
    const shape=j%6;
    if(full&&[1,2,4,10,11].includes(j)){
      // Their purpose-built station, loch works, fold and inn replace the
      // recycled shed. Keep the original navigation plaque below.
    }else if(j===7&&landmarks.length){
      moorWarning(T,group,a,ground,road,rand,zone,u,s,regions);
    }else if(shape===0||j===9){
      for(let n=0;n<5;n++){
        // One older low mast follows the route shoulder instead of hiding
        // among the high units outside the portrait framing on the left.
        const reference=j===9&&landmarks.length&&n===2;
        const us=n*41+u-29,side=24+n*21+5*rand();
        const x=full&&j===6?-(31.6+14.6*n):s*(reference?widthAt(us)+9.7:side);
        const p=ground(us,x,-.41);
        const ht=(full&&j===6?36+10*rand():24+7*rand())*(reference?.57:1),rot=1.17+n*1.42;
        if(reference){
          a.box(addAt(T,p,0,.26,0),1.96,.52,1.92,shade(rock,.762),0);
          a.box(addAt(T,p,0,.49,0),1.67,.17,1.56,shade(rock,.916),0);
          const near=ground(us-1.51,x+1.16,-.17);
          a.box(addAt(T,near,0,.25,0),.534,.726,.391,shade(iron,.965),5);
          a.box(addAt(T,near,0,.399,.205),.367,.318,.019,[.575,.56,.446],5);
          regions.push([us+2.5,x,1.98,7.8,.339,-.42]);
        }
        turbine(T,a,(i,j,k)=>addAt(T,p,i,j,k),ht,rot,rand,j>4&&j!==6);
        rotor(T,group,addAt(T,p,0,ht,ht*.122),ht,rot,j>4&&j!==6,mat,start+us);
        if(n<2)regions.push([us-10,x-4,2.7,15,.374,-.43]);
      }
    } else if(shape===1||shape===4){
      roofShed(T,a,ground,road,u,s*12.7,rand,shape===1?0:1);
      regions.push([u-1.8,s*11.5,5.87,6.21,.484,-.51]);
      for(let i=0;i<6;i++){
        const p=off((i-3)*.681,15.14,1.26);
        a.box(p,.66,2.59,.65,iron,5);
        a.box(addAt(T,p,0,1.14,0),.78,.59,.74,shade(iron,.881),5);
      }
    } else if(j===8&&landmarks.length){
      // The lake wall is on crest, not down the submerged shoulder.
      yield* lochCoping(T,a,ground,widthAt,u,low,random(hash(seed^74912211)),regions);
    } else if(shape===2){
      yield* stoneWall(T,a,rand,ground,u-26,s*8.2,49,1.32,false);
      for(let v=-30;v<=30;v+=10){
        const p=ground(u+v,s*8.63,.99);a.box(p,.163,1.29,.161,iron,5);
      }
    } else if(shape===3){
      const p=off(12,26,0);
      for(let n=0;n<9;n++){
        const t=n/9*TAU,r=11.6+3*rand(),v=u+16+r*Math.sin(t),x=s*(29+r*Math.cos(t));
        const p=ground(v,x,-.314);
        boulder(T,a,p,1.18+.52*rand(),2.32+3.1*rand(),.71+.51*rand(),shade(rock,.7+.36*rand()),rand,null,t*.56);
      }
    } else {
      yield* stoneWall(T,a,rand,ground,u-23,s*8.3,57,.969,true,shade(rock,.89));
      const p=ground(u,s*22,-.31);
      for(let i=0;i<4;i++){
        const j=2.67*i-3.84;
        a.beam(addAt(T,p,j,-.1,0),addAt(T,p,j,5.7+rand()*.9,0),.223,.26,shade(iron,.77),5);
        a.beam(addAt(T,p,j,2.6,0),addAt(T,p,j+2.57,4.13,0),.11,.121,shade(iron,.83),5);
      }
      a.beam(addAt(T,p,-3.81,5.71,0),addAt(T,p,4.42,5.71,0),.186,.217,iron,5);
    }
    if(landmarks.length){
      const wall=j===8, t=u-8;
      const p=wall?ground(t,widthAt(t)+1.538,2.13):off(-8,zone.halfWidth+2,1.71);
      const length=wall?.987:1.86;
      a.beam(addAt(T,p,-.56,-length,0),addAt(T,p,-.56,0,0),.088,.071,iron,5);
      a.beam(addAt(T,p,.56,-length,0),addAt(T,p,.56,0,0),.088,.071,iron,5);
      sign(T,group,p,[title,'THE HIGH MOOR / '+(Math.round(u+start)/1000).toFixed(1)+' KM'],2.24,.91,s*.09);
    }
  } else if(!full&&chance<.199 && climate!==4) {
    const side=(rand()<.5?-1:1);
    yield* stoneWall(T,a,rand,ground,length*.554,side*(zone.halfWidth+3.42),Math.min(length*.32,72+36*rand()),.74+.51*rand(),true);
  }
  if(index%4===2){
    const u=length*.742,side=index%2===0?1:-1,p=ground(u,side*(zone.halfWidth+1.31));
    a.box(addAt(T,p,0,.67,0),.168,1.48,.175,shade(rock,1.42),0);
    a.box(addAt(T,p,0,1.16,.099),.148,.061,.052,[1.03,.701,.244],6);
  }
  if(Math.abs(start+length-zone.length)<.001){
    yield;
    yield* lastRelay(T,a,relaySurface(rawGround,widthAt,ground,length,low),road,widthAt,length,low);
  }
  yield;
  if(full){
    // A tuft is a fraction of a pixel beyond 225 m. Keep trees, outcrops,
    // masonry and landmark silhouettes; only swap the herb layer out.
    const empty=new T.Group();empty.name='distant herb cover';empty.visible=false;
    group.add(empty);
    for(const o of group.children)if(o.isInstancedMesh&&(o.material===mat||o.name.startsWith('fell / tuft ')))
      (group.userData.fieldLod??=[]).push([o,empty]);
  }
  const works=mount(T,group,a,mat);if(works)works.name='moor works';
  softShadows(T,group,regions,ground,[.214,.218,.183]);
}

const airClock={value:0};
function lakeSurface(T,group,start,length,anchor,road,low){
  const pool=pools.find(p=>p.s-p.d<start+length&&p.s+p.d>start);
  if(!pool)return;
  const g=new T.BufferGeometry(),p=[],uv=[],j=[],N=low?9:16,K=Math.ceil(length/(low?12:7));
  for(let z=0;z<=K;z++){
    const u=z/K*length,s=start+u;
    for(let i=0;i<=N;i++){
      const w=pool.x+pool.r*(i/N*2-1),v=road(u,w);
      p.push(v.x,pool.h-anchor.y,v.z);uv.push(w,s);
      if(i&&z){const e=p.length/3-1;j.push(e-N-2,e-N-1,e,e-N-2,e,e-1);}
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(j);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),
      stamp:airClock,profile:{value:new T.Vector4(pool.x,pool.s,pool.r,pool.d)},gold:{value:pool.gold}},
    vertexShader:`varying vec2 uvw;varying vec3 p;
      #include <fog_pars_vertex>
      void main(){uvw=uv;p=(modelMatrix*vec4(position,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`${elevationArt}
      varying vec2 uvw;varying vec3 p;uniform float stamp,gold;uniform vec4 profile;
      #include <fog_pars_fragment>
      void main(){
        float r=length((uvw-profile.xy)/profile.zw);if(r>.99)discard;
        vec2 w=uvw+vec2(stamp*.411,-stamp*.21);
        float f=fb(w*vec2(.731,1.339)),q=fb(w*vec2(2.17,.217));
        vec3 ray=normalize(p-cameraPosition),N=normalize(vec3(.033*cos(w.x*.3+f*1.3),1.,.071*(f-.49)));
        vec3 refl=reflect(ray,N);float fres=pow(1.-abs(ray.y),3.3);
        vec3 deep=mix(vec3(.131,.328,.447),vec3(.264,.411,.42),gold);
        vec3 sky=mix(vec3(.393,.55,.673),vec3(.768,.697,.519),pow(1.-abs(refl.y),2.));
        sky+=pow(max(dot(vec3(.544,.392,-.744),refl),0.),65.)*.321*vec3(1.,.811,.472);
        vec3 col=mix(deep*(.818+.257*f),sky,fres*.82);
        col+=.132*vec3(.724,.83,.905)*smoothstep(.63,.84,q)*f;
        float shallow=smoothstep(.83,.981,r);
        col=mix(col,vec3(.493,.553,.391)*(.751+.291*f),shallow*.58);
        gl_FragColor=vec4(col,1.);
        #ifdef USE_FOG
          vec3 h=max(vec3(0.),pow(clamp(fogColor,0.,1.),vec3(.41667))*1.055-.055);
          float a=1.-exp(-pow(vFogDepth*fogDensity,1.64));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,h,smoothstep(.01,1.,a));
        #endif
      }`});
  const surface=new T.Mesh(g,mat);surface.name="upland water / loch";group.add(surface);
}

function rotor(T,group,p,ht,rot,abandoned,material,here){
  const b=builder(T),at=(x,y,z)=>b.vec(x,y,z);
  const bleach=abandoned?[.691,.633,.519]:wash;
  for(let i=0;i<3;i++){
    const a=i*TAU/3+rot,arm=abandoned&&i===1?.128*ht:.47*ht,W=[.037,.05,.052,.031,.022,.0042];
    for(let j=0;j<5;j++){
      const p=(k,d)=>at(
        Math.cos(a)*(k*.2*arm+.057*ht)+Math.sin(a)*W[k]*ht*.5*d,
        Math.sin(a)*(k*.2*arm+.057*ht)-Math.cos(a)*W[k]*ht*.5*d,
        -(k*.002*ht)+(d===1?.007*ht:0));
      const c=j>3?[.667,.303,.206]:bleach;
      b.quad(p(j,-1),p(j,1),p(j+1,1),p(j+1,-1),c,5);
    }
  }
  const o=mount(T,group,b,material);if(!o)return;
  o.position.copy(p);
  if(!abandoned){
    o.onBeforeRender=()=>{const t=airClock.value,fetch=gustClock(here,t)[1];
      o.rotation.z=t*(.287+fetch*.314)+.133*Math.sin(.622*t)+.086*Math.sin(1.37*t-1.8);
      o.updateMatrix();o.matrixWorld.multiplyMatrices(group.matrixWorld,o.matrix);};
  }
}

const airPhase={value:null},airProjection={value:720};
function gustClock(s,t){
  const pressure=.57+.24*Math.sin(.622*t)+.17*Math.sin(1.37*t-1.8);
  const fetch=.54+.285*Math.sin(.00127*s+.417)+.158*Math.sin(.00421*s-1.83);
  const angle=.233+.541*Math.sin(s*.000413);
  return [pressure,fetch,Math.cos(angle),Math.sin(angle)];
}
function seedwind(T,scene,low){
  const g=new T.BufferGeometry(),p=[],a=[],rnd=random(46223531),center={value:new T.Vector3()};
  for(let i=0;i<(low?644:1230);i++){
    p.push(rnd()*43,rnd()*13,rnd()*68);
    a.push(rnd(),rnd(),rnd());
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('w',new T.Float32BufferAttribute(a,3));
  const mat=new T.ShaderMaterial({uniforms:{stamp:airClock,gust:airPhase,center,pixel:airProjection},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 w;uniform float stamp,pixel;uniform vec4 gust;uniform vec3 center;varying vec2 s;
      void main(){
        vec2 fetch=vec2(gust.z,gust.w);
        vec3 walk=vec3((1.045+w.x*2.849)*stamp*fetch.x+gust.x*sin(stamp*1.337+w.x*43.),
                      .511*sin(stamp*1.21+w.y*37.)-.192*stamp*w.x,
                      (.41+w.y*1.23)*stamp*fetch.y+gust.x*1.12*sin(stamp*.982+w.y*37.));
        vec3 q=mod(position+walk-center+vec3(22.,5.5,61.),vec3(43.,13.,68.))-vec3(22.,5.5,61.);
        vec3 d=mat3(viewMatrix)*q;
        float r=-d.z;
        s=vec2((.13+.254*w.z)*smoothstep(2.918,8.173,r)*(1.-smoothstep(27.,55.,r))*smoothstep(-5.5,-4.2,q.y)*
             (1.-smoothstep(1.6,3.7,q.y))*(.51+.78*gust.x*gust.y),w.y);
        gl_PointSize=clamp((.025+w.z*.091)*pixel/max(2.,r),1.65,9.12);
        gl_Position=projectionMatrix*vec4(d,1.);
      }`,
    fragmentShader:`varying vec2 s;
      void main(){
       vec2 u=gl_PointCoord-.5;
       vec2 q=vec2(.931*u.x-.36*u.y,.36*u.x+.931*u.y)*vec2(.79,1.72);
       float a=(1.-smoothstep(.06,.459,length(q)))*s.x;
       gl_FragColor=vec4(1.,.834+.11*s.y,.479,a);
      }`});
  const o=new T.Points(g,mat);o.frustumCulled=false;o.renderOrder=14;scene.add(o);return center;
}
export function createEnvironment({THREE:T,scene,renderer,low}){
  airPhase.value=new T.Vector4(.551,.46,1,0);
  const center=seedwind(T,scene,low),mod=(n,m)=>((n%m)+m)%m;
  return {update({s,time,camera,origin}){
    airClock.value=time;airPhase.value.set(...gustClock(s,time));
    airProjection.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5;
    center.value.set(mod(camera.position.x+origin.x,43),mod(camera.position.y+origin.y,13),mod(camera.position.z+origin.z,68));
  }};
}

function heatherSprig(T,rand,low,warm){
  const b=builder(T),dark=warm?[.43,.396,.229]:[.29,.357,.238],leaf=warm?[.657,.528,.336]:[.48,.496,.29],
      florets=warm?[.841,.674,.315]:[.593,.361,.472];
  const n=low?23:36;
  for(let j=0;j<n;j++){
    const a=rand()*TAU,r=.05+rand()**1.44*.6,h=(.51-r*.55)*(.5+.42*rand());
    const px=Math.cos(a),pz=Math.sin(a),base=b.vec(px*r*.19,-.016,pz*r*.19);
    const mid=b.vec(px*r*.54,h*.46,pz*r*.54),q=b.vec(px*r,h,pz*r);
    const side=b.vec(pz*.014,0,-px*.014);
    b.tri(base,mid.clone().add(side),mid.clone().sub(side),dark,2);
    b.tri(mid,q,mid.clone().sub(side),dark,2);
    for(let j=0;j<4;j++){
      const t=(j+1)*.211;
      const m=mid.clone().lerp(q,t),w=.07*(1-t*.48);
      for(let s of [-1,1]){
        b.tri(m,m.clone().add(b.vec(pz*s*w,.043,-px*s*w)),m.clone().add(b.vec(.01,.053,.01)),shade(leaf,.74+.39*rand()),2);
      }
    }
    if(rand()>.15){
      const spread=.023+.037*rand(),n=low?2:4;
      for(let i=0;i<n;i++){
        const rot=i*TAU/n+.47*a,cy=h*(.79+.29*rand()),X=q.x+.029*Math.cos(rot),Z=q.z+.029*Math.sin(rot);
        b.tri(b.vec(X-spread*.6,cy-spread*.16,Z-spread*.31),b.vec(X+spread*.66,cy+.009,Z+spread*.44),
              b.vec(X+.022,cy+spread,Z-.02),shade(florets,.737+.41*rand()),4);
      }
    }
  }
  return b.geometry();
}
function* moorWayside(T,group,a,mat,rand,ground,road,widthAt,start,length,index,low,zone){
  const bloom=[[],[]],obs=Math.sin(index*.774)+.35*Math.sin(index*.143);
  for(let j=0;j<(low?47:78);j++){
    const u=rand()*length;
    const x=(rand()>.444?1:-1)*(widthAt(u)+.77+(j%4===0?20:5.61)*rand()**1.74);
    const r=(.38+.83*rand()**1.5)*(1+.31*Math.sin(start*.001+u*.084+x*.53));
    const x1=Math.sign(x)*Math.max(Math.abs(x),widthAt(u)+.36+r*1.09),p=ground(u,x1,-.018);
    const type=rand()>(.36+.193*Math.sin(index*.56+x*.145))?1:0;
    bloom[type].push([p,r,r*(.74+.4*rand()),r,rand()*TAU,(rand()-.5)*.271]);
  }
  for(let i=0;i<2;i++)if(bloom[i].length){yield;repeat(T,group,heatherSprig(T,rand,low,i===0),mat,bloom[i]);}
  const sense=seq(index,7);
  const f=obs<-.11?-1:1,far=widthAt(length*.5)+2.69;
  if(sense===0||sense===4){
    // Hand-laid terrace wool wall broken at a gate, not a track boundary.
    const u=38+27*rand(),run=48+51*rand(),x=far*f;
    yield* stoneWall(T,a,rand,ground,u,x,run,.791+.489*rand(),true,shade(rock,.91));
    yield* stoneWall(T,a,rand,ground,u+run+5.9,x+f*1.03,35+40*rand(),.798,true,shade(rock,.85));
    const p=ground(u+run+3.42,x-f*.11,0);
    const at=(x,y,z)=>addAt(T,p,x,y,z);
    a.beam(at(0,-.25,-2.1),at(0,1.78,-2.1),.194,.179,oak,1);
    a.beam(at(0,-.23,2.1),at(0,1.59,2.1),.193,.175,oak,1);
    for(let i=0;i<4;i++)a.beam(at(0,.372+i*.26,-2.1),at(.062,.372+i*.26,1.81),.086,.109,shade(oak,.874+.071*i),1);
    a.beam(at(.06,.342,-1.96),at(.129,1.212,1.94),.114,.103,shade(oak,.81),1);
    a.box(at(.119,1.293,1.68),.143,.081,.43,iron,5);
  }else if(sense===1||sense===5){
    const phase=33+27*rand(),onCart=f*(far+1.62);
    for(let i=0;i<8;i++){
      const u=phase+i*13.69,p=ground(u,onCart,-.089);
      a.beam(p,addAt(T,p,.13*(rand()-.5),1.17,.164*Math.sin(i)),.126,.148,shade(oak,.791+.194*rand()),1);
      const q=ground(u+13.69,onCart,-.08);
      for(let j=0;j<2;j++){
        const h=.58+j*.371;
        a.beam(addAt(T,p,0,h,0),addAt(T,q,0,h-.053,0),.015,.016,shade(iron,.872),5);
      }
    }
    const p=ground(phase+35,onCart+f*5.91,-.12);
    const base=new T.Vector3(p.x,p.y,p.z);
    for(let i=0;i<3;i++){
      const k=i*TAU/3+1.17;
      a.beam(addAt(T,base,2.45*Math.cos(k),-.45,2.45*Math.sin(k)),addAt(T,base,0,3.42,0),.13,.142,oak,1);
    }
    a.box(addAt(T,base,0,3.12,0),.69,.874,.64,[.564,.438,.31],1);
    a.box(addAt(T,base,0,3.7,0),.227,.514,.232,iron,5);
  }else if(sense===2||sense===3||sense===6){
    // Glacial debris has a very different silhouette from the sheep wall.
    const pivot=65+78*rand(),S=(sense===6?1:f);
    for(let i=0;i<(low?11:21);i++){
      const u=pivot+i*3.28+(rand()-.5)*13.17;
      const r=.17+2.6*rand()**1.71,x=S*(widthAt(u)+2.1+r*.81+5.59*rand()**1.44);
      const stone=shade(rock,.76+.302*rand()),p=ground(u,x,-r*.23);
      boulder(T,a,p,r,r*(.49+.63*rand()),r*(.53+rand()*.49),stone,rand,[.509,.526,.255,.43]);
    }
    // An upright milestone, flaked on the windward edge.
    const p=ground(pivot+12,S*(widthAt(pivot)+1.47),-.03);
    boulder(T,a,p,.491,1.519,.417,shade(rock,.938),rand,[.581,.558,.313,.49]);
    const q=addAt(T,p,0,.83,.46);
    a.box(q,.308,.319,.071,[.192,.264,.304],5);
    for(let i=0;i<2;i++)a.box(addAt(T,q,0,-i*.12,.048),.221,.054,.048,straw,6);
  }
}


function moorWarning(T,group,a,ground,road,rand,zone,u,s,regions){
  const p=ground(u+6.2,s*14.43,-.28),at=(x,y,z)=>addAt(T,p,x,y,z);
  const concrete=[.47,.448,.383],rust=[.534,.298,.196],rack=[.364,.414,.409],
        white=[.728,.738,.704],signal=[.792,.593,.294],dark=[.242,.27,.253];
  // A low slip-formed warning post and an inactive hill weather tower.
  a.box(at(0,.265,0),8.31,1.067,5.71,concrete,0);
  a.box(at(0,1.723,-.021),7.66,2.199,5.21,[.547,.505,.405],0);
  a.box(at(.093,2.794,-.03),8.15,.263,5.63,rack,5);
  a.box(at(.27,2.91,-.043),8.09,.108,5.53,[.472,.478,.411],5);
  for(let j=0;j<19;j++){
    const d=-2.759+j*.29;
    a.beam(at(-3.95,2.951,d),at(4.321,2.968,d),.064,.061,shade(rack,.825+.2*rand()),5);
  }
  a.box(at(-2.04,1.44,2.619),1.211,1.777,.141,dark,5);
  a.box(at(-2.12,1.502,2.707),.721,1.384,.102,shade(rack,.761),5);
  a.box(at(-1.824,1.42,2.787),.069,.341,.041,shade(signal,.62),5);
  a.box(at(1.306,1.859,2.639),2.058,.818,.139,dark,5);
  for(let i=0;i<7;i++){
    const x=.379+i*.309;
    a.beam(at(x,1.462,2.736),at(x+.014,2.272,2.734),.086,.059,shade(rack,.8+.145*rand()),5);
  }
  a.box(at(1.283,1.854,2.756),2.094,.096,.073,rack,5);
  a.box(at(-2.049,.492,2.96),1.889,.271,.832,concrete,0);
  for(let i=0;i<4;i++){
    const stem=(-1.261+i*.781),seg=at(stem,.849,2.703);
    a.box(addAt(T,seg,0,-.041,0),.343,.149,.106,i%2===0?rust:signal,5);
  }
  const signP=at(-.023,2.439,2.778);
  sign(T,group,signP,['六四风警站 · 停用','HIGH WIND SERVICE / OFFLINE'],3.38,.748,0,['#414036','#f0d9a1','#9c6a40']);
  const mast=ground(u+15.9,s*24.2,-.81),m=(x,y,z)=>addAt(T,mast,x,y,z);
  const ht=15.611,foot=1.4;
  for(let i=0;i<4;i++){
    const t=i*TAU/4+.48,bx=foot*Math.cos(t),bz=foot*Math.sin(t);
    const tip=.218/foot;
    const q=m(bx,-.27,bz),top=m(bx*tip,ht,bz*tip);
    a.box(q,.561,.712,.549,concrete,0);
    a.beam(q,top,.119,.107,rack,5);
    const a0=t+TAU/4;
    for(let j=0;j<11;j++){
      const A=j/11,B=(j+1)/11,aa=1.-.84*A,bb=1.-.84*B;
      const h=A*(ht-.31),y=B*(ht-.31);
      a.beam(m(bx*aa,h,bz*aa),m(foot*Math.cos(a0)*aa,h,foot*Math.sin(a0)*aa),.092,.084,shade(rack,.94),5);
      a.beam(m(bx*aa,h,bz*aa),m(foot*Math.cos(a0)*bb,y,foot*Math.sin(a0)*bb),.058,.067,shade(rack,.852),5);
    }
  }
  a.box(m(0,ht,.05),.359,.337,.376,dark,5);
  a.box(m(0,ht+.366,.05),.248,.345,.117,[.371,.237,.151],5);
  a.beam(m(0,ht-.668,.072),m(-2.592,ht-.669,.23),.143,.142,rack,5);
  a.box(m(-2.697,ht-.671,.222),.907,.634,.693,dark,5);
  for(let j=0;j<3;j++)a.box(m(-2.611,ht-.94+j*.211,.592),.761,.057,.046,shade(white,.847),5);
  a.beam(m(.28,ht-1.37,.11),m(2.427,ht-1.37,.35),.107,.109,rack,5);
  const pipe=(u,x)=>ground(u,x,-.22);
  for(let i=0;i<7;i++){
    const S=u-21.81+i*3.648,X=s*(zone.halfWidth+3.088+(i*.071));
    const q=pipe(S,X);
    a.beam(q,addAt(T,q,.061*(rand()-.5),1.372+.19*rand(),0),.116,.201,shade(rack,.79+.22*rand()),5);
    a.box(addAt(T,q,0,1.05,.112),.162,.298,.083,i%2===0?rust:signal,5);
    if(i<6)for(let r=0;r<2;r++)a.beam(addAt(T,q,0,.623+r*.401,0),addAt(T,pipe(S+3.648,X+s*.071),0,.623+r*.399,0),.027,.029,shade(rack,.72),5);
  }
  regions.push([u+4.8,s*14.44,5.1,7.3,.545,-.38]);
  regions.push([u+9.52,s*20.32,2.49,6.14,.524,-.45]);
}


function leeHeath(T,rand,purple,low){
  const b=builder(T),leaf=purple?[.449,.394,.247]:[.558,.536,.262],
    twig=[.356,.284,.189],bloom=purple?[.779,.421,.571]:[.872,.701,.383];
  const n=low?13:22;
  for(let i=0;i<n;i++){
    const a=rand()*TAU,xx=Math.cos(a),zz=Math.sin(a),r=.052+.573*rand()**.76;
    const thick=.026+.025*rand(),h=(.407-.293*r)*(.54+.523*rand()),s=.81+.33*rand();
    const o=b.vec(xx*r*.16,-.04,zz*r*.16);
    const m=b.vec(xx*r*.636,h*.649,zz*r*.636);
    const tip=b.vec(xx*r,h*(1+.15*Math.sin(a)),zz*r);
    const osc=b.vec(zz*thick,0,-xx*thick);
    b.tri(o,m.clone().add(osc),m.clone().sub(osc),twig,2);
    b.tri(m.clone().add(osc),m.clone().sub(osc),tip,shade(leaf,s),2);
    for(let j=1;j<=3;j++){
      const p=m.clone().lerp(tip,j/3),d=1-j*.183;
      b.tri(p,p.clone().add(b.vec(zz*.138*d,.011,-xx*.138*d)),p.clone().add(b.vec(.043,.058,.031)),shade(leaf,.82+.27*rand()),2);
      b.tri(p,p.clone().add(b.vec(-zz*.123*d,.012,xx*.123*d)),p.clone().add(b.vec(.039,.069,.028)),shade(leaf,.72+.22*rand()),2);
      if(i%4!==3){
        const t=1+i*.04,L=.063*(.531+.73*rand());
        b.tri(p,p.clone().add(b.vec(.03+.04*Math.cos(t),L,.009)),p.clone().add(b.vec(.057*Math.sin(t),.034+.019*rand(),-.038)),shade(bloom,.732+.267*rand()),4);
      }
    }
  }
  return b.geometry();
}
function* dressOrdinaryCuts(T,group,a,material,ground,widthAt,start,length,seed,low,regions){
  const rng=random(hash(seed^13047033)),plant=[[],[]];
  const field=moorFacies(start+.42*length);
  const n=low?10:16;
  for(let k=0;k<n;k++){
    const u=(k+rng()*.93)*length/n,s=start+u;
    for(const side of [-1,1]){
      const [cut,all,last,lateral]=moorShelter(s,side);
      const windward=side<0?field[1]:field[2];
      const lee=.31+(1-lateral)*.42+.24*last;
      const patch=.27+.26*Math.sin(s*.03389+side*3.112)+.38*Math.sin(s*.0139+side*1.7)+.19*rng();
      if(rng()<.357-.254*lee||patch<.011+cut*.491)continue;
      const near=rng()>.312;
      const center=widthAt(u)+(near?1.186+3.169*rng()**1.8:5.71+19.22*rng()**1.24);
      const pieces=Math.floor((low?2.45:3.76)+patch*(low?3.9:6.11)+all*.84);
      const taper=.67+.84*rng(),yaw=.43+.36*Math.sin(s*.000413);
      const species=rng()+last*.25+patch*.26>.657?1:0;
      for(let i=0;i<pieces;i++){
        const z=i/pieces,drift=(rng()-.43)*1.91;
        const t=u+(z-.5)*13.81+drift*2.68;
        const height=(.591+.781*rng()**1.93)*taper*(.752+.597*patch);
        const x=side*Math.max(widthAt(t)+.843+1.061*height,center+drift*.92+z*z*(near?1.17:2.65));
        const p=ground(t,x,-.081);
        plant[species].push([p,height*(.84+.62*rng()),height*(.793+.28*rng()),height*(.783+.413*rng()),yaw+TAU*rng(),(rng()-.5)*.18]);
      }
    }
    if(k%6===5)yield;
  }
  for(let i=0;i<2;i++)if(plant[i].length){yield;repeat(T,group,leeHeath(T,rng,i===1,low),material,plant[i]);}
  // Stratum exposures are built from the actual cross-slope, not prefabs
  // sitting at a guessed elevation. Small detached scree stays above road.
  const count=low?41:73;
  for(let i=0;i<count;i++){
    if(i&&i%21===0)yield;
    const u=(i+rng())/count*length,s=start+u,side=rng()<.506?-1:1;
    const [cut,all,last]=moorShelter(s,side);
    const head=widthAt(u);
    if(cut<.17||rng()>.19+.77*cut)continue;
    const e=3.76+10.27*rng()**1.3;
    let x=side*(head+e);
    const A=ground(u,x-.871),B=ground(u,x+.871),L=Math.abs(B.y-A.y)/1.742;
    if(L<.34&&rng()>.24)continue;
    const rockWeight=Math.min(1.58,.491+.72*L);
    const r=(.412+2.293*rng()**1.62)*(.76+.693*cut);
    x=side*Math.max(Math.abs(x),head+1.29+r*1.21);
    const p=ground(u,x+side*r*.271,-r*(.237+.273*L));
    const w=(.82+.84*rng())*r;
    const slate=last>.618?[.395,.371,.423]:[.502,.446,.367];
    const strata=[
      [.697,.605,.468],[.508,.448,.387],[.391,.372,.358]
    ];
    boulder(T,a,p,r,r*(.32+.54*rng()),w,shade(slate,.83+.331*rng()),rng, rng()>.61?[.56,.54,.286,.33]:null);
    for(let j=0;j<(low?2:3);j++){
      const z=(j-.85)*.373,top=ground(u+1.19*z,x+side*(.34+r*.295*j),-.611-.069*z);
      const c=strata[j%strata.length];
      boulder(T,a,top,r*(.62+.133*j),r*(.18+.159*rng())*rockWeight,w*(.57+.127*j),shade(c,.801+.228*rng()),rng,null);
    }
    if(r>.83&&Math.abs(x)<23)regions.push([u+.71*r,x-.49*r,r*1.36,r*1.21,.473,-.27]);
  }
}


function* exposedBeds(T,b,fit,widthAt,start,length,low,shadows){
  if(start+length<102395||start>105124)return;
  const shades=[
    [[.466,.407,.329],[.518,.489,.367],[.477,.513,.317]],
    [[.377,.39,.365],[.479,.485,.434],[.549,.518,.402]],
    [[.338,.372,.368],[.447,.475,.427],[.493,.515,.39]]
  ];
  // Slightly falling sedimentary sheets, not rows of separate boulders.
  // Front fracture, sloped top and rear edge all sample actual triangles.
  const spacing=79;
  for(let key=Math.floor(start/spacing)-1;key<=Math.floor((start+length)/spacing);key++){
    if(key%2)yield;
    const rng=random(hash(key^78193783)),pos=key*spacing+15.5+44.3*rng();
    const t=pos-start,f=benchBelt(pos);
    if(t<18.1||t>length-18.1||f<.14)continue;
    const E=bedToe(pos),x=widthAt(t)+E+2.7;
    const cross=(fit(t,x+2.7).y-fit(t,x-1.38).y)/4.08;
    if(cross<.22&&rng()>.16)continue;
    const angular=.32+.68*rng(),run=12.5+14.7*rng(),dip=(rng()-.52)*1.67;
    for(let k=0;k<(low?2:3);k++){
      if(k===2&&cross<.48&&rng()>.49)continue;
      const middle=t+(k-.78)*5.8,hlen=run*(.47+.18*Math.sin(.96+k*1.89)),field=E+[1.18,5.31,9.96][k];
      const faceHeight=(.46+[.23,.82,1.36][k]+.69*rng())*(.51+.49*f),wd=2.19+[.2,.93,1.53][k]+1.06*rng();
      const c=shades[k];let prev=null;
      const cuts=low?6:8;
      for(let j=0;j<=cuts;j++){
        const q=j/cuts,fade=Math.sin(Math.PI*q)**.773;
        const d=middle+(q-.5)*2*hlen;
        const e=field+(q-.5)*dip+.61*angular*Math.sin(q*10.46+k*.943)+.46*Math.cos(q*13.1+key*.354);
        const land=widthAt(d)+e;
        const r=faceHeight*fade*(.741+.259*Math.sin(q*9.21+.46)**2);
        const rows=[
          fit(d,land+.018,-.145),
          fit(d,land-.18*fade,r*.451+.019),
          fit(d+.31*fade,land+.13,r*.875),
          fit(d+.18,land+wd*.318+.21*fade,r*.547),
          fit(d,land+wd*.773,r*.146),
          fit(d,land+wd,-.149)
        ];
        if(prev)for(let i=0;i<rows.length-1;i++){
          const m=i<2?0:i<4?1:2;
          const tone=shade(c[m],.858+.107*Math.sin(j*2.229+k)+.067*rng());
          b.quad(prev[i],prev[i+1],rows[i+1],rows[i],tone,m===2?2:0);
        }
        prev=rows;
      }
      if(k<2&&cross>.463)shadows.push([middle,widthAt(middle)+field+.43,wd*.65,hlen*.81,.279,.074]);
    }
  }
}

function fitToVisibleSlope(group,ground,length,road){
  const banks=group.children.filter(o=>o.name==='route-ground');
  if(banks.length!==2)return ground;
  const data=banks.map(o=>{
    const a=o.geometry.attributes.position;
    let cols=1;
    while(cols<a.count&&Math.abs(a.getZ(cols)-a.getZ(0))<1e-6)cols++;
    return {array:a.array,cols,rows:a.count/cols-1};
  });
  const lerp=(a,b,f)=>a+(b-a)*f;
  // Packing the same triangle that the viewer sees matters on a steep cut:
  // evaluating only the high frequency analytic height can float a small
  // heather tuft above a sharp lip between the coarse terrain samples.
  return (u,x=0,h=0)=>{
    if(u<0||u>length)return ground(u,x,h);
    const p=road(u,x);
    const positive=x>=0,side=positive?1:-1,mesh=data[positive?1:0];
    const {array:a,rows,cols}=mesh;
    if(cols<2||rows<1)return ground(u,x,h);
    const r=Math.min(Math.floor(u/length*rows),rows-1),k0=r*cols*3,k1=k0+cols*3;
    const y0=-a[k0+2],y1=-a[k1+2],f=clamp((u-y0)/Math.max(1e-6,y1-y0),0,1);
    const px=p.x*side;
    const sample=i=>lerp(a[k0+3*i],a[k1+3*i],f)*side;
    if(px<sample(0)||px>sample(cols-1))return ground(u,x,h);
    let l=0,rh=cols-1;
    while(rh-l>1){const mid=(rh+l)>>1;if(px<sample(mid))rh=mid;else l=mid;}
    const X0=sample(l),X1=sample(rh),M=lerp(a[k0+3*l],a[k1+3*rh],f)*side;
    const Y0=lerp(a[k0+3*l+1],a[k1+3*l+1],f),Y1=lerp(a[k0+3*rh+1],a[k1+3*rh+1],f);
    const Q=lerp(a[k0+3*l+1],a[k1+3*rh+1],f);
    const y=px<M?lerp(Y0,Q,clamp((px-X0)/Math.max(.00001,M-X0),0,1)):
                  lerp(Q,Y1,clamp((px-M)/Math.max(.00001,X1-M),0,1));
    p.y=y+h;return p;
  };
}

