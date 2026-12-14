import { woodland, gulls } from './valley.js';
import {coastStyle,settlement,drainages} from './regions.js';
import { harbour } from "./harbour.js";
import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import { span, sin, cos, mix, smooth, wall, summit as originalSummit, valley, coast, grid, paint, random, origin, center, air, coastline, roll } from './world.js';

// Sea-cliff crown: stepped strata, narrow collapse gullies and eroded
// interfluves on absolute metres. The waterfall lips and plateau use the
// same continuous elevation; no independent noise at neighbouring seams.
function summit(d){
  const level=originalSummit(d);
  if(d<=4000)return level;
  const strength=smooth(4000,5100,d)*(.56+.44*coastStyle(d,2));
  const fracture=roll(d,43,5521)+.32*roll(d,14,1108);
  const notch=Math.max(0,.48-Math.abs(fracture))**2;
  return level+strength*(13.8*roll(d,99,8021)+6.7*fracture-25*notch+
    2.27*roll(d,6.6,255)+.89*roll(d,3.7,822));
}
const rock = paint(`
  vec2 stone = vec2(coord.x,place.y);
  float stripe = grain(stone*vec2(.31,.013)+noiseAt(stone*.08)*.43);
  float cracks = grain(stone*vec2(1.1,.083));
  vec3 facets=normalize(cross(dFdx(place),dFdy(place)));
  vec3 cliffFace=normalize(mix(normalize(facing),facets,.23));
  float planes=grain(stone*vec2(.075,.028)+stripe*.41);
  float light = smoothstep(-.15,.88,dot(cliffFace,vec3(.66,.6,-.46)));
  color = mix(vec3(.068,.102,.27),vec3(.27,.36,.66),stripe*stripe*1.45 + cracks*.18);
  color += vec3(.44,.315,.13) * smoothstep(.38,.79,light*.54+stripe*.43+cracks*.19)*smoothstep(.35,1.,coord.y);
  float ledge=noiseAt(vec2(stone.x*.114,stone.y*.32)+stripe*.43);
  float ridge=smoothstep(.69,.74,ledge)*smoothstep(.32,.66,stripe);
  color *= .74+.26*smoothstep(.2,.42,cracks);
  color+=ridge*vec3(.205,.15,.105)*(.45+light);
  color=mix(color,vec3(.121,.224,.155),smoothstep(.65,.82,cracks+ledge*.18)*.74);
  float streak=grain(stone*vec2(.096,.021)+.31*cracks);
  float strata=fract(.047*place.y+.017*coord.x+.34*streak);
  color*=.57+.36*streak+.22*smoothstep(.5,.81,stripe)+.23*planes;
  color+=vec3(.144,.131,.138)*smoothstep(.56,.723,planes)*(.41+.65*light);
  color-=vec3(.033,.027,.061)*(1.-smoothstep(.13,.37,cracks));
  color+=light*vec3(.31,.217,.105)*smoothstep(.52,.77,streak+.097*ridge);
  color*=1.-.23*(1.-smoothstep(.0,.097,strata));
  float growth=smoothstep(.52,.715,streak+.24*cliffFace.y+.08*cracks);
  color=mix(color,mix(vec3(.051,.144,.17),vec3(.43,.477,.126),light*cracks),growth*.89);
  // Broken basalt columns, weathered faces and wet horizontal shelves.
  // Pattern is fixed in the cliff, not tied to the camera or surface grid.
  float rib=.158*stone.x+.244*planes+.094*stripe+.024*stone.y;
  float fault=abs(fract(rib)-.5);
  float seam=1.-smoothstep(.011,.052+.32*fwidth(rib),fault);
  float rise=smoothstep(.15,.92,coord.y)*(1.-smoothstep(.936,1.,coord.y));
  float split=smoothstep(.27,.52,planes)*rise;
  float shelf=grain(stone*vec2(.12,.287)+.26*stripe+.31*cracks);
  float top=smoothstep(.61,.75,shelf)*smoothstep(.41,.68,streak+.14*light);
  color*=1.+rise*(.23*(shelf-.42)+.17*(hash(vec2(floor(rib+.5),12.))-.5))-.28*seam*split;
  color+=rise*top*vec3(.154,.124,.073);
  color+=.049*vec3(.65,.82,1.)*smoothstep(.29,.75,split)*smoothstep(.45,.69,stripe);
  color=mix(color,vec3(.475,.561,.172),smoothstep(.971,1.,coord.y+cracks*.029));
  color=mix(color,vec3(.503,.592,.834),.36*(1.-smoothstep(.08,.53,coord.y)));
`);
const plateau = paint(`
  float meadow = grain(coord * vec2(.08,.035));
  color = mix(vec3(.15,.23,.085),vec3(.84,.76,.21),meadow);
  color *= .81 + .34*grain(coord*.42);
  float bank=smoothstep(.56,.715,grain(coord*.042));
  color=mix(color,vec3(.133,.244,.132),bank*.75);
  // Cool crags emerge beyond the flat shelf. Snow collects on upward faces.
  vec3 n=normalize(facing);
  float slope=clamp(dot(n,vec3(.73,.67,-.36)),0.,1.);
  float ledge=grain(coord*.04+place.y*.013);
  vec3 basalt=mix(vec3(.114,.168,.312),vec3(.435,.418,.431),slope*ledge*1.37);
  vec3 fir=mix(vec3(.075,.147,.203),vec3(.279,.367,.159),ledge);
  vec3 stone=mix(basalt,fir,smoothstep(.54,.93,n.y)*(1.-smoothstep(356.,559.,place.y)));
  float snow=smoothstep(492.,565.,place.y+96.*(ledge-.5))*smoothstep(.12,.668,n.y+.22*ledge);
  color=mix(color,mix(stone,vec3(.735,.776,.92)+vec3(.31,.22,.106)*slope,snow),smoothstep(93.,323.,-coord.x));
`);
const fields = paint(`
  vec2 map=coord*mat2(.92,.4,-.4,.92);
  // Long contours around the village give way to smaller fields on the
  // flatter valley floor. Fine hedges, farm lanes and orchards share a grid.
  map+=vec2(4.7*sin(.049*coord.y+.021*coord.x)+2.2*sin(.066*coord.x),
            3.1*cos(.061*coord.x-.013*coord.y)+2.3*cos(.079*coord.y));
  float brush=grain(coord*.085);
  vec2 cell=map/vec2(31.,23.);
  cell+=vec2(.076,.089)*brush;
  cell.x+=hash(vec2(floor(cell.y),3.))*1.91;
  vec2 edge=abs(fract(cell)-.5);
  float seed=hash(floor(cell));
  vec3 crop=mix(vec3(.327,.469,.117),vec3(.936,.761,.326),seed);
  vec2 furrow=seed>.63?map.yx:map;
  float row=furrow.x*2.64+brush*.664;
  crop*=.956+.071*sin(row)*(1.-smoothstep(1.59,5.,fwidth(row)));
  float boundary=max(edge.x,edge.y);
  float seam=smoothstep(.416,.475,boundary+brush*.018);
  float lane=smoothstep(.479,.499,boundary);
  float bramble=grain(coord*.469);
  vec3 hedge=mix(vec3(.128,.241,.086),vec3(.471,.559,.212),.38*brush+.52*bramble);
  float darken=smoothstep(.39,.51,boundary)*.31;
  color=mix(crop*(1.-darken),hedge,seam*(.6+.31*brush));
  color=mix(color,vec3(.959,.837,.576),lane*.75);
  color=mix(color,mix(vec3(.057,.124,.118),vec3(.18,.32,.105),brush),smoothstep(.48,.64,grain(coord*.019)));
  color*=.81+brush*.348+.132*(bramble-.43);
  color=mix(color,vec3(.085,.13,.31),.57*(1.-smoothstep(-135.,10.,coord.x)));
  // Separate land uses by physical belt. This changes only the valley floor,
  // not the sky, sea, or the protected original frame.
  float d=coord.y;
  float salt=smoothstep(24300.,26400.,d)*(1.-smoothstep(30700.,33050.,d));
  float fieldsGrown=smoothstep(45900.,48700.,d)*(1.-smoothstep(52300.,55200.,d));
  float vine=smoothstep(81100.,83300.,d)*(1.-smoothstep(87900.,90800.,d));
  float openCliff=smoothstep(34800.,36400.,d)*(1.-smoothstep(41800.,44900.,d))
     +smoothstep(92900.,95200.,d)*(1.-smoothstep(99500.,102800.,d));
  vec2 pan=map/vec2(52.,29.);
  float fraction=hash(floor(pan)+vec2(7.,1.));
  float crust=smoothstep(.417,.491,max(abs(fract(pan.x)-.5),abs(fract(pan.y)-.5))+.018*brush);
  vec3 openPan=mix(vec3(.30,.52,.47),vec3(.77,.84,.72),smoothstep(.20,.76,fraction+.12*brush));
  openPan=mix(openPan,vec3(.87,.837,.692)*( .83+.17*bramble),crust);
  float wetRim=sin(row*.16+.99*brush)*.011;
  color=mix(color,openPan+wetRim,salt*.82*smoothstep(-55.,42.,coord.x));
  vec3 oats=mix(vec3(.51,.48,.183),vec3(.91,.685,.263),brush*.56+.41*seed);
  color=mix(color,oats*(.77+.251*smoothstep(.0,.9,sin(row*.41))),fieldsGrown*.39*(1.-lane));
  float vines=1.-smoothstep(.22,.48,abs(fract((furrow.x+brush*.19)*.83)-.5));
  vec3 shoots=mix(vec3(.38,.35,.159),vec3(.26,.432,.104),vines*.74+.17*bramble);
  color=mix(color,shoots,vine*.58*(1.-seam));
  vec3 scrub=mix(vec3(.12,.219,.126),vec3(.45,.48,.224),brush*.6+bramble*.36);
  color=mix(color,scrub,openCliff*.68);
  vec2 lake = (coord-vec2(72.,227.))/vec2(46.,28.);
  float shore = length(lake) + .21*grain(coord*.15);
  color = mix(color,vec3(.085,.21,.49)+.063*noiseAt(coord*vec2(.22,1.77)+elapsed*.4),1.-smoothstep(.94,1.,shore));
`);
const creek = paint(`
  float ripples=grain(vec2(coord.x*6.1,coord.y*27.-elapsed*.75));
  float margin=smoothstep(.02,.29,min(coord.x,1.-coord.x));
  float thin=sin(143.*coord.y-elapsed*2.9+4.3*ripples);
  vec3 deep=mix(vec3(.105,.209,.258),vec3(.335,.574,.602),ripples*.76+thin*.08);
  color=mix(vec3(.185,.303,.179),deep,margin);
  color+=vec3(.412,.441,.331)*smoothstep(.63,.83,ripples)*margin;
`);
const fall = paint(`
  float u=coord.x,t=coord.y;
  float current=grain(vec2(u*19.+2.44*t,t*11.-elapsed*2.9));
  float wind=sin(u*12.+t*4.+elapsed*1.2)*.03;
  u+=smoothstep(.04,.94,t)*(.024*(current-.45)+.024*sin(t*5.1+elapsed*.93+u*11.));
  float chute=noiseAt(vec2(u*11.+.71*wind,1.+.9*t));
  float threads=grain(vec2(u*42.+wind+t*.34,t*3.87-elapsed*.94));
  float broken=noiseAt(vec2(u*145.+t*4.,t*19.-elapsed*6.));
  float plume=grain(vec2(u*12.+threads*.42,t*3.71-elapsed*1.03));
  float volume=smoothstep(.14,.87,.64*plume+.29*threads+.18*broken);
  if(t<0.){
    float eddy=grain(vec2(u*13.,t*31.-elapsed*.85)+.49*threads);
    color=mix(vec3(.04,.248,.374),vec3(.319,.671,.797),eddy);
    float froth=smoothstep(.52,.74,eddy+.13*threads+.18*smoothstep(-.26,0.,t));
    float run=grain(vec2(38.*u,12.*t-elapsed*2.5)+.93*current);
    float lip=smoothstep(-.094,.0,t);
    color=mix(color,vec3(.87,.946,1.),clamp(froth+.63*lip*run,0.,1.));
  }else{
    // Streaks stretch as they accelerate. Break the sheet into individual
    // channels and feather only the spray, retaining the solid white core.
    float edge=abs(2.*u-1.)+t*(.52*(.48-plume)+.37*(.49-broken));
    float gaps=(1.-smoothstep(.17,.34,threads))*.61*smoothstep(.13,.85,t);
    gaps+=max(.0,.33-chute)*2.8*smoothstep(.016,.51,t);
    if(edge+gaps>1.02 || (threads<.137&&t>.17))discard;
    float curtain=grain(vec2(u*6.4+t*.55,t*1.64-elapsed*.61));
    float shadow=.336*plume+.206*threads+.108*broken+.17*curtain+.18*chute-.083*smoothstep(.29,.92,u+.24*wind);
    color=mix(vec3(.294,.475,.758),vec3(.85,.929,1.),smoothstep(.17,.54,shadow));
    color=mix(color,vec3(1.,.977,.877),smoothstep(.44,.69,shadow+.12*t));
    color+=vec3(.06,.073,.08)*smoothstep(.61,.82,broken+volume*.23);
    color=mix(color,vec3(.867,.889,1.),smoothstep(.61,.96,t)*.47);
    color+=vec3(.104,.062,.015)*smoothstep(.53,.74,plume+threads*.27);
    color*=.813+.194*smoothstep(.12,.52,chute);
    float filament=grain(vec2(u*68.+.48*current+wind*3.,t*8.4-elapsed*2.64));
    float stream=smoothstep(.28,.81,.49*current+.51*filament);
    float spray=smoothstep(.49,.82,stream*.47+.23*broken+.31*threads+.16*t);
    float volumeShade=smoothstep(.06,.24,t)*(1.-smoothstep(.68,.91,t));
    color=mix(color,vec3(.411,.614,.879),.41*volumeShade*(1.-stream)*smoothstep(.21,.76,1.-chute));
    color+=vec3(.088,.094,.112)*(spray+.84*(filament-.48));
    color=mix(color,vec3(.946,.977,1.),.61*(1.-smoothstep(.01,.11,t))*smoothstep(.31,.61,current));
  }
`);

const village = new THREE.ShaderMaterial({
  vertexColors: true, side: THREE.DoubleSide, uniforms: {},
  vertexShader: `

    varying vec3 tint; varying float haze;
    void main(){
      vec4 world = modelMatrix*vec4(position,1.);
      
      haze = distance(world.xyz,cameraPosition);
      float sun = dot(normal,vec3(.74,.58,-.34));
      float roof=step(.37,normal.y);
      float groundShade=.76+.24*smoothstep(0.,9.,world.y);
      tint = vec3(.033,.036,.096) + groundShade*color * mix(vec3(.39,.395,.566),vec3(1.23,1.042,.829),smoothstep(-.17,.65,sun));
      tint+=vec3(.143,.064,.012)*roof;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: `${air} varying vec3 tint; varying float haze;
    void main(){if(smoothstep(1150.,1480.,haze)>stipple()) discard;gl_FragColor=vec4(atmosphere(tint,haze),1.);}`,
});

function* buildings(start, rng, low, forest) {
  const points = [], colors = [];

  function triangle(first, second, third, color) {
    for(const v of [first,second,third]) points.push(v[0],v[1],v[2]+start);
    colors.push(...color, ...color, ...color);

  }
  function face(first, second, third, fourth, color) {
    triangle(first, second, third, color);
    triangle(first, third, fourth, color);
  }
  function house(east, distance, size, floor=valley(east,distance)) {
    if (Math.abs(east-center(distance))<59 || Math.hypot((east-72)/46,(distance-227)/28)<.96) return;
    const roof = floor + size * (.69 + rng()*.74);
    const angle = Math.floor(distance/61)*1.571+.41*sin(east*.037)+.42*cos(distance*.036)+(rng()-.5)*.27, along = cos(angle), across = sin(angle);
    const point = (right, up, back) => [east + size*(right*along-back*across), up, -distance+size*(right*across+back*along)];
    const footprint = [[-.55,.72],[.55,.72],[.55,-.72],[-.55,-.72]];
    // Later daytime shore only. No new random draws: all procedural
    // settlements, the protected first coast and the arch keep their seeds.
    const artPort=(distance>37579&&distance<37918&&east-center(distance)>63&&size>2.85)||
      (distance>4200&&size>4.13&&Math.abs(east-center(distance))<136&&sin(distance*.66+east*.19)>.23);
    const base = footprint.map(([right, back]) =>{
      const p=point(right,floor-3,back);
      if(artPort)p[1]=Math.min(floor-1.27,valley(p[0],-p[2])-.29);
      return p;
    });
    const top = footprint.map(([right, back]) => point(right, roof, back));
    const near = point(0, roof+size*.48, .72), far = point(0, roof+size*.48,-.72);
    const stucco = [.83,.69+rng()*.16,.56+rng()*.23];
    const clay=rng();
    const tile = [.65+clay*.35,.198+clay*.28,.084+clay*.15];
    for (let index = 0; index < 4; index++) {
      const next = (index+1)%4;
      if(!artPort||index!==0)face(base[index],base[next],top[next],top[index],stucco);
    }
    triangle(top[0],top[1],near,stucco);
    triangle(top[2],top[3],far,stucco);
    face(near,top[1],top[2],far,tile);
    face(top[0],near,far,top[3],tile);
    if(artPort){
      const dusk=[.173,.178,.246],slate=[.411,.371,.328],ochre=[.695,.540,.400],
        timber=[.345,.205,.143],glass=[.196,.274,.329];
      const glaze=(v,k)=>v.map(t=>t*k);
      const H=(u,y,z=.725)=>point(u,y,z);
      const bY=(u)=>mix(base[0][1],base[1][1],u+.5);
      const level=roof-size*.59,eye=roof-size*.168;
      // Actual window recesses in the road-facing facade. The entire
      // brick surround has a sill, skew nosing, frame and small lintel.
      const win=low&&size<4.2?[[-.18,.18]]:[[-.409,-.168],[.101,.369]];
      const band=(l,r,y,e,z,col)=>face(H(l,y,z),H(r,y,z),H(r,e,z),H(l,e,z),col);
      let column=-.55;
      face(base[0],base[1],H(.55,level),H(-.55,level),stucco);
      band(-.55,.55,eye,roof,.725,stucco);
      for(const [l,r] of win){
        band(column,l,level,eye,.725,stucco);
        band(l,r,level,eye,.665,glass);
        face(H(l,level),H(l,level,.665),H(l,eye,.665),H(l,eye),timber);
        face(H(r,level,.665),H(r,level),H(r,eye),H(r,eye,.665),ochre);
        face(H(l,eye,.665),H(l,eye),H(r,eye),H(r,eye,.665),dusk);
        band(l-.026,r+.026,level-.071,level-.021,.754,slate);
        band(l-.016,r+.016,eye+.003,eye+.068,.744,ochre);
        if(!low)band((l+r)*.5-.016,(l+r)*.5+.016,level,eye,.662,timber);
        if(clay>.47)band(l-.101,l-.025,level-.013,eye+.04,.752,timber);
        column=r;
      }
      band(column,.55,level,eye,.725,stucco);
      // Uneven stone feet and a porch where the houses face a fall. These
      // slice corners sample the actual same valley field, never the road.
      for(const f of [-1,1]){
        for(let b=0;b<(low?2:3);b++){
          const t0=-.66+1.32*b/(low?2:3),t1=-.66+1.32*(b+1)/(low?2:3);
          const q0=point(f*.557,floor-.1,t0),q1=point(f*.557,floor-.1,t1);
          const y0=valley(q0[0],-q0[2]),y1=valley(q1[0],-q1[2]);
          face(point(f*.559,y0-.135,t0),point(f*.559,y1-.135,t1),
               point(f*.559,Math.max(y1+.34,floor+.067),t1),point(f*.559,Math.max(y0+.34,floor+.067),t0),
               glaze(slate,.79+.061*b+.04*f));
        }
        const ridge=(x,z,h=0)=>point(f*x,roof+size*.48*(1-x/.55)+h,z);
        const slat=[ridge(.527,-.785,.114),ridge(.575,-.785,.039),ridge(.575,.795,.039),ridge(.527,.795,.114)];
        face(...slat,glaze(tile,.65));
        if(clay>.28){
          for(let i=0;i<(low?2:4);i++){
            const u=.1+i*.112;
            face(ridge(u,-.695,.085),ridge(u+.019,-.696,.069),ridge(u+.019,.702,.069),ridge(u,.698,.085),glaze(tile,.735+.094*i));
          }
        }
      }
      // Dark lintel/threshold folded into the terrain. No floating shadows.
      const dv=[H(-.113,0,.76),H(.113,0,.76),H(.139,0,.875),H(-.139,0,.875)];
      for(const p of dv)p[1]=valley(p[0],-p[2])+.044;
      face(...dv,slate);
    }
    if(!artPort&&(!low || size>4.3)){
      const dark=[.135,.155,.267];
      for(const x of [-.32,.32]){
        const a=roof-size*.36,b=roof-size*.112;
        face(point(x-.08,a,.726),point(x+.08,a,.726),point(x+.08,b,.726),point(x-.08,b,.726),dark);
        face(point(.556,a,x-.08),point(.556,a,x+.08),point(.556,b,x+.08),point(.556,b,x-.08),dark);
      }
    }
    if(size>3.95){
      const flue=roof+size*.64;
      face(point(.12,roof,.4),point(.24,roof,.4),point(.24,flue,.4),point(.12,flue,.4),stucco);
      face(point(.24,roof,.4),point(.24,roof,.25),point(.24,flue,.25),point(.24,flue,.4),stucco);
    }
    if(!low && size>4.24 && start<984){
      // Tiny eaves and warm banding help the harbour read as streets of
      // individual dwellings instead of a single mass of flat red roofs.
      const shade=[.298,.167,.111],frame=[.749,.498,.288];
      for(const f of [-1,1]){
        face(point(f*.56,roof-.23,.735),point(f*.56,roof-.23,-.735),
             point(f*.56,roof+.035,-.735),point(f*.56,roof+.035,.735),shade);
        face(point(f*.562,roof-size*.61,.682),point(f*.562,roof-size*.61,-.682),
             point(f*.562,roof-size*.563,-.682),point(f*.562,roof-size*.563,.682),frame);
      }
      face(point(-.116,floor-.24,.73),point(.116,floor-.24,.73),point(.116,floor+size*.473,.73),point(-.116,floor+size*.473,.73),shade);
    }
    const shade = [-size*1.4,.15,size*.88];
    const foot = top.map(([right,,back]) => [right,floor+.17,back]);
    const tip = foot.map(corner => corner.map((value,index) => value+shade[index]));
    face(foot[0],foot[1],tip[1],tip[0],[.16,.17,.32]);
    face(foot[3],foot[0],tip[0],tip[3],[.16,.17,.32]);
  }
  function spire(east, distance, floor, radius, height, sides, body, cap) {
    const tip = [east, floor+height+cap, -distance];
    const ring = (index, level) => [east+radius*cos(index*6.283185/sides),level,-distance+radius*sin(index*6.283185/sides)];
    for (let index=0; index<sides; index++) {
      const left = ring(index,floor+height), right = ring(index+1,floor+height);
      face(ring(index+1,floor),ring(index,floor),left,right,body);
      triangle(right,left,tip,cap>10 ? [1,.69,.23] : [.33,.46,.09]);
      if (height>16) {
        const sidePoint = (fraction,level) => [mix(left[0],right[0],fraction)*1.013-east*.013,level,mix(left[2],right[2],fraction)*1.013+distance*.013];
        for (let base=floor+height-9;base>floor+8;base-=12) {
          face(sidePoint(.65,base),sidePoint(.35,base),sidePoint(.35,base+5),sidePoint(.65,base+5),[.19,.23,.42]);
          triangle(sidePoint(.65,base+5),sidePoint(.35,base+5),sidePoint(.5,base+6.7),[.19,.23,.42]);
        }
        const ledge = floor+height-2;
        face(sidePoint(1,ledge),sidePoint(0,ledge),sidePoint(0,ledge+.9),sidePoint(1,ledge+.9),[.77,.54,.22]);
      }
    }
  }
  const phase = Math.floor(start/span),legacy=start<3800;
  const density=legacy?1:settlement(start+span*.54);
  const dense=legacy?(start<690||rng()<.63):density>.39;
  const groveScale=legacy?1:coastStyle(start+span*.54,4);
  for (let row=0; row<29; row++) {
    if(row%4===0) yield;
    const distance = start + row*6.6 + 2;
    const population=legacy?1:settlement(distance);
    for (let column=0; column<(dense?21:11); column++) {
      if(!legacy&&rng()>population*(.53+.61*Math.exp(-column*.085)))continue;
      const street=distance+3.5*sin(column*.48+distance*.074);
      const east = coast(distance) - 13 - column*6.8 - rng()*1.37+2.1*cos(column*.94+distance*.041);
      if (east<wall(distance)+19 || rng()<.07 || row%9===3 || column%7===4 || sin(east*.038+distance*.11)+cos(distance*.059)<-1.59) continue;
      house(east, street+rng()*1.52, 3.55+rng()*1.39);
    }
  }
  // Campaniles punctuate the districts instead of a regular roof grid.
  for(let j=0;j<(legacy?(dense?3:1):density>.71?2:density>.43?1:0);j++){
    const d=start+31+60*j, x=coast(d)-22-j*24;
    if(x>wall(d)+25 && Math.abs(x-center(d))>39){
      spire(x,d,valley(x,d)-2,3.4,17+rng()*6,6,[.99,.835,.65],11);
    }
  }
  for (let grove=0; grove<(legacy?1:groveScale)*(dense ? 16 : 38); grove++) {
    if(grove%5===0) yield;
    const near = start + rng()*span, middle = mix(wall(near)+34,coast(near)-34,rng());
    for (let index=0; index<(low ? 13 : 25); index++) {
      const distance = near+(rng()-.5)*31, east = middle+(rng()-.5)*26;
      if (Math.abs(east-center(distance))<31 || east < wall(distance)+12 || east > coast(distance)-9 || Math.hypot((east-72)/46,(distance-227)/28)<.96) continue;
      if (grove%7===2&&(legacy||rng()<density*.71)) house(east,distance,3+rng()*2);
      else forest.tree(east,distance,2+rng()*3,3+rng()*4);
    }
  }
  // Irregular lines of olive trees on the field boundaries. Invert the
  // broad bend of the plots so the rows track the sown hillside naturally.
  const hedge=random(phase*77991+64);
  for(let k=0;k<(legacy?1:groveScale)*(low?7:12);k++){
    const d0=start+hedge()*span,x0=mix(wall(d0)+33,coast(d0)-21,hedge());
    const y=Math.round((-.4*x0+.92*d0+3.1*cos(.061*x0-.013*d0)+2.3*cos(.079*d0)+1.06)/23)*23;
    for(let j=0;j<8;j++){
      const x=x0+(j-4)*2.7+hedge()*.76;
      let d=d0;
      for(let t=0;t<3;t++)d=(y+.4*x-3.1*cos(.061*x-.013*d)-2.3*cos(.079*d)-1.08)/.92;
      d+=hedge()*.74-.37;
      if(d<start||d>start+span||Math.abs(x-center(d))<53 || x<wall(d)+25 || x>coast(d)-23||Math.hypot((x-72)/46,(d-227)/28)<1.07)continue;
      if(hedge()>.14)forest.tree(x,d,1.15+hedge()*.79,1.7+hedge()*2.17);
    }
  }
  if (phase>5 && phase<13 && random(phase*77263)()<.116) {
    const focus = start+span*.44, base = wall(focus)-95, level = summit(focus)-12;
    for (let tower=0; tower<56; tower++) {
      if(tower%8===0) yield;
      const side = (rng()-.5)*85, back = (rng()-.5)*65;
      const scale = 1-Math.hypot(side,back)/65;
      const height = 19+(tower%4===0 ? 98 : 53)*scale*rng();
      const east = base+side, distance = focus+back, radius = 3+rng()*6;
      spire(east,distance,level-25,radius,height+25,8,[1,.95,.8],12+scale*28);
      spire(east,distance,level+height-3,radius*1.1,3.4,8,[1,.81,.4],1);
    }
    spire(base,focus,level,9,115,8,[1,.99,.85],54);
  }
  yield;
  const model = new THREE.BufferGeometry();
  model.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  model.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));

  yield;
  model.computeVertexNormals();
  return new THREE.Mesh(model,village);
}

function* segment(index, low, clouds) {
  const start = index*span, rng = random(8621+index*9937), group = new THREE.Group();
  const patch = (w,h,sample)=>grid(w,h,sample,start);
  const add = (geometry, material) => group.add(new THREE.Mesh(geometry,material));
  const legacy=start<3800;
  const heads=legacy?[]:drainages(start-90,start+span+90);
  const steps = low ? 64 : 112;
  // Position is the same on every vertical/sideways slice of this row.
  // Sample it once instead of re-running the atlas geologic envelopes
  // 130+ times per row (sky, meshes, and shadow passes stay identical).
  const axes=Array.from({length:steps+1},(_,i)=>{
    const d=start+(i/steps)*span;
    return [d,wall(d),summit(d),coast(d),d<=3800?0:coastStyle(d,2)-1];
  });
  const axis=along=>axes[Math.round(along*steps)];
  add(patch(steps,low?31:48, (along, up) => {
    const [distance,west,peak, ,fold]=axis(along);
    const y=up*peak;
    const ledge=1.9*sin(y*.27+distance*.053)+1.17*sin(y*.53+sin(distance*.23));
    const buttress=6.8*sin(.149*distance+up*.79)+3.8*sin(distance*.36+up*4.1);
    const flute=(.47+.53*roll(distance,7,551))*4.6*sin(.57*distance+.24*roll(y,8,779)+up*1.6);
    const folded=distance<=3800?0:fold*Math.sin(up*Math.PI)
      *(19*roll(distance+up*36,97,147)+9*roll(distance-up*77,23,621));
    const relief = folded+(flute+ledge+buttress+sin(4.7*distance-up*3)*1.62+
      sin(distance*.57+up)*2.85+2*sin(distance*.9-up*11))*smooth(1,.8,up)+21*(1-up)**3;
    if(distance<=4000)return [west+relief, mix(-5,peak,up),-distance,distance,up];
    const rib=roll(distance+17*up,18,792);
    const step=(y+.147*distance+2.8*rib)/16;
    const ledges=(smooth(.12,.19,step-Math.floor(step))-smooth(.48,.93,step-Math.floor(step)));
    const exposure=smooth(4000,4850,distance)*smooth(.05,.47,up)*smooth(.995,.84,up);
    const broken=exposure*(6.71*rib+ledges*(2.7+1.93*roll(distance-y*.07,9,88))+3.1*roll(distance-up*14,6.8,91));
    return [west+relief+broken,mix(-5,peak,up),-distance,distance,up];
  }),rock);
  yield;
  const creekAxis=(d,t)=>d+t*.052+6.4*sin(t*.024);
  function plateauShape(distance,t,west=wall(distance),peak=summit(distance)){
    const x=west-t;
    const spine=(d,w)=>Math.max(0,1-Math.abs(t-d)/w);
    const a=spine(349+49*sin(distance*.02),153);
    const b=spine(673+115*roll(distance,127,427),261);
    const c=spine(1020+83*cos(distance*.017),258);
    const ridges=a*(103+62*roll(distance,89,710))+b*(233+125*roll(distance,148,418))+
      c*(284+161*roll(distance,121,721));
    const crags=smooth(105,350,t)*(31*roll(distance+x*.41,49,81)+19*roll(distance+t*.29,18,7)
      +9*cos(x*.061-distance*.11));
    let notch=0;
    if(!legacy&&t<335){
      for(const {d,w} of heads){
        const offset=distance-creekAxis(d,t);
        if(Math.abs(offset)>w+12)continue;
        const radius=3.1+w*.33+3.5*smooth(18,234,t);
        notch=Math.max(notch,(3.2+w*.18)*smooth(0,15,t)*(1-smooth(220,335,t))*Math.exp(-((offset/radius)**2)));
      }
    }
    return [x,peak+ridges+crags-notch,-distance,-t,distance];
  }
  add(patch(steps,low?32:49,(along,across)=>{
    const [distance,west,peak]=axis(along);
    return plateauShape(distance,across*across*1350,west,peak);
  }),plateau);
  if(!legacy){
    for(const stream of heads){
      if(stream.d<start||stream.d>=start+span||stream.w<7.5)continue;
      const length=118+stream.w*4.6;
      add(patch(low?5:8,low?20:36,(u,v)=>{
        const t=length*v,w=(1.3+stream.w*.11)*smooth(1.05,.76,v)*(1+.13*sin(t*.19)),
          d=creekAxis(stream.d,t)+(u-.5)*w;
        const p=plateauShape(d,t);p[1]+=.36+.13*sin(v*38.1);
        p[3]=u;p[4]=v;return p;
      }),creek);
    }
  }
  yield;
  add(patch(steps, 40, (along, across) => {
    const [distance,west, ,shore]=axis(along),east=mix(west-9,shore,across);
    return [east,valley(east,distance,shore),-distance,east,distance];
  }),fields);
  yield;
  const forest=woodland(start,low);
  group.add(yield* buildings(start,rng,low,forest));
  yield;
  const trees=forest.mesh();
  if(trees)group.add(trees);
  if(index===0 || random(index*629384)()<.38)group.add(gulls(index));
  yield;
  group.add(harbour(index,low));
  const falls=legacy
    ? index===0 ? [[69,8],[111,51],[149,17],[161,4],[177,5]]
      : Array.from({length:1+Math.floor(rng()*4)},(_,order)=>[23+order*44+rng()*10,4+rng()*24])
    : heads.filter(x=>x.d>=start&&x.d<start+span).map(x=>[x.d-start,x.w]);
  for (const [offset,breadth] of falls) {
    yield;
    const source = start+offset;
    const nx=Math.max(12,Math.ceil(breadth*(low?1.25:2.13)));
    const curtain=(u,t)=>{
      const channel=(u-.5)*breadth;
      const rim=source+channel;
      const spread=channel*(.34+.13*sin(channel*.49))+1.23*sin(channel*1.21);
      const wind=t*t*(2.14*sin(channel*.73+t*4.1)+1.32*cos(channel*.41-t*6.92));
      const distance=rim+t*t*spread+wind;
      const crest=summit(rim);
      const height=mix(crest+1.35,3,t*t)+t*t*4*sin(channel*.71+5*t);
      const radius=27+6.9*sin(channel*.32)+2.44*cos(channel*.84)+4*cos(channel*.14);
      return [wall(rim)+.72+radius*t+6*t*t*sin(channel*.18+t*4),height,-distance,u,t];
    };
    add(patch(nx,low?18:28,curtain),fall);
    add(patch(nx,26,(u,t)=>{
      const stream=(u-.5)*breadth;
      const distance=source+stream*(1-.52*t+.14*sin(t*17))+t*(14+20*cos(t*9));
      return [wall(distance)+.72-t*195,summit(distance)+1.35,-distance,u,-t];
    }),fall);
    // Detached parallel jets cleave away from the main sheet at the lip.
    if(breadth>11){
      for(const f of [-1,1]) {
        add(patch(7,16,(u,t)=>{
          const q=.5+f*(.35+.14*u);
          const [x,y,z]=curtain(q,t);
          return [x+t*(7+1.6*sin(u*17)),y-1.3*t,z+f*t*t*3.7,u,t];
        }),fall);
      }
    }
    // Narrow, side-lit runnels unfold from the lip. Braid the discharge
    // instead of widening the whole fall into a thicker white panel.
    if(breadth>15 && !low){
      const plumeCount=breadth>30?5:3;
      const strandGrid=patch(plumeCount*6,21,(u,t)=>{
        const id=Math.min(plumeCount-1,Math.floor(u*plumeCount+.00001)),v=u*plumeCount-id;
        const q=.065+.862*(id+.28)/plumeCount;
        const [x,y,z]=curtain(q,t);
        const width=(.58+.92*t+1.83*t*t)*(.83+.41*sin(31.*q));
        // Omit bridges between adjacent strands in the index buffer below.
        return [x+(.37+q)*t*(8+2.47*sin(q*24+t*5.)),y-.84*t,
          z+(v*1.2-.5)*width+t*t*3.8*sin(17*q+t*6.3),v*1.2,t];
      });
      const tri=strandGrid.index.array,row=plumeCount*6;
      for(let y=0;y<21;y++)for(let k=5;k<row;k+=6)tri.fill(0,(y*row+k)*6,(y*row+k+1)*6);
      add(strandGrid,fall);
    }
    const toe=wall(source)+38;
    const base=valley(toe,source);
    clouds(group, toe, base+14, -offset, 23+breadth*.72, rng, true);
    // A lower bank lies across the impact zone. Displace along the valley
    // and sample its height under each jet, including small tributaries.
    const jets=random(index*7327+Math.floor(offset*131));
    for(let i=0;i<(breadth>22?5:2);i++){
      const delta=(jets()-.5)*(breadth+32);
      const east=wall(source+delta)+52+jets()*17;
      clouds(group,east,valley(east,source+delta)+9+jets()*6,-offset-delta,14+jets()*16,jets,true);
    }
    if (breadth>11) {
      clouds(group,wall(source)+37,46,-offset-6,17+breadth*.48,rng,true);
      if(breadth>30){
        clouds(group,wall(source)+36,74,-offset-17,25,rng,true);
        const spray=random(index*1459+offset);
        for(let i=0;i<6;i++)clouds(group,wall(source)+43+spray()*15,35+spray()*55,
          -offset+spray()*72-33,12+spray()*24,spray,true);
      }
    }
  }
  if(legacy||falls.length||random(index*4907+783)()<coastStyle(start+96,5)*.57)
    clouds(group,wall(start+92)+26,98+rng()*64,-92,23+rng()*22,rng,false);
  group.traverse(object=>{
    object.layers.enable(1);
    if(!object.geometry)return;
    const g=object.geometry;
    // Restrict CPU culling to the same fully invisible band as the fragment
    // shader. Mist and birds carry separate, expanded bounds for their motion.
    if(g.attributes.puff || g.attributes.nest) {
      const b=g.boundingSphere;
      object.userData.front=b.center.z+b.radius;
      object.userData.limit=g.attributes.nest?278:1460;
    }else{
      g.computeBoundingBox();
      object.userData.front=g.boundingBox.max.z;
      object.userData.limit=g.attributes.surfaceId?1390:1480;
    }
  });
  return group;
}

export function landscape(scene, low, clouds) {
  const sections = new Map();
  // Amortize the next town over many frames. Only complete groups enter the
  // scene, well outside the visible range. Seeking can finish a job immediately.
  let next=null;
  function prepare(index) {
    return {index, iterator:segment(index,low,clouds), result:null};
  }
  function finish(index){
    const task=next?.index===index ? next : prepare(index);
    while(!task.result?.done) task.result=task.iterator.next();
    if(next===task) next=null;
    return task.result.value;
  }
  return distance => {
    const current = Math.floor((distance+42)/span);
    for (const [index, group] of sections) {
      if (index>=current-2 && index<=current+9) continue;
      group.traverse(object => { if (object.isMesh) object.geometry.dispose(); });
      scene.remove(group);
      sections.delete(index);
    }
    for (let index=current-2; index<=current+9; index++) {
      if (sections.has(index)) continue;
      const group = finish(index);
      scene.add(group);
      sections.set(index,group);
    }
    if(next?.index!==current+10) next=prepare(current+10);
    if(!next.result?.done) next.result=next.iterator.next();
    for(const [index,group] of sections){
      group.position.z=origin.value-index*span;
      const ahead=index*span-distance;
      for(const item of group.children){
        const {front,limit}=item.userData;
        item.visible=ahead-front<limit+28;
      }
    }
    return sections.size;
  };
}

export function ocean(scene, low) {
  const reflection = new THREE.WebGLRenderTarget(low?320:512,low?180:288);
  const mirror = new THREE.PerspectiveCamera(), projection = new THREE.Matrix4();
  // Only distant land, sky and harbour forms can be seen across the bay.
  mirror.layers.set(1);
  const material = paint(`
    vec2 map = place.xz-vec2(0.,origin);
    float distanceInland = shoreline(-map.y);
    float offshore = map.x-distanceInland;
    vec2 waves = map*vec2(.085,.39) + elapsed*vec2(.23,.48);
    float swell = grain(waves*.28);
    float ripple = grain(waves+2.*swell);
    float light = noiseAt(waves*2.3+3.*ripple);
    vec3 eye = normalize(cameraPosition-place);
    vec3 normalWave = normalize(vec3((swell-.5)*.44+(light-.5)*.11,1.,(ripple-.5)*.59));
    float specular = max(dot(reflect(-eye,normalWave),normalize(vec3(.59,.425,-.69))),0.);
    float halo=pow(max(dot(eye,normalize(vec3(-.59,.425,.69))),0.),33.);
    vec4 clip = mirrorView * vec4(place,1.);
    vec2 sampleAt = clip.xy/clip.w*.5+.5+vec2(swell-.5,ripple-.5)*vec2(.038,.105);
    vec3 reflected = texture2D(viewMap,clamp(sampleAt,.002,.998)).rgb;
    color = mix(vec3(.025,.096,.362),vec3(.088,.316,.763),.17+swell*.53+ripple*.38);
    float shelf=(1.-smoothstep(12.,119.,offshore+42.*(swell-.5)))*(1.-smoothstep(1130.,1460.,range));
    color=mix(color,vec3(.055,.513,.637),shelf*.82);
    float line=grain(map*vec2(.018,.164)+vec2(.41,.43)*elapsed+1.92*swell);
    color+=vec3(.087,.131,.161)*smoothstep(.51,.725,line);
    color = mix(color,reflected,.12+.191*pow(1.-eye.y,3.));
    color += vec3(1.,.764,.402)*(pow(specular,53.)*.36+pow(specular,210.)*1.49);
    color+=vec3(.389,.211,.068)*halo;
    color += smoothstep(.795,.95,ripple*.52+light*.48)*.34;
    float beach = mix(offshore,175.,smoothstep(1160.,1460.,range)) + 15.*(swell-.5)+4.*(ripple-.5);
    color = mix(color,vec3(.105,.725,.82),.75*(1.-smoothstep(4.,31.,beach)));
    float foam = sin(beach*.92+elapsed*1.46+1.71*swell)+ripple*1.29;
    float curl=smoothstep(.87,1.21,sin(beach*.38+elapsed*1.71+line*.94)+.46*ripple);
    color+=vec3(.37,.316,.27)*curl*smoothstep(.32,.75,line)*(1.-smoothstep(8.,47.,beach));
    color = mix(color,vec3(.97,.99,1.),max(1.-smoothstep(1.,7.,beach),smoothstep(1.12,1.67,foam)*(1.-smoothstep(3.,20.,beach))));
  `,{sea:true,header:coastline+'uniform mat4 mirrorView; uniform sampler2D viewMap;',uniforms:{mirrorView:{value:projection},viewMap:{value:reflection.texture}}});
  // Concentrate vertices around the camera to keep the horizon and oblique
  // angles stable. World-space sampling keeps the waves stationary as it moves.
  const spread = t => 820*t + 3230*t**5;
  const oceanFloor = grid(112,112,(u,v)=>[spread(2*u-1),0,spread(1-2*v)]);
  const water = new THREE.Mesh(oceanFloor, material);
  water.frustumCulled = false;
  scene.add(water);
  const direction = new THREE.Vector3();
  return (renderer,camera) => {
    water.position.set(camera.position.x,0,camera.position.z);
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.position.copy(camera.position);
    mirror.position.y *= -1;
    camera.getWorldDirection(direction);
    direction.y *= -1;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);
    mirror.up.y *= -1;
    mirror.lookAt(direction.add(mirror.position));
    mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    water.visible = false;
    renderer.setRenderTarget(reflection);
    renderer.render(scene,mirror);
    water.visible = true;
  };
}
