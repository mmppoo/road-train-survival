import * as THREE from '../../../../../../vendor/three/three.module.min.js';

import {atlasRelief,atlasLandmarkAt} from './atlas.js';
import {coastStyle} from './regions.js';

export const span = 192;
export const { sin, cos, PI, abs, max, min } = Math;
export const mix = (start, end, amount) => start + (end - start) * amount;
export function smooth(start, end, value) {
  const unit = min(1, max(0, (value - start) / (end - start)));
  return unit * unit * (3 - 2 * unit);
}
export function random(seed) {
  let state = seed | 0;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Value noise is evaluated at absolute chainage, never at a chunk's local origin.
function knot(n, salt) {
  let x = Math.imul(n ^ salt, 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return ((x ^ (x >>> 16)) >>> 0) / 2147483648 - 1;
}
export function roll(d, period, salt=0) {
  const u = d / period, i = Math.floor(u);
  const t = u - i;
  return mix(knot(i,salt),knot(i+1,salt), t*t*t*(t*(6*t-15)+10));
}
// The parent route supplies a tiny deterministic cross-zone join table.
 // Installed before the first chunk so there is no rebuild/pop at a late seek.
let atlasJoin=null;
if(typeof location!=='undefined' && location.pathname.includes('/coast-atlas/')){
 try{
   const q=new URLSearchParams(location.search).get('join');
   if(q){const a=JSON.parse(q);if(a.length>3&&a[1]>0)atlasJoin=a;}
 }catch{}
}
function linkSample(s,c){
 if(!atlasJoin||s<atlasJoin[0])return null;
 const i=(s-atlasJoin[0])/atlasJoin[1],m=Math.floor(i),t=i-m,a=2+3*m;
 if(a+3+c>=atlasJoin.length)return null;
 return mix(atlasJoin[a+c],atlasJoin[a+3+c],t)*.001;
}
export const center=s=>linkSample(s,0)??atlasCenter(s);
export const altitude=s=>linkSample(s,1)??atlasAltitude(s);
export const width=s=>linkSample(s,2)??atlasWidth(s);
export function atlasCenter(d) {
  return 31*sin(d/119)-8.6*sin(d/42)+3*cos(d/24) +
    16*roll(d,131,73)+4.5*roll(d,59,8)+36*roll(d,365,89) - 97*smooth(12,248,d)*(1-smooth(355,684,d)) -
    92*smooth(520,896,d)*(1-smooth(1230,1680,d)) + (d>2800?atlasRelief(d).steer:0);
}
function rawAtlasAltitude(d) {
  // No camera-dependent deformation. A descending spur opens the view of the bay.
  // Stretch the long rolling country after the first headland. The
  // derivative of chainage stays continuous at the end of the approach.
  const extra=max(0,d-1500);
  const z=d-.41*extra*extra/(extra+165);
  const high=204-34*sin(z/155)-8*sin(z/61)+2*cos(z/26)+38*roll(z,247,131)+7*roll(z,89,87);
  const inlet=smooth(-.051,.88,roll(z,1210,314))*smooth(1630,2610,d);
  const low=54+7*sin(z/64)+9*roll(z,130,44);
  const shelf=mix(low-12*smooth(110,275,d),high,smooth(675,1330,d)*(1-inlet));
  // The opening descent settles into the valley rather than forming a vertical ribbon.
  const headland=(1-smooth(-48,413,d))*(181-3.6*sin(d/31));
  const land=shelf+headland+(d>2800?atlasRelief(d).lift:0);
  if(d<=2800)return land;
  // Shoreline art is drawn at y=0. A low bay can expose salt flats, but
  // the physical road and its camera must never dive underneath open water.
  // C1 freeboard: exact unchanged terrain when >=25m above the sea.
  // The bay floor has its own rolling height; retain clearance from both
  // the physical sea plane and that independently streamed land surface.
  const floorQ=valley(atlasCenter(d),d)+7.9-15;
  const freeboard=15+(floorQ>4?floorQ:floorQ< -4?0:(floorQ+4)**2/16);
  const grade=land-freeboard,transition=10;
  if(grade>=transition)return land;
  if(grade<=-transition)return freeboard;
  return freeboard+(grade+transition)**2/(4*transition);
}
// Small C2 repairs only where the C1 coastal freeboard tracked a
// rapidly scalloped valley floor. The physical trail beyond served
// intervals, its ridge silhouettes, and the authored prologue are exact.
const knuckleProfiles=[
  [
    29049,
    29082,
    [
      25.998519453,
      2.437156719,
      29.816939525,
      -117.063838103,
      119.901876497,
      -41.393211398
    ]
  ],
  [
    30228,
    30281,
    [
      19.327153637,
      9.286855135,
      29.732640516,
      -176.461537634,
      205.707882153,
      -72.57648404
    ]
  ],
  [
    84511,
    84564,
    [
      16.992802339,
      6.642042087,
      30.672426113,
      -36.653965706,
      -39.487695943,
      37.596909271
    ]
  ]
];
export function atlasAltitude(d){
  if(d>=29049&&d<=84564){
    for(const [a,b,p] of knuckleProfiles){
      if(d<a||d>b)continue;
      const t=(d-a)/(b-a);
      return p[0]+t*(p[1]+t*(p[2]+t*(p[3]+t*(p[4]+t*p[5]))));
    }
  }
  return rawAtlasAltitude(d);
}
export const atlasWidth = d => 1.1+.17*sin(d*.032)+.12*roll(d,17,21)+.065*sin(d*.24);
export function farmland(d) {
  const normal=smooth(-.32,.57,-.64*cos(d/159)+.7*roll(d,265,982)+.19*sin(d/77))*smooth(120,315,d);
  const override=d>2600?atlasLandmarkAt(d,670):null;
  if(override&&['mills','farms','harbour'].includes(override.shape)){
    const dr=abs(d-override.km*1000);
    return mix(normal,.54+.42*smooth(670,105,dr),1-smooth(441,670,dr));
  }
  return normal;
}
export function roadProfile(d){
  const x=center(d);
  return {x,y:altitude(d),field:farmland(d),shoulder:2.1+1.15*roll(d,65,36)+.65*sin(d/29),
    bank:(center(d+4)+center(d-4)-2*x)*.21};
}
export function surface(offset,d,profile) {
  const x=abs(offset), field=profile?.field??farmland(d);
  const shoulder=profile?.shoulder??(2.1+1.15*roll(d,65,36)+.65*sin(d/29));
  const verge=max(0,x-shoulder);
  const bank=profile?.bank??((center(d+4)+center(d-4)-2*center(d))*.21);
  // Unequal shoulders: a wooded inland spur and a steeper exposed seaward side.
  const flank=smooth(3,26,x);
  const shelf=roll(d+offset*.36,68,offset<0?107:311);
  const rock=roll(d+offset*.59,13,84);
  const slope=(offset<0?.042:.069)+.021*sin(d/43+offset*.011);
  const hill=verge*verge*slope/(1+verge*.033);
  const buttress=flank*(.43*shelf+.17*rock+.113*sin(offset*.194+d*.23));
  const ruts=smooth(0,.24,x)*(-.029*Math.exp(-((x-.49)**2)/.043)*(.76+.24*sin(d*1.3))+.009*sin(.96*d)*Math.cos(offset*4));
  const flats=field*smooth(6,25,x);
  const terrace=flats*(.58*sin(d*.111+offset*.13)+.46*roll(d+offset*.28,29,3));
  const irregular=.31*sin(d*.25+offset)+.19*cos(offset*1.84-d*.21)+
    1.1*roll(d+offset*2,14,955)+1.6*sin(offset*.34+d*.096);
  return (profile?.y??altitude(d)) - bank*offset/(1+.025*x) - .033*x*x/(1+.26*x) -
    hill*(1-field*.978)*(1+buttress)+ruts+terrace+smooth(1.25,9,x)*irregular+
    smooth(3,30,x)*(3.4*sin(offset*.12+d*.06)+6*roll(d+offset,57,6));
}
// Terraces leave a tidal inlet in the middle of the first stretch.
// The water and the shoreline mesh sample exactly the same profile.
export const coastline = `
  float shoreline(float d){
    float bay=209.*smoothstep(48.,264.,d)*(1.-smoothstep(560.,976.,d))
              -113.*smoothstep(252.,338.,d)*(1.-smoothstep(362.,446.,d));
    float bend=55.*sin(d/1419.)+29.*sin(d/527.)+64.*pow(.5+.5*sin(d/3914.-.61),5.);
    return smoothstep(2400.,4400.,d)*bend+110.-94.*(1.-smoothstep(185.,392.,d))+123.*cos((d-54.)/163.)+44.*sin(d/309.)+24.*sin(d/41.)+6.*cos(d/9.)+2.*sin(d/3.4)+bay;
  }`;
export function coast(d) {
  const bay=209*smooth(48,264,d)*(1-smooth(560,976,d))-113*smooth(252,338,d)*(1-smooth(362,446,d));
  const bend=55*sin(d/1419)+29*sin(d/527)+64*(.5+.5*sin(d/3914-.61))**5;
  return smooth(2400,4400,d)*bend+110-94*(1-smooth(185,392,d))+123*cos((d-54)/163)+44*sin(d/309)+24*sin(d/41)+6*cos(d/9)+2*sin(d/3.4)+bay;
}
export function wall(d) {
  return min(center(d)-111,-248+73*cos((d-95)/92)+44*sin(d/60)+7*sin(d*.087)+2*cos(d*.82)
    + 23*smooth(56,0,abs(d-121)) + 52*roll(d,240,45)
    - 125*smooth(.18,.94,-cos((d-140)/179))+(d>2800?atlasRelief(d).wall:0)+(d>3800?coastStyle(d,6):0));
}
export const summit = d => d<=3800
  ? 222-49*cos((d-102)/151)+10*sin(d/64)+38*roll(d,230,9)+32*smooth(148,48,abs(d-115))
  : 222+coastStyle(d,1)+coastStyle(d,2)*(-49*cos((d-102)/151)+10*sin(d/64)+38*roll(d,230,9));
export function valley(east, distance, shore=coast(distance)) {
  return smooth(0, 95, shore - east) * (12 + 5 * sin(distance * .042 + east * .02)
    + 4 * cos(east * .06) + 13 * smooth(50, -130, east)) + 1.2;
}

export const noise = `
  float hash(vec2 point) {
    vec3 seed = fract(point.xyx * vec3(.1031,.103,.0973));
    seed += dot(seed,seed.yzx + 33.33);
    return fract((seed.x + seed.y) * seed.z);
  }
  float noiseAt(vec2 point) {
    vec2 cell = floor(point), part = fract(point);
    part = part * part * (3. - 2. * part);
    return mix(mix(hash(cell),hash(cell+vec2(1,0)),part.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),part.x),part.y);
  }
  float grain(vec2 point) {
    return noiseAt(point)*.53 + noiseAt(point*2.1)*.27 + noiseAt(point*4.4)*.14 + noiseAt(point*9.2)*.06;
  }
`;

export function grid(columns, rows, sample, start=0) {
  const positions = [], coords = [], indices = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const [east, height, depth, along = column / columns, across = row / rows] = sample(column / columns, row / rows);
      positions.push(east, height, depth+start);
      coords.push(along, across);
      if (row && column) {
        const end = row * (columns + 1) + column, start = end - columns - 2;
        indices.push(start, start + 1, end, start, end, end - 1);
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

export const clock = { value: 0 }, origin = {value:0};
// The last two streamed sections are always beyond the visible atmosphere.
// Shared by the last water grid and sky, including in portrait orientation.
export const horizon = `
  vec3 oceanHaze(vec3 dir){
    float gleam=pow(max(0.,dot(normalize(dir.xz),vec2(.689,-.725))),14.);
    return mix(vec3(.54,.65,.867),vec3(.243,.387,.738),smoothstep(.0,.126,-dir.y))
      +gleam*vec3(.137,.091,.042);
  }
  vec3 skyColor(vec3 direction){
        float up = direction.y;
        vec3 color = mix(vec3(.969,.775,.718),vec3(.266,.455,.918),smoothstep(-.024,.126,up));
        color = mix(color,vec3(.075,.177,.654),smoothstep(.066,.44,up));
        vec2 cirrus=direction.xz/max(.08,up+.12);
        float vapor = grain(cirrus*vec2(1.39,6.1)+.51*noiseAt(cirrus*2.7));
        color += smoothstep(.52,.82,vapor)*.12*(1.-smoothstep(.05,.31,up));
        
        float sunward=max(0.,dot(direction,normalize(vec3(.77,.41,-.61))));
        color+=vec3(.29,.166,.086)*pow(sunward,6.);
        vec2 wind=direction.xz/max(.033,up+.031);
        float stratus=grain(wind*vec2(1.66,3.7)+vapor*1.4);
        float cloud=smoothstep(.49,.67,stratus+.15*vapor)*smoothstep(.0,.088,up);
        color=mix(color,mix(vec3(.87,.72,.797),vec3(1.,.942,.822),smoothstep(.58,.75,stratus)),cloud*.47);
        color+=vec3(1.,.835,.438)*pow(sunward,255.);
        // Continue the sea's extinction colour beyond the mesh. Even when
        // descending from the ridge, its far edge stays below this blend.
        color=mix(oceanHaze(direction),color,smoothstep(-.001,.018,up));
        vec3 moon = normalize(vec3(.566,.104,-1.));
        float disc = 1.-smoothstep(.023,.025,length(direction-moon));
        disc *= smoothstep(.021,.024,length(direction-normalize(moon+vec3(-.009,.002,0.))));
        color = mix(color,vec3(.99,.97,.927),disc);
        return color;
  }`;
export const air = `
  // Increased haze near the valley floor, while keeping nearby ridges crisp.
  float stipple(){
    return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  }
  vec3 atmosphere(vec3 tone, float r) {
    vec3 violet=mix(vec3(.291,.40,.725),vec3(.534,.655,.903),smoothstep(750.,1500.,r));
    return mix(tone,violet,.114*smoothstep(30.,314.,r)+.234*smoothstep(184.,848.,r)+.652*smoothstep(704.,1480.,r));
  }`;
export function paint(fragment, options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { elapsed: clock, origin, ...options.uniforms }, side: THREE.DoubleSide,
    vertexShader: `varying vec3 place, facing; varying vec2 coord;

      ${options.vertexHeader || ''}
      void main(){
        ${options.vertexBody || ''}
        coord = uv; facing = normal; place = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(place,1.);
      }`,
    fragmentShader: `${noise} ${air} ${horizon}
      varying vec3 place, facing; varying vec2 coord; uniform float elapsed, origin;
      ${options.header || ''}
      void main(){
        if(cameraPosition.y<0. && place.y<0.)discard;
        float range = distance(cameraPosition,place);

        vec3 color;
        ${fragment}
        ${options.sea ? 'color=mix(color,oceanHaze(-eye),smoothstep(605.,2940.,range));' : 'color = atmosphere(color,range);'}
        ${options.sea ? '' : `
        if(range>960.){
          vec3 ray=normalize(place-cameraPosition);
          vec3 haze=ray.y<-.001?oceanHaze(ray):skyColor(ray);
          color=mix(color,haze,smoothstep(960.,1420.,range));
          if(range>1460.)discard;
        }`}
        gl_FragColor = vec4(color,1.);
      }`,
  });
}
