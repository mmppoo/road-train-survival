import * as T from '../../../../../../vendor/three/three.module.min.js';
import {center,surface,coast,valley,clock,origin,random,noise,air} from './world.js';
import {seaWorks} from './sea-works.js';
import {coastTerraces} from './coast-terraces.js';
import {landmarks} from './atlas.js';
const {sin,cos,PI}=Math, tau=2*PI;
const stone=[.617,.553,.442],ochre=[.89,.706,.352],clay=[.728,.239,.108],chalk=[.936,.809,.539],iron=[.318,.264,.221];
const leaves=[.307,.414,.129],timber=[.404,.245,.136];
const mat=new T.ShaderMaterial({
  vertexColors:true,side:T.DoubleSide,uniforms:{stamp:clock,origin},
  vertexShader:`varying vec3 p,dye; varying float kind; attribute float form;attribute vec4 bearing;uniform float stamp;
    void main(){
      vec3 local=position;
      if(abs(bearing.z)>.001){
        float theta=stamp*bearing.z+.18*sin(stamp*.22+bearing.w)+.10*sin(stamp*.091+bearing.w*2.34);
        float c=cos(theta),s=sin(theta);
        local.xy=bearing.xy+mat2(c,s,-s,c)*(local.xy-bearing.xy);
      }
      dye=color;kind=form;p=(modelMatrix*vec4(local,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`${noise} ${air} varying vec3 p,dye;varying float kind;uniform float stamp,origin;
    void main(){
      float r=distance(cameraPosition,p);
      if(smoothstep(310.,493.,r)>stipple())discard;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float l=smoothstep(-.52,.78,dot(n,vec3(.64,.58,-.49)));
      vec2 v=vec2(p.x+.29*(p.z-origin),p.y-.27*(p.z-origin));
      float g=grain(v*vec2(4.3,5.8));
      float tess=1.-smoothstep(.12,.76,length(fwidth(v)));
      vec3 c=dye*mix(vec3(.435,.455,.643),vec3(1.09,1.071,.955),l);
      c*=.822+.31*g;
      if(kind==1.){
        float joint=fract(1.71*p.y+.113*(p.z-origin)+.21*g);
        c*=1.-.24*(1.-smoothstep(.041,.106,joint))*tess;
        float moss=smoothstep(.565,.786,grain(v*.89)+.11*max(n.y,0.));
        c=mix(c,vec3(.354,.419,.115)*(.55+.54*l),moss);
      }else if(kind==2.){
        vec2 q=vec2(p.x+.91*(p.z-origin),p.y)*vec2(3.5,5.6);
        q.x+=.5*mod(floor(q.y),2.);
        float seam=min(fract(q.x),fract(q.y));
        c*=1.+tess*(.144*cos(6.283*q.x)-.38*(1.-smoothstep(.0,.124,seam)));
      }else if(kind==3.){
        c+=vec3(.316,.18,.039)*(1.-smoothstep(.635,1.,sin(.69*stamp+v.y*.17)*.5+.5));
      }else if(kind==4.){
        float wire=grain(vec2(v.x*12.,v.y*1.13));
        c*=.85+.15*wire;
      }else if(kind>4.5 && kind<5.5){
        // Weathered crystalline bedding follows the shatter planes; it is
        // stone, not repeated dressed masonry joints across the stacks.
        float z=p.z-origin;
        vec2 sheet=vec2(p.x+.77*z,p.y-.19*z);
        float broken=grain(sheet*vec2(.71,2.21));
        float seam=abs(fract(.71*p.y+.114*p.x-.07*z+.64*broken)-.5);
        float split=(1.-smoothstep(.019,.099,seam))*(.64+.36*g);
        float streak=noiseAt(sheet*vec2(.184,.529)+vec2(13.9,5.73));
        c*=.904+.19*broken-.21*split*tess;
        c=mix(c,vec3(.535,.416,.251)*(.73+.38*l),.44*smoothstep(.58,.97,streak)*smoothstep(.13,.59,broken));
        float weather=smoothstep(.596,.851,grain(sheet*.66)+.12*max(0.,n.y));
        c=mix(c,vec3(.414,.452,.127)*(.65+.41*l),weather*.58);
        c+=vec3(.061,.045,.023)*smoothstep(.27,.74,l)*smoothstep(.24,.65,broken);
        float spar=(1.-smoothstep(.04,.086,seam))*smoothstep(.58,.78,broken);
        c+=vec3(.127,.225,.207)*spar*tess*(.36+.64*l);
        // Face-aligned shatter cracks, oxidised skins and salt-bright lips.
        // Keep the absolute fibre stationary over the 3072 m camera-origin shift.
        vec2 face=vec2(abs(n.x)>abs(n.z)?z:p.x,p.y);
        vec2 bed=face*vec2(.83,1.91);
        bed.y+=.142*face.x+.228*streak;
        float shell=grain(bed+broken*.36);
        float cleft=abs(fract(bed.x+.23*bed.y+.38*shell+.19*broken)-.5);
        float inlay=(1.-smoothstep(.012,.037+fwidth(cleft),cleft))*smoothstep(.32,.6,shell)*tess;
        float granular=noiseAt(face*vec2(33.,57.)+g);
        c*=.798+.39*shell+.27*(granular-.47)*tess-.405*inlay;
        c+=vec3(.082,.064,.036)*smoothstep(.52,.81,granular)*smoothstep(.36,.83,shell)*tess;
        c=mix(c,vec3(.367,.418,.149)*(.62+.54*l),smoothstep(.44,.74,shell+.27*n.y-.13*streak)*smoothstep(.04,.52,n.y)*.87);
      }else if(kind>5.5){
        vec2 uv=vec2(abs(n.x)>abs(n.z)?p.z-origin:p.x,p.y);
        uv*=vec2(1.27,2.53);uv.x+=.53*mod(floor(uv.y),2.);
        vec2 edge=.5-abs(fract(uv)-.5);
        float mortar=1.-smoothstep(.014,.064,min(edge.x,edge.y)+.045*(g-.5));
        float nearField=1.-smoothstep(.16,.68,length(fwidth(uv)));
        c*=.871+.26*hash(floor(uv))-.25*mortar*nearField+.18*(g-.51);
        c+=vec3(.066,.056,.032)*nearField*(1.-smoothstep(.04,.132,fract(uv.y)));

      }
      gl_FragColor=vec4(atmosphere(c,r),1.);
    }`
});
mat.defaultAttributeValues.bearing=[0,0,0,0];
const fixedBearing=[0,0,0,0];
function model(mark,low){
  const animated=mark.shape==='mills'||mark.shape==='farms';
  const group=new T.Group(),s=mark.km*1000,rng=random(671104+Math.floor(s)*3519);
  const pos=[],dye=[],forms=[],ids=[],bearings=[];
  let rotor=null;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const shift=(p,x,y,z)=>v(p.x+x,p.y+y,p.z+z);
  const land=(x,along=0,y=0)=>v(center(s+along)+x,surface(x,s+along)+y,-along);
  function vertex(p,col,k,light=1){
    const i=pos.length/3;pos.push(...p.toArray());dye.push(...col.map(x=>x*light));forms.push(k);if(animated)bearings.push(...(rotor??fixedBearing));return i;
  }
  function tri(a,b,c,col,k=0,w=1){
    const i=vertex(a,col,k,w);vertex(b,col,k,w);vertex(c,col,k,w);ids.push(i,i+1,i+2);
  }
  function quad(a,b,c,d,col,k=0,w=1){
    const i=vertex(a,col,k,w);vertex(b,col,k,w);vertex(c,col,k,w);vertex(d,col,k,w);ids.push(i,i+1,i+2,i,i+2,i+3);
  }
  function box(p,x,y,z,col,k=0){
    const f=(a,b,c)=>shift(p,a*x,b*y,c*z);
    quad(f(-.5,0,-.5),f(.5,0,-.5),f(.5,1,-.5),f(-.5,1,-.5),col,k,.94);
    quad(f(.5,0,-.5),f(.5,0,.5),f(.5,1,.5),f(.5,1,-.5),col,k,.86);
    quad(f(.5,0,.5),f(-.5,0,.5),f(-.5,1,.5),f(.5,1,.5),col,k);
    quad(f(-.5,0,.5),f(-.5,0,-.5),f(-.5,1,-.5),f(-.5,1,.5),col,k,.91);
    quad(f(-.5,1,-.5),f(.5,1,-.5),f(.5,1,.5),f(-.5,1,.5),col,k,1.079);
  }
  function ring(p,rows,col,k=0,num=12,rough=.038){
    const base=pos.length/3,phase=rng()*tau;
    for(let j=0;j<rows.length;j++){
      const [h,r,dx=0,z=0]=rows[j];
      for(let i=0;i<num;i++){
        const a=i*tau/num,d=r*(1+rough*(sin(a*3+phase)+.61*cos(5*a+phase))), row=base+j*num;
        vertex(shift(p,dx+cos(a)*d,h+.27*r*rough*sin(2*a+phase),z+sin(a)*d),col,k,.977+.061*sin(a+.6));
        if(j){const x=row+i,y=row+(i+1)%num;ids.push(x-num,x,y,y,y-num,x-num)}
      }
    }
  }
  function rail(a,b,w,col=timber){
    const d=b.clone().sub(a).normalize(),r=d.clone().cross(v(0,1,0));
    if(r.lengthSq()<1e-6)r.set(1,0,0);
    r.normalize().multiplyScalar(w);
    const h=d.clone().cross(r);
    const p=(p,f,e)=>p.clone().addScaledVector(r,f).addScaledVector(h,e);
    for(const [f,g,p0,p1] of [[-1,1,-1,-1],[1,1,-1,1],[1,-1,1,1],[-1,-1,1,-1]])
      quad(p(a,f,p0),p(a,g,p1),p(b,g,p1),p(b,f,p0),col,4);
  }
  function masonry(x,from,length,holes=false){
    for(let j=0;j<(low?3:4);j++){
      let d=from+.21*j;
      while(d<=from+length){
        const l=.39+rng()*.67;
        const p=land(x+.26*sin(.114*d),d,.145*j);
        if(!holes||absBreak(d)>1.3){
          ring(p,[[-.16,.25],[-.01,.305],[.16,.286],[.201,.22]],stone,1,6,.12);
          if(j===3&&rng()<.28){
            ring(shift(p,.19,.12,.03),[[-.18,.049],[0,.119],[.12,.075],[.16,0]],leaves,0,6,.22);
          }
        }
        d+=l;
      }
    }
  }
  const absBreak=d=>Math.abs((d+52)%23-13);
  function lighthouse(p,h){
    ring(p,[[-1.8,3.16],[.05,3.25],[.57,2.57]],stone,1,19);
    let v=0;
    for(let j=0;j<9;j++){
      const q=h*j/9,k=h*(j+1)/9,r=2.17-.066*q;
      ring(p,[[q-.016,r],[k+.016,r-.066*(k-q)]],
        j%3===1?[.765,.324,.182]:chalk,1,20,.011);
      v=k;
    }
    ring(p,[[v-.35,1.99],[v+.04,2.21],[v+.31,2.16],[v+.36,1.69]],stone,1,22);
    ring(p,[[v+.36,1.25],[v+1.6,1.25]],ochre,3,12,.0);
    for(let i=0;i<12;i++){
      const a=i*tau/12,b=(i+1)*tau/12,d=1.92;
      const q=(r,h)=>shift(p,d*cos(r),v+h,d*sin(r));
      rail(q(a,.43),q(a,1.25),.029,iron);
      rail(q(a,1.17),q(b,1.17),.032,iron);
      rail(q(a,.75),q(b,.75),.027,iron);
      rail(shift(p,1.26*cos(a),v+.35,1.26*sin(a)),shift(p,1.26*cos(a),v+1.68,1.26*sin(a)),.049,iron);
    }
    ring(p,[[v+1.59,1.61],[v+1.83,1.62],[v+2.71,.50],[v+3.05,.134],[v+3.29,0]],clay,2,18,.016);
    for(let i=0;i<5;i++){
      const a=(i+.37)*tau/5;
      const x=2.17-.066*(.18*h+i*.13*h),d=.19*h+i*.13*h;
      const q=(r,y)=>shift(p,x*cos(r),d+y,x*sin(r));
      quad(q(a-.084,0),q(a+.084,0),q(a+.084,.64),q(a-.084,.64),iron,0,.73);
    }
  }
  function mill(p,h,i,sideWind){
    ring(p,[[-1.1,3.13],[.1,3.21],[h*.65,2.46],[h,2.13]],chalk,1,19,.025);
    ring(p,[[h-.08,2.53],[h+.24,2.59],[h+1.17,1.74],[h+1.91,.16]],clay,2,20,.029);
    const hubY=h*.86+.48,axle=shift(p,0,hubY,2.94);
    rail(shift(p,0,hubY,1.06),axle,.226,iron);
    box(shift(axle,0,-.28,-.11),.61,.55,.44,timber,4);
    const working=i!==2||sideWind,speed=working?.16+.075*rng()+.029*i:0;
    const timberLength=6.14+Math.min(.2,(h-7.4)*.14);
    const deck=s-axle.z,materialSections=[deck-.14,deck+.14];
    const radius=timberLength+.14;
    // Limit each rotor against the actual curved hillside (including lean
    // and the blade plane several metres off the plinth), not a flat y=0.
    const sweepScale=[1,.955,.91,.865,.82,.775,.73].find(scale=>{
      for(let k=0;k<48;k++){
        const a=tau*k/48,r=radius*scale,x=axle.x+r*cos(a),y=axle.y+r*sin(a);
        for(const d of materialSections)if(y<surface(x-center(d),d)+.36)return false;
      }
      return true;
    })??.69;
    rotor=[axle.x,axle.y,speed,.36+6*rng()];
    for(let blade=0;blade<4;blade++){
      const az=.448+PI*.5*blade+(i===2?.31:0);
      const q=(t,k,z=0)=>shift(axle,sweepScale*(t*cos(az)-k*sin(az)),sweepScale*(t*sin(az)+k*cos(az)),z);
      rail(q(0,0),q(timberLength,0),.101,timber);
      rail(q(1.6,.89),q(timberLength-.04,1.02,-.115),.047,timber);
      for(let j=0;j<11;j++){
        const r=1.63+j*.403;
        rail(q(r,0),q(r,1,-.12),.042,timber);
        if(j<8&&!(i===2&&blade%2===1&&j>=4)){
          const span=.92+.028*sin(j*1.37+blade),rip=i===2&&j>3?.08*rng():.02*rng();
          quad(q(r,.063,.023),q(r+.403,.057,.030),q(r+.403,span-rip,-.109),q(r,span,-.123),chalk,0,.887+.096*rng());
        }
      }
    }
    rotor=null;
  }
  function cottage(p,size){
    const x=size*1.063,d=size*.824,h=size*.74;
    const feet=Math.min(-.45,...[-1,1].flatMap(a=>[-1,1].map(b=>{
      const z=s-p.z-b*d*.51;
      return surface(p.x+a*x*.51-center(z),z)-p.y-.34;
    })));
    box(shift(p,0,feet,0),x,h-.03-feet,d,chalk,0);
    box(shift(p,0,feet-.1,0),1.033*x,.27-feet,d*1.033,stone,6);
    const q=(a,b,c)=>shift(p,a*x,b*h,c*d);
    quad(q(-.56,.96,-.61),q(-.56,.96,.61),q(0,1.52,.61),q(0,1.52,-.61),clay,2);
    quad(q(.56,.96,.61),q(.56,.96,-.61),q(0,1.52,-.61),q(0,1.52,.61),clay,2);
    tri(q(-.50,.96,.503),q(.50,.96,.503),q(0,1.52,.503),chalk);
    rail(q(-.58,.942,.601),q(0,1.511,.601),.023,timber);
    rail(q(.58,.942,.601),q(0,1.511,.601),.023,timber);
    for(const v of [-.32,.32]){
      quad(q(v-.099,.361,.505),q(v+.099,.361,.505),q(v+.099,.704,.505),q(v-.099,.704,.505),[.184,.243,.354]);
      rail(q(v-.124,.354,.512),q(v+.124,.354,.512),.04,stone);
      rail(q(v,.38,.517),q(v,.702,.517),.022,chalk);
      rail(q(v-.105,.53,.517),q(v+.105,.53,.517),.019,chalk);
    }
    box(q(.28,1.10,-.19),size*.116,size*.32,size*.145,chalk,1);
    box(q(.28,1.41,-.19),size*.153,size*.056,size*.173,clay,2);
    tri(q(-.50,.96,-.503),q(.50,.96,-.503),q(0,1.52,-.503),chalk);
    const lane=Math.floor(Math.abs(p.x*19+p.z*13))%3;
    for(const f of [-1,1]){
      rail(q(f*.546,.935,.619),q(f*.546,.935,-.619),.06,timber);
      for(const z of [-.259,.249]){
        quad(q(f*.503,.32,z-.102),q(f*.503,.32,z+.102),q(f*.503,.736,z+.102),q(f*.503,.736,z-.102),[.163,.237,.284]);
        rail(q(f*.509,.32,z-.132),q(f*.509,.32,z+.132),.043,stone);
      }
    }
    if(lane!==1){
      const f=lane===0?1:-1;
      quad(q(f*.47,.856,.481),q(f*.47,.856,-.481),q(f*.89,.594,-.481),q(f*.89,.594,.481),clay,2);
      rail(q(f*.86,.57,-.45),q(f*.86,.57,.45),.07,timber);
      for(const z of [-.42,0,.42]){
        const a=q(f*.83,.581,z),m=s-a.z;
        rail(v(a.x,Math.min(a.y-.35,surface(a.x-center(m),m)-.23),a.z),a,.069,timber);
      }
    }
  }
  if(mark.shape==='falls'){
    masonry(-4.3,-49,97,true);
    for(let j=0;j<3;j++){
      const p=land(-6.4,j*3.4-29);box(p,1.02,.39,.36,stone,1);
      box(shift(p,0,.41,.0),1.44,.14,.43,timber,4);
    }
  }
  if(mark.shape==='walls')for(const x of [-4.12,3.97])masonry(x,-102,178,true);
  if(mark.shape==='lighthouse'){
    lighthouse(land(16,-4),mark.km<100?14.7:19.3);
    cottage(land(19,-21),3.75);
    masonry(5.1,-52,65,true);
  }
  if(mark.shape==='mills'||mark.shape==='farms'){
    for(let j=0;j<3;j++)mill(land(16.9+j*9.3,(j-1)*21.6),7.4+j*.73,j,mark.shape==='farms');
    for(let j=0;j<5;j++)cottage(land(-13-j*2.2,-65+j*10.4),2.2+rng()*.51);
    for(let j=0;j<(low?26:46);j++){
      const p=land(-15-rng()*26,-37+rng()*67,.54);
      const a=.35+1.31*rng(),q=(f,d,h)=>shift(p,f*cos(a)-d*sin(a),h,f*sin(a)+d*cos(a));
      for(let j=0;j<14;j++){
        const az=j*tau/14,b=(j+1)*tau/14,w=.49+.09*rng();
        quad(q(-.48,w*cos(az),w*sin(az)),q(.48,w*cos(az),w*sin(az)),q(.48,w*cos(b),w*sin(b)),q(-.48,w*cos(b),w*sin(b)),ochre,4);
        tri(q(.49,0,0),q(.49,w*cos(az),w*sin(az)),q(.49,w*cos(b),w*sin(b)),ochre,4,.88);
      }
    }
  }
  if(mark.shape==='harbour'){
    for(let j=0;j<(low?23:45);j++){
      const d=(j%8)*7.5-34+1.5*rng();
      const x=17+Math.floor(j/8)*8.32+3.8*rng();
      cottage(land(x,d,-.16),2.25+rng()*2.19);
    }
    masonry(4.48,-62,106,true);
  }
  seaWorks({mark,low,pos,land,v,shift,vertex,ids,quad,tri,rail,box,ring});
  if(s>=7000)coastTerraces({mark,low,land,v,shift,vertex,ids,quad,tri,rail,box});
  if(pos.length){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(dye,3));
    geom.setAttribute('form',new T.Float32BufferAttribute(forms,1));
    if(animated)geom.setAttribute('bearing',new T.Float32BufferAttribute(bearings,4));
    geom.setIndex(ids);
    if(animated){geom.computeBoundingSphere();geom.boundingSphere.radius+=13;}
    const mesh=new T.Mesh(geom,mat);
    mesh.castShadow=!animated;
    group.add(mesh);
  }
  return group;
}
export function atlasFeatures(scene,low){
  let active=null,group=null;
  return d=>{
    const mark=landmarks.find(v=>v.shape&&d>v.km*1000-734&&d<v.km*1000+178);
    if(mark!==active){
      if(group){
        scene.remove(group);
        for(const o of group.children)o.geometry.dispose();
      }
      active=mark;group=mark?model(mark,low):null;
      if(group)scene.add(group);
    }
    if(group)group.position.z=origin.value-active.km*1000;
  };
}
