// One batched, fog-aware mesh per section. Architecture coordinates are local
// to the streaming origin; metre-space material UVs survive rebasing.
const hash=`
float h(vec2 p){vec3 f=fract(p.xyx*vec3(.1031,.11369,.13787));f+=dot(f,f.yzx+21.7);return fract((f.x+f.y)*f.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float grain(vec2 p){return .53*n(p)+.28*n(p*2.17+5.9)+.19*n(p*4.27+13.3);}`;
const breeze={value:0};
export function setBreeze(time){breeze.value=time;}
const vertex=`
attribute vec3 dye,kind;varying vec3 W,C,K,L;varying vec2 st;uniform float timeBreeze;
#include <fog_pars_vertex>
void main(){
 st=uv;C=dye;K=kind;L=position;
 if(kind.x>14.5&&kind.x<15.5){
   float whip=(.55+.45*sin(timeBreeze*.391+L.z*.039))*smoothstep(.013,.34,uv.y);
   L.x+=.038*whip*sin(timeBreeze*1.11+L.z*.437+L.y*.789);
   L.z+=.019*whip*cos(timeBreeze*1.31+L.x*.432);
 }
 vec4 pt=modelMatrix*vec4(L,1.);W=pt.xyz;
 vec4 mvPosition=viewMatrix*pt;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const fragment=hash+`
varying vec3 W,C,K,L;varying vec2 st;uniform vec3 warmLight,coldLight,sunVector;
#include <fog_pars_fragment>
void main(){
  vec3 normal=normalize(cross(dFdx(W),dFdy(W))+vec3(0.,.00001,0.));
  vec3 c=C;float g=grain(st*.43+K.z), sun=max(0.,dot(normal,sunVector));
  if(K.x<.5)c*=.83+.35*g;
  else if(K.x<1.5){
    vec2 tile=st/vec2(K.y<.5?2.15:K.y<1.5?3.19:2.81,K.y>1.5?3.61:3.27);
    vec2 f=fract(tile),a=abs(f-.5), aa=max(vec2(.008),fwidth(tile)*.62);
    float seed=h(floor(tile)+K.z), b=h(vec2(floor(tile.y),K.z));
    vec2 me=K.y<.5?vec2(.329,.337):K.y<1.5?vec2(.423,.305):vec2(.467,.403);
    vec2 rim=1.-smoothstep(me-aa,me+aa,a);
    float win=rim.x*rim.y;
    c*=.72+.23*g+.18*b;
    float m=1.-smoothstep(.011,.035+aa.x,abs(f.x-.5));
    // Directional environment reflection + grazing-angle Fresnel.
    vec3 o=normalize(cameraPosition-W), rv=reflect(-o,normal);
    float f0=.045+.955*pow(1.-abs(dot(o,normal)),5.);
    float horizon=smoothstep(-.15,.81,rv.y);
    float az=max(0.,dot(rv,sunVector));
    vec3 env=mix(vec3(.486,.401,.343),vec3(.441,.557,.674),horizon);
    env+=vec3(.37,.231,.131)*pow(az,20.);
    vec3 glass=mix(vec3(.129,.174,.218),env,.41+.46*f0+.11*sun)*(.61+.53*seed);
    glass*=1.-.44*m;
    glass=mix(glass,vec3(.049,.063,.075),step(seed,.084)*.96);
    float shard=step(.77,f.y*.78+.17*n(st*8.2)+.33*f.x);
    glass=mix(glass,vec3(.076,.077,.071),shard*step(.942,seed)*.9);
    float light=step(.97,seed)*step(.7,b);
    c=mix(c,mix(glass,vec3(.812,.637,.41),light),win);
  }else if(K.x<2.5||(K.x>15.5&&K.x<16.5)){
    vec2 b=st/vec2(.395,.145);b.x+=mod(floor(b.y),2.)*.5;
    vec2 f=abs(fract(b)-.5), a=max(vec2(.007),fwidth(b)*.72);
    float joint=1.-(1.-smoothstep(.449-a.y,.491+a.y,f.y))*(1.-smoothstep(.465-a.x,.494+a.x,f.x));
    c=mix(c*(.73+.315*h(floor(b)+K.z)+.183*g),vec3(.382,.352,.294),joint*.66);
    float damp=n(st*vec2(3.4,.135)+K.z);
    c*=1.-.159*smoothstep(.55,.8,damp)*(.42+.58*g);
    c=mix(c,vec3(.53,.466,.352),.154*smoothstep(.66,.84,g));
    if(K.x>15.5){
      // Water ingress follows the wall rather than each facade component's UV.
      vec2 masonry=vec2(dot(L.xz,vec2(.572,.820)),L.y);
      float edgeDirt=1.-smoothstep(.10,1.65,st.y+.23*n(masonry*vec2(2.9,1.61)));
      float run=grain(masonry*vec2(1.18,.154)+12.37);
      float plaster=grain(masonry*vec2(.631,.822)+2.47);
      float damp=smoothstep(.51,.79,run+.21*edgeDirt);
      float repair=smoothstep(.625,.748,plaster+.06*n(masonry*2.23));
      c*=.98-.377*damp-.134*edgeDirt+.09*n(masonry*12.51);
      c=mix(c,vec3(.54,.506,.449),repair*.30);
    }
  }else if(K.x<3.5){
    float form=1.-smoothstep(.011,.031+fwidth(st.y),abs(fract(st.y/.71)-.5));
    c*=.66+.48*g+.119*n(st*28.)-.105*form-.26*smoothstep(.55,.82,n(st*vec2(7.73,.31)));
  }else if(K.x<4.5){
    float oxide=grain(st*1.58+K.z)*.79+.21*n(st*12.7);
    c*=.82+.31*g+.26*sun;
    c=mix(c,vec3(.405,.228,.137),smoothstep(.48,.763,oxide)*.78);
  }else if(K.x<5.5){
    float strata=st.y+.22*st.x+.81*n(st*.065)+.11*n(st*.51);
    float ribs=pow(.5+.5*sin(strata*2.7),3.);
    float breaks=n(st*vec2(.31,2.87));
    c*=.58+.41*g+.116*n(st*5.7)+.22*ribs-.139*smoothstep(.58,.71,breaks);
  }else if(K.x<6.5){
    c*=.68+.52*g+.12*n(st*31.);
    float rim=1.-abs(dot(normal,normalize(cameraPosition-W)));
    c+=.098*rim*sun;
  }else if(K.x<7.5){
    float grainHigh=n(st*8.6+K.z);
    c*=.69+.38*g+.19*grainHigh;
    c=mix(c,vec3(.649,.245,.083),smoothstep(.53,.86,grain(st*vec2(.81,.37)+K.z))*.57);
  }else if(K.x<8.5){
    c=mix(c*.73,c*1.15,sun);
  }else if(K.x<9.5){
    vec2 pt=st*vec2(1.06,.98),cell=floor(pt);
    vec2 f=abs(fract(pt)-.5);
    float a=.021+min(.11,length(fwidth(pt))*.36);
    float seam=smoothstep(.465-a,.481+a,max(f.x,f.y));
    float pit=grain(st*.92+K.z);
    c*=.74+.20*pit+.203*h(cell+K.z)+.131*n(st*12.51);
    c=mix(c,vec3(.384,.359,.305),seam*.56);
    c=mix(c,vec3(.341,.373,.27),smoothstep(.59,.75,grain(st*.47+K.z))*.46);
  }else if(K.x<10.5){
    float grit=n(st*14.91);
    c*=.76+.208*g+.15*grit;
    c=mix(c,vec3(.225,.279,.286),.37*smoothstep(.61,.83,grain(st*vec2(3.8,.48)+K.z)));
    vec3 outDir=normalize(cameraPosition-W),mir=reflect(-outDir,normal);
    float glancing=pow(1.-abs(dot(normal,outDir)),4.);
    vec3 glance=mix(vec3(.104,.078,.061),vec3(.175,.214,.227),smoothstep(-.15,.44,mir.y));
    c+=glance*glancing*(.49+.51*sun)+vec3(.131,.086,.046)*pow(max(0.,dot(mir,sunVector)),19.)*g;
  }else if(K.x<11.5){
    vec2 p=vec2(L.z+.71*L.x,L.y+.136*L.x);
    float strata=p.y+.249*sin(p.x*.083)+.41*n(p*vec2(.33,.35))+.08*n(p*1.7);
    float rib=.55-.5*sin(strata*3.05);
    float dep=grain(p*vec2(.54,.69));
    float dust=grain(p*2.66);
    float irr=n(p*vec2(4.11,11.53));
    c*=.61-.098*pow(rib,2.3)+.27*dep+.22*dust+.129*irr;
    c=mix(c,vec3(.346,.307,.249),smoothstep(.62,.81,grain(p*.32))*.51);
  }else if(K.x<12.5){
    c*=.49+.36*g+.15*n(st*10.79);
  }else if(K.x<13.5){
    vec2 p=L.xz;float k=grain(p*.49),f=grain(p*.83+K.z);
    c*=.54+.47*k+.146*n(p*6.1);
    c=mix(c,vec3(.384,.341,.247),smoothstep(.54,.74,f)*.61);
  }else if(K.x>16.5){
    // This coal cut has bedding parallel to the surveyed slope; angled
    // transverse fractures expose a little scatter and ochre post-oxidation.
    vec2 p=vec2(-L.z+K.z,L.y+.155*L.x+K.y), G=p+vec2(0.,.53*n(p*.191));
    float l=G.y+1.25*grain(G*vec2(.123,.716))+.29*n(G*2.43);
    float beds=smoothstep(.61,.92,sin(l*8.64+1.03*n(G*vec2(.39,1.43)))*.5+.5);
    vec2 fault=vec2(G.x*.674+G.y*1.63,G.y*.86);
    float splits=pow(abs(fract(fault.x+.86*grain(fault*.452))-.5)*2.,19.);
    float pore=grain(p*2.37), dry=grain(G*vec2(.225,1.52));
    float chip=n(G*vec2(4.9,12.11));
    c*=.66+.30*pore+.20*dry+.125*chip-.135*beds-.19*splits;
    float wash=smoothstep(.615,.817,grain(p*vec2(.48,.277))+.14*n(G*5.51));
    c=mix(c,vec3(.422,.350,.282),wash*(K.x>17.5?.19:.33));
    if(K.x>17.5)c+=vec3(.082,.069,.051)*smoothstep(.68,.85,chip+.17*beds)*(.24+sun);
  }else if(K.x>14.5){
    c*=.686+.52*g+.116*n(st*29.3);
    float rim=1.-abs(dot(normal,normalize(cameraPosition-W)));
    c+=.071*rim*sun;
  }else{
    // Diffuse bounce through both adits, old liner joints, and warm pools.
    float u=-L.z-K.z, shade=smoothstep(.031,.96,K.y);
    vec2 p=vec2(u,L.y+.23*L.x);
    float moss=grain(p*vec2(.23,.39)),flecks=n(p*9.6);
    float seamA=1.-smoothstep(.019,.065+fwidth(u),abs(fract(u/6.6)-.5)*6.6);
    float seamB=1.-smoothstep(.015,.053+fwidth(L.y),abs(fract(L.y/1.26+.12*n(p*.25))-.5)*1.26);
    float lamp=abs(fract((u-11.7)/14.04+.5)-.5)*14.04;
    float lobe=.83*exp(-lamp*lamp*.14)*(1.-.44*abs(normal.y));
    c*=.69+.24*moss+.14*flecks-.13*seamA-.125*seamB;
    c*=mix(vec3(.982,.996,1.024),vec3(.378,.422,.466),shade);
    c+=vec3(.127,.089,.047)*lobe*(.75+.25*flecks);
  }
  c*=mix(coldLight,warmLight,clamp(.13+.78*sun+.11*normal.y,0.,1.));
  gl_FragColor=vec4(c,1.);
  #include <fog_fragment>
}`;
function makeMat(T,theme){
  return new T.ShaderMaterial({fog:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),timeBreeze:breeze,
      warmLight:{value:new T.Vector3(...(theme==='mine'?[1.08,1.00,.87]:[1.16,1.013,.84]))},
      coldLight:{value:new T.Vector3(...(theme==='mine'?[.69,.78,.87]:[.607,.709,.826]))},
      sunVector:{value:new T.Vector3(...(theme==='mine'?[.49,.55,-.61]:[.32,.25,-.894])).normalize()}}});
}
export function kit(T,group,theme){
  let pos=[],dye=[],kinds=[],uv=[],ix=[],shPos=[],shUv=[],shA=[];
  const colorMemo=new Map();
  function rgb(c){
    let a=colorMemo.get(c);
    if(!a){a=[(c>>>16)/255,(c>>>8&255)/255,(c&255)/255];colorMemo.set(c,a);}
    return a;
  }
  function pt(p,c,k,u,v,sty,key){pos.push(p.x??p[0],p.y??p[1],p.z??p[2]);dye.push(...rgb(c));kinds.push(k,sty,key);uv.push(u,v);}
  const add=(a,b,f=1)=>[a[0]+b[0]*f,a[1]+b[1]*f,a[2]+b[2]*f];
  const arr=p=>[p.x??p[0],p.y??p[1],p.z??p[2]];
  function quad(a,b,c,d,col,k=0,w=1,h=1,sty=0,key=0){
    const N=pos.length/3;
    if(Array.isArray(sty)){pt(a,col,k,0,0,sty[0],key);pt(b,col,k,w,0,sty[1],key);pt(c,col,k,w,h,sty[2],key);pt(d,col,k,0,h,sty[3],key);}
    else {pt(a,col,k,0,0,sty,key);pt(b,col,k,w,0,sty,key);pt(c,col,k,w,h,sty,key);pt(d,col,k,0,h,sty,key);}

    ix.push(N,N+1,N+2,N,N+2,N+3);
  }
  function tri(a,b,c,col,k=0,w=1,h=1,key=0,sty=0){
    const N=pos.length/3;pt(a,col,k,0,0,sty,key);pt(b,col,k,w,0,sty,key);pt(c,col,k,.37*w,h,sty,key);ix.push(N,N+1,N+2);
  }
  // y is the bottom; yaw rotates detail around its footing, not the ribbon.
  function box(P,w,h,d,col,k=0,yaw=0,sty=0,key=0){
    const [x,y,z]=arr(P), c=Math.cos(yaw),s=Math.sin(yaw);
    const a=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+c*u+s*v,y,z+c*v-s*u]);
    const b=a.map(p=>add(p,[0,h,0]));
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i],col,k,i%2?d:w,h,sty,key+13.3*i);}
    quad(b[0],b[1],b[2],b[3],col,k===1?3:k,w,d,sty,key);
    if(h<2.8&&y>.6)quad(a[3],a[2],a[1],a[0],col,k===1?3:k,w,d,sty,key);
  }
  function beam(A,B,r,c,k=0,sty=0,key=0){
    const a=arr(A),b=arr(B), x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=Math.hypot(x,y,z)||1,m=Math.hypot(x,z);
    const U=m<.0001?[r,0,0]:[-r*z/m,0,r*x/m],V=m<.0001?[0,0,r]:[-r*x*y/m/l,r*m/l,-r*z*y/m/l];
    const A0=add(a,U),A1=add(a,V),A2=add(a,U,-1),A3=add(a,V,-1);
    const B0=add(b,U),B1=add(b,V),B2=add(b,U,-1),B3=add(b,V,-1);
    quad(A0,A1,B1,B0,c,k,r*1.42,l,sty,key);quad(A1,A2,B2,B1,c,k,r*1.42,l,sty,key);quad(A2,A3,B3,B2,c,k,r*1.42,l,sty,key);quad(A3,A0,B0,B3,c,k,r*1.42,l,sty,key);
  }
  function shade(P,rx,rz,alpha=.53,yaw=0){
    const [x,y,z]=arr(P),c=Math.cos(yaw),s=Math.sin(yaw);
    const d=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(const i of [0,1,2,0,2,3]){
      const [u,v]=d[i];
      shPos.push(x+c*u*rx+s*v*rz,y,z+c*v*rz-s*u*rx);shUv.push(u,v);shA.push(alpha);
    }
  }
  function shadeGrid(receive,alpha=.53,columns=6,rows=7){
    const C=columns+1, points=new Float64Array(C*(rows+1)*5);
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const u=i*2/columns-1,v=j*2/rows-1,p=receive(u,v),k=(j*C+i)*5;
      points[k]=p.x??p[0];points[k+1]=p.y??p[1];points[k+2]=p.z??p[2];
      points[k+3]=u;points[k+4]=v;
    }
    const put=i=>{const k=i*5;shPos.push(points[k],points[k+1],points[k+2]);shUv.push(points[k+3],points[k+4]);shA.push(alpha);};
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      const k=j*C+i;put(k);put(k+1);put(k+C+1);put(k);put(k+C+1);put(k+C);
    }
  }
  function flushShade(){
    if(!shPos.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(shPos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(shUv,2));
    g.setAttribute('alpha',new T.Float32BufferAttribute(shA,1));
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`attribute float alpha;varying vec3 W;varying vec2 st;varying float a;void main(){a=alpha;st=uv;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
      fragmentShader:`varying vec3 W;varying vec2 st;varying float a;void main(){float m=(1.-smoothstep(.022,1.,dot(st,st)))*(1.-smoothstep(40.,110.,distance(W,cameraPosition)));gl_FragColor=vec4(.13,.145,.137,a*m);}`
    });
    const mesh=new T.Mesh(g,mat);mesh.name='zone contact shade';mesh.renderOrder=6;group.add(mesh);
    shPos=[];shUv=[];shA=[];
  }
  function* finish(){
    if(!pos.length)return;
    // A streamed chunk owns these buffers. Staging independently keeps a
    // dozens-of-thousands-vertex chunk from monopolizing the render frame.
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));pos=[];yield;
    g.setAttribute('dye',new T.Float32BufferAttribute(dye,3));dye=[];yield;
    g.setAttribute('kind',new T.Float32BufferAttribute(kinds,3));kinds=[];yield;
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));uv=[];yield;
    g.setIndex(ix);ix=[];yield;
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,makeMat(T,theme));mesh.name=theme==='city'?'city architecture and terrain props':'mine terrain props';group.add(mesh);yield;
    flushShade();
  }
  function shrub(P,r,rand,c,N=7){
    const [x,y,z]=arr(P);
    for(let j=0;j<N;j++){
      const a=j*2.399, l=r*(.47+rand()*.61), H=r*(.20+rand()*.48), w=(.12+rand()*.18)*l;
      const q=(u,v)=>[x+Math.cos(a)*l*u+Math.sin(a)*w*v,y+Math.sin(u*2.15)*H,z+Math.sin(a)*l*u-Math.cos(a)*w*v];
      for(let f of [-1,1]){quad(q(.12,0),q(.31,f),q(.64,f*.72),q(.50,0),c,15,.79*r,.31*r);quad(q(.56,0),q(.73,f*.74),q(1.,f*.51),q(.90,0),c,15,.67*r,.22*r);}
    }
  }
  function tree(P,H,rand,color,low,spread=1){
    const A=arr(P),t=(x,y,z)=>add(A,[x,y,z]),offset=(rand()-.5)*H*.22*spread,p=t(offset,H*.53,0);
    beam(t(0,-.22,0),p,H*.034,0x605947,6);beam(p,t(offset*.71,H*.84,-.07),.013*H,0x6d5d44,6);
    for(let j=0;j<(low?5:7);j++){
      const a=j*2.399,r=H*(.15+.238*rand())*spread,x=Math.cos(a)*r,z=Math.sin(a)*r,y=H*(.46+j*.087),m=t(offset+x*.53,y-H*.14,z*.63),n=t(offset+x,y,z);
      beam(t(.4*offset,H*(.353+.034*j),0),m,H*.012,0x6f5842,6);beam(m,n,H*.0061,0x66503a,6);
      if(j%5!==1)shrub(n,H*(.177+.05*rand())*(.28+.72*spread),rand,color,low?6:10);
      if(!low)shrub(t(offset+x*.84,y-.73,z*.81),H*.153*(.28+.72*spread),rand,color,6);
    }
  }
  return {quad,tri,box,beam,tree,shrub,shade,shadeGrid,finish,add,arr};
}

export function driftingDust(T,scene,low,seed,theme){
  const count=low?226:523, a=[], roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let j=0;j<count;j++)a.push(roll(),roll(),roll());
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  const uniforms={clock:{value:0},altitude:{value:0},amount:{value:.0},site:{value:theme==='mine'?1:0}};
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float clock,altitude,amount,site;varying float light,phase;
      void main(){
        vec3 t=position;
        vec3 p=vec3(cameraPosition.x+(t.x-.5)*31.+sin(clock*.439+t.z*134.)*.62,
          altitude+pow(t.y,1.68)*11.72+sin(clock*.319+t.x*115.)*.41,
          cameraPosition.z-mod(t.z*101.+clock*(.17+.28*t.x),101.));
        vec4 v=viewMatrix*vec4(p,1.);
        float depth=max(-.1,-v.z);
        float wind=.57+.43*sin(p.y*.51-p.z*.16+clock*.069)*sin(p.x*.63-clock*.11);
        light=wind*amount*smoothstep(.3,4.7,depth)*(1.-smoothstep(35.,85.,depth));
        light*=smoothstep(.055,.52,t.y)*(1.-smoothstep(.61,1.,t.y));
        phase=t.x;gl_PointSize=clamp((24.+29.*t.x)/max(1.8,depth),1.,3.43);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform float site;varying float light,phase;
      void main(){float a=1.-smoothstep(.05,.52,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(vec3(1.,.802,.512),vec3(.946,.789,.563),site),a*a*light*(.21+.55*phase));}`
  });
  const mesh=new T.Points(g,m);mesh.name='near air particulate';mesh.frustumCulled=false;scene.add(mesh);
  return (time,altitude,amount)=>{uniforms.clock.value=time;uniforms.altitude.value=altitude;uniforms.amount.value=amount;};
}


/** The East Bay branch siding and retaining wall share an authored datum.
 * S is measured relative to the city→mine boundary, not to a chunk start. */
export function* freightLink({K,ground,road,widthAt,from,to,zero,low=false}){
  const {quad,tri,beam,box,shadeGrid,arr,add}=K;
  if(to-from<.15)return;
  const step=3.6;
  const xAt=d=>-9.34-.51*Math.sin((d+127)*.0129)-2.78*(1.-Math.min(1,Math.max(0,(d+226)/111)));
  const pt=(d,x,h=0)=>arr(ground(d-zero,x,h));
  const yaw=d=>{
    const a=road(d-zero-1),b=road(d-zero+1);
    return Math.atan2(a.x-b.x,a.z-b.z);
  };
  const grid=[from];
  for(let d=Math.ceil(from/step)*step;d<to;d+=step)if(d>from+.0001)grid.push(d);
  grid.push(to);
  for(let j=1;j<grid.length;j++){
    const a=grid[j-1],b=grid[j],x=xAt(a),y=xAt(b),
      H=d=>d<-174?.177+(.21*Math.max(0,d+208)/34)*.26:.231;
    quad(pt(a,x-1.26,.13),pt(b,y-1.26,.13),pt(b,y+1.24,.129),pt(a,x+1.24,.129),0x776957,9,b-a,2.5,0,19.);
    for(const q of [-.69,.69]){
      const A=pt(a,x+q,H(a)),B=pt(b,y+q,H(b));
      beam(A,B,.042,0x857260,4);
      if(!low)beam(add(A,[0,.043,0]),add(B,[0,.043,0]),.014,0xa09378,4);
    }
    if(j%9===0)yield;
  }
  for(let d=-246+Math.max(0,Math.ceil((from+246)/2.05))*2.05,j=0;d<to;d+=2.05,j++){
    box(pt(d,xAt(d),.158),1.81,.046,.174,0x8b735d,6,yaw(d));
    if(j%17===0)yield;
  }
  const shape=d=>Math.pow(Math.max(0,Math.sin(.124+d*.013)+.45),.91)*.15;
  const level=d=>.44+1.44*smoothStep(-164,70,d)+shape(d);
  const wallPos=d=>Math.max(6.98,(widthAt?.(d-zero)??5)+2.2)+.51*(.5+.5*Math.sin(d*.021));
  const wallA=Math.max(from,-178), wallB=Math.min(to,130);
  if(wallA<wallB){
    const nodes=[wallA];
    for(let t=Math.ceil(wallA/4.1)*4.1;t<wallB;t+=4.1)if(t>wallA+.0001)nodes.push(t);
    nodes.push(wallB);
    for(let j=1;j<nodes.length;j++){
      const a=nodes[j-1],b=nodes[j],x=wallPos(a),y=wallPos(b);
      const h0=level(a),h1=level(b),c=0x9b8b73, e=d=>.86+.37*smoothStep(-152,100,d);
      for(let k=0;k<3;k++){
        const f=k/3,g=(k+1)/3,
          P=pt(a,x+.21*f,h0*f),Q=pt(b,y+.21*f,h1*f),T=pt(b,y+.21*g,h1*g),R=pt(a,x+.21*g,h0*g);
        quad(P,Q,T,R,k%2?0x94816a:c,k===0?3:2,b-a,h0/3,0,k*9.1);
      }
      quad(pt(a,x+.185,h0),pt(b,y+.185,h1),pt(b,y+e(b),h1+.072),pt(a,x+e(a),h0+.063),0x9f8f75,3,b-a,1.14);
      if(!low&&j%5===1)box(pt(a,x-.082,.02),.208,h0+.097,.356,0xa39379,3,yaw(a));
      if(j%9===0)yield;
    }
  }
  for(let d=-226+Math.max(0,Math.ceil((from+226)/27.45))*27.45;d<to;d+=27.45){
    const x=xAt(d)-1.49,p=pt(d,x,.124),c=0x8a735c;
    box(p,.326,.453,.32,0x91816c,3,yaw(d));
    const a=add(p,[0,.414,0]),b=add(p,[.066,4.721,.045]);beam(a,b,.084,c,4);
    const q=pt(d-1.8,x+1.49,4.56);beam(b,q,.062,c,4);
    box(pt(d,x+.11,3.994),.325,.684,.21,0x716457,4,yaw(d));
    if(!low)shadeGrid((u,v)=>pt(d+1.73*v,x+.91*u,.061),.37,3,4);
    yield;
  }
  // A pair of stationary tapered slag cars on the mine's part of the siding.
  for(const d of [26.51,31.87])if(d>=from&&d<to){
    const p=pt(d,xAt(d),.213),theta=yaw(d),C=0x8b715a,
      f=(x,y,z)=>add(p,[x*Math.cos(theta)+z*Math.sin(theta),y,z*Math.cos(theta)-x*Math.sin(theta)]);
    box(f(0,.21,0),1.32,.221,3.24,0x64544a,4,theta);
    for(const e of [-1,1]){
      quad(f(e*.554,.399,-1.476),f(e*.554,.399,1.476),f(e*.876,1.037,1.775),f(e*.876,1.037,-1.775),C,7,3.52,.778);
      beam(f(e*.884,1.029,-1.773),f(e*.884,1.029,1.773),.078,0x7b6554,4);
      quad(f(-.554,.399,e*1.476),f(.554,.399,e*1.476),f(.876,1.037,e*1.775),f(-.876,1.037,e*1.775),0x927862,7,1.56,.781);
      for(const k of [-1,1])box(f(e*.67,.075,k*.957),.189,.291,.309,0x574d43,4,theta);
      for(let k=-2;k<=2;k++)
        beam(f(e*.572,.441,k*.52),f(e*.867,1.064,k*.53),.031,0x9a8068,4);
    }
    quad(f(-.543,.422,-1.46),f(.543,.422,-1.46),f(.543,.422,1.46),f(-.543,.422,1.46),0x5c5145,11,1.106,2.93);
    if(!low)shadeGrid((u,v)=>pt(d+v*2.93,xAt(d)+u*1.59,.137),.53,4,5);
    yield;
  }
}
function smoothStep(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

