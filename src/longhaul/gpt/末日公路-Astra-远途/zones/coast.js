// Authored coast of the long journey. Distinct macro-bays (not tiled 384m
// scenes) share one continuous coast, with world-anchored terraces and spray.
import {surface as oldSurface} from '../../预览-Astra/js/world.js';
import {atlasAltitude as oldAltitude,atlasCenter as oldCenter,atlasWidth as oldWidth} from '../coast-atlas/js/world.js';
import {hash,mix,noise,smooth,random} from '../world-route.js';
const TAU=Math.PI*2;
const {sin,cos,abs,max,min,floor,exp,hypot}=Math;
const coastSeed=0x3992a451;
const n=(s,w,salt=0)=>noise(s,w,coastSeed^salt);
export const spec={
  id:'coast',label:'悬崖海岸',subtitle:'十道海岬，沿灯塔驶向极夜',length:108000,seed:coastSeed,
  halfWidth:2.21,curvature:1.42,elevation:1.76,baseElevation:125,wetness:.11,fogDensity:.00045,
  keyLight:[.691,.408,-.62],sun:0xffdb91,
  palette:{sky:0x366ad3,horizon:0xf7bda4,fog:0x90abc9,ground:0xc7ac45,shoulder:0xb18b48,asphalt:0x765b42,lane:0xe4d39c},
  landmarks:[
    {km:.52,title:'白浪山脊'}, {km:9.4,title:'七股云瀑',approachKm:9.205},
    {km:18.6,title:'群帆海湾'}, {km:29.2,title:'风车盐田'},
    {km:39.7,title:'蜂巢边墙'}, {km:50.8,title:'金麦海角'},
    {km:61.2,title:'海鸥烟墩'}, {km:72.4,title:'浪蚀拱门',approachKm:72.168},
    {km:84.9,title:'红瓦葡萄港'}, {km:95.8,title:'萤石暮崖'},
    {km:106.7,title:'最后一座灯塔'}
  ]
};
export function roadShape({s,nominal}){
  if(s< -780)return nominal;
  const t=s<0?smooth(-780,-270,s):1;
  return {x:mix(nominal.x,oldCenter(s),t),y:mix(nominal.y,oldAltitude(s),t),w:mix(nominal.w,oldWidth(s),t)};
}
const region=s=>smooth(0,106700,Math.max(0,s));
function edgeLine(s){
  const area=(s-133)/9833;
  const bay=sin(area*TAU)*47+22*sin(area*TAU*1.357+.8);
  return 147+bay+48*n(s,1549,85)+26*n(s,463,913)+12*sin(s*.023);
}
function cliffs(s){
  const b=(s-117)/9156;
  return 133+46*sin(b*TAU+.84)+25*n(s,937,6481)+17*n(s,272,882);
}
function hinge(s){
  return 182+39*cos(s*.000472+.6)+28*n(s,955,7213)+14*n(s,183,6317);
}
export function terrainHeight({s,x,edge,base}){
  const seaward=x>=0,shoulder=3.38+7*n(s+x*.31,48,5545);
  if(seaward){
    const rim=edgeLine(s);
    const exposed=2.2*sin(x*.122+s*.037)+8.4*n(s+x*.29,51,533)+11*n(s+x*.47,133,874)-edge*.208;
    const tallSlice=smooth(rim*.69,rim+33,x);
    const floorY=-7.1-22*smooth(rim,530,x)+4*n(s+x*.8,45,1097);
    let val=mix(exposed,floorY-base,tallSlice);
    if(s<920&&s>-100&&x<104)val=mix(oldSurface(x,s)-base,val,smooth(598,920,s)+smooth(0,1,max(0,x-102))*(1-smooth(598,920,s)));
    return val;
  }
  const x0=-x;
  const valley=-base*.69+14.6*n(s+x*.73,89,503)+2.8*sin(x*.265+s*.052);
  const near=mix(shoulder-edge*.151,valley,smooth(16,97,x0));
  const brink=cliffs(s);
  const ledge=hinge(s)+26*n(s+x*.24,157,5331)-.102*(x0-brink)+24*sin(s*.013+x*.021);
  const shaped=mix(near,ledge,smooth(brink-23,brink+16,x0));
  const crest=darkHills(s,x0);
  return mix(shaped,crest,smooth(brink+186,brink+510,x0));
}
function darkHills(s,x){
  return 242+73*n(s-x*.41,310,5031)+94*n(s+x*.62,740,747)+64*n(s+x*.24,166,8213);
}
const fx=new Map();
function materials(T){
  if(fx.get(T))return fx.get(T);
  const time={value:0},shift={value:new T.Vector3()},blink={value:0};
  const tint=c=>new T.Color(c).convertLinearToSRGB();
  const common=`
  float h(vec2 p){vec3 q=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float s(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float f(vec2 p){return .53*s(p)+.28*s(p*2.12+2.4)+.135*s(p*4.37+.75)+.055*s(p*8.71-4.1);}
  vec3 air(vec3 c,vec3 pos){float d=length(cameraPosition-pos);return mix(c,vec3(.552,.647,.815),1.-exp(-pow(.00063*d,1.38)));}`;
  const vert=`varying vec3 p;varying vec2 st;
    void main(){st=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const paint=(body,trans=false)=>new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vert,
    fragmentShader:common+'\nuniform float time;uniform vec3 shift;varying vec3 p;varying vec2 st;'+body,
    uniforms:{time,shift},transparent:trans,depthWrite:!trans});
  const water=paint(`
    void main(){
      vec2 v=vec2(p.x+shift.x,st.y);
      vec3 eye=normalize(cameraPosition-p);
      float depth=st.x;
      float riffle=f(v*vec2(.18,.53)+vec2(.33,-.62)*time);
      float wind=sin(v.y*2.53+v.x*.71+time*2.4+.43*riffle)+.38*sin(v.x*2.2-v.y*.93+time*2.14);
      float ripple=mix(wind,smoothstep(.22,.76,riffle),.67);
      vec3 N=normalize(vec3(.176*ripple,.83,.107*sin(v.y*1.41+v.x*.32+time*.81)+.091*ripple));
      vec3 ray=reflect(-eye,N);
      float sun=pow(max(.0,dot(ray,normalize(vec3(.691,.408,-.62)))),96.);
      float glint=smoothstep(.61,.83,grain(v,tsDummy()));
      float foam=exp(-abs(depth-2.16-riffle*6.2)*.37)*smoothstep(.37,.65,riffle);
      float fr=pow(1.-clamp(eye.y,0.,1.),4.);
      vec3 c=mix(vec3(.044,.59,.665),vec3(.048,.225,.65),smoothstep(2.,83.,depth));
      c=mix(c,vec3(.291,.429,.815),.78*fr);
      c+=vec3(.065,.09,.13)*ripple;
      c=mix(c,vec3(.81,.948,.956),foam*.88);
      c+=vec3(1.,.892,.68)*sun*(.61+.59*glint);
      gl_FragColor=vec4(air(c,p),1.);
    }`.replace('grain(v,tsDummy())','s(v*1.48)'));
  const waterfall=paint(`
    void main(){
      float y=st.y,u=st.x;
      float bend=.05*sin(u*4.9+y*9.7+time*1.8)*y;
      float braid=f(vec2(u*11.6+bend,y*3.29-time*.73));
      float thread=f(vec2(u*62.0+2.1*bend+y*.39,y*14.-time*5.1));
      float body=braid*.63+thread*.37;
      float side=2.*abs(u-.5)+(y*.39+.12)*(.5-braid);
      if(side>1.0 || (thread<.14&&y>.49))discard;
      vec3 shade=mix(vec3(.396,.64,.815),vec3(.943,.98,.992),smoothstep(.19,.77,body+.13*y));
      shade+=vec3(.101,.076,.041)*smoothstep(.57,.74,braid);
      float thin=1.-smoothstep(.83,1.09,side);
      gl_FragColor=vec4(air(shade,p),.96*thin);
    }`,true);
  const stone=new T.MeshStandardMaterial({roughness:.95,vertexColors:true,side:T.DoubleSide});
  const flora=new T.MeshStandardMaterial({roughness:.98,vertexColors:true,side:T.DoubleSide});
  for(const m of [water,waterfall,stone,flora])m.userData.keepAcrossChunks=true;
  const v={time,shift,blink,tint,water,waterfall,stone,flora};fx.set(T,v);return v;
}
function surface(T,group,rows,cols,material,sample){
  const pos=[],uv=[],ids=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [a,b,c]=sample(i/cols,j/rows);pos.push(...a.toArray());uv.push(b,c);
    if(i&&j){const k=j*(cols+1)+i;ids.push(k-cols-2,k-cols-1,k,k,k-1,k-cols-2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();
  group.add(new T.Mesh(g,material));
}
function batch(T,material){
  const pos=[],color=[],ids=[],palette=new Map();
  const vertex=(x,c,shade)=>{
    if(!palette.has(c))palette.set(c,new T.Color(c));const col=palette.get(c);
    pos.push(x.x,x.y,x.z);color.push(col.r*shade,col.g*shade,col.b*shade);
  };
  const tri=(a,b,c,t,w=1)=>{
    const i=pos.length/3;vertex(a,t,w);vertex(b,t,w);vertex(c,t,w);ids.push(i,i+1,i+2);
  };
  const quad=(a,b,c,d,t,w=1)=>{
    const i=pos.length/3;for(const v of [a,b,c,d])vertex(v,t,w);
    ids.push(i,i+1,i+2,i,i+2,i+3);
  };
  const ring=(o,profile,steps,col,seed=1)=>{
    const base=pos.length/3;
    for(let j=0;j<profile.length;j++){
      const [y,r,p=0,z=0]=profile[j],row=base+j*steps;
      for(let i=0;i<steps;i++){
        const a=i*TAU/steps,dir=r*(.94+.16*sin(a*3+j*.7+seed)+.086*sin(a*5+seed));
        vertex(o.clone().add(new T.Vector3(dir*cos(a)+p,y+.06*r*sin(a*4+seed+j),dir*sin(a)*.87+z)),col,.769+.28*j/(profile.length-1)+.103*cos(a+.56));
        if(j){const p=row+i,q=row+(i+1)%steps;ids.push(p-steps,p,q,q,q-steps,p-steps);}
      }
    }
  };
  const box=(o,w,h,d,col)=>{
    const p=(x,y,z)=>o.clone().add(new T.Vector3(x*w,y*h,z*d));
    quad(p(-.5,0,-.5),p(.5,0,-.5),p(.5,1,-.5),p(-.5,1,-.5),col,.78);
    quad(p(.5,0,-.5),p(.5,0,.5),p(.5,1,.5),p(.5,1,-.5),col);
    quad(p(.5,0,.5),p(-.5,0,.5),p(-.5,1,.5),p(.5,1,.5),col,.9);
    quad(p(-.5,0,.5),p(-.5,0,-.5),p(-.5,1,-.5),p(-.5,1,.5),col,.72);
    quad(p(-.5,1,.5),p(-.5,1,-.5),p(.5,1,-.5),p(.5,1,.5),col,1.11);
  };
  return {tri,quad,ring,box,flush(group){if(!pos.length)return;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(ids);g.computeVertexNormals();
    group.add(new T.Mesh(g,material));
  }};
}
function townHouse(T,b,base,s,o){
  const roof=[0xa14824,0xb74429,0xd17931,0x904029][o%4], wall=[0xd6b386,0xefcda3,0xc9b788][o%3];
  b.box(base,s*.88,s,s*.81,wall);
  const p=(x,y,z)=>base.clone().add(new T.Vector3(x*s,y*s,z*s));
  b.quad(p(-.51,1,-.47),p(-.51,1,.47),p(0,1.47,.47),p(0,1.47,-.47),roof,1.05);
  b.quad(p(.51,1,.47),p(.51,1,-.47),p(0,1.47,-.47),p(0,1.47,.47),roof,.88);
  b.tri(p(-.43,1,.405),p(.43,1,.405),p(0,1.463,.405),wall,.95);
  for(const x of [-.27,.27]){
    b.quad(p(x-.085,.51,.407),p(x+.085,.51,.407),p(x+.085,.816,.407),p(x-.085,.816,.407),0x3c4d6c,.79);
    b.quad(p(x-.118,.475,.409),p(x+.118,.475,.409),p(x+.118,.514,.409),p(x-.118,.514,.409),0xead197,1.07);
  }
  if(o%3!==0)b.box(p(.21,1.1,-.18),s*.129,s*.47,s*.15,wall);
}
export function buildSection({THREE:T,group,index,start,length,low,seed,rand,road,ground,widthAt,anchor}){
  const mat=materials(T), b=batch(T,mat.stone),leaves=batch(T,mat.flora);
  const sideWidth=u=>edgeLine(start+u);
  // Mesh meets precisely at the segment's end; a tiny sea current moves while
  // the surface itself remains exactly level in physical world space.
  surface(T,group,Math.ceil(length/4.5),low?9:18,mat.water,(v,t)=>{
    const u=length*t,s=start+u,coast=sideWidth(u),dx=-17+(low?1350:1790)*v**1.87;
    const p=road(u,coast+dx);p.y=-anchor.y-.7;
    return [p,dx,s];
  });
  const landform=(d)=>sin(d/9833*TAU+.9)*.55+.45*n(d,1280,1071);
  const marker=spec.landmarks.find(v=>v.km*1000>=start-530&&v.km*1000<start+length+530);
  const phase=marker?spec.landmarks.indexOf(marker):floor(start/9800);
  const coastPitch=landform(start+length/2);
  const towns=coastPitch>.21||phase===2||phase===8||start===0;
  const amount=low?48:91;
  // Landmarks use separate batches and independent deterministic placements.
  // Colours and leaf structure vary with the naturally drier headlands.
  for(let j=0;j<amount;j++){
    const u=3+rand()*(length-6);
    let x=(rand()<.57?-1:1)*(13+90*rand()**1.8);
    if(j%8===0)x-=151;
    const p=ground(u,x),g=p.y+anchor.y;
    if(g<3||abs(ground(u,x+1).y-ground(u,x-1).y)>4.7)continue;
    const h=2.1+rand()*4.8,w=h*(.27+rand()*.17);
    leaves.ring(p,[[-.5,h*.047],[h*.48,h*.034],[h*.81,0]],6,0x664531,j);
    const tint=[0x697835,0x6c7b31,0x889036,0x76863b,0x526d32][j%5];
    for(let k=0;k<(low?3:5);k++){
      const a=k*2.399+j*.638,r=w*(.61+.29*rand());
      const branch=p.clone().add(new T.Vector3(w*.76*cos(a),h*(.37+.113*k)+w*.30*rand(),w*.82*sin(a)));
      leaves.ring(branch,[[-r*.43,r*.30],[0,r],[r*.47,r*.806,r*.19],[r*.76,r*.339,r*.28],[r*.79,0,r*.32]],low?7:8,tint,j*.41);
    }
  }
  for(let j=0;j<(low?17:29);j++){
    const u=4+rand()*(length-8),side=j%2?1:-1,x=side*(widthAt(u)+1.9+rand()*13);
    const p=ground(u,x),r=.24+rand()**1.4*2.73;
    if(p.y+anchor.y<1)continue;
    const col=j%4===0?0xa49775:0x857966;
    for(let k=0;k<3;k++)b.ring(p.clone().add(new T.Vector3((k-1)*r*.49,k*r*.13,cos(k*3+j)*r*.25)),
      [[-r*.44,r*.79],[r*.013,r],[r*.31,r*.79,r*.111],[r*.39,r*.49,r*.22],[r*.4,0,r*.24]],7,col,j+k);
  }
  if(towns){
    const fix=44+rand()*218;
    for(let j=0;j<(low?29:60);j++){
      const u=fix+(rand()-.5)*87,x=(phase%3===0?-1:1)*(21+rand()*36);
      if(u<5||u>length-4)continue;
      const p=ground(u,x);if(p.y+anchor.y<2||abs(ground(u,x+1).y-ground(u,x-1).y)>3.9)continue;
      townHouse(T,b,p.clone().add(new T.Vector3(0,-.51,0)),1.45+1.9*rand(),j);
    }
  }
  const windsock=marker&&marker.km*1000>=start&&marker.km*1000<start+length;
  if(windsock){
    const u=marker.km*1000-start;
    const type=phase%4;
    if(type===2 || type===3 || phase===10){
      const x=type===3?-17:21,p=ground(u,x);
      const h=type===2?12.4:type===3?8.9:16.8;
      for(let i=0;i<12;i++){
        const r=2.65-.075*i;
        b.ring(p,[[h*i/12,r],[h*(i+1)/12,r-.041]],low?10:15,i%4===1?0xb0492c:0xeacb8e,i);
      }
      const top=p.clone().add(new T.Vector3(0,h,0));
      b.ring(top,[[0,1.86],[.37,1.93],[1.89,1.81]],14,0x9d703f,4);
      b.ring(top,[[.46,1.71],[1.57,1.71]],9,0xffb448,1);
      b.ring(top,[[1.88,2.01],[2.21,1.99],[3.32,.68],[3.70,.09]],13,0x843724);
    }else{
      const f=phase%2?1:-1;
      for(let j=0;j<55;j++){
        const d=u-23+j*.91;if(d<2||d>length-2)continue;
        const p=ground(d,f*(widthAt(d)+2.18+.31*n(start+d,44,155)));
        for(let k=0;k<4;k++)b.ring(p.clone().add(new T.Vector3(.014*k,.155*k,.054*k)),
          [[-.08,.28-.013*k],[.04,.28],[.175,.243],[.198,.116]],7,0xa99a73,j+k);
      }
    }
  }
  b.flush(group);leaves.flush(group);
  if((!low&&rand()>.26)||index%3===0){
    // Falls are anchored to the wall geometry. Two or three split flows share
    // a headstream, but the thread crystal and volume differ per chute.
    const count=low?1:(coastPitch<-.115?3:2);
    for(let j=0;j<count;j++){
      const centre=24+rand()*(length-49),wide=3.1+rand()*(j?11:15);
      const rim=cliffs(start+centre),upper=ground(centre,-rim-14).y;
      const lower=ground(centre,-rim+23).y;
      if(upper<lower+13)continue;
      surface(T,group,low?14:24,low?9:15,mat.waterfall,(f,t)=>{
        const u=centre+(f-.5)*wide*(1+.64*t*t)+sin(f*13+t*9)*.49*t;
        const x=-rim-11+50*t*t;
        const q=road(u,x);
        q.y=mix(upper+1.54,lower-.61,t*t)+t*.45*cos(f*19);
        return [q,f,t];
      });
    }
  }
}
export function createEnvironment({THREE}){
  const mat=materials(THREE);
  return {update({time,origin}){mat.time.value=time;mat.shift.value.copy(origin);}};
}
