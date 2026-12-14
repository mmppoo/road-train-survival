import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../../../../../vendor/three/addons/utils/BufferGeometryUtils.js';
import { PI, sin, cos, clock, noise } from './world.js';

export function motorcycle(scene) {
  const body = new THREE.Group();
  scene.add(body);
  const paint = '#134058', tire = '#211f23', chrome = '#acbdd6', alloy = '#59627c';
  const denim = '#405066', leather = '#342a29', boot = '#4b3022', gold = '#ffb435';
  const up = new THREE.Vector3(0,1,0), parts = [];
  const graphite='#181f27', shellPaint='#16232e', piping='#b17d45', linen='#dec69c';
  const lamp='#f33618', oxblood='#8a3020', canvas='#936437';
  // Separate finishes survive batching so that, for example, leather and
  // lacquer can have the same base colour without the same specular response.
  function finish(color) {
    if(color===chrome || color===alloy || color===gold)return 1;
    if(color===paint || color===shellPaint || color===graphite)return 2;
    if(color===leather || color===boot || color===canvas)return 3;
    if(color===lamp || color==='#ffad4c')return 4;
    if(color===denim)return 5;
    return 0;
  }
  function piece(shape, color, position, tilt=0) {
    shape.rotateX(tilt).translate(...position);
    const dye = new THREE.Color(color).convertLinearToSRGB();
    const colors = new Float32Array(shape.attributes.position.count*3);
    for (let index=0;index<colors.length;index+=3) dye.toArray(colors,index);
    shape.setAttribute('color',new THREE.BufferAttribute(colors,3));
    shape.setAttribute('finish',new THREE.BufferAttribute(new Float32Array(colors.length/3).fill(finish(color)),1));
    shape.deleteAttribute('uv');
    parts.push(shape);
  }
  function oval(position, scale, color, tilt=0) {
    piece(new THREE.SphereGeometry(1,20,12).scale(...scale),color,position,tilt);
  }
  function link(start, end, radius, color, endRadius=radius) {
    const first = new THREE.Vector3(...start), last = new THREE.Vector3(...end);
    const axis = last.clone().sub(first);
    const shape = new THREE.CylinderGeometry(endRadius,radius,axis.length(),12);
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
    piece(shape,color,first.lerp(last,.5).toArray());
  }
  function loft(rows,col,count=24,wrinkles=0){
    // Horizontally sectioned leather, pressed metal and helmet shells.
    const points=[],faces=[];
    for(let j=0;j<rows.length;j++){
      const [y,x,z,w,r]=rows[j];
      for(let k=0;k<count;k++){
        const a=k*PI*2/count, crease=wrinkles*(sin(a*4+j*.84)+.58*cos(a*7-j*.56));
        points.push(x+(w+crease)*sin(a),y+crease*.74,z+(r+crease)*cos(a));
        const l=j*count+k,m=j*count+(k+1)%count;
        if(j)faces.push(l-count,m-count,l,l,m-count,m);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setIndex(faces);g.computeVertexNormals();piece(g,col,[0,0,0]);
  }
  function tube(path,r,c){
    const line=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    piece(new THREE.TubeGeometry(line,path.length*3,r,7,false),c,[0,0,0]);
  }
  const enamel = new THREE.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      attribute float finish;
      varying float coating;
      varying vec3 tint, facing, point, local;
      void main(){
        local=position; coating=finish; tint=color;
        facing=normalize(mat3(modelMatrix)*normal);
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`${noise}
      varying vec3 tint, facing, point, local;
      varying float coating;
      void main(){
        vec3 n=normalize(facing), v=normalize(cameraPosition-point);
        vec3 sun=normalize(vec3(.73,.77,-.45));
        vec3 h=normalize(sun+v);
        vec3 ray=reflect(-v,n);
        float metallic=1.-step(.35,abs(coating-1.));
        float lacquer=1.-step(.35,abs(coating-2.));
        float hide=1.-step(.35,abs(coating-3.));
        float textile=1.-step(.35,abs(coating-5.));
        vec2 uv=vec2(local.x+local.z*.43,local.y+.19*local.z);
        float rough=noiseAt(uv*vec2(118.,173.))-.5;
        float crease=noiseAt(uv*vec2(13.,77.))-.5;
        float diffuse=max(dot(n,sun),0.);
        float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
        float spec=pow(max(0.,dot(n,h)),mix(12.,132.,max(metallic,lacquer)));
        float sky=smoothstep(-.06,.22,ray.y+.08*sin(ray.x*9.));
        vec3 env=mix(vec3(.31,.22,.105),vec3(.44,.635,.884),sky);
        env+=vec3(.94,.90,.8)*exp(-abs(ray.y-.13-.06*sin(ray.x*12.))*12.);
        vec3 light=vec3(.37,.43,.57)+max(0.,n.y)*vec3(.165,.184,.183)+vec3(1.11,.93,.67)*diffuse;
        vec3 base=tint*light+.032*vec3(.48,.54,.9);
        base+=tint*(rough*.18+crease*.24)*(hide+textile);
        base*=1.-.21*smoothstep(.0,.85,-n.y);
        base+=env*(.56*metallic+.19*lacquer)*(.55+edge);
        base+=edge*vec3(.18,.21,.265)*(.29+.57*hide+lacquer);
        base+=vec3(1.,.79,.53)*spec*(.055+.13*hide+.82*metallic+.68*lacquer);
        base+=vec3(.46,.29,.12)*pow(max(0.,dot(n,sun)),2.)*edge;
        if(abs(coating-4.)<.25) base=tint*vec3(1.07,.87,.78)+vec3(.32,.085,.02)*pow(max(dot(n,v),0.),4.);
        gl_FragColor=vec4(base,1.);
      }`,
  });
  function assemble(parent) {
    const mesh = new THREE.Mesh(mergeGeometries(parts),enamel);
    mesh.castShadow = true;
    mesh.layers.enable(2);
    parent.add(mesh);
    parts.length = 0;
    return mesh;
  }
  const wheels = [];
  // Tread blocks follow the crown of the rotating tyres.
  function tread(depth){
    const radius=depth>0?.106:.083;
    for(let i=0;i<48;i++){
      const a=i*PI/24;
      for(const side of [-1,1]){
        const arc=(t,r,x)=>[side*x,r*cos(t),r*sin(t)];
        link(arc(a,.341,0),arc(a+.035,.334,radius*.44),.005,'#343044');
        link(arc(a+.035,.334,radius*.44),arc(a+.024,.308,radius*.8),.006,'#292636');
      }
    }
  }
  for (const depth of [-.7,.7]) {
    const radius = depth>0 ? .106 : .083;
    for (const [size,thickness,color] of [[.344-radius,radius,tire],[.194,.022,chrome],[.164,.018,alloy],[.115,.012,alloy]]) {
      piece(new THREE.TorusGeometry(size,thickness,12,44).rotateY(PI/2),color,[0,0,0]);
    }
    link([-.124,0,0],[.124,0,0],.062,alloy);
    for(let index=0;index<12;index++) {
      const turn = index*PI/6;
      link([.014,0,0],[0,.19*cos(turn),.19*sin(turn)],.009,chrome);
    }
    tread(depth);
    const wheel = assemble(body);
    wheel.position.set(0,.344,depth);
    wheels.push(wheel);
  }
  // A single cambered fender, with rolled edges instead of a stack of rods.
  const rim=[], idx=[];
  const arch=(t,x)=>[x,.344+(.386-x*x*.84)*cos(t),.7+(.386-x*x*.84)*sin(t)];
  for(let j=0;j<=32;j++)for(let i=0;i<=12;i++){
    rim.push(...arch(-.64+j*.065,(i-6)*.019));
    const k=j*13+i;
    if(i&&j)idx.push(k-14,k-1,k,k-14,k,k-13);
  }
  const fender=new THREE.BufferGeometry();
  fender.setAttribute('position',new THREE.Float32BufferAttribute(rim,3));
  fender.setIndex(idx);fender.computeVertexNormals();piece(fender,paint,[0,0,0]);
  for(const side of [-1,1])tube(Array.from({length:12},(_,i)=>arch(-.64+i*.189,.113*side)),.006,chrome);
  oval([0,.54,-.11],[.207,.234,.351],alloy);
  oval([0,.82,-.22],[.246,.245,.395],paint,.11);
  oval([0,.858,.35],[.223,.106,.493],tire,.09);
  oval([0,.788,.59],[.2,.098,.41],paint,.14);
  loft([[.7,0,.906,.087,.039],[.744,0,.917,.164,.066],[.835,0,.91,.154,.071],[.864,0,.912,.074,.047]],graphite);
  oval([0,.785,.978],[.135,.058,.039],chrome);
  oval([0,.785,.992],[.125,.049,.037],lamp);
  oval([0,.795,1.018],[.093,.021,.027],'#ffad4c');
  piece(new THREE.BoxGeometry(.225,.143,.019),graphite,[0,.657,1.082],-.21);
  piece(new THREE.BoxGeometry(.207,.122,.012),'#e4dec3',[0,.657,1.095],-.21);
  const torso=new THREE.Group();
  body.add(torso);
  for (const sign of [-1,1]) {
    const side = sign*.13;
    link([side,.349,.7],[side,.44,-.16],.037,alloy);
    link([side,.34,-.7],[side,1.08,-.46],.033,chrome);
    link([side,.35,.68],[side,.806,.47],.038,chrome);
    link([side,.49,.6],[side,.79,.48],.035,alloy);
    const coil=t=>[side+.048*cos(t*PI*16),.49+t*.3,.6-.12*t+.048*sin(t*PI*16)];
    for(let j=0;j<64;j++)link(coil(j/64),coil((j+1)/64),.008,gold);
    link([sign*.19,.51,.03],[sign*.224,.62,.79],.016,chrome);
    link([sign*.21,.61,.44],[sign*.208,.793,.81],.014,alloy);
    oval([sign*.087,.701,1.098],[.009,.009,.01],alloy);
    oval([sign*.097,.786,.972],[.028,.022,.012],'#ff4120');
    for(let i=0;i<5;i++)link([side,.65-i*.04,-.17],[side*1.57,.65-i*.04,-.17],.013,chrome);
    // Welt and folds in the denim at the knee and heel.
    for(let j=0;j<4;j++)oval([sign*.24,.51+j*.054,.008-j*.038],[.097,.017,.086],'#304876',.52);
    link([sign*.267,.751,-.047],[sign*.273,.485,.147],.005,'#9a7652');
    link([sign*.167,.36,.12],[sign*.177,.535,.89],.046,alloy,.061);
    link([sign*.177,.534,.89],[sign*.177,.541,.913],.043,tire);
    link([sign*.177,.532,.87],[sign*.177,.535,.887],.064,chrome);
    link([0,1.075,-.455],[sign*.43,1.11,-.399],.021,alloy);
    oval([sign*.176,.769,.879],[.048,.037,.075],'#ff8c28');
    link([side,.956,.24],[sign*.228,.688,-.168],.115,denim,.103);
    oval([sign*.226,.69,-.167],[.103,.113,.11],denim);
    link([sign*.226,.687,-.17],[sign*.237,.378,.106],.098,denim,.078);
    oval([sign*.245,.341,.06],[.089,.085,.167],boot,.08);
    oval([sign*.245,.296,.065],[.09,.042,.16],tire);
  }
  oval([0,.981,.173],[.207,.139,.224],denim);
  for(const side of [-.074,-.042,.015,.049,.078])link([side,.622,1.111],[side,.662,1.104],.007,'#394879');
  // Seat cowl and luggage rails frame the rear lamp.
  oval([0,.925,.689],[.19,.081,.181],'#111325',.11);
  // Waxed canvas day roll with end piping, straps, keepers and brass clasps.
  const r=.101;
  link([-.254,1.012,.665],[.254,1.012,.665],r,canvas);
  for(const side of [-1,1]){
    const x=side*.164;
    oval([side*.253,1.012,.665],[.026,r,r],canvas);
    for(const [u,w,colour] of [[.239,.006,piping],[.156,.013,boot],[.132,.003,linen]]){
      piece(new THREE.TorusGeometry(.102,w,6,32).rotateY(PI/2),colour,[side*u,1.013,.665]);
    }
    for(const f of [-1,1]){
      link([x+f*.02,.981,.777],[x+f*.02,1.034,.777],.004,gold);
      link([x-.02,1.008+f*.025,.777],[x+.02,1.008+f*.025,.777],.004,gold);
    }
    tube([[x,.875,.827],[x,.965,.788],[x,1.056,.766],[x,1.122,.66],[x,1.07,.57]],.012,boot);
  }
  for(const f of [-1,1]){
    link([f*.203,.81,.38],[f*.207,.889,.83],.013,chrome);
    link([f*.207,.889,.83],[f*.135,.865,.94],.013,chrome);
  }
  assemble(body);
  for(const sign of [-1,1]){
    const shoulder = [sign*.185,1.393,-.037], elbow = [sign*.402,1.157,.005], hand = [sign*.368,1.116,-.403];
    oval(shoulder,[.104,.103,.125],leather);
    // Sculpted sleeves gather at the elbow. A narrow raised seam catches light.
    const sleeve=[];
    for(let i=0;i<=14;i++){
      const t=i/14,r=(.063+.035*t+.014*sin(PI*t))*(1+.086*sin(t*31+sign));
      sleeve.push([1.142+.278*t,sign*(.399-.203*t),.004-.04*t,r,r*1.06]);
    }
    loft(sleeve,leather,18,.004);
    tube([[sign*.437,1.163,.058],[sign*.38,1.271,.076],[sign*.286,1.41,.046],[sign*.18,1.46,.056]],.005,piping);
    oval([sign*.403,1.157,.048],[.075,.075,.051],boot);
    link([sign*.168,1.431,.073],[sign*.228,1.394,.078],.009,alloy);

    oval(elbow,[.078,.078,.079],leather);
    link(elbow,hand,.076,leather,.053);
    oval(hand,[.067,.069,.077],boot);
    link([sign*.353,1.14,-.404],[sign*.45,1.308,-.46],.009,chrome);
    oval([sign*.459,1.325,-.465],[.068,.041,.023],alloy);

  }
  // Tailored jacket: independent elliptical sections, circumferential creases,
  // dropped shoulders, double stitched back yoke and raised collar.
  const sections=[[1.03,.203,.162],[1.064,.213,.165],[1.08,.204,.158],[1.104,.217,.18],
    [1.13,.201,.162],[1.17,.223,.174],[1.2,.215,.168],[1.245,.229,.178],
    [1.33,.252,.187],[1.4,.268,.164],[1.45,.23,.134],[1.484,.141,.118],[1.51,.131,.113]];
  const shell=[],faces=[];
  for(const [j,[h,w,r]] of sections.entries()){
    for(let i=0;i<32;i++){
      const a=i*PI/16, fold=.008*sin(a*7+j*2)+.004*cos(11*a-j);
      shell.push((w+fold)*sin(a),h+.012*sin(a*3+j*.67),.151-(h-1.04)*.54+(r+fold)*cos(a));
      const k=j*32+i,l=j*32+(i+1)%32;
      if(j)faces.push(k-32,l-32,k,k,l-32,l);
    }
  }
  const jacket=new THREE.BufferGeometry();
  jacket.setAttribute('position',new THREE.Float32BufferAttribute(shell,3));
  jacket.setIndex(faces);jacket.computeVertexNormals();
  piece(jacket,leather,[0,0,0]);
  for(const j of [1,8,11]){
    for(let i=0;i<32;i++){
      const pt=k=>shell.slice((j*32+k)*3,(j*32+k)*3+3);
      link(pt(i),pt((i+1)%32),.004,j===1?'#95633d':'#65565a');
    }
  }
  oval([0,1.48,-.089],[.151,.072,.138],'#17172b');
  // A rigid helmet shell, gasket, painted pinstripe, hinge plates and vents.
  loft([[1.496,0,-.161,.097,.139],[1.51,0,-.159,.128,.165],
    [1.569,0,-.155,.15,.176],[1.644,0,-.14,.154,.17],
    [1.705,0,-.137,.136,.15],[1.759,0,-.14,.091,.095],[1.783,0,-.14,0,0]],shellPaint,36);
  for(const [y,r,z,c,w] of [[1.515,.134,-.159,graphite,.009],[1.564,.149,-.153,linen,.005],[1.58,.152,-.151,piping,.0025]]){
    piece(new THREE.TorusGeometry(r,w,6,52).rotateX(PI/2).scale(1,1,1.192),c,[0,y,z]);
  }
  oval([0,1.632,-.233],[.154,.095,.118],graphite,-.17);
  for(const f of [-1,1]){
    link([f*.142,1.619,-.168],[f*.158,1.619,-.168],.029,alloy);
    link([f*.158,1.619,-.168],[f*.164,1.619,-.168],.013,chrome);
    for(let j=0;j<3;j++)oval([f*(.045+j*.016),1.66,.016-j*.006],[.006,.016,.006],graphite,.41);
  }
  oval([0,1.613,.033],[.036,.015,.005],piping);
  oval([0,1.613,.036],[.022,.009,.004],graphite);
  for(let j=0;j<3;j++)oval([0,1.468+j*.014,-.067],[.164,.036,.151],j===1?'#c74423':oxblood,-.12);
  assemble(torso);
  const scarf=neckcloth(torso);
  return { body, spin(distance,lean=0){
    for (const wheel of wheels) wheel.rotation.x = -distance/.344;
    scarf(distance,lean);
    torso.rotation.z=lean*.077;
    torso.rotation.x=-.018+.007*sin(distance*.49)+.003*sin(distance*2.1);
    torso.position.set(1.07*torso.rotation.z,.005*sin(distance*1.03),-1.06*torso.rotation.x);
  }};
}

// Keep the fabric pinned at the collar. Two loose ends have different lengths
// and phase delays, so they curl independently in the slipstream.
function neckcloth(parent){
  const cols=6,rows=20,vertices=[],faces=[],colours=[];
  for(let tail=0;tail<2;tail++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const k=vertices.length/3;
    vertices.push(0,0,0);
    colours.push(...(i===rows-2 || j===0?[.99,.53,.19]:tail?[.63,.133,.061]:[.91,.206,.079]));
    if(i&&j) faces.push(k-8,k-7,k,k-8,k,k-1);
  }
  const g=new THREE.BufferGeometry(), v=new THREE.Float32BufferAttribute(vertices,3);
  v.setUsage(THREE.DynamicDrawUsage);
  g.setIndex(faces);g.setAttribute('position',v);
  g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  const shader=new THREE.ShaderMaterial({vertexColors:true,side:THREE.DoubleSide,
    vertexShader:'varying vec3 shade;void main(){vec3 n=mat3(modelMatrix)*normal;shade=color*(.59+.57*abs(dot(n,vec3(.72,.62,-.31))));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}'});
  const cloth=new THREE.Mesh(g,shader);cloth.frustumCulled=false;cloth.castShadow=true;
  cloth.layers.enable(2);parent.add(cloth);
  return (d,lean)=>{
    let k=0;
    for(let tail=0;tail<2;tail++)for(let i=0;i<=rows;i++){
      const t=i/rows, phase=d*.53-8*t+tail;
      for(let j=0;j<=cols;j++){
        const w=(j/cols-.5)*(.092+.025*t);
        v.setXYZ(k++,-.079-t*(.18+tail*.12+.074*sin(phase)+lean*.13)+w,
          1.485-(.13+tail*.07)*t+t*.064*sin(phase*.88)+w*cos(phase)+.008*sin(j*1.61+phase),
          .064+t*(.61-.16*tail)+w*sin(phase)+t*t*.04*cos(j/cols*PI));
      }
    }
    v.needsUpdate=true;g.computeVertexNormals();
  };
}
