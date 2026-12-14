// Continuous swept curtain walls. UVs count real room bays, including around
// the curved corner; the backs, soffits, caps and balconies are solid meshes.
import {enamel} from './cyberpunk-skin.js';
import {blendTint} from './waterside-kit.js';

const chalk=0xb5c4bf, iron=0x465564, ink=0x1d2c3a, rust=0x9f573a;
const aqua=0x55f7ff, rose=0xff4482, gold=0xffb45c, milk=0xffefd6;
const cache=new WeakMap();
function windowMaterial({THREE:T,atlasShade,atlasUniforms}){
 const key=atlasUniforms??T;if(cache.has(key))return cache.get(key);
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x6387a2,shininess:61});
 mat.onBeforeCompile=q=>{
  q.vertexShader=q.vertexShader.replace('#include <common>',`#include <common>
    attribute vec4 bays;varying vec4 floorGrid;varying vec3 link;
  `).replace('#include <begin_vertex>',`#include <begin_vertex>
    floorGrid=bays;link=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;`);
  q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
    varying vec4 floorGrid;varying vec3 link;
    float suiteHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec2 grid=floorGrid.xy, fw=max(fwidth(grid),vec2(.001));
    vec2 cell=floor(grid)+vec2(floorGrid.z,0.), uvRoom=fract(grid);
    float fixture=suiteHash(cell), shade=suiteHash(cell.yx+17.);
    float across=1.-smoothstep(.055,.43,max(fw.x,fw.y));
    vec2 border=min(uvRoom,1.-uvRoom);
    vec2 sash=smoothstep(vec2(.022,.115)-fw*.55,vec2(.046,.151)+fw*.55,border);
    float pane=sash.x*sash.y;
    float mullion=smoothstep(.009-fw.x*.35,.018+fw.x*.35,abs(uvRoom.x-.58));
    vec3 dir=normalize(link);
    vec3 front=normalize(cross(dFdx(link),dFdy(link)));
    if(dot(front,dir)<0.)front=-front;
    // Tilted sightlines see a different slice of the recessed blind,
    // rather than a fixed glowing rectangle on the outer wall.
    vec2 shift=vec2(dot(dir,vec3(front.z,0.,-front.x)),dir.y)/max(.23,dot(front,dir));
    vec2 back=uvRoom-shift*.25;
    float blinds=smoothstep(.62,.7,shade)*step(.3+fixture*.6,back.y);
    float rib=.68+.32*cos(87.*back.y)*across;
    float lamp=1.-smoothstep(.016,.05+fw.y*.41,abs(back.y-.754));
    float sidewall=step(1.,max(abs(back.x-.5),abs(back.y-.5))*2.);
    vec3 tint=mix(vec3(.24,.65,.86),vec3(1.,.56,.25),step(.47,shade));
    float lit=step(1.-floorGrid.w,fixture);
    vec3 city=vec3(.008,.023,.037)*(.55+.77*shade+1.51*pow(1.-abs(dot(front,dir)),3.));
    float spill=mix(.20,.68,shade)*(.28+.62*clamp(back.y,0.,1.));
    city+=tint*lit*(spill*(1.-.58*sidewall)+lamp*.68*across)*(1.-blinds*.77)*rib;
    float glassMask=mix(.59,pane*mullion,across);
    diffuseColor.rgb*=mix(.92,.16,glassMask);
    totalEmissiveRadiance+=city*glassMask;
    float reveal=smoothstep(.10,.28,uvRoom.y);
    diffuseColor.rgb*=mix(.92,.64+.41*reveal,across);
    `);
 };
 mat.customProgramCacheKey=()=> 'rain-city-occupied-glass-3';
 mat.userData.keepAcrossChunks=true;atlasShade?.(mat,.74);cache.set(key,mat);return mat;
}

export function curtains(ctx){
 const {THREE:T}=ctx,pts=[],uv=[],col=[],idx=[];
 // ring in local plot coordinates, flat back and tightly swept street corners
 function wall(p,W,D,y,h,r,x0,off,floors,bay,base,tone,activity,tilt=0){
   const path=[[W,-D/2],[W,D/2]],n=r>.1?(ctx.low?3:5):1;
   for(const side of [1,-1])for(let j=0;j<=n;j++){
     const a=(side===1?j:n-j)/n*Math.PI*.5;
     path.push([x0+r*(1-Math.sin(a)),side*(D/2-r*(1-Math.cos(a)))]);
   }
   path.push(path[0]);
   let dist=0;
   const color=new T.Color(tone);
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],next=dist+Math.hypot(b[0]-a[0],b[1]-a[1])/bay;
     const j=pts.length/3;
     for(const top of [0,1])for(const [t,v] of [[a,dist],[b,next]]){
       const point=p(t[0]+tilt*top,y+h*top,t[1]+off);
       pts.push(point.x,point.y,point.z);uv.push(v,top*floors,base,activity);
       col.push(color.r,color.g,color.b);
     }
     idx.push(j,j+1,j+2,j+1,j+3,j+2);dist=next;
   }
 }
 function finish(){
   if(!idx.length)return;
   const g=new T.BufferGeometry();
   for(const [label,a,d] of [['position',pts,3],['color',col,3],['bays',uv,4]])g.setAttribute(label,new T.Float32BufferAttribute(a,d));
   g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
   const o=new T.Mesh(g,windowMaterial(ctx));o.name='cyberpunk / swept floor plates and recessed rooms';ctx.group.add(o);
 }
 return {wall,finish};
}
function ring(b,p,x,z,r,y,dy,shade,low,kind='clad'){
 const n=low?4:7;
 for(let j=0;j<n;j++){
   const a=j*Math.PI*.5/n,c=(j+1)*Math.PI*.5/n;
   b.bar(p(x-r*Math.sin(a),y,z+r*Math.cos(a)),p(x-r*Math.sin(c),y,z+r*Math.cos(c)),dy,shade,kind);
 }
}
// Freestanding pressure drum, buttressed gallery, lock rings and dry risers.
function turbine(ctx,b,haze,p,r,h,z,paint,tone,near){
 const {unit,bar,pipe}=b,x=r+.22;
 pipe(p(x,.04,z),p(x,h,z),2*r,paint);
 pipe(p(x,h,z),p(x,h+.62,z),1.93*r,iron);
 pipe(p(x,h+.63,z),p(x,h+1.6,z),1.26*r,ink);
 for(const y of [.71,h*.36,h*.76,h-.14]){
   pipe(p(x,y-.11,z),p(x,y+.11,z),2*r+.25,chalk);
   if(y>h*.7)pipe(p(x,y-.34,z),p(x,y-.20,z),2*r+.14,tone,'tubeLight');
 }
 const n=ctx.low?6:10;
 for(let j=0;j<n;j++){
   const a=(j/n-.29)*Math.PI*1.56,xx=x-r*Math.cos(a),zz=z+r*Math.sin(a);
   pipe(p(xx,.3,zz),p(xx,h-.12,zz),.18,j%2?iron:rust);
   if(near&&j%2===0)unit(p(xx,h*.58,zz),.15,h*.18,.15,tone,'lens');
 }
 const xx=x-r-.56;
 pipe(p(xx,.19,z),p(xx,h*.56,z),.39,iron);
 pipe(p(xx,h*.56,z),p(xx+.92,h*.61,z),.39,iron);
 if(near)haze.glow(p(x-r-.1,h*.76-.21,z),1.46,tone,.32,.42);
}
function shop(ctx,b,haze,p,x,y,z,d,side,tone,lit){
 const {unit,bar}=b;
 unit(p(x+.16,y*.47,z),.23,y*.86,d-.18,ink,'clad');
 unit(p(x-.02,y*.45,z),.18,y*.67,d-.38,lit?0x90634c:0x304657,'glass');
 for(let j=-1;j<=1;j++)unit(p(x-.14,y*.45,z+j*d*.294),.19,y*.74,.102,iron,'wire');
 unit(p(x-.43,y*.19,z),.9,.26,d-.34,iron);
 unit(p(x-.65,y*.84,z),1.95,.29,d-.08,lit?rust:iron,'clad',[0,0,side*.17]);
 unit(p(x-1.53,y*.798,z),.16,.42,d-.09,lit?tone:iron,lit?'lens':'clad');
 for(const k of [-1,1])bar(p(x-.18,y*.51,z+k*d*.44),p(x-1.41,y*.78,z+k*d*.44),.098,iron);
 if(lit){
   unit(p(x-.21,y*.64,z),.16,.07,d*.8,milk,'lens');
   unit(p(x-.28,y*.49,z),.12,.07,d*.61,tone,'lens');
   haze.glow(p(x-1.67,y*.78,z),1.42,tone,.42,.65);
   if(!ctx.low)for(let j=-2;j<3;j++)unit(p(x-.41,y*.27,z+j*d*.144),.28,.27+.11*(j%2),d*.09,j%2?rust:chalk,'clad');
 }
}

export function frontage(ctx,b,haze,p,side,w,d,h,lot,options,style,D,concrete,R){
 const {unit,bar,pipe}=b,{low}=ctx,near=options.strong||!!options.sign,industrial=style==='shed',stack=style==='rack';
 const lit=near||style==='arcade',tone=options.lamp??(industrial?gold:side<0?rose:aqua);
 const shade=blendTint(concrete,ink,.42),frame=blendTint(concrete,chalk,.39);
 const base=industrial?6.9:lit?4.93:4.35,front=d*.5,id=Math.abs(lot%613)*2+(side===1?1:0);
 const pod=industrial?6.35:1.32;
 unit(p((w+pod)*.5,base*.47,0),w-pod,base*.93,d-.37,shade);
 if(industrial){
   const r=Math.min(3.24,w*.19);
   turbine(ctx,b,haze,p,r,h+1.2,front-r-1.13,shade,tone,lit);
   turbine(ctx,b,haze,p,r*.77,h*.72,-front+r+1.75,concrete,tone,false);
   for(let i=0;i<3;i++){
     const y=base-.41+i*.51;
     pipe(p(2.1,y,-front+2),p(2.1,y,front-2),.37,i===1?rust:frame);
   }
   const n=Math.max(3,Math.floor(d/5.4));
   for(let j=0;j<n;j++){
     const z=-front+(j+.5)*d/n;
     unit(p(w*.63,base+1.23,z),w*.73,.3,d/n+.21,shade,'clad',[-.33,0,0]);
     unit(p(w*.63,base+1.42,z-d/(2*n)),w*.702,1.1,.19,j%3?iron:gold,j%3?'glass':'lens');
     bar(p(6.17,.16,z),p(6.17,base+.55,z),.29,iron,'clad');
   }
   unit(p(w*.66,base*.50,front-.11),w*.51,base*.77,.33,ink,'clad');
   for(let j=-3;j<=3;j++)unit(p(w*.66,base*.5+j*.59,front+.13),w*.5,.11,.2,frame,'clad');
   unit(p(w*.68,base*.86,front+.29),w*.53,.19,.67,gold,'lens');
   for(let j=0;j<2;j++){
     const x=w*(.58+.17*j),top=h*(1.56+j*.42)+4;
     pipe(p(x,base,-d*.18),p(x,top,-d*.18),1.51,shade);
     for(let k=0;k<3;k++)pipe(p(x,top-1-k*1.69,-d*.18),p(x,top-.26-k*1.69,-d*.18),1.6,k===0?rust:frame);
     unit(p(x,top+.15,-d*.18),.41,.36,.46,rose,'lens');
   }
 }else{
   // Continuous base colonnade below floating, terraced room ribbons.
   const n=Math.max(3,Math.round(d/(low?6:4.83))),span=(d-.42)/n;
   for(let j=0;j<n;j++){
     const z=(j-(n-1)*.5)*span;
     shop(ctx,b,haze,p,pod,base,z,span,side,tone,lit?j%3!==1:R()<.18);
     unit(p(.13,base*.5,z-span*.5),.61,base,.36,frame,'clad');
   }
   const levels=Math.max(2,Math.round((h-base)/3.47)),dy=(h-base)/levels;
   const rad=Math.min(4.32,w*.23,d*.198),split=Math.max(1,Math.floor(levels*.52));
   for(let i=0;i<2;i++){
     const a=i?split:0,num=i?levels-a:split;
     const x=i?2.25+R()*2:.57,tall=num*dy,depth=d-(i?3.3:.55),y=base+a*dy;
     b.wall(p,w-.26,depth,y,tall,rad,x,0,num,stack?1.54:2.42,id+37*i,concrete,lit?.53:stack?.15:.285);
     // cantilever decks, luminous curved return, separate facade fins.
     for(let j=0;j<=num;j++){
       if(i===0&&j===num)continue;
       const Y=y+dy*j,big=j===0||j===num,bulge=big?1.14:stack?.24:.66;
       const face=depth*.5-.02,t=big?.54:.23;
       unit(p((w+x+rad)*.5,Y,0),w-x-rad,t,depth+.32,frame,'clad');
       unit(p(x+(rad-bulge)*.5,Y,-rad*.52),rad+bulge,t,depth-rad,shade,'clad');
       if(big||near&&!low)ring(b,p,x+rad,face-rad,rad+.1,Y,t,frame,low);
       if(big||j%3===1){
         const hue=big?tone:milk;
         unit(p(x-bulge-.045,Y-.069,-rad*.52),.103,.138,depth-rad,hue,'lens');
         unit(p((w+x+rad)*.5,Y-.069,face+.21),w-x-rad,.129,.097,hue,'lens');
         ring(b,p,x+rad,face-rad,rad+t*.5+.16,Y-.07,.135,hue,low,'lens');
       }
       if(!big&&!stack&&!low){
         unit(p(x-.49,Y+.57,0),.072,.12,depth-2*rad,frame,'wire');
         for(let k=-1;k<=1;k++)unit(p(x-.49,Y+.32,k*(depth/2-rad)),.11,.71,.12,iron,'wire');
       }
     }
     for(let j=0;j<(stack?6:3);j++){
       let z=(j/(stack?5:2)-.5)*(depth-2*rad);
       unit(p(x-.35,y+tall*.5,z),.42,tall,stack?.64:.24,frame,'clad');
       if(stack&&j%2===1)unit(p(x-.59,y+tall*.57,z),.12,tall*.69,.14,tone,'lens');
     }
   }
   if(stack){
     const z=front-1.64;
     for(let k=0;k<3;k++)pipe(p(w*.68+k*.78,.15,z+1.9),p(w*.68+k*.78,h+2.11,z+1.9),.52,k===1?rust:iron);
   }
   // A real rear lift core protrudes above the stepped floors.
   const cap=h*(.23+.44*R())+4;
   b.wall(p,w-.3,d*.63,h,cap,1.54,w*.45,-d*.11,Math.ceil(cap/3.9),2.65,id+17,shade,.18);
   unit(p(w*.716,h+cap,-d*.11),w*.59,.59,d*.65,iron,'clad');
   unit(p(w*.63,h+cap+1,-d*.11),w*.19,2.1,d*.32,shade,'clad');
   if(near||R()<.39){
     const z=front*.72,home=(x,y,k)=>p(side*x,y,k);
     // Vertical blade, attached to the slab with two distinct outriggers.
     const str=options.sign??(stack?'D6':lit?'M':'17'),size=near?1.23:1.03;
     const H=str.length*1.59+.9;
     unit(p(-1.62,base+H*.48,z),2.12,H,.54,ink,'clad');
     for(const y of [base+.27,base+H-.53])bar(p(-1.77,y,z),p(1.91,y,z),.22,iron,'clad');
     for(let j=0;j<str.length;j++)enamel(unit,home,str[j],side*-1.63,base+H-.96-1.59*j,z+.32,size,tone);
     unit(p(-2.65,base+H*.48,z+.21),.13,H,.14,tone,'lens');
     haze.glow(p(-1.65,base+H*.5,z+.67),2.12,tone,.37,1.67);
   }
 }
 if(industrial&&options.sign){
   const home=(x,y,z)=>p(side*x,y,z);
   enamel(unit,home,options.sign,side*w*.65,base*.69,front+.34,1.09,gold);
 }
}
