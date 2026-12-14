// A wet gully in the exposed eastern wall and a lighter, young stand in
// front. Heights always come from the actual rendered triangle in this chunk.
import {TAU,hash,random,shade,addAt,builder,mount,repeat,elevationArt,boulder} from './upland.js';
const {sin,cos,abs,max,min,PI}=Math;
const sites=[
 // look-in, far rill, shoulder tree, second bank group, stand aspect
 [55,207,1,0,.11],[8660,8837,-1,1,.72],[18336,18529,-1,0,.42],
 [27760,27982,1,1,.18],[37207,37443,-1,0,.31],[45624,45821,1,0,.87],
 [55450,55609,1,1,.58],[65046,65217,-1,1,.41],[75856,76036,-1,0,.72],
 [84321,84509,1,0,.14],[94578,94747,1,1,.34],[106800,106995,-1,0,.64]
];
const woods=[.29,.212,.136],mineral=[.337,.371,.319],moss=[.448,.483,.247];
function* laceSpruce(T,fanBaker,low,k){
 const f=fanBaker(T),b=builder(T),r=random(hash(991513+k*115));
 const arc=(t,x=0,h=0,Z=0)=>b.vec((k?.116:-.092)*t*t+.016*sin(t*10)+x,t+h,.063*t*t+Z);
 let prev;
 // Separate, uneven branch rings, with exposed brown lower whorls.
 const nn=low?6:8;
 for(const t of [-.06,.032,.15,.37,.59,.78,.91,1.02]){
  const ring=[],rad=.024*(1-t*.9)*(t<=.04?1.37:1);
  for(let i=0;i<nn;i++){
    const az=i*TAU/nn+.2*t,R=rad*(1+.137*sin(i*2.3));
    ring.push(arc(t,cos(az)*R,0,sin(az)*R));
  }
  if(prev)for(let i=0;i<nn;i++){
   const m=(i+1)%nn;b.quad(prev[i],prev[m],ring[m],ring[i],shade(woods,.84+r()*.29),1);
  }
  prev=ring;
 }
 const count=low?16:25;
 for(let j=0;j<count;j++){
  const t=j/count,h=.145+.851*t,az=2.39996*j+.29*r()+k;
  const span=(.106+.128*sin(PI*(t*.92+.10)))*(1-t*.62)*(.76+.65*r());
  const p=arc(h),center=arc(h,.63*span*cos(az),-.21*span,.63*span*sin(az));
  const tip=arc(h,span*cos(az+.14),(.04+.45*t)*span,span*sin(az+.14));
  const R=.010*(1-t*.74);
  b.beam(p,center,R,R*.79,shade(woods,.87+.29*r()),1);
  b.beam(center,tip,.56*R,.47*R,woods,1);
  if(j<2)continue;
  const scale=.73+.26*t+.15*r(),hue=k?(j%3):3;
  f.fan(p.clone().lerp(center,.13),tip,span*.67,.079*span,.26,hue,scale,h,3,1);
  for(const side of [-1,1]){
   const a=az+side*(.69+r()*.18),rod=span*(.49+.32*r());
   const end=addAt(T,center,cos(a)*rod,.36*rod+.068*span,sin(a)*rod);
   f.fan(p.clone().lerp(center,.61),end,rod*.871,.151*rod,side*.54,hue,scale+.153,h,2,1);
   if(!low&&j%3!==1){
    const q=addAt(T,tip,.273*span*cos(a+.5),.164*span,.271*span*sin(a+.5));
    f.fan(center.clone().lerp(tip,.49),q,.284*span,.064*span,-side*.42,hue,scale+.237,h,2,1);
   }
  }
  if(j%6===0)yield;
 }
 return [b.geometry(),f.finish()];
}
// A curled strip of loose bark and two supported, shed limbs, followed by
// short, wind-shaped ground fronds on the bar. No floating decal clusters.
function hillock(T,b,fit,width,u,side,off,r,low){
 const X=t=>side*(width(t)+off);
 const wide=.81+.78*r(),h=.83+.95*r(),at=fit(u,X(u),-.31);
 boulder(T,b,at,wide,h,wide*1.29,shade(mineral,.77+.315*r()),r,[.413,.467,.197,.87]);
 for(let j=0;j<(low?3:6);j++){
  const v=u+(r()-.5)*3.66,x=side*(abs(X(v))-.43+1.15*r());
  const p=fit(v,x,-.042),az=j*2.4+r(),a=cos(az),d=sin(az);
  let prev;
  for(let m=0;m<6;m++){
   const k=m*.2,L=.27+.73*k,span=(.26+.94*wide),S=v+span*d*k,C=side*max(width(S)+2.18,abs(x+span*a*k));
   const q=fit(S,C,.11+.41*sin(k*PI));
   if(prev)b.beam(prev,q,(.065+.12*(1-k)),.09+.07*(1-k),shade(woods,.97+.36*r()),1);
   prev=q;
   if(m!==3)continue;
   for(let i=0;i<(low?4:7);i++){
    const angle=az+i*2.41,l=.51+.61*r(),kn=cos(angle),sn=sin(angle);
    const mid=addAt(T,q,kn*l*.38,.53*l,sn*l*.38);
    const tip=addAt(T,q,kn*l,.37*l,sn*l);
    b.tri(q,mid,addAt(T,q,kn*l*.36-sn*.091,.49*l,sn*l*.36+kn*.091),shade(moss,.84+.29*r()),2);
    for(let p1=1;p1<6;p1++){
     const f=p1/6,par=mid.clone().lerp(tip,f),stem=par.clone().lerp(tip,.28);
     for(let sign of [-1,1]){
      const w=sign*(.102+.10*(1-f))*l;
      b.tri(par,stem,addAt(T,par,.09*kn-sn*w,.066,kn*w+.09*sn),shade(moss,.76+.51*r()),2);
     }
    }
   }
  }
 }
}
function runnel(c,b,flow,focus,k,r){
 const {THREE:T,ground,group,start,low}=c;
 const u=focus-start,nn=low?21:36,columns=low?6:10,v=[],uv=[],ids=[];
 const banks=[null,null];
 // Stations are measured along the contour, not a vertical water billboard.
 for(let i=0;i<=nn;i++){
  const t=i/nn,ref=121.3-49.6*t,mid=u+3.1*sin(t*4.21+k)+1.01*sin(t*9.12);
  const w=2.42+2.6*t+1.31*sin(t*3.2)**2;
  // Fit each shore to the same surface samples as the moving water. The
  // retaining lip tapers to zero at the source and receiver, while the bank
  // crosses several offset bedding terraces in the shadow of the spruce.
  const wetEdge=sin(t*PI)**.76;
  for(const right of [-1,1]){
   const sign=right===-1?0:1,strip=[];
   const fillet=w*(.76+.12*sin(t*16.3+right*.6));
   const depth=wetEdge*(.83+.46*sin(t*15.1+right*.81)**2);
   const width=5.31+.93*cos(t*15.13+right*1.211)+.61*cos(t*28.17);
   const lines=[[-.17,-.14,-.17],[.023,.31,.22],[.152,.63,.9],[.28,.39,.56],[.47,.89,1.31],[.67,.29,.61],[.84,.46,.5],[1.1,-.03,-.23]];
   for(const [f,xOff,rise] of lines){
    const station=mid+right*(fillet+f*width),swell=sin(station*.31+ref*.29+right);
    const p=ground(station,ref,wetEdge*(rise+.17*swell));
    p.x-=xOff*depth;strip.push(p);
   }
   if(i){
    const old=banks[sign];
    for(let j=1;j<strip.length;j++){
     const wet=j<4,ink=wet?[.231,.298,.269]:j===5?[.405,.449,.301]:[.342,.38,.297];
     b.quad(old[j-1],old[j],strip[j],strip[j-1],shade(ink,.926+.143*sin(j*2.43+t*31.31+right)),j===5?2:0);
    }
   }
   banks[sign]=strip;
  }
  for(let j=0;j<=columns;j++){
   const f=j/columns*2-1,station=mid+f*w*(1+.10*sin(t*13+f*3.7));
   const g=ground(station,ref+.41*sin(t*11+f*4.7),.12);
   g.x-=.26*(1-f*f)+.051;g.y+=.18*(1-f*f)+.046*sin(t*14+f*8.41);
   v.push(g.x,g.y,g.z);uv.push(f,t);
   if(i&&j){const z=v.length/3-1,a=z-columns-1;ids.push(a-1,a,z,a-1,z,z-1);}
  }
  if((i%5===2||i%9===0)&&i+2<nn){
   for(let side of [-1,1]){
    const wide=.935+1.845*r(),s=mid+side*(w+.83*wide);
    const rock=ground(s,ref,-.36*wide);
    boulder(T,b,rock,wide*.87,wide*(1.19+.51*r()),wide*(.77+.33*r()),shade(mineral,.63+.38*r()),r,[.357,.419,.249,.77]);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeBoundingSphere();
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  uniforms:{stamp:flow},vertexShader:`
   varying vec2 c;varying float dep;varying vec3 geo;
   void main(){c=uv;geo=position;vec4 p=modelViewMatrix*vec4(position,1.);dep=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader:elevationArt+`
   uniform float stamp;varying vec2 c;varying float dep;varying vec3 geo;
   void main(){
    vec2 p=vec2(c.x*5.4,c.y*13.-stamp*1.51);
    float vein=fb(p*vec2(1.38,.51)),glow=fb(p*vec2(1.15,1.52)+.8*vein);
    float flow=fb(vec2(22.3*c.x+.78*vein,c.y*21.1-stamp*3.14));
    float shore=1.-smoothstep(.48,.98,abs(c.x)+.31*(glow-.43));
    float damp=smoothstep(0.,.081,c.y)*(1.-smoothstep(.86,1.,c.y));
    float tall=smoothstep(.13,.91,length(dFdy(geo)));
    float strength=damp*shore*smoothstep(.19,.55,flow+.24*glow)*(1.-smoothstep(347.,688.,dep));
    vec3 col=mix(vec3(.322,.502,.457),vec3(.832,.874,.772),smoothstep(.40,.79,.51*glow+.43*flow+.23*tall));
    gl_FragColor=vec4(col,.81*strength);
   }`});
 const mesh=new T.Mesh(g,m);mesh.name='valley / tributary in surveyed cut';mesh.renderOrder=1;group.add(mesh);
}
export function* tracedRunnels(c,mat,canopyMat,fanBaker,clock){
 const {THREE:T,group,start,length,widthAt,ground,low}=c;
 const b=builder(T),groups=[[],[]];
 for(let idx=0;idx<sites.length;idx++){
  const [mark,fall,side,type,angle]=sites[idx];
  if(mark+399<start||mark-9>=start+length)continue;
  const r=random(hash(idx*247125+8171));
  const inside=(s,pad)=>s>=start+pad&&s<start+length-pad;
  // Three openings have the largest stream drop. The observed forest
  // elsewhere keeps the existing unbroken slope; only its understorey changes.
  if([0,6,10].includes(idx)&&inside(fall,17)){
   runnel(c,b,clock,fall,idx,r);yield;
  }
  for(const [ds,sign,off,sc] of [[13,-1,3.15,1],[24,side,3.59,.9],[33,side,4.43,.8],[47,-1,3.33,.66],[72,-side,3.7,1],[95,1,4.2,.86],[166,1,4.5,.89]]){
   const s=mark+ds;if(!inside(s,4))continue;
   hillock(T,b,ground,widthAt,s-start,sign,off+.65*r(),r,low);
  }
  yield;
  // Fewer, strongly grouped crowns. Extra branches are solid local geometry.
  // Disjoint runs leave the sightline towards the moving brook unfilled.
  const bands=[[18,side,9.5,10.8],[31,side,13.6,13.1],[41,-1,8.7,9],[78,1,18.7,11.7],[110,-1,13.2,13.8],[122,1,20.1,12.9],[166,1,34.6,16],[227,1,42.8,19.1],[281,-1,30.5,18.7]];
  for(let n=0;n<bands.length;n++){
   const [ds,sign,off,H]=bands[n],s=mark+ds;
   if(!inside(s,6))continue;
   if(idx===6&&n===2)continue;
   const u=s-start,X=sign*(off+widthAt(u)),P=ground(u,X,-.30);
   const width=H*(.92+.31*r());
   const m=(type+n)%2;
   groups[m].push([P,width,H,width,angle+n*.9,.023*(r()-.5)]);
  }
  // Separated high clusters tied to the actual slope, not a horizon card.
  for(let m=0;m<3;m++)for(let p=0;p<(low?3:5);p++){
   const s=mark+134+74*m+9.86*p+4*sin(p*2.13+angle);
   const x=123+14*m-23*cos(angle*3+p*2.21);
   if(!inside(s,4)||abs(s-fall)<10.4)continue;
   const u=s-start,H=(13.8+8.1*sin(angle*14+m*2+p*2.11)**2)*(1+.16*m);
   const w=H*(.736+.27*r());
   groups[(type+p)%2].push([ground(u,x,-.076*H),w,H,w,p*.78+angle,.023]);
  }
 }
 if(b.count){const mesh=mount(T,group,b,mat);mesh.name='valley / shoulder ecology and striated creek';}
 for(let k=0;k<2;k++)if(groups[k].length){
  const [wood,boughs]=yield* laceSpruce(T,fanBaker,low,k);
  for(const [geometry,material] of [[wood,mat],[boughs,canopyMat]]){
   repeat(T,group,geometry,material,groups[k]);
   group.children.at(-1).name='valley / individual branch tracery '+k;
  }
 }
}
