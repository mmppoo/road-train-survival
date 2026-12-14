// Evaporite basin. Keep the true sea at y=0: the ground is cut below it,
// NOT covered by another translucent puddle. All dimensions are metres.
import {saltChannel} from './salt-cutworks.js';
import {spatialFormation} from '../spatial-formation.js';
import {smooth,wind,blendTint,markers} from './waterside-kit.js';
const {sin,cos,abs,max,min,PI}=Math;
const windowAt=(s,at,inner,outer)=>1-smooth(inner,outer,abs(s-at));

// A raised and pocketed shore retreats in three benches. The separate
// feed channel weaves in and out of the water, leaving saline bars.
export function playa(s,x,e,base,zone,old) {
 const gate=smooth(6,53,s)*(1-smooth(107350,107900,s));
 if(!gate||e<1.15)return old;
 const side=x<0?-1:1,r=abs(x);
 const tide=.53*sin(s*.0031+side*1.24)+.23*sin(s*.0154-side*.78)+.24*cos(s*.00083+1.34);
 const cut=windowAt(s,170,218,469),track=max(windowAt(s,57187,101,244),
   windowAt(s,79207,97,192),windowAt(s,103231,85,212)),wreck=windowAt(s,91069,148,327);
 const home=windowAt(s,26554,154,328);
 const front=(side>0?cut+windowAt(s,10075,123,362)+windowAt(s,44178,135,357):
   wreck+windowAt(s,20138,148,332)+windowAt(s,32244,165,367));
 const rail=(s<70000||s>90000?side>0:side<0)?track:0;
 const flat=side>0?wreck:cut*.72;
 const joint=.64*sin(s*.081+side)+.84*cos(s*.032+r*.073)+.43*sin(s*.164+side*.81);
 const edge=7.4+2.03*sin(s*.0118+side)+1.89*tide+.83*joint;
 const river=smooth(edge-4.26,edge+1.02,e)*(1-smooth(edge+4.3,edge+12.1,e));
 const bloom=.056*sin(s*.35+r*.77)+.094*cos(s*.117+r*.78)*sin(s*.062-r*.72);
 const pan=.11+.89*tide+.28*cos(.019*s+.073*x)+bloom-.34*river;
 const field=pan*(1-front)+front*(-.65-2.33*cut+bloom*.7);
 const spit=smooth(edge-5.28,edge+1.38,e);
 let bed=base-.05+.23*bloom-(.04+.16*spit)*river;
 bed+=(field-bed)*spit;
 // Ballast and drift apron are set above the brine and below the sleepers.
 bed+=(.36+.28*bloom-bed)*smooth(2.15,9.1,e)*rail*(1-smooth(23,68,e));
 const neck=smooth(1.9,8.8,e)*(1-smooth(20,52,e));
 bed+=flat*neck*max(0,base-.37+bloom-bed);
 const back=smooth(55,186,r);
 bed+=back*(.28+.81*cos(s*.006+.033*x)+.32*joint);
 // Basin rim: bare weathered outcrops far *behind* the horizontal pans,
 // stepping down in the direction of drainage. No dunes along the road.
 const w=sin(.0027*s+side*2.1)+.38*sin(.013*s+x*.012);
 const fore=smooth(100,185,r+28*w)*(1-smooth(198,321,r+22*w));
 const spine=smooth(188,355,r+43*w)*(1-smooth(412,677,r+33*w));
 const strata=.53+.22*cos(s*.011+side*1.62)+.14*sin(s*.038+x*.021)+.087*cos(s*.12-x*.06);
 const run=.32+.68*smooth(-1,.83,sin(s*.0021+side)+.42*cos(s*.0067-side));
 bed+=run*max(.11,strata)*(fore*19.2+spine*75.5);
 const blend=gate*(1-.95*home*(1-smooth(22,83,r)))*smooth(1.15,3.22,e);
 return old+(saltChannel(s,x,bed)-base-spatialFormation(zone,s,x,e)-old)*blend;
}

export function playaColor(s,x,e,color){
 const gate=smooth(6,63,s)*(1-smooth(107350,107900,s));
 if(!gate)return color;
 const bias=sin(s*.082+x*.41)*sin(x*.15-s*.027)+.52*cos(s*.037+x*.215);
 const stain=smooth(1.4,6.6,e)*(1-smooth(8,17,e))*(.73+.18*bias);
 const bank=blendTint(0x99857a,0xb58e79,.5+.48*sin(x*.144+s*.003));
 const shelf=blendTint(color,bank,stain);
 const rim=blendTint(0x6e7780,0xab9283,.5+.28*bias+.29*cos(x*.055+s*.0149));
 return blendTint(color,blendTint(shelf,rim,smooth(98,199,e)),gate);
}

// One irregular surface batch. Connected contours share coordinates;
// hard undercuts and overhangs have separate faces and mineral colours.
export function surfaces(ctx){
 const {THREE:T,group,atlasShade}=ctx,vert=[],rgb=[],indices=[],col=new T.Color();
 function point(p,c,f=1) {
   const k=vert.length/3;
   vert.push(p.x,p.y,p.z);col.setHex(c);rgb.push(col.r*f,col.g*f,col.b*f);return k;
 }
 const join=(a,b,c,d)=>indices.push(a,b,c,c,d,a);
 function finish(){
   if(!indices.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vert,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);
   g.computeVertexNormals();
   const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true,
     shininess:12,specular:0x403c36,emissive:0x141516});
   patina(mat,.58);
   atlasShade?.(mat,.72);
   const mesh=new T.Mesh(g,mat);mesh.name='saltern / mineral beds and working surfaces';group.add(mesh);
 }
 return {point,join,tri:(a,b,c)=>indices.push(a,b,c),finish};
}

// Fibre, mineral scale and a lifted sky bounce on weathered metal. The
// coordinates are section-local (including the per-instance transform):
// a floating origin shift cannot make this grain swim.
export function patina(mat,weight=1){
 mat.onBeforeCompile=sh=>{
   sh.uniforms.saltGain={value:weight};
   sh.vertexShader='varying vec3 vBrinePos;\n'+sh.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    #ifdef USE_INSTANCING
      vBrinePos=(instanceMatrix*vec4(transformed,1.)).xyz;
    #else
      vBrinePos=transformed;
    #endif`);
   sh.fragmentShader='varying vec3 vBrinePos;uniform float saltGain;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvB=vec2(vBrinePos.x+.719*vBrinePos.z,vBrinePos.y+.37*vBrinePos.z-.22*vBrinePos.x);
    vec2 cellB=floor(uvB*17.);
    vec3 cBrine=fract(vec3(cellB.xyx)*vec3(.1099,.1191,.0973));
    cBrine+=dot(cBrine,cBrine.yzx+23.26);
    float oxB=fract((cBrine.x+cBrine.y)*cBrine.z);
    float cleanB=1.-smoothstep(.24,1.41,length(fwidth(uvB))*15.);
    float stainB=sin(uvB.x*4.7+sin(uvB.y*2.5))*sin(uvB.x*11.1+uvB.y*1.3);
    float layerB=sin((vBrinePos.y+.025*stainB)*32.);
    diffuseColor.rgb*=1.+saltGain*(cleanB*.42*(oxB-.5)+.116*stainB+.064*layerB);
   `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.24,.274,.301);
   `);
 };
}

export function* beds(ctx,skin,batch){
 const {low,start,length,ground,road,anchor}=ctx,{point,join,tri}=skin;
 const level=-anchor.y;
 for(const side of [-1,1]){
   // Thin, broken plates of halite folded over the eroded clay. Every
   // second edge is tucked beneath its neighbour, giving real relief.
   markers(start,length,low?6.27:3.84,1.36,1.43,236+side,(u,k,s)=>{
     const seed=k+side*531;
     const x=6.34+wind(seed,14)**1.46*5.61;
     const centre=ground(u,side*x);
     if(centre.y<level-.123)return;
     const n=low?5:8;
     const size=.14+.78*wind(seed,51),deep=.046+.226*wind(seed,88)**2;
     const tilt=wind(seed,1)-.5,lip=wind(seed,93),hue=blendTint(0x988477,0xfaf4e5,lip);
     const cap=point(centre.clone().setY(centre.y+deep*.62),hue,1.04);
     if(!low&&lip>.41)for(let i=0;i<3;i++){
       const scatter=ground(u+(wind(seed,i+32)-.5)*2.61,(x+.72*wind(seed,i+78))*side,-.019);
       if(scatter.y<level-.06)continue;
       const r=.063+.252*wind(seed,i+9);
       batch.poly(scatter,r*1.56,r,r*2.17,blendTint(0xb09580,0xfdf2df,wind(seed,i+19)),
         [.27*wind(seed,i+34),.29+wind(seed,i+13)*2.74,.4*wind(seed,i+89)]);
     }
     const pts=[];
     for(let j=0;j<n;j++){
       const a=(j+.37*wind(seed,j+4))*2*PI/n;
       const radius=size*(.51+.84*wind(seed,j+14));
       const rx=cos(a)*radius*.62,rz=sin(a)*radius*1.46+rx*tilt;
       const p=ground(u+rz,(x+rx)*side);
       p.y+=deep*(.18+.95*wind(seed,j+1)+rx*tilt);
       const top=point(p,hue,.88+.4*wind(seed,88+j));
       p.y-=.036+.056*lip;p.x-=side*.118*rx;
       const belly=point(p,0xb59c85,.78);
       p.y-=.39;p.x-=side*.21*rx;
       pts.push([top,belly,point(p,0x765953)]);
     }
     for(let j=0;j<n;j++){
       const [a,b,c]=pts[j],[q,r,t]=pts[(j+1)%n];
       tri(cap,a,q);join(a,b,r,q);join(b,c,t,r);
     }
   });
   yield;
   // Residual scarp sections emerge on a real low-tide contour. One
   // irregular line is found by intersection, then built up into ledges.
   const N=Math.ceil(length/(low?6:3.04));
   let last;
   for(let j=0;j<=N;j++){
     const u=j*length/N,s=start+u;
     let l=7.2,r=l;
     for(;r<32&&ground(u,side*r).y>level+.03;r+=3.4)l=r;
     if(r>32){last=null;continue;}
     for(let m=0;m<4;m++){
       const mid=(l+r)*.5;
       if(ground(u,side*mid).y>level+.03)l=mid;else r=mid;
     }
     const x=(l+r)*.5-.27+.34*sin(s*1.52);
     const p=road(u,side*x);
     const h=.27+.12*cos(s*.172+side)+.08*sin(s*.75);
     const toe=ground(u,side*(x-1.17),-.13);
     const a=[point(toe,0xb59881)];
     for(const [dx,y,c] of [[-.56,h*.91,0xf4e7d2],[-.07,h,0xfff7e6],[.08,h*.63,0xe9cbb6],
        [-.09,h*.48,0x967161],[.12,.025,0xb0856b],[.22,-.4,0x8b786e]]){
       a.push(point(p.clone().set(p.x+side*dx,level+y,p.z),c));
     }
     if(last&&abs(last.x-x)<3.97)for(let i=1;i<a.length;i++)join(last.a[i-1],a[i-1],a[i],last.a[i]);
     last={a,x};
   }
   yield;
 }
}
