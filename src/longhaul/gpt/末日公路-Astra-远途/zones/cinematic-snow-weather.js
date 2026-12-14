import {random,hash,smooth} from './upland.js';

// The visible weather emerges along the actual 1 km ascent. The two
// plumes are separated by a low-wind pocket beside the inhabited shelf.
const hill=(s,a,b,c,d)=>smooth(a,b,s)*(1-smooth(c,d,s));
export function stormAscent(s,time=0){
  const route=hill(s,7,126,890,1134);
  const leading=hill(s,104,257,433,529);
  const second=hill(s,488,686,844,1069);
  const lift=Math.max(leading,.666*second);
  const beat=.56+.25*Math.sin(time*.619+s*.0128)+.19*Math.sin(time*.391-s*.0071+1.86);
  // The lookout breaks the west wind. Its warm aperture lights flakes
  // that drift through the lull, not a second blizzard against the façade.
  const lee=hill(s,168,193,238,280);
  return {route,leading,second,beat,lee,force:route*(.272+.644*lift)*(.824+.176*beat)*(1.-.69*lee),ridge:route*(.15+.67*leading+.16*second)*(1.-.67*lee)};
}
export const ascentMaskGLSL=`
  float snowAscent(float s) {
    return smoothstep(8.,132.,s)*(1.-smoothstep(894.,1124.,s));
  }
  float smallRidge(float s,float a,float b,float c,float d) {
    return smoothstep(a,b,s)*(1.-smoothstep(c,d,s));
  }`;

export function stormFlakes(T,scene,low){
  const rng=random(312707958),g=new T.BufferGeometry(),pos=[],raw=[];
  const N=low?1080:2070,catchCount=low?28:54,windowCount=low?11:23;
  for(let i=0;i<N;i++){
    const near=rng()<.52,randSeed=rng();
    const seed=i<catchCount?(i<windowCount?1.013:1.514)+.447*randSeed:.499*randSeed+(near?0:.501);
    pos.push((near?62:92)*rng(),(near?19:29)*rng(),(near?74:137)*rng());
    raw.push(rng(),rng(),rng(),seed);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('flake',new T.Float32BufferAttribute(raw,4));
  const local={value:new T.Vector3()},nearCell={value:new T.Vector3()},setting={value:new T.Vector4()},pixel={value:700};
  const lampAt={value:new T.Vector3()},lampAxis={value:new T.Vector3(0,0,-1)},
        lampShape={value:new T.Vector4()},lampColor={value:new T.Vector3(.97,.901,.716)},
        light={value:new T.Vector3(.39,.27,-.88)},cameraWorld=new T.Vector3(),
        cabinAt={value:new T.Vector3()},cabinAxis={value:new T.Vector3(0,0,-1)},cabinShape={value:new T.Vector4()},axisScratch=new T.Vector3(),bikeSpeed={value:21};
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{cell:local,nearCell,force:setting,pixel,lampAt,lampAxis,lampShape,lampColor,light,cabinAt,cabinAxis,cabinShape,bikeSpeed},
    vertexShader:`
      uniform vec3 cell,nearCell,lampAt,lampAxis,light,cabinAt,cabinAxis;uniform vec4 force,lampShape,cabinShape;uniform float pixel,bikeSpeed;
      attribute vec4 flake;varying vec2 flow;varying vec3 lit;varying vec4 tone;
      void main(){
        float t=force.x;
        float fine=smoothstep(.46,.97,flake.x);
        float near=1.-step(.5,flake.w),style=fract(flake.w*2.),caught=step(1.,flake.w);
        // A physically consistent cross-slope drift. Retaining each
        // particle's own velocity through the gust avoids phase jumps.
        vec3 breeze=vec3(3.79+7.1*flake.y,-(.79+2.16*flake.z),.78+1.09*style);
        vec3 sway=vec3(1.32*sin(t*.793+flake.x*56.),.40*cos(t*.781+flake.y*41.),
                       .535*sin(t*.571+flake.z*35.));
        vec3 volume=mix(vec3(92.,29.,137.),vec3(62.,19.,74.),near);
        vec3 bias=mix(vec3(46.,4.8,130.),vec3(31.,4.1,67.),near);
        vec3 field=mix(cell,nearCell,near);
        vec3 q=mod(position+t*breeze+sway-field+bias,volume)-bias;
        float visibleAge=0.;
        if(caught>.5){
          // A few micro-flakes only become visible where a real lamp cuts
          // the sampled air. Advance each from its birth world coordinate
          // (the bike moves past it); never attach a glow cloud to the lens.
          bool house=flake.w<1.49;
          vec4 lamp=house?cabinShape:lampShape;
          vec3 O=house?cabinAt:lampAt,A=house?cabinAxis:lampAxis;
          float beat=t*(1.071+.491*flake.z)+flake.y*15.1;
          float born=floor(beat),age=fract(beat)*(.284+.098*flake.z);
          float angle=6.283185*fract(.618033*born+flake.x);
          float u=.17+.60*fract(.381966*born+flake.y*.73);
          vec3 R=normalize(cross(A,vec3(0.,1.,.001))),V=normalize(cross(A,R));
          float w=mix(lamp.x,lamp.y,pow(u,.78))*(.115+.53*flake.x);
          float travel=lamp.z*u;
          q=O+A*(travel-(house?0.:bikeSpeed*age))+
            w*(R*cos(angle)+V*sin(angle))+
            vec3(.40+.936*flake.z,-.52-.511*flake.x,.19)*age;
          visibleAge=smoothstep(.069,.24,fract(beat))*(1.-smoothstep(.49,.82,fract(beat)))*
                    step(.01,lamp.w);
        }
        vec3 r=mat3(viewMatrix)*q;
        float z=-r.z;
        vec3 v=mat3(viewMatrix)*breeze;
        vec2 tangent=v.xy+v.z*r.xy/max(2.,z);
        flow=normalize(tangent+vec2(.001));
        float depth=smoothstep(2.3,4.92,z)*(1.-smoothstep(mix(95.,49.,near),mix(130.,64.,near),z));
        float fringe=(1.-smoothstep(mix(35.,23.5,near),mix(44.,29.2,near),abs(q.x)))*
                     (1.-smoothstep(mix(17.,11.2,near),mix(23.,14.1,near),q.y));
        float spread=smoothstep(.054,.94,force.y);
        float indiv=smoothstep(.09,.79,style+.55*spread);
        float shaft=smoothstep(.039,.749,.51+.48*sin(.117*(force.z-q.z)+.28*t+style*3.1));
        float weak=force.w*depth*fringe*indiv*spread*(.48+.50*shaft)*
                   mix(.67,1.,smoothstep(2.,21.,z));
        vec3 L=q-lampAt;
        float travel=dot(L,lampAxis),nDot=travel/max(.001,length(L));
        float a=clamp(travel/max(.001,lampShape.z),0.,1.);
        float bore=mix(lampShape.x,lampShape.y,pow(a,.74));
        float ll=(1.-smoothstep(.38*bore,bore,length(L-travel*lampAxis)))*
                 smoothstep(.05,.92,travel)*(1.-smoothstep(.72,1.,a));
        float lamplight=lampShape.w*ll*smoothstep(.65,.99,nDot);
        float back=smoothstep(.33,.94,dot(normalize(q+vec3(.012)),light));
        vec3 E=q-cabinAt;
        float alongCabin=dot(E,cabinAxis),k=clamp(alongCabin/max(.001,cabinShape.z),0.,1.);
        float wall=mix(cabinShape.x,cabinShape.y,k);
        float warm=cabinShape.w*(1.-smoothstep(.34*wall,wall,length(E-alongCabin*cabinAxis)))*
                   smoothstep(.015,.24,alongCabin)*(1.-smoothstep(.78,1.,k));
        float al=weak*(.84+.16*back)+(.31*lamplight+.44*warm)*depth*fringe;
        al=mix(al,visibleAge*depth*fringe*(.83*lamplight+.87*warm),caught);
        lit=vec3(clamp(lamplight,0.,1.),back,clamp(warm,0.,1.));
        float softNear=(1.-smoothstep(2.5,12.5,z))*fine;
        float crystal=mix(.045+.110*pow(flake.x,1.75)+.054*fine*spread,.023+.029*fine,caught);
        float elong=.56+.86*flake.y+.42*spread;
        float spark=.27+.59*flake.z;
        tone=vec4(al,elong,softNear,spark);
        gl_Position=projectionMatrix*vec4(r,1.);
        gl_PointSize=clamp(pixel*crystal/max(1.4,z),1.35,mix(${low?'14.8':'19.6'},${low?'4.2':'5.3'},caught));
      }`,
    fragmentShader:`
      uniform vec3 lampColor;varying vec2 flow;varying vec3 lit;varying vec4 tone;
      void main(){
        vec2 u=(gl_PointCoord-.5)*1.98;
        vec2 a=vec2(dot(u,flow),dot(u,vec2(-flow.y,flow.x)));
        float b=length(vec2(.84*a.x,a.y*(1.+.69*tone.y)));
        float star=.111*abs(sin(atan(a.y+.0001,a.x+.0001)*3.));
        float scatter=1.-smoothstep(.23+.09*tone.z,.934,b+star*tone.z);
        float core=1.-smoothstep(.01,.37,b);
        float clump=scatter*(.71+.29*core)*(1.-smoothstep(.73,1.,length(u)));
        vec3 ink=mix(vec3(.776,.862,.969),vec3(.998,.991,.966),tone.w*(.72+.28*lit.y));
        ink=mix(ink,lampColor,smoothstep(.02,.96,lit.x));
        ink=mix(ink,vec3(1.,.746,.477),smoothstep(.018,.76,lit.z));
        gl_FragColor=vec4(ink,tone.x*clump);
      }`});
  const o=new T.Points(g,m);
  o.name='ascent-crosswind-crystal-volume';
  o.frustumCulled=false;o.renderOrder=14;o.visible=false;scene.add(o);
  const mod=(x,n)=>((x%n)+n)%n;
  return ({camera,origin,s,time,zone,presence,weather,projection,headLamp,artLighting,lookout,speed})=>{
    o.visible=presence>.001&&weather.force>.006;
    if(!o.visible)return;
    const t=time-(zone.t0??216000)/21;
    cameraWorld.copy(camera.position).add(origin);
    local.value.set(mod(cameraWorld.x,92),mod(cameraWorld.y,29),mod(cameraWorld.z,137));
    nearCell.value.set(mod(cameraWorld.x,62),mod(cameraWorld.y,19),mod(cameraWorld.z,74));
    setting.value.set(t,weather.force,s,presence);
    const key=artLighting?.keyDir;
    if(key?.isVector3)light.value.copy(key).normalize();
    else if(Array.isArray(key))light.value.set(...key).normalize();
    if(headLamp?.from?.isVector3&&headLamp?.axis?.isVector3){
      lampAt.value.copy(headLamp.from).sub(cameraWorld);
      lampAxis.value.copy(headLamp.axis).normalize();
      lampShape.value.set(headLamp.radius[0],headLamp.radius[1],headLamp.from.distanceTo(headLamp.to),headLamp.density*1.75);
      if(Array.isArray(headLamp.color))lampColor.value.set(...headLamp.color);
    }else lampShape.value.set(.06,1.,19.,0.);
    if(lookout?.from?.isVector3&&lookout?.to?.isVector3){
      cabinAt.value.copy(lookout.from).sub(cameraWorld);
      axisScratch.copy(lookout.to).sub(lookout.from);
      cabinShape.value.set(lookout.radius[0],lookout.radius[1],axisScratch.length(),lookout.density*2.5);
      cabinAxis.value.copy(axisScratch).normalize();
    }else cabinShape.value.set(.14,1.,10.,0.);
    pixel.value=projection;
    bikeSpeed.value=Math.max(0,speed??21);
  };
}

// Roll deposited snow against actual rock positions. Each windrow rises
// out of rendered terrain and tapers back under it, never lays onto pavement.
export function leeSnowRows(T,group,fit,widthAt,rocks,low,start,anchor){
  const bank=group.children.find(o=>o.name==='route-ground');
  const roadTint=bank?.geometry.attributes.color;
  if(!bank||!roadTint)return 0;
  const div=low?7:11,wide=low?4:6,pos=[],uv=[],absolute=[],colors=[],ids=[];
  let added=0;
  for(const {u,x,radius:r,depth,side,weather} of rocks){
    if(added>=(low?14:24))break;
    if(weather.route<=.01||r<.45||Math.abs(x)-widthAt(u)>16.7)continue;
    const lift=(.148+Math.min(.55,r*.359))*(.38+.62*weather.route);
    const H=(1.52+1.34*r)*(.88+.19*Math.sin(x*.73+u*.11)),R=.89+.63*r;
    const center=x+.35*r,angle=.48+.19*Math.sin(u*.149+x*.238),off=pos.length/3;
    for(let j=0;j<=div;j++){
      const a=j/div,q=2*a-1,fade=Math.max(0,Math.sin(Math.PI*a))**.93;
      for(let k=0;k<=wide;k++){
        const f=k/wide,tail=Math.max(0,Math.sin(Math.PI*f))**.874;
        const back=(f-.36)*R*2*fade+.34*q*q*r;
        const U=u+.37*depth+q*H*Math.cos(angle)-back*.31;
        const X=side*Math.max(widthAt(U)+.91,side*(center+back+q*H*Math.sin(angle)));
        const weave=(.754+.246*Math.sin(a*4.42+f*5.71+added))*(.93+.07*Math.sin(21.6*a-3.3*f));
        const y=-.099+lift*fade*tail*(.60+.46*weave)*(f>.65?.83:1);
        const p=fit(U,X,y);
        pos.push(p.x,p.y,p.z);uv.push(X,start+U);absolute.push(p.y+anchor.y);
        colors.push(roadTint.getX(0),roadTint.getY(0),roadTint.getZ(0));
        if(j&&k){const i=off+j*(wide+1)+k;ids.push(i-wide-2,i-wide-1,i,i-wide-2,i,i-1);}
      }
    }
    added++;
  }
  if(!added)return 0;
  const G=new T.BufferGeometry();
  G.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  G.setAttribute('routeXY',new T.Float32BufferAttribute(uv,2));
  G.setAttribute('worldHeight',new T.Float32BufferAttribute(absolute,1));
  G.setAttribute('color',new T.Float32BufferAttribute(colors,3));G.setIndex(ids);
  G.computeVertexNormals();
  // Same terrain material and continuous world UV phase as the bank—not
  // emissive white decal geometry. The outside edge submerges in the host.
  const m=new T.Mesh(G,bank.material);m.name='ascent-snow-lee-accumulation';group.add(m);
  return added;
}

// Layered granite revealed between worn snow pockets. Uses an actual
// buried footing, spalling seams, and a broken cap rather than a shiny slab.
export function weatheredOutcrop(T,b,p,r,ht,d,seed,low){
  const roll=random(hash(seed)),N=low?9:14,turn=roll()*.74-.37,rows=[],CA=Math.cos(turn),SA=Math.sin(turn);
  const level=[[-.16,.74],[.07,1.01],[.34,1.06],[.59,.91],[.81,.67],[.945,.325]];
  const ribs=Array.from({length:N},(_,i)=>.82+.23*roll()+.14*Math.sin(i*2.71+turn));
  const lean=.221*ht,notch=.48+roll()*.21;
  for(let j=0;j<level.length;j++){
    const [h,w]=level[j],ring=[];
    for(let k=0;k<N;k++){
      const f=k/N*Math.PI*2,breaking=.091*Math.sin(f*3.0+.612*j)+.075*Math.cos(f*5.0-j*.427);
      const wall=1.-.167*smooth(.45,.84,Math.sin(f+notch))*smooth(.3,.9,h);
      const ux=Math.cos(f)*w*r*ribs[k]*wall,uz=Math.sin(f)*w*d*ribs[k];
      ring.push(b.vec(p.x+ux*CA-uz*SA+lean*h,p.y+ht*(h+breaking*.72)-.08*ux,
                      p.z+ux*SA+uz*CA-.118*ht*h));
    }
    rows.push(ring);
    if(j)for(let k=0;k<N;k++){
      const q=(k+1)%N, phase=.5+.5*Math.sin(k*1.22+j*.83+turn*.79);
      const dark=(.91+.13*roll())*(j===2?.86:1);
      const ink=[(.287+.106*phase)*dark,(.33+.112*phase)*dark,(.379+.136*phase)*dark];
      b.quad(rows[j-1][k],rows[j][k],rows[j][q],rows[j-1][q],ink,0,.899+.18*roll());
    }
  }
  const top=rows.at(-1),belly=rows.at(-2),center=b.vec(p.x+.19*ht,p.y+ht*.994,p.z-.076*ht);
  for(let i=0;i<N;i++){
    const j=(i+1)%N;
    b.tri(top[i],center,top[j],[.332,.386,.44],0);
    // The cap's scalloped edges vary by aspect. Snow never covers the
    // dark eroded face uniformly or separates from the rock.
    if(Math.sin(i*2.399+turn)*.34+roll()>.52){
      const P=belly[i].clone().lerp(top[i],.22+.22*roll()),Q=belly[j].clone().lerp(top[j],.39+.28*roll());
      const A=top[i].clone();A.y+=.054+ht*.022;
      const B=top[j].clone();B.y+=.056+ht*.011;
      P.y+=.016;Q.y+=.019;
      const shade=.90+.14*roll();
      b.quad(P,A,B,Q,[.651*shade,.749*shade,.847*shade],2);
      const K=center.clone();K.y+=.039+ht*.024;
      b.tri(A,K,B,[.721*shade,.808*shade,.885*shade],2);
    }
  }
}
