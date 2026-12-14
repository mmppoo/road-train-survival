// Distant geography, not a billboard. Far ridges are on the same metre grid
// as the road and remain anchored as the renderer rebases the origin.
import {noise,smooth} from './world-route.js';
const profiles={
 night:[96,188,103,980,0x53576d],snow:[230,485,236,770,0x8c9eae],
 wasteland:[72,210,121,850,0xaa7b53],mines:[88,304,164,755,0x66615c],
 volcanic:[146,390,218,970,0x6e4c50],forest:[108,238,139,1030,0x526c60],
 upland:[127,284,169,1120,0x677f5a]
};
const mats=new WeakMap();
function material(look,T){
 if(mats.has(look))return mats.get(look);
 const m=new T.ShaderMaterial({
  vertexColors:true,uniforms:look.uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`attribute float fadeEdge;varying vec3 wp,col;varying float fade0;void main(){vec4 k=modelMatrix*vec4(position,1.);wp=k.xyz;col=color;fade0=fadeEdge;gl_Position=projectionMatrix*viewMatrix*k;}`,
  fragmentShader:`
   uniform vec3 haze,horizon,lightDir; varying vec3 wp,col;varying float fade0;
   void main(){
    vec3 delta=wp-cameraPosition;float z=abs(delta.z),r=length(delta);
    float fade=fade0*(1.-smoothstep(1830.,2600.,z))*(1.-smoothstep(2550.,3480.,r));
    if(fade<.002)discard;
    vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
    if(n.y<0.)n=-n;
    float afternoon=smoothstep(-.17,.94,dot(n,lightDir));
    vec3 rock=col*(.61+.39*afternoon);
    vec3 skywash=mix(haze,horizon,.15);
    float air=clamp(.52+max(0.,r-1000.)*.00023,.45,.88);
    gl_FragColor=vec4(mix(rock,skywash,air),fade);
   }`
 });
 m.userData.keepAcrossChunks=true;
 mats.set(look,m);return m;
}
function fold(a,b,x){const s=smooth(a,b,x);return 4*s*(1-s);}
const highBands=[0,79,159,287,418,592,789,1020,1270,1590,1960,2360,2730];
const lowBands=[0,106,251,434,657,927,1232,1607,2026,2480,2730];
export function makeHorizon(T,world,sec,anchor,look,low){
 const {zone,length,globalStart,start}=sec,shape=profiles[zone.id];
 if(!shape||start>zone.length||start+length<0)return null;
 const [front,middle,back,spread,col]=shape,bands=low?lowBands:highBands;
 const rows=Math.max(3,Math.ceil(length/(low?49:27)));
 const p=[],c=[],fade=[],ix=[];
 const picked=new T.Color(col).convertLinearToSRGB(), a=new T.Color(0xbfc0c2).convertLinearToSRGB();
 function n(d,k,seed){return noise(d,k,zone.seed^seed);}
 for(const side of [-1,1]){
  const bank=p.length/3;
  for(let i=0;i<=rows;i++){
   const d=globalStart+length*i/rows,s=start+length*i/rows,at=world.pose(d);
   const x0=at.w-.19+3.2+18.6+(low?849:871);
   const xbase=side*x0,y0=world.groundHeight(d,xbase,at)-1.7;
   const y1=world.groundHeight(d,side*(x0-40),at),shapeSlope=(y0-y1)/40;
   // Terrain continues from the outer strip before independent folded massifs.
   const shift=130*n(d+side*280,650,355)-49*n(d,148,12542);
   const shiftFar=203*n(d-side*488,1048,22814);
   const open=smooth(4,560,s)*(1-smooth(zone.length-580,zone.length-11,s));
   for(let j=0;j<bands.length;j++){
    const ex=bands[j],x=xbase+side*ex;
    const baseMass=front*fold(-140,spread*.93,ex+shift)*
      (.39+.50*Math.abs(n(d+side*ex*.56,512,4431))+.25*n(d,238,7255));
    const folded=middle*fold(180,spread*1.92,ex+shift*.72)*
      (.36+.80*Math.abs(n(d-side*ex*.65,562,17881))+.23*n(d+ex*.55,192,1440));
    const blue=back*fold(940,spread*2.88,ex+shiftFar)*(.54+.37*n(d+x*.62,786,1180));
    const ripple=(18*n(d+x*.70,61,1669)+18*n(d-x*.65,175,337))*smooth(60,270,ex)*(zone.id==='snow'?1.15:.62);
    const hold=1-smooth(14,485,ex),real=baseMass+folded+blue+ripple;
    const y=y0+Math.max(-37,Math.min(28,shapeSlope*ex))*hold+smooth(48,325,ex)*(real-38);
    p.push(at.x-anchor.x+x,y-anchor.y,-(d-globalStart));
    const white=zone.id==='snow'?smooth(402,654,y):zone.id==='upland'?.22*smooth(340,840,y):.0;
    const lum=.89+.22*n(d+ex*.6,766,1203);
    c.push((picked.r+(a.r-picked.r)*white)*lum,(picked.g+(a.g-picked.g)*white)*lum,(picked.b+(a.b-picked.b)*white)*lum);
    fade.push(open*.92*smooth(0,183,ex)*(1-smooth(2150,2730,ex)));
    if(i&&j){const b=bank+i*bands.length+j,e=b-bands.length;ix.push(b,e,e-1,b,e-1,b-1);}
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.setAttribute('fadeEdge',new T.Float32BufferAttribute(fade,1));g.setIndex(ix);g.computeBoundingSphere();
 const m=new T.Mesh(g,material(look,T));m.name='distant actual folded relief';m.renderOrder=-30;
 return m;
}
